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

  // KST(UTC+9) 기준 결정론적 슬롯 시드 키 (기기 타임존 차이 무관 동일 파동)
  function getKstSlotSeedKey(ts) {
    const kst = new Date(Number(ts) + 9 * 60 * 60 * 1000);
    return `${kst.getUTCFullYear()}-${pad2(kst.getUTCMonth() + 1)}-${pad2(kst.getUTCDate())}-${pad2(kst.getUTCHours())}${pad2(kst.getUTCMinutes())}`;
  }

  // events 60건 상한 잘림 시 버려진 비-OPEN 촉매 deltaWon을 archivedCatalystWon에 보존해 오탐 차단
  function trimEventsWithArchive(sessionObj, maxEvents = 60) {
    if (!sessionObj || !Array.isArray(sessionObj.events)) return;
    if (sessionObj.archivedCatalystWon === undefined || !Number.isFinite(Number(sessionObj.archivedCatalystWon))) {
      sessionObj.archivedCatalystWon = 0;
    }
    if (sessionObj.events.length <= maxEvents) return;
    const dropCount = sessionObj.events.length - maxEvents;
    const dropped = sessionObj.events.splice(0, dropCount);
    let extra = 0;
    dropped.forEach((ev) => {
      if (!ev || ev.type === "OPEN") return;
      extra += Number(ev.deltaWon) || 0;
    });
    sessionObj.archivedCatalystWon = Number(sessionObj.archivedCatalystWon || 0) + extra;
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

  // 장외 시간(20:00~07:59) + v10.0.2 커스텀 루틴 타임라인(공부 외 전 구간 보호) / 식사·간식·일정·Off-day·시험일 보호
  function isProtectedSlot(ts, state) {
    const d = new Date(ts);
    const mins = d.getHours() * 60 + d.getMinutes();
    if (mins < 8 * 60 || mins >= 20 * 60) return true;
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const Cal = window.HSPC.Calendar;
    if (Cal) {
      if (state) {
        if (state.offDays && state.offDays[dateStr] && state.offDays[dateStr].enabled) return true;
        if (typeof Cal.isExamDate === "function" && Cal.isExamDate(dateStr, state)) return true;
        const layout = state.routineLayouts && state.routineLayouts[dateStr];
        const hasCustomLayout = Boolean(layout && !layout.reset && Array.isArray(layout.blocks));
        if (hasCustomLayout && typeof Cal.buildEffectiveDayTimeline === "function") {
          const tl = Cal.buildEffectiveDayTimeline(dateStr, state);
          return !tl.some((b) => b.kind === "study" && mins >= b.startMin && mins < b.endMin);
        }
      }
      if (Array.isArray(Cal.PROTECTED_MEAL_SLOTS) && Cal.PROTECTED_MEAL_SLOTS.some(([s, e]) => mins >= s && mins < e)) {
        return true;
      }
      if (state && typeof Cal.computeMergedBusyIntervals === "function") {
        const busy = Cal.computeMergedBusyIntervals(dateStr, state);
        if (busy.some(([s, e]) => mins >= s && mins < e)) return true;
      }
    }
    return false;
  }

  function mapTriggerToModeKey(trigger) {
    if (trigger === "WEEKLY_EARNINGS") return "WEEKLY_RERATING";
    if (trigger === "MONTHLY_EARNINGS") return "MONTHLY_RERATING";
    if (trigger === "QUARTERLY_EARNINGS") return "QUARTERLY_RERATING";
    if (trigger === "FRIDAY_CONSENSUS") return "CONSENSUS_PREVIEW";
    return "DAILY_FROZEN";
  }

  // 결정론적 시드 난수 [-1, 1] (새로고침/모바일 동기화 시 동일 파동 재현)
  function seededNoise(seedStr) {
    let h = 2166136261;
    const s = String(seedStr || "");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (((h >>> 0) % 10000) / 5000) - 1;
  }

  // 장중 U자형 유동성·변동성 프로파일 (08:00~09:30 초반 / 09:30~18:30 중반 / 18:30~20:00 마감)
  function getSessionLiquidityMult(ts) {
    const d = new Date(ts);
    const mins = d.getHours() * 60 + d.getMinutes();
    if (mins < 9 * 60 + 30) return { rangeMult: 1.45, volMult: 1.60 };
    if (mins >= 18 * 60 + 30) return { rangeMult: 1.35, volMult: 1.50 };
    return { rangeMult: 1.00, volMult: 1.00 };
  }

  // 소프트 저항 감쇠 이동: softResistancePct 초과 동일 방향 이동 시 0.6x → 0.35x 점진 감쇠 (하드 상·하한은 KRX ±30%만 적용)
  function applySoftResistanceMove(currentPrice, rawDeltaWon, prevClose, softPct, hardLower, hardUpper) {
    const base = Math.max(100, Number(prevClose) || currentPrice || 10000);
    const soft = Math.max(0.005, Number(softPct) || 0.012);
    const delta = Number(rawDeltaWon) || 0;
    if (delta === 0) return clamp(roundTick10(currentPrice), hardLower, hardUpper);

    const dir = delta > 0 ? 1 : -1;
    const softLimit = roundTick10(base * (1 + dir * soft));
    const curDev = (currentPrice - base) / base;
    const isPushingOutward = (dir > 0 && curDev >= 0) || (dir < 0 && curDev <= 0);
    const absDev = Math.abs(curDev);

    let effectiveDelta = delta;
    if (isPushingOutward) {
      if (absDev >= soft) {
        const excessRatio = (absDev - soft) / soft;
        const damp = excessRatio > 1 ? 0.35 : 0.6;
        effectiveDelta = delta * damp;
      } else if ((dir > 0 && currentPrice + delta > softLimit) || (dir < 0 && currentPrice + delta < softLimit)) {
        const freePart = softLimit - currentPrice;
        const overflow = delta - freePart;
        effectiveDelta = freePart + overflow * 0.6;
      }
      // 최소 1틱 반응은 보장 (완전 고착 방지)
      if (Math.abs(effectiveDelta) < (C.KRX_TICK || 10)) {
        effectiveDelta = dir * (C.KRX_TICK || 10);
      }
    }
    return clamp(roundTick10(currentPrice + effectiveDelta), hardLower, hardUpper);
  }

  // 미시 오더북 파동 1봉 생성 (일직선 죽은 봉 방지 + 윗/아랫꼬리 + 소프트 저항 눌림목 + 펀더멘털 평균회귀 스프링)
  function buildMicroBar(dateStr, ts, prevPrice, anchorPrice, lower, upper, dayPrevClose, techScore, techVolMult, inactivityBias, eventTag, extraVol, bandCfg) {
    const liq = getSessionLiquidityMult(ts);
    const modeRangeMult = clamp(Number(bandCfg && bandCfg.rangeMult) || 1.15, 0.8, 2.4);
    const softPct = Math.max(0.005, Number(bandCfg && bandCfg.softPct) || 0.012);
    const effRangeMult = clamp(liq.rangeMult * modeRangeMult, 0.9, 2.8);

    const kstKey = getKstSlotSeedKey(ts);
    const n1 = seededNoise(`${kstKey}-p`);
    const n2 = seededNoise(`${kstKey}-h`);
    const n3 = seededNoise(`${kstKey}-l`);

    // 펀더멘털 기준가 대비 ±0.35% 이상 이격 시 탄성 복원력 작동
    const anchorDev = (anchorPrice - prevPrice) / Math.max(10, prevPrice * 0.0035);
    const springPull = clamp(anchorDev, -1, 1);

    // 소프트 저항선 초과 구간: 차익실현/되돌림 압력(눌림목) + 외향 틱 탄력 감쇠
    const devFromPrev = (prevPrice - dayPrevClose) / Math.max(10, dayPrevClose);
    const absDev = Math.abs(devFromPrev);
    let resistPullback = 0;
    let outwardDamp = 1.0;
    if (absDev > softPct) {
      const excessRatio = (absDev - softPct) / softPct;
      resistPullback = (devFromPrev > 0 ? -1 : 1) * clamp(0.18 + excessRatio * 0.16, 0.18, 0.55);
      outwardDamp = excessRatio > 1 ? 0.35 : 0.6;
    }

    const bias = techScore * 0.45 + springPull * 0.40 + resistPullback + inactivityBias;
    const rawStep = (n1 * 1.9 + bias * 1.35) * effRangeMult;
    let tickMove = Math.round(rawStep);
    if (tickMove === 0) {
      tickMove = n1 >= 0 ? 1 : -1;
    }
    const maxTickStep = Math.max(4, Math.round(4 * Math.min(2.0, modeRangeMult)));
    tickMove = clamp(tickMove, -maxTickStep, maxTickStep);

    // 소프트 저항 초과 방향으로 밀어붙이는 틱은 점진 감쇠 (단, 최소 1틱 파동 유지)
    if (absDev > softPct && ((devFromPrev > 0 && tickMove > 0) || (devFromPrev < 0 && tickMove < 0))) {
      const dir = tickMove > 0 ? 1 : -1;
      tickMove = dir * Math.max(1, Math.round(Math.abs(tickMove) * outwardDamp));
    }

    const closePrice = clamp(roundTick10(prevPrice + tickMove * (C.KRX_TICK || 10)), lower, upper);
    const bodyHi = Math.max(prevPrice, closePrice);
    const bodyLo = Math.min(prevPrice, closePrice);
    const wickUpTicks = Math.max(0, Math.round(Math.abs(n2) * 2.1 * effRangeMult));
    const wickDnTicks = Math.max(0, Math.round(Math.abs(n3) * 2.1 * effRangeMult));
    const high = clamp(roundTick10(bodyHi + wickUpTicks * (C.KRX_TICK || 10)), bodyHi, upper);
    const low = clamp(roundTick10(bodyLo - wickDnTicks * (C.KRX_TICK || 10)), lower, bodyLo);

    const baseVol = (480 + Math.abs(n1) * 420 + Math.abs(tickMove) * 280) * liq.volMult * (techVolMult || 1) * Math.max(1, modeRangeMult * 0.85);
    return {
      ts,
      date: dateStr,
      timeLabel: formatHHMM(ts),
      open: prevPrice,
      high,
      low,
      close: closePrice,
      volume: Math.round(baseVol + (extraVol || 0)),
      eventTag: eventTag || "",
      dayPrevClose
    };
  }

  function getBandLimits(state, prevClose, dateStr) {
    const Engine = window.HSPC.Engine;
    const targetStr = dateStr || window.HSPC.getTodayLocalStr();
    const manualTrigger = state.activeDraft?.reRatingTrigger || state.activeDraft?.sensitivityTrigger || "AUTO";
    const resolved = Engine && Engine.resolveSensitivityTrigger
      ? Engine.resolveSensitivityTrigger(targetStr, manualTrigger)
      : "NONE";
    const modeKey = mapTriggerToModeKey(resolved);
    const modeCfg = (C.SENSITIVITY_MODES && C.SENSITIVITY_MODES[modeKey]) || {
      maxMovePct: 0.012,
      softResistancePct: 0.012,
      catalystMult: 1.0,
      intradayRangeMult: 1.15,
      rangeMult: 1.15
    };
    const hardPct = C.KRX_DAILY_LIMIT_PCT || 0.30;
    const softPct = modeCfg.softResistancePct || modeCfg.maxMovePct || 0.012;
    const catalystMult = modeCfg.catalystMult || 1.0;
    const rangeMult = modeCfg.rangeMult || modeCfg.intradayRangeMult || 1.15;
    const upper = roundTick10(prevClose * (1 + hardPct));
    const lower = roundTick10(prevClose * (1 - hardPct));
    return { upper, lower, hardPct, softPct, maxPct: softPct, catalystMult, rangeMult, modeKey };
  }

  function calcCatalystTicks(type, weight, catalystMult) {
    const w = Number(weight) || 1;
    const absW = Math.abs(w);
    const dir = w >= 0 ? 1 : -1;
    const mult = Math.max(0.5, Number(catalystMult) || 1.0);
    let baseTicks = 1;
    let capTicks = 12;
    let volBoost = 1400;
    if (type === "STUDY") {
      baseTicks = Math.min(6, Math.max(1, Math.round(absW * 0.6)));
      capTicks = 18;
      volBoost = 2200 + absW * 350;
    } else if (type === "TIMER") {
      baseTicks = Math.min(4, Math.max(1, Math.round(absW / 15)));
      capTicks = 12;
      volBoost = 1500 + absW * 60;
    } else if (type === "WORKOUT") {
      baseTicks = Math.min(8, Math.max(3, Math.round(absW / 2500)));
      capTicks = 24;
      volBoost = 4200;
    } else if (type === "TASK") {
      baseTicks = Math.min(4, Math.max(1, Math.round(absW * 0.25)));
      capTicks = 12;
      volBoost = 1600;
    } else if (type === "DISCLOSURE") {
      baseTicks = Math.min(8, Math.max(1, Math.round(absW)));
      capTicks = 20;
      volBoost = 1800 + Math.round(absW * 350);
    } else if (type === "NEWS_STATS") {
      baseTicks = Math.min(6, Math.max(1, Math.round(absW * 1.2)));
      capTicks = 12;
      volBoost = 2400 + Math.round(absW * 450);
    } else if (type === "EXAM_COMPLETED") {
      baseTicks = 8;
      capTicks = 16;
      volBoost = 6000;
    } else if (type === "EARNINGS") {
      // 공식 실적발표 컨센서스 서프라이즈(%) 비례 강한 리레이팅 틱 반영
      baseTicks = Math.min(25, Math.max(4, Math.round(absW * 0.45)));
      capTicks = 60;
      volBoost = 14000 + absW * 450;
    }
    const ticks = Math.min(capTicks, Math.max(1, Math.round(baseTicks * mult)));
    return { dir, ticks, deltaWon: dir * ticks * (C.KRX_TICK || 10), volBoost: Math.round(volBoost * Math.min(2.2, mult)) };
  }

  function computeOpenPrice(state, prevClose, consumeAfterHours, dateStr) {
    const Engine = window.HSPC.Engine;
    const baseClose = roundTick10(prevClose || C.IPO_PRICE || 10000);
    const band = getBandLimits(state, baseClose, dateStr);
    let openPrice = baseClose;

    if (Engine && Engine.evaluatePreMarket && state.activeDraft && state.company) {
      try {
        const pre = Engine.evaluatePreMarket(state.activeDraft, baseClose, state.weeklyGuidance, state.company, {
          marketEvents: state.marketEvents || [],
          state
        });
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
        const { deltaWon } = calcCatalystTicks(item.type, item.weight, band.catalystMult);
        totalDelta += deltaWon;
      });
      afterHoursApplied = state.intradayAfterHoursQueue.length;
      openPrice = applySoftResistanceMove(openPrice, totalDelta, baseClose, band.softPct, band.lower, band.upper);
      state.intradayAfterHoursQueue = [];
    }

    return { openPrice: clamp(openPrice, band.lower, band.upper), afterHoursApplied };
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
    // 기존 히스토리 정화 + 과거 미완성 세션 20:00 마감 보완 (최근 MAX_HISTORY_DAYS일 유지)
    const todayStr = window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : "";
    const cleaned = [];
    const seen = new Set();
    state.intradayHistory.forEach((entry) => {
      if (!entry || !entry.date || seen.has(entry.date)) return;
      const validBars = sanitizeBarsForDate(entry.bars, entry.date, entry.prevClose);
      if (validBars.length > 0) {
        seen.add(entry.date);
        const rec = {
          date: entry.date,
          prevClose: entry.prevClose || validBars[0].open,
          bars: validBars,
          events: Array.isArray(entry.events) ? entry.events.slice() : [],
          archivedCatalystWon: Number(entry.archivedCatalystWon || 0),
          driftWonAccum: Number(entry.driftWonAccum || 0),
          fundamentalAnchor: Number(entry.fundamentalAnchor || 0),
          consensusTriggeredDate: entry.consensusTriggeredDate || ""
        };
        trimEventsWithArchive(rec, 60);
        if (todayStr && rec.date < todayStr) {
          completeSessionBarsToClose(state, rec);
        }
        cleaned.push(rec);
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
        bars: validBars,
        events: Array.isArray(state.intraday.events) ? state.intraday.events.slice() : [],
        archivedCatalystWon: Number(state.intraday.archivedCatalystWon || 0),
        driftWonAccum: Number(state.intraday.driftWonAccum || 0),
        fundamentalAnchor: Number(state.intraday.fundamentalAnchor || 0),
        consensusTriggeredDate: state.intraday.consensusTriggeredDate || ""
      };
      trimEventsWithArchive(record, 60);
      completeSessionBarsToClose(state, record);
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
    const base = intra.prevClose || intra.bars[0].open;
    const hardPct = C.KRX_DAILY_LIMIT_PCT || 0.30;
    const roughLo = roundTick10(base * (1 - hardPct));
    const roughHi = roundTick10(base * (1 + hardPct));
    for (let i = 1; i < intra.bars.length; i++) {
      const prev = filled[filled.length - 1];
      const next = intra.bars[i];
      let t = prev.ts + FIVE_MIN_MS;
      let guard = 0;
      while (t < next.ts && guard < 150) {
        guard += 1;
        const anchor = prev.close + ((next.open - prev.close) * Math.min(1, guard / 6));
        const bar = buildMicroBar(
          intra.date,
          t,
          filled[filled.length - 1].close,
          anchor,
          roughLo,
          roughHi,
          base,
          0,
          1.0,
          0,
          "",
          0,
          { rangeMult: 1.15, softPct: 0.012 }
        );
        filled.push(bar);
        t += FIVE_MIN_MS;
      }
      filled.push(next);
    }
    intra.bars = filled;
    intra.lastBarTs = filled[filled.length - 1].ts;
  }

  // v10.0.3 단일 결정론적 5분봉 슬롯 전진 코어 (syncToNow / replayDateSession / completeSessionBarsToClose 완전 통일)
  function getPriorDailyTech(state, targetDateStr) {
    const Engine = window.HSPC.Engine;
    const priorDaily = Array.isArray(state && state.dailyRecords)
      ? state.dailyRecords.filter((r) => r && r.date < targetDateStr)
      : [];
    return Engine && Engine.evaluateTechnicalSignal && priorDaily.length >= 6
      ? Engine.evaluateTechnicalSignal(priorDaily.map((r) => r.market).filter(Boolean))
      : { score: 0, volMult: 1.0, tags: [] };
  }

  function advanceSlotDeterministic(ctx, curTs, state) {
    const Engine = window.HSPC.Engine;
    const prevBar = ctx.bars[ctx.bars.length - 1];
    const prevPrice = prevBar ? prevBar.close : ctx.openPrice;
    let eventTag = curTs === ctx.closeTs ? "장마감" : "";
    let extraVol = 0;
    let inactivityBias = 0;

    // 금요일 09:00 주간실적발표 D-1 컨센서스 1회 결정론 반영 (명시적 CONSENSUS 보유 시 skip)
    if (ctx.isFriday && curTs >= ctx.fri9Ts && ctx.consensusTriggeredDate !== ctx.dateStr && !ctx.skipAutoConsensus && Engine && Engine.evaluateFridayConsensus) {
      const fri = Engine.evaluateFridayConsensus(state && state.weeklyGuidance, (state && state.weeklyEarningsHistory) || [], ctx.dateStr);
      const rawDeltaWon = Math.round(fri.ticks * ctx.band.catalystMult) * (C.KRX_TICK || 10);
      const prevAnchor = ctx.fundamentalAnchor;
      ctx.fundamentalAnchor = applySoftResistanceMove(prevAnchor, rawDeltaWon, ctx.prevClose, ctx.band.softPct, ctx.band.lower, ctx.band.upper);
      const appliedDelta = ctx.fundamentalAnchor - prevAnchor;
      ctx.consensusTriggeredDate = ctx.dateStr;
      eventTag = fri.label;
      extraVol += fri.volBoost;
      ctx.events.push({
        ts: curTs,
        timeLabel: formatHHMM(curTs),
        type: "CONSENSUS",
        label: `주간실적 예상치 (${fri.label})`,
        rawDeltaWon,
        deltaWon: appliedDelta,
        dedupKey: `consensus-${ctx.dateStr}`
      });
    }

    const protectedNow = isProtectedSlot(curTs, state);
    const inactiveMs = curTs - (ctx.lastActivityMs || ctx.openTs);
    if (inactiveMs >= INACTIVITY_THRESHOLD_MS && !protectedNow) {
      const slotIdx = Math.floor((curTs - ctx.openTs) / FIVE_MIN_MS);
      if (slotIdx % 4 === 0 && ctx.fundamentalAnchor > ctx.driftFloor) {
        const nextAnchor = clamp(roundTick10(ctx.fundamentalAnchor - 10), ctx.driftFloor, ctx.band.upper);
        if (nextAnchor < ctx.fundamentalAnchor) {
          ctx.driftWonAccum = Number(ctx.driftWonAccum || 0) + (ctx.fundamentalAnchor - nextAnchor);
          ctx.fundamentalAnchor = nextAnchor;
          extraVol += 260;
        }
      }
      inactivityBias = -0.18;
    }

    const impBias = (!protectedNow && Engine && typeof Engine.evaluateImplicitConsensus === "function")
      ? Engine.evaluateImplicitConsensus(state).implicitDriftBias
      : 0;
    const effInactivityBias = inactivityBias + clamp(impBias * 200, -0.20, 0.30);

    const recent5m = ctx.bars.slice(-130);
    const intraTech = Engine && Engine.evaluateTechnicalSignal && recent5m.length >= 6
      ? Engine.evaluateTechnicalSignal(recent5m)
      : { score: 0, volMult: 1.0, tags: [] };
    const blendedTechScore = clamp(intraTech.score * 0.70 + ctx.dailyTech.score * 0.30, -1, 1);

    const bar = buildMicroBar(
      ctx.dateStr,
      curTs,
      prevPrice,
      ctx.fundamentalAnchor,
      ctx.band.lower,
      ctx.band.upper,
      ctx.prevClose,
      blendedTechScore,
      intraTech.volMult,
      effInactivityBias,
      eventTag,
      extraVol,
      ctx.band
    );
    ctx.bars.push(bar);
    return bar;
  }

  // v9.8 Phase 0 / v10.0.3: 전일/과거 미완성 5분봉 세션을 20:00 마감 봉까지 동일 코어로 자동 연장 보완
  function completeSessionBarsToClose(state, sessionObj, targetEndTs) {
    if (!sessionObj || !sessionObj.date || !Array.isArray(sessionObj.bars) || sessionObj.bars.length === 0) return false;
    const dateStr = sessionObj.date;
    const { openTs, closeTs } = getMarketWindowForDate(dateStr);
    const endTs = Math.min(closeTs, targetEndTs ? floorTo5Min(targetEndTs) : closeTs);
    const prevClose = Number(sessionObj.prevClose) > 0 ? Number(sessionObj.prevClose) : sessionObj.bars[0].open;
    sessionObj.bars = sanitizeBarsForDate(sessionObj.bars, dateStr, prevClose);
    if (sessionObj.bars.length === 0) return false;
    repairGapsInBars(sessionObj);
    const lastExisting = sessionObj.bars[sessionObj.bars.length - 1];
    if (lastExisting.ts >= endTs) return false;

    const band = getBandLimits(state || {}, prevClose, dateStr);
    const openPrice = sessionObj.bars[0].open || prevClose;
    const initAnchor = Number(sessionObj.fundamentalAnchor) > 0 ? Number(sessionObj.fundamentalAnchor) : lastExisting.close;
    let lastActivityMs = Number(sessionObj.lastActivityMs) || lastExisting.ts;
    if (Array.isArray(sessionObj.events) && sessionObj.events.length > 0) {
      const maxEvTs = Math.max(...sessionObj.events.map((e) => Number(e && e.ts) || 0));
      if (maxEvTs > lastActivityMs) lastActivityMs = maxEvTs;
    }
    const evList = Array.isArray(sessionObj.events) ? sessionObj.events : [];
    const hasConsensusEv = evList.some((e) => e && e.type === "CONSENSUS");
    const ctx = {
      dateStr,
      openTs,
      closeTs,
      prevClose,
      openPrice,
      band,
      driftFloor: Math.max(band.lower, roundTick10(openPrice * 0.992)),
      dailyTech: getPriorDailyTech(state, dateStr),
      isFriday: new Date(`${dateStr}T09:00:00`).getDay() === 5,
      fri9Ts: new Date(`${dateStr}T09:00:00`).getTime(),
      skipAutoConsensus: hasConsensusEv,
      consensusTriggeredDate: hasConsensusEv ? dateStr : (sessionObj.consensusTriggeredDate || ""),
      bars: sessionObj.bars,
      events: evList,
      fundamentalAnchor: initAnchor,
      lastActivityMs,
      driftWonAccum: Number(sessionObj.driftWonAccum || 0),
      archivedCatalystWon: Number(sessionObj.archivedCatalystWon || 0)
    };

    let curTs = lastExisting.ts + FIVE_MIN_MS;
    let guard = 0;
    while (curTs <= endTs && curTs <= closeTs && guard < 160) {
      guard += 1;
      advanceSlotDeterministic(ctx, curTs, state);
      curTs += FIVE_MIN_MS;
    }
    sessionObj.prevClose = prevClose;
    sessionObj.open = ctx.bars[0].open;
    sessionObj.currentPrice = ctx.bars[ctx.bars.length - 1].close;
    sessionObj.high = Math.max(...ctx.bars.map((b) => b.high));
    sessionObj.low = Math.min(...ctx.bars.map((b) => b.low));
    sessionObj.lastBarTs = ctx.bars[ctx.bars.length - 1].ts;
    sessionObj.fundamentalAnchor = ctx.fundamentalAnchor;
    sessionObj.driftWonAccum = ctx.driftWonAccum;
    sessionObj.consensusTriggeredDate = ctx.consensusTriggeredDate;
    sessionObj.events = ctx.events;
    sessionObj.archivedCatalystWon = ctx.archivedCatalystWon;
    trimEventsWithArchive(sessionObj, 60);
    return true;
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
        if (state.intraday.prevClose !== baseClose) {
          cleanedBars.forEach((b) => { b.dayPrevClose = baseClose; });
        }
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
    const { openPrice, afterHoursApplied } = computeOpenPrice(state, baseClose, true, todayStr);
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
      fundamentalAnchor: openPrice,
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
      archivedCatalystWon: 0,
      lastActivityMs: openTs,
      lastBarTs: openTs,
      driftWonAccum: 0,
      consensusTriggeredDate: ""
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

    const band = getBandLimits(state, intra.prevClose, todayStr);
    const openPrice = intra.open || intra.prevClose;
    if (!intra.fundamentalAnchor || intra.fundamentalAnchor <= 0) {
      intra.fundamentalAnchor = openPrice;
    }
    intra.events = Array.isArray(intra.events) ? intra.events : [];
    const hasConsensusEv = intra.events.some((e) => e && e.type === "CONSENSUS");
    const ctx = {
      dateStr: todayStr,
      openTs,
      closeTs,
      prevClose: intra.prevClose,
      openPrice,
      band,
      driftFloor: Math.max(band.lower, roundTick10(openPrice * 0.992)),
      dailyTech: getPriorDailyTech(state, todayStr),
      isFriday: new Date(`${todayStr}T09:00:00`).getDay() === 5,
      fri9Ts: new Date(`${todayStr}T09:00:00`).getTime(),
      skipAutoConsensus: hasConsensusEv,
      consensusTriggeredDate: hasConsensusEv ? todayStr : (intra.consensusTriggeredDate || ""),
      bars: intra.bars,
      events: intra.events,
      fundamentalAnchor: intra.fundamentalAnchor,
      lastActivityMs: intra.lastActivityMs || openTs,
      driftWonAccum: Number(intra.driftWonAccum || 0),
      archivedCatalystWon: Number(intra.archivedCatalystWon || 0)
    };

    let curTs = intra.lastBarTs + FIVE_MIN_MS;
    if (curTs < openTs) curTs = openTs;

    let guard = 0;
    while (curTs <= targetTs && curTs <= closeTs && guard < 160) {
      guard += 1;
      const bar = advanceSlotDeterministic(ctx, curTs, state);
      intra.currentPrice = bar.close;
      intra.high = Math.max(intra.high, bar.high);
      intra.low = Math.min(intra.low, bar.low);
      intra.lastBarTs = curTs;
      curTs += FIVE_MIN_MS;
    }

    intra.fundamentalAnchor = ctx.fundamentalAnchor;
    intra.driftWonAccum = ctx.driftWonAccum;
    intra.consensusTriggeredDate = ctx.consensusTriggeredDate;
    intra.events = ctx.events;
    intra.archivedCatalystWon = ctx.archivedCatalystWon;
    trimEventsWithArchive(intra, 60);
    return intra;
  }

  function pushCatalyst(state, type, weight, label, opts) {
    const records = state.dailyRecords || [];
    const todayStr = window.HSPC.getTodayLocalStr();
    const prevRec = records.slice().reverse().find((r) => r.date < todayStr) || records[records.length - 1];
    const prevClose = prevRec ? prevRec.market.close : (C.IPO_PRICE || 10000);

    ensureHistoryContainer(state);
    const nowMs = Date.now();
    const evTs = opts && typeof opts.ts === "number" && Number.isFinite(opts.ts) ? opts.ts : nowMs;
    const dedupKey = opts && opts.dedupKey ? String(opts.dedupKey) : "";
    const status = getMarketSessionStatus(todayStr, nowMs);

    // 장외 시간(20:00~07:59) 또는 당일 마감 확정 후 → 봉을 움직이지 않고 익일 08:00 시가 갭 대기열에 적립
    if (status !== "OPEN" || isTodayClosed(state, todayStr)) {
      if (dedupKey && state.intradayAfterHoursQueue.some((q) => q && q.dedupKey === dedupKey)) {
        return ensureToday(state, prevClose);
      }
      state.intradayAfterHoursQueue.push({
        ts: evTs,
        timeLabel: formatHHMM(evTs),
        type,
        weight: Number(weight) || 1,
        label: label || type,
        dedupKey
      });
      if (state.intradayAfterHoursQueue.length > 30) {
        state.intradayAfterHoursQueue = state.intradayAfterHoursQueue.slice(-30);
      }
      return ensureToday(state, prevClose);
    }

    const intra = syncToNow(state, prevClose);
    intra.events = Array.isArray(intra.events) ? intra.events : [];
    if (dedupKey && intra.events.some((ev) => ev && ev.dedupKey === dedupKey)) {
      return intra;
    }

    const band = getBandLimits(state, intra.prevClose, todayStr);
    const { upper, lower } = band;
    const { dir, deltaWon, volBoost } = calcCatalystTicks(type, weight, band.catalystMult);

    // 기술적 추세와 촉매 방향이 일치하면 1.25x 증폭, 강한 역추세 저항 시 0.8x 완충
    const Engine = window.HSPC.Engine;
    const intraTech = Engine && Engine.evaluateTechnicalSignal && intra.bars.length >= 6
      ? Engine.evaluateTechnicalSignal(intra.bars.slice(-130))
      : { score: 0 };
    const alignMult = (dir > 0 && intraTech.score > 0.25) || (dir < 0 && intraTech.score < -0.25)
      ? 1.25
      : (dir > 0 && intraTech.score < -0.35) || (dir < 0 && intraTech.score > 0.35)
        ? 0.80
        : 1.0;
    const adjDeltaWon = roundTick10(Math.abs(deltaWon) * alignMult) * dir;

    const lastBar = intra.bars[intra.bars.length - 1];
    const beforePrice = intra.currentPrice;
    const nextPrice = applySoftResistanceMove(beforePrice, adjDeltaWon, intra.prevClose, band.softPct, lower, upper);
    const actualDelta = nextPrice - beforePrice;
    intra.fundamentalAnchor = clamp(roundTick10((intra.fundamentalAnchor || beforePrice) + actualDelta), lower, upper);

    if (lastBar) {
      lastBar.close = nextPrice;
      lastBar.high = Math.max(lastBar.high, nextPrice);
      lastBar.low = Math.min(lastBar.low, nextPrice);
      lastBar.volume = Math.round((lastBar.volume || 0) + volBoost);
      if (label && (dir > 0 || type === "DISCLOSURE" || type === "EXAM_COMPLETED")) {
        lastBar.eventTag = String(label).slice(0, 18);
      }
    }

    intra.currentPrice = nextPrice;
    intra.high = Math.max(intra.high, nextPrice);
    intra.low = Math.min(intra.low, nextPrice);
    if (dir > 0) {
      intra.lastActivityMs = Math.max(Number(intra.lastActivityMs || 0), evTs);
    }
    intra.events.push({
      ts: evTs,
      timeLabel: formatHHMM(evTs),
      type,
      label: label || type,
      weight: Number(weight) || 1,
      rawDeltaWon: adjDeltaWon,
      deltaWon: actualDelta,
      dedupKey
    });
    trimEventsWithArchive(intra, 60);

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
    const dow = window.HSPC.Templates && typeof window.HSPC.Templates.getKoreanDayOfWeek === "function"
      ? window.HSPC.Templates.getKoreanDayOfWeek(s.date)
      : ["일", "월", "화", "수", "목", "금", "토"][new Date(s.date + "T09:00:00").getDay()];
    return {
      date: s.date,
      dayOfWeek: dow,
      market: {
        open: s.open,
        high: s.high,
        low: s.low,
        close: s.close,
        change: s.changeWon,
        changePct: s.changePct,
        volume: Math.max(1000, s.volume)
      }
    };
  }

  // 단일 원천 조회: intraday 또는 intradayHistory에서 특정 날짜의 정화된 5분봉 OHLCV 반환
  function getDaySessionOhlcv(state, dateStr) {
    if (!state || !dateStr) return null;
    let src = null;
    if (state.intraday && state.intraday.date === dateStr && Array.isArray(state.intraday.bars) && state.intraday.bars.length > 0) {
      src = state.intraday;
    } else if (Array.isArray(state.intradayHistory)) {
      const found = state.intradayHistory.find((h) => h && h.date === dateStr && Array.isArray(h.bars) && h.bars.length > 0);
      if (found) src = found;
    }
    if (!src) return null;
    const validBars = sanitizeBarsForDate(src.bars, dateStr, src.prevClose);
    if (!validBars.length) return null;
    const open = validBars[0].open;
    const high = Math.max(...validBars.map((b) => b.high));
    const low = Math.min(...validBars.map((b) => b.low));
    const close = validBars[validBars.length - 1].close;
    const volume = validBars.reduce((s, b) => s + (b.volume || 0), 0);
    const prevClose = Number(src.prevClose) > 0 ? Number(src.prevClose) : (validBars[0].dayPrevClose || open);
    return {
      date: dateStr,
      open,
      high,
      low,
      close,
      volume,
      prevClose,
      barCount: validBars.length
    };
  }

  // dailyRecords 일봉을 5분봉 실측 OHLCV와 1원 단위까지 강제 일치
  function syncDailyRecordFromIntraday(state, dateStr, prevCloseOverride) {
    if (!state || !dateStr || !Array.isArray(state.dailyRecords)) return false;
    const dailyIdx = state.dailyRecords.findIndex((r) => r && r.date === dateStr);
    if (dailyIdx < 0) return false;
    const ohlcv = getDaySessionOhlcv(state, dateStr);
    if (!ohlcv) return false;

    const priorDaily = state.dailyRecords.filter((r) => r && r.date < dateStr);
    const basePrev = Number(prevCloseOverride) > 0
      ? roundTick10(Number(prevCloseOverride))
      : (priorDaily.length && Number(priorDaily[priorDaily.length - 1].market?.close) > 0
          ? roundTick10(Number(priorDaily[priorDaily.length - 1].market.close))
          : roundTick10(ohlcv.prevClose || ohlcv.open));

    const rec = state.dailyRecords[dailyIdx];
    rec.market = rec.market || {};
    rec.market.open = ohlcv.open;
    rec.market.high = Math.max(ohlcv.high, ohlcv.open, ohlcv.close);
    rec.market.low = Math.min(ohlcv.low, ohlcv.open, ohlcv.close);
    rec.market.close = ohlcv.close;
    rec.market.change = ohlcv.close - basePrev;
    rec.market.changePct = Number(((rec.market.change / Math.max(10, basePrev)) * 100).toFixed(2));
    rec.market.volume = Math.max(1000, ohlcv.volume);
    if (state.company && state.company.sharesOutstanding) {
      rec.market.marketCap = ohlcv.close * state.company.sharesOutstanding;
    }
    rec.preMarket = rec.preMarket || {};
    rec.preMarket.expectedOpen = ohlcv.open;
    return true;
  }

  // v9.8 Phase 0: 5분봉 → 일/주/월봉 단방향 SSOT 상시 정합화 (과거 미완성 보완 + 1원 단위 일치 + prevClose 체인 정렬)
  function reconcileDailyWithIntraday(state) {
    if (!state || !Array.isArray(state.dailyRecords)) return false;
    ensureHistoryContainer(state);
    let changed = false;
    const sorted = state.dailyRecords.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
    for (let i = 0; i < sorted.length; i++) {
      const rec = sorted[i];
      if (!rec || !rec.date) continue;
      const prevRec = i > 0 ? sorted[i - 1] : null;
      const prevClose = prevRec && Number(prevRec.market?.close) > 0 ? Number(prevRec.market.close) : undefined;
      if (syncDailyRecordFromIntraday(state, rec.date, prevClose)) {
        changed = true;
      }
    }
    // intraday 및 intradayHistory 각 세션의 dayPrevClose도 직전 마감 일봉 종가와 정렬
    const findPriorClose = (dStr) => {
      const priors = sorted.filter((r) => r && r.date < dStr && Number(r.market?.close) > 0);
      return priors.length ? Number(priors[priors.length - 1].market.close) : 0;
    };
    (state.intradayHistory || []).forEach((h) => {
      if (!h || !h.date || !Array.isArray(h.bars)) return;
      const pc = findPriorClose(h.date);
      if (pc > 0 && h.prevClose !== pc) {
        h.prevClose = pc;
        h.bars.forEach((b) => { b.dayPrevClose = pc; });
        changed = true;
      }
    });
    if (state.intraday && state.intraday.date && Array.isArray(state.intraday.bars)) {
      const pc = findPriorClose(state.intraday.date);
      if (pc > 0 && state.intraday.prevClose !== pc) {
        state.intraday.prevClose = pc;
        state.intraday.bars.forEach((b) => { b.dayPrevClose = pc; });
        changed = true;
      }
    }
    return changed;
  }

  function inferEventTypeFromTag(tag) {
    const s = String(tag || "");
    if (s.includes("분석") || s.includes("통계")) return "NEWS_STATS";
    if (s.includes("공시")) return "DISCLOSURE";
    if (s.includes("운동")) return "WORKOUT";
    if (s.includes("순공") || s.includes("타이머")) return "TIMER";
    if (s.includes("완료:")) return "TASK";
    if (s.includes("실적")) return "EARNINGS";
    if (s.includes("예상치")) return "CONSENSUS";
    return "STUDY";
  }

  function hasIntradayDiscontinuity(sessionObj) {
    if (!sessionObj || !Array.isArray(sessionObj.bars) || sessionObj.bars.length === 0) return false;
    const bars = sessionObj.bars;
    for (let i = 1; i < bars.length; i++) {
      if (!bars[i] || !bars[i - 1]) continue;
      if (bars[i].open !== bars[i - 1].close) return true;
      if (!bars[i].eventTag && Math.abs((bars[i].close || 0) - (bars[i].open || 0)) >= 150) return true;
    }
    const anchor = Number(sessionObj.fundamentalAnchor || 0);
    if (anchor <= 0) return true;
    const openP = Number(sessionObj.open || bars[0].open || 0);
    const evSum = (Array.isArray(sessionObj.events) ? sessionObj.events : []).reduce((sum, ev) => {
      if (!ev || ev.type === "OPEN") return sum;
      return sum + (Number(ev.deltaWon) || 0);
    }, 0);
    const expectedAnchor = openP + Number(sessionObj.archivedCatalystWon || 0) + evSum - Number(sessionObj.driftWonAccum || 0);
    if (Math.abs(anchor - expectedAnchor) >= 50) return true;
    return false;
  }

  // 특정 날짜의 기존 events(원본 rawDeltaWon 보존)를 100% 멱등 동일 코어로 재구성
  function replayDateSession(state, targetDateStr, opts) {
    if (!state || !targetDateStr) return { replayed: false };
    ensureHistoryContainer(state);
    const isActiveMatch = Boolean(state.intraday && state.intraday.date === targetDateStr);
    const histIdx = state.intradayHistory.findIndex((h) => h && h.date === targetDateStr);
    const dailyIdx = Array.isArray(state.dailyRecords)
      ? state.dailyRecords.findIndex((r) => r && r.date === targetDateStr)
      : -1;

    if (!isActiveMatch && histIdx < 0) return { replayed: false };

    const src = isActiveMatch ? state.intraday : state.intradayHistory[histIdx];
    const srcBars = Array.isArray(src.bars) ? src.bars : [];
    const priorDaily = Array.isArray(state.dailyRecords)
      ? state.dailyRecords.filter((r) => r && r.date < targetDateStr)
      : [];
    const oldPrevClose = roundTick10(
      Number(src.prevClose) > 0
        ? Number(src.prevClose)
        : (priorDaily.length ? priorDaily[priorDaily.length - 1].market.close : (C.IPO_PRICE || 10000))
    );
    const forcedPrev = opts && Number(opts.forcePrevClose) > 0 ? roundTick10(Number(opts.forcePrevClose)) : 0;
    const priorClose = priorDaily.length && Number(priorDaily[priorDaily.length - 1].market?.close) > 0
      ? roundTick10(Number(priorDaily[priorDaily.length - 1].market.close))
      : 0;
    const prevClose = forcedPrev || priorClose || oldPrevClose;

    const { openTs, closeTs } = getMarketWindowForDate(targetDateStr);
    const band = getBandLimits(state, prevClose, targetDateStr);
    const { upper, lower } = band;
    const oldOpen = roundTick10(Number(src.open || (srcBars[0] && srcBars[0].open) || oldPrevClose));
    const oldGap = oldOpen - oldPrevClose;
    const openPrice = clamp(roundTick10(prevClose + oldGap), lower, upper);

    const validSrcBars = sanitizeBarsForDate(srcBars, targetDateStr, oldPrevClose);
    const forcedEnd = opts && Number(opts.targetEndTs) > 0 ? floorTo5Min(Number(opts.targetEndTs)) : 0;
    const lastSrcTs = validSrcBars.length > 0 ? validSrcBars[validSrcBars.length - 1].ts : openTs;
    const endTs = dailyIdx >= 0
      ? closeTs
      : clamp(Math.max(forcedEnd, lastSrcTs), openTs, closeTs);

    let rawEvents = Array.isArray(src.events)
      ? src.events.filter((ev) => ev && ev.type && ev.type !== "OPEN" && typeof ev.ts === "number")
          .slice()
          .sort((a, b) => a.ts - b.ts)
      : [];
    // 아카이브 중 events 유실된 구버전 데이터 → bars.eventTag 폴백 복원
    if (rawEvents.length === 0 && validSrcBars.length > 0) {
      rawEvents = validSrcBars
        .filter((b) => b.eventTag && b.eventTag !== "개장" && b.eventTag !== "장마감" && b.eventTag !== "개장(장외반영)")
        .map((b) => ({
          ts: b.ts,
          timeLabel: b.timeLabel || formatHHMM(b.ts),
          type: inferEventTypeFromTag(b.eventTag),
          label: b.eventTag,
          deltaWon: 0
        }));
    }
    const hasExplicitConsensus = rawEvents.some((ev) => ev && ev.type === "CONSENSUS");
    const eventsBySlot = new Map();
    rawEvents.forEach((ev) => {
      const slotTs = clamp(floorTo5Min(ev.ts), openTs, endTs);
      if (!eventsBySlot.has(slotTs)) eventsBySlot.set(slotTs, []);
      eventsBySlot.get(slotTs).push(ev);
    });

    const firstTag = (validSrcBars[0] && validSrcBars[0].eventTag) ? validSrcBars[0].eventTag : "개장";
    const firstBar = {
      ts: openTs,
      date: targetDateStr,
      timeLabel: formatHHMM(openTs),
      open: openPrice,
      high: openPrice,
      low: openPrice,
      close: openPrice,
      volume: (validSrcBars[0] && Number(validSrcBars[0].volume) > 0) ? Math.round(Number(validSrcBars[0].volume)) : 1200,
      eventTag: firstTag,
      dayPrevClose: prevClose
    };
    const existingOpenEv = Array.isArray(src.events) ? src.events.find((ev) => ev && ev.type === "OPEN") : null;
    const ctx = {
      dateStr: targetDateStr,
      openTs,
      closeTs,
      prevClose,
      openPrice,
      band,
      driftFloor: Math.max(lower, roundTick10(openPrice * 0.992)),
      dailyTech: getPriorDailyTech(state, targetDateStr),
      isFriday: new Date(`${targetDateStr}T09:00:00`).getDay() === 5,
      fri9Ts: new Date(`${targetDateStr}T09:00:00`).getTime(),
      skipAutoConsensus: hasExplicitConsensus,
      consensusTriggeredDate: hasExplicitConsensus ? targetDateStr : "",
      bars: [firstBar],
      events: [{
        ts: openTs,
        timeLabel: firstBar.timeLabel,
        type: "OPEN",
        label: (existingOpenEv && existingOpenEv.label) ? String(existingOpenEv.label) : "08:00 정규장 개장",
        deltaWon: openPrice - prevClose
      }],
      fundamentalAnchor: openPrice,
      lastActivityMs: openTs,
      driftWonAccum: 0,
      archivedCatalystWon: Number(src.archivedCatalystWon || 0)
    };

    let curTs = openTs + FIVE_MIN_MS;
    let guard = 0;
    while (curTs <= endTs && curTs <= closeTs && guard < 160) {
      guard += 1;
      const bar = advanceSlotDeterministic(ctx, curTs, state);

      const slotEvs = eventsBySlot.get(curTs) || [];
      slotEvs.forEach((ev) => {
        const lbl = String(ev.label || ev.type || "");
        const isNegLabel = lbl.includes("취소") || lbl.includes("하락") || lbl.includes("미달");
        const hasRaw = ev.rawDeltaWon !== undefined && Number.isFinite(Number(ev.rawDeltaWon));
        let rawDelta = hasRaw ? Number(ev.rawDeltaWon) : Number(ev.deltaWon);
        let volBoost = 2200;
        if (!hasRaw && (!Number.isFinite(rawDelta) || rawDelta === 0)) {
          const fallbackW = ev.type === "WORKOUT" ? 8000 : ev.type === "STUDY" ? 3 : ev.type === "TASK" ? 4 : ev.type === "DISCLOSURE" ? 1 : 10;
          const evWeight = Number.isFinite(Number(ev.weight)) && Number(ev.weight) !== 0
            ? Number(ev.weight)
            : (isNegLabel ? -fallbackW : fallbackW);
          const est = calcCatalystTicks(ev.type, evWeight, band.catalystMult);
          rawDelta = est.deltaWon;
          volBoost = est.volBoost;
        }
        const beforeP = bar.close;
        const nextP = applySoftResistanceMove(beforeP, rawDelta, prevClose, band.softPct, lower, upper);
        const appliedDelta = nextP - beforeP;
        ctx.fundamentalAnchor = clamp(roundTick10(ctx.fundamentalAnchor + appliedDelta), lower, upper);
        bar.close = nextP;
        bar.high = Math.max(bar.high, nextP);
        bar.low = Math.min(bar.low, nextP);
        bar.volume = Math.round(bar.volume + volBoost);
        if (lbl && (appliedDelta !== 0 || ev.type === "DISCLOSURE" || ev.type === "EXAM_COMPLETED")) bar.eventTag = lbl.slice(0, 18);
        if (appliedDelta >= 0 || ev.type === "DISCLOSURE" || ev.type === "EXAM_COMPLETED") ctx.lastActivityMs = Math.max(ctx.lastActivityMs, ev.ts);
        // 원본 rawDeltaWon 영구 보존 (N회 리플레이 100% 멱등 보장)
        ctx.events.push(Object.assign({}, ev, {
          rawDeltaWon: hasRaw ? Number(ev.rawDeltaWon) : rawDelta,
          deltaWon: appliedDelta
        }));
      });

      curTs += FIVE_MIN_MS;
    }

    const rebuiltBars = ctx.bars;
    const high = Math.max(...rebuiltBars.map((b) => b.high));
    const low = Math.min(...rebuiltBars.map((b) => b.low));
    const close = rebuiltBars[rebuiltBars.length - 1].close;
    const totalVol = rebuiltBars.reduce((s, b) => s + (b.volume || 0), 0);

    const finalized = {
      date: targetDateStr,
      prevClose,
      open: openPrice,
      currentPrice: close,
      fundamentalAnchor: ctx.fundamentalAnchor,
      high,
      low,
      bars: rebuiltBars,
      events: ctx.events,
      archivedCatalystWon: ctx.archivedCatalystWon,
      lastActivityMs: ctx.lastActivityMs,
      lastBarTs: rebuiltBars[rebuiltBars.length - 1].ts,
      driftWonAccum: ctx.driftWonAccum,
      consensusTriggeredDate: ctx.consensusTriggeredDate
    };
    trimEventsWithArchive(finalized, 60);

    if (isActiveMatch) {
      state.intraday = Object.assign({}, src, finalized);
    }
    if (histIdx >= 0) {
      state.intradayHistory[histIdx] = {
        date: targetDateStr,
        prevClose,
        bars: rebuiltBars,
        events: finalized.events,
        archivedCatalystWon: finalized.archivedCatalystWon,
        driftWonAccum: finalized.driftWonAccum,
        fundamentalAnchor: finalized.fundamentalAnchor,
        consensusTriggeredDate: finalized.consensusTriggeredDate
      };
    }
    if (dailyIdx >= 0) {
      syncDailyRecordFromIntraday(state, targetDateStr, prevClose);
    }

    return {
      replayed: true,
      date: targetDateStr,
      prevClose,
      barCount: rebuiltBars.length,
      open: openPrice,
      high,
      low,
      close,
      volume: totalVol
    };
  }

  return {
    getMarketWindowForDate,
    getMarketSessionStatus,
    getKstSlotSeedKey,
    advanceSlotDeterministic,
    ensureToday,
    syncToNow,
    pushCatalyst,
    getCombinedIntradayBars,
    getSummary,
    buildPreviewBar,
    getDaySessionOhlcv,
    syncDailyRecordFromIntraday,
    completeSessionBarsToClose,
    reconcileDailyWithIntraday,
    repairGapsInBars,
    hasIntradayDiscontinuity,
    replayDateSession
  };
})();
