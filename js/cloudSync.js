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

  function getLastSyncMeta() {
    try {
      const raw = localStorage.getItem(SYNC_META_KEY);
      if (!raw) return { status: "pending", tsMs: 0 };
      const parsed = JSON.parse(raw);
      return {
        status: parsed?.status === "synced" ? "synced" : "pending",
        tsMs: Number(parsed?.tsMs || 0)
      };
    } catch (_) {
      return { status: "pending", tsMs: 0 };
    }
  }

  function setLastSyncMeta(status, tsMs) {
    const meta = {
      status: status === "synced" ? "synced" : "pending",
      tsMs: Number(tsMs || Date.now())
    };
    try {
      const serialized = JSON.stringify(meta);
      if (window.HSPC && window.HSPC.safeStorageSet) window.HSPC.safeStorageSet(SYNC_META_KEY, serialized);
      else localStorage.setItem(SYNC_META_KEY, serialized);
    } catch (_) {}
    return meta;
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
    if (window.HSPC && window.HSPC.safeStorageSet) window.HSPC.safeStorageSet(CFG_KEY, serialized);
    else localStorage.setItem(CFG_KEY, serialized);
    return cfg;
  }

  function clearConfig() {
    localStorage.removeItem(CFG_KEY);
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

  async function createPrivateGist(token, initialState) {
    const tk = String(token || "").trim();
    if (!tk) throw new Error("GitHub Personal Access Token을 먼저 입력하세요.");
    const res = await fetch(API_BASE, {
      method: "POST",
      headers: authHeaders(tk),
      body: JSON.stringify({
        description: "HSPC Corp. Private Cloud State Sync",
        public: false,
        files: {
          [GIST_FILENAME]: { content: JSON.stringify(initialState) }
        }
      })
    });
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

  async function readGistFileJson(filesObj, filename) {
    const fileObj = filesObj && filesObj[filename];
    if (!fileObj) return null;
    try {
      let content = fileObj.content || "";
      if (fileObj.truncated && fileObj.raw_url) {
        const rawRes = await fetch(fileObj.raw_url, { cache: "no-store" });
        if (rawRes.ok) content = await rawRes.text();
      }
      if (!content.trim()) return null;
      return JSON.parse(content);
    } catch (_) {
      return null;
    }
  }

  async function pullBundle() {
    const { token, gistId } = loadConfig();
    if (!token || !gistId) return null;
    const res = await fetch(`${API_BASE}/${encodeURIComponent(gistId)}`, {
      method: "GET",
      headers: authHeaders(token),
      cache: "no-store"
    });
    if (!res.ok) {
      setLastSyncMeta("error", Date.now());
      throw new Error(`클라우드 불러오기 실패 (HTTP ${res.status})`);
    }
    const data = await res.json();
    setLastSyncMeta("synced", Date.now());
    const files = data?.files || {};
    const [state, approvals, agentStatus, handoffs, rawColumns, rawFinDash] = await Promise.all([
      readGistFileJson(files, GIST_FILENAME),
      readGistFileJson(files, APPROVALS_FILENAME),
      readGistFileJson(files, AGENT_STATUS_FILENAME),
      readGistFileJson(files, HANDOFFS_FILENAME),
      readGistFileJson(files, AGENT_COLUMNS_FILENAME),
      readGistFileJson(files, FINANCE_DASHBOARD_FILENAME)
    ]);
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
  }

  async function pullState() {
    const bundle = await pullBundle();
    return bundle ? bundle.state : null;
  }

  async function pushState(stateObj, opts) {
    const { token, gistId } = loadConfig();
    if (!token || !gistId) return false;
    const bodyStr = JSON.stringify({
      files: {
        [GIST_FILENAME]: { content: JSON.stringify(stateObj) }
      }
    });
    const byteLen = typeof Blob !== "undefined" ? new Blob([bodyStr]).size : bodyStr.length * 2;
    const fetchOpts = {
      method: "PATCH",
      headers: authHeaders(token),
      body: bodyStr
    };
    if (opts && opts.keepalive && byteLen < 60000) fetchOpts.keepalive = true;
    const res = await fetch(`${API_BASE}/${encodeURIComponent(gistId)}`, fetchOpts);
    if (!res.ok) {
      setLastSyncMeta("error", Date.now());
      throw new Error(`클라우드 저장 실패 (HTTP ${res.status})`);
    }
    setLastSyncMeta("synced", Date.now());
    return true;
  }

  async function pushApprovalsFile(payloadObj) {
    const { token, gistId } = loadConfig();
    if (!token || !gistId || !payloadObj) return false;
    const bodyStr = JSON.stringify({
      files: {
        [APPROVALS_FILENAME]: { content: JSON.stringify(payloadObj, null, 2) }
      }
    });
    const res = await fetch(`${API_BASE}/${encodeURIComponent(gistId)}`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: bodyStr
    });
    if (!res.ok) throw new Error(`결재 Gist 저장 실패 (HTTP ${res.status})`);
    return true;
  }

  async function pushHandoffsFile(payloadObj) {
    const { token, gistId } = loadConfig();
    if (!token || !gistId || !payloadObj) return false;
    // Fetch latest remote handoffs first to prevent dropping existing tickets
    let mergedList = [];
    const incomingList = Array.isArray(payloadObj)
      ? payloadObj
      : (Array.isArray(payloadObj.handoffs) ? payloadObj.handoffs : []);
    try {
      const getRes = await fetch(`${API_BASE}/${encodeURIComponent(gistId)}`, {
        method: "GET",
        headers: authHeaders(token),
        cache: "no-store"
      });
      if (getRes.ok) {
        const gData = await getRes.json();
        const remoteH = await readGistFileJson(gData?.files || {}, HANDOFFS_FILENAME);
        const remoteList = Array.isArray(remoteH?.handoffs)
          ? remoteH.handoffs
          : (Array.isArray(remoteH) ? remoteH : []);
        const byId = new Map();
        remoteList.forEach((h) => { if (h && h.id) byId.set(String(h.id), h); });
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
        mergedList = Array.from(byId.values());
      } else {
        mergedList = incomingList;
      }
    } catch (_) {
      mergedList = incomingList;
    }

    const outPayload = {
      updatedAt: new Date().toISOString(),
      handoffs: mergedList
    };
    const bodyStr = JSON.stringify({
      files: {
        [HANDOFFS_FILENAME]: { content: JSON.stringify(outPayload, null, 2) }
      }
    });
    const res = await fetch(`${API_BASE}/${encodeURIComponent(gistId)}`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: bodyStr
    });
    if (!res.ok) throw new Error(`Handoff Gist 저장 실패 (HTTP ${res.status})`);
    return outPayload;
  }

  async function testConnection() {
    const { token, gistId } = loadConfig();
    if (!token || !gistId) throw new Error("토큰과 Gist ID를 모두 입력하세요.");
    const res = await fetch(`${API_BASE}/${encodeURIComponent(gistId)}`, {
      method: "GET",
      headers: authHeaders(token),
      cache: "no-store"
    });
    if (!res.ok) throw new Error(`연결 실패 (HTTP ${res.status}) — 토큰 권한(gist)과 Gist ID를 확인하세요.`);
    const data = await res.json();
    return {
      ok: true,
      isPublic: Boolean(data?.public),
      updatedAt: data?.updated_at || ""
    };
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
    testConnection
  };
})();
