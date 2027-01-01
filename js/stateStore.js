/**
 * HSPC Corp. State Store & Resilience Utilities (Layer 2)
 * - Extracted from app.js in v10.2 (Phase 1 modularization)
 * - Pure/infrastructure layer: resolves Engine/Templates/WeekUtils dynamically at call time
 * - Provides safeNum/safeArr, withActionLock, createEpochGuard, fetchWithTimeout,
 *   retryWithBackoff, Quota-aware safeStorageSet, migratePlanMasterV11/V12,
 *   normalizeState, mergeStates, loadLocalState, pruneStateJson, finance cache helpers
 */
window.HSPC = window.HSPC || {};

(function () {
  const LOCAL_SCHEMA_VERSION = 10;
  const PLAN_FREEZE_CUTOFF = "2026-12-30";
  const FROZEN_WEEKS_BASE = Object.freeze(["2026-12-W51", "2026-12-W52"]);
  const PLAN_V13_VERSION = 13;
  const PLAN_V14_VERSION = 14;
  const PLAN_V15_VERSION = 15;
  const PLAN_V16_VERSION = 16;
  const W53_CONTAMINATION_IDS = Object.freeze(["w2653-r2a1", "w2653-pre"]);
  const W53_PRE_CUTOFF_DAYS = Object.freeze(["일", "월", "화", "수"]);
  const PLAN_V14_FORBIDDEN_RE = /\uD558\uD504 \uD480\uC774|3\uC601\uC5ED|\uBD84\uD560\uB9E4\uC218|311\uB9CC|354\uB9CC|\uAE08\uD1B5\uC704|\uACA9\uC8FC \uC778\uBC14\uB514|v10\.1|v10\.2|\uAC1C\uB150 \uC77D\uAE30|\uBC30\uC120 \uC810\uAC80|\uBC30\uC120 \uB9C8\uAC10|Code Freeze/i;
  const PLAN_V14_DISPERSE_MAP = Object.freeze({
    "3.2": { targetWeek: "2027-01-W1", parentId: "m2701-1", text: "3.2 국회 조직·권한·특권", dayHint: "월,화,수,목" },
    "3.3": { targetWeek: "2027-01-W2", parentId: "m2701-1", text: "3.3 대통령·행정부·감사·선관위", dayHint: "월,화,수" },
    "3.4": { targetWeek: "2027-01-W2", parentId: "m2701-1", text: "3.4 사법부와 법원", dayHint: "목,금" },
    "3.5": { targetWeek: "2027-01-W3", parentId: "m2701-1", text: "3.5 헌법재판소", dayHint: "월,화,수,목,금" }
  });
  const BACKUP_PRE_V10_KEY = "HSPC_BACKUP_PRE_V10";
  const STORAGE_KEY = "HSPC_TERMINAL_STATE_V6";
  const FIN_DASH_CACHE_KEY = "HSPC_FINANCE_DASHBOARD_V1";
  const FIN_DASH_META_KEY = "HSPC_FINANCE_DASHBOARD_META_V1";
  const PENDING_SYNC_KEY = "HSPC_PENDING_SYNC";
  const DERIVED_CACHE_KEYS = Object.freeze([
    FIN_DASH_CACHE_KEY,
    FIN_DASH_META_KEY,
    "HSPC_BIOTWIN_V1",
    "HSPC_SWING_V1"
  ]);
  const LEGACY_STORAGE_KEYS = [
    "HSPC_TERMINAL_STATE_V5",
    "HSPC_TERMINAL_STATE_V4",
    "HSPC_TERMINAL_STATE_V3",
    "HSPC_TERMINAL_STATE_V2",
    "HSPC_TERMINAL_STATE_V1",
    "HSPC_TERMINAL_STATE"
  ];
  const SECTION_KEYS = ["dailyRecords", "partialRecords", "plans", "study", "workout", "studyTimer", "news", "approvals", "orchestration", "intraday", "settings"];
  const TOMBSTONE_BUCKETS = ["customEvents", "timerLogs", "reports", "approvals", "carryOverTray", "dividends"];
  const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
  const timerLogKeyFn = (l) => (l && (l.id || `${l.date}|${l.subject}|${l.startTime}|${l.minutes}`)) || "";
  const reportKeyFn = (r) => (r && (r.id || `${r.periodType}|${r.periodKey}|${r.date}`)) || "";
  const customEventKeyFn = (e) => (e && (e.id || `${e.date}|${e.title}`)) || "";
  const approvalKeyFn = (a) => (a && a.id) || "";

  // Blueprint §3.1 common defensive helpers
  function safeNum(v, fb = 0) {
    if (v === null || v === undefined || v === "" || typeof v === "boolean") return fb;
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  }

  function safeArr(v) {
    return Array.isArray(v) ? v : [];
  }

  const _actionLocks = new Set();
  async function withActionLock(key, btn, fn) {
    const lockKey = String(key || "default");
    if (_actionLocks.has(lockKey)) return undefined;
    _actionLocks.add(lockKey);
    if (btn && "disabled" in btn) btn.disabled = true;
    try {
      return await fn();
    } finally {
      _actionLocks.delete(lockKey);
      if (btn && "disabled" in btn) btn.disabled = false;
    }
  }

  function isActionLocked(key) {
    return _actionLocks.has(String(key || "default"));
  }

  function createEpochGuard() {
    let current = 0;
    return {
      next() { current += 1; return current; },
      isCurrent(ep) { return ep === current; },
      getCurrent() { return current; }
    };
  }

  async function fetchWithTimeout(url, opts, timeoutMs = 8000, fetchImpl) {
    const f = typeof fetchImpl === "function" ? fetchImpl : (typeof fetch === "function" ? fetch : null);
    if (!f) throw new Error("fetch unavailable");
    const ms = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : 8000;
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const reqOpts = Object.assign({}, opts || {});
    if (controller) reqOpts.signal = controller.signal;
    let timerId = null;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timerId = setTimeout(() => {
          const err = new Error(`Fetch timeout (${ms}ms)`);
          err.name = "AbortError";
          reject(err);
          if (controller) {
            try { controller.abort(); } catch (_) {}
          }
        }, ms);
      });
      return await Promise.race([f(url, reqOpts), timeoutPromise]);
    } finally {
      if (timerId !== null) clearTimeout(timerId);
    }
  }

  function classifyRetryAction(status) {
    const code = Number(status);
    if (code === 401 || code === 403) return "stop";
    if (code === 409 || code === 422 || code >= 500) return "retry";
    if (code >= 200 && code < 300) return "ok";
    return "fail";
  }

  async function retryWithBackoff(fn, opts) {
    const cfg = opts && typeof opts === "object" ? opts : {};
    const delays = Array.isArray(cfg.delaysMs) ? cfg.delaysMs : [1000, 3000, 7000];
    const sleep = typeof cfg.sleepImpl === "function"
      ? cfg.sleepImpl
      : (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    let attempts = 0;
    let lastRes = null;
    for (let i = 0; i <= delays.length; i++) {
      attempts += 1;
      lastRes = await fn(attempts);
      const status = lastRes && typeof lastRes === "object" ? lastRes.status : 0;
      const action = classifyRetryAction(status);
      if (action === "ok") return { ok: true, status, attempts, response: lastRes };
      if (action === "stop" || action === "fail" || i === delays.length) {
        return { ok: false, stopped: action === "stop", status, attempts, response: lastRes };
      }
      await sleep(delays[i]);
    }
    return { ok: false, stopped: false, status: 0, attempts, response: lastRes };
  }

  function isQuotaError(err) {
    return Boolean(
      err && (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || err.code === 22 || err.code === 1014)
    );
  }

  function safeStorageSet(key, valStr, onPrune) {
    try {
      localStorage.setItem(key, valStr);
      return true;
    } catch (err) {
      if (isQuotaError(err)) {
        // Step 1: clear regenerable derived caches only (never wipe core user state)
        let clearedAny = false;
        DERIVED_CACHE_KEYS.forEach((ck) => {
          if (ck === key) return;
          try {
            if (localStorage.getItem(ck) !== null) {
              localStorage.removeItem(ck);
              clearedAny = true;
            }
          } catch (_) {}
        });
        if (clearedAny) {
          try {
            localStorage.setItem(key, valStr);
            return true;
          } catch (_) {}
        }
        // Step 2: run caller-supplied non-destructive prune retry
        if (typeof onPrune === "function") {
          try {
            const prunedVal = onPrune();
            if (typeof prunedVal === "string") {
              localStorage.setItem(key, prunedVal);
              return true;
            }
          } catch (_) {}
        }
      }
      const msg = "브라우저 저장 공간이 부족합니다. 설정 → JSON 백업을 권장합니다.";
      if (window.HSPC.showToast) window.HSPC.showToast(msg);
      else console.warn(msg, err);
      return false;
    }
  }

  function createDefaultState() {
    if (typeof window.HSPC.createInitialState === "function") {
      return window.HSPC.createInitialState();
    }
    return { schemaVersion: LOCAL_SCHEMA_VERSION, dailyRecords: [], inbodySeries: [] };
  }

  function hasMeaningfulDraftInput(d) {
    if (!d || !d.actuals) return false;
    const a = d.actuals;
    const hasSleep = Array.isArray(a.infra?.sleepSlots) && a.infra.sleepSlots.some(Boolean);
    return (
      a.rnd?.completedPages !== null && a.rnd?.completedPages !== undefined ||
      a.rnd?.studyMinutes !== null && a.rnd?.studyMinutes !== undefined ||
      !!a.healthcare?.workedOut ||
      (a.healthcare?.weightKg !== null && a.healthcare?.weightKg !== undefined && Number(a.healthcare.weightKg) > 0) ||
      a.healthcare?.kcal !== null && a.healthcare?.kcal !== undefined ||
      a.finance?.income !== null && a.finance?.income !== undefined ||
      a.finance?.expense !== null && a.finance?.expense !== undefined ||
      a.finance?.stockDelta !== null && a.finance?.stockDelta !== undefined ||
      hasSleep
    );
  }

  function hasNonWeightDraftInput(d) {
    if (!d || !d.actuals) return false;
    const a = d.actuals;
    const hasSleep = Array.isArray(a.infra?.sleepSlots) && a.infra.sleepSlots.some(Boolean);
    return (
      a.rnd?.completedPages !== null && a.rnd?.completedPages !== undefined ||
      a.rnd?.studyMinutes !== null && a.rnd?.studyMinutes !== undefined ||
      !!a.healthcare?.workedOut ||
      a.healthcare?.kcal !== null && a.healthcare?.kcal !== undefined ||
      a.finance?.income !== null && a.finance?.income !== undefined ||
      a.finance?.expense !== null && a.finance?.expense !== undefined ||
      a.finance?.stockDelta !== null && a.finance?.stockDelta !== undefined ||
      hasSleep
    );
  }

  // v10.1.1 Phase 3: 2027 마스터 v10 → v11 비파괴 마이그레이션 (실적발표 4종 분리·done 승계·estPages 보존·커스텀 보존)
  function migratePlanMasterV11(p27) {
    if (!p27 || typeof p27 !== "object" || !window.HSPC.create2027MasterCascade) return p27;
    const splitMap = window.HSPC.PLAN_V11_SPLIT_IR_MAP || {};
    const nextCascade = window.HSPC.create2027MasterCascade();
    const prevCascade = p27.cascade || { quarters: {}, months: {}, weeks: {} };
    const doneMap = new Map();
    const recordPrev = (keyId, it) => {
      const prev = doneMap.get(keyId);
      const isRnd = it.div === "rnd" || Number(it.pillarId) === 1 || Number(it.pillarId) === 2;
      const curEst = isRnd && Number.isFinite(Number(it.estPages)) && Number(it.estPages) > 0 ? Number(it.estPages) : null;
      const entry = {
        done: Boolean(it.done) || Boolean(prev && prev.done),
        doneUnits: Math.max(Number(it.doneUnits) || 0, Number(prev && prev.doneUnits) || 0),
        userEstPages: curEst !== null ? curEst : (prev ? prev.userEstPages : null),
        dailyLogs: it.dailyLogs ? JSON.parse(JSON.stringify(it.dailyLogs)) : (prev ? prev.dailyLogs : null),
        dayHint: it.dayHint || (prev ? prev.dayHint : undefined),
        memo: it.memo !== undefined && it.memo !== "" ? it.memo : (prev ? prev.memo : it.memo),
        text: it.text || (prev ? prev.text : "")
      };
      doneMap.set(keyId, entry);
    };
    const collectDone = (dict) => {
      Object.values(dict || {}).forEach((arr) => {
        (arr || []).forEach((it) => {
          if (!it || !it.id) return;
          const keyId = (it.id === "q1-7" && it.pillarId === 6) ? "q1-fin" : it.id;
          recordPrev(keyId, it);
          const targets = splitMap[keyId];
          if (Array.isArray(targets)) {
            targets.forEach((tid) => recordPrev(tid, it));
          }
        });
      });
    };
    collectDone(prevCascade.quarters);
    collectDone(prevCascade.months);
    collectDone(prevCascade.weeks);

    const applyDone = (dict) => {
      Object.values(dict || {}).forEach((arr) => {
        (arr || []).forEach((it) => {
          const prev = it && it.id ? doneMap.get(it.id) : null;
          if (prev) {
            it.done = prev.done;
            if (prev.doneUnits) it.doneUnits = prev.doneUnits;
            if (it.div === "rnd" && prev.userEstPages !== null && prev.userEstPages !== undefined) {
              it.estPages = prev.userEstPages;
            }
            if (prev.dailyLogs) it.dailyLogs = prev.dailyLogs;
            if (prev.dayHint && !it.dayHint) it.dayHint = prev.dayHint;
            if (prev.memo !== undefined && !it.memo) it.memo = prev.memo;
          }
          if (it && it.div && it.div !== "rnd" && Object.prototype.hasOwnProperty.call(it, "estPages")) {
            delete it.estPages;
          }
        });
      });
    };
    applyDone(nextCascade.quarters);
    applyDone(nextCascade.months);
    applyDone(nextCascade.weeks);

    const mergeCustomCards = (prevArr, nextArr) => {
      const out = Array.isArray(nextArr) ? nextArr.slice() : [];
      const idSet = new Set(out.map((x) => x && x.id).filter(Boolean));
      (Array.isArray(prevArr) ? prevArr : []).forEach((it) => {
        if (!it || !it.id) return;
        const normId = (it.id === "q1-7" && it.pillarId === 6) ? "q1-fin" : it.id;
        if (idSet.has(normId) || splitMap[normId]) return;
        const copy = JSON.parse(JSON.stringify(it));
        if (copy.div && copy.div !== "rnd") delete copy.estPages;
        out.push(copy);
        idSet.add(normId);
      });
      return out;
    };
    nextCascade.quarters.Q1 = mergeCustomCards(prevCascade.quarters && prevCascade.quarters.Q1, nextCascade.quarters.Q1);
    nextCascade.months["2026-12"] = mergeCustomCards(prevCascade.months && prevCascade.months["2026-12"], nextCascade.months["2026-12"]);

    if (prevCascade.weeks && Array.isArray(prevCascade.weeks["2026-12-W51"]) && prevCascade.weeks["2026-12-W51"].length > 0) {
      const w51 = prevCascade.weeks["2026-12-W51"].map((it) => {
        if (!it) return it;
        const copy = JSON.parse(JSON.stringify(it));
        if (copy.div && copy.div !== "rnd") delete copy.estPages;
        return copy;
      });
      const hasPartTime = w51.some((it) => it && String(it.text || "").includes("알바"));
      if (!hasPartTime) {
        const finParent = (nextCascade.months["2026-12"] || []).find((m) => m && m.pillarId === 6);
        w51.push({ id: "w2651-pt", pillarId: 6, div: "fin", text: "알바", done: false, parentId: finParent ? finParent.id : null, finType: "parttime", estMinutes: 495, dayHint: "일" });
      }
      nextCascade.weeks["2026-12-W51"] = w51;
    }

    const normPlanTxt = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
    const prev52 = (prevCascade.weeks && prevCascade.weeks["2026-12-W52"]) || [];
    prev52.forEach((it) => {
      if (!it || !it.id) return;
      const is18 = it.pillarId === 1 && /\b18\b|18\s*(헌법|언어|자료|상황|오답|PSAT)/.test(String(it.text || ""));
      if (!is18) return;
      const nt = normPlanTxt(it.text);
      if (it.done) {
        if (!nextCascade.weeks["2026-12-W52"].some((x) => x && (x.id === it.id || (nt && normPlanTxt(x.text) === nt)))) {
          nextCascade.weeks["2026-12-W52"].push(JSON.parse(JSON.stringify(it)));
        }
      } else {
        nextCascade.weeks["2026-12-W53"] = nextCascade.weeks["2026-12-W53"] || [];
        if (!nextCascade.weeks["2026-12-W53"].some((x) => x && (x.id === it.id || (nt && normPlanTxt(x.text) === nt)))) {
          nextCascade.weeks["2026-12-W53"].push(JSON.parse(JSON.stringify(it)));
        }
      }
    });

    Object.entries(prevCascade.weeks || {}).forEach(([wk, arr]) => {
      if (wk === "2026-12-W51" || !Array.isArray(arr)) return;
      nextCascade.weeks[wk] = nextCascade.weeks[wk] || [];
      const existingIds = new Set(nextCascade.weeks[wk].map((it) => it && it.id).filter(Boolean));
      arr.forEach((it) => {
        if (!it || !it.id || existingIds.has(it.id) || splitMap[it.id]) return;
        const idStr = String(it.id);
        const isUserOrCarry = Boolean(it.isCustom) || idStr.startsWith("carry-") || idStr.startsWith("adopt-") || idStr.startsWith("pw-") || idStr.startsWith("pt-") || Boolean(it.carriedFrom);
        if (isUserOrCarry) {
          const copy = JSON.parse(JSON.stringify(it));
          if (copy.div && copy.div !== "rnd") delete copy.estPages;
          nextCascade.weeks[wk].push(copy);
          existingIds.add(it.id);
        }
      });
    });

    p27.cascade = nextCascade;
    p27.planMasterVersion = 11;
    return p27;
  }

  function isFrozenWeekKey(wKey) {
    const k = String(wKey || "");
    if (!k) return false;
    if (FROZEN_WEEKS_BASE.includes(k)) return true;
    const meta = window.HSPC && window.HSPC.WEEK_META_2027 && window.HSPC.WEEK_META_2027[k];
    if (meta && meta.endDate && String(meta.endDate) <= PLAN_FREEZE_CUTOFF) return true;
    return false;
  }

  function isFutureWeekAfterCutoff(wKey) {
    const k = String(wKey || "");
    if (!k || isFrozenWeekKey(k)) return false;
    const meta = window.HSPC && window.HSPC.WEEK_META_2027 && window.HSPC.WEEK_META_2027[k];
    if (meta && meta.startDate) return String(meta.startDate) > PLAN_FREEZE_CUTOFF;
    return k > "2026-12-W53";
  }

  function hasAnyDailyLog(item) {
    return Boolean(
      item &&
      item.dailyLogs &&
      typeof item.dailyLogs === "object" &&
      Object.values(item.dailyLogs).some((v) => Number(v) > 0)
    );
  }

  function hasW53PreCutoffProgress(item) {
    if (!item || typeof item !== "object") return false;
    if (item.frozen === true || Boolean(item.done) || Number(item.doneUnits || 0) > 0) return true;
    if (item.dailyLogs && typeof item.dailyLogs === "object") {
      return Object.entries(item.dailyLogs).some(([k, v]) => {
        if (!(Number(v) > 0)) return false;
        if (W53_PRE_CUTOFF_DAYS.includes(k)) return true;
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && k <= PLAN_FREEZE_CUTOFF) return true;
        return false;
      });
    }
    return false;
  }

  function ensurePlanFreezeLayer(p27) {
    if (!p27 || typeof p27 !== "object") return p27;
    p27.cascade = p27.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
    p27.cascade.quarters = p27.cascade.quarters || { Q1: [], Q2: [], Q3: [], Q4: [] };
    p27.cascade.months = p27.cascade.months || {};
    p27.cascade.weeks = p27.cascade.weeks || {};
    p27.frozenWeeks = (p27.frozenWeeks && typeof p27.frozenWeeks === "object") ? p27.frozenWeeks : {};
    p27.freezeCutoff = PLAN_FREEZE_CUTOFF;

    const candidateKeys = new Set([
      ...FROZEN_WEEKS_BASE,
      ...Object.keys(p27.frozenWeeks),
      ...Object.keys(p27.cascade.weeks).filter((wk) => isFrozenWeekKey(wk))
    ]);
    candidateKeys.forEach((wk) => {
      if (!isFrozenWeekKey(wk)) return;
      if (Array.isArray(p27.frozenWeeks[wk])) {
        p27.cascade.weeks[wk] = JSON.parse(JSON.stringify(p27.frozenWeeks[wk]));
      } else if (Array.isArray(p27.cascade.weeks[wk])) {
        p27.frozenWeeks[wk] = JSON.parse(JSON.stringify(p27.cascade.weeks[wk]));
      }
    });
    return p27;
  }

  // v10.2: v11 -> v12 비파괴 마이그레이션 (사용자 실기입 estPages·done:true·헌법 제3편 304단위 100% 보존)
  function migratePlanMasterV12(p27) {
    if (!p27 || typeof p27 !== "object" || !window.HSPC.create2027MasterCascade) return p27;
    if ((Number(p27.planMasterVersion) || 0) < 11) {
      migratePlanMasterV11(p27);
    }
    const targetVer = 12;
    const splitMap = window.HSPC.PLAN_V11_SPLIT_IR_MAP || {};
    const nextCascade = window.HSPC.create2027MasterCascade();
    const prevCascade = p27.cascade || { quarters: {}, months: {}, weeks: {} };
    const part3Re = /^3\.([1-5])\s/;

    // Collect user progress/estPages by ID (never overwrite user-entered R&D estPages)
    const prevById = new Map();
    const recordPrev = (keyId, it) => {
      const prev = prevById.get(keyId);
      const isRnd = it.div === "rnd" || Number(it.pillarId) === 1 || Number(it.pillarId) === 2;
      const curEst = isRnd && Number.isFinite(Number(it.estPages)) && Number(it.estPages) > 0 ? Number(it.estPages) : null;
      prevById.set(keyId, {
        done: Boolean(it.done) || Boolean(prev && prev.done),
        doneUnits: Math.max(Number(it.doneUnits) || 0, Number(prev && prev.doneUnits) || 0),
        userEstPages: curEst !== null ? curEst : (prev ? prev.userEstPages : null),
        dailyLogs: it.dailyLogs ? JSON.parse(JSON.stringify(it.dailyLogs)) : (prev ? prev.dailyLogs : null),
        dayHint: it.dayHint || (prev ? prev.dayHint : undefined),
        memo: it.memo !== undefined && it.memo !== "" ? it.memo : (prev ? prev.memo : it.memo)
      });
    };
    const collectDict = (dict) => {
      Object.values(dict || {}).forEach((arr) => {
        (arr || []).forEach((it) => {
          if (!it || !it.id) return;
          const keyId = (it.id === "q1-7" && it.pillarId === 6) ? "q1-fin" : it.id;
          recordPrev(keyId, it);
          const targets = splitMap[keyId];
          if (Array.isArray(targets)) targets.forEach((tid) => recordPrev(tid, it));
        });
      });
    };
    collectDict(prevCascade.quarters);
    collectDict(prevCascade.months);
    collectDict(prevCascade.weeks);

    // Apply preserved progress & R&D estPages onto v12 seed
    const applyDict = (dict) => {
      Object.values(dict || {}).forEach((arr) => {
        (arr || []).forEach((it) => {
          if (!it) return;
          const prev = it.id ? prevById.get(it.id) : null;
          if (prev) {
            it.done = prev.done;
            if (prev.doneUnits) it.doneUnits = prev.doneUnits;
            if (it.div === "rnd" && prev.userEstPages !== null && prev.userEstPages !== undefined) {
              it.estPages = prev.userEstPages;
            }
            if (prev.dailyLogs) it.dailyLogs = prev.dailyLogs;
            if (prev.dayHint && !it.dayHint) it.dayHint = prev.dayHint;
            if (prev.memo !== undefined && !it.memo) it.memo = prev.memo;
          }
          if (it.div && it.div !== "rnd" && Object.prototype.hasOwnProperty.call(it, "estPages")) {
            delete it.estPages;
          }
        });
      });
    };
    applyDict(nextCascade.quarters);
    applyDict(nextCascade.months);
    applyDict(nextCascade.weeks);

    // Preserve custom quarter/month cards
    const mergeCustomCards = (prevArr, nextArr) => {
      const out = Array.isArray(nextArr) ? nextArr.slice() : [];
      const idSet = new Set(out.map((x) => x && x.id).filter(Boolean));
      (Array.isArray(prevArr) ? prevArr : []).forEach((it) => {
        if (!it || !it.id) return;
        const normId = (it.id === "q1-7" && it.pillarId === 6) ? "q1-fin" : it.id;
        if (idSet.has(normId) || splitMap[normId]) return;
        const copy = JSON.parse(JSON.stringify(it));
        if (copy.div && copy.div !== "rnd") delete copy.estPages;
        out.push(copy);
        idSet.add(normId);
      });
      return out;
    };
    Object.keys(prevCascade.quarters || {}).forEach((qk) => {
      nextCascade.quarters[qk] = mergeCustomCards(prevCascade.quarters[qk], nextCascade.quarters[qk]);
    });
    Object.keys(prevCascade.months || {}).forEach((mk) => {
      nextCascade.months[mk] = mergeCustomCards(prevCascade.months[mk], nextCascade.months[mk]);
    });

    // Preserve W51 user snapshot 100%
    if (prevCascade.weeks && Array.isArray(prevCascade.weeks["2026-12-W51"]) && prevCascade.weeks["2026-12-W51"].length > 0) {
      const w51 = prevCascade.weeks["2026-12-W51"].map((it) => {
        if (!it) return it;
        const copy = JSON.parse(JSON.stringify(it));
        if (copy.div && copy.div !== "rnd") delete copy.estPages;
        return copy;
      });
      if (!w51.some((it) => it && String(it.text || "").includes("알바"))) {
        const finParent = (nextCascade.months["2026-12"] || []).find((m) => m && m.pillarId === 6);
        w51.push({ id: "w2651-pt", pillarId: 6, div: "fin", text: "알바", done: false, parentId: finParent ? finParent.id : null, finType: "parttime", estMinutes: 495, dayHint: "일" });
      }
      nextCascade.weeks["2026-12-W51"] = w51;
    }

    // Track user-owned Constitutional Law Part 3 items (3.1~3.5) to prevent duplication or estPages loss
    const userPart3Secs = new Set();
    const isPart3Card = (it) => it && Number(it.pillarId) === 1 && part3Re.test(String(it.text || "").trim());
    Object.entries(prevCascade.weeks || {}).forEach(([wk, arr]) => {
      if (wk === "2026-12-W51" || !Array.isArray(arr)) return;
      arr.forEach((it) => {
        if (!isPart3Card(it)) return;
        const m = String(it.text || "").trim().match(part3Re);
        if (m) userPart3Secs.add(`3.${m[1]}`);
      });
    });

    // Drop duplicate seed Part 3 cards where user already owns that exact 3.x unit
    if (userPart3Secs.size > 0) {
      Object.keys(nextCascade.weeks || {}).forEach((wk) => {
        if (!Array.isArray(nextCascade.weeks[wk])) return;
        nextCascade.weeks[wk] = nextCascade.weeks[wk].filter((it) => {
          if (!isPart3Card(it)) return true;
          const m = String(it.text || "").trim().match(part3Re);
          return !(m && userPart3Secs.has(`3.${m[1]}`));
        });
      });
    }

    // Re-insert user-owned Part 3 cards, done:true items, custom/carry/adopt/pw cards, and any items with logs/units
    Object.entries(prevCascade.weeks || {}).forEach(([wk, arr]) => {
      if (wk === "2026-12-W51" || !Array.isArray(arr)) return;
      nextCascade.weeks[wk] = nextCascade.weeks[wk] || [];
      const existingIds = new Set(nextCascade.weeks[wk].map((it) => it && it.id).filter(Boolean));
      arr.forEach((it) => {
        if (!it || !it.id || existingIds.has(it.id) || splitMap[it.id]) return;
        const idStr = String(it.id);
        const hasLogs = it.dailyLogs && typeof it.dailyLogs === "object" && Object.values(it.dailyLogs).some((v) => Number(v) > 0);
        const isUserOrCarry = Boolean(it.isCustom) || idStr.startsWith("carry-") || idStr.startsWith("adopt-") || idStr.startsWith("pw-") || idStr.startsWith("pt-") || Boolean(it.carriedFrom);
        const keepInPlace = isPart3Card(it) || Boolean(it.done) || isUserOrCarry || hasLogs || Number(it.doneUnits || 0) > 0;
        if (keepInPlace) {
          const copy = JSON.parse(JSON.stringify(it));
          if (copy.div && copy.div !== "rnd") delete copy.estPages;
          nextCascade.weeks[wk].push(copy);
          existingIds.add(it.id);
        }
      });
    });

    // Final sweep: strip non-R&D estPages across the entire cascade
    const stripEst = (dict) => {
      Object.values(dict || {}).forEach((arr) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((it) => {
          if (it && it.div && it.div !== "rnd" && Object.prototype.hasOwnProperty.call(it, "estPages")) {
            delete it.estPages;
          }
        });
      });
    };
    stripEst(nextCascade.quarters);
    stripEst(nextCascade.months);
    stripEst(nextCascade.weeks);

    p27.cascade = nextCascade;
    p27.planMasterVersion = targetVer;
    return p27;
  }

  // v10.2.2 (Plan-A): Diff-Only 미래 주차 업서트 + <= 2026-12-30 영구 동결 + 53W 오염 2건 정밀 적출
  function migratePlanMasterV13(p27) {
    if (!p27 || typeof p27 !== "object") return p27;
    p27.cascade = p27.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
    p27.cascade.quarters = p27.cascade.quarters || { Q1: [], Q2: [], Q3: [], Q4: [] };
    p27.cascade.months = p27.cascade.months || {};
    p27.cascade.weeks = p27.cascade.weeks || {};

    ensurePlanFreezeLayer(p27);

    // 1) 53W 오염 2건(w2653-r2a1, w2653-pre) 정밀 적출 + 진행/완료 항목 frozen: true 스냅샷 고정
    const w53 = p27.cascade.weeks["2026-12-W53"];
    if (Array.isArray(w53)) {
      const cleaned = [];
      w53.forEach((it) => {
        if (!it || typeof it !== "object") return;
        const isContam = W53_CONTAMINATION_IDS.includes(String(it.id || ""));
        const isProtected = it.frozen === true || Boolean(it.done) || Number(it.doneUnits || 0) > 0 || Boolean(it.isCustom) || hasAnyDailyLog(it);
        if (isContam && !isProtected) return;
        if (hasW53PreCutoffProgress(it)) it.frozen = true;
        cleaned.push(it);
      });
      p27.cascade.weeks["2026-12-W53"] = cleaned;
    }

    // 2) 기존 사용자 제3편(3.1~3.5) 보유 섹션 수집 (미래 주차 중복 삽입 차단)
    const part3Re = /^3\.([1-5])\s/;
    const isPart3Card = (it) => it && Number(it.pillarId) === 1 && part3Re.test(String(it.text || "").trim());
    const userPart3Secs = new Set();
    Object.values(p27.cascade.weeks || {}).forEach((arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((it) => {
        if (!isPart3Card(it)) return;
        const m = String(it.text || "").trim().match(part3Re);
        if (m) userPart3Secs.add(`3.${m[1]}`);
      });
    });

    // 3) 전체 cascade 교체 금지 — 미래 시드 id 기준 Diff-Only 업서트
    const stripNonRnd = (it) => {
      if (it && it.div && it.div !== "rnd" && Object.prototype.hasOwnProperty.call(it, "estPages")) {
        delete it.estPages;
      }
      return it;
    };
    const seedCascade = typeof window.HSPC.create2027MasterCascade === "function"
      ? window.HSPC.create2027MasterCascade()
      : null;

    if (seedCascade) {
      Object.entries(seedCascade.quarters || {}).forEach(([qk, seedArr]) => {
        if (!Array.isArray(seedArr)) return;
        if (!Array.isArray(p27.cascade.quarters[qk])) {
          p27.cascade.quarters[qk] = seedArr.map((s) => stripNonRnd(JSON.parse(JSON.stringify(s))));
          return;
        }
        const curArr = p27.cascade.quarters[qk];
        const existingIds = new Set(curArr.map((x) => x && x.id).filter(Boolean));
        const hasLegacyQ1Fin = qk === "Q1" && curArr.some((x) => x && x.id === "q1-7" && Number(x.pillarId) === 6);
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id) return;
          if (sItem.id === "q1-fin" && hasLegacyQ1Fin) return;
          if (!existingIds.has(sItem.id)) {
            curArr.push(stripNonRnd(JSON.parse(JSON.stringify(sItem))));
            existingIds.add(sItem.id);
          }
        });
      });

      Object.entries(seedCascade.months || {}).forEach(([mk, seedArr]) => {
        if (!Array.isArray(seedArr) || mk <= "2026-12") return;
        if (!Array.isArray(p27.cascade.months[mk])) {
          p27.cascade.months[mk] = seedArr.map((s) => stripNonRnd(JSON.parse(JSON.stringify(s))));
          return;
        }
        const curArr = p27.cascade.months[mk];
        const byId = new Map();
        curArr.forEach((x) => { if (x && x.id) byId.set(x.id, x); });
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id) return;
          const existing = byId.get(sItem.id);
          if (!existing) {
            const copy = stripNonRnd(JSON.parse(JSON.stringify(sItem)));
            curArr.push(copy);
            byId.set(copy.id, copy);
            return;
          }
          if (existing.frozen === true || existing.done === true || Number(existing.doneUnits || 0) > 0 || existing.isCustom === true || hasAnyDailyLog(existing)) {
            return;
          }
          existing.text = sItem.text;
          existing.pillarId = sItem.pillarId;
          existing.div = sItem.div;
          existing.parentId = sItem.parentId;
          if (sItem.estVideos !== undefined) existing.estVideos = sItem.estVideos;
          if (sItem.estMinutes !== undefined) existing.estMinutes = sItem.estMinutes;
          stripNonRnd(existing);
        });
      });

      Object.entries(seedCascade.weeks || {}).forEach(([wk, seedArr]) => {
        if (!Array.isArray(seedArr) || !isFutureWeekAfterCutoff(wk)) return;
        if (!Array.isArray(p27.cascade.weeks[wk])) {
          p27.cascade.weeks[wk] = seedArr
            .filter((sItem) => {
              if (!isPart3Card(sItem)) return true;
              const m = String(sItem.text || "").trim().match(part3Re);
              return !(m && userPart3Secs.has(`3.${m[1]}`));
            })
            .map((s) => stripNonRnd(JSON.parse(JSON.stringify(s))));
          return;
        }
        const curArr = p27.cascade.weeks[wk];
        const byId = new Map();
        curArr.forEach((x) => { if (x && x.id) byId.set(x.id, x); });
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id) return;
          const existing = byId.get(sItem.id);
          if (!existing) {
            if (isPart3Card(sItem)) {
              const m = String(sItem.text || "").trim().match(part3Re);
              if (m && userPart3Secs.has(`3.${m[1]}`)) return;
            }
            const copy = stripNonRnd(JSON.parse(JSON.stringify(sItem)));
            curArr.push(copy);
            byId.set(copy.id, copy);
            return;
          }
          if (existing.frozen === true || existing.done === true || Number(existing.doneUnits || 0) > 0 || existing.isCustom === true || hasAnyDailyLog(existing)) {
            return;
          }
          existing.text = sItem.text;
          existing.pillarId = sItem.pillarId;
          existing.div = sItem.div;
          existing.parentId = sItem.parentId;
          if (sItem.dayHint !== undefined) existing.dayHint = sItem.dayHint;
          if (sItem.finType !== undefined) existing.finType = sItem.finType;
          if (sItem.estMinutes !== undefined) existing.estMinutes = sItem.estMinutes;
          if (sItem.estVideos !== undefined) existing.estVideos = sItem.estVideos;
          if (sItem.targetVolumeKg !== undefined) existing.targetVolumeKg = sItem.targetVolumeKg;
          if (sItem.workoutPhase !== undefined) existing.workoutPhase = sItem.workoutPhase;
          if (sItem.isExam !== undefined) existing.isExam = sItem.isExam;
          if (existing.div === "rnd") {
            if (!(Number(existing.estPages) > 0) && Number(sItem.estPages) > 0) {
              existing.estPages = sItem.estPages;
            }
          } else {
            delete existing.estPages;
          }
        });
      });
    }

    p27.planMasterVersion = PLAN_V13_VERSION;
    p27.freezeCutoff = PLAN_FREEZE_CUTOFF;
    ensurePlanFreezeLayer(p27);
    return p27;
  }

  // v10.2.5 (Plan-Fix-1): 53W 미시작 헌법 3.2~3.5 분산(완료·진행분 무손상) + 미래 미완료 시드 Diff-Only 정제 + required <= 95 반영
  function migratePlanMasterV14(p27) {
    if (!p27 || typeof p27 !== "object") return p27;
    if ((Number(p27.planMasterVersion) || 0) < PLAN_V13_VERSION) {
      migratePlanMasterV13(p27);
    }
    p27.cascade = p27.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
    p27.cascade.quarters = p27.cascade.quarters || { Q1: [], Q2: [], Q3: [], Q4: [] };
    p27.cascade.months = p27.cascade.months || {};
    p27.cascade.weeks = p27.cascade.weeks || {};

    ensurePlanFreezeLayer(p27);

    const part3AllRe = /^3\.([1-5])\s/;
    const isPart3Card = (it) => it && Number(it.pillarId) === 1 && part3AllRe.test(String(it.text || "").trim());
    const getPart3Key = (it) => {
      if (!isPart3Card(it)) return "";
      const m = String(it.text || "").trim().match(part3AllRe);
      return m ? `3.${m[1]}` : "";
    };
    const isStartedOrFrozen = (it) => Boolean(
      !it ||
      it.frozen === true ||
      it.done === true ||
      Number(it.doneUnits || 0) > 0 ||
      hasAnyDailyLog(it) ||
      hasW53PreCutoffProgress(it)
    );
    const dispersedIds = new Set();

    // 1) W53 미시작 헌법 3.2(65)·3.3(46)·3.4(20)·3.5(88) -> 2027-01-W1~W3 정상 분산 (완료·진행분 1바이트 무수정)
    const w53 = p27.cascade.weeks["2026-12-W53"];
    if (Array.isArray(w53)) {
      const keepW53 = [];
      w53.forEach((it) => {
        if (!it || typeof it !== "object") return;
        const p3Key = getPart3Key(it);
        const targetSpec = p3Key ? PLAN_V14_DISPERSE_MAP[p3Key] : null;
        if (!targetSpec || isStartedOrFrozen(it) || it.done === true || Number(it.doneUnits || 0) > 0) {
          keepW53.push(it);
          return;
        }
        const destKey = targetSpec.targetWeek;
        p27.cascade.weeks[destKey] = Array.isArray(p27.cascade.weeks[destKey]) ? p27.cascade.weeks[destKey] : [];
        const destArr = p27.cascade.weeks[destKey];
        const moved = JSON.parse(JSON.stringify(it));
        moved.parentId = targetSpec.parentId;
        moved.text = targetSpec.text;
        moved.dayHint = targetSpec.dayHint;
        moved.tier = "required";
        moved.div = "rnd";
        moved.pillarId = 1;
        moved.dispersedFrom = "2026-12-W53";
        if (moved.id) dispersedIds.add(String(moved.id));
        const existIdx = destArr.findIndex((x) => x && (x.id === moved.id || getPart3Key(x) === p3Key));
        if (existIdx < 0) {
          destArr.unshift(moved);
        } else if (!isStartedOrFrozen(destArr[existIdx]) && destArr[existIdx].id !== moved.id) {
          destArr[existIdx] = moved;
        }
      });
      p27.cascade.weeks["2026-12-W53"] = keepW53;
    }

    // 2) 미래 월간(>2026-12) · 미래 주간(startDate > 2026-12-30) Diff-Only 정제 (사용자 완료/진행/커스텀/이월 보존)
    const stripNonRnd = (it) => {
      if (it && it.div && it.div !== "rnd" && Object.prototype.hasOwnProperty.call(it, "estPages")) {
        delete it.estPages;
      }
      return it;
    };
    const isProtectedFuture = (it) => {
      if (!it || typeof it !== "object") return false;
      const idStr = String(it.id || "");
      return Boolean(
        it.frozen === true ||
        it.done === true ||
        Number(it.doneUnits || 0) > 0 ||
        it.isCustom === true ||
        it.borrowedFromWeek ||
        it.preCompletedInWeek ||
        hasAnyDailyLog(it) ||
        dispersedIds.has(idStr) ||
        it.dispersedFrom === "2026-12-W53" ||
        idStr.startsWith("carry-") ||
        idStr.startsWith("adopt-") ||
        idStr.startsWith("pw-") ||
        idStr.startsWith("pt-")
      );
    };
    const seedCascade = typeof window.HSPC.create2027MasterCascade === "function"
      ? window.HSPC.create2027MasterCascade()
      : null;

    if (seedCascade) {
      Object.entries(seedCascade.months || {}).forEach(([mk, seedArr]) => {
        if (!Array.isArray(seedArr) || mk <= "2026-12") return;
        if (!Array.isArray(p27.cascade.months[mk])) {
          p27.cascade.months[mk] = seedArr.map((s) => stripNonRnd(JSON.parse(JSON.stringify(s))));
          return;
        }
        const curArr = p27.cascade.months[mk];
        const byId = new Map();
        curArr.forEach((x) => { if (x && x.id) byId.set(x.id, x); });
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id) return;
          const existing = byId.get(sItem.id);
          if (!existing) {
            const copy = stripNonRnd(JSON.parse(JSON.stringify(sItem)));
            curArr.push(copy);
            byId.set(copy.id, copy);
            return;
          }
          if (isProtectedFuture(existing)) return;
          existing.text = sItem.text;
          existing.pillarId = sItem.pillarId;
          existing.div = sItem.div;
          existing.parentId = sItem.parentId;
          if (sItem.estVideos !== undefined) existing.estVideos = sItem.estVideos;
          if (sItem.estMinutes !== undefined) existing.estMinutes = sItem.estMinutes;
          stripNonRnd(existing);
        });
      });

      Object.entries(seedCascade.weeks || {}).forEach(([wk, seedArr]) => {
        if (!Array.isArray(seedArr) || !isFutureWeekAfterCutoff(wk)) return;
        const seedById = new Map();
        seedArr.forEach((sItem) => { if (sItem && sItem.id) seedById.set(sItem.id, sItem); });

        if (!Array.isArray(p27.cascade.weeks[wk])) {
          p27.cascade.weeks[wk] = seedArr.map((s) => stripNonRnd(JSON.parse(JSON.stringify(s))));
          return;
        }

        // 미시작 구식/금지어/삭제 대상 시드 카드 제거 (완료·진행·커스텀·이월·분산된 3.2~3.5는 100% 보존)
        const kept = [];
        const seenIds = new Set();
        const weekPart3Secs = new Set();
        p27.cascade.weeks[wk].forEach((it) => {
          if (!it || typeof it !== "object") return;
          const idStr = String(it.id || "");
          if (isProtectedFuture(it)) {
            kept.push(it);
            if (idStr) seenIds.add(idStr);
            const p3k = getPart3Key(it);
            if (p3k) weekPart3Secs.add(p3k);
            return;
          }
          const sItem = idStr ? seedById.get(idStr) : null;
          if (!sItem || PLAN_V14_FORBIDDEN_RE.test(String(it.text || ""))) {
            return;
          }
          existingSyncFromSeed(it, sItem);
          kept.push(it);
          seenIds.add(idStr);
          const p3k = getPart3Key(it);
          if (p3k) weekPart3Secs.add(p3k);
        });

        // 신규 v14 시드 카드 업서트 (같은 주차에 분산된 3.2~3.5가 이미 있으면 중복 삽입 방지 + required <= 90 유지)
        const calcReqU = (arr) => arr.reduce((s, x) => s + (x && x.div === "rnd" && x.tier !== "optional" ? Number(x.estPages || 0) : 0), 0);
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id || seenIds.has(sItem.id)) return;
          const p3k = getPart3Key(sItem);
          if (p3k && weekPart3Secs.has(p3k)) return;
          if (weekPart3Secs.size > 0 && /^헌법 3\./.test(String(sItem.text || "").trim())) return;
          const copy = stripNonRnd(JSON.parse(JSON.stringify(sItem)));
          if (copy.div === "rnd" && copy.tier !== "optional" && calcReqU(kept) + Number(copy.estPages || 0) > 90) {
            copy.tier = "optional";
          }
          kept.push(copy);
          seenIds.add(sItem.id);
          if (p3k) weekPart3Secs.add(p3k);
        });

        p27.cascade.weeks[wk] = kept;
      });
    }

    p27.planMasterVersion = PLAN_V14_VERSION;
    p27.freezeCutoff = PLAN_FREEZE_CUTOFF;
    ensurePlanFreezeLayer(p27);
    return p27;

    function existingSyncFromSeed(existing, sItem) {
      existing.text = sItem.text;
      existing.pillarId = sItem.pillarId;
      existing.div = sItem.div;
      existing.parentId = sItem.parentId;
      existing.dayHint = sItem.dayHint !== undefined ? sItem.dayHint : existing.dayHint;
      existing.tier = sItem.tier || "required";
      if (sItem.finType !== undefined) existing.finType = sItem.finType;
      if (sItem.estMinutes !== undefined) existing.estMinutes = sItem.estMinutes;
      if (sItem.estVideos !== undefined) existing.estVideos = sItem.estVideos;
      if (sItem.targetVolumeKg !== undefined) existing.targetVolumeKg = sItem.targetVolumeKg;
      if (sItem.workoutPhase !== undefined) existing.workoutPhase = sItem.workoutPhase;
      if (sItem.isExam !== undefined) existing.isExam = sItem.isExam;
      if (sItem.unitId !== undefined) existing.unitId = sItem.unitId;
      if (existing.div === "rnd") {
        if (Number(sItem.estPages) > 0) existing.estPages = sItem.estPages;
      } else {
        delete existing.estPages;
      }
    }
  }

  // v10.2.8 (Plan-Fix-2): <= 2026-12-30 무변경 + 2027-01-W1 이후만 seed v13 (65단원 unitWeight 1:1 · 3과목 전 기간 병행) 갱신
  function migratePlanMasterV15(p27) {
    if (!p27 || typeof p27 !== "object") return p27;
    if ((Number(p27.planMasterVersion) || 0) < PLAN_V14_VERSION) {
      migratePlanMasterV14(p27);
    }
    p27.cascade = p27.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
    p27.cascade.quarters = p27.cascade.quarters || { Q1: [], Q2: [], Q3: [], Q4: [] };
    p27.cascade.months = p27.cascade.months || {};
    p27.cascade.weeks = p27.cascade.weeks || {};

    ensurePlanFreezeLayer(p27);

    const stripNonRnd = (it) => {
      if (it && it.div && it.div !== "rnd" && Object.prototype.hasOwnProperty.call(it, "estPages")) {
        delete it.estPages;
      }
      return it;
    };
    const isUnstartedOldPagePart3 = (it) => Boolean(
      it &&
      Number(it.pillarId) === 1 &&
      /^3\.[2-5]\s/.test(String(it.text || "").trim()) &&
      Number(it.estPages || 0) >= 20 &&
      it.frozen !== true &&
      it.done !== true &&
      Number(it.doneUnits || 0) === 0 &&
      !hasAnyDailyLog(it)
    );
    const isStartedOrUserOwned = (it) => {
      if (!it || typeof it !== "object") return false;
      const idStr = String(it.id || "");
      if (it.frozen === true || it.done === true || Number(it.doneUnits || 0) > 0 || hasAnyDailyLog(it)) return true;
      if (it.isCustom === true || it.borrowedFromWeek || it.preCompletedInWeek) return true;
      if (idStr.startsWith("carry-") || idStr.startsWith("pw-") || idStr.startsWith("pt-")) return true;
      if (idStr.startsWith("adopt-") && it.dispersedFrom !== "2026-12-W53" && !isUnstartedOldPagePart3(it)) return true;
      return false;
    };
    const seedCascade = typeof window.HSPC.create2027MasterCascade === "function"
      ? window.HSPC.create2027MasterCascade()
      : null;

    if (seedCascade) {
      // 1) 분기 노드 갱신 (완료/커스텀 보존)
      Object.entries(seedCascade.quarters || {}).forEach(([qk, seedArr]) => {
        if (!Array.isArray(seedArr)) return;
        if (!Array.isArray(p27.cascade.quarters[qk])) {
          p27.cascade.quarters[qk] = seedArr.map((s) => stripNonRnd(JSON.parse(JSON.stringify(s))));
          return;
        }
        const curArr = p27.cascade.quarters[qk];
        const byId = new Map();
        curArr.forEach((x) => { if (x && x.id) byId.set(x.id, x); });
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id) return;
          const ex = byId.get(sItem.id);
          if (!ex) {
            const copy = stripNonRnd(JSON.parse(JSON.stringify(sItem)));
            curArr.push(copy);
            byId.set(copy.id, copy);
            return;
          }
          if (ex.done === true || ex.isCustom === true || ex.frozen === true) return;
          ex.text = sItem.text;
          ex.pillarId = sItem.pillarId;
          ex.div = sItem.div;
        });
      });

      // 2) 미래 주간(startDate > "2026-12-30")만 갱신 — W51~W53 완전 미접촉
      const keptParentIdsByMonth = {};
      Object.entries(seedCascade.weeks || {}).forEach(([wk, seedArr]) => {
        if (!Array.isArray(seedArr) || !isFutureWeekAfterCutoff(wk)) return;
        const prevArr = Array.isArray(p27.cascade.weeks[wk]) ? p27.cascade.weeks[wk] : [];
        const keptUser = prevArr.filter((it) => isStartedOrUserOwned(it));
        const keptById = new Map();
        keptUser.forEach((it) => { if (it && it.id) keptById.set(it.id, it); });

        const nextArr = [];
        const addedIds = new Set();
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id) return;
          if (keptById.has(sItem.id)) {
            nextArr.push(keptById.get(sItem.id));
          } else {
            nextArr.push(stripNonRnd(JSON.parse(JSON.stringify(sItem))));
          }
          addedIds.add(sItem.id);
        });
        keptUser.forEach((it) => {
          if (!it || (it.id && addedIds.has(it.id))) return;
          nextArr.push(it);
          if (it.id) addedIds.add(it.id);
          if (it.parentId) {
            const mk = wk.slice(0, 7);
            keptParentIdsByMonth[mk] = keptParentIdsByMonth[mk] || new Set();
            keptParentIdsByMonth[mk].add(it.parentId);
          }
        });
        p27.cascade.weeks[wk] = nextArr;
      });

      // 3) 미래 월간(> "2026-12") 정합화 (완료·커스텀·참조 중 노드만 보존, 구 직렬 부모 제거)
      Object.entries(seedCascade.months || {}).forEach(([mk, seedArr]) => {
        if (!Array.isArray(seedArr) || mk <= "2026-12") return;
        const prevArr = Array.isArray(p27.cascade.months[mk]) ? p27.cascade.months[mk] : [];
        const refSet = keptParentIdsByMonth[mk] || new Set();
        const keptMonth = prevArr.filter((m) => m && (m.done === true || m.isCustom === true || m.frozen === true || refSet.has(m.id)));
        const keptById = new Map();
        keptMonth.forEach((m) => { if (m && m.id) keptById.set(m.id, m); });

        const nextMonth = [];
        const addedIds = new Set();
        seedArr.forEach((sItem) => {
          if (!sItem || !sItem.id) return;
          if (keptById.has(sItem.id)) {
            nextMonth.push(keptById.get(sItem.id));
          } else {
            nextMonth.push(stripNonRnd(JSON.parse(JSON.stringify(sItem))));
          }
          addedIds.add(sItem.id);
        });
        keptMonth.forEach((m) => {
          if (!m || (m.id && addedIds.has(m.id))) return;
          nextMonth.push(m);
          if (m.id) addedIds.add(m.id);
        });
        p27.cascade.months[mk] = nextMonth;
      });
    }

    p27.planMasterVersion = PLAN_V16_VERSION;
    p27.seedMasterVersion = (window.HSPC && window.HSPC.PLAN_MASTER_VERSION) || 13;
    p27.freezeCutoff = PLAN_FREEZE_CUTOFF;
    ensurePlanFreezeLayer(p27);
    return p27;
  }

  function reconcileExpiredBorrowedTasks(stateObj, todayStr) {
    const weeks = stateObj && stateObj.plans && stateObj.plans["2027"] && stateObj.plans["2027"].cascade && stateObj.plans["2027"].cascade.weeks;
    const meta = (window.HSPC && window.HSPC.WEEK_META_2027) || {};
    const tStr = todayStr || (window.HSPC && window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : "");
    if (!weeks || !tStr) return 0;
    let returned = 0;
    Object.keys(weeks).forEach((wk) => {
      const endD = meta[wk] && meta[wk].endDate;
      if (!endD || endD >= tStr) return;
      const arr = weeks[wk];
      if (!Array.isArray(arr)) return;
      const next = arr.filter((it) => {
        if (it && it.borrowedFromWeek && !it.done && Number(it.doneUnits || 0) === 0) {
          returned += 1;
          return false;
        }
        return true;
      });
      if (next.length !== arr.length) weeks[wk] = next;
    });
    return returned;
  }

  function getInbodyPairForWeek(inbodyList, startDate, endDate) {
    const list = (inbodyList || []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const fallback = { muscleKg: 31.7, fatKg: 14.5, fatPct: 20.6 };
    if (!list.length) return { prev: fallback, cur: fallback };
    const upToEnd = list.filter((ib) => ib.date <= endDate);
    if (!upToEnd.length) return { prev: list[0], cur: list[0] };
    const cur = upToEnd[upToEnd.length - 1];
    const inWeek = upToEnd.filter((ib) => ib.date >= startDate);
    if (inWeek.length > 0) {
      const beforeWeek = list.filter((ib) => ib.date < startDate);
      const prev = beforeWeek.length ? beforeWeek[beforeWeek.length - 1] : cur;
      return { prev, cur };
    }
    return { prev: cur, cur };
  }

  function ensureClosedPastWeeks(stateObj, todayStr) {
    const WeekUtils = window.HSPC.WeekUtils;
    const Engine = window.HSPC.Engine;
    if (!WeekUtils || !Engine) return;
    const rawList = Array.isArray(stateObj.weeklyEarningsHistory) ? stateObj.weeklyEarningsHistory : [];
    const byClosed = new Map();

    rawList.forEach((w) => {
      if (!w || !w.closedAt || !w.incomeStatement) return;
      const meta = WeekUtils.getWeekMetaForDate(w.closedAt);
      const enriched = Object.assign({}, w, {
        weekCode: w.weekCode || WeekUtils.parseWeekCode(w.weekLabel) || meta.weekCode,
        startDate: w.startDate || meta.startDate,
        endDate: w.endDate || meta.endDate,
        weekLabel: w.weekLabel || meta.weekLabel
      });
      byClosed.set(enriched.closedAt, enriched);
    });

    const weeksSeen = new Map();
    (stateObj.dailyRecords || []).forEach((r) => {
      if (!r || !r.date) return;
      const meta = WeekUtils.getWeekMetaForDate(r.date);
      if (meta.endDate < todayStr) {
        if (!weeksSeen.has(meta.endDate)) weeksSeen.set(meta.endDate, meta);
      }
    });

    const sortedMetas = Array.from(weeksSeen.values()).sort((a, b) => a.endDate.localeCompare(b.endDate));
    sortedMetas.forEach((meta) => {
      if (byClosed.has(meta.endDate)) return;
      const wRecs = (stateObj.dailyRecords || []).filter((r) => r.date >= meta.startDate && r.date <= meta.endDate);
      if (wRecs.length < 4) return;
      const histSoFar = Array.from(byClosed.values()).sort((a, b) => a.closedAt.localeCompare(b.closedAt));
      const latestClose = wRecs[wRecs.length - 1]?.market?.close || 17000;
      const ibPair = getInbodyPairForWeek(stateObj.inbodySeries, meta.startDate, meta.endDate);
      const fin = Engine.computeWeeklyFinancials(
        wRecs,
        stateObj.dailyRecords,
        stateObj.company,
        histSoFar,
        latestClose,
        ibPair.prev,
        0,
        0,
        { excludeClosedAt: meta.endDate, curInbody: ibPair.cur }
      );
      byClosed.set(meta.endDate, {
        weekCode: meta.weekCode,
        startDate: meta.startDate,
        endDate: meta.endDate,
        weekLabel: meta.weekLabel,
        closedAt: meta.endDate,
        avgClose: fin.metrics.avgClose,
        kpis: fin.kpis,
        incomeStatement: fin.incomeStatement,
        cashFlow: {
          endingCash: fin.metrics.endingCash,
          operating: fin.incomeStatement.netIncome + fin.incomeStatement.depreciation,
          investing: 0,
          financing: 0
        },
        autoSettled: true,
        irQuestions: [],
        ceoAnswers: {}
      });
    });

    stateObj.weeklyEarningsHistory = Array.from(byClosed.values()).sort((a, b) => a.closedAt.localeCompare(b.closedAt));
  }

  function normalizeState(parsed) {
    const Templates = window.HSPC.Templates;
    const WeekUtils = window.HSPC.WeekUtils;
    const seed = createDefaultState();
    const todayStr = window.HSPC.getTodayLocalStr();
    parsed.partialRecords = parsed.partialRecords || {};
    parsed.dailyRecords = Array.isArray(parsed.dailyRecords) ? parsed.dailyRecords : seed.dailyRecords;
    const baseTs = Number(parsed.lastModifiedMs || 0);
    const defaultSecTs = {
      dailyRecords: baseTs,
      partialRecords: baseTs,
      plans: baseTs,
      study: baseTs,
      workout: baseTs,
      studyTimer: baseTs,
      news: baseTs,
      approvals: baseTs,
      settings: baseTs
    };
    parsed.sectionUpdatedAt = Object.assign({}, defaultSecTs, parsed.sectionUpdatedAt || {});

    if (!parsed.activeDraft) {
      parsed.activeDraft = seed.activeDraft;
    } else if (parsed.activeDraft.date && parsed.activeDraft.date < todayStr) {
      const oldDate = parsed.activeDraft.date;
      const alreadyCommitted = parsed.dailyRecords.some((r) => r.date === oldDate);
      if (!alreadyCommitted && !parsed.partialRecords[oldDate] && hasMeaningfulDraftInput(parsed.activeDraft)) {
        parsed.partialRecords[oldDate] = {
          date: oldDate,
          dayOfWeek: parsed.activeDraft.dayOfWeek || (Templates ? Templates.getKoreanDayOfWeek(oldDate) : ""),
          actuals: JSON.parse(JSON.stringify(parsed.activeDraft.actuals))
        };
      }
      parsed.activeDraft = seed.activeDraft;
      parsed.activeDraft.date = todayStr;
      parsed.activeDraft.dayOfWeek = Templates ? Templates.getKoreanDayOfWeek(todayStr) : "";
    }
    if (
      parsed.activeDraft &&
      parsed.activeDraft.actuals &&
      parsed.activeDraft.actuals.healthcare &&
      Number(parsed.activeDraft.actuals.healthcare.weightKg) === 68.8 &&
      !hasNonWeightDraftInput(parsed.activeDraft)
    ) {
      parsed.activeDraft.actuals.healthcare.weightKg = null;
    }

    const recMap = new Map(seed.dailyRecords.map((r) => [r.date, r]));
    parsed.dailyRecords.forEach((r) => {
      if (r && r.date) recMap.set(r.date, r);
    });
    parsed.dailyRecords = Array.from(recMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const mergedPartial = Object.assign({}, seed.partialRecords || {});
    Object.entries(parsed.partialRecords || {}).forEach(([dt, val]) => {
      if (!recMap.has(dt) && val) mergedPartial[dt] = val;
    });
    parsed.partialRecords = mergedPartial;

    parsed.migrations = parsed.migrations || {};
    parsed.customEvents = (parsed.customEvents || []).filter(
      (ev) => !(ev && ev.date === "2026-12-16" && String(ev.title || "").includes("인바디"))
    );
    parsed.publishedReports = parsed.publishedReports || [];
    const rawDel = parsed.deletedIds && typeof parsed.deletedIds === "object" ? parsed.deletedIds : {};
    parsed.deletedIds = {
      customEvents: Object.assign({}, rawDel.customEvents && typeof rawDel.customEvents === "object" ? rawDel.customEvents : {}),
      timerLogs: Object.assign({}, rawDel.timerLogs && typeof rawDel.timerLogs === "object" ? rawDel.timerLogs : {}),
      reports: Object.assign({}, rawDel.reports && typeof rawDel.reports === "object" ? rawDel.reports : {}),
      approvals: Object.assign({}, rawDel.approvals && typeof rawDel.approvals === "object" ? rawDel.approvals : {})
    };
    parsed.approvals = Array.isArray(parsed.approvals) ? parsed.approvals : [];
    parsed.monthlyEarningsHistory = Array.isArray(parsed.monthlyEarningsHistory)
      ? parsed.monthlyEarningsHistory
      : JSON.parse(JSON.stringify(seed.monthlyEarningsHistory || []));
    parsed.consensusHistory = Object.assign(
      {},
      seed.consensusHistory || {},
      parsed.consensusHistory || {}
    );
    parsed.marketEvents = Array.isArray(parsed.marketEvents) ? parsed.marketEvents : [];
    parsed.news = Array.isArray(parsed.news) ? parsed.news : [];

    if (!parsed.migrations.v20261219_cleanupWorkout1219) {
      if (parsed.workout) {
        if (Array.isArray(parsed.workout.history)) {
          parsed.workout.history = parsed.workout.history.filter((h) => h && h.date !== "2026-12-19");
        }
        if (parsed.workout.activeSession && parsed.workout.activeSession.date === "2026-12-19") {
          parsed.workout.activeSession = null;
        }
      }
      const fixHc1219 = (obj) => {
        if (!obj || !obj.actuals || !obj.actuals.healthcare) return;
        obj.actuals.healthcare.workedOut = true;
        obj.actuals.healthcare.volumeKg = 9255;
        if (Number(obj.actuals.healthcare.upperVolumeKg) > 9255) {
          obj.actuals.healthcare.upperVolumeKg = 9255;
        }
      };
      const rec1219 = parsed.dailyRecords.find((r) => r && r.date === "2026-12-19");
      if (rec1219) fixHc1219(rec1219);
      if (parsed.partialRecords && parsed.partialRecords["2026-12-19"]) {
        fixHc1219(parsed.partialRecords["2026-12-19"]);
      }
      if (parsed.activeDraft && parsed.activeDraft.date === "2026-12-19") {
        const curVol = Number(parsed.activeDraft.actuals?.healthcare?.volumeKg || 0);
        if (curVol > 0 && curVol !== 9255) fixHc1219(parsed.activeDraft);
      }
      parsed.migrations.v20261219_cleanupWorkout1219 = true;
    }

    if (!parsed.migrations.v20261219_fix1216Reports) {
      parsed.publishedReports.forEach((rep) => {
        if (!rep || rep.date !== "2026-12-16") return;
        const txtHint = `${rep.periodType || ""} ${rep.label || ""} ${rep.text || ""}`;
        if (rep.periodType === "인바디" || txtHint.includes("인바디")) {
          rep.date = "2026-12-14";
          rep.periodType = "인바디";
          rep.periodKey = "2026-12-14";
          rep.label = "2026년 12월 2주차 인바디 (12.14)";
        } else if (rep.periodType === "주간" || txtHint.includes("주간") || txtHint.includes("50W")) {
          rep.date = "2026-12-12";
          rep.periodType = "주간";
          rep.weekCode = "50W";
          rep.periodKey = "50W";
          rep.label = "2026년 12월 2주차 (50W)";
        }
      });
      if (Array.isArray(parsed.inbodySeries)) {
        const ib1216 = parsed.inbodySeries.find((i) => i && i.date === "2026-12-16");
        if (ib1216) {
          const has1214 = parsed.inbodySeries.some((i) => i && i.date === "2026-12-14");
          if (!has1214) {
            ib1216.date = "2026-12-14";
          } else {
            parsed.inbodySeries = parsed.inbodySeries.filter((i) => i && i.date !== "2026-12-16");
          }
          parsed.inbodySeries.sort((a, b) => a.date.localeCompare(b.date));
        }
      }
      parsed.migrations.v20261219_fix1216Reports = true;
    }

    parsed.schemaVersion = Math.max(LOCAL_SCHEMA_VERSION, Number(parsed.schemaVersion || 0));
    if (parsed.fy2026ClosingSnapshot === undefined) parsed.fy2026ClosingSnapshot = null;
    if (!Array.isArray(parsed.agentColumns)) parsed.agentColumns = [];
    if (!parsed.offDays || typeof parsed.offDays !== "object") parsed.offDays = {};
    if (!parsed.routineChecks || typeof parsed.routineChecks !== "object") parsed.routineChecks = {};
    if (!parsed.routineLayouts || typeof parsed.routineLayouts !== "object") parsed.routineLayouts = {};
    if (!parsed.mediaMonthlySnapshots || typeof parsed.mediaMonthlySnapshots !== "object") parsed.mediaMonthlySnapshots = {};
    if (!parsed.mediaPipeline || typeof parsed.mediaPipeline !== "object") {
      parsed.mediaPipeline = { stage: "plan", title: "", lastUploadDate: "", active: false, updatedAt: 0 };
    }
    if (!parsed.inbodyUnavailable || typeof parsed.inbodyUnavailable !== "object") parsed.inbodyUnavailable = {};
    if (!Array.isArray(parsed.carryOverTray)) parsed.carryOverTray = [];
    if (!parsed.financeMeta || typeof parsed.financeMeta !== "object") {
      parsed.financeMeta = { availableCashKrw: 0, idleCashKrw: 0, stockPortfolioValue: 0, usdKrwRef: 1380, rewardSpentByMonth: {} };
    }
    parsed.taxDividend2027 = Object.assign(
      { isaLimitType: "general", isaNonTaxUsedKrw: 0, pensionContribKrw: 0, irpContribKrw: 0, dividends: [], updatedAt: 0 },
      parsed.taxDividend2027 && typeof parsed.taxDividend2027 === "object" ? parsed.taxDividend2027 : {}
    );
    if (!Array.isArray(parsed.taxDividend2027.dividends)) parsed.taxDividend2027.dividends = [];
    parsed.deletedIds = parsed.deletedIds && typeof parsed.deletedIds === "object" ? parsed.deletedIds : {};
    if (!parsed.deletedIds.carryOverTray || typeof parsed.deletedIds.carryOverTray !== "object") {
      parsed.deletedIds.carryOverTray = {};
    }
    if (!parsed.deletedIds.dividends || typeof parsed.deletedIds.dividends !== "object") {
      parsed.deletedIds.dividends = {};
    }

    parsed.plans = parsed.plans || {};
    if (!parsed.plans["2027"] && seed.plans && seed.plans["2027"]) {
      parsed.plans["2027"] = seed.plans["2027"];
      parsed.plans["2027"].planMasterVersion = PLAN_V16_VERSION;
      parsed.plans["2027"].seedMasterVersion = (window.HSPC && window.HSPC.PLAN_MASTER_VERSION) || 13;
      ensurePlanFreezeLayer(parsed.plans["2027"]);
      parsed.migrations.v20261219_planMasterV7 = true;
      parsed.migrations.v20261226_planMasterV10 = true;
      parsed.migrations.v20261230_planMasterV11 = true;
      parsed.migrations.v20261230_planMasterV12 = true;
      parsed.migrations.v20261231_planMasterV13 = true;
      parsed.migrations.v20261231_planMasterV14 = true;
      parsed.migrations.v20261231_planMasterV15 = true;
      parsed.migrations.v20270101_planMasterV16 = true;
    } else if (parsed.plans["2027"]) {
      const p27 = parsed.plans["2027"];
      if ((Number(p27.planMasterVersion) || 0) < PLAN_V16_VERSION || !parsed.migrations.v20270101_planMasterV16) {
        migratePlanMasterV15(p27);
        parsed.migrations.v20261219_planMasterV7 = true;
        parsed.migrations.v20261226_planMasterV10 = true;
        parsed.migrations.v20261230_planMasterV11 = true;
        parsed.migrations.v20261230_planMasterV12 = true;
        parsed.migrations.v20261231_planMasterV13 = true;
        parsed.migrations.v20261231_planMasterV14 = true;
        parsed.migrations.v20261231_planMasterV15 = true;
        parsed.migrations.v20270101_planMasterV16 = true;
      } else {
        p27.cascade = p27.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
      }
      ensurePlanFreezeLayer(p27);
      reconcileExpiredBorrowedTasks(parsed, todayStr);
    }

    const ibMap = new Map(seed.inbodySeries.map((i) => [i.date, i]));
    (parsed.inbodySeries || []).forEach((i) => {
      if (i && i.date) ibMap.set(i.date, i);
    });
    parsed.inbodySeries = Array.from(ibMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const wtMap = new Map((seed.externalWeightHistory || []).map((w) => [w.date, w]));
    (parsed.externalWeightHistory || []).forEach((w) => {
      if (w && w.date && Number.isFinite(Number(w.weightKg))) wtMap.set(w.date, { date: w.date, weightKg: Number(w.weightKg) });
    });
    parsed.externalWeightHistory = Array.from(wtMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    parsed.weeklyGuidance = parsed.weeklyGuidance || seed.weeklyGuidance;
    parsed.company = parsed.company || seed.company;
    parsed.savingsAccounts = parsed.savingsAccounts || seed.savingsAccounts;

    const LEGACY_CONST_UNIT_MAP = {
      "sn-c25-1": { target: "sn-c25", label: "2.5.1" },
      "sn-c25-2": { target: "sn-c25", label: "2.5.2" },
      "sn-c25-3": { target: "sn-c25", label: "2.5.3" },
      "sn-c25-4": { target: "sn-c25", label: "2.5.4" },
      "sn-c25-5": { target: "sn-c25", label: "2.5.5" },
      "sn-c25-6": { target: "sn-c25", label: "2.5.6" },
      "sn-c26-1": { target: "sn-c26", label: "2.6.1" },
      "sn-c26-2": { target: "sn-c26", label: "2.6.2" },
      "sn-c26-3": { target: "sn-c26", label: "2.6.3" },
      "sn-c26-4": { target: "sn-c26", label: "2.6.4" },
      "sn-c26-5": { target: "sn-c26", label: "2.6.5" },
      "sn-c26-6": { target: "sn-c26", label: "2.6.6" },
      "sn-c27-1": { target: "sn-c27", label: "2.7" },
      "sn-c31-1": { target: "sn-c31", label: "3.1.1" },
      "sn-c31-2": { target: "sn-c31", label: "3.1.2" },
      "sn-c31-3": { target: "sn-c31", label: "3.1.3" },
      "sn-c32-1": { target: "sn-c32", label: "3.2.1" },
      "sn-c32-2": { target: "sn-c32", label: "3.2.2" },
      "sn-c32-3": { target: "sn-c32", label: "3.2.3" },
      "sn-c33-1": { target: "sn-c33", label: "3.3.1" },
      "sn-c33-2": { target: "sn-c33", label: "3.3.2" },
      "sn-c33-3": { target: "sn-c33", label: "3.3.3" },
      "sn-c-r2-1": { target: "sn-c21", label: "2회독①" },
      "sn-c-r2-2": { target: "sn-c23", label: "2회독②" }
    };
    if (parsed.study && typeof parsed.study === "object") {
      parsed.study.completedUnits = parsed.study.completedUnits || {};
      parsed.study.legacyCompletedSubSteps = parsed.study.legacyCompletedSubSteps || {};
      parsed.study.solvedConstIds = Array.isArray(parsed.study.solvedConstIds) ? parsed.study.solvedConstIds : [];
      parsed.study.priorityReviewUnits = parsed.study.priorityReviewUnits || {};
      Object.entries(LEGACY_CONST_UNIT_MAP).forEach(([legacyId, info]) => {
        const lRec = parsed.study.completedUnits[legacyId];
        if (lRec && (lRec.rounds > 0 || lRec.attempts > 0 || lRec.bestAcc > 0 || lRec.lastDate)) {
          const arr = Array.isArray(parsed.study.legacyCompletedSubSteps[info.target])
            ? parsed.study.legacyCompletedSubSteps[info.target]
            : [];
          const existingIdx = arr.findIndex((x) => x && x.legacyId === legacyId);
          const entry = {
            legacyId,
            label: info.label,
            record: JSON.parse(JSON.stringify(lRec))
          };
          if (existingIdx >= 0) arr[existingIdx] = entry;
          else arr.push(entry);
          parsed.study.legacyCompletedSubSteps[info.target] = arr;
        }
        if (parsed.study.priorityReviewUnits[legacyId]) {
          parsed.study.priorityReviewUnits[info.target] = true;
        }
      });
      if (Array.isArray(parsed.study.wrongBank)) {
        parsed.study.wrongBank.forEach((w) => {
          if (w && w.unitId && LEGACY_CONST_UNIT_MAP[w.unitId] && !w.legacyUnitId) {
            w.legacyUnitId = w.unitId;
            w.unitId = LEGACY_CONST_UNIT_MAP[w.unitId].target;
          }
        });
      }
      if (Array.isArray(parsed.study.remedialSteps)) {
        parsed.study.remedialSteps.forEach((rem) => {
          if (rem && rem.rootUnitId && LEGACY_CONST_UNIT_MAP[rem.rootUnitId] && !rem.legacyRootUnitId) {
            rem.legacyRootUnitId = rem.rootUnitId;
            rem.rootUnitId = LEGACY_CONST_UNIT_MAP[rem.rootUnitId].target;
          }
        });
      }
    }

    parsed.studyTimer = parsed.studyTimer || seed.studyTimer;

    const timerByDate = new Map();
    (parsed.studyTimer.logs || []).forEach((l) => {
      if (l && l.date && l.date < todayStr && Number(l.minutes) > 0) {
        timerByDate.set(l.date, (timerByDate.get(l.date) || 0) + Number(l.minutes));
      }
    });
    timerByDate.forEach((mins, dt) => {
      if (recMap.has(dt)) return;
      if (!parsed.partialRecords[dt]) {
        const baseDraft = JSON.parse(JSON.stringify(seed.activeDraft));
        baseDraft.date = dt;
        baseDraft.dayOfWeek = Templates ? Templates.getKoreanDayOfWeek(dt) : "";
        parsed.partialRecords[dt] = { date: dt, dayOfWeek: baseDraft.dayOfWeek, actuals: baseDraft.actuals };
      }
      const rnd = parsed.partialRecords[dt].actuals?.rnd;
      if (rnd && (rnd.studyMinutes === null || rnd.studyMinutes === undefined || rnd.studyMinutes === 0)) {
        rnd.studyMinutes = mins;
      }
    });

    parsed.weeklyEarningsHistory = (parsed.weeklyEarningsHistory || seed.weeklyEarningsHistory).filter(
      (w) => w && !String(w.weekLabel || "").includes("잠정")
    );

    if (!parsed.migrations.v20261219_seedHistoryConsensusAndMonthly) {
      const mList = parsed.monthlyEarningsHistory || [];
      const novSeed = (seed.monthlyEarningsHistory || [])[0];
      if (novSeed) {
        const idx = mList.findIndex((m) => m && m.monthKey === "2026-11");
        if (idx >= 0) mList[idx] = JSON.parse(JSON.stringify(novSeed));
        else mList.push(JSON.parse(JSON.stringify(novSeed)));
        mList.sort((a, b) => String(a.monthKey || "").localeCompare(String(b.monthKey || "")));
      }
      parsed.monthlyEarningsHistory = mList;

      parsed.weeklyEarningsHistory.forEach((w) => {
        if (!w || !w.incomeStatement) return;
        const code = String(w.weekCode || "");
        const curNonOp = Number(w.incomeStatement.nonOpProfit || 0);
        if ((code === "47W" || code === "48W") && curNonOp <= -50000000) {
          w.incomeStatement.nonOpProfit = -1121918;
          w.incomeStatement.netIncome = Number(w.incomeStatement.operatingProfit || 0) + Number(w.incomeStatement.financialIncome || 0) - 1121918;
        } else if (code === "49W" && curNonOp <= -50000000) {
          w.incomeStatement.nonOpProfit = -1193836;
          w.incomeStatement.netIncome = Number(w.incomeStatement.operatingProfit || 0) + Number(w.incomeStatement.financialIncome || 0) - 1193836;
        }
      });

      parsed.company = parsed.company || seed.company;
      if (!Array.isArray(parsed.company.bondHistory) || parsed.company.bondHistory.length === 0) {
        parsed.company.bondHistory = JSON.parse(JSON.stringify(seed.company.bondHistory || []));
      }
      parsed.consensusHistory = Object.assign({}, seed.consensusHistory || {}, parsed.consensusHistory || {});
      parsed.migrations.v20261219_seedHistoryConsensusAndMonthly = true;
    }

    if (!parsed.migrations.v20261220_workout10Units) {
      const weeksObj = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.weeks;
      if (weeksObj) {
        const woRe = /^(Pull|Push|Legs|Upper|Lower)\b/i;
        Object.entries(weeksObj).forEach(([wk, arr]) => {
          if (isFrozenWeekKey(wk)) return;
          (arr || []).forEach((it) => {
            if (!it || it.frozen === true) return;
            if (Number(it.pillarId) === 3 && woRe.test(String(it.text || "").trim())) {
              it.targetVolumeKg = 10000;
              if (it.estPages !== undefined) delete it.estPages;
            }
          });
        });
      }
      parsed.migrations.v20261220_workout10Units = true;
    }

    if (!parsed.migrations.v20261228_dedupW53) {
      const w53 = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.weeks && parsed.plans["2027"].cascade.weeks["2026-12-W53"];
      if (Array.isArray(w53)) {
        const normT = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
        const dupRe = /^w2652-[4-8]$/;
        const survivors = w53.filter((it) => !(it && it.frozen !== true && dupRe.test(String(it.id || ""))));
        const dups = w53.filter((it) => it && it.frozen !== true && dupRe.test(String(it.id || "")));
        dups.forEach((d) => {
          const match = survivors.find((s) => s && (
            (normT(s.text) && normT(s.text) === normT(d.text)) ||
            (/^w2653-[3-7]$/.test(String(s.id || "")) && Number(String(s.id).slice(-1)) === Number(String(d.id).slice(-1)) - 1)
          ));
          if (match && match.frozen !== true) {
            if (d.done) match.done = true;
            if (Number(d.doneUnits || 0) > Number(match.doneUnits || 0)) match.doneUnits = Number(d.doneUnits);
          }
        });
        parsed.plans["2027"].cascade.weeks["2026-12-W53"] = survivors;
      }
      parsed.migrations.v20261228_dedupW53 = true;
    }

    if (!parsed.migrations.v20261228_stripNonRndEstPages) {
      const cas = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade;
      const stripEst = (arr) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((it) => {
          if (!it || it.frozen === true || it.estPages === undefined) return;
          const div = it.div || (Number(it.pillarId) === 1 || Number(it.pillarId) === 2 ? "rnd" : "other");
          if (div !== "rnd") delete it.estPages;
        });
      };
      if (cas) {
        Object.values(cas.quarters || {}).forEach(stripEst);
        Object.values(cas.months || {}).forEach(stripEst);
        Object.entries(cas.weeks || {}).forEach(([wk, arr]) => {
          if (isFrozenWeekKey(wk)) return;
          stripEst(arr);
        });
      }
      parsed.migrations.v20261228_stripNonRndEstPages = true;
    }

    if (!parsed.migrations.v20261220_fix51wNewsGuidance && Array.isArray(parsed.news)) {
      parsed.news.forEach((n) => {
        if (!n || n.category !== "earnings") return;
        const is51 = String(n.headline || "").includes("51W") || String(n.date || "") === "2026-12-19";
        if (!is51) return;
        const wks = Array.isArray(n.weaknesses) ? n.weaknesses : [];
        const badIdx = wks.findIndex((w) => String(w || "").includes("R&D 순공시간") && String(w || "").includes("미달") && String(w || "").includes("25.0h"));
        if (badIdx >= 0) {
          const mH = String(wks[badIdx]).match(/(\d+(?:\.\d+)?)h/);
          const actualH = mH ? mH[1] : "21.4";
          wks.splice(badIdx, 1);
          n.weaknesses = wks;
          n.strengths = Array.isArray(n.strengths) ? n.strengths : [];
          const fixMsg = `R&D 순공시간 ${actualH}h 목표(20.0h) 달성`;
          if (!n.strengths.some((s) => String(s || "").includes("R&D 순공시간"))) {
            n.strengths.push(fixMsg);
          }
        }
      });
      parsed.migrations.v20261220_fix51wNewsGuidance = true;
    }

    if (!parsed.migrations.v20261220_fixEarningsEffectiveDate) {
      if (Array.isArray(parsed.marketEvents) && WeekUtils) {
        parsed.marketEvents.forEach((ev) => {
          if (ev && ev.type === "EARNINGS" && !ev.effectiveDate && ev.date) {
            ev.effectiveDate = WeekUtils.addDaysStr(ev.date, 1);
          }
        });
      }
      if (Array.isArray(parsed.intradayAfterHoursQueue)) {
        parsed.intradayAfterHoursQueue = parsed.intradayAfterHoursQueue.filter((q) => q && q.type !== "EARNINGS");
      }
      parsed.migrations.v20261220_fixEarningsEffectiveDate = true;
    }

    if (!parsed.migrations.v20261220_recoverCarriedTasks) {
      const weeksObj = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.weeks;
      const monthsObj = (parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.months) || {};
      if (weeksObj) {
        const calcDoneU = (task) => {
          const est = Math.max(0, Math.round(Number(task.estPages) || 0));
          if (task.dailyLogs && typeof task.dailyLogs === "object") {
            const vals = Object.values(task.dailyLogs);
            if (vals.some((v) => Number(v) > 0)) {
              const s = vals.reduce((acc, v) => acc + Math.max(0, Math.round(Number(v) || 0)), 0);
              return est > 0 ? Math.min(est, s) : s;
            }
          }
          if (task.done) return est;
          const du = Math.max(0, Math.round(Number(task.doneUnits) || 0));
          return est > 0 ? Math.min(est, du) : du;
        };
        const weekKeys = Object.keys(weeksObj);
        weekKeys.forEach((fromWKey) => {
          if (isFrozenWeekKey(fromWKey)) return;
          const fromList = weeksObj[fromWKey];
          if (!Array.isArray(fromList)) return;
          const removeIds = new Set();
          fromList.forEach((t) => {
            if (!t || t.frozen === true || !t.carriedTo || isFrozenWeekKey(t.carriedTo)) return;
            const toWKey = t.carriedTo;
            weeksObj[toWKey] = Array.isArray(weeksObj[toWKey]) ? weeksObj[toWKey] : [];
            const targetList = weeksObj[toWKey];
            const hasCopy = targetList.some((it) => it && (it.sourceTaskId === t.id || String(it.id || "").startsWith(`carry-${t.id}-`)));
            const est = Math.max(0, Math.round(Number(t.estPages) || 0));
            const doneU = calcDoneU(t);
            const baseTitle = String(t.text || "").replace(/\s*\(이월\)\s*$/, "");
            const targetMonthKey = toWKey.slice(0, 7);
            const fromMonthKey = fromWKey.slice(0, 7);
            const targetMList = monthsObj[targetMonthKey] || [];
            const targetParentId = targetMonthKey === fromMonthKey
              ? t.parentId
              : ((targetMList.find((mn) => mn && mn.pillarId === t.pillarId) || {}).id || null);

            if (!hasCopy) {
              if (doneU === 0) {
                targetList.push({
                  id: `carry-${t.id}-rec`,
                  sourceTaskId: t.id,
                  pillarId: t.pillarId,
                  div: t.div,
                  text: baseTitle,
                  done: false,
                  parentId: targetParentId,
                  estPages: est,
                  targetVolumeKg: t.targetVolumeKg,
                  dayHint: t.dayHint || "월",
                  carriedFrom: fromWKey
                });
                removeIds.add(t.id);
              } else if (Number(t.carriedOutUnits) > 0 || est > doneU) {
                const rem = Number(t.carriedOutUnits) > 0 ? Number(t.carriedOutUnits) : Math.max(0, est - doneU);
                targetList.push({
                  id: `carry-${t.id}-rec`,
                  sourceTaskId: t.id,
                  pillarId: t.pillarId,
                  div: t.div,
                  text: baseTitle,
                  done: false,
                  parentId: targetParentId,
                  estPages: rem,
                  dayHint: t.dayHint || "월",
                  carriedFrom: fromWKey
                });
              }
            } else if (doneU === 0) {
              removeIds.add(t.id);
            }
          });
          if (removeIds.size > 0) {
            weeksObj[fromWKey] = fromList.filter((t) => !t || !removeIds.has(t.id));
          }
        });
      }
      parsed.migrations.v20261220_recoverCarriedTasks = true;
    }

    if (!parsed.migrations.v20261220_fixDanglingWeekParents) {
      const weeksObj = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.weeks;
      const monthsObj = (parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.months) || {};
      if (weeksObj) {
        Object.entries(weeksObj).forEach(([wk, arr]) => {
          if (isFrozenWeekKey(wk) || !Array.isArray(arr)) return;
          const mList = Array.isArray(monthsObj[wk.slice(0, 7)]) ? monthsObj[wk.slice(0, 7)] : [];
          const mIdSet = new Set(mList.map((m) => m && m.id).filter(Boolean));
          arr.forEach((w) => {
            if (!w || w.frozen === true || !w.parentId) return;
            if (!mIdSet.has(w.parentId)) {
              const matchM = mList.length > 0 ? mList.find((m) => m && m.pillarId === w.pillarId) : null;
              w.parentId = matchM ? matchM.id : null;
            }
          });
        });
      }
      parsed.migrations.v20261220_fixDanglingWeekParents = true;
    }

    parsed.company = parsed.company || seed.company;
    if (!Array.isArray(parsed.company.bondHistory)) {
      parsed.company.bondHistory = JSON.parse(JSON.stringify(seed.company.bondHistory || []));
    }

    if (!parsed.migrations.v95Replay20261220) {
      parsed.migrations.v95Replay20261220 = true;
    }
    if (!parsed.migrations.v951ChainRepair20261220_22) {
      parsed.migrations.v951ChainRepair20261220_22 = true;
    }

    ensureClosedPastWeeks(parsed, todayStr);
    if (!parsed.workout && window.HSPC.createDefaultWorkoutState) {
      parsed.workout = window.HSPC.createDefaultWorkoutState();
    } else if (parsed.workout && Array.isArray(parsed.workout.routines) && parsed.workout.activeRoutinePlan !== "2027 1st Routine" && window.HSPC.WORKOUT_ROUTINES_2027_1ST) {
      if (!parsed.workout.legacyRoutines2026) {
        parsed.workout.legacyRoutines2026 = JSON.parse(JSON.stringify(parsed.workout.routines));
      }
      const r27 = window.HSPC.WORKOUT_ROUTINES_2027_1ST;
      const pull27 = r27.find((r) => r && r.id === "rt-pull");
      const latEx = pull27 && (pull27.exercises || []).find((e) => e && e.id === "ex-27r1-pull-lat-pulldown");
      const push27 = r27.find((r) => r && r.id === "rt-push");
      const benchEx = push27 && (push27.exercises || []).find((e) => e && e.id === "ex-27r1-push-bench");
      const curPull = parsed.workout.routines.find((r) => r && r.id === "rt-pull");
      if (curPull && latEx && Array.isArray(curPull.exercises) && !curPull.exercises.some((e) => e && (e.id === latEx.id || String(e.name || "").toLowerCase() === "lat pull down"))) {
        curPull.exercises.splice(Math.min(2, curPull.exercises.length), 0, JSON.parse(JSON.stringify(latEx)));
        curPull.season = "2027 1st Routine";
      }
      const curPush = parsed.workout.routines.find((r) => r && r.id === "rt-push");
      if (curPush && benchEx && Array.isArray(curPush.exercises) && !curPush.exercises.some((e) => e && (e.id === benchEx.id || String(e.name || "").toLowerCase() === "bench press"))) {
        curPush.exercises.splice(Math.min(1, curPush.exercises.length), 0, JSON.parse(JSON.stringify(benchEx)));
        curPush.season = "2027 1st Routine";
      }
      parsed.workout.activeRoutinePlan = "2027 1st Routine";
    }
    if (!Number.isFinite(Number(parsed.ledgerVersion)) || Number(parsed.ledgerVersion) < 1) {
      parsed.ledgerVersion = 1;
    }

    const stripCarryTag = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((it) => {
        if (!it || it.frozen === true) return;
        if (typeof it.text === "string" && /\(\uC774\uC6D4\)/.test(it.text)) {
          it.text = it.text.replace(/\s*\(\uC774\uC6D4\)\s*/g, " ").trim();
        }
      });
    };
    const p27Strip = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade;
    if (p27Strip) {
      Object.values(p27Strip.quarters || {}).forEach(stripCarryTag);
      Object.values(p27Strip.months || {}).forEach(stripCarryTag);
      Object.entries(p27Strip.weeks || {}).forEach(([wk, arr]) => {
        if (isFrozenWeekKey(wk)) return;
        stripCarryTag(arr);
      });
    }
    stripCarryTag(parsed.carryOverTray);

    return parsed;
  }

  function pruneStateJson(st) {
    if (!st || typeof st !== "object") return JSON.stringify(st);
    const copy = JSON.parse(JSON.stringify(st));
    if (Array.isArray(copy.intradayHistory) && copy.intradayHistory.length > 5) {
      copy.intradayHistory = copy.intradayHistory
        .slice()
        .sort((a, b) => String(a?.date || "").localeCompare(String(b?.date || "")))
        .slice(-5);
    } else if (copy.intradayHistory && typeof copy.intradayHistory === "object" && !Array.isArray(copy.intradayHistory)) {
      const keys = Object.keys(copy.intradayHistory).sort();
      while (keys.length > 5) delete copy.intradayHistory[keys.shift()];
    }
    if (Array.isArray(copy.news) && copy.news.length > 50) {
      copy.news = copy.news.slice(0, 50);
    }
    return JSON.stringify(copy);
  }

  function loadLocalState() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      let migratedFrom = null;
      if (!raw) {
        for (const legacyKey of LEGACY_STORAGE_KEYS) {
          const legacyRaw = localStorage.getItem(legacyKey);
          if (legacyRaw) {
            raw = legacyRaw;
            migratedFrom = legacyKey;
            break;
          }
        }
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.dailyRecords) && parsed.dailyRecords.length > 0) {
          const needsV95Persist = !(parsed.migrations && parsed.migrations.v95Replay20261220);
          const needsV951Persist = !(parsed.migrations && parsed.migrations.v951ChainRepair20261220_22);
          const needsV10Persist = Number(parsed.schemaVersion || 0) < LOCAL_SCHEMA_VERSION || !(parsed.migrations && parsed.migrations.v20261226_planMasterV10);
          const needsV12Persist = !(parsed.migrations && parsed.migrations.v20261230_planMasterV12) || Number(parsed.plans?.["2027"]?.planMasterVersion || 0) < (window.HSPC.PLAN_MASTER_VERSION || 12);
          const needsV13Persist = !(parsed.migrations && parsed.migrations.v20261231_planMasterV13) || Number(parsed.plans?.["2027"]?.planMasterVersion || 0) < PLAN_V13_VERSION;
          const needsV14Persist = !(parsed.migrations && parsed.migrations.v20261231_planMasterV14) || Number(parsed.plans?.["2027"]?.planMasterVersion || 0) < PLAN_V14_VERSION;
          const needsV15Persist = !(parsed.migrations && parsed.migrations.v20261231_planMasterV15) || Number(parsed.plans?.["2027"]?.planMasterVersion || 0) < PLAN_V15_VERSION;
          const needsV16Persist = !(parsed.migrations && parsed.migrations.v20270101_planMasterV16) || Number(parsed.plans?.["2027"]?.planMasterVersion || 0) < PLAN_V16_VERSION;
          if (needsV10Persist && !localStorage.getItem(BACKUP_PRE_V10_KEY)) {
            try { localStorage.setItem(BACKUP_PRE_V10_KEY, raw); } catch (_) {}
          }
          const normalized = normalizeState(parsed);
          if (migratedFrom || needsV95Persist || needsV951Persist || needsV10Persist || needsV12Persist || needsV13Persist || needsV14Persist || needsV15Persist || needsV16Persist) {
            safeStorageSet(STORAGE_KEY, JSON.stringify(normalized), () => pruneStateJson(normalized));
          }
          return normalized;
        }
      }
    } catch (e) {
      console.warn("Failed to load local state:", e);
    }
    return createDefaultState();
  }

  function recordDeletedId(st, bucket, key) {
    if (!st || !key || !TOMBSTONE_BUCKETS.includes(bucket)) return;
    if (!st.deletedIds || typeof st.deletedIds !== "object") {
      st.deletedIds = { customEvents: {}, timerLogs: {}, reports: {}, approvals: {} };
    }
    if (!st.deletedIds[bucket] || typeof st.deletedIds[bucket] !== "object") {
      st.deletedIds[bucket] = {};
    }
    st.deletedIds[bucket][String(key)] = Date.now();
  }

  function getSecTs(st, key) {
    if (!st) return 0;
    const sMap = st.sectionUpdatedAt;
    if (sMap && typeof sMap[key] === "number" && sMap[key] > 0) return sMap[key];
    return Number(st.lastModifiedMs || 0);
  }

  function mergeByKey(localArr, remoteArr, keyFn, preferRemote) {
    const map = new Map();
    const first = preferRemote ? (localArr || []) : (remoteArr || []);
    const second = preferRemote ? (remoteArr || []) : (localArr || []);
    first.forEach((it) => {
      if (!it) return;
      const k = keyFn(it);
      if (k) map.set(k, it);
    });
    second.forEach((it) => {
      if (!it) return;
      const k = keyFn(it);
      if (k) map.set(k, it);
    });
    return Array.from(map.values());
  }

  function mergeMonotonicItem(a, b, preferB) {
    const aFrozen = Boolean(a && a.frozen === true);
    const bFrozen = Boolean(b && b.frozen === true);
    const base = (aFrozen && !bFrozen) ? a : (bFrozen && !aFrozen) ? b : (preferB ? b : a);
    const other = base === a ? b : a;
    const out = JSON.parse(JSON.stringify(base || other || {}));
    out.done = Boolean((a && a.done) || (b && b.done));
    const maxDu = Math.max(Number(a && a.doneUnits || 0), Number(b && b.doneUnits || 0));
    if (maxDu > 0 || (a && a.doneUnits !== undefined) || (b && b.doneUnits !== undefined)) {
      out.doneUnits = maxDu;
    }
    const la = (a && a.dailyLogs && typeof a.dailyLogs === "object") ? a.dailyLogs : null;
    const rb = (b && b.dailyLogs && typeof b.dailyLogs === "object") ? b.dailyLogs : null;
    if (la || rb) {
      const mergedLogs = {};
      const keys = new Set([...Object.keys(la || {}), ...Object.keys(rb || {})]);
      keys.forEach((dk) => {
        const lv = Number(la && la[dk] || 0);
        const rv = Number(rb && rb[dk] || 0);
        const mx = Math.max(lv, rv);
        if (mx > 0) mergedLogs[dk] = mx;
      });
      out.dailyLogs = mergedLogs;
    }
    if (out.div === "rnd") {
      const aEst = Number(a && a.estPages || 0);
      const bEst = Number(b && b.estPages || 0);
      if (!(Number(out.estPages || 0) > 0) && Math.max(aEst, bEst) > 0) {
        out.estPages = Math.max(aEst, bEst);
      }
    }
    if (aFrozen || bFrozen) out.frozen = true;
    return out;
  }

  function mergeFrozenArray(lArr, rArr, preferRemote) {
    const keyOf = (it) => (it && (it.id || `${it.pillarId}|${it.text}`)) || "";
    const outMap = new Map();
    const first = preferRemote ? (lArr || []) : (rArr || []);
    const second = preferRemote ? (rArr || []) : (lArr || []);
    first.forEach((it) => {
      if (!it || typeof it !== "object") return;
      const k = keyOf(it);
      if (!k) return;
      outMap.set(k, JSON.parse(JSON.stringify(it)));
    });
    second.forEach((it) => {
      if (!it || typeof it !== "object") return;
      const k = keyOf(it);
      if (!k) return;
      if (!outMap.has(k)) {
        outMap.set(k, JSON.parse(JSON.stringify(it)));
      } else {
        outMap.set(k, mergeMonotonicItem(outMap.get(k), it, true));
      }
    });
    return Array.from(outMap.values());
  }

  function mergePlansImmutable(localPlans, remotePlans, plansRemoteNewer) {
    const lObj = (localPlans && typeof localPlans === "object") ? localPlans : {};
    const rObj = (remotePlans && typeof remotePlans === "object") ? remotePlans : {};
    const out = {};
    let changedLocal = false;
    let needPush = false;
    const years = new Set([...Object.keys(lObj), ...Object.keys(rObj)]);

    years.forEach((yr) => {
      const lP = (lObj[yr] && typeof lObj[yr] === "object") ? lObj[yr] : null;
      const rP = (rObj[yr] && typeof rObj[yr] === "object") ? rObj[yr] : null;
      if (lP && !rP) {
        out[yr] = JSON.parse(JSON.stringify(lP));
        needPush = true;
        return;
      }
      if (!lP && rP) {
        out[yr] = JSON.parse(JSON.stringify(rP));
        changedLocal = true;
        return;
      }
      if (!lP && !rP) return;

      const baseP = JSON.parse(JSON.stringify(plansRemoteNewer ? rP : lP));
      baseP.cascade = baseP.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
      baseP.cascade.weeks = baseP.cascade.weeks || {};
      baseP.frozenWeeks = (baseP.frozenWeeks && typeof baseP.frozenWeeks === "object") ? baseP.frozenWeeks : {};
      baseP.planMasterVersion = Math.max(Number(lP.planMasterVersion || 0), Number(rP.planMasterVersion || 0));
      baseP.freezeCutoff = lP.freezeCutoff || rP.freezeCutoff || PLAN_FREEZE_CUTOFF;

      const frozenKeySet = new Set([
        ...(yr === "2027" ? FROZEN_WEEKS_BASE : []),
        ...Object.keys(lP.frozenWeeks || {}),
        ...Object.keys(rP.frozenWeeks || {}),
        ...Object.keys((lP.cascade && lP.cascade.weeks) || {}).filter((wk) => isFrozenWeekKey(wk)),
        ...Object.keys((rP.cascade && rP.cascade.weeks) || {}).filter((wk) => isFrozenWeekKey(wk))
      ]);

      frozenKeySet.forEach((wk) => {
        const lSnap = Array.isArray(lP.frozenWeeks && lP.frozenWeeks[wk])
          ? lP.frozenWeeks[wk]
          : (Array.isArray(lP.cascade && lP.cascade.weeks && lP.cascade.weeks[wk]) ? lP.cascade.weeks[wk] : []);
        const rSnap = Array.isArray(rP.frozenWeeks && rP.frozenWeeks[wk])
          ? rP.frozenWeeks[wk]
          : (Array.isArray(rP.cascade && rP.cascade.weeks && rP.cascade.weeks[wk]) ? rP.cascade.weeks[wk] : []);
        const mergedArr = mergeFrozenArray(lSnap, rSnap, plansRemoteNewer);
        baseP.frozenWeeks[wk] = JSON.parse(JSON.stringify(mergedArr));
        baseP.cascade.weeks[wk] = JSON.parse(JSON.stringify(mergedArr));
        const mJson = JSON.stringify(mergedArr);
        if (mJson !== JSON.stringify(lSnap)) changedLocal = true;
        if (mJson !== JSON.stringify(rSnap)) needPush = true;
      });

      const keyOf = (it) => (it && (it.id || `${it.pillarId}|${it.text}`)) || "";
      const allWeekKeys = new Set([
        ...Object.keys((lP.cascade && lP.cascade.weeks) || {}),
        ...Object.keys((rP.cascade && rP.cascade.weeks) || {})
      ]);
      allWeekKeys.forEach((wk) => {
        if (frozenKeySet.has(wk)) return;
        const lWeek = Array.isArray(lP.cascade && lP.cascade.weeks && lP.cascade.weeks[wk]) ? lP.cascade.weeks[wk] : [];
        const rWeek = Array.isArray(rP.cascade && rP.cascade.weeks && rP.cascade.weeks[wk]) ? rP.cascade.weeks[wk] : [];
        const seedWinner = plansRemoteNewer ? rWeek : lWeek;
        let nextArr = JSON.parse(JSON.stringify(seedWinner));
        if (wk === "2026-12-W53" && baseP.planMasterVersion >= PLAN_V13_VERSION) {
          nextArr = nextArr.filter((it) => {
            if (!it || typeof it !== "object") return false;
            const isContam = W53_CONTAMINATION_IDS.includes(String(it.id || ""));
            const isProt = it.frozen === true || Boolean(it.done) || Number(it.doneUnits || 0) > 0 || Boolean(it.isCustom) || hasAnyDailyLog(it);
            return !(isContam && !isProt);
          });
        }
        const immutables = [];
        const collectImm = (arr) => {
          arr.forEach((it) => {
            if (!it || typeof it !== "object") return;
            if (it.frozen === true || (wk === "2026-12-W53" && hasW53PreCutoffProgress(it))) {
              immutables.push(it);
            }
          });
        };
        collectImm(lWeek);
        collectImm(rWeek);

        if (immutables.length > 0) {
          const idxByKey = new Map();
          nextArr.forEach((it, idx) => {
            const k = keyOf(it);
            if (k) idxByKey.set(k, idx);
          });
          immutables.forEach((imm) => {
            const k = keyOf(imm);
            if (!k) return;
            const clonedImm = JSON.parse(JSON.stringify(imm));
            if (imm.frozen === true || wk === "2026-12-W53") clonedImm.frozen = true;
            if (idxByKey.has(k)) {
              const i = idxByKey.get(k);
              nextArr[i] = mergeMonotonicItem(nextArr[i], clonedImm, false);
            } else {
              idxByKey.set(k, nextArr.length);
              nextArr.push(clonedImm);
            }
          });
        }

        baseP.cascade.weeks[wk] = nextArr;
        const nJson = JSON.stringify(nextArr);
        if (nJson !== JSON.stringify(lWeek)) changedLocal = true;
        if (nJson !== JSON.stringify(rWeek)) needPush = true;
      });

      out[yr] = baseP;
    });

    return { mergedPlans: out, changedLocal, needPush };
  }

  function mergeStates(localState, remoteState) {
    if (!remoteState || !Array.isArray(remoteState.dailyRecords) || remoteState.dailyRecords.length === 0) {
      return { merged: localState, needPush: true, changedLocal: false };
    }
    const localSchema = Number(localState?.schemaVersion || 0);
    const remoteSchema = Number(remoteState?.schemaVersion || 0);
    if (remoteSchema > LOCAL_SCHEMA_VERSION) {
      return { merged: localState, needPush: false, changedLocal: false, blockedByNewerSchema: true, remoteSchema };
    }
    const localTs = Number(localState?.lastModifiedMs || 0);
    const remoteTs = Number(remoteState?.lastModifiedMs || 0);
    const remoteNewerGlobal = remoteTs >= localTs;
    const merged = JSON.parse(JSON.stringify(remoteNewerGlobal ? remoteState : localState));
    const secOut = {};
    let needPush = false;
    let changedLocal = false;

    SECTION_KEYS.forEach((k) => {
      const lT = getSecTs(localState, k);
      const rT = getSecTs(remoteState, k);
      secOut[k] = Math.max(lT, rT);
      if (lT > rT) needPush = true;
      if (rT > lT) changedLocal = true;
    });

    const localLedgerVer = Number(localState?.ledgerVersion || 1);
    const remoteLedgerVer = Number(remoteState?.ledgerVersion || 1);
    const forceRemoteLedger = remoteLedgerVer > localLedgerVer;
    const dailyRemoteNewer = getSecTs(remoteState, "dailyRecords") >= getSecTs(localState, "dailyRecords");
    if (forceRemoteLedger) {
      const rMap = new Map((Array.isArray(remoteState.dailyRecords) ? remoteState.dailyRecords : []).map((r) => [r && r.date, r]).filter(([k]) => Boolean(k)));
      const lMap = new Map((Array.isArray(localState.dailyRecords) ? localState.dailyRecords : []).map((r) => [r && r.date, r]).filter(([k]) => Boolean(k)));
      const allD = Array.from(new Set([...rMap.keys(), ...lMap.keys()])).sort();
      merged.dailyRecords = allD.map((dt) => {
        const rr = rMap.get(dt);
        const lr = lMap.get(dt);
        if (rr && lr) {
          const out = JSON.parse(JSON.stringify(rr));
          if (!dailyRemoteNewer && lr.actuals) {
            out.actuals = JSON.parse(JSON.stringify(lr.actuals));
          }
          return out;
        }
        return JSON.parse(JSON.stringify(rr || lr));
      });
      merged.ledgerVersion = remoteLedgerVer;
      changedLocal = true;
    } else {
      merged.dailyRecords = mergeByKey(
        localState.dailyRecords,
        remoteState.dailyRecords,
        (r) => r.date,
        dailyRemoteNewer
      ).sort((a, b) => String(a.date).localeCompare(String(b.date)));
      if ((localState.dailyRecords || []).length !== merged.dailyRecords.length) changedLocal = true;
      if ((remoteState.dailyRecords || []).length !== merged.dailyRecords.length) needPush = true;
      merged.ledgerVersion = Math.max(localLedgerVer, remoteLedgerVer);
    }

    merged.inbodySeries = mergeByKey(localState.inbodySeries, remoteState.inbodySeries, (i) => i.date, dailyRemoteNewer)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    merged.externalWeightHistory = mergeByKey(localState.externalWeightHistory, remoteState.externalWeightHistory, (w) => w.date, dailyRemoteNewer)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const nowGcMs = Date.now();
    const mergedDeleted = { customEvents: {}, timerLogs: {}, reports: {}, approvals: {}, carryOverTray: {}, dividends: {} };
    TOMBSTONE_BUCKETS.forEach((bucket) => {
      const lMap = (localState.deletedIds && typeof localState.deletedIds[bucket] === "object") ? localState.deletedIds[bucket] : {};
      const rMap = (remoteState.deletedIds && typeof remoteState.deletedIds[bucket] === "object") ? remoteState.deletedIds[bucket] : {};
      const allKeys = new Set([...Object.keys(lMap), ...Object.keys(rMap)]);
      allKeys.forEach((k) => {
        const lVal = Number(lMap[k] || 0);
        const rVal = Number(rMap[k] || 0);
        const best = Math.max(lVal, rVal);
        if (best > 0 && nowGcMs - best <= TOMBSTONE_TTL_MS) {
          mergedDeleted[bucket][k] = best;
          if (lVal > rVal) needPush = true;
          if (rVal > lVal) changedLocal = true;
        } else {
          if (rVal > 0) needPush = true;
          if (lVal > 0) changedLocal = true;
        }
      });
    });

    const filterDeleted = (arr, bucket, keyFn, localArr, remoteArr) => {
      const delMap = mergedDeleted[bucket];
      const out = (arr || []).filter((it) => {
        const k = keyFn(it);
        return !(k && delMap[k]);
      });
      const localHadDeleted = (localArr || []).some((it) => {
        const k = keyFn(it);
        return Boolean(k && delMap[k]);
      });
      const remoteHadDeleted = (remoteArr || []).some((it) => {
        const k = keyFn(it);
        return Boolean(k && delMap[k]);
      });
      if (localHadDeleted) changedLocal = true;
      if (remoteHadDeleted) needPush = true;
      return out;
    };

    const timerRemoteNewer = getSecTs(remoteState, "studyTimer") >= getSecTs(localState, "studyTimer");
    const timerBase = timerRemoteNewer ? (remoteState.studyTimer || localState.studyTimer) : (localState.studyTimer || remoteState.studyTimer);
    merged.studyTimer = Object.assign({}, timerBase || {});
    merged.studyTimer.logs = filterDeleted(
      mergeByKey(localState.studyTimer?.logs, remoteState.studyTimer?.logs, timerLogKeyFn, timerRemoteNewer),
      "timerLogs",
      timerLogKeyFn,
      localState.studyTimer?.logs,
      remoteState.studyTimer?.logs
    );

    const newsRemoteNewer = getSecTs(remoteState, "news") >= getSecTs(localState, "news");
    merged.news = mergeByKey(localState.news, remoteState.news, (n) => n.eventKey || n.id, newsRemoteNewer)
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 80);

    merged.publishedReports = filterDeleted(
      mergeByKey(localState.publishedReports, remoteState.publishedReports, reportKeyFn, remoteNewerGlobal),
      "reports",
      reportKeyFn,
      localState.publishedReports,
      remoteState.publishedReports
    );
    merged.customEvents = filterDeleted(
      (() => {
        const lEv = localState.customEvents || [];
        const rEv = remoteState.customEvents || [];
        const map = new Map();
        const mergeEv = (ev) => {
          if (!ev) return;
          const k = customEventKeyFn(ev);
          if (!k) return;
          const prev = map.get(k);
          if (!prev) { map.set(k, Object.assign({}, ev)); return; }
          const pTs = Number(prev.updatedAt || 0);
          const nTs = Number(ev.updatedAt || 0);
          const win = nTs >= pTs ? ev : prev;
          const lose = nTs >= pTs ? prev : ev;
          map.set(k, Object.assign({}, lose, win, {
            startTime: win.startTime || lose.startTime || "",
            endTime: win.endTime || lose.endTime || "",
            preTravelMin: win.preTravelMin !== undefined ? win.preTravelMin : (lose.preTravelMin || 0),
            postTravelMin: win.postTravelMin !== undefined ? win.postTravelMin : (lose.postTravelMin || 0)
          }));
        };
        lEv.forEach(mergeEv);
        rEv.forEach(mergeEv);
        return Array.from(map.values());
      })(),
      "customEvents",
      customEventKeyFn,
      localState.customEvents,
      remoteState.customEvents
    );

    merged.schemaVersion = Math.max(LOCAL_SCHEMA_VERSION, localSchema, remoteSchema);

    const lSnap = localState.fy2026ClosingSnapshot || null;
    const rSnap = remoteState.fy2026ClosingSnapshot || null;
    if (lSnap && lSnap.locked && !(rSnap && rSnap.locked)) {
      merged.fy2026ClosingSnapshot = JSON.parse(JSON.stringify(lSnap));
      needPush = true;
    } else if (rSnap && rSnap.locked && !(lSnap && lSnap.locked)) {
      merged.fy2026ClosingSnapshot = JSON.parse(JSON.stringify(rSnap));
      changedLocal = true;
    } else if (lSnap && rSnap) {
      const rWinSnap = Number(rSnap.lockedAt || 0) >= Number(lSnap.lockedAt || 0);
      merged.fy2026ClosingSnapshot = JSON.parse(JSON.stringify(rWinSnap ? rSnap : lSnap));
    } else {
      merged.fy2026ClosingSnapshot = JSON.parse(JSON.stringify(rSnap || lSnap || null));
    }

    const prevColKeySet = new Set((Array.isArray(localState.agentColumns) ? localState.agentColumns : []).map((c) => (c && (c.id || c.eventKey)) || "").filter(Boolean));
    merged.agentColumns = mergeByKey(localState.agentColumns, remoteState.agentColumns, (c) => (c && (c.id || c.eventKey)) || "", newsRemoteNewer)
      .sort((a, b) => String(b?.date || "").localeCompare(String(a?.date || "")))
      .slice(0, 60);
    if (merged.agentColumns.some((c) => { const k = (c && (c.id || c.eventKey)) || ""; return k && !prevColKeySet.has(k); }) ||
        merged.agentColumns.length !== prevColKeySet.size) {
      changedLocal = true;
    }

    merged.offDays = {};
    const allOffDates = new Set([...Object.keys(localState.offDays || {}), ...Object.keys(remoteState.offDays || {})]);
    allOffDates.forEach((d) => {
      const lv = (localState.offDays || {})[d];
      const rv = (remoteState.offDays || {})[d];
      if (lv && !rv) { merged.offDays[d] = Object.assign({}, lv); needPush = true; }
      else if (rv && !lv) { merged.offDays[d] = Object.assign({}, rv); changedLocal = true; }
      else if (lv && rv) {
        merged.offDays[d] = Number(rv.updatedAt || 0) >= Number(lv.updatedAt || 0) ? Object.assign({}, rv) : Object.assign({}, lv);
      }
    });

    merged.routineChecks = {};
    const allRcDates = new Set([...Object.keys(localState.routineChecks || {}), ...Object.keys(remoteState.routineChecks || {})]);
    allRcDates.forEach((d) => {
      const lObj = (localState.routineChecks || {})[d] || {};
      const rObj = (remoteState.routineChecks || {})[d] || {};
      const itemKeys = new Set([...Object.keys(lObj), ...Object.keys(rObj)]);
      const dest = {};
      itemKeys.forEach((ik) => {
        const lv = lObj[ik];
        const rv = rObj[ik];
        if (lv && !rv) { dest[ik] = Object.assign({}, lv); needPush = true; }
        else if (rv && !lv) { dest[ik] = Object.assign({}, rv); changedLocal = true; }
        else if (lv && rv) {
          const lt = Number(lv.updatedAt || 0);
          const rt = Number(rv.updatedAt || 0);
          if (rt > lt) dest[ik] = Object.assign({}, rv);
          else if (lt > rt) dest[ik] = Object.assign({}, lv);
          else dest[ik] = { done: Boolean(lv.done || rv.done), updatedAt: lt };
        }
      });
      merged.routineChecks[d] = dest;
    });

    merged.routineLayouts = {};
    const allLayoutDates = new Set([...Object.keys(localState.routineLayouts || {}), ...Object.keys(remoteState.routineLayouts || {})]);
    allLayoutDates.forEach((d) => {
      const lv = (localState.routineLayouts || {})[d];
      const rv = (remoteState.routineLayouts || {})[d];
      if (lv && !rv) {
        merged.routineLayouts[d] = JSON.parse(JSON.stringify(lv));
        needPush = true;
      } else if (rv && !lv) {
        merged.routineLayouts[d] = JSON.parse(JSON.stringify(rv));
        changedLocal = true;
      } else if (lv && rv) {
        const lt = Number(lv.updatedAt || 0);
        const rt = Number(rv.updatedAt || 0);
        if (rt >= lt) {
          merged.routineLayouts[d] = JSON.parse(JSON.stringify(rv));
          if (rt > lt || Boolean(rv.reset) !== Boolean(lv.reset)) changedLocal = true;
        } else {
          merged.routineLayouts[d] = JSON.parse(JSON.stringify(lv));
          needPush = true;
        }
      }
    });

    merged.mediaMonthlySnapshots = {};
    const allMediaM = new Set([...Object.keys(localState.mediaMonthlySnapshots || {}), ...Object.keys(remoteState.mediaMonthlySnapshots || {})]);
    allMediaM.forEach((ym) => {
      const lv = (localState.mediaMonthlySnapshots || {})[ym];
      const rv = (remoteState.mediaMonthlySnapshots || {})[ym];
      if (lv && !rv) { merged.mediaMonthlySnapshots[ym] = Object.assign({}, lv); needPush = true; }
      else if (rv && !lv) { merged.mediaMonthlySnapshots[ym] = Object.assign({}, rv); changedLocal = true; }
      else if (lv && rv) {
        merged.mediaMonthlySnapshots[ym] = Number(rv.updatedAt || 0) >= Number(lv.updatedAt || 0) ? Object.assign({}, rv) : Object.assign({}, lv);
      }
    });

    {
      const lv = localState.mediaPipeline || null;
      const rv = remoteState.mediaPipeline || null;
      if (lv && !rv) { merged.mediaPipeline = Object.assign({}, lv); needPush = true; }
      else if (rv && !lv) { merged.mediaPipeline = Object.assign({}, rv); changedLocal = true; }
      else if (lv && rv) {
        const lt = Number(lv.updatedAt || 0);
        const rt = Number(rv.updatedAt || 0);
        if (rt >= lt) {
          merged.mediaPipeline = Object.assign({}, rv);
          if (rt > lt) changedLocal = true;
        } else {
          merged.mediaPipeline = Object.assign({}, lv);
          needPush = true;
        }
      } else {
        merged.mediaPipeline = { stage: "plan", title: "", lastUploadDate: "", active: false, updatedAt: 0 };
      }
    }

    merged.inbodyUnavailable = {};
    const allIbW = new Set([...Object.keys(localState.inbodyUnavailable || {}), ...Object.keys(remoteState.inbodyUnavailable || {})]);
    allIbW.forEach((wk) => {
      const lv = (localState.inbodyUnavailable || {})[wk];
      const rv = (remoteState.inbodyUnavailable || {})[wk];
      if (lv && !rv) { merged.inbodyUnavailable[wk] = Object.assign({}, lv); needPush = true; }
      else if (rv && !lv) { merged.inbodyUnavailable[wk] = Object.assign({}, rv); changedLocal = true; }
      else if (lv && rv) {
        merged.inbodyUnavailable[wk] = Number(rv.updatedAt || 0) >= Number(lv.updatedAt || 0) ? Object.assign({}, rv) : Object.assign({}, lv);
      }
    });

    const plansRemoteNewer = getSecTs(remoteState, "plans") >= getSecTs(localState, "plans");
    merged.carryOverTray = filterDeleted(
      mergeByKey(localState.carryOverTray, remoteState.carryOverTray, (x) => (x && x.id) || "", plansRemoteNewer),
      "carryOverTray",
      (x) => (x && x.id) || "",
      localState.carryOverTray,
      remoteState.carryOverTray
    );
    merged.marketEvents = mergeByKey(localState.marketEvents, remoteState.marketEvents, (e) => e.id || `${e.type}|${e.date}|${e.periodKey}`, remoteNewerGlobal);

    const approvalsRemoteNewer = getSecTs(remoteState, "approvals") >= getSecTs(localState, "approvals");
    merged.approvals = filterDeleted(
      mergeByKey(localState.approvals, remoteState.approvals, approvalKeyFn, approvalsRemoteNewer),
      "approvals",
      approvalKeyFn,
      localState.approvals,
      remoteState.approvals
    );
    const localNotif = Array.isArray(localState.notifiedApprovalIds) ? localState.notifiedApprovalIds : [];
    const remoteNotif = Array.isArray(remoteState.notifiedApprovalIds) ? remoteState.notifiedApprovalIds : [];
    const notifSet = new Set([...localNotif, ...remoteNotif]);
    merged.notifiedApprovalIds = Array.from(notifSet).slice(-200);
    if (merged.notifiedApprovalIds.length > localNotif.length) changedLocal = true;
    if (merged.notifiedApprovalIds.length > remoteNotif.length) needPush = true;

    const pickSec = (secKey, prop) => {
      const rWin = getSecTs(remoteState, secKey) >= getSecTs(localState, secKey);
      const chosen = rWin ? (remoteState[prop] ?? localState[prop]) : (localState[prop] ?? remoteState[prop]);
      if (chosen !== undefined) merged[prop] = JSON.parse(JSON.stringify(chosen));
    };
    const plansMergeRes = mergePlansImmutable(localState.plans, remoteState.plans, plansRemoteNewer);
    merged.plans = plansMergeRes.mergedPlans;
    if (plansMergeRes.changedLocal) changedLocal = true;
    if (plansMergeRes.needPush) needPush = true;
    pickSec("study", "study");
    pickSec("workout", "workout");
    if (merged.workout && typeof merged.workout === "object") {
      const lWo = localState.workout && typeof localState.workout === "object" ? localState.workout : {};
      const rWo = remoteState.workout && typeof remoteState.workout === "object" ? remoteState.workout : {};
      const lSyncTs = Number(lWo.syncSameValueSetsUpdatedAt || 0);
      const rSyncTs = Number(rWo.syncSameValueSetsUpdatedAt || 0);
      const lHasBool = typeof lWo.syncSameValueSets === "boolean";
      const rHasBool = typeof rWo.syncSameValueSets === "boolean";
      if (rSyncTs > lSyncTs) {
        merged.workout.syncSameValueSets = rHasBool ? rWo.syncSameValueSets : (lHasBool ? lWo.syncSameValueSets : true);
        merged.workout.syncSameValueSetsUpdatedAt = rSyncTs;
      } else if (lSyncTs > rSyncTs) {
        merged.workout.syncSameValueSets = lHasBool ? lWo.syncSameValueSets : (rHasBool ? rWo.syncSameValueSets : true);
        merged.workout.syncSameValueSetsUpdatedAt = lSyncTs;
        needPush = true;
      } else {
        merged.workout.syncSameValueSets = rHasBool ? rWo.syncSameValueSets : (lHasBool ? lWo.syncSameValueSets : true);
        merged.workout.syncSameValueSetsUpdatedAt = Math.max(lSyncTs, rSyncTs);
      }
      const lHist = Array.isArray(lWo.history) ? lWo.history : [];
      const rHist = Array.isArray(rWo.history) ? rWo.history : [];
      if (lHist.length > 0 || rHist.length > 0) {
        const histMap = new Map();
        const histKey = (rec) => rec && rec.id ? String(rec.id) : `${rec?.date || ""}|${rec?.routineId || ""}|${rec?.startedAt || 0}`;
        const histTs = (rec) => Number(rec?.updatedAt || rec?.endedAt || rec?.startedAt || 0);
        rHist.forEach((rec) => { if (rec) histMap.set(histKey(rec), JSON.parse(JSON.stringify(rec))); });
        lHist.forEach((rec) => {
          if (!rec) return;
          const k = histKey(rec);
          const prev = histMap.get(k);
          if (!prev || histTs(rec) > histTs(prev)) {
            histMap.set(k, JSON.parse(JSON.stringify(rec)));
            needPush = true;
          }
        });
        merged.workout.history = Array.from(histMap.values()).sort((a, b) => {
          const da = String(a?.date || "");
          const db = String(b?.date || "");
          if (da !== db) return db.localeCompare(da);
          return Number(b?.endedAt || b?.startedAt || 0) - Number(a?.endedAt || a?.startedAt || 0);
        });
      }
    }
    pickSec("partialRecords", "partialRecords");
    pickSec("settings", "weeklyGuidance");
    pickSec("settings", "savingsAccounts");
    pickSec("partialRecords", "activeDraft");
    pickSec("dailyRecords", "company");
    pickSec("dailyRecords", "weeklyEarningsHistory");
    pickSec("dailyRecords", "monthlyEarningsHistory");
    pickSec("settings", "consensusHistory");
    pickSec("orchestration", "orchestration");

    const lTd = localState.taxDividend2027 && typeof localState.taxDividend2027 === "object" ? localState.taxDividend2027 : {};
    const rTd = remoteState.taxDividend2027 && typeof remoteState.taxDividend2027 === "object" ? remoteState.taxDividend2027 : {};
    const lTdTs = Number(lTd.updatedAt || 0);
    const rTdTs = Number(rTd.updatedAt || 0);
    const tdWin = rTdTs >= lTdTs ? rTd : lTd;
    if (lTdTs > rTdTs) needPush = true;
    const divTomb = mergedDeleted.dividends || {};
    const divMap = new Map();
    const putDiv = (arr) => {
      (Array.isArray(arr) ? arr : []).forEach((it) => {
        if (!it || !it.id) return;
        const id = String(it.id);
        if (divTomb[id]) return;
        const prev = divMap.get(id);
        const curTs = Number(it.updatedAt || 0);
        const prevTs = prev ? Number(prev.updatedAt || 0) : -1;
        if (!prev || curTs > prevTs) {
          divMap.set(id, JSON.parse(JSON.stringify(it)));
        }
      });
    };
    putDiv(rTd.dividends);
    putDiv(lTd.dividends);
    if ((lTd.dividends || []).some((it) => it && it.id && !divTomb[String(it.id)] && !(rTd.dividends || []).some((x) => x && x.id === it.id))) {
      needPush = true;
    }
    merged.taxDividend2027 = {
      isaLimitType: tdWin.isaLimitType === "seomin" ? "seomin" : "general",
      isaNonTaxUsedKrw: Math.max(0, Number(tdWin.isaNonTaxUsedKrw || 0)),
      pensionContribKrw: Math.max(0, Number(tdWin.pensionContribKrw || 0)),
      irpContribKrw: Math.max(0, Number(tdWin.irpContribKrw || 0)),
      dividends: Array.from(divMap.values()).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || Number(b.updatedAt || 0) - Number(a.updatedAt || 0)),
      updatedAt: Math.max(lTdTs, rTdTs)
    };

    merged.deletedIds = mergedDeleted;
    merged.sectionUpdatedAt = secOut;
    merged.lastModifiedMs = Math.max(localTs, remoteTs, ...Object.values(secOut));

    const intradaySig = (obj) => {
      if (!obj || !Array.isArray(obj.bars) || obj.bars.length === 0) return obj ? `${obj.date || ""}|0|${obj.closed ? 1 : 0}` : "null";
      const last = obj.bars[obj.bars.length - 1];
      const evs = Array.isArray(obj.events) ? obj.events : [];
      return `${obj.date || ""}|${obj.closed ? 1 : 0}|${obj.prevClose || 0}|${obj.open || 0}|${obj.high || 0}|${obj.low || 0}|${obj.currentPrice || last.close || 0}|${obj.bars.length}|${last.ts || 0}|${Number(obj.archivedCatalystWon || 0)}|${evs.length}`;
    };

    const mergeIntradayPair = (a, b, aSecTs, bSecTs) => {
      if (!a && !b) return null;
      if (!a) return JSON.parse(JSON.stringify(b));
      if (!b) return JSON.parse(JSON.stringify(a));
      const dA = String(a.date || "");
      const dB = String(b.date || "");
      if (dA && dB && dA !== dB) {
        return JSON.parse(JSON.stringify(dA > dB ? a : b));
      }
      const aBars = Array.isArray(a.bars) ? a.bars : [];
      const bBars = Array.isArray(b.bars) ? b.bars : [];
      const aClosed = Boolean(a.closed || a.sessionStatus === "CLOSED");
      const bClosed = Boolean(b.closed || b.sessionStatus === "CLOSED");
      const aLastTs = Number(a.lastBarTs || (aBars.length ? aBars[aBars.length - 1].ts : 0) || 0);
      const bLastTs = Number(b.lastBarTs || (bBars.length ? bBars[bBars.length - 1].ts : 0) || 0);

      let pickB = false;
      if (bClosed !== aClosed) {
        pickB = bClosed;
      } else if (bBars.length !== aBars.length) {
        pickB = bBars.length > aBars.length;
      } else if ((bSecTs || 0) !== (aSecTs || 0)) {
        pickB = (bSecTs || 0) > (aSecTs || 0);
      } else {
        pickB = bLastTs >= aLastTs;
      }
      const winner = JSON.parse(JSON.stringify(pickB ? b : a));

      const evtMap = new Map();
      const addEvts = (arr) => {
        (Array.isArray(arr) ? arr : []).forEach((ev) => {
          if (!ev) return;
          const k = ev.type === "OPEN"
            ? `${ev.ts || 0}|OPEN`
            : (ev.dedupKey ? String(ev.dedupKey) : `${ev.ts || 0}|${ev.type || ""}|${ev.label || ""}`);
          if (!evtMap.has(k)) evtMap.set(k, Object.assign({}, ev));
        });
      };
      addEvts(pickB ? b.events : a.events);
      addEvts(pickB ? a.events : b.events);
      let archivedCat = Math.max(Number(a.archivedCatalystWon || 0), Number(b.archivedCatalystWon || 0));
      const allSorted = Array.from(evtMap.values()).sort((x, y) => (x.ts || 0) - (y.ts || 0));
      if (allSorted.length > 60) {
        const dropped = allSorted.splice(0, allSorted.length - 60);
        dropped.forEach((d) => { if (d && d.type !== "OPEN") archivedCat += Number(d.deltaWon) || 0; });
      }
      winner.date = winner.date || dA || dB || "";
      winner.events = allSorted;
      winner.archivedCatalystWon = archivedCat;
      winner.lastActivityMs = Math.max(Number(a.lastActivityMs || 0), Number(b.lastActivityMs || 0));
      if (aClosed || bClosed) winner.closed = true;
      return winner;
    };

    if (forceRemoteLedger) {
      merged.intraday = remoteState.intraday ? JSON.parse(JSON.stringify(remoteState.intraday)) : null;
      merged.intradayHistory = remoteState.intradayHistory ? JSON.parse(JSON.stringify(remoteState.intradayHistory)) : [];
      merged.intradayAfterHoursQueue = Array.isArray(remoteState.intradayAfterHoursQueue)
        ? JSON.parse(JSON.stringify(remoteState.intradayAfterHoursQueue))
        : [];
      merged.sectionUpdatedAt.intraday = Math.max(getSecTs(localState, "intraday"), getSecTs(remoteState, "intraday"));
      return { merged, needPush: false, changedLocal: true, forcedLedgerReset: true };
    }

    const lIntraTs = getSecTs(localState, "intraday");
    const rIntraTs = getSecTs(remoteState, "intraday");
    const chosenIntra = mergeIntradayPair(localState.intraday, remoteState.intraday, lIntraTs, rIntraTs);
    if (chosenIntra) {
      merged.intraday = chosenIntra;
    }

    const toHistMap = (h) => {
      const m = {};
      if (Array.isArray(h)) {
        h.forEach((item) => { if (item && item.date) m[String(item.date)] = item; });
      } else if (h && typeof h === "object") {
        Object.keys(h).forEach((k) => { if (h[k]) m[k] = h[k]; });
      }
      return m;
    };
    const lHist = toHistMap(localState.intradayHistory);
    const rHist = toHistMap(remoteState.intradayHistory);
    const allDates = Array.from(new Set([...Object.keys(lHist), ...Object.keys(rHist)])).sort();
    if (allDates.length > 0) {
      const mergedHistArr = [];
      const mergedHistObj = {};
      allDates.forEach((d) => {
        const best = mergeIntradayPair(lHist[d], rHist[d], lIntraTs, rIntraTs);
        if (best) {
          if (!best.date) best.date = d;
          mergedHistArr.push(best);
          mergedHistObj[d] = best;
        }
      });
      merged.intradayHistory = Array.isArray(localState.intradayHistory) || Array.isArray(remoteState.intradayHistory)
        ? mergedHistArr
        : mergedHistObj;
    }

    const remoteIntraSig = intradaySig(remoteState.intraday);
    const localIntraSig = intradaySig(localState.intraday);
    if (merged.intraday) {
      const finalSig = intradaySig(merged.intraday);
      if (localIntraSig !== finalSig) changedLocal = true;
      if (remoteIntraSig !== finalSig) needPush = true;
    }

    return { merged, needPush: needPush || localTs > remoteTs, changedLocal: changedLocal || remoteTs > localTs };
  }

  function loadCachedFinanceDashboard() {
    try {
      const raw = localStorage.getItem(FIN_DASH_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.portfolio) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function getFinanceDashboardMeta() {
    try {
      const raw = localStorage.getItem(FIN_DASH_META_KEY);
      if (!raw) return { source: "cache", fetchedAt: "" };
      const parsed = JSON.parse(raw);
      return {
        source: parsed && parsed.source === "live" ? "live" : "cache",
        fetchedAt: String(parsed?.fetchedAt || "")
      };
    } catch (_) {
      return { source: "cache", fetchedAt: "" };
    }
  }

  function saveCachedFinanceDashboard(obj, source) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj) || !obj.portfolio) return false;
    try {
      const serialized = JSON.stringify(obj);
      safeStorageSet(FIN_DASH_CACHE_KEY, serialized);
      localStorage.setItem(FIN_DASH_META_KEY, JSON.stringify({ source: source || "live", fetchedAt: new Date().toISOString() }));
      return true;
    } catch (_) {
      return false;
    }
  }

  const StateStore = {
    LOCAL_SCHEMA_VERSION,
    PLAN_FREEZE_CUTOFF,
    FROZEN_WEEKS_BASE,
    PLAN_V13_VERSION,
    PLAN_V14_VERSION,
    PLAN_V15_VERSION,
    BACKUP_PRE_V10_KEY,
    STORAGE_KEY,
    LEGACY_STORAGE_KEYS,
    FIN_DASH_CACHE_KEY,
    FIN_DASH_META_KEY,
    PENDING_SYNC_KEY,
    DERIVED_CACHE_KEYS,
    SECTION_KEYS,
    TOMBSTONE_BUCKETS,
    TOMBSTONE_TTL_MS,
    timerLogKeyFn,
    reportKeyFn,
    customEventKeyFn,
    approvalKeyFn,
    safeNum,
    safeArr,
    withActionLock,
    isActionLocked,
    createEpochGuard,
    fetchWithTimeout,
    classifyRetryAction,
    retryWithBackoff,
    safeStorageSet,
    createDefaultState,
    hasMeaningfulDraftInput,
    hasNonWeightDraftInput,
    migratePlanMasterV11,
    migratePlanMasterV12,
    migratePlanMasterV13,
    migratePlanMasterV14,
    migratePlanMasterV15,
    isFrozenWeekKey,
    ensurePlanFreezeLayer,
    reconcileExpiredBorrowedTasks,
    mergePlansImmutable,
    getInbodyPairForWeek,
    ensureClosedPastWeeks,
    normalizeState,
    pruneStateJson,
    loadLocalState,
    recordDeletedId,
    getSecTs,
    mergeByKey,
    mergeStates,
    loadCachedFinanceDashboard,
    getFinanceDashboardMeta,
    saveCachedFinanceDashboard
  };

  window.HSPC.StateStore = StateStore;
  window.HSPC.safeStorageSet = safeStorageSet;
  window.HSPC.createDefaultState = createDefaultState;
  window.HSPC.mergeStates = mergeStates;
  window.HSPC.migratePlanMasterV11 = migratePlanMasterV11;
  window.HSPC.migratePlanMasterV12 = migratePlanMasterV12;
  window.HSPC.migratePlanMasterV13 = migratePlanMasterV13;
  window.HSPC.migratePlanMasterV14 = migratePlanMasterV14;
  window.HSPC.migratePlanMasterV15 = migratePlanMasterV15;
  window.HSPC.PLAN_FREEZE_CUTOFF = PLAN_FREEZE_CUTOFF;
  window.HSPC.FROZEN_WEEKS_BASE = FROZEN_WEEKS_BASE;
  window.HSPC.isFrozenWeekKey = isFrozenWeekKey;
  window.HSPC.ensurePlanFreezeLayer = ensurePlanFreezeLayer;
  window.HSPC.reconcileExpiredBorrowedTasks = reconcileExpiredBorrowedTasks;
  window.HSPC.safeNum = safeNum;
  window.HSPC.safeArr = safeArr;
})();
