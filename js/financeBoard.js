/**
 * HSPC Corp. v10.1 — Finance Trading Dashboard Renderer (#fin-trading-board)
 * Pure HTML/CSS/SVG read-only view fed by private Gist finance_dashboard.json cache.
 * Strictly zero external dependencies, zero auto-order/execution controls, zero internal paths.
 */
window.HSPC = window.HSPC || {};

window.HSPC.FinanceBoard = (function () {
  function escapeHtml(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isFin(v) {
    if (v === null || v === undefined || v === "") return false;
    const n = Number(v);
    return Number.isFinite(n);
  }

  function fmtKrw(n) {
    if (!isFin(n)) return "-";
    const v = Math.round(Number(n));
    return `${v < 0 ? "-" : ""}${Math.abs(v).toLocaleString()}원`;
  }

  function fmtManWon(n) {
    if (!isFin(n)) return "-";
    const v = Math.round(Number(n) / 10000);
    return `${v.toLocaleString()}만 원`;
  }

  function fmtPrice(n, cur) {
    if (!isFin(n)) return "-";
    const v = Number(n);
    if (String(cur || "").toUpperCase() === "USD") return `$${v.toFixed(2)}`;
    return `${Math.round(v).toLocaleString()}원`;
  }

  function fmtPct(n, withSign) {
    if (!isFin(n)) return "-";
    const v = Number(n);
    const sign = withSign !== false && v > 0 ? "+" : "";
    return `${sign}${v.toFixed(2)}%`;
  }

  function fmtAsOfKst(iso) {
    if (!iso) return "-";
    const s = String(iso).trim();
    const m = s.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
    if (m) return `${m[1]} ${m[2]} KST`;
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s} KST`;
    const dt = new Date(s);
    if (!Number.isNaN(dt.getTime())) {
      const kst = new Date(dt.getTime() + 9 * 3600 * 1000);
      return `${kst.toISOString().slice(0, 10)} ${kst.toISOString().slice(11, 16)} KST`;
    }
    return escapeHtml(s);
  }

  function computeRangeBar(item) {
    const src = item || {};
    const rawVals = [src.stopMa50, src.warnMa20, src.avgPrice, src.price, src.tp1, src.tp2]
      .filter(isFin)
      .map(Number);

    const safePos = (v, lo, span) => {
      if (!isFin(v) || !(span > 0)) return null;
      const p = ((Number(v) - lo) / span) * 100;
      return Math.max(2, Math.min(98, Number(p.toFixed(1))));
    };

    if (rawVals.length < 2) {
      return {
        lo: 0,
        hi: 0,
        pricePos: 50,
        stopPos: null,
        warnPos: null,
        avgPos: null,
        tp1Pos: null,
        tp2Pos: null,
        isNearStop: Boolean(src.nearTrigger)
      };
    }

    const minV = Math.min.apply(null, rawVals);
    const maxV = Math.max.apply(null, rawVals);
    if (!(maxV > minV)) {
      return {
        lo: minV,
        hi: maxV,
        pricePos: 50,
        stopPos: isFin(src.stopMa50) ? 50 : null,
        warnPos: null,
        avgPos: isFin(src.avgPrice) ? 50 : null,
        tp1Pos: isFin(src.tp1) ? 50 : null,
        tp2Pos: isFin(src.tp2) ? 50 : null,
        isNearStop: Boolean(src.nearTrigger)
      };
    }

    const rawSpan = maxV - minV;
    const lo = Math.max(0, minV - rawSpan * 0.08);
    const hi = maxV + rawSpan * 0.08;
    const span = hi - lo;
    const sameStopWarn = isFin(src.stopMa50) && isFin(src.warnMa20) && Math.abs(Number(src.stopMa50) - Number(src.warnMa20)) < 0.0001;
    const nearStop = Boolean(src.nearTrigger) || (
      isFin(src.price) && isFin(src.stopMa50) && Number(src.stopMa50) > 0 &&
      Math.abs(Number(src.price) - Number(src.stopMa50)) / Number(src.stopMa50) <= 0.02
    );

    return {
      lo,
      hi,
      pricePos: safePos(src.price, lo, span) ?? 50,
      stopPos: safePos(src.stopMa50, lo, span),
      warnPos: sameStopWarn ? null : safePos(src.warnMa20, lo, span),
      avgPos: safePos(src.avgPrice, lo, span),
      tp1Pos: safePos(src.tp1, lo, span),
      tp2Pos: safePos(src.tp2, lo, span),
      isNearStop: nearStop
    };
  }

  function renderMetaBadge(meta) {
    const online = typeof navigator === "undefined" ? true : navigator.onLine !== false;
    const isLive = online && meta && meta.source === "live";
    const cls = isLive ? "fb-badge-live" : "fb-badge-cache";
    const txt = !online ? "오프라인 캐시" : (isLive ? "실시간" : "캐시");
    return `<span class="fb-pill ${cls}" title="${isLive ? "최신 수신" : "로컬 캐시 데이터"}">${txt}</span>`;
  }

  function buildCard1Portfolio(data) {
    const pf = data.portfolio || {};
    const fx = data.fx || {};
    const dca = pf.dca2027H1 || {};
    const accounts = Array.isArray(pf.accounts) ? pf.accounts : [];

    const totalAssets = isFin(pf.totalAssetsKrw) ? Number(pf.totalAssetsKrw) : 0;
    const liquidCash = isFin(pf.liquidCashKrw) ? Number(pf.liquidCashKrw) : 0;
    const idleCash = isFin(pf.idlePensionCashKrw) ? Number(pf.idlePensionCashKrw) : 0;
    const cashRatio = isFin(pf.cashRatioPct) ? Number(pf.cashRatioPct) : 0;
    const liquidPct = totalAssets > 0 ? Math.max(0, Math.min(100, (liquidCash / totalAssets) * 100)) : 0;
    const idlePct = totalAssets > 0 ? Math.max(0, Math.min(100 - liquidPct, (idleCash / totalAssets) * 100)) : 0;

    const statusKey = String(pf.cashStatus || "green").toLowerCase();
    const statusLabel = statusKey === "red" ? "차단" : (statusKey === "amber" || statusKey === "yellow" ? "주의" : "정상");
    const statusCls = statusKey === "red" ? "is-danger" : (statusKey === "amber" || statusKey === "yellow" ? "is-warn" : "is-ok");

    const retVal = isFin(pf.returnPct) ? Number(pf.returnPct) : null;
    const retCls = retVal === null ? "" : (retVal > 0 ? "is-pos" : (retVal < 0 ? "is-neg" : ""));

    const execRounds = isFin(dca.executedRounds) ? Number(dca.executedRounds) : 0;
    const targetRounds = Math.max(1, isFin(dca.targetRounds) ? Number(dca.targetRounds) : 6);
    const execKrw = isFin(dca.executedKrw) ? Number(dca.executedKrw) : 0;
    const targetKrw = isFin(dca.targetKrw) ? Number(dca.targetKrw) : 0;
    const safeCapKrw = isFin(dca.safeCapKrw) ? Number(dca.safeCapKrw) : null;
    const guardPass = dca.cashGuardPass !== false;
    const dcaPct = targetKrw > 0 ? Math.max(0, Math.min(100, (execKrw / targetKrw) * 100)) : 0;
    const safeCapPct = (safeCapKrw !== null && targetKrw > 0) ? Math.max(0, Math.min(100, (safeCapKrw / targetKrw) * 100)) : null;

    const perRoundKrw = targetRounds > 0 ? (targetKrw / targetRounds) : 0;
    const checklistHtml = Array.from({ length: targetRounds }, (_, idx) => {
      const roundNo = idx + 1;
      const done = roundNo <= execRounds;
      const cumKrw = perRoundKrw * roundNo;
      const overSafeCap = !done && safeCapKrw !== null && cumKrw > safeCapKrw + 1;
      const stateCls = done ? "is-done" : (overSafeCap || (!guardPass && roundNo === targetRounds) ? "is-over" : "is-pending");
      const iconTxt = done ? "✓" : (overSafeCap ? "!" : String(roundNo));
      const titleTxt = done
        ? `${roundNo}월 집행 완료`
        : (overSafeCap ? `${roundNo}월 안전 한도(${fmtKrw(safeCapKrw)}) 초과 · 현금 12% 주의` : `${roundNo}월 예정 (${fmtManWon(cumKrw)} 누적)`);
      return `
        <div class="fb-dca-step ${stateCls}" title="${escapeHtml(titleTxt)}">
          <span class="fb-dca-mark fb-num">${iconTxt}</span>
          <span class="fb-dca-lbl fb-num">${roundNo}월</span>
        </div>`;
    }).join("");

    const accelFlags = Array.isArray(dca.accelFlags) ? dca.accelFlags.slice().sort((a, b) => Number(Boolean(b?.active)) - Number(Boolean(a?.active))) : [];
    const accelHtml = accelFlags.length
      ? `<div class="fb-chip-row">${accelFlags.map((fl) => {
          const on = Boolean(fl && fl.active);
          return `<span class="fb-chip ${on ? "is-crimson" : ""}" title="${escapeHtml(fl?.trigger || "")}">${on ? "1.5배 " : ""}${escapeHtml(fl?.name || "")}</span>`;
        }).join("")}</div>`
      : "";

    const acctHtml = accounts.map((a) => {
      const aRet = isFin(a?.returnPct) ? Number(a.returnPct) : null;
      const aRetCls = aRet === null ? "" : (aRet > 0 ? "is-pos" : (aRet < 0 ? "is-neg" : ""));
      return `
        <div class="fb-acct-tile">
          <div class="fb-acct-head">
            <span class="fb-acct-name">${escapeHtml(a?.name || "-")}</span>
            <span class="fb-acct-ret fb-num ${aRetCls}">${fmtPct(aRet)}</span>
          </div>
          <div class="fb-acct-val fb-num">${fmtManWon(a?.totalKrw)}</div>
          <div class="fb-acct-sub fb-num">현금 ${isFin(a?.cashRatioPct) ? Number(a.cashRatioPct).toFixed(1) + "%" : "-"}</div>
        </div>`;
    }).join("");

    return `
      <div class="fb-card">
        <div class="fb-kpi-grid">
          <div class="fb-kpi fb-kpi-main">
            <span class="fb-kpi-label">총자산</span>
            <strong class="fb-kpi-val fb-num">${fmtKrw(pf.totalAssetsKrw)}</strong>
            <span class="fb-kpi-sub fb-num ${retCls}">${fmtKrw(pf.pnlKrw)} · ${fmtPct(pf.returnPct)}</span>
          </div>
          <div class="fb-kpi">
            <span class="fb-kpi-label">통합 현금</span>
            <div class="fb-kpi-inline">
              <strong class="fb-kpi-val fb-num">${cashRatio.toFixed(2)}%</strong>
              <span class="fb-pill ${statusCls}">${statusLabel}</span>
            </div>
            <span class="fb-kpi-sub fb-num">${fmtManWon(pf.cashCombinedKrw)}</span>
          </div>
          <div class="fb-kpi">
            <span class="fb-kpi-label">${escapeHtml(fx.pair || "USD/KRW")}</span>
            <strong class="fb-kpi-val fb-num">${isFin(fx.rate) ? Number(fx.rate).toFixed(2) : "-"}</strong>
            <span class="fb-kpi-sub fb-num">${escapeHtml(fx.asOf || "-")}</span>
          </div>
        </div>

        <div class="fb-bar-block">
          <div class="fb-bar-head">
            <span>현금 구성</span>
            <span class="fb-num">하한 12.0%</span>
          </div>
          <div class="fb-stack-track" aria-label="통합 현금 구성 바">
            <div class="fb-stack-liquid" style="width:${liquidPct.toFixed(2)}%;"></div>
            <div class="fb-stack-idle" style="width:${idlePct.toFixed(2)}%;"></div>
            <span class="fb-guard-line" style="left:12%;" title="현금 12.0% 하한"></span>
          </div>
          <div class="fb-legend-row fb-num">
            <span><i class="fb-dot is-liquid"></i>단기 가용 ${fmtManWon(liquidCash)}</span>
            <span><i class="fb-dot is-idle"></i>장기 유휴 ${fmtManWon(idleCash)}</span>
          </div>
        </div>

        ${accounts.length ? `<div class="fb-acct-grid">${acctHtml}</div>` : ""}

        <div class="fb-dca-block">
          <div class="fb-bar-head">
            <div class="fb-dca-title-row">
              <strong>상반기 DCA</strong>
              <span class="fb-num">${execRounds}/${targetRounds}회</span>
              <span class="fb-pill ${guardPass ? "is-ok" : "is-danger"}">${guardPass ? "한도 정상" : "현금 부족"}</span>
            </div>
            <span class="fb-num fb-dca-head-meta">${safeCapKrw !== null && targetKrw > 0 && safeCapKrw < targetKrw ? `안전 한도 ${fmtManWon(safeCapKrw)} (유입 시 ${fmtManWon(targetKrw)})` : (safeCapKrw !== null ? `안전 한도 ${fmtManWon(safeCapKrw)}` : fmtManWon(targetKrw))}</span>
          </div>
          <div class="fb-dca-track" title="목표 ${fmtKrw(targetKrw)}${safeCapKrw !== null ? ` · 안전 한도 ${fmtKrw(safeCapKrw)}` : ""}">
            <div class="fb-dca-fill" style="width:${dcaPct.toFixed(1)}%;"></div>
            ${safeCapPct !== null ? `<span class="fb-safecap-line" style="left:${safeCapPct.toFixed(1)}%;" title="안전 한도 ${fmtKrw(safeCapKrw)}"></span>` : ""}
          </div>
          <div class="fb-dca-checklist" aria-label="상반기 DCA 회차 체크리스트">${checklistHtml}</div>
          ${accelHtml}
        </div>
      </div>`;
  }

  function buildTwoWayDetails(alertObj) {
    if (!alertObj || typeof alertObj !== "object") return "";
    const low = alertObj.lowBand ?? alertObj.lowScenario ?? alertObj.dipBand ?? alertObj.dip ?? alertObj.bounce ?? "-";
    const brk = alertObj.breakdown ?? alertObj.breakScenario ?? alertObj.trimRule ?? alertObj.drop ?? "-";
    const inv = alertObj.invalidation ?? alertObj.stop ?? "-";
    const exp = alertObj.validUntil ?? alertObj.expiry ?? alertObj.period ?? "-";
    return `
      <details class="fb-twoway">
        <summary>양면 대응</summary>
        <div class="fb-twoway-grid fb-num">
          <div><span>저점</span><strong>${escapeHtml(low)}</strong></div>
          <div><span>이탈</span><strong>${escapeHtml(brk)}</strong></div>
          <div><span>무효화</span><strong>${escapeHtml(inv)}</strong></div>
          <div><span>유효기간</span><strong>${escapeHtml(exp)}</strong></div>
        </div>
      </details>`;
  }

  const V3_STATUS_META = {
    HARD_STOP_EXIT: { label: "하드스톱", cls: "is-danger" },
    BELOW_SMA50_CASH: { label: "SMA50 하회", cls: "is-danger" },
    WARN_SMA20_2D_TRIM50: { label: "50% 축소", cls: "is-danger" },
    OB_HARVEST_1X: { label: "극과열 수확", cls: "is-warn" },
    WATCH_SMA20_1D: { label: "MA20 주의", cls: "is-warn" },
    IN_TREND_HOLD: { label: "정배열 보유", cls: "is-ok" },
    ENTRY_GATE_OPEN: { label: "진입 가능", cls: "is-ok" },
    GATE_CLOSED_NO_NEW_ENTRY: { label: "게이트 닫힘", cls: "is-neutral" }
  };

  function buildCard2Watch(data) {
    const list = Array.isArray(data.watchBoard) ? data.watchBoard : [];
    if (!list.length) return `<div class="fb-card"><div class="fb-section-title">감시 종목</div><div class="fb-empty-line">표시 종목 없음</div></div>`;

    const cardsHtml = list.map((it) => {
      const rb = computeRangeBar(it);
      const rawStatus = String(it?.closeStatus || "");
      const isIntraday = rawStatus.includes("장중") || rawStatus.includes("미확정");
      const statusBadge = rawStatus
        ? `<span class="fb-pill ${isIntraday ? "is-warn" : "is-neutral"}" title="${escapeHtml(rawStatus)}">${isIntraday ? "장중" : "확정"}</span>`
        : "";
      const nameStr = String(it?.name || it?.ticker || "-");
      const tickerStr = String(it?.ticker || "");
      const showSubTicker = tickerStr && tickerStr !== nameStr;
      const chg = isFin(it?.change1dPct) ? Number(it.change1dPct) : null;
      const chgCls = chg === null ? "" : (chg > 0 ? "is-pos" : (chg < 0 ? "is-neg" : ""));
      const hasAvg = isFin(it?.avgPrice);
      const ret = isFin(it?.returnPct) ? Number(it.returnPct) : null;
      const retCls = ret === null ? "" : (ret > 0 ? "is-pos" : (ret < 0 ? "is-neg" : ""));
      const opp = isFin(it?.personaSummary?.opp) ? Number(it.personaSummary.opp) : 0;
      const def = isFin(it?.personaSummary?.def) ? Number(it.personaSummary.def) : 0;

      const leftLbl = isFin(it?.stopMa50) ? `이탈 ${fmtPrice(it.stopMa50, it.currency)}` : "";
      const rightLbl = isFin(it?.tp1)
        ? `익절 ${fmtPrice(it.tp1, it.currency)}`
        : (isFin(it?.tp2) ? `익절 ${fmtPrice(it.tp2, it.currency)}` : (hasAvg ? `평단 ${fmtPrice(it.avgPrice, it.currency)}` : ""));

      const v3Meta = it && it.v3Status && V3_STATUS_META[it.v3Status] ? V3_STATUS_META[it.v3Status] : null;
      const rsiChip = isFin(it?.rsi5) ? `<span class="fb-chip fb-num">RSI5 ${Number(it.rsi5).toFixed(0)}</span>` : "";
      const hsChip = isFin(it?.hardStopPrice) ? `<span class="fb-chip is-crimson fb-num">스톱 ${fmtPrice(it.hardStopPrice, it?.currency)}</span>` : "";

      return `
        <div class="fb-watch-card ${rb.isNearStop ? "is-near" : ""}">
          <div class="fb-watch-head">
            <div class="fb-watch-title-wrap">
              <strong class="fb-watch-name">${escapeHtml(nameStr)}</strong>
              ${showSubTicker ? `<span class="fb-watch-ticker fb-num">${escapeHtml(tickerStr)}</span>` : ""}
            </div>
            <div class="fb-watch-badges">
              ${it?.accountLabel ? `<span class="fb-mini-meta">${escapeHtml(it.accountLabel)}</span>` : ""}
              ${statusBadge}
            </div>
          </div>

          <div class="fb-watch-price-row fb-num">
            <div class="fb-price-main">
              <strong>${fmtPrice(it?.price, it?.currency)}</strong>
              <span class="${chgCls}">${fmtPct(chg)}</span>
            </div>
            ${hasAvg ? `<span class="fb-avg-ret ${retCls}">평단 ${fmtPct(ret)}</span>` : ""}
          </div>

          <div class="fb-range-wrap" aria-label="가격 레인지 바">
            <div class="fb-range-track">
              ${rb.stopPos !== null ? `<span class="fb-tick is-stop" style="left:${rb.stopPos}%;" title="이탈 ${fmtPrice(it?.stopMa50, it?.currency)}"></span>` : ""}
              ${rb.warnPos !== null ? `<span class="fb-tick is-warn" style="left:${rb.warnPos}%;" title="주의 ${fmtPrice(it?.warnMa20, it?.currency)}"></span>` : ""}
              ${rb.tp1Pos !== null ? `<span class="fb-tick is-tp" style="left:${rb.tp1Pos}%;" title="1차 익절 ${fmtPrice(it?.tp1, it?.currency)}"></span>` : ""}
              ${rb.tp2Pos !== null ? `<span class="fb-tick is-tp2" style="left:${rb.tp2Pos}%;" title="2차 익절 ${fmtPrice(it?.tp2, it?.currency)}"></span>` : ""}
              <span class="fb-price-dot ${rb.isNearStop ? "is-near" : ""}" style="left:${rb.pricePos}%;" title="현재가 ${fmtPrice(it?.price, it?.currency)}"></span>
            </div>
            <div class="fb-range-labels fb-num">
              <span>${escapeHtml(leftLbl)}</span>
              <span>${escapeHtml(rightLbl)}</span>
            </div>
          </div>

          <div class="fb-watch-foot">
            <span class="fb-chip fb-num">기회 ${opp} · 방어 ${def}</span>
            ${v3Meta ? `<span class="fb-pill ${v3Meta.cls}">${escapeHtml(v3Meta.label)}</span>` : ""}
            ${rsiChip}
            ${hsChip}
          </div>
          ${buildTwoWayDetails(it?.twoWayAlert)}
        </div>`;
    }).join("");

    return `
      <div class="fb-card">
        <div class="fb-section-head">
          <span class="fb-section-title">감시 종목</span>
          <span class="fb-pill is-neutral fb-num">${list.length}종목</span>
        </div>
        <div class="fb-watch-grid">${cardsHtml}</div>
      </div>`;
  }

  function buildCard3MacroScreen(data) {
    const mc = data.macro || {};
    const sc = data.screening || {};
    const candidates = Array.isArray(sc.candidates) ? sc.candidates.slice(0, 3) : [];
    const regime = String(mc.regime || "-");
    const regCls = regime.includes("강세") ? "is-crimson" : (regime.includes("약세") ? "is-danger" : "is-neutral");

    const rowsHtml = candidates.length
      ? candidates.map((c) => {
          const ticker = String(c?.ticker || "");
          const name = String(c?.name || "");
          const displayLabel = name && name !== ticker ? `${name} (${ticker})` : (ticker || name || "-");
          const rsTxt = isFin(c?.rs20d) ? Number(c.rs20d).toFixed(3) : "-";
          return `
            <tr>
              <td class="fb-cell-sym">${escapeHtml(displayLabel)}</td>
              <td class="fb-num">${rsTxt}</td>
              <td class="fb-num">${escapeHtml(c?.personaScore || "-")}</td>
              <td class="fb-num">${escapeHtml(c?.entryBand || "-")}</td>
              <td class="fb-num">${escapeHtml(c?.invalidation || "-")}</td>
            </tr>`;
        }).join("")
      : `<tr><td colspan="5" class="fb-empty-td">후보 없음</td></tr>`;

    return `
      <div class="fb-card">
        <div class="fb-macro-strip fb-num">
          <span class="fb-pill ${regCls}">${escapeHtml(regime)}</span>
          <span>VIX <strong>${isFin(mc.vix) ? Number(mc.vix).toFixed(2) : "-"}</strong></span>
          <span>S&amp;P500 <strong class="${isFin(mc.sp500ChgPct) ? (mc.sp500ChgPct >= 0 ? "is-pos" : "is-neg") : ""}">${fmtPct(mc.sp500ChgPct)}</strong></span>
          <span>NASDAQ <strong class="${isFin(mc.nasdaqChgPct) ? (mc.nasdaqChgPct >= 0 ? "is-pos" : "is-neg") : ""}">${fmtPct(mc.nasdaqChgPct)}</strong></span>
          <span>FOMC <strong>${isFin(mc.fomcDday) ? `D-${Math.max(0, Math.round(Number(mc.fomcDday)))}` : "-"}</strong></span>
        </div>

        <div class="fb-section-head" style="margin-top:10px;">
          <span class="fb-section-title">스크리닝 후보</span>
          ${sc.asOfMonth ? `<span class="fb-pill is-neutral fb-num">${escapeHtml(sc.asOfMonth)}</span>` : ""}
        </div>
        <div class="fb-table-wrap">
          <table class="fb-table">
            <thead>
              <tr>
                <th>종목</th>
                <th>RS 20D</th>
                <th>합의</th>
                <th>진입 구간</th>
                <th>무효화</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>`;
  }

  function buildCard4Audit(data) {
    const au = data.auditSummary || {};
    const passRate = String(au.backtestPassRate || "-");
    const strategies = Array.isArray(au.strategies) ? au.strategies : [];
    const replays = Array.isArray(au.recentReplays) ? au.recentReplays : [];
    const latestRep = replays.length ? replays[0] : null;
    const repChip = latestRep
      ? `${String(latestRep.date || "").slice(5)} ${escapeHtml(latestRep.ticker || "")} ${fmtPct(latestRep.gapPct)}`
      : "복기 없음";

    const stratRows = strategies.length
      ? strategies.map((s) => {
          const ok = Boolean(s?.pass);
          const calmarVal = isFin(s?.calmar) ? Number(s.calmar).toFixed(2) : "-";
          const calmarCls = isFin(s?.calmar) && Number(s.calmar) < 0 ? "is-neg" : "";
          return `
            <tr>
              <td class="fb-cell-sym">${escapeHtml(s?.name || "-")}</td>
              <td class="fb-num">${isFin(s?.pf) ? Number(s.pf).toFixed(2) : "-"}</td>
              <td class="fb-num">${isFin(s?.oosPf) ? Number(s.oosPf).toFixed(2) : "-"}</td>
              <td class="fb-num is-neg">${isFin(s?.mddPct) ? `${Number(s.mddPct).toFixed(1)}%` : "-"}</td>
              <td class="fb-num ${calmarCls}">${calmarVal}</td>
              <td><span class="fb-pill ${ok ? "is-ok" : "is-danger"}">${ok ? "통과" : "미달"}</span></td>
            </tr>`;
        }).join("")
      : `<tr><td colspan="6" class="fb-empty-td">기록 없음</td></tr>`;

    const replayRows = replays.length
      ? replays.map((r) => `
          <div class="fb-replay-row fb-num">
            <span class="fb-replay-meta">${escapeHtml(r?.date || "-")} · <strong>${escapeHtml(r?.ticker || "-")}</strong></span>
            <span>실제 ${fmtPct(r?.actualPct)}</span>
            <span>룰북 ${fmtPct(r?.rulebookPct)}</span>
            <span>격차 ${fmtPct(r?.gapPct)}</span>
            <span class="fb-pill is-neutral fb-bias">${escapeHtml(r?.biasTag || "-")}</span>
          </div>`).join("")
      : `<div class="fb-empty-line">기록 없음</div>`;

    return `
      <details class="fb-card fb-audit-details">
        <summary class="fb-audit-summary">
          <span class="fb-section-title">전략 게이트 · 복기</span>
          <span class="fb-summary-chips fb-num">
            <span class="fb-pill ${passRate.startsWith("0/") ? "is-danger" : "is-neutral"}">통과 ${escapeHtml(passRate)}</span>
            <span class="fb-pill is-neutral">${repChip}</span>
          </span>
        </summary>
        <div class="fb-audit-body">
          <div class="fb-table-wrap">
            <table class="fb-table">
              <thead>
                <tr>
                  <th>전략</th>
                  <th>PF</th>
                  <th>OOS</th>
                  <th>MDD</th>
                  <th>Calmar</th>
                  <th>판정</th>
                </tr>
              </thead>
              <tbody>${stratRows}</tbody>
            </table>
          </div>
          <div class="fb-replay-wrap">${replayRows}</div>
        </div>
      </details>`;
  }

  function normalizeDaLine(raw, fallbackTxt) {
    if (typeof raw === "string") {
      return { text: raw.trim() || fallbackTxt, status: "neutral", requiresL3: false, hasAction: false };
    }
    if (raw && typeof raw === "object") {
      const st = String(raw.status || "").toLowerCase();
      return {
        text: String(raw.text || fallbackTxt),
        status: (st === "ok" || st === "warn" || st === "danger" || st === "neutral") ? st : null,
        requiresL3: Boolean(raw.requiresL3),
        hasAction: Boolean(raw.hasAction),
        alerts: Array.isArray(raw.alerts) ? raw.alerts : null,
        cashPct: isFin(raw.cashPct) ? Number(raw.cashPct) : null,
        cashGuardMinPct: isFin(raw.cashGuardMinPct) ? Number(raw.cashGuardMinPct) : null
      };
    }
    return { text: fallbackTxt, status: "neutral", requiresL3: false, hasAction: false };
  }

  function buildDailyActionsCard(data) {
    const da = data && data.dailyActions && typeof data.dailyActions === "object" ? data.dailyActions : null;
    if (!da) return "";

    const isV3 = da.line1_core70Tactical !== undefined || da.line2_single30Swing !== undefined || da.line3_cashAndTrigger !== undefined;
    const l1 = normalizeDaLine(isV3 ? da.line1_core70Tactical : da.line1_execute, "코어 ETF 관망");
    const l2 = normalizeDaLine(isV3 ? da.line2_single30Swing : da.line2_proximity, "개별주 기준선 이내 관망");
    const l3 = normalizeDaLine(isV3 ? da.line3_cashAndTrigger : da.line3_cashDca, "-");

    const sess = da.session === "US_CLOSE" ? "미장 마감" : (da.session === "KR_CLOSE" ? "국장 마감" : "");
    const regLabels = ["정상", "경계", "방어", "위기"];
    const regScoreRaw = isFin(da.regimeScore) ? Number(da.regimeScore) : (isFin(data?.macro?.regimeScore) ? Number(data.macro.regimeScore) : null);
    const regScore = regScoreRaw !== null ? Math.max(0, Math.min(3, Math.round(regScoreRaw))) : null;
    const regLabel = String(da.regimeLabel || data?.macro?.regimeScoreLabel || (regScore !== null ? regLabels[regScore] : ""));
    const regCls = regScore === null ? "is-neutral" : (regScore === 0 ? "is-ok" : (regScore === 1 ? "is-warn" : "is-danger"));

    const fxVal = isFin(da.usdkrw) ? Number(da.usdkrw) : (isFin(data?.fx?.rate) ? Number(data.fx.rate) : null);
    const fxCls = fxVal === null ? "is-neutral" : (fxVal >= 1385 ? "is-crimson" : (fxVal >= 1375 ? "is-warn" : (fxVal <= 1310 ? "is-ok" : "is-neutral")));
    const fxTxt = fxVal !== null ? `USD/KRW ${fxVal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "";

    const l1Cls = l1.status ? `is-${l1.status}` : (l1.hasAction ? "is-danger" : "is-ok");
    const l2Cls = l2.status ? `is-${l2.status}` : (l2.alerts && l2.alerts.length ? "is-warn" : "is-neutral");
    const l3Cls = l3.status ? `is-${l3.status}` : ((l3.cashPct !== null && l3.cashGuardMinPct !== null && l3.cashPct < l3.cashGuardMinPct) ? "is-danger" : "is-ok");

    const t1 = isV3 ? (l1.requiresL3 ? "L3 코어" : "70% 코어") : (l1.requiresL3 ? "L3 확인" : "실행");
    const t2 = isV3 ? (l2.requiresL3 ? "L3 개별" : "30% 개별") : "근접";
    const t3 = isV3 ? "현금·가드" : "현금·DCA";

    return `
      <div class="fb-card fb-daily-actions" id="fb-daily-actions">
        <div class="fb-da-head">
          <div class="fb-da-title-wrap">
            <span class="fb-da-title">오늘 3줄 행동 지시</span>
            ${sess ? `<span class="fb-pill fb-badge-cache">${sess}</span>` : ""}
          </div>
          ${(regScore !== null || fxTxt) ? `
          <div class="fb-da-badges fb-num">
            ${regScore !== null ? `<span class="fb-pill ${regCls}">레짐 ${regScore}/3${regLabel ? ` ${escapeHtml(regLabel)}` : ""}</span>` : ""}
            ${fxTxt ? `<span class="fb-pill ${fxCls}">${escapeHtml(fxTxt)}</span>` : ""}
          </div>` : ""}
        </div>
        <div class="fb-da-list fb-num">
          <div class="fb-da-row ${l1Cls}">
            <span class="fb-da-tag">${t1}</span>
            <span class="fb-da-txt">${escapeHtml(l1.text)}</span>
          </div>
          <div class="fb-da-row ${l2Cls}">
            <span class="fb-da-tag">${t2}</span>
            <span class="fb-da-txt">${escapeHtml(l2.text)}</span>
          </div>
          <div class="fb-da-row ${l3Cls}">
            <span class="fb-da-tag">${t3}</span>
            <span class="fb-da-txt">${escapeHtml(l3.text)}</span>
          </div>
        </div>
      </div>`;
  }

  const CASH_ALPHA_ANCHORS = [
    { symbol: "153130.KS", label: "단기채", targetPct: 85, role: "anchor" },
    { symbol: "114260.KS", label: "국고3Y", targetPct: 15, role: "anchor" },
    { symbol: "411060.KS", label: "금현물", targetPct: 0, role: "quarantined" },
    { symbol: "329750.KS", label: "달러단기채", targetPct: 0, role: "quarantined" }
  ];

  function extractSafeCashAlpha(data) {
    const src = data && typeof data === "object" && !Array.isArray(data) ? data : null;
    const raw = src && src.cashAlpha && typeof src.cashAlpha === "object" && !Array.isArray(src.cashAlpha)
      ? src.cashAlpha
      : null;
    const hasFeed = Boolean(raw);

    const signalMap = {};
    if (raw && raw.etfSignals && typeof raw.etfSignals === "object" && !Array.isArray(raw.etfSignals)) {
      Object.keys(raw.etfSignals).forEach((sym) => {
        if (typeof raw.etfSignals[sym] === "string") signalMap[sym] = raw.etfSignals[sym].trim().toUpperCase();
      });
    }
    const rawEtfs = raw && Array.isArray(raw.etfs) ? raw.etfs : (raw && Array.isArray(raw.etfUniverse) ? raw.etfUniverse : []);
    rawEtfs.forEach((entry) => {
      if (!entry || typeof entry !== "object") return;
      const sym = String(entry.symbol || entry.ticker || "").trim();
      const st = String(entry.status || entry.signal || "").trim().toUpperCase();
      if (sym && st) signalMap[sym] = st;
    });

    const anchors = CASH_ALPHA_ANCHORS.map((a) => {
      let sig = signalMap[a.symbol] || "";
      if (!sig && hasFeed) sig = a.role === "anchor" ? "ACTIVE" : "FALLBACK_TO_153130";
      return { symbol: a.symbol, label: a.label, targetPct: a.targetPct, role: a.role, signal: sig };
    });

    const dcaTierRaw = raw && typeof raw.dcaTier === "string" ? raw.dcaTier.trim().toUpperCase() : "";
    const unlockRaw = raw && isFin(raw.unlockProgressPct) ? Number(raw.unlockProgressPct) : null;
    const unlockProgressPct = unlockRaw !== null ? Math.max(0, Math.min(100, Number(unlockRaw.toFixed(1)))) : null;

    let cashGuardrailPass = null;
    if (raw && typeof raw.cashGuardrailPass === "boolean") {
      cashGuardrailPass = raw.cashGuardrailPass;
    } else if (src && src.portfolio && isFin(src.portfolio.cashRatioPct)) {
      cashGuardrailPass = Number(src.portfolio.cashRatioPct) >= 12.0;
    }

    const irp30PctCompliant = raw && typeof raw.irp30PctCompliant === "boolean" ? raw.irp30PctCompliant : null;
    const taxHarvestMode = raw && typeof raw.taxHarvestMode === "string" ? raw.taxHarvestMode.trim().toUpperCase() : "";
    const asOfStr = raw && typeof raw.asOf === "string" ? raw.asOf.trim() : "";
    const asOfMonthMatch = asOfStr.match(/^\d{4}-(\d{2})/);
    const asOfMonth = asOfMonthMatch ? Number(asOfMonthMatch[1]) : null;
    const harvestWindowActive = Boolean(
      raw && (raw.harvestWindowActive === true || (taxHarvestMode && (asOfMonth === 11 || asOfMonth === 12)))
    );

    const rebalanceDue = Boolean(raw && raw.rebalanceDue === true);
    const rebalanceDday = raw && isFin(raw.rebalanceDday) ? Math.max(0, Math.round(Number(raw.rebalanceDday))) : null;

    const rawAction = raw && (raw.nextAction ?? raw.pendingAction ?? raw.level3Action);
    const actionTxt = typeof rawAction === "string" ? rawAction.trim().slice(0, 120) : "";

    return {
      hasFeed,
      rebalanceDue,
      rebalanceDday,
      anchors,
      dcaTier: dcaTierRaw,
      unlockProgressPct,
      cashGuardrailPass,
      irp30PctCompliant,
      taxHarvestMode,
      harvestWindowActive,
      nextAction: actionTxt
    };
  }

  function caSignalBadgeMeta(sig, hasFeed, role) {
    if (!hasFeed || !sig) return { label: "대기", cls: "is-neutral" };
    if (sig === "REBAL_DUE") return { label: "조정", cls: "is-warn" };
    if (sig === "ACTIVE") return { label: "활성", cls: "is-ok" };
    if (sig === "FALLBACK_TO_153130" || sig === "FALLBACK" || sig === "QUARANTINED") {
      return { label: "격리", cls: "is-neutral" };
    }
    return { label: role === "anchor" ? "유지" : "격리", cls: "is-neutral" };
  }

  function buildCashAlphaCard(data) {
    const ca = extractSafeCashAlpha(data);
    const headPillCls = ca.rebalanceDue ? "is-warn" : "is-neutral";
    const headPillBase = ca.rebalanceDue ? "리밸런싱 필요" : (ca.hasFeed ? "유지" : "피드 대기");
    const headPillTxt = ca.rebalanceDday !== null ? `${headPillBase} · D-${ca.rebalanceDday}` : headPillBase;

    const basketRowsHtml = ca.anchors.map((a) => {
      const m = caSignalBadgeMeta(a.signal, ca.hasFeed, a.role);
      return `
        <div class="fb-ca-etf-row">
          <span class="fb-ca-etf-name">${escapeHtml(a.label)} <span class="fb-ca-sym fb-num">${escapeHtml(a.symbol)}</span></span>
          <span class="fb-ca-etf-right fb-num">
            <strong>${a.targetPct}%</strong>
            <span class="fb-pill ${m.cls}">${m.label}</span>
          </span>
        </div>`;
    }).join("");

    const tierLabel = ca.dcaTier === "FULL_354"
      ? "풀가동"
      : ((ca.dcaTier === "BASE_306" || ca.dcaTier === "BASE_311") ? "기본 트랙" : (ca.hasFeed ? "기본" : "대기"));
    const guardCls = ca.cashGuardrailPass === true ? "is-ok" : (ca.cashGuardrailPass === false ? "is-danger" : "is-neutral");
    const guardTxt = ca.cashGuardrailPass === true ? "현금 12% 통과" : (ca.cashGuardrailPass === false ? "현금 12% 미달" : "가드 대기");
    const pctWidth = ca.unlockProgressPct !== null ? ca.unlockProgressPct : 0;
    const pctLabel = ca.unlockProgressPct !== null ? `${ca.unlockProgressPct.toFixed(0)}%` : "-";

    const irpCls = ca.irp30PctCompliant === true ? "is-ok" : (ca.irp30PctCompliant === false ? "is-danger" : "is-neutral");
    const irpTxt = ca.irp30PctCompliant === true ? "IRP 30% 충족" : (ca.irp30PctCompliant === false ? "IRP 30% 미달" : "IRP 대기");
    let taxLabel = "세제 대기";
    let taxCls = "is-neutral";
    if (ca.taxHarvestMode === "STEPUP" || ca.taxHarvestMode === "TAX_GAIN_HARVEST_STEPUP") {
      taxLabel = "공제 활용";
      taxCls = ca.harvestWindowActive ? "is-warn" : "is-ok";
    } else if (ca.taxHarvestMode === "LOSS_OFFSET" || ca.taxHarvestMode === "TAX_LOSS_HARVEST_LOSERS") {
      taxLabel = "손실 상계";
      taxCls = ca.harvestWindowActive ? "is-warn" : "is-danger";
    }

    const actionDisplay = ca.nextAction ? escapeHtml(ca.nextAction) : "대기 신호 없음";
    const actionCls = ca.nextAction ? "is-active" : "is-empty";

    return `
      <div class="fb-card fb-ca-card" id="fb-cash-alpha-card">
        <div class="fb-ca-head">
          <span class="fb-section-title">CASH-ALPHA v2</span>
          <span class="fb-pill ${headPillCls} fb-num">${escapeHtml(headPillTxt)}</span>
        </div>
        <div class="fb-ca-grid">
          <div class="fb-ca-slot">
            <div class="fb-ca-slot-lbl">방어 바스켓</div>
            <div class="fb-ca-etf-list">${basketRowsHtml}</div>
          </div>
          <div class="fb-ca-slot">
            <div class="fb-ca-slot-lbl">현금 가드 · DCA</div>
            <div class="fb-ca-slot-row fb-num">
              <strong class="fb-ca-val">${escapeHtml(tierLabel)}</strong>
              <span class="fb-pill ${guardCls}">${guardTxt}</span>
            </div>
            <div class="fb-ca-meter-wrap fb-num">
              <div class="fb-ca-track"><div class="fb-ca-fill" style="width:${pctWidth.toFixed(1)}%;"></div></div>
              <span class="fb-ca-pct">해금 ${pctLabel}</span>
            </div>
          </div>
          <div class="fb-ca-slot">
            <div class="fb-ca-slot-lbl">IRP · 세제</div>
            <div class="fb-ca-chip-row">
              <span class="fb-pill ${irpCls}">${irpTxt}</span>
              <span class="fb-pill ${taxCls}">${taxLabel}</span>
            </div>
          </div>
          <div class="fb-ca-slot">
            <div class="fb-ca-slot-lbl">승인 대기</div>
            <div class="fb-ca-action ${actionCls}">${actionDisplay}</div>
          </div>
        </div>
      </div>`;
  }

  function buildHtml(data, meta) {
    if (!data || typeof data !== "object" || Array.isArray(data) || !data.portfolio) {
      return `
        <div class="fb-card fb-empty-card">
          <div class="fb-empty-line">데이터 동기화 대기</div>
        </div>
        ${buildCashAlphaCard(data)}`;
    }
    return `
      <div class="fb-meta-strip">
        <span class="fb-board-title">자산 운용 보드</span>
        <div class="fb-meta-right">
          <span class="fb-asof fb-num">${fmtAsOfKst(data.generatedAt)}</span>
          ${renderMetaBadge(meta)}
        </div>
      </div>
      ${buildDailyActionsCard(data)}
      ${buildCard1Portfolio(data)}
      ${buildCard2Watch(data)}
      ${buildCard3MacroScreen(data)}
      ${buildCard4Audit(data)}
      ${buildCashAlphaCard(data)}
    `;
  }

  function render(containerEl, data, meta) {
    if (!containerEl) return;
    containerEl.innerHTML = buildHtml(data, meta);
  }

  return {
    render,
    buildHtml,
    buildDailyActionsCard,
    buildCashAlphaCard,
    extractSafeCashAlpha,
    computeRangeBar
  };
})();
