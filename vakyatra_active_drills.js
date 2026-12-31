/* VakYatra Batch 1: Active Drills Suite (v25)
 * Ported from VerbaVia active-drills.js + conj-translator.js for all 9 Indian languages:
 *  1) Listening-First Dictation (audio -> native script or romanization + Levenshtein diff)
 *  2) 60s Gender / Noun-Class & POS Blitz (language-accurate categories + combo timer)
 *  3) Weak-Verb Sniper (tracks per-verb accuracy + English tense translation hints)
 */
(function () {
  'use strict';

  const STATS_KEY = 'vk_active_drills_v1';
  const VERB_STATS_KEY = 'vk_verb_sniper_v1';

  const GRAMMATICAL_GENDER_LANGS = {
    hi: ['Masculine', 'Feminine'],
    ur: ['Masculine', 'Feminine'],
    mr: ['Masculine', 'Feminine', 'Neuter'],
    sa: ['Masculine', 'Feminine', 'Neuter']
  };

  const FALLBACK_VERBS = {
    hi: [
      { inf: 'जाना', roman: 'jānā', meaning: 'to go', forms: [['मैं (I)', 'Present', 'जाता हूँ / जाती हूँ', 'jātā hū̃'], ['वह (He/She)', 'Past', 'गया / गई', 'gayā'], ['हम (We)', 'Future', 'जाएँगे', 'jāẽge']] },
      { inf: 'करना', roman: 'karnā', meaning: 'to do', forms: [['मैं (I)', 'Present', 'करता हूँ', 'kartā hū̃'], ['उसने (He/She)', 'Past', 'किया', 'kiyā'], ['तुम (You)', 'Future', 'करोगे', 'karoge']] },
      { inf: 'खाना', roman: 'khānā', meaning: 'to eat', forms: [['मैं (I)', 'Present', 'खाता हूँ', 'khātā hū̃'], ['हमने (We)', 'Past', 'खाया', 'khāyā'], ['वह (He)', 'Future', 'खाएगा', 'khāegā']] }
    ],
    ta: [
      { inf: 'போக', roman: 'pōka', meaning: 'to go', forms: [['நான் (I)', 'Present', 'போகிறேன்', 'pōkiṟēṉ'], ['அவன் (He)', 'Past', 'போனான்', 'pōṉāṉ'], ['நாம் (We)', 'Future', 'போவோம்', 'pōvōm']] },
      { inf: 'செய்ய', roman: 'ceyya', meaning: 'to do', forms: [['நான் (I)', 'Present', 'செய்கிறேன்', 'ceykiṟēṉ'], ['அவள் (She)', 'Past', 'செய்தாள்', 'ceytāḷ'], ['நீங்கள் (You)', 'Future', 'செய்வீர்கள்', 'ceyvīrkaḷ']] }
    ],
    te: [
      { inf: 'వెళ్ళడం', roman: 'veḷḷaḍam', meaning: 'to go', forms: [['నేను (I)', 'Present', 'వెళ్తున్నాను', 'veḷtunnānu'], ['అతను (He)', 'Past', 'వెళ్ళాడు', 'veḷḷāḍu'], ['మేము (We)', 'Future', 'వెళ్తాము', 'veḷtāmu']] },
      { inf: 'చేయడం', roman: 'cēyaḍam', meaning: 'to do', forms: [['నేను (I)', 'Present', 'చేస్తున్నాను', 'cēstunnānu'], ['ఆమె (She)', 'Past', 'చేసింది', 'cēsindi'], ['మీరు (You)', 'Future', 'చేస్తారు', 'cēstāru']] }
    ],
    kn: [
      { inf: 'ಹೋಗು', roman: 'hōgu', meaning: 'to go', forms: [['ನಾನು (I)', 'Present', 'ಹೋಗುತ್ತೇನೆ', 'hōguttēne'], ['ಅವನು (He)', 'Past', 'ಹೋದನು', 'hōdanu'], ['ನಾವು (We)', 'Future', 'ಹೋಗುತ್ತೇವೆ', 'hōguttēve']] }
    ],
    ml: [
      { inf: 'പോകുക', roman: 'pōkuka', meaning: 'to go', forms: [['ഞാൻ (I)', 'Present', 'പോകുന്നു', 'pōkunnu'], ['അവൻ (He)', 'Past', 'പോയി', 'pōyi'], ['നാം (We)', 'Future', 'പോകും', 'pōkum']] }
    ],
    sa: [
      { inf: 'गम् (गच्छति)', roman: 'gam', meaning: 'to go', forms: [['अहम् (I)', 'Present', 'गच्छामि', 'gacchāmi'], ['सः (He)', 'Past', 'अगच्छत्', 'agacchat'], ['वयम् (We)', 'Future', 'गमिष्यामः', 'gamiṣyāmaḥ']] },
      { inf: 'कृ (करोति)', roman: 'kṛ', meaning: 'to do', forms: [['अहम् (I)', 'Present', 'करोमि', 'karomi'], ['सः (He)', 'Past', 'अकरोत्', 'akarot'], ['ते (They)', 'Future', 'करिष्यन्ति', 'kariṣyanti']] }
    ],
    bn: [
      { inf: 'যাওয়া', roman: 'jāōẏā', meaning: 'to go', forms: [['আমি (I)', 'Present', 'যাই', 'jāi'], ['সে (He/She)', 'Past', 'গেল', 'gela'], ['আমরা (We)', 'Future', 'যাব', 'jāba']] }
    ],
    mr: [
      { inf: 'जाणे', roman: 'jāṇe', meaning: 'to go', forms: [['मी (I)', 'Present', 'जातो / जाते', 'jāto'], ['तो (He)', 'Past', 'गेला', 'gelā'], ['आम्ही (We)', 'Future', 'जाऊ', 'jāū']] }
    ],
    ur: [
      { inf: 'جانا', roman: 'jānā', meaning: 'to go', forms: [['میں (I)', 'Present', 'جاتا ہوں', 'jātā hū̃'], ['وہ (He)', 'Past', 'گیا', 'gayā'], ['ہم (We)', 'Future', 'جائیں گے', 'jāẽge']] }
    ]
  };

  let activeTab = 'dictation';
  let blitzTimer = null;
  let blitzState = null;
  let dictState = null;
  let sniperState = null;

  function esc(s) {
    return (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function stripDiacritics(s) {
    if (window.VakYatraRecall && typeof window.VakYatraRecall.stripDiacritics === 'function') {
      return window.VakYatraRecall.stripDiacritics(s);
    }
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function normText(s) {
    return stripDiacritics(String(s || '').toLowerCase())
      .replace(/[।.,!?;:'"()\-–—/]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function levenshtein(a, b) {
    if (window.VakYatraRecall && typeof window.VakYatraRecall.levenshtein === 'function') {
      return window.VakYatraRecall.levenshtein(a, b);
    }
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
    }
    return dp[m][n];
  }

  function loadStats() {
    const def = {
      dictation: { attempts: 0, correct: 0, streak: 0, bestStreak: 0 },
      blitz: { games: 0, bestScore: 0, totalCorrect: 0, totalAnswered: 0 },
      sniper: { attempts: 0, correct: 0, streak: 0, bestStreak: 0 }
    };
    try {
      const raw = localStorage.getItem(STATS_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        dictation: Object.assign({}, def.dictation, p.dictation || {}),
        blitz: Object.assign({}, def.blitz, p.blitz || {}),
        sniper: Object.assign({}, def.sniper, p.sniper || {})
      };
    } catch { return def; }
  }

  function saveStats(st) {
    try { localStorage.setItem(STATS_KEY, JSON.stringify(st)); } catch {}
    try { if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync(); } catch {}
  }

  function loadVerbStats() {
    try { return JSON.parse(localStorage.getItem(VERB_STATS_KEY) || '{}') || {}; } catch { return {}; }
  }

  function saveVerbStats(vs) {
    try { localStorage.setItem(VERB_STATS_KEY, JSON.stringify(vs)); } catch {}
  }

  function getLangId() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    return st.langId || 'hi';
  }

  function getDeck() {
    try {
      if (typeof window.getFilteredVocab === 'function') {
        const list = window.getFilteredVocab();
        if (Array.isArray(list) && list.length) return list;
      }
    } catch {}
    return [];
  }

  function speakCard(text, slow) {
    if (!text) return;
    try {
      if (slow && typeof window.vkSpeakSlow === 'function') { window.vkSpeakSlow(text); return; }
      if (window.VakYatraRecall && typeof window.VakYatraRecall.playAudio === 'function') { window.VakYatraRecall.playAudio(text, slow); return; }
      if (typeof window.speakText === 'function') { window.speakText(text); return; }
    } catch {}
  }

  function logMissToErrorGate(card) {
    if (!card || !card.id) return;
    try {
      const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
      st.retentionState = st.retentionState || { checkpoints: {}, errorLog: {} };
      st.retentionState.errorLog = st.retentionState.errorLog || {};
      const existing = st.retentionState.errorLog[card.id] || {};
      const tmr = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      st.retentionState.errorLog[card.id] = {
        lang: getLangId(),
        word: card.word || '',
        roman: card.roman || '',
        meaning: card.meaning || '',
        count: Number(existing.count || 0) + 1,
        stage: 1,
        resolved: false,
        nextDueDate: tmr,
        updatedAt: Date.now()
      };
      if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync();
    } catch {}
  }

  // ---- Pure Helpers (tested in VM) ----
  function gradeDictationAnswer(input, card) {
    const u = normText(input);
    if (!u || !card) return { pass: false, exact: false, distance: 99, target: card ? (card.word || '') : '' };
    const candidates = [card.word, card.roman]
      .filter(Boolean)
      .flatMap((s) => String(s).split(/[/,;]/))
      .map(normText)
      .filter(Boolean);
    let bestDist = 999;
    for (const c of candidates) {
      if (u === c) return { pass: true, exact: true, distance: 0, target: card.word || card.roman };
      const d = levenshtein(u, c);
      if (d < bestDist) bestDist = d;
    }
    const maxAllowed = u.length >= 6 ? 2 : (u.length >= 3 ? 1 : 0);
    return { pass: bestDist <= maxAllowed, exact: bestDist === 0, distance: bestDist, target: card.word || card.roman };
  }

  function classifyCardForBlitz(card, langId) {
    if (!card) return null;
    const gCats = GRAMMATICAL_GENDER_LANGS[langId];
    const gRaw = String(card.gender || card.g || '').toLowerCase();
    const posRaw = String(card.pos || card.partOfSpeech || '').toLowerCase();
    if (gCats) {
      if (/\b(masc|m\.?|masculine|पुल्लिंग|पुं|مذکر)\b/i.test(gRaw) || /\(m\)/i.test(posRaw)) return { mode: 'gender', categories: gCats, answer: 'Masculine' };
      if (/\b(fem|f\.?|feminine|स्त्रीलिंग|स्त्री|مؤنث)\b/i.test(gRaw) || /\(f\)/i.test(posRaw)) return { mode: 'gender', categories: gCats, answer: 'Feminine' };
      if (gCats.includes('Neuter') && (/\b(neut|n\.?|neuter|नपुंसक)\b/i.test(gRaw) || /\(n\)/i.test(posRaw))) return { mode: 'gender', categories: gCats, answer: 'Neuter' };
    }
    // Language-accurate POS / Class Blitz fallback
    const posCats = ['Noun', 'Verb', 'Modifier'];
    if (/noun|संज्ञा|नाम|اسم/.test(posRaw)) return { mode: 'pos', categories: posCats, answer: 'Noun' };
    if (/verb|क्रिया|धातु|فعل/.test(posRaw)) return { mode: 'pos', categories: posCats, answer: 'Verb' };
    if (/adj|adv|विशेषण|صفت|mod/.test(posRaw)) return { mode: 'pos', categories: posCats, answer: 'Modifier' };
    return null;
  }

  function translateConjugationHint(subject, tense, meaning) {
    const cleanVerb = String(meaning || 'act').replace(/^to\s+/i, '').split(/[,;/]/)[0].trim();
    const subjRaw = String(subject || '').toLowerCase();
    const is3rd = /\b(he|she|it|सः|वह|അവൻ|அவன்|அவள்|అతను|ఆమె|ಅವನು|সে|तो|وہ)\b/i.test(subjRaw);
    const t = String(tense || '').toLowerCase();
    if (/future|भविष्य|भविष्यत्/.test(t)) return `will ${cleanVerb}`;
    if (/past|भूत|लङ्/.test(t)) {
      const irr = { go: 'went', do: 'did', eat: 'ate', come: 'came', see: 'saw', speak: 'spoke', give: 'gave', take: 'took', write: 'wrote', drink: 'drank', be: 'was/were' };
      return irr[cleanVerb.toLowerCase()] || (cleanVerb.endsWith('e') ? cleanVerb + 'd' : cleanVerb + 'ed');
    }
    if (/imperative|आज्ञा/.test(t)) return `${cleanVerb}! (command)`;
    if (is3rd) {
      if (cleanVerb === 'be') return 'is';
      if (cleanVerb === 'have') return 'has';
      if (/(?:s|sh|ch|x|z|o)$/.test(cleanVerb)) return cleanVerb + 'es';
      return cleanVerb + 's';
    }
    return cleanVerb;
  }

  function collectVerbItems(langId) {
    const items = [];
    try {
      if (window.VakYatraVerbaVia && typeof window.VakYatraVerbaVia.getVerbs === 'function') {
        const raw = window.VakYatraVerbaVia.getVerbs(langId) || [];
        raw.forEach((v, vi) => {
          const inf = v.inf || v.verb || v.word || v.root || '';
          const meaning = v.meaning || v.en || v.gloss || '';
          if (Array.isArray(v.forms)) {
            v.forms.forEach((f, fi) => {
              const subj = f.subject || f.pronoun || f[0] || '';
              const tense = f.tense || f[1] || 'Present';
              const answer = f.form || f.text || f[2] || '';
              const roman = f.roman || f[3] || '';
              if (inf && answer) {
                items.push({ key: `${langId}:${inf}:${tense}:${subj}:${fi}`, inf, meaning, subj, tense, answer, roman });
              }
            });
          } else if (v.tenses && typeof v.tenses === 'object') {
            Object.entries(v.tenses).forEach(([tense, rows]) => {
              if (Array.isArray(rows)) {
                rows.forEach((r, ri) => {
                  const subj = Array.isArray(r) ? r[0] : (r.pronoun || r.subject || '');
                  const answer = Array.isArray(r) ? r[1] : (r.form || r.word || '');
                  const roman = Array.isArray(r) ? (r[2] || '') : (r.roman || '');
                  if (inf && answer) {
                    items.push({ key: `${langId}:${inf}:${tense}:${subj}:${ri}`, inf, meaning, subj, tense, answer, roman });
                  }
                });
              }
            });
          }
        });
      }
    } catch {}

    if (items.length === 0) {
      const fb = FALLBACK_VERBS[langId] || FALLBACK_VERBS.hi;
      fb.forEach((v) => {
        v.forms.forEach(([subj, tense, answer, roman], fi) => {
          items.push({ key: `${langId}:${v.inf}:${tense}:${subj}:${fi}`, inf: v.inf, meaning: v.meaning, subj, tense, answer, roman });
        });
      });
    }
    return items;
  }

  function pickWeakestVerbQueue(langId, verbStats) {
    const all = collectVerbItems(langId);
    const vs = verbStats || loadVerbStats();
    return all.slice().sort((a, b) => {
      const sa = vs[a.key] || { seen: 0, correct: 0 };
      const sb = vs[b.key] || { seen: 0, correct: 0 };
      const accA = sa.seen ? sa.correct / sa.seen : 0.45;
      const accB = sb.seen ? sb.correct / sb.seen : 0.45;
      return accA - accB;
    });
  }

  // ---- Modal & UI Rendering ----
  function stopBlitzTimer() {
    if (blitzTimer) { clearInterval(blitzTimer); blitzTimer = null; }
  }

  function ensureModal() {
    let bd = document.getElementById('vkActiveDrillsModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkActiveDrillsModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'VakYatra Active Drills');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkActiveDrillsBody"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeDrillsModal(); });
    document.body.appendChild(bd);
    return bd;
  }

  function closeDrillsModal() {
    stopBlitzTimer();
    const bd = document.getElementById('vkActiveDrillsModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkActiveDrillsModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function openDrillsModal(tab) {
    if (typeof document === 'undefined') return;
    activeTab = ['dictation', 'blitz', 'sniper'].includes(tab) ? tab : 'dictation';
    stopBlitzTimer();
    dictState = null;
    blitzState = null;
    sniperState = null;
    const bd = ensureModal();
    renderModal();
    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkActiveDrillsModal', bd, { lockScroll: true, onEscape: closeDrillsModal });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function renderModal() {
    const root = document.getElementById('vkActiveDrillsBody');
    if (!root) return;
    const stats = loadStats();
    const tabBtn = (id, label) => {
      const on = activeTab === id;
      return `<button type="button" data-drill-tab="${id}" style="padding:7px 13px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${on ? '#4f46e5' : '#cbd5e1'};background:${on ? '#4f46e5' : 'transparent'};color:${on ? '#fff' : 'inherit'};">${label}</button>`;
    };

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,.28);padding-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;font-weight:800;">⚡ Active Drills Studio</h2>
          <div style="font-size:11px;opacity:.72;margin-top:2px;">Lang: <b>${esc(getLangId().toUpperCase())}</b> · Dictation best: ${stats.dictation.bestStreak} · Blitz high: ${stats.blitz.bestScore} · Sniper: ${stats.sniper.correct}/${stats.sniper.attempts}</div>
        </div>
        <button type="button" id="vkDrillsClose" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 14px;">
        ${tabBtn('dictation', '🎧 Listening Dictation')}
        ${tabBtn('blitz', '⚡ 60s Gender / Class Blitz')}
        ${tabBtn('sniper', '🎯 Weak-Verb Sniper')}
      </div>
      <div id="vkDrillsStage"></div>
    `;

    root.querySelector('#vkDrillsClose').addEventListener('click', closeDrillsModal);
    root.querySelectorAll('[data-drill-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        stopBlitzTimer();
        activeTab = b.getAttribute('data-drill-tab');
        renderModal();
      });
    });

    const stage = root.querySelector('#vkDrillsStage');
    if (activeTab === 'dictation') renderDictation(stage);
    else if (activeTab === 'blitz') renderBlitz(stage);
    else renderSniper(stage);
  }

  // ---- Tab 1: Listening-First Dictation ----
  function renderDictation(stage) {
    const deck = getDeck();
    if (!deck.length) {
      stage.innerHTML = `<p style="font-size:13px;opacity:.8;">Open a vocabulary deck first to practice Listening-First Dictation.</p>`;
      return;
    }
    if (!dictState) {
      dictState = { queue: shuffle(deck).slice(0, 15), idx: 0, feedback: null, showHint: false };
    }
    const card = dictState.queue[dictState.idx % dictState.queue.length];
    const fb = dictState.feedback;
    stage.innerHTML = `
      <div style="padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,.3);background:rgba(99,102,241,.05);">
        <div style="display:flex;justify-content:space-between;font-size:12px;opacity:.75;margin-bottom:10px;">
          <span>Card ${dictState.idx + 1} / ${dictState.queue.length}</span>
          <span>Accepts native script or romanization</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px;">
          <button type="button" id="vkDictPlay" style="padding:10px 16px;border-radius:11px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">🔊 Play Audio</button>
          <button type="button" id="vkDictSlow" style="padding:10px 14px;border-radius:11px;border:1px solid #cbd5e1;background:transparent;font-weight:700;cursor:pointer;">🐢 0.7x Slow</button>
          <button type="button" id="vkDictHint" style="padding:10px 14px;border-radius:11px;border:1px solid #cbd5e1;background:transparent;font-weight:700;cursor:pointer;">💡 Meaning Hint</button>
        </div>
        ${dictState.showHint ? `<div style="font-size:13px;margin-bottom:10px;padding:8px 10px;border-radius:8px;background:rgba(245,158,11,.12);"><b>Meaning:</b> ${esc(card.meaning)}</div>` : ''}
        <form id="vkDictForm" style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="vkDictInput" type="text" autocomplete="off" placeholder="Type what you hear (script or romanization)..." style="flex:1;min-width:200px;padding:10px 12px;border-radius:10px;border:1px solid #94a3b8;background:transparent;font-size:15px;" />
          <button type="submit" style="padding:10px 18px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">Check</button>
        </form>
        ${fb ? `
          <div style="margin-top:12px;padding:12px;border-radius:11px;border:1px solid ${fb.pass ? '#10b981' : '#ef4444'};background:${fb.pass ? 'rgba(16,185,129,.12)' : 'rgba(239,68,68,.12)'};">
            <div style="font-weight:800;font-size:14px;">${fb.pass ? (fb.exact ? '✅ Exact Match!' : '✅ Accepted (Minor typo)') : '❌ Missed — Added to Error Log Gate'}</div>
            <div style="margin-top:6px;font-size:14px;"><b>${esc(card.word)}</b> ${card.roman ? `(${esc(card.roman)})` : ''} — ${esc(card.meaning)}</div>
            <button type="button" id="vkDictNext" style="margin-top:10px;padding:8px 16px;border-radius:9px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">Next Word →</button>
          </div>
        ` : ''}
      </div>
    `;

    stage.querySelector('#vkDictPlay').addEventListener('click', () => speakCard(card.word, false));
    stage.querySelector('#vkDictSlow').addEventListener('click', () => speakCard(card.word, true));
    stage.querySelector('#vkDictHint').addEventListener('click', () => { dictState.showHint = true; renderDictation(stage); });
    const inp = stage.querySelector('#vkDictInput');
    if (inp && !fb) { setTimeout(() => { try { inp.focus(); } catch {} }, 30); }
    if (!fb) speakCard(card.word, false);

    stage.querySelector('#vkDictForm').addEventListener('submit', (e) => {
      e.preventDefault();
      if (dictState.feedback) return;
      const res = gradeDictationAnswer(inp.value, card);
      dictState.feedback = res;
      const st = loadStats();
      st.dictation.attempts++;
      if (res.pass) {
        st.dictation.correct++;
        st.dictation.streak++;
        if (st.dictation.streak > st.dictation.bestStreak) st.dictation.bestStreak = st.dictation.streak;
      } else {
        st.dictation.streak = 0;
        logMissToErrorGate(card);
      }
      saveStats(st);
      renderDictation(stage);
    });

    const nextBtn = stage.querySelector('#vkDictNext');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        dictState.idx = (dictState.idx + 1) % dictState.queue.length;
        dictState.feedback = null;
        dictState.showHint = false;
        renderDictation(stage);
      });
    }
  }

  // ---- Tab 2: 60s Gender / Class Blitz ----
  function renderBlitz(stage) {
    const langId = getLangId();
    const deck = getDeck();
    const tagged = deck.map((c) => ({ card: c, meta: classifyCardForBlitz(c, langId) })).filter((x) => x.meta);
    const hasGender = tagged.filter((x) => x.meta.mode === 'gender').length >= 6;
    const pool = hasGender ? tagged.filter((x) => x.meta.mode === 'gender') : tagged;
    const modeLabel = hasGender ? 'Grammatical Gender Blitz' : 'Part-of-Speech / Class Blitz';

    if (!pool.length) {
      stage.innerHTML = `<p style="font-size:13px;opacity:.8;">Open a vocabulary deck with POS or gender labels to run the 60s Blitz.</p>`;
      return;
    }

    if (!blitzState) {
      const stats = loadStats();
      stage.innerHTML = `
        <div style="text-align:center;padding:22px 14px;border-radius:14px;border:1px solid rgba(148,163,184,.3);">
          <div style="font-size:28px;margin-bottom:6px;">⚡</div>
          <h3 style="margin:0;font-size:17px;font-weight:800;">60-Second ${esc(modeLabel)}</h3>
          <p style="font-size:13px;opacity:.8;margin:6px 0 14px;">Classify as many words as possible in 60 seconds. Combos boost your score!</p>
          <div style="font-size:12px;opacity:.75;margin-bottom:14px;">Pool ready: <b>${pool.length}</b> cards · Personal Best: <b>${stats.blitz.bestScore}</b></div>
          <button type="button" id="vkBlitzStart" style="padding:11px 24px;border-radius:12px;border:none;background:#f59e0b;color:#111827;font-weight:900;cursor:pointer;font-size:14px;">▶ Start 60s Blitz</button>
        </div>
      `;
      stage.querySelector('#vkBlitzStart').addEventListener('click', () => {
        blitzState = { queue: shuffle(pool), idx: 0, timeLeft: 60, score: 0, combo: 0, correct: 0, answered: 0, done: false, lastMsg: '' };
        stopBlitzTimer();
        blitzTimer = setInterval(() => {
          if (!blitzState || blitzState.done) { stopBlitzTimer(); return; }
          blitzState.timeLeft--;
          if (blitzState.timeLeft <= 0) {
            blitzState.timeLeft = 0;
            blitzState.done = true;
            stopBlitzTimer();
            const st = loadStats();
            st.blitz.games++;
            st.blitz.totalCorrect += blitzState.correct;
            st.blitz.totalAnswered += blitzState.answered;
            if (blitzState.score > st.blitz.bestScore) st.blitz.bestScore = blitzState.score;
            saveStats(st);
          }
          const stEl = document.getElementById('vkDrillsStage');
          if (stEl && activeTab === 'blitz') renderBlitz(stEl);
        }, 1000);
        renderBlitz(stage);
      });
      return;
    }

    if (blitzState.done) {
      const acc = blitzState.answered ? Math.round((blitzState.correct / blitzState.answered) * 100) : 0;
      stage.innerHTML = `
        <div style="text-align:center;padding:22px 14px;border-radius:14px;border:1px solid #10b981;background:rgba(16,185,129,.08);">
          <h3 style="margin:0;font-size:20px;font-weight:900;">🏁 Time's Up! Score: ${blitzState.score}</h3>
          <p style="font-size:13px;margin:8px 0 14px;">Correct: <b>${blitzState.correct}/${blitzState.answered}</b> (${acc}%)</p>
          <button type="button" id="vkBlitzAgain" style="padding:10px 20px;border-radius:11px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">↻ Play Again</button>
        </div>
      `;
      stage.querySelector('#vkBlitzAgain').addEventListener('click', () => { blitzState = null; renderBlitz(stage); });
      return;
    }

    const item = blitzState.queue[blitzState.idx % blitzState.queue.length];
    const cats = item.meta.categories;
    stage.innerHTML = `
      <div style="padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,.3);">
        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:13px;margin-bottom:10px;">
          <span>⏱ ${blitzState.timeLeft}s</span>
          <span>Score: ${blitzState.score} (Combo x${Math.min(3, 1 + Math.floor(blitzState.combo / 4))})</span>
        </div>
        <div style="height:6px;border-radius:99px;background:rgba(148,163,184,.25);overflow:hidden;margin-bottom:16px;">
          <div style="height:100%;width:${Math.round((blitzState.timeLeft / 60) * 100)}%;background:#f59e0b;transition:width .25s;"></div>
        </div>
        <div style="text-align:center;margin:14px 0;">
          <div style="font-size:28px;font-weight:900;">${esc(item.card.word)}</div>
          <div style="font-size:13px;opacity:.76;margin-top:4px;">${esc(item.card.roman || '')} · ${esc(item.card.meaning)}</div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(${cats.length},1fr);gap:10px;margin-top:16px;">
          ${cats.map((c, ci) => `<button type="button" data-blitz-cat="${esc(c)}" style="padding:13px 10px;border-radius:12px;border:1px solid #6366f1;background:rgba(99,102,241,.08);font-weight:800;cursor:pointer;font-size:14px;">${ci + 1}. ${esc(c)}</button>`).join('')}
        </div>
        ${blitzState.lastMsg ? `<div style="text-align:center;margin-top:10px;font-size:12px;font-weight:700;">${esc(blitzState.lastMsg)}</div>` : ''}
      </div>
    `;

    stage.querySelectorAll('[data-blitz-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pick = btn.getAttribute('data-blitz-cat');
        blitzState.answered++;
        if (pick === item.meta.answer) {
          blitzState.correct++;
          blitzState.combo++;
          const mult = Math.min(3, 1 + Math.floor(blitzState.combo / 4));
          blitzState.score += 10 * mult;
          blitzState.lastMsg = `✅ Correct! +${10 * mult}`;
        } else {
          blitzState.combo = 0;
          blitzState.lastMsg = `❌ ${item.card.word} → ${item.meta.answer}`;
        }
        blitzState.idx++;
        if (blitzState.idx >= blitzState.queue.length) {
          blitzState.queue = shuffle(pool);
          blitzState.idx = 0;
        }
        renderBlitz(stage);
      });
    });
  }

  // ---- Tab 3: Weak-Verb Sniper ----
  function renderSniper(stage) {
    const langId = getLangId();
    const queue = pickWeakestVerbQueue(langId);
    if (!sniperState || sniperState.langId !== langId) {
      sniperState = { langId, queue, idx: 0, feedback: null };
    }
    const item = sniperState.queue[sniperState.idx % sniperState.queue.length];
    const allAnswers = Array.from(new Set(sniperState.queue.map((x) => x.answer).filter(Boolean)));
    const distractors = shuffle(allAnswers.filter((a) => a !== item.answer)).slice(0, 3);
    const options = sniperState.options || shuffle([item.answer, ...distractors]);
    sniperState.options = options;

    const hintEn = translateConjugationHint(item.subj, item.tense, item.meaning);
    const vs = loadVerbStats()[item.key] || { seen: 0, correct: 0 };
    const accPct = vs.seen ? Math.round((vs.correct / vs.seen) * 100) : null;

    stage.innerHTML = `
      <div style="padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,.3);">
        <div style="display:flex;justify-content:space-between;font-size:12px;opacity:.75;margin-bottom:8px;">
          <span>Weak-Verb Priority #${(sniperState.idx % sniperState.queue.length) + 1}</span>
          <span>${accPct === null ? 'Unseen form' : `Past accuracy: ${accPct}% (${vs.correct}/${vs.seen})`}</span>
        </div>
        <div style="padding:14px;border-radius:12px;background:rgba(15,118,110,.08);margin-bottom:14px;">
          <div style="font-size:12px;font-weight:800;text-transform:uppercase;opacity:.75;">${esc(item.tense)} · ${esc(item.subj)}</div>
          <div style="font-size:22px;font-weight:900;margin-top:4px;">${esc(item.inf)} <span style="font-size:14px;font-weight:600;opacity:.8;">(${esc(item.meaning)})</span></div>
          <div style="font-size:13px;margin-top:6px;">English target: <b>"${esc(hintEn)}"</b></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;">
          ${options.map((opt) => {
            let style = 'border:1px solid #94a3b8;background:transparent;';
            if (sniperState.feedback) {
              if (opt === item.answer) style = 'border:2px solid #10b981;background:rgba(16,185,129,.16);';
              else if (opt === sniperState.feedback.picked) style = 'border:2px solid #ef4444;background:rgba(239,68,68,.16);';
            }
            return `<button type="button" data-snipe-opt="${esc(opt)}" ${sniperState.feedback ? 'disabled' : ''} style="padding:12px;border-radius:11px;font-size:15px;font-weight:800;cursor:pointer;${style}">${esc(opt)}</button>`;
          }).join('')}
        </div>
        ${sniperState.feedback ? `
          <div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div style="font-size:13px;font-weight:700;">${sniperState.feedback.ok ? '🎯 Direct Hit!' : `❌ Correct: ${esc(item.answer)} ${item.roman ? `(${esc(item.roman)})` : ''}`}</div>
            <div style="display:flex;gap:8px;">
              <button type="button" id="vkSnipeSpeak" style="padding:8px 12px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">🔊 Hear</button>
              <button type="button" id="vkSnipeNext" style="padding:8px 16px;border-radius:9px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">Next Target →</button>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    stage.querySelectorAll('[data-snipe-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.getAttribute('data-snipe-opt');
        const ok = picked === item.answer;
        sniperState.feedback = { ok, picked };
        const vStats = loadVerbStats();
        const cur = vStats[item.key] || { seen: 0, correct: 0 };
        cur.seen++;
        if (ok) cur.correct++;
        vStats[item.key] = cur;
        saveVerbStats(vStats);

        const st = loadStats();
        st.sniper.attempts++;
        if (ok) {
          st.sniper.correct++;
          st.sniper.streak++;
          if (st.sniper.streak > st.sniper.bestStreak) st.sniper.bestStreak = st.sniper.streak;
        } else {
          st.sniper.streak = 0;
        }
        saveStats(st);
        renderSniper(stage);
      });
    });

    const spk = stage.querySelector('#vkSnipeSpeak');
    if (spk) spk.addEventListener('click', () => speakCard(item.answer, false));
    const nxt = stage.querySelector('#vkSnipeNext');
    if (nxt) {
      nxt.addEventListener('click', () => {
        sniperState.idx++;
        sniperState.feedback = null;
        sniperState.options = null;
        renderSniper(stage);
      });
    }
  }

  const api = {
    openDrillsModal,
    closeDrillsModal,
    gradeDictationAnswer,
    classifyCardForBlitz,
    translateConjugationHint,
    pickWeakestVerbQueue,
    loadStats
  };

  window.VakYatraActiveDrills = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('activeDrills', api);
  }
})();
