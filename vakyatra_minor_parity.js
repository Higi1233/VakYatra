/* VakYatra Batch 5: Minor Feature Parity Sweep & V4 Parity Cloud Sync (v29)
 * Closes every remaining VerbaVia minor feature cleanly inside VakYatraUnified (ZERO extra MutationObservers):
 *  1) highlightWordInExample — highlights target word / Indic stem inside flashcard examples
 *  2) 9-Language Grammar Rule Ticker — compact, dismissible, language-locked rule strip
 *  3) Conjugation English Translator — appends natural English tense hints in Conjugation Studio
 *  4) Card Quick-Jump (Shift+J) + Two-Tier Home Skill Hub launcher card
 *  5) VakYatraParitySync — lossless cross-device export/merge/fingerprint for all Batch 1–4 Skill Lab stats
 */
(function () {
  'use strict';

  const PARITY_KEYS = {
    activeDrills: 'vk_active_drills_v1',
    verbStats: 'vk_verb_sniper_v1',
    leechStats: 'vk_leech_clinic_v1',
    confusables: 'vk_confusables_v1',
    readers: 'vk_graded_readers_v1',
    shadowing: 'vk_shadowing_v1',
    examCoach: 'vk_exam_coach_v1'
  };

  const RULE_TICKER = {
    hi: [
      'Hindi Ergative ने (ne): In perfective transitive past tense, the verb agrees with the OBJECT, not the subject (मैंने किताब पढ़ी).',
      'Oblique Case Rule: Any noun before a postposition (में, पर, को, से) shifts to oblique form (लड़का → लड़के को, लड़के → लड़कों को).',
      'Gender Cue: Most nouns ending in -आ are masculine (कमरा) and -ई are feminine (कुर्सी), with key exceptions like पानी (m) and दही (m).'
    ],
    ta: [
      'Tamil Clusivity: நாம் (nām) includes the listener ("we all"), while நாங்கள் (nāṅkaḷ) excludes the listener.',
      'Vallinam Doubling (வலிமிகல்): Hard stops (க, ச, த, ப) double after specific case markers like ஐ (ai) and கு (ku) (பழத்தைக் கொடு).',
      'Retroflex Contrast: Keep alveolar ல (l), retroflex ள (ḷ), and Tamil approximant ழ (ḻ) distinct — அலை (wave) vs அழை (call).'
    ],
    te: [
      'Telugu Vowel Harmony: Plural -లు (-lu) and case suffixes harmonize smoothly with stem vowels (పుస్తకం → పుస్తకాలు).',
      'Zero Copula in Present: Equational sentences omit "is" in standard Telugu (అది మంచి పుస్తకం = That [is] a good book).',
      'Polite Imperative: Append -అండి (-aṇḍi) to any verb stem for respectful requests (రండి = please come, కూర్చోండి = please sit).'
    ],
    kn: [
      'Kannada Case Suffixes: Attach directly to stems — -ಅಲ್ಲಿ (in), -ಗೆ/-ಕ್ಕೆ (to), -ಇಂದ (from/by), -ಅನ್ನು (object).',
      'Negative Habitual: Use -ಉವುದಿಲ್ಲ (-uvudilla) for general negation (ನಾನು ಹೋಗುವುದಿಲ್ಲ = I do not go).',
      'Polite Plurality: ನೀವು (nīvu) and verb suffix -ಈರಿ (-īri) express respect to elders and strangers.'
    ],
    ml: [
      'Malayalam Verbs Do Not Inflect for Person/Gender: പോകുന്നു (pōkunnu) works for I, you, he, she, and they alike.',
      'Chillu Consonants (ൽ, ൾ, ൻ, ൺ, ർ): Pure word-final consonants without any inherent vowel (കാൽ = leg, അവൻ = he).',
      'Cleft Emphasis: Add -ആണ് (-āṇŭ) to highlight the focused phrase in a sentence.'
    ],
    sa: [
      'Pāṇinian Vibhakti Order: Prathamā (subject), Dvitīyā (object), Tṛtīyā (instrument), Caturthī (recipient), Pañcamī (source), Ṣaṣṭhī (genitive), Saptamī (locative).',
      'Guṇa Sandhi (आद्गुणः 6.1.87): अ/आ + इ/ई → ए (महा + इन्द्रः = महेन्द्रः); अ/आ + उ/ऊ → ओ (सूर्य + उदयः = सूर्योदयः).',
      'Free Word Order: Case endings carry grammatical roles, letting poets place focus words freely while keeping agreement intact.'
    ],
    bn: [
      'Bengali Classifier -টা / -টি (-ṭā / -ṭi): Attach to nouns for definiteness ("the") — বইটা (the book), মানুষটি (the person).',
      'Three Honorific Tiers: তুই (intimate), তুমি (familiar), and আপনি (formal) each take distinct verb endings.',
      'No Grammatical Gender: Adjectives and verbs stay identical for masculine and feminine subjects.'
    ],
    mr: [
      'Marathi Three Genders: Masculine (-आ), Feminine (-ई), and Neuter (-ए) — adjectives agree across all three (चांगला / चांगली / चांगले).',
      'Inclusive vs Exclusive We: आपण (āpaṇ) includes the listener; आम्ही (āmhī) excludes the listener.',
      'Retroflex ळ (ḷ): Distinct from ल (l) — काल (yesterday) vs काळ (time/era).'
    ],
    ur: [
      'Urdu Izāfat (-e-): Connects a noun to its modifier/possessor in Persianate compounds (شہرِ لاہور = city of Lahore, دلِ ناداں).',
      'Connector vs Non-Connector Letters: Nine letters (ا د ڈ ذ ر ڑ ز ژ و) never join to the following letter on their left.',
      'Ergative نے (ne) Agreement: In past transitive clauses, the verb agrees in gender and number with the object (اس نے کتاب پڑھی).'
    ]
  };

  let tickerIdx = 0;
  let tickerDismissed = false;

  function esc(s) {
    return (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function safeReadJSON(key, fb) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fb; } catch { return fb; }
  }

  function safeWriteJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function getLangId() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    return RULE_TICKER[st.langId] ? st.langId : 'hi';
  }

  // ---- 1. Pure highlightWordInExample (XSS-safe + Indic stem-aware) ----
  function escapeRegex(s) {
    return String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightWordInExample(example, targetWord) {
    const ex = String(example || '');
    const word = String(targetWord || '').trim();
    if (!ex || !word) return esc(ex);

    // Exact match first
    if (ex.includes(word)) {
      const parts = ex.split(word);
      return parts.map(esc).join(`<mark class="vk-ex-hl" style="background:rgba(245,158,11,.28);color:inherit;padding:0 3px;border-radius:4px;font-weight:800;">${esc(word)}</mark>`);
    }

    // Indic inflected stem match (first 65% of characters, min 2)
    const stemLen = Math.max(2, Math.floor(word.length * 0.65));
    const stem = word.slice(0, stemLen);
    if (stem.length >= 2 && ex.includes(stem)) {
      const tokens = ex.split(/(\s+)/);
      return tokens.map((tok) => {
        if (!tok || /^\s+$/.test(tok)) return esc(tok);
        const clean = tok.replace(/[।॥.,!?;:"'()\[\]—–\-؟،]+$/g, '');
        if (clean.startsWith(stem) && clean.length >= stemLen) {
          const trail = tok.slice(clean.length);
          return `<mark class="vk-ex-hl" style="background:rgba(245,158,11,.28);color:inherit;padding:0 3px;border-radius:4px;font-weight:800;">${esc(clean)}</mark>${esc(trail)}`;
        }
        return esc(tok);
      }).join('');
    }
    return esc(ex);
  }

  // ---- 2. Pure Conjugation English Translator (conj-translator.js parity) ----
  const IRR_PAST = {
    be: 'was/were', go: 'went', do: 'did', eat: 'ate', drink: 'drank', come: 'came',
    see: 'saw', speak: 'spoke', say: 'said', give: 'gave', take: 'took', write: 'wrote',
    read: 'read', make: 'made', know: 'knew', think: 'thought', sit: 'sat', stand: 'stood',
    run: 'ran', sleep: 'slept', buy: 'bought', bring: 'brought', hear: 'heard', tell: 'told'
  };

  function translateConjugation(subject, tense, meaning) {
    const clean = String(meaning || 'act').replace(/^to\s+/i, '').split(/[,;/]/)[0].trim().toLowerCase() || 'act';
    const subj = String(subject || '');
    const t = String(tense || '').toLowerCase();
    const subjMap = [
      [/\b(i|मैं|நான்|నేను|ನಾನು|ഞാൻ|अहम्|আমি|मी|میں)\b/i, 'I', false],
      [/\b(we|हम|நாம்|நாங்கள்|మేము|ನಾವು|നാം|वयम्|আমরা|आम्ही|ہم)\b/i, 'We', false],
      [/\b(you|तुम|आप|நீ|நீங்கள்|మీరు|ನೀವು|നിങ്ങൾ|त्वम्|তুমি|आपण|तुम्ही|تم|آپ)\b/i, 'You', false],
      [/\b(she|अवள்|ఆమె|ಅವಳು|അവൾ|सा)\b/i, 'She', true],
      [/\b(he|वह|அவன்|అతను|ಅವನು|അവൻ|सः|সে|तो|وہ)\b/i, 'He/She', true],
      [/\b(they|वे|அவர்கள்|వారు|ಅವರು|അവർ|ते|তারা|ते|وہ سب)\b/i, 'They', false]
    ];
    let enSubj = '';
    let is3rd = false;
    for (const [re, label, third] of subjMap) {
      if (re.test(subj)) { enSubj = label; is3rd = third; break; }
    }

    let verbForm = clean;
    if (/future|भविष्य/.test(t)) {
      verbForm = `will ${clean}`;
    } else if (/past|भूत|लङ्|perf/.test(t)) {
      verbForm = IRR_PAST[clean] || (clean.endsWith('e') ? `${clean}d` : `${clean}ed`);
    } else if (/imperative|आज्ञा|command/.test(t)) {
      return `${clean.charAt(0).toUpperCase() + clean.slice(1)}!`;
    } else if (/continuous|prog/.test(t)) {
      const ing = clean.endsWith('e') && !clean.endsWith('ee') ? `${clean.slice(0, -1)}ing` : `${clean}ing`;
      const aux = enSubj === 'I' ? 'am' : (is3rd ? 'is' : 'are');
      verbForm = `${aux} ${ing}`;
    } else if (is3rd) {
      if (clean === 'be') verbForm = 'is';
      else if (clean === 'have') verbForm = 'has';
      else if (/(?:s|sh|ch|x|z|o)$/.test(clean)) verbForm = `${clean}es`;
      else if (/[^aeiou]y$/.test(clean)) verbForm = `${clean.slice(0, -1)}ies`;
      else verbForm = `${clean}s`;
    }
    return enSubj ? `${enSubj} ${verbForm}` : verbForm;
  }

  // ---- 3. Pure Card Quick-Jump Search ----
  function findCardIndexByQuery(deck, query) {
    const list = Array.isArray(deck) ? deck : [];
    const q = String(query || '').trim();
    if (!q || !list.length) return -1;
    if (/^\d+$/.test(q)) {
      const idx = Number(q) - 1;
      return idx >= 0 && idx < list.length ? idx : -1;
    }
    const low = q.toLowerCase();
    return list.findIndex((c) => c && (
      String(c.word || '').toLowerCase().includes(low) ||
      String(c.roman || '').toLowerCase().includes(low) ||
      String(c.meaning || '').toLowerCase().includes(low)
    ));
  }

  // ---- 4. V4 Cross-Device Parity Cloud Sync (Lossless Merge + Fingerprint) ----
  function exportParityPayload() {
    const out = {};
    Object.entries(PARITY_KEYS).forEach(([field, storageKey]) => {
      const val = safeReadJSON(storageKey, null);
      if (val && typeof val === 'object') out[field] = val;
    });
    return out;
  }

  function computeParityFingerprint(payloadOpt) {
    const p = payloadOpt || exportParityPayload();
    const d = (p.activeDrills || {});
    const dict = d.dictation || {};
    const bl = d.blitz || {};
    const sn = d.sniper || {};
    const lc = p.leechStats || {};
    const rd = p.readers || {};
    const sh = p.shadowing || {};
    const ec = p.examCoach || {};
    return [
      `dict:${dict.attempts || 0}/${dict.correct || 0}/${dict.bestStreak || 0}`,
      `blitz:${bl.games || 0}/${bl.bestScore || 0}`,
      `snipe:${sn.attempts || 0}/${sn.correct || 0}`,
      `leech:${lc.repaired || 0}`,
      `conf:${Object.keys(p.confusables || {}).length}`,
      `read:${Object.keys(rd.completed || {}).length}/${rd.wordsGlossed || 0}`,
      `shad:${sh.attempts || 0}/${sh.bestScore || 0}`,
      `coach:${(ec.essays || []).length}/${(ec.speaking || []).length}/${(ec.diplomas || []).length}`
    ].join('|');
  }

  function mergeParityPayload(remoteParity) {
    if (!remoteParity || typeof remoteParity !== 'object') return exportParityPayload();
    const local = exportParityPayload();

    // 4A. Active Drills (take monotonic max per counter)
    if (remoteParity.activeDrills) {
      const la = local.activeDrills || {};
      const ra = remoteParity.activeDrills || {};
      const mergeObjMax = (a, b, keys) => {
        const res = Object.assign({}, a || {});
        keys.forEach((k) => { res[k] = Math.max(Number((a && a[k]) || 0), Number((b && b[k]) || 0)); });
        return res;
      };
      const mergedDrills = {
        dictation: mergeObjMax(la.dictation, ra.dictation, ['attempts', 'correct', 'streak', 'bestStreak']),
        blitz: mergeObjMax(la.blitz, ra.blitz, ['games', 'bestScore', 'totalCorrect', 'totalAnswered']),
        sniper: mergeObjMax(la.sniper, ra.sniper, ['attempts', 'correct', 'streak', 'bestStreak'])
      };
      safeWriteJSON(PARITY_KEYS.activeDrills, mergedDrills);
    }

    // 4B. Verb Sniper stats & Confusables (union by key, keep higher seen)
    for (const field of ['verbStats', 'confusables']) {
      if (remoteParity[field] && typeof remoteParity[field] === 'object') {
        const merged = Object.assign({}, local[field] || {});
        Object.entries(remoteParity[field]).forEach(([k, rv]) => {
          const lv = merged[k];
          if (!lv || Number(rv && rv.seen || 0) >= Number(lv.seen || 0)) {
            merged[k] = {
              seen: Math.max(Number(lv && lv.seen || 0), Number(rv && rv.seen || 0)),
              correct: Math.max(Number(lv && lv.correct || 0), Number(rv && rv.correct || 0))
            };
          }
        });
        safeWriteJSON(PARITY_KEYS[field], merged);
      }
    }

    // 4C. Leech Clinic stats
    if (remoteParity.leechStats) {
      const ll = local.leechStats || {};
      const rl = remoteParity.leechStats || {};
      const ids = Array.from(new Set([...(ll.lastRepairedIds || []), ...(rl.lastRepairedIds || [])])).slice(0, 20);
      safeWriteJSON(PARITY_KEYS.leechStats, {
        repaired: Math.max(Number(ll.repaired || 0), Number(rl.repaired || 0)),
        decayReviewed: Math.max(Number(ll.decayReviewed || 0), Number(rl.decayReviewed || 0)),
        lastRepairedIds: ids
      });
    }

    // 4D. Graded Micro-Readers
    if (remoteParity.readers) {
      const lr = local.readers || { completed: {}, wordsGlossed: 0 };
      const rr = remoteParity.readers || { completed: {}, wordsGlossed: 0 };
      const comp = Object.assign({}, lr.completed || {});
      Object.entries(rr.completed || {}).forEach(([pid, rv]) => {
        const lv = comp[pid];
        if (!lv || Number(rv && rv.score || 0) > Number(lv.score || 0)) comp[pid] = rv;
      });
      safeWriteJSON(PARITY_KEYS.readers, {
        completed: comp,
        wordsGlossed: Math.max(Number(lr.wordsGlossed || 0), Number(rr.wordsGlossed || 0))
      });
    }

    // 4E. Shadowing Coach
    if (remoteParity.shadowing) {
      const ls = local.shadowing || {};
      const rs = remoteParity.shadowing || {};
      safeWriteJSON(PARITY_KEYS.shadowing, {
        attempts: Math.max(Number(ls.attempts || 0), Number(rs.attempts || 0)),
        totalScore: Math.max(Number(ls.totalScore || 0), Number(rs.totalScore || 0)),
        bestScore: Math.max(Number(ls.bestScore || 0), Number(rs.bestScore || 0)),
        passed: Math.max(Number(ls.passed || 0), Number(rs.passed || 0))
      });
    }

    // 4F. Exam Coach (union runs by timestamp)
    if (remoteParity.examCoach) {
      const lc = local.examCoach || {};
      const rc = remoteParity.examCoach || {};
      const unionRuns = (a, b) => {
        const byTs = new Map();
        [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])].forEach((item) => {
          if (item && item.ts) byTs.set(item.ts, item);
        });
        return Array.from(byTs.values()).sort((x, y) => Number(y.ts || 0) - Number(x.ts || 0)).slice(0, 25);
      };
      safeWriteJSON(PARITY_KEYS.examCoach, {
        essays: unionRuns(lc.essays, rc.essays),
        speaking: unionRuns(lc.speaking, rc.speaking),
        diplomas: unionRuns(lc.diplomas, rc.diplomas),
        learnerName: lc.learnerName || rc.learnerName || ''
      });
    }

    return exportParityPayload();
  }

  function installV4CloudSyncHooks() {
    if (typeof window === 'undefined') return;
    if (typeof window.mergeVakYatraV4Recall === 'function' && !window.mergeVakYatraV4Recall._vkParityWrapped) {
      const origMerge = window.mergeVakYatraV4Recall;
      const wrapped = function (remoteV4, localCtx) {
        const res = origMerge.apply(this, arguments);
        try {
          if (remoteV4 && remoteV4.parityLab) mergeParityPayload(remoteV4.parityLab);
        } catch {}
        return res;
      };
      wrapped._vkParityWrapped = true;
      window.mergeVakYatraV4Recall = wrapped;
    }
    if (typeof window.computeVakYatraFingerprint === 'function' && !window.computeVakYatraFingerprint._vkParityWrapped) {
      const origFp = window.computeVakYatraFingerprint;
      const wrappedFp = function () {
        const base = String(origFp.apply(this, arguments) || '');
        return `${base}|parity:${computeParityFingerprint()}`;
      };
      wrappedFp._vkParityWrapped = true;
      window.computeVakYatraFingerprint = wrappedFp;
    }
  }

  // ---- 5. DOM Parity Enhancements (Registered inside VakYatraUnified) ----
  function applyExampleHighlighting() {
    if (typeof document === 'undefined') return;
    const card = (window.VakYatraParity && typeof window.VakYatraParity.getActiveCardObj === 'function')
      ? window.VakYatraParity.getActiveCardObj()
      : null;
    if (!card || !card.word || !card.example) return;
    const candidates = document.querySelectorAll('[id*="example"], [class*="example"], .vk-example-text');
    candidates.forEach((el) => {
      if (!el || el.dataset.vkHlWord === card.word) return;
      const raw = el.textContent || '';
      if (raw.trim() && raw.includes(String(card.example).trim().slice(0, 14))) {
        el.innerHTML = highlightWordInExample(raw, card.word);
        el.dataset.vkHlWord = card.word;
      }
    });
  }

  function renderRuleTicker() {
    if (typeof document === 'undefined' || tickerDismissed) return;
    const langId = getLangId();
    const rules = RULE_TICKER[langId] || RULE_TICKER.hi;
    const ruleText = rules[tickerIdx % rules.length];
    let bar = document.getElementById('vkGrammarRuleTicker');
    if (!bar) {
      const anchor = document.getElementById('vkRecallHudBar');
      if (!anchor || !anchor.parentNode) return;
      bar = document.createElement('div');
      bar.id = 'vkGrammarRuleTicker';
      bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 12px;margin:6px 0 2px;border-radius:10px;border:1px solid rgba(15,118,110,.28);background:rgba(15,118,110,.07);font-size:12px;line-height:1.35;';
      anchor.parentNode.insertBefore(bar, anchor.nextSibling);
    }
    const key = `${langId}:${tickerIdx % rules.length}`;
    if (bar.dataset.ruleKey === key) return;
    bar.dataset.ruleKey = key;
    bar.innerHTML = `
      <span style="cursor:pointer;flex:1;" id="vkRuleText" title="Click for next grammar rule">📜 <b>${esc(langId.toUpperCase())} Rule:</b> ${esc(ruleText)}</span>
      <span style="display:flex;gap:6px;flex-shrink:0;">
        <button type="button" id="vkRuleNext" style="border:none;background:transparent;cursor:pointer;font-weight:800;font-size:11px;opacity:.8;">Next →</button>
        <button type="button" id="vkRuleHide" style="border:none;background:transparent;cursor:pointer;font-weight:800;font-size:11px;opacity:.65;">✕</button>
      </span>
    `;
    bar.querySelector('#vkRuleText').addEventListener('click', () => { tickerIdx++; bar.dataset.ruleKey = ''; renderRuleTicker(); });
    bar.querySelector('#vkRuleNext').addEventListener('click', () => { tickerIdx++; bar.dataset.ruleKey = ''; renderRuleTicker(); });
    bar.querySelector('#vkRuleHide').addEventListener('click', () => { tickerDismissed = true; bar.remove(); });
  }

  function injectTwoTierHomeHub() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('vkTwoTierHomeHub')) return;
    const homeWidget = document.querySelector('.vk-home-parity-card, #homePage, [data-home-hub]');
    if (!homeWidget || !homeWidget.parentNode) return;
    const box = document.createElement('div');
    box.id = 'vkTwoTierHomeHub';
    box.style.cssText = 'margin:12px auto;max-width:960px;padding:14px 16px;border-radius:16px;border:1px solid rgba(15,118,110,.3);background:rgba(15,118,110,.06);';
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          <div style="font-size:14px;font-weight:900;">🧪 Skill Lab Quick-Launch (Full VerbaVia Parity)</div>
          <div style="font-size:11px;opacity:.76;">Tier 1 Daily Review + Tier 2 Immersion & Exam Labs · Shortcut: <b>Shift + L</b></div>
        </div>
        <button type="button" data-hub-go="daily" style="padding:7px 14px;border-radius:10px;border:none;background:#4f46e5;color:#fff;font-weight:800;font-size:12px;cursor:pointer;">⚡ Daily Review</button>
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;">
        <button type="button" data-hub-go="dictation" style="padding:6px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-size:12px;font-weight:700;cursor:pointer;">🎧 Dictation</button>
        <button type="button" data-hub-go="blitz" style="padding:6px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-size:12px;font-weight:700;cursor:pointer;">⚡ 60s Blitz</button>
        <button type="button" data-hub-go="units" style="padding:6px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-size:12px;font-weight:700;cursor:pointer;">🧭 Units & Confusables</button>
        <button type="button" data-hub-go="readers" style="padding:6px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-size:12px;font-weight:700;cursor:pointer;">📖 Micro-Readers</button>
        <button type="button" data-hub-go="shadow" style="padding:6px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-size:12px;font-weight:700;cursor:pointer;">🎙️ Shadowing</button>
        <button type="button" data-hub-go="coach" style="padding:6px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-size:12px;font-weight:700;cursor:pointer;">✍️ Exam Coach</button>
        <button type="button" data-hub-go="analytics" style="padding:6px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-size:12px;font-weight:700;cursor:pointer;">📊 Analytics Pro</button>
      </div>
    `;
    box.querySelectorAll('[data-hub-go]').forEach((b) => {
      b.addEventListener('click', () => {
        const dest = b.getAttribute('data-hub-go');
        if (dest === 'daily' && window.VakYatraRecall) window.VakYatraRecall.openRecallStudio('daily');
        else if (dest === 'dictation' && window.VakYatraLab) window.VakYatraLab.openActiveDrills('dictation');
        else if (dest === 'blitz' && window.VakYatraLab) window.VakYatraLab.openActiveDrills('blitz');
        else if (dest === 'units' && window.VakYatraLab) window.VakYatraLab.openUnitsClinic('units');
        else if (dest === 'readers' && window.VakYatraLab) window.VakYatraLab.openGradedReaders();
        else if (dest === 'shadow' && window.VakYatraLab) window.VakYatraLab.openShadowingCoach();
        else if (dest === 'coach' && window.VakYatraLab) window.VakYatraLab.openExamCoach('essay');
        else if (dest === 'analytics' && window.VakYatraLab) window.VakYatraLab.openAnalyticsPro();
      });
    });
    homeWidget.parentNode.insertBefore(box, homeWidget.nextSibling);
  }

  function openQuickJumpPrompt() {
    if (typeof window === 'undefined' || typeof window.getFilteredVocab !== 'function') return;
    const deck = window.getFilteredVocab() || [];
    if (!deck.length) return;
    const q = window.prompt(`Quick-Jump (1–${deck.length} or type word/meaning):`);
    if (!q) return;
    const idx = findCardIndexByQuery(deck, q);
    if (idx < 0) {
      if (typeof window.showToast === 'function') window.showToast(`No card matching "${q}"`);
      return;
    }
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    const setSize = Number(st.setSize || 20);
    st.setIndex = Math.floor(idx / setSize);
    st.cardIndexInSet = idx % setSize;
    st.vocabFlipped = false;
    if (typeof window.renderVocabResultsOnly === 'function') window.renderVocabResultsOnly();
    else if (typeof window.renderWorkspace === 'function') window.renderWorkspace();
    if (typeof window.showToast === 'function') window.showToast(`Jumped to #${idx + 1}: ${deck[idx].word}`);
  }

  function syncUiCallback() {
    applyExampleHighlighting();
    renderRuleTicker();
    injectTwoTierHomeHub();
  }

  const syncApi = {
    PARITY_KEYS,
    exportParityPayload,
    computeParityFingerprint,
    mergeParityPayload,
    installV4CloudSyncHooks
  };

  const parityApi = {
    RULE_TICKER,
    highlightWordInExample,
    translateConjugation,
    findCardIndexByQuery,
    openQuickJumpPrompt,
    sync: syncApi
  };

  window.VakYatraParitySync = syncApi;
  window.VakYatraMinorParity = parityApi;

  function boot() {
    installV4CloudSyncHooks();
    syncUiCallback();
    if (window.VakYatraUnified) {
      if (typeof window.VakYatraUnified.registerCallback === 'function') {
        window.VakYatraUnified.registerCallback(syncUiCallback);
      }
      if (typeof window.VakYatraUnified.registerShortcutHandler === 'function') {
        window.VakYatraUnified.registerShortcutHandler(['J', 'KeyJ'], openQuickJumpPrompt, { shift: true });
      }
    }
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    installV4CloudSyncHooks();
  }
})();
