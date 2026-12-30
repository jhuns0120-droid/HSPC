/**
 * HSPC Corp. IR & Macro Calendar Engine
 * Auto-generates:
 *  - Every Monday: 인바디 실적발표
 *  - Every Saturday: 주간 실적발표
 *  - Month-end: 월간 실적발표 (merged with 분기 실적발표 on quarter-ends & 연간 on Dec 31)
 *  - D-1 before every earnings event: 증권가 예상치 리포트 발행
 *  - 2026~2027 Bank of Korea MPC (금통위) & Federal Reserve FOMC dates
 *  - Custom user-added events
 */
window.HSPC = window.HSPC || {};

window.HSPC.Calendar = (function () {
  // v10.0 기본 루틴 원본 시간표 (07:00~24:00 · 공부 5블럭 합계 540분)
  const STUDY_BLOCKS = [
    [480, 600],   // 08:00~10:00 (120m)
    [660, 780],   // 11:00~13:00 (120m)
    [810, 930],   // 13:30~15:30 (120m)
    [960, 1050],  // 16:00~17:30 (90m)
    [1110, 1200]  // 18:30~20:00 (90m)
  ];

  const PROTECTED_MEAL_SLOTS = [
    [600, 660],   // 10:00~11:00 아침
    [780, 810],   // 13:00~13:30 간식1
    [930, 960],   // 15:30~16:00 간식2
    [1050, 1110]  // 17:30~18:30 저녁
  ];

  const ROUTINE_BLOCKS = [
    { id: "wake", startMin: 420, endMin: 480, label: "기상", kind: "routine", drift: "off", items: [
      { id: "wake_bed", label: "침대 정리 및 방향제", optional: false, habitId: null, mandalaId: "p5-0" },
      { id: "supp_am", label: "아르기닌+유산균+물 300ml", optional: false, habitId: "hb-supp-am", mandalaId: "p3-7" },
      { id: "wake_weigh", label: "체중 측정", optional: false, habitId: "hb-weigh", mandalaId: "p4-0" },
      { id: "wake_data", label: "데이터 입력 (체중·수면시간·전일 주식 변동)", optional: false, habitId: "hb-stock", mandalaId: "p6-2" },
      { id: "wake_body", label: "바디 체크", optional: false, habitId: null, mandalaId: "p4-2" },
      { id: "wake_shower", label: "샤워", optional: false, habitId: null, mandalaId: "p5-0" },
      { id: "wake_smoothie", label: "프로틴 스무디", optional: false, habitId: null, mandalaId: "p4-6" }
    ]},
    { id: "s1", startMin: 480, endMin: 600, label: "공부1", kind: "study", drift: "on", items: [] },
    { id: "brk", startMin: 600, endMin: 660, label: "아침", kind: "meal", drift: "pause", items: [
      { id: "brk_meal", label: "아침", optional: false, habitId: null, mandalaId: "p4-5" },
      { id: "supp_brk", label: "비타민+실리마린+오메가3", optional: false, habitId: "hb-supp-brk", mandalaId: "p3-7" },
      { id: "brk_brush", label: "양치질", optional: false, habitId: null, mandalaId: "p5-1" }
    ]},
    { id: "s2", startMin: 660, endMin: 780, label: "공부2", kind: "study", drift: "on", items: [] },
    { id: "snk1", startMin: 780, endMin: 810, label: "간식", kind: "meal", drift: "pause", items: [] },
    { id: "s3", startMin: 810, endMin: 930, label: "공부3", kind: "study", drift: "on", items: [] },
    { id: "snk2", startMin: 930, endMin: 960, label: "간식", kind: "meal", drift: "pause", items: [] },
    { id: "s4", startMin: 960, endMin: 1050, label: "공부4", kind: "study", drift: "on", items: [] },
    { id: "din", startMin: 1050, endMin: 1110, label: "저녁", kind: "meal", drift: "pause", items: [
      { id: "din_meal", label: "저녁", optional: false, habitId: null, mandalaId: "p4-6" },
      { id: "din_brush", label: "양치질", optional: false, habitId: null, mandalaId: "p5-1" }
    ]},
    { id: "s5", startMin: 1110, endMin: 1200, label: "공부5", kind: "study", drift: "on", items: [] },
    { id: "wo", startMin: 1200, endMin: 1320, label: "운동+샤워", kind: "workout", drift: "off", items: [
      { id: "wo_ex", label: "운동", optional: false, habitId: null, mandalaId: "p3-3" },
      { id: "wo_shower", label: "샤워", optional: false, habitId: null, mandalaId: "p3-7" }
    ]},
    { id: "bed", startMin: 1320, endMin: 1440, label: "취침", kind: "routine", drift: "off", items: [
      { id: "bed_pocari", label: "[포카리]", optional: true, habitId: null, mandalaId: "p4-5" },
      { id: "supp_pm", label: "크레아틴", optional: false, habitId: "hb-supp-pm", mandalaId: "p3-7" },
      { id: "bed_commit", label: "데이터 입력 실적 확정", optional: false, habitId: null, mandalaId: "p8-1" },
      { id: "bed_brush", label: "양치질", optional: false, habitId: null, mandalaId: "p5-1" },
      { id: "bed_plan", label: "계획 및 패치사항 정리", optional: false, habitId: null, mandalaId: "p8-0" },
      { id: "bed_media", label: "[미디어]", optional: true, habitId: "hb-media", mandalaId: "p7-7" },
      { id: "bed_read", label: "[독서]", optional: true, habitId: null, mandalaId: "p8-7" }
    ]}
  ];

  function parseHHMM(str) {
    const m = String(str || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    if (h < 0 || h > 24 || mm < 0 || mm > 59) return null;
    return h * 60 + mm;
  }

  function mergeIntervals(intervals) {
    const valid = (intervals || [])
      .filter((x) => Array.isArray(x) && x[1] > x[0])
      .map((x) => [Math.max(0, x[0]), Math.min(1440, x[1])])
      .sort((a, b) => a[0] - b[0]);
    if (!valid.length) return [];
    const out = [valid[0].slice()];
    for (let i = 1; i < valid.length; i++) {
      const prev = out[out.length - 1];
      if (valid[i][0] <= prev[1]) prev[1] = Math.max(prev[1], valid[i][1]);
      else out.push(valid[i].slice());
    }
    return out;
  }

  function isExamDate(dateStr, state) {
    const plans = (state && state.plans) || {};
    return Object.values(plans).some((p) => (p && Array.isArray(p.annualEvents) ? p.annualEvents : []).some((ae) =>
      ae && ae.category === "exam" && dateStr >= ae.startDate && dateStr <= (ae.endDate || ae.startDate)
    ));
  }

  const ROUTINE_BY_ID = new Map(ROUTINE_BLOCKS.map((b) => [b.id, b]));
  const TRACK_START_MIN = 420;  // 07:00
  const TRACK_END_MIN = 1440;   // 24:00
  const MIN_ROUTINE_PIECE_MIN = 15;

  function subtractIntervals(startMin, endMin, blockedIntervals) {
    if (endMin <= startMin) return [];
    const blocked = mergeIntervals(blockedIntervals || []);
    let segs = [[startMin, endMin]];
    blocked.forEach(([bs, be]) => {
      const next = [];
      segs.forEach(([ss, se]) => {
        if (be <= ss || bs >= se) {
          next.push([ss, se]);
        } else {
          if (bs > ss) next.push([ss, bs]);
          if (be < se) next.push([be, se]);
        }
      });
      segs = next;
    });
    return segs.filter(([s, e]) => (e - s) >= MIN_ROUTINE_PIECE_MIN);
  }

  function getDayTimedEvents(dateStr, state) {
    const out = [];
    const dow = new Date(`${dateStr}T09:00:00`).getDay();
    const customs = (state && Array.isArray(state.customEvents)) ? state.customEvents : [];
    const sunId = `sun-work-${dateStr}`;
    const sunDeleted = Boolean(state && state.deletedIds && state.deletedIds.customEvents && state.deletedIds.customEvents[sunId]);
    const sunOverridden = customs.some((e) => e && (e.id === sunId || (e.date === dateStr && e.overridesAuto === "sun-work")));
    // 일요일 고정 알바 (13:15~22:30, 전 120분 / 후 60분 이동 · 사용자 수정/삭제 오버라이드 존중)
    if (dow === 0 && !sunDeleted && !sunOverridden) {
      out.push({
        id: sunId,
        title: "알바",
        type: "work",
        startMin: 795,
        endMin: 1350,
        preTravelMin: 120,
        postTravelMin: 60
      });
    }
    customs.forEach((ev) => {
      if (!ev || ev.date !== dateStr) return;
      const st = parseHHMM(ev.startTime);
      const en = parseHHMM(ev.endTime);
      if (st === null || en === null || en <= st) return;
      out.push({
        id: String(ev.id || `ev-${dateStr}-${st}-${en}`),
        title: String(ev.title || "일정"),
        type: String(ev.type || "custom"),
        startMin: st,
        endMin: en,
        preTravelMin: Math.max(0, Number(ev.preTravelMin) || 0),
        postTravelMin: Math.max(0, Number(ev.postTravelMin) || 0)
      });
    });
    return out;
  }

  function computeMergedBusyIntervals(dateStr, state) {
    const raw = [];
    getDayTimedEvents(dateStr, state).forEach((ev) => {
      raw.push([Math.max(0, ev.startMin - ev.preTravelMin), Math.min(1440, ev.endMin + ev.postTravelMin)]);
    });
    return mergeIntervals(raw);
  }

  function buildEffectiveDayTimeline(dateStr, state) {
    const layout = state && state.routineLayouts && state.routineLayouts[dateStr];
    const hasCustom = Boolean(layout && !layout.reset && Array.isArray(layout.blocks));
    const baseRoutines = (hasCustom ? layout.blocks : ROUTINE_BLOCKS)
      .filter((b) => b && Number.isFinite(Number(b.startMin)) && Number.isFinite(Number(b.endMin)))
      .map((b) => {
        const baseId = String(b.baseId || b.id || "");
        const orig = ROUTINE_BY_ID.get(baseId);
        const s = Math.max(TRACK_START_MIN, Math.min(TRACK_END_MIN, Number(b.startMin)));
        const e = Math.max(TRACK_START_MIN, Math.min(TRACK_END_MIN, Number(b.endMin)));
        return {
          id: String(b.id || baseId),
          baseId,
          startMin: s,
          endMin: e,
          label: String(b.label || (orig ? orig.label : "")),
          kind: String(b.kind || (orig ? orig.kind : "routine")),
          drift: String(b.drift || (orig ? orig.drift : "off")),
          locked: false,
          items: orig && Array.isArray(orig.items) ? orig.items : []
        };
      })
      .filter((b) => b.endMin - b.startMin >= MIN_ROUTINE_PIECE_MIN);

    const eventBlocks = [];
    const travelRaw = [];
    getDayTimedEvents(dateStr, state).forEach((ev) => {
      const es = Math.max(TRACK_START_MIN, ev.startMin);
      const ee = Math.min(TRACK_END_MIN, ev.endMin);
      if (ee > es) {
        eventBlocks.push({
          id: `ev-${ev.id}`,
          baseId: `ev-${ev.id}`,
          startMin: es,
          endMin: ee,
          label: ev.title,
          kind: "event",
          drift: "pause",
          locked: true,
          eventId: ev.id,
          items: []
        });
      }
      if (ev.preTravelMin > 0) {
        const ts = Math.max(TRACK_START_MIN, ev.startMin - ev.preTravelMin);
        const te = Math.min(TRACK_END_MIN, ev.startMin);
        if (te > ts) {
          travelRaw.push({
            id: `tr-pre-${ev.id}`,
            baseId: `tr-pre-${ev.id}`,
            startMin: ts,
            endMin: te,
            label: "이동",
            kind: "travel",
            drift: "pause",
            locked: true,
            eventId: ev.id,
            items: []
          });
        }
      }
      if (ev.postTravelMin > 0) {
        const ts = Math.max(TRACK_START_MIN, ev.endMin);
        const te = Math.min(TRACK_END_MIN, ev.endMin + ev.postTravelMin);
        if (te > ts) {
          travelRaw.push({
            id: `tr-post-${ev.id}`,
            baseId: `tr-post-${ev.id}`,
            startMin: ts,
            endMin: te,
            label: "이동",
            kind: "travel",
            drift: "pause",
            locked: true,
            eventId: ev.id,
            items: []
          });
        }
      }
    });

    // 본 일정이 여러 개 겹치는 경우 이동 블록보다 본 일정을 우선 표시
    const coreBlocked = mergeIntervals(eventBlocks.map((b) => [b.startMin, b.endMin]));
    const travelBlocks = [];
    travelRaw.forEach((tb) => {
      let segs = [[tb.startMin, tb.endMin]];
      coreBlocked.forEach(([bs, be]) => {
        const next = [];
        segs.forEach(([ss, se]) => {
          if (be <= ss || bs >= se) next.push([ss, se]);
          else {
            if (bs > ss) next.push([ss, bs]);
            if (be < se) next.push([be, se]);
          }
        });
        segs = next;
      });
      segs.forEach(([ss, se], idx) => {
        if (se > ss) {
          travelBlocks.push(Object.assign({}, tb, {
            id: idx === 0 ? tb.id : `${tb.id}__p${idx + 1}`,
            startMin: ss,
            endMin: se
          }));
        }
      });
    });

    const lockedBlocks = eventBlocks.concat(travelBlocks);
    const blocked = mergeIntervals(lockedBlocks.map((b) => [b.startMin, b.endMin]));
    const result = [];

    baseRoutines.forEach((r) => {
      const pieces = subtractIntervals(r.startMin, r.endMin, blocked);
      pieces.forEach(([ps, pe], idx) => {
        result.push({
          id: idx === 0 ? r.id : `${r.id}__p${idx + 1}`,
          baseId: r.baseId || r.id,
          startMin: ps,
          endMin: pe,
          label: r.label,
          kind: r.kind,
          drift: r.drift,
          locked: false,
          items: r.items
        });
      });
    });

    return result
      .concat(lockedBlocks)
      .sort((a, b) => a.startMin - b.startMin || (a.locked === b.locked ? 0 : (a.locked ? 1 : -1)));
  }

  function computeAvailableStudyMinutes(dateStr, state) {
    const isOff = Boolean(state && state.offDays && state.offDays[dateStr] && state.offDays[dateStr].enabled);
    if (isOff || isExamDate(dateStr, state)) return 0;
    return buildEffectiveDayTimeline(dateStr, state)
      .filter((b) => b.kind === "study")
      .reduce((sum, b) => sum + Math.max(0, b.endMin - b.startMin), 0);
  }

  function computeWeeklyStudyAllocation(weekDates, targetMinutes, state, roundStep) {
    const step = Number(roundStep) === 60 ? 60 : 30;
    const tgt = Math.max(0, Math.round(Number(targetMinutes) || 0));
    const avails = (weekDates || []).map((d) => ({ date: d, avail: computeAvailableStudyMinutes(d, state) }));
    const totalAvail = avails.reduce((s, x) => s + x.avail, 0);
    if (!totalAvail || !tgt) {
      const zero = {};
      avails.forEach((x) => { zero[x.date] = 0; });
      return zero;
    }
    const alloc = avails.map((x) => {
      const raw = Math.min(tgt * (x.avail / totalAvail), x.avail);
      const rounded = Math.min(x.avail, Math.round(raw / step) * step);
      return { date: x.date, avail: x.avail, minutes: rounded };
    });
    let diff = tgt - alloc.reduce((s, x) => s + x.minutes, 0);
    let guard = 0;
    while (Math.abs(diff) >= 1 && guard < 100) {
      guard += 1;
      const candidates = alloc
        .filter((x) => (diff > 0 ? x.minutes < x.avail : x.minutes > 0))
        .sort((a, b) => (diff > 0 ? (b.avail - b.minutes) - (a.avail - a.minutes) : b.minutes - a.minutes));
      if (!candidates.length) break;
      const pick = candidates[0];
      const delta = diff > 0 ? Math.min(diff, pick.avail - pick.minutes) : -Math.min(Math.abs(diff), pick.minutes);
      pick.minutes += delta;
      diff -= delta;
    }
    const out = {};
    alloc.forEach((x) => { out[x.date] = x.minutes; });
    return out;
  }

  // 한국은행 금통위 통화정책방향 결정회의 (2026~2027 공식 일정)
  const BOK_DATES = [
    "2026-01-15", "2026-02-26", "2026-04-10", "2026-05-28",
    "2026-07-16", "2026-08-27", "2026-10-22", "2026-11-26",
    "2027-01-14", "2027-02-25", "2027-04-09", "2027-05-27",
    "2027-07-15", "2027-08-26", "2027-10-15", "2027-11-25"
  ];

  // 미국 연준 FOMC 정례회의 결정일 (회의 2일차 현지 발표일 기준)
  const FOMC_DATES = [
    { date: "2026-01-28", note: "1월 FOMC" },
    { date: "2026-03-18", note: "3월 FOMC (SEP)" },
    { date: "2026-04-29", note: "4월 FOMC" },
    { date: "2026-06-17", note: "6월 FOMC (SEP)" },
    { date: "2026-07-29", note: "7월 FOMC" },
    { date: "2026-09-16", note: "9월 FOMC (SEP)" },
    { date: "2026-10-28", note: "10월 FOMC" },
    { date: "2026-12-09", note: "12월 FOMC (SEP · KST 12/10 새벽)" },
    { date: "2027-01-27", note: "1월 FOMC" },
    { date: "2027-03-17", note: "3월 FOMC" },
    { date: "2027-04-28", note: "4월 FOMC" },
    { date: "2027-06-09", note: "6월 FOMC" },
    { date: "2027-07-28", note: "7월 FOMC" },
    { date: "2027-09-15", note: "9월 FOMC" },
    { date: "2027-10-27", note: "10월 FOMC (통화정책 전략회의)" },
    { date: "2027-11-17", note: "11월 FOMC" }
  ];

  function toDateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDays(dateStr, delta) {
    const d = new Date(dateStr + "T09:00:00");
    d.setDate(d.getDate() + delta);
    return toDateStr(d);
  }

  function getHspcWeekInfo(dateObj) {
    if (window.HSPC && window.HSPC.WeekUtils && window.HSPC.WeekUtils.getWeekMetaForDate) {
      const meta = window.HSPC.WeekUtils.getWeekMetaForDate(toDateStr(dateObj));
      return { yy: meta.yy, weekNum: meta.weekNum };
    }
    const sun = new Date(dateObj);
    sun.setDate(dateObj.getDate() - dateObj.getDay());
    const wed = new Date(sun);
    wed.setDate(sun.getDate() + 3);
    const y = wed.getFullYear();
    const firstWed = y === 2026
      ? new Date(2025, 11, 31, 9, 0, 0)
      : (() => {
          const jan1 = new Date(y, 0, 1, 9, 0, 0);
          const off = (3 - jan1.getDay() + 7) % 7;
          return new Date(y, 0, 1 + off, 9, 0, 0);
        })();
    const weekNum = Math.max(1, Math.round((wed - firstWed) / (7 * 86400000)) + 1);
    return { yy: String(y).slice(2), weekNum };
  }

  function getEarningsForDate(dateStr) {
    const d = new Date(dateStr + "T09:00:00");
    const dow = d.getDay(); // 0=일, 1=월, ..., 6=토
    const yy = String(d.getFullYear()).slice(2);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const lastDayOfMonth = new Date(d.getFullYear(), month, 0).getDate();
    const events = [];

    if (dow === 0) {
      events.push({
        id: `sun-work-${dateStr}`,
        date: dateStr,
        title: "알바",
        type: "work",
        auto: true,
        editable: true,
        startTime: "13:15",
        endTime: "22:30",
        preTravelMin: 120,
        postTravelMin: 60,
        desc: "13:15~22:30"
      });
    }
    if (dow === 1) {
      events.push({ title: "인바디 실적발표", type: "ir", auto: true, desc: "직전 주(W-1) 체성분 후행 확정 공시" });
    }
    if (dow === 6) {
      const wk = getHspcWeekInfo(d);
      events.push({ title: `${wk.yy}년 ${wk.weekNum}W 실적발표`, type: "ir", auto: true, desc: "주간 손익·지표 확정 및 차주 가이던스" });
    }
    if (day === lastDayOfMonth) {
      const isQuarterEnd = month === 3 || month === 6 || month === 9 || month === 12;
      const isYearEnd = month === 12;
      if (isYearEnd) {
        events.push({
          title: `${yy}년 12월·4Q·연간 실적발표`,
          type: "ir-major",
          auto: true,
          desc: `${yy}년 12월 월간 + 4Q 분기 + 연간 결산 통합 공시`
        });
      } else if (isQuarterEnd) {
        events.push({
          title: `${yy}년 ${month}월·${month / 3}Q 실적발표`,
          type: "ir-major",
          auto: true,
          desc: `${yy}년 ${month}월 월간 + ${month / 3}Q 분기 통합 실적발표`
        });
      } else {
        events.push({
          title: `${yy}년 ${month}월 실적발표`,
          type: "ir-major",
          auto: true,
          desc: `${yy}년 ${month}월 월간 결산 및 익월 가이던스`
        });
      }
    }
    return events;
  }

  function getEventsForMonth(year, month1Based, customEvents = [], annualEvents = [], deletedCustomIds = {}) {
    const map = new Map();
    const daysInMonth = new Date(year, month1Based, 0).getDate();
    const delMap = deletedCustomIds && typeof deletedCustomIds === "object" ? deletedCustomIds : {};

    function pushEvent(dateStr, ev) {
      if (!map.has(dateStr)) map.set(dateStr, []);
      map.get(dateStr).push(ev);
    }

    // 1) 정기 실적발표 (인바디/주간/월간/분기/연간) 및 일요일 알바 (사용자 편집/삭제 오버라이드 존중)
    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(year, month1Based - 1, day, 9, 0, 0);
      const dStr = toDateStr(dt);
      const earnings = getEarningsForDate(dStr);
      earnings.forEach((e) => {
        if (e.id && e.id.startsWith("sun-work-")) {
          if (delMap[e.id]) return;
          const overridden = (customEvents || []).some((c) => c && (c.id === e.id || (c.date === dStr && c.overridesAuto === "sun-work")));
          if (overridden) return;
        }
        pushEvent(dStr, e);
      });
    }

    // 2) 한국 금통위 & 미국 FOMC
    const prefix = `${year}-${String(month1Based).padStart(2, "0")}`;
    BOK_DATES.filter((d) => d.startsWith(prefix)).forEach((d) => {
      pushEvent(d, {
        title: "한국 금통위 (기준금리)",
        type: "macro",
        auto: true,
        desc: "한국은행 금융통화위원회 통화정책방향 결정회의 (사모사채 기준금리 영향)"
      });
    });

    FOMC_DATES.filter((f) => f.date.startsWith(prefix)).forEach((f) => {
      pushEvent(f.date, {
        title: f.note,
        type: "macro",
        auto: true,
        desc: "미국 연준 기준금리 결정 및 점도표/성명서"
      });
    });

    // 3) 연간 주요 일정 (시험·원서접수·합격자발표·개인일정 · 기간 일정 자동 전개)
    (annualEvents || []).forEach((ae) => {
      if (!ae || !ae.startDate) return;
      const start = new Date(ae.startDate + "T09:00:00");
      const end = new Date((ae.endDate || ae.startDate) + "T09:00:00");
      const cur = new Date(start);
      let guard = 0;
      while (cur <= end && guard < 366) {
        const dStr = toDateStr(cur);
        if (dStr.startsWith(prefix)) {
          const isRange = ae.endDate && ae.endDate !== ae.startDate;
          pushEvent(dStr, {
            id: ae.id,
            title: ae.title,
            type: ae.category === "exam" ? "ir-major" : ae.category === "exam-result" ? "consensus" : "custom",
            auto: true,
            desc: isRange ? `${ae.startDate} ~ ${ae.endDate} (연간계획 연동)` : "연간계획 주요 일정"
          });
        }
        cur.setDate(cur.getDate() + 1);
        guard++;
      }
    });

    // 4) 사용자 커스텀 일정
    (customEvents || [])
      .filter((c) => c.date && c.date.startsWith(prefix))
      .forEach((c) => {
        const timeNote = c.startTime && c.endTime ? `${c.startTime}~${c.endTime}` : "";
        pushEvent(c.date, {
          id: c.id,
          date: c.date,
          title: c.title,
          type: c.type || "custom",
          startTime: c.startTime || "",
          endTime: c.endTime || "",
          preTravelMin: Number(c.preTravelMin) || 0,
          postTravelMin: Number(c.postTravelMin) || 0,
          overridesAuto: c.overridesAuto || "",
          auto: false,
          editable: true,
          desc: c.desc || timeNote
        });
      });

    return map;
  }

  return {
    getEventsForMonth,
    STUDY_BLOCKS,
    PROTECTED_MEAL_SLOTS,
    ROUTINE_BLOCKS,
    mergeIntervals,
    isExamDate,
    computeMergedBusyIntervals,
    subtractIntervals,
    buildEffectiveDayTimeline,
    computeAvailableStudyMinutes,
    computeWeeklyStudyAllocation
  };
})();
