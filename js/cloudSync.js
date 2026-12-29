/**
 * HSPC Corp. Cloud Sync Module (GitHub Private Gist REST API)
 * Enables 24/7 PC-less bidirectional sync between PC and Mobile PWA (5G/LTE/Wi-Fi).
 * Credentials (PAT with 'gist' scope + gistId) are stored ONLY in localStorage.
 */
window.HSPC = window.HSPC || {};

window.HSPC.CloudSync = (function () {
  const CFG_KEY = "HSPC_CLOUD_GIST_CFG_V1";
  const GIST_FILENAME = "hspc-state.json";
  const APPROVALS_FILENAME = "approvals.json";
  const AGENT_STATUS_FILENAME = "agent_status.json";
  const HANDOFFS_FILENAME = "handoffs.json";
  const AGENT_COLUMNS_FILENAME = "agent_columns.json";
  const FINANCE_DASHBOARD_FILENAME = "finance_dashboard.json";
  const SYNC_META_KEY = "HSPC_SYNC_DOT_META_V1";
  const API_BASE = "https://api.github.com/gists";

  const DEFAULT_TIMEOUT_MS = 12000;
  const KEEPALIVE_MAX_BYTES = 60000;
  const DIRTY_SYNC_KEY = "HSPC_CLOUD_DIRTY_V1";
  const DIRTY_SNAPSHOT_KEY = "HSPC_CLOUD_DIRTY_STATE_V1";
  const LEGACY_PENDING_KEY = "HSPC_PENDING_SYNC";
  const APP_STATE_STORAGE_KEY = "HSPC_TERMINAL_STATE_V6";
  const BOOT_RESYNC_DELAY_MS = 150;
  const VALID_SYNC_STATUSES = ["synced", "pending", "error"];

  // pushState() serialization mutex & sequence guard
  let pushSeq = 0;
  let highestSettledPushSeq = 0;
  let pushInFlight = false;
  let queuedPush = null;
  let hostSyncStarted = false;

  function safeStorageSet(key, value) {
    try {
      if (window.HSPC && window.HSPC.safeStorageSet) window.HSPC.safeStorageSet(key, value);
      else localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeStorageRemove(key) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }

  function getUtf8ByteLength(str) {
    if (typeof TextEncoder !== "undefined") {
      return new TextEncoder().encode(str).length;
    }
    if (typeof Blob !== "undefined") {
      return new Blob([str]).size;
    }
    return str.length * 2;
  }

  function normalizeSyncStatus(status) {
    return VALID_SYNC_STATUSES.includes(status) ? status : "pending";
  }

  function createTimeoutError(ms, contextLabel) {
    const sec = Number((ms / 1000).toFixed(1));
    const prefix = contextLabel ? contextLabel + " " : "";
    const err = new Error(`${prefix}요청 시간 초과 (${sec}초 타임아웃)`);
    err.name = "TimeoutError";
    err.code = "ETIMEDOUT";
    err.isTimeout = true;
    err.timeoutMs = ms;
    return err;
  }

  function isTimeoutError(err) {
    return Boolean(err && (err.isTimeout === true || err.code === "ETIMEDOUT" || err.name === "TimeoutError"));
  }

  function isAbortError(err) {
    return Boolean(err && (err.name === "AbortError" || err.code === 20));
  }

  async function fetchWithTimeout(url, options, timeoutMs, contextLabel) {
    const fetchInit = Object.assign({}, options || {});
    const optTimeoutMs = fetchInit.timeoutMs;
    delete fetchInit.timeoutMs;

    let ms = DEFAULT_TIMEOUT_MS;
    if (typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs > 0) {
      ms = timeoutMs;
    } else if (typeof optTimeoutMs === "number" && Number.isFinite(optTimeoutMs) && optTimeoutMs > 0) {
      ms = optTimeoutMs;
    }

    const externalSignal = fetchInit.signal || null;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    let onExternalAbort = null;
    let timerId = null;
    let timedOut = false;

    if (controller) {
      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
        } else if (typeof externalSignal.addEventListener === "function") {
          onExternalAbort = () => controller.abort();
          externalSignal.addEventListener("abort", onExternalAbort, { once: true });
        }
      }
      fetchInit.signal = controller.signal;
    }

    const timeoutPromise = new Promise((_, reject) => {
      timerId = setTimeout(() => {
        timedOut = true;
        if (controller) {
          try {
            controller.abort();
          } catch (_) {}
        }
        reject(createTimeoutError(ms, contextLabel));
      }, ms);
    });

    try {
      const fetchPromise = fetch(url, fetchInit);
      if (fetchPromise && typeof fetchPromise.catch === "function") {
        fetchPromise.catch(() => {});
      }
      return await Promise.race([fetchPromise, timeoutPromise]);
    } catch (err) {
      if (timedOut || (!(externalSignal && externalSignal.aborted) && isAbortError(err))) {
        throw createTimeoutError(ms, contextLabel);
      }
      throw err;
    } finally {
      if (timerId !== null) clearTimeout(timerId);
      if (externalSignal && onExternalAbort && typeof externalSignal.removeEventListener === "function") {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }

  function getLastSyncMeta() {
    try {
      const raw = localStorage.getItem(SYNC_META_KEY);
      if (!raw) return { status: "pending", tsMs: 0 };
      const parsed = JSON.parse(raw);
      return {
        status: normalizeSyncStatus(parsed && parsed.status),
        tsMs: Number((parsed && parsed.tsMs) || 0)
      };
    } catch (_) {
      return { status: "pending", tsMs: 0 };
    }
  }

  function setLastSyncMeta(status, tsMs) {
    const validTs = (typeof tsMs === "number" && Number.isFinite(tsMs) && tsMs > 0) ? tsMs : Date.now();
    const meta = {
      status: normalizeSyncStatus(status),
      tsMs: validTs
    };
    safeStorageSet(SYNC_META_KEY, JSON.stringify(meta));
    return meta;
  }

  function getDirtySyncMeta() {
    try {
      const raw = localStorage.getItem(DIRTY_SYNC_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.dirty) return null;
      return {
        dirty: true,
        tsMs: Number(parsed.tsMs || 0),
        byteLen: Number(parsed.byteLen || 0),
        reason: String(parsed.reason || ""),
        lastModifiedMs: Number(parsed.lastModifiedMs || 0)
      };
    } catch (_) {
      return null;
    }
  }

  function hasDirtySync() {
    return Boolean(getDirtySyncMeta());
  }

  function markDirtySync(stateObj, contentStr, byteLen, reason) {
    const meta = {
      dirty: true,
      tsMs: Date.now(),
      byteLen: Number(byteLen || 0),
      reason: String(reason || "pending_resync"),
      lastModifiedMs: Number((stateObj && stateObj.lastModifiedMs) || 0)
    };
    safeStorageSet(DIRTY_SYNC_KEY, JSON.stringify(meta));
    safeStorageSet(LEGACY_PENDING_KEY, "1");

    let hasAppState = false;
    try {
      hasAppState = Boolean(localStorage.getItem(APP_STATE_STORAGE_KEY));
    } catch (_) {}

    if (!hasAppState && typeof contentStr === "string") {
      try {
        localStorage.setItem(DIRTY_SNAPSHOT_KEY, contentStr);
      } catch (_) {}
    } else {
      safeStorageRemove(DIRTY_SNAPSHOT_KEY);
    }
    return meta;
  }

  function clearDirtySync() {
    safeStorageRemove(DIRTY_SYNC_KEY);
    safeStorageRemove(DIRTY_SNAPSHOT_KEY);
  }

  function readDirtyFallbackState() {
    try {
      const snap = localStorage.getItem(DIRTY_SNAPSHOT_KEY);
      if (snap) return JSON.parse(snap);
    } catch (_) {}
    try {
      const appRaw = localStorage.getItem(APP_STATE_STORAGE_KEY);
      if (appRaw) return JSON.parse(appRaw);
    } catch (_) {}
    return null;
  }

  function reassertLegacyPendingAsync() {
    const timer = setTimeout(() => {
      if (hasDirtySync()) {
        safeStorageSet(LEGACY_PENDING_KEY, "1");
      }
    }, 0);
    if (timer && typeof timer.unref === "function") timer.unref();
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CFG_KEY);
      if (!raw) return { token: "", gistId: "" };
      const parsed = JSON.parse(raw);
      return {
        token: String(parsed?.token || "").trim(),
        gistId: String(parsed?.gistId || "").trim()
      };
    } catch (_) {
      return { token: "", gistId: "" };
    }
  }

  function saveConfig(token, gistId) {
    const cfg = {
      token: String(token || "").trim(),
      gistId: String(gistId || "").trim()
    };
    const serialized = JSON.stringify(cfg);
    safeStorageSet(CFG_KEY, serialized);
    return cfg;
  }

  function clearConfig() {
    safeStorageRemove(CFG_KEY);
  }

  function isConfigured() {
    const c = loadConfig();
    return Boolean(c.token && c.gistId);
  }

  function authHeaders(token) {
    return {
      "Authorization": `Bearer ${token}`,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json"
    };
  }

  async function createPrivateGist(token, initialState, opts) {
    const tk = String(token || "").trim();
    if (!tk) throw new Error("GitHub Personal Access Token을 먼저 입력하세요.");
    const res = await fetchWithTimeout(
      API_BASE,
      {
        method: "POST",
        headers: authHeaders(tk),
        body: JSON.stringify({
          description: "HSPC Corp. Private Cloud State Sync",
          public: false,
          files: {
            [GIST_FILENAME]: { content: JSON.stringify(initialState) }
          }
        })
      },
      opts && opts.timeoutMs,
      "Gist 생성"
    );
    if (!res.ok) {
      const errTxt = await res.text().catch(() => "");
      throw new Error(`Gist 생성 실패 (HTTP ${res.status}): ${errTxt.slice(0, 120)}`);
    }
    const data = await res.json();
    const gistId = String(data?.id || "").trim();
    if (!gistId) throw new Error("생성된 Gist ID를 확인할 수 없습니다.");
    saveConfig(tk, gistId);
    return gistId;
  }

  async function readGistFileJson(filesObj, filename, opts) {
    const strict = Boolean(opts && opts.strict);
    const fileObj = filesObj && filesObj[filename];
    if (!fileObj) return null;
    try {
      let content = fileObj.content || "";
      if (fileObj.truncated) {
        if (!fileObj.raw_url) {
          if (strict) throw new Error(`${filename} 원격 원본 URL(raw_url)이 없습니다.`);
          return null;
        }
        const rawRes = await fetchWithTimeout(
          fileObj.raw_url,
          { cache: "no-store" },
          opts && opts.timeoutMs,
          "원격 파일 조회"
        );
        if (rawRes.ok) {
          content = await rawRes.text();
        } else if (strict) {
          throw new Error(`${filename} 원격 원본 조회 실패 (HTTP ${rawRes.status})`);
        }
      }
      if (!content.trim()) return null;
      return JSON.parse(content);
    } catch (err) {
      if (strict || isTimeoutError(err)) throw err;
      return null;
    }
  }

  async function pullBundle(opts) {
    hostSyncStarted = true;
    const { token, gistId } = loadConfig();
    if (!token || !gistId) return null;
    const timeoutMs = opts && opts.timeoutMs;
    try {
      const res = await fetchWithTimeout(
        `${API_BASE}/${encodeURIComponent(gistId)}`,
        {
          method: "GET",
          headers: authHeaders(token),
          cache: "no-store"
        },
        timeoutMs,
        "클라우드 불러오기"
      );
      if (!res.ok) {
        throw new Error(`클라우드 불러오기 실패 (HTTP ${res.status})`);
      }
      const data = await res.json();
      const files = data?.files || {};
      const readOpts = { timeoutMs };
      const [state, approvals, agentStatus, handoffs, rawColumns, rawFinDash] = await Promise.all([
        readGistFileJson(files, GIST_FILENAME, readOpts),
        readGistFileJson(files, APPROVALS_FILENAME, readOpts),
        readGistFileJson(files, AGENT_STATUS_FILENAME, readOpts),
        readGistFileJson(files, HANDOFFS_FILENAME, readOpts),
        readGistFileJson(files, AGENT_COLUMNS_FILENAME, readOpts),
        readGistFileJson(files, FINANCE_DASHBOARD_FILENAME, readOpts)
      ]);
      if (hasDirtySync()) {
        safeStorageSet(LEGACY_PENDING_KEY, "1");
        setLastSyncMeta("pending", Date.now());
      } else {
        setLastSyncMeta("synced", Date.now());
      }
      const agentColumns = Array.isArray(rawColumns)
        ? rawColumns
        : (rawColumns && Array.isArray(rawColumns.columns) ? rawColumns.columns : []);
      const financeDashboard = (rawFinDash && typeof rawFinDash === "object" && !Array.isArray(rawFinDash) && rawFinDash.portfolio)
        ? rawFinDash
        : null;
      return {
        state,
        approvals,
        agentStatus,
        handoffs,
        agentColumns,
        financeDashboard,
        updatedAt: data?.updated_at || new Date().toISOString()
      };
    } catch (err) {
      setLastSyncMeta("error", Date.now());
      throw err;
    }
  }

  async function pullState(opts) {
    hostSyncStarted = true;
    const bundle = await pullBundle(opts);
    return bundle ? bundle.state : null;
  }

  function settleResolvers(resolvers, value, err) {
    for (let i = 0; i < resolvers.length; i++) {
      if (err) resolvers[i].reject(err);
      else resolvers[i].resolve(value);
    }
  }

  async function executeSinglePush(task) {
    const fetchOpts = {
      method: "PATCH",
      headers: authHeaders(task.token),
      body: task.bodyStr
    };
    const usedKeepalive = Boolean(task.opts && task.opts.keepalive && task.byteLen < KEEPALIVE_MAX_BYTES);
    if (usedKeepalive) fetchOpts.keepalive = true;

    try {
      const res = await fetchWithTimeout(
        `${API_BASE}/${encodeURIComponent(task.gistId)}`,
        fetchOpts,
        task.opts && task.opts.timeoutMs,
        "클라우드 저장"
      );
      if (!res.ok) {
        throw new Error(`클라우드 저장 실패 (HTTP ${res.status})`);
      }
      highestSettledPushSeq = Math.max(highestSettledPushSeq, task.seq);
      if (task.seq === pushSeq) {
        clearDirtySync();
        setLastSyncMeta("synced", Date.now());
      }
      return true;
    } catch (err) {
      if (usedKeepalive) {
        markDirtySync(task.stateObj, task.contentStr, task.byteLen, "keepalive_failed");
      }
      if (task.seq >= highestSettledPushSeq) {
        highestSettledPushSeq = task.seq;
        setLastSyncMeta("error", Date.now());
      }
      throw err;
    }
  }

  async function drainPushQueue(initialTask) {
    let currentTask = initialTask;
    let hasLastSuccess = false;
    let lastBodyStr = "";
    let lastGistId = "";
    let lastToken = "";

    try {
      while (currentTask) {
        const isIdenticalDup = (
          hasLastSuccess &&
          currentTask.bodyStr === lastBodyStr &&
          currentTask.gistId === lastGistId &&
          currentTask.token === lastToken
        );
        if (isIdenticalDup) {
          highestSettledPushSeq = Math.max(highestSettledPushSeq, currentTask.seq);
          if (currentTask.seq === pushSeq) {
            clearDirtySync();
            setLastSyncMeta("synced", Date.now());
          }
          settleResolvers(currentTask.resolvers, true, null);
        } else {
          try {
            const ok = await executeSinglePush(currentTask);
            hasLastSuccess = true;
            lastBodyStr = currentTask.bodyStr;
            lastGistId = currentTask.gistId;
            lastToken = currentTask.token;
            settleResolvers(currentTask.resolvers, ok, null);
          } catch (err) {
            hasLastSuccess = false;
            settleResolvers(currentTask.resolvers, false, err);
          }
        }
        if (queuedPush) {
          currentTask = queuedPush;
          queuedPush = null;
        } else {
          currentTask = null;
        }
      }
    } finally {
      pushInFlight = false;
    }
  }

  async function pushState(stateObj, opts) {
    hostSyncStarted = true;
    const { token, gistId } = loadConfig();
    if (!token || !gistId) return false;

    const contentStr = JSON.stringify(stateObj);
    const bodyStr = JSON.stringify({
      files: {
        [GIST_FILENAME]: { content: contentStr }
      }
    });
    const byteLen = getUtf8ByteLength(bodyStr);
    const optsCopy = Object.assign({}, opts || {});

    if (optsCopy.keepalive && byteLen >= KEEPALIVE_MAX_BYTES) {
      pushSeq += 1;
      markDirtySync(stateObj, contentStr, byteLen, "keepalive_limit_exceeded");
      setLastSyncMeta("pending", Date.now());
      reassertLegacyPendingAsync();
      return false;
    }

    const seq = ++pushSeq;
    const task = {
      seq,
      token,
      gistId,
      stateObj,
      contentStr,
      bodyStr,
      byteLen,
      opts: optsCopy,
      resolvers: []
    };

    return new Promise((resolve, reject) => {
      if (pushInFlight) {
        if (queuedPush) {
          queuedPush.seq = task.seq;
          queuedPush.token = task.token;
          queuedPush.gistId = task.gistId;
          queuedPush.stateObj = task.stateObj;
          queuedPush.contentStr = task.contentStr;
          queuedPush.bodyStr = task.bodyStr;
          queuedPush.byteLen = task.byteLen;
          queuedPush.opts = task.opts;
          queuedPush.resolvers.push({ resolve, reject });
        } else {
          task.resolvers.push({ resolve, reject });
          queuedPush = task;
        }
        return;
      }
      task.resolvers.push({ resolve, reject });
      pushInFlight = true;
      drainPushQueue(task);
    });
  }

  async function flushDirtySync(overrideState, opts) {
    if (!hasDirtySync() || !isConfigured()) return false;
    const targetState = overrideState !== undefined ? overrideState : readDirtyFallbackState();
    if (targetState === null || targetState === undefined) return false;
    return await pushState(targetState, Object.assign({}, opts || {}, { keepalive: false }));
  }

  async function pushApprovalsFile(payloadObj, opts) {
    const { token, gistId } = loadConfig();
    if (!token || !gistId || !payloadObj) return false;
    const bodyStr = JSON.stringify({
      files: {
        [APPROVALS_FILENAME]: { content: JSON.stringify(payloadObj, null, 2) }
      }
    });
    const res = await fetchWithTimeout(
      `${API_BASE}/${encodeURIComponent(gistId)}`,
      {
        method: "PATCH",
        headers: authHeaders(token),
        body: bodyStr
      },
      opts && opts.timeoutMs,
      "결재 Gist 저장"
    );
    if (!res.ok) throw new Error(`결재 Gist 저장 실패 (HTTP ${res.status})`);
    return true;
  }

  async function pushHandoffsFile(payloadObj, opts) {
    const { token, gistId } = loadConfig();
    if (!token || !gistId || !payloadObj) return false;
    const timeoutMs = opts && opts.timeoutMs;
    const incomingList = Array.isArray(payloadObj)
      ? payloadObj
      : (Array.isArray(payloadObj.handoffs) ? payloadObj.handoffs : []);

    // Strict pre-merge GET: abort immediately on failure to prevent remote ticket loss
    const getRes = await fetchWithTimeout(
      `${API_BASE}/${encodeURIComponent(gistId)}`,
      {
        method: "GET",
        headers: authHeaders(token),
        cache: "no-store"
      },
      timeoutMs,
      "Handoff 병합 전 원격 조회"
    );
    if (!getRes.ok) {
      throw new Error(`Handoff 병합 전 원격 조회 실패 (HTTP ${getRes.status}) — 유실 방지를 위해 저장을 중단했습니다.`);
    }

    let gData;
    try {
      gData = await getRes.json();
    } catch (parseErr) {
      throw new Error(`Handoff 병합 전 응답 파싱 실패 (${parseErr.message}) — 저장을 중단했습니다.`);
    }
    if (!gData || typeof gData !== "object" || !gData.files || typeof gData.files !== "object") {
      throw new Error("Handoff 병합 전 원격 Gist files 구조가 올바르지 않습니다 — 저장을 중단했습니다.");
    }

    const remoteH = await readGistFileJson(gData.files, HANDOFFS_FILENAME, {
      strict: true,
      timeoutMs
    });
    if (remoteH !== null && !Array.isArray(remoteH) && !Array.isArray(remoteH.handoffs)) {
      throw new Error("Handoff 원격 JSON 스키마가 올바르지 않습니다 — 저장을 중단했습니다.");
    }
    const remoteList = Array.isArray(remoteH)
      ? remoteH
      : (remoteH && Array.isArray(remoteH.handoffs) ? remoteH.handoffs : []);

    const byId = new Map();
    const keylessRemote = [];
    remoteList.forEach((h) => {
      if (h && h.id) byId.set(String(h.id), h);
      else if (h) keylessRemote.push(h);
    });
    incomingList.forEach((h) => {
      if (!h || !h.id) return;
      const id = String(h.id);
      const prev = byId.get(id);
      if (!prev) {
        byId.set(id, h);
      } else {
        const pTs = String(prev.updatedAt || prev.createdAt || "");
        const nTs = String(h.updatedAt || h.createdAt || "");
        byId.set(id, nTs >= pTs ? Object.assign({}, prev, h) : prev);
      }
    });
    const mergedList = keylessRemote.concat(Array.from(byId.values()));

    const outPayload = {
      updatedAt: new Date().toISOString(),
      handoffs: mergedList
    };
    const bodyStr = JSON.stringify({
      files: {
        [HANDOFFS_FILENAME]: { content: JSON.stringify(outPayload, null, 2) }
      }
    });
    const res = await fetchWithTimeout(
      `${API_BASE}/${encodeURIComponent(gistId)}`,
      {
        method: "PATCH",
        headers: authHeaders(token),
        body: bodyStr
      },
      timeoutMs,
      "Handoff Gist 저장"
    );
    if (!res.ok) throw new Error(`Handoff Gist 저장 실패 (HTTP ${res.status})`);
    return outPayload;
  }

  async function testConnection(opts) {
    const { token, gistId } = loadConfig();
    if (!token || !gistId) throw new Error("토큰과 Gist ID를 모두 입력하세요.");
    const res = await fetchWithTimeout(
      `${API_BASE}/${encodeURIComponent(gistId)}`,
      {
        method: "GET",
        headers: authHeaders(token),
        cache: "no-store"
      },
      opts && opts.timeoutMs,
      "연결 테스트"
    );
    if (!res.ok) throw new Error(`연결 실패 (HTTP ${res.status}) — 토큰 권한(gist)과 Gist ID를 확인하세요.`);
    const data = await res.json();
    return {
      ok: true,
      isPublic: Boolean(data?.public),
      updatedAt: data?.updated_at || ""
    };
  }

  // Next-load priority resync hook when a previous keepalive overflow saved a local dirty flag
  if (hasDirtySync()) {
    safeStorageSet(LEGACY_PENDING_KEY, "1");
    if (getLastSyncMeta().status === "synced") {
      setLastSyncMeta("pending", Date.now());
    }
    const bootTimer = setTimeout(() => {
      if (hasDirtySync() && isConfigured() && !hostSyncStarted) {
        flushDirtySync().catch(() => {});
      }
    }, BOOT_RESYNC_DELAY_MS);
    if (bootTimer && typeof bootTimer.unref === "function") bootTimer.unref();
  }

  return {
    loadConfig,
    saveConfig,
    clearConfig,
    isConfigured,
    getLastSyncMeta,
    setLastSyncMeta,
    createPrivateGist,
    pullBundle,
    pullState,
    pushState,
    pushApprovalsFile,
    pushHandoffsFile,
    testConnection,
    fetchWithTimeout,
    isTimeoutError,
    hasDirtySync,
    getDirtySyncMeta,
    clearDirtySync,
    flushDirtySync,
    DEFAULT_TIMEOUT_MS,
    KEEPALIVE_MAX_BYTES
  };
})();
