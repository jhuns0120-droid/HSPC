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

  function formatEok(krw) {
    const n = Number(krw) || 0;
    const val = n / 100000000;
    const s = val.toFixed(2);
    return `${s === "-0.00" ? "0.00" : s}억`;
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
          divisionEval.infraShock ? " (4시간 미만 수면 쇼크로 장전 하방 압력 반영)" : ""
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
  function computeConsensusData(latestClose, scopeFin, weeklyGuidance, periodType = "주간", inbodyInfo = null, weeklyHistory = [], company = null, consensusHistory = null) {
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

    const isMacroPeriod = (periodType === "월간" || periodType === "분기" || periodType === "연간");
    const defaultMult = periodType === "월간" ? 4 : periodType === "분기" ? 13 : 52;
    const rawWeeks = Number(scopeFin.closedWeekCount || scopeFin.weekCount || defaultMult);
    const mult = isMacroPeriod ? Math.max(1, rawWeeks) : 1;

    const pKey = scopeFin.periodKey ? String(scopeFin.periodKey) : "";
    const chPrefix = periodType === "월간" ? "M" : periodType === "분기" ? "Q" : periodType === "연간" ? "Y" : "W";
    const snap = (consensusHistory && pKey) ? consensusHistory[`${chPrefix}:${pKey}`] : null;
    const useSnap = Boolean(
      isMacroPeriod && snap &&
      Number.isFinite(Number(snap.revenue)) &&
      Number.isFinite(Number(snap.operatingProfit)) &&
      Number.isFinite(Number(snap.netIncome))
    );

    const gdPeriodRev = useSnap ? Number(snap.revenue) : Math.round(gdRev * mult);
    const gdPeriodOp = useSnap ? Number(snap.operatingProfit) : Math.round(gdOp * mult);
    const gdPeriodNet = useSnap ? Number(snap.netIncome) : Math.round(gdNet * mult);

    const histPeriodRev = Math.round(avgHist("revenue", gdRev) * mult);
    const histPeriodOp = Math.round(avgHist("operatingProfit", gdOp) * mult);
    const histPeriodNet = Math.round(avgHist("netIncome", gdNet) * mult);

    const estRev = Math.round(gdPeriodRev * 0.65 + histPeriodRev * 0.35);
    const estOp = Math.round(gdPeriodOp * 0.65 + histPeriodOp * 0.35);
    const estNet = Math.round(gdPeriodNet * 0.65 + histPeriodNet * 0.35);

    const wkNet = Math.round(estNet / mult);
    // 정보 비대칭 원칙: 미공시 당기순이익(is.netIncome) 참조 완전 제거 — 공개 가이던스 대비 최근 확정 추세만으로 독립 목표주가 산출
    const histAvgNet = avgHist("netIncome", wkNet);
    const growthRatio = histAvgNet !== 0 ? (wkNet - histAvgNet) / Math.abs(histAvgNet) : 0;
    const targetMult = Math.max(1.04, Math.min(1.22, 1.10 + growthRatio * 0.08));
    const targetPrice = Math.round((latestClose * targetMult) / 10) * 10;

    const basisLabel = recent4.length
      ? `${useSnap ? "공식 가이던스" : "가이던스"} 65% · 최근 ${recent4.length}주 확정 평균 35%${isMacroPeriod ? ` (${mult}주)` : ""}`
      : (useSnap ? "공식 가이던스 기반 추정" : "가이던스 기반 독립 추정");

    return {
      periodType,
      targetPrice,
      estRev,
      estOp,
      estNet,
      estEps: recent4.length ? Math.round((avgHist("netIncome", wkNet) / 7 * 365) / Math.max(1, company?.sharesOutstanding || 813778)) : m.eps,
      per: m.per,
      roe: m.roe,
      inbodyInfo,
      basisLabel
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
    const opDiffPct = consensus?.estOp ? (((is.operatingProfit - consensus.estOp) / Math.abs(consensus.estOp)) * 100).toFixed(1) : "0.0";
    const netDiffPct = consensus?.estNet ? (((is.netIncome - consensus.estNet) / Math.abs(consensus.estNet)) * 100).toFixed(1) : "0.0";

    return [
      `[HSPC Corp. ${label} ${periodType} 실적발표]`,
      `1. 재무제표 확정치 vs D-1 컨센서스`,
      `  - 매출액: ${fmt(is.revenue)} (컨센서스 ${formatEok(consensus?.estRev || is.revenue)} · 괴리 ${Number(revDiffPct) >= 0 ? "+" : ""}${revDiffPct}%)`,
      `  - 영업이익: ${fmt(is.operatingProfit)} (컨센서스 ${formatEok(consensus?.estOp || is.operatingProfit)} · 괴리 ${Number(opDiffPct) >= 0 ? "+" : ""}${opDiffPct}%)`,
      `  - 당기순이익: ${fmt(is.netIncome)} (컨센서스 ${formatEok(consensus?.estNet || is.netIncome)} · 괴리 ${Number(netDiffPct) >= 0 ? "+" : ""}${netDiffPct}%)`,
      `  - 기말 현금: ${fmt(m.endingCash)} | 발행주식수: ${m.sharesOutstanding.toLocaleString()}주`,
      `  - 밸류에이션: EPS ${m.eps.toLocaleString()}원 | PER ${m.per}배 | ROE ${m.roe}% | ROS ${m.ros}%`,
      ``,
      `2. 사업부별 코멘트`,
      ...cmtLines,
      ``,
      `3. CEO 코멘트`,
      `  ${ceoComment || "계획 대비 순공시간과 수면 규칙성 방어를 최우선 과제로 실행하겠습니다."}`,
      ``,
      ...(macroGuidance ? [`4. 차기 ${periodType} 전략 가이던스`, `  ${macroGuidance}`] : guidanceLines),
      ...(opts && opts.mediaSnapshot ? [
        ``,
        `5. 미디어 KPI 보조 지표 (회계 매출 외 비재무 추적)`,
        `  - 월간 롱폼 업로드: ${opts.mediaSnapshot.uploadsLongform || 0}편 | 누적 조회수: ${(opts.mediaSnapshot.cumViews || 0).toLocaleString()}회`,
        `  - 현재 구독자: ${(opts.mediaSnapshot.currentSubscribers || 0).toLocaleString()}명 | 광고 수익: $${Number(opts.mediaSnapshot.adRevenueUsd || 0).toFixed(1)}`
      ] : [])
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
      `  - 예상 매출액: ${formatEok(c.estRev)} | 예상 영업이익: ${formatEok(c.estOp)}`,
      `  - 예상 순이익: ${formatEok(c.estNet)} | 예상 EPS: ${c.estEps.toLocaleString()}원 (PER ${c.per}배 · ROE ${c.roe}%)`,
      ``,
      `■ 핵심 관전 포인트`,
      `  1) R&D 순공시간 주간 목표(${formatDuration(weeklyGuidance.rnd.targetStudyMinutes)}) 달성 여부가 단기 멀티플 상향의 핵심 촉매`,
      `  2) 헬스케어 주간 볼륨(${weeklyGuidance.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg) 및 체성분 추세 확인`,
      `  3) 수면 규칙성 ${weeklyGuidance.infra.minRegularity}점 방어를 통한 펀더멘털 안정성 점검`
    ].join("\n");
  }

  return {
    getKoreanDayOfWeek,
    formatDuration,
    formatEok,
    buildMarketCloseReport,
    computeConsensusData,
    buildEarningsReleaseReport,
    buildBrokerageConsensusReport
  };
})();
