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
  let constSearch = "";
  let pastFilterCat = "ALL";
  let pastFilterDiff = "ALL";
  let pastSearch = "";
  let session = null;

  function $(id) {
    return document.getElementById(id);
  }

  function addDaysStr(dateStr, days) {
    const d = new Date(dateStr + "T09:00:00");
    d.setDate(d.getDate() + days);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${dd}`;
  }

  function nextSrsDays(rounds) {
    if (rounds <= 1) return 1;
    if (rounds === 2) return 3;
    if (rounds === 3) return 7;
    return 14;
  }

  function ensureStudyState(state) {
    state.study = state.study || {
      xp: 0,
      todayXp: 0,
      lastStudyDate: "",
      streakDays: 0,
      completedUnits: {},
      wrongBank: [],
      solvedConstIds: [],
      solvedPastIds: [],
      customQuestions: []
    };
    state.study.solvedConstIds = state.study.solvedConstIds || [];
    state.study.solvedPastIds = state.study.solvedPastIds || [];
    state.study.completedUnits = state.study.completedUnits || {};
    const today = window.HSPC.getTodayLocalStr();
    if (state.study.lastStudyDate && state.study.lastStudyDate !== today) {
      state.study.todayXp = 0;
    }
    return state.study;
  }

  function getUnitQuestions(unit, state) {
    const st = ensureStudyState(state);
    const extras = (st.customQuestions || []).filter((q) => q.unitId === unit.id);
    return [...(unit.questions || []), ...extras];
  }

  // 해당 서브노트 단원에 직결되는 실제 기출문항(CONST_PAST_DB / METEOROLOGY_PAST_DB) 자동 필터링
  function getLinkedPastItems(unit) {
    if (!unit) return { kind: null, items: [] };
    if (unit.constDbFilter) {
      const db = window.HSPC.CONST_PAST_DB || [];
      const f = unit.constDbFilter;
      const kws = (f.keywords || []).map((k) => k.toLowerCase());
      const items = db.filter((it) => {
        if (f.topic && it.topic === f.topic && !kws.length) return true;
        const hay = `${it.topic || ""} ${it.q || ""} ${(it.choices || []).join(" ")} ${it.exp || ""}`.toLowerCase();
        if (f.topic && it.topic !== f.topic && !kws.some((k) => hay.includes(k))) return false;
        return kws.length ? kws.some((k) => hay.includes(k)) : true;
      });
      return { kind: "const", items };
    }
    if (unit.pastDbFilter) {
      const db = window.HSPC.METEOROLOGY_PAST_DB || [];
      const f = unit.pastDbFilter;
      const cats = f.cats || [];
      const kws = (f.keywords || []).map((k) => k.toLowerCase());
      const items = db.filter((it) => {
        if (cats.length && !cats.includes(it.cat)) return false;
        const hay = `${it.topic || ""} ${it.major || ""} ${it.mid || ""} ${it.kw || ""}`.toLowerCase();
        return kws.length ? kws.some((k) => hay.includes(k)) : true;
      });
      return { kind: "met", items };
    }
    return { kind: null, items: [] };
  }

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
    const pastTotal = (window.HSPC.METEOROLOGY_PAST_DB || []).length;
    const pastDone = (st.solvedPastIds || []).length;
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
        render(hooks.getState());
      });
    });

    const curTrack = tracks.find((t) => t.id === activeTrack) || tracks[0];
    if ($("study-track-desc") && curTrack) {
      $("study-track-desc").innerHTML = `<span class="badge badge-info" style="margin-right:6px;">${curTrack.badge}</span>${curTrack.desc}`;
    }
  }

  function renderConstDbPanel(state, grid) {
    const db = window.HSPC.CONST_PAST_DB || [];
    const st = ensureStudyState(state);
    const solvedSet = new Set(st.solvedConstIds || []);
    const years = ["2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025", "2026"];
    const topics = ["헌법총론", "기본권 총론", "자유권", "청구권·평등권", "사회적 기본권", "국회", "대통령·행정부", "법원·헌재", "선거·정당·지자체"];

    const filtered = db.filter((item) => {
      if (constFilterYr !== "ALL" && item.yr !== constFilterYr) return false;
      if (constFilterTopic !== "ALL" && item.topic !== constFilterTopic) return false;
      if (constSearch) {
        const hay = `${item.yr} ${item.topic} ${item.q} ${(item.choices || []).join(" ")} ${item.exp || ""}`.toLowerCase();
        if (!hay.includes(constSearch.toLowerCase())) return false;
      }
      return true;
    });
    const unsolved = filtered.filter((it) => !solvedSet.has(it.id));

    grid.className = "study-pastdb-wrap";
    grid.innerHTML = `
      <div class="study-pastdb-bar">
        <select id="const-yr-sel" style="width:auto;height:34px;">
          <option value="ALL" ${constFilterYr === "ALL" ? "selected" : ""}>전체 연도 (${db.length})</option>
          ${years.map((y) => `<option value="${y}" ${constFilterYr === y ? "selected" : ""}>${y}년 (25문항)</option>`).join("")}
        </select>
        <select id="const-topic-sel" style="width:auto;height:34px;">
          <option value="ALL" ${constFilterTopic === "ALL" ? "selected" : ""}>전체 단원</option>
          ${topics.map((tp) => {
            const cnt = db.filter((x) => x.topic === tp).length;
            return `<option value="${tp}" ${constFilterTopic === tp ? "selected" : ""}>${tp} (${cnt})</option>`;
          }).join("")}
        </select>
        <input type="text" id="const-search-in" value="${constSearch}" placeholder="키워드·판례 검색 (예: 사면, 국무총리, 재판청구권)..." style="flex:1;min-width:180px;height:34px;" />
        <button class="btn btn-primary btn-sm" id="btn-const-start-25" style="height:34px;" ${filtered.length ? "" : "disabled"}>25문항 실전 (3단위) →</button>
        <button class="btn btn-sm" id="btn-const-start-10" style="height:34px;" ${filtered.length ? "" : "disabled"}>10문항 드릴</button>
      </div>
      <div class="page-subtitle tabular" style="margin-bottom:10px;">
        검색 결과 <strong>${filtered.length}</strong>문항 (미풀이 <strong>${unsolved.length}</strong>문항 · 완료 <strong>${filtered.length - unsolved.length}</strong>문항)
      </div>
      <div class="study-pastdb-list">
        ${filtered.slice(0, 25).map((it) => {
          const isDone = solvedSet.has(it.id);
          return `
            <div class="study-pastdb-row ${isDone ? "is-done" : ""}">
              <span class="badge ${isDone ? "badge-up" : "badge-neutral"} tabular">${it.yr} 문${it.no}</span>
              <span class="badge badge-info">${it.topic}</span>
              <div style="flex:1;min-width:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${it.q.replace(/^\[[^\]]+\]\s*/, "")}</div>
              <button class="btn btn-sm" data-single-const="${it.id}">풀기</button>
            </div>`;
        }).join("")}
        ${filtered.length > 25 ? `<div class="page-subtitle" style="text-align:center;padding:8px;">외 ${filtered.length - 25}문항 — 상단 '25문항 실전' 또는 필터로 학습하세요.</div>` : ""}
      </div>
    `;

    $("const-yr-sel").addEventListener("change", (e) => { constFilterYr = e.target.value; renderUnitGrid(hooks.getState()); });
    $("const-topic-sel").addEventListener("change", (e) => { constFilterTopic = e.target.value; renderUnitGrid(hooks.getState()); });
    $("const-search-in").addEventListener("input", (e) => { constSearch = e.target.value; renderUnitGrid(hooks.getState()); });

    const launchConst = (count) => {
      const pool = (unsolved.length >= count ? unsolved : filtered).slice(0, count);
      if (!pool.length) return;
      const lbl = constFilterYr !== "ALL" ? `${constFilterYr}년 5급 헌법` : constFilterTopic !== "ALL" ? `헌법 [${constFilterTopic}]` : "5급 헌법 기출";
      startConstDbSession(pool, `${lbl} (${pool.length}문항)`, hooks.getState(), null);
    };
    $("btn-const-start-25").addEventListener("click", () => launchConst(25));
    $("btn-const-start-10").addEventListener("click", () => launchConst(10));
    grid.querySelectorAll("[data-single-const]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = db.find((x) => x.id === btn.dataset.singleConst);
        if (it) startConstDbSession([it], `${it.yr}년 5급 헌법 문${it.no}`, hooks.getState(), null);
      });
    });
  }

  function startConstDbSession(items, title, state, linkedUnit) {
    const yrTokens = Array.from(new Set(items.map((it) => String(it.yr || "").slice(2)).filter(Boolean)));
    session = {
      phase: "quiz",
      unit: linkedUnit || null,
      clozeMode: false,
      unitId: linkedUnit ? linkedUnit.id : "__const_db__",
      title,
      unitWeight: items.length >= 20 ? 3 : Math.max(1, Math.round((items.length / 25) * 3)),
      planMatchKeywords: linkedUnit ? (linkedUnit.planMatchKeywords || ["헌법"]) : [...yrTokens.map((y) => `${y} 헌법`), "헌법"],
      queue: items.map((it) => Object.assign({ isConstDb: true }, it)),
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
    renderPlayer(state);
  }

  function renderPastDbPanel(state, grid) {
    const db = window.HSPC.METEOROLOGY_PAST_DB || [];
    const st = ensureStudyState(state);
    const solvedSet = new Set(st.solvedPastIds || []);
    const CAT_LABELS = {
      ALL: `전체 (${db.length})`,
      "9D": "9급 기상역학", "9W": "9급 일기분석",
      "7D": "7급 기상역학", "7P": "7급 물리기상학", "7W": "7급 일기분석",
      "5D": "5급 기상역학", "5P": "5급 물리기상학", "5W": "5급 일기분석", "5C": "5급 공통·기타"
    };

    const filtered = db.filter((item) => {
      if (pastFilterCat !== "ALL" && item.cat !== pastFilterCat) return false;
      if (pastFilterDiff !== "ALL" && item.diff !== pastFilterDiff) return false;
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
        <select id="past-cat-sel" style="width:auto;height:34px;">
          ${Object.entries(CAT_LABELS).map(([k, lbl]) => {
            const cnt = k === "ALL" ? db.length : db.filter((x) => x.cat === k).length;
            return `<option value="${k}" ${pastFilterCat === k ? "selected" : ""}>${k === "ALL" ? lbl : `${lbl} (${cnt})`}</option>`;
          }).join("")}
        </select>
        <select id="past-diff-sel" style="width:auto;height:34px;">
          <option value="ALL" ${pastFilterDiff === "ALL" ? "selected" : ""}>난이도 전체</option>
          <option value="하" ${pastFilterDiff === "하" ? "selected" : ""}>난이도 하</option>
          <option value="중" ${pastFilterDiff === "중" ? "selected" : ""}>난이도 중</option>
          <option value="상" ${pastFilterDiff === "상" ? "selected" : ""}>난이도 상</option>
        </select>
        <input type="text" id="past-search-in" value="${pastSearch}" placeholder="키워드·단원 검색 (예: 로스비, 준지균, 레이더, 장마)..." style="flex:1;min-width:180px;height:34px;" />
        <button class="btn btn-primary btn-sm" id="btn-past-start-10" style="height:34px;" ${filtered.length ? "" : "disabled"}>10문항 서술 드릴 →</button>
        <button class="btn btn-sm" id="btn-past-start-20" style="height:34px;" ${filtered.length ? "" : "disabled"}>20문항 드릴</button>
      </div>
      <div class="page-subtitle tabular" style="margin-bottom:10px;">
        검색 결과 <strong>${filtered.length}</strong>문항 (미풀이 <strong>${unsolved.length}</strong>문항 · 완료 <strong>${filtered.length - unsolved.length}</strong>문항)
      </div>
      <div class="study-pastdb-list">
        ${filtered.slice(0, 24).map((it) => {
          const isDone = solvedSet.has(it.id);
          return `
            <div class="study-pastdb-row ${isDone ? "is-done" : ""}">
              <span class="badge ${isDone ? "badge-up" : "badge-neutral"} tabular">${it.id}</span>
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
    $("past-search-in").addEventListener("input", (e) => { pastSearch = e.target.value; renderUnitGrid(hooks.getState()); });

    const launchPast = (count) => {
      const pool = (unsolved.length >= count ? unsolved : filtered).slice(0, count);
      if (!pool.length) return;
      startPastDbSession(pool, `${CAT_LABELS[pastFilterCat] || "기상학 기출"} ${pool.length}문항`, hooks.getState(), null);
    };
    $("btn-past-start-10").addEventListener("click", () => launchPast(10));
    $("btn-past-start-20").addEventListener("click", () => launchPast(20));
    grid.querySelectorAll("[data-single-past]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = db.find((x) => x.id === btn.dataset.singlePast);
        if (it) startPastDbSession([it], `[${it.id}] 기출 집중 학습`, hooks.getState(), null);
      });
    });
  }

  function startPastDbSession(items, title, state, linkedUnit) {
    const qs = items.map((it) => ({
      id: it.id,
      isPastDb: true,
      type: "essay",
      q: `[${it.id} · ${it.mid || it.major}] (${it.type || "기출"} / 난이도 ${it.diff || "-"})\n\n주제: ${it.topic}\n\n핵심 수식·물리적 메커니즘·답안 전개 골자를 아래 에디터에 직접 작성해 보세요.`,
      answer: (it.kw || "핵심 개념 정리").replace(/\(키워드\)\s*/g, "• "),
      exp: `출제 단원: ${it.major} > ${it.mid}`,
      rubric: [
        "출제 주제의 핵심 정의 및 지배 방정식/관계식을 정확히 떠올렸는가?",
        "핵심 키워드와 물리적 인과관계를 논리적으로 전개했는가?",
        "관련 변수의 정의·단위·부호 조건을 빠짐없이 확인했는가?",
        "비교 개념 또는 적용 한계점까지 답안에 포함했는가?"
      ]
    }));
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

    if (activeTrack === "constdb") { renderConstDbPanel(state, grid); return; }
    if (activeTrack === "pastdb") { renderPastDbPanel(state, grid); return; }

    grid.className = "study-unit-grid";
    const units = (window.HSPC.STUDY_UNITS || []).filter((u) => u.track === activeTrack);
    const trackInfo = (window.HSPC.STUDY_TRACKS || []).find((t) => t.id === activeTrack) || { color: "#2563eb" };

    grid.innerHTML = units.map((u, idx) => {
      const qs = getUnitQuestions(u, state);
      const linked = getLinkedPastItems(u);
      const rec = st.completedUnits[u.id] || {};
      const best = rec.bestAcc || 0;
      const rounds = rec.rounds || (rec.attempts ? 1 : 0);
      const isDue = !!(rec.nextReviewDate && rec.nextReviewDate <= today);
      const caseCnt = (u.topics || []).reduce((s, t) => s + (t.items || []).reduce((ss, it) => ss + (it.cases || []).length, 0), 0);
      const eqCnt = (u.topics || []).reduce((s, t) => s + (t.items || []).reduce((ss, it) => ss + (it.equations || []).length, 0), 0);
      const metaBadge = caseCnt > 0 ? `판례 ${caseCnt}선` : eqCnt > 0 ? `수식 ${eqCnt}개` : `핵심정리`;

      return `
        <div class="study-unit-card ${rounds > 0 ? "is-mastered" : ""}" style="border-top:3px solid ${trackInfo.color};">
          <div class="study-unit-top">
            <div style="display:flex;gap:5px;align-items:center;">
              <span class="badge ${rounds > 0 ? "badge-up" : "badge-neutral"}">${rounds > 0 ? `${rounds}회독` : `STEP ${idx + 1}`}</span>
              ${isDue ? `<span class="badge badge-warn">SRS 복습</span>` : ""}
            </div>
            <span class="tabular" style="font-size:12px;color:var(--text-muted);">${metaBadge} · ${qs.length}문항 · +${u.unitWeight}단위</span>
          </div>
          <h3 class="study-unit-title">${u.title}</h3>
          <div class="page-subtitle" style="margin-bottom:8px;">${u.subtitle}</div>
          <div class="pt-kpi-row tabular" style="margin-bottom:4px;">
            <span>${rec.nextReviewDate ? `다음 복습 ${rec.nextReviewDate.slice(5)}` : "미학습"}</span>
            <strong>최고 ${best}%${linked.items.length ? ` · 기출 ${linked.items.length}문항` : ""}</strong>
          </div>
          <div class="pt-kpi-bar" style="margin-bottom:12px;"><div class="pt-kpi-fill" style="width:${best}%;background:${rounds > 0 ? "#10b981" : trackInfo.color};"></div></div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" style="flex:1;" data-start-unit="${u.id}">서브노트 정독 → 확인</button>
            <button class="btn btn-sm" data-quiz-only="${u.id}">확인만</button>
            ${linked.items.length ? `<button class="btn btn-sm" data-linked-past="${u.id}">기출(${Math.min(10, linked.items.length)})</button>` : ""}
          </div>
        </div>`;
    }).join("");

    grid.querySelectorAll("[data-start-unit]").forEach((btn) => {
      btn.addEventListener("click", () => startUnitSession(btn.dataset.startUnit, hooks.getState(), "study"));
    });
    grid.querySelectorAll("[data-quiz-only]").forEach((btn) => {
      btn.addEventListener("click", () => startUnitSession(btn.dataset.quizOnly, hooks.getState(), "quiz"));
    });
    grid.querySelectorAll("[data-linked-past]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = units.find((x) => x.id === btn.dataset.linkedPast);
        if (!u) return;
        const linked = getLinkedPastItems(u);
        if (linked.kind === "const") {
          startConstDbSession(linked.items.slice(0, 10), `${u.title} · 5급 기출 연동`, hooks.getState(), u);
        } else if (linked.kind === "met") {
          startPastDbSession(linked.items.slice(0, 10), `${u.title} · 기상직 기출 연동`, hooks.getState(), u);
        }
      });
    });

    const uSel = $("study-add-unit");
    if (uSel) {
      const allU = window.HSPC.STUDY_UNITS || [];
      uSel.innerHTML = allU.map((u) => `<option value="${u.id}">${u.title}</option>`).join("");
    }
  }

  function startUnitSession(unitId, state, startPhase = "study") {
    const unit = (window.HSPC.STUDY_UNITS || []).find((u) => u.id === unitId);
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

  function startWrongReviewSession(state) {
    const st = ensureStudyState(state);
    const ids = new Set(st.wrongBank || []);
    const allQs = [];
    (window.HSPC.STUDY_UNITS || []).forEach((u) => {
      getUnitQuestions(u, state).forEach((q) => {
        if (ids.has(q.id)) allQs.push(Object.assign({ _parentUnit: u }, q));
      });
    });
    (window.HSPC.CONST_PAST_DB || []).forEach((it) => {
      if (ids.has(it.id)) allQs.push(Object.assign({ isConstDb: true }, it));
    });
    (window.HSPC.METEOROLOGY_PAST_DB || []).forEach((it) => {
      if (ids.has(it.id)) {
        allQs.push({
          id: it.id, isPastDb: true, type: "essay",
          q: `[${it.id} · ${it.mid || it.major}] ${it.topic}`,
          answer: (it.kw || "").replace(/\(키워드\)\s*/g, "• "),
          exp: `출제 단원: ${it.major} > ${it.mid}`,
          rubric: ["핵심 정의·방정식을 정확히 기술했는가?", "물리적 메커니즘과 변수를 빠짐없이 서술했는가?"]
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
        <div class="btn-row" style="justify-content:space-between;margin-top:16px;flex-wrap:wrap;">
          ${linked.items.length
            ? `<button class="btn btn-sm" id="btn-study-launch-linked" style="height:40px;">연동 실제 기출 바로 풀기 (${Math.min(10, linked.items.length)}문항)</button>`
            : `<span></span>`}
          <button class="btn btn-primary" id="btn-study-start-quiz" style="height:40px;padding:0 20px;">
            정독 완료 → 1:1 정합 확인 드릴 (${session.queue.length}문항) →
          </button>
        </div>
      `;
      Renderer.bindInteractions($("study-subnote-mount"));

      $("btn-study-cloze").addEventListener("click", () => {
        session.clozeMode = !session.clozeMode;
        renderPlayer(state);
      });
      $("btn-study-start-quiz").addEventListener("click", () => {
        session.phase = "quiz";
        renderPlayer(state);
      });
      if ($("btn-study-launch-linked")) {
        $("btn-study-launch-linked").addEventListener("click", () => {
          if (linked.kind === "const") {
            startConstDbSession(linked.items.slice(0, 10), `${session.unit.title} · 5급 기출`, state, session.unit);
          } else if (linked.kind === "met") {
            startPastDbSession(linked.items.slice(0, 10), `${session.unit.title} · 기상직 기출`, state, session.unit);
          }
        });
      }
      return;
    }

    // ── 세션 완료 화면 (회독 + SRS + 3중 자동 연동) ─────────────────────────
    if (session.idx >= session.queue.length) {
      if (session.wrongQueue.length > 0) {
        session.queue = session.wrongQueue.slice();
        session.wrongQueue = [];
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
      let nextRev = "";
      let curRounds = 1;

      if (!session.saved) {
        session.saved = true;
        st.xp = (st.xp || 0) + earnedXp;
        st.todayXp = (st.todayXp || 0) + earnedXp;
        if (st.lastStudyDate !== today) {
          st.streakDays = (st.streakDays || 0) + 1;
          st.lastStudyDate = today;
        }
        if (session.unitId !== "__wrong_review__" && session.unitId !== "__past_db__" && session.unitId !== "__const_db__") {
          const prev = st.completedUnits[session.unitId] || { attempts: 0, rounds: 0, bestAcc: 0 };
          curRounds = (prev.rounds || prev.attempts || 0) + 1;
          nextRev = addDaysStr(today, nextSrsDays(curRounds));
          st.completedUnits[session.unitId] = {
            attempts: (prev.attempts || 0) + 1,
            rounds: curRounds,
            bestAcc: Math.max(prev.bestAcc || 0, acc),
            lastDate: today,
            nextReviewDate: nextRev
          };
        }
        if (hooks.onLessonComplete && !session.synced) {
          session.synced = true;
          session.syncResult = hooks.onLessonComplete({
            unitId: session.unitId,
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

      body.innerHTML = `
        <div class="study-complete-box">
          <div class="badge badge-up" style="font-size:13px;padding:4px 12px;margin-bottom:8px;">${curRounds}회독 완료!</div>
          <h3 style="font-size:22px;margin-bottom:6px;">${session.title}</h3>
          <div class="study-complete-metrics tabular">
            <div><span>정답률</span><strong>${acc}%</strong></div>
            <div><span>다음 SRS 복습</span><strong style="color:var(--primary);">${nextRev ? nextRev.slice(5) : "완료"}</strong></div>
            <div><span>R&D 자동반영</span><strong style="color:var(--trust-emerald);">+${session.unitWeight} 단위</strong></div>
          </div>
          <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-top:12px;">
            <span class="badge badge-info">✓ 데이터 입력 +${session.unitWeight}단위 자동 반영됨</span>
            ${planBadge}
          </div>
          <div class="btn-row" style="justify-content:center;margin-top:14px;">
            <button class="btn btn-primary" id="btn-study-finish-close">확인 · 목록으로</button>
            ${!session.undone ? `<button class="btn btn-sm" id="btn-study-undo-sync">반영 취소</button>` : ""}
          </div>
        </div>
      `;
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
      inputHtml = `
        <div style="margin-bottom:6px;font-size:12px;color:var(--text-muted);font-weight:700;">내 답안 골자 · 핵심 수식 작성 (A 방식)</div>
        <textarea class="study-essay-editor" id="study-essay-input" placeholder="1) 개념 정의&#10;2) 지배 방정식 및 변수 정의&#10;3) 핵심 물리 메커니즘&#10;4) 비교·한계점...">${session.essayDraft || ""}</textarea>
        ${!session.revealRecall
          ? `<button class="btn btn-primary" id="btn-study-reveal" style="width:100%;height:42px;">작성 완료 → 모범 서브노트 대조 & 루브릭 채점</button>`
          : `
            <div class="study-recall-box">
              <div style="font-size:12px;color:var(--primary);font-weight:700;margin-bottom:4px;">모범 답안 핵심 골자</div>
              <div style="font-size:14.5px;line-height:1.65;white-space:pre-line;">${cur.answer}</div>
            </div>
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

    body.innerHTML = `
      <div class="study-player-top">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="badge badge-up">STEP 2 · 1:1 확인 드릴</span>
          <span class="badge badge-neutral">${typeLabel}</span>
          <strong>${session.title}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          ${parentUnit && Renderer ? `<button class="btn btn-sm" id="btn-study-toggle-notes">${session.showNotesDrawer ? "서브노트 접기" : "서브노트 전체 보기"}</button>` : ""}
          <span class="tabular" style="font-size:13px;color:var(--text-secondary);">${session.idx + 1} / ${session.queue.length}</span>
        </div>
      </div>
      <div class="pt-kpi-bar" style="height:8px;margin:10px 0 14px;"><div class="pt-kpi-fill" style="width:${pct}%;background:var(--trust-emerald);"></div></div>
      ${session.showNotesDrawer && parentUnit && Renderer ? `<div id="study-drawer-subnote" style="max-height:380px;overflow-y:auto;margin-bottom:14px;">${Renderer.renderSubnoteHtml(parentUnit, { clozeMode: false, highlightRef: cur.noteRef || "" })}</div>` : ""}
      <div class="study-question-text" style="white-space:pre-line;">${cur.q}</div>
      ${inputHtml}
      ${feedbackHtml}
    `;

    if (Renderer) {
      if ($("study-drawer-subnote")) Renderer.bindInteractions($("study-drawer-subnote"));
      if ($("study-noteref-mount")) Renderer.bindInteractions($("study-noteref-mount"));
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

        const st = ensureStudyState(state);
        if (isOk) {
          session.correctCnt++;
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

  function init(callbacks) {
    hooks = callbacks;

    if ($("btn-study-close-player")) {
      $("btn-study-close-player").addEventListener("click", () => {
        session = null;
        renderPlayer(hooks.getState());
      });
    }
    if ($("btn-study-wrong-review")) {
      $("btn-study-wrong-review").addEventListener("click", () => {
        startWrongReviewSession(hooks.getState());
      });
    }
    if ($("btn-study-add-q")) {
      $("btn-study-add-q").addEventListener("click", () => {
        const unitId = $("study-add-unit").value;
        const type = $("study-add-type").value;
        const q = $("study-add-q").value.trim();
        const ansRaw = $("study-add-ans").value.trim();
        const exp = $("study-add-exp").value.trim();
        if (!q || !ansRaw) return alert("문제와 정답(또는 키워드)을 입력하세요.");
        const state = hooks.getState();
        const st = ensureStudyState(state);
        st.customQuestions = st.customQuestions || [];
        st.customQuestions.push({
          id: "cq-" + Date.now(),
          unitId,
          type: type === "recall" ? "essay" : type,
          q,
          answer: type === "ox" ? (ansRaw.toUpperCase().startsWith("O") ? "O" : "X") : ansRaw,
          exp: exp || "사용자 추가 문항"
        });
        $("study-add-q").value = "";
        $("study-add-ans").value = "";
        $("study-add-exp").value = "";
        hooks.onMutate();
        render(state);
        alert("나만의 학습 문항이 추가되었습니다!");
      });
    }
  }

  return { init, render };
})();
