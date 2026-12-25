/**
 * HSPC Corp. v10.0 — 2027 52W Gantt Chart (Canonical YYYY-WW Timeline)
 * Exposes: window.HSPC.GanttChart
 * - 3-level zoom: year (52W) / quarter (13W) / month (4~5W)
 * - 5 division swimlanes (rnd, hc, infra, fin, media)
 * - Dual bar per week: planned density bar (top) + actual completion bar % (bottom)
 * - Today crimson vertical line (#8C0027) + exam diamond markers
 * - Click week cell/bar -> jumps directly to that week board
 */
window.HSPC = window.HSPC || {};

window.HSPC.GanttChart = (function () {
  const DIV_LANES = [
    { id: "rnd", name: "R&D", color: "#2563eb" },
    { id: "hc", name: "헬스케어", color: "#10b981" },
    { id: "infra", name: "경영지원", color: "#475569" },
    { id: "fin", name: "자산관리", color: "#e11d48" },
    { id: "media", name: "미디어", color: "#f59e0b" }
  ];

  let zoomMode = "quarter"; // "year" | "quarter" | "month"
  let focusQuarter = "Q1";
  let focusMonth = "2027-01";

  function buildWeekAxis(plan) {
    const metaMap = window.HSPC.WEEK_META_2027 || {};
    const weeksObj = (plan && plan.cascade && plan.cascade.weeks) || {};
    const keys = Object.keys(weeksObj).sort();
    return keys.map((planKey) => {
      const meta = metaMap[planKey] || {};
      const mKey = planKey.slice(0, 7);
      const wCode = planKey.slice(8);
      const canonicalKey = meta.canonicalKey || planKey;
      const quarter = meta.quarter || (mKey === "2026-12" ? "Q1" : `Q${Math.ceil((parseInt(mKey.slice(5, 7), 10) || 1) / 3)}`);
      return {
        planKey,
        mKey,
        wCode,
        canonicalKey,
        shortLabel: canonicalKey.replace(/^20(\d{2})-(\d{2})W$/, "$2W").replace("2026-", ""),
        quarter,
        startDate: meta.startDate || "",
        endDate: meta.endDate || "",
        isDeload: Boolean(meta.isDeload),
        isFullRest: Boolean(meta.isFullRest),
        examProtectedMedia: Boolean(meta.examProtectedMedia)
      };
    });
  }

  function calcWeekDivProgress(tasks, divId) {
    const sub = (tasks || []).filter((t) => t && (t.div || "rnd") === divId);
    if (!sub.length) return { count: 0, done: 0, pct: 0, hasUnits: false, unitsTotal: 0, unitsDone: 0 };
    const isRnd = divId === "rnd";
    let unitsTotal = 0;
    let unitsDone = 0;
    let done = 0;
    sub.forEach((t) => {
      if (t.done) done += 1;
      if (isRnd && Number(t.estPages) > 0) {
        const est = Number(t.estPages) || 0;
        const dU = t.done ? est : Math.min(est, Number(t.doneUnits) || 0);
        unitsTotal += est;
        unitsDone += dU;
      }
    });
    const pct = unitsTotal > 0 ? Math.round((unitsDone / unitsTotal) * 100) : Math.round((done / sub.length) * 100);
    return { count: sub.length, done, pct, hasUnits: unitsTotal > 0, unitsTotal, unitsDone };
  }

  function render(container, state, plan, opts) {
    if (!container) return;
    const onSelectWeek = (opts && opts.onSelectWeek) || function () {};
    const allWeeks = buildWeekAxis(plan);
    const todayStr = window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : "2026-12-26";
    const todayCanon = (window.HSPC.WeekUtils && window.HSPC.WeekUtils.toCanonicalWeekKey)
      ? window.HSPC.WeekUtils.toCanonicalWeekKey(todayStr)
      : "2026-52W";

    const examDates = ((plan && plan.annualEvents) || [])
      .filter((e) => e && e.category === "exam")
      .map((e) => ({
        title: e.title,
        startDate: e.startDate,
        canonKey: (window.HSPC.WeekUtils && window.HSPC.WeekUtils.toCanonicalWeekKey) ? window.HSPC.WeekUtils.toCanonicalWeekKey(e.startDate) : ""
      }));

    if (opts && opts.zoom) zoomMode = opts.zoom;
    if (opts && opts.quarter) focusQuarter = opts.quarter;
    if (opts && opts.month) focusMonth = opts.month;

    let visible = allWeeks;
    if (zoomMode === "quarter") {
      visible = allWeeks.filter((w) => w.quarter === focusQuarter);
    } else if (zoomMode === "month") {
      visible = allWeeks.filter((w) => w.mKey === focusMonth);
    }
    if (!visible.length) visible = allWeeks.slice(0, 14);

    const monthOpts = Array.from(new Set(allWeeks.map((w) => w.mKey))).map((mk) =>
      `<option value="${mk}" ${mk === focusMonth ? "selected" : ""}>${mk}</option>`
    ).join("");

    const colWidth = zoomMode === "year" ? 36 : zoomMode === "quarter" ? 68 : 118;
    const gridMinW = 110 + visible.length * colWidth;

    const headCols = visible.map((w) => {
      const isToday = w.canonicalKey === todayCanon;
      const exams = examDates.filter((ex) => ex.canonKey === w.canonicalKey);
      const cls = [
        "gantt-wk-head",
        isToday ? "is-today" : "",
        w.isFullRest ? "is-rest" : (w.isDeload ? "is-deload" : "")
      ].filter(Boolean).join(" ");
      const title = `${w.canonicalKey} (${w.planKey})${w.startDate ? ` ${w.startDate}~${w.endDate}` : ""}${w.isFullRest ? " · 완전휴식" : w.isDeload ? " · 디로딩" : ""}${exams.length ? ` · 시험: ${exams.map((x) => x.title).join(", ")}` : ""}`;
      return `
        <button type="button" class="${cls}" data-gantt-m="${w.mKey}" data-gantt-w="${w.wCode}" title="${window.HSPC.escapeHtml ? window.HSPC.escapeHtml(title) : title}">
          <span>${w.shortLabel}</span>
          ${exams.length ? `<i class="gantt-exam-diamond" title="${window.HSPC.escapeHtml ? window.HSPC.escapeHtml(exams[0].title) : exams[0].title}">◆</i>` : ""}
          ${w.isFullRest ? `<em class="gantt-rest-tag">휴</em>` : (w.isDeload ? `<em class="gantt-deload-tag">D</em>` : "")}
        </button>`;
    }).join("");

    const lanesHtml = DIV_LANES.map((lane) => {
      const cells = visible.map((w) => {
        const isToday = w.canonicalKey === todayCanon;
        const tasks = (plan.cascade && plan.cascade.weeks && plan.cascade.weeks[w.planKey]) || [];
        const p = calcWeekDivProgress(tasks, lane.id);
        const planFill = p.count > 0 ? Math.min(100, Math.max(25, p.count * 25)) : 0;
        const tip = `${lane.name} · ${w.canonicalKey}: ${p.done}/${p.count}건 (${p.pct}%)${p.hasUnits ? ` · ${p.unitsDone}/${p.unitsTotal}단위` : ""}`;
        return `
          <div class="gantt-cell ${isToday ? "is-today" : ""}" data-gantt-m="${w.mKey}" data-gantt-w="${w.wCode}" title="${window.HSPC.escapeHtml ? window.HSPC.escapeHtml(tip) : tip}">
            ${p.count > 0 ? `
              <div class="gantt-bar-wrap">
                <div class="gantt-bar-plan" style="width:${planFill}%;background:${lane.color}33;border:1px solid ${lane.color}77;"></div>
                <div class="gantt-bar-actual" style="width:${p.pct}%;background:${lane.color};"></div>
              </div>
              ${zoomMode !== "year" ? `<span class="gantt-cell-pct tabular">${p.pct}%</span>` : ""}
            ` : (w.isFullRest && lane.id === "hc" ? `<span class="gantt-rest-dash">휴식</span>` : "")}
          </div>`;
      }).join("");
      return `
        <div class="gantt-row" style="grid-template-columns:104px repeat(${visible.length}, minmax(${colWidth}px, 1fr));">
          <div class="gantt-lane-label"><i style="background:${lane.color};"></i>${lane.name}</div>
          ${cells}
        </div>`;
    }).join("");

    container.innerHTML = `
      <div class="gantt-toolbar">
        <div class="tf-pills" id="gantt-zoom-pills">
          <button type="button" class="tf-btn ${zoomMode === "year" ? "active" : ""}" data-gzoom="year">연간 52W</button>
          <button type="button" class="tf-btn ${zoomMode === "quarter" ? "active" : ""}" data-gzoom="quarter">분기 13W</button>
          <button type="button" class="tf-btn ${zoomMode === "month" ? "active" : ""}" data-gzoom="month">월간 4~5W</button>
        </div>
        <div class="btn-row">
          ${zoomMode === "quarter" ? `
            <div class="tf-pills" id="gantt-q-pills">
              ${["Q1", "Q2", "Q3", "Q4"].map((q) => `<button type="button" class="tf-btn ${focusQuarter === q ? "active" : ""}" data-gq="${q}">${q}</button>`).join("")}
            </div>` : ""}
          ${zoomMode === "month" ? `<select id="gantt-m-select" style="width:auto;height:30px;">${monthOpts}</select>` : ""}
          <span class="gantt-legend">
            <span><i class="gantt-leg-today"></i>Today (${todayCanon})</span>
            <span><i class="gantt-exam-diamond">◆</i>시험일</span>
            <span><em>D</em>디로딩</span>
            <span><em>휴</em>완전휴식</span>
          </span>
        </div>
      </div>
      <div class="gantt-scroll">
        <div class="gantt-table" style="min-width:${gridMinW}px;">
          <div class="gantt-row gantt-head-row" style="grid-template-columns:104px repeat(${visible.length}, minmax(${colWidth}px, 1fr));">
            <div class="gantt-lane-label">사업부 / 주차</div>
            ${headCols}
          </div>
          ${lanesHtml}
        </div>
      </div>`;

    container.querySelectorAll("[data-gzoom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        zoomMode = btn.dataset.gzoom;
        render(container, state, plan, opts);
      });
    });
    container.querySelectorAll("[data-gq]").forEach((btn) => {
      btn.addEventListener("click", () => {
        focusQuarter = btn.dataset.gq;
        render(container, state, plan, opts);
      });
    });
    const mSel = container.querySelector("#gantt-m-select");
    if (mSel) {
      mSel.addEventListener("change", (e) => {
        focusMonth = e.target.value;
        render(container, state, plan, opts);
      });
    }
    container.querySelectorAll("[data-gantt-m][data-gantt-w]").forEach((el) => {
      el.addEventListener("click", () => {
        onSelectWeek(el.dataset.ganttM, el.dataset.ganttW);
      });
    });
  }

  return { render, buildWeekAxis, DIV_LANES };
})();
