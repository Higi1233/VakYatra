/* =========================================================================
 * VakYatra Peak Suite (v1.0 — Sastrasvam Feature Parity Module)
 * =========================================================================
 *  - Global Instant Command Palette (Ctrl+K or /) w/ diacritic-insensitive search
 *  - Study Order Selector (CEFR, Native Alphabetical, Reverse, Translit A-Z, Examples First, Unmastered First)
 *  - Progressive Disclosure on Card Backs (Show Example / Show Note toggles)
 *  - Live SM-2 Interval & Mastery Previews (1x Easy · 2x Good · Hard/Again -> 0/2) + 250ms Anti-Spam
 *  - Auto-Scrolling Bottom Grammar Rule Ticker (all 9 languages incl. Urdu)
 *  - 12-Week Study Consistency Heatmap, Weakspot Telemetry, Leech Badges & UTF-8 Anki TSV Export
 *  - Mobile Touch-Swipe Card Navigation & Offline Service Worker registration
 * ========================================================================= */
(() => {
  const PREFS_KEY = "vakyatra_peak_prefs_v1";
  const DEFAULT_PREFS = {
    studyOrder: "cefr",        // cefr | alpha_native | alpha_rev | alpha_roman | examples_first | unmastered_first
    hideBackDetails: true,     // progressive disclosure on flashcard backs
    tickerPaused: false,
    tickerHidden: false,
    tickerLevelOnly: false
  };

  let prefs = (() => {
    try { return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(PREFS_KEY) || "null") || {}) }; }
    catch { return { ...DEFAULT_PREFS }; }
  })();
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {} }

  const URDU_GRAMMAR_FALLBACK = {
    A1: [
      { id: "ur-A1-g1", title: "SOV Word Order & Postpositions", tag: "Syntax", formula: "Subject + Object + Postposition + Verb", explanation: "Urdu places verbs at the end and postpositions (میں 'in', پر 'on', سے 'from', کو 'to') right after the noun.", pitfall: "Oblique masculine -ā nouns shift to -e before postpositions (کمرہ → کمرے میں).", examples: [["میں گھر میں ہوں۔", "maiṅ ghar meṅ hūṅ.", "I am in the house."]] },
      { id: "ur-A1-g2", title: "Politeness Tiers (آپ / تم / تو)", tag: "Pronouns", formula: "آپ ہیں (formal) · تم ہو (familiar) · تو ہے (intimate)", explanation: "Use آپ (āp) with plural verb agreement for respect, strangers, and elders; Urdu etiquette prizes tahzīb (polite register).", pitfall: "Avoid using تم with elders or new acquaintances; default to آپ.", examples: [["آپ کیسے ہیں؟", "āp kaise haiṅ?", "How are you? (polite)"]] },
      { id: "ur-A1-g3", title: "Habitual Present (-تا / -تی / -تے)", tag: "Verbs", formula: "Verb Stem + تا (m.sg) / تی (f.) / تے (m.pl) + ہونا", explanation: "Drop -نا from the infinitive (بولنا → بول) and match gender and number with the subject.", pitfall: "Feminine singular and plural share -تی in habitual present (وہ بولتی ہیں).", examples: [["میں اردو سیکھتا ہوں۔", "maiṅ urdū sīkhtā hūṅ.", "I learn Urdu. (m.)"]] }
    ],
    A2: [
      { id: "ur-A2-g1", title: "Ergative 'نے' (ne) in Past Transitive", tag: "Syntax", formula: "Subject + نے + Object + Verb (agrees with Object!)", explanation: "In simple/perfect past, transitive verbs mark the subject with نے and agree in gender/number with the unmarked object.", pitfall: "Intransitive verbs (جانا، آنا، سونا) NEVER take نے.", examples: [["علی نے کتاب پڑھی۔", "alī ne kitāb paṛhī.", "Ali read the book. (f. verb)"]] },
      { id: "ur-A2-g2", title: "Experiencer 'کو' & Need (چاہیے)", tag: "Cases", formula: "Person + کو + Noun/Verb + چاہیے / پسند ہے", explanation: "Likes, feelings, and needs mark the experiencer with کو (میں + کو → مجھے).", pitfall: "Plural desired items can take چاہئیں in formal Urdu (مجھے کتابیں چاہئیں).", examples: [["مجھے چائے چاہیے۔", "mujhe cāe cāhiye.", "I want/need tea."]] }
    ],
    B1: [
      { id: "ur-B1-g1", title: "Conjunctive Participle (-کر)", tag: "Clauses", formula: "Verb1 Stem + کر, Verb2", explanation: "Chains sequential actions by the same subject ('having done X, did Y').", pitfall: "With کرنا, use کر کے rather than کر کر.", examples: [["سوچ کر جواب دیجیے۔", "soc kar javāb dījiye.", "Please think and then answer."]] },
      { id: "ur-B1-g2", title: "Vector Verbs (لینا / دینا / جانا)", tag: "Verbs", formula: "Main Stem + Vector Verb (nuance/completion)", explanation: "لینا implies self-benefit, دینا outward action, and جانا completion or change of state.", pitfall: "Drop the vector verb in negated clauses and use the simple verb with نہیں.", examples: [["اس نے سب کھا لیا۔", "us ne sab khā liyā.", "He ate it all up."]] }
    ],
    B2: [
      { id: "ur-B2-g1", title: "Izāfat (-e- / زیرِ اضافت)", tag: "Morphology", formula: "Head Noun + زیرِ (-e-) + Modifier / Possessor", explanation: "Persian-origin linking vowel (-e-) joins nouns and adjectives cleanly in formal and poetic Urdu: دلِ ناداں (naive heart), وزیرِ اعظم (Prime Minister).", pitfall: "In Izāfat phrases, the head noun comes FIRST (opposite of کا/کی/کے order).", examples: [["وقتِ رخصت", "vaqt-e-ruḵẖsat", "the hour of departure"]] },
      { id: "ur-B2-g2", title: "Subjunctive & Counterfactuals", tag: "Verbs", formula: "اگر + Subjunctive ... تو Future | اگر + -تا ... تو -تا", explanation: "Use bare subjunctive for possibility/wishes, and bare -تا/-تی/-تے in both clauses for unreal 'if I had...'.", pitfall: "Do not add گا/ہوگا inside counterfactual 'if I had known' clauses.", examples: [["اگر آپ آتے تو اچھا ہوتا۔", "agar āp āte to acchā hotā.", "If you had come, it would have been nice."]] }
    ],
    C1: [
      { id: "ur-C1-g1", title: "Arabic Broken Plurals & Perso-Arabic Register", tag: "Register", formula: "کتاب → کتب · وقت → اوقات · شعر → اشعار", explanation: "Formal journalism and literary Urdu frequently use Arabic broken plurals alongside regular Urdu -یں/-وں endings.", pitfall: "In Urdu syntax, Arabic plurals still take normal Urdu oblique/postposition agreement.", examples: [["مختلف اوقات میں", "muḵẖtalif auqāt meṅ", "at various times"]] }
    ],
    C2: [
      { id: "ur-C2-g1", title: "Ghazal Radīf, Qāfiya & Poetic Compression", tag: "Classical", formula: "Maṭla (opening couplet) · Qāfiya (rhyme) · Radīf (refrain) · Maqta (takhallus)", explanation: "Classical Urdu poetry (Mir, Ghalib, Faiz) compresses entire metaphors into two metered hemistichs (misras), frequently inverting SOV order and omitting ہے.", pitfall: "Locate the verb and Izāfat links first before translating Ghalib's dense Persianized compounds.", examples: [["ہزاروں خواہشیں ایسی کہ ہر خواہش پہ دم نکلے", "hazāroṅ ḵẖvāhisheṅ aisī ki har ḵẖvāhish pe dam nikle", "A thousand desires, each worth dying for (Ghalib)."]] }
    ]
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "\x26amp;").replace(/</g, "\x26lt;").replace(/>/g, "\x26gt;").replace(/"/g, "\x26quot;");
  }

  function normSearch(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[ṁṃ]/g, "m").replace(/ḥ/g, "h")
      .replace(/[ṛṝ]/g, "r").replace(/[ḷḹḻ]/g, "l")
      .replace(/[śṣ]/g, "s").replace(/[ṭḍ]/g, "t")
      .replace(/[ṇṅñṉ]/g, "n").replace(/ṟ/g, "r");
  }

  function localDateKey(offsetDays = 0) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  /* -------------------- 1. Inject Styles -------------------- */
  function injectStyles() {
    if (document.getElementById("vk-peak-styles")) return;
    const css = `
      body.vk-has-ticker { padding-bottom: 46px; }
      .vk-cmd-bd { position:fixed; inset:0; z-index:75; background:rgba(15,23,42,.68); backdrop-filter:blur(4px); display:flex; align-items:flex-start; justify-content:center; padding:8vh 12px 16px; }
      .vk-cmd-bd.hidden { display:none !important; }
      .vk-cmd-box { width:100%; max-width:660px; border-radius:20px; background:var(--bg-card); color:var(--text-main); border:1px solid rgba(148,163,184,.3); box-shadow:0 24px 60px rgba(0,0,0,.4); overflow:hidden; display:flex; flex-direction:column; max-height:78vh; }
      .vk-cmd-inrow { display:flex; align-items:center; gap:10px; padding:12px 16px; border-bottom:1px solid rgba(148,163,184,.2); }
      .vk-cmd-input { flex:1; background:transparent; border:none; outline:none; font-size:14px; color:inherit; }
      .vk-cmd-kbd { font-size:10px; font-weight:700; padding:2px 6px; border-radius:6px; border:1px solid rgba(148,163,184,.35); opacity:.75; }
      .vk-cmd-res { overflow-y:auto; padding:8px; max-height:60vh; }
      .vk-cmd-item { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:9px 12px; border-radius:12px; cursor:pointer; transition:background .12s ease; }
      .vk-cmd-item:hover, .vk-cmd-item.active { background:rgba(55,48,163,.11); }
      html.dark .vk-cmd-item:hover, html.dark .vk-cmd-item.active { background:rgba(99,102,241,.22); }
      .vk-cmd-tag { font-size:10px; font-weight:800; padding:2px 8px; border-radius:999px; background:rgba(217,119,6,.15); color:#D97706; white-space:nowrap; }
      html.dark .vk-cmd-tag { color:#FBBF24; }
      .vk-ticker { position:fixed; left:0; right:0; bottom:0; z-index:45; height:38px; display:flex; align-items:center; gap:8px; padding:0 12px; background:rgba(255,255,255,.96); border-top:1px solid #E5E0D6; box-shadow:0 -4px 16px rgba(15,23,42,.07); font-size:12px; }
      html.dark .vk-ticker { background:rgba(15,23,42,.96); border-top-color:#334155; }
      .vk-ticker.vk-ticker-min { width:auto; left:12px; right:auto; bottom:10px; border:1px solid #E5E0D6; border-radius:999px; height:32px; padding:0 10px; }
      html.dark .vk-ticker.vk-ticker-min { border-color:#334155; }
      .vk-ticker-viewport { flex:1; overflow:hidden; position:relative; mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent); -webkit-mask-image:linear-gradient(90deg,transparent,#000 3%,#000 97%,transparent); }
      .vk-ticker-track { display:inline-flex; align-items:center; gap:24px; white-space:nowrap; will-change:transform; animation:vkScroll var(--vk-dur,70s) linear infinite; }
      .vk-ticker:hover .vk-ticker-track, .vk-ticker.paused .vk-ticker-track { animation-play-state:paused; }
      @keyframes vkScroll { from { transform:translateX(0); } to { transform:translateX(-50%); } }
      .vk-ticker-chip { display:inline-flex; align-items:center; gap:6px; padding:3px 10px; border-radius:999px; background:rgba(55,48,163,.07); border:1px solid rgba(55,48,163,.16); cursor:pointer; color:inherit; }
      html.dark .vk-ticker-chip { background:rgba(99,102,241,.16); border-color:rgba(129,140,248,.28); }
      .vk-ticker-chip:hover { border-color:#D97706; }
      .vk-hm-grid { display:flex; gap:3px; overflow-x:auto; padding:6px 0; }
      .vk-hm-col { display:flex; flex-direction:column; gap:3px; }
      .vk-hm-cell { width:12px; height:12px; border-radius:3px; background:rgba(148,163,184,.2); }
      .vk-hm-l1 { background:#FDE68A; } .vk-hm-l2 { background:#F59E0B; } .vk-hm-l3 { background:#4F46E5; } .vk-hm-l4 { background:#10B981; }
      .vk-reveal-btn { padding:5px 11px; border-radius:10px; font-size:11px; font-weight:700; background:rgba(255,255,255,.12); border:1px solid rgba(255,255,255,.22); color:#FCD34D; cursor:pointer; transition:background .15s ease; }
      .vk-reveal-btn:hover { background:rgba(255,255,255,.22); }
      .vk-bar-track { flex:1; height:8px; border-radius:999px; background:rgba(148,163,184,.2); overflow:hidden; }
      .vk-bar-fill { height:100%; border-radius:999px; background:linear-gradient(90deg,#F59E0B,#EF4444); }
    `;
    const st = document.createElement("style");
    st.id = "vk-peak-styles";
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* -------------------- 2. Diacritic-Insensitive Search + Study Order Hook -------------------- */
  function isMasteredFast(id) {
    try {
      const rec = typeof srsStore !== "undefined" ? srsStore[id] : null;
      return Array.isArray(rec) && Number(rec[2]) >= 2;
    } catch { return false; }
  }

  function applyStudyOrder(items) {
    if (!Array.isArray(items) || items.length <= 1) return items;
    const ord = prefs.studyOrder || "cefr";
    if (ord === "cefr") return items;
    const copy = items.slice();
    if (ord === "alpha_native") {
      const loc = (typeof state !== "undefined" && state.langId) ? state.langId : "hi";
      copy.sort((a, b) => String(a.word || "").localeCompare(String(b.word || ""), loc));
    } else if (ord === "alpha_rev") {
      const loc = (typeof state !== "undefined" && state.langId) ? state.langId : "hi";
      copy.sort((a, b) => String(b.word || "").localeCompare(String(a.word || ""), loc));
    } else if (ord === "alpha_roman") {
      copy.sort((a, b) => normSearch(a.roman || a.word).localeCompare(normSearch(b.roman || b.word)));
    } else if (ord === "examples_first") {
      copy.sort((a, b) => (b.example ? 1 : 0) - (a.example ? 1 : 0));
    } else if (ord === "unmastered_first") {
      copy.sort((a, b) => (isMasteredFast(a.id) ? 1 : 0) - (isMasteredFast(b.id) ? 1 : 0));
    }
    return copy;
  }

  if (typeof window.getFilteredVocab === "function") {
    window.getFilteredVocab = function () {
      const deck = typeof getActiveVocabDeck === "function" ? getActiveVocabDeck() : { items: [] };
      const q = normSearch(state.searchQuery || "").trim();
      let items = Array.isArray(deck.items) ? deck.items : [];
      if (state.topicFilter && state.topicFilter !== "ALL") {
        items = items.filter((it) => it.topic === state.topicFilter);
      }
      if (state.srsFilter && state.srsFilter !== "ALL") {
        items = items.filter((it) => getCardStatus(it.id) === state.srsFilter);
      }
      if (q) {
        items = items.filter((it) =>
          normSearch(it.word).includes(q) ||
          normSearch(it.roman).includes(q) ||
          normSearch(it.meaning).includes(q) ||
          normSearch(it.topic).includes(q) ||
          String(it.word || "").toLowerCase().includes(String(state.searchQuery || "").trim().toLowerCase())
        );
      }
      return applyStudyOrder(items);
    };
  }

  /* -------------------- 3. SM-2 Interval Preview + 250ms Flip Guard + Daily Log -------------------- */
  let lastFlipAt = 0;
  if (typeof window.flipVocab === "function") {
    const _origFlip = window.flipVocab;
    window.flipVocab = function (...args) {
      lastFlipAt = Date.now();
      return _origFlip.apply(this, args);
    };
  }

  function previewNextInterval(cardId, quality) {
    const rec = (typeof srsStore !== "undefined" && srsStore[cardId]) ? srsStore[cardId] : [250, 0, 0, 0];
    let [ease, intD, reps] = rec;
    if (quality === 1) return "10m · 0/2";
    if (quality === 2) return "1d · 0/2";
    if (quality === 3) {
      const nReps = reps + 1;
      const nInt = nReps === 1 ? 1 : (nReps === 2 ? 6 : Math.max(6, Math.round((intD || 6) * (ease / 100))));
      return nReps >= 2 ? `${nInt}d · ★ Master` : `${nInt}d · 1/2 Good`;
    }
    const nReps = Math.max(2, reps + 1);
    const nInt = reps <= 1 ? 4 : Math.max(4, Math.round((intD || 4) * (ease / 100) * 1.3));
    return `${nInt}d · ★ Master`;
  }

  if (typeof window.rateSRS === "function") {
    const _prevRatePeak = window.rateSRS;
    window.rateSRS = function (cardId, quality, ...rest) {
      // 250ms anti-spam guard immediately after flipping
      if (state.activeTab === "vocab" && state.vocabView === "flashcard" && Date.now() - lastFlipAt < 250) {
        return;
      }
      const res = _prevRatePeak.call(this, cardId, quality, ...rest);
      try {
        if (!state.userProfile || typeof state.userProfile !== "object") state.userProfile = {};
        if (!state.userProfile.dailyLog || typeof state.userProfile.dailyLog !== "object") state.userProfile.dailyLog = {};
        const tk = localDateKey(0);
        state.userProfile.dailyLog[tk] = (Number(state.userProfile.dailyLog[tk]) || 0) + 1;
        if (typeof saveMeta === "function") saveMeta();
      } catch {}
      return res;
    };
  }

  /* -------------------- 4. Progressive Disclosure, Live Button Labels & Study Order Bar -------------------- */
  function enhanceVocabUI() {
    if (typeof state === "undefined" || state.activeTab !== "vocab") return;

    // A) Inject Study Order selector + Progressive Disclosure toggle + Reset 0/25 button
    const batchWrap = document.getElementById("vocabBatchControls");
    if (batchWrap && !document.getElementById("vk-order-select")) {
      const ctrl = document.createElement("div");
      ctrl.className = "flex flex-wrap items-center gap-1.5 mt-1.5 sm:mt-0";
      ctrl.innerHTML = `
        <select id="vk-order-select" aria-label="Study Order" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-ivory dark:bg-slate-900 border border-editorialBorder dark:border-slate-700 text-slate-700 dark:text-slate-200">
          <option value="cefr" ${prefs.studyOrder === "cefr" ? "selected" : ""}>Order: CEFR Frequency</option>
          <option value="alpha_native" ${prefs.studyOrder === "alpha_native" ? "selected" : ""}>Order: Script Alphabetical</option>
          <option value="alpha_rev" ${prefs.studyOrder === "alpha_rev" ? "selected" : ""}>Order: Reverse Script</option>
          <option value="alpha_roman" ${prefs.studyOrder === "alpha_roman" ? "selected" : ""}>Order: Translit (A → Z)</option>
          <option value="examples_first" ${prefs.studyOrder === "examples_first" ? "selected" : ""}>Order: Examples First</option>
          <option value="unmastered_first" ${prefs.studyOrder === "unmastered_first" ? "selected" : ""}>Order: Unmastered First</option>
        </select>
        <button type="button" id="vk-toggle-disclosure" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${prefs.hideBackDetails ? "bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700" : "bg-ivory dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-editorialBorder dark:border-slate-700"}" title="Hide examples/notes on card back until clicked (Sastrasvam style)">
          ${prefs.hideBackDetails ? "👁 Clean Back: ON" : "👁 Clean Back: OFF"}
        </button>
        <button type="button" id="vk-reset-cycle" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 transition" title="Reset stuck 25-card checkpoint counter for this deck to 0/25">
          ↺ Reset 0/25
        </button>`;
      batchWrap.appendChild(ctrl);

      document.getElementById("vk-order-select").onchange = (e) => {
        prefs.studyOrder = e.target.value;
        savePrefs();
        state.cardIndexInSet = 0;
        state.listPage = 0;
        state.shuffledIds = null;
        state.vocabFlipped = false;
        if (typeof renderWorkspace === "function") renderWorkspace();
      };
      document.getElementById("vk-toggle-disclosure").onclick = () => {
        prefs.hideBackDetails = !prefs.hideBackDetails;
        savePrefs();
        if (typeof renderWorkspace === "function") renderWorkspace();
      };
      document.getElementById("vk-reset-cycle").onclick = () => {
        const key = `${state.langId}-${state.level}`;
        if (state.retentionState && state.retentionState.checkpoints && state.retentionState.checkpoints[key]) {
          state.retentionState.checkpoints[key].studiedIds = [];
          state.retentionState.checkpoints[key].hardAgainIds = [];
          state.retentionState.checkpoints[key].recoveryQueue = [];
          state.retentionState.checkpoints[key].lastAt = Date.now();
          try { localStorage.setItem("vakyatra_retention_v1", JSON.stringify(state.retentionState)); } catch {}
          if (typeof saveMeta === "function") saveMeta();
          if (typeof showToast === "function") showToast(`${state.langId.toUpperCase()} ${state.level} cycle reset cleanly to 0/25.`, "↺");
          if (typeof renderWorkspace === "function") renderWorkspace();
        }
      };
    }

    // B) Live SM-2 Interval & Mastery Previews on the 4 Rating Buttons
    const rateBtns = document.querySelectorAll('#vocabResultsArea button[onclick^="rateSRS("]');
    if (rateBtns.length === 4) {
      const m = rateBtns[0].getAttribute("onclick").match(/rateSRS\('([^']+)'/);
      const activeId = m ? m[1] : null;
      if (activeId) {
        [1, 2, 3, 4].forEach((q, idx) => {
          const sub = rateBtns[idx].querySelector("div:nth-child(2)");
          if (sub) sub.textContent = previewNextInterval(activeId, q);
        });
      }
    }

    // C) Progressive Disclosure on Flashcard Back (collapse Example & Note behind toggle buttons)
    const backFace = document.querySelector("#vocabCardInner .card-3d-back");
    if (backFace && prefs.hideBackDetails && !backFace.dataset.vkDisclosed) {
      backFace.dataset.vkDisclosed = "1";
      const exBox = backFace.querySelector(".bg-white\\/10.rounded-2xl");
      const noteEl = Array.from(backFace.querySelectorAll("div.text-xs")).find((d) => /^\s*Note:/i.test(d.textContent || ""));
      if (exBox || noteEl) {
        const bar = document.createElement("div");
        bar.className = "flex flex-wrap items-center gap-2 pt-1";
        if (exBox) {
          exBox.classList.add("hidden");
          const bEx = document.createElement("button");
          bEx.type = "button";
          bEx.className = "vk-reveal-btn";
          bEx.textContent = "Show Example Sentence";
          bEx.onclick = (e) => {
            e.stopPropagation();
            const open = !exBox.classList.toggle("hidden");
            bEx.textContent = open ? "Hide Example Sentence" : "Show Example Sentence";
          };
          bar.appendChild(bEx);
        }
        if (noteEl) {
          noteEl.classList.add("hidden");
          const bNt = document.createElement("button");
          bNt.type = "button";
          bNt.className = "vk-reveal-btn";
          bNt.textContent = "Show Usage Note";
          bNt.onclick = (e) => {
            e.stopPropagation();
            const open = !noteEl.classList.toggle("hidden");
            bNt.textContent = open ? "Hide Usage Note" : "Show Usage Note";
          };
          bar.appendChild(bNt);
        }
        const anchor = exBox || noteEl;
        anchor.parentNode.insertBefore(bar, anchor);
      }
    }
  }

  /* -------------------- 5. Global Command Palette (Ctrl+K or /) -------------------- */
  let cmdActiveIdx = 0;
  let cmdHits = [];

  function ensureCmdPalette() {
    if (document.getElementById("vkCmdBackdrop")) return;
    const div = document.createElement("div");
    div.id = "vkCmdBackdrop";
    div.className = "vk-cmd-bd hidden";
    div.innerHTML = `
      <div class="vk-cmd-box" role="dialog" aria-modal="true" aria-label="VakYatra Instant Lookup">
        <div class="vk-cmd-inrow">
          <span>🔍</span>
          <input id="vkCmdInput" type="search" class="vk-cmd-input" placeholder="Search active deck, grammar rules, or classics (script, roman, English)..." />
          <span class="vk-cmd-kbd">Esc</span>
        </div>
        <div id="vkCmdResults" class="vk-cmd-res"></div>
      </div>`;
    document.body.appendChild(div);
    div.addEventListener("click", (e) => { if (e.target === div) closeCmdPalette(); });
    const inp = document.getElementById("vkCmdInput");
    inp.addEventListener("input", () => { cmdActiveIdx = 0; renderCmdResults(inp.value); });
    inp.addEventListener("keydown", (e) => {
      const els = document.querySelectorAll(".vk-cmd-item");
      if (e.key === "ArrowDown") { e.preventDefault(); cmdActiveIdx = Math.min(els.length - 1, cmdActiveIdx + 1); els.forEach((x, i) => x.classList.toggle("active", i === cmdActiveIdx)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); cmdActiveIdx = Math.max(0, cmdActiveIdx - 1); els.forEach((x, i) => x.classList.toggle("active", i === cmdActiveIdx)); }
      else if (e.key === "Enter" && els[cmdActiveIdx]) { e.preventDefault(); els[cmdActiveIdx].click(); }
    });
  }

  function openCmdPalette(prefill = "") {
    ensureCmdPalette();
    const bd = document.getElementById("vkCmdBackdrop");
    const inp = document.getElementById("vkCmdInput");
    bd.classList.remove("hidden");
    inp.value = prefill;
    cmdActiveIdx = 0;
    renderCmdResults(prefill);
    setTimeout(() => { inp.focus(); inp.select(); }, 20);
  }

  function closeCmdPalette() {
    document.getElementById("vkCmdBackdrop")?.classList.add("hidden");
  }

  function renderCmdResults(query) {
    const res = document.getElementById("vkCmdResults");
    if (!res) return;
    const q = normSearch(query).trim();
    const deck = typeof getActiveVocabDeck === "function" ? getActiveVocabDeck().items || [] : [];
    const gram = typeof getActiveGrammarDeck === "function" ? getActiveGrammarDeck().items || [] : [];
    const hits = [];

    for (let i = 0; i < deck.length; i++) {
      const it = deck[i];
      if (!q || normSearch(it.word).includes(q) || normSearch(it.roman).includes(q) || normSearch(it.meaning).includes(q) || String(it.word || "").includes(query.trim())) {
        hits.push({ kind: state.level, idx: i, title: it.word, sub: `${it.roman} — ${it.meaning}`, item: it, type: "vocab" });
        if (hits.length >= 26) break;
      }
    }
    for (let i = 0; i < gram.length && hits.length < 32; i++) {
      const g = gram[i];
      if (!q || normSearch(g.title + " " + g.formula + " " + g.example).includes(q)) {
        hits.push({ kind: "Grammar", idx: i, title: g.title, sub: g.formula || g.exampleMeaning, item: g, type: "grammar" });
      }
    }

    cmdHits = hits;
    if (!hits.length) {
      res.innerHTML = `<div style="padding:24px;text-align:center;opacity:.65;font-size:13px">No matches in ${state.langId.toUpperCase()} ${state.level} for "${esc(query)}".</div>`;
      return;
    }

    res.innerHTML = hits.map((h, i) => `
      <div class="vk-cmd-item ${i === cmdActiveIdx ? "active" : ""}" data-vci="${i}">
        <div style="min-width:0">
          <div class="script-${state.langId}" style="font-weight:700;font-size:15px">${esc(h.title)}</div>
          <div style="font-size:12px;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:470px">${esc(h.sub)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          <button type="button" data-vcsay="${i}" class="px-2 py-1 rounded-lg bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 text-xs" title="Pronounce">🔊</button>
          <span class="vk-cmd-tag">${esc(h.kind)}</span>
        </div>
      </div>`).join("");

    res.querySelectorAll("[data-vcsay]").forEach((b) => {
      b.onclick = (e) => {
        e.stopPropagation();
        const h = cmdHits[Number(b.dataset.vcsay)];
        if (h && typeof speakText === "function") speakText(h.type === "vocab" ? h.item.word : (h.item.example || h.item.title), state.langId);
      };
    });
    res.querySelectorAll(".vk-cmd-item").forEach((el) => {
      el.onclick = () => {
        const h = cmdHits[Number(el.dataset.vci)];
        if (!h) return;
        closeCmdPalette();
        if (h.type === "vocab") {
          state.searchQuery = ""; state.topicFilter = "ALL"; state.srsFilter = "ALL"; state.shuffledIds = null;
          if (typeof setTab === "function") setTab("vocab");
          state.vocabView = "flashcard";
          const list = getFilteredVocab();
          const pos = list.findIndex((x) => x.id === h.item.id);
          state.cardIndexInSet = pos >= 0 ? pos : 0;
          state.vocabFlipped = false;
          if (typeof renderWorkspace === "function") renderWorkspace();
        } else {
          if (typeof setTab === "function") setTab("grammar");
          state.grammarIdx = h.idx;
          if (typeof renderWorkspace === "function") renderWorkspace();
        }
      };
    });
  }

  function injectHeaderSearchButton() {
    const bar = document.getElementById("displayModeBarDesktop");
    if (!bar || document.getElementById("vkBtnQuickSearch")) return;
    const btn = document.createElement("button");
    btn.id = "vkBtnQuickSearch";
    btn.type = "button";
    btn.title = "Instant Search (Ctrl+K or /)";
    btn.className = "px-2.5 py-1.5 rounded-xl text-xs font-bold bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-saffron transition flex items-center gap-1.5";
    btn.innerHTML = `<span>🔍</span><span class="vk-cmd-kbd">Ctrl+K</span>`;
    btn.onclick = () => openCmdPalette("");
    bar.insertAdjacentElement("beforebegin", btn);
  }

  /* -------------------- 6. 12-Week Heatmap, Weakspots & UTF-8 Anki TSV Export -------------------- */
  function buildHeatmapHTML() {
    const log = (state.userProfile && state.userProfile.dailyLog) ? state.userProfile.dailyLog : {};
    let total84 = 0;
    const cols = [];
    for (let w = 11; w >= 0; w--) {
      const cells = [];
      for (let d = 6; d >= 0; d--) {
        const k = localDateKey(-(w * 7 + d));
        const c = Number(log[k]) || 0;
        total84 += c;
        const lv = c >= 25 ? "vk-hm-l4" : c >= 12 ? "vk-hm-l3" : c >= 5 ? "vk-hm-l2" : c >= 1 ? "vk-hm-l1" : "";
        cells.push(`<div class="vk-hm-cell ${lv}" title="${k}: ${c} review${c === 1 ? "" : "s"}"></div>`);
      }
      cols.push(`<div class="vk-hm-col">${cells.join("")}</div>`);
    }
    return `
      <div id="vkHeatmapBlock" class="space-y-2 pt-3 border-t border-editorialBorder dark:border-slate-700">
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">12-Week Consistency Heatmap</span>
          <span class="font-bold text-royal dark:text-amber-400">${total84} Reviews (84d)</span>
        </div>
        <div class="vk-hm-grid">${cols.join("")}</div>
      </div>`;
  }

  function exportAnkiTSV(mode) {
    let rows = [];
    const deck = typeof getActiveVocabDeck === "function" ? getActiveVocabDeck().items || [] : [];
    if (mode === "deck") {
      rows = deck.map((c) => [`${c.word} (${c.roman})`, `${c.meaning} [${c.pos || ""} ${c.topic || ""}]`.trim(), c.example ? `${c.example} — ${c.exampleMeaning || ""}` : (c.note || "")]);
    } else if (mode === "mastered") {
      rows = deck.filter((c) => isMasteredFast(c.id)).map((c) => [`${c.word} (${c.roman})`, c.meaning, c.example || ""]);
    } else if (mode === "errors") {
      const errs = (state.retentionState && state.retentionState.errorLog) ? Object.values(state.retentionState.errorLog) : [];
      rows = errs.filter((e) => e && e.langId === state.langId).map((e) => [`${e.word} (${e.roman || ""})`, e.meaning || "", `Misses: ${e.misses || 1}`]);
    }
    if (!rows.length) {
      if (typeof showToast === "function") showToast("No cards available for this Anki export.", "⚠️");
      return;
    }
    const tsv = rows.map((r) => r.map((x) => String(x || "").replace(/\t|\r|\n/g, " ")).join("\t")).join("\n");
    const blob = new Blob(["\uFEFF" + tsv], { type: "text/tab-separated-values;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `vakyatra_${state.langId}_${state.level}_${mode}_anki.tsv`;
    a.click();
    if (typeof showToast === "function") showToast(`Exported ${rows.length.toLocaleString()} cards to Anki TSV!`, "⬇");
  }

  function enhanceBackupAndErrorModals() {
    const dataBody = document.querySelector("#dataModal .overflow-y-auto");
    if (dataBody) {
      const prevHm = document.getElementById("vkHeatmapBlock");
      if (prevHm) prevHm.remove();
      dataBody.insertAdjacentHTML("beforeend", buildHeatmapHTML());

      if (!document.getElementById("vkAnkiBlock")) {
        const ankiDiv = document.createElement("div");
        ankiDiv.id = "vkAnkiBlock";
        ankiDiv.className = "space-y-2.5 pt-3 border-t border-editorialBorder dark:border-slate-700";
        ankiDiv.innerHTML = `
          <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Anki Export (UTF-8 TSV)</h4>
          <div class="flex flex-wrap gap-2">
            <button type="button" id="vkAnkiDeck" class="px-3 py-2 rounded-xl bg-ivory dark:bg-slate-700 border border-editorialBorder dark:border-slate-600 text-xs font-bold hover:border-saffron transition">⬇ Active Level Deck</button>
            <button type="button" id="vkAnkiMast" class="px-3 py-2 rounded-xl bg-ivory dark:bg-slate-700 border border-editorialBorder dark:border-slate-600 text-xs font-bold hover:border-saffron transition">⬇ Mastered Cards</button>
            <button type="button" id="vkAnkiErr" class="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold transition">⬇ Active Error Log</button>
          </div>`;
        dataBody.appendChild(ankiDiv);
        document.getElementById("vkAnkiDeck").onclick = () => exportAnkiTSV("deck");
        document.getElementById("vkAnkiMast").onclick = () => exportAnkiTSV("mastered");
        document.getElementById("vkAnkiErr").onclick = () => exportAnkiTSV("errors");
      }
    }

    // Add Leech count + Weakspot Telemetry inside Error Log Modal when opened
    const errBody = document.getElementById("errorLogBody");
    if (errBody && !document.getElementById("vkWeakspots")) {
      const errs = (state.retentionState && state.retentionState.errorLog)
        ? Object.values(state.retentionState.errorLog).filter((e) => e && e.langId === state.langId)
        : [];
      if (errs.length) {
        const leeches = errs.filter((e) => (Number(e.misses) || 0) >= 4).length;
        const byLevel = {};
        errs.forEach((e) => { const lv = e.level || "A1"; byLevel[lv] = (byLevel[lv] || 0) + (Number(e.misses) || 1); });
        const sorted = Object.entries(byLevel).sort((a, b) => b[1] - a[1]);
        const maxV = sorted[0] ? sorted[0][1] : 1;
        const box = document.createElement("div");
        box.id = "vkWeakspots";
        box.className = "p-3.5 rounded-2xl bg-ivory dark:bg-slate-900/70 border border-editorialBorder dark:border-slate-700 space-y-2 mb-3";
        box.innerHTML = `
          <div class="flex items-center justify-between text-[11px] font-bold">
            <span class="uppercase tracking-wider text-slate-500">Weakspot Forensics (${state.langId.toUpperCase()})</span>
            <span class="${leeches ? "text-rose-600 dark:text-rose-400" : "text-emerald-600"}">${leeches ? `⚠ ${leeches} Leech${leeches > 1 ? "es" : ""} (4+ misses)` : "0 Leeches"}</span>
          </div>
          ${sorted.map(([lv, cnt]) => `
            <div class="flex items-center gap-2 text-xs">
              <span class="w-8 font-bold">${esc(lv)}</span>
              <div class="vk-bar-track"><div class="vk-bar-fill" style="width:${Math.round((cnt / maxV) * 100)}%"></div></div>
              <span class="w-12 text-right font-semibold opacity-75">${cnt} err</span>
            </div>`).join("")}`;
        errBody.insertBefore(box, errBody.firstChild);
      }
    }
  }

  if (typeof window.openDataModal === "function") {
    const _origData = window.openDataModal;
    window.openDataModal = function (...args) {
      const out = _origData.apply(this, args);
      setTimeout(enhanceBackupAndErrorModals, 30);
      return out;
    };
  }
  if (typeof window.openErrorLogModal === "function") {
    const _origErrM = window.openErrorLogModal;
    window.openErrorLogModal = function (...args) {
      const out = _origErrM.apply(this, args);
      setTimeout(enhanceBackupAndErrorModals, 30);
      return out;
    };
  }

  /* -------------------- 7. Auto-Scrolling Bottom Grammar Rule Ticker -------------------- */
  let curriculumCache = null;

  async function loadGrammarCurriculum() {
    if (curriculumCache) return curriculumCache;
    try {
      const r = await fetch("/data/grammar_curriculum.json");
      if (r.ok) curriculumCache = await r.json();
    } catch {}
    curriculumCache = curriculumCache || {};
    if (!curriculumCache.ur) curriculumCache.ur = URDU_GRAMMAR_FALLBACK;
    return curriculumCache;
  }

  function openRuleInspectModal(rule, lv) {
    let bd = document.getElementById("vkRuleModalBd");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "vkRuleModalBd";
      bd.className = "vk-cmd-bd";
      bd.onclick = (e) => { if (e.target === bd) bd.classList.add("hidden"); };
      document.body.appendChild(bd);
    }
    const ex = (rule.examples && rule.examples[0]) ? rule.examples[0] : null;
    bd.classList.remove("hidden");
    bd.innerHTML = `
      <div class="vk-cmd-box p-5 space-y-3" style="max-width:540px">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="vk-cmd-tag">${esc(state.langId.toUpperCase())} · ${esc(lv)} · ${esc(rule.tag || "Grammar")}</span>
            <h3 class="font-serif text-2xl mt-1">${esc(rule.title)}</h3>
          </div>
          <button type="button" id="vkRuleClose" class="px-2.5 py-1 rounded-xl bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 text-xs font-bold">✕</button>
        </div>
        <div class="font-mono text-xs font-bold p-2.5 rounded-xl bg-ivory dark:bg-slate-900 border border-editorialBorder dark:border-slate-700 text-royal dark:text-amber-300">${esc(rule.formula)}</div>
        <p class="text-xs sm:text-sm leading-relaxed opacity-90">${esc(rule.explanation)}</p>
        ${ex ? `
          <div class="p-3 rounded-xl bg-indigo-50/70 dark:bg-slate-900/80 border border-indigo-200/60 dark:border-slate-700 flex items-center justify-between gap-3">
            <div>
              <div class="script-${state.langId} font-bold text-base">${esc(ex[0])}</div>
              <div class="text-xs text-saffron">${esc(ex[1] || "")}</div>
              <div class="text-xs opacity-80">"${esc(ex[2] || "")}"</div>
            </div>
            <button type="button" id="vkRuleSay" class="px-3 py-1.5 rounded-xl bg-royal text-white text-xs font-bold shrink-0">🔊 Hear</button>
          </div>` : ""}
        ${rule.pitfall ? `<div class="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs"><strong>⚠️ Pitfall:</strong> ${esc(rule.pitfall)}</div>` : ""}
      </div>`;
    document.getElementById("vkRuleClose").onclick = () => bd.classList.add("hidden");
    const say = document.getElementById("vkRuleSay");
    if (say && ex && typeof speakText === "function") say.onclick = () => speakText(ex[0], state.langId);
  }

  async function renderGrammarTicker() {
    const studyEl = document.getElementById("studyAppView");
    const existing = document.getElementById("vkGrammarTicker");
    if (!studyEl || studyEl.classList.contains("hidden")) {
      if (existing) existing.classList.add("hidden");
      document.body.classList.remove("vk-has-ticker");
      return;
    }

    const cur = await loadGrammarCurriculum();
    const langObj = cur[state.langId] || {};
    const levels = prefs.tickerLevelOnly ? [state.level] : ["A1", "A2", "B1", "B2", "C1", "C2"];
    const rules = [];
    levels.forEach((lv) => {
      (langObj[lv] || []).forEach((r) => rules.push({ lv, rule: r }));
    });
    if (!rules.length) {
      if (existing) existing.classList.add("hidden");
      return;
    }

    let bar = existing;
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "vkGrammarTicker";
      document.body.appendChild(bar);
    }
    bar.classList.remove("hidden");

    if (prefs.tickerHidden) {
      bar.className = "vk-ticker vk-ticker-min";
      document.body.classList.remove("vk-has-ticker");
      bar.innerHTML = `<button type="button" id="vkTkShow" class="text-xs font-bold text-royal dark:text-amber-300">📜 Grammar Ticker</button>`;
      document.getElementById("vkTkShow").onclick = () => { prefs.tickerHidden = false; savePrefs(); renderGrammarTicker(); };
      return;
    }

    document.body.classList.add("vk-has-ticker");
    bar.className = `vk-ticker ${prefs.tickerPaused ? "paused" : ""}`;
    const chips = rules.map((x, idx) => `
      <button type="button" class="vk-ticker-chip" data-tk-i="${idx}">
        <span style="font-weight:800;color:#D97706">${esc(x.lv)}</span>
        <span style="font-weight:700">${esc(x.rule.title)}:</span>
        <span style="opacity:.8">${esc(x.rule.formula)}</span>
      </button>`).join("");
    const dur = Math.max(38, rules.length * 10);
    bar.innerHTML = `
      <span class="font-extrabold text-[10px] uppercase tracking-wider text-royal dark:text-amber-400 shrink-0">${esc(state.langId.toUpperCase())} Rules</span>
      <div class="vk-ticker-viewport">
        <div class="vk-ticker-track" style="--vk-dur:${dur}s">${chips}${chips}</div>
      </div>
      <button type="button" id="vkTkLv" class="px-2 py-0.5 rounded-lg text-[10px] font-bold border border-editorialBorder dark:border-slate-700 shrink-0" title="Toggle current level vs all A1-C2">${prefs.tickerLevelOnly ? state.level : "A1–C2"}</button>
      <button type="button" id="vkTkPause" class="px-2 py-0.5 rounded-lg text-[10px] font-bold border border-editorialBorder dark:border-slate-700 shrink-0">${prefs.tickerPaused ? "▶" : "⏸"}</button>
      <button type="button" id="vkTkHide" class="px-1.5 py-0.5 rounded-lg text-[10px] font-bold opacity-60 hover:opacity-100 shrink-0" title="Minimize ticker">✕</button>`;

    bar.querySelectorAll("[data-tk-i]").forEach((b) => {
      b.onclick = () => {
        const entry = rules[Number(b.dataset.tkI)];
        if (entry) openRuleInspectModal(entry.rule, entry.lv);
      };
    });
    document.getElementById("vkTkLv").onclick = () => { prefs.tickerLevelOnly = !prefs.tickerLevelOnly; savePrefs(); renderGrammarTicker(); };
    document.getElementById("vkTkPause").onclick = () => { prefs.tickerPaused = !prefs.tickerPaused; savePrefs(); renderGrammarTicker(); };
    document.getElementById("vkTkHide").onclick = () => { prefs.tickerHidden = true; savePrefs(); renderGrammarTicker(); };
  }

  /* -------------------- 8. Mobile Touch-Swipe, Keyboard Shortcuts & SW Registration -------------------- */
  function attachTouchSwipe() {
    const ws = document.getElementById("workspace");
    if (!ws || ws.dataset.vkSwipeBound) return;
    ws.dataset.vkSwipeBound = "1";
    let sx = 0, sy = 0;
    ws.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
    }, { passive: true });
    ws.addEventListener("touchend", (e) => {
      if (state.activeTab !== "vocab" || state.vocabView !== "flashcard" || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.5 && typeof navVocab === "function") {
        navVocab(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  function attachGlobalKeys() {
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        openCmdPalette("");
        return;
      }
      if (e.key === "Escape") {
        closeCmdPalette();
        document.getElementById("vkRuleModalBd")?.classList.add("hidden");
        return;
      }
      const inInput = document.activeElement && ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName);
      const cmdOpen = !document.getElementById("vkCmdBackdrop")?.classList.contains("hidden");
      const ruleOpen = !document.getElementById("vkRuleModalBd")?.classList.contains("hidden");
      if ((cmdOpen || ruleOpen) && !inInput) {
        e.stopImmediatePropagation();
        return;
      }
      if (!inInput && e.key === "/" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        openCmdPalette("");
      }
    }, true);
  }

  // Fix mobile drawer Display Mode button to cycle all 3 modes cleanly
  if (typeof window.setDisplayMode === "function") {
    const _origDM = window.setDisplayMode;
    window.setDisplayMode = function (mode, ...rest) {
      const out = _origDM.call(this, mode, ...rest);
      const mEl = document.getElementById("mTranslitState");
      if (mEl) mEl.textContent = mode === "script" ? "Script" : mode === "translit" ? "Translit" : "Both";
      return out;
    };
    window.toggleTranslit = function () {
      const order = ["both", "script", "translit"];
      const cur = (state && state.displayMode) || "both";
      window.setDisplayMode(order[(order.indexOf(cur) + 1) % order.length]);
    };
  }

  function boot() {
    injectStyles();
    injectHeaderSearchButton();
    attachTouchSwipe();
    attachGlobalKeys();

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
    }

    // Observe workspace & language changes safely (debounced via rAF)
    let scheduled = false;
    const kick = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        enhanceVocabUI();
        renderGrammarTicker();
      });
    };
    const ws = document.getElementById("workspace");
    if (ws) new MutationObserver(kick).observe(ws, { childList: true, subtree: true });
    const studyEl = document.getElementById("studyAppView");
    if (studyEl) new MutationObserver(kick).observe(studyEl, { attributes: true, attributeFilter: ["class"] });

    kick();
    setTimeout(kick, 450);
  }

  window.VakYatraPeak = { openCmdPalette, exportAnkiTSV, renderGrammarTicker };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();