/**
 * HSPC Corp. Self Smoke Test Suite (Layer 5 — non-blocking)
 * - Extracted from app.js in v10.2 (Phase 1 modularization)
 * - Preserves #1~#69, adds Blueprint §3.2 #70~#77, preserves Batch 4/0-B as #78~#84,
 *   adds v10.2 Bio-Twin & plan2027Master v12 as #85~#87, Batch 4 v10.2.1 as #88~#91, Plan-A v10.2.2 as #92~#94, Plan-B v10.2.3 as #95, Plan-C v10.2.4 as #96~#98, Plan-Fix-1 v10.2.5 as #99~#100, and Plan-Fix-2 v10.2.6 as #101~#104 (total: 104)
 */
window.HSPC = window.HSPC || {};

(function () {
  function runSelfSmokeTests(baseState) {
    const Store = window.HSPC.StateStore || {};
    const Deps = window.HSPC.AppDeps || {};
    const Engine = window.HSPC.Engine;
    const PerfCharts = window.HSPC.PerfCharts;
    const Calendar = window.HSPC.Calendar;
    const PlanController = window.HSPC.PlanController;
    const StudyController = window.HSPC.StudyController;
    const WorkoutController = window.HSPC.WorkoutController;
    const NewsEngine = window.HSPC.NewsEngine;
    const WeekUtils = window.HSPC.WeekUtils;

    const mergeStates = Store.mergeStates || window.HSPC.mergeStates;
    const normalizeState = Store.normalizeState;
    const migratePlanMasterV11 = Store.migratePlanMasterV11 || window.HSPC.migratePlanMasterV11;
    const migratePlanMasterV12 = Store.migratePlanMasterV12 || window.HSPC.migratePlanMasterV12;
    const migratePlanMasterV13 = Store.migratePlanMasterV13 || window.HSPC.migratePlanMasterV13;
    const migratePlanMasterV14 = Store.migratePlanMasterV14 || window.HSPC.migratePlanMasterV14;
    const isFrozenWeekKey = Store.isFrozenWeekKey || window.HSPC.isFrozenWeekKey;
    const PLAN_FREEZE_CUTOFF = Store.PLAN_FREEZE_CUTOFF || window.HSPC.PLAN_FREEZE_CUTOFF;
    const $ = Deps.$ || ((id) => document.getElementById(id));
    const appStateRef = Deps.getState ? Deps.getState() : (baseState || window.HSPC.createInitialState());

    const results = [];
    const check = (name, fn) => {
      try {
        const ok = Boolean(fn());
        results.push({ name, pass: ok });
      } catch (e) {
        results.push({ name, pass: false, err: String(e && e.message || e) });
      }
    };
    const clone = () => JSON.parse(JSON.stringify(baseState || (Deps.getState ? Deps.getState() : window.HSPC.createInitialState())));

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
    check("16. Incline Bench Press 복구 (workout+p3-1 구간 진척률)", () => {
      const st = clone();
      st.workout = { history: [{ date: "2027-01-05", exercises: [{ name: "Incline Bench Press", sets: [{ weightKg: 85, reps: 5, done: true }] }] }] };
      const best = window.HSPC.MandalaRules.computeBestLiftWeightKg(st, "bench");
      const m = window.HSPC.MandalaRules.evaluateAll(st, st.plans["2027"]);
      return best.bestWeightKg === 85 && m["p3-1"].pct === Math.round(((85 - 82.5) / (90 - 82.5)) * 100);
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
      st.migrations = Object.assign({}, st.migrations || {}, { v20261226_planMasterV10: true, v20261230_planMasterV11: true, v20261230_planMasterV12: true, v20261231_planMasterV13: true, v20261231_planMasterV14: true, v20261231_planMasterV15: true });
      st.plans["2027"].planMasterVersion = 15;
      st.plans["2027"].cascade.weeks["2027-01-W1"] = st.plans["2027"].cascade.weeks["2027-01-W1"] || [];
      st.plans["2027"].cascade.weeks["2027-01-W1"].push({ id: "tmp-strip", pillarId: 1, div: "rnd", text: "테스트 (\uC774\uC6D4)", done: false });
      const norm = normalizeState(st);
      const found = (norm.plans["2027"].cascade.weeks["2027-01-W1"] || []).find((x) => x.id === "tmp-strip");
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
      const inGap = U.findNearestFreeSlot(512, 60, others);
      const snapOut = U.findNearestFreeSlot(615, 60, others);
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
      st.migrations = Object.assign({}, st.migrations || {}, { v20261226_planMasterV10: true, v20261230_planMasterV11: true, v20261230_planMasterV12: true, v20261231_planMasterV13: true, v20261231_planMasterV14: true, v20261231_planMasterV15: true });
      st.plans["2027"].planMasterVersion = 15;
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
      const wo = tl.find((b) => b.id === "wo");
      const res = U.resolveMoveWithRipple(wo, 960, tl);
      if (!res.ok) return false;
      const movedWo = res.blocks.find((b) => b.id === "wo");
      let noOverlap = true;
      const sorted = res.blocks.slice().sort((a, b) => a.startMin - b.startMin);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].startMin < sorted[i - 1].endMin) noOverlap = false;
      }
      const res30 = U.resolveMoveWithRipple(wo, 1170, tl);
      let noOverlap30 = Boolean(res30 && res30.ok);
      if (noOverlap30) {
        const s30 = res30.blocks.slice().sort((a, b) => a.startMin - b.startMin);
        for (let i = 1; i < s30.length; i++) {
          if (s30[i].startMin < s30[i - 1].endMin) noOverlap30 = false;
        }
      }
      const tlSun = Calendar.buildEffectiveDayTimeline("2026-12-27", st);
      const s1Sun = tlSun.find((b) => b.id === "s1");
      const resSun = U.resolveMoveWithRipple(s1Sun, 840, tlSun);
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
      const s1 = mk(); s1[1].weightKg = 65;
      WorkoutController.propagateSameValueSets(s1, 1, "weightKg", 60, 65, { syncSameValueSets: true });
      const ok1 = s1.map((x) => x.weightKg).join(",") === "60,65,65,50,65" && s1[0].done === true;
      const s2 = [
        { weightKg: 60, reps: 10, done: true },
        { weightKg: 60, reps: 10, done: false },
        { weightKg: 60, reps: 10, done: true },
        { weightKg: 60, reps: 10, done: false }
      ];
      s2[0].weightKg = 70;
      WorkoutController.propagateSameValueSets(s2, 0, "weightKg", 60, 70, { syncSameValueSets: true });
      const ok2 = s2.map((x) => x.weightKg).join(",") === "70,70,60,70" && s2[2].done === true;
      const s3 = mk(); s3[1].weightKg = 65;
      WorkoutController.propagateSameValueSets(s3, 1, "weightKg", 60, 65, { syncSameValueSets: false });
      const ok3 = s3.map((x) => x.weightKg).join(",") === "60,65,60,50,60";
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
      const swOk = PlanController.swapNodeInSiblingGroup(wArr, "W", "a1", "move-down", pSet);
      const orderAfterSwap = wArr.map((x) => x.id).join(",");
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
          if (Deps.renderAll) Deps.renderAll();
        }
        return noInlineCol && Boolean(gridEl && gridEl.classList.contains("is-inbody-mode"));
      } finally {
        if ($("rep-period-type")) {
          $("rep-period-type").value = prevMode;
          if (Deps.renderAll) Deps.renderAll();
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
      const sInfo = Deps.getMediaStatusSummary(m, "2026-12-29");
      return m.mediaPipeline.stage === "tts" && m.mediaPipeline.title === "B" && sInfo.gapDays === 9 && sInfo.neutralBadge === "수험 보호";
    });
    check("56. v10.1 Phase 15: 대시보드 5대 사업부 당일 스코어카드 (null/non-null 안전)", () => {
      const hNull = Deps.buildDashboardScorecardHtml(clone(), null);
      const hOk = Deps.buildDashboardScorecardHtml(clone(), { portfolio: { totalAssetsKrw: 27302546, cashRatioPct: 23.4, cashStatus: "green", dca2027H1: { cashGuardPass: false } } });
      return hNull.includes("대기") && hOk.includes("2,730만") && hOk.includes("현금 23.4%") &&
        (hOk.match(/class="dash-sc-tile/g) || []).length === 5;
    });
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
    check("59. v10.2.8: 마스터 v13 실적발표 4종 분리 & 53W/12월 존재", () => {
      if (window.HSPC.PLAN_MASTER_VERSION !== 13 || !window.HSPC.create2027MasterCascade) return false;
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
      const closedSample = (appStateRef.dailyRecords || []).filter((d) => d && d.sessionStatus === "CLOSED");
      const snapOk = closedSample.every((d) => d.market && Number.isFinite(Number(d.market.close)));
      return r.mode === "legacy_kcal" && r.dietScore > 0.6 && snapOk;
    });
    check("64. v10.1.2: FY2026 결산 잠금 기준일 2026-12-31 정정", () => {
      const fnStr = Deps.renderFinanceV10Cards ? Deps.renderFinanceV10Cards.toString() : "";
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
      const adj = Deps.computeHcMacroAdjust({ carbG: 250, proteinG: 140, fatG: 95 }, { targetCarbG: 308, targetProteinG: 138, targetFatG: 85 });
      const today = window.HSPC.getTodayLocalStr();
      const mkW = (off, kg) => {
        const dt = new Date(`${today}T09:00:00`); dt.setDate(dt.getDate() - off);
        return { date: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`, weightKg: kg };
      };
      const mock = { externalWeightHistory: [mkW(2, 70.4), mkW(4, 70.4), mkW(6, 70.3), mkW(8, 70.3), mkW(16, 70.0), mkW(18, 70.0), mkW(20, 70.0), mkW(22, 70.0)], dailyRecords: [], partialRecords: {} };
      const lb = Deps.computeLeanBulkRebalance(mock);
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
    check("68. v10.2 선행: computeNetZeroMonthlySeries 월간 집계·흑자 카운트", () => {
      const nz = Deps.computeNetZeroMonthlySeries({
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
      const td = Deps.computeTaxDividendSummary({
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

    // Blueprint §3.2 Smoke #70~#77
    check("70. v10.2 #70: fetchWithTimeout 계약 & 로컬 캐시 폴백 무손실", () => {
      return typeof Store.fetchWithTimeout === "function" &&
        typeof window.HSPC.CloudSync?.fetchWithTimeout === "function" &&
        typeof Store.loadCachedFinanceDashboard === "function";
    });
    check("71. v10.2 #71: withActionLock 더블 서밋 동기 차단 & 락 해제", () => {
      if (typeof Store.withActionLock !== "function") return false;
      let runs = 0;
      const fakeBtn = { disabled: false };
      let lockedDuring = false;
      const p = Store.withActionLock("smoke-lock-71", fakeBtn, () => {
        runs += 1;
        lockedDuring = Store.isActionLocked("smoke-lock-71") && fakeBtn.disabled === true;
        // Nested simultaneous attempt must be blocked synchronously
        Store.withActionLock("smoke-lock-71", fakeBtn, () => { runs += 1; });
        return "ok";
      });
      return Boolean(p) && runs === 1 && lockedDuring === true;
    });
    check("72. v10.2 #72: createEpochGuard 비동기 경합 구응답 폐기", () => {
      if (typeof Store.createEpochGuard !== "function") return false;
      const guard = Store.createEpochGuard();
      const ep1 = guard.next();
      const ep2 = guard.next();
      let finalVal = "init";
      if (guard.isCurrent(ep2)) finalVal = "epoch2";
      if (guard.isCurrent(ep1)) finalVal = "epoch1"; // must be discarded
      return ep2 > ep1 && guard.isCurrent(ep1) === false && guard.isCurrent(ep2) === true && finalVal === "epoch2";
    });
    check("73. v10.2 #73: QuotaExceededError 파생 캐시 정리 후 코어 저장 재시도", () => {
      if (typeof Store.safeStorageSet !== "function") return false;
      const origSet = localStorage.setItem.bind(localStorage);
      const origGet = localStorage.getItem.bind(localStorage);
      const origRem = localStorage.removeItem.bind(localStorage);
      const fakeMap = new Map([[Store.FIN_DASH_CACHE_KEY, '{"temp":1}']]);
      let throwsOnce = true;
      let clearedDerived = false;
      try {
        localStorage.getItem = (k) => (fakeMap.has(k) ? fakeMap.get(k) : null);
        localStorage.removeItem = (k) => {
          if (k === Store.FIN_DASH_CACHE_KEY) clearedDerived = true;
          fakeMap.delete(k);
        };
        localStorage.setItem = (k, v) => {
          if (throwsOnce && k === "__smoke_core_73") {
            throwsOnce = false;
            const err = new Error("quota");
            err.name = "QuotaExceededError";
            throw err;
          }
          fakeMap.set(k, v);
        };
        const saved = Store.safeStorageSet("__smoke_core_73", '{"ok":true}');
        return saved === true && clearedDerived === true && fakeMap.get("__smoke_core_73") === '{"ok":true}';
      } finally {
        localStorage.setItem = origSet;
        localStorage.getItem = origGet;
        localStorage.removeItem = origRem;
      }
    });
    check("74. v10.2 #74: null/NaN/Infinity 스트레스 (financeBoard·perfCharts·scorecard)", () => {
      const fbHtml = window.HSPC.FinanceBoard.buildHtml({ portfolio: { totalAssetsKrw: NaN, cashRatioPct: Infinity }, watchBoard: [null, { ticker: "X", price: NaN }] }, { source: "cache" });
      const ibHtml = PerfCharts.renderInbodyDetailHtml({ date: "2026-12-28", muscleKg: NaN, fatPct: null, fatKg: undefined }, null, { compact: false });
      const scHtml = Deps.buildDashboardScorecardHtml({ dailyRecords: [null], inbodySeries: [null] }, {});
      const numOk = Store.safeNum(NaN, 7) === 7 && Store.safeNum(Infinity, 3) === 3 && Store.safeArr(null).length === 0;
      const allStr = `${fbHtml} ${ibHtml} ${scHtml}`;
      return numOk && !/\bNaN\b|\bundefined\b/.test(allStr);
    });
    check("75. v10.2 #75: Gist 충돌 재시도 정책 (409/422/5xx 재시도 · 401/403 즉시 중단)", () => {
      if (typeof Store.classifyRetryAction !== "function" || typeof Store.retryWithBackoff !== "function") return false;
      return Store.classifyRetryAction(200) === "ok" &&
        Store.classifyRetryAction(409) === "retry" &&
        Store.classifyRetryAction(422) === "retry" &&
        Store.classifyRetryAction(503) === "retry" &&
        Store.classifyRetryAction(401) === "stop" &&
        Store.classifyRetryAction(403) === "stop";
    });
    check("76. v10.2 #76: 모듈 네임스페이스(StateStore·SmokeTests) & 보호 3파일 무결성", () => {
      return Boolean(
        window.HSPC.StateStore &&
        window.HSPC.SmokeTests &&
        typeof window.HSPC.resolveBioTwinConfig === "function" &&
        typeof window.HSPC.evaluateBioTwinLayer1 === "function" &&
        window.HSPC.Engine && typeof window.HSPC.Engine.scoreDivisions === "function" &&
        window.HSPC.IntradayEngine && typeof window.HSPC.IntradayEngine.pushCatalyst === "function" &&
        window.HSPC.Chart
      );
    });
    check("77. v10.2 #77: S23+ 오버플로우 방어 (viewport scrollWidth & Bio-Twin CSS)", () => {
      const noOverflow = document.documentElement.scrollWidth <= window.innerWidth + 1;
      const hasBtCss = Array.from(document.styleSheets).some((ss) => {
        try { return Array.from(ss.cssRules || []).some((r) => r.cssText && r.cssText.includes(".biotwin-l1-card")); }
        catch (_) { return false; }
      });
      return noOverflow && hasBtCss;
    });

    // Preserved Batch 4 v10.1.3 & Batch 0-B v10.1.4 tests (#78~#84)
    check("78. Batch 4 Track 1: financeBoard dailyActions 3줄 카드 최상단 렌더", () => {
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
    check("79. Batch 4 Track 2: Quick Log 값 반영 & 헤더 Sync 상태 닷 API", () => {
      const st = clone();
      const ok = Deps.applyQuickLogValues({ weightKg: "69.2", sleepHours: "7.5", carbG: "305", proteinG: "138", fatG: "84" }, st);
      return ok && st.activeDraft.actuals.healthcare.weightKg === 69.2 && st.activeDraft.actuals.infra.totalSleepMinutes === 450 &&
        st.activeDraft.actuals.healthcare.proteinG === 138 && typeof Deps.updateHeaderSyncDot === "function" && Boolean($("btn-hdr-sync-dot"));
    });
    check("80. Batch 4 Track 3-1: 3분 오답·최신판례 10문항 큐 생성", () => {
      if (!StudyController || typeof StudyController.buildThreeMinQuickQueue !== "function") return false;
      const mockLatest = Array.from({ length: 12 }, (_, i) => ({ id: `sn-l-${i}`, type: "ox", q: `Q${i}`, answer: "O" }));
      const q = StudyController.buildThreeMinQuickQueue(clone(), mockLatest);
      return Array.isArray(q) && q.length === 10;
    });
    check("81. Batch 4 Track 3-2: 2차 루브릭 <3.0 재도전 필터 & TA 분기", () => {
      if (!StudyController || typeof StudyController.getLowRubricEssayItems !== "function") return false;
      const st = clone();
      st.study = Object.assign({}, st.study || {}, {
        essayRubricScores: { "q-low-1": { score: 2, track: "dyn" }, "q-hi-1": { score: 4, track: "dyn" } }
      });
      const taOk = StudyController.matchesSubjectTrack({ cat: "TA", subject: "통합" }, "dyn");
      return taOk && typeof StudyController.getLowRubricEssayItems(st, "dyn") === "object";
    });
    check("82. Batch 4 Track 3-3/3-4 (Batch 6 갱신): 단백질 앵커 2버튼 DOM 0건 & 핸들러 제거", () => {
      return !$("btn-hc-anchor1") && !$("btn-hc-anchor2") &&
        document.querySelectorAll("#btn-hc-anchor1, #btn-hc-anchor2, .hc-anchor-row, .hc-anchor-chip").length === 0 &&
        typeof Deps.applyProteinAnchor === "undefined" && typeof window.HSPC.applyProteinAnchor === "undefined";
    });
    check("83. v10.1.4 연말 롤오버 72h 경계(53W/01W 일요일 키 · FY2026 12-31)", () => {
      const m27 = WeekUtils.getWeekMetaForDate("2026-12-27");
      const m01 = WeekUtils.getWeekMetaForDate("2027-01-01");
      const m02 = WeekUtils.getWeekMetaForDate("2027-01-02");
      const m03 = WeekUtils.getWeekMetaForDate("2027-01-03");
      const wm = window.HSPC.WEEK_META_2027 || {};
      const finFn = typeof Deps.renderFinanceV10Cards === "function" ? Deps.renderFinanceV10Cards.toString() : "";
      return m27.startDate === "2026-12-27" && WeekUtils.toCanonicalWeekKey("2026-12-27") === "2026-53W" &&
        m01.startDate === "2026-12-27" && WeekUtils.toCanonicalWeekKey("2027-01-01") === "2026-53W" &&
        m02.startDate === "2026-12-27" && WeekUtils.toCanonicalWeekKey("2027-01-02") === "2026-53W" &&
        m03.startDate === "2027-01-03" && WeekUtils.toCanonicalWeekKey("2027-01-03") === "2027-01W" &&
        wm["2026-12-W53"] && wm["2026-12-W53"].startDate === "2026-12-27" && wm["2026-12-W53"].canonicalKey === "2026-53W" &&
        wm["2027-01-W1"] && wm["2027-01-W1"].startDate === "2027-01-03" && wm["2027-01-W1"].canonicalKey === "2027-01W" &&
        finFn.includes("2026-12-31") && !finFn.includes("2026-12-30");
    });
    check("84. v10.1.4 cloudSync 3상태(synced|pending|error) 헤더 닷 연동", () => {
      const dot = $("hdr-sync-dot");
      const CS = window.HSPC.CloudSync;
      if (!dot || !CS || typeof CS.getLastSyncMeta !== "function" || typeof CS.setLastSyncMeta !== "function") return false;
      const prevMeta = CS.getLastSyncMeta();
      try {
        CS.setLastSyncMeta("error", 1700000000000);
        const errSaved = CS.getLastSyncMeta().status === "error";
        Deps.updateHeaderSyncDot("error");
        const errDom = dot.classList.contains("is-error") && !dot.classList.contains("is-pending") && !dot.classList.contains("is-synced") && dot.dataset.syncStatus === "error";
        Deps.updateHeaderSyncDot("synced");
        const syncDom = dot.classList.contains("is-synced") && !dot.classList.contains("is-error") && dot.style.background === "";
        Deps.updateHeaderSyncDot("pending");
        const pendDom = dot.classList.contains("is-pending") && !dot.classList.contains("is-error");
        return errSaved && errDom && syncDom && pendDom;
      } finally {
        CS.setLastSyncMeta(prevMeta.status, prevMeta.tsMs || Date.now());
        Deps.updateHeaderSyncDot();
      }
    });

    // v10.2 Bio-Twin & plan2027Master v12 (#85~#87)
    check("85. v10.2 Bio-Twin resolveBioTwinConfig 클램프·n_21=6 해금·이중 시그니처", () => {
      const fn = window.HSPC.resolveBioTwinConfig;
      if (typeof fn !== "function") return false;
      const def = fn(null, []);
      const clamped = fn({
        modelsJsPatchContract: {
          constants: { alphaNeat: 9.9, thetaProtein: -1, maxWeeklySmmGainKg: 2.0, maxWeeklyFatLossKg: 5.0 }
        },
        tier1_longTerm: { sigma_v_muscle_kg: 9.0 }
      }, [{ smi: 7.6, segFatTR: 7.7, ffmKg: 55.7 }]);
      const rec6 = Array.from({ length: 6 }, (_, i) => ({ date: `2027-01-${String(i + 1).padStart(2, "0")}`, smi: 7.6, segFatTR: 7.7, ffmKg: 55.7 }));
      const unlocked = fn(null, rec6);
      const legacy = fn([], { asOfDate: "2026-12-30", targetKcal: 2600 });
      return def.alphaNeat === 1.36 && def.segmental21Mode === "baseline_prior_locked" && def.minFatPct === 10.0 &&
        clamped.alphaNeat === 1.55 && clamped.thetaProtein === 0.05 && clamped.maxWeeklySmmGainKg === 0.0875 && clamped.maxWeeklyFatLossKg === 0.75 && clamped.sigmaVMuscleKg === 0.50 && clamped.n21 === 1 &&
        unlocked.n21 === 6 && unlocked.segmental21Mode === "online_recalibration_active" &&
        legacy && typeof legacy.rollingStats === "object";
    });
    check("86. v10.2 Bio-Twin Layer 1 3줄 카드 (수식/그리스문자 0건·정확히 3줄·시뮬레이터 링크)", () => {
      const html = Deps.buildBioTwinLayer1CardHtml ? Deps.buildBioTwinLayer1CardHtml(clone()) : "";
      if (!html) return false;
      const tmp = document.createElement("div");
      tmp.innerHTML = html;
      const rows = tmp.querySelectorAll(".biotwin-l1-row");
      const link = tmp.querySelector("a.biotwin-l1-sim-link");
      const txt = tmp.textContent || "";
      const hasForbidden = /[α-ωΑ-ΩΔΣΦΩ±×÷√∑=\\$]/.test(txt);
      return rows.length === 3 && Boolean(link) && !hasForbidden;
    });
    check("87. v10.2 migratePlanMasterV12 헌법 제3편 304단위·done 보존·2027 1st Routine", () => {
      const p27 = {
        planMasterVersion: 11,
        cascade: {
          quarters: { Q1: [], Q2: [], Q3: [], Q4: [] },
          months: { "2026-12": [] },
          weeks: {
            "2026-12-W52": [{ id: "w2652-wo1", pillarId: 3, div: "hc", text: "Pull", done: true }],
            "2026-12-W53": [
              { id: "adopt-tray-31", pillarId: 1, div: "rnd", text: "3.1 통치구조의 구성원리", estPages: 85, done: false, doneUnits: 12, dailyLogs: { "수": 12 } },
              { id: "adopt-tray-32", pillarId: 1, div: "rnd", text: "3.2 국회", estPages: 65, done: false },
              { id: "adopt-tray-33", pillarId: 1, div: "rnd", text: "3.3 대통령과 행정부", estPages: 46, done: false },
              { id: "w2653-1", pillarId: 1, div: "rnd", text: "3.4 법원", estPages: 20, done: false },
              { id: "w2653-2", pillarId: 1, div: "rnd", text: "3.5 헌법재판", estPages: 88, done: false },
              { id: "adopt-tray-26", pillarId: 1, div: "rnd", text: "2.6 사회적 기본권", estPages: 48, done: true, doneUnits: 48 }
            ]
          }
        }
      };
      migratePlanMasterV12(p27);
      const allW = Object.values(p27.cascade.weeks || {}).flat();
      const part3 = allW.filter((x) => x && Number(x.pillarId) === 1 && /^3\.[1-5]\s/.test(String(x.text || "")));
      const p3Sum = part3.reduce((s, x) => s + Number(x.estPages || 0), 0);
      const c31 = part3.find((x) => String(x.text || "").startsWith("3.1"));
      const keptDone26 = allW.some((x) => x && x.id === "adopt-tray-26" && x.done === true && x.estPages === 48);
      const keptDoneWo = (p27.cascade.weeks["2026-12-W52"] || []).some((x) => x && x.id === "w2652-wo1" && x.done === true);
      const allText = JSON.stringify(p27.cascade);
      return p27.planMasterVersion === 12 && part3.length === 5 && p3Sum === 304 &&
        Boolean(c31 && c31.doneUnits === 12) && keptDone26 && keptDoneWo &&
        allText.includes("2027 1st Routine") && !allText.includes("10th Routine") && !allText.includes("Synoptic_5");
    });

    // v10.2.1 Batch 4: Habit Tracker & Routine Spectrum overhaul + legacy column UI removal (#88~#91)
    check("88. v10.2.1: 스펙트럼 과거일 소급 토글 (KST YYYY-MM-DD SSOT & 날짜 네비 DOM)", () => {
      const fn = Deps.toggleHabitCheck || window.HSPC.toggleHabitCheck;
      if (typeof fn !== "function") return false;
      const st = clone();
      st.routineChecks = {};
      const today = window.HSPC.getTodayLocalStr();
      const pastDate = WeekUtils.addDaysStr(today, -3);
      const futureDate = WeekUtils.addDaysStr(today, 1);
      const rPastOn = fn("supp_am", pastDate, true, { stateOverride: st, skipSave: true, skipRender: true });
      const pastOnOk = Boolean(rPastOn && rPastOn.ok && st.routineChecks[pastDate]?.supp_am?.done === true);
      const rPastOff = fn("supp_am", pastDate, false, { stateOverride: st, skipSave: true, skipRender: true });
      const pastOffOk = Boolean(rPastOff && rPastOff.ok && st.routineChecks[pastDate]?.supp_am?.done === false);
      const rFuture = fn("supp_am", futureDate, true, { stateOverride: st, skipSave: true, skipRender: true });
      const futureBlocked = Boolean(rFuture && rFuture.ok === false && rFuture.reason === "future");
      const picker = $("rs-date-picker");
      const navOk = Boolean(
        picker &&
        picker.getAttribute("max") === today &&
        picker.getAttribute("min") <= WeekUtils.addDaysStr(today, -30) &&
        document.querySelector("[data-rs-date-prev]") &&
        document.querySelector("[data-rs-date-next]") &&
        document.querySelector("[data-rs-date-today]")
      );
      return pastOnOk && pastOffOk && futureBlocked && navOk;
    });
    check("89. v10.2.1: 트래커 직접 1탭 토글 → 스펙트럼 SSOT 양방향 동기화 & hb-off 연동", () => {
      const fn = Deps.toggleHabitCheck || window.HSPC.toggleHabitCheck;
      if (typeof fn !== "function" || !PlanController) return false;
      const st = clone();
      st.routineChecks = {};
      st.offDays = {};
      const today = window.HSPC.getTodayLocalStr();
      const wk = PlanController.getCurrentPlanWeekKey(today);
      st.plans["2027"].habitLogs = {};
      const rOn = fn("hb-cardio", today, true, { stateOverride: st, skipSave: true, skipRender: true });
      const doneOn = st.routineChecks[today]?.["hb-cardio"]?.done === true;
      const mirrorOn = Number(st.plans["2027"].habitLogs?.[wk]?.["hb-cardio"] || 0) === 1;
      const rOff = fn("hb-cardio", today, false, { stateOverride: st, skipSave: true, skipRender: true });
      const doneOff = st.routineChecks[today]?.["hb-cardio"]?.done === false;
      const mirrorOff = Number(st.plans["2027"].habitLogs?.[wk]?.["hb-cardio"] || 0) === 0;
      const rOffDay = fn("hb-off", today, true, { stateOverride: st, skipSave: true, skipRender: true });
      const offSync = Boolean(rOffDay.ok && st.offDays[today]?.enabled === true && st.routineChecks[today]?.["hb-off"]?.done === true);
      const rAuto = fn("hb-prot", today, true, { stateOverride: st, skipSave: true, skipRender: true });
      const wakeBlk = (Calendar.ROUTINE_BLOCKS || []).find((b) => b.id === "wake");
      const smoothie = wakeBlk && (wakeBlk.items || []).find((it) => it.id === "wake_smoothie");
      return Boolean(rOn.ok && doneOn && mirrorOn && rOff.ok && doneOff && mirrorOff && offSync && rAuto.ok === false && rAuto.reason === "auto" && smoothie && smoothie.habitId === null);
    });
    check("90. v10.2.6: 2027 습관 토글 시 만다라트 64셀(70% 기준) 즉시 재계산 & 셀 점프 배지 매핑", () => {
      const fn = Deps.toggleHabitCheck || window.HSPC.toggleHabitCheck;
      if (typeof fn !== "function" || !window.HSPC.MandalaRules) return false;
      const st = clone();
      st.routineChecks = {};
      st.offDays = {};
      st.plans["2027"].habitLogs = {};
      st.plans["2027"].habitChecks = {};
      const d27 = "2027-01-04";
      const tOpts = { stateOverride: st, skipSave: true, skipRender: true, todayOverride: d27 };
      const m0 = window.HSPC.MandalaRules.evaluateAll(st, st.plans["2027"]);
      fn("hb-bal", d27, true, tOpts);
      fn("hb-cardio", d27, true, tOpts);
      fn("supp_am", d27, true, tOpts);
      fn("hb-media", d27, true, tOpts);
      const m1 = window.HSPC.MandalaRules.evaluateAll(st, st.plans["2027"]);
      const allFinite = Object.keys(m1).length === 64 && Object.values(m1).every((v) => Number.isFinite(v.pct));
      const defsOk = (window.HSPC.HABIT_TRACKER_DEFS || []).length >= 17 && (window.HSPC.HABIT_TRACKER_DEFS || []).every((d) => /^p[1-8]-[0-7]$/.test(String(d.mandalaId || "")));
      return allFinite && defsOk &&
        m1["p1-7"].pct > m0["p1-7"].pct &&
        m1["p3-6"].pct === Math.round((1 / 36) * 100) &&
        m1["p3-7"].pct > m0["p3-7"].pct &&
        m1["p7-7"].pct > m0["p7-7"].pct &&
        typeof PlanController.focusMandalaCell === "function" &&
        typeof Deps.jumpToMandalaCell === "function";
    });
    check("91. v10.2.1: 레거시 '에이전트 칼럼 주입' UI 완전 삭제 & 기존 agentColumns 호환", () => {
      const noLegacyDom = !$("agent-col-json-input") && !$("btn-inject-agent-col") && !$("agent-col-json-msg");
      const settingsHtml = ($("view-settings") && $("view-settings").innerHTML) || "";
      const noLegacyText = !settingsHtml.includes("에이전트 칼럼 주입") && !settingsHtml.includes("칼럼 등록");
      const prevList = $("news-list-mount");
      const prevBar = $("news-filter-tabs");
      let compatOk = true;
      if (prevList && prevBar && NewsEngine) {
        const savedList = prevList.innerHTML;
        const savedBar = prevBar.innerHTML;
        try {
          const st = clone();
          st.news = [];
          st.agentColumns = [{ id: "col-compat-1", date: "2026-12-30", author: "AI", impact: "bull", headline: "호환 테스트 칼럼", body: "읽기 호환 유지", read: true }];
          NewsEngine.renderNewsView(st, "column", { expandedId: null, onFilterChange: () => {}, onToggleExpand: () => {} });
          compatOk = prevList.innerHTML.includes("호환 테스트 칼럼");
        } finally {
          prevList.innerHTML = savedList;
          prevBar.innerHTML = savedBar;
        }
      }
      return noLegacyDom && noLegacyText && compatOk;
    });

    // v10.2.2 Plan-A: <= 2026-12-30 permanent freeze, migratePlanMasterV13 Diff-Only, mergeStates immutable (#92~#94)
    check("92. v10.2.2: migratePlanMasterV13 W51·W52 무변경 + W53 오염 2건 적출·304단위 보존 + 미래 Diff-Only", () => {
      if (typeof migratePlanMasterV13 !== "function" || typeof isFrozenWeekKey !== "function" || PLAN_FREEZE_CUTOFF !== "2026-12-30") return false;
      const w51Snap = [{ id: "w2651-1", pillarId: 1, div: "rnd", text: "2.5 청구권적 기본권", estPages: 54, done: true, doneUnits: 54 }];
      const w52Snap = [{ id: "w2652-wo1", pillarId: 3, div: "hc", text: "Pull", done: true, targetVolumeKg: 10000 }];
      const w51Before = JSON.stringify(w51Snap);
      const w52Before = JSON.stringify(w52Snap);
      const p27 = {
        planMasterVersion: 12,
        cascade: {
          quarters: { Q1: [], Q2: [], Q3: [], Q4: [] },
          months: { "2026-12": [{ id: "m2612-c3", pillarId: 1, div: "rnd", text: "제3편 통치구조", parentId: "q1-1" }] },
          weeks: {
            "2026-12-W51": JSON.parse(w51Before),
            "2026-12-W52": JSON.parse(w52Before),
            "2026-12-W53": [
              { id: "w2653-c31", pillarId: 1, div: "rnd", text: "3.1 통치구조의 구성원리", parentId: "m2612-c3", estPages: 85, done: false, doneUnits: 11, dailyLogs: { "수": 11 } },
              { id: "adopt-tray-32", pillarId: 1, div: "rnd", text: "3.2 국회", parentId: "m2612-c3", estPages: 65, done: false },
              { id: "adopt-tray-33", pillarId: 1, div: "rnd", text: "3.3 대통령과 행정부", parentId: "m2612-c3", estPages: 46, done: false },
              { id: "w2653-1", pillarId: 1, div: "rnd", text: "3.4 법원", parentId: "m2612-c3", estPages: 20, done: false },
              { id: "w2653-2", pillarId: 1, div: "rnd", text: "3.5 헌법재판", parentId: "m2612-c3", estPages: 88, done: false },
              { id: "w2653-r2a1", pillarId: 1, div: "rnd", text: "헌법 2회독 · Track A1 기출 병행", parentId: "m2612-c3", estPages: 20, done: false },
              { id: "w2653-pre", pillarId: 2, div: "rnd", text: "기상역학 1.1 예열 (2차 조기 예열)", parentId: "m2612-c3", estPages: 10, done: false }
            ],
            "2027-01-W1": [
              { id: "w2701-1a", pillarId: 1, div: "rnd", text: "사용자 완료 항목", estPages: 40, done: true, doneUnits: 40 },
              { id: "pw-custom-fut", pillarId: 1, div: "rnd", text: "커스텀 미래 카드", estPages: 12, done: false, isCustom: true }
            ]
          }
        }
      };
      migratePlanMasterV13(p27);
      const w51Ok = JSON.stringify(p27.cascade.weeks["2026-12-W51"]) === w51Before && JSON.stringify(p27.frozenWeeks["2026-12-W51"]) === w51Before;
      const w52Ok = JSON.stringify(p27.cascade.weeks["2026-12-W52"]) === w52Before && JSON.stringify(p27.frozenWeeks["2026-12-W52"]) === w52Before;
      const w53 = p27.cascade.weeks["2026-12-W53"] || [];
      const contamGone = !w53.some((x) => x && (x.id === "w2653-r2a1" || x.id === "w2653-pre"));
      const p3 = w53.filter((x) => x && Number(x.pillarId) === 1 && /^3\.[1-5]\s/.test(String(x.text || "")));
      const p3Sum = p3.reduce((s, x) => s + Number(x.estPages || 0), 0);
      const c31 = p3.find((x) => x.id === "w2653-c31");
      const w01 = p27.cascade.weeks["2027-01-W1"] || [];
      const futDoneKept = w01.some((x) => x && x.id === "w2701-1a" && x.text === "사용자 완료 항목" && x.done === true && x.estPages === 40);
      const futCustomKept = w01.some((x) => x && x.id === "pw-custom-fut" && x.isCustom === true);
      const futSeedAdded = w01.some((x) => x && x.id === "w2701-1p1");
      const noDupP3 = !w01.some((x) => x && x.id === "w2701-c32");
      return p27.planMasterVersion === 13 && isFrozenWeekKey("2026-12-W51") && isFrozenWeekKey("2026-12-W52") &&
        !isFrozenWeekKey("2026-12-W53") && !isFrozenWeekKey("2027-01-W1") &&
        w51Ok && w52Ok && contamGone && p3.length === 5 && p3Sum === 304 &&
        Boolean(c31 && c31.doneUnits === 11 && c31.estPages === 85 && c31.frozen === true) &&
        futDoneKept && futCustomKept && futSeedAdded && noDupP3;
    });

    check("93. v10.2.2: mergeStates 원격 구버전/삭제 패치에도 frozenWeeks·frozen 항목 불변 보존", () => {
      const l = clone();
      const r = clone();
      const w51Card = { id: "w2651-keep", pillarId: 1, div: "rnd", text: "51W 완료", estPages: 50, done: true, doneUnits: 50 };
      const w52Card = { id: "w2652-keep", pillarId: 3, div: "hc", text: "52W 운동", done: true };
      const w53Frozen = { id: "w2653-c31", pillarId: 1, div: "rnd", text: "3.1 통치구조의 구성원리", estPages: 85, done: true, doneUnits: 11, frozen: true, dailyLogs: { "수": 11 } };
      l.lastModifiedMs = 1000;
      l.sectionUpdatedAt = Object.assign({}, l.sectionUpdatedAt || {}, { plans: 1000 });
      l.plans["2027"].planMasterVersion = 13;
      l.plans["2027"].frozenWeeks = { "2026-12-W51": [w51Card], "2026-12-W52": [w52Card] };
      l.plans["2027"].cascade.weeks["2026-12-W51"] = [w51Card];
      l.plans["2027"].cascade.weeks["2026-12-W52"] = [w52Card];
      l.plans["2027"].cascade.weeks["2026-12-W53"] = [w53Frozen];
      l.plans["2027"].cascade.weeks["2027-01-W1"] = [{ id: "w2701-fut", pillarId: 1, div: "rnd", text: "구버전 미래", estPages: 10, done: false }];

      r.lastModifiedMs = 5000;
      r.sectionUpdatedAt = Object.assign({}, r.sectionUpdatedAt || {}, { plans: 5000 });
      r.plans["2027"].planMasterVersion = 12;
      delete r.plans["2027"].frozenWeeks;
      r.plans["2027"].cascade.weeks["2026-12-W51"] = [];
      r.plans["2027"].cascade.weeks["2026-12-W52"] = [];
      r.plans["2027"].cascade.weeks["2026-12-W53"] = [
        { id: "w2653-c31", pillarId: 1, div: "rnd", text: "3.1 회귀", estPages: 85, done: false, doneUnits: 3 },
        { id: "w2653-r2a1", pillarId: 1, div: "rnd", text: "오염 재유입", estPages: 20, done: false }
      ];
      r.plans["2027"].cascade.weeks["2027-01-W1"] = [{ id: "w2701-fut", pillarId: 1, div: "rnd", text: "신버전 미래", estPages: 15, done: false }];

      const res = mergeStates(l, r);
      const mp = res.merged.plans["2027"];
      const keep51 = (mp.frozenWeeks["2026-12-W51"] || []).some((x) => x && x.id === "w2651-keep" && x.done === true) &&
        (mp.cascade.weeks["2026-12-W51"] || []).some((x) => x && x.id === "w2651-keep");
      const keep52 = (mp.frozenWeeks["2026-12-W52"] || []).some((x) => x && x.id === "w2652-keep" && x.done === true) &&
        (mp.cascade.weeks["2026-12-W52"] || []).some((x) => x && x.id === "w2652-keep");
      const w53 = mp.cascade.weeks["2026-12-W53"] || [];
      const c31 = w53.find((x) => x && x.id === "w2653-c31");
      const noReinject = !w53.some((x) => x && x.id === "w2653-r2a1");
      const futLww = (mp.cascade.weeks["2027-01-W1"] || []).some((x) => x && x.id === "w2701-fut" && x.text === "신버전 미래" && x.estPages === 15);
      return res.needPush === true && keep51 && keep52 &&
        Boolean(c31 && c31.frozen === true && c31.done === true && c31.doneUnits === 11 && c31.text === "3.1 통치구조의 구성원리") &&
        noReinject && futLww;
    });

    check("94. v10.2.2: normalizeState 재호출 시 동결 항목·frozenWeeks 무변경", () => {
      const st = clone();
      const w51Orig = [{ id: "w2651-frz", pillarId: 3, div: "hc", text: "Pull (\uC774\uC6D4)", estPages: 7, done: true }];
      const w52Orig = [{ id: "w2652-frz", pillarId: 1, div: "rnd", text: "52W 고정 (\uC774\uC6D4)", estPages: 15, done: false }];
      const w53FrzCard = { id: "w2653-frz", pillarId: 3, div: "hc", text: "Push (\uC774\uC6D4)", estPages: 5, done: true, frozen: true, targetVolumeKg: 9000 };
      const w51Snap = JSON.stringify(w51Orig);
      const w52Snap = JSON.stringify(w52Orig);
      const w53Snap = JSON.stringify(w53FrzCard);
      st.plans["2027"].planMasterVersion = 15;
      st.plans["2027"].frozenWeeks = { "2026-12-W51": JSON.parse(w51Snap), "2026-12-W52": JSON.parse(w52Snap) };
      st.plans["2027"].cascade.weeks["2026-12-W51"] = [];
      st.plans["2027"].cascade.weeks["2026-12-W52"] = [];
      st.plans["2027"].cascade.weeks["2026-12-W53"] = [JSON.parse(w53Snap)];
      st.migrations = Object.assign({}, st.migrations || {}, { v20261231_planMasterV13: true, v20261231_planMasterV14: true, v20261231_planMasterV15: true });
      delete st.migrations.v20261220_workout10Units;
      delete st.migrations.v20261228_dedupW53;
      delete st.migrations.v20261228_stripNonRndEstPages;
      delete st.migrations.v20261220_recoverCarriedTasks;
      delete st.migrations.v20261220_fixDanglingWeekParents;

      const norm = normalizeState(st);
      const p27 = norm.plans["2027"];
      const w51Ok = JSON.stringify(p27.cascade.weeks["2026-12-W51"]) === w51Snap && JSON.stringify(p27.frozenWeeks["2026-12-W51"]) === w51Snap;
      const w52Ok = JSON.stringify(p27.cascade.weeks["2026-12-W52"]) === w52Snap && JSON.stringify(p27.frozenWeeks["2026-12-W52"]) === w52Snap;
      const w53Item = (p27.cascade.weeks["2026-12-W53"] || []).find((x) => x && x.id === "w2653-frz");
      return p27.planMasterVersion === 15 && w51Ok && w52Ok && JSON.stringify(w53Item) === w53Snap;
    });

    // v10.2.3 Plan-B: plan2027Master integrity, zero banned jargon, future tier & required <= 95 (#95)
    check("95. v10.2.3: plan2027Master 전역 ID 유일·과목 불일치 0·고아 0·금지어 0·미래 tier & required <= 95단위", () => {
      if (typeof window.HSPC.create2027MasterCascade !== "function" || !window.HSPC.WEEK_META_2027) return false;
      const cas = window.HSPC.create2027MasterCascade();
      const meta = window.HSPC.WEEK_META_2027;
      const qMap = new Map();
      const mMap = new Map();
      const idSet = new Set();
      let dup = 0;
      const seen = (id) => { if (!id || idSet.has(id)) { dup++; return; } idSet.add(id); };
      Object.values(cas.quarters || {}).forEach((arr) => (arr || []).forEach((n) => { seen(n && n.id); if (n && n.id) qMap.set(n.id, n); }));
      Object.values(cas.months || {}).forEach((arr) => (arr || []).forEach((n) => { seen(n && n.id); if (n && n.id) mMap.set(n.id, n); }));
      const refM = new Set();
      let mismatch = 0;
      let orphanW = 0;
      let crossReuse = 0;
      let badTier = 0;
      let overCap = 0;
      const banRe = /Track A1|M2 5[DPW]|\uC608\uC5F4|SWING_HYBRID_V3|Bio-Twin|n_21=6|Online Recalibration|\uBE0C\uB79C\uCE58\s*\uCC98\uBC29|Code Freeze|v10\.3/;
      let banHits = 0;
      Object.values(cas.quarters || {}).forEach((arr) => (arr || []).forEach((n) => { if (n && banRe.test(String(n.text || ""))) banHits++; }));
      Object.entries(cas.months || {}).forEach(([, arr]) => (arr || []).forEach((m) => {
        if (!m) return;
        if (banRe.test(String(m.text || ""))) banHits++;
        const pq = qMap.get(m.parentId);
        if (!pq || pq.pillarId !== m.pillarId || pq.div !== m.div) mismatch++;
      }));
      Object.entries(cas.weeks || {}).forEach(([wk, arr]) => {
        const mk = wk.slice(0, 7);
        const mIds = new Set(((cas.months || {})[mk] || []).map((x) => x && x.id).filter(Boolean));
        const isFut = Boolean(meta[wk] && meta[wk].startDate && meta[wk].startDate > "2026-12-30");
        let reqSum = 0;
        (arr || []).forEach((w) => {
          if (!w) return;
          seen(w.id);
          if (banRe.test(String(w.text || ""))) banHits++;
          if (isFut && String(w.id || "").startsWith("w26")) crossReuse++;
          const pm = mMap.get(w.parentId);
          if (!w.parentId || !pm || !mIds.has(w.parentId)) orphanW++;
          else if (pm.pillarId !== w.pillarId || pm.div !== w.div) mismatch++;
          if (w.parentId) refM.add(w.parentId);
          if (isFut && w.tier !== "required" && w.tier !== "optional") badTier++;
          if (isFut && w.div === "rnd" && w.tier !== "optional") reqSum += Number(w.estPages || 0);
        });
        if (isFut && reqSum > 95) overCap++;
      });
      let orphanM = 0;
      Object.values(cas.months || {}).forEach((arr) => (arr || []).forEach((m) => { if (m && !refM.has(m.id)) orphanM++; }));
      return dup === 0 && crossReuse === 0 && mismatch === 0 && orphanW === 0 && orphanM === 0 && banHits === 0 && badTier === 0 && overCap === 0;
    });

    // v10.2.4 Plan-C: required/optional KPI isolation, 1-tap toggle, freeze write guards (#96~#98)
    check("96. v10.2.4: optional 미완료·토글 시 주간 달성률(%) 변동 0% + 01W~04W required <= 95단위", () => {
      if (!PlanController || typeof PlanController.computeWeekUnitKpi !== "function") return false;
      const wListBase = [
        { id: "r1", pillarId: 1, div: "rnd", text: "필수1", estPages: 30, done: true, doneUnits: 30, tier: "required" },
        { id: "r2", pillarId: 1, div: "rnd", text: "필수2", estPages: 30, done: false, tier: "required" },
        { id: "o1", pillarId: 2, div: "rnd", text: "선택1", estPages: 20, done: false, tier: "optional" }
      ];
      const k0 = PlanController.computeWeekUnitKpi(wListBase);
      wListBase[2].done = true;
      wListBase[2].doneUnits = 20;
      const k1 = PlanController.computeWeekUnitKpi(wListBase);
      const cas = window.HSPC.create2027MasterCascade();
      const capOk = ["2027-01-W1", "2027-01-W2", "2027-01-W3", "2027-01-W4"].every((wk) => {
        const kk = PlanController.computeWeekUnitKpi(cas.weeks[wk] || []);
        return kk.totalU <= 95;
      });
      return k0.pct === 50 && k1.pct === 50 && k0.optCnt === 1 && k0.summaryLine.includes("선택 +1") && capOk;
    });

    check("97. v10.2.4: 필수↔선택 1탭 전환 후 달성률 즉시 재계산", () => {
      if (!PlanController || typeof PlanController.toggleNodeTier !== "function") return false;
      const st = clone();
      st.plans["2027"].cascade.weeks["2027-01-W1"] = [
        { id: "t-req1", pillarId: 1, div: "rnd", text: "필수1", estPages: 30, done: true, doneUnits: 30, tier: "required" },
        { id: "t-req2", pillarId: 1, div: "rnd", text: "필수2", estPages: 30, done: false, tier: "required" }
      ];
      const before = PlanController.computeWeekUnitKpi(st.plans["2027"].cascade.weeks["2027-01-W1"]);
      const ok = PlanController.toggleNodeTier(st, "2027-01-W1", "t-req2", { skipSave: true, skipRender: true, silent: true });
      const after = PlanController.computeWeekUnitKpi(st.plans["2027"].cascade.weeks["2027-01-W1"]);
      const okBack = PlanController.toggleNodeTier(st, "2027-01-W1", "t-req2", { skipSave: true, skipRender: true, silent: true });
      const restored = PlanController.computeWeekUnitKpi(st.plans["2027"].cascade.weeks["2027-01-W1"]);
      return ok && okBack && before.pct === 50 && after.pct === 100 && after.optCnt === 1 && restored.pct === 50 && restored.optCnt === 0;
    });

    check("98. v10.2.6: 동결 주차(W51·W52) 자동덮어쓰기 차단 + UI 직접 삭제 즉시 허용", () => {
      if (!PlanController || typeof PlanController.guardedDeleteWeekNode !== "function" || typeof PlanController.fillMasterCascade !== "function") return false;
      const st = clone();
      st.plans["2027"].cascade.weeks["2026-12-W51"] = [{ id: "frz-51", pillarId: 1, div: "rnd", text: "51W 고정", estPages: 10, done: true }];
      st.plans["2027"].cascade.weeks["2026-12-W52"] = [];
      st.plans["2027"].cascade.weeks["2026-12-W53"] = [{ id: "frz-53", pillarId: 1, div: "rnd", text: "53W 고정", estPages: 20, done: false, frozen: true }];
      const prog51 = PlanController.applyProgressToCurrentWeek(st, { weekKeyOverride: "2026-12-W51", title: "침투", keywords: ["51W"], units: 5 });
      const prog53 = PlanController.applyProgressToCurrentWeek(st, { weekKeyOverride: "2026-12-W53", title: "침투", keywords: ["53W"], units: 5 });
      PlanController.fillMasterCascade(st);
      const w52StillEmpty = (st.plans["2027"].cascade.weeks["2026-12-W52"] || []).length === 0;
      const uiUnlocked = PlanController.isNodeLocked(st.plans["2027"].cascade.weeks["2026-12-W53"][0], "2026-12-W53") === false;
      const del51 = PlanController.guardedDeleteWeekNode(st, "2026-12-W51", "frz-51", { skipSave: true, skipRender: true, silent: true });
      const del53 = PlanController.guardedDeleteWeekNode(st, "2026-12-W53", "frz-53", { skipSave: true, skipRender: true, silent: true });
      return prog51 === null && prog53 === null && w52StillEmpty && uiUnlocked && del51 && del53;
    });

    // v10.2.5 Plan-Fix-1: migratePlanMasterV14 53W dispersal + future cleanup + studyData 1:1 + multi-subject (#99~#100)
    check("99. v10.2.5: migratePlanMasterV14 W53 미시작 3.2~3.5 분산(3.1 무손상) · 금지어 제거 · required <= 95", () => {
      if (typeof migratePlanMasterV14 !== "function") return false;
      const c31Orig = { id: "adopt-tray-31", pillarId: 1, div: "rnd", text: "3.1 통치구조의 구성원리", parentId: "m2612-c3", estPages: 85, done: false, doneUnits: 11, dailyLogs: { "수": 11 }, frozen: true };
      const c31Snap = JSON.stringify(c31Orig);
      const p27 = {
        planMasterVersion: 13,
        cascade: {
          quarters: { Q1: [], Q2: [], Q3: [], Q4: [] },
          months: { "2026-12": [{ id: "m2612-c3", pillarId: 1, div: "rnd", text: "제3편 통치구조", parentId: "q1-1" }] },
          weeks: {
            "2026-12-W53": [
              JSON.parse(c31Snap),
              { id: "adopt-tray-32", pillarId: 1, div: "rnd", text: "3.2 국회", parentId: "m2612-c3", estPages: 65, done: false, doneUnits: 0 },
              { id: "adopt-tray-33", pillarId: 1, div: "rnd", text: "3.3 대통령과 행정부", parentId: "m2612-c3", estPages: 46, done: false, doneUnits: 0 },
              { id: "w2653-1", pillarId: 1, div: "rnd", text: "3.4 법원", parentId: "m2612-c3", estPages: 20, done: false, doneUnits: 0 },
              { id: "w2653-2", pillarId: 1, div: "rnd", text: "3.5 헌법재판", parentId: "m2612-c3", estPages: 88, done: false, doneUnits: 0 }
            ],
            "2027-01-W1": [
              { id: "w2701-1a", pillarId: 1, div: "rnd", text: "헌법 핵심판례 2회독 (1.1~2.2)", estPages: 36, done: false },
              { id: "w2701-1c", pillarId: 1, div: "rnd", text: "19년 PSAT 3영역 풀이 및 오답", estPages: 42, done: false },
              { id: "w2701-1pre", pillarId: 2, div: "rnd", text: "기상역학 1.2~1.3 개념 읽기", estPages: 15, done: false },
              { id: "w2701-1dca", pillarId: 6, div: "fin", text: "상반기 분할매수 1회차 (안전 한도 311만 / 유입 시 354만)", done: false },
              { id: "w2701-1ops", pillarId: 8, div: "infra", text: "HSPC v10.1.2~v10.2 배선 점검", done: false },
              { id: "202701W1-bt", pillarId: 4, div: "hc", text: "격주 인바디 측정 및 식단 목표 조정", done: false }
            ],
            "2027-01-W2": [
              { id: "w2701-2b", pillarId: 1, div: "rnd", text: "20년 PSAT 3영역 풀이", estPages: 48, done: false },
              { id: "w2701-2f", pillarId: 6, div: "fin", text: "1월 금통위 기준금리 점검", done: false },
              { id: "w2701-2ops", pillarId: 8, div: "infra", text: "HSPC v10.2 4배치 배선 마감", done: false }
            ]
          }
        }
      };
      migratePlanMasterV14(p27);
      const w53 = p27.cascade.weeks["2026-12-W53"] || [];
      const w01 = p27.cascade.weeks["2027-01-W1"] || [];
      const w02 = p27.cascade.weeks["2027-01-W2"] || [];
      const w03 = p27.cascade.weeks["2027-01-W3"] || [];
      const c31Kept = JSON.stringify(w53.find((x) => x && x.id === "adopt-tray-31")) === c31Snap;
      const w53NoUnstartedP3 = !w53.some((x) => x && Number(x.pillarId) === 1 && /^3\.[2-5]\s/.test(String(x.text || "")));
      const movedOk = w01.some((x) => x && x.id === "adopt-tray-32" && x.estPages === 65) &&
        w02.some((x) => x && x.id === "adopt-tray-33" && x.estPages === 46) &&
        w02.some((x) => x && x.id === "w2653-1" && x.estPages === 20) &&
        w03.some((x) => x && x.id === "w2653-2" && x.estPages === 88);
      const noDup01 = w01.filter((x) => x && Number(x.pillarId) === 1 && /^3\.2\s/.test(String(x.text || ""))).length === 1;
      const banRe = /하프 풀이|3영역|분할매수|311만|354만|금통위|격주 인바디|v10\.1|v10\.2|개념 읽기/;
      const meta = window.HSPC.WEEK_META_2027 || {};
      let banHits = 0;
      let overCap = 0;
      Object.entries(p27.cascade.weeks || {}).forEach(([wk, arr]) => {
        if (!meta[wk] || meta[wk].startDate <= "2026-12-30") return;
        let req = 0;
        (arr || []).forEach((it) => {
          if (!it) return;
          if (banRe.test(String(it.text || ""))) banHits++;
          if (it.div === "rnd" && it.tier !== "optional") req += Number(it.estPages || 0);
        });
        if (req > 95) overCap++;
      });
      return p27.planMasterVersion === 14 && c31Kept && w53NoUnstartedP3 && movedOk && noDup01 && banHits === 0 && overCap === 0;
    });

    check("100. v10.2.5: 시드 금지어 0건 · 월요일 인바디 실적발표 · 월 1회 리밸런싱 · 01W~02W 다과목 분배", () => {
      const cas = window.HSPC.create2027MasterCascade();
      const banRe = /하프 풀이|3영역|분할매수|311만|354만|금통위|격주 인바디|v10\.1|v10\.2|개념 읽기/;
      let banHits = 0;
      let inbCount = 0;
      let rebCount = 0;
      Object.values(cas.quarters || {}).forEach((arr) => (arr || []).forEach((n) => { if (n && banRe.test(String(n.text || ""))) banHits++; }));
      Object.values(cas.months || {}).forEach((arr) => (arr || []).forEach((n) => { if (n && banRe.test(String(n.text || ""))) banHits++; }));
      Object.entries(cas.weeks || {}).forEach(([, arr]) => (arr || []).forEach((it) => {
        if (!it) return;
        if (banRe.test(String(it.text || ""))) banHits++;
        if (String(it.text || "").includes("인바디 실적발표") && it.dayHint === "월") inbCount++;
        if (it.text === "포트폴리오 리밸런싱 점검") rebCount++;
      }));
      const studyTitles = new Set((window.HSPC.STUDY_UNITS || []).map((u) => u && u.title).filter(Boolean));
      const w01 = cas.weeks["2027-01-W1"] || [];
      const w04 = cas.weeks["2027-01-W4"] || [];
      const titleMatchOk = w01.some((x) => studyTitles.has(x.text)) && w04.some((x) => studyTitles.has(x.text));
      const w04TueSubjects = new Set(w04.filter((x) => x.div === "rnd" && String(x.dayHint || "").includes("화")).map((x) => {
        if (/언어|자료|상황/.test(x.text)) return "psat";
        if (Number(x.pillarId) === 2) return "met";
        return "const";
      }));
      return banHits === 0 && inbCount === 26 && rebCount === 12 && titleMatchOk && w04TueSubjects.size >= 3;
    });

    // v10.2.6 Plan-Fix-2: Ghost W5 fix, 52W numerator fix, Pull-from-Future, Mandalart 70% + Popover (#101~#104)
    check("101. v10.2.6: 2027년 1월/2월 주차 드롭다운 1~4주차만 출력 (유령 5주차 0건)", () => {
      if (!PlanController || typeof PlanController.getWeekOptionsForMonth !== "function") return false;
      const st = clone();
      const jan = PlanController.getWeekOptionsForMonth("2027-01", st.plans["2027"]).map((o) => o.val);
      const feb = PlanController.getWeekOptionsForMonth("2027-02", st.plans["2027"]).map((o) => o.val);
      const mar = PlanController.getWeekOptionsForMonth("2027-03", st.plans["2027"]).map((o) => o.val);
      const dec = PlanController.getWeekOptionsForMonth("2026-12", st.plans["2027"]).map((o) => o.val);
      return JSON.stringify(jan) === '["W1","W2","W3","W4"]' &&
        JSON.stringify(feb) === '["W1","W2","W3","W4"]' &&
        JSON.stringify(mar) === '["W1","W2","W3","W4","W5"]' &&
        JSON.stringify(dec) === '["W51","W52","W53"]';
    });

    check("102. v10.2.6: 52주차 필수 분자/분모 일치 (비-R&D dailyLogs 혼입 0)", () => {
      if (!PlanController || typeof PlanController.computeWeekUnitKpi !== "function") return false;
      const w52Mock = [
        { id: "r-done", pillarId: 1, div: "rnd", text: "2.6 사회적 기본권", estPages: 13, done: true, doneUnits: 13, dailyLogs: { "일": 13 } },
        { id: "r-todo", pillarId: 1, div: "rnd", text: "17 오답", estPages: 15, done: false, doneUnits: 0 },
        { id: "hc-wo", pillarId: 3, div: "hc", text: "Pull", done: true, dailyLogs: { "월": 10 } },
        { id: "fin-pt", pillarId: 6, div: "fin", text: "알바", done: true, dailyLogs: { "일": 56 } },
        { id: "fin-sv", pillarId: 6, div: "fin", text: "적금", done: true, dailyLogs: { "화": 2 } }
      ];
      const k = PlanController.computeWeekUnitKpi(w52Mock);
      const hcUnits = PlanController.getTaskDoneUnits(w52Mock[2]);
      const ptUnits = PlanController.getTaskDoneUnits(w52Mock[3]);
      return hcUnits === 0 && ptUnits === 0 && k.doneU === 13 && k.totalU === 28 && k.pct === 46 && k.summaryLine.includes("13/28단위 (46%)");
    });

    check("103. v10.2.6: 미래 계획 선택 끌어오기 -> 미실행 복귀 시 달성률 변동 0% & 자동 복귀", () => {
      if (!PlanController || typeof PlanController.pullFutureTaskToOptional !== "function" || typeof PlanController.returnBorrowedTask !== "function") return false;
      const st = clone();
      st.plans["2027"].cascade.weeks = {
        "2027-01-W1": [
          { id: "req-1", pillarId: 1, div: "rnd", text: "필수1", estPages: 20, done: true, doneUnits: 20, tier: "required" },
          { id: "req-2", pillarId: 1, div: "rnd", text: "필수2", estPages: 20, done: false, doneUnits: 0, tier: "required" }
        ],
        "2027-01-W2": [
          { id: "fut-1", pillarId: 1, div: "rnd", text: "미래 과제", estPages: 10, done: false, doneUnits: 0, tier: "required" }
        ]
      };
      const kBefore = PlanController.computeWeekUnitKpi(st.plans["2027"].cascade.weeks["2027-01-W1"]);
      const pulled = PlanController.pullFutureTaskToOptional(st, "2027-01-W1", "2027-01-W2", "fut-1", { skipSave: true, skipRender: true });
      const kAfterPull = PlanController.computeWeekUnitKpi(st.plans["2027"].cascade.weeks["2027-01-W1"]);
      const retOk = Boolean(pulled && PlanController.returnBorrowedTask(st, "2027-01-W1", pulled.id, { skipSave: true, skipRender: true }));
      const kAfterReturn = PlanController.computeWeekUnitKpi(st.plans["2027"].cascade.weeks["2027-01-W1"]);
      // Expired auto-return test
      const pulled2 = PlanController.pullFutureTaskToOptional(st, "2027-01-W1", "2027-01-W2", "fut-1", { skipSave: true, skipRender: true });
      const expiredCnt = PlanController.reconcileExpiredBorrowedTasks(st, "2027-01-15");
      const removedAfterExpire = Boolean(pulled2 && !st.plans["2027"].cascade.weeks["2027-01-W1"].some((x) => x && x.id === pulled2.id));
      const origStillIntact = st.plans["2027"].cascade.weeks["2027-01-W2"].some((x) => x && x.id === "fut-1" && x.done === false);
      return Boolean(pulled && pulled.tier === "optional" && pulled.borrowedFromWeek === "2027-01-W2") &&
        kBefore.pct === 50 && kAfterPull.pct === 50 && retOk && kAfterReturn.pct === 50 &&
        expiredCnt === 1 && removedAfterExpire && origStillIntact;
    });

    check("104. v10.2.6: 2027 만다라트 2026 혼입 0건 + 70% 기준 + 구간 진척률 + 팝오버 오픈", () => {
      const MR = window.HSPC.MandalaRules;
      if (!MR || typeof PlanController.openMandalaPopover !== "function") return false;
      const st = clone();
      st.dailyRecords = [{ date: "2026-12-28", market: { close: 19190 }, actuals: { healthcare: { weightKg: 68.6, proteinG: 140, carbG: 260, fatG: 70, kcal: 2300 }, infra: { totalSleepMinutes: 480, regularityScore: 80 } } }];
      st.inbodySeries = [{ date: "2026-12-28", weightKg: 68.6, muscleKg: 31.7, fatPct: 20.2 }];
      st.routineChecks = { "2026-12-28": { "hb-cardio": { done: true, updatedAt: 1 }, "hb-cheat": { done: true, updatedAt: 1 }, "hb-off": { done: true, updatedAt: 1 } } };
      st.plans["2027"].habitLogs = { "2026-12-W53": { "hb-cardio": 2, "hb-cheat": 1 } };
      st.plans["2027"].cascade.quarters.Q1 = [{ id: "q1-ir-test", pillarId: 8, div: "infra", text: "1Q 분기 실적발표", done: false }];
      const m = MR.evaluateAll(st, st.plans["2027"]);
      const noLeak26 = m["p3-6"].pct === 0 && m["p5-3"].pct === 0 && m["p5-6"].pct === 0 && m["p5-1"].pct === 0 && m["p5-2"].pct === 0 && m["p8-3"].pct === 0;
      const rangeOk = m["p4-1"].pct === Math.round(((31.7 - 31.6) / (34.0 - 31.6)) * 100) && m["p4-2"].pct === 0;
      const pop = PlanController.openMandalaPopover(4, 1, st);
      const popTxt = pop ? pop.textContent : "";
      const popOk = Boolean(pop && popTxt.includes("현재값 / 목표값") && popTxt.includes("달성 기준") && popTxt.includes("산출 공식") && popTxt.includes("연결 출처"));
      if (typeof PlanController.closeMandalaPopover === "function") PlanController.closeMandalaPopover();
      return noLeak26 && rangeOk && popOk;
    });

    // Batch 6 (v10.2.7): anchor removal, OP1/OP2 slim card, daily R&D guidance auto-sync, geminiLauncher (#105~#107)
    check("105. Batch 6: 앵커 2버튼 DOM 0건 · 앵커 문구 정리 · OP1/OP2 슬림 카드(<=96px)", () => {
      const anchorDomZero = document.querySelectorAll("#btn-hc-anchor1, #btn-hc-anchor2, .hc-anchor-row, .hc-anchor-chip").length === 0;
      const hbProt = (window.HSPC.HABIT_TRACKER_DEFS || []).find((h) => h && h.id === "hb-prot");
      const btEv = typeof window.HSPC.evaluateBioTwinLayer1 === "function" ? JSON.stringify(window.HSPC.evaluateBioTwinLayer1(clone())) : "";
      const btHtml = typeof Deps.buildBioTwinLayer1CardHtml === "function" ? Deps.buildBioTwinLayer1CardHtml(clone()) : "";
      const noAnchorTxt = (!hbProt || !String(hbProt.desc || "").includes("앵커")) && !btEv.includes("앵커") && !btHtml.includes("앵커");
      const card = $("dash-op-slim-card");
      const cardTxt = card ? String(card.textContent || "") : "";
      const rect = card ? card.getBoundingClientRect() : null;
      const heightOk = !rect || rect.height === 0 || rect.height <= 96;
      return anchorDomZero && noAnchorTxt && Boolean(card && cardTxt.includes("OP1") && cardTxt.includes("OP2")) && heightOk;
    });

    check("106. Batch 6: 일간 가이드 R&D 필수 이동/전환 시 #in-rnd-guidance 즉시 동기화 + <=2026-12-30/CLOSED 불변", () => {
      if (!PlanController || typeof PlanController.getDailyRequiredRndUnits !== "function" || typeof Deps.syncDailyRndGuidanceFromPlan !== "function") return false;
      const inp = $("in-rnd-guidance");
      const prevInpVal = inp ? inp.value : "";
      try {
        const st = clone();
        st.dailyRecords = [{ date: "2027-01-04", sessionStatus: "CLOSED", market: { close: 19000 }, actuals: { rnd: { guidancePages: 99 } } }];
        st.partialRecords = {
          "2026-12-30": { actuals: { rnd: { guidancePages: 77 } } },
          "2027-01-05": { actuals: { rnd: { guidancePages: 0 } } }
        };
        st.activeDraft = { date: "2027-01-05", dayOfWeek: "화", actuals: { rnd: { guidancePages: 0 } } };
        st.plans["2027"].cascade.weeks["2027-01-W1"] = [
          { id: "b6-req1", pillarId: 1, div: "rnd", text: "필수A", estPages: 20, done: false, dayHint: "화", tier: "required" },
          { id: "b6-opt1", pillarId: 1, div: "rnd", text: "선택B", estPages: 15, done: false, dayHint: "화", tier: "optional" },
          { id: "b6-wo1", pillarId: 3, div: "hc", text: "Push", done: false, dayHint: "화", tier: "required" }
        ];
        const initTue = PlanController.getDailyRequiredRndUnits(st, "2027-01-05");
        const initSync = Deps.syncDailyRndGuidanceFromPlan(st, "2027-01-05", { force: true, updateDom: true });
        const domAfterInit = !inp || inp.value === "20";
        // toggle optional -> required
        PlanController.toggleNodeTier(st, "2027-01-W1", "b6-opt1", { skipSave: true, skipRender: true });
        const afterTier = PlanController.getDailyRequiredRndUnits(st, "2027-01-05");
        Deps.syncDailyRndGuidanceFromPlan(st, null, { weekKey: "2027-01-W1", force: true, updateDom: true });
        const domAfterTier = !inp || inp.value === "35";
        // move b6-req1 Tue -> Wed
        st.plans["2027"].cascade.weeks["2027-01-W1"][0].dayHint = "수";
        const afterMoveTue = PlanController.getDailyRequiredRndUnits(st, "2027-01-05");
        const afterMoveWed = PlanController.getDailyRequiredRndUnits(st, "2027-01-06");
        // edit estPages + add + delete
        st.plans["2027"].cascade.weeks["2027-01-W1"][1].estPages = 22;
        const afterEdit = PlanController.getDailyRequiredRndUnits(st, "2027-01-05");
        st.plans["2027"].cascade.weeks["2027-01-W1"].push({ id: "b6-req2", pillarId: 2, div: "rnd", text: "추가C", estPages: 8, done: false, dayHint: "화", tier: "required" });
        const afterAdd = PlanController.getDailyRequiredRndUnits(st, "2027-01-05");
        PlanController.guardedDeleteWeekNode(st, "2027-01-W1", "b6-req2", { skipSave: true, skipRender: true });
        const afterDel = PlanController.getDailyRequiredRndUnits(st, "2027-01-05");
        // manual override retained on force:false, re-synced on force:true
        st.activeDraft.actuals.rnd.guidancePages = 50;
        st.activeDraft.actuals.rnd.guidanceManualOverride = true;
        Deps.syncDailyRndGuidanceFromPlan(st, "2027-01-05", { force: false, skipDom: true });
        const overrideKept = st.activeDraft.actuals.rnd.guidancePages === 50;
        Deps.syncDailyRndGuidanceFromPlan(st, null, { weekKey: "2027-01-W1", force: true, updateDom: true });
        const resynced = st.activeDraft.actuals.rnd.guidancePages === 22 && (!inp || inp.value === "22") && !st.activeDraft.actuals.rnd.guidanceManualOverride;
        // <= 2026-12-30 & CLOSED guards
        Deps.syncDailyRndGuidanceFromPlan(st, "2026-12-30", { force: true, skipDom: true });
        Deps.syncDailyRndGuidanceFromPlan(st, "2027-01-04", { force: true, skipDom: true });
        const frozenIntact = st.partialRecords["2026-12-30"].actuals.rnd.guidancePages === 77;
        const closedIntact = st.dailyRecords[0].actuals.rnd.guidancePages === 99;
        return initTue === 20 && initSync.changed && domAfterInit &&
          afterTier === 35 && domAfterTier &&
          afterMoveTue === 15 && afterMoveWed === 20 &&
          afterEdit === 22 && afterAdd === 30 && afterDel === 22 &&
          overrideKept && resynced && frozenIntact && closedIntact;
      } finally {
        if (inp) inp.value = prevInpVal;
      }
    });

    check("107. Batch 6: geminiLauncher 동기 window.open 실행 · localStorage 로드 · 코드 내 채팅 URL 0B", () => {
      const GL = window.HSPC.GeminiLauncher;
      if (!GL || typeof GL.launch !== "function") return false;
      const prevRaw = localStorage.getItem(GL.STORAGE_KEY);
      try {
        const isSyncFn = GL.launch.constructor && GL.launch.constructor.name !== "AsyncFunction";
        localStorage.removeItem(GL.STORAGE_KEY);
        const missingOpens = [];
        const missingToasts = [];
        const rMiss = GL.launch("secretary", { openImpl: (...a) => missingOpens.push(a), showToast: (m) => missingToasts.push(m) });
        const testUrl = "https://example.invalid/chat/test";
        GL.saveUrls({ secretary: testUrl });
        const events = [];
        const rOk = GL.launch("secretary", {
          state: clone(),
          clipboardWriter: (t) => events.push({ type: "copy", len: String(t || "").length }),
          openImpl: (u, target, feat) => events.push({ type: "open", u, target, feat }),
          showToast: () => {}
        });
        events.push({ type: "returned" });
        const banDomain = "gemini" + ".google.com";
        const srcTxt = GL.launch.toString() + GL.loadUrls.toString() + GL.buildPrompt.toString() + GL.renderSettingsCard.toString();
        const syncOrderOk = events.length === 3 && events[0].type === "copy" && events[0].len > 0 &&
          events[1].type === "open" && events[1].u === testUrl && events[1].target === "_blank" && events[1].feat === "noopener" &&
          events[2].type === "returned";
        return isSyncFn && rMiss.ok === false && rMiss.reason === "missing_url" && missingOpens.length === 0 && missingToasts.length === 1 &&
          rOk.ok === true && rOk.opened === true && rOk.sync === true && syncOrderOk && !srcTxt.toLowerCase().includes(banDomain);
      } finally {
        if (prevRaw === null) localStorage.removeItem(GL.STORAGE_KEY);
        else localStorage.setItem(GL.STORAGE_KEY, prevRaw);
      }
    });

    // Batch 5: CASH-ALPHA v2 lightweight card (#108~#110)
    check("108. Batch 5: CashAlpha v2 4슬롯 카드 렌더·비중 85/15/0·신호 배지·자동매매 버튼 0건", () => {
      const FB = window.HSPC.FinanceBoard;
      if (!FB || typeof FB.buildCashAlphaCard !== "function") return false;
      const html = FB.buildHtml({
        generatedAt: "2026-12-30T23:57:09+09:00",
        portfolio: { totalAssetsKrw: 1000000, cashRatioPct: 23.4, cashStatus: "green" },
        cashAlpha: {
          defensiveMode: "SAFE_ANCHOR_85_15",
          rebalanceDue: true,
          rebalanceDday: 4,
          etfSignals: { "153130.KS": "ACTIVE", "114260.KS": "ACTIVE", "411060.KS": "FALLBACK_TO_153130", "329750.KS": "FALLBACK_TO_153130" },
          dcaTier: "FULL_354",
          unlockProgressPct: 62.5,
          cashGuardrailPass: true,
          irp30PctCompliant: true,
          taxHarvestMode: "STEPUP",
          harvestWindowActive: true,
          nextAction: "2027-01-04 정기 회차 승인 대기"
        }
      }, { source: "live" });
      const hasSlots = (html.match(/class="fb-ca-slot"/g) || []).length === 4;
      const hasWeights = html.includes("153130.KS") && html.includes("85%") && html.includes("114260.KS") && html.includes("15%") && html.includes("411060.KS") && html.includes("329750.KS") && html.includes("0%");
      const hasSignals = html.includes("리밸런싱 필요 · D-4") && html.includes("풀가동") && html.includes("현금 12% 통과") && html.includes("해금 63%") && html.includes("IRP 30% 충족") && html.includes("공제 활용") && html.includes("2027-01-04 정기 회차 승인 대기");
      const caPart = html.slice(html.indexOf('id="fb-cash-alpha-card"'));
      return hasSlots && hasWeights && hasSignals && !/<button\b/i.test(caPart) && !/\bNaN\b|\bundefined\b/.test(caPart);
    });

    check("109. Batch 5: CashAlpha null-safe 폴백 & 개인금융 *_krw/avgCost/shares 스트립", () => {
      const FB = window.HSPC.FinanceBoard;
      if (!FB || typeof FB.buildCashAlphaCard !== "function" || typeof FB.extractSafeCashAlpha !== "function") return false;
      const emptyHtml = FB.buildHtml(null, { source: "cache" });
      const stressHtml = FB.buildCashAlphaCard({
        cashAlpha: {
          balance_krw: 9876543,
          avgCost: 123456,
          shares: 777,
          accountNumber: "123-45-67890",
          unlockProgressPct: NaN,
          rebalanceDday: Infinity,
          dcaTier: null,
          taxHarvestMode: 123,
          nextAction: null
        }
      });
      const safe = FB.extractSafeCashAlpha({ cashAlpha: { balance_krw: 9876543, avgCost: 123456, shares: 777 } });
      const noLeak = !/9876543|9,876,543|123456|777|123-45-67890/.test(stressHtml) && !("balance_krw" in safe) && !("avgCost" in safe) && !("shares" in safe);
      return emptyHtml.includes("데이터 동기화 대기") && emptyHtml.includes('id="fb-cash-alpha-card"') &&
        emptyHtml.includes("피드 대기") && emptyHtml.includes("대기 신호 없음") &&
        stressHtml.includes("해금 -") && !/\bNaN\b|\bInfinity\b|\bundefined\b/.test(stressHtml) && noLeak;
    });

    check("110. Batch 5: CashAlpha 카드 소스 개인 금융금액·계좌·시크릿 0B", () => {
      const FB = window.HSPC.FinanceBoard;
      if (!FB || typeof FB.buildCashAlphaCard !== "function") return false;
      const src = FB.buildCashAlphaCard.toString() + FB.extractSafeCashAlpha.toString();
      const leakRe = /6,389,590|6389590|27,302,546|27302546|3,113,284|3113284|3,060,000|3060000|3,540,000|3540000|484,904|484904|306만|311만|354만|ghp_|github_pat_|GEMINI_API_KEY|accountNumber|avgCost|\bshares\b/;
      return !leakRe.test(src) && !/04_Bus|ORCHESTRATOR|DECISION HUB/.test(src);
    });

    // v10.2.8 Plan-Fix-2: SSOT 65-unit unitWeight parity, 3-subject concurrent schedule, V15 freeze, split-unit sync (#111~#112)
    check("111. Plan-Fix-2 (v10.2.8): 65단원 unitWeight(673단위) 1:1 정합 · 3과목 전 기간 병행 · required <= 90", () => {
      const units = window.HSPC.STUDY_UNITS || [];
      const cas = window.HSPC.create2027MasterCascade();
      const meta = window.HSPC.WEEK_META_2027 || {};
      if (units.length !== 65 || !cas || !cas.weeks) return false;
      const uMap = new Map(units.map((u) => [u.id, u]));
      const reqSumById = new Map();
      const optSumById = new Map();
      let over90 = 0;
      let w08Met = 0;
      let badParallel = 0;
      Object.entries(cas.weeks).forEach(([wk, arr]) => {
        if (!meta[wk] || meta[wk].startDate <= "2026-12-30") return;
        let req = 0;
        const tracks = new Set();
        (arr || []).forEach((it) => {
          if (!it) return;
          const isOpt = it.tier === "optional";
          if (it.div === "rnd" && !isOpt) req += Number(it.estPages || 0);
          if (wk === "2027-02-W4" && Number(it.pillarId) === 2) w08Met++;
          if (it.unitId && uMap.has(it.unitId)) {
            const targetMap = isOpt ? optSumById : reqSumById;
            targetMap.set(it.unitId, (targetMap.get(it.unitId) || 0) + Number(it.estPages || 0));
            const tr = uMap.get(it.unitId).track;
            if (tr === "dyn" || tr === "phys" || tr === "fcst") tracks.add(tr);
          }
        });
        if (req > 90) over90++;
        const wn = Number((String(meta[wk].canonicalKey || "").match(/^2027-(\d{2})W$/) || [])[1] || 0);
        if (wn >= 9 && wn <= 18 && tracks.size !== 3) badParallel++;
      });
      let reqTotal = 0;
      let reqMismatch = 0;
      units.forEach((u) => {
        const s = reqSumById.get(u.id) || 0;
        reqTotal += s;
        if (s !== Number(u.unitWeight || 0)) reqMismatch++;
      });
      let optMismatch = 0;
      optSumById.forEach((s, uid) => {
        if (s !== Number((uMap.get(uid) || {}).unitWeight || 0)) optMismatch++;
      });
      const w01 = cas.weeks["2027-01-W1"] || [];
      const w02 = cas.weeks["2027-01-W2"] || [];
      const has11Split = ["sn-dyn-11", "sn-phys-11", "sn-fcst-11"].every((uid) =>
        w01.some((x) => x.unitId === uid && x.tier === "optional" && x.text.includes("(1/2)")) &&
        w02.some((x) => x.unitId === uid && x.tier === "optional" && x.text.includes("(2/2)"))
      );
      return reqTotal === 673 && reqMismatch === 0 && optMismatch === 0 && over90 === 0 && w08Met === 0 && badParallel === 0 && has11Split;
    });

    check("112. Plan-Fix-2 (v10.2.8): migratePlanMasterV15 동결 보호 + (1/2)·(2/2) 분할 단원 자동 완료·취소 연동", () => {
      const fn = window.HSPC.migratePlanMasterV15;
      if (typeof fn !== "function" || !PlanController) return false;
      const w51Orig = [{ id: "w2651-k", pillarId: 1, div: "rnd", text: "51W", estPages: 10, done: true, doneUnits: 10 }];
      const w52Orig = [{ id: "w2652-k", pillarId: 1, div: "rnd", text: "52W", estPages: 15, done: false }];
      const w53Orig = [{ id: "w2653-k", pillarId: 1, div: "rnd", text: "3.1 통치구조의 구성원리", estPages: 85, done: false, doneUnits: 29, frozen: true }];
      const st = clone();
      st.plans["2027"].planMasterVersion = 14;
      st.plans["2027"].frozenWeeks = { "2026-12-W51": JSON.parse(JSON.stringify(w51Orig)), "2026-12-W52": JSON.parse(JSON.stringify(w52Orig)) };
      st.plans["2027"].cascade.weeks["2026-12-W51"] = JSON.parse(JSON.stringify(w51Orig));
      st.plans["2027"].cascade.weeks["2026-12-W52"] = JSON.parse(JSON.stringify(w52Orig));
      st.plans["2027"].cascade.weeks["2026-12-W53"] = JSON.parse(JSON.stringify(w53Orig));
      st.plans["2027"].cascade.weeks["2027-01-W1"] = [{ id: "adopt-old32", pillarId: 1, div: "rnd", text: "3.2 국회 조직·권한·특권", estPages: 65, done: false, dispersedFrom: "2026-12-W53" }];
      st.plans["2027"].cascade.weeks["2027-03-W1"] = [
        { id: "t-split-1", pillarId: 2, div: "rnd", text: "1.2 지배방정식·규모분석 (1/2)", estPages: 7, done: false, doneUnits: 0, dayHint: "화", tier: "required", unitId: "sn-dyn-12" },
        { id: "t-split-2", pillarId: 2, div: "rnd", text: "1.2 지배방정식·규모분석 (2/2)", estPages: 7, done: false, doneUnits: 0, dayHint: "목", tier: "required", unitId: "sn-dyn-12" }
      ];
      fn(st.plans["2027"]);
      const frzOk = JSON.stringify(st.plans["2027"].cascade.weeks["2026-12-W51"]) === JSON.stringify(w51Orig) &&
        JSON.stringify(st.plans["2027"].cascade.weeks["2026-12-W52"]) === JSON.stringify(w52Orig) &&
        JSON.stringify(st.plans["2027"].cascade.weeks["2026-12-W53"]) === JSON.stringify(w53Orig);
      const w01 = st.plans["2027"].cascade.weeks["2027-01-W1"] || [];
      const old32Gone = !w01.some((x) => x && x.id === "adopt-old32") && w01.some((x) => x && x.unitId === "sn-c32" && x.estPages === 10);
      const rec = PlanController.applyProgressToCurrentWeek(st, { weekKeyOverride: "2027-03-W1", unitId: "sn-dyn-12", title: "1.2 지배방정식·규모분석", units: 14, pillarIds: [1, 2] });
      const w09 = st.plans["2027"].cascade.weeks["2027-03-W1"] || [];
      const sp1 = w09.find((x) => x && x.id === "w2703-1d2a");
      const sp2 = w09.find((x) => x && x.id === "w2703-1d2b");
      const doneOk = Boolean(rec && rec.matchedTaskDone === true && rec.doneUnits === 14 && rec.estPages === 14 && sp1 && sp1.done && sp1.doneUnits === 7 && sp2 && sp2.done && sp2.doneUnits === 7);
      PlanController.undoWeekProgress(st, rec);
      const undoOk = Boolean(sp1 && !sp1.done && sp1.doneUnits === 0 && sp2 && !sp2.done && sp2.doneUnits === 0);
      return st.plans["2027"].planMasterVersion === 15 && frzOk && old32Gone && doneOk && undoOk;
    });

    return { passed: results.filter((r) => r.pass).length, total: results.length, results };
  }

  // Optional async verification suite (real timers / Promise checks for Blueprint §3.2)
  async function runAsyncSmokeTests() {
    const Store = window.HSPC.StateStore;
    const out = [];
    const checkAsync = async (name, fn) => {
      try { out.push({ name, pass: Boolean(await fn()) }); }
      catch (e) { out.push({ name, pass: false, err: String(e && e.message || e) }); }
    };

    await checkAsync("async-70. fetchWithTimeout 50ms AbortError", async () => {
      let aborted = false;
      const slowFetch = (_u, opts) => new Promise((_res, rej) => {
        if (opts && opts.signal) opts.signal.addEventListener("abort", () => { aborted = true; rej(new Error("aborted")); });
      });
      try {
        await Store.fetchWithTimeout("https://example.invalid", {}, 50, slowFetch);
        return false;
      } catch (e) {
        return e.name === "AbortError" && aborted === true;
      }
    });

    await checkAsync("async-71. withActionLock concurrent x5 runs once", async () => {
      let count = 0;
      const btn = { disabled: false };
      const fn = () => new Promise((res) => setTimeout(() => { count += 1; res("done"); }, 20));
      await Promise.all([1, 2, 3, 4, 5].map(() => Store.withActionLock("async-lock-71", btn, fn)));
      return count === 1 && btn.disabled === false;
    });

    await checkAsync("async-75. retryWithBackoff 409x2->200 & 401 immediate stop", async () => {
      const seq409 = [409, 409, 200];
      let i1 = 0;
      const r1 = await Store.retryWithBackoff(async () => ({ status: seq409[i1++] }), { delaysMs: [1, 1, 1], sleepImpl: () => Promise.resolve() });
      let i2 = 0;
      const r2 = await Store.retryWithBackoff(async () => { i2 += 1; return { status: 401 }; }, { delaysMs: [1, 1, 1], sleepImpl: () => Promise.resolve() });
      return r1.ok === true && r1.attempts === 3 && r2.ok === false && r2.stopped === true && r2.attempts === 1 && i2 === 1;
    });

    return { passed: out.filter((x) => x.pass).length, total: out.length, results: out };
  }

  window.HSPC.SmokeTests = { run: runSelfSmokeTests, runAsync: runAsyncSmokeTests };
  window.HSPC.runSelfSmokeTests = runSelfSmokeTests;
})();
