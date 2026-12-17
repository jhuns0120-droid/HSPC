/**
 * HSPC Corp. Intraday 5-Minute Live Price & Catalyst Engine
 * Two-tier model: Opportunity-Cost Time Decay (30m+ inactivity) + Positive Action Catalysts
 */
window.HSPC = window.HSPC || {};

window.HSPC.IntradayEngine = (function () {
  const C = window.HSPC.CONSTANTS;
  const FIVE_MIN_MS = 5 * 60 * 1000;
  const INACTIVITY_THRESHOLD_MS = 30 * 60 * 1000;

  function roundTick10(price) {
    return Math.max(100, Math.round(price / (C.KRX_TICK || 10)) * (C.KRX_TICK || 10));
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function formatHHMM(ts) {
    const d = new Date(ts);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function floorTo5Min(ts) {
    return Math.floor(ts / FIVE_MIN_MS) * FIVE_MIN_MS;
  }

  function getMarketWindowForDate(dateStr) {
    const openDt = new Date(`${dateStr}T08:00:00`);
    const closeDt = new Date(`${dateStr}T23:30:00`);
    return { openTs: openDt.getTime(), closeTs: closeDt.getTime() };
  }

  // 비활동 하방 드리프트 예외 시간대 (일요일 아르바이트 13:15~21:30, 수면시간 23:30~08:00)
  function isProtectedSlot(ts) {
    const d = new Date(ts);
    const dow = d.getDay(); // 0 = 일요일
    const mins = d.getHours() * 60 + d.getMinutes();
    if (mins >= 23 * 60 + 30 || mins < 8 * 60) return true;
    if (dow === 0 && mins >= 13 * 60 + 15 && mins <= 21 * 60 + 30) return true;
    return false;
  }

  function getBandLimits(state, prevClose) {
    const Engine = window.HSPC.Engine;
    const todayStr = window.HSPC.getTodayLocalStr();
    const manualTrigger = state.activeDraft?.sensitivityTrigger || "AUTO";
    const resolved = Engine && Engine.resolveSensitivityTrigger
      ? Engine.resolveSensitivityTrigger(todayStr, manualTrigger)
      : "NONE";
    const modeCfg = (C.SENSITIVITY && C.SENSITIVITY[resolved]) || { maxMovePct: 0.012 };
    const maxPct = modeCfg.maxMovePct || 0.012;
    const upper = roundTick10(prevClose * (1 + maxPct));
    const lower = roundTick10(prevClose * (1 - maxPct));
    return { upper, lower, maxPct };
  }

  function computeOpenPrice(state, prevClose) {
    const Engine = window.HSPC.Engine;
    const sleepH = state.activeDraft?.actuals?.infra?.sleepHours;
    if (Engine && Engine.evaluatePreMarket && typeof sleepH === "number" && sleepH > 0) {
      const pre = Engine.evaluatePreMarket(prevClose, sleepH);
      if (pre && pre.openPrice) return roundTick10(pre.openPrice);
    }
    return roundTick10(prevClose);
  }

  function isTodayClosed(state, todayStr) {
    return Array.isArray(state.dailyRecords) && state.dailyRecords.some((r) => r.date === todayStr);
  }

  function repairGapsInBars(intra) {
    if (!intra || !Array.isArray(intra.bars) || intra.bars.length < 2) return;
    let hasGap = false;
    for (let i = 1; i < intra.bars.length; i++) {
      if (intra.bars[i].ts - intra.bars[i - 1].ts > FIVE_MIN_MS) {
        hasGap = true;
        break;
      }
    }
    if (!hasGap) return;
    const filled = [intra.bars[0]];
    for (let i = 1; i < intra.bars.length; i++) {
      const prev = filled[filled.length - 1];
      const next = intra.bars[i];
      let t = prev.ts + FIVE_MIN_MS;
      let guard = 0;
      while (t < next.ts && guard < 120) {
        guard += 1;
        filled.push({
          ts: t,
          timeLabel: formatHHMM(t),
          open: prev.close,
          high: prev.close,
          low: prev.close,
          close: prev.close,
          volume: 380,
          eventTag: ""
        });
        t += FIVE_MIN_MS;
      }
      filled.push(next);
    }
    intra.bars = filled;
    intra.lastBarTs = filled[filled.length - 1].ts;
  }

  function ensureToday(state, prevClose) {
    const todayStr = window.HSPC.getTodayLocalStr();
    const baseClose = roundTick10(prevClose || C.IPO_PRICE || 10000);
    if (state.intraday && state.intraday.date === todayStr && Array.isArray(state.intraday.bars) && state.intraday.bars.length > 0) {
      state.intraday.prevClose = baseClose;
      repairGapsInBars(state.intraday);
      return state.intraday;
    }

    const nowMs = Date.now();
    const { openTs, closeTs } = getMarketWindowForDate(todayStr);
    const openPrice = computeOpenPrice(state, baseClose);
    const firstTs = nowMs < openTs ? floorTo5Min(nowMs) : openTs;
    const firstBar = {
      ts: firstTs,
      timeLabel: formatHHMM(firstTs),
      open: openPrice,
      high: openPrice,
      low: openPrice,
      close: openPrice,
      volume: 1200,
      eventTag: "개장"
    };

    state.intraday = {
      date: todayStr,
      prevClose: baseClose,
      open: openPrice,
      currentPrice: openPrice,
      high: openPrice,
      low: openPrice,
      bars: [firstBar],
      events: [{ ts: firstTs, timeLabel: firstBar.timeLabel, type: "OPEN", label: "개장 시가 형성", deltaWon: openPrice - baseClose }],
      lastActivityMs: firstTs,
      lastBarTs: firstTs,
      driftWonAccum: 0
    };

    // 현재 시각이 09:00 이후라면 장중 경과분까지 즉시 보간
    if (nowMs > openTs && nowMs <= closeTs + FIVE_MIN_MS * 6) {
      syncToNow(state, baseClose);
    }
    return state.intraday;
  }

  function syncToNow(state, prevClose) {
    const todayStr = window.HSPC.getTodayLocalStr();
    const intra = ensureToday(state, prevClose);
    if (isTodayClosed(state, todayStr)) return intra;

    const nowMs = Date.now();
    const { openTs, closeTs } = getMarketWindowForDate(todayStr);
    const targetTs = floorTo5Min(Math.min(nowMs, closeTs));
    if (targetTs <= intra.lastBarTs) return intra;

    const { upper, lower } = getBandLimits(state, intra.prevClose);
    // 방치 감쇠는 개장가 대비 최대 -0.8%까지만 허용 (과도한 폭락 방지)
    const driftFloor = Math.max(lower, roundTick10(intra.open * 0.992));

    let curTs = intra.lastBarTs + FIVE_MIN_MS;
    if (curTs < openTs) curTs = openTs;

    let guard = 0;
    while (curTs <= targetTs && guard < 220) {
      guard += 1;
      const lastBar = intra.bars[intra.bars.length - 1];
      const prevPrice = lastBar ? lastBar.close : intra.currentPrice;
      let nextPrice = prevPrice;
      let vol = 380 + ((curTs / FIVE_MIN_MS) % 5) * 90;
      let tag = "";

      const inactiveMs = curTs - (intra.lastActivityMs || openTs);
      // 30분 이상 미활동 + 예외시간 아님 → 15분(3봉)마다 -10원 완만한 기회비용 드리프트
      if (inactiveMs >= INACTIVITY_THRESHOLD_MS && !isProtectedSlot(curTs)) {
        const slotIdx = Math.floor((curTs - openTs) / FIVE_MIN_MS);
        if (slotIdx % 3 === 0 && prevPrice > driftFloor) {
          nextPrice = clamp(roundTick10(prevPrice - 10), driftFloor, upper);
          if (nextPrice < prevPrice) {
            intra.driftWonAccum = (intra.driftWonAccum || 0) + (prevPrice - nextPrice);
            vol += 420;
          }
        }
      }

      const bar = {
        ts: curTs,
        timeLabel: formatHHMM(curTs),
        open: prevPrice,
        high: Math.max(prevPrice, nextPrice),
        low: Math.min(prevPrice, nextPrice),
        close: nextPrice,
        volume: Math.round(vol),
        eventTag: tag
      };
      intra.bars.push(bar);
      intra.currentPrice = nextPrice;
      intra.high = Math.max(intra.high, bar.high);
      intra.low = Math.min(intra.low, bar.low);
      intra.lastBarTs = curTs;
      curTs += FIVE_MIN_MS;
    }

    return intra;
  }

  function pushCatalyst(state, type, weight, label) {
    const records = state.dailyRecords || [];
    const todayStr = window.HSPC.getTodayLocalStr();
    const prevRec = records.slice().reverse().find((r) => r.date < todayStr) || records[records.length - 1];
    const prevClose = prevRec ? prevRec.market.close : (C.IPO_PRICE || 10000);

    const intra = syncToNow(state, prevClose);
    if (isTodayClosed(state, todayStr)) return intra;

    const { upper, lower } = getBandLimits(state, intra.prevClose);
    const w = Number(weight) || 1;
    const absW = Math.abs(w);
    const dir = w >= 0 ? 1 : -1;

    // 활동 유형별 호가 임팩트 (KRX 10원 단위, 민감도 상하한 내 제한)
    let ticks = 1;
    let volBoost = 1400;
    if (type === "STUDY") {
      ticks = Math.min(6, Math.max(1, Math.round(absW * 0.6)));
      volBoost = 2200 + absW * 350;
    } else if (type === "TIMER") {
      ticks = Math.min(4, Math.max(1, Math.round(absW / 15)));
      volBoost = 1500 + absW * 60;
    } else if (type === "WORKOUT") {
      ticks = Math.min(8, Math.max(3, Math.round(absW / 2500)));
      volBoost = 4200;
    } else if (type === "TASK") {
      ticks = Math.min(4, Math.max(1, Math.round(absW * 0.25)));
      volBoost = 1600;
    }

    const deltaWon = dir * ticks * (C.KRX_TICK || 10);
    const nowMs = Date.now();
    const lastBar = intra.bars[intra.bars.length - 1];
    const beforePrice = intra.currentPrice;
    const nextPrice = clamp(roundTick10(beforePrice + deltaWon), lower, upper);
    const actualDelta = nextPrice - beforePrice;

    if (lastBar) {
      lastBar.close = nextPrice;
      lastBar.high = Math.max(lastBar.high, nextPrice);
      lastBar.low = Math.min(lastBar.low, nextPrice);
      lastBar.volume = Math.round((lastBar.volume || 0) + volBoost);
      if (label && dir > 0) {
        lastBar.eventTag = String(label).slice(0, 18);
      }
    }

    intra.currentPrice = nextPrice;
    intra.high = Math.max(intra.high, nextPrice);
    intra.low = Math.min(intra.low, nextPrice);
    if (dir > 0) {
      intra.lastActivityMs = nowMs;
    }
    intra.events = intra.events || [];
    intra.events.push({
      ts: nowMs,
      timeLabel: formatHHMM(nowMs),
      type,
      label: label || type,
      deltaWon: actualDelta
    });
    if (intra.events.length > 60) {
      intra.events = intra.events.slice(-60);
    }

    return intra;
  }

  function getSummary(state, prevClose) {
    const intra = syncToNow(state, prevClose);
    const base = intra.prevClose || prevClose || C.IPO_PRICE || 10000;
    const changeWon = intra.currentPrice - base;
    const changePct = Number(((changeWon / base) * 100).toFixed(2));
    const totalVol = (intra.bars || []).reduce((s, b) => s + (b.volume || 0), 0);
    return {
      date: intra.date,
      open: intra.open,
      high: intra.high,
      low: intra.low,
      close: intra.currentPrice,
      prevClose: base,
      changeWon,
      changePct,
      volume: totalVol,
      barCount: (intra.bars || []).length,
      lastActivityMs: intra.lastActivityMs,
      events: intra.events || []
    };
  }

  function buildPreviewBar(state, prevClose) {
    const s = getSummary(state, prevClose);
    return {
      date: s.date,
      market: {
        open: s.open,
        high: s.high,
        low: s.low,
        close: s.close,
        changePct: s.changePct,
        volume: Math.max(1000, s.volume)
      }
    };
  }

  return {
    ensureToday,
    syncToNow,
    pushCatalyst,
    getSummary,
    buildPreviewBar
  };
})();
