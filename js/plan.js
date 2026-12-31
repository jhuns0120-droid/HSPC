/**
 * HSPC Corp. Annual Plan Controller
 * - 9x9 Mandalart (Clockwise 1-2-3-4-5-8-7-6 with thick division borders)
 * - Live HSPC KPI overlay (주가, 매출, 체중, 골격근량, 체지방률)
 * - 2027 Key Milestones (Q1~Q4 D-Day board, synced with Calendar)
 * - Cascade Planner (Y -> Q -> M -> W -> Earnings Release / Guidance link)
 */
window.HSPC = window.HSPC || {};

window.HSPC.PlanController = (function () {
  const DIVS = window.HSPC.PLAN_DIVISIONS;
  const PILLAR_META = {
    1: { id: 1, label: "1. PSAT+헌법", div: "rnd" },
    2: { id: 2, label: "2. 기상학", div: "rnd" },
    3: { id: 3, label: "3. 운동", div: "hc" },
    4: { id: 4, label: "4. 식단", div: "hc" },
    5: { id: 5, label: "5. 휴식", div: "infra" },
    6: { id: 6, label: "6. 자산", div: "fin" },
    7: { id: 7, label: "7. 신야적지", div: "media" },
    8: { id: 8, label: "8. 계획", div: "infra" }
  };
  const Q_MONTHS = {
    Q1: ["01", "02", "03"],
    Q2: ["04", "05", "06"],
    Q3: ["07", "08", "09"],
    Q4: ["10", "11", "12"]
  };

  // 시계방향 8개 셀 좌표 (3x3 미니블럭 내)
  const RING_SLOTS = [
    [0, 0], [0, 1], [0, 2],
    [1, 2], [2, 2], [2, 1],
    [2, 0], [1, 0]
  ];

  let activeYear = "2027";
  let activeSubPane = "plan-pane-manda";
  let typeFilter = "all";
  let selectedCell = null; // { pillarId, itemIdx }
  let activeQ = "Q1";
  let activeM = "2026-12";
  let activeW = "W52";
  let userManuallySelectedPeriod = false;
  let lastAutoDate = "";
  let activePillarFilter = "all";
  let activeWeekOnly = false;
  let habitWeekDateStr = window.HSPC.getTodayLocalStr();

  function resolvePeriodForDate(dateStr, state) {
    const dt = dateStr || window.HSPC.getTodayLocalStr();
    const wkKey = getCurrentPlanWeekKey(dt); // YYYY-MM-WNN
    const match = String(wkKey || "").match(/^(\d{4}-\d{2})-(W\d+)$/);
    if (!match) {
      return { year: "2027", q: "Q1", m: "2026-12", w: "W52" };
    }
    const m = match[1];
    const w = match[2];
    if (m === "2026-12") {
      // 2026-12-W51~W53은 plans["2027"] 1Q 내부에 편입되어 있으므로 year="2027" 고정
      return { year: "2027", q: "Q1", m: "2026-12", w };
    }
    const yr = m.slice(0, 4);
    const mm = parseInt(m.slice(5, 7), 10) || 1;
    const q = `Q${Math.ceil(mm / 3)}`;
    const safeYear = state && state.plans && !state.plans[yr] && state.plans["2027"] ? "2027" : yr;
    return { year: safeYear, q, m, w };
  }

  function syncPeriodToTodayIfAuto(state) {
    const todayStr = window.HSPC.getTodayLocalStr();
    if (userManuallySelectedPeriod && lastAutoDate === todayStr) return;
    const p = resolvePeriodForDate(todayStr, state);
    activeYear = p.year;
    activeQ = p.q;
    activeM = p.m;
    activeW = p.w;
    lastAutoDate = todayStr;
    document.querySelectorAll("#plan-q-pills .tf-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.pq === activeQ);
    });
  }
  let openPartialKey = null; // `${taskId}|${dayShort}`
  let openMoveKey = null; // `${taskId}|${dayShort}` (모바일 요일 이동)
  const collapsedIds = new Set();
  const unlockedFrozenWeeks = new Set();
  let linkSource = null; // { level: "Q"|"M", id, text }
  let hooks = null;

  function $(id) {
    return document.getElementById(id);
  }

  function getPlan(state) {
    state.plans = state.plans || {};
    if (!state.plans[activeYear]) {
      state.plans[activeYear] = window.HSPC.createDefaultPlanForYear(activeYear);
    }
    return state.plans[activeYear];
  }

  function computeLiveMetric(item, state) {
    if (!item || !item.liveKey) return null;
    const latestRec = state.dailyRecords && state.dailyRecords[state.dailyRecords.length - 1];
    const latestIb = state.inbodySeries && state.inbodySeries[state.inbodySeries.length - 1];
    if (item.liveKey === "price" && latestRec) {
      const cur = latestRec.market.close;
      const pct = Math.min(100, Math.round((cur / item.targetVal) * 100));
      return { label: `${(cur / 10000).toFixed(2)}만/${(item.targetVal / 10000)}만`, pct, detail: `현재 주가 ${cur.toLocaleString()}원 / 목표 ${item.targetVal.toLocaleString()}원 (${pct}%)` };
    }
    if (item.liveKey === "revenue") {
      // v10.0 결함 수정: FY2027 연간 매출만 집계 (2026년 확정분 제외)
      const closed = (state.weeklyEarningsHistory || [])
        .filter((w) => w && String(w.closedAt || "") >= "2027-01-01")
        .reduce((s, w) => s + (w.incomeStatement?.revenue || 0), 0);
      const pct = Math.min(100, Math.round((closed / item.targetVal) * 100));
      return { label: `${(closed / 100000000).toFixed(1)}억/40억`, pct, detail: `FY2027 확정 누적 매출 ${(closed / 100000000).toFixed(2)}억원 / 목표 40억원 (${pct}%)` };
    }
    if (item.liveKey === "weight") {
      const recs = state.dailyRecords || [];
      let cur = 0;
      for (let i = recs.length - 1; i >= 0; i--) {
        const w = Number(recs[i]?.actuals?.healthcare?.weightKg || 0);
        if (w > 0) { cur = w; break; }
      }
      if (!cur && Array.isArray(state.externalWeightHistory)) {
        for (let i = state.externalWeightHistory.length - 1; i >= 0; i--) {
          const w = Number(state.externalWeightHistory[i]?.weightKg || 0);
          if (w > 0) { cur = w; break; }
        }
      }
      if (!cur) return null;
      const startW = (window.HSPC.MandalaRules && window.HSPC.MandalaRules.BODY_BASELINES?.weightStart) || 68.6;
      const pct = Math.max(0, Math.min(100, Math.round(((cur - startW) / (item.targetVal - startW)) * 100)));
      return { label: `${cur.toFixed(1)}/${item.targetVal}kg`, pct, detail: `최근 체중 ${cur.toFixed(1)}kg (기준 ${startW}→${item.targetVal}kg, 구간 ${pct}%)` };
    }
    if (item.liveKey === "muscle" && latestIb) {
      const cur = latestIb.muscleKg;
      const startM = (window.HSPC.MandalaRules && window.HSPC.MandalaRules.BODY_BASELINES?.muscleStart) || 31.6;
      const pct = Math.max(0, Math.min(100, Math.round(((cur - startM) / (item.targetVal - startM)) * 100)));
      return { label: `${cur.toFixed(1)}/${item.targetVal}kg`, pct, detail: `최근 골격근량 ${cur.toFixed(1)}kg (기준 ${startM}→${item.targetVal}kg, 구간 ${pct}%)` };
    }
    if (item.liveKey === "fatPct" && latestIb) {
      const cur = latestIb.fatPct;
      const startF = (window.HSPC.MandalaRules && window.HSPC.MandalaRules.BODY_BASELINES?.fatStart) || 20.2;
      const pct = cur <= item.targetVal ? 100 : Math.max(0, Math.min(100, Math.round(((startF - cur) / (startF - item.targetVal)) * 100)));
      return { label: `${cur.toFixed(1)}%→${item.targetVal}%`, pct, detail: `최근 체지방률 ${cur.toFixed(1)}% (기준 ${startF}%→${item.targetVal}%, 구간 ${pct}%)` };
    }
    return null;
  }

  function renderStrategyHud(state) {
    const hud = $("plan-strategy-hud");
    if (!hud) return;
    const plan = getPlan(state);
    const todayStr = window.HSPC.getTodayLocalStr();
    const canonWk = (window.HSPC.WeekUtils && window.HSPC.WeekUtils.toCanonicalWeekKey)
      ? window.HSPC.WeekUtils.toCanonicalWeekKey(todayStr)
      : "2026-52W";

    const upcomingExams = ((plan.annualEvents || []).filter((e) => e && e.category === "exam" && (e.endDate || e.startDate) >= todayStr))
      .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)));
    const nextExam = upcomingExams[0] || null;
    let dDayTxt = "일정 없음";
    if (nextExam) {
      const diff = Math.round((new Date(nextExam.startDate + "T09:00:00") - new Date(todayStr + "T09:00:00")) / 86400000);
      dDayTxt = diff === 0 ? "D-DAY" : (diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`);
    }

    const wKey = getCurrentPlanWeekKey(todayStr);
    const wList = (plan.cascade && plan.cascade.weeks && plan.cascade.weeks[wKey]) || [];
    const divPct = (dk) => {
      const sub = wList.filter((t) => t && getNodePillar(t).div === dk && getNodeTier(t) === "required");
      if (!sub.length) return null;
      if (dk === "rnd") {
        const k = computeWeekUnitKpi(sub);
        return k.pct;
      }
      return Math.round((sub.filter((t) => t.done).length / sub.length) * 100);
    };

    const warnBadges = [];
    const recs = ((state.dailyRecords || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date))));
    const prevRec = recs.slice().reverse().find((r) => r.date < todayStr) || recs[recs.length - 1];
    if (prevRec && Number(prevRec.actuals?.healthcare?.proteinG || 0) > 0 && Number(prevRec.actuals.healthcare.proteinG) < 120) {
      warnBadges.push(`<span class="hud-warn">단백질 ${Math.round(prevRec.actuals.healthcare.proteinG)}g (&lt;120g)</span>`);
    }
    const cashGuard = window.HSPC.Engine && window.HSPC.Engine.computeIntegratedCashGuard
      ? window.HSPC.Engine.computeIntegratedCashGuard(state)
      : null;
    if (cashGuard && cashGuard.cashPct < 12.0) {
      warnBadges.push(`<span class="hud-warn">통합현금 ${cashGuard.cashPct.toFixed(1)}% (&lt;12%)</span>`);
    }
    const wkMeta = (window.HSPC.WEEK_META_2027 && window.HSPC.WEEK_META_2027[wKey]) || {};
    if (!wkMeta.examProtectedMedia) {
      const mDates = Object.keys(state.mediaMonthlySnapshots || {}).sort();
      const lastM = mDates[mDates.length - 1];
      if (!lastM || ((new Date(todayStr + "T09:00:00") - new Date(lastM + "-28T09:00:00")) / 86400000) > 30) {
        warnBadges.push(`<span class="hud-warn is-soft">미디어 30일+ 공백</span>`);
      }
    }
    const isOff = Boolean(state.offDays && state.offDays[todayStr] && state.offDays[todayStr].enabled);
    if (isOff) warnBadges.push(`<span class="badge badge-info">오늘 Off-day</span>`);

    const chips = ["rnd", "hc", "infra", "fin", "media"].map((dk) => {
      const info = DIVS[dk] || DIVS.rnd;
      const pct = divPct(dk);
      return `<span class="hud-chip tabular"><i style="background:${info.color};"></i>${info.name} <strong>${pct === null ? "-" : `${pct}%`}</strong></span>`;
    }).join("");

    hud.innerHTML = `
      <div class="hud-left">
        <span class="hud-exam-badge tabular">${nextExam ? `${nextExam.title} <strong>${dDayTxt}</strong>` : dDayTxt}</span>
        <span class="badge badge-neutral tabular">${canonWk}</span>
      </div>
      <div class="hud-right">
        <div class="hud-chips">${chips}</div>
        ${warnBadges.length ? `<div class="hud-warns">${warnBadges.join("")}</div>` : ""}
      </div>`;
  }

  function renderMandalart(state) {
    const plan = getPlan(state);
    $("plan-manda-title").textContent = `${plan.year} 만다라트 계획표`;
    const grid = $("manda-grid");
    if (!grid) return;

    const autoMap = (window.HSPC.MandalaRules && typeof window.HSPC.MandalaRules.evaluateAll === "function")
      ? window.HSPC.MandalaRules.evaluateAll(state, plan)
      : {};
    const pillarByCoord = new Map();
    plan.pillars.forEach((p) => pillarByCoord.set(`${p.blockRow},${p.blockCol}`, p));

    // 시계방향 순서 1, 2, 3, 4, 5, 8, 7, 6 (중앙 블럭 주변 8칸 배치용)
    const clockwiseIds = [1, 2, 3, 4, 5, 8, 7, 6];
    const pillarById = new Map(plan.pillars.map((p) => [p.id, p]));

    const blocksHtml = [];
    for (let br = 0; br < 3; br++) {
      for (let bc = 0; bc < 3; bc++) {
        if (br === 1 && bc === 1) {
          // 중앙 핵심 블럭
          const innerCells = Array.from({ length: 3 }, () => Array(3).fill(""));
          innerCells[1][1] = `<div class="manda-cell is-core-center"><div>${plan.coreGoal}</div></div>`;
          clockwiseIds.forEach((pid, idx) => {
            const p = pillarById.get(pid);
            const [r, c] = RING_SLOTS[idx];
            innerCells[r][c] = `<div class="manda-cell is-core-sub">${p ? p.title : ""}</div>`;
          });
          blocksHtml.push(`<div class="manda-block manda-div-core">${innerCells.flat().join("")}</div>`);
        } else {
          const p = pillarByCoord.get(`${br},${bc}`);
          if (!p) {
            blocksHtml.push(`<div class="manda-block"></div>`);
            continue;
          }
          const innerCells = Array.from({ length: 3 }, () => Array(3).fill(""));
          innerCells[1][1] = `<div class="manda-cell is-pillar-center">${p.title}</div>`;

          RING_SLOTS.forEach(([r, c], idx) => {
            const item = p.items[idx] || { id: `p${p.id}-${idx}`, text: "", type: "milestone", progress: 0 };
            const ruleRes = autoMap[item.id || `p${p.id}-${idx}`] || null;
            const live = computeLiveMetric(item, state);
            const isNa = Boolean(ruleRes && ruleRes.isNa);
            const prog = isNa ? 0 : (ruleRes ? ruleRes.pct : (live ? live.pct : Number(item.progress || 0)));
            const heatCls = isNa
              ? "manda-heat-na"
              : prog >= 90 ? "manda-heat-3"
              : prog >= 50 ? "manda-heat-2"
              : prog >= 1 ? "manda-heat-1" : "manda-heat-0";
            const isDim = typeFilter !== "all" && item.type !== typeFilter;
            const isSel = selectedCell && selectedCell.pillarId === p.id && selectedCell.itemIdx === idx;
            const typeCls = `manda-type-${item.type || "milestone"}`;
            const rawText = item.text || "-";
            const parenMatch = rawText.match(/^(.+?)\s*(\([^)]+\))$/);
            const displayHtml = parenMatch
              ? `<span>${parenMatch[1]}</span><span class="manda-paren">${parenMatch[2]}</span>`
              : `<span>${rawText}</span>`;
            const isPreStart = Boolean(ruleRes && ruleRes.actualText === "2027 시작 전" && prog === 0);
            const subTag = isNa
              ? `<span class="manda-live-tag">N/A</span>`
              : isPreStart
              ? `<span class="manda-live-tag">시작 전</span>`
              : (live ? `<span class="manda-live-tag tabular">${live.label}</span>` : `<span class="manda-live-tag tabular">${prog}%</span>`);
            innerCells[r][c] = `
              <div class="manda-cell ${heatCls} ${isDim ? "is-dimmed" : ""} ${isSel ? "is-selected" : ""}" data-pid="${p.id}" data-idx="${idx}" title="${window.HSPC.escapeHtml ? window.HSPC.escapeHtml((ruleRes && ruleRes.formula) || item.memo || item.text) : (item.memo || item.text)}">
                <span class="manda-type-dot ${typeCls}"></span>
                ${displayHtml}
                ${subTag}
                ${!isNa && prog > 0 ? `<div class="manda-prog-bar"><div class="manda-prog-fill" style="width:${prog}%;"></div></div>` : ""}
              </div>`;
          });
          blocksHtml.push(`<div class="manda-block manda-div-${p.div}">${innerCells.flat().join("")}</div>`);
        }
      }
    }

    grid.innerHTML = blocksHtml.join("");

    grid.querySelectorAll(".manda-cell[data-pid]").forEach((el) => {
      el.addEventListener("click", () => {
        const pid = parseInt(el.dataset.pid, 10);
        const idx = parseInt(el.dataset.idx, 10);
        selectedCell = { pillarId: pid, itemIdx: idx };
        renderMandalart(state);
        openMandalaPopover(pid, idx, state, el);
      });
    });
  }

  function overlayDeps() {
    return {
      DIVS,
      getPlan,
      getState: () => (hooks && hooks.getState ? hooks.getState() : null),
      openCellEditor,
      setSelectedCell: (c) => { selectedCell = c; },
      getNodeEstPages,
      getTaskDoneUnits,
      getActiveWeekKey: () => `${activeM}-${activeW}`,
      onMutate: () => { if (hooks && typeof hooks.onMutate === "function") hooks.onMutate(); },
      render
    };
  }

  function closeMandalaPopover() {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.closeMandalaPopover() : undefined;
  }

  function openMandalaPopover(pillarId, itemIdx, state, _anchorEl) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.openMandalaPopover(pillarId, itemIdx, state, overlayDeps()) : null;
  }

  function openCellEditor(state) {
    if (!selectedCell) return;
    const plan = getPlan(state);
    const pillar = plan.pillars.find((p) => p.id === selectedCell.pillarId);
    if (!pillar) return;
    const item = pillar.items[selectedCell.itemIdx];
    if (!item) return;

    const divInfo = DIVS[pillar.div] || DIVS.core;
    const ruleRes = (window.HSPC.MandalaRules && typeof window.HSPC.MandalaRules.evaluateCell === "function")
      ? window.HSPC.MandalaRules.evaluateCell(pillar.id, selectedCell.itemIdx, item, state, plan)
      : null;
    $("plan-cell-editor").style.display = "block";
    $("plan-editor-heading").textContent = `[${divInfo.name}] ${pillar.title} — ${item.text || "세부 항목"}`;
    $("pe-text").value = item.text || "";
    $("pe-type").value = item.type || "milestone";
    const shownProg = ruleRes && !item.manualOverride ? ruleRes.autoPct : (Number(item.progress) || 0);
    $("pe-progress").value = String(shownProg);
    $("pe-prog-val").textContent = String(shownProg);
    $("pe-memo").value = item.memo || "";
    if ($("pe-manual-override")) $("pe-manual-override").checked = Boolean(item.manualOverride);

    const fBox = $("pe-formula-box");
    if (fBox && ruleRes) {
      fBox.style.display = "block";
      fBox.innerHTML = `
        <div><strong>자동 판정식:</strong> ${ruleRes.formula}</div>
        <div><strong>실측:</strong> ${ruleRes.actualText} · <strong>목표:</strong> ${ruleRes.targetText} · <strong>출처:</strong> <code>${ruleRes.source}</code></div>
        <div><strong>비고:</strong> ${ruleRes.detail}${ruleRes.isNa ? " (현재 비시즌/예외 N/A)" : ` (자동 ${ruleRes.autoPct}%)`}</div>`;
    } else if (fBox) {
      fBox.style.display = "none";
    }

    const live = computeLiveMetric(item, state);
    const liveBox = $("pe-live-kpi-box");
    if (live) {
      liveBox.style.display = "block";
      liveBox.innerHTML = `<strong>실시간 연동 수치:</strong> ${live.detail}`;
    } else {
      liveBox.style.display = "none";
    }
    setTimeout(() => $("plan-cell-editor").scrollIntoView({ behavior: "smooth", block: "nearest" }), 30);
  }

  function syncMonthDropdown() {
    const sel = $("plan-m-select");
    if (!sel) return;
    const months = (Q_MONTHS[activeQ] || Q_MONTHS.Q1).map((mm) => ({
      val: `${activeYear}-${mm}`,
      label: `${activeYear}년 ${parseInt(mm, 10)}월`
    }));
    if (activeYear === "2027" && activeQ === "Q1") {
      months.unshift({ val: "2026-12", label: "2026년 12월 (51~53W)" });
    }
    if (!months.some((m) => m.val === activeM)) {
      activeM = months[0].val;
    }
    sel.innerHTML = months
      .map((m) => `<option value="${m.val}" ${m.val === activeM ? "selected" : ""}>${m.label}</option>`)
      .join("");
  }

  function getWeekOptionsForMonth(monthKey, plan) {
    const mk = String(monthKey || "");
    const prefix = `${mk}-`;
    const keySet = new Set();
    const meta = (window.HSPC && window.HSPC.WEEK_META_2027) || {};
    Object.keys(meta).forEach((k) => {
      if (k.startsWith(prefix)) keySet.add(k);
    });
    if (keySet.size === 0 && plan && plan.cascade && plan.cascade.weeks) {
      Object.keys(plan.cascade.weeks).forEach((k) => {
        if (k.startsWith(prefix)) keySet.add(k);
      });
    }
    const opts = Array.from(keySet)
      .map((k) => {
        const m = k.match(/-(W(\d+))$/);
        if (!m) return null;
        const num = parseInt(m[2], 10);
        return { val: m[1], num, label: `${num}주차` };
      })
      .filter(Boolean)
      .sort((a, b) => a.num - b.num);
    if (opts.length > 0) return opts;
    return mk === "2026-12"
      ? [{ val: "W51", num: 51, label: "51주차" }, { val: "W52", num: 52, label: "52주차" }, { val: "W53", num: 53, label: "53주차" }]
      : [{ val: "W1", num: 1, label: "1주차" }, { val: "W2", num: 2, label: "2주차" }, { val: "W3", num: 3, label: "3주차" }, { val: "W4", num: 4, label: "4주차" }];
  }

  function syncWeekDropdown(state) {
    const sel = $("plan-w-select");
    if (!sel) return;
    const plan = state ? getPlan(state) : (hooks && hooks.getState ? getPlan(hooks.getState()) : null);
    const opts = getWeekOptionsForMonth(activeM, plan);
    if (!opts.some((o) => o.val === activeW)) {
      activeW = opts[0].val;
    }
    sel.innerHTML = opts
      .map((o) => `<option value="${o.val}" ${o.val === activeW ? "selected" : ""}>${o.label}</option>`)
      .join("");
  }

  function getNodePillar(node) {
    if (node.pillarId && PILLAR_META[node.pillarId]) return PILLAR_META[node.pillarId];
    const fallbackByDiv = { rnd: 1, hc: 3, infra: 5, fin: 6, media: 7 };
    return PILLAR_META[fallbackByDiv[node.div] || 1];
  }

  function getNodeEstPages(node) {
    // v10.0 불변 원칙: R&D 외 사업부(hc/fin/media/infra)는 estPages 영구 제외
    if (!node || (node.div && node.div !== "rnd")) return 0;
    if (Number.isFinite(Number(node.estPages))) return Math.max(0, Math.round(Number(node.estPages)));
    return 0;
  }

  function getNodeTier(node) {
    return (node && node.tier === "optional") ? "optional" : "required";
  }

  function isWeekFrozenKey(wKey) {
    if (window.HSPC && typeof window.HSPC.isFrozenWeekKey === "function") {
      return window.HSPC.isFrozenWeekKey(wKey);
    }
    return wKey === "2026-12-W51" || wKey === "2026-12-W52";
  }

  function isWeekLocked(_wKey) {
    // v10.2.6: <= 2026-12-30 동결 가드는 자동 덮어쓰기(마스터 보충·병합·자동진행)만 차단; UI 직접 편집은 즉시 허용
    return false;
  }

  function isNodeLocked(_node, _wKey) {
    return false;
  }

  function setFreezeUnlock(wKey, unlocked) {
    if (!wKey) return false;
    if (unlocked) unlockedFrozenWeeks.add(wKey);
    else unlockedFrozenWeeks.delete(wKey);
    return unlockedFrozenWeeks.has(wKey);
  }

  function notifyFreezeBlocked() {
    const msg = "마스터 자동 덮어쓰기 보호 항목입니다. 직접 수정은 가능합니다.";
    if (window.HSPC && typeof window.HSPC.showToast === "function") window.HSPC.showToast(msg);
  }

  function renderWeekSummaryBar(barId, anchorEl, state, wKey, wList) {
    if (!anchorEl || !anchorEl.parentNode) return;
    let bar = $(barId);
    if (!bar) {
      bar = document.createElement("div");
      bar.id = barId;
      bar.className = "plan-week-summary-bar tabular";
      anchorEl.parentNode.insertBefore(bar, anchorEl);
    }
    const wKpi = computeWeekUnitKpi(wList);
    const hasFreeze = isWeekFrozenKey(wKey) || (wList || []).some((x) => x && x.frozen === true);
    bar.innerHTML = `
      <span class="plan-week-summary-text">${wKpi.summaryLine}</span>
      ${hasFreeze ? `
        <span class="plan-week-summary-actions">
          <span class="plan-freeze-badge" title="마스터 자동 덮어쓰기 보호 (직접 수정 가능)">기록 보호</span>
        </span>` : ""}
    `;
  }

  function toggleNodeTier(state, wKey, nodeId, opts) {
    const wList = state?.plans?.["2027"]?.cascade?.weeks?.[wKey];
    if (!Array.isArray(wList)) return false;
    const node = wList.find((x) => x && x.id === nodeId);
    if (!node) return false;
    if (isNodeLocked(node, wKey)) {
      if (!(opts && opts.silent)) notifyFreezeBlocked();
      return false;
    }
    node.tier = getNodeTier(node) === "optional" ? "required" : "optional";
    if (!(opts && opts.skipSave) && hooks && typeof hooks.onMutate === "function") hooks.onMutate({ weekKey: wKey, reason: "tier" });
    if (!(opts && opts.skipRender)) render(state);
    return true;
  }

  function guardedDeleteWeekNode(state, wKey, nodeId, opts) {
    const wList = state?.plans?.["2027"]?.cascade?.weeks?.[wKey];
    if (!Array.isArray(wList)) return false;
    const node = wList.find((x) => x && x.id === nodeId);
    if (!node) return false;
    if (isNodeLocked(node, wKey)) {
      if (!(opts && opts.silent)) notifyFreezeBlocked();
      return false;
    }
    state.plans["2027"].cascade.weeks[wKey] = wList.filter((x) => x && x.id !== nodeId);
    if (!(opts && opts.skipSave) && hooks && typeof hooks.onMutate === "function") hooks.onMutate({ weekKey: wKey, reason: "delete" });
    if (!(opts && opts.skipRender)) render(state);
    return true;
  }

  function fillMasterCascade(state) {
    if (activeYear !== "2027" || !window.HSPC.create2027MasterCascade || !state) return 0;
    const plan = getPlan(state);
    plan.cascade = plan.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
    const master = window.HSPC.create2027MasterCascade();
    const meta = window.HSPC.WEEK_META_2027 || {};
    let added = 0;
    Object.entries(master.quarters).forEach(([qk, list]) => {
      if (!Array.isArray(plan.cascade.quarters[qk]) || plan.cascade.quarters[qk].length === 0) {
        plan.cascade.quarters[qk] = JSON.parse(JSON.stringify(list));
        added += list.length;
      }
    });
    Object.entries(master.months).forEach(([mk, list]) => {
      if (mk <= "2026-12") return;
      if (!Array.isArray(plan.cascade.months[mk]) || plan.cascade.months[mk].length === 0) {
        plan.cascade.months[mk] = JSON.parse(JSON.stringify(list));
        added += list.length;
      }
    });
    Object.entries(master.weeks).forEach(([wk, list]) => {
      if (isWeekFrozenKey(wk) || wk === "2026-12-W53") return;
      const startDate = meta[wk] && meta[wk].startDate;
      if (startDate && startDate <= "2026-12-30") return;
      if (!Array.isArray(plan.cascade.weeks[wk]) || plan.cascade.weeks[wk].length === 0) {
        plan.cascade.weeks[wk] = JSON.parse(JSON.stringify(list));
        added += list.length;
      }
    });
    return added;
  }

  function hasDailyLogs(task) {
    if (!task || !task.dailyLogs || typeof task.dailyLogs !== "object") return false;
    return Object.values(task.dailyLogs).some((v) => Number(v) > 0);
  }

  function getTaskDoneUnits(task) {
    if (!task) return 0;
    const est = getNodeEstPages(task);
    if (est <= 0) return 0;
    if (hasDailyLogs(task)) {
      const sum = Object.values(task.dailyLogs).reduce((s, v) => s + Math.max(0, Math.round(Number(v) || 0)), 0);
      return Math.min(est, sum);
    }
    if (task.done) return est;
    const du = Math.max(0, Math.round(Number(task.doneUnits) || 0));
    return Math.min(est, du);
  }

  function getTaskRemainingUnits(task) {
    const est = getNodeEstPages(task);
    if (est <= 0) return 0;
    return Math.max(0, est - getTaskDoneUnits(task));
  }

  function syncTaskDoneFlag(task, opts) {
    if (!task) return;
    const est = getNodeEstPages(task);
    const fromLogs = Boolean(opts && opts.fromDailyLogs === true);
    let doneU = 0;
    if (fromLogs) {
      const sum = task.dailyLogs && typeof task.dailyLogs === "object"
        ? Object.values(task.dailyLogs).reduce((s, v) => s + Math.max(0, Math.round(Number(v) || 0)), 0)
        : 0;
      doneU = est > 0 ? Math.min(est, sum) : sum;
    } else {
      doneU = getTaskDoneUnits(task);
    }
    task.doneUnits = doneU;
    if (est > 0) {
      task.done = doneU >= est;
    } else if (fromLogs) {
      task.done = doneU > 0;
    }
  }

  function getNextDayShort(dayShort) {
    const idx = DAY_ORDER.indexOf(dayShort);
    if (idx < 0 || idx >= DAY_ORDER.length - 1) return null;
    return DAY_ORDER[idx + 1];
  }

  function getTaskRenderDays(task) {
    const out = new Set(parseDayHint(task.dayHint));
    if (task && task.dailyLogs && typeof task.dailyLogs === "object") {
      Object.entries(task.dailyLogs).forEach(([d, v]) => {
        if (DAY_ORDER.includes(d) && Number(v) > 0) out.add(d);
      });
    }
    return DAY_ORDER.filter((d) => out.has(d));
  }

  function getDayUnitStats(task, dayShort) {
    const est = getNodeEstPages(task);
    const logged = Math.max(0, Math.round(Number(task.dailyLogs && task.dailyLogs[dayShort]) || 0));
    const rem = getTaskRemainingUnits(task);
    const renderDays = getTaskRenderDays(task);
    const hintDays = parseDayHint(task.dayHint);
    const activeTargetDay = hintDays.length ? hintDays[hintDays.length - 1] : (renderDays.length ? renderDays[renderDays.length - 1] : dayShort);

    if (est <= 0) {
      return {
        est: 0,
        logged: 0,
        remaining: 0,
        dayDone: task.done ? 1 : 0,
        dayTarget: 0,
        isCarryOverSource: false,
        isPartialDone: false,
        isDayDone: !!task.done
      };
    }

    // 기수행 기록이 있고 잔여분이 다른 요일에 배정된 경우 -> 이중 집계 방지
    const isCarryOverSource = logged > 0 && rem > 0 && dayShort !== activeTargetDay && renderDays.includes(activeTargetDay);
    if (isCarryOverSource) {
      return {
        est,
        logged,
        remaining: rem,
        dayDone: logged,
        dayTarget: logged,
        isCarryOverSource: true,
        isPartialDone: true,
        isDayDone: true
      };
    }

    // 아직 dailyLogs가 없는 구버전 완료 과제 호환
    if (!hasDailyLogs(task) && task.done) {
      const share = hintDays.length > 1 ? Math.round(est / hintDays.length) : est;
      return {
        est,
        logged: share,
        remaining: 0,
        dayDone: share,
        dayTarget: share,
        isCarryOverSource: false,
        isPartialDone: false,
        isDayDone: true
      };
    }

    // 현재 요일이 잔여분 배정 대상 요일인 경우
    const dayTarget = dayShort === activeTargetDay ? logged + rem : (logged > 0 ? logged : rem);
    const isDayDone = task.done || (rem === 0 && logged > 0) || (logged > 0 && rem > 0 && dayShort !== activeTargetDay);
    const isPartialDone = logged > 0 && rem > 0;
    return {
      est,
      logged,
      remaining: rem,
      dayDone: logged,
      dayTarget,
      isCarryOverSource: false,
      isPartialDone,
      isDayDone
    };
  }

  function getMonthsForQuarter(year, qKey) {
    const out = (Q_MONTHS[qKey] || Q_MONTHS.Q1).map((mm) => `${year}-${mm}`);
    if (String(year) === "2027" && qKey === "Q1") {
      out.unshift("2026-12");
    }
    return out;
  }

  function computeWeekUnitKpi(wList) {
    const list = (Array.isArray(wList) ? wList : []).filter(Boolean);
    const reqList = list.filter((w) => getNodeTier(w) === "required");
    const optList = list.filter((w) => getNodeTier(w) === "optional");
    const totalU = reqList.reduce((s, w) => s + getNodeEstPages(w), 0);
    const doneU = reqList.reduce((s, w) => {
      const ep = getNodeEstPages(w);
      return s + (ep > 0 ? Math.min(ep, getTaskDoneUnits(w)) : 0);
    }, 0);
    const doneCnt = reqList.filter((w) => w.done).length;
    const optCnt = optList.length;
    const optTotalU = optList.reduce((s, w) => s + getNodeEstPages(w), 0);
    const optSuf = optCnt > 0 ? ` · 선택 +${optCnt}` : "";
    if (totalU > 0) {
      const pct = Math.min(100, Math.round((doneU / totalU) * 100));
      return {
        pct, doneU, totalU, doneCnt, totalCnt: reqList.length, optCnt, optTotalU, hasUnits: true,
        text: `${pct}% (${doneU.toLocaleString()}/${totalU.toLocaleString()}단위)${optSuf}`,
        summaryLine: `필수 ${doneU.toLocaleString()}/${totalU.toLocaleString()}단위 (${pct}%)${optSuf}`
      };
    }
    const pct = reqList.length ? Math.round((doneCnt / reqList.length) * 100) : 0;
    return {
      pct, doneU: 0, totalU: 0, doneCnt, totalCnt: reqList.length, optCnt, optTotalU, hasUnits: false,
      text: `${pct}% (${doneCnt}/${reqList.length})${optSuf}`,
      summaryLine: `필수 ${doneCnt}/${reqList.length} (${pct}%)${optSuf}`
    };
  }

  function computeMonthUnitKpi(plan, monthKey) {
    const weeksObj = (plan.cascade && plan.cascade.weeks) || {};
    const prefix = `${monthKey}-`;
    const allW = [];
    Object.entries(weeksObj).forEach(([wk, list]) => {
      if (wk.startsWith(prefix) && Array.isArray(list)) allW.push(...list);
    });
    const wKpi = computeWeekUnitKpi(allW);
    if (wKpi.hasUnits) return wKpi;
    const mList = (plan.cascade && plan.cascade.months && plan.cascade.months[monthKey]) || [];
    const doneCnt = mList.filter((m) => m.done).length;
    const pct = mList.length ? Math.round((doneCnt / mList.length) * 100) : 0;
    return { pct, doneU: 0, totalU: 0, doneCnt, totalCnt: mList.length, hasUnits: false, text: `${pct}% (${doneCnt}/${mList.length})` };
  }

  function computeQuarterUnitKpi(plan, qKey) {
    const months = getMonthsForQuarter(plan.year || activeYear, qKey);
    const weeksObj = (plan.cascade && plan.cascade.weeks) || {};
    const allW = [];
    months.forEach((mk) => {
      const prefix = `${mk}-`;
      Object.entries(weeksObj).forEach(([wk, list]) => {
        if (wk.startsWith(prefix) && Array.isArray(list)) allW.push(...list);
      });
    });
    const wKpi = computeWeekUnitKpi(allW);
    if (wKpi.hasUnits) return wKpi;
    const qList = (plan.cascade && plan.cascade.quarters && plan.cascade.quarters[qKey]) || [];
    const doneCnt = qList.filter((q) => q.done).length;
    const pct = qList.length ? Math.round((doneCnt / qList.length) * 100) : 0;
    return { pct, doneU: 0, totalU: 0, doneCnt, totalCnt: qList.length, hasUnits: false, text: `${pct}% (${doneCnt}/${qList.length})` };
  }

  function computeNodeMetrics(qList, mList, wList, fullMonthsInQ, fullWeeksInQ) {
    const metrics = new Map();
    const wPool = Array.isArray(fullWeeksInQ) && fullWeeksInQ.length ? fullWeeksInQ : wList;
    const mPool = Array.isArray(fullMonthsInQ) && fullMonthsInQ.length ? fullMonthsInQ : mList;
    const seenW = new Set();
    const allW = [];
    wPool.concat(wList).forEach((w) => {
      if (w && w.id && !seenW.has(w.id)) { seenW.add(w.id); allW.push(w); }
    });
    const seenM = new Set();
    const allM = [];
    mPool.concat(mList).forEach((m) => {
      if (m && m.id && !seenM.has(m.id)) { seenM.add(m.id); allM.push(m); }
    });

    allW.forEach((w) => {
      const hasKpi = Number(w.kpiTarget) > 0;
      const pct = hasKpi ? Math.min(100, Math.round(((Number(w.kpiCur) || 0) / Number(w.kpiTarget)) * 100)) : (w.done ? 100 : 0);
      const label = hasKpi ? `${Number(w.kpiCur) || 0}/${w.kpiTarget}${w.kpiUnit || ""} (${pct}%)` : (w.done ? "완료 100%" : "0%");
      metrics.set(w.id, { pct, label, childCount: 0, hasKpi });
    });

    allM.forEach((m) => {
      const children = allW.filter((w) => w.parentId === m.id);
      const reqChildren = children.filter((c) => getNodeTier(c) === "required");
      const effChildren = reqChildren.length > 0 ? reqChildren : children;
      if (children.length > 0) {
        const totalP = effChildren.reduce((s, c) => s + getNodeEstPages(c), 0);
        if (totalP > 0) {
          const doneP = effChildren.reduce((s, c) => s + getTaskDoneUnits(c), 0);
          const pct = Math.min(100, Math.round((doneP / totalP) * 100));
          metrics.set(m.id, { pct, label: `${doneP.toLocaleString()}/${totalP.toLocaleString()}단위 · ${pct}%`, childCount: effChildren.length, hasKpi: false, doneP, totalP });
        } else {
          const avg = Math.round(effChildren.reduce((s, c) => s + (metrics.get(c.id)?.pct || 0), 0) / effChildren.length);
          const doneCnt = effChildren.filter((c) => (metrics.get(c.id)?.pct || 0) >= 100).length;
          metrics.set(m.id, { pct: avg, label: `${doneCnt}/${effChildren.length} · ${avg}%`, childCount: effChildren.length, hasKpi: false, doneP: 0, totalP: 0 });
        }
      } else {
        const hasKpi = Number(m.kpiTarget) > 0;
        const pct = hasKpi ? Math.min(100, Math.round(((Number(m.kpiCur) || 0) / Number(m.kpiTarget)) * 100)) : (m.done ? 100 : 0);
        const label = hasKpi ? `${Number(m.kpiCur) || 0}/${m.kpiTarget}${m.kpiUnit || ""} (${pct}%)` : (m.done ? "완료 100%" : "0%");
        metrics.set(m.id, { pct, label, childCount: 0, hasKpi, doneP: 0, totalP: 0 });
      }
    });

    qList.forEach((q) => {
      const children = allM.filter((m) => m.parentId === q.id);
      if (children.length > 0) {
        const totalP = children.reduce((s, c) => s + (metrics.get(c.id)?.totalP || 0), 0);
        if (totalP > 0) {
          const doneP = children.reduce((s, c) => s + (metrics.get(c.id)?.doneP || 0), 0);
          const pct = Math.min(100, Math.round((doneP / totalP) * 100));
          metrics.set(q.id, { pct, label: `${doneP.toLocaleString()}/${totalP.toLocaleString()}단위 · ${pct}%`, childCount: children.length, hasKpi: false, doneP, totalP });
        } else {
          const avg = Math.round(children.reduce((s, c) => s + (metrics.get(c.id)?.pct || 0), 0) / children.length);
          const doneCnt = children.filter((c) => (metrics.get(c.id)?.pct || 0) >= 100).length;
          metrics.set(q.id, { pct: avg, label: `${doneCnt}/${children.length} · ${avg}%`, childCount: children.length, hasKpi: false, doneP: 0, totalP: 0 });
        }
      } else {
        const hasKpi = Number(q.kpiTarget) > 0;
        const pct = hasKpi ? Math.min(100, Math.round(((Number(q.kpiCur) || 0) / Number(q.kpiTarget)) * 100)) : (q.done ? 100 : 0);
        const label = hasKpi ? `${Number(q.kpiCur) || 0}/${q.kpiTarget}${q.kpiUnit || ""} (${pct}%)` : (q.done ? "완료 100%" : "0%");
        metrics.set(q.id, { pct, label, childCount: 0, hasKpi, doneP: 0, totalP: 0 });
      }
    });
    return metrics;
  }

  function drawTreeConnectors(qList, mList, wList) {
    const board = $("plan-tree-board");
    const svg = $("plan-tree-svg");
    if (!board || !svg) return;
    const bRect = board.getBoundingClientRect();
    const scrollL = board.scrollLeft || 0;
    const scrollT = board.scrollTop || 0;
    const width = Math.max(board.scrollWidth, Math.ceil(bRect.width));
    const height = Math.max(board.scrollHeight, Math.ceil(bRect.height));
    svg.setAttribute("width", String(width));
    svg.setAttribute("height", String(height));
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

    const paths = [];
    const connectPair = (pEl, cEl, color) => {
      if (!pEl || !cEl) return;
      const pr = pEl.getBoundingClientRect();
      const cr = cEl.getBoundingClientRect();
      const x1 = pr.right - bRect.left + scrollL;
      const y1 = pr.top + pr.height / 2 - bRect.top + scrollT;
      const x2 = cr.left - bRect.left + scrollL;
      const y2 = cr.top + cr.height / 2 - bRect.top + scrollT;
      const midX = x1 + (x2 - x1) * 0.48;
      paths.push(`<path d="M ${x1} ${y1} H ${midX} V ${y2} H ${x2}" stroke="${color}" stroke-width="2.2" fill="none" stroke-linejoin="round" opacity="0.85" />`);
      paths.push(`<circle cx="${x1}" cy="${y1}" r="3" fill="${color}" />`);
      paths.push(`<circle cx="${x2}" cy="${y2}" r="3" fill="${color}" />`);
    };

    const qMap = new Map(qList.map((p) => [p.id, p]));
    mList.forEach((ch) => {
      if (!ch.parentId || !qMap.has(ch.parentId)) return;
      const color = (DIVS[getNodePillar(qMap.get(ch.parentId)).div] || DIVS.rnd).color;
      connectPair(
        board.querySelector(`.pt-node[data-node-id="${ch.parentId}"]`),
        board.querySelector(`.pt-node[data-node-id="${ch.id}"]`),
        color
      );
    });

    mList.forEach((m) => {
      const wgEl = board.querySelector(`.pt-w-group[data-group-parent="${m.id}"]`);
      if (!wgEl) return;
      const color = (DIVS[getNodePillar(m).div] || DIVS.rnd).color;
      connectPair(board.querySelector(`.pt-node[data-node-id="${m.id}"]`), wgEl, color);
    });

    svg.innerHTML = paths.join("");
  }

  function computeTreeRowLayout(qList, mList, wList) {
    const rowMap = new Map(); // id -> 1-based row index (2+, row 1 is headers)
    const usedM = new Set();
    let nextRow = 2;

    const placeM = (m) => {
      if (usedM.has(m.id)) return rowMap.get(m.id);
      usedM.add(m.id);
      const r = nextRow++;
      rowMap.set(m.id, r);
      return r;
    };

    qList.forEach((q) => {
      const mChildren = mList.filter((m) => m.parentId === q.id);
      if (mChildren.length > 0) {
        const firstRow = placeM(mChildren[0]);
        for (let i = 1; i < mChildren.length; i++) placeM(mChildren[i]);
        rowMap.set(q.id, firstRow);
      } else {
        rowMap.set(q.id, nextRow++);
      }
    });

    mList.forEach((m) => { if (!usedM.has(m.id)) placeM(m); });

    const mIds = new Set(mList.map((m) => m.id));
    const orphanWs = wList.filter((w) => !w.parentId || !mIds.has(w.parentId));
    if (orphanWs.length > 0) {
      rowMap.set("__orphan_w__", nextRow++);
    }

    return rowMap;
  }

  function renderNodeCard(node, level, colIdx, rowIdx, metrics, state, extraClass = "", hidePillarTag = false) {
    const pm = getNodePillar(node);
    const divInfo = DIVS[pm.div] || DIVS.rnd;
    const met = metrics.get(node.id) || { pct: 0, label: "0%", childCount: 0, hasKpi: false };
    const isDone = met.pct >= 100 || node.done;
    const isSrc = linkSource && linkSource.id === node.id;
    const isTargetCol = (linkSource && linkSource.level === "Q" && level === "M") || (linkSource && linkSource.level === "M" && level === "W");
    const posStyle = colIdx && rowIdx ? `style="grid-column:${colIdx};grid-row:${rowIdx};"` : "";
    const hasChildren = (level === "Q" && (state._visM || []).some((m) => m.parentId === node.id)) ||
                        (level === "M" && (state._visW || []).some((w) => w.parentId === node.id));
    const isCollapsed = collapsedIds.has(node.id);
    const wKey = `${activeM}-${activeW}`;
    const isFrozenFlag = level === "W" && (isWeekFrozenKey(wKey) || Boolean(node.frozen === true));
    const isLocked = level === "W" && isNodeLocked(node, wKey);
    const tier = getNodeTier(node);
    return `
      <div class="pt-node pt-div-${pm.div} ${extraClass} ${isDone ? "is-done" : ""} ${isFrozenFlag ? "is-frozen" : ""} ${isSrc ? "is-link-source" : ""} ${isTargetCol ? "is-link-target" : ""}" ${posStyle} draggable="${isLocked ? "false" : "true"}" data-node-id="${node.id}" data-level="${level}">
        ${!hidePillarTag ? `
        <div class="pt-node-top">
          <span class="pt-pillar-tag"><span class="pt-div-dot" style="background:${divInfo.color};"></span>${pm.label}${isFrozenFlag ? ` <span class="plan-freeze-badge is-xs">기록 보호</span>` : ""}${node.borrowedFromWeek ? ` <span class="plan-borrow-badge">${String(node.borrowedFromWeek).replace(/^(\d{4})-(\d{2})-W(\d+)$/, "$2/$3W")} 당겨옴</span>` : ""}</span>
          <span style="display:inline-flex;align-items:center;gap:2px;">
            ${hasChildren ? `<button class="plan-task-del" data-act="collapse" data-level="${level}" data-id="${node.id}" title="${isCollapsed ? "펼치기" : "접기"}">${isCollapsed ? "▸" : "▾"}</button>` : ""}
            <button class="plan-task-del" data-act="del" data-level="${level}" data-id="${node.id}" title="삭제" ${isLocked ? "disabled" : ""}>×</button>
          </span>
        </div>` : `${isFrozenFlag ? `<span class="plan-freeze-badge is-xs" style="position:absolute;top:5px;right:24px;">기록 보호</span>` : ""}<button class="plan-task-del" style="position:absolute;top:6px;right:6px;" data-act="del" data-level="${level}" data-id="${node.id}" title="삭제" ${isLocked ? "disabled" : ""}>×</button>`}
        <div class="pt-node-body">
          <input type="checkbox" ${node.done ? "checked" : ""} ${isLocked ? "disabled" : ""} data-act="toggle" data-level="${level}" data-id="${node.id}" style="width:auto;margin-top:3px;" />
          <span>${node.text}</span>
        </div>
        ${level !== "W" || met.hasKpi ? `
        <div class="pt-kpi-row tabular">
          <span>${met.childCount > 0 ? "하위 달성" : met.hasKpi ? "KPI" : "진행"}</span>
          <strong>${met.label.replace("하위 ", "")}</strong>
        </div>
        <div class="pt-kpi-bar"><div class="pt-kpi-fill" style="width:${met.pct}%;background:${divInfo.color};"></div></div>` : ""}
        ${level === "W" ? (() => {
          const ep = getNodeEstPages(node);
          const du = getTaskDoneUnits(node);
          const progHtml = du > 0 && !node.done
            ? `<span class="badge badge-info tabular" style="font-size:10px;padding:1px 5px;margin-left:4px;">진행 ${du}${ep > 0 ? "/" + ep : ""}단위</span>`
            : "";
          return `<div class="pt-est-row"><label class="pt-est-wrap tabular">예상 <input type="number" min="0" max="9999" value="${ep > 0 ? ep : ""}" placeholder="0" ${isLocked ? "disabled" : ""} data-act="est-pages" data-level="${level}" data-id="${node.id}" />단위</label>${progHtml}</div>`;
        })() : ""}
        <div class="pt-node-actions">
          ${met.hasKpi ? `<button class="pt-mini-btn" data-act="kpi-inc" data-level="${level}" data-id="${node.id}" ${isLocked ? "disabled" : ""}>+1</button>` : ""}
          ${level === "W" && node.borrowedFromWeek && !node.done ? `<button type="button" class="pt-mini-btn plan-return-btn" data-return-borrow="${node.id}" data-return-wk="${wKey}">원래 자리로</button>` : ""}
          ${level === "W" && !isLocked && !node.borrowedFromWeek ? `<button class="pt-mini-btn plan-tier-btn ${tier === "optional" ? "is-opt" : "is-req"}" data-act="toggle-tier" data-level="W" data-id="${node.id}">${tier === "optional" ? "선택→필수" : "필수→선택"}</button>` : ""}
          <button class="pt-mini-btn" data-act="move-up" data-level="${level}" data-id="${node.id}" title="위로" ${isLocked ? "disabled" : ""}>▲</button>
          <button class="pt-mini-btn" data-act="move-down" data-level="${level}" data-id="${node.id}" title="아래로" ${isLocked ? "disabled" : ""}>▼</button>
          <button class="pt-mini-btn" data-act="edit" data-level="${level}" data-id="${node.id}" ${isLocked ? "disabled" : ""}>편집</button>
          ${level === "W" ? `<button class="pt-mini-btn" data-act="jump" data-level="${level}" data-id="${node.id}" title="실행 화면 이동">${node.div === "rnd" ? "학습→" : node.div === "hc" ? "운동→" : node.div === "fin" ? "자산→" : node.div === "media" ? "기록→" : "실적→"}</button>` : ""}
          ${level !== "W" ? `<button class="pt-mini-btn" data-act="spawn" data-level="${level}" data-id="${node.id}">+ 하위</button>` : ""}
          ${level !== "W" ? `<button class="pt-mini-btn" data-act="link" data-level="${level}" data-id="${node.id}">${isSrc ? "연결 중..." : "연결"}</button>` : ""}
          ${level !== "Q" && node.parentId ? `<button class="pt-mini-btn" data-act="unlink" data-level="${level}" data-id="${node.id}" ${isLocked ? "disabled" : ""}>선 해제</button>` : ""}
        </div>
      </div>`;
  }

  function renderTreeGrid(qList, mList, wList, metrics, state) {
    const grid = $("plan-tree-grid");
    if (!grid) return;

    const reqW = wList.filter((w) => getNodeTier(w) === "required");
    const optW = wList.filter((w) => getNodeTier(w) === "optional");
    const rowMap = computeTreeRowLayout(qList, mList, reqW);
    const plan = getPlan(state);
    const qKpi = computeQuarterUnitKpi(plan, activeQ);
    const mKpi = computeMonthUnitKpi(plan, activeM);
    const wKpi = computeWeekUnitKpi(wList);
    const qBadge = qKpi.totalU > 0 ? `<span class="badge badge-neutral tabular">${qKpi.doneU.toLocaleString()}/${qKpi.totalU.toLocaleString()}단위</span>` : "";
    const mBadge = mKpi.totalU > 0 ? `<span class="badge badge-neutral tabular">${mKpi.doneU.toLocaleString()}/${mKpi.totalU.toLocaleString()}단위</span>` : "";
    const wBadge = wKpi.totalU > 0 ? `<span class="badge badge-neutral tabular">${wKpi.doneU.toLocaleString()}/${wKpi.totalU.toLocaleString()}단위</span>` : "";
    const headersHtml = `
      <div class="plan-tree-col-head" style="grid-column:1;grid-row:1;">분기 <span class="badge badge-neutral" id="plan-cnt-q">${qList.length}</span>${qBadge}</div>
      <div class="plan-tree-col-head" style="grid-column:2;grid-row:1;">월간 <span class="badge badge-neutral" id="plan-cnt-m">${mList.length}</span>${mBadge}</div>
      <div class="plan-tree-col-head" style="grid-column:3;grid-row:1;">주간 필수 <span class="badge badge-neutral" id="plan-cnt-w">${reqW.length}</span>${wBadge}</div>
    `;

    const wGroupHtml = [];
    mList.forEach((m) => {
      const wChildren = reqW.filter((w) => w.parentId === m.id);
      if (!wChildren.length) return;
      const r = rowMap.get(m.id) || 2;
      const borderColor = (DIVS[getNodePillar(m).div] || DIVS.rnd).color;
      const parentPillarId = getNodePillar(m).id;
      wGroupHtml.push(`
        <div class="pt-w-group" data-group-parent="${m.id}" style="grid-column:3;grid-row:${r};border-left-color:${borderColor};">
          <div class="pt-w-group-grid">
            ${wChildren.map((w) => renderNodeCard(w, "W", null, null, metrics, state, "is-weekly-mini", getNodePillar(w).id === parentPillarId)).join("")}
          </div>
        </div>`);
    });

    const mIds = new Set(mList.map((m) => m.id));
    const orphanWs = reqW.filter((w) => !w.parentId || !mIds.has(w.parentId));
    if (orphanWs.length) {
      const r = rowMap.get("__orphan_w__") || 2;
      wGroupHtml.push(`
        <div class="pt-w-group" style="grid-column:3;grid-row:${r};">
          <div class="pt-w-group-grid">
            ${orphanWs.map((w) => renderNodeCard(w, "W", null, null, metrics, state, "is-weekly-mini")).join("")}
          </div>
        </div>`);
    }

    const nodesHtml = [
      ...qList.map((n) => renderNodeCard(n, "Q", 1, rowMap.get(n.id) || 2, metrics, state)),
      ...mList.map((n) => renderNodeCard(n, "M", 2, rowMap.get(n.id) || 2, metrics, state)),
      ...wGroupHtml
    ];

    grid.innerHTML = headersHtml + nodesHtml.join("");

    // 선택 (미래 계획 당겨오기) 하단 접힘 섹션 (#plan-tree-board 형제 컨테이너로 SVG 분리)
    const board = $("plan-tree-board");
    let optWrap = $("plan-cascade-opt-wrap");
    if (board && board.parentNode && !optWrap) {
      optWrap = document.createElement("div");
      optWrap.id = "plan-cascade-opt-wrap";
      board.parentNode.insertBefore(optWrap, board.nextSibling);
    }
    if (optWrap) {
      const optU = optW.reduce((s, w) => s + getNodeEstPages(w), 0);
      const curWkKey = `${activeM}-${activeW}`;
      optWrap.innerHTML = `
        <details class="plan-opt-section" ${optW.length > 0 ? "open" : ""}>
          <summary class="plan-opt-summary tabular">
            <span>선택 (미래 계획 당겨오기)</span>
            <span class="badge badge-neutral">+${optW.length}${optU > 0 ? ` · ${optU}단위` : ""}</span>
            <button type="button" class="pt-mini-btn plan-pull-btn" data-open-pull-future="${curWkKey}">+ 미래 계획 끌어오기</button>
          </summary>
          ${optW.length > 0 ? `<div class="plan-opt-grid">
            ${optW.map((w) => renderNodeCard(w, "W", null, null, metrics, state, "is-weekly-mini is-optional-card", false)).join("")}
          </div>` : `<div class="page-subtitle" style="margin-top:6px;">당겨온 항목이 없습니다. 실행하지 않아도 달성률 변동 0%.</div>`}
        </details>`;
      bindPullAndReturnBtns(optWrap, state);
    }

    const bindActs = (root) => {
      if (!root) return;
      root.querySelectorAll("[data-act]").forEach((ctrl) => {
        const act = ctrl.dataset.act;
        const id = ctrl.dataset.id;
        const lvl = ctrl.dataset.level;
        const evtName = act === "toggle" || act === "est-pages" ? "change" : "click";
        ctrl.addEventListener(evtName, (e) => {
          e.stopPropagation();
          handleNodeAction(state, lvl, id, act, ctrl.checked, ctrl.value);
        });
      });
    };

    if (linkSource) {
      const targetLevel = linkSource.level === "Q" ? "M" : "W";
      const targetList = targetLevel === "M" ? mList : wList;
      grid.querySelectorAll(`.pt-node[data-level="${targetLevel}"]`).forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest("button, input")) return;
          const node = targetList.find((n) => n.id === card.dataset.nodeId);
          if (!node) return;
          if (targetLevel === "W" && isNodeLocked(node, `${activeM}-${activeW}`)) { notifyFreezeBlocked(); return; }
          node.parentId = node.parentId === linkSource.id ? null : linkSource.id;
          linkSource = null;
          hooks.onMutate();
          render(state);
        });
      });
    }

    bindActs(grid);
    bindActs(optWrap);

    // 드래그 앤 드롭 순서 변경 (같은 열 내 이동 및 주간 그룹 이동)
    let dragInfo = null;
    grid.querySelectorAll(".pt-node[draggable='true']").forEach((card) => {
      card.addEventListener("dragstart", (e) => {
        if (e.target.closest("input, button, select")) {
          e.preventDefault();
          return;
        }
        dragInfo = { id: card.dataset.nodeId, level: card.dataset.level };
        card.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", card.dataset.nodeId);
        }
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
        grid.querySelectorAll(".pt-node.is-drag-over").forEach((el) => el.classList.remove("is-drag-over"));
        dragInfo = null;
      });
      card.addEventListener("dragover", (e) => {
        if (!dragInfo || dragInfo.level !== card.dataset.level || dragInfo.id === card.dataset.nodeId) return;
        e.preventDefault();
        card.classList.add("is-drag-over");
      });
      card.addEventListener("dragleave", () => {
        card.classList.remove("is-drag-over");
      });
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        card.classList.remove("is-drag-over");
        if (!dragInfo || dragInfo.level !== card.dataset.level || dragInfo.id === card.dataset.nodeId) return;
        const rect = card.getBoundingClientRect();
        const dropAfter = e.clientY > rect.top + rect.height / 2;
        if (reorderNodeInSource(state, dragInfo.level, dragInfo.id, card.dataset.nodeId, { dropAfter })) {
          dragInfo = null;
          hooks.onMutate();
          render(state);
        } else {
          dragInfo = null;
        }
      });
    });

    // .pt-w-group 컨테이너 간 드래그 이동 지원 (다른 월간 그룹으로 주간 카드 이동)
    grid.querySelectorAll(".pt-w-group").forEach((grp) => {
      grp.addEventListener("dragover", (e) => {
        if (!dragInfo || dragInfo.level !== "W") return;
        e.preventDefault();
        grp.classList.add("is-drag-over");
      });
      grp.addEventListener("dragleave", (e) => {
        if (!grp.contains(e.relatedTarget)) grp.classList.remove("is-drag-over");
      });
      grp.addEventListener("drop", (e) => {
        if (e.target.closest(".pt-node[draggable='true']")) return;
        e.preventDefault();
        grp.classList.remove("is-drag-over");
        if (!dragInfo || dragInfo.level !== "W") return;
        const targetParentId = grp.dataset.groupParent || null;
        const wKey = `${activeM}-${activeW}`;
        if (isWeekLocked(wKey)) {
          notifyFreezeBlocked();
          return;
        }
        const srcArr = plan.cascade.weeks[wKey] || [];
        const node = srcArr.find((n) => n && n.id === dragInfo.id);
        if (node) {
          node.parentId = targetParentId;
          dragInfo = null;
          hooks.onMutate();
          render(state);
        }
      });
    });
  }

  function reorderNodeInSource(state, level, fromId, targetId, opts) {
    const plan = getPlan(state);
    const wKey = `${activeM}-${activeW}`;
    const srcArr = (opts && Array.isArray(opts.overrideArr))
      ? opts.overrideArr
      : level === "Q"
        ? (plan.cascade.quarters[activeQ] || [])
        : level === "M"
          ? (plan.cascade.months[activeM] || [])
          : (plan.cascade.weeks[wKey] || []);
    const fromIdx = srcArr.findIndex((n) => n && n.id === fromId);
    const toIdx = srcArr.findIndex((n) => n && n.id === targetId);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return false;

    // splice 전 targetParentId·refId 캡처 (fromIdx < toIdx 오프바이원 원천 제거)
    const targetNode = srcArr[toIdx];
    const targetParentId = targetNode ? targetNode.parentId : null;
    const refId = targetNode ? targetNode.id : null;
    const dropAfter = Boolean(opts && opts.dropAfter);

    const [moved] = srcArr.splice(fromIdx, 1);
    if (level === "W") {
      moved.parentId = targetParentId ?? moved.parentId;
    }
    const nextToIdx = srcArr.findIndex((n) => n && n.id === refId);
    if (nextToIdx >= 0) {
      srcArr.splice(nextToIdx + (dropAfter ? 1 : 0), 0, moved);
    } else {
      srcArr.push(moved);
    }
    return true;
  }

  function swapNodeInSiblingGroup(targetArr, level, id, dir, parentIdSet) {
    const idx = targetArr.findIndex((n) => n && n.id === id);
    if (idx < 0) return false;
    if (level === "Q") {
      const swapIdx = dir === "move-up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= targetArr.length) return false;
      const tmp = targetArr[idx];
      targetArr[idx] = targetArr[swapIdx];
      targetArr[swapIdx] = tmp;
      return true;
    }
    const getGrpKey = (n) => (n && n.parentId && (!parentIdSet || parentIdSet.has(n.parentId))) ? n.parentId : "__orphan__";
    const myKey = getGrpKey(targetArr[idx]);
    const sibIdxs = [];
    for (let i = 0; i < targetArr.length; i++) {
      if (getGrpKey(targetArr[i]) === myKey) sibIdxs.push(i);
    }
    const pos = sibIdxs.indexOf(idx);
    const swapPos = dir === "move-up" ? pos - 1 : pos + 1;
    if (pos < 0 || swapPos < 0 || swapPos >= sibIdxs.length) return false;
    const a = sibIdxs[pos];
    const b = sibIdxs[swapPos];
    const tmp = targetArr[a];
    targetArr[a] = targetArr[b];
    targetArr[b] = tmp;
    return true;
  }

  function handleNodeAction(state, level, id, act, checked, rawVal) {
    const plan = getPlan(state);
    const qList = plan.cascade.quarters[activeQ] || [];
    const mList = plan.cascade.months[activeM] || [];
    const wKey = `${activeM}-${activeW}`;
    const wList = plan.cascade.weeks[wKey] || [];
    const targetArr = level === "Q" ? qList : level === "M" ? mList : wList;
    const node = targetArr.find((n) => n.id === id);
    if (!node) return;

    if (act === "toggle-tier" && level === "W") {
      toggleNodeTier(state, wKey, id);
      return;
    }
    const mutatingActs = ["toggle", "est-pages", "move-up", "move-down", "edit", "kpi-inc", "unlink", "del"];
    if (level === "W" && mutatingActs.includes(act) && isNodeLocked(node, wKey)) {
      notifyFreezeBlocked();
      renderCascade(state);
      return false;
    }
    if (level === "M" && act === "spawn" && isWeekLocked(wKey)) {
      notifyFreezeBlocked();
      return false;
    }

    if (act === "toggle") {
      node.done = !!checked;
      if (level === "W" && getNodeEstPages(node) > 0) {
        if (node.done) {
          const days = parseDayHint(node.dayHint);
          const targetDay = days.length ? days[days.length - 1] : DAY_ORDER[new Date().getDay()];
          node.dailyLogs = node.dailyLogs || {};
          const otherSum = Object.entries(node.dailyLogs).reduce((s, [d, v]) => d === targetDay ? s : s + Math.max(0, Number(v) || 0), 0);
          node.dailyLogs[targetDay] = Math.max(0, getNodeEstPages(node) - otherSum);
          node.doneUnits = getNodeEstPages(node);
        } else {
          node.dailyLogs = {};
          node.doneUnits = 0;
        }
      }
      if (level === "W" && node.borrowedFromWeek) {
        syncBorrowedTaskCompletion(state, node, wKey);
      }
      if (hooks && typeof hooks.onTaskToggle === "function") {
        hooks.onTaskToggle(node, node.done);
      }
    } else if (act === "collapse") {
      if (collapsedIds.has(id)) collapsedIds.delete(id);
      else collapsedIds.add(id);
      renderCascade(state);
      return;
    } else if (act === "est-pages") {
      const v = Math.max(0, parseInt(rawVal || "0", 10) || 0);
      node.estPages = v;
    } else if (act === "move-up" || act === "move-down") {
      const parentSet = level === "W"
        ? new Set(mList.map((m) => m && m.id).filter(Boolean))
        : (level === "M" ? new Set(qList.map((q) => q && q.id).filter(Boolean)) : null);
      if (!swapNodeInSiblingGroup(targetArr, level, id, act, parentSet)) return;
    } else if (act === "jump") {
      const targetView = node.div === "rnd" ? "view-study"
        : node.div === "hc" ? "view-workout"
        : node.div === "fin" ? "view-finance"
        : node.div === "media" ? "view-reports"
        : "view-reports";
      if (hooks && typeof hooks.onJumpView === "function") {
        hooks.onJumpView(targetView, node);
      }
      return;
    } else if (act === "edit") {
      const nextText = prompt("계획 내용을 수정하세요:", node.text || "");
      if (nextText === null || !nextText.trim()) return;
      node.text = nextText.trim();
    } else if (act === "kpi-inc") {
      node.kpiCur = (Number(node.kpiCur) || 0) + 1;
      if (Number(node.kpiTarget) > 0 && node.kpiCur >= Number(node.kpiTarget)) node.done = true;
    } else if (act === "unlink") {
      node.parentId = null;
    } else if (act === "link") {
      linkSource = linkSource && linkSource.id === id ? null : { level, id, text: node.text };
      renderCascade(state);
      return;
    } else if (act === "spawn") {
      const childLabel = level === "Q" ? "월간" : "주간";
      const text = prompt(`[${node.text}]의 하위 ${childLabel} 계획을 입력하세요:`);
      if (!text || !text.trim()) return;
      const pm = getNodePillar(node);
      const child = {
        id: (level === "Q" ? "pm-" : "pw-") + Date.now(),
        pillarId: pm.id,
        div: pm.div,
        text: text.trim(),
        done: false,
        parentId: node.id
      };
      if (level === "Q") {
        plan.cascade.months[activeM] = plan.cascade.months[activeM] || [];
        plan.cascade.months[activeM].push(child);
      } else {
        plan.cascade.weeks[wKey] = plan.cascade.weeks[wKey] || [];
        plan.cascade.weeks[wKey].push(child);
      }
    } else if (act === "del") {
      if (level === "Q") {
        plan.cascade.quarters[activeQ] = qList.filter((n) => n.id !== id);
        mList.forEach((m) => { if (m.parentId === id) m.parentId = null; });
      } else if (level === "M") {
        plan.cascade.months[activeM] = mList.filter((n) => n.id !== id);
        wList.forEach((w) => { if (w.parentId === id) w.parentId = null; });
      } else {
        if (!guardedDeleteWeekNode(state, wKey, id, { skipSave: true, skipRender: true })) return false;
      }
      if (linkSource && linkSource.id === id) linkSource = null;
    }

    hooks.onMutate((level === "W" || (level === "M" && act === "spawn")) ? { weekKey: wKey, reason: act } : undefined);
    render(state);
  }

  function renderCascade(state) {
    const plan = getPlan(state);
    plan.cascade = plan.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
    syncMonthDropdown();
    syncWeekDropdown(state);

    const allQ = plan.cascade.quarters[activeQ] || [];
    const allM = plan.cascade.months[activeM] || [];
    const wKey = `${activeM}-${activeW}`;
    const allW = plan.cascade.weeks[wKey] || [];

    // 1) 만다라트 8대 목표 필터 적용
    let qList = activePillarFilter === "all" ? allQ : allQ.filter((n) => String(getNodePillar(n).id) === activePillarFilter);
    let mList = activePillarFilter === "all" ? allM : allM.filter((n) => String(getNodePillar(n).id) === activePillarFilter);
    let wList = activePillarFilter === "all" ? allW : allW.filter((n) => String(getNodePillar(n).id) === activePillarFilter);

    // 2) 분기·월간 전체 하위 단위 집계 (단일 선택 주간이 아닌 전체 확장)
    const qMonths = getMonthsForQuarter(plan.year || activeYear, activeQ);
    const fullMonthsInQ = [];
    const fullWeeksInQ = [];
    const weeksDict = (plan.cascade && plan.cascade.weeks) || {};
    const monthsDict = (plan.cascade && plan.cascade.months) || {};
    qMonths.forEach((mk) => {
      (monthsDict[mk] || []).forEach((it) => fullMonthsInQ.push(it));
      const prefix = `${mk}-`;
      Object.entries(weeksDict).forEach(([wk, arr]) => {
        if (wk.startsWith(prefix) && Array.isArray(arr)) {
          arr.forEach((it) => fullWeeksInQ.push(it));
        }
      });
    });
    const metrics = computeNodeMetrics(allQ, allM, allW, fullMonthsInQ, fullWeeksInQ);

    // 3) '이번 주 연결만 보기' 필터 적용
    if (activeWeekOnly) {
      const mIdsWithW = new Set(wList.map((w) => w.parentId).filter(Boolean));
      mList = mList.filter((m) => mIdsWithW.has(m.id));
      const qIdsWithM = new Set(mList.map((m) => m.parentId).filter(Boolean));
      qList = qList.filter((q) => qIdsWithM.has(q.id));
    }

    state._visM = mList;
    state._visW = wList;

    // 4) 접기(collapsedIds) 상태 반영 — 부모가 allMIds에 없는 고아 주간 과제(알바 등)는 항상 orphanWs에 노출
    const allMIds = new Set(allM.map((m) => m.id));
    const visM = mList.filter((m) => !m.parentId || !collapsedIds.has(m.parentId));
    const visMIds = new Set(visM.map((m) => m.id));
    const visW = wList.filter((w) => {
      if (!w.parentId || !allMIds.has(w.parentId)) return true;
      return visMIds.has(w.parentId) && !collapsedIds.has(w.parentId);
    });

    if ($("plan-cnt-q")) $("plan-cnt-q").textContent = String(qList.length);
    if ($("plan-cnt-m")) $("plan-cnt-m").textContent = String(visM.length);
    if ($("plan-cnt-w")) $("plan-cnt-w").textContent = String(visW.length);

    const banner = $("plan-link-banner");
    if (banner) {
      if (linkSource) {
        banner.style.display = "flex";
        $("plan-link-banner-text").textContent = `연결 모드: "${linkSource.text}"와 연결할 ${linkSource.level === "Q" ? "월간" : "주간"} 칸을 클릭하세요.`;
      } else {
        banner.style.display = "none";
      }
    }

    renderWeekSummaryBar("plan-cascade-week-bar", $("plan-tree-board"), state, wKey, allW);
    renderTreeGrid(qList, visM, visW, metrics, state);

    drawTreeConnectors(qList, visM, visW);
    setTimeout(() => drawTreeConnectors(qList, visM, visW), 30);
  }

  function renderPlanStats(state) {
    const bar = $("plan-stats-bar");
    if (!bar) return;
    const plan = getPlan(state);
    const items = [];
    (plan.pillars || []).forEach((p) => (p.items || []).forEach((it) => items.push(it)));
    const avgManda = items.length
      ? Math.round(items.reduce((s, it) => {
          const live = computeLiveMetric(it, state);
          return s + (live ? live.pct : Number(it.progress || 0));
        }, 0) / items.length)
      : 0;
    const doneManda = items.filter((it) => Number(it.progress || 0) >= 100).length;

    const qKpi = computeQuarterUnitKpi(plan, activeQ);
    const mKpi = computeMonthUnitKpi(plan, activeM);
    const wList = plan.cascade?.weeks?.[`${activeM}-${activeW}`] || [];
    const wKpi = computeWeekUnitKpi(wList);

    bar.innerHTML = `
      <div class="plan-stat-card"><div class="plan-stat-label">${plan.year} 만다라트</div><div class="plan-stat-val">${avgManda}% <span style="font-size:12px;font-weight:400;color:var(--text-muted);">(${doneManda}/${items.length})</span></div></div>
      <div class="plan-stat-card"><div class="plan-stat-label">${activeQ} 분기 KPI</div><div class="plan-stat-val">${qKpi.text}</div></div>
      <div class="plan-stat-card"><div class="plan-stat-label">${activeM} 월간 KPI</div><div class="plan-stat-val">${mKpi.text}</div></div>
      <div class="plan-stat-card"><div class="plan-stat-label">${activeW} 주간 KPI</div><div class="plan-stat-val">${wKpi.text}</div></div>
    `;
  }

  const DAY_ORDER = ["일", "월", "화", "수", "목", "금", "토"];

  function parseDayHint(hint) {
    if (!hint) return [];
    const s = String(hint).trim();
    if (!s) return [];
    if (s.includes("매일")) return DAY_ORDER.slice();
    const out = new Set();
    // 범위 표현 (예: 월~목, 화~금, 금~일)
    const rangeRe = /([월화수목금토일])\s*[~-]\s*([월화수목금토일])/g;
    let m;
    while ((m = rangeRe.exec(s)) !== null) {
      const a = DAY_ORDER.indexOf(m[1]);
      const b = DAY_ORDER.indexOf(m[2]);
      if (a >= 0 && b >= 0) {
        if (a <= b) {
          for (let i = a; i <= b; i++) out.add(DAY_ORDER[i]);
        } else {
          for (let i = a; i < DAY_ORDER.length; i++) out.add(DAY_ORDER[i]);
          for (let i = 0; i <= b; i++) out.add(DAY_ORDER[i]);
        }
      }
    }
    DAY_ORDER.forEach((d) => {
      if (s.includes(d)) out.add(d);
    });
    return Array.from(out);
  }

  function distributeWeeklyTasksToDays(wList) {
    const byDay = { 일: [], 월: [], 화: [], 수: [], 목: [], 금: [], 토: [] };
    const fallbackDays = ["월", "화", "수", "목", "금", "토"]; // 일요일은 아르바이트 고정
    let fbIdx = 0;
    (wList || []).forEach((task) => {
      const days = getTaskRenderDays(task);
      if (days.length > 0) {
        days.forEach((d) => { if (byDay[d]) byDay[d].push(task); });
      } else {
        const d = fallbackDays[fbIdx % fallbackDays.length];
        fbIdx++;
        task.dayHint = d;
        byDay[d].push(task);
      }
    });
    return byDay;
  }

  function renderDailyGuide(state) {
    const grid = $("plan-daily-grid");
    const hero = $("plan-daily-today-hero");
    if (!grid || !hero) return;

    const plan = getPlan(state);
    plan.cascade = plan.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };

    // 월/주 셀렉터 동기화 (2027 전체 13개월 선택 가능)
    const dmSel = $("plan-daily-m-select");
    const dwSel = $("plan-daily-w-select");
    if (dmSel) {
      const allMonths = [];
      if (activeYear === "2027") allMonths.push({ val: "2026-12", label: "2026년 12월 (51~53W)" });
      for (let mm = 1; mm <= 12; mm++) {
        const s = String(mm).padStart(2, "0");
        allMonths.push({ val: `${activeYear}-${s}`, label: `${activeYear}년 ${mm}월` });
      }
      if (!allMonths.some((m) => m.val === activeM)) activeM = allMonths[0].val;
      dmSel.innerHTML = allMonths
        .map((m) => `<option value="${m.val}" ${m.val === activeM ? "selected" : ""}>${m.label}</option>`)
        .join("");
    }
    if (dwSel) {
      const opts = getWeekOptionsForMonth(activeM, plan);
      if (!opts.some((o) => o.val === activeW)) activeW = opts[0].val;
      dwSel.innerHTML = opts
        .map((o) => `<option value="${o.val}" ${o.val === activeW ? "selected" : ""}>${o.label}</option>`)
        .join("");
    }

    const wKey = `${activeM}-${activeW}`;
    const wList = plan.cascade.weeks[wKey] || [];
    const byDay = distributeWeeklyTasksToDays(wList);
    const tpl = window.HSPC.DAILY_SCHEDULE_TEMPLATE || [];

    const todayDow = new Date().getDay(); // 0=일, 1=월...
    const todayMap = ["일", "월", "화", "수", "목", "금", "토"];
    const todayShort = todayMap[todayDow];

    const mLabel = activeM === "2026-12" ? "2026년 12월" : `${activeM.slice(0, 4)}년 ${parseInt(activeM.slice(5, 7), 10)}월`;
    const wLabel = activeW.replace("W", "") + "주차";
    const heading = $("plan-daily-heading");
    if (heading) heading.textContent = `${mLabel} · ${wLabel} 일간 가이드`;

    // 오늘의 핵심 액션 히어로
    const todayTpl = tpl.find((d) => d.short === todayShort) || tpl[0];
    const todayTasks = byDay[todayShort] || [];
    const todayStatsList = todayTasks.map((t) => ({ t, ds: getDayUnitStats(t, todayShort) }));
    const buildDailyChipHtml = ({ t, ds }) => {
      const pm = getNodePillar(t);
      const col = (DIVS[pm.div] || DIVS.rnd).color;
      const locked = isNodeLocked(t, wKey);
      const showFrz = isWeekFrozenKey(wKey) || t.frozen === true;
      const tier = getNodeTier(t);
      const badgeTxt = ds.est <= 0 ? "" : ds.isCarryOverSource ? `+${ds.logged}단위` : ds.isPartialDone ? `${ds.logged}/${ds.est}` : `${ds.dayTarget}`;
      return `
        <label class="daily-task-chip ${ds.isDayDone ? "is-done" : ""} ${ds.isPartialDone ? "is-partial" : ""} ${showFrz ? "is-frozen" : ""}">
          <input type="checkbox" ${ds.isDayDone ? "checked" : ""} ${locked ? "disabled" : ""} data-daily-task-id="${t.id}" data-daily-day="${todayShort}" />
          <span class="pt-div-dot" style="background:${col};"></span>
          <span class="daily-task-text">${t.text}${ds.isCarryOverSource ? " (일부)" : (ds.remaining > 0 && hasDailyLogs(t) ? " (잔여)" : "")}${showFrz ? ` <span class="plan-freeze-badge is-xs">기록 보호</span>` : ""}${t.borrowedFromWeek ? ` <span class="plan-borrow-badge">${String(t.borrowedFromWeek).replace(/^(\d{4})-(\d{2})-W(\d+)$/, "$2/$3W")} 당겨옴</span>` : ""}</span>
          ${t.borrowedFromWeek && !ds.isDayDone ? `<button type="button" class="pt-mini-btn plan-return-btn" data-return-borrow="${t.id}" data-return-wk="${wKey}">원래 자리로</button>` : (!locked && !t.borrowedFromWeek ? `<button type="button" class="plan-tier-pill ${tier === "optional" ? "is-opt" : "is-req"}" data-daily-tier="${t.id}">${tier === "optional" ? "선택" : "필수"}</button>` : "")}
          ${badgeTxt ? `<span class="daily-task-unit tabular is-clickable" data-partial-trigger="${t.id}" data-partial-day="${todayShort}" title="부분 수행 기록">${badgeTxt}</span>` : ""}
        </label>`;
    };
    const reqToday = todayStatsList.filter((x) => getNodeTier(x.t) === "required");
    const optToday = todayStatsList.filter((x) => getNodeTier(x.t) === "optional");
    const doneToday = reqToday.filter((x) => x.ds.isDayDone).length;
    const todayDoneUnits = reqToday.reduce((s, x) => s + x.ds.dayDone, 0);
    const todayTargetUnits = reqToday.reduce((s, x) => s + x.ds.dayTarget, 0);

    renderWeekSummaryBar("plan-daily-week-bar", hero, state, wKey, wList);
    hero.innerHTML = `
      <div class="daily-hero-head">
        <div>
          <span class="badge badge-info" style="margin-right:6px;">${todayTpl ? todayTpl.label : todayShort + "요일"}</span>
          <strong>오늘 핵심 액션</strong>
        </div>
        <span class="tabular" style="font-size:13px;color:var(--text-secondary);"><strong>${doneToday}/${reqToday.length}</strong>${todayTargetUnits > 0 ? ` · ${todayDoneUnits}/${todayTargetUnits}단위` : ""}${optToday.length ? ` · 선택 +${optToday.length}` : ""}</span>
      </div>
      <div class="daily-hero-tasks">
        ${reqToday.length ? reqToday.map(buildDailyChipHtml).join("") : `<div class="page-subtitle">배정된 필수 과제가 없습니다.</div>`}
      </div>
      <details class="plan-opt-section is-compact" ${optToday.length ? "open" : ""}>
        <summary class="plan-opt-summary tabular">
          <span>선택 (미래 계획 당겨오기)</span>
          <span class="badge badge-neutral">+${optToday.length}</span>
          <button type="button" class="pt-mini-btn plan-pull-btn" data-open-pull-future="${wKey}">+ 미래 계획 끌어오기</button>
        </summary>
        ${optToday.length ? `<div class="daily-hero-tasks">${optToday.map(buildDailyChipHtml).join("")}</div>` : `<div class="page-subtitle" style="margin-top:4px;">미실행 시 달성률 변동 0% · 다음 주 자동 복귀</div>`}
      </details>
    `;

    // 일~토 7일 카드 + 8번째 칸: 주간 KPI 달성률 (전부 단위 기준 · 이중 집계 0%)
    const wKpi = computeWeekUnitKpi(wList);
    const totalWUnits = wKpi.totalU;
    const doneWUnits = wKpi.doneU;
    const doneWCnt = wKpi.doneCnt;
    const weekPct = wKpi.pct;
    const estHours = Math.floor((totalWUnits * 10) / 60);
    const estRemMins = (totalWUnits * 10) % 60;

    // 사업부별 달성 현황 (단위 기준 통일)
    const divSummary = ["rnd", "hc", "infra", "fin", "media"].map((dk) => {
      const sub = wList.filter((t) => getNodePillar(t).div === dk);
      if (!sub.length) return "";
      const subKpi = computeWeekUnitKpi(sub);
      const col = (DIVS[dk] || DIVS.rnd).color;
      return `
        <div class="daily-kpi-div-row tabular">
          <span><span class="pt-div-dot" style="background:${col};margin-right:5px;"></span>${(DIVS[dk] || DIVS.rnd).name}</span>
          <strong>${subKpi.hasUnits ? `${subKpi.doneU}/${subKpi.totalU}단위 (${subKpi.pct}%)` : `${subKpi.doneCnt}/${subKpi.totalCnt} (${subKpi.pct}%)`}</strong>
        </div>`;
    }).filter(Boolean).join("");

    const buildDailyTaskRow = ({ t, ds }, day) => {
      const pm = getNodePillar(t);
      const col = (DIVS[pm.div] || DIVS.rnd).color;
      const locked = isNodeLocked(t, wKey);
      const showFrz = isWeekFrozenKey(wKey) || t.frozen === true;
      const tier = getNodeTier(t);
      const nextD = getNextDayShort(day.short);
      const pKey = `${t.id}|${day.short}`;
      const showPartial = !locked && openPartialKey === pKey && ds.est > 0;
      const showMove = !locked && openMoveKey === pKey;
      const badgeTxt = ds.est <= 0 ? "" : ds.isCarryOverSource ? `+${ds.logged}` : ds.isPartialDone ? `${ds.logged}/${ds.est}` : `${ds.dayTarget}`;
      const labelSuffix = ds.isCarryOverSource
        ? `<span class="daily-part-tag">부분완료</span>`
        : (ds.est > 0 && ds.remaining > 0 && hasDailyLogs(t) && !ds.isCarryOverSource
            ? `<span class="daily-part-tag is-rem">잔여 ${ds.remaining}</span>`
            : "");
      const moveBarHtml = showMove ? `<div class="daily-move-bar" data-move-box="${t.id}" data-move-from="${day.short}">${DAY_ORDER.map((dOpt) => `<button type="button" class="pt-mini-btn ${dOpt === day.short ? "is-primary" : ""}" data-move-to="${dOpt}">${dOpt}</button>`).join("")}<button type="button" class="pt-mini-btn" data-move-cancel="1">×</button></div>` : "";
      const partialBarHtml = showPartial ? `<div class="daily-partial-bar" data-partial-box="${t.id}" data-partial-day="${day.short}"><div class="daily-partial-row"><input type="number" min="0" max="${ds.est}" class="daily-partial-input tabular" id="dp-inp-${t.id}-${day.short}" value="${ds.logged > 0 ? ds.logged : ""}" placeholder="수행 단위 (최대 ${ds.logged + ds.remaining})" /><button type="button" class="pt-mini-btn" data-dp-add="5">+5</button><button type="button" class="pt-mini-btn" data-dp-add="10">+10</button><button type="button" class="pt-mini-btn" data-dp-fill="${ds.logged + ds.remaining}">전량</button></div><div class="daily-partial-row" style="justify-content:flex-end;"><button type="button" class="pt-mini-btn" data-dp-cancel="1">닫기</button><button type="button" class="pt-mini-btn is-primary" data-dp-save="0">저장</button>${nextD ? `<button type="button" class="pt-mini-btn is-accent" data-dp-save="1">저장+잔여 ${nextD} 이월</button>` : ""}</div></div>` : "";
      return `
        <div class="daily-task-wrap">
          <label class="daily-task-row ${ds.isDayDone ? "is-done" : ""} ${ds.isPartialDone ? "is-partial-done" : ""} ${showFrz ? "is-frozen" : ""}" draggable="${locked ? "false" : "true"}" data-drag-task-id="${t.id}" data-from-day="${day.short}">
            <input type="checkbox" ${ds.isDayDone ? "checked" : ""} ${locked ? "disabled" : ""} data-daily-task-id="${t.id}" data-daily-day="${day.short}" />
            <span class="pt-div-dot" style="background:${col};flex-shrink:0;"></span>
            <span class="daily-task-text">${t.text} ${labelSuffix}${showFrz ? ` <span class="plan-freeze-badge is-xs">기록 보호</span>` : ""}${t.borrowedFromWeek ? ` <span class="plan-borrow-badge">${String(t.borrowedFromWeek).replace(/^(\d{4})-(\d{2})-W(\d+)$/, "$2/$3W")} 당겨옴</span>` : ""}</span>
            ${t.borrowedFromWeek && !ds.isDayDone ? `<button type="button" class="pt-mini-btn plan-return-btn" data-return-borrow="${t.id}" data-return-wk="${wKey}">원래 자리로</button>` : (!locked && !t.borrowedFromWeek ? `<button type="button" class="plan-tier-pill ${tier === "optional" ? "is-opt" : "is-req"}" data-daily-tier="${t.id}">${tier === "optional" ? "선택" : "필수"}</button>` : "")}
            ${badgeTxt ? `<span class="daily-task-unit tabular is-clickable" data-partial-trigger="${t.id}" data-partial-day="${day.short}" title="부분 수행 입력">${badgeTxt}</span>` : ""}
            ${!locked ? `<button type="button" class="daily-move-trigger" data-move-trigger="${t.id}" data-move-day="${day.short}" title="요일 이동">⇄</button>` : ""}
          </label>
          ${moveBarHtml}
          ${partialBarHtml}
        </div>`;
    };

    const dayCardsHtml = tpl.map((day) => {
      const isToday = day.short === todayShort;
      const tasks = byDay[day.short] || [];
      const rowStats = tasks.map((t) => ({ t, ds: getDayUnitStats(t, day.short) }));
      const reqRows = rowStats.filter((x) => getNodeTier(x.t) === "required");
      const optRows = rowStats.filter((x) => getNodeTier(x.t) === "optional");
      const doneCnt = reqRows.filter((x) => x.ds.isDayDone).length;
      const dayDoneUnits = reqRows.reduce((s, x) => s + x.ds.dayDone, 0);
      const dayTargetUnits = reqRows.reduce((s, x) => s + x.ds.dayTarget, 0);
      const headMetric = dayTargetUnits > 0
        ? (dayDoneUnits > 0 && dayDoneUnits < dayTargetUnits ? `${doneCnt}/${reqRows.length} · ${dayDoneUnits}/${dayTargetUnits}단위` : `${doneCnt}/${reqRows.length} · ${dayTargetUnits}단위`)
        : `${doneCnt}/${reqRows.length}`;

      return `
        <div class="daily-day-card ${isToday ? "is-today" : ""}" data-drop-day="${day.short}">
          <div class="daily-day-head">
            <div style="display:flex;align-items:center;gap:6px;">
              <strong>${day.label}</strong>
              ${isToday ? `<span class="badge badge-info" style="font-size:10px;padding:1px 6px;">TODAY</span>` : ""}
            </div>
            <span class="tabular" style="font-size:11.5px;font-weight:700;color:var(--text-secondary);">${headMetric}${optRows.length ? ` · +${optRows.length}` : ""}</span>
          </div>
          <div class="daily-day-tasks" style="margin-top:0;padding-top:0;border-top:none;">
            ${reqRows.length ? reqRows.map((x) => buildDailyTaskRow(x, day)).join("") : `<div class="daily-empty-drop">필수 과제 없음</div>`}
            ${optRows.length ? `<details class="plan-opt-section is-compact"><summary class="plan-opt-summary tabular">선택 (여유 시) +${optRows.length}</summary><div class="daily-day-tasks" style="margin-top:6px;padding-top:0;border-top:none;">${optRows.map((x) => buildDailyTaskRow(x, day)).join("")}</div></details>` : ""}
          </div>
        </div>`;
    }).join("");

    const kpiCardHtml = `
      <div class="daily-day-card daily-kpi-card">
        <div class="daily-day-head">
          <strong>주간 KPI 달성률</strong>
        </div>
        <div class="daily-kpi-big tabular">
          <div class="daily-kpi-pct">${weekPct}%</div>
          <div class="page-subtitle">${wKpi.summaryLine}</div>
          <div class="page-subtitle">예상 ${estHours}시간 ${estRemMins}분</div>
        </div>
        <div class="pt-kpi-bar" style="height:8px;"><div class="pt-kpi-fill" style="width:${weekPct}%;background:var(--primary);"></div></div>
        <div class="daily-kpi-div-list">
          ${divSummary || `<div class="page-subtitle">배정된 과제가 없습니다.</div>`}
        </div>
      </div>`;

    grid.innerHTML = dayCardsHtml + kpiCardHtml;

    // 부분 수행 인라인 바 토글 & 저장/이월 바인딩
    const bindPartial = (root) => {
      root.querySelectorAll("[data-partial-trigger]").forEach((badge) => {
        badge.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const key = `${badge.dataset.partialTrigger}|${badge.dataset.partialDay}`;
          openPartialKey = openPartialKey === key ? null : key;
          renderDailyGuide(state);
        });
      });
      root.querySelectorAll("[data-partial-box]").forEach((box) => {
        const tid = box.dataset.partialBox;
        const dayS = box.dataset.partialDay;
        const target = wList.find((x) => x.id === tid);
        const inp = $(`dp-inp-${tid}-${dayS}`);
        if (!target || !inp) return;
        if (isNodeLocked(target, wKey)) { notifyFreezeBlocked(); openPartialKey = null; renderDailyGuide(state); return; }
        const est = getNodeEstPages(target);
        const curLogged = Math.max(0, Number(target.dailyLogs?.[dayS]) || 0);
        const otherSum = Object.entries(target.dailyLogs || {}).reduce((s, [d, v]) => d === dayS ? s : s + Math.max(0, Number(v) || 0), 0);
        const maxForDay = Math.max(0, est - otherSum);

        box.querySelectorAll("[data-dp-add]").forEach((b) => {
          b.addEventListener("click", () => {
            const cur = parseInt(inp.value || "0", 10) || 0;
            inp.value = String(Math.min(maxForDay, cur + parseInt(b.dataset.dpAdd, 10)));
          });
        });
        const fillBtn = box.querySelector("[data-dp-fill]");
        if (fillBtn) fillBtn.addEventListener("click", () => { inp.value = String(maxForDay); });
        const cancelBtn = box.querySelector("[data-dp-cancel]");
        if (cancelBtn) cancelBtn.addEventListener("click", () => { openPartialKey = null; renderDailyGuide(state); });

        box.querySelectorAll("[data-dp-save]").forEach((sb) => {
          sb.addEventListener("click", () => {
            const carry = sb.dataset.dpSave === "1";
            const val = Math.max(0, Math.min(maxForDay, parseInt(inp.value || "0", 10) || 0));
            target.dailyLogs = target.dailyLogs || {};
            if (val > 0) target.dailyLogs[dayS] = val;
            else delete target.dailyLogs[dayS];
            syncTaskDoneFlag(target, { fromDailyLogs: true });

            if (carry) {
              const nextD = getNextDayShort(dayS);
              const remAfter = getTaskRemainingUnits(target);
              if (nextD && remAfter > 0) {
                const days = new Set(parseDayHint(target.dayHint));
                if (val > 0) days.add(dayS);
                else days.delete(dayS);
                days.add(nextD);
                target.dayHint = DAY_ORDER.filter((d) => days.has(d)).join(",");
              }
            }
            if (target.borrowedFromWeek) {
              syncBorrowedTaskCompletion(state, target, wKey);
            }
            if (hooks && typeof hooks.onTaskToggle === "function" && val !== curLogged) {
              hooks.onTaskToggle(target, !!target.done);
            }
            openPartialKey = null;
            hooks.onMutate({ weekKey: wKey, reason: "partial" });
            render(state);
          });
        });
      });
    };
    bindPartial(hero);
    bindPartial(grid);

    // 요일 간 & 같은 요일 내 위/아래 드래그앤드랍 이동·정렬 (기수행 기록 보존 + 삽입 위치 Y좌표 판정)
    let dragTaskId = null;
    let dragFromDay = null;
    let dropTargetTaskId = null;
    let dropPlaceBefore = true;

    const clearDropIndicators = () => {
      grid.querySelectorAll(".daily-task-row.is-drop-before, .daily-task-row.is-drop-after").forEach((r) => {
        r.classList.remove("is-drop-before", "is-drop-after");
      });
      grid.querySelectorAll(".daily-day-card.is-drop-target").forEach((c) => c.classList.remove("is-drop-target"));
    };

    const reorderInWeekList = (movedTask, refTaskId, insertBefore) => {
      if (!movedTask || !refTaskId || movedTask.id === refTaskId) return;
      const fromIdx = wList.findIndex((x) => x && x.id === movedTask.id);
      const refIdxInit = wList.findIndex((x) => x && x.id === refTaskId);
      if (fromIdx < 0 || refIdxInit < 0) return;
      const [item] = wList.splice(fromIdx, 1);
      const refIdxAfter = wList.findIndex((x) => x && x.id === refTaskId);
      if (refIdxAfter < 0) {
        wList.push(item);
        return;
      }
      const destIdx = insertBefore ? refIdxAfter : refIdxAfter + 1;
      wList.splice(destIdx, 0, item);
    };

    grid.querySelectorAll(".daily-task-row[draggable='true']").forEach((row) => {
      row.addEventListener("dragstart", (e) => {
        if (e.target.closest("input, [data-partial-trigger], [data-move-trigger]")) { e.preventDefault(); return; }
        dragTaskId = row.dataset.dragTaskId;
        dragFromDay = row.dataset.fromDay;
        row.classList.add("is-dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", `${dragTaskId}|${dragFromDay}`);
        }
      });
      row.addEventListener("dragover", (e) => {
        if (!dragTaskId) return;
        e.preventDefault();
        e.stopPropagation();
        const tid = row.dataset.dragTaskId;
        const card = row.closest(".daily-day-card[data-drop-day]");
        clearDropIndicators();
        if (card) card.classList.add("is-drop-target");
        if (tid === dragTaskId) {
          dropTargetTaskId = null;
          return;
        }
        const rect = row.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const before = e.clientY < midY;
        dropTargetTaskId = tid;
        dropPlaceBefore = before;
        row.classList.add(before ? "is-drop-before" : "is-drop-after");
      });
      row.addEventListener("drop", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const raw = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
        const parts = raw ? raw.split("|") : [];
        const tid = dragTaskId || parts[0];
        const fromD = dragFromDay || parts[1];
        const refTid = row.dataset.dragTaskId;
        const card = row.closest(".daily-day-card[data-drop-day]");
        const targetDay = card ? card.dataset.dropDay : null;
        const rect = row.getBoundingClientRect();
        const insertBefore = dropTargetTaskId === refTid ? dropPlaceBefore : (e.clientY < rect.top + rect.height / 2);
        clearDropIndicators();
        if (!tid || !targetDay) return;
        const target = wList.find((x) => x.id === tid);
        if (!target) return;

        if (targetDay === fromD) {
          if (refTid && refTid !== tid) {
            reorderInWeekList(target, refTid, insertBefore);
          } else {
            return;
          }
        } else {
          const loggedAtFrom = Math.max(0, Number(target.dailyLogs && target.dailyLogs[fromD]) || 0);
          const days = new Set(parseDayHint(target.dayHint));
          if (loggedAtFrom > 0) {
            days.add(fromD);
            days.add(targetDay);
          } else {
            days.delete(fromD);
            days.add(targetDay);
          }
          target.dayHint = DAY_ORDER.filter((d) => days.has(d)).join(",");
          if (refTid && refTid !== tid) {
            reorderInWeekList(target, refTid, insertBefore);
          }
        }
        dragTaskId = null;
        dragFromDay = null;
        dropTargetTaskId = null;
        hooks.onMutate({ weekKey: wKey, reason: "move" });
        render(state);
      });
      row.addEventListener("dragend", () => {
        row.classList.remove("is-dragging");
        clearDropIndicators();
        dragTaskId = null;
        dragFromDay = null;
        dropTargetTaskId = null;
      });
    });
    grid.querySelectorAll(".daily-day-card[data-drop-day]").forEach((card) => {
      card.addEventListener("dragover", (e) => {
        if (!dragTaskId) return;
        e.preventDefault();
        dropTargetTaskId = null;
        grid.querySelectorAll(".daily-task-row.is-drop-before, .daily-task-row.is-drop-after").forEach((r) => {
          r.classList.remove("is-drop-before", "is-drop-after");
        });
        card.classList.add("is-drop-target");
      });
      card.addEventListener("dragleave", () => {
        card.classList.remove("is-drop-target");
      });
      card.addEventListener("drop", (e) => {
        e.preventDefault();
        clearDropIndicators();
        const raw = e.dataTransfer ? e.dataTransfer.getData("text/plain") : "";
        const parts = raw ? raw.split("|") : [];
        const tid = dragTaskId || parts[0];
        const fromD = dragFromDay || parts[1];
        const targetDay = card.dataset.dropDay;
        if (!tid || !targetDay) return;
        const target = wList.find((x) => x.id === tid);
        if (!target) return;

        if (targetDay === fromD) {
          // 카드 빈 공간 드롭 시 해당 요일의 맨 뒤(wList 끝)로 이동
          const fromIdx = wList.findIndex((x) => x && x.id === tid);
          if (fromIdx >= 0 && fromIdx < wList.length - 1) {
            const [item] = wList.splice(fromIdx, 1);
            wList.push(item);
          } else {
            return;
          }
        } else {
          const loggedAtFrom = Math.max(0, Number(target.dailyLogs && target.dailyLogs[fromD]) || 0);
          const days = new Set(parseDayHint(target.dayHint));
          if (loggedAtFrom > 0) {
            days.add(fromD);
            days.add(targetDay);
          } else {
            days.delete(fromD);
            days.add(targetDay);
          }
          target.dayHint = DAY_ORDER.filter((d) => days.has(d)).join(",");
        }
        dragTaskId = null;
        dragFromDay = null;
        dropTargetTaskId = null;
        hooks.onMutate({ weekKey: wKey, reason: "move" });
        render(state);
      });
    });

    // 체크박스 동기화 (해당 요일 dailyLogs 단위 기록 <-> 주간/월간/분기 KPI 자동 반영)
    const bindChecks = (root) => {
      root.querySelectorAll("input[data-daily-task-id]").forEach((chk) => {
        chk.addEventListener("change", () => {
          const tid = chk.dataset.dailyTaskId;
          const dayS = chk.dataset.dailyDay || todayShort;
          const target = wList.find((x) => x.id === tid);
          if (!target) return;
          if (isNodeLocked(target, wKey)) { chk.checked = !chk.checked; notifyFreezeBlocked(); return; }
          const est = getNodeEstPages(target);
          if (est <= 0) {
            target.done = !!chk.checked;
          } else {
            target.dailyLogs = target.dailyLogs || {};
            if (chk.checked) {
              const otherSum = Object.entries(target.dailyLogs).reduce((s, [d, v]) => d === dayS ? s : s + Math.max(0, Number(v) || 0), 0);
              const fillVal = Math.max(0, est - otherSum);
              if (fillVal > 0) target.dailyLogs[dayS] = fillVal;
              syncTaskDoneFlag(target, { fromDailyLogs: true });
            } else {
              if (!hasDailyLogs(target) && target.done) {
                target.dailyLogs = {};
                target.doneUnits = 0;
                target.done = false;
              } else {
                delete target.dailyLogs[dayS];
                syncTaskDoneFlag(target, { fromDailyLogs: true });
              }
            }
          }
          if (target.borrowedFromWeek) {
            syncBorrowedTaskCompletion(state, target, wKey);
          }
          if (hooks && typeof hooks.onTaskToggle === "function") {
            hooks.onTaskToggle(target, !!target.done);
          }
          hooks.onMutate({ weekKey: wKey, reason: "toggle" });
          render(state);
        });
      });
    };
    // 모바일 원탭 요일 이동 바 바인딩
    grid.querySelectorAll("[data-move-trigger]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const key = `${btn.dataset.moveTrigger}|${btn.dataset.moveDay}`;
        openMoveKey = openMoveKey === key ? null : key;
        openPartialKey = null;
        renderDailyGuide(state);
      });
    });
    grid.querySelectorAll("[data-move-box]").forEach((box) => {
      const tid = box.dataset.moveBox;
      const fromD = box.dataset.moveFrom;
      const target = wList.find((x) => x.id === tid);
      if (!target) return;
      const cancelB = box.querySelector("[data-move-cancel]");
      if (cancelB) cancelB.addEventListener("click", () => { openMoveKey = null; renderDailyGuide(state); });
      box.querySelectorAll("[data-move-to]").forEach((b) => {
        b.addEventListener("click", () => {
          const toD = b.dataset.moveTo;
          if (!toD || toD === fromD) { openMoveKey = null; renderDailyGuide(state); return; }
          const loggedAtFrom = Math.max(0, Number(target.dailyLogs && target.dailyLogs[fromD]) || 0);
          const days = new Set(parseDayHint(target.dayHint));
          if (loggedAtFrom > 0) { days.add(fromD); days.add(toD); }
          else { days.delete(fromD); days.add(toD); }
          target.dayHint = DAY_ORDER.filter((d) => days.has(d)).join(",");
          openMoveKey = null;
          hooks.onMutate({ weekKey: wKey, reason: "move" });
          render(state);
        });
      });
    });

    const bindTierBtns = (root) => {
      root.querySelectorAll("[data-daily-tier]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleNodeTier(state, wKey, btn.dataset.dailyTier);
        });
      });
    };
    bindChecks(hero);
    bindChecks(grid);
    bindTierBtns(hero);
    bindTierBtns(grid);
    bindPullAndReturnBtns(hero, state);
    bindPullAndReturnBtns(grid, state);
  }

  function getOrderedAllWeekKeys(plan) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.getOrderedAllWeekKeys(plan) : [];
  }

  function getFuturePullCandidates(state, fromCurrentWKey) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.getFuturePullCandidates(state, fromCurrentWKey) : [];
  }

  function pullFutureTaskToOptional(state, toWeekKey, fromWeekKey, origTaskId, opts) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.pullFutureTaskToOptional(state, toWeekKey, fromWeekKey, origTaskId, overlayDeps(), opts) : null;
  }

  function syncBorrowedTaskCompletion(state, borrowedTask, curWeekKey) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.syncBorrowedTaskCompletion(state, borrowedTask, curWeekKey, overlayDeps()) : false;
  }

  function returnBorrowedTask(state, wKey, borrowedId, opts) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.returnBorrowedTask(state, wKey, borrowedId, overlayDeps(), opts) : false;
  }

  function reconcileExpiredBorrowedTasks(state, todayStr) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.reconcileExpiredBorrowedTasks(state, todayStr) : 0;
  }

  function closePullFutureModal() {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.closePullFutureModal() : undefined;
  }

  function openPullFutureModal(state, curWKey) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.openPullFutureModal(state, curWKey, overlayDeps()) : undefined;
  }

  function bindPullAndReturnBtns(root, state) {
    return window.HSPC.PlanOverlays ? window.HSPC.PlanOverlays.bindPullAndReturnBtns(root, state, overlayDeps()) : undefined;
  }

  function shiftHabitDate(dateStr, deltaDays) {
    if (window.HSPC.WeekUtils && typeof window.HSPC.WeekUtils.addDaysStr === "function") {
      return window.HSPC.WeekUtils.addDaysStr(dateStr, deltaDays);
    }
    const dt = new Date(`${dateStr}T09:00:00`);
    dt.setDate(dt.getDate() + deltaDays);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }

  function collectCurrentWeekRecords(state, refDateStr) {
    const baseStr = refDateStr || window.HSPC.getTodayLocalStr();
    const meta = window.HSPC.WeekUtils
      ? window.HSPC.WeekUtils.getWeekMetaForDate(baseStr)
      : { startDate: baseStr, endDate: baseStr, weekCode: "W", monthKey: baseStr.slice(0, 7) };
    const byDate = new Map();
    (state.dailyRecords || []).forEach((r) => {
      if (r && r.date && r.date >= meta.startDate && r.date <= meta.endDate) {
        byDate.set(r.date, r);
      }
    });
    Object.values(state.partialRecords || {}).forEach((p) => {
      if (p && p.date && p.date >= meta.startDate && p.date <= meta.endDate && !byDate.has(p.date)) {
        byDate.set(p.date, p);
      }
    });
    const d = state.activeDraft;
    if (d && d.date && d.date >= meta.startDate && d.date <= meta.endDate && !byDate.has(d.date)) {
      const a = d.actuals || {};
      const hasAny = Boolean(
        (a.healthcare && (Number(a.healthcare.kcal || 0) > 0 || Number(a.healthcare.proteinG || 0) > 0 || Number(a.healthcare.carbG || 0) > 0 || Number(a.healthcare.fatG || 0) > 0 || a.healthcare.workedOut)) ||
        (a.infra && ((Array.isArray(a.infra.sleepSlots) && a.infra.sleepSlots.some(Boolean)) || Number(a.infra.totalSleepMinutes || 0) > 0)) ||
        (a.finance && ((a.finance.income !== null && a.finance.income !== undefined) || (a.finance.expense !== null && a.finance.expense !== undefined)))
      );
      if (hasAny) byDate.set(d.date, d);
    }
    const recs = Array.from(byDate.values()).sort((x, y) => String(x.date).localeCompare(String(y.date)));
    return { meta, recs, byDate };
  }

  function evalAutoHabitDayStatus(state, autoKey, rec) {
    if (!rec) return "empty";
    const hc = rec?.actuals?.healthcare || {};
    const inf = rec?.actuals?.infra || {};
    const f = rec?.actuals?.finance || {};
    const hasDiet = Number(hc.kcal || 0) > 0 || Number(hc.proteinG || 0) > 0 || Number(hc.carbG || 0) > 0 || Number(hc.fatG || 0) > 0;
    const hasSleep = (Array.isArray(inf.sleepSlots) && inf.sleepSlots.some(Boolean)) || Number(inf.totalSleepMinutes || 0) > 0;
    const hasFin = (f.income !== null && f.income !== undefined) || (f.expense !== null && f.expense !== undefined);
    if (autoKey === "protein2x") {
      if (!hasDiet) return "empty";
      const w = Number(hc.weightKg || 68);
      return Number(hc.proteinG || 0) >= w * 1.8 ? "pass" : "miss";
    }
    if (autoKey === "carbTarget") {
      if (!hasDiet) return "empty";
      const tgt = Number(state.weeklyGuidance?.healthcare?.targetCarbG || 300);
      return Number(hc.carbG || 0) >= tgt * 0.8 ? "pass" : "miss";
    }
    if (autoKey === "fatRange") {
      if (!hasDiet || Number(hc.kcal || 0) <= 0) return "empty";
      const ratio = (Number(hc.fatG || 0) * 9) / Number(hc.kcal || 1);
      return ratio >= 0.18 && ratio <= 0.35 ? "pass" : "miss";
    }
    if (autoKey === "sleep79") {
      if (!hasSleep) return "empty";
      const m = Number(inf.totalSleepMinutes || 0);
      return m >= 420 && m <= 540 ? "pass" : "miss";
    }
    if (autoKey === "sleepReg") {
      if (!hasSleep || inf.regularityScore === null || inf.regularityScore === undefined) return "empty";
      return Number(inf.regularityScore || 0) >= 50 ? "pass" : "miss";
    }
    if (autoKey === "wakeFixed") {
      if (!hasSleep) return "empty";
      return Array.isArray(inf.sleepSlots) && inf.sleepSlots.some(Boolean) ? "pass" : "miss";
    }
    if (autoKey === "netZero") {
      if (!hasFin) return "empty";
      const net = Number(f.income || 0) - Math.max(0, Number(f.expense || 0) - Number(f.fixedExpense || 0));
      return net >= 0 ? "pass" : "miss";
    }
    return "empty";
  }

  function evalAutoHabitMetric(state, autoKey, weekPack) {
    const pack = weekPack || collectCurrentWeekRecords(state);
    const recs = pack.recs || [];
    const hasDiet = (r) => {
      const hc = r?.actuals?.healthcare || {};
      return Number(hc.kcal || 0) > 0 || Number(hc.proteinG || 0) > 0 || Number(hc.carbG || 0) > 0 || Number(hc.fatG || 0) > 0;
    };
    const hasSleep = (r) => {
      const inf = r?.actuals?.infra || {};
      return (Array.isArray(inf.sleepSlots) && inf.sleepSlots.some(Boolean)) || Number(inf.totalSleepMinutes || 0) > 0;
    };
    const hasFin = (r) => {
      const f = r?.actuals?.finance || {};
      return (f.income !== null && f.income !== undefined) || (f.expense !== null && f.expense !== undefined);
    };

    if (autoKey === "protein2x") {
      const valid = recs.filter(hasDiet);
      if (!valid.length) return { pct: 0, label: "이번 주 기록 없음 (0일)" };
      const hit = valid.filter((r) => {
        const w = Number(r.actuals?.healthcare?.weightKg || 68);
        const p = Number(r.actuals?.healthcare?.proteinG || 0);
        return p >= w * 1.8;
      }).length;
      return { pct: Math.round((hit / valid.length) * 100), label: `${hit}/${valid.length}일 충족` };
    }
    if (autoKey === "carbTarget") {
      const valid = recs.filter(hasDiet);
      if (!valid.length) return { pct: 0, label: "이번 주 기록 없음 (0일)" };
      const tgt = Number(state.weeklyGuidance?.healthcare?.targetCarbG || 300);
      const hit = valid.filter((r) => Number(r.actuals?.healthcare?.carbG || 0) >= tgt * 0.8).length;
      return { pct: Math.round((hit / valid.length) * 100), label: `${hit}/${valid.length}일 (목표 ${tgt}g)` };
    }
    if (autoKey === "fatRange") {
      const valid = recs.filter((r) => hasDiet(r) && Number(r.actuals?.healthcare?.kcal || 0) > 0);
      if (!valid.length) return { pct: 0, label: "이번 주 기록 없음 (0일)" };
      const hit = valid.filter((r) => {
        const kcal = Number(r.actuals?.healthcare?.kcal || 0);
        const fat = Number(r.actuals?.healthcare?.fatG || 0);
        const ratio = (fat * 9) / kcal;
        return ratio >= 0.18 && ratio <= 0.35;
      }).length;
      return { pct: Math.round((hit / valid.length) * 100), label: `${hit}/${valid.length}일 (20~30%대)` };
    }
    if (autoKey === "sleep79") {
      const valid = recs.filter(hasSleep);
      if (!valid.length) return { pct: 0, label: "이번 주 기록 없음 (0일)" };
      const hit = valid.filter((r) => {
        const m = Number(r.actuals?.infra?.totalSleepMinutes || 0);
        return m >= 420 && m <= 540;
      }).length;
      return { pct: Math.round((hit / valid.length) * 100), label: `${hit}/${valid.length}일 (7~9h)` };
    }
    if (autoKey === "sleepReg") {
      const valid = recs.filter((r) => {
        const inf = r?.actuals?.infra || {};
        return inf.regularityScore !== null && inf.regularityScore !== undefined && Number(inf.totalSleepMinutes || 0) > 0;
      });
      if (!valid.length) return { pct: 0, label: "이번 주 기록 없음 (목표 50+)" };
      const last = valid[valid.length - 1];
      const sc = Number(last?.actuals?.infra?.regularityScore || 0);
      return { pct: Math.min(100, Math.round((sc / 50) * 100)), label: `최근 ${sc.toFixed(1)}점 (목표 50+)` };
    }
    if (autoKey === "wakeFixed") {
      const valid = recs.filter(hasSleep);
      if (!valid.length) return { pct: 0, label: "이번 주 기록 없음 (0일)" };
      const hit = valid.filter((r) => Array.isArray(r.actuals?.infra?.sleepSlots) && r.actuals.infra.sleepSlots.some(Boolean)).length;
      return { pct: Math.round((hit / valid.length) * 100), label: `${hit}/${valid.length}일 타임블럭 기록` };
    }
    if (autoKey === "netZero") {
      const valid = recs.filter(hasFin);
      if (!valid.length) return { pct: 0, label: "이번 주 변동CF 0원 (기록 없음)" };
      const net = valid.reduce((s, r) => {
        const inc = Number(r.actuals?.finance?.income || 0);
        const exp = Number(r.actuals?.finance?.expense || 0);
        const fix = Number(r.actuals?.finance?.fixedExpense || 0);
        return s + (inc - Math.max(0, exp - fix));
      }, 0);
      return { pct: net >= 0 ? 100 : 35, label: `이번 주 변동CF ${net >= 0 ? "+" : ""}${net.toLocaleString()}원` };
    }
    return { pct: 0, label: "-" };
  }

  function renderHabits(state) {
    const autoGrid = $("plan-habits-auto-grid");
    const manGrid = $("plan-habits-manual-grid");
    if (!autoGrid || !manGrid) return;

    const defs = window.HSPC.HABIT_TRACKER_DEFS || [];
    const autoDefs = defs.filter((d) => d.mode === "auto");
    const manDefs = defs.filter((d) => d.mode === "manual");
    const plan = getPlan(state);
    plan.habitLogs = plan.habitLogs || {};
    const todayStr = window.HSPC.getTodayLocalStr();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(habitWeekDateStr || ""))) habitWeekDateStr = todayStr;
    const WU = window.HSPC.WeekUtils;
    const todayMeta = WU ? WU.getWeekMetaForDate(todayStr) : { startDate: todayStr, endDate: todayStr, weekCode: "W" };
    if (habitWeekDateStr > todayStr) habitWeekDateStr = todayStr;
    const weekPack = collectCurrentWeekRecords(state, habitWeekDateStr);
    const meta = weekPack.meta;
    const weekDates = WU && typeof WU.getDatesInWeek === "function" ? WU.getDatesInWeek(meta.startDate) : [meta.startDate];
    const isCurrentWeek = meta.startDate >= todayMeta.startDate;
    const wKey = getCurrentPlanWeekKey(meta.startDate);
    plan.habitLogs[wKey] = plan.habitLogs[wKey] || {};

    const autoMap = (window.HSPC.MandalaRules && typeof window.HSPC.MandalaRules.evaluateAll === "function")
      ? window.HSPC.MandalaRules.evaluateAll(state, plan)
      : {};
    const rc = (state && state.routineChecks) || {};
    const offMap = (state && state.offDays) || {};
    const weekRangeTxt = `${meta.weekCode} (${meta.startDate.slice(5)}~${meta.endDate.slice(5)})`;

    const navEl = $("plan-habit-week-nav");
    if (navEl) {
      navEl.innerHTML = `
        <button type="button" class="btn btn-sm" data-habit-week-nav="prev">‹ 이전 주</button>
        <span class="habit-week-current tabular">${weekRangeTxt}</span>
        <button type="button" class="btn btn-sm" data-habit-week-nav="next" ${isCurrentWeek ? "disabled" : ""}>다음 주 ›</button>
        <button type="button" class="btn btn-sm ${isCurrentWeek ? "is-active" : ""}" data-habit-week-nav="today" ${isCurrentWeek ? "disabled" : ""}>이번 주</button>`;
    }
    if ($("plan-habit-week-label")) $("plan-habit-week-label").textContent = weekRangeTxt;
    if ($("plan-habit-auto-badge")) $("plan-habit-auto-badge").textContent = `자동 집계 ${autoDefs.length}개`;

    const mandalaBadgeHtml = (mId) => {
      if (!mId) return "";
      const ruleRes = autoMap[mId];
      const pctTxt = ruleRes ? (ruleRes.isNa ? "N/A" : `${ruleRes.pct}%`) : "0%";
      return `<button type="button" class="mandala-link-badge tabular" data-mandala-jump="${mId}" title="만다라트 ${mId.toUpperCase()} 셀로 이동 (${pctTxt})">${mId.toUpperCase()} · ${pctTxt}</button>`;
    };

    manGrid.innerHTML = manDefs.map((h) => {
      const col = (DIVS[h.div] || DIVS.infra).color;
      const rKey = h.routineKey || h.id;
      const cells = weekDates.map((dStr, idx) => {
        const dow = DAY_ORDER[idx] || "";
        const dayNum = parseInt(dStr.slice(8, 10), 10) || "";
        const isToday = dStr === todayStr;
        const isFuture = dStr > todayStr;
        const hasExp = Boolean(rc[dStr] && Object.prototype.hasOwnProperty.call(rc[dStr], rKey));
        const isDone = hasExp
          ? Boolean(rc[dStr][rKey] && rc[dStr][rKey].done)
          : (rKey === "hb-off" ? Boolean(offMap[dStr] && offMap[dStr].enabled) : false);
        return { dStr, dow, dayNum, isToday, isFuture, isDone };
      });
      const doneCnt = cells.filter((c) => c.isDone).length;
      const targetCnt = h.freq === "weekly_once" ? 1 : (Number(h.maxCount) || 7);
      const isMet = doneCnt >= targetCnt;
      return `
        <div class="habit-card" style="border-left:4px solid ${col};" data-habit-card="${h.id}">
          <div class="habit-card-head">
            <div class="habit-title-wrap">
              <span class="habit-title">${h.title}</span>
              ${mandalaBadgeHtml(h.mandalaId)}
            </div>
            <span class="badge ${isMet ? "badge-up" : "badge-neutral"} tabular">${doneCnt}/${targetCnt}${h.freq === "weekly_once" ? "주" : "일"}</span>
          </div>
          <div class="page-subtitle habit-desc">${h.desc}</div>
          <div class="habit-days-row" role="group" aria-label="${h.title} 일~토 체크">
            ${cells.map((c) => `
              <button type="button" class="habit-day-btn habit-day-cell ${c.isDone ? "is-done" : ""} ${c.isToday ? "is-today" : ""} ${c.isFuture ? "is-future" : ""}" data-habit-id="${h.id}" data-routine-key="${rKey}" data-habit-date="${c.dStr}" ${c.isFuture ? "disabled" : ""} aria-pressed="${c.isDone}" title="${c.dStr} (${c.dow}) ${c.isFuture ? "미래일" : (c.isDone ? "완료 — 탭하여 해제" : "미완료 — 탭하여 체크")}">
                <span class="hd-dow">${c.dow}</span>
                <small class="hd-val tabular">${c.isDone ? "✓" : c.dayNum}</small>
              </button>`).join("")}
          </div>
        </div>`;
    }).join("");

    autoGrid.innerHTML = autoDefs.map((h) => {
      const col = (DIVS[h.div] || DIVS.infra).color;
      const ev = evalAutoHabitMetric(state, h.autoKey, weekPack);
      const stripHtml = weekDates.map((dStr, idx) => {
        const dow = DAY_ORDER[idx] || "";
        const st = dStr > todayStr ? "future" : evalAutoHabitDayStatus(state, h.autoKey, dStr, weekPack.byDate.get(dStr));
        const mark = st === "pass" ? "✓" : (st === "miss" ? "·" : "-");
        return `<span class="habit-auto-dot is-${st}" data-auto-only="1" title="${dStr} (${dow}) 자동 집계 전용: ${st === "pass" ? "달성" : (st === "miss" ? "미달" : "기록 없음")}"><span>${dow}</span><small>${mark}</small></span>`;
      }).join("");
      return `
        <div class="habit-card is-auto-card" style="border-left:4px solid ${col};">
          <div class="habit-card-head">
            <div class="habit-title-wrap">
              <span class="habit-title">${h.title}</span>
              ${mandalaBadgeHtml(h.mandalaId)}
            </div>
            <div class="habit-badge-group">
              <span class="badge badge-auto-tag" title="데이터 입력 실적으로 자동 집계됩니다 (직접 토글 불가)">자동 집계</span>
              <span class="badge ${ev.pct >= 70 ? "badge-up" : "badge-neutral"} tabular">${ev.pct}%</span>
            </div>
          </div>
          <div class="page-subtitle habit-desc">${h.desc}</div>
          <div class="pt-kpi-row tabular" style="margin-bottom:4px;">
            <span>${meta.weekCode}</span><strong>${ev.label}</strong>
          </div>
          <div class="pt-kpi-bar"><div class="pt-kpi-fill" style="width:${ev.pct}%;background:${col};"></div></div>
          <div class="habit-days-row is-auto" aria-label="${h.title} 자동 집계 현황">${stripHtml}</div>
        </div>`;
    }).join("");
  }

  function focusMandalaCell(cellId, state) {
    const m = String(cellId || "").trim().match(/^p(\d+)-(\d+)$/i);
    if (!m) return false;
    const pillarId = parseInt(m[1], 10);
    const itemIdx = parseInt(m[2], 10);
    const st = state || (hooks && hooks.getState ? hooks.getState() : null);
    if (!st) return false;

    activeSubPane = "plan-pane-manda";
    document.querySelectorAll("#plan-sub-tabs .div-tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.planPane === "plan-pane-manda");
    });
    ["plan-pane-manda", "plan-pane-gantt", "plan-pane-cascade", "plan-pane-daily", "plan-pane-habits"].forEach((id) => {
      if ($(id)) $(id).classList.toggle("active", id === "plan-pane-manda");
    });
    typeFilter = "all";
    document.querySelectorAll("#plan-type-filter .tf-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mtype === "all");
    });
    selectedCell = { pillarId, itemIdx };
    renderMandalart(st);
    openCellEditor(st);

    const targetEl = document.querySelector(`.manda-cell[data-pid="${pillarId}"][data-idx="${itemIdx}"]`);
    if (targetEl) {
      targetEl.classList.remove("is-jump-highlight");
      void targetEl.offsetWidth;
      targetEl.classList.add("is-jump-highlight");
      setTimeout(() => targetEl.classList.remove("is-jump-highlight"), 2000);
      try { targetEl.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (_) {}
    }
    return true;
  }

  function renderHabitsAndMandalart(state) {
    if (!state) return;
    renderStrategyHud(state);
    renderPlanStats(state);
    renderMandalart(state);
    renderHabits(state);
  }

  function renderCarryOverTray(state) {
    const ids = ["plan-carry-tray-cascade", "plan-carry-tray-daily"];
    const tray = Array.isArray(state.carryOverTray) ? state.carryOverTray : [];
    const delMap = (state.deletedIds && state.deletedIds.carryOverTray) || {};
    const activeItems = tray.filter((it) => it && it.id && !delMap[it.id]);

    ids.forEach((cid) => {
      const box = $(cid);
      if (!box) return;
      if (!activeItems.length) {
        box.innerHTML = "";
        return;
      }
      const curWKey = `${activeM}-${activeW}`;
      box.innerHTML = `
        <details class="carry-tray-box" open>
          <summary class="carry-tray-sum">미완료 정리함 <span class="badge badge-warn tabular">${activeItems.length}건</span></summary>
          <div class="carry-tray-list">
            ${activeItems.map((it) => `
              <div class="carry-tray-item">
                <div class="carry-tray-info">
                  <span class="pt-div-dot" style="background:${(DIVS[it.div] || DIVS.rnd).color};"></span>
                  <strong>${window.HSPC.escapeHtml ? window.HSPC.escapeHtml(it.text) : it.text}</strong>
                  <span class="page-subtitle tabular">${it.fromWKey || ""} · ${it.estPages ? `${it.estPages}단위` : "일반"}</span>
                </div>
                <div class="btn-row">
                  <button type="button" class="pt-mini-btn is-primary" data-tray-act="adopt" data-tray-id="${it.id}" title="${curWKey}에 편입">이번 주 편입</button>
                  <button type="button" class="pt-mini-btn" data-tray-act="srs" data-tray-id="${it.id}">SRS 이관</button>
                  <button type="button" class="pt-mini-btn" data-tray-act="archive" data-tray-id="${it.id}">보관(종결)</button>
                </div>
              </div>`).join("")}
          </div>
        </details>`;

      box.querySelectorAll("[data-tray-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tid = btn.dataset.trayId;
          const act = btn.dataset.trayAct;
          const idx = (state.carryOverTray || []).findIndex((x) => x && x.id === tid);
          if (idx < 0) return;
          const it = state.carryOverTray[idx];
          if (act === "adopt") {
            if (isWeekLocked(curWKey)) { notifyFreezeBlocked(); return; }
            const plan = getPlan(state);
            plan.cascade = plan.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
            plan.cascade.weeks[curWKey] = plan.cascade.weeks[curWKey] || [];
            if (curWKey === "2027-02-W4" && it.pillarId === 1 && /1[7-9]|2[0-6]/.test(String(it.text || ""))) {
              alert("2027-08W Hard Guard: 시험 주간에는 신규 PSAT 회차를 편입할 수 없습니다.");
              return;
            }
            plan.cascade.weeks[curWKey].push({
              id: `adopt-${it.id}-${Date.now()}`,
              pillarId: it.pillarId || 1,
              div: it.div || "rnd",
              text: String(it.text || "").replace(/\s*\(이월\)\s*$/, ""),
              done: false,
              parentId: null,
              estPages: it.div === "rnd" ? (Number(it.estPages) || 0) : undefined,
              targetVolumeKg: it.targetVolumeKg,
              dayHint: it.dayHint || "월"
            });
          } else if (act === "srs") {
            state.study = state.study || {};
            state.study.srs = state.study.srs || {};
            state.study.srs[`tray-${tid}`] = {
              id: `tray-${tid}`,
              label: it.text,
              dueMs: Date.now() + 86400000,
              intervalDays: 1,
              fromTray: true
            };
          }
          state.carryOverTray.splice(idx, 1);
          if (hooks && typeof hooks.onTrayDelete === "function") {
            hooks.onTrayDelete(tid);
          } else {
            state.deletedIds = state.deletedIds || {};
            state.deletedIds.carryOverTray = state.deletedIds.carryOverTray || {};
            state.deletedIds.carryOverTray[tid] = Date.now();
          }
          hooks.onMutate();
          render(state);
        });
      });
    });
  }

  function renderGantt(state) {
    const c = $("plan-gantt-container");
    if (!c || !window.HSPC.GanttChart) return;
    const plan = getPlan(state);
    window.HSPC.GanttChart.render(c, state, plan, {
      onSelectWeek: (mKey, wCode) => {
        activeM = mKey;
        activeW = wCode;
        activeQ = mKey === "2026-12" ? "Q1" : `Q${Math.ceil((parseInt(mKey.slice(5, 7), 10) || 1) / 3)}`;
        userManuallySelectedPeriod = true;
        document.querySelectorAll("#plan-q-pills .tf-btn").forEach((b) => b.classList.toggle("active", b.dataset.pq === activeQ));
        document.querySelectorAll("#plan-sub-tabs .div-tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.planPane === "plan-pane-daily"));
        ["plan-pane-manda", "plan-pane-gantt", "plan-pane-cascade", "plan-pane-daily", "plan-pane-habits"].forEach((id) => {
          if ($(id)) $(id).classList.toggle("active", id === "plan-pane-daily");
        });
        activeSubPane = "plan-pane-daily";
        render(state);
      }
    });
  }

  function render(state) {
    if (!state) return;
    reconcileExpiredBorrowedTasks(state, window.HSPC.getTodayLocalStr());
    if ($("plan-year-select")) $("plan-year-select").value = activeYear;
    renderStrategyHud(state);
    renderPlanStats(state);
    renderCarryOverTray(state);
    renderMandalart(state);
    if (activeSubPane === "plan-pane-gantt") renderGantt(state);
    renderCascade(state);
    renderDailyGuide(state);
    renderHabits(state);
  }

  function getAllAnnualEvents(state) {
    const out = [];
    Object.values(state.plans || {}).forEach((p) => {
      if (p && Array.isArray(p.annualEvents)) out.push(...p.annualEvents);
    });
    return out;
  }

  function init(callbacks) {
    hooks = callbacks;
    syncPeriodToTodayIfAuto(hooks.getState ? hooks.getState() : null);

    const habitPane = $("plan-pane-habits");
    if (habitPane && !habitPane._habitDelegated) {
      habitPane._habitDelegated = true;
      habitPane.addEventListener("click", (e) => {
        const target = e.target;
        if (!target || !target.closest) return;

        const mBtn = target.closest("[data-mandala-jump]");
        if (mBtn) {
          e.preventDefault();
          e.stopPropagation();
          const mId = mBtn.dataset.mandalaJump;
          if (window.HSPC.jumpToMandalaCell) window.HSPC.jumpToMandalaCell(mId);
          else focusMandalaCell(mId, hooks.getState());
          return;
        }

        const navBtn = target.closest("[data-habit-week-nav]");
        if (navBtn) {
          const act = navBtn.dataset.habitWeekNav;
          const todayStr = window.HSPC.getTodayLocalStr();
          if (act === "prev") habitWeekDateStr = shiftHabitDate(habitWeekDateStr, -7);
          else if (act === "next") {
            const nxt = shiftHabitDate(habitWeekDateStr, 7);
            habitWeekDateStr = nxt > todayStr ? todayStr : nxt;
          } else if (act === "today") {
            habitWeekDateStr = todayStr;
          }
          renderHabits(hooks.getState());
          return;
        }

        const dayBtn = target.closest(".habit-day-cell[data-habit-id][data-habit-date]");
        if (dayBtn && !dayBtn.disabled) {
          e.preventDefault();
          const hid = dayBtn.dataset.habitId;
          const dStr = dayBtn.dataset.habitDate;
          if (typeof window.HSPC.toggleHabitCheck === "function") {
            window.HSPC.toggleHabitCheck(hid, dStr);
          }
        }
      });
    }

    $("plan-year-select").addEventListener("change", (e) => {
      activeYear = e.target.value;
      userManuallySelectedPeriod = true;
      selectedCell = null;
      $("plan-cell-editor").style.display = "none";
      render(hooks.getState());
    });

    document.querySelectorAll("#plan-sub-tabs .div-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#plan-sub-tabs .div-tab-btn").forEach((b) => b.classList.remove("active"));
        ["plan-pane-manda", "plan-pane-gantt", "plan-pane-cascade", "plan-pane-daily", "plan-pane-habits"].forEach((id) => {
          if ($(id)) $(id).classList.remove("active");
        });
        btn.classList.add("active");
        activeSubPane = btn.dataset.planPane;
        if ($(activeSubPane)) $(activeSubPane).classList.add("active");
        if (activeSubPane === "plan-pane-cascade" || activeSubPane === "plan-pane-daily") {
          syncPeriodToTodayIfAuto(hooks.getState());
        }
        render(hooks.getState());
      });
    });

    document.querySelectorAll("#plan-type-filter .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#plan-type-filter .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        typeFilter = btn.dataset.mtype;
        renderMandalart(hooks.getState());
      });
    });

    $("pe-progress").addEventListener("input", (e) => {
      $("pe-prog-val").textContent = e.target.value;
    });
    $("btn-close-plan-editor").addEventListener("click", () => {
      selectedCell = null;
      $("plan-cell-editor").style.display = "none";
      renderMandalart(hooks.getState());
    });
    $("btn-pe-save").addEventListener("click", () => {
      if (!selectedCell) return;
      const state = hooks.getState();
    const plan = getPlan(state);
      const pillar = plan.pillars.find((p) => p.id === selectedCell.pillarId);
      if (!pillar) return;
      const item = pillar.items[selectedCell.itemIdx];
      item.text = $("pe-text").value.trim();
      item.type = $("pe-type").value;
      item.progress = parseInt($("pe-progress").value, 10) || 0;
      item.memo = $("pe-memo").value.trim();
      item.manualOverride = Boolean($("pe-manual-override") && $("pe-manual-override").checked);
      hooks.onMutate();
      renderPlanStats(state);
      renderMandalart(state);
      alert("만다라트 항목이 저장되었습니다.");
    });

    $("btn-pe-send-cascade").addEventListener("click", () => {
      if (!selectedCell) return;
      const state = hooks.getState();
    const plan = getPlan(state);
      const pillar = plan.pillars.find((p) => p.id === selectedCell.pillarId);
      const item = pillar?.items[selectedCell.itemIdx];
      if (!item || !item.text) return;

      const lvl = $("pe-send-level").value;
      const task = { id: "pt-" + Date.now(), pillarId: pillar.id, div: pillar.div, text: item.text, done: false, parentId: null, source: pillar.title };
      plan.cascade = plan.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };

      if (lvl.startsWith("Q")) {
        plan.cascade.quarters[lvl] = plan.cascade.quarters[lvl] || [];
        plan.cascade.quarters[lvl].push(task);
        activeQ = lvl;
      } else if (lvl === "M") {
        plan.cascade.months[activeM] = plan.cascade.months[activeM] || [];
        plan.cascade.months[activeM].push(task);
      } else {
        const wKey = `${activeM}-${activeW}`;
      if (lvl === "W" && isWeekLocked(wKey)) {
        notifyFreezeBlocked();
        return;
      }
        plan.cascade.weeks[wKey] = plan.cascade.weeks[wKey] || [];
        plan.cascade.weeks[wKey].push(task);
      }
      hooks.onMutate();
      renderCascade(state);
      alert(`${lvl} 하위 계획에 추가되었습니다.`);
    });

    document.querySelectorAll("#plan-q-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#plan-q-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeQ = btn.dataset.pq;
        userManuallySelectedPeriod = true;
        linkSource = null;
        render(hooks.getState());
      });
    });
    $("plan-m-select").addEventListener("change", (e) => {
      activeM = e.target.value;
      userManuallySelectedPeriod = true;
      linkSource = null;
      render(hooks.getState());
    });
    $("plan-w-select").addEventListener("change", (e) => {
      activeW = e.target.value;
      userManuallySelectedPeriod = true;
      linkSource = null;
      render(hooks.getState());
    });

    if ($("plan-daily-m-select")) {
      $("plan-daily-m-select").addEventListener("change", (e) => {
        activeM = e.target.value;
        userManuallySelectedPeriod = true;
        // 선택한 월에 맞춰 activeQ도 자동 동기화
        if (activeM === "2026-12") activeQ = "Q1";
        else {
          const mm = parseInt(activeM.slice(5, 7), 10) || 1;
          activeQ = mm <= 3 ? "Q1" : mm <= 6 ? "Q2" : mm <= 9 ? "Q3" : "Q4";
        }
        document.querySelectorAll("#plan-q-pills .tf-btn").forEach((b) => {
          b.classList.toggle("active", b.dataset.pq === activeQ);
        });
        render(hooks.getState());
      });
    }
    if ($("plan-daily-w-select")) {
      $("plan-daily-w-select").addEventListener("change", (e) => {
        activeW = e.target.value;
        userManuallySelectedPeriod = true;
        render(hooks.getState());
      });
    }
    function getOrderedWeekKeys(plan) {
      const wkObj = (plan && plan.cascade && plan.cascade.weeks) || {};
      return Object.keys(wkObj).sort((a, b) => {
        const parseKey = (k) => {
          const m = String(k).match(/^(\d{4})-(\d{2})-W(\d+)$/);
          if (!m) return 0;
          return Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
        };
        return parseKey(a) - parseKey(b);
      });
    }

    function getNextPlanWeekKey(plan, curKey) {
      const keys = getOrderedWeekKeys(plan);
      const idx = keys.indexOf(curKey);
      if (idx >= 0 && idx < keys.length - 1) return keys[idx + 1];
      return null;
    }

    function hasCarriedCopy(nextList, taskId) {
      return (nextList || []).some((it) => it && (it.sourceTaskId === taskId || String(it.id || "").startsWith(`carry-${taskId}-`)));
    }

    function carryOverUnfinishedTasks() {
      const state = hooks.getState();
      const plan = getPlan(state);
      plan.cascade = plan.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
      const fromWKey = `${activeM}-${activeW}`;
      if (isWeekLocked(fromWKey)) {
        notifyFreezeBlocked();
        return false;
      }
      const fromList = plan.cascade.weeks[fromWKey] || [];
      const candidates = fromList.filter((t) => {
        if (!t || isNodeLocked(t, fromWKey)) return false;
        const est = getNodeEstPages(t);
        const rem = getTaskRemainingUnits(t);
        return (!t.done || (est > 0 && rem > 0));
      });
      if (!candidates.length) return alert(`${fromWKey}에 정리함으로 이동할 미완료 과제가 없습니다.`);

      const preview = candidates.map((t) => {
        const doneU = getTaskDoneUnits(t);
        const rem = getTaskRemainingUnits(t);
        const actionTag = doneU === 0 ? "정리함 이동" : `잔여 ${rem}단위 이관`;
        return `• ${t.text} (${actionTag})`;
      }).join("\n");
      if (!confirm(`[${fromWKey}] 미완료 ${candidates.length}건을 미완료 정리함으로 이동할까요?\n\n${preview}`)) {
        return;
      }

      state.carryOverTray = Array.isArray(state.carryOverTray) ? state.carryOverTray : [];
      const movedIds = new Set();
      candidates.forEach((t, idx) => {
        const est = getNodeEstPages(t);
        const doneU = getTaskDoneUnits(t);
        const rem = est > 0 ? Math.max(0, est - doneU) : 0;
        const baseTitle = String(t.text || "").replace(/\s*\(\uC774\uC6D4\)\s*$/g, "");
        state.carryOverTray.push({
          id: `tray-${t.id}-${Date.now()}-${idx}`,
          sourceTaskId: t.id,
          fromWKey,
          pillarId: t.pillarId,
          div: t.div,
          text: baseTitle,
          estPages: t.div === "rnd" ? (doneU === 0 ? est : rem) : 0,
          targetVolumeKg: t.targetVolumeKg,
          dayHint: t.dayHint || "월",
          createdAt: Date.now()
        });
        if (doneU === 0) {
          movedIds.add(t.id);
        } else if (est > 0 && rem > 0) {
          t.estPages = doneU;
          t.doneUnits = doneU;
          t.done = true;
          t.carriedOutUnits = rem;
        }
      });

      if (movedIds.size > 0) {
        plan.cascade.weeks[fromWKey] = fromList.filter((t) => !t || !movedIds.has(t.id));
      }

      hooks.onMutate();
      render(state);
      alert(`${candidates.length}건이 미완료 정리함으로 이동되었습니다.`);
    }

    if ($("btn-daily-offday-toggle")) {
      $("btn-daily-offday-toggle").addEventListener("click", () => {
        const state = hooks.getState();
        const todayStr = window.HSPC.getTodayLocalStr();
        const curWKey = getCurrentPlanWeekKey(todayStr);
        state.offDays = state.offDays || {};
        const curOn = Boolean(state.offDays[todayStr] && state.offDays[todayStr].enabled);
        if (!curOn) {
          const wkMeta = window.HSPC.WeekUtils ? window.HSPC.WeekUtils.getWeekMetaForDate(todayStr) : null;
          const usedThisWeek = Object.entries(state.offDays).filter(([d, v]) => {
            if (!v || !v.enabled || d === todayStr) return false;
            return wkMeta ? (d >= wkMeta.startDate && d <= wkMeta.endDate) : false;
          }).length;
          if (usedThisWeek >= 1 && !confirm(`이번 주에 이미 Off-day ${usedThisWeek}일이 지정되어 있습니다. 추가로 지정할까요?`)) {
            return;
          }
        }
        const nextOn = !curOn;
        state.offDays[todayStr] = { enabled: nextOn, updatedAt: Date.now() };
        state.routineChecks = state.routineChecks || {};
        state.routineChecks[todayStr] = state.routineChecks[todayStr] || {};
        state.routineChecks[todayStr]["hb-off"] = { done: nextOn, updatedAt: Date.now() };
        const plan = getPlan(state);
        plan.habitLogs = plan.habitLogs || {};
        plan.habitLogs[curWKey] = plan.habitLogs[curWKey] || {};
        plan.habitLogs[curWKey]["hb-off"] = nextOn;
        if (hooks && typeof hooks.onOffDayToggle === "function") hooks.onOffDayToggle(todayStr, nextOn);
        hooks.onMutate();
        render(state);
        alert(nextOn ? `${todayStr} 공부 Off-day 활성화 (당일 R&D 중립·드리프트 정지·hb-off 연동)` : `${todayStr} 공부 Off-day 해제`);
      });
    }

    if ($("btn-plan-carry-next")) $("btn-plan-carry-next").addEventListener("click", carryOverUnfinishedTasks);
    if ($("btn-daily-carry-next")) $("btn-daily-carry-next").addEventListener("click", carryOverUnfinishedTasks);
    if ($("btn-plan-fill-master")) {
      $("btn-plan-fill-master").addEventListener("click", () => {
        if (activeYear !== "2027" || !window.HSPC.create2027MasterCascade) {
          return alert("2027년 마스터 플랜 보충만 지원됩니다.");
        }
        const state = hooks.getState();
        const added = fillMasterCascade(state);
        if (added > 0) hooks.onMutate();
        render(state);
        alert(added > 0
          ? `비어있던 미래 2027 계획 ${added}건이 채워졌습니다. (동결·기존 수정 내역 보존)`
          : "보충할 빈 미래 주차가 없습니다.");
      });
    }

    $("chk-plan-active-week-only").addEventListener("change", (e) => {
      activeWeekOnly = e.target.checked;
      renderCascade(hooks.getState());
    });

    document.querySelectorAll("#plan-pillar-filter .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#plan-pillar-filter .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activePillarFilter = btn.dataset.pf || "all";
        renderCascade(hooks.getState());
      });
    });

    $("btn-cancel-link").addEventListener("click", () => {
      linkSource = null;
      renderCascade(hooks.getState());
    });

    $("btn-plan-node-add").addEventListener("click", () => {
      const text = $("plan-node-text").value.trim();
      if (!text) return;
      const lvl = $("plan-node-level").value;
      const pid = parseInt($("plan-node-pillar").value, 10) || 1;
      const pm = PILLAR_META[pid] || PILLAR_META[1];
      const wKey = `${activeM}-${activeW}`;
      if (lvl === "W" && isWeekLocked(wKey)) {
        notifyFreezeBlocked();
        return;
      }
      if (lvl === "W" && wKey === "2027-02-W4" && pm.id === 1 && /1[7-9]|2[0-6]\s*(년|회|PSAT|언어|자료|상황|기출)/.test(text)) {
        return alert("2027-08W(2/21~27) Hard Guard: 시험 주간에는 신규 PSAT 회차 배정이 금지됩니다.");
      }
      const kpiTarget = parseFloat($("plan-node-kpi-target").value);
      const kpiUnit = $("plan-node-kpi-unit").value.trim();

      const node = {
        id: `p${lvl.toLowerCase()}-` + Date.now(),
        pillarId: pm.id,
        div: pm.div,
        text,
        done: false,
        parentId: null,
        kpiCur: 0,
        kpiTarget: Number.isFinite(kpiTarget) && kpiTarget > 0 ? kpiTarget : null,
        kpiUnit
      };

      const state = hooks.getState();
    const plan = getPlan(state);
      plan.cascade = plan.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
      if (lvl === "Q") {
        plan.cascade.quarters[activeQ] = plan.cascade.quarters[activeQ] || [];
        plan.cascade.quarters[activeQ].push(node);
      } else if (lvl === "M") {
        plan.cascade.months[activeM] = plan.cascade.months[activeM] || [];
        plan.cascade.months[activeM].push(node);
      } else {
        const wKey = `${activeM}-${activeW}`;
      if (lvl === "W" && isWeekLocked(wKey)) {
        notifyFreezeBlocked();
        return;
      }
        plan.cascade.weeks[wKey] = plan.cascade.weeks[wKey] || [];
        plan.cascade.weeks[wKey].push(node);
      }

      $("plan-node-text").value = "";
      $("plan-node-kpi-target").value = "";
      $("plan-node-kpi-unit").value = "";
      hooks.onMutate(lvl === "W" ? { weekKey: `${activeM}-${activeW}`, reason: "add" } : undefined);
      render(state);
    });

    window.addEventListener("resize", () => {
      if (activeSubPane === "plan-pane-cascade" && hooks) {
        const plan = getPlan(hooks.getState());
        drawTreeConnectors(
          plan.cascade?.quarters?.[activeQ] || [],
          plan.cascade?.months?.[activeM] || [],
          plan.cascade?.weeks?.[`${activeM}-${activeW}`] || []
        );
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeMandalaPopover();
        closePullFutureModal();
      }
    });

    // 실적발표·가이던스 연동
    $("btn-q-to-report").addEventListener("click", () => {
      const plan = getPlan(hooks.getState());
      const qList = plan.cascade.quarters[activeQ] || [];
      if (!qList.length) return alert("전송할 분기 계획이 없습니다.");
      const summary = qList.map((t) => `[${(DIVS[t.div] || DIVS.rnd).name}] ${t.text}`).join("\n");
      hooks.sendToReports("분기", summary);
    });
    $("btn-m-to-report").addEventListener("click", () => {
      const plan = getPlan(hooks.getState());
      const mList = plan.cascade.months[activeM] || [];
      if (!mList.length) return alert("전송할 월간 계획이 없습니다.");
      const summary = mList.map((t) => `[${(DIVS[t.div] || DIVS.rnd).name}] ${t.text}`).join("\n");
      hooks.sendToReports("월간", summary);
    });
    $("btn-w-to-report").addEventListener("click", () => {
      const plan = getPlan(hooks.getState());
      const wList = plan.cascade.weeks[`${activeM}-${activeW}`] || [];
      if (!wList.length) return alert("연동할 주간 계획이 없습니다.");
      hooks.sendWeeklyToReports(wList);
    });
  }

  function getCurrentPlanWeekKey(dateStr) {
    const dt = dateStr || window.HSPC.getTodayLocalStr();
    const d = new Date(dt + "T09:00:00");
    const sun = new Date(d);
    sun.setDate(d.getDate() - d.getDay());
    const wed = new Date(sun);
    wed.setDate(sun.getDate() + 3);
    const majY = wed.getFullYear();
    const majM = wed.getMonth() + 1;
    if (majY === 2026 && majM === 12) {
      if (dt <= "2026-12-19") return "2026-12-W51";
      if (dt <= "2026-12-26") return "2026-12-W52";
      return "2026-12-W53"; // 2026-12-27 ~ 2027-01-02 (과반수 12월 = 53W)
    }
    const mm = String(majM).padStart(2, "0");
    const wNum = Math.min(5, Math.floor((wed.getDate() - 1) / 7) + 1);
    return `${majY}-${mm}-W${wNum}`;
  }

  const stripSplitTag = (s) => String(s || "").replace(/\s*\(\d+\s*\/\s*\d+\)\s*$/, "").trim();
  const normUnitTitle = (s) => stripSplitTag(s).replace(/^(기상역학|물리기상학|일기분석및예보법|일기분석|헌법)\s+/, "").toLowerCase().replace(/\s+/g, " ").trim();
  const parseSplitOrder = (s) => { const m = String(s || "").match(/\((\d+)\s*\/\s*(\d+)\)\s*$/); return m ? parseInt(m[1], 10) : 0; };

  function applyProgressToCurrentWeek(state, opts) {
    const plan = state?.plans?.["2027"];
    if (!plan || !plan.cascade || !plan.cascade.weeks) return null;
    const todayStr = window.HSPC.getTodayLocalStr();
    const wKey = (opts && opts.weekKeyOverride) || getCurrentPlanWeekKey((opts && opts.dateStr) || todayStr);
    if (isWeekFrozenKey(wKey)) return null;
    if (!Array.isArray(plan.cascade.weeks[wKey])) {
      plan.cascade.weeks[wKey] = [];
    }
    const wList = plan.cascade.weeks[wKey];

    const keywords = (opts.keywords || []).map((k) => String(k).toLowerCase()).filter(Boolean);
    const pillarFilter = opts.pillarIds || null;
    const todayDow = ["일", "월", "화", "수", "목", "금", "토"][new Date(todayStr + "T09:00:00").getDay()];
    const studyKey = opts.sourceStudyKey || (opts.unitId ? `${opts.unitId}${opts.subStepId ? "#" + opts.subStepId : ""}` : "");
    const normTitle = opts.title ? normUnitTitle(opts.title) : "";

    // 1순위: sourceStudyKey 정확 일치, 2순위: unitId·정규화 단원명 일치(분할 조각 1/2, 2/2 전체 수집)
    let matchedList = studyKey ? wList.filter((t) => t && t.sourceStudyKey === studyKey) : [];
    if (!matchedList.length && (opts.unitId || normTitle)) {
      matchedList = wList.filter((t) => {
        if (!t || (pillarFilter && !pillarFilter.includes(t.pillarId))) return false;
        if (opts.unitId && t.unitId === opts.unitId) return true;
        return Boolean(normTitle && normUnitTitle(t.text) === normTitle);
      }).sort((a, b) => parseSplitOrder(a.text) - parseSplitOrder(b.text));
    }
    if (!matchedList.length) {
      let best = null;
      let bestScore = -1;
      const kws = normTitle && !keywords.includes(normTitle) ? [...keywords, normTitle] : keywords;
      wList.forEach((task) => {
        if (!task || (pillarFilter && !pillarFilter.includes(task.pillarId))) return;
        const txt = String(task.text || "").toLowerCase();
        let score = 0;
        kws.forEach((kw) => {
          if (txt.includes(kw)) score += kw.length >= 4 ? 10 : 5;
        });
        if (score === 0) return;
        if (!task.done) score += 3;
        if (task.dayHint && String(task.dayHint).includes(todayDow)) score += 2;
        if (score > bestScore) { bestScore = score; best = task; }
      });
      if (best) matchedList = [best];
    }

    // 미매칭 시: 오늘 일간 가이드에 자동 과제 생성 (sourceStudyKey 멱등성 보장)
    if (!matchedList.length) {
      if (!opts.title && !keywords.length) return null;
      const addU = Math.max(0, Math.round(Number(opts.units) || 0));
      const newId = `pw-study-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const taskUnits = addU > 0 ? addU : 1;
      const newTask = {
        id: newId,
        pillarId: (Array.isArray(pillarFilter) && pillarFilter[0]) || 1,
        div: (Array.isArray(pillarFilter) && pillarFilter[0] === 3) ? "hc" : "rnd",
        text: opts.forceComplete ? `${opts.title || keywords[0]}` : `[학습] ${opts.title || keywords[0]}`,
        parentId: null,
        estPages: taskUnits,
        doneUnits: taskUnits,
        done: true,
        dayHint: todayDow,
        dailyLogs: { [todayDow]: taskUnits },
        sourceStudyKey: studyKey || undefined
      };
      wList.push(newTask);
      return {
        wKey,
        taskId: newId,
        created: true,
        createdTaskId: newId,
        matchedTaskText: newTask.text,
        matchedTaskDone: true,
        doneUnits: newTask.doneUnits,
        estPages: newTask.estPages,
        prevDone: false,
        prevDoneUnits: 0,
        prevDailyLogs: null,
        prevDayHint: ""
      };
    }

    if (matchedList.some((t) => t.frozen === true)) return null;
    const touched = matchedList.map((t) => ({
      taskId: t.id,
      prevDone: !!t.done,
      prevDoneUnits: getTaskDoneUnits(t),
      prevDailyLogs: t.dailyLogs ? JSON.parse(JSON.stringify(t.dailyLogs)) : null,
      prevDayHint: t.dayHint || ""
    }));
    const addDow = (t) => {
      const dSet = new Set(parseDayHint(t.dayHint));
      dSet.add(todayDow);
      t.dayHint = DAY_ORDER.filter((d) => dSet.has(d)).join(",");
    };

    if (opts.forceComplete) {
      matchedList.forEach((t) => {
        const est = getNodeEstPages(t);
        t.dailyLogs = t.dailyLogs || {};
        if (est > 0) {
          const otherSum = Object.entries(t.dailyLogs).reduce((s, [d, v]) => d === todayDow ? s : s + Math.max(0, Number(v) || 0), 0);
          t.dailyLogs[todayDow] = Math.max(0, est - otherSum);
        }
        t.done = true;
        t.doneUnits = est;
        addDow(t);
        if (t.borrowedFromWeek) syncBorrowedTaskCompletion(state, t, wKey);
      });
    } else {
      let remUnits = Math.max(0, Math.round(Number(opts.units) || 0));
      matchedList.forEach((t) => {
        const est = getNodeEstPages(t);
        t.dailyLogs = t.dailyLogs || {};
        if (est <= 0) {
          t.done = true;
          t.doneUnits = 0;
          addDow(t);
          if (t.borrowedFromWeek) syncBorrowedTaskCompletion(state, t, wKey);
          return;
        }
        const remTask = Math.max(0, est - getTaskDoneUnits(t));
        const applyU = Math.min(remTask, remUnits);
        if (applyU > 0 || matchedList.length === 1) {
          t.dailyLogs[todayDow] = Math.max(0, Number(t.dailyLogs[todayDow]) || 0) + applyU;
          remUnits -= applyU;
          syncTaskDoneFlag(t);
          addDow(t);
          if (t.borrowedFromWeek) syncBorrowedTaskCompletion(state, t, wKey);
        }
      });
    }

    const sumDone = matchedList.reduce((s, t) => s + getTaskDoneUnits(t), 0);
    const sumEst = matchedList.reduce((s, t) => s + getNodeEstPages(t), 0);
    const allDone = matchedList.every((t) => !!t.done);
    const first = matchedList[0];
    const snap0 = touched[0];
    return {
      wKey,
      taskId: first.id,
      created: false,
      matchedTaskText: matchedList.length > 1 ? `${stripSplitTag(first.text)} (${matchedList.length}분할)` : first.text,
      matchedTaskDone: allDone,
      doneUnits: sumDone,
      estPages: sumEst,
      prevDone: snap0.prevDone,
      prevDoneUnits: snap0.prevDoneUnits,
      prevDailyLogs: snap0.prevDailyLogs,
      prevDayHint: snap0.prevDayHint,
      touched
    };
  }

  function undoWeekProgress(state, rec) {
    if (!rec || !rec.wKey) return;
    const wList = state?.plans?.["2027"]?.cascade?.weeks?.[rec.wKey];
    if (!Array.isArray(wList)) return;
    if (rec.created && rec.createdTaskId) {
      state.plans["2027"].cascade.weeks[rec.wKey] = wList.filter((t) => t && t.id !== rec.createdTaskId);
      return;
    }
    const items = Array.isArray(rec.touched) && rec.touched.length ? rec.touched : (rec.taskId ? [rec] : []);
    items.forEach((snap) => {
      const task = wList.find((t) => t && t.id === snap.taskId);
      if (!task) return;
      task.done = !!snap.prevDone;
      task.doneUnits = snap.prevDoneUnits || 0;
      if (snap.prevDailyLogs) task.dailyLogs = snap.prevDailyLogs;
      else delete task.dailyLogs;
      if (snap.prevDayHint !== undefined) task.dayHint = snap.prevDayHint;
      if (task.borrowedFromWeek) syncBorrowedTaskCompletion(state, task, rec.wKey);
    });
  }

  function getWeekKeyForDate(dateStr) {
    const dt = String(dateStr || "");
    const meta = (window.HSPC && window.HSPC.WEEK_META_2027) || {};
    const keys = Object.keys(meta);
    for (let i = 0; i < keys.length; i++) {
      const m = meta[keys[i]];
      if (m && m.startDate && m.endDate && dt >= m.startDate && dt <= m.endDate) return keys[i];
    }
    return getCurrentPlanWeekKey(dt);
  }

  function getDailyRequiredRndUnits(state, dateStr) {
    const dt = String(dateStr || (window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : ""));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dt)) return 0;
    const wKey = getWeekKeyForDate(dt);
    const planYear = wKey.startsWith("2026-12") ? "2027" : (wKey.slice(0, 4) || "2027");
    const wList = state?.plans?.[planYear]?.cascade?.weeks?.[wKey] || state?.plans?.["2027"]?.cascade?.weeks?.[wKey];
    if (!Array.isArray(wList) || !wList.length) return 0;
    const dayShort = DAY_ORDER[new Date(dt + "T09:00:00").getDay()];
    const fbDays = ["월", "화", "수", "목", "금", "토"];
    let fbIdx = 0;
    let sum = 0;
    wList.forEach((task) => {
      if (!task) return;
      const rDays = getTaskRenderDays(task);
      const assigned = rDays.length > 0 ? rDays : [fbDays[(fbIdx++) % fbDays.length]];
      if (!assigned.includes(dayShort)) return;
      if (getNodePillar(task).div !== "rnd" || getNodeTier(task) !== "required") return;
      if (getNodeEstPages(task) <= 0) return;
      sum += Math.max(0, Number(getDayUnitStats(task, dayShort).dayTarget) || 0);
    });
    return Math.round(sum);
  }
  window.HSPC.getDailyRequiredRndUnits = getDailyRequiredRndUnits;

  return { init, render, renderHabitsAndMandalart, focusMandalaCell, getAllAnnualEvents, getCurrentPlanWeekKey, getWeekKeyForDate, getDailyRequiredRndUnits, applyProgressToCurrentWeek, undoWeekProgress, syncTaskDoneFlag, getTaskDoneUnits, reorderNodeInSource, swapNodeInSiblingGroup, computeWeekUnitKpi, getNodeTier, toggleNodeTier, setFreezeUnlock, isNodeLocked, fillMasterCascade, guardedDeleteWeekNode, getWeekOptionsForMonth, getFuturePullCandidates, pullFutureTaskToOptional, returnBorrowedTask, reconcileExpiredBorrowedTasks, openMandalaPopover, closeMandalaPopover, setHabitWeekDate: (d) => { habitWeekDateStr = d; } };
})();
