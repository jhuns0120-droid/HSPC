/**
 * HSPC Corp. v10.2.7 — Gemini Room Launcher (Layer 2)
 * - Strictly synchronous window.open(url, "_blank", "noopener") inside click handler
 *   to prevent mobile popup blocking (zero await before window.open).
 * - Zero hardcoded chat URLs or personal KRW figures; reads only localStorage hspc_gemini_urls_v1.
 */
window.HSPC = window.HSPC || {};

window.HSPC.GeminiLauncher = (function () {
  const STORAGE_KEY = "hspc_gemini_urls_v1";
  const ROOMS = Object.freeze([
    { key: "secretary", label: "비서" },
    { key: "rnd", label: "R&D" },
    { key: "hc", label: "헬스케어" },
    { key: "fin", label: "자산관리" },
    { key: "media", label: "미디어" },
    { key: "ops", label: "경영지원" }
  ]);
  const ROOM_LABEL_MAP = ROOMS.reduce((acc, r) => {
    acc[r.key] = r.label;
    return acc;
  }, {});

  function isValidHttpUrl(raw) {
    if (typeof raw !== "string") return false;
    const s = raw.trim();
    return /^https?:\/\/\S+$/i.test(s);
  }

  function getStorage(storageOpt) {
    if (storageOpt && typeof storageOpt.getItem === "function") return storageOpt;
    try {
      if (typeof window !== "undefined" && window.localStorage) return window.localStorage;
    } catch (_) {}
    return null;
  }

  function loadUrls(storageOpt) {
    const store = getStorage(storageOpt);
    if (!store) return {};
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      const out = {};
      Object.keys(parsed).forEach((k) => {
        if (ROOM_LABEL_MAP[k] && isValidHttpUrl(parsed[k])) {
          out[k] = String(parsed[k]).trim();
        }
      });
      return out;
    } catch (_) {
      return {};
    }
  }

  function saveUrls(urlMap, storageOpt) {
    const out = {};
    if (urlMap && typeof urlMap === "object") {
      Object.keys(urlMap).forEach((k) => {
        if (ROOM_LABEL_MAP[k] && isValidHttpUrl(urlMap[k])) {
          out[k] = String(urlMap[k]).trim();
        }
      });
    }
    const store = getStorage(storageOpt);
    if (store && typeof store.setItem === "function") {
      try {
        store.setItem(STORAGE_KEY, JSON.stringify(out));
      } catch (_) {}
    }
    return out;
  }

  function getUrl(roomKey, storageOpt) {
    const map = loadUrls(storageOpt);
    return map[roomKey] || "";
  }

  function formatStudyDuration(mins) {
    const m = Math.max(0, Math.round(Number(mins) || 0));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return `${h}h ${rem}m`;
  }

  function buildPrompt(roomKey, state, customPrompt) {
    if (typeof customPrompt === "string" && customPrompt.trim()) {
      return customPrompt.trim();
    }
    const st = state && typeof state === "object" ? state : {};
    const label = ROOM_LABEL_MAP[roomKey] || "비서";
    const dateStr = (window.HSPC && typeof window.HSPC.getTodayLocalStr === "function")
      ? window.HSPC.getTodayLocalStr()
      : (st.activeDraft && st.activeDraft.date) || "";
    const recToday = (Array.isArray(st.dailyRecords) ? st.dailyRecords.find((r) => r && r.date === dateStr) : null)
      || (st.partialRecords && dateStr ? st.partialRecords[dateStr] : null)
      || (st.activeDraft && st.activeDraft.date === dateStr ? st.activeDraft : null);
    const rnd = recToday && recToday.actuals && recToday.actuals.rnd ? recToday.actuals.rnd : {};
    const doneU = Math.max(0, Math.round(Number(rnd.completedPages) || 0));
    const guidU = Math.max(0, Math.round(Number(rnd.guidancePages) || 0));
    const studyMin = Math.max(0, Math.round(Number(rnd.studyMinutes) || 0));
    const parts = [`[HSPC ${label}]`, dateStr ? `기준일 ${dateStr}` : ""];
    if (roomKey === "rnd" || roomKey === "secretary") {
      parts.push(`R&D ${doneU}/${guidU}단위 · 순공 ${formatStudyDuration(studyMin)}`);
    } else if (roomKey === "hc") {
      const hc = recToday && recToday.actuals && recToday.actuals.healthcare ? recToday.actuals.healthcare : {};
      const prot = Math.max(0, Math.round(Number(hc.proteinG) || 0));
      const kcal = Math.max(0, Math.round(Number(hc.kcal) || 0));
      parts.push(`단백질 ${prot}g · 열량 ${kcal}kcal`);
    } else if (roomKey === "ops") {
      const inf = recToday && recToday.actuals && recToday.actuals.infra ? recToday.actuals.infra : {};
      const sleepMin = Math.max(0, Math.round(Number(inf.totalSleepMinutes) || 0));
      const reg = Math.round(Number(inf.regularityScore) || 0);
      parts.push(`수면 ${formatStudyDuration(sleepMin)} · 규칙성 ${reg}`);
    } else {
      parts.push("현황 점검 및 다음 실행 요청");
    }
    return parts.filter(Boolean).join(" | ");
  }

  function copyTextNonBlocking(text, clipboardWriterOpt) {
    if (typeof clipboardWriterOpt === "function") {
      try {
        clipboardWriterOpt(String(text || ""));
        return true;
      } catch (_) {
        return false;
      }
    }
    let copied = false;
    try {
      if (typeof document !== "undefined" && document.body && typeof document.execCommand === "function") {
        const ta = document.createElement("textarea");
        ta.value = String(text || "");
        ta.setAttribute("readonly", "readonly");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        ta.style.top = "0";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        copied = Boolean(document.execCommand("copy"));
        ta.remove();
      }
    } catch (_) {}
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        const p = navigator.clipboard.writeText(String(text || ""));
        if (p && typeof p.catch === "function") p.catch(() => {});
        copied = true;
      }
    } catch (_) {}
    return copied;
  }

  function notify(toastFnOpt, msg) {
    const fn = typeof toastFnOpt === "function"
      ? toastFnOpt
      : (window.HSPC && typeof window.HSPC.showToast === "function" ? window.HSPC.showToast : null);
    if (fn) {
      try { fn(msg); } catch (_) {}
    }
  }

  function launch(roomKey, opts) {
    const o = opts || {};
    const url = (o.url && isValidHttpUrl(o.url)) ? String(o.url).trim() : getUrl(roomKey, o.storage);
    if (!url) {
      notify(o.showToast, "설정 탭에서 채팅방 URL을 먼저 등록하세요.");
      return { ok: false, reason: "missing_url", roomKey, copied: false, opened: false, sync: true };
    }
    const prompt = buildPrompt(roomKey, o.state, o.prompt);
    const copied = copyTextNonBlocking(prompt, o.clipboardWriter);
    const openFn = typeof o.openImpl === "function"
      ? o.openImpl
      : (typeof window !== "undefined" && typeof window.open === "function" ? window.open : null);
    let opened = false;
    if (openFn) {
      try {
        openFn(url, "_blank", "noopener");
        opened = true;
      } catch (_) {}
    }
    notify(o.showToast, "프롬프트 복사 · 채팅방 열기");
    return { ok: true, roomKey, url, prompt, copied, opened, sync: true };
  }

  function escapeAttr(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderSettingsCard(containerEl, opts) {
    if (!containerEl) return;
    const o = opts || {};
    const saved = loadUrls(o.storage);
    const rowsHtml = ROOMS.map((r) => `
      <div class="gemini-url-row">
        <label class="gemini-url-label" for="gemini-url-${r.key}">${escapeAttr(r.label)}</label>
        <input type="url" id="gemini-url-${r.key}" data-gemini-url-key="${r.key}" value="${escapeAttr(saved[r.key] || "")}" placeholder="https://..." autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
        <button type="button" class="btn btn-sm" data-gemini-launch="${r.key}">열기</button>
      </div>
    `).join("");
    containerEl.innerHTML = `
      ${rowsHtml}
      <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
        <button type="button" class="btn btn-primary btn-sm" id="btn-gemini-urls-save">저장</button>
      </div>
    `;
    const saveBtn = containerEl.querySelector("#btn-gemini-urls-save");
    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const nextMap = {};
        containerEl.querySelectorAll("[data-gemini-url-key]").forEach((inp) => {
          const k = inp.dataset.geminiUrlKey;
          const val = String(inp.value || "").trim();
          if (k && isValidHttpUrl(val)) nextMap[k] = val;
        });
        const clean = saveUrls(nextMap, o.storage);
        containerEl.querySelectorAll("[data-gemini-url-key]").forEach((inp) => {
          inp.value = clean[inp.dataset.geminiUrlKey] || "";
        });
        notify(o.showToast, "채팅방 URL 저장 완료");
      });
    }
    containerEl.querySelectorAll("[data-gemini-launch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.geminiLaunch;
        const inp = containerEl.querySelector(`[data-gemini-url-key="${k}"]`);
        const liveVal = inp ? String(inp.value || "").trim() : "";
        const st = typeof o.getState === "function" ? o.getState() : undefined;
        launch(k, {
          url: isValidHttpUrl(liveVal) ? liveVal : undefined,
          state: st,
          storage: o.storage,
          showToast: o.showToast
        });
      });
    });
  }

  return {
    STORAGE_KEY,
    ROOMS,
    isValidHttpUrl,
    loadUrls,
    saveUrls,
    getUrl,
    buildPrompt,
    launch,
    renderSettingsCard
  };
})();
