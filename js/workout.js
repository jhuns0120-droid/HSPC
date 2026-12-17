/**
 * HSPC Corp. Burnfit-style Built-in Workout Tracker Controller
 */
window.HSPC = window.HSPC || {};

window.HSPC.WorkoutController = (function () {
  const SET_TYPES = window.HSPC.WORKOUT_SET_TYPES || {};
  let hooks = null;
  let restTimer = {
    active: false,
    paused: false,
    exerciseName: "",
    totalSec: 90,
    remainingSec: 0,
    endAtMs: 0,
    intervalId: null
  };
  let elapsedIntervalId = null;

  function $(id) { return document.getElementById(id); }

  function ensureWorkoutState(state) {
    if (!state.workout || !Array.isArray(state.workout.routines) || !state.workout.routines.length) {
      state.workout = window.HSPC.createDefaultWorkoutState();
    }
    if (!Array.isArray(state.workout.history)) state.workout.history = [];
    return state.workout;
  }

  function roundHalfPlate(kg) {
    if (!kg || kg <= 0) return 0;
    return Math.round(kg / 2.5) * 2.5;
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  function getElapsedMs(session) {
    if (!session) return 0;
    // 구버전 세션 호환 (status 미정 시 running 취급)
    if (!session.status) {
      return session.startedAtMs ? Math.max(0, Date.now() - session.startedAtMs) : 0;
    }
    const acc = Number(session.accumulatedMs || 0);
    if (session.status === "running" && session.resumedAtMs) {
      return acc + Math.max(0, Date.now() - session.resumedAtMs);
    }
    return acc;
  }

  function fmtElapsed(session) {
    if (!session) return "00:00";
    const diff = Math.max(0, Math.floor(getElapsedMs(session) / 1000));
    const h = Math.floor(diff / 3600);
    const m = Math.floor((diff % 3600) / 60);
    const s = diff % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  // 종목명으로 가장 최근 운동 기록 역순 탐색
  function getLastExerciseRecord(wo, exerciseName) {
    const key = String(exerciseName || "").trim().toLowerCase();
    for (let i = wo.history.length - 1; i >= 0; i--) {
      const h = wo.history[i];
      const ex = (h.exercises || []).find((e) => String(e.name || "").trim().toLowerCase() === key);
      if (ex && Array.isArray(ex.sets) && ex.sets.length) {
        return { date: h.date, sets: ex.sets };
      }
    }
    return null;
  }

  function computeSessionStats(session) {
    let totalVol = 0;
    let upperVol = 0;
    let doneSets = 0;
    let totalSets = 0;
    if (!session) return { totalVol: 0, upperVol: 0, doneSets: 0, totalSets: 0 };
    (session.exercises || []).forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        totalSets += 1;
        if (s.done) {
          doneSets += 1;
          const v = (Number(s.weightKg) || 0) * (Number(s.reps) || 0);
          totalVol += v;
          if (ex.isUpper) upperVol += v;
        }
      });
    });
    return {
      totalVol: Math.round(totalVol),
      upperVol: Math.round(upperVol),
      doneSets,
      totalSets
    };
  }

  function playRestDoneSound() {
    try {
      if (navigator.vibrate) navigator.vibrate([180, 80, 180, 80, 240]);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = offset === 0 ? 880 : 1174.66;
        gain.gain.setValueAtTime(0.18, ctx.currentTime + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + offset);
        osc.stop(ctx.currentTime + offset + 0.19);
      });
    } catch (_) {
      // ignore autoplay block
    }
  }

  function startRestTimer(seconds, exerciseName) {
    const sec = Math.max(10, Number(seconds) || 60);
    restTimer.active = true;
    restTimer.paused = false;
    restTimer.exerciseName = exerciseName || "휴식";
    restTimer.totalSec = sec;
    restTimer.remainingSec = sec;
    restTimer.endAtMs = Date.now() + sec * 1000;
    if (restTimer.intervalId) clearInterval(restTimer.intervalId);
    restTimer.intervalId = setInterval(() => {
      if (!restTimer.active || restTimer.paused) return;
      const rem = Math.ceil((restTimer.endAtMs - Date.now()) / 1000);
      restTimer.remainingSec = Math.max(0, rem);
      renderRestBar();
      if (restTimer.remainingSec <= 0) {
        clearInterval(restTimer.intervalId);
        restTimer.intervalId = null;
        restTimer.active = false;
        playRestDoneSound();
        renderRestBar(true);
      }
    }, 250);
    renderRestBar();
  }

  function adjustRestTimer(deltaSec) {
    if (!restTimer.active) return;
    const nextRem = Math.max(5, restTimer.remainingSec + deltaSec);
    restTimer.remainingSec = nextRem;
    restTimer.totalSec = Math.max(restTimer.totalSec, nextRem);
    if (!restTimer.paused) {
      restTimer.endAtMs = Date.now() + nextRem * 1000;
    }
    renderRestBar();
  }

  function toggleRestPause() {
    if (!restTimer.active) return;
    if (restTimer.paused) {
      restTimer.paused = false;
      restTimer.endAtMs = Date.now() + restTimer.remainingSec * 1000;
    } else {
      restTimer.paused = true;
      restTimer.remainingSec = Math.max(0, Math.ceil((restTimer.endAtMs - Date.now()) / 1000));
    }
    renderRestBar();
  }

  function stopRestTimer() {
    if (restTimer.intervalId) clearInterval(restTimer.intervalId);
    restTimer.intervalId = null;
    restTimer.active = false;
    restTimer.paused = false;
    restTimer.remainingSec = 0;
    renderRestBar();
  }

  function renderRestBar(justFinished) {
    const bar = $("wo-rest-bar");
    if (!bar) return;
    if (!restTimer.active && !justFinished) {
      bar.style.display = "none";
      return;
    }
    bar.style.display = "flex";
    const pct = restTimer.totalSec > 0 ? Math.min(100, Math.round((restTimer.remainingSec / restTimer.totalSec) * 100)) : 0;
    $("wo-rest-label").textContent = justFinished
      ? `휴식 종료! 다음 세트를 시작하세요 (${restTimer.exerciseName})`
      : `휴식 중 · ${restTimer.exerciseName}`;
    $("wo-rest-time").textContent = justFinished ? "0:00" : fmtSec(restTimer.remainingSec);
    $("wo-rest-fill").style.width = `${justFinished ? 0 : pct}%`;
    const pauseBtn = $("btn-wo-rest-pause");
    if (pauseBtn) pauseBtn.textContent = restTimer.paused ? "재개" : "일시정지";
    if (justFinished) {
      setTimeout(() => {
        if (!restTimer.active && $("wo-rest-bar")) $("wo-rest-bar").style.display = "none";
      }, 4500);
    }
  }

  function startRoutine(state, routineId) {
    const wo = ensureWorkoutState(state);
    const rt = wo.routines.find((r) => r.id === routineId);
    if (!rt) return;

    const exercises = rt.exercises.map((ex) => {
      const last = getLastExerciseRecord(wo, ex.name);
      const sets = (ex.setTemplate || []).map((tpl, idx) => {
        const prevSet = last && last.sets[idx] ? last.sets[idx] : null;
        return {
          setType: tpl.setType || "N",
          targetReps: tpl.targetReps || "",
          weightKg: prevSet && prevSet.weightKg ? prevSet.weightKg : "",
          reps: prevSet && prevSet.reps ? prevSet.reps : "",
          prevWeightKg: prevSet ? prevSet.weightKg : null,
          prevReps: prevSet ? prevSet.reps : null,
          done: false
        };
      });
      return {
        id: ex.id,
        name: ex.name,
        bodyPart: ex.bodyPart || "Back",
        isUpper: ex.isUpper !== false,
        restSec: ex.defaultRestSec || 90,
        isTopBackoff: !!ex.isTopBackoff,
        backoffRatio: ex.backoffRatio || 0.7,
        lastDate: last ? last.date : null,
        sets
      };
    });

    wo.activeSession = {
      id: "wo-" + Date.now(),
      date: window.HSPC.getTodayLocalStr(),
      routineId: rt.id,
      routineName: rt.name,
      status: "ready",
      startedAtMs: null,
      resumedAtMs: null,
      accumulatedMs: 0,
      exercises
    };

    hooks.onMutate();
    render(state);
  }

  function updateSummaryStrip(session) {
    const stats = computeSessionStats(session);
    if ($("wo-sum-routine")) $("wo-sum-routine").textContent = session ? session.routineName : "루틴 선택 대기";
    if ($("wo-sum-vol")) $("wo-sum-vol").textContent = `${stats.totalVol.toLocaleString()} kg`;
    if ($("wo-sum-upper")) $("wo-sum-upper").textContent = `${stats.upperVol.toLocaleString()} kg`;
    if ($("wo-sum-sets")) $("wo-sum-sets").textContent = `${stats.doneSets} / ${stats.totalSets} 세트`;
    if ($("wo-sum-elapsed")) $("wo-sum-elapsed").textContent = session ? fmtElapsed(session) : "00:00";
    updateActionControls(session);
  }

  function updateActionControls(session) {
    const badge = $("wo-status-badge");
    const spBtn = $("btn-wo-start-pause");
    const finBtn = $("btn-wo-finish-session");
    if (!badge || !spBtn || !finBtn) return;
    if (!session) return;
    const st = session.status || "running";
    if (st === "ready") {
      badge.className = "badge badge-neutral";
      badge.textContent = "시작 대기";
      spBtn.className = "btn btn-primary";
      spBtn.textContent = "운동 시작 ▶";
      finBtn.style.display = "none";
    } else if (st === "running") {
      badge.className = "badge badge-up";
      badge.textContent = "운동 중";
      spBtn.className = "btn btn-energy";
      spBtn.textContent = "일시정지 ⏸";
      finBtn.style.display = "inline-flex";
    } else {
      badge.className = "badge badge-weekly";
      badge.textContent = "일시정지";
      spBtn.className = "btn btn-primary";
      spBtn.textContent = "운동 재개 ▶";
      finBtn.style.display = "inline-flex";
    }
  }

  function renderRoutinePills(state) {
    const wrap = $("wo-routine-pills");
    if (!wrap) return;
    const wo = ensureWorkoutState(state);
    const activeId = wo.activeSession ? wo.activeSession.routineId : null;
    wrap.innerHTML = wo.routines.map((rt) => `
      <button class="wo-routine-btn ${activeId === rt.id ? "active" : ""}" data-wo-routine="${rt.id}">
        <span class="wo-routine-name">${rt.name}</span>
        <span class="wo-routine-sub">${rt.exercises.length}종목</span>
      </button>
    `).join("") + `<button class="wo-routine-btn wo-routine-add" id="btn-wo-new-routine">+ 루틴 추가</button>`;

    wrap.querySelectorAll("[data-wo-routine]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rid = btn.dataset.woRoutine;
        if (wo.activeSession && wo.activeSession.routineId !== rid) {
          const stats = computeSessionStats(wo.activeSession);
          if (stats.doneSets > 0 && !confirm(`진행 중인 [${wo.activeSession.routineName}] 세션을 취소하고 새 루틴을 불러올까요?`)) {
            return;
          }
        }
        startRoutine(state, rid);
      });
    });

    const addBtn = $("btn-wo-new-routine");
    if (addBtn) {
      addBtn.addEventListener("click", () => {
        const name = prompt("새 루틴 이름을 입력하세요 (예: Arms & Core):");
        if (!name || !name.trim()) return;
        const newRt = {
          id: "rt-" + Date.now(),
          name: name.trim(),
          subtitle: "커스텀 루틴",
          exercises: []
        };
        wo.routines.push(newRt);
        hooks.onMutate();
        startRoutine(state, newRt.id);
      });
    }
  }

  function renderSession(state) {
    const body = $("wo-session-body");
    const empty = $("wo-session-empty");
    const actions = $("wo-session-actions");
    if (!body || !empty || !actions) return;

    const wo = ensureWorkoutState(state);
    const session = wo.activeSession;
    updateSummaryStrip(session);

    if (!session) {
      empty.style.display = "block";
      body.innerHTML = "";
      actions.style.display = "none";
      return;
    }

    empty.style.display = "none";
    actions.style.display = "flex";

    body.innerHTML = session.exercises.map((ex, exIdx) => {
      const doneCnt = ex.sets.filter((s) => s.done).length;
      const exVol = ex.sets.reduce((sum, s) => sum + (s.done ? (Number(s.weightKg) || 0) * (Number(s.reps) || 0) : 0), 0);
      const restPresets = [60, 90, 120, 150, 180];

      return `
        <div class="wo-ex-card" data-ex-idx="${exIdx}">
          <div class="wo-ex-head">
            <div class="wo-ex-title-wrap">
              <div class="wo-ex-title-row">
                <span class="wo-part-badge ${ex.isUpper ? "is-upper" : "is-lower"}">${ex.bodyPart}</span>
                <strong class="wo-ex-name">${ex.name}</strong>
                ${ex.isTopBackoff ? `<span class="wo-tb-pill">TOP → BO 70%</span>` : ""}
              </div>
              <div class="wo-ex-meta tabular">
                완료 ${doneCnt}/${ex.sets.length}세트 · 볼륨 ${Math.round(exVol).toLocaleString()}kg
                ${ex.lastDate ? ` · 직전 ${ex.lastDate.slice(5)}` : " · 첫 기록"}
              </div>
            </div>
            <div class="wo-ex-rest-ctrl">
              <span class="wo-rest-lbl">휴식</span>
              <button class="wo-mini-btn" data-ex-act="rest-dec" data-ex-idx="${exIdx}">-15s</button>
              <span class="wo-rest-val tabular">${ex.restSec}s</span>
              <button class="wo-mini-btn" data-ex-act="rest-inc" data-ex-idx="${exIdx}">+15s</button>
              <select class="wo-rest-preset" data-ex-act="rest-preset" data-ex-idx="${exIdx}" title="휴식 프리셋">
                ${restPresets.map((p) => `<option value="${p}" ${ex.restSec === p ? "selected" : ""}>${p}초</option>`).join("")}
              </select>
              <button class="wo-mini-btn wo-btn-del" data-ex-act="del-ex" data-ex-idx="${exIdx}" title="종목 제거">×</button>
            </div>
          </div>

          <div class="wo-set-table">
            <div class="wo-set-head">
              <span>세트</span>
              <span>유형</span>
              <span>직전 기록</span>
              <span>중량(kg)</span>
              <span>횟수</span>
              <span>완료</span>
            </div>
            ${ex.sets.map((s, sIdx) => {
              const stMeta = SET_TYPES[s.setType] || SET_TYPES.N || { label: "본", cls: "wo-tag-n" };
              const prevText = s.prevWeightKg && s.prevReps
                ? `${s.prevWeightKg}×${s.prevReps}`
                : (s.targetReps ? `목표 ${s.targetReps}` : "-");
              return `
                <div class="wo-set-row ${s.done ? "is-done" : ""}" data-ex-idx="${exIdx}" data-set-idx="${sIdx}">
                  <span class="wo-set-num tabular">${sIdx + 1}</span>
                  <span><span class="wo-set-tag ${stMeta.cls}" title="${stMeta.title || ""}">${stMeta.label}</span></span>
                  <span class="wo-prev-val tabular">${prevText}</span>
                  <input type="number" inputmode="decimal" step="0.5" min="0" class="wo-num-input tabular" data-field="weightKg" data-ex-idx="${exIdx}" data-set-idx="${sIdx}" value="${s.weightKg !== "" && s.weightKg !== null ? s.weightKg : ""}" placeholder="kg" />
                  <input type="number" inputmode="numeric" step="1" min="0" class="wo-num-input tabular" data-field="reps" data-ex-idx="${exIdx}" data-set-idx="${sIdx}" value="${s.reps !== "" && s.reps !== null ? s.reps : ""}" placeholder="${s.targetReps || "회"}" />
                  <button class="wo-check-btn ${s.done ? "is-done" : ""}" data-ex-act="toggle-set" data-ex-idx="${exIdx}" data-set-idx="${sIdx}" aria-label="세트 완료">✓</button>
                </div>`;
            }).join("")}
          </div>

          <div class="wo-ex-foot">
            <button class="wo-mini-btn" data-ex-act="add-set" data-ex-idx="${exIdx}">+ 세트 추가</button>
            ${ex.sets.length > 1 ? `<button class="wo-mini-btn" data-ex-act="rem-set" data-ex-idx="${exIdx}">- 마지막 세트</button>` : ""}
          </div>
        </div>`;
    }).join("");

    // 입력 이벤트 바인딩 (Top Set 입력 시 Back-off 70% 자동 계산 포함)
    body.querySelectorAll(".wo-num-input").forEach((inp) => {
      inp.addEventListener("input", () => {
        const exIdx = parseInt(inp.dataset.exIdx, 10);
        const sIdx = parseInt(inp.dataset.setIdx, 10);
        const field = inp.dataset.field;
        const ex = session.exercises[exIdx];
        if (!ex || !ex.sets[sIdx]) return;
        const raw = inp.value.trim();
        const num = raw === "" ? "" : parseFloat(raw);
        ex.sets[sIdx][field] = Number.isNaN(num) ? "" : num;

        // TOP 세트 중량 변경 시 미완료 BO(70%) 세트 중량 자동 계산 (2.5kg 단위 반올림)
        if (field === "weightKg" && ex.isTopBackoff && ex.sets[sIdx].setType === "TOP" && typeof num === "number" && num > 0) {
          const boKg = roundHalfPlate(num * (ex.backoffRatio || 0.7));
          ex.sets.forEach((other, oi) => {
            if (other.setType === "BO" && !other.done) {
              other.weightKg = boKg;
              const boInp = body.querySelector(`.wo-num-input[data-field="weightKg"][data-ex-idx="${exIdx}"][data-set-idx="${oi}"]`);
              if (boInp) boInp.value = boKg;
            }
          });
        }
        updateSummaryStrip(session);
        hooks.onMutate();
      });
    });

    // 버튼/셀렉트 액션 바인딩
    body.querySelectorAll("[data-ex-act]").forEach((el) => {
      const act = el.dataset.exAct;
      const exIdx = parseInt(el.dataset.exIdx, 10);
      const evt = act === "rest-preset" ? "change" : "click";
      el.addEventListener(evt, () => {
        const ex = session.exercises[exIdx];
        if (!ex) return;
        const syncRoutineRest = (newSec) => {
          ex.restSec = Math.max(15, Math.min(360, newSec));
          const rt = wo.routines.find((r) => r.id === session.routineId);
          const tplEx = rt && rt.exercises.find((e) => e.id === ex.id || e.name === ex.name);
          if (tplEx) tplEx.defaultRestSec = ex.restSec;
        };

        if (act === "rest-dec") {
          syncRoutineRest((ex.restSec || 60) - 15);
          hooks.onMutate();
          renderSession(state);
        } else if (act === "rest-inc") {
          syncRoutineRest((ex.restSec || 60) + 15);
          hooks.onMutate();
          renderSession(state);
        } else if (act === "rest-preset") {
          syncRoutineRest(parseInt(el.value, 10) || 60);
          hooks.onMutate();
          renderSession(state);
        } else if (act === "toggle-set") {
          const sIdx = parseInt(el.dataset.setIdx, 10);
          const s = ex.sets[sIdx];
          if (!s) return;
          s.done = !s.done;
          if (s.done) {
            if (!session.status || session.status === "ready") {
              session.status = "running";
              session.startedAtMs = session.startedAtMs || Date.now();
              session.resumedAtMs = Date.now();
              session.accumulatedMs = session.accumulatedMs || 0;
            }
            startRestTimer(ex.restSec || 60, ex.name);
          }
          hooks.onMutate();
          renderSession(state);
        } else if (act === "add-set") {
          const last = ex.sets[ex.sets.length - 1] || { weightKg: "", reps: "", setType: "N", targetReps: "" };
          ex.sets.push({
            setType: last.setType === "TOP" ? "BO" : "N",
            targetReps: last.targetReps || "",
            weightKg: last.weightKg,
            reps: last.reps,
            prevWeightKg: null,
            prevReps: null,
            done: false
          });
          hooks.onMutate();
          renderSession(state);
        } else if (act === "rem-set") {
          if (ex.sets.length > 1) {
            ex.sets.pop();
            hooks.onMutate();
            renderSession(state);
          }
        } else if (act === "del-ex") {
          if (!confirm(`[${ex.name}] 종목을 이번 세션에서 제거할까요?`)) return;
          session.exercises.splice(exIdx, 1);
          hooks.onMutate();
          renderSession(state);
        }
      });
    });
  }

  function renderHistory(state) {
    const wrap = $("wo-history-list");
    if (!wrap) return;
    const wo = ensureWorkoutState(state);
    if (!wo.history.length) {
      wrap.innerHTML = `<div class="page-subtitle">완료된 운동 기록이 아직 없습니다. 위에서 루틴을 선택해 첫 운동을 기록해 보세요!</div>`;
      return;
    }
    const recent = wo.history.slice(-12).reverse();
    wrap.innerHTML = recent.map((h) => {
      const durMin = h.finishedAtMs && h.startedAtMs ? Math.max(1, Math.round((h.finishedAtMs - h.startedAtMs) / 60000)) : 0;
      const doneSets = (h.exercises || []).reduce((s, e) => s + (e.sets || []).filter((x) => x.done).length, 0);
      return `
        <div class="wo-hist-item">
          <div class="wo-hist-head">
            <div>
              <span class="badge badge-info" style="margin-right:6px;">${h.routineName}</span>
              <strong class="tabular">${h.date}</strong>
              ${durMin > 0 ? `<span class="page-subtitle" style="margin-left:6px;">${durMin}분</span>` : ""}
            </div>
            <div class="tabular" style="font-size:13px;">
              총 <strong>${(h.totalVolumeKg || 0).toLocaleString()} kg</strong>
              <span class="page-subtitle"> (상체 ${(h.upperVolumeKg || 0).toLocaleString()} kg · ${doneSets}세트)</span>
            </div>
          </div>
        </div>`;
    }).join("");
  }

  function render(state) {
    renderRoutinePills(state);
    renderSession(state);
    renderHistory(state);
  }

  function init(configHooks) {
    hooks = configHooks;

    if ($("btn-wo-add-exercise")) {
      $("btn-wo-add-exercise").addEventListener("click", () => {
        const state = hooks.getState();
        const wo = ensureWorkoutState(state);
        if (!wo.activeSession) return alert("먼저 상단에서 루틴을 선택하세요.");
        const name = prompt("추가할 종목명을 입력하세요 (예: Dumbbell Bench Press):");
        if (!name || !name.trim()) return;
        const isLower = confirm("하체(Legs) 종목인가요?\n[확인] = 하체(Legs) / [취소] = 상체(Upper)");
        const last = getLastExerciseRecord(wo, name.trim());
        wo.activeSession.exercises.push({
          id: "ex-custom-" + Date.now(),
          name: name.trim(),
          bodyPart: isLower ? "Legs" : "Upper",
          isUpper: !isLower,
          restSec: isLower ? 120 : 90,
          isTopBackoff: false,
          backoffRatio: 0.7,
          lastDate: last ? last.date : null,
          sets: [0, 1, 2].map((i) => ({
            setType: "N",
            targetReps: "8-12",
            weightKg: last && last.sets[i] ? last.sets[i].weightKg : "",
            reps: last && last.sets[i] ? last.sets[i].reps : "",
            prevWeightKg: last && last.sets[i] ? last.sets[i].weightKg : null,
            prevReps: last && last.sets[i] ? last.sets[i].reps : null,
            done: false
          }))
        });
        hooks.onMutate();
        renderSession(state);
      });
    }

    if ($("btn-wo-cancel-session")) {
      $("btn-wo-cancel-session").addEventListener("click", () => {
        const state = hooks.getState();
        const wo = ensureWorkoutState(state);
        if (!wo.activeSession) return;
        if (!confirm("진행 중인 운동 세션을 취소할까요?")) return;
        wo.activeSession = null;
        stopRestTimer();
        hooks.onMutate();
        render(state);
      });
    }

    if ($("btn-wo-start-pause")) {
      $("btn-wo-start-pause").addEventListener("click", () => {
        const state = hooks.getState();
        const wo = ensureWorkoutState(state);
        const session = wo.activeSession;
        if (!session) return;
        const st = session.status || "running";
        const now = Date.now();
        if (st === "ready") {
          session.status = "running";
          session.startedAtMs = session.startedAtMs || now;
          session.resumedAtMs = now;
          session.accumulatedMs = session.accumulatedMs || 0;
        } else if (st === "running") {
          session.accumulatedMs = getElapsedMs(session);
          session.resumedAtMs = null;
          session.status = "paused";
        } else {
          session.resumedAtMs = now;
          session.status = "running";
        }
        hooks.onMutate();
        updateSummaryStrip(session);
      });
    }

    if ($("btn-wo-finish-session")) {
      $("btn-wo-finish-session").addEventListener("click", () => {
        const state = hooks.getState();
        const wo = ensureWorkoutState(state);
        const session = wo.activeSession;
        if (!session) return;
        const stats = computeSessionStats(session);
        if (stats.doneSets === 0) {
          return alert("완료(✓) 체크된 세트가 없습니다. 최소 1세트 이상 완료해 주세요.");
        }

        const totalMs = getElapsedMs(session);
        const nowMs = Date.now();
        const finished = {
          id: session.id,
          date: session.date || window.HSPC.getTodayLocalStr(),
          routineId: session.routineId,
          routineName: session.routineName,
          startedAtMs: session.startedAtMs || (nowMs - totalMs),
          finishedAtMs: session.startedAtMs ? (session.startedAtMs + totalMs) : nowMs,
          durationMin: Math.max(1, Math.round(totalMs / 60000)),
          totalVolumeKg: stats.totalVol,
          upperVolumeKg: stats.upperVol,
          doneSets: stats.doneSets,
          exercises: session.exercises.map((ex) => ({
            id: ex.id,
            name: ex.name,
            bodyPart: ex.bodyPart,
            isUpper: ex.isUpper,
            restSec: ex.restSec,
            sets: ex.sets.map((s) => ({
              setType: s.setType,
              weightKg: Number(s.weightKg) || 0,
              reps: Number(s.reps) || 0,
              done: !!s.done
            }))
          }))
        };

        wo.history.push(finished);
        wo.activeSession = null;
        stopRestTimer();

        if (hooks && typeof hooks.onWorkoutComplete === "function") {
          hooks.onWorkoutComplete(finished);
        } else {
          hooks.onMutate();
        }
        render(state);
        alert(
          `[${finished.routineName}] 운동 완료!\n` +
          `• 총 볼륨: ${finished.totalVolumeKg.toLocaleString()} kg (상체 ${finished.upperVolumeKg.toLocaleString()} kg)\n` +
          `• 데이터 입력(헬스케어) 자동 반영 + 오늘 계획 자동 체크 + 주가 촉매 반영 완료!`
        );
      });
    }

    // 하단 휴식 타이머 바 컨트롤
    if ($("btn-wo-rest-dec")) $("btn-wo-rest-dec").addEventListener("click", () => adjustRestTimer(-15));
    if ($("btn-wo-rest-inc")) $("btn-wo-rest-inc").addEventListener("click", () => adjustRestTimer(15));
    if ($("btn-wo-rest-pause")) $("btn-wo-rest-pause").addEventListener("click", toggleRestPause);
    if ($("btn-wo-rest-skip")) $("btn-wo-rest-skip").addEventListener("click", stopRestTimer);

    // 경과 시간 1초 갱신
    if (elapsedIntervalId) clearInterval(elapsedIntervalId);
    elapsedIntervalId = setInterval(() => {
      if (!hooks) return;
      const s = hooks.getState()?.workout?.activeSession;
      if (s && $("wo-sum-elapsed")) {
        $("wo-sum-elapsed").textContent = fmtElapsed(s);
      }
    }, 1000);
  }

  return { init, render };
})();
