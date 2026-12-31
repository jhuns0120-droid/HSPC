/**
 * HSPC Corp. 학습 목표 궤도(Orbit) 판정 · AI(Antigravity) 연결 보강 Step 엔진
 * - 4중 무한 생성 방지 가드레일:
 *   1) 단원당 절대 상한 MAX_REMEDIAL_PER_UNIT = 2 (R1 집중 교정 -> R2 최종 검증)
 *   2) 궤도 진입 즉시 잠금 (ORBIT_LOCKED)
 *   3) 동일 취약 지문(weakFingerprint) 중복 생성 차단
 *   4) 상한 도달 시 무한 루프 대신 2회독 집중 복습 목록(priorityReviewUnits)으로 자동 이관
 * - 보강 Step R&D 반영 단위 상한 MAX_REMEDIAL_UNIT_WEIGHT = 2 (KPI 인플레이션 방지)
 */
window.HSPC = window.HSPC || {};

window.HSPC.StudyRemedial = (function () {
  const MAX_REMEDIAL_PER_UNIT = 2;
  const ORBIT_OBJ_ACC = 85;
  const ORBIT_OBJ_MAX_MISS = 1;
  const ORBIT_ESSAY_ACC = 80;
  const ORBIT_RUBRIC_MIN = 3.0;
  const MAX_REMEDIAL_UNIT_WEIGHT = 2;

  function getRootUnitId(unit) {
    if (!unit) return "";
    return unit.isRemedial && unit.parentUnitId ? String(unit.parentUnitId) : String(unit.id || "");
  }

  function findRootUnit(rootUnitId) {
    return (window.HSPC.STUDY_UNITS || []).find((u) => u.id === rootUnitId) || null;
  }

  function getRemedialStepsForRoot(studyState, rootUnitId) {
    const list = (studyState && Array.isArray(studyState.remedialSteps)) ? studyState.remedialSteps : [];
    return list.filter((s) => s.parentUnitId === rootUnitId);
  }

  function computeWeakFingerprint(missedDetails) {
    if (!Array.isArray(missedDetails) || !missedDetails.length) return "";
    const tokens = Array.from(new Set(
      missedDetails.map((m) => String(m.noteRef || m.id || "").trim()).filter(Boolean)
    )).sort();
    return tokens.join("|");
  }

  function evaluateOrbit(session, studyState) {
    const diag = session.diagnostics || { missedDetails: [], rubricScores: [], essayReviews: [] };
    const totalFirst = Math.max(1, session.totalFirstPass || 1);
    const firstPassAcc = Math.round((session.correctCnt / totalFirst) * 100);
    const missedDetails = Array.isArray(diag.missedDetails) ? diag.missedDetails : [];
    const rubricScores = Array.isArray(diag.rubricScores) ? diag.rubricScores : [];
    const isEssaySession = rubricScores.length > 0;
    const rubricAvg = isEssaySession
      ? Number((rubricScores.reduce((a, b) => a + b, 0) / rubricScores.length).toFixed(2))
      : 0;

    const passedOrbit = isEssaySession
      ? (firstPassAcc >= ORBIT_ESSAY_ACC && rubricAvg >= ORBIT_RUBRIC_MIN)
      : (firstPassAcc >= ORBIT_OBJ_ACC && missedDetails.length <= ORBIT_OBJ_MAX_MISS);

    const rootUnitId = getRootUnitId(session.unit) || (
      session.unitId && !session.unitId.startsWith("__") ? session.unitId : ""
    );
    const existing = rootUnitId ? getRemedialStepsForRoot(studyState, rootUnitId) : [];
    const existingCount = existing.length;
    const rootRec = (studyState && studyState.completedUnits && rootUnitId)
      ? (studyState.completedUnits[rootUnitId] || {})
      : {};
    const weakNoteRefs = Array.from(new Set(
      missedDetails.map((m) => String(m.noteRef || "")).filter(Boolean)
    ));
    const weakFingerprint = computeWeakFingerprint(missedDetails);
    const lastRem = existing.length ? existing[existing.length - 1] : null;
    const isDuplicateFingerprint = Boolean(
      weakFingerprint && lastRem && lastRem.weakFingerprint === weakFingerprint
    );

    if (!rootUnitId) {
      return {
        status: passedOrbit ? "ON_ORBIT" : "NO_ROOT",
        passedOrbit,
        canCreateRemedial: false,
        rootUnitId: "",
        firstPassAcc,
        rubricAvg,
        isEssaySession,
        missedDetails,
        weakNoteRefs,
        weakFingerprint,
        existingCount,
        maxCap: MAX_REMEDIAL_PER_UNIT,
        nextRound: 0,
        reason: passedOrbit ? "목표 궤도에 안착했습니다." : "개별 기출 세션은 오답 복습 뱅크에 자동 저장되었습니다."
      };
    }

    if (passedOrbit || rootRec.orbitLocked) {
      return {
        status: "ON_ORBIT",
        passedOrbit: true,
        canCreateRemedial: false,
        rootUnitId,
        firstPassAcc,
        rubricAvg,
        isEssaySession,
        missedDetails,
        weakNoteRefs,
        weakFingerprint,
        existingCount,
        maxCap: MAX_REMEDIAL_PER_UNIT,
        nextRound: 0,
        reason: `목표 궤도 기준(${isEssaySession ? `정답률 ${ORBIT_ESSAY_ACC}%↑ · 루브릭 ${ORBIT_RUBRIC_MIN}↑` : `정답률 ${ORBIT_OBJ_ACC}%↑ · 오답 ${ORBIT_OBJ_MAX_MISS}개↓`})을 충족하여 궤도 안착 완료(잠금)되었습니다.`
      };
    }

    if (existingCount >= MAX_REMEDIAL_PER_UNIT) {
      return {
        status: "CAP_REACHED",
        passedOrbit: false,
        canCreateRemedial: false,
        rootUnitId,
        firstPassAcc,
        rubricAvg,
        isEssaySession,
        missedDetails,
        weakNoteRefs,
        weakFingerprint,
        existingCount,
        maxCap: MAX_REMEDIAL_PER_UNIT,
        nextRound: MAX_REMEDIAL_PER_UNIT,
        reason: `보강 상한(${MAX_REMEDIAL_PER_UNIT}/${MAX_REMEDIAL_PER_UNIT}회)에 도달했습니다. 무한 매몰 방지를 위해 잔여 취약 항목을 2회독 집중 목록으로 이관하고 다음 진도를 해금합니다.`
      };
    }

    if (isDuplicateFingerprint) {
      return {
        status: "DUPLICATE_WEAK",
        passedOrbit: false,
        canCreateRemedial: false,
        rootUnitId,
        firstPassAcc,
        rubricAvg,
        isEssaySession,
        missedDetails,
        weakNoteRefs,
        weakFingerprint,
        existingCount,
        maxCap: MAX_REMEDIAL_PER_UNIT,
        nextRound: existingCount,
        reason: `직전 보강 Step(R${existingCount})과 동일한 취약 지문입니다. 새 Step을 중복 생성하지 않고 기존 보강 Step을 재학습하세요.`
      };
    }

    const nextRound = existingCount + 1;
    return {
      status: "BELOW_ORBIT",
      passedOrbit: false,
      canCreateRemedial: true,
      rootUnitId,
      firstPassAcc,
      rubricAvg,
      isEssaySession,
      missedDetails,
      weakNoteRefs,
      weakFingerprint,
      existingCount,
      maxCap: MAX_REMEDIAL_PER_UNIT,
      nextRound,
      reason: `목표 궤도 미달 (1차 정답률 ${firstPassAcc}%, 취약 ${missedDetails.length}문항). 부족한 개념만 핀셋 보강하는 R${nextRound}/${MAX_REMEDIAL_PER_UNIT} Step을 생성할 수 있습니다.`
    };
  }

  function buildAntigravityPrompt(rootUnit, evalRes, session) {
    const unitTitle = rootUnit ? rootUnit.title : (session.title || "학습 단원");
    const subject = rootUnit ? (rootUnit.subject || "헌법") : "헌법";
    const missedSummary = (evalRes.missedDetails || []).map((m, i) => {
      const rub = (m.missedRubrics && m.missedRubrics.length)
        ? `\n   - 미충족 루브릭: ${m.missedRubrics.join(" / ")}`
        : "";
      const draft = m.essayDraft
        ? `\n   - 내 서술 초안: ${String(m.essayDraft).slice(0, 260)}`
        : "";
      return `${i + 1}. [id:${m.id} | noteRef:${m.noteRef || "없음"}] ${m.q}\n   - 내 답: ${m.userAnswer} / 정답: ${m.correctAnswer}\n   - 기존 해설: ${m.exp || "-"}${rub}${draft}`;
    }).join("\n");

    const schemaExample = JSON.stringify({
      parentUnitId: evalRes.rootUnitId,
      remedialRound: evalRes.nextRound,
      title: `${unitTitle} · 보강 ${evalRes.nextRound}차`,
      subtitle: "취약 판례·개념 핀셋 교정",
      unitWeight: 2,
      topics: [
        {
          id: `t-rem-${evalRes.rootUnitId}-r${evalRes.nextRound}`,
          title: "1) 취약 개념 집중 보강",
          items: [
            {
              id: `ref-rem-${evalRes.rootUnitId}-1`,
              heading: "① 취약 조항·판례 정밀 비교",
              definition: "핵심 원리와 {{암기 키워드}} 정리",
              mechanisms: ["▶ 함정 포인트와 {{비교 기준}} 정리"],
              cases: [
                {
                  id: `cs-rem-${evalRes.rootUnitId}-1`,
                  caseNo: "헌재 사건번호 (선고일)",
                  title: "판례명",
                  holding: "합헌/위헌/불합치",
                  summary: "핵심 판시와 {{키워드}}"
                }
              ]
            }
          ]
        }
      ],
      questions: [
        {
          id: `q-rem-${evalRes.rootUnitId}-r${evalRes.nextRound}-1`,
          type: subject === "헌법" ? "ox" : "essay",
          noteRef: `ref-rem-${evalRes.rootUnitId}-1`,
          q: "보강 확인 문항 (반드시 위 topics에 포함된 내용만 출제)",
          answer: subject === "헌법" ? "X" : "핵심 답안 골자",
          exp: "정확한 근거 해설"
        }
      ]
    }, null, 2);

    return [
      `[HSPC 학습 보강 Step 생성 요청 — R${evalRes.nextRound}/${MAX_REMEDIAL_PER_UNIT}]`,
      `과목: ${subject} | 원본 단원: ${unitTitle} (${evalRes.rootUnitId})`,
      `진단 결과: 1차 정답률 ${evalRes.firstPassAcc}%${evalRes.isEssaySession ? ` | 루브릭 평균 ${evalRes.rubricAvg}/4.0` : ""} | 취약 noteRef: ${(evalRes.weakNoteRefs || []).join(", ") || "없음"}`,
      ``,
      `[취약 문항 및 오답 상세]`,
      missedSummary || "(상세 오답 없음)",
      ``,
      `[Antigravity 작성 지침]`,
      `1. 위 취약 개념·판례·함정 포인트만 핀셋으로 보강하는 새 Step JSON을 생성해 주세요.`,
      `2. Zero Out-of-Notes 원칙: 모든 questions의 noteRef가 topics 내부 item.id 또는 case.id를 정확히 가리키게 작성해 주세요.`,
      `3. 헌법은 casenote.kr 대조 확립 판례만 사용하고, 핵심 키워드는 {{...}} Cloze 마크업으로 감싸 주세요.`,
      `4. 문항 수는 4~6문항, unitWeight는 최대 ${MAX_REMEDIAL_UNIT_WEIGHT}단위로 제한해 주세요.`,
      `5. 아래 JSON 스키마 그대로 코드블록에 출력해 주시면 HSPC 앱에 바로 붙여넣어 등록합니다.`,
      ``,
      `[출력 전 3단계 자체 검수]`,
      `1) 지문 명확성: 모호한 조건·중의 표현·문맥 누락을 제거하고, 모든 문항이 단일하게 해석되도록 점검해 주세요.`,
      `2) 풀이·정답 타당성: 정답 근거(exp)에 논리 비약이 없는지 확인하고, OX 및 객관식 오답 선지 각각의 정오를 검증해 주세요.`,
      `3) 사실·법령·수식 정확성: 최신 판례·헌법 조문(조·항·호, 정족수, 기간)·물리 상수·수식 부호와 SI 단위를 재검토한 뒤 최종 JSON만 출력해 주세요.`,
      ``,
      "```json",
      schemaExample,
      "```"
    ].join("\n");
  }

  function buildOfflineRemedialStep(rootUnit, evalRes, studyState) {
    if (!rootUnit || !evalRes.canCreateRemedial) return null;
    const Renderer = window.HSPC.SubnoteRenderer;
    const round = evalRes.nextRound;
    const items = [];
    const seenIds = new Set();

    // 1. 취약 noteRef 원문 발췌
    (evalRes.weakNoteRefs || []).forEach((refId) => {
      if (!Renderer) return;
      const snip = Renderer.findNoteSnippetByRef(rootUnit, refId);
      if (snip && snip.item && !seenIds.has(snip.item.id)) {
        seenIds.add(snip.item.id);
        items.push(JSON.parse(JSON.stringify(snip.item)));
      }
    });

    if (!items.length && rootUnit.topics && rootUnit.topics[0] && rootUnit.topics[0].items && rootUnit.topics[0].items[0]) {
      items.push(JSON.parse(JSON.stringify(rootUnit.topics[0].items[0])));
    }

    // 2. 취약 문항 재구성 + 미풀이 연관 기출 보강
    const qs = (evalRes.missedDetails || []).map((m, idx) => ({
      id: `rem-${rootUnit.id}-r${round}-m${idx + 1}`,
      type: m.type || "ox",
      noteRef: m.noteRef || (items[0] ? items[0].id : ""),
      q: `[집중 교정] ${m.q}`,
      choices: m.choices || undefined,
      answer: m.correctAnswer,
      exp: m.exp || "취약 항목 집중 복습 문항입니다.",
      rubric: m.rubric || undefined
    }));

    // 미풀이 헌법/기상학 연관 기출 최대 3문항 추가
    const solvedConst = new Set((studyState && studyState.solvedConstIds) || []);
    const solvedPast = new Set((studyState && studyState.solvedPastIds) || []);
    if ((Array.isArray(rootUnit.constPastIds) || rootUnit.constDbFilter) && typeof window.HSPC.matchConstPastQuestions === "function") {
      const extras = window.HSPC.matchConstPastQuestions(rootUnit)
        .filter((it) => !solvedConst.has(it.id))
        .slice(0, 3);
      extras.forEach((it) => {
        qs.push(Object.assign({ isConstDb: true, noteRef: items[0] ? items[0].id : "" }, it));
      });
    } else if (rootUnit.pastDbFilter && Array.isArray(window.HSPC.METEOROLOGY_PAST_DB)) {
      const kws = (rootUnit.pastDbFilter.keywords || []).map((k) => k.toLowerCase());
      const extras = window.HSPC.METEOROLOGY_PAST_DB.filter((it) => {
        if (solvedPast.has(it.id)) return false;
        const hay = `${it.topic || ""} ${it.mid || ""} ${it.kw || ""}`.toLowerCase();
        return kws.length ? kws.some((k) => hay.includes(k)) : true;
      }).slice(0, 2);
      extras.forEach((it) => {
        qs.push({
          id: it.id,
          isPastDb: true,
          type: "essay",
          noteRef: items[0] ? items[0].id : "",
          q: `[보강 기출 · ${it.id}] ${it.topic}`,
          answer: (it.kw || "핵심 개념").replace(/\(키워드\)\s*/g, "• "),
          exp: `출제 단원: ${it.major} > ${it.mid}`
        });
      });
    }

    if (!qs.length) return null;

    return {
      id: `rem-${rootUnit.id}-r${round}-${Date.now().toString(36)}`,
      isRemedial: true,
      parentUnitId: rootUnit.id,
      remedialRound: round,
      weakFingerprint: evalRes.weakFingerprint,
      track: rootUnit.track,
      subject: rootUnit.subject || "헌법",
      docHeader: `[HSPC 보강 ${round}/${MAX_REMEDIAL_PER_UNIT}차 · 오프라인 자동 생성]`,
      chapterTitle: `■ [보강 ${round}차] ${rootUnit.title}`,
      title: `${rootUnit.title} · 보강 ${round}차`,
      subtitle: `1차 정답률 ${evalRes.firstPassAcc}% 취약 개념(${evalRes.missedDetails.length}건) 집중 교정`,
      unitWeight: Math.min(MAX_REMEDIAL_UNIT_WEIGHT, Math.max(1, Math.ceil(qs.length / 4))),
      planMatchKeywords: rootUnit.planMatchKeywords || [rootUnit.title],
      topics: [{
        id: `t-rem-${rootUnit.id}-r${round}`,
        title: `1) 취약 핵심 조항 · 판례 재정리 (${items.length}개 항목)`,
        items
      }],
      questions: qs,
      createdAt: new Date().toISOString()
    };
  }

  function validateAndNormalizeStep(rawText, studyState, fallbackRootId, fallbackFingerprint) {
    const cleaned = String(rawText || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    if (!cleaned) throw new Error("보강 Step JSON을 붙여넣어 주세요.");

    let parsed = null;
    try {
      parsed = JSON.parse(cleaned);
    } catch (err) {
      throw new Error("JSON 형식이 올바르지 않습니다: " + err.message);
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("JSON 최상위는 객체({ ... })여야 합니다.");
    }

    const parentUnitId = String(parsed.parentUnitId || fallbackRootId || "").trim();
    const rootUnit = findRootUnit(parentUnitId);
    if (!rootUnit) {
      throw new Error(`유효한 원본 단원(parentUnitId: "${parentUnitId}")을 찾을 수 없습니다.`);
    }

    // 4중 가드레일 서버급 재검증
    const rootRec = (studyState.completedUnits && studyState.completedUnits[parentUnitId]) || {};
    if (rootRec.orbitLocked) {
      throw new Error("이 단원은 이미 목표 궤도에 안착(잠금)되어 추가 보강 Step을 생성할 수 없습니다.");
    }
    const existing = getRemedialStepsForRoot(studyState, parentUnitId);
    if (existing.length >= MAX_REMEDIAL_PER_UNIT) {
      throw new Error(`보강 상한(${MAX_REMEDIAL_PER_UNIT}/${MAX_REMEDIAL_PER_UNIT}회)에 도달하여 더 이상 생성할 수 없습니다.`);
    }

    const qs = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (!qs.length) {
      throw new Error("보강 Step에는 최소 1개 이상의 확인 문항(questions)이 필요합니다.");
    }
    const round = existing.length + 1;
    const topics = Array.isArray(parsed.topics) ? parsed.topics : [];
    const safeWeight = Math.min(MAX_REMEDIAL_UNIT_WEIGHT, Math.max(1, Number(parsed.unitWeight) || 2));
    const fp = String(parsed.weakFingerprint || fallbackFingerprint || `ai-r${round}-${qs.length}`);

    if (existing.length && existing[existing.length - 1].weakFingerprint === fp) {
      throw new Error("직전 보강 Step과 동일한 취약 지문입니다. 중복 생성이 차단되었습니다.");
    }

    return {
      id: `rem-${parentUnitId}-r${round}-${Date.now().toString(36)}`,
      isRemedial: true,
      parentUnitId,
      remedialRound: round,
      weakFingerprint: fp,
      track: rootUnit.track,
      subject: String(parsed.subject || rootUnit.subject || "헌법"),
      docHeader: String(parsed.docHeader || `[HSPC AI 보강 ${round}/${MAX_REMEDIAL_PER_UNIT}차 · Antigravity]`),
      chapterTitle: String(parsed.chapterTitle || `■ [AI 보강 ${round}차] ${rootUnit.title}`),
      title: String(parsed.title || `${rootUnit.title} · AI 보강 ${round}차`),
      subtitle: String(parsed.subtitle || "Antigravity 취약점 핀셋 보강 Step"),
      unitWeight: safeWeight,
      planMatchKeywords: rootUnit.planMatchKeywords || [rootUnit.title],
      topics,
      questions: qs.map((q, i) => ({
        id: String(q.id || `q-rem-${parentUnitId}-r${round}-${i + 1}`),
        type: String(q.type || "ox"),
        noteRef: q.noteRef ? String(q.noteRef) : "",
        q: String(q.q || ""),
        choices: Array.isArray(q.choices) ? q.choices.map(String) : undefined,
        answer: q.type === "mcq" ? Number(q.answer) : String(q.answer || ""),
        exp: String(q.exp || ""),
        rubric: Array.isArray(q.rubric) ? q.rubric.map(String) : undefined
      })),
      createdAt: new Date().toISOString()
    };
  }

  function registerRemedialStep(studyState, stepObj) {
    studyState.remedialSteps = Array.isArray(studyState.remedialSteps) ? studyState.remedialSteps : [];
    studyState.remedialSteps.push(stepObj);
    return stepObj;
  }

  function graduateToPriorityReview(studyState, rootUnitId, evalRes) {
    if (!rootUnitId) return;
    studyState.priorityReviewUnits = studyState.priorityReviewUnits || {};
    studyState.priorityReviewUnits[rootUnitId] = {
      graduatedAt: window.HSPC.getTodayLocalStr(),
      weakNoteRefs: evalRes.weakNoteRefs || [],
      lastAcc: evalRes.firstPassAcc,
      reason: "보강 2회 상한 도달 · 2회독 집중 복습 이관"
    };
  }

  return {
    MAX_REMEDIAL_PER_UNIT,
    MAX_REMEDIAL_UNIT_WEIGHT,
    getRootUnitId,
    findRootUnit,
    getRemedialStepsForRoot,
    evaluateOrbit,
    buildAntigravityPrompt,
    buildOfflineRemedialStep,
    validateAndNormalizeStep,
    registerRemedialStep,
    graduateToPriorityReview
  };
})();
