/**
 * HSPC Corp. Event-Driven Financial News Engine
 * - High-signal only (avoids alert fatigue):
 *   1) earnings  : 실적·IR (공시 확정 시 서프라이즈 + 강점/보완점 2단 진단)
 *   2) consensus : 컨센서스 (D-1 프리뷰, n.nn억 통일 표기)
 *   3) market    : 시황·기술 (골든/데드크로스, BB 돌파, 신고가/신저가, 3연속 등락)
 *   4) macro     : 거시·일정 (금통위/FOMC/사모사채/자사주/시험 마일스톤)
 */
window.HSPC = window.HSPC || {};

window.HSPC.NewsEngine = (function () {
  const CAT_LABELS = {
    all: "전체",
    column: "에이전트 칼럼",
    stats: "통계 분석",
    earnings: "실적·IR",
    consensus: "컨센서스",
    market: "시황·기술",
    macro: "거시·일정"
  };

  function fmtEok(v) {
    const val = (Number(v) || 0) / 100000000;
    const s = val.toFixed(2);
    return `${s === "-0.00" ? "0.00" : s}억`;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function createSeedNews() {
    return [
      {
        id: "nw-ipo",
        eventKey: "seed-ipo",
        date: "2026-11-01",
        category: "macro",
        outlet: "HSPC 공시",
        impact: "bull",
        headline: "HSPC Corp. 공모가 10,000원 유가증권시장 상장 (총 100만 주)",
        summary: "자기계발 가치 상승을 목표로 R&D(50%)·헬스케어(20%)·자산관리(20%)·미디어(10%) 사업부를 편제하여 시총 100억 규모로 신규 상장했습니다.",
        strengths: ["명확한 5대 사업부 정량 KPI 체계 구축", "초기 무차입·현금 100억 건전 재무구조 출발"],
        weaknesses: ["수면 패턴 불균형 및 목표 과설정 리스크 상존"],
        read: true
      },
      {
        id: "nw-nov-earn",
        eventKey: "seed-m-2026-11",
        date: "2026-11-30",
        category: "earnings",
        outlet: "한국경제",
        impact: "bull",
        headline: "HSPC 11월 월간 매출 8.04억·순이익 5.40억… 컨센서스 대폭 상회",
        summary: "컨센서스(매출 5.75억 · 순이익 1.15억)를 크게 웃도는 어닝 서프라이즈를 기록했습니다. (47W·48W 주간 이자비용 오기 교정 완료 수치 기준)",
        strengths: ["R&D(3.62억)·헬스케어(3.57억) 핵심 부문 쌍끌이 호조", "영업이익률 66.1% 고수익 구조 확인"],
        weaknesses: ["11월 후반 순공시간이 10시간대로 둔화되며 모멘텀 방어 과제 부각"],
        read: true
      },
      {
        id: "nw-buyback",
        eventKey: "seed-buyback-done",
        date: "2026-12-05",
        category: "macro",
        outlet: "HSPC 공시",
        impact: "bull",
        headline: "자사주 30억 매입 프로그램 전량 집행·186,222주 소각 완료",
        summary: "누적 186,222주를 소각 완료하며 발행주식수가 813,778주로 감소(-18.6%)했습니다. 주당순이익(EPS) 레버리지 효과가 본격화됩니다.",
        strengths: ["주주환원 약속 100% 이행으로 시장 신뢰 확보", "발행주식 감소로 EPS·ROE 상승 탄력 강화"],
        weaknesses: ["자사주 소각 이후 주가 하방 경직성을 뒷받침할 자체 실적 모멘텀 필요"],
        read: true
      },
      {
        id: "nw-49w",
        eventKey: "seed-w-49W",
        date: "2026-12-05",
        category: "earnings",
        outlet: "매일경제",
        impact: "neutral",
        headline: "HSPC 49W 매출 1.54억(예상 1.58억) · 순이익 0.92억 기록",
        summary: "여행 일정 감안 시 순공시간 15h 14m으로 전주 수준을 방어했으나 컨센서스 매출은 소폭 하회했습니다. 기준금리 3.25% 인상에 따라 주간 이자는 119만원으로 소폭 증가했습니다.",
        strengths: ["주간 운동 5회 완수 및 디로딩 루틴 안정 정착", "순이익 컨센서스(-0.10억) 대비 흑자 방어 성공"],
        weaknesses: ["3주 연속 주간 순공 10시간대 고착화", "수면 규칙성 39.9점으로 방어선(50점) 하회"],
        read: true
      },
      {
        id: "nw-50w",
        eventKey: "seed-w-50W",
        date: "2026-12-12",
        category: "earnings",
        outlet: "한국경제",
        impact: "bull",
        headline: "HSPC 50W 확정 실적 발표… 매출 1.93억·순이익 1.40억 반등",
        summary: "50W 확정 매출이 컨센서스(1.86억)를 +3.5% 상회하며 49W 둔화세를 끊어냈습니다. 헬스케어 부문(1.22억)이 외형 성장을 견인했습니다.",
        strengths: ["헬스케어 9th Routine 본운동 진입과 함께 볼륨 급증", "판관비 효율화 및 순이익 1.40억(+52.5% WoW) 회복"],
        weaknesses: ["R&D 순공시간 20h 돌파 여부 및 헌법 진도 회복이 핵심 과제"],
        read: false
      },
      {
        id: "nw-ib-1214",
        eventKey: "seed-ib-2026-12-14",
        date: "2026-12-14",
        category: "earnings",
        outlet: "여의도 리서치",
        impact: "bull",
        headline: "HSPC 12월 2주차 인바디 공시… 골격근량 31.8kg·체지방률 19.4%",
        summary: "직전 4주 평균 대비 골격근량은 +0.25kg 상승하고 체지방률은 -0.50%p 개선되며 상반기 벌크업(린매스업) 품질이 뚜렷하게 향상되었습니다.",
        strengths: ["골격근량 31.8kg(4주 고점) 회복 및 체지방률 19%대 초반 진입", "단백질 섭취 기조와 주 5회 루틴 정착 효과 가시화"],
        weaknesses: ["체중 75kg·골격근량 34kg 연간 목표까지 지속적인 잉여 칼로리 유지 필요"],
        read: false
      }
    ];
  }

  function ensureNews(state) {
    if (!Array.isArray(state.news) || state.news.length === 0) {
      state.news = createSeedNews();
    }
    return state.news;
  }

  function pushArticle(state, article) {
    const list = ensureNews(state);
    if (article.eventKey) {
      const existIdx = list.findIndex((n) => n && n.eventKey === article.eventKey);
      if (existIdx >= 0) {
        if (article.replaceIfExists) {
          const prev = list[existIdx];
          const updated = Object.assign({}, prev, article, {
            id: prev.id,
            read: prev.read
          });
          delete updated.replaceIfExists;
          list[existIdx] = updated;
          return updated;
        }
        return null;
      }
    }
    const cleanArticle = Object.assign({}, article);
    delete cleanArticle.replaceIfExists;
    const item = Object.assign({
      id: `nw-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: window.HSPC.getTodayLocalStr(),
      category: "market",
      outlet: "HSPC 리서치",
      impact: "neutral",
      headline: "",
      summary: "",
      strengths: [],
      weaknesses: [],
      read: false
    }, cleanArticle);
    list.unshift(item);
    if (list.length > 80) state.news = list.slice(0, 80);
    return item;
  }

  function publishFromEarnings(state, payload) {
    const { periodType, label, date, scopeFin, consensus, inbodyInfo, weeklyGuidance } = payload;
    const isInbody = periodType === "인바디";

    if (isInbody && inbodyInfo && inbodyInfo.latest) {
      const cur = inbodyInfo.latest;
      const avg = inbodyInfo.avg4w || cur;
      const dMus = cur.muscleKg - avg.muscleKg;
      const dPct = cur.fatPct - avg.fatPct;
      const impact = dMus >= 0 && dPct <= 0.1 ? "bull" : dMus < -0.2 || dPct > 0.5 ? "bear" : "neutral";
      return pushArticle(state, {
        eventKey: `earn-ib-${cur.date}`,
        date: date || cur.date,
        category: "earnings",
        outlet: "여의도 리서치",
        impact,
        headline: `${label}… 골격근 ${cur.muscleKg.toFixed(1)}kg(${dMus >= 0 ? "+" : ""}${dMus.toFixed(2)}) · 체지방 ${cur.fatPct.toFixed(1)}%`,
        summary: `직전 4주 평균(근육 ${avg.muscleKg.toFixed(2)}kg, 체지방률 ${avg.fatPct.toFixed(2)}%) 대비 후행 체성분 결과가 공시되었습니다.`,
        strengths: dMus >= 0 ? [`골격근량 4주 평균 대비 +${dMus.toFixed(2)}kg 증가`] : ["W-1 측정 데이터 정상 공시 및 추세 모니터링 유지"],
        weaknesses: dPct > 0.2 ? [`체지방률 4주 평균 대비 +${dPct.toFixed(2)}%p 상승 (식단 잉여폭 점검)`] : ["지속적인 단백질 섭취·수면 규칙성 방어 필요"]
      });
    }

    const is = scopeFin.incomeStatement;
    const k = scopeFin.kpis || {};
    const wg = weeklyGuidance || {};
    const estRev = consensus?.estRev || is.revenue;
    const estNet = consensus?.estNet || is.netIncome;
    const revDiffPct = estRev ? ((is.revenue - estRev) / Math.abs(estRev)) * 100 : 0;
    const netDiffPct = estNet ? ((is.netIncome - estNet) / Math.abs(estNet)) * 100 : 0;
    const impact = netDiffPct >= 5 || revDiffPct >= 5 ? "bull" : netDiffPct <= -5 || revDiffPct <= -5 ? "bear" : "neutral";
    const verdict = impact === "bull" ? "상회(Beat)" : impact === "bear" ? "하회(Miss)" : "부합(In-line)";

    const strengths = [];
    const weaknesses = [];
    if (is.revenue >= estRev) strengths.push(`매출 ${fmtEok(is.revenue)}로 컨센서스(${fmtEok(estRev)}) 대비 +${revDiffPct.toFixed(1)}% 상회`);
    else weaknesses.push(`매출 ${fmtEok(is.revenue)}로 컨센서스(${fmtEok(estRev)}) 대비 ${revDiffPct.toFixed(1)}% 하회`);
    if (periodType === "주간") {
      const targetMin = Number(wg.rnd?.targetStudyMinutes || 1200);
      if ((k.rndStudyMin || 0) >= targetMin) strengths.push(`R&D 순공시간 ${(k.rndStudyMin / 60).toFixed(1)}h 목표 달성`);
      else weaknesses.push(`R&D 순공시간 ${(k.rndStudyMin / 60).toFixed(1)}h (목표 ${(targetMin / 60).toFixed(1)}h 대비 미달)`);
      if ((k.avgRegularity || 0) >= 50) strengths.push(`수면 규칙성 ${k.avgRegularity}점 방어 성공`);
      else weaknesses.push(`수면 규칙성 ${k.avgRegularity || 0}점 (방어선 50점 하회)`);
      if ((k.hcWorkouts || 0) >= 5) strengths.push(`운동 ${k.hcWorkouts}회 완수`);
    }
    if (!strengths.length) strengths.push(`영업이익 ${fmtEok(is.operatingProfit)} · EPS ${(scopeFin.metrics?.eps || 0).toLocaleString()}원 확정`);
    if (!weaknesses.length) weaknesses.push("차기 가이던스 실행률 100% 방어 및 변동성 관리");

    return pushArticle(state, {
      eventKey: `earn-${periodType}-${date}`,
      replaceIfExists: true,
      date,
      category: "earnings",
      outlet: "HSPC 공시",
      impact,
      headline: `[${periodType}] ${label} 매출 ${fmtEok(is.revenue)}·순이익 ${fmtEok(is.netIncome)} (${verdict})`,
      summary: `D-1 컨센서스(매출 ${fmtEok(estRev)} · 순이익 ${fmtEok(estNet)}) 대비 매출 ${revDiffPct >= 0 ? "+" : ""}${revDiffPct.toFixed(1)}%, 순이익 ${netDiffPct >= 0 ? "+" : ""}${netDiffPct.toFixed(1)}% 괴리를 기록했습니다.`,
      strengths,
      weaknesses
    });
  }

  function publishFromBondAction(state, tx) {
    if (!tx) return null;
    const isBorrow = tx.type === "BORROW";
    const isRepay = tx.type === "REPAY";
    const headline = isBorrow
      ? `HSPC 사모사채 ${fmtEok(tx.amount)} 추가 발행 (총 금리 연 ${(tx.totalRate * 100).toFixed(2)}%)`
      : isRepay
        ? `HSPC 차입금 ${fmtEok(tx.amount)} 조기 상환 완료`
        : `HSPC 신용등급(${tx.creditRating})·금리(연 ${(tx.totalRate * 100).toFixed(2)}%) 조정`;
    return pushArticle(state, {
      eventKey: `bond-${tx.id}`,
      date: tx.date,
      category: "macro",
      outlet: "HSPC 공시",
      impact: isRepay ? "bull" : isBorrow ? "neutral" : "neutral",
      headline,
      summary: tx.memo || "재무상태표 차입금 및 현금 잔고 변동이 즉시 반영되었습니다.",
      strengths: isRepay ? ["이자비용 절감 및 부채비율 개선"] : isBorrow ? ["단기 가용 현금 확충"] : ["투명한 금리·신용등급 공시"],
      weaknesses: isBorrow ? ["주간 이자비용 증가에 따른 영업외손익 부담 점검"] : []
    });
  }

  function calcDescStats(values) {
    const arr = (Array.isArray(values) ? values : [])
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v))
      .sort((a, b) => a - b);
    const n = arr.length;
    if (n === 0) return null;
    const sum = arr.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const mid = Math.floor(n / 2);
    const median = n % 2 === 1 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
    const variance = arr.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);
    return { n, mean, median, stdDev, min: arr[0], max: arr[n - 1] };
  }

  function pickExtremeCases(rows, valFn) {
    const valid = (Array.isArray(rows) ? rows : [])
      .map((row) => ({ date: String((row && (row.date || row.weekCode || row.closedAt || ""))).slice(0, 10), val: Number(valFn(row)), row }))
      .filter((x) => Number.isFinite(x.val));
    if (!valid.length) return { topCase: null, lowCase: null };
    let topCase = valid[0];
    let lowCase = valid[0];
    for (let i = 1; i < valid.length; i++) {
      if (valid[i].val > topCase.val) topCase = valid[i];
      if (valid[i].val < lowCase.val) lowCase = valid[i];
    }
    return { topCase, lowCase };
  }

  function formatReportBodyFallback(sections) {
    return (Array.isArray(sections) ? sections : [])
      .map((s) => `${s.title}\n${s.text}`)
      .join("\n\n");
  }

  function fmtStatsNum(st, digits = 0, unit = "") {
    if (!st) return "표본 없음";
    const f = (v) => (digits > 0 ? v.toFixed(digits) : Math.round(v).toLocaleString());
    return `평균 ${f(st.mean)}${unit} · 중앙값 ${f(st.median)}${unit} · 표준편차 ${f(st.stdDev)}${unit}`;
  }

  function pearsonR(xs, ys) {
    const n = Math.min(xs.length, ys.length);
    if (n < 7) return null;
    const mx = xs.reduce((a, b) => a + b, 0) / n;
    const my = ys.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let dx2 = 0;
    let dy2 = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - mx;
      const dy = ys[i] - my;
      num += dx * dy;
      dx2 += dx * dx;
      dy2 += dy * dy;
    }
    const stdX = Math.sqrt(dx2 / n);
    const stdY = Math.sqrt(dy2 / n);
    if (stdX === 0 || stdY === 0 || !Number.isFinite(stdX) || !Number.isFinite(stdY)) return null;
    const r = num / Math.sqrt(dx2 * dy2);
    return Number.isFinite(r) ? r : null;
  }

  // v10.0 다변량 통계 AI 기사 5종 자동 발행 엔진 (일 최대 1건 / 주 최대 3건 / 모듈 7일 쿨다운 / n<7 NaN 가드)
  function generateMultivariateStatsArticle(state) {
    ensureNews(state);
    const todayStr = window.HSPC.getTodayLocalStr();
    const todayMs = new Date(`${todayStr}T09:00:00`).getTime();
    const existingStats = state.news.filter((n) => n && n.category === "stats");
    if (existingStats.some((n) => n.date === todayStr)) return null;
    const recentWeekCnt = existingStats.filter((n) => {
      const t = new Date(`${n.date}T09:00:00`).getTime();
      return Number.isFinite(t) && (todayMs - t) <= 6 * 86400000;
    }).length;
    if (recentWeekCnt >= 3) return null;

    const cooldownOk = (modId) => !existingStats.some((n) => {
      if (!n.eventKey || !n.eventKey.endsWith(`-${modId}`)) return false;
      const t = new Date(`${n.date}T09:00:00`).getTime();
      return Number.isFinite(t) && (todayMs - t) < 7 * 86400000;
    });

    const recs = ((state.dailyRecords || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))));
    if (recs.length < 7) return null;
    let emitted = null;

    // 모듈 1: sleep-rnd-corr (수면 ↔ R&D 순공 상관·구간 비교, 최근 28일)
    if (!emitted && cooldownOk("sleep-rnd-corr")) {
      const win = recs.slice(-28).filter((r) => Number(r.actuals?.infra?.totalSleepMinutes || 0) > 0 && r.actuals?.rnd?.studyMinutes != null);
      if (win.length >= 7) {
        const xs = win.map((r) => Number(r.actuals.infra.totalSleepMinutes));
        const ys = win.map((r) => Number(r.actuals.rnd.studyMinutes));
        const r = pearsonR(xs, ys);
        const opt = win.filter((d) => Number(d.actuals.infra.totalSleepMinutes) >= 420 && Number(d.actuals.infra.totalSleepMinutes) <= 540);
        const off = win.filter((d) => Number(d.actuals.infra.totalSleepMinutes) < 420 || Number(d.actuals.infra.totalSleepMinutes) > 540);
        const optSt = calcDescStats(opt.map((d) => d.actuals.rnd.studyMinutes));
        const offSt = calcDescStats(off.map((d) => d.actuals.rnd.studyMinutes));
        const optAvg = optSt ? optSt.mean : 0;
        const offAvg = offSt ? offSt.mean : 0;
        const gap = Math.round(optAvg - offAvg);
        if ((r !== null && Math.abs(r) >= 0.35) || (opt.length && off.length && Math.abs(gap) >= 45)) {
          const isBull = gap >= 0;
          const period = `${win[0].date}~${win[win.length - 1].date}`;
          const { topCase, lowCase } = pickExtremeCases(win, (d) => d.actuals.rnd.studyMinutes);
          const sections = [
            {
              title: "① 핵심 발견",
              text: `최근 ${win.length}일 기준 수면시간과 R&D 순공시간의 상관계수는 ${r !== null ? r.toFixed(2) : "N/A"}로 관측되었으며, 7~9시간 적정 수면 구간이 이탈 구간 대비 일평균 ${gap >= 0 ? "+" : ""}${gap}분의 순공 격차를 기록했습니다.`
            },
            {
              title: "② 분석 표본 및 기준",
              text: `분석 기간은 ${period}, 유효 표본은 수면·순공이 동시 기록된 ${win.length}일(n=${win.length})입니다. 적정 수면군(420~540분, n1=${opt.length}일)과 이탈군(<420분 또는 >540분, n2=${off.length}일)으로 분할해 비교했습니다.`
            },
            {
              title: "③ 세부 수치 근거 및 메커니즘",
              text: `적정 수면군은 ${fmtStatsNum(optSt, 0, "분")}인 반면, 이탈군은 ${fmtStatsNum(offSt, 0, "분")}으로 집계되었습니다. 고점 사례는 ${topCase ? `${topCase.date}(순공 ${Math.round(topCase.val)}분 · 수면 ${(Number(topCase.row.actuals.infra.totalSleepMinutes) / 60).toFixed(1)}h)` : "-"}, 저점 사례는 ${lowCase ? `${lowCase.date}(순공 ${Math.round(lowCase.val)}분 · 수면 ${(Number(lowCase.row.actuals.infra.totalSleepMinutes) / 60).toFixed(1)}h)` : "-"}입니다. 수면 부족·과수면이 동시에 인지 피로 및 기상 지연으로 이어져 오전 공부 블럭 산출 변동성을 키운 것으로 해석됩니다.`
            },
            {
              title: "④ 실행 시사점",
              text: `당면 레버는 취침 시각 고정으로 총 수면시간을 7.0~8.5시간 밴드에 안착시키는 것입니다. 이탈일 발생 다음날은 무리한 고강도 단원보다 복습 위주로 배치해 순공 하방 편차를 축소하는 전략이 유효합니다.`
            }
          ];
          emitted = {
            eventKey: `stats-${todayStr}-sleep-rnd-corr`,
            date: todayStr,
            category: "stats",
            outlet: "HSPC 퀀트랩",
            impact: isBull ? "bull" : "bear",
            catalystWeight: isBull ? 2.0 : -2.0,
            headline: `[통계 분석] 최근 ${win.length}일 수면-순공 상관계수 ${r !== null ? r.toFixed(2) : "N/A"} · 적정수면 격차 ${gap >= 0 ? "+" : ""}${gap}분`,
            summary: `7~9시간 적정 수면일(${opt.length}일 평균 ${Math.round(optAvg)}분)과 이탈일(${off.length}일 평균 ${Math.round(offAvg)}분)의 R&D 순공 격차를 포착했습니다.`,
            statStrip: [
              { label: "표본", value: `n=${win.length}` },
              { label: "상관 r", value: r !== null ? r.toFixed(2) : "N/A" },
              { label: "격차 Δ", value: `${gap >= 0 ? "+" : ""}${gap}분` },
              { label: "기간", value: `${win.length}일` }
            ],
            reportSections: sections,
            body: formatReportBodyFallback(sections),
            strengths: isBull ? ["최적 수면 밴드 안착 시 집중력 탄력 상승 확인"] : [],
            weaknesses: !isBull ? ["수면 불균형 구간에서 학습 효율 저하 징후"] : []
          };
        }
      }
    }

    // 모듈 2: protein-vol-elast (단백질 ≥120g vs <120g 운동 볼륨 탄력)
    if (!emitted && cooldownOk("protein-vol-elast")) {
      const win = recs.slice(-14).filter((r) => r.actuals?.healthcare?.workedOut && Number(r.actuals?.healthcare?.proteinG || 0) > 0);
      if (win.length >= 7) {
        const hi = win.filter((r) => Number(r.actuals.healthcare.proteinG) >= 120);
        const lo = win.filter((r) => Number(r.actuals.healthcare.proteinG) < 120);
        const hiSt = calcDescStats(hi.map((r) => r.actuals.healthcare.volumeKg || 0));
        const loSt = calcDescStats(lo.map((r) => r.actuals.healthcare.volumeKg || 0));
        const hiAvg = hiSt ? hiSt.mean : 0;
        const loAvg = loSt ? loSt.mean : 0;
        const gapKg = Math.round(hiAvg - loAvg);
        const pvR = pearsonR(win.map((r) => Number(r.actuals.healthcare.proteinG)), win.map((r) => Number(r.actuals.healthcare.volumeKg || 0)));
        const bull = hiAvg >= loAvg && hi.length >= lo.length;
        const period = `${win[0].date}~${win[win.length - 1].date}`;
        const { topCase, lowCase } = pickExtremeCases(win, (d) => d.actuals.healthcare.volumeKg || 0);
        const sections = [
          {
            title: "① 핵심 발견",
            text: `단백질 120g 이상 준수일의 평균 훈련 볼륨은 ${Math.round(hiAvg).toLocaleString()}kg으로 미달일 대비 ${gapKg >= 0 ? "+" : ""}${gapKg.toLocaleString()}kg 차이를 보였으며, 단백질-볼륨 상관계수는 ${pvR !== null ? pvR.toFixed(2) : "N/A"}로 산출되었습니다.`
          },
          {
            title: "② 분석 표본 및 기준",
            text: `최근 14일 창(${period}) 중 운동과 단백질이 동시 기록된 유효 표본 ${win.length}일(n=${win.length})을 대상으로 고단백군(≥120g, n1=${hi.length}일)과 저단백군(<120g, n2=${lo.length}일)으로 분할했습니다.`
          },
          {
            title: "③ 세부 수치 근거 및 메커니즘",
            text: `고단백군은 ${fmtStatsNum(hiSt, 0, "kg")}, 저단백군은 ${fmtStatsNum(loSt, 0, "kg")}으로 집계되었습니다. 최고 볼륨일은 ${topCase ? `${topCase.date}(${Math.round(topCase.val).toLocaleString()}kg · 단백질 ${Math.round(topCase.row.actuals.healthcare.proteinG)}g)` : "-"}, 최저 볼륨일은 ${lowCase ? `${lowCase.date}(${Math.round(lowCase.val).toLocaleString()}kg · 단백질 ${Math.round(lowCase.row.actuals.healthcare.proteinG)}g)` : "-"}입니다. 충분한 아미노산 가용성이 근손상 회복 속도와 반복 수행 능력을 방어하는 하방 경직성 요인으로 작용합니다.`
          },
          {
            title: "④ 실행 시사점",
            text: `운동일과 전일 모두 단백질 120g 하한선(기상 프로틴 스무디·식사 합산)을 먼저 확보하세요. 120g 미달이 누적되면 고중량 TOP 세트 시도 전 백오프 볼륨을 10~15% 보수적으로 조절해 부상 리스크를 낮추는 것이 합리적입니다.`
          }
        ];
        emitted = {
          eventKey: `stats-${todayStr}-protein-vol-elast`,
          date: todayStr,
          category: "stats",
          outlet: "HSPC 퀀트랩",
          impact: bull ? "bull" : "neutral",
          catalystWeight: bull ? 1.8 : 0,
          headline: `[통계 분석] 단백질 120g+ 준수일 평균 운동 볼륨 ${Math.round(hiAvg).toLocaleString()}kg`,
          summary: `최근 14일 기준 고단백 구간(${hi.length}일)과 미달 구간(${lo.length}일 평균 ${Math.round(loAvg).toLocaleString()}kg)의 수행 볼륨 차이를 분석했습니다.`,
          statStrip: [
            { label: "표본", value: `n=${win.length}` },
            { label: "상관 r", value: pvR !== null ? pvR.toFixed(2) : "N/A" },
            { label: "격차 Δ", value: `${gapKg >= 0 ? "+" : ""}${gapKg.toLocaleString()}kg` },
            { label: "고단백", value: `${hi.length}/${win.length}일` }
          ],
          reportSections: sections,
          body: formatReportBodyFallback(sections),
          strengths: bull ? ["충분한 단백질 공급으로 훈련 볼륨 하방 경직성 확보"] : [],
          weaknesses: lo.length > 0 ? [`단백질 120g 미달 ${lo.length}일 발생 — 근회복 점검`] : []
        };
      }
    }

    // 모듈 3: implicit-val-narrative (정성 시장 평가 내러티브 — 목표 PER/적정 주가 숫자 비노출!)
    if (!emitted && cooldownOk("implicit-val-narrative") && window.HSPC.Engine && typeof window.HSPC.Engine.evaluateImplicitConsensus === "function") {
      const histAll = (state.weeklyEarningsHistory || []).slice().sort((a, b) => String(a.closedAt || "").localeCompare(String(b.closedAt || "")));
      const histLen = histAll.length;
      if (histLen >= 3) {
        const ic = window.HSPC.Engine.evaluateImplicitConsensus(state);
        const bull = !ic.hardBrake && ic.qualityScore > 0.15;
        const bear = ic.hardBrake || ic.qualityScore < -0.2;
        const opmRows = histAll.map((w) => {
          const rev = Number(w?.incomeStatement?.revenue || 0);
          const op = Number(w?.incomeStatement?.operatingProfit || 0);
          return { date: String(w.weekCode || w.closedAt || "").slice(0, 10), opm: rev > 0 ? (op / rev) * 100 : 0, net: Number(w?.incomeStatement?.netIncome || 0) };
        });
        const opmSt = calcDescStats(opmRows.map((x) => x.opm));
        const posWeeks = opmRows.filter((x) => x.net > 0).length;
        const hiW = opmRows.filter((x) => x.opm >= 15);
        const loW = opmRows.filter((x) => x.opm < 15);
        const { topCase, lowCase } = pickExtremeCases(opmRows, (x) => x.opm);
        const qLabel = ic.hardBrake ? "하드브레이크 주의" : (bull ? "개선 우세" : (bear ? "둔화 경보" : "중립 균형"));
        const sections = [
          {
            title: "① 핵심 발견",
            text: `누적 ${histLen}주 확정 실적 기준 영업이익률과 이익 일관성은 '${qLabel}' 국면으로 판정되었습니다. 품질 점수(${Number(ic.qualityScore || 0).toFixed(2)})와 흑자 유지 비율(${posWeeks}/${histLen}주)을 종합할 때 ${bull ? "점진적 재평가 여건이 우호적" : bear ? "수익성 방어와 변동성 관리가 최우선" : "차기 가이던스 달성 여부가 방향성을 결정할 구간"}입니다.`
          },
          {
            title: "② 분석 표본 및 기준",
            text: `확정 완료된 주간 실적 ${histLen}주(n=${histLen})를 대상으로 영업이익률 15% 이상 고마진 주간(n1=${hiW.length}주)과 15% 미만 저마진·하드브레이크 구간(n2=${loW.length}주)을 비교했습니다. 적정 가치 배수 수치는 배제하고 실적 품질 통계만 사용했습니다.`
          },
          {
            title: "③ 세부 수치 근거 및 메커니즘",
            text: `영업이익률 분포는 ${fmtStatsNum(opmSt, 1, "%")}이며, 최고 마진 주간은 ${topCase ? `${topCase.date}(${topCase.val.toFixed(1)}%)` : "-"}, 최저 마진 주간은 ${lowCase ? `${lowCase.date}(${lowCase.val.toFixed(1)}%)` : "-"}입니다. 연속 흑자 체력이 유지될수록 단기 노이즈보다 핵심 매출원의 이익 안정성이 시장 신뢰를 강화하는 방향으로 작동합니다.`
          },
          {
            title: "④ 실행 시사점",
            text: `차주 실적에서는 매출 외형 확대보다 영업이익률 하방 지지(${ic.hardBrake ? "적자 전환 및 마진 급락 구간 탈출" : "15% 이상 안정권 유지"})에 초점을 맞추세요. 주간 순공·운동 루틴과 변동지출 상한선 동시 준수가 이익 일관성을 높이는 직접 레버입니다.`
          }
        ];
        emitted = {
          eventKey: `stats-${todayStr}-implicit-val-narrative`,
          date: todayStr,
          category: "stats",
          outlet: "여의도 리서치",
          impact: bull ? "bull" : bear ? "bear" : "neutral",
          catalystWeight: bull ? 2.5 : bear ? -2.2 : 0,
          headline: bull
            ? "[통계 분석] 이익 체력·일관성 개선 뚜렷… 중장기 재평가 환경 조성"
            : bear
              ? "[통계 분석] 최근 마진 둔화 경보… 수익성 방어가 최우선 과제"
              : "[통계 분석] 실적 일관성 중립 구간… 차기 가이던스 실행력 주목",
          summary: bull
            ? "최근 누적 영업이익률과 흑자 일관성이 시장 기대를 상회하며 점진적 재평가 여건이 형성되고 있습니다."
            : bear
              ? "최근 수익성 둔화로 단기 상승 탄력이 제한되는 방어 구간입니다. 핵심 사업부 실행력 회복이 필요합니다."
              : "이익의 질과 변동성이 균형을 이루고 있어 추가 어닝 서프라이즈 여부가 방향성을 결정할 전망입니다.",
          statStrip: [
            { label: "표본", value: `n=${histLen}주` },
            { label: "흑자 주간", value: `${posWeeks}/${histLen}주` },
            { label: "평균 OPM", value: opmSt ? `${opmSt.mean.toFixed(1)}%` : "-" },
            { label: "품질 지수", value: Number(ic.qualityScore || 0).toFixed(2) }
          ],
          reportSections: sections,
          body: formatReportBodyFallback(sections),
          strengths: bull ? ["연속 흑자 체력 및 수익성 안정세 유지"] : [],
          weaknesses: bear ? ["영업이익률 회복 및 변동지출 관리 강화 필요"] : []
        };
      }
    }

    // 모듈 4: dow-efficiency (요일별 순공 효율 Top/Bottom)
    if (!emitted && cooldownOk("dow-efficiency")) {
      const win = recs.slice(-28).filter((r) => r.actuals?.rnd?.studyMinutes != null);
      if (win.length >= 14) {
        const byDow = {};
        const dows = ["일", "월", "화", "수", "목", "금", "토"];
        win.forEach((r) => {
          const d = new Date(`${r.date}T09:00:00`).getDay();
          const k = dows[d];
          byDow[k] = byDow[k] || [];
          byDow[k].push(Number(r.actuals.rnd.studyMinutes || 0));
        });
        const ranked = Object.entries(byDow)
          .filter(([, arr]) => arr.length >= 2)
          .map(([k, arr]) => ({ k, st: calcDescStats(arr), avg: arr.reduce((a, b) => a + b, 0) / arr.length }))
          .sort((a, b) => b.avg - a.avg);
        if (ranked.length >= 2) {
          const top = ranked[0];
          const bot = ranked[ranked.length - 1];
          const allSt = calcDescStats(win.map((r) => r.actuals.rnd.studyMinutes || 0));
          const gapMin = Math.round(top.avg - bot.avg);
          const period = `${win[0].date}~${win[win.length - 1].date}`;
          const { topCase, lowCase } = pickExtremeCases(win, (d) => d.actuals.rnd.studyMinutes || 0);
          const sections = [
            {
              title: "① 핵심 발견",
              text: `최근 ${win.length}일 요일별 분석 결과 순공 최고 효율 요일은 ${top.k}요일(평균 ${Math.round(top.avg)}분), 최저 요일은 ${bot.k}요일(평균 ${Math.round(bot.avg)}분)로 요일 간 ${gapMin}분의 격차가 확인되었습니다.`
            },
            {
              title: "② 분석 표본 및 기준",
              text: `분석 기간은 ${period}(n=${win.length}일)이며, 최소 2회 이상 관측된 요일만 순위화해 최우수군(${top.k}요일, n1=${top.st.n}일)과 최저군(${bot.k}요일, n2=${bot.st.n}일)을 전체 평균(${allSt ? Math.round(allSt.mean) : 0}분)과 대조했습니다.`
            },
            {
              title: "③ 세부 수치 근거 및 메커니즘",
              text: `${top.k}요일 분포는 ${fmtStatsNum(top.st, 0, "분")}, ${bot.k}요일 분포는 ${fmtStatsNum(bot.st, 0, "분")}입니다. 전체 기간 고점 학습일은 ${topCase ? `${topCase.date}(${Math.round(topCase.val)}분)` : "-"}, 저점 학습일은 ${lowCase ? `${lowCase.date}(${Math.round(lowCase.val)}분)` : "-"}로 관측되었습니다. 일정 밀집도와 전일 피로 누적 여부가 특정 요일 산출 편차의 핵심 메커니즘으로 작용합니다.`
            },
            {
              title: "④ 실행 시사점",
              text: `${top.k}요일의 고집중 타임블럭 배치를 표준 템플릿으로 고정하고, ${bot.k}요일에는 120분 대형 과업 대신 25~60분 단위 단기 복습·기출 풀이를 배치해 주간 평균 저점을 끌어올리는 조정이 유효합니다.`
            }
          ];
          emitted = {
            eventKey: `stats-${todayStr}-dow-efficiency`,
            date: todayStr,
            category: "stats",
            outlet: "HSPC 퀀트랩",
            impact: "neutral",
            catalystWeight: 0,
            headline: `[통계 분석] 최근 ${win.length}일 순공 최고 효율 요일은 ${top.k}요일 (평균 ${Math.round(top.avg)}분)`,
            summary: `최고 요일(${top.k}: ${Math.round(top.avg)}분)과 최저 요일(${bot.k}: ${Math.round(bot.avg)}분)의 격차가 ${gapMin}분으로 집계되었습니다.`,
            statStrip: [
              { label: "표본", value: `n=${win.length}` },
              { label: "최고 요일", value: `${top.k} ${Math.round(top.avg)}분` },
              { label: "최저 요일", value: `${bot.k} ${Math.round(bot.avg)}분` },
              { label: "격차 Δ", value: `${gapMin}분` }
            ],
            reportSections: sections,
            body: formatReportBodyFallback(sections),
            strengths: [`${top.k}요일 고집중 루틴 패턴 재현 권장`],
            weaknesses: [`${bot.k}요일 일정 밀집·피로도 점검 필요`]
          };
        }
      }
    }

    // 모듈 5: expense-cashflow-trend (최근 4주 변동지출 이동평균 및 Net-Zero 방어)
    if (!emitted && cooldownOk("expense-cashflow-trend")) {
      const win = recs.slice(-28);
      if (win.length >= 14) {
        const expVals = win.map((r) => Math.max(0, Number(r.actuals?.finance?.expense || 0)));
        const expSt = calcDescStats(expVals);
        const expSum = expVals.reduce((a, b) => a + b, 0);
        const incSum = win.reduce((s, r) => s + Math.max(0, Number(r.actuals?.finance?.income || 0)), 0);
        const weeklyExp = Math.round((expSum / win.length) * 7);
        const netCf = Math.round(incSum - expSum);
        const limitGap = weeklyExp - 100000;
        const bull = incSum >= expSum && weeklyExp <= 100000;
        const period = `${win[0].date}~${win[win.length - 1].date}`;
        const { topCase, lowCase } = pickExtremeCases(win, (r) => Math.max(0, Number(r.actuals?.finance?.expense || 0)));
        const sections = [
          {
            title: "① 핵심 발견",
            text: `최근 ${win.length}일 기준 주간 환산 변동지출은 ${weeklyExp.toLocaleString()}원으로 주간 한도(100,000원) 대비 ${limitGap >= 0 ? "+" : ""}${limitGap.toLocaleString()}원이며, 누적 순현금흐름은 ${netCf >= 0 ? "+" : ""}${netCf.toLocaleString()}원(${incSum >= expSum ? "Net-Zero 방어" : "주의"})입니다.`
          },
          {
            title: "② 분석 표본 및 기준",
            text: `분석 기간은 ${period}(n=${win.length}일)입니다. 자동적립(월 72만원) 항목을 제외한 일별 순수 변동지출과 수입 합계를 기준으로 주간 환산치(일평균×7)와 한도(100,000원/주) 괴리를 산출했습니다.`
          },
          {
            title: "③ 세부 수치 근거 및 메커니즘",
            text: `일별 변동지출 분포는 ${fmtStatsNum(expSt, 0, "원")}이며, 누적 수입 ${Math.round(incSum).toLocaleString()}원 대 지출 ${Math.round(expSum).toLocaleString()}원으로 집계되었습니다. 최고 지출일은 ${topCase ? `${topCase.date}(${Math.round(topCase.val).toLocaleString()}원)` : "-"}, 최저 지출일은 ${lowCase ? `${lowCase.date}(${Math.round(lowCase.val).toLocaleString()}원)` : "-"}입니다. 소수 피크 소비일이 평균과 표준편차를 끌어올려 주간 한도 초과를 유발하는 구조가 확인됩니다.`
          },
          {
            title: "④ 실행 시사점",
            text: `주간 100,000원 한도 방어를 위해 일 변동지출 상한 기준을 약 14,000원 내외로 설정하고, ${weeklyExp > 100000 ? "고지출 다음날은 무지출 데이로 평균을 즉시 상쇄" : "현재 지출 규율을 유지하며 유휴 현금 12% 가드레일을 병행 점검"}하세요.`
          }
        ];
        emitted = {
          eventKey: `stats-${todayStr}-expense-cashflow-trend`,
          date: todayStr,
          category: "stats",
          outlet: "HSPC 퀀트랩",
          impact: bull ? "bull" : (weeklyExp > 130000 ? "bear" : "neutral"),
          catalystWeight: bull ? 1.6 : (weeklyExp > 130000 ? -1.8 : 0),
          headline: `[통계 분석] 4주 평균 주간 변동지출 ${weeklyExp.toLocaleString()}원 · Net-Zero ${incSum >= expSum ? "방어" : "주의"}`,
          summary: `자동적립(72만) 제외 변동지출 이동평균 기준 최근 ${win.length}일 순현금흐름은 ${netCf >= 0 ? "+" : ""}${netCf.toLocaleString()}원입니다.`,
          statStrip: [
            { label: "표본", value: `n=${win.length}` },
            { label: "주간 지출", value: `${weeklyExp.toLocaleString()}원` },
            { label: "한도 Δ", value: `${limitGap >= 0 ? "+" : ""}${limitGap.toLocaleString()}원` },
            { label: "순현금", value: `${netCf >= 0 ? "+" : ""}${netCf.toLocaleString()}원` }
          ],
          reportSections: sections,
          body: formatReportBodyFallback(sections),
          strengths: bull ? ["주간 지출 한도(10만원) 내 안정적 현금 규율"] : [],
          weaknesses: weeklyExp > 100000 ? ["변동지출 상한선 초과 구간 — 소비 다이어트 점검"] : []
        };
      }
    }

    if (!emitted) return null;
    const cw = emitted.catalystWeight;
    delete emitted.catalystWeight;
    const pushed = pushArticle(state, emitted);
    if (pushed && cw !== 0 && window.HSPC.IntradayEngine && typeof window.HSPC.IntradayEngine.pushCatalyst === "function") {
      window.HSPC.IntradayEngine.pushCatalyst(state, "NEWS_STATS", cw, pushed.headline.slice(0, 18));
    }
    return pushed;
  }

  function checkAndPublishAutoEvents(state) {
    ensureNews(state);
    const todayStr = window.HSPC.getTodayLocalStr();
    const dow = new Date(`${todayStr}T09:00:00`).getDay();
    const recs = state.dailyRecords || [];

    // 1) 금요일 D-1 주간 컨센서스 프리뷰 (주 1회)
    if (dow === 5 && window.HSPC.Templates && window.HSPC.WeekUtils) {
      const meta = window.HSPC.WeekUtils.getWeekMetaForDate(todayStr);
      const key = `cons-w-${meta.weekCode}`;
      if (!state.news.some((n) => n && n.eventKey === key)) {
        const lastClose = recs.length ? recs[recs.length - 1].market.close : 17500;
        const hist = Array.isArray(state.weeklyEarningsHistory) ? state.weeklyEarningsHistory : [];
        const lastHist = hist.length ? hist[hist.length - 1] : null;
        const shares = Math.max(1, Number(state.company?.sharesOutstanding || 813778));
        const lastNet = lastHist && lastHist.incomeStatement ? Number(lastHist.incomeStatement.netIncome || 0) : 0;
        const dynEps = lastNet ? Math.round(((lastNet / 7) * 365) / shares) : 8500;
        const dynPer = dynEps > 0 ? Number((lastClose / dynEps).toFixed(2)) : 2.0;
        const equity = Math.max(1, Number(state.company?.equityBookValue || 14572827094));
        const dynRoe = lastNet ? Number(((((lastNet / 7) * 365) / equity) * 100).toFixed(1)) : 35;
        const baseFin = {
          incomeStatement: { revenue: 0, operatingProfit: 0, netIncome: 0 },
          metrics: { eps: dynEps, per: dynPer, roe: dynRoe }
        };
        const cons = window.HSPC.Templates.computeConsensusData(lastClose, baseFin, state.weeklyGuidance, "주간", null, hist, state.company);
        pushArticle(state, {
          eventKey: key,
          date: todayStr,
          category: "consensus",
          outlet: "여의도 리서치",
          impact: "neutral",
          headline: `[D-1 프리뷰] ${meta.weekCode} 예상 매출 ${fmtEok(cons.estRev)} · 순이익 ${fmtEok(cons.estNet)}`,
          summary: `목표주가 ${cons.targetPrice.toLocaleString()}원 유지. ${cons.basisLabel}으로 독립 산출된 추정치입니다.`,
          strengths: ["가이던스 기반 명확한 실적 허들 제시"],
          weaknesses: ["토요일 확정 실적발표 시 컨센서스 괴리 변동성 유의"]
        });
      }
    }

    // 1-A) 월간·분기·연간 D-1 컨센서스 프리뷰 (월말·분기말·연말 하루 전 자동 발행 + 2026-12-30 소급 1회 반영)
    const publishMacroConsensusPreviews = (previewDate) => {
      if (!previewDate || !window.HSPC.Templates || !window.HSPC.WeekUtils) return;
      const baseD = new Date(`${previewDate}T09:00:00`);
      if (Number.isNaN(baseD.getTime())) return;
      const targetD = new Date(baseD.getTime());
      targetD.setDate(targetD.getDate() + 1);
      const nextAfterTarget = new Date(targetD.getTime());
      nextAfterTarget.setDate(nextAfterTarget.getDate() + 1);
      if (nextAfterTarget.getDate() !== 1) return;

      const yr = targetD.getFullYear();
      const mNum = targetD.getMonth() + 1;
      const mm = String(mNum).padStart(2, "0");
      const mKey = `${yr}-${mm}`;
      const qNum = Math.ceil(mNum / 3);
      const qTag = `${qNum}Q`;
      const isQuarterEnd = (mNum % 3 === 0);
      const isYearEnd = (mNum === 12);

      const recsAsOf = recs.filter((r) => r && r.market && String(r.date || "") <= previewDate);
      const closeAsOf = recsAsOf.length ? Number(recsAsOf[recsAsOf.length - 1].market.close || 17500) : 17500;
      const histAll = Array.isArray(state.weeklyEarningsHistory) ? state.weeklyEarningsHistory : [];
      const histAsOf = histAll.filter((w) => w && w.incomeStatement && String(w.closedAt || "") <= previewDate);
      const lastHist = histAsOf.length ? histAsOf[histAsOf.length - 1] : null;
      const shares = Math.max(1, Number(state.company?.sharesOutstanding || 813778));
      const lastNet = lastHist && lastHist.incomeStatement ? Number(lastHist.incomeStatement.netIncome || 0) : 0;
      const dynEps = lastNet ? Math.round(((lastNet / 7) * 365) / shares) : 8500;
      const dynPer = dynEps > 0 ? Number((closeAsOf / dynEps).toFixed(2)) : 2.0;
      const equity = Math.max(1, Number(state.company?.equityBookValue || 14572827094));
      const dynRoe = lastNet ? Number(((((lastNet / 7) * 365) / equity) * 100).toFixed(1)) : 35;

      const emitMacroPreview = (periodType, key, periodKey, label, closedWeeks, riskNote) => {
        const existingIdx = state.news.findIndex((n) => n && n.eventKey === key);
        if (existingIdx >= 0 && state.news[existingIdx].schemaVer === "v10.3.2") return;
        const baseFin = {
          periodKey,
          weekCount: Math.max(1, closedWeeks),
          closedWeekCount: Math.max(1, closedWeeks),
          incomeStatement: { revenue: 0, operatingProfit: 0, netIncome: 0 },
          metrics: { eps: dynEps, per: dynPer, roe: dynRoe }
        };
        const cons = window.HSPC.Templates.computeConsensusData(
          closeAsOf,
          baseFin,
          state.weeklyGuidance,
          periodType,
          null,
          histAsOf,
          state.company,
          state.consensusHistory
        );
        const article = {
          eventKey: key,
          schemaVer: "v10.3.2",
          date: previewDate,
          category: "consensus",
          outlet: "여의도 리서치",
          impact: "neutral",
          headline: `[D-1 ${periodType} 프리뷰] ${label} 예상 매출 ${fmtEok(cons.estRev)} · 순이익 ${fmtEok(cons.estNet)}`,
          summary: `목표주가 ${cons.targetPrice.toLocaleString()}원 유지 (${previewDate} 종가 ${closeAsOf.toLocaleString()}원 기준 · 영업이익 ${fmtEok(cons.estOp)}). ${cons.basisLabel}으로 독립 산출된 추정치입니다.`,
          strengths: [`${label} 가이던스·직전 확정 추세 기반 독립 컨센서스 제시`],
          weaknesses: [riskNote]
        };
        if (existingIdx >= 0) {
          state.news[existingIdx] = Object.assign({}, state.news[existingIdx], article);
        } else {
          pushArticle(state, article);
        }
      };

      const mClosedCnt = histAsOf.filter((w) => String(w.closedAt || "").startsWith(mKey)).length;
      emitMacroPreview("월간", `cons-m-${mKey}`, mKey, `${yr}년 ${mNum}월`, mClosedCnt || 4, "월말 확정 실적발표 시 컨센서스 괴리 변동성 유의");

      if (isQuarterEnd) {
        const qClosedCnt = histAsOf.filter((w) => {
          const wm = window.HSPC.WeekUtils.getWeekMetaForDate(w.closedAt);
          return wm.year === yr && wm.quarterKey === qTag;
        }).length;
        emitMacroPreview("분기", `cons-q-${yr}-${qTag}`, `${yr}-${qTag}`, `${yr}년 ${qTag}`, qClosedCnt || 13, "분기 결산 확정치 공시 시 밸류에이션 리레이팅 변동성 유의");
      }

      if (isYearEnd) {
        const yClosedCnt = histAsOf.filter((w) => String(w.closedAt || "").startsWith(String(yr))).length;
        emitMacroPreview("연간", `cons-y-${yr}`, String(yr), `FY${yr}`, yClosedCnt || 52, "연간 결산 확정치 및 차기 연도 가이던스에 따른 멀티플 재평가 유의");
      }
    };

    publishMacroConsensusPreviews(todayStr);
    if (todayStr >= "2026-12-30") {
      publishMacroConsensusPreviews("2026-12-30");
    }

    // 1-B) 일요일 D-1 인바디 컨센서스 프리뷰 (월요일 인바디 공시 전 주 1회)
    if (dow === 0 && window.HSPC.WeekUtils && typeof window.HSPC.computeInbodyForecast === "function") {
      const meta = window.HSPC.WeekUtils.getWeekMetaForDate(todayStr);
      const ibKey = `cons-ib-${meta.weekCode}`;
      if (!state.news.some((n) => n && n.eventKey === ibKey)) {
        const monD = new Date(`${todayStr}T09:00:00`);
        monD.setDate(monD.getDate() + 1);
        const monStr = `${monD.getFullYear()}-${String(monD.getMonth() + 1).padStart(2, "0")}-${String(monD.getDate()).padStart(2, "0")}`;
        const fc = window.HSPC.computeInbodyForecast(state, monStr);
        if (fc && fc.forecast && fc.prevIb) {
          pushArticle(state, {
            eventKey: ibKey,
            date: todayStr,
            category: "consensus",
            outlet: "여의도 리서치",
            impact: "neutral",
            headline: `[D-1 인바디 프리뷰] 골격근 ${fc.forecast.muscleKg.toFixed(2)}kg · 체지방률 ${fc.forecast.fatPct.toFixed(2)}%`,
            summary: `${fc.basisLabel} (예상 체지방량 ${fc.forecast.fatKg.toFixed(2)}kg · 체중 Δ${fc.deltaW >= 0 ? "+" : ""}${fc.deltaW}kg · 운동 ${fc.workouts}회)`,
            strengths: ["직전 인바디 실측치 및 최근 체중·운동 추세 동적 반영"],
            weaknesses: ["월요일 공복 실측치와의 수분·글리코겐 편차 유의"]
          });
        }
      }
    }

    // 2) 중대 기술적 변곡점 (쿨다운 적용 — 동일 일자·이벤트 1회)
    if (recs.length >= 22 && window.HSPC.Engine && window.HSPC.Engine.evaluateTechnicalSignal) {
      const last = recs[recs.length - 1];
      const sig = window.HSPC.Engine.evaluateTechnicalSignal(recs.map((r) => r.market).filter(Boolean));
      const keyTag = (sig.tags || []).find((t) => ["골든크로스", "데드크로스", "BB 상단 돌파", "BB 하단 이탈"].includes(t));
      if (keyTag) {
        const isBull = keyTag.includes("골든") || keyTag.includes("상단");
        pushArticle(state, {
          eventKey: `tech-${last.date}-${keyTag}`,
          date: last.date,
          category: "market",
          outlet: "매일경제",
          impact: isBull ? "bull" : "bear",
          headline: `HSPC 기술적 변곡점 포착: '${keyTag}' 신호 발생`,
          summary: `${last.date} 종가 ${last.market.close.toLocaleString()}원 기준 ${keyTag} 패턴이 확인되며 추세추종 수급 유입 가능성이 높아졌습니다.`,
          strengths: isBull ? ["추세추종 매수세 유입 우호적 환경"] : [],
          weaknesses: !isBull ? ["하방 변동성 확대 구간 — 실적 반등 촉매 필요"] : []
        });
      }
    }

    // 3) v10.0 다변량 통계 AI 기사 5종 자동 발행
    generateMultivariateStatsArticle(state);
  }

  function getUnreadCount(state) {
    const baseUnread = ensureNews(state).filter((n) => n && !n.read).length;
    const colUnread = Array.isArray(state.agentColumns) ? state.agentColumns.filter((c) => c && !c.read).length : 0;
    return baseUnread + colUnread;
  }

  function renderNewsView(state, activeFilter, callbacks) {
    const root = document.getElementById("news-list-mount");
    const filterBar = document.getElementById("news-filter-tabs");
    const unreadEl = document.getElementById("news-unread-label");
    if (!root || !filterBar) return;

    const cols = Array.isArray(state.agentColumns) ? state.agentColumns.map((c) => Object.assign({
      category: "column",
      outlet: c.author || "에이전트",
      summary: c.summary || c.body || "",
      statStrip: Array.isArray(c.statStrip) ? c.statStrip : [],
      reportSections: Array.isArray(c.reportSections) ? c.reportSections : [],
      strengths: Array.isArray(c.highlights) ? c.highlights : (Array.isArray(c.strengths) ? c.strengths : []),
      weaknesses: Array.isArray(c.risks) ? c.risks : (Array.isArray(c.weaknesses) ? c.weaknesses : [])
    }, c, {
      read: Boolean(c && c.read)
    })) : [];
    const list = ensureNews(state).concat(cols).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const unreadCnt = list.filter((n) => !n.read).length;
    if (unreadEl) unreadEl.textContent = unreadCnt > 0 ? `미열람 ${unreadCnt}건` : "모두 읽음";

    filterBar.innerHTML = Object.keys(CAT_LABELS).map((k) => {
      const cnt = k === "all" ? list.length : list.filter((n) => n.category === k).length;
      return `<button type="button" class="tf-btn ${activeFilter === k ? "active" : ""}" data-news-cat="${k}">${CAT_LABELS[k]} (${cnt})</button>`;
    }).join("");
    filterBar.querySelectorAll("[data-news-cat]").forEach((btn) => {
      btn.addEventListener("click", () => callbacks.onFilterChange(btn.dataset.newsCat));
    });

    const filtered = activeFilter === "all" ? list : list.filter((n) => n.category === activeFilter);
    if (!filtered.length) {
      root.innerHTML = `<div class="page-subtitle" style="padding:20px;text-align:center;">해당 카테고리의 뉴스가 없습니다.</div>`;
      return;
    }

    const impactMap = {
      bull: { label: "호재 ▲", cls: "badge-up" },
      bear: { label: "악재 ▼", cls: "badge-down" },
      neutral: { label: "중립", cls: "badge-neutral" }
    };
    root.innerHTML = filtered.map((n) => {
      const imp = impactMap[n.impact] || impactMap.neutral;
      const isOpen = callbacks.expandedId === n.id;
      const stList = Array.isArray(n.strengths) ? n.strengths : [];
      const wkList = Array.isArray(n.weaknesses) ? n.weaknesses : [];
      const stripArr = Array.isArray(n.statStrip) ? n.statStrip : [];
      const secArr = Array.isArray(n.reportSections) ? n.reportSections : [];
      const bodyParagraphs = (!secArr.length && n.body)
        ? String(n.body).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
        : [];
      const expandedStripHtml = isOpen && stripArr.length ? `
        <div class="news-stat-strip">
          ${stripArr.map((sc) => `<div class="news-stat-chip"><span>${escapeHtml(sc.label)}</span><strong class="tabular">${escapeHtml(sc.value)}</strong></div>`).join("")}
        </div>` : "";
      const expandedReportHtml = isOpen && (secArr.length || bodyParagraphs.length) ? `
        <div class="news-report-body">
          ${secArr.length
            ? secArr.map((sec) => `
              <div class="news-report-sec">
                <div class="news-report-sec-title">${escapeHtml(sec.title)}</div>
                <p class="news-report-sec-text">${escapeHtml(sec.text)}</p>
              </div>`).join("")
            : bodyParagraphs.map((p) => `<p class="news-report-sec-text">${escapeHtml(p)}</p>`).join("")}
        </div>` : "";
      return `
        <article class="news-card ${n.read ? "" : "is-unread"} ${isOpen ? "is-open" : ""}" data-news-id="${n.id}">
          <div class="news-card-head">
            <div class="news-meta">
              <span class="badge badge-info">${CAT_LABELS[n.category] || "뉴스"}</span>
              <span class="badge ${imp.cls}">${imp.label}</span>
              <span class="news-outlet">${escapeHtml(n.outlet || "HSPC 리서치")}</span>
            </div>
            <span class="page-subtitle tabular">${n.date || ""}</span>
          </div>
          <h3 class="news-headline">${escapeHtml(n.headline)}</h3>
          <p class="news-summary">${escapeHtml(n.summary || "")}</p>
          ${expandedStripHtml}
          ${expandedReportHtml}
          ${isOpen && (stList.length || wkList.length) ? `
            <div class="news-diag-grid">
              <div class="news-diag-box is-good">
                <div class="news-diag-title">잘하고 있는 점</div>
                <ul>${(stList.length ? stList : ["-"]).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
              </div>
              <div class="news-diag-box is-warn">
                <div class="news-diag-title">개선이 필요한 점</div>
                <ul>${(wkList.length ? wkList : ["-"]).map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul>
              </div>
            </div>` : ""}
        </article>`;
    }).join("");

    root.querySelectorAll("[data-news-id]").forEach((card) => {
      card.addEventListener("click", () => callbacks.onToggleExpand(card.dataset.newsId));
    });
  }

  return {
    createSeedNews,
    ensureNews,
    pushArticle,
    publishFromEarnings,
    publishFromBondAction,
    checkAndPublishAutoEvents,
    generateMultivariateStatsArticle,
    calcDescStats,
    pickExtremeCases,
    getUnreadCount,
    renderNewsView
  };
})();
