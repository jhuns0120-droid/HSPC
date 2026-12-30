/**
 * HSPC Corp. v10.2.6 — Plan Overlays & Pull-from-Future Helper Module
 * Exposes: window.HSPC.PlanOverlays
 * - Mandalart 64-cell calculation popover (S23+ safe)
 * - Pull-from-Future optional borrow/sync/return/expire lifecycle
 */
window.HSPC = window.HSPC || {};

window.HSPC.PlanOverlays = (function () {
  function escHtml(s) {
    if (window.HSPC && typeof window.HSPC.escapeHtml === "function") {
      return window.HSPC.escapeHtml(String(s ?? ""));
    }
    return String(s ?? "").replace(/[&<>"']/g, (c) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
    ));
  }

  function closeMandalaPopover() {
    const bd = document.getElementById("manda-popover-backdrop");
    if (bd) bd.remove();
  }

  function openMandalaPopover(pillarId, itemIdx, state, deps) {
    closeMandalaPopover();
    const d = deps || {};
    const st = state || (d.getState ? d.getState() : null);
    if (!st || typeof d.getPlan !== "function") return null;
    const plan = d.getPlan(st);
    const pillar = (plan.pillars || []).find((p) => p.id === pillarId);
    if (!pillar) return null;
    const item = (pillar.items || [])[itemIdx];
    if (!item) return null;
    const DIVS = d.DIVS || window.HSPC.PLAN_DIVISIONS || {};
    const divInfo = DIVS[pillar.div] || DIVS.core || { name: "핵심", color: "#8C0027" };
    const ruleRes = (window.HSPC.MandalaRules && typeof window.HSPC.MandalaRules.evaluateCell === "function")
      ? window.HSPC.MandalaRules.evaluateCell(pillar.id, itemIdx, item, st, plan)
      : {
          pct: Number(item.progress || 0),
          autoPct: Number(item.progress || 0),
          actualText: `${Number(item.progress || 0)}%`,
          targetText: "100%",
          criteria: "수동 진행률",
          formula: "수동 입력",
          sourceLabel: "수동 입력",
          source: "manual",
          isNa: false
        };
    const pctText = ruleRes.isNa ? "N/A" : `${ruleRes.pct}%`;
    const bd = document.createElement("div");
    bd.id = "manda-popover-backdrop";
    bd.className = "manda-popover-backdrop";
    bd.innerHTML = `
      <div class="manda-popover" id="manda-cell-popover" role="dialog" aria-modal="true" aria-label="만다라트 산출 근거">
        <div class="manda-pop-head">
          <div class="manda-pop-title-wrap">
            <span class="manda-pop-div" style="background:${divInfo.color};">${escHtml(divInfo.name)}</span>
            <strong class="manda-pop-title">${escHtml(item.text || "세부 항목")}</strong>
          </div>
          <div class="manda-pop-head-right">
            <span class="badge ${ruleRes.isNa ? "badge-neutral" : ruleRes.pct >= 90 ? "badge-up" : ruleRes.pct >= 50 ? "badge-info" : "badge-neutral"} tabular">${escHtml(pctText)}</span>
            <button type="button" class="plan-task-del" data-mpop-close="1" aria-label="닫기">×</button>
          </div>
        </div>
        <div class="manda-pop-body">
          <div class="manda-pop-row">
            <span class="manda-pop-label">현재값 / 목표값</span>
            <span class="manda-pop-val tabular">${escHtml(ruleRes.actualText)} / ${escHtml(ruleRes.targetText)}</span>
          </div>
          <div class="manda-pop-row">
            <span class="manda-pop-label">달성 기준</span>
            <span class="manda-pop-val">${escHtml(ruleRes.criteria || "100% 달성 기준")}</span>
          </div>
          <div class="manda-pop-row">
            <span class="manda-pop-label">산출 공식</span>
            <span class="manda-pop-val">${escHtml(ruleRes.formula || "-")}</span>
          </div>
          <div class="manda-pop-row">
            <span class="manda-pop-label">연결 출처</span>
            <span class="manda-pop-val">${escHtml(ruleRes.sourceLabel || ruleRes.source || "HSPC SSOT")}</span>
          </div>
        </div>
        <div class="manda-pop-foot">
          <button type="button" class="btn btn-sm" data-mpop-edit="1">항목 편집</button>
          <button type="button" class="btn btn-primary btn-sm" data-mpop-close="1">닫기</button>
        </div>
      </div>`;
    document.body.appendChild(bd);
    bd.addEventListener("click", (e) => {
      if (e.target === bd || e.target.closest("[data-mpop-close]")) {
        closeMandalaPopover();
      } else if (e.target.closest("[data-mpop-edit]")) {
        closeMandalaPopover();
        if (typeof d.setSelectedCell === "function") d.setSelectedCell({ pillarId: pillar.id, itemIdx });
        if (typeof d.openCellEditor === "function") d.openCellEditor(st);
      }
    });
    return bd.querySelector("#manda-cell-popover");
  }

  function getOrderedAllWeekKeys(plan) {
    const meta = (window.HSPC && window.HSPC.WEEK_META_2027) || {};
    const wkObj = (plan && plan.cascade && plan.cascade.weeks) || {};
    const all = Array.from(new Set([...Object.keys(meta), ...Object.keys(wkObj)]));
    const parseNum = (k) => {
      const m = String(k).match(/^(\d{4})-(\d{2})-W(\d+)$/);
      return m ? (Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3])) : 0;
    };
    return all.sort((a, b) => {
      const sa = meta[a] && meta[a].startDate;
      const sb = meta[b] && meta[b].startDate;
      if (sa && sb && sa !== sb) return sa.localeCompare(sb);
      return parseNum(a) - parseNum(b);
    });
  }

  function getFuturePullCandidates(state, fromCurrentWKey) {
    const plan = state?.plans?.["2027"];
    if (!plan || !plan.cascade || !plan.cascade.weeks) return [];
    const curList = plan.cascade.weeks[fromCurrentWKey] || [];
    const ordered = getOrderedAllWeekKeys(plan);
    const curIdx = ordered.indexOf(fromCurrentWKey);
    if (curIdx < 0) return [];
    const borrowedSet = new Set(
      curList.filter((x) => x && x.borrowedFromWeek && x.borrowedFromId).map((x) => `${x.borrowedFromWeek}|${x.borrowedFromId}`)
    );
    const out = [];
    for (let i = curIdx + 1; i < ordered.length && out.length < 8; i++) {
      const wk = ordered[i];
      const arr = plan.cascade.weeks[wk];
      if (!Array.isArray(arr)) continue;
      const items = arr.filter((it) => it && !it.done && !it.borrowedFromWeek && !borrowedSet.has(`${wk}|${it.id}`));
      if (!items.length) continue;
      const m = wk.match(/^(\d{4})-(\d{2})-W(\d+)$/);
      const weekLabel = m ? `${parseInt(m[2], 10)}월 ${parseInt(m[3], 10)}주차 (${wk})` : wk;
      out.push({ weekKey: wk, weekLabel, items });
    }
    return out;
  }

  function pullFutureTaskToOptional(state, toWeekKey, fromWeekKey, origTaskId, deps, opts) {
    const d = deps || {};
    const plan = state?.plans?.["2027"];
    if (!plan || !plan.cascade || !plan.cascade.weeks) return null;
    const srcArr = plan.cascade.weeks[fromWeekKey];
    if (!Array.isArray(srcArr)) return null;
    const orig = srcArr.find((x) => x && x.id === origTaskId);
    if (!orig || orig.done) return null;
    plan.cascade.weeks[toWeekKey] = Array.isArray(plan.cascade.weeks[toWeekKey]) ? plan.cascade.weeks[toWeekKey] : [];
    const destArr = plan.cascade.weeks[toWeekKey];
    const existing = destArr.find((x) => x && x.borrowedFromWeek === fromWeekKey && x.borrowedFromId === origTaskId);
    if (existing) return existing;
    const todayDow = ["일", "월", "화", "수", "목", "금", "토"][new Date().getDay()];
    const borrowed = {
      id: `borrow-${orig.id}-${Date.now()}`,
      pillarId: orig.pillarId || 1,
      div: orig.div || "rnd",
      text: orig.text,
      done: false,
      parentId: null,
      estPages: orig.div === "rnd" ? (Number(orig.estPages) || 0) : undefined,
      doneUnits: 0,
      dayHint: (opts && opts.dayHint) || todayDow || "월",
      tier: "optional",
      borrowedFromWeek: fromWeekKey,
      borrowedFromId: orig.id,
      borrowedAt: Date.now()
    };
    if (borrowed.div !== "rnd") delete borrowed.estPages;
    destArr.push(borrowed);
    if (!(opts && opts.skipSave) && typeof d.onMutate === "function") d.onMutate();
    if (!(opts && opts.skipRender) && typeof d.render === "function") d.render(state);
    return borrowed;
  }

  function syncBorrowedTaskCompletion(state, borrowedTask, curWeekKey, deps) {
    if (!borrowedTask || !borrowedTask.borrowedFromWeek || !borrowedTask.borrowedFromId) return false;
    const srcArr = state?.plans?.["2027"]?.cascade?.weeks?.[borrowedTask.borrowedFromWeek];
    if (!Array.isArray(srcArr)) return false;
    const orig = srcArr.find((x) => x && x.id === borrowedTask.borrowedFromId);
    if (!orig) return false;
    const d = deps || {};
    const origEst = typeof d.getNodeEstPages === "function"
      ? d.getNodeEstPages(orig)
      : (orig.div === "rnd" && Number.isFinite(Number(orig.estPages)) ? Math.max(0, Math.round(Number(orig.estPages))) : 0);
    if (borrowedTask.done) {
      orig.done = true;
      if (origEst > 0) orig.doneUnits = origEst;
      orig.preCompletedInWeek = curWeekKey;
    } else {
      orig.done = false;
      const doneU = typeof d.getTaskDoneUnits === "function" ? d.getTaskDoneUnits(borrowedTask) : Number(borrowedTask.doneUnits || 0);
      orig.doneUnits = origEst > 0 ? Math.min(origEst, doneU) : 0;
      delete orig.preCompletedInWeek;
    }
    return true;
  }

  function returnBorrowedTask(state, wKey, borrowedId, deps, opts) {
    const d = deps || {};
    const arr = state?.plans?.["2027"]?.cascade?.weeks?.[wKey];
    if (!Array.isArray(arr)) return false;
    const idx = arr.findIndex((x) => x && x.id === borrowedId);
    if (idx < 0) return false;
    const item = arr[idx];
    if (!item || !item.borrowedFromWeek) return false;
    arr.splice(idx, 1);
    if (!(opts && opts.keepOrigDone) && item.done && item.borrowedFromId) {
      const srcArr = state?.plans?.["2027"]?.cascade?.weeks?.[item.borrowedFromWeek];
      const orig = Array.isArray(srcArr) ? srcArr.find((x) => x && x.id === item.borrowedFromId) : null;
      if (orig && orig.preCompletedInWeek === wKey) {
        orig.done = false;
        orig.doneUnits = 0;
        delete orig.preCompletedInWeek;
      }
    }
    if (!(opts && opts.skipSave) && typeof d.onMutate === "function") d.onMutate();
    if (!(opts && opts.skipRender) && typeof d.render === "function") d.render(state);
    return true;
  }

  function reconcileExpiredBorrowedTasks(state, todayStr) {
    if (window.HSPC && typeof window.HSPC.reconcileExpiredBorrowedTasks === "function") {
      return window.HSPC.reconcileExpiredBorrowedTasks(state, todayStr);
    }
    const weeks = state?.plans?.["2027"]?.cascade?.weeks;
    const meta = (window.HSPC && window.HSPC.WEEK_META_2027) || {};
    const tStr = todayStr || (window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : "");
    if (!weeks || !tStr) return 0;
    let returned = 0;
    Object.keys(weeks).forEach((wk) => {
      const endD = meta[wk] && meta[wk].endDate;
      if (!endD || endD >= tStr) return;
      const arr = weeks[wk];
      if (!Array.isArray(arr)) return;
      const next = arr.filter((it) => {
        if (it && it.borrowedFromWeek && !it.done && Number(it.doneUnits || 0) === 0) {
          returned += 1;
          return false;
        }
        return true;
      });
      if (next.length !== arr.length) weeks[wk] = next;
    });
    return returned;
  }

  function closePullFutureModal() {
    const bd = document.getElementById("plan-pull-future-modal");
    if (bd) bd.remove();
  }

  function openPullFutureModal(state, curWKey, deps) {
    closePullFutureModal();
    const d = deps || {};
    const DIVS = d.DIVS || window.HSPC.PLAN_DIVISIONS || {};
    const groups = getFuturePullCandidates(state, curWKey);
    const bd = document.createElement("div");
    bd.id = "plan-pull-future-modal";
    bd.className = "plan-pull-modal-backdrop";
    bd.innerHTML = `
      <div class="plan-pull-modal" role="dialog" aria-modal="true" aria-label="미래 계획 끌어오기">
        <div class="manda-pop-head">
          <div class="manda-pop-title-wrap">
            <strong class="manda-pop-title">미래 계획 끌어오기</strong>
            <span class="page-subtitle tabular">${escHtml(curWKey)} 선택 칸</span>
          </div>
          <button type="button" class="plan-task-del" data-pull-close="1" aria-label="닫기">×</button>
        </div>
        <div class="plan-pull-body">
          ${groups.length ? groups.map((g) => `
            <div class="plan-pull-group">
              <div class="plan-pull-group-head">${escHtml(g.weekLabel)}</div>
              ${g.items.map((it) => {
                const col = (DIVS[it.div] || DIVS.rnd || { color: "#2563eb" }).color;
                const u = typeof d.getNodeEstPages === "function" ? d.getNodeEstPages(it) : (it.div === "rnd" ? Number(it.estPages || 0) : 0);
                return `
                  <div class="plan-pull-item">
                    <span class="pt-div-dot" style="background:${col};flex-shrink:0;"></span>
                    <span class="plan-pull-item-text">${escHtml(it.text)}${u > 0 ? ` <span class="page-subtitle tabular">(${u}단위)</span>` : ""}</span>
                    <button type="button" class="pt-mini-btn is-primary" data-pull-pick="${escHtml(it.id)}" data-pull-from="${escHtml(g.weekKey)}">당겨오기</button>
                  </div>`;
              }).join("")}
            </div>`).join("") : `<div class="page-subtitle">끌어올 미래 미완료 항목이 없습니다.</div>`}
        </div>
        <div class="manda-pop-foot">
          <button type="button" class="btn btn-sm" data-pull-close="1">닫기</button>
        </div>
      </div>`;
    document.body.appendChild(bd);
    bd.addEventListener("click", (e) => {
      if (e.target === bd || e.target.closest("[data-pull-close]")) {
        closePullFutureModal();
        return;
      }
      const pick = e.target.closest("[data-pull-pick][data-pull-from]");
      if (pick) {
        const res = pullFutureTaskToOptional(state, curWKey, pick.dataset.pullFrom, pick.dataset.pullPick, d);
        if (res && window.HSPC && window.HSPC.showToast) window.HSPC.showToast(`'${res.text}' 선택 칸에 추가됨`);
        closePullFutureModal();
      }
    });
  }

  function bindPullAndReturnBtns(root, state, deps) {
    if (!root) return;
    const d = deps || {};
    root.querySelectorAll("[data-open-pull-future]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const wk = btn.dataset.openPullFuture || (typeof d.getActiveWeekKey === "function" ? d.getActiveWeekKey() : "");
        openPullFutureModal(state, wk, d);
      });
    });
    root.querySelectorAll("[data-return-borrow]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const wk = btn.dataset.returnWk || (typeof d.getActiveWeekKey === "function" ? d.getActiveWeekKey() : "");
        returnBorrowedTask(state, wk, btn.dataset.returnBorrow, d);
        if (window.HSPC && window.HSPC.showToast) window.HSPC.showToast("원본 미래 주차로 복귀했습니다 (감점 0)");
      });
    });
  }

  return {
    closeMandalaPopover,
    openMandalaPopover,
    getOrderedAllWeekKeys,
    getFuturePullCandidates,
    pullFutureTaskToOptional,
    syncBorrowedTaskCompletion,
    returnBorrowedTask,
    reconcileExpiredBorrowedTasks,
    closePullFutureModal,
    openPullFutureModal,
    bindPullAndReturnBtns
  };
})();
