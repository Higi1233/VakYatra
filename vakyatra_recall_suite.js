/* VakYatra V4 Recall, Unified Daily Review, Mnemonics, Listening-First & C1/C2 Polish Suite */
(function () {
  'use strict';

  const KEYS = {
    MNEMONICS: 'vakyatra_mnemonics_v1',
    DRILL_STATS: 'vakyatra_drill_stats_v1',
    RECALL_PREFS: 'vakyatra_recall_prefs_v1',
    TOMBSTONES: 'vakyatra_tombstones_v1'
  };

  function safeReadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function getStateObj() {
    try { return typeof state !== 'undefined' ? state : (window.state || {}); } catch { return window.state || {}; }
  }

  function getSrsObj() {
    try { return typeof srsStore !== 'undefined' ? srsStore : (window.srsStore || {}); } catch { return window.srsStore || {}; }
  }

  function getNowMin() {
    try { if (typeof nowMin === 'function') return nowMin(); } catch {}
    return Math.floor(Date.now() / 60000);
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '\x26amp;')
      .replace(/</g, '\x26lt;')
      .replace(/>/g, '\x26gt;')
      .replace(/"/g, '\x26quot;')
      .replace(/'/g, '\x26#39;');
  }

  function stripDiacritics(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f\u093c\u064b-\u065f\u0670]/g, '')
      .replace(/[.,!?;:'"()\-–—।॥]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function levenshtein(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j];
        dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
        prev = tmp;
      }
    }
    return dp[n];
  }

  function triggerSync() {
    try { if (typeof scheduleCloudSync === 'function') scheduleCloudSync(); } catch {}
  }

  // ---- Persistent V4 Stores ----
  function loadMnemonics() { return safeReadJSON(KEYS.MNEMONICS, {}); }
  function loadTombstones() {
    const t = safeReadJSON(KEYS.TOMBSTONES, {});
    return {
      mnemonics: (t.mnemonics && typeof t.mnemonics === 'object') ? t.mnemonics : {},
      errorLog: (t.errorLog && typeof t.errorLog === 'object') ? t.errorLog : {},
      srs: (t.srs && typeof t.srs === 'object') ? t.srs : {}
    };
  }
  function loadRecallPrefs() {
    const p = safeReadJSON(KEYS.RECALL_PREFS, {});
    return {
      listeningMode: Boolean(p.listeningMode),
      dailyReviewCap: Number(p.dailyReviewCap) > 0 ? Number(p.dailyReviewCap) : 60,
      shadowSpeed: Number(p.shadowSpeed) > 0 ? Number(p.shadowSpeed) : 0.72,
      stagedRecall: p.stagedRecall !== false,
      updatedAt: Number(p.updatedAt) || 0
    };
  }
  function loadDrillStats() {
    const d = safeReadJSON(KEYS.DRILL_STATS, {});
    return {
      totalAnswered: Number(d.totalAnswered) || 0,
      correct: Number(d.correct) || 0,
      streak: Number(d.streak) || 0,
      bestStreak: Number(d.bestStreak) || 0,
      sessionsCompleted: Number(d.sessionsCompleted) || 0,
      byStage: Object.assign({ 1: 0, 2: 0, 3: 0 }, (d.byStage && typeof d.byStage === 'object') ? d.byStage : {}),
      byMode: Object.assign({ recognition: 0, mcq: 0, cloze: 0, typing: 0, listening: 0 }, (d.byMode && typeof d.byMode === 'object') ? d.byMode : {}),
      lastDrillAt: Number(d.lastDrillAt) || 0
    };
  }

  function saveMnemonic(cardId, keyword, link) {
    if (!cardId) return null;
    const kw = String(keyword || '').trim();
    const lnk = String(link || '').trim();
    if (!kw && !lnk) return deleteMnemonic(cardId);
    const map = loadMnemonics();
    map[cardId] = { keyword: kw, link: lnk, updatedAt: Date.now() };
    safeWriteJSON(KEYS.MNEMONICS, map);
    const tombs = loadTombstones();
    if (tombs.mnemonics[cardId]) {
      delete tombs.mnemonics[cardId];
      safeWriteJSON(KEYS.TOMBSTONES, tombs);
    }
    triggerSync();
    return map[cardId];
  }

  function deleteMnemonic(cardId) {
    if (!cardId) return false;
    const map = loadMnemonics();
    delete map[cardId];
    safeWriteJSON(KEYS.MNEMONICS, map);
    const tombs = loadTombstones();
    tombs.mnemonics[cardId] = Date.now();
    safeWriteJSON(KEYS.TOMBSTONES, tombs);
    triggerSync();
    return true;
  }

  function updateRecallPrefs(patch) {
    const next = Object.assign(loadRecallPrefs(), patch || {}, { updatedAt: Date.now() });
    safeWriteJSON(KEYS.RECALL_PREFS, next);
    triggerSync();
    applyListeningMaskToMainCard();
    enhanceWorkspaceUI();
    return next;
  }

  function recordDrillOutcome(stage, mode, isCorrect) {
    const stats = loadDrillStats();
    stats.totalAnswered += 1;
    if (isCorrect) {
      stats.correct += 1;
      stats.streak += 1;
      if (stats.streak > stats.bestStreak) stats.bestStreak = stats.streak;
    } else {
      stats.streak = 0;
    }
    const sk = String(stage || 1);
    stats.byStage[sk] = (Number(stats.byStage[sk]) || 0) + 1;
    const mk = String(mode || 'recognition');
    stats.byMode[mk] = (Number(stats.byMode[mk]) || 0) + 1;
    stats.lastDrillAt = Date.now();
    safeWriteJSON(KEYS.DRILL_STATS, stats);
    triggerSync();
    return stats;
  }

  function markErrorResolvedTombstone(cardId) {
    if (!cardId) return;
    const tombs = loadTombstones();
    tombs.errorLog[cardId] = Date.now();
    safeWriteJSON(KEYS.TOMBSTONES, tombs);
  }

  // ---- Audio Helper ----
  function playAudio(text, slow = false) {
    if (!text) return;
    try {
      if (slow && typeof window.vkSpeakSlow === 'function') {
        window.vkSpeakSlow(text);
        return;
      }
      if (typeof speakText === 'function') {
        const st = getStateObj();
        const prevSpd = st.audioSpeed;
        if (slow) st.audioSpeed = loadRecallPrefs().shadowSpeed || 0.72;
        speakText(text);
        if (slow) setTimeout(() => { st.audioSpeed = prevSpd; }, 300);
        return;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = slow ? (loadRecallPrefs().shadowSpeed || 0.72) : 1.0;
        window.speechSynthesis.speak(u);
      }
    } catch {}
  }

  // ---- Staged Recall & Cloze Builder (C1/C2 Empty-Example Safe) ----
  function getCardStage(cardId, srsMap) {
    const srs = srsMap || getSrsObj();
    const rec = srs[cardId];
    const reps = Array.isArray(rec) ? (Number(rec[2]) || 0) : 0;
    const intD = Array.isArray(rec) ? (Number(rec[1]) || 0) : 0;
    if (reps >= 2 || intD >= 3) return 3;
    if (reps === 1 || intD >= 1) return 2;
    return 1;
  }

  function buildClozeSentence(card) {
    const ex = String(card && card.example || '').trim();
    const wd = String(card && card.word || '').trim();
    if (!ex || !wd || ex.length < wd.length + 3) return null;
    const idx = ex.indexOf(wd);
    if (idx !== -1) {
      return ex.slice(0, idx) + '_____' + ex.slice(idx + wd.length);
    }
    // Try stem prefix match for inflected Indic words (>= 3 chars)
    const stemLen = Math.max(3, Math.floor(wd.length * 0.7));
    const stem = wd.slice(0, stemLen);
    if (stem.length >= 3) {
      const tokens = ex.split(/(\s+)/);
      let replaced = false;
      const out = tokens.map(tok => {
        if (!replaced && tok.includes(stem)) {
          replaced = true;
          return '_____';
        }
        return tok;
      }).join('');
      if (replaced) return out;
    }
    return null;
  }

  function pickDistractors(target, pool, count = 3) {
    const targetNorm = stripDiacritics(target.word);
    const targetMean = stripDiacritics(target.meaning);
    const samePos = [];
    const others = [];
    for (const c of pool) {
      if (!c || c.id === target.id) continue;
      if (stripDiacritics(c.word) === targetNorm || stripDiacritics(c.meaning) === targetMean) continue;
      if (target.pos && c.pos === target.pos) samePos.push(c);
      else others.push(c);
    }
    const shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    return shuffle(samePos).concat(shuffle(others)).slice(0, count);
  }

  function buildRecallChallenge(card, deckPool, srsMap, prefsOverride) {
    const prefs = prefsOverride || loadRecallPrefs();
    const stage = prefs.stagedRecall ? getCardStage(card.id, srsMap) : 1;
    const clozeText = buildClozeSentence(card);

    if (stage === 2) {
      const distractors = pickDistractors(card, deckPool, 3);
      if (distractors.length >= 2) {
        const options = [card].concat(distractors).sort(() => Math.random() - 0.5);
        if (clozeText) {
          return { stage: 2, mode: 'cloze', clozeText, options, answerId: card.id };
        }
        return { stage: 2, mode: 'mcq', options, answerId: card.id };
      }
    }

    if (stage === 3) {
      return { stage: 3, mode: 'typing', answerId: card.id };
    }

    return {
      stage: 1,
      mode: prefs.listeningMode ? 'listening' : 'recognition',
      answerId: card.id
    };
  }

  function checkTypedRecall(input, card) {
    const userNorm = stripDiacritics(input);
    if (!userNorm) return false;
    const targets = [card.word, card.roman].filter(Boolean).map(stripDiacritics).filter(Boolean);
    for (const t of targets) {
      if (userNorm === t) return true;
      if (t.length >= 5 && levenshtein(userNorm, t) <= 1) return true;
      if (t.length >= 9 && levenshtein(userNorm, t) <= 2) return true;
    }
    return false;
  }

  // ---- Unified Clear-to-Zero Daily Review Queue ----
  function getDueErrorsForLang(langId) {
    const st = getStateObj();
    const log = (st.retentionState && st.retentionState.errorLog) || {};
    const today = getTodayKey();
    return Object.entries(log)
      .filter(([, e]) => e && (!langId || e.lang === langId) && !e.resolved && e.nextDueDate && e.nextDueDate <= today)
      .map(([id, e]) => ({ id, entry: e }));
  }

  function buildUnifiedDailyQueue(deckOverride, srsOverride, prefsOverride, langOverride) {
    const st = getStateObj();
    const langId = langOverride || st.langId || 'hi';
    const deck = Array.isArray(deckOverride) ? deckOverride : ((typeof getActiveVocabDeck === 'function') ? (getActiveVocabDeck() || []) : []);
    const srs = srsOverride || getSrsObj();
    const prefs = prefsOverride || loadRecallPrefs();
    const cap = Number(prefs.dailyReviewCap) || 60;
    const nowM = getNowMin();

    const byId = new Map(deck.map(c => [c.id, c]));
    const seen = new Set();
    const queue = [];

    // 1. Mandatory Next-Day Error-Log Retests (highest priority, never capped)
    const dueErrors = getDueErrorsForLang(langId);
    for (const { id, entry } of dueErrors) {
      const card = byId.get(id) || {
        id,
        word: entry.word || '',
        roman: entry.roman || '',
        meaning: entry.meaning || '',
        example: entry.example || '',
        exampleRoman: entry.exampleRoman || '',
        exampleMeaning: entry.exampleMeaning || '',
        pos: entry.pos || '',
        topic: entry.topic || 'Error Retest',
        note: entry.note || ''
      };
      if (!card.word && !card.meaning) continue;
      seen.add(card.id);
      queue.push({ card, source: 'error-gate', dueMin: 0 });
    }

    // 2. Due SRS Cards (sorted oldest-due first, capped by dailyReviewCap)
    const dueSrs = [];
    for (const c of deck) {
      if (seen.has(c.id)) continue;
      const rec = srs[c.id];
      if (Array.isArray(rec) && rec.length >= 4 && Number(rec[3]) <= nowM) {
        dueSrs.push({ card: c, source: 'srs-due', dueMin: Number(rec[3]) || 0 });
      }
    }
    dueSrs.sort((a, b) => a.dueMin - b.dueMin);
    const cappedDue = dueSrs.slice(0, cap);
    for (const item of cappedDue) {
      seen.add(item.card.id);
      queue.push(item);
    }

    // 3. Unmastered Practice / 25-Card Checkpoint Fill (only when no Error-Log lock blocks new study)
    let checkpointPending = 0;
    const unmastered = [];
    for (const c of deck) {
      const rec = srs[c.id];
      const reps = Array.isArray(rec) ? (Number(rec[2]) || 0) : 0;
      if (reps < 3) {
        checkpointPending += 1;
        if (!seen.has(c.id)) unmastered.push({ card: c, source: 'checkpoint', dueMin: nowM + 1 });
      }
    }

    const minSessionTarget = Math.min(25, cap);
    if (dueErrors.length === 0 && queue.length < minSessionTarget) {
      const needed = minSessionTarget - queue.length;
      for (const item of unmastered.slice(0, needed)) {
        seen.add(item.card.id);
        queue.push(item);
      }
    }

    return {
      queue,
      dueErrorCount: dueErrors.length,
      dueSrsTotal: dueSrs.length,
      dueSrsCapped: cappedDue.length,
      checkpointRemaining: Math.min(25, checkpointPending),
      cap
    };
  }

  // ---- C1/C2 Graceful Example Filter ("All" vs "Has Examples") ----
  let _examplesOnly = false;

  function getExamplesOnlyFilter() { return _examplesOnly; }

  function setExamplesOnlyFilter(val) {
    _examplesOnly = Boolean(val);
    const st = getStateObj();
    st.setIndex = 0;
    st.cardIndexInSet = 0;
    st.listPage = 0;
    st.vocabFlipped = false;
    try {
      if (typeof renderVocabResultsOnly === 'function') renderVocabResultsOnly();
      else if (typeof renderWorkspace === 'function') renderWorkspace();
    } catch {}
    enhanceWorkspaceUI();
    return _examplesOnly;
  }

  function installExampleFilterWrapper() {
    if (typeof window === 'undefined' || typeof window.getFilteredVocab !== 'function') return;
    if (window.getFilteredVocab._vkExWrapped) return;
    const orig = window.getFilteredVocab;
    const wrapped = function (...args) {
      const list = orig.apply(this, args) || [];
      if (!_examplesOnly) return list;
      return list.filter((c) => c && String(c.example || '').trim().length > 0);
    };
    wrapped._vkExWrapped = true;
    window.getFilteredVocab = wrapped;
  }

  function hideEmptyExampleNodes() {
    if (typeof document === 'undefined') return;
    const ws = document.getElementById('workspace') || document;
    ws.querySelectorAll('.card-example, [data-example-block]').forEach((el) => {
      if (!String(el.textContent || '').trim()) el.classList.add('vk-empty-example-hidden');
      else el.classList.remove('vk-empty-example-hidden');
    });
  }

  function getDeckExampleCoverage(deck) {
    const list = Array.isArray(deck) ? deck : [];
    if (!list.length) return { total: 0, withEx: 0, pct: 0 };
    const withEx = list.filter(c => c && String(c.example || '').trim().length > 0).length;
    return { total: list.length, withEx, pct: Math.round((withEx / list.length) * 100) };
  }

  // ---- Styling ----
  function injectStyles() {
    if (document.getElementById('vkRecallSuiteStyles')) return;
    const st = document.createElement('style');
    st.id = 'vkRecallSuiteStyles';
    st.textContent = `
      .vk-recall-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 8px; padding: 10px 14px; border-radius: 18px; margin-bottom: 12px;
        background: rgba(255,255,255,0.88); border: 1px solid rgba(148,163,184,0.28);
        box-shadow: 0 2px 10px rgba(15,23,42,0.04);
      }
      .dark .vk-recall-bar { background: rgba(30,41,59,0.92); border-color: rgba(71,85,105,0.55); }
      .vk-pill-btn {
        display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px;
        border-radius: 12px; font-size: 12px; font-weight: 700; cursor: pointer;
        border: 1px solid rgba(148,163,184,0.35); transition: transform .12s, background .15s;
      }
      .vk-pill-btn:active { transform: scale(0.97); }
      .vk-pill-primary { background: #1e3a8a; color: #fff; border-color: #1e3a8a; }
      .vk-pill-primary:hover { background: #1d4ed8; }
      .vk-pill-gate { background: #be123c; color: #fff; border-color: #be123c; animation: vkPulse 2s infinite; }
      @keyframes vkPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(190,18,60,0.35); } 50% { box-shadow: 0 0 0 6px rgba(190,18,60,0); } }
      .vk-listen-masked { filter: blur(11px); user-select: none; transition: filter .2s ease; }
      .vk-listen-masked:hover { filter: blur(8px); }
      .vk-mnemonic-strip {
        margin-top: 10px; padding: 10px 14px; border-radius: 16px;
        background: rgba(254,243,199,0.45); border: 1px dashed rgba(217,119,6,0.45);
        font-size: 12px;
      }
      .dark .vk-mnemonic-strip { background: rgba(120,53,15,0.22); border-color: rgba(245,158,11,0.38); }
      #vkRecallModal {
        position: fixed; inset: 0; z-index: 70; display: none;
        align-items: center; justify-content: center;
        background: rgba(2,6,23,0.72); backdrop-filter: blur(5px); padding: 12px;
      }
      #vkRecallModal.open { display: flex; }
      .vk-recall-dialog {
        width: 100%; max-width: 680px; max-height: 92vh; display: flex; flex-direction: column;
        border-radius: 24px; overflow: hidden; background: #fff; color: #0f172a;
        border: 1px solid rgba(148,163,184,0.3); box-shadow: 0 24px 60px rgba(0,0,0,0.35);
      }
      .dark .vk-recall-dialog { background: #0f172a; color: #f8fafc; border-color: #334155; }
      .vk-opt-btn {
        width: 100%; text-align: left; padding: 12px 14px; border-radius: 14px;
        border: 1px solid rgba(148,163,184,0.35); font-size: 14px; font-weight: 600;
        background: rgba(248,250,252,0.9); cursor: pointer; transition: all .14s;
      }
      .dark .vk-opt-btn { background: #1e293b; border-color: #334155; color: #f1f5f9; }
      .vk-opt-btn:hover { border-color: #3b82f6; transform: translateY(-1px); }
      .vk-opt-btn.is-right { background: #ecfdf5 !important; border-color: #10b981 !important; color: #065f46 !important; }
      .vk-opt-btn.is-wrong { background: #fff1f2 !important; border-color: #f43f5e !important; color: #9f1239 !important; }
    `;
    document.head.appendChild(st);
  }

  // ---- Recall Studio Modal ----
  let session = null;

  function ensureModal() {
    let m = document.getElementById('vkRecallModal');
    if (m) return m;
    m = document.createElement('div');
    m.id = 'vkRecallModal';
    m.setAttribute('role', 'dialog');
    m.setAttribute('aria-modal', 'true');
    m.setAttribute('aria-labelledby', 'vkRecallTitle');
    m.setAttribute('tabindex', '-1');
    m.addEventListener('click', (e) => { if (e.target === m) closeRecallStudio(); });
    m.innerHTML = `
      <div class="vk-recall-dialog">
        <div class="px-5 py-3.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-900">
          <div>
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-amber-400" id="vkRecallSub">Unified Daily Recall</div>
            <h3 id="vkRecallTitle" class="font-serif text-xl font-bold leading-tight">Clear-to-Zero Review</h3>
          </div>
          <div class="flex items-center gap-2">
            <select id="vkCapSelect" title="Daily SRS Review Cap" class="text-xs font-bold px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800">
              <option value="30">Cap: 30</option>
              <option value="60">Cap: 60</option>
              <option value="100">Cap: 100</option>
              <option value="9999">No Cap</option>
            </select>
            <button type="button" id="vkToggleListenModal" class="vk-pill-btn text-xs">🎧 Listen</button>
            <button type="button" id="vkCloseRecallBtn" class="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500" aria-label="Close">✕</button>
          </div>
        </div>
        <div class="w-full h-1.5 bg-slate-200 dark:bg-slate-800"><div id="vkRecallProg" class="h-full bg-indigo-600 transition-all duration-300" style="width:0%"></div></div>
        <div id="vkRecallBody" class="p-5 overflow-y-auto flex-1 space-y-4"></div>
        <div id="vkRecallFoot" class="px-5 py-3 border-t border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/80 flex items-center justify-between text-[11px] text-slate-500">
          <span>Keys: Space flip · 1–4 rate/pick · R audio · S slow · M mnemonic · Esc close</span>
          <span id="vkRecallStreakBadge" class="font-bold text-indigo-600 dark:text-amber-400"></span>
        </div>
      </div>
    `;
    document.body.appendChild(m);
    m.querySelector('#vkCloseRecallBtn').addEventListener('click', closeRecallStudio);
    m.querySelector('#vkCapSelect').addEventListener('change', (e) => {
      updateRecallPrefs({ dailyReviewCap: Number(e.target.value) || 60 });
      openRecallStudio();
    });
    m.querySelector('#vkToggleListenModal').addEventListener('click', () => {
      const prefs = loadRecallPrefs();
      updateRecallPrefs({ listeningMode: !prefs.listeningMode });
      renderRecallStep();
    });
    return m;
  }

  function openRecallStudio() {
    injectStyles();
    const m = ensureModal();
    const deck = (typeof getActiveVocabDeck === 'function') ? (getActiveVocabDeck() || []) : [];
    const built = buildUnifiedDailyQueue(deck);
    const prefs = loadRecallPrefs();
    m.querySelector('#vkCapSelect').value = String(prefs.dailyReviewCap);

    session = {
      queue: built.queue,
      deck,
      idx: 0,
      revealed: false,
      answered: false,
      lastCorrect: null,
      mnemonicOpen: false,
      challenge: null,
      doneCount: 0,
      correctCount: 0,
      dueErrorCount: built.dueErrorCount,
      dueSrsTotal: built.dueSrsTotal,
      cap: built.cap
    };

    m.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkRecallModal', m, { lockScroll: true, onEscape: closeRecallStudio });
    } else {
      document.body.style.overflow = 'hidden';
    }
    m.focus();
    renderRecallStep();
  }

  function closeRecallStudio() {
    const m = document.getElementById('vkRecallModal');
    if (m) m.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkRecallModal');
    } else {
      document.body.style.overflow = '';
    }
    session = null;
    enhanceWorkspaceUI();
  }

  function renderRecallStep() {
    const m = document.getElementById('vkRecallModal');
    if (!m || !session) return;
    const body = m.querySelector('#vkRecallBody');
    const prog = m.querySelector('#vkRecallProg');
    const sub = m.querySelector('#vkRecallSub');
    const listenBtn = m.querySelector('#vkToggleListenModal');
    const streakBadge = m.querySelector('#vkRecallStreakBadge');
    const prefs = loadRecallPrefs();
    const stats = loadDrillStats();

    listenBtn.textContent = prefs.listeningMode ? '🎧 Listen: ON' : '🎧 Listen: OFF';
    listenBtn.className = 'vk-pill-btn text-xs ' + (prefs.listeningMode ? 'vk-pill-primary' : '');
    streakBadge.textContent = `Streak: ${stats.streak} · Best: ${stats.bestStreak}`;

    if (!session.queue.length || session.idx >= session.queue.length) {
      prog.style.width = '100%';
      const ds = loadDrillStats();
      if (session.doneCount > 0 && !session._countedComplete) {
        ds.sessionsCompleted += 1;
        safeWriteJSON(KEYS.DRILL_STATS, ds);
        triggerSync();
        session._countedComplete = true;
      }
      body.innerHTML = `
        <div class="text-center py-8 space-y-3">
          <div class="text-4xl">🎯</div>
          <h4 class="font-serif text-2xl font-bold">Queue Cleared to Zero!</h4>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            Completed <strong>${session.doneCount}</strong> cards (${session.correctCount} strong recalls).
            ${session.dueSrsTotal > session.cap ? `<br><span class="text-xs">Backlog cap (${session.cap}/day) kept review sustainable.</span>` : ''}
          </p>
          <div class="flex justify-center gap-2 pt-2">
            <button type="button" id="vkDoneCloseBtn" class="vk-pill-btn vk-pill-primary px-5 py-2.5">Back to Deck</button>
            <button type="button" id="vkRunMoreBtn" class="vk-pill-btn px-4 py-2.5">Practice Another 25</button>
          </div>
        </div>
      `;
      body.querySelector('#vkDoneCloseBtn').addEventListener('click', closeRecallStudio);
      body.querySelector('#vkRunMoreBtn').addEventListener('click', openRecallStudio);
      return;
    }

    const item = session.queue[session.idx];
    const card = item.card;
    if (!session.challenge || session.challenge._forId !== card.id + ':' + session.idx) {
      session.challenge = (window.VakYatraRecall && window.VakYatraRecall.buildRecallChallenge ? window.VakYatraRecall.buildRecallChallenge : buildRecallChallenge)(card, session.deck, getSrsObj(), prefs);
      session.challenge._forId = card.id + ':' + session.idx;
      session.revealed = false;
      session.answered = false;
      session.lastCorrect = null;
      session.mnemonicOpen = false;
      if (prefs.listeningMode) setTimeout(() => playAudio(card.word, false), 120);
    }

    const ch = session.challenge;
    const pct = Math.round((session.idx / session.queue.length) * 100);
    prog.style.width = `${pct}%`;

    const sourceBadge = item.source === 'error-gate'
      ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200">🔒 Error-Log Gate</span>'
      : (item.source === 'srs-due'
        ? '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">⏱ SRS Due</span>'
        : '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200">🎯 Checkpoint Practice</span>');

    const stageLabel = ch.mode === 'cloze' ? 'Stage 2 · Cloze Trap'
      : ch.mode === 'mcq' ? 'Stage 2 · Adaptive Choice'
      : ch.mode === 'typing' ? 'Stage 3 · Active Typing'
      : (ch.mode === 'listening' ? 'Stage 1 · Listening-First' : 'Stage 1 · Fast Recall');

    sub.textContent = `Card ${session.idx + 1} / ${session.queue.length} · ${stageLabel}`;

    const mn = loadMnemonics()[card.id];
    const langId = getStateObj().langId || 'hi';

    let promptHTML = '';
    if (ch.mode === 'cloze') {
      promptHTML = `
        <div class="rounded-2xl p-4 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
          <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Fill the blank in context</div>
          <div class="script-${esc(langId)} text-xl sm:text-2xl font-bold leading-relaxed">${esc(ch.clozeText)}</div>
          ${card.exampleMeaning ? `<div class="text-xs text-slate-500 dark:text-slate-400 italic">"${esc(card.exampleMeaning)}"</div>` : ''}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2" id="vkOptGrid">
          ${ch.options.map((o, i) => `
            <button type="button" class="vk-opt-btn" data-opt-idx="${i}" data-opt-id="${esc(o.id)}">
              <span class="text-xs opacity-60 mr-1.5">${i + 1}.</span>
              <span class="script-${esc(langId)} text-base font-bold">${esc(o.word)}</span>
              ${o.roman ? `<span class="text-xs opacity-70 ml-1.5">${esc(o.roman)}</span>` : ''}
            </button>
          `).join('')}
        </div>
      `;
    } else if (ch.mode === 'mcq') {
      promptHTML = `
        <div class="text-center py-4 space-y-2">
          <div class="script-${esc(langId)} text-3xl sm:text-4xl font-bold ${prefs.listeningMode && !session.revealed ? 'vk-listen-masked' : ''}">${esc(card.word)}</div>
          ${card.roman ? `<div class="text-sm text-amber-600 dark:text-amber-400 font-semibold ${prefs.listeningMode && !session.revealed ? 'vk-listen-masked' : ''}">${esc(card.roman)}</div>` : ''}
          <div class="flex justify-center gap-2 pt-1">
            <button type="button" id="vkAudioNormal" class="vk-pill-btn text-xs">🔊 Listen (R)</button>
            <button type="button" id="vkAudioSlow" class="vk-pill-btn text-xs">🐢 Shadow 0.7× (S)</button>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-2" id="vkOptGrid">
          ${ch.options.map((o, i) => `
            <button type="button" class="vk-opt-btn" data-opt-idx="${i}" data-opt-id="${esc(o.id)}">
              <span class="text-xs opacity-60 mr-1.5">${i + 1}.</span>${esc(o.meaning)}
            </button>
          `).join('')}
        </div>
      `;
    } else if (ch.mode === 'typing') {
      promptHTML = `
        <div class="text-center py-3 space-y-2">
          <div class="text-xs font-bold uppercase tracking-wider text-slate-400">Type the word (script or transliteration)</div>
          <div class="font-serif text-2xl sm:text-3xl font-bold">${esc(card.meaning)}</div>
          ${card.pos ? `<div class="text-xs text-slate-500">${esc(card.pos)}</div>` : ''}
          <div class="flex gap-2 max-w-md mx-auto pt-2">
            <input id="vkTypeInput" type="text" autocomplete="off" placeholder="Type native script or roman..." class="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-base font-semibold outline-none focus:ring-2 focus:ring-indigo-500">
            <button type="button" id="vkTypeSubmit" class="vk-pill-btn vk-pill-primary px-4">Check</button>
          </div>
          <div class="pt-1">
            <button type="button" id="vkRevealBtn" class="text-xs font-bold text-slate-400 hover:text-indigo-500 underline">Show Answer (Space)</button>
          </div>
        </div>
      `;
    } else {
      promptHTML = `
        <div class="text-center py-5 space-y-2.5">
          <div class="script-${esc(langId)} text-4xl font-bold ${prefs.listeningMode && !session.revealed ? 'vk-listen-masked' : ''}">${esc(card.word)}</div>
          ${card.roman ? `<div class="text-base text-amber-600 dark:text-amber-400 font-semibold ${prefs.listeningMode && !session.revealed ? 'vk-listen-masked' : ''}">${esc(card.roman)}</div>` : ''}
          <div class="flex justify-center gap-2 pt-1">
            <button type="button" id="vkAudioNormal" class="vk-pill-btn text-xs">🔊 Listen (R)</button>
            <button type="button" id="vkAudioSlow" class="vk-pill-btn text-xs">🐢 Shadow 0.7× (S)</button>
          </div>
          ${!session.revealed ? `<div class="pt-3"><button type="button" id="vkRevealBtn" class="vk-pill-btn vk-pill-primary px-6 py-2.5 text-sm">Reveal Meaning (Space)</button></div>` : ''}
        </div>
      `;
    }

    const answerBlock = session.revealed ? `
      <div class="rounded-2xl p-4 bg-slate-900 text-white space-y-2 border border-slate-700">
        <div class="flex items-center justify-between gap-2">
          <span class="font-serif text-xl font-bold text-amber-300">${esc(card.meaning)}</span>
          <div class="flex gap-1.5">
            <button type="button" id="vkBackAudioW" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold">🔊 Word</button>
            ${card.example ? `<button type="button" id="vkBackAudioEx" class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-amber-300 text-xs font-bold">🔊 Sentence</button>` : ''}
          </div>
        </div>
        <div class="text-sm text-slate-200"><span class="script-${esc(langId)} text-lg font-bold mr-2">${esc(card.word)}</span><span class="text-amber-200">${esc(card.roman || '')}</span></div>
        ${card.example ? `
          <div class="bg-white/10 rounded-xl p-3 space-y-1 text-sm">
            <div class="script-${esc(langId)} font-semibold">${esc(card.example)}</div>
            ${card.exampleRoman ? `<div class="text-xs text-amber-200/90">${esc(card.exampleRoman)}</div>` : ''}
            ${card.exampleMeaning ? `<div class="text-xs text-slate-200 italic">"${esc(card.exampleMeaning)}"</div>` : ''}
          </div>
        ` : ''}
        ${card.note ? `<div class="text-xs text-slate-300"><strong class="text-amber-400">Note:</strong> ${esc(card.note)}</div>` : ''}
      </div>
      <div class="grid grid-cols-4 gap-2 pt-1">
        <button type="button" data-grade="1" class="vk-grade-btn py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-extrabold">1 · Again</button>
        <button type="button" data-grade="2" class="vk-grade-btn py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-extrabold">2 · Hard</button>
        <button type="button" data-grade="3" class="vk-grade-btn py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">3 · Good</button>
        <button type="button" data-grade="4" class="vk-grade-btn py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-extrabold">4 · Easy</button>
      </div>
    ` : '';

    const mnBlock = `
      <div class="vk-mnemonic-strip">
        <div class="flex items-center justify-between gap-2">
          <div>
            <strong class="text-amber-700 dark:text-amber-300">🧠 Mnemonic:</strong>
            ${mn ? `<span class="font-bold ml-1">${esc(mn.keyword)}</span>${mn.link ? ` — <span class="opacity-85">${esc(mn.link)}</span>` : ''}` : '<span class="opacity-65 ml-1">Add a keyword + memory link (M)</span>'}
          </div>
          <button type="button" id="vkMnToggle" class="text-xs font-bold text-indigo-600 dark:text-amber-300 underline">${session.mnemonicOpen ? 'Close' : (mn ? 'Edit' : '+ Add')}</button>
        </div>
        ${session.mnemonicOpen ? `
          <div class="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input id="vkMnKw" type="text" value="${esc(mn ? mn.keyword : '')}" placeholder="Sound-alike keyword..." class="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs">
            <input id="vkMnLink" type="text" value="${esc(mn ? mn.link : '')}" placeholder="Vivid visual memory link..." class="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs">
          </div>
          <div class="mt-2 flex items-center gap-2">
            <button type="button" id="vkMnSave" class="vk-pill-btn vk-pill-primary text-[11px] py-1 px-3">Save Mnemonic</button>
            ${mn ? `<button type="button" id="vkMnDel" class="vk-pill-btn text-[11px] py-1 px-3 text-rose-600">Delete</button>` : ''}
          </div>
        ` : ''}
      </div>
    `;

    body.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">${sourceBadge} <span class="text-xs font-semibold text-slate-400">${esc(card.topic || '')}</span></div>
        <span class="text-xs font-bold text-slate-400">${session.doneCount} done</span>
      </div>
      ${promptHTML}
      ${answerBlock}
      ${mnBlock}
    `;

    // Wire events
    const aNorm = body.querySelector('#vkAudioNormal');
    if (aNorm) aNorm.addEventListener('click', () => playAudio(card.word, false));
    const aSlow = body.querySelector('#vkAudioSlow');
    if (aSlow) aSlow.addEventListener('click', () => playAudio(card.word, true));
    const bW = body.querySelector('#vkBackAudioW');
    if (bW) bW.addEventListener('click', () => playAudio(card.word, false));
    const bEx = body.querySelector('#vkBackAudioEx');
    if (bEx) bEx.addEventListener('click', () => playAudio(card.example, false));
    const rev = body.querySelector('#vkRevealBtn');
    if (rev) rev.addEventListener('click', () => { session.revealed = true; renderRecallStep(); });

    const optGrid = body.querySelector('#vkOptGrid');
    if (optGrid) {
      optGrid.querySelectorAll('.vk-opt-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (session.answered) return;
          session.answered = true;
          const ok = btn.dataset.optId === card.id;
          session.lastCorrect = ok;
          optGrid.querySelectorAll('.vk-opt-btn').forEach(b => {
            if (b.dataset.optId === card.id) b.classList.add('is-right');
            else if (b === btn && !ok) b.classList.add('is-wrong');
          });
          session.revealed = true;
          setTimeout(renderRecallStep, 220);
        });
      });
    }

    const tInput = body.querySelector('#vkTypeInput');
    const tSub = body.querySelector('#vkTypeSubmit');
    if (tInput && tSub) {
      if (!session.revealed) setTimeout(() => tInput.focus(), 40);
      const submitTyped = () => {
        if (session.answered) return;
        const ok = checkTypedRecall(tInput.value, card);
        session.answered = true;
        session.lastCorrect = ok;
        session.revealed = true;
        if (typeof showToast === 'function') showToast(ok ? 'Exact active recall!' : 'Compare & grade honestly', ok ? '🎯' : '💡');
        renderRecallStep();
      };
      tSub.addEventListener('click', submitTyped);
      tInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitTyped(); } });
    }

    body.querySelectorAll('.vk-grade-btn').forEach(btn => {
      btn.addEventListener('click', () => gradeCurrentSessionCard(Number(btn.dataset.grade)));
    });

    const mnT = body.querySelector('#vkMnToggle');
    if (mnT) mnT.addEventListener('click', () => { session.mnemonicOpen = !session.mnemonicOpen; renderRecallStep(); });
    const mnS = body.querySelector('#vkMnSave');
    if (mnS) mnS.addEventListener('click', () => {
      const kw = body.querySelector('#vkMnKw').value;
      const lnk = body.querySelector('#vkMnLink').value;
      saveMnemonic(card.id, kw, lnk);
      session.mnemonicOpen = false;
      renderRecallStep();
    });
    const mnD = body.querySelector('#vkMnDel');
    if (mnD) mnD.addEventListener('click', () => {
      deleteMnemonic(card.id);
      session.mnemonicOpen = false;
      renderRecallStep();
    });
  }

  function gradeCurrentSessionCard(quality) {
    if (!session || session.idx >= session.queue.length) return;
    const item = session.queue[session.idx];
    const card = item.card;
    const ch = session.challenge || { stage: 1, mode: 'recognition' };
    const isStrong = quality >= 3;

    // 1. Update core SM-2 SRS store
    try {
      if (typeof rateSRS === 'function') {
        rateSRS(card.id, quality);
      } else {
        const srs = getSrsObj();
        const cur = getNowMin();
        const prev = srs[card.id] || [250, 0, 0, cur];
        let [ease, intD, reps] = prev;
        if (quality === 1) { reps = 0; intD = 0; ease = Math.max(130, ease - 20); }
        else if (quality === 2) { reps = 0; intD = 1; ease = Math.max(130, ease - 15); }
        else if (quality === 3) { reps += 1; intD = reps === 1 ? 1 : reps === 2 ? 3 : 7; }
        else { reps = Math.max(3, reps + 1); intD = 7; ease = Math.min(300, ease + 15); }
        srs[card.id] = [ease, intD, reps, cur + Math.max(10, intD * 1440)];
      }
    } catch {}

    // 2. Enforce Error-Log Gate (misses log for Day+1; passes clear due retests)
    try {
      if (!isStrong) {
        if (typeof logWordError === 'function') logWordError(card, ch.mode);
        else if (typeof recordErrorLogItem === 'function') recordErrorLogItem(card, ch.mode);
      } else if (item.source === 'error-gate') {
        if (typeof markErrorEntryPassed === 'function') markErrorEntryPassed(card.id, true);
        markErrorResolvedTombstone(card.id);
      }
    } catch {}

    // 3. Record drillStats & advance
    recordDrillOutcome(ch.stage, ch.mode, isStrong);
    session.doneCount += 1;
    if (isStrong) session.correctCount += 1;
    session.idx += 1;
    session.challenge = null;
    renderRecallStep();
  }

  // ---- Inline Workspace Enhancements (Main Flashcard View) ----
  function getActiveMainCard() {
    try {
      if (typeof getFilteredVocab === 'function' && typeof getCurrentStudySet === 'function') {
        const st = getStateObj();
        const filtered = getFilteredVocab();
        const { setItems } = getCurrentStudySet(filtered);
        if (setItems && setItems.length) {
          return setItems[Math.min(st.cardIndexInSet || 0, setItems.length - 1)] || null;
        }
      }
    } catch {}
    return null;
  }

  function applyListeningMaskToMainCard() {
    const wrap = document.getElementById('vocabCardWrap');
    if (!wrap) return;
    const prefs = loadRecallPrefs();
    const front = wrap.querySelector('.card-3d-front');
    if (!front) return;
    const center = front.querySelector('.text-center.my-6, .text-center.my-8');
    if (!center) return;
    if (prefs.listeningMode) center.classList.add('vk-listen-masked');
    else center.classList.remove('vk-listen-masked');
  }

  function enhanceWorkspaceUI() {
    injectStyles();
    const wrap = document.getElementById('vocabCardWrap');
    if (!wrap || !wrap.parentElement) return;
    const parent = wrap.parentElement;

    const deck = (typeof getActiveVocabDeck === 'function') ? (getActiveVocabDeck() || []) : [];
    const built = buildUnifiedDailyQueue(deck);
    const cov = getDeckExampleCoverage(deck);
    const prefs = loadRecallPrefs();
    const st = getStateObj();

    // 1. Unified Recall HUD Bar above flashcard
    let bar = parent.querySelector('#vkRecallHudBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'vkRecallHudBar';
      bar.className = 'vk-recall-bar';
      parent.insertBefore(bar, parent.firstChild);
    }

    const totalQueue = built.queue.length;
    const gateActive = built.dueErrorCount > 0;
    const btnCls = gateActive ? 'vk-pill-btn vk-pill-gate' : 'vk-pill-btn vk-pill-primary';
    const btnLabel = gateActive
      ? `🔒 Clear ${built.dueErrorCount} Error Retests`
      : `⚡ Daily Review (${totalQueue})`;

    const covColor = cov.pct >= 90 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400';
    const covNote = cov.pct < 90 ? ` · Cloze auto-filters` : '';

    bar.innerHTML = `
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="vkLaunchDailyBtn" class="${btnCls}">${btnLabel}</button>
        <button type="button" id="vkHudListenBtn" class="vk-pill-btn ${prefs.listeningMode ? 'vk-pill-primary' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'}">
          🎧 Listen-First: ${prefs.listeningMode ? 'ON' : 'OFF'}
        </button>
        <button type="button" id="vkHudExFilterBtn" title="Toggle between all cards and cards with example sentences" class="vk-pill-btn ${_examplesOnly ? 'vk-pill-primary' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'}">
          ${_examplesOnly ? `✓ Has Examples (${cov.withEx})` : `Examples: All (${cov.total})`}
        </button>
      </div>
      <div class="flex flex-wrap items-center gap-2.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
        <span>🎯 Checkpoint: ${25 - built.checkpointRemaining}/25</span>
        <span class="${covColor}">${esc(st.level || '')} Examples: ${cov.pct}%${covNote}</span>
      </div>
    `;
    bar.querySelector('#vkLaunchDailyBtn').addEventListener('click', openRecallStudio);
    bar.querySelector('#vkHudListenBtn').addEventListener('click', () => {
      updateRecallPrefs({ listeningMode: !loadRecallPrefs().listeningMode });
    });
    const exBtn = bar.querySelector('#vkHudExFilterBtn');
    if (exBtn) exBtn.addEventListener('click', () => setExamplesOnlyFilter(!_examplesOnly));
    installExampleFilterWrapper();
    hideEmptyExampleNodes();

    // 2. Inline Personal Mnemonic Strip below flashcard
    const card = getActiveMainCard();
    let strip = parent.querySelector('#vkMainMnemonicStrip');
    if (card) {
      if (!strip) {
        strip = document.createElement('div');
        strip.id = 'vkMainMnemonicStrip';
        strip.className = 'vk-mnemonic-strip';
        wrap.insertAdjacentElement('afterend', strip);
      }
      if (strip.dataset.cardId !== card.id || strip.dataset.editing !== '1') {
        const mn = loadMnemonics()[card.id];
        strip.dataset.cardId = card.id;
        strip.dataset.editing = '0';
        strip.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <div>
              <strong class="text-amber-700 dark:text-amber-300">🧠 Mnemonic:</strong>
              ${mn ? `<span class="font-bold ml-1">${esc(mn.keyword)}</span>${mn.link ? ` — <span class="opacity-85">${esc(mn.link)}</span>` : ''}` : '<span class="opacity-65 ml-1">Tap + Add (or press M) to link a sound-alike memory hook</span>'}
            </div>
            <button type="button" id="vkMainMnEditBtn" class="text-xs font-bold text-indigo-600 dark:text-amber-300 underline shrink-0">${mn ? 'Edit' : '+ Add'}</button>
          </div>
        `;
        strip.querySelector('#vkMainMnEditBtn').addEventListener('click', () => openMainMnemonicEditor(strip, card));
      }
    }

    applyListeningMaskToMainCard();
  }

  function openMainMnemonicEditor(strip, card) {
    const mn = loadMnemonics()[card.id];
    strip.dataset.editing = '1';
    strip.innerHTML = `
      <div class="space-y-2">
        <div class="flex items-center justify-between"><strong class="text-amber-700 dark:text-amber-300">🧠 Edit Personal Mnemonic</strong><button type="button" id="vkMainMnCancel" class="text-xs underline">Cancel</button></div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input id="vkMainMnKw" type="text" value="${esc(mn ? mn.keyword : '')}" placeholder="Keyword (sounds like...)" class="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs">
          <input id="vkMainMnLink" type="text" value="${esc(mn ? mn.link : '')}" placeholder="Memory image linking keyword to meaning..." class="px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs">
        </div>
        <div class="flex gap-2">
          <button type="button" id="vkMainMnSave" class="vk-pill-btn vk-pill-primary text-[11px] py-1 px-3">Save</button>
          ${mn ? `<button type="button" id="vkMainMnDel" class="vk-pill-btn text-[11px] py-1 px-3 text-rose-600">Delete</button>` : ''}
        </div>
      </div>
    `;
    strip.querySelector('#vkMainMnKw').focus();
    strip.querySelector('#vkMainMnCancel').addEventListener('click', () => { strip.dataset.editing = '0'; enhanceWorkspaceUI(); });
    strip.querySelector('#vkMainMnSave').addEventListener('click', () => {
      saveMnemonic(card.id, strip.querySelector('#vkMainMnKw').value, strip.querySelector('#vkMainMnLink').value);
      strip.dataset.editing = '0';
      enhanceWorkspaceUI();
    });
    const delBtn = strip.querySelector('#vkMainMnDel');
    if (delBtn) delBtn.addEventListener('click', () => {
      deleteMnemonic(card.id);
      strip.dataset.editing = '0';
      enhanceWorkspaceUI();
    });
  }

  // ---- Global Keyboard Shortcuts + Modal Escape Accessibility ----
  function closeTopOpenModal() {
    const recallM = document.getElementById('vkRecallModal');
    if (recallM && recallM.classList.contains('open')) { closeRecallStudio(); return true; }
    const closers = [
      ['dataModal', 'closeDataModal'],
      ['authModal', 'closeAuthModal'],
      ['privacyModal', 'closePrivacyModal'],
      ['errorLogModal', 'closeErrorLogModal'],
      ['onboardingModal', 'closeOnboardingModal'],
      ['masteryBadgeModal', 'closeMasteryBadgeModal'],
      ['deckMasteryModal', 'closeDeckMasteryModal']
    ];
    for (const [id, fnName] of closers) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        try { if (typeof window[fnName] === 'function') window[fnName](true); else el.classList.add('hidden'); } catch {}
        return true;
      }
    }
    return false;
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (closeTopOpenModal()) e.preventDefault();
      return;
    }
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;

    const modalOpen = Boolean(session && document.getElementById('vkRecallModal')?.classList.contains('open'));
    if (modalOpen) {
      const item = session.queue[session.idx];
      if (!item) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (!session.revealed) { session.revealed = true; renderRecallStep(); }
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        if (session.revealed) {
          gradeCurrentSessionCard(Number(e.key));
        } else {
          const btn = document.querySelector(`#vkOptGrid .vk-opt-btn[data-opt-idx="${Number(e.key) - 1}"]`);
          if (btn) btn.click();
        }
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault(); playAudio(item.card.word, false);
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault(); playAudio(item.card.word, true);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault(); session.mnemonicOpen = !session.mnemonicOpen; renderRecallStep();
      } else if (e.key.toLowerCase() === 'l') {
        e.preventDefault(); updateRecallPrefs({ listeningMode: !loadRecallPrefs().listeningMode }); renderRecallStep();
      }
      return;
    }

    // Main flashcard shortcuts
    if (e.shiftKey && e.key.toLowerCase() === 'd') {
      e.preventDefault(); openRecallStudio();
      return;
    }
    const mainCard = getActiveMainCard();
    if (!mainCard) return;
    if (e.key.toLowerCase() === 'r') { playAudio(mainCard.word, false); }
    else if (e.key.toLowerCase() === 's') { playAudio(mainCard.word, true); }
    else if (e.key.toLowerCase() === 'l') { updateRecallPrefs({ listeningMode: !loadRecallPrefs().listeningMode }); }
    else if (e.key.toLowerCase() === 'm') {
      const strip = document.getElementById('vkMainMnemonicStrip');
      if (strip) openMainMnemonicEditor(strip, mainCard);
    }
  });

  // ---- Boot & Observe ----
  let _enhanceTimer = null;
  function scheduleEnhance() {
    clearTimeout(_enhanceTimer);
    _enhanceTimer = setTimeout(enhanceWorkspaceUI, 60);
  }

  function boot() {
    injectStyles();
    installExampleFilterWrapper();
    scheduleEnhance();
    if (window.VakYatraUnified && typeof window.VakYatraUnified.registerCallback === 'function') {
      window.VakYatraUnified.registerCallback(scheduleEnhance);
    } else if (typeof MutationObserver !== 'undefined' && document.body) {
      const obs = new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.target && (m.target.id === 'vkRecallModal' || m.target.id === 'vkRecallHudBar' || m.target.id === 'vkMainMnemonicStrip')) continue;
          scheduleEnhance();
          break;
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (typeof window !== 'undefined') {
    window.VakYatraRecall = {
      KEYS,
      loadMnemonics, saveMnemonic, deleteMnemonic,
      loadRecallPrefs, updateRecallPrefs,
      loadDrillStats, recordDrillOutcome,
      loadTombstones, markErrorResolvedTombstone,
      getCardStage, buildClozeSentence, buildRecallChallenge,
      checkTypedRecall, buildUnifiedDailyQueue, getDeckExampleCoverage,
      openRecallStudio, closeRecallStudio,
      getExamplesOnlyFilter, setExamplesOnlyFilter, installExampleFilterWrapper
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
})();