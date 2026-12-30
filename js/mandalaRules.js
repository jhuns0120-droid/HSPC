/**
 * HSPC Corp. v10.0 — Living Mandalart 64-Cell Quantitative Auto-Evaluation Engine
 * Exposes: window.HSPC.MandalaRules
 * - Zero NaN guarantee across all 64 cells (p1-0 .. p8-7)
 * - Shared SSOT lift weight helper: computeBestLiftWeightKg(state, liftKey)
 * - Excludes warmup/incomplete/unilateral/bulgarian sets from 3대 중량 KPI
 */
window.HSPC = window.HSPC || {};

window.HSPC.MandalaRules = (function () {
  const DELOAD_WEEKS = new Set(["2027-01W", "2027-07W", "2027-14W", "2027-20W", "2027-27W", "2027-34W", "2027-40W", "2027-46W"]);
  const FULL_REST_WEEKS = new Set(["2027-08W", "2027-26W", "2027-30W", "2027-52W"]);
  const PLAN_START_DATE = "2026-12-13";
  const KBO_SEASON_START = 13;
  const KBO_SEASON_END = 44;

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return Math.max(lo, Math.min(hi, n));
  }

  function safePct(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.round(clamp(n, 0, 100));
  }

  function safeNum(v, fb) {
    const n = Number(v);
    return Number.isFinite(n) ? n : (fb || 0);
  }

  function getCanonicalWeekKey(dateStr) {
    if (window.HSPC.WeekUtils && typeof window.HSPC.WeekUtils.toCanonicalWeekKey === "function") {
      return window.HSPC.WeekUtils.toCanonicalWeekKey(dateStr);
    }
    if (window.HSPC.WeekUtils && typeof window.HSPC.WeekUtils.getWeekMetaForDate === "function") {
      const m = window.HSPC.WeekUtils.getWeekMetaForDate(dateStr);
      return `${m.year}-${String(m.weekNum).padStart(2, "0")}W`;
    }
    return "2026-52W";
  }

  function parseWeekNum(ckey) {
    const m = String(ckey || "").match(/(\d{1,2})W$/);
    return m ? parseInt(m[1], 10) : 0;
  }

  function isWarmupSet(s) {
    if (!s) return true;
    if (s.isWarmup) return true;
    const t = String(s.setType || s.type || "").toUpperCase();
    return t === "W" || t === "WARMUP";
  }

  function matchesLift(exName, liftKey) {
    const n = String(exName || "").toLowerCase().replace(/\s+/g, " ");
    if (liftKey === "latpulldown") {
      if (n.includes("one arm") || n.includes("one-arm") || n.includes("single arm") || n.includes("원암") || n.includes("한팔") || n.includes("arm pull down")) return false;
      return (n.includes("lat pull") && n.includes("down")) || n.includes("랫풀다운") || n.includes("랫 풀 다운");
    }
    if (liftKey === "bench") {
      if (n.includes("decline") || n.includes("dumbbell") || n.includes("덤벨") || n.includes("디클라인")) return false;
      return n.includes("bench press") || n.includes("벤치프레스") || n.includes("벤치 프레스");
    }
    if (liftKey === "squat") {
      if (n.includes("bulgarian") || n.includes("split") || n.includes("goblet") || n.includes("불가리안") || n.includes("스플릿") || n.includes("고블릿") || n.includes("hack")) return false;
      return n.includes("barbell squat") || n.includes("back squat") || n.includes("squat") || n.includes("스쿼트");
    }
    return false;
  }

  function computeBestLiftWeightKg(state, liftKey) {
    const history = (state && state.workout && Array.isArray(state.workout.history)) ? state.workout.history : [];
    let bestWeight = 0;
    let bestReps = 0;
    let bestDate = "";
    let bestName = "";
    let bestEst1rm = 0;

    history.forEach((sess) => {
      if (!sess || !Array.isArray(sess.exercises)) return;
      sess.exercises.forEach((ex) => {
        if (!ex || !matchesLift(ex.name, liftKey)) return;
        const sets = Array.isArray(ex.sets) ? ex.sets : [];
        sets.forEach((s) => {
          if (!s || !s.done || isWarmupSet(s)) return;
          const w = safeNum(s.weightKg !== undefined ? s.weightKg : s.kg, 0);
          const r = safeNum(s.reps, 0);
          if (w <= 0 || r <= 0) return;
          if (w > bestWeight || (w === bestWeight && r > bestReps)) {
            bestWeight = w;
            bestReps = r;
            bestDate = sess.date || "";
            bestName = ex.name || "";
            bestEst1rm = r <= 10 ? Number((w * (1 + r / 30)).toFixed(1)) : 0;
          }
        });
      });
    });

    return {
      bestWeightKg: bestWeight,
      bestReps,
      bestDate,
      bestName,
      est1rmKg: bestEst1rm
    };
  }

  function getStudyStats(state) {
    const st = (state && state.study) || {};
    const psatLogs = Array.isArray(st.psatLogs) ? st.psatLogs : [];
    const mockLogs = Array.isArray(st.mockLogs) ? st.mockLogs : [];
    const progress = (st.progress && typeof st.progress === "object") ? st.progress : {};
    const srs = (st.srs && typeof st.srs === "object") ? st.srs : {};
    const offlineChecks = (st.offlineChecks && typeof st.offlineChecks === "object") ? st.offlineChecks : {};
    const solvedConstIds = Array.isArray(st.solvedConstIds) ? st.solvedConstIds : [];
    const solvedMetIds = Array.isArray(st.solvedMetIds) ? st.solvedMetIds : [];
    return { psatLogs, mockLogs, progress, srs, offlineChecks, solvedConstIds, solvedMetIds };
  }

  function countUnitsCompleted(progress, prefix) {
    const keys = Object.keys(progress || {}).filter((k) => k.startsWith(prefix));
    return keys.filter((k) => progress[k] && (progress[k].completed || progress[k].done || safeNum(progress[k].bestScore, 0) >= 60)).length;
  }

  function getSrsHealth(srs, prefix) {
    const entries = Object.entries(srs || {}).filter(([k]) => !prefix || k.startsWith(prefix));
    if (!entries.length) return { total: 0, healthy: 0, overdue14: 0, ratio: 0 };
    const now = Date.now();
    let healthy = 0;
    let overdue14 = 0;
    entries.forEach(([, v]) => {
      if (!v) return;
      const due = safeNum(v.nextReviewMs || v.dueMs, 0);
      if (due > now - 14 * 86400000) healthy += 1;
      else overdue14 += 1;
    });
    return { total: entries.length, healthy, overdue14, ratio: entries.length ? (healthy / entries.length) : 0 };
  }

  function getRecentRecords(state, days) {
    const recs = ((state && state.dailyRecords) || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return days > 0 ? recs.slice(-days) : recs;
  }

  function getHabitChecksMap(plan) {
    const out = {};
    const mergeSrc = (src) => {
      if (!src || typeof src !== "object") return;
      Object.entries(src).forEach(([wk, obj]) => {
        if (!obj || typeof obj !== "object") return;
        out[wk] = Object.assign({}, out[wk] || {}, obj);
      });
    };
    mergeSrc(plan && plan.habitChecks);
    mergeSrc(plan && plan.habitLogs);
    return out;
  }

  function getPlanWeekKeyForRule(dateStr) {
    if (window.HSPC.PlanController && typeof window.HSPC.PlanController.getCurrentPlanWeekKey === "function") {
      return window.HSPC.PlanController.getCurrentPlanWeekKey(dateStr);
    }
    return getCanonicalWeekKey(dateStr);
  }

  function isPlanWeekKey(wk) {
    const s = String(wk || "");
    return s.startsWith("2027-") || s.startsWith("2026-12-W5");
  }

  function countHabitMatches(plan, habitId, predicate, state, routineKey) {
    const hc = getHabitChecksMap(plan);
    const byWeekVal = {};
    Object.keys(hc).filter(isPlanWeekKey).forEach((wk) => {
      if (hc[wk] && Object.prototype.hasOwnProperty.call(hc[wk], habitId)) {
        byWeekVal[wk] = hc[wk][habitId];
      }
    });
    if (routineKey && state && state.routineChecks && typeof state.routineChecks === "object") {
      const rcCounts = {};
      Object.entries(state.routineChecks).forEach(([d, obj]) => {
        if (d < PLAN_START_DATE || !obj || typeof obj !== "object") return;
        if (!Object.prototype.hasOwnProperty.call(obj, routineKey)) return;
        const wk = getPlanWeekKeyForRule(d);
        if (!isPlanWeekKey(wk)) return;
        if (!Object.prototype.hasOwnProperty.call(rcCounts, wk)) rcCounts[wk] = 0;
        if (obj[routineKey] && obj[routineKey].done) rcCounts[wk] += 1;
      });
      Object.entries(rcCounts).forEach(([wk, cnt]) => {
        byWeekVal[wk] = cnt;
      });
    }
    const weeks = Object.keys(byWeekVal);
    if (!weeks.length) return { done: 0, total: 0, pct: 0 };
    let done = 0;
    weeks.forEach((wk) => {
      const val = byWeekVal[wk];
      if (predicate ? predicate(val, wk) : Boolean(val)) done += 1;
    });
    return { done, total: weeks.length, pct: Math.round((done / weeks.length) * 100) };
  }

  function getRoutineCheckDays(state, itemId) {
    const rc = (state && state.routineChecks && typeof state.routineChecks === "object") ? state.routineChecks : {};
    const dates = Object.keys(rc).filter((d) => d >= PLAN_START_DATE && rc[d] && typeof rc[d] === "object");
    if (!dates.length) return { done: 0, total: 0, pct: 0 };
    let done = 0;
    dates.forEach((d) => {
      if (rc[d][itemId] && rc[d][itemId].done) done += 1;
    });
    return { done, total: dates.length, pct: Math.round((done / dates.length) * 100) };
  }

  function getCascadeTaskMatchPct(plan, matcher) {
    const weeks = (plan && plan.cascade && plan.cascade.weeks) || {};
    let total = 0;
    let done = 0;
    Object.entries(weeks).forEach(([wk, arr]) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((it) => {
        if (!it || !matcher(it, wk)) return;
        total += 1;
        if (it.done) done += 1;
      });
    });
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function getMediaTotals2027(state) {
    const snaps = (state && state.mediaMonthlySnapshots && typeof state.mediaMonthlySnapshots === "object") ? state.mediaMonthlySnapshots : {};
    let videos = 0;
    let views = 0;
    let maxSubs = 0;
    let adUsd = 0;
    Object.entries(snaps).forEach(([ym, s]) => {
      if (!s || ym < "2027-01" || ym > "2027-12") return;
      videos += safeNum(s.uploadsLongform, 0);
      views += safeNum(s.cumViews, 0);
      maxSubs = Math.max(maxSubs, safeNum(s.currentSubscribers, 0));
      adUsd += safeNum(s.adRevenueUsd, 0);
    });
    return { videos, views, maxSubs, adUsd };
  }

  function getMacroStats(state, plan) {
    const recs = getRecentRecords(state, 0).filter((r) => r.date >= "2027-01-01");
    const wkMap = new Map();
    recs.forEach((r) => {
      const ck = getCanonicalWeekKey(r.date);
      if (!wkMap.has(ck)) wkMap.set(ck, []);
      wkMap.get(ck).push(r);
    });
    const allWeekly = Array.from(wkMap.entries());
    const protDays = recs.filter((r) => {
      const w = safeNum(r.actuals?.healthcare?.weightKg, 68.8) || 68.8;
      return safeNum(r.actuals?.healthcare?.proteinG, 0) >= w * 1.8;
    }).length;
    const carbDays = recs.filter((r) => safeNum(r.actuals?.healthcare?.carbG, 0) >= 180).length;
    const fatDays = recs.filter((r) => {
      const k = safeNum(r.actuals?.healthcare?.kcal, 0);
      const f = safeNum(r.actuals?.healthcare?.fatG, 0);
      if (k <= 0) return false;
      const pct = ((f * 9) / k) * 100;
      return pct >= 20 && pct <= 35;
    }).length;
    return {
      totalDays: recs.length,
      protPct: recs.length ? Math.round((protDays / recs.length) * 100) : 0,
      carbPct: recs.length ? Math.round((carbDays / recs.length) * 100) : 0,
      fatPct: recs.length ? Math.round((fatDays / recs.length) * 100) : 0,
      allWeekly,
      recs
    };
  }

  function getMonthCashflowSummary(state) {
    const recs = getRecentRecords(state, 0).filter((r) => r.date >= "2027-01-01");
    const byM = new Map();
    recs.forEach((r) => {
      const ym = String(r.date).slice(0, 7);
      if (!byM.has(ym)) byM.set(ym, { income: 0, varExp: 0 });
      const b = byM.get(ym);
      b.income += safeNum(r.actuals?.finance?.income, 0);
      // depositDeltaExcluded(72만 자동적립)은 변동지출에서 완전 제외
      b.varExp += Math.max(0, safeNum(r.actuals?.finance?.expense, 0));
    });
    const months = Array.from(byM.entries()).map(([ym, v]) => ({ ym, income: v.income, varExp: v.varExp, net: v.income - v.varExp }));
    const nzPass = months.filter((m) => m.net >= 0).length;
    const netZeroPct = months.length ? Math.round((nzPass / months.length) * 100) : 0;
    return { months, netZeroPct, nzPass };
  }

  function getIntegratedCashPct(state) {
    const fin = window.HSPC.Engine && typeof window.HSPC.Engine.computeIntegratedCashGuard === "function"
      ? window.HSPC.Engine.computeIntegratedCashGuard(state)
      : null;
    if (fin && Number.isFinite(fin.cashPct)) return fin.cashPct;
    const comp = (state && state.company) || {};
    const cash = safeNum(comp.cash, 0);
    const total = cash + safeNum(comp.stockPortfolioValue, 0);
    return total > 0 ? (cash / total) * 100 : 12.0;
  }

  function statusFor(pct, isNa) {
    if (isNa) return "na";
    if (pct >= 90) return "ok";
    if (pct >= 50) return "warn";
    return "idle";
  }

  function mk(id, pctRaw, formula, actualText, targetText, detail, source, item, opts) {
    const isNa = Boolean(opts && opts.isNa);
    const hasOverride = Boolean(item && item.manualOverride);
    const pct = isNa ? 0 : safePct(hasOverride ? item.progress : pctRaw);
    return {
      id,
      pct,
      autoPct: isNa ? 0 : safePct(pctRaw),
      status: statusFor(pct, isNa),
      formula,
      actualText,
      targetText,
      detail,
      source: source || "HSPC SSOT",
      isManualOverride: hasOverride,
      isNa
    };
  }

  function evaluateAll(state, plan) {
    const out = {};
    const pObj = plan || (state && state.plans && state.plans["2027"]) || { pillars: [], cascade: { quarters: {}, months: {}, weeks: {} }, annualEvents: [] };
    const itemById = new Map();
    (pObj.pillars || []).forEach((p) => {
      (p.items || []).forEach((it, idx) => {
        if (it && it.id) itemById.set(it.id, it);
        else itemById.set(`p${p.id}-${idx}`, it);
      });
    });

    const st = getStudyStats(state);
    const media = getMediaTotals2027(state);
    const macros = getMacroStats(state, pObj);
    const cashflow = getMonthCashflowSummary(state);
    const cashPct = getIntegratedCashPct(state);
    const recs27 = macros.recs;
    const allRecs = getRecentRecords(state, 0);
    const latestRec = allRecs[allRecs.length - 1] || null;
    const latestIb = (state && state.inbodySeries && state.inbodySeries.length)
      ? state.inbodySeries.slice().sort((a, b) => a.date.localeCompare(b.date))[state.inbodySeries.length - 1]
      : null;

    // ── Pillar 1: PSAT + 헌법 (R&D) ──
    const psatAll = st.psatLogs;
    const psatTagged = psatAll.filter((l) => l && Array.isArray(l.wrongTags) && l.wrongTags.length > 0).length;
    const tagRate = psatAll.length ? (psatTagged / psatAll.length) * 100 : 0;
    const p10Pct = (Math.min(1, psatAll.length / 30) * 70) + (Math.min(1, tagRate / 95) * 30);
    out["p1-0"] = mk("p1-0", p10Pct, "세트수/30 × 70% + 오답태그율/95% × 30%", `${psatAll.length}세트 · 태그 ${Math.round(tagRate)}%`, "30세트 · 95%+", "PSAT 17~26년 전수 풀이 및 12종 오답태그 기록률", "study.psatLogs", itemById.get("p1-0"));

    const evalPsatSub = (id, subjKey, label) => {
      const sub = psatAll.filter((l) => l && (l.subject === subjKey || String(l.subject || "").includes(label)));
      const rec3 = sub.slice(-3);
      const avg3 = rec3.length ? rec3.reduce((s, x) => s + safeNum(x.score, 0), 0) / rec3.length : 0;
      const pct = Math.min(1, sub.length / 10) * 50 + Math.min(1, avg3 / 80) * 50;
      out[id] = mk(id, pct, "세트/10 × 50% + 최근3평균/80 × 50%", `${sub.length}세트 · 평균 ${Math.round(avg3)}점`, "10세트 · 80점+", `${label} 세트 누적 및 최근 3세트 평균 성적`, "study.psatLogs", itemById.get(id));
    };
    evalPsatSub("p1-1", "lang", "언어논리");
    evalPsatSub("p1-2", "data", "자료해석");
    evalPsatSub("p1-3", "situ", "상황판단");

    const cDone = countUnitsCompleted(st.progress, "sn-c");
    const cSolved = st.solvedConstIds.length;
    out["p1-4"] = mk("p1-4", Math.min(1, cDone / 15) * 50 + Math.min(1, cSolved / 250) * 50, "15단원/15 × 50% + 250문항/250 × 50%", `${cDone}/15단원 · ${cSolved}/250문항`, "15단원 · 250문항", "헌법 1회독 완료율 및 기출 250문항 풀이", "study.progress / solvedConstIds", itemById.get("p1-4"));

    const cMocks = st.mockLogs.filter((m) => m && String(m.type || m.subject || "").includes("헌법"));
    const last5 = cMocks.slice(-5);
    const avg5 = last5.length ? last5.reduce((s, x) => s + safeNum(x.score, 0), 0) / last5.length : 0;
    const min5 = last5.length ? Math.min(...last5.map((x) => safeNum(x.score, 0))) : 0;
    const p15Pct = Math.min(1, cMocks.length / 10) * 40 + Math.min(1, avg5 / 80) * 35 + (min5 >= 68 ? 25 : (min5 / 68) * 25);
    out["p1-5"] = mk("p1-5", p15Pct, "모의/10 × 40% + 평균/80 × 35% + 최저/68 × 25%", `${cMocks.length}회 · 평균 ${Math.round(avg5)} · 최저 ${Math.round(min5)}`, "10회 · 평균80 · 최저68", "헌법 25분 실전 모의 방어력", "study.mockLogs", itemById.get("p1-5"));

    const latestUnit = st.progress["sn-c-latest"] || {};
    const latReads = safeNum(latestUnit.readCount || (latestUnit.completed ? 1 : 0), 0);
    const latOx = safeNum(latestUnit.bestScore, 0);
    out["p1-6"] = mk("p1-6", Math.min(1, latReads / 2) * 50 + Math.min(1, latOx / 90) * 50, "회독/2 × 50% + OX점수/90 × 50%", `${latReads}회독 · 최고 ${Math.round(latOx)}%`, "2회독 · 90%+", "최신판례(sn-c-latest) 회독 및 OX 정답률", "study.progress[sn-c-latest]", itemById.get("p1-6"));

    const balRev = getCascadeTaskMatchPct(pObj, (it, wk) => (wk.startsWith("2027-03") || wk.startsWith("2027-04") || wk.startsWith("2027-05")) && String(it.text || "").includes("순환복습"));
    const julBal = getCascadeTaskMatchPct(pObj, (it, wk) => (wk === "2027-07-W1" || wk === "2027-07-W2") && String(it.text || "").includes("70%"));
    const balHab = countHabitMatches(pObj, "hb-bal", (v) => Boolean(v), state, "hb-bal");
    const balBase = (balRev.total ? balRev.pct * 0.6 : 0) + (julBal.total ? julBal.pct * 0.4 : 0);
    const balPct = balHab.total > 0 ? (balBase * 0.8 + balHab.pct * 0.2) : balBase;
    out["p1-7"] = mk("p1-7", balPct, "순환복습·7월 병행 80% + hb-bal 주간점검 20%", `순환 ${balRev.done}/${balRev.total} · 7월 ${julBal.done}/${julBal.total} · 점검 ${balHab.done}/${balHab.total}주`, "순환 90%+ · 주간점검 100%", "1차·2차 병행 밸런스 및 순환복습 이행 (hb-bal 연동)", "cascade.weeks / routineChecks", itemById.get("p1-7"));

    // ── Pillar 2: 기상학 (R&D) ──
    const dynDone = countUnitsCompleted(st.progress, "sn-dyn-");
    const dynSrs = getSrsHealth(st.srs, "sn-dyn-");
    out["p2-0"] = mk("p2-0", Math.min(1, dynDone / 15) * 60 + dynSrs.ratio * 40, "역학 15단원 60% + SRS 건강도 40%", `${dynDone}/15단원 · SRS ${Math.round(dynSrs.ratio * 100)}%`, "15단원 · SRS 80%+", "기상역학 단권화 회독 및 복습 유지", "study.progress / srs", itemById.get("p2-0"));

    const fcstDone = countUnitsCompleted(st.progress, "sn-fcst-");
    const allSolvedMet = Array.from(new Set([...(Array.isArray(state?.study?.solvedPastIds) ? state.study.solvedPastIds : []), ...st.solvedMetIds]));
    const rubScoresMap = (state && state.study && state.study.essayRubricScores && typeof state.study.essayRubricScores === "object") ? state.study.essayRubricScores : {};
    const w5Solved = allSolvedMet.filter((id) => /-5W-/i.test(String(id))).length;
    const w5RubVals = Object.entries(rubScoresMap).filter(([k, v]) => /-5W-/i.test(String(k)) && v && Number.isFinite(Number(v.score))).map(([, v]) => Number(v.score));
    const w5RubAvg = w5RubVals.length ? (w5RubVals.reduce((s, x) => s + x, 0) / w5RubVals.length) : 0;
    out["p2-1"] = mk("p2-1", Math.min(1, fcstDone / 21) * 60 + Math.min(1, w5Solved / 60) * 25 + Math.min(1, w5RubAvg / 3.0) * 15, "일기분석 21단원 60% + M2 5W(60문항) 25% + 루브릭3.0 15%", `${fcstDone}/21단원 · 5W ${w5Solved}/60${w5RubVals.length ? ` · 루브릭 ${w5RubAvg.toFixed(1)}` : ""}`, "21단원 · 5W 60문항 · 3.0+", "일기분석 21단원 및 level5_M2 5W(60문항) 풀이·루브릭 진척", "study.progress / solvedPastIds / essayRubricScores", itemById.get("p2-1"));

    const physDone = countUnitsCompleted(st.progress, "sn-phys-");
    const physSrs = getSrsHealth(st.srs, "sn-phys-");
    out["p2-2"] = mk("p2-2", Math.min(1, physDone / 13) * 60 + physSrs.ratio * 40, "물리 13단원 60% + SRS 건강도 40%", `${physDone}/13단원 · SRS ${Math.round(physSrs.ratio * 100)}%`, "13단원 · SRS 80%+", "물리기상학 13단원 및 SRS 복습", "study.progress / srs", itemById.get("p2-2"));

    const met5 = st.solvedMetIds.filter((id) => String(id).includes("-5-")).length;
    const w2Mocks = st.mockLogs.filter((m) => m && String(m.type || "").includes("2차"));
    const rubAvg = w2Mocks.length ? w2Mocks.reduce((s, x) => s + safeNum(x.rubricScore, 0), 0) / w2Mocks.length : 0;
    out["p2-3"] = mk("p2-3", Math.min(1, met5 / 225) * 40 + Math.min(1, w2Mocks.length / 12) * 35 + Math.min(1, rubAvg / 3.2) * 25, "5급225 40% + 120분백지12회 35% + 루브릭3.2 25%", `${met5}/225문항 · 백지 ${w2Mocks.length}/12 · ${rubAvg.toFixed(1)}`, "80%+ · 12회 · 3.2+", "5급 기출 서술형 현출 및 백지답안 루브릭", "study.solvedMetIds / mockLogs", itemById.get("p2-3"));

    const met7 = st.solvedMetIds.filter((id) => String(id).includes("-7-")).length;
    const met9 = st.solvedMetIds.filter((id) => String(id).includes("-9-")).length;
    const metT = allSolvedMet.filter((id) => /-(TD|TW|TP|TA|T)-/i.test(String(id))).length;
    const tRubVals = Object.entries(rubScoresMap).filter(([k, v]) => /-(TD|TW|TP|TA|T)-/i.test(String(k)) && v && Number.isFinite(Number(v.score))).map(([, v]) => Number(v.score));
    const tRubAvg = tRubVals.length ? (tRubVals.reduce((s, x) => s + x, 0) / tRubVals.length) : 0;
    const tTarget = Math.ceil(157 * 0.8);
    out["p2-4"] = mk("p2-4", (met7 / (555 * 0.9)) * 100, "7급 소거문항 / (555×0.9)", `${met7}/555문항`, "≥90% (500문항+)", "7급 기상직 기출 소거율", "study.solvedMetIds", itemById.get("p2-4"));
    out["p2-5"] = mk("p2-5", (met9 / (680 * 0.7)) * 100, "9급 취약드릴 / (680×0.7)", `${met9}/680문항`, "≥70% (476문항+)", "9급 기상직 기출 풀이율", "study.solvedMetIds", itemById.get("p2-5"));
    out["p2-6"] = mk("p2-6", Math.min(1, metT / tTarget) * 75 + Math.min(1, tRubAvg / 3.0) * 25, "임용 157문항(80%) 75% + 루브릭 3.0 25%", `${metT}/157문항${tRubVals.length ? ` · 루브릭 ${tRubAvg.toFixed(1)}` : ""}`, `${tTarget}/157문항(80%) · 3.0+`, "임용 대기과학 157문항(TD·TW·TP·TA) 실측 풀이 및 루브릭", "study.solvedPastIds / essayRubricScores", itemById.get("p2-6"));

    const allSrs = getSrsHealth(st.srs, "");
    const overdueBonus = allSrs.total > 0 && allSrs.overdue14 === 0 ? 50 : Math.max(0, 50 - allSrs.overdue14 * 5);
    const drillCnt = st.mockLogs.filter((m) => m && String(m.type || "").includes("취약")).length;
    out["p2-7"] = mk("p2-7", overdueBonus + Math.min(50, (drillCnt / 10) * 50), "SRS지연0 50% + 취약드릴/10 50%", `지연 ${allSrs.overdue14}건 · 드릴 ${drillCnt}/10회`, "지연 0 · 10회+", "SRS 복습 건강도 및 취약유형 보강", "study.srs / mockLogs", itemById.get("p2-7"));

    // ── Pillar 3: 운동 (헬스케어) ──
    const lat = computeBestLiftWeightKg(state, "latpulldown");
    const bench = computeBestLiftWeightKg(state, "bench");
    const squat = computeBestLiftWeightKg(state, "squat");
    out["p3-0"] = mk("p3-0", (lat.bestWeightKg / 120) * 100, "bestWeightKg / 120 × 100 (워밍업·원암 제외)", lat.bestWeightKg ? `${lat.bestWeightKg}kg × ${lat.bestReps}회${lat.est1rmKg ? ` (참고1RM ${lat.est1rmKg}kg)` : ""}` : "실수행 기록 없음", "120kg", lat.bestDate ? `최고 기록일 ${lat.bestDate} (${lat.bestName})` : "양측 Lat Pull Down 실수행 최고 중량 기준", "workout.history", itemById.get("p3-0"));
    out["p3-1"] = mk("p3-1", (bench.bestWeightKg / 90) * 100, "bestWeightKg / 90 × 100 (워밍업·인클라인 제외)", bench.bestWeightKg ? `${bench.bestWeightKg}kg × ${bench.bestReps}회${bench.est1rmKg ? ` (참고1RM ${bench.est1rmKg}kg)` : ""}` : "실수행 기록 없음", "90kg", bench.bestDate ? `최고 기록일 ${bench.bestDate} (${bench.bestName})` : "Flat Bench Press 실수행 최고 중량 기준", "workout.history", itemById.get("p3-1"));
    out["p3-2"] = mk("p3-2", (squat.bestWeightKg / 130) * 100, "bestWeightKg / 130 × 100 (워밍업·불가리안 제외)", squat.bestWeightKg ? `${squat.bestWeightKg}kg × ${squat.bestReps}회${squat.est1rmKg ? ` (참고1RM ${squat.est1rmKg}kg)` : ""}` : "실수행 기록 없음", "130kg", squat.bestDate ? `최고 기록일 ${squat.bestDate} (${squat.bestName})` : "Barbell Squat 실수행 최고 중량 기준", "workout.history", itemById.get("p3-2"));

    const evalCycle = (id, label, cycleNums) => {
      const metaMap = window.HSPC.WEEK_META_2027 || {};
      const targetWeeks = Object.values(metaMap).filter((wm) => wm && cycleNums.includes(wm.workoutCycle) && !wm.isDeload && !wm.isFullRest);
      let okW = 0;
      let evalW = 0;
      const byWk = new Map(macros.allWeekly);
      targetWeeks.forEach((wm) => {
        const wRecs = byWk.get(wm.canonicalKey);
        if (!wRecs || !wRecs.length) return;
        evalW += 1;
        const woDays = wRecs.filter((r) => r.actuals?.healthcare?.workedOut).length;
        const vol = wRecs.reduce((s, r) => s + safeNum(r.actuals?.healthcare?.volumeKg, 0), 0);
        if (woDays >= 5 && vol >= 54000) okW += 1;
      });
      const pct = evalW ? (okW / evalW) * 100 : 0;
      out[id] = mk(id, pct, "본운동 주간 중 (주5회 & 볼륨≥54,000kg) 충족률", evalW ? `${okW}/${evalW}주 충족` : `대상 ${targetWeeks.length}주 대기`, "100%", `${label} 본운동 주차 볼륨/빈도 충족률`, "dailyRecords.healthcare", itemById.get(id));
    };
    evalCycle("p3-3", "Push(3,6)", [3, 6]);
    evalCycle("p3-4", "Hold(1,4,7)", [1, 4, 7]);
    evalCycle("p3-5", "Recovery(2,5,8)", [2, 5, 8]);

    const cardio = countHabitMatches(pObj, "hb-cardio", (v) => safeNum(v, 0) > 0, state, "hb-cardio");
    out["p3-6"] = mk("p3-6", cardio.pct, "hb-cardio 주간 기록 충족률 (routineChecks SSOT)", `${cardio.done}/${cardio.total}주`, "주 1~5회 꾸준히", "주간 유산소 수행 습관 누적", "routineChecks / habitLogs[hb-cardio]", itemById.get("p3-6"));

    const deloadCompliance = (() => {
      let ok = 0;
      let tot = 0;
      macros.allWeekly.forEach(([ck, wRecs]) => {
        if (!DELOAD_WEEKS.has(ck)) return;
        tot += 1;
        const vol = wRecs.reduce((s, r) => s + safeNum(r.actuals?.healthcare?.volumeKg, 0), 0);
        if (vol > 0 && vol <= 42000) ok += 1;
      });
      return tot ? (ok / tot) * 100 : 0;
    })();
    const sAm = getRoutineCheckDays(state, "supp_am");
    const sBrk = getRoutineCheckDays(state, "supp_brk");
    const sPm = getRoutineCheckDays(state, "supp_pm");
    const suppPct = (sAm.pct + sBrk.pct + sPm.pct) / 3;
    const injuries = safeNum(state && state.workout && state.workout.injuryCount, 0);
    const injPct = injuries === 0 ? 100 : Math.max(0, 100 - injuries * 30);
    out["p3-7"] = mk("p3-7", deloadCompliance * 0.4 + suppPct * 0.4 + injPct * 0.2, "디로딩 40% + 영양제3종 40% + 무부상 20%", `디로딩 ${Math.round(deloadCompliance)}% · 영양제 ${Math.round(suppPct)}% · 부상 ${injuries}건`, "100%", "회복·영양제·부상 예방 종합 점수", "routineChecks / dailyRecords", itemById.get("p3-7"));

    // ── Pillar 4: 식단 (헬스케어) ──
    const curW = latestIb ? safeNum(latestIb.weightKg, 0) : safeNum(latestRec?.actuals?.healthcare?.weightKg, 0);
    const curM = latestIb ? safeNum(latestIb.muscleKg, 0) : 0;
    const curF = latestIb ? safeNum(latestIb.fatPct, 0) : 0;
    const weighChk = getRoutineCheckDays(state, "wake_weigh");
    out["p4-0"] = mk("p4-0", curW ? (curW / 75) * 100 : 0, "최근 체중 / 75kg × 100", curW ? `${curW.toFixed(1)}kg` : "미측정", "75.0kg", `인바디/일간 SSOT 체중${weighChk.total ? ` · 측정루틴 ${weighChk.done}/${weighChk.total}일 (${weighChk.pct}%)` : ""}`, "inbodySeries / dailyRecords / routineChecks", itemById.get("p4-0"));
    out["p4-1"] = mk("p4-1", curM ? (curM / 34) * 100 : 0, "골격근량 / 34kg × 100", curM ? `${curM.toFixed(1)}kg` : "미측정", "34.0kg", "인바디 SSOT 골격근량", "inbodySeries", itemById.get("p4-1"));
    const fatPctVal = curF ? (curF <= 16 ? 100 : Math.max(0, ((25 - curF) / (25 - 16)) * 100)) : 0;
    out["p4-2"] = mk("p4-2", fatPctVal, "25%→16% 선형 진행률", curF ? `${curF.toFixed(1)}%` : "미측정", "16.0%", "인바디 SSOT 체지방률 목표", "inbodySeries", itemById.get("p4-2"));

    const macroAvg = (macros.protPct + macros.carbPct + macros.fatPct) / 3;
    const bulkMs = getCascadeTaskMatchPct(pObj, (it) => String(it.text || "").includes("벌크업"));
    const dietMs = getCascadeTaskMatchPct(pObj, (it) => String(it.text || "").includes("다이어트"));
    out["p4-3"] = mk("p4-3", (bulkMs.pct * 0.5) + (macroAvg * 0.5), "벌크업 마일스톤 50% + 식단준수 50%", `마일스톤 ${bulkMs.pct}% · 식단 ${Math.round(macroAvg)}%`, "100%", "상반기 벌크업(75kg·근육34kg)", "cascade / dailyRecords", itemById.get("p4-3"));
    out["p4-4"] = mk("p4-4", (dietMs.pct * 0.5) + (macroAvg * 0.5), "다이어트 마일스톤 50% + 식단준수 50%", `마일스톤 ${dietMs.pct}% · 식단 ${Math.round(macroAvg)}%`, "100%", "하반기 다이어트(체지방16%)", "cascade / dailyRecords", itemById.get("p4-4"));
    out["p4-5"] = mk("p4-5", macros.carbPct, "탄수화물≥180g 일수 비율", `${macros.carbPct}%`, "80%+", "일간 탄수화물 달성률 (hb-carb 1:1)", "dailyRecords.healthcare", itemById.get("p4-5"));
    out["p4-6"] = mk("p4-6", macros.protPct, "단백질≥체중×1.8g 일수 비율", `${macros.protPct}%`, "90%+", "일간 단백질 달성률 (hb-prot 1:1)", "dailyRecords.healthcare", itemById.get("p4-6"));
    out["p4-7"] = mk("p4-7", macros.fatPct, "지방 비중 20~35% 일수 비율", `${macros.fatPct}%`, "85%+", "일간 지방 적정 비중 (hb-fat 1:1)", "dailyRecords.healthcare", itemById.get("p4-7"));

    // ── Pillar 5: 휴식 (경영지원 — 잔여 8셀 완결) ──
    const wakeChk = getRoutineCheckDays(state, "wake_bed");
    const wakeTimeOk = recs27.filter((r) => {
      const wt = String(r.actuals?.infra?.wakeTime || "");
      const m = wt.match(/^(\d{1,2}):(\d{2})$/);
      if (!m) return false;
      const mins = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
      return mins >= 375 && mins <= 495; // 06:15~08:15
    }).length;
    const wakePct = wakeChk.total > 0 ? wakeChk.pct : (recs27.length ? (wakeTimeOk / recs27.length) * 100 : 0);
    out["p5-0"] = mk("p5-0", wakePct, "기상 루틴(07~08시) 또는 06:15~08:15 기상일 비율", `${Math.round(wakePct)}%`, "85%+", "기상시각 고정 (hb-wake)", "routineChecks / dailyRecords", itemById.get("p5-0"));

    const rec30 = allRecs.slice(-30);
    const avgReg = rec30.length ? rec30.reduce((s, r) => s + safeNum(r.actuals?.infra?.regularityScore, 0), 0) / rec30.length : 0;
    out["p5-1"] = mk("p5-1", (avgReg / 70) * 100, "최근 30일 평균 regularityScore / 70 × 100", `${Math.round(avgReg)}점`, "70점+", "수면 규칙성 방어력", "dailyRecords.infra", itemById.get("p5-1"));

    const slpOk = recs27.filter((r) => {
      const m = safeNum(r.actuals?.infra?.totalSleepMinutes, 0);
      return m >= 420 && m <= 540;
    }).length;
    const slpPct = recs27.length ? (slpOk / recs27.length) * 100 : 0;
    out["p5-2"] = mk("p5-2", slpPct, "420~540분(7~9h) 충족일 비율", `${slpOk}/${recs27.length}일 (${Math.round(slpPct)}%)`, "85%+", "최적 수면시간 유지", "dailyRecords.infra", itemById.get("p5-2"));

    const cheatHab = countHabitMatches(pObj, "hb-cheat", (v) => Boolean(v), state, "hb-cheat");
    const bingeCnt = recs27.filter((r) => safeNum(r.actuals?.healthcare?.kcal, 0) > 3500).length;
    const mCount = Math.max(1, new Set(recs27.map((r) => r.date.slice(0, 7))).size);
    const bingePenalty = bingeCnt > mCount ? Math.min(50, (bingeCnt - mCount) * 15) : 0;
    out["p5-3"] = mk("p5-3", Math.max(0, (cheatHab.total ? cheatHab.pct : 0) - bingePenalty), "리피드 준수율 - 비계획(>3,500kcal) 초과 페널티", `준수 ${cheatHab.pct}% (${cheatHab.done}/${cheatHab.total}주) · 과식 ${bingeCnt}일`, "월 과식 ≤1회", "계획된 리피드/치팅 데이 관리", "routineChecks / habitLogs / healthcare", itemById.get("p5-3"));

    out["p5-4"] = mk("p5-4", deloadCompliance, "디로딩 8주(1,7,14,20,27,34,40,46W) 65~70% 준수율", `${Math.round(deloadCompliance)}%`, "100%", "계획된 디로딩 볼륨 제어", "dailyRecords.healthcare", itemById.get("p5-4"));

    const restStat = (() => {
      let ok = 0;
      let tot = 0;
      macros.allWeekly.forEach(([ck, wRecs]) => {
        if (!FULL_REST_WEEKS.has(ck)) return;
        tot += 1;
        const vol = wRecs.reduce((s, r) => s + safeNum(r.actuals?.healthcare?.volumeKg, 0), 0);
        if (vol === 0) ok += 1;
      });
      return { ok, tot, pct: tot ? (ok / tot) * 100 : 0 };
    })();
    out["p5-5"] = mk("p5-5", restStat.pct, "완전휴식 4주(8,26,30,52W) 운동 0kg 준수율", restStat.tot ? `${restStat.ok}/${restStat.tot}주` : "도래 전 대기", "100%", "완전휴식주간 준수", "dailyRecords.healthcare", itemById.get("p5-5"));

    const offMap = (state && state.offDays && typeof state.offDays === "object") ? state.offDays : {};
    const offByW = new Map();
    Object.entries(offMap).forEach(([d, v]) => {
      if (!v || !v.enabled || d < PLAN_START_DATE) return;
      const ck = getPlanWeekKeyForRule(d);
      offByW.set(ck, (offByW.get(ck) || 0) + 1);
    });
    const offWeeksOk = Array.from(offByW.values()).filter((cnt) => cnt === 1).length;
    const offHab = countHabitMatches(pObj, "hb-off", (v) => Boolean(v), state, "hb-off");
    const offPct = offByW.size > 0 ? Math.round((offWeeksOk / Math.max(1, offByW.size)) * 100) : offHab.pct;
    out["p5-6"] = mk("p5-6", offPct, "주 1회 공부 Off-day 적정 사용 주수 비율", `${offByW.size ? `${offWeeksOk}/${offByW.size}주` : `${offHab.done}/${offHab.total}주`}`, "주 1회 적정", "hb-off ↔ offDays 1:1 양방향 연동", "state.offDays / routineChecks", itemById.get("p5-6"));

    const travelEvs = (state.customEvents || []).concat(pObj.annualEvents || []).filter((e) => e && e.category === "travel");
    const todayStr = window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : "2026-12-26";
    const travelDone = travelEvs.filter((e) => (e.endDate || e.date || "") <= todayStr || e.done).length;
    out["p5-7"] = mk("p5-7", travelEvs.length ? (travelDone / travelEvs.length) * 100 : 0, "category=travel 일정 완료율", travelEvs.length ? `${travelDone}/${travelEvs.length}건` : "등록 일정 0건", "연 1~2회", "캘린더 여행 일정 실행률", "customEvents / annualEvents", itemById.get("p5-7"));

    // ── Pillar 6: 자산 (자산관리) ──
    out["p6-0"] = mk("p6-0", cashflow.netZeroPct, "월간 Net-Zero 통과율 (72만 적립 depositDeltaExcluded 제외)", cashflow.months.length ? `${cashflow.nzPass}/${cashflow.months.length}월` : "집계 대기", "100%", "변동현금흐름 ≥ 0 방어", "dailyRecords.finance", itemById.get("p6-0"));

    const deficitOk = cashflow.months.every((m) => m.net >= 0 || safeNum(state?.financeMeta?.rewardSpentByMonth?.[m.ym], 0) === 0);
    out["p6-1"] = mk("p6-1", deficitOk && cashflow.months.length ? 100 : (deficitOk ? 50 : 0), "적자 월 리워드 0원 & 누적잉여 30% 이하", deficitOk ? "준수 중" : "초과 주의", "적자 월 0원 · ≤30%", "보상 소비 규율", "dailyRecords.finance", itemById.get("p6-1"));

    const dcaMs = getCascadeTaskMatchPct(pObj, (it, wk) => wk.startsWith("2027-") && String(it.text || "").toLowerCase().includes("dca"));
    const ledgerSync = getRoutineCheckDays(state, "wake_data");
    const cashGuardOk = cashPct >= 12.0;
    const rawP62 = (dcaMs.pct * 0.5) + (ledgerSync.pct * 0.25) + (cashGuardOk ? 25 : 0);
    const cappedP62 = cashGuardOk ? rawP62 : Math.min(50, rawP62);
    out["p6-2"] = mk("p6-2", cappedP62, "DCA 50% + 장부동기화 25% + 현금가드 25% (현금<12% 시 50% 캡)", `현금 ${cashPct.toFixed(1)}% · DCA ${dcaMs.pct}%`, "현금 ≥12.0% · 100%", cashGuardOk ? "포트폴리오 규율 양호" : "통합현금 12% 미달로 50% 캡 적용 중", "company / routineChecks", itemById.get("p6-2"));

    const snap26 = state && state.fy2026ClosingSnapshot;
    const baseEquity = snap26 ? safeNum(snap26.stockPortfolioValue, 0) : 0;
    const ytdGain = recs27.reduce((s, r) => s + safeNum(r.actuals?.finance?.stockDelta, 0), 0);
    const ytdPct = baseEquity > 0 ? (ytdGain / baseEquity) * 100 : 0;
    out["p6-3"] = mk("p6-3", clamp((ytdPct / 7) * 100, 0, 100), "clamp(0, 100, ytdReturnPct / 7% × 100)", baseEquity > 0 ? `${ytdPct >= 0 ? "+" : ""}${ytdPct.toFixed(2)}%` : "FY2026 결산 잠금 전", "+7.0%", "fy2026ClosingSnapshot 기준 YTD 주식 수익률", "fy2026ClosingSnapshot / finance", itemById.get("p6-3"));

    const savMs = getCascadeTaskMatchPct(pObj, (it, wk) => wk.startsWith("2027-") && String(it.text || "").includes("적금+청약"));
    out["p6-4"] = mk("p6-4", savMs.pct, "매월 22일 청년도약계좌 70만 납입률", `${savMs.done}/${savMs.total}월`, "12/12월", "청년도약계좌 자동적립", "cascade.weeks / savingsAccounts", itemById.get("p6-4"));
    out["p6-5"] = mk("p6-5", savMs.pct, "매월 22일 주택청약 2만 납입률", `${savMs.done}/${savMs.total}월`, "12/12월", "주택청약 자동적립", "cascade.weeks / savingsAccounts", itemById.get("p6-5"));

    const macroMs = getCascadeTaskMatchPct(pObj, (it, wk) => wk.startsWith("2027-") && (String(it.text || "").includes("FOMC") || String(it.text || "").includes("금통위")));
    out["p6-6"] = mk("p6-6", macroMs.pct, "FOMC 8회 + 금통위 8회 점검 완료율", `${macroMs.done}/${macroMs.total}회`, "16/16회", "주요 매크로 통화정책 점검", "cascade.weeks", itemById.get("p6-6"));

    const scrMs = getCascadeTaskMatchPct(pObj, (it, wk) => wk.startsWith("2027-") && (String(it.text || "").includes("주도주") || String(it.text || "").includes("스크리닝")));
    out["p6-7"] = mk("p6-7", scrMs.pct, "월 1회 주도주 스크리닝 완료율", `${scrMs.done}/${scrMs.total}월`, "12/12월", "시장 주도주 분석", "cascade.weeks", itemById.get("p6-7"));

    // ── Pillar 7: 신야적지 (미디어) ──
    out["p7-0"] = mk("p7-0", (media.videos / 20) * 100, "2027 월간 스냅샷 롱폼 합 / 20편", `${media.videos} / 20편`, "20편", "mediaMonthlySnapshots 연간 업로드 합계", "mediaMonthlySnapshots", itemById.get("p7-0"));

    const curWeekNum = parseWeekNum(getCanonicalWeekKey(todayStr));
    const isKboSeason = curWeekNum >= KBO_SEASON_START && curWeekNum <= KBO_SEASON_END;
    const kboMs = getCascadeTaskMatchPct(pObj, (it, wk) => wk.startsWith("2027-") && String(it.text || "").includes("경기결과"));
    out["p7-1"] = mk("p7-1", kboMs.pct, "KBO 정규시즌(13W~44W) 주간 체크율", isKboSeason ? `${kboMs.done}/${kboMs.total}주` : "비시즌 (N/A)", "정규시즌 100%", isKboSeason ? "시즌 중 경기결과 콘텐츠 업로드" : "KBO 비시즌 기간 자동 면제", "cascade.weeks", itemById.get("p7-1"), { isNa: !isKboSeason });

    out["p7-2"] = mk("p7-2", (media.views / 1000000) * 100, "누적 조회수 / 1,000,000 × 100", `${media.views.toLocaleString()}회`, "1,000,000회", "2027 연간 누적 조회수", "mediaMonthlySnapshots", itemById.get("p7-2"));
    out["p7-3"] = mk("p7-3", (media.adUsd / 300) * 100, "애드센스 수익 합 / $300 × 100", `$${media.adUsd.toFixed(1)}`, "$300", "2027 연간 광고 수익", "mediaMonthlySnapshots", itemById.get("p7-3"));
    out["p7-4"] = mk("p7-4", (media.maxSubs / 10000) * 100, "최신 구독자 수 / 10,000 × 100", `${media.maxSubs.toLocaleString()}명`, "10,000명", "신야적지 구독자 목표", "mediaMonthlySnapshots", itemById.get("p7-4"));

    const shortsMs = getCascadeTaskMatchPct(pObj, (it) => String(it.text || "").toLowerCase().includes("shorts"));
    const pilotMs = getCascadeTaskMatchPct(pObj, (it) => String(it.text || "").includes("신규컨텐츠") || String(it.text || "").includes("파일럿"));
    const stdMs = getCascadeTaskMatchPct(pObj, (it) => String(it.text || "").includes("표준") || String(it.text || "").includes("v2.2") || String(it.text || "").includes("IP"));
    out["p7-5"] = mk("p7-5", shortsMs.pct, "Shorts 3단계 게이트 완료율", `${shortsMs.done}/${shortsMs.total}건`, "3단계 완료", "Shorts 제작/검증/반영", "cascade.weeks", itemById.get("p7-5"));
    out["p7-6"] = mk("p7-6", pilotMs.pct, "신규컨텐츠 파일럿 2종 완료율", `${pilotMs.done}/${pilotMs.total}건`, "2종 완료", "채널 다변화 파일럿", "cascade.weeks", itemById.get("p7-6"));
    const bedMedia = getRoutineCheckDays(state, "bed_media");
    const p77Pct = bedMedia.total > 0 ? (stdMs.total > 0 ? (stdMs.pct * 0.5 + bedMedia.pct * 0.5) : bedMedia.pct) : stdMs.pct;
    out["p7-7"] = mk("p7-7", p77Pct, "v2.2 표준 준수율 + 미디어 슬롯(bed_media) 루틴 체크", `${stdMs.done}/${stdMs.total}건 · 슬롯 ${bedMedia.done}/${bedMedia.total}일`, "100%", "IP·정체성 표준 준수 및 미디어 작업 루틴", "cascade.weeks / routineChecks", itemById.get("p7-7"));

    // ── Pillar 8: 계획 (경영지원 — 잔여 8셀 완결) ──
    const allWeekTasks = Object.entries((pObj.cascade && pObj.cascade.weeks) || {})
      .filter(([wk]) => wk.startsWith("2027-"))
      .reduce((acc, [, arr]) => acc.concat(Array.isArray(arr) ? arr : []), []);
    const boardDone = allWeekTasks.filter((t) => t && t.done).length;
    const boardPct = allWeekTasks.length ? (boardDone / allWeekTasks.length) * 100 : 0;
    const bedPlan = getRoutineCheckDays(state, "bed_plan");
    out["p8-0"] = mk("p8-0", boardPct * 0.5 + bedPlan.pct * 0.5, "주간 보드 완료율 50% + 취침 계획정리 체크율 50%", `보드 ${Math.round(boardPct)}% · 마감 ${bedPlan.pct}%`, "90%+", "Y/Q/M/W/D 계획 실행 루프", "cascade / routineChecks", itemById.get("p8-0"));

    const irMs = getCascadeTaskMatchPct(pObj, (it, wk) => wk.startsWith("2027-") && (String(it.text || "").includes("실적발표") || String(it.text || "").includes("인바디")));
    const pub27 = ((state && state.publishedReports) || []).filter((r) => r && String(r.date || "") >= "2027-01-01").length;
    out["p8-1"] = mk("p8-1", irMs.total ? irMs.pct : Math.min(100, (pub27 / 52) * 100), "2027 실적발표·인바디 공시 완료율", `${irMs.done}/${irMs.total}건 (공시 ${pub27}건)`, "52주 완결", "정기 실적발표 공시 이행", "cascade / publishedReports", itemById.get("p8-1"));

    const curPrice = latestRec ? safeNum(latestRec.market?.close, 10000) : 10000;
    out["p8-2"] = mk("p8-2", (curPrice / 50000) * 100, "현재 종가 / 50,000원 × 100", `${curPrice.toLocaleString()}원`, "50,000원", "HSPC 목표주가 달성률", "dailyRecords.market.close", itemById.get("p8-2"));

    const qCheck = ["Q1", "Q2", "Q3", "Q4"].filter((qk) => ((pObj.cascade?.quarters?.[qk]) || []).some((t) => t && t.done && String(t.text || "").includes("결산") || String(t.text || "").includes("실적발표"))).length;
    out["p8-3"] = mk("p8-3", (qCheck / 4) * 100, "Q1~Q4 분기 마일스톤 점검 완료 / 4", `${qCheck}/4분기`, "4/4분기", "분기별 마일스톤 리셋 및 점검", "cascade.quarters", itemById.get("p8-3"));

    const fy27Rev = ((state && state.weeklyEarningsHistory) || [])
      .filter((w) => w && String(w.closedAt || "") >= "2027-01-01")
      .reduce((s, w) => s + safeNum(w.incomeStatement?.revenue, 0), 0);
    out["p8-4"] = mk("p8-4", (fy27Rev / 4000000000) * 100, "FY2027 확정 매출 / 40억 × 100 (2026년 분리)", `${(fy27Rev / 100000000).toFixed(2)}억`, "40.00억", "FY2027 누적 확정 매출 기준 (2026년 매출 제외)", "weeklyEarningsHistory (FY2027)", itemById.get("p8-4"));

    const fbCnt = Object.keys(pObj.weeklyFeedback || {}).filter((k) => k.startsWith("2027-")).length;
    const slumpBed = getRoutineCheckDays(state, "bed_plan");
    out["p8-5"] = mk("p8-5", Math.max(Math.min(100, (fbCnt / 52) * 100), slumpBed.pct), "weeklyFeedback 또는 취침 슬럼프 체크 주간 비율", `피드백 ${fbCnt}주 · 취침점검 ${slumpBed.pct}%`, "주 1회", "번아웃·슬럼프 조기 감지", "weeklyFeedback / routineChecks", itemById.get("p8-5"));

    const buybackExec = safeNum(state?.company?.buybackExecuted, 0);
    const buybackLim = safeNum(window.HSPC.CONSTANTS?.BUYBACK_TOTAL_LIMIT, 3000000000) || 3000000000;
    out["p8-6"] = mk("p8-6", (buybackExec / buybackLim) * 100, "buyback.executed / totalLimit × 100", `${(buybackExec / 100000000).toFixed(1)}억`, `${(buybackLim / 100000000).toFixed(0)}억`, "자사주 매입 한도 소진율", "company.buybackExecuted", itemById.get("p8-6"));

    const rev28 = getCascadeTaskMatchPct(pObj, (it) => String(it.text || "").includes("28년"));
    out["p8-7"] = mk("p8-7", rev28.pct, "2028 개선 회고/초안 완료율", `${rev28.done}/${rev28.total}건`, "분기별 4회", "차년도 디벨롭 회고", "cascade.weeks", itemById.get("p8-7"));

    return out;
  }

  function evaluateCell(pillarId, itemIdx, item, state, plan) {
    const id = (item && item.id) || `p${pillarId}-${itemIdx}`;
    const all = evaluateAll(state, plan);
    return all[id] || mk(id, 0, "수동 진행률", "0%", "100%", "판정 데이터 없음", "manual", item);
  }

  return {
    evaluateAll,
    evaluateCell,
    computeBestLiftWeightKg,
    matchesLift,
    isWarmupSet,
    DELOAD_WEEKS,
    FULL_REST_WEEKS
  };
})();
