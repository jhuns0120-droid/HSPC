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
      events.push({ title: "알바", type: "work", auto: true, desc: "고정 아르바이트 근무 (13:15~21:30)" });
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

  function getEventsForMonth(year, month1Based, customEvents = [], annualEvents = []) {
    const map = new Map();
    const daysInMonth = new Date(year, month1Based, 0).getDate();

    function pushEvent(dateStr, ev) {
      if (!map.has(dateStr)) map.set(dateStr, []);
      map.get(dateStr).push(ev);
    }

    // 1) 정기 실적발표 (인바디/주간/월간/분기/연간)
    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(year, month1Based - 1, day, 9, 0, 0);
      const dStr = toDateStr(dt);
      const earnings = getEarningsForDate(dStr);
      earnings.forEach((e) => pushEvent(dStr, e));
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
        pushEvent(c.date, {
          id: c.id,
          title: c.title,
          type: c.type || "custom",
          auto: false,
          desc: c.desc || ""
        });
      });

    return map;
  }

  return {
    getEventsForMonth
  };
})();
