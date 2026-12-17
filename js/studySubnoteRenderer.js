/**
 * HSPC Corp. 5급 공채 고밀도 서브노트 렌더러 (KaTeX 수식 · 위계 · 복수 표 · 각주 증명/유도 박스 · 검수 기출 배지 · 헌법 판례 카드 · Cloze 암기 모드)
 * 규격: ■ 대단원 → 1) 소주제 → ① 세부개념 → (1) 개념/정의 · (2) 지배방정식($$...$$)+변수 · (3) 메커니즘 ▶ · (4) 복수 표/비교 · 각주 증명 박스 · 한계점
 */
window.HSPC = window.HSPC || {};

window.HSPC.SubnoteRenderer = (function () {
  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // {{핵심어}} 마크업을 Cloze 스팬으로 변환 (암기 모드 OFF 시에는 강조 박스 없이 일반 텍스트로 깔끔하게 표시)
  function formatClozeText(raw, clozeOn) {
    const safe = escHtml(raw);
    return safe.replace(/\{\{([^}]+)\}\}/g, (_, inner) => {
      if (!clozeOn) return inner;
      return `<span class="sn-cloze" tabindex="0" title="클릭하여 확인">${inner}</span>`;
    });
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

  function renderExamBadgesHtml(pastExams) {
    if (!Array.isArray(pastExams) || !pastExams.length) return "";
    return `
      <div class="sn-exam-strip">
        <span class="sn-exam-strip-lbl">검증 기출</span>
        ${pastExams.map((ex) => {
          const cls = getExamBadgeClass(ex.grade);
          const tag = `${escHtml(ex.grade)} ${escHtml(ex.year || "")}`.trim();
          const titleAttr = ex.label ? ` title="${escHtml(ex.label)}"` : "";
          const dataAttr = ex.examId ? ` data-sn-exam-id="${escHtml(ex.examId)}"` : "";
          return `<button type="button" class="sn-exam-badge ${cls}"${dataAttr}${titleAttr}>${tag}${ex.label ? ` · ${escHtml(ex.label)}` : ""}</button>`;
        }).join("")}
      </div>`;
  }

  function renderSingleTableHtml(tbl, clozeOn, defaultLabel) {
    if (!tbl || !Array.isArray(tbl.headers)) return "";
    const titleTxt = tbl.title || tbl.caption || "";
    const lbl = titleTxt ? `${defaultLabel} — ${escHtml(titleTxt)}` : defaultLabel;
    return `
      <div class="sn-block">
        <div class="sn-block-lbl">${lbl}</div>
        <div class="sn-table-wrap">
          <table class="sn-table">
            <thead>
              <tr>${tbl.headers.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr>
            </thead>
            <tbody>
              ${(tbl.rows || []).map((row) => `
                <tr>${row.map((cell) => `<td>${formatClozeText(cell, clozeOn)}</td>`).join("")}</tr>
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
                <span class="sn-deriv-num">${escHtml(dv.num || `(${idx + 1})`)}</span>
                <span class="sn-deriv-title">${escHtml(dv.title || "상세 수식 유도")}</span>
                <span class="sn-deriv-hint">펼치기/접기</span>
              </summary>
              <div class="sn-deriv-body">
                ${(dv.steps || []).map((st) => `
                  <div class="sn-deriv-step">${formatClozeText(st, clozeOn)}</div>
                `).join("")}
                ${dv.note ? `<div class="sn-deriv-note"><strong>핵심 결론:</strong> ${formatClozeText(dv.note, clozeOn)}</div>` : ""}
              </div>
            </details>`).join("")}
        </div>
      </div>`;
  }

  function renderItemHtml(item, clozeOn, highlightRef) {
    const isHl = highlightRef && item.id === highlightRef;
    const parts = [];

    if (Array.isArray(item.pastExams) && item.pastExams.length) {
      parts.push(renderExamBadgesHtml(item.pastExams));
    }

    if (item.definition) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">(1) 개념 및 정의</div>
          <div class="sn-block-body">${formatClozeText(item.definition, clozeOn)}</div>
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
                <span class="sn-statute-txt">${formatClozeText(st.text, clozeOn)}</span>
              </div>`).join("")}
          </div>
        </div>`);
    }

    if (Array.isArray(item.equations) && item.equations.length) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">(2) 지배 방정식 / 관계식</div>
          ${item.equations.map((eq) => `
            <div class="sn-eq-box ${clozeOn ? "is-cloze-eq" : ""}" ${clozeOn ? 'tabindex="0" title="클릭하여 수식 확인"' : ""}>
              <div class="sn-eq-math">$$${eq.latex}$$</div>
              ${eq.variables ? `<div class="sn-eq-vars"><strong>변수 정의:</strong> ${formatClozeText(eq.variables, clozeOn)}</div>` : ""}
            </div>`).join("")}
        </div>`);
    }

    if (Array.isArray(item.mechanisms) && item.mechanisms.length) {
      parts.push(`
        <div class="sn-block">
          <div class="sn-block-lbl">(3) 핵심 메커니즘 및 특징</div>
          <ul class="sn-mech-list">
            ${item.mechanisms.map((m) => `<li>${formatClozeText(m, clozeOn)}</li>`).join("")}
          </ul>
        </div>`);
    }

    if (Array.isArray(item.tables) && item.tables.length) {
      item.tables.forEach((tbl) => {
        parts.push(renderSingleTableHtml(tbl, clozeOn, "(4) 핵심 정리표"));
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
          <div class="sn-block-lbl">적용 한계 및 출제 주의점</div>
          <ul class="sn-mech-list is-limit">
            ${item.limitations.map((l) => `<li>${formatClozeText(l, clozeOn)}</li>`).join("")}
          </ul>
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
                  <div class="sn-case-body">${formatClozeText(cs.summary, clozeOn)}</div>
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

  function renderSubnoteHtml(subnote, opts) {
    const options = opts || {};
    const clozeOn = !!options.clozeMode;
    const highlightRef = options.highlightRef || "";
    const topics = subnote.topics || [];
    const derivCount = topics.reduce(
      (sum, t) => sum + (t.items || []).reduce((s2, it) => s2 + (Array.isArray(it.derivations) ? it.derivations.length : 0), 0),
      0
    );

    const tocHtml = (topics.length > 1 || derivCount > 0)
      ? `<div class="sn-toc">
           ${topics.length > 1 ? `<span class="sn-toc-lbl">목차</span>` : ""}
           ${topics.length > 1 ? topics.map((t, ti) => `<button type="button" class="sn-toc-btn" data-sn-jump="sn-topic-${ti}">${escHtml(t.title)}</button>`).join("") : ""}
           ${derivCount > 0 ? `<button type="button" class="sn-toc-btn sn-deriv-toggle-all" data-sn-toggle-derivs="open">유도 전체 펼치기 (${derivCount})</button>` : ""}
         </div>`
      : "";

    const bodyHtml = topics.map((t, ti) => `
      <section class="sn-topic-sec" id="sn-topic-${ti}">
        <h3 class="sn-topic-title">${escHtml(t.title)}</h3>
        ${Array.isArray(t.pastExams) && t.pastExams.length ? renderExamBadgesHtml(t.pastExams) : ""}
        <div class="sn-items-stack">
          ${(t.items || []).map((it) => renderItemHtml(it, clozeOn, highlightRef)).join("")}
        </div>
      </section>
    `).join("");

    return `
      <div class="sn-doc-wrap">
        <div class="sn-doc-banner">${escHtml(subnote.docHeader || "[5급 공개경쟁채용시험] 단권화 서브노트")}</div>
        <div class="sn-chapter-head">
          <h2 class="sn-chapter-title">${escHtml(subnote.chapterTitle || subnote.title || "")}</h2>
          ${subnote.subtitle ? `<div class="sn-chapter-sub">${escHtml(subnote.subtitle)}</div>` : ""}
          ${Array.isArray(subnote.pastExams) && subnote.pastExams.length ? renderExamBadgesHtml(subnote.pastExams) : ""}
        </div>
        ${tocHtml}
        <div class="sn-topics-wrap">${bodyHtml}</div>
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
