/**
 * HSPC Corp. Intraday 5-Minute Live Price & Catalyst Engine
 * Regular Market Hours: 08:00 ~ 20:00 (All days, Mon-Sun identical)
 * Multi-day continuity: Archives daily 08:00~20:00 bars to state.intradayHistory
 * so previous day 20:00 connects seamlessly to today 08:00.
 * After-hours (20:00~07:59) catalysts queue into next 08:00 open gap.
 */
window.HSPC = window.HSPC || {};

window.HSPC.IntradayEngine = (function () {
  const C = window.HSPC.CONSTANTS;
  const FIVE_MIN_MS = 5 * 60 * 1000;
  const INACTIVITY_THRESHOLD_MS = 30 * 60 * 1000;
  const MAX_HISTORY_DAYS = 5;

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

  // 전 요일 동일: 08:00 개장 ~ 20:00 폐장 (1영업일 145봉)
  function getMarketWindowForDate(dateStr) {
    const openDt = new Date(`${dateStr}T08:00:00`);
    const closeDt = new Date(`${dateStr}T20:00:00`);
    return { openTs: openDt.getTime(), closeTs: closeDt.getTime() };
  }

  function getMarketSessionStatus(dateStr, nowMs) {
    const t = nowMs || Date.now();
    const { openTs, closeTs } = getMarketWindowForDate(dateStr || window.HSPC.getTodayLocalStr());
    if (t < openTs) return "PRE_MARKET";
    if (t > closeTs) return "AFTER_HOURS";
    return "OPEN";
  }

  // 장외 시간(20:00~07:59)만 보호 (일요일 예외 구간 없음)
  function isProtectedSlot(ts) {
    const d = new Date(ts);
    const mins = d.getHours() * 60 + d.getMinutes();
    return mins < 8 * 60 || mins >= 20 * 60;
  }

  function mapTriggerToModeKey(trigger) {
    if (trigger === "WEEKLY_EARNINGS") return "WEEKLY_RERATING";
    if (trigger === "MONTHLY_EARNINGS") return "MONTHLY_RERATING";
    if (trigger === "QUARTERLY_EARNINGS") return "QUARTERLY_RERATING";
    return "DAILY_FROZEN";
  }

  function getBandLimits(state, prevClose) {
    const Engine = window.HSPC.Engine;
    const todayStr = window.HSPC.getTodayLocalStr();
    const manualTrigger = state.activeDraft?.reRatingTrigger || state.activeDraft?.sensitivityTrigger || "AUTO";
    const resolved = Engine && Engine.resolveSensitivityTrigger
      ? Engine.resolveSensitivityTrigger(todayStr, manualTrigger)
      : "NONE";
    const modeKey = mapTriggerToModeKey(resolved);
    const modeCfg = (C.SENSITIVITY_MODES && C.SENSITIVITY_MODES[modeKey]) || { maxMovePct: 0.012 };
    const maxPct = modeCfg.maxMovePct || 0.012;
    const upper = roundTick10(prevClose * (1 + maxPct));
    const lower = roundTick10(prevClose * (1 - maxPct));
    return { upper, lower, maxPct, modeKey };
  }

  function calcCatalystTicks(type, weight) {
    const w = Number(weight) || 1;
    const absW = Math.abs(w);
    const dir = w >= 0 ? 1 : -1;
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
    return { dir, ticks, deltaWon: dir * ticks * (C.KRX_TICK || 10), volBoost };
  }

  function computeOpenPrice(state, prevClose, consumeAfterHours) {
    const Engine = window.HSPC.Engine;
    const baseClose = roundTick10(prevClose || C.IPO_PRICE || 10000);
    const { upper, lower } = getBandLimits(state, baseClose);
    let openPrice = baseClose;

    if (Engine && Engine.evaluatePreMarket && state.activeDraft && state.company) {
      try {
        const pre = Engine.evaluatePreMarket(state.activeDraft, baseClose, state.weeklyGuidance, state.company);
        if (pre && typeof pre.expectedOpen === "number" && pre.expectedOpen > 0) {
          openPrice = roundTick10(pre.expectedOpen);
        }
      } catch (_) {
        openPrice = baseClose;
      }
    }

    let afterHoursApplied = 0;
    if (consumeAfterHours && Array.isArray(state.intradayAfterHoursQueue) && state.intradayAfterHoursQueue.length > 0) {
      let totalDelta = 0;
      state.intradayAfterHoursQueue.forEach((item) => {
        const { deltaWon } = calcCatalystTicks(item.type, item.weight);
        totalDelta += deltaWon;
      });
      afterHoursApplied = state.intradayAfterHoursQueue.length;
      openPrice = clamp(roundTick10(openPrice + totalDelta), lower, upper);
      state.intradayAfterHoursQueue = [];
    }

    return { openPrice: clamp(openPrice, lower, upper), afterHoursApplied };
  }

  function isTodayClosed(state, todayStr) {
    return Array.isArray(state.dailyRecords) && state.dailyRecords.some((r) => r.date === todayStr);
  }

  // 08:00~20:00 정규장 범위 밖 유령 봉 제거 + 날짜/전일종가 정규화
  function sanitizeBarsForDate(bars, dateStr, dayPrevClose) {
    if (!Array.isArray(bars) || !dateStr) return [];
    const { openTs, closeTs } = getMarketWindowForDate(dateStr);
    const byTs = new Map();
    bars.forEach((b) => {
      if (!b || typeof b.ts !== "number") return;
      if (b.ts < openTs || b.ts > closeTs) return;
      byTs.set(b.ts, {
        ts: b.ts,
        date: dateStr,
        timeLabel: formatHHMM(b.ts),
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume || 0,
        eventTag: b.eventTag || "",
        dayPrevClose: b.dayPrevClose || dayPrevClose || b.open
      });
    });
    return Array.from(byTs.values()).sort((a, b) => a.ts - b.ts);
  }

  function ensureHistoryContainer(state) {
    if (!Array.isArray(state.intradayHistory)) {
      state.intradayHistory = [];
    }
    if (!Array.isArray(state.intradayAfterHoursQueue)) {
      state.intradayAfterHoursQueue = [];
    }
    // 기존 히스토리 정화 (최근 MAX_HISTORY_DAYS일 유지)
    const cleaned = [];
    const seen = new Set();
    state.intradayHistory.forEach((entry) => {
      if (!entry || !entry.date || seen.has(entry.date)) return;
      const validBars = sanitizeBarsForDate(entry.bars, entry.date, entry.prevClose);
      if (validBars.length > 0) {
        seen.add(entry.date);
        cleaned.push({
          date: entry.date,
          prevClose: entry.prevClose || validBars[0].open,
          bars: validBars
        });
      }
    });
    cleaned.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    state.intradayHistory = cleaned.slice(-MAX_HISTORY_DAYS);
  }

  function archivePreviousIntraday(state, todayStr) {
    ensureHistoryContainer(state);
    if (!state.intraday || !state.intraday.date || state.intraday.date >= todayStr) return;
    const prevDate = state.intraday.date;
    const validBars = sanitizeBarsForDate(state.intraday.bars, prevDate, state.intraday.prevClose);
    if (validBars.length > 0) {
      const idx = state.intradayHistory.findIndex((h) => h.date === prevDate);
      const record = {
        date: prevDate,
        prevClose: state.intraday.prevClose || validBars[0].open,
        bars: validBars
      };
      if (idx >= 0) state.intradayHistory[idx] = record;
      else state.intradayHistory.push(record);
      state.intradayHistory.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      if (state.intradayHistory.length > MAX_HISTORY_DAYS) {
        state.intradayHistory = state.intradayHistory.slice(-MAX_HISTORY_DAYS);
      }
    }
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
      while (t < next.ts && guard < 150) {
        guard += 1;
        filled.push({
          ts: t,
          date: intra.date,
          timeLabel: formatHHMM(t),
          open: prev.close,
          high: prev.close,
          low: prev.close,
          close: prev.close,
          volume: 380,
          eventTag: "",
          dayPrevClose: intra.prevClose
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
    archivePreviousIntraday(state, todayStr);

    const nowMs = Date.now();
    const { openTs, closeTs } = getMarketWindowForDate(todayStr);

    // 00:00~07:59 개장 전: 금일 5분봉 절대 미생성 (전일 20:00 종가·히스토리 유지)
    if (nowMs < openTs) {
      state.intraday = {
        date: todayStr,
        prevClose: baseClose,
        open: baseClose,
        currentPrice: baseClose,
        high: baseClose,
        low: baseClose,
        bars: [],
        events: state.intraday && state.intraday.date === todayStr ? (state.intraday.events || []) : [],
        lastActivityMs: openTs,
        lastBarTs: 0,
        driftWonAccum: 0
      };
      return state.intraday;
    }

    // 08:00 이후: 기존 금일 세션이 있으면 장외 유령 봉 정화 후 재사용
    if (state.intraday && state.intraday.date === todayStr) {
      const cleanedBars = sanitizeBarsForDate(state.intraday.bars, todayStr, baseClose);
      if (cleanedBars.length > 0) {
        state.intraday.prevClose = baseClose;
        state.intraday.bars = cleanedBars;
        state.intraday.open = cleanedBars[0].open;
        state.intraday.currentPrice = cleanedBars[cleanedBars.length - 1].close;
        state.intraday.high = Math.max(...cleanedBars.map((b) => b.high));
        state.intraday.low = Math.min(...cleanedBars.map((b) => b.low));
        state.intraday.lastBarTs = cleanedBars[cleanedBars.length - 1].ts;
        repairGapsInBars(state.intraday);
        return state.intraday;
      }
    }

    // 금일 08:00 신규 개장 봉 생성 (장외 촉매 대기열 일괄 반영)
    const { openPrice, afterHoursApplied } = computeOpenPrice(state, baseClose, true);
    const firstBar = {
      ts: openTs,
      date: todayStr,
      timeLabel: formatHHMM(openTs),
      open: openPrice,
      high: openPrice,
      low: openPrice,
      close: openPrice,
      volume: afterHoursApplied > 0 ? 1200 + afterHoursApplied * 900 : 1200,
      eventTag: afterHoursApplied > 0 ? "개장(장외반영)" : "개장",
      dayPrevClose: baseClose
    };

    state.intraday = {
      date: todayStr,
      prevClose: baseClose,
      open: openPrice,
      currentPrice: openPrice,
      high: openPrice,
      low: openPrice,
      bars: [firstBar],
      events: [{
        ts: openTs,
        timeLabel: firstBar.timeLabel,
        type: "OPEN",
        label: afterHoursApplied > 0 ? `08:00 개장 (장외 활동 ${afterHoursApplied}건 반영)` : "08:00 정규장 개장",
        deltaWon: openPrice - baseClose
      }],
      lastActivityMs: openTs,
      lastBarTs: openTs,
      driftWonAccum: 0
    };

    if (nowMs > openTs) {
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
    if (nowMs < openTs || !intra.bars || intra.bars.length === 0) return intra;

    const targetTs = floorTo5Min(Math.min(nowMs, closeTs));
    if (targetTs <= intra.lastBarTs) return intra;

    const { upper, lower } = getBandLimits(state, intra.prevClose);
    // 방치 감쇠는 개장가 대비 최대 -0.8%까지만 허용 (과도한 폭락 방지)
    const driftFloor = Math.max(lower, roundTick10(intra.open * 0.992));

    let curTs = intra.lastBarTs + FIVE_MIN_MS;
    if (curTs < openTs) curTs = openTs;

    let guard = 0;
    while (curTs <= targetTs && curTs <= closeTs && guard < 160) {
      guard += 1;
      const lastBar = intra.bars[intra.bars.length - 1];
      const prevPrice = lastBar ? lastBar.close : intra.currentPrice;
      let nextPrice = prevPrice;
      let vol = 380 + ((curTs / FIVE_MIN_MS) % 5) * 90;

      const inactiveMs = curTs - (intra.lastActivityMs || openTs);
      // 30분 이상 미활동 + 정규장(08:00~20:00) → 15분(3봉)마다 -10원 완만한 기회비용 드리프트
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
        date: todayStr,
        timeLabel: formatHHMM(curTs),
        open: prevPrice,
        high: Math.max(prevPrice, nextPrice),
        low: Math.min(prevPrice, nextPrice),
        close: nextPrice,
        volume: Math.round(vol),
        eventTag: curTs === closeTs ? "장마감" : "",
        dayPrevClose: intra.prevClose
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

    ensureHistoryContainer(state);
    const nowMs = Date.now();
    const status = getMarketSessionStatus(todayStr, nowMs);

    // 장외 시간(20:00~07:59) 또는 당일 마감 확정 후 → 봉을 움직이지 않고 익일 08:00 시가 갭 대기열에 적립
    if (status !== "OPEN" || isTodayClosed(state, todayStr)) {
      state.intradayAfterHoursQueue.push({
        ts: nowMs,
        timeLabel: formatHHMM(nowMs),
        type,
        weight: Number(weight) || 1,
        label: label || type
      });
      if (state.intradayAfterHoursQueue.length > 30) {
        state.intradayAfterHoursQueue = state.intradayAfterHoursQueue.slice(-30);
      }
      return ensureToday(state, prevClose);
    }

    const intra = syncToNow(state, prevClose);
    const { upper, lower } = getBandLimits(state, intra.prevClose);
    const { dir, deltaWon, volBoost } = calcCatalystTicks(type, weight);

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

  // 전일(들) 08:00~20:00 + 금일 08:00~현재(최대 20:00) 연속 5분봉 시계열 반환
  function getCombinedIntradayBars(state) {
    ensureHistoryContainer(state);
    const combined = [];
    (state.intradayHistory || []).forEach((h) => {
      if (Array.isArray(h.bars)) {
        h.bars.forEach((b) => combined.push(b));
      }
    });
    if (state.intraday && Array.isArray(state.intraday.bars) && state.intraday.bars.length > 0) {
      const todayBars = sanitizeBarsForDate(state.intraday.bars, state.intraday.date, state.intraday.prevClose);
      todayBars.forEach((b) => combined.push(b));
    }
    combined.sort((a, b) => a.ts - b.ts);
    return combined;
  }

  function getSummary(state, prevClose) {
    const todayStr = window.HSPC.getTodayLocalStr();
    const status = getMarketSessionStatus(todayStr, Date.now());
    const intra = syncToNow(state, prevClose);
    const base = intra.prevClose || prevClose || C.IPO_PRICE || 10000;
    const changeWon = intra.currentPrice - base;
    const changePct = Number(((changeWon / base) * 100).toFixed(2));
    const totalVol = (intra.bars || []).reduce((s, b) => s + (b.volume || 0), 0);
    const combinedBars = getCombinedIntradayBars(state);
    return {
      date: intra.date,
      sessionStatus: status,
      open: intra.open,
      high: intra.high,
      low: intra.low,
      close: intra.currentPrice,
      prevClose: base,
      changeWon,
      changePct,
      volume: totalVol,
      barCount: (intra.bars || []).length,
      totalCombinedBars: combinedBars.length,
      afterHoursQueued: (state.intradayAfterHoursQueue || []).length,
      lastActivityMs: intra.lastActivityMs,
      events: intra.events || []
    };
  }

  function buildPreviewBar(state, prevClose) {
    const s = getSummary(state, prevClose);
    // 08:00 개장 전에는 금일 일봉 프리뷰를 만들지 않음
    if (s.sessionStatus === "PRE_MARKET" || s.barCount === 0) return null;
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
    getMarketWindowForDate,
    getMarketSessionStatus,
    ensureToday,
    syncToNow,
    pushCatalyst,
    getCombinedIntradayBars,
    getSummary,
    buildPreviewBar
  };
})();
