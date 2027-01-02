/**
 * HSPC Corp. Mirae Asset Style Stock Chart with Pan & Zoom (Drag / Wheel / Touch / Buttons)
 */
window.HSPC = window.HSPC || {};

window.HSPC.Chart = (function () {
  const COLOR_UP = "#e5404b";
  const COLOR_DOWN = "#2e7cf6";
  const COLOR_BG = "#ffffff";
  const COLOR_GRID = "#eef2f6";
  const COLOR_BORDER = "#dde3ec";
  const COLOR_TEXT = "#64748b";
  const COLOR_TEXT_DARK = "#1e293b";

  const COLORS = {
    ma5: "#e68a00",
    ma21: "#2b7de9",
    ma55: "#2e8b57",
    ma120: "#0891b2",
    bbUpper: "#2563eb",
    bbLower: "#3f6212",
    span1: "#d94854",
    span2: "#2b7de9",
    rsi: "#e68a00",
    rsiSignal: "#3f6212"
  };

  const TARGET_BAR_STEP_PX = 8.2;

  function getFutureSlots(isAtLatest) {
    if (!isAtLatest) return 0;
    return state.timeframe === "5m" ? 4 : state.timeframe === "D" ? 12 : state.timeframe === "W" ? 3 : 1;
  }

  function getDefaultViewCount(plotW, futureSlots = 0) {
    const total = Math.round(Math.max(240, plotW) / TARGET_BAR_STEP_PX);
    return Math.max(24, Math.min(140, total - futureSlots));
  }

  function getCanvasPlotW() {
    if (!state.canvas) return 860;
    const parent = state.canvas.parentElement || state.canvas;
    const rect = parent.getBoundingClientRect();
    const width = Math.max(240, Math.floor(rect.width || 900));
    const padLeft = 8;
    const axisW = width < 420 ? 58 : 72;
    return Math.max(80, width - padLeft - axisW);
  }

  let state = {
    canvas: null,
    tooltip: null,
    rawRecords: [],
    previewBar: null,
    intradayBars: [],
    intradayPrevClose: null,
    timeframe: "D",
    indicators: { ma: true, bb: true, ichimoku: true },
    bars: [],
    computed: null,
    hoverIndex: -1,
    viewCount: null,
    viewEnd: 0, // rightmost visible bar index + 1
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    dragStartEnd: 0,
    pinchStartDist: 0,
    pinchStartCount: 100
  };

  function resolvePointerBar(clientX, clientY) {
    if (!state.canvas || !state.bars.length) return null;
    const rect = state.canvas.getBoundingClientRect();
    const padLeft = 8;
    const axisW = rect.width < 420 ? 58 : 72;
    const plotW = Math.max(80, rect.width - padLeft - axisW);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < padLeft || x > padLeft + plotW) return null;
    const { startIdx, leftPadSlots, totalSlots } = getWindowBounds(plotW);
    const step = plotW / Math.max(1, totalSlots);
    const localIdx = Math.floor((x - padLeft) / step) - leftPadSlots;
    const globalIdx = startIdx + localIdx;
    if (localIdx < 0 || globalIdx >= state.viewEnd || globalIdx < 0 || globalIdx >= state.bars.length) return null;
    return { globalIdx, x, y, width: rect.width };
  }

  function init(canvasEl, tooltipEl) {
    state.canvas = canvasEl;
    state.tooltip = tooltipEl;
    canvasEl.style.cursor = "grab";
    canvasEl.style.touchAction = "none";

    canvasEl.addEventListener("mousedown", (e) => {
      state.dragging = true;
      state.dragStartX = e.clientX;
      state.dragStartEnd = state.viewEnd;
      canvasEl.style.cursor = "grabbing";
    });

    window.addEventListener("mouseup", () => {
      if (state.dragging) {
        state.dragging = false;
        if (state.canvas) state.canvas.style.cursor = "grab";
      }
    });

    canvasEl.addEventListener("mousemove", (e) => {
      if (!state.bars.length) return;
      const rect = canvasEl.getBoundingClientRect();
      const padLeft = 8;
      const axisW = rect.width < 420 ? 58 : 72;
      const plotW = Math.max(80, rect.width - padLeft - axisW);

      if (state.dragging) {
        const dx = e.clientX - state.dragStartX;
        const activeVC = state.viewCount || getDefaultViewCount(plotW, getFutureSlots(true));
        const stepPx = plotW / Math.max(10, activeVC);
        const shiftBars = Math.round(dx / stepPx);
        setViewEnd(state.dragStartEnd - shiftBars);
        hideTooltip();
        return;
      }

      const hit = resolvePointerBar(e.clientX, e.clientY);
      if (!hit) {
        state.hoverIndex = -1;
        hideTooltip();
        draw();
        return;
      }
      state.hoverIndex = hit.globalIdx;
      showTooltip(hit.x, hit.y, state.bars[hit.globalIdx], hit.globalIdx, hit.width);
      draw();
    });

    canvasEl.addEventListener("mouseleave", () => {
      state.hoverIndex = -1;
      hideTooltip();
      draw();
    });

    canvasEl.addEventListener("wheel", (e) => {
      e.preventDefault();
      const plotW = getCanvasPlotW();
      const defaultVC = getDefaultViewCount(plotW, getFutureSlots(true));
      const curVC = state.viewCount || defaultVC;
      const stepDelta = Math.max(5, Math.round(curVC * 0.12));
      const delta = e.deltaY > 0 ? stepDelta : -stepDelta;
      const maxVC = Math.max(state.bars.length, defaultVC, 24);
      state.viewCount = Math.max(10, Math.min(maxVC, curVC + delta));
      setViewEnd(state.viewEnd);
    }, { passive: false });

    // 모바일 터치 스와이프(1손가락 이동) + 핀치 줌(2손가락 확대/축소) + 짧은 탭 툴팁
    canvasEl.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        state.dragging = true;
        state.dragMoved = false;
        state.pinchStartDist = 0;
        state.dragStartX = e.touches[0].clientX;
        state.dragStartY = e.touches[0].clientY;
        state.dragStartEnd = state.viewEnd;
      } else if (e.touches.length === 2) {
        e.preventDefault();
        state.dragging = false;
        state.dragMoved = true;
        hideTooltip();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        state.pinchStartDist = Math.hypot(dx, dy);
        state.pinchStartCount = state.viewCount || getDefaultViewCount(getCanvasPlotW(), getFutureSlots(true));
      }
    }, { passive: false });
    canvasEl.addEventListener("touchmove", (e) => {
      if (e.touches.length === 1 && state.dragging) {
        const dx = e.touches[0].clientX - state.dragStartX;
        const dy = e.touches[0].clientY - state.dragStartY;
        if (Math.hypot(dx, dy) >= 8) {
          state.dragMoved = true;
          hideTooltip();
          state.hoverIndex = -1;
        }
        if (state.dragMoved && Math.abs(dx) >= Math.abs(dy)) {
          e.preventDefault();
          const rect = canvasEl.getBoundingClientRect();
          const axisW = rect.width < 420 ? 58 : 72;
          const plotW = Math.max(120, rect.width - 8 - axisW);
          const activeVC = state.viewCount || getDefaultViewCount(plotW, getFutureSlots(true));
          const shiftBars = Math.round(dx / (plotW / Math.max(10, activeVC)));
          setViewEnd(state.dragStartEnd - shiftBars);
        }
      } else if (e.touches.length === 2 && state.pinchStartDist > 0) {
        e.preventDefault();
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          const ratio = state.pinchStartDist / dist;
          const nextCount = Math.round(state.pinchStartCount * ratio);
          const defaultVC = getDefaultViewCount(getCanvasPlotW(), getFutureSlots(true));
          const maxVC = Math.max(state.bars.length, defaultVC, 24);
          state.viewCount = Math.max(10, Math.min(maxVC, nextCount));
          setViewEnd(state.viewEnd);
        }
      }
    }, { passive: false });
    canvasEl.addEventListener("touchend", (e) => {
      if (e.touches.length === 0) {
        if (!state.dragMoved && e.changedTouches && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          const hit = resolvePointerBar(t.clientX, t.clientY);
          if (hit) {
            if (state.hoverIndex === hit.globalIdx && state.tooltip && state.tooltip.style.display === "block") {
              state.hoverIndex = -1;
              hideTooltip();
            } else {
              state.hoverIndex = hit.globalIdx;
              showTooltip(hit.x, hit.y, state.bars[hit.globalIdx], hit.globalIdx, hit.width);
            }
            draw();
          } else {
            state.hoverIndex = -1;
            hideTooltip();
            draw();
          }
        }
        state.dragging = false;
        state.dragMoved = false;
        state.pinchStartDist = 0;
      }
    });

    document.addEventListener("touchstart", (e) => {
      if (!state.canvas || !state.tooltip || state.tooltip.style.display !== "block") return;
      if (e.target !== state.canvas && !state.tooltip.contains(e.target)) {
        state.hoverIndex = -1;
        hideTooltip();
        draw();
      }
    }, { passive: true });

    window.addEventListener("resize", () => draw());
  }

  function setViewEnd(newEnd) {
    const activeVC = state.viewCount || getDefaultViewCount(getCanvasPlotW(), getFutureSlots(true));
    const minEnd = Math.min(state.bars.length, Math.max(8, Math.min(activeVC, state.bars.length)));
    state.viewEnd = Math.max(minEnd, Math.min(state.bars.length, newEnd));
    draw();
  }

  function panBy(deltaBars) {
    setViewEnd(state.viewEnd + deltaBars);
  }

  function resetPan() {
    state.viewCount = null;
    state.viewEnd = state.bars.length;
    draw();
  }

  function getWindowBounds(plotWOverride) {
    const plotW = plotWOverride || getCanvasPlotW();
    const endIdx = Math.min(state.bars.length, Math.max(1, state.viewEnd || state.bars.length));
    const isAtLatest = endIdx === state.bars.length;
    const futureSlots = getFutureSlots(isAtLatest);
    const activeVC = state.viewCount || getDefaultViewCount(plotW, futureSlots);
    const startIdx = Math.max(0, endIdx - activeVC);
    const visibleCount = endIdx - startIdx;
    const slotCapacity = Math.max(visibleCount, activeVC);
    const leftPadSlots = Math.max(0, slotCapacity - visibleCount);
    const totalSlots = slotCapacity + futureSlots;
    return { startIdx, endIdx, visibleCount, futureSlots, leftPadSlots, totalSlots };
  }

  function setTimeframe(tf) {
    state.timeframe = tf;
    state.viewCount = null;
    rebuildBars();
    state.viewEnd = state.bars.length;
    draw();
  }

  function toggleIndicator(key, enabled) {
    state.indicators[key] = enabled;
    draw();
  }

  function setIntradayData(bars, prevClose) {
    const prevLen = state.bars.length;
    const wasAtEnd = state.viewEnd >= prevLen;
    state.intradayBars = Array.isArray(bars) ? bars : [];
    if (prevClose) state.intradayPrevClose = prevClose;
    if (state.timeframe === "5m") {
      rebuildBars();
      if (wasAtEnd || !state.viewEnd || state.viewEnd > state.bars.length) {
        state.viewEnd = state.bars.length;
      }
      draw();
    }
  }

  function setData(records, previewBar) {
    const prevLen = state.bars.length;
    const wasAtEnd = state.viewEnd >= prevLen;
    state.rawRecords = records || [];
    state.previewBar = previewBar || null;
    rebuildBars();
    if (wasAtEnd || !state.viewEnd || state.viewEnd > state.bars.length) {
      state.viewEnd = state.bars.length;
    }
    draw();
  }

  function aggregateBars(dailyBars, tf) {
    if (tf === "D") return dailyBars;
    const groups = new Map();
    dailyBars.forEach((b) => {
      let key = b.date.slice(0, 7);
      if (tf === "W") {
        // v9.8 Phase 0 (ho-20261223-004): HSPC 주간 실적발표 체계 — 일요일 시가 ~ 토요일 종가 (일요일 YYYY-MM-DD 키)
        const d = new Date(b.date + "T12:00:00");
        d.setDate(d.getDate() - d.getDay());
        const yr = d.getFullYear();
        const mo = String(d.getMonth() + 1).padStart(2, "0");
        const dy = String(d.getDate()).padStart(2, "0");
        key = `${yr}-${mo}-${dy}`;
      }
      if (!groups.has(key)) {
        groups.set(key, { ...b, endDate: b.date });
      } else {
        const g = groups.get(key);
        g.high = Math.max(g.high, b.high);
        g.low = Math.min(g.low, b.low);
        g.close = b.close;
        g.endDate = b.date;
        g.volume += b.volume;
        g.isPreview = g.isPreview || b.isPreview;
      }
    });
    const res = Array.from(groups.values());
    res.forEach((bar, i) => {
      const prev = i === 0 ? bar.open : res[i - 1].close;
      bar.changePct = Number((((bar.close - prev) / prev) * 100).toFixed(2));
    });
    return res;
  }

  function calcSMA(values, period) {
    return values.map((_, i) => {
      if (i < period - 1) return null;
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) sum += values[j];
      return sum / period;
    });
  }

  function calcBollinger(closes, period = 20, mult = 2.0) {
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

  function calcIchimoku(bars, extraFuture) {
    const total = bars.length + extraFuture;
    const span1 = new Array(total).fill(null);
    const span2 = new Array(total).fill(null);
    const shift = Math.min(26, Math.max(8, Math.floor(bars.length * 0.45)));

    function midHighLow(endIdx, lookback) {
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
        const s1 = (midHighLow(i, 9) + midHighLow(i, Math.min(26, i + 1))) / 2;
        const s2 = midHighLow(i, Math.min(52, i + 1));
        const targetIdx = i + shift;
        if (targetIdx < total) {
          span1[targetIdx] = s1;
          span2[targetIdx] = s2;
        }
      }
    }
    return { span1, span2 };
  }

  function calcRSI(closes, period = 14, signalPeriod = 9) {
    const rsi = new Array(closes.length).fill(null);
    const signal = new Array(closes.length).fill(null);
    if (closes.length < 3) return { rsi, signal };
    const p = closes.length <= period ? Math.max(2, closes.length - 1) : period;
    const sp = Math.max(2, Math.min(signalPeriod, p));

    let gainSum = 0;
    let lossSum = 0;
    for (let i = 1; i <= p; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gainSum += diff;
      else lossSum += -diff;
    }
    let avgGain = gainSum / p;
    let avgLoss = lossSum / p;
    rsi[p] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

    for (let i = p + 1; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      avgGain = (avgGain * (p - 1) + (diff > 0 ? diff : 0)) / p;
      avgLoss = (avgLoss * (p - 1) + (diff < 0 ? -diff : 0)) / p;
      rsi[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    }

    const validIdx = [];
    rsi.forEach((v, i) => { if (v !== null) validIdx.push(i); });
    for (let k = 0; k < validIdx.length; k++) {
      const idx = validIdx[k];
      const winStart = Math.max(0, k - sp + 1);
      let sum = 0;
      for (let m = winStart; m <= k; m++) sum += rsi[validIdx[m]];
      signal[idx] = sum / (k - winStart + 1);
    }
    return { rsi, signal };
  }

  function rebuildBars() {
    if (state.timeframe === "5m") {
      const fallbackBase = state.intradayPrevClose || (state.intradayBars[0] ? state.intradayBars[0].open : 10000);
      const bars5m = (state.intradayBars || []).map((b, idx, arr) => {
        const dayBase = b.dayPrevClose || fallbackBase;
        const prevDate = idx > 0 ? arr[idx - 1].date : b.date;
        return {
          date: b.date || "",
          timeLabel: b.timeLabel || "08:00",
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
          changePct: Number((((b.close - dayBase) / dayBase) * 100).toFixed(2)),
          volume: b.volume || 0,
          eventTag: b.eventTag || "",
          isPreview: false,
          isIntraday: true,
          isDayBoundary: idx > 0 && b.date && prevDate && b.date !== prevDate
        };
      });
      state.bars = bars5m;
      const closes = bars5m.map((b) => b.close);
      state.computed = {
        ma5: calcSMA(closes, 5),
        ma21: calcSMA(closes, 20),
        ma55: calcSMA(closes, 55),
        ma120: calcSMA(closes, 120),
        bb: calcBollinger(closes, 20, 2.0),
        ichimoku: calcIchimoku(bars5m, 26),
        rsiData: calcRSI(closes, 14, 9)
      };
      return;
    }

    const daily = state.rawRecords.map((r) => ({
      date: r.date,
      open: r.market.open,
      high: r.market.high,
      low: r.market.low,
      close: r.market.close,
      changePct: r.market.changePct,
      volume: r.market.volume,
      isPreview: false
    }));
    if (state.previewBar && !daily.some((d) => d.date === state.previewBar.date)) {
      daily.push({
        date: state.previewBar.date,
        open: state.previewBar.market.open,
        high: state.previewBar.market.high,
        low: state.previewBar.market.low,
        close: state.previewBar.market.close,
        changePct: state.previewBar.market.changePct,
        volume: state.previewBar.market.volume,
        isPreview: true
      });
    }

    const bars = aggregateBars(daily, state.timeframe);
    state.bars = bars;
    const closes = bars.map((b) => b.close);
    state.computed = {
      ma5: calcSMA(closes, 5),
      ma21: calcSMA(closes, 21),
      ma55: calcSMA(closes, 55),
      ma120: calcSMA(closes, 120),
      bb: calcBollinger(closes, 20, 2.0),
      ichimoku: calcIchimoku(bars, 26),
      rsiData: calcRSI(closes, 14, 9)
    };
  }

  function hideTooltip() {
    if (state.tooltip) state.tooltip.style.display = "none";
  }

  function showTooltip(mx, my, bar, idx, containerW) {
    if (!state.tooltip || !bar) return;
    const c = state.computed;
    const rsiVal = c.rsiData.rsi[idx];
    const sigVal = c.rsiData.signal[idx];
    const sign = bar.changePct > 0 ? "+" : "";
    const colorClass = bar.changePct > 0 ? "text-up" : bar.changePct < 0 ? "text-down" : "";

    const ttDateStr = bar.isIntraday
      ? `${bar.date ? bar.date.slice(5) + " " : ""}${bar.timeLabel}`
      : `${bar.date}${bar.endDate && bar.endDate !== bar.date ? " ~ " + bar.endDate.slice(5) : ""}`;
    state.tooltip.innerHTML = `
      <div class="tt-head">${ttDateStr} ${bar.isPreview ? '<span class="tt-preview">예상</span>' : ""}${bar.eventTag ? ` <span class="tt-preview">${bar.eventTag}</span>` : ""}</div>
      <div class="tt-row"><span>시가</span><span>${bar.open.toLocaleString()}</span></div>
      <div class="tt-row"><span>고가</span><span class="text-up">${bar.high.toLocaleString()}</span></div>
      <div class="tt-row"><span>저가</span><span class="text-down">${bar.low.toLocaleString()}</span></div>
      <div class="tt-row"><span>종가</span><span class="${colorClass}">${bar.close.toLocaleString()} (${sign}${bar.changePct}%)</span></div>
      <div class="tt-row"><span>거래량</span><span>${bar.volume.toLocaleString()}주</span></div>
      ${rsiVal !== null ? `<div class="tt-row"><span>RSI(14) / Sig(9)</span><span>${rsiVal.toFixed(1)} / ${sigVal ? sigVal.toFixed(1) : "-"}</span></div>` : ""}
    `;
    state.tooltip.style.display = "block";
    const leftPos = mx + 16 + 190 > containerW ? mx - 196 : mx + 16;
    state.tooltip.style.left = `${Math.max(8, leftPos)}px`;
    state.tooltip.style.top = `${Math.max(8, my - 20)}px`;
  }

  function drawLineSlice(ctx, series, startIdx, endIdx, xAtLocal, yAt, color, lineWidth = 1.3) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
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

  function drawAxisPill(ctx, x, y, width, textTop, textBottom, bgColor) {
    const h = textBottom ? 28 : 18;
    const top = y - h / 2;
    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x + 2, top, width - 5, h, 3) : ctx.rect(x + 2, top, width - 5, h);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 10.5px 'Paperlogy', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    if (textBottom) {
      ctx.fillText(textTop, x + width - 7, y - 6);
      ctx.fillText(textBottom, x + width - 7, y + 7);
    } else {
      ctx.fillText(textTop, x + width - 7, y);
    }
    ctx.restore();
  }

  function draw() {
    const canvas = state.canvas;
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(240, Math.floor(rect.width));
    const height = width < 420 ? 640 : 780;
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, width, height);

    if (!state.bars.length || !state.computed) return;

    const padLeft = 8;
    const axisW = width < 420 ? 58 : 72;
    const plotW = width - padLeft - axisW;
    const axisX = padLeft + plotW;

    const { startIdx, endIdx, futureSlots, leftPadSlots, totalSlots } = getWindowBounds(plotW);
    const visibleBars = state.bars.slice(startIdx, endIdx);

    const mainTop = 26;
    const dateGap = 20;
    const volH = 88;
    const rsiGap = 14;
    const rsiH = 100;
    const bottomPad = 12;
    const mainH = Math.max(360, height - mainTop - dateGap - volH - rsiGap - rsiH - bottomPad);
    const dateAxisY = mainTop + mainH;
    const volTop = dateAxisY + dateGap;
    const rsiTop = volTop + volH + rsiGap;

    const c = state.computed;
    const step = plotW / Math.max(1, totalSlots);
    const xAtLocal = (localI) => padLeft + step * (leftPadSlots + localI) + step / 2;
    const candleW = Math.max(3, Math.min(18, step * 0.58));

    let minP = Infinity;
    let maxP = -Infinity;
    let hiLocal = 0;
    let loLocal = 0;

    visibleBars.forEach((b, li) => {
      if (b.high > maxP) { maxP = b.high; hiLocal = li; }
      if (b.low < minP) { minP = b.low; loLocal = li; }
    });

    if (state.indicators.bb) {
      for (let g = startIdx; g < endIdx; g++) {
        if (c.bb.upper[g] !== null) maxP = Math.max(maxP, c.bb.upper[g]);
        if (c.bb.lower[g] !== null) minP = Math.min(minP, c.bb.lower[g]);
      }
    }
    if (state.indicators.ichimoku) {
      for (let g = startIdx; g < endIdx + futureSlots; g++) {
        if (c.ichimoku.span1[g] != null) { maxP = Math.max(maxP, c.ichimoku.span1[g]); minP = Math.min(minP, c.ichimoku.span1[g]); }
        if (c.ichimoku.span2[g] != null) { maxP = Math.max(maxP, c.ichimoku.span2[g]); minP = Math.min(minP, c.ichimoku.span2[g]); }
      }
    }

    const padP = Math.max(80, (maxP - minP) * 0.08);
    minP -= padP;
    maxP += padP;
    const yPrice = (p) => mainTop + ((maxP - p) / (maxP - minP)) * mainH;

    ctx.strokeStyle = COLOR_BORDER;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(axisX, 0);
    ctx.lineTo(axisX, height);
    ctx.stroke();

    ctx.font = "700 10.5px 'Paperlogy', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 6; i++) {
      const p = minP + ((maxP - minP) * i) / 6;
      const y = yPrice(p);
      ctx.strokeStyle = COLOR_GRID;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(axisX, y);
      ctx.stroke();
      ctx.fillStyle = COLOR_TEXT;
      ctx.fillText((Math.round(p / 10) * 10).toLocaleString(), width - 7, y);
    }

    const labelStride = Math.max(1, Math.ceil(visibleBars.length / 5));
    const xLabelCandidates = [];
    visibleBars.forEach((b, li) => {
      const x = xAtLocal(li);
      // 전일 20:00 → 금일 08:00 날짜 전환 경계 점선
      if (b.isIntraday && b.isDayBoundary) {
        ctx.save();
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x - step / 2, mainTop);
        ctx.lineTo(x - step / 2, rsiTop + rsiH);
        ctx.stroke();
        ctx.restore();
      }
      const isBoundary = Boolean(b.isIntraday && b.isDayBoundary);
      const isLast = li === visibleBars.length - 1;
      if (li % labelStride === 0 || isLast || isBoundary) {
        const xLbl = b.isIntraday
          ? (isBoundary && b.date ? `${b.date.slice(5)} ${b.timeLabel}` : b.timeLabel)
          : b.date.slice(2).replace(/-/g, ".").slice(3);
        const lblW = ctx.measureText(xLbl).width;
        xLabelCandidates.push({
          li,
          x,
          xLbl,
          leftX: x - lblW / 2,
          rightX: x + lblW / 2,
          isBoundary,
          priority: isBoundary ? 2 : (isLast ? 1 : 0)
        });
      }
    });
    // 날짜 전환 라벨(예: 12-20 08:00)을 최우선 예약 후 최소 10px 간격 충돌 가드
    const chosenLabels = [];
    xLabelCandidates
      .slice()
      .sort((a, b) => b.priority - a.priority || a.li - b.li)
      .forEach((cand) => {
        const overlaps = chosenLabels.some((p) => !(cand.rightX + 10 <= p.leftX || cand.leftX >= p.rightX + 10));
        if (!overlaps) chosenLabels.push(cand);
      });
    chosenLabels.sort((a, b) => a.li - b.li);
    let lastDrawnLabelRightX = -Infinity;
    chosenLabels.forEach((cand) => {
      if (cand.leftX < lastDrawnLabelRightX + 10) return;
      ctx.strokeStyle = COLOR_GRID;
      ctx.beginPath();
      ctx.moveTo(cand.x, mainTop);
      ctx.lineTo(cand.x, rsiTop + rsiH);
      ctx.stroke();
      ctx.fillStyle = cand.isBoundary ? "#1e293b" : COLOR_TEXT;
      ctx.textAlign = "center";
      ctx.fillText(cand.xLbl, cand.x, dateAxisY + 10);
      lastDrawnLabelRightX = cand.rightX;
    });

    if (state.indicators.ichimoku) {
      const { span1, span2 } = c.ichimoku;
      const maxG = Math.min(span1.length - 1, endIdx + futureSlots - 1);
      for (let g = startIdx; g < maxG; g++) {
        if (span1[g] == null || span2[g] == null || span1[g + 1] == null || span2[g + 1] == null) continue;
        const x1 = xAtLocal(g - startIdx);
        const x2 = xAtLocal(g + 1 - startIdx);
        const avg1 = (span1[g] + span1[g + 1]) / 2;
        const avg2 = (span2[g] + span2[g + 1]) / 2;
        ctx.fillStyle = avg1 >= avg2 ? "rgba(229, 77, 87, 0.25)" : "rgba(74, 144, 226, 0.30)";
        ctx.beginPath();
        ctx.moveTo(x1, yPrice(span1[g]));
        ctx.lineTo(x2, yPrice(span1[g + 1]));
        ctx.lineTo(x2, yPrice(span2[g + 1]));
        ctx.lineTo(x1, yPrice(span2[g]));
        ctx.closePath();
        ctx.fill();
      }
      drawLineSlice(ctx, span1, startIdx, endIdx + futureSlots, xAtLocal, yPrice, COLORS.span1, 1);
      drawLineSlice(ctx, span2, startIdx, endIdx + futureSlots, xAtLocal, yPrice, COLORS.span2, 1);
    }

    if (state.indicators.bb) {
      drawLineSlice(ctx, c.bb.upper, startIdx, endIdx, xAtLocal, yPrice, COLORS.bbUpper, 1.15);
      drawLineSlice(ctx, c.bb.lower, startIdx, endIdx, xAtLocal, yPrice, COLORS.bbLower, 1.15);
    }

    if (state.indicators.ma) {
      drawLineSlice(ctx, c.ma120, startIdx, endIdx, xAtLocal, yPrice, COLORS.ma120, 1.25);
      drawLineSlice(ctx, c.ma55, startIdx, endIdx, xAtLocal, yPrice, COLORS.ma55, 1.25);
      drawLineSlice(ctx, c.ma21, startIdx, endIdx, xAtLocal, yPrice, COLORS.ma21, 1.4);
      drawLineSlice(ctx, c.ma5, startIdx, endIdx, xAtLocal, yPrice, COLORS.ma5, 1.8);
    }

    visibleBars.forEach((b, li) => {
      const cx = xAtLocal(li);
      const isUp = b.close >= b.open;
      const color = isUp ? COLOR_UP : COLOR_DOWN;
      ctx.save();
      if (b.isPreview) ctx.globalAlpha = 0.65;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx, yPrice(b.high));
      ctx.lineTo(cx, yPrice(b.low));
      ctx.stroke();

      const yO = yPrice(b.open);
      const yC = yPrice(b.close);
      ctx.fillStyle = color;
      ctx.fillRect(cx - candleW / 2, Math.min(yO, yC), candleW, Math.max(1.8, Math.abs(yO - yC)));

      if (b.isIntraday && b.eventTag && b.eventTag !== "개장") {
        const dotY = Math.max(mainTop + 16, yPrice(b.high) - 8);
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.arc(cx, dotY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    const latestBar = visibleBars[visibleBars.length - 1];
    const hiBar = visibleBars[hiLocal];
    const loBar = visibleBars[loLocal];
    if (hiBar) {
      const hx = xAtLocal(hiLocal);
      const pctFromLatest = (((latestBar.close - hiBar.high) / hiBar.high) * 100).toFixed(2);
      const hiLbl = hiBar.isIntraday ? hiBar.timeLabel : hiBar.date.slice(2).replace(/-/g, ".");
      ctx.fillStyle = "#c92a2a";
      ctx.textAlign = hx > axisX - 150 ? "right" : "left";
      ctx.fillText(`→ ${hiBar.high.toLocaleString()} (${hiLbl}) ${pctFromLatest}%`, hx, Math.max(mainTop + 10, yPrice(hiBar.high) - 8));
    }
    if (loBar) {
      const lx = xAtLocal(loLocal);
      const pctFromLow = (((latestBar.close - loBar.low) / loBar.low) * 100).toFixed(2);
      const loLbl = loBar.isIntraday ? loBar.timeLabel : loBar.date.slice(2).replace(/-/g, ".");
      ctx.fillStyle = "#1d4ed8";
      ctx.textAlign = lx < 160 ? "left" : "right";
      ctx.fillText(`${loBar.low.toLocaleString()} (${loLbl}) +${pctFromLow}% ←`, lx, Math.min(dateAxisY - 10, yPrice(loBar.low) + 12));
    }

    drawAxisPill(ctx, axisX, yPrice(latestBar.close), axisW, latestBar.close.toLocaleString(), `${latestBar.changePct > 0 ? "+" : ""}${latestBar.changePct}%`, latestBar.changePct >= 0 ? COLOR_UP : COLOR_DOWN);

    ctx.textAlign = "left";
    const legendItems = [
      { label: "- 선행스팬1", color: COLORS.span1, active: state.indicators.ichimoku },
      { label: "- 선행스팬2", color: COLORS.span2, active: state.indicators.ichimoku },
      { label: "- 5", color: COLORS.ma5, active: state.indicators.ma },
      { label: "- 21", color: COLORS.ma21, active: state.indicators.ma },
      { label: "- 55", color: COLORS.ma55, active: state.indicators.ma },
      { label: "- 120", color: COLORS.ma120, active: state.indicators.ma },
      { label: "- BB 상한(20,2.00)", color: COLORS.bbUpper, active: state.indicators.bb },
      { label: "- BB 하한", color: COLORS.bbLower, active: state.indicators.bb }
    ];
    let lx = padLeft;
    legendItems.forEach((it) => {
      ctx.fillStyle = it.active ? it.color : "#cbd5e1";
      ctx.fillText(it.label, lx, 12);
      lx += ctx.measureText(it.label).width + 8;
    });

    // 거래량 패널
    ctx.strokeStyle = COLOR_BORDER;
    ctx.beginPath();
    ctx.moveTo(0, volTop - 2);
    ctx.lineTo(width, volTop - 2);
    ctx.stroke();
    ctx.fillStyle = COLOR_TEXT_DARK;
    ctx.fillText("거래량", padLeft, volTop + 9);

    let maxVol = 1;
    visibleBars.forEach((b) => { if (b.volume > maxVol) maxVol = b.volume; });
    const volPlotTop = volTop + 18;
    const volPlotH = volH - 22;
    const yVol = (v) => volPlotTop + volPlotH - (v / maxVol) * volPlotH;

    visibleBars.forEach((b, li) => {
      const gi = startIdx + li;
      const prevVol = gi > 0 ? state.bars[gi - 1].volume : b.volume;
      const cx = xAtLocal(li);
      ctx.fillStyle = b.volume >= prevVol ? COLOR_UP : COLOR_DOWN;
      const vy = yVol(b.volume);
      ctx.fillRect(cx - candleW / 2, vy, candleW, volPlotTop + volPlotH - vy);
    });
    drawAxisPill(ctx, axisX, volPlotTop + volPlotH * 0.55, axisW, `${Math.round(latestBar.volume / 1000).toLocaleString()}K`, null, "#475569");

    // RSI 패널
    ctx.strokeStyle = COLOR_BORDER;
    ctx.beginPath();
    ctx.moveTo(0, rsiTop - 2);
    ctx.lineTo(width, rsiTop - 2);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.rsi;
    ctx.fillText("- RSI(14)", padLeft, rsiTop + 9);
    const rw = ctx.measureText("- RSI(14)").width;
    ctx.fillStyle = COLORS.rsiSignal;
    ctx.fillText(" - Signal(9)", padLeft + rw, rsiTop + 9);

    const rsiPlotTop = rsiTop + 20;
    const rsiPlotH = rsiH - 26;
    const yRsi = (v) => rsiPlotTop + ((85 - Math.max(10, Math.min(85, v))) / 75) * rsiPlotH;

    [30, 50, 70].forEach((lvl) => {
      const yy = yRsi(lvl);
      ctx.strokeStyle = lvl === 30 ? "#64748b" : COLOR_GRID;
      ctx.beginPath();
      ctx.moveTo(padLeft, yy);
      ctx.lineTo(axisX, yy);
      ctx.stroke();
      ctx.fillStyle = COLOR_TEXT;
      ctx.textAlign = "right";
      ctx.fillText(lvl.toFixed(1), width - 7, yy);
    });

    drawLineSlice(ctx, c.rsiData.rsi, startIdx, endIdx, xAtLocal, yRsi, COLORS.rsi, 1.8);
    drawLineSlice(ctx, c.rsiData.signal, startIdx, endIdx, xAtLocal, yRsi, COLORS.rsiSignal, 1.15);

    let lastRsi = null;
    for (let g = endIdx - 1; g >= startIdx; g--) {
      if (c.rsiData.rsi[g] !== null) { lastRsi = c.rsiData.rsi[g]; break; }
    }
    if (lastRsi !== null) {
      drawAxisPill(ctx, axisX, yRsi(lastRsi), axisW, lastRsi.toFixed(2), null, COLORS.rsi);
    }

    if (state.hoverIndex >= startIdx && state.hoverIndex < endIdx) {
      const hx = xAtLocal(state.hoverIndex - startIdx);
      ctx.save();
      ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, mainTop);
      ctx.lineTo(hx, rsiTop + rsiH);
      ctx.stroke();
      ctx.restore();
    }
  }

  return { init, setData, setIntradayData, setTimeframe, toggleIndicator, panBy, resetPan, draw };
})();
