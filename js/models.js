/**
 * HSPC Corp. (Ticker: HSPC) Exact Excel-Backed Domain Models
 * Source: ★ 실적 및 주가 변동.xlsx (실적, 자본, 주가, etc. 시트 전수 반영)
 */
window.HSPC = window.HSPC || {};

window.HSPC.CONSTANTS = {
  TICKER: "HSPC",
  COMPANY_NAME: "HSPC Corp.",
  IPO_DATE: "2026-11-01",
  IPO_PRICE: 10000,
  INITIAL_SHARES: 1000000,
  CURRENT_SHARES: 813778, // 1,000,000 - 150,000(11월) - 36,222(12/05)
  KRX_TICK: 10,
  KRX_DAILY_LIMIT_PCT: 0.30,

  DIVISION_WEIGHTS: {
    rnd: 0.50,
    healthcare: 0.20,
    finance: 0.20,
    media: 0.10
  },

  // 자본 시트 현행 계수 (47W~50W 확정치)
  COEFFICIENTS: {
    rndPerPage: 1625,
    rndPerStudyHour: 32500,
    hcPerVolumeKg: 10.5,
    hcInbodyBase: 315000,
    hcMuscleDeltaCoef: 525000,
    hcFatDeltaCoef: 315000,
    infraSleepBase: 200000,
    infraPenaltyPerHour: 40000,
    baseRate: 0.0325,
    creditRating: "A+",
    capexAssetValue: 3250000000,
    weeklyDepreciation: 32500000,
    bondPrincipal: 1500000000
  },

  // etc. 시트 신용등급표
  CREDIT_RATINGS: {
    "AAA+": 0.003, "AAA0": 0.004, "AAA-": 0.005,
    "AA+": 0.006, "AA0": 0.007, "AA-": 0.008,
    "A+": 0.009, "A0": 0.0135, "A-": 0.015,
    "BBB+": 0.019, "BBB0": 0.027, "BBB-": 0.035,
    "BB+": 0.04, "BB0": 0.045, "BB-": 0.05,
    "B+": 0.055, "B0": 0.06, "B-": 0.07
  },

  BUYBACK_TOTAL_LIMIT: 3000000000,
  SLEEP_OPTIMAL_MIN_MIN: 420,
  SLEEP_OPTIMAL_MAX_MIN: 540,
  SLEEP_SHOCK_THRESHOLD_MIN: 240,
  SLEEP_REGULARITY_MIN: 50,
  FINANCE_WEEKLY_VAR_EXPENSE_LIMIT: 100000,

  SENSITIVITY_MODES: {
    DAILY_FROZEN: { code: "DAILY_FROZEN", label: "일간 평시 (민감도 동결)", maxMovePct: 0.012, softResistancePct: 0.012, catalystMult: 1.0, intradayRangeMult: 1.15, rangeMult: 1.15, badgeClass: "badge-neutral" },
    CONSENSUS_PREVIEW: { code: "CONSENSUS_PREVIEW", label: "예상치 프리뷰 (선반영)", maxMovePct: 0.018, softResistancePct: 0.018, catalystMult: 1.3, intradayRangeMult: 1.35, rangeMult: 1.35, badgeClass: "badge-info" },
    WEEKLY_RERATING: { code: "WEEKLY_RERATING", label: "주간 발표 특례 (중상 확대)", maxMovePct: 0.038, softResistancePct: 0.038, catalystMult: 1.8, intradayRangeMult: 1.45, rangeMult: 1.45, badgeClass: "badge-weekly" },
    MONTHLY_RERATING: { code: "MONTHLY_RERATING", label: "월간 어닝 리레이팅 (고 강화)", maxMovePct: 0.075, softResistancePct: 0.075, catalystMult: 2.4, intradayRangeMult: 1.85, rangeMult: 1.85, badgeClass: "badge-monthly" },
    QUARTERLY_RERATING: { code: "QUARTERLY_RERATING", label: "분기 구조적 리레이팅 (최고)", maxMovePct: 0.12, softResistancePct: 0.12, catalystMult: 3.0, intradayRangeMult: 2.2, rangeMult: 2.2, badgeClass: "badge-quarterly" }
  }
};

window.HSPC.getTodayLocalStr = function getTodayLocalStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

window.HSPC.escapeHtml = function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

window.HSPC.computeInbodyForecast = function computeInbodyForecast(state, targetDateStrOrOpts, extraOpts) {
  const opts = (targetDateStrOrOpts && typeof targetDateStrOrOpts === "object")
    ? targetDateStrOrOpts
    : Object.assign({ targetDateStr: targetDateStrOrOpts }, (extraOpts && typeof extraOpts === "object") ? extraOpts : {});
  const targetDateStr = opts.targetDateStr || opts.targetDate || null;
  const bioTwinReport = opts.bioTwinReport !== undefined ? opts.bioTwinReport : (state && state.bioTwinReport ? state.bioTwinReport : null);

  const list = ((state && state.inbodySeries) || [])
    .filter((r) => r && r.date)
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const btCfg = typeof window.HSPC.resolveBioTwinConfig === "function"
    ? window.HSPC.resolveBioTwinConfig(bioTwinReport, list)
    : window.HSPC.BIO_TWIN_DEFAULTS;
  if (!list.length) return { prevIb: null, latest: null, avg4w: null, forecast: null, deltaW: 0, workouts: 0, avgProt: 0, leanRatio: 0.5, basisLabel: "인바디 실측 없음", bioTwinConfig: btCfg };
  const target = targetDateStr || (window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : list[list.length - 1].date);
  const priorList = list.filter((r) => r.date < target);
  const prevIb = priorList.length ? priorList[priorList.length - 1] : list[0];
  const uptoList = priorList.length ? priorList : list;
  const recent4 = uptoList.slice(-4);
  const avg = (key) => recent4.reduce((s, r) => s + Number(r[key] || 0), 0) / recent4.length;
  const avg4w = { muscleKg: avg("muscleKg"), fatPct: avg("fatPct"), fatKg: avg("fatKg") };

  const wRaw = (window.HSPC.PerfCharts && typeof window.HSPC.PerfCharts.buildCombinedWeightSeries === "function")
    ? window.HSPC.PerfCharts.buildCombinedWeightSeries(state)
    : ((state && state.dailyRecords) || [])
        .filter((r) => r && r.actuals?.healthcare?.weightKg > 0)
        .map((r) => ({ date: r.date, value: Number(r.actuals.healthcare.weightKg) }));
  const wSorted = (wRaw || []).filter((w) => w && w.date && Number(w.value) > 0).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const fallbackWeight = Number(prevIb.fatKg || 0) / Math.max(0.05, Number(prevIb.fatPct || 15) / 100);
  const atPrevWeights = wSorted.filter((w) => w.date <= prevIb.date);
  const baseWeight = atPrevWeights.length ? Number(atPrevWeights[atPrevWeights.length - 1].value) : fallbackWeight;
  const uptoTargetWeights = wSorted.filter((w) => w.date <= target);
  const latestWeight = uptoTargetWeights.length ? Number(uptoTargetWeights[uptoTargetWeights.length - 1].value) : baseWeight;
  const deltaW = latestWeight - baseWeight;

  const spanRecs = ((state && state.dailyRecords) || []).filter((r) => r && r.date > prevIb.date && r.date <= target);
  const daysSpan = Math.max(1, Math.round((new Date(target + "T09:00:00") - new Date(prevIb.date + "T09:00:00")) / 86400000));
  const weeksSpan = Math.max(1, daysSpan / 7);
  const workouts = spanRecs.filter((r) => r.actuals?.healthcare?.workedOut).length;
  const protVals = spanRecs.map((r) => Number(r.actuals?.healthcare?.proteinG || 0)).filter((v) => v > 0);
  const avgProt = protVals.length ? (protVals.reduce((s, v) => s + v, 0) / protVals.length) : 0;
  const protTarget = Math.max(60, Number(state?.weeklyGuidance?.healthcare?.targetProteinG || 138));
  const expectedWorkouts = Math.max(1, (daysSpan / 7) * Number(state?.weeklyGuidance?.healthcare?.targetWorkouts || 5));

  const clampVal = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const woBonus = clampVal((workouts / expectedWorkouts) * 0.12, 0, 0.12);
  const protBonus = avgProt > 0 ? clampVal(((avgProt / protTarget) - 0.75) * 0.16, -0.06, 0.08) : 0;
  const leanRatio = clampVal(0.45 + woBonus + protBonus, 0.35, 0.65);

  const maxSmmGain = Math.min(0.6, (Number(btCfg?.maxWeeklySmmGainKg) || 0.0875) * weeksSpan);
  const maxFatLoss = Math.min(1.2, (Number(btCfg?.maxWeeklyFatLossKg) || 0.75) * weeksSpan);
  const minFatPct = Math.max(10.0, Number(btCfg?.minFatPct) || 10.0);
  const smmScale = bioTwinReport && Number.isFinite(btCfg?.kappaSmm) ? btCfg.kappaSmm : 0.55;

  const estMuscleKg = Number(prevIb.muscleKg || 0) + clampVal(deltaW * leanRatio * smmScale, -0.6, maxSmmGain);
  const estFatKg = Number(prevIb.fatKg || 0) + clampVal(deltaW * (1 - leanRatio), -maxFatLoss, 1.2);
  const estWeight = Math.max(40, latestWeight || fallbackWeight);
  const estFatPct = Math.max(minFatPct, (estFatKg / estWeight) * 100);

  return {
    prevIb,
    latest: list[list.length - 1],
    avg4w,
    forecast: {
      muscleKg: Number(estMuscleKg.toFixed(2)),
      fatKg: Number(estFatKg.toFixed(2)),
      fatPct: Number(estFatPct.toFixed(2))
    },
    deltaW: Number(deltaW.toFixed(2)),
    workouts,
    avgProt: Math.round(avgProt),
    leanRatio: Number(leanRatio.toFixed(2)),
    basisLabel: `직전 실측(${prevIb.date}) + 최근 체중/운동 추세 반영`,
    bioTwinConfig: btCfg
  };
};

// Bio-Twin 2027 (v10.2) defaults, physiological guardrails, and pure config resolver
window.HSPC.BIO_TWIN_DEFAULTS = Object.freeze({
  alphaNeat: 1.36,
  thetaProtein: 0.30,
  thetaSleep: 0.22,
  thetaCatabolic: 0.10,
  cForbesKg: 10.4,
  kappaSmm: 0.56912,
  sigmaVMuscleKg: 0.20,
  sigmaVFatKg: 0.20,
  maxWeeklySmmGainKg: 0.0875,
  maxWeeklyFatLossKg: 0.75,
  minFatPct: 10.0,
  windowDays: 21,
  onlineUnlockAt: 6,
  segmental21Mode: "baseline_prior_locked"
});

