/**
 * HSPC Corp. Enterprise Electronic Approvals Controller (view-approvals)
 * Linked with 00 Second Brain / AGENT.md (v2.0) 3-tier gate (Level 3 pre-approval).
 */
window.HSPC = window.HSPC || {};

window.HSPC.ApprovalsController = (function () {
  const DIVISIONS = {
    rnd: { label: "R&D", color: "#2563eb", soft: "#eff6ff" },
    healthcare: { label: "헬스케어", color: "#10b981", soft: "#ecfdf5" },
    finance: { label: "자산관리", color: "#e11d48", soft: "#fff1f2" },
    media: { label: "미디어", color: "#f59e0b", soft: "#fffbeb" },
    infra: { label: "경영지원", color: "#7c3aed", soft: "#f5f3ff" },
    operations: { label: "전사 공통", color: "#1428a0", soft: "#eef2ff" }
  };

  const CATEGORIES = {
    spec_lock: "스펙 확정",
    trade: "매매 계획",
    content: "콘텐츠 · Red Sign",
    data_migration: "데이터 마이그레이션",
    rule_change: "규칙 변경",
    other: "기타"
  };

  const LEVELS = {
    L3: { label: "Level 3 필수 승인", cls: "apr-lvl-l3" },
    L2: { label: "Level 2 사후 확인", cls: "apr-lvl-l2" }
  };

  const IMPACTS = {
    high: { label: "영향도 상", cls: "apr-imp-high" },
    medium: { label: "영향도 중", cls: "apr-imp-mid" },
    low: { label: "영향도 하", cls: "apr-imp-low" }
  };

  const STATUSES = {
    PENDING: { label: "대기", cls: "apr-st-pending" },
    APPROVED: { label: "승인", cls: "apr-st-approved" },
    REJECTED: { label: "반려", cls: "apr-st-rejected" },
    HOLD: { label: "보류", cls: "apr-st-hold" }
  };

  const PIPELINE_STAGES = ["의도", "스펙", "구현", "Merge", "검증"];
  const DIV_ORDER = ["rnd", "healthcare", "finance", "media", "operations"];
  const CC_DIV_LABELS = {
    rnd: "R&D 사업부",
    healthcare: "헬스케어 사업부",
    finance: "자산관리 사업부",
    media: "미디어 사업부",
    operations: "경영지원 사업부",
    infra: "경영지원 사업부"
  };

  let hooks = null;
  let ui = {
    statusFilter: "ALL", // ALL | PENDING | APPROVED | REJECTED | HOLD
    divisionFilter: "ALL",
    selectedId: null,
    showCreateModal: false,
    showCommandCenter: true
  };

  function $(id) { return document.getElementById(id); }

  function esc(str) {
    if (window.HSPC && typeof window.HSPC.escapeHtml === "function") {
      return window.HSPC.escapeHtml(str);
    }
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg) {
    if (window.HSPC && typeof window.HSPC.showToast === "function") {
      window.HSPC.showToast(msg);
    } else {
      alert(msg);
    }
  }

  function getTodayStr() {
    return window.HSPC && window.HSPC.getTodayLocalStr
      ? window.HSPC.getTodayLocalStr()
      : new Date().toISOString().slice(0, 10);
  }

  function getKstIsoNow() {
    const d = new Date();
    const kstMs = d.getTime() + 9 * 60 * 60 * 1000;
    const k = new Date(kstMs);
    const pad = (n) => String(n).padStart(2, "0");
    return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}T${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}:${pad(k.getUTCSeconds())}+09:00`;
  }

  function fmtKstShort(iso) {
    if (!iso) return "-";
    const s = String(iso);
    if (s.length >= 16) {
      return `${s.slice(0, 10)} ${s.slice(11, 16)}`;
    }
    return s;
  }

  function ensureList(state) {
    if (!state) return [];
    if (!Array.isArray(state.approvals)) state.approvals = [];
    return state.approvals;
  }

  function nextId(list) {
    const ymd = getTodayStr().replace(/-/g, "");
    const prefix = `apr-${ymd}-`;
    let maxSeq = 0;
    (list || []).forEach((item) => {
      if (item && typeof item.id === "string" && item.id.startsWith(prefix)) {
        const n = Number(item.id.slice(prefix.length));
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
  }

  function normalizeDivision(raw) {
    const val = String(raw || "").trim();
    if (DIVISIONS[val]) return val;
    const low = val.toLowerCase();
    if (low === "r&d" || low === "rnd" || val.includes("연구") || val.includes("공부") || val.includes("학습")) return "rnd";
    if (low === "healthcare" || val.includes("헬스") || val.includes("운동") || val.includes("건강")) return "healthcare";
    if (low === "finance" || val.includes("자산") || val.includes("주식") || val.includes("투자") || val.includes("재무")) return "finance";
    if (low === "media" || val.includes("미디어") || val.includes("유튜브") || val.includes("콘텐츠")) return "media";
    if (low === "infra" || val.includes("경영") || val.includes("인프라") || val.includes("수면")) return "infra";
    if (low === "operations" || val.includes("전사") || val.includes("공통") || val.includes("운영")) return "operations";
    return "operations";
  }

  function normalizeLevel(raw) {
    const val = String(raw || "").trim().toUpperCase();
    if (val.startsWith("L2") || val.includes("LEVEL 2") || val.includes("LEVEL2")) return "L2";
    if (val.startsWith("L3") || val.includes("LEVEL 3") || val.includes("LEVEL3")) return "L3";
    return "L3";
  }

  function normalizeStatus(raw) {
    const val = String(raw || "").trim();
    const up = val.toUpperCase();
    if (STATUSES[up]) return up;
    if (val.includes("승인")) return "APPROVED";
    if (val.includes("반려") || val.includes("수정")) return "REJECTED";
    if (val.includes("보류")) return "HOLD";
    if (val.includes("대기")) return "PENDING";
    return "PENDING";
  }

  function parseIncomingApprovals(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && Array.isArray(payload.items)) return payload.items;
    if (payload && Array.isArray(payload.approvals)) return payload.approvals;
    return null;
  }

  function normalizeItem(raw, existingList) {
    if (!raw || typeof raw !== "object") return null;
    const title = String(raw.title || "").trim();
    if (!title) return null;
    const division = normalizeDivision(raw.division);
    const level = normalizeLevel(raw.level);
    const category = CATEGORIES[raw.category] ? raw.category : "other";
    const impact = IMPACTS[String(raw.impact || "").toLowerCase()] ? String(raw.impact).toLowerCase() : "medium";
    const status = normalizeStatus(raw.status);
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim() : nextId(existingList),
      division,
      level,
      category,
      title,
      summary: String(raw.summary || "").trim(),
      detail: String(raw.detail || "").trim(),
      impact,
      validCondition: String(raw.validCondition != null ? raw.validCondition : (raw.delayConditions || "")).trim(),
      sourcePath: String(raw.sourcePath != null ? raw.sourcePath : (raw.sourceLog || "")).trim(),
      status,
      createdAt: raw.createdAt ? String(raw.createdAt) : getKstIsoNow(),
      decidedAt: raw.decidedAt ? String(raw.decidedAt) : null,
      comment: String(raw.comment || "").trim()
    };
  }

  function mergeFromRemote(state, payload) {
    const incoming = parseIncomingApprovals(payload);
    if (!incoming) return { changed: false, added: 0, updated: 0, needPushBack: false };
    const list = ensureList(state);
    const delMap = (state.deletedIds && state.deletedIds.approvals && typeof state.deletedIds.approvals === "object")
      ? state.deletedIds.approvals
      : {};
    const byId = new Map(list.map((it) => [it.id, it]));
    let added = 0;
    let updated = 0;
    let needPushBack = false;

    incoming.forEach((raw) => {
      const norm = normalizeItem(raw, Array.from(byId.values()));
      if (!norm || delMap[norm.id]) return;
      const existing = byId.get(norm.id);
      if (!existing) {
        byId.set(norm.id, norm);
        added += 1;
        return;
      }
      const localDecided = existing.status && existing.status !== "PENDING";
      const remoteDecided = norm.status && norm.status !== "PENDING";
      if (localDecided && !remoteDecided) {
        // 앱에서 이미 승인/반려/보류한 결정 상태 보존 → 파일 역기록 필요
        needPushBack = true;
        return;
      }
      const localDecTs = existing.decidedAt ? String(existing.decidedAt) : "";
      const remoteDecTs = norm.decidedAt ? String(norm.decidedAt) : "";
      if (remoteDecided && (!localDecided || remoteDecTs > localDecTs)) {
        const mergedItem = Object.assign({}, existing, norm, {
          comment: norm.comment || existing.comment || ""
        });
        byId.set(norm.id, mergedItem);
        updated += 1;
        return;
      }
      // 둘 다 PENDING이거나 결정 시각 동일 시 메타데이터 보강
      const next = Object.assign({}, existing, {
        division: norm.division || existing.division,
        level: norm.level || existing.level,
        title: norm.title || existing.title,
        summary: norm.summary || existing.summary,
        detail: norm.detail || existing.detail,
        validCondition: norm.validCondition || existing.validCondition,
        sourcePath: norm.sourcePath || existing.sourcePath
      });
      if (JSON.stringify(next) !== JSON.stringify(existing)) {
        byId.set(norm.id, next);
        updated += 1;
      }
    });

    if (added > 0 || updated > 0) {
      state.approvals = Array.from(byId.values());
    }
    return { changed: added > 0 || updated > 0, added, updated, needPushBack };
  }

  function buildExportPayload(state) {
    const list = ensureList(state);
    return {
      schemaVersion: "1.0",
      updatedAt: getKstIsoNow(),
      items: list
    };
  }

  function getPendingCount(state) {
    return ensureList(state).filter((it) => it && it.status === "PENDING").length;
  }

  function sanitizeNtfyTopic(raw) {
    return String(raw || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  }

  function sendNtfyForNewPending(state) {
    if (!state || typeof fetch !== "function") return 0;
    const topic = sanitizeNtfyTopic(state.workout && state.workout.ntfyTopic);
    if (!topic) return 0;
    if (!Array.isArray(state.notifiedApprovalIds)) state.notifiedApprovalIds = [];
    const seen = new Set(state.notifiedApprovalIds);
    const list = ensureList(state);
    const targets = list.filter((it) => it && it.status === "PENDING" && it.id && !seen.has(it.id));
    if (!targets.length) return 0;

    const clickUrl = `${window.location.origin}${window.location.pathname}#approvals`;
    targets.forEach((it) => {
      const divLabel = (DIVISIONS[it.division] || DIVISIONS.operations).label;
      const lvlLabel = (LEVELS[it.level] || LEVELS.L3).label;
      fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
        method: "POST",
        headers: {
          Title: `[HSPC 결재 요청] ${divLabel} · ${lvlLabel}`,
          Click: clickUrl,
          Tags: "clipboard"
        },
        body: String(it.title || it.id)
      }).then((res) => {
        if (res && res.ok) {
          if (!Array.isArray(state.notifiedApprovalIds)) state.notifiedApprovalIds = [];
          if (!state.notifiedApprovalIds.includes(it.id)) {
            state.notifiedApprovalIds.push(it.id);
            if (state.notifiedApprovalIds.length > 200) {
              state.notifiedApprovalIds = state.notifiedApprovalIds.slice(-200);
            }
            if (hooks && hooks.onMutate) hooks.onMutate();
          }
        }
      }).catch(() => {});
    });
    return targets.length;
  }

  function renderCommandCenter(state) {
    const orch = state && state.orchestration && typeof state.orchestration === "object" ? state.orchestration : null;
    const divisionsMap = (orch && orch.agentStatus && orch.agentStatus.divisions && typeof orch.agentStatus.divisions === "object")
      ? orch.agentStatus.divisions
      : {};
    const handoffs = (orch && Array.isArray(orch.handoffs))
      ? orch.handoffs
      : (orch && orch.handoffs && Array.isArray(orch.handoffs.handoffs) ? orch.handoffs.handoffs : []);
    const list = ensureList(state);

    const activeDivCnt = DIV_ORDER.filter((k) => String(divisionsMap[k]?.status || "").toUpperCase() === "ACTIVE").length;
    const openHoCnt = handoffs.filter((h) => String(h?.status || "").toUpperCase() !== "DONE").length;
    const pendingCnt = list.filter((i) => i.status === "PENDING").length;
    const decidedCnt = list.filter((i) => i.status !== "PENDING").length;
    const srcTag = orch && orch.source === "gist" ? "Gist 동기화" : (orch && orch.source === "local" ? "로컬 Bus" : "캐시");
    const syncLabel = orch && orch.updatedAt ? `${srcTag} · ${fmtKstShort(orch.updatedAt)} KST` : "오프라인 캐시 (Gist 또는 로컬 Bus 연결 대기)";

    const pipeSteps = [
      { label: "사업부 작업", count: `${activeDivCnt}/5`, active: activeDivCnt > 0 },
      { label: "부서 간 Handoff", count: `${openHoCnt}건`, active: openHoCnt > 0 },
      { label: "비서 검토", count: openHoCnt > 0 ? "연계 중" : "대기", active: false },
      { label: "결재 대기 (L3)", count: `${pendingCnt}건`, alert: pendingCnt > 0 },
      { label: "승인 / 반려", count: `${decidedCnt}건`, active: decidedCnt > 0 },
      { label: "03_Logs 기록", count: decidedCnt > 0 ? `${decidedCnt}건` : "대기", active: false }
    ];

    const divCardsHtml = DIV_ORDER.map((key) => {
      const d = divisionsMap[key] || { name: CC_DIV_LABELS[key] || key, status: "IDLE", stage: "-", currentTask: "상태 정보 없음", updatedAt: null };
      const isActive = String(d.status || "").toUpperCase() === "ACTIVE";
      const curStage = String(d.stage || "").trim();
      const curIdx = PIPELINE_STAGES.indexOf(curStage);
      const speedCls = !isActive ? "is-idle" : (curIdx >= 2 ? "is-fast" : "is-slow");
      const hasP0 = handoffs.some((h) => String(h?.status || "").toUpperCase() !== "DONE" && String(h?.priority || "").toUpperCase() === "P0" && (h.from === key || h.to === key));
      const stepsHtml = PIPELINE_STAGES.map((st, idx) => {
        const cls = curIdx >= 0 ? (idx < curIdx ? "is-done" : (idx === curIdx ? "is-current" : "")) : "";
        return `<span class="cc-step-chip ${cls}">${esc(st)}</span>`;
      }).join("");
      return `
        <div class="cc-div-card ${isActive ? "is-active" : ""} ${hasP0 ? "is-p0" : ""}">
          <div class="cc-div-top">
            <span class="cc-div-name">${esc(d.name || CC_DIV_LABELS[key])}</span>
            <span class="cc-state-dot ${isActive ? "is-active" : ""}">${isActive ? "ACTIVE" : "IDLE"}</span>
          </div>
          <div class="cc-stepper">${stepsHtml}</div>
          <div class="cc-div-task">${esc(d.currentTask || "작업 대기")}</div>
          <div class="cc-div-time tabular">${esc(fmtKstShort(d.updatedAt))}</div>
          <span class="cc-flow-port ${speedCls} ${hasP0 ? "is-p0" : ""}" aria-hidden="true"></span>
        </div>
      `;
    }).join("");

    const approvedCnt = list.filter((i) => i.status === "APPROVED").length;
    const rejectedCnt = list.filter((i) => i.status === "REJECTED").length;
    const topL3 = list.find((i) => i.status === "PENDING" && i.level === "L3") || list.find((i) => i.status === "PENDING") || null;
    const hubSpeedCls = activeDivCnt >= 2 ? "is-fast" : (openHoCnt > 0 ? "is-slow" : "is-idle");
    const aprSpeedCls = pendingCnt > 0 ? "is-fast is-l3" : "is-idle";

    const hoHtml = handoffs.length
      ? handoffs.map((h) => {
          const fromLabel = CC_DIV_LABELS[h.from] || h.from || "?";
          const toLabel = CC_DIV_LABELS[h.to] || h.to || "?";
          const prio = String(h.priority || "P1").toUpperCase();
          const st = String(h.status || "OPEN").toUpperCase();
          const stCls = st === "DONE" ? "cc-ho-done" : (st === "IN_PROGRESS" ? "cc-ho-prog" : "cc-ho-open");
          const pCls = prio === "P0" ? "cc-ho-p0" : "cc-ho-p1";
          return `
            <div class="cc-handoff-card">
              <div class="cc-handoff-top">
                <span class="cc-handoff-route">${esc(fromLabel)} → ${esc(toLabel)}</span>
                <div class="apr-badge-row">
                  <span class="apr-pill ${pCls}">${esc(prio)}</span>
                  <span class="apr-pill ${stCls}">${esc(st)}</span>
                  ${h.targetRelease ? `<span class="apr-time">${esc(h.targetRelease)}</span>` : ""}
                </div>
              </div>
              <div class="cc-handoff-title">${esc(h.title || h.id)}</div>
              ${h.detail ? `<div class="cc-handoff-detail">${esc(h.detail)}</div>` : ""}
            </div>
          `;
        }).join("")
      : `<div class="apr-muted" style="padding:6px 0;">현재 등록된 부서 간 Handoff 티켓이 없습니다.</div>`;

    return `
      <div class="card cc-panel">
        <div class="cc-head">
          <div class="cc-head-left">
            <h2 class="cc-title">전사 오케스트레이션 Command Center</h2>
            <span class="cc-sync-meta tabular">${esc(syncLabel)}</span>
          </div>
          <div class="apr-badge-row">
            <button type="button" class="btn btn-sm" id="cc-refresh-btn">새로고침</button>
            <button type="button" class="btn btn-sm" id="cc-toggle-btn">${ui.showCommandCenter ? "접기" : "펼치기"}</button>
          </div>
        </div>
        ${ui.showCommandCenter ? `
          <div class="cc-body">
            <div class="cc-topo">
              <div class="cc-topo-col cc-topo-left">
                <div class="cc-subhead"><span>5대 사업부 (04_Bus/agent_status.json)</span></div>
                <div class="cc-div-stack">${divCardsHtml}</div>
              </div>
              <div class="cc-bus-rail ${hubSpeedCls}" aria-hidden="true">
                <span class="cc-bus-line"></span>
                <span class="cc-dot cc-dot-v1"></span>
                <span class="cc-dot cc-dot-v2"></span>
              </div>
              <div class="cc-topo-col cc-topo-mid">
                <div class="cc-hub-card">
                  <div class="cc-hub-label">ORCHESTRATOR</div>
                  <div class="cc-hub-title">비서 허브</div>
                  <div class="cc-hub-stats tabular">
                    <span>활성 사업부 <strong>${activeDivCnt}/5</strong></span>
                    <span>오픈 인계 <strong>${openHoCnt}건</strong></span>
                    <span>상태 <strong>${openHoCnt > 0 ? "라우팅 중" : "대기"}</strong></span>
                  </div>
                </div>
                <div class="cc-h-link ${aprSpeedCls}" aria-hidden="true">
                  <span class="cc-h-line"></span>
                  <span class="cc-h-dot"></span>
                </div>
              </div>
              <div class="cc-topo-col cc-topo-right">
                <div class="cc-sum-card ${pendingCnt > 0 ? "is-alert" : ""}">
                  <div class="cc-hub-label">DECISION GATE</div>
                  <div class="cc-hub-title">결재사항 요약</div>
                  <div class="cc-sum-kpis tabular">
                    <button type="button" class="cc-sum-kpi is-pending" data-apr-status="PENDING"><span>대기</span><strong>${pendingCnt}</strong></button>
                    <button type="button" class="cc-sum-kpi is-approved" data-apr-status="APPROVED"><span>승인</span><strong>${approvedCnt}</strong></button>
                    <button type="button" class="cc-sum-kpi is-rejected" data-apr-status="REJECTED"><span>반려</span><strong>${rejectedCnt}</strong></button>
                  </div>
                  ${topL3 ? `
                    <button type="button" class="cc-l3-preview" data-apr-status="PENDING">
                      <span class="apr-pill apr-lvl-l3">최우선 ${esc(topL3.level)}</span>
                      <span class="cc-l3-title">${esc(topL3.title)}</span>
                    </button>
                  ` : `<div class="apr-muted" style="font-size:11.5px;">대기 중인 Level 3 안건이 없습니다.</div>`}
                </div>
              </div>
            </div>
            <div>
              <div class="cc-subhead"><span>부서 간 Handoff 흐름 (04_Bus/handoffs.json)</span><span class="apr-time tabular">${handoffs.length}건</span></div>
              <div class="cc-handoff-list">${hoHtml}</div>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  function updateBadge(state) {
    const badge = $("nav-approval-badge");
    if (!badge) return;
    const cnt = getPendingCount(state);
    if (cnt > 0) {
      badge.style.display = "inline-block";
      badge.textContent = String(cnt);
    } else {
      badge.style.display = "none";
    }
  }

  function buildMarkdown(state) {
    const list = ensureList(state).slice().sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    const lines = [
      `# HSPC 전자결재 현황 (${fmtKstShort(getKstIsoNow())} KST)`,
      "",
      `- 전체: ${list.length}건 · 대기: ${list.filter((i) => i.status === "PENDING").length}건 · 승인: ${list.filter((i) => i.status === "APPROVED").length}건 · 반려: ${list.filter((i) => i.status === "REJECTED").length}건 · 보류: ${list.filter((i) => i.status === "HOLD").length}건`,
      ""
    ];
    if (!list.length) {
      lines.push("등록된 결재 안건이 없습니다.");
      return lines.join("\n");
    }
    lines.push("| ID | 사업부 | 등급 | 상태 | 제목 | 요청일시 | 결정일시 | 코멘트 |");
    lines.push("| :--- | :--- | :---: | :---: | :--- | :--- | :--- | :--- |");
    list.forEach((it) => {
      const div = (DIVISIONS[it.division] || DIVISIONS.operations).label;
      const st = (STATUSES[it.status] || STATUSES.PENDING).label;
      const cmt = String(it.comment || "").replace(/\r?\n/g, " ").replace(/\|/g, "/");
      const title = String(it.title || "").replace(/\|/g, "/");
      lines.push(`| \`${it.id}\` | ${div} | ${it.level} | **${st}** | ${title} | ${fmtKstShort(it.createdAt)} | ${fmtKstShort(it.decidedAt)} | ${cmt || "-"} |`);
    });
    const pendingItems = list.filter((i) => i.status === "PENDING");
    if (pendingItems.length) {
      lines.push("", "## 대기 중 상세 안건");
      pendingItems.forEach((it) => {
        lines.push(`- **[${it.id}] ${it.title}** (${(DIVISIONS[it.division] || DIVISIONS.operations).label} / ${it.level})`);
        if (it.summary) lines.push(`  - 요약: ${it.summary}`);
        if (it.validCondition) lines.push(`  - 유효 조건: ${it.validCondition}`);
        if (it.sourcePath) lines.push(`  - 참조 경로: \`${it.sourcePath}\``);
      });
    }
    return lines.join("\n");
  }

  function copyMarkdown(state) {
    const md = buildMarkdown(state);
    if (window.HSPC && typeof window.HSPC.copyTextSafe === "function") {
      window.HSPC.copyTextSafe(md, "결재 결과 Markdown이 복사되었습니다.");
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(() => toast("결재 결과 Markdown이 복사되었습니다.")).catch(() => prompt("복사하세요:", md));
    } else {
      prompt("복사하세요:", md);
    }
  }

  function exportJson(state) {
    const list = ensureList(state);
    const payload = buildExportPayload(state);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hspc-approvals-${getTodayStr()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`결재 JSON 내보내기 완료 (${list.length}건)`);
  }

  function renderDetailModal(item) {
    if (!item) return "";
    const div = DIVISIONS[item.division] || DIVISIONS.operations;
    const lvl = LEVELS[item.level] || LEVELS.L3;
    const imp = IMPACTS[item.impact] || IMPACTS.medium;
    const st = STATUSES[item.status] || STATUSES.PENDING;
    const catLabel = CATEGORIES[item.category] || CATEGORIES.other;

    return `
      <div class="apr-modal-backdrop" id="apr-detail-backdrop">
        <div class="apr-modal-card">
          <div class="apr-modal-head">
            <div class="apr-badge-row">
              <span class="apr-div-badge" style="color:${div.color};background:${div.soft};border-color:${div.color}33;">${esc(div.label)}</span>
              <span class="apr-pill ${lvl.cls}">${esc(lvl.label)}</span>
              <span class="apr-pill ${st.cls}">${esc(st.label)}</span>
              <span class="apr-pill ${imp.cls}">${esc(imp.label)}</span>
            </div>
            <button type="button" class="btn btn-sm" id="apr-detail-close">닫기</button>
          </div>
          <div class="apr-modal-id tabular">${esc(item.id)} · ${esc(catLabel)}</div>
          <h3 class="apr-modal-title">${esc(item.title)}</h3>
          <div class="apr-meta-strip tabular">
            <span>요청: ${esc(fmtKstShort(item.createdAt))} KST</span>
            ${item.decidedAt ? `<span>처리: ${esc(fmtKstShort(item.decidedAt))} KST</span>` : ""}
            ${item.sourcePath ? `<span>문서: <code>${esc(item.sourcePath)}</code></span>` : ""}
          </div>

          ${item.summary ? `
            <div class="apr-doc-block">
              <div class="apr-doc-label">요약</div>
              <div class="apr-doc-body">${esc(item.summary)}</div>
            </div>
          ` : ""}

          ${item.detail ? `
            <div class="apr-doc-block">
              <div class="apr-doc-label">상세 스펙 · 의도</div>
              <div class="apr-doc-body apr-pre">${esc(item.detail)}</div>
            </div>
          ` : ""}

          ${item.validCondition ? `
            <div class="apr-doc-block apr-cond-block">
              <div class="apr-doc-label">딜레이 대비 유효 조건 · 리스크 가드</div>
              <div class="apr-doc-body">${esc(item.validCondition)}</div>
            </div>
          ` : ""}

          <div class="field" style="margin-top:12px;">
            <label for="apr-decision-comment">결재자 코멘트</label>
            <textarea id="apr-decision-comment" rows="3" placeholder="승인 조건, 반려 사유, 수정 요청사항을 입력하세요...">${esc(item.comment || "")}</textarea>
          </div>

          <div class="apr-modal-actions">
            <button type="button" class="btn btn-sm tl-btn-danger" id="apr-btn-delete">삭제</button>
            <div class="apr-action-group">
              <button type="button" class="btn btn-sm apr-act-hold" data-apr-decide="HOLD">보류</button>
              <button type="button" class="btn btn-sm apr-act-reject" data-apr-decide="REJECTED">반려 (수정요구)</button>
              <button type="button" class="btn btn-primary btn-sm apr-act-approve" data-apr-decide="APPROVED">승인</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCreateModal() {
    const divOpts = Object.entries(DIVISIONS).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join("");
    const catOpts = Object.entries(CATEGORIES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
    return `
      <div class="apr-modal-backdrop" id="apr-create-backdrop">
        <div class="apr-modal-card">
          <div class="apr-modal-head">
            <h3 class="card-title" style="margin:0;">새 결재 안건 등록</h3>
            <button type="button" class="btn btn-sm" id="apr-create-close">닫기</button>
          </div>
          <div class="apr-form-grid-2">
            <div class="field">
              <label for="apr-new-div">사업부</label>
              <select id="apr-new-div">${divOpts}</select>
            </div>
            <div class="field">
              <label for="apr-new-level">승인 등급</label>
              <select id="apr-new-level">
                <option value="L3">Level 3 (사전 필수 승인)</option>
                <option value="L2">Level 2 (사후 확인)</option>
              </select>
            </div>
            <div class="field">
              <label for="apr-new-cat">유형</label>
              <select id="apr-new-cat">${catOpts}</select>
            </div>
            <div class="field">
              <label for="apr-new-impact">영향도</label>
              <select id="apr-new-impact">
                <option value="high">상 (High)</option>
                <option value="medium" selected>중 (Medium)</option>
                <option value="low">하 (Low)</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="apr-new-title">안건 제목 *</label>
            <input type="text" id="apr-new-title" placeholder="예: HSPC v9.6 스펙 확정 또는 매매 계획 승인" />
          </div>
          <div class="field">
            <label for="apr-new-summary">요약 (1~2줄)</label>
            <input type="text" id="apr-new-summary" placeholder="핵심 변경점 또는 실행 요약" />
          </div>
          <div class="field">
            <label for="apr-new-detail">상세 스펙 · 의도 · 리스크</label>
            <textarea id="apr-new-detail" rows="4" placeholder="의도 → 변경 범위 → 리스크/영향 순으로 기재"></textarea>
          </div>
          <div class="apr-form-grid-2">
            <div class="field">
              <label for="apr-new-cond">유효 조건 (시세·검증 조건)</label>
              <input type="text" id="apr-new-cond" placeholder="예: 종가 17,000원 이상 유지 / 무손실 검증" />
            </div>
            <div class="field">
              <label for="apr-new-src">참조 문서 경로</label>
              <input type="text" id="apr-new-src" placeholder="예: 10 실적발표/plan.md" />
            </div>
          </div>
          <div class="apr-modal-actions" style="justify-content:flex-end;">
            <button type="button" class="btn btn-sm" id="apr-create-cancel">취소</button>
            <button type="button" class="btn btn-primary btn-sm" id="apr-create-submit">결재 상신</button>
          </div>
        </div>
      </div>
    `;
  }

  function render(state) {
    const root = $("approvals-app-root");
    updateBadge(state);
    if (!root) return;
    const list = ensureList(state);
    const todayStr = getTodayStr();

    const pendingCnt = list.filter((i) => i.status === "PENDING").length;
    const todayApprovedCnt = list.filter((i) => i.status === "APPROVED" && String(i.decidedAt || "").startsWith(todayStr)).length;
    const rejectedCnt = list.filter((i) => i.status === "REJECTED").length;
    const holdCnt = list.filter((i) => i.status === "HOLD").length;

    const filtered = list
      .filter((i) => ui.statusFilter === "ALL" || i.status === ui.statusFilter)
      .filter((i) => ui.divisionFilter === "ALL" || i.division === ui.divisionFilter)
      .slice()
      .sort((a, b) => {
        const pDiff = (a.status === "PENDING" ? 0 : 1) - (b.status === "PENDING" ? 0 : 1);
        if (pDiff !== 0) return pDiff;
        return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
      });

    const timeline = list
      .filter((i) => i.status !== "PENDING" && i.decidedAt)
      .slice()
      .sort((a, b) => String(b.decidedAt || "").localeCompare(String(a.decidedAt || "")))
      .slice(0, 10);

    const statusTabs = [
      { key: "ALL", label: `전체 (${list.length})` },
      { key: "PENDING", label: `대기 (${pendingCnt})` },
      { key: "APPROVED", label: `승인 (${list.filter((i) => i.status === "APPROVED").length})` },
      { key: "REJECTED", label: `반려 (${rejectedCnt})` },
      { key: "HOLD", label: `보류 (${holdCnt})` }
    ];
    const divOpts = Object.entries(DIVISIONS)
      .map(([k, v]) => `<option value="${k}" ${ui.divisionFilter === k ? "selected" : ""}>${esc(v.label)}</option>`)
      .join("");

    const cardsHtml = filtered.length
      ? filtered.map((item) => {
          const div = DIVISIONS[item.division] || DIVISIONS.operations;
          const lvl = LEVELS[item.level] || LEVELS.L3;
          const imp = IMPACTS[item.impact] || IMPACTS.medium;
          const st = STATUSES[item.status] || STATUSES.PENDING;
          return `
            <button type="button" class="apr-card ${item.status === "PENDING" ? "is-pending" : ""}" data-apr-open="${esc(item.id)}">
              <div class="apr-card-top">
                <div class="apr-badge-row">
                  <span class="apr-div-badge" style="color:${div.color};background:${div.soft};border-color:${div.color}33;">${esc(div.label)}</span>
                  <span class="apr-pill ${lvl.cls}">${esc(lvl.label)}</span>
                  <span class="apr-pill ${st.cls}">${esc(st.label)}</span>
                  <span class="apr-pill ${imp.cls}">${esc(imp.label)}</span>
                </div>
                <span class="apr-time tabular">${esc(fmtKstShort(item.createdAt))}</span>
              </div>
              <div class="apr-card-title">${esc(item.title)}</div>
              ${item.summary ? `<div class="apr-card-summary">${esc(item.summary)}</div>` : ""}
              <div class="apr-card-foot">
                ${item.validCondition ? `<span class="apr-cond-chip">유효조건: ${esc(item.validCondition)}</span>` : `<span class="apr-muted">${esc(CATEGORIES[item.category] || "기타")}</span>`}
                <span class="apr-open-cue">검토 · 결재 →</span>
              </div>
            </button>
          `;
        }).join("")
      : `
        <div class="apr-empty card">
          <div class="apr-empty-title">표시할 결재 안건이 없습니다</div>
          <div class="page-subtitle">우측 상단 <strong>+ 새 안건 등록</strong> 또는 <strong>JSON 가져오기</strong>로 Level 3 승인 안건을 상신하세요.</div>
        </div>
      `;

    const timelineHtml = timeline.length
      ? timeline.map((it) => {
          const st = STATUSES[it.status] || STATUSES.PENDING;
          return `
            <div class="apr-tl-row" data-apr-open="${esc(it.id)}">
              <span class="apr-pill ${st.cls}">${esc(st.label)}</span>
              <div class="apr-tl-main">
                <div class="apr-tl-title">${esc(it.title)}</div>
                ${it.comment ? `<div class="apr-tl-cmt">${esc(it.comment)}</div>` : ""}
              </div>
              <span class="apr-time tabular">${esc(fmtKstShort(it.decidedAt))}</span>
            </div>
          `;
        }).join("")
      : `<div class="page-subtitle" style="padding:8px 0;">아직 처리된 결재 이력이 없습니다.</div>`;

    const selectedItem = ui.selectedId ? list.find((i) => i.id === ui.selectedId) : null;

    root.innerHTML = `
      <div class="apr-kpi-grid tabular">
        <div class="card apr-kpi-card is-pending">
          <div class="apr-kpi-label">대기 중</div>
          <div class="apr-kpi-val">${pendingCnt}<span class="apr-kpi-unit">건</span></div>
        </div>
        <div class="card apr-kpi-card is-approved">
          <div class="apr-kpi-label">오늘 승인</div>
          <div class="apr-kpi-val">${todayApprovedCnt}<span class="apr-kpi-unit">건</span></div>
        </div>
        <div class="card apr-kpi-card is-rejected">
          <div class="apr-kpi-label">반려 · 수정요청</div>
          <div class="apr-kpi-val">${rejectedCnt}<span class="apr-kpi-unit">건</span></div>
        </div>
        <div class="card apr-kpi-card is-hold">
          <div class="apr-kpi-label">보류</div>
          <div class="apr-kpi-val">${holdCnt}<span class="apr-kpi-unit">건</span></div>
        </div>
      </div>

      ${renderCommandCenter(state)}

      <div class="card apr-toolbar-card">
        <div class="apr-status-tabs">
          ${statusTabs.map((t) => `<button type="button" class="btn btn-sm apr-tab-btn ${ui.statusFilter === t.key ? "btn-primary" : ""}" data-apr-status="${t.key}">${esc(t.label)}</button>`).join("")}
        </div>
        <div class="apr-toolbar-right">
          <select id="apr-div-filter" class="apr-select">
            <option value="ALL" ${ui.divisionFilter === "ALL" ? "selected" : ""}>전체 사업부</option>
            ${divOpts}
          </select>
          <button type="button" class="btn btn-primary btn-sm" id="apr-btn-new">+ 새 안건 등록</button>
        </div>
      </div>

      <div class="apr-list">${cardsHtml}</div>

      <div class="card apr-footer-card">
        <div class="card-header" style="margin-bottom:10px;">
          <h2 class="card-title">최근 결재 이력</h2>
          <div class="apr-export-row">
            <button type="button" class="btn btn-sm" id="apr-btn-copy-md">결재 결과 복사 (MD)</button>
            <button type="button" class="btn btn-sm" id="apr-btn-export-json">JSON 내보내기</button>
            <label class="btn btn-sm" style="margin:0;cursor:pointer;">
              JSON 가져오기
              <input type="file" id="apr-input-import-json" accept=".json" style="display:none;" />
            </label>
          </div>
        </div>
        <div class="apr-tl-list">${timelineHtml}</div>
      </div>

      ${selectedItem ? renderDetailModal(selectedItem) : ""}
      ${ui.showCreateModal ? renderCreateModal() : ""}
    `;

    bindEvents(root, state);
  }

  function bindEvents(root, state) {
    const list = ensureList(state);

    root.querySelectorAll("[data-apr-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ui.statusFilter = btn.dataset.aprStatus || "ALL";
        render(state);
      });
    });

    const divSel = $("apr-div-filter");
    if (divSel) {
      divSel.addEventListener("change", () => {
        ui.divisionFilter = divSel.value || "ALL";
        render(state);
      });
    }

    const ccRefresh = $("cc-refresh-btn");
    if (ccRefresh) {
      ccRefresh.addEventListener("click", () => {
        if (hooks && typeof hooks.onRefresh === "function") {
          hooks.onRefresh();
        }
      });
    }

    const ccToggle = $("cc-toggle-btn");
    if (ccToggle) {
      ccToggle.addEventListener("click", () => {
        ui.showCommandCenter = !ui.showCommandCenter;
        render(state);
      });
    }

    const newBtn = $("apr-btn-new");
    if (newBtn) {
      newBtn.addEventListener("click", () => {
        ui.showCreateModal = true;
        ui.selectedId = null;
        render(state);
      });
    }

    root.querySelectorAll("[data-apr-open]").forEach((el) => {
      el.addEventListener("click", () => {
        ui.selectedId = el.dataset.aprOpen;
        ui.showCreateModal = false;
        render(state);
      });
    });

    const copyBtn = $("apr-btn-copy-md");
    if (copyBtn) copyBtn.addEventListener("click", () => copyMarkdown(state));

    const expBtn = $("apr-btn-export-json");
    if (expBtn) expBtn.addEventListener("click", () => exportJson(state));

    const impInput = $("apr-input-import-json");
    if (impInput) {
      impInput.addEventListener("change", (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            const incoming = parseIncomingApprovals(parsed);
            if (!incoming) throw new Error("유효한 approvals JSON 형식이 아닙니다.");
            const map = new Map(list.map((it) => [it.id, it]));
            let added = 0;
            incoming.forEach((raw) => {
              const norm = normalizeItem(raw, Array.from(map.values()));
              if (norm) {
                map.set(norm.id, norm);
                added += 1;
              }
            });
            state.approvals = Array.from(map.values());
            if (hooks && hooks.onMutate) hooks.onMutate();
            toast(`결재 JSON ${added}건 반영 완료`);
            render(state);
          } catch (err) {
            toast(err.message || "JSON 가져오기 실패");
          } finally {
            e.target.value = "";
          }
        };
        reader.readAsText(file, "utf-8");
      });
    }

    // Detail modal
    const detailBg = $("apr-detail-backdrop");
    const detailClose = $("apr-detail-close");
    if (detailClose) detailClose.addEventListener("click", () => { ui.selectedId = null; render(state); });
    if (detailBg) {
      detailBg.addEventListener("click", (e) => {
        if (e.target === detailBg) { ui.selectedId = null; render(state); }
      });
    }
    root.querySelectorAll("[data-apr-decide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = list.find((i) => i.id === ui.selectedId);
        if (!item) return;
        const nextStatus = btn.dataset.aprDecide;
        if (!STATUSES[nextStatus]) return;
        const cmtEl = $("apr-decision-comment");
        item.comment = cmtEl ? cmtEl.value.trim() : item.comment;
        item.status = nextStatus;
        item.decidedAt = getKstIsoNow();
        ui.selectedId = null;
        if (hooks && hooks.onMutate) hooks.onMutate();
        toast(`[${STATUSES[nextStatus].label}] 처리되었습니다.`);
        render(state);
      });
    });
    const delBtn = $("apr-btn-delete");
    if (delBtn) {
      delBtn.addEventListener("click", () => {
        const targetId = ui.selectedId;
        if (!targetId) return;
        if (!confirm("이 결재 안건을 삭제할까요?")) return;
        const idx = list.findIndex((i) => i.id === targetId);
        if (idx >= 0) {
          list.splice(idx, 1);
          if (hooks && hooks.onDelete) hooks.onDelete(targetId);
          if (hooks && hooks.onMutate) hooks.onMutate();
          toast("결재 안건을 삭제했습니다.");
        }
        ui.selectedId = null;
        render(state);
      });
    }

    // Create modal
    const createBg = $("apr-create-backdrop");
    const createClose = $("apr-create-close");
    const createCancel = $("apr-create-cancel");
    const closeCreate = () => { ui.showCreateModal = false; render(state); };
    if (createClose) createClose.addEventListener("click", closeCreate);
    if (createCancel) createCancel.addEventListener("click", closeCreate);
    if (createBg) {
      createBg.addEventListener("click", (e) => {
        if (e.target === createBg) closeCreate();
      });
    }
    const submitBtn = $("apr-create-submit");
    if (submitBtn) {
      submitBtn.addEventListener("click", () => {
        const title = ($("apr-new-title")?.value || "").trim();
        if (!title) {
          toast("안건 제목을 입력하세요.");
          return;
        }
        const item = normalizeItem({
          id: nextId(list),
          division: $("apr-new-div")?.value || "operations",
          level: $("apr-new-level")?.value || "L3",
          category: $("apr-new-cat")?.value || "spec_lock",
          impact: $("apr-new-impact")?.value || "medium",
          title,
          summary: $("apr-new-summary")?.value || "",
          detail: $("apr-new-detail")?.value || "",
          validCondition: $("apr-new-cond")?.value || "",
          sourcePath: $("apr-new-src")?.value || "",
          status: "PENDING",
          createdAt: getKstIsoNow(),
          decidedAt: null,
          comment: ""
        }, list);
        if (item) {
          list.unshift(item);
          ui.showCreateModal = false;
          if (hooks && hooks.onMutate) hooks.onMutate();
          toast("새 결재 안건을 상신했습니다.");
          render(state);
        }
      });
    }
  }

  function init(config) {
    hooks = config;
    const state = hooks.getState();
    ensureList(state);
    updateBadge(state);
    render(state);
  }

  return {
    init,
    render,
    updateBadge,
    getPendingCount,
    sendNtfyForNewPending,
    copyMarkdown,
    exportJson,
    normalizeItem,
    parseIncomingApprovals,
    mergeFromRemote,
    buildExportPayload
  };
})();
