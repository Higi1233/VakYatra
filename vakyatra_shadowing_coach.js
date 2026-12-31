/* VakYatra Batch 3: Web Speech Pronunciation Shadowing Coach (v27)
 * Ported from VerbaVia shadowing-coach.js for all 9 Indian languages:
 *  - BCP-47 speech recognition locales for HI, TA, TE, KN, ML, SA, BN, MR, UR
 *  - Listen (1.0x / 0.7x slow) -> Speak Aloud -> Per-word alignment & match scoring
 *  - Graceful manual/typed fallback when browser SpeechRecognition is unavailable
 */
(function () {
  'use strict';

  const SHADOW_STATS_KEY = 'vk_shadowing_v1';

  const LANG_BCP47 = {
    hi: 'hi-IN',
    ta: 'ta-IN',
    te: 'te-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
    sa: 'hi-IN', // Web Speech uses hi-IN acoustic model for Devanagari Sanskrit
    bn: 'bn-IN',
    mr: 'mr-IN',
    ur: 'ur-IN'
  };

  const SHADOW_PROMPTS = {
    hi: [
      { text: 'नमस्ते, आप कैसे हैं?', roman: 'namaste, āp kaise haĩ?', meaning: 'Hello, how are you?' },
      { text: 'कृपया थोड़ा धीरे बोलिए।', roman: 'kṛpayā thoṛā dhīre boliye', meaning: 'Please speak a little slowly.' },
      { text: 'आज मौसम बहुत सुहावना है।', roman: 'āj mausam bahut suhāvnā hai', meaning: 'Today the weather is very pleasant.' }
    ],
    ta: [
      { text: 'வணக்கம், நீங்கள் எப்படி இருக்கிறீர்கள்?', roman: 'vaṇakkam, nīṅkaḷ eppaṭi irukkiṟīrkaḷ?', meaning: 'Hello, how are you?' },
      { text: 'தயவுசெய்து மெதுவாகப் பேசுங்கள்.', roman: 'tayavuceytu metuvākap pēcuṅkaḷ', meaning: 'Please speak slowly.' }
    ],
    te: [
      { text: 'నమస్కారం, మీరు ఎలా ఉన్నారు?', roman: 'namaskāraṁ, mīru elā unnāru?', meaning: 'Hello, how are you?' },
      { text: 'దయచేసి కొంచెం నెమ్మదిగా మాట్లాడండి.', roman: 'dayacēsi koncem nemmadigā māṭlāḍaṇḍi', meaning: 'Please speak a little slowly.' }
    ],
    kn: [
      { text: 'ನಮಸ್ಕಾರ, ನೀವು ಹೇಗಿದ್ದೀರಿ?', roman: 'namaskāra, nīvu hēgiddīri?', meaning: 'Hello, how are you?' },
      { text: 'ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ನಿಧಾನವಾಗಿ ಮಾತನಾಡಿ.', roman: 'dayaviṭṭu svalpa nidhānavāgi mātanāḍi', meaning: 'Please speak a little slowly.' }
    ],
    ml: [
      { text: 'നമസ്കാരം, സുഖമാണോ?', roman: 'namaskāraṁ, sukhamāṇō?', meaning: 'Hello, are you well?' },
      { text: 'ദയവായി അല്പം പതുക്കെ സംസാരിക്കൂ.', roman: 'dayavāyi alpaṁ patukke saṁsārikkū', meaning: 'Please speak a little slowly.' }
    ],
    sa: [
      { text: 'नमस्ते, भवान् कथम् अस्ति?', roman: 'namaste, bhavān katham asti?', meaning: 'Hello, how are you?' },
      { text: 'विद्या ददाति विनयम्।', roman: 'vidyā dadāti vinayam', meaning: 'Knowledge bestows humility.' }
    ],
    bn: [
      { text: 'নমস্কার, আপনি কেমন আছেন?', roman: 'namaskār, āpni keman āchen?', meaning: 'Hello, how are you?' },
      { text: 'অনুগ্রহ করে একটু ধীরে বলুন।', roman: 'anugraha kare ekṭu dhīre balun', meaning: 'Please speak a little slowly.' }
    ],
    mr: [
      { text: 'नमस्कार, तुम्ही कसे आहात?', roman: 'namaskār, tumhī kase āhāt?', meaning: 'Hello, how are you?' },
      { text: 'कृपया थोडे हळू बोला.', roman: 'kṛpayā thoḍe haḷū bolā', meaning: 'Please speak a little slowly.' }
    ],
    ur: [
      { text: 'السلام علیکم، آپ کیسے ہیں؟', roman: 'assalām alaikum, āp kaise haĩ?', meaning: 'Peace be upon you, how are you?' },
      { text: 'براہِ کرم ذرا آہستہ بولیے۔', roman: 'barāh-e-karam zarā āhistā boliye', meaning: 'Please speak a little slowly.' }
    ]
  };

  let activeIdx = 0;
  let activePool = [];
  let listening = false;
  let recognition = null;
  let lastResult = null;
  let statusMsg = '';

  function esc(s) {
    return (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function getLangId() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    return st.langId || 'hi';
  }

  function stripDiacritics(s) {
    if (window.VakYatraRecall && typeof window.VakYatraRecall.stripDiacritics === 'function') {
      return window.VakYatraRecall.stripDiacritics(s);
    }
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function levenshtein(a, b) {
    if (window.VakYatraRecall && typeof window.VakYatraRecall.levenshtein === 'function') {
      return window.VakYatraRecall.levenshtein(a, b);
    }
    const s = String(a || ''), t = String(b || '');
    const m = s.length, n = t.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
      }
    }
    return dp[m][n];
  }

  function loadShadowStats() {
    const def = { attempts: 0, totalScore: 0, bestScore: 0, passed: 0 };
    try {
      const raw = localStorage.getItem(SHADOW_STATS_KEY);
      return raw ? Object.assign({}, def, JSON.parse(raw)) : def;
    } catch { return def; }
  }

  function saveShadowStats(st) {
    try { localStorage.setItem(SHADOW_STATS_KEY, JSON.stringify(st)); } catch {}
    try { if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync(); } catch {}
  }

  // ---- Pure Indic-Safe Shadowing Scoring Engine (tested in VM) ----
  const PUNCT_RE = /[।॥.,!?;:"'()\[\]—–\-؟،]+/g;

  function tokenizeWords(text) {
    return String(text || '')
      .replace(PUNCT_RE, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function normToken(tok) {
    // Lowercase + strip Latin combining marks while preserving Indic scripts intact
    return stripDiacritics(String(tok || '').toLowerCase()).replace(PUNCT_RE, '').trim();
  }

  function buildTargetVariants(item) {
    const variants = [];
    if (item && item.text) variants.push(item.text);
    if (item && item.roman) variants.push(item.roman);
    return variants;
  }

  function scoreSingleVariant(spokenText, targetText) {
    const targetTokens = tokenizeWords(targetText);
    const spokenTokens = tokenizeWords(spokenText);
    if (!targetTokens.length) return { score: 0, words: [] };
    if (!spokenTokens.length) {
      return { score: 0, words: targetTokens.map((w) => ({ word: w, status: 'miss', sim: 0 })) };
    }

    const used = new Set();
    let sumSim = 0;
    const words = targetTokens.map((tw) => {
      const nt = normToken(tw);
      let bestSim = 0;
      let bestIdx = -1;
      spokenTokens.forEach((sw, si) => {
        if (used.has(si)) return;
        const ns = normToken(sw);
        if (!ns) return;
        const maxLen = Math.max(nt.length, ns.length, 1);
        const sim = Math.max(0, 1 - levenshtein(nt, ns) / maxLen);
        if (sim > bestSim) {
          bestSim = sim;
          bestIdx = si;
        }
      });
      if (bestIdx >= 0 && bestSim >= 0.55) used.add(bestIdx);
      sumSim += bestSim;
      const status = bestSim >= 0.8 ? 'match' : (bestSim >= 0.55 ? 'close' : 'miss');
      return { word: tw, status, sim: Math.round(bestSim * 100) };
    });

    const score = Math.round((sumSim / targetTokens.length) * 100);
    return { score, words };
  }

  function scoreShadowingAttempt(spokenText, item) {
    const variants = buildTargetVariants(item);
    let best = { score: 0, words: [], transcript: String(spokenText || '').trim(), variantUsed: 'native' };
    variants.forEach((v, idx) => {
      const res = scoreSingleVariant(spokenText, v);
      if (res.score >= best.score) {
        best = { ...res, transcript: String(spokenText || '').trim(), variantUsed: idx === 0 ? 'native' : 'roman' };
      }
    });
    return best;
  }

  function getShadowingPrompts(langId, deck) {
    const prompts = [];
    const list = Array.isArray(deck) ? deck : [];
    list.filter((c) => c && c.example && String(c.example).trim().length >= 6).slice(0, 8).forEach((c) => {
      prompts.push({ text: String(c.example).trim(), roman: c.roman || '', meaning: c.exampleMeaning || c.meaning || '', source: 'deck-example' });
    });
    const base = SHADOW_PROMPTS[langId] || SHADOW_PROMPTS.hi;
    base.forEach((p) => prompts.push({ ...p, source: 'curated' }));
    if (prompts.length < 4) {
      list.slice(0, 6).forEach((c) => {
        if (c && c.word) prompts.push({ text: c.word, roman: c.roman || '', meaning: c.meaning || '', source: 'deck-word' });
      });
    }
    return prompts;
  }

  function getSpeechRecCtor() {
    if (typeof window === 'undefined') return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function stopListening() {
    listening = false;
    if (recognition) {
      try { recognition.abort(); } catch {}
      recognition = null;
    }
  }

  function recordResult(res) {
    lastResult = res;
    const st = loadShadowStats();
    st.attempts++;
    st.totalScore += res.score;
    if (res.score > st.bestScore) st.bestScore = res.score;
    if (res.score >= 75) st.passed++;
    saveShadowStats(st);
  }

  // ---- Modal & UI ----
  function ensureModal() {
    let bd = document.getElementById('vkShadowingModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkShadowingModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'Pronunciation Shadowing Coach');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkShadowingBody"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeShadowingModal(); });
    document.body.appendChild(bd);
    return bd;
  }

  function closeShadowingModal() {
    stopListening();
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch {}
    const bd = document.getElementById('vkShadowingModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkShadowingModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function openShadowingModal() {
    if (typeof document === 'undefined') return;
    stopListening();
    const deck = (typeof window.getFilteredVocab === 'function') ? (window.getFilteredVocab() || []) : [];
    activePool = getShadowingPrompts(getLangId(), deck);
    activeIdx = 0;
    lastResult = null;
    statusMsg = '';
    const bd = ensureModal();
    renderShadowModal();
    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkShadowingModal', bd, { lockScroll: true, onEscape: closeShadowingModal });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function renderShadowModal() {
    const root = document.getElementById('vkShadowingBody');
    if (!root) return;
    const langId = getLangId();
    const bcp = LANG_BCP47[langId] || 'hi-IN';
    const hasRec = Boolean(getSpeechRecCtor());
    const st = loadShadowStats();
    const avg = st.attempts ? Math.round(st.totalScore / st.attempts) : 0;
    const item = activePool[activeIdx % Math.max(1, activePool.length)] || { text: 'नमस्ते', roman: 'namaste', meaning: 'Hello' };

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,.28);padding-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;font-weight:800;">🎙️ Pronunciation Shadowing Coach</h2>
          <div style="font-size:11px;opacity:.75;margin-top:2px;">Locale: <b>${esc(bcp)}</b> · Attempts: ${st.attempts} · Avg: ${avg}% · Best: ${st.bestScore}%</div>
        </div>
        <button type="button" id="vkShadClose" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
      </div>

      <div style="margin-top:14px;padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,.32);background:rgba(15,118,110,.05);">
        <div style="display:flex;justify-content:space-between;font-size:11px;opacity:.75;margin-bottom:8px;">
          <span>Phrase ${(activeIdx % activePool.length) + 1} / ${activePool.length} (${esc(item.source || 'curated')})</span>
          <span>1. Listen → 2. Shadow Aloud</span>
        </div>
        <div style="font-size:23px;font-weight:900;line-height:1.45;">${esc(item.text)}</div>
        ${item.roman ? `<div style="font-size:13px;opacity:.78;margin-top:4px;">${esc(item.roman)}</div>` : ''}
        <div style="font-size:13px;margin-top:6px;opacity:.88;"><b>Meaning:</b> ${esc(item.meaning)}</div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;">
          <button type="button" id="vkShadPlay" style="padding:9px 14px;border-radius:10px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">🔊 Model (1.0x)</button>
          <button type="button" id="vkShadSlow" style="padding:9px 13px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;font-weight:700;cursor:pointer;">🐢 Slow (0.7x)</button>
          ${hasRec ? `
            <button type="button" id="vkShadMic" style="padding:9px 16px;border-radius:10px;border:none;background:${listening ? '#ef4444' : '#0f766e'};color:#fff;font-weight:800;cursor:pointer;">${listening ? '⏹ Stop Listening...' : '🎙️ Speak & Score'}</button>
          ` : `
            <span style="font-size:12px;padding:9px 10px;border-radius:9px;background:rgba(245,158,11,.15);">Mic API unavailable in this browser — use manual check below.</span>
          `}
          <button type="button" id="vkShadNext" style="margin-left:auto;padding:9px 14px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;font-weight:800;cursor:pointer;">Next Phrase →</button>
        </div>

        ${statusMsg ? `<div style="margin-top:10px;font-size:12px;font-weight:700;color:#0d9488;">${esc(statusMsg)}</div>` : ''}

        <form id="vkShadManualForm" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
          <input id="vkShadManualIn" type="text" placeholder="Optional: type or dictate transcript to test alignment..." style="flex:1;min-width:200px;padding:8px 11px;border-radius:9px;border:1px solid #94a3b8;background:transparent;font-size:13px;" />
          <button type="submit" style="padding:8px 14px;border-radius:9px;border:1px solid #4f46e5;background:transparent;font-weight:800;cursor:pointer;font-size:12px;">Score Text</button>
        </form>
      </div>

      ${lastResult ? `
        <div style="margin-top:14px;padding:14px;border-radius:13px;border:1px solid ${lastResult.score >= 75 ? '#10b981' : '#f59e0b'};background:${lastResult.score >= 75 ? 'rgba(16,185,129,.1)' : 'rgba(245,158,11,.1)'};">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:16px;font-weight:900;">${lastResult.score >= 75 ? '✅ Strong Pronunciation!' : '🔁 Keep Polishing'} — ${lastResult.score}%</span>
            <span style="font-size:11px;opacity:.75;">Heard: "${esc(lastResult.transcript || '(nothing detected)')}"</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
            ${lastResult.words.map((w) => {
              const bg = w.status === 'match' ? '#dcfce7;color:#166534' : (w.status === 'close' ? '#fef3c7;color:#92400e' : '#fee2e2;color:#991b1b');
              return `<span style="padding:4px 9px;border-radius:8px;font-size:13px;font-weight:800;background:${bg};">${esc(w.word)} (${w.sim}%)</span>`;
            }).join('')}
          </div>
        </div>
      ` : ''}
    `;

    root.querySelector('#vkShadClose').addEventListener('click', closeShadowingModal);
    root.querySelector('#vkShadPlay').addEventListener('click', () => window.speakText && window.speakText(item.text));
    root.querySelector('#vkShadSlow').addEventListener('click', () => window.vkSpeakSlow && window.vkSpeakSlow(item.text));
    root.querySelector('#vkShadNext').addEventListener('click', () => {
      stopListening();
      activeIdx = (activeIdx + 1) % activePool.length;
      lastResult = null;
      statusMsg = '';
      renderShadowModal();
    });

    const micBtn = root.querySelector('#vkShadMic');
    if (micBtn) {
      micBtn.addEventListener('click', () => {
        if (listening) { stopListening(); statusMsg = 'Stopped.'; renderShadowModal(); return; }
        const Ctor = getSpeechRecCtor();
        if (!Ctor) return;
        recognition = new Ctor();
        recognition.lang = bcp;
        recognition.interimResults = false;
        recognition.maxAlternatives = 3;
        listening = true;
        statusMsg = `Listening in ${bcp}... speak clearly now.`;
        renderShadowModal();

        recognition.onresult = (ev) => {
          listening = false;
          const alts = Array.from(ev.results[0] || []).map((a) => a.transcript).filter(Boolean);
          let best = scoreShadowingAttempt(alts[0] || '', item);
          alts.slice(1).forEach((alt) => {
            const cand = scoreShadowingAttempt(alt, item);
            if (cand.score > best.score) best = cand;
          });
          statusMsg = '';
          recordResult(best);
          renderShadowModal();
        };
        recognition.onerror = (ev) => {
          listening = false;
          statusMsg = `Mic error: ${ev.error || 'no-speech'}. Try again or use manual check.`;
          renderShadowModal();
        };
        recognition.onend = () => {
          if (listening) { listening = false; renderShadowModal(); }
        };
        try { recognition.start(); } catch (e) { listening = false; statusMsg = 'Could not start mic: ' + e.message; renderShadowModal(); }
      });
    }

    root.querySelector('#vkShadManualForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = root.querySelector('#vkShadManualIn').value.trim();
      if (!val) return;
      recordResult(scoreShadowingAttempt(val, item));
      renderShadowModal();
    });
  }

  const api = {
    LANG_BCP47,
    SHADOW_PROMPTS,
    tokenizeWords,
    buildTargetVariants,
    scoreShadowingAttempt,
    getShadowingPrompts,
    loadShadowStats,
    openShadowingModal,
    closeShadowingModal
  };

  window.VakYatraShadowing = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('shadowingCoach', api);
  }
})();
