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
            <span class="fb-num">하한 12%</span>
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
            <span class="fb-num">${safeCapKrw !== null ? `안전 한도 ${fmtManWon(safeCapKrw)}` : fmtManWon(targetKrw)}</span>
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
    const low = alertObj.lowBand ?? alertObj.lowScenario ?? alertObj.dip ?? alertObj.bounce ?? "-";
    const brk = alertObj.breakdown ?? alertObj.breakScenario ?? alertObj.drop ?? "-";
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

  function buildDailyActionsCard(data) {
    const da = data && data.dailyActions && typeof data.dailyActions === "object" ? data.dailyActions : null;
    if (!da) return "";
    const l1 = da.line1_execute || {};
    const l2 = da.line2_proximity || {};
    const l3 = da.line3_cashDca || {};
    const sess = da.session === "US_CLOSE" ? "미장 마감" : (da.session === "KR_CLOSE" ? "국장 마감" : "");
    const l1Cls = l1.hasAction ? "is-danger" : "is-ok";
    const l2Cls = Array.isArray(l2.alerts) && l2.alerts.length ? "is-warn" : "is-neutral";
    const l3Cls = (isFin(l3.cashPct) && isFin(l3.cashGuardMinPct) && Number(l3.cashPct) < Number(l3.cashGuardMinPct)) ? "is-danger" : "is-ok";
    return `
      <div class="fb-card fb-daily-actions" id="fb-daily-actions">
        <div class="fb-da-head">
          <span class="fb-da-title">오늘 3줄 행동 지시</span>
          ${sess ? `<span class="fb-pill fb-badge-cache">${sess}</span>` : ""}
        </div>
        <div class="fb-da-list tabular">
          <div class="fb-da-row ${l1Cls}">
            <span class="fb-da-tag">${l1.requiresL3 ? "L3 확인" : "실행"}</span>
            <span class="fb-da-txt">${escapeHtml(l1.text || "오늘 매매 없음")}</span>
          </div>
          <div class="fb-da-row ${l2Cls}">
            <span class="fb-da-tag">근접</span>
            <span class="fb-da-txt">${escapeHtml(l2.text || "근접 경보(±5%): 해당 종목 없음")}</span>
          </div>
          <div class="fb-da-row ${l3Cls}">
            <span class="fb-da-tag">현금·DCA</span>
            <span class="fb-da-txt">${escapeHtml(l3.text || "-")}</span>
          </div>
        </div>
      </div>`;
  }

  function buildHtml(data, meta) {
    if (!data || typeof data !== "object" || Array.isArray(data) || !data.portfolio) {
      return `
        <div class="fb-card fb-empty-card">
          <div class="fb-empty-line">데이터 동기화 대기</div>
        </div>`;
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
    computeRangeBar
  };
})();
