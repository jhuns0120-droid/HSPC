/**
 * HSPC Corp. 5급 공채 전용 고밀도 서브노트 & 기출 정합 학습 워크벤치
 * - STEP 1: 고밀도 서브노트 정독 (KaTeX 수식 · 위계 · 비교표 · 헌법 판례 카드 · Cloze 암기 모드)
 * - STEP 2: 100% 정합 확인 드릴 (헌법: 판례 OX + noteRef 바로가기 + 5급 기출 연동 / 기상직 A 방식: 답안 골자 직접 작성 + 4항목 루브릭 + 9/7/5급 기출 연동)
 * - STEP 3: 회독 수(1·2·3회독) + 에빙하우스 SRS(D+1/3/7/14) + 데이터 입력·계획·LIVE 5분봉 자동 반영
 */
window.HSPC = window.HSPC || {};

window.HSPC.StudyController = (function () {
  let hooks = null;
  let activeTrack = "const_r1";
  let constFilterYr = "ALL";
  let constFilterTopic = "ALL";
  let constFilterSource = "PAST";
  let constSearch = "";
  let pastFilterCat = "ALL";
  let pastFilterDiff = "ALL";
  let pastFilterM1 = false;
  let pastFilterM2 = false;
  let pastSearch = "";
  let pastDbEnrichPromise = null;
  let pastDbEnriched = false;
  let pastDbEnrichError = false;
  let level5M2Promise = null;
  let level5M2Loaded = false;
  let level5M2Error = false;
  let level5M2Cache = null;
  let constTrapPromise = null;
  let constTrapLoaded = false;
  let constTrapError = false;
  let constTrapCache = [];
  let constLatestPromise = null;
  let constLatestLoaded = false;
  let constLatestSource = "fallback";
  let snCLatest50Promise = null;
  let snCLatest50Cache = [];
  let activePsatDrillTag = null;
  let dynChapterFilter = "ALL";
  let fcstChapterFilter = "ALL";
  let physChapterFilter = "ALL";
  let showSubjectPastDb = false;
  let session = null;
  let modalCtx = null;
  let mockTimerId = null;

  const EXAM_DDAY = {
    psat: "2027-02-27",
    const_r1: "2027-02-27",
    dyn: "2027-07-20",
    fcst: "2027-07-20",
    phys: "2027-07-20"
  };

  function $(id) {
    return document.getElementById(id);
  }

  function daysUntil(targetDateStr, fromDateStr) {
    const a = new Date((fromDateStr || window.HSPC.getTodayLocalStr()) + "T09:00:00");
    const b = new Date(targetDateStr + "T09:00:00");
    return Math.ceil((b - a) / 86400000);
  }

  function addDaysStr(dateStr, days) {
    const d = new Date(dateStr + "T09:00:00");
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }

  // v9.8: 적응형 D-Day 역산 SRS 간격 산출
  function nextSrsDays(rounds, track, todayStr) {
    const dday = EXAM_DDAY[track] || EXAM_DDAY.dyn;
    const remain = daysUntil(dday, todayStr);
    let base;
    if (remain > 0 && remain <= 21) {
      base = rounds <= 2 ? 1 : rounds === 3 ? 2 : 4;
    } else if (remain > 0 && remain <= 60) {
      base = rounds <= 1 ? 1 : rounds === 2 ? 2 : rounds === 3 ? 4 : 7;
    } else {
      base = rounds <= 1 ? 1 : rounds === 2 ? 3 : rounds === 3 ? 7 : 14;
    }
    if (remain > 1) return Math.min(base, remain - 1);
    return Math.max(1, base);
  }

  function formatConstCode(it) {
    const yy = String(it?.yr || "").slice(-2).padStart(2, "0");
    const nn = String(it?.no || "0").padStart(2, "0");
    return `${yy}-5C-${nn}`;
  }

  function stopMockTimer() {
    if (mockTimerId) {
      clearInterval(mockTimerId);
      mockTimerId = null;
    }
  }

  function fmtMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function ensureStudyState(state) {
    state.study = state.study || {
      xp: 0,
      todayXp: 0,
      lastStudyDate: "",
      streakDays: 0,
      completedUnits: {},
      legacyCompletedSubSteps: {},
      wrongBank: [],
      solvedConstIds: [],
      solvedPastIds: [],
      customQuestions: [],
      remedialSteps: [],
      priorityReviewUnits: {},
      pendingAiBridge: null,
      psatLogs: [],
      mockLogs: [],
      offlineChecks: []
    };
    state.study.solvedConstIds = state.study.solvedConstIds || [];
    state.study.solvedPastIds = state.study.solvedPastIds || [];
    state.study.completedUnits = state.study.completedUnits || {};
    state.study.legacyCompletedSubSteps = state.study.legacyCompletedSubSteps || {};
    state.study.remedialSteps = Array.isArray(state.study.remedialSteps) ? state.study.remedialSteps : [];
    state.study.priorityReviewUnits = state.study.priorityReviewUnits || {};
    state.study.psatLogs = Array.isArray(state.study.psatLogs) ? state.study.psatLogs : [];
    state.study.mockLogs = Array.isArray(state.study.mockLogs) ? state.study.mockLogs : [];
    state.study.offlineChecks = Array.isArray(state.study.offlineChecks) ? state.study.offlineChecks : [];
    state.study.essayRubricScores = (state.study.essayRubricScores && typeof state.study.essayRubricScores === "object") ? state.study.essayRubricScores : {};
    const today = window.HSPC.getTodayLocalStr();
    if (state.study.lastStudyDate && state.study.lastStudyDate !== today) {
      state.study.todayXp = 0;
    }
    return state.study;
  }

  function getUnitQuestions(unit, state) {
    const st = ensureStudyState(state);
    const extras = (st.customQuestions || []).filter((q) => q.unitId === unit.id);
    const baseQs = Array.isArray(unit.questions) && unit.questions.length
      ? unit.questions
      : (Array.isArray(unit.drills) ? unit.drills.map((d, idx) => ({
          id: d.id || `${unit.id}-d${idx + 1}`,
          type: d.type || "ox",
          q: d.q,
          answer: typeof d.a === "boolean" ? (d.a ? "O" : "X") : (d.answer || "O"),
          exp: d.exp || ""
        })) : []);
    return [...baseQs, ...extras];
  }

  // 해당 서브노트 단원에 직결되는 실제 기출문항 통합 반환
  // - 기상학 3과목(dyn/fcst/phys): 검수 대표 기출(VERIFIED_EXAMS) + METEOROLOGY_PAST_DB 단원번호(mid) 전수 매핑 통합!
  function getLinkedPastItems(unit) {
    if (!unit) return { kind: null, items: [], verified: [], dbItems: [] };
    const track = unit.track;
    const isMet = track === "dyn" || track === "fcst" || track === "phys";
    if (isMet) {
      const mapByTrack = {
        dyn: window.HSPC.DYN_VERIFIED_EXAMS || {},
        fcst: window.HSPC.FCST_VERIFIED_EXAMS || {},
        phys: window.HSPC.PHYS_VERIFIED_EXAMS || {}
      };
      const subjByTrack = {
        dyn: "기상역학",
        fcst: "일기분석및예보법",
        phys: "물리기상학"
      };
      const verified = Array.isArray(mapByTrack[track][unit.id]) ? mapByTrack[track][unit.id] : [];
      const numMatch = String(unit.title || "").match(/^(\d+\.\d+)/);
      const unitNum = numMatch ? numMatch[1] : "";
      const subj = subjByTrack[track] || unit.subject || "";
      let dbItems = [];
      if (unitNum && subj) {
        const db = window.HSPC.METEOROLOGY_PAST_DB || [];
        const esc = unitNum.replace(".", "\\.");
        const re = new RegExp(`(^|\\s|/)${esc}(\\s|$|[^0-9.])`);
        const verifiedKeys = new Set(verified.map((v) => `${v.grade || ""}|${String(v.year || "").slice(-2)}|${String(v.q || "").slice(0, 12)}`));
        dbItems = db.filter((it) => {
          if (!it || it.cat === "5C") return false;
          if (!String(it.major || "").includes(subj)) return false;
          return re.test(String(it.mid || ""));
        }).map((it) => {
          const grade = String(it.cat || "").startsWith("5") ? "5급" : String(it.cat || "").startsWith("7") ? "7급" : "9급";
          return {
            id: it.id,
            isDbItem: true,
            grade,
            year: it.yr ? `20${it.yr}` : "",
            type: "essay",
            diff: it.diff || "중",
            mid: it.mid || "",
            major: it.major || "",
            topic: it.topic || "",
            q: `[${it.id} · ${it.mid || it.major}] (${it.type || "기출"} / 난이도 ${it.diff || "-"})\n\n주제: ${it.topic}\n\n핵심 수식·물리적 메커니즘·답안 전개 골자를 작성하세요.`,
            answer: String(it.kw || "핵심 개념 정리").replace(/\(키워드\)\s*/g, "• "),
            exp: `출제 단원: ${it.major} > ${it.mid}`,
            rubric: [
              "출제 주제의 핵심 정의 및 지배 방정식/관계식을 정확히 명시했는가?",
              "핵심 키워드와 물리적 인과관계를 논리적으로 전개했는가?",
              "관련 변수의 정의·단위·부호 조건을 빠짐없이 확인했는가?",
              "비교 개념 또는 적용 한계점까지 답안에 포함했는가?"
            ]
          };
        }).filter((it) => !verifiedKeys.has(`${it.grade}|${it.year.slice(-2)}|${it.q.slice(0, 12)}`));
      }
      return {
        kind: "met_merged",
        verified,
        dbItems,
        items: [...verified, ...dbItems]
      };
    }
    if (Array.isArray(unit.constPastIds) || unit.constDbFilter) {
      const items = matchConstPastQuestions(unit);
      return { kind: "const", verified: [], dbItems: items, items };
    }
    return { kind: null, verified: [], dbItems: [], items: [] };
  }

  /**
   * 공용 헌법 기출 매처 (study.js & studyRemedial.js 단일 원천)
   * 1순위: unit.constPastIds (명시적 화이트리스트 — 빈 배열이면 0문항)
   * 2순위: unit.constDbFilter 엄격 모드 (topic AND 강제 + excludeIds/excludeKeywords + 기본 it.q/it.topic 매칭)
   */
  function matchConstPastQuestions(unit) {
    if (!unit) return [];
    const db = Array.isArray(window.HSPC.CONST_PAST_DB) ? window.HSPC.CONST_PAST_DB : [];
    if (!db.length) return [];

    if (Array.isArray(unit.constPastIds)) {
      const byId = new Map();
      db.forEach((it) => { if (it && it.id) byId.set(it.id, it); });
      const out = [];
      const seen = new Set();
      unit.constPastIds.forEach((id) => {
        if (!id || seen.has(id)) return;
        const found = byId.get(id);
        if (found) {
          seen.add(id);
          out.push(found);
        }
      });
      return out;
    }

    if (!unit.constDbFilter) return [];
    const f = unit.constDbFilter;
    const kws = (f.keywords || []).map((k) => String(k || "").toLowerCase()).filter(Boolean);
    const exclIds = new Set(Array.isArray(f.excludeIds) ? f.excludeIds : []);
    const exclKws = (f.excludeKeywords || []).map((k) => String(k || "").toLowerCase()).filter(Boolean);
    const matchAllScope = f.matchScope === "all";

    return db.filter((it) => {
      if (!it) return false;
      if (exclIds.has(it.id)) return false;
      if (f.topic && it.topic !== f.topic) return false;
      const hay = matchAllScope
        ? `${it.topic || ""} ${it.q || ""} ${(it.choices || []).join(" ")} ${it.exp || ""}`.toLowerCase()
        : `${it.topic || ""} ${it.q || ""}`.toLowerCase();
      if (exclKws.length && exclKws.some((k) => hay.includes(k))) return false;
      if (kws.length && !kws.some((k) => hay.includes(k))) return false;
      return true;
    });
  }
  window.HSPC.matchConstPastQuestions = matchConstPastQuestions;

  function renderHeader(state) {
    const st = ensureStudyState(state);
    const today = window.HSPC.getTodayLocalStr();
    const units = window.HSPC.STUDY_UNITS || [];
    const totalRounds = Object.values(st.completedUnits).reduce((s, r) => s + (r.rounds || (r.attempts ? 1 : 0)), 0);
    const doneUnitsCnt = units.filter((u) => (st.completedUnits[u.id]?.rounds || st.completedUnits[u.id]?.attempts || 0) > 0).length;
    const srsDueCnt = units.filter((u) => {
      const rec = st.completedUnits[u.id];
      return rec && rec.nextReviewDate && rec.nextReviewDate <= today;
    }).length;
    const pastAll = (window.HSPC.METEOROLOGY_PAST_DB || []).filter((x) => x && x.cat !== "5C");
    const pastTotal = pastAll.length;
    const pastDone = (st.solvedPastIds || []).filter((id) => !String(id).includes("-5C-")).length;
    const constTotal = (window.HSPC.CONST_PAST_DB || []).length;
    const constDone = (st.solvedConstIds || []).length;

    const bar = $("study-stats-bar");
    if (!bar) return;
    bar.innerHTML = `
      <div class="plan-stat-card">
        <div class="plan-stat-label">서브노트 회독 현황</div>
        <div class="plan-stat-val tabular" style="color:var(--primary);">${doneUnitsCnt}/${units.length}단원 <span style="font-size:12px;color:var(--text-muted);font-weight:400;">(누적 ${totalRounds}회독)</span></div>
      </div>
      <div class="plan-stat-card">
        <div class="plan-stat-label">SRS 복습 대기 (D+1/3/7/14)</div>
        <div class="plan-stat-val tabular" style="color:${srsDueCnt > 0 ? "var(--energy-orange)" : "var(--trust-emerald)"};">${srsDueCnt}단원</div>
      </div>
      <div class="plan-stat-card">
        <div class="plan-stat-label">기출 완료 (헌법 · 기상학)</div>
        <div class="plan-stat-val tabular" style="color:var(--trust-emerald);">헌법 ${constDone}/${constTotal} · 기상 ${pastDone}/${pastTotal}</div>
      </div>
      <div class="plan-stat-card">
        <div class="plan-stat-label">오답 복습 대기</div>
        <div class="plan-stat-val tabular" style="color:${(st.wrongBank || []).length ? "#e11d48" : "var(--text-primary)"};">${(st.wrongBank || []).length}문항</div>
      </div>
    `;
  }

  function renderTracks(state) {
    const tabs = $("study-track-tabs");
    if (!tabs) return;
    const tracks = window.HSPC.STUDY_TRACKS || [];
    if (!tracks.some((t) => t.id === activeTrack)) activeTrack = tracks[0]?.id || "const_r1";
    tabs.innerHTML = tracks.map((t) => `
      <button class="div-tab-btn ${t.id === activeTrack ? "active" : ""}" data-track="${t.id}">
        <span class="pt-div-dot" style="background:${t.color};margin-right:5px;"></span>${t.name}
      </button>
    `).join("");

    tabs.querySelectorAll(".div-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTrack = btn.dataset.track;
        showSubjectPastDb = false;
        render(hooks.getState());
      });
    });

    const curTrack = tracks.find((t) => t.id === activeTrack) || tracks[0];
    const pastBtn = $("btn-study-subject-past");
    if (pastBtn && curTrack) {
      if (activeTrack === "psat") {
        pastBtn.style.display = "none";
      } else {
        pastBtn.style.display = "";
        if (showSubjectPastDb) {
          pastBtn.textContent = "← 단원 목록으로";
          pastBtn.classList.add("btn-primary");
        } else {
          pastBtn.textContent = `${curTrack.name} 기출문제 풀기`;
          pastBtn.classList.remove("btn-primary");
        }
      }
    }
  }

  // v10.1.2: 헌법 2026 최신판례(sn-c-latest) 정적 JSON 지연 로더 + 오프라인/실패 폴백
  function mergeConstLatestData(payload) {
    if (!payload || typeof payload !== "object") return false;
    const findTargets = () => [
      ...(window.HSPC.STUDY_UNITS || []).filter((u) => u && u.id === "sn-c-latest"),
      ...(window.HSPC.SUBNOTES_CONST || []).filter((u) => u && u.id === "sn-c-latest")
    ];
    const targets = findTargets();
    if (!targets.length) return false;
    let added = false;
    const uniqueTargets = Array.from(new Set(targets));
    uniqueTargets.forEach((unit) => {
      if (Array.isArray(payload.cases) && unit.topics && unit.topics[0] && unit.topics[0].items && unit.topics[0].items[0]) {
        const item = unit.topics[0].items[0];
        item.cases = Array.isArray(item.cases) ? item.cases : [];
        const seenC = new Set(item.cases.map((c) => c && c.id).filter(Boolean));
        payload.cases.forEach((c) => {
          if (c && c.id && !seenC.has(c.id)) {
            item.cases.push(Object.assign({}, c));
            seenC.add(c.id);
            added = true;
          }
        });
      }
      if (Array.isArray(payload.questions)) {
        unit.questions = Array.isArray(unit.questions) ? unit.questions : [];
        const seenQ = new Set(unit.questions.map((q) => q && q.id).filter(Boolean));
        payload.questions.forEach((q) => {
          if (q && q.id && !seenQ.has(q.id)) {
            unit.questions.push(Object.assign({}, q));
            seenQ.add(q.id);
            added = true;
          }
        });
      }
    });
    return added;
  }

  function ensureConstLatestLoaded() {
    if (constLatestLoaded) return Promise.resolve(false);
    if (constLatestPromise) return constLatestPromise;
    constLatestPromise = fetch("./data/constLatest2026.json?v=10.1.2")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((payload) => {
        const changed = mergeConstLatestData(payload);
        constLatestLoaded = true;
        constLatestSource = "json";
        return changed;
      })
      .catch(() => {
        constLatestLoaded = false;
        constLatestSource = "fallback";
        constLatestPromise = null;
        return false;
      });
    return constLatestPromise;
  }

  // Batch 4 Track 3-1: sn_c_latest.json (50문항) 로더 + 「오늘의 3분 오답·최신판례 10문항」 큐
  function ensureSnCLatest50Loaded() {
    if (snCLatest50Cache.length > 0) return Promise.resolve(snCLatest50Cache);
    if (snCLatest50Promise) return snCLatest50Promise;
    snCLatest50Promise = fetch("./data/sn_c_latest.json?v=10.1.3")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((arr) => {
        if (Array.isArray(arr) && arr.length) {
          snCLatest50Cache = arr.map((it) => ({
            id: it.id,
            type: "ox",
            topic: it.topic || "2026 최신판례",
            q: it.question || it.q || "",
            answer: it.answer || "O",
            exp: it.explanation || it.exp || ""
          }));
        }
        return snCLatest50Cache;
      })
      .catch(() => {
        snCLatest50Promise = null;
        return [];
      });
    return snCLatest50Promise;
  }

  function fetchJsonWithTimeout(url, timeoutMs = 8000) {
    const hasAbort = typeof AbortController === "function";
    const ctrl = hasAbort ? new AbortController() : null;
    const timer = hasAbort ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    const opts = ctrl ? { signal: ctrl.signal } : {};
    return fetch(url, opts)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .finally(() => { if (timer) clearTimeout(timer); });
  }

  function resolveQuestionById(qid, state) {
    const st = ensureStudyState(state);
    const units = [...(window.HSPC.STUDY_UNITS || []), ...(st.remedialSteps || [])];
    for (const u of units) {
      const hit = getUnitQuestions(u, state).find((q) => q && q.id === qid);
      if (hit) return Object.assign({}, hit);
    }
    const cHit = (window.HSPC.CONST_PAST_DB || []).find((x) => x && x.id === qid);
    if (cHit) return Object.assign({ isConstDb: true, displayCode: formatConstCode(cHit) }, cHit);
    const tHit = constTrapCache.find((x) => x && x.id === qid);
    if (tHit) return Object.assign({}, tHit);
    const mHit = (window.HSPC.METEOROLOGY_PAST_DB || []).find((x) => x && x.id === qid);
    if (mHit) return Object.assign({ isPastDb: true, type: "essay", q: `[${mHit.id}] ${mHit.topic}`, answer: String(mHit.kw || "") }, mHit);
    return null;
  }

  function buildThreeMinQuickQueue(state, latest50List) {
    const st = ensureStudyState(state);
    const wrongIds = Array.isArray(st.wrongBank) ? st.wrongBank.slice().reverse() : [];
    const picked = [];
    const seen = new Set();
    for (const wid of wrongIds) {
      if (picked.length >= 6) break;
      const q = resolveQuestionById(wid, state);
      if (q && !seen.has(q.id)) {
        picked.push(q);
        seen.add(q.id);
      }
    }
    const fallbackLatest = (() => {
      if (Array.isArray(latest50List) && latest50List.length) return latest50List;
      if (snCLatest50Cache.length) return snCLatest50Cache;
      const u = (window.HSPC.STUDY_UNITS || []).find((x) => x && x.id === "sn-c-latest");
      return u ? getUnitQuestions(u, state) : [];
    })();
    for (const lq of fallbackLatest) {
      if (picked.length >= 10) break;
      if (lq && lq.id && !seen.has(lq.id)) {
        picked.push(Object.assign({}, lq));
        seen.add(lq.id);
      }
    }
    return picked.slice(0, 10);
  }

  function getLowRubricEssayItems(state, trackId) {
    const st = ensureStudyState(state);
    const scores = st.essayRubricScores || {};
    const out = [];
    Object.entries(scores).forEach(([id, info]) => {
      if (!info || Number(info.score) >= 3) return;
      if (trackId && info.track && info.track !== trackId) return;
      const mHit = (window.HSPC.METEOROLOGY_PAST_DB || []).find((x) => x && x.id === id);
      if (mHit) {
        out.push(buildPastDbQuestions([mHit])[0]);
        return;
      }
      const q = resolveQuestionById(id, state);
      if (q) out.push(q);
    });
    return out;
  }

  function startQuickQueueSession(items, title, state) {
    if (!Array.isArray(items) || !items.length) return;
    stopMockTimer();
    session = {
      phase: "quiz",
      unit: null,
      clozeMode: false,
      unitId: "__quick10__",
      title,
      unitWeight: Math.max(1, Math.round(items.length / 5)),
      planMatchKeywords: ["헌법", "오답", "최신판례"],
      queue: items.map((q) => Object.assign({}, q)),
      idx: 0,
      wrongQueue: [],
      inWrongPass: false,
      correctCnt: 0,
      totalFirstPass: items.length,
      combo: 0,
      answered: false,
      lastCorrect: false,
      revealRecall: false,
      essayDraft: "",
      showNoteRef: false,
      showNotesDrawer: false
    };
    renderPlayer(state);
  }

  // v10.1.2: PSAT 오답태그 12종(L1~S4) 취약 TOP 3 자동 집계
  function computePsatWeakTop3(logs) {
    const tagDefs = Array.isArray(window.HSPC.PSAT_WRONG_TAGS) ? window.HSPC.PSAT_WRONG_TAGS : [];
    const defMap = new Map(tagDefs.map((t) => [t.code, t]));
    const bucket = new Map();
    (Array.isArray(logs) ? logs : []).forEach((l) => {
      if (!l) return;
      const tags = (Array.isArray(l.wrongTags) && l.wrongTags.length) ? l.wrongTags : (l.tag ? [l.tag] : []);
      const score = Number(l.score);
      const validScore = Number.isFinite(score) ? score : null;
      tags.forEach((rawCode) => {
        const code = String(rawCode || "").trim().toUpperCase();
        if (!defMap.has(code)) return;
        if (!bucket.has(code)) bucket.set(code, { code, count: 0, scoreSum: 0, scoreCnt: 0, rounds: [] });
        const b = bucket.get(code);
        b.count += 1;
        if (validScore !== null) { b.scoreSum += validScore; b.scoreCnt += 1; }
        b.rounds.push({ date: l.date || "", round: l.round || "", score: validScore, memo: l.memo || "" });
      });
    });
    return Array.from(bucket.values())
      .map((b) => {
        const meta = defMap.get(b.code) || { area: "", label: b.code };
        return {
          code: b.code,
          area: meta.area,
          label: meta.label,
          count: b.count,
          avgScore: b.scoreCnt ? Math.round(b.scoreSum / b.scoreCnt) : null,
          rounds: b.rounds
        };
      })
      .sort((a, b) => (b.count - a.count) || ((a.avgScore ?? 999) - (b.avgScore ?? 999)) || a.code.localeCompare(b.code))
      .slice(0, 3);
  }

  function getPsatDrillChecklist(code) {
    const prefix = String(code || "L")[0];
    if (prefix === "D") {
      return [
        "표·그래프의 단위(%, 만원, 명)와 각주 조건을 먼저 밑줄 표시",
        "정밀 나눗셈 대신 유효숫자 2~3자리·분수 대소비교 어림산 우선 적용",
        "선지 소거 후 계산량이 가장 적은 선지 1~2개만 최종 검산"
      ];
    }
    if (prefix === "S") {
      return [
        "법조문 본문보다 단서('다만', '이외', '하지 아니한다')와 예외 기준을 먼저 체크",
        "규칙·경우의 수는 표로 분기 조건을 고정하고 누락 케이스 1회 교차 점검",
        "시간 지연 문항은 2분 경과 시 가설 대입/선지 역추적으로 전환"
      ];
    }
    return [
      "지문 첫 문단 핵심 화제와 접속어('그러나', '다만', '따라서') 논리 뼈대 표기",
      "선지 일치·불일치 판단 시 주어·범위('일부/모두')·인과 방향 역전 집중 확인",
      "논리퀴즈는 확정 조건부터 슬롯에 배치해 모순 선지를 즉시 소거"
    ];
  }

  function startPsatWeaknessDrill(tagCode, state) {
    activePsatDrillTag = String(tagCode || "").toUpperCase() || null;
    if (hooks && typeof hooks.getState === "function") {
      renderUnitGrid(state || hooks.getState());
    }
    return activePsatDrillTag;
  }

  // v10.3.4: PSAT 오답로그(.xlsx / .csv) 브라우저 내장 원클릭 파서 (외부 CDN 없음 · 오프라인 PWA 지원)
  const PSAT_SUBJ_MAP = {
    "5L": { code: "5L", area: "언어논리" },
    "언어논리": { code: "5L", area: "언어논리" },
    "언어": { code: "5L", area: "언어논리" },
    "언": { code: "5L", area: "언어논리" },
    "5D": { code: "5D", area: "자료해석" },
    "자료해석": { code: "5D", area: "자료해석" },
    "자료": { code: "5D", area: "자료해석" },
    "자": { code: "5D", area: "자료해석" },
    "5S": { code: "5S", area: "상황판단" },
    "상황판단": { code: "5S", area: "상황판단" },
    "상황": { code: "5S", area: "상황판단" },
    "상": { code: "5S", area: "상황판단" }
  };

  function normalizePsatSubj(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;
    const upper = s.toUpperCase();
    if (PSAT_SUBJ_MAP[upper]) return PSAT_SUBJ_MAP[upper];
    if (PSAT_SUBJ_MAP[s]) return PSAT_SUBJ_MAP[s];
    if (upper.startsWith("5L") || s.includes("언어")) return PSAT_SUBJ_MAP["5L"];
    if (upper.startsWith("5D") || s.includes("자료")) return PSAT_SUBJ_MAP["5D"];
    if (upper.startsWith("5S") || s.includes("상황")) return PSAT_SUBJ_MAP["5S"];
    return null;
  }

  function normalizePsatYear(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return "";
    return digits.length >= 4 ? digits.slice(-2) : digits.padStart(2, "0");
  }

  function excelSerialToIso(val) {
    const s = String(val || "").trim();
    if (!s) return "";
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(s)) {
      const [y, m, d] = s.split("-");
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }
    if (/^\d{4}[./]\d{1,2}[./]\d{1,2}$/.test(s)) {
      const [y, m, d] = s.split(/[./]/);
      return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    }
    const n = Number(s);
    if (Number.isFinite(n) && n > 30000 && n < 70000) {
      const utcMs = Math.round((n - 25569) * 86400 * 1000);
      const dt = new Date(utcMs);
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
      const d = String(dt.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    return "";
  }

  async function unzipXlsxEntries(buffer) {
    const bytes = new Uint8Array(buffer);
    const dv = new DataView(buffer);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("유효한 .xlsx(ZIP) 형식이 아닙니다.");
    const cdSize = dv.getUint32(eocd + 12, true);
    const cdOffset = dv.getUint32(eocd + 16, true);
    const dec = new TextDecoder("utf-8");
    const entries = new Map();
    let ptr = cdOffset;
    const end = cdOffset + cdSize;
    while (ptr < end && dv.getUint32(ptr, true) === 0x02014b50) {
      const method = dv.getUint16(ptr + 10, true);
      const compSize = dv.getUint32(ptr + 20, true);
      const nameLen = dv.getUint16(ptr + 28, true);
      const extraLen = dv.getUint16(ptr + 30, true);
      const commentLen = dv.getUint16(ptr + 32, true);
      const localOffset = dv.getUint32(ptr + 42, true);
      const name = dec.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;
      if (!name.endsWith(".xml") && !name.endsWith(".rels")) continue;
      const lNameLen = dv.getUint16(localOffset + 26, true);
      const lExtraLen = dv.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(dataStart, dataStart + compSize);
      if (method === 0) {
        entries.set(name, dec.decode(slice));
      } else if (method === 8) {
        if (typeof DecompressionStream !== "function") {
          throw new Error("현재 브라우저는 내장 .xlsx 압축 해제를 지원하지 않습니다. CSV로 저장해 가져오세요.");
        }
        const ds = new DecompressionStream("deflate-raw");
        const stream = new Blob([slice]).stream().pipeThrough(ds);
        const text = await new Response(stream).text();
        entries.set(name, text);
      }
    }
    return entries;
  }

  function colLettersToIdx(ref) {
    const m = /^([A-Z]+)/i.exec(String(ref || ""));
    if (!m) return 0;
    let idx = 0;
    const s = m[1].toUpperCase();
    for (let i = 0; i < s.length; i++) idx = idx * 26 + (s.charCodeAt(i) - 64);
    return idx - 1;
  }

  function parseSheetXmlRows(xmlText, sharedStrings) {
    const doc = new DOMParser().parseFromString(xmlText, "application/xml");
    const rows = [];
    const rowEls = doc.getElementsByTagName("row");
    for (let i = 0; i < rowEls.length; i++) {
      const cells = rowEls[i].getElementsByTagName("c");
      const arr = [];
      for (let j = 0; j < cells.length; j++) {
        const c = cells[j];
        const colIdx = colLettersToIdx(c.getAttribute("r"));
        const t = c.getAttribute("t") || "";
        let val = "";
        if (t === "s") {
          const vEl = c.getElementsByTagName("v")[0];
          const si = vEl ? Number(vEl.textContent) : -1;
          val = (si >= 0 && si < sharedStrings.length) ? sharedStrings[si] : "";
        } else if (t === "inlineStr") {
          const tEls = c.getElementsByTagName("t");
          for (let k = 0; k < tEls.length; k++) val += tEls[k].textContent || "";
        } else {
          const vEl = c.getElementsByTagName("v")[0];
          val = vEl ? (vEl.textContent || "") : "";
        }
        arr[colIdx] = val.trim();
      }
      if (arr.some((x) => x)) rows.push(arr);
    }
    return rows;
  }

  function parseCsvRows(text) {
    const rows = [];
    const lines = String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      const out = [];
      let cur = "";
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
          else inQ = !inQ;
        } else if (ch === "," && !inQ) {
          out.push(cur.trim()); cur = "";
        } else {
          cur += ch;
        }
      }
      out.push(cur.trim());
      if (out.some((x) => x)) rows.push(out);
    }
    return rows;
  }

  async function parsePsatWorkbookFile(file) {
    const name = String(file?.name || "").toLowerCase();
    if (name.endsWith(".csv") || name.endsWith(".tsv")) {
      const text = await file.text();
      return { summaryRows: parseCsvRows(text), wrongRows: [] };
    }
    const buf = await file.arrayBuffer();
    const entries = await unzipXlsxEntries(buf);
    const sharedStrings = [];
    if (entries.has("xl/sharedStrings.xml")) {
      const ssDoc = new DOMParser().parseFromString(entries.get("xl/sharedStrings.xml"), "application/xml");
      const sis = ssDoc.getElementsByTagName("si");
      for (let i = 0; i < sis.length; i++) {
        const tEls = sis[i].getElementsByTagName("t");
        let s = "";
        for (let k = 0; k < tEls.length; k++) s += tEls[k].textContent || "";
        sharedStrings.push(s);
      }
    }
    const relMap = new Map();
    if (entries.has("xl/_rels/workbook.xml.rels")) {
      const relDoc = new DOMParser().parseFromString(entries.get("xl/_rels/workbook.xml.rels"), "application/xml");
      const rels = relDoc.getElementsByTagName("Relationship");
      for (let i = 0; i < rels.length; i++) {
        const id = rels[i].getAttribute("Id");
        let target = rels[i].getAttribute("Target") || "";
        target = target.replace(/^\/+/, "");
        if (!target.startsWith("xl/")) target = `xl/${target}`;
        relMap.set(id, target);
      }
    }
    const sheetsByName = new Map();
    if (entries.has("xl/workbook.xml")) {
      const wbDoc = new DOMParser().parseFromString(entries.get("xl/workbook.xml"), "application/xml");
      const sheets = wbDoc.getElementsByTagName("sheet");
      for (let i = 0; i < sheets.length; i++) {
        const sName = sheets[i].getAttribute("name") || "";
        const rId = sheets[i].getAttribute("r:id") || sheets[i].getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") || "";
        const path = relMap.get(rId) || `xl/worksheets/sheet${i + 1}.xml`;
        if (entries.has(path)) {
          sheetsByName.set(sName, parseSheetXmlRows(entries.get(path), sharedStrings));
        }
      }
    }
    const summaryRows = sheetsByName.get("회차요약") || Array.from(sheetsByName.values())[0] || [];
    const wrongRows = sheetsByName.get("오답목록") || Array.from(sheetsByName.values())[1] || [];
    return { summaryRows, wrongRows };
  }

  function extractPsatImportRecords(summaryRows, wrongRows, today) {
    const validTagSet = new Set((window.HSPC.PSAT_WRONG_TAGS || []).map((t) => t.code));
    // 1) 오답목록에서 (연도|과목코드)별 L1~S4 태그 빈도 집계
    const tagFreqBySet = new Map();
    let wHeaderIdx = wrongRows.findIndex((r) => r.some((c) => String(c || "").includes("문항코드")));
    const wStart = wHeaderIdx >= 0 ? wHeaderIdx + 1 : 0;
    for (let i = wStart; i < wrongRows.length; i++) {
      const row = wrongRows[i];
      const qCode = String(row[0] || "").trim().toUpperCase();
      const tagRaw = String(row[1] || "").trim().toUpperCase();
      if (!qCode || !validTagSet.has(tagRaw)) continue;
      const m = /^(\d{2,4})\s*[-_ ]\s*(5L|5D|5S|언|자|상)/i.exec(qCode);
      if (!m) continue;
      const yy = normalizePsatYear(m[1]);
      const subj = normalizePsatSubj(m[2]);
      if (!yy || !subj) continue;
      const key = `${yy}|${subj.code}`;
      if (!tagFreqBySet.has(key)) tagFreqBySet.set(key, new Map());
      const fm = tagFreqBySet.get(key);
      fm.set(tagRaw, (fm.get(tagRaw) || 0) + 1);
    }

    // 2) 회차요약 파싱
    const records = [];
    let sHeaderIdx = summaryRows.findIndex((r) => r.some((c) => String(c || "").includes("원점수")) && r.some((c) => String(c || "").includes("과목")));
    const headerRow = sHeaderIdx >= 0 ? summaryRows[sHeaderIdx] : [];
    const colDate = Math.max(0, headerRow.findIndex((c) => String(c || "").includes("날짜")));
    const colYear = headerRow.findIndex((c) => String(c || "").includes("연도"));
    const colSubj = headerRow.findIndex((c) => String(c || "").includes("과목"));
    const colScore = headerRow.findIndex((c) => String(c || "").includes("원점수"));
    const colMin = headerRow.findIndex((c) => String(c || "").includes("소요"));
    const colRepTag = headerRow.findIndex((c) => String(c || "").includes("태그"));
    const colMemo = headerRow.findIndex((c) => String(c || "").includes("총평") || String(c || "").includes("메모"));

    const sStart = sHeaderIdx >= 0 ? sHeaderIdx + 1 : 0;
    for (let i = sStart; i < summaryRows.length; i++) {
      const row = summaryRows[i];
      const subj = normalizePsatSubj(row[colSubj >= 0 ? colSubj : 2]);
      const scoreVal = Number(row[colScore >= 0 ? colScore : 3]);
      if (!subj || !Number.isFinite(scoreVal) || scoreVal < 0 || scoreVal > 100) continue;
      const dateIso = excelSerialToIso(row[colDate]) || today;
      const yy = normalizePsatYear(row[colYear >= 0 ? colYear : 1]);
      const minutes = colMin >= 0 ? Math.max(1, Number(row[colMin]) || 90) : 90;
      const repTag = colRepTag >= 0 ? String(row[colRepTag] || "").trim().toUpperCase() : "";
      const memo = colMemo >= 0 ? String(row[colMemo] || "").trim() : "";

      const setKey = yy ? `${yy}|${subj.code}` : "";
      const fm = setKey && tagFreqBySet.has(setKey) ? new Map(tagFreqBySet.get(setKey)) : new Map();
      if (validTagSet.has(repTag)) fm.set(repTag, (fm.get(repTag) || 0) + 1);
      const sortedTags = Array.from(fm.entries())
        .sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]))
        .map(([code]) => code);

      const roundLabel = yy ? `${yy} ${subj.code} ${subj.area}` : `${dateIso} ${subj.code} ${subj.area}`;
      const importId = `psat-xlsx-${dateIso}-${subj.code}-${yy || i}`;
      records.push({
        id: importId,
        date: dateIso,
        area: subj.area,
        subject: subj.area,
        subjectCode: subj.code,
        round: roundLabel,
        score: scoreVal,
        minutes,
        tag: sortedTags[0] || "",
        wrongTags: sortedTags,
        memo,
        source: "xlsx"
      });
    }
    return records;
  }

  // v9.8: 1차 PSAT 경량 기록 트랙 (오프라인 90 : 앱 10 · R&D 실적 및 주간 계획 연동)
  function renderPsatPanel(state, grid) {
    const st = ensureStudyState(state);
    const logs = st.psatLogs || [];
    const today = window.HSPC.getTodayLocalStr();
    const ddayRemain = daysUntil(EXAM_DDAY.psat, today);
    const avgScore = logs.length ? Math.round(logs.reduce((s, l) => s + (Number(l.score) || 0), 0) / logs.length) : 0;
    const weekAgo = addDaysStr(today, -6);
    const weekCnt = logs.filter((l) => l.date >= weekAgo).length;
    const weakTop3 = computePsatWeakTop3(logs);

    if (activePsatDrillTag) {
      const def = (window.HSPC.PSAT_WRONG_TAGS || []).find((t) => t.code === activePsatDrillTag) || { code: activePsatDrillTag, area: "PSAT", label: activePsatDrillTag };
      const matchedLogs = logs.filter((l) => {
        const ts = Array.isArray(l.wrongTags) && l.wrongTags.length ? l.wrongTags : (l.tag ? [l.tag] : []);
        return ts.includes(def.code);
      }).slice(-5).reverse();
      const checks = getPsatDrillChecklist(def.code);
      grid.className = "study-pastdb-wrap";
      grid.innerHTML = `
        <div class="psat-drill-card" id="psat-drill-stage">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:6px;min-width:0;">
              <span class="badge badge-warn study-q-code">${def.code}</span>
              <strong style="font-size:14px;">${def.label}</strong>
            </div>
            <button type="button" class="btn btn-sm" id="btn-psat-drill-back" style="height:36px;">← 돌아가기</button>
          </div>
          <ol class="psat-drill-checks">
            ${checks.map((c) => `<li>${c}</li>`).join("")}
          </ol>
          <div class="study-pastdb-list">
            ${matchedLogs.length ? matchedLogs.map((l) => `
              <div class="study-pastdb-row is-done">
                <span class="badge badge-info study-q-code">${l.date}</span>
                <strong class="study-q-code">${l.score}점</strong>
                <div style="flex:1;min-width:0;font-size:12.5px;">${l.round || ""}${l.memo ? ` · ${l.memo}` : ""}</div>
              </div>
            `).join("") : `<div class="page-subtitle">해당 태그 누적 회차 없음</div>`}
          </div>
          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-psat-drill-done" style="height:36px;">재출제 드릴 완료 (+2단위)</button>
          </div>
        </div>
      `;
      if ($("btn-psat-drill-back")) {
        $("btn-psat-drill-back").addEventListener("click", () => {
          activePsatDrillTag = null;
          renderUnitGrid(hooks.getState());
        });
      }
      if ($("btn-psat-drill-done")) {
        $("btn-psat-drill-done").addEventListener("click", () => {
          const logId = `psat-drill-${Date.now()}`;
          const drillRound = `약점 재출제 (${def.code})`;
          st.psatLogs.push({ id: logId, date: today, area: def.area || "언어논리", subject: def.area || "언어논리", round: drillRound, score: avgScore || 75, minutes: 20, tag: def.code, wrongTags: [def.code], memo: "재출제 드릴 완료" });
          if (state && state.activeDraft && state.activeDraft.actuals && state.activeDraft.actuals.rnd) {
            state.activeDraft.actuals.rnd.studyMinutes = Number(state.activeDraft.actuals.rnd.studyMinutes || 0) + 20;
          }
          if (hooks && hooks.onLessonComplete) {
            hooks.onLessonComplete({ unitId: logId, sourceStudyKey: `psat-drill:${def.code}`, title: drillRound, units: 2, planMatchKeywords: ["PSAT", def.area || "기출", "오답"] });
          }
          activePsatDrillTag = null;
          hooks.onMutate();
          render(state);
        });
      }
      return;
    }

    const curWeekKey = (window.HSPC.PlanController && typeof window.HSPC.PlanController.getCurrentPlanWeekKey === "function")
      ? window.HSPC.PlanController.getCurrentPlanWeekKey(today)
      : "";
    const curWeekCards = ((state && state.plans && state.plans["2027"] && state.plans["2027"].cascade && state.plans["2027"].cascade.weeks && curWeekKey)
      ? (state.plans["2027"].cascade.weeks[curWeekKey] || [])
      : []).filter((c) => c && (c.div === "rnd" || Number(c.pillarId) === 1 || Number(c.pillarId) === 2) && !c.done);
    const notifyStudy = (msg) => {
      if (window.HSPC.showToast) window.HSPC.showToast(msg);
      else console.info("[Study]", msg);
    };
    let activeOfflinePreset = null;

    grid.className = "study-pastdb-wrap";
    grid.innerHTML = `
      <div class="study-psat-grid tabular">
        <div class="study-psat-kpi"><span>1차 시험 D-Day</span><strong style="color:var(--brand-crimson);">${ddayRemain >= 0 ? `D-${ddayRemain}` : "완료"}</strong></div>
        <div class="study-psat-kpi"><span>누적 실전 기록</span><strong>${logs.length}회</strong></div>
        <div class="study-psat-kpi"><span>최근 7일 완료</span><strong>${weekCnt}회</strong></div>
        <div class="study-psat-kpi"><span>평균 점수</span><strong>${avgScore ? `${avgScore}점` : "-"}</strong></div>
      </div>
      <div class="card" style="padding:14px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div class="study-sec-heading" style="font-size:14px;margin:0;">원터치 오프라인 실전 기록</div>
          <div class="btn-row">
            <button type="button" class="btn btn-sm btn-energy" id="btn-psat-xlsx-import">엑셀 가져오기 (.xlsx)</button>
            <input type="file" id="psat-xlsx-file-in" accept=".xlsx,.csv,.tsv" style="display:none;" />
            <button type="button" class="btn btn-sm" data-offline-preset="psat90">PSAT 90분</button>
            <button type="button" class="btn btn-sm btn-primary" data-offline-preset="met120">2차 백지 120분</button>
            <button type="button" class="btn btn-sm" data-offline-preset="const25">헌법 25분</button>
          </div>
        </div>
        <div class="study-psat-form-row">
          <select id="psat-area-sel" style="width:auto;">
            <option value="언어논리">5L 언어논리</option>
            <option value="자료해석">5D 자료해석</option>
            <option value="상황판단">5S 상황판단</option>
            <option value="2차 백지">2차 백지</option>
            <option value="헌법">헌법</option>
          </select>
          <input type="text" id="psat-round-in" placeholder="회차 (예: 17 5D)" style="width:140px;" />
          <input type="number" id="psat-score-in" placeholder="점수" min="0" max="100" style="width:82px;" />
          <input type="number" id="psat-min-in" placeholder="소요(분)" min="1" max="180" value="90" style="width:88px;" />
          <select id="psat-tag-sel" style="width:auto;">
            ${(window.HSPC.PSAT_WRONG_TAGS || []).map((tg) => `<option value="${tg.code}">${tg.label}</option>`).join("")}
          </select>
          <select id="psat-week-card-sel" style="width:auto;max-width:190px;">
            <option value="">주간 카드 자동 매칭</option>
            ${curWeekCards.map((c) => `<option value="${c.id}">${String(c.text || c.title || c.id).slice(0, 26)}</option>`).join("")}
          </select>
          <input type="text" id="psat-memo-in" class="field-grow" placeholder="복기 메모 (선택)" />
          <button type="button" class="btn btn-primary btn-sm" id="btn-psat-save">기록 저장 (+9단위)</button>
        </div>
      </div>
      <div class="psat-weak-card" id="psat-weak-top3">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div class="study-sec-heading" style="font-size:13.5px;margin:0;">오답태그 취약 TOP 3 (L1~S4)</div>
          <span class="badge badge-neutral tabular">${weakTop3.length}/3</span>
        </div>
        ${weakTop3.length ? `
          <div class="psat-weak-list">
            ${weakTop3.map((it, idx) => `
              <div class="psat-weak-row">
                <div class="psat-weak-info">
                  <strong class="tabular" style="color:#8c0027;">#${idx + 1}</strong>
                  <span class="badge badge-warn study-q-code">${it.code}</span>
                  <span>${it.label.replace(/^[LDS]\d+\s+/, "")}</span>
                </div>
                <div class="psat-weak-actions">
                  <span class="badge badge-neutral">${it.count}회${it.avgScore !== null ? ` · ${it.avgScore}점` : ""}</span>
                  <button type="button" class="btn btn-primary btn-sm" style="height:36px;" data-psat-drill-tag="${it.code}">재출제 드릴</button>
                </div>
              </div>
            `).join("")}
          </div>
        ` : `<div class="page-subtitle" style="margin-top:6px;">기록 누적 시 취약 태그 TOP 3 자동 집계</div>`}
      </div>
      <div class="study-pastdb-list">
        ${logs.length ? logs.slice().reverse().map((l) => {
          const subjCode = l.subjectCode || (normalizePsatSubj(l.area || l.subject)?.code) || "";
          const tagList = (Array.isArray(l.wrongTags) && l.wrongTags.length) ? l.wrongTags : (l.tag ? [l.tag] : []);
          return `
          <div class="study-pastdb-row is-done">
            <span class="badge badge-info study-q-code">${l.date}</span>
            <span class="badge badge-neutral">${subjCode ? `${subjCode} ${l.area}` : l.area}</span>
            <strong class="study-q-code">${l.score}점</strong>
            <span class="badge badge-warn">${tagList.length ? tagList.slice(0, 3).join("·") : "-"}</span>
            <div style="flex:1;min-width:0;font-size:13px;">${l.round || ""} (${l.minutes || 90}분)${l.memo ? ` · ${l.memo}` : ""}</div>
            <button type="button" class="btn btn-sm" data-del-psat="${l.id}">삭제</button>
          </div>
        `; }).join("") : `<div class="page-subtitle" style="text-align:center;padding:18px;">기록 없음</div>`}
      </div>
    `;

    const syncSaveBtnLabel = () => {
      const m = Math.max(1, Number($("psat-min-in")?.value) || 90);
      const u = Math.max(1, Math.round(m / 10));
      const sb = $("btn-psat-save");
      if (sb) sb.textContent = `기록 저장 (+${u}단위)`;
    };
    if ($("psat-min-in")) $("psat-min-in").addEventListener("input", syncSaveBtnLabel);

    const xlsxBtn = $("btn-psat-xlsx-import");
    const xlsxInput = $("psat-xlsx-file-in");
    if (xlsxBtn && xlsxInput) {
      xlsxBtn.addEventListener("click", () => {
        xlsxInput.value = "";
        xlsxInput.click();
      });
      xlsxInput.addEventListener("change", async () => {
        const file = xlsxInput.files && xlsxInput.files[0];
        if (!file) return;
        try {
          const { summaryRows, wrongRows } = await parsePsatWorkbookFile(file);
          const imported = extractPsatImportRecords(summaryRows, wrongRows, today);
          if (!imported.length) {
            notifyStudy("가져올 회차요약 행이 없습니다. (과목코드 5L/5D/5S와 원점수를 확인하세요)");
            return;
          }
          let added = 0;
          let updated = 0;
          let addedTodayMin = 0;
          imported.forEach((rec) => {
            const idx = st.psatLogs.findIndex((x) => x && (x.id === rec.id || (x.date === rec.date && x.area === rec.area && x.round === rec.round)));
            if (idx >= 0) {
              st.psatLogs[idx] = Object.assign({}, st.psatLogs[idx], rec, { id: st.psatLogs[idx].id });
              updated += 1;
            } else {
              st.psatLogs.push(rec);
              added += 1;
              if (rec.date === today) {
                addedTodayMin += rec.minutes;
                if (hooks && hooks.onLessonComplete) {
                  hooks.onLessonComplete({
                    unitId: rec.id,
                    sourceStudyKey: "offline:psat90",
                    title: `PSAT ${rec.subjectCode} ${rec.round} (${rec.score}점)`,
                    units: Math.max(1, Math.round(rec.minutes / 10)),
                    planMatchKeywords: ["PSAT", rec.area, rec.subjectCode, "기출"]
                  });
                }
              }
            }
          });
          if (addedTodayMin > 0 && state && state.activeDraft && state.activeDraft.actuals && state.activeDraft.actuals.rnd) {
            state.activeDraft.actuals.rnd.studyMinutes = Number(state.activeDraft.actuals.rnd.studyMinutes || 0) + addedTodayMin;
          }
          hooks.onMutate();
          render(state);
          notifyStudy(`PSAT 엑셀 반영 완료: 신규 ${added}건 · 갱신 ${updated}건`);
        } catch (err) {
          console.error("[Study PSAT Import]", err);
          notifyStudy(`엑셀 가져오기 실패: ${err && err.message ? err.message : "파일 형식을 확인하세요"}`);
        }
      });
    }

    grid.querySelectorAll("[data-offline-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.offlinePreset;
        const cfg = {
          psat90: { label: "PSAT 90분 실전", minutes: 90, units: 9, target: "psat", subject: ["언어논리", "자료해석", "상황판단"].includes($("psat-area-sel")?.value) ? $("psat-area-sel").value : "언어논리" },
          met120: { label: "2차 백지답안 120분", minutes: 120, units: 12, target: "mock", subject: "2차 백지" },
          synoptic5: { label: "Synoptic_5 일기도 작도", minutes: 60, units: 6, target: "mock", subject: "Synoptic_5" },
          const25: { label: "헌법 25분 실전", minutes: 25, units: 3, target: "mock", subject: "헌법" }
        }[preset];
        if (!cfg) return;
        activeOfflinePreset = Object.assign({ preset }, cfg);
        if ($("psat-area-sel")) $("psat-area-sel").value = cfg.subject;
        if ($("psat-round-in")) $("psat-round-in").value = `${today} ${cfg.label}`;
        if ($("psat-min-in")) $("psat-min-in").value = String(cfg.minutes);
        if ($("psat-score-in") && !$("psat-score-in").value) $("psat-score-in").value = "80";
        if ($("psat-tag-sel")) $("psat-tag-sel").style.display = preset === "psat90" ? "" : "none";
        syncSaveBtnLabel();
        if ($("psat-score-in")) $("psat-score-in").focus();
      });
    });

    const saveBtn = $("btn-psat-save");
    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const area = $("psat-area-sel")?.value || "언어논리";
        const round = ($("psat-round-in")?.value || "").trim() || `${today} 실전`;
        const score = Number($("psat-score-in")?.value);
        const minutes = Math.max(1, Number($("psat-min-in")?.value) || 90);
        const isMockArea = area === "2차 백지" || area === "Synoptic_5" || area === "헌법";
        const tag = !isMockArea ? ($("psat-tag-sel")?.value || "L1") : "";
        const memo = ($("psat-memo-in")?.value || "").trim();
        const selectedCardId = ($("psat-week-card-sel")?.value || "").trim();
        if (!Number.isFinite(score) || score < 0 || score > 100) {
          notifyStudy("0~100 사이의 점수를 입력하세요.");
          return;
        }
        const units = Math.max(1, Math.round(minutes / 10));
        const presetKey = activeOfflinePreset ? activeOfflinePreset.preset : (isMockArea ? area : "psat");
        let logId = "";
        if (isMockArea) {
          st.mockLogs = Array.isArray(st.mockLogs) ? st.mockLogs : [];
          logId = `mock-${Date.now()}`;
          st.mockLogs.push({ id: logId, date: today, type: area, label: round, score, minutes, rubricScore: area === "2차 백지" ? 3.2 : undefined, pass: score >= 60, safe: score >= 80, memo });
        } else {
          logId = `psat-${Date.now()}`;
          st.psatLogs.push({ id: logId, date: today, area, subject: area, round, score, minutes, tag, wrongTags: tag ? [tag] : [], memo });
        }
        if (state && state.activeDraft && state.activeDraft.actuals && state.activeDraft.actuals.rnd) {
          state.activeDraft.actuals.rnd.studyMinutes = Number(state.activeDraft.actuals.rnd.studyMinutes || 0) + minutes;
        }
        const selCardObj = selectedCardId ? curWeekCards.find((c) => c.id === selectedCardId) : null;
        if (hooks && hooks.onLessonComplete) {
          hooks.onLessonComplete({
            unitId: logId,
            sourceStudyKey: `offline:${presetKey}`,
            title: isMockArea ? round : `PSAT ${area} ${round} (${score}점)`,
            units,
            targetCardId: selectedCardId || undefined,
            planMatchKeywords: selCardObj
              ? [String(selCardObj.text || selCardObj.title || "")]
              : (isMockArea ? [area, area === "Synoptic_5" ? "일기도" : "기출"] : ["PSAT", area, "기출"])
          });
        }
        const totalMinNow = Number(state?.activeDraft?.actuals?.rnd?.studyMinutes || 0);
        if (totalMinNow >= 480) {
          notifyStudy(`${round} 저장 · 누적 ${Math.floor(totalMinNow / 60)}h ${totalMinNow % 60}m (8시간+ 보너스)`);
        } else {
          notifyStudy(`${round} 저장 (+${units}단위)`);
        }
        activeOfflinePreset = null;
        hooks.onMutate();
        render(state);
      });
    }
    grid.querySelectorAll("[data-psat-drill-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        startPsatWeaknessDrill(btn.dataset.psatDrillTag, hooks.getState());
      });
    });
    grid.querySelectorAll("[data-del-psat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        st.psatLogs = st.psatLogs.filter((x) => x.id !== btn.dataset.delPsat);
        hooks.onMutate();
        render(state);
      });
    });
  }

  function ensureConstTrapLoaded() {
    if (constTrapLoaded && constTrapCache.length > 0) return Promise.resolve(constTrapCache);
    if (constTrapPromise) return constTrapPromise;
    constTrapError = false;
    const urls = [1, 2, 3, 4, 5].map((n) => `./data/sn_c_trap_b${n}.json?v=10.2`);
    constTrapPromise = Promise.allSettled(urls.map((u) => fetchJsonWithTimeout(u, 8000)))
      .then((results) => {
        const seen = new Set();
        const merged = [];
        results.forEach((res) => {
          if (res.status !== "fulfilled") return;
          const val = res.value;
          const arr = Array.isArray(val) ? val : (val && Array.isArray(val.items) ? val.items : []);
          arr.forEach((it) => {
            if (!it || !it.id || seen.has(it.id)) return;
            seen.add(it.id);
            merged.push({
              id: it.id,
              isConstTrap: true,
              isConstDb: true,
              type: "ox",
              yr: "TRAP",
              displayCode: it.id,
              topic: it.topic || "헌법 함정 (Track A1)",
              q: it.question || it.q || "",
              answer: String(it.answer || "O").toUpperCase(),
              exp: it.explanation || it.exp || ""
            });
          });
        });
        if (merged.length > 0) {
          constTrapCache = merged;
          constTrapLoaded = true;
          constTrapError = false;
        } else {
          constTrapError = true;
          constTrapPromise = null;
        }
        return constTrapCache;
      })
      .catch(() => {
        constTrapError = true;
        constTrapPromise = null;
        return [];
      });
    return constTrapPromise;
  }

  function renderConstDbPanel(state, grid) {
    if (!constTrapLoaded && !constTrapError && !constTrapPromise) {
      ensureConstTrapLoaded().then((arr) => {
        if (arr && arr.length && showSubjectPastDb && activeTrack === "const_r1") {
          renderUnitGrid(hooks.getState());
        }
      });
    }
    const pastDb = window.HSPC.CONST_PAST_DB || [];
    const trapDb = constTrapCache || [];
    const st = ensureStudyState(state);
    const solvedSet = new Set(st.solvedConstIds || []);
    const years = ["2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"];
    const topics = ["헌법총론", "기본권 총론", "자유권", "청구권·평등권", "사회적 기본권", "국회", "대통령·행정부", "법원·헌재", "선거·정당·지자체"];
    const sourcePool = constFilterSource === "TRAP"
      ? trapDb
      : (constFilterSource === "ALL" ? [...pastDb, ...trapDb] : pastDb);

    const filtered = sourcePool.filter((item) => {
      if (!item) return false;
      if (constFilterSource === "PAST") {
        if (constFilterYr !== "ALL" && item.yr !== constFilterYr) return false;
        if (constFilterTopic !== "ALL" && item.topic !== constFilterTopic) return false;
      } else if (constFilterSource === "ALL" && !item.isConstTrap) {
        if (constFilterYr !== "ALL" && item.yr !== constFilterYr) return false;
        if (constFilterTopic !== "ALL" && item.topic !== constFilterTopic) return false;
      }
      if (constSearch) {
        const code = item.displayCode || formatConstCode(item);
        const hay = `${item.yr || ""} ${code} ${item.topic || ""} ${item.q || ""} ${(item.choices || []).join(" ")} ${item.exp || ""}`.toLowerCase();
        if (!hay.includes(constSearch.toLowerCase())) return false;
      }
      return true;
    });
    const unsolved = filtered.filter((it) => !solvedSet.has(it.id));
    const recentMocks = (st.mockLogs || []).slice(-3).reverse();
    const isTrapOnly = constFilterSource === "TRAP";

    grid.className = "study-pastdb-wrap";
    grid.innerHTML = `
      <div class="study-pastdb-bar">
        <select id="const-src-sel" style="width:auto;">
          <option value="PAST" ${constFilterSource === "PAST" ? "selected" : ""}>5급 기출 (${pastDb.length})</option>
          <option value="TRAP" ${constFilterSource === "TRAP" ? "selected" : ""}>헌법 함정 150 (Track A1) (${trapDb.length || 150})</option>
          <option value="ALL" ${constFilterSource === "ALL" ? "selected" : ""}>전체 통합 (${pastDb.length + trapDb.length})</option>
        </select>
        ${!isTrapOnly ? `
        <select id="const-yr-sel" style="width:auto;">
          <option value="ALL" ${constFilterYr === "ALL" ? "selected" : ""}>전체 연도 (${pastDb.length})</option>
          ${years.map((y) => `<option value="${y}" ${constFilterYr === y ? "selected" : ""}>${y}년 (25문항)</option>`).join("")}
        </select>
        <select id="const-topic-sel" style="width:auto;">
          <option value="ALL" ${constFilterTopic === "ALL" ? "selected" : ""}>전체 단원</option>
          ${topics.map((tp) => {
            const cnt = pastDb.filter((x) => x.topic === tp).length;
            return `<option value="${tp}" ${constFilterTopic === tp ? "selected" : ""}>${tp} (${cnt})</option>`;
          }).join("")}
        </select>` : ""}
        <input type="text" id="const-search-in" class="field-grow" value="${constSearch}" placeholder="${isTrapOnly ? "헌법 함정 검색 (예: 국회법, 가처분, 국적법)..." : "판례·조문·주제 검색 (예: 사면, 국무총리, 재판청구권)..."}" />
        <button class="btn btn-primary btn-sm" id="btn-const-mock-25" ${filtered.length ? "" : "disabled"}>25분 실전 모의 (25문항)</button>
        <button class="btn btn-sm" id="btn-const-start-25" ${filtered.length ? "" : "disabled"}>25문항 드릴</button>
        <button class="btn btn-sm" id="btn-const-start-10" ${filtered.length ? "" : "disabled"}>10문항 드릴</button>
      </div>
      ${recentMocks.length ? `
        <div class="page-subtitle tabular" style="margin-bottom:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <strong>최근 25분 모의:</strong>
          ${recentMocks.map((m) => `<span class="badge ${m.safe ? "badge-up" : m.pass ? "badge-info" : "badge-warn"}">${m.date.slice(5)} · ${m.score}점 (${m.safe ? "안전권" : m.pass ? "Pass" : "미달"})</span>`).join("")}
        </div>
      ` : ""}
      <div class="page-subtitle tabular" style="margin-bottom:10px;">
        검색 결과 <strong>${filtered.length}</strong>문항 (미풀이 <strong>${unsolved.length}</strong>문항 · 완료 <strong>${filtered.length - unsolved.length}</strong>문항)
        ${constFilterSource !== "PAST" && !constTrapLoaded && constTrapPromise ? ` · <span class="badge badge-neutral">DB 로딩 중</span>` : ""}
      </div>
      <div class="study-pastdb-list">
        ${filtered.slice(0, 25).map((it) => {
          const isDone = solvedSet.has(it.id);
          const code = it.displayCode || formatConstCode(it);
          return `
            <div class="study-pastdb-row ${isDone ? "is-done" : ""}">
              <span class="badge ${isDone ? "badge-up" : "badge-neutral"} study-q-code">${code}</span>
              <span class="badge ${it.isConstTrap ? "badge-warn" : "badge-info"}">${it.isConstTrap ? "A1 OX" : it.topic}</span>
              <div class="study-body-serif" style="flex:1;min-width:0;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${String(it.q || "").replace(/^\[[^\]]+\]\s*/, "")}</div>
              <button class="btn btn-sm" data-single-const="${it.id}">풀기</button>
            </div>`;
        }).join("")}
        ${filtered.length > 25 ? `<div class="page-subtitle" style="text-align:center;padding:8px;">외 ${filtered.length - 25}문항 — 상단 '25분 실전 모의' 또는 필터로 학습하세요.</div>` : ""}
      </div>
    `;

    $("const-src-sel").addEventListener("change", (e) => {
      constFilterSource = e.target.value;
      if (constFilterSource !== "PAST" && !constTrapLoaded) {
        ensureConstTrapLoaded().finally(() => renderUnitGrid(hooks.getState()));
      } else {
        renderUnitGrid(hooks.getState());
      }
    });
    if ($("const-yr-sel")) $("const-yr-sel").addEventListener("change", (e) => { constFilterYr = e.target.value; renderUnitGrid(hooks.getState()); });
    if ($("const-topic-sel")) $("const-topic-sel").addEventListener("change", (e) => { constFilterTopic = e.target.value; renderUnitGrid(hooks.getState()); });
    $("const-search-in").addEventListener("input", (e) => { constSearch = e.target.value; renderUnitGrid(hooks.getState()); });

    const launchConst = (count, isMock25 = false) => {
      const pool = (unsolved.length >= count ? unsolved : filtered).slice(0, count);
      if (!pool.length) return;
      const lbl = constFilterSource === "TRAP"
        ? "헌법 함정 150 (Track A1)"
        : (constFilterSource === "ALL"
          ? "헌법 기출·함정 통합"
          : (constFilterYr !== "ALL" ? `${constFilterYr}년 5급 헌법` : constFilterTopic !== "ALL" ? `헌법 [${constFilterTopic}]` : "5급 헌법 기출"));
      startConstDbSession(pool, `${lbl}${isMock25 ? " 25분 실전 모의" : ""} (${pool.length}문항)`, hooks.getState(), null, { isMock25 });
    };
    $("btn-const-mock-25").addEventListener("click", () => launchConst(25, true));
    $("btn-const-start-25").addEventListener("click", () => launchConst(25, false));
    $("btn-const-start-10").addEventListener("click", () => launchConst(10, false));
    grid.querySelectorAll("[data-single-const]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.singleConst;
        const it = pastDb.find((x) => x.id === id) || trapDb.find((x) => x.id === id);
        if (it) {
          const ttl = it.isConstTrap ? `${it.id} · 헌법 함정 (Track A1)` : `${formatConstCode(it)} · ${it.yr}년 5급 헌법 문${it.no}`;
          startConstDbSession([it], ttl, hooks.getState(), null);
        }
      });
    });
  }

  function startConstDbSession(items, title, state, linkedUnit, opts = {}) {
    const yrTokens = Array.from(new Set(items.map((it) => (it.yr && it.yr !== "TRAP" ? String(it.yr).slice(2) : "")).filter(Boolean)));
    stopMockTimer();
    const isMock25 = Boolean(opts && opts.isMock25);
    session = {
      phase: "quiz",
      unit: linkedUnit || null,
      clozeMode: false,
      unitId: linkedUnit ? linkedUnit.id : "__const_db__",
      title,
      isMock25,
      mockTotalSec: isMock25 ? 1500 : 0,
      mockRemainSec: isMock25 ? 1500 : 0,
      mockStartedAtMs: isMock25 ? Date.now() : 0,
      unitWeight: items.length >= 20 ? 3 : Math.max(1, Math.round((items.length / 25) * 3)),
      planMatchKeywords: linkedUnit ? (linkedUnit.planMatchKeywords || ["헌법"]) : [...yrTokens.map((y) => `${y} 헌법`), "헌법"],
      queue: items.map((it) => Object.assign({ isConstDb: true }, it, {
        displayCode: it.displayCode || formatConstCode(it),
        q: it.isConstTrap ? String(it.q || "") : String(it.q || "").replace(/^\[[^\]]+\]\s*/, "")
      })),
      idx: 0,
      wrongQueue: [],
      correctCnt: 0,
      totalFirstPass: items.length,
      combo: 0,
      answered: false,
      lastCorrect: false,
      revealRecall: false,
      essayDraft: "",
      showNoteRef: false,
      showNotesDrawer: false
    };
    if (isMock25) {
      mockTimerId = setInterval(() => {
        if (!session || !session.isMock25) { stopMockTimer(); return; }
        const elapsed = Math.floor((Date.now() - session.mockStartedAtMs) / 1000);
        session.mockRemainSec = Math.max(0, session.mockTotalSec - elapsed);
        const el = $("study-mock-clock");
        if (el) el.textContent = fmtMMSS(session.mockRemainSec);
        if (session.mockRemainSec <= 0) {
          stopMockTimer();
          session.idx = session.queue.length;
          session.wrongQueue = [];
          renderPlayer(hooks.getState());
        }
      }, 1000);
    }
    renderPlayer(state);
  }

  function normalizeStringArray(val) {
    if (Array.isArray(val)) return val.slice();
    if (typeof val === "string" && val.trim()) return [val.trim()];
    return [];
  }

  function mergePastDbEnrichment(teacherItems, rubricsMap, m2Map) {
    window.HSPC.METEOROLOGY_PAST_DB = Array.isArray(window.HSPC.METEOROLOGY_PAST_DB) ? window.HSPC.METEOROLOGY_PAST_DB : [];
    const db = window.HSPC.METEOROLOGY_PAST_DB;
    const byId = new Set(db.map((x) => x && x.id).filter(Boolean));
    if (Array.isArray(teacherItems)) {
      teacherItems.forEach((it) => {
        if (!it || !it.id || byId.has(it.id)) return;
        db.push(Object.assign({}, it));
        byId.add(it.id);
      });
    }
    if (rubricsMap && typeof rubricsMap === "object") {
      db.forEach((it) => {
        if (!it || !it.id) return;
        const rb = rubricsMap[it.id];
        if (!rb) return;
        if (Array.isArray(rb.rubric) && rb.rubric.length) it.rubric = rb.rubric.slice();
        if (rb.points !== undefined && rb.points !== null) it.points = rb.points;
        if (rb.priorityTier) it.priorityTier = rb.priorityTier;
        const kf = normalizeStringArray(rb.keyFormulas);
        if (kf.length) it.keyFormulas = kf;
        const dt = normalizeStringArray(rb.deductionTraps);
        if (dt.length) it.deductionTraps = dt;
        if (typeof rb.modelAnswerOutline === "string" && rb.modelAnswerOutline) it.modelAnswerOutline = rb.modelAnswerOutline;
        if (rb.unitId) it.unitId = rb.unitId;
      });
    }
    if (m2Map && typeof m2Map === "object") {
      db.forEach((it) => {
        if (!it || !it.id) return;
        const m2 = m2Map[it.id];
        if (!m2) return;
        it.isM2 = true;
        it.m2Tier = m2.priorityTier || "M2_UPGRADED";
        if (it.priorityTier !== "M1_TOP60") {
          it.priorityTier = m2.priorityTier || "M2_UPGRADED";
        }
        if (Array.isArray(m2.rubric) && m2.rubric.length) it.rubric = m2.rubric.slice();
        if (m2.points !== undefined && m2.points !== null) it.points = m2.points;
        const kf = normalizeStringArray(m2.keyFormulas);
        if (kf.length) it.keyFormulas = kf;
        const dt = normalizeStringArray(m2.deductionTraps);
        if (dt.length) it.deductionTraps = dt;
        if (typeof m2.modelAnswerOutline === "string" && m2.modelAnswerOutline) it.modelAnswerOutline = m2.modelAnswerOutline;
        if (m2.unitId) it.unitId = m2.unitId;
        if (typeof m2.examIntent === "string" && m2.examIntent) it.examIntent = m2.examIntent;
        const cc = normalizeStringArray(m2.causalChain);
        if (cc.length) it.causalChain = cc;
        const le = normalizeStringArray(m2.linkedExamIds);
        if (le.length) it.linkedExamIds = le;
        if (typeof m2.verifiedExamRef === "string" && m2.verifiedExamRef) it.verifiedExamRef = m2.verifiedExamRef;
      });
    }
    return db.length;
  }

  function ensureLevel5M2Loaded() {
    if (level5M2Loaded && level5M2Cache) return Promise.resolve(level5M2Cache);
    if (level5M2Promise) return level5M2Promise;
    level5M2Error = false;
    level5M2Promise = fetchJsonWithTimeout("./data/level5_M2_ALL165.json?v=10.2", 8000)
      .then((payload) => {
        if (payload && typeof payload === "object") {
          level5M2Cache = payload;
          level5M2Loaded = true;
          level5M2Error = false;
          mergePastDbEnrichment(null, null, payload);
          return level5M2Cache;
        }
        level5M2Error = true;
        level5M2Promise = null;
        return null;
      })
      .catch(() => {
        level5M2Error = true;
        level5M2Promise = null;
        return null;
      });
    return level5M2Promise;
  }

  function ensurePastDbEnriched() {
    if (pastDbEnriched) return Promise.resolve(true);
    if (pastDbEnrichPromise) return pastDbEnrichPromise;
    pastDbEnrichPromise = Promise.allSettled([
      fetchJsonWithTimeout("./data/rnd_bl02_teacher_exams.json?v=10.1", 8000),
      fetchJsonWithTimeout("./data/level5Rubrics.json?v=10.1", 8000),
      fetchJsonWithTimeout("./data/level5_M2_ALL165.json?v=10.2", 8000)
    ]).then(([tRes, lRes, m2Res]) => {
      const tVal = tRes.status === "fulfilled" ? tRes.value : null;
      const tItems = Array.isArray(tVal) ? tVal : (tVal && Array.isArray(tVal.items) ? tVal.items : null);
      const lMap = lRes.status === "fulfilled" && lRes.value && typeof lRes.value === "object" ? lRes.value : null;
      const m2Map = m2Res.status === "fulfilled" && m2Res.value && typeof m2Res.value === "object" ? m2Res.value : null;
      if (m2Map) {
        level5M2Cache = m2Map;
        level5M2Loaded = true;
        level5M2Error = false;
      } else {
        level5M2Error = true;
      }
      if (tItems || lMap || m2Map) {
        mergePastDbEnrichment(tItems, lMap, m2Map);
        pastDbEnriched = Boolean(tItems && lMap && m2Map);
        pastDbEnrichError = false;
      } else {
        pastDbEnrichError = true;
      }
      if (!pastDbEnriched) pastDbEnrichPromise = null;
      return pastDbEnriched;
    }).catch(() => {
      pastDbEnrichError = true;
      pastDbEnrichPromise = null;
      return false;
    });
    return pastDbEnrichPromise;
  }

  function matchesSubjectTrack(item, trackId) {
    if (!trackId || trackId === "const_r1") return true;
    const maj = String(item.major || "");
    const subj = String(item.subject || "");
    const isAllTrack = item.cat === "TA" || subj === "TA" || subj.includes("통합") || item.track === "all";
    if (trackId === "dyn") return (isAllTrack || item.cat === "5D" || item.cat === "7D" || item.cat === "TD" || (item.cat === "9D" && maj.startsWith("기상역학")));
    if (trackId === "fcst") return (isAllTrack || item.cat === "5W" || item.cat === "7W" || item.cat === "9W" || item.cat === "TW" || maj.startsWith("일기분석"));
    if (trackId === "phys") return (isAllTrack || item.cat === "5P" || item.cat === "7P" || item.cat === "TP" || maj.startsWith("물리기상학"));
    return true;
  }

  function renderPastDbPanel(state, grid, trackId) {
    if (!pastDbEnriched && !pastDbEnrichError && !pastDbEnrichPromise) {
      ensurePastDbEnriched().then((ok) => {
        if (ok && showSubjectPastDb && activeTrack !== "const_r1" && activeTrack !== "psat") {
          renderUnitGrid(hooks.getState());
        }
      });
    }
    const db = (window.HSPC.METEOROLOGY_PAST_DB || []).filter((x) => x && x.cat !== "5C");
    const st = ensureStudyState(state);
    const solvedSet = new Set(st.solvedPastIds || []);
    const CAT_LABELS = {
      ALL: `과목 전체`,
      "9D": "9급 기상역학", "9W": "9급 일기분석",
      "7D": "7급 기상역학", "7P": "7급 물리기상학", "7W": "7급 일기분석",
      "5D": "5급 기상역학", "5P": "5급 물리기상학", "5W": "5급 일기분석",
      "TD": "임용 기상역학", "TW": "임용 일기분석", "TP": "임용 물리기상학", "TA": "임용 대기과학 통합"
    };

    const filtered = db.filter((item) => {
      if (pastFilterCat === "ALL") {
        if (!matchesSubjectTrack(item, trackId)) return false;
      } else if (item.cat !== pastFilterCat) {
        return false;
      }
      if (pastFilterDiff !== "ALL" && item.diff !== pastFilterDiff) return false;
      if (pastFilterM1 && item.priorityTier !== "M1_TOP60") return false;
      if (pastFilterM2 && !item.isM2) return false;
      if (pastSearch) {
        const hay = `${item.id} ${item.topic} ${item.major} ${item.mid} ${item.kw}`.toLowerCase();
        if (!hay.includes(pastSearch.toLowerCase())) return false;
      }
      return true;
    });
    const unsolved = filtered.filter((it) => !solvedSet.has(it.id));

    grid.className = "study-pastdb-wrap";
    grid.innerHTML = `
      <div class="study-pastdb-bar">
        <select id="past-cat-sel" style="width:auto;">
          ${Object.entries(CAT_LABELS).map(([k, lbl]) => {
            const cnt = k === "ALL" ? db.length : db.filter((x) => x.cat === k).length;
            return `<option value="${k}" ${pastFilterCat === k ? "selected" : ""}>${k === "ALL" ? lbl : `${lbl} (${cnt})`}</option>`;
          }).join("")}
        </select>
        <select id="past-diff-sel" style="width:auto;">
          <option value="ALL" ${pastFilterDiff === "ALL" ? "selected" : ""}>난이도 전체</option>
          <option value="하" ${pastFilterDiff === "하" ? "selected" : ""}>난이도 하</option>
          <option value="중" ${pastFilterDiff === "중" ? "selected" : ""}>난이도 중</option>
          <option value="상" ${pastFilterDiff === "상" ? "selected" : ""}>난이도 상</option>
        </select>
        <button type="button" class="btn btn-sm study-m1-btn ${pastFilterM1 ? "is-active btn-primary" : ""}" id="btn-past-m1-toggle">M1 60</button>
        <button type="button" class="btn btn-sm study-m1-btn ${pastFilterM2 ? "is-active btn-primary" : ""}" id="btn-past-m2-toggle">5급 2차 M2 165</button>
        <input type="text" id="past-search-in" class="field-grow" value="${pastSearch}" placeholder="주제·단원 검색 (예: 로스비, 준지균, 레이더, 장마)..." />
        <button class="btn btn-primary btn-sm" id="btn-past-start-10" ${filtered.length ? "" : "disabled"}>10문항 서술 드릴 →</button>
        <button class="btn btn-sm" id="btn-past-start-20" ${filtered.length ? "" : "disabled"}>20문항 드릴</button>
      </div>
      <div class="page-subtitle tabular" style="margin-bottom:10px;">
        검색 결과 <strong>${filtered.length}</strong>문항 (미풀이 <strong>${unsolved.length}</strong>문항 · 완료 <strong>${filtered.length - unsolved.length}</strong>문항)
        ${!pastDbEnriched && pastDbEnrichPromise ? ` · <span class="badge badge-neutral">DB 로딩 중</span>` : ""}
      </div>
      <div class="study-pastdb-list">
        ${filtered.slice(0, 24).map((it) => {
          const isDone = solvedSet.has(it.id);
          const isM1 = it.priorityTier === "M1_TOP60";
          const m2Html = it.isM2 ? `<span class="badge badge-info">M2</span>` : "";
          const ptsHtml = it.points ? `<span class="badge badge-neutral tabular">${it.points}점</span>` : "";
          const m1Html = isM1 ? `<span class="badge badge-warn">M1</span>` : "";
          return `
            <div class="study-pastdb-row ${isDone ? "is-done" : ""}">
              <span class="badge ${isDone ? "badge-up" : "badge-neutral"} study-q-code">${it.id}</span>
              ${m1Html}
              ${m2Html}
              ${ptsHtml}
              <span class="badge badge-info">${it.diff || "-"}</span>
              <div style="flex:1;min-width:0;">
                <div style="font-weight:700;font-size:13.5px;">${it.topic}</div>
                <div style="font-size:11.5px;color:var(--text-muted);">${it.mid || it.major}</div>
              </div>
              <button class="btn btn-sm" data-single-past="${it.id}">학습</button>
            </div>`;
        }).join("")}
        ${filtered.length > 24 ? `<div class="page-subtitle" style="text-align:center;padding:8px;">외 ${filtered.length - 24}문항 — 상단 '10문항/20문항 서술 드릴'로 학습하세요.</div>` : ""}
      </div>
    `;

    $("past-cat-sel").addEventListener("change", (e) => { pastFilterCat = e.target.value; renderUnitGrid(hooks.getState()); });
    $("past-diff-sel").addEventListener("change", (e) => { pastFilterDiff = e.target.value; renderUnitGrid(hooks.getState()); });
    if ($("btn-past-m1-toggle")) {
      $("btn-past-m1-toggle").addEventListener("click", () => {
        pastFilterM1 = !pastFilterM1;
        renderUnitGrid(hooks.getState());
      });
    }
    if ($("btn-past-m2-toggle")) {
      $("btn-past-m2-toggle").addEventListener("click", () => {
        pastFilterM2 = !pastFilterM2;
        if (pastFilterM2 && !level5M2Loaded) {
          ensureLevel5M2Loaded().finally(() => renderUnitGrid(hooks.getState()));
        } else {
          renderUnitGrid(hooks.getState());
        }
      });
    }
    $("past-search-in").addEventListener("input", (e) => { pastSearch = e.target.value; renderUnitGrid(hooks.getState()); });

    const launchPast = (count) => {
      const pool = (unsolved.length >= count ? unsolved : filtered).slice(0, count);
      if (!pool.length) return;
      ensurePastDbEnriched().finally(() => {
        startPastDbSession(pool, `${CAT_LABELS[pastFilterCat] || "기상학 기출"} ${pool.length}문항`, hooks.getState(), null);
      });
    };
    $("btn-past-start-10").addEventListener("click", () => launchPast(10));
    $("btn-past-start-20").addEventListener("click", () => launchPast(20));
    grid.querySelectorAll("[data-single-past]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ensurePastDbEnriched().finally(() => {
          const refreshedDb = window.HSPC.METEOROLOGY_PAST_DB || [];
          const it = refreshedDb.find((x) => x.id === btn.dataset.singlePast);
          if (it) startPastDbSession([it], `[${it.id}] 기출 집중 학습`, hooks.getState(), null);
        });
      });
    });
  }

  function buildPastDbQuestions(items) {
    const defaultRubric = [
      "출제 주제의 핵심 정의 및 지배 방정식/관계식을 정확히 떠올렸는가?",
      "핵심 키워드와 물리적 인과관계를 논리적으로 전개했는가?",
      "관련 변수의 정의·단위·부호 조건을 빠짐없이 확인했는가?",
      "비교 개념 또는 적용 한계점까지 답안에 포함했는가?"
    ];
    return (Array.isArray(items) ? items : []).map((it) => ({
      id: it.id,
      isPastDb: true,
      type: "essay",
      q: `[${it.id} · ${it.mid || it.major}] (${it.type || "기출"} / 난이도 ${it.diff || "-"}${it.points ? ` / ${it.points}점` : ""})\n\n주제: ${it.topic}\n\n핵심 수식·물리적 메커니즘·답안 전개 골자를 아래 에디터에 직접 작성해 보세요.`,
      answer: (it.kw || "핵심 개념 정리").replace(/\(키워드\)\s*/g, "• "),
      exp: `출제 단원: ${it.major} > ${it.mid}`,
      rubric: Array.isArray(it.rubric) && it.rubric.length ? it.rubric : defaultRubric,
      keyFormulas: Array.isArray(it.keyFormulas) ? it.keyFormulas : [],
      deductionTraps: Array.isArray(it.deductionTraps) ? it.deductionTraps : [],
      modelAnswerOutline: it.modelAnswerOutline || "",
      examIntent: it.examIntent || "",
      causalChain: Array.isArray(it.causalChain) ? it.causalChain : [],
      verifiedExamRef: it.verifiedExamRef || "",
      isM2: Boolean(it.isM2),
      points: it.points || null,
      priorityTier: it.priorityTier || ""
    }));
  }

  function startPastDbSession(items, title, state, linkedUnit) {
    const qs = buildPastDbQuestions(items);
    session = {
      phase: "quiz",
      unit: linkedUnit || null,
      clozeMode: false,
      unitId: linkedUnit ? linkedUnit.id : "__past_db__",
      title,
      unitWeight: Math.max(2, Math.round(items.length * 0.5)),
      planMatchKeywords: linkedUnit ? (linkedUnit.planMatchKeywords || ["기출"]) : ["기출", "역학", "물리", "일기"],
      queue: qs,
      idx: 0,
      wrongQueue: [],
      correctCnt: 0,
      totalFirstPass: qs.length,
      combo: 0,
      answered: false,
      lastCorrect: false,
      revealRecall: false,
      essayDraft: "",
      showNoteRef: false,
      showNotesDrawer: false
    };
    renderPlayer(state);
  }

  function startVerifiedDynExamSession(items, title, state, linkedUnit) {
    if (!Array.isArray(items) || !items.length) {
      alert("해당 조건에 일치하는 검수 기출 문항이 없습니다.");
      return;
    }
    const qs = items.map((it) => {
      const gradeTag = `[${it.grade || "기출"}${it.year ? ` ${it.year}` : ""}]`;
      const srcLine = it.sourceRef ? `\n(출처: ${it.sourceRef})` : "";
      if (it.type === "mcq" || it.type === "ox") {
        return {
          id: it.id,
          isPastDb: true,
          type: it.type,
          noteRef: it.noteRef || "",
          q: `${gradeTag} ${it.q}${srcLine}`,
          choices: it.choices || [],
          answer: it.answer,
          exp: it.exp || ""
        };
      }
      return {
        id: it.id,
        isPastDb: true,
        type: "essay",
        noteRef: it.noteRef || "",
        q: `${gradeTag} ${it.q}${srcLine}`,
        answer: it.answer || "",
        exp: it.exp || "",
        rubric: it.rubric || [
          "출제 주제의 핵심 지배 방정식 및 가정을 정확히 명시했는가?",
          "핵심 수식 유도 과정을 중간 생략 없이 전개했는가?",
          "물리적 메커니즘과 변수·부호·단위의 의미를 명확히 서술했는가?",
          "종관·수치모델 적용 사례 또는 이론적 한계점까지 포함했는가?"
        ]
      };
    });
    session = {
      phase: "quiz",
      unit: linkedUnit || null,
      clozeMode: false,
      unitId: linkedUnit ? linkedUnit.id : "__dyn_verified__",
      title,
      unitWeight: Math.max(2, Math.round(items.length * 1.2)),
      planMatchKeywords: linkedUnit ? (linkedUnit.planMatchKeywords || ["기상역학"]) : ["기상역학", "기출"],
      queue: qs,
      idx: 0,
      wrongQueue: [],
      inWrongPass: false,
      correctCnt: 0,
      totalFirstPass: qs.length,
      combo: 0,
      answered: false,
      lastCorrect: false,
      revealRecall: false,
      essayDraft: "",
      showNoteRef: false,
      showNotesDrawer: false,
      diagnostics: {
        missedDetails: [],
        rubricScores: [],
        essayReviews: []
      }
    };
    renderPlayer(state);
  }

  function renderUnitGrid(state) {
    const grid = $("study-unit-grid");
    if (!grid) return;
    const st = ensureStudyState(state);
    const today = window.HSPC.getTodayLocalStr();

    const wrongBtn = $("btn-study-wrong-review");
    if (wrongBtn) {
      const wCnt = (st.wrongBank || []).length;
      wrongBtn.textContent = wCnt > 0 ? `오답 집중 복습 (${wCnt})` : "오답 없음";
      wrongBtn.disabled = wCnt === 0;
    }

    if (activeTrack === "psat") {
      renderPsatPanel(state, grid);
      return;
    }
    if (showSubjectPastDb) {
      if (activeTrack === "const_r1") { renderConstDbPanel(state, grid); return; }
      renderPastDbPanel(state, grid, activeTrack);
      return;
    }

    grid.className = "study-unit-grid";
    const allTrackUnits = (window.HSPC.STUDY_UNITS || []).filter((u) => u.track === activeTrack);
    const units = (activeTrack === "dyn" && dynChapterFilter !== "ALL")
      ? allTrackUnits.filter((u) => String(u.chapterNo || "") === dynChapterFilter)
      : (activeTrack === "fcst" && fcstChapterFilter !== "ALL")
        ? allTrackUnits.filter((u) => String(u.chapterNo || "") === fcstChapterFilter)
        : (activeTrack === "phys" && physChapterFilter !== "ALL")
          ? allTrackUnits.filter((u) => String(u.chapterNo || "") === physChapterFilter)
          : allTrackUnits;
    const trackInfo = (window.HSPC.STUDY_TRACKS || []).find((t) => t.id === activeTrack) || { color: "#2563eb" };
    const Remedial = window.HSPC.StudyRemedial;

    const cardsHtml = [];
    // Batch 4 Track 3-1 & 3-2: 「오늘의 3분 오답·최신판례 10문항」 + 2차 루브릭 <3.0 재도전 큐 + M2 165 지연 로더
    const isMetTrack = activeTrack === "dyn" || activeTrack === "fcst" || activeTrack === "phys";
    if (isMetTrack && !pastDbEnriched && !pastDbEnrichError && !pastDbEnrichPromise) {
      ensurePastDbEnriched().then((ok) => {
        if ((ok || level5M2Loaded) && (activeTrack === "dyn" || activeTrack === "fcst" || activeTrack === "phys") && !showSubjectPastDb) {
          renderUnitGrid(hooks.getState());
        }
      });
    }
    const lowRubricItems = isMetTrack
      ? getLowRubricEssayItems(state, activeTrack)
      : [];
    const trackM2Items = isMetTrack
      ? (window.HSPC.METEOROLOGY_PAST_DB || []).filter((x) => x && x.isM2 && matchesSubjectTrack(x, activeTrack))
      : [];
    const wrongCntNow = (st.wrongBank || []).length;
    cardsHtml.push(`
      <div class="study-quick10-bar" id="study-quick10-bar">
        <div class="const-latest-meta">
          <strong>3분 오답·최신판례 10문항</strong>
          <span class="badge badge-neutral tabular">오답 ${Math.min(6, wrongCntNow)} + 판례 ${Math.max(4, 10 - Math.min(6, wrongCntNow))}</span>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${isMetTrack ? `<button type="button" class="btn btn-sm" id="btn-study-m2-drill" style="height:36px;">5급 2차 M2 165${trackM2Items.length ? ` (${trackM2Items.length})` : ""}</button>` : ""}
          ${isMetTrack ? `<button type="button" class="btn btn-sm ${lowRubricItems.length ? "btn-energy" : ""}" id="btn-study-rubric-retry" style="height:36px;" ${lowRubricItems.length ? "" : "disabled"}>루브릭 &lt;3.0 재도전 (${lowRubricItems.length})</button>` : ""}
          <button type="button" class="btn btn-primary btn-sm" id="btn-study-quick10" style="height:36px;">바로 시작 →</button>
        </div>
      </div>
    `);
    // v10.1.2: 헌법 2026 최신판례(sn-c-latest) 지연 JSON 로더 + 바로가기 배너
    if (activeTrack === "const_r1") {
      if (!constLatestLoaded && !constLatestPromise) {
        ensureConstLatestLoaded().then((changed) => {
          if ((changed || constLatestSource === "json") && activeTrack === "const_r1" && !showSubjectPastDb) {
            renderUnitGrid(hooks.getState());
          }
        });
      }
      if (!constTrapLoaded && !constTrapError && !constTrapPromise) {
        ensureConstTrapLoaded().then((arr) => {
          if (arr && arr.length && activeTrack === "const_r1" && !showSubjectPastDb) {
            renderUnitGrid(hooks.getState());
          }
        });
      }
      const latestUnit = allTrackUnits.find((u) => u && u.id === "sn-c-latest");
      if (latestUnit) {
        const lCases = latestUnit.topics?.[0]?.items?.[0]?.cases?.length || 0;
        const lQs = getUnitQuestions(latestUnit, state).length;
        cardsHtml.push(`
          <div class="const-latest-bar" id="const-latest-banner">
            <div class="const-latest-meta">
              <strong>4.1 2026 최신판례</strong>
              <span class="badge badge-neutral tabular">판례 ${lCases}선 · ${lQs}문항</span>
              <span class="badge ${constLatestSource === "json" ? "badge-up" : "badge-info"}">${constLatestSource === "json" ? "JSON" : "기본"}</span>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="btn-study-const-latest" style="height:36px;">최신판례 바로 학습 →</button>
          </div>
        `);
      }
      const trapTotal = constTrapCache.length || 150;
      const solvedConstSet = new Set(st.solvedConstIds || []);
      const trapSolved = constTrapCache.filter((x) => solvedConstSet.has(x.id)).length;
      cardsHtml.push(`
        <div class="const-latest-bar" id="const-trap-banner">
          <div class="const-latest-meta">
            <strong>헌법 함정 150 (Track A1)</strong>
            <span class="badge badge-neutral tabular">${trapSolved}/${trapTotal}문항</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-sm" id="btn-study-const-trap-open" style="height:36px;">목록</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-study-const-trap-10" style="height:36px;">10문항 드릴 →</button>
          </div>
        </div>
      `);
    }
    // v9.8: 적응형 D-Day 역산 SRS 우선 복습 큐 배너
    const dueUnits = allTrackUnits.filter((u) => {
      const rec = st.completedUnits[u.id];
      return rec && rec.nextReviewDate && rec.nextReviewDate <= today;
    }).sort((a, b) => String(st.completedUnits[a.id]?.nextReviewDate || "").localeCompare(String(st.completedUnits[b.id]?.nextReviewDate || "")));
    const ddayRemain = daysUntil(EXAM_DDAY[activeTrack] || EXAM_DDAY.dyn, today);
    if (dueUnits.length > 0) {
      cardsHtml.push(`
        <div class="study-srs-banner" style="grid-column:1 / -1;">
          <div class="study-srs-meta">
            <strong>오늘의 SRS 우선 복습 대기: ${dueUnits.length}단원 (${activeTrack === "const_r1" ? "1차" : "2차"} D-${Math.max(0, ddayRemain)} 적응형 주기)</strong>
            <span>최우선 단원: ${dueUnits[0].title}</span>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-study-srs-start" style="height:36px;">오늘의 SRS 우선 복습 시작 →</button>
        </div>
      `);
    }
    if (activeTrack === "dyn" && allTrackUnits.length > 4) {
      const chDefs = [
        { key: "ALL", label: `전체 (${allTrackUnits.length})` },
        { key: "1", label: `1장 지배방정식 (${allTrackUnits.filter((u) => String(u.chapterNo) === "1").length})` },
        { key: "2", label: `2장 소용돌이도 (${allTrackUnits.filter((u) => String(u.chapterNo) === "2").length})` },
        { key: "3", label: `3장 파동·불안정 (${allTrackUnits.filter((u) => String(u.chapterNo) === "3").length})` },
        { key: "4", label: `4장 준지균·중규모 (${allTrackUnits.filter((u) => String(u.chapterNo) === "4").length})` },
        { key: "5", label: `5장 경계층·대순환 (${allTrackUnits.filter((u) => String(u.chapterNo) === "5").length})` }
      ];
      cardsHtml.push(`
        <div class="study-chapter-bar">
          ${chDefs.map((c) => `<button type="button" class="study-chapter-btn ${dynChapterFilter === c.key ? "active" : ""}" data-dyn-ch="${c.key}">${c.label}</button>`).join("")}
        </div>
      `);
    }
    if (activeTrack === "fcst" && allTrackUnits.length > 4) {
      const chDefs = [
        { key: "ALL", label: `전체 (${allTrackUnits.length})` },
        { key: "1", label: `1장 관측·일기도 (${allTrackUnits.filter((u) => String(u.chapterNo) === "1").length})` },
        { key: "2", label: `2장 수치예보 (${allTrackUnits.filter((u) => String(u.chapterNo) === "2").length})` },
        { key: "3", label: `3장 종관기상 (${allTrackUnits.filter((u) => String(u.chapterNo) === "3").length})` },
        { key: "4", label: `4장 중규모·태풍 (${allTrackUnits.filter((u) => String(u.chapterNo) === "4").length})` },
        { key: "5", label: `5장 악기상·예보 (${allTrackUnits.filter((u) => String(u.chapterNo) === "5").length})` }
      ];
      cardsHtml.push(`
        <div class="study-chapter-bar">
          ${chDefs.map((c) => `<button type="button" class="study-chapter-btn ${fcstChapterFilter === c.key ? "active" : ""}" data-fcst-ch="${c.key}">${c.label}</button>`).join("")}
        </div>
      `);
    }
    if (activeTrack === "phys" && allTrackUnits.length > 4) {
      const chDefs = [
        { key: "ALL", label: `전체 (${allTrackUnits.length})` },
        { key: "1", label: `1장 열역학·단열선도 (${allTrackUnits.filter((u) => String(u.chapterNo) === "1").length})` },
        { key: "2", label: `2장 구름·강수·악기상 (${allTrackUnits.filter((u) => String(u.chapterNo) === "2").length})` },
        { key: "3", label: `3장 레이더·복사·위성 (${allTrackUnits.filter((u) => String(u.chapterNo) === "3").length})` },
        { key: "4", label: `4장 환경·경계층·광학·기후 (${allTrackUnits.filter((u) => String(u.chapterNo) === "4").length})` }
      ];
      cardsHtml.push(`
        <div class="study-chapter-bar">
          ${chDefs.map((c) => `<button type="button" class="study-chapter-btn ${physChapterFilter === c.key ? "active" : ""}" data-phys-ch="${c.key}">${c.label}</button>`).join("")}
        </div>
      `);
    }
    units.forEach((u, idx) => {
      const qs = getUnitQuestions(u, state);
      const linked = getLinkedPastItems(u);
      const rec = st.completedUnits[u.id] || {};
      const best = rec.bestAcc || 0;
      const rounds = rec.rounds || (rec.attempts ? 1 : 0);
      const isDue = !!(rec.nextReviewDate && rec.nextReviewDate <= today);
      const isOrbitLocked = Boolean(rec.orbitLocked);
      const isPriority = Boolean(st.priorityReviewUnits && st.priorityReviewUnits[u.id]);
      const legacySubs = st.legacyCompletedSubSteps && Array.isArray(st.legacyCompletedSubSteps[u.id])
        ? st.legacyCompletedSubSteps[u.id]
        : [];
      const legacyTotal = Array.isArray(u.legacyUnitIds) ? u.legacyUnitIds.length : 0;
      const legacyBadge = legacySubs.length > 0
        ? `<span class="badge badge-info">${legacySubs.map((x) => x.label || x.legacyId).join(", ")} 완료됨 (${legacySubs.length}/${legacyTotal || legacySubs.length} 소주제)</span>`
        : "";
      const pastCntText = linked.items.length ? `기출 ${linked.items.length}문항` : `확인 ${qs.length}문항`;

      cardsHtml.push(`
        <div class="study-unit-card ${rounds > 0 ? "is-mastered" : ""}" style="border-top:3px solid var(--accent, #8C0027);">
          <div class="study-unit-top">
            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
              <span class="badge ${rounds > 0 ? "badge-up" : "badge-neutral"}">STEP ${idx + 1}</span>
              ${rounds > 0 ? `<span class="badge badge-up">${rounds}회독</span>` : ""}
              ${legacyBadge}
              ${isOrbitLocked ? `<span class="badge badge-good">궤도 안착</span>` : ""}
              ${isPriority ? `<span class="badge badge-weekly">2회독 집중</span>` : ""}
              ${isDue ? `<span class="badge badge-warn">SRS 복습</span>` : ""}
            </div>
            <span class="tabular" style="font-size:12px;color:var(--text-muted);">${pastCntText} · +${u.unitWeight}단위</span>
          </div>
          <h3 class="study-unit-title" style="margin-bottom:10px;" title="${String(u.title || "").replace(/"/g, "&quot;")}">${u.title}</h3>
          <div class="pt-kpi-row tabular" style="margin-bottom:4px;">
            <span>${rec.nextReviewDate ? `다음 복습 ${rec.nextReviewDate.slice(5)}` : "미학습"}</span>
            <strong>최고 ${best}%</strong>
          </div>
          <div class="pt-kpi-bar" style="margin-bottom:12px;"><div class="pt-kpi-fill" style="width:${best}%;background:${rounds > 0 ? "#10b981" : "var(--accent, #8C0027)"};"></div></div>
          <button class="btn btn-primary btn-sm" style="width:100%;" data-start-unit="${u.id}">학습</button>
        </div>`);

      // 이 단원에 생성된 AI/오프라인 보강 Step 카드(최대 2개)를 바로 옆에 표시
      const rems = Remedial ? Remedial.getRemedialStepsForRoot(st, u.id) : [];
      rems.forEach((rem) => {
        const rRec = st.completedUnits[rem.id] || {};
        const rDone = (rRec.rounds || rRec.attempts || 0) > 0;
        const rBest = rRec.bestAcc || 0;
        cardsHtml.push(`
          <div class="study-unit-card study-remedial-card ${rDone ? "is-mastered" : ""}">
            <div class="study-unit-top">
              <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                <span class="badge badge-weekly">STEP ${idx + 1}-R${rem.remedialRound}/2</span>
                ${rDone ? `<span class="badge badge-good">보강 완료</span>` : `<span class="badge badge-monthly">보강 필요</span>`}
              </div>
              <span class="tabular" style="font-size:12px;color:var(--text-muted);">${(rem.questions || []).length}문항 · +${rem.unitWeight}단위</span>
            </div>
            <h3 class="study-unit-title" style="margin-bottom:10px;">${rem.title}</h3>
            <div class="pt-kpi-row tabular" style="margin-bottom:4px;">
              <span>보강 라운드 ${rem.remedialRound}/${Remedial.MAX_REMEDIAL_PER_UNIT}</span>
              <strong>최고 ${rBest}%</strong>
            </div>
            <div class="pt-kpi-bar" style="margin-bottom:12px;"><div class="pt-kpi-fill" style="width:${rBest}%;background:#f59e0b;"></div></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button class="btn btn-energy btn-sm" style="flex:1;" data-start-unit="${rem.id}">학습</button>
              <button class="btn btn-sm" data-del-remedial="${rem.id}" title="보강 Step 삭제">삭제</button>
            </div>
          </div>`);
      });
    });

    grid.innerHTML = cardsHtml.join("");

    if ($("btn-study-quick10")) {
      $("btn-study-quick10").addEventListener("click", async () => {
        const list50 = await ensureSnCLatest50Loaded();
        const queue = buildThreeMinQuickQueue(hooks.getState(), list50);
        if (!queue.length) return alert("출제할 문항이 없습니다.");
        startQuickQueueSession(queue, "3분 오답·최신판례 10문항", hooks.getState());
      });
    }
    if ($("btn-study-rubric-retry")) {
      $("btn-study-rubric-retry").addEventListener("click", () => {
        const retryQs = getLowRubricEssayItems(hooks.getState(), activeTrack);
        if (!retryQs.length) return alert("루브릭 3.0 미만 재도전 대기 문항이 없습니다.");
        startQuickQueueSession(retryQs, "2차 루브릭 <3.0 백지 재도전", hooks.getState());
      });
    }
    if ($("btn-study-m2-drill")) {
      $("btn-study-m2-drill").addEventListener("click", async () => {
        await ensurePastDbEnriched();
        const curSt = ensureStudyState(hooks.getState());
        const solvedSet = new Set(curSt.solvedPastIds || []);
        const poolAll = (window.HSPC.METEOROLOGY_PAST_DB || []).filter((x) => x && x.isM2 && matchesSubjectTrack(x, activeTrack));
        if (!poolAll.length) return alert("불러온 5급 2차 M2 문항이 없습니다.");
        const unsolved = poolAll.filter((x) => !solvedSet.has(x.id));
        const pick = (unsolved.length ? unsolved : poolAll).slice(0, 10);
        startPastDbSession(pick, `5급 2차 M2 165 드릴 (${pick.length}문항)`, hooks.getState(), null);
      });
    }
    if ($("btn-study-const-latest")) {
      $("btn-study-const-latest").addEventListener("click", () => {
        startUnitSession("sn-c-latest", hooks.getState(), "study");
      });
    }
    if ($("btn-study-const-trap-open")) {
      $("btn-study-const-trap-open").addEventListener("click", () => {
        constFilterSource = "TRAP";
        showSubjectPastDb = true;
        render(hooks.getState());
      });
    }
    if ($("btn-study-const-trap-10")) {
      $("btn-study-const-trap-10").addEventListener("click", async () => {
        const list = await ensureConstTrapLoaded();
        if (!list.length) return alert("헌법 함정 문항을 불러오지 못했습니다.");
        const curSt = ensureStudyState(hooks.getState());
        const solvedSet = new Set(curSt.solvedConstIds || []);
        const unsolved = list.filter((x) => !solvedSet.has(x.id));
        const pick = (unsolved.length ? unsolved : list).slice(0, 10);
        startConstDbSession(pick, `헌법 함정 150 (Track A1) ${pick.length}문항`, hooks.getState(), null);
      });
    }
    if ($("btn-study-srs-start") && dueUnits.length > 0) {
      $("btn-study-srs-start").addEventListener("click", () => {
        startUnitSession(dueUnits[0].id, hooks.getState(), "study");
      });
    }
    grid.querySelectorAll("[data-dyn-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        dynChapterFilter = btn.dataset.dynCh;
        renderUnitGrid(hooks.getState());
      });
    });
    grid.querySelectorAll("[data-fcst-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        fcstChapterFilter = btn.dataset.fcstCh;
        renderUnitGrid(hooks.getState());
      });
    });
    grid.querySelectorAll("[data-phys-ch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        physChapterFilter = btn.dataset.physCh;
        renderUnitGrid(hooks.getState());
      });
    });

    grid.querySelectorAll("[data-start-unit]").forEach((btn) => {
      btn.addEventListener("click", () => startUnitSession(btn.dataset.startUnit, hooks.getState(), "study"));
    });
    grid.querySelectorAll("[data-del-remedial]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm("이 보강 Step을 삭제할까요?")) return;
        const s = hooks.getState();
        const curSt = ensureStudyState(s);
        curSt.remedialSteps = curSt.remedialSteps.filter((r) => r.id !== btn.dataset.delRemedial);
        hooks.onMutate();
        render(s);
      });
    });
  }

  function findAnyUnit(unitId, state) {
    const base = (window.HSPC.STUDY_UNITS || []).find((u) => u.id === unitId);
    if (base) return base;
    const st = ensureStudyState(state);
    return (st.remedialSteps || []).find((r) => r.id === unitId) || null;
  }

  function startUnitSession(unitId, state, startPhase = "study") {
    const unit = findAnyUnit(unitId, state);
    if (!unit) return;
    const qs = getUnitQuestions(unit, state);
    if (!qs.length) return alert("학습할 문항이 없습니다.");
    session = {
      phase: (unit.topics && unit.topics.length && startPhase === "study") ? "study" : "quiz",
      unit,
      clozeMode: false,
      unitId: unit.id,
      title: unit.title,
      unitWeight: unit.unitWeight || 3,
      planMatchKeywords: unit.planMatchKeywords || [unit.title],
      queue: qs.map((q) => Object.assign({}, q)),
      idx: 0,
      wrongQueue: [],
      inWrongPass: false,
      correctCnt: 0,
      totalFirstPass: qs.length,
      combo: 0,
      answered: false,
      lastCorrect: false,
      revealRecall: false,
      essayDraft: "",
      showNoteRef: false,
      showNotesDrawer: false,
      diagnostics: {
        missedDetails: [],
        rubricScores: [],
        essayReviews: []
      }
    };
    renderPlayer(state);
  }

  function startWrongReviewSession(state) {
    const st = ensureStudyState(state);
    const ids = new Set(st.wrongBank || []);
    const allQs = [];
    (window.HSPC.STUDY_UNITS || []).forEach((u) => {
      getUnitQuestions(u, state).forEach((q) => {
        if (ids.has(q.id)) allQs.push(Object.assign({ _parentUnit: u }, q));
      });
    });
    [window.HSPC.DYN_VERIFIED_EXAMS, window.HSPC.FCST_VERIFIED_EXAMS, window.HSPC.PHYS_VERIFIED_EXAMS].forEach((examMap) => {
      if (!examMap) return;
      Object.entries(examMap).forEach(([uid, arr]) => {
        const parentUnit = (window.HSPC.STUDY_UNITS || []).find((u) => u.id === uid) || null;
        (arr || []).forEach((it) => {
          if (ids.has(it.id) && !allQs.some((x) => x.id === it.id)) {
            allQs.push(Object.assign({ _parentUnit: parentUnit, isPastDb: true }, it));
          }
        });
      });
    });
    (window.HSPC.CONST_PAST_DB || []).forEach((it) => {
      if (ids.has(it.id)) allQs.push(Object.assign({ isConstDb: true }, it));
    });
    constTrapCache.forEach((it) => {
      if (ids.has(it.id) && !allQs.some((x) => x.id === it.id)) allQs.push(Object.assign({}, it));
    });
    (window.HSPC.METEOROLOGY_PAST_DB || []).forEach((it) => {
      if (ids.has(it.id)) {
        allQs.push({
          id: it.id,
          isPastDb: true,
          type: "essay",
          q: `[${it.id} · ${it.mid || it.major}] ${it.topic}`,
          answer: (it.kw || "").replace(/\(키워드\)\s*/g, "• "),
          exp: `출제 단원: ${it.major} > ${it.mid}`,
          rubric: Array.isArray(it.rubric) && it.rubric.length
            ? it.rubric
            : ["핵심 정의·방정식을 정확히 기술했는가?", "물리적 메커니즘과 변수를 빠짐없이 서술했는가?"],
          keyFormulas: Array.isArray(it.keyFormulas) ? it.keyFormulas : [],
          deductionTraps: Array.isArray(it.deductionTraps) ? it.deductionTraps : [],
          modelAnswerOutline: it.modelAnswerOutline || "",
          points: it.points || null,
          priorityTier: it.priorityTier || ""
        });
      }
    });
    if (!allQs.length) return alert("복습할 오답이 없습니다.");
    session = {
      phase: "quiz",
      unit: null,
      clozeMode: false,
      unitId: "__wrong_review__",
      title: "오답 집중 복습",
      unitWeight: Math.max(2, Math.round(allQs.length * 0.5)),
      planMatchKeywords: ["오답", "약점"],
      queue: allQs,
      idx: 0,
      wrongQueue: [],
      correctCnt: 0,
      totalFirstPass: allQs.length,
      combo: 0,
      answered: false,
      lastCorrect: false,
      revealRecall: false,
      essayDraft: "",
      showNoteRef: false,
      showNotesDrawer: false
    };
    renderPlayer(state);
  }

  function renderPlayer(state) {
    const modal = $("study-player-card");
    const body = $("study-player-body");
    if (!modal || !body) return;
    if (!session) { modal.style.display = "none"; return; }
    modal.style.display = "block";
    const Renderer = window.HSPC.SubnoteRenderer;

    // ── STEP 1: 고밀도 서브노트 정독 화면 ───────────────────────────────────
    if (session.phase === "study" && session.unit && Renderer) {
      const linked = getLinkedPastItems(session.unit);
      body.innerHTML = `
        <div class="study-player-top" style="margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="badge badge-info">STEP 1 · 고밀도 서브노트 정독</span>
            <strong style="font-size:17px;">${session.title}</strong>
            <span class="badge badge-neutral tabular">+${session.unitWeight}단위</span>
          </div>
          <div class="btn-row">
            <button class="btn btn-sm ${session.clozeMode ? "btn-energy" : ""}" id="btn-study-cloze">
              ${session.clozeMode ? "암기 모드 ON (클릭해 확인)" : "암기 모드 (핵심어·수식 가리기)"}
            </button>
          </div>
        </div>
        <div id="study-subnote-mount">
          ${Renderer.renderSubnoteHtml(session.unit, { clozeMode: session.clozeMode })}
        </div>
        <div class="btn-row" style="justify-content:space-between;margin-top:16px;flex-wrap:wrap;gap:8px;">
          ${linked.kind === "met_merged"
            ? (() => {
                const vList = linked.verified || [];
                const solvedSet = new Set((ensureStudyState(state).solvedPastIds) || []);
                const list5 = linked.items.filter((x) => x.grade === "5급");
                const list79 = linked.items.filter((x) => x.grade === "7급" || x.grade === "9급");
                const listImp = linked.items.filter((x) => x.grade === "임용");
                const unsolvedCnt = linked.items.filter((x) => !solvedSet.has(x.id)).length;
                return `<div class="study-exam-grade-row">
                  ${vList.length ? `<button class="btn btn-sm" id="btn-study-launch-verified" style="height:38px;">핵심 검수 (${vList.length})</button>` : ""}
                  ${list5.length ? `<button class="btn btn-sm" data-met-grade="5급" style="height:38px;">5급 (${list5.length})</button>` : ""}
                  ${list79.length ? `<button class="btn btn-sm" data-met-grade="79" style="height:38px;">7·9급 (${list79.length})</button>` : ""}
                  ${listImp.length ? `<button class="btn btn-sm" data-met-grade="임용" style="height:38px;">임용 (${listImp.length})</button>` : ""}
                  ${linked.items.length > 10 ? `<button class="btn btn-sm" id="btn-study-launch-linked" style="height:38px;">미풀이 10문항 (${unsolvedCnt})</button>` : `<button class="btn btn-sm" id="btn-study-launch-linked" style="height:38px;">전체 기출 (${linked.items.length})</button>`}
                </div>`;
              })()
            : linked.items.length
              ? `<button class="btn btn-sm" id="btn-study-launch-linked" style="height:40px;">연동 실제 기출 바로 풀기 (${Math.min(10, linked.items.length)}문항)</button>`
              : `<span></span>`}
          <button class="btn btn-primary" id="btn-study-start-quiz" style="height:40px;padding:0 20px;">
            정독 완료 → 1:1 정합 확인 드릴 (${session.queue.length}문항) →
          </button>
        </div>
      `;
      Renderer.bindInteractions($("study-subnote-mount"), {
        onExamBadgeClick: (examId) => {
          if (linked.kind === "const") {
            const found = (linked.items || []).find((x) => x.id === examId);
            if (found) {
              startConstDbSession([found], `${session.unit.title} · [${found.id}]`, state, session.unit);
            } else if (linked.items.length) {
              startConstDbSession(linked.items.slice(0, 10), `${session.unit.title} · 5급 기출`, state, session.unit);
            }
            return;
          }
          const pool = linked.verified && linked.verified.length ? linked.verified : linked.items;
          const found = pool.find((x) => x.id === examId);
          if (found) {
            startVerifiedDynExamSession([found], `${session.unit.title} · [${found.grade} ${found.year || ""}]`, state, session.unit);
          } else if (pool.length) {
            startVerifiedDynExamSession(pool.slice(0, 10), `${session.unit.title} · 검수 기출 실전`, state, session.unit);
          }
        },
        onUnitLinkClick: (uid) => {
          if (uid) startUnitSession(uid, state, "study");
        }
      });

      $("btn-study-cloze").addEventListener("click", () => {
        session.clozeMode = !session.clozeMode;
        renderPlayer(state);
      });
      $("btn-study-start-quiz").addEventListener("click", () => {
        session.phase = "quiz";
        renderPlayer(state);
      });
      if ($("btn-study-launch-verified")) {
        $("btn-study-launch-verified").addEventListener("click", () => {
          startVerifiedDynExamSession(linked.verified, `${session.unit.title} · 핵심 검수 기출`, state, session.unit);
        });
      }
      if ($("btn-study-launch-linked")) {
        $("btn-study-launch-linked").addEventListener("click", () => {
          if (linked.kind === "const") {
            startConstDbSession(linked.items.slice(0, 10), `${session.unit.title} · 5급 기출`, state, session.unit);
          } else if (linked.kind === "met_merged") {
            const solvedSet = new Set((ensureStudyState(state).solvedPastIds) || []);
            const unsolved = linked.items.filter((x) => !solvedSet.has(x.id));
            const pick = (unsolved.length ? unsolved : linked.items).slice(0, 10);
            startVerifiedDynExamSession(pick, `${session.unit.title} · 기출 10문항 드릴`, state, session.unit);
          }
        });
      }
      body.querySelectorAll("[data-met-grade]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const g = btn.dataset.metGrade;
          const solvedSet = new Set((ensureStudyState(state).solvedPastIds) || []);
          const matched = g === "79"
            ? linked.items.filter((x) => x.grade === "7급" || x.grade === "9급")
            : linked.items.filter((x) => x.grade === g);
          const unsolved = matched.filter((x) => !solvedSet.has(x.id));
          const pick = (unsolved.length ? unsolved : matched).slice(0, 10);
          startVerifiedDynExamSession(pick, `${session.unit.title} · ${g === "79" ? "7·9급" : g} 기출`, state, session.unit);
        });
      });
      return;
    }

    // ── 세션 완료 화면 (회독 + SRS + 목표 궤도 판정 + AI 보강 Step 연결) ────
    if (session.idx >= session.queue.length) {
      if (session.wrongQueue.length > 0) {
        session.queue = session.wrongQueue.slice();
        session.wrongQueue = [];
        session.inWrongPass = true;
        session.idx = 0;
        session.answered = false;
        session.revealRecall = false;
        session.essayDraft = "";
        session.showNoteRef = false;
        renderPlayer(state);
        return;
      }

      const acc = Math.round((session.correctCnt / Math.max(1, session.totalFirstPass)) * 100);
      const earnedXp = session.correctCnt * 15 + (acc >= 80 ? 25 : 10);
      const st = ensureStudyState(state);
      const today = window.HSPC.getTodayLocalStr();
      const Remedial = window.HSPC.StudyRemedial;
      const orbitEval = Remedial ? Remedial.evaluateOrbit(session, st) : null;
      let nextRev = "";
      let curRounds = 1;

      stopMockTimer();
      if (!session.saved) {
        session.saved = true;
        st.xp = (st.xp || 0) + earnedXp;
        st.todayXp = (st.todayXp || 0) + earnedXp;
        if (st.lastStudyDate !== today) {
          st.streakDays = (st.streakDays || 0) + 1;
          st.lastStudyDate = today;
        }
        if (session.isMock25) {
          const elapsedSec = Math.max(1, Math.floor((Date.now() - (session.mockStartedAtMs || Date.now())) / 1000));
          st.mockLogs.push({
            id: `mock-${Date.now()}`,
            date: today,
            title: session.title,
            score: acc,
            correct: session.correctCnt,
            total: session.totalFirstPass,
            elapsedSec,
            pass: acc >= 60,
            safe: acc >= 80
          });
        }
        if (session.unitId !== "__wrong_review__" && session.unitId !== "__past_db__" && session.unitId !== "__const_db__") {
          const prev = st.completedUnits[session.unitId] || { attempts: 0, rounds: 0, bestAcc: 0 };
          curRounds = (prev.rounds || prev.attempts || 0) + 1;
          const unitTrack = session.unit ? session.unit.track : activeTrack;
          nextRev = addDaysStr(today, nextSrsDays(curRounds, unitTrack, today));
          st.completedUnits[session.unitId] = Object.assign({}, prev, {
            attempts: (prev.attempts || 0) + 1,
            rounds: curRounds,
            bestAcc: Math.max(prev.bestAcc || 0, acc),
            lastDate: today,
            nextReviewDate: nextRev
          });

          // 궤도 안착 잠금 또는 상한 도달 시 2회독 집중 이관
          if (orbitEval && orbitEval.rootUnitId) {
            const rootRec = st.completedUnits[orbitEval.rootUnitId] || { attempts: 0, rounds: 0, bestAcc: 0 };
            if (orbitEval.status === "ON_ORBIT") {
              rootRec.orbitLocked = true;
              delete st.priorityReviewUnits[orbitEval.rootUnitId];
              st.completedUnits[orbitEval.rootUnitId] = rootRec;
            } else if (orbitEval.status === "CAP_REACHED" && Remedial) {
              Remedial.graduateToPriorityReview(st, orbitEval.rootUnitId, orbitEval);
            }
          }
        }
        if (hooks.onLessonComplete && !session.synced) {
          session.synced = true;
          session.syncResult = hooks.onLessonComplete({
            unitId: session.unitId,
            sourceStudyKey: session.unitId,
            title: session.title,
            units: session.unitWeight,
            planMatchKeywords: session.planMatchKeywords || []
          });
        }
        hooks.onMutate();
        renderHeader(state);
        renderUnitGrid(state);
      } else {
        const rec = st.completedUnits[session.unitId];
        if (rec) { curRounds = rec.rounds || 1; nextRev = rec.nextReviewDate || ""; }
      }

      const sr = session.syncResult || {};
      const planBadge = sr.matchedTaskText
        ? `<span class="badge badge-up">✓ 계획 [${sr.matchedTaskText}] ${sr.matchedTaskDone ? "자동 완료" : `진행 ${sr.doneUnits}/${sr.estPages}단위`}</span>`
        : `<span class="badge badge-neutral">계획: 일치하는 이번 주 과제 없음</span>`;

      let orbitHtml = "";
      if (orbitEval && orbitEval.rootUnitId) {
        const cls = orbitEval.status === "ON_ORBIT"
          ? "is-on-orbit"
          : orbitEval.status === "CAP_REACHED"
            ? "is-cap-reached"
            : "is-below-orbit";
        const statusBadge = orbitEval.status === "ON_ORBIT"
          ? `<span class="badge badge-good">목표 궤도 안착 완료 (잠금)</span>`
          : orbitEval.status === "CAP_REACHED"
            ? `<span class="badge badge-info">보강 상한 (${orbitEval.existingCount}/${orbitEval.maxCap}) · 2회독 이관</span>`
            : orbitEval.status === "DUPLICATE_WEAK"
              ? `<span class="badge badge-weekly">동일 취약 지문 · 중복 차단</span>`
              : `<span class="badge badge-monthly">목표 궤도 미달 · 보강 R${orbitEval.nextRound}/${orbitEval.maxCap} 가능</span>`;

        const weakTags = (orbitEval.weakNoteRefs || []).length
          ? `<div class="study-orbit-weak-list">${orbitEval.weakNoteRefs.map((ref) => `<span class="badge badge-neutral">취약: ${ref}</span>`).join("")}</div>`
          : "";

        const actionBtn = orbitEval.canCreateRemedial
          ? `<button class="btn btn-energy btn-sm" id="btn-study-open-remedial">AI 연결 · 부족분 보강 Step 생성 (R${orbitEval.nextRound}/${orbitEval.maxCap})</button>`
          : "";

        orbitHtml = `
          <div class="study-orbit-box ${cls}">
            <div class="study-orbit-head">
              <strong>목표 궤도 진단</strong>
              ${statusBadge}
            </div>
            <div class="page-subtitle" style="margin:0;">${orbitEval.reason}</div>
            ${weakTags}
            ${actionBtn ? `<div class="btn-row" style="margin-top:8px;">${actionBtn}</div>` : ""}
          </div>`;
      }

      body.innerHTML = `
        <div class="study-complete-box">
          <div class="badge badge-up" style="font-size:13px;padding:4px 12px;margin-bottom:8px;">${curRounds}회독 완료!</div>
          <h3 style="font-size:22px;margin-bottom:6px;">${session.title}</h3>
          <div class="study-complete-metrics tabular">
            <div><span>1차 정답률</span><strong>${acc}%</strong></div>
            <div><span>다음 SRS 복습</span><strong style="color:var(--primary);">${nextRev ? nextRev.slice(5) : "완료"}</strong></div>
            <div><span>R&D 자동반영</span><strong style="color:var(--trust-emerald);">+${session.unitWeight} 단위</strong></div>
          </div>
          <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:12px;">
            <span class="badge badge-info">✓ 데이터 입력 +${session.unitWeight}단위 자동 반영됨</span>
            ${planBadge}
          </div>
          ${orbitHtml}
          <div class="btn-row" style="justify-content:center;margin-top:14px;">
            <button class="btn btn-primary" id="btn-study-finish-close">확인 · 목록으로</button>
            ${!session.undone ? `<button class="btn btn-sm" id="btn-study-undo-sync">반영 취소</button>` : ""}
          </div>
        </div>
      `;
      if ($("btn-study-open-remedial") && orbitEval) {
        $("btn-study-open-remedial").addEventListener("click", () => {
          openRemedialModal(state, orbitEval, session);
        });
      }
      if ($("btn-study-undo-sync")) {
        $("btn-study-undo-sync").addEventListener("click", () => {
          if (hooks.undoLessonSync && session.syncResult) {
            hooks.undoLessonSync(session.syncResult);
            session.undone = true;
            session.syncResult = null;
          }
          renderPlayer(state);
        });
      }
      $("btn-study-finish-close").addEventListener("click", () => {
        session = null;
        renderPlayer(state);
      });
      return;
    }

    // ── STEP 2: 확인 드릴 화면 (헌법 OX/객관식 + noteRef / 기상직 A 방식 서술형) ──
    const cur = session.queue[session.idx];
    const pct = Math.round((session.idx / session.queue.length) * 100);
    const parentUnit = session.unit || cur._parentUnit || null;
    const isEssay = cur.type === "essay" || cur.type === "recall";
    const typeLabel = cur.type === "ox" ? "OX 판례·조문" : cur.type === "mcq" ? "5급 객관식" : "2차 서술형 (A 방식)";

    let inputHtml = "";
    if (cur.type === "ox") {
      inputHtml = `
        <div class="study-ox-row">
          <button class="study-choice-btn" data-ans="O" ${session.answered ? "disabled" : ""}>O (옳다)</button>
          <button class="study-choice-btn" data-ans="X" ${session.answered ? "disabled" : ""}>X (틀리다)</button>
        </div>`;
    } else if (cur.type === "mcq") {
      inputHtml = `
        <div class="study-mcq-list">
          ${(cur.choices || []).map((c, i) => `
            <button class="study-choice-btn" data-ans="${i}" ${session.answered ? "disabled" : ""}>
              <span class="badge badge-neutral" style="margin-right:8px;">${i + 1}</span>${c}
            </button>`).join("")}
        </div>`;
    } else {
      // 기상직 2차 A 방식: 화면 내 답안 골자 작성 에디터 + 모범 서브노트 대조 + 4항목 자가채점 루브릭
      const rubricItems = cur.rubric || [
        "지배 방정식/관계식을 정확히 기술했는가?",
        "핵심 변수의 물리적 정의를 빠짐없이 밝혔는가?",
        "물리적 원리 및 메커니즘을 인과적으로 전개했는가?",
        "비교 개념 또는 적용 한계점을 언급했는가?"
      ];
      const extFormulas = Array.isArray(cur.keyFormulas) ? cur.keyFormulas : [];
      const extTraps = Array.isArray(cur.deductionTraps) ? cur.deductionTraps : [];
      const extOutline = cur.modelAnswerOutline || "";
      const extIntent = cur.examIntent || "";
      const extCausal = Array.isArray(cur.causalChain) ? cur.causalChain : [];
      const extHtml = (extFormulas.length || extOutline || extTraps.length || extIntent || extCausal.length) ? `
        <div class="study-rubric-ext">
          ${extIntent ? `
            <div class="study-ext-sec">
              <div class="study-ext-title">출제 의도</div>
              <div class="study-ext-outline">${String(extIntent).replace(/</g, "&lt;")}</div>
            </div>` : ""}
          ${extFormulas.length ? `
            <div class="study-ext-sec">
              <div class="study-ext-title">핵심 수식</div>
              <div class="study-formula-chips">${extFormulas.map((f) => `<code class="study-formula-chip">${String(f).replace(/</g, "&lt;")}</code>`).join("")}</div>
            </div>` : ""}
          ${extOutline ? `
            <div class="study-ext-sec">
              <div class="study-ext-title">답안 전개 골자</div>
              <div class="study-ext-outline">${String(extOutline).replace(/</g, "&lt;")}</div>
            </div>` : ""}
          ${extCausal.length ? `
            <div class="study-ext-sec">
              <div class="study-ext-title">인과 전개</div>
              <ul class="study-trap-list">${extCausal.map((c) => `<li>${String(c).replace(/</g, "&lt;")}</li>`).join("")}</ul>
            </div>` : ""}
          ${extTraps.length ? `
            <div class="study-ext-sec">
              <div class="study-ext-title is-trap">감점 함정</div>
              <ul class="study-trap-list">${extTraps.map((t) => `<li>${String(t).replace(/</g, "&lt;")}</li>`).join("")}</ul>
            </div>` : ""}
        </div>` : "";
      inputHtml = `
        <div style="margin-bottom:6px;font-size:12px;color:var(--text-muted);font-weight:700;">내 답안 골자 · 핵심 수식 작성 (A 방식)</div>
        <textarea class="study-essay-editor" id="study-essay-input" placeholder="1) 개념 정의&#10;2) 지배 방정식 및 변수 정의&#10;3) 핵심 물리 메커니즘&#10;4) 비교·한계점...">${session.essayDraft || ""}</textarea>
        ${!session.revealRecall
          ? `<button class="btn btn-primary" id="btn-study-reveal" style="width:100%;height:42px;">작성 완료 → 모범 서브노트 대조 & 루브릭 채점</button>`
          : `
            <div class="study-recall-box">
              <div style="font-size:12px;color:var(--primary);font-weight:700;margin-bottom:4px;">모범 답안 핵심 골자${cur.points ? ` · ${cur.points}점` : ""}</div>
              <div style="font-size:14.5px;line-height:1.65;white-space:pre-line;">${cur.answer}</div>
            </div>
            ${extHtml}
            <div class="study-rubric-box">
              <div style="font-size:12.5px;font-weight:700;color:var(--text-primary);margin-bottom:6px;">4항목 자가채점 루브릭 (충족한 항목을 체크하세요)</div>
              ${rubricItems.map((rb, ri) => `
                <label class="study-rubric-item">
                  <input type="checkbox" class="study-rubric-chk" data-rb="${ri}" />
                  <span>${rb}</span>
                </label>`).join("")}
            </div>
            ${!session.answered ? `
            <div class="study-ox-row" style="margin-top:10px;">
              <button class="study-choice-btn" data-ans="RECALL_OK">답안 통과 (루브릭 충족)</button>
              <button class="study-choice-btn" data-ans="RECALL_MISS">보완 필요 (오답 재복습)</button>
            </div>` : ""}`}`;
    }

    const noteSnippet = (parentUnit && cur.noteRef && Renderer)
      ? Renderer.findNoteSnippetByRef(parentUnit, cur.noteRef)
      : null;

    const feedbackHtml = session.answered ? `
      <div class="study-feedback ${session.lastCorrect ? "is-ok" : "is-wrong"}">
        <div style="font-weight:700;margin-bottom:4px;">${session.lastCorrect ? "정답 / 통과!" : "보완 필요 — 세션 끝에서 다시 복습합니다"}</div>
        <div style="font-size:13.5px;line-height:1.55;">${cur.exp || ""}</div>
        <div class="btn-row" style="margin-top:10px;">
          ${noteSnippet ? `<button class="btn btn-sm" id="btn-study-noteref">${session.showNoteRef ? "서브노트 조항 접기" : "해당 서브노트 조항 바로 보기"}</button>` : ""}
          <button class="btn btn-primary btn-sm" id="btn-study-next">다음 문항 →</button>
        </div>
        ${session.showNoteRef && noteSnippet ? `
          <div class="study-noteref-box" id="study-noteref-mount">
            <div style="font-size:11.5px;font-weight:700;color:#92400e;margin-bottom:6px;">근거 서브노트: ${noteSnippet.topicTitle}</div>
            ${Renderer.renderItemHtml(noteSnippet.item, false, cur.noteRef)}
          </div>` : ""}
      </div>` : "";

    const qCodeBadge = cur.displayCode || (cur.isPastDb && cur.id ? cur.id : "");
    body.innerHTML = `
      ${session.isMock25 ? `
        <div class="study-mock-bar">
          <span style="font-size:13px;font-weight:700;">5급 1차 헌법 25분 실전 모의 (60점 Pass / 80점 안전권)</span>
          <span class="study-mock-clock" id="study-mock-clock">${fmtMMSS(session.mockRemainSec)}</span>
        </div>
      ` : ""}
      <div class="study-player-top">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="badge badge-up">STEP 2 · 1:1 확인 드릴</span>
          ${qCodeBadge ? `<span class="badge badge-info study-q-code">${qCodeBadge}</span>` : ""}
          <span class="badge badge-neutral">${typeLabel}</span>
          <strong>${session.title}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${parentUnit && Renderer ? `<button class="btn btn-sm" id="btn-study-toggle-notes">${session.showNotesDrawer ? "서브노트 접기" : "서브노트 전체 보기"}</button>` : ""}
          <span class="study-q-num" style="font-size:13px;color:var(--text-secondary);">${session.idx + 1} / ${session.queue.length}</span>
        </div>
      </div>
      <div class="pt-kpi-bar" style="height:8px;margin:10px 0 14px;"><div class="pt-kpi-fill" style="width:${pct}%;background:var(--trust-emerald);"></div></div>
      ${session.showNotesDrawer && parentUnit && Renderer ? `<div id="study-drawer-subnote" style="max-height:380px;overflow-y:auto;margin-bottom:14px;">${Renderer.renderSubnoteHtml(parentUnit, { clozeMode: false, highlightRef: cur.noteRef || "", compact: true })}</div>` : ""}
      <div class="study-question-text study-q-stem" style="white-space:pre-line;">${cur.q}</div>
      ${inputHtml}
      ${feedbackHtml}
    `;

    if (Renderer) {
      if ($("study-drawer-subnote")) Renderer.bindInteractions($("study-drawer-subnote"));
      if ($("study-noteref-mount")) Renderer.bindInteractions($("study-noteref-mount"));
      if (typeof Renderer.renderMathSafe === "function") Renderer.renderMathSafe(body);
    }

    if ($("study-essay-input")) {
      $("study-essay-input").addEventListener("input", (e) => {
        session.essayDraft = e.target.value;
      });
    }
    if ($("btn-study-toggle-notes")) {
      $("btn-study-toggle-notes").addEventListener("click", () => {
        session.showNotesDrawer = !session.showNotesDrawer;
        renderPlayer(state);
      });
    }
    if ($("btn-study-noteref")) {
      $("btn-study-noteref").addEventListener("click", () => {
        session.showNoteRef = !session.showNoteRef;
        renderPlayer(state);
      });
    }
    if ($("btn-study-reveal")) {
      $("btn-study-reveal").addEventListener("click", () => {
        session.revealRecall = true;
        session.showNoteRef = true;
        renderPlayer(state);
      });
    }

    body.querySelectorAll(".study-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (session.answered) return;
        const val = btn.dataset.ans;
        let isOk = false;
        if (cur.type === "ox") isOk = val === cur.answer;
        else if (cur.type === "mcq") isOk = parseInt(val, 10) === cur.answer;
        else isOk = val === "RECALL_OK";

        session.answered = true;
        session.lastCorrect = isOk;
        if (!isOk && cur.noteRef) session.showNoteRef = true;

        // 1차 통과 기준 취약 진단(diagnostics) 정밀 수집
        session.diagnostics = session.diagnostics || { missedDetails: [], rubricScores: [], essayReviews: [] };
        if (!session.inWrongPass) {
          let missedRubrics = [];
          if (isEssay) {
            const chks = Array.from(body.querySelectorAll(".study-rubric-chk"));
            const checkedCnt = chks.filter((c) => c.checked).length;
            session.diagnostics.rubricScores.push(checkedCnt);
            const curStRub = ensureStudyState(state);
            curStRub.essayRubricScores = curStRub.essayRubricScores || {};
            curStRub.essayRubricScores[cur.id] = {
              score: checkedCnt,
              date: window.HSPC.getTodayLocalStr(),
              track: activeTrack,
              title: String(cur.topic || cur.q || cur.id).slice(0, 40)
            };
            chks.forEach((c) => {
              if (!c.checked && c.parentElement) {
                missedRubrics.push(c.parentElement.textContent.trim());
              }
            });
          }
          if (!isOk) {
            session.diagnostics.missedDetails.push({
              id: cur.id,
              type: cur.type,
              noteRef: cur.noteRef || "",
              q: cur.q,
              choices: cur.choices || undefined,
              correctAnswer: cur.answer,
              userAnswer: cur.type === "mcq" ? (cur.choices?.[parseInt(val, 10)] || val) : val,
              exp: cur.exp || "",
              rubric: cur.rubric || undefined,
              missedRubrics,
              essayDraft: isEssay ? (session.essayDraft || "") : ""
            });
          }
        }

        const st = ensureStudyState(state);
        if (isOk) {
          if (!session.inWrongPass) session.correctCnt++;
          session.combo++;
          st.wrongBank = (st.wrongBank || []).filter((id) => id !== cur.id);
          if (cur.isConstDb && !st.solvedConstIds.includes(cur.id)) st.solvedConstIds.push(cur.id);
          if (cur.isPastDb && !st.solvedPastIds.includes(cur.id)) st.solvedPastIds.push(cur.id);
        } else {
          session.combo = 0;
          session.wrongQueue.push(cur);
          if (!(st.wrongBank || []).includes(cur.id)) st.wrongBank = [...(st.wrongBank || []), cur.id];
        }
        hooks.onMutate();
        renderHeader(state);
        renderPlayer(state);
      });
    });

    if ($("btn-study-next")) {
      $("btn-study-next").addEventListener("click", () => {
        session.idx++;
        session.answered = false;
        session.revealRecall = false;
        session.essayDraft = "";
        session.showNoteRef = false;
        renderPlayer(state);
      });
    }
  }

  function render(state) {
    if (!state) return;
    renderHeader(state);
    renderTracks(state);
    renderUnitGrid(state);
    renderPlayer(state);
  }

  function openRemedialModal(state, evalRes, curSession) {
    const backdrop = $("study-remedial-modal");
    const Remedial = window.HSPC.StudyRemedial;
    if (!backdrop || !Remedial) return;
    const rootUnit = evalRes && evalRes.rootUnitId ? Remedial.findRootUnit(evalRes.rootUnitId) : null;
    modalCtx = { evalRes: evalRes || null, rootUnit, curSession: curSession || null };

    const diagSec = $("rem-diag-section");
    if (evalRes && evalRes.canCreateRemedial && rootUnit) {
      if (diagSec) diagSec.style.display = "block";
      const promptTxt = Remedial.buildAntigravityPrompt(rootUnit, evalRes, curSession || {});
      if ($("rem-modal-title")) $("rem-modal-title").textContent = `AI 연결 · 보강 Step 생성 (${rootUnit.title} · R${evalRes.nextRound}/${evalRes.maxCap})`;
      if ($("rem-diag-meta")) $("rem-diag-meta").textContent = `1차 정답률 ${evalRes.firstPassAcc}% · 취약 ${evalRes.missedDetails.length}문항 · 상한 R${evalRes.nextRound}/${evalRes.maxCap}`;
      if ($("rem-prompt-text")) $("rem-prompt-text").value = promptTxt;

      // 클라우드(Gist) 브리지에도 자동 저장
      const st = ensureStudyState(state);
      st.pendingAiBridge = {
        createdAt: new Date().toISOString(),
        rootUnitId: evalRes.rootUnitId,
        nextRound: evalRes.nextRound,
        weakFingerprint: evalRes.weakFingerprint,
        prompt: promptTxt
      };
      hooks.onMutate();
    } else {
      if (diagSec) diagSec.style.display = "none";
      if ($("rem-modal-title")) $("rem-modal-title").textContent = "AI 보강 Step 가져오기 (JSON 등록)";
    }

    if ($("rem-json-input")) $("rem-json-input").value = "";
    if ($("rem-import-msg")) $("rem-import-msg").textContent = "";
    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
  }

  function closeRemedialModal() {
    const backdrop = $("study-remedial-modal");
    if (!backdrop) return;
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    modalCtx = null;
  }

  function init(callbacks) {
    hooks = callbacks;

    if ($("btn-study-subject-past")) {
      $("btn-study-subject-past").addEventListener("click", () => {
        showSubjectPastDb = !showSubjectPastDb;
        render(hooks.getState());
      });
    }
    if ($("btn-study-close-player")) {
      $("btn-study-close-player").addEventListener("click", () => {
        stopMockTimer();
        session = null;
        renderPlayer(hooks.getState());
      });
    }
    if ($("btn-study-wrong-review")) {
      $("btn-study-wrong-review").addEventListener("click", () => {
        startWrongReviewSession(hooks.getState());
      });
    }
    if ($("btn-study-import-remedial")) {
      $("btn-study-import-remedial").addEventListener("click", () => {
        openRemedialModal(hooks.getState(), null, null);
      });
    }
    if ($("btn-rem-modal-close")) {
      $("btn-rem-modal-close").addEventListener("click", closeRemedialModal);
    }
    if ($("study-remedial-modal")) {
      $("study-remedial-modal").addEventListener("click", (e) => {
        if (e.target === $("study-remedial-modal")) closeRemedialModal();
      });
    }
    if ($("btn-rem-copy-prompt")) {
      $("btn-rem-copy-prompt").addEventListener("click", async () => {
        const txt = $("rem-prompt-text") ? $("rem-prompt-text").value : "";
        if (!txt) return;
        try {
          await navigator.clipboard.writeText(txt);
          if ($("rem-import-msg")) $("rem-import-msg").textContent = "진단 프롬프트가 복사되었습니다. Antigravity 채팅에 붙여넣으세요.";
        } catch (_) {
          $("rem-prompt-text").select();
          document.execCommand("copy");
          if ($("rem-import-msg")) $("rem-import-msg").textContent = "진단 프롬프트가 복사되었습니다.";
        }
      });
    }
    if ($("btn-rem-auto-local")) {
      $("btn-rem-auto-local").addEventListener("click", () => {
        const Remedial = window.HSPC.StudyRemedial;
        if (!Remedial || !modalCtx || !modalCtx.rootUnit || !modalCtx.evalRes) return;
        const state = hooks.getState();
        const st = ensureStudyState(state);
        const stepObj = Remedial.buildOfflineRemedialStep(modalCtx.rootUnit, modalCtx.evalRes, st);
        if (!stepObj) {
          if ($("rem-import-msg")) $("rem-import-msg").textContent = "생성할 보강 문항이 없거나 보강 상한에 도달했습니다.";
          return;
        }
        Remedial.registerRemedialStep(st, stepObj);
        hooks.onMutate();
        closeRemedialModal();
        session = null;
        render(state);
        alert(`[${stepObj.title}] 보강 Step이 생성되었습니다! 바로 옆 카드에서 학습할 수 있습니다.`);
      });
    }
    if ($("btn-rem-import-json")) {
      $("btn-rem-import-json").addEventListener("click", () => {
        const Remedial = window.HSPC.StudyRemedial;
        if (!Remedial) return;
        const raw = $("rem-json-input") ? $("rem-json-input").value : "";
        const state = hooks.getState();
        const st = ensureStudyState(state);
        const fbRoot = modalCtx && modalCtx.evalRes ? modalCtx.evalRes.rootUnitId : "";
        const fbFp = modalCtx && modalCtx.evalRes ? modalCtx.evalRes.weakFingerprint : "";
        try {
          const stepObj = Remedial.validateAndNormalizeStep(raw, st, fbRoot, fbFp);
          Remedial.registerRemedialStep(st, stepObj);
          st.pendingAiBridge = null;
          hooks.onMutate();
          closeRemedialModal();
          session = null;
          render(state);
          alert(`AI 보강 Step [${stepObj.title}] 등록 완료! (R${stepObj.remedialRound}/${Remedial.MAX_REMEDIAL_PER_UNIT})`);
        } catch (err) {
          if ($("rem-import-msg")) $("rem-import-msg").textContent = err.message || "보강 Step 등록 실패";
        }
      });
    }
  }

  return { init, render, ensurePastDbEnriched, mergePastDbEnrichment, ensureLevel5M2Loaded, ensureConstTrapLoaded, matchesSubjectTrack, buildPastDbQuestions, ensureConstLatestLoaded, mergeConstLatestData, computePsatWeakTop3, startPsatWeaknessDrill, ensureSnCLatest50Loaded, buildThreeMinQuickQueue, getLowRubricEssayItems };
})();
