/**
 * HSPC Corp. v10.0.1 — True WBS 2-Level Hierarchical Gantt Chart
 * Exposes: window.HSPC.GanttChart
 * - Continuous full-year timeline (2026-52W · 53W ~ 2027-01W ~ 52W, 54 columns) — NO quarter/month slice filter
 * - Density zoom controls column width only: year (28px) / quarter (54px) / month (88px)
 * - Level 1 Summary Bar (8 Mandalart Pillars): spans first..last active week + completion %
 * - Level 2 Activity Bar (Monthly goals & weekly tasks): indented continuous bars, click jumps to week board
 * - Full-height vertical TODAY crimson line (#8C0027) + official exam diamond markers
 */
window.HSPC = window.HSPC || {};

window.HSPC.GanttChart = (function () {
  const PILLAR_LABELS = {
    1: "1. PSAT+헌법",
    2: "2. 기상학",
    3: "3. 운동",
    4: "4. 식단",
    5: "5. 휴식",
    6: "6. 자산",
    7: "7. 신야적지",
    8: "8. 계획"
  };

  const DENSITY_WIDTHS = {
    year: 28,
    quarter: 54,
    month: 88
  };

  let densityMode = "quarter"; // "year" | "quarter" | "month"
  const expandedPillars = new Set([1, 2]);

  function esc(s) {
    return window.HSPC.escapeHtml ? window.HSPC.escapeHtml(s) : String(s == null ? "" : s);
  }

  function buildWeekAxis(plan) {
    const metaMap = window.HSPC.WEEK_META_2027 || {};
    const weeksObj = (plan && plan.cascade && plan.cascade.weeks) || {};
    const keys = Object.keys(weeksObj).filter((k) => k >= "2026-12-W52").sort();
    return keys.map((planKey, idx) => {
      const meta = metaMap[planKey] || {};
      const mKey = planKey.slice(0, 7);
      const wCode = planKey.slice(8);
      const canonicalKey = meta.canonicalKey || planKey;
      return {
        idx,
        planKey,
        mKey,
        wCode,
        canonicalKey,
        shortLabel: canonicalKey.replace(/^20\d{2}-(\d{2})W$/, "$1W"),
        startDate: meta.startDate || "",
        endDate: meta.endDate || "",
        isDeload: Boolean(meta.isDeload),
        isFullRest: Boolean(meta.isFullRest)
      };
    });
  }

  function calcTaskUnits(tasks) {
    let total = 0;
    let done = 0;
    let totalUnits = 0;
    let doneUnits = 0;
    (tasks || []).forEach((t) => {
      if (!t) return;
      total += 1;
      if (t.done) done += 1;
      if (t.div === "rnd" && Number(t.estPages) > 0) {
        const ep = Number(t.estPages) || 0;
        totalUnits += ep;
        doneUnits += t.done ? ep : Math.min(ep, Number(t.doneUnits) || 0);
      }
    });
    const pct = totalUnits > 0 ? Math.round((doneUnits / totalUnits) * 100) : (total > 0 ? Math.round((done / total) * 100) : 0);
    return { total, done, totalUnits, doneUnits, pct };
  }

  function buildWbsModel(plan) {
    const weeks = buildWeekAxis(plan);
    const weeksObj = (plan && plan.cascade && plan.cascade.weeks) || {};
    const monthsObj = (plan && plan.cascade && plan.cascade.months) || {};
    const pillars = (plan && Array.isArray(plan.pillars) && plan.pillars.length)
      ? plan.pillars.slice().sort((a, b) => a.id - b.id)
      : Object.keys(PILLAR_LABELS).map((id) => ({ id: Number(id), title: PILLAR_LABELS[id] }));

    const summaries = pillars.map((p) => {
      const pid = p.id;
      const allTasks = [];
      let minCol = weeks.length;
      let maxCol = -1;
      const byMonth = new Map();

      weeks.forEach((w) => {
        const arr = (weeksObj[w.planKey] || []).filter((t) => t && Number(t.pillarId) === pid);
        if (!arr.length) return;
        if (w.idx < minCol) minCol = w.idx;
        if (w.idx > maxCol) maxCol = w.idx;
        allTasks.push(...arr);
        if (!byMonth.has(w.mKey)) {
          byMonth.set(w.mKey, { mKey: w.mKey, startCol: w.idx, endCol: w.idx, tasks: [], firstWCode: w.wCode });
        }
        const bm = byMonth.get(w.mKey);
        bm.endCol = Math.max(bm.endCol, w.idx);
        bm.tasks.push(...arr);
      });

      const stats = calcTaskUnits(allTasks);
      const activities = [];

      Array.from(byMonth.values()).sort((a, b) => a.mKey.localeCompare(b.mKey)).forEach((bm) => {
        const mNodes = (monthsObj[bm.mKey] || []).filter((m) => m && Number(m.pillarId) === pid);
        if (mNodes.length > 0) {
          mNodes.forEach((mn) => {
            let sCol = weeks.length;
            let eCol = -1;
            let firstW = bm.firstWCode;
            const childTasks = [];
            weeks.forEach((w) => {
              const hits = (weeksObj[w.planKey] || []).filter((t) => t && (t.parentId === mn.id || (w.mKey === bm.mKey && !t.parentId && Number(t.pillarId) === pid)));
              if (!hits.length) return;
              if (w.idx < sCol) { sCol = w.idx; firstW = w.wCode; }
              if (w.idx > eCol) eCol = w.idx;
              childTasks.push(...hits);
            });
            if (eCol < 0) { sCol = bm.startCol; eCol = bm.endCol; }
            const actTasks = childTasks.length ? childTasks : bm.tasks;
            const aStats = calcTaskUnits(actTasks);
            activities.push({
              id: mn.id,
              label: mn.text || bm.mKey,
              mKey: bm.mKey,
              wCode: firstW,
              startCol: sCol,
              endCol: eCol,
              pct: mn.done ? 100 : aStats.pct,
              taskCount: actTasks.length
            });
          });
        } else {
          const aStats = calcTaskUnits(bm.tasks);
          activities.push({
            id: `act-${pid}-${bm.mKey}`,
            label: `${bm.mKey} (${bm.tasks.length})`,
            mKey: bm.mKey,
            wCode: bm.firstWCode,
            startCol: bm.startCol,
            endCol: bm.endCol,
            pct: aStats.pct,
            taskCount: bm.tasks.length
          });
        }
      });

      const firstWeek = minCol <= maxCol ? weeks[minCol] : null;
      return {
        pillarId: pid,
        title: p.title || PILLAR_LABELS[pid] || `Pillar ${pid}`,
        startCol: minCol <= maxCol ? minCol : -1,
        endCol: minCol <= maxCol ? maxCol : -1,
        firstMKey: firstWeek ? firstWeek.mKey : "2027-01",
        firstWCode: firstWeek ? firstWeek.wCode : "W1",
        pct: stats.pct,
        totalTasks: stats.total,
        doneTasks: stats.done,
        activities
      };
    });

    return { weeks, summaries };
  }

  function render(container, state, plan, opts) {
    if (!container) return;
    const onSelectWeek = (opts && opts.onSelectWeek) || function () {};
    const { weeks, summaries } = buildWbsModel(plan);
    if (!weeks.length) {
      container.innerHTML = `<div class="page-subtitle">데이터 없음</div>`;
      return;
    }

    const todayStr = window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : "2026-12-26";
    const todayCanon = (window.HSPC.WeekUtils && window.HSPC.WeekUtils.toCanonicalWeekKey)
      ? window.HSPC.WeekUtils.toCanonicalWeekKey(todayStr)
      : "2026-52W";
    const todayIdx = weeks.findIndex((w) => w.canonicalKey === todayCanon);
    const colW = DENSITY_WIDTHS[densityMode] || 54;
    const timelineW = weeks.length * colW;
    const todayLeftPx = todayIdx >= 0 ? (todayIdx * colW + Math.round(colW / 2)) : -1;

    const examByCanon = new Map();
    ((plan && plan.annualEvents) || []).forEach((ev) => {
      if (!ev || ev.category !== "exam") return;
      const ck = (window.HSPC.WeekUtils && window.HSPC.WeekUtils.toCanonicalWeekKey) ? window.HSPC.WeekUtils.toCanonicalWeekKey(ev.startDate) : "";
      if (!ck) return;
      if (!examByCanon.has(ck)) examByCanon.set(ck, []);
      examByCanon.get(ck).push(ev.title);
    });

    const headCols = weeks.map((w) => {
      const isToday = w.canonicalKey === todayCanon;
      const exams = examByCanon.get(w.canonicalKey) || [];
      const cls = ["wbs-head-cell", isToday ? "is-today" : "", w.isFullRest ? "is-rest" : (w.isDeload ? "is-deload" : "")].filter(Boolean).join(" ");
      const tip = `${w.canonicalKey}${exams.length ? ` · ${exams.join(", ")}` : ""}`;
      return `<button type="button" class="${cls}" style="width:${colW}px;" data-gantt-m="${w.mKey}" data-gantt-w="${w.wCode}" title="${esc(tip)}">
        <span>${densityMode === "year" ? w.shortLabel.replace("W", "") : w.shortLabel}</span>
        ${exams.length ? `<i class="gantt-exam-diamond">◆</i>` : ""}
      </button>`;
    }).join("");

    const monthBands = [];
    weeks.forEach((w) => {
      const last = monthBands[monthBands.length - 1];
      if (last && last.mKey === w.mKey) last.span += 1;
      else monthBands.push({ mKey: w.mKey, span: 1 });
    });
    const monthBandHtml = monthBands.map((b) =>
      `<div class="wbs-month-cell" style="width:${b.span * colW}px;">${b.mKey.slice(2).replace("-", ".")}</div>`
    ).join("");

    const rowsHtml = summaries.map((sum) => {
      const isOpen = expandedPillars.has(sum.pillarId);
      const hasBar = sum.startCol >= 0 && sum.endCol >= sum.startCol;
      const leftPx = hasBar ? sum.startCol * colW + 2 : 0;
      const widthPx = hasBar ? Math.max(colW - 4, (sum.endCol - sum.startCol + 1) * colW - 4) : 0;

      const summaryRow = `
        <div class="wbs-row is-summary">
          <button type="button" class="wbs-label-cell" data-wbs-toggle="${sum.pillarId}">
            <span class="wbs-chev">${isOpen ? "▾" : "▸"}</span>
            <span class="wbs-title">${esc(sum.title)}</span>
            <strong class="wbs-pct tabular">${sum.pct}%</strong>
          </button>
          <div class="wbs-track-cell" style="width:${timelineW}px;">
            ${hasBar ? `
              <button type="button" class="wbs-bar is-summary-bar" style="left:${leftPx}px;width:${widthPx}px;" data-gantt-m="${sum.firstMKey}" data-gantt-w="${sum.firstWCode}" title="${esc(sum.title)} ${sum.pct}%">
                <span class="wbs-bar-fill" style="width:${sum.pct}%;"></span>
                ${widthPx >= 48 ? `<em class="wbs-bar-txt tabular">${sum.pct}%</em>` : ""}
              </button>` : ""}
          </div>
        </div>`;

      if (!isOpen) return summaryRow;
      const actRows = sum.activities.map((act) => {
        const aLeft = act.startCol * colW + 2;
        const aWidth = Math.max(colW - 4, (act.endCol - act.startCol + 1) * colW - 4);
        return `
          <div class="wbs-row is-activity">
            <button type="button" class="wbs-label-cell is-indent" data-gantt-m="${act.mKey}" data-gantt-w="${act.wCode}" title="${esc(act.label)}">
              <span class="wbs-title">${esc(act.label)}</span>
              <span class="wbs-pct tabular">${act.pct}%</span>
            </button>
            <div class="wbs-track-cell" style="width:${timelineW}px;">
              <button type="button" class="wbs-bar is-activity-bar" style="left:${aLeft}px;width:${aWidth}px;" data-gantt-m="${act.mKey}" data-gantt-w="${act.wCode}" title="${esc(act.label)} · ${act.pct}%">
                <span class="wbs-bar-fill" style="width:${act.pct}%;"></span>
                ${aWidth >= 46 ? `<em class="wbs-bar-txt tabular">${act.pct}%</em>` : ""}
              </button>
            </div>
          </div>`;
      }).join("");
      return summaryRow + actRows;
    }).join("");

    container.innerHTML = `
      <div class="gantt-toolbar">
        <div class="tf-pills" id="gantt-density-pills">
          <button type="button" class="tf-btn ${densityMode === "year" ? "active" : ""}" data-gdens="year">전체 52W</button>
          <button type="button" class="tf-btn ${densityMode === "quarter" ? "active" : ""}" data-gdens="quarter">분기 밀도</button>
          <button type="button" class="tf-btn ${densityMode === "month" ? "active" : ""}" data-gdens="month">월간 밀도</button>
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-sm" id="btn-wbs-goto-today">오늘로 이동</button>
          <span class="gantt-legend">
            <span><i class="gantt-leg-today"></i>TODAY</span>
            <span><i class="gantt-exam-diamond">◆</i>시험</span>
          </span>
        </div>
      </div>
      <div class="wbs-scroll" id="wbs-scroll-box">
        <div class="wbs-canvas" style="width:${210 + timelineW}px;">
          <div class="wbs-row wbs-head-months">
            <div class="wbs-label-cell wbs-head-corner">WBS</div>
            <div class="wbs-track-cell wbs-flex-row" style="width:${timelineW}px;">${monthBandHtml}</div>
          </div>
          <div class="wbs-row wbs-head-weeks">
            <div class="wbs-label-cell wbs-head-corner">목표 · 활동</div>
            <div class="wbs-track-cell wbs-flex-row" style="width:${timelineW}px;">${headCols}</div>
          </div>
          <div class="wbs-body">
            ${todayLeftPx >= 0 ? `<div class="wbs-today-line" style="left:${210 + todayLeftPx}px;"></div>` : ""}
            ${rowsHtml}
          </div>
        </div>
      </div>`;

    container.querySelectorAll("[data-gdens]").forEach((btn) => {
      btn.addEventListener("click", () => {
        densityMode = btn.dataset.gdens;
        render(container, state, plan, opts);
      });
    });
    container.querySelectorAll("[data-wbs-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = Number(btn.dataset.wbsToggle);
        if (expandedPillars.has(pid)) expandedPillars.delete(pid);
        else expandedPillars.add(pid);
        render(container, state, plan, opts);
      });
    });
    const scrollBox = container.querySelector("#wbs-scroll-box");
    const gotoTodayBtn = container.querySelector("#btn-wbs-goto-today");
    if (gotoTodayBtn && scrollBox && todayLeftPx >= 0) {
      gotoTodayBtn.addEventListener("click", () => {
        scrollBox.scrollLeft = Math.max(0, todayLeftPx - Math.floor(scrollBox.clientWidth / 3));
      });
    }
    container.querySelectorAll("[data-gantt-m][data-gantt-w]").forEach((el) => {
      el.addEventListener("click", () => {
        onSelectWeek(el.dataset.ganttM, el.dataset.ganttW);
      });
    });
  }

  return { render, buildWeekAxis, buildWbsModel };
})();
