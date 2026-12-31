/* =========================================================================
 * VakYatra Parity Suite (v1.0 — VerbaVia + Sastrasvam UX & Study Ergonomics)
 * =========================================================================
 *  1. 6-8 Digit Email OTP Verification (mobile-friendly Supabase login)
 *  2. Locked Uniform Card Heights + In-Card Usage/Notes Modal Dialog
 *  3. Mobile 1-Thumb Bottom Navigation Dock (coordinated with Ambient Strip)
 *  4. Slow Audio (0.7x) Engine & Buttons (works on MP3 shards + Web Speech)
 *  5. Randomized Auto-Scrolling Conjugation Loop on Verb Cards & Studio
 *  6. Homepage SVG Daily Goal Ring + Beginner Path Picker
 *  7. 30Q Checkpoint Right-vs-Wrong Option Explanation Box
 *  8. Clean Spacebar Flip Guard (no scroll jump)
 * ========================================================================= */
(() => {
  const GOAL_KEY = "vakyatra_daily_goal_v1";
  const OTP_EMAIL_KEY = "vk_last_otp_email";

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "\x26amp;")
      .replace(/</g, "\x26lt;")
      .replace(/>/g, "\x26gt;")
      .replace(/"/g, "\x26quot;");
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getDailyGoal() {
    try {
      const n = Number(localStorage.getItem(GOAL_KEY));
      return [15, 25, 40, 60, 100].includes(n) ? n : 25;
    } catch { return 25; }
  }
  function cycleDailyGoal() {
    const steps = [15, 25, 40, 60, 100];
    const next = steps[(steps.indexOf(getDailyGoal()) + 1) % steps.length];
    try { localStorage.setItem(GOAL_KEY, String(next)); } catch {}
    renderHomeParityWidget();
    if (typeof showToast === "function") showToast(`Daily Goal set to ${next} reviews/day`, "🎯");
  }

  /* -------------------- 1. Slow Audio (0.7x) Engine (MP3 Shards + Web Speech) -------------------- */
  let slowAudioUntil = 0;
  if (!HTMLMediaElement.prototype.__vkSlowPatched) {
    HTMLMediaElement.prototype.__vkSlowPatched = true;
    const _origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      try {
        if (Date.now() < slowAudioUntil) {
          this.playbackRate = 0.7;
          this.preservesPitch = true;
        } else if (this.playbackRate === 0.7) {
          this.playbackRate = (typeof state !== "undefined" && Number(state.audioSpeed)) || 1.0;
        }
      } catch {}
      return _origPlay.apply(this, args);
    };
  }

  window.vkSpeakSlow = function (text, langId) {
    if (!text) return;
    slowAudioUntil = Date.now() + 3200;
    const lid = langId || (typeof state !== "undefined" ? state.langId : "hi");
    if (typeof window.speakText === "function") {
      window.speakText(text, lid, 0.7);
    }
  };

  /* -------------------- 2. 6-8 Digit Email OTP Verification -------------------- */
  if (typeof window.sendMagicLink === "function" && !window.sendMagicLink.__vkOtpWrapped) {
    const _origSend = window.sendMagicLink;
    window.sendMagicLink = async function (e) {
      const inp = document.getElementById("authEmailInput");
      if (inp && inp.value.trim()) {
        try { sessionStorage.setItem(OTP_EMAIL_KEY, inp.value.trim()); } catch {}
      }
      const out = await _origSend.apply(this, arguments);
      const otpInp = document.getElementById("authOtpInput");
      if (otpInp) setTimeout(() => otpInp.focus(), 120);
      return out;
    };
    window.sendMagicLink.__vkOtpWrapped = true;
  }

  window.verifyEmailOtp = async function (e) {
    if (e) e.preventDefault();
    const emailEl = document.getElementById("authEmailInput");
    const otpEl = document.getElementById("authOtpInput");
    const btn = document.getElementById("btnVerifyOtp");
    const msg = document.getElementById("authStatusMsg");

    const email = ((emailEl && emailEl.value) || sessionStorage.getItem(OTP_EMAIL_KEY) || "").trim();
    const token = String((otpEl && otpEl.value) || "").replace(/\D/g, "");

    const showMsg = (text, ok) => {
      if (!msg) return;
      msg.className = ok
        ? "p-3 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
        : "p-3 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300";
      msg.textContent = text;
    };

    if (!email || !email.includes("@")) {
      showMsg("Enter your email address above first, then enter the 6–8 digit code.", false);
      return;
    }
    if (token.length < 6 || token.length > 8) {
      showMsg("Please enter the 6 to 8 digit sign-in code sent to your email.", false);
      return;
    }

    const sb = (typeof authState !== "undefined" && authState && authState.client) || window.__vkSupabase;
    if (!sb || !sb.auth) {
      showMsg("Supabase client is still loading. Please refresh and try again.", false);
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "Verifying..."; }
    try {
      let res = await sb.auth.verifyOtp({ email, token, type: "email" });
      if (res.error) {
        res = await sb.auth.verifyOtp({ email, token, type: "magiclink" });
      }
      if (res.error) throw res.error;

      const user = (res.data && res.data.user) || (res.data && res.data.session && res.data.session.user) || null;
      if (user && typeof authState !== "undefined" && authState) {
        authState.user = user;
      }
      if (otpEl) otpEl.value = "";
      showMsg("Code verified! Syncing your cloud progress...", true);
      if (typeof renderAuthUI === "function") renderAuthUI();
      if (typeof closeAuthModal === "function") closeAuthModal();
      if (typeof window.vkPullCloudProgress === "function") {
        await window.vkPullCloudProgress(true);
      }
      if (typeof showToast === "function") showToast(`Signed in via code (${email})`, "☁️");
    } catch (err) {
      showMsg((err && err.message) ? err.message : "Invalid or expired code. Request a fresh link/code.", false);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = "Verify Code"; }
    }
  };

  /* -------------------- 3. Styles (Locked Card Heights, Mobile Dock, Usage Modal, Conj Loop, Goal Ring) -------------------- */
  function injectStyles() {
    if (document.getElementById("vk-parity-styles")) return;
    const css = `
      /* Uniform Locked Card Heights (prevents layout jump on flip) */
      #vocabCardInner .card-3d-front,
      #vocabCardInner .card-3d-back {
        min-height: 365px !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
      }
      @media (min-width: 640px) {
        #vocabCardInner .card-3d-front,
        #vocabCardInner .card-3d-back {
          min-height: 415px !important;
        }
      }
      /* Compact Slow Audio Button */
      .vk-slow-btn {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 800;
        border: 1px solid rgba(217,119,6,.38); background: rgba(245,158,11,.12);
        color: #B45309; cursor: pointer; transition: all .14s ease; vertical-align: middle;
      }
      html.dark .vk-slow-btn { color: #FCD34D; border-color: rgba(251,191,36,.35); background: rgba(245,158,11,.16); }
      .card-3d-back .vk-slow-btn { background: rgba(255,255,255,.14); border-color: rgba(255,255,255,.28); color: #FDE68A; }
      .vk-slow-btn:hover { transform: translateY(-1px); background: rgba(245,158,11,.24); }

      /* In-Card Usage & Notes Modal */
      .vk-usage-bd { position: fixed; inset: 0; z-index: 82; background: rgba(15,23,42,.72); backdrop-filter: blur(4px); display: flex; align-items: center; justify-content: center; padding: 14px; }
      .vk-usage-bd.hidden { display: none !important; }
      .vk-usage-card { width: 100%; max-width: 540px; border-radius: 22px; background: var(--bg-card); color: var(--text-main); border: 1px solid rgba(148,163,184,.3); box-shadow: 0 24px 60px rgba(0,0,0,.45); padding: 20px; }

      /* Randomized Auto-Scrolling Conjugation Strip */
      .vk-conj-loop { margin-top: 12px; border-radius: 16px; padding: 8px 12px; border: 1px solid rgba(148,163,184,.25); background: rgba(250,248,244,.85); overflow: hidden; }
      html.dark .vk-conj-loop { background: rgba(15,23,42,.65); border-color: rgba(148,163,184,.2); }
      .vk-conj-loop-vp { overflow: hidden; mask-image: linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent); -webkit-mask-image: linear-gradient(90deg,transparent,#000 4%,#000 96%,transparent); }
      .vk-conj-loop-track { display: inline-flex; gap: 10px; white-space: nowrap; will-change: transform; animation: vkConjScroll 46s linear infinite; }
      .vk-conj-loop:hover .vk-conj-loop-track { animation-play-state: paused; }
      @keyframes vkConjScroll { from { transform: translateX(0); } to { transform: translateX(-50%); } }
      .vk-conj-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; font-size: 12px; background: rgba(55,48,163,.08); border: 1px solid rgba(55,48,163,.18); cursor: pointer; color: inherit; }
      html.dark .vk-conj-pill { background: rgba(99,102,241,.18); border-color: rgba(129,140,248,.3); }
      .vk-conj-pill:hover { border-color: #D97706; }

      /* Wider Full-Width Conjugation Modal & Table */
      .vk-vv-modal { max-width: 880px !important; }
      .vk-conj-tbl { width: 100% !important; table-layout: auto; }
      .vk-conj-tbl td, .vk-conj-tbl th { padding: 11px 14px !important; }

      /* Mobile 1-Thumb Bottom Navigation Dock */
      .vk-mob-dock { display: none; }
      @media (max-width: 767px) {
        body.vk-has-dock { padding-bottom: 108px !important; }
        body.vk-has-dock .vk-ticker:not(.vk-ticker-min) { bottom: 58px !important; }
        body.vk-has-dock .vk-ticker.vk-ticker-min { bottom: 66px !important; }
        .vk-mob-dock {
          position: fixed; left: 0; right: 0; bottom: 0; z-index: 48;
          height: 58px; padding: 4px 6px env(safe-area-inset-bottom, 4px);
          display: grid; grid-template-columns: repeat(5, 1fr); align-items: center;
          background: rgba(255,255,255,.97); backdrop-filter: blur(10px);
          border-top: 1px solid #E5E0D6; box-shadow: 0 -4px 18px rgba(15,23,42,.08);
        }
        html.dark .vk-mob-dock { background: rgba(15,23,42,.97); border-top-color: #334155; }
        .vk-mob-dock.hidden { display: none !important; }
        .vk-dock-btn {
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
          font-size: 10px; font-weight: 800; color: #64748B; background: transparent; border: none; padding: 4px 2px; border-radius: 10px;
        }
        html.dark .vk-dock-btn { color: #94A3B8; }
        .vk-dock-btn.active { color: #3730A3; background: rgba(55,48,163,.09); }
        html.dark .vk-dock-btn.active { color: #FBBF24; background: rgba(251,191,36,.12); }
      }

      /* Homepage Daily Goal Ring & Path Picker */
      .vk-home-goal { border-radius: 24px; padding: 18px 20px; border: 1px solid #E5E0D6; background: #FFFFFF; box-shadow: 0 8px 28px rgba(15,23,42,.05); margin-bottom: 18px; }
      html.dark .vk-home-goal { background: #111827; border-color: rgba(148,163,184,.2); }
      .vk-path-btn { text-align: left; padding: 12px 14px; border-radius: 16px; border: 1px solid rgba(148,163,184,.26); background: rgba(250,248,244,.8); cursor: pointer; transition: all .15s ease; }
      html.dark .vk-path-btn { background: rgba(30,41,59,.7); border-color: rgba(148,163,184,.22); }
      .vk-path-btn:hover { border-color: #D97706; transform: translateY(-2px); }
    `;
    const st = document.createElement("style");
    st.id = "vk-parity-styles";
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* -------------------- 4. In-Card Usage & Notes Modal -------------------- */
  function openUsageModal(card) {
    if (!card) return;
    let bd = document.getElementById("vkUsageModalBd");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "vkUsageModalBd";
      bd.className = "vk-usage-bd hidden";
      bd.onclick = (e) => { if (e.target === bd) bd.classList.add("hidden"); };
      document.body.appendChild(bd);
    }
    const lid = (typeof state !== "undefined" && state.langId) || "hi";
    const ipa = (window.VakYatraVerbaVia && typeof window.VakYatraVerbaVia.toIPA === "function")
      ? window.VakYatraVerbaVia.toIPA(card.roman, lid) : "";
    bd.innerHTML = `
      <div class="vk-usage-card space-y-4" role="dialog" aria-modal="true">
        <div class="flex items-start justify-between gap-3">
          <div>
            <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">
              Usage & Context · ${esc(lid.toUpperCase())} ${esc(state.level || "")}
            </span>
            <h3 class="script-${lid} text-2xl font-bold mt-1.5">${esc(card.word)}</h3>
            <div class="text-xs font-semibold text-saffron">${esc(card.roman || "")} ${ipa ? `<span class="font-mono opacity-80">${esc(ipa)}</span>` : ""}</div>
          </div>
          <button type="button" id="vkUsageClose" class="px-2.5 py-1 rounded-xl border border-editorialBorder dark:border-slate-700 text-xs font-bold">✕</button>
        </div>
        <div class="text-sm font-bold">${esc(card.meaning)}</div>
        ${card.example ? `
          <div class="p-4 rounded-2xl bg-ivory dark:bg-slate-900 border border-editorialBorder dark:border-slate-700 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-extrabold uppercase tracking-wider opacity-65">Example Sentence</span>
              <div class="flex items-center gap-1.5">
                <button type="button" id="vkUsgPlay" class="px-2.5 py-1 rounded-full bg-royal text-white text-[11px] font-bold">🔊 Listen</button>
                <button type="button" id="vkUsgSlow" class="vk-slow-btn">🐢 0.7×</button>
              </div>
            </div>
            <div class="script-${lid} text-lg font-bold leading-relaxed">${esc(card.example)}</div>
            ${card.exampleRoman ? `<div class="text-xs text-saffron font-semibold">${esc(card.exampleRoman)}</div>` : ""}
            ${card.exampleMeaning ? `<div class="text-xs opacity-85">${esc(card.exampleMeaning)}</div>` : ""}
          </div>` : `<div class="text-xs opacity-70">No saved example sentence for this card yet.</div>`}
        ${card.note ? `
          <div class="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800 text-xs leading-relaxed">
            <strong>Usage Note:</strong> ${esc(card.note)}
          </div>` : ""}
      </div>`;
    bd.classList.remove("hidden");
    document.getElementById("vkUsageClose").onclick = () => bd.classList.add("hidden");
    const pBtn = document.getElementById("vkUsgPlay");
    if (pBtn) pBtn.onclick = () => { if (typeof speakText === "function") speakText(card.example, lid); };
    const sBtn = document.getElementById("vkUsgSlow");
    if (sBtn) sBtn.onclick = () => window.vkSpeakSlow(card.example, lid);
  }

  /* -------------------- 5. Flashcard Enhancements: Slow Audio, In-Card Usage Modal & Verb Conj Loop -------------------- */
  function getActiveCardObj() {
    const rateBtn = document.querySelector('#vocabResultsArea button[onclick^="rateSRS("]');
    const m = rateBtn ? rateBtn.getAttribute("onclick").match(/rateSRS\('([^']+)'/) : null;
    if (!m) return null;
    const deck = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
    return deck.find((c) => c.id === m[1]) || null;
  }

  function enhanceActiveFlashcard() {
    if (typeof state === "undefined" || state.activeTab !== "vocab") return;
    const cardInner = document.getElementById("vocabCardInner");
    const card = getActiveCardObj();

    // A) Inject Slow Audio (0.7x) pill beside flashcard speaker buttons
    if (cardInner && card) {
      cardInner.querySelectorAll('button[onclick*="speakText("]').forEach((btn) => {
        if (btn.dataset.vkSlowAdded) return;
        btn.dataset.vkSlowAdded = "1";
        const sBtn = document.createElement("button");
        sBtn.type = "button";
        sBtn.className = "vk-slow-btn ml-1.5";
        sBtn.title = "Slow Audio (0.7×)";
        sBtn.textContent = "🐢 0.7×";
        sBtn.onclick = (e) => {
          e.stopPropagation();
          const oc = btn.getAttribute("onclick") || "";
          const inEx = btn.closest(".bg-white\\/10");
          const txt = (inEx && card.example) ? card.example : card.word;
          window.vkSpeakSlow(txt, state.langId);
        };
        btn.insertAdjacentElement("afterend", sBtn);
      });

      // B) Replace/Upgrade tall back-face details with crisp In-Card Usage Modal trigger right under definition
      const backFace = cardInner.querySelector(".card-3d-back");
      if (backFace && !backFace.dataset.vkUsageModalWired && (card.example || card.note)) {
        backFace.dataset.vkUsageModalWired = "1";
        // Hide inline example box & note so locked card height stays uniform
        const exBox = backFace.querySelector(".bg-white\\/10.rounded-2xl");
        if (exBox) exBox.classList.add("hidden");
        const noteEl = Array.from(backFace.querySelectorAll("div.text-xs")).find((d) => /^\s*Note:/i.test(d.textContent || ""));
        if (noteEl) noteEl.classList.add("hidden");
        // Remove Peak Suite's inline expand buttons if present so we have one crisp modal trigger
        backFace.querySelectorAll(".vk-reveal-btn").forEach((b) => {
          if (/Example Sentence|Usage Note/i.test(b.textContent || "")) b.remove();
        });
        const host = backFace.querySelector(".space-y-4") || backFace;
        const mBtn = document.createElement("button");
        mBtn.type = "button";
        mBtn.className = "vk-reveal-btn mt-2";
        mBtn.innerHTML = card.example && card.note ? "📖 Usage Example & Note" : (card.example ? "📖 View Usage Example" : "📝 View Usage Note");
        mBtn.onclick = (e) => { e.stopPropagation(); openUsageModal(card); };
        host.appendChild(mBtn);
      }

      // C) Randomized Auto-Scrolling Conjugation Loop under Verb Flashcards
      const resultsArea = document.getElementById("vocabResultsArea");
      const isVerb = /verb|dhātu|dhatu|क्रिया|வினை/i.test(String(card.pos || ""));
      const existingLoop = document.getElementById("vkVerbConjLoop");
      const conjDb = window.VakYatraVerbaVia && window.VakYatraVerbaVia.CONJ_DB;
      if (resultsArea && isVerb && conjDb && conjDb[state.langId]) {
        if (!existingLoop || existingLoop.dataset.lang !== state.langId) {
          existingLoop?.remove();
          const db = conjDb[state.langId];
          const entries = [];
          db.verbs.forEach((v) => {
            Object.entries(v.forms).forEach(([tense, rows]) => {
              rows.forEach(([pron, form, rom]) => entries.push({ v: v.inf, tense, pron, form, rom }));
            });
          });
          const picked = shuffle(entries).slice(0, 14);
          const toIPA = window.VakYatraVerbaVia.toIPA || (() => "");
          const chips = picked.map((x, idx) => `
            <button type="button" class="vk-conj-pill" data-cl-say="${esc(x.form)}">
              <span class="text-[10px] font-extrabold text-amber-600 dark:text-amber-400">${esc(x.tense)}</span>
              <span class="opacity-75">${esc(x.pron)}</span>
              <span class="script-${state.langId} font-bold text-sm">${esc(x.form)}</span>
              <span class="text-[11px] opacity-75">${esc(x.rom)} ${esc(toIPA(x.rom, state.langId))}</span>
            </button>`).join("");
          const loop = document.createElement("div");
          loop.id = "vkVerbConjLoop";
          loop.dataset.lang = state.langId;
          loop.className = "vk-conj-loop max-w-2xl mx-auto";
          loop.innerHTML = `
            <div class="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider opacity-70 mb-1.5">
              <span>⚡ Live Verb Conjugation Patterns (${esc(state.langId.toUpperCase())} · hover to pause · click to hear)</span>
              <button type="button" id="vkLoopOpenStudio" class="text-royal dark:text-amber-400 hover:underline">Open Studio →</button>
            </div>
            <div class="vk-conj-loop-vp">
              <div class="vk-conj-loop-track">${chips}${chips}</div>
            </div>`;
          resultsArea.appendChild(loop);
          loop.querySelectorAll("[data-cl-say]").forEach((b) => {
            b.onclick = () => { if (typeof speakText === "function") speakText(b.dataset.clSay, state.langId); };
          });
          const os = document.getElementById("vkLoopOpenStudio");
          if (os) os.onclick = () => window.VakYatraVerbaVia.openConjugationStudio();
        }
      } else if (existingLoop && !isVerb) {
        existingLoop.remove();
      }
    }
  }

  /* -------------------- 6. Mobile 1-Thumb Bottom Navigation Dock -------------------- */
  function renderMobileDock() {
    const studyEl = document.getElementById("studyAppView");
    let dock = document.getElementById("vkMobileDock");
    if (!studyEl || studyEl.classList.contains("hidden")) {
      if (dock) dock.classList.add("hidden");
      document.body.classList.remove("vk-has-dock");
      return;
    }
    if (!dock) {
      dock = document.createElement("nav");
      dock.id = "vkMobileDock";
      dock.className = "vk-mob-dock";
      dock.setAttribute("aria-label", "Mobile Study Navigation");
      dock.innerHTML = `
        <button type="button" class="vk-dock-btn" data-dtab="vocab"><span class="text-base">🃏</span><span>Cards</span></button>
        <button type="button" class="vk-dock-btn" data-dtab="grammar"><span class="text-base">📐</span><span>Grammar</span></button>
        <button type="button" class="vk-dock-btn" data-dtab="quiz"><span class="text-base">🛡️</span><span>Quiz</span></button>
        <button type="button" class="vk-dock-btn" data-dtab="conj"><span class="text-base">⚡</span><span>Verbs</span></button>
        <button type="button" class="vk-dock-btn" data-dtab="search"><span class="text-base">🔍</span><span>Search</span></button>`;
      document.body.appendChild(dock);
      dock.querySelectorAll(".vk-dock-btn").forEach((b) => {
        b.onclick = () => {
          const t = b.dataset.dtab;
          if (t === "conj") {
            if (window.VakYatraVerbaVia) window.VakYatraVerbaVia.openConjugationStudio();
          } else if (t === "search") {
            if (window.VakYatraPeak) window.VakYatraPeak.openCmdPalette("");
          } else if (typeof window.setTab === "function") {
            window.setTab(t);
          }
          renderMobileDock();
        };
      });
    }
    dock.classList.remove("hidden");
    document.body.classList.add("vk-has-dock");
    const cur = (typeof state !== "undefined" && state.activeTab) || "vocab";
    dock.querySelectorAll(".vk-dock-btn").forEach((b) => b.classList.toggle("active", b.dataset.dtab === cur));
  }

  /* -------------------- 7. Homepage Daily Goal Ring & Beginner Path Picker -------------------- */
  function renderHomeParityWidget() {
    const homeEl = document.getElementById("homePageView");
    if (!homeEl || homeEl.classList.contains("hidden")) return;
    if (typeof state === "undefined") return;

    const goal = getDailyGoal();
    const today = Number(state.todayCount) || 0;
    const pct = Math.min(100, Math.round((today / Math.max(1, goal)) * 100));
    const r = 30, circ = 2 * Math.PI * r;
    const dashOff = circ * (1 - pct / 100);

    let totalMastered = 0;
    try {
      for (const id of Object.keys(srsStore || {})) {
        if (typeof window.isVkCardMastered === "function" ? window.isVkCardMastered(id) : (Array.isArray(srsStore[id]) && Number(srsStore[id][2]) >= 3)) {
          totalMastered++;
        }
      }
    } catch {}

    const langObj = (typeof LANGUAGES !== "undefined" && LANGUAGES.find((l) => l.id === state.langId)) || { id: "hi", name: "Hindi" };

    let box = document.getElementById("vkHomeGoalBox");
    if (!box) {
      box = document.createElement("section");
      box.id = "vkHomeGoalBox";
      box.className = "vk-home-goal max-w-6xl mx-auto";
      const anchor = homeEl.querySelector("section, .max-w-6xl, .grid") || homeEl.firstElementChild;
      if (anchor) anchor.parentNode.insertBefore(box, anchor);
      else homeEl.prepend(box);
    }

    box.innerHTML = `
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <button type="button" id="vkGoalRingBtn" title="Click to change daily review goal" class="relative shrink-0 w-20 h-20 flex items-center justify-center rounded-full hover:scale-105 transition">
            <svg class="w-20 h-20 -rotate-90" viewBox="0 0 76 76">
              <circle cx="38" cy="38" r="${r}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="7"></circle>
              <circle cx="38" cy="38" r="${r}" fill="none" stroke="${pct >= 100 ? "#10B981" : "#D97706"}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOff.toFixed(1)}"></circle>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="text-sm font-extrabold">${today}/${goal}</span>
              <span class="text-[9px] font-bold uppercase opacity-65">Goal</span>
            </div>
          </button>
          <div class="space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-saffron">Daily Study Ring</span>
              <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300">🔥 ${state.streak || 1}d Streak</span>
              <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-royal dark:text-indigo-200">★ ${totalMastered.toLocaleString()} Mastered</span>
            </div>
            <p class="text-xs opacity-75">Tap the ring to adjust your daily target (15–100). Pick a fast-start path below:</p>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 flex-1 max-w-2xl">
          <button type="button" id="vkPathA1" class="vk-path-btn">
            <div class="text-xs font-extrabold text-royal dark:text-amber-300">🌱 A1 Foundations</div>
            <div class="text-[11px] opacity-75 mt-0.5">${esc(langObj.name)} · All 800 A1 cards unified</div>
          </button>
          <button type="button" id="vkPathVerb" class="vk-path-btn">
            <div class="text-xs font-extrabold text-royal dark:text-amber-300">⚡ Verb Studio</div>
            <div class="text-[11px] opacity-75 mt-0.5">Paradigms, IPA & typing drills</div>
          </button>
          <button type="button" id="vkPathMock" class="vk-path-btn">
            <div class="text-xs font-extrabold text-royal dark:text-amber-300">🏆 Canon Mock</div>
            <div class="text-[11px] opacity-75 mt-0.5">Timed 4-section proficiency test</div>
          </button>
        </div>
      </div>`;

    document.getElementById("vkGoalRingBtn").onclick = cycleDailyGoal;
    document.getElementById("vkPathA1").onclick = () => {
      if (typeof window.openStudyRoute === "function") window.openStudyRoute(langObj.id, "A1", "vocab");
      else if (typeof window.selectLanguage === "function") window.selectLanguage(langObj.id);
    };
    document.getElementById("vkPathVerb").onclick = () => {
      if (typeof window.openStudyRoute === "function") window.openStudyRoute(langObj.id, state.level || "A1", "vocab");
      setTimeout(() => { if (window.VakYatraVerbaVia) window.VakYatraVerbaVia.openConjugationStudio(); }, 180);
    };
    document.getElementById("vkPathMock").onclick = () => {
      if (typeof window.openStudyRoute === "function") window.openStudyRoute(langObj.id, state.level || "A1", "vocab");
      setTimeout(() => { if (window.VakYatraVerbaVia) window.VakYatraVerbaVia.openCanonMockExam(); }, 180);
    };
  }

  /* -------------------- 8. 30Q Checkpoint Right-vs-Wrong Answer Explanations -------------------- */
  let lastQuizPickedText = "";
  function wireQuizWrongRightExplanations() {
    const ws = document.getElementById("workspace");
    if (!ws) return;
    if (!ws.dataset.vkQuizTrack) {
      ws.dataset.vkQuizTrack = "1";
      ws.addEventListener("click", (e) => {
        if (typeof state === "undefined" || state.activeTab !== "quiz") return;
        const btn = e.target.closest('button[onclick*="answerCheckpointMCQ"]');
        if (btn) lastQuizPickedText = (btn.textContent || "").trim();
      }, true);
    }

    if (typeof state === "undefined" || state.activeTab !== "quiz") return;
    if (document.getElementById("vkWrongRightExplain")) return;
    // Detect answered wrong MCQ state (a rose/red button + an emerald/green button both visible)
    const wrongBtn = ws.querySelector('button[class*="border-rose-"], button[class*="bg-rose-"]');
    const rightBtn = ws.querySelector('button[class*="border-emerald-"], button[class*="bg-emerald-"]');
    if (!wrongBtn || !rightBtn) return;

    const deck = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
    if (!deck.length) return;
    const findCard = (txt) => {
      const clean = String(txt || "").replace(/^[A-D1-4]\s*[.)]?\s*/i, "").trim();
      if (!clean) return null;
      return deck.find((c) => clean.includes(c.word) || (c.meaning && clean.toLowerCase().includes(String(c.meaning).split(";")[0].trim().toLowerCase())));
    };

    const wCard = findCard(wrongBtn.textContent || lastQuizPickedText);
    const rCard = findCard(rightBtn.textContent);
    if (!wCard && !rCard) return;

    const toIPA = (window.VakYatraVerbaVia && window.VakYatraVerbaVia.toIPA) || (() => "");
    const lid = state.langId || "hi";
    const fmt = (c) => `<span class="script-${lid} font-bold text-sm">${esc(c.word)}</span>${c.roman ? ` (${esc(c.roman)} ${esc(toIPA(c.roman, lid))})` : ""} — <strong>${esc(c.meaning)}</strong>`;

    const box = document.createElement("div");
    box.id = "vkWrongRightExplain";
    box.className = "mt-3 p-3.5 rounded-2xl bg-ivory dark:bg-slate-900 border border-amber-300 dark:border-amber-700/60 text-xs space-y-1.5";
    box.innerHTML = `
      <div class="text-[10px] font-extrabold uppercase tracking-wider text-saffron">Answer Breakdown (Right vs. Your Choice)</div>
      ${rCard ? `<div class="text-emerald-700 dark:text-emerald-300">✓ <strong>Why Right:</strong> ${fmt(rCard)}</div>` : ""}
      ${wCard && (!rCard || wCard.id !== rCard.id) ? `<div class="text-rose-700 dark:text-rose-300">✗ <strong>Why Your Choice Missed:</strong> ${fmt(wCard)}</div>` : ""}`;

    const nextBtn = ws.querySelector('button[onclick*="nextCheckpointQuestion"]');
    if (nextBtn && nextBtn.parentElement) nextBtn.parentElement.insertAdjacentElement("beforebegin", box);
    else rightBtn.parentElement?.insertAdjacentElement("afterend", box);
  }

  /* -------------------- 9. Clean Spacebar Flip Guard & Boot -------------------- */
  function boot() {
    injectStyles();

    // Clean Spacebar Flip Guard (prevents scroll jump on flashcards without touching inputs/modals/quiz)
    document.addEventListener("keydown", (e) => {
      if (document.getElementById("vkRecallModal")?.classList.contains("open")) return;
      if (e.key === "Escape") {
        document.getElementById("vkUsageModalBd")?.classList.add("hidden");
        return;
      }
      if (e.code !== "Space" && e.key !== " ") return;
      if (typeof state === "undefined" || state.activeTab !== "vocab" || state.vocabView !== "flashcard") return;
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag && ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(tag)) return;
      const anyModalOpen = ["authModal", "dataModal", "errorLogModal", "vkCmdBackdrop", "vkVvBackdrop", "vkUsageModalBd", "vkSrsDueBd", "vkRuleModalBd"].some((id) => {
        const el = document.getElementById(id);
        return el && !el.classList.contains("hidden");
      });
      if (anyModalOpen) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (typeof window.flipVocab === "function") window.flipVocab();
    }, true);

    if (typeof window.renderHomePage === "function") {
      const _origHome = window.renderHomePage;
      window.renderHomePage = function (...a) {
        const out = _origHome.apply(this, a);
        setTimeout(renderHomeParityWidget, 25);
        return out;
      };
    }

    ["selectLanguage", "selectLevel", "setTab"].forEach((fn) => {
      if (typeof window[fn] === "function") {
        const orig = window[fn];
        window[fn] = function (...a) {
          const out = orig.apply(this, a);
          setTimeout(() => { renderMobileDock(); enhanceActiveFlashcard(); }, 60);
          return out;
        };
      }
    });

    let queued = false;
    const kick = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        renderMobileDock();
        enhanceActiveFlashcard();
        wireQuizWrongRightExplanations();
        renderHomeParityWidget();
      });
    };

    const ws = document.getElementById("workspace");
    if (window.VakYatraUnified && typeof window.VakYatraUnified.registerCallback === "function") {
      window.VakYatraUnified.registerCallback(kick);
    } else if (ws) {
      new MutationObserver(kick).observe(ws, { childList: true, subtree: true });
    }
    const studyEl = document.getElementById("studyAppView");
    if (!(window.VakYatraUnified && window.VakYatraUnified.registerCallback) && studyEl) new MutationObserver(kick).observe(studyEl, { attributes: true, attributeFilter: ["class"] });
    const homeEl = document.getElementById("homePageView");
    if (!(window.VakYatraUnified && window.VakYatraUnified.registerCallback) && homeEl) new MutationObserver(kick).observe(homeEl, { childList: true, attributes: true, attributeFilter: ["class"] });

    kick();
    setTimeout(kick, 450);
  }

  window.VakYatraParity = { openUsageModal, renderHomeParityWidget, renderMobileDock };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();