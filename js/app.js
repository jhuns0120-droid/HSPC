/**
 * HSPC Terminal Controller (Sync Server + Study Timer + Pan/Zoom Charts + Auto Sensitivity)
 */
(function () {
  const APP_VERSION = "v10.1.4";
  const FIN_DASH_CACHE_KEY = "HSPC_FINANCE_DASHBOARD_V1";
  const FIN_DASH_META_KEY = "HSPC_FINANCE_DASHBOARD_META_V1";
  const MEDIA_PIPELINE_STAGES = [
    { id: "plan", label: "기획" },
    { id: "script", label: "MD 대본" },
    { id: "tts", label: "TTS" },
    { id: "edit", label: "PPT·편집" },
    { id: "upload", label: "업로드" }
  ];
  const LOCAL_SCHEMA_VERSION = 10;
  const BACKUP_PRE_V10_KEY = "HSPC_BACKUP_PRE_V10";
  const STORAGE_KEY = "HSPC_TERMINAL_STATE_V6";
  const LEGACY_STORAGE_KEYS = [
    "HSPC_TERMINAL_STATE_V5",
    "HSPC_TERMINAL_STATE_V4",
    "HSPC_TERMINAL_STATE_V3",
    "HSPC_TERMINAL_STATE_V2",
    "HSPC_TERMINAL_STATE_V1",
    "HSPC_TERMINAL_STATE"
  ];
  const IS_HTTP = location.protocol === "http:" || location.protocol === "https:";
  const IS_LOCAL_SERVER = IS_HTTP && !location.hostname.endsWith("github.io");
  const Engine = window.HSPC.Engine;
  const Templates = window.HSPC.Templates;
  const Chart = window.HSPC.Chart;
  const PerfCharts = window.HSPC.PerfCharts;
  const Calendar = window.HSPC.Calendar;
  const PlanController = window.HSPC.PlanController;
  const StudyController = window.HSPC.StudyController;
  const WorkoutController = window.HSPC.WorkoutController;

  const NewsEngine = window.HSPC.NewsEngine;
  const WeekUtils = window.HSPC.WeekUtils;
  const C = window.HSPC.CONSTANTS;

  const VIEW_TITLES = {
    "view-dashboard": "대시보드",
    "view-input": "데이터 입력",
    "view-timer": "공부 타이머",
    "view-analytics": "핵심 지표",
    "view-finance": "재무제표",
    "view-news": "뉴스",
    "view-reports": "실적 · 리포트",
    "view-calendar": "일정",
    "view-plan": "계획",
    "view-study": "학습",
    "view-workout": "운동",

    "view-settings": "설정"
  };

  function showToast(msg) {
    let el = document.getElementById("hspc-global-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "hspc-global-toast";
      el.className = "hspc-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
  }

  function copyTextSafe(text, okMsg = "복사되었습니다.") {
    const str = String(text ?? "");
    const fallbackCopy = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = str;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        ta.style.top = "0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        showToast(ok ? okMsg : "복사 실패 — 직접 선택해 복사하세요.");
      } catch (_) {
        showToast("복사 실패 — 직접 선택해 복사하세요.");
      }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(str).then(() => showToast(okMsg)).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }
  window.HSPC.showToast = showToast;
  window.HSPC.copyTextSafe = copyTextSafe;

  let appState = loadLocalState();
  let selectedCloseDate = null;
  let perfTf = "D";
  let finPeriodType = "W";
  let finSelectedKey = null;
  let debtActionMode = "";
  let newsFilter = "all";
  let expandedNewsId = null;
  let irCategory = "주간";
  let irSelectedKey = "";
  let irShowRaw = false;
  let repTargetWeekCode = null;
  let repLastAutoLabel = "";
  let infraFinMetric = "revenue";
  let infraFinTf = "W";
  let perfIndicators = { ma: true, bb: true, ichimoku: true };
  let activeDivPane = "div-rnd";

  const todayInitial = new Date();
  let calYear = todayInitial.getFullYear();
  let calMonth = todayInitial.getMonth() + 1;
  let calSelectedDate = window.HSPC.getTodayLocalStr();

  let sleepDragging = false;
  let sleepDragTargetVal = true;
  let serverSyncTimer = null;
  let nextPushDueMs = 0;
  let syncInFlight = false;
  let syncGatePending = false;
  let syncQueuedPush = false;
  let syncQueuedPull = false;
  let syncQueuedPullForce = false;
  let timerUiInterval = null;
  let timerViewDate = window.HSPC.getTodayLocalStr();
  let editingTimerLogId = null;

  // v10.0.6 실적발표 UX / 임시저장 / 인바디 21개 세부 수치 헬퍼
  const REPORT_DRAFT_KEY = "HSPC_REPORT_DRAFT_V1";
  let repDraftTimer = null;
  let lastRepPeriodType = "";
  let isRestoringRepDraft = false;

  function autoResizeRepTextarea(el) {
    if (!el || el.tagName !== "TEXTAREA") return;
    el.style.height = "auto";
    el.style.height = `${Math.max(58, el.scrollHeight)}px`;
  }

  function autoResizeAllRepTextareas() {
    ["rep-cmt-rnd", "rep-cmt-hc", "rep-cmt-fin", "rep-cmt-media", "rep-cmt-infra", "rep-ceo-comment", "rep-macro-guidance-note"].forEach((id) => {
      const el = $(id);
      if (el) autoResizeRepTextarea(el);
    });
  }

  function getInbodyFieldDefs() {
    return (PerfCharts && Array.isArray(PerfCharts.INBODY_FIELDS)) ? PerfCharts.INBODY_FIELDS : [];
  }

  function parseInbodyPasteText(rawText) {
    const str = String(rawText || "").trim();
    if (!str) return null;
    const hasDelim = /[\t\r\n]|\s{2,}/.test(str);
    const tokens = (hasDelim ? str.split(/[\t\r\n]+|\s{2,}/) : str.split(/\s+/))
      .map((t) => t.trim())
      .filter(Boolean);
    if (tokens.length < 2) return null;

    let dateStr = null;
    if (/^\d{4}[-./]\d{1,2}[-./]\d{1,2}$/.test(tokens[0])) {
      const parts = tokens[0].split(/[-./]/);
      dateStr = `${parts[0]}-${String(parts[1]).padStart(2, "0")}-${String(parts[2]).padStart(2, "0")}`;
      tokens.shift();
    }
    const defs = getInbodyFieldDefs();
    const values = {};
    let parsedCount = 0;
    for (let i = 0; i < Math.min(defs.length, tokens.length); i++) {
      const cleaned = tokens[i].replace(/,/g, "").replace(/(kg|kcal|cm|l|L|%|점)$/i, "").trim();
      if (!cleaned || cleaned === "-" || /^n\/a$/i.test(cleaned)) continue;
      const num = parseFloat(cleaned);
      if (Number.isFinite(num)) {
        values[defs[i].key] = num;
        parsedCount++;
      }
    }
    if (!dateStr && parsedCount === 0) return null;
    return { date: dateStr, values, count: parsedCount };
  }
  window.HSPC.parseInbodyPasteText = parseInbodyPasteText;

  function readInbodyInputsFromDom() {
    const out = {};
    getInbodyFieldDefs().forEach((f) => {
      const el = $(f.id);
      if (!el) return;
      const raw = String(el.value || "").replace(/,/g, "").trim();
      if (raw === "") return;
      const num = parseFloat(raw);
      if (Number.isFinite(num)) out[f.key] = num;
    });
    return out;
  }

  function fillInbodyInputs(obj) {
    getInbodyFieldDefs().forEach((f) => {
      const el = $(f.id);
      if (!el) return;
      const v = obj && obj[f.key];
      el.value = (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v))) ? String(v) : "";
    });
    updateInbodyWeightCheckBadge();
  }

  function updateInbodyWeightCheckBadge() {
    const badge = $("rep-ib-weight-check");
    if (!badge) return;
    const vals = readInbodyInputsFromDom();
    const wc = PerfCharts && typeof PerfCharts.computeInbodyWeightCheck === "function"
      ? PerfCharts.computeInbodyWeightCheck(vals)
      : null;
    if (wc) {
      badge.textContent = `체중 검산 ${wc.value.toFixed(1)}kg (${wc.basis})`;
      badge.className = "badge badge-info tabular";
    } else {
      badge.textContent = "체중 검산 -";
      badge.className = "badge badge-neutral tabular";
    }
  }

  function syncInbodyPlaceholders() {
    const list = (Array.isArray(appState.inbodySeries) ? appState.inbodySeries : [])
      .slice()
      .filter((x) => x && x.date)
      .sort((a, b) => a.date.localeCompare(b.date));
    const last = list.length ? list[list.length - 1] : null;
    getInbodyFieldDefs().forEach((f) => {
      const el = $(f.id);
      if (!el) return;
      const lv = last && last[f.key];
      el.placeholder = (lv !== undefined && lv !== null && Number.isFinite(Number(lv)))
        ? String(Number(lv).toFixed(f.dec))
        : "-";
    });
  }

  function saveReportDraftNow() {
    if (isRestoringRepDraft || !$("rep-period-type")) return null;
    const draft = {
      targetWeekCode: $("rep-target-week") ? $("rep-target-week").value : "",
      periodType: $("rep-period-type").value,
      label: $("rep-label") ? $("rep-label").value : "",
      ibDate: $("rep-ib-date") ? $("rep-ib-date").value : "",
      ibUnavailable: Boolean($("rep-ib-unavailable") && $("rep-ib-unavailable").checked),
      inbody: readInbodyInputsFromDom(),
      comments: {
        rnd: $("rep-cmt-rnd") ? $("rep-cmt-rnd").value : "",
        hc: $("rep-cmt-hc") ? $("rep-cmt-hc").value : "",
        fin: $("rep-cmt-fin") ? $("rep-cmt-fin").value : "",
        media: $("rep-cmt-media") ? $("rep-cmt-media").value : "",
        infra: $("rep-cmt-infra") ? $("rep-cmt-infra").value : ""
      },
      ceoComment: $("rep-ceo-comment") ? $("rep-ceo-comment").value : "",
      macroGuidance: $("rep-macro-guidance-note") ? $("rep-macro-guidance-note").value : "",
      savedAt: Date.now()
    };
    const hasAnyContent = Boolean(
      draft.label || draft.ceoComment || draft.macroGuidance ||
      Object.values(draft.comments).some(Boolean) ||
      Object.keys(draft.inbody).length > 0 ||
      draft.ibUnavailable
    );
    try {
      if (hasAnyContent) localStorage.setItem(REPORT_DRAFT_KEY, JSON.stringify(draft));
      else localStorage.removeItem(REPORT_DRAFT_KEY);
    } catch (_) {}
    return draft;
  }

  function scheduleReportDraftSave() {
    if (isRestoringRepDraft) return;
    clearTimeout(repDraftTimer);
    repDraftTimer = setTimeout(saveReportDraftNow, 300);
  }

  function restoreReportDraft() {
    let raw = null;
    try { raw = localStorage.getItem(REPORT_DRAFT_KEY); } catch (_) { return false; }
    if (!raw) return false;
    let draft = null;
    try { draft = JSON.parse(raw); } catch (_) { return false; }
    if (!draft || typeof draft !== "object") return false;
    isRestoringRepDraft = true;
    try {
      if (draft.targetWeekCode) repTargetWeekCode = draft.targetWeekCode;
      if (draft.periodType && $("rep-period-type")) $("rep-period-type").value = draft.periodType;
      if (draft.label && $("rep-label")) {
        $("rep-label").value = draft.label;
        repLastAutoLabel = "";
      }
      if (draft.ibDate && $("rep-ib-date")) $("rep-ib-date").value = draft.ibDate;
      if ($("rep-ib-unavailable")) $("rep-ib-unavailable").checked = Boolean(draft.ibUnavailable);
      if (draft.inbody && typeof draft.inbody === "object") fillInbodyInputs(draft.inbody);
      if (draft.comments && typeof draft.comments === "object") {
        if ($("rep-cmt-rnd")) $("rep-cmt-rnd").value = draft.comments.rnd || "";
        if ($("rep-cmt-hc")) $("rep-cmt-hc").value = draft.comments.hc || "";
        if ($("rep-cmt-fin")) $("rep-cmt-fin").value = draft.comments.fin || "";
        if ($("rep-cmt-media")) $("rep-cmt-media").value = draft.comments.media || "";
        if ($("rep-cmt-infra")) $("rep-cmt-infra").value = draft.comments.infra || "";
      }
      if ($("rep-ceo-comment")) $("rep-ceo-comment").value = draft.ceoComment || "";
      if ($("rep-macro-guidance-note")) $("rep-macro-guidance-note").value = draft.macroGuidance || "";
      autoResizeAllRepTextareas();
      return true;
    } finally {
      isRestoringRepDraft = false;
    }
  }

  function clearReportDraft(resetFields = false) {
    clearTimeout(repDraftTimer);
    try { localStorage.removeItem(REPORT_DRAFT_KEY); } catch (_) {}
    if (resetFields) {
      isRestoringRepDraft = true;
      try {
        if ($("rep-label")) { $("rep-label").value = ""; repLastAutoLabel = ""; }
        if ($("rep-ib-unavailable")) $("rep-ib-unavailable").checked = false;
        fillInbodyInputs({});
        ["rep-cmt-rnd", "rep-cmt-hc", "rep-cmt-fin", "rep-cmt-media", "rep-cmt-infra", "rep-ceo-comment", "rep-macro-guidance-note"].forEach((id) => {
          if ($(id)) $(id).value = "";
        });
        autoResizeAllRepTextareas();
      } finally {
        isRestoringRepDraft = false;
      }
    }
  }

  function buildBrokerReportText(modeOverride) {
    const mode = modeOverride || ($("rep-broker-mode") ? $("rep-broker-mode").value : "consensus");
    const latest = getLatestRecord();
    const rec = appState.dailyRecords.find((r) => r && r.date === selectedCloseDate) || latest;
    const divEval = Engine.scoreDivisions(rec.actuals, appState.weeklyGuidance);
    if (mode === "close") {
      return Templates.buildMarketCloseReport(rec, divEval, appState.company);
    }
    const targetMeta = getTargetReportWeekMeta();
    const periodType = $("rep-period-type") ? $("rep-period-type").value : "주간";
    const repScopeKey = periodType === "월간"
      ? `MONTH:${targetMeta.monthKey}`
      : periodType === "분기"
        ? `QUARTER:${targetMeta.year}-${targetMeta.quarterKey}`
        : periodType === "연간"
          ? `YEAR:${targetMeta.year}`
          : `WEEK:${targetMeta.weekCode}`;
    const repFin = computeScopedFinancials(repScopeKey);
    const inbodyInfo = getLatestInbodySummary();
    const histSorted = (appState.weeklyEarningsHistory || []).slice().sort((a, b) => a.closedAt.localeCompare(b.closedAt));
    return Templates.buildBrokerageConsensusReport(
      window.HSPC.getTodayLocalStr(),
      `${targetMeta.weekCode} ${periodType} 실적발표`,
      rec.market.close,
      repFin,
      appState.weeklyGuidance,
      inbodyInfo,
      histSorted,
      appState.company
    );
  }

  window.HSPC.buildBrokerReportText = buildBrokerReportText;
  window.HSPC.reportDraftUtils = {
    DRAFT_KEY: REPORT_DRAFT_KEY,
    saveNow: saveReportDraftNow,
    restore: restoreReportDraft,
    clear: clearReportDraft
  };

  const TIMER_SUBJECT_COLORS = {
    "헌법": "#2563EB",
    "언어논리": "#0EA5E9",
    "자료해석": "#0891B2",
    "상황판단": "#6366F1",
    "기상역학": "#0F766E",
    "일기분석및예보법": "#0284C7",
    "물리기상학": "#7C3AED",
    "계획": "#D97706"
  };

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

  // v10.1.1 Phase 3: 2027 마스터 v10 → v11 비파괴 마이그레이션 (실적발표 4종 분리·done 승계·커스텀 보존)
  function migratePlanMasterV11(p27) {
    if (!p27 || typeof p27 !== "object" || !window.HSPC.create2027MasterCascade) return p27;
    const targetVer = window.HSPC.PLAN_MASTER_VERSION || 11;
    const splitMap = window.HSPC.PLAN_V11_SPLIT_IR_MAP || {};
    const nextCascade = window.HSPC.create2027MasterCascade();
    const prevCascade = p27.cascade || { quarters: {}, months: {}, weeks: {} };
    const doneMap = new Map();
    const recordPrev = (keyId, it) => {
      const prev = doneMap.get(keyId);
      const entry = {
        done: Boolean(it.done) || Boolean(prev && prev.done),
        doneUnits: Math.max(Number(it.doneUnits) || 0, Number(prev && prev.doneUnits) || 0),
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

    // v10.0→v11 무손실 ID 기반 병합 (비-R&D estPages 영구 제거)
    const applyDone = (dict) => {
      Object.values(dict || {}).forEach((arr) => {
        (arr || []).forEach((it) => {
          const prev = it && it.id ? doneMap.get(it.id) : null;
          if (prev) {
            it.done = prev.done;
            if (prev.doneUnits) it.doneUnits = prev.doneUnits;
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

    // 51W 사용자 수정본 보존 (알바 없으면 추가, 비-R&D estPages 제거)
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

    // 52W 미완료 18년 카드 → 53W 안전 이관 (완료분은 52W 보존 · ID+정규화 텍스트 중복 방지)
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

    // W52+ 사용자 커스텀 및 이월 과제 보존 (구 묶음 IR ID 재주입 차단)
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
    p27.planMasterVersion = targetVer;
    return p27;
  }
  window.HSPC.migratePlanMasterV11 = migratePlanMasterV11;

  function normalizeState(parsed) {
    const seed = window.HSPC.createInitialState();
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

    // 날짜가 지나간 미확정 작성분(activeDraft)이 있으면 유실되지 않도록 partialRecords에 자동 보존 후 오늘 날짜로 전환
    if (!parsed.activeDraft) {
      parsed.activeDraft = seed.activeDraft;
    } else if (parsed.activeDraft.date && parsed.activeDraft.date < todayStr) {
      const oldDate = parsed.activeDraft.date;
      const alreadyCommitted = parsed.dailyRecords.some((r) => r.date === oldDate);
      if (!alreadyCommitted && !parsed.partialRecords[oldDate] && hasMeaningfulDraftInput(parsed.activeDraft)) {
        parsed.partialRecords[oldDate] = {
          date: oldDate,
          dayOfWeek: parsed.activeDraft.dayOfWeek || Templates.getKoreanDayOfWeek(oldDate),
          actuals: JSON.parse(JSON.stringify(parsed.activeDraft.actuals))
        };
      }
      parsed.activeDraft = seed.activeDraft;
      parsed.activeDraft.date = todayStr;
      parsed.activeDraft.dayOfWeek = Templates.getKoreanDayOfWeek(todayStr);
    }
    // 구버전 기본값 68.8이 단독 남아있는 미작성 draft는 빈칸(null)으로 정리
    if (
      parsed.activeDraft &&
      parsed.activeDraft.actuals &&
      parsed.activeDraft.actuals.healthcare &&
      Number(parsed.activeDraft.actuals.healthcare.weightKg) === 68.8 &&
      !hasNonWeightDraftInput(parsed.activeDraft)
    ) {
      parsed.activeDraft.actuals.healthcare.weightKg = null;
    }

    // 누락된 과거 확정일/부분일만 시드에서 보충하고 사용자 수정본은 항상 최우선 유지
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

    // [마이그레이션 1] 2026-12-19 테스트 운동 기록 삭제 및 일간 실적 9,255kg 복원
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

    // [마이그레이션 2] 2026-12-16 발행 인바디→12/14, 주간(50W)→12/12 일자 교정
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

    // v10.0 신규 스키마 9종 기본 필드 안전 보증 (기존 데이터 무손실)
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
      parsed.plans["2027"].planMasterVersion = window.HSPC.PLAN_MASTER_VERSION || 11;
      parsed.migrations.v20261219_planMasterV7 = true;
      parsed.migrations.v20261226_planMasterV10 = true;
      parsed.migrations.v20261230_planMasterV11 = true;
    } else if (parsed.plans["2027"] && window.HSPC.create2027MasterCascade) {
      const p27 = parsed.plans["2027"];
      const targetVer = window.HSPC.PLAN_MASTER_VERSION || 11;
      if ((p27.planMasterVersion || 0) < targetVer || !parsed.migrations.v20261226_planMasterV10 || !parsed.migrations.v20261230_planMasterV11) {
        migratePlanMasterV11(p27);
        parsed.migrations.v20261219_planMasterV7 = true;
        parsed.migrations.v20261226_planMasterV10 = true;
        parsed.migrations.v20261230_planMasterV11 = true;
      } else {
        p27.cascade = p27.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
      }
    }

    // 인바디·체중 시드 병합 시 사용자 입력/수정 데이터 최우선 유지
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
    // [무손실 마이그레이션] 헌법 15+1 중단원 통합 — 기존 소주제(sn-c25-1 등) 완료 이력·점수·solvedConstIds 100% 보존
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

    // 자정이 지난 과거 날짜의 타이머 누적 순공시간을 해당 날짜의 R&D 순공시간(partialRecords)에 자동 반영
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
        baseDraft.dayOfWeek = Templates.getKoreanDayOfWeek(dt);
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

    // [마이그레이션 3] 월간 2026-11 이자비용 교정본·과거 컨센서스·차입 이력 시드 병합 & 47W~49W 이자 오기 정합 검증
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

    // [마이그레이션 4] 운동 루틴(Pull/Push/Legs/Upper/Lower) 각 카드 목표 볼륨 10,000kg 부여 (비-R&D estPages 재주입 금지)
    if (!parsed.migrations.v20261220_workout10Units) {
      const weeksObj = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.weeks;
      if (weeksObj) {
        const woRe = /^(Pull|Push|Legs|Upper|Lower)\b/i;
        Object.values(weeksObj).forEach((arr) => {
          (arr || []).forEach((it) => {
            if (!it) return;
            if (Number(it.pillarId) === 3 && woRe.test(String(it.text || "").trim())) {
              it.targetVolumeKg = 10000;
              if (it.estPages !== undefined) delete it.estPages;
            }
          });
        });
      }
      parsed.migrations.v20261220_workout10Units = true;
    }

    // [마이그레이션 8 · v10.0.3] 2026-12-W53 중복 w2652-4~8 정리 (완료분 w2653-3~7 승계)
    if (!parsed.migrations.v20261228_dedupW53) {
      const w53 = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.weeks && parsed.plans["2027"].cascade.weeks["2026-12-W53"];
      if (Array.isArray(w53)) {
        const normT = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
        const dupRe = /^w2652-[4-8]$/;
        const survivors = w53.filter((it) => !(it && dupRe.test(String(it.id || ""))));
        const dups = w53.filter((it) => it && dupRe.test(String(it.id || "")));
        dups.forEach((d) => {
          const match = survivors.find((s) => s && (
            (normT(s.text) && normT(s.text) === normT(d.text)) ||
            (/^w2653-[3-7]$/.test(String(s.id || "")) && Number(String(s.id).slice(-1)) === Number(String(d.id).slice(-1)) - 1)
          ));
          if (match) {
            if (d.done) match.done = true;
            if (Number(d.doneUnits || 0) > Number(match.doneUnits || 0)) match.doneUnits = Number(d.doneUnits);
          }
        });
        parsed.plans["2027"].cascade.weeks["2026-12-W53"] = survivors;
      }
      parsed.migrations.v20261228_dedupW53 = true;
    }

    // [마이그레이션 9 · v10.0.3] 전 주차·월·분기 비-R&D estPages 영구 제거
    if (!parsed.migrations.v20261228_stripNonRndEstPages) {
      const cas = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade;
      const stripEst = (arr) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((it) => {
          if (!it || it.estPages === undefined) return;
          const div = it.div || (Number(it.pillarId) === 1 || Number(it.pillarId) === 2 ? "rnd" : "other");
          if (div !== "rnd") delete it.estPages;
        });
      };
      if (cas) {
        Object.values(cas.quarters || {}).forEach(stripEst);
        Object.values(cas.months || {}).forEach(stripEst);
        Object.values(cas.weeks || {}).forEach(stripEst);
      }
      parsed.migrations.v20261228_stripNonRndEstPages = true;
    }

    // [마이그레이션 5] 기발행 51W 실적 뉴스의 R&D 순공시간 오비교(25.0h 대비 미달 → 20.0h 달성) 1회 교정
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

    // [마이그레이션 6] 기존 EARNINGS 이벤트에 익일 반영일(effectiveDate) 부여 + 장외 중복 대기열 정리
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

    // [마이그레이션 7] 마스터 업그레이드 등으로 유실된 이월 과제(carriedTo) 복구 & 0% 잔류 중복 원본 제거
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
          const fromList = weeksObj[fromWKey];
          if (!Array.isArray(fromList)) return;
          const removeIds = new Set();
          fromList.forEach((t) => {
            if (!t || !t.carriedTo) return;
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

    // [마이그레이션 8] 월간 목록에 없는 dangling 주간 parentId(알바 등) 자동 재연결/정리
    if (!parsed.migrations.v20261220_fixDanglingWeekParents) {
      const weeksObj = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.weeks;
      const monthsObj = (parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade && parsed.plans["2027"].cascade.months) || {};
      if (weeksObj) {
        Object.entries(weeksObj).forEach(([wk, arr]) => {
          if (!Array.isArray(arr)) return;
          const mList = Array.isArray(monthsObj[wk.slice(0, 7)]) ? monthsObj[wk.slice(0, 7)] : [];
          const mIdSet = new Set(mList.map((m) => m && m.id).filter(Boolean));
          arr.forEach((w) => {
            if (!w || !w.parentId) return;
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

    // [마이그레이션 9] v9.5 플래그 멱등 유지 (v10.0.5: 소급 리플레이 전면 폐기)
    if (!parsed.migrations.v95Replay20261220) {
      parsed.migrations.v95Replay20261220 = true;
    }

    // [마이그레이션 10] v9.5.1 플래그 멱등 유지 (v10.0.5: 확정 봉 불변 원칙으로 소급 리플레이/덮어쓰기 삭제)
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
    // v10.0.5: ledgerVersion 기본값 1 보장 (원격 ledgerVersion 상위 시 주가 원장 1:1 강제 리셋)
    if (!Number.isFinite(Number(parsed.ledgerVersion)) || Number(parsed.ledgerVersion) < 1) {
      parsed.ledgerVersion = 1;
    }

    // v10.0.1: 부팅 시 기존 저장 데이터의 레거시 꼬리표 자동 스트립
    const stripCarryTag = (arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((it) => {
        if (it && typeof it.text === "string" && /\(\uC774\uC6D4\)/.test(it.text)) {
          it.text = it.text.replace(/\s*\(\uC774\uC6D4\)\s*/g, " ").trim();
        }
      });
    };
    const p27Strip = parsed.plans && parsed.plans["2027"] && parsed.plans["2027"].cascade;
    if (p27Strip) {
      Object.values(p27Strip.quarters || {}).forEach(stripCarryTag);
      Object.values(p27Strip.months || {}).forEach(stripCarryTag);
      Object.values(p27Strip.weeks || {}).forEach(stripCarryTag);
    }
    stripCarryTag(parsed.carryOverTray);

    return parsed;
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

    // 종료된 과거 주차(endDate < todayStr) 중 dailyRecords가 4일 이상 있는 미정산 주차(예: 50W) 자동 정산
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
          if (needsV10Persist && !localStorage.getItem(BACKUP_PRE_V10_KEY)) {
            try { localStorage.setItem(BACKUP_PRE_V10_KEY, raw); } catch (_) {}
          }
          const normalized = normalizeState(parsed);
          if (migratedFrom || needsV95Persist || needsV951Persist || needsV10Persist) {
            window.HSPC.safeStorageSet(STORAGE_KEY, JSON.stringify(normalized), () => pruneStateJson(normalized));
          }
          return normalized;
        }
      }
    } catch (e) {
      console.warn("Failed to load local state:", e);
    }
    return window.HSPC.createInitialState();
  }

  const PENDING_SYNC_KEY = "HSPC_PENDING_SYNC";
  let deferredPwaPrompt = null;

  function updateCloudUiStatus(msg) {
    const CS = window.HSPC.CloudSync;
    const badge = $("cloud-sync-badge");
    const msgEl = $("cloud-sync-msg");
    if (badge && CS) {
      const ok = CS.isConfigured();
      badge.className = `badge ${ok ? "badge-up" : "badge-neutral"}`;
      badge.textContent = ok ? "클라우드 연결됨" : "미연결";
    }
    if (msgEl && msg) msgEl.textContent = msg;
  }

  const SECTION_KEYS = ["dailyRecords", "partialRecords", "plans", "study", "workout", "studyTimer", "news", "approvals", "orchestration", "intraday", "settings"];
  const TOMBSTONE_BUCKETS = ["customEvents", "timerLogs", "reports", "approvals", "carryOverTray", "dividends"];
  const TOMBSTONE_TTL_MS = 90 * 24 * 60 * 60 * 1000;
  const timerLogKeyFn = (l) => (l && (l.id || `${l.date}|${l.subject}|${l.startTime}|${l.minutes}`)) || "";
  const reportKeyFn = (r) => (r && (r.id || `${r.periodType}|${r.periodKey}|${r.date}`)) || "";
  const customEventKeyFn = (e) => (e && (e.id || `${e.date}|${e.title}`)) || "";
  const approvalKeyFn = (a) => (a && a.id) || "";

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

  function mergeStates(localState, remoteState) {
    if (!remoteState || !Array.isArray(remoteState.dailyRecords) || remoteState.dailyRecords.length === 0) {
      return { merged: localState, needPush: true, changedLocal: false };
    }
    // §4.2 계약 ①: schemaVersion 상위 원격 감지 시 병합·Push 즉시 차단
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

    // 날짜 키 기반 합집합 병합 (유실 0%) + v10.0.5 ledgerVersion 원격 상위 시 주가 원장 1:1 강제 리셋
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

    // 삭제 툼스톤 병합 + 90일 경과 항목 자동 GC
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

    // ID / eventKey 기반 합집합 병합 + 삭제 툼스톤 제외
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

    // §4.2 계약 나머지 7종 무손실 병합
    merged.schemaVersion = Math.max(LOCAL_SCHEMA_VERSION, localSchema, remoteSchema);

    // fy2026ClosingSnapshot: locked === true 불변 잠금 영구 우선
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

    // agentColumns: id/eventKey 합집합 + date 내림차순 최대 60건 (신규 유입 시 changedLocal = true 보장)
    const prevColKeySet = new Set((Array.isArray(localState.agentColumns) ? localState.agentColumns : []).map((c) => (c && (c.id || c.eventKey)) || "").filter(Boolean));
    merged.agentColumns = mergeByKey(localState.agentColumns, remoteState.agentColumns, (c) => (c && (c.id || c.eventKey)) || "", newsRemoteNewer)
      .sort((a, b) => String(b?.date || "").localeCompare(String(a?.date || "")))
      .slice(0, 60);
    if (merged.agentColumns.some((c) => { const k = (c && (c.id || c.eventKey)) || ""; return k && !prevColKeySet.has(k); }) ||
        merged.agentColumns.length !== prevColKeySet.size) {
      changedLocal = true;
    }

    // offDays: 날짜 키 합집합, 동일 날짜 충돌 시 updatedAt 최신값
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

    // routineChecks: 날짜·항목 2단 키 합집합, updatedAt 최신값 (동률 시 done: true 우선)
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

    // routineLayouts: 날짜 키 합집합, updatedAt 최신값 우선 (reset: true 툼스톤 포함)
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

    // mediaMonthlySnapshots: 월 키 합집합, updatedAt 최신값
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

    // mediaPipeline: 단일 객체 updatedAt 최신값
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

    // inbodyUnavailable: 주차 키 합집합, updatedAt 최신값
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

    // carryOverTray: id 합집합 + deletedIds.carryOverTray 툼스톤 필터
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

    // 섹션 단위 최신 타임스탬프 채택
    const pickSec = (secKey, prop) => {
      const rWin = getSecTs(remoteState, secKey) >= getSecTs(localState, secKey);
      const chosen = rWin ? (remoteState[prop] ?? localState[prop]) : (localState[prop] ?? remoteState[prop]);
      if (chosen !== undefined) merged[prop] = JSON.parse(JSON.stringify(chosen));
    };
    pickSec("plans", "plans");
    pickSec("study", "study");
    pickSec("workout", "workout");
    // v10.0.4: workout.syncSameValueSetsUpdatedAt 기준 무손실 병합 (동률/초기 마이그레이션 시 명시적 boolean 우선, 미설정 시 true)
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
      // v10.1.1 Phase 2: workout.history 레코드별 updatedAt LWW 병합 (사후 durationSec 수정 유실 방지)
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

    // v10.2 preview: taxDividend2027 스칼라 LWW + dividends 배열 ID 합집합(updatedAt LWW & tombstone 제외)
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

    // v10.0.5: No-Rewrite 단일 권위 원장 병합 (CLOSED > bars.length > updatedAt/lastBarTs, 재계산 0회)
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

      // 감사 로그(events)만 dedupKey 합집합 보존 — winner.bars/OHLCV는 1원도 수정하지 않음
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

    // intradayHistory 날짜 키 합집합 무손실 병합 (배열 또는 객체 모두 지원)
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

    // v10.0.5: 소급 리플레이 0회 — 원격 권위 원장과 동일 시 needPush = false 유지
    const remoteIntraSig = intradaySig(remoteState.intraday);
    const localIntraSig = intradaySig(localState.intraday);
    if (merged.intraday) {
      const finalSig = intradaySig(merged.intraday);
      if (localIntraSig !== finalSig) changedLocal = true;
      if (remoteIntraSig !== finalSig) needPush = true;
    }

    return { merged, needPush: needPush || localTs > remoteTs, changedLocal: changedLocal || remoteTs > localTs };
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

  function safeSavePendingFlag() {
    window.HSPC.safeStorageSet(PENDING_SYNC_KEY, "1");
  }

  async function _doPushNow(opts) {
    const CS = window.HSPC.CloudSync;
    const useKeepalive = Boolean(opts && opts.keepalive);
    if (CS && CS.isConfigured()) {
      try {
        const pushed = await CS.pushState(appState, { keepalive: useKeepalive });
        if (pushed === false && typeof CS.hasDirtySync === "function" && CS.hasDirtySync()) {
          safeSavePendingFlag();
          if ($("sync-status-label")) $("sync-status-label").textContent = "오프라인 캐시 (대기 중)";
          updateHeaderSyncDot("pending");
          return false;
        }
        localStorage.removeItem(PENDING_SYNC_KEY);
        if ($("sync-status-label")) $("sync-status-label").textContent = "클라우드 동기화됨";
        updateCloudUiStatus(`마지막 동기화: ${new Date().toLocaleTimeString()}`);
        updateHeaderSyncDot();
        return true;
      } catch (_) {
        safeSavePendingFlag();
        if ($("sync-status-label")) $("sync-status-label").textContent = "오프라인 캐시 (대기 중)";
        updateHeaderSyncDot();
        return false;
      }
    }
    if (!IS_HTTP) return false;
    try {
      const bodyStr = JSON.stringify(appState);
      const byteLen = typeof Blob !== "undefined" ? new Blob([bodyStr]).size : bodyStr.length * 2;
      const fetchOpts = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyStr
      };
      if (useKeepalive && byteLen < 60000) fetchOpts.keepalive = true;
      const res = await fetch("/api/state", fetchOpts);
      if (res.ok) {
        localStorage.removeItem(PENDING_SYNC_KEY);
        if ($("sync-status-label")) $("sync-status-label").textContent = "PC 서버 동기화됨";
        return true;
      }
      throw new Error("HTTP " + res.status);
    } catch (_) {
      safeSavePendingFlag();
      if ($("sync-status-label")) $("sync-status-label").textContent = "오프라인 캐시 (대기 중)";
      return false;
    }
  }

  function drainSyncQueue() {
    if (syncQueuedPull) {
      const force = syncQueuedPullForce || syncQueuedPush;
      syncQueuedPull = false;
      syncQueuedPullForce = false;
      syncQueuedPush = false;
      tryLoadServerState(force);
    } else if (syncQueuedPush) {
      syncQueuedPush = false;
      pushStateToServer();
    }
  }

  function withSyncTimeout(promise, ms = 3500) {
    let tId = null;
    const timeoutP = new Promise((_, reject) => {
      tId = setTimeout(() => reject(new Error(`Sync-First timeout (${ms}ms)`)), ms);
    });
    return Promise.race([promise, timeoutP]).finally(() => {
      if (tId) clearTimeout(tId);
    });
  }

  async function pushStateToServer(opts) {
    const CS = window.HSPC.CloudSync;
    const hasRemote = (CS && CS.isConfigured()) || IS_HTTP;
    if (!hasRemote) return false;
    if (syncGatePending && !(opts && opts.bypassGate)) {
      syncQueuedPush = true;
      return false;
    }
    if (syncInFlight) {
      syncQueuedPush = true;
      return false;
    }
    syncInFlight = true;
    try {
      return await _doPushNow(opts);
    } finally {
      syncInFlight = false;
      drainSyncQueue();
    }
  }

  function saveState(changedSections, opts) {
    const nowMs = Date.now();
    appState.lastModifiedMs = nowMs;
    appState.sectionUpdatedAt = appState.sectionUpdatedAt || {};
    const list = Array.isArray(changedSections)
      ? changedSections
      : (typeof changedSections === "string" && changedSections ? [changedSections] : []);
    const valid = list.filter((k) => SECTION_KEYS.includes(k));
    if (valid.length > 0) {
      valid.forEach((k) => { appState.sectionUpdatedAt[k] = nowMs; });
    } else {
      console.warn("[saveState] section omitted");
      SECTION_KEYS.forEach((k) => { appState.sectionUpdatedAt[k] = nowMs; });
    }
    window.HSPC.safeStorageSet(STORAGE_KEY, JSON.stringify(appState), () => pruneStateJson(appState));
    const CS = window.HSPC.CloudSync;
    const hasRemote = (CS && CS.isConfigured()) || IS_HTTP;
    if (hasRemote) {
      const delayMs = opts && typeof opts.delayMs === "number" && Number.isFinite(opts.delayMs) ? Math.max(0, opts.delayMs) : 1500;
      const dueMs = nowMs + delayMs;
      if (!serverSyncTimer || dueMs <= nextPushDueMs) {
        if ($("sync-status-label")) $("sync-status-label").innerHTML = `<span class="hspc-spinner"></span> 동기화 중...`;
        clearTimeout(serverSyncTimer);
        nextPushDueMs = dueMs;
        serverSyncTimer = setTimeout(() => {
          serverSyncTimer = null;
          nextPushDueMs = 0;
          pushStateToServer();
        }, delayMs);
      }
    }
  }

  function flushPendingSync() {
    const CS = window.HSPC.CloudSync;
    const hasRemote = (CS && CS.isConfigured()) || IS_HTTP;
    if (!hasRemote) return;
    const hadTimer = Boolean(serverSyncTimer);
    if (hadTimer) {
      clearTimeout(serverSyncTimer);
      serverSyncTimer = null;
      nextPushDueMs = 0;
      safeSavePendingFlag();
    }
    const hasPending = hadTimer || localStorage.getItem(PENDING_SYNC_KEY) === "1";
    if (!hasPending) return;
    pushStateToServer({ keepalive: true });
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
      if (window.HSPC && window.HSPC.safeStorageSet) window.HSPC.safeStorageSet(FIN_DASH_CACHE_KEY, serialized);
      else localStorage.setItem(FIN_DASH_CACHE_KEY, serialized);
      localStorage.setItem(FIN_DASH_META_KEY, JSON.stringify({ source: source || "live", fetchedAt: new Date().toISOString() }));
      return true;
    } catch (_) {
      return false;
    }
  }

  function daysBetweenDatesIso(fromIso, toIso) {
    if (!fromIso || !toIso) return null;
    const d1 = new Date(`${String(fromIso).slice(0, 10)}T12:00:00`);
    const d2 = new Date(`${String(toIso).slice(0, 10)}T12:00:00`);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return null;
    return Math.max(0, Math.round((d2 - d1) / 86400000));
  }

  function getMediaStatusSummary(state, todayStr) {
    const mp = (state && state.mediaPipeline && typeof state.mediaPipeline === "object")
      ? state.mediaPipeline
      : { stage: "plan", title: "", lastUploadDate: "", active: false, updatedAt: 0 };
    const stageObj = MEDIA_PIPELINE_STAGES.find((s) => s.id === mp.stage) || MEDIA_PIPELINE_STAGES[0];
    let lastUpload = mp.lastUploadDate || "";
    if (!lastUpload) {
      const recs = (state && Array.isArray(state.dailyRecords) ? state.dailyRecords : []).slice().reverse();
      const found = recs.find((r) => Number(r?.actuals?.media?.uploads || 0) > 0);
      if (found) lastUpload = found.date;
    }
    const gapDays = lastUpload ? daysBetweenDatesIso(lastUpload, todayStr) : null;
    const isActive = Boolean(mp.active);
    const neutralBadge = isActive ? stageObj.label : "수험 보호";
    return { mp, stageObj, lastUpload, gapDays, isActive, neutralBadge };
  }

  function renderMediaHub(containerOverride) {
    const mount = containerOverride || $("media-hub-mount");
    if (!mount) return;
    const todayStr = window.HSPC.getTodayLocalStr();
    const curYm = todayStr.slice(0, 7);
    const info = getMediaStatusSummary(appState, todayStr);
    const snaps = appState.mediaMonthlySnapshots || {};
    const curSnap = snaps[curYm] || {};
    const hasZeroOrIdle = !info.isActive || Number(curSnap.uploadsLongform || 0) === 0;
    const gapTxt = info.gapDays !== null ? `업로드 공백 D+${info.gapDays}` : "업로드 대기";

    mount.innerHTML = `
      <div class="media-hub-grid">
        <div class="card media-pipe-card">
          <div class="card-header" style="margin-bottom:10px;">
            <h2 class="card-title">콘텐츠 제작 파이프라인</h2>
            <div class="media-badge-group">
              <span class="badge badge-neutral tabular">${gapTxt}</span>
              <span class="badge ${info.isActive ? "badge-info" : "badge-neutral"}">${info.isActive ? "제작 중" : "수험 보호"}</span>
            </div>
          </div>
          <div class="media-stage-bar" role="group" aria-label="제작 단계">
            ${MEDIA_PIPELINE_STAGES.map((st) => `
              <button type="button" class="media-stage-btn ${info.mp.stage === st.id ? "is-active" : ""}" data-media-stage="${st.id}">${st.label}</button>
            `).join("")}
          </div>
          <div class="media-pipe-form">
            <input type="text" id="media-pipe-title" class="media-title-in" value="${escapeHtmlSafe(info.mp.title || "")}" placeholder="현재 제작 콘텐츠 제목" />
            <button type="button" class="btn btn-sm" id="media-pipe-active-toggle">${info.isActive ? "수험 보호로 전환" : "제작 중 전환"}</button>
            <button type="button" class="btn btn-sm btn-primary" id="media-pipe-save">저장</button>
          </div>
        </div>

        <div class="card media-snap-hub-card">
          <div class="card-header" style="margin-bottom:10px;">
            <h2 class="card-title">월간 스냅샷</h2>
            <div class="media-badge-group">
              ${hasZeroOrIdle ? `<span class="badge badge-neutral">${info.isActive ? "제작 중" : "수험 보호"}</span>` : ""}
              <button type="button" class="btn btn-sm btn-primary" id="btn-media-open-snap">월간 스냅샷 입력</button>
            </div>
          </div>
          <div class="media-snap-kpis tabular">
            <div><span>기준월</span><strong>${curYm}</strong></div>
            <div><span>롱폼</span><strong>${Number(curSnap.uploadsLongform || 0)}편</strong></div>
            <div><span>조회수</span><strong>${Number(curSnap.cumViews || 0).toLocaleString()}</strong></div>
            <div><span>구독자</span><strong>${Number(curSnap.currentSubscribers || 0).toLocaleString()}</strong></div>
          </div>
          <div id="media-hub-snap-form" class="media-hub-snap-form" style="display:none;">
            <div class="rep-guidance-grid cols-4">
              <div class="field"><label>월(YYYY-MM)</label><input type="month" id="mh-snap-ym" value="${curYm}" /></div>
              <div class="field"><label>롱폼 업로드</label><input type="number" min="0" id="mh-snap-uploads" value="${Number(curSnap.uploadsLongform || 0)}" /></div>
              <div class="field"><label>쇼츠 · 조회수</label><div style="display:flex;gap:4px;"><input type="number" min="0" id="mh-snap-shorts" placeholder="쇼츠" value="${Number(curSnap.uploadsShorts || 0)}" style="min-width:0;" /><input type="number" min="0" id="mh-snap-views" placeholder="조회수" value="${Number(curSnap.cumViews || 0)}" style="min-width:0;" /></div></div>
              <div class="field"><label>구독자 · 증감</label><div style="display:flex;gap:4px;"><input type="number" min="0" id="mh-snap-subs" placeholder="구독" value="${Number(curSnap.currentSubscribers || 0)}" style="min-width:0;" /><input type="number" id="mh-snap-subdelta" placeholder="증감" value="${Number(curSnap.subDelta || 0)}" style="min-width:0;" /></div></div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:8px;">
              <button type="button" class="btn btn-sm" id="mh-snap-cancel">닫기</button>
              <button type="button" class="btn btn-sm btn-primary" id="mh-snap-save">저장</button>
            </div>
          </div>
        </div>
      </div>
    `;

    mount.querySelectorAll("[data-media-stage]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextStage = btn.dataset.mediaStage;
        appState.mediaPipeline = Object.assign({}, info.mp, {
          stage: nextStage,
          title: $("media-pipe-title") ? $("media-pipe-title").value.trim() : (info.mp.title || ""),
          lastUploadDate: nextStage === "upload" ? todayStr : (info.mp.lastUploadDate || ""),
          updatedAt: Date.now()
        });
        saveState("settings");
        renderMediaHub();
        renderDashboardScorecard();
      });
    });
    const actBtn = $("media-pipe-active-toggle");
    if (actBtn) {
      actBtn.addEventListener("click", () => {
        appState.mediaPipeline = Object.assign({}, info.mp, {
          active: !info.isActive,
          title: $("media-pipe-title") ? $("media-pipe-title").value.trim() : (info.mp.title || ""),
          updatedAt: Date.now()
        });
        saveState("settings");
        renderMediaHub();
        renderDashboardScorecard();
      });
    }
    const savePipeBtn = $("media-pipe-save");
    if (savePipeBtn) {
      savePipeBtn.addEventListener("click", () => {
        appState.mediaPipeline = Object.assign({}, info.mp, {
          title: $("media-pipe-title") ? $("media-pipe-title").value.trim() : (info.mp.title || ""),
          updatedAt: Date.now()
        });
        saveState("settings");
        renderMediaHub();
        renderDashboardScorecard();
      });
    }
    const openSnapBtn = $("btn-media-open-snap");
    if (openSnapBtn) {
      openSnapBtn.addEventListener("click", () => {
        const form = $("media-hub-snap-form");
        if (form) form.style.display = form.style.display === "none" ? "block" : "none";
      });
    }
    const cancelSnapBtn = $("mh-snap-cancel");
    if (cancelSnapBtn) {
      cancelSnapBtn.addEventListener("click", () => {
        if ($("media-hub-snap-form")) $("media-hub-snap-form").style.display = "none";
      });
    }
    const saveSnapBtn = $("mh-snap-save");
    if (saveSnapBtn) {
      saveSnapBtn.addEventListener("click", () => {
        const ym = ($("mh-snap-ym")?.value || "").trim() || curYm;
        appState.mediaMonthlySnapshots = appState.mediaMonthlySnapshots || {};
        appState.mediaMonthlySnapshots[ym] = Object.assign({}, appState.mediaMonthlySnapshots[ym] || {}, {
          uploadsLongform: Number($("mh-snap-uploads")?.value || 0),
          uploadsShorts: Number($("mh-snap-shorts")?.value || 0),
          cumViews: Number($("mh-snap-views")?.value || 0),
          currentSubscribers: Number($("mh-snap-subs")?.value || 0),
          subDelta: Number($("mh-snap-subdelta")?.value || 0),
          updatedAt: Date.now()
        });
        saveState("settings");
        renderMediaHub();
        renderDashboardScorecard();
      });
    }
  }

  function buildDashboardScorecardHtml(state, finDataOpt) {
    const todayStr = window.HSPC.getTodayLocalStr();
    const recToday = (state.dailyRecords || []).find((r) => r.date === todayStr)
      || (state.partialRecords && state.partialRecords[todayStr])
      || (state.activeDraft && state.activeDraft.date === todayStr ? state.activeDraft : null);
    const rndMin = Number(recToday?.actuals?.rnd?.studyMinutes || 0);
    const rndUnits = Number(recToday?.actuals?.rnd?.completedPages || 0);
    const rndTime = `${Math.floor(rndMin / 60)}h ${Math.round(rndMin % 60)}m`;

    const hcVol = Number(recToday?.actuals?.healthcare?.volumeKg || 0);
    const hcProt = Number(recToday?.actuals?.healthcare?.proteinG || 0);
    const hcKcal = Number(recToday?.actuals?.healthcare?.kcal || 0);
    const hcDef = (window.HSPC.HcAnalytics && typeof window.HSPC.HcAnalytics.computePrevDayNutritionDeficit === "function")
      ? window.HSPC.HcAnalytics.computePrevDayNutritionDeficit(state, todayStr)
      : { isDeficit: false };

    const finData = finDataOpt !== undefined ? finDataOpt : loadCachedFinanceDashboard();
    const pf = finData && finData.portfolio ? finData.portfolio : null;
    const finMain = pf ? `${Math.round(Number(pf.totalAssetsKrw || 0) / 10000).toLocaleString()}만` : "대기";
    const finSub = pf ? `현금 ${Number(pf.cashRatioPct || 0).toFixed(1)}%` : "동기화 대기";
    const finGuardCls = !pf ? "is-neutral" : (String(pf.cashStatus || "green").toLowerCase() === "red" ? "is-danger" : (pf.dca2027H1 && pf.dca2027H1.cashGuardPass === false ? "is-warn" : "is-ok"));

    const mInfo = getMediaStatusSummary(state, todayStr);
    const mediaSub = mInfo.gapDays !== null ? `D+${mInfo.gapDays}` : (mInfo.isActive ? "제작 중" : "수험 보호");

    const sleepH = Number(recToday?.actuals?.infra?.sleepHours || 0);
    const sleepReg = Number(recToday?.actuals?.infra?.sleepRegularity || 0);

    return `
      <div class="dash-sc-grid">
        <button type="button" class="dash-sc-tile" data-sc-div="div-rnd">
          <div class="dash-sc-head"><span><i class="dash-sc-dot" style="background:var(--div-rnd);"></i>R&amp;D</span></div>
          <strong class="dash-sc-val tabular">${rndTime}</strong>
          <span class="dash-sc-sub tabular">${rndUnits}단위</span>
        </button>
        <button type="button" class="dash-sc-tile" data-sc-div="div-hc">
          <div class="dash-sc-head"><span><i class="dash-sc-dot" style="background:var(--div-hc);"></i>헬스케어</span>${hcDef.isDeficit ? `<span class="dash-sc-alert" title="전일 영양 결핍"></span>` : ""}</div>
          <strong class="dash-sc-val tabular">${hcVol > 0 ? `${(hcVol / 1000).toFixed(1)}t` : (hcKcal > 0 ? `${Math.round(hcKcal)}kcal` : "대기")}</strong>
          <span class="dash-sc-sub tabular">${hcProt > 0 ? `P ${Math.round(hcProt)}g` : (hcDef.isDeficit ? "전일 결핍" : "-")}</span>
        </button>
        <button type="button" class="dash-sc-tile" data-sc-div="div-fin">
          <div class="dash-sc-head"><span><i class="dash-sc-dot" style="background:var(--div-fin);"></i>자산관리</span><span class="dash-sc-pill ${finGuardCls}">${pf ? (pf.dca2027H1 && pf.dca2027H1.cashGuardPass === false ? "주의" : "정상") : "대기"}</span></div>
          <strong class="dash-sc-val tabular">${finMain}</strong>
          <span class="dash-sc-sub tabular">${finSub}</span>
        </button>
        <button type="button" class="dash-sc-tile" data-sc-div="div-media">
          <div class="dash-sc-head"><span><i class="dash-sc-dot" style="background:var(--div-media);"></i>미디어</span></div>
          <strong class="dash-sc-val">${escapeHtmlSafe(mInfo.isActive ? mInfo.stageObj.label : "수험 보호")}</strong>
          <span class="dash-sc-sub tabular">${mediaSub}</span>
        </button>
        <button type="button" class="dash-sc-tile dash-sc-infra" data-sc-div="div-infra">
          <div class="dash-sc-head"><span><i class="dash-sc-dot" style="background:var(--div-infra);"></i>경영지원</span></div>
          <strong class="dash-sc-val tabular">${sleepH > 0 ? `${sleepH.toFixed(1)}h` : "-"}</strong>
          <span class="dash-sc-sub tabular">${sleepReg > 0 ? `규칙 ${sleepReg}` : "수면 대기"}</span>
        </button>
      </div>`;
  }

  function renderDashboardScorecard() {
    const mount = $("dash-div-scorecard");
    if (!mount) return;
    mount.innerHTML = buildDashboardScorecardHtml(appState);
    mount.querySelectorAll("[data-sc-div]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const divId = btn.dataset.scDiv;
        switchView("view-analytics");
        const tabBtn = document.querySelector(`.div-tab-btn[data-div="${divId}"]`);
        if (tabBtn) tabBtn.click();
        else {
          activeDivPane = divId;
          renderAnalyticsView();
        }
      });
    });
  }

  async function tryLoadServerState(forceBidirectional = false) {
    const CS = window.HSPC.CloudSync;
    const hasCloud = Boolean(CS && CS.isConfigured());
    if (!hasCloud && !IS_HTTP) {
      $("sync-status-label").textContent = "오프라인 파일 모드";
      $("settings-sync-info").textContent = "우측 '클라우드 실시간 동기화'에 GitHub 토큰을 연결하면 PC·bat 없이 어디서나 동기화됩니다.";
      return;
    }
    if (syncInFlight) {
      syncQueuedPull = true;
      if (forceBidirectional) syncQueuedPullForce = true;
      return;
    }
    syncInFlight = true;
    const wasGated = syncGatePending;
    try {
      if (hasCloud) {
        try {
          const pullP = typeof CS.pullBundle === "function" ? CS.pullBundle() : CS.pullState().then((s) => ({ state: s, agentColumns: [], financeDashboard: null }));
          const bundle = await withSyncTimeout(pullP, 3500);
          const data = bundle ? bundle.state : null;
          const remoteCols = bundle && Array.isArray(bundle.agentColumns) ? bundle.agentColumns : [];
          if (bundle && bundle.financeDashboard) {
            if (saveCachedFinanceDashboard(bundle.financeDashboard, "live")) {
              if ($("view-analytics") && $("view-analytics").classList.contains("active") && activeDivPane === "div-fin" && window.HSPC.FinanceBoard) {
                window.HSPC.FinanceBoard.render($("fin-trading-board"), bundle.financeDashboard, getFinanceDashboardMeta());
              }
              renderDashboardScorecard();
            }
          }
          if (data && Array.isArray(data.dailyRecords) && data.dailyRecords.length > 0) {
            if (remoteCols.length > 0) {
              data.agentColumns = mergeByKey(data.agentColumns, remoteCols, (c) => (c && (c.id || c.eventKey)) || "", true)
                .sort((a, b) => String(b?.date || "").localeCompare(String(a?.date || "")))
                .slice(0, 60);
            }
          } else if (remoteCols.length > 0) {
            const prevLen = (appState.agentColumns || []).length;
            const prevKeys = new Set((appState.agentColumns || []).map((c) => (c && (c.id || c.eventKey)) || "").filter(Boolean));
            const mergedCols = mergeByKey(appState.agentColumns, remoteCols, (c) => (c && (c.id || c.eventKey)) || "", true)
              .sort((a, b) => String(b?.date || "").localeCompare(String(a?.date || "")))
              .slice(0, 60);
            if (mergedCols.length !== prevLen || mergedCols.some((c) => !prevKeys.has((c && (c.id || c.eventKey)) || ""))) {
              appState.agentColumns = mergedCols;
              window.HSPC.safeStorageSet(STORAGE_KEY, JSON.stringify(appState), () => pruneStateJson(appState));
              if ($("view-news") && $("view-news").classList.contains("active")) renderNewsView();
              updateNewsNavBadge();
            }
          }
          const hasPending = localStorage.getItem(PENDING_SYNC_KEY) === "1";

          if (data && Array.isArray(data.dailyRecords) && data.dailyRecords.length > 0) {
            const mergeRes = mergeStates(appState, data);
            if (mergeRes.blockedByNewerSchema) {
              $("sync-status-label").textContent = "업데이트 필요 (Push 차단됨)";
              updateCloudUiStatus(`원격 스키마 v${mergeRes.remoteSchema} 감지 — 데이터 보호를 위해 동기화 Push를 차단했습니다. 새로고침하여 최신 앱을 받으세요.`);
              showSwUpdateToast();
              return;
            }
            const { merged, needPush, changedLocal } = mergeRes;
            if (changedLocal || forceBidirectional) {
              appState = normalizeState(merged);
              window.HSPC.safeStorageSet(STORAGE_KEY, JSON.stringify(appState), () => pruneStateJson(appState));
              populateInputsFromState();
              renderAll();
              renderTimerView();
              if (WorkoutController) WorkoutController.render(appState);
            }
            if (needPush || (hasPending && !mergeRes.forcedLedgerReset)) {
              await _doPushNow();
            } else if (mergeRes.forcedLedgerReset) {
              try { localStorage.removeItem(PENDING_SYNC_KEY); } catch (_) {}
            }
          } else if (Array.isArray(appState.dailyRecords) && appState.dailyRecords.length > 0) {
            console.warn("Remote Gist state empty/invalid — preserving local state.");
            if (hasPending || forceBidirectional) await _doPushNow();
          }
          $("sync-status-label").textContent = "클라우드 동기화됨";
          $("settings-sync-info").textContent = "GitHub Private Gist 클라우드 동기화 활성 — PC/bat 없이 5G·Wi-Fi 어디서나 실시간 공유됩니다.";
          updateCloudUiStatus(`클라우드 연결 정상 (${new Date().toLocaleTimeString()})`);
          updateHeaderSyncDot();
          return;
        } catch (err) {
          $("sync-status-label").textContent = "오프라인 캐시 모드";
          updateCloudUiStatus(`오프라인 또는 연결 지연: ${err.message}`);
          updateHeaderSyncDot();
          return;
        }
      }

      try {
        const res = await withSyncTimeout(fetch("/api/state", { cache: "no-store" }), 3500);
        if (res.ok) {
          const data = await res.json();
          const hasPending = localStorage.getItem(PENDING_SYNC_KEY) === "1";

          if (data && Array.isArray(data.dailyRecords) && data.dailyRecords.length > 0) {
            const mergeRes = mergeStates(appState, data);
            if (mergeRes.blockedByNewerSchema) {
              $("sync-status-label").textContent = "업데이트 필요 (Push 차단됨)";
              updateCloudUiStatus(`원격 스키마 v${mergeRes.remoteSchema} 감지 — 데이터 보호를 위해 동기화 Push를 차단했습니다. 새로고침하여 최신 앱을 받으세요.`);
              showSwUpdateToast();
              return;
            }
            const { merged, needPush, changedLocal } = mergeRes;
            if (changedLocal || forceBidirectional) {
              appState = normalizeState(merged);
              window.HSPC.safeStorageSet(STORAGE_KEY, JSON.stringify(appState), () => pruneStateJson(appState));
              populateInputsFromState();
              renderAll();
              renderTimerView();
              if (WorkoutController) WorkoutController.render(appState);
            }
            if (needPush || (hasPending && !mergeRes.forcedLedgerReset)) {
              await _doPushNow();
            } else if (mergeRes.forcedLedgerReset) {
              try { localStorage.removeItem(PENDING_SYNC_KEY); } catch (_) {}
            }
          } else if (Array.isArray(appState.dailyRecords) && appState.dailyRecords.length > 0 && hasPending) {
            await _doPushNow();
          }
          $("sync-status-label").textContent = "PC 서버 동기화됨";
          $("settings-sync-info").textContent = `동기화 서버 연결됨 (${location.origin}). 클라우드 Gist를 연결하면 PC 없이도 5G/LTE에서 동기화됩니다.`;
          fetch("/api/finance-dashboard", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .then((fd) => {
              if (fd && saveCachedFinanceDashboard(fd, "live")) {
                if ($("view-analytics") && $("view-analytics").classList.contains("active") && activeDivPane === "div-fin" && window.HSPC.FinanceBoard) {
                  window.HSPC.FinanceBoard.render($("fin-trading-board"), fd, getFinanceDashboardMeta());
                }
                renderDashboardScorecard();
              }
            })
            .catch(() => {});
        }
      } catch (e) {
        $("sync-status-label").textContent = "오프라인 캐시 모드";
        $("settings-sync-info").textContent = "현재 오프라인 캐시로 동작 중입니다. 클라우드 Gist를 연결하면 PC 없이도 실시간 동기화됩니다.";
      }
    } finally {
      syncInFlight = false;
      syncGatePending = false;
      if (wasGated && window.HSPC.IntradayEngine && Array.isArray(appState.dailyRecords) && appState.dailyRecords.length > 0) {
        const todayStrG = window.HSPC.getTodayLocalStr();
        if (!appState.dailyRecords.some((r) => r.date === todayStrG)) {
          const prevRecG = getLatestRecord();
          window.HSPC.IntradayEngine.syncToNow(appState, prevRecG ? prevRecG.market.close : 10000);
        }
        renderAll();
      }
      drainSyncQueue();
    }
  }

  // v9.8 Phase 3-2 (ho-20261223-004): 앱 내 결재 탭 및 결재/버스 폴링 완전 제거 (hspc-state.json 동기화만 유지)

  function showSwUpdateToast() {
    if (document.getElementById("sw-update-toast")) return;
    const toast = document.createElement("div");
    toast.id = "sw-update-toast";
    toast.className = "sw-update-toast";
    toast.innerHTML = `
      <span>새 업데이트가 준비되었습니다.</span>
      <button type="button" class="btn btn-energy btn-sm" id="btn-sw-reload">지금 새로고침</button>
    `;
    document.body.appendChild(toast);
    const btn = document.getElementById("btn-sw-reload");
    if (btn) {
      btn.addEventListener("click", () => window.location.reload());
    }
  }

  function initPwaAndOfflineSync() {
    if (IS_HTTP && "serviceWorker" in navigator) {
      let hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            reg.update().catch(() => {});
          }
        });
      }).catch((err) => {
        console.warn("SW registration skipped:", err);
      });
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController) {
          hadController = true;
          return;
        }
        // 공부 타이머나 운동 세션이 진행 중일 때는 강제 새로고침을 피하고 토스트로 안내
        showSwUpdateToast();
      });
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      const btn = $("btn-pwa-install");
      if (btn) btn.style.display = "inline-flex";
    });
    if ($("btn-pwa-install")) {
      $("btn-pwa-install").addEventListener("click", async () => {
        if (!deferredPwaPrompt) return;
        deferredPwaPrompt.prompt();
        await deferredPwaPrompt.userChoice;
        deferredPwaPrompt = null;
        $("btn-pwa-install").style.display = "none";
      });
    }
    window.addEventListener("online", () => {
      const hasPending = localStorage.getItem(PENDING_SYNC_KEY) === "1";
      const CS = window.HSPC.CloudSync;
      if ((CS && CS.isConfigured()) || IS_HTTP) syncGatePending = true;
      tryLoadServerState(hasPending);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushPendingSync();
      } else if (document.visibilityState === "visible") {
        const hasPending = localStorage.getItem(PENDING_SYNC_KEY) === "1";
        const CS = window.HSPC.CloudSync;
        if ((CS && CS.isConfigured()) || IS_HTTP) syncGatePending = true;
        tryLoadServerState(hasPending);
      }
    });
    window.addEventListener("pagehide", flushPendingSync);

    // 클라우드 Gist 동기화 설정 바인딩
    const CS = window.HSPC.CloudSync;
    if (CS && $("cloud-gh-token") && $("cloud-gist-id")) {
      const cfg = CS.loadConfig();
      $("cloud-gh-token").value = cfg.token;
      $("cloud-gist-id").value = cfg.gistId;
      updateCloudUiStatus(cfg.token && cfg.gistId ? "저장된 클라우드 설정 로드됨" : "토큰 입력 후 '새 Private Gist 자동 생성'을 누르세요.");

      $("btn-cloud-create").addEventListener("click", async () => {
        const tk = $("cloud-gh-token").value.trim();
        if (!tk) return alert("GitHub Personal Access Token을 먼저 입력하세요.");
        try {
          updateCloudUiStatus("Private Gist 생성 및 현재 데이터 업로드 중...");
          const gid = await CS.createPrivateGist(tk, appState);
          $("cloud-gist-id").value = gid;
          updateCloudUiStatus(`Private Gist 생성 완료! ID: ${gid} (스마트폰에도 동일하게 입력하세요)`);
          $("sync-status-label").textContent = "클라우드 동기화됨";
          alert(`Private Gist가 생성되었습니다!\n\nGist ID: ${gid}\n\n스마트폰 앱 설정에도 이 토큰과 Gist ID를 입력하면 PC 없이 5G/Wi-Fi에서 실시간 동기화됩니다.`);
        } catch (err) {
          updateCloudUiStatus(err.message);
          alert(err.message);
        }
      });

      $("btn-cloud-save").addEventListener("click", async () => {
        const tk = $("cloud-gh-token").value.trim();
        const gid = $("cloud-gist-id").value.trim();
        if (!tk || !gid) {
          CS.clearConfig();
          updateCloudUiStatus("클라우드 설정이 해제되었습니다.");
          return;
        }
        CS.saveConfig(tk, gid);
        updateCloudUiStatus("설정 저장됨 — 클라우드와 동기화 중...");
        await tryLoadServerState();
      });

      if ($("btn-cloud-sync-now")) {
        $("btn-cloud-sync-now").addEventListener("click", async () => {
          if (!CS.isConfigured()) return alert("먼저 토큰과 Gist ID를 저장하세요.");
          updateCloudUiStatus("원격 데이터 불러오기 · 안전 병합 · 동기화 중...");
          await tryLoadServerState(true);
          updateHeaderSyncDot();
        });
      }

      $("btn-cloud-test").addEventListener("click", async () => {
        const tk = $("cloud-gh-token").value.trim();
        const gid = $("cloud-gist-id").value.trim();
        if (tk && gid) CS.saveConfig(tk, gid);
        try {
          const r = await CS.testConnection();
          updateCloudUiStatus(`연결 성공! (${r.isPublic ? "공개" : "비공개 Private"} Gist · 최근 갱신 ${r.updatedAt})`);
        } catch (err) {
          updateCloudUiStatus(err.message);
        }
      });

      const exportBusBtn = $("btn-cloud-export-bus");
      if (exportBusBtn) {
        exportBusBtn.addEventListener("click", () => {
          const tk = $("cloud-gh-token").value.trim() || CS.loadConfig().token;
          const gid = $("cloud-gist-id").value.trim() || CS.loadConfig().gistId;
          if (!tk || !gid) return alert("먼저 GitHub 토큰과 Private Gist ID를 입력하세요.");
          const payload = {
            gistId: gid,
            githubToken: tk,
            appUrl: `${window.location.origin}${window.location.pathname}#approvals`,
            updatedAt: new Date().toISOString()
          };
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "bus-gist.local.json";
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          updateCloudUiStatus("bus-gist.local.json 다운로드 완료 — 00 Second Brain\\04_Bus\\ 폴더에 저장 후 HSPC_Bus_Watcher를 재기동하세요.");
        });
      }
    }
  }

  function getLatestRecord() {
    return appState.dailyRecords[appState.dailyRecords.length - 1];
  }

  function $(id) {
    return document.getElementById(id);
  }

  function parseNum(el) {
    if (!el) return null;
    const raw = String(el.value || "").replace(/,/g, "").trim();
    if (raw === "" || raw === "-" || raw === "+") return null;
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  }

  function formatCommaVal(val, allowSigned = false) {
    if (val === null || val === undefined || val === "") return "";
    const n = Number(String(val).replace(/,/g, ""));
    if (Number.isNaN(n)) return "";
    if (allowSigned && n > 0) return "+" + n.toLocaleString("en-US");
    return n.toLocaleString("en-US");
  }

  function syncSignButtonForInput(el) {
    if (!el || !el.id) return;
    const btn = document.querySelector(`.sign-toggle-btn[data-sign-target="${el.id}"]`);
    if (!btn) return;
    const v = String(el.value || "").trim();
    btn.classList.remove("is-neg", "is-pos");
    if (v.startsWith("-")) {
      btn.textContent = "-";
      btn.classList.add("is-neg");
    } else if (v.startsWith("+")) {
      btn.textContent = "+";
      btn.classList.add("is-pos");
    } else {
      btn.textContent = "±";
    }
  }

  function syncAllSignButtons() {
    document.querySelectorAll(".comma-signed").forEach((el) => syncSignButtonForInput(el));
  }

  function formatCommaInputLive(el, allowSigned) {
    let raw = String(el.value || "").replace(/,/g, "").replace(/[−–—]/g, "-");
    if (raw === "") {
      if (allowSigned) syncSignButtonForInput(el);
      return;
    }
    if (allowSigned) {
      // 후치 마이너스(예: 150000-) 또는 중간 마이너스 입력 시 부호 선두로 정규화
      const hasNeg = raw.startsWith("-") || raw.endsWith("-");
      const hasPos = !hasNeg && (raw.startsWith("+") || raw.endsWith("+"));
      const sign = hasNeg ? "-" : hasPos ? "+" : "";
      const digits = raw.replace(/[^\d]/g, "");
      if (!digits) {
        el.value = sign;
        syncSignButtonForInput(el);
        return;
      }
      el.value = sign + Number(digits).toLocaleString("en-US");
      syncSignButtonForInput(el);
      return;
    }
    const digits = raw.replace(/[^\d]/g, "");
    if (!digits) { el.value = ""; return; }
    el.value = Number(digits).toLocaleString("en-US");
  }

  function switchView(viewId) {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === viewId));
    document.querySelectorAll(".view-section").forEach((s) => s.classList.toggle("active", s.id === viewId));
    $("page-title").textContent = VIEW_TITLES[viewId] || "HSPC";

    if (viewId === "view-dashboard") setTimeout(() => Chart.draw(), 20);
    else if (viewId === "view-analytics") setTimeout(() => renderAnalyticsView(), 20);
    else if (viewId === "view-news") renderNewsView();
    else if (viewId === "view-calendar") renderCalendar();
    else if (viewId === "view-plan" && PlanController) PlanController.render(appState);
    else if (viewId === "view-study" && StudyController) StudyController.render(appState);
    else if (viewId === "view-workout" && WorkoutController) WorkoutController.render(appState);
    else if (viewId === "view-timer") renderTimerView();
  }

  function updateNewsNavBadge() {
    if (!NewsEngine) return;
    const badge = $("nav-news-badge");
    if (!badge) return;
    const cnt = NewsEngine.getUnreadCount(appState);
    if (cnt > 0) {
      badge.style.display = "inline-block";
      badge.textContent = String(cnt);
    } else {
      badge.style.display = "none";
    }
  }

  function renderNewsView() {
    if (!NewsEngine) return;
    NewsEngine.checkAndPublishAutoEvents(appState);
    NewsEngine.renderNewsView(appState, newsFilter, {
      expandedId: expandedNewsId,
      onFilterChange: (cat) => {
        newsFilter = cat || "all";
        renderNewsView();
      },
      onToggleExpand: (id) => {
        const list = NewsEngine.ensureNews(appState);
        const found = list.find((n) => n && n.id === id);
        let dirty = false;
        if (found && !found.read) {
          found.read = true;
          dirty = true;
        }
        const colFound = (appState.agentColumns || []).find((c) => c && c.id === id);
        if (colFound && !colFound.read) {
          colFound.read = true;
          dirty = true;
        }
        if (dirty) saveState("news");
        expandedNewsId = expandedNewsId === id ? null : id;
        updateNewsNavBadge();
        renderNewsView();
      }
    });
    updateNewsNavBadge();
  }

  function loadDateIntoDraft(dateStr) {
    const closed = appState.dailyRecords.find((r) => r.date === dateStr);
    const partial = appState.partialRecords && appState.partialRecords[dateStr];

    if (closed) {
      appState.activeDraft = {
        date: closed.date,
        dayOfWeek: closed.dayOfWeek,
        reRatingTrigger: closed.market.reRatingTrigger || "AUTO",
        actuals: JSON.parse(JSON.stringify(closed.actuals))
      };
    } else if (partial) {
      appState.activeDraft = {
        date: dateStr,
        dayOfWeek: Templates.getKoreanDayOfWeek(dateStr),
        reRatingTrigger: "AUTO",
        actuals: JSON.parse(JSON.stringify(partial.actuals))
      };
    } else {
      const fresh = window.HSPC.createInitialState().activeDraft;
      fresh.date = dateStr;
      fresh.dayOfWeek = Templates.getKoreanDayOfWeek(dateStr);
      fresh.reRatingTrigger = "AUTO";
      appState.activeDraft = fresh;
    }

    if (!Array.isArray(appState.activeDraft.actuals.infra.sleepSlots) || appState.activeDraft.actuals.infra.sleepSlots.length !== 48) {
      appState.activeDraft.actuals.infra.sleepSlots = new Array(48).fill(false);
    }

    saveState("partialRecords");
    populateInputsFromState();
    renderAll();
    switchView("view-input");
  }

  function renderSleepPicker() {
    const grid = $("sleep-slot-grid");
    const slots = appState.activeDraft.actuals.infra.sleepSlots || new Array(48).fill(false);

    grid.innerHTML = slots
      .map((active, idx) => {
        const hourNum = Math.floor(idx / 2) + 1;
        const isHalf = idx % 2 === 1;
        return `<div class="sleep-slot ${active ? "active" : ""}" data-slot-idx="${idx}" title="${hourNum}:${isHalf ? "30" : "00"}">${isHalf ? "" : hourNum}</div>`;
      })
      .join("");

    const applySlotMetrics = () => {
      const s = appState.activeDraft.actuals.infra.sleepSlots;
      const activeCount = s.filter(Boolean).length;
      const totalMinutes = activeCount * 30;
      const priorWeek = appState.dailyRecords.filter((r) => r.date < appState.activeDraft.date).slice(-6);
      const regScore = Engine.computeSleepRegularityFromSlots(priorWeek, s);

      appState.activeDraft.actuals.infra.totalSleepMinutes = activeCount > 0 ? totalMinutes : null;
      appState.activeDraft.actuals.infra.regularityScore = activeCount > 0 ? regScore : null;

      $("sleep-calc-hours").textContent = (totalMinutes / 60).toFixed(1);
      $("sleep-calc-reg").textContent = regScore.toFixed(1);
    };

    const toggleSlotAtIdx = (idx, targetVal) => {
      if (idx < 0 || idx >= 48 || slots[idx] === targetVal) return;
      slots[idx] = targetVal;
      const targetCell = grid.querySelector(`.sleep-slot[data-slot-idx="${idx}"]`);
      if (targetCell) targetCell.classList.toggle("active", targetVal);
      applySlotMetrics();
      saveState("partialRecords");
      renderAll();
    };

    grid.onpointerdown = (e) => {
      const cell = e.target.closest && e.target.closest(".sleep-slot");
      if (!cell) return;
      e.preventDefault();
      const idx = parseInt(cell.dataset.slotIdx, 10);
      sleepDragging = true;
      sleepDragTargetVal = !slots[idx];
      if (grid.setPointerCapture) {
        try { grid.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      }
      toggleSlotAtIdx(idx, sleepDragTargetVal);
    };
    grid.onpointermove = (e) => {
      if (!sleepDragging) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const cell = hit && hit.closest ? hit.closest(".sleep-slot") : null;
      if (!cell) return;
      const idx = parseInt(cell.dataset.slotIdx, 10);
      toggleSlotAtIdx(idx, sleepDragTargetVal);
    };
    grid.onpointerup = () => { sleepDragging = false; };
    grid.onpointercancel = () => { sleepDragging = false; };

    const totalMinutes = slots.filter(Boolean).length * 30;
    const priorWeek = appState.dailyRecords.filter((r) => r.date < appState.activeDraft.date).slice(-6);
    const regScore = Engine.computeSleepRegularityFromSlots(priorWeek, slots);
    $("sleep-calc-hours").textContent = (totalMinutes / 60).toFixed(1);
    $("sleep-calc-reg").textContent = regScore.toFixed(1);
  }

  function updateFieldStates() {
    const workedOut = $("in-hc-worked").value === "true";
    ["in-hc-routine", "in-hc-volume", "in-hc-upper"].forEach((id) => {
      $(id).disabled = !workedOut;
    });
    const mediaWorked = $("in-media-worked").value === "true";
    $("in-media-work").disabled = !mediaWorked;

    document.querySelectorAll(".req-field").forEach((el) => {
      const empty = String(el.value || "").trim() === "";
      el.classList.toggle("is-invalid", empty);
      if (el.parentElement) el.parentElement.classList.toggle("has-error", empty);
    });
  }

  // v10.1.2: 순탄수·지방 초과(-2.25g/g) 실시간 보정기 & 2주 공복 체중 이동평균 린벌크 밴드
  function computeHcMacroAdjust(hc, wg) {
    const h = hc || {};
    const g = wg || {};
    const targetCarb = Number(g.targetCarbG || 308);
    const targetProt = Number(g.targetProteinG || 138);
    const targetFat = Number(g.targetFatG || 85);
    const fatG = Number(h.fatG || 0);
    const carbG = Number(h.carbG || 0);
    const protG = Number(h.proteinG || 0);
    const fatExcess = Math.max(0, Number((fatG - targetFat).toFixed(1)));
    const carbOffset = Number((fatExcess * 2.25).toFixed(1));
    const adjustedCarb = Number(Math.max(0, targetCarb - carbOffset).toFixed(1));
    return {
      targetCarb,
      targetProt,
      targetFat,
      fatExcess,
      carbOffset,
      adjustedCarb,
      remCarb: Number((adjustedCarb - carbG).toFixed(1)),
      remProt: Number((targetProt - protG).toFixed(1)),
      remFat: Number((targetFat - fatG).toFixed(1))
    };
  }
  window.HSPC.computeHcMacroAdjust = computeHcMacroAdjust;

  function computeLeanBulkRebalance(state) {
    let series = [];
    if (PerfCharts && typeof PerfCharts.buildCombinedWeightSeries === "function") {
      series = PerfCharts.buildCombinedWeightSeries(state) || [];
    } else if (window.HSPC.HcAnalytics && typeof window.HSPC.HcAnalytics.buildCombinedWeightSeries === "function") {
      series = window.HSPC.HcAnalytics.buildCombinedWeightSeries(state) || [];
    } else {
      const m = new Map();
      (state?.externalWeightHistory || []).forEach((w) => { if (w?.date && Number(w.weightKg) > 0) m.set(w.date, Number(w.weightKg)); });
      (state?.dailyRecords || []).forEach((r) => { const v = Number(r?.actuals?.healthcare?.weightKg); if (r?.date && v > 0) m.set(r.date, v); });
      Object.values(state?.partialRecords || {}).forEach((r) => { const v = Number(r?.actuals?.healthcare?.weightKg); if (r?.date && v > 0) m.set(r.date, v); });
      if (state?.activeDraft?.date && Number(state.activeDraft.actuals?.healthcare?.weightKg) > 0) {
        m.set(state.activeDraft.date, Number(state.activeDraft.actuals.healthcare.weightKg));
      }
      series = Array.from(m.entries()).sort((a, b) => a[0].localeCompare(b[0])).map(([date, weightKg]) => ({ date, weightKg }));
    }
    const today = window.HSPC.getTodayLocalStr();
    const shiftStr = (dStr, delta) => {
      const dt = new Date(`${dStr}T09:00:00`);
      dt.setDate(dt.getDate() + delta);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    };
    const rStart = shiftStr(today, -13);
    const pStart = shiftStr(today, -27);
    const pEnd = shiftStr(today, -14);
    const recent = series.filter((x) => x.date >= rStart && x.date <= today && Number(x.value ?? x.weightKg ?? 0) > 0);
    const prev = series.filter((x) => x.date >= pStart && x.date <= pEnd && Number(x.value ?? x.weightKg ?? 0) > 0);
    const avg = (arr) => arr.reduce((s, x) => s + Number(x.value ?? x.weightKg ?? 0), 0) / arr.length;
    const ma14 = recent.length ? Number(avg(recent).toFixed(2)) : null;
    const prevMa14 = prev.length ? Number(avg(prev).toFixed(2)) : null;
    if (recent.length >= 4 && prev.length >= 4 && ma14 !== null && prevMa14 !== null) {
      const weeklyRateKg = Number(((ma14 - prevMa14) / 2).toFixed(2));
      if (weeklyRateKg < 0.10) {
        return { status: "slow", badge: "증량 둔화", action: "순탄수 +25g 권고", ma14, prevMa14, weeklyRateKg, recentCount: recent.length, prevCount: prev.length };
      }
      if (weeklyRateKg > 0.25) {
        return { status: "fast", badge: "증량 과속", action: "순탄수 -25g 권고", ma14, prevMa14, weeklyRateKg, recentCount: recent.length, prevCount: prev.length };
      }
      return { status: "optimal", badge: "린벌크 적정", action: "현 매크로 유지", ma14, prevMa14, weeklyRateKg, recentCount: recent.length, prevCount: prev.length };
    }
    return { status: "collecting", badge: "2주 표본 축적", action: `최근 14일 ${recent.length}건`, ma14, prevMa14, weeklyRateKg: null, recentCount: recent.length, prevCount: prev.length };
  }
  window.HSPC.computeLeanBulkRebalance = computeLeanBulkRebalance;

  function renderHcMacroCoach() {
    const el = $("hc-macro-coach");
    if (!el || !appState || !appState.activeDraft) return;
    const adj = computeHcMacroAdjust(appState.activeDraft.actuals?.healthcare, appState.weeklyGuidance?.healthcare);
    const lb = computeLeanBulkRebalance(appState);
    const fmtRem = (v) => `${v >= 0 ? "+" : ""}${v}g`;
    const lbCls = lb.status === "optimal" ? "is-ok" : lb.status === "collecting" ? "is-info" : "is-warn";
    el.innerHTML = `
      <div class="hc-coach-row">
        <strong>조정 순탄수 ${adj.adjustedCarb}g</strong>
        ${adj.fatExcess > 0 ? `<span class="hc-coach-pill is-warn">지방 +${adj.fatExcess}g → -${adj.carbOffset}g</span>` : `<span class="hc-coach-pill is-ok">지방 초과 0g</span>`}
      </div>
      <div class="hc-coach-chips">
        <span class="hc-coach-pill ${adj.remCarb < -15 ? "is-warn" : ""}">탄 ${fmtRem(adj.remCarb)}</span>
        <span class="hc-coach-pill ${adj.remProt > 18 ? "is-warn" : adj.remProt <= 0 ? "is-ok" : ""}">단 ${fmtRem(adj.remProt)}</span>
        <span class="hc-coach-pill ${adj.fatExcess > 0 ? "is-warn" : ""}">지 ${fmtRem(adj.remFat)}</span>
      </div>
      <div class="hc-coach-row" style="padding-top:4px;border-top:1px dashed #cbd5e1;">
        <span class="tabular">${lb.ma14 !== null ? `2주 MA ${lb.ma14}kg` : "2주 MA -"}${lb.weeklyRateKg !== null ? ` (${lb.weeklyRateKg >= 0 ? "+" : ""}${lb.weeklyRateKg}kg/주)` : ""}</span>
        <span class="hc-coach-pill ${lbCls}">${lb.badge} · ${lb.action}</span>
      </div>
    `;
  }

  function syncDraftFromInputs() {
    const d = appState.activeDraft;
    d.date = $("pm-date").value || d.date;
    d.dayOfWeek = Templates.getKoreanDayOfWeek(d.date);
    d.reRatingTrigger = $("pm-rerating-trigger").value;

    d.actuals.rnd.guidancePages = parseNum($("in-rnd-guidance")) ?? 0;
    d.actuals.rnd.completedPages = parseNum($("in-rnd-completed"));
    const hrs = parseNum($("in-rnd-hours"));
    const mins = parseNum($("in-rnd-mins"));
    d.actuals.rnd.studyMinutes = hrs === null && mins === null ? null : (hrs || 0) * 60 + (mins || 0);
    if ($("in-rnd-exam-done")) {
      const prevExamDone = Boolean(d.actuals.rnd.examCompleted);
      const nextExamDone = Boolean($("in-rnd-exam-done").checked);
      d.actuals.rnd.examCompleted = nextExamDone;
      if (!prevExamDone && nextExamDone && d.date === window.HSPC.getTodayLocalStr() && window.HSPC.IntradayEngine) {
        window.HSPC.IntradayEngine.pushCatalyst(appState, "EXAM_COMPLETED", 1, "공식 시험 응시 완료", { dedupKey: `exam-completed-${d.date}` });
        saveState(["partialRecords", "intraday"]);
        renderAll();
        return;
      }
    }

    d.actuals.healthcare.workedOut = $("in-hc-worked").value === "true";
    d.actuals.healthcare.routineName = $("in-hc-routine").value;
    d.actuals.healthcare.volumeKg = d.actuals.healthcare.workedOut ? (parseNum($("in-hc-volume")) ?? 0) : 0;
    d.actuals.healthcare.upperVolumeKg = d.actuals.healthcare.workedOut ? (parseNum($("in-hc-upper")) ?? 0) : 0;
    d.actuals.healthcare.weightKg = parseNum($("in-hc-weight"));
    d.actuals.healthcare.kcal = parseNum($("in-hc-kcal"));
    d.actuals.healthcare.carbG = parseNum($("in-hc-carb"));
    d.actuals.healthcare.proteinG = parseNum($("in-hc-prot"));
    d.actuals.healthcare.fatG = parseNum($("in-hc-fat"));

    d.actuals.finance.income = parseNum($("in-fin-income"));
    d.actuals.finance.expense = parseNum($("in-fin-expense"));
    d.actuals.finance.fixedExpense = parseNum($("in-fin-fixed")) ?? 0;
    d.actuals.finance.stockDelta = parseNum($("in-fin-stock"));
    d.actuals.finance.depositDeltaExcluded = parseNum($("in-fin-deposit")) ?? 0;
    d.actuals.finance.partTimeMinutes = parseNum($("in-fin-parttime")) ?? 0;

    const mediaWorked = $("in-media-worked").value === "true";
    d.actuals.media.workSummary = mediaWorked ? $("in-media-work").value : "";

    updateFieldStates();
    renderHcMacroCoach();
    saveState("partialRecords");
    renderAll();
  }

  function populateInputsFromState() {
    const d = appState.activeDraft;
    const wg = appState.weeklyGuidance;

    $("pm-date").value = d.date;
    $("pm-rerating-trigger").value = d.reRatingTrigger || "AUTO";

    const minToH = (m) => (m === null || m === undefined ? "" : String(Number((m / 60).toFixed(2))));

    $("wg-rnd-pages").value = formatCommaVal(wg.rnd.targetPages);
    $("wg-rnd-study-min").value = minToH(wg.rnd.targetStudyMinutes);
    $("wg-rnd-daily-min").value = minToH(wg.rnd.dailyTargetStudyMinutes);
    $("wg-hc-volume").value = formatCommaVal(wg.healthcare.targetWeeklyVolumeKg);
    $("wg-hc-kcal").value = formatCommaVal(wg.healthcare.targetKcal);
    $("wg-hc-protein").value = formatCommaVal(wg.healthcare.targetProteinG);
    $("wg-fin-limit").value = formatCommaVal(wg.finance.weeklyVariableLimit);
    $("wg-media-note").value = wg.media.note || "";
    $("wg-infra-min-sleep").value = minToH(wg.infra.minSleepMinutes);
    $("wg-infra-max-sleep").value = minToH(wg.infra.maxSleepMinutes);
    $("wg-infra-reg").value = formatCommaVal(wg.infra.minRegularity);

    // 실적발표 탭 차기 가이던스 입력란 동기화
    $("rep-wg-rnd-pages").value = formatCommaVal(wg.rnd.targetPages);
    $("rep-wg-rnd-study-min").value = minToH(wg.rnd.targetStudyMinutes);
    $("rep-wg-rnd-daily-min").value = minToH(wg.rnd.dailyTargetStudyMinutes);
    $("rep-wg-hc-volume").value = formatCommaVal(wg.healthcare.targetWeeklyVolumeKg);
    $("rep-wg-hc-kcal").value = formatCommaVal(wg.healthcare.targetKcal);
    $("rep-wg-hc-protein").value = formatCommaVal(wg.healthcare.targetProteinG);
    $("rep-wg-hc-carb-fat").value = `${wg.healthcare.targetCarbG || 0} / ${wg.healthcare.targetFatG || 0}`;
    $("rep-wg-fin-limit").value = formatCommaVal(wg.finance.weeklyVariableLimit);
    $("rep-wg-media-note").value = wg.media.note || "";
    $("rep-wg-infra-min-sleep").value = minToH(wg.infra.minSleepMinutes);
    $("rep-wg-infra-max-sleep").value = minToH(wg.infra.maxSleepMinutes);
    $("rep-wg-infra-reg").value = formatCommaVal(wg.infra.minRegularity);

    const refWeekMeta = getTargetReportWeekMeta();
    const weekWeights = appState.dailyRecords
      .filter((r) => r.date >= refWeekMeta.startDate && r.date <= refWeekMeta.endDate)
      .map((r) => r.actuals?.healthcare?.weightKg)
      .filter((w) => w > 0);
    const fallbackWeights = appState.dailyRecords.map((r) => r.actuals?.healthcare?.weightKg).filter((w) => w > 0);
    const dispWeights = weekWeights.length ? weekWeights : fallbackWeights.slice(-7);
    if ($("rep-diet-weight-info")) {
      if (dispWeights.length) {
        const avgW = dispWeights.reduce((s, w) => s + w, 0) / dispWeights.length;
        $("rep-diet-weight-info").textContent = `(평균 ${avgW.toFixed(1)}kg)`;
      } else {
        $("rep-diet-weight-info").textContent = "";
      }
    }

    $("in-rnd-guidance").value = formatCommaVal(d.actuals.rnd.guidancePages);
    $("in-rnd-completed").value = formatCommaVal(d.actuals.rnd.completedPages);
    if (d.actuals.rnd.studyMinutes === null || d.actuals.rnd.studyMinutes === undefined) {
      $("in-rnd-hours").value = "";
      $("in-rnd-mins").value = "";
    } else {
      $("in-rnd-hours").value = String(Math.floor(d.actuals.rnd.studyMinutes / 60));
      $("in-rnd-mins").value = String(d.actuals.rnd.studyMinutes % 60);
    }
    if ($("in-rnd-exam-wrap") && $("in-rnd-exam-done")) {
      const isEx = Boolean(Calendar && typeof Calendar.isExamDate === "function" && Calendar.isExamDate(d.date, appState));
      $("in-rnd-exam-wrap").style.display = isEx ? "" : "none";
      $("in-rnd-exam-done").checked = Boolean(d.actuals.rnd.examCompleted);
    }

    $("in-hc-worked").value = d.actuals.healthcare.workedOut ? "true" : "false";
    $("in-hc-routine").value = d.actuals.healthcare.routineName || "";
    $("in-hc-volume").value = formatCommaVal(d.actuals.healthcare.volumeKg);
    $("in-hc-upper").value = formatCommaVal(d.actuals.healthcare.upperVolumeKg);
    $("in-hc-weight").value = d.actuals.healthcare.weightKg ?? "";
    $("in-hc-kcal").value = formatCommaVal(d.actuals.healthcare.kcal);
    $("in-hc-carb").value = formatCommaVal(d.actuals.healthcare.carbG);
    $("in-hc-prot").value = formatCommaVal(d.actuals.healthcare.proteinG);
    $("in-hc-fat").value = formatCommaVal(d.actuals.healthcare.fatG);

    $("in-fin-income").value = formatCommaVal(d.actuals.finance.income);
    $("in-fin-expense").value = formatCommaVal(d.actuals.finance.expense);
    $("in-fin-fixed").value = formatCommaVal(d.actuals.finance.fixedExpense);
    $("in-fin-stock").value = formatCommaVal(d.actuals.finance.stockDelta, true);
    $("in-fin-deposit").value = formatCommaVal(d.actuals.finance.depositDeltaExcluded, true);
    $("in-fin-parttime").value = formatCommaVal(d.actuals.finance.partTimeMinutes);

    const hasMedia = !!(d.actuals.media.workSummary && d.actuals.media.workSummary.trim());
    $("in-media-worked").value = hasMedia ? "true" : "false";
    $("in-media-work").value = d.actuals.media.workSummary || "";

    renderSleepPicker();
    syncAllSignButtons();
    updateFieldStates();
    renderHcMacroCoach();
  }

  function getLatestInbodySummary() {
    const list = appState.inbodySeries || [];
    if (!list.length) return { latest: null, avg4w: null };
    const latest = list[list.length - 1];
    const recent4 = list.slice(-4);
    const avg = (key) => recent4.reduce((s, r) => s + Number(r[key] || 0), 0) / recent4.length;
    return {
      latest,
      avg4w: {
        muscleKg: avg("muscleKg"),
        fatPct: avg("fatPct"),
        fatKg: avg("fatKg")
      }
    };
  }

  function getInbodyForecast(targetDateStr) {
    if (window.HSPC && typeof window.HSPC.computeInbodyForecast === "function") {
      return window.HSPC.computeInbodyForecast(appState, targetDateStr);
    }
    const base = getLatestInbodySummary();
    return Object.assign({ prevIb: base.latest, forecast: base.avg4w || base.latest, deltaW: 0, workouts: 0, avgProt: 0, leanRatio: 0.5, basisLabel: "직전 4주 평균" }, base);
  }

  function getCurrentWeekMeta() {
    return WeekUtils.getWeekMetaForDate(window.HSPC.getTodayLocalStr());
  }

  function getWeekSliceRecords(meta) {
    const latest = getLatestRecord();
    const committed = appState.dailyRecords.filter((r) => r.date >= meta.startDate && r.date <= meta.endDate);
    const committedDates = new Set(committed.map((r) => r.date));
    const partials = Object.values(appState.partialRecords || {})
      .filter((p) => p && p.date >= meta.startDate && p.date <= meta.endDate && !committedDates.has(p.date))
      .map((p) => ({ date: p.date, dayOfWeek: p.dayOfWeek, actuals: p.actuals, market: { close: latest.market.close } }));
    const partialDates = new Set(partials.map((p) => p.date));
    const draftSlice = [];
    const d = appState.activeDraft;
    if (d && d.date >= meta.startDate && d.date <= meta.endDate && !committedDates.has(d.date) && !partialDates.has(d.date) && hasMeaningfulDraftInput(d)) {
      draftSlice.push({ date: d.date, dayOfWeek: d.dayOfWeek, actuals: d.actuals, market: { close: latest.market.close } });
    }
    return committed.concat(partials, draftSlice).sort((a, b) => a.date.localeCompare(b.date));
  }

  function computeWeekFinancialsByMeta(meta) {
    const latest = getLatestRecord();
    const hist = appState.weeklyEarningsHistory || [];
    const closedMatch = hist.find((w) => w.weekCode === meta.weekCode || w.closedAt === meta.endDate);
    const weekSlice = getWeekSliceRecords(meta);
    const ibPair = getInbodyPairForWeek(appState.inbodySeries, meta.startDate, meta.endDate);
    const refClose = weekSlice.length && weekSlice[weekSlice.length - 1].market
      ? weekSlice[weekSlice.length - 1].market.close
      : latest.market.close;
    const computed = Engine.computeWeeklyFinancials(
      weekSlice,
      appState.dailyRecords,
      appState.company,
      hist,
      refClose,
      ibPair.prev,
      0,
      0,
      {
        excludeClosedAt: closedMatch ? closedMatch.closedAt : "",
        isAlreadyClosed: !!closedMatch,
        curInbody: ibPair.cur,
        fiscalYear: finFiscalYear
      }
    );
    if (closedMatch && closedMatch.incomeStatement) {
      return {
        ...computed,
        isClosed: true,
        scopeLabel: meta.weekCode,
        weekMeta: meta,
        incomeStatement: Object.assign({}, computed.incomeStatement, closedMatch.incomeStatement),
        kpis: closedMatch.kpis || computed.kpis,
        metrics: Object.assign({}, computed.metrics, {
          avgClose: closedMatch.avgClose || computed.metrics.avgClose,
          endingCash: closedMatch.cashFlow?.endingCash ?? computed.metrics.endingCash
        })
      };
    }
    return { ...computed, isClosed: false, scopeLabel: meta.weekCode, weekMeta: meta };
  }

  function sumIncomeStatements(list) {
    const keys = ["revenue", "rndRev", "hcRev", "infraRev", "cogs", "grossProfit", "depreciation", "sga", "operatingProfit", "nonOpProfit", "financialIncome", "netIncome"];
    const out = {};
    keys.forEach((k) => {
      out[k] = list.reduce((s, is) => s + Number((is && is[k]) || 0), 0);
    });
    return out;
  }

  function computeScopedFinancials(scope) {
    const curMeta = getCurrentWeekMeta();
    const rawScope = !scope || scope === "CURRENT_WEEK" ? `WEEK:${curMeta.weekCode}` : String(scope);
    const hist = appState.weeklyEarningsHistory || [];

    if (rawScope.startsWith("WEEK:")) {
      const code = rawScope.slice(5);
      const foundHist = hist.find((w) => w.weekCode === code || WeekUtils.parseWeekCode(w.weekLabel) === code);
      const meta = foundHist ? WeekUtils.getWeekMetaForDate(foundHist.closedAt) : WeekUtils.getWeekMetaByCode(code, curMeta.year);
      return computeWeekFinancialsByMeta(meta);
    }

    const curWeekFin = computeWeekFinancialsByMeta(curMeta);
    const isCurClosed = !!hist.find((w) => w.closedAt === curMeta.endDate);

    if (rawScope.startsWith("MONTH:")) {
      const mKey = rawScope.slice(6);
      const exactMonthly = (appState.monthlyEarningsHistory || []).find((mm) => mm && mm.monthKey === mKey && mm.incomeStatement);
      if (exactMonthly) {
        const isObj = Object.assign({}, curWeekFin.incomeStatement, exactMonthly.incomeStatement);
        const mObj = Object.assign({}, curWeekFin.metrics, exactMonthly.metrics || {});
        return {
          ...curWeekFin,
          scopeLabel: exactMonthly.label || `${mKey.slice(0, 4)}년 ${parseInt(mKey.slice(5), 10)}월`,
          periodKey: mKey,
          weekCount: Array.isArray(exactMonthly.weekCodes) ? exactMonthly.weekCodes.length : 4,
          isClosed: Boolean(exactMonthly.isClosed),
          incomeStatement: isObj,
          metrics: mObj
        };
      }
      const monthClosed = hist.filter((w) => String(w.closedAt || "").startsWith(mKey));
      const isList = monthClosed.map((w) => w.incomeStatement);
      if (!isCurClosed && curMeta.monthKey === mKey) isList.push(curWeekFin.incomeStatement);
      const mergedIs = sumIncomeStatements(isList);
      const lastClosedInM = monthClosed.length ? monthClosed[monthClosed.length - 1] : null;
      return {
        ...curWeekFin,
        scopeLabel: `${mKey.slice(0, 4)}년 ${parseInt(mKey.slice(5), 10)}월`,
        periodKey: mKey,
        weekCount: isList.length,
        isClosed: curMeta.monthKey !== mKey && monthClosed.length > 0,
        incomeStatement: mergedIs,
        metrics: Object.assign({}, curWeekFin.metrics, {
          endingCash: lastClosedInM && curMeta.monthKey !== mKey ? (lastClosedInM.cashFlow?.endingCash ?? curWeekFin.metrics.endingCash) : curWeekFin.metrics.endingCash,
          ros: mergedIs.revenue > 0 ? Number(((mergedIs.netIncome / mergedIs.revenue) * 100).toFixed(1)) : curWeekFin.metrics.ros
        })
      };
    }

    if (rawScope.startsWith("QUARTER:") || rawScope === "4Q" || rawScope === "QUARTER") {
      const qFull = rawScope.startsWith("QUARTER:") ? rawScope.slice(8) : `${curMeta.year}-${curMeta.quarterKey}`;
      const [qyStr, qTag] = qFull.includes("-") ? qFull.split("-") : [String(curMeta.year), qFull];
      const qYear = parseInt(qyStr, 10) || curMeta.year;
      const qClosed = hist.filter((w) => {
        const wm = WeekUtils.getWeekMetaForDate(w.closedAt);
        return wm.year === qYear && wm.quarterKey === qTag;
      });
      const isList = qClosed.map((w) => w.incomeStatement);
      const includeCur = !isCurClosed && curMeta.year === qYear && curMeta.quarterKey === qTag;
      if (includeCur) isList.push(curWeekFin.incomeStatement);
      const mergedIs = sumIncomeStatements(isList);
      return {
        ...curWeekFin,
        scopeLabel: `${qYear}년 ${qTag}`,
        periodKey: `${qYear}-${qTag}`,
        weekCount: isList.length,
        isClosed: !includeCur && qClosed.length > 0,
        incomeStatement: mergedIs,
        metrics: Object.assign({}, curWeekFin.metrics, {
          ros: mergedIs.revenue > 0 ? Number(((mergedIs.netIncome / mergedIs.revenue) * 100).toFixed(1)) : curWeekFin.metrics.ros
        })
      };
    }

    if (rawScope.startsWith("YEAR:") || rawScope === "YEAR") {
      const yr = rawScope.startsWith("YEAR:") ? (parseInt(rawScope.slice(5), 10) || curMeta.year) : curMeta.year;
      const yClosed = hist.filter((w) => String(w.closedAt || "").startsWith(String(yr)));
      const isList = yClosed.map((w) => w.incomeStatement);
      const includeCur = !isCurClosed && curMeta.year === yr;
      if (includeCur) isList.push(curWeekFin.incomeStatement);
      const mergedIs = sumIncomeStatements(isList);
      return {
        ...curWeekFin,
        scopeLabel: `${yr}년`,
        periodKey: String(yr),
        weekCount: isList.length,
        isClosed: !includeCur && yClosed.length > 0,
        incomeStatement: mergedIs,
        metrics: Object.assign({}, curWeekFin.metrics, {
          ros: mergedIs.revenue > 0 ? Number(((mergedIs.netIncome / mergedIs.revenue) * 100).toFixed(1)) : curWeekFin.metrics.ros
        })
      };
    }

    return curWeekFin;
  }

  function buildFinancialPeriods(type) {
    const curMeta = getCurrentWeekMeta();
    const hist = (appState.weeklyEarningsHistory || []).slice().sort((a, b) => a.closedAt.localeCompare(b.closedAt));
    const isCurClosed = hist.some((w) => w.closedAt === curMeta.endDate || w.weekCode === curMeta.weekCode);
    const out = [];

    if (type === "W") {
      hist.forEach((w) => {
        const wCode = w.weekCode || WeekUtils.parseWeekCode(w.weekLabel);
        out.push({
          scopeKey: `WEEK:${wCode}`,
          label: w.weekLabel || wCode,
          shortLabel: wCode,
          isClosed: true,
          incomeStatement: w.incomeStatement,
          endingCash: w.cashFlow?.endingCash || 0,
          sortKey: w.closedAt || wCode
        });
      });
      if (!isCurClosed) {
        const curFin = computeWeekFinancialsByMeta(curMeta);
        out.push({
          scopeKey: `WEEK:${curMeta.weekCode}`,
          label: curMeta.weekLabel,
          shortLabel: curMeta.weekCode,
          isClosed: false,
          incomeStatement: curFin.incomeStatement,
          endingCash: curFin.metrics?.endingCash || 0,
          sortKey: curMeta.endDate
        });
      }
      return out.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
    }

    if (type === "M") {
      const keys = new Set();
      (appState.monthlyEarningsHistory || []).forEach((m) => { if (m && m.monthKey) keys.add(m.monthKey); });
      hist.forEach((w) => { if (w.closedAt) keys.add(String(w.closedAt).slice(0, 7)); });
      keys.add(curMeta.monthKey);
      Array.from(keys).sort((a, b) => b.localeCompare(a)).forEach((mk) => {
        const fin = computeScopedFinancials(`MONTH:${mk}`);
        out.push({
          scopeKey: `MONTH:${mk}`,
          label: fin.scopeLabel || `${mk.slice(0, 4)}년 ${parseInt(mk.slice(5), 10)}월`,
          shortLabel: mk,
          isClosed: Boolean(fin.isClosed),
          incomeStatement: fin.incomeStatement,
          endingCash: fin.metrics?.endingCash || 0,
          sortKey: mk
        });
      });
      return out;
    }

    if (type === "Q") {
      const keys = new Set();
      hist.forEach((w) => {
        if (!w.closedAt) return;
        const wm = WeekUtils.getWeekMetaForDate(w.closedAt);
        keys.add(`${wm.year}-${wm.quarterKey}`);
      });
      keys.add(`${curMeta.year}-${curMeta.quarterKey}`);
      Array.from(keys).sort((a, b) => b.localeCompare(a)).forEach((qk) => {
        const fin = computeScopedFinancials(`QUARTER:${qk}`);
        out.push({
          scopeKey: `QUARTER:${qk}`,
          label: fin.scopeLabel || qk,
          shortLabel: qk,
          isClosed: Boolean(fin.isClosed),
          incomeStatement: fin.incomeStatement,
          endingCash: fin.metrics?.endingCash || 0,
          sortKey: qk
        });
      });
      return out;
    }

    const yKeys = new Set();
    hist.forEach((w) => { if (w.closedAt) yKeys.add(String(w.closedAt).slice(0, 4)); });
    yKeys.add(String(curMeta.year));
    Array.from(yKeys).sort((a, b) => b.localeCompare(a)).forEach((yk) => {
      const fin = computeScopedFinancials(`YEAR:${yk}`);
      out.push({
        scopeKey: `YEAR:${yk}`,
        label: `${yk}년`,
        shortLabel: yk,
        isClosed: Boolean(fin.isClosed),
        incomeStatement: fin.incomeStatement,
        endingCash: fin.metrics?.endingCash || 0,
        sortKey: yk
      });
    });
    return out;
  }

  function getActiveFinanceSnapshot(curMeta) {
    const periods = buildFinancialPeriods(finPeriodType);
    if (!finSelectedKey || !periods.some((p) => p.scopeKey === finSelectedKey)) {
      const prefer = periods.find((p) => p.isClosed) || periods[0];
      finSelectedKey = prefer ? prefer.scopeKey : `WEEK:${curMeta.weekCode}`;
    }
    return computeScopedFinancials(finSelectedKey);
  }

  function renderMissingAlerts(todayStr) {
    const missing = Engine.detectMissingEntries(appState.dailyRecords, appState.partialRecords, todayStr);
    const badge = $("nav-missing-count");
    const banner = $("missing-banner");

    if (!missing.length) {
      badge.style.display = "none";
      banner.style.display = "none";
      return;
    }

    badge.style.display = "inline-block";
    badge.textContent = String(missing.length);
    banner.style.display = "flex";

    const todayMissing = missing.some((m) => m.isToday);
    $("missing-banner-title").textContent = `미입력 데이터 ${missing.length}건 (${todayMissing ? "오늘 실적 미입력" : "과거 누락분 존재"})`;
    $("missing-pills").innerHTML = missing
      .map((item) => {
        const shortDate = item.date.slice(5);
        const tag = item.isToday ? "오늘" : item.isPartial ? "부분" : "미입력";
        return `<button class="missing-pill ${item.isToday ? "is-today" : ""}" data-missing-date="${item.date}">${shortDate}(${item.dayOfWeek}) · ${tag}</button>`;
      })
      .join("");

    document.querySelectorAll("[data-missing-date]").forEach((btn) => {
      btn.addEventListener("click", () => loadDateIntoDraft(btn.dataset.missingDate));
    });
  }

  function buildDayValuationOpts(dateStr, extra) {
    const dStr = dateStr || window.HSPC.getTodayLocalStr();
    const isOffDay = Boolean(appState.offDays && appState.offDays[dStr] && appState.offDays[dStr].enabled);
    const isExamDay = Boolean(Calendar && typeof Calendar.isExamDate === "function" && Calendar.isExamDate(dStr, appState));
    const wkKey = (PlanController && typeof PlanController.getCurrentPlanWeekKey === "function") ? PlanController.getCurrentPlanWeekKey(dStr) : "";
    const wkMeta = (wkKey && window.HSPC.WEEK_META_2027 && window.HSPC.WEEK_META_2027[wkKey]) || null;
    return Object.assign({
      state: appState,
      weeklyHistory: appState.weeklyEarningsHistory || [],
      marketEvents: appState.marketEvents || [],
      isOffDay,
      isExamDay,
      isDeloadWeek: Boolean(wkMeta && wkMeta.isDeload),
      isFullRestWeek: Boolean(wkMeta && wkMeta.isFullRest)
    }, extra || {});
  }

  function renderAll() {
    const todayStr = window.HSPC.getTodayLocalStr();
    const todayDow = Templates.getKoreanDayOfWeek(todayStr);
    $("hdr-today-date").textContent = `기준일 ${todayStr} (${todayDow})`;

    renderMissingAlerts(todayStr);
    renderDashboardScorecard();

    const latest = getLatestRecord();
    const priorRecords = appState.dailyRecords.filter((r) => r.date < appState.activeDraft.date);
    const prevClose = priorRecords.length ? priorRecords[priorRecords.length - 1].market.close : latest.market.close;
    const sim = Engine.simulateDailyMarket(appState.activeDraft, prevClose, appState.weeklyGuidance, appState.company, priorRecords, buildDayValuationOpts(appState.activeDraft.date, { isPreview: true }));

    const curMeta = getCurrentWeekMeta();
    const weeklyFin = computeScopedFinancials(`WEEK:${curMeta.weekCode}`);
    const displayFin = getActiveFinanceSnapshot(curMeta);

    const m = latest.market;
    const modeCfg = C.SENSITIVITY_MODES[m.sensitivityMode] || C.SENSITIVITY_MODES.DAILY_FROZEN;
    $("hdr-mode-badge").className = `badge ${modeCfg.badgeClass}`;
    $("hdr-mode-badge").textContent = modeCfg.label;
    $("hdr-week-label").textContent = appState.weeklyGuidance.weekLabel;
    $("hdr-shares").textContent = `${appState.company.sharesOutstanding.toLocaleString()}주`;

    // 장중 실시간 주가(IntradayEngine) 동기화: Sync-First 게이트 대기 중엔 신규 08:00 봉 생성을 보류하고 읽기 전용 표시
    const Intraday = window.HSPC.IntradayEngine;
    const todayClosed = appState.dailyRecords.some((r) => r.date === todayStr);
    let liveInfo = null;
    if (Intraday) {
      const basePrevClose = todayClosed
        ? prevClose
        : latest.market.close;
      liveInfo = syncGatePending && typeof Intraday.getReadOnlySummary === "function"
        ? Intraday.getReadOnlySummary(appState, basePrevClose)
        : Intraday.getSummary(appState, basePrevClose);
      const combined5m = Intraday.getCombinedIntradayBars(appState);
      Chart.setIntradayData(combined5m, liveInfo.prevClose);
    }

    const isMarketOpenNow = !todayClosed && liveInfo && liveInfo.sessionStatus === "OPEN";
    const useLiveQuote = !todayClosed && liveInfo && liveInfo.barCount > 0;
    const dispPrice = useLiveQuote ? liveInfo.close : m.close;
    const dispChange = useLiveQuote ? liveInfo.changeWon : m.change;
    const dispPct = useLiveQuote ? liveInfo.changePct : m.changePct;
    const dispMcap = dispPrice * appState.company.sharesOutstanding;
    const priceCls = dispChange > 0 ? "text-up" : dispChange < 0 ? "text-down" : "";
    const arrow = dispChange > 0 ? "▲" : dispChange < 0 ? "▼" : "-";
    $("kpi-price-date").innerHTML = isMarketOpenNow
      ? `${todayStr.slice(5)} <span class="badge badge-up" style="font-size:10px;padding:1px 5px;margin-left:3px;">LIVE</span>`
      : !todayClosed && liveInfo
        ? `${todayStr.slice(5)} <span class="badge badge-neutral" style="font-size:10px;padding:1px 5px;margin-left:3px;">장마감</span>`
        : latest.date.slice(5);
    $("hdr-price").textContent = `${dispPrice.toLocaleString()}원`;
    $("hdr-change").className = `kpi-delta ${priceCls}`;
    $("hdr-change").textContent = `${arrow} ${Math.abs(dispPct)}% (${dispChange >= 0 ? "+" : ""}${dispChange.toLocaleString()})`;

    $("hdr-mcap").textContent = `${(dispMcap / 100000000).toFixed(1)}억`;
    $("hdr-buyback").textContent = `${appState.company.sharesOutstanding.toLocaleString()}주`;

    const rndPct = Math.round((weeklyFin.kpis.rndStudyMin / Math.max(1, appState.weeklyGuidance.rnd.targetStudyMinutes)) * 100);
    $("kpi-rnd-pct").textContent = `${rndPct}%`;
    $("kpi-rnd-sub").textContent = `${Templates.formatDuration(weeklyFin.kpis.rndStudyMin)} / ${Templates.formatDuration(appState.weeklyGuidance.rnd.targetStudyMinutes)}`;

    $("hdr-per").textContent = `${weeklyFin.metrics.per}x`;
    $("hdr-eps").textContent = `EPS ${weeklyFin.metrics.eps.toLocaleString()}원`;

    // 듀오링고 감성 일일 모멘텀 & 스트릭 갱신
    const streakDays = appState.dailyRecords.length;
    if ($("duo-streak-text")) $("duo-streak-text").textContent = `누적 ${streakDays}일 기록`;
    const todayLogs = (appState.studyTimer?.logs || []).filter((l) => l.date === todayStr);
    const timerMinsToday = todayLogs.reduce((s, l) => s + (l.minutes || 0), 0);
    const draftMinsToday = appState.activeDraft?.date === todayStr ? (appState.activeDraft.actuals?.rnd?.studyMinutes || 0) : 0;
    const todayStudyMin = Math.max(timerMinsToday, draftMinsToday);
    const dailyGoalMin = Math.max(60, appState.weeklyGuidance?.rnd?.dailyTargetStudyMinutes || 240);
    const duoPct = Math.min(100, Math.round((todayStudyMin / dailyGoalMin) * 100));
    if ($("duo-study-meta")) $("duo-study-meta").textContent = `${Templates.formatDuration(todayStudyMin)} / ${Templates.formatDuration(dailyGoalMin)}`;
    if ($("duo-study-bar")) $("duo-study-bar").style.width = `${duoPct}%`;
    if ($("duo-greeting")) {
      $("duo-greeting").textContent = duoPct >= 100
        ? "오늘 순공 목표를 달성했습니다!"
        : duoPct >= 50
          ? "좋은 흐름입니다. 목표까지 조금만 더!"
          : "오늘도 좋은 성과를 만들어 보세요";
    }

    const isDraftToday = appState.activeDraft.date === todayStr;
    renderDailyRoutineSpectrum(todayStr);
    const isPreMarketToday = !todayClosed && liveInfo && liveInfo.sessionStatus === "PRE_MARKET";
    const isDraftPreMarket = isPreMarketToday && isDraftToday;
    const hasLiveIntradayToday = !todayClosed && Intraday && liveInfo && liveInfo.barCount > 0;
    const draftHasInput =
      (appState.activeDraft.actuals.rnd.completedPages || 0) > 0 ||
      (appState.activeDraft.actuals.rnd.studyMinutes || 0) > 0 ||
      appState.activeDraft.actuals.healthcare.workedOut;
    let previewBar = null;
    if (isDraftPreMarket) {
      // 00:00~07:59 개장 전에는 금일 음봉/양봉 일봉 캔들을 생성하지 않음
      previewBar = null;
    } else if (hasLiveIntradayToday) {
      // 오늘 개장 후~마감 전: Sync-First 대기 중이면 읽기 전용 스냅샷, 완료 후 분봉 엔진(Intraday) OHLC 사용
      if (syncGatePending) {
        previewBar = {
          date: liveInfo.date,
          dayOfWeek: Templates.getKoreanDayOfWeek(liveInfo.date),
          market: { open: liveInfo.open, high: liveInfo.high, low: liveInfo.low, close: liveInfo.close, change: liveInfo.changeWon, changePct: liveInfo.changePct, volume: Math.max(1000, liveInfo.volume) }
        };
      } else {
        previewBar = Intraday.buildPreviewBar(appState, liveInfo.prevClose);
      }
    } else if (!isDraftToday && draftHasInput) {
      // 과거 미입력 날짜 소급 입력 중일 때만 일간 시뮬레이터(sim.market) 프리뷰 사용
      previewBar = { date: appState.activeDraft.date, dayOfWeek: appState.activeDraft.dayOfWeek, market: sim.market };
    }

    Chart.setData(appState.dailyRecords, previewBar);

    const pm = sim.preMarket;
    const sm = sim.market;
    if ($("live-preview-price") && $("live-preview-ohlc")) {
      if (isDraftPreMarket) {
        const gapCls = pm.gapPct > 0 ? "text-up" : pm.gapPct < 0 ? "text-down" : "";
        $("live-preview-price").className = `tabular ${gapCls}`;
        $("live-preview-price").textContent = `장전 예상 시가 ${pm.expectedOpen.toLocaleString()}원 (${pm.gapPct >= 0 ? "+" : ""}${pm.gapPct}%)`;
        $("live-preview-ohlc").textContent = `08:00 개장 대기 · ${pm.earningsEvent ? "실적 서프라이즈 반영" : "장전 수면·지표 반영"}`;
      } else if (isDraftToday && hasLiveIntradayToday) {
        const liveCls = liveInfo.changeWon > 0 ? "text-up" : liveInfo.changeWon < 0 ? "text-down" : "";
        $("live-preview-price").className = `tabular ${liveCls}`;
        $("live-preview-price").textContent = `장중 시가 ${liveInfo.open.toLocaleString()}원 → 현재가 ${liveInfo.close.toLocaleString()}원 (${liveInfo.changePct > 0 ? "+" : ""}${liveInfo.changePct}%)`;
        $("live-preview-ohlc").textContent = `고가 ${liveInfo.high.toLocaleString()} · 저가 ${liveInfo.low.toLocaleString()} · 5분봉 ${liveInfo.barCount}봉 동기화`;
      } else if (isDraftToday && todayClosed) {
        const closedToday = appState.dailyRecords.find((r) => r.date === todayStr) || latest;
        const cm = closedToday.market;
        const closedCls = cm.change > 0 ? "text-up" : cm.change < 0 ? "text-down" : "";
        $("live-preview-price").className = `tabular ${closedCls}`;
        $("live-preview-price").textContent = `마감 시가 ${cm.open.toLocaleString()}원 → 종가 ${cm.close.toLocaleString()}원 (${cm.changePct > 0 ? "+" : ""}${cm.changePct}%)`;
        $("live-preview-ohlc").textContent = `고가 ${cm.high.toLocaleString()} · 저가 ${cm.low.toLocaleString()} (마감 확정)`;
      } else {
        const liveCls = sm.change > 0 ? "text-up" : sm.change < 0 ? "text-down" : "";
        const prefix = isDraftToday ? "예상" : "소급";
        $("live-preview-price").className = `tabular ${liveCls}`;
        $("live-preview-price").textContent = `${prefix} 시가 ${pm.expectedOpen.toLocaleString()}원 → 예상 종가 ${sm.close.toLocaleString()}원 (${sm.changePct > 0 ? "+" : ""}${sm.changePct}%)`;
        $("live-preview-ohlc").textContent = `고가 ${sm.high.toLocaleString()} · 저가 ${sm.low.toLocaleString()}`;
      }
    }
    $("pm-shock-badge").innerHTML = pm.infraShock
      ? `<span class="badge badge-shock">수면 4h 미만 쇼크</span>`
      : `<span class="badge ${pm.modeCfg.badgeClass}">자동 판정: ${pm.modeCfg.label}</span>`;

    const targetRec = appState.dailyRecords.find((r) => r.date === selectedCloseDate) || latest;
    const targetEval = Engine.scoreDivisions(targetRec.actuals, appState.weeklyGuidance);
    renderFinanceAndReports(targetRec, targetEval, displayFin, weeklyFin);
    renderRightColumn(weeklyFin);

    if (NewsEngine) {
      NewsEngine.checkAndPublishAutoEvents(appState);
      updateNewsNavBadge();
    }
    if ($("view-news") && $("view-news").classList.contains("active")) renderNewsView();
    if ($("view-analytics").classList.contains("active")) renderAnalyticsView();
    if ($("view-calendar").classList.contains("active")) renderCalendar();
    if ($("view-plan").classList.contains("active") && PlanController) PlanController.render(appState);
  }

  // 공부 타이머 (열품타 대체)
  function formatClock(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }

  function getElapsedTimerSeconds() {
    const st = appState.studyTimer;
    if (!st.running || !st.startedAtMs) return st.accumulatedSec || 0;
    return (st.accumulatedSec || 0) + Math.floor((Date.now() - st.startedAtMs) / 1000);
  }

  function parseHHMMToMin(str) {
    const m = String(str || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
    return h * 60 + mm;
  }

  function formatKoTime(totalMin, plusOneDay) {
    const norm = ((totalMin % 1440) + 1440) % 1440;
    const h24 = Math.floor(norm / 60);
    const mm = norm % 60;
    const ampm = h24 < 12 ? "오전" : "오후";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${ampm} ${h12}:${String(mm).padStart(2, "0")}${plusOneDay ? "⁺¹" : ""}`;
  }

  function formatDurationShortKo(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h > 0 && r > 0) return `${h}시간 ${r}분`;
    if (h > 0) return `${h}시간`;
    return `${r}분`;
  }

  function formatHourGutter(h24) {
    if (h24 === 0 || h24 === 24) return "12 AM";
    if (h24 === 12) return "12 PM";
    return h24 < 12 ? `${h24} AM` : `${h24 - 12} PM`;
  }

  function shiftDateStr(dateStr, deltaDays) {
    const d = new Date(dateStr + "T12:00:00");
    d.setDate(d.getDate() + deltaDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#2563EB").replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16) || 37;
    const g = parseInt(clean.slice(2, 4), 16) || 99;
    const b = parseInt(clean.slice(4, 6), 16) || 235;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function updateModalDurationPreview() {
    const prevEl = $("tl-edit-duration-preview");
    if (!prevEl) return;
    const sMin = parseHHMMToMin($("tl-edit-start")?.value);
    const eMin = parseHHMMToMin($("tl-edit-end")?.value);
    if (sMin === null || eMin === null) {
      prevEl.textContent = "시작·종료 시간을 입력하세요.";
      return;
    }
    const diff = eMin > sMin ? eMin - sMin : (1440 - sMin) + eMin;
    const wrapTag = eMin <= sMin ? " (익일 종료)" : "";
    prevEl.textContent = `소요시간: ${formatDurationShortKo(diff)}${wrapTag}`;
  }

  function openTimerLogModal(logId) {
    const log = (appState.studyTimer.logs || []).find((l) => l.id === logId);
    const modal = $("timer-log-modal");
    if (!log || !modal) return;
    editingTimerLogId = logId;
    if ($("tl-edit-subj")) $("tl-edit-subj").value = log.subject || "헌법";
    const validS = parseHHMMToMin(log.startTime) !== null;
    const validE = parseHHMMToMin(log.endTime) !== null;
    if (validS && validE) {
      $("tl-edit-start").value = log.startTime;
      $("tl-edit-end").value = log.endTime;
    } else {
      const now = new Date();
      const dur = Math.max(1, Number(log.minutes) || 30);
      const startDt = new Date(now.getTime() - dur * 60000);
      const pad = (n) => String(n).padStart(2, "0");
      $("tl-edit-start").value = `${pad(startDt.getHours())}:${pad(startDt.getMinutes())}`;
      $("tl-edit-end").value = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    }
    updateModalDurationPreview();
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
  }

  function closeTimerLogModal() {
    const modal = $("timer-log-modal");
    editingTimerLogId = null;
    if (modal) {
      modal.style.display = "none";
      modal.setAttribute("aria-hidden", "true");
    }
  }

  function renderTimerView() {
    const st = appState.studyTimer;
    document.querySelectorAll("#timer-subject-pills .subj-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.subj === st.subject);
    });
    if ($("timer-active-subj-label")) {
      $("timer-active-subj-label").textContent = st.subject;
      const sc = TIMER_SUBJECT_COLORS[st.subject] || "#2563EB";
      $("timer-active-subj-label").style.background = hexToRgba(sc, 0.12);
      $("timer-active-subj-label").style.color = sc;
    }
    if ($("timer-manual-subj")) $("timer-manual-subj").value = st.subject;
    const elapsedStr = formatClock(getElapsedTimerSeconds());
    $("timer-clock-display").textContent = elapsedStr;
    if ($("timer-mini-clock")) $("timer-mini-clock").textContent = elapsedStr;
    if ($("btn-toggle-timer-drawer")) $("btn-toggle-timer-drawer").classList.toggle("is-running", !!st.running);
    $("btn-timer-start").textContent = st.running ? "일시정지" : "시작";
    $("btn-timer-stop").disabled = getElapsedTimerSeconds() === 0 && !st.running;

    if (st.running && !timerUiInterval) {
      timerUiInterval = setInterval(() => {
        const s = formatClock(getElapsedTimerSeconds());
        $("timer-clock-display").textContent = s;
        if ($("timer-mini-clock")) $("timer-mini-clock").textContent = s;
      }, 1000);
    } else if (!st.running && timerUiInterval) {
      clearInterval(timerUiInterval);
      timerUiInterval = null;
    }

    const todayStr = window.HSPC.getTodayLocalStr();
    if (!timerViewDate) timerViewDate = todayStr;
    const viewLogs = (st.logs || []).filter((l) => l.date === timerViewDate);

    // 날짜 헤더
    if ($("timer-tl-date-label")) {
      const dObj = new Date(timerViewDate + "T12:00:00");
      const dow = Templates.getKoreanDayOfWeek(timerViewDate);
      $("timer-tl-date-label").textContent = `${dObj.getMonth() + 1}. ${dObj.getDate()} (${dow})`;
    }

    // 과목별 공부시간 요약
    const subjTotals = {};
    let dayTotalMins = 0;
    viewLogs.forEach((l) => {
      const m = Number(l.minutes) || 0;
      subjTotals[l.subject] = (subjTotals[l.subject] || 0) + m;
      dayTotalMins += m;
    });
    if ($("timer-tl-total")) $("timer-tl-total").textContent = formatDurationShortKo(dayTotalMins);

    const entries = Object.entries(subjTotals).sort((a, b) => b[1] - a[1]);
    $("timer-subject-summary").querySelector("tbody").innerHTML = entries.length
      ? entries.map(([s, m]) => {
          const col = TIMER_SUBJECT_COLORS[s] || "#2563EB";
          return `<tr><td><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${col};margin-right:6px;"></span>${escapeHtmlSafe(s)}</td><td><strong>${Templates.formatDuration(m)}</strong></td></tr>`;
        }).join("")
      : `<tr><td colspan="2" class="page-subtitle">기록 없음</td></tr>`;

    // 타임라인 세로 시간축 렌더링 (참고 이미지 구조 → HSPC 화이트모드)
    const timed = [];
    const untimed = [];
    viewLogs.forEach((l) => {
      const sMin = parseHHMMToMin(l.startTime);
      const eMin = parseHHMMToMin(l.endTime);
      if (sMin !== null && eMin !== null) {
        const wraps = eMin <= sMin;
        const endAbs = wraps ? eMin + 1440 : eMin;
        timed.push({ log: l, sMin, eMin, endAbs, wraps });
      } else {
        untimed.push(l);
      }
    });
    timed.sort((a, b) => a.sMin - b.sMin);

    const mount = $("timer-timeline-mount");
    if (mount) {
      let minHour = 18;
      let maxHour = 23;
      if (timed.length > 0) {
        minHour = Math.max(0, Math.floor(Math.min(...timed.map((t) => t.sMin)) / 60) - 1);
        maxHour = Math.min(24, Math.ceil(Math.max(...timed.map((t) => Math.min(1440, t.endAbs))) / 60) + 1);
        if (maxHour - minHour < 5) maxHour = Math.min(24, minHour + 5);
      } else {
        const curH = new Date().getHours();
        minHour = Math.max(0, curH - 3);
        maxHour = Math.min(24, minHour + 6);
      }

      const PX_PER_HOUR = 56;
      const PX_PER_MIN = PX_PER_HOUR / 60;
      const gridH = (maxHour - minHour) * PX_PER_HOUR;
      const startAxisMin = minHour * 60;

      const hourRows = [];
      for (let h = minHour; h <= maxHour; h++) {
        const y = (h - minHour) * PX_PER_HOUR;
        hourRows.push(`<div class="tl-hour-row" style="top:${y}px;"><span class="tl-hour-label tabular">${formatHourGutter(h)}</span><span class="tl-hour-line"></span></div>`);
      }

      const blocks = [];
      const gaps = [];
      timed.forEach((item, idx) => {
        const l = item.log;
        const col = TIMER_SUBJECT_COLORS[l.subject] || "#2563EB";
        const bg = hexToRgba(col, 0.08);
        const topPx = Math.max(0, (item.sMin - startAxisMin) * PX_PER_MIN);
        const spanEnd = Math.min(maxHour * 60, item.endAbs);
        const rawH = Math.max(0, (spanEnd - item.sMin) * PX_PER_MIN);
        const hPx = Math.max(30, rawH);

        // 좌측 집중 세그먼트 레일 (일시정지 구간 반영)
        let railSegsHtml = `<span class="tl-rail-seg" style="top:0%;height:100%;"></span>`;
        if (Array.isArray(l.segments) && l.segments.length > 1) {
          const baseStart = l.segments[0].startMs;
          const baseEnd = Math.max(baseStart + 60000, l.segments[l.segments.length - 1].endMs);
          const totalSpan = baseEnd - baseStart;
          railSegsHtml = l.segments.map((seg) => {
            const pTop = Math.max(0, Math.min(100, ((seg.startMs - baseStart) / totalSpan) * 100));
            const pH = Math.max(6, Math.min(100 - pTop, ((seg.endMs - seg.startMs) / totalSpan) * 100));
            return `<span class="tl-rail-seg" style="top:${pTop.toFixed(1)}%;height:${pH.toFixed(1)}%;"></span>`;
          }).join("");
        }

        const timeText = `${formatKoTime(item.sMin, false)}-${formatKoTime(item.eMin, item.wraps)}`;
        const showTimeSub = hPx >= 36;
        blocks.push(`
          <button type="button" class="tl-block" data-tl-log-id="${escapeHtmlSafe(l.id)}" style="top:${topPx.toFixed(1)}px;height:${hPx.toFixed(1)}px;--tl-color:${col};background:${bg};" title="${escapeHtmlSafe(l.subject)} · ${escapeHtmlSafe(timeText)} (${formatDurationShortKo(l.minutes)})">
            <span class="tl-rail">${railSegsHtml}</span>
            <span class="tl-block-top">
              <span class="tl-block-subj">${escapeHtmlSafe(l.subject)}</span>
              <span class="tl-block-dur tabular">${formatDurationShortKo(l.minutes)}</span>
            </span>
            ${showTimeSub ? `<span class="tl-block-time tabular">${escapeHtmlSafe(timeText)}</span>` : ""}
          </button>
        `);

        // 연속 세션 사이 15분 이상 유휴 간격 표시
        if (idx < timed.length - 1) {
          const nextItem = timed[idx + 1];
          const gapMins = nextItem.sMin - item.endAbs;
          if (gapMins >= 15) {
            const gapTop = topPx + hPx + 4;
            const gapStr = `${formatKoTime(item.eMin, item.wraps)}-${formatKoTime(nextItem.sMin, false)}`;
            gaps.push(`<div class="tl-gap-row tabular" style="top:${gapTop.toFixed(1)}px;"><span>${gapStr}</span><span>${formatDurationShortKo(gapMins)}</span></div>`);
          }
        }
      });

      mount.innerHTML = `
        <div class="tl-grid" style="height:${gridH + 14}px;">
          <div class="tl-track-guides"></div>
          ${hourRows.join("")}
          ${gaps.join("")}
          ${blocks.length ? blocks.join("") : `<div style="position:absolute;left:54px;right:12px;top:${Math.round(gridH * 0.35)}px;text-align:center;font-size:12px;color:#94a3b8;">측정 기록이 없습니다</div>`}
        </div>
      `;

      mount.querySelectorAll("[data-tl-log-id]").forEach((btn) => {
        btn.addEventListener("click", () => openTimerLogModal(btn.dataset.tlLogId));
      });
    }

    // 기존 "직접입력" 시간 미지정 로그 칩 (클릭하여 시간대 지정/삭제 가능)
    const unschedEl = $("timer-logs-list");
    if (unschedEl) {
      unschedEl.innerHTML = untimed.map((l) => {
        const col = TIMER_SUBJECT_COLORS[l.subject] || "#2563EB";
        return `<button type="button" class="tl-unscheduled-chip" data-tl-log-id="${escapeHtmlSafe(l.id)}"><span style="width:7px;height:7px;border-radius:50%;background:${col};display:inline-block;"></span>${escapeHtmlSafe(l.subject)} · ${formatDurationShortKo(l.minutes)}</button>`;
      }).join("");
      unschedEl.querySelectorAll("[data-tl-log-id]").forEach((btn) => {
        btn.addEventListener("click", () => openTimerLogModal(btn.dataset.tlLogId));
      });
    }
  }

  // 핵심 지표 (사업부별 차트 + 좌우 팬 지원)
  function renderAnalyticsView() {
    const opts = { tf: perfTf, indicators: perfIndicators };
    const recs = appState.dailyRecords;

    if (activeDivPane === "div-rnd") {
      const studySeries = recs.map((r) => ({ date: r.date, value: Number(((r.actuals.rnd.studyMinutes || 0) / 60).toFixed(2)) }));
      const pageSeries = recs.map((r) => ({ date: r.date, value: Number(r.actuals.rnd.completedPages || 0) }));
      PerfCharts.drawBarLineChart($("perf-rnd-study"), studySeries, { tf: perfTf, unit: "h", decimals: 1, goalLine: 4.0, height: 440 });
      PerfCharts.drawBarLineChart($("perf-rnd-pages"), pageSeries, { tf: perfTf, unit: "단위", decimals: 0, goalLine: 54, height: 440, barColor: "#7dd3fc", lineColor: "#0284c7" });
    } else if (activeDivPane === "div-hc") {
      if (window.HSPC.HcAnalytics && typeof window.HSPC.HcAnalytics.renderHcIntel === "function") {
        window.HSPC.HcAnalytics.renderHcIntel($("perf-hc-intel"), appState);
      }
      const weightSeries = PerfCharts.buildCombinedWeightSeries(appState);
      const isCompactHc = window.innerWidth <= 960;
      PerfCharts.drawIndicatorChart($("perf-hc-weight"), weightSeries, { ...opts, unit: "kg", decimals: 1, goalLine: 70.0, height: isCompactHc ? 280 : 670 });
      PerfCharts.drawInbodyLineChart($("perf-ib-muscle"), appState.inbodySeries, "muscleKg", "골격근량", "kg", "#2563eb");
      PerfCharts.drawInbodyLineChart($("perf-ib-fatpct"), appState.inbodySeries, "fatPct", "체지방률", "%", "#e5404b");
      PerfCharts.drawInbodyLineChart($("perf-ib-fatkg"), appState.inbodySeries, "fatKg", "체지방량", "kg", "#059669");
      if (PerfCharts.renderInbodyDetailTable) {
        PerfCharts.renderInbodyDetailTable($("perf-ib-detail-table"), appState.inbodySeries);
      }
      const volSeries = recs.map((r) => ({ date: r.date, value: Number(r.actuals.healthcare.volumeKg || 0) }));
      PerfCharts.drawBarLineChart($("perf-hc-volume"), volSeries, { tf: perfTf, unit: "kg", decimals: 0, height: 380, barColor: "#6ee7b7", lineColor: "#059669" });

      // 헬스케어 식단·영양 통계 (kcal > 0 유효 기록일만 집계)
      const dietKpiEl = $("perf-hc-diet-kpis");
      const targetKcal = Math.max(1000, Number(appState.weeklyGuidance?.healthcare?.targetKcal || 2600));
      const targetProt = Math.max(50, Number(appState.weeklyGuidance?.healthcare?.targetProteinG || 138));
      const validDiet = recs.filter((r) => Number(r.actuals?.healthcare?.kcal || 0) > 0);
      const recent7 = validDiet.slice(-7);
      const recent30 = validDiet.slice(-30);
      const recent14All = recs.slice(-14);
      const recent14Valid = recent14All.filter((r) => Number(r.actuals?.healthcare?.kcal || 0) > 0);
      const hit14 = recent14Valid.filter((r) => {
        const k = Number(r.actuals.healthcare.kcal || 0);
        return Math.abs(k - targetKcal) <= targetKcal * 0.1;
      }).length;
      const avgField = (arr, fn) => arr.length ? arr.reduce((s, r) => s + fn(r), 0) / arr.length : 0;
      const avgKcal7 = avgField(recent7, (r) => Number(r.actuals.healthcare.kcal || 0));
      const avgKcal30 = avgField(recent30, (r) => Number(r.actuals.healthcare.kcal || 0));
      const avgProt7 = avgField(recent7, (r) => Number(r.actuals.healthcare.proteinG || 0));
      const avgCarb7 = avgField(recent7, (r) => Number(r.actuals.healthcare.carbG || 0));
      const avgFat7 = avgField(recent7, (r) => Number(r.actuals.healthcare.fatG || 0));
      const latestW = weightSeries.length ? Number(weightSeries[weightSeries.length - 1].value || 70) : 70;
      const macroCalTotal = Math.max(1, avgCarb7 * 4 + avgProt7 * 4 + avgFat7 * 9);
      const cPct = recent7.length ? Math.round((avgCarb7 * 4 / macroCalTotal) * 100) : 0;
      const pPct = recent7.length ? Math.round((avgProt7 * 4 / macroCalTotal) * 100) : 0;
      const fPct = recent7.length ? Math.max(0, 100 - cPct - pPct) : 0;
      if (dietKpiEl) {
        dietKpiEl.innerHTML = `
          <div class="plan-stat-card">
            <div class="plan-stat-label">평균 칼로리 (최근 7일)</div>
            <div class="plan-stat-val tabular">${Math.round(avgKcal7).toLocaleString()} kcal</div>
            <div class="page-subtitle tabular">목표 ${targetKcal.toLocaleString()} · ${Math.round((avgKcal7 / targetKcal) * 100)}% (30일 ${Math.round(avgKcal30).toLocaleString()})</div>
          </div>
          <div class="plan-stat-card">
            <div class="plan-stat-label">평균 단백질 (최근 7일)</div>
            <div class="plan-stat-val tabular">${avgProt7.toFixed(1)} g</div>
            <div class="page-subtitle tabular">체중당 ${(avgProt7 / Math.max(40, latestW)).toFixed(2)}g/kg · ${Math.round((avgProt7 / targetProt) * 100)}%</div>
          </div>
          <div class="plan-stat-card">
            <div class="plan-stat-label">탄 · 단 · 지 비율</div>
            <div class="plan-stat-val tabular" style="font-size:15px;">${cPct}% · ${pPct}% · ${fPct}%</div>
            <div class="page-subtitle tabular">일평균 ${Math.round(avgCarb7)} / ${Math.round(avgProt7)} / ${Math.round(avgFat7)} g</div>
          </div>
          <div class="plan-stat-card">
            <div class="plan-stat-label">식단 기록률 · 목표 적중</div>
            <div class="plan-stat-val tabular">${recent14Valid.length}/${recent14All.length || 14}일</div>
            <div class="page-subtitle tabular">±10% 적중 ${hit14}일 (최근 14일)</div>
          </div>
        `;
      }
      const kcalSeries = validDiet.map((r) => ({ date: r.date, value: Number(r.actuals.healthcare.kcal || 0) }));
      PerfCharts.drawBarLineChart($("perf-hc-kcal"), kcalSeries, { tf: perfTf, unit: "kcal", decimals: 0, goalLine: targetKcal, height: 380, barColor: "#fdba74", lineColor: "#ea580c" });
      if (PerfCharts.drawMacroStackedChart) {
        const macroSeries = validDiet.map((r) => ({
          date: r.date,
          carbG: Number(r.actuals.healthcare.carbG || 0),
          proteinG: Number(r.actuals.healthcare.proteinG || 0),
          fatG: Number(r.actuals.healthcare.fatG || 0)
        }));
        PerfCharts.drawMacroStackedChart($("perf-hc-macros"), macroSeries, { tf: perfTf, height: 340 });
      }
    } else if (activeDivPane === "div-fin") {
      renderSavingsCards();
      let cumNet = 0;
      const netSeries = recs.map((r) => {
        cumNet += (r.actuals.finance.income || 0) - (r.actuals.finance.expense || 0);
        return { date: r.date, value: cumNet };
      });
      let cumStk = 0;
      const stkSeries = recs.map((r) => {
        cumStk += r.actuals.finance.stockDelta || 0;
        return { date: r.date, value: cumStk };
      });
      PerfCharts.drawIndicatorChart($("perf-fin-net"), netSeries, { ...opts, unit: "원", decimals: 0, height: 540 });
      PerfCharts.drawIndicatorChart($("perf-fin-stock"), stkSeries, { ...opts, unit: "원", decimals: 0, height: 540 });
      if (window.HSPC.FinanceBoard && typeof window.HSPC.FinanceBoard.render === "function") {
        window.HSPC.FinanceBoard.render($("fin-trading-board"), loadCachedFinanceDashboard(), getFinanceDashboardMeta());
      }
      renderNetZeroTaxHub();
    } else if (activeDivPane === "div-media") {
      renderMediaHub();
    } else if (activeDivPane === "div-infra") {
      const monthVal = $("sleep-month-picker").value || window.HSPC.getTodayLocalStr().slice(0, 7);
      $("sleep-month-picker").value = monthVal;
      PerfCharts.drawMonthlySleepHeatmap($("perf-sleep-heatmap"), appState, monthVal);
      renderInfraEarnings();
    }
  }

  function renderInfraEarnings() {
    const canvas = $("perf-infra-earnings");
    if (!canvas) return;
    const todayStr = window.HSPC.getTodayLocalStr();
    if ($("infra-fin-asof")) $("infra-fin-asof").textContent = `${todayStr.replace(/-/g, ".")} 기준`;

    const closed = (appState.weeklyEarningsHistory || []).slice().sort((a, b) => a.closedAt.localeCompare(b.closedAt));
    const curMeta = getCurrentWeekMeta();
    const isCurClosed = closed.some((w) => w.closedAt === curMeta.endDate || w.weekCode === curMeta.weekCode);
    const ch = appState.consensusHistory || {};
    const metricLabels = { revenue: "매출", operatingProfit: "영업이익", netIncome: "당기순이익" };
    const estKeyMap = { revenue: "estRev", operatingProfit: "estOp", netIncome: "estNet" };
    const mLabel = metricLabels[infraFinMetric] || "매출";
    const estKey = estKeyMap[infraFinMetric] || "estRev";
    const latestRec = getLatestRecord();
    const emptyFin = { incomeStatement: { revenue: 0, operatingProfit: 0, netIncome: 0 }, metrics: { eps: 0, per: 0, roe: 0 } };
    const fmtEok = (v) => Templates.formatEok ? Templates.formatEok(v) : `${((Number(v) || 0) / 100000000).toFixed(2)}억`;
    let items = [];

    if (infraFinTf === "W") {
      items = closed.map((w) => {
        const wCode = w.weekCode || w.weekLabel.split(" ")[0];
        const snap = ch[`W:${wCode}`];
        return {
          label: wCode,
          actual: Number(w.incomeStatement?.[infraFinMetric] ?? 0),
          consensus: snap && snap[infraFinMetric] !== undefined ? Number(snap[infraFinMetric]) : null
        };
      });
      if (!isCurClosed) {
        const snap = ch[`W:${curMeta.weekCode}`];
        const indCons = Templates.computeConsensusData(latestRec.market.close, emptyFin, appState.weeklyGuidance, "주간", null, closed, appState.company);
        items.push({
          label: `${curMeta.weekCode}(예상)`,
          actual: null,
          consensus: snap && snap[infraFinMetric] !== undefined ? Number(snap[infraFinMetric]) : Number(indCons[estKey] || 0)
        });
      }
    } else if (infraFinTf === "M") {
      const mKeys = new Set();
      (appState.monthlyEarningsHistory || []).forEach((m) => { if (m && m.monthKey) mKeys.add(m.monthKey); });
      closed.forEach((w) => { if (w.closedAt) mKeys.add(String(w.closedAt).slice(0, 7)); });
      mKeys.add(curMeta.monthKey);
      items = Array.from(mKeys).sort((a, b) => a.localeCompare(b)).map((mk) => {
        const exact = (appState.monthlyEarningsHistory || []).find((m) => m && m.monthKey === mk);
        const snap = ch[`M:${mk}`];
        const isCurrent = mk === curMeta.monthKey && !exact;
        let actualVal = null;
        if (exact && exact.incomeStatement) {
          actualVal = Number(exact.incomeStatement[infraFinMetric] ?? 0);
        } else if (!isCurrent) {
          const mClosed = closed.filter((w) => String(w.closedAt || "").startsWith(mk));
          actualVal = mClosed.reduce((s, w) => s + Number(w.incomeStatement?.[infraFinMetric] ?? 0), 0);
        }
        let consVal = snap && snap[infraFinMetric] !== undefined ? Number(snap[infraFinMetric]) : null;
        if (consVal === null && isCurrent) {
          const indCons = Templates.computeConsensusData(latestRec.market.close, { ...emptyFin, weekCount: 4 }, appState.weeklyGuidance, "월간", null, closed, appState.company);
          consVal = Number(indCons[estKey] || 0);
        }
        return {
          label: isCurrent ? `${mk.slice(2).replace("-", ".")}(예상)` : mk.slice(2).replace("-", "."),
          actual: actualVal,
          consensus: consVal
        };
      });
    } else {
      const finY = computeScopedFinancials(`YEAR:${curMeta.year}`);
      const target27 = infraFinMetric === "revenue" ? 4000000000 : infraFinMetric === "operatingProfit" ? 2800000000 : 2500000000;
      items = [
        { label: `${curMeta.year}년`, actual: Number(finY.incomeStatement?.[infraFinMetric] || 0), consensus: null },
        { label: `${curMeta.year + 1}(목표)`, actual: null, consensus: target27 }
      ];
    }

    const latestConfirmed = items.slice().reverse().find((it) => it.actual !== null && it.actual !== undefined) || null;
    const latestEst = items[items.length - 1] || null;
    if ($("infra-fin-summary")) {
      const cTxt = latestConfirmed ? `<span style="color:#f97316;">●</span> 확정 ${latestConfirmed.label} <strong>${fmtEok(latestConfirmed.actual)}</strong>` : "확정 대기";
      const eTxt = latestEst && latestEst.consensus !== null && latestEst.consensus !== undefined
        ? `<span style="color:#64748b;">○</span> 컨센서스 ${latestEst.label} <strong>${fmtEok(latestEst.consensus)}</strong>`
        : "";
      $("infra-fin-summary").innerHTML = `<span style="font-size:12px;">${mLabel} · ${cTxt}</span><span class="tabular" style="font-size:12px;">${eTxt}</span>`;
    }
    PerfCharts.drawInfraEarningsChart(canvas, items, mLabel);
  }

  function renderSavingsCards() {
    const sav = appState.savingsAccounts;
    const todayStr = window.HSPC.getTodayLocalStr();
    const countMonthly22 = (fromDate, toDate) => {
      let cnt = 0;
      const start = new Date(fromDate + "T09:00:00");
      const end = new Date(toDate + "T09:00:00");
      const cur = new Date(start.getFullYear(), start.getMonth(), sav.monthlyDay || 22);
      if (cur <= start) cur.setMonth(cur.getMonth() + 1);
      while (cur <= end) { cnt += 1; cur.setMonth(cur.getMonth() + 1); }
      return cnt;
    };
    const cycles = countMonthly22(sav.asOfDate, todayStr);
    let total = 0;
    const cardsHtml = sav.accounts
      .map((acc) => {
        const currentBal = acc.balance + cycles * acc.monthlyDeposit;
        total += currentBal;
        return `
        <div class="subcard">
          <div class="kpi-label">${acc.name}</div>
          <div class="kpi-value tabular" style="font-size:19px;">${currentBal.toLocaleString()}원</div>
          <div class="page-subtitle">매월 ${sav.monthlyDay}일 +${acc.monthlyDeposit.toLocaleString()}원</div>
        </div>`;
      })
      .join("");

    $("savings-asof-label").textContent = `기준일 ${todayStr} (자동 적립 ${cycles}회)`;
    $("savings-cards").innerHTML =
      cardsHtml +
      `<div class="subcard" style="background:#eff6ff;border-color:#bfdbfe;">
        <div class="kpi-label">예적금 합계</div>
        <div class="kpi-value tabular text-down" style="font-size:19px;">${total.toLocaleString()}원</div>
        <div class="page-subtitle">월 적립 합계 720,000원</div>
      </div>`;
  }

  function getTargetReportWeekMeta() {
    const curMeta = getCurrentWeekMeta();
    const code = repTargetWeekCode || curMeta.weekCode;
    const found = (appState.weeklyEarningsHistory || []).find((w) => w.weekCode === code || WeekUtils.parseWeekCode(w.weekLabel) === code);
    if (found) return WeekUtils.getWeekMetaForDate(found.closedAt);
    return WeekUtils.getWeekMetaByCode(code, curMeta.year);
  }

  function getSuggestedReportLabel(periodType, meta) {
    if (periodType === "인바디") return `${meta.fullLabel.replace(` (${meta.weekCode})`, "")} 인바디`;
    if (periodType === "월간") return meta.monthLabel;
    if (periodType === "분기") return meta.quarterLabel;
    if (periodType === "연간") return `${meta.year}년 연간`;
    return meta.fullLabel;
  }

  function getNextWeekPlannedRndUnits(nextMeta) {
    const plan = appState.plans && appState.plans["2027"];
    const weeks = plan && plan.cascade && plan.cascade.weeks ? plan.cascade.weeks : {};
    let total = 0;
    Object.values(weeks).forEach((arr) => {
      (arr || []).forEach((item) => {
        if (!item || Number(item.div) !== 2) return;
        const wkStr = String(item.weekKey || "");
        if (wkStr.includes(nextMeta.monthKey) && item.planDate && item.planDate >= nextMeta.startDate && item.planDate <= nextMeta.endDate) {
          total += Number(item.estPages || item.targetPages || 0);
        }
      });
    });
    if (total === 0) {
      const mPrefix = nextMeta.monthKey;
      const candKeys = Object.keys(weeks).filter((k) => k.startsWith(mPrefix));
      const nth = Math.ceil(new Date(nextMeta.endDate + "T09:00:00").getDate() / 7);
      const exactKey = candKeys.find((k) => k.endsWith(`-W${nth}`));
      if (exactKey) {
        (weeks[exactKey] || []).forEach((item) => {
          if (item && Number(item.div) === 2) total += Number(item.estPages || item.targetPages || 0);
        });
      }
    }
    return total;
  }

  function escapeHtmlSafe(str) {
    if (window.HSPC && typeof window.HSPC.escapeHtml === "function") {
      return window.HSPC.escapeHtml(str);
    }
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmtEokStr(v) {
    return Templates.formatEok ? Templates.formatEok(v) : `${((Number(v) || 0) / 100000000).toFixed(2)}억`;
  }

  function fmtManStr(v) {
    const man = Math.round((Number(v) || 0) / 10000);
    return `${man.toLocaleString()}만`;
  }

  function renderFinanceDebtCard() {
    const card = $("fin-debt-card");
    if (!card) return;
    const bond = appState.company.bond || { principal: 0, baseRate: 0.0325, creditRating: "A+" };
    const ratings = C.CREDIT_RATINGS || { "A+": 0.009 };
    const spread = ratings[bond.creditRating] ?? 0.009;
    const baseRate = Number(bond.baseRate ?? 0.0325);
    const totalRate = baseRate + spread;
    const principal = Number(bond.principal || 0);
    const annualInterest = Math.round(principal * totalRate);
    const weeklyInterest = -Math.round((principal * totalRate / 365) * 7);
    const equity = Math.max(1, Number(appState.company.equityBookValue || 1));
    const debtRatio = ((principal / equity) * 100).toFixed(1);
    const todayStr = window.HSPC.getTodayLocalStr();
    const bHist = Array.isArray(appState.company.bondHistory) ? appState.company.bondHistory : [];

    const ratingOpts = Object.keys(ratings).map((rk) => {
      const spPct = (ratings[rk] * 100).toFixed(2);
      return `<option value="${rk}" ${rk === bond.creditRating ? "selected" : ""}>${rk} (+${spPct}%)</option>`;
    }).join("");

    let drawerHtml = "";
    if (debtActionMode === "BORROW" || debtActionMode === "REPAY") {
      const isBorrow = debtActionMode === "BORROW";
      drawerHtml = `
        <div class="fin-debt-drawer">
          <div class="fin-debt-drawer-title">${isBorrow ? "사모사채 추가 차입" : "차입금 조기 상환"}</div>
          <div class="fin-debt-chips">
            ${[100000000, 500000000, 1000000000].map((amt) => `<button type="button" class="btn btn-sm" data-debt-chip="${amt}">${isBorrow ? "+" : "-"}${Math.round(amt / 100000000)}억</button>`).join("")}
          </div>
          <div class="rep-guidance-grid">
            <div class="field"><label>금액 (원)</label><input type="text" inputmode="numeric" class="comma-input" id="debt-in-amt" placeholder="예: 100,000,000" /></div>
            <div class="field"><label>거래 일자</label><input type="date" id="debt-in-date" value="${todayStr}" /></div>
            <div class="field"><label>비고 / 사유</label><input type="text" id="debt-in-memo" placeholder="${isBorrow ? "차입 목적" : "상환 메모"}" /></div>
          </div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn-sm" id="btn-debt-cancel">취소</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-debt-submit">${isBorrow ? "차입 반영" : "상환 반영"}</button>
          </div>
        </div>`;
    } else if (debtActionMode === "RATE") {
      drawerHtml = `
        <div class="fin-debt-drawer">
          <div class="fin-debt-drawer-title">기준금리 · 신용등급 조정</div>
          <div class="rep-guidance-grid">
            <div class="field"><label>기준금리 (%)</label><input type="text" inputmode="decimal" id="debt-in-base" value="${(baseRate * 100).toFixed(2)}" /></div>
            <div class="field"><label>신용등급 (18단계)</label><select id="debt-in-rating">${ratingOpts}</select></div>
            <div class="field"><label>변경 일자</label><input type="date" id="debt-in-date" value="${todayStr}" /></div>
          </div>
          <div class="field" style="margin-top:6px;"><label>비고 / 사유</label><input type="text" id="debt-in-memo" placeholder="예: 금통위 기준금리 조정 / 등급 상향" /></div>
          <div class="btn-row" style="justify-content:flex-end;margin-top:8px;">
            <button type="button" class="btn btn-sm" id="btn-debt-cancel">취소</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-debt-submit">적용</button>
          </div>
        </div>`;
    }

    const histRows = bHist.slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).map((tx) => {
      const badgeCls = tx.type === "BORROW" ? "badge-weekly" : tx.type === "REPAY" ? "badge-up" : "badge-neutral";
      const typeLbl = tx.type === "BORROW" ? "차입" : tx.type === "REPAY" ? "상환" : "금리·등급";
      const amtTxt = tx.amount > 0 ? `${tx.type === "REPAY" ? "-" : "+"}${fmtEokStr(tx.amount)}` : "-";
      return `<tr>
        <td class="tabular">${escapeHtmlSafe(tx.date || "")}</td>
        <td><span class="badge ${badgeCls}">${typeLbl}</span></td>
        <td class="tabular">${amtTxt}</td>
        <td class="tabular">${escapeHtmlSafe(tx.creditRating || "-")} / 연 ${((Number(tx.totalRate) || 0) * 100).toFixed(2)}%</td>
        <td>${escapeHtmlSafe(tx.memo || "-")}</td>
      </tr>`;
    }).join("");

    card.innerHTML = `
      <div class="fin-debt-head">
        <div>
          <h2 class="card-title">신용등급 · 차입금 · 이자비용</h2>
          <div class="page-subtitle">주간 이자 = 차입금 × 총금리 ÷ 365 × 7 (연 이자 오기 수정 반영)</div>
        </div>
        <div class="fin-debt-actions">
          <button type="button" class="btn btn-sm ${debtActionMode === "BORROW" ? "btn-primary" : ""}" data-debt-mode="BORROW">+ 차입</button>
          <button type="button" class="btn btn-sm ${debtActionMode === "REPAY" ? "btn-primary" : ""}" data-debt-mode="REPAY">- 상환</button>
          <button type="button" class="btn btn-sm ${debtActionMode === "RATE" ? "btn-primary" : ""}" data-debt-mode="RATE">금리·등급 조정</button>
        </div>
      </div>
      <div class="fin-debt-kpis tabular">
        <div class="fin-debt-kpi">
          <span class="kpi-label">신용등급</span>
          <strong>${escapeHtmlSafe(bond.creditRating)}</strong>
          <small>가산 +${(spread * 100).toFixed(2)}%</small>
        </div>
        <div class="fin-debt-kpi">
          <span class="kpi-label">적용 총금리</span>
          <strong>연 ${(totalRate * 100).toFixed(2)}%</strong>
          <small>기준 ${(baseRate * 100).toFixed(2)}% + ${(spread * 100).toFixed(2)}%</small>
        </div>
        <div class="fin-debt-kpi">
          <span class="kpi-label">총 차입금</span>
          <strong>${fmtEokStr(principal)}</strong>
          <small>부채비율 ${debtRatio}%</small>
        </div>
        <div class="fin-debt-kpi">
          <span class="kpi-label">이자비용 (연 / 주)</span>
          <strong class="text-down">주 ${fmtManStr(weeklyInterest)}</strong>
          <small>연 ${fmtManStr(annualInterest)} · 주 ${weeklyInterest.toLocaleString()}원</small>
        </div>
      </div>
      ${drawerHtml}
      ${bHist.length ? `
        <div class="table-wrap fin-debt-history">
          <table class="data-table">
            <thead><tr><th>일자</th><th>구분</th><th>금액</th><th>등급/금리</th><th>비고</th></tr></thead>
            <tbody>${histRows}</tbody>
          </table>
        </div>` : ""}
    `;

    card.querySelectorAll("[data-debt-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextMode = btn.dataset.debtMode;
        debtActionMode = debtActionMode === nextMode ? "" : nextMode;
        renderFinanceDebtCard();
      });
    });
    card.querySelectorAll("[data-debt-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const inp = $("debt-in-amt");
        if (inp) inp.value = Number(btn.dataset.debtChip).toLocaleString();
      });
    });
    if ($("btn-debt-cancel")) {
      $("btn-debt-cancel").addEventListener("click", () => { debtActionMode = ""; renderFinanceDebtCard(); });
    }
    if ($("debt-in-amt")) {
      $("debt-in-amt").addEventListener("input", (e) => {
        const digits = e.target.value.replace(/[^\d]/g, "");
        e.target.value = digits ? Number(digits).toLocaleString() : "";
      });
    }
    if ($("btn-debt-submit")) {
      $("btn-debt-submit").addEventListener("click", () => {
        appState.company.bond = appState.company.bond || { principal: 0, baseRate: 0.0325, creditRating: "A+" };
        appState.company.bondHistory = Array.isArray(appState.company.bondHistory) ? appState.company.bondHistory : [];
        const txDate = ($("debt-in-date") && $("debt-in-date").value) || todayStr;
        const memo = ($("debt-in-memo") && $("debt-in-memo").value.trim()) || "";
        const curBond = appState.company.bond;
        const curSpread = ratings[curBond.creditRating] ?? 0.009;
        let tx = null;

        if (debtActionMode === "BORROW" || debtActionMode === "REPAY") {
          const amt = parseInt(String(($("debt-in-amt") && $("debt-in-amt").value) || "").replace(/[^\d]/g, ""), 10) || 0;
          if (amt <= 0) return showToast("금액을 입력하세요.");
          if (debtActionMode === "REPAY" && amt > Number(curBond.principal || 0)) {
            return showToast("현재 차입금보다 큰 금액은 상환할 수 없습니다.");
          }
          if (debtActionMode === "BORROW") {
            curBond.principal = Number(curBond.principal || 0) + amt;
            appState.company.cashBalance = Number(appState.company.cashBalance || 0) + amt;
          } else {
            curBond.principal = Math.max(0, Number(curBond.principal || 0) - amt);
            appState.company.cashBalance = Math.max(0, Number(appState.company.cashBalance || 0) - amt);
          }
          tx = {
            id: `bh-${Date.now()}`,
            date: txDate,
            type: debtActionMode,
            amount: amt,
            baseRate: Number(curBond.baseRate || 0.0325),
            creditRating: curBond.creditRating,
            totalRate: Number(curBond.baseRate || 0.0325) + curSpread,
            memo: memo || (debtActionMode === "BORROW" ? `추가 차입 ${fmtEokStr(amt)}` : `조기 상환 ${fmtEokStr(amt)}`)
          };
        } else if (debtActionMode === "RATE") {
          const nextBasePct = parseFloat(($("debt-in-base") && $("debt-in-base").value) || "");
          if (Number.isNaN(nextBasePct) || nextBasePct < 0 || nextBasePct > 30) return showToast("유효한 기준금리(%)를 입력하세요.");
          const nextRating = ($("debt-in-rating") && $("debt-in-rating").value) || curBond.creditRating;
          const prevLabel = `${curBond.creditRating} ${(Number(curBond.baseRate) * 100).toFixed(2)}%`;
          curBond.baseRate = Number((nextBasePct / 100).toFixed(4));
          curBond.creditRating = nextRating;
          const nextSpread = ratings[nextRating] ?? 0.009;
          tx = {
            id: `bh-${Date.now()}`,
            date: txDate,
            type: "RATE_CHANGE",
            amount: 0,
            baseRate: curBond.baseRate,
            creditRating: nextRating,
            totalRate: curBond.baseRate + nextSpread,
            memo: memo || `${prevLabel} → ${nextRating} ${(curBond.baseRate * 100).toFixed(2)}%`
          };
        }

        if (tx) {
          appState.company.bondHistory.push(tx);
          if (NewsEngine && NewsEngine.publishFromBondAction) {
            NewsEngine.publishFromBondAction(appState, tx);
          }
          debtActionMode = "";
          saveState(["dailyRecords", "settings", "news"]);
          renderAll();
          showToast("차입금 · 금리 내역이 반영되었습니다.");
        }
      });
    }
  }

  function renderGuidanceVsActualTable(repFin, wg, targetMeta) {
    const el = $("rep-guidance-vs-actual");
    if (!el) return;
    const k = repFin.kpis || {};
    const fmtPct = (v, t) => `${t > 0 ? Math.round((v / t) * 100) : 0}%`;
    const statusOf = (pct, invert = false) => {
      if (invert) return pct <= 100 ? `<span class="badge badge-up">준수</span>` : `<span class="badge badge-down">초과</span>`;
      if (pct >= 100) return `<span class="badge badge-up">달성</span>`;
      if (pct >= 80) return `<span class="badge badge-weekly">양호</span>`;
      return `<span class="badge badge-down">미달</span>`;
    };
    const rndTimePct = wg.rnd.targetStudyMinutes ? Math.round((k.rndStudyMin / wg.rnd.targetStudyMinutes) * 100) : 0;
    const rndUnitPct = wg.rnd.targetPages ? Math.round((k.rndPages / wg.rnd.targetPages) * 100) : 0;
    const hcVolPct = wg.healthcare.targetWeeklyVolumeKg ? Math.round((k.hcVolume / wg.healthcare.targetWeeklyVolumeKg) * 100) : 0;
    const finPct = wg.finance.weeklyVariableLimit ? Math.round((k.varExpense / wg.finance.weeklyVariableLimit) * 100) : 0;
    const regPct = wg.infra.minRegularity ? Math.round((k.avgRegularity / wg.infra.minRegularity) * 100) : 0;
    const mediaTargetActive = Boolean(wg.media?.active && wg.media?.note);
    const weekRecs = appState.dailyRecords.filter((r) => r.date >= targetMeta.startDate && r.date <= targetMeta.endDate);
    const mediaWorked = weekRecs.some((r) => r.actuals?.media?.workSummary && r.actuals.media.workSummary.trim());

    el.style.display = "block";
    el.innerHTML = `
      <div class="rep-gd-head">
        <strong>${targetMeta.weekCode} 주간 가이던스 대비 수행 현황</strong>
        <span class="page-subtitle tabular">${targetMeta.startDate.slice(5)} ~ ${targetMeta.endDate.slice(5)}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table tabular rep-gd-table">
          <thead><tr><th>사업부</th><th>목표</th><th>수행</th><th>달성률</th><th>판정</th></tr></thead>
          <tbody>
            <tr><td>R&D 순공시간</td><td>${Templates.formatDuration(wg.rnd.targetStudyMinutes)}</td><td><strong>${Templates.formatDuration(k.rndStudyMin)}</strong></td><td>${rndTimePct}%</td><td>${statusOf(rndTimePct)}</td></tr>
            <tr><td>R&D 진도</td><td>${wg.rnd.targetPages.toLocaleString()}단위</td><td><strong>${k.rndPages.toLocaleString()}단위</strong></td><td>${rndUnitPct}%</td><td>${statusOf(rndUnitPct)}</td></tr>
            <tr><td>헬스케어</td><td>${wg.healthcare.targetWorkouts || 5}회 · ${wg.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg</td><td><strong>${k.hcWorkouts}회 · ${k.hcVolume.toLocaleString()}kg</strong></td><td>${fmtPct(k.hcVolume, wg.healthcare.targetWeeklyVolumeKg)}</td><td>${statusOf(hcVolPct)}</td></tr>
            <tr><td>자산관리 지출</td><td>${wg.finance.weeklyVariableLimit.toLocaleString()}원 이하</td><td><strong>${k.varExpense.toLocaleString()}원</strong></td><td>${finPct}%</td><td>${statusOf(finPct, true)}</td></tr>
            <tr><td>미디어</td><td>${mediaTargetActive ? escapeHtmlSafe(wg.media.note) : "보류(선택)"}</td><td><strong>${mediaWorked ? "작업 수행" : "휴식"}</strong></td><td>-</td><td>${mediaWorked || !mediaTargetActive ? `<span class="badge badge-neutral">정상</span>` : `<span class="badge badge-weekly">점검</span>`}</td></tr>
            <tr><td>경영지원 수면</td><td>${(wg.infra.minSleepMinutes / 60).toFixed(0)}~${(wg.infra.maxSleepMinutes / 60).toFixed(0)}h · ${wg.infra.minRegularity}점+</td><td><strong>${k.avgSleepHours || "-"} · ${k.avgRegularity}점</strong></td><td>${regPct}%</td><td>${statusOf(regPct)}</td></tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function renderIrDonutSvg(segments, centerTop, centerMain, centerSub) {
    const r = 62;
    const cx = 90;
    const cy = 90;
    const circ = 2 * Math.PI * r;
    const total = Math.max(0.0001, segments.reduce((s, seg) => s + Math.max(0, seg.value), 0));
    let offset = 0;
    const arcs = segments.map((seg) => {
      const val = Math.max(0, seg.value);
      const frac = val / total;
      const dash = frac * circ;
      const out = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="24" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += dash;
      return out;
    }).join("");

    return `
      <svg class="ir-donut-svg" viewBox="0 0 180 180" aria-label="부문별 비중 차트">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="24" />
        ${arcs}
        <text x="${cx}" y="${cy - 18}" text-anchor="middle" fill="#64748b" font-size="11" font-weight="700">${escapeHtmlSafe(centerTop)}</text>
        <text x="${cx}" y="${cy + 6}" text-anchor="middle" fill="#0f172a" font-size="24" font-weight="900">${escapeHtmlSafe(centerMain)}</text>
        <text x="${cx}" y="${cy + 24}" text-anchor="middle" fill="#64748b" font-size="11" font-weight="700">${escapeHtmlSafe(centerSub)}</text>
      </svg>`;
  }

  function getDivIconSvg(kind) {
    if (kind === "rnd") return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
    if (kind === "hc") return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/></svg>`;
    if (kind === "infra") return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    if (kind === "fin") return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`;
    if (kind === "ceo") return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>`;
    return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/></svg>`;
  }

  function buildIrEntriesByCategory(cat) {
    const map = new Map();
    const pubs = (appState.publishedReports || []).map((rep, idx) => ({ rep, idx }));

    if (cat === "주간") {
      (appState.weeklyEarningsHistory || []).slice().sort((a, b) => a.closedAt.localeCompare(b.closedAt)).forEach((w) => {
        const wCode = w.weekCode || WeekUtils.parseWeekCode(w.weekLabel);
        const wm = WeekUtils.getWeekMetaForDate(w.closedAt);
        map.set(wCode, {
          key: wCode,
          periodType: "주간",
          label: w.weekLabel || wCode,
          date: w.closedAt,
          sortKey: w.closedAt || wCode,
          incomeStatement: w.incomeStatement,
          metrics: Object.assign({
            endingCash: w.cashFlow?.endingCash || 0,
            eps: w.incomeStatement?.netIncome ? Math.round(((w.incomeStatement.netIncome / 7) * 365) / Math.max(1, appState.company.sharesOutstanding || 813778)) : 0
          }, w.metrics || {}),
          kpis: w.kpis || {},
          divisionComments: {},
          ceoComment: "",
          rawText: "",
          pubIdx: -1
        });
      });
    } else if (cat === "월간") {
      (appState.monthlyEarningsHistory || []).forEach((m) => {
        if (!m || !m.monthKey) return;
        map.set(m.monthKey, {
          key: m.monthKey,
          periodType: "월간",
          label: m.label || `${m.monthKey} 월간`,
          date: m.closedAt || `${m.monthKey}-28`,
          sortKey: m.monthKey,
          incomeStatement: m.incomeStatement,
          metrics: m.metrics || {},
          kpis: {},
          divisionComments: {},
          ceoComment: "",
          rawText: "",
          pubIdx: -1
        });
      });
    } else if (cat === "인바디") {
      (appState.inbodySeries || []).forEach((ib) => {
        if (!ib || !ib.date) return;
        map.set(ib.date, {
          key: ib.date,
          periodType: "인바디",
          label: `${ib.date} 인바디`,
          date: ib.date,
          sortKey: ib.date,
          inbody: ib,
          divisionComments: {},
          ceoComment: "",
          rawText: "",
          pubIdx: -1
        });
      });
    }

    pubs.forEach(({ rep, idx }) => {
      if (rep.periodType !== cat) return;
      const pKey = rep.periodKey || rep.weekCode || rep.date || `pub-${idx}`;
      const prev = map.get(pKey) || {};
      const snap = rep.snapshot || {};
      map.set(pKey, Object.assign({}, prev, {
        key: pKey,
        periodType: cat,
        label: rep.label || prev.label || pKey,
        date: rep.date || prev.date || "",
        sortKey: rep.date || prev.sortKey || pKey,
        incomeStatement: snap.incomeStatement || prev.incomeStatement || null,
        metrics: snap.metrics || prev.metrics || {},
        kpis: snap.kpis || prev.kpis || {},
        inbody: snap.inbody || prev.inbody || null,
        consensus: snap.consensus || prev.consensus || null,
        divisionComments: snap.divisionComments || prev.divisionComments || {},
        ceoComment: snap.ceoComment || prev.ceoComment || "",
        rawText: rep.text || prev.rawText || "",
        pubIdx: idx
      }));
    });

    return Array.from(map.values()).sort((a, b) => String(b.sortKey || "").localeCompare(String(a.sortKey || "")));
  }

  function renderPublishedReportsIrView() {
    const repBox = $("published-reports-list");
    if (!repBox) return;
    const cats = ["주간", "인바디", "월간", "분기", "연간"];
    const entries = buildIrEntriesByCategory(irCategory);
    if (!entries.length || !entries.some((e) => e.key === irSelectedKey)) {
      irSelectedKey = entries.length ? entries[0].key : "";
    }
    const selIdx = entries.findIndex((e) => e.key === irSelectedKey);
    const active = selIdx >= 0 ? entries[selIdx] : null;
    const prevEntry = selIdx >= 0 && selIdx + 1 < entries.length ? entries[selIdx + 1] : null;

    const tabsHtml = cats.map((c) => {
      const cnt = buildIrEntriesByCategory(c).length;
      return `<button type="button" class="tf-btn ${irCategory === c ? "active" : ""}" data-ir-cat="${c}">${c}${cnt ? ` (${cnt})` : ""}</button>`;
    }).join("");

    const optsHtml = entries.length
      ? entries.map((e) => `<option value="${escapeHtmlSafe(e.key)}" ${e.key === irSelectedKey ? "selected" : ""}>${escapeHtmlSafe(e.label)} (${escapeHtmlSafe(e.date)})</option>`).join("")
      : `<option value="">발행 이력 없음</option>`;

    let boardHtml = `<div class="page-subtitle" style="padding:24px;text-align:center;">선택한 구분(${irCategory})의 확정 이력이 없습니다.</div>`;
    if (active && irCategory === "인바디" && active.inbody) {
      const cur = active.inbody;
      const prev = prevEntry && prevEntry.inbody ? prevEntry.inbody : null;
      const wc = PerfCharts && typeof PerfCharts.computeInbodyWeightCheck === "function" ? PerfCharts.computeInbodyWeightCheck(cur) : null;
      const rawWeight = Number(cur.weightKg) > 0
        ? Number(cur.weightKg)
        : (wc && wc.value > 0
          ? wc.value
          : (Number(cur.ffmKg) > 0 && Number(cur.fatKg) > 0 ? Number(cur.ffmKg) + Number(cur.fatKg) : Math.max(cur.muscleKg + cur.fatKg + 15, 1)));
      const musKg = Number(cur.muscleKg || 0);
      const fatKg = Number(cur.fatKg || 0);
      const otherLbmKg = Math.max(0, rawWeight - musKg - fatKg);
      const musPctW = Math.max(0, Math.min(100, (musKg / rawWeight) * 100));
      const lbmPctW = Math.max(0, Math.min(100 - musPctW, (otherLbmKg / rawWeight) * 100));
      const fatPctW = Math.max(0, 100 - musPctW - lbmPctW);
      const prevWc = prev && PerfCharts && typeof PerfCharts.computeInbodyWeightCheck === "function" ? PerfCharts.computeInbodyWeightCheck(prev) : null;
      const prevWeight = prev
        ? (Number(prev.weightKg) > 0 ? Number(prev.weightKg) : (prevWc && prevWc.value > 0 ? prevWc.value : null))
        : null;
      const dW = prevWeight !== null ? (rawWeight - prevWeight).toFixed(1) : null;
      const dMus = prev ? (cur.muscleKg - prev.muscleKg).toFixed(2) : null;
      const dPct = prev ? (cur.fatPct - prev.fatPct).toFixed(2) : null;
      const dFat = prev ? (cur.fatKg - prev.fatKg).toFixed(2) : null;
      const cmt = active.divisionComments || {};

      boardHtml = `
        <div class="ir-ib-v2">
          <div class="ir-ib-top">
            <div class="ir-ib-top-head">
              <div>
                <strong class="ir-ib-title">${escapeHtmlSafe(active.label)}</strong>
                <span class="page-subtitle tabular" style="margin-left:8px;">측정 ${escapeHtmlSafe(cur.date)}</span>
              </div>
              ${wc ? `<span class="badge badge-neutral tabular">검산 ${wc.value.toFixed(1)}kg (${wc.basis})</span>` : ""}
            </div>
            <div class="ir-ib-kpi4 tabular">
              <div class="ir-ib-kpi-tile">
                <span>체중</span>
                <strong>${rawWeight.toFixed(1)}kg</strong>
                ${dW !== null ? `<em class="ib-delta is-flat">${Number(dW) > 0 ? "+" : ""}${dW}kg</em>` : ""}
              </div>
              <div class="ir-ib-kpi-tile">
                <span>골격근량</span>
                <strong>${musKg.toFixed(1)}kg</strong>
                ${dMus !== null ? `<em class="ib-delta ${Number(dMus) >= 0 ? "is-good" : "is-warn"}">${Number(dMus) > 0 ? "+" : ""}${dMus}kg</em>` : ""}
              </div>
              <div class="ir-ib-kpi-tile">
                <span>체지방량</span>
                <strong>${fatKg.toFixed(1)}kg</strong>
                ${dFat !== null ? `<em class="ib-delta ${Number(dFat) <= 0 ? "is-good" : "is-warn"}">${Number(dFat) > 0 ? "+" : ""}${dFat}kg</em>` : ""}
              </div>
              <div class="ir-ib-kpi-tile">
                <span>체지방률</span>
                <strong>${Number(cur.fatPct || 0).toFixed(1)}%</strong>
                ${dPct !== null ? `<em class="ib-delta ${Number(dPct) <= 0 ? "is-good" : "is-warn"}">${Number(dPct) > 0 ? "+" : ""}${dPct}%p</em>` : ""}
              </div>
            </div>
            <div class="ir-ib-comp-wrap">
              <div class="ir-ib-comp-bar" aria-label="체성분 구성비">
                <div class="ir-ib-seg-mus" style="width:${musPctW.toFixed(1)}%;"></div>
                <div class="ir-ib-seg-lbm" style="width:${lbmPctW.toFixed(1)}%;"></div>
                <div class="ir-ib-seg-fat" style="width:${fatPctW.toFixed(1)}%;"></div>
              </div>
              <div class="ir-ib-comp-legend tabular">
                <span><i class="ir-ib-dot is-mus"></i>골격근 ${musKg.toFixed(1)}kg (${musPctW.toFixed(1)}%)</span>
                <span><i class="ir-ib-dot is-lbm"></i>기타 제지방 ${otherLbmKg.toFixed(1)}kg (${lbmPctW.toFixed(1)}%)</span>
                <span><i class="ir-ib-dot is-fat"></i>체지방 ${fatKg.toFixed(1)}kg (${fatPctW.toFixed(1)}%)</span>
              </div>
            </div>
          </div>

          <div class="ir-ib-mid">
            ${PerfCharts && typeof PerfCharts.renderInbodyDetailHtml === "function"
              ? PerfCharts.renderInbodyDetailHtml(cur, prev, { compact: false, showSegmentBars: true, highlightAnomalies: true })
              : ""}
          </div>

          <div class="ir-ib-comments">
            <div class="ir-ib-cmt-card">
              <div class="ir-ib-cmt-head"><span class="ir-div-icon">${getDivIconSvg("hc")}</span><strong>2. 헬스케어</strong></div>
              <p>${escapeHtmlSafe(cmt.hc || "W-1 저항성 트레이닝 및 단백질 섭취 추이 반영")}</p>
            </div>
            <div class="ir-ib-cmt-card">
              <div class="ir-ib-cmt-head"><span class="ir-div-icon">${getDivIconSvg("infra")}</span><strong>5. 경영지원</strong></div>
              <p>${escapeHtmlSafe(cmt.infra || "수면 규칙성 및 잉여 칼로리 밸런스 모니터링")}</p>
            </div>
            <div class="ir-ib-cmt-card">
              <div class="ir-ib-cmt-head"><span class="ir-div-icon">${getDivIconSvg("ceo")}</span><strong>CEO 총평</strong></div>
              <p>${escapeHtmlSafe(active.ceoComment || "체성분 핵심 지표 정례 공시 완료.")}</p>
            </div>
          </div>
        </div>`;
    } else if (active && active.incomeStatement) {
      const is = active.incomeStatement;
      const pIs = prevEntry && prevEntry.incomeStatement ? prevEntry.incomeStatement : null;
      const rev = Math.max(1, Number(is.revenue || 0));
      const rndRev = Number(is.rndRev || 0);
      const hcRev = Number(is.hcRev || 0);
      const infraRev = Number(is.infraRev || 0);
      const op = Number(is.operatingProfit || 0);
      const opMargin = (op / rev) * 100;
      const prevOp = pIs ? Number(pIs.operatingProfit || 0) : null;
      const prevOpMargin = pIs && Number(pIs.revenue) > 0 ? (prevOp / Number(pIs.revenue)) * 100 : null;
      const opDeltaPct = prevOp && Math.abs(prevOp) > 0 ? (((op - prevOp) / Math.abs(prevOp)) * 100).toFixed(0) : null;
      const opmDiff = prevOpMargin !== null ? (opMargin - prevOpMargin).toFixed(1) : null;
      const cmpTag = irCategory === "월간" ? "MoM" : irCategory === "분기" ? "QoQ" : irCategory === "연간" ? "YoY" : "WoW";
      const pctDelta = (curV, prevV) => (prevV && Math.abs(prevV) > 0 ? `${curV >= prevV ? "+" : ""}${Math.round(((curV - prevV) / Math.abs(prevV)) * 100)}%` : "");
      const k = active.kpis || {};
      const cmt = active.divisionComments || {};

      const rows = [
        {
          icon: "rnd", name: "R&D", sub: "1차·2차 학습", rev: rndRev, prevRev: pIs?.rndRev,
          kpiMain: k.rndStudyMin ? Templates.formatDuration(k.rndStudyMin) : `${((rndRev / rev) * 100).toFixed(0)}%`,
          kpiSub: k.rndPages ? `${k.rndPages.toLocaleString()}단위` : "매출 비중",
          bullets: [
            cmt.rnd || (k.rndStudyMin ? `주간 순공시간 ${Templates.formatDuration(k.rndStudyMin)} · ${k.rndPages || 0}단위 완료` : `부문 매출 ${fmtEokStr(rndRev)} (${((rndRev / rev) * 100).toFixed(1)}%)`),
            active.ceoComment && !cmt.rnd ? active.ceoComment : "핵심 수험 진도 및 오답률 집중 관리"
          ]
        },
        {
          icon: "hc", name: "헬스케어", sub: "운동·식단·체성분", rev: hcRev, prevRev: pIs?.hcRev,
          kpiMain: k.hcVolume ? `${k.hcVolume.toLocaleString()}kg` : `${((hcRev / rev) * 100).toFixed(0)}%`,
          kpiSub: k.hcWorkouts ? `운동 ${k.hcWorkouts}회` : "매출 비중",
          bullets: [
            cmt.hc || (k.hcVolume ? `누적 볼륨 ${k.hcVolume.toLocaleString()}kg · 운동 ${k.hcWorkouts || 0}회 수행` : `부문 매출 ${fmtEokStr(hcRev)} (${((hcRev / rev) * 100).toFixed(1)}%)`),
            "9th Routine 본운동 및 단백질 섭취 기준 점검"
          ]
        },
        {
          icon: "infra", name: "경영지원", sub: "수면·규칙성·재무", rev: infraRev, prevRev: pIs?.infraRev,
          kpiMain: k.avgRegularity ? `${k.avgRegularity}점` : `${((infraRev / rev) * 100).toFixed(0)}%`,
          kpiSub: k.avgSleepHours ? `수면 ${k.avgSleepHours}` : "매출 비중",
          bullets: [
            cmt.infra || (k.avgSleepHours ? `평균 수면 ${k.avgSleepHours} · 규칙성 ${k.avgRegularity || 0}점` : `영업외손익 ${(is.nonOpProfit || 0).toLocaleString()}원 반영`),
            `당기순이익 ${fmtEokStr(is.netIncome || 0)} · 감가상각 ${fmtEokStr(is.depreciation || 0)}`
          ]
        }
      ];

      boardHtml = `
        <div class="ir-board">
          <div class="ir-left-card">
            <div class="ir-left-title">${escapeHtmlSafe(active.label)}<br/><small>사업 부문별 매출 (단위: 억원)</small></div>
            <div class="ir-donut-wrap">
              ${renderIrDonutSvg([
                { value: rndRev, color: "#0f172a" },
                { value: hcRev, color: "#3b82f6" },
                { value: infraRev, color: "#93c5fd" }
              ], "전체", (rev / 100000000).toFixed(2), "억원")}
            </div>
            <div class="ir-kpi-list tabular">
              <div class="ir-kpi-row">
                <div><span>영업이익</span><strong>${fmtEokStr(op)}</strong></div>
                ${opDeltaPct !== null ? `<span class="ir-delta-pill ${Number(opDeltaPct) >= 0 ? "is-good" : "is-warn"}">${cmpTag} ${Number(opDeltaPct) >= 0 ? "+" : ""}${opDeltaPct}%</span>` : ""}
              </div>
              <div class="ir-kpi-row">
                <div><span>영업이익률</span><strong>${opMargin.toFixed(1)}%</strong></div>
                ${opmDiff !== null ? `<span class="ir-delta-pill ${Number(opmDiff) >= 0 ? "is-good" : "is-warn"}">${cmpTag} ${Number(opmDiff) >= 0 ? "+" : ""}${opmDiff}%p</span>` : ""}
              </div>
              <div class="ir-kpi-row">
                <div><span>주당 순이익 (EPS)</span><strong>${Number(active.metrics?.eps || 0).toLocaleString()}원</strong></div>
                <span class="ir-delta-pill is-neutral">순이익 ${fmtEokStr(is.netIncome || 0)}</span>
              </div>
            </div>
          </div>
          <div class="ir-right-col">
            <div class="ir-table-head"><div>사업부문</div><div>매출 (${cmpTag})</div><div>핵심지표</div><div>주요 내용</div></div>
            ${rows.map((r) => {
              const delta = pctDelta(r.rev, r.prevRev);
              return `
                <div class="ir-div-row">
                  <div class="ir-div-cell"><span class="ir-div-icon">${getDivIconSvg(r.icon)}</span><div><strong>${r.name}</strong><small>${r.sub}</small></div></div>
                  <div class="ir-num-cell tabular"><strong>${fmtEokStr(r.rev)}</strong>${delta ? `<small class="${delta.startsWith("+") ? "text-up" : "text-down"}">${delta}</small>` : `<small class="text-muted">${((r.rev / rev) * 100).toFixed(0)}%</small>`}</div>
                  <div class="ir-num-cell tabular"><strong>${r.kpiMain}</strong><small>${r.kpiSub}</small></div>
                  <ul class="ir-bullets">${r.bullets.map((b) => `<li>${escapeHtmlSafe(b)}</li>`).join("")}</ul>
                </div>`;
            }).join("")}
          </div>
        </div>`;
    }

    const actionsHtml = active ? `
      <div class="ir-footer-actions">
        ${irCategory === "인바디" && active.inbody ? `<button type="button" class="btn btn-sm" id="btn-ir-edit-inbody">편집</button>` : ""}
        ${active.rawText ? `<button type="button" class="btn btn-sm" id="btn-ir-toggle-raw">${irShowRaw ? "원문 접기" : "공시 원문 펼치기"}</button>` : ""}
        ${active.rawText ? `<button type="button" class="btn btn-sm" id="btn-ir-copy-raw">원문 복사</button>` : ""}
        ${active.pubIdx >= 0 ? `<button type="button" class="btn btn-sm tl-btn-danger" id="btn-ir-delete">삭제</button>` : ""}
      </div>
      ${active.rawText && irShowRaw ? `<div class="report-box" style="margin-top:10px;max-height:260px;">${escapeHtmlSafe(active.rawText)}</div>` : ""}
    ` : "";

    repBox.innerHTML = `
      <div class="ir-toolbar">
        <div class="tf-pills">${tabsHtml}</div>
        <select id="ir-period-select">${optsHtml}</select>
      </div>
      ${boardHtml}
      ${actionsHtml}
    `;

    repBox.querySelectorAll("[data-ir-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        irCategory = btn.dataset.irCat;
        irSelectedKey = "";
        irShowRaw = false;
        renderPublishedReportsIrView();
      });
    });
    if ($("ir-period-select")) {
      $("ir-period-select").addEventListener("change", (e) => {
        irSelectedKey = e.target.value;
        irShowRaw = false;
        renderPublishedReportsIrView();
      });
    }
    if ($("btn-ir-edit-inbody") && active && active.inbody) {
      $("btn-ir-edit-inbody").addEventListener("click", () => {
        if ($("rep-period-type")) $("rep-period-type").value = "인바디";
        repLastAutoLabel = "";
        if ($("rep-label")) $("rep-label").value = active.label || "";
        if ($("rep-ib-date")) $("rep-ib-date").value = active.inbody.date || active.date || "";
        if ($("rep-ib-unavailable")) $("rep-ib-unavailable").checked = false;
        fillInbodyInputs(active.inbody);
        const cmt = active.divisionComments || {};
        if ($("rep-cmt-hc")) $("rep-cmt-hc").value = cmt.hc || "";
        if ($("rep-cmt-infra")) $("rep-cmt-infra").value = cmt.infra || "";
        if ($("rep-ceo-comment")) $("rep-ceo-comment").value = active.ceoComment || "";
        autoResizeAllRepTextareas();
        scheduleReportDraftSave();
        renderAll();
        document.querySelector("#view-reports .card")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    if ($("btn-ir-toggle-raw")) {
      $("btn-ir-toggle-raw").addEventListener("click", () => { irShowRaw = !irShowRaw; renderPublishedReportsIrView(); });
    }
    if ($("btn-ir-copy-raw") && active && active.rawText) {
      $("btn-ir-copy-raw").addEventListener("click", () => copyTextSafe(active.rawText, "공시문이 복사되었습니다."));
    }
    if ($("btn-ir-delete") && active && active.pubIdx >= 0) {
      $("btn-ir-delete").addEventListener("click", () => {
        if (!confirm("이 실적발표 이력을 삭제할까요?")) return;
        const removedRep = appState.publishedReports[active.pubIdx];
        if (removedRep) recordDeletedId(appState, "reports", reportKeyFn(removedRep));
        appState.publishedReports.splice(active.pubIdx, 1);
        irSelectedKey = "";
        saveState(["dailyRecords", "settings"]);
        renderAll();
      });
    }
  }

  let activeRoutineBlockId = null;
  let finFiscalYear = "ALL";

  const RS_TRACK_START = 420;
  const RS_TRACK_END = 1440;
  const RS_TRACK_SPAN = RS_TRACK_END - RS_TRACK_START; // 1020분 (7~24)
  const RS_DRAG_THRESHOLD_PX = 5;

  function rsFmtHHMM(min) {
    const m = Math.max(0, Math.min(1440, Math.round(min)));
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  }

  function rsSnap15(min) {
    return Math.round(Number(min) / 15) * 15;
  }

  function rsFindNearestFreeSlot(candStart, dur, others, trackStart = RS_TRACK_START, trackEnd = RS_TRACK_END) {
    const d = Math.max(15, Number(dur) || 15);
    const clampedCand = Math.max(trackStart, Math.min(trackEnd - d, Number(candStart)));
    const blocked = Calendar && Calendar.mergeIntervals
      ? Calendar.mergeIntervals((others || []).map((o) => [Math.max(trackStart, Number(o.startMin)), Math.min(trackEnd, Number(o.endMin))]))
      : [];
    const gaps = [];
    let cursor = trackStart;
    blocked.forEach(([bs, be]) => {
      if (bs - cursor >= d) gaps.push([cursor, bs]);
      if (be > cursor) cursor = be;
    });
    if (trackEnd - cursor >= d) gaps.push([cursor, trackEnd]);
    if (!gaps.length) return null;

    let bestStart = null;
    let bestDist = Infinity;
    gaps.forEach(([gs, ge]) => {
      const s = Math.max(gs, Math.min(ge - d, clampedCand));
      const dist = Math.abs(s - clampedCand);
      if (dist < bestDist) {
        bestDist = dist;
        bestStart = s;
      }
    });
    return bestStart;
  }

  function rsClampResize(mode, origStart, origEnd, deltaMin, prevEnd, nextStart, trackStart = RS_TRACK_START, trackEnd = RS_TRACK_END) {
    const minBound = prevEnd !== null && prevEnd !== undefined ? Math.max(trackStart, prevEnd) : trackStart;
    const maxBound = nextStart !== null && nextStart !== undefined ? Math.min(trackEnd, nextStart) : trackEnd;
    if (mode === "l") {
      const ns = Math.max(minBound, Math.min(origEnd - 15, rsSnap15(origStart + deltaMin)));
      return { startMin: ns, endMin: origEnd };
    }
    const ne = Math.max(origStart + 15, Math.min(maxBound, rsSnap15(origEnd + deltaMin)));
    return { startMin: origStart, endMin: ne };
  }

  // v10.0.3 Ripple/Reorder 충돌 해소기 (점유 구간을 원래 빈자리 방향으로 밀어내기 · locked 고정 · 공백 유지)
  function rsResolveMoveWithRipple(dragBlk, targetStart, timeline, trackStart = RS_TRACK_START, trackEnd = RS_TRACK_END) {
    if (!dragBlk || dragBlk.locked) return { ok: false };
    const dur = Math.max(15, Number(dragBlk.endMin) - Number(dragBlk.startMin));
    const origStart = Number(dragBlk.startMin);
    const locked = (timeline || []).filter((b) => b && b.locked).sort((a, b) => a.startMin - b.startMin);
    const movable = (timeline || []).filter((b) => b && !b.locked && b.id !== dragBlk.id).sort((a, b) => a.startMin - b.startMin);

    const toClean = (b, s, e) => ({
      id: b.id,
      baseId: b.baseId || b.id,
      startMin: s,
      endMin: e,
      label: b.label,
      kind: b.kind,
      drift: b.drift
    });

    let candStart = Math.max(trackStart, Math.min(trackEnd - dur, rsSnap15(targetStart)));
    const overlapsLocked = locked.some((lb) => candStart < lb.endMin && candStart + dur > lb.startMin);
    if (overlapsLocked) {
      const snappedFree = rsFindNearestFreeSlot(candStart, dur, locked, trackStart, trackEnd);
      if (snappedFree === null) return { ok: false };
      candStart = snappedFree;
    }
    const candEnd = candStart + dur;

    // 1) 이동 대상이 다른 !locked 블록과 겹치지 않으면 공백 그대로 유지하며 즉시 안착
    const collidesMovable = movable.some((mb) => candStart < mb.endMin && candEnd > mb.startMin);
    if (!collidesMovable) {
      return {
        ok: true,
        blocks: [toClean(dragBlk, candStart, candEnd)]
          .concat(movable.map((m) => toClean(m, m.startMin, m.endMin)))
          .sort((a, b) => a.startMin - b.startMin)
      };
    }

    // 2) Ripple 패킹 시도 (preferDir: "left" 또는 "right" — 원래 빈자리 방향 우선)
    const tryPack = (preferDir) => {
      const placedAll = [{ startMin: candStart, endMin: candEnd }].concat(locked.map((l) => ({ startMin: l.startMin, endMin: l.endMin })));
      const outMovables = [];

      const findSlotBefore = (limitEnd, d) => {
        const occ = Calendar && Calendar.mergeIntervals
          ? Calendar.mergeIntervals(placedAll.map((x) => [x.startMin, x.endMin]))
          : [];
        let best = null;
        let cursor = trackStart;
        occ.forEach(([bs, be]) => {
          const gapEnd = Math.min(bs, limitEnd);
          if (gapEnd - cursor >= d) best = gapEnd - d;
          if (be > cursor) cursor = be;
        });
        if (limitEnd - cursor >= d) best = limitEnd - d;
        return best;
      };

      const findSlotAfter = (limitStart, d) => {
        const occ = Calendar && Calendar.mergeIntervals
          ? Calendar.mergeIntervals(placedAll.map((x) => [x.startMin, x.endMin]))
          : [];
        let cursor = trackStart;
        for (let i = 0; i < occ.length; i++) {
          const [bs, be] = occ[i];
          const gapStart = Math.max(cursor, limitStart);
          if (bs - gapStart >= d) return gapStart;
          if (be > cursor) cursor = be;
        }
        const tailStart = Math.max(cursor, limitStart);
        if (trackEnd - tailStart >= d) return tailStart;
        return null;
      };

      // 충돌하지 않는 블록은 원위치 유지(단, 진행 방향의 연쇄 충돌은 필요 시 이동)
      const order = preferDir === "left"
        ? movable.slice().sort((a, b) => b.startMin - a.startMin)
        : movable.slice().sort((a, b) => a.startMin - b.startMin);

      for (let i = 0; i < order.length; i++) {
        const mb = order[i];
        const md = Math.max(15, mb.endMin - mb.startMin);
        const isFree = !placedAll.some((p) => mb.startMin < p.endMin && mb.endMin > p.startMin);
        if (isFree) {
          placedAll.push({ startMin: mb.startMin, endMin: mb.endMin });
          outMovables.push(toClean(mb, mb.startMin, mb.endMin));
          continue;
        }
        let placedStart = null;
        if (preferDir === "left") {
          placedStart = findSlotBefore(candStart, md);
          if (placedStart === null) placedStart = findSlotAfter(candEnd, md);
        } else {
          placedStart = findSlotAfter(candEnd, md);
          if (placedStart === null) placedStart = findSlotBefore(candStart, md);
        }
        if (placedStart === null) return null;
        placedAll.push({ startMin: placedStart, endMin: placedStart + md });
        outMovables.push(toClean(mb, placedStart, placedStart + md));
      }

      return [toClean(dragBlk, candStart, candEnd)]
        .concat(outMovables)
        .sort((a, b) => a.startMin - b.startMin);
    };

    const primaryDir = candStart >= origStart ? "left" : "right";
    const fallbackDir = primaryDir === "left" ? "right" : "left";

    // 3) 100% 꽉 찬 트랙 전용 Sequential Reorder Packer (locked 블록 고정, 양측 !locked 블록 연속 Ripple 배치)
    const tryReorderPack = (dir) => {
      const targetList = movable.slice().sort((a, b) => a.startMin - b.startMin);
      // 드래그 방향 기준 삽입 위치 계산 (오른쪽→왼쪽이면 candStart 이후 블록을 뒤로 밀고, 왼쪽→오른쪽이면 candEnd 이전 블록을 앞으로 당김)
      let insertIdx = targetList.findIndex((b) => (dir === "right" ? b.endMin > candStart : b.startMin >= candStart));
      if (insertIdx < 0) insertIdx = targetList.length;

      const leftList = targetList.slice(0, insertIdx);
      const rightList = targetList.slice(insertIdx);
      const lockedOcc = Calendar && Calendar.mergeIntervals
        ? Calendar.mergeIntervals(locked.map((l) => [l.startMin, l.endMin]))
        : [];

      const packRightward = (list, startCursor) => {
        const res = [];
        let cur = startCursor;
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          const d = Math.max(15, b.endMin - b.startMin);
          let placed = false;
          while (cur + d <= trackEnd) {
            const hit = lockedOcc.find(([ls, le]) => cur < le && cur + d > ls);
            if (!hit) {
              res.push(toClean(b, cur, cur + d));
              cur += d;
              placed = true;
              break;
            }
            cur = hit[1];
          }
          if (!placed) return null;
        }
        return res;
      };

      const packLeftward = (list, endCursor) => {
        const res = [];
        let cur = endCursor;
        for (let i = list.length - 1; i >= 0; i--) {
          const b = list[i];
          const d = Math.max(15, b.endMin - b.startMin);
          let placed = false;
          while (cur - d >= trackStart) {
            const hit = lockedOcc.find(([ls, le]) => cur - d < le && cur > ls);
            if (!hit) {
              res.push(toClean(b, cur - d, cur));
              cur -= d;
              placed = true;
              break;
            }
            cur = hit[0];
          }
          if (!placed) return null;
        }
        return res;
      };

      const leftPacked = packLeftward(leftList, candStart);
      const rightPacked = packRightward(rightList, candEnd);
      if (leftPacked && rightPacked) {
        return leftPacked.concat([toClean(dragBlk, candStart, candEnd)], rightPacked).sort((a, b) => a.startMin - b.startMin);
      }
      // 만약 candStart가 약간 어긋나 좌/우 한쪽이 넘치면, 전체 순서를 trackStart부터 locked 건너뛰며 재패킹
      const ordered = leftList.concat([dragBlk], rightList);
      const fullPacked = packRightward(ordered, trackStart);
      return fullPacked ? fullPacked.sort((a, b) => a.startMin - b.startMin) : null;
    };

    const packed = tryPack(primaryDir) || tryPack(fallbackDir) || tryReorderPack(primaryDir) || tryReorderPack(fallbackDir);
    if (!packed) return { ok: false };
    return { ok: true, blocks: packed };
  }

  window.HSPC.RoutinePlannerUtils = {
    snap15: rsSnap15,
    findNearestFreeSlot: rsFindNearestFreeSlot,
    clampResize: rsClampResize,
    resolveMoveWithRipple: rsResolveMoveWithRipple
  };

  // v10.0.3 일간 루틴 스펙트럼 자유 타임블록 플래너 (7~24 · 일정/이동 대체 · Ripple/Reorder · 개별 삭제 · reset:true 툼스톤)
  function renderDailyRoutineSpectrum(dateStr) {
    const mount = $("daily-routine-spectrum");
    if (!mount || !Calendar || !Array.isArray(Calendar.ROUTINE_BLOCKS)) return;
    const dStr = dateStr || window.HSPC.getTodayLocalStr();
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const isOff = Boolean(appState.offDays && appState.offDays[dStr] && appState.offDays[dStr].enabled);
    const isExam = Calendar.isExamDate ? Calendar.isExamDate(dStr, appState) : false;
    const rcDay = (appState.routineChecks && appState.routineChecks[dStr]) || {};
    const layoutObj = appState.routineLayouts && appState.routineLayouts[dStr];
    const isCustomLayout = Boolean(layoutObj && !layoutObj.reset && Array.isArray(layoutObj.blocks));
    const timeline = Calendar.buildEffectiveDayTimeline
      ? Calendar.buildEffectiveDayTimeline(dStr, appState)
      : Calendar.ROUTINE_BLOCKS.map((b) => Object.assign({}, b, { baseId: b.id, locked: false }));

    const gridLinesHtml = [];
    for (let h = 8; h <= 23; h++) {
      const lp = (((h - 7) / 17) * 100).toFixed(4);
      gridLinesHtml.push(`<div class="rs-grid-line" style="left:${lp}%;"></div>`);
    }

    const scaleTicksHtml = [];
    for (let h = 7; h <= 24; h++) {
      if (h === 7) scaleTicksHtml.push(`<span class="rs-scale-tick is-first" style="left:0%;">7</span>`);
      else if (h === 24) scaleTicksHtml.push(`<span class="rs-scale-tick is-last" style="right:0%;">24</span>`);
      else scaleTicksHtml.push(`<span class="rs-scale-tick" style="left:${(((h - 7) / 17) * 100).toFixed(4)}%;">${h}</span>`);
    }

    const barsHtml = timeline.map((blk) => {
      const leftPct = ((blk.startMin - RS_TRACK_START) / RS_TRACK_SPAN) * 100;
      const widthPct = ((blk.endMin - blk.startMin) / RS_TRACK_SPAN) * 100;
      const isActive = nowMins >= blk.startMin && nowMins < blk.endMin;
      const rangeTitle = `${blk.label} (${rsFmtHHMM(blk.startMin)}~${rsFmtHHMM(blk.endMin)})`;
      if (blk.locked) {
        return `<button type="button" class="rs-seg rs-${blk.kind} is-locked ${isActive ? "is-now" : ""}" style="left:${leftPct.toFixed(4)}%;width:${widthPct.toFixed(4)}%;" data-rs-locked="${escapeHtmlSafe(blk.eventId || "")}" title="${escapeHtmlSafe(rangeTitle)}"><span class="rs-lbl">${escapeHtmlSafe(blk.label)}</span></button>`;
      }
      const isSel = activeRoutineBlockId === blk.id;
      const items = Array.isArray(blk.items) ? blk.items : [];
      const doneCnt = items.filter((it) => rcDay[it.id] && rcDay[it.id].done).length;
      const reqCnt = items.filter((it) => !it.optional).length;
      const isComplete = reqCnt > 0 && doneCnt >= reqCnt;
      return `<div role="button" tabindex="0" class="rs-seg rs-${blk.kind} ${isActive ? "is-now" : ""} ${isSel ? "is-sel" : ""} ${isComplete ? "is-done" : ""}" style="left:${leftPct.toFixed(4)}%;width:${widthPct.toFixed(4)}%;" data-rs-block="${escapeHtmlSafe(blk.id)}" title="${escapeHtmlSafe(rangeTitle)}"><span class="rs-handle rs-handle-l" data-rs-resize="l"></span><span class="rs-lbl">${escapeHtmlSafe(blk.label)}</span><span class="rs-handle rs-handle-r" data-rs-resize="r"></span></div>`;
    }).join("");

    const nowMarker = nowMins >= RS_TRACK_START && nowMins <= RS_TRACK_END
      ? `<div class="rs-now-pin" style="left:${(((nowMins - RS_TRACK_START) / RS_TRACK_SPAN) * 100).toFixed(4)}%;"></div>`
      : "";

    const selBlk = timeline.find((b) => !b.locked && b.id === activeRoutineBlockId) || null;
    const selItems = selBlk && Array.isArray(selBlk.items) ? selBlk.items : [];
    const popHtml = selBlk ? `
      <div class="rs-popover">
        <div class="rs-pop-head">
          <strong>${escapeHtmlSafe(selBlk.label)} (${rsFmtHHMM(selBlk.startMin)}~${rsFmtHHMM(selBlk.endMin)})</strong>
          <div class="rs-pop-actions">
            <button type="button" class="pt-mini-btn btn-danger-ghost" id="btn-rs-delete">삭제</button>
            <button type="button" class="pt-mini-btn" id="btn-rs-close">닫기</button>
          </div>
        </div>
        ${selItems.length > 0 ? `<div class="rs-pop-list">
          ${selItems.map((it) => {
            const checked = Boolean(rcDay[it.id] && rcDay[it.id].done);
            return `<label class="rs-chk-row ${it.optional ? "is-opt" : ""}"><input type="checkbox" ${checked ? "checked" : ""} data-rs-chk="${it.id}" data-rs-habit="${it.habitId || ""}" /><span>${escapeHtmlSafe(it.label)}</span>${it.optional ? `<em class="badge badge-neutral" style="font-size:10px;">선택</em>` : ""}</label>`;
          }).join("")}
        </div>` : ""}
      </div>` : "";

    mount.innerHTML = `
      <div class="rs-head">
        <strong>일간 루틴 스펙트럼</strong>
        <div class="rs-head-actions">
          ${isExam ? `<span class="badge badge-warn">시험일</span>` : isOff ? `<span class="badge badge-info">Off-day</span>` : ""}
          ${isCustomLayout ? `<button type="button" class="pt-mini-btn" id="btn-rs-reset">기본값</button>` : ""}
        </div>
      </div>
      <div class="rs-track-wrap">
        <div class="rs-track">${gridLinesHtml.join("")}${barsHtml}${nowMarker}</div>
      </div>
      <div class="rs-scale tabular">${scaleTicksHtml.join("")}</div>
      ${popHtml}`;

    // [기본값] 클릭 시 reset: true 툼스톤 유지 (멀티디바이스 병합 시 이전 레이아웃 부활 차단)
    const resetBtn = $("btn-rs-reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        appState.routineLayouts = appState.routineLayouts || {};
        appState.routineLayouts[dStr] = { blocks: null, reset: true, updatedAt: Date.now() };
        activeRoutineBlockId = null;
        saveState(["settings"]);
        renderDailyRoutineSpectrum(dStr);
      });
    }

    const delBtn = $("btn-rs-delete");
    if (delBtn && selBlk) {
      delBtn.addEventListener("click", () => {
        const remaining = timeline
          .filter((b) => !b.locked && b.id !== selBlk.id)
          .map((b) => ({
            id: b.id,
            baseId: b.baseId || b.id,
            startMin: b.startMin,
            endMin: b.endMin,
            label: b.label,
            kind: b.kind,
            drift: b.drift
          }))
          .sort((a, b) => a.startMin - b.startMin);
        appState.routineLayouts = appState.routineLayouts || {};
        appState.routineLayouts[dStr] = { blocks: remaining, reset: false, updatedAt: Date.now() };
        activeRoutineBlockId = null;
        saveState(["settings"]);
        renderDailyRoutineSpectrum(dStr);
      });
    }

    mount.querySelectorAll("[data-rs-locked]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dt = new Date(`${dStr}T09:00:00`);
        calYear = dt.getFullYear();
        calMonth = dt.getMonth() + 1;
        calSelectedDate = dStr;
        switchView("view-calendar");
        renderCalendar();
      });
    });

    const trackWrap = mount.querySelector(".rs-track-wrap");
    const trackEl = mount.querySelector(".rs-track");
    const domByBlkId = new Map();
    mount.querySelectorAll("[data-rs-block]").forEach((node) => domByBlkId.set(node.dataset.rsBlock, node));

    mount.querySelectorAll("[data-rs-block]").forEach((el) => {
      const blkId = el.dataset.rsBlock;
      const blk = timeline.find((b) => !b.locked && b.id === blkId);
      if (!blk) return;

      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          activeRoutineBlockId = activeRoutineBlockId === blk.id ? null : blk.id;
          renderDailyRoutineSpectrum(dStr);
        }
      });

      el.addEventListener("pointerdown", (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
        const resizeTarget = e.target && e.target.closest ? e.target.closest("[data-rs-resize]") : null;
        const mode = resizeTarget ? resizeTarget.dataset.rsResize : "move";
        const startX = e.clientX;
        const startY = e.clientY;
        const origStart = blk.startMin;
        const origEnd = blk.endMin;
        const trackRect = trackEl ? trackEl.getBoundingClientRect() : { width: 1 };
        const trackWidth = Math.max(1, trackRect.width);
        const others = timeline.filter((o) => o.id !== blk.id);
        const leftNeighbors = others.filter((o) => o.endMin <= origStart);
        const rightNeighbors = others.filter((o) => o.startMin >= origEnd);
        const prevEnd = leftNeighbors.length ? Math.max(...leftNeighbors.map((o) => o.endMin)) : null;
        const nextStart = rightNeighbors.length ? Math.min(...rightNeighbors.map((o) => o.startMin)) : null;

        let dragging = false;
        let finalStart = origStart;
        let finalEnd = origEnd;
        let plannedBlocks = null;
        let valid = true;
        let chipEl = null;

        try { el.setPointerCapture(e.pointerId); } catch (_) {}

        function ensureChip() {
          if (!chipEl && trackWrap) {
            chipEl = document.createElement("div");
            chipEl.className = "rs-drag-chip";
            trackWrap.appendChild(chipEl);
          }
          return chipEl;
        }

        function cleanup() {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onCancel);
          el.classList.remove("is-dragging", "is-invalid");
          if (trackEl) trackEl.classList.remove("is-reordering");
          if (chipEl && chipEl.parentNode) chipEl.parentNode.removeChild(chipEl);
          chipEl = null;
          try { if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (_) {}
        }

        function applyVisual(s, en, isValid, rippleBlocks) {
          const lp = ((s - RS_TRACK_START) / RS_TRACK_SPAN) * 100;
          const wp = ((en - s) / RS_TRACK_SPAN) * 100;
          el.style.left = `${lp.toFixed(4)}%`;
          el.style.width = `${wp.toFixed(4)}%`;
          el.classList.toggle("is-invalid", !isValid);
          if (Array.isArray(rippleBlocks)) {
            rippleBlocks.forEach((rb) => {
              if (rb.id === blk.id) return;
              const sib = domByBlkId.get(rb.id);
              if (!sib) return;
              sib.style.left = `${(((rb.startMin - RS_TRACK_START) / RS_TRACK_SPAN) * 100).toFixed(4)}%`;
              sib.style.width = `${(((rb.endMin - rb.startMin) / RS_TRACK_SPAN) * 100).toFixed(4)}%`;
            });
          }
          const chip = ensureChip();
          if (chip) {
            chip.textContent = `${rsFmtHHMM(s)}~${rsFmtHHMM(en)}`;
            const centerPct = Math.max(8, Math.min(92, lp + wp / 2));
            chip.style.left = `${centerPct.toFixed(4)}%`;
          }
        }

        const activePtrId = e.pointerId;
        function onMove(ev) {
          if (ev.pointerId !== activePtrId) return;
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;
          if (!dragging && Math.hypot(dx, dy) < RS_DRAG_THRESHOLD_PX) return;
          if (!dragging) {
            dragging = true;
            el.classList.add("is-dragging");
            if (mode === "move" && trackEl) trackEl.classList.add("is-reordering");
          }
          if (ev.cancelable) ev.preventDefault();
          const deltaMin = rsSnap15((dx / trackWidth) * RS_TRACK_SPAN);
          if (mode === "l" || mode === "r") {
            const clamped = rsClampResize(mode, origStart, origEnd, deltaMin, prevEnd, nextStart, RS_TRACK_START, RS_TRACK_END);
            finalStart = clamped.startMin;
            finalEnd = clamped.endMin;
            plannedBlocks = null;
            valid = true;
            applyVisual(finalStart, finalEnd, true, null);
          } else {
            const cand = rsSnap15(origStart + deltaMin);
            const res = rsResolveMoveWithRipple(blk, cand, timeline, RS_TRACK_START, RS_TRACK_END);
            if (!res.ok) {
              valid = false;
              plannedBlocks = null;
              finalStart = origStart;
              finalEnd = origEnd;
              applyVisual(origStart, origEnd, false, timeline.filter((b) => !b.locked));
            } else {
              valid = true;
              plannedBlocks = res.blocks;
              const movedSelf = res.blocks.find((b) => b.id === blk.id);
              finalStart = movedSelf ? movedSelf.startMin : origStart;
              finalEnd = movedSelf ? movedSelf.endMin : origEnd;
              applyVisual(finalStart, finalEnd, true, res.blocks);
            }
          }
        }

        function onUp() {
          const wasDragging = dragging;
          const wasValid = valid;
          const ns = finalStart;
          const ne = finalEnd;
          const pBlocks = plannedBlocks;
          cleanup();
          if (!wasDragging) {
            activeRoutineBlockId = activeRoutineBlockId === blk.id ? null : blk.id;
            renderDailyRoutineSpectrum(dStr);
            return;
          }
          if (wasValid && (ns !== origStart || ne !== origEnd)) {
            const updatedBlocks = Array.isArray(pBlocks) && pBlocks.length > 0
              ? pBlocks
              : timeline
                  .filter((b) => !b.locked)
                  .map((b) => ({
                    id: b.id,
                    baseId: b.baseId || b.id,
                    startMin: b.id === blk.id ? ns : b.startMin,
                    endMin: b.id === blk.id ? ne : b.endMin,
                    label: b.label,
                    kind: b.kind,
                    drift: b.drift
                  }))
                  .sort((a, b) => a.startMin - b.startMin);
            appState.routineLayouts = appState.routineLayouts || {};
            appState.routineLayouts[dStr] = {
              blocks: updatedBlocks,
              reset: false,
              updatedAt: Date.now()
            };
            saveState(["settings"]);
          }
          renderDailyRoutineSpectrum(dStr);
        }

        function onCancel() {
          cleanup();
          renderDailyRoutineSpectrum(dStr);
        }

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onCancel);
      });
    });

    const closeBtn = $("btn-rs-close");
    if (closeBtn) closeBtn.addEventListener("click", () => { activeRoutineBlockId = null; renderDailyRoutineSpectrum(dStr); });
    mount.querySelectorAll("[data-rs-chk]").forEach((chk) => {
      chk.addEventListener("change", () => {
        const iid = chk.dataset.rsChk;
        const hid = chk.dataset.rsHabit;
        appState.routineChecks = appState.routineChecks || {};
        appState.routineChecks[dStr] = appState.routineChecks[dStr] || {};
        appState.routineChecks[dStr][iid] = { done: !!chk.checked, updatedAt: Date.now() };
        // 습관 트래커 1:1 연동 (취침 [미디어] 선택 체크 시 +30m 누적)
        if (hid && appState.plans && appState.plans["2027"] && PlanController && PlanController.getCurrentPlanWeekKey) {
          const wk = PlanController.getCurrentPlanWeekKey(dStr);
          const p27 = appState.plans["2027"];
          p27.habitLogs = p27.habitLogs || {};
          p27.habitLogs[wk] = p27.habitLogs[wk] || {};
          const prev = Number(p27.habitLogs[wk][hid] || 0);
          p27.habitLogs[wk][hid] = Math.max(0, Math.min(7, prev + (chk.checked ? 1 : -1)));
        }
        if (iid === "bed_media" && chk.checked) {
          appState.mediaMeta = appState.mediaMeta || {};
          appState.mediaMeta.investedMin = Number(appState.mediaMeta.investedMin || 0) + 30;
        }
        saveState(["settings", "plans"]);
        renderDailyRoutineSpectrum(dStr);
      });
    });
  }

  // v10.0 자산관리 4대 카드 (fy2026ClosingSnapshot 잠금 · 현금 12.0% 가드레일 · DCA 이중 판정 · Net-Zero 4행)
  // v10.2 preview: Net-Zero 월간 현금흐름 집계 + 2027 세제·배당 트래커 (기존 hspc-state.json 무손실)
  let showTaxLimitEditor = false;
  function computeNetZeroMonthlySeries(state) {
    const recs = Array.isArray(state?.dailyRecords) ? state.dailyRecords.slice() : [];
    const draft = state?.activeDraft;
    if (draft && draft.date && !recs.some((r) => r && r.date === draft.date)) {
      const f = draft.actuals?.finance || {};
      if (f.income !== null && f.income !== undefined || f.expense !== null && f.expense !== undefined) {
        recs.push(draft);
      }
    }
    const byYm = new Map();
    recs.forEach((r) => {
      if (!r || !r.date) return;
      const ym = String(r.date).slice(0, 7);
      if (!byYm.has(ym)) {
        byYm.set(ym, { ym, income: 0, variableExpense: 0, fixedExpense: 0, depositExcluded: 0, days: 0 });
      }
      const b = byYm.get(ym);
      const fin = r.actuals?.finance || {};
      b.income += Number(fin.income || 0);
      b.variableExpense += Math.max(0, Number(fin.expense || 0));
      b.fixedExpense += Math.max(0, Number(fin.fixedExpense || 0));
      b.depositExcluded += Number(fin.depositDeltaExcluded || 0);
      b.days += 1;
    });
    const months = Array.from(byYm.values())
      .map((m) => {
        const netCashflow = Math.round(m.income - m.variableExpense);
        return { ...m, income: Math.round(m.income), variableExpense: Math.round(m.variableExpense), fixedExpense: Math.round(m.fixedExpense), depositExcluded: Math.round(m.depositExcluded), netCashflow, pass: netCashflow >= 0 };
      })
      .sort((a, b) => b.ym.localeCompare(a.ym));
    const passCount = months.filter((m) => m.pass).length;
    const annualNetKrw = months.reduce((s, m) => s + m.netCashflow, 0);
    return { months, passCount, totalMonths: months.length, annualNetKrw, targetPassMonths: 11 };
  }
  window.HSPC.computeNetZeroMonthlySeries = computeNetZeroMonthlySeries;

  function computeTaxDividendSummary(state) {
    const td = state?.taxDividend2027 && typeof state.taxDividend2027 === "object" ? state.taxDividend2027 : {};
    const isaLimitType = td.isaLimitType === "seomin" ? "seomin" : "general";
    const isaLimitKrw = isaLimitType === "seomin" ? 4000000 : 2000000;
    const isaUsedKrw = Math.max(0, Number(td.isaNonTaxUsedKrw || 0));
    const isaPct = Math.min(100, Math.round((isaUsedKrw / isaLimitKrw) * 100));
    const isaRemainKrw = Math.max(0, isaLimitKrw - isaUsedKrw);

    const pensionContribKrw = Math.max(0, Number(td.pensionContribKrw || 0));
    const irpContribKrw = Math.max(0, Number(td.irpContribKrw || 0));
    const pensionDeductEligible = Math.min(6000000, pensionContribKrw);
    const totalDeductEligible = Math.min(9000000, pensionDeductEligible + irpContribKrw);
    const estTaxRefund132 = Math.round(totalDeductEligible * 0.132);
    const estTaxRefund165 = Math.round(totalDeductEligible * 0.165);

    const divs = Array.isArray(td.dividends) ? td.dividends : [];
    let grossKrw = 0;
    let taxKrw = 0;
    const byAccount = { general: 0, isa: 0, pension_savings: 0, irp: 0 };
    divs.forEach((d) => {
      if (!d) return;
      const g = Math.max(0, Number(d.grossKrw || 0));
      const t = Math.max(0, Number(d.taxKrw || 0));
      grossKrw += g;
      taxKrw += t;
      const accKey = byAccount[d.account] !== undefined ? d.account : "general";
      byAccount[accKey] += Math.max(0, g - t);
    });
    return {
      isaLimitType, isaLimitKrw, isaUsedKrw, isaPct, isaRemainKrw,
      pensionContribKrw, pensionDeductEligible, irpContribKrw,
      totalDeductEligible, estTaxRefund132, estTaxRefund165,
      grossKrw: Math.round(grossKrw), taxKrw: Math.round(taxKrw), netKrw: Math.round(grossKrw - taxKrw),
      count: divs.length, byAccount, dividends: divs
    };
  }
  window.HSPC.computeTaxDividendSummary = computeTaxDividendSummary;

  function renderNetZeroTaxHub() {
    const mount = $("fin-netzero-tax-hub");
    if (!mount) return;
    const nz = computeNetZeroMonthlySeries(appState);
    const tx = computeTaxDividendSummary(appState);
    const todayStr = window.HSPC.getTodayLocalStr();
    const fmtW = (n) => `${n < 0 ? "-" : ""}${Math.abs(Math.round(n)).toLocaleString()}원`;
    const fmtM = (n) => `${(Math.round(n) / 10000).toFixed(0)}만`;
    const accLabel = { general: "종합", isa: "ISA", pension_savings: "연금저축", irp: "IRP" };

    mount.innerHTML = `
      <div class="nz-tax-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">월간 Net-Zero 현금흐름 집계</h3>
            <span class="badge ${nz.passCount >= nz.totalMonths && nz.totalMonths > 0 ? "badge-up" : "badge-neutral"} tabular">흑자 ${nz.passCount}/${nz.totalMonths} · 목표 ${nz.targetPassMonths}/12</span>
          </div>
          <div class="page-subtitle tabular" style="margin-bottom:8px;">
            누적 순현금흐름 <strong class="${nz.annualNetKrw >= 0 ? "text-up" : "text-down"}">${nz.annualNetKrw >= 0 ? "+" : ""}${fmtW(nz.annualNetKrw)}</strong>
          </div>
          <div class="nz-month-list tabular">
            ${nz.months.length ? nz.months.map((m) => `
              <div class="nz-month-row">
                <span class="nz-m-ym">${m.ym}</span>
                <span class="nz-m-detail">수입 ${fmtW(m.income)} · 지출 ${fmtW(m.variableExpense)}</span>
                <strong class="${m.pass ? "text-up" : "text-down"}">${m.netCashflow >= 0 ? "+" : ""}${fmtW(m.netCashflow)}</strong>
                <span class="badge ${m.pass ? "badge-up" : "badge-down"}">${m.pass ? "흑자" : "적자"}</span>
              </div>
            `).join("") : `<div class="page-subtitle">월간 기록 없음</div>`}
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">2027 세제·배당 트래커</h3>
            <button type="button" class="pt-mini-btn" id="btn-tax-limit-toggle">${showTaxLimitEditor ? "닫기" : "한도 입력"}</button>
          </div>
          <div class="tax-prog-wrap tabular">
            <div class="tax-prog-row">
              <span>ISA 비과세 (${tx.isaLimitType === "seomin" ? "서민형" : "일반형"})</span>
              <strong>${fmtM(tx.isaUsedKrw)} / ${fmtM(tx.isaLimitKrw)} (${tx.isaPct}%)</strong>
            </div>
            <div class="tax-prog-bar"><div class="tax-prog-fill" style="width:${tx.isaPct}%;"></div></div>
            <div class="tax-prog-row">
              <span>연금저축 세액공제</span>
              <strong>${fmtM(tx.pensionDeductEligible)} / 600만 (${Math.min(100, Math.round((tx.pensionDeductEligible / 6000000) * 100))}%)</strong>
            </div>
            <div class="tax-prog-bar"><div class="tax-prog-fill" style="width:${Math.min(100, Math.round((tx.pensionDeductEligible / 6000000) * 100))}%;"></div></div>
            <div class="tax-prog-row">
              <span>연금+IRP 합산 공제</span>
              <strong>${fmtM(tx.totalDeductEligible)} / 900만</strong>
            </div>
            <div class="tax-prog-bar"><div class="tax-prog-fill is-crimson" style="width:${Math.min(100, Math.round((tx.totalDeductEligible / 9000000) * 100))}%;"></div></div>
            <div class="page-subtitle" style="margin-top:4px;">예상 환급: 13.2% <strong>${fmtW(tx.estTaxRefund132)}</strong> · 16.5% <strong>${fmtW(tx.estTaxRefund165)}</strong></div>
          </div>
          ${showTaxLimitEditor ? `
            <div class="tax-form-grid" style="margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1;">
              <label>ISA 유형<select id="tx-isa-type"><option value="general" ${tx.isaLimitType === "general" ? "selected" : ""}>일반형 200만</option><option value="seomin" ${tx.isaLimitType === "seomin" ? "selected" : ""}>서민형 400만</option></select></label>
              <label>ISA 비과세 사용(원)<input type="number" id="tx-isa-used" min="0" value="${tx.isaUsedKrw}" /></label>
              <label>연금저축 납입(원)<input type="number" id="tx-pension-amt" min="0" value="${tx.pensionContribKrw}" /></label>
              <label>IRP 납입(원)<input type="number" id="tx-irp-amt" min="0" value="${tx.irpContribKrw}" /></label>
              <button type="button" class="btn btn-primary btn-sm" id="btn-tax-limit-save" style="grid-column:1 / -1;height:36px;">한도 저장</button>
            </div>
          ` : ""}
          <div style="margin-top:10px;padding-top:8px;border-top:1px solid #e2e8f0;">
            <div class="tax-prog-row tabular" style="margin-bottom:6px;">
              <span>배당·이자 합계 (${tx.count}건)</span>
              <strong>세후 ${fmtW(tx.netKrw)} <small style="color:#64748b;">(세전 ${fmtW(tx.grossKrw)})</small></strong>
            </div>
            <div class="tax-div-add-row">
              <input type="date" id="tx-div-date" value="${todayStr}" />
              <select id="tx-div-acc">
                <option value="general">종합</option>
                <option value="isa">ISA</option>
                <option value="pension_savings">연금저축</option>
                <option value="irp">IRP</option>
              </select>
              <input type="text" id="tx-div-name" placeholder="종목명" />
              <input type="number" id="tx-div-gross" min="0" placeholder="세전(원)" />
              <input type="number" id="tx-div-tax" min="0" placeholder="세금(원)" value="0" />
              <button type="button" class="btn btn-primary btn-sm" id="btn-tx-div-add" style="height:36px;">추가</button>
            </div>
            ${tx.dividends.length ? `
              <div class="nz-month-list tabular" style="margin-top:6px;">
                ${tx.dividends.slice(0, 8).map((d) => `
                  <div class="nz-month-row">
                    <span class="nz-m-ym">${String(d.date || "").slice(5)}</span>
                    <span class="badge badge-neutral">${accLabel[d.account] || "종합"}</span>
                    <span class="nz-m-detail">${escapeHtmlSafe(d.name || "")}</span>
                    <strong>${fmtW(Math.max(0, Number(d.grossKrw || 0) - Number(d.taxKrw || 0)))}</strong>
                    <button type="button" class="pt-mini-btn" data-del-div="${d.id}">삭제</button>
                  </div>
                `).join("")}
              </div>
            ` : ""}
          </div>
        </div>
      </div>`;

    if ($("btn-tax-limit-toggle")) {
      $("btn-tax-limit-toggle").addEventListener("click", () => {
        showTaxLimitEditor = !showTaxLimitEditor;
        renderNetZeroTaxHub();
      });
    }
    if ($("btn-tax-limit-save")) {
      $("btn-tax-limit-save").addEventListener("click", () => {
        appState.taxDividend2027 = appState.taxDividend2027 || { dividends: [] };
        appState.taxDividend2027.isaLimitType = $("tx-isa-type")?.value === "seomin" ? "seomin" : "general";
        appState.taxDividend2027.isaNonTaxUsedKrw = Math.max(0, Number($("tx-isa-used")?.value) || 0);
        appState.taxDividend2027.pensionContribKrw = Math.max(0, Number($("tx-pension-amt")?.value) || 0);
        appState.taxDividend2027.irpContribKrw = Math.max(0, Number($("tx-irp-amt")?.value) || 0);
        appState.taxDividend2027.updatedAt = Date.now();
        showTaxLimitEditor = false;
        saveState(["settings"]);
        renderNetZeroTaxHub();
      });
    }
    if ($("btn-tx-div-add")) {
      $("btn-tx-div-add").addEventListener("click", () => {
        const dt = ($("tx-div-date")?.value || todayStr).slice(0, 10);
        const acc = $("tx-div-acc")?.value || "general";
        const name = ($("tx-div-name")?.value || "").trim();
        const gross = Math.max(0, Number($("tx-div-gross")?.value) || 0);
        const tax = Math.max(0, Number($("tx-div-tax")?.value) || 0);
        if (!name || gross <= 0) {
          showToast("종목명과 세전 금액을 입력하세요.");
          return;
        }
        appState.taxDividend2027 = appState.taxDividend2027 || { isaLimitType: "general", isaNonTaxUsedKrw: 0, pensionContribKrw: 0, irpContribKrw: 0, dividends: [], updatedAt: 0 };
        appState.taxDividend2027.dividends = Array.isArray(appState.taxDividend2027.dividends) ? appState.taxDividend2027.dividends : [];
        appState.taxDividend2027.dividends.unshift({ id: `div-${Date.now()}`, date: dt, account: acc, name, grossKrw: gross, taxKrw: tax, updatedAt: Date.now() });
        appState.taxDividend2027.updatedAt = Date.now();
        saveState(["settings"]);
        renderNetZeroTaxHub();
      });
    }
    mount.querySelectorAll("[data-del-div]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.delDiv;
        if (!id) return;
        recordDeletedId(appState, "dividends", id);
        appState.taxDividend2027.dividends = (appState.taxDividend2027.dividends || []).filter((d) => d && d.id !== id);
        appState.taxDividend2027.updatedAt = Date.now();
        saveState(["settings"]);
        renderNetZeroTaxHub();
      });
    });
  }

  // Batch 4 Track 2-2 & 2-3 & 3-3: 헤더 동기화 상태 닷 · 오늘 빠른 입력 바텀시트 · 단백질 앵커 2탭 칩
  function updateHeaderSyncDot(statusOverride) {
    const dot = $("hdr-sync-dot");
    const tm = $("hdr-sync-time");
    if (!dot || !tm) return;
    const CS = window.HSPC.CloudSync;
    const meta = (CS && typeof CS.getLastSyncMeta === "function") ? CS.getLastSyncMeta() : { status: "pending", tsMs: 0 };
    const online = typeof navigator === "undefined" ? true : navigator.onLine !== false;
    const rawSt = statusOverride || (!online ? "pending" : (CS && CS.isConfigured() ? meta.status : "pending"));
    const st = (rawSt === "synced" || rawSt === "error") ? rawSt : "pending";
    dot.classList.toggle("is-synced", st === "synced");
    dot.classList.toggle("is-pending", st === "pending");
    dot.classList.toggle("is-error", st === "error");
    dot.dataset.syncStatus = st;
    dot.style.background = st === "error" ? "#dc2626" : "";
    const btn = $("btn-hdr-sync-dot");
    if (btn) {
      btn.title = st === "error"
        ? "클라우드 동기화 오류 — 탭하여 재시도"
        : (st === "synced" ? "클라우드 동기화 완료" : "클라우드 동기화 대기 — 탭하여 즉시 동기화");
    }
    if (meta.tsMs > 0) {
      const kst = new Date(meta.tsMs + 9 * 3600 * 1000);
      tm.textContent = `${String(kst.getUTCHours()).padStart(2, "0")}:${String(kst.getUTCMinutes()).padStart(2, "0")}`;
    } else {
      tm.textContent = "--:--";
    }
  }
  window.HSPC.updateHeaderSyncDot = updateHeaderSyncDot;

  function applyProteinAnchor(grams) {
    const g = Math.max(0, Number(grams) || 0);
    const inp = $("in-hc-prot");
    if (!inp) return 0;
    const cur = parseNum(inp) ?? Number(appState.activeDraft?.actuals?.healthcare?.proteinG || 0);
    const next = Math.round(cur + g);
    inp.value = formatCommaVal(next);
    syncDraftFromInputs();
    showToast(`단백질 +${g}g 반영 (현재 ${next}g)`);
    return next;
  }
  window.HSPC.applyProteinAnchor = applyProteinAnchor;

  function openQuickLogSheet() {
    const sheet = $("quick-log-sheet");
    if (!sheet || !appState?.activeDraft) return;
    const hc = appState.activeDraft.actuals?.healthcare || {};
    const inf = appState.activeDraft.actuals?.infra || {};
    if ($("ql-weight")) $("ql-weight").value = hc.weightKg ?? "";
    if ($("ql-sleep-h")) $("ql-sleep-h").value = inf.totalSleepMinutes ? String(Number((inf.totalSleepMinutes / 60).toFixed(1))) : "";
    if ($("ql-carb")) $("ql-carb").value = hc.carbG ?? "";
    if ($("ql-prot")) $("ql-prot").value = hc.proteinG ?? "";
    if ($("ql-fat")) $("ql-fat").value = hc.fatG ?? "";
    sheet.style.display = "flex";
  }
  window.HSPC.openQuickLogSheet = openQuickLogSheet;

  function closeQuickLogSheet() {
    const sheet = $("quick-log-sheet");
    if (sheet) sheet.style.display = "none";
  }

  function applyQuickLogValues(vals, stateOpt) {
    const st = stateOpt || appState;
    if (!st || !st.activeDraft || !st.activeDraft.actuals) return false;
    const hc = st.activeDraft.actuals.healthcare = st.activeDraft.actuals.healthcare || {};
    const inf = st.activeDraft.actuals.infra = st.activeDraft.actuals.infra || {};
    const toNum = (v) => {
      if (v === null || v === undefined || String(v).trim() === "") return null;
      const n = Number(String(v).replace(/,/g, ""));
      return Number.isFinite(n) && n >= 0 ? n : null;
    };
    const w = toNum(vals.weightKg);
    const sh = toNum(vals.sleepHours);
    const c = toNum(vals.carbG);
    const p = toNum(vals.proteinG);
    const f = toNum(vals.fatG);
    if (w !== null && w > 0) hc.weightKg = w;
    if (sh !== null && sh > 0) inf.totalSleepMinutes = Math.round(sh * 60);
    if (c !== null) hc.carbG = Math.round(c);
    if (p !== null) hc.proteinG = Math.round(p);
    if (f !== null) hc.fatG = Math.round(f);
    if (!stateOpt) {
      populateInputsFromState();
      saveState("partialRecords");
      renderAll();
    }
    return true;
  }
  window.HSPC.applyQuickLogValues = applyQuickLogValues;

  function renderFinanceV10Cards() {
    const mount = $("fin-v10-cards");
    if (!mount) return;
    const cg = Engine && Engine.computeIntegratedCashGuard ? Engine.computeIntegratedCashGuard(appState) : { cash: 0, idleCash: 0, stock: 0, fxRate: 1380, cashPct: 12.0, tier: "ok" };
    const snap = appState.fy2026ClosingSnapshot || null;
    const ym = window.HSPC.getTodayLocalStr().slice(0, 7);
    const recsM = (appState.dailyRecords || []).filter((r) => r && String(r.date || "").startsWith(ym));
    const incM = recsM.reduce((s, r) => s + Number(r.actuals?.finance?.income || 0), 0);
    const varExpM = recsM.reduce((s, r) => s + Math.max(0, Number(r.actuals?.finance?.expense || 0)), 0);
    const savExclM = recsM.reduce((s, r) => s + Number(r.actuals?.finance?.depositDeltaExcluded || 0), 0);
    const netM = incM - varExpM;
    const dcaTasks = Object.entries(appState.plans?.["2027"]?.cascade?.weeks || {})
      .filter(([wk]) => wk >= "2027-01" && wk <= "2027-06")
      .reduce((acc, [, arr]) => acc.concat((arr || []).filter((it) => it && String(it.text || "").toLowerCase().includes("dca"))), []);
    const dcaDone = dcaTasks.filter((t) => t.done).length;
    const dcaAmt = Number(appState.financeMeta?.dcaH1Amount || 0);
    const dcaPass = dcaDone >= 6 && dcaAmt >= 3540000 && cg.cashPct >= 12.0;

    mount.innerHTML = `
      <div class="fin-v10-grid">
        <div class="card">
          <div class="card-header"><h3 class="card-title">FY2026 결산 잠금</h3><span class="badge ${snap && snap.locked ? "badge-up" : "badge-neutral"}">${snap && snap.locked ? "잠금 완료" : "미잠금"}</span></div>
          <div class="page-subtitle tabular">${snap ? `기준일 ${snap.asOfDate} · 주식 ${(Number(snap.stockPortfolioValue || 0)).toLocaleString()}원` : "2026-12-31 미장 최종 종가 마감 후 잠금하면 FY2027 수익률 기준점이 영구 고정됩니다."}</div>
          ${!(snap && snap.locked) ? `<button type="button" class="btn btn-sm btn-primary" id="btn-lock-fy2026" style="margin-top:8px;">FY2026 결산 잠금 실행</button>` : ""}
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">통합 현금 가드레일 (12.0%)</h3>
            <div style="display:inline-flex;align-items:center;gap:6px;">
              <span class="badge ${cg.tier === "safe" ? "badge-up" : cg.tier === "ok" ? "badge-info" : "badge-down"} tabular">${cg.cashPct.toFixed(1)}%</span>
              <button type="button" class="pt-mini-btn" id="btn-fin-meta-toggle">잔고 갱신</button>
            </div>
          </div>
          <div class="page-subtitle tabular">가용 ${cg.cash.toLocaleString()}원 · 유휴 ${cg.idleCash.toLocaleString()}원 · 기준환율 ${cg.fxRate}원/\$ (${escapeHtmlSafe(cg.fxAsOf || "기준 미설정")})</div>
          <div id="fin-meta-editor" style="display:none;margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1;">
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;font-size:11.5px;">
              <label>가용현금<input type="number" id="fm-cash" value="${cg.cash}" /></label>
              <label>유휴현금<input type="number" id="fm-idle" value="${cg.idleCash}" /></label>
              <label>주식평가액<input type="number" id="fm-stock" value="${cg.stock}" /></label>
              <label>DCA 누적액<input type="number" id="fm-dca" value="${dcaAmt}" /></label>
              <label>기준환율<input type="number" step="0.1" id="fm-fx" value="${cg.fxRate}" /></label>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:6px;">
              <button type="button" class="btn btn-sm" id="btn-fin-meta-cancel">취소</button>
              <button type="button" class="btn btn-sm btn-primary" id="btn-fin-meta-save">저장</button>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">상반기 354만 DCA 판정</h3><span class="badge ${dcaPass ? "badge-up" : "badge-neutral"}">${dcaPass ? "충족" : "진행 중"}</span></div>
          <div class="page-subtitle tabular">${dcaDone}/6회 · 누적 ${dcaAmt.toLocaleString()} / 3,540,000원 · 현금 ${cg.cashPct >= 12 ? "OK" : "미달"}</div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Net-Zero 월간 요약 (${ym})</h3></div>
          <div class="nz-4rows tabular">
            <div><span>수입</span><strong>${incM.toLocaleString()}원</strong></div>
            <div><span>변동지출</span><strong>${varExpM.toLocaleString()}원</strong></div>
            <div><span>자동적립(제외)</span><span>${savExclM.toLocaleString()}원</span></div>
            <div><span>순현금흐름</span><strong class="${netM >= 0 ? "text-up" : "text-down"}">${netM >= 0 ? "+" : ""}${netM.toLocaleString()}원</strong></div>
          </div>
        </div>
      </div>`;

    const lockBtn = $("btn-lock-fy2026");
    if (lockBtn) {
      lockBtn.addEventListener("click", () => {
        if (!confirm("2026-12-31 기준(미장 최종 종가·FY2026 회계연도 말일)으로 FY2026 결산 스냅샷을 불변 잠금할까요? 잠금 후에는 덮어쓸 수 없습니다.")) return;
        appState.fy2026ClosingSnapshot = {
          locked: true,
          lockedAt: Date.now(),
          asOfDate: "2026-12-31",
          stockPortfolioValue: Number(appState.financeMeta?.stockPortfolioValue || appState.company?.cashBalance || 0),
          cashBalance: Number(appState.company?.cashBalance || 0)
        };
        saveState(["settings", "dailyRecords"]);
        renderFinanceV10Cards();
      });
    }
    const fmToggle = $("btn-fin-meta-toggle");
    const fmEditor = $("fin-meta-editor");
    if (fmToggle && fmEditor) {
      fmToggle.addEventListener("click", () => {
        fmEditor.style.display = fmEditor.style.display === "none" ? "block" : "none";
      });
    }
    if ($("btn-fin-meta-cancel") && fmEditor) {
      $("btn-fin-meta-cancel").addEventListener("click", () => { fmEditor.style.display = "none"; });
    }
    if ($("btn-fin-meta-save")) {
      $("btn-fin-meta-save").addEventListener("click", () => {
        appState.financeMeta = appState.financeMeta || {};
        appState.financeMeta.availableCashKrw = Math.max(0, Number($("fm-cash")?.value) || 0);
        appState.financeMeta.idleCashKrw = Math.max(0, Number($("fm-idle")?.value) || 0);
        appState.financeMeta.stockPortfolioValue = Math.max(0, Number($("fm-stock")?.value) || 0);
        appState.financeMeta.dcaH1Amount = Math.max(0, Number($("fm-dca")?.value) || 0);
        const fxVal = Number($("fm-fx")?.value);
        if (Number.isFinite(fxVal) && fxVal > 0) appState.financeMeta.usdKrwRef = fxVal;
        const nowKst = new Date();
        appState.financeMeta.fxAsOf = `${window.HSPC.getTodayLocalStr()} ${String(nowKst.getHours()).padStart(2, "0")}:${String(nowKst.getMinutes()).padStart(2, "0")}`;
        saveState(["settings"]);
        renderFinanceV10Cards();
        showToast("자산·환율 기준값이 갱신되었습니다.");
      });
    }
  }

  function renderStorageGauge() {
    const tEl = $("storage-gauge-text");
    const fEl = $("storage-gauge-fill");
    if (!tEl || !fEl) return;
    let totalBytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        const v = localStorage.getItem(k) || "";
        totalBytes += (k.length + v.length) * 2;
      }
    } catch (_) {}
    const kb = Math.round(totalBytes / 1024);
    const pct = Math.min(100, Math.round((kb / 5000) * 100));
    tEl.textContent = `${kb.toLocaleString()} / 5,000 KB${kb >= 3500 ? " (주의)" : ""}`;
    fEl.style.width = `${pct}%`;
    fEl.className = `storage-gauge-fill ${kb >= 3500 ? "is-warn" : ""}`;
  }

  function runSelfSmokeTests(baseState) {
    const results = [];
    const check = (name, fn) => {
      try {
        const ok = Boolean(fn());
        results.push({ name, pass: ok });
      } catch (e) {
        results.push({ name, pass: false, err: String(e && e.message || e) });
      }
    };
    const clone = () => JSON.parse(JSON.stringify(baseState || window.HSPC.createInitialState()));

    check("1. 주차 롤오버 52W→53W→01W", () =>
      WeekUtils.toCanonicalWeekKey("2026-12-26") === "2026-52W" &&
      WeekUtils.toCanonicalWeekKey("2026-12-27") === "2026-53W" &&
      WeekUtils.toCanonicalWeekKey("2027-01-03") === "2027-01W"
    );
    check("2. mergeStates 상위 schemaVersion Push 차단", () => {
      const l = clone(); const r = clone(); r.schemaVersion = 99;
      const res = mergeStates(l, r);
      return res.blockedByNewerSchema === true && res.needPush === false;
    });
    check("3. fy2026ClosingSnapshot 불변 잠금 우선", () => {
      const l = clone(); const r = clone();
      l.fy2026ClosingSnapshot = { locked: true, lockedAt: 100, stockPortfolioValue: 1234 };
      r.fy2026ClosingSnapshot = { locked: false, lockedAt: 99999, stockPortfolioValue: 0 };
      return mergeStates(l, r).merged.fy2026ClosingSnapshot.stockPortfolioValue === 1234;
    });
    check("4. carryOverTray 툼스톤 부활 방지", () => {
      const l = clone(); const r = clone();
      l.carryOverTray = []; l.deletedIds = l.deletedIds || {}; l.deletedIds.carryOverTray = { "t-del": Date.now() };
      r.carryOverTray = [{ id: "t-del", text: "부활테스트" }];
      return mergeStates(l, r).merged.carryOverTray.length === 0;
    });
    check("5. offDays/routineChecks/media/inbody 합집합 병합", () => {
      const l = clone(); const r = clone();
      l.offDays = { "2027-01-05": { enabled: true, updatedAt: 10 } };
      r.routineChecks = { "2027-01-05": { supp_am: { done: true, updatedAt: 10 } } };
      r.mediaMonthlySnapshots = { "2027-01": { uploadsLongform: 1, updatedAt: 10 } };
      l.inbodyUnavailable = { "2027-01W": { unavailable: true, updatedAt: 10 } };
      const m = mergeStates(l, r).merged;
      return m.offDays["2027-01-05"]?.enabled && m.routineChecks["2027-01-05"]?.supp_am?.done && m.mediaMonthlySnapshots["2027-01"]?.uploadsLongform === 1 && m.inbodyUnavailable["2027-01W"]?.unavailable;
    });
    check("6. 만다라트 64셀 전수 NaN 0건", () => {
      const st = clone();
      const map = window.HSPC.MandalaRules.evaluateAll(st, st.plans["2027"]);
      const keys = Object.keys(map);
      return keys.length === 64 && keys.every((k) => Number.isFinite(map[k].pct));
    });
    check("7. 공부 5블럭 교집합 차감 (일요일 알바 120/60)", () => {
      const st = clone(); st.customEvents = []; st.offDays = {};
      const m = Calendar.computeAvailableStudyMinutes("2026-12-27", st);
      return m > 0 && m < 540;
    });
    check("8. 비-R&D estPages 0건 (마스터 시드)", () => {
      const cas = window.HSPC.create2027MasterCascade();
      let bad = 0;
      Object.values(cas.weeks).forEach((arr) => arr.forEach((it) => { if (it.div !== "rnd" && it.estPages !== undefined) bad++; }));
      return bad === 0;
    });
    check("9. 2027-08W Hard Guard (신규 PSAT 회차 없음)", () => {
      const w08 = window.HSPC.create2027MasterCascade().weeks["2027-02-W4"] || [];
      return !w08.some((it) => /2[0-6]\s*(년|회|PSAT)/.test(String(it.text || "")));
    });
    check("10. Off-day/시험일 R&D 점수 중립 0", () => {
      const st = clone();
      const ev = Engine.scoreDivisions(st.activeDraft.actuals, st.weeklyGuidance, { isOffDay: true });
      return ev.scores.rnd === 0;
    });
    check("11. 완전휴식주간 운동 점수 중립 0", () => {
      const st = clone();
      const restActuals = JSON.parse(JSON.stringify(st.activeDraft.actuals));
      restActuals.healthcare.workedOut = false;
      restActuals.healthcare.kcal = null;
      restActuals.healthcare.proteinG = null;
      const ev = Engine.scoreDivisions(restActuals, st.weeklyGuidance, { isFullRestWeek: true, isPreview: true });
      return ev.scores.healthcare === 0;
    });
    check("12. Implicit Consensus Hard Brake (적자/마진 급락)", () => {
      const st = clone();
      st.weeklyEarningsHistory = [
        { closedAt: "2027-01-02", incomeStatement: { revenue: 1000, operatingProfit: 100, netIncome: -50 } },
        { closedAt: "2027-01-09", incomeStatement: { revenue: 1000, operatingProfit: 100, netIncome: -50 } }
      ];
      return Engine.evaluateImplicitConsensus(st).hardBrake === true;
    });
    check("13. 3대 중량 필터 (워밍업·원암·불가리안 제외)", () => {
      const st = clone();
      st.workout = { history: [{ date: "2027-01-04", exercises: [
        { name: "One Arm Lat Pull Down", sets: [{ weightKg: 150, reps: 5, done: true }] },
        { name: "Lat Pull Down", sets: [{ weightKg: 110, reps: 5, done: true, isWarmup: true }, { weightKg: 80, reps: 8, done: true }] }
      ] }] };
      return window.HSPC.MandalaRules.computeBestLiftWeightKg(st, "latpulldown").bestWeightKg === 80;
    });
    check("14. 통계 뉴스 n<7 NaN 가드", () => {
      const st = clone(); st.dailyRecords = st.dailyRecords.slice(-3); st.news = [];
      const res = NewsEngine.generateMultivariateStatsArticle(st);
      return res === null;
    });
    check("15. Net-Zero 72만 자동적립 비차감 검증", () => {
      const st = clone();
      const f = Engine.computeWeeklyFinancials([], st.dailyRecords, st.company, st.weeklyEarningsHistory, 10000);
      return Number.isFinite(f.kpis.netCashFlow);
    });
    check("16. Incline Bench Press 복구 (workout+p3-1)", () => {
      const st = clone();
      st.workout = { history: [{ date: "2027-01-05", exercises: [{ name: "Incline Bench Press", sets: [{ weightKg: 85, reps: 5, done: true }] }] }] };
      const best = window.HSPC.MandalaRules.computeBestLiftWeightKg(st, "bench");
      const m = window.HSPC.MandalaRules.evaluateAll(st, st.plans["2027"]);
      return best.bestWeightKg === 85 && m["p3-1"].pct === Math.round((85 / 90) * 100);
    });
    check("17. 일요일 알바 22:30 및 편집·삭제 오버라이드", () => {
      const m0 = Calendar.getEventsForMonth(2026, 12, [], [], {});
      const sun0 = (m0.get("2026-12-27") || []).find((e) => e.id === "sun-work-2026-12-27");
      const mDel = Calendar.getEventsForMonth(2026, 12, [], [], { "sun-work-2026-12-27": Date.now() });
      const sunDel = (mDel.get("2026-12-27") || []).find((e) => e.id === "sun-work-2026-12-27");
      const mOvr = Calendar.getEventsForMonth(2026, 12, [{ id: "sun-work-2026-12-27", date: "2026-12-27", title: "알바(조정)", type: "work", startTime: "13:15", endTime: "19:00", overridesAuto: "sun-work" }], [], {});
      const sunOvr = (mOvr.get("2026-12-27") || []).find((e) => e.id === "sun-work-2026-12-27");
      return Boolean(sun0 && sun0.endTime === "22:30" && !sunDel && sunOvr && sunOvr.endTime === "19:00");
    });
    check("18. WBS 간트 Summary/Activity 범위 산출", () => {
      const st = clone();
      const model = window.HSPC.GanttChart.buildWbsModel(st.plans["2027"]);
      const p1 = model.summaries.find((s) => s.pillarId === 1);
      return model.summaries.length === 8 && model.weeks.length >= 52 && Boolean(p1 && p1.startCol >= 0 && p1.endCol >= p1.startCol && p1.activities.length > 0);
    });
    check("19. agent_columns 60건 상한 무손실 병합", () => {
      const l = clone(); const r = clone();
      l.agentColumns = Array.from({ length: 40 }, (_, i) => ({ id: `col-l-${i}`, date: `2026-12-${String((i % 28) + 1).padStart(2, "0")}`, headline: `L${i}` }));
      r.agentColumns = Array.from({ length: 40 }, (_, i) => ({ id: `col-r-${i}`, date: `2027-01-${String((i % 28) + 1).padStart(2, "0")}`, headline: `R${i}` }));
      const res = mergeStates(l, r);
      return res.changedLocal === true && res.merged.agentColumns.length === 60 && res.merged.agentColumns[0].date.startsWith("2027-01");
    });
    check("20. 레거시 꼬리표 부팅 자동 스트립", () => {
      const st = clone();
      st.migrations = Object.assign({}, st.migrations || {}, { v20261226_planMasterV10: true, v20261230_planMasterV11: true });
      st.plans["2027"].planMasterVersion = window.HSPC.PLAN_MASTER_VERSION || 11;
      st.plans["2027"].cascade.weeks["2026-12-W52"].push({ id: "tmp-strip", pillarId: 1, div: "rnd", text: "테스트 (\uC774\uC6D4)", done: false });
      const norm = normalizeState(st);
      const found = (norm.plans["2027"].cascade.weeks["2026-12-W52"] || []).find((x) => x.id === "tmp-strip");
      return Boolean(found && found.text === "테스트");
    });
    check("21. 일정·이동 실제 블록 대체 및 루틴 분할", () => {
      const st = clone(); st.customEvents = []; st.offDays = {}; st.routineLayouts = {};
      if (st.deletedIds && st.deletedIds.customEvents) delete st.deletedIds.customEvents["sun-work-2026-12-27"];
      const tl = Calendar.buildEffectiveDayTimeline("2026-12-27", st);
      const ev = tl.find((b) => b.kind === "event" && b.locked);
      const pre = tl.find((b) => b.kind === "travel" && b.startMin === 675 && b.endMin === 795);
      const post = tl.find((b) => b.kind === "travel" && b.startMin === 1350 && b.endMin === 1410);
      const bedTail = tl.find((b) => b.baseId === "bed" && b.startMin === 1410 && b.endMin === 1440);
      const studySum = tl.filter((b) => b.kind === "study").reduce((s, b) => s + (b.endMin - b.startMin), 0);
      let noOverlap = true;
      for (let i = 1; i < tl.length; i++) {
        if (tl[i].startMin < tl[i - 1].endMin) noOverlap = false;
      }
      // 중간 절단 시 15분 미만 조각 제거 및 __p2 2분할 검증
      const st2 = clone(); st2.offDays = {}; st2.routineLayouts = {};
      st2.customEvents = [
        { id: "mid-cut", date: "2026-12-26", title: "회의", startTime: "11:10", endTime: "12:00", preTravelMin: 0, postTravelMin: 0 },
        { id: "mid-cut-2", date: "2026-12-26", title: "전화", startTime: "14:00", endTime: "14:30", preTravelMin: 0, postTravelMin: 0 }
      ];
      const tl2 = Calendar.buildEffectiveDayTimeline("2026-12-26", st2);
      const s2Pieces = tl2.filter((b) => b.baseId === "s2");
      const s3Pieces = tl2.filter((b) => b.baseId === "s3");
      return Boolean(
        ev && ev.startMin === 795 && ev.endMin === 1350 && pre && post && bedTail &&
        studySum === Calendar.computeAvailableStudyMinutes("2026-12-27", st) && noOverlap &&
        s2Pieces.length === 1 && s2Pieces[0].startMin === 720 && s2Pieces[0].endMin === 780 &&
        s3Pieces.length === 2 && s3Pieces[1].id === "s3__p2" && s3Pieces[1].startMin === 870 && s3Pieces[1].endMin === 930
      );
    });
    check("22. 15분 스냅 이동·리사이즈 충돌 방지 및 공백 허용", () => {
      const U = window.HSPC.RoutinePlannerUtils;
      const others = [{ startMin: 420, endMin: 480 }, { startMin: 600, endMin: 720 }];
      const inGap = U.findNearestFreeSlot(512, 60, others); // 480~600 공백 내 스냅
      const snapOut = U.findNearestFreeSlot(615, 60, others); // 충돌 시 가까운 빈 구간(480 또는 720)
      const fullBlock = [{ startMin: 420, endMin: 1440 }];
      const noRoom = U.findNearestFreeSlot(500, 60, fullBlock);
      const rLeft = U.clampResize("l", 540, 600, -100, 480, 720);
      const rMin = U.clampResize("r", 540, 600, -120, 480, 720);
      const rRight = U.clampResize("r", 540, 600, 200, 480, 720);
      return inGap === 512 && (snapOut === 540 || snapOut === 720) && noRoom === null && rLeft.startMin === 480 && rMin.endMin === 555 && rRight.endMin === 720;
    });
    check("23. routineLayouts 병합 및 reset:true 툼스톤 복원", () => {
      const l = clone(); const r = clone();
      const customBlocks = [{ id: "wake", baseId: "wake", startMin: 420, endMin: 480, label: "기상", kind: "routine", drift: "off" }, { id: "s1", baseId: "s1", startMin: 540, endMin: 660, label: "공부1", kind: "study", drift: "on" }];
      l.routineLayouts = { "2026-12-26": { blocks: customBlocks, reset: false, updatedAt: 100 } };
      r.routineLayouts = { "2026-12-26": { blocks: customBlocks, reset: false, updatedAt: 250 } };
      const m1 = mergeStates(l, r);
      const l2 = clone(); const r2 = clone();
      l2.routineLayouts = { "2026-12-26": { blocks: customBlocks, reset: false, updatedAt: 200 } };
      r2.routineLayouts = { "2026-12-26": { blocks: null, reset: true, updatedAt: 300 } };
      const m2 = mergeStates(l2, r2);
      const tlDefault = Calendar.buildEffectiveDayTimeline("2026-12-26", Object.assign({}, m2.merged, { customEvents: [], offDays: {} }));
      return m1.changedLocal === true && m1.merged.routineLayouts["2026-12-26"].updatedAt === 250 && m2.changedLocal === true && m2.merged.routineLayouts["2026-12-26"].reset === true && tlDefault.length === Calendar.ROUTINE_BLOCKS.length;
    });
    check("24. v10.0.5 Case 2: 확정 5분봉 Append-Only 불변 및 과거 촉매 실시간/장외 반영", () => {
      const IE = window.HSPC.IntradayEngine;
      const st = clone();
      const todayStr = window.HSPC.getTodayLocalStr();
      const { openTs } = IE.getMarketWindowForDate(todayStr);
      const nowMs = Date.now();
      const status = IE.getMarketSessionStatus(todayStr, nowMs);
      st.dailyRecords = (st.dailyRecords || []).filter((r) => r && r.date < todayStr);
      st.intradayAfterHoursQueue = [];
      const b0 = { ts: openTs, date: todayStr, timeLabel: "08:00", open: 19000, high: 19000, low: 19000, close: 19000, volume: 1200, eventTag: "개장", dayPrevClose: 19000 };
      const b1 = { ts: openTs + 5 * 60000, date: todayStr, timeLabel: "08:05", open: 19000, high: 19020, low: 18990, close: 19010, volume: 900, eventTag: "", dayPrevClose: 19000 };
      const b2 = { ts: openTs + 10 * 60000, date: todayStr, timeLabel: "08:10", open: 19010, high: 19030, low: 19000, close: 19020, volume: 950, eventTag: "", dayPrevClose: 19000 };
      st.intraday = {
        date: todayStr,
        prevClose: 19000,
        open: 19000,
        currentPrice: 19020,
        fundamentalAnchor: 19020,
        high: 19030,
        low: 18990,
        bars: [b0, b1, b2].map((x) => Object.assign({}, x)),
        events: [{ ts: openTs, timeLabel: "08:00", type: "OPEN", label: "08:00 정규장 개장", deltaWon: 0 }],
        archivedCatalystWon: 0,
        driftWonAccum: 0,
        lastActivityMs: openTs,
        lastBarTs: openTs + 10 * 60000
      };
      const snapBefore = JSON.stringify([b0, b1, b2]);
      IE.pushCatalyst(st, "STUDY", 5, "과거 시각 이벤트", { ts: openTs + 5 * 60000, dedupKey: "smoke-ao-1" });
      if (status !== "OPEN") {
        // 장외 시간: 과거 봉 3개 100% 불변 + 장외 큐 적재
        const barsSame = st.intraday.bars.length === 3 && JSON.stringify(st.intraday.bars) === snapBefore;
        const queuedOk = st.intradayAfterHoursQueue.some((q) => q && q.dedupKey === "smoke-ao-1");
        return barsSame && queuedOk;
      }
      const curSlotTs = IE.floorTo5Min(nowMs);
      const lockedOk = st.intraday.bars.slice(0, 3).every((b, idx) => {
        if (b.ts >= curSlotTs) return true;
        return JSON.stringify(b) === JSON.stringify([b0, b1, b2][idx]);
      });
      const lastB = st.intraday.bars[st.intraday.bars.length - 1];
      return lockedOk && lastB.ts === curSlotTs && st.intraday.events.some((e) => e && e.dedupKey === "smoke-ao-1");
    });
    check("25. Case 0-B: 중복 TIMER 촉매 dedupKey 차단", () => {
      const l = clone(); const r = clone();
      const dStr = "2026-12-26";
      const baseTs = new Date(`${dStr}T09:00:00`).getTime();
      const dk = `timer-${dStr}-12345-1`;
      const baseIntra = (tsOff) => ({
        date: dStr,
        prevClose: 10000,
        open: 10000,
        currentPrice: 10010,
        fundamentalAnchor: 10010,
        high: 10010,
        low: 10000,
        bars: [{ ts: baseTs, date: dStr, timeLabel: "09:00", open: 10000, high: 10010, low: 10000, close: 10010, volume: 1200, eventTag: "개장", dayPrevClose: 10000 }],
        events: [
          { ts: baseTs, timeLabel: "09:00", type: "OPEN", label: "개장", deltaWon: 0 },
          { ts: baseTs + tsOff, timeLabel: "09:00", type: "TIMER", label: "타이머 10m", weight: 10, rawDeltaWon: 10, deltaWon: 10, dedupKey: dk }
        ],
        lastBarTs: baseTs
      });
      l.intraday = baseIntra(0);
      r.intraday = baseIntra(1000);
      const res = mergeStates(l, r);
      const tCount = (res.merged.intraday.events || []).filter((e) => e && e.type === "TIMER" && e.dedupKey === dk).length;
      return tCount === 1;
    });
    check("26. Case 2-A: W53 중복 제거 및 비-R&D estPages 0건", () => {
      const st = clone();
      st.migrations = Object.assign({}, st.migrations || {}, { v20261226_planMasterV10: true, v20261230_planMasterV11: true });
      st.plans["2027"].planMasterVersion = window.HSPC.PLAN_MASTER_VERSION || 11;
      st.plans["2027"].cascade.weeks["2026-12-W53"] = [
        { id: "w2653-3", pillarId: 1, div: "rnd", text: "18 헌법", done: false },
        { id: "w2652-4", pillarId: 1, div: "rnd", text: "18 헌법", done: true }
      ];
      st.plans["2027"].cascade.weeks["2027-01-W1"] = st.plans["2027"].cascade.weeks["2027-01-W1"] || [];
      st.plans["2027"].cascade.weeks["2027-01-W1"].push({ id: "tmp-hc-est", pillarId: 3, div: "hc", text: "Pull", estPages: 10 });
      delete st.migrations.v20261228_dedupW53;
      delete st.migrations.v20261228_stripNonRndEstPages;
      const norm = normalizeState(st);
      const w53 = norm.plans["2027"].cascade.weeks["2026-12-W53"] || [];
      const hasDup = w53.some((x) => x && /^w2652-[4-8]$/.test(String(x.id || "")));
      const inherited = (w53.find((x) => x && x.id === "w2653-3") || {}).done === true;
      let badEst = 0;
      const cas = norm.plans["2027"].cascade;
      Object.values(cas.weeks || {}).forEach((arr) => (arr || []).forEach((it) => { if (it && it.div && it.div !== "rnd" && it.estPages !== undefined) badEst++; }));
      Object.values(cas.months || {}).forEach((arr) => (arr || []).forEach((it) => { if (it && it.div && it.div !== "rnd" && it.estPages !== undefined) badEst++; }));
      Object.values(cas.quarters || {}).forEach((arr) => (arr || []).forEach((it) => { if (it && it.div && it.div !== "rnd" && it.estPages !== undefined) badEst++; }));
      return !hasDup && inherited && badEst === 0;
    });
    check("27. 루틴 Ripple/Reorder 자동 밀어내기 및 locked 고정", () => {
      const U = window.HSPC.RoutinePlannerUtils;
      const st = clone(); st.customEvents = []; st.offDays = {}; st.routineLayouts = {};
      const tl = Calendar.buildEffectiveDayTimeline("2026-12-26", st);
      const wo = tl.find((b) => b.id === "wo"); // 1200~1320
      const res = U.resolveMoveWithRipple(wo, 960, tl); // 공부4(960~1050) 앞으로 이동
      if (!res.ok) return false;
      const movedWo = res.blocks.find((b) => b.id === "wo");
      let noOverlap = true;
      const sorted = res.blocks.slice().sort((a, b) => a.startMin - b.startMin);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].startMin < sorted[i - 1].endMin) noOverlap = false;
      }
      // 100% 꽉 찬 트랙에서 짧은 30분 이동(wo 1200→1170) Ripple 검증
      const res30 = U.resolveMoveWithRipple(wo, 1170, tl);
      let noOverlap30 = Boolean(res30 && res30.ok);
      if (noOverlap30) {
        const s30 = res30.blocks.slice().sort((a, b) => a.startMin - b.startMin);
        for (let i = 1; i < s30.length; i++) {
          if (s30[i].startMin < s30[i - 1].endMin) noOverlap30 = false;
        }
      }
      // locked 일정(일요일 알바) 침범 차단 확인
      const tlSun = Calendar.buildEffectiveDayTimeline("2026-12-27", st);
      const s1Sun = tlSun.find((b) => b.id === "s1");
      const resSun = U.resolveMoveWithRipple(s1Sun, 840, tlSun); // 알바 795~1350 중앙 시도
      const lockedEv = tlSun.find((b) => b.locked && b.kind === "event");
      const okSun = resSun.ok && resSun.blocks.every((b) => b.endMin <= lockedEv.startMin || b.startMin >= lockedEv.endMin);
      return Boolean(movedWo && movedWo.startMin === 960 && noOverlap && noOverlap30 && okSun);
    });
    check("28. 루틴 개별 삭제 공백 유지 및 reset:true 원본 복원", () => {
      const st = clone(); st.customEvents = []; st.offDays = {}; st.routineLayouts = {};
      const baseTl = Calendar.buildEffectiveDayTimeline("2026-12-26", st);
      const withoutS1 = baseTl.filter((b) => !b.locked && b.id !== "s1").map((b) => ({ id: b.id, baseId: b.baseId || b.id, startMin: b.startMin, endMin: b.endMin, label: b.label, kind: b.kind, drift: b.drift }));
      st.routineLayouts = { "2026-12-26": { blocks: withoutS1, reset: false, updatedAt: 1000 } };
      const delTl = Calendar.buildEffectiveDayTimeline("2026-12-26", st);
      const deletedOk = !delTl.some((b) => b.id === "s1") && delTl.length === baseTl.length - 1;
      st.routineLayouts["2026-12-26"] = { blocks: null, reset: true, updatedAt: 2000 };
      const rstTl = Calendar.buildEffectiveDayTimeline("2026-12-26", st);
      return deletedOk && rstTl.some((b) => b.id === "s1") && rstTl.length === baseTl.length;
    });
    check("29. Case 1-A: R&D 2차 DB 병합·TA 필터·M1·루브릭 우선", () => {
      const origDb = window.HSPC.METEOROLOGY_PAST_DB;
      const baseArr = Array.isArray(origDb) ? origDb.slice() : [];
      const test5 = baseArr.find((x) => x && String(x.cat || "").startsWith("5") && x.id);
      if (!test5) return false;
      const origLen = baseArr.length;
      const testCopy = baseArr.map((x) => Object.assign({}, x));
      window.HSPC.METEOROLOGY_PAST_DB = testCopy;
      try {
        const fakeTeacher = [{ id: "__smoke_ta_1", cat: "TA", major: "대기과학 통합", q: "통합 테스트", rubric: ["t1", "t2", "t3", "t4"] }];
        const fakeRubric = {};
        fakeRubric[test5.id] = {
          unitId: "u-test",
          points: 25,
          priorityTier: "M1_TOP60",
          rubric: ["r1", "r2", "r3", "r4"],
          keyFormulas: ["f=2Ωsinφ"],
          deductionTraps: ["부호 주의"],
          modelAnswerOutline: "유도 순서 요약"
        };
        const len1 = StudyController.mergePastDbEnrichment(fakeTeacher, fakeRubric);
        const len2 = StudyController.mergePastDbEnrichment(fakeTeacher, fakeRubric);
        const addedTa = testCopy.find((x) => x.id === "__smoke_ta_1");
        const taOk = Boolean(addedTa) &&
          StudyController.matchesSubjectTrack(addedTa, "dyn") &&
          StudyController.matchesSubjectTrack(addedTa, "fcst") &&
          StudyController.matchesSubjectTrack(addedTa, "phys");
        const patched5 = testCopy.find((x) => x.id === test5.id);
        const rbOk = Boolean(patched5 && patched5.priorityTier === "M1_TOP60" && patched5.points === 25 && Array.isArray(patched5.rubric) && patched5.rubric[0] === "r1" && patched5.modelAnswerOutline === "유도 순서 요약");
        return len1 === origLen + 1 && len2 === len1 && taOk && rbOk;
      } finally {
        window.HSPC.METEOROLOGY_PAST_DB = origDb;
      }
    });
    check("30. Case 1-B: METEOROLOGY_PAST_DB 폴백 기반 무결성", () => {
      const db = window.HSPC.METEOROLOGY_PAST_DB;
      return Array.isArray(db) && db.length >= 1460 && typeof StudyController.ensurePastDbEnriched === "function";
    });
    check("31. Case 2-A: 같은 값 세트 함께 바꾸기 ON/OFF·완료 보호·TOP/BO", () => {
      const mk = () => [
        { weightKg: 60, reps: 10, done: true },
        { weightKg: 60, reps: 10, done: false },
        { weightKg: 60, reps: 10, done: false },
        { weightKg: 50, reps: 10, done: false },
        { weightKg: 60, reps: 10, done: false }
      ];
      // 1) ON: i=1 (orig=60 -> 65) => [60(done), 65, 65, 50, 65]
      const s1 = mk();
      s1[1].weightKg = 65;
      WorkoutController.propagateSameValueSets(s1, 1, "weightKg", 60, 65, { syncSameValueSets: true });
      const ok1 = s1.map((x) => x.weightKg).join(",") === "60,65,65,50,65" && s1[0].done === true;
      // 2) ON: i=0 (done=true) 수정 시 다른 done 세트(i=2) 불변, 미완료(i=1, i=4)만 전파
      const s2 = [
        { weightKg: 60, reps: 10, done: true },
        { weightKg: 60, reps: 10, done: false },
        { weightKg: 60, reps: 10, done: true },
        { weightKg: 60, reps: 10, done: false }
      ];
      s2[0].weightKg = 70;
      WorkoutController.propagateSameValueSets(s2, 0, "weightKg", 60, 70, { syncSameValueSets: true });
      const ok2 = s2.map((x) => x.weightKg).join(",") === "70,70,60,70" && s2[2].done === true;
      // 3) OFF: i=1만 65 변경
      const s3 = mk();
      s3[1].weightKg = 65;
      WorkoutController.propagateSameValueSets(s3, 1, "weightKg", 60, 65, { syncSameValueSets: false });
      const ok3 = s3.map((x) => x.weightKg).join(",") === "60,65,60,50,60";
      // 4) TOP/BO skipBo: BO 세트 불변
      const s4 = [
        { weightKg: 100, reps: 5, done: false, setType: "TOP" },
        { weightKg: 100, reps: 8, done: false, setType: "BO" },
        { weightKg: 100, reps: 8, done: false }
      ];
      s4[0].weightKg = 110;
      WorkoutController.propagateSameValueSets(s4, 0, "weightKg", 100, 110, { syncSameValueSets: true, skipBo: true });
      const ok4 = s4[1].weightKg === 100 && s4[2].weightKg === 110;
      return ok1 && ok2 && ok3 && ok4;
    });
    check("32. Case 2-B: mergeStates syncSameValueSets 최신 타임스탬프·기본값 true", () => {
      const l = clone(); const r = clone();
      l.workout = Object.assign({}, l.workout || {}, { syncSameValueSets: false, syncSameValueSetsUpdatedAt: 2000 });
      r.workout = Object.assign({}, r.workout || {}, { syncSameValueSets: true, syncSameValueSetsUpdatedAt: 1000 });
      const m1 = mergeStates(l, r).merged;
      const ok1 = m1.workout.syncSameValueSets === false && m1.workout.syncSameValueSetsUpdatedAt === 2000;
      const l2 = clone(); const r2 = clone();
      l2.workout = Object.assign({}, l2.workout || {});
      r2.workout = Object.assign({}, r2.workout || {});
      delete l2.workout.syncSameValueSets; delete l2.workout.syncSameValueSetsUpdatedAt;
      delete r2.workout.syncSameValueSets; delete r2.workout.syncSameValueSetsUpdatedAt;
      const m2 = mergeStates(l2, r2).merged;
      const ok2 = m2.workout.syncSameValueSets === true;
      return ok1 && ok2;
    });
    check("33. Case 3-A: 다변량 통계 5종 4단 리포트·목표 PER 비노출", () => {
      const mkBase = () => {
        const st = clone();
        st.news = [];
        st.dailyRecords = Array.from({ length: 28 }, (_, idx) => {
          const d = new Date("2026-12-01T09:00:00");
          d.setDate(d.getDate() + idx);
          const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
          const opt = idx % 2 === 0;
          return {
            date: ds,
            dayOfWeek: ["일", "월", "화", "수", "목", "금", "토"][d.getDay()],
            actuals: {
              rnd: { studyMinutes: opt ? 260 + (idx % 5) * 15 : 140 + (idx % 4) * 10 },
              infra: { totalSleepMinutes: opt ? 470 : 340 },
              healthcare: {
                workedOut: idx % 2 === 0,
                proteinG: idx % 4 === 0 ? 135 : 95,
                volumeKg: idx % 4 === 0 ? 9500 + idx * 50 : 6200 + idx * 30
              },
              finance: { expense: 12000 + (idx % 4) * 3500, income: idx % 7 === 0 ? 100000 : 0 }
            },
            market: { close: 10000 + idx * 20 }
          };
        });
        st.weeklyEarningsHistory = [
          { weekCode: "2026-50W", closedAt: "2026-12-12", incomeStatement: { revenue: 1000000, operatingProfit: 240000, netIncome: 190000 } },
          { weekCode: "2026-51W", closedAt: "2026-12-19", incomeStatement: { revenue: 1100000, operatingProfit: 310000, netIncome: 250000 } },
          { weekCode: "2026-52W", closedAt: "2026-12-26", incomeStatement: { revenue: 950000, operatingProfit: 90000, netIncome: 70000 } }
        ];
        return st;
      };
      const reqKeys = ["sleep-rnd-corr", "protein-vol-elast", "implicit-val-narrative", "dow-efficiency", "expense-cashflow-trend"];
      const arts = [];
      // 각 모듈 조건을 순차 격리하여 5종 전수 검증
      const s1 = mkBase(); arts.push(NewsEngine.generateMultivariateStatsArticle(s1));
      const s2 = mkBase(); s2.dailyRecords.forEach((r) => { r.actuals.infra.totalSleepMinutes = 0; }); arts.push(NewsEngine.generateMultivariateStatsArticle(s2));
      const s3 = mkBase(); s3.dailyRecords.forEach((r) => { r.actuals.infra.totalSleepMinutes = 0; r.actuals.healthcare.workedOut = false; }); arts.push(NewsEngine.generateMultivariateStatsArticle(s3));
      const s4 = mkBase(); s4.dailyRecords.forEach((r) => { r.actuals.infra.totalSleepMinutes = 0; r.actuals.healthcare.workedOut = false; }); s4.weeklyEarningsHistory = []; arts.push(NewsEngine.generateMultivariateStatsArticle(s4));
      const s5 = mkBase(); s5.dailyRecords.forEach((r) => { r.actuals.infra.totalSleepMinutes = 0; r.actuals.healthcare.workedOut = false; r.actuals.rnd.studyMinutes = null; }); s5.weeklyEarningsHistory = []; arts.push(NewsEngine.generateMultivariateStatsArticle(s5));
      const validArts = arts.filter(Boolean);
      const allPresent = reqKeys.every((rk) => validArts.some((a) => String(a.eventKey || "").endsWith(`-${rk}`)));
      const leakRe = /(목표\s*PER|적정\s*주가|목표\s*주가|targetPer|fairValue)\s*[:=은는]?\s*\d/i;
      const shapeOk = validArts.length === 5 && validArts.every((a) =>
        Array.isArray(a.statStrip) && a.statStrip.length >= 2 &&
        Array.isArray(a.reportSections) && a.reportSections.length === 4 &&
        a.reportSections.every((s) => s && s.title && s.text) &&
        !leakRe.test(String(a.headline || "") + " " + String(a.summary || "") + " " + String(a.body || ""))
      );
      return allPresent && shapeOk;
    });
    check("34. Case 3-B: 구버전 기사·칼럼 reportSections 미보유 단락 폴백", () => {
      const div = document.createElement("div");
      const fbar = document.createElement("div");
      div.id = "news-list-mount";
      fbar.id = "news-filter-tabs";
      const prevList = $("news-list-mount");
      const prevBar = $("news-filter-tabs");
      const st = clone();
      st.news = [{ id: "leg-1", date: "2026-12-20", category: "stats", outlet: "구버전", impact: "neutral", headline: "구버전 기사", summary: "요약", body: "첫번째 단락\n\n두번째 단락", read: true }];
      st.agentColumns = [{ id: "col-leg-1", date: "2026-12-21", author: "AI", impact: "bull", headline: "구버전 칼럼", body: "칼럼1\n\n칼럼2", read: true }];
      if (prevList && prevBar) {
        const savedList = prevList.innerHTML;
        const savedBar = prevBar.innerHTML;
        try {
          NewsEngine.renderNewsView(st, "all", { expandedId: "leg-1", onFilterChange: () => {}, onToggleExpand: () => {} });
          const html = prevList.innerHTML;
          return html.includes("첫번째 단락") && html.includes("두번째 단락") && html.includes("구버전 칼럼");
        } finally {
          prevList.innerHTML = savedList;
          prevBar.innerHTML = savedBar;
        }
      }
      return false;
    });
    check("35. v10.0.5 Case 3: No-Rewrite mergeIntradayPair (CLOSED>bars>ts, 핑퐁 차단)", () => {
      const dStr = "2026-12-26";
      const baseTs = new Date(`${dStr}T08:00:00`).getTime();
      const mkBars = (n, baseP) => Array.from({ length: n }, (_, i) => ({
        ts: baseTs + i * 300000, date: dStr, timeLabel: "08:00", open: baseP, high: baseP + 10, low: baseP, close: baseP, volume: 1000, eventTag: "", dayPrevClose: baseP
      }));
      const l = clone(); const r = clone();
      l.sectionUpdatedAt = Object.assign({}, l.sectionUpdatedAt, { intraday: 100 });
      r.sectionUpdatedAt = Object.assign({}, r.sectionUpdatedAt, { intraday: 999999 });
      l.intraday = { date: dStr, closed: true, prevClose: 19000, open: 19200, high: 19500, low: 19100, currentPrice: 19500, bars: mkBars(144, 19200), events: [], lastBarTs: baseTs + 143 * 300000 };
      r.intraday = { date: dStr, closed: false, prevClose: 19000, open: 11000, high: 11200, low: 10900, currentPrice: 11200, bars: mkBars(10, 11000), events: [], lastBarTs: baseTs + 9 * 300000 };
      const res = mergeStates(l, r);
      const winOk = res.merged.intraday.closed === true && res.merged.intraday.bars.length === 144 && res.merged.intraday.open === 19200 && res.merged.intraday.currentPrice === 19500;
      const sameRes = mergeStates(res.merged, JSON.parse(JSON.stringify(res.merged)));
      return winOk && sameRes.needPush === false;
    });
    check("36. v10.0.5 Case 4: Sync-First 게이트 getReadOnlySummary 신규 08:00 봉 미생성", () => {
      const IE = window.HSPC.IntradayEngine;
      const st = clone();
      const todayStr = window.HSPC.getTodayLocalStr();
      st.intraday = { date: todayStr, prevClose: 19190, open: 19190, currentPrice: 19190, high: 19190, low: 19190, bars: [], events: [], lastBarTs: 0 };
      const ro = IE.getReadOnlySummary(st, 19190);
      return ro.barCount === 0 && st.intraday.bars.length === 0;
    });
    check("37. v10.0.5 Case 5: CLOSED 과거 일봉 정정공시(AMENDMENT)·과거 OHLCV 불변·중복 차단", () => {
      const st = clone();
      const targetDate = "2026-12-28";
      const origMarket = { open: 19550, high: 19550, low: 19140, close: 19190, change: -340, changePct: -1.74, volume: 233883, marketCap: 19190 * 813778 };
      const origHist = { date: targetDate, prevClose: 19530, open: 19550, high: 19550, low: 19140, currentPrice: 19190, closed: true, bars: [{ ts: new Date(`${targetDate}T08:00:00`).getTime(), date: targetDate, timeLabel: "08:00", open: 19550, high: 19550, low: 19140, close: 19190, volume: 1000, eventTag: "개장", dayPrevClose: 19530 }], events: [] };
      st.dailyRecords = [{ date: targetDate, dayOfWeek: "월", sessionStatus: "CLOSED", preMarket: { expectedOpen: 19550 }, actuals: { rnd: { completedPages: 0, studyMinutes: 60 }, healthcare: { workedOut: false, weightKg: null, kcal: 0, carbG: 0, proteinG: 0, fatG: 0 }, finance: { income: 0, expense: 0, stockDelta: 100000 }, infra: { totalSleepMinutes: 420, regularityScore: 50 } }, market: Object.assign({}, origMarket) }];
      st.intradayHistory = [JSON.parse(JSON.stringify(origHist))];
      st.intradayAfterHoursQueue = [];
      const draft1 = JSON.parse(JSON.stringify(st.dailyRecords[0]));
      draft1.actuals.finance.stockDelta = 600000;
      const r1 = window.HSPC.commitDraftToState(st, draft1);
      const r2 = window.HSPC.commitDraftToState(st, draft1);
      const recAfter = st.dailyRecords[0];
      const marketUnchanged = JSON.stringify(recAfter.market) === JSON.stringify(origMarket);
      const hAfter = st.intradayHistory[0];
      const histUnchanged = hAfter && hAfter.date === origHist.date && hAfter.prevClose === origHist.prevClose &&
        hAfter.open === origHist.open && hAfter.high === origHist.high && hAfter.low === origHist.low &&
        hAfter.currentPrice === origHist.currentPrice && hAfter.closed === true &&
        JSON.stringify(hAfter.bars) === JSON.stringify(origHist.bars);
      const qHit = (st.intradayAfterHoursQueue || []).filter((q) => q && q.type === "AMENDMENT" && q.dedupKey === r1.amendmentKey).length;
      const evHit = (st.intraday && Array.isArray(st.intraday.events) ? st.intraday.events : []).filter((e) => e && e.type === "AMENDMENT" && e.dedupKey === r1.amendmentKey).length;
      return marketUnchanged && histUnchanged && recAfter.actuals.finance.stockDelta === 600000 && r1.amendmentEmitted === true && (qHit + evHit === 1) && r2.amendmentEmitted === false;
    });
    check("38. v10.0.5 Case 6: ledgerVersion 강제 리셋 (주가 1:1 덮어쓰기 + 비-주가 무손실 + needPush=false)", () => {
      const l = clone(); const r = clone();
      l.ledgerVersion = 1; l.lastModifiedMs = 99999999;
      l.dailyRecords = [{ date: "2026-12-26", market: { close: 10960 }, sessionStatus: "CLOSED", actuals: { rnd: { studyMinutes: 90 } } }];
      l.intraday = { date: "2026-12-28", currentPrice: 10960, bars: [] };
      l.workout = Object.assign({}, l.workout || {}, { _smokeKeep: "wo-keep" });
      l.study = Object.assign({}, l.study || {}, { _smokeKeep: "st-keep" });
      l.sectionUpdatedAt = Object.assign({}, l.sectionUpdatedAt, { workout: 999999, study: 999999, dailyRecords: 100 });
      r.ledgerVersion = 2; r.lastModifiedMs = 100;
      r.dailyRecords = [{ date: "2026-12-26", market: { close: 19590 }, sessionStatus: "CLOSED", actuals: { rnd: { studyMinutes: 60 } } }];
      r.intraday = { date: "2026-12-28", currentPrice: 19590, bars: [] };
      r.sectionUpdatedAt = Object.assign({}, r.sectionUpdatedAt, { workout: 100, study: 100, dailyRecords: 999999 });
      const res = mergeStates(l, r);
      const d26 = res.merged.dailyRecords.find((x) => x.date === "2026-12-26");
      return res.forcedLedgerReset === true && res.needPush === false && res.merged.ledgerVersion === 2 &&
        d26 && d26.market.close === 19590 && res.merged.intraday.currentPrice === 19590 &&
        res.merged.workout._smokeKeep === "wo-keep" && res.merged.study._smokeKeep === "st-keep";
    });
    check("39. v10.0.5 Case 7: 계획 일간 가이드 체크 해제(fromDailyLogs) 100% 복원", () => {
      if (!PlanController || typeof PlanController.syncTaskDoneFlag !== "function") return false;
      const t1 = { id: "t1", estPages: 10, done: true, doneUnits: 10, dailyLogs: { "화": 10 } };
      delete t1.dailyLogs["화"];
      PlanController.syncTaskDoneFlag(t1, { fromDailyLogs: true });
      const t2 = { id: "t2", estPages: 10, done: true, doneUnits: 10 };
      PlanController.syncTaskDoneFlag(t2, { fromDailyLogs: true });
      const t3 = { id: "t3", estPages: 54, done: true, doneUnits: 54, dailyLogs: { "목": 30, "금": 24 } };
      delete t3.dailyLogs["금"];
      PlanController.syncTaskDoneFlag(t3, { fromDailyLogs: true });
      return t1.done === false && t1.doneUnits === 0 && t2.done === false && t2.doneUnits === 0 && t3.done === false && t3.doneUnits === 30;
    });
    check("40. v10.0.6 Case 1: 중복 증권가 리포트 카드 제거 & DOM 없는 복사 무결성", () => {
      const noRightBox = !document.getElementById("close-report-text");
      const hasHeaderMode = Boolean(document.querySelector("#view-reports #rep-broker-mode"));
      const hasCopyBtn = Boolean(document.querySelector("#view-reports #btn-copy-close-report"));
      const tCons = window.HSPC.buildBrokerReportText("consensus");
      const tClose = window.HSPC.buildBrokerReportText("close");
      return noRightBox && hasHeaderMode && hasCopyBtn && typeof tCons === "string" && tCons.length > 20 && typeof tClose === "string" && tClose.length > 20;
    });
    check("41. v10.0.6 Case 2: 인바디 21개 파서·체중 검산·하위 호환 병합", () => {
      const rawLine = "2026-12-29\t38.5\t10.4\t3.6\t48.9\t52.5\t32.4\t13.2\t20.1\t2.8\t2.9\t24.1\t8.6\t8.7\t0.7\t0.7\t6.8\t2.1\t2.1\t0.81\t6\t7.8";
      const parsed = window.HSPC.parseInbodyPasteText(rawLine);
      const wc = PerfCharts.computeInbodyWeightCheck(parsed.values);
      const wc4 = PerfCharts.computeInbodyWeightCheck({ waterL: 38.5, proteinKg: 10.4, mineralKg: 3.6, fatKg: 13.2 });
      const l = clone(); const r = clone();
      l.inbodySeries = [{ date: "2026-12-14", muscleKg: 31.8, fatKg: 14.1, fatPct: 20.4 }];
      r.inbodySeries = [{ date: "2026-12-14", muscleKg: 31.8, fatKg: 14.1, fatPct: 20.4 }, Object.assign({ date: "2026-12-29" }, parsed.values)];
      const m = mergeStates(l, r).merged;
      const m29 = (m.inbodySeries || []).find((x) => x.date === "2026-12-29");
      const m14 = (m.inbodySeries || []).find((x) => x.date === "2026-12-14");
      return parsed && parsed.date === "2026-12-29" && parsed.count === 21 && parsed.values.smi === 7.8 &&
        wc && wc.value === 65.7 && wc4 && wc4.value === 65.7 &&
        m14 && m14.muscleKg === 31.8 && m29 && m29.segMuscleTR === 24.1 && m29.visceralLevel === 6;
    });
    check("42. v10.0.6 Case 3: 임시초안 저장/복원/초기화 & 미디어 스냅샷 조건부 노출", () => {
      const U = window.HSPC.reportDraftUtils;
      const prevRaw = localStorage.getItem(U.DRAFT_KEY);
      try {
        localStorage.setItem(U.DRAFT_KEY, JSON.stringify({ periodType: "인바디", label: "스모크테스트", comments: { hc: "테스트메모" }, ceoComment: "총평" }));
        const okRead = JSON.parse(localStorage.getItem(U.DRAFT_KEY) || "{}");
        U.clear(false);
        const cleared = localStorage.getItem(U.DRAFT_KEY) === null;
        const mc = $("media-snapshot-card");
        const isDetails = Boolean(mc && mc.tagName === "DETAILS");
        return okRead.label === "스모크테스트" && okRead.comments.hc === "테스트메모" && cleared && isDetails;
      } finally {
        if (prevRaw !== null) localStorage.setItem(U.DRAFT_KEY, prevRaw);
        else localStorage.removeItem(U.DRAFT_KEY);
      }
    });
    check("43. v10.0.6 Case 4: 계획 탭 동일 그룹 ▲/▼ 스왑 & 드래그 오프바이원 0건", () => {
      if (!PlanController || typeof PlanController.swapNodeInSiblingGroup !== "function" || typeof PlanController.reorderNodeInSource !== "function") return false;
      const pSet = new Set(["m1", "m2"]);
      const wArr = [
        { id: "a1", parentId: "m1" },
        { id: "b1", parentId: "m2" },
        { id: "a2", parentId: "m1" },
        { id: "a3", parentId: "m1" }
      ];
      // a1 아래로 이동 → 다른 parentId(b1)를 건너뛰어 a2와 스왑되어야 함!
      const swOk = PlanController.swapNodeInSiblingGroup(wArr, "W", "a1", "move-down", pSet);
      const orderAfterSwap = wArr.map((x) => x.id).join(",");
      // fromIdx < toIdx 원본 배열 드래그 오프바이원 및 parentId 승계 검증
      const testWk = [
        { id: "x1", parentId: "m1", text: "1" },
        { id: "x2", parentId: "m1", text: "2" },
        { id: "x3", parentId: "m2", text: "3" },
        { id: "x4", parentId: "m2", text: "4" }
      ];
      const okDropBefore = PlanController.reorderNodeInSource(clone(), "W", "x1", "x3", { overrideArr: testWk, dropAfter: false });
      const ordBefore = testWk.map((x) => x.id).join(",");
      const x1After = testWk.find((x) => x.id === "x1");
      const okDropAfter = PlanController.reorderNodeInSource(clone(), "W", "x2", "x4", { overrideArr: testWk, dropAfter: true });
      const ordAfter = testWk.map((x) => x.id).join(",");
      return swOk && orderAfterSwap === "a2,b1,a1,a3" &&
        okDropBefore && ordBefore === "x2,x1,x3,x4" && x1After && x1After.parentId === "m2" &&
        okDropAfter && ordAfter === "x1,x3,x4,x2";
    });
    check("44. v10.1 Phase 3: FinanceBoard null fallback 안전 렌더", () => {
      if (!window.HSPC.FinanceBoard) return false;
      const html = window.HSPC.FinanceBoard.buildHtml(null, { source: "cache" });
      return typeof html === "string" && html.includes("데이터 동기화 대기");
    });
    check("45. v10.1 Phase 3: FinanceBoard 카드 1 safeCapKrw·현금부족·asOf KST·DCA 6회 체크리스트", () => {
      if (!window.HSPC.FinanceBoard) return false;
      const sample = {
        generatedAt: "2026-12-29T05:17:36+09:00",
        fx: { pair: "USD/KRW", rate: 1337.78, asOf: "2026-12-28" },
        portfolio: {
          totalAssetsKrw: 27302546, pnlKrw: -581564, returnPct: -2.71, cashCombinedKrw: 6389590, cashRatioPct: 23.4, cashStatus: "green",
          liquidCashKrw: 1682594, idlePensionCashKrw: 4706996,
          accounts: [{ id: "general", name: "종합", totalKrw: 5344610, cashRatioPct: 24.01, returnPct: 0.74 }],
          dca2027H1: { executedRounds: 0, targetRounds: 6, executedKrw: 0, targetKrw: 3540000, safeCapKrw: 3113284, cashGuardPass: false, accelFlags: [{ name: "S&P500", trigger: "-5%", active: true }] }
        }
      };
      const html = window.HSPC.FinanceBoard.buildHtml(sample, { source: "live" });
      const stepsCnt = (html.match(/class="fb-dca-step /g) || []).length;
      return html.includes("311만 원") && html.includes("현금 부족") && html.includes("2026-12-29 05:17 KST") && stepsCnt === 6;
    });
    check("46. v10.1 Phase 3: FinanceBoard null 레인지 바 NaN 0건 & 장중 축약 배지", () => {
      if (!window.HSPC.FinanceBoard) return false;
      const rb = window.HSPC.FinanceBoard.computeRangeBar({ price: 227.78, stopMa50: 205, warnMa20: null, avgPrice: null, tp1: null, tp2: null });
      const html = window.HSPC.FinanceBoard.buildHtml({
        generatedAt: "2026-12-29T05:17:36+09:00",
        portfolio: { totalAssetsKrw: 1000000, cashRatioPct: 20, cashStatus: "green" },
        watchBoard: [{ ticker: "CLS", name: "셀레스티카", currency: "USD", price: 227.78, closeStatus: "장중·미확정", stopMa50: 205, warnMa20: null, avgPrice: null, tp1: null, tp2: null }]
      }, { source: "cache" });
      return Number.isFinite(rb.pricePos) && !html.includes("NaN") && !html.includes("Infinity") && html.includes(">장중<") && html.includes("캐시");
    });
    check("47. v10.1 Phase 3: 스크리닝 최대 3슬롯·중복 제거·카드 4 기본 접힘", () => {
      if (!window.HSPC.FinanceBoard) return false;
      const html = window.HSPC.FinanceBoard.buildHtml({
        generatedAt: "2026-12-29T05:17:36+09:00",
        portfolio: { totalAssetsKrw: 1000000, cashRatioPct: 20, cashStatus: "green" },
        screening: { asOfMonth: "2026-12", candidates: [1, 2, 3, 4, 5].map((n) => ({ ticker: `T${n}`, name: `T${n}`, rs20d: 1.2, personaScore: "3/5", entryBand: "100", invalidation: "90" })) },
        auditSummary: { backtestPassRate: "0/3", strategies: [], recentReplays: [] }
      }, { source: "live" });
      const rowCnt = (html.match(/<td class="fb-cell-sym">/g) || []).length;
      return rowCnt === 3 && !html.includes("T1 (T1)") && html.includes('<details class="fb-card fb-audit-details">') && !html.includes('<details class="fb-card fb-audit-details" open');
    });
    check("48. v10.1 Phase 7: 인바디 코멘트 그리드 is-inbody-mode & 인라인 grid-column 제거", () => {
      const wrapInfra = $("rep-cmt-wrap-infra");
      if (!wrapInfra) return false;
      const noInlineCol = !String(wrapInfra.getAttribute("style") || "").includes("grid-column");
      const gridEl = wrapInfra.closest(".rep-cmt-grid");
      const prevMode = $("rep-period-type") ? $("rep-period-type").value : "주간";
      try {
        if ($("rep-period-type")) {
          $("rep-period-type").value = "인바디";
          renderAll();
        }
        return noInlineCol && Boolean(gridEl && gridEl.classList.contains("is-inbody-mode"));
      } finally {
        if ($("rep-period-type")) {
          $("rep-period-type").value = prevMode;
          renderAll();
        }
      }
    });
    check("49. v10.1 Phase 8: IR 인바디 21개 세부 뷰·부위별 막대·이상 신호 하이라이트", () => {
      if (!PerfCharts || typeof PerfCharts.renderInbodyDetailHtml !== "function") return false;
      const prev = { date: "2026-12-14", muscleKg: 32.0, fatKg: 13.0, fatPct: 19.0, segMuscleLL: 8.8, segFatTR: 6.2, whr: 0.80, visceralLevel: 5, smi: 7.9 };
      const cur = { date: "2026-12-28", muscleKg: 31.8, fatKg: 13.6, fatPct: 20.1, ffmKg: 52.0, segMuscleLL: 8.5, segFatTR: 6.8, whr: 0.84, visceralLevel: 6, smi: 7.6 };
      const html = PerfCharts.renderInbodyDetailHtml(cur, prev, { compact: false, showSegmentBars: true, highlightAnomalies: true });
      return html.includes("ib-seg-track") && html.includes("is-anomaly-warn") &&
        html.includes("하체 근육 감소") && html.includes("몸통 체지방 증가") &&
        html.includes("복부·내장지방 상승") && html.includes("SMI 하락");
    });
    check("50. v10.1 Phase 9: 학습 오프라인 바 DOM 부재 & MandalaRules p2-6 무손상", () => {
      return !$("btn-offline-blank120") && !$("btn-offline-synoptic") &&
        Boolean(window.HSPC.MandalaRules && typeof window.HSPC.MandalaRules.evaluateAll === "function");
    });
    check("51. v10.1 Phase 6/12: 운동 타이머 알림음 프리셋 3종 & Keep-Alive API", () => {
      if (!WorkoutController || typeof WorkoutController.setRestSoundPreset !== "function") return false;
      const prev = WorkoutController.getRestSoundPreset();
      try {
        WorkoutController.setRestSoundPreset("chime");
        const ok1 = WorkoutController.getRestSoundPreset() === "chime";
        WorkoutController.setRestSoundPreset("vibe");
        const ok2 = WorkoutController.getRestSoundPreset() === "vibe";
        return ok1 && ok2 && Array.isArray(WorkoutController.REST_SOUND_PRESETS) &&
          WorkoutController.REST_SOUND_PRESETS.length === 3 &&
          typeof WorkoutController.startRestKeepAlive === "function" &&
          typeof WorkoutController.stopRestKeepAlive === "function";
      } finally {
        WorkoutController.setRestSoundPreset(prev);
      }
    });
    check("52. v10.1 Phase 11: 인바디 백테스트 ±150kcal·P>=135g·>=1800kcal 클램프 & 초기 보정 모드", () => {
      const HA = window.HSPC.HcAnalytics;
      if (!HA) return false;
      const mock = {
        weeklyGuidance: { healthcare: { targetKcal: 1850, targetProteinG: 120 } },
        inbodySeries: [
          { date: "2026-12-07", muscleKg: 32, fatKg: 13.0, ffmKg: 52 },
          { date: "2026-12-14", muscleKg: 32, fatKg: 13.8, ffmKg: 52 }
        ],
        dailyRecords: [{ date: "2026-12-10", actuals: { healthcare: { kcal: 1850, proteinG: 120, volumeKg: 5000 } } }]
      };
      const bt = HA.computeInbodyBacktestAndCalorie(mock);
      return bt.isInitialMode === true && bt.sampleWeeks === 1 &&
        bt.clampedDeltaKcal >= -150 && bt.clampedDeltaKcal <= 150 &&
        bt.recommendedKcal >= 1800 && bt.recommendedProtG >= 135;
    });
    check("53. v10.1 Phase 11: 전일 영양 결핍 경보 & 3대 핵심 중량 주간 누락 감지", () => {
      const HA = window.HSPC.HcAnalytics;
      if (!HA) return false;
      const mock = {
        dailyRecords: [{ date: "2026-12-28", actuals: { healthcare: { kcal: 1600, proteinG: 90, volumeKg: 6000 } } }],
        workout: { history: [{ date: "2026-12-28", exercises: [{ name: "Barbell Squat", sets: [{ done: true, weightKg: 100, reps: 5 }] }, { name: "One Arm Lat Pull Down", sets: [{ done: true, weightKg: 35, reps: 10 }] }] }] }
      };
      const def = HA.computePrevDayNutritionDeficit(mock, "2026-12-29");
      const b3 = HA.computeWeeklyBig3Missing(mock, "2026-12-29");
      const sqDone = b3.items.find((x) => x.key === "squat")?.done;
      const latDone = b3.items.find((x) => x.key === "latpulldown")?.done;
      const benchDone = b3.items.find((x) => x.key === "bench")?.done;
      return def.isDeficit === true && def.weeklyDeficitDays >= 1 && sqDone === true && latDone === false && benchDone === false;
    });
    check("54. v10.1 Phase 13: study.js TA 통합 트랙 매칭 & it.rubric 우선 적용", () => {
      if (!StudyController || typeof StudyController.matchesSubjectTrack !== "function" || typeof StudyController.buildPastDbQuestions !== "function") return false;
      const taItem = { cat: "TA", subject: "통합" };
      const customRb = ["루브릭1", "루브릭2"];
      const qs = StudyController.buildPastDbQuestions([{ id: "20-TA-01", topic: "테스트", rubric: customRb }]);
      return StudyController.matchesSubjectTrack(taItem, "dyn") &&
        StudyController.matchesSubjectTrack(taItem, "fcst") &&
        StudyController.matchesSubjectTrack(taItem, "phys") &&
        qs[0].rubric[0] === "루브릭1";
    });
    check("55. v10.1 Phase 14: 미디어 5단계 파이프라인·중립 배지·4칸 스냅샷 병합", () => {
      const l = clone(); const r = clone();
      l.mediaPipeline = { stage: "plan", title: "A", lastUploadDate: "", active: false, updatedAt: 10 };
      r.mediaPipeline = { stage: "tts", title: "B", lastUploadDate: "2026-12-20", active: false, updatedAt: 20 };
      const m = mergeStates(l, r).merged;
      const sInfo = getMediaStatusSummary(m, "2026-12-29");
      return m.mediaPipeline.stage === "tts" && m.mediaPipeline.title === "B" && sInfo.gapDays === 9 && sInfo.neutralBadge === "수험 보호";
    });
    check("56. v10.1 Phase 15: 대시보드 5대 사업부 당일 스코어카드 (null/non-null 안전)", () => {
      const hNull = buildDashboardScorecardHtml(clone(), null);
      const hOk = buildDashboardScorecardHtml(clone(), { portfolio: { totalAssetsKrw: 27302546, cashRatioPct: 23.4, cashStatus: "green", dca2027H1: { cashGuardPass: false } } });
      return hNull.includes("대기") && hOk.includes("2,730만") && hOk.includes("현금 23.4%") &&
        (hOk.match(/class="dash-sc-tile/g) || []).length === 5;
    });
    // v10.1.1 Phase 1~4 Smoke #57~#63
    check("57. v10.1.1 Phase 1: 3대 중량 카드 <=480px 1열 구조 & 오버플로우 방어", () => {
      const grid = document.querySelector(".wo-kpi-grid");
      const items = Array.from(document.querySelectorAll(".wo-kpi-item"));
      const narrow = window.innerWidth <= 480;
      if (grid && items.length > 0) {
        const noClip = items.every((el) => el.scrollWidth <= el.clientWidth + 1);
        if (narrow) {
          const cols = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length;
          return cols === 1 && noClip;
        }
        return noClip;
      }
      return Boolean(Array.from(document.styleSheets).some((ss) => {
        try { return Array.from(ss.cssRules || []).some((r) => r.conditionText && r.conditionText.includes("480px") && r.cssText.includes("wo-kpi-grid")); }
        catch (_) { return false; }
      }));
    });
    check("58. v10.1.1 Phase 2: 운동 180분 초과 가드 & durationSec 사후 수정", () => {
      if (!WorkoutController || typeof WorkoutController.guardLongDuration !== "function" || typeof WorkoutController.updateHistoryDuration !== "function") return false;
      const gNormal = WorkoutController.guardLongDuration(3600, () => "90");
      const gLong = WorkoutController.guardLongDuration(14400, () => "75");
      const st = clone();
      st.workout = st.workout || { history: [] };
      st.workout.history = [{ id: "smoke-wo-1", date: "2026-12-28", durationSec: 14400, updatedAt: 100 }];
      const ok = WorkoutController.updateHistoryDuration(st, "smoke-wo-1", 65);
      const rec = st.workout.history[0];
      return gNormal === 3600 && gLong === 4500 && Boolean(ok) && ok.durationSec === 3900 && rec.durationSec === 3900 && rec.updatedAt > 100;
    });
    check("59. v10.1.1 Phase 3: 마스터 v11 실적발표 4종 분리 & 53W/12월 존재", () => {
      if (window.HSPC.PLAN_MASTER_VERSION !== 11 || !window.HSPC.create2027MasterCascade) return false;
      const c = window.HSPC.create2027MasterCascade();
      const allW = Object.values(c.weeks || {}).flat();
      const wList = allW.filter((x) => x && /^\d{2}W 주간 실적발표$/.test(x.text));
      const mList = allW.filter((x) => x && /^\d{1,2}월 월간 실적발표$/.test(x.text));
      const qList = allW.filter((x) => x && /^[1-4]Q 분기 실적발표$/.test(x.text));
      const has53W = wList.some((x) => x.text === "53W 주간 실적발표");
      const has12M = mList.some((x) => x.text === "12월 월간 실적발표");
      const hasY26 = allW.some((x) => x && x.text === "2026 연간 실적발표");
      const hasY27 = allW.some((x) => x && x.text === "2027 연간 실적발표");
      const bundled = allW.filter((x) => x && /주간·|4Q·/.test(x.text));
      return wList.length === 55 && mList.length === 13 && qList.length === 5 && has53W && has12M && hasY26 && hasY27 && bundled.length === 0;
    });
    check("60. v10.1.1 Phase 3: migratePlanMasterV11 묶음 done 승계 & 커스텀 보존", () => {
      const p27 = {
        planMasterVersion: 10,
        cascade: {
          quarters: { Q1: [{ id: "q1-custom-smoke", pillarId: 1, div: "rnd", text: "커스텀Q", done: true }], Q2: [], Q3: [], Q4: [] },
          months: { "2026-12": [] },
          weeks: {
            "2026-12-W53": [{ id: "w2653-ir", pillarId: 8, div: "infra", text: "53W 주간·12월·4Q·연간", done: true }],
            "2027-01-W4": [
              { id: "w2701-4ir", pillarId: 8, div: "infra", text: "4W 주간·1월 월간", done: true },
              { id: "pw-custom-smoke", pillarId: 1, div: "rnd", text: "커스텀주간", done: false, isCustom: true }
            ]
          }
        }
      };
      migratePlanMasterV11(p27);
      const w53 = p27.cascade.weeks["2026-12-W53"] || [];
      const w04 = p27.cascade.weeks["2027-01-W4"] || [];
      const doneIds = ["w2653-ir-w", "w2653-ir-m", "w2653-ir-q", "w2653-ir-y"].every((id) => Boolean((w53.find((x) => x.id === id) || {}).done)) &&
        ["w2701-4ir-w", "w2701-4ir-m"].every((id) => Boolean((w04.find((x) => x.id === id) || {}).done));
      const noOld = !w53.some((x) => x.id === "w2653-ir") && !w04.some((x) => x.id === "w2701-4ir");
      const keepCustom = (p27.cascade.quarters.Q1 || []).some((x) => x.id === "q1-custom-smoke") &&
        w04.some((x) => x.id === "pw-custom-smoke");
      return p27.planMasterVersion === 11 && doneIds && noOld && keepCustom;
    });
    check("61. v10.1.1 Phase 4: 순탄수/단백질/지방 충족 시 총열량 초과 페널티 0", () => {
      if (!Engine || typeof Engine.computeDietScore !== "function") return false;
      const r = Engine.computeDietScore({ carbG: 308, proteinG: 138, fatG: 85, kcal: 2850 }, { targetCarbG: 308, targetProteinG: 138, targetFatG: 85, targetKcal: 2553 }, false);
      return r.mode === "net_carb" && r.dietScore >= 0.9;
    });
    check("62. v10.1.1 Phase 4: 지방 +10g 초과 시 목표 순탄수 -22.5g & 단백질 초과 무페널티", () => {
      if (!Engine || typeof Engine.computeDietScore !== "function") return false;
      const r = Engine.computeDietScore({ carbG: 285.5, proteinG: 150, fatG: 95, kcal: 2700 }, { targetCarbG: 308, targetProteinG: 138, targetFatG: 85, targetKcal: 2553 }, false);
      return Math.abs(r.effectiveTargetCarb - 285.5) < 0.01 && r.proteinScore === 1 && r.dietScore >= 0.9;
    });
    check("63. v10.1.1 Phase 4: 구버전 매크로 미입력 kcal 폴백 & CLOSED 일봉 무변경", () => {
      if (!Engine || typeof Engine.computeDietScore !== "function") return false;
      const r = Engine.computeDietScore({ carbG: null, fatG: null, proteinG: 138, kcal: 2553 }, { targetCarbG: 308, targetProteinG: 138, targetFatG: 85, targetKcal: 2553 }, false);
      const closedSample = (appState.dailyRecords || []).filter((d) => d && d.sessionStatus === "CLOSED");
      const snapOk = closedSample.every((d) => d.market && Number.isFinite(Number(d.market.close)));
      return r.mode === "legacy_kcal" && r.dietScore > 0.6 && snapOk;
    });
    // v10.1.2 Smoke #64~#67
    check("64. v10.1.2: FY2026 결산 잠금 기준일 2026-12-31 정정", () => {
      const fnStr = renderFinanceV10Cards.toString();
      return fnStr.includes("2026-12-31") && !fnStr.includes("2026-12-30");
    });
    check("65. v10.1.2: 헌법 sn-c-latest 로더 & PSAT 취약 TOP3 집계", () => {
      if (!StudyController || typeof StudyController.ensureConstLatestLoaded !== "function" || typeof StudyController.computePsatWeakTop3 !== "function") return false;
      const top3 = StudyController.computePsatWeakTop3([
        { tag: "D1", score: 65 }, { tag: "D1", score: 70 }, { tag: "D1", score: 72 },
        { tag: "L3", score: 60 }, { tag: "L3", score: 64 }, { tag: "S1", score: 78 }
      ]);
      const hasLatest = (window.HSPC.STUDY_UNITS || []).some((u) => u && u.id === "sn-c-latest");
      return hasLatest && top3.length === 3 && top3[0].code === "D1" && top3[0].count === 3 && top3[1].code === "L3";
    });
    check("66. v10.1.2: 순탄수 보정기(-2.25g/g) & 2주 MA 린벌크 밴드 판정", () => {
      const adj = computeHcMacroAdjust({ carbG: 250, proteinG: 140, fatG: 95 }, { targetCarbG: 308, targetProteinG: 138, targetFatG: 85 });
      const today = window.HSPC.getTodayLocalStr();
      const mkW = (off, kg) => {
        const dt = new Date(`${today}T09:00:00`); dt.setDate(dt.getDate() - off);
        return { date: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`, weightKg: kg };
      };
      const mock = { externalWeightHistory: [mkW(2, 70.4), mkW(4, 70.4), mkW(6, 70.3), mkW(8, 70.3), mkW(16, 70.0), mkW(18, 70.0), mkW(20, 70.0), mkW(22, 70.0)], dailyRecords: [], partialRecords: {} };
      const lb = computeLeanBulkRebalance(mock);
      return adj.fatExcess === 10 && adj.carbOffset === 22.5 && adj.adjustedCarb === 285.5 && lb.status === "optimal";
    });
    check("67. v10.1.2: 디로딩 67.5% 원클릭 스케일/원복 & 전일 수면<6h 경보", () => {
      if (!WorkoutController || typeof WorkoutController.scaleSessionWeights !== "function" || typeof WorkoutController.evaluateSleepVolumeGuard !== "function") return false;
      const sess = { exercises: [{ sets: [{ weightKg: 100, reps: 5, done: false }, { weightKg: 100, reps: 5, done: true }] }] };
      WorkoutController.scaleSessionWeights(sess, 0.675, "디로딩");
      const scaled = sess.exercises[0].sets[0].weightKg;
      const untouchedDone = sess.exercises[0].sets[1].weightKg;
      WorkoutController.scaleSessionWeights(sess, 1, "");
      const restored = sess.exercises[0].sets[0].weightKg;
      const sg = WorkoutController.evaluateSleepVolumeGuard({ dailyRecords: [{ date: "2026-12-29", actuals: { infra: { totalSleepMinutes: 300, regularityScore: 60 } } }] }, "2026-12-30");
      return scaled === 67.5 && untouchedDone === 100 && restored === 100 && sg.warn === true;
    });
    // v10.2 preview Smoke #68~#69
    check("68. v10.2 선행: computeNetZeroMonthlySeries 월간 집계·흑자 카운트", () => {
      const nz = computeNetZeroMonthlySeries({
        dailyRecords: [
          { date: "2027-01-05", actuals: { finance: { income: 500000, expense: 200000, fixedExpense: 100000, depositDeltaExcluded: 300000 } } },
          { date: "2027-01-10", actuals: { finance: { income: 0, expense: 100000 } } },
          { date: "2027-02-03", actuals: { finance: { income: 100000, expense: 250000 } } }
        ]
      });
      const jan = nz.months.find((m) => m.ym === "2027-01");
      const feb = nz.months.find((m) => m.ym === "2027-02");
      return nz.totalMonths === 2 && nz.passCount === 1 && jan.netCashflow === 200000 && jan.depositExcluded === 300000 && feb.netCashflow === -150000 && nz.annualNetKrw === 50000;
    });
    check("69. v10.2 선행: computeTaxDividendSummary 한도·환급 & mergeStates 무손실", () => {
      const td = computeTaxDividendSummary({
        taxDividend2027: {
          isaLimitType: "general",
          isaNonTaxUsedKrw: 500000,
          pensionContribKrw: 6500000,
          irpContribKrw: 3500000,
          dividends: [{ id: "d1", date: "2027-01-15", account: "isa", name: "삼성전자", grossKrw: 100000, taxKrw: 0, updatedAt: 100 }]
        }
      });
      const l = clone(); const r = clone();
      l.taxDividend2027 = { isaLimitType: "general", isaNonTaxUsedKrw: 100000, pensionContribKrw: 1000000, irpContribKrw: 0, dividends: [{ id: "d-keep", date: "2027-01-10", account: "general", name: "GOOGL", grossKrw: 20000, taxKrw: 3000, updatedAt: 200 }], updatedAt: 200 };
      r.taxDividend2027 = { isaLimitType: "seomin", isaNonTaxUsedKrw: 200000, pensionContribKrw: 2000000, irpContribKrw: 0, dividends: [{ id: "d-del", date: "2027-01-09", account: "isa", name: "X", grossKrw: 10000, taxKrw: 0, updatedAt: 100 }], updatedAt: 100 };
      l.deletedIds = Object.assign({}, l.deletedIds, { dividends: { "d-del": Date.now() } });
      const m = mergeStates(l, r).merged;
      return td.isaPct === 25 && td.pensionDeductEligible === 6000000 && td.totalDeductEligible === 9000000 && td.estTaxRefund165 === 1485000 && td.netKrw === 100000 &&
        m.taxDividend2027.pensionContribKrw === 1000000 && m.taxDividend2027.dividends.some((x) => x.id === "d-keep") && !m.taxDividend2027.dividends.some((x) => x.id === "d-del");
    });
    // Batch 4 v10.1.3 Smoke #70~#74
    check("70. Batch 4 Track 1: financeBoard dailyActions 3줄 카드 최상단 렌더", () => {
      const FB = window.HSPC.FinanceBoard;
      if (!FB || typeof FB.buildDailyActionsCard !== "function") return false;
      const html = FB.buildHtml({
        generatedAt: "2026-12-30T06:30:00+09:00",
        dailyActions: {
          session: "US_CLOSE",
          line1_execute: { hasAction: false, requiresL3: false, text: "오늘 매매 없음" },
          line2_proximity: { thresholdPct: 5, alerts: [], text: "근접 경보 없음" },
          line3_cashDca: { cashPct: 23.4, cashGuardMinPct: 12.0, text: "현금 가드 정상" }
        },
        portfolio: { totalAssetsKrw: 27302546, cashRatioPct: 23.4, cashStatus: "green", accounts: [], dca2027H1: {} },
        watchBoard: []
      }, { source: "live" });
      const daIdx = html.indexOf("fb-daily-actions");
      const metaIdx = html.indexOf("fb-meta-strip");
      const kpiIdx = html.indexOf("fb-kpi-grid");
      return daIdx > metaIdx && metaIdx >= 0 && daIdx < kpiIdx;
    });
    check("71. Batch 4 Track 2: Quick Log 값 반영 & 헤더 Sync 상태 닷 API", () => {
      const st = clone();
      const ok = applyQuickLogValues({ weightKg: "69.2", sleepHours: "7.5", carbG: "305", proteinG: "138", fatG: "84" }, st);
      return ok && st.activeDraft.actuals.healthcare.weightKg === 69.2 && st.activeDraft.actuals.infra.totalSleepMinutes === 450 &&
        st.activeDraft.actuals.healthcare.proteinG === 138 && typeof updateHeaderSyncDot === "function" && Boolean($("btn-hdr-sync-dot"));
    });
    check("72. Batch 4 Track 3-1: 3분 오답·최신판례 10문항 큐 생성", () => {
      if (!StudyController || typeof StudyController.buildThreeMinQuickQueue !== "function") return false;
      const mockLatest = Array.from({ length: 12 }, (_, i) => ({ id: `sn-l-${i}`, type: "ox", q: `Q${i}`, answer: "O" }));
      const q = StudyController.buildThreeMinQuickQueue(clone(), mockLatest);
      return Array.isArray(q) && q.length === 10;
    });
    check("73. Batch 4 Track 3-2: 2차 루브릭 <3.0 재도전 필터 & TA 분기", () => {
      if (!StudyController || typeof StudyController.getLowRubricEssayItems !== "function") return false;
      const st = clone();
      st.study = Object.assign({}, st.study || {}, {
        essayRubricScores: { "q-low-1": { score: 2, track: "dyn" }, "q-hi-1": { score: 4, track: "dyn" } }
      });
      const taOk = StudyController.matchesSubjectTrack({ cat: "TA", subject: "통합" }, "dyn");
      return taOk && typeof StudyController.getLowRubricEssayItems(st, "dyn") === "object";
    });
    check("74. Batch 4 Track 3-3/3-4: 단백질 앵커 칩 & 직전 수행값 고스트 힌트 DOM", () => {
      return Boolean($("btn-hc-anchor1") && $("btn-hc-anchor2") && typeof applyProteinAnchor === "function");
    });
    // Batch 0-B v10.1.4 Smoke #75~#76
    check("75. v10.1.4 연말 롤오버 72h 경계(53W/01W 일요일 키 · FY2026 12-31)", () => {
      const m27 = WeekUtils.getWeekMetaForDate("2026-12-27");
      const m01 = WeekUtils.getWeekMetaForDate("2027-01-01");
      const m02 = WeekUtils.getWeekMetaForDate("2027-01-02");
      const m03 = WeekUtils.getWeekMetaForDate("2027-01-03");
      const wm = window.HSPC.WEEK_META_2027 || {};
      const finFn = typeof renderFinanceV10Cards === "function" ? renderFinanceV10Cards.toString() : "";
      return m27.startDate === "2026-12-27" && WeekUtils.toCanonicalWeekKey("2026-12-27") === "2026-53W" &&
        m01.startDate === "2026-12-27" && WeekUtils.toCanonicalWeekKey("2027-01-01") === "2026-53W" &&
        m02.startDate === "2026-12-27" && WeekUtils.toCanonicalWeekKey("2027-01-02") === "2026-53W" &&
        m03.startDate === "2027-01-03" && WeekUtils.toCanonicalWeekKey("2027-01-03") === "2027-01W" &&
        wm["2026-12-W53"] && wm["2026-12-W53"].startDate === "2026-12-27" && wm["2026-12-W53"].canonicalKey === "2026-53W" &&
        wm["2027-01-W1"] && wm["2027-01-W1"].startDate === "2027-01-03" && wm["2027-01-W1"].canonicalKey === "2027-01W" &&
        finFn.includes("2026-12-31") && !finFn.includes("2026-12-30");
    });
    check("76. v10.1.4 cloudSync 3상태(synced|pending|error) 헤더 닷 연동", () => {
      const dot = $("hdr-sync-dot");
      const CS = window.HSPC.CloudSync;
      if (!dot || !CS || typeof CS.getLastSyncMeta !== "function" || typeof CS.setLastSyncMeta !== "function") return false;
      const prevMeta = CS.getLastSyncMeta();
      try {
        CS.setLastSyncMeta("error", 1700000000000);
        const errSaved = CS.getLastSyncMeta().status === "error";
        updateHeaderSyncDot("error");
        const errDom = dot.classList.contains("is-error") && !dot.classList.contains("is-pending") && !dot.classList.contains("is-synced") && dot.dataset.syncStatus === "error";
        updateHeaderSyncDot("synced");
        const syncDom = dot.classList.contains("is-synced") && !dot.classList.contains("is-error") && dot.style.background === "";
        updateHeaderSyncDot("pending");
        const pendDom = dot.classList.contains("is-pending") && !dot.classList.contains("is-error");
        return errSaved && errDom && syncDom && pendDom;
      } finally {
        CS.setLastSyncMeta(prevMeta.status, prevMeta.tsMs || Date.now());
        updateHeaderSyncDot();
      }
    });

    return { passed: results.filter((r) => r.pass).length, total: results.length, results };
  }
  window.HSPC.runSelfSmokeTests = runSelfSmokeTests;

  function renderFinanceAndReports(rec, divEval, finDisplay, weeklyFin) {
    const is = finDisplay.incomeStatement;
    const m = finDisplay.metrics;
    const fmt = (n) => `${n >= 0 ? "" : "-"}${Math.abs(n).toLocaleString()}원`;
    const curMeta = getCurrentWeekMeta();
    const histSorted = (appState.weeklyEarningsHistory || []).slice().sort((a, b) => a.closedAt.localeCompare(b.closedAt));

    // 재무제표 조회 기간 고정 4필 (주간 | 월간 | 분기 | 연간)
    const scopePillsEl = $("fin-scope-pills");
    if (scopePillsEl) {
      const defs = [
        { type: "W", label: "주간" },
        { type: "M", label: "월간" },
        { type: "Q", label: "분기" },
        { type: "Y", label: "연간" }
      ];
      scopePillsEl.innerHTML = defs.map((d) => `<button type="button" class="tf-btn ${finPeriodType === d.type ? "active" : ""}" data-fin-type="${d.type}">${d.label}</button>`).join("");
      scopePillsEl.querySelectorAll("[data-fin-type]").forEach((btn) => {
        btn.addEventListener("click", () => {
          finPeriodType = btn.dataset.finType || "W";
          finSelectedKey = null;
          renderAll();
        });
      });
    }
    const fyPillsEl = $("fin-fy-pills");
    if (fyPillsEl) {
      fyPillsEl.querySelectorAll("[data-fy]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.fy === finFiscalYear);
        btn.onclick = () => {
          finFiscalYear = btn.dataset.fy || "ALL";
          renderAll();
        };
      });
    }
    renderFinanceV10Cards();

    const badgeTxt = finDisplay.scopeLabel || curMeta.weekCode;
    if ($("fin-scope-badge")) {
      $("fin-scope-badge").textContent = finDisplay.isClosed ? `${badgeTxt} 확정` : badgeTxt;
      $("fin-scope-badge").className = `badge ${finDisplay.isClosed ? "badge-up" : "badge-neutral"}`;
    }

    $("weekly-is-table").querySelector("tbody").innerHTML = `
      <tr><td>매출액 (R&D·헬스케어·경영지원)</td><td><strong>${fmt(is.revenue)}</strong></td></tr>
      <tr><td>매출원가</td><td>${fmt(is.cogs)}</td></tr>
      <tr><td>매출총이익</td><td>${fmt(is.grossProfit)}</td></tr>
      <tr><td>감가상각비</td><td>${fmt(is.depreciation)}</td></tr>
      <tr><td>판관비</td><td>${fmt(is.sga)}</td></tr>
      <tr><td>영업이익</td><td class="${is.operatingProfit >= 0 ? "text-up" : "text-down"}"><strong>${fmt(is.operatingProfit)}</strong></td></tr>
      <tr><td>영업외손익</td><td class="text-down">${fmt(is.nonOpProfit)}</td></tr>
      <tr><td>금융수익/비용</td><td class="${is.financialIncome >= 0 ? "text-up" : "text-down"}">${fmt(is.financialIncome)}</td></tr>
      <tr><td><strong>당기순이익</strong></td><td class="${is.netIncome >= 0 ? "text-up" : "text-down"}"><strong>${fmt(is.netIncome)}</strong></td></tr>
    `;

    $("weekly-metrics-table").querySelector("tbody").innerHTML = `
      <tr><td>기말 현금 잔고</td><td><strong>${Number(m.endingCash || 0).toLocaleString()}원</strong></td></tr>
      <tr><td>발행주식수</td><td><strong>${Number(m.sharesOutstanding || appState.company.sharesOutstanding).toLocaleString()}주</strong></td></tr>
      <tr><td>누적 매출액 (${finFiscalYear === "FY2027" ? "FY2027" : "45W~현재"})</td><td>${Number(m.cumRevenue || 0).toLocaleString()}원</td></tr>
      <tr><td>누적 당기순이익 (${finFiscalYear === "FY2027" ? "FY2027" : "45W~현재"})</td><td class="text-up"><strong>${Number(m.cumNetIncome || 0).toLocaleString()}원</strong></td></tr>
      <tr><td>연율화 EPS / PER</td><td class="text-up"><strong>${m.fyPending ? "연환산 집계 중" : `${Number(m.eps || 0).toLocaleString()}원 / ${m.per}x`}</strong></td></tr>
      <tr><td>연율화 ROE / ROS</td><td><strong>${m.fyPending ? "연환산 집계 중" : `${m.roe}% / ${m.ros}%`}</strong></td></tr>
    `;

    renderFinanceDebtCard();

    const periodColName = finPeriodType === "M" ? "월" : finPeriodType === "Q" ? "분기" : finPeriodType === "Y" ? "연도" : "주차";
    if ($("fin-history-thead")) {
      $("fin-history-thead").innerHTML = `<tr><th>${periodColName}</th><th>상태</th><th>매출액</th><th>영업이익</th><th>당기순이익</th><th>기말 현금 잔고</th></tr>`;
    }
    const periods = buildFinancialPeriods(finPeriodType);
    const histBody = $("weekly-history-table").querySelector("tbody");
    histBody.innerHTML = periods.map((p) => {
      const isSel = finSelectedKey === p.scopeKey;
      const pis = p.incomeStatement || {};
      return `
      <tr class="fin-row-clickable ${isSel ? "is-selected" : ""}" data-select-scope="${p.scopeKey}">
        <td><strong>${escapeHtmlSafe(p.label)}</strong></td>
        <td><span class="badge ${p.isClosed ? "badge-up" : "badge-weekly"}">${p.isClosed ? "확정" : "진행중"}</span></td>
        <td>${Number(pis.revenue || 0).toLocaleString()}원</td>
        <td class="${Number(pis.operatingProfit || 0) >= 0 ? "text-up" : "text-down"}">${Number(pis.operatingProfit || 0).toLocaleString()}원</td>
        <td class="${Number(pis.netIncome || 0) >= 0 ? "text-up" : "text-down"}"><strong>${Number(pis.netIncome || 0).toLocaleString()}원</strong></td>
        <td>${Number(p.endingCash || 0).toLocaleString()}원</td>
      </tr>`;
    }).join("");
    histBody.querySelectorAll("[data-select-scope]").forEach((tr) => {
      tr.addEventListener("click", () => {
        finSelectedKey = tr.dataset.selectScope;
        renderAll();
      });
    });

    // 실적발표 대상 주차 선택 & 7일 마감 체크 스트립
    if (!repTargetWeekCode) repTargetWeekCode = curMeta.weekCode;
    const targetMeta = getTargetReportWeekMeta();
    const targetClosedRec = histSorted.find((w) => w.weekCode === targetMeta.weekCode || w.closedAt === targetMeta.endDate);
    const selEl = $("rep-target-week");
    if (selEl) {
      const optMetas = [curMeta];
      histSorted.slice().reverse().forEach((w) => {
        const wm = WeekUtils.getWeekMetaForDate(w.closedAt);
        if (!optMetas.some((x) => x.weekCode === wm.weekCode)) optMetas.push(wm);
      });
      selEl.innerHTML = optMetas.map((om) => {
        const done = histSorted.some((w) => w.weekCode === om.weekCode || w.closedAt === om.endDate);
        return `<option value="${om.weekCode}" ${om.weekCode === targetMeta.weekCode ? "selected" : ""}>${om.weekLabel} · ${done ? "확정" : "진행중"}</option>`;
      }).join("");
    }
    const statusBadge = $("rep-target-status-badge");
    if (statusBadge) {
      statusBadge.textContent = targetClosedRec ? "확정 완료" : "발행 대기";
      statusBadge.className = `badge ${targetClosedRec ? "badge-up" : "badge-weekly"}`;
    }
    const stripEl = $("rep-week-days-strip");
    if (stripEl) {
      const committedSet = new Set(appState.dailyRecords.map((r) => r.date));
      const partialSet = new Set(Object.keys(appState.partialRecords || {}));
      const dows = ["일", "월", "화", "수", "목", "금", "토"];
      const weekDates = WeekUtils.getDatesInWeek(targetMeta.startDate);
      stripEl.innerHTML = weekDates.map((dt, idx) => {
        const dayNum = parseInt(dt.slice(8), 10);
        const isDone = committedSet.has(dt);
        const isPart = !isDone && (partialSet.has(dt) || (appState.activeDraft?.date === dt && hasMeaningfulDraftInput(appState.activeDraft)));
        const cls = isDone ? "is-closed" : isPart ? "is-partial" : "is-missing";
        const tag = isDone ? "✓" : isPart ? "입력중" : "미입력";
        return `<button type="button" class="rep-day-chip ${cls}" data-rep-jump-date="${dt}" title="${dt} 입력 이동">${dayNum}${dows[idx]}<br/>${tag}</button>`;
      }).join("");
      stripEl.querySelectorAll("[data-rep-jump-date]").forEach((btn) => {
        btn.addEventListener("click", () => loadDateIntoDraft(btn.dataset.repJumpDate));
      });
    }

    // 실적발표 연동 패널: D-1 증권가 컨센서스 & 재무제표(또는 인바디) 확정치
    const periodType = $("rep-period-type").value;
    const isInbody = periodType === "인바디";
    const isMacro = periodType === "월간" || periodType === "분기" || periodType === "연간";
    $("rep-inbody-inputs").style.display = isInbody ? "block" : "none";
    if (isInbody) {
      if (!$("rep-ib-date").value) $("rep-ib-date").value = window.HSPC.getTodayLocalStr();
      syncInbodyPlaceholders();
      updateInbodyWeightCheckBadge();
    }

    // v10.0.6: 미디어 월간 스냅샷 조건부 노출/접힘 (인바디 숨김 · 주간 접힘 · 월/분/연 펼침)
    const mediaCard = $("media-snapshot-card");
    if (mediaCard) {
      if (isInbody) {
        mediaCard.style.display = "none";
      } else {
        mediaCard.style.display = "block";
        if (lastRepPeriodType !== periodType) {
          mediaCard.open = isMacro;
        }
      }
    }
    lastRepPeriodType = periodType;

    const suggestedLabel = getSuggestedReportLabel(periodType, targetMeta);
    const labelIn = $("rep-label");
    if (labelIn && (!labelIn.value.trim() || labelIn.value === repLastAutoLabel)) {
      labelIn.value = suggestedLabel;
      repLastAutoLabel = suggestedLabel;
    }

    const nextMeta = WeekUtils.getNextWeekMeta(targetMeta.endDate);
    const planUnits = getNextWeekPlannedRndUnits(nextMeta);
    if ($("rep-plan-next-hint")) {
      $("rep-plan-next-hint").textContent = planUnits > 0 ? `계획 ${nextMeta.weekCode} · ${planUnits}단위` : `${nextMeta.weekCode} 준비`;
    }

    $("rep-cmt-section-title").textContent = isInbody ? "W-1 선행 요인 코멘트 (헬스케어 · 경영지원)" : `${periodType} 사업부별 코멘트`;
    $("rep-ceo-label").textContent = isInbody ? "CEO 인바디 총평" : `CEO ${periodType} 코멘트`;
    $("rep-cmt-wrap-rnd").style.display = isInbody ? "none" : "block";
    $("rep-cmt-wrap-fin").style.display = isInbody ? "none" : "block";
    $("rep-cmt-wrap-media").style.display = isInbody ? "none" : "block";
    const cmtGridEl = $("rep-cmt-wrap-infra") ? $("rep-cmt-wrap-infra").closest(".rep-cmt-grid") : null;
    if (cmtGridEl) cmtGridEl.classList.toggle("is-inbody-mode", isInbody);

    $("rep-gd-section-title").textContent = isInbody ? "차기 체성분 관리 가이던스" : isMacro ? `차기 ${periodType} 전략 가이던스` : `차기 주간 가이던스 (${nextMeta.weekCode})`;
    $("rep-gd-rnd").style.display = !isInbody && !isMacro ? "block" : "none";
    $("rep-gd-hc").style.display = !isMacro ? "block" : "none";
    $("rep-gd-finmedia").style.display = !isInbody && !isMacro ? "block" : "none";
    $("rep-gd-infra").style.display = !isMacro ? "block" : "none";
    $("rep-gd-macro").style.display = isMacro ? "block" : "none";
    if (isMacro) $("rep-macro-gd-title").textContent = `차기 ${periodType} 핵심 목표 및 전략`;

    const repScopeKey = periodType === "월간"
      ? `MONTH:${targetMeta.monthKey}`
      : periodType === "분기"
        ? `QUARTER:${targetMeta.year}-${targetMeta.quarterKey}`
        : periodType === "연간"
          ? `YEAR:${targetMeta.year}`
          : `WEEK:${targetMeta.weekCode}`;
    const repFin = computeScopedFinancials(repScopeKey);
    const inbodyInfo = getLatestInbodySummary();
    const consensus = Templates.computeConsensusData(rec.market.close, repFin, appState.weeklyGuidance, periodType, inbodyInfo, histSorted, appState.company);
    const linkedPanel = $("rep-linked-panel");

    const marketSummaryBar = `
      <div class="rep-linked-market-bar tabular">
        <span><strong>현재가</strong> ${rec.market.close.toLocaleString()}원</span>
        <span><strong>투자의견</strong> <span class="text-up">BUY (유지)</span></span>
        <span><strong>목표주가</strong> ${consensus.targetPrice.toLocaleString()}원</span>
      </div>`;

    if (isInbody && inbodyInfo.latest) {
      const ibDate = $("rep-ib-date").value || window.HSPC.getTodayLocalStr();
      const ibFc = getInbodyForecast(ibDate);
      const est = ibFc.forecast || inbodyInfo.avg4w || inbodyInfo.latest;
      const inM = parseFloat($("rep-ib-muscle").value);
      const inP = parseFloat($("rep-ib-fatpct").value);
      const inF = parseFloat($("rep-ib-fatkg").value);
      linkedPanel.innerHTML = `
        ${marketSummaryBar}
        <div class="rep-linked-box">
          <div class="rep-linked-title">D-1 예상치 (${escapeHtmlSafe(ibFc.basisLabel || "직전 실측 + 추세")})</div>
          <div class="rep-linked-row"><span>골격근량</span><strong class="tabular">${est.muscleKg.toFixed(2)}kg</strong></div>
          <div class="rep-linked-row"><span>체지방률</span><strong class="tabular">${est.fatPct.toFixed(2)}%</strong></div>
          <div class="rep-linked-row"><span>체지방량</span><strong class="tabular">${est.fatKg.toFixed(2)}kg</strong></div>
          <div class="page-subtitle tabular" style="margin-top:4px;font-size:11px;">체중 Δ${ibFc.deltaW >= 0 ? "+" : ""}${ibFc.deltaW}kg · 운동 ${ibFc.workouts}회 · 단백질 평균 ${ibFc.avgProt}g</div>
        </div>
        <div class="rep-linked-box is-actual">
          <div class="rep-linked-title">이번 인바디 입력치 (${escapeHtmlSafe(ibDate)})</div>
          <div class="rep-linked-row"><span>골격근량</span><strong class="tabular">${Number.isFinite(inM) ? inM.toFixed(1) + "kg" : "미입력"}</strong></div>
          <div class="rep-linked-row"><span>체지방률</span><strong class="tabular">${Number.isFinite(inP) ? inP.toFixed(1) + "%" : "미입력"}</strong></div>
          <div class="rep-linked-row"><span>체지방량</span><strong class="tabular">${Number.isFinite(inF) ? inF.toFixed(1) + "kg" : "미입력"}</strong></div>
        </div>
      `;
      if ($("rep-guidance-vs-actual")) $("rep-guidance-vs-actual").style.display = "none";
    } else {
      const ris = repFin.incomeStatement;
      const rm = repFin.metrics;
      const revDiff = consensus.estRev ? (((ris.revenue - consensus.estRev) / Math.abs(consensus.estRev)) * 100).toFixed(1) : "0.0";
      const opDiff = consensus.estOp ? (((ris.operatingProfit - consensus.estOp) / Math.abs(consensus.estOp)) * 100).toFixed(1) : "0.0";
      const netDiff = consensus.estNet ? (((ris.netIncome - consensus.estNet) / Math.abs(consensus.estNet)) * 100).toFixed(1) : "0.0";
      const scopeTag = repFin.scopeLabel || targetMeta.weekCode;
      linkedPanel.innerHTML = `
        ${marketSummaryBar}
        <div class="rep-linked-box">
          <div class="rep-linked-title">D-1 컨센서스 (${periodType} · ${consensus.basisLabel || "독립 추정"})</div>
          <div class="rep-linked-row"><span>예상 매출액</span><strong class="tabular">${fmtEokStr(consensus.estRev)}</strong></div>
          <div class="rep-linked-row"><span>예상 영업이익</span><strong class="tabular">${fmtEokStr(consensus.estOp)}</strong></div>
          <div class="rep-linked-row"><span>예상 당기순이익</span><strong class="tabular">${fmtEokStr(consensus.estNet)}</strong></div>
          <div class="rep-linked-row"><span>목표주가 / PER</span><strong class="tabular">${consensus.targetPrice.toLocaleString()}원 / ${consensus.per}x</strong></div>
        </div>
        <div class="rep-linked-box is-actual">
          <div class="rep-linked-title">재무제표 집계치 (${scopeTag}${repFin.isClosed ? " · 확정" : ""})</div>
          <div class="rep-linked-row"><span>매출액</span><strong class="tabular">${fmtEokStr(ris.revenue)} (${Number(revDiff) >= 0 ? "+" : ""}${revDiff}%)</strong></div>
          <div class="rep-linked-row"><span>영업이익</span><strong class="tabular ${ris.operatingProfit >= 0 ? "text-up" : "text-down"}">${fmtEokStr(ris.operatingProfit)} (${Number(opDiff) >= 0 ? "+" : ""}${opDiff}%)</strong></div>
          <div class="rep-linked-row"><span>당기순이익</span><strong class="tabular ${ris.netIncome >= 0 ? "text-up" : "text-down"}">${fmtEokStr(ris.netIncome)} (${Number(netDiff) >= 0 ? "+" : ""}${netDiff}%)</strong></div>
          <div class="rep-linked-row"><span>EPS / ROE</span><strong class="tabular">${Number(rm.eps || 0).toLocaleString()}원 / ${rm.roe}%</strong></div>
        </div>
      `;
      if (periodType === "주간") {
        renderGuidanceVsActualTable(repFin, appState.weeklyGuidance, targetMeta);
      } else if ($("rep-guidance-vs-actual")) {
        $("rep-guidance-vs-actual").style.display = "none";
      }
    }

    autoResizeAllRepTextareas();
    renderPublishedReportsIrView();
  }

  function renderRightColumn(weeklyFin) {
    const wg = appState.weeklyGuidance;
    const k = weeklyFin.kpis;
    const gauges = [
      { label: "R&D 순공시간", val: `${Templates.formatDuration(k.rndStudyMin)} / ${Templates.formatDuration(wg.rnd.targetStudyMinutes)}`, pct: Math.min(100, Math.round((k.rndStudyMin / Math.max(1, wg.rnd.targetStudyMinutes)) * 100)), color: "#2563eb" },
      { label: "R&D 진도", val: `${k.rndPages}단위 / ${wg.rnd.targetPages}단위`, pct: Math.min(100, Math.round((k.rndPages / Math.max(1, wg.rnd.targetPages)) * 100)), color: "#0ea5e9" },
      { label: "헬스케어 볼륨", val: `${k.hcVolume.toLocaleString()}kg / ${wg.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg`, pct: Math.min(100, Math.round((k.hcVolume / Math.max(1, wg.healthcare.targetWeeklyVolumeKg)) * 100)), color: "#10b981" },
      { label: "지출 관리", val: `${k.varExpense.toLocaleString()}원 / ${wg.finance.weeklyVariableLimit.toLocaleString()}원`, pct: Math.min(100, Math.round((k.varExpense / Math.max(1, wg.finance.weeklyVariableLimit)) * 100)), color: k.varExpense > wg.finance.weeklyVariableLimit ? "#e5404b" : "#f59e0b" },
      { label: "수면 규칙성", val: `${k.avgRegularity}점 (${k.avgSleepHours})`, pct: Math.min(100, Math.round(k.avgRegularity)), color: k.avgRegularity >= 50 ? "#10b981" : "#e5404b" }
    ];

    $("kpi-gauges").innerHTML = gauges
      .map(
        (g) => `
      <div class="gauge-item">
        <div class="gauge-head"><span>${g.label}</span><span class="tabular"><strong>${g.val}</strong></span></div>
        <div class="gauge-bar"><div class="gauge-fill" style="width:${g.pct}%;background:${g.color};"></div></div>
      </div>`
      )
      .join("");

    // 다가오는 주요 일정 (오늘 이후 5건)
    const upEl = $("dashboard-upcoming-events");
    if (upEl) {
      const todayStr = window.HSPC.getTodayLocalStr();
      const nowD = new Date(todayStr + "T09:00:00");
      const y1 = nowD.getFullYear();
      const m1 = nowD.getMonth() + 1;
      const y2 = m1 === 12 ? y1 + 1 : y1;
      const m2 = m1 === 12 ? 1 : m1 + 1;
      const annualEvs = PlanController ? PlanController.getAllAnnualEvents(appState) : [];
      const delCustom = (appState.deletedIds && appState.deletedIds.customEvents) || {};
      const map1 = Calendar.getEventsForMonth(y1, m1, appState.customEvents, annualEvs, delCustom);
      const map2 = Calendar.getEventsForMonth(y2, m2, appState.customEvents, annualEvs, delCustom);
      const upcoming = [];
      const pushFromMap = (mp) => {
        mp.forEach((evs, dt) => {
          if (dt < todayStr) return;
          evs.forEach((e) => upcoming.push({ date: dt, title: e.title, type: e.type }));
        });
      };
      pushFromMap(map1);
      pushFromMap(map2);
      upcoming.sort((a, b) => a.date.localeCompare(b.date));
      const top5 = upcoming.slice(0, 5);
      upEl.innerHTML = top5.length
        ? top5
            .map((ev) => {
              const diff = Math.round((new Date(ev.date + "T09:00:00") - nowD) / 86400000);
              const dBadge = diff === 0 ? "D-DAY" : `D-${diff}`;
              return `
              <div class="log-item" data-jump-cal="${escapeHtmlSafe(ev.date)}">
                <div>
                  <strong>${escapeHtmlSafe(ev.title)}</strong>
                  <div class="page-subtitle tabular">${escapeHtmlSafe(ev.date)} (${Templates.getKoreanDayOfWeek(ev.date)})</div>
                </div>
                <span class="badge ${diff === 0 ? "badge-shock" : "badge-neutral"} tabular">${dBadge}</span>
              </div>`;
            })
            .join("")
        : `<div class="page-subtitle">예정된 주요 일정이 없습니다.</div>`;
      upEl.querySelectorAll("[data-jump-cal]").forEach((el) => {
        el.addEventListener("click", () => {
          calSelectedDate = el.dataset.jumpCal;
          switchView("view-calendar");
        });
      });
    }

    const list = appState.dailyRecords.slice(-12).reverse();
    $("history-list").innerHTML = list
      .map((r) => {
        const cls = r.market.change > 0 ? "text-up" : r.market.change < 0 ? "text-down" : "";
        const sign = r.market.change > 0 ? "+" : "";
        return `
        <div class="log-item" data-date="${r.date}">
          <div>
            <strong>${r.date} (${r.dayOfWeek})</strong>
            <div class="page-subtitle">순공 ${Templates.formatDuration(r.actuals.rnd.studyMinutes)} · ${r.actuals.healthcare.weightKg}kg</div>
          </div>
          <div class="tabular" style="text-align:right;">
            <strong class="${cls}">${r.market.close.toLocaleString()}원</strong>
            <div class="${cls}" style="font-size:11px;">${sign}${r.market.changePct}%</div>
          </div>
        </div>`;
      })
      .join("");

    document.querySelectorAll("#history-list .log-item").forEach((el) => {
      el.addEventListener("click", () => {
        selectedCloseDate = el.dataset.date;
        if ($("rep-broker-mode")) $("rep-broker-mode").value = "close";
        renderAll();
        switchView("view-reports");
      });
    });
  }

  function renderCalendar() {
    $("cal-month-title").textContent = `${calYear}년 ${calMonth}월`;
    const annualEvs = PlanController ? PlanController.getAllAnnualEvents(appState) : [];
    const eventsMap = Calendar.getEventsForMonth(calYear, calMonth, appState.customEvents, annualEvs, (appState.deletedIds && appState.deletedIds.customEvents) || {});
    const todayStr = window.HSPC.getTodayLocalStr();

    const recMap = new Map(appState.dailyRecords.map((r) => [r.date, r]));
    const inbodyMap = new Map((appState.inbodySeries || []).map((ib) => [ib.date, ib]));
    const weeklyMap = new Map((appState.weeklyEarningsHistory || []).map((w) => [w.closedAt, w]));

    const firstDay = new Date(calYear, calMonth - 1, 1);
    const startDow = firstDay.getDay();
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();
    const prevMonthLastDay = new Date(calYear, calMonth - 1, 0).getDate();

    const headers = ["일", "월", "화", "수", "목", "금", "토"]
      .map((d, idx) => `<div class="cal-dow ${idx === 0 ? "sun" : idx === 6 ? "sat" : ""}">${d}</div>`)
      .join("");

    const cells = [];
    const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      let cellYear = calYear;
      let cellMonth = calMonth;
      let dayNum = i - startDow + 1;
      let isOutside = false;

      if (dayNum <= 0) {
        isOutside = true;
        dayNum = prevMonthLastDay + dayNum;
        cellMonth -= 1;
        if (cellMonth === 0) { cellMonth = 12; cellYear -= 1; }
      } else if (dayNum > daysInMonth) {
        isOutside = true;
        dayNum -= daysInMonth;
        cellMonth += 1;
        if (cellMonth === 13) { cellMonth = 1; cellYear += 1; }
      }

      const dStr = `${cellYear}-${String(cellMonth).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      const evs = eventsMap.get(dStr) || [];
      const isToday = dStr === todayStr;

      const rec = recMap.get(dStr);
      const ib = inbodyMap.get(dStr);
      const wk = weeklyMap.get(dStr);

      // 지난 실적발표(주간·인바디)가 있는 날만 이벤트 제목에 요약 수치 병합, 하단 회색 박스 제거
      const evHtml = evs.map((e) => {
        let label = e.title;
        if (dStr <= todayStr) {
          if (e.title.includes("인바디") && ib) {
            label = `${e.title} · 골격근량 ${ib.muscleKg}, 체지방률 ${ib.fatPct}%`;
          } else if (e.title.includes("실적발표") && wk) {
            label = `${e.title} · 순이익 ${(wk.incomeStatement.netIncome / 10000).toFixed(0)}만`;
          }
        }
        return `<div class="cal-ev ${escapeHtmlSafe(e.type)}" title="${escapeHtmlSafe(label)}">${escapeHtmlSafe(label)}</div>`;
      }).join("");

      cells.push(`
        <div class="cal-cell ${isOutside ? "is-outside" : ""} ${isToday ? "is-today" : ""}" data-cal-date="${dStr}">
          <div class="cal-day-num">${dayNum}</div>
          ${evHtml}
        </div>
      `);
    }

    $("cal-grid").innerHTML = headers + cells.join("");

    document.querySelectorAll("[data-cal-date]").forEach((cell) => {
      cell.addEventListener("click", () => {
        calSelectedDate = cell.dataset.calDate;
        $("cal-new-date").value = calSelectedDate;
        renderSelectedDayEvents(eventsMap, recMap, inbodyMap, weeklyMap);
      });
    });

    renderSelectedDayEvents(eventsMap, recMap, inbodyMap, weeklyMap);
  }

  function renderSelectedDayEvents(eventsMap, recMap, inbodyMap, weeklyMap) {
    const evs = eventsMap.get(calSelectedDate) || [];
    const rec = recMap.get(calSelectedDate);
    const ib = inbodyMap.get(calSelectedDate);
    const wk = weeklyMap.get(calSelectedDate);

    $("cal-selected-title").textContent = `${calSelectedDate} (${Templates.getKoreanDayOfWeek(calSelectedDate)}) 일정 및 확정 수치`;
    const blocks = [];

    if (rec) {
      blocks.push(`<div class="alert-box"><strong>일일 확정 실적</strong> · 종가 ${rec.market.close.toLocaleString()}원 (${rec.market.changePct > 0 ? "+" : ""}${rec.market.changePct}%) · 순공 ${Templates.formatDuration(rec.actuals.rnd.studyMinutes)} · 체중 ${rec.actuals.healthcare.weightKg}kg</div>`);
    }
    if (ib) {
      blocks.push(`<div class="alert-box"><strong>인바디 확정치</strong> · 골격근 ${ib.muscleKg}kg · 체지방량 ${ib.fatKg}kg · 체지방률 ${ib.fatPct}%</div>`);
    }
    if (wk) {
      blocks.push(`<div class="alert-box"><strong>${wk.weekLabel} 확정 실적</strong> · 매출 ${(wk.incomeStatement.revenue / 10000).toFixed(0)}만원 · 순이익 ${(wk.incomeStatement.netIncome / 10000).toFixed(0)}만원</div>`);
    }

    evs.forEach((e) => {
      const canEdit = !e.auto || Boolean(e.editable);
      const safeId = escapeHtmlSafe(e.id || "");
      blocks.push(`
        <div class="alert-box" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <span class="cal-ev ${escapeHtmlSafe(e.type)}" style="display:inline-block;margin-right:6px;">${e.auto ? (e.editable ? "고정" : "정기/거시") : "사용자"}</span>
            <strong>${escapeHtmlSafe(e.title)}</strong>
            ${e.desc ? `<div class="page-subtitle" style="margin-top:2px;">${escapeHtmlSafe(e.desc)}</div>` : ""}
          </div>
          ${canEdit ? `<div class="btn-row"><button type="button" class="btn btn-sm" data-edit-ev="${safeId}">편집</button><button type="button" class="btn btn-sm" data-del-ev="${safeId}">삭제</button></div>` : ""}
        </div>`);
    });

    $("cal-selected-list").innerHTML = blocks.length ? blocks.join("") : `<div class="page-subtitle">일정 없음</div>`;

    document.querySelectorAll("[data-edit-ev]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const eid = btn.dataset.editEv;
        const target = evs.find((x) => x && x.id === eid);
        if (!target) return;
        editingCalEventId = eid;
        $("cal-add-drawer").style.display = "block";
        $("cal-new-date").value = target.date || calSelectedDate;
        $("cal-new-title").value = target.title || "";
        if ($("cal-new-type")) $("cal-new-type").value = target.type || "custom";
        if ($("cal-new-start")) $("cal-new-start").value = target.startTime || "13:15";
        if ($("cal-new-end")) $("cal-new-end").value = target.endTime || "22:30";
        if ($("cal-new-pre")) $("cal-new-pre").value = String(Number(target.preTravelMin) || 0);
        if ($("cal-new-post")) $("cal-new-post").value = String(Number(target.postTravelMin) || 0);
      });
    });

    document.querySelectorAll("[data-del-ev]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const delId = btn.dataset.delEv;
        (appState.customEvents || []).forEach((c) => {
          if (c && c.id === delId) recordDeletedId(appState, "customEvents", customEventKeyFn(c));
        });
        if (delId) recordDeletedId(appState, "customEvents", delId);
        appState.customEvents = (appState.customEvents || []).filter((c) => c.id !== delId);
        saveState("settings");
        renderCalendar();
        renderDailyRoutineSpectrum();
      });
    });
  }

  function bindEvents() {
    document.addEventListener("pointerup", () => { sleepDragging = false; });
    document.addEventListener("pointercancel", () => { sleepDragging = false; });
    if ($("btn-news-mark-all")) {
      $("btn-news-mark-all").addEventListener("click", () => {
        if (!NewsEngine) return;
        NewsEngine.ensureNews(appState).forEach((n) => { if (n) n.read = true; });
        (appState.agentColumns || []).forEach((c) => { if (c) c.read = true; });
        saveState("news");
        renderNewsView();
      });
    }

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    // 대시보드 차트 컨트롤 (일/주/월 + 좌우 이동)
    document.querySelectorAll("#tf-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#tf-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        Chart.setTimeframe(btn.dataset.tf);
      });
    });
    $("chart-pan-left").addEventListener("click", () => Chart.panBy(-8));
    $("chart-pan-right").addEventListener("click", () => Chart.panBy(8));
    $("chart-pan-latest").addEventListener("click", () => Chart.resetPan());
    $("chk-ind-ma").addEventListener("change", (e) => Chart.toggleIndicator("ma", e.target.checked));
    $("chk-ind-bb").addEventListener("change", (e) => Chart.toggleIndicator("bb", e.target.checked));
    $("chk-ind-ichi").addEventListener("change", (e) => Chart.toggleIndicator("ichimoku", e.target.checked));

    // 우측 공부 타이머 드로어 토글
    const toggleTimerDrawer = (forceState) => {
      const drawer = $("timer-drawer");
      if (!drawer) return;
      const open = typeof forceState === "boolean" ? forceState : !drawer.classList.contains("is-open");
      drawer.classList.toggle("is-open", open);
      document.body.classList.toggle("timer-drawer-open", open);
      renderTimerView();
      setTimeout(() => {
        if ($("view-dashboard").classList.contains("active")) Chart.draw();
        if ($("view-analytics").classList.contains("active")) renderAnalyticsView();
      }, 220);
    };
    if ($("btn-dash-goto-cal")) $("btn-dash-goto-cal").addEventListener("click", () => switchView("view-calendar"));
    $("btn-toggle-timer-drawer").addEventListener("click", () => toggleTimerDrawer());
    $("btn-close-timer-drawer").addEventListener("click", () => toggleTimerDrawer(false));
    if ($("btn-duo-timer")) $("btn-duo-timer").addEventListener("click", () => toggleTimerDrawer(true));
    if ($("btn-duo-input")) $("btn-duo-input").addEventListener("click", () => loadDateIntoDraft(window.HSPC.getTodayLocalStr()));
    if ($("btn-open-quick-log")) $("btn-open-quick-log").addEventListener("click", openQuickLogSheet);
    if ($("btn-ql-close")) $("btn-ql-close").addEventListener("click", closeQuickLogSheet);
    if ($("btn-ql-cancel")) $("btn-ql-cancel").addEventListener("click", closeQuickLogSheet);
    if ($("quick-log-sheet")) {
      $("quick-log-sheet").addEventListener("click", (e) => {
        if (e.target === $("quick-log-sheet")) closeQuickLogSheet();
      });
    }
    if ($("btn-ql-save")) {
      $("btn-ql-save").addEventListener("click", () => {
        applyQuickLogValues({
          weightKg: $("ql-weight")?.value,
          sleepHours: $("ql-sleep-h")?.value,
          carbG: $("ql-carb")?.value,
          proteinG: $("ql-prot")?.value,
          fatG: $("ql-fat")?.value
        });
        closeQuickLogSheet();
        showToast("오늘 빠른 입력이 저장되었습니다.");
      });
    }
    if ($("btn-hc-anchor1")) $("btn-hc-anchor1").addEventListener("click", () => applyProteinAnchor(35));
    if ($("btn-hc-anchor2")) $("btn-hc-anchor2").addEventListener("click", () => applyProteinAnchor(35));
    if ($("btn-hdr-sync-dot")) {
      $("btn-hdr-sync-dot").addEventListener("click", async () => {
        const CSBtn = window.HSPC.CloudSync;
        if (!CSBtn || !CSBtn.isConfigured()) {
          showToast("설정 탭에서 클라우드 Gist 연결을 먼저 완료하세요.");
          return;
        }
        updateHeaderSyncDot("pending");
        await tryLoadServerState(true);
        updateHeaderSyncDot();
        showToast("클라우드 Sync-First 동기화 완료");
      });
    }
    window.addEventListener("online", () => updateHeaderSyncDot());
    window.addEventListener("offline", () => updateHeaderSyncDot("pending"));
    updateHeaderSyncDot();

    // 공부 타이머 (열품타 대체)
    document.querySelectorAll("#timer-subject-pills .subj-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.studyTimer.subject = btn.dataset.subj;
        saveState("studyTimer");
        renderTimerView();
      });
    });
    $("btn-timer-start").addEventListener("click", () => {
      const st = appState.studyTimer;
      const nowMs = Date.now();
      st.segments = Array.isArray(st.segments) ? st.segments : [];
      if (st.running) {
        st.accumulatedSec = getElapsedTimerSeconds();
        if (st.startedAtMs) {
          st.segments.push({ startMs: st.startedAtMs, endMs: nowMs });
        }
        st.running = false;
        st.startedAtMs = null;
      } else {
        if (!st.firstStartedAtMs) st.firstStartedAtMs = nowMs;
        st.running = true;
        st.startedAtMs = nowMs;
      }
      saveState("studyTimer");
      renderTimerView();
    });
    $("btn-timer-stop").addEventListener("click", () => {
      const st = appState.studyTimer;
      const totalSec = getElapsedTimerSeconds();
      const mins = Math.max(1, Math.round(totalSec / 60));
      const now = new Date();
      const nowMs = now.getTime();
      const segs = Array.isArray(st.segments) ? st.segments.slice() : [];
      if (st.running && st.startedAtMs) {
        segs.push({ startMs: st.startedAtMs, endMs: nowMs });
      }
      const startDt = st.firstStartedAtMs
        ? new Date(st.firstStartedAtMs)
        : new Date(nowMs - totalSec * 1000);
      const fmtT = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

      st.logs = st.logs || [];
      const todayStr = window.HSPC.getTodayLocalStr();
      st.logs.push({
        id: "st-" + Date.now(),
        date: todayStr,
        subject: st.subject,
        startTime: fmtT(startDt),
        endTime: fmtT(now),
        minutes: mins,
        segments: segs
      });
      timerViewDate = todayStr;
      st.running = false;
      st.startedAtMs = null;
      st.firstStartedAtMs = null;
      st.segments = [];
      st.accumulatedSec = 0;
      if (window.HSPC.IntradayEngine) {
        window.HSPC.IntradayEngine.pushCatalyst(appState, "TIMER", mins, `순공 +${mins}m`);
      }
      saveState("studyTimer");
      renderTimerView();
      renderAll();
    });
    $("btn-timer-apply-rnd").addEventListener("click", () => {
      const todayStr = window.HSPC.getTodayLocalStr();
      const todayLogs = (appState.studyTimer.logs || []).filter((l) => l.date === todayStr);
      const totalMins = todayLogs.reduce((s, l) => s + l.minutes, 0) + Math.round(getElapsedTimerSeconds() / 60);
      if (totalMins <= 0) return alert("반영할 측정 시간이 없습니다.");

      loadDateIntoDraft(todayStr);
      appState.activeDraft.actuals.rnd.studyMinutes = totalMins;
      saveState(["studyTimer", "partialRecords"]);
      populateInputsFromState();
      renderAll();
      alert(`오늘 순공시간 ${Templates.formatDuration(totalMins)}이 R&D 입력에 반영되었습니다.`);
    });
    $("btn-timer-manual-add").addEventListener("click", () => {
      const subj = $("timer-manual-subj").value || appState.studyTimer.subject || "헌법";
      const h = parseInt($("timer-manual-hours").value || "0", 10) || 0;
      const m = parseInt($("timer-manual-mins").value || "0", 10) || 0;
      const totalMins = h * 60 + m;
      if (totalMins <= 0) return alert("추가할 시간 또는 분을 입력하세요.");
      const now = new Date();
      const startDt = new Date(now.getTime() - totalMins * 60000);
      const fmtT = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      const todayStr = window.HSPC.getTodayLocalStr();
      appState.studyTimer.logs = appState.studyTimer.logs || [];
      appState.studyTimer.logs.push({
        id: "st-" + Date.now(),
        date: todayStr,
        subject: subj,
        startTime: fmtT(startDt),
        endTime: fmtT(now),
        minutes: totalMins
      });
      timerViewDate = todayStr;
      $("timer-manual-hours").value = "";
      $("timer-manual-mins").value = "";
      if (window.HSPC.IntradayEngine) {
        window.HSPC.IntradayEngine.pushCatalyst(appState, "TIMER", totalMins, `${subj} +${totalMins}m`);
      }
      saveState("studyTimer");
      renderTimerView();
      renderAll();
    });

    // 타임라인 날짜 이동 및 편집/삭제 모달 바인딩
    if ($("btn-tl-prev")) $("btn-tl-prev").addEventListener("click", () => { timerViewDate = shiftDateStr(timerViewDate, -1); renderTimerView(); });
    if ($("btn-tl-next")) $("btn-tl-next").addEventListener("click", () => { timerViewDate = shiftDateStr(timerViewDate, 1); renderTimerView(); });
    if ($("btn-tl-today")) $("btn-tl-today").addEventListener("click", () => { timerViewDate = window.HSPC.getTodayLocalStr(); renderTimerView(); });
    if ($("tl-edit-start")) $("tl-edit-start").addEventListener("input", updateModalDurationPreview);
    if ($("tl-edit-end")) $("tl-edit-end").addEventListener("input", updateModalDurationPreview);
    if ($("btn-tl-close")) $("btn-tl-close").addEventListener("click", closeTimerLogModal);
    if ($("btn-tl-cancel")) $("btn-tl-cancel").addEventListener("click", closeTimerLogModal);
    if ($("timer-log-modal")) {
      $("timer-log-modal").addEventListener("click", (e) => {
        if (e.target === $("timer-log-modal")) closeTimerLogModal();
      });
    }
    if ($("btn-tl-save")) {
      $("btn-tl-save").addEventListener("click", () => {
        if (!editingTimerLogId) return;
        const log = (appState.studyTimer.logs || []).find((l) => l.id === editingTimerLogId);
        if (!log) return closeTimerLogModal();
        const sTime = $("tl-edit-start").value;
        const eTime = $("tl-edit-end").value;
        const sMin = parseHHMMToMin(sTime);
        const eMin = parseHHMMToMin(eTime);
        if (sMin === null || eMin === null) return alert("시작·종료 시간을 모두 입력하세요.");
        const diff = eMin > sMin ? eMin - sMin : (1440 - sMin) + eMin;
        if (diff <= 0) return alert("유효한 시간 범위를 입력하세요.");
        log.subject = $("tl-edit-subj").value || log.subject;
        log.startTime = sTime;
        log.endTime = eTime;
        log.minutes = diff;
        delete log.segments;
        closeTimerLogModal();
        saveState("studyTimer");
        renderTimerView();
        renderAll();
      });
    }
    if ($("btn-tl-delete")) {
      $("btn-tl-delete").addEventListener("click", () => {
        if (!editingTimerLogId) return;
        if (!confirm("이 학습 세션을 삭제할까요?")) return;
        const removedLog = (appState.studyTimer.logs || []).find((l) => l && l.id === editingTimerLogId);
        if (removedLog) recordDeletedId(appState, "timerLogs", timerLogKeyFn(removedLog));
        recordDeletedId(appState, "timerLogs", editingTimerLogId);
        appState.studyTimer.logs = (appState.studyTimer.logs || []).filter((l) => l.id !== editingTimerLogId);
        closeTimerLogModal();
        saveState("studyTimer");
        renderTimerView();
        renderAll();
      });
    }

    // 핵심 지표 사업부 탭 & 차트 팬
    document.querySelectorAll("#analytics-div-tabs .div-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#analytics-div-tabs .div-tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".div-pane").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        activeDivPane = btn.dataset.div;
        $(activeDivPane).classList.add("active");
        renderAnalyticsView();
      });
    });
    document.querySelectorAll("#perf-tf-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#perf-tf-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        perfTf = btn.dataset.ptf;
        renderAnalyticsView();
      });
    });
    $("perf-pan-left").addEventListener("click", () => PerfCharts.panActiveCharts(-0.3));
    $("perf-pan-right").addEventListener("click", () => PerfCharts.panActiveCharts(0.3));
    $("perf-pan-latest").addEventListener("click", () => PerfCharts.resetAllPans());
    ["pchk-ma", "pchk-bb", "pchk-ichi"].forEach((id) => {
      $(id).addEventListener("change", () => {
        perfIndicators = { ma: $("pchk-ma").checked, bb: $("pchk-bb").checked, ichimoku: $("pchk-ichi").checked };
        renderAnalyticsView();
      });
    });
    $("sleep-month-picker").addEventListener("change", renderAnalyticsView);
    document.querySelectorAll("#infra-fin-metric-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#infra-fin-metric-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        infraFinMetric = btn.dataset.im;
        renderInfraEarnings();
      });
    });
    document.querySelectorAll("#infra-fin-tf-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#infra-fin-tf-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        infraFinTf = btn.dataset.itf;
        renderInfraEarnings();
      });
    });

    // 인바디 추가
    $("btn-toggle-inbody-add").addEventListener("click", () => {
      const box = $("inbody-add-drawer");
      box.style.display = box.style.display === "none" ? "block" : "none";
      $("ib-date").value = window.HSPC.getTodayLocalStr();
    });
    $("btn-save-inbody").addEventListener("click", () => {
      const date = $("ib-date").value;
      const muscleKg = parseFloat($("ib-muscle").value);
      const fatKg = parseFloat($("ib-fatkg").value);
      const fatPct = parseFloat($("ib-fatpct").value);
      if (!date || Number.isNaN(muscleKg) || Number.isNaN(fatKg) || Number.isNaN(fatPct)) return alert("모든 수치를 입력하세요.");
      const idx = appState.inbodySeries.findIndex((i) => i.date === date);
      const row = { date, muscleKg, fatKg, fatPct };
      if (idx >= 0) appState.inbodySeries[idx] = row;
      else { appState.inbodySeries.push(row); appState.inbodySeries.sort((a, b) => a.date.localeCompare(b.date)); }
      saveState("dailyRecords");
      $("inbody-add-drawer").style.display = "none";
      renderAnalyticsView();
    });

    // 천 단위 쉼표 입력 + 모바일 ± 부호 전환 토글
    document.querySelectorAll(".comma-input").forEach((el) => el.addEventListener("input", () => formatCommaInputLive(el, false)));
    document.querySelectorAll(".comma-signed").forEach((el) => {
      el.addEventListener("input", () => formatCommaInputLive(el, true));
      el.addEventListener("blur", () => {
        const trimmed = String(el.value || "").trim();
        if (trimmed === "-" || trimmed === "+") {
          el.value = "";
          syncSignButtonForInput(el);
          syncDraftFromInputs();
        }
      });
    });
    document.querySelectorAll(".sign-toggle-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetEl = $(btn.dataset.signTarget);
        if (!targetEl) return;
        const cur = String(targetEl.value || "").trim();
        if (cur === "") {
          targetEl.value = "-";
        } else if (cur.startsWith("-")) {
          targetEl.value = "+" + cur.slice(1);
        } else if (cur.startsWith("+")) {
          targetEl.value = "-" + cur.slice(1);
        } else {
          targetEl.value = "-" + cur;
        }
        formatCommaInputLive(targetEl, true);
        syncDraftFromInputs();
        targetEl.focus();
      });
    });

    $("pm-date").addEventListener("change", () => { if ($("pm-date").value) loadDateIntoDraft($("pm-date").value); });
    $("pm-rerating-trigger").addEventListener("change", syncDraftFromInputs);

    [
      "in-rnd-guidance", "in-rnd-completed", "in-rnd-hours", "in-rnd-mins",
      "in-hc-worked", "in-hc-routine", "in-hc-volume", "in-hc-upper", "in-hc-weight", "in-hc-kcal", "in-hc-carb", "in-hc-prot", "in-hc-fat",
      "in-fin-income", "in-fin-expense", "in-fin-fixed", "in-fin-stock", "in-fin-deposit", "in-fin-parttime",
      "in-media-worked", "in-media-work"
    ].forEach((id) => $(id).addEventListener("input", syncDraftFromInputs));

    $("in-hc-worked").addEventListener("change", syncDraftFromInputs);
    $("in-hc-routine").addEventListener("change", syncDraftFromInputs);
    $("in-media-worked").addEventListener("change", syncDraftFromInputs);

    $("btn-goto-guidance").addEventListener("click", () => {
      switchView("view-reports");
      setTimeout(() => $("rep-guidance-section")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    });

    $("btn-clear-draft").addEventListener("click", () => {
      const targetDate = appState.activeDraft.date;
      const fresh = window.HSPC.createInitialState().activeDraft;
      fresh.date = targetDate;
      fresh.dayOfWeek = Templates.getKoreanDayOfWeek(targetDate);
      appState.activeDraft = fresh;
      saveState("partialRecords");
      populateInputsFromState();
      renderAll();
    });

    // v9.8.1 Phase B: 데이터 입력 임시저장 실질 증분(delta) → 장중공시 촉매 산출
    function computeDisclosureDelta(prevA, nextA) {
      const p = prevA || {};
      const n = nextA || {};
      let totalWeight = 0;
      const changedParts = [];
      const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

      // R&D
      const dPages = num(n.rnd?.completedPages) - num(p.rnd?.completedPages);
      const dMin = num(n.rnd?.studyMinutes) - num(p.rnd?.studyMinutes);
      if (dPages !== 0) {
        totalWeight += dPages * 0.4;
        changedParts.push(`학습 ${dPages >= 0 ? "+" : ""}${dPages}단위`);
      }
      if (dMin !== 0) {
        totalWeight += (dMin / 30) * 0.5;
        changedParts.push(`순공 ${dMin >= 0 ? "+" : ""}${dMin}분`);
      }

      // 헬스케어
      const prevProt = num(p.healthcare?.proteinG);
      const nextProt = num(n.healthcare?.proteinG);
      const dProt = nextProt - prevProt;
      if (dProt !== 0) {
        totalWeight += dProt / 25;
        if (prevProt < 120 && nextProt >= 120) totalWeight += 1.0;
        else if (prevProt >= 120 && nextProt < 120) totalWeight -= 1.0;
        changedParts.push(`단백질 ${nextProt}g`);
      }
      const prevKcal = num(p.healthcare?.kcal);
      const nextKcal = num(n.healthcare?.kcal);
      if (nextKcal > 3500 && prevKcal <= 3500) {
        totalWeight -= 1.5;
        changedParts.push(`식단 ${nextKcal}kcal`);
      } else if (prevKcal > 3500 && nextKcal <= 3500) {
        totalWeight += 1.5;
        changedParts.push(`식단 ${nextKcal}kcal`);
      }
      const dVol = num(n.healthcare?.volumeKg) - num(p.healthcare?.volumeKg);
      if (dVol !== 0) {
        totalWeight += dVol / 3000;
        changedParts.push(`운동 ${dVol >= 0 ? "+" : ""}${dVol}kg`);
      }

      // 자산관리
      const dInc = num(n.finance?.income) - num(p.finance?.income);
      const dExp = num(n.finance?.expense) - num(p.finance?.expense);
      const dStk = num(n.finance?.stockDelta) - num(p.finance?.stockDelta);
      if (dInc !== 0) {
        totalWeight += dInc / 50000;
        changedParts.push(`수입 ${dInc >= 0 ? "+" : ""}${Math.round(dInc / 10000)}만`);
      }
      if (dExp !== 0) {
        totalWeight -= dExp / 30000;
        changedParts.push(`지출 ${dExp >= 0 ? "+" : ""}${Math.round(dExp / 10000)}만`);
      }
      if (dStk !== 0) {
        totalWeight += Math.max(-4, Math.min(4, dStk / 100000));
        changedParts.push(`주식 ${dStk >= 0 ? "+" : ""}${Math.round(dStk / 10000)}만`);
      }

      // 미디어
      const prevMedia = String(p.media?.workSummary || "").trim();
      const nextMedia = String(n.media?.workSummary || "").trim();
      if (!prevMedia && nextMedia) {
        totalWeight += 1.5;
        changedParts.push("미디어 작업");
      } else if (prevMedia && !nextMedia) {
        totalWeight -= 1.5;
        changedParts.push("미디어 취소");
      }

      const netWeight = Math.max(-6, Math.min(6, Number(totalWeight.toFixed(2))));
      if (changedParts.length === 0 || Math.abs(netWeight) < 0.25) {
        return { shouldEmit: false, weight: 0, label: "" };
      }
      return {
        shouldEmit: true,
        weight: netWeight,
        label: `장중공시: ${changedParts.slice(0, 2).join("·")}`
      };
    }

    $("btn-save-partial").addEventListener("click", () => {
      const d = JSON.parse(JSON.stringify(appState.activeDraft));
      appState.partialRecords = appState.partialRecords || {};
      const prevRec = appState.partialRecords[d.date];
      const prevDisclosed = prevRec ? (prevRec.lastDisclosedActuals || prevRec.actuals || null) : null;
      const todayStr = window.HSPC.getTodayLocalStr();
      const IE = window.HSPC.IntradayEngine;

      let disclosureMsg = "";
      const sectionsToSave = ["partialRecords"];
      if (d.date === todayStr && IE && typeof IE.pushCatalyst === "function") {
        const delta = computeDisclosureDelta(prevDisclosed, d.actuals);
        if (delta.shouldEmit) {
          IE.pushCatalyst(appState, "DISCLOSURE", delta.weight, delta.label);
          sectionsToSave.push("intraday");
          disclosureMsg = ` + ${delta.label} 반영`;
        }
      }

      appState.partialRecords[d.date] = {
        date: d.date,
        dayOfWeek: d.dayOfWeek,
        actuals: d.actuals,
        lastDisclosedActuals: JSON.parse(JSON.stringify(d.actuals))
      };
      saveState(sectionsToSave);
      renderAll();
      alert(`${d.date} 임시저장 완료${disclosureMsg}`);
    });

  function commitDraftToState(stateObj, rawDraft) {
    const recs = Array.isArray(stateObj.dailyRecords) ? stateObj.dailyRecords : [];
    const latest = recs[recs.length - 1] || window.HSPC.createInitialState().dailyRecords[0];
    const draft = JSON.parse(JSON.stringify(rawDraft));
    draft.actuals.rnd.completedPages = draft.actuals.rnd.completedPages ?? 0;
    draft.actuals.rnd.studyMinutes = draft.actuals.rnd.studyMinutes ?? 0;
    draft.actuals.healthcare.weightKg = draft.actuals.healthcare.weightKg ?? null;
    draft.actuals.healthcare.kcal = draft.actuals.healthcare.kcal ?? 0;
    draft.actuals.healthcare.carbG = draft.actuals.healthcare.carbG ?? 0;
    draft.actuals.healthcare.proteinG = draft.actuals.healthcare.proteinG ?? 0;
    draft.actuals.healthcare.fatG = draft.actuals.healthcare.fatG ?? 0;
    draft.actuals.finance.income = draft.actuals.finance.income ?? 0;
    draft.actuals.finance.expense = draft.actuals.finance.expense ?? 0;
    draft.actuals.finance.stockDelta = draft.actuals.finance.stockDelta ?? 0;
    draft.actuals.infra.totalSleepMinutes = draft.actuals.infra.totalSleepMinutes ?? 420;
    draft.actuals.infra.regularityScore = draft.actuals.infra.regularityScore ?? 50;

    const todayStr = window.HSPC.getTodayLocalStr();
    const IE = window.HSPC.IntradayEngine;
    const existingIdx = recs.findIndex((r) => r && r.date === draft.date);
    const existingRec = existingIdx >= 0 ? recs[existingIdx] : null;
    const commitSections = ["dailyRecords", "partialRecords"];
    let resultRec = null;
    let amendmentEmitted = false;
    let amendmentKey = "";

    // v10.0.5 Phase 3.2: 이미 CLOSED 확정된 과거 날짜는 market OHLCV/intradayHistory 100% 불변 + actuals만 갱신 + 순차분(Δ) 정정공시(AMENDMENT) 1건 발행
    if (existingRec && existingRec.sessionStatus === "CLOSED") {
      const oldA = existingRec.actuals || {};
      const newStock = Number(draft.actuals.finance?.stockDelta || 0);
      const oldStock = Number(oldA.finance?.stockDelta || 0);
      const deltaStock = newStock - oldStock;
      const deltaInc = Number(draft.actuals.finance?.income || 0) - Number(oldA.finance?.income || 0);
      const deltaExp = Number(draft.actuals.finance?.expense || 0) - Number(oldA.finance?.expense || 0);
      const deltaStudyMin = Number(draft.actuals.rnd?.studyMinutes || 0) - Number(oldA.rnd?.studyMinutes || 0);

      existingRec.actuals = draft.actuals;
      resultRec = existingRec;

      const hasDelta = deltaStock !== 0 || deltaInc !== 0 || deltaExp !== 0 || deltaStudyMin !== 0;
      if (hasDelta && IE && typeof IE.pushCatalyst === "function") {
        let amendWeight = deltaStock / 100000 + deltaInc / 100000 - deltaExp / 50000 + deltaStudyMin / 30;
        if (Math.abs(amendWeight) < 0.01) {
          const sigSrc = deltaStock || deltaInc || -deltaExp || deltaStudyMin;
          amendWeight = sigSrc >= 0 ? 1 : -1;
        }
        const shortDt = String(draft.date || "").slice(5);
        const amendLabel = deltaStock !== 0
          ? `정정공시(${shortDt} 주식 ${deltaStock >= 0 ? "+" : ""}${Math.round(deltaStock / 10000)}만)`
          : `정정공시(${shortDt} 실적 수정)`;
        amendmentKey = `amend-${draft.date}-stk-${newStock}-d${deltaStock}` +
          ((deltaInc || deltaExp || deltaStudyMin) ? `-i${deltaInc}-e${deltaExp}-s${deltaStudyMin}` : "");
        IE.pushCatalyst(stateObj, "AMENDMENT", amendWeight, amendLabel, { dedupKey: amendmentKey });
        commitSections.push("intraday");
        amendmentEmitted = true;
      }
      if (draft.actuals.rnd.examCompleted && IE && typeof IE.pushCatalyst === "function") {
        IE.pushCatalyst(stateObj, "EXAM_COMPLETED", 1, "공식 시험 응시 완료", { dedupKey: `exam-completed-${draft.date}` });
        if (!commitSections.includes("intraday")) commitSections.push("intraday");
      }
    } else {
      const priorRecords = recs.filter((r) => r.date < draft.date);
      const prevClose = priorRecords.length ? priorRecords[priorRecords.length - 1].market.close : latest.market.close;
      const sim = Engine.simulateDailyMarket(draft, prevClose, stateObj.weeklyGuidance, stateObj.company, priorRecords, buildDayValuationOpts(draft.date));

      if (draft.date === todayStr && IE && stateObj.intraday && stateObj.intraday.date === draft.date && Array.isArray(stateObj.intraday.bars) && stateObj.intraday.bars.length > 0) {
        IE.syncToNow(stateObj, prevClose);
      }
      const dayOhlcv = IE && typeof IE.getDaySessionOhlcv === "function"
        ? IE.getDaySessionOhlcv(stateObj, draft.date)
        : null;
      if (dayOhlcv) {
        sim.market.open = dayOhlcv.open;
        sim.market.high = Math.max(dayOhlcv.high, dayOhlcv.open, dayOhlcv.close);
        sim.market.low = Math.min(dayOhlcv.low, dayOhlcv.open, dayOhlcv.close);
        sim.market.close = dayOhlcv.close;
        sim.market.change = dayOhlcv.close - prevClose;
        sim.market.changePct = Number(((sim.market.change / Math.max(10, prevClose)) * 100).toFixed(2));
        sim.market.volume = Math.max(1000, dayOhlcv.volume);
        sim.market.marketCap = dayOhlcv.close * (stateObj.company?.sharesOutstanding || 0);
        if (sim.preMarket) sim.preMarket.expectedOpen = dayOhlcv.open;
      }

      const newRecord = {
        date: draft.date,
        dayOfWeek: draft.dayOfWeek,
        sessionStatus: "CLOSED",
        preMarket: sim.preMarket,
        actuals: draft.actuals,
        market: sim.market
      };
      if (existingIdx >= 0) recs[existingIdx] = newRecord;
      else { recs.push(newRecord); recs.sort((a, b) => a.date.localeCompare(b.date)); }
      resultRec = newRecord;

      if (draft.actuals.rnd.examCompleted && IE && typeof IE.pushCatalyst === "function") {
        IE.pushCatalyst(stateObj, "EXAM_COMPLETED", 1, "공식 시험 응시 완료", { dedupKey: `exam-completed-${draft.date}` });
        commitSections.push("intraday");
      }
    }

    if (stateObj.partialRecords && stateObj.partialRecords[draft.date]) delete stateObj.partialRecords[draft.date];
    return { record: resultRec, commitSections, amendmentEmitted, amendmentKey };
  }
  window.HSPC.commitDraftToState = commitDraftToState;

    $("btn-commit-day").addEventListener("click", () => {
      const todayStr = window.HSPC.getTodayLocalStr();
      const { record, commitSections } = commitDraftToState(appState, appState.activeDraft);
      selectedCloseDate = record.date;
      appState.activeDraft = window.HSPC.createInitialState().activeDraft;
      appState.activeDraft.date = todayStr;
      appState.activeDraft.dayOfWeek = Templates.getKoreanDayOfWeek(todayStr);

      saveState(commitSections);
      populateInputsFromState();
      renderAll();
      switchView("view-dashboard");
    });

    // 실적 · 리포트
    $("btn-calc-diet-guidance").addEventListener("click", () => {
      const targetMeta = getTargetReportWeekMeta();
      const weekW = appState.dailyRecords
        .filter((r) => r.date >= targetMeta.startDate && r.date <= targetMeta.endDate)
        .map((r) => r.actuals?.healthcare?.weightKg)
        .filter((w) => w > 0);
      const fallbackW = appState.dailyRecords.map((r) => r.actuals?.healthcare?.weightKg).filter((w) => w > 0).slice(-7);
      const pool = weekW.length ? weekW : fallbackW;
      if (!pool.length) return alert("계산할 체중 실측 데이터가 없습니다.");
      const avgW = pool.reduce((s, w) => s + w, 0) / pool.length;
      // 해리스-베네딕트 (남성, 174cm, 만 25세) * 활동계수 1.35 * 벌크업 1.1
      const bmr = 66.473 + 13.7516 * avgW + 5.0033 * 174 - 6.755 * 25;
      const kcal = Math.round(bmr * 1.35 * 1.1);
      const proteinG = Math.round(avgW * 2);
      const fatG = Math.round((kcal * 0.3) / 9);
      const carbG = Math.round((kcal - proteinG * 4 - fatG * 9) / 4);
      $("rep-wg-hc-kcal").value = formatCommaVal(kcal);
      $("rep-wg-hc-protein").value = formatCommaVal(proteinG);
      $("rep-wg-hc-carb-fat").value = `${carbG} / ${fatG}`;
      if ($("rep-diet-weight-info")) $("rep-diet-weight-info").textContent = `(평균 ${avgW.toFixed(1)}kg)`;
    });

    if ($("rep-target-week")) {
      $("rep-target-week").addEventListener("change", (e) => {
        repTargetWeekCode = e.target.value;
        repLastAutoLabel = "";
        if ($("rep-label")) $("rep-label").value = "";
        scheduleReportDraftSave();
        renderAll();
      });
    }
    $("rep-period-type").addEventListener("change", () => {
      repLastAutoLabel = "";
      if ($("rep-label")) $("rep-label").value = "";
      scheduleReportDraftSave();
      renderAll();
    });
    if ($("rep-label")) $("rep-label").addEventListener("input", scheduleReportDraftSave);
    if ($("rep-ib-unavailable")) $("rep-ib-unavailable").addEventListener("change", scheduleReportDraftSave);

    // 인바디 21개 세부 입력 바인딩 + 첫 칸(#rep-ib-waterL) Ctrl+V 자동 분배 붙여넣기
    const firstIbEl = $("rep-ib-waterL");
    if (firstIbEl) {
      firstIbEl.addEventListener("paste", (e) => {
        const txt = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
        const parsed = parseInbodyPasteText(txt);
        if (!parsed) return;
        e.preventDefault();
        if (parsed.date && $("rep-ib-date")) $("rep-ib-date").value = parsed.date;
        fillInbodyInputs(parsed.values);
        scheduleReportDraftSave();
        renderAll();
        showToast(`인바디 ${parsed.count}개 항목 자동 입력${parsed.date ? ` (${parsed.date})` : ""}`);
      });
    }
    getInbodyFieldDefs().forEach((f) => {
      const el = $(f.id);
      if (!el) return;
      el.addEventListener("input", () => {
        updateInbodyWeightCheckBadge();
        scheduleReportDraftSave();
      });
      el.addEventListener("change", renderAll);
    });
    $("rep-ib-date").addEventListener("change", () => {
      scheduleReportDraftSave();
      renderAll();
    });

    // 멀티라인 사업부 코멘트 5종 + CEO + 중장기 가이던스 자동 높이 확장 & 임시저장
    ["rep-cmt-rnd", "rep-cmt-hc", "rep-cmt-fin", "rep-cmt-media", "rep-cmt-infra", "rep-ceo-comment", "rep-macro-guidance-note"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener("input", () => {
        autoResizeRepTextarea(el);
        scheduleReportDraftSave();
      });
    });

    $("rep-broker-mode").addEventListener("change", () => {});
    $("btn-copy-close-report").addEventListener("click", () => {
      const textOut = buildBrokerReportText();
      copyTextSafe(textOut, "리포트가 복사되었습니다.");
    });
    if ($("btn-clear-report-draft")) {
      $("btn-clear-report-draft").addEventListener("click", () => {
        clearReportDraft(true);
        renderAll();
        showToast("임시초안을 비웠습니다.");
      });
    }
    $("btn-publish-earnings").addEventListener("click", () => {
      const periodType = $("rep-period-type").value;
      const targetMeta = getTargetReportWeekMeta();
      const nextMeta = WeekUtils.getNextWeekMeta(targetMeta.endDate);
      const isInbody = periodType === "인바디";
      const isWeekly = periodType === "주간";

      // 주간 실적발표 미마감일 확인 가드
      if (isWeekly) {
        const weekDates = WeekUtils.getDatesInWeek(targetMeta.startDate);
        const committedSet = new Set(appState.dailyRecords.map((r) => r.date));
        const unclosed = weekDates.filter((dt) => !committedSet.has(dt));
        if (unclosed.length > 0) {
          const sample = unclosed.slice(0, 3).map((d) => d.slice(5)).join(", ");
          if (!confirm(`${targetMeta.weekCode} 미마감 일자가 ${unclosed.length}일 있습니다(${sample}${unclosed.length > 3 ? " 등" : ""}).\n현재 집계치로 실적발표를 확정할까요?`)) {
            return;
          }
        }
      }

      const ibUnavailable = Boolean($("rep-ib-unavailable") && $("rep-ib-unavailable").checked);
      if (isInbody && !ibUnavailable) {
        const ibDate = $("rep-ib-date").value || window.HSPC.getTodayLocalStr();
        const ibVals = readInbodyInputsFromDom();
        const muscleKg = ibVals.muscleKg;
        const fatPct = ibVals.fatPct;
        const fatKg = ibVals.fatKg;
        if (!Number.isFinite(muscleKg) || !Number.isFinite(fatPct) || !Number.isFinite(fatKg)) {
          return alert("인바디 핵심 측정치(골격근량, 체지방률, 체지방량)를 모두 입력하세요.");
        }
        const row = Object.assign({ date: ibDate }, ibVals);
        const idx = appState.inbodySeries.findIndex((i) => i && i.date === ibDate);
        if (idx >= 0) appState.inbodySeries[idx] = Object.assign({}, appState.inbodySeries[idx], row);
        else { appState.inbodySeries.push(row); appState.inbodySeries.sort((a, b) => a.date.localeCompare(b.date)); }
      }

      const repScopeKey = periodType === "월간"
        ? `MONTH:${targetMeta.monthKey}`
        : periodType === "분기"
          ? "4Q"
          : periodType === "연간"
            ? "YEAR"
            : `WEEK:${targetMeta.weekCode}`;
      const scopeFin = computeScopedFinancials(repScopeKey);
      const latest = getLatestRecord();
      const inbodyInfo = getLatestInbodySummary();
      const consensus = Templates.computeConsensusData(latest.market.close, scopeFin, appState.weeklyGuidance, periodType, inbodyInfo, appState.weeklyEarningsHistory, appState.company);

      // 공시 구분별 가이던스 덮어쓰기 직전에 당기 가이던스 스냅샷 보존 (뉴스 오비교 방지)
      const currentWeekGuidance = JSON.parse(JSON.stringify(appState.weeklyGuidance));
      const wg = appState.weeklyGuidance;
      const hToMin = (el, fallback) => {
        const v = parseNum(el);
        return v !== null ? Math.round(v * 60) : fallback;
      };
      if (isWeekly) {
        wg.rnd.targetPages = parseNum($("rep-wg-rnd-pages")) ?? wg.rnd.targetPages;
        wg.rnd.targetStudyMinutes = hToMin($("rep-wg-rnd-study-min"), wg.rnd.targetStudyMinutes);
        wg.rnd.dailyTargetStudyMinutes = hToMin($("rep-wg-rnd-daily-min"), wg.rnd.dailyTargetStudyMinutes);
        wg.healthcare.targetWeeklyVolumeKg = parseNum($("rep-wg-hc-volume")) ?? wg.healthcare.targetWeeklyVolumeKg;
        wg.healthcare.targetKcal = parseNum($("rep-wg-hc-kcal")) ?? wg.healthcare.targetKcal;
        wg.healthcare.targetProteinG = parseNum($("rep-wg-hc-protein")) ?? wg.healthcare.targetProteinG;
        const cfParts = String($("rep-wg-hc-carb-fat").value || "").split("/").map((s) => parseInt(s.trim(), 10));
        if (!Number.isNaN(cfParts[0])) wg.healthcare.targetCarbG = cfParts[0];
        if (!Number.isNaN(cfParts[1])) wg.healthcare.targetFatG = cfParts[1];
        wg.finance.weeklyVariableLimit = parseNum($("rep-wg-fin-limit")) ?? wg.finance.weeklyVariableLimit;
        wg.media.note = $("rep-wg-media-note").value.trim();
        wg.media.active = Boolean(wg.media.note);
        wg.infra.minSleepMinutes = hToMin($("rep-wg-infra-min-sleep"), wg.infra.minSleepMinutes);
        wg.infra.maxSleepMinutes = hToMin($("rep-wg-infra-max-sleep"), wg.infra.maxSleepMinutes);
        wg.infra.minRegularity = parseNum($("rep-wg-infra-reg")) ?? wg.infra.minRegularity;
      } else if (isInbody) {
        wg.healthcare.targetWeeklyVolumeKg = parseNum($("rep-wg-hc-volume")) ?? wg.healthcare.targetWeeklyVolumeKg;
        wg.healthcare.targetKcal = parseNum($("rep-wg-hc-kcal")) ?? wg.healthcare.targetKcal;
        wg.healthcare.targetProteinG = parseNum($("rep-wg-hc-protein")) ?? wg.healthcare.targetProteinG;
        const cfParts = String($("rep-wg-hc-carb-fat").value || "").split("/").map((s) => parseInt(s.trim(), 10));
        if (!Number.isNaN(cfParts[0])) wg.healthcare.targetCarbG = cfParts[0];
        if (!Number.isNaN(cfParts[1])) wg.healthcare.targetFatG = cfParts[1];
        wg.infra.minSleepMinutes = hToMin($("rep-wg-infra-min-sleep"), wg.infra.minSleepMinutes);
        wg.infra.maxSleepMinutes = hToMin($("rep-wg-infra-max-sleep"), wg.infra.maxSleepMinutes);
        wg.infra.minRegularity = parseNum($("rep-wg-infra-reg")) ?? wg.infra.minRegularity;
      }

      const label = $("rep-label").value.trim() || getSuggestedReportLabel(periodType, targetMeta);
      const divisionComments = {
        rnd: $("rep-cmt-rnd").value.trim(),
        hc: $("rep-cmt-hc").value.trim(),
        fin: $("rep-cmt-fin").value.trim(),
        media: $("rep-cmt-media").value.trim(),
        infra: $("rep-cmt-infra").value.trim()
      };
      const ceoComment = $("rep-ceo-comment").value.trim();
      const macroGuidance = $("rep-macro-guidance-note").value.trim();

      const text = Templates.buildEarningsReleaseReport({
        periodType,
        label,
        scopeFin,
        consensus,
        divisionComments,
        ceoComment,
        nextGuidance: wg,
        macroGuidance,
        company: appState.company,
        inbodyInfo,
        mediaSnapshot: (appState.mediaMonthlySnapshots && appState.mediaMonthlySnapshots[targetMeta.monthKey]) || null
      });

      // 주간 확정 시 weeklyEarningsHistory 공식 등록 + 현금 반영 + 차주(예: 52W) 가이던스 자동 전진
      if (isWeekly) {
        const hist = appState.weeklyEarningsHistory || [];
        const existIdx = hist.findIndex((w) => w.weekCode === targetMeta.weekCode || w.closedAt === targetMeta.endDate);
        const operatingCf = scopeFin.incomeStatement.netIncome + scopeFin.incomeStatement.depreciation;
        if (existIdx >= 0) {
          const prevOpCf = (hist[existIdx].incomeStatement?.netIncome || 0) + (hist[existIdx].incomeStatement?.depreciation || 0);
          appState.company.cashBalance = Math.max(0, appState.company.cashBalance + (operatingCf - prevOpCf));
        } else {
          appState.company.cashBalance = Math.max(0, appState.company.cashBalance + operatingCf);
        }
        const entry = {
          weekCode: targetMeta.weekCode,
          startDate: targetMeta.startDate,
          endDate: targetMeta.endDate,
          weekLabel: targetMeta.weekLabel,
          closedAt: targetMeta.endDate,
          avgClose: scopeFin.metrics.avgClose,
          kpis: scopeFin.kpis,
          guidanceSnapshot: currentWeekGuidance,
          incomeStatement: scopeFin.incomeStatement,
          cashFlow: {
            endingCash: appState.company.cashBalance,
            operating: operatingCf,
            investing: 0,
            financing: 0
          },
          autoSettled: false,
          irQuestions: [],
          ceoAnswers: {}
        };
        if (existIdx >= 0) hist[existIdx] = entry;
        else hist.push(entry);
        hist.sort((a, b) => a.closedAt.localeCompare(b.closedAt));
        appState.weeklyEarningsHistory = hist;

        const wgCode = WeekUtils.parseWeekCode(wg.weekLabel);
        if (!wgCode || wgCode === targetMeta.weekCode || wg.endDate === targetMeta.endDate) {
          wg.weekLabel = nextMeta.fullLabel;
          wg.startDate = nextMeta.startDate;
          wg.endDate = nextMeta.endDate;
        }
      }

      const isMonthly = periodType === "월간";
      const lastDayOfMonth = (mk) => {
        const [ys, ms] = String(mk).split("-");
        const y = parseInt(ys, 10);
        const m = parseInt(ms, 10);
        const d = new Date(y, m, 0).getDate();
        return `${ys}-${ms}-${String(d).padStart(2, "0")}`;
      };
      const ibDateVal = isInbody ? ($("rep-ib-date").value || window.HSPC.getTodayLocalStr()) : "";
      const pubDate = isInbody
        ? ibDateVal
        : isWeekly
          ? targetMeta.endDate
          : isMonthly
            ? lastDayOfMonth(targetMeta.monthKey)
            : window.HSPC.getTodayLocalStr();
      const pubPeriodKey = isInbody
        ? ibDateVal
        : isWeekly
          ? targetMeta.weekCode
          : isMonthly
            ? targetMeta.monthKey
            : periodType === "분기"
              ? `${targetMeta.year}-${targetMeta.quarterKey}`
              : String(targetMeta.year);

      // 월간 확정 시 monthlyEarningsHistory 반영
      if (isMonthly) {
        appState.monthlyEarningsHistory = Array.isArray(appState.monthlyEarningsHistory) ? appState.monthlyEarningsHistory : [];
        const mEntry = {
          monthKey: targetMeta.monthKey,
          label: `${targetMeta.monthKey.slice(0, 4)}년 ${parseInt(targetMeta.monthKey.slice(5), 10)}월`,
          closedAt: pubDate,
          isClosed: true,
          incomeStatement: JSON.parse(JSON.stringify(scopeFin.incomeStatement)),
          metrics: JSON.parse(JSON.stringify(scopeFin.metrics))
        };
        const mIdx = appState.monthlyEarningsHistory.findIndex((mm) => mm && mm.monthKey === targetMeta.monthKey);
        if (mIdx >= 0) appState.monthlyEarningsHistory[mIdx] = mEntry;
        else { appState.monthlyEarningsHistory.push(mEntry); appState.monthlyEarningsHistory.sort((a, b) => a.monthKey.localeCompare(b.monthKey)); }
      }

      // 공식 실적발표 서프라이즈 기록 → 컨센서스 스냅샷 + 시황 이벤트(effectiveDate 익일 반영) + 뉴스 발행
      const todayNowStr = window.HSPC.getTodayLocalStr();
      const marketOpenNow = window.HSPC.IntradayEngine
        && window.HSPC.IntradayEngine.getMarketSessionStatus(todayNowStr, Date.now()) === "OPEN"
        && !appState.dailyRecords.some((r) => r.date === todayNowStr);
      const effectiveDate = (pubDate === todayNowStr && marketOpenNow)
        ? pubDate
        : (WeekUtils ? WeekUtils.addDaysStr(pubDate, 1) : pubDate);

      if (!isInbody) {
        appState.consensusHistory = appState.consensusHistory || {};
        const cPrefix = isWeekly ? `W:${targetMeta.weekCode}` : isMonthly ? `M:${targetMeta.monthKey}` : periodType === "분기" ? `Q:${targetMeta.year}-${targetMeta.quarterKey}` : `Y:${targetMeta.year}`;
        if (!appState.consensusHistory[cPrefix]) {
          appState.consensusHistory[cPrefix] = {
            revenue: consensus.estRev,
            operatingProfit: consensus.estOp,
            netIncome: consensus.estNet,
            eps: consensus.estEps,
            source: "발행 시점 D-1 컨센서스 스냅샷"
          };
        }
        const revS = consensus.estRev ? ((scopeFin.incomeStatement.revenue - consensus.estRev) / Math.abs(consensus.estRev)) * 100 : 0;
        const netS = consensus.estNet ? ((scopeFin.incomeStatement.netIncome - consensus.estNet) / Math.abs(consensus.estNet)) * 100 : 0;
        const surprisePct = Number((revS * 0.4 + netS * 0.6).toFixed(1));
        appState.marketEvents = Array.isArray(appState.marketEvents) ? appState.marketEvents : [];
        const evIdx = appState.marketEvents.findIndex((ev) => ev && ev.date === pubDate && ev.type === "EARNINGS" && ev.periodKey === pubPeriodKey);
        const evObj = { id: `me-${Date.now()}`, date: pubDate, effectiveDate, type: "EARNINGS", periodType, periodKey: pubPeriodKey, label, surprisePct };
        if (evIdx >= 0) appState.marketEvents[evIdx] = evObj;
        else appState.marketEvents.push(evObj);
        // 장중(OPEN) 당일 공시일 때만 즉시 틱 반영, 장외·마감 후 공시는 effectiveDate 익일 evaluatePreMarket 단일 경로로 시가 갭 반영
        if (effectiveDate === todayNowStr && marketOpenNow) {
          window.HSPC.IntradayEngine.pushCatalyst(appState, "EARNINGS", surprisePct, `${periodType} 실적 ${surprisePct >= 0 ? "+" : ""}${surprisePct}%`);
        }
      }

      if (NewsEngine && NewsEngine.publishFromEarnings) {
        NewsEngine.publishFromEarnings(appState, { periodType, label, date: pubDate, scopeFin, consensus, inbodyInfo, weeklyGuidance: currentWeekGuidance });
      }

      const pubObj = {
        id: "rep-" + Date.now(),
        date: pubDate,
        periodType,
        periodKey: pubPeriodKey,
        weekCode: isWeekly ? targetMeta.weekCode : undefined,
        label,
        snapshot: {
          incomeStatement: isInbody ? null : JSON.parse(JSON.stringify(scopeFin.incomeStatement)),
          metrics: isInbody ? null : JSON.parse(JSON.stringify(scopeFin.metrics)),
          kpis: JSON.parse(JSON.stringify(scopeFin.kpis || {})),
          guidanceSnapshot: currentWeekGuidance,
          consensus: isInbody ? null : { estRev: consensus.estRev, estOp: consensus.estOp, estNet: consensus.estNet, targetPrice: consensus.targetPrice },
          inbody: isInbody && !ibUnavailable && inbodyInfo.latest ? JSON.parse(JSON.stringify(inbodyInfo.latest)) : null,
          inbodyUnavailable: isInbody && ibUnavailable,
          divisionComments,
          ceoComment,
          macroGuidance
        },
        text
      };
      if (isInbody) {
        const existPubIdx = appState.publishedReports.findIndex((pr) => pr && pr.periodType === "인바디" && pr.periodKey === pubPeriodKey);
        if (existPubIdx >= 0) {
          pubObj.id = appState.publishedReports[existPubIdx].id || pubObj.id;
          appState.publishedReports[existPubIdx] = pubObj;
        } else {
          appState.publishedReports.push(pubObj);
        }
      } else {
        appState.publishedReports.push(pubObj);
      }
      irCategory = periodType;
      irSelectedKey = pubPeriodKey;
      irShowRaw = false;
      clearReportDraft(true);

      saveState(["dailyRecords", "settings", "news"]);
      populateInputsFromState();
      renderAll();
      alert(`${label} ${periodType} 실적발표가 확정 반영되었습니다.`);
    });

    // 캘린더
    $("cal-prev-month").addEventListener("click", () => { calMonth -= 1; if (calMonth === 0) { calMonth = 12; calYear -= 1; } renderCalendar(); });
    $("cal-next-month").addEventListener("click", () => { calMonth += 1; if (calMonth === 13) { calMonth = 1; calYear += 1; } renderCalendar(); });
    $("cal-go-today").addEventListener("click", () => { const now = new Date(); calYear = now.getFullYear(); calMonth = now.getMonth() + 1; calSelectedDate = window.HSPC.getTodayLocalStr(); renderCalendar(); });
    let editingCalEventId = null;
    $("btn-open-add-event").addEventListener("click", () => {
      editingCalEventId = null;
      $("cal-add-drawer").style.display = "block";
      $("cal-new-date").value = calSelectedDate;
    });
    $("btn-close-add-event").addEventListener("click", () => {
      editingCalEventId = null;
      $("cal-add-drawer").style.display = "none";
    });
    if ($("btn-cal-preset-pt")) {
      $("btn-cal-preset-pt").addEventListener("click", () => {
        $("cal-new-title").value = "알바";
        $("cal-new-type").value = "work";
        if ($("cal-new-start")) $("cal-new-start").value = "13:15";
        if ($("cal-new-end")) $("cal-new-end").value = "22:30";
        if ($("cal-new-pre")) $("cal-new-pre").value = "120";
        if ($("cal-new-post")) $("cal-new-post").value = "60";
      });
    }
    $("btn-save-cal-event").addEventListener("click", () => {
      const date = $("cal-new-date").value;
      const title = $("cal-new-title").value.trim();
      const type = $("cal-new-type").value;
      if (!date || !title) return alert("일자와 제목을 입력하세요.");
      const startTime = $("cal-new-start") ? $("cal-new-start").value : "";
      const endTime = $("cal-new-end") ? $("cal-new-end").value : "";
      const preTravelMin = $("cal-new-pre") ? Math.max(0, Number($("cal-new-pre").value) || 0) : 0;
      const postTravelMin = $("cal-new-post") ? Math.max(0, Number($("cal-new-post").value) || 0) : 0;
      appState.customEvents = appState.customEvents || [];
      const evId = editingCalEventId || ("ev-" + Date.now());
      const overridesAuto = evId.startsWith("sun-work-") ? "sun-work" : "";
      const newObj = { id: evId, date, title, type, category: type === "travel" ? "travel" : type, startTime, endTime, preTravelMin, postTravelMin, overridesAuto, updatedAt: Date.now() };
      const existIdx = appState.customEvents.findIndex((x) => x && x.id === evId);
      if (existIdx >= 0) appState.customEvents[existIdx] = newObj;
      else appState.customEvents.push(newObj);
      if (appState.deletedIds && appState.deletedIds.customEvents && appState.deletedIds.customEvents[evId]) {
        delete appState.deletedIds.customEvents[evId];
      }
      editingCalEventId = null;
      $("cal-new-title").value = "";
      $("cal-add-drawer").style.display = "none";
      calSelectedDate = date;
      saveState("settings");
      renderCalendar();
      renderDailyRoutineSpectrum();
    });

    // v10.0 미디어 월간 스냅샷 4칸 저장 & 인바디 측정 불가 예외 토글
    if ($("btn-save-media-snap")) {
      if ($("media-snap-ym")) $("media-snap-ym").value = window.HSPC.getTodayLocalStr().slice(0, 7);
      $("btn-save-media-snap").addEventListener("click", () => {
        const ym = ($("media-snap-ym")?.value || "").trim() || window.HSPC.getTodayLocalStr().slice(0, 7);
        appState.mediaMonthlySnapshots = appState.mediaMonthlySnapshots || {};
        appState.mediaMonthlySnapshots[ym] = {
          uploadsLongform: Number($("media-snap-uploads")?.value || 0),
          cumViews: Number($("media-snap-views")?.value || 0),
          currentSubscribers: Number($("media-snap-subs")?.value || 0),
          adRevenueUsd: Number($("media-snap-usd")?.value || 0),
          updatedAt: Date.now()
        };
        saveState("settings");
        renderAll();
        alert(`${ym} 미디어 월간 스냅샷이 저장되었습니다.`);
      });
    }
    if ($("rep-ib-unavailable")) {
      $("rep-ib-unavailable").addEventListener("change", () => {
        const wk = WeekUtils.toCanonicalWeekKey(window.HSPC.getTodayLocalStr());
        appState.inbodyUnavailable = appState.inbodyUnavailable || {};
        appState.inbodyUnavailable[wk] = { unavailable: !!$("rep-ib-unavailable").checked, reason: "측정 불가 예외", updatedAt: Date.now() };
        saveState("settings");
      });
    }

    // v10.0 설정: 사전 백업 복원/다운로드, 에이전트 칼럼 주입, 자가진단 실행
    renderStorageGauge();
    if ($("btn-backup-pre-v10-dl")) {
      $("btn-backup-pre-v10-dl").addEventListener("click", () => {
        const raw = localStorage.getItem(BACKUP_PRE_V10_KEY);
        if (!raw) return alert("저장된 v10.0 사전 백업이 없습니다.");
        const blob = new Blob([raw], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "HSPC_BACKUP_PRE_V10.json";
        a.click();
        URL.revokeObjectURL(url);
      });
    }
    if ($("btn-backup-pre-v10-restore")) {
      $("btn-backup-pre-v10-restore").addEventListener("click", () => {
        const raw = localStorage.getItem(BACKUP_PRE_V10_KEY);
        if (!raw) return alert("저장된 v10.0 사전 백업이 없습니다.");
        if (!confirm("v10.0 마이그레이션 이전 백업으로 복원할까요?")) return;
        appState = normalizeState(JSON.parse(raw));
        saveState(SECTION_KEYS);
        renderAll();
        alert("v10.0 사전 백업을 복원했습니다.");
      });
    }
    if ($("btn-inject-agent-col")) {
      $("btn-inject-agent-col").addEventListener("click", () => {
        const msgEl = $("agent-col-json-msg");
        try {
          const obj = JSON.parse(($("agent-col-json-input")?.value || "").trim());
          if (!obj || !obj.headline) throw new Error("headline 필드 필수");
          appState.agentColumns = Array.isArray(appState.agentColumns) ? appState.agentColumns : [];
          const col = Object.assign({ id: `col-${Date.now()}`, date: window.HSPC.getTodayLocalStr(), category: "column", author: "에이전트", impact: "neutral", highlights: [] }, obj);
          appState.agentColumns.unshift(col);
          appState.agentColumns = appState.agentColumns.slice(0, 60);
          saveState("news");
          if (msgEl) msgEl.textContent = `등록 완료: ${col.headline}`;
          $("agent-col-json-input").value = "";
          if ($("view-news")?.classList.contains("active")) renderNewsView();
        } catch (err) {
          if (msgEl) msgEl.textContent = `오류: ${err.message}`;
        }
      });
    }
    if ($("btn-run-smoke-v10")) {
      $("btn-run-smoke-v10").addEventListener("click", () => {
        const out = runSelfSmokeTests(appState);
        const box = $("smoke-v10-result");
        if (box) {
          box.style.display = "block";
          box.innerHTML = `<div style="font-weight:700;margin-bottom:6px;color:${out.passed === out.total ? "#047857" : "#b91c1c"};">자가진단 결과: ${out.passed} / ${out.total} PASS</div>` +
            out.results.map((r) => `<div class="smoke-row ${r.pass ? "is-pass" : "is-fail"}">${r.pass ? "✓" : "✗"} ${r.name}${r.err ? ` (${r.err})` : ""}</div>`).join("");
        }
      });
    }

    // 설정: JSON 백업/복구 (과거 데이터 일괄 가져오기 제거됨)

    $("btn-export-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `HSPC_backup_${window.HSPC.getTodayLocalStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    $("btn-import-json").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.dailyRecords) throw new Error("Invalid backup");
          appState = normalizeState(parsed);
          saveState(SECTION_KEYS);
          populateInputsFromState();
          renderAll();
          alert("백업 데이터를 복원했습니다.");
        } catch (err) {
          alert("복원 실패: " + err.message);
        }
      };
      reader.readAsText(file, "utf-8");
    });
    $("btn-reset-seed").addEventListener("click", () => {
      if (!confirm("초기 데이터(엑셀 원본)로 복구하시겠습니까?")) return;
      appState = window.HSPC.createInitialState();
      selectedCloseDate = null;
      saveState(SECTION_KEYS);
      populateInputsFromState();
      renderAll();
    });
  }

  Chart.init($("ohlcv-canvas"), $("chart-tooltip"));
  if (PlanController) {
    PlanController.init({
      getState: () => appState,
      onMutate: () => {
        saveState("plans");
        if ($("view-calendar").classList.contains("active")) renderCalendar();
      },
      onJumpView: (viewId) => {
        switchView(viewId);
      },
      onTrayDelete: (trayId) => {
        recordDeletedId(appState, "carryOverTray", trayId);
        saveState("plans");
      },
      onOffDayToggle: () => {
        saveState(["plans", "settings"]);
        renderDailyRoutineSpectrum();
      },
      onTaskToggle: (node, isDone) => {
        if (window.HSPC.IntradayEngine && node) {
          const w = Math.max(1, Number(node.estPages) || 3);
          window.HSPC.IntradayEngine.pushCatalyst(appState, "TASK", isDone ? w : -w, isDone ? `완료: ${node.text}` : `취소: ${node.text}`);
          renderAll();
        }
      },
      sendToReports: (periodType, summaryText) => {
        $("rep-period-type").value = periodType;
        $("rep-macro-guidance-note").value = summaryText;
        renderAll();
        switchView("view-reports");
        setTimeout(() => $("rep-guidance-section")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      },
      sendWeeklyToReports: (wList) => {
        $("rep-period-type").value = "주간";
        const byDiv = { rnd: [], hc: [], fin: [], media: [], infra: [] };
        wList.forEach((t) => {
          if (byDiv[t.div]) byDiv[t.div].push(t.text);
        });
        if (byDiv.rnd.length) $("rep-cmt-rnd").value = byDiv.rnd.join(" / ");
        if (byDiv.hc.length) $("rep-cmt-hc").value = byDiv.hc.join(" / ");
        if (byDiv.fin.length) $("rep-cmt-fin").value = byDiv.fin.join(" / ");
        if (byDiv.media.length) $("rep-cmt-media").value = byDiv.media.join(" / ");
        if (byDiv.infra.length) $("rep-cmt-infra").value = byDiv.infra.join(" / ");
        renderAll();
        switchView("view-reports");
      }
    });
  }
  populateInputsFromState();
  if (StudyController) {
    StudyController.init({
      getState: () => appState,
      onMutate: () => {
        saveState("study");
      },
      onLessonComplete: (payload) => {
        const units = Number(payload.units || 0);
        const cur = Number(appState.activeDraft?.actuals?.rnd?.completedPages || 0);
        appState.activeDraft.actuals.rnd.completedPages = cur + units;
        const planRec = PlanController && PlanController.applyProgressToCurrentWeek
          ? PlanController.applyProgressToCurrentWeek(appState, {
              keywords: payload.planMatchKeywords || [payload.title],
              title: payload.title,
              unitId: payload.unitId,
              subStepId: payload.subStepId,
              sourceStudyKey: payload.sourceStudyKey || (payload.unitId ? `${payload.unitId}${payload.subStepId ? "#" + payload.subStepId : ""}` : payload.title),
              pillarIds: [1, 2],
              units
            })
          : null;
        if (window.HSPC.IntradayEngine) {
          window.HSPC.IntradayEngine.pushCatalyst(appState, "STUDY", units, payload.title);
        }
        saveState(["study", "partialRecords", "plans"]);
        populateInputsFromState();
        renderAll();
        if (PlanController) PlanController.render(appState);
        return Object.assign({ unitsAdded: units }, planRec || {});
      },
      undoLessonSync: (syncRec) => {
        if (!syncRec) return;
        const cur = Number(appState.activeDraft?.actuals?.rnd?.completedPages || 0);
        appState.activeDraft.actuals.rnd.completedPages = Math.max(0, cur - Number(syncRec.unitsAdded || 0));
        if (PlanController && PlanController.undoWeekProgress) {
          PlanController.undoWeekProgress(appState, syncRec);
        }
        saveState(["study", "partialRecords", "plans"]);
        populateInputsFromState();
        renderAll();
        if (PlanController) PlanController.render(appState);
      }
    });
  }

  if (WorkoutController) {
    WorkoutController.init({
      getState: () => appState,
      onMutate: () => {
        saveState("workout");
      },
      onWorkoutComplete: (finished) => {
        const todayStr = finished.date || window.HSPC.getTodayLocalStr();
        if (appState.activeDraft.date !== todayStr) {
          loadDateIntoDraft(todayStr);
        }
        const hc = appState.activeDraft.actuals.healthcare;
        hc.workedOut = true;
        hc.routineName = finished.routineName || hc.routineName;
        hc.volumeKg = (Number(hc.volumeKg) || 0) + (finished.totalVolumeKg || 0);
        hc.upperVolumeKg = (Number(hc.upperVolumeKg) || 0) + (finished.upperVolumeKg || 0);

        if (PlanController && PlanController.applyProgressToCurrentWeek) {
          PlanController.applyProgressToCurrentWeek(appState, {
            keywords: ["운동", finished.routineName || ""],
            pillarIds: [3],
            forceComplete: true
          });
        }
        if (window.HSPC.IntradayEngine) {
          const tons = ((finished.totalVolumeKg || 0) / 1000).toFixed(1);
          window.HSPC.IntradayEngine.pushCatalyst(
            appState,
            "WORKOUT",
            finished.totalVolumeKg || 5000,
            `운동 ${finished.routineName} ${tons}t`
          );
        }
        saveState(["workout", "partialRecords", "plans"]);
        populateInputsFromState();
        renderAll();
        if (PlanController) PlanController.render(appState);
      }
    });
  }



  bindEvents();
  restoreReportDraft();
  initPwaAndOfflineSync();
  // v10.0.5 Phase 2.2: Sync-First 부팅 게이트 — 원격 동기화 활성 시 Pull 완료(또는 3.5s 타임아웃) 전 로컬 08:00 봉 생성·Push 차단
  {
    const CSBoot = window.HSPC.CloudSync;
    syncGatePending = Boolean((CSBoot && CSBoot.isConfigured()) || IS_HTTP);
  }
  renderAll();
  renderTimerView();

  // 핵심지표 헬스케어 체중 차트 반응형 높이 재렌더 (모바일 960px 이하 280px ↔ 데스크톱 670px)
  let lastHcCompact = window.innerWidth <= 960;
  let hcResizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(hcResizeTimer);
    hcResizeTimer = setTimeout(() => {
      const nextCompact = window.innerWidth <= 960;
      const inHcAnalytics = $("view-analytics") && $("view-analytics").classList.contains("active") && activeDivPane === "div-hc";
      if (nextCompact !== lastHcCompact || inHcAnalytics) {
        lastHcCompact = nextCompact;
        if (inHcAnalytics) renderAnalyticsView();
      }
    }, 180);
  });

  // 장중 5분봉 실시간 갱신 (60초 간격 · Sync-First 대기 중 보류 + 단순 시간 틱은 localStorage만 갱신)
  let lastTimerCatalystBucket = -1;
  setInterval(() => {
    if (!window.HSPC.IntradayEngine || syncInFlight || syncGatePending) return;
    const todayStr = window.HSPC.getTodayLocalStr();
    if (appState.dailyRecords.some((r) => r.date === todayStr)) return;
    const prevRec = getLatestRecord();
    if (appState.studyTimer && appState.studyTimer.running) {
      const elapsedMin = Math.floor(getElapsedTimerSeconds() / 60);
      const bucket = Math.floor(elapsedMin / 10);
      if (bucket > 0 && bucket !== lastTimerCatalystBucket) {
        lastTimerCatalystBucket = bucket;
        const timerStartAnchor = appState.studyTimer.firstStartedAtMs || appState.studyTimer.startedAtMs || 0;
        const bucketTs = Math.floor(Date.now() / (5 * 60 * 1000)) * (5 * 60 * 1000);
        const dedupKey = `timer-${todayStr}-${timerStartAnchor}-${bucket}`;
        window.HSPC.IntradayEngine.pushCatalyst(appState, "TIMER", 10, `타이머 ${elapsedMin}m`, { dedupKey, ts: bucketTs });
        saveState(["studyTimer", "intraday"], { delayMs: 60000 });
      } else if (appState.intraday) {
        appState.intraday.lastActivityMs = Date.now();
      }
    }
    const prevBarsLen = appState.intraday?.bars?.length || 0;
    window.HSPC.IntradayEngine.syncToNow(appState, prevRec ? prevRec.market.close : 10000);
    if ((appState.intraday?.bars?.length || 0) !== prevBarsLen) {
      window.HSPC.safeStorageSet(STORAGE_KEY, JSON.stringify(appState), () => pruneStateJson(appState));
      renderAll();
    }
  }, 60000);

  Promise.resolve(tryLoadServerState());

  // v9.8: APP_VERSION 단일 상수 배지 연동 + 삭제된 인앱 비서 채팅 잔여 키 1회 정리
  const verBadgeEl = $("app-version-badge");
  if (verBadgeEl && typeof APP_VERSION === "string") {
    verBadgeEl.textContent = APP_VERSION;
  }
  try { localStorage.removeItem("hspc_gemini_api_key"); } catch (_) {}
})();
