/**
 * HSPC Terminal Controller (Sync Server + Study Timer + Pan/Zoom Charts + Auto Sensitivity)
 */
(function () {
  const STORAGE_KEY = "HSPC_TERMINAL_STATE_V6";
  const LEGACY_STORAGE_KEYS = [
    "HSPC_TERMINAL_STATE_V5",
    "HSPC_TERMINAL_STATE_V4",
    "HSPC_TERMINAL_STATE_V3",
    "HSPC_TERMINAL_STATE_V2",
    "HSPC_TERMINAL_STATE_V1",
    "HSPC_TERMINAL_STATE"
  ];
  const IS_HTTP = location.protocol === "http:" || location.protocol === "https:";
  const Engine = window.HSPC.Engine;
  const Templates = window.HSPC.Templates;
  const Chart = window.HSPC.Chart;
  const PerfCharts = window.HSPC.PerfCharts;
  const Calendar = window.HSPC.Calendar;
  const PlanController = window.HSPC.PlanController;
  const StudyController = window.HSPC.StudyController;
  const WorkoutController = window.HSPC.WorkoutController;
  const C = window.HSPC.CONSTANTS;

  const VIEW_TITLES = {
    "view-dashboard": "대시보드",
    "view-input": "데이터 입력",
    "view-timer": "공부 타이머",
    "view-analytics": "핵심 지표",
    "view-finance": "재무제표",
    "view-reports": "실적 · 리포트",
    "view-calendar": "일정",
    "view-plan": "계획",
    "view-study": "학습",
    "view-workout": "운동",
    "view-settings": "설정"
  };

  let appState = loadLocalState();
  let selectedCloseDate = null;
  let perfTf = "D";
  let finScope = "50W";
  let infraFinMetric = "revenue";
  let infraFinTf = "W";
  let perfIndicators = { ma: true, bb: true, ichimoku: true };
  let activeDivPane = "div-rnd";

  const todayInitial = new Date();
  let calYear = todayInitial.getFullYear();
  let calMonth = todayInitial.getMonth() + 1;
  let calSelectedDate = window.HSPC.getTodayLocalStr();

  let sleepDragging = false;
  let sleepDragTargetVal = true;
  let serverSyncTimer = null;
  let timerUiInterval = null;
  let timerViewDate = window.HSPC.getTodayLocalStr();
  let editingTimerLogId = null;

  const TIMER_SUBJECT_COLORS = {
    "헌법": "#2563EB",
    "언어논리": "#0EA5E9",
    "자료해석": "#0891B2",
    "상황판단": "#6366F1",
    "기상역학": "#0F766E",
    "일기분석및예보법": "#0284C7",
    "물리기상학": "#7C3AED",
    "계획": "#D97706"
  };

  function hasMeaningfulDraftInput(d) {
    if (!d || !d.actuals) return false;
    const a = d.actuals;
    const hasSleep = Array.isArray(a.infra?.sleepSlots) && a.infra.sleepSlots.some(Boolean);
    return (
      a.rnd?.completedPages !== null && a.rnd?.completedPages !== undefined ||
      a.rnd?.studyMinutes !== null && a.rnd?.studyMinutes !== undefined ||
      !!a.healthcare?.workedOut ||
      (a.healthcare?.weightKg !== null && a.healthcare?.weightKg !== undefined && Number(a.healthcare.weightKg) > 0) ||
      a.healthcare?.kcal !== null && a.healthcare?.kcal !== undefined ||
      a.finance?.income !== null && a.finance?.income !== undefined ||
      a.finance?.expense !== null && a.finance?.expense !== undefined ||
      a.finance?.stockDelta !== null && a.finance?.stockDelta !== undefined ||
      hasSleep
    );
  }

  function hasNonWeightDraftInput(d) {
    if (!d || !d.actuals) return false;
    const a = d.actuals;
    const hasSleep = Array.isArray(a.infra?.sleepSlots) && a.infra.sleepSlots.some(Boolean);
    return (
      a.rnd?.completedPages !== null && a.rnd?.completedPages !== undefined ||
      a.rnd?.studyMinutes !== null && a.rnd?.studyMinutes !== undefined ||
      !!a.healthcare?.workedOut ||
      a.healthcare?.kcal !== null && a.healthcare?.kcal !== undefined ||
      a.finance?.income !== null && a.finance?.income !== undefined ||
      a.finance?.expense !== null && a.finance?.expense !== undefined ||
      a.finance?.stockDelta !== null && a.finance?.stockDelta !== undefined ||
      hasSleep
    );
  }

  function normalizeState(parsed) {
    const seed = window.HSPC.createInitialState();
    const todayStr = window.HSPC.getTodayLocalStr();
    parsed.partialRecords = parsed.partialRecords || {};
    parsed.dailyRecords = Array.isArray(parsed.dailyRecords) ? parsed.dailyRecords : seed.dailyRecords;

    // 날짜가 지나간 미확정 작성분(activeDraft)이 있으면 유실되지 않도록 partialRecords에 자동 보존 후 오늘 날짜로 전환
    if (!parsed.activeDraft) {
      parsed.activeDraft = seed.activeDraft;
    } else if (parsed.activeDraft.date && parsed.activeDraft.date < todayStr) {
      const oldDate = parsed.activeDraft.date;
      const alreadyCommitted = parsed.dailyRecords.some((r) => r.date === oldDate);
      if (!alreadyCommitted && !parsed.partialRecords[oldDate] && hasMeaningfulDraftInput(parsed.activeDraft)) {
        parsed.partialRecords[oldDate] = {
          date: oldDate,
          dayOfWeek: parsed.activeDraft.dayOfWeek || Templates.getKoreanDayOfWeek(oldDate),
          actuals: JSON.parse(JSON.stringify(parsed.activeDraft.actuals))
        };
      }
      parsed.activeDraft = seed.activeDraft;
      parsed.activeDraft.date = todayStr;
      parsed.activeDraft.dayOfWeek = Templates.getKoreanDayOfWeek(todayStr);
    }
    // 구버전 기본값 68.8이 단독 남아있는 미작성 draft는 빈칸(null)으로 정리
    if (
      parsed.activeDraft &&
      parsed.activeDraft.actuals &&
      parsed.activeDraft.actuals.healthcare &&
      Number(parsed.activeDraft.actuals.healthcare.weightKg) === 68.8 &&
      !hasNonWeightDraftInput(parsed.activeDraft)
    ) {
      parsed.activeDraft.actuals.healthcare.weightKg = null;
    }

    // 누락된 과거 확정일/부분일만 시드에서 보충하고 사용자 수정본은 항상 최우선 유지
    const recMap = new Map(seed.dailyRecords.map((r) => [r.date, r]));
    parsed.dailyRecords.forEach((r) => {
      if (r && r.date) recMap.set(r.date, r);
    });
    parsed.dailyRecords = Array.from(recMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const mergedPartial = Object.assign({}, seed.partialRecords || {});
    Object.entries(parsed.partialRecords || {}).forEach(([dt, val]) => {
      if (!recMap.has(dt) && val) mergedPartial[dt] = val;
    });
    parsed.partialRecords = mergedPartial;

    parsed.customEvents = (parsed.customEvents || []).filter(
      (ev) => !(ev && ev.date === "2026-12-16" && String(ev.title || "").includes("인바디"))
    );
    parsed.publishedReports = parsed.publishedReports || [];
    parsed.plans = parsed.plans || {};
    if (!parsed.plans["2027"] && seed.plans && seed.plans["2027"]) {
      parsed.plans["2027"] = seed.plans["2027"];
      parsed.plans["2027"].planMasterVersion = window.HSPC.PLAN_MASTER_VERSION || 2;
    } else if (parsed.plans["2027"] && window.HSPC.create2027MasterCascade) {
      const p27 = parsed.plans["2027"];
      const targetVer = window.HSPC.PLAN_MASTER_VERSION || 2;
      p27.weeklyFeedback = p27.weeklyFeedback || {};
      if ((p27.planMasterVersion || 0) < targetVer) {
        const nextCascade = window.HSPC.create2027MasterCascade();
        const prevCascade = p27.cascade;
        // 기존 사용자 완료(done) 상태 및 진행 단위(doneUnits) 보존 병합
        if (prevCascade) {
          const doneMap = new Map();
          const collectDone = (dict) => {
            Object.values(dict || {}).forEach((arr) => {
              (arr || []).forEach((it) => {
                if (it && it.id) doneMap.set(it.id, { done: !!it.done, doneUnits: it.doneUnits || 0, dayHint: it.dayHint });
              });
            });
          };
          collectDone(prevCascade.quarters);
          collectDone(prevCascade.months);
          collectDone(prevCascade.weeks);
          const applyDone = (dict) => {
            Object.values(dict || {}).forEach((arr) => {
              (arr || []).forEach((it) => {
                const prev = it && it.id ? doneMap.get(it.id) : null;
                if (prev) {
                  it.done = prev.done;
                  if (prev.doneUnits) it.doneUnits = prev.doneUnits;
                  if (prev.dayHint && !it.dayHint) it.dayHint = prev.dayHint;
                }
              });
            });
          };
          applyDone(nextCascade.quarters);
          applyDone(nextCascade.months);
          applyDone(nextCascade.weeks);
        }
        p27.cascade = nextCascade;
        p27.planMasterVersion = targetVer;
      } else {
        p27.cascade = p27.cascade || { quarters: { Q1: [], Q2: [], Q3: [], Q4: [] }, months: {}, weeks: {} };
      }
    }

    // 인바디·체중 시드 병합 시 사용자 입력/수정 데이터 최우선 유지
    const ibMap = new Map(seed.inbodySeries.map((i) => [i.date, i]));
    (parsed.inbodySeries || []).forEach((i) => {
      if (i && i.date) ibMap.set(i.date, i);
    });
    parsed.inbodySeries = Array.from(ibMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    const wtMap = new Map((seed.externalWeightHistory || []).map((w) => [w.date, w]));
    (parsed.externalWeightHistory || []).forEach((w) => {
      if (w && w.date && Number.isFinite(Number(w.weightKg))) wtMap.set(w.date, { date: w.date, weightKg: Number(w.weightKg) });
    });
    parsed.externalWeightHistory = Array.from(wtMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    parsed.weeklyGuidance = parsed.weeklyGuidance || seed.weeklyGuidance;
    parsed.company = parsed.company || seed.company;
    parsed.savingsAccounts = parsed.savingsAccounts || seed.savingsAccounts;
    parsed.studyTimer = parsed.studyTimer || seed.studyTimer;

    // 자정이 지난 과거 날짜의 타이머 누적 순공시간을 해당 날짜의 R&D 순공시간(partialRecords)에 자동 반영
    const timerByDate = new Map();
    (parsed.studyTimer.logs || []).forEach((l) => {
      if (l && l.date && l.date < todayStr && Number(l.minutes) > 0) {
        timerByDate.set(l.date, (timerByDate.get(l.date) || 0) + Number(l.minutes));
      }
    });
    timerByDate.forEach((mins, dt) => {
      if (recMap.has(dt)) return;
      if (!parsed.partialRecords[dt]) {
        const baseDraft = JSON.parse(JSON.stringify(seed.activeDraft));
        baseDraft.date = dt;
        baseDraft.dayOfWeek = Templates.getKoreanDayOfWeek(dt);
        parsed.partialRecords[dt] = { date: dt, dayOfWeek: baseDraft.dayOfWeek, actuals: baseDraft.actuals };
      }
      const rnd = parsed.partialRecords[dt].actuals?.rnd;
      if (rnd && (rnd.studyMinutes === null || rnd.studyMinutes === undefined || rnd.studyMinutes === 0)) {
        rnd.studyMinutes = mins;
      }
    });

    parsed.weeklyEarningsHistory = (parsed.weeklyEarningsHistory || seed.weeklyEarningsHistory).filter(
      (w) => !String(w.weekLabel || "").includes("잠정")
    );
    if (!parsed.workout && window.HSPC.createDefaultWorkoutState) {
      parsed.workout = window.HSPC.createDefaultWorkoutState();
    }
    return parsed;
  }

  function loadLocalState() {
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      let migratedFrom = null;
      if (!raw) {
        for (const legacyKey of LEGACY_STORAGE_KEYS) {
          const legacyRaw = localStorage.getItem(legacyKey);
          if (legacyRaw) {
            raw = legacyRaw;
            migratedFrom = legacyKey;
            break;
          }
        }
      }
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.dailyRecords) && parsed.dailyRecords.length > 0) {
          const normalized = normalizeState(parsed);
          if (migratedFrom) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          }
          return normalized;
        }
      }
    } catch (e) {
      console.warn("Failed to load local state:", e);
    }
    return window.HSPC.createInitialState();
  }

  const PENDING_SYNC_KEY = "HSPC_PENDING_SYNC";
  let deferredPwaPrompt = null;

  function updateCloudUiStatus(msg) {
    const CS = window.HSPC.CloudSync;
    const badge = $("cloud-sync-badge");
    const msgEl = $("cloud-sync-msg");
    if (badge && CS) {
      const ok = CS.isConfigured();
      badge.className = `badge ${ok ? "badge-up" : "badge-neutral"}`;
      badge.textContent = ok ? "클라우드 연결됨" : "미연결";
    }
    if (msgEl && msg) msgEl.textContent = msg;
  }

  function pushStateToServer() {
    const CS = window.HSPC.CloudSync;
    if (CS && CS.isConfigured()) {
      return CS.pushState(appState)
        .then(() => {
          localStorage.removeItem(PENDING_SYNC_KEY);
          if ($("sync-status-label")) $("sync-status-label").textContent = "클라우드 동기화됨";
          updateCloudUiStatus(`마지막 동기화: ${new Date().toLocaleTimeString()}`);
          return true;
        })
        .catch(() => {
          localStorage.setItem(PENDING_SYNC_KEY, "1");
          if ($("sync-status-label")) $("sync-status-label").textContent = "오프라인 캐시 (대기 중)";
          return false;
        });
    }
    if (!IS_HTTP) return Promise.resolve(false);
    return fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(appState)
    })
      .then((res) => {
        if (res.ok) {
          localStorage.removeItem(PENDING_SYNC_KEY);
          if ($("sync-status-label")) $("sync-status-label").textContent = "PC 서버 동기화됨";
          return true;
        }
        throw new Error("HTTP " + res.status);
      })
      .catch(() => {
        localStorage.setItem(PENDING_SYNC_KEY, "1");
        if ($("sync-status-label")) $("sync-status-label").textContent = "오프라인 캐시 (대기 중)";
        return false;
      });
  }

  function saveState() {
    appState.lastModifiedMs = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    const CS = window.HSPC.CloudSync;
    const hasRemote = (CS && CS.isConfigured()) || IS_HTTP;
    if (hasRemote) {
      if ($("sync-status-label")) $("sync-status-label").innerHTML = `<span class="hspc-spinner"></span> 동기화 중...`;
      clearTimeout(serverSyncTimer);
      serverSyncTimer = setTimeout(() => {
        pushStateToServer();
      }, 300);
    }
  }

  async function tryLoadServerState() {
    const CS = window.HSPC.CloudSync;
    if (CS && CS.isConfigured()) {
      try {
        const data = await CS.pullState();
        const serverTs = Number(data?.lastModifiedMs || 0);
        const localTs = Number(appState?.lastModifiedMs || 0);
        const hasPending = localStorage.getItem(PENDING_SYNC_KEY) === "1";

        if (hasPending && localTs > serverTs && Array.isArray(appState.dailyRecords) && appState.dailyRecords.length > 0) {
          await pushStateToServer();
        } else if (data && Array.isArray(data.dailyRecords) && data.dailyRecords.length > 0) {
          appState = normalizeState(data);
          if (!appState.lastModifiedMs) appState.lastModifiedMs = serverTs || Date.now();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
          populateInputsFromState();
          renderAll();
          renderTimerView();
          if (WorkoutController) WorkoutController.render(appState);
        }
        $("sync-status-label").textContent = "클라우드 동기화됨";
        $("settings-sync-info").textContent = "GitHub Private Gist 클라우드 동기화 활성 — PC/bat 없이 5G·Wi-Fi 어디서나 실시간 공유됩니다.";
        updateCloudUiStatus(`클라우드 연결 정상 (${new Date().toLocaleTimeString()})`);
        return;
      } catch (err) {
        $("sync-status-label").textContent = "오프라인 캐시 모드";
        updateCloudUiStatus(`오프라인 또는 연결 지연: ${err.message}`);
        return;
      }
    }

    if (!IS_HTTP) {
      $("sync-status-label").textContent = "오프라인 파일 모드";
      $("settings-sync-info").textContent = "우측 '클라우드 실시간 동기화'에 GitHub 토큰을 연결하면 PC·bat 없이 어디서나 동기화됩니다.";
      return;
    }
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const serverTs = Number(data?.lastModifiedMs || 0);
        const localTs = Number(appState?.lastModifiedMs || 0);
        const hasPending = localStorage.getItem(PENDING_SYNC_KEY) === "1";

        if (hasPending && localTs > serverTs && Array.isArray(appState.dailyRecords) && appState.dailyRecords.length > 0) {
          await pushStateToServer();
        } else if (data && Array.isArray(data.dailyRecords) && data.dailyRecords.length > 0) {
          appState = normalizeState(data);
          if (!appState.lastModifiedMs) appState.lastModifiedMs = serverTs || Date.now();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
          populateInputsFromState();
          renderAll();
          renderTimerView();
          if (WorkoutController) WorkoutController.render(appState);
        }
        $("sync-status-label").textContent = "PC 서버 동기화됨";
        $("settings-sync-info").textContent = `동기화 서버 연결됨 (${location.origin}). 클라우드 Gist를 연결하면 PC 없이도 5G/LTE에서 동기화됩니다.`;
      }
    } catch (e) {
      $("sync-status-label").textContent = "오프라인 캐시 모드";
      $("settings-sync-info").textContent = "현재 오프라인 캐시로 동작 중입니다. 클라우드 Gist를 연결하면 PC 없이도 실시간 동기화됩니다.";
    }
  }

  function showSwUpdateToast() {
    if (document.getElementById("sw-update-toast")) return;
    const toast = document.createElement("div");
    toast.id = "sw-update-toast";
    toast.className = "sw-update-toast";
    toast.innerHTML = `
      <span>새 업데이트가 준비되었습니다.</span>
      <button type="button" class="btn btn-energy btn-sm" id="btn-sw-reload">지금 새로고침</button>
    `;
    document.body.appendChild(toast);
    const btn = document.getElementById("btn-sw-reload");
    if (btn) {
      btn.addEventListener("click", () => window.location.reload());
    }
  }

  function initPwaAndOfflineSync() {
    if (IS_HTTP && "serviceWorker" in navigator) {
      let hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            reg.update().catch(() => {});
          }
        });
      }).catch((err) => {
        console.warn("SW registration skipped:", err);
      });
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController) {
          hadController = true;
          return;
        }
        // 공부 타이머나 운동 세션이 진행 중일 때는 강제 새로고침을 피하고 토스트로 안내
        showSwUpdateToast();
      });
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      const btn = $("btn-pwa-install");
      if (btn) btn.style.display = "inline-flex";
    });
    if ($("btn-pwa-install")) {
      $("btn-pwa-install").addEventListener("click", async () => {
        if (!deferredPwaPrompt) return;
        deferredPwaPrompt.prompt();
        await deferredPwaPrompt.userChoice;
        deferredPwaPrompt = null;
        $("btn-pwa-install").style.display = "none";
      });
    }
    window.addEventListener("online", () => {
      if (localStorage.getItem(PENDING_SYNC_KEY) === "1") {
        pushStateToServer();
      } else {
        tryLoadServerState();
      }
    });

    // 클라우드 Gist 동기화 설정 바인딩
    const CS = window.HSPC.CloudSync;
    if (CS && $("cloud-gh-token") && $("cloud-gist-id")) {
      const cfg = CS.loadConfig();
      $("cloud-gh-token").value = cfg.token;
      $("cloud-gist-id").value = cfg.gistId;
      updateCloudUiStatus(cfg.token && cfg.gistId ? "저장된 클라우드 설정 로드됨" : "토큰 입력 후 '새 Private Gist 자동 생성'을 누르세요.");

      $("btn-cloud-create").addEventListener("click", async () => {
        const tk = $("cloud-gh-token").value.trim();
        if (!tk) return alert("GitHub Personal Access Token을 먼저 입력하세요.");
        try {
          updateCloudUiStatus("Private Gist 생성 및 현재 데이터 업로드 중...");
          const gid = await CS.createPrivateGist(tk, appState);
          $("cloud-gist-id").value = gid;
          updateCloudUiStatus(`Private Gist 생성 완료! ID: ${gid} (스마트폰에도 동일하게 입력하세요)`);
          $("sync-status-label").textContent = "클라우드 동기화됨";
          alert(`Private Gist가 생성되었습니다!\n\nGist ID: ${gid}\n\n스마트폰 앱 설정에도 이 토큰과 Gist ID를 입력하면 PC 없이 5G/Wi-Fi에서 실시간 동기화됩니다.`);
        } catch (err) {
          updateCloudUiStatus(err.message);
          alert(err.message);
        }
      });

      $("btn-cloud-save").addEventListener("click", async () => {
        const tk = $("cloud-gh-token").value.trim();
        const gid = $("cloud-gist-id").value.trim();
        if (!tk || !gid) {
          CS.clearConfig();
          updateCloudUiStatus("클라우드 설정이 해제되었습니다.");
          return;
        }
        CS.saveConfig(tk, gid);
        updateCloudUiStatus("설정 저장됨 — 클라우드와 동기화 중...");
        await tryLoadServerState();
      });

      $("btn-cloud-sync-now").addEventListener("click", async () => {
        if (!CS.isConfigured()) return alert("먼저 토큰과 Gist ID를 저장하세요.");
        updateCloudUiStatus("양방향 동기화 실행 중...");
        await pushStateToServer();
        await tryLoadServerState();
      });

      $("btn-cloud-test").addEventListener("click", async () => {
        const tk = $("cloud-gh-token").value.trim();
        const gid = $("cloud-gist-id").value.trim();
        if (tk && gid) CS.saveConfig(tk, gid);
        try {
          const r = await CS.testConnection();
          updateCloudUiStatus(`연결 성공! (${r.isPublic ? "공개" : "비공개 Private"} Gist · 최근 갱신 ${r.updatedAt})`);
        } catch (err) {
          updateCloudUiStatus(err.message);
        }
      });
    }
  }

  function getLatestRecord() {
    return appState.dailyRecords[appState.dailyRecords.length - 1];
  }

  function $(id) {
    return document.getElementById(id);
  }

  function parseNum(el) {
    if (!el) return null;
    const raw = String(el.value || "").replace(/,/g, "").trim();
    if (raw === "" || raw === "-" || raw === "+") return null;
    const n = Number(raw);
    return Number.isNaN(n) ? null : n;
  }

  function formatCommaVal(val, allowSigned = false) {
    if (val === null || val === undefined || val === "") return "";
    const n = Number(String(val).replace(/,/g, ""));
    if (Number.isNaN(n)) return "";
    if (allowSigned && n > 0) return "+" + n.toLocaleString("en-US");
    return n.toLocaleString("en-US");
  }

  function syncSignButtonForInput(el) {
    if (!el || !el.id) return;
    const btn = document.querySelector(`.sign-toggle-btn[data-sign-target="${el.id}"]`);
    if (!btn) return;
    const v = String(el.value || "").trim();
    btn.classList.remove("is-neg", "is-pos");
    if (v.startsWith("-")) {
      btn.textContent = "-";
      btn.classList.add("is-neg");
    } else if (v.startsWith("+")) {
      btn.textContent = "+";
      btn.classList.add("is-pos");
    } else {
      btn.textContent = "±";
    }
  }

  function syncAllSignButtons() {
    document.querySelectorAll(".comma-signed").forEach((el) => syncSignButtonForInput(el));
  }

  function formatCommaInputLive(el, allowSigned) {
    let raw = String(el.value || "").replace(/,/g, "").replace(/[−–—]/g, "-");
    if (raw === "") {
      if (allowSigned) syncSignButtonForInput(el);
      return;
    }
    if (allowSigned) {
      // 후치 마이너스(예: 150000-) 또는 중간 마이너스 입력 시 부호 선두로 정규화
      const hasNeg = raw.startsWith("-") || raw.endsWith("-");
      const hasPos = !hasNeg && (raw.startsWith("+") || raw.endsWith("+"));
      const sign = hasNeg ? "-" : hasPos ? "+" : "";
      const digits = raw.replace(/[^\d]/g, "");
      if (!digits) {
        el.value = sign;
        syncSignButtonForInput(el);
        return;
      }
      el.value = sign + Number(digits).toLocaleString("en-US");
      syncSignButtonForInput(el);
      return;
    }
    const digits = raw.replace(/[^\d]/g, "");
    if (!digits) { el.value = ""; return; }
    el.value = Number(digits).toLocaleString("en-US");
  }

  function switchView(viewId) {
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.toggle("active", b.dataset.view === viewId));
    document.querySelectorAll(".view-section").forEach((s) => s.classList.toggle("active", s.id === viewId));
    $("page-title").textContent = VIEW_TITLES[viewId] || "HSPC";

    if (viewId === "view-dashboard") setTimeout(() => Chart.draw(), 20);
    else if (viewId === "view-analytics") setTimeout(() => renderAnalyticsView(), 20);
    else if (viewId === "view-calendar") renderCalendar();
    else if (viewId === "view-plan" && PlanController) PlanController.render(appState);
    else if (viewId === "view-study" && StudyController) StudyController.render(appState);
    else if (viewId === "view-workout" && WorkoutController) WorkoutController.render(appState);
    else if (viewId === "view-timer") renderTimerView();
  }

  function loadDateIntoDraft(dateStr) {
    const closed = appState.dailyRecords.find((r) => r.date === dateStr);
    const partial = appState.partialRecords && appState.partialRecords[dateStr];

    if (closed) {
      appState.activeDraft = {
        date: closed.date,
        dayOfWeek: closed.dayOfWeek,
        reRatingTrigger: closed.market.reRatingTrigger || "AUTO",
        actuals: JSON.parse(JSON.stringify(closed.actuals))
      };
    } else if (partial) {
      appState.activeDraft = {
        date: dateStr,
        dayOfWeek: Templates.getKoreanDayOfWeek(dateStr),
        reRatingTrigger: "AUTO",
        actuals: JSON.parse(JSON.stringify(partial.actuals))
      };
    } else {
      const fresh = window.HSPC.createInitialState().activeDraft;
      fresh.date = dateStr;
      fresh.dayOfWeek = Templates.getKoreanDayOfWeek(dateStr);
      fresh.reRatingTrigger = "AUTO";
      appState.activeDraft = fresh;
    }

    if (!Array.isArray(appState.activeDraft.actuals.infra.sleepSlots) || appState.activeDraft.actuals.infra.sleepSlots.length !== 48) {
      appState.activeDraft.actuals.infra.sleepSlots = new Array(48).fill(false);
    }

    saveState();
    populateInputsFromState();
    renderAll();
    switchView("view-input");
  }

  function renderSleepPicker() {
    const grid = $("sleep-slot-grid");
    const slots = appState.activeDraft.actuals.infra.sleepSlots || new Array(48).fill(false);

    grid.innerHTML = slots
      .map((active, idx) => {
        const hourNum = Math.floor(idx / 2) + 1;
        const isHalf = idx % 2 === 1;
        return `<div class="sleep-slot ${active ? "active" : ""}" data-slot-idx="${idx}" title="${hourNum}:${isHalf ? "30" : "00"}">${isHalf ? "" : hourNum}</div>`;
      })
      .join("");

    const applySlotMetrics = () => {
      const s = appState.activeDraft.actuals.infra.sleepSlots;
      const activeCount = s.filter(Boolean).length;
      const totalMinutes = activeCount * 30;
      const priorWeek = appState.dailyRecords.filter((r) => r.date < appState.activeDraft.date).slice(-6);
      const regScore = Engine.computeSleepRegularityFromSlots(priorWeek, s);

      appState.activeDraft.actuals.infra.totalSleepMinutes = activeCount > 0 ? totalMinutes : null;
      appState.activeDraft.actuals.infra.regularityScore = activeCount > 0 ? regScore : null;

      $("sleep-calc-hours").textContent = (totalMinutes / 60).toFixed(1);
      $("sleep-calc-reg").textContent = regScore.toFixed(1);
    };

    grid.querySelectorAll(".sleep-slot").forEach((cell) => {
      const idx = parseInt(cell.dataset.slotIdx, 10);
      cell.addEventListener("mousedown", (e) => {
        e.preventDefault();
        sleepDragging = true;
        sleepDragTargetVal = !slots[idx];
        slots[idx] = sleepDragTargetVal;
        cell.classList.toggle("active", sleepDragTargetVal);
        applySlotMetrics();
        saveState();
        renderAll();
      });
      cell.addEventListener("mouseenter", () => {
        if (!sleepDragging) return;
        slots[idx] = sleepDragTargetVal;
        cell.classList.toggle("active", sleepDragTargetVal);
        applySlotMetrics();
        saveState();
        renderAll();
      });
    });

    const totalMinutes = slots.filter(Boolean).length * 30;
    const priorWeek = appState.dailyRecords.filter((r) => r.date < appState.activeDraft.date).slice(-6);
    const regScore = Engine.computeSleepRegularityFromSlots(priorWeek, slots);
    $("sleep-calc-hours").textContent = (totalMinutes / 60).toFixed(1);
    $("sleep-calc-reg").textContent = regScore.toFixed(1);
  }

  function updateFieldStates() {
    const workedOut = $("in-hc-worked").value === "true";
    ["in-hc-routine", "in-hc-volume", "in-hc-upper"].forEach((id) => {
      $(id).disabled = !workedOut;
    });
    const mediaWorked = $("in-media-worked").value === "true";
    $("in-media-work").disabled = !mediaWorked;

    document.querySelectorAll(".req-field").forEach((el) => {
      const empty = String(el.value || "").trim() === "";
      el.classList.toggle("is-invalid", empty);
      if (el.parentElement) el.parentElement.classList.toggle("has-error", empty);
    });
  }

  function syncDraftFromInputs() {
    const d = appState.activeDraft;
    d.date = $("pm-date").value || d.date;
    d.dayOfWeek = Templates.getKoreanDayOfWeek(d.date);
    d.reRatingTrigger = $("pm-rerating-trigger").value;

    d.actuals.rnd.guidancePages = parseNum($("in-rnd-guidance")) ?? 0;
    d.actuals.rnd.completedPages = parseNum($("in-rnd-completed"));
    const hrs = parseNum($("in-rnd-hours"));
    const mins = parseNum($("in-rnd-mins"));
    d.actuals.rnd.studyMinutes = hrs === null && mins === null ? null : (hrs || 0) * 60 + (mins || 0);

    d.actuals.healthcare.workedOut = $("in-hc-worked").value === "true";
    d.actuals.healthcare.routineName = $("in-hc-routine").value;
    d.actuals.healthcare.volumeKg = d.actuals.healthcare.workedOut ? (parseNum($("in-hc-volume")) ?? 0) : 0;
    d.actuals.healthcare.upperVolumeKg = d.actuals.healthcare.workedOut ? (parseNum($("in-hc-upper")) ?? 0) : 0;
    d.actuals.healthcare.weightKg = parseNum($("in-hc-weight"));
    d.actuals.healthcare.kcal = parseNum($("in-hc-kcal"));
    d.actuals.healthcare.carbG = parseNum($("in-hc-carb"));
    d.actuals.healthcare.proteinG = parseNum($("in-hc-prot"));
    d.actuals.healthcare.fatG = parseNum($("in-hc-fat"));

    d.actuals.finance.income = parseNum($("in-fin-income"));
    d.actuals.finance.expense = parseNum($("in-fin-expense"));
    d.actuals.finance.fixedExpense = parseNum($("in-fin-fixed")) ?? 0;
    d.actuals.finance.stockDelta = parseNum($("in-fin-stock"));
    d.actuals.finance.depositDeltaExcluded = parseNum($("in-fin-deposit")) ?? 0;
    d.actuals.finance.partTimeMinutes = parseNum($("in-fin-parttime")) ?? 0;

    const mediaWorked = $("in-media-worked").value === "true";
    d.actuals.media.workSummary = mediaWorked ? $("in-media-work").value : "";

    updateFieldStates();
    saveState();
    renderAll();
  }

  function populateInputsFromState() {
    const d = appState.activeDraft;
    const wg = appState.weeklyGuidance;

    $("pm-date").value = d.date;
    $("pm-rerating-trigger").value = d.reRatingTrigger || "AUTO";

    const minToH = (m) => (m === null || m === undefined ? "" : String(Number((m / 60).toFixed(2))));

    $("wg-rnd-pages").value = formatCommaVal(wg.rnd.targetPages);
    $("wg-rnd-study-min").value = minToH(wg.rnd.targetStudyMinutes);
    $("wg-rnd-daily-min").value = minToH(wg.rnd.dailyTargetStudyMinutes);
    $("wg-hc-volume").value = formatCommaVal(wg.healthcare.targetWeeklyVolumeKg);
    $("wg-hc-kcal").value = formatCommaVal(wg.healthcare.targetKcal);
    $("wg-hc-protein").value = formatCommaVal(wg.healthcare.targetProteinG);
    $("wg-fin-limit").value = formatCommaVal(wg.finance.weeklyVariableLimit);
    $("wg-media-note").value = wg.media.note || "";
    $("wg-infra-min-sleep").value = minToH(wg.infra.minSleepMinutes);
    $("wg-infra-max-sleep").value = minToH(wg.infra.maxSleepMinutes);
    $("wg-infra-reg").value = formatCommaVal(wg.infra.minRegularity);

    // 실적발표 탭 차기 가이던스 입력란 동기화
    $("rep-wg-rnd-pages").value = formatCommaVal(wg.rnd.targetPages);
    $("rep-wg-rnd-study-min").value = minToH(wg.rnd.targetStudyMinutes);
    $("rep-wg-rnd-daily-min").value = minToH(wg.rnd.dailyTargetStudyMinutes);
    $("rep-wg-hc-volume").value = formatCommaVal(wg.healthcare.targetWeeklyVolumeKg);
    $("rep-wg-hc-kcal").value = formatCommaVal(wg.healthcare.targetKcal);
    $("rep-wg-hc-protein").value = formatCommaVal(wg.healthcare.targetProteinG);
    $("rep-wg-hc-carb-fat").value = `${wg.healthcare.targetCarbG || 0} / ${wg.healthcare.targetFatG || 0}`;
    $("rep-wg-fin-limit").value = formatCommaVal(wg.finance.weeklyVariableLimit);
    $("rep-wg-media-note").value = wg.media.note || "";
    $("rep-wg-infra-min-sleep").value = minToH(wg.infra.minSleepMinutes);
    $("rep-wg-infra-max-sleep").value = minToH(wg.infra.maxSleepMinutes);
    $("rep-wg-infra-reg").value = formatCommaVal(wg.infra.minRegularity);

    const last7W = appState.dailyRecords.slice(-7).map((r) => r.actuals?.healthcare?.weightKg).filter((w) => w > 0);
    if (last7W.length && $("rep-diet-weight-info")) {
      const avgW = last7W.reduce((s, w) => s + w, 0) / last7W.length;
      $("rep-diet-weight-info").textContent = `(지난주 평균 ${avgW.toFixed(1)}kg)`;
    }

    $("in-rnd-guidance").value = formatCommaVal(d.actuals.rnd.guidancePages);
    $("in-rnd-completed").value = formatCommaVal(d.actuals.rnd.completedPages);
    if (d.actuals.rnd.studyMinutes === null || d.actuals.rnd.studyMinutes === undefined) {
      $("in-rnd-hours").value = "";
      $("in-rnd-mins").value = "";
    } else {
      $("in-rnd-hours").value = String(Math.floor(d.actuals.rnd.studyMinutes / 60));
      $("in-rnd-mins").value = String(d.actuals.rnd.studyMinutes % 60);
    }

    $("in-hc-worked").value = d.actuals.healthcare.workedOut ? "true" : "false";
    $("in-hc-routine").value = d.actuals.healthcare.routineName || "";
    $("in-hc-volume").value = formatCommaVal(d.actuals.healthcare.volumeKg);
    $("in-hc-upper").value = formatCommaVal(d.actuals.healthcare.upperVolumeKg);
    $("in-hc-weight").value = d.actuals.healthcare.weightKg ?? "";
    $("in-hc-kcal").value = formatCommaVal(d.actuals.healthcare.kcal);
    $("in-hc-carb").value = formatCommaVal(d.actuals.healthcare.carbG);
    $("in-hc-prot").value = formatCommaVal(d.actuals.healthcare.proteinG);
    $("in-hc-fat").value = formatCommaVal(d.actuals.healthcare.fatG);

    $("in-fin-income").value = formatCommaVal(d.actuals.finance.income);
    $("in-fin-expense").value = formatCommaVal(d.actuals.finance.expense);
    $("in-fin-fixed").value = formatCommaVal(d.actuals.finance.fixedExpense);
    $("in-fin-stock").value = formatCommaVal(d.actuals.finance.stockDelta, true);
    $("in-fin-deposit").value = formatCommaVal(d.actuals.finance.depositDeltaExcluded, true);
    $("in-fin-parttime").value = formatCommaVal(d.actuals.finance.partTimeMinutes);

    const hasMedia = !!(d.actuals.media.workSummary && d.actuals.media.workSummary.trim());
    $("in-media-worked").value = hasMedia ? "true" : "false";
    $("in-media-work").value = d.actuals.media.workSummary || "";

    renderSleepPicker();
    syncAllSignButtons();
    updateFieldStates();
  }

  function getLatestInbodySummary() {
    const list = appState.inbodySeries || [];
    if (!list.length) return { latest: null, avg4w: null };
    const latest = list[list.length - 1];
    const recent4 = list.slice(-4);
    const avg = (key) => recent4.reduce((s, r) => s + Number(r[key] || 0), 0) / recent4.length;
    return {
      latest,
      avg4w: {
        muscleKg: avg("muscleKg"),
        fatPct: avg("fatPct"),
        fatKg: avg("fatKg")
      }
    };
  }

  function getCurrentWeekStartStr(todayStr) {
    const d = new Date(todayStr + "T09:00:00");
    const sun = new Date(d);
    sun.setDate(d.getDate() - d.getDay());
    const y = sun.getFullYear();
    const m = String(sun.getMonth() + 1).padStart(2, "0");
    const day = String(sun.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function computeScopedFinancials(scope) {
    const latest = getLatestRecord();
    const weekStartStr = getCurrentWeekStartStr(window.HSPC.getTodayLocalStr());
    const committedThisWeek = appState.dailyRecords.filter((r) => r.date >= weekStartStr);
    const committedDates = new Set(committedThisWeek.map((r) => r.date));
    const partialThisWeek = Object.values(appState.partialRecords || {})
      .filter((p) => p && p.date >= weekStartStr && !committedDates.has(p.date))
      .map((p) => ({ date: p.date, dayOfWeek: p.dayOfWeek, actuals: p.actuals, market: { close: latest.market.close } }));
    const weekSlice = committedThisWeek.concat(partialThisWeek);
    const inbody = getLatestInbodySummary().latest || { muscleKg: 31.7, fatKg: 14.5 };
    const openFin = Engine.computeWeeklyFinancials(
      weekSlice,
      appState.dailyRecords,
      appState.company,
      appState.weeklyEarningsHistory,
      latest.market.close,
      inbody,
      0,
      0
    );
    if (scope !== "4Q") return openFin;

    const allFin = Engine.computeWeeklyFinancials(
      appState.dailyRecords,
      appState.dailyRecords,
      appState.company,
      appState.weeklyEarningsHistory,
      latest.market.close,
      inbody,
      0,
      0
    );
    const closedWeeks = (appState.weeklyEarningsHistory || []).slice(0, 5);
    const sumIsField = (k) => closedWeeks.reduce((s, w) => s + (w.incomeStatement?.[k] || 0), 0) + (openFin.incomeStatement[k] || 0);
    return {
      ...allFin,
      incomeStatement: {
        revenue: sumIsField("revenue"),
        rndRev: sumIsField("rndRev"),
        hcRev: sumIsField("hcRev"),
        infraRev: sumIsField("infraRev"),
        cogs: sumIsField("cogs"),
        grossProfit: sumIsField("grossProfit"),
        depreciation: sumIsField("depreciation"),
        sga: sumIsField("sga"),
        operatingProfit: sumIsField("operatingProfit"),
        nonOpProfit: sumIsField("nonOpProfit"),
        financialIncome: sumIsField("financialIncome"),
        netIncome: sumIsField("netIncome")
      },
      metrics: openFin.metrics
    };
  }

  function renderMissingAlerts(todayStr) {
    const missing = Engine.detectMissingEntries(appState.dailyRecords, appState.partialRecords, todayStr);
    const badge = $("nav-missing-count");
    const banner = $("missing-banner");

    if (!missing.length) {
      badge.style.display = "none";
      banner.style.display = "none";
      return;
    }

    badge.style.display = "inline-block";
    badge.textContent = String(missing.length);
    banner.style.display = "flex";

    const todayMissing = missing.some((m) => m.isToday);
    $("missing-banner-title").textContent = `미입력 데이터 ${missing.length}건 (${todayMissing ? "오늘 실적 미입력" : "과거 누락분 존재"})`;
    $("missing-pills").innerHTML = missing
      .map((item) => {
        const shortDate = item.date.slice(5);
        const tag = item.isToday ? "오늘" : item.isPartial ? "부분" : "미입력";
        return `<button class="missing-pill ${item.isToday ? "is-today" : ""}" data-missing-date="${item.date}">${shortDate}(${item.dayOfWeek}) · ${tag}</button>`;
      })
      .join("");

    document.querySelectorAll("[data-missing-date]").forEach((btn) => {
      btn.addEventListener("click", () => loadDateIntoDraft(btn.dataset.missingDate));
    });
  }

  function renderAll() {
    const todayStr = window.HSPC.getTodayLocalStr();
    const todayDow = Templates.getKoreanDayOfWeek(todayStr);
    $("hdr-today-date").textContent = `기준일 ${todayStr} (${todayDow})`;

    renderMissingAlerts(todayStr);

    const latest = getLatestRecord();
    const priorRecords = appState.dailyRecords.filter((r) => r.date < appState.activeDraft.date);
    const prevClose = priorRecords.length ? priorRecords[priorRecords.length - 1].market.close : latest.market.close;
    const sim = Engine.simulateDailyMarket(appState.activeDraft, prevClose, appState.weeklyGuidance, appState.company, priorRecords);

    const weeklyFin = computeScopedFinancials("50W");
    const displayFin = computeScopedFinancials(finScope);

    const m = latest.market;
    const modeCfg = C.SENSITIVITY_MODES[m.sensitivityMode] || C.SENSITIVITY_MODES.DAILY_FROZEN;
    $("hdr-mode-badge").className = `badge ${modeCfg.badgeClass}`;
    $("hdr-mode-badge").textContent = modeCfg.label;
    $("hdr-week-label").textContent = appState.weeklyGuidance.weekLabel;
    $("hdr-shares").textContent = `${appState.company.sharesOutstanding.toLocaleString()}주`;

    // 장중 실시간 주가(IntradayEngine) 동기화: 정규장 08:00~20:00 LIVE + 다일 5분봉 연속 연결
    const Intraday = window.HSPC.IntradayEngine;
    const todayClosed = appState.dailyRecords.some((r) => r.date === todayStr);
    let liveInfo = null;
    if (Intraday) {
      const basePrevClose = todayClosed
        ? prevClose
        : latest.market.close;
      liveInfo = Intraday.getSummary(appState, basePrevClose);
      const combined5m = Intraday.getCombinedIntradayBars(appState);
      Chart.setIntradayData(combined5m, liveInfo.prevClose);
    }

    const isMarketOpenNow = !todayClosed && liveInfo && liveInfo.sessionStatus === "OPEN";
    const useLiveQuote = !todayClosed && liveInfo && liveInfo.barCount > 0;
    const dispPrice = useLiveQuote ? liveInfo.close : m.close;
    const dispChange = useLiveQuote ? liveInfo.changeWon : m.change;
    const dispPct = useLiveQuote ? liveInfo.changePct : m.changePct;
    const dispMcap = dispPrice * appState.company.sharesOutstanding;
    const priceCls = dispChange > 0 ? "text-up" : dispChange < 0 ? "text-down" : "";
    const arrow = dispChange > 0 ? "▲" : dispChange < 0 ? "▼" : "-";
    $("kpi-price-date").innerHTML = isMarketOpenNow
      ? `${todayStr.slice(5)} <span class="badge badge-up" style="font-size:10px;padding:1px 5px;margin-left:3px;">LIVE</span>`
      : !todayClosed && liveInfo
        ? `${todayStr.slice(5)} <span class="badge badge-neutral" style="font-size:10px;padding:1px 5px;margin-left:3px;">장마감</span>`
        : latest.date.slice(5);
    $("hdr-price").textContent = `${dispPrice.toLocaleString()}원`;
    $("hdr-change").className = `kpi-delta ${priceCls}`;
    $("hdr-change").textContent = `${arrow} ${Math.abs(dispPct)}% (${dispChange >= 0 ? "+" : ""}${dispChange.toLocaleString()})`;

    $("hdr-mcap").textContent = `${(dispMcap / 100000000).toFixed(1)}억`;
    $("hdr-buyback").textContent = `${appState.company.sharesOutstanding.toLocaleString()}주`;

    const rndPct = Math.round((weeklyFin.kpis.rndStudyMin / Math.max(1, appState.weeklyGuidance.rnd.targetStudyMinutes)) * 100);
    $("kpi-rnd-pct").textContent = `${rndPct}%`;
    $("kpi-rnd-sub").textContent = `${Templates.formatDuration(weeklyFin.kpis.rndStudyMin)} / ${Templates.formatDuration(appState.weeklyGuidance.rnd.targetStudyMinutes)}`;

    $("hdr-per").textContent = `${weeklyFin.metrics.per}x`;
    $("hdr-eps").textContent = `EPS ${weeklyFin.metrics.eps.toLocaleString()}원`;

    // 듀오링고 감성 일일 모멘텀 & 스트릭 갱신
    const streakDays = appState.dailyRecords.length;
    if ($("duo-streak-text")) $("duo-streak-text").textContent = `누적 ${streakDays}일 기록`;
    const todayLogs = (appState.studyTimer?.logs || []).filter((l) => l.date === todayStr);
    const timerMinsToday = todayLogs.reduce((s, l) => s + (l.minutes || 0), 0);
    const draftMinsToday = appState.activeDraft?.date === todayStr ? (appState.activeDraft.actuals?.rnd?.studyMinutes || 0) : 0;
    const todayStudyMin = Math.max(timerMinsToday, draftMinsToday);
    const dailyGoalMin = Math.max(60, appState.weeklyGuidance?.rnd?.dailyTargetStudyMinutes || 240);
    const duoPct = Math.min(100, Math.round((todayStudyMin / dailyGoalMin) * 100));
    if ($("duo-study-meta")) $("duo-study-meta").textContent = `${Templates.formatDuration(todayStudyMin)} / ${Templates.formatDuration(dailyGoalMin)}`;
    if ($("duo-study-bar")) $("duo-study-bar").style.width = `${duoPct}%`;
    if ($("duo-greeting")) {
      $("duo-greeting").textContent = duoPct >= 100
        ? "오늘 순공 목표를 달성했습니다!"
        : duoPct >= 50
          ? "좋은 흐름입니다. 목표까지 조금만 더!"
          : "오늘도 좋은 성과를 만들어 보세요";
    }

    const draftHasInput =
      (appState.activeDraft.actuals.rnd.completedPages || 0) > 0 ||
      (appState.activeDraft.actuals.rnd.studyMinutes || 0) > 0 ||
      appState.activeDraft.actuals.healthcare.workedOut;
    let previewBar = null;
    if (draftHasInput) {
      previewBar = { date: appState.activeDraft.date, dayOfWeek: appState.activeDraft.dayOfWeek, market: sim.market };
    } else if (!todayClosed && Intraday && liveInfo) {
      previewBar = Intraday.buildPreviewBar(appState, liveInfo.prevClose);
    }

    Chart.setData(appState.dailyRecords, previewBar);

    const pm = sim.preMarket;
    const sm = sim.market;
    const liveCls = sm.change > 0 ? "text-up" : sm.change < 0 ? "text-down" : "";
    $("live-preview-price").className = `tabular ${liveCls}`;
    $("live-preview-price").textContent = `예상 시가 ${pm.expectedOpen.toLocaleString()}원 → 종가 ${sm.close.toLocaleString()}원 (${sm.changePct > 0 ? "+" : ""}${sm.changePct}%)`;
    $("live-preview-ohlc").textContent = `고가 ${sm.high.toLocaleString()} · 저가 ${sm.low.toLocaleString()}`;
    $("pm-shock-badge").innerHTML = pm.infraShock
      ? `<span class="badge badge-shock">수면 4h 미만 쇼크</span>`
      : `<span class="badge ${pm.modeCfg.badgeClass}">자동 판정: ${pm.modeCfg.label}</span>`;

    const targetRec = appState.dailyRecords.find((r) => r.date === selectedCloseDate) || latest;
    const targetEval = Engine.scoreDivisions(targetRec.actuals, appState.weeklyGuidance);
    renderFinanceAndReports(targetRec, targetEval, displayFin, weeklyFin);
    renderRightColumn(weeklyFin);

    if ($("view-analytics").classList.contains("active")) renderAnalyticsView();
    if ($("view-calendar").classList.contains("active")) renderCalendar();
    if ($("view-plan").classList.contains("active") && PlanController) PlanController.render(appState);
  }

  // 공부 타이머 (열품타 대체)
  function formatClock(sec) {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  }

  function getElapsedTimerSeconds() {
    const st = appState.studyTimer;
    if (!st.running || !st.startedAtMs) return st.accumulatedSec || 0;
    return (st.accumulatedSec || 0) + Math.floor((Date.now() - st.startedAtMs) / 1000);
  }

  function parseHHMMToMin(str) {
    const m = String(str || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const mm = parseInt(m[2], 10);
    if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
    return h * 60 + mm;
  }

  function formatKoTime(totalMin, plusOneDay) {
    const norm = ((totalMin % 1440) + 1440) % 1440;
    const h24 = Math.floor(norm / 60);
    const mm = norm % 60;
    const ampm = h24 < 12 ? "오전" : "오후";
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${ampm} ${h12}:${String(mm).padStart(2, "0")}${plusOneDay ? "⁺¹" : ""}`;
  }

  function formatDurationShortKo(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    const h = Math.floor(m / 60);
    const r = m % 60;
    if (h > 0 && r > 0) return `${h}시간 ${r}분`;
    if (h > 0) return `${h}시간`;
    return `${r}분`;
  }

  function formatHourGutter(h24) {
    if (h24 === 0 || h24 === 24) return "12 AM";
    if (h24 === 12) return "12 PM";
    return h24 < 12 ? `${h24} AM` : `${h24 - 12} PM`;
  }

  function shiftDateStr(dateStr, deltaDays) {
    const d = new Date(dateStr + "T12:00:00");
    d.setDate(d.getDate() + deltaDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function hexToRgba(hex, alpha) {
    const clean = String(hex || "#2563EB").replace("#", "");
    const r = parseInt(clean.slice(0, 2), 16) || 37;
    const g = parseInt(clean.slice(2, 4), 16) || 99;
    const b = parseInt(clean.slice(4, 6), 16) || 235;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function updateModalDurationPreview() {
    const prevEl = $("tl-edit-duration-preview");
    if (!prevEl) return;
    const sMin = parseHHMMToMin($("tl-edit-start")?.value);
    const eMin = parseHHMMToMin($("tl-edit-end")?.value);
    if (sMin === null || eMin === null) {
      prevEl.textContent = "시작·종료 시간을 입력하세요.";
      return;
    }
    const diff = eMin > sMin ? eMin - sMin : (1440 - sMin) + eMin;
    const wrapTag = eMin <= sMin ? " (익일 종료)" : "";
    prevEl.textContent = `소요시간: ${formatDurationShortKo(diff)}${wrapTag}`;
  }

  function openTimerLogModal(logId) {
    const log = (appState.studyTimer.logs || []).find((l) => l.id === logId);
    const modal = $("timer-log-modal");
    if (!log || !modal) return;
    editingTimerLogId = logId;
    if ($("tl-edit-subj")) $("tl-edit-subj").value = log.subject || "헌법";
    const validS = parseHHMMToMin(log.startTime) !== null;
    const validE = parseHHMMToMin(log.endTime) !== null;
    if (validS && validE) {
      $("tl-edit-start").value = log.startTime;
      $("tl-edit-end").value = log.endTime;
    } else {
      const now = new Date();
      const dur = Math.max(1, Number(log.minutes) || 30);
      const startDt = new Date(now.getTime() - dur * 60000);
      const pad = (n) => String(n).padStart(2, "0");
      $("tl-edit-start").value = `${pad(startDt.getHours())}:${pad(startDt.getMinutes())}`;
      $("tl-edit-end").value = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
    }
    updateModalDurationPreview();
    modal.style.display = "flex";
    modal.setAttribute("aria-hidden", "false");
  }

  function closeTimerLogModal() {
    const modal = $("timer-log-modal");
    editingTimerLogId = null;
    if (modal) {
      modal.style.display = "none";
      modal.setAttribute("aria-hidden", "true");
    }
  }

  function renderTimerView() {
    const st = appState.studyTimer;
    document.querySelectorAll("#timer-subject-pills .subj-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.subj === st.subject);
    });
    if ($("timer-active-subj-label")) {
      $("timer-active-subj-label").textContent = st.subject;
      const sc = TIMER_SUBJECT_COLORS[st.subject] || "#2563EB";
      $("timer-active-subj-label").style.background = hexToRgba(sc, 0.12);
      $("timer-active-subj-label").style.color = sc;
    }
    if ($("timer-manual-subj")) $("timer-manual-subj").value = st.subject;
    const elapsedStr = formatClock(getElapsedTimerSeconds());
    $("timer-clock-display").textContent = elapsedStr;
    if ($("timer-mini-clock")) $("timer-mini-clock").textContent = elapsedStr;
    if ($("btn-toggle-timer-drawer")) $("btn-toggle-timer-drawer").classList.toggle("is-running", !!st.running);
    $("btn-timer-start").textContent = st.running ? "일시정지" : "시작";
    $("btn-timer-stop").disabled = getElapsedTimerSeconds() === 0 && !st.running;

    if (st.running && !timerUiInterval) {
      timerUiInterval = setInterval(() => {
        const s = formatClock(getElapsedTimerSeconds());
        $("timer-clock-display").textContent = s;
        if ($("timer-mini-clock")) $("timer-mini-clock").textContent = s;
      }, 1000);
    } else if (!st.running && timerUiInterval) {
      clearInterval(timerUiInterval);
      timerUiInterval = null;
    }

    const todayStr = window.HSPC.getTodayLocalStr();
    if (!timerViewDate) timerViewDate = todayStr;
    const viewLogs = (st.logs || []).filter((l) => l.date === timerViewDate);

    // 날짜 헤더
    if ($("timer-tl-date-label")) {
      const dObj = new Date(timerViewDate + "T12:00:00");
      const dow = Templates.getKoreanDayOfWeek(timerViewDate);
      $("timer-tl-date-label").textContent = `${dObj.getMonth() + 1}. ${dObj.getDate()} (${dow})`;
    }

    // 과목별 공부시간 요약
    const subjTotals = {};
    let dayTotalMins = 0;
    viewLogs.forEach((l) => {
      const m = Number(l.minutes) || 0;
      subjTotals[l.subject] = (subjTotals[l.subject] || 0) + m;
      dayTotalMins += m;
    });
    if ($("timer-tl-total")) $("timer-tl-total").textContent = formatDurationShortKo(dayTotalMins);

    const entries = Object.entries(subjTotals).sort((a, b) => b[1] - a[1]);
    $("timer-subject-summary").querySelector("tbody").innerHTML = entries.length
      ? entries.map(([s, m]) => {
          const col = TIMER_SUBJECT_COLORS[s] || "#2563EB";
          return `<tr><td><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${col};margin-right:6px;"></span>${s}</td><td><strong>${Templates.formatDuration(m)}</strong></td></tr>`;
        }).join("")
      : `<tr><td colspan="2" class="page-subtitle">기록 없음</td></tr>`;

    // 타임라인 세로 시간축 렌더링 (참고 이미지 구조 → HSPC 화이트모드)
    const timed = [];
    const untimed = [];
    viewLogs.forEach((l) => {
      const sMin = parseHHMMToMin(l.startTime);
      const eMin = parseHHMMToMin(l.endTime);
      if (sMin !== null && eMin !== null) {
        const wraps = eMin <= sMin;
        const endAbs = wraps ? eMin + 1440 : eMin;
        timed.push({ log: l, sMin, eMin, endAbs, wraps });
      } else {
        untimed.push(l);
      }
    });
    timed.sort((a, b) => a.sMin - b.sMin);

    const mount = $("timer-timeline-mount");
    if (mount) {
      let minHour = 18;
      let maxHour = 23;
      if (timed.length > 0) {
        minHour = Math.max(0, Math.floor(Math.min(...timed.map((t) => t.sMin)) / 60) - 1);
        maxHour = Math.min(24, Math.ceil(Math.max(...timed.map((t) => Math.min(1440, t.endAbs))) / 60) + 1);
        if (maxHour - minHour < 5) maxHour = Math.min(24, minHour + 5);
      } else {
        const curH = new Date().getHours();
        minHour = Math.max(0, curH - 3);
        maxHour = Math.min(24, minHour + 6);
      }

      const PX_PER_HOUR = 56;
      const PX_PER_MIN = PX_PER_HOUR / 60;
      const gridH = (maxHour - minHour) * PX_PER_HOUR;
      const startAxisMin = minHour * 60;

      const hourRows = [];
      for (let h = minHour; h <= maxHour; h++) {
        const y = (h - minHour) * PX_PER_HOUR;
        hourRows.push(`<div class="tl-hour-row" style="top:${y}px;"><span class="tl-hour-label tabular">${formatHourGutter(h)}</span><span class="tl-hour-line"></span></div>`);
      }

      const blocks = [];
      const gaps = [];
      timed.forEach((item, idx) => {
        const l = item.log;
        const col = TIMER_SUBJECT_COLORS[l.subject] || "#2563EB";
        const bg = hexToRgba(col, 0.08);
        const topPx = Math.max(0, (item.sMin - startAxisMin) * PX_PER_MIN);
        const spanEnd = Math.min(maxHour * 60, item.endAbs);
        const rawH = Math.max(0, (spanEnd - item.sMin) * PX_PER_MIN);
        const hPx = Math.max(30, rawH);

        // 좌측 집중 세그먼트 레일 (일시정지 구간 반영)
        let railSegsHtml = `<span class="tl-rail-seg" style="top:0%;height:100%;"></span>`;
        if (Array.isArray(l.segments) && l.segments.length > 1) {
          const baseStart = l.segments[0].startMs;
          const baseEnd = Math.max(baseStart + 60000, l.segments[l.segments.length - 1].endMs);
          const totalSpan = baseEnd - baseStart;
          railSegsHtml = l.segments.map((seg) => {
            const pTop = Math.max(0, Math.min(100, ((seg.startMs - baseStart) / totalSpan) * 100));
            const pH = Math.max(6, Math.min(100 - pTop, ((seg.endMs - seg.startMs) / totalSpan) * 100));
            return `<span class="tl-rail-seg" style="top:${pTop.toFixed(1)}%;height:${pH.toFixed(1)}%;"></span>`;
          }).join("");
        }

        const timeText = `${formatKoTime(item.sMin, false)}-${formatKoTime(item.eMin, item.wraps)}`;
        const showTimeSub = hPx >= 36;
        blocks.push(`
          <button type="button" class="tl-block" data-tl-log-id="${l.id}" style="top:${topPx.toFixed(1)}px;height:${hPx.toFixed(1)}px;--tl-color:${col};background:${bg};" title="${l.subject} · ${timeText} (${formatDurationShortKo(l.minutes)})">
            <span class="tl-rail">${railSegsHtml}</span>
            <span class="tl-block-top">
              <span class="tl-block-subj">${l.subject}</span>
              <span class="tl-block-dur tabular">${formatDurationShortKo(l.minutes)}</span>
            </span>
            ${showTimeSub ? `<span class="tl-block-time tabular">${timeText}</span>` : ""}
          </button>
        `);

        // 연속 세션 사이 15분 이상 유휴 간격 표시
        if (idx < timed.length - 1) {
          const nextItem = timed[idx + 1];
          const gapMins = nextItem.sMin - item.endAbs;
          if (gapMins >= 15) {
            const gapTop = topPx + hPx + 4;
            const gapStr = `${formatKoTime(item.eMin, item.wraps)}-${formatKoTime(nextItem.sMin, false)}`;
            gaps.push(`<div class="tl-gap-row tabular" style="top:${gapTop.toFixed(1)}px;"><span>${gapStr}</span><span>${formatDurationShortKo(gapMins)}</span></div>`);
          }
        }
      });

      mount.innerHTML = `
        <div class="tl-grid" style="height:${gridH + 14}px;">
          <div class="tl-track-guides"></div>
          ${hourRows.join("")}
          ${gaps.join("")}
          ${blocks.length ? blocks.join("") : `<div style="position:absolute;left:54px;right:12px;top:${Math.round(gridH * 0.35)}px;text-align:center;font-size:12px;color:#94a3b8;">측정 기록이 없습니다</div>`}
        </div>
      `;

      mount.querySelectorAll("[data-tl-log-id]").forEach((btn) => {
        btn.addEventListener("click", () => openTimerLogModal(btn.dataset.tlLogId));
      });
    }

    // 기존 "직접입력" 시간 미지정 로그 칩 (클릭하여 시간대 지정/삭제 가능)
    const unschedEl = $("timer-logs-list");
    if (unschedEl) {
      unschedEl.innerHTML = untimed.map((l) => {
        const col = TIMER_SUBJECT_COLORS[l.subject] || "#2563EB";
        return `<button type="button" class="tl-unscheduled-chip" data-tl-log-id="${l.id}"><span style="width:7px;height:7px;border-radius:50%;background:${col};display:inline-block;"></span>${l.subject} · ${formatDurationShortKo(l.minutes)}</button>`;
      }).join("");
      unschedEl.querySelectorAll("[data-tl-log-id]").forEach((btn) => {
        btn.addEventListener("click", () => openTimerLogModal(btn.dataset.tlLogId));
      });
    }
  }

  // 핵심 지표 (사업부별 차트 + 좌우 팬 지원)
  function renderAnalyticsView() {
    const opts = { tf: perfTf, indicators: perfIndicators };
    const recs = appState.dailyRecords;

    if (activeDivPane === "div-rnd") {
      const studySeries = recs.map((r) => ({ date: r.date, value: Number(((r.actuals.rnd.studyMinutes || 0) / 60).toFixed(2)) }));
      const pageSeries = recs.map((r) => ({ date: r.date, value: Number(r.actuals.rnd.completedPages || 0) }));
      PerfCharts.drawBarLineChart($("perf-rnd-study"), studySeries, { tf: perfTf, unit: "h", decimals: 1, goalLine: 4.0, height: 440 });
      PerfCharts.drawBarLineChart($("perf-rnd-pages"), pageSeries, { tf: perfTf, unit: "단위", decimals: 0, goalLine: 54, height: 440, barColor: "#7dd3fc", lineColor: "#0284c7" });
    } else if (activeDivPane === "div-hc") {
      const weightSeries = PerfCharts.buildCombinedWeightSeries(appState);
      PerfCharts.drawIndicatorChart($("perf-hc-weight"), weightSeries, { ...opts, unit: "kg", decimals: 1, goalLine: 70.0, height: 670 });
      PerfCharts.drawInbodyLineChart($("perf-ib-muscle"), appState.inbodySeries, "muscleKg", "골격근량", "kg", "#2563eb");
      PerfCharts.drawInbodyLineChart($("perf-ib-fatpct"), appState.inbodySeries, "fatPct", "체지방률", "%", "#e5404b");
      PerfCharts.drawInbodyLineChart($("perf-ib-fatkg"), appState.inbodySeries, "fatKg", "체지방량", "kg", "#059669");
      const volSeries = recs.map((r) => ({ date: r.date, value: Number(r.actuals.healthcare.volumeKg || 0) }));
      PerfCharts.drawBarLineChart($("perf-hc-volume"), volSeries, { tf: perfTf, unit: "kg", decimals: 0, height: 380, barColor: "#6ee7b7", lineColor: "#059669" });
    } else if (activeDivPane === "div-fin") {
      renderSavingsCards();
      let cumNet = 0;
      const netSeries = recs.map((r) => {
        cumNet += (r.actuals.finance.income || 0) - (r.actuals.finance.expense || 0);
        return { date: r.date, value: cumNet };
      });
      let cumStk = 0;
      const stkSeries = recs.map((r) => {
        cumStk += r.actuals.finance.stockDelta || 0;
        return { date: r.date, value: cumStk };
      });
      PerfCharts.drawIndicatorChart($("perf-fin-net"), netSeries, { ...opts, unit: "원", decimals: 0, height: 540 });
      PerfCharts.drawIndicatorChart($("perf-fin-stock"), stkSeries, { ...opts, unit: "원", decimals: 0, height: 540 });
    } else if (activeDivPane === "div-infra") {
      const monthVal = $("sleep-month-picker").value || window.HSPC.getTodayLocalStr().slice(0, 7);
      $("sleep-month-picker").value = monthVal;
      PerfCharts.drawMonthlySleepHeatmap($("perf-sleep-heatmap"), appState, monthVal);
      renderInfraEarnings();
    }
  }

  function renderInfraEarnings() {
    const canvas = $("perf-infra-earnings");
    if (!canvas) return;
    const todayStr = window.HSPC.getTodayLocalStr();
    if ($("infra-fin-asof")) $("infra-fin-asof").textContent = `${todayStr.replace(/-/g, ".")} 기준`;

    const closed = appState.weeklyEarningsHistory || [];
    const curWeekFin = computeScopedFinancials("50W");
    const metricLabels = { revenue: "매출", operatingProfit: "영업이익", netIncome: "당기순이익" };
    const mLabel = metricLabels[infraFinMetric] || "매출";
    let items = [];

    if (infraFinTf === "W") {
      items = closed.map((w) => ({
        label: w.weekLabel.split(" ")[0],
        value: w.incomeStatement[infraFinMetric] || 0,
        isEstimate: false
      }));
      items.push({
        label: "진행중",
        value: curWeekFin.incomeStatement[infraFinMetric] || 0,
        isEstimate: true
      });
    } else if (infraFinTf === "M") {
      const nov = closed.filter((w) => w.closedAt <= "2026-11-30");
      const decClosed = closed.filter((w) => w.closedAt > "2026-11-30");
      const sumM = (arr, extra = 0) => arr.reduce((s, w) => s + (w.incomeStatement[infraFinMetric] || 0), 0) + extra;
      items = [
        { label: "26.11", value: sumM(nov), isEstimate: false },
        { label: "26.12(추정)", value: sumM(decClosed, curWeekFin.incomeStatement[infraFinMetric] || 0), isEstimate: true }
      ];
    } else {
      const fin4Q = computeScopedFinancials("4Q");
      const target27 = infraFinMetric === "revenue" ? 4000000000 : infraFinMetric === "operatingProfit" ? 2800000000 : 2500000000;
      items = [
        { label: "2026(4Q)", value: fin4Q.incomeStatement[infraFinMetric] || 0, isEstimate: false },
        { label: "2027(목표)", value: target27, isEstimate: true }
      ];
    }

    const latest = items[items.length - 1];
    const fmtEok = (v) => `${(v / 100000000).toFixed(2)}억원`;
    if ($("infra-fin-summary")) {
      $("infra-fin-summary").innerHTML = `
        <span><strong>${latest.label}</strong> · <span style="color:${latest.isEstimate ? "#64748b" : "#f97316"};">●</span> ${mLabel}</span>
        <strong class="tabular">${latest.isEstimate ? "추정/목표 " : ""}${fmtEok(latest.value)}</strong>
      `;
    }
    PerfCharts.drawInfraEarningsChart(canvas, items, mLabel);
  }

  function renderSavingsCards() {
    const sav = appState.savingsAccounts;
    const todayStr = window.HSPC.getTodayLocalStr();
    const countMonthly22 = (fromDate, toDate) => {
      let cnt = 0;
      const start = new Date(fromDate + "T09:00:00");
      const end = new Date(toDate + "T09:00:00");
      const cur = new Date(start.getFullYear(), start.getMonth(), sav.monthlyDay || 22);
      if (cur <= start) cur.setMonth(cur.getMonth() + 1);
      while (cur <= end) { cnt += 1; cur.setMonth(cur.getMonth() + 1); }
      return cnt;
    };
    const cycles = countMonthly22(sav.asOfDate, todayStr);
    let total = 0;
    const cardsHtml = sav.accounts
      .map((acc) => {
        const currentBal = acc.balance + cycles * acc.monthlyDeposit;
        total += currentBal;
        return `
        <div class="subcard">
          <div class="kpi-label">${acc.name}</div>
          <div class="kpi-value tabular" style="font-size:19px;">${currentBal.toLocaleString()}원</div>
          <div class="page-subtitle">매월 ${sav.monthlyDay}일 +${acc.monthlyDeposit.toLocaleString()}원</div>
        </div>`;
      })
      .join("");

    $("savings-asof-label").textContent = `기준일 ${todayStr} (자동 적립 ${cycles}회)`;
    $("savings-cards").innerHTML =
      cardsHtml +
      `<div class="subcard" style="background:#eff6ff;border-color:#bfdbfe;">
        <div class="kpi-label">예적금 합계</div>
        <div class="kpi-value tabular text-down" style="font-size:19px;">${total.toLocaleString()}원</div>
        <div class="page-subtitle">월 적립 합계 720,000원</div>
      </div>`;
  }

  function renderFinanceAndReports(rec, divEval, finDisplay, weeklyFin) {
    const is = finDisplay.incomeStatement;
    const m = finDisplay.metrics;
    const fmt = (n) => `${n >= 0 ? "" : "-"}${Math.abs(n).toLocaleString()}원`;
    if ($("fin-scope-badge")) $("fin-scope-badge").textContent = finScope;

    $("weekly-is-table").querySelector("tbody").innerHTML = `
      <tr><td>매출액 (R&D·헬스케어·경영지원)</td><td><strong>${fmt(is.revenue)}</strong></td></tr>
      <tr><td>매출원가</td><td>${fmt(is.cogs)}</td></tr>
      <tr><td>매출총이익</td><td>${fmt(is.grossProfit)}</td></tr>
      <tr><td>감가상각비</td><td>${fmt(is.depreciation)}</td></tr>
      <tr><td>판관비</td><td>${fmt(is.sga)}</td></tr>
      <tr><td>영업이익</td><td class="${is.operatingProfit >= 0 ? "text-up" : "text-down"}"><strong>${fmt(is.operatingProfit)}</strong></td></tr>
      <tr><td>영업외손익</td><td class="text-down">${fmt(is.nonOpProfit)}</td></tr>
      <tr><td>금융수익/비용</td><td class="${is.financialIncome >= 0 ? "text-up" : "text-down"}">${fmt(is.financialIncome)}</td></tr>
      <tr><td><strong>당기순이익</strong></td><td class="${is.netIncome >= 0 ? "text-up" : "text-down"}"><strong>${fmt(is.netIncome)}</strong></td></tr>
    `;

    $("weekly-metrics-table").querySelector("tbody").innerHTML = `
      <tr><td>기말 현금 잔고</td><td><strong>${m.endingCash.toLocaleString()}원</strong></td></tr>
      <tr><td>발행주식수</td><td><strong>${m.sharesOutstanding.toLocaleString()}주</strong></td></tr>
      <tr><td>누적 매출액 (45W~현재)</td><td>${m.cumRevenue.toLocaleString()}원</td></tr>
      <tr><td>누적 당기순이익 (45W~현재)</td><td class="text-up"><strong>${m.cumNetIncome.toLocaleString()}원</strong></td></tr>
      <tr><td>연율화 EPS / PER</td><td class="text-up"><strong>${m.eps.toLocaleString()}원 / ${m.per}x</strong></td></tr>
      <tr><td>연율화 ROE / ROS</td><td><strong>${m.roe}% / ${m.ros}%</strong></td></tr>
    `;

    $("weekly-history-table").querySelector("tbody").innerHTML = appState.weeklyEarningsHistory
      .map(
        (w) => `
      <tr>
        <td><strong>${w.weekLabel}</strong></td>
        <td>${w.incomeStatement.revenue.toLocaleString()}원</td>
        <td class="${w.incomeStatement.operatingProfit >= 0 ? "text-up" : "text-down"}">${w.incomeStatement.operatingProfit.toLocaleString()}원</td>
        <td class="${w.incomeStatement.netIncome >= 0 ? "text-up" : "text-down"}"><strong>${w.incomeStatement.netIncome.toLocaleString()}원</strong></td>
        <td>${(w.cashFlow?.endingCash || 0).toLocaleString()}원</td>
      </tr>`
      )
      .join("");

    // 실적발표 연동 패널: D-1 증권가 컨센서스 & 재무제표(또는 인바디) 확정치
    const periodType = $("rep-period-type").value;
    const isInbody = periodType === "인바디";
    const isMacro = periodType === "월간" || periodType === "분기" || periodType === "연간";
    $("rep-inbody-inputs").style.display = isInbody ? "block" : "none";
    if (isInbody && !$("rep-ib-date").value) $("rep-ib-date").value = window.HSPC.getTodayLocalStr();

    // 공시 구분별 코멘트 & 가이던스 항목 차별화
    $("rep-cmt-section-title").textContent = isInbody ? "W-1 선행 요인 코멘트 (헬스케어 · 경영지원)" : `${periodType} 사업부별 코멘트`;
    $("rep-ceo-label").textContent = isInbody ? "CEO 인바디 총평" : `CEO ${periodType} 코멘트`;
    $("rep-cmt-wrap-rnd").style.display = isInbody ? "none" : "block";
    $("rep-cmt-wrap-fin").style.display = isInbody ? "none" : "block";
    $("rep-cmt-wrap-media").style.display = isInbody ? "none" : "block";

    $("rep-gd-section-title").firstChild.textContent = isInbody ? "차기 체성분 관리 가이던스 " : isMacro ? `차기 ${periodType} 전략 가이던스 ` : "차기 주간 가이던스 제시 ";
    $("rep-gd-rnd").style.display = !isInbody && !isMacro ? "block" : "none";
    $("rep-gd-hc").style.display = !isMacro ? "block" : "none";
    $("rep-gd-finmedia").style.display = !isInbody && !isMacro ? "block" : "none";
    $("rep-gd-infra").style.display = !isMacro ? "block" : "none";
    $("rep-gd-macro").style.display = isMacro ? "block" : "none";
    if (isMacro) $("rep-macro-gd-title").textContent = `차기 ${periodType} 핵심 목표 및 전략`;

    const repScope = periodType === "분기" || periodType === "연간" ? "4Q" : "50W";
    const repFin = repScope === "4Q" ? computeScopedFinancials("4Q") : weeklyFin;
    const inbodyInfo = getLatestInbodySummary();
    const consensus = Templates.computeConsensusData(rec.market.close, repFin, appState.weeklyGuidance, periodType, inbodyInfo);
    const linkedPanel = $("rep-linked-panel");

    if (isInbody && inbodyInfo.latest) {
      const avg = inbodyInfo.avg4w || inbodyInfo.latest;
      const inM = parseFloat($("rep-ib-muscle").value);
      const inP = parseFloat($("rep-ib-fatpct").value);
      const inF = parseFloat($("rep-ib-fatkg").value);
      const ibDate = $("rep-ib-date").value || window.HSPC.getTodayLocalStr();
      linkedPanel.innerHTML = `
        <div class="rep-linked-box">
          <div class="rep-linked-title">D-1 예상치 (직전 4주 평균 컨센서스)</div>
          <div class="rep-linked-row"><span>골격근량</span><strong class="tabular">${avg.muscleKg.toFixed(2)}kg</strong></div>
          <div class="rep-linked-row"><span>체지방률</span><strong class="tabular">${avg.fatPct.toFixed(2)}%</strong></div>
          <div class="rep-linked-row"><span>체지방량</span><strong class="tabular">${avg.fatKg.toFixed(2)}kg</strong></div>
        </div>
        <div class="rep-linked-box is-actual">
          <div class="rep-linked-title">이번 인바디 입력치 (${ibDate})</div>
          <div class="rep-linked-row"><span>골격근량</span><strong class="tabular">${Number.isFinite(inM) ? inM.toFixed(1) + "kg" : "미입력"}</strong></div>
          <div class="rep-linked-row"><span>체지방률</span><strong class="tabular">${Number.isFinite(inP) ? inP.toFixed(1) + "%" : "미입력"}</strong></div>
          <div class="rep-linked-row"><span>체지방량</span><strong class="tabular">${Number.isFinite(inF) ? inF.toFixed(1) + "kg" : "미입력"}</strong></div>
        </div>
      `;
    } else {
      const ris = repFin.incomeStatement;
      const rm = repFin.metrics;
      const revDiff = consensus.estRev ? (((ris.revenue - consensus.estRev) / Math.abs(consensus.estRev)) * 100).toFixed(1) : "0.0";
      const netDiff = consensus.estNet ? (((ris.netIncome - consensus.estNet) / Math.abs(consensus.estNet)) * 100).toFixed(1) : "0.0";
      linkedPanel.innerHTML = `
        <div class="rep-linked-box">
          <div class="rep-linked-title">D-1 증권가 컨센서스 (${periodType})</div>
          <div class="rep-linked-row"><span>예상 매출액</span><strong class="tabular">${consensus.estRev.toLocaleString()}원</strong></div>
          <div class="rep-linked-row"><span>예상 당기순이익</span><strong class="tabular">${consensus.estNet.toLocaleString()}원</strong></div>
          <div class="rep-linked-row"><span>목표주가 / PER</span><strong class="tabular">${consensus.targetPrice.toLocaleString()}원 / ${consensus.per}x</strong></div>
        </div>
        <div class="rep-linked-box is-actual">
          <div class="rep-linked-title">재무제표 확정치 연동 (${repScope})</div>
          <div class="rep-linked-row"><span>확정 매출액</span><strong class="tabular">${ris.revenue.toLocaleString()}원 (${Number(revDiff) >= 0 ? "+" : ""}${revDiff}%)</strong></div>
          <div class="rep-linked-row"><span>확정 당기순이익</span><strong class="tabular ${ris.netIncome >= 0 ? "text-up" : "text-down"}">${ris.netIncome.toLocaleString()}원 (${Number(netDiff) >= 0 ? "+" : ""}${netDiff}%)</strong></div>
          <div class="rep-linked-row"><span>EPS / ROE</span><strong class="tabular">${rm.eps.toLocaleString()}원 / ${rm.roe}%</strong></div>
        </div>
      `;
    }

    const brokerMode = $("rep-broker-mode").value;
    if (brokerMode === "consensus") {
      $("close-report-text").textContent = Templates.buildBrokerageConsensusReport(
        window.HSPC.getTodayLocalStr(),
        `${periodType} 실적발표`,
        rec.market.close,
        repFin,
        appState.weeklyGuidance,
        inbodyInfo
      );
    } else {
      $("close-report-text").textContent = Templates.buildMarketCloseReport(rec, divEval, appState.company);
    }

    const repBox = $("published-reports-list");
    if (!appState.publishedReports.length) {
      repBox.innerHTML = `<div class="page-subtitle">발행된 실적발표가 없습니다.</div>`;
    } else {
      repBox.innerHTML = appState.publishedReports
        .slice()
        .reverse()
        .map((rep) => `<div class="subcard" style="margin-bottom:8px;"><div class="report-box" style="max-height:200px;">${rep.text}</div></div>`)
        .join("");
    }
  }

  function renderRightColumn(weeklyFin) {
    const wg = appState.weeklyGuidance;
    const k = weeklyFin.kpis;
    const gauges = [
      { label: "R&D 순공시간", val: `${Templates.formatDuration(k.rndStudyMin)} / ${Templates.formatDuration(wg.rnd.targetStudyMinutes)}`, pct: Math.min(100, Math.round((k.rndStudyMin / Math.max(1, wg.rnd.targetStudyMinutes)) * 100)), color: "#2563eb" },
      { label: "R&D 진도", val: `${k.rndPages}p / ${wg.rnd.targetPages}p`, pct: Math.min(100, Math.round((k.rndPages / Math.max(1, wg.rnd.targetPages)) * 100)), color: "#0ea5e9" },
      { label: "헬스케어 볼륨", val: `${k.hcVolume.toLocaleString()}kg / ${wg.healthcare.targetWeeklyVolumeKg.toLocaleString()}kg`, pct: Math.min(100, Math.round((k.hcVolume / Math.max(1, wg.healthcare.targetWeeklyVolumeKg)) * 100)), color: "#10b981" },
      { label: "지출 관리", val: `${k.varExpense.toLocaleString()}원 / ${wg.finance.weeklyVariableLimit.toLocaleString()}원`, pct: Math.min(100, Math.round((k.varExpense / Math.max(1, wg.finance.weeklyVariableLimit)) * 100)), color: k.varExpense > wg.finance.weeklyVariableLimit ? "#e5404b" : "#f59e0b" },
      { label: "수면 규칙성", val: `${k.avgRegularity}점 (${k.avgSleepHours})`, pct: Math.min(100, Math.round(k.avgRegularity)), color: k.avgRegularity >= 50 ? "#10b981" : "#e5404b" }
    ];

    $("kpi-gauges").innerHTML = gauges
      .map(
        (g) => `
      <div class="gauge-item">
        <div class="gauge-head"><span>${g.label}</span><span class="tabular"><strong>${g.val}</strong></span></div>
        <div class="gauge-bar"><div class="gauge-fill" style="width:${g.pct}%;background:${g.color};"></div></div>
      </div>`
      )
      .join("");

    // 다가오는 주요 일정 (오늘 이후 5건)
    const upEl = $("dashboard-upcoming-events");
    if (upEl) {
      const todayStr = window.HSPC.getTodayLocalStr();
      const nowD = new Date(todayStr + "T09:00:00");
      const y1 = nowD.getFullYear();
      const m1 = nowD.getMonth() + 1;
      const y2 = m1 === 12 ? y1 + 1 : y1;
      const m2 = m1 === 12 ? 1 : m1 + 1;
      const annualEvs = PlanController ? PlanController.getAllAnnualEvents(appState) : [];
      const map1 = Calendar.getEventsForMonth(y1, m1, appState.customEvents, annualEvs);
      const map2 = Calendar.getEventsForMonth(y2, m2, appState.customEvents, annualEvs);
      const upcoming = [];
      const pushFromMap = (mp) => {
        mp.forEach((evs, dt) => {
          if (dt < todayStr) return;
          evs.forEach((e) => upcoming.push({ date: dt, title: e.title, type: e.type }));
        });
      };
      pushFromMap(map1);
      pushFromMap(map2);
      upcoming.sort((a, b) => a.date.localeCompare(b.date));
      const top5 = upcoming.slice(0, 5);
      upEl.innerHTML = top5.length
        ? top5
            .map((ev) => {
              const diff = Math.round((new Date(ev.date + "T09:00:00") - nowD) / 86400000);
              const dBadge = diff === 0 ? "D-DAY" : `D-${diff}`;
              return `
              <div class="log-item" data-jump-cal="${ev.date}">
                <div>
                  <strong>${ev.title}</strong>
                  <div class="page-subtitle tabular">${ev.date} (${Templates.getKoreanDayOfWeek(ev.date)})</div>
                </div>
                <span class="badge ${diff === 0 ? "badge-shock" : "badge-neutral"} tabular">${dBadge}</span>
              </div>`;
            })
            .join("")
        : `<div class="page-subtitle">예정된 주요 일정이 없습니다.</div>`;
      upEl.querySelectorAll("[data-jump-cal]").forEach((el) => {
        el.addEventListener("click", () => {
          calSelectedDate = el.dataset.jumpCal;
          switchView("view-calendar");
        });
      });
    }

    const list = appState.dailyRecords.slice(-12).reverse();
    $("history-list").innerHTML = list
      .map((r) => {
        const cls = r.market.change > 0 ? "text-up" : r.market.change < 0 ? "text-down" : "";
        const sign = r.market.change > 0 ? "+" : "";
        return `
        <div class="log-item" data-date="${r.date}">
          <div>
            <strong>${r.date} (${r.dayOfWeek})</strong>
            <div class="page-subtitle">순공 ${Templates.formatDuration(r.actuals.rnd.studyMinutes)} · ${r.actuals.healthcare.weightKg}kg</div>
          </div>
          <div class="tabular" style="text-align:right;">
            <strong class="${cls}">${r.market.close.toLocaleString()}원</strong>
            <div class="${cls}" style="font-size:11px;">${sign}${r.market.changePct}%</div>
          </div>
        </div>`;
      })
      .join("");

    document.querySelectorAll("#history-list .log-item").forEach((el) => {
      el.addEventListener("click", () => {
        selectedCloseDate = el.dataset.date;
        if ($("rep-broker-mode")) $("rep-broker-mode").value = "close";
        renderAll();
        switchView("view-reports");
      });
    });
  }

  function renderCalendar() {
    $("cal-month-title").textContent = `${calYear}년 ${calMonth}월`;
    const annualEvs = PlanController ? PlanController.getAllAnnualEvents(appState) : [];
    const eventsMap = Calendar.getEventsForMonth(calYear, calMonth, appState.customEvents, annualEvs);
    const todayStr = window.HSPC.getTodayLocalStr();

    const recMap = new Map(appState.dailyRecords.map((r) => [r.date, r]));
    const inbodyMap = new Map((appState.inbodySeries || []).map((ib) => [ib.date, ib]));
    const weeklyMap = new Map((appState.weeklyEarningsHistory || []).map((w) => [w.closedAt, w]));

    const firstDay = new Date(calYear, calMonth - 1, 1);
    const startDow = firstDay.getDay();
    const daysInMonth = new Date(calYear, calMonth, 0).getDate();
    const prevMonthLastDay = new Date(calYear, calMonth - 1, 0).getDate();

    const headers = ["일", "월", "화", "수", "목", "금", "토"]
      .map((d, idx) => `<div class="cal-dow ${idx === 0 ? "sun" : idx === 6 ? "sat" : ""}">${d}</div>`)
      .join("");

    const cells = [];
    const totalCells = Math.ceil((startDow + daysInMonth) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      let cellYear = calYear;
      let cellMonth = calMonth;
      let dayNum = i - startDow + 1;
      let isOutside = false;

      if (dayNum <= 0) {
        isOutside = true;
        dayNum = prevMonthLastDay + dayNum;
        cellMonth -= 1;
        if (cellMonth === 0) { cellMonth = 12; cellYear -= 1; }
      } else if (dayNum > daysInMonth) {
        isOutside = true;
        dayNum -= daysInMonth;
        cellMonth += 1;
        if (cellMonth === 13) { cellMonth = 1; cellYear += 1; }
      }

      const dStr = `${cellYear}-${String(cellMonth).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
      const evs = eventsMap.get(dStr) || [];
      const isToday = dStr === todayStr;

      const rec = recMap.get(dStr);
      const ib = inbodyMap.get(dStr);
      const wk = weeklyMap.get(dStr);

      // 지난 실적발표(주간·인바디)가 있는 날만 이벤트 제목에 요약 수치 병합, 하단 회색 박스 제거
      const evHtml = evs.map((e) => {
        let label = e.title;
        if (dStr <= todayStr) {
          if (e.title.includes("인바디") && ib) {
            label = `${e.title} · 골격근량 ${ib.muscleKg}, 체지방률 ${ib.fatPct}%`;
          } else if (e.title.includes("실적발표") && wk) {
            label = `${e.title} · 순이익 ${(wk.incomeStatement.netIncome / 10000).toFixed(0)}만`;
          }
        }
        return `<div class="cal-ev ${e.type}" title="${label}">${label}</div>`;
      }).join("");

      cells.push(`
        <div class="cal-cell ${isOutside ? "is-outside" : ""} ${isToday ? "is-today" : ""}" data-cal-date="${dStr}">
          <div class="cal-day-num">${dayNum}</div>
          ${evHtml}
        </div>
      `);
    }

    $("cal-grid").innerHTML = headers + cells.join("");

    document.querySelectorAll("[data-cal-date]").forEach((cell) => {
      cell.addEventListener("click", () => {
        calSelectedDate = cell.dataset.calDate;
        $("cal-new-date").value = calSelectedDate;
        renderSelectedDayEvents(eventsMap, recMap, inbodyMap, weeklyMap);
      });
    });

    renderSelectedDayEvents(eventsMap, recMap, inbodyMap, weeklyMap);
  }

  function renderSelectedDayEvents(eventsMap, recMap, inbodyMap, weeklyMap) {
    const evs = eventsMap.get(calSelectedDate) || [];
    const rec = recMap.get(calSelectedDate);
    const ib = inbodyMap.get(calSelectedDate);
    const wk = weeklyMap.get(calSelectedDate);

    $("cal-selected-title").textContent = `${calSelectedDate} (${Templates.getKoreanDayOfWeek(calSelectedDate)}) 일정 및 확정 수치`;
    const blocks = [];

    if (rec) {
      blocks.push(`<div class="alert-box"><strong>일일 확정 실적</strong> · 종가 ${rec.market.close.toLocaleString()}원 (${rec.market.changePct > 0 ? "+" : ""}${rec.market.changePct}%) · 순공 ${Templates.formatDuration(rec.actuals.rnd.studyMinutes)} · 체중 ${rec.actuals.healthcare.weightKg}kg</div>`);
    }
    if (ib) {
      blocks.push(`<div class="alert-box"><strong>인바디 확정치</strong> · 골격근 ${ib.muscleKg}kg · 체지방량 ${ib.fatKg}kg · 체지방률 ${ib.fatPct}%</div>`);
    }
    if (wk) {
      blocks.push(`<div class="alert-box"><strong>${wk.weekLabel} 확정 실적</strong> · 매출 ${(wk.incomeStatement.revenue / 10000).toFixed(0)}만원 · 순이익 ${(wk.incomeStatement.netIncome / 10000).toFixed(0)}만원</div>`);
    }

    evs.forEach((e) => {
      blocks.push(`
        <div class="alert-box" style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <div>
            <span class="cal-ev ${e.type}" style="display:inline-block;margin-right:6px;">${e.auto ? "정기/거시" : "사용자"}</span>
            <strong>${e.title}</strong>
            ${e.desc ? `<div class="page-subtitle" style="margin-top:2px;">${e.desc}</div>` : ""}
          </div>
          ${!e.auto ? `<button class="btn btn-sm" data-del-ev="${e.id}">삭제</button>` : ""}
        </div>`);
    });

    $("cal-selected-list").innerHTML = blocks.length ? blocks.join("") : `<div class="page-subtitle">등록된 일정이나 기록이 없습니다.</div>`;

    document.querySelectorAll("[data-del-ev]").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.customEvents = (appState.customEvents || []).filter((c) => c.id !== btn.dataset.delEv);
        saveState();
        renderCalendar();
      });
    });
  }

  function bindEvents() {
    document.addEventListener("mouseup", () => { sleepDragging = false; });

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    // 대시보드 차트 컨트롤 (일/주/월 + 좌우 이동)
    document.querySelectorAll("#tf-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#tf-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        Chart.setTimeframe(btn.dataset.tf);
      });
    });
    $("chart-pan-left").addEventListener("click", () => Chart.panBy(-8));
    $("chart-pan-right").addEventListener("click", () => Chart.panBy(8));
    $("chart-pan-latest").addEventListener("click", () => Chart.resetPan());
    $("chk-ind-ma").addEventListener("change", (e) => Chart.toggleIndicator("ma", e.target.checked));
    $("chk-ind-bb").addEventListener("change", (e) => Chart.toggleIndicator("bb", e.target.checked));
    $("chk-ind-ichi").addEventListener("change", (e) => Chart.toggleIndicator("ichimoku", e.target.checked));

    // 우측 공부 타이머 드로어 토글
    const toggleTimerDrawer = (forceState) => {
      const drawer = $("timer-drawer");
      if (!drawer) return;
      const open = typeof forceState === "boolean" ? forceState : !drawer.classList.contains("is-open");
      drawer.classList.toggle("is-open", open);
      document.body.classList.toggle("timer-drawer-open", open);
      renderTimerView();
      setTimeout(() => {
        if ($("view-dashboard").classList.contains("active")) Chart.draw();
        if ($("view-analytics").classList.contains("active")) renderAnalyticsView();
      }, 220);
    };
    if ($("btn-dash-goto-cal")) $("btn-dash-goto-cal").addEventListener("click", () => switchView("view-calendar"));
    $("btn-toggle-timer-drawer").addEventListener("click", () => toggleTimerDrawer());
    $("btn-close-timer-drawer").addEventListener("click", () => toggleTimerDrawer(false));
    if ($("btn-duo-timer")) $("btn-duo-timer").addEventListener("click", () => toggleTimerDrawer(true));
    if ($("btn-duo-input")) $("btn-duo-input").addEventListener("click", () => loadDateIntoDraft(window.HSPC.getTodayLocalStr()));

    // 공부 타이머 (열품타 대체)
    document.querySelectorAll("#timer-subject-pills .subj-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.studyTimer.subject = btn.dataset.subj;
        saveState();
        renderTimerView();
      });
    });
    $("btn-timer-start").addEventListener("click", () => {
      const st = appState.studyTimer;
      const nowMs = Date.now();
      st.segments = Array.isArray(st.segments) ? st.segments : [];
      if (st.running) {
        st.accumulatedSec = getElapsedTimerSeconds();
        if (st.startedAtMs) {
          st.segments.push({ startMs: st.startedAtMs, endMs: nowMs });
        }
        st.running = false;
        st.startedAtMs = null;
      } else {
        if (!st.firstStartedAtMs) st.firstStartedAtMs = nowMs;
        st.running = true;
        st.startedAtMs = nowMs;
      }
      saveState();
      renderTimerView();
    });
    $("btn-timer-stop").addEventListener("click", () => {
      const st = appState.studyTimer;
      const totalSec = getElapsedTimerSeconds();
      const mins = Math.max(1, Math.round(totalSec / 60));
      const now = new Date();
      const nowMs = now.getTime();
      const segs = Array.isArray(st.segments) ? st.segments.slice() : [];
      if (st.running && st.startedAtMs) {
        segs.push({ startMs: st.startedAtMs, endMs: nowMs });
      }
      const startDt = st.firstStartedAtMs
        ? new Date(st.firstStartedAtMs)
        : new Date(nowMs - totalSec * 1000);
      const fmtT = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

      st.logs = st.logs || [];
      const todayStr = window.HSPC.getTodayLocalStr();
      st.logs.push({
        id: "st-" + Date.now(),
        date: todayStr,
        subject: st.subject,
        startTime: fmtT(startDt),
        endTime: fmtT(now),
        minutes: mins,
        segments: segs
      });
      timerViewDate = todayStr;
      st.running = false;
      st.startedAtMs = null;
      st.firstStartedAtMs = null;
      st.segments = [];
      st.accumulatedSec = 0;
      if (window.HSPC.IntradayEngine) {
        window.HSPC.IntradayEngine.pushCatalyst(appState, "TIMER", mins, `순공 +${mins}m`);
      }
      saveState();
      renderTimerView();
      renderAll();
    });
    $("btn-timer-apply-rnd").addEventListener("click", () => {
      const todayStr = window.HSPC.getTodayLocalStr();
      const todayLogs = (appState.studyTimer.logs || []).filter((l) => l.date === todayStr);
      const totalMins = todayLogs.reduce((s, l) => s + l.minutes, 0) + Math.round(getElapsedTimerSeconds() / 60);
      if (totalMins <= 0) return alert("반영할 측정 시간이 없습니다.");

      loadDateIntoDraft(todayStr);
      appState.activeDraft.actuals.rnd.studyMinutes = totalMins;
      saveState();
      populateInputsFromState();
      renderAll();
      alert(`오늘 순공시간 ${Templates.formatDuration(totalMins)}이 R&D 입력에 반영되었습니다.`);
    });
    $("btn-timer-manual-add").addEventListener("click", () => {
      const subj = $("timer-manual-subj").value || appState.studyTimer.subject || "헌법";
      const h = parseInt($("timer-manual-hours").value || "0", 10) || 0;
      const m = parseInt($("timer-manual-mins").value || "0", 10) || 0;
      const totalMins = h * 60 + m;
      if (totalMins <= 0) return alert("추가할 시간 또는 분을 입력하세요.");
      const now = new Date();
      const startDt = new Date(now.getTime() - totalMins * 60000);
      const fmtT = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      const todayStr = window.HSPC.getTodayLocalStr();
      appState.studyTimer.logs = appState.studyTimer.logs || [];
      appState.studyTimer.logs.push({
        id: "st-" + Date.now(),
        date: todayStr,
        subject: subj,
        startTime: fmtT(startDt),
        endTime: fmtT(now),
        minutes: totalMins
      });
      timerViewDate = todayStr;
      $("timer-manual-hours").value = "";
      $("timer-manual-mins").value = "";
      if (window.HSPC.IntradayEngine) {
        window.HSPC.IntradayEngine.pushCatalyst(appState, "TIMER", totalMins, `${subj} +${totalMins}m`);
      }
      saveState();
      renderTimerView();
      renderAll();
    });

    // 타임라인 날짜 이동 및 편집/삭제 모달 바인딩
    if ($("btn-tl-prev")) $("btn-tl-prev").addEventListener("click", () => { timerViewDate = shiftDateStr(timerViewDate, -1); renderTimerView(); });
    if ($("btn-tl-next")) $("btn-tl-next").addEventListener("click", () => { timerViewDate = shiftDateStr(timerViewDate, 1); renderTimerView(); });
    if ($("btn-tl-today")) $("btn-tl-today").addEventListener("click", () => { timerViewDate = window.HSPC.getTodayLocalStr(); renderTimerView(); });
    if ($("tl-edit-start")) $("tl-edit-start").addEventListener("input", updateModalDurationPreview);
    if ($("tl-edit-end")) $("tl-edit-end").addEventListener("input", updateModalDurationPreview);
    if ($("btn-tl-close")) $("btn-tl-close").addEventListener("click", closeTimerLogModal);
    if ($("btn-tl-cancel")) $("btn-tl-cancel").addEventListener("click", closeTimerLogModal);
    if ($("timer-log-modal")) {
      $("timer-log-modal").addEventListener("click", (e) => {
        if (e.target === $("timer-log-modal")) closeTimerLogModal();
      });
    }
    if ($("btn-tl-save")) {
      $("btn-tl-save").addEventListener("click", () => {
        if (!editingTimerLogId) return;
        const log = (appState.studyTimer.logs || []).find((l) => l.id === editingTimerLogId);
        if (!log) return closeTimerLogModal();
        const sTime = $("tl-edit-start").value;
        const eTime = $("tl-edit-end").value;
        const sMin = parseHHMMToMin(sTime);
        const eMin = parseHHMMToMin(eTime);
        if (sMin === null || eMin === null) return alert("시작·종료 시간을 모두 입력하세요.");
        const diff = eMin > sMin ? eMin - sMin : (1440 - sMin) + eMin;
        if (diff <= 0) return alert("유효한 시간 범위를 입력하세요.");
        log.subject = $("tl-edit-subj").value || log.subject;
        log.startTime = sTime;
        log.endTime = eTime;
        log.minutes = diff;
        delete log.segments;
        closeTimerLogModal();
        saveState();
        renderTimerView();
        renderAll();
      });
    }
    if ($("btn-tl-delete")) {
      $("btn-tl-delete").addEventListener("click", () => {
        if (!editingTimerLogId) return;
        if (!confirm("이 학습 세션을 삭제할까요?")) return;
        appState.studyTimer.logs = (appState.studyTimer.logs || []).filter((l) => l.id !== editingTimerLogId);
        closeTimerLogModal();
        saveState();
        renderTimerView();
        renderAll();
      });
    }

    // 핵심 지표 사업부 탭 & 차트 팬
    document.querySelectorAll("#analytics-div-tabs .div-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#analytics-div-tabs .div-tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".div-pane").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        activeDivPane = btn.dataset.div;
        $(activeDivPane).classList.add("active");
        renderAnalyticsView();
      });
    });
    document.querySelectorAll("#perf-tf-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#perf-tf-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        perfTf = btn.dataset.ptf;
        renderAnalyticsView();
      });
    });
    $("perf-pan-left").addEventListener("click", () => PerfCharts.panActiveCharts(-0.3));
    $("perf-pan-right").addEventListener("click", () => PerfCharts.panActiveCharts(0.3));
    $("perf-pan-latest").addEventListener("click", () => PerfCharts.resetAllPans());
    ["pchk-ma", "pchk-bb", "pchk-ichi"].forEach((id) => {
      $(id).addEventListener("change", () => {
        perfIndicators = { ma: $("pchk-ma").checked, bb: $("pchk-bb").checked, ichimoku: $("pchk-ichi").checked };
        renderAnalyticsView();
      });
    });
    $("sleep-month-picker").addEventListener("change", renderAnalyticsView);
    document.querySelectorAll("#infra-fin-metric-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#infra-fin-metric-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        infraFinMetric = btn.dataset.im;
        renderInfraEarnings();
      });
    });
    document.querySelectorAll("#infra-fin-tf-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#infra-fin-tf-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        infraFinTf = btn.dataset.itf;
        renderInfraEarnings();
      });
    });

    // 인바디 추가
    $("btn-toggle-inbody-add").addEventListener("click", () => {
      const box = $("inbody-add-drawer");
      box.style.display = box.style.display === "none" ? "block" : "none";
      $("ib-date").value = window.HSPC.getTodayLocalStr();
    });
    $("btn-save-inbody").addEventListener("click", () => {
      const date = $("ib-date").value;
      const muscleKg = parseFloat($("ib-muscle").value);
      const fatKg = parseFloat($("ib-fatkg").value);
      const fatPct = parseFloat($("ib-fatpct").value);
      if (!date || Number.isNaN(muscleKg) || Number.isNaN(fatKg) || Number.isNaN(fatPct)) return alert("모든 수치를 입력하세요.");
      const idx = appState.inbodySeries.findIndex((i) => i.date === date);
      const row = { date, muscleKg, fatKg, fatPct };
      if (idx >= 0) appState.inbodySeries[idx] = row;
      else { appState.inbodySeries.push(row); appState.inbodySeries.sort((a, b) => a.date.localeCompare(b.date)); }
      saveState();
      $("inbody-add-drawer").style.display = "none";
      renderAnalyticsView();
    });

    // 천 단위 쉼표 입력 + 모바일 ± 부호 전환 토글
    document.querySelectorAll(".comma-input").forEach((el) => el.addEventListener("input", () => formatCommaInputLive(el, false)));
    document.querySelectorAll(".comma-signed").forEach((el) => {
      el.addEventListener("input", () => formatCommaInputLive(el, true));
      el.addEventListener("blur", () => {
        const trimmed = String(el.value || "").trim();
        if (trimmed === "-" || trimmed === "+") {
          el.value = "";
          syncSignButtonForInput(el);
          syncDraftFromInputs();
        }
      });
    });
    document.querySelectorAll(".sign-toggle-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetEl = $(btn.dataset.signTarget);
        if (!targetEl) return;
        const cur = String(targetEl.value || "").trim();
        if (cur === "") {
          targetEl.value = "-";
        } else if (cur.startsWith("-")) {
          targetEl.value = "+" + cur.slice(1);
        } else if (cur.startsWith("+")) {
          targetEl.value = "-" + cur.slice(1);
        } else {
          targetEl.value = "-" + cur;
        }
        formatCommaInputLive(targetEl, true);
        syncDraftFromInputs();
        targetEl.focus();
      });
    });

    $("pm-date").addEventListener("change", () => { if ($("pm-date").value) loadDateIntoDraft($("pm-date").value); });
    $("pm-rerating-trigger").addEventListener("change", syncDraftFromInputs);

    [
      "in-rnd-guidance", "in-rnd-completed", "in-rnd-hours", "in-rnd-mins",
      "in-hc-worked", "in-hc-routine", "in-hc-volume", "in-hc-upper", "in-hc-weight", "in-hc-kcal", "in-hc-carb", "in-hc-prot", "in-hc-fat",
      "in-fin-income", "in-fin-expense", "in-fin-fixed", "in-fin-stock", "in-fin-deposit", "in-fin-parttime",
      "in-media-worked", "in-media-work"
    ].forEach((id) => $(id).addEventListener("input", syncDraftFromInputs));

    $("in-hc-worked").addEventListener("change", syncDraftFromInputs);
    $("in-hc-routine").addEventListener("change", syncDraftFromInputs);
    $("in-media-worked").addEventListener("change", syncDraftFromInputs);

    document.querySelectorAll("#fin-scope-pills .tf-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll("#fin-scope-pills .tf-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        finScope = btn.dataset.finScope || "50W";
        renderAll();
      });
    });

    $("btn-goto-guidance").addEventListener("click", () => {
      switchView("view-reports");
      setTimeout(() => $("rep-guidance-section")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    });

    $("btn-clear-draft").addEventListener("click", () => {
      const targetDate = appState.activeDraft.date;
      const fresh = window.HSPC.createInitialState().activeDraft;
      fresh.date = targetDate;
      fresh.dayOfWeek = Templates.getKoreanDayOfWeek(targetDate);
      appState.activeDraft = fresh;
      saveState();
      populateInputsFromState();
      renderAll();
    });

    $("btn-save-partial").addEventListener("click", () => {
      const d = JSON.parse(JSON.stringify(appState.activeDraft));
      appState.partialRecords = appState.partialRecords || {};
      appState.partialRecords[d.date] = { date: d.date, dayOfWeek: d.dayOfWeek, actuals: d.actuals };
      saveState();
      renderAll();
      alert(`${d.date} 임시저장 완료`);
    });

    $("btn-commit-day").addEventListener("click", () => {
      const latest = getLatestRecord();
      const draft = JSON.parse(JSON.stringify(appState.activeDraft));
      draft.actuals.rnd.completedPages = draft.actuals.rnd.completedPages ?? 0;
      draft.actuals.rnd.studyMinutes = draft.actuals.rnd.studyMinutes ?? 0;
      draft.actuals.healthcare.weightKg = draft.actuals.healthcare.weightKg ?? null;
      draft.actuals.healthcare.kcal = draft.actuals.healthcare.kcal ?? 0;
      draft.actuals.healthcare.carbG = draft.actuals.healthcare.carbG ?? 0;
      draft.actuals.healthcare.proteinG = draft.actuals.healthcare.proteinG ?? 0;
      draft.actuals.healthcare.fatG = draft.actuals.healthcare.fatG ?? 0;
      draft.actuals.finance.income = draft.actuals.finance.income ?? 0;
      draft.actuals.finance.expense = draft.actuals.finance.expense ?? 0;
      draft.actuals.finance.stockDelta = draft.actuals.finance.stockDelta ?? 0;
      draft.actuals.infra.totalSleepMinutes = draft.actuals.infra.totalSleepMinutes ?? 420;
      draft.actuals.infra.regularityScore = draft.actuals.infra.regularityScore ?? 50;

      const priorRecords = appState.dailyRecords.filter((r) => r.date < draft.date);
      const prevClose = priorRecords.length ? priorRecords[priorRecords.length - 1].market.close : latest.market.close;
      const sim = Engine.simulateDailyMarket(draft, prevClose, appState.weeklyGuidance, appState.company, priorRecords);

      // 장중 5분봉 고가/저가와 마감 확정치 정합성 통합
      if (appState.intraday && appState.intraday.date === draft.date) {
        sim.market.high = Math.max(sim.market.high, appState.intraday.high || sim.market.high);
        sim.market.low = Math.min(sim.market.low, appState.intraday.low || sim.market.low);
      }

      const newRecord = {
        date: draft.date,
        dayOfWeek: draft.dayOfWeek,
        sessionStatus: "CLOSED",
        preMarket: sim.preMarket,
        actuals: draft.actuals,
        market: sim.market
      };

      const existingIdx = appState.dailyRecords.findIndex((r) => r.date === draft.date);
      if (existingIdx >= 0) appState.dailyRecords[existingIdx] = newRecord;
      else { appState.dailyRecords.push(newRecord); appState.dailyRecords.sort((a, b) => a.date.localeCompare(b.date)); }

      if (appState.partialRecords && appState.partialRecords[draft.date]) delete appState.partialRecords[draft.date];

      selectedCloseDate = newRecord.date;
      const todayStr = window.HSPC.getTodayLocalStr();
      appState.activeDraft = window.HSPC.createInitialState().activeDraft;
      appState.activeDraft.date = todayStr;
      appState.activeDraft.dayOfWeek = Templates.getKoreanDayOfWeek(todayStr);

      saveState();
      populateInputsFromState();
      renderAll();
      switchView("view-dashboard");
    });

    // 실적 · 리포트
    $("btn-calc-diet-guidance").addEventListener("click", () => {
      const weights = appState.dailyRecords.slice(-7).map((r) => r.actuals?.healthcare?.weightKg).filter((w) => w > 0);
      const avgW = weights.length ? weights.reduce((s, w) => s + w, 0) / weights.length : 68.8;
      // 해리스-베네딕트 (남성, 174cm, 만 25세) * 활동계수 1.35 * 벌크업 1.1
      const bmr = 66.473 + 13.7516 * avgW + 5.0033 * 174 - 6.755 * 25;
      const kcal = Math.round(bmr * 1.35 * 1.1);
      const proteinG = Math.round(avgW * 2);
      const fatG = Math.round((kcal * 0.3) / 9);
      const carbG = Math.round((kcal - proteinG * 4 - fatG * 9) / 4);
      $("rep-wg-hc-kcal").value = formatCommaVal(kcal);
      $("rep-wg-hc-protein").value = formatCommaVal(proteinG);
      $("rep-wg-hc-carb-fat").value = `${carbG} / ${fatG}`;
      if ($("rep-diet-weight-info")) $("rep-diet-weight-info").textContent = `(지난주 평균 ${avgW.toFixed(1)}kg)`;
    });

    $("rep-period-type").addEventListener("change", renderAll);
    ["rep-ib-date", "rep-ib-muscle", "rep-ib-fatpct", "rep-ib-fatkg"].forEach((id) => {
      $(id).addEventListener("input", renderAll);
    });
    $("rep-broker-mode").addEventListener("change", renderAll);
    $("btn-copy-close-report").addEventListener("click", () => {
      navigator.clipboard?.writeText($("close-report-text").textContent);
      alert("리포트가 복사되었습니다.");
    });
    $("btn-publish-earnings").addEventListener("click", () => {
      const periodType = $("rep-period-type").value;
      if (periodType === "인바디") {
        const ibDate = $("rep-ib-date").value || window.HSPC.getTodayLocalStr();
        const muscleKg = parseFloat($("rep-ib-muscle").value);
        const fatPct = parseFloat($("rep-ib-fatpct").value);
        const fatKg = parseFloat($("rep-ib-fatkg").value);
        if (Number.isNaN(muscleKg) || Number.isNaN(fatPct) || Number.isNaN(fatKg)) {
          return alert("인바디 측정치(골격근량, 체지방률, 체지방량)를 모두 입력하세요.");
        }
        const idx = appState.inbodySeries.findIndex((i) => i.date === ibDate);
        const row = { date: ibDate, muscleKg, fatKg, fatPct };
        if (idx >= 0) appState.inbodySeries[idx] = row;
        else { appState.inbodySeries.push(row); appState.inbodySeries.sort((a, b) => a.date.localeCompare(b.date)); }
      }
      const repScope = periodType === "분기" || periodType === "연간" ? "4Q" : "50W";
      const scopeFin = computeScopedFinancials(repScope);
      const latest = getLatestRecord();
      const inbodyInfo = getLatestInbodySummary();
      const consensus = Templates.computeConsensusData(latest.market.close, scopeFin, appState.weeklyGuidance, periodType, inbodyInfo);

      // 차기 가이던스 제시 값 반영 (시간 -> 분 변환 포함)
      const wg = appState.weeklyGuidance;
      const hToMin = (el, fallback) => {
        const v = parseNum(el);
        return v !== null ? Math.round(v * 60) : fallback;
      };
      wg.rnd.targetPages = parseNum($("rep-wg-rnd-pages")) ?? wg.rnd.targetPages;
      wg.rnd.targetStudyMinutes = hToMin($("rep-wg-rnd-study-min"), wg.rnd.targetStudyMinutes);
      wg.rnd.dailyTargetStudyMinutes = hToMin($("rep-wg-rnd-daily-min"), wg.rnd.dailyTargetStudyMinutes);
      wg.healthcare.targetWeeklyVolumeKg = parseNum($("rep-wg-hc-volume")) ?? wg.healthcare.targetWeeklyVolumeKg;
      wg.healthcare.targetKcal = parseNum($("rep-wg-hc-kcal")) ?? wg.healthcare.targetKcal;
      wg.healthcare.targetProteinG = parseNum($("rep-wg-hc-protein")) ?? wg.healthcare.targetProteinG;
      const cfParts = String($("rep-wg-hc-carb-fat").value || "").split("/").map((s) => parseInt(s.trim(), 10));
      if (!Number.isNaN(cfParts[0])) wg.healthcare.targetCarbG = cfParts[0];
      if (!Number.isNaN(cfParts[1])) wg.healthcare.targetFatG = cfParts[1];
      wg.finance.weeklyVariableLimit = parseNum($("rep-wg-fin-limit")) ?? wg.finance.weeklyVariableLimit;
      wg.media.note = $("rep-wg-media-note").value;
      wg.infra.minSleepMinutes = hToMin($("rep-wg-infra-min-sleep"), wg.infra.minSleepMinutes);
      wg.infra.maxSleepMinutes = hToMin($("rep-wg-infra-max-sleep"), wg.infra.maxSleepMinutes);
      wg.infra.minRegularity = parseNum($("rep-wg-infra-reg")) ?? wg.infra.minRegularity;

      const label = $("rep-label").value.trim() || appState.weeklyGuidance.weekLabel;
      const divisionComments = {
        rnd: $("rep-cmt-rnd").value.trim(),
        hc: $("rep-cmt-hc").value.trim(),
        fin: $("rep-cmt-fin").value.trim(),
        media: $("rep-cmt-media").value.trim(),
        infra: $("rep-cmt-infra").value.trim()
      };
      const ceoComment = $("rep-ceo-comment").value.trim();

      const macroGuidance = $("rep-macro-guidance-note").value.trim();

      const text = Templates.buildEarningsReleaseReport({
        periodType,
        label,
        scopeFin,
        consensus,
        divisionComments,
        ceoComment,
        nextGuidance: wg,
        macroGuidance,
        company: appState.company,
        inbodyInfo
      });

      appState.publishedReports.push({ date: window.HSPC.getTodayLocalStr(), periodType, label, text });
      $("rep-cmt-rnd").value = "";
      $("rep-cmt-hc").value = "";
      $("rep-cmt-fin").value = "";
      $("rep-cmt-media").value = "";
      $("rep-cmt-infra").value = "";
      $("rep-ceo-comment").value = "";

      saveState();
      populateInputsFromState();
      renderAll();
      alert(`${periodType} 실적발표 및 차기 가이던스가 확정 반영되었습니다.`);
    });

    // 캘린더
    $("cal-prev-month").addEventListener("click", () => { calMonth -= 1; if (calMonth === 0) { calMonth = 12; calYear -= 1; } renderCalendar(); });
    $("cal-next-month").addEventListener("click", () => { calMonth += 1; if (calMonth === 13) { calMonth = 1; calYear += 1; } renderCalendar(); });
    $("cal-go-today").addEventListener("click", () => { const now = new Date(); calYear = now.getFullYear(); calMonth = now.getMonth() + 1; calSelectedDate = window.HSPC.getTodayLocalStr(); renderCalendar(); });
    $("btn-open-add-event").addEventListener("click", () => { $("cal-add-drawer").style.display = "block"; $("cal-new-date").value = calSelectedDate; });
    $("btn-close-add-event").addEventListener("click", () => ($("cal-add-drawer").style.display = "none"));
    $("btn-save-cal-event").addEventListener("click", () => {
      const date = $("cal-new-date").value;
      const title = $("cal-new-title").value.trim();
      const type = $("cal-new-type").value;
      if (!date || !title) return alert("일자와 제목을 입력하세요.");
      appState.customEvents = appState.customEvents || [];
      appState.customEvents.push({ id: "ev-" + Date.now(), date, title, type });
      $("cal-new-title").value = "";
      $("cal-add-drawer").style.display = "none";
      calSelectedDate = date;
      saveState();
      renderCalendar();
    });

    // 설정: JSON 백업/복구 (과거 데이터 일괄 가져오기 제거됨)

    $("btn-export-json").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(appState, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `HSPC_backup_${window.HSPC.getTodayLocalStr()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    $("btn-import-json").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.dailyRecords) throw new Error("Invalid backup");
          appState = normalizeState(parsed);
          saveState();
          populateInputsFromState();
          renderAll();
          alert("백업 데이터를 복원했습니다.");
        } catch (err) {
          alert("복원 실패: " + err.message);
        }
      };
      reader.readAsText(file, "utf-8");
    });
    $("btn-reset-seed").addEventListener("click", () => {
      if (!confirm("초기 데이터(엑셀 원본)로 복구하시겠습니까?")) return;
      appState = window.HSPC.createInitialState();
      selectedCloseDate = null;
      saveState();
      populateInputsFromState();
      renderAll();
    });
  }

  Chart.init($("ohlcv-canvas"), $("chart-tooltip"));
  if (PlanController) {
    PlanController.init({
      getState: () => appState,
      onMutate: () => {
        saveState();
        if ($("view-calendar").classList.contains("active")) renderCalendar();
      },
      onTaskToggle: (node, isDone) => {
        if (window.HSPC.IntradayEngine && node) {
          const w = Math.max(1, Number(node.estPages) || 3);
          window.HSPC.IntradayEngine.pushCatalyst(appState, "TASK", isDone ? w : -w, isDone ? `완료: ${node.text}` : `취소: ${node.text}`);
          renderAll();
        }
      },
      sendToReports: (periodType, summaryText) => {
        $("rep-period-type").value = periodType;
        $("rep-macro-guidance-note").value = summaryText;
        renderAll();
        switchView("view-reports");
        setTimeout(() => $("rep-guidance-section")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      },
      sendWeeklyToReports: (wList) => {
        $("rep-period-type").value = "주간";
        const byDiv = { rnd: [], hc: [], fin: [], media: [], infra: [] };
        wList.forEach((t) => {
          if (byDiv[t.div]) byDiv[t.div].push(t.text);
        });
        if (byDiv.rnd.length) $("rep-cmt-rnd").value = byDiv.rnd.join(" / ");
        if (byDiv.hc.length) $("rep-cmt-hc").value = byDiv.hc.join(" / ");
        if (byDiv.fin.length) $("rep-cmt-fin").value = byDiv.fin.join(" / ");
        if (byDiv.media.length) $("rep-cmt-media").value = byDiv.media.join(" / ");
        if (byDiv.infra.length) $("rep-cmt-infra").value = byDiv.infra.join(" / ");
        renderAll();
        switchView("view-reports");
      }
    });
  }
  populateInputsFromState();
  if (StudyController) {
    StudyController.init({
      getState: () => appState,
      onMutate: () => {
        saveState();
      },
      onLessonComplete: (payload) => {
        const units = Number(payload.units || 0);
        const cur = Number(appState.activeDraft?.actuals?.rnd?.completedPages || 0);
        appState.activeDraft.actuals.rnd.completedPages = cur + units;
        const planRec = PlanController && PlanController.applyProgressToCurrentWeek
          ? PlanController.applyProgressToCurrentWeek(appState, {
              keywords: payload.planMatchKeywords || [payload.title],
              pillarIds: [1, 2],
              units
            })
          : null;
        if (window.HSPC.IntradayEngine) {
          window.HSPC.IntradayEngine.pushCatalyst(appState, "STUDY", units, payload.title);
        }
        saveState();
        populateInputsFromState();
        renderAll();
        if (PlanController) PlanController.render(appState);
        return Object.assign({ unitsAdded: units }, planRec || {});
      },
      undoLessonSync: (syncRec) => {
        if (!syncRec) return;
        const cur = Number(appState.activeDraft?.actuals?.rnd?.completedPages || 0);
        appState.activeDraft.actuals.rnd.completedPages = Math.max(0, cur - Number(syncRec.unitsAdded || 0));
        if (PlanController && PlanController.undoWeekProgress) {
          PlanController.undoWeekProgress(appState, syncRec);
        }
        saveState();
        populateInputsFromState();
        renderAll();
        if (PlanController) PlanController.render(appState);
      }
    });
  }

  if (WorkoutController) {
    WorkoutController.init({
      getState: () => appState,
      onMutate: () => {
        saveState();
      },
      onWorkoutComplete: (finished) => {
        const todayStr = finished.date || window.HSPC.getTodayLocalStr();
        if (appState.activeDraft.date !== todayStr) {
          loadDateIntoDraft(todayStr);
        }
        const hc = appState.activeDraft.actuals.healthcare;
        hc.workedOut = true;
        hc.routineName = finished.routineName || hc.routineName;
        hc.volumeKg = (Number(hc.volumeKg) || 0) + (finished.totalVolumeKg || 0);
        hc.upperVolumeKg = (Number(hc.upperVolumeKg) || 0) + (finished.upperVolumeKg || 0);

        if (PlanController && PlanController.applyProgressToCurrentWeek) {
          PlanController.applyProgressToCurrentWeek(appState, {
            keywords: ["운동", finished.routineName || ""],
            pillarIds: [3],
            forceComplete: true
          });
        }
        if (window.HSPC.IntradayEngine) {
          const tons = ((finished.totalVolumeKg || 0) / 1000).toFixed(1);
          window.HSPC.IntradayEngine.pushCatalyst(
            appState,
            "WORKOUT",
            finished.totalVolumeKg || 5000,
            `운동 ${finished.routineName} ${tons}t`
          );
        }
        saveState();
        populateInputsFromState();
        renderAll();
        if (PlanController) PlanController.render(appState);
      }
    });
  }

  bindEvents();
  initPwaAndOfflineSync();
  renderAll();
  renderTimerView();

  // 장중 5분봉 실시간 갱신 (60초 간격, 공부 타이머 작동 중이면 활동 유지 + 10분마다 촉매)
  let lastTimerCatalystBucket = -1;
  setInterval(() => {
    if (!window.HSPC.IntradayEngine) return;
    const todayStr = window.HSPC.getTodayLocalStr();
    if (appState.dailyRecords.some((r) => r.date === todayStr)) return;
    const prevRec = getLatestRecord();
    if (appState.studyTimer && appState.studyTimer.running) {
      const elapsedMin = Math.floor(getElapsedTimerSeconds() / 60);
      const bucket = Math.floor(elapsedMin / 10);
      if (bucket > 0 && bucket !== lastTimerCatalystBucket) {
        lastTimerCatalystBucket = bucket;
        window.HSPC.IntradayEngine.pushCatalyst(appState, "TIMER", 10, `타이머 ${elapsedMin}m`);
        saveState();
      } else if (appState.intraday) {
        appState.intraday.lastActivityMs = Date.now();
      }
    }
    const prevBarsLen = appState.intraday?.bars?.length || 0;
    window.HSPC.IntradayEngine.syncToNow(appState, prevRec ? prevRec.market.close : 10000);
    if ((appState.intraday?.bars?.length || 0) !== prevBarsLen) {
      saveState();
      renderAll();
    }
  }, 60000);

  tryLoadServerState();
})();
