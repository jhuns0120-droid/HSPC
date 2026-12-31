/**
 * HSPC Corp. 5급 공채 고밀도 서브노트 렌더러 (v10.3.1 소프트 크림슨 에디토리얼)
 * - KaTeX 수식(eq.variables raw LaTeX 자동 래핑 포함) · Cloze 암기 모드 · 복수 표 · 각주 유도/증명 · 검수 기출 배지 · 헌법 판례 카드 100% 유지
 * - **...** 마크다운 굵기 제거 → KoPubWorldBatang 700 인라인 강조 변환
 * - 목차/섹션 번호 중복 제거 · ▶ 항목 hanging-indent · 4단계 계층 들여쓰기
 * - 상단 학습 목표(체크포인트 3~4개 불릿) 단일 통합 (하단 핵심 확인 사항 제거)
 * - 반응형 사이드 레일(PC >= 1024px 우측 고정 / 모바일 < 1024px 인라인 접이식 <details>) · 단원별 메모(localStorage 자동 저장) · @media print 모눈 여백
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

  // 최상위 \text{...}(한글 또는 순수 괄호·구두점)를 일반 텍스트로 해제 (첨자 w_{\text{topo}} 등은 보존)
  function unwrapTopLevelTextCmds(str) {
    let out = "";
    let i = 0;
    while (i < str.length) {
      if (str.startsWith("\\text{", i)) {
        const prev = i > 0 ? str[i - 1] : "";
        if (prev !== "_" && prev !== "^") {
          let depth = 0;
          let j = i + 5;
          for (; j < str.length; j++) {
            if (str[j] === "{") depth++;
            else if (str[j] === "}") {
              depth--;
              if (depth === 0) break;
            }
          }
          if (depth === 0 && j < str.length) {
            const inner = str.slice(i + 6, j);
            if (/[\uAC00-\uD7A3]/.test(inner) || /^[()\s.,;:]+$/.test(inner)) {
              out += ` ${inner} `;
              i = j + 1;
              continue;
            }
          }
        }
      }
      out += str[i];
      i++;
    }
    out = out.replace(/\\(?:qquad|quad)\b/g, " ");
    out = out.replace(/\\;/g, " ");
    out = out.replace(/\s{2,}/g, " ");
    out = out.replace(/\s+([,;:.)])/g, "$1");
    out = out.replace(/(\()\s+/g, "$1");
    return out.trim();
  }

  // 이미 $...$ / $$...$$로 감싸지지 않은 raw LaTeX 수식 덩어리를 정확히 $...$로 래핑
  function autoWrapRawSegment(seg) {
    const s = unwrapTopLevelTextCmds(seg);
    if (!s) return "";
    const n = s.length;
    const chunks = [];
    let cur = "";
    let braceDepth = 0;
    let parenDepth = 0;
    let curIsHangul = false;

    function flush() {
      if (cur) chunks.push({ text: cur, hangul: curIsHangul });
      cur = "";
    }

    for (let k = 0; k < n; k++) {
      const ch = s[k];
      const isH = /[\uAC00-\uD7A3]/.test(ch);
      if (ch === "\\" && k + 1 < n && (s[k + 1] === "{" || s[k + 1] === "}" || s[k + 1] === "(" || s[k + 1] === ")")) {
        if (curIsHangul) { flush(); curIsHangul = false; }
        cur += ch + s[k + 1];
        k++;
        continue;
      }
      if (isH) {
        if (!curIsHangul) { flush(); curIsHangul = true; }
        cur += ch;
        continue;
      }
      if (curIsHangul) {
        flush();
        curIsHangul = false;
      }
      if (ch === "{") {
        braceDepth++;
      } else if (ch === "}" && braceDepth > 0) {
        braceDepth--;
      } else if (ch === "(" && braceDepth === 0) {
        let pd = 1;
        let m = k + 1;
        let hasHangul = false;
        while (m < n && pd > 0) {
          if (s[m] === "(") pd++;
          else if (s[m] === ")") pd--;
          else if (/[\uAC00-\uD7A3]/.test(s[m])) hasHangul = true;
          m++;
        }
        if (hasHangul || !cur.trim()) {
          flush();
          chunks.push({ text: "(", hangul: true });
          continue;
        }
        parenDepth++;
      } else if (ch === ")" && braceDepth === 0) {
        if (parenDepth > 0) {
          parenDepth--;
        } else {
          flush();
          chunks.push({ text: ")", hangul: true });
          continue;
        }
      } else if (braceDepth === 0 && parenDepth === 0) {
        if ((ch === ":" || ch === "," || ch === ";") && (k + 1 >= n || s[k + 1] === " ")) {
          flush();
          chunks.push({ text: ch, hangul: true });
          continue;
        }
        if (ch === "." && k + 1 < n && s[k + 1] === " ") {
          flush();
          chunks.push({ text: ".", hangul: true });
          continue;
        }
      }
      cur += ch;
    }
    flush();

    return chunks.map((c, idx) => {
      if (c.hangul) return c.text;
      const raw = c.text;
      const leadWs = raw.match(/^\s*/)[0];
      const trailWs = raw.match(/\s*$/)[0];
      const core = raw.trim();
      if (!core) return raw;

      let mCore = core;
      let suffix = "";
      if (/[.,;:]$/.test(mCore) && !/\d\.$/.test(mCore)) {
        suffix = mCore.slice(-1);
        mCore = mCore.slice(0, -1).trim();
      }
      if (!mCore) return raw;

      const hasSlashCmd = /\\[A-Za-z]+/.test(mCore);
      const hasSubSup = /[A-Za-z0-9\u0370-\u03FF)\]}][_^](?:\{[^}]+\}|[A-Za-z0-9+\-]+)/.test(mCore);
      const hasMathRel = /(?:^|[\s(])(?:-?[A-Za-z\u0370-\u03FF](?:_\{?[A-Za-z0-9,]+\}?)?|\d+)\s*(?:=|<=|>=|<|>|≈|≠|±|≤|≥|∼|~|→|←)\s*/.test(mCore);
      const isShortVarBeforeColon =
        /^[A-Za-z\u0370-\u03FF](?:_[A-Za-z0-9]+|\^\{?[A-Za-z0-9+-]+\}?)?$/.test(mCore) &&
        chunks[idx + 1] && chunks[idx + 1].text === ":";
      const hasFormulaDiv = /^[+-]?[A-Za-z\u0370-\u03FF](?:_[A-Za-z0-9]+)?\/[A-Za-z\u0370-\u03FF](?:_[A-Za-z0-9]+)?$/.test(mCore);
      const isPlainEnglishWord = /^[A-Za-z][A-Za-z\s\-–'\/]+(?:\(\d{4}\))?$/.test(mCore) && !isShortVarBeforeColon && !hasFormulaDiv;

      if (!isPlainEnglishWord && (hasSlashCmd || hasSubSup || hasMathRel || isShortVarBeforeColon || hasFormulaDiv)) {
        return `${leadWs}$${mCore}$${suffix}${trailWs}`;
      }
      return raw;
    }).join("");
  }

  function autoWrapRawLatex(raw) {
    const str = String(raw || "");
    if (!str) return "";
    const parts = str.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g);
    return parts.map((part, idx) => {
      if (idx % 2 === 1) return part;
      return autoWrapRawSegment(part);
    }).join("");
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

  // {{핵심어}} Cloze 변환 + **...** 마크다운 굵기 변환 + LaTeX/HTML 태그 외 구간 보조 주석(←)·함정(×) 강조
  function formatRichEditorialText(raw, clozeOn) {
    const safe = escHtml(raw);
    const withCloze = safe.replace(/\{\{([\s\S]*?)\}\}/g, (_, inner) => {
      if (!clozeOn) return inner;
      return `<span class="sn-cloze" tabindex="0" title="클릭하여 확인">${inner}</span>`;
    });
    const withBold = withCloze.replace(/\*\*([^*]+(?:\*(?!\*)[^*]*)*)\*\*/g, '<strong class="sn-inline-strong">$1</strong>');
    const withItalic = withBold.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g).map((seg, idx) => {
      if (idx % 2 === 1) return seg;
      return seg.replace(/(?<!\*)\*([^\s*](?:[^*\n]*?[^\s*])?)\*(?!\*)/g, '<em class="sn-inline-em">$1</em>');
    }).join("");
    const tokenRe = /(<[^>]+>|\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g;
    const parts = withItalic.split(tokenRe);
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
    const m = rawTitle.match(/^(\d+(?:\.\d+)+|\d+)\s+(.*)$/);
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

  function splitTopicCodeAndTitle(rawTitle) {
    const clean = cleanTopicHeading(rawTitle);
    const m = clean.match(/^(\d+(?:\.\d+)+(?:[~\-–]\d+(?:\.\d+)+)?)\s+(.+)$/);
    if (m) {
      return { code: m[1], text: m[2].trim(), hasCode: true, clean };
    }
    return { code: "", text: clean, hasCode: false, clean };
  }

  function stripMarkupPlain(str) {
    return String(str || "")
      .replace(/\{\{((?:[^{}]|\{[^{}]*\})+)\}\}/g, "$1")
      .replace(/\*\*([^*]+(?:\*(?!\*)[^*]*)*)\*\*/g, "$1")
      .replace(/\$[^$]*\$/g, (m) => m.replace(/\$/g, ""))
      .replace(/\\[A-Za-z]+\{([^}]*)\}/g, "$1")
      .replace(/\\[A-Za-z]+/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function conciseTopicLabel(rawTitle) {
    const parsed = splitTopicCodeAndTitle(rawTitle);
    // 과도한 괄호 부연은 정리해 학습 목표 문장이 자연스럽게 읽히도록 축약
    const base = parsed.text.replace(/\s*\([^)]{18,}\)/g, "").replace(/\s*\[[^\]]*\]/g, "").trim();
    const s = base || parsed.text;
    return truncatePlain(s, 36);
  }

  function truncatePlain(str, maxLen) {
    const s = stripMarkupPlain(str);
    if (s.length <= maxLen) return s;
    let cut = s.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(" ");
    if (lastSpace >= Math.floor(maxLen * 0.55)) {
      cut = cut.slice(0, lastSpace);
    }
    const openCount = (cut.match(/\(/g) || []).length;
    const closeCount = (cut.match(/\)/g) || []).length;
    if (openCount > closeCount) {
      const lastOpen = cut.lastIndexOf("(");
      if (lastOpen >= Math.floor(maxLen * 0.45)) {
        cut = cut.slice(0, lastOpen);
      }
    }
    cut = cut.replace(/[\s,;:·(\[{—–\-]+$/, "").trim();
    return `${cut || s.slice(0, maxLen - 1).trim()}…`;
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

  function splitTopLevelDot(str) {
    const out = [];
    let cur = "";
    let depth = 0;
    for (const ch of String(str || "")) {
      if (ch === "(") depth++;
      else if (ch === ")" && depth > 0) depth--;
      if (ch === "·" && depth === 0) {
        if (cur.trim()) out.push(cur.trim());
        cur = "";
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  // 상단 학습 목표: 단순 키워드 나열 대신 "무엇을 이해·구분해야 하는지" 체크포인트 3~4개 자동 구성
  function buildLearningGoals(subnote) {
    const topics = subnote.topics || [];
    let hasEquations = false;
    let hasStatutes = false;
    let hasTables = false;
    let totalCases = 0;
    let firstLimitation = "";

    for (const t of topics) {
      for (const it of (t.items || [])) {
        if (Array.isArray(it.equations) && it.equations.length) hasEquations = true;
        if (Array.isArray(it.statutes) && it.statutes.length) hasStatutes = true;
        if ((Array.isArray(it.tables) && it.tables.length) || it.comparisonTable) hasTables = true;
        if (Array.isArray(it.cases) && it.cases.length) totalCases += it.cases.length;
        if (!firstLimitation && Array.isArray(it.limitations) && it.limitations.length) {
          firstLimitation = truncatePlain(it.limitations[0], 54);
        }
      }
    }

    const goals = [];
    const pushGoal = (txt) => {
      const clean = String(txt || "").trim();
      if (!clean || goals.includes(clean)) return;
      goals.push(clean);
    };

    const t1 = topics[0] ? conciseTopicLabel(topics[0].title) : "";
    const t2 = topics[1] ? conciseTopicLabel(topics[1].title) : "";
    const t3 = topics[2] ? conciseTopicLabel(topics[2].title) : "";

    if (t1) {
      if (hasEquations) {
        pushGoal(`${t1}의 정의·지배방정식과 각 변수의 물리적 의미를 설명할 수 있다.`);
      } else if (hasStatutes) {
        pushGoal(`${t1}의 핵심 조문·정족수·절차 요건을 정확히 제시할 수 있다.`);
      } else {
        pushGoal(`${t1}의 핵심 개념과 성립 원리를 자신의 언어로 설명할 수 있다.`);
      }
    }

    if (t2) {
      if (hasTables) {
        pushGoal(`${t2}의 핵심 원리와 유형별 차이를 비교표 기준으로 정리할 수 있다.`);
      } else {
        pushGoal(`${t2}의 전개 메커니즘과 적용 조건을 연결해 이해할 수 있다.`);
      }
    } else if (hasTables) {
      pushGoal("핵심 비교표의 구분 기준과 조건별 차이를 명확히 구별할 수 있다.");
    }

    if (firstLimitation) {
      pushGoal(`‘${firstLimitation}’ 등 자주 혼동하는 부호·조건 함정을 구분할 수 있다.`);
    } else if (totalCases > 0) {
      pushGoal(`핵심 판례(${totalCases}선)의 쟁점과 결론(위헌·합헌 등)을 사안별로 판별할 수 있다.`);
    }

    if (goals.length < 4 && t3) {
      pushGoal(`${t3}의 핵심 요점을 기출 및 응용 문제에 적용할 수 있다.`);
    }
    if (goals.length < 4 && totalCases > 0 && firstLimitation) {
      pushGoal(`핵심 판례(${totalCases}선)의 판시 기준과 결론을 구별해 정리할 수 있다.`);
    }

    // 부족 시 subtitle 분절(괄호 밖 · 기준) 또는 확인 드릴 안내로 최소 3개 확보
    if (goals.length < 3 && subnote.subtitle) {
      splitTopLevelDot(subnote.subtitle).forEach((seg) => {
        if (goals.length < 3) {
          pushGoal(`${truncatePlain(seg, 42)}의 핵심 원리와 출제 포인트를 파악할 수 있다.`);
        }
      });
    }
    const qCount = Array.isArray(subnote.questions) ? subnote.questions.length : 0;
    if (goals.length < 4 && qCount > 0) {
      pushGoal(`확인 드릴 ${qCount}문항으로 개념·수식·함정 정합성을 최종 점검할 수 있다.`);
    }

    return goals.slice(0, 4);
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

  function renderMechanismItemHtml(rawItem, clozeOn) {
    const trimmed = String(rawItem || "").trim();
    if (trimmed.startsWith("▶")) {
      const rest = trimmed.replace(/^▶\s*/, "");
      return `<li class="is-arrow-item"><span class="sn-mech-arrow" aria-hidden="true">▶</span><span class="sn-mech-text">${formatRichEditorialText(rest, clozeOn)}</span></li>`;
    }
    return `<li>${formatRichEditorialText(rawItem, clozeOn)}</li>`;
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
            const wrappedVars = hasVars ? autoWrapRawLatex(eq.variables) : "";
            return `
              <div class="sn-eq-box${hasVars ? " has-vars" : ""}${clozeOn ? " is-cloze-eq" : ""}" ${clozeOn ? 'tabindex="0" title="클릭하여 수식 확인"' : ""}>
                <div class="sn-eq-grid">
                  <div class="sn-eq-math">$$${eq.latex}$$</div>
                  ${hasVars ? `<div class="sn-eq-vars"><span class="sn-eq-vars-arrow" aria-hidden="true">←</span><span class="sn-eq-vars-body">${formatRichEditorialText(wrappedVars, clozeOn)}</span></div>` : ""}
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
            ${item.mechanisms.map((m) => renderMechanismItemHtml(m, clozeOn)).join("")}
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
    const goals = buildLearningGoals(subnote);
    const circledNums = ["①", "②", "③", "④"];
    const derivCount = topics.reduce(
      (sum, t) => sum + (t.items || []).reduce((s2, it) => s2 + (Array.isArray(it.derivations) ? it.derivations.length : 0), 0),
      0
    );

    const goalBoxHtml = goals.length
      ? `<div class="sn-goal-box">
           <div class="sn-goal-lbl">학습 목표</div>
           <ul class="sn-goal-list">
             ${goals.map((g, gi) => `<li><span class="sn-goal-num">${circledNums[gi] || `${gi + 1}.`}</span><span class="sn-goal-body">${escHtml(g)}</span></li>`).join("")}
           </ul>
           ${subnote.subtitle ? `<div class="sn-goal-summary">${escHtml(subnote.subtitle)}</div>` : ""}
         </div>`
      : (subnote.subtitle
          ? `<div class="sn-goal-box">
               <div class="sn-goal-lbl">학습 목표</div>
               <div class="sn-chapter-sub sn-goal-body">${escHtml(subnote.subtitle)}</div>
             </div>`
          : "");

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
      ${goalBoxHtml}`;

    const tocHtml = (topics.length > 1 || derivCount > 0)
      ? `<nav class="sn-toc" aria-label="단원 목차">
           ${topics.length > 1 ? `<span class="sn-toc-lbl">목차</span>` : ""}
           ${topics.length > 1 ? topics.map((t, ti) => {
             const parsed = splitTopicCodeAndTitle(t.title);
             const btnLabel = parsed.hasCode
               ? escHtml(parsed.clean)
               : `<span class="tabular">${ti + 1}.</span> ${escHtml(parsed.clean)}`;
             return `<button type="button" class="sn-toc-btn" data-sn-jump="sn-topic-${ti}">${btnLabel}</button>`;
           }).join("") : ""}
           ${derivCount > 0 ? `<button type="button" class="sn-toc-btn sn-deriv-toggle-all" data-sn-toggle-derivs="open">유도 전체 펼치기 (${derivCount})</button>` : ""}
         </nav>`
      : "";

    const bodyHtml = topics.map((t, ti) => {
      const parsed = splitTopicCodeAndTitle(t.title);
      const numBadge = parsed.hasCode
        ? `<span class="sn-sec-num is-code tabular">${escHtml(parsed.code)}</span>`
        : `<span class="sn-sec-num tabular">${ti + 1}</span>`;
      return `
      <section class="sn-topic-sec" id="sn-topic-${ti}">
        <h3 class="sn-topic-title">
          ${numBadge}
          <span class="sn-sec-title-text">${escHtml(parsed.text)}</span>
        </h3>
        ${Array.isArray(t.pastExams) && t.pastExams.length ? renderExamBadgesHtml(t.pastExams, "검증 기출") : ""}
        <div class="sn-items-stack">
          ${(t.items || []).map((it) => renderItemHtml(it, clozeOn, highlightRef)).join("")}
        </div>
      </section>`;
    }).join("");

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
    renderMathSafe,
    autoWrapRawLatex
  };
})();
