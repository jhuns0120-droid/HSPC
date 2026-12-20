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
  }

  function getUnreadCount(state) {
    return ensureNews(state).filter((n) => n && !n.read).length;
  }

  function renderNewsView(state, activeFilter, callbacks) {
    const root = document.getElementById("news-list-mount");
    const filterBar = document.getElementById("news-filter-tabs");
    const unreadEl = document.getElementById("news-unread-label");
    if (!root || !filterBar) return;

    const list = ensureNews(state).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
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
          <p class="news-summary">${escapeHtml(n.summary)}</p>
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
    getUnreadCount,
    renderNewsView
  };
})();
