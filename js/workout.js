/**
 * HSPC Corp. Burnfit-Style 6-Stage Built-in Workout Tracker Controller
 * Stages:
 *   1. home          - 일~토 주간 캘린더 스트립 + 오늘 CTA(운동 시작하기 / 하루 쉬어가기) + 최근 기록
 *   2. routines      - 상단 탭(직접 추가 / 내 루틴 / 불러오기) + 루틴 카드 목록
 *   3. routineDetail - 루틴 상세 바텀시트 (편집 모드 + 번호 매긴 종목 + 운동 시작하기)
 *   4. overview      - 오늘의 운동 오버뷰 (실시간 총 볼륨 + 타깃 부위 태그 + 종목 카드 + 휴지통 삭제 + 운동 시작)
 *   5. active        - 실시간 세트 기록 & 타이머 (경과 타이머 + 세그먼트 진행바 + 직전 대비 ±kg 배지 + 5열 세트표 + 휴식 오버레이)
 *   6. summary       - 운동 요약 & 공유 카드 (날짜/요일 + 편집 + 시간/개수/볼륨/HSPC 10.5원 환산 + 공유 카드 복사)
 */
window.HSPC = window.HSPC || {};

window.HSPC.WorkoutController = (function () {
  const SET_TYPES = window.HSPC.WORKOUT_SET_TYPES || {};
  const DAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];
  const HSPC_WON_PER_KG = 10.5;

  let hooks = null;
  let ui = {
    stage: "home", // home | routines | overview | active | summary
    selectedDate: "",
    weekOffset: 0,
    routineTab: "mine", // direct | mine | import
    detailRoutineId: null,
    detailEditMode: false,
    editingExIdx: null,
    addingSheetEx: false,
    addingOverviewEx: false,
    activeExIdx: 0,
    summaryRecordId: null,
    summaryEditMode: false,
    summaryDurationEdit: false,
    showSettings: false,
    directDraft: []
  };

  const REP_SCHEMES = ["Top", "8-10", "12-15"];

  function inferRepScheme(ex) {
    if (!ex) return "8-10";
    if (ex.repScheme && REP_SCHEMES.includes(ex.repScheme)) return ex.repScheme;
    if (ex.isTopBackoff) return "Top";
    const firstReps = String((ex.setTemplate && ex.setTemplate[0] && ex.setTemplate[0].targetReps) || "");
    if (firstReps.includes("12") || firstReps.includes("15") || firstReps.includes("20")) return "12-15";
    return "8-10";
  }

  function buildSetTemplateForScheme(setsCount, scheme) {
    const cnt = Math.max(1, Math.min(10, Number(setsCount) || 3));
    if (scheme === "Top") {
      const out = [{ setType: "TOP", targetReps: "Top" }];
      for (let i = 1; i < cnt; i++) out.push({ setType: "BO", targetReps: "BO" });
      return out;
    }
    return Array.from({ length: cnt }, () => ({ setType: "N", targetReps: scheme || "8-10" }));
  }

  function renderPartOptions(selected) {
    const map = window.HSPC.WORKOUT_BODY_PARTS || {};
    return Object.keys(map).map((k) => {
      const info = getBodyPartInfo(k);
      return `<option value="${k}" ${k === selected ? "selected" : ""}>${info.ko}</option>`;
    }).join("");
  }

  function renderSchemePills(prefix, selected) {
    const cur = REP_SCHEMES.includes(selected) ? selected : "8-10";
    return `
      <div class="wo-scheme-pills" data-scheme-group="${prefix}">
        ${REP_SCHEMES.map((sc) => `<button type="button" class="wo-scheme-btn ${sc === cur ? "is-active" : ""}" data-scheme-val="${sc}">${sc}</button>`).join("")}
      </div>
      <input type="hidden" id="${prefix}-scheme" value="${cur}" />`;
  }

  let restTimer = {
    active: false,
    paused: false,
    exerciseName: "",
    totalSec: 60,
    remainingSec: 0,
    endAtMs: 0,
    lastCueSec: null,
    intervalId: null,
    seq: 0,
    ntfyMsgId: null,
    ntfyTopic: ""
  };
  let elapsedIntervalId = null;
  let sharedAudioCtx = null;
  let keepAliveAudioEl = null;
  let keepAliveOsc = null;
  let keepAliveGain = null;
  const REST_PRESET_KEY = "HSPC_WO_REST_PRESET_V1";
  const REST_SOUND_PRESETS = [
    { id: "default", label: "기본 비프" },
    { id: "chime", label: "2연속 차임" },
    { id: "vibe", label: "무음·진동" }
  ];
  // 1s silent 8kHz mono PCM WAV for iOS/Android lockscreen background timer keep-alive
  const SILENT_WAV_URI = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

  function getRestSoundPreset(stateOpt) {
    try {
      const saved = localStorage.getItem(REST_PRESET_KEY);
      if (saved && REST_SOUND_PRESETS.some((p) => p.id === saved)) return saved;
    } catch (_) {}
    const wo = (stateOpt && stateOpt.workout) || (hooks && hooks.getState ? hooks.getState()?.workout : null);
    if (wo && REST_SOUND_PRESETS.some((p) => p.id === wo.restSoundPreset)) return wo.restSoundPreset;
    return "default";
  }

  function setRestSoundPreset(presetId, stateOpt) {
    const valid = REST_SOUND_PRESETS.some((p) => p.id === presetId) ? presetId : "default";
    try { localStorage.setItem(REST_PRESET_KEY, valid); } catch (_) {}
    const st = stateOpt || (hooks && hooks.getState ? hooks.getState() : null);
    if (st && st.workout) {
      st.workout.restSoundPreset = valid;
      if (hooks && hooks.onMutate) hooks.onMutate();
    }
    return valid;
  }

  function startRestKeepAlive() {
    try {
      if (!keepAliveAudioEl && typeof Audio !== "undefined") {
        keepAliveAudioEl = new Audio(SILENT_WAV_URI);
        keepAliveAudioEl.loop = true;
        keepAliveAudioEl.volume = 0.001;
        keepAliveAudioEl.setAttribute("playsinline", "");
      }
      if (keepAliveAudioEl && typeof keepAliveAudioEl.play === "function") {
        const p = keepAliveAudioEl.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    } catch (_) {}
    try {
      unlockAudioContext();
      if (sharedAudioCtx && sharedAudioCtx.state === "running" && !keepAliveOsc) {
        keepAliveOsc = sharedAudioCtx.createOscillator();
        keepAliveGain = sharedAudioCtx.createGain();
        keepAliveGain.gain.value = 0.0001;
        keepAliveOsc.frequency.value = 40;
        keepAliveOsc.connect(keepAliveGain);
        keepAliveGain.connect(sharedAudioCtx.destination);
        keepAliveOsc.start();
      }
    } catch (_) {}
  }

  function stopRestKeepAlive() {
    try {
      if (keepAliveAudioEl) {
        keepAliveAudioEl.pause();
        keepAliveAudioEl.currentTime = 0;
      }
    } catch (_) {}
    try {
      if (keepAliveOsc) {
        keepAliveOsc.stop();
        keepAliveOsc.disconnect();
        keepAliveOsc = null;
      }
      if (keepAliveGain) {
        keepAliveGain.disconnect();
        keepAliveGain = null;
      }
    } catch (_) {}
  }

  function blurActiveInput() {
    if (document.activeElement && typeof document.activeElement.blur === "function") {
      try { document.activeElement.blur(); } catch (_) {}
    }
  }

  function sanitizeNtfyTopic(raw) {
    return String(raw || "").trim().replace(/[^a-zA-Z0-9_-]/g, "");
  }

  function unlockAudioContext() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
        sharedAudioCtx = new AudioCtx();
      }
      if (sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume().catch(() => {});
      }
    } catch (_) {}
  }

  function cancelNtfyPush() {
    const id = restTimer.ntfyMsgId;
    const topic = restTimer.ntfyTopic;
    restTimer.ntfyMsgId = null;
    restTimer.ntfyTopic = "";
    if (!id || !topic || typeof fetch !== "function") return;
    fetch(`https://ntfy.sh/${encodeURIComponent(topic)}/${encodeURIComponent(id)}`, {
      method: "DELETE"
    }).catch(() => {});
  }

  function scheduleNtfyPush(topicRaw, delaySec, exerciseName, seqToken) {
    const topic = sanitizeNtfyTopic(topicRaw);
    const sec = Math.max(1, Math.round(Number(delaySec) || 0));
    if (!topic || sec < 1 || typeof fetch !== "function") return;
    const bodyText = `${exerciseName ? `${exerciseName} — ` : ""}휴식 시간(${sec}초) 종료! 다음 세트를 시작하세요.`;
    fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers: {
        "Title": "Workout Rest Done",
        "Priority": "high",
        "Tags": "stopwatch",
        "Delay": `${sec}s`
      },
      body: bodyText
    })
      .then((res) => (res && res.ok ? res.json() : null))
      .then((data) => {
        const msgId = data && data.id ? String(data.id) : "";
        if (!msgId) return;
        if (restTimer.active && restTimer.seq === seqToken) {
          restTimer.ntfyMsgId = msgId;
          restTimer.ntfyTopic = topic;
        } else {
          fetch(`https://ntfy.sh/${encodeURIComponent(topic)}/${encodeURIComponent(msgId)}`, {
            method: "DELETE"
          }).catch(() => {});
        }
      })
      .catch(() => {});
  }

  function $(id) { return document.getElementById(id); }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getTodayStr() {
    return window.HSPC.getTodayLocalStr ? window.HSPC.getTodayLocalStr() : new Date().toISOString().slice(0, 10);
  }

  function parseDateLocal(dateStr) {
    const parts = String(dateStr || getTodayStr()).split("-").map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0);
  }

  function fmtDateStr(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function fmtKoreanDate(dateStr) {
    const d = parseDateLocal(dateStr);
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${DAY_LABELS[d.getDay()]})`;
  }

  function getBodyPartInfo(bp) {
    const map = window.HSPC.WORKOUT_BODY_PARTS || {};
    return map[bp] || { ko: bp || "기타", color: "#60a5fa", short: (bp || "기타").slice(0, 2) };
  }

  function ensureWorkoutState(state) {
    if (!state.workout || !Array.isArray(state.workout.routines) || !state.workout.routines.length) {
      const prev = state.workout && typeof state.workout === "object" ? state.workout : null;
      const def = window.HSPC.createDefaultWorkoutState();
      if (prev) {
        if (Array.isArray(prev.history) && prev.history.length) def.history = prev.history;
        if (Array.isArray(prev.restDays) && prev.restDays.length) def.restDays = prev.restDays;
        if (typeof prev.syncSameValueSets === "boolean") def.syncSameValueSets = prev.syncSameValueSets;
        if (Number.isFinite(Number(prev.syncSameValueSetsUpdatedAt))) def.syncSameValueSetsUpdatedAt = Number(prev.syncSameValueSetsUpdatedAt);
        if (typeof prev.ntfyTopic === "string") def.ntfyTopic = prev.ntfyTopic;
        if (typeof prev.restSoundPreset === "string") def.restSoundPreset = prev.restSoundPreset;
      }
      state.workout = def;
    }
    if (!Array.isArray(state.workout.history)) state.workout.history = [];
    if (!Array.isArray(state.workout.restDays)) state.workout.restDays = [];
    if (typeof state.workout.syncSameValueSets !== "boolean") state.workout.syncSameValueSets = true;
    if (!Number.isFinite(Number(state.workout.syncSameValueSetsUpdatedAt))) state.workout.syncSameValueSetsUpdatedAt = 0;
    if (typeof state.workout.ntfyTopic !== "string") state.workout.ntfyTopic = "";
    return state.workout;
  }

  function roundHalfPlate(kg) {
    if (!kg || kg <= 0) return 0;
    return Math.round(kg / 2.5) * 2.5;
  }

  function fmtClockMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function getElapsedMs(session) {
    if (!session) return 0;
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

  function fmtDurationText(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}시간 ${m}분`;
    if (m > 0) return `${m}분 ${r}초`;
    return `${r}초`;
  }

  function calcExerciseVolume(ex, onlyDone) {
    return (ex.sets || []).reduce((sum, s) => {
      if (onlyDone && !s.done) return sum;
      return sum + (Number(s.weightKg) || 0) * (Number(s.reps) || 0);
    }, 0);
  }

  function getLastExerciseRecord(wo, exerciseName) {
    const key = String(exerciseName || "").trim().toLowerCase();
    for (let i = wo.history.length - 1; i >= 0; i--) {
      const h = wo.history[i];
      const ex = (h.exercises || []).find((e) => String(e.name || "").trim().toLowerCase() === key);
      if (ex && Array.isArray(ex.sets) && ex.sets.length) {
        const vol = calcExerciseVolume(ex, false);
        return { date: h.date, sets: ex.sets, totalVol: vol, memo: ex.memo || "" };
      }
    }
    return null;
  }

  function getRoutineUsageStats(wo, routineName) {
    const list = (wo.history || []).filter((h) => h.routineName === routineName);
    return {
      count: list.length,
      lastDate: list.length ? list[list.length - 1].date : null
    };
  }

  function estimateRoutineVolume(wo, routine) {
    let total = 0;
    (routine.exercises || []).forEach((ex) => {
      const prev = getLastExerciseRecord(wo, ex.name);
      if (prev && prev.totalVol > 0) {
        total += prev.totalVol;
      }
    });
    return Math.round(total);
  }

  function computeSessionStats(session, includePlanned) {
    let totalVol = 0;
    let upperVol = 0;
    let doneSets = 0;
    let totalSets = 0;
    if (!session) return { totalVol: 0, upperVol: 0, doneSets: 0, totalSets: 0 };
    (session.exercises || []).forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        totalSets += 1;
        if (s.done) doneSets += 1;
        if (s.done || includePlanned) {
          const v = (Number(s.weightKg) || 0) * (Number(s.reps) || 0);
          totalVol += v;
          if (ex.isUpper !== false && ex.bodyPart !== "Legs") upperVol += v;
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

  function getUniqueBodyParts(exercises) {
    const seen = new Set();
    const out = [];
    (exercises || []).forEach((ex) => {
      const bp = ex.bodyPart || "Other";
      if (!seen.has(bp)) {
        seen.add(bp);
        out.push(bp);
      }
    });
    return out;
  }

  function buildSessionFromExercises(wo, routineId, routineName, exerciseDefs, targetDate) {
    const exercises = (exerciseDefs || []).map((ex, idx) => {
      const prev = getLastExerciseRecord(wo, ex.name);
      const tmpl = Array.isArray(ex.setTemplate) && ex.setTemplate.length
        ? ex.setTemplate
        : [{ setType: "N", targetReps: "10-12" }, { setType: "N", targetReps: "10-12" }, { setType: "N", targetReps: "10-12" }];
      const sets = tmpl.map((t, sIdx) => {
        const prevSet = prev && prev.sets[sIdx] ? prev.sets[sIdx] : null;
        return {
          setType: t.setType || "N",
          targetReps: t.targetReps || "",
          prevWeightKg: prevSet ? Number(prevSet.weightKg) || 0 : 0,
          prevReps: prevSet ? Number(prevSet.reps) || 0 : 0,
          weightKg: prevSet ? Number(prevSet.weightKg) || 0 : (Number(t.weightKg) || 0),
          reps: prevSet ? Number(prevSet.reps) || 0 : (Number(t.reps) || 0),
          done: false
        };
      });
      return {
        id: `${ex.id || "ex"}-${Date.now()}-${idx}`,
        name: ex.name,
        bodyPart: ex.bodyPart || "Other",
        isUpper: ex.isUpper !== undefined ? ex.isUpper : ex.bodyPart !== "Legs",
        restSec: Number(ex.defaultRestSec) || 60,
        isTopBackoff: Boolean(ex.isTopBackoff),
        backoffRatio: ex.backoffRatio || 0.7,
        prevDate: prev ? prev.date : null,
        prevTotalVol: prev ? Math.round(prev.totalVol) : 0,
        prevMemo: prev ? prev.memo : "",
        memo: "",
        sets
      };
    });

    return {
      id: `ws-${Date.now()}`,
      date: targetDate || ui.selectedDate || getTodayStr(),
      routineId: routineId || "custom",
      routineName: routineName || "자유 운동",
      status: "ready",
      startedAtMs: null,
      resumedAtMs: null,
      accumulatedMs: 0,
      memo: "",
      exercises
    };
  }

  function startSessionFromRoutine(state, routineId) {
    const wo = ensureWorkoutState(state);
    const routine = wo.routines.find((r) => r.id === routineId);
    if (!routine) return;
    stopRestTimer();
    wo.activeSession = buildSessionFromExercises(wo, routine.id, routine.name, routine.exercises, ui.selectedDate || getTodayStr());
    ui.detailRoutineId = null;
    ui.detailEditMode = false;
    ui.activeExIdx = 0;
    ui.stage = "overview";
    hooks.onMutate();
    render(state);
  }

  function startSessionFromHistory(state, recordId) {
    const wo = ensureWorkoutState(state);
    const rec = wo.history.find((h) => h.id === recordId);
    if (!rec) return;
    stopRestTimer();
    const defs = (rec.exercises || []).map((ex) => ({
      name: ex.name,
      bodyPart: ex.bodyPart || "Other",
      isUpper: ex.isUpper !== false && ex.bodyPart !== "Legs",
      defaultRestSec: ex.restSec || 60,
      isTopBackoff: Boolean(ex.isTopBackoff),
      backoffRatio: ex.backoffRatio || 0.7,
      setTemplate: (ex.sets || []).map((s) => ({
        setType: s.setType || "N",
        targetReps: s.targetReps || "",
        weightKg: Number(s.weightKg) || 0,
        reps: Number(s.reps) || 0
      }))
    }));
    wo.activeSession = buildSessionFromExercises(wo, rec.routineId || "import", rec.routineName, defs, ui.selectedDate || getTodayStr());
    ui.activeExIdx = 0;
    ui.stage = "overview";
    hooks.onMutate();
    render(state);
  }

  function ensureRunningSession(session) {
    if (!session) return;
    if (session.status !== "running") {
      if (!session.startedAtMs) session.startedAtMs = Date.now();
      session.resumedAtMs = Date.now();
      session.status = "running";
      startElapsedTicker();
    }
  }

  function toggleStartPauseSession(state) {
    const wo = ensureWorkoutState(state);
    const sess = wo.activeSession;
    if (!sess) return;
    if (sess.status === "running") {
      sess.accumulatedMs = getElapsedMs(sess);
      sess.resumedAtMs = null;
      sess.status = "paused";
      stopElapsedTicker();
      if (restTimer.active && !restTimer.paused) {
        restTimer.paused = true;
        restTimer.remainingSec = Math.max(1, Math.ceil((restTimer.endAtMs - Date.now()) / 1000));
        stopRestKeepAlive();
        cancelNtfyPush();
      }
    } else {
      ensureRunningSession(sess);
      if (restTimer.active && restTimer.paused) {
        restTimer.paused = false;
        restTimer.lastCueSec = null;
        restTimer.endAtMs = Date.now() + restTimer.remainingSec * 1000;
        restTimer.seq += 1;
        startRestKeepAlive();
        const topic = sanitizeNtfyTopic(wo.ntfyTopic || "");
        if (topic && restTimer.remainingSec > 0) {
          scheduleNtfyPush(topic, restTimer.remainingSec, restTimer.exerciseName, restTimer.seq);
        }
      }
    }
    hooks.onMutate();
    render(state);
  }

  function startElapsedTicker() {
    if (elapsedIntervalId) clearInterval(elapsedIntervalId);
    elapsedIntervalId = setInterval(() => {
      const state = hooks ? hooks.getState() : null;
      const sess = state && state.workout ? state.workout.activeSession : null;
      if (!sess || sess.status !== "running") return;
      const el = $("wo-active-elapsed");
      if (el) el.textContent = `▶ ${fmtElapsed(sess)}`;
    }, 1000);
  }

  function stopElapsedTicker() {
    if (elapsedIntervalId) {
      clearInterval(elapsedIntervalId);
      elapsedIntervalId = null;
    }
  }

  function isRestSoundEnabled() {
    const wo = hooks && hooks.getState ? hooks.getState()?.workout : null;
    return !wo || wo.soundEnabled !== false;
  }

  // v9.8 + v10.1: 포그라운드 10초·3/2/1초 예비음 + 0초 본 알림음 + 알림음 프리셋 3종
  function playRestCue(kind) {
    if (!isRestSoundEnabled()) return;
    const preset = getRestSoundPreset();
    if (preset !== "vibe") {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
            sharedAudioCtx = new AudioCtx();
          }
          const ctx = sharedAudioCtx;
          if (ctx.state === "suspended") {
            ctx.resume().catch(() => {});
          }
          const now = ctx.currentTime;
          const playTone = (freq, startOff, dur, peakGain, wave) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = wave || "sine";
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.001, now + startOff);
            gain.gain.linearRampToValueAtTime(peakGain, now + startOff + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + startOff + dur);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + startOff);
            osc.stop(now + startOff + dur + 0.02);
          };
          if (kind === "pre10") {
            playTone(preset === "chime" ? 587.3 : 660, 0, 0.11, 0.38);
            playTone(preset === "chime" ? 784 : 660, 0.18, 0.11, 0.38);
          } else if (kind === "count") {
            playTone(preset === "chime" ? 659.2 : 784, 0, 0.11, 0.42);
          } else if (preset === "chime") {
            playTone(523.25, 0, 0.18, 0.55, "triangle");
            playTone(659.25, 0.16, 0.2, 0.55, "triangle");
            playTone(783.99, 0.34, 0.34, 0.65, "triangle");
            playTone(1046.5, 0.68, 0.42, 0.6, "sine");
          } else {
            playTone(880, 0, 0.16, 0.72);
            playTone(1318.5, 0.18, 0.32, 0.72);
          }
        }
      } catch (_) {}
    }
    if (navigator.vibrate) {
      try {
        if (kind === "pre10") navigator.vibrate([60]);
        else if (kind === "count") navigator.vibrate([40]);
        else navigator.vibrate(preset === "vibe" ? [260, 100, 260, 100, 260] : [180, 80, 180]);
      } catch (_) {}
    }
  }

  function playRestBeep() {
    playRestCue("done");
  }

  function startRestTimer(sec, exerciseName, ntfyTopic) {
    const total = Math.max(10, Number(sec) || 60);
    if (restTimer.intervalId) clearInterval(restTimer.intervalId);
    cancelNtfyPush();
    restTimer.seq += 1;
    const seqToken = restTimer.seq;
    restTimer.active = true;
    restTimer.paused = false;
    restTimer.exerciseName = exerciseName || "";
    restTimer.totalSec = total;
    restTimer.remainingSec = total;
    restTimer.lastCueSec = null;
    restTimer.endAtMs = Date.now() + total * 1000;

    // v9.8: 백그라운드 ntfy는 0초 종료 1회 발송만 유지 (예비음 발송 금지)
    // v10.1: 무음 오디오 Keep-Alive 기동 (타이머 종료/일시정지 시 즉시 해제)
    startRestKeepAlive();
    const topic = sanitizeNtfyTopic(ntfyTopic || (hooks && hooks.getState()?.workout?.ntfyTopic) || "");
    if (topic) {
      scheduleNtfyPush(topic, total, exerciseName, seqToken);
    }

    restTimer.intervalId = setInterval(() => {
      if (!restTimer.active || restTimer.paused) return;
      const diffMs = restTimer.endAtMs - Date.now();
      const left = Math.ceil(diffMs / 1000);
      if (left <= 0) {
        const isForegroundFresh = document.visibilityState === "visible" && diffMs > -3000;
        stopRestTimer();
        // 백그라운드 복귀 후 뒤늦은 알림/차임음은 울리지 않음
        if (isForegroundFresh) {
          playRestCue("done");
        }
        if (hooks) render(hooks.getState());
        return;
      }
      if (document.visibilityState === "visible" && restTimer.lastCueSec !== left) {
        if (left === 10 && restTimer.totalSec >= 15) {
          restTimer.lastCueSec = 10;
          playRestCue("pre10");
        } else if (left === 3 || left === 2 || left === 1) {
          restTimer.lastCueSec = left;
          playRestCue("count");
        }
      }
      restTimer.remainingSec = left;
      const clock = $("wo-rest-countdown");
      const fill = $("wo-rest-progress-fill");
      if (clock) clock.textContent = fmtClockMMSS(left);
      if (fill) {
        const pct = Math.max(0, Math.min(100, (left / Math.max(1, restTimer.totalSec)) * 100));
        fill.style.width = `${pct}%`;
      }
    }, 250);
  }

  function adjustRestTimer(deltaSec) {
    if (!restTimer.active) return;
    const next = Math.max(5, restTimer.remainingSec + deltaSec);
    restTimer.remainingSec = next;
    restTimer.totalSec = Math.max(restTimer.totalSec, next);
    restTimer.lastCueSec = null;
    restTimer.endAtMs = Date.now() + next * 1000;
    cancelNtfyPush();
    restTimer.seq += 1;
    const topic = sanitizeNtfyTopic(hooks && hooks.getState()?.workout?.ntfyTopic);
    if (topic && !restTimer.paused) {
      scheduleNtfyPush(topic, next, restTimer.exerciseName, restTimer.seq);
    }
    const clock = $("wo-rest-countdown");
    const fill = $("wo-rest-progress-fill");
    if (clock) clock.textContent = fmtClockMMSS(next);
    if (fill) {
      const pct = Math.max(0, Math.min(100, (next / Math.max(1, restTimer.totalSec)) * 100));
      fill.style.width = `${pct}%`;
    }
  }

  function stopRestTimer() {
    if (restTimer.intervalId) clearInterval(restTimer.intervalId);
    restTimer.intervalId = null;
    restTimer.seq += 1;
    restTimer.active = false;
    restTimer.paused = false;
    restTimer.remainingSec = 0;
    restTimer.lastCueSec = null;
    stopRestKeepAlive();
    cancelNtfyPush();
  }

  function guardLongDuration(durationSec, promptFn) {
    const sec = Math.max(60, Math.floor(Number(durationSec) || 60));
    if (sec <= 10800) return sec;
    const mins = Math.round(sec / 60);
    const ask = typeof promptFn === "function" ? promptFn : (typeof window !== "undefined" && typeof window.prompt === "function" ? window.prompt.bind(window) : null);
    if (!ask) return sec;
    const raw = ask(`측정된 운동 시간이 ${mins}분(3시간 초과)입니다. 실제 운동 시간(분)을 확인·수정할까요?`, String(mins));
    if (raw === null || raw === undefined || String(raw).trim() === "") return sec;
    const parsed = Math.round(Number(raw));
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 600) {
      return parsed * 60;
    }
    return sec;
  }

  function updateHistoryDuration(state, recId, minutes) {
    const wo = ensureWorkoutState(state);
    const mins = Math.round(Number(minutes));
    if (!Number.isFinite(mins) || mins < 1 || mins > 600) return null;
    const rec = wo.history.find((h) => h && h.id === recId);
    if (!rec) return null;
    rec.durationSec = mins * 60;
    rec.updatedAt = Date.now();
    return rec;
  }

  // v10.1.2: 전일/당일 수면(<6h) 또는 규칙성(<45) 경보 + 2027-01-W1 디로딩(65~70%) 스케일링
  function findDateRecGlobal(state, dateStr) {
    if (Array.isArray(state?.dailyRecords)) {
      const hit = state.dailyRecords.find((r) => r && r.date === dateStr);
      if (hit) return hit;
    } else if (state?.dailyRecords && state.dailyRecords[dateStr]) {
      return state.dailyRecords[dateStr];
    }
    if (state?.partialRecords && state.partialRecords[dateStr]) return state.partialRecords[dateStr];
    if (state?.activeDraft && state.activeDraft.date === dateStr) return state.activeDraft;
    return null;
  }

  function evaluateSleepVolumeGuard(state, dateStr) {
    const targetDate = String(dateStr || getTodayStr());
    const selRec = findDateRecGlobal(state, targetDate);
    const prevDt = new Date(`${targetDate}T09:00:00`);
    prevDt.setDate(prevDt.getDate() - 1);
    const prevDate = `${prevDt.getFullYear()}-${String(prevDt.getMonth() + 1).padStart(2, "0")}-${String(prevDt.getDate()).padStart(2, "0")}`;
    const prevRec = findDateRecGlobal(state, prevDate);

    const curSleep = Number(selRec?.actuals?.infra?.totalSleepMinutes || 0);
    const curReg = Number(selRec?.actuals?.infra?.regularityScore || 0);
    const prevSleep = Number(prevRec?.actuals?.infra?.totalSleepMinutes || 0);
    const prevReg = Number(prevRec?.actuals?.infra?.regularityScore || 0);

    const rec3 = Array.isArray(state?.dailyRecords)
      ? state.dailyRecords.slice().sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(-3)
      : [];
    const avg3Reg = rec3.length ? rec3.reduce((s, r) => s + Number(r.actuals?.infra?.regularityScore || 50), 0) / rec3.length : 50;

    if (prevSleep > 0 && prevSleep < 360) return { warn: true, reason: `전일 수면 ${(prevSleep / 60).toFixed(1)}h (<6h)`, factor: 0.85 };
    if (curSleep > 0 && curSleep < 360) return { warn: true, reason: `수면 ${(curSleep / 60).toFixed(1)}h (<6h)`, factor: 0.85 };
    if (prevReg > 0 && prevReg < 45) return { warn: true, reason: `전일 규칙성 ${Math.round(prevReg)} (<45)`, factor: 0.85 };
    if (curReg > 0 && curReg < 45) return { warn: true, reason: `규칙성 ${Math.round(curReg)} (<45)`, factor: 0.85 };
    if (rec3.length >= 2 && avg3Reg < 45) return { warn: true, reason: `3일 평균 규칙성 ${Math.round(avg3Reg)} (<45)`, factor: 0.85 };
    return { warn: false, reason: "", factor: 1 };
  }

  function isDeloadWeek(dateStr) {
    const d = String(dateStr || getTodayStr());
    if (d >= "2027-01-03" && d <= "2027-01-09") return true;
    const wm = window.HSPC.WEEK_META_2027;
    if (wm && typeof wm === "object") {
      return Object.values(wm).some((m) => m && m.workoutPhase === "deload" && d >= m.startDate && d <= m.endDate);
    }
    return false;
  }

  function scaleSessionWeights(sess, factor, label) {
    if (!sess || !Array.isArray(sess.exercises)) return sess;
    const f = Number(factor);
    if (!Number.isFinite(f) || f <= 0) return sess;
    sess.exercises.forEach((ex) => {
      (ex.sets || []).forEach((s) => {
        if (!s || s.done) return;
        const base = s.origWeightKg !== undefined ? Number(s.origWeightKg) : Number(s.weightKg || 0);
        if (base <= 0) return;
        if (s.origWeightKg === undefined) s.origWeightKg = base;
        if (Math.abs(f - 1) < 0.001) {
          s.weightKg = base;
          delete s.origWeightKg;
        } else {
          s.weightKg = Math.max(2.5, Math.round((base * f) / 2.5) * 2.5);
        }
      });
    });
    if (Math.abs(f - 1) < 0.001) {
      delete sess.scaleFactor;
      delete sess.scaleLabel;
    } else {
      sess.scaleFactor = f;
      sess.scaleLabel = label || `${Math.round(f * 100)}%`;
    }
    return sess;
  }

  function finishActiveSession(state) {
    const wo = ensureWorkoutState(state);
    const sess = wo.activeSession;
    if (!sess) return;
    const stats = computeSessionStats(sess, false);
    if (stats.doneSets === 0) {
      if (!confirm("완료 체크된 세트가 없습니다. 그래도 운동을 종료하고 저장할까요?")) return;
    }
    stopRestTimer();
    stopElapsedTicker();

    const durationSec = guardLongDuration(Math.max(60, Math.floor(getElapsedMs(sess) / 1000)));
    const finished = {
      id: sess.id,
      date: sess.date || getTodayStr(),
      routineId: sess.routineId,
      routineName: sess.routineName,
      durationSec,
      updatedAt: Date.now(),
      totalVolumeKg: stats.totalVol,
      upperVolumeKg: stats.upperVol,
      doneSets: stats.doneSets,
      totalSets: stats.totalSets,
      memo: sess.memo || "",
      exercises: sess.exercises.map((ex) => ({
        name: ex.name,
        bodyPart: ex.bodyPart,
        isUpper: ex.isUpper,
        restSec: ex.restSec,
        isTopBackoff: ex.isTopBackoff,
        memo: ex.memo || "",
        sets: ex.sets.filter((s) => s.done || (Number(s.weightKg) > 0 && Number(s.reps) > 0)).map((s) => ({
          setType: s.setType,
          targetReps: s.targetReps,
          weightKg: Number(s.weightKg) || 0,
          reps: Number(s.reps) || 0,
          done: Boolean(s.done)
        }))
      }))
    };

    wo.history.push(finished);
    wo.activeSession = null;
    ui.summaryRecordId = finished.id;
    ui.summaryEditMode = false;
    ui.summaryDurationEdit = false;
    ui.stage = "summary";

    if (hooks && hooks.onWorkoutComplete) {
      hooks.onWorkoutComplete(finished);
    } else if (hooks) {
      hooks.onMutate();
    }
    render(state);
  }

  // ── Bio-Twin 2027 (v10.2) Layer 1: 제로-포뮬러 3줄 상태 요약 카드 ──────────────
  function collectBioTwinLogs(state) {
    const byDate = new Map();
    const put = (r) => {
      if (r && typeof r === "object" && r.date) byDate.set(String(r.date), r);
    };
    if (Array.isArray(state?.dailyRecords)) {
      state.dailyRecords.forEach(put);
    } else if (state?.dailyRecords && typeof state.dailyRecords === "object") {
      Object.values(state.dailyRecords).forEach(put);
    }
    if (state?.partialRecords && typeof state.partialRecords === "object") {
      Object.values(state.partialRecords).forEach(put);
    }
    if (state?.activeDraft && typeof state.activeDraft === "object" && state.activeDraft.date) {
      if (!byDate.has(String(state.activeDraft.date))) put(state.activeDraft);
    }
    return Array.from(byDate.values()).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }

  function buildBioTwinLayer1Summary(state, selectedDateStr) {
    const st = state && typeof state === "object" ? state : {};
    const wo = st.workout && typeof st.workout === "object" ? st.workout : {};
    const targetDate = String(selectedDateStr || ui.selectedDate || getTodayStr());
    const hcGuide = st.weeklyGuidance && typeof st.weeklyGuidance.healthcare === "object"
      ? st.weeklyGuidance.healthcare
      : {};
    const rawTargetVol = Number(hcGuide.targetWeeklyVolumeKg);
    const targetWeeklyVolumeKg = Number.isFinite(rawTargetVol) && rawTargetVol > 0 ? Math.round(rawTargetVol) : 54000;
    const rawTargetWo = Number(hcGuide.targetWorkouts);
    const targetWorkouts = Number.isFinite(rawTargetWo) && rawTargetWo > 0 ? Math.min(7, Math.max(1, Math.round(rawTargetWo))) : 5;

    const logs = collectBioTwinLogs(st);
    const userMeta = {
      asOfDate: targetDate,
      targetKcal: hcGuide.targetKcal,
      targetProteinG: hcGuide.targetProteinG,
      targetWeeklyVolumeKg,
      targetWorkouts
    };
    const config = typeof window.HSPC.resolveBioTwinConfig === "function"
      ? window.HSPC.resolveBioTwinConfig(logs, userMeta)
      : { n_21: 0, recalibrationActive: false, mode: "baseline_prior_locked" };

    // 일~토 주간 볼륨/횟수 집계 (이력 + 일간 기록 중 일별 최댓값으로 중복 합산 방지)
    const dtObj = parseDateLocal(targetDate);
    const dow = dtObj.getDay();
    const sunObj = new Date(dtObj);
    sunObj.setDate(dtObj.getDate() - dow);
    const weekDates = new Set();
    for (let i = 0; i < 7; i++) {
      const wd = new Date(sunObj);
      wd.setDate(sunObj.getDate() + i);
      weekDates.add(fmtDateStr(wd));
    }

    const histVolByDate = {};
    const histCntByDate = {};
    (Array.isArray(wo.history) ? wo.history : []).forEach((h) => {
      if (!h || !h.date || !weekDates.has(String(h.date))) return;
      const dKey = String(h.date);
      let v = Number(h.totalVolumeKg);
      if (!Number.isFinite(v) || v < 0) {
        v = (Array.isArray(h.exercises) ? h.exercises : []).reduce((s, ex) => s + calcExerciseVolume(ex, true), 0);
      }
      histVolByDate[dKey] = (histVolByDate[dKey] || 0) + Math.max(0, Math.round(v));
      histCntByDate[dKey] = (histCntByDate[dKey] || 0) + 1;
    });

    const recVolByDate = {};
    const recWoByDate = {};
    logs.forEach((r) => {
      if (!r || !r.date || !weekDates.has(String(r.date))) return;
      const dKey = String(r.date);
      const hc = r.actuals && r.actuals.healthcare ? r.actuals.healthcare : (r.healthcare || {});
      const v = Number(hc.volumeKg);
      if (Number.isFinite(v) && v > 0) recVolByDate[dKey] = Math.round(v);
      if (hc.workedOut || (Number.isFinite(v) && v > 0)) recWoByDate[dKey] = true;
    });

    let weekVolumeKg = 0;
    let weekWorkouts = 0;
    weekDates.forEach((dKey) => {
      const dayVol = Math.max(histVolByDate[dKey] || 0, recVolByDate[dKey] || 0);
      weekVolumeKg += dayVol;
      weekWorkouts += Math.max(histCntByDate[dKey] || 0, recWoByDate[dKey] ? 1 : 0);
    });
    weekVolumeKg = Math.round(weekVolumeKg);

    const remainingVolKg = Math.max(0, targetWeeklyVolumeKg - weekVolumeKg);
    const remainSessions = Math.max(0, targetWorkouts - weekWorkouts);
    const weekPct = targetWeeklyVolumeKg > 0 ? Math.min(999, Math.round((weekVolumeKg / targetWeeklyVolumeKg) * 100)) : 0;

    // 기존 안전 경보 연동
    const sleepGuard = evaluateSleepVolumeGuard(st, targetDate);
    const deloadNow = isDeloadWeek(targetDate);
    const prevDt = new Date(`${targetDate}T09:00:00`);
    prevDt.setDate(prevDt.getDate() - 1);
    const prevDateStr = fmtDateStr(prevDt);
    const prevRec = findDateRecGlobal(st, prevDateStr);
    const prevHc = prevRec?.actuals?.healthcare || prevRec?.healthcare || null;
    const prevProtRaw = Number(prevHc?.proteinG ?? prevHc?.protein ?? 0);
    const showProtWarn = Boolean(prevHc && Number.isFinite(prevProtRaw) && prevProtRaw > 0 && prevProtRaw < 120);

    const hasActiveSession = Boolean(wo.activeSession);
    const activeName = hasActiveSession ? String(wo.activeSession.routineName || "운동") : "";
    const hasCompletedToday = Boolean((histCntByDate[targetDate] || 0) > 0 || recWoByDate[targetDate]);
    const isRestDay = Array.isArray(wo.restDays) && wo.restDays.includes(targetDate);

    // Line 1: 현재 페이스
    let line1Tone = "neutral";
    let line1Text = "";
    const expectedRatio = Math.min(1, (dow + 1) / 7);
    if (sleepGuard.warn) {
      line1Tone = "crimson";
      line1Text = "피로 누적 구간 · 회복 우선 페이스";
    } else if (deloadNow) {
      line1Tone = "warn";
      line1Text = "디로딩 주간 · 컨디션 점검 페이스";
    } else if (config.n_21 === 0 && weekWorkouts === 0) {
      line1Tone = "neutral";
      line1Text = "최근 기록 없음 · 기본 리듬으로 시작";
    } else if (weekVolumeKg >= targetWeeklyVolumeKg || weekWorkouts >= targetWorkouts) {
      line1Tone = "ok";
      line1Text = `주간 흐름 순항 중 · 이번 주 ${weekWorkouts}회 누적`;
    } else if (targetWeeklyVolumeKg > 0 && (weekVolumeKg / targetWeeklyVolumeKg) >= expectedRatio * 0.85) {
      line1Tone = "ok";
      line1Text = `정상 페이스 유지 중 · 이번 주 ${weekWorkouts}회 진행`;
    } else {
      line1Tone = "warn";
      line1Text = `주간 페이스 여유 필요 · 이번 주 ${weekWorkouts}회 진행`;
    }

    // Line 2: 주간 목표 대비 편차
    let line2Tone = "neutral";
    let line2Text = "";
    if (weekVolumeKg >= targetWeeklyVolumeKg) {
      line2Tone = "ok";
      line2Text = `목표 달성 (${weekVolumeKg.toLocaleString()}kg · 초과 ${(weekVolumeKg - targetWeeklyVolumeKg).toLocaleString()}kg)`;
    } else if (weekVolumeKg > 0) {
      line2Tone = "neutral";
      line2Text = `목표까지 ${remainingVolKg.toLocaleString()}kg 남음 (${weekPct}% · 잔여 ${remainSessions}회)`;
    } else {
      line2Tone = "neutral";
      line2Text = `이번 주 시작 전 · 목표 ${targetWeeklyVolumeKg.toLocaleString()}kg (${targetWorkouts}회)`;
    }

    // Line 3: 오늘 권장 액션
    let line3Tone = "neutral";
    let line3Text = "";
    if (deloadNow) {
      line3Tone = "warn";
      line3Text = "평소보다 가벼운 중량으로 관절과 컨디션 점검";
    } else if (sleepGuard.warn) {
      line3Tone = "crimson";
      line3Text = "수면 회복 우선 · 오늘 운동 강도를 한 단계 낮춰 진행";
    } else if (showProtWarn) {
      line3Tone = "warn";
      line3Text = "단백질 보충 우선 · 식사마다 단백질 먼저 챙기기";
    } else if (hasActiveSession) {
      line3Tone = "crimson";
      line3Text = `진행 중인 ${activeName} 세션 이어서 마무리`;
    } else if (hasCompletedToday) {
      line3Tone = "ok";
      line3Text = "오늘 운동 완료 · 충분한 수분과 휴식으로 회복";
    } else if (isRestDay) {
      line3Tone = "neutral";
      line3Text = "휴식일 · 가벼운 스트레칭과 취침 리듬 유지";
    } else if (remainSessions > 0 && remainingVolKg > 0) {
      line3Tone = "crimson";
      line3Text = `오늘 1회 완료 시 목표 궤도 안착 (권장 ${Math.round(remainingVolKg / remainSessions).toLocaleString()}kg)`;
    } else {
      line3Tone = "ok";
      line3Text = "2027 1st Routine 흐름 유지 · 무리 없이 완주";
    }

    const lines = [
      { key: "pace", label: "현재 페이스", tone: line1Tone, text: line1Text },
      { key: "target", label: "주간 목표", tone: line2Tone, text: line2Text },
      { key: "action", label: "오늘 액션", tone: line3Tone, text: line3Text }
    ];

    return {
      tone: line1Tone,
      lines,
      config,
      weekVolumeKg,
      weekWorkouts,
      targetWeeklyVolumeKg,
      targetWorkouts
    };
  }

  function renderBioTwinLayer1Card(state, selectedDateStr) {
    const summary = buildBioTwinLayer1Summary(state, selectedDateStr);
    return `
      <section class="wo-biotwin-l1-card tabular" id="wo-biotwin-l1-card" aria-label="운동 상태 3줄 요약">
        ${summary.lines.map((ln) => `
          <div class="wo-bt-row">
            <span class="wo-bt-tag is-${escapeHtml(ln.tone)}">${escapeHtml(ln.label)}</span>
            <span class="wo-bt-text">${escapeHtml(ln.text)}</span>
          </div>
        `).join("")}
      </section>
    `;
  }

  // ── STAGE 1: 운동 홈 / 주간 캘린더 ─────────────────────────────────────────
  function renderHomeStage(state) {
    const wo = ensureWorkoutState(state);
    const todayStr = getTodayStr();
    if (!ui.selectedDate) ui.selectedDate = todayStr;

    const baseDate = parseDateLocal(todayStr);
    const sunday = new Date(baseDate);
    sunday.setDate(baseDate.getDate() - baseDate.getDay() + ui.weekOffset * 7);

    const historyByDate = {};
    wo.history.forEach((h) => {
      if (!historyByDate[h.date]) historyByDate[h.date] = [];
      historyByDate[h.date].push(h);
    });
    const restSet = new Set(wo.restDays || []);

    const daysHtml = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      const ds = fmtDateStr(d);
      const isToday = ds === todayStr;
      const isSelected = ds === ui.selectedDate;
      const hasWorkout = Boolean(historyByDate[ds] && historyByDate[ds].length);
      const isRest = restSet.has(ds);
      daysHtml.push(`
        <button type="button" class="wo-cal-day ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}" data-wo-cal-date="${ds}">
          <span class="wo-cal-dow">${DAY_LABELS[i]}</span>
          <span class="wo-cal-num tabular">${d.getDate()}</span>
          <span class="wo-cal-dot ${hasWorkout ? "is-done" : isRest ? "is-rest" : ""}"></span>
        </button>
      `);
    }

    const selRecords = historyByDate[ui.selectedDate] || [];
    const isSelRest = restSet.has(ui.selectedDate);
    const activeSess = wo.activeSession;
    const monthLabel = `${sunday.getFullYear()}.${String(sunday.getMonth() + 1).padStart(2, "0")}`;

    let centerHtml = "";
    if (activeSess) {
      const st = computeSessionStats(activeSess, false);
      centerHtml = `
        <div class="wo-home-card wo-active-banner">
          <div class="wo-badge-row">
            <span class="wo-pill wo-pill-blue">진행 중인 운동</span>
            <span class="wo-muted tabular">${fmtElapsed(activeSess)}</span>
          </div>
          <h3 class="wo-home-title">${escapeHtml(activeSess.routineName)}</h3>
          <div class="wo-muted tabular" style="margin-bottom:14px;">${activeSess.exercises.length}종목 · ${st.doneSets}/${st.totalSets}세트 완료 · ${st.totalVol.toLocaleString()} kg</div>
          <div class="wo-btn-row">
            <button type="button" class="wo-btn wo-btn-primary" id="wo-btn-resume-active">이어서 기록하기</button>
            <button type="button" class="wo-btn wo-btn-ghost" id="wo-btn-goto-overview">오버뷰 보기</button>
          </div>
        </div>
      `;
    } else if (selRecords.length) {
      centerHtml = selRecords.map((rec) => `
        <div class="wo-home-card wo-done-card" data-wo-open-summary="${rec.id}">
          <div class="wo-badge-row">
            <span class="wo-pill wo-pill-blue">운동 완료</span>
            <span class="wo-muted tabular">${fmtDurationText(rec.durationSec)}</span>
          </div>
          <h3 class="wo-home-title">${escapeHtml(rec.routineName)}</h3>
          <div class="wo-home-metrics tabular" style="grid-template-columns:repeat(2,1fr);">
            <div><span>총 볼륨</span><strong>${(rec.totalVolumeKg || 0).toLocaleString()} kg</strong></div>
            <div><span>종목 수</span><strong>${(rec.exercises || []).length}개</strong></div>
          </div>
          <div class="wo-muted" style="font-size:12px;margin-top:8px;">탭하여 요약 및 공유 카드 보기 →</div>
        </div>
      `).join("") + `
        <button type="button" class="wo-btn wo-btn-ghost" id="wo-btn-start-flow" style="width:100%;margin-top:10px;">+ 추가 운동 시작하기</button>
      `;
    } else {
      centerHtml = `
        <div class="wo-home-empty">
          <div class="wo-empty-date">${fmtKoreanDate(ui.selectedDate)}</div>
          <div class="wo-empty-title">${isSelRest ? "오늘은 회복·휴식일입니다" : "오늘의 운동을 시작해볼까요?"}</div>
          ${isSelRest ? `<div class="wo-empty-sub">충분한 수면과 영양으로 다음 세션을 준비하세요.</div>` : ""}
          <button type="button" class="wo-btn wo-btn-primary wo-btn-lg" id="wo-btn-start-flow">운동 시작하기</button>
          <button type="button" class="wo-btn wo-btn-text" id="wo-btn-toggle-rest">${isSelRest ? "휴식일 해제하기" : "하루 쉬어가기"}</button>
        </div>
      `;
    }

    const recentHtml = wo.history.slice(-6).reverse().map((h) => `
      <button type="button" class="wo-history-row" data-wo-open-summary="${h.id}">
        <div>
          <div class="wo-history-name">${escapeHtml(h.routineName)}</div>
          <div class="wo-muted tabular" style="font-size:12px;">${h.date} · ${(h.exercises || []).length}종목 · ${fmtDurationText(h.durationSec)}</div>
        </div>
        <div class="wo-history-vol tabular">${(h.totalVolumeKg || 0).toLocaleString()} kg</div>
      </button>
    `).join("");

    const soundOn = wo.soundEnabled !== false;
    const activePreset = getRestSoundPreset(state);
    const settingsPanelHtml = ui.showSettings ? `
      <div class="wo-home-card wo-settings-card">
        <div class="wo-badge-row" style="margin-bottom:8px;">
          <strong class="wo-settings-title">휴식 타이머 알림 설정</strong>
          <button type="button" class="wo-chip-btn ${soundOn ? "is-active" : ""}" id="wo-sound-toggle">알림음 ${soundOn ? "ON" : "OFF"}</button>
        </div>
        <div class="wo-sound-preset-bar" id="wo-sound-preset-bar">
          ${REST_SOUND_PRESETS.map((p) => `<button type="button" class="wo-preset-btn ${activePreset === p.id ? "is-active" : ""}" data-wo-sound-preset="${p.id}">${p.label}</button>`).join("")}
          <button type="button" class="wo-preset-btn" id="wo-sound-test-btn">테스트</button>
        </div>
        <div class="wo-muted" style="font-size:11.5px;margin:8px 0;">예비음(10·3·2·1초)은 화면 켜짐 전용 · 백그라운드 시 0초 종료 ntfy 1회 발송</div>
        <div class="wo-muted" style="font-size:11px;margin-bottom:8px;">ntfy 앱에서 구독한 개인 토픽명을 입력하세요. (예: <code>hspc-rest-myid</code>) 비워두면 포그라운드 알림음/진동만 동작합니다.</div>
        <div class="wo-ntfy-row">
          <input type="text" id="wo-ntfy-topic" class="wo-input" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-form-type="other" data-1p-ignore="true" value="${escapeHtml(wo.ntfyTopic || "")}" placeholder="개인 ntfy 토픽명" />
          <button type="button" class="wo-btn wo-btn-primary" id="wo-ntfy-save">저장</button>
          <button type="button" class="wo-btn wo-btn-ghost" id="wo-ntfy-test">테스트</button>
        </div>
        <div class="wo-muted" id="wo-ntfy-msg" style="font-size:11px;margin-top:6px;"></div>
      </div>
    ` : "";

    // v10.0 SSOT: MandalaRules.computeBestLiftWeightKg 공유 (실수행 bestWeightKg 기준, 워밍업/원암/불가리안/인클라인 제외)
    const mr = window.HSPC.MandalaRules;
    const toKpiObj = (liftKey, fallbackInclude, fallbackExclude) => {
      if (mr && typeof mr.computeBestLiftWeightKg === "function") {
        const res = mr.computeBestLiftWeightKg(state, liftKey);
        return {
          bestWeightKg: res.bestWeightKg || 0,
          bestSet: res.bestWeightKg > 0 ? `${res.bestWeightKg}kg × ${res.bestReps}` : "",
          matchedName: res.bestName || "",
          est1rm: res.est1rmKg || 0
        };
      }
      let bestSetW = 0;
      let bestSetR = 0;
      let bestSetEx = "";
      let bestEst1rm = 0;
      (wo.history || []).forEach((rec) => {
        (rec.exercises || []).forEach((ex) => {
          const nm = String(ex.name || "").toLowerCase().replace(/\s+/g, "");
          if (!fallbackInclude.some((kw) => nm.includes(kw))) return;
          if (fallbackExclude.some((kw) => nm.includes(kw))) return;
          (ex.sets || []).forEach((s) => {
            if (!s || s.done === false || s.isWarmup || String(s.setType || "").toUpperCase() === "W") return;
            const w = Number(s?.weightKg ?? s?.weight ?? 0);
            const r = Number(s?.reps ?? 0);
            if (w > 0 && r > 0) {
              if (w > bestSetW || (w === bestSetW && r > bestSetR)) {
                bestSetW = w;
                bestSetR = r;
                bestSetEx = ex.name || "";
              }
              if (r <= 10) {
                const est = Math.round(w * (1 + r / 30) * 10) / 10;
                if (est > bestEst1rm) bestEst1rm = est;
              }
            }
          });
        });
      });
      return { bestWeightKg: bestSetW, bestSet: bestSetW > 0 ? `${bestSetW}kg × ${bestSetR}` : "", matchedName: bestSetEx, est1rm: bestEst1rm };
    };
    const latPrimary = toKpiObj("latpulldown", ["latpulldown", "랫풀다운", "latpull"], ["onearm", "원암", "single", "싱글", "armpulldown", "암풀다운"]);
    const latFallback = (() => {
      let bestW = 0;
      let bestR = 0;
      let bestEx = "";
      (wo.history || []).forEach((rec) => {
        (rec.exercises || []).forEach((ex) => {
          const nm = String(ex.name || "").toLowerCase().replace(/\s+/g, "");
          const isLat = ["latpulldown", "랫풀다운", "latpull"].some((kw) => nm.includes(kw));
          const isOneArm = ["onearm", "원암", "single", "싱글"].some((kw) => nm.includes(kw));
          const isArmPull = ["armpulldown", "암풀다운"].some((kw) => nm.includes(kw));
          if (!isLat || !isOneArm || isArmPull) return;
          (ex.sets || []).forEach((s) => {
            if (!s || s.done === false || s.isWarmup || String(s.setType || "").toUpperCase() === "W") return;
            const w = Number(s?.weightKg ?? s?.weight ?? 0);
            const r = Number(s?.reps ?? 0);
            if (w > 0 && r > 0 && (w > bestW || (w === bestW && r > bestR))) {
              bestW = w;
              bestR = r;
              bestEx = ex.name || "";
            }
          });
        });
      });
      return bestW > 0 ? { bestWeightKg: bestW, bestSet: `${bestW}kg × ${bestR}`, matchedName: bestEx } : null;
    })();
    const benchBest = toKpiObj("bench", ["benchpress", "벤치프레스"], ["decline", "dumbbell", "덤벨", "디클라인"]);
    const squatBest = toKpiObj("squat", ["barbellsquat", "바벨스쿼트", "squat", "스쿼트"], ["bulgarian", "split", "불가리안", "스플릿", "goblet", "고블릿"]);
    const calcPct = (val, target) => (val > 0 ? Math.min(999, Math.round((val / target) * 100)) : 0);

    const selYM = String(ui.selectedDate || todayStr).slice(0, 7);
    let phaseText = "";
    let phaseClass = "is-hold";
    if (selYM <= "2026-12") {
      phaseText = "9th Routine 마무리";
      phaseClass = "is-neutral";
    } else {
      const cascadeMonth = state?.plans?.["2027"]?.cascade?.months?.[selYM] || [];
      const hcCard = Array.isArray(cascadeMonth) ? cascadeMonth.find((c) => c && c.div === "hc" && Number(c.pillarId) === 3) : null;
      const cardTitle = String(hcCard?.title || "");
      if (/push/i.test(cardTitle)) { phaseText = "Push 주기"; phaseClass = "is-push"; }
      else if (/recovery/i.test(cardTitle)) { phaseText = "Recovery 주기"; phaseClass = "is-recovery"; }
      else if (/hold/i.test(cardTitle)) { phaseText = "Hold 주기"; phaseClass = "is-hold"; }
      else {
        const mNum = Number(selYM.slice(5, 7)) || 1;
        if (mNum === 4 || mNum === 5 || mNum === 9) { phaseText = "Push 주기"; phaseClass = "is-push"; }
        else if (mNum === 1 || mNum === 6 || mNum === 10) { phaseText = "Hold 주기"; phaseClass = "is-hold"; }
        else { phaseText = "Recovery 주기"; phaseClass = "is-recovery"; }
      }
    }

    const findDateRec = (dateStr) => {
      if (Array.isArray(state?.dailyRecords)) {
        const hit = state.dailyRecords.find((r) => r && r.date === dateStr);
        if (hit) return hit;
      } else if (state?.dailyRecords && state.dailyRecords[dateStr]) {
        return state.dailyRecords[dateStr];
      }
      if (state?.partialRecords && state.partialRecords[dateStr]) return state.partialRecords[dateStr];
      if (state?.activeDraft && state.activeDraft.date === dateStr) return state.activeDraft;
      return null;
    };
    const selRec = findDateRec(ui.selectedDate);
    const prevDateObj = new Date(`${ui.selectedDate}T09:00:00`);
    prevDateObj.setDate(prevDateObj.getDate() - 1);
    const prevDateStr = `${prevDateObj.getFullYear()}-${String(prevDateObj.getMonth() + 1).padStart(2, "0")}-${String(prevDateObj.getDate()).padStart(2, "0")}`;
    const prevRec = findDateRec(prevDateStr);
    const prevHc = prevRec?.actuals?.healthcare || prevRec?.healthcare || null;
    const hasPrevDiet = Boolean(prevHc && Number(prevHc.proteinG ?? prevHc.protein ?? 0) > 0);
    const prevProtG = Math.round(Number(prevHc?.proteinG ?? prevHc?.protein ?? 0));
    const showProtWarn = hasPrevDiet && prevProtG < 120;

    // v10.1.2: 전일/당일 수면(<6h) 또는 규칙성(<45) → 볼륨 -15% 권고 배지 자동 연동
    const sleepGuard = evaluateSleepVolumeGuard(state, ui.selectedDate);
    const showSleepWarn = sleepGuard.warn;
    const deloadNow = isDeloadWeek(ui.selectedDate);

    const renderKpiItem = (label, data, targetKg, fallbackData) => {
      if (!data.bestSet && fallbackData && fallbackData.bestSet) {
        return `
          <div class="wo-kpi-item">
            <div class="wo-kpi-left">
              <span class="wo-kpi-name">${label}</span>
              <small class="wo-kpi-meta">원암 ${escapeHtml(fallbackData.bestSet)} · 양측 미기록</small>
            </div>
            <div class="wo-kpi-right">
              <div class="wo-kpi-main tabular"><strong>-</strong></div>
            </div>
          </div>
        `;
      }
      const subTag = data.matchedName && data.matchedName !== label ? ` <em class="wo-kpi-match">${escapeHtml(data.matchedName.replace(/\s*Press$/i, ""))}</em>` : "";
      const mainPct = calcPct(data.bestWeightKg || 0, targetKg);
      return `
        <div class="wo-kpi-item">
          <div class="wo-kpi-left">
            <span class="wo-kpi-name">${label}${subTag}</span>
            <small class="wo-kpi-meta">목표 ${targetKg}kg${data.est1rm > 0 ? ` · 추정 1RM ${data.est1rm}kg` : ""}</small>
          </div>
          <div class="wo-kpi-right">
            <div class="wo-kpi-main tabular">
              <strong>${data.bestSet || "-"}</strong>
              ${data.bestWeightKg > 0 ? `<span class="wo-kpi-pct">${mainPct}%</span>` : ""}
            </div>
          </div>
        </div>
      `;
    };

    const kpi2027Html = `
      <div class="wo-kpi-banner">
        <div class="wo-kpi-head">
          <span class="wo-kpi-title">2027 3대 중량 목표</span>
          <span class="wo-phase-pill ${phaseClass}">${phaseText}</span>
        </div>
        <div class="wo-kpi-grid tabular">
          ${renderKpiItem("랫풀다운", latPrimary, 120, latFallback)}
          ${renderKpiItem("벤치프레스", benchBest, 90, null)}
          ${renderKpiItem("스쿼트", squatBest, 130, null)}
        </div>
        ${showProtWarn ? `<div class="wo-prot-warn">전일 단백질 ${prevProtG}g (&lt;120g)</div>` : ""}
        ${showSleepWarn ? `<div class="wo-prot-warn is-sleep">${escapeHtml(sleepGuard.reason)} · 볼륨 -15% 권고</div>` : ""}
        ${deloadNow ? `<div class="wo-prot-warn is-sleep" style="background:#eff6ff;border-color:#bfdbfe;color:#1e40af;">2027-01-W1 디로딩 주간 (65~70%)</div>` : ""}
      </div>
    `;

    const bioTwinL1Html = renderBioTwinLayer1Card(state, ui.selectedDate);

    return `
      <div class="wo-stage">
        <div class="wo-topbar">
          <div class="wo-topbar-title">${monthLabel}</div>
          <div class="wo-topbar-actions">
            <button type="button" class="wo-icon-btn ${ui.showSettings ? "is-active" : ""}" id="wo-toggle-settings" title="휴식 알림(ntfy) 설정">⚙</button>
            <button type="button" class="wo-icon-btn" id="wo-cal-prev" title="이전 주">‹</button>
            <button type="button" class="wo-chip-btn" id="wo-cal-today">오늘</button>
            <button type="button" class="wo-icon-btn" id="wo-cal-next" title="다음 주">›</button>
          </div>
        </div>
        ${settingsPanelHtml}
        <div class="wo-cal-strip">${daysHtml.join("")}</div>
        ${bioTwinL1Html}
        ${kpi2027Html}
        <div class="wo-home-body">${centerHtml}</div>
        ${recentHtml ? `
          <div class="wo-section-head">최근 완료 기록</div>
          <div class="wo-history-stack">${recentHtml}</div>
        ` : ""}
      </div>
    `;
  }

  // ── STAGE 2 & 3: 루틴 선택 + 루틴 상세 바텀시트 ──────────────────────────────
  function renderRoutinesStage(state) {
    const wo = ensureWorkoutState(state);
    let bodyHtml = "";

    if (ui.routineTab === "mine") {
      bodyHtml = `
        <div class="wo-routine-list">
          ${wo.routines.map((rt) => {
            const parts = getUniqueBodyParts(rt.exercises).map((bp) => getBodyPartInfo(bp).ko);
            const usage = getRoutineUsageStats(wo, rt.name);
            const previewNames = rt.exercises.slice(0, 3).map((e) => e.name).join(" · ");
            const extraCnt = Math.max(0, rt.exercises.length - 3);
            return `
              <button type="button" class="wo-routine-card" data-wo-open-detail="${rt.id}">
                <div class="wo-routine-card-top">
                  <strong>${escapeHtml(rt.name)}</strong>
                  <span class="wo-pill">${rt.exercises.length}종목</span>
                </div>
                <div class="wo-routine-parts">${escapeHtml(parts.join(" · "))}</div>
                <div class="wo-routine-preview">${escapeHtml(previewNames)}${extraCnt > 0 ? ` 외 ${extraCnt}개` : ""}</div>
                <div class="wo-routine-meta tabular">
                  <span>누적 ${usage.count}회</span>
                  <span>${usage.lastDate ? `최근 ${usage.lastDate}` : "미수행"}</span>
                </div>
              </button>
            `;
          }).join("")}
        </div>
      `;
    } else if (ui.routineTab === "direct") {
      const partOptions = Object.keys(window.HSPC.WORKOUT_BODY_PARTS || {}).map((k) => {
        const info = getBodyPartInfo(k);
        return `<option value="${k}">${info.ko} (${k})</option>`;
      }).join("");
      const draftHtml = ui.directDraft.length
        ? ui.directDraft.map((d, idx) => `
            <div class="wo-direct-row">
              <div>
                <strong>${escapeHtml(d.name)}</strong>
                <div class="wo-muted" style="font-size:12px;">${getBodyPartInfo(d.bodyPart).ko} · ${d.setsCount}세트 · 휴식 ${d.defaultRestSec}초</div>
              </div>
              <button type="button" class="wo-trash-btn" data-wo-del-direct="${idx}" title="삭제">🗑</button>
            </div>
          `).join("")
        : `<div class="wo-muted" style="text-align:center;padding:20px 0;">종목을 추가한 뒤 오늘의 운동을 시작하세요.</div>`;

      bodyHtml = `
        <div class="wo-home-card">
          <div class="wo-field-grid">
            <input type="text" id="wo-direct-name" class="wo-input" placeholder="종목명 (예: 덤벨 숄더 프레스)" />
            <div class="wo-field-row-3">
              <select id="wo-direct-part" class="wo-input">${partOptions}</select>
              <input type="number" id="wo-direct-sets" class="wo-input" min="1" max="10" value="3" placeholder="세트" />
              <input type="number" id="wo-direct-rest" class="wo-input" min="30" max="300" step="15" value="60" placeholder="휴식(초)" />
            </div>
            <button type="button" class="wo-btn wo-btn-ghost" id="wo-btn-add-direct">+ 목록에 추가</button>
          </div>
          <div class="wo-direct-list">${draftHtml}</div>
          ${ui.directDraft.length ? `
            <div class="wo-btn-row" style="margin-top:12px;">
              <button type="button" class="wo-btn wo-btn-primary" id="wo-btn-start-direct" style="flex:1;">이 종목으로 시작 (${ui.directDraft.length})</button>
              <button type="button" class="wo-btn wo-btn-ghost" id="wo-btn-save-direct-routine">루틴 저장</button>
            </div>
          ` : ""}
        </div>
      `;
    } else {
      const hist = wo.history.slice().reverse();
      bodyHtml = hist.length
        ? `<div class="wo-history-stack">${hist.map((h) => `
            <button type="button" class="wo-history-row" data-wo-import-hist="${h.id}">
              <div>
                <div class="wo-history-name">${escapeHtml(h.routineName)}</div>
                <div class="wo-muted tabular" style="font-size:12px;">${h.date} · ${(h.exercises || []).length}종목 · ${fmtDurationText(h.durationSec)}</div>
              </div>
              <div style="text-align:right;">
                <div class="wo-history-vol tabular">${(h.totalVolumeKg || 0).toLocaleString()} kg</div>
                <span class="wo-pill wo-pill-blue" style="margin-top:4px;">불러오기</span>
              </div>
            </button>
          `).join("")}</div>`
        : `<div class="wo-home-empty"><div class="wo-empty-sub">아직 불러올 과거 운동 기록이 없습니다.</div></div>`;
    }

    // Stage 3: 루틴 상세 바텀시트
    let sheetHtml = "";
    if (ui.detailRoutineId) {
      const rt = wo.routines.find((r) => r.id === ui.detailRoutineId);
      if (rt) {
        const estTotal = estimateRoutineVolume(wo, rt);
        sheetHtml = `
          <div class="wo-sheet-backdrop" id="wo-sheet-backdrop">
            <div class="wo-sheet">
              <div class="wo-sheet-handle"></div>
              <div class="wo-sheet-head">
                <div>
                  <h3 class="wo-sheet-title">${escapeHtml(rt.name)}</h3>
                  <div class="wo-muted tabular" style="font-size:12px;">${rt.exercises.length}종목${estTotal > 0 ? ` · 예상 볼륨 ${estTotal.toLocaleString()} kg` : ""}</div>
                </div>
                <div class="wo-topbar-actions">
                  <button type="button" class="wo-chip-btn ${ui.detailEditMode ? "is-active" : ""}" id="wo-sheet-toggle-edit">${ui.detailEditMode ? "완료" : "편집"}</button>
                  <button type="button" class="wo-icon-btn" id="wo-sheet-close">✕</button>
                </div>
              </div>
              <div class="wo-sheet-list" id="wo-sheet-list">
                ${rt.exercises.map((ex, idx) => {
                  const bp = getBodyPartInfo(ex.bodyPart);
                  const prev = getLastExerciseRecord(wo, ex.name);
                  const setCnt = (ex.setTemplate || []).length;
                  const scheme = inferRepScheme(ex);
                  const isEditingThis = ui.detailEditMode && ui.editingExIdx === idx;
                  return `
                    <div class="wo-sheet-item-wrap">
                      <div class="wo-sheet-item ${ui.detailEditMode ? "is-editable" : ""}" data-wo-rt-ex-idx="${idx}">
                        ${ui.detailEditMode ? `<span class="wo-drag-grip" title="꾹 눌러 순서 변경">⋮⋮</span>` : ""}
                        <span class="wo-sheet-num tabular">${idx + 1}</span>
                        <span class="wo-part-badge" style="--bp-color:${bp.color};">${bp.short}</span>
                        <div class="wo-sheet-item-info" ${ui.detailEditMode ? `data-wo-edit-ex="${idx}"` : ""}>
                          <div class="wo-sheet-item-name">${escapeHtml(ex.name)}</div>
                          <div class="wo-muted tabular" style="font-size:12px;">${bp.ko} · ${setCnt}세트 · ${scheme}${prev && prev.totalVol > 0 ? ` · 목표 ${Math.round(prev.totalVol).toLocaleString()} kg` : ""}</div>
                        </div>
                        ${ui.detailEditMode ? `<button type="button" class="wo-trash-btn" data-wo-del-rt-ex="${idx}" title="종목 삭제">🗑</button>` : ""}
                      </div>
                      ${isEditingThis ? `
                        <div class="wo-inline-ex-form" data-wo-inline-edit="${idx}">
                          <div class="wo-form-grid-2">
                            <select id="wo-ed-part" class="wo-input">${renderPartOptions(ex.bodyPart)}</select>
                            <input type="number" id="wo-ed-sets" class="wo-input tabular" min="1" max="10" value="${setCnt}" placeholder="세트 수" />
                          </div>
                          <input type="text" id="wo-ed-name" class="wo-input" value="${escapeHtml(ex.name)}" placeholder="운동명" />
                          <div class="wo-form-scheme-row">
                            <span class="wo-muted" style="font-size:12px;">수행방식</span>
                            ${renderSchemePills("wo-ed", scheme)}
                          </div>
                          <div class="wo-btn-row" style="justify-content:flex-end;">
                            <button type="button" class="wo-btn wo-btn-ghost" id="wo-ed-cancel">취소</button>
                            <button type="button" class="wo-btn wo-btn-primary" id="wo-ed-save">적용</button>
                          </div>
                        </div>
                      ` : ""}
                    </div>
                  `;
                }).join("")}
                ${ui.detailEditMode ? (ui.addingSheetEx ? `
                  <div class="wo-inline-ex-form" style="margin-top:8px;">
                    <div style="font-size:12.5px;font-weight:700;margin-bottom:4px;">새 종목 추가</div>
                    <div class="wo-form-grid-2">
                      <select id="wo-add-part" class="wo-input">${renderPartOptions("Back")}</select>
                      <input type="number" id="wo-add-sets" class="wo-input tabular" min="1" max="10" value="3" placeholder="세트 수" />
                    </div>
                    <input type="text" id="wo-add-name" class="wo-input" placeholder="운동명" />
                    <div class="wo-form-scheme-row">
                      <span class="wo-muted" style="font-size:12px;">수행방식</span>
                      ${renderSchemePills("wo-add", "8-10")}
                    </div>
                    <div class="wo-btn-row" style="justify-content:flex-end;">
                      <button type="button" class="wo-btn wo-btn-ghost" id="wo-add-cancel">취소</button>
                      <button type="button" class="wo-btn wo-btn-primary" id="wo-add-confirm">추가</button>
                    </div>
                  </div>
                ` : `<button type="button" class="wo-btn wo-btn-ghost" id="wo-sheet-add-ex" style="width:100%;margin-top:8px;">+ 루틴에 종목 추가</button>`) : ""}
              </div>
              <div class="wo-sheet-footer">
                <button type="button" class="wo-btn wo-btn-primary wo-btn-lg" id="wo-sheet-start" style="width:100%;">운동 시작하기</button>
              </div>
            </div>
          </div>
        `;
      }
    }

    return `
      <div class="wo-stage">
        <div class="wo-topbar">
          <button type="button" class="wo-icon-btn" id="wo-back-home">‹</button>
          <div class="wo-topbar-title">루틴 선택</div>
          <span style="width:34px;"></span>
        </div>
        <div class="wo-seg-tabs">
          <button type="button" class="wo-seg-tab ${ui.routineTab === "direct" ? "is-active" : ""}" data-wo-rtab="direct">직접 추가</button>
          <button type="button" class="wo-seg-tab ${ui.routineTab === "mine" ? "is-active" : ""}" data-wo-rtab="mine">내 루틴</button>
          <button type="button" class="wo-seg-tab ${ui.routineTab === "import" ? "is-active" : ""}" data-wo-rtab="import">불러오기</button>
        </div>
        ${bodyHtml}
        ${sheetHtml}
      </div>
    `;
  }

  // ── STAGE 4: 오늘의 운동 오버뷰 ────────────────────────────────────────────
  function renderOverviewStage(state) {
    const wo = ensureWorkoutState(state);
    const sess = wo.activeSession;
    if (!sess) {
      ui.stage = "home";
      return renderHomeStage(state);
    }
    const plannedStats = computeSessionStats(sess, true);
    const doneStats = computeSessionStats(sess, false);
    const displayVol = doneStats.doneSets > 0 ? doneStats.totalVol : plannedStats.totalVol;
    const parts = getUniqueBodyParts(sess.exercises);
    const sleepGuard = evaluateSleepVolumeGuard(state, sess.date || ui.selectedDate);
    const deloadNow = isDeloadWeek(sess.date || ui.selectedDate);
    const curScale = Number(sess.scaleFactor || 1);

    return `
      <div class="wo-stage wo-has-sticky-bar">
        <div class="wo-topbar">
          <button type="button" class="wo-icon-btn" id="wo-ov-back">‹</button>
          <div class="wo-topbar-title">${escapeHtml(sess.routineName)} 오버뷰</div>
          <button type="button" class="wo-chip-btn wo-chip-danger" id="wo-ov-cancel">취소</button>
        </div>

        <div class="wo-ov-hero">
          <div class="wo-ov-vol-label">${doneStats.doneSets > 0 ? "현재 완료 볼륨" : "예상 총 볼륨"}${sess.scaleLabel ? ` · ${escapeHtml(sess.scaleLabel)}` : ""}</div>
          <div class="wo-ov-vol-val tabular">${displayVol.toLocaleString()} <span>kg</span></div>
          <div class="wo-muted tabular" style="font-size:12px;margin-top:4px;">${doneStats.doneSets}/${doneStats.totalSets}세트 완료</div>
          ${sleepGuard.warn ? `<div class="wo-prot-warn is-sleep" style="margin-top:8px;">${escapeHtml(sleepGuard.reason)} · 볼륨 -15% 권고</div>` : ""}
          <div class="wo-scale-bar">
            <button type="button" class="wo-scale-btn ${Math.abs(curScale - 0.675) < 0.01 ? "is-active" : (deloadNow ? "is-warn" : "")}" id="wo-btn-deload-675">디로딩 67.5%</button>
            <button type="button" class="wo-scale-btn ${Math.abs(curScale - 0.85) < 0.01 ? "is-active" : (sleepGuard.warn ? "is-warn" : "")}" id="wo-btn-sleep-85">수면 -15%</button>
            ${Math.abs(curScale - 1) > 0.001 ? `<button type="button" class="wo-scale-btn" id="wo-btn-scale-reset">원복</button>` : ""}
          </div>
          <div class="wo-part-tags">
            ${parts.map((bp) => {
              const info = getBodyPartInfo(bp);
              return `<span class="wo-part-tag" style="--bp-color:${info.color};">${info.ko}</span>`;
            }).join("")}
          </div>
        </div>

        <div class="wo-section-head-row">
          <span>종목 리스트 (${sess.exercises.length}개)</span>
          <button type="button" class="wo-chip-btn" id="wo-ov-add-ex">${ui.addingOverviewEx ? "닫기" : "+ 종목 추가"}</button>
        </div>
        ${ui.addingOverviewEx ? `
          <div class="wo-inline-ex-form" style="margin-bottom:10px;">
            <div class="wo-form-grid-2">
              <select id="wo-ov-part" class="wo-input">${renderPartOptions("Back")}</select>
              <input type="number" id="wo-ov-sets" class="wo-input tabular" min="1" max="10" value="3" placeholder="세트 수" />
            </div>
            <input type="text" id="wo-ov-name" class="wo-input" placeholder="운동명" />
            <div class="wo-form-scheme-row">
              <span class="wo-muted" style="font-size:12px;">수행방식</span>
              ${renderSchemePills("wo-ov", "8-10")}
            </div>
            <div class="wo-btn-row" style="justify-content:flex-end;">
              <button type="button" class="wo-btn wo-btn-ghost" id="wo-ov-add-cancel">취소</button>
              <button type="button" class="wo-btn wo-btn-primary" id="wo-ov-add-confirm">추가</button>
            </div>
          </div>
        ` : ""}

        <div class="wo-ov-list">
          ${sess.exercises.map((ex, idx) => {
            const bp = getBodyPartInfo(ex.bodyPart);
            const firstSet = ex.sets[0] || { weightKg: 0, reps: 0 };
            const doneCnt = ex.sets.filter((s) => s.done).length;
            const summaryLine = firstSet.weightKg > 0 && firstSet.reps > 0
              ? `${ex.sets.length}세트 × ${firstSet.weightKg}kg × ${firstSet.reps}회`
              : `${ex.sets.length}세트 (${bp.ko})`;
            return `
              <div class="wo-ov-card ${doneCnt === ex.sets.length && ex.sets.length > 0 ? "is-all-done" : ""}">
                <button type="button" class="wo-ov-card-main" data-wo-jump-ex="${idx}">
                  <span class="wo-part-badge" style="--bp-color:${bp.color};">${bp.short}</span>
                  <div class="wo-ov-card-info">
                    <div class="wo-ov-card-name">${idx + 1}. ${escapeHtml(ex.name)}</div>
                    <div class="wo-muted tabular" style="font-size:12px;">${summaryLine} · 완료 ${doneCnt}/${ex.sets.length}</div>
                  </div>
                </button>
                <button type="button" class="wo-trash-btn" data-wo-ov-del="${idx}" title="종목 삭제">🗑</button>
              </div>
            `;
          }).join("")}
        </div>

        <div class="wo-sticky-cta">
          <button type="button" class="wo-btn wo-btn-primary wo-btn-lg" id="wo-ov-start" style="width:100%;">
            ${sess.status === "running" || doneStats.doneSets > 0 ? "운동 이어하기 ▶" : "운동 시작"}
          </button>
        </div>
      </div>
    `;
  }

  // ── STAGE 5: 실시간 세트 기록 & 타이머 화면 ──────────────────────────────────
  function renderActiveStage(state) {
    const wo = ensureWorkoutState(state);
    const sess = wo.activeSession;
    if (!sess || !sess.exercises.length) {
      ui.stage = "overview";
      return renderOverviewStage(state);
    }
    if (ui.activeExIdx >= sess.exercises.length) ui.activeExIdx = sess.exercises.length - 1;
    if (ui.activeExIdx < 0) ui.activeExIdx = 0;

    const ex = sess.exercises[ui.activeExIdx];
    const bp = getBodyPartInfo(ex.bodyPart);
    const curDoneVol = Math.round(calcExerciseVolume(ex, true));
    const curInputVol = Math.round(calcExerciseVolume(ex, false));
    const displayVol = curDoneVol > 0 ? curDoneVol : curInputVol;
    const prevVol = Number(ex.prevTotalVol) || 0;
    const delta = prevVol > 0 ? displayVol - prevVol : null;
    const deltaHtml = delta === null
      ? `<span class="wo-delta-badge is-neutral">첫 기록</span>`
      : delta >= 0
        ? `<span class="wo-delta-badge is-up tabular">+${delta.toLocaleString()}kg</span>`
        : `<span class="wo-delta-badge is-down tabular">${delta.toLocaleString()}kg</span>`;

    const nextUndoneIdx = ex.sets.findIndex((s) => !s.done);
    const allDoneEx = nextUndoneIdx === -1;
    const isLastEx = ui.activeExIdx === sess.exercises.length - 1;
    const allSessionDone = sess.exercises.every((e) => e.sets.length > 0 && e.sets.every((s) => s.done));

    const timerText = sess.status === "ready"
      ? "운동 시작 전"
      : sess.status === "paused"
        ? `⏸ ${fmtElapsed(sess)}`
        : `▶ ${fmtElapsed(sess)}`;

    const segBarHtml = sess.exercises.map((item, idx) => {
      const done = item.sets.length > 0 && item.sets.every((s) => s.done);
      return `<button type="button" class="wo-seg-bar-item ${idx === ui.activeExIdx ? "is-current" : ""} ${done ? "is-done" : ""}" data-wo-sel-ex="${idx}" title="${idx + 1}. ${escapeHtml(item.name)}"></button>`;
    }).join("");

    const histFallback = getLastExerciseRecord(wo, ex.name);
    const setsHtml = ex.sets.map((s, sIdx) => {
      const isCurrentRow = sIdx === nextUndoneIdx;
      const setTypeUpper = String(s.setType || "").toUpperCase();
      const typeChip = setTypeUpper === "TOP"
        ? `<span class="wo-type-badge is-top">TOP</span>`
        : (setTypeUpper === "BO" ? `<span class="wo-type-badge is-bo">BO</span>` : "");
      const setLabel = `${sIdx + 1}`;
      const fbSet = histFallback && histFallback.sets && histFallback.sets[sIdx] ? histFallback.sets[sIdx] : null;
      const prevW = Number(s.prevWeightKg || (fbSet ? fbSet.weightKg : 0) || 0);
      const prevR = Number(s.prevReps || (fbSet ? fbSet.reps : 0) || 0);
      const ghostTxt = (prevW > 0 && prevR > 0) ? `${prevW}×${prevR}` : "";
      return `
        <div class="wo-set-row ${isCurrentRow ? "is-current-set" : ""} ${s.done ? "is-done-set" : ""}">
          <span class="wo-set-col-idx tabular" title="${escapeHtml(s.targetReps || "")}">${setLabel}${typeChip}${ghostTxt ? `<small class="wo-ghost-prev">${ghostTxt}</small>` : ""}</span>
          <input type="text" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-form-type="other" data-1p-ignore="true" class="wo-set-input wo-num-input tabular" data-wo-kg="${sIdx}" value="${s.weightKg || ""}" placeholder="${prevW > 0 ? String(prevW) : "kg"}" />
          <input type="text" inputmode="numeric" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-form-type="other" data-1p-ignore="true" class="wo-set-input wo-num-input tabular" data-wo-reps="${sIdx}" value="${s.reps || ""}" placeholder="${prevR > 0 ? String(prevR) : "회"}" />
          <button type="button" class="wo-check-btn ${s.done ? "is-checked" : ""}" data-wo-toggle-set="${sIdx}" title="세트 완료">✓</button>
          <button type="button" class="wo-trash-btn" data-wo-del-set="${sIdx}" title="세트 삭제">🗑</button>
        </div>
      `;
    }).join("");

    const bottomBarHtml = restTimer.active
      ? `
        <div class="wo-rest-overlay">
          <div class="wo-rest-progress-track"><div class="wo-rest-progress-fill" id="wo-rest-progress-fill" style="width:${Math.max(0, Math.min(100, (restTimer.remainingSec / Math.max(1, restTimer.totalSec)) * 100))}%;"></div></div>
          <div class="wo-rest-controls">
            <button type="button" class="wo-btn wo-btn-ghost wo-rest-adj" id="wo-rest-minus">-10초</button>
            <div class="wo-rest-clock-box">
              <span class="wo-muted" style="font-size:11px;">휴식 타이머</span>
              <strong id="wo-rest-countdown" class="tabular">${fmtClockMMSS(restTimer.remainingSec)}</strong>
            </div>
            <button type="button" class="wo-btn wo-btn-ghost wo-rest-adj" id="wo-rest-plus">+10초</button>
            <button type="button" class="wo-btn wo-btn-primary" id="wo-rest-skip">건너뛰기</button>
          </div>
        </div>
      `
      : `
        <div class="wo-active-bottom-row">
          <button type="button" class="wo-btn wo-btn-ghost wo-all-done-btn" id="wo-btn-complete-all-ex" title="현재 종목 전체 세트 완료">✓✓</button>
          ${allDoneEx
            ? `<button type="button" class="wo-btn wo-btn-primary wo-btn-lg" id="${allSessionDone || isLastEx ? "wo-btn-finish-now" : "wo-btn-next-ex"}" style="flex:1;">
                 ${allSessionDone || isLastEx ? "운동 완료 및 저장" : `다음 종목 (${ui.activeExIdx + 2}/${sess.exercises.length}) →`}
               </button>`
            : `<button type="button" class="wo-btn wo-btn-primary wo-btn-lg" id="wo-btn-complete-next-set" style="flex:1;">
                 ${nextUndoneIdx + 1}세트 완료
               </button>`
          }
        </div>
      `;

    return `
      <div class="wo-stage wo-has-sticky-bar">
        <div class="wo-topbar">
          <button type="button" class="wo-icon-btn" id="wo-act-back" title="오버뷰로">‹</button>
          <button type="button" class="wo-timer-pill tabular ${sess.status === "running" ? "is-running" : ""}" id="wo-active-elapsed">${timerText}</button>
          <button type="button" class="wo-chip-btn wo-chip-blue" id="wo-act-finish">종료</button>
        </div>

        <div class="wo-seg-bar">${segBarHtml}</div>

        <div class="wo-ex-header">
          <div class="wo-ex-title-row">
            <span class="wo-part-badge" style="--bp-color:${bp.color};">${bp.short}</span>
            <div style="flex:1;min-width:0;">
              <div class="wo-ex-name">${ui.activeExIdx + 1}. ${escapeHtml(ex.name)}</div>
              <div class="wo-ex-sub">
                <span>${bp.ko}</span>
                <span class="tabular">휴식 ${ex.restSec}초</span>
              </div>
            </div>
          </div>
          <div class="wo-ex-vol-strip">
            <span class="tabular">종목 볼륨 <strong>${displayVol.toLocaleString()}kg</strong></span>
            ${deltaHtml}
          </div>
        </div>

        <div class="wo-util-bar">
          <div class="wo-rest-presets">
            ${[60, 90, 120, 150].map((sec) => `<button type="button" class="wo-preset-btn ${ex.restSec === sec ? "is-active" : ""}" data-wo-rest-preset="${sec}">${sec}s</button>`).join("")}
          </div>
          <div class="wo-ex-nav-btns">
            <button type="button" class="wo-chip-btn" id="wo-prev-ex" ${ui.activeExIdx === 0 ? "disabled" : ""}>‹ 이전</button>
            <button type="button" class="wo-chip-btn" id="wo-next-ex" ${isLastEx ? "disabled" : ""}>다음 ›</button>
          </div>
        </div>

        <div class="wo-same-val-bar">
          <button type="button" class="wo-switch-row ${wo.syncSameValueSets !== false ? "is-on" : ""}" id="wo-toggle-same-val" role="switch" aria-checked="${wo.syncSameValueSets !== false}">
            <span>같은 값 세트 함께 바꾸기</span>
            <span class="wo-switch-track"><span class="wo-switch-thumb"></span></span>
          </button>
        </div>

        <div class="wo-set-table">
          <div class="wo-set-head">
            <span>세트</span>
            <span>kg</span>
            <span>회</span>
            <span>완료</span>
            <span>삭제</span>
          </div>
          ${setsHtml}
          <button type="button" class="wo-btn wo-btn-ghost wo-add-set-btn" id="wo-btn-add-set">+ 세트추가</button>
        </div>

        <div class="wo-memo-box">
          ${ex.prevDate ? `<div class="wo-muted" style="font-size:11.5px;margin-bottom:6px;">직전 기록 (${ex.prevDate}) · ${prevVol.toLocaleString()}kg${ex.prevMemo ? ` · "${escapeHtml(ex.prevMemo)}"` : ""}</div>` : ""}
          <input type="text" class="wo-input" id="wo-ex-memo" value="${escapeHtml(ex.memo || "")}" placeholder="종목 메모" />
        </div>

        <div class="wo-sticky-cta">${bottomBarHtml}</div>
      </div>
    `;
  }

  // ── STAGE 6: 운동 요약 & 공유 카드 ─────────────────────────────────────────
  function renderSummaryStage(state) {
    const wo = ensureWorkoutState(state);
    const rec = wo.history.find((h) => h.id === ui.summaryRecordId) || wo.history[wo.history.length - 1];
    if (!rec) {
      ui.stage = "home";
      return renderHomeStage(state);
    }
    const hspcValue = Math.round((rec.totalVolumeKg || 0) * HSPC_WON_PER_KG);
    const exList = (rec.exercises || []).filter((ex) => (ex.sets || []).some((s) => Boolean(s.done)));
    const topEx = exList.slice(0, 6);
    const extraCnt = Math.max(0, exList.length - topEx.length);

    return `
      <div class="wo-stage">
        <div class="wo-topbar">
          <button type="button" class="wo-icon-btn" id="wo-sum-home">‹</button>
          <div class="wo-topbar-title">운동 요약</div>
          <button type="button" class="wo-chip-btn ${ui.summaryEditMode ? "is-active" : ""}" id="wo-sum-toggle-edit">${ui.summaryEditMode ? "저장" : "편집"}</button>
        </div>

        <div class="wo-home-card">
          <div class="wo-muted" style="font-size:12.5px;">${fmtKoreanDate(rec.date)}</div>
          ${ui.summaryEditMode
            ? `<input type="text" class="wo-input" id="wo-sum-edit-name" value="${escapeHtml(rec.routineName)}" style="margin:6px 0;" />`
            : `<h2 class="wo-summary-title">${escapeHtml(rec.routineName)}</h2>`
          }
          <div class="wo-sum-kpi-grid tabular" style="grid-template-columns:repeat(3,1fr);">
            <div class="wo-sum-kpi">
              <span>운동 시간</span>
              ${(ui.summaryDurationEdit || ui.summaryEditMode)
                ? `<div class="wo-dur-edit-row">
                     <input type="number" id="wo-sum-duration-min" class="wo-input wo-dur-in tabular" min="1" max="600" inputmode="numeric" value="${Math.max(1, Math.round((rec.durationSec || 60) / 60))}" />
                     <button type="button" class="wo-btn wo-btn-primary wo-dur-save-btn" id="wo-sum-duration-save">저장</button>
                   </div>`
                : `<button type="button" class="wo-sum-kpi-btn" id="wo-sum-edit-duration" title="탭하여 운동 시간(분) 수정">
                     <strong>${fmtDurationText(rec.durationSec)}</strong><span class="wo-edit-ico">✎</span>
                   </button>`
              }
            </div>
            <div class="wo-sum-kpi"><span>운동 개수</span><strong>${exList.length}종목</strong></div>
            <div class="wo-sum-kpi"><span>전체 볼륨</span><strong>${(rec.totalVolumeKg || 0).toLocaleString()} kg</strong></div>
          </div>
          <textarea id="wo-sum-memo" class="wo-input" rows="2" placeholder="오늘 운동 총평 메모..." style="margin-top:10px;resize:vertical;">${escapeHtml(rec.memo || "")}</textarea>
        </div>

        <div class="wo-section-head">공유용 요약 카드</div>
        <div class="wo-share-card">
          <div class="wo-share-head">
            <span class="wo-share-brand">WORKOUT</span>
            <span class="wo-muted tabular">${rec.date}</span>
          </div>
          <div class="wo-share-title">${escapeHtml(rec.routineName)}</div>
          <div class="wo-share-stats tabular">
            <span>⏱ ${fmtDurationText(rec.durationSec)}</span>
            <span>🏋 ${(rec.totalVolumeKg || 0).toLocaleString()} kg</span>
            <span>📋 ${exList.length}종목</span>
          </div>
          <div class="wo-share-list">
            ${topEx.map((ex) => {
              const doneSets = (ex.sets || []).filter((s) => Boolean(s.done));
              const vol = Math.round(calcExerciseVolume(ex, true));
              return `<div class="wo-share-row"><span>${escapeHtml(ex.name)}</span><span class="tabular wo-muted">${doneSets.length}세트 · ${vol.toLocaleString()}kg</span></div>`;
            }).join("")}
            ${extraCnt > 0 ? `<div class="wo-muted" style="font-size:12px;margin-top:4px;">외 ${extraCnt}개 종목</div>` : ""}
          </div>
        </div>

        <div class="wo-btn-row" style="margin-top:12px;">
          <button type="button" class="wo-btn wo-btn-ghost" id="wo-btn-copy-share" style="flex:1;">요약 텍스트 복사</button>
          <button type="button" class="wo-btn wo-btn-primary" id="wo-btn-sum-done" style="flex:1;">홈으로</button>
        </div>
      </div>
    `;
  }

  function bindStageEvents(root, state) {
    const wo = ensureWorkoutState(state);

    // Stage 1: Home
    root.querySelectorAll("[data-wo-cal-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.selectedDate = btn.dataset.woCalDate;
        render(state);
      });
    });
    const toggleSettingsBtn = $("wo-toggle-settings");
    if (toggleSettingsBtn) {
      toggleSettingsBtn.addEventListener("click", () => { ui.showSettings = !ui.showSettings; render(state); });
    }
    const soundToggleBtn = $("wo-sound-toggle");
    if (soundToggleBtn) {
      soundToggleBtn.addEventListener("click", () => {
        wo.soundEnabled = wo.soundEnabled === false ? true : false;
        hooks.onMutate();
        if (wo.soundEnabled) {
          unlockAudioContext();
          playRestCue("count");
        }
        render(state);
      });
    }
    root.querySelectorAll("[data-wo-sound-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setRestSoundPreset(btn.dataset.woSoundPreset, state);
        unlockAudioContext();
        playRestCue("done");
        render(state);
      });
    });
    const soundTestBtn = $("wo-sound-test-btn");
    if (soundTestBtn) {
      soundTestBtn.addEventListener("click", () => {
        unlockAudioContext();
        playRestCue("done");
      });
    }
    const ntfySaveBtn = $("wo-ntfy-save");
    if (ntfySaveBtn) {
      ntfySaveBtn.addEventListener("click", () => {
        const clean = sanitizeNtfyTopic($("wo-ntfy-topic")?.value || "");
        wo.ntfyTopic = clean;
        if ($("wo-ntfy-topic")) $("wo-ntfy-topic").value = clean;
        hooks.onMutate();
        if ($("wo-ntfy-msg")) {
          $("wo-ntfy-msg").textContent = clean ? `저장됨: https://ntfy.sh/${clean}` : "토픽이 비워졌습니다 (포그라운드 알림만 사용).";
        }
      });
    }
    const ntfyTestBtn = $("wo-ntfy-test");
    if (ntfyTestBtn) {
      ntfyTestBtn.addEventListener("click", () => {
        const clean = sanitizeNtfyTopic($("wo-ntfy-topic")?.value || wo.ntfyTopic || "");
        if (!clean) {
          if ($("wo-ntfy-msg")) $("wo-ntfy-msg").textContent = "먼저 ntfy 토픽명을 입력하세요.";
          return;
        }
        wo.ntfyTopic = clean;
        hooks.onMutate();
        unlockAudioContext();
        playRestBeep();
        fetch(`https://ntfy.sh/${encodeURIComponent(clean)}`, {
          method: "POST",
          headers: { "Title": "Workout Push Test", "Priority": "default", "Tags": "stopwatch" },
          body: "HSPC 운동 휴식 알림 테스트 푸시입니다."
        })
          .then((r) => {
            if ($("wo-ntfy-msg")) $("wo-ntfy-msg").textContent = r.ok ? "테스트 푸시 발송 완료!" : `발송 실패 (HTTP ${r.status})`;
          })
          .catch(() => {
            if ($("wo-ntfy-msg")) $("wo-ntfy-msg").textContent = "네트워크 오류 — 오프라인 또는 차단됨.";
          });
      });
    }

    const prevW = $("wo-cal-prev");
    const nextW = $("wo-cal-next");
    const todayW = $("wo-cal-today");
    if (prevW) prevW.addEventListener("click", () => { ui.weekOffset -= 1; render(state); });
    if (nextW) nextW.addEventListener("click", () => { ui.weekOffset += 1; render(state); });
    if (todayW) todayW.addEventListener("click", () => { ui.weekOffset = 0; ui.selectedDate = getTodayStr(); render(state); });

    const startFlow = $("wo-btn-start-flow");
    if (startFlow) startFlow.addEventListener("click", () => { ui.stage = "routines"; ui.routineTab = "mine"; render(state); });

    const toggleRest = $("wo-btn-toggle-rest");
    if (toggleRest) {
      toggleRest.addEventListener("click", () => {
        const idx = wo.restDays.indexOf(ui.selectedDate);
        if (idx >= 0) wo.restDays.splice(idx, 1);
        else wo.restDays.push(ui.selectedDate);
        hooks.onMutate();
        render(state);
      });
    }
    const resumeBtn = $("wo-btn-resume-active");
    if (resumeBtn) resumeBtn.addEventListener("click", () => { ui.stage = "active"; render(state); });
    const gotoOv = $("wo-btn-goto-overview");
    if (gotoOv) gotoOv.addEventListener("click", () => { ui.stage = "overview"; render(state); });

    root.querySelectorAll("[data-wo-open-summary]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.summaryRecordId = btn.dataset.woOpenSummary;
        ui.summaryEditMode = false;
        ui.summaryDurationEdit = false;
        ui.stage = "summary";
        render(state);
      });
    });

    // Stage 2 & 3: Routines & Sheet
    const backHome = $("wo-back-home");
    if (backHome) backHome.addEventListener("click", () => { ui.detailRoutineId = null; ui.stage = "home"; render(state); });

    root.querySelectorAll("[data-wo-rtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.routineTab = btn.dataset.woRtab;
        render(state);
      });
    });
    root.querySelectorAll("[data-wo-open-detail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.detailRoutineId = btn.dataset.woOpenDetail;
        ui.detailEditMode = false;
        render(state);
      });
    });
    const sheetClose = $("wo-sheet-close");
    if (sheetClose) sheetClose.addEventListener("click", () => { ui.detailRoutineId = null; ui.detailEditMode = false; ui.editingExIdx = null; ui.addingSheetEx = false; render(state); });
    const sheetBg = $("wo-sheet-backdrop");
    if (sheetBg) {
      sheetBg.addEventListener("click", (e) => {
        if (e.target === sheetBg) { ui.detailRoutineId = null; ui.detailEditMode = false; ui.editingExIdx = null; ui.addingSheetEx = false; render(state); }
      });
    }
    const sheetEdit = $("wo-sheet-toggle-edit");
    if (sheetEdit) sheetEdit.addEventListener("click", () => { ui.detailEditMode = !ui.detailEditMode; ui.editingExIdx = null; ui.addingSheetEx = false; render(state); });
    const sheetStart = $("wo-sheet-start");
    if (sheetStart && ui.detailRoutineId) {
      sheetStart.addEventListener("click", () => startSessionFromRoutine(state, ui.detailRoutineId));
    }

    // 수행방식 3단 세그먼트(Top / 8-10 / 12-15) 공용 바인딩
    root.querySelectorAll("[data-scheme-group]").forEach((grp) => {
      const prefix = grp.dataset.schemeGroup;
      const hidden = $(`${prefix}-scheme`);
      grp.querySelectorAll("[data-scheme-val]").forEach((btn) => {
        btn.addEventListener("click", () => {
          grp.querySelectorAll("[data-scheme-val]").forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          if (hidden) hidden.value = btn.dataset.schemeVal;
        });
      });
    });

    // 루틴 편집: 종목 삭제 / 클릭 인라인 편집 / 4필드 추가
    root.querySelectorAll("[data-wo-del-rt-ex]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const rt = wo.routines.find((r) => r.id === ui.detailRoutineId);
        if (!rt) return;
        const idx = Number(btn.dataset.woDelRtEx);
        rt.exercises.splice(idx, 1);
        if (ui.editingExIdx === idx) ui.editingExIdx = null;
        hooks.onMutate();
        render(state);
      });
    });
    if (ui.detailEditMode) {
      root.querySelectorAll("[data-wo-edit-ex]").forEach((infoEl) => {
        infoEl.addEventListener("click", () => {
          if (root._justReordered) return;
          const idx = Number(infoEl.dataset.woEditEx);
          ui.editingExIdx = ui.editingExIdx === idx ? null : idx;
          ui.addingSheetEx = false;
          render(state);
        });
      });

      const edCancel = $("wo-ed-cancel");
      const edSave = $("wo-ed-save");
      if (edCancel) edCancel.addEventListener("click", () => { ui.editingExIdx = null; render(state); });
      if (edSave && ui.editingExIdx !== null) {
        edSave.addEventListener("click", () => {
          const rt = wo.routines.find((r) => r.id === ui.detailRoutineId);
          if (!rt || !rt.exercises[ui.editingExIdx]) return;
          const part = $("wo-ed-part")?.value || "Other";
          const name = ($("wo-ed-name")?.value || "").trim();
          const setsCount = Math.max(1, Math.min(10, Number($("wo-ed-sets")?.value) || 3));
          const scheme = $("wo-ed-scheme")?.value || "8-10";
          if (!name) return alert("운동명을 입력하세요.");
          const target = rt.exercises[ui.editingExIdx];
          target.name = name;
          target.bodyPart = part;
          target.isUpper = part !== "Legs";
          target.repScheme = scheme;
          target.isTopBackoff = scheme === "Top";
          target.backoffRatio = 0.7;
          target.setTemplate = buildSetTemplateForScheme(setsCount, scheme);
          ui.editingExIdx = null;
          hooks.onMutate();
          render(state);
        });
      }

      // 300ms 롱프레스 세로 드래그 순서 변경 (Pointer Events)
      const listEl = $("wo-sheet-list");
      if (listEl) {
        let lpTimer = null;
        let dragIdx = -1;
        let startY = 0;
        let dragging = false;
        let dragEl = null;

        const clearDrag = () => {
          if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
          if (dragEl) dragEl.classList.remove("is-reordering");
          listEl.classList.remove("is-drag-sorting");
          dragEl = null;
          dragIdx = -1;
          dragging = false;
        };

        listEl.querySelectorAll(".wo-sheet-item[data-wo-rt-ex-idx]").forEach((row) => {
          row.addEventListener("pointerdown", (e) => {
            if (e.target.closest("button, input, select")) return;
            const rt = wo.routines.find((r) => r.id === ui.detailRoutineId);
            if (!rt) return;
            startY = e.clientY;
            dragIdx = Number(row.dataset.woRtExIdx);
            dragEl = row;
            if (lpTimer) clearTimeout(lpTimer);
            lpTimer = setTimeout(() => {
              dragging = true;
              ui.editingExIdx = null;
              row.classList.add("is-reordering");
              listEl.classList.add("is-drag-sorting");
              if (navigator.vibrate) { try { navigator.vibrate(15); } catch (_) {} }
              try { row.setPointerCapture(e.pointerId); } catch (_) {}
            }, 300);
          });

          row.addEventListener("pointermove", (e) => {
            if (dragIdx < 0) return;
            if (!dragging) {
              if (Math.abs(e.clientY - startY) > 8) clearDrag();
              return;
            }
            e.preventDefault();
            const rt = wo.routines.find((r) => r.id === ui.detailRoutineId);
            if (!rt) return;
            const rows = Array.from(listEl.querySelectorAll(".wo-sheet-item[data-wo-rt-ex-idx]"));
            for (let i = 0; i < rows.length; i++) {
              if (i === dragIdx) continue;
              const rect = rows[i].getBoundingClientRect();
              const midY = rect.top + rect.height / 2;
              if ((i < dragIdx && e.clientY < midY) || (i > dragIdx && e.clientY > midY)) {
                const moved = rt.exercises.splice(dragIdx, 1)[0];
                rt.exercises.splice(i, 0, moved);
                const parentWrap = listEl;
                const wraps = Array.from(parentWrap.querySelectorAll(":scope > .wo-sheet-item-wrap"));
                if (wraps[dragIdx] && wraps[i]) {
                  if (i < dragIdx) parentWrap.insertBefore(wraps[dragIdx], wraps[i]);
                  else parentWrap.insertBefore(wraps[dragIdx], wraps[i].nextSibling);
                  Array.from(parentWrap.querySelectorAll(".wo-sheet-item[data-wo-rt-ex-idx]")).forEach((el, k) => {
                    el.dataset.woRtExIdx = String(k);
                    const num = el.querySelector(".wo-sheet-num");
                    if (num) num.textContent = String(k + 1);
                  });
                }
                dragIdx = i;
                break;
              }
            }
          });

          const finishDrag = () => {
            const wasDragging = dragging;
            clearDrag();
            if (wasDragging) {
              root._justReordered = true;
              setTimeout(() => { root._justReordered = false; }, 120);
              hooks.onMutate();
              render(state);
            }
          };
          row.addEventListener("pointerup", finishDrag);
          row.addEventListener("pointercancel", clearDrag);
        });
      }
    }

    const sheetAddEx = $("wo-sheet-add-ex");
    if (sheetAddEx) {
      sheetAddEx.addEventListener("click", () => {
        ui.addingSheetEx = true;
        ui.editingExIdx = null;
        render(state);
      });
    }
    const addCancel = $("wo-add-cancel");
    const addConfirm = $("wo-add-confirm");
    if (addCancel) addCancel.addEventListener("click", () => { ui.addingSheetEx = false; render(state); });
    if (addConfirm) {
      addConfirm.addEventListener("click", () => {
        const rt = wo.routines.find((r) => r.id === ui.detailRoutineId);
        if (!rt) return;
        const part = $("wo-add-part")?.value || "Back";
        const name = ($("wo-add-name")?.value || "").trim();
        const setsCount = Math.max(1, Math.min(10, Number($("wo-add-sets")?.value) || 3));
        const scheme = $("wo-add-scheme")?.value || "8-10";
        if (!name) return alert("운동명을 입력하세요.");
        rt.exercises.push({
          id: `ex-custom-${Date.now()}`,
          name,
          bodyPart: part,
          isUpper: part !== "Legs",
          defaultRestSec: scheme === "Top" ? 120 : 60,
          repScheme: scheme,
          isTopBackoff: scheme === "Top",
          backoffRatio: 0.7,
          setTemplate: buildSetTemplateForScheme(setsCount, scheme)
        });
        ui.addingSheetEx = false;
        hooks.onMutate();
        render(state);
      });
    }

    // Direct add tab
    const addDirectBtn = $("wo-btn-add-direct");
    if (addDirectBtn) {
      addDirectBtn.addEventListener("click", () => {
        const nameEl = $("wo-direct-name");
        const partEl = $("wo-direct-part");
        const setsEl = $("wo-direct-sets");
        const restEl = $("wo-direct-rest");
        const name = nameEl ? nameEl.value.trim() : "";
        if (!name) return;
        ui.directDraft.push({
          name,
          bodyPart: partEl ? partEl.value : "Other",
          setsCount: Math.max(1, Number(setsEl ? setsEl.value : 3) || 3),
          defaultRestSec: Math.max(30, Number(restEl ? restEl.value : 60) || 60)
        });
        render(state);
      });
    }
    root.querySelectorAll("[data-wo-del-direct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.directDraft.splice(Number(btn.dataset.woDelDirect), 1);
        render(state);
      });
    });
    const startDirectBtn = $("wo-btn-start-direct");
    if (startDirectBtn) {
      startDirectBtn.addEventListener("click", () => {
        const defs = ui.directDraft.map((d) => ({
          name: d.name,
          bodyPart: d.bodyPart,
          isUpper: d.bodyPart !== "Legs",
          defaultRestSec: d.defaultRestSec,
          setTemplate: Array.from({ length: d.setsCount }, () => ({ setType: "N", targetReps: "10-12" }))
        }));
        wo.activeSession = buildSessionFromExercises(wo, "direct", "직접 구성 루틴", defs, ui.selectedDate || getTodayStr());
        ui.directDraft = [];
        ui.activeExIdx = 0;
        ui.stage = "overview";
        hooks.onMutate();
        render(state);
      });
    }
    const saveDirectRt = $("wo-btn-save-direct-routine");
    if (saveDirectRt) {
      saveDirectRt.addEventListener("click", () => {
        const rtName = prompt("새 루틴 이름을 입력하세요:", "내 커스텀 루틴");
        if (!rtName || !rtName.trim()) return;
        wo.routines.push({
          id: `rt-custom-${Date.now()}`,
          name: rtName.trim(),
          subtitle: `${ui.directDraft.length}종목`,
          exercises: ui.directDraft.map((d, idx) => ({
            id: `ex-c-${Date.now()}-${idx}`,
            name: d.name,
            bodyPart: d.bodyPart,
            isUpper: d.bodyPart !== "Legs",
            defaultRestSec: d.defaultRestSec,
            isTopBackoff: false,
            setTemplate: Array.from({ length: d.setsCount }, () => ({ setType: "N", targetReps: "10-12" }))
          }))
        });
        ui.directDraft = [];
        ui.routineTab = "mine";
        hooks.onMutate();
        render(state);
      });
    }
    root.querySelectorAll("[data-wo-import-hist]").forEach((btn) => {
      btn.addEventListener("click", () => startSessionFromHistory(state, btn.dataset.woImportHist));
    });

    // Stage 4: Overview
    const ovBack = $("wo-ov-back");
    if (ovBack) ovBack.addEventListener("click", () => { ui.stage = "home"; render(state); });
    const btnDeload = $("wo-btn-deload-675");
    if (btnDeload && wo.activeSession) {
      btnDeload.addEventListener("click", () => {
        scaleSessionWeights(wo.activeSession, 0.675, "2027-01-W1 디로딩 67.5%");
        hooks.onMutate();
        render(state);
      });
    }
    const btnSleep85 = $("wo-btn-sleep-85");
    if (btnSleep85 && wo.activeSession) {
      btnSleep85.addEventListener("click", () => {
        scaleSessionWeights(wo.activeSession, 0.85, "수면 보정 -15%");
        hooks.onMutate();
        render(state);
      });
    }
    const btnScaleReset = $("wo-btn-scale-reset");
    if (btnScaleReset && wo.activeSession) {
      btnScaleReset.addEventListener("click", () => {
        scaleSessionWeights(wo.activeSession, 1, "");
        hooks.onMutate();
        render(state);
      });
    }
    const ovCancel = $("wo-ov-cancel");
    if (ovCancel) {
      ovCancel.addEventListener("click", () => {
        if (!confirm("진행 중인 운동 세션을 취소할까요?")) return;
        stopRestTimer();
        stopElapsedTicker();
        wo.activeSession = null;
        ui.stage = "home";
        hooks.onMutate();
        render(state);
      });
    }
    const ovStart = $("wo-ov-start");
    if (ovStart && wo.activeSession) {
      ovStart.addEventListener("click", () => {
        ensureRunningSession(wo.activeSession);
        ui.stage = "active";
        hooks.onMutate();
        render(state);
      });
    }
    const ovAddEx = $("wo-ov-add-ex");
    if (ovAddEx && wo.activeSession) {
      ovAddEx.addEventListener("click", () => {
        ui.addingOverviewEx = !ui.addingOverviewEx;
        render(state);
      });
    }
    const ovAddCancel = $("wo-ov-add-cancel");
    const ovAddConfirm = $("wo-ov-add-confirm");
    if (ovAddCancel) ovAddCancel.addEventListener("click", () => { ui.addingOverviewEx = false; render(state); });
    if (ovAddConfirm && wo.activeSession) {
      ovAddConfirm.addEventListener("click", () => {
        const part = $("wo-ov-part")?.value || "Back";
        const name = ($("wo-ov-name")?.value || "").trim();
        const setsCount = Math.max(1, Math.min(10, Number($("wo-ov-sets")?.value) || 3));
        const scheme = $("wo-ov-scheme")?.value || "8-10";
        if (!name) return alert("운동명을 입력하세요.");
        const prev = getLastExerciseRecord(wo, name);
        const tmpl = buildSetTemplateForScheme(setsCount, scheme);
        wo.activeSession.exercises.push({
          id: `ex-live-${Date.now()}`,
          name,
          bodyPart: part,
          isUpper: part !== "Legs",
          restSec: scheme === "Top" ? 120 : 60,
          repScheme: scheme,
          isTopBackoff: scheme === "Top",
          backoffRatio: 0.7,
          prevDate: prev ? prev.date : null,
          prevTotalVol: prev ? Math.round(prev.totalVol) : 0,
          prevMemo: prev ? prev.memo : "",
          memo: "",
          sets: tmpl.map((t, sIdx) => ({
            setType: t.setType,
            targetReps: t.targetReps,
            weightKg: prev && prev.sets[sIdx] ? prev.sets[sIdx].weightKg : 0,
            reps: prev && prev.sets[sIdx] ? prev.sets[sIdx].reps : 0,
            done: false
          }))
        });
        ui.addingOverviewEx = false;
        hooks.onMutate();
        render(state);
      });
    }
    root.querySelectorAll("[data-wo-jump-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.activeExIdx = Number(btn.dataset.woJumpEx);
        ui.stage = "active";
        render(state);
      });
    });
    root.querySelectorAll("[data-wo-ov-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!wo.activeSession) return;
        wo.activeSession.exercises.splice(Number(btn.dataset.woOvDel), 1);
        hooks.onMutate();
        render(state);
      });
    });

    // Stage 5: Active
    const sess = wo.activeSession;
    const actBack = $("wo-act-back");
    if (actBack) actBack.addEventListener("click", () => { ui.stage = "overview"; render(state); });
    const actTimer = $("wo-active-elapsed");
    if (actTimer) actTimer.addEventListener("click", () => toggleStartPauseSession(state));
    const actFinish = $("wo-act-finish");
    if (actFinish) actFinish.addEventListener("click", () => { blurActiveInput(); finishActiveSession(state); });
    const finishNow = $("wo-btn-finish-now");
    if (finishNow) finishNow.addEventListener("click", () => { blurActiveInput(); finishActiveSession(state); });

    root.querySelectorAll("[data-wo-sel-ex]").forEach((btn) => {
      btn.addEventListener("click", () => {
        blurActiveInput();
        ui.activeExIdx = Number(btn.dataset.woSelEx);
        render(state);
      });
    });
    const prevEx = $("wo-prev-ex");
    const nextEx = $("wo-next-ex");
    const nextExBtn = $("wo-btn-next-ex");
    if (prevEx) prevEx.addEventListener("click", () => { blurActiveInput(); ui.activeExIdx = Math.max(0, ui.activeExIdx - 1); render(state); });
    if (nextEx) nextEx.addEventListener("click", () => { blurActiveInput(); ui.activeExIdx = Math.min(sess.exercises.length - 1, ui.activeExIdx + 1); render(state); });
    if (nextExBtn) nextExBtn.addEventListener("click", () => { blurActiveInput(); ui.activeExIdx = Math.min(sess.exercises.length - 1, ui.activeExIdx + 1); render(state); });

    if (sess && sess.exercises[ui.activeExIdx]) {
      const ex = sess.exercises[ui.activeExIdx];
      root.querySelectorAll("[data-wo-rest-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          ex.restSec = Number(btn.dataset.woRestPreset) || 60;
          hooks.onMutate();
          render(state);
        });
      });

      const sameValToggle = $("wo-toggle-same-val");
      if (sameValToggle) {
        sameValToggle.addEventListener("click", () => {
          blurActiveInput();
          wo.syncSameValueSets = !(wo.syncSameValueSets !== false);
          wo.syncSameValueSetsUpdatedAt = Date.now();
          hooks.onMutate();
          render(state);
        });
      }

      const propagateSameValue = (sIdx, field, origVal, newVal, skipBo) => {
        if (wo.syncSameValueSets === false || newVal === origVal) return;
        for (let j = sIdx + 1; j < ex.sets.length; j++) {
          const tSet = ex.sets[j];
          if (!tSet || tSet.done) continue;
          if (skipBo && tSet.setType === "BO") continue;
          if (Number(tSet[field] || 0) === origVal) {
            tSet[field] = newVal;
          }
        }
      };

      root.querySelectorAll("[data-wo-kg]").forEach((inp) => {
        inp.addEventListener("focus", () => {
          const sIdx = Number(inp.dataset.woKg);
          inp.dataset.origVal = String(Number(ex.sets[sIdx]?.weightKg) || 0);
        });
        inp.addEventListener("change", () => {
          const sIdx = Number(inp.dataset.woKg);
          const origVal = inp.dataset.origVal !== undefined ? Number(inp.dataset.origVal) : (Number(ex.sets[sIdx]?.weightKg) || 0);
          const cleaned = String(inp.value || "").replace(/[^0-9.]/g, "");
          const val = Math.max(0, Number(cleaned) || 0);
          ex.sets[sIdx].weightKg = val;
          // TOP 세트 입력 시 BO 70% 자동 계산 우선 적용
          const isTopWeight = Boolean(ex.isTopBackoff && ex.sets[sIdx].setType === "TOP");
          if (isTopWeight && val > 0) {
            const boKg = roundHalfPlate(val * (ex.backoffRatio || 0.7));
            ex.sets.forEach((s) => {
              if (s.setType === "BO" && !s.done) s.weightKg = boKg;
            });
          }
          propagateSameValue(sIdx, "weightKg", origVal, val, isTopWeight);
          delete inp.dataset.origVal;
          hooks.onMutate();
          render(state);
        });
      });
      root.querySelectorAll("[data-wo-reps]").forEach((inp) => {
        inp.addEventListener("focus", () => {
          const sIdx = Number(inp.dataset.woReps);
          inp.dataset.origVal = String(Number(ex.sets[sIdx]?.reps) || 0);
        });
        inp.addEventListener("change", () => {
          const sIdx = Number(inp.dataset.woReps);
          const origVal = inp.dataset.origVal !== undefined ? Number(inp.dataset.origVal) : (Number(ex.sets[sIdx]?.reps) || 0);
          const cleaned = String(inp.value || "").replace(/[^0-9]/g, "");
          const val = Math.max(0, Math.round(Number(cleaned) || 0));
          ex.sets[sIdx].reps = val;
          propagateSameValue(sIdx, "reps", origVal, val, false);
          delete inp.dataset.origVal;
          hooks.onMutate();
          render(state);
        });
      });
      root.querySelectorAll("[data-wo-toggle-set]").forEach((btn) => {
        btn.addEventListener("click", () => {
          blurActiveInput();
          unlockAudioContext();
          const sIdx = Number(btn.dataset.woToggleSet);
          ensureRunningSession(sess);
          ex.sets[sIdx].done = !ex.sets[sIdx].done;
          if (ex.sets[sIdx].done) {
            startRestTimer(ex.restSec, ex.name, wo.ntfyTopic);
          }
          hooks.onMutate();
          render(state);
        });
      });
      root.querySelectorAll("[data-wo-del-set]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (ex.sets.length <= 1) return;
          ex.sets.splice(Number(btn.dataset.woDelSet), 1);
          hooks.onMutate();
          render(state);
        });
      });
      const addSetBtn = $("wo-btn-add-set");
      if (addSetBtn) {
        addSetBtn.addEventListener("click", () => {
          const last = ex.sets[ex.sets.length - 1] || { weightKg: 0, reps: 0 };
          ex.sets.push({ setType: "N", targetReps: "", weightKg: last.weightKg, reps: last.reps, done: false });
          hooks.onMutate();
          render(state);
        });
      }
      const completeNext = $("wo-btn-complete-next-set");
      if (completeNext) {
        completeNext.addEventListener("click", () => {
          blurActiveInput();
          unlockAudioContext();
          const idx = ex.sets.findIndex((s) => !s.done);
          if (idx < 0) return;
          ensureRunningSession(sess);
          ex.sets[idx].done = true;
          startRestTimer(ex.restSec, ex.name, wo.ntfyTopic);
          hooks.onMutate();
          render(state);
        });
      }
      const completeAll = $("wo-btn-complete-all-ex");
      if (completeAll) {
        completeAll.addEventListener("click", () => {
          blurActiveInput();
          unlockAudioContext();
          ensureRunningSession(sess);
          ex.sets.forEach((s) => { s.done = true; });
          startRestTimer(ex.restSec, ex.name, wo.ntfyTopic);
          hooks.onMutate();
          render(state);
        });
      }
      const memoEl = $("wo-ex-memo");
      if (memoEl) {
        memoEl.addEventListener("change", () => {
          ex.memo = memoEl.value;
          hooks.onMutate();
        });
      }
    }

    const rMinus = $("wo-rest-minus");
    const rPlus = $("wo-rest-plus");
    const rSkip = $("wo-rest-skip");
    if (rMinus) rMinus.addEventListener("click", () => adjustRestTimer(-10));
    if (rPlus) rPlus.addEventListener("click", () => adjustRestTimer(10));
    if (rSkip) rSkip.addEventListener("click", () => { stopRestTimer(); render(state); });

    // Stage 6: Summary
    const sumHome = $("wo-sum-home");
    const sumDone = $("wo-btn-sum-done");
    if (sumHome) sumHome.addEventListener("click", () => { ui.summaryDurationEdit = false; ui.summaryEditMode = false; ui.stage = "home"; render(state); });
    if (sumDone) sumDone.addEventListener("click", () => { ui.summaryDurationEdit = false; ui.summaryEditMode = false; ui.stage = "home"; render(state); });
    const sumEditDurBtn = $("wo-sum-edit-duration");
    if (sumEditDurBtn) {
      sumEditDurBtn.addEventListener("click", () => {
        ui.summaryDurationEdit = true;
        render(state);
        const inp = $("wo-sum-duration-min");
        if (inp) { inp.focus(); inp.select(); }
      });
    }
    const saveDurationAction = () => {
      const rec = wo.history.find((h) => h.id === ui.summaryRecordId) || wo.history[wo.history.length - 1];
      const inp = $("wo-sum-duration-min");
      if (!rec || !inp) return;
      const updated = updateHistoryDuration(state, rec.id, inp.value);
      if (!updated) {
        alert("운동 시간은 1~600분 사이의 정수로 입력하세요.");
        return;
      }
      ui.summaryDurationEdit = false;
      hooks.onMutate();
      render(state);
    };
    const sumDurSaveBtn = $("wo-sum-duration-save");
    if (sumDurSaveBtn) sumDurSaveBtn.addEventListener("click", saveDurationAction);
    const sumDurInp = $("wo-sum-duration-min");
    if (sumDurInp) {
      sumDurInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); saveDurationAction(); }
        if (e.key === "Escape") { ui.summaryDurationEdit = false; render(state); }
      });
    }
    const sumEdit = $("wo-sum-toggle-edit");
    if (sumEdit) {
      sumEdit.addEventListener("click", () => {
        const rec = wo.history.find((h) => h.id === ui.summaryRecordId) || wo.history[wo.history.length - 1];
        if (ui.summaryEditMode && rec) {
          const nameEl = $("wo-sum-edit-name");
          if (nameEl && nameEl.value.trim()) rec.routineName = nameEl.value.trim();
          const dInp = $("wo-sum-duration-min");
          if (dInp) updateHistoryDuration(state, rec.id, dInp.value);
          rec.updatedAt = Date.now();
          ui.summaryDurationEdit = false;
          hooks.onMutate();
        }
        ui.summaryEditMode = !ui.summaryEditMode;
        render(state);
      });
    }
    const sumMemo = $("wo-sum-memo");
    if (sumMemo) {
      sumMemo.addEventListener("change", () => {
        const rec = wo.history.find((h) => h.id === ui.summaryRecordId) || wo.history[wo.history.length - 1];
        if (rec) {
          rec.memo = sumMemo.value;
          hooks.onMutate();
        }
      });
    }
    const copyShare = $("wo-btn-copy-share");
    if (copyShare) {
      copyShare.addEventListener("click", () => {
        const rec = wo.history.find((h) => h.id === ui.summaryRecordId) || wo.history[wo.history.length - 1];
        if (!rec) return;
        const doneExList = (rec.exercises || []).filter((e) => (e.sets || []).some((s) => Boolean(s.done)));
        const lines = [
          `[운동 완료] ${rec.date} · ${rec.routineName}`,
          `시간: ${fmtDurationText(rec.durationSec)} | 총 볼륨: ${(rec.totalVolumeKg || 0).toLocaleString()}kg`,
          ...doneExList.slice(0, 6).map((e) => {
            const dSets = (e.sets || []).filter((s) => Boolean(s.done));
            return `- ${e.name}: ${dSets.length}세트 (${Math.round(calcExerciseVolume(e, true)).toLocaleString()}kg)`;
          })
        ];
        if (doneExList.length > 6) lines.push(`외 ${doneExList.length - 6}개 종목`);
        const txt = lines.join("\n");
        if (window.HSPC.copyTextSafe) {
          window.HSPC.copyTextSafe(txt, "요약 텍스트가 복사되었습니다.");
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(() => alert("요약 텍스트가 복사되었습니다.")).catch(() => prompt("복사하세요:", txt));
        } else {
          prompt("복사하세요:", txt);
        }
      });
    }
  }

  function render(state) {
    const root = $("wo-app-root");
    if (!root) return;
    const wo = ensureWorkoutState(state);
    if (wo.activeSession && wo.activeSession.status === "running" && !elapsedIntervalId) {
      startElapsedTicker();
    }
    let html = "";
    if (ui.stage === "routines") html = renderRoutinesStage(state);
    else if (ui.stage === "overview") html = renderOverviewStage(state);
    else if (ui.stage === "active") html = renderActiveStage(state);
    else if (ui.stage === "summary") html = renderSummaryStage(state);
    else html = renderHomeStage(state);

    root.innerHTML = html;
    bindStageEvents(root, state);
  }

  function init(config) {
    hooks = config;
    ui.selectedDate = getTodayStr();
    const state = hooks.getState();
    const wo = ensureWorkoutState(state);
    if (wo.activeSession && wo.activeSession.status === "running") {
      startElapsedTicker();
    }
    // 백그라운드 복귀 시 이미 종료된 타이머는 조용히 정리 (뒤늦은 알림 미발생)
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && restTimer.active) {
        const diffMs = restTimer.endAtMs - Date.now();
        if (diffMs <= -2000) {
          stopRestTimer();
          if (hooks) render(hooks.getState());
        }
      }
    });
    render(state);
  }

  function propagateSameValueSets(sets, sIdx, field, origVal, newVal, opts) {
    const syncOn = !(opts && opts.syncSameValueSets === false);
    if (!syncOn || !Array.isArray(sets) || newVal === origVal) return sets;
    const skipBo = Boolean(opts && opts.skipBo);
    for (let j = sIdx + 1; j < sets.length; j++) {
      const tSet = sets[j];
      if (!tSet || tSet.done) continue;
      if (skipBo && tSet.setType === "BO") continue;
      if (Number(tSet[field] || 0) === origVal) {
        tSet[field] = newVal;
      }
    }
    return sets;
  }

  return { init, render, propagateSameValueSets, getRestSoundPreset, setRestSoundPreset, REST_SOUND_PRESETS, startRestKeepAlive, stopRestKeepAlive, guardLongDuration, updateHistoryDuration, evaluateSleepVolumeGuard, isDeloadWeek, scaleSessionWeights, buildBioTwinLayer1Summary, renderBioTwinLayer1Card };
})();
