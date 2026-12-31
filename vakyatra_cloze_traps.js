/* VakYatra Batch 2: Objective-Aware Trap Cloze Engine (v26)
 * Ported from VerbaVia cloze-traps.js for all 9 Indian languages:
 *  - Ranks real deck distractors by orthographic/phonetic closeness + matching POS
 *  - Synthesizes script-accurate phonetic traps (vowel length, aspiration, retroflex/dental, sibilants)
 *  - Detects & drills high-frequency postposition / particle traps in example sentences
 *  - Upgrades window.VakYatraRecall.buildRecallChallenge non-destructively
 */
(function () {
  'use strict';

  const POSTPOSITION_SETS = {
    hi: ['ने', 'को', 'से', 'में', 'पर', 'का', 'की', 'के', 'तक'],
    ur: ['نے', 'کو', 'سے', 'میں', 'پر', 'کا', 'کی', 'کے', 'تک'],
    mr: ['ने', 'ला', 'चा', 'ची', 'चे', 'वर', 'मध्ये', 'पासून'],
    bn: ['এর', 'কে', 'তে', 'থেকে', 'জন্য', 'দিয়ে', 'মধ্যে'],
    sa: ['च', 'वा', 'एव', 'अपि', 'तु', 'हि', 'न', 'यदि', 'तथा'],
    ta: ['இல்', 'க்கு', 'ஐ', 'ஆல்', 'உடன்', 'இருந்து', 'மற்றும்'],
    te: ['లో', 'కు', 'ను', 'తో', 'నుండి', 'కోసం', 'మరియు'],
    kn: ['ಅಲ್ಲಿ', 'ಗೆ', 'ಅನ್ನು', 'ಇಂದ', 'ಜೊತೆ', 'ಮತ್ತು'],
    ml: ['ഇൽ', 'ക്ക്', 'നെ', 'ഓട്', 'നിന്ന്', 'വേണ്ടി']
  };

  // Script-aware minimal-pair mutation rules [pattern, replacement, trapType]
  const MUTATION_RULES = {
    deva: [
      ['ी', 'ि', 'vowel-length'], ['ि', 'ी', 'vowel-length'],
      ['ू', 'ु', 'vowel-length'], ['ु', 'ू', 'vowel-length'],
      ['ट', 'त', 'retroflex-dental'], ['त', 'ट', 'retroflex-dental'],
      ['ड', 'द', 'retroflex-dental'], ['द', 'ड', 'retroflex-dental'],
      ['ण', 'न', 'retroflex-dental'], ['न', 'ण', 'retroflex-dental'],
      ['ख', 'क', 'aspiration'], ['क', 'ख', 'aspiration'],
      ['घ', 'ग', 'aspiration'], ['ग', 'घ', 'aspiration'],
      ['थ', 'त', 'aspiration'], ['त', 'थ', 'aspiration'],
      ['ध', 'द', 'aspiration'], ['द', 'ध', 'aspiration'],
      ['फ', 'प', 'aspiration'], ['प', 'फ', 'aspiration'],
      ['भ', 'ब', 'aspiration'], ['ब', 'भ', 'aspiration'],
      ['श', 'स', 'sibilant-trap'], ['स', 'श', 'sibilant-trap'],
      ['ष', 'श', 'sibilant-trap']
    ],
    ta: [
      ['ல', 'ள', 'lateral-trap'], ['ள', 'ழ', 'lateral-trap'], ['ழ', 'ல', 'lateral-trap'],
      ['ர', 'ற', 'rhotic-trap'], ['ற', 'ர', 'rhotic-trap'],
      ['ன', 'ண', 'nasal-trap'], ['ண', 'ந', 'nasal-trap'],
      ['ா', '', 'vowel-length'], ['ீ', 'ி', 'vowel-length'], ['ி', 'ீ', 'vowel-length']
    ],
    te: [
      ['ల', 'ళ', 'lateral-trap'], ['ళ', 'ల', 'lateral-trap'],
      ['ట', 'త', 'retroflex-dental'], ['త', 'ట', 'retroflex-dental'],
      ['ఖ', 'క', 'aspiration'], ['క', 'ఖ', 'aspiration'],
      ['శ', 'స', 'sibilant-trap'], ['స', 'శ', 'sibilant-trap'],
      ['ీ', 'ి', 'vowel-length'], ['ి', 'ీ', 'vowel-length']
    ],
    kn: [
      ['ಲ', 'ಳ', 'lateral-trap'], ['ಳ', 'ಲ', 'lateral-trap'],
      ['ಟ', 'ತ', 'retroflex-dental'], ['ತ', 'ಟ', 'retroflex-dental'],
      ['ಖ', 'ಕ', 'aspiration'], ['ಕ', 'ಖ', 'aspiration'],
      ['ಶ', 'ಸ', 'sibilant-trap'], ['ಸ', 'ಶ', 'sibilant-trap'],
      ['ೀ', 'ಿ', 'vowel-length'], ['ಿ', 'ೀ', 'vowel-length']
    ],
    ml: [
      ['ല', 'ള', 'lateral-trap'], ['ള', 'ഴ', 'lateral-trap'], ['ഴ', 'ല', 'lateral-trap'],
      ['ര', 'റ', 'rhotic-trap'], ['റ', 'ര', 'rhotic-trap'],
      ['ട', 'ത', 'retroflex-dental'], ['ത', 'ട', 'retroflex-dental'],
      ['ീ', 'ി', 'vowel-length'], ['ി', 'ീ', 'vowel-length']
    ],
    bn: [
      ['ী', 'ি', 'vowel-length'], ['ি', 'ী', 'vowel-length'],
      ['ূ', 'ু', 'vowel-length'], ['ু', 'ূ', 'vowel-length'],
      ['শ', 'স', 'sibilant-trap'], ['স', 'শ', 'sibilant-trap'],
      ['ট', 'ত', 'retroflex-dental'], ['ত', 'ট', 'retroflex-dental'],
      ['খ', 'ক', 'aspiration'], ['ক', 'খ', 'aspiration']
    ],
    ur: [
      ['س', 'ص', 'sibilant-trap'], ['ص', 'س', 'sibilant-trap'],
      ['ت', 'ط', 'dental-emphatic'], ['ط', 'ت', 'dental-emphatic'],
      ['ز', 'ذ', 'z-family-trap'], ['ذ', 'ظ', 'z-family-trap'],
      ['ق', 'ک', 'velar-uvular'], ['ک', 'ق', 'velar-uvular'],
      ['ع', 'ا', 'ayn-alif']
    ]
  };

  function scriptFamily(langId) {
    if (['hi', 'mr', 'sa'].includes(langId)) return 'deva';
    return MUTATION_RULES[langId] ? langId : 'deva';
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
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

  function normPos(pos) {
    const p = String(pos || '').toLowerCase();
    if (/noun|संज्ञा|नाम|اسم/.test(p)) return 'noun';
    if (/verb|क्रिया|धातु|فعل/.test(p)) return 'verb';
    if (/adj|विशेषण|صفت/.test(p)) return 'adj';
    if (/adv|अव्यय/.test(p)) return 'adv';
    return p.split(/\s+/)[0] || '';
  }

  function synthesizePhoneticTraps(word, langId, maxCount) {
    const w = String(word || '').trim();
    if (!w || w.length < 2) return [];
    const rules = MUTATION_RULES[scriptFamily(langId)] || [];
    const out = [];
    const seen = new Set([w]);
    for (const [from, to, trapType] of rules) {
      if (out.length >= maxCount) break;
      const idx = w.indexOf(from);
      if (idx === -1) continue;
      // Avoid creating a dangling leading vowel sign or empty word
      if (idx === 0 && to === '') continue;
      const mutated = w.slice(0, idx) + to + w.slice(idx + from.length);
      if (mutated && mutated !== w && !seen.has(mutated)) {
        seen.add(mutated);
        out.push({ text: mutated, trapType, reason: `${trapType.replace('-', ' / ')} contrast` });
      }
    }
    return out;
  }

  function rankDeckNeighbors(card, deck, targetField, maxCount) {
    const target = String((card && card[targetField]) || '').trim();
    if (!target || !Array.isArray(deck)) return [];
    const targetPos = normPos(card.pos);
    const seen = new Set([target.toLowerCase()]);
    const scored = [];

    for (const c of deck) {
      if (!c || (card.id && c.id === card.id)) continue;
      const val = String(c[targetField] || '').trim();
      if (!val || seen.has(val.toLowerCase())) continue;
      seen.add(val.toLowerCase());

      const samePos = Boolean(targetPos && normPos(c.pos) === targetPos);
      const dist = levenshtein(target.toLowerCase(), val.toLowerCase());
      const lenDiff = Math.abs(target.length - val.length);
      const firstMatch = target[0] === val[0] ? -2 : 0;
      const posBonus = samePos ? -3 : 0;
      const score = dist + lenDiff * 0.5 + firstMatch + posBonus;
      const trapType = dist <= 3 ? 'phonetic-neighbor' : (samePos ? 'same-pos' : 'deck-distractor');
      scored.push({
        text: val,
        card: c,
        score,
        trapType,
        reason: trapType === 'phonetic-neighbor'
          ? `Lookalike / near-homophone (${c.meaning || val})`
          : (trapType === 'same-pos' ? `Same part of speech (${c.pos || targetPos})` : 'Related deck item')
      });
    }

    scored.sort((a, b) => a.score - b.score);
    return scored.slice(0, maxCount);
  }

  function buildTrapDistractors(card, deck, langId, options = {}) {
    const count = Number(options.count || 3);
    const field = options.field || 'word';
    const targetVal = String((card && card[field]) || '').trim();
    if (!targetVal) return [];

    const results = [];
    const seen = new Set([targetVal.toLowerCase()]);

    // 1. Prioritize real lookalike / same-POS deck neighbors (up to count)
    const neighbors = rankDeckNeighbors(card, deck, field, Math.max(count * 2, 6));
    // Pick up to 2 best neighbors first so synthetic phonetic traps can add 1 surgical minimal-pair trap on native-word prompts
    const deckQuota = (field === 'word' && count >= 3) ? Math.min(2, neighbors.length) : count;
    for (let i = 0; i < deckQuota && results.length < count; i++) {
      const n = neighbors[i];
      if (!seen.has(n.text.toLowerCase())) {
        seen.add(n.text.toLowerCase());
        results.push(n);
      }
    }

    // 2. Add 1 script-accurate phonetic minimal-pair trap for native-script word cloze
    if (field === 'word' && results.length < count) {
      const syn = synthesizePhoneticTraps(targetVal, langId, count - results.length);
      for (const s of syn) {
        if (results.length >= count) break;
        if (!seen.has(s.text.toLowerCase())) {
          seen.add(s.text.toLowerCase());
          results.push(s);
        }
      }
    }

    // 3. Backfill remaining slots from deck neighbors
    for (const n of neighbors) {
      if (results.length >= count) break;
      if (!seen.has(n.text.toLowerCase())) {
        seen.add(n.text.toLowerCase());
        results.push(n);
      }
    }

    return results.slice(0, count);
  }

  function buildClozeQuestion(card, deck, langId) {
    if (!card) return null;
    const lang = langId || (typeof state !== 'undefined' && state && state.langId) || 'hi';
    const word = String(card.word || '').trim();
    const ex = String(card.example || '').trim();

    // Mode A: Sentence Cloze when card has an example sentence
    if (ex && word) {
      let blanked = '';
      let answer = word;
      let objective = 'target-word-cloze';

      if (ex.includes(word)) {
        blanked = ex.replace(word, '_____');
      } else {
        // Stem match (first 60% of characters, min 2) for inflected Indian-language forms
        const stemLen = Math.max(2, Math.floor(word.length * 0.6));
        const stem = word.slice(0, stemLen);
        const tokens = ex.split(/(\s+)/);
        let replaced = false;
        blanked = tokens.map((tok) => {
          if (!replaced && tok.startsWith(stem) && tok.length >= stemLen) {
            replaced = true;
            answer = tok.replace(/[।.,!?;:'"()]+$/g, '');
            return tok.replace(answer, '_____');
          }
          return tok;
        }).join('');
        if (!replaced) {
          // Fallback: check for a postposition/particle grammar trap in the sentence
          const ppSet = POSTPOSITION_SETS[lang] || [];
          const foundPP = ppSet.find((pp) => new RegExp(`(^|\\s)${pp}(\\s|[।.,!?]|$)`).test(ex));
          if (foundPP) {
            objective = 'postposition-trap';
            answer = foundPP;
            blanked = ex.replace(new RegExp(`(^|\\s)${foundPP}(?=\\s|[।.,!?]|$)`), '$1_____');
            const ppTraps = shuffle(ppSet.filter((p) => p !== foundPP)).slice(0, 3)
              .map((t) => ({ text: t, trapType: 'postposition-trap', reason: 'Competing case marker / postposition' }));
            return {
              mode: 'cloze',
              objective,
              prompt: blanked,
              hint: card.exampleMeaning || card.meaning || '',
              answer,
              card,
              options: shuffle([{ text: answer, isCorrect: true, trapType: 'target', reason: 'Correct form in context' }, ...ppTraps])
            };
          }
          blanked = '';
        }
      }

      if (blanked) {
        const traps = buildTrapDistractors({ ...card, word: answer }, deck, lang, { count: 3, field: 'word' });
        return {
          mode: 'cloze',
          objective,
          prompt: blanked,
          hint: card.exampleMeaning || card.meaning || '',
          answer,
          card,
          options: shuffle([{ text: answer, isCorrect: true, trapType: 'target', reason: 'Target word' }, ...traps.map((t) => ({ ...t, isCorrect: false }))])
        };
      }
    }

    // Mode B: Graceful C1/C2 Trap MCQ when no example sentence exists
    const traps = buildTrapDistractors(card, deck, lang, { count: 3, field: 'word' });
    return {
      mode: 'mcq',
      objective: 'meaning-to-word-trap',
      prompt: `Select the exact word for: "${card.meaning || word}"`,
      hint: card.pos ? `POS: ${card.pos}` : '',
      answer: word,
      card,
      options: shuffle([{ text: word, isCorrect: true, trapType: 'target', reason: 'Correct word' }, ...traps.map((t) => ({ ...t, isCorrect: false }))])
    };
  }

  function enhanceRecallChallenge(challenge, card, deck, langId) {
    if (!challenge || !card || (challenge.mode !== 'cloze' && challenge.mode !== 'mcq')) return challenge;
    if (!Array.isArray(challenge.options) || challenge.options.length < 2) return challenge;

    const lang = langId || (typeof state !== 'undefined' && state && state.langId) || 'hi';
    const count = challenge.options.length - 1;
    const firstOpt = challenge.options[0];

    // Preserve exact option format expected by Recall Studio (string[] vs object[])
    if (typeof firstOpt === 'string') {
      const ans = String(challenge.answer || '').trim();
      if (!ans) return challenge;
      const isMeaningMode = card.meaning && ans.toLowerCase() === String(card.meaning).trim().toLowerCase();
      const field = isMeaningMode ? 'meaning' : 'word';
      const traps = buildTrapDistractors({ ...card, [field]: ans }, deck, lang, { count, field });
      if (traps.length === count) {
        challenge.options = shuffle([ans, ...traps.map((t) => t.text)]);
        challenge.trapMeta = Object.fromEntries(traps.map((t) => [t.text, t.reason]));
      }
    }
    return challenge;
  }

  function installRecallHook() {
    if (typeof window === 'undefined' || !window.VakYatraRecall) return false;
    const R = window.VakYatraRecall;
    if (typeof R.buildRecallChallenge !== 'function' || R.buildRecallChallenge._vkTrapWrapped) return false;
    const orig = R.buildRecallChallenge;
    const wrapped = function (card, deck, srs, prefs) {
      const res = orig.apply(this, arguments);
      try {
        const lang = (typeof state !== 'undefined' && state && state.langId) || 'hi';
        return enhanceRecallChallenge(res, card, deck, lang);
      } catch {
        return res;
      }
    };
    wrapped._vkTrapWrapped = true;
    R.buildRecallChallenge = wrapped;
    return true;
  }

  const api = {
    POSTPOSITION_SETS,
    synthesizePhoneticTraps,
    rankDeckNeighbors,
    buildTrapDistractors,
    buildClozeQuestion,
    enhanceRecallChallenge,
    installRecallHook
  };

  window.VakYatraClozeTraps = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('clozeTraps', api);
  }
  installRecallHook();
})();
