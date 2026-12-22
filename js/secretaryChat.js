/**
 * HSPC Corp. In-App Secretary Chat Drawer (v9.7 Phase 2)
 * - Stores free Google AI Studio Gemini API key strictly in localStorage ('hspc_gemini_api_key').
 * - NEVER writes the API key into hspc-state.json, GitHub Gist, or JSON backups.
 * - Sends API key exclusively via 'x-goog-api-key' HTTP header.
 * - Supports Tier 1 1-Tap confirmation cards (create_handoff, decide_approval).
 * - Blocks Tier 3 hard redlines (trades, external sends, file deletion, overwriting hspc-state.json).
 */
window.HSPC = window.HSPC || {};

window.HSPC.SecretaryChat = (function () {
  const GEMINI_KEY_STORAGE = "hspc_gemini_api_key";
  const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:generateContent";

  const TIER3_BLOCK_PATTERNS = [
    /매수|매도|주문|송금|이체|체결|주식\s*거래/i,
    /메일\s*발송|이메일\s*보내|문자\s*보내|메시지\s*발송|외부\s*전송/i,
    /파일\s*삭제|폴더\s*삭제|rm\s+-rf|Remove-Item|hspc-state\.json.*덮어/i
  ];

  let hooks = null;
  let isOpen = false;
  let isSending = false;
  let messages = [
    {
      role: "assistant",
      text: "비서 채팅이 준비되었습니다. 결재 현황 조회, 사업부 인계 티켓 발행, 승인/반려 결정을 지시할 수 있습니다."
    }
  ];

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

  function getApiKey() {
    try {
      return String(localStorage.getItem(GEMINI_KEY_STORAGE) || "").trim();
    } catch (_) {
      return "";
    }
  }

  function saveApiKey(raw) {
    const val = String(raw || "").trim();
    let error = "";
    try {
      if (val) {
        if (window.HSPC && typeof window.HSPC.safeStorageSet === "function") {
          window.HSPC.safeStorageSet(GEMINI_KEY_STORAGE, val);
        } else {
          localStorage.setItem(GEMINI_KEY_STORAGE, val);
        }
      } else {
        localStorage.removeItem(GEMINI_KEY_STORAGE);
      }
    } catch (err) {
      error = err && err.name === "QuotaExceededError"
        ? "브라우저 localStorage 5MB 용량 한도를 초과했습니다. 설정에서 백업 후 불필요한 캐시를 정리해 주세요."
        : (err && err.message ? err.message : "브라우저 저장소 쓰기 오류");
    }
    const stored = getApiKey();
    const ok = val ? stored === val : stored === "";
    if (!ok && !error) {
      error = "저장 검증 실패(localStorage 용량 부족 또는 브라우저 저장 차단).";
    }
    updateKeyStatusUi();
    return { ok, cleared: !val, error };
  }

  function updateKeyStatusUi() {
    const hasKey = Boolean(getApiKey());
    const badge = $("sec-api-badge");
    if (badge) {
      badge.textContent = hasKey ? "설정됨 (로컬 전용)" : "미설정";
      badge.className = `badge ${hasKey ? "badge-up" : "badge-neutral"}`;
    }
    const input = $("sec-gemini-api-key");
    if (input && document.activeElement !== input) {
      input.value = hasKey ? getApiKey() : "";
    }
  }

  function isTier3Blocked(text) {
    return TIER3_BLOCK_PATTERNS.some((re) => re.test(String(text || "")));
  }

  function getKstIsoNow() {
    const d = new Date();
    const kstMs = d.getTime() + 9 * 60 * 60 * 1000;
    const k = new Date(kstMs);
    const pad = (n) => String(n).padStart(2, "0");
    return `${k.getUTCFullYear()}-${pad(k.getUTCMonth() + 1)}-${pad(k.getUTCDate())}T${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}:${pad(k.getUTCSeconds())}+09:00`;
  }

  function nextHandoffId(existing) {
    const ymd = getKstIsoNow().slice(0, 10).replace(/-/g, "");
    const prefix = `ho-${ymd}-`;
    let maxSeq = 0;
    (existing || []).forEach((h) => {
      if (h && typeof h.id === "string" && h.id.startsWith(prefix)) {
        const n = Number(h.id.slice(prefix.length));
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
  }

  function buildContextSnapshot(state, bundle) {
    const approvals = (bundle?.approvals?.items)
      || (Array.isArray(bundle?.approvals) ? bundle.approvals : null)
      || (Array.isArray(state?.approvals) ? state.approvals : []);
    const pending = approvals.filter((a) => String(a?.status || "").toUpperCase() === "PENDING");
    const divMap = bundle?.agentStatus?.divisions || state?.orchestration?.agentStatus?.divisions || {};
    const handoffs = Array.isArray(bundle?.handoffs?.handoffs)
      ? bundle.handoffs.handoffs
      : (Array.isArray(state?.orchestration?.handoffs) ? state.orchestration.handoffs : []);
    const openHo = handoffs.filter((h) => String(h?.status || "").toUpperCase() !== "DONE");
    const latestRec = Array.isArray(state?.dailyRecords) && state.dailyRecords.length
      ? state.dailyRecords[state.dailyRecords.length - 1]
      : null;

    return JSON.stringify({
      nowKst: getKstIsoNow(),
      latestDailyClose: latestRec ? { date: latestRec.date, close: latestRec.market?.close, changePct: latestRec.market?.changePct } : null,
      divisions: Object.keys(divMap).map((k) => ({
        key: k,
        status: divMap[k]?.status,
        stage: divMap[k]?.stage,
        task: divMap[k]?.currentTask
      })),
      pendingApprovals: pending.slice(0, 12).map((a) => ({
        id: a.id, division: a.division, level: a.level, title: a.title, summary: a.summary
      })),
      openHandoffs: openHo.slice(0, 12).map((h) => ({
        id: h.id, from: h.from, to: h.to, priority: h.priority, status: h.status, title: h.title
      }))
    }, null, 2);
  }

  function extractActionBlock(replyText) {
    const raw = String(replyText || "");
    const m = raw.match(/```json\s*([\s\S]*?)```/i);
    if (!m) return { cleanText: raw, action: null };
    try {
      const parsed = JSON.parse(m[1].trim());
      if (parsed && (parsed.type === "create_handoff" || parsed.type === "decide_approval")) {
        const cleanText = raw.replace(m[0], "").trim();
        return { cleanText, action: parsed };
      }
    } catch (_) {}
    return { cleanText: raw, action: null };
  }

  async function executeTier1Action(action, msgIdx) {
    const state = hooks ? hooks.getState() : null;
    const CS = window.HSPC.CloudSync;
    const AC = window.HSPC.ApprovalsController;
    if (!state || !action) return;

    if (action.type === "create_handoff") {
      if (isTier3Blocked(`${action.title || ""} ${action.detail || ""}`)) {
        messages.push({ role: "assistant", text: "Tier 3 보안 레드라인에 해당하여 자동 실행이 차단되었습니다." });
        render();
        return;
      }
      const existing = (state.orchestration && Array.isArray(state.orchestration.handoffs))
        ? state.orchestration.handoffs.slice()
        : [];
      const ho = {
        id: nextHandoffId(existing),
        from: String(action.from || "orchestrator"),
        to: String(action.to || "operations"),
        title: String(action.title || "신규 인계 요청").trim(),
        detail: String(action.detail || "").trim(),
        priority: String(action.priority || "P1").toUpperCase(),
        status: "OPEN",
        targetRelease: String(action.targetRelease || "v9.7"),
        createdAt: getKstIsoNow(),
        updatedAt: getKstIsoNow()
      };
      existing.push(ho);
      if (!state.orchestration) state.orchestration = { updatedAt: null, agentStatus: null, handoffs: [] };
      state.orchestration.handoffs = existing;
      state.orchestration.updatedAt = ho.updatedAt;

      let synced = false;
      if (CS && CS.isConfigured() && typeof CS.pushHandoffsFile === "function") {
        try {
          const out = await CS.pushHandoffsFile({ handoffs: existing });
          if (out && Array.isArray(out.handoffs)) state.orchestration.handoffs = out.handoffs;
          synced = true;
        } catch (err) {
          messages.push({ role: "assistant", text: `Gist 인계 티켓 발행 실패: ${err.message}` });
          render();
          return;
        }
      }
      if (hooks.onStateMutated) hooks.onStateMutated("orchestration");
      if (messages[msgIdx]) messages[msgIdx].actionDone = true;
      messages.push({
        role: "assistant",
        text: `티켓 [${ho.id}] (${ho.from} → ${ho.to}) 발행 완료${synced ? " · Gist 동기화됨" : " · 로컬 반영됨"}.`
      });
      render();
      return;
    }

    if (action.type === "decide_approval") {
      const targetId = String(action.id || "").trim();
      const decision = String(action.decision || "").toUpperCase();
      if (!targetId || !["APPROVED", "REJECTED", "HOLD"].includes(decision)) return;
      if (!Array.isArray(state.approvals)) state.approvals = [];
      const item = state.approvals.find((a) => a && a.id === targetId);
      if (!item) {
        messages.push({ role: "assistant", text: `결재 안건 ${targetId}을(를) 찾을 수 없습니다.` });
        render();
        return;
      }
      item.status = decision;
      item.decidedAt = getKstIsoNow();
      if (action.comment) item.comment = String(action.comment).trim();
      if (AC && typeof AC.buildExportPayload === "function" && CS && CS.isConfigured() && typeof CS.pushApprovalsFile === "function") {
        try {
          await CS.pushApprovalsFile(AC.buildExportPayload(state));
        } catch (_) {}
      }
      if (hooks.onStateMutated) hooks.onStateMutated("approvals");
      if (AC) AC.render(state);
      if (messages[msgIdx]) messages[msgIdx].actionDone = true;
      messages.push({ role: "assistant", text: `안건 [${targetId}] ${decision} 처리 완료.` });
      render();
    }
  }

  async function sendMessage(userText) {
    const text = String(userText || "").trim();
    if (!text || isSending) return;
    messages.push({ role: "user", text });
    render();

    if (isTier3Blocked(text)) {
      messages.push({
        role: "assistant",
        text: "Tier 3 하드 레드라인(실거래 주문, 외부 메일/메시지 발송, 파일 삭제, hspc-state.json 덮어쓰기)에 해당하는 요청은 비서 채팅에서 실행할 수 없습니다."
      });
      render();
      return;
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      messages.push({
        role: "assistant",
        text: "무료 Gemini API 키가 설정되지 않았습니다. 설정 탭의 '인앱 비서 (Gemini API)' 카드에 키를 저장하세요. (localStorage 전용 저장)"
      });
      render();
      return;
    }

    isSending = true;
    render();
    try {
      const state = hooks ? hooks.getState() : null;
      const CS = window.HSPC.CloudSync;
      let bundle = null;
      if (CS && CS.isConfigured() && typeof CS.pullBundle === "function") {
        try { bundle = await CS.pullBundle(); } catch (_) {}
      }
      const ctx = buildContextSnapshot(state, bundle);
      const sysPrompt = [
        "너는 HSPC Corp. 전사 비서(오케스트레이터)다.",
        "간결하고 사실적인 한국어로 답변하고, 장식용 이모지는 쓰지 않는다.",
        "절대 금지(Tier 3): 매매 주문, 외부 발송, 파일 삭제, hspc-state.json 덮어쓰기.",
        "사용자가 사업부 인계 티켓 발행(create_handoff)이나 결재 승인/반려/보류(decide_approval)를 명확히 지시한 경우에만, 답변 맨 끝에 아래 JSON 코드블록 1개를 덧붙여 1-Tap 확인 카드로 제안한다.",
        "예시1: ```json\n{\"type\":\"create_handoff\",\"from\":\"orchestrator\",\"to\":\"operations\",\"priority\":\"P1\",\"title\":\"제목\",\"detail\":\"상세\",\"targetRelease\":\"v9.7\"}\n```",
        "예시2: ```json\n{\"type\":\"decide_approval\",\"id\":\"apr-...\",\"decision\":\"APPROVED\",\"comment\":\"코멘트\"}\n```",
        `현재 실시간 컨텍스트:\n${ctx}`
      ].join("\n\n");

      const res = await fetch(GEMINI_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sysPrompt }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 1024 }
        })
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        throw new Error(`Gemini API 오류 (HTTP ${res.status}): ${errBody.slice(0, 120)}`);
      }
      const data = await res.json();
      const rawReply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "응답이 비어 있습니다.";
      const { cleanText, action } = extractActionBlock(rawReply);
      messages.push({ role: "assistant", text: cleanText || "요청을 확인했습니다.", action });
    } catch (err) {
      messages.push({ role: "assistant", text: err.message || "비서 응답 호출 중 오류가 발생했습니다." });
    } finally {
      isSending = false;
      render();
    }
  }

  function render() {
    const drawer = $("secretary-chat-drawer");
    if (!drawer) return;
    drawer.classList.toggle("is-open", isOpen);
    const listEl = $("sec-chat-messages");
    if (listEl) {
      listEl.innerHTML = messages.map((m, idx) => {
        const roleCls = m.role === "user" ? "is-user" : "is-assistant";
        let actionHtml = "";
        if (m.action && !m.actionDone) {
          const isHo = m.action.type === "create_handoff";
          const label = isHo
            ? `인계 티켓 발행: ${m.action.to || "operations"} · ${m.action.title || ""}`
            : `결재 처리: ${m.action.id || ""} → ${m.action.decision || ""}`;
          actionHtml = `
            <div class="sec-action-card">
              <div class="sec-action-title">${esc(label)}</div>
              <button type="button" class="btn btn-primary btn-sm" data-sec-exec="${idx}">1-Tap 실행 확인</button>
            </div>
          `;
        } else if (m.action && m.actionDone) {
          actionHtml = `<div class="sec-action-body">실행 완료</div>`;
        }
        return `
          <div class="sec-msg ${roleCls}">
            <div class="sec-msg-bubble">${esc(m.text)}</div>
            ${actionHtml}
          </div>
        `;
      }).join("");
      listEl.scrollTop = listEl.scrollHeight;

      listEl.querySelectorAll("[data-sec-exec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.secExec);
          if (messages[idx] && messages[idx].action) {
            executeTier1Action(messages[idx].action, idx);
          }
        });
      });
    }
    const sendBtn = $("btn-sec-send") || $("sec-chat-send");
    if (sendBtn) {
      sendBtn.disabled = isSending;
      sendBtn.textContent = isSending ? "응답 중..." : "전송";
    }
  }

  function toggle(forceOpen) {
    isOpen = typeof forceOpen === "boolean" ? forceOpen : !isOpen;
    render();
  }

  function init(config) {
    hooks = config;
    updateKeyStatusUi();

    const saveKeyBtn = $("btn-sec-save-key");
    if (saveKeyBtn) {
      saveKeyBtn.addEventListener("click", () => {
        const val = $("sec-gemini-api-key")?.value || "";
        const res = saveApiKey(val);
        const msg = $("sec-api-msg");
        if (msg) {
          if (res.cleared) {
            msg.style.color = "";
            msg.textContent = "API 키가 삭제되었습니다.";
          } else if (res.ok) {
            msg.style.color = "#047857";
            msg.textContent = "저장 완료 (이 브라우저 localStorage 전용, Gist/백업 제외)";
          } else {
            msg.style.color = "#be123c";
            msg.textContent = `저장 실패: ${res.error}`;
          }
        }
      });
    }
    const clearKeyBtn = $("btn-sec-clear-key");
    if (clearKeyBtn) {
      clearKeyBtn.addEventListener("click", () => {
        saveApiKey("");
        const msg = $("sec-api-msg");
        if (msg) {
          msg.style.color = "";
          msg.textContent = "API 키가 삭제되었습니다.";
        }
      });
    }

    const openBtn = $("btn-open-secretary-chat");
    if (openBtn) openBtn.addEventListener("click", () => toggle());
    const closeBtn = $("btn-close-secretary-chat");
    if (closeBtn) closeBtn.addEventListener("click", () => toggle(false));

    const clearHistBtn = $("btn-sec-clear-history");
    if (clearHistBtn) {
      clearHistBtn.addEventListener("click", () => {
        messages = [
          {
            role: "assistant",
            text: "대화를 비웠습니다. 결재 현황 조회, 사업부 인계 티켓 발행, 승인/반려 결정을 지시할 수 있습니다."
          }
        ];
        render();
      });
    }

    const form = $("sec-chat-form");
    const input = $("sec-chat-input");
    const submit = () => {
      if (!input) return;
      const val = input.value;
      input.value = "";
      sendMessage(val);
    };
    if (form) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        submit();
      });
    }
    if (input) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          submit();
        }
      });
    }
    render();
  }

  return { init, toggle, render, getApiKey, saveApiKey };
})();