window.HSPC.BIO_TWIN_BOUNDS = Object.freeze({
  alphaNeat: Object.freeze([1.20, 1.55]),
  thetaProtein: Object.freeze([0.05, 0.80]),
  thetaSleep: Object.freeze([0.05, 0.60]),
  thetaCatabolic: Object.freeze([0.02, 0.35]),
  cForbesKg: Object.freeze([8.0, 14.0]),
  kappaSmm: Object.freeze([0.50, 0.62]),
  sigmaVMuscleKg: Object.freeze([0.10, 0.50]),
  sigmaVFatKg: Object.freeze([0.10, 0.50]),
  maxWeeklySmmGainKg: Object.freeze([0.02, 0.0875]),
  maxWeeklyFatLossKg: Object.freeze([0.20, 0.75]),
  minFatPct: Object.freeze([10.0, 25.0])
});

function resolveBioTwinFromDailyLogs(logs, userMeta) {
  const DEFAULTS = window.HSPC.BIO_TWIN_DEFAULTS;
  const BOUNDS = window.HSPC.BIO_TWIN_BOUNDS;

  const toFiniteNum = (v) => {
    if (v === null || v === undefined || v === "" || typeof v === "boolean") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const safeDiv = (num, den, fallback) => {
    if (!Number.isFinite(num) || !Number.isFinite(den) || Math.abs(den) < 1e-9) return fallback;
    return num / den;
  };
  const clampParam = (val, bounds, fallback) => {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(bounds[1], Math.max(bounds[0], val));
  };
  const round5 = (v) => Number(Number(v).toFixed(5));
  const parseIsoDay = (str) => {
    if (typeof str !== "string") return null;
    const trimmed = str.trim();
    const m = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const ms = Date.UTC(y, mo - 1, d);
    const dt = new Date(ms);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
    return Math.floor(ms / 86400000);
  };
  const formatIsoDay = (dayNum) => {
    const dt = new Date(dayNum * 86400000);
    const y = dt.getUTCFullYear();
    const mo = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    return `${y}-${mo}-${d}`;
  };

  // Defense 1: missing/invalid inputs
  const rawList = Array.isArray(logs)
    ? logs
    : (logs && typeof logs === "object" && Array.isArray(logs.dailyRecords) ? logs.dailyRecords : []);
  const meta = userMeta && typeof userMeta === "object" && !Array.isArray(userMeta) ? userMeta : {};

  // Defense 2: safe positive targets to prevent divide-by-zero
  const rawTargetKcal = toFiniteNum(meta.targetKcal);
  const rawTargetProt = toFiniteNum(meta.targetProteinG);
  const rawTargetVol = toFiniteNum(meta.targetWeeklyVolumeKg);
  const rawTargetWo = toFiniteNum(meta.targetWorkouts);
  const targetKcal = clampParam(rawTargetKcal !== null && rawTargetKcal > 0 ? rawTargetKcal : NaN, [1500, 4500], 2550);
  const targetProteinG = clampParam(rawTargetProt !== null && rawTargetProt > 0 ? rawTargetProt : NaN, [80, 260], 138);
  const targetWeeklyVolumeKg = clampParam(rawTargetVol !== null && rawTargetVol > 0 ? rawTargetVol : NaN, [5000, 150000], 54000);
  const targetWorkouts = Math.round(clampParam(rawTargetWo !== null && rawTargetWo > 0 ? rawTargetWo : NaN, [1, 7], 5));

  // Defense 4: field sanitization helper
  const sanitizeRecord = (r, dayNum) => {
    if (!r || typeof r !== "object" || Array.isArray(r)) return null;
    const hc = r.actuals && typeof r.actuals.healthcare === "object" && r.actuals.healthcare ? r.actuals.healthcare : {};
    const inf = r.actuals && typeof r.actuals.infra === "object" && r.actuals.infra ? r.actuals.infra : {};
    const ib = hc.inbodyW1 && typeof hc.inbodyW1 === "object" ? hc.inbodyW1 : {};

    const wRaw = toFiniteNum(hc.weightKg !== undefined ? hc.weightKg : r.weightKg);
    const weightKg = wRaw !== null && wRaw >= 25 && wRaw <= 250 ? wRaw : null;

    const kRaw = toFiniteNum(hc.kcal !== undefined ? hc.kcal : r.kcal);
    const kcal = kRaw !== null && kRaw >= 200 && kRaw <= 12000 ? kRaw : null;

    const pRaw = toFiniteNum(hc.proteinG !== undefined ? hc.proteinG : r.proteinG);
    const proteinG = pRaw !== null && pRaw >= 0 && pRaw <= 500 ? pRaw : null;

    const vCandidate = hc.volumeKg !== undefined ? hc.volumeKg : (r.volumeKg !== undefined ? r.volumeKg : r.totalVolumeKg);
    const vRaw = toFiniteNum(vCandidate);
    const volumeKg = vRaw !== null && vRaw >= 0 && vRaw <= 500000 ? vRaw : null;

    const smRaw = toFiniteNum(inf.totalSleepMinutes !== undefined ? inf.totalSleepMinutes : r.totalSleepMinutes);
    const shRaw = smRaw !== null ? safeDiv(smRaw, 60, null) : toFiniteNum(r.sleepHours);
    const sleepHours = shRaw !== null && shRaw >= 0.5 && shRaw <= 18 ? shRaw : null;

    const regRaw = toFiniteNum(inf.regularityScore !== undefined ? inf.regularityScore : r.regularityScore);
    const regularityScore = regRaw !== null && regRaw >= 0 && regRaw <= 100 ? regRaw : null;

    const musRaw = toFiniteNum(r.muscleKg !== undefined ? r.muscleKg : ib.muscleKg);
    const muscleKg = musRaw !== null && musRaw >= 10 && musRaw <= 90 ? musRaw : null;

    const ffmRaw = toFiniteNum(r.ffmKg);
    const ffmKg = ffmRaw !== null && ffmRaw >= 20 && ffmRaw <= 150 ? ffmRaw : null;

    const smiRaw = toFiniteNum(r.smi);
    const smi = smiRaw !== null && smiRaw >= 3 && smiRaw <= 18 ? smiRaw : null;

    const sfRaw = toFiniteNum(r.segFatTR);
    const segFatTR = sfRaw !== null && sfRaw >= 0.5 && sfRaw <= 60 ? sfRaw : null;

    const isValid =
      weightKg !== null ||
      (kcal !== null && proteinG !== null) ||
      (volumeKg !== null && volumeKg > 0) ||
      (smi !== null && segFatTR !== null && ffmKg !== null);
    if (!isValid) return null;

    return {
      dayNum,
      date: dayNum !== null ? formatIsoDay(dayNum) : null,
      weightKg,
      kcal,
      proteinG,
      volumeKg,
      sleepHours,
      regularityScore,
      muscleKg,
      ffmKg,
      smi,
      segFatTR
    };
  };

  // Defense 3: 21-day rolling window and duplicate-date deduplication
  const hasAnyDateProp = rawList.some((r) => r && typeof r === "object" && Object.prototype.hasOwnProperty.call(r, "date"));
  let asOfDay = parseIsoDay(meta.asOfDate || meta.referenceDate || meta.targetDate);
  if (asOfDay === null && hasAnyDateProp) {
    let maxDay = -Infinity;
    for (let i = 0; i < rawList.length; i++) {
      const r = rawList[i];
      if (!r || typeof r !== "object") continue;
      const dn = parseIsoDay(r.date);
      if (dn !== null && dn > maxDay) maxDay = dn;
    }
    if (Number.isFinite(maxDay)) asOfDay = maxDay;
  }
  if (asOfDay === null) {
    const todayStr = window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : new Date().toISOString().slice(0, 10);
    asOfDay = parseIsoDay(todayStr);
    if (asOfDay === null) asOfDay = Math.floor(Date.now() / 86400000);
  }
  const asOfDate = formatIsoDay(asOfDay);

  let validSamples = [];
  if (hasAnyDateProp) {
    const byDate = new Map();
    for (let i = 0; i < rawList.length; i++) {
      const r = rawList[i];
      if (!r || typeof r !== "object" || Array.isArray(r)) continue;
      const dn = parseIsoDay(r.date);
      if (dn === null) continue;
      const age = asOfDay - dn;
      if (age < 0 || age >= DEFAULTS.windowDays) continue;
      const clean = sanitizeRecord(r, dn);
      if (!clean) continue;
      byDate.set(clean.date, clean);
    }
    validSamples = Array.from(byDate.values()).sort((a, b) => a.dayNum - b.dayNum);
  } else {
    const cleaned = [];
    for (let i = 0; i < rawList.length; i++) {
      const clean = sanitizeRecord(rawList[i], null);
      if (clean) cleaned.push(clean);
    }
    validSamples = cleaned.slice(-DEFAULTS.windowDays);
  }

  const avgOf = (arr) => (arr.length ? safeDiv(arr.reduce((s, v) => s + v, 0), arr.length, null) : null);
  const weightEntries = validSamples.filter((s) => s.weightKg !== null);
  const kcalVals = validSamples.map((s) => s.kcal).filter((v) => v !== null);
  const protVals = validSamples.map((s) => s.proteinG).filter((v) => v !== null);
  const sleepVals = validSamples.map((s) => s.sleepHours).filter((v) => v !== null);
  const regVals = validSamples.map((s) => s.regularityScore).filter((v) => v !== null);
  const volVals = validSamples.map((s) => s.volumeKg).filter((v) => v !== null && v > 0);
  const kappaVals = validSamples
    .filter((s) => s.muscleKg !== null && s.ffmKg !== null && s.ffmKg > 0)
    .map((s) => safeDiv(s.muscleKg, s.ffmKg, null))
    .filter((v) => v !== null && Number.isFinite(v));

  const avgKcal = avgOf(kcalVals);
  const avgProteinG = avgOf(protVals);
  const avgSleepHours = avgOf(sleepVals);
  const avgRegularity = avgOf(regVals);
  const totalVolumeKg = volVals.reduce((s, v) => s + v, 0);
  const workoutDays = volVals.length;
  const lowProteinDays = validSamples.filter((s) => s.proteinG !== null && s.proteinG < 120).length;
  const lowSleepDays = validSamples.filter((s) => s.sleepHours !== null && s.sleepHours < 6).length;

  let weightTrendPerWeekKg = 0;
  if (weightEntries.length >= 2) {
    const firstW = weightEntries[0];
    const lastW = weightEntries[weightEntries.length - 1];
    const spanDays = (firstW.dayNum !== null && lastW.dayNum !== null)
      ? lastW.dayNum - firstW.dayNum
      : weightEntries.length - 1;
    if (spanDays >= 1) {
      weightTrendPerWeekKg = clampParam(safeDiv((lastW.weightKg - firstW.weightKg) * 7, spanDays, 0), [-1.5, 1.5], 0);
    }
  }

  // Defense 5 & 6: threshold gate (n_21 >= 6) + extreme value clamping
  const n_21 = validSamples.length;
  const recalibrationActive = n_21 >= DEFAULTS.onlineUnlockAt;
  const mode = recalibrationActive ? "online_recalibration_active" : "baseline_prior_locked";

  let rawCoefs = {
    alphaNeat: DEFAULTS.alphaNeat,
    thetaProtein: DEFAULTS.thetaProtein,
    thetaSleep: DEFAULTS.thetaSleep,
    thetaCatabolic: DEFAULTS.thetaCatabolic,
    cForbesKg: DEFAULTS.cForbesKg,
    kappaSmm: DEFAULTS.kappaSmm,
    sigmaVMuscleKg: DEFAULTS.sigmaVMuscleKg,
    sigmaVFatKg: DEFAULTS.sigmaVFatKg,
    maxWeeklySmmGainKg: DEFAULTS.maxWeeklySmmGainKg,
    maxWeeklyFatLossKg: DEFAULTS.maxWeeklyFatLossKg,
    minFatPct: DEFAULTS.minFatPct
  };

  if (recalibrationActive) {
    const blend = clampParam(safeDiv(n_21 - 5, 16, 0.0625), [0.0625, 1], 0.0625);
    const rep = meta.calibrationReport && typeof meta.calibrationReport === "object" ? meta.calibrationReport : {};
    const repConst = rep.modelsJsPatchContract && typeof rep.modelsJsPatchContract.constants === "object"
      ? rep.modelsJsPatchContract.constants
      : {};
    const repT1 = rep.tier1_longTerm && typeof rep.tier1_longTerm === "object" ? rep.tier1_longTerm : {};

    const expectedDelta = avgKcal !== null ? safeDiv((avgKcal - targetKcal) * 7, 7700, 0) : 0;
    const repAlpha = toFiniteNum(repConst.alphaNeat);
    const alphaTarget = repAlpha !== null
      ? clampParam(repAlpha, BOUNDS.alphaNeat, DEFAULTS.alphaNeat)
      : DEFAULTS.alphaNeat + clampParam((expectedDelta - weightTrendPerWeekKg) * 0.25, [-0.16, 0.19], 0);
    const alphaNeat = clampParam(DEFAULTS.alphaNeat + blend * (alphaTarget - DEFAULTS.alphaNeat), BOUNDS.alphaNeat, DEFAULTS.alphaNeat);

    const protRatio = safeDiv(avgProteinG !== null ? avgProteinG : targetProteinG, targetProteinG, 1);
    const protBase = clampParam(toFiniteNum(repConst.thetaProtein), BOUNDS.thetaProtein, DEFAULTS.thetaProtein);
    const thetaProtein = clampParam(protBase + blend * clampParam((protRatio - 1) * 0.18, [-0.12, 0.15], 0), BOUNDS.thetaProtein, DEFAULTS.thetaProtein);

    const sleepRatio = safeDiv(avgSleepHours !== null ? avgSleepHours : 7.5, 7.5, 1);
    const sleepBase = clampParam(toFiniteNum(repConst.thetaSleep), BOUNDS.thetaSleep, DEFAULTS.thetaSleep);
    const thetaSleep = clampParam(sleepBase + blend * clampParam((1 - sleepRatio) * 0.18, [-0.08, 0.16], 0), BOUNDS.thetaSleep, DEFAULTS.thetaSleep);

    const catRatio = safeDiv(lowProteinDays + lowSleepDays, Math.max(1, n_21), 0);
    const catBase = clampParam(toFiniteNum(repConst.thetaCatabolic), BOUNDS.thetaCatabolic, DEFAULTS.thetaCatabolic);
    const thetaCatabolic = clampParam(catBase + blend * clampParam(catRatio * 0.12, [0, 0.15], 0), BOUNDS.thetaCatabolic, DEFAULTS.thetaCatabolic);

    const cForbesAnchor = clampParam(toFiniteNum(repConst.cForbesKg), BOUNDS.cForbesKg, DEFAULTS.cForbesKg);
    const cForbesKg = clampParam(DEFAULTS.cForbesKg + blend * (cForbesAnchor - DEFAULTS.cForbesKg), BOUNDS.cForbesKg, DEFAULTS.cForbesKg);

    const kappaPrior = clampParam(toFiniteNum(repConst.kappaSmm), BOUNDS.kappaSmm, DEFAULTS.kappaSmm);
    const kappaEmpirical = kappaVals.length ? avgOf(kappaVals) : kappaPrior;
    const kappaSmm = clampParam(DEFAULTS.kappaSmm + blend * ((kappaEmpirical !== null ? kappaEmpirical : kappaPrior) - DEFAULTS.kappaSmm), BOUNDS.kappaSmm, DEFAULTS.kappaSmm);

    const sigMusRaw = toFiniteNum(repT1.sigma_v_muscle_kg);
    const sigFatRaw = toFiniteNum(repT1.sigma_v_fat_kg);
    const sigmaVMuscleKg = clampParam(sigMusRaw !== null ? sigMusRaw : DEFAULTS.sigmaVMuscleKg - 0.03 * blend, BOUNDS.sigmaVMuscleKg, DEFAULTS.sigmaVMuscleKg);
    const sigmaVFatKg = clampParam(sigFatRaw !== null ? sigFatRaw : DEFAULTS.sigmaVFatKg - 0.03 * blend, BOUNDS.sigmaVFatKg, DEFAULTS.sigmaVFatKg);

    const maxWeeklySmmGainKg = clampParam(toFiniteNum(repConst.maxWeeklySmmGainKg), BOUNDS.maxWeeklySmmGainKg, DEFAULTS.maxWeeklySmmGainKg);
    const maxWeeklyFatLossKg = clampParam(toFiniteNum(repConst.maxWeeklyFatLossKg), BOUNDS.maxWeeklyFatLossKg, DEFAULTS.maxWeeklyFatLossKg);
    const minFatPct = Math.max(10.0, clampParam(toFiniteNum(repConst.minFatPct), BOUNDS.minFatPct, DEFAULTS.minFatPct));

    rawCoefs = {
      alphaNeat,
      thetaProtein,
      thetaSleep,
      thetaCatabolic,
      cForbesKg,
      kappaSmm,
      sigmaVMuscleKg,
      sigmaVFatKg,
      maxWeeklySmmGainKg,
      maxWeeklyFatLossKg,
      minFatPct
    };
  }

  const coefficients = Object.freeze({
    alphaNeat: round5(rawCoefs.alphaNeat),
    thetaProtein: round5(rawCoefs.thetaProtein),
    thetaSleep: round5(rawCoefs.thetaSleep),
    thetaCatabolic: round5(rawCoefs.thetaCatabolic),
    cForbesKg: round5(rawCoefs.cForbesKg),
    kappaSmm: round5(rawCoefs.kappaSmm),
    sigmaVMuscleKg: round5(rawCoefs.sigmaVMuscleKg),
    sigmaVFatKg: round5(rawCoefs.sigmaVFatKg),
    maxWeeklySmmGainKg: round5(Math.min(0.0875, rawCoefs.maxWeeklySmmGainKg)),
    maxWeeklyFatLossKg: round5(Math.min(0.75, rawCoefs.maxWeeklyFatLossKg)),
    minFatPct: round5(Math.max(10.0, rawCoefs.minFatPct))
  });

  const rollingStats = Object.freeze({
    asOfDate,
    windowDays: DEFAULTS.windowDays,
    avgKcal: avgKcal !== null ? Math.round(avgKcal) : null,
    avgProteinG: avgProteinG !== null ? round5(avgProteinG) : null,
    avgSleepHours: avgSleepHours !== null ? Number(avgSleepHours.toFixed(2)) : null,
    avgRegularity: avgRegularity !== null ? Math.round(avgRegularity) : null,
    workoutDays,
    totalVolumeKg: Math.round(totalVolumeKg),
    lowProteinDays,
    lowSleepDays,
    weightCount: weightEntries.length,
    weightTrendPerWeekKg: Number(weightTrendPerWeekKg.toFixed(3)),
    targetKcal: Math.round(targetKcal),
    targetProteinG: Math.round(targetProteinG),
    targetWeeklyVolumeKg: Math.round(targetWeeklyVolumeKg),
    targetWorkouts
  });

  return Object.freeze({
    n_21,
    n21: n_21,
    windowDays: DEFAULTS.windowDays,
    onlineUnlockAt: DEFAULTS.onlineUnlockAt,
    recalibrationActive,
    onlineRecalibration: recalibrationActive,
    mode,
    segmental21Mode: mode,
    alphaNeat: coefficients.alphaNeat,
    thetaProtein: coefficients.thetaProtein,
    thetaSleep: coefficients.thetaSleep,
    thetaCatabolic: coefficients.thetaCatabolic,
    cForbesKg: coefficients.cForbesKg,
    kappaSmm: coefficients.kappaSmm,
    sigmaVMuscleKg: coefficients.sigmaVMuscleKg,
    sigmaVFatKg: coefficients.sigmaVFatKg,
    maxWeeklySmmGainKg: coefficients.maxWeeklySmmGainKg,
    maxWeeklyFatLossKg: coefficients.maxWeeklyFatLossKg,
    minFatPct: coefficients.minFatPct,
    coefficients,
    rollingStats
  });
}

// Contract §1.3 dual-signature resolver:
// - (Array logs, plainObject userMeta) -> legacy daily-log variant (used by workout.js)
// - (calibrationReport, inbodySeries = []) -> Contract §1.3 pure guardrail resolver
window.HSPC.resolveBioTwinConfig = function resolveBioTwinConfig(calibrationReport, inbodySeries) {
  const seriesArg = inbodySeries === undefined ? [] : inbodySeries;
  if (Array.isArray(calibrationReport) && inbodySeries && typeof inbodySeries === "object" && !Array.isArray(inbodySeries)) {
    return resolveBioTwinFromDailyLogs(calibrationReport, inbodySeries);
  }
  const DEFAULTS = window.HSPC.BIO_TWIN_DEFAULTS;
  const BOUNDS = window.HSPC.BIO_TWIN_BOUNDS;
  const clampParam = (val, bounds, fallback) => {
    return (typeof val === "number" && Number.isFinite(val))
      ? Math.min(bounds[1], Math.max(bounds[0], val))
      : fallback;
  };
  const series = Array.isArray(seriesArg) ? seriesArg : [];
  const n21 = series.filter((r) => (
    r && typeof r === "object"
    && Number.isFinite(r.smi)
    && Number.isFinite(r.segFatTR)
    && Number.isFinite(r.ffmKg)
  )).length;
  const segmental21Mode = n21 >= DEFAULTS.onlineUnlockAt
    ? "online_recalibration_active"
    : "baseline_prior_locked";
  const recalibrationActive = segmental21Mode === "online_recalibration_active";

  const rep = calibrationReport && typeof calibrationReport === "object" && !Array.isArray(calibrationReport)
    ? calibrationReport
    : null;
  const c = (rep && rep.modelsJsPatchContract && typeof rep.modelsJsPatchContract.constants === "object" && rep.modelsJsPatchContract.constants)
    ? rep.modelsJsPatchContract.constants
    : {};
  const t1 = (rep && rep.tier1_longTerm && typeof rep.tier1_longTerm === "object")
    ? rep.tier1_longTerm
    : {};

  const coefficients = Object.freeze({
    alphaNeat: clampParam(c.alphaNeat, BOUNDS.alphaNeat, DEFAULTS.alphaNeat),
    thetaProtein: clampParam(c.thetaProtein, BOUNDS.thetaProtein, DEFAULTS.thetaProtein),
    thetaSleep: clampParam(c.thetaSleep, BOUNDS.thetaSleep, DEFAULTS.thetaSleep),
    thetaCatabolic: clampParam(c.thetaCatabolic, BOUNDS.thetaCatabolic, DEFAULTS.thetaCatabolic),
    cForbesKg: clampParam(c.cForbesKg, BOUNDS.cForbesKg, DEFAULTS.cForbesKg),
    kappaSmm: clampParam(c.kappaSmm, BOUNDS.kappaSmm, DEFAULTS.kappaSmm),
    sigmaVMuscleKg: clampParam(t1.sigma_v_muscle_kg, BOUNDS.sigmaVMuscleKg, DEFAULTS.sigmaVMuscleKg),
    sigmaVFatKg: clampParam(t1.sigma_v_fat_kg, BOUNDS.sigmaVFatKg, DEFAULTS.sigmaVFatKg),
    maxWeeklySmmGainKg: clampParam(c.maxWeeklySmmGainKg, BOUNDS.maxWeeklySmmGainKg, DEFAULTS.maxWeeklySmmGainKg),
    maxWeeklyFatLossKg: clampParam(c.maxWeeklyFatLossKg, BOUNDS.maxWeeklyFatLossKg, DEFAULTS.maxWeeklyFatLossKg),
    minFatPct: DEFAULTS.minFatPct
  });

  return Object.freeze({
    alphaNeat: coefficients.alphaNeat,
    thetaProtein: coefficients.thetaProtein,
    thetaSleep: coefficients.thetaSleep,
    thetaCatabolic: coefficients.thetaCatabolic,
    cForbesKg: coefficients.cForbesKg,
    kappaSmm: coefficients.kappaSmm,
    sigmaVMuscleKg: coefficients.sigmaVMuscleKg,
    sigmaVFatKg: coefficients.sigmaVFatKg,
    maxWeeklySmmGainKg: coefficients.maxWeeklySmmGainKg,
    maxWeeklyFatLossKg: coefficients.maxWeeklyFatLossKg,
    minFatPct: coefficients.minFatPct,
    n21,
    n_21: n21,
    onlineUnlockAt: DEFAULTS.onlineUnlockAt,
    segmental21Mode,
    mode: segmental21Mode,
    recalibrationActive,
    onlineRecalibration: recalibrationActive,
    coefficients
  });
};

// Contract §2 Layer 1 3-line action card evaluator (zero formulas / zero Greek chars)
window.HSPC.evaluateBioTwinLayer1 = function evaluateBioTwinLayer1(state, options) {
  const st = state && typeof state === "object" ? state : {};
  const opts = options && typeof options === "object" ? options : {};
  const stripForbidden = (s) => String(s == null ? "" : s).replace(/[α-ωΑ-ΩΔΣΦΩ±×÷√∑=\\$]/g, "").replace(/\s+/g, " ").trim();

  const ibList = (Array.isArray(st.inbodySeries) ? st.inbodySeries : [])
    .filter((r) => r && r.date)
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const latestIb = ibList.length ? ibList[ibList.length - 1] : null;
  const prevIb = ibList.length >= 2 ? ibList[ibList.length - 2] : null;
  const btCfg = window.HSPC.resolveBioTwinConfig(opts.bioTwinReport || st.bioTwinReport || null, ibList);

  const recs = (Array.isArray(st.dailyRecords) ? st.dailyRecords : [])
    .filter((r) => r && r.date)
    .slice()
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const recentRecs = recs.slice(-7);
  const sleepMinVals = recentRecs.map((r) => Number(r.actuals?.infra?.totalSleepMinutes)).filter((v) => Number.isFinite(v) && v > 0);
  const regVals = recentRecs.map((r) => Number(r.actuals?.infra?.regularityScore)).filter((v) => Number.isFinite(v) && v >= 0);
  const avgSleepHours = sleepMinVals.length ? (sleepMinVals.reduce((s, v) => s + v, 0) / sleepMinVals.length) / 60 : 7.0;
  const avgRegularity = regVals.length ? (regVals.reduce((s, v) => s + v, 0) / regVals.length) : 60;

  const latestFatPct = latestIb && Number.isFinite(Number(latestIb.fatPct)) ? Number(latestIb.fatPct) : 20.2;
  const segFatDelta = (latestIb && prevIb && Number.isFinite(Number(latestIb.segFatTR)) && Number.isFinite(Number(prevIb.segFatTR)))
    ? Number(latestIb.segFatTR) - Number(prevIb.segFatTR)
    : 0;
  const muscleDelta = (latestIb && prevIb && Number.isFinite(Number(latestIb.muscleKg)) && Number.isFinite(Number(prevIb.muscleKg)))
    ? Number(latestIb.muscleKg) - Number(prevIb.muscleKg)
    : 0;

  const rep = opts.bioTwinReport && typeof opts.bioTwinReport === "object" ? opts.bioTwinReport : null;
  const master = opts.bioTwinMaster && typeof opts.bioTwinMaster === "object" ? opts.bioTwinMaster : null;
  const probSrc = rep?.probabilities || rep?.summary || {};
  const jointProb = Number.isFinite(Number(probSrc.jointProbPct)) ? Math.round(Number(probSrc.jointProbPct)) : 0;
  const smmProb = Number.isFinite(Number(probSrc.smm34ProbPct)) ? Math.round(Number(probSrc.smm34ProbPct)) : 0;
  const fatProb = Number.isFinite(Number(probSrc.fat16ProbPct)) ? Math.round(Number(probSrc.fat16ProbPct)) : 100;
  const tone = jointProb >= 60 ? "ok" : (jointProb >= 25 ? "warn" : "red");
  const signalLabel = tone === "ok" ? "안정" : (tone === "warn" ? "주의" : "경고");
  const signalDot = tone === "ok" ? "🟢" : (tone === "warn" ? "🟡" : "🔴");

  // Branch priority: D > B > C > A
  let branch = "A";
  let branchBadge = "처방 A";
  let branchTone = "ok";
  let branchText = "현행 2027 1st Routine · 순탄수 305~308g 유지";
  if (avgSleepHours < 6.2 || avgRegularity < 45) {
    branch = "D";
    branchBadge = "처방 D";
    branchTone = "red";
    branchText = "1주 디로딩(볼륨 70% · RPE 7 이하) 및 취침 시각 1시간 이내 고정";
  } else if (latestFatPct > 22.0 || segFatDelta >= 0.3) {
    branch = "B";
    branchBadge = "처방 B";
    branchTone = "warn";
    branchText = "2주간 순탄수 55g 감량 · 지방 15g 감량 · 단백질 150g 이상";
  } else if (latestFatPct <= 19.5 && muscleDelta <= 0.05) {
    branch = "C";
    branchBadge = "처방 C";
    branchTone = "info";
    branchText = "순탄수 25g 증량 · 하체 볼륨 비중 36% 이상";
  }

  const rawLine3 = master?.dailySummary3Lines?.line3_today_action
    || "오늘 핵심 행동: 고정 단백질 앵커 2슬롯(70g) 최우선 섭취로 136g 이상 완주";

  const lines = [
    {
      badge: stripForbidden(`${signalDot} ${signalLabel}`),
      tone,
      text: stripForbidden(`골격근 34kg ${smmProb}% · 체지방 16% ${fatProb}% (표준 17주 32.7kg / 압축 11주 32.8kg)`)
    },
    {
      badge: stripForbidden(branchBadge),
      tone: branchTone,
      text: stripForbidden(branchText)
    },
    {
      badge: "오늘 핵심",
      tone: "crimson",
      text: stripForbidden(rawLine3.replace(/^오늘\s*핵심\s*행동\s*[:·]\s*/, ""))
    }
  ];

  return {
    tone,
    branch,
    jointProb,
    smmProb,
    fatProb,
    n21: btCfg.n21,
    segmental21Mode: btCfg.segmental21Mode,
    lines
  };
};

window.HSPC.safeStorageSet = function safeStorageSet(key, valStr, onPrune) {
  try {
    localStorage.setItem(key, valStr);
    return true;
  } catch (err) {
    const isQuota = Boolean(
      err && (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED" || err.code === 22 || err.code === 1014)
    );
    if (isQuota && typeof onPrune === "function") {
      try {
        const prunedVal = onPrune();
        if (typeof prunedVal === "string") {
          localStorage.setItem(key, prunedVal);
          return true;
        }
      } catch (_) {
        // fallback toast below
      }
    }
    const msg = "브라우저 저장 공간이 부족합니다. 설정 → JSON 백업을 권장합니다.";
    if (window.HSPC.showToast) window.HSPC.showToast(msg);
    else console.warn(msg, err);
    return false;
  }
};

/**
 * 공용 HSPC 주차 유틸리티 (일요일 시작 ~ 토요일 마감 · 과반수 4일 이상 = 정중앙 수요일 기준)
 * - 2026-11-01~11-07 = 45W, 2026-12-13~12-19 = 51W, 2026-12-20~12-26 = 52W
 * - 2026-12-27~2027-01-02 (12월 5일 포함) = 2026년 12월 5주차 (53W)
 * - 2027-01-03~2027-01-09 = 2027년 1월 1주차 (1W)
 */
window.HSPC.WeekUtils = (function () {
  function fmtDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDaysStr(dateStr, delta) {
    const d = new Date(dateStr + "T09:00:00");
    d.setDate(d.getDate() + delta);
    return fmtDate(d);
  }

  function fmtShortMd(dateStr) {
    return dateStr.slice(5).replace("-", ".");
  }

  function getFirstWedOfYear(y) {
    // 2026년은 기존 엑셀 확정(45W=11/01~11/07, 51W=12/13~12/19, 52W=12/20~12/26) 연속성 유지
    if (Number(y) === 2026) {
      return new Date(2025, 11, 31, 9, 0, 0); // 1W(2025-12-28~2026-01-03)의 수요일
    }
    const jan1 = new Date(Number(y), 0, 1, 9, 0, 0);
    const wedOffset = (3 - jan1.getDay() + 7) % 7;
    return new Date(Number(y), 0, 1 + wedOffset, 9, 0, 0);
  }

  function getWeekMetaForDate(dateStr) {
    const d = new Date(dateStr + "T09:00:00");
    const dow = d.getDay(); // 0=일 ~ 6=토
    const sun = new Date(d);
    sun.setDate(d.getDate() - dow);
    const wed = new Date(sun);
    wed.setDate(sun.getDate() + 3);
    const sat = new Date(sun);
    sat.setDate(sun.getDate() + 6);

    const majYear = wed.getFullYear();
    const monthNum = wed.getMonth() + 1;
    const firstWed = getFirstWedOfYear(majYear);
    const weekNum = Math.max(1, Math.round((wed - firstWed) / (7 * 86400000)) + 1);
    const weekCode = `${weekNum}W`;
    const startDate = fmtDate(sun);
    const endDate = fmtDate(sat);
    const monthKey = `${majYear}-${String(monthNum).padStart(2, "0")}`;
    const nthInMonth = Math.floor((wed.getDate() - 1) / 7) + 1;
    const quarterNum = Math.ceil(monthNum / 3);
    const quarterKey = `${quarterNum}Q`;

    return {
      year: majYear,
      yy: String(majYear).slice(2),
      weekNum,
      weekCode,
      startDate,
      endDate,
      weekLabel: `${weekCode} (${fmtShortMd(startDate)}~${fmtShortMd(endDate)})`,
      fullLabel: `${majYear}년 ${monthNum}월 ${nthInMonth}주차 (${weekCode})`,
      monthKey,
      monthLabel: `${majYear}년 ${monthNum}월`,
      quarterKey,
      quarterLabel: `${majYear}년 ${quarterKey}`
    };
  }

  function getNextWeekMeta(endDateStr) {
    return getWeekMetaForDate(addDaysStr(endDateStr, 1));
  }

  function getWeekMetaByCode(weekCode, year) {
    const clean = String(weekCode || "").replace(/[^0-9]/g, "");
    const wNum = parseInt(clean, 10);
    if (!Number.isFinite(wNum) || wNum < 1) return getWeekMetaForDate(window.HSPC.getTodayLocalStr());
    const y = Number(year) || new Date().getFullYear();
    const firstWed = getFirstWedOfYear(y);
    const targetWed = new Date(firstWed.getTime() + (wNum - 1) * 7 * 86400000);
    return getWeekMetaForDate(fmtDate(targetWed));
  }

  function getDatesInWeek(startDate) {
    const out = [];
    for (let i = 0; i < 7; i++) out.push(addDaysStr(startDate, i));
    return out;
  }

  function parseWeekCode(labelOrCode) {
    const m = String(labelOrCode || "").match(/(\d{1,2}W)/i);
    return m ? m[1].toUpperCase() : "";
  }

  function toCanonicalWeekKey(dateStrOrCode, yearHint) {
    if (!dateStrOrCode) return "";
    const raw = String(dateStrOrCode).trim();
    // Already canonical YYYY-NNW
    if (/^\d{4}-\d{2}W$/.test(raw)) return raw;
    // Plan key YYYY-MM-WNN
    const pm = raw.match(/^(\d{4})-(\d{2})-W(\d{1,2})$/);
    if (pm) {
      if (window.HSPC.WEEK_META_2027 && window.HSPC.WEEK_META_2027[raw]) {
        return window.HSPC.WEEK_META_2027[raw].canonicalKey;
      }
      if (pm[1] === "2026" && pm[2] === "12") return `2026-${String(parseInt(pm[3], 10)).padStart(2, "0")}W`;
      return `${pm[1]}-${String(parseInt(pm[3], 10)).padStart(2, "0")}W`;
    }
    // Date string YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const m = getWeekMetaForDate(raw);
      return `${m.year}-${String(m.weekNum).padStart(2, "0")}W`;
    }
    // Short week code e.g. 51W or 1W
    const sm = raw.match(/^(\d{1,2})W$/i);
    if (sm) {
      const wn = parseInt(sm[1], 10);
      const y = yearHint || (wn >= 51 ? 2026 : 2027);
      return `${y}-${String(wn).padStart(2, "0")}W`;
    }
    return raw;
  }

  return {
    addDaysStr,
    getWeekMetaForDate,
    getNextWeekMeta,
    getWeekMetaByCode,
    getDatesInWeek,
    parseWeekCode,
    toCanonicalWeekKey
  };
})();

window.HSPC.createInitialState = function createInitialState() {
  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

  // 주가 시트(Rows 3..42: 11/01~12/10) 정확한 OHLCV & 주체별 수급
  const stockRows = [
    ["2026-11-01", 184120, 112450, 46300, 342870, 10800, 11500, 10800, 11350, 1350, 13.50, "DAILY_FROZEN"],
    ["2026-11-02", 42450, 284193, 162484, 489127, 12200, 13850, 12050, 13400, 2050, 18.06, "DAILY_FROZEN"],
    ["2026-11-03", -311196, 112854, 198342, 523847, 14250, 14400, 12800, 13100, -300, -2.24, "DAILY_FROZEN"],
    ["2026-11-04", -440314, 198421, 241893, 612483, 14050, 15100, 13800, 14650, 1550, 11.83, "DAILY_FROZEN"],
    ["2026-11-05", -184358, 312849, -128491, 784192, 16500, 16500, 12850, 13050, -1600, -10.92, "DAILY_FROZEN"],
    ["2026-11-06", -432315, 284105, 348210, 721438, 14200, 15000, 14150, 14800, 1750, 13.41, "DAILY_FROZEN"],
    ["2026-11-07", -102443, -112450, 214893, 648391, 15600, 16100, 13900, 14250, -550, -3.72, "DAILY_FROZEN"],
    ["2026-11-08", -413600, 224190, 189410, 584120, 14500, 14850, 14400, 14780, 530, 3.72, "WEEKLY_RERATING"],
    ["2026-11-09", -399600, 215400, 184200, 612450, 14780, 15300, 14780, 15050, 270, 1.83, "DAILY_FROZEN"],
    ["2026-11-10", -460570, 248120, 212450, 648900, 15050, 15450, 14900, 15250, 200, 1.33, "DAILY_FROZEN"],
    ["2026-11-11", -218912, 138417, 94223, 589200, 15250, 15350, 15020, 15180, -70, -0.46, "DAILY_FROZEN"],
    ["2026-11-12", -212534, 125433, 104127, 542163, 15180, 15400, 15120, 15320, 140, 0.92, "DAILY_FROZEN"],
    ["2026-11-13", -89612, 184327, -112843, 489213, 15320, 15480, 15250, 15360, 40, 0.26, "DAILY_FROZEN"],
    ["2026-11-14", -41283, 92438, -58914, 318467, 15380, 15410, 15190, 15240, -120, -0.78, "DAILY_FROZEN"],
    ["2026-11-15", -86147, 54812, 38491, 412839, 15310, 15520, 15270, 15480, 240, 1.57, "WEEKLY_RERATING"],
    ["2026-11-16", -321411, 154233, 112847, 482134, 15510, 15640, 15090, 15160, -320, -2.07, "DAILY_FROZEN"],
    ["2026-11-17", -276351, 124810, 98320, 512431, 15200, 15340, 14850, 14920, -240, -1.58, "DAILY_FROZEN"],
    ["2026-11-18", -341838, 168423, 134597, 496743, 14980, 15280, 14940, 15210, 290, 1.94, "DAILY_FROZEN"],
    ["2026-11-19", 18943, -142619, 96412, 534827, 14960, 15020, 14760, 14850, -360, -2.37, "DAILY_FROZEN"],
    ["2026-11-20", -354371, 189417, 142836, 561943, 14930, 15240, 14900, 15170, 320, 2.15, "DAILY_FROZEN"],
    ["2026-11-21", -398417, 214682, 167931, 618473, 15250, 15680, 15210, 15590, 420, 2.77, "DAILY_FROZEN"],
    ["2026-11-22", -74289, 42318, 19642, 429617, 15640, 15730, 15540, 15660, 70, 0.45, "WEEKLY_RERATING"],
    ["2026-11-23", -336847, 187429, 124683, 684917, 15740, 16080, 15690, 16020, 360, 2.30, "DAILY_FROZEN"],
    ["2026-11-24", -156938, 83419, 54829, 573849, 16120, 16240, 15960, 16070, 50, 0.31, "DAILY_FROZEN"],
    ["2026-11-25", 163819, -118462, -64291, 619473, 16160, 16230, 15820, 15930, -140, -0.87, "DAILY_FROZEN"],
    ["2026-11-26", 236417, -162843, -94718, 648371, 15880, 15990, 15610, 15720, -210, -1.32, "DAILY_FROZEN"],
    ["2026-11-27", -203647, 114382, 68914, 634827, 15790, 16010, 15730, 15940, 220, 1.40, "DAILY_FROZEN"],
    ["2026-11-28", -265318, 154283, 89641, 587429, 16010, 16340, 15920, 16210, 270, 1.69, "DAILY_FROZEN"],
    ["2026-11-29", -298412, 124618, 81349, 481927, 16240, 16420, 16180, 16350, 140, 0.86, "WEEKLY_RERATING"],
    ["2026-11-30", -415850, 184320, 112680, 648912, 16380, 16560, 16220, 16470, 120, 0.73, "DAILY_FROZEN"],
    ["2026-12-01", -562920, 274180, 168540, 984620, 17920, 18540, 17680, 18120, 1650, 10.02, "MONTHLY_RERATING"],
    ["2026-12-02", -438194, 198643, 114328, 742815, 18280, 18580, 17890, 18430, 310, 1.71, "DAILY_FROZEN"],
    ["2026-12-03", -331742, 142386, 84519, 618473, 18390, 18540, 18080, 18460, 30, 0.16, "DAILY_FROZEN"],
    ["2026-12-04", 186460, -118463, -74219, 684917, 18410, 18560, 18040, 18210, -250, -1.35, "DAILY_FROZEN"],
    ["2026-12-05", 148194, -94617, -61843, 593742, 18160, 18290, 17840, 17920, -290, -1.59, "DAILY_FROZEN"],
    ["2026-12-06", 141852, -98421, -54719, 642387, 18240, 18410, 17630, 17730, -190, -1.06, "WEEKLY_RERATING"],
    ["2026-12-07", 128951, -89314, -47628, 587432, 17680, 17810, 17410, 17490, -240, -1.35, "DAILY_FROZEN"],
    ["2026-12-08", -76419, 42186, 28741, 618943, 17440, 17680, 17280, 17590, 100, 0.57, "DAILY_FROZEN"],
    ["2026-12-09", -62891, 38412, 19654, 694518, 17450, 17860, 17330, 17570, -20, -0.11, "DAILY_FROZEN"],
    ["2026-12-10", 63791, -46832, -21548, 658214, 17510, 17640, 17440, 17470, -100, -0.57, "DAILY_FROZEN"]
  ];

  // 실적 시트(Rows 4..44: 11/01~12/11) 정확한 일간 성과
  // [date, rndA, rndG, studyMin, workedOut, hcVol, hcUpper, weight, kcal, carb, prot, fat, inc, exp, stockDelta, deposit, sleepHours]
  const perfRows = {
    "2026-11-01": [0, 0, 42, false, 0, 0, 67.1, 2063, 213, 105, 75, 128500, 0, 0, 0, 8.0],
    "2026-11-02": [3.5, 3, 291, true, 9405, 9405, 67.8, 2527, 282, 137, 74, 0, 0, 100079, 0, 9.0],
    "2026-11-03": [2.17, 2.5, 376, true, 9852, 9852, 67.8, 2014, 234, 117, 56, 0, 2000, -451615, 0, 9.5],
    "2026-11-04": [1.5, 2.33, 380, true, 9330, 285, 67.8, 2756, 267, 155, 97, 0, 66150, 152794, 0, 3.5],
    "2026-11-05": [0.5, 2.33, 226, false, 0, 0, 67.8, 3296, 273, 201, 142, 600, 4090, -218437, 0, 9.5],
    "2026-11-06": [1.83, 2, 357, true, 8274, 8274, 68.2, 2273, 273, 114, 65, 632110, 4850, -944776, 0, 6.5],
    "2026-11-07": [0, 2.5, 53, true, 9428, 3961, 67.9, 889, 104, 37, 31, 0, 13407, 199770, 0, 7.5],
    "2026-11-08": [0.75, 1, 283, false, 0, 0, 67.5, 2143, 234, 104, 81, 0, 0, 0, 0, 6.0],
    "2026-11-09": [1.08, 2.33, 305, true, 8955, 8955, 68.0, 2803, 333, 156, 74, 0, 86527, 80923, 0, 6.0],
    "2026-11-10": [0.5, 1.33, 58, true, 10210, 10210, 68.4, 2126, 227, 87, 82, 0, 2000, 611747, 0, 10.5],
    "2026-11-11": [0.375, 1.08, 138, true, 10470, 1380, 67.8, 2500, 219, 146, 87, 0, 2000, -38342, 0, 7.0],
    "2026-11-12": [0.875, 1, 261, false, 0, 0, 67.8, 1927, 132, 162, 79, 0, 2000, 158904, 0, 11.0],
    "2026-11-13": [1.25, 1.25, 379, true, 11681, 11681, 67.5, 2419, 303, 141, 55, 0, 9213, -65137, 0, 7.0],
    "2026-11-14": [0, 6, 0, true, 9715, 4220, 67.5, 3448, 420, 134, 122, 21048, 32001, -124435, 0, 8.0],
    "2026-11-15": [45, 0, 125, false, 0, 0, 68.5, 1124, 117, 78, 33, 0, 0, 0, 0, 3.5],
    "2026-11-16": [0, 32, 122, true, 9824, 9824, 67.5, 3716, 506, 149, 100, 6000, 32800, -247157, 0, 9.5],
    "2026-11-17": [0, 31, 33, true, 11316, 11316, 68.3, 2975, 341, 134, 103, 0, 22390, -351359, 0, 7.5],
    "2026-11-18": [40, 32, 257, true, 10890, 450, 68.3, 2819, 299, 154, 74, 0, 8400, -75457, 0, 9.5],
    "2026-11-19": [0, 31, 30, false, 0, 0, 69.3, 1440, 172, 51, 39, 0, 12200, 77524, 0, 6.0],
    "2026-11-20": [63, 32, 94, true, 10756, 10756, 67.3, 1855, 221, 75, 69, 80000, 0, -697701, 720000, 10.0],
    "2026-11-21": [54, 0, 158, true, 14745, 8220, 67.4, 2988, 363, 147, 88, 0, 99122, -637890, 0, 8.5],
    "2026-11-22": [26, 0, 174, false, 0, 0, 68.2, 2814, 380, 131, 75, 0, 2298, 0, 0, 6.5],
    "2026-11-23": [86, 24, 305, true, 11468, 11468, 68.5, 2655, 360, 134, 56, 0, 37000, -80850, 0, 8.5],
    "2026-11-24": [26, 24, 184, false, 0, 0, 68.9, 3011, 340, 138, 101, 0, 11400, 1030229, 0, 10.5],
    "2026-11-25": [14, 24, 99, true, 11575, 11575, 69.0, 2641, 272, 143, 85, 0, 7600, -810710, 0, 9.5],
    "2026-11-26": [0, 24, 0, false, 0, 0, 69.1, 2492, 123, 83, 120, 0, 115350, 114705, 0, 6.5],
    "2026-11-27": [26, 24, 129, true, 13492, 13492, 69.1, 2090, 343, 78, 43, 0, 44000, 474995, 0, 9.5],
    "2026-11-28": [0, 0, 75, true, 10590, 4110, 69.1, 1945, 221, 58, 78, 91, 27600, 266257, 0, 6.0],
    "2026-11-29": [0, 0, 93, false, 0, 0, 69.2, 3363, 389, 180, 106, 0, 70630, 0, 0, 7.0],
    "2026-11-30": [66, 40, 291, true, 8260, 8260, 68.7, 3235, 311, 167, 127, 0, 20400, 217341, 0, 9.5],
    "2026-12-01": [28, 40, 102, true, 7475, 7475, 69.3, 1886, 138, 156, 66, 0, 45000, 216277, 0, 12.0],
    "2026-12-02": [12, 40, 123, true, 7710, 300, 68.5, 2257, 314, 111, 44, 0, 29900, 291933, 0, 5.0],
    "2026-12-03": [46, 40, 281, true, 11974, 11974, 69.7, 2986, 326, 147, 95, 0, 37650, 78123, 0, 8.5],
    "2026-12-04": [0, 34, 0, true, 11710, 3840, 70.0, 4152, 193, 260, 173, 0, 10490, -211131, 0, 5.0],
    "2026-12-05": [4, 42, 24, false, 0, 0, 69.23, 1581, 121, 88, 78, 0, 124590, -208446, 0, 13.0],
    "2026-12-06": [0, 0, 0, false, 0, 0, 69.9, 1376, 186, 42, 49, 0, 0, 0, 0, 5.0],
    "2026-12-07": [0, 0, 0, false, 0, 0, 68.6, 382, 19, 22, 24, 0, 10000, -85566, 0, 13.5],
    "2026-12-08": [30, 54, 236, true, 15690, 15690, 67.5, 2732, 278, 143, 90, 652730, 14000, -24008, 0, 7.0],
    "2026-12-09": [52, 54, 345, true, 9287, 9287, 68.5, 2881, 301, 162, 88, 0, 7000, -187393, 0, 6.0],
    "2026-12-10": [8, 54, 83, true, 10693, 450, 68.5, 2794, 247, 155, 119, 0, 24500, 244342, 0, 9.5],
    // 12월 11일: 엑셀 시트 부분 입력 (R&D 실적/순공시간, 주식변동, 주가 미입력)
    "2026-12-11": [null, 54, null, true, 15708, 15708, 68.8, 2267, 240, 143, 70, 0, 7500, null, 0, 11.0]
  };

  function buildDefaultSleepSlots(sleepHours) {
    const slots = new Array(48).fill(false);
    const count = Math.max(0, Math.min(48, Math.round((sleepHours || 0) * 2)));
    // 기본 야간 수면 패턴(03:00 = index 4부터 배치)
    const startIdx = 4;
    for (let k = 0; k < count; k++) {
      slots[(startIdx + k) % 48] = true;
    }
    return slots;
  }

  // 주간 인바디 / 규칙성 확정치 (실적 시트 45W~50W)
  const weeklyInbody = {
    "2026-11-01": { muscleKg: 31.6, fatKg: 13.6, fatPct: 19.6 },
    "2026-11-08": { muscleKg: 31.6, fatKg: 13.6, fatPct: 19.5 },
    "2026-11-15": { muscleKg: 31.1, fatKg: 13.9, fatPct: 20.2 },
    "2026-11-22": { muscleKg: 31.8, fatKg: 14.0, fatPct: 20.0 },
    "2026-11-29": { muscleKg: 31.7, fatKg: 14.5, fatPct: 20.6 },
    "2026-12-06": { muscleKg: 31.8, fatKg: 13.5, fatPct: 19.4 }
  };

  const inbodySeries = [
    { date: "2025-08-23", muscleKg: 31.6, fatKg: 14.6, fatPct: 20.7 },
    { date: "2025-08-30", muscleKg: 31.8, fatKg: 13.9, fatPct: 20.0 },
    { date: "2025-09-06", muscleKg: 31.3, fatKg: 15.1, fatPct: 21.5 },
    { date: "2025-09-13", muscleKg: 32.3, fatKg: 13.8, fatPct: 19.6 },
    { date: "2025-09-20", muscleKg: 31.7, fatKg: 15.7, fatPct: 22.0 },
    { date: "2025-09-27", muscleKg: 31.9, fatKg: 15.7, fatPct: 21.8 },
    { date: "2025-10-04", muscleKg: 31.6, fatKg: 16.2, fatPct: 22.4 },
    { date: "2025-10-11", muscleKg: 30.7, fatKg: 17.5, fatPct: 24.4 },
    { date: "2025-10-18", muscleKg: 31.7, fatKg: 16.9, fatPct: 23.2 },
    { date: "2025-11-01", muscleKg: 30.8, fatKg: 17.5, fatPct: 24.4 },
    { date: "2025-11-08", muscleKg: 30.9, fatKg: 17.1, fatPct: 23.8 },
    { date: "2025-11-15", muscleKg: 30.7, fatKg: 17.5, fatPct: 24.4 },
    { date: "2025-11-22", muscleKg: 30.5, fatKg: 16.7, fatPct: 23.7 },
    { date: "2025-11-29", muscleKg: 30.3, fatKg: 16.5, fatPct: 23.6 },
    { date: "2025-12-06", muscleKg: 31.2, fatKg: 16.4, fatPct: 23.0 },
    { date: "2025-12-13", muscleKg: 30.7, fatKg: 16.7, fatPct: 22.6 },
    { date: "2025-12-20", muscleKg: 30.1, fatKg: 16.5, fatPct: 23.8 },
    { date: "2026-01-03", muscleKg: 30.0, fatKg: 16.6, fatPct: 23.8 },
    { date: "2026-01-10", muscleKg: 29.8, fatKg: 16.6, fatPct: 23.8 },
    { date: "2026-01-17", muscleKg: 30.1, fatKg: 15.8, fatPct: 22.9 },
    { date: "2026-01-24", muscleKg: 30.6, fatKg: 14.9, fatPct: 21.6 },
    { date: "2026-01-31", muscleKg: 31.0, fatKg: 14.4, fatPct: 20.9 },
    { date: "2026-02-07", muscleKg: 30.4, fatKg: 15.2, fatPct: 22.1 },
    { date: "2026-02-14", muscleKg: 30.8, fatKg: 15.5, fatPct: 22.2 },
    { date: "2026-02-28", muscleKg: 30.5, fatKg: 15.1, fatPct: 21.9 },
    { date: "2026-03-07", muscleKg: 31.2, fatKg: 15.2, fatPct: 21.5 },
    { date: "2026-03-14", muscleKg: 30.9, fatKg: 15.3, fatPct: 21.9 },
    { date: "2026-03-21", muscleKg: 31.1, fatKg: 16.3, fatPct: 22.9 },
    { date: "2026-03-28", muscleKg: 31.3, fatKg: 15.1, fatPct: 21.5 },
    { date: "2026-04-04", muscleKg: 29.5, fatKg: 17.1, fatPct: 24.8 },
    { date: "2026-04-11", muscleKg: 30.7, fatKg: 16.0, fatPct: 22.8 },
    { date: "2026-04-18", muscleKg: 31.2, fatKg: 16.7, fatPct: 22.2 },
    { date: "2026-04-25", muscleKg: 30.5, fatKg: 16.4, fatPct: 23.4 },
    { date: "2026-05-02", muscleKg: 30.9, fatKg: 15.9, fatPct: 22.6 },
    { date: "2026-05-16", muscleKg: 31.0, fatKg: 15.5, fatPct: 22.1 },
    { date: "2026-05-23", muscleKg: 30.7, fatKg: 15.9, fatPct: 22.6 },
    { date: "2026-05-30", muscleKg: 30.5, fatKg: 16.0, fatPct: 22.9 },
    { date: "2026-06-06", muscleKg: 29.6, fatKg: 17.0, fatPct: 24.4 },
    { date: "2026-06-13", muscleKg: 29.7, fatKg: 17.4, fatPct: 24.8 },
    { date: "2026-06-20", muscleKg: 31.0, fatKg: 14.9, fatPct: 21.5 },
    { date: "2026-06-27", muscleKg: 30.2, fatKg: 16.2, fatPct: 23.2 },
    { date: "2026-07-04", muscleKg: 30.3, fatKg: 16.4, fatPct: 22.4 },
    { date: "2026-07-11", muscleKg: 30.1, fatKg: 16.1, fatPct: 22.2 },
    { date: "2026-07-18", muscleKg: 30.0, fatKg: 14.5, fatPct: 21.5 },
    { date: "2026-07-25", muscleKg: 30.8, fatKg: 13.1, fatPct: 19.4 },
    { date: "2026-08-01", muscleKg: 30.7, fatKg: 13.0, fatPct: 19.4 },
    { date: "2026-08-08", muscleKg: 29.9, fatKg: 14.2, fatPct: 21.2 },
    { date: "2026-08-15", muscleKg: 30.8, fatKg: 13.4, fatPct: 19.8 },
    { date: "2026-08-22", muscleKg: 30.2, fatKg: 13.5, fatPct: 20.3 },
    { date: "2026-08-29", muscleKg: 30.9, fatKg: 12.8, fatPct: 19.0 },
    { date: "2026-09-05", muscleKg: 30.7, fatKg: 13.0, fatPct: 19.4 },
    { date: "2026-09-12", muscleKg: 30.3, fatKg: 13.9, fatPct: 20.6 },
    { date: "2026-09-19", muscleKg: 31.6, fatKg: 12.9, fatPct: 18.8 },
    { date: "2026-09-26", muscleKg: 31.6, fatKg: 12.6, fatPct: 18.4 },
    { date: "2026-10-03", muscleKg: 30.9, fatKg: 14.1, fatPct: 20.6 },
    { date: "2026-10-10", muscleKg: 31.1, fatKg: 13.6, fatPct: 20.0 },
    { date: "2026-10-17", muscleKg: 31.0, fatKg: 13.1, fatPct: 19.5 },
    { date: "2026-10-24", muscleKg: 30.5, fatKg: 13.9, fatPct: 20.6 },
    { date: "2026-10-31", muscleKg: 31.2, fatKg: 13.9, fatPct: 20.2 },
    { date: "2026-11-07", muscleKg: 31.6, fatKg: 13.6, fatPct: 19.6 },
    { date: "2026-11-14", muscleKg: 31.6, fatKg: 13.5, fatPct: 19.6 },
    { date: "2026-11-21", muscleKg: 31.1, fatKg: 13.9, fatPct: 20.2 },
    { date: "2026-11-28", muscleKg: 31.8, fatKg: 14.0, fatPct: 20.0 },
    { date: "2026-12-05", muscleKg: 31.7, fatKg: 14.5, fatPct: 20.6 },
    { date: "2026-12-12", muscleKg: 31.8, fatKg: 13.5, fatPct: 19.4 }
  ];

  const dailyRecords = stockRows.map((s, idx) => {
    const [date, retail, inst, foreign, volume, open, high, low, close, change, changePct, mode] = s;
    const prevClose = idx === 0 ? 10000 : stockRows[idx - 1][8];
    const p = perfRows[date];
    const [rndA, rndG, studyMin, workedOut, hcVol, hcUpper, weight, kcal, carb, prot, fat, inc, exp, stockDelta, deposit, sleepH] = p;
    const dObj = new Date(date + "T09:00:00");
    const dayOfWeek = DAYS[dObj.getDay()];
    const sharesAtDate = date <= "2026-11-30" ? 1000000 : date <= "2026-12-04" ? 850000 : 813778;
    const otherCorp = idx === 0 ? 0 : -(retail + inst + foreign);
    const sleepMin = Math.round(sleepH * 60);

    return {
      date,
      dayOfWeek,
      sessionStatus: "CLOSED",
      preMarket: {
        expectedOpen: open,
        keyWatchPoints: [],
        infraShock: sleepMin > 0 && sleepMin < 240
      },
      actuals: {
        rnd: {
          guidancePages: rndG,
          completedPages: rndA,
          isConstitutionalLaw: date >= "2026-11-18",
          studyMinutes: studyMin,
          note: ""
        },
        healthcare: {
          workedOut,
          routineName: workedOut ? (hcUpper === hcVol ? "Upper/Push/Pull" : "Legs/Mixed") : "휴식일",
          volumeKg: hcVol,
          upperVolumeKg: hcUpper,
          volumeDeltaKg: 0,
          weightKg: weight,
          kcal,
          carbG: carb,
          proteinG: prot,
          fatG: fat,
          isMondayInbody: !!weeklyInbody[date],
          inbodyW1: weeklyInbody[date] || null,
          note: ""
        },
        finance: {
          income: inc,
          expense: exp,
          fixedExpense: 0,
          stockDelta,
          partTimeMinutes: dayOfWeek === "일" ? 300 : 0,
          depositDeltaExcluded: deposit,
          note: ""
        },
        media: { workSummary: "", views: 0, watchHours: 0, subscribersDelta: 0 },
        infra: {
          sleepTime: "03:00",
          wakeTime: "11:30",
          sleepSlots: buildDefaultSleepSlots(sleepH),
          totalSleepMinutes: sleepMin,
          napMinutes: 0,
          regularityScore: sleepMin < 240 ? 28 : sleepMin >= 420 && sleepMin <= 540 ? 55 : 40,
          note: ""
        }
      },
      market: {
        open, high, low, close, prevClose, change, changePct,
        volume,
        marketCap: close * sharesAtDate,
        sensitivityMode: mode,
        reRatingTrigger: mode === "DAILY_FROZEN" ? "NONE" : mode === "WEEKLY_RERATING" ? "WEEKLY_EARNINGS" : "MONTHLY_EARNINGS",
        anomalyDivisions: ["rnd", "healthcare"],
        orderFlow: { inst, foreign, retail, otherCorp }
      }
    };
  });

  // 엑셀 자본 시트 45W~49W 확정 재무제표 히스토리 (50W는 normalizeState에서 실측 dailyRecords 기반 자동 정산)
  const weeklyEarningsHistory = [
    {
      weekCode: "45W", startDate: "2026-11-01", endDate: "2026-11-07",
      weekLabel: "45W (11.01~11.07)", closedAt: "2026-11-07",
      avgClose: 13514,
      balanceSheet: { assets: 15210667927, cash: 10124443427, tangible: 0, investment: 5086224500, equity: 15210667927, debt: 0 },
      incomeStatement: { revenue: 246122413, rndRev: 119500000, hcRev: 105289000, infraRev: 21333413, cogs: 32434286, grossProfit: 213688127, depreciation: 0, sga: 9049700, operatingProfit: 204638427, nonOpProfit: 0, financialIncome: -40097500, netIncome: 164540927 },
      cashFlow: { endingCash: 10124443427, operating: 164540927, investing: -40097500, financing: 10000000000 },
      irQuestions: [], ceoAnswers: {}
    },
    {
      weekCode: "46W", startDate: "2026-11-08", endDate: "2026-11-14",
      weekLabel: "46W (11.08~11.14)", closedAt: "2026-11-14",
      avgClose: 15169,
      balanceSheet: { assets: 15476227094, cash: 10325531794, tangible: 0, investment: 5150695300, equity: 15476227094, debt: 0 },
      incomeStatement: { revenue: 186396238, rndRev: 83608333, hcRev: 81031000, infraRev: 21756905, cogs: 36404571, grossProfit: 149991667, depreciation: 0, sga: 13374100, operatingProfit: 136617567, nonOpProfit: 0, financialIncome: 64470800, netIncome: 201088367 },
      cashFlow: { endingCash: 10390002594, operating: 201088367, investing: 64470800, financing: 0 },
      irQuestions: [], ceoAnswers: {}
    },
    {
      weekCode: "47W", startDate: "2026-11-15", endDate: "2026-11-21",
      weekLabel: "47W (11.15~11.21)", closedAt: "2026-11-21",
      avgClose: 15197,
      balanceSheet: { assets: 16072827094, cash: 7784735794, tangible: 3250000000, investment: 5038091300, equity: 14572827094, debt: 1500000000 },
      incomeStatement: { revenue: 155102709, rndRev: 77350000, hcRev: 56207550, infraRev: 21545159, cogs: 36473143, grossProfit: 118629566, depreciation: 32500000, sga: 17491200, operatingProfit: 68638366, nonOpProfit: -1121918, financialIncome: -112604000, netIncome: -45087552 },
      cashFlow: { endingCash: 7722893124, operating: -12587552, investing: -3250000000, financing: 595478082 },
      irQuestions: [], ceoAnswers: {}
    },
    {
      weekCode: "48W", startDate: "2026-11-22", endDate: "2026-11-28",
      weekLabel: "48W (11.22~11.28)", closedAt: "2026-11-28",
      avgClose: 15936,
      balanceSheet: { assets: 14960527094, cash: 6572964094, tangible: 3250000000, investment: 5137563000, equity: 13460527094, debt: 1500000000 },
      incomeStatement: { revenue: 216807155, rndRev: 81358333, hcRev: 114581250, infraRev: 20867571, cogs: 38245714, grossProfit: 178561440, depreciation: 32500000, sga: 24524800, operatingProfit: 121536640, nonOpProfit: -1121918, financialIncome: 99471700, netIncome: 219886423 },
      cashFlow: { endingCash: 6861857629, operating: 252386423, investing: 0, financing: -1113421918 },
      irQuestions: [], ceoAnswers: {}
    },
    {
      weekCode: "49W", startDate: "2026-11-29", endDate: "2026-12-05",
      weekLabel: "49W (11.29~12.05)", closedAt: "2026-12-05",
      avgClose: 17709,
      balanceSheet: { assets: 13976227094, cash: 5550254394, tangible: 3250000000, investment: 5175972700, equity: 12476227094, debt: 1500000000 },
      incomeStatement: { revenue: 153801192, rndRev: 75833333, hcRev: 59985450, infraRev: 17982409, cogs: 42500571, grossProfit: 111300621, depreciation: 32500000, sga: 24156000, operatingProfit: 54644621, nonOpProfit: -1193836, financialIncome: 38409700, netIncome: 91860485 },
      cashFlow: { endingCash: 6001918114, operating: 124360485, investing: 0, financing: -984300000 },
      irQuestions: [], ceoAnswers: {}
    }
  ];

  // 2026년 11월 월간 확정 재무제표 (엑셀 '자본' 시트 45W~48W 합산 교정치: 연 이자 5,850만 오기 수정 -> -2,243,836원)
  const monthlyEarningsHistory = [
    {
      monthKey: "2026-11",
      label: "2026년 11월",
      closedAt: "2026-11-30",
      isClosed: true,
      weekCodes: ["45W", "46W", "47W", "48W"],
      incomeStatement: {
        revenue: 804428515,
        rndRev: 361816666,
        hcRev: 357108800,
        infraRev: 85503048,
        cogs: 143557714,
        grossProfit: 660870800,
        depreciation: 65000000,
        sga: 64439800,
        operatingProfit: 531431000,
        nonOpProfit: -2243836,
        financialIncome: 11241000,
        netIncome: 540428165
      },
      metrics: {
        endingCash: 6861857629,
        sharesOutstanding: 850000,
        avgClose: 14954,
        eps: 8291,
        per: 1.99,
        roe: 48.3,
        ros: 67.2,
        cumRevenue: 804428515,
        cumNetIncome: 540428165
      }
    }
  ];

  // 과거 증권가 D-1 컨센서스 실데이터 스냅샷 (기존 파일들 원본 메모 검증치)
  const consensusHistory = {
    "W:48W": { revenue: 152000000, operatingProfit: 128000000, netIncome: 119000000, eps: 4630, source: "261128_주간_가이던스.txt" },
    "W:49W": { revenue: 158000000, operatingProfit: 57000000, netIncome: -10000000, eps: 5485, source: "261205_주간_가이던스.txt" },
    "W:50W": { revenue: 186000000, operatingProfit: 96000000, netIncome: 94800000, eps: 8500, source: "50W 가이던스 기반 독립 추정" },
    "W:51W": { revenue: 188000000, operatingProfit: 98000000, netIncome: 96800000, eps: 8800, source: "51W 가이던스 기반 독립 추정" },
    "M:2026-11": { revenue: 575000000, operatingProfit: 270000000, netIncome: 115000000, eps: 5750, source: "261130_월간_가이던스.txt" },
    "M:2026-12": { revenue: 640000000, operatingProfit: 365000000, netIncome: 325000000, eps: 3824, source: "261130_월간_가이던스.txt (가이던스 중앙값)" }
  };

  const bondHistory = [
    {
      id: "bh-47w",
      date: "2026-11-15",
      type: "BORROW",
      amount: 1500000000,
      baseRate: 0.03,
      creditRating: "A+",
      totalRate: 0.039,
      memo: "47W 사모사채 최초 발행 (15억)"
    },
    {
      id: "bh-49w",
      date: "2026-11-29",
      type: "RATE_CHANGE",
      amount: 0,
      baseRate: 0.0325,
      creditRating: "A+",
      totalRate: 0.0415,
      memo: "49W 기준금리 조정 (3.00% → 3.25%)"
    }
  ];

  const todayStr = window.HSPC.getTodayLocalStr();

  return {
    version: "2.0.0",
    migrations: {},
    sectionUpdatedAt: {
      dailyRecords: 0,
      partialRecords: 0,
      plans: 0,
      study: 0,
      workout: 0,
      studyTimer: 0,
      news: 0,
      approvals: 0,
      orchestration: 0,
      intraday: 0,
      settings: 0
    },
    deletedIds: {
      customEvents: {},
      timerLogs: {},
      reports: {},
      approvals: {}
    },
    approvals: [],
    notifiedApprovalIds: [],
    orchestration: {
      updatedAt: null,
      agentStatus: null,
      handoffs: []
    },
    company: {
      ticker: "HSPC",
      name: "HSPC Corp.",
      sharesOutstanding: 813778,
      equityBookValue: 14572827094, // 자본 시트 U6 (ROE 계산 기준자본)
      cashBalance: 5228728440, // 자본 시트 AK9
      buyback: {
        totalLimit: 3000000000,
        executedAmount: 3000000000,
        cancelledShares: 186222,
        dailyPlannedShares: 0
      },
      bond: {
        principal: 1500000000,
        baseRate: 0.0325,
        creditRating: "A+"
      },
      bondHistory
    },

    weeklyGuidance: {
      weekLabel: "2026년 12월 3주차 (51W)",
      startDate: "2026-12-13",
      endDate: "2026-12-19",
      rnd: {
        targetPages: 270,
        dailyTargetPages: 54,
        targetStudyMinutes: 1200,
        dailyTargetStudyMinutes: 240,
        subjectNote: "헌법 진도 및 순공시간 20h 돌파"
      },
      healthcare: {
        targetWorkouts: 5,
        targetWeeklyVolumeKg: 59777,
        targetKcal: 2553,
        targetCarbG: 308,
        targetProteinG: 138,
        targetFatG: 85,
        routineName: "2026 9th Routine"
      },
      finance: {
        weeklyVariableLimit: 100000,
        expectedFixedExpense: 52050,
        note: "고정비 제외 주간 10만원 한도 관리"
      },
      media: {
        active: false,
        note: "R&D 사업부 정상화 전까지 후순위"
      },
      infra: {
        minSleepMinutes: 420,
        maxSleepMinutes: 540,
        minRegularity: 50,
        note: "평균 수면 7~9시간, 규칙성 50점 이상 방어"
      }
    },

    // 엑셀 11/01~12/10 확정 시세 + 12/11 부분 입력 데이터 보관
    dailyRecords,
    partialRecords: {
      "2026-12-11": {
        date: "2026-12-11",
        dayOfWeek: "금",
        actuals: {
          rnd: { guidancePages: 54, completedPages: null, isConstitutionalLaw: true, studyMinutes: null, note: "엑셀 12/11 부분 입력" },
          healthcare: { workedOut: true, routineName: "Upper/Push/Pull", volumeKg: 15708, upperVolumeKg: 15708, volumeDeltaKg: 0, weightKg: 68.8, kcal: 2267, carbG: 240, proteinG: 143, fatG: 70, isMondayInbody: false, inbodyW1: null, note: "" },
          finance: { income: 0, expense: 7500, fixedExpense: 0, stockDelta: null, partTimeMinutes: 0, depositDeltaExcluded: 0, note: "" },
          media: { workSummary: "", views: 0, watchHours: 0, subscribersDelta: 0 },
          infra: { sleepTime: "03:00", wakeTime: "14:00", sleepSlots: buildDefaultSleepSlots(11.0), totalSleepMinutes: 660, napMinutes: 0, regularityScore: 42, note: "" }
        }
      }
    },

    // 장기 체중 트래커 히스토리 (2019.08~2026.10 실측 데이터; 11/01~12/11은 dailyRecords 연동)
    externalWeightHistory: (window.HSPC.WEIGHT_SEED || []).slice(),

    // 인바디 시계열 (매주 월요일 측정치 + 4주 평균선 산출용)
    inbodySeries,

    // 예적금 계좌 (v10.0 하위 속성 분리: youth 만기/ISA, housing 회차/공제, 월 72만 depositDeltaExcluded 제외)
    savingsAccounts: {
      asOfDate: "2026-12-16",
      monthlyDay: 22,
      accounts: [
        { id: "youth", name: "청년도약계좌", balance: 18200000, monthlyDeposit: 700000, maturityDate: "2029-06-22", isaTransferReady: true, assetClass: "saving" },
        { id: "housing", name: "청약통장", balance: 6660000, monthlyDeposit: 20000, paidCount: 68, annualDeductionCap: 3000000, assetClass: "housing" }
      ]
    },

    // v10.0 신규 스키마 9종 계약 초기값
    schemaVersion: 10,
    fy2026ClosingSnapshot: null,
    agentColumns: [],
    offDays: {},
    routineChecks: {},
    routineLayouts: {},
    mediaMonthlySnapshots: {},
    inbodyUnavailable: {},
    carryOverTray: [],
    deletedIds: { customEvents: {}, timerLogs: {}, reports: {}, approvals: {}, carryOverTray: {} },
    financeMeta: {
      availableCashKrw: 0,
      idleCashKrw: 0,
      stockPortfolioValue: 0,
      usdKrwRef: 1380,
      rewardSpentByMonth: {}
    },

    // 공시 및 증권가 리포트 보관함
    publishedReports: [],

    // 캘린더 커스텀 일정
    customEvents: [],

    // 연도별 마스터 플랜 (만다라트 + 연간 주요 일정 + Q/M/W 세분화)
    plans: {
      "2027": window.HSPC.createDefaultPlanForYear ? window.HSPC.createDefaultPlanForYear("2027") : null
    },

    // 열품타 대체 내장 공부 타이머 상태
    studyTimer: {
      subject: "헌법",
      running: false,
      startedAtMs: null,
      accumulatedSec: 0,
      logs: [] // [{ id, date, subject, startTime, endTime, minutes }]
    },

    weeklyEarningsHistory,
    monthlyEarningsHistory,
    consensusHistory,
    marketEvents: [],
    news: [],

    // 기준일은 항상 오늘(getTodayLocalStr)로 시작 · 요일별 루틴 자동 매칭 (Pull 고정 제거)
    activeDraft: {
      date: todayStr,
      dayOfWeek: DAYS[new Date(todayStr + "T09:00:00").getDay()],
      reRatingTrigger: "AUTO",
      actuals: {
        rnd: { guidancePages: 54, completedPages: null, isConstitutionalLaw: true, studyMinutes: null, note: "" },
        healthcare: {
          workedOut: false,
          routineName: ({ 1: "Pull", 2: "Push", 3: "Legs", 5: "Upper", 6: "Lower" })[new Date(todayStr + "T09:00:00").getDay()] || "휴식",
          volumeKg: 0, upperVolumeKg: 0, volumeDeltaKg: 0, weightKg: null, kcal: null, carbG: null, proteinG: null, fatG: null, isMondayInbody: false, inbodyW1: { muscleKg: 31.8, fatKg: 13.5, fatPct: 19.4 }, note: ""
        },
        finance: { income: null, expense: null, fixedExpense: 0, stockDelta: null, partTimeMinutes: 0, depositDeltaExcluded: 0, note: "" },
        media: { workSummary: "", views: 0, watchHours: 0, subscribersDelta: 0 },
        infra: { sleepTime: "01:00", wakeTime: "08:30", sleepSlots: new Array(48).fill(false), totalSleepMinutes: null, napMinutes: 0, regularityScore: null, note: "" }
      }
    }
  };
};
