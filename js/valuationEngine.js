/**
 * HSPC Corp. Valuation, Sensitivity, Excel Accounting & Missing Data Detector
 */
window.HSPC = window.HSPC || {};

window.HSPC.Engine = (function () {
  const C = window.HSPC.CONSTANTS;
  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function roundTick10(price) {
    return Math.max(100, Math.round(price / C.KRX_TICK) * C.KRX_TICK);
  }

  function avoidDoubleZero(n) {
    let val = Math.round(n);
    if (val === 0) return 13;
    if (Math.abs(val) % 100 === 0) {
      val += val >= 0 ? 17 : -17;
    }
    return val;
  }

  function seededPseudoRandom(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 10000) / 10000;
  }

  // 엑셀 BYCOL 수면 규칙성 공식:
  // 각 30분 타임블럭(48열)별 7일간 출현 비율 평균 * 100 (단, 7일 중 한 번도 수면하지 않은 열은 제외)
  function computeSleepRegularityFromSlots(recordsSlice, currentSlots) {
    const matrix = [];
    (recordsSlice || []).slice(-6).forEach((r) => {
      if (Array.isArray(r.actuals?.infra?.sleepSlots) && r.actuals.infra.sleepSlots.length === 48) {
        matrix.push(r.actuals.infra.sleepSlots);
      }
    });
    if (Array.isArray(currentSlots) && currentSlots.length === 48) {
      matrix.push(currentSlots);
    }
    if (!matrix.length) return 50;

    const daysCount = matrix.length;
    let colSum = 0;
    let activeCols = 0;
    for (let col = 0; col < 48; col++) {
      let cnt = 0;
      for (let row = 0; row < daysCount; row++) {
        if (matrix[row][col]) cnt += 1;
      }
      if (cnt > 0) {
        colSum += cnt / daysCount;
        activeCols += 1;
      }
    }
    return activeCols > 0 ? Number(((colSum / activeCols) * 100).toFixed(1)) : 0;
  }

  // 0. 오늘 기준 미입력 / 부분입력 날짜 탐지기
  function detectMissingEntries(dailyRecords, partialRecords, todayStr) {
    const closedMap = new Map(dailyRecords.map((r) => [r.date, r]));
    const partialMap = partialRecords || {};
    const missingList = [];

    // 기준 시작일: 2026-11-01부터 어제(todayStr - 1일)까지 스캔 (당일 미입력은 익일부터 알림)
    const cursor = new Date(C.IPO_DATE + "T09:00:00");
    const end = new Date(todayStr + "T09:00:00");

    while (cursor < end) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, "0");
      const d = String(cursor.getDate()).padStart(2, "0");
      const dateStr = `${y}-${m}-${d}`;
      const dow = DAYS[cursor.getDay()];

      const closed = closedMap.get(dateStr);
      const partial = partialMap[dateStr];

      if (!closed) {
        const missingFields = [];
        if (partial) {
          const a = partial.actuals;
          if (a.rnd.completedPages === null || a.rnd.completedPages === undefined) missingFields.push("R&D 단위");
          if (a.rnd.studyMinutes === null || a.rnd.studyMinutes === undefined) missingFields.push("순공시간");
          if (a.finance.stockDelta === null || a.finance.stockDelta === undefined) missingFields.push("주식변동");
          missingFields.push("주가 미확정");
        } else {
          missingFields.push("전체 일간 실적 미입력");
        }

        missingList.push({
          date: dateStr,
          dayOfWeek: dow,
          isToday: dateStr === todayStr,
          isPartial: !!partial,
          missingFields
        });
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    return missingList;
  }

  // 민감도 자동 판정 (PDF 2: 상위 시간 단위 실적발표 직후 개장일 특례 자동 반영)
  function resolveSensitivityTrigger(dateStr, manualTrigger) {
    if (manualTrigger && manualTrigger !== "AUTO") return manualTrigger;
    if (!dateStr) return "NONE";
    const d = new Date(dateStr + "T09:00:00");
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const dow = d.getDay(); // 0=일(토요일 주간 결산 직후 개장일)

    // 분기 직후 개장일 (1/1, 4/1, 7/1, 10/1)
    if (day === 1 && (month === 1 || month === 4 || month === 7 || month === 10)) {
      return "QUARTERLY_EARNINGS";
    }
    // 월간 직후 개장일 (매월 1일)
    if (day === 1) {
      return "MONTHLY_EARNINGS";
    }
    // 주간 결산(토요일) 직후 개장일 (매주 일요일)
    if (dow === 0) {
      return "WEEKLY_EARNINGS";
    }
    // 주간 실적발표 D-1 증권가 예상치(컨센서스) 발행일 (매주 금요일)
    if (dow === 5) {
      return "FRIDAY_CONSENSUS";
    }
    return "NONE";
  }

  function findEffectiveEarningsEvent(marketEvents, targetDate) {
    if (!Array.isArray(marketEvents) || !targetDate) return null;
    const d = new Date(targetDate + "T09:00:00");
    d.setDate(d.getDate() - 1);
    const prevDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return marketEvents.find((ev) => ev && ev.type === "EARNINGS" && (ev.effectiveDate === targetDate || (!ev.effectiveDate && ev.date === prevDate))) || null;
  }

  // 1. 장전 시황 (Pre-Market) 시뮬레이션
  function evaluatePreMarket(draft, prevClose, weeklyGuidance, company, opts = {}) {
    const infra = draft.actuals.infra;
    const totalSleep = Number(infra.totalSleepMinutes || 0);
    const infraShock = totalSleep > 0 && totalSleep < C.SLEEP_SHOCK_THRESHOLD_MIN;

    let sleepGapPct = 0;
    if (infraShock) {
      sleepGapPct = -0.011;
    } else if (totalSleep >= C.SLEEP_OPTIMAL_MIN_MIN && totalSleep <= C.SLEEP_OPTIMAL_MAX_MIN) {
      sleepGapPct = 0.0035;
    } else if (totalSleep > C.SLEEP_OPTIMAL_MAX_MIN) {
      sleepGapPct = -0.0015;
    } else if (totalSleep > 0) {
      sleepGapPct = -0.003;
    }

    const regularity = Number(infra.regularityScore || 50);
    sleepGapPct += regularity >= C.SLEEP_REGULARITY_MIN ? 0.0015 : -0.002;

    const remainingBuyback = Math.max(0, company.buyback.totalLimit - company.buyback.executedAmount);
    const buybackGapPct = remainingBuyback > 0 && company.buyback.dailyPlannedShares > 0 ? 0.0025 : 0;

    const resolvedTrigger = resolveSensitivityTrigger(draft.date, draft.reRatingTrigger);
    const modeKey =
      resolvedTrigger === "WEEKLY_EARNINGS"
        ? "WEEKLY_RERATING"
        : resolvedTrigger === "MONTHLY_EARNINGS"
        ? "MONTHLY_RERATING"
        : resolvedTrigger === "QUARTERLY_EARNINGS"
        ? "QUARTERLY_RERATING"
        : resolvedTrigger === "FRIDAY_CONSENSUS"
        ? "CONSENSUS_PREVIEW"
        : "DAILY_FROZEN";

    const modeCfg = C.SENSITIVITY_MODES[modeKey] || C.SENSITIVITY_MODES.DAILY_FROZEN;
    const earnEv = findEffectiveEarningsEvent(opts.marketEvents || [], draft.date);
    const impCons = opts.state ? evaluateImplicitConsensus(opts.state) : null;
    let reRatingGapPct = 0;
    if (earnEv && Number.isFinite(Number(earnEv.surprisePct))) {
      const s = Number(earnEv.surprisePct);
      if (modeKey === "QUARTERLY_RERATING") reRatingGapPct = clamp((s / 100) * 0.18, -0.085, 0.085);
      else if (modeKey === "MONTHLY_RERATING") reRatingGapPct = clamp((s / 100) * 0.14, -0.055, 0.055);
      else reRatingGapPct = clamp((s / 100) * 0.09, -0.028, 0.028);
      if (impCons) {
        if (modeKey === "MONTHLY_RERATING") reRatingGapPct = clamp(reRatingGapPct + impCons.monthlyReratingBoost, -0.075, 0.075);
        else if (modeKey === "WEEKLY_RERATING") reRatingGapPct = clamp(reRatingGapPct + impCons.weeklyReratingBoost, -0.038, 0.038);
      }
      if (Math.abs(s) >= 2 && Math.abs(reRatingGapPct) < 0.004) {
        reRatingGapPct = Math.sign(s) * 0.004;
      }
    } else if (modeKey === "CONSENSUS_PREVIEW") {
      // v10.0 결함 수정: 실제 EARNINGS 이벤트가 없으면 강제 +1.2/+3.2/+5.5% 금지 (0.0 중립)
      reRatingGapPct = 0.002;
    }

    const totalGapPct = clamp(sleepGapPct + buybackGapPct + reRatingGapPct, -modeCfg.maxMovePct, modeCfg.maxMovePct);
    const expectedOpen = roundTick10(prevClose * (1 + totalGapPct));

    const watchPoints = [];
    if (earnEv && Number.isFinite(Number(earnEv.surprisePct))) {
      const s = Number(earnEv.surprisePct);
      watchPoints.push(`전일 실적 서프라이즈 (${s >= 0 ? "+" : ""}${s}%) 장전 시가 선반영`);
    }
    if (infraShock) {
      watchPoints.push(`인프라 쇼크 경보: 수면 ${(totalSleep / 60).toFixed(1)}h (4시간 미만) → 장전 갭하락 압력`);
    } else if (totalSleep >= C.SLEEP_OPTIMAL_MIN_MIN && totalSleep <= C.SLEEP_OPTIMAL_MAX_MIN) {
      watchPoints.push(`수면 인프라 최적 밴드 안착 (${(totalSleep / 60).toFixed(1)}h)`);
    } else {
      watchPoints.push(`수면 ${Math.floor(totalSleep / 60)}h ${totalSleep % 60}m / 규칙성 ${regularity}점 (목표 50+)`);
    }

    if (modeKey !== "DAILY_FROZEN") {
      watchPoints.push(`상위 시간단위 특례 발동 [${modeCfg.label}] — 평시 일간 동결 해제`);
    }
    watchPoints.push(`R&D 가이던스 ${draft.actuals.rnd.guidancePages || 0}단위`);

    return {
      expectedOpen,
      gapPct: Number((((expectedOpen - prevClose) / prevClose) * 100).toFixed(2)),
      reRatingGapPct,
      infraShock,
      modeKey,
      modeCfg,
      earningsEvent: earnEv || null,
      watchPoints
    };
  }

  // v10.1.1 Phase 4 (전방 전용): 순탄수(Net Carbs)·단백질·지방 그램 수 최우선 dietScore
  // - carbG/fatG 입력 시 총열량(hc.kcal) 초과 페널티 제거 (미입력 구버전만 kcal fallback)
  // - 지방 초과 시 초과분 * 2.25g만큼 목표 순탄수 동적 차감 (9/4 에너지 균형)
  // - 단백질 소폭 초과 무페널티 (미달 시만 감점, <120g 결핍 추가 감점)
  function computeDietScore(hc, hcGuidance, isPreview) {
    const g = hcGuidance || {};
    const h = hc || {};
    const targetKcal = Number(g.targetKcal || 2553);
    const targetCarbG = Number(g.targetCarbG || 308);
    const targetProteinG = Number(g.targetProteinG || 138);
    const targetFatG = Number(g.targetFatG || 85);

    if (isPreview && h.kcal == null && h.proteinG == null && h.carbG == null && h.fatG == null) {
      return { dietScore: 0, effectiveTargetCarb: targetCarbG, carbScore: 0, proteinScore: 0, fatScore: 0, mode: "preview" };
    }

    const hasMacroInput = (h.carbG !== null && h.carbG !== undefined && h.carbG !== "") ||
      (h.fatG !== null && h.fatG !== undefined && h.fatG !== "");

    if (!hasMacroInput) {
      const kcalErr = targetKcal > 0 ? Math.abs((Number(h.kcal) || 0) - targetKcal) / targetKcal : 0;
      const proteinRatio = targetProteinG > 0 ? clamp((Number(h.proteinG) || 0) / targetProteinG, 0, 1.3) : 1;
      const dietScore = clamp((1 - kcalErr * 1.5) * 0.5 + (proteinRatio - 0.75) * 0.8, -1, 1);
      return { dietScore, effectiveTargetCarb: targetCarbG, carbScore: 0, proteinScore: clamp(proteinRatio, 0, 1), fatScore: 0, mode: "legacy_kcal" };
    }

    const fatG = Number(h.fatG || 0);
    const carbG = Number(h.carbG || 0);
    const proteinG = Number(h.proteinG || 0);
    const fatExcess = Math.max(0, fatG - targetFatG);
    const effectiveTargetCarb = Number(Math.max(0, targetCarbG - fatExcess * 2.25).toFixed(2));
    const carbErr = effectiveTargetCarb > 0
      ? Math.abs(carbG - effectiveTargetCarb) / effectiveTargetCarb
      : (carbG > 0 ? 0.5 : 0);
    const fatUnderErr = (targetFatG > 0 && fatG < targetFatG * 0.75)
      ? (targetFatG * 0.75 - fatG) / targetFatG
      : 0;
    const carbScore = clamp(1 - carbErr * 1.6, -1, 1);
    let proteinScore = proteinG >= targetProteinG
      ? 1
      : clamp(1 - ((targetProteinG - proteinG) / Math.max(1, targetProteinG)) * 2.2, -1, 1);
    if (proteinG < 120) proteinScore = clamp(proteinScore - 0.25, -1, 1);
    const fatScore = clamp(1 - fatUnderErr * 1.5 - (fatExcess > targetFatG * 0.35 ? 0.3 : 0), -1, 1);

    let dietScore = clamp(carbScore * 0.45 + proteinScore * 0.40 + fatScore * 0.15, -1, 1);
    if (h.kcal !== null && h.kcal !== undefined && h.kcal !== "" && Number(h.kcal) > 0 && Number(h.kcal) < 1800) {
      dietScore = Math.min(dietScore, -0.35);
    }
    return { dietScore, effectiveTargetCarb, fatExcess, carbScore, proteinScore, fatScore, mode: "net_carb" };
  }

  // 2. 5대 사업부 일일 스코어링 (isPreview=true 시 아직 미입력(null)인 항목은 낙제 대신 중립 0점 처리)
  function scoreDivisions(actuals, weeklyGuidance, opts = {}) {
    const isPreview = Boolean(opts && opts.isPreview);
    const rnd = actuals.rnd;
    const hc = actuals.healthcare;
    const fin = actuals.finance;
    const media = actuals.media;
    const infra = actuals.infra;

    const dailyStudyTarget = weeklyGuidance.rnd.dailyTargetStudyMinutes || 240;
    const studyMin = Number(rnd.studyMinutes || 0);
    const completedPages = Number(rnd.completedPages || 0);
    const guidancePages = Number(rnd.guidancePages || 0);
    const studyRatio = dailyStudyTarget > 0 ? studyMin / dailyStudyTarget : 1;
    const pageRatio = guidancePages > 0 ? completedPages / guidancePages : completedPages > 0 ? 1.2 : 0.7;

    let rndScore = 0;
    if (isPreview && rnd.studyMinutes == null && rnd.completedPages == null) {
      rndScore = 0;
    } else if (opts.isOffDay || opts.isExamDay || (guidancePages === 0 && studyMin === 0)) {
      // v10.0 결함 수정: Off-day / 시험일 / 비가이던스 휴식일은 중립 0.0 (페널티 0)
      rndScore = 0;
    } else {
      const studyComp = clamp((studyRatio - 0.85) * 1.1, -1, 1);
      const pageComp = clamp((pageRatio - 0.85) * 0.9, -1, 1);
      rndScore = clamp(studyComp * 0.65 + pageComp * 0.35, -1, 1);
      if (studyMin >= 480) rndScore = clamp(rndScore + 0.2, -1, 1);
    }

    const dailyVolTargetBase = (weeklyGuidance.healthcare.targetWeeklyVolumeKg || 55000) / 5;
    const dailyVolTarget = opts.isDeloadWeek ? dailyVolTargetBase * 0.675 : dailyVolTargetBase;
    const dietRes = computeDietScore(hc, weeklyGuidance.healthcare, isPreview);
    const dietScore = dietRes.dietScore;

    let workoutScore = 0;
    if (opts.isFullRestWeek || (hc.routineName && (hc.routineName.includes("완전휴식") || hc.routineName.includes("휴식")))) {
      // v10.0 결함 수정: 완전휴식 주간/휴식 루틴은 중립 0.0 (페널티 0)
      workoutScore = 0;
    } else if (isPreview && !hc.workedOut && hc.kcal == null && hc.proteinG == null) {
      workoutScore = 0;
    } else if (hc.workedOut) {
      const volRatio = dailyVolTarget > 0 ? (hc.volumeKg || 0) / dailyVolTarget : 1;
      workoutScore = clamp((volRatio - 0.75) * 0.9 + 0.25, -0.5, 1);
    } else {
      workoutScore = -0.45;
    }
    const hcScore = (isPreview && !hc.workedOut && hc.kcal == null && hc.proteinG == null)
      ? 0
      : clamp(workoutScore * 0.6 + dietScore * 0.4, -1, 1);

    const dailyVarLimit = (weeklyGuidance.finance.weeklyVariableLimit || 100000) / 7;
    const varExpense = Math.max(0, (fin.expense || 0) - (fin.fixedExpense || 0));
    const expenseScore = clamp((dailyVarLimit - varExpense) / dailyVarLimit, -1, 0.7);
    const incomeBonus = (fin.income || 0) > 0 ? 0.35 : 0;
    const laborBonus = (fin.partTimeMinutes || 0) > 0 ? clamp(fin.partTimeMinutes / 360, 0, 0.4) : 0;
    const finScore = (isPreview && fin.income == null && fin.expense == null)
      ? 0
      : clamp(expenseScore * 0.65 + incomeBonus + laborBonus, -1, 1);

    let mediaScore = 0;
    const rndTargetMet = studyMin >= dailyStudyTarget * 0.85;
    if (media.workSummary && media.workSummary.trim().length > 0) {
      mediaScore = rndTargetMet ? 0.7 : 0.2;
    }

    const sleepMin = infra.totalSleepMinutes || 0;
    const infraShock = sleepMin > 0 && sleepMin < C.SLEEP_SHOCK_THRESHOLD_MIN;
    let infraScore = 0;
    if (isPreview && infra.totalSleepMinutes == null && infra.regularityScore == null) {
      infraScore = 0;
    } else {
      if (infraShock) {
        infraScore = -1.0;
      } else if (sleepMin >= C.SLEEP_OPTIMAL_MIN_MIN && sleepMin <= C.SLEEP_OPTIMAL_MAX_MIN) {
        infraScore = 0.6;
      } else if (sleepMin > 0) {
        infraScore = -0.25;
      }
      infraScore += (infra.regularityScore || 0) >= C.SLEEP_REGULARITY_MIN ? 0.25 : -0.25;
      infraScore = clamp(infraScore, -1, 1);
    }

    const weightedCore =
      rndScore * C.DIVISION_WEIGHTS.rnd +
      hcScore * C.DIVISION_WEIGHTS.healthcare +
      finScore * C.DIVISION_WEIGHTS.finance +
      mediaScore * C.DIVISION_WEIGHTS.media;

    const totalScore = clamp(weightedCore + infraScore * 0.18, -1.2, 1.2);

    const divisionImpacts = [
      { key: "rnd", label: "R&D (50%)", score: rndScore, absImpact: Math.abs(rndScore) * 0.5 },
      { key: "healthcare", label: "헬스케어 (20%)", score: hcScore, absImpact: Math.abs(hcScore) * 0.25 },
      { key: "finance", label: "자산관리 (20%)", score: finScore, absImpact: Math.abs(finScore) * 0.2 },
      { key: "media", label: "미디어 (10%)", score: mediaScore, absImpact: Math.abs(mediaScore) * 0.1 },
      { key: "infra", label: "경영지원(수면)", score: infraScore, absImpact: Math.abs(infraScore) * 0.28 }
    ].sort((a, b) => b.absImpact - a.absImpact);

    return {
      scores: { rnd: rndScore, healthcare: hcScore, finance: finScore, media: mediaScore, infra: infraScore },
      totalScore,
      infraShock,
      anomalies: divisionImpacts.slice(0, 2)
    };
  }

  // 2.5 공용 기술적 지표 시그널 계산기 (이평선 5/21/55/120 · BB(20,2) · 일목 구름대 · RSI(20))
  function calcMean(arr, endIdx, period) {
    if (endIdx < period - 1) return null;
    let sum = 0;
    for (let i = endIdx - period + 1; i <= endIdx; i++) sum += arr[i];
    return sum / period;
  }

  function evaluateTechnicalSignal(bars) {
    const empty = { score: 0, volMult: 1.0, tags: [], insideCloud: false };
    if (!Array.isArray(bars) || bars.length < 6) return empty;
    const len = bars.length;
    const lastIdx = len - 1;
    const closes = bars.map((b) => Number(b.close || 0));
    const close = closes[lastIdx];
    if (!close || close <= 0) return empty;

    let score = 0;
    let volMult = 1.0;
    const tags = [];
    let insideCloud = false;

    // (1) 이평선 정배열/역배열, 골든/데드크로스, MA21·MA55 지지/저항
    const ma5 = calcMean(closes, lastIdx, 5);
    const ma21 = calcMean(closes, lastIdx, Math.min(21, len));
    const ma55 = len >= 55 ? calcMean(closes, lastIdx, 55) : null;

    if (ma5 !== null && ma21 !== null && ma55 !== null) {
      if (ma5 > ma21 && ma21 > ma55) {
        score += 0.25;
        tags.push("이평 정배열");
      } else if (ma5 < ma21 && ma21 < ma55) {
        score -= 0.25;
        tags.push("이평 역배열");
      }
    } else if (ma5 !== null && ma21 !== null) {
      score += ma5 > ma21 ? 0.12 : -0.12;
    }

    // 최근 3봉 이내 골든크로스 / 데드크로스
    if (len >= 24) {
      for (let k = Math.max(21, lastIdx - 2); k <= lastIdx; k++) {
        const cur5 = calcMean(closes, k, 5);
        const cur21 = calcMean(closes, k, 21);
        const prev5 = calcMean(closes, k - 1, 5);
        const prev21 = calcMean(closes, k - 1, 21);
        if (cur5 !== null && cur21 !== null && prev5 !== null && prev21 !== null) {
          if (prev5 <= prev21 && cur5 > cur21) {
            score += 0.30;
            volMult += 0.35;
            tags.push("골든크로스");
            break;
          }
          if (prev5 >= prev21 && cur5 < cur21) {
            score -= 0.30;
            volMult += 0.35;
            tags.push("데드크로스");
            break;
          }
        }
      }
    }

    if (ma21 !== null && Math.abs(close - ma21) / ma21 <= 0.0025) {
      score += close >= ma21 ? 0.12 : -0.12;
      tags.push(close >= ma21 ? "MA21 지지" : "MA21 저항");
    } else if (ma55 !== null && Math.abs(close - ma55) / ma55 <= 0.0025) {
      score += close >= ma55 ? 0.12 : -0.12;
      tags.push(close >= ma55 ? "MA55 지지" : "MA55 저항");
    }

    // (2) BB(20,2) 스퀴즈 돌파 & RSI(20) 과열/과매도 되돌림
    if (len >= 20) {
      const mean20 = calcMean(closes, lastIdx, 20);
      let sq = 0;
      for (let i = lastIdx - 19; i <= lastIdx; i++) sq += (closes[i] - mean20) * (closes[i] - mean20);
      const std20 = Math.sqrt(sq / 20);
      const upper = mean20 + 2 * std20;
      const lower = mean20 - 2 * std20;
      const bw = mean20 > 0 ? (upper - lower) / mean20 : 0;

      // 최근 5봉 평균 밴드폭으로 스퀴즈 판별
      let squeezed = false;
      if (len >= 25) {
        let bwSum = 0;
        for (let k = lastIdx - 5; k < lastIdx; k++) {
          const m = calcMean(closes, k, 20);
          let q = 0;
          for (let j = k - 19; j <= k; j++) q += (closes[j] - m) * (closes[j] - m);
          const s = Math.sqrt(q / 20);
          bwSum += m > 0 ? (4 * s) / m : 0;
        }
        squeezed = bwSum / 5 < 0.012;
      }

      // RSI(20) 근사
      let gains = 0;
      let losses = 0;
      for (let i = lastIdx - 19; i <= lastIdx; i++) {
        const d = closes[i] - closes[i - 1];
        if (d > 0) gains += d;
        else losses -= d;
      }
      const rsi = losses === 0 ? 100 : 100 - 100 / (1 + gains / losses);

      if (squeezed && close > upper) {
        score += 0.25;
        volMult += 0.40;
        tags.push("BB 상단 돌파");
      } else if (squeezed && close < lower) {
        score -= 0.25;
        volMult += 0.40;
        tags.push("BB 하단 이탈");
      } else if (close > upper && rsi > 72) {
        score -= 0.22;
        tags.push("과열 차익매도");
      } else if (close < lower && rsi < 28) {
        score += 0.22;
        tags.push("과매도 반발");
      }
    }

    // (3) 일목균형표 구름대 지지·저항·돌파
    if (len >= 26) {
      const midHL = (endI, lb) => {
        const startI = Math.max(0, endI - lb + 1);
        let hi = -Infinity;
        let lo = Infinity;
        for (let k = startI; k <= endI; k++) {
          if (bars[k].high > hi) hi = bars[k].high;
          if (bars[k].low < lo) lo = bars[k].low;
        }
        return (hi + lo) / 2;
      };
      const shift = Math.min(26, Math.max(8, Math.floor(len * 0.45)));
      const srcIdx = Math.max(8, lastIdx - shift);
      const span1 = (midHL(srcIdx, 9) + midHL(srcIdx, Math.min(26, srcIdx + 1))) / 2;
      const span2 = midHL(srcIdx, Math.min(52, srcIdx + 1));
      const cloudTop = Math.max(span1, span2);
      const cloudBot = Math.min(span1, span2);
      if (close > cloudTop) {
        score += 0.20;
        tags.push("구름 상단 안착");
      } else if (close < cloudBot) {
        score -= 0.20;
        tags.push("구름 하단 이탈");
      } else {
        insideCloud = true;
        volMult = Math.max(0.8, volMult - 0.12);
        tags.push("구름대 횡보");
      }
    }

    return {
      score: clamp(Number(score.toFixed(3)), -1, 1),
      volMult: clamp(Number(volMult.toFixed(2)), 0.75, 2.2),
      tags,
      insideCloud
    };
  }

  // 2.6 금요일 주간실적발표 D-1 예상치(컨센서스) 독립 평가기
  // 정보 비대칭 원칙: 미공시 당주 내부 실적(weekRecords/activeDraft)을 절대 열람하지 않고,
  // 오직 공개된 가이던스 + 직전 확정 추세(weeklyHistory) + 결정론적 애널리스트 추정 편차로만 산출
  function evaluateFridayConsensus(weeklyGuidance, weeklyHistory, dateStr) {
    const wg = weeklyGuidance || {};
    const recent = Array.isArray(weeklyHistory) ? weeklyHistory.filter((w) => w && w.incomeStatement).slice(-4) : [];
    const targetRev = (Number(wg.rnd?.targetPages || 180) * C.COEFFICIENTS.rndPerPage + (Number(wg.rnd?.targetStudyMinutes || 1200) / 60) * C.COEFFICIENTS.rndPerStudyHour + Number(wg.healthcare?.targetWeeklyVolumeKg || 55000) * C.COEFFICIENTS.hcPerVolumeKg + C.COEFFICIENTS.hcInbodyBase + C.COEFFICIENTS.infraSleepBase) * 100;
    const avgHistRev = recent.length
      ? recent.reduce((s, w) => s + Number(w.incomeStatement.revenue || 0), 0) / recent.length
      : targetRev;
    const trendRatio = targetRev > 0 ? avgHistRev / targetRev : 0.95;
    const analystBias = (seededPseudoRandom(`${dateStr || "fri"}-consensus-bias`) - 0.5) * 0.16;
    const progressRatio = clamp(0.92 + (trendRatio - 0.92) * 0.45 + analystBias, 0.72, 1.25);
    const surpriseScore = clamp((progressRatio - 0.95) * 1.4, -1, 1);

    let verdict = "INLINE";
    let label = "예상치 부합";
    let ticks = 1;
    let volBoost = 2500;
    if (progressRatio >= 1.05) {
      verdict = "UP";
      label = "예상치 상향";
      ticks = Math.min(6, Math.max(3, Math.round(3 + (progressRatio - 1.05) * 10)));
      volBoost = 5500;
    } else if (progressRatio < 0.85) {
      verdict = "DOWN";
      label = "예상치 하향";
      ticks = -Math.min(6, Math.max(3, Math.round(3 + (0.85 - progressRatio) * 10)));
      volBoost = 5000;
    } else {
      ticks = progressRatio >= 0.95 ? 2 : -1;
    }

    return {
      progressRatio: Number(progressRatio.toFixed(3)),
      surpriseScore: Number(surpriseScore.toFixed(3)),
      verdict,
      label,
      ticks,
      volBoost
    };
  }

  // 3. S&P Net-Zero 수급 생성기 (기술적 추세추종 성향 연동)
  function generateOrderFlow(dateStr, closeChangePct, infraShock, buybackShares, seedSalt, techSignal) {
    const r1 = seededPseudoRandom(dateStr + "-vol-" + seedSalt);
    const r2 = seededPseudoRandom(dateStr + "-inst-" + seedSalt);
    const r3 = seededPseudoRandom(dateStr + "-for-" + seedSalt);

    const tScore = techSignal ? techSignal.score : 0;
    const tVolMult = techSignal ? techSignal.volMult : 1.0;

    const baseVol = (480000 + Math.abs(closeChangePct) * 65000 + r1 * 180000) * tVolMult;
    const volume = Math.max(310013, avoidDoubleZero(baseVol));

    const trendDir = closeChangePct >= 0 ? 1 : -1;
    const instBias = 1 + tScore * 0.35 * trendDir;
    const forBias = 1 + tScore * 0.25 * trendDir;
    const inst = avoidDoubleZero(trendDir * (45000 + Math.abs(closeChangePct) * 32000 + r2 * 60000) * Math.max(0.4, instBias));
    const foreign = avoidDoubleZero((infraShock ? -1 : trendDir) * (25000 + Math.abs(closeChangePct) * 18000 + r3 * 35000) * Math.max(0.4, forBias));
    const otherCorp = buybackShares > 0 ? avoidDoubleZero(buybackShares + (r1 > 0.5 ? 213 : -187)) : 0;

    let retail = -(inst + foreign + otherCorp);
    let adjInst = inst;
    if (retail !== 0 && Math.abs(retail) % 100 === 0) {
      adjInst += 17;
      retail -= 17;
    }
    const netSum = adjInst + foreign + retail + otherCorp;
    if (netSum !== 0) retail -= netSum;

    return {
      volume,
      orderFlow: { inst: adjInst, foreign, retail, otherCorp }
    };
  }

  // 4. 일간 OHLCV 시뮬레이션 (일간 장중 활동 공시 + 기술적 추세추종 + 공식 실적발표 서프라이즈 + 독립 D-1 컨센서스)
  // 주의: 미공시 내부 재무제표(매출·영업이익·당기순이익)는 절대 참조하지 않음
  function simulateDailyMarket(draft, prevClose, weeklyGuidance, company, priorRecords = [], opts = {}) {
    const pre = evaluatePreMarket(draft, prevClose, weeklyGuidance, company, opts);
    const divEval = scoreDivisions(draft.actuals, weeklyGuidance, opts);
    const modeCfg = pre.modeCfg;

    const techSignal = Array.isArray(priorRecords) && priorRecords.length >= 6
      ? evaluateTechnicalSignal(priorRecords.map((r) => r.market).filter(Boolean))
      : { score: 0, volMult: 1.0, tags: [], insideCloud: false };

    let targetReturnPct = divEval.totalScore * modeCfg.maxMovePct;
    // 기술적 지표 추세추종 바이어스 (최대 ±25% 한도)
    const techBias = clamp(techSignal.score * modeCfg.maxMovePct * 0.25, -modeCfg.maxMovePct * 0.25, modeCfg.maxMovePct * 0.25);
    targetReturnPct = clamp(targetReturnPct + techBias, -modeCfg.maxMovePct, modeCfg.maxMovePct);

    // 금요일 D-1 독립 컨센서스 프리뷰 선반영 (±0.6% 한도, 내부 당주 실적 참조 없음)
    if (pre.modeKey === "CONSENSUS_PREVIEW") {
      const fri = evaluateFridayConsensus(weeklyGuidance, opts.weeklyHistory || [], draft.date);
      const previewDelta = clamp(fri.surpriseScore * 0.006, -0.006, 0.006);
      targetReturnPct = clamp(targetReturnPct + previewDelta, -modeCfg.maxMovePct, modeCfg.maxMovePct);
    }

    // 공식 확정된 실적발표 서프라이즈 이벤트 반영 — 시가 갭(pre.reRatingGapPct)과 단일 예산 50:50 분리
    const marketEvents = Array.isArray(opts.marketEvents) ? opts.marketEvents : [];
    const activeEarningsEv = findEffectiveEarningsEvent(marketEvents, draft.date)
      || marketEvents.find((ev) => ev && ev.date === draft.date && ev.type === "EARNINGS");
    const sameEarnAsPre = Boolean(
      activeEarningsEv && pre.earningsEvent &&
      ((activeEarningsEv.id && activeEarningsEv.id === pre.earningsEvent.id) ||
       (activeEarningsEv.date === pre.earningsEvent.date && activeEarningsEv.periodKey === pre.earningsEvent.periodKey))
    );
    if (activeEarningsEv && Number.isFinite(Number(activeEarningsEv.surprisePct))) {
      const sMult = clamp(Number(activeEarningsEv.surprisePct) / 100, -0.6, 0.6);
      if (sameEarnAsPre) {
        const gapBase = Number(pre.reRatingGapPct || 0);
        targetReturnPct = clamp(targetReturnPct + gapBase + sMult * modeCfg.maxMovePct * 0.45, -modeCfg.maxMovePct, modeCfg.maxMovePct);
      } else {
        targetReturnPct = clamp(targetReturnPct + sMult * modeCfg.maxMovePct * 0.85, -modeCfg.maxMovePct, modeCfg.maxMovePct);
      }
    }

    if (divEval.infraShock && pre.modeKey === "DAILY_FROZEN") {
      targetReturnPct = Math.min(targetReturnPct, -0.008) - 0.005;
    }
    if (pre.modeKey !== "DAILY_FROZEN" && !activeEarningsEv) {
      targetReturnPct = clamp(targetReturnPct + ((pre.expectedOpen - prevClose) / prevClose) * 0.45, -modeCfg.maxMovePct, modeCfg.maxMovePct);
    }

    const open = pre.expectedOpen;
    const close = roundTick10(prevClose * (1 + targetReturnPct));

    const rHigh = seededPseudoRandom(draft.date + "-H-" + close);
    const rLow = seededPseudoRandom(draft.date + "-L-" + open);
    const baseSwing = Math.max(0.005, Math.abs(targetReturnPct) * 0.55) * modeCfg.intradayRangeMult;

    const high = Math.max(open, close, roundTick10(Math.max(open, close) * (1 + baseSwing * (0.4 + rHigh * 0.6))));
    const low = Math.min(open, close, roundTick10(Math.min(open, close) * (1 - baseSwing * (0.4 + rLow * 0.6))));

    const change = close - prevClose;
    const changePct = Number(((change / prevClose) * 100).toFixed(2));
    const marketCap = close * company.sharesOutstanding;

    const remainingBuyback = Math.max(0, company.buyback.totalLimit - company.buyback.executedAmount);
    const plannedBuybackShares = remainingBuyback > 0 ? company.buyback.dailyPlannedShares : 0;
    const flowData = generateOrderFlow(draft.date, changePct, divEval.infraShock, plannedBuybackShares, String(close), techSignal);

    return {
      preMarket: pre,
      divisionEval: divEval,
      techSignal,
      market: {
        open, high, low, close, prevClose, change, changePct,
        volume: flowData.volume,
        marketCap,
        sensitivityMode: pre.modeKey,
        reRatingTrigger: draft.reRatingTrigger || "NONE",
        anomalyDivisions: divEval.anomalies.map((a) => a.key),
        orderFlow: flowData.orderFlow
      }
    };
  }

  // 5. 엑셀 '자본' 시트 정확 공식 기반 주간 손익 & 누적 멀티플(EPS·PER·ROE·ROS)
  function computeWeeklyFinancials(weekRecords, allRecords, company, weeklyHistory, latestClose, prevInbody = { muscleKg: 31.7, fatKg: 14.5 }, additionalCancelShares = 0, additionalBuybackKrw = 0, opts = {}) {
    const coef = C.COEFFICIENTS;
    const slice = Array.isArray(weekRecords) ? weekRecords : allRecords.slice(-7);
    const excludeClosedAt = opts && opts.excludeClosedAt ? String(opts.excludeClosedAt) : "";
    const curInbodyOpt = opts && opts.curInbody ? opts.curInbody : null;

    let rndPages = 0;
    let rndStudyMin = 0;
    let hcWorkouts = 0;
    let hcVolume = 0;
    let totalIncome = 0;
    let totalExpense = 0;
    let totalFixed = 0;
    let totalStockDelta = 0;
    let totalDeposit = 0;
    let totalSleepMin = 0;
    let sleepDays = 0;
    let totalReg = 0;
    let closeSum = 0;
    let latestInbody = curInbodyOpt || prevInbody;

    slice.forEach((rec) => {
      const a = rec.actuals;
      rndPages += Number(a.rnd.completedPages || 0);
      rndStudyMin += Number(a.rnd.studyMinutes || 0);
      if (a.healthcare.workedOut) hcWorkouts += 1;
      hcVolume += Number(a.healthcare.volumeKg || 0);
      if (!curInbodyOpt && a.healthcare.inbodyW1) latestInbody = a.healthcare.inbodyW1;
      totalIncome += Number(a.finance.income || 0);
      totalExpense += Number(a.finance.expense || 0);
      totalFixed += Number(a.finance.fixedExpense || 0);
      totalStockDelta += Number(a.finance.stockDelta || 0);
      totalDeposit += Number(a.finance.depositDeltaExcluded || 0);
      if ((a.infra.totalSleepMinutes || 0) > 0) {
        totalSleepMin += a.infra.totalSleepMinutes;
        totalReg += a.infra.regularityScore || 45;
        sleepDays += 1;
      }
      closeSum += rec.market ? rec.market.close : latestClose;
    });

    const avgClose = slice.length > 0 ? Math.round(closeSum / slice.length) : latestClose;
    const avgSleepH = sleepDays > 0 ? totalSleepMin / sleepDays / 60 : 7.0;
    const avgReg = sleepDays > 0 ? totalReg / sleepDays : 45;

    // 자본 시트 정확한 수식 (Z, AA, AB, AC, AD, AE, AF, AG, AH, AI, AJ)
    const rndRev = Math.round((rndPages * coef.rndPerPage + (rndStudyMin / 60) * coef.rndPerStudyHour) * 100);
    const deltaMuscle = opts && opts.inbodyUnavailable ? 0 : ((latestInbody.muscleKg || prevInbody.muscleKg) - prevInbody.muscleKg);
    const deltaFat = opts && opts.inbodyUnavailable ? 0 : ((latestInbody.fatKg || prevInbody.fatKg) - prevInbody.fatKg);
    const hcRev = Math.round((hcVolume * coef.hcPerVolumeKg + (coef.hcInbodyBase + coef.hcMuscleDeltaCoef * deltaMuscle - coef.hcFatDeltaCoef * deltaFat)) * 100);

    const sleepDeviation = Math.max(0, 7 - avgSleepH, avgSleepH - 9);
    const sleepInBandBonus = avgSleepH >= 7 && avgSleepH <= 9 ? 100 : 0;
    const infraBaseScore = Math.max(0, coef.infraSleepBase - coef.infraPenaltyPerHour * sleepDeviation + sleepInBandBonus);
    const infraRev = Math.round(infraBaseScore * (0.5 + avgReg / 100) * 100);

    const revenue = rndRev + hcRev + infraRev;
    const cogs = 24 * avgClose * 100; // AC = 24 * J * 100
    const grossProfit = revenue - cogs;
    const depreciation = coef.weeklyDepreciation; // 32,500,000
    const sga = totalExpense * 100; // AF = 실적!W * 100
    const operatingProfit = grossProfit - sga - depreciation;

    const spread = C.CREDIT_RATINGS[company.bond.creditRating || "A+"] || 0.009;
    const totalRate = (company.bond.baseRate || 0.0325) + spread;
    const nonOpProfit = -Math.round((company.bond.principal * totalRate) / 365 * 7); // AH = -W*(K+M)/365*7
    const financialIncome = (totalIncome + totalStockDelta + totalDeposit) * 100; // AI
    const netIncome = operatingProfit + financialIncome + nonOpProfit;

    const newShares = Math.max(100000, company.sharesOutstanding - additionalCancelShares);
    const newCash = Math.max(0, company.cashBalance + netIncome + depreciation - additionalBuybackKrw);

    // 누적 재무지표: fiscalYear === "FY2027" 선택 시 2027 확정분만 집계
    const isFy2027 = opts && opts.fiscalYear === "FY2027";
    const closedWeeks = (weeklyHistory || []).filter((w) => {
      if (!w || !w.incomeStatement) return false;
      if (excludeClosedAt && w.closedAt === excludeClosedAt) return false;
      if (isFy2027 && String(w.closedAt || "") < "2027-01-01") return false;
      return true;
    });
    const isAlreadyClosed = !!(opts && opts.isAlreadyClosed);
    const sumClosedRev = closedWeeks.reduce((s, w) => s + Number(w.incomeStatement.revenue || 0), 0);
    const sumClosedNet = closedWeeks.reduce((s, w) => s + Number(w.incomeStatement.netIncome || 0), 0);
    const cumRevenue = sumClosedRev + (isAlreadyClosed ? 0 : revenue);
    const cumNetIncome = sumClosedNet + (isAlreadyClosed ? 0 : netIncome);
    const fyPending = isFy2027 && closedWeeks.length < 4;
    const elapsedDays = isFy2027
      ? Math.max(7, closedWeeks.length * 7 + (isAlreadyClosed ? 0 : slice.length))
      : Math.max(35, closedWeeks.length * 7 + (isAlreadyClosed ? 0 : slice.length), (allRecords || []).length);

    const eps = Math.round(((cumNetIncome / elapsedDays) * 365) / newShares);
    const per = eps > 0 ? Number((latestClose / eps).toFixed(2)) : 0;
    const roe = Number((((cumNetIncome / elapsedDays) * 365 / (company.equityBookValue || 14572827094)) * 100).toFixed(1));
    const ros = cumRevenue > 0 ? Number(((cumNetIncome / cumRevenue) * 100).toFixed(1)) : 0;

    return {
      periodDays: slice.length,
      kpis: {
        rndStudyMin,
        rndPages,
        hcWorkouts,
        hcVolume,
        netCashFlow: totalIncome - totalExpense,
        varExpense: Math.max(0, totalExpense - totalFixed),
        avgSleepHours: Number(avgSleepH.toFixed(1)),
        avgRegularity: Number(avgReg.toFixed(1))
      },
      incomeStatement: {
        revenue,
        rndRev,
        hcRev,
        infraRev,
        cogs,
        grossProfit,
        depreciation,
        sga,
        operatingProfit,
        nonOpProfit,
        financialIncome,
        netIncome
      },
      metrics: {
        avgClose,
        totalRatePct: Number((totalRate * 100).toFixed(2)),
        sharesOutstanding: newShares,
        endingCash: newCash,
        eps,
        per,
        roe,
        ros,
        cumRevenue,
        cumNetIncome,
        fyPending,
        fiscalYear: isFy2027 ? "FY2027" : "ALL"
      }
    };
  }

  // v10.0 숨겨진 시장 합의 (Implicit Consensus) 자연 리레이팅 — 내부 메모리 전용 (숫자 UI 비노출)
  function evaluateImplicitConsensus(state) {
    const hist = ((state && Array.isArray(state.weeklyEarningsHistory)) ? state.weeklyEarningsHistory : [])
      .filter((w) => w && w.incomeStatement)
      .slice()
      .sort((a, b) => String(a.closedAt || "").localeCompare(String(b.closedAt || "")));
    const recent4 = hist.slice(-4);
    const prev4 = hist.slice(-8, -4);
    const recs = (state && Array.isArray(state.dailyRecords)) ? state.dailyRecords : [];
    const lastClose = recs.length ? Number(recs[recs.length - 1].market?.close || 10000) : 10000;
    const shares = Math.max(1, Number(state?.company?.sharesOutstanding || C.CURRENT_SHARES || 813778));
    const equity = Math.max(1, Number(state?.company?.equityBookValue || 14572827094));

    if (!recent4.length) {
      return { qualityScore: 0, hardBrake: false, implicitDriftBias: 0, weeklyReratingBoost: 0, monthlyReratingBoost: 0, opm4w: 0.45, roe4w: 20, consRatio: 0.5, _internalTargetPer: 4.0, _internalGap: 0 };
    }
    const rev4 = recent4.reduce((s, w) => s + Number(w.incomeStatement.revenue || 0), 0);
    const op4 = recent4.reduce((s, w) => s + Number(w.incomeStatement.operatingProfit || 0), 0);
    const net4 = recent4.reduce((s, w) => s + Number(w.incomeStatement.netIncome || 0), 0);
    const days4 = Math.max(7, recent4.length * 7);
    const annNet = (net4 / days4) * 365;
    const roe4w = (annNet / equity) * 100;
    const opm4w = rev4 > 0 ? (op4 / rev4) : 0;
    const eps4 = annNet / shares;
    const currentPer = eps4 > 0 ? (lastClose / eps4) : 2.2;

    const prevNet = prev4.length ? prev4.reduce((s, w) => s + Number(w.incomeStatement.netIncome || 0), 0) / prev4.length : (net4 / recent4.length);
    const curNetAvg = net4 / recent4.length;
    const epsGrowth4w = Math.abs(prevNet) > 0 ? (curNetAvg - prevNet) / Math.abs(prevNet) : 0;
    const profitableCnt = recent4.filter((w) => Number(w.incomeStatement.netIncome || 0) > 0).length;
    const consistency4w = profitableCnt / recent4.length;

    const roeFactor = clamp((roe4w - 20) / 40, -0.5, 1.0);
    const opmFactor = clamp((opm4w - 0.45) / 0.25, -0.8, 0.8);
    const epsFactor = clamp(epsGrowth4w / 0.25, -0.6, 0.8);
    const consFactor = (consistency4w - 0.5) * 1.2;
    const qualityScore = clamp(roeFactor * 0.30 + opmFactor * 0.30 + epsFactor * 0.20 + consFactor * 0.20, -1.0, 1.0);

    const implicitTargetPer = clamp(4.0 + qualityScore * 3.5, 1.8, 7.5);
    let implicitGap = clamp((implicitTargetPer - currentPer) / Math.max(1.0, currentPer), -0.35, 1.5);

    const last2 = hist.slice(-2);
    const twoNeg = last2.length === 2 && last2.every((w) => Number(w.incomeStatement.netIncome || 0) <= 0);
    const hardBrake = opm4w < 0.35 || twoNeg;
    if (hardBrake) implicitGap = Math.min(0, implicitGap);

    return {
      qualityScore,
      hardBrake,
      opm4w,
      roe4w,
      consRatio: consistency4w,
      epsGrowth4w,
      implicitDriftBias: clamp(implicitGap * 0.0012, -0.0010, 0.0015),
      weeklyReratingBoost: clamp(implicitGap * 0.015, -0.012, 0.018),
      monthlyReratingBoost: clamp(implicitGap * 0.032, -0.025, 0.035),
      // 내부 계산용 전용 키 (UI 절대 비노출)
      _internalTargetPer: implicitTargetPer,
      _internalGap: implicitGap
    };
  }

  // 통합 현금 12.0% 3단계 가드레일 (가용 / 유휴 분리 · 기준환율 표기)
  function computeIntegratedCashGuard(state) {
    const comp = (state && state.company) || {};
    const finMeta = (state && state.financeMeta) || {};
    const cash = Number(finMeta.availableCashKrw !== undefined ? finMeta.availableCashKrw : (comp.cashBalance || comp.cash || 0));
    const idleCash = Number(finMeta.idleCashKrw || 0);
    const stock = Number(finMeta.stockPortfolioValue !== undefined ? finMeta.stockPortfolioValue : (comp.stockPortfolioValue || 0));
    const fxRate = Number(finMeta.usdKrwRef || 1380);
    const fxAsOf = String(finMeta.fxAsOf || (state && state.fxReference && state.fxReference.asOf) || "기준 미설정");
    const total = cash + idleCash + stock;
    const cashPct = total > 0 ? ((cash + idleCash) / total) * 100 : 12.0;
    const tier = cashPct >= 15.0 ? "safe" : cashPct >= 12.0 ? "ok" : "warn";
    return { cash, idleCash, stock, total, fxRate, fxAsOf, cashPct, tier };
  }

  return {
    roundTick10,
    avoidDoubleZero,
    resolveSensitivityTrigger,
    computeSleepRegularityFromSlots,
    detectMissingEntries,
    evaluatePreMarket,
    evaluateTechnicalSignal,
    evaluateFridayConsensus,
    evaluateImplicitConsensus,
    computeIntegratedCashGuard,
    computeDietScore,
    scoreDivisions,
    simulateDailyMarket,
    computeWeeklyFinancials
  };
})();
