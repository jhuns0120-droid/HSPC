/**
 * HSPC Corp. Standard Template Parser, Report Generator & Turn-based IR Q&A
 * Implements [양식 ①], [양식 ②], Anomaly Reporting & Governance Rule ① (Q1~Q4 Turn-based)
 */
window.HSPC = window.HSPC || {};

window.HSPC.Templates = (function () {
  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

  function getKoreanDayOfWeek(dateStr) {
    const d = new Date(dateStr + "T09:00:00");
    return Number.isNaN(d.getTime()) ? "월" : DAYS[d.getDay()];
  }

  function formatDuration(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    return `${Math.floor(m / 60)}h ${m % 60}m`;
  }

  function formatDurationKo(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    return `${Math.floor(m / 60)}시간 ${m % 60}분`;
  }

  function parseSignedInt(str) {
    if (!str) return 0;
    const cleaned = str.replace(/[,원주kgh시간분\s]/g, "");
    const m = cleaned.match(/[+-]?\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function parseFloatSafe(str) {
    if (!str) return 0;
    const m = str.match(/[+-]?\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  }

  /**
   * 기존 워크스페이스 포맷(261210_일간_실적발표.txt) 및 [양식 ①] 텍스트 자동 파서
   */
  function parseDailyDisclosureText(rawText, fallbackDraft) {
    const text = rawText.trim();
    const result = JSON.parse(JSON.stringify(fallbackDraft));

    // 날짜 파싱: 2026.12.10(목) 또는 2026-12-10
    const dateMatch = text.match(/(\d{4})[.\-](\d{2})[.\-](\d{2})(?:\(([일월화수목금토])\))?/);
    if (dateMatch) {
      result.date = `${dateMatch[1]}-${dateMatch[2]}-${dateMatch[3]}`;
      result.dayOfWeek = dateMatch[4] || getKoreanDayOfWeek(result.date);
    }

    // 1. R&D
    const rndGuidanceMatch = text.match(/가이던스\s*(\d+)\s*p/i);
    const rndDoneMatch = text.match(/완료\s*(\d+)\s*p/i);
    const rndTimeMatch = text.match(/순공시간\s*[:：]?\s*(\d+)\s*h\s*(\d+)\s*m/i);
    if (rndGuidanceMatch) result.actuals.rnd.guidancePages = parseInt(rndGuidanceMatch[1], 10);
    if (rndDoneMatch) result.actuals.rnd.completedPages = parseInt(rndDoneMatch[1], 10);
    if (rndTimeMatch) {
      result.actuals.rnd.studyMinutes = parseInt(rndTimeMatch[1], 10) * 60 + parseInt(rndTimeMatch[2], 10);
    }

    // 2. 헬스케어
    const exMatch = text.match(/운동(?:\s*여부)?\s*[:：]?\s*([OX])\s*(?:\(([^)]*)\))?/i);
    if (exMatch) {
      result.actuals.healthcare.workedOut = exMatch[1].toUpperCase() === "O";
      if (exMatch[2]) result.actuals.healthcare.routineName = exMatch[2].trim();
    }
    const volMatch = text.match(/볼륨\s*([\d,]+)\s*kg(?:\(([^)]*)\))?/i);
    if (volMatch) {
      result.actuals.healthcare.volumeKg = parseSignedInt(volMatch[1]);
      if (volMatch[2]) {
        const sign = volMatch[2].includes("▼") || volMatch[2].includes("-") ? -1 : 1;
        result.actuals.healthcare.volumeDeltaKg = sign * Math.abs(parseSignedInt(volMatch[2]));
      }
    }
    const weightMatch = text.match(/체중\s*([\d.]+)\s*kg/i);
    if (weightMatch) result.actuals.healthcare.weightKg = parseFloatSafe(weightMatch[1]);

    const kcalMatch = text.match(/(\d+)\s*kcal/i);
    const carbMatch = text.match(/탄(?:수화물)?\s*[:：]?\s*(\d+)\s*g/i);
    const protMatch = text.match(/단(?:백질)?\s*[:：]?\s*(\d+)\s*g/i);
    const fatMatch = text.match(/지(?:방)?\s*[:：]?\s*(\d+)\s*g/i);
    if (kcalMatch) result.actuals.healthcare.kcal = parseInt(kcalMatch[1], 10);
    if (carbMatch) result.actuals.healthcare.carbG = parseInt(carbMatch[1], 10);
    if (protMatch) result.actuals.healthcare.proteinG = parseInt(protMatch[1], 10);
    if (fatMatch) result.actuals.healthcare.fatG = parseInt(fatMatch[1], 10);

    // 3. 자산관리 (예금 제외/분리 유지)
    const incMatch = text.match(/수입\s*[:：]?\s*([+-]?[\d,]+)\s*원/);
    const expMatch = text.match(/지출\s*[:：]?\s*([+-]?[\d,]+)\s*원/);
    const stkMatch = text.match(/주식\s*변동\s*[:：]?\s*([+-]?[\d,]+)\s*원/);
    if (incMatch) result.actuals.finance.income = parseSignedInt(incMatch[1]);
    if (expMatch) result.actuals.finance.expense = parseSignedInt(expMatch[1]);
    if (stkMatch) result.actuals.finance.stockDelta = parseSignedInt(stkMatch[1]);

    // 4. 미디어
    const mediaMatch = text.match(/작업\s*내용\s*[:：]?\s*([^\n\r]*)/);
    if (mediaMatch && !mediaMatch[1].includes("경영지원")) {
      result.actuals.media.workSummary = mediaMatch[1].trim();
    }

    // 5. 수면 인프라
    const sleepStartMatch = text.match(/취침(?:\s*시간)?\s*[:：]?\s*(\d{1,2})[시:](\d{1,2})/);
    const wakeMatch = text.match(/기상(?:\s*시간)?\s*[:：]?\s*(\d{1,2})[시:](\d{1,2})/);
    const totalSleepMatch = text.match(/총\s*수면시간\s*[:：]?\s*(\d+)\s*시간\s*(\d+)\s*분/);
    const regMatch = text.match(/규칙성\s*[:：]?\s*(\d+)\s*점/);
    if (sleepStartMatch) {
      result.actuals.infra.sleepTime = `${sleepStartMatch[1].padStart(2, "0")}:${sleepStartMatch[2].padStart(2, "0")}`;
    }
    if (wakeMatch) {
      result.actuals.infra.wakeTime = `${wakeMatch[1].padStart(2, "0")}:${wakeMatch[2].padStart(2, "0")}`;
    }
    if (totalSleepMatch) {
      result.actuals.infra.totalSleepMinutes =
        parseInt(totalSleepMatch[1], 10) * 60 + parseInt(totalSleepMatch[2], 10);
    }
    if (regMatch) result.actuals.infra.regularityScore = parseInt(regMatch[1], 10);

    return result;
  }

  /**
   * [양식 ①] 일일 실적 공시 텍스트 생성
   */
  function buildDailyDisclosureForm1(draft, company) {
    const a = draft.actuals;
    const rate = a.rnd.guidancePages > 0 ? Math.round((a.rnd.completedPages / a.rnd.guidancePages) * 100) : 100;
    const volDeltaStr =
      a.healthcare.volumeDeltaKg > 0
        ? `▲${a.healthcare.volumeDeltaKg}`
        : a.healthcare.volumeDeltaKg < 0
        ? `▼${Math.abs(a.healthcare.volumeDeltaKg)}`
        : "0";
    const dateFmt = draft.date.replace(/-/g, ".");

    return [
      `[HSPC 일간 실적 공시 - ${dateFmt}(${draft.dayOfWeek})]`,
      `0. 자사주 매입 프로그램: 예정 ${company.buyback.totalLimit.toLocaleString()}원 / 기집행 ${company.buyback.executedAmount.toLocaleString()}원 / 금일 ${company.buyback.dailyPlannedShares.toLocaleString()}주`,
      `1. 🎓 R&D 사업부: 달성률 ${rate}% (가이던스 ${a.rnd.guidancePages}p, 완료 ${a.rnd.completedPages}p) / 순공시간 ${formatDuration(a.rnd.studyMinutes)} / 특이사항: ${a.rnd.note || "-"}`,
      `2. 🏋️‍♂️ 헬스케어 사업부: 운동 ${a.healthcare.workedOut ? "O" : "X"} (${a.healthcare.routineName || "-"}) / 볼륨 ${a.healthcare.volumeKg.toLocaleString()}kg(${volDeltaStr}) / 체중 ${a.healthcare.weightKg}kg / 식단 ${a.healthcare.kcal}kcal / 탄 ${a.healthcare.carbG}g / 단 ${a.healthcare.proteinG}g / 지 ${a.healthcare.fatG}g`,
      `3. 💰 자산관리 사업부: 수입 ${a.finance.income.toLocaleString()}원 / 지출 ${a.finance.expense.toLocaleString()}원 / 주식 변동 ${a.finance.stockDelta >= 0 ? "+" : ""}${a.finance.stockDelta.toLocaleString()}원 / 특이사항: ${a.finance.note || "-"}`,
      `4. 🎬 미디어 사업부: 작업 내용: ${a.media.workSummary || "-"}`,
      `5. ⚙️ 경영지원 사업부 (수면): 취침 ${a.infra.sleepTime} ~ 기상 ${a.infra.wakeTime} (총 ${formatDurationKo(a.infra.totalSleepMinutes)}) / 규칙성 ${a.infra.regularityScore}점 / 특이사항: ${a.infra.note || "-"}`
    ].join("\n");
  }

  /**
   * 일일 장 마감 리포트 생성 (내부 양식명 제거, 깔끔한 증권가 리포트 스타일)
   */
  function buildMarketCloseReport(record, divisionEval, company) {
    const m = record.market;
    const a = record.actuals;
    const sign = m.change > 0 ? "▲" : m.change < 0 ? "▼" : "-";
    const dateFmt = record.date.replace(/-/g, ".");

    const anomalyLines = divisionEval.anomalies.map((an, idx) => {
      if (an.key === "rnd") {
        return `  ${idx + 1}) R&D 부문: 순공시간 ${formatDuration(a.rnd.studyMinutes)}, 완료 ${a.rnd.completedPages || 0}p/${a.rnd.guidancePages || 0}p. ${
          an.score >= 0 ? "학습 펀더멘털 개선이 주가 하방을 방어했습니다." : "순공시간 및 진도 괴리가 멀티플 부담 요인으로 작용했습니다."
        }`;
      }
      if (an.key === "healthcare") {
        return `  ${idx + 1}) 헬스케어 부문: ${a.healthcare.workedOut ? `${a.healthcare.routineName} ${(a.healthcare.volumeKg || 0).toLocaleString()}kg` : "휴식일"}, 식단 ${a.healthcare.kcal || 0}kcal(단백질 ${a.healthcare.proteinG || 0}g).`;
      }
      if (an.key === "finance") {
        const net = (a.finance.income || 0) - (a.finance.expense || 0);
        return `  ${idx + 1}) 자산관리 부문: 현금흐름 Net ${net >= 0 ? "+" : ""}${net.toLocaleString()}원.`;
      }
      if (an.key === "infra") {
        return `  ${idx + 1}) 경영지원 부문: 총 수면 ${formatDurationKo(a.infra.totalSleepMinutes)}, 규칙성 ${a.infra.regularityScore || 0}점.${
          divEval.infraShock ? " (4시간 미만 수면 쇼크로 장전 하방 압력 반영)" : ""
        }`;
      }
      return `  ${idx + 1}) 미디어 부문: ${a.media.workSummary || "보류"}`;
    });

    return [
      `[HSPC Corp. ${dateFmt} (${record.dayOfWeek}) 장 마감 리포트]`,
      `■ 시세 요약`,
      `  - 종가: ${m.close.toLocaleString()}원 (${sign}${Math.abs(m.change).toLocaleString()}원 / ${m.changePct > 0 ? "+" : ""}${m.changePct}%)`,
      `  - 시가 ${m.open.toLocaleString()}원 / 고가 ${m.high.toLocaleString()}원 / 저가 ${m.low.toLocaleString()}원`,
      `  - 거래량: ${m.volume.toLocaleString()}주 | 시가총액: ${(m.marketCap / 100000000).toFixed(2)}억원 (${company.sharesOutstanding.toLocaleString()}주)`,
      ``,
      `■ 핵심 사업부 분석`,
      ...anomalyLines
    ].join("\n");
  }

  /**
   * D-1 증권가 컨센서스 수치 계산 (가이던스 기대치 65% + 최근 확정 추세 35% 독립 산출)
   * 기존의 확정치×1.04 순환 참조(영구 어닝 쇼크) 버그 완전 제거
   */
  function computeConsensusData(latestClose, scopeFin, weeklyGuidance, periodType = "주간", inbodyInfo = null, weeklyHistory = [], company = null) {
    const is = scopeFin.incomeStatement;
    const m = scopeFin.metrics;
    const C = window.HSPC.CONSTANTS;
    const coef = C ? C.COEFFICIENTS : {
      rndPerPage: 1625, rndPerStudyHour: 32500, hcPerVolumeKg: 10.5, hcInbodyBase: 315000,
      infraSleepBase: 200000, weeklyDepreciation: 32500000, bondPrincipal: 1500000000
    };
    const wg = weeklyGuidance || {};
    const gdPages = Number(wg.rnd?.targetPages || 180);
    const gdStudyH = Number(wg.rnd?.targetStudyMinutes || 1200) / 60;
    const gdVol = Number(wg.healthcare?.targetWeeklyVolumeKg || 54000);
    const gdReg = Number(wg.infra?.minRegularity || 50);
    const gdVarLimit = Number(wg.finance?.weeklyVariableLimit || 100000);

    const gdRndRev = Math.round((gdPages * coef.rndPerPage + gdStudyH * coef.rndPerStudyHour) * 100);
    const gdHcRev = Math.round((gdVol * coef.hcPerVolumeKg + coef.hcInbodyBase) * 100);
    const gdInfraRev = Math.round((coef.infraSleepBase + 100) * (0.5 + gdReg / 100) * 100);
    const gdRev = gdRndRev + gdHcRev + gdInfraRev;
    const gdCogs = 24 * latestClose * 100;
    const gdDep = coef.weeklyDepreciation;
    const gdSga = gdVarLimit * 100;
    const gdOp = gdRev - gdCogs - gdSga - gdDep;
    const spread = (C && C.CREDIT_RATINGS && company?.bond?.creditRating && C.CREDIT_RATINGS[company.bond.creditRating]) || 0.009;
    const baseRate = company?.bond?.baseRate || 0.0325;
    const gdNonOp = -Math.round(((company?.bond?.principal || coef.bondPrincipal) * (baseRate + spread)) / 365 * 7);
    const gdNet = gdOp + gdNonOp;

    const recent4 = (weeklyHistory || []).filter((w) => w && w.incomeStatement).slice(-4);
    const avgHist = (k, fallback) => recent4.length
      ? recent4.reduce((s, w) => s + Number(w.incomeStatement[k] || 0), 0) / recent4.length
      : fallback;

    const wkRev = Math.round(gdRev * 0.65 + avgHist("revenue", gdRev) * 0.35);
    const wkOp = Math.round(gdOp * 0.65 + avgHist("operatingProfit", gdOp) * 0.35);
    const wkNet = Math.round(gdNet * 0.65 + avgHist("netIncome", gdNet) * 0.35);

    const mult = (periodType === "월간" || periodType === "분기" || periodType === "연간")
      ? Math.max(1, Number(scopeFin.weekCount || (periodType === "월간" ? 4 : periodType === "분기" ? 13 : 52)))
      : 1;
    const estRev = Math.round(wkRev * mult);
    const estOp = Math.round(wkOp * mult);
    const estNet = Math.round(wkNet * mult);
    const surpriseRatio = estNet !== 0 ? (is.netIncome - estNet) / Math.abs(estNet) : 0;
    const targetMult = Math.max(1.04, Math.min(1.22, 1.10 + surpriseRatio * 0.08));
    const targetPrice = Math.round((latestClose * targetMult) / 10) * 10;

    return {
      periodType,
      targetPrice,
      estRev,
      estOp,
      estNet,
      estEps: m.eps,
      per: m.per,
      roe: m.roe,
      inbodyInfo,
      basisLabel: recent4.length ? `가이던스 65% · 최근 ${recent4.length}주 평균 35%` : "가이던스 기반 추정"
    };
  }

  /**
   * 실적발표 공시문 생성 (인바디/주간/월간/분기/연간 · 컨센서스 비교 + 사업부 코멘트 + CEO 코멘트 + 차기 가이던스)
   */
  function buildEarningsReleaseReport(opts) {
    const { periodType, label, scopeFin, consensus, divisionComments = {}, ceoComment = "", nextGuidance, macroGuidance = "", company, inbodyInfo } = opts;
    const is = scopeFin.incomeStatement;
    const m = scopeFin.metrics;
    const k = scopeFin.kpis;
    const fmt = (n) => `${n >= 0 ? "" : "-"}${Math.abs(n).toLocaleString()}원`;

    const mediaActive = Boolean(nextGuidance?.media?.note && nextGuidance.media.note.trim());
    const cmtLines = [
      `  - R&D: ${divisionComments.rnd || "가이던스 기준 대비 점검 완료"}`,
      `  - 헬스케어: ${divisionComments.hc || "운동 볼륨·식단·체성분 추이 반영"}`,
      `  - 자산관리: ${divisionComments.fin || "지출 한도 및 변동현금흐름 관리"}`,
      `  - 미디어: ${divisionComments.media || (mediaActive ? nextGuidance.media.note : "보류")}`,
      `  - 경영지원: ${divisionComments.infra || "수면 시간 및 규칙성 50점 방어"}`
    ];

    const guidanceLines = nextGuidance
      ? [
          `4. 차기 가이던스`,
          `  - R&D: 주간 ${nextGuidance.rnd.targetPages.toLocaleString()}단위 / 순공 ${formatDuration(nextGuidance.rnd.targetStudyMinutes)} (일일 ${(nextGuidance.rnd.dailyTargetStudyMinutes / 60).toFixed(1)}h)`,
          `  - 헬스케어: 주간 볼륨 ${nextGuidance.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg / ${nextGuidance.healthcare.targetKcal.toLocaleString()}kcal (단백질 ${nextGuidance.healthcare.targetProteinG}g)`,
          `  - 자산관리: 주간 지출 한도 ${nextGuidance.finance.weeklyVariableLimit.toLocaleString()}원`,
          `  - 미디어: ${mediaActive ? `O (${nextGuidance.media.note.trim()})` : "X (보류)"}`,
          `  - 경영지원: 수면 ${(nextGuidance.infra.minSleepMinutes / 60).toFixed(1)}~${(nextGuidance.infra.maxSleepMinutes / 60).toFixed(1)}h / 규칙성 ${nextGuidance.infra.minRegularity}점+`
        ]
      : [];

    if (periodType === "인바디" && inbodyInfo && inbodyInfo.latest) {
      const cur = inbodyInfo.latest;
      const avg = inbodyInfo.avg4w || cur;
      const dMus = (cur.muscleKg - avg.muscleKg).toFixed(2);
      const dPct = (cur.fatPct - avg.fatPct).toFixed(2);
      const dFat = (cur.fatKg - avg.fatKg).toFixed(2);
      return [
        `[HSPC Corp. ${label} 인바디 실적발표]`,
        `1. 인바디 확정치 vs 직전 4주 평균 컨센서스 (측정일 ${cur.date})`,
        `  - 골격근량: ${cur.muscleKg.toFixed(1)}kg (4주평균 ${avg.muscleKg.toFixed(2)}kg / ${Number(dMus) >= 0 ? "+" : ""}${dMus}kg)`,
        `  - 체지방률: ${cur.fatPct.toFixed(1)}% (4주평균 ${avg.fatPct.toFixed(2)}% / ${Number(dPct) >= 0 ? "+" : ""}${dPct}%p)`,
        `  - 체지방량: ${cur.fatKg.toFixed(1)}kg (4주평균 ${avg.fatKg.toFixed(2)}kg / ${Number(dFat) >= 0 ? "+" : ""}${dFat}kg)`,
        `  - W-1 헬스케어 누적: 운동 ${k.hcWorkouts}회 / 총 볼륨 ${k.hcVolume.toLocaleString()}kg`,
        ``,
        `2. 사업부별 코멘트 (W-1 선행 요인 리뷰)`,
        `  - 헬스케어: ${divisionComments.hc || "운동 볼륨·식단·체성분 추이 반영"}`,
        `  - 경영지원: ${divisionComments.infra || "수면 시간 및 규칙성 50점 방어"}`,
        ``,
        `3. CEO 인바디 총평`,
        `  ${ceoComment || "직전 주 운동·식단·수면 결과를 바탕으로 차기 체성분 개선 목표를 이어가겠습니다."}`,
        ``,
        `4. 차기 체성분 관리 가이던스`,
        `  - 헬스케어: 주간 볼륨 ${nextGuidance.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg / ${nextGuidance.healthcare.targetKcal.toLocaleString()}kcal (단백질 ${nextGuidance.healthcare.targetProteinG}g)`,
        `  - 경영지원: 수면 ${(nextGuidance.infra.minSleepMinutes / 60).toFixed(1)}~${(nextGuidance.infra.maxSleepMinutes / 60).toFixed(1)}h / 규칙성 ${nextGuidance.infra.minRegularity}점+`
      ].join("\n");
    }

    const revDiffPct = consensus?.estRev ? (((is.revenue - consensus.estRev) / Math.abs(consensus.estRev)) * 100).toFixed(1) : "0.0";
    const netDiffPct = consensus?.estNet ? (((is.netIncome - consensus.estNet) / Math.abs(consensus.estNet)) * 100).toFixed(1) : "0.0";

    return [
      `[HSPC Corp. ${label} ${periodType} 실적발표]`,
      `1. 재무제표 확정치 vs D-1 컨센서스`,
      `  - 매출액: ${fmt(is.revenue)} (컨센서스 ${fmt(consensus?.estRev || is.revenue)} · 괴리 ${Number(revDiffPct) >= 0 ? "+" : ""}${revDiffPct}%)`,
      `  - 영업이익: ${fmt(is.operatingProfit)} (R&D ${fmt(is.rndRev)} / 헬스케어 ${fmt(is.hcRev)} / 경영지원 ${fmt(is.infraRev)})`,
      `  - 당기순이익: ${fmt(is.netIncome)} (컨센서스 ${fmt(consensus?.estNet || is.netIncome)} · 괴리 ${Number(netDiffPct) >= 0 ? "+" : ""}${netDiffPct}%)`,
      `  - 기말 현금: ${fmt(m.endingCash)} | 발행주식수: ${m.sharesOutstanding.toLocaleString()}주`,
      `  - 밸류에이션: EPS ${m.eps.toLocaleString()}원 | PER ${m.per}배 | ROE ${m.roe}% | ROS ${m.ros}%`,
      ``,
      `2. 사업부별 코멘트`,
      ...cmtLines,
      ``,
      `3. CEO 코멘트`,
      `  ${ceoComment || "계획 대비 순공시간과 수면 규칙성 방어를 최우선 과제로 실행하겠습니다."}`,
      ``,
      ...(macroGuidance ? [`4. 차기 ${periodType} 전략 가이던스`, `  ${macroGuidance}`] : guidanceLines)
    ].join("\n");
  }

  /**
   * 증권가 예상치(컨센서스) 리포트 생성 (D-1 발행용)
   */
  function buildBrokerageConsensusReport(targetDate, eventTitle, latestClose, weeklyFin, weeklyGuidance, inbodyInfo = null, weeklyHistory = [], company = null) {
    if (String(eventTitle).includes("인바디") && inbodyInfo && inbodyInfo.latest) {
      const avg = inbodyInfo.avg4w || inbodyInfo.latest;
      const cur = inbodyInfo.latest;
      return [
        `[여의도 리서치 · HSPC Corp. InBody Preview] ${targetDate} 인바디 실적발표 예상치`,
        `투자의견: BUY (유지) | 현재가 ${latestClose.toLocaleString()}원`,
        ``,
        `■ 직전 4주 평균 컨센서스 (W-1 볼륨·식단 반영)`,
        `  - 예상 골격근량: ${avg.muscleKg.toFixed(2)}kg (직전 ${cur.muscleKg.toFixed(1)}kg)`,
        `  - 예상 체지방률: ${avg.fatPct.toFixed(2)}% (직전 ${cur.fatPct.toFixed(1)}%)`,
        `  - 예상 체지방량: ${avg.fatKg.toFixed(2)}kg (직전 ${cur.fatKg.toFixed(1)}kg)`,
        ``,
        `■ 핵심 관전 포인트`,
        `  1) W-1 헬스케어 목표 볼륨(${weeklyGuidance.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg) 달성 여부`,
        `  2) 단백질(${weeklyGuidance.healthcare.targetProteinG}g) 및 수면 규칙성(${weeklyGuidance.infra.minRegularity}점+) 유지 확인`
      ].join("\n");
    }

    const pType = String(eventTitle).includes("월간") ? "월간" : String(eventTitle).includes("분기") ? "분기" : String(eventTitle).includes("연간") ? "연간" : "주간";
    const c = computeConsensusData(latestClose, weeklyFin, weeklyGuidance, pType, inbodyInfo, weeklyHistory, company);
    return [
      `[여의도 리서치 · HSPC Corp. Preview] ${targetDate} ${eventTitle} 예상치`,
      `투자의견: BUY (유지) | 목표주가: ${c.targetPrice.toLocaleString()}원 (현재가 ${latestClose.toLocaleString()}원)`,
      ``,
      `■ D-1 컨센서스 추정치`,
      `  - 예상 매출액: ${(c.estRev / 100000000).toFixed(2)}억원 | 예상 영업이익: ${(c.estOp / 100000000).toFixed(2)}억원`,
      `  - 예상 순이익: ${(c.estNet / 100000000).toFixed(2)}억원 | 예상 EPS: ${c.estEps.toLocaleString()}원 (PER ${c.per}배 · ROE ${c.roe}%)`,
      ``,
      `■ 핵심 관전 포인트`,
      `  1) R&D 순공시간 주간 목표(${formatDuration(weeklyGuidance.rnd.targetStudyMinutes)}) 달성 여부가 단기 멀티플 상향의 핵심 촉매`,
      `  2) 헬스케어 주간 볼륨(${weeklyGuidance.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg) 및 체성분 추세 확인`,
      `  3) 수면 규칙성 ${weeklyGuidance.infra.minRegularity}점 방어를 통한 펀더멘털 안정성 점검`
    ].join("\n");
  }

  /**
   * 턴제 기자 질의응답 생성 (거버넌스 ① 엄수: Q1~Q4 질문만 단독 출력, 절대 답변 생성 안 함)
   */
  function generateJournalistQuestions(weeklyFin, weeklyGuidance, company) {
    const k = weeklyFin.kpis;
    const rndTargetH = (weeklyGuidance.rnd.targetStudyMinutes / 60).toFixed(1);
    const rndActualH = (k.rndStudyMin / 60).toFixed(1);
    const hcTargetV = weeklyGuidance.healthcare.targetWeeklyVolumeKg;

    return [
      {
        id: "Q1",
        outlet: "한국경제 · R&D 담당 기자",
        question: `이번 주 R&D 누적 순공시간이 ${rndActualH}h로 가이던스(${rndTargetH}h) 대비 ${
          k.rndStudyMin >= weeklyGuidance.rnd.targetStudyMinutes ? "상회" : "미달"
        }했습니다. 페이지 진도보다 순공시간 퀄리티가 핵심인데, 차주 가이던스의 실행 신뢰도를 높이기 위한 구체적 시간표 조정안은 무엇입니까?`
      },
      {
        id: "Q2",
        outlet: "매일경제 · 라이프/인프라 기자",
        question: `주간 평균 수면시간 ${k.avgSleepHours}h, 수면 규칙성 ${k.avgRegularity}점을 기록했습니다(방어선 50점). 야간 취침 지연이 장전 시가 갭과 순공시간 잠식으로 이어지는 악순환을 끊기 위한 인프라 개편 계획이 있습니까?`
      },
      {
        id: "Q3",
        outlet: "서울경제 · 헬스케어/자본배분 기자",
        question: `헬스케어 주간 볼륨(${k.hcVolume.toLocaleString()}kg vs 가이던스 ${hcTargetV.toLocaleString()}kg)과 변동지출(${k.varExpense.toLocaleString()}원 vs 한도 10만원)의 균형이 중요해 보입니다. 식단 유지 비용과 재무 건전성 사이의 우선순위 기준을 말씀해 주십시오.`
      },
      {
        id: "Q4",
        outlet: "여의도 리서치 · 밸류에이션 애널리스트",
        question: `현재 발행주식수 ${weeklyFin.metrics.sharesOutstanding.toLocaleString()}주, 주간 기준 EPS ${weeklyFin.metrics.eps.toLocaleString()}원(PER ${weeklyFin.metrics.per}배)을 기록 중입니다. 자사주 매입 소각 이후 차기 멀티플 리레이팅을 이끌 핵심 모멘텀(미디어 가동 또는 R&D 서프라이즈)은 무엇입니까?`
      }
    ];
  }

  /**
   * SOP §5 새 세션 이관용 마스터 프롬프트 생성
   */
  function buildSessionHandoffPrompt(company, latestRecord) {
    return `[HSPC Corp. 시스템 운영 마스터 프롬프트 - 최신 상태 동기화] 너는 상장법인 'HSPC Corp.(티커: HSPC)'의 전담 증권가 리서치 애널리스트이자 취재 기자다. 아래 7대 절대 원칙을 엄수하여 장전·장마감·주간 결산 리포트를 작성하라. 1. [턴제 Q&A 엄수] 주간 실적발표 후 사용자가 "기자 질의응답 받겠습니다"라고 하면, 절대 스스로 답변을 쓰지 말고 날카로운 기자 질문(Q1~Q4)만 출력한 뒤 사용자(CEO)의 답변을 기다려라. 2. [시간차(Lag) 해석 고정] 월요일 인바디(골격근·체지방·체지방률)는 항상 '직전 주(W-1)'의 운동·식단·수면이 반영된 후행 결과로 해석하라. 3. [최신 R&D 기준 적용] R&D는 페이지(p)·단위 체계로 운영한다(1단위=7분, 단위당 1,625원). 헌법은 1p당 2단위로 계산하며, 페이지 수보다 '순공시간' 충족 여부를 최우선으로 평가하라. 4. [자사주 및 재무 연속성] 현재 발행주식수 ${company.sharesOutstanding.toLocaleString()}주, 자사주 누적 집행 ${company.buyback.executedAmount.toLocaleString()}원, 직전 종가(${latestRecord.date}) ${latestRecord.market.close.toLocaleString()}원을 정확히 승계하라. 예금 변동은 가용 현금(Net Zero) 산정에서 제외하고, 삭제된 공시 항목(지출 세부내역, AI 수익)은 요구하지 마라. 5. [KRX 호가 및 현실적 수급] 주가는 10원 호가 단위와 동적 갭오픈을 준수한다. 총 거래량과 주체별 수급(기관·외인·개인·기타법인)은 끝자리 라운드 넘버(00주)를 배제한 난수를 사용하되, 4주체 합계는 반드시 Net 0주로 동기화하고 실제 주식시장 매매 성향에 근거해 서술하라. 6. [선택과 집중(Anomaly Reporting)] 당일 주가에 크리티컬한 변곡점을 만든 핵심 1~2개 사업부를 중심으로 깊게 분석하라. 7. [수면 인프라 판정] 최적 수면 밴드는 7~9시간, 4시간 미만은 '인프라 쇼크(갭하락 요인)', 수면 규칙성은 50점 이상 방어 및 패턴 전진을 긍정 평가한다.`;
  }

  return {
    getKoreanDayOfWeek,
    formatDuration,
    parseDailyDisclosureText,
    buildDailyDisclosureForm1,
    buildMarketCloseReport,
    computeConsensusData,
    buildEarningsReleaseReport,
    buildBrokerageConsensusReport,
    generateJournalistQuestions,
    buildSessionHandoffPrompt
  };
})();
