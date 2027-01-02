/**
 * HSPC Corp. Per-Division Analytics Charts with Pan & Zoom (Drag / Wheel / Swipe)
 * - Weight / NetZero / Stock: Daily = Line + MA(5/21/55/120), Weekly/Monthly = OHLC Candles + MA/BB/Ichimoku (No Volume/RSI)
 * - Study Hours / Pages / Workout Volume: Bar + Moving Average Line
 * - InBody 3-Series: Muscle / Fat% / FatKg with 4-Week MA
 * - Monthly Sleep Heatmap: Numeric hours without 'h' suffix
 */
window.HSPC = window.HSPC || {};

window.HSPC.PerfCharts = (function () {
  const COLORS = {
    up: "#e5404b",
    down: "#2e7cf6",
    ma5: "#e68a00",
    ma21: "#2b7de9",
    ma55: "#2e8b57",
    ma120: "#0891b2",
    bbUpper: "#2563eb",
    bbLower: "#3f6212",
    span1: "#d94854",
    span2: "#2b7de9"
  };

  // 캔버스별 좌우 팬/줌 & 툴팁 상태 저장소
  const panRegistry = new Map();
  let globalOutsideBound = false;

  function fmtEok(v) {
    const val = (Number(v) || 0) / 100000000;
    const s = val.toFixed(2);
    return `${s === "-0.00" ? "0.00" : s}억`;
  }

  function getOrCreateTooltip(canvas) {
    const parent = canvas.parentElement;
    if (!parent) return null;
    if (getComputedStyle(parent).position === "static") {
      parent.style.position = "relative";
    }
    let tt = parent.querySelector(`.perf-chart-tooltip[data-for="${canvas.id}"]`);
    if (!tt) {
      tt = document.createElement("div");
      tt.className = "perf-chart-tooltip";
      tt.dataset.for = canvas.id;
      tt.style.display = "none";
      parent.appendChild(tt);
    }
    return tt;
  }

  function hideTooltipFor(canvas) {
    const parent = canvas && canvas.parentElement;
    if (!parent) return;
    const tt = parent.querySelector(`.perf-chart-tooltip[data-for="${canvas.id}"]`);
    if (tt) tt.style.display = "none";
  }

  function showTooltipFor(canvas, x, y, html) {
    const tt = getOrCreateTooltip(canvas);
    if (!tt || !html) {
      hideTooltipFor(canvas);
      return;
    }
    tt.innerHTML = html;
    tt.style.display = "block";
    const parentRect = canvas.parentElement.getBoundingClientRect();
    const ttW = tt.offsetWidth || 168;
    const ttH = tt.offsetHeight || 68;
    const left = x + 14 + ttW > parentRect.width ? Math.max(6, x - ttW - 12) : Math.max(6, x + 14);
    const top = Math.max(6, Math.min(parentRect.height - ttH - 6, y - 16));
    tt.style.left = `${left}px`;
    tt.style.top = `${top}px`;
  }

  function bindGlobalOutsideDismiss() {
    if (globalOutsideBound) return;
    globalOutsideBound = true;
    document.addEventListener("touchstart", (e) => {
      panRegistry.forEach((st) => {
        if (st.canvas && e.target !== st.canvas && !(e.target.closest && e.target.closest(".perf-chart-tooltip"))) {
          if (st.hoverKey !== null) {
            st.hoverKey = null;
            hideTooltipFor(st.canvas);
          }
        }
      });
    }, { passive: true });
  }

  function attachTooltipOnlyHandlers(canvas) {
    if (!canvas) return;
    bindGlobalOutsideDismiss();
    if (!panRegistry.has(canvas.id)) {
      panRegistry.set(canvas.id, { canvas, viewCount: 0, viewEnd: null, totalLen: 0, dragging: false, startX: 0, startY: 0, moved: false, startEnd: 0, renderFn: null, tooltipFn: null, hoverKey: null });
    }
    const stInit = panRegistry.get(canvas.id);
    stInit.canvas = canvas;
    if (canvas.dataset.ttBound === "1") return;
    canvas.dataset.ttBound = "1";
    canvas.style.touchAction = "pan-y";

    const handleHit = (clientX, clientY, isTap) => {
      const st = panRegistry.get(canvas.id);
      if (!st || !st.tooltipFn) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const res = st.tooltipFn(x, y, rect.width, rect.height);
      if (!res) {
        st.hoverKey = null;
        hideTooltipFor(canvas);
        return;
      }
      if (isTap && st.hoverKey === res.key) {
        st.hoverKey = null;
        hideTooltipFor(canvas);
        return;
      }
      st.hoverKey = res.key;
      showTooltipFor(canvas, x, y, res.html);
    };

    canvas.addEventListener("mousemove", (e) => handleHit(e.clientX, e.clientY, false));
    canvas.addEventListener("mouseleave", () => {
      const st = panRegistry.get(canvas.id);
      if (st) st.hoverKey = null;
      hideTooltipFor(canvas);
    });
    canvas.addEventListener("click", (e) => handleHit(e.clientX, e.clientY, false));
    canvas.addEventListener("touchstart", (e) => {
      const st = panRegistry.get(canvas.id);
      if (st && e.touches.length === 1) {
        st.startX = e.touches[0].clientX;
        st.startY = e.touches[0].clientY;
        st.moved = false;
      }
    }, { passive: true });
    canvas.addEventListener("touchmove", (e) => {
      const st = panRegistry.get(canvas.id);
      if (st && e.touches.length === 1) {
        if (Math.hypot(e.touches[0].clientX - st.startX, e.touches[0].clientY - st.startY) >= 8) {
          st.moved = true;
        }
      }
    }, { passive: true });
    canvas.addEventListener("touchend", (e) => {
      const st = panRegistry.get(canvas.id);
      if (st && !st.moved && e.changedTouches && e.changedTouches.length > 0) {
        handleHit(e.changedTouches[0].clientX, e.changedTouches[0].clientY, true);
      }
    }, { passive: true });
  }

  function attachPanHandlers(canvas, renderFn) {
    if (!canvas) return;
    bindGlobalOutsideDismiss();
    if (panRegistry.has(canvas.id)) {
      panRegistry.get(canvas.id).renderFn = renderFn;
      panRegistry.get(canvas.id).canvas = canvas;
    }
    if (canvas.dataset.panBound === "1") return;
    canvas.dataset.panBound = "1";
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "pan-y";

    const getState = () => {
      if (!panRegistry.has(canvas.id)) {
        panRegistry.set(canvas.id, { canvas, viewCount: 90, viewEnd: null, totalLen: 0, dragging: false, startX: 0, startY: 0, moved: false, startEnd: 0, renderFn, tooltipFn: null, hoverKey: null });
      }
      return panRegistry.get(canvas.id);
    };

    const showHover = (clientX, clientY, isTap) => {
      const st = getState();
      if (!st.tooltipFn) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const res = st.tooltipFn(x, y, rect.width, rect.height);
      if (!res) {
        st.hoverKey = null;
        hideTooltipFor(canvas);
        return;
      }
      if (isTap && st.hoverKey === res.key) {
        st.hoverKey = null;
        hideTooltipFor(canvas);
        return;
      }
      st.hoverKey = res.key;
      showTooltipFor(canvas, x, y, res.html);
    };

    canvas.addEventListener("mousedown", (e) => {
      const st = getState();
      st.dragging = true;
      st.moved = false;
      st.startX = e.clientX;
      st.startY = e.clientY;
      st.startEnd = st.viewEnd ?? st.totalLen;
      canvas.style.cursor = "grabbing";
    });

    window.addEventListener("mouseup", () => {
      const st = panRegistry.get(canvas.id);
      if (st && st.dragging) {
        st.dragging = false;
        canvas.style.cursor = "grab";
      }
    });

    canvas.addEventListener("mousemove", (e) => {
      const st = panRegistry.get(canvas.id);
      if (!st) return;
      if (st.dragging && st.totalLen) {
        const dx = e.clientX - st.startX;
        if (Math.abs(dx) >= 4) {
          st.moved = true;
          hideTooltipFor(canvas);
        }
        const rect = canvas.getBoundingClientRect();
        const plotW = Math.max(120, rect.width - 82);
        const shift = Math.round(dx / (plotW / Math.max(10, Math.min(st.viewCount, st.totalLen))));
        const minEnd = Math.min(st.totalLen, Math.max(10, Math.min(st.viewCount, st.totalLen)));
        st.viewEnd = Math.max(minEnd, Math.min(st.totalLen, st.startEnd - shift));
        if (st.renderFn) st.renderFn();
        return;
      }
      showHover(e.clientX, e.clientY, false);
    });

    canvas.addEventListener("mouseleave", () => {
      const st = panRegistry.get(canvas.id);
      if (st) st.hoverKey = null;
      hideTooltipFor(canvas);
    });

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const st = getState();
      if (!st.totalLen) return;
      const curVC = st.viewCount || st.defaultViewCount || st.totalLen;
      const stepDelta = Math.max(5, Math.round(curVC * 0.12));
      const delta = e.deltaY > 0 ? stepDelta : -stepDelta;
      const maxVC = Math.max(st.totalLen, st.defaultViewCount || 24);
      st.viewCount = Math.max(10, Math.min(maxVC, curVC + delta));
      st.userZoomed = true;
      if (st.viewEnd === null) st.viewEnd = st.totalLen;
      const minEnd = Math.min(st.totalLen, st.viewCount);
      st.viewEnd = Math.max(minEnd, Math.min(st.totalLen, st.viewEnd));
      hideTooltipFor(canvas);
      if (st.renderFn) st.renderFn();
    }, { passive: false });

    canvas.addEventListener("touchstart", (e) => {
      const st = getState();
      if (e.touches.length === 1) {
        st.dragging = true;
        st.moved = false;
        st.pinchStartDist = 0;
        st.startX = e.touches[0].clientX;
        st.startY = e.touches[0].clientY;
        st.startEnd = st.viewEnd ?? st.totalLen;
      } else if (e.touches.length === 2) {
        e.preventDefault();
        st.dragging = false;
        st.moved = true;
        hideTooltipFor(canvas);
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        st.pinchStartDist = Math.hypot(dx, dy);
        st.pinchStartCount = st.viewCount || st.totalLen || 60;
      }
    }, { passive: false });
    canvas.addEventListener("touchmove", (e) => {
      const st = panRegistry.get(canvas.id);
      if (!st || !st.totalLen) return;
      if (e.touches.length === 1 && st.dragging) {
        const dx = e.touches[0].clientX - st.startX;
        const dy = e.touches[0].clientY - st.startY;
        if (Math.hypot(dx, dy) >= 8) {
          st.moved = true;
          hideTooltipFor(canvas);
        }
        if (st.moved && Math.abs(dx) >= Math.abs(dy)) {
          e.preventDefault();
          const rect = canvas.getBoundingClientRect();
          const axisW = rect.width < 420 ? 58 : 74;
          const plotW = Math.max(120, rect.width - 10 - axisW);
          const shift = Math.round(dx / (plotW / Math.max(10, Math.min(st.viewCount, st.totalLen))));
          const minEnd = Math.min(st.totalLen, Math.max(10, Math.min(st.viewCount, st.totalLen)));
          st.viewEnd = Math.max(minEnd, Math.min(st.totalLen, st.startEnd - shift));
          if (st.renderFn) st.renderFn();
        }
      } else if (e.touches.length === 2 && st.pinchStartDist > 0) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          const ratio = st.pinchStartDist / dist;
          const maxVC = Math.max(st.totalLen, st.defaultViewCount || 24);
          st.viewCount = Math.max(10, Math.min(maxVC, Math.round(st.pinchStartCount * ratio)));
          st.userZoomed = true;
          if (st.viewEnd === null) st.viewEnd = st.totalLen;
          const minEnd = Math.min(st.totalLen, st.viewCount);
          st.viewEnd = Math.max(minEnd, Math.min(st.totalLen, st.viewEnd));
          if (st.renderFn) st.renderFn();
        }
      }
    }, { passive: false });
    canvas.addEventListener("touchend", (e) => {
      const st = panRegistry.get(canvas.id);
      if (st && e.touches.length === 0) {
        if (!st.moved && e.changedTouches && e.changedTouches.length > 0) {
          showHover(e.changedTouches[0].clientX, e.changedTouches[0].clientY, true);
        }
        st.dragging = false;
        st.moved = false;
        st.pinchStartDist = 0;
      }
    });
  }

  function panActiveCharts(deltaRatio) {
    panRegistry.forEach((st) => {
      if (!st.totalLen) return;
      const step = Math.max(3, Math.round(Math.min(st.viewCount, st.totalLen) * deltaRatio));
      const cur = st.viewEnd ?? st.totalLen;
      const minEnd = Math.min(st.totalLen, Math.min(st.viewCount, st.totalLen));
      st.viewEnd = Math.max(minEnd, Math.min(st.totalLen, cur + step));
      if (st.renderFn) st.renderFn();
    });
  }

  const TARGET_BAR_STEP_PX = 8.2;
  function getDefaultViewCount(plotW, futureSlots = 0) {
    const total = Math.round(Math.max(240, plotW) / TARGET_BAR_STEP_PX);
    return Math.max(24, Math.min(140, total - futureSlots));
  }

  function resetAllPans() {
    panRegistry.forEach((st) => {
      st.userZoomed = false;
      st.viewCount = st.defaultViewCount || st.totalLen || null;
      st.viewEnd = st.totalLen || null;
      if (st.renderFn) st.renderFn();
    });
  }

  function setupCanvas(canvas, height = 360) {
    if (!canvas || !canvas.parentElement) return null;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(240, Math.floor(rect.width));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    return { ctx, width, height };
  }

  function parseWeightImportText(rawText) {
    const lines = rawText.trim().split(/\r?\n/);
    const entries = [];
    if (rawText.trim().startsWith("[")) {
      const arr = JSON.parse(rawText);
      arr.forEach((item) => {
        const date = item.date || item.DATE || item.dt;
        const w = parseFloat(item.weight ?? item.weightKg ?? item.kg ?? item.value);
        if (date && !Number.isNaN(w) && w > 20 && w < 250) {
          entries.push({ date: String(date).slice(0, 10), weightKg: w });
        }
      });
      return entries;
    }

    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      const dateMatch = trimmed.match(/(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})/);
      if (!dateMatch) return;
      const dateStr = `${dateMatch[1]}-${dateMatch[2].padStart(2, "0")}-${dateMatch[3].padStart(2, "0")}`;
      const rest = trimmed.replace(dateMatch[0], "");
      const numMatch = rest.match(/(\d{2,3}(?:\.\d{1,2})?)/);
      if (numMatch) {
        const w = parseFloat(numMatch[1]);
        if (w > 20 && w < 250) entries.push({ date: dateStr, weightKg: w });
      }
    });
    return entries;
  }

  function buildCombinedWeightSeries(state) {
    const map = new Map();
    (state.externalWeightHistory || []).forEach((item) => {
      if (item.date && item.weightKg > 0) map.set(item.date, Number(item.weightKg));
    });
    state.dailyRecords.forEach((r) => {
      const w = r.actuals?.healthcare?.weightKg;
      if (w && w > 0) map.set(r.date, Number(w));
    });
    Object.values(state.partialRecords || {}).forEach((p) => {
      const w = p.actuals?.healthcare?.weightKg;
      if (w && w > 0) map.set(p.date, Number(w));
    });
    return Array.from(map.entries())
      .map(([date, value]) => ({ date, value }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function fmtLocalDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function aggregateSeries(series, tf) {
    if (!series.length) return [];
    const sorted = series.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (tf === "D") {
      return sorted.map((pt, idx) => {
        const open = idx === 0 ? pt.value : sorted[idx - 1].value;
        const close = pt.value;
        return { date: pt.date, endDate: pt.date, open, high: Math.max(open, close), low: Math.min(open, close), close };
      });
    }

    // 주봉(W: 일~토) / 월봉(M: 1일~말일): 전봉 종가를 섞지 않고 해당 기간 원본 실측치로 비중첩 OHLC 직접 집계
    const groups = new Map();
    sorted.forEach((pt) => {
      let key = String(pt.date).slice(0, 7);
      if (tf === "W") {
        const d = new Date(pt.date + "T09:00:00");
        const sunday = new Date(d);
        sunday.setDate(d.getDate() - d.getDay());
        key = fmtLocalDate(sunday);
      }
      if (!groups.has(key)) {
        groups.set(key, [pt]);
      } else {
        groups.get(key).push(pt);
      }
    });

    return Array.from(groups.values()).map((pts) => {
      const vals = pts.map((p) => Number(p.value));
      return {
        date: pts[0].date,
        endDate: pts[pts.length - 1].date,
        open: vals[0],
        high: Math.max(...vals),
        low: Math.min(...vals),
        close: vals[vals.length - 1]
      };
    });
  }

  function calcSMA(vals, period) {
    return vals.map((_, i) => {
      if (i < period - 1) return null;
      let s = 0;
      for (let j = i - period + 1; j <= i; j++) s += vals[j];
      return s / period;
    });
  }

  function calcBB(closes, period = 20, mult = 2) {
    const upper = [];
    const lower = [];
    for (let i = 0; i < closes.length; i++) {
      if (i < period - 1) { upper.push(null); lower.push(null); continue; }
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) sum += closes[j];
      const mean = sum / period;
      let sq = 0;
      for (let j = i - period + 1; j <= i; j++) sq += (closes[j] - mean) ** 2;
      const std = Math.sqrt(sq / period);
      upper.push(mean + mult * std);
      lower.push(mean - mult * std);
    }
    return { upper, lower };
  }

  function calcIchimoku(bars, futureSlots) {
    const total = bars.length + futureSlots;
    const span1 = new Array(total).fill(null);
    const span2 = new Array(total).fill(null);
    const shift = Math.min(26, Math.max(6, Math.floor(bars.length * 0.25)));

    function mid(endIdx, lookback) {
      const startIdx = Math.max(0, endIdx - lookback + 1);
      let hi = -Infinity;
      let lo = Infinity;
      for (let k = startIdx; k <= endIdx; k++) {
        if (bars[k].high > hi) hi = bars[k].high;
        if (bars[k].low < lo) lo = bars[k].low;
      }
      return (hi + lo) / 2;
    }

    for (let i = 0; i < bars.length; i++) {
      if (i >= 8) {
        const s1 = (mid(i, 9) + mid(i, Math.min(26, i + 1))) / 2;
        const s2 = mid(i, Math.min(52, i + 1));
        const target = i + shift;
        if (target < total) {
          span1[target] = s1;
          span2[target] = s2;
        }
      }
    }
    return { span1, span2 };
  }

  function drawLineSlice(ctx, series, startIdx, endIdx, xAtLocal, yAt, color, width = 1.4) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    let started = false;
    for (let g = startIdx; g < endIdx; g++) {
      const v = series[g];
      if (v === null || v === undefined || Number.isNaN(v)) { started = false; continue; }
      const x = xAtLocal(g - startIdx);
      const y = yAt(v);
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /**
   * 체중 / Net Zero / 주식 변동용 차트:
   * - 일간(D): 실선 + 이동평균선(5/21/55/120) (+ BB/일목 선택 가능)
   * - 주간(W)/월간(M): OHLC 캔들 + 지표 (거래량·RSI 제외)
   * - 좌우 드래그 팬 & 휠 확대/축소 지원
   */
  function drawIndicatorChart(canvas, series, opts = {}) {
    if (!canvas) return;
    const render = () => drawIndicatorChart(canvas, series, opts);
    attachPanHandlers(canvas, render);

    const tf = opts.tf || "D";
    const unit = opts.unit || "";
    const decimals = opts.decimals ?? 1;
    const goalLine = opts.goalLine ?? null;
    const indicators = opts.indicators || { ma: true, bb: true, ichimoku: true };
    const bars = aggregateSeries(series, tf);

    const setup = setupCanvas(canvas, opts.height || 380);
    if (!setup) return;
    const { ctx, width, height } = setup;

    if (!bars.length) {
      ctx.fillStyle = "#64748b";
      ctx.font = "700 13px 'Paperlogy', sans-serif";
      ctx.fillText("표시할 데이터가 없습니다.", 20, 40);
      return;
    }

    const padLeft = 8;
    const axisW = width < 420 ? 58 : 74;
    const plotW = width - padLeft - axisW;
    const axisX = padLeft + plotW;
    const topY = 26;
    const plotH = height - topY - 24;

    const latestFutureSlots = tf !== "D" ? (tf === "W" ? 4 : 2) : (indicators.ichimoku ? 8 : 0);
    const defaultVC = getDefaultViewCount(plotW, latestFutureSlots);

    if (!panRegistry.has(canvas.id)) {
      panRegistry.set(canvas.id, { viewCount: defaultVC, defaultViewCount: defaultVC, userZoomed: false, lastTf: tf, viewEnd: bars.length, totalLen: bars.length, dragging: false, startX: 0, startEnd: 0, renderFn: render });
    }
    const pst = panRegistry.get(canvas.id);
    pst.renderFn = render;
    pst.defaultViewCount = defaultVC;
    if (pst.lastTf !== tf) {
      pst.lastTf = tf;
      pst.userZoomed = false;
      pst.totalLen = bars.length;
      pst.viewCount = defaultVC;
      pst.viewEnd = bars.length;
    } else if (pst.totalLen !== bars.length) {
      pst.totalLen = bars.length;
      if (!pst.userZoomed) pst.viewCount = defaultVC;
      pst.viewEnd = bars.length;
    } else if (!pst.userZoomed) {
      pst.viewCount = defaultVC;
    }

    const activeVC = pst.viewCount || defaultVC;
    const endIdx = Math.min(bars.length, Math.max(1, pst.viewEnd || bars.length));
    const visCount = Math.min(endIdx, activeVC);
    const startIdx = Math.max(0, endIdx - visCount);
    const visibleBars = bars.slice(startIdx, endIdx);
    const isAtLatest = endIdx === bars.length;
    const futureSlots = isAtLatest ? latestFutureSlots : 0;
    const slotCapacity = Math.max(visibleBars.length, activeVC);
    const leftPadSlots = Math.max(0, slotCapacity - visibleBars.length);
    const totalSlots = slotCapacity + futureSlots;

    const closes = bars.map((b) => b.close);
    const ma5 = calcSMA(closes, 5);
    const ma21 = calcSMA(closes, 21);
    const ma55 = calcSMA(closes, 55);
    const ma120 = calcSMA(closes, 120);
    const bb = calcBB(closes, 20, 2);
    const ichi = calcIchimoku(bars, 26);

    let minV = Infinity;
    let maxV = -Infinity;
    let hiLocal = 0;
    let loLocal = 0;

    visibleBars.forEach((b, li) => {
      const hiVal = tf === "D" ? b.close : b.high;
      const loVal = tf === "D" ? b.close : b.low;
      if (hiVal > maxV) { maxV = hiVal; hiLocal = li; }
      if (loVal < minV) { minV = loVal; loLocal = li; }
    });
    if (indicators.bb) {
      for (let g = startIdx; g < endIdx; g++) {
        if (bb.upper[g] !== null) maxV = Math.max(maxV, bb.upper[g]);
        if (bb.lower[g] !== null) minV = Math.min(minV, bb.lower[g]);
      }
    }
    if (indicators.ichimoku) {
      for (let g = startIdx; g < endIdx + futureSlots; g++) {
        if (ichi.span1[g] != null) { maxV = Math.max(maxV, ichi.span1[g]); minV = Math.min(minV, ichi.span1[g]); }
        if (ichi.span2[g] != null) { maxV = Math.max(maxV, ichi.span2[g]); minV = Math.min(minV, ichi.span2[g]); }
      }
    }
    if (goalLine !== null) {
      maxV = Math.max(maxV, goalLine);
      minV = Math.min(minV, goalLine);
    }

    const span = Math.max(1e-3, maxV - minV);
    minV -= span * 0.1;
    maxV += span * 0.1;

    const step = plotW / Math.max(1, totalSlots);
    const xAtLocal = (li) => padLeft + step * (leftPadSlots + li) + step / 2;
    const yAt = (v) => topY + ((maxV - v) / (maxV - minV)) * plotH;
    const candleW = Math.max(3, Math.min(18, step * 0.58));

    ctx.strokeStyle = "#dde3ec";
    ctx.beginPath();
    ctx.moveTo(axisX, 0);
    ctx.lineTo(axisX, height);
    ctx.stroke();

    ctx.font = "700 10.5px 'Paperlogy', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 5; i++) {
      const val = minV + ((maxV - minV) * i) / 5;
      const y = yAt(val);
      ctx.strokeStyle = "#eef2f6";
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(axisX, y);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.fillText(decimals === 0 ? Math.round(val).toLocaleString() : val.toFixed(decimals), width - 6, y);
    }

    const stride = Math.max(1, Math.ceil(visibleBars.length / 5));
    visibleBars.forEach((b, li) => {
      if (li % stride === 0 || li === visibleBars.length - 1) {
        const x = xAtLocal(li);
        ctx.strokeStyle = "#eef2f6";
        ctx.beginPath();
        ctx.moveTo(x, topY);
        ctx.lineTo(x, topY + plotH);
        ctx.stroke();
        ctx.fillStyle = "#64748b";
        ctx.textAlign = "center";
        ctx.fillText(b.date.slice(2).replace(/-/g, "."), x, height - 10);
      }
    });

    if (goalLine !== null) {
      const gy = yAt(goalLine);
      ctx.save();
      ctx.strokeStyle = "#10b981";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padLeft, gy);
      ctx.lineTo(axisX, gy);
      ctx.stroke();
      ctx.fillStyle = "#059669";
      ctx.textAlign = "left";
      ctx.fillText(`목표 ${goalLine}${unit}`, padLeft + 4, gy - 8);
      ctx.restore();
    }

    if (indicators.ichimoku) {
      const { span1, span2 } = ichi;
      const maxG = Math.min(span1.length - 1, endIdx + futureSlots - 1);
      for (let g = startIdx; g < maxG; g++) {
        if (span1[g] == null || span2[g] == null || span1[g + 1] == null || span2[g + 1] == null) continue;
        const avg1 = (span1[g] + span1[g + 1]) / 2;
        const avg2 = (span2[g] + span2[g + 1]) / 2;
        ctx.fillStyle = avg1 >= avg2 ? "rgba(229, 77, 87, 0.20)" : "rgba(74, 144, 226, 0.22)";
        ctx.beginPath();
        ctx.moveTo(xAtLocal(g - startIdx), yAt(span1[g]));
        ctx.lineTo(xAtLocal(g + 1 - startIdx), yAt(span1[g + 1]));
        ctx.lineTo(xAtLocal(g + 1 - startIdx), yAt(span2[g + 1]));
        ctx.lineTo(xAtLocal(g - startIdx), yAt(span2[g]));
        ctx.closePath();
        ctx.fill();
      }
      drawLineSlice(ctx, span1, startIdx, endIdx + futureSlots, xAtLocal, yAt, COLORS.span1, 1);
      drawLineSlice(ctx, span2, startIdx, endIdx + futureSlots, xAtLocal, yAt, COLORS.span2, 1);
    }

    if (indicators.bb) {
      drawLineSlice(ctx, bb.upper, startIdx, endIdx, xAtLocal, yAt, COLORS.bbUpper, 1.1);
      drawLineSlice(ctx, bb.lower, startIdx, endIdx, xAtLocal, yAt, COLORS.bbLower, 1.1);
    }

    // 일간(D)이면 실선 + 이평선, 주/월이면 캔들 + 이평선
    if (tf === "D") {
      drawLineSlice(ctx, closes, startIdx, endIdx, xAtLocal, yAt, "#94a3b8", 1.5);
    } else {
      visibleBars.forEach((b, li) => {
        const cx = xAtLocal(li);
        const color = b.close >= b.open ? COLORS.up : COLORS.down;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, yAt(b.high));
        ctx.lineTo(cx, yAt(b.low));
        ctx.stroke();
        const yO = yAt(b.open);
        const yC = yAt(b.close);
        ctx.fillStyle = color;
        ctx.fillRect(cx - candleW / 2, Math.min(yO, yC), candleW, Math.max(2, Math.abs(yO - yC)));
      });
    }

    if (indicators.ma) {
      drawLineSlice(ctx, ma120, startIdx, endIdx, xAtLocal, yAt, COLORS.ma120, 1.25);
      drawLineSlice(ctx, ma55, startIdx, endIdx, xAtLocal, yAt, COLORS.ma55, 1.25);
      drawLineSlice(ctx, ma21, startIdx, endIdx, xAtLocal, yAt, COLORS.ma21, 1.45);
      drawLineSlice(ctx, ma5, startIdx, endIdx, xAtLocal, yAt, COLORS.ma5, 1.8);
    }

    const fmt = (v) => (decimals === 0 ? Math.round(v).toLocaleString() : v.toFixed(decimals));
    const latest = visibleBars[visibleBars.length - 1];
    const hiBar = visibleBars[hiLocal];
    const loBar = visibleBars[loLocal];
    if (hiBar) {
      const hv = tf === "D" ? hiBar.close : hiBar.high;
      const hx = xAtLocal(hiLocal);
      ctx.fillStyle = "#c92a2a";
      ctx.textAlign = hx > axisX - 140 ? "right" : "left";
      ctx.fillText(`→ ${fmt(hv)}${unit} (${hiBar.date.slice(2).replace(/-/g, ".")})`, hx, Math.max(topY + 10, yAt(hv) - 8));
    }
    if (loBar) {
      const lv = tf === "D" ? loBar.close : loBar.low;
      const lx = xAtLocal(loLocal);
      ctx.fillStyle = "#1d4ed8";
      ctx.textAlign = lx < 150 ? "left" : "right";
      ctx.fillText(`${fmt(lv)}${unit} (${loBar.date.slice(2).replace(/-/g, ".")}) ←`, lx, Math.min(topY + plotH - 8, yAt(lv) + 12));
    }

    const ly = yAt(latest.close);
    ctx.fillStyle = latest.close >= latest.open ? COLORS.up : COLORS.down;
    ctx.fillRect(axisX + 2, ly - 10, axisW - 5, 20);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "right";
    ctx.fillText(`${fmt(latest.close)}${unit}`, width - 7, ly);

    ctx.textAlign = "left";
    const legends = [
      { t: tf === "D" ? "- 실선" : "- 캔들", c: "#475569", on: true },
      { t: "- 5", c: COLORS.ma5, on: indicators.ma },
      { t: "- 21", c: COLORS.ma21, on: indicators.ma },
      { t: "- 55", c: COLORS.ma55, on: indicators.ma },
      { t: "- 120", c: COLORS.ma120, on: indicators.ma },
      { t: "- BB(20,2)", c: COLORS.bbUpper, on: indicators.bb },
      { t: "- 일목구름", c: COLORS.span1, on: indicators.ichimoku }
    ];
    let lxPos = padLeft;
    legends.forEach((lg) => {
      ctx.fillStyle = lg.on ? lg.c : "#cbd5e1";
      ctx.fillText(lg.t, lxPos, 12);
      lxPos += ctx.measureText(lg.t).width + 8;
    });

    pst.tooltipFn = (x) => {
      if (x < padLeft || x > padLeft + plotW) return null;
      const li = Math.floor((x - padLeft) / step) - leftPadSlots;
      if (li < 0 || li >= visibleBars.length) return null;
      const b = visibleBars[li];
      const gi = startIdx + li;
      const ma5v = ma5[gi];
      const ma21v = ma21[gi];
      const rows = tf === "D"
        ? `<div class="tt-row"><span>수치</span><strong>${fmt(b.close)}${unit}</strong></div>`
        : `<div class="tt-row"><span>시 / 고</span><span>${fmt(b.open)} / ${fmt(b.high)}${unit}</span></div>
           <div class="tt-row"><span>저 / 종</span><strong>${fmt(b.low)} / ${fmt(b.close)}${unit}</strong></div>`;
      const titleDate = tf !== "D" && b.endDate && b.endDate !== b.date ? `${b.date} ~ ${b.endDate}` : b.date;
      return {
        key: `ind-${b.date}`,
        html: `<div class="tt-title">${titleDate}</div>${rows}
          ${ma5v !== null ? `<div class="tt-row"><span>MA5</span><span>${fmt(ma5v)}${unit}</span></div>` : ""}
          ${ma21v !== null ? `<div class="tt-row"><span>MA21</span><span>${fmt(ma21v)}${unit}</span></div>` : ""}`
      };
    };
  }

  /**
   * 순공시간 / 공부량 / 운동 볼륨용 깔끔한 막대 + 이동평균 꺾은선 차트 (일/주/월 + 좌우 팬 지원)
   */
  function drawBarLineChart(canvas, series, opts = {}) {
    if (!canvas) return;
    const render = () => drawBarLineChart(canvas, series, opts);
    attachPanHandlers(canvas, render);

    const tf = opts.tf || "D";
    const unit = opts.unit || "";
    const decimals = opts.decimals ?? 1;
    const goalLine = opts.goalLine ?? null;
    const barColor = opts.barColor || "#93c5fd";
    const lineColor = opts.lineColor || "#2563eb";

    // 일/주/월 합산 집계
    let grouped = series.slice();
    if (tf !== "D") {
      const m = new Map();
      series.forEach((pt) => {
        let key = pt.date.slice(0, 7);
        if (tf === "W") {
          const d = new Date(pt.date + "T09:00:00");
          const sun = new Date(d);
          sun.setDate(d.getDate() - d.getDay());
          key = fmtLocalDate(sun);
        }
        m.set(key, (m.get(key) || 0) + pt.value);
      });
      grouped = Array.from(m.entries()).map(([date, value]) => ({ date, value }));
    }

    const setup = setupCanvas(canvas, opts.height || 300);
    if (!setup) return;
    const { ctx, width, height } = setup;
    if (!grouped.length) return;

    const pad = { l: 48, r: 16, t: 24, b: 26 };
    const plotW = width - pad.l - pad.r;
    const plotH = height - pad.t - pad.b;
    const defaultVC = getDefaultViewCount(plotW, 0);

    if (!panRegistry.has(canvas.id)) {
      panRegistry.set(canvas.id, { viewCount: defaultVC, defaultViewCount: defaultVC, userZoomed: false, lastTf: tf, viewEnd: grouped.length, totalLen: grouped.length, dragging: false, startX: 0, startEnd: 0, renderFn: render });
    }
    const pst = panRegistry.get(canvas.id);
    pst.renderFn = render;
    pst.defaultViewCount = defaultVC;
    if (pst.lastTf !== tf) {
      pst.lastTf = tf;
      pst.userZoomed = false;
      pst.totalLen = grouped.length;
      pst.viewCount = defaultVC;
      pst.viewEnd = grouped.length;
    } else if (pst.totalLen !== grouped.length) {
      pst.totalLen = grouped.length;
      if (!pst.userZoomed) pst.viewCount = defaultVC;
      pst.viewEnd = grouped.length;
    } else if (!pst.userZoomed) {
      pst.viewCount = defaultVC;
    }

    const activeVC = pst.viewCount || defaultVC;
    const endIdx = Math.min(grouped.length, Math.max(1, pst.viewEnd || grouped.length));
    const visCount = Math.min(endIdx, activeVC);
    const startIdx = Math.max(0, endIdx - visCount);
    const vis = grouped.slice(startIdx, endIdx);

    const vals = grouped.map((g) => g.value);
    const ma5 = calcSMA(vals, 5);

    const maxV = Math.max(goalLine || 1, ...vis.map((v) => v.value), 1) * 1.15;
    const slotCapacity = Math.max(vis.length, activeVC);
    const leftPadSlots = Math.max(0, slotCapacity - vis.length);
    const step = plotW / Math.max(1, slotCapacity);
    const barW = Math.max(3, Math.min(18, step * 0.58));
    const yAt = (v) => pad.t + ((maxV - v) / maxV) * plotH;

    ctx.font = "700 10.5px 'Paperlogy', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const v = (maxV * i) / 4;
      const y = yAt(v);
      ctx.strokeStyle = "#eef2f6";
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + plotW, y);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.fillText(decimals === 0 ? Math.round(v).toLocaleString() : v.toFixed(decimals), pad.l - 6, y);
    }

    if (goalLine !== null && tf === "D") {
      const gy = yAt(goalLine);
      ctx.save();
      ctx.strokeStyle = "#f59e0b";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.l, gy);
      ctx.lineTo(pad.l + plotW, gy);
      ctx.stroke();
      ctx.restore();
    }

    const stride = Math.max(1, Math.ceil(vis.length / 6));
    vis.forEach((pt, li) => {
      const cx = pad.l + step * (leftPadSlots + li) + step / 2;
      const yTop = yAt(pt.value);
      ctx.fillStyle = barColor;
      ctx.fillRect(cx - barW / 2, yTop, barW, pad.t + plotH - yTop);
      if (li % stride === 0 || li === vis.length - 1) {
        ctx.fillStyle = "#64748b";
        ctx.textAlign = "center";
        ctx.fillText(pt.date.slice(2).replace(/-/g, "."), cx, height - 10);
      }
    });

    // 5기간 이동평균 꺾은선
    drawLineSlice(ctx, ma5, startIdx, endIdx, (li) => pad.l + step * (leftPadSlots + li) + step / 2, yAt, lineColor, 2.0);

    const latest = vis[vis.length - 1];
    const fmt = (v) => (decimals === 0 ? Math.round(v).toLocaleString() : v.toFixed(decimals));
    ctx.textAlign = "left";
    ctx.fillStyle = "#1e293b";
    ctx.fillText(`최근: ${fmt(latest.value)}${unit} (선: 5기간 이동평균)`, pad.l, 11);

    pst.tooltipFn = (x) => {
      if (x < pad.l || x > pad.l + plotW) return null;
      const li = Math.floor((x - pad.l) / step) - leftPadSlots;
      if (li < 0 || li >= vis.length) return null;
      const pt = vis[li];
      const gi = startIdx + li;
      const mv = ma5[gi];
      return {
        key: `bl-${pt.date}`,
        html: `<div class="tt-title">${pt.date}${tf === "W" ? " 주" : tf === "M" ? " 월" : ""}</div>
          <div class="tt-row"><span>실적</span><strong>${fmt(pt.value)}${unit}</strong></div>
          ${mv !== null ? `<div class="tt-row"><span>5기간 평균</span><span>${fmt(mv)}${unit}</span></div>` : ""}
          ${goalLine !== null && tf === "D" ? `<div class="tt-row"><span>목표선</span><span>${fmt(goalLine)}${unit}</span></div>` : ""}`
      };
    };
  }

  /**
   * 인바디 3종 차트 (골격근량, 체지방률, 체지방량 + 4주 평균선 · 좌우 팬/줌 지원)
   */
  function drawInbodyLineChart(canvas, inbodyList, fieldKey, label, unit, lineColor) {
    if (!canvas) return;
    const render = () => drawInbodyLineChart(canvas, inbodyList, fieldKey, label, unit, lineColor);
    attachPanHandlers(canvas, render);

    const setup = setupCanvas(canvas, 210);
    if (!setup) return;
    const { ctx, width, height } = setup;
    if (!inbodyList || !inbodyList.length) return;

    if (!panRegistry.has(canvas.id)) {
      panRegistry.set(canvas.id, { viewCount: inbodyList.length, viewEnd: inbodyList.length, totalLen: inbodyList.length, dragging: false, startX: 0, startEnd: 0, renderFn: render });
    }
    const pst = panRegistry.get(canvas.id);
    pst.renderFn = render;
    if (pst.totalLen !== inbodyList.length) {
      pst.totalLen = inbodyList.length;
      pst.viewCount = inbodyList.length;
      pst.viewEnd = inbodyList.length;
    }

    const endIdx = Math.min(inbodyList.length, Math.max(1, pst.viewEnd || inbodyList.length));
    const visCount = Math.min(endIdx, pst.viewCount || inbodyList.length);
    const startIdx = Math.max(0, endIdx - visCount);

    const vals = inbodyList.map((d) => Number(d[fieldKey] || 0));
    const ma4w = vals.map((_, i) => {
      const s = Math.max(0, i - 3);
      const sl = vals.slice(s, i + 1);
      return sl.reduce((a, b) => a + b, 0) / sl.length;
    });

    const visVals = vals.slice(startIdx, endIdx);
    const visMa = ma4w.slice(startIdx, endIdx);
    const minV = Math.min(...visVals, ...visMa) - 0.5;
    const maxV = Math.max(...visVals, ...visMa) + 0.5;
    const pad = { l: 42, r: 58, t: 22, b: 24 };
    const plotW = width - pad.l - pad.r;
    const plotH = height - pad.t - pad.b;

    const xAtLocal = (li) => pad.l + (visVals.length === 1 ? plotW / 2 : (li / (visVals.length - 1)) * plotW);
    const yAt = (v) => pad.t + ((maxV - v) / (maxV - minV)) * plotH;

    ctx.font = "700 10.5px 'Paperlogy', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 3; i++) {
      const v = minV + ((maxV - minV) * i) / 3;
      const y = yAt(v);
      ctx.strokeStyle = "#eef2f6";
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + plotW, y);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.fillText(v.toFixed(1), pad.l - 6, y);
    }

    drawLineSlice(ctx, vals, startIdx, endIdx, xAtLocal, yAt, lineColor, 1.8);
    drawLineSlice(ctx, ma4w, startIdx, endIdx, xAtLocal, yAt, "#f59e0b", 2.0);

    const stride = Math.max(1, Math.ceil(visVals.length / 4));
    visVals.forEach((v, li) => {
      const gi = startIdx + li;
      if (visVals.length <= 24 || li === visVals.length - 1) {
        ctx.fillStyle = lineColor;
        ctx.beginPath();
        ctx.arc(xAtLocal(li), yAt(v), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (li % stride === 0 || li === visVals.length - 1) {
        ctx.fillStyle = "#64748b";
        ctx.textAlign = "center";
        ctx.fillText(inbodyList[gi].date.slice(2).replace(/-/g, "."), xAtLocal(li), height - 10);
      }
    });

    ctx.textAlign = "left";
    ctx.fillStyle = "#1e293b";
    const latest = visVals[visVals.length - 1];
    const latestMa = visMa[visMa.length - 1];
    ctx.font = "700 11px 'Paperlogy', sans-serif";
    ctx.fillText(`${label} (4주평균 ${latestMa.toFixed(2)})`, pad.l, 11);

    // 마지막 점 우측에 현재 체성분 수치 강조 (선 색상 · Paperlogy 9)
    const lastX = xAtLocal(visVals.length - 1);
    const lastY = yAt(latest);
    ctx.fillStyle = lineColor;
    ctx.beginPath();
    ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "900 12px 'Paperlogy', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`${latest.toFixed(1)}${unit}`, lastX + 7, lastY);

    pst.tooltipFn = (x) => {
      if (x < pad.l - 8 || x > pad.l + plotW + 12) return null;
      let bestLi = 0;
      let bestD = Infinity;
      for (let li = 0; li < visVals.length; li++) {
        const d = Math.abs(x - xAtLocal(li));
        if (d < bestD) { bestD = d; bestLi = li; }
      }
      const gi = startIdx + bestLi;
      const item = inbodyList[gi];
      const val = visVals[bestLi];
      const ma = visMa[bestLi];
      return {
        key: `ib-${item.date}`,
        html: `<div class="tt-title">${item.date}</div>
          <div class="tt-row"><span>${label}</span><strong>${val.toFixed(1)}${unit}</strong></div>
          <div class="tt-row"><span>4주 평균</span><span>${ma.toFixed(2)}${unit}</span></div>`
      };
    };
  }

  /**
   * 경영지원: 월간 수면패턴 (좌측 일자 DD 표기 + 우측 수면시간에서 'h' 제거 + 호버/탭 툴팁)
   */
  function drawMonthlySleepHeatmap(canvas, state, yearMonth) {
    if (!canvas) return;
    attachTooltipOnlyHandlers(canvas);
    const [yStr, mStr] = yearMonth.split("-");
    const year = parseInt(yStr, 10);
    const month = parseInt(mStr, 10);
    const daysInMonth = new Date(year, month, 0).getDate();

    const rowH = 11;
    const pad = { l: 28, r: 30, t: 20, b: 8 };
    const totalH = pad.t + daysInMonth * rowH + pad.b;

    const setup = setupCanvas(canvas, totalH);
    if (!setup) return;
    const { ctx, width } = setup;

    const recMap = new Map();
    state.dailyRecords.forEach((r) => recMap.set(r.date, r));
    Object.values(state.partialRecords || {}).forEach((p) => recMap.set(p.date, p));

    const plotW = width - pad.l - pad.r;
    const colW = plotW / 48;

    ctx.font = "700 10px 'Paperlogy', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    for (let h = 0; h < 24; h += 2) {
      const hourLabel = ((h + 1) % 24 || 24);
      ctx.fillText(`${hourLabel}`, pad.l + h * 2 * colW + colW, 14);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const rec = recMap.get(dStr);
      const y = pad.t + (day - 1) * rowH;

      ctx.fillStyle = "#475569";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(String(day).padStart(2, "0"), pad.l - 5, y + rowH / 2);

      const slots = rec?.actuals?.infra?.sleepSlots || [];
      const totalMin = rec?.actuals?.infra?.totalSleepMinutes || 0;

      for (let col = 0; col < 48; col++) {
        const x = pad.l + col * colW;
        const active = !!slots[col];
        ctx.fillStyle = active ? (totalMin < 240 ? "#e5404b" : "#2563eb") : "#f1f5f9";
        ctx.fillRect(x + 0.5, y + 1, Math.max(1, colW - 1), rowH - 2);
      }

      if (rec) {
        ctx.fillStyle = totalMin < 240 ? "#e5404b" : "#1e293b";
        ctx.textAlign = "left";
        ctx.fillText(`${(totalMin / 60).toFixed(1)}`, pad.l + plotW + 5, y + rowH / 2);
      }
    }

    const st = panRegistry.get(canvas.id);
    if (st) {
      st.tooltipFn = (_x, y) => {
        if (y < pad.t || y > pad.t + daysInMonth * rowH) return null;
        const day = Math.floor((y - pad.t) / rowH) + 1;
        if (day < 1 || day > daysInMonth) return null;
        const dStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const rec = recMap.get(dStr);
        if (!rec) {
          return { key: `sl-${dStr}`, html: `<div class="tt-title">${dStr}</div><div class="tt-row"><span>수면 기록</span><span>미입력</span></div>` };
        }
        const totalMin = rec?.actuals?.infra?.totalSleepMinutes || 0;
        const reg = rec?.actuals?.infra?.regularityScore;
        const slots = rec?.actuals?.infra?.sleepSlots || [];
        const activeIdx = slots.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
        const fmtSlot = (idx) => `${Math.floor(idx / 2) + 1}:${idx % 2 ? "30" : "00"}`;
        const rangeTxt = activeIdx.length ? `${fmtSlot(activeIdx[0])}~${fmtSlot(activeIdx[activeIdx.length - 1] + 1)}` : "-";
        return {
          key: `sl-${dStr}`,
          html: `<div class="tt-title">${dStr}</div>
            <div class="tt-row"><span>총 수면</span><strong>${(totalMin / 60).toFixed(1)}h</strong></div>
            <div class="tt-row"><span>구간</span><span>${rangeTxt}</span></div>
            <div class="tt-row"><span>규칙성</span><span>${reg != null ? `${Number(reg).toFixed(1)}점` : "-"}</span></div>`
        };
      };
    }
  }

  /**
   * 경영지원: 매출 / 영업이익 / 당기순이익 이중 시계열 도트 차트
   * - 주황 실원 + 실선: 확정 실적 (공시 완료)
   * - 흰색 빈원 + 점선: D-1 증권가 컨센서스 추정치 (내부 미공시 수치 미포함)
   */
  function drawInfraEarningsChart(canvas, items, metricLabel) {
    if (!canvas) return;
    attachTooltipOnlyHandlers(canvas);
    const setup = setupCanvas(canvas, 300);
    if (!setup) return;
    const { ctx, width, height } = setup;
    if (!items || !items.length) return;

    const normalized = items.map((it) => {
      if ("actual" in it || "consensus" in it) return it;
      return { label: it.label, actual: it.isEstimate ? null : it.value, consensus: it.isEstimate ? it.value : null };
    });

    const allVals = [];
    normalized.forEach((d) => {
      if (d.actual !== null && d.actual !== undefined) allVals.push(Number(d.actual));
      if (d.consensus !== null && d.consensus !== undefined) allVals.push(Number(d.consensus));
    });
    if (!allVals.length) return;

    const minVal = Math.min(0, ...allVals);
    const maxVal = Math.max(...allVals, 10000000);
    const span = Math.max(10000000, maxVal - minVal);
    const yMin = minVal - span * 0.14;
    const yMax = maxVal + span * 0.22;

    const pad = { l: 56, r: 24, t: 28, b: 30 };
    const plotW = width - pad.l - pad.r;
    const plotH = height - pad.t - pad.b;
    const xAt = (i) => pad.l + (normalized.length === 1 ? plotW / 2 : (i / (normalized.length - 1)) * plotW);
    const yAt = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * plotH;

    // 범례 (상단 우측)
    ctx.font = "700 10.5px 'Paperlogy', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f97316";
    ctx.beginPath(); ctx.arc(pad.l + 4, 12, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1e293b";
    ctx.fillText("확정 실적", pad.l + 13, 12);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(pad.l + 78, 12, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#475569";
    ctx.fillText("D-1 컨센서스", pad.l + 87, 12);

    // 가로 눈금선 (n.nn억 표기)
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const v = yMin + ((yMax - yMin) * i) / 4;
      const y = yAt(v);
      ctx.strokeStyle = "#eef2f6";
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + plotW, y);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.fillText(fmtEok(v), pad.l - 6, y);
    }

    // D-1 컨센서스 점선 연결
    ctx.save();
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    let startedC = false;
    normalized.forEach((it, i) => {
      if (it.consensus === null || it.consensus === undefined) { startedC = false; return; }
      const x = xAt(i);
      const y = yAt(it.consensus);
      if (!startedC) { ctx.moveTo(x, y); startedC = true; }
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // 확정 실적 주황 실선 연결
    ctx.save();
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    let startedA = false;
    normalized.forEach((it, i) => {
      if (it.actual === null || it.actual === undefined) { startedA = false; return; }
      const x = xAt(i);
      const y = yAt(it.actual);
      if (!startedA) { ctx.moveTo(x, y); startedA = true; }
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.restore();

    // 도트 & X축 라벨
    normalized.forEach((it, i) => {
      const x = xAt(i);
      if (it.consensus !== null && it.consensus !== undefined) {
        const yc = yAt(it.consensus);
        ctx.beginPath();
        ctx.arc(x, yc, 6, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = "#64748b";
        ctx.stroke();
      }
      if (it.actual !== null && it.actual !== undefined) {
        const ya = yAt(it.actual);
        ctx.beginPath();
        ctx.arc(x, ya, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = "#f97316";
        ctx.fill();
      }
      ctx.fillStyle = "#64748b";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(it.label, x, height - 18);
    });

    const st = panRegistry.get(canvas.id);
    if (st) {
      st.tooltipFn = (x) => {
        let bestI = 0;
        let bestD = Infinity;
        for (let i = 0; i < normalized.length; i++) {
          const d = Math.abs(x - xAt(i));
          if (d < bestD) { bestD = d; bestI = i; }
        }
        if (bestD > Math.max(40, plotW / Math.max(2, normalized.length))) return null;
        const it = normalized[bestI];
        const hasA = it.actual !== null && it.actual !== undefined;
        const hasC = it.consensus !== null && it.consensus !== undefined;
        const diffPct = hasA && hasC && Math.abs(it.consensus) > 0
          ? (((it.actual - it.consensus) / Math.abs(it.consensus)) * 100).toFixed(1)
          : null;
        return {
          key: `ie-${it.label}-${metricLabel}`,
          html: `<div class="tt-title">${it.label} · ${metricLabel}</div>
            <div class="tt-row"><span>확정 실적</span><strong style="color:#f97316;">${hasA ? fmtEok(it.actual) : "미발표"}</strong></div>
            <div class="tt-row"><span>컨센서스</span><strong>${hasC ? fmtEok(it.consensus) : "-"}</strong></div>
            ${diffPct !== null ? `<div class="tt-row"><span>괴리율</span><strong class="${Number(diffPct) >= 0 ? "text-up" : "text-down"}">${Number(diffPct) >= 0 ? "+" : ""}${diffPct}%</strong></div>` : ""}`
        };
      };
    }
  }

  /**
   * 탄·단·지 누적 막대 차트 (탄수화물/단백질/지방 g + 호버/터치 툴팁 kcal 비율 표시)
   */
  function drawMacroStackedChart(canvas, series, opts = {}) {
    if (!canvas) return;
    const render = () => drawMacroStackedChart(canvas, series, opts);
    attachPanHandlers(canvas, render);

    const tf = opts.tf || "D";
    const height = opts.height || 340;
    const prep = setupCanvas(canvas, height);
    if (!prep) return;
    const { ctx, width } = prep;

    let grouped = (series || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (tf !== "D" && grouped.length) {
      const m = new Map();
      grouped.forEach((pt) => {
        let key = String(pt.date).slice(0, 7);
        if (tf === "W") {
          const d = new Date(pt.date + "T09:00:00");
          const sun = new Date(d);
          sun.setDate(d.getDate() - d.getDay());
          key = fmtLocalDate(sun);
        }
        if (!m.has(key)) m.set(key, { date: key, carbG: 0, proteinG: 0, fatG: 0, n: 0 });
        const acc = m.get(key);
        acc.carbG += Number(pt.carbG || 0);
        acc.proteinG += Number(pt.proteinG || 0);
        acc.fatG += Number(pt.fatG || 0);
        acc.n += 1;
      });
      grouped = Array.from(m.values()).map((a) => ({
        date: a.date,
        carbG: a.carbG / Math.max(1, a.n),
        proteinG: a.proteinG / Math.max(1, a.n),
        fatG: a.fatG / Math.max(1, a.n)
      }));
    }

    const pst = panRegistry.get(canvas.id) || {};
    if (!grouped.length) {
      ctx.fillStyle = "#64748b";
      ctx.font = "12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("유효한 식단 기록이 없습니다.", width / 2, height / 2);
      pst.tooltipFn = null;
      return;
    }

    const pad = { l: 44, r: 16, t: 30, b: 36 };
    const plotW = width - pad.l - pad.r;
    const plotH = height - pad.t - pad.b;
    const defaultVC = getDefaultViewCount(plotW, 0);
    const totalLen = grouped.length;
    pst.defaultViewCount = defaultVC;
    if (pst.lastTf !== tf) {
      pst.lastTf = tf;
      pst.userZoomed = false;
      pst.totalLen = totalLen;
      pst.viewCount = defaultVC;
      pst.viewEnd = totalLen;
    } else if (pst.totalLen !== totalLen) {
      pst.totalLen = totalLen;
      if (!pst.userZoomed) pst.viewCount = defaultVC;
      pst.viewEnd = totalLen;
    } else if (!pst.userZoomed || !pst.viewCount) {
      pst.viewCount = defaultVC;
    }
    const activeVC = pst.viewCount || defaultVC;
    const endIdx = Math.min(totalLen, Math.max(1, pst.viewEnd || totalLen));
    const visCount = Math.min(endIdx, activeVC);
    const startIdx = Math.max(0, endIdx - visCount);
    const vis = grouped.slice(startIdx, endIdx);
    pst.viewEnd = endIdx;
    panRegistry.set(canvas.id, pst);

    const maxSum = Math.max(100, ...vis.map((p) => (p.carbG || 0) + (p.proteinG || 0) + (p.fatG || 0))) * 1.12;
    const yAt = (v) => pad.t + plotH - (v / maxSum) * plotH;
    const slotCapacity = Math.max(vis.length, activeVC);
    const leftPadSlots = Math.max(0, slotCapacity - vis.length);
    const step = plotW / Math.max(1, slotCapacity);
    const barW = Math.max(3, Math.min(20, step * 0.62));

    // 범례
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "left";
    const items = [
      { label: "탄수화물", col: "#3b82f6" },
      { label: "단백질", col: "#10b981" },
      { label: "지방", col: "#f59e0b" }
    ];
    let lx = pad.l;
    items.forEach((it) => {
      ctx.fillStyle = it.col;
      ctx.fillRect(lx, 8, 9, 9);
      ctx.fillStyle = "#334155";
      ctx.fillText(it.label, lx + 13, 16);
      lx += ctx.measureText(it.label).width + 26;
    });

    // 가로 눈금
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.font = "10px sans-serif";
    ctx.textAlign = "right";
    for (let k = 0; k <= 4; k++) {
      const val = (maxSum * k) / 4;
      const y = yAt(val);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(width - pad.r, y);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.fillText(`${Math.round(val)}g`, pad.l - 6, y + 3);
    }

    // 누적 막대
    const xLabelStep = Math.max(1, Math.ceil(vis.length / 8));
    vis.forEach((pt, i) => {
      const cx = pad.l + step * (leftPadSlots + i) + step / 2;
      const x = cx - barW / 2;
      const c = Math.max(0, Number(pt.carbG || 0));
      const p = Math.max(0, Number(pt.proteinG || 0));
      const f = Math.max(0, Number(pt.fatG || 0));
      const y0 = yAt(0);
      const yC = yAt(c);
      const yCP = yAt(c + p);
      const yCPF = yAt(c + p + f);

      ctx.fillStyle = "#3b82f6";
      ctx.fillRect(x, yC, barW, Math.max(0, y0 - yC));
      ctx.fillStyle = "#10b981";
      ctx.fillRect(x, yCP, barW, Math.max(0, yC - yCP));
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(x, yCPF, barW, Math.max(0, yCP - yCPF));

      if (i % xLabelStep === 0 || i === vis.length - 1) {
        ctx.fillStyle = "#64748b";
        ctx.textAlign = "center";
        ctx.font = "10px sans-serif";
        const lbl = tf === "M" ? pt.date.slice(2) : pt.date.slice(5);
        ctx.fillText(lbl, cx, height - 14);
      }
    });

    pst.tooltipFn = (x) => {
      if (x < pad.l || x > pad.l + plotW) return null;
      const li = Math.floor((x - pad.l) / step) - leftPadSlots;
      if (li < 0 || li >= vis.length) return null;
      const pt = vis[li];
      const c = Number(pt.carbG || 0);
      const p = Number(pt.proteinG || 0);
      const f = Number(pt.fatG || 0);
      const cal = Math.max(1, c * 4 + p * 4 + f * 9);
      const cp = Math.round(((c * 4) / cal) * 100);
      const pp = Math.round(((p * 4) / cal) * 100);
      const fp = Math.max(0, 100 - cp - pp);
      return {
        key: `mac-${pt.date}`,
        html: `<div class="tt-title">${pt.date}${tf === "W" ? " 주 평균" : tf === "M" ? " 월 평균" : ""}</div>
          <div class="tt-row"><span style="color:#3b82f6;">탄수화물</span><strong>${Math.round(c)}g (${cp}%)</strong></div>
          <div class="tt-row"><span style="color:#10b981;">단백질</span><strong>${Math.round(p)}g (${pp}%)</strong></div>
          <div class="tt-row"><span style="color:#f59e0b;">지방</span><strong>${Math.round(f)}g (${fp}%)</strong></div>
          <div class="tt-row"><span>환산 열량</span><strong>${Math.round(cal).toLocaleString()} kcal</strong></div>`
      };
    };
  }

  const INBODY_FIELD_GROUPS = [
    {
      title: "체성분",
      fields: [
        { key: "waterL", id: "rep-ib-waterL", label: "체수분", unit: "L", dec: 1, goodDir: "up" },
        { key: "proteinKg", id: "rep-ib-proteinKg", label: "단백질", unit: "kg", dec: 1, goodDir: "up" },
        { key: "mineralKg", id: "rep-ib-mineralKg", label: "무기질", unit: "kg", dec: 2, goodDir: "up" },
        { key: "softLeanKg", id: "rep-ib-softLeanKg", label: "근육량", unit: "kg", dec: 1, goodDir: "up" },
        { key: "ffmKg", id: "rep-ib-ffmKg", label: "제지방량", unit: "kg", dec: 1, goodDir: "up" },
        { key: "muscleKg", id: "rep-ib-muscle", label: "골격근량", unit: "kg", dec: 1, goodDir: "up" },
        { key: "fatKg", id: "rep-ib-fatkg", label: "체지방량", unit: "kg", dec: 1, goodDir: "down" },
        { key: "fatPct", id: "rep-ib-fatpct", label: "체지방률", unit: "%", dec: 1, goodDir: "down" }
      ]
    },
    {
      title: "부위별 근육",
      fields: [
        { key: "segMuscleLA", id: "rep-ib-segMuscleLA", label: "상체좌", unit: "kg", dec: 2, goodDir: "up" },
        { key: "segMuscleRA", id: "rep-ib-segMuscleRA", label: "상체우", unit: "kg", dec: 2, goodDir: "up" },
        { key: "segMuscleTR", id: "rep-ib-segMuscleTR", label: "몸통", unit: "kg", dec: 2, goodDir: "up" },
        { key: "segMuscleLL", id: "rep-ib-segMuscleLL", label: "하체좌", unit: "kg", dec: 2, goodDir: "up" },
        { key: "segMuscleRL", id: "rep-ib-segMuscleRL", label: "하체우", unit: "kg", dec: 2, goodDir: "up" }
      ]
    },
    {
      title: "부위별 체지방",
      fields: [
        { key: "segFatLA", id: "rep-ib-segFatLA", label: "상체좌", unit: "kg", dec: 2, goodDir: "down" },
        { key: "segFatRA", id: "rep-ib-segFatRA", label: "상체우", unit: "kg", dec: 2, goodDir: "down" },
        { key: "segFatTR", id: "rep-ib-segFatTR", label: "몸통", unit: "kg", dec: 2, goodDir: "down" },
        { key: "segFatLL", id: "rep-ib-segFatLL", label: "하체좌", unit: "kg", dec: 2, goodDir: "down" },
        { key: "segFatRL", id: "rep-ib-segFatRL", label: "하체우", unit: "kg", dec: 2, goodDir: "down" }
      ]
    },
    {
      title: "비만 · 연구",
      fields: [
        { key: "whr", id: "rep-ib-whr", label: "복부지방률", unit: "", dec: 2, goodDir: "down" },
        { key: "visceralLevel", id: "rep-ib-visceralLevel", label: "내장지방 레벨", unit: "", dec: 0, goodDir: "down" },
        { key: "smi", id: "rep-ib-smi", label: "SMI", unit: "", dec: 1, goodDir: "up" }
      ]
    }
  ];
  const INBODY_FIELDS = INBODY_FIELD_GROUPS.reduce((acc, g) => acc.concat(g.fields), []);

  function computeInbodyWeightCheck(obj) {
    if (!obj || typeof obj !== "object") return null;
    const ffm = Number(obj.ffmKg);
    const fat = Number(obj.fatKg);
    if (Number.isFinite(ffm) && ffm > 0 && Number.isFinite(fat) && fat > 0) {
      return { value: Number((ffm + fat).toFixed(1)), basis: "제지방+체지방" };
    }
    const w = Number(obj.waterL);
    const p = Number(obj.proteinKg);
    const m = Number(obj.mineralKg);
    if (Number.isFinite(w) && w > 0 && Number.isFinite(p) && p > 0 && Number.isFinite(m) && m > 0 && Number.isFinite(fat) && fat > 0) {
      return { value: Number((w + p + m + fat).toFixed(1)), basis: "4성분 합" };
    }
    return null;
  }

  function detectInbodyAnomalies(cur, prev) {
    const flags = [];
    if (!cur || !prev) return flags;
    const dOf = (key) => {
      const cv = Number(cur[key]);
      const pv = Number(prev[key]);
      if (cur[key] === null || cur[key] === undefined || cur[key] === "" || prev[key] === null || prev[key] === undefined || prev[key] === "") return null;
      if (!Number.isFinite(cv) || !Number.isFinite(pv)) return null;
      return cv - pv;
    };
    const warnKeys = new Set();
    const dLL = dOf("segMuscleLL");
    const dRL = dOf("segMuscleRL");
    if ((dLL !== null && dLL < -0.01) || (dRL !== null && dRL < -0.01)) {
      if (dLL !== null && dLL < -0.01) warnKeys.add("segMuscleLL");
      if (dRL !== null && dRL < -0.01) warnKeys.add("segMuscleRL");
      flags.push({ key: "lowerMuscle", label: "하체 근육 감소", keys: ["segMuscleLL", "segMuscleRL"] });
    }
    const dFatTR = dOf("segFatTR");
    if (dFatTR !== null && dFatTR > 0.01) {
      warnKeys.add("segFatTR");
      flags.push({ key: "trunkFat", label: "몸통 체지방 증가", keys: ["segFatTR"] });
    }
    const dWhr = dOf("whr");
    const dVisc = dOf("visceralLevel");
    if ((dWhr !== null && dWhr > 0.005) || (dVisc !== null && dVisc > 0)) {
      if (dWhr !== null && dWhr > 0.005) warnKeys.add("whr");
      if (dVisc !== null && dVisc > 0) warnKeys.add("visceralLevel");
      flags.push({ key: "visceral", label: "복부·내장지방 상승", keys: ["whr", "visceralLevel"] });
    }
    const dSmi = dOf("smi");
    if (dSmi !== null && dSmi < -0.01) {
      warnKeys.add("smi");
      flags.push({ key: "smi", label: "SMI 하락", keys: ["smi"] });
    }
    return { flags, warnKeys };
  }

  function renderInbodyDetailHtml(cur, prev, opts) {
    if (!cur) return "";
    const showHeader = !(opts && opts.compact);
    const showSegBars = Boolean(opts && opts.showSegmentBars);
    const highlightAnomalies = Boolean(opts && opts.highlightAnomalies);
    const wc = computeInbodyWeightCheck(cur);
    const anom = highlightAnomalies ? detectInbodyAnomalies(cur, prev) : { flags: [], warnKeys: new Set() };
    const fmtVal = (v, f) => (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v)))
      ? `${Number(v).toFixed(f.dec)}${f.unit}`
      : "-";
    const fmtDelta = (cVal, pVal, f) => {
      if (cVal === undefined || cVal === null || pVal === undefined || pVal === null) return "";
      const cn = Number(cVal);
      const pn = Number(pVal);
      if (!Number.isFinite(cn) || !Number.isFinite(pn)) return "";
      const d = cn - pn;
      if (Math.abs(d) < 0.001) return `<span class="ib-delta is-flat tabular">0</span>`;
      const isGood = f.goodDir === "up" ? d > 0 : d < 0;
      const sign = d > 0 ? "+" : "";
      const unitTxt = f.unit === "%" ? "%p" : f.unit;
      return `<span class="ib-delta ${isGood ? "is-good" : "is-warn"} tabular">${sign}${d.toFixed(f.dec)}${unitTxt}</span>`;
    };
    const groupsHtml = INBODY_FIELD_GROUPS.map((g) => {
      const isSegGroup = showSegBars && (g.title === "부위별 근육" || g.title === "부위별 체지방");
      const segMax = isSegGroup
        ? Math.max(0.01, ...g.fields.map((f) => Number(cur[f.key]) || 0))
        : 0;
      const cells = g.fields.map((f) => {
        const isWarn = anom.warnKeys.has(f.key);
        const barPct = isSegGroup && Number.isFinite(Number(cur[f.key])) && Number(cur[f.key]) > 0
          ? Math.max(4, Math.min(100, (Number(cur[f.key]) / segMax) * 100))
          : 0;
        const barFillCls = g.title === "부위별 근육" ? "is-muscle" : "is-fat";
        const segBarHtml = isSegGroup
          ? `<div class="ib-seg-track"><div class="ib-seg-fill ${barFillCls} ${isWarn ? "is-warn" : ""}" style="width:${barPct.toFixed(1)}%;"></div></div>`
          : "";
        return `
          <div class="ib-detail-cell ${isWarn ? "is-anomaly-warn" : ""}">
            <span class="ib-detail-label">${f.label}</span>
            <strong class="ib-detail-val tabular">${fmtVal(cur[f.key], f)}</strong>
            ${fmtDelta(cur[f.key], prev ? prev[f.key] : null, f)}
            ${segBarHtml}
          </div>`;
      }).join("");
      return `
        <div class="ib-detail-group">
          <div class="ib-detail-group-title">${g.title}</div>
          <div class="ib-detail-grid">${cells}</div>
        </div>`;
    }).join("");
    const anomHtml = highlightAnomalies && anom.flags.length
      ? `<div class="ib-anomaly-strip">${anom.flags.map((fl) => `<span class="badge badge-down">${fl.label}</span>`).join("")}</div>`
      : "";
    const headHtml = showHeader ? `
      <div class="ib-detail-head">
        <strong>최신 세부 수치 (${cur.date || "-"}${prev && prev.date ? ` · 대비 ${prev.date}` : ""})</strong>
        ${wc ? `<span class="badge badge-neutral tabular">검산 ${wc.value.toFixed(1)}kg (${wc.basis})</span>` : ""}
      </div>` : "";
    return `<div class="ib-detail-wrap">${headHtml}${anomHtml}${groupsHtml}</div>`;
  }

  function renderInbodyDetailTable(containerEl, inbodyList) {
    if (!containerEl) return;
    const sorted = (Array.isArray(inbodyList) ? inbodyList : []).slice().filter((x) => x && x.date).sort((a, b) => a.date.localeCompare(b.date));
    if (!sorted.length) {
      containerEl.innerHTML = "";
      return;
    }
    const cur = sorted[sorted.length - 1];
    const prev = sorted.length >= 2 ? sorted[sorted.length - 2] : null;
    containerEl.innerHTML = renderInbodyDetailHtml(cur, prev, { compact: false, showSegmentBars: true, highlightAnomalies: true });
  }

  // ── Phase 11: Healthcare Intelligence (pure derivation, zero new appState schema) ──
  function addDaysIso(dateStr, delta) {
    const d = new Date(`${dateStr}T12:00:00`);
    d.setDate(d.getDate() + delta);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function collectMergedDailyMap(state) {
    const map = {};
    const apply = (r) => {
      if (!r || !r.date || !r.actuals) return;
      map[r.date] = r;
    };
    (state && Array.isArray(state.dailyRecords) ? state.dailyRecords : []).forEach(apply);
    Object.values((state && state.partialRecords) || {}).forEach((p) => {
      if (p && p.date && !map[p.date]) apply(p);
    });
    if (state && state.activeDraft && state.activeDraft.date && !map[state.activeDraft.date]) {
      const k = Number(state.activeDraft.actuals?.healthcare?.kcal || 0);
      const pr = Number(state.activeDraft.actuals?.healthcare?.proteinG || 0);
      const vol = Number(state.activeDraft.actuals?.healthcare?.volumeKg || 0);
      if (k > 0 || pr > 0 || vol > 0) apply(state.activeDraft);
    }
    return map;
  }

  function computeInbodyBacktestAndCalorie(state) {
    const ibSorted = ((state && Array.isArray(state.inbodySeries)) ? state.inbodySeries : [])
      .filter((x) => x && x.date)
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));
    const dayMap = collectMergedDailyMap(state);
    const curTargetKcal = Math.max(1800, Number(state?.weeklyGuidance?.healthcare?.targetKcal || 2600));
    const curTargetProt = Math.max(135, Number(state?.weeklyGuidance?.healthcare?.targetProteinG || 138));
    const estTdeeBase = 2350;
    const pairs = [];

    for (let i = 1; i < ibSorted.length; i++) {
      const prev = ibSorted[i - 1];
      const cur = ibSorted[i];
      const dMs = new Date(`${cur.date}T12:00:00`) - new Date(`${prev.date}T12:00:00`);
      const days = Math.max(1, Math.round(dMs / 86400000));
      const inRange = Object.values(dayMap).filter((r) => r.date > prev.date && r.date <= cur.date && Number(r.actuals?.healthcare?.kcal || 0) > 0);
      const avgKcal = inRange.length ? inRange.reduce((s, r) => s + Number(r.actuals.healthcare.kcal || 0), 0) / inRange.length : curTargetKcal;
      const avgProt = inRange.length ? inRange.reduce((s, r) => s + Number(r.actuals.healthcare.proteinG || 0), 0) / inRange.length : curTargetProt;
      const resolveValidWeightKg = (rec) => {
        const directW = Number(rec.weightKg);
        if (Number.isFinite(directW) && directW >= 30) return directW;
        const chk = Number(computeInbodyWeightCheck(rec)?.value);
        if (Number.isFinite(chk) && chk >= 30) return chk;
        const ffm = Number(rec.ffmKg);
        const fat = Number(rec.fatKg);
        if (Number.isFinite(ffm) && ffm > 20 && Number.isFinite(fat) && fat > 0) return ffm + fat;
        const fatPct = Number(rec.fatPct);
        if (Number.isFinite(fat) && fat > 0 && Number.isFinite(fatPct) && fatPct >= 3 && fatPct <= 60) {
          return fat / (fatPct / 100);
        }
        const mus = Number(rec.muscleKg);
        if (Number.isFinite(mus) && mus > 15 && Number.isFinite(fat) && fat > 0) return mus + fat + 24;
        return null;
      };
      const prevW = resolveValidWeightKg(prev);
      const curW = resolveValidWeightKg(cur);
      if (prevW === null || curW === null) continue;
      const actualDeltaKg = Number((curW - prevW).toFixed(2));
      const actualFatDeltaKg = Number(((Number(cur.fatKg) || 0) - (Number(prev.fatKg) || 0)).toFixed(2));
      const predDeltaKg = Number((((avgKcal - estTdeeBase) * days) / 7700).toFixed(2));
      const absErrKg = Number(Math.abs(predDeltaKg - actualDeltaKg).toFixed(2));
      pairs.push({
        label: cur.date.slice(5),
        date: cur.date,
        days,
        avgKcal: Math.round(avgKcal),
        avgProt: Math.round(avgProt),
        actualDeltaKg,
        actualFatDeltaKg,
        predDeltaKg,
        absErrKg
      });
    }

    const recentPairs = pairs.slice(-8);
    const sampleWeeks = recentPairs.length;
    const isInitialMode = sampleWeeks < 4;
    const maeKg = sampleWeeks ? Number((recentPairs.reduce((s, p) => s + p.absErrKg, 0) / sampleWeeks).toFixed(2)) : null;

    // Weekly calorie recommendation clamped strictly to [-150, +150], >= 1800 kcal, protein >= 135g
    let rawDeltaKcal = 0;
    if (sampleWeeks > 0) {
      const last = recentPairs[recentPairs.length - 1];
      if (last.actualFatDeltaKg > 0.35) rawDeltaKcal = -150;
      else if (last.actualFatDeltaKg > 0.15) rawDeltaKcal = -100;
      else if (last.actualFatDeltaKg < -0.25 && last.actualDeltaKg < -0.2) rawDeltaKcal = 150;
      else if (last.actualDeltaKg < -0.05) rawDeltaKcal = 75;
    }
    const clampedDeltaKcal = Math.max(-150, Math.min(150, Math.round(rawDeltaKcal)));
    const recommendedKcal = Math.max(1800, curTargetKcal + clampedDeltaKcal);
    const recommendedProtG = Math.max(135, Math.round(curTargetProt));

    return {
      sampleWeeks,
      isInitialMode,
      maeKg,
      pairs: recentPairs,
      currentTargetKcal: curTargetKcal,
      rawDeltaKcal,
      clampedDeltaKcal,
      recommendedKcal,
      recommendedProtG
    };
  }

  function computePrevDayNutritionDeficit(state, todayStr) {
    const tStr = todayStr || (window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : new Date().toISOString().slice(0, 10));
    const prevDate = addDaysIso(tStr, -1);
    const dayMap = collectMergedDailyMap(state);
    const isDeficitDay = (r) => {
      if (!r || !r.actuals || !r.actuals.healthcare) return { tracked: false, deficit: false, kcal: 0, prot: 0 };
      const kcal = Number(r.actuals.healthcare.kcal || 0);
      const prot = Number(r.actuals.healthcare.proteinG || 0);
      const workedOut = Number(r.actuals.healthcare.volumeKg || 0) > 0;
      const tracked = kcal > 0 || prot > 0 || workedOut;
      if (!tracked) return { tracked: false, deficit: false, kcal, prot };
      const deficit = (kcal > 0 && kcal < 1800) || (prot < 120 && (kcal > 0 || workedOut));
      return { tracked: true, deficit, kcal: Math.round(kcal), prot: Math.round(prot) };
    };
    const prevRes = isDeficitDay(dayMap[prevDate]);
    let weeklyDeficitDays = 0;
    let totalTrackedDays = 0;
    for (let i = 1; i <= 7; i++) {
      const ds = addDaysIso(tStr, -i);
      const res = isDeficitDay(dayMap[ds]);
      if (res.tracked) {
        totalTrackedDays++;
        if (res.deficit) weeklyDeficitDays++;
      }
    }
    return {
      prevDate,
      isDeficit: prevRes.deficit,
      trackedPrev: prevRes.tracked,
      prevKcal: prevRes.kcal,
      prevProteinG: prevRes.prot,
      weeklyDeficitDays,
      totalTrackedDays
    };
  }

  function computeWeeklyBig3Missing(state, todayStr) {
    const tStr = todayStr || (window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : new Date().toISOString().slice(0, 10));
    const dObj = new Date(`${tStr}T12:00:00`);
    const sunStart = addDaysIso(tStr, -dObj.getDay());
    const history = (state && state.workout && Array.isArray(state.workout.history)) ? state.workout.history : [];
    const done = { bench: false, latpulldown: false, squat: false };
    const matchesBig3 = (exName) => {
      const n = String(exName || "").toLowerCase().replace(/\s+/g, " ");
      if (n.includes("bench press") || n.includes("벤치프레스") || n.includes("벤치 프레스")) {
        if (!n.includes("incline") && !n.includes("decline") && !n.includes("dumbbell") && !n.includes("인클라인") && !n.includes("디클라인") && !n.includes("덤벨")) {
          return "bench";
        }
      }
      if ((n.includes("lat pull") && n.includes("down")) || n.includes("랫풀다운") || n.includes("랫 풀 다운")) {
        if (!n.includes("one arm") && !n.includes("one-arm") && !n.includes("single arm") && !n.includes("원암") && !n.includes("한팔") && !n.includes("arm pull down")) {
          return "latpulldown";
        }
      }
      if (n.includes("barbell squat") || n.includes("back squat") || n.includes("바벨 스쿼트") || n.includes("바벨스쿼트") || (n.includes("스쿼트") && !n.includes("불가리안") && !n.includes("스플릿") && !n.includes("고블릿"))) {
        if (!n.includes("bulgarian") && !n.includes("split") && !n.includes("goblet") && !n.includes("hack")) {
          return "squat";
        }
      }
      return null;
    };
    history.forEach((sess) => {
      if (!sess || !sess.date || sess.date < sunStart || sess.date > tStr) return;
      (Array.isArray(sess.exercises) ? sess.exercises : []).forEach((ex) => {
        const key = matchesBig3(ex?.name);
        if (!key) return;
        const hasValidSet = (Array.isArray(ex.sets) ? ex.sets : []).some((s) => s && s.done && !s.isWarmup && String(s.setType || "").toUpperCase() !== "W");
        if (hasValidSet) done[key] = true;
      });
    });
    return {
      weekStart: sunStart,
      items: [
        { key: "bench", label: "플랫 벤치", done: done.bench },
        { key: "latpulldown", label: "양측 랫풀다운", done: done.latpulldown },
        { key: "squat", label: "바벨 스쿼트", done: done.squat }
      ],
      missingCount: [done.bench, done.latpulldown, done.squat].filter((x) => !x).length
    };
  }

  function renderMaeSvg(pairs) {
    if (!pairs || !pairs.length) {
      return `<div class="hc-intel-empty">표본 수집 중</div>`;
    }
    const w = 320;
    const h = 86;
    const padL = 24;
    const padR = 12;
    const padT = 12;
    const padB = 20;
    const maxErr = Math.max(0.5, ...pairs.map((p) => Number(p.absErrKg) || 0));
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const barW = Math.max(10, Math.min(28, (plotW / pairs.length) * 0.6));
    const bars = pairs.map((p, idx) => {
      const cx = padL + ((idx + 0.5) / pairs.length) * plotW;
      const bh = Math.max(2, (Math.max(0, Number(p.absErrKg) || 0) / maxErr) * plotH);
      const y = padT + plotH - bh;
      return `
        <rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="rgba(140,0,39,0.78)" />
        <text x="${cx.toFixed(1)}" y="${(h - 5).toFixed(1)}" text-anchor="middle" font-size="9" fill="#64748b">${p.label}</text>`;
    }).join("");
    return `
      <svg class="hc-mae-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="인바디 예측 vs 실측 오차">
        <line x1="${padL}" y1="${padT + plotH}" x2="${w - padR}" y2="${padT + plotH}" stroke="#cbd5e1" stroke-width="1" />
        <text x="2" y="${padT + 8}" font-size="8.5" fill="#64748b">${maxErr.toFixed(1)}</text>
        <text x="2" y="${padT + plotH}" font-size="8.5" fill="#64748b">0</text>
        ${bars}
      </svg>`;
  }

  function renderHcIntel(containerEl, state) {
    if (!containerEl) return;
    const todayStr = window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : new Date().toISOString().slice(0, 10);
    const bt = computeInbodyBacktestAndCalorie(state);
    const def = computePrevDayNutritionDeficit(state, todayStr);
    const b3 = computeWeeklyBig3Missing(state, todayStr);
    const deltaSign = bt.clampedDeltaKcal > 0 ? "+" : "";
    containerEl.innerHTML = `
      <div class="hc-intel-grid">
        <div class="card hc-intel-card">
          <div class="card-header" style="margin-bottom:8px;">
            <h3 class="card-title" style="font-size:14px;">인바디 예측 백테스트</h3>
            <span class="badge ${bt.isInitialMode ? "badge-neutral" : "badge-up"} tabular">${bt.isInitialMode ? `초기 보정 모드 (표본 ${bt.sampleWeeks}주)` : `MAE ${bt.maeKg !== null ? bt.maeKg.toFixed(2) + "kg" : "-"}`}</span>
          </div>
          <div class="hc-intel-kpis tabular">
            <div><span>권장 열량</span><strong>${bt.recommendedKcal.toLocaleString()} kcal</strong></div>
            <div><span>조정 폭</span><strong>${deltaSign}${bt.clampedDeltaKcal} kcal</strong></div>
            <div><span>단백질 하한</span><strong>${bt.recommendedProtG} g</strong></div>
          </div>
          ${renderMaeSvg(bt.pairs)}
        </div>

        <div class="card hc-intel-card">
          <div class="card-header" style="margin-bottom:8px;">
            <h3 class="card-title" style="font-size:14px;">영양 결핍 · 3대 중량</h3>
            <span class="badge ${def.isDeficit ? "badge-down" : "badge-neutral"} tabular">주간 결핍 ${def.weeklyDeficitDays}/7일</span>
          </div>
          <div class="hc-deficit-box ${def.isDeficit ? "is-alert" : ""}">
            ${def.isDeficit
              ? `<span class="badge badge-down">전일 영양 결핍</span><strong class="tabular">P ${def.prevProteinG}g · ${def.prevKcal.toLocaleString()}kcal</strong>`
              : `<span class="badge badge-up">${def.trackedPrev ? "전일 양호" : "전일 미기록"}</span><strong class="tabular">${def.trackedPrev ? `P ${def.prevProteinG}g · ${def.prevKcal.toLocaleString()}kcal` : "-"}</strong>`
            }
          </div>
          <div class="hc-big3-row">
            ${b3.items.map((it) => `<span class="hc-big3-chip ${it.done ? "is-done" : "is-miss"}">${it.label} · ${it.done ? "완료" : "미수행"}</span>`).join("")}
          </div>
        </div>
      </div>`;
  }

  window.HSPC.HcAnalytics = {
    computeInbodyBacktestAndCalorie,
    computePrevDayNutritionDeficit,
    computeWeeklyBig3Missing,
    renderHcIntel
  };

  return {
    INBODY_FIELD_GROUPS,
    INBODY_FIELDS,
    computeInbodyWeightCheck,
    detectInbodyAnomalies,
    renderInbodyDetailHtml,
    renderInbodyDetailTable,
    parseWeightImportText,
    buildCombinedWeightSeries,
    drawIndicatorChart,
    drawBarLineChart,
    drawMacroStackedChart,
    drawInbodyLineChart,
    drawMonthlySleepHeatmap,
    drawInfraEarningsChart,
    panActiveCharts,
    resetAllPans
  };
})();
