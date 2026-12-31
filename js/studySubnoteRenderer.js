/**
 * HSPC Corp. 5급 공채 고밀도 서브노트 렌더러 (v10.3.0 소프트 크림슨 에디토리얼)
 * - KaTeX 수식 · Cloze 암기 모드 · 복수 표 · 각주 유도/증명 · 검수 기출 배지 · 헌법 판례 카드 100% 유지
 * - 에디토리얼 헤더(대형 단원번호 + 1px 구분선 + 학습 목표 콜아웃) · 번호형 섹션 · 수식 강조 박스(좌 수식 / 우 ← 변수 주석)
 * - 실수하기 쉬운 부분(× 강조) · 2열 수평선 비교표 · 하단 핵심 확인 사항 앵커 박스
 * - 반응형 사이드 레일(PC >= 1024px 우측 고정 / 모바일 < 1024px 인라인 접이식 <details>) · 단원별 메모(localStorage 자동 저장)
 * - @media print 전용 모눈 메모 여백
 */
window.HSPC = window.HSPC || {};

window.HSPC.SubnoteRenderer = (function () {
  const MEMO_STORAGE_KEY = "hspc_subnote_memo_v1";
  const TRACK_LABEL_MAP = {
    const_r1: "헌법",
    dyn: "기상역학",
    fcst: "일기분석및예보법",
    phys: "물리기상학",
    psat: "PSAT"
  };

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadMemoMap() {
    try {
      const raw = window.localStorage.getItem(MEMO_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function loadUnitMemo(unitId) {
    if (!unitId) return "";
    const map = loadMemoMap();
    return typeof map[unitId] === "string" ? map[unitId] : "";
  }

  function saveUnitMemo(unitId, text) {
    if (!unitId) return false;
    try {
      const map = loadMemoMap();
      const val = String(text || "");
      if (val) {
        map[unitId] = val;
      } else {
        delete map[unitId];
      }
      window.localStorage.setItem(MEMO_STORAGE_KEY, JSON.stringify(map));
      return true;
    } catch (_) {
      return false;
    }
  }

  function formatPlainAnnotations(segment) {
    if (!segment) return "";
    let out = segment.replace(/(\(\s*←[^)<\n]*\))/g, '<span class="sn-note-anno">$1</span>');
    out = out.replace(/(?<!<span class="sn-note-anno">\()(←[^<\n)]*)/g, (m, p1, offset, full) => {
      const before = full.slice(Math.max(0, offset - 30), offset);
      if (before.endsWith('<span class="sn-note-anno">') || before.endsWith('<span class="sn-note-anno">(')) return m;
      return `<span class="sn-note-anno">${p1}</span>`;
    });
    // 숫자 곱셈(예: 2×3)을 제외한 단독 × 기호만 오답/함정 강조 색상으로 표시
    out = out.replace(/(\d\s*)?×(\s*\d)?/g, (match, preDigit, postDigit) => {
      if (preDigit && postDigit) return match;
      return `${preDigit || ""}<span class="sn-trap-mark">×</span>${postDigit || ""}`;
    });
    return out;
  }

  // {{핵심어}} 마크업을 Cloze 스팬으로 변환 + LaTeX/HTML 태그 외 구간 보조 주석(←)·함정(×) 강조
  function formatRichEditorialText(raw, clozeOn) {
    const safe = escHtml(raw);
    const withCloze = safe.replace(/\{\{([^}]+)\}\}/g, (_, inner) => {
      if (!clozeOn) return inner;
      return `<span class="sn-cloze" tabindex="0" title="클릭하여 확인">${inner}</span>`;
    });
    const tokenRe = /(<[^>]+>|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g;
    const parts = withCloze.split(tokenRe);
    return parts.map((part, idx) => {
      if (idx % 2 === 1) return part;
      return formatPlainAnnotations(part);
    }).join("");
  }

  function getHoldingBadgeClass(holding) {
    const h = String(holding || "");
    if (h.includes("위헌") || h.includes("불합치") || h.includes("한정위헌")) return "sn-hold-unconst";
    if (h.includes("합헌") || h.includes("기각") || h.includes("각하")) return "sn-hold-const";
    if (h.includes("인정") || h.includes("인용") || h.includes("성립")) return "sn-hold-allow";
    return "sn-hold-neutral";
  }

  function getExamBadgeClass(grade) {
    const g = String(grade || "");
    if (g.includes("5급")) return "is-g5";
    if (g.includes("임용")) return "is-im";
    if (g.includes("7급")) return "is-g7";
    return "is-g9";
  }

  function parseUnitHeaderMeta(subnote) {
    const rawTitle = String(subnote.title || subnote.chapterTitle || "").replace(/^■\s*/, "").trim();
    const m = rawTitle.match(/^(\d+(?:\.\d+)?)\s+(.*)$/);
    let unitNumber = "";
    let cleanTitle = rawTitle;
    if (m) {
      unitNumber = m[1];
      cleanTitle = m[2].trim() || rawTitle;
    } else if (subnote.isRemedial) {
      unitNumber = `R${subnote.remedialRound || 1}`;
    }

    const subjectLabel = String(subnote.subject || TRACK_LABEL_MAP[subnote.track] || "학습").trim();
    let sectionKicker = "";
    if (subnote.partLabel) {
      sectionKicker = String(subnote.partLabel).trim();
    } else if (subnote.chapterTitle) {
      const chRaw = String(subnote.chapterTitle).replace(/^■\s*/, "").trim();
      const dashIdx = chRaw.indexOf("—");
      if (dashIdx > 0) sectionKicker = chRaw.slice(0, dashIdx).trim();
    }
    if (!sectionKicker && subnote.docHeader) {
      sectionKicker = String(subnote.docHeader).replace(/^\[|\]$/g, "").trim();
    }
    return { unitNumber, cleanTitle, subjectLabel, sectionKicker };
  }

  function cleanTopicHeading(title) {
    return String(title || "").replace(/^\d+\)\s*/, "").trim() || String(title || "");
  }

  function collectRelatedPastExams(subnote) {
    const out = [];
    const seen = new Set();
    const pushExam = (ex) => {
      if (!ex || typeof ex !== "object") return;
      const key = ex.examId || `${ex.grade || ""}|${ex.year || ""}|${ex.label || ""}`;
      if (!key || seen.has(key)) return;
      seen.add(key);
      out.push(ex);
    };
    (subnote.pastExams || []).forEach(pushExam);
    (subnote.topics || []).forEach((t) => {
      (t.pastExams || []).forEach(pushExam);
      (t.items || []).forEach((it) => {
        (it.pastExams || []).forEach(pushExam);
      });
    });

    if (!out.length && Array.isArray(subnote.constPastIds) && subnote.constPastIds.length) {
      subnote.constPastIds.forEach((cid) => {
        const s = String(cid || "").trim();
        const cm = s.match(/^c(\d{2})-(\d+)$/i);
        const yr = cm ? `'${cm[1]}` : "";
        const num = cm ? `#${cm[2]}` : s;
        pushExam({ grade: "5급", year: yr, label: num, examId: s });
      });
    }
    return out;
  }

  function findPrerequisiteUnits(subnote) {
    const allUnits = Array.isArray(window.HSPC.STUDY_UNITS) ? window.HSPC.STUDY_UNITS : [];
    if (!allUnits.length) return [];
    if (subnote.isRemedial && subnote.parentUnitId) {
      const parent = allUnits.find((u) => u && u.id === subnote.parentUnitId);
      return parent ? [{ id: parent.id, title: parent.title || parent.id }] : [];
    }
    const sameTrack = allUnits.filter((u) => u && u.track === subnote.track);
    const idx = sameTrack.findIndex((u) => u.id === subnote.id);
    if (idx <= 0) return [];
    return sameTrack.slice(Math.max(0, idx - 2), idx).map((u) => ({
      id: u.id,
      title: u.title || u.id
    }));
  }

  function truncatePlain(str, maxLen) {
    const s = String(str || "").replace(/\{\{([^}]+)\}\}/g, "$1").replace(/\s+/g, " ").trim();
    if (s.length <= maxLen) return s;
    return `${s.slice(0, maxLen - 1).trim()}…`;
  }

  function buildKeyChecklist(subnote) {
    const items = [];
    const seen = new Set();
    const add = (txt) => {
      const cleaned = truncatePlain(txt, 110);
      if (!cleaned || seen.has(cleaned)) return;
      seen.add(cleaned);
      items.push(cleaned);
    };

    const topics = subnote.topics || [];
    for (const t of topics) {
      for (const it of (t.items || [])) {
        if (Array.isArray(it.limitations) && it.limitations.length) {
          add(it.limitations[0]);
          if (items.length >= 3) break;
        }
      }
      if (items.length >= 3) break;
    }

    if (items.length < 3) {
      for (const t of topics) {
        add(`${cleanTopicHeading(t.title)} 핵심 개념·조건 구분`);
        if (items.length >= 4) break;
      }
    }

    const qCount = Array.isArray(subnote.questions) ? subnote.questions.length : 0;
    if (qCount > 0 && items.length < 5) {
      add(`확인 드릴 ${qCount}문항으로 개념·수식·함정 정합성 점검`);
    }

    return items.slice(0, 5);
  }

  function renderExamBadgesHtml(pastExams, labelText) {
    if (!Array.isArray(pastExams) || !pastExams.length) return "";
    const lbl = labelText === null ? "" : `<span class="sn-exam-strip-lbl">${escHtml(labelText || "연관 기출")}</span>`;
    return `
      <div class="sn-exam-strip">
        ${lbl}
        ${pastExams.map((ex) => {
          const cls = getExamBadgeClass(ex.grade);
          const tag = `${escHtml(ex.grade || "기출")} ${escHtml(ex.year || "")}`.trim();
          const titleAttr = ex.label ? ` title="${escHtml(ex.label)}"` : "";
          const dataAttr = ex.examId ? ` data-sn-exam-id="${escHtml(ex.examId)}"` : "";
          const lblTxt = ex.label ? ` · ${escHtml(ex.label)}` : "";
          return `<button type="button" class="sn-exam-badge ${cls}"${dataAttr}${titleAttr}>${tag}${lblTxt}</button>`;
        }).join("")}
      </div>`;
  }

  function renderSingleTableHtml(tbl, clozeOn, defaultLabel) {
    if (!tbl || !Array.isArray(tbl.headers)) return "";
    const titleTxt = tbl.title || tbl.caption || "";
    const lbl = titleTxt ? `${defaultLabel} — ${escHtml(titleTxt)}` : defaultLabel;
    const isTwoCol = tbl.headers.length === 2;
    return `
      <div class="sn-block">
        <div class="sn-block-lbl">${lbl}</div>
        <div class="sn-table-wrap">
          <table class="sn-table${isTwoCol ? " is-2col" : ""}">
            <thead>
              <tr>${tbl.headers.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr>
            </thead>
            <tbody>
              ${(tbl.rows || []).map((row) => `
                <tr>${row.map((cell) => `<td>${formatRichEditorialText(cell, clozeOn)}</td>`).join("")}</tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderDerivationsHtml(derivations, clozeOn) {
    if (!Array.isArray(derivations) || !derivations.length) return "";
    return `
      <div class="sn-block">
        <div class="sn-block-lbl">각주 유도 · 증명 (Step-by-Step)</div>
        <div class="sn-deriv-list">
          ${derivations.map((dv, idx) => `
            <details class="sn-deriv-box">
              <summary class="sn-deriv-summary">
                <span class="sn-deriv-num tabular">${escHtml(dv.num || `(${idx + 1})`)}</span>
                <span class="sn-deriv-title">${escHtml(dv.title || "상세 수식 유도")}</span>
                <span class="sn-deriv-hint">펼치기/접기</span>
              </summary>
              <div class="sn-deriv-body">
                ${(dv.steps || []).map((st) => `
                  <div class="sn-deriv-step">${formatRichEditorialText(st, clozeOn)}</div>
                `).join("")}
                ${dv.note ? `<div class="sn-deriv-note"><strong>핵심 결론:</strong> ${formatRichEditorialText(dv.note, clozeOn)}</div>` : ""}
              </div>
            </details>`).join("")}
        </div>
      </div>`;
  }

  function renderItemHtml(item, clozeOn, highlightRef) {
    const isHl = highlightRef && item.id === highlightRef;
    const parts = [];

    if (Array.isArray(item.pastExams) && item.pastExams.length) {
      parts.push(renderExamBadgesHtml(item.pastExams, "검증 기출"));
    }

    if (item.definition) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">(1) 개념 및 정의</div>
          <div class="sn-block-body">${formatRichEditorialText(item.definition, clozeOn)}</div>
        </div>`);
    }

    if (Array.isArray(item.statutes) && item.statutes.length) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">관련 헌법 조문</div>
          <div class="sn-statute-list">
            ${item.statutes.map((st) => `
              <div class="sn-statute-box">
                <span class="sn-statute-art">${escHtml(st.article)}</span>
                <span class="sn-statute-txt">${formatRichEditorialText(st.text, clozeOn)}</span>
              </div>`).join("")}
          </div>
        </div>`);
    }

    if (Array.isArray(item.equations) && item.equations.length) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">(2) 핵심 수식 · 관계식</div>
          ${item.equations.map((eq) => {
            const hasVars = Boolean(eq.variables);
            return `
              <div class="sn-eq-box${hasVars ? " has-vars" : ""}${clozeOn ? " is-cloze-eq" : ""}" ${clozeOn ? 'tabindex="0" title="클릭하여 수식 확인"' : ""}>
                <div class="sn-eq-grid">
                  <div class="sn-eq-math">$$${eq.latex}$$</div>
                  ${hasVars ? `<div class="sn-eq-vars"><span class="sn-eq-vars-arrow" aria-hidden="true">←</span><span>${formatRichEditorialText(eq.variables, clozeOn)}</span></div>` : ""}
                </div>
              </div>`;
          }).join("")}
        </div>`);
    }

    if (Array.isArray(item.mechanisms) && item.mechanisms.length) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">(3) 핵심 메커니즘 및 특징</div>
          <ul class="sn-mech-list">
            ${item.mechanisms.map((m) => `<li>${formatRichEditorialText(m, clozeOn)}</li>`).join("")}
          </ul>
        </div>`);
    }

    if (Array.isArray(item.tables) && item.tables.length) {
      item.tables.forEach((tbl) => {
        parts.push(renderSingleTableHtml(tbl, clozeOn, "(4) 비교 · 정리표"));
      });
    }

    if (item.comparisonTable && Array.isArray(item.comparisonTable.headers)) {
      parts.push(renderSingleTableHtml(item.comparisonTable, clozeOn, "(4) 비교 정리"));
    }

    if (Array.isArray(item.derivations) && item.derivations.length) {
      parts.push(renderDerivationsHtml(item.derivations, clozeOn));
    }

    if (Array.isArray(item.limitations) && item.limitations.length) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl is-mistake">실수하기 쉬운 부분</div>
          <div class="sn-mistake-box">
            <ul class="sn-mech-list is-limit">
              ${item.limitations.map((l) => `<li><span class="sn-trap-mark sn-limit-icon" aria-hidden="true">×</span><span class="sn-limit-text">${formatRichEditorialText(l, clozeOn)}</span></li>`).join("")}
            </ul>
          </div>
        </div>`);
    }

    if (Array.isArray(item.cases) && item.cases.length) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">핵심 판례 정리 (${item.cases.length}선)</div>
          <div class="sn-case-list">
            ${item.cases.map((cs) => {
              const bCls = getHoldingBadgeClass(cs.holding);
              const holdHtml = clozeOn
                ? `<span class="sn-cloze sn-hold-badge ${bCls}" tabindex="0" title="클릭하여 결론 확인">${escHtml(cs.holding)}</span>`
                : `<span class="sn-hold-badge ${bCls}">${escHtml(cs.holding)}</span>`;
              const caseHl = highlightRef && cs.id && cs.id === highlightRef;
              return `
                <div class="sn-case-card ${caseHl ? "is-highlight" : ""}" data-note-ref="${escHtml(cs.id || "")}">
                  <div class="sn-case-head">
                    <span class="sn-case-title">${escHtml(cs.title)}</span>
                    ${holdHtml}
                  </div>
                  ${cs.caseNo ? `<div class="sn-case-no">${escHtml(cs.caseNo)}</div>` : ""}
                  <div class="sn-case-body">${formatRichEditorialText(cs.summary, clozeOn)}</div>
                </div>`;
            }).join("")}
          </div>
        </div>`);
    }

    return `
      <article class="sn-item-card ${isHl ? "is-highlight" : ""}" data-note-ref="${escHtml(item.id || "")}">
        <h4 class="sn-item-heading">${escHtml(item.heading)}</h4>
        ${parts.join("")}
      </article>`;
  }

  function renderSideRailHtml(subnote) {
    const relatedExams = collectRelatedPastExams(subnote);
    const prereqs = findPrerequisiteUnits(subnote);
    const memoVal = loadUnitMemo(subnote.id || "");
    const statusTxt = memoVal ? "저장된 메모" : "자동 저장";

    return `
      <aside class="sn-side-rail" aria-label="다시 보기 및 단원 메모">
        <details class="sn-side-details" data-sn-side-details>
          <summary class="sn-side-summary">
            <span class="sn-side-summary-title">다시 보기 · 단원 메모</span>
            <span class="sn-side-summary-hint">펼치기/접기</span>
          </summary>
          <div class="sn-side-body">
            <div class="sn-side-card">
              <div class="sn-side-card-title">다시 보기</div>
              ${relatedExams.length
                ? `<div class="sn-side-sub-lbl">연관 기출 (${relatedExams.length})</div>
                   <div class="sn-side-badges">${renderExamBadgesHtml(relatedExams.slice(0, 14), null)}</div>`
                : `<div class="sn-side-empty">연결된 기출 배지가 없습니다.</div>`}
              ${prereqs.length
                ? `<div class="sn-side-sub-lbl" style="margin-top:10px;">선행 단원</div>
                   <div class="sn-prereq-list">
                     ${prereqs.map((p) => `<button type="button" class="sn-prereq-link" data-sn-unit-id="${escHtml(p.id)}">← ${escHtml(p.title)}</button>`).join("")}
                   </div>`
                : ""}
            </div>
            <div class="sn-side-card">
              <div class="sn-side-card-head">
                <span class="sn-side-card-title">단원 메모</span>
                <span class="sn-memo-status" data-sn-memo-status>${statusTxt}</span>
              </div>
              <textarea
                class="sn-memo-input"
                data-sn-memo-unit="${escHtml(subnote.id || "")}"
                rows="5"
                placeholder="핵심 암기·오답 메모 (자동 저장)"
              >${escHtml(memoVal)}</textarea>
            </div>
          </div>
        </details>
      </aside>`;
  }

  function renderSubnoteHtml(subnote, opts) {
    const options = opts || {};
    const clozeOn = !!options.clozeMode;
    const highlightRef = options.highlightRef || "";
    const compact = !!options.compact;
    const topics = subnote.topics || [];
    const meta = parseUnitHeaderMeta(subnote);
    const checklist = buildKeyChecklist(subnote);
    const derivCount = topics.reduce(
      (sum, t) => sum + (t.items || []).reduce((s2, it) => s2 + (Array.isArray(it.derivations) ? it.derivations.length : 0), 0),
      0
    );

    const headerHtml = `
      <header class="sn-ed-header">
        <div class="sn-ed-meta-row">
          <span class="sn-ed-subject">${escHtml(meta.subjectLabel)}</span>
          ${meta.sectionKicker ? `<span class="sn-ed-chapter-kicker">${escHtml(meta.sectionKicker)}</span>` : ""}
        </div>
        <div class="sn-ed-title-row">
          ${meta.unitNumber ? `<span class="sn-ed-unit-num tabular">${escHtml(meta.unitNumber)}</span>` : ""}
          <h2 class="sn-chapter-title">${escHtml(meta.cleanTitle)}</h2>
        </div>
        ${!compact && Array.isArray(subnote.pastExams) && subnote.pastExams.length ? renderExamBadgesHtml(subnote.pastExams, "검증 기출") : ""}
      </header>
      ${subnote.subtitle ? `
        <div class="sn-goal-box">
          <div class="sn-goal-lbl">학습 목표</div>
          <div class="sn-chapter-sub sn-goal-body">${escHtml(subnote.subtitle)}</div>
        </div>` : ""}`;

    const tocHtml = (topics.length > 1 || derivCount > 0)
      ? `<nav class="sn-toc" aria-label="단원 목차">
           ${topics.length > 1 ? `<span class="sn-toc-lbl">목차</span>` : ""}
           ${topics.length > 1 ? topics.map((t, ti) => `<button type="button" class="sn-toc-btn" data-sn-jump="sn-topic-${ti}"><span class="tabular">${ti + 1}.</span> ${escHtml(cleanTopicHeading(t.title))}</button>`).join("") : ""}
           ${derivCount > 0 ? `<button type="button" class="sn-toc-btn sn-deriv-toggle-all" data-sn-toggle-derivs="open">유도 전체 펼치기 (${derivCount})</button>` : ""}
         </nav>`
      : "";

    const bodyHtml = topics.map((t, ti) => `
      <section class="sn-topic-sec" id="sn-topic-${ti}">
        <h3 class="sn-topic-title">
          <span class="sn-sec-num tabular">${ti + 1}</span>
          <span class="sn-sec-title-text">${escHtml(cleanTopicHeading(t.title))}</span>
        </h3>
        ${Array.isArray(t.pastExams) && t.pastExams.length ? renderExamBadgesHtml(t.pastExams, "검증 기출") : ""}
        <div class="sn-items-stack">
          ${(t.items || []).map((it) => renderItemHtml(it, clozeOn, highlightRef)).join("")}
        </div>
      </section>
    `).join("");

    const anchorHtml = checklist.length
      ? `<section class="sn-anchor-box">
           <div class="sn-anchor-title">핵심 확인 사항</div>
           <ul class="sn-anchor-list">
             ${checklist.map((line) => `<li>${escHtml(line)}</li>`).join("")}
           </ul>
         </section>`
      : "";

    const sideRailHtml = compact ? "" : renderSideRailHtml(subnote);
    const printMemoHtml = compact
      ? ""
      : `<section class="sn-print-memo-grid" aria-hidden="true">
           <div class="sn-print-memo-title">필기 · 모눈 메모</div>
           <div class="sn-print-grid-canvas"></div>
         </section>`;

    return `
      <div class="sn-doc-wrap${compact ? " is-compact" : ""}">
        ${headerHtml}
        <div class="sn-editorial-layout${compact ? " is-compact" : ""}">
          <div class="sn-main-col">
            ${tocHtml}
            <div class="sn-topics-wrap">${bodyHtml}</div>
            ${anchorHtml}
          </div>
          ${sideRailHtml}
        </div>
        ${printMemoHtml}
      </div>`;
  }

  function renderMathSafe(el) {
    if (!el || typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    } catch (_) {
      // KaTeX offline fallback: show raw LaTeX cleanly
    }
  }

  function bindInteractions(containerEl, opts) {
    if (!containerEl) return;
    const options = opts || {};

    // PC(>= 1024px)에서는 사이드 레일 기본 펼침, 모바일은 접힘 유지
    const isDesktop = typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1024px)").matches;
    containerEl.querySelectorAll("[data-sn-side-details]").forEach((det) => {
      det.open = isDesktop;
    });

    // Cloze 클릭 시 개별 공개/다시 가리기
    containerEl.querySelectorAll(".sn-cloze").forEach((el) => {
      el.addEventListener("click", () => el.classList.toggle("is-revealed"));
    });
    containerEl.querySelectorAll(".sn-eq-box.is-cloze-eq").forEach((el) => {
      el.addEventListener("click", () => el.classList.toggle("is-revealed"));
    });

    // 목차 점프
    containerEl.querySelectorAll("[data-sn-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = containerEl.querySelector("#" + btn.dataset.snJump);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // 유도 박스 전체 펼치기/접기 토글
    containerEl.querySelectorAll("[data-sn-toggle-derivs]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const boxes = Array.from(containerEl.querySelectorAll(".sn-deriv-box"));
        const wantOpen = btn.dataset.snToggleDerivs === "open";
        boxes.forEach((b) => { b.open = wantOpen; });
        btn.dataset.snToggleDerivs = wantOpen ? "close" : "open";
        btn.textContent = wantOpen ? `유도 전체 접기 (${boxes.length})` : `유도 전체 펼치기 (${boxes.length})`;
        if (wantOpen) renderMathSafe(containerEl);
      });
    });

    // 개별 details 토글 시 KaTeX 안전 보정
    containerEl.querySelectorAll(".sn-deriv-box").forEach((det) => {
      det.addEventListener("toggle", () => {
        if (det.open) renderMathSafe(det);
      });
    });

    // 검수 기출 배지 클릭 → 해당 기출 드릴 바로 진입
    if (typeof options.onExamBadgeClick === "function") {
      containerEl.querySelectorAll("[data-sn-exam-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          options.onExamBadgeClick(btn.dataset.snExamId);
        });
      });
    }

    // 선행 단원 링크 클릭 → 해당 단원 서브노트 이동
    if (typeof options.onUnitLinkClick === "function") {
      containerEl.querySelectorAll("[data-sn-unit-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          options.onUnitLinkClick(btn.dataset.snUnitId);
        });
      });
    }

    // 단원별 메모 localStorage 자동 저장
    containerEl.querySelectorAll("[data-sn-memo-unit]").forEach((ta) => {
      ta.addEventListener("input", () => {
        const uid = ta.dataset.snMemoUnit;
        const ok = saveUnitMemo(uid, ta.value);
        const card = ta.closest(".sn-side-card");
        const statusEl = card ? card.querySelector("[data-sn-memo-status]") : null;
        if (statusEl) {
          if (ok) {
            const now = new Date();
            const hh = String(now.getHours()).padStart(2, "0");
            const mm = String(now.getMinutes()).padStart(2, "0");
            statusEl.textContent = `저장됨 · ${hh}:${mm}`;
          } else {
            statusEl.textContent = "저장 실패";
          }
        }
      });
    });

    // KaTeX 수식 자동 렌더링
    renderMathSafe(containerEl);
  }

  function findNoteSnippetByRef(subnote, refId) {
    if (!subnote || !refId) return null;
    for (const t of (subnote.topics || [])) {
      for (const it of (t.items || [])) {
        if (it.id === refId) {
          return { topicTitle: t.title, item: it, matchedCase: null };
        }
        const cs = (it.cases || []).find((c) => c.id === refId);
        if (cs) {
          return { topicTitle: t.title, item: it, matchedCase: cs };
        }
      }
    }
    return null;
  }

  return {
    renderSubnoteHtml,
    renderItemHtml,
    bindInteractions,
    findNoteSnippetByRef,
    renderMathSafe
  };
})();
