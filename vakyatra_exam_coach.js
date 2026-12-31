/* VakYatra Batch 4: Exam Coach, Speaking Simulator, Essay Connector Grader, Trap Autopsy & SVG Diplomas (v28)
 * Ported from VerbaVia exam-coach.js & app-exams.js for all 9 Indian languages:
 *  1) Live Essay Connector Coach (real-time native/roman connector tracker + heuristic CEFR grader)
 *  2) Speaking Mock Simulator (Prep + Speak countdown timers, optional Web Speech transcript & rubric)
 *  3) Canon Exam & Coach Trap Autopsy + Downloadable Vector SVG Diplomas
 */
(function () {
  'use strict';

  const COACH_STATS_KEY = 'vk_exam_coach_v1';

  const LANG_META = {
    hi: { name: 'Hindi', bcp47: 'hi-IN', scriptRe: /[\u0900-\u097F]/g },
    ta: { name: 'Tamil', bcp47: 'ta-IN', scriptRe: /[\u0B80-\u0BFF]/g },
    te: { name: 'Telugu', bcp47: 'te-IN', scriptRe: /[\u0C00-\u0C7F]/g },
    kn: { name: 'Kannada', bcp47: 'kn-IN', scriptRe: /[\u0C80-\u0CFF]/g },
    ml: { name: 'Malayalam', bcp47: 'ml-IN', scriptRe: /[\u0D00-\u0D7F]/g },
    sa: { name: 'Sanskrit', bcp47: 'hi-IN', scriptRe: /[\u0900-\u097F]/g },
    bn: { name: 'Bengali', bcp47: 'bn-IN', scriptRe: /[\u0980-\u09FF]/g },
    mr: { name: 'Marathi', bcp47: 'mr-IN', scriptRe: /[\u0900-\u097F]/g },
    ur: { name: 'Urdu', bcp47: 'ur-IN', scriptRe: /[\u0600-\u06FF]/g }
  };

  const LEVEL_TARGETS = {
    A1: { words: 35, connectors: 2, prepSec: 20, speakSec: 45 },
    A2: { words: 60, connectors: 3, prepSec: 25, speakSec: 60 },
    B1: { words: 95, connectors: 4, prepSec: 30, speakSec: 90 },
    B2: { words: 130, connectors: 5, prepSec: 45, speakSec: 120 },
    C1: { words: 170, connectors: 6, prepSec: 60, speakSec: 150 },
    C2: { words: 210, connectors: 6, prepSec: 60, speakSec: 180 }
  };

  const CONNECTOR_BANKS = {
    hi: [
      { native: 'और', roman: 'aur', gloss: 'and', cat: 'addition' },
      { native: 'इसके अलावा', roman: 'iske alava', gloss: 'moreover', cat: 'addition' },
      { native: 'लेकिन', roman: 'lekin', gloss: 'but', cat: 'contrast' },
      { native: 'हालाँकि', roman: 'halanki', gloss: 'although', cat: 'contrast' },
      { native: 'क्योंकि', roman: 'kyonki', gloss: 'because', cat: 'cause' },
      { native: 'इसलिए', roman: 'isliye', gloss: 'therefore', cat: 'cause' },
      { native: 'उदाहरण के लिए', roman: 'udaharan ke liye', gloss: 'for example', cat: 'example' },
      { native: 'अंततः', roman: 'antatah', gloss: 'finally', cat: 'conclusion' }
    ],
    ta: [
      { native: 'மற்றும்', roman: 'matrum', gloss: 'and', cat: 'addition' },
      { native: 'மேலும்', roman: 'melum', gloss: 'furthermore', cat: 'addition' },
      { native: 'ஆனால்', roman: 'anal', gloss: 'but', cat: 'contrast' },
      { native: 'இருப்பினும்', roman: 'iruppinum', gloss: 'however', cat: 'contrast' },
      { native: 'ஏனெனில்', roman: 'enenil', gloss: 'because', cat: 'cause' },
      { native: 'எனவே', roman: 'enave', gloss: 'therefore', cat: 'cause' },
      { native: 'உதாரணமாக', roman: 'utaranamaka', gloss: 'for example', cat: 'example' },
      { native: 'இறுதியாக', roman: 'irutiyaka', gloss: 'finally', cat: 'conclusion' }
    ],
    te: [
      { native: 'మరియు', roman: 'mariyu', gloss: 'and', cat: 'addition' },
      { native: 'అదనంగా', roman: 'adananga', gloss: 'additionally', cat: 'addition' },
      { native: 'కానీ', roman: 'kani', gloss: 'but', cat: 'contrast' },
      { native: 'అయినప్పటికీ', roman: 'ayinappatiki', gloss: 'nevertheless', cat: 'contrast' },
      { native: 'ఎందుకంటే', roman: 'endukante', gloss: 'because', cat: 'cause' },
      { native: 'కాబట్టి', roman: 'kabatti', gloss: 'therefore', cat: 'cause' },
      { native: 'ఉదాహరణకు', roman: 'udaharanaku', gloss: 'for example', cat: 'example' },
      { native: 'చివరగా', roman: 'civaraga', gloss: 'finally', cat: 'conclusion' }
    ],
    kn: [
      { native: 'ಮತ್ತು', roman: 'mattu', gloss: 'and', cat: 'addition' },
      { native: 'ಇದಲ್ಲದೆ', roman: 'idallade', gloss: 'moreover', cat: 'addition' },
      { native: 'ಆದರೆ', roman: 'adare', gloss: 'but', cat: 'contrast' },
      { native: 'ಆದರೂ', roman: 'adaru', gloss: 'still / however', cat: 'contrast' },
      { native: 'ಏಕೆಂದರೆ', roman: 'ekendare', gloss: 'because', cat: 'cause' },
      { native: 'ಆದ್ದರಿಂದ', roman: 'addarinda', gloss: 'therefore', cat: 'cause' },
      { native: 'ಉದಾಹರಣೆಗೆ', roman: 'udaharanage', gloss: 'for example', cat: 'example' },
      { native: 'ಕೊನೆಯದಾಗಿ', roman: 'koneyadagi', gloss: 'finally', cat: 'conclusion' }
    ],
    ml: [
      { native: 'കൂടാതെ', roman: 'kutate', gloss: 'moreover', cat: 'addition' },
      { native: 'പക്ഷേ', roman: 'pakshe', gloss: 'but', cat: 'contrast' },
      { native: 'എന്നിരുന്നാലും', roman: 'ennirunnalum', gloss: 'nevertheless', cat: 'contrast' },
      { native: 'കാരണം', roman: 'karanam', gloss: 'because', cat: 'cause' },
      { native: 'അതിനാൽ', roman: 'atinal', gloss: 'therefore', cat: 'cause' },
      { native: 'ഉദാഹരണത്തിന്', roman: 'udaharanattinu', gloss: 'for example', cat: 'example' },
      { native: 'അവസാനമായി', roman: 'avasanamayi', gloss: 'finally', cat: 'conclusion' }
    ],
    sa: [
      { native: 'अपि च', roman: 'api ca', gloss: 'moreover', cat: 'addition' },
      { native: 'किन्तु', roman: 'kintu', gloss: 'but', cat: 'contrast' },
      { native: 'तथापि', roman: 'tathapi', gloss: 'yet / nevertheless', cat: 'contrast' },
      { native: 'यतः', roman: 'yatah', gloss: 'because', cat: 'cause' },
      { native: 'अतः', roman: 'atah', gloss: 'therefore', cat: 'cause' },
      { native: 'यथा', roman: 'yatha', gloss: 'for example / as', cat: 'example' },
      { native: 'अन्ते', roman: 'ante', gloss: 'finally', cat: 'conclusion' }
    ],
    bn: [
      { native: 'এবং', roman: 'ebong', gloss: 'and', cat: 'addition' },
      { native: 'তাছাড়া', roman: 'tachara', gloss: 'moreover', cat: 'addition' },
      { native: 'কিন্তু', roman: 'kintu', gloss: 'but', cat: 'contrast' },
      { native: 'যদিও', roman: 'jodio', gloss: 'although', cat: 'contrast' },
      { native: 'কারণ', roman: 'karon', gloss: 'because', cat: 'cause' },
      { native: 'তাই', roman: 'tai', gloss: 'therefore', cat: 'cause' },
      { native: 'উদাহরণস্বরূপ', roman: 'udaharonswarup', gloss: 'for example', cat: 'example' },
      { native: 'অবশেষে', roman: 'obosheshe', gloss: 'finally', cat: 'conclusion' }
    ],
    mr: [
      { native: 'आणि', roman: 'ani', gloss: 'and', cat: 'addition' },
      { native: 'याशिवाय', roman: 'yashivay', gloss: 'besides', cat: 'addition' },
      { native: 'परंतु', roman: 'parantu', gloss: 'but', cat: 'contrast' },
      { native: 'तरीही', roman: 'tarihi', gloss: 'nevertheless', cat: 'contrast' },
      { native: 'कारण', roman: 'karan', gloss: 'because', cat: 'cause' },
      { native: 'म्हणून', roman: 'mhanun', gloss: 'therefore', cat: 'cause' },
      { native: 'उदाहरणार्थ', roman: 'udaharanartha', gloss: 'for example', cat: 'example' },
      { native: 'शेवटी', roman: 'shevati', gloss: 'finally', cat: 'conclusion' }
    ],
    ur: [
      { native: 'اور', roman: 'aur', gloss: 'and', cat: 'addition' },
      { native: 'مزید برآں', roman: 'mazid baran', gloss: 'furthermore', cat: 'addition' },
      { native: 'لیکن', roman: 'lekin', gloss: 'but', cat: 'contrast' },
      { native: 'تاہم', roman: 'taham', gloss: 'however', cat: 'contrast' },
      { native: 'کیونکہ', roman: 'kyonki', gloss: 'because', cat: 'cause' },
      { native: 'اس لیے', roman: 'is liye', gloss: 'therefore', cat: 'cause' },
      { native: 'مثال کے طور پر', roman: 'misal ke taur par', gloss: 'for example', cat: 'example' },
      { native: 'بالآخر', roman: 'bil-akhir', gloss: 'finally', cat: 'conclusion' }
    ]
  };

  const TASK_PROMPTS = {
    A1: {
      essay: 'Introduce yourself, your daily morning routine, and one food or hobby you enjoy.',
      speaking: 'Describe your home, family, and a typical weekend morning in simple sentences.'
    },
    A2: {
      essay: 'Write a short message to a friend describing a recent trip to a market, temple, or park and what you liked.',
      speaking: 'Explain how you travel to work or college and compare two places in your city.'
    },
    B1: {
      essay: 'Explain whether studying a classical or regional language helps career growth. Give two reasons and an example.',
      speaking: 'Talk about a book, film, or habit that changed your routine, giving causes and results.'
    },
    B2: {
      essay: 'Discuss the advantages and drawbacks of remote work versus office work in Indian cities. Conclude with your stance.',
      speaking: 'Present both sides of relying on digital apps versus traditional books for deep learning.'
    },
    C1: {
      essay: 'Evaluate how preserving regional literary heritage balances with globalized technical education. Use nuanced transitions.',
      speaking: 'Deliver a structured 2-minute argument on why linguistic precision shapes clear analytical thinking.'
    },
    C2: {
      essay: 'Compose a formal editorial critiquing short-form media culture and proposing a sustainable civic reading ecosystem.',
      speaking: 'Give an impromptu policy briefing defending multilingual public institutions with counter-arguments and synthesis.'
    }
  };

  let activeTab = 'essay';
  let selectedLevel = 'B1';
  let essayDraft = '';
  let lastEssayGrade = null;

  // Speaking timer state
  let speakPhase = 'idle'; // idle | prep | speak | done
  let speakSecLeft = 0;
  let speakElapsed = 0;
  let speakTimer = null;
  let speakRec = null;
  let speakTranscript = '';
  let speakRubric = { clarity: true, connectors: false, grammar: false, sustained: false };
  let lastSpeakGrade = null;
  let learnerNameInput = '';

  function esc(s) {
    return (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function escXml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
  }

  function getLangId() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    return LANG_META[st.langId] ? st.langId : 'hi';
  }

  function getLevelFromState() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    const lv = String(st.level || 'B1').toUpperCase();
    return LEVEL_TARGETS[lv] ? lv : 'B1';
  }

  function stripDiacritics(s) {
    if (window.VakYatraRecall && typeof window.VakYatraRecall.stripDiacritics === 'function') {
      return window.VakYatraRecall.stripDiacritics(s);
    }
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function loadCoachStats() {
    const def = { essays: [], speaking: [], diplomas: [], learnerName: '' };
    try {
      const raw = localStorage.getItem(COACH_STATS_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        essays: Array.isArray(p.essays) ? p.essays : [],
        speaking: Array.isArray(p.speaking) ? p.speaking : [],
        diplomas: Array.isArray(p.diplomas) ? p.diplomas : [],
        learnerName: typeof p.learnerName === 'string' ? p.learnerName : ''
      };
    } catch { return def; }
  }

  function saveCoachStats(st) {
    try { localStorage.setItem(COACH_STATS_KEY, JSON.stringify(st)); } catch {}
    try { if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync(); } catch {}
  }

  function readCanonExamHistory() {
    const records = [];
    try {
      const keys = ['vk_canon_exam_hist_v1', 'vk_exam_history_v1', 'vakyatra_exam_history', 'vk_vv_exam_hist'];
      for (const k of keys) {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) records.push(...parsed);
      }
      if (records.length === 0 && typeof localStorage.length === 'number') {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k || !/exam.*hist/i.test(k)) continue;
          const parsed = JSON.parse(localStorage.getItem(k) || 'null');
          if (Array.isArray(parsed)) records.push(...parsed);
        }
      }
    } catch {}
    return records;
  }

  // ---- Pure Functions (Unit-Tested in VM) ----
  function countWords(text) {
    const cleaned = String(text || '').replace(/[।॥.,!?;:"'()\[\]—–\-؟،]+/g, ' ').trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function normForConnector(text) {
    return ' ' + stripDiacritics(String(text || '').toLowerCase()).replace(/[।॥.,!?;:"'()\[\]—–\-؟،]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }

  function detectConnectors(text, langId) {
    const bank = CONNECTOR_BANKS[langId] || CONNECTOR_BANKS.hi;
    const raw = String(text || '');
    const normLatin = normForConnector(raw);
    const matched = [];
    const missing = [];
    const catSet = new Set();

    for (const item of bank) {
      const nativeHit = item.native && raw.includes(item.native);
      const romanNorm = stripDiacritics(String(item.roman || '').toLowerCase()).trim();
      const romanHit = romanNorm && normLatin.includes(' ' + romanNorm + ' ');
      if (nativeHit || romanHit) {
        matched.push(item);
        catSet.add(item.cat);
      } else {
        missing.push(item);
      }
    }
    return { matched, missing, categoriesHit: Array.from(catSet) };
  }

  function scoreToCefrBand(score) {
    if (score >= 90) return 'C2 Mastery';
    if (score >= 80) return 'C1 Advanced';
    if (score >= 70) return 'B2 Upper-Int';
    if (score >= 58) return 'B1 Intermediate';
    if (score >= 42) return 'A2 Elementary';
    return 'A1 Foundation';
  }

  function gradeEssayHeuristic(text, langId, level) {
    const lv = LEVEL_TARGETS[String(level || 'B1').toUpperCase()] ? String(level || 'B1').toUpperCase() : 'B1';
    const target = LEVEL_TARGETS[lv];
    const meta = LANG_META[langId] || LANG_META.hi;
    const raw = String(text || '').trim();
    const words = countWords(raw);
    const conn = detectConnectors(raw, langId);
    const sentences = raw ? raw.split(/[।॥.!?\n؟]+/).map((s) => s.trim()).filter((s) => countWords(s) >= 2) : [];
    const sentenceCount = Math.max(words > 0 ? 1 : 0, sentences.length);
    const avgSentenceLen = sentenceCount ? +(words / sentenceCount).toFixed(1) : 0;

    const nonSpaceChars = raw.replace(/\s+/g, '').length;
    const nativeMatches = raw.match(meta.scriptRe) || [];
    const nativeScriptPct = nonSpaceChars ? Math.round((nativeMatches.length / nonSpaceChars) * 100) : 0;

    // 4-pillar heuristic score (100 pts total)
    const lengthScore = Math.min(35, Math.round((words / Math.max(1, target.words)) * 35));
    const connScore = Math.min(30, Math.round((conn.matched.length / Math.max(1, target.connectors)) * 22) + Math.min(8, conn.categoriesHit.length * 2));
    const structureScore = Math.min(20, (sentenceCount >= 3 ? 10 : sentenceCount * 3) + (avgSentenceLen >= 6 && avgSentenceLen <= 24 ? 10 : (avgSentenceLen > 0 ? 5 : 0)));
    const scriptBonus = nativeScriptPct >= 50 ? 15 : (nativeScriptPct >= 15 ? 10 : (words >= 15 ? 7 : 0));
    const score = Math.min(100, lengthScore + connScore + structureScore + scriptBonus);

    const feedback = [];
    if (words < target.words) {
      feedback.push(`Expand length: ${words}/${target.words} target words for ${lv}.`);
    } else {
      feedback.push(`Target length met (${words} words for ${lv}).`);
    }
    if (conn.matched.length < target.connectors) {
      const suggestions = conn.missing.slice(0, 3).map((c) => `${c.native} (${c.gloss})`).join(', ');
      feedback.push(`Add ${target.connectors - conn.matched.length} more discourse connectors — try: ${suggestions}.`);
    } else {
      feedback.push(`Strong cohesion: ${conn.matched.length} connectors across ${conn.categoriesHit.length} discourse roles.`);
    }
    if (sentenceCount < 3) {
      feedback.push('Break ideas into at least 3 distinct sentences (setup, argument/example, conclusion).');
    }
    if (nativeScriptPct < 30 && words > 0) {
      feedback.push(`Try drafting in native ${meta.name} script (currently ${nativeScriptPct}% native characters).`);
    }

    return {
      score,
      passed: score >= 65,
      cefrBand: scoreToCefrBand(score),
      level: lv,
      langId,
      wordCount: words,
      targetWords: target.words,
      connectorHits: conn.matched.length,
      targetConnectors: target.connectors,
      matchedConnectors: conn.matched.map((c) => c.native),
      categoriesHit: conn.categoriesHit,
      sentenceCount,
      avgSentenceLen,
      nativeScriptPct,
      breakdown: { lengthScore, connScore, structureScore, scriptBonus },
      feedback
    };
  }

  function scoreSpeakingMock(transcript, rubricChecks, elapsedSec, targetSec, langId) {
    const words = countWords(transcript);
    const conn = detectConnectors(transcript, langId);
    const checks = rubricChecks || {};
    const keys = ['clarity', 'connectors', 'grammar', 'sustained'];
    const checked = keys.filter((k) => Boolean(checks[k])).length;
    const rubricPct = Math.round((checked / keys.length) * 100);
    const ratio = targetSec > 0 ? Math.min(1.2, Math.max(0, Number(elapsedSec || 0) / targetSec)) : 0;
    const pacingScore = ratio >= 0.65 ? 30 : Math.round(ratio * 45);
    const contentScore = words > 0
      ? Math.min(40, Math.round((words / 45) * 28) + Math.min(12, conn.matched.length * 4))
      : Math.round((rubricPct / 100) * 35);
    const rubricScore = Math.round((rubricPct / 100) * 30);
    const score = Math.min(100, pacingScore + contentScore + rubricScore);

    const feedback = [];
    if (ratio < 0.65) feedback.push(`Speak longer: sustained ${elapsedSec}s out of ${targetSec}s target.`);
    if (words > 0 && conn.matched.length < 2) feedback.push('Weave at least 2 contrast/cause connectors into your spoken answer.');
    if (checked < 3) feedback.push('Re-run the prompt focusing on any unchecked rubric pillars.');
    if (!feedback.length) feedback.push('Balanced pacing, clear delivery, and strong discourse control.');

    return {
      score,
      passed: score >= 65,
      cefrBand: scoreToCefrBand(score),
      wordCount: words,
      connectorHits: conn.matched.length,
      rubricPct,
      pacingScore,
      elapsedSec: Number(elapsedSec || 0),
      targetSec: Number(targetSec || 60),
      feedback
    };
  }

  function buildTrapAutopsy(examRecords, coachStats) {
    const exams = Array.isArray(examRecords) ? examRecords : [];
    const coach = coachStats || { essays: [], speaking: [] };
    const sectionTotals = {};
    const weaknesses = [];

    exams.forEach((ex) => {
      const sections = ex && (ex.sections || ex.breakdown || ex.sectionScores);
      if (sections && typeof sections === 'object') {
        Object.entries(sections).forEach(([secName, val]) => {
          const pct = typeof val === 'number'
            ? val
            : (val && val.total ? Math.round((val.correct / val.total) * 100) : null);
          if (pct === null || Number.isNaN(pct)) return;
          sectionTotals[secName] = sectionTotals[secName] || { sum: 0, count: 0 };
          sectionTotals[secName].sum += pct;
          sectionTotals[secName].count++;
        });
      } else if (ex && typeof ex.pct === 'number' && ex.pct < 75) {
        weaknesses.push({
          area: `${(ex.lang || 'Exam').toUpperCase()} ${ex.level || ''} Mock`,
          avgPct: Math.round(ex.pct),
          diagnosis: 'Overall exam accuracy below 75% mastery threshold.',
          actionLabel: 'Open Trap Cloze Lab',
          actionMod: 'unitsConfusables',
          actionTab: 'traps'
        });
      }
    });

    Object.entries(sectionTotals).forEach(([secName, agg]) => {
      const avg = Math.round(agg.sum / Math.max(1, agg.count));
      if (avg < 80) {
        const low = secName.toLowerCase();
        let actionMod = 'activeDrills', actionTab = 'dictation', actionLabel = 'Drill in Skill Lab';
        if (/read|comprehen/.test(low)) { actionMod = 'gradedReaders'; actionTab = null; actionLabel = 'Practice Micro-Readers'; }
        else if (/verb|conjug|gram/.test(low)) { actionMod = 'activeDrills'; actionTab = 'sniper'; actionLabel = 'Run Weak-Verb Sniper'; }
        else if (/vocab|cloze|lex/.test(low)) { actionMod = 'unitsConfusables'; actionTab = 'traps'; actionLabel = 'Run Trap Cloze Lab'; }
        else if (/listen|audio/.test(low)) { actionMod = 'activeDrills'; actionTab = 'dictation'; actionLabel = 'Run Listening Dictation'; }
        weaknesses.push({
          area: secName,
          avgPct: avg,
          diagnosis: `Average ${avg}% across ${agg.count} mock exam(s) — vulnerable to exam distractors.`,
          actionLabel,
          actionMod,
          actionTab
        });
      }
    });

    if (coach.essays && coach.essays.length) {
      const avgConn = coach.essays.reduce((s, e) => s + Number(e.connectorHits || 0), 0) / coach.essays.length;
      const avgScore = Math.round(coach.essays.reduce((s, e) => s + Number(e.score || 0), 0) / coach.essays.length);
      if (avgConn < 3) {
        weaknesses.push({
          area: 'Essay Discourse Cohesion',
          avgPct: avgScore,
          diagnosis: `Averaging ${avgConn.toFixed(1)} connectors per essay — examiners dock flat, unconnected clauses.`,
          actionLabel: 'Open Essay Connector Coach',
          actionMod: 'examCoach',
          actionTab: 'essay'
        });
      }
    }

    if (coach.speaking && coach.speaking.length) {
      const avgSpk = Math.round(coach.speaking.reduce((s, x) => s + Number(x.score || 0), 0) / coach.speaking.length);
      if (avgSpk < 75) {
        weaknesses.push({
          area: 'Spoken Fluency & Pacing',
          avgPct: avgSpk,
          diagnosis: `Speaking mock average is ${avgSpk}% — sharpen articulation with rhythmic shadowing.`,
          actionLabel: 'Launch Shadowing Coach',
          actionMod: 'shadowingCoach',
          actionTab: null
        });
      }
    }

    weaknesses.sort((a, b) => a.avgPct - b.avgPct);
    const totalAttempts = exams.length + (coach.essays ? coach.essays.length : 0) + (coach.speaking ? coach.speaking.length : 0);
    return {
      totalAttempts,
      weaknesses,
      status: totalAttempts === 0 ? 'empty' : (weaknesses.length === 0 ? 'strong' : 'needs-work')
    };
  }

  function generateDiplomaSVG(opts) {
    const o = opts || {};
    const meta = LANG_META[o.langId] || LANG_META.hi;
    const learner = String(o.learnerName || 'VakYatra Scholar').trim() || 'VakYatra Scholar';
    const level = String(o.level || 'B1').toUpperCase();
    const score = Math.max(0, Math.min(100, Math.round(Number(o.score || 0))));
    const title = String(o.examTitle || `${meta.name} ${level} Proficiency Assessment`).trim();
    const dateISO = String(o.dateISO || new Date().toISOString().slice(0, 10));
    const certId = String(o.certId || `VY-${(o.langId || 'HI').toUpperCase()}-${level}-${dateISO.replace(/-/g, '')}`);
    const distinction = score >= 90 ? 'WITH HIGHEST DISTINCTION' : (score >= 80 ? 'WITH MERIT' : 'PROFICIENCY VERIFIED');

    return [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 640" width="960" height="640" role="img" aria-label="VakYatra Proficiency Diploma">',
      '  <defs>',
      '    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
      '      <stop offset="0%" stop-color="#0f172a"/>',
      '      <stop offset="100%" stop-color="#134e4a"/>',
      '    </linearGradient>',
      '    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">',
      '      <stop offset="0%" stop-color="#f59e0b"/>',
      '      <stop offset="50%" stop-color="#fde68a"/>',
      '      <stop offset="100%" stop-color="#d97706"/>',
      '    </linearGradient>',
      '  </defs>',
      '  <rect width="960" height="640" rx="22" fill="url(#bgGrad)"/>',
      '  <rect x="24" y="24" width="912" height="592" rx="16" fill="none" stroke="url(#goldGrad)" stroke-width="4"/>',
      '  <rect x="38" y="38" width="884" height="564" rx="11" fill="none" stroke="#5eead4" stroke-opacity="0.35" stroke-width="1.5"/>',
      '  <text x="480" y="96" text-anchor="middle" fill="#fde68a" font-family="Georgia, serif" font-size="20" letter-spacing="6" font-weight="700">VAKYATRA LANGUAGE ACADEMY</text>',
      '  <text x="480" y="148" text-anchor="middle" fill="#ffffff" font-family="Georgia, serif" font-size="40" font-weight="700">Certificate of Proficiency</text>',
      `  <text x="480" y="182" text-anchor="middle" fill="#5eead4" font-family="system-ui, sans-serif" font-size="14" letter-spacing="3" font-weight="700">${escXml(distinction)}</text>`,
      '  <line x1="250" y1="204" x2="710" y2="204" stroke="url(#goldGrad)" stroke-width="1.5"/>',
      '  <text x="480" y="248" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="16">This certifies that</text>',
      `  <text x="480" y="308" text-anchor="middle" fill="#fde68a" font-family="Georgia, serif" font-size="42" font-weight="700">${escXml(learner)}</text>`,
      '  <text x="480" y="352" text-anchor="middle" fill="#cbd5e1" font-family="system-ui, sans-serif" font-size="16">has successfully completed the</text>',
      `  <text x="480" y="394" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="24" font-weight="800">${escXml(title)}</text>`,
      `  <rect x="330" y="422" width="300" height="52" rx="26" fill="#0f766e" stroke="url(#goldGrad)" stroke-width="2"/>`,
      `  <text x="480" y="455" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="21" font-weight="800">CEFR ${escXml(level)}  ·  SCORE ${score}%</text>`,
      '  <circle cx="810" cy="495" r="56" fill="#0f172a" stroke="url(#goldGrad)" stroke-width="3.5"/>',
      '  <circle cx="810" cy="495" r="46" fill="none" stroke="#5eead4" stroke-dasharray="4 4" stroke-width="1.5"/>',
      `  <text x="810" y="490" text-anchor="middle" fill="#fde68a" font-family="system-ui, sans-serif" font-size="22" font-weight="900">${escXml(level)}</text>`,
      `  <text x="810" y="514" text-anchor="middle" fill="#5eead4" font-family="system-ui, sans-serif" font-size="11" font-weight="700">${escXml(meta.name.toUpperCase())}</text>`,
      `  <text x="90" y="544" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="13">Date Issued: ${escXml(dateISO)}</text>`,
      `  <text x="90" y="568" fill="#94a3b8" font-family="monospace" font-size="12">Credential ID: ${escXml(certId)}</text>`,
      '</svg>'
    ].join('\n');
  }

  function downloadSvg(svgString, filename) {
    try {
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch {}
  }

  function stopSpeakingHardware() {
    if (speakTimer) { clearInterval(speakTimer); speakTimer = null; }
    if (speakRec) { try { speakRec.abort(); } catch {} speakRec = null; }
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  // ---- Modal & UI ----
  function ensureModal() {
    let bd = document.getElementById('vkExamCoachModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkExamCoachModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'VakYatra Exam & Connector Coach');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkExamCoachBody"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeExamCoach(); });
    document.body.appendChild(bd);
    return bd;
  }

  function closeExamCoach() {
    stopSpeakingHardware();
    const bd = document.getElementById('vkExamCoachModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkExamCoachModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function openExamCoach(tab) {
    if (typeof document === 'undefined') return;
    stopSpeakingHardware();
    activeTab = ['essay', 'speaking', 'autopsy'].includes(tab) ? tab : 'essay';
    selectedLevel = getLevelFromState();
    const st = loadCoachStats();
    if (!learnerNameInput) learnerNameInput = st.learnerName || '';
    speakPhase = 'idle';
    const bd = ensureModal();
    renderModal();
    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkExamCoachModal', bd, { lockScroll: true, onEscape: closeExamCoach });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function renderModal() {
    const root = document.getElementById('vkExamCoachBody');
    if (!root) return;
    const langId = getLangId();
    const meta = LANG_META[langId] || LANG_META.hi;
    const tabBtn = (id, label) => {
      const on = activeTab === id;
      return `<button type="button" data-ec-tab="${id}" style="padding:7px 12px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${on ? '#4f46e5' : '#cbd5e1'};background:${on ? '#4f46e5' : 'transparent'};color:${on ? '#fff' : 'inherit'};">${label}</button>`;
    };

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,.28);padding-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;font-weight:800;">✍️ Exam & Connector Coach</h2>
          <div style="font-size:11px;opacity:.75;margin-top:2px;">Lang: <b>${esc(meta.name)}</b> · Target CEFR: <b>${esc(selectedLevel)}</b> · Live Connector Grader, Speaking Mock, Autopsy & SVG Diplomas</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <select id="vkEcLevelSel" style="padding:5px 8px;border-radius:8px;border:1px solid #cbd5e1;background:transparent;font-weight:800;font-size:12px;">
            ${Object.keys(LEVEL_TARGETS).map((lv) => `<option value="${lv}" ${lv === selectedLevel ? 'selected' : ''}>${lv}</option>`).join('')}
          </select>
          <button type="button" id="vkEcClose" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 14px;">
        ${tabBtn('essay', '✍️ Live Essay Connector Coach')}
        ${tabBtn('speaking', '🗣️ Speaking Mock Simulator')}
        ${tabBtn('autopsy', '🔬 Trap Autopsy & 🎓 SVG Diplomas')}
      </div>
      <div id="vkEcStage"></div>
    `;

    root.querySelector('#vkEcClose').addEventListener('click', closeExamCoach);
    root.querySelector('#vkEcLevelSel').addEventListener('change', (e) => {
      stopSpeakingHardware();
      selectedLevel = e.target.value;
      speakPhase = 'idle';
      lastEssayGrade = null;
      renderModal();
    });
    root.querySelectorAll('[data-ec-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        stopSpeakingHardware();
        activeTab = b.getAttribute('data-ec-tab');
        renderModal();
      });
    });

    const stage = root.querySelector('#vkEcStage');
    if (activeTab === 'essay') renderEssayTab(stage, langId);
    else if (activeTab === 'speaking') renderSpeakingTab(stage, langId);
    else renderAutopsyDiplomaTab(stage, langId);
  }

  function renderEssayTab(stage, langId) {
    const bank = CONNECTOR_BANKS[langId] || CONNECTOR_BANKS.hi;
    const target = LEVEL_TARGETS[selectedLevel];
    const prompt = (TASK_PROMPTS[selectedLevel] || TASK_PROMPTS.B1).essay;
    const liveConn = detectConnectors(essayDraft, langId);
    const liveWords = countWords(essayDraft);
    const matchedSet = new Set(liveConn.matched.map((c) => c.native));

    stage.innerHTML = `
      <div style="padding:13px;border-radius:12px;border:1px solid rgba(99,102,241,.35);background:rgba(99,102,241,.06);margin-bottom:12px;font-size:13px;">
        <b>${esc(selectedLevel)} Writing Task:</b> ${esc(prompt)}
      </div>

      <div style="font-size:11px;font-weight:800;opacity:.78;margin-bottom:6px;">Live Target Connectors (click any pill to insert; turns green automatically when used):</div>
      <div id="vkEcConnPills" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        ${bank.map((c) => {
          const hit = matchedSet.has(c.native);
          return `<button type="button" data-insert-conn="${esc(c.native)}" style="padding:4px 9px;border-radius:99px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${hit ? '#10b981' : '#94a3b8'};background:${hit ? 'rgba(16,185,129,.18)' : 'transparent'};color:${hit ? '#059669' : 'inherit'};">${hit ? '✓ ' : ''}${esc(c.native)} <span style="font-weight:500;opacity:.75;">(${esc(c.gloss)})</span></button>`;
        }).join('')}
      </div>

      <textarea id="vkEcEssayBox" rows="6" placeholder="Write your response in native script or romanization..." style="width:100%;padding:12px;border-radius:12px;border:1px solid #94a3b8;background:transparent;font-size:15px;line-height:1.6;resize:vertical;">${esc(essayDraft)}</textarea>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px;">
        <span id="vkEcWordMeter" style="font-size:12px;font-weight:700;opacity:.82;">Words: <b>${liveWords}</b> / ${target.words} · Connectors: <b>${liveConn.matched.length}</b> / ${target.connectors}</span>
        <div style="display:flex;gap:8px;">
          <button type="button" id="vkEcClearEssay" style="padding:8px 12px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-size:12px;font-weight:700;">Clear</button>
          <button type="button" id="vkEcGradeBtn" style="padding:8px 18px;border-radius:9px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;font-size:13px;">✓ Grade Essay</button>
        </div>
      </div>

      ${lastEssayGrade ? `
        <div style="margin-top:12px;padding:14px;border-radius:13px;border:1px solid ${lastEssayGrade.passed ? '#10b981' : '#f59e0b'};background:${lastEssayGrade.passed ? 'rgba(16,185,129,.1)' : 'rgba(245,158,11,.1)'};">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <span style="font-size:17px;font-weight:900;">Score: ${lastEssayGrade.score}/100 · ${esc(lastEssayGrade.cefrBand)}</span>
            <span style="font-size:11px;font-weight:700;opacity:.8;">Len ${lastEssayGrade.breakdown.lengthScore}/35 · Conn ${lastEssayGrade.breakdown.connScore}/30 · Struct ${lastEssayGrade.breakdown.structureScore}/20 · Script ${lastEssayGrade.breakdown.scriptBonus}/15</span>
          </div>
          <ul style="margin:8px 0 0;padding-left:18px;font-size:12px;line-height:1.5;">
            ${lastEssayGrade.feedback.map((f) => `<li>${esc(f)}</li>`).join('')}
          </ul>
          ${lastEssayGrade.passed ? `<button type="button" id="vkEcOpenDipFromEssay" style="margin-top:10px;padding:7px 14px;border-radius:9px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;font-size:12px;">🎓 Generate SVG Diploma →</button>` : ''}
        </div>
      ` : ''}
    `;

    const box = stage.querySelector('#vkEcEssayBox');
    box.addEventListener('input', () => {
      essayDraft = box.value;
      const c = detectConnectors(essayDraft, langId);
      const w = countWords(essayDraft);
      const meter = stage.querySelector('#vkEcWordMeter');
      if (meter) meter.innerHTML = `Words: <b>${w}</b> / ${target.words} · Connectors: <b>${c.matched.length}</b> / ${target.connectors}`;
      const hitSet = new Set(c.matched.map((x) => x.native));
      stage.querySelectorAll('[data-insert-conn]').forEach((btn) => {
        const nat = btn.getAttribute('data-insert-conn');
        const on = hitSet.has(nat);
        btn.style.borderColor = on ? '#10b981' : '#94a3b8';
        btn.style.background = on ? 'rgba(16,185,129,.18)' : 'transparent';
        btn.style.color = on ? '#059669' : 'inherit';
      });
    });

    stage.querySelectorAll('[data-insert-conn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tok = btn.getAttribute('data-insert-conn');
        essayDraft = (essayDraft ? essayDraft.replace(/\s*$/, ' ') : '') + tok + ' ';
        renderEssayTab(stage, langId);
        const b2 = stage.querySelector('#vkEcEssayBox');
        if (b2) { b2.focus(); b2.selectionStart = b2.selectionEnd = b2.value.length; }
      });
    });

    stage.querySelector('#vkEcClearEssay').addEventListener('click', () => {
      essayDraft = '';
      lastEssayGrade = null;
      renderEssayTab(stage, langId);
    });

    stage.querySelector('#vkEcGradeBtn').addEventListener('click', () => {
      essayDraft = box.value;
      lastEssayGrade = gradeEssayHeuristic(essayDraft, langId, selectedLevel);
      const st = loadCoachStats();
      st.essays.unshift({ ...lastEssayGrade, ts: Date.now() });
      st.essays = st.essays.slice(0, 25);
      saveCoachStats(st);
      renderEssayTab(stage, langId);
    });

    const dipBtn = stage.querySelector('#vkEcOpenDipFromEssay');
    if (dipBtn) dipBtn.addEventListener('click', () => { activeTab = 'autopsy'; renderModal(); });
  }

  function renderSpeakingTab(stage, langId) {
    const target = LEVEL_TARGETS[selectedLevel];
    const meta = LANG_META[langId] || LANG_META.hi;
    const prompt = (TASK_PROMPTS[selectedLevel] || TASK_PROMPTS.B1).speaking;
    const hasRec = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

    stage.innerHTML = `
      <div style="padding:14px;border-radius:13px;border:1px solid rgba(15,118,110,.35);background:rgba(15,118,110,.06);margin-bottom:12px;">
        <div style="font-size:11px;font-weight:800;text-transform:uppercase;opacity:.75;">${esc(selectedLevel)} Speaking Mock · Prep ${target.prepSec}s → Speak ${target.speakSec}s</div>
        <div style="font-size:14px;font-weight:700;margin-top:5px;">${esc(prompt)}</div>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px;border-radius:12px;border:1px solid rgba(148,163,184,.3);margin-bottom:12px;">
        <div>
          <div style="font-size:11px;font-weight:800;text-transform:uppercase;opacity:.72;">Phase: ${esc(speakPhase.toUpperCase())}</div>
          <div id="vkSpeakClock" style="font-size:30px;font-weight:900;font-variant-numeric:tabular-nums;">${fmtSec(speakPhase === 'idle' ? target.prepSec : speakSecLeft)}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${speakPhase === 'idle' || speakPhase === 'done'
            ? `<button type="button" id="vkSpkStartPrep" style="padding:10px 16px;border-radius:10px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">▶ Start Prep (${target.prepSec}s)</button>
               <button type="button" id="vkSpkSkipPrep" style="padding:10px 14px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">🎙️ Speak Now</button>`
            : `<button type="button" id="vkSpkFinish" style="padding:10px 16px;border-radius:10px;border:none;background:#ef4444;color:#fff;font-weight:800;cursor:pointer;">⏹ Finish & Score</button>`}
        </div>
      </div>

      <textarea id="vkSpkTranscript" rows="3" placeholder="${hasRec ? `Live ${meta.bcp47} mic transcript appears here during Speak phase (or paste/type notes)...` : 'Browser mic unavailable — optionally paste or type your spoken response notes...'}" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid #94a3b8;background:transparent;font-size:13px;">${esc(speakTranscript)}</textarea>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin-top:10px;font-size:12px;">
        ${[
          ['clarity', 'Clear pronunciation & natural rhythm'],
          ['connectors', 'Used >=2 discourse connectors'],
          ['grammar', 'Maintained accurate verb tenses'],
          ['sustained', 'Avoided long dead pauses']
        ].map(([k, lbl]) => `
          <label style="display:flex;align-items:center;gap:7px;padding:8px 10px;border-radius:9px;border:1px solid rgba(148,163,184,.28);cursor:pointer;">
            <input type="checkbox" data-rubric-k="${k}" ${speakRubric[k] ? 'checked' : ''} />
            <span>${esc(lbl)}</span>
          </label>
        `).join('')}
      </div>

      <div style="margin-top:10px;display:flex;justify-content:flex-end;">
        <button type="button" id="vkSpkScoreBtn" style="padding:9px 18px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;font-size:13px;">✓ Score Speaking Attempt</button>
      </div>

      ${lastSpeakGrade ? `
        <div style="margin-top:12px;padding:13px;border-radius:12px;border:1px solid ${lastSpeakGrade.passed ? '#10b981' : '#f59e0b'};background:${lastSpeakGrade.passed ? 'rgba(16,185,129,.1)' : 'rgba(245,158,11,.1)'};">
          <div style="font-size:16px;font-weight:900;">Speaking Score: ${lastSpeakGrade.score}/100 · ${esc(lastSpeakGrade.cefrBand)}</div>
          <div style="font-size:12px;opacity:.8;margin-top:3px;">Duration: ${lastSpeakGrade.elapsedSec}s/${lastSpeakGrade.targetSec}s · Words captured: ${lastSpeakGrade.wordCount} · Rubric: ${lastSpeakGrade.rubricPct}%</div>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:12px;">
            ${lastSpeakGrade.feedback.map((f) => `<li>${esc(f)}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
    `;

    const trBox = stage.querySelector('#vkSpkTranscript');
    trBox.addEventListener('input', () => { speakTranscript = trBox.value; });
    stage.querySelectorAll('[data-rubric-k]').forEach((cb) => {
      cb.addEventListener('change', () => { speakRubric[cb.getAttribute('data-rubric-k')] = cb.checked; });
    });

    const beginSpeakPhase = () => {
      stopSpeakingHardware();
      speakPhase = 'speak';
      speakSecLeft = target.speakSec;
      speakElapsed = 0;
      const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (Ctor) {
        try {
          speakRec = new Ctor();
          speakRec.lang = meta.bcp47;
          speakRec.continuous = true;
          speakRec.interimResults = false;
          speakRec.onresult = (ev) => {
            const chunks = [];
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              if (ev.results[i][0]) chunks.push(ev.results[i][0].transcript);
            }
            if (chunks.length) {
              speakTranscript = (speakTranscript ? speakTranscript + ' ' : '') + chunks.join(' ');
              const tb = document.getElementById('vkSpkTranscript');
              if (tb) tb.value = speakTranscript;
            }
          };
          speakRec.start();
        } catch {}
      }
      speakTimer = setInterval(() => {
        speakElapsed++;
        speakSecLeft--;
        const clk = document.getElementById('vkSpeakClock');
        if (clk) clk.textContent = fmtSec(speakSecLeft);
        if (speakSecLeft <= 0) {
          stopSpeakingHardware();
          speakPhase = 'done';
          const stEl = document.getElementById('vkEcStage');
          if (stEl && activeTab === 'speaking') renderSpeakingTab(stEl, langId);
        }
      }, 1000);
      renderSpeakingTab(stage, langId);
    };

    const prepBtn = stage.querySelector('#vkSpkStartPrep');
    if (prepBtn) {
      prepBtn.addEventListener('click', () => {
        stopSpeakingHardware();
        speakPhase = 'prep';
        speakSecLeft = target.prepSec;
        speakTranscript = '';
        lastSpeakGrade = null;
        speakTimer = setInterval(() => {
          speakSecLeft--;
          const clk = document.getElementById('vkSpeakClock');
          if (clk) clk.textContent = fmtSec(speakSecLeft);
          if (speakSecLeft <= 0) beginSpeakPhase();
        }, 1000);
        renderSpeakingTab(stage, langId);
      });
    }
    const skipBtn = stage.querySelector('#vkSpkSkipPrep');
    if (skipBtn) skipBtn.addEventListener('click', () => { speakTranscript = ''; lastSpeakGrade = null; beginSpeakPhase(); });

    const finBtn = stage.querySelector('#vkSpkFinish');
    if (finBtn) {
      finBtn.addEventListener('click', () => {
        stopSpeakingHardware();
        speakPhase = 'done';
        renderSpeakingTab(stage, langId);
      });
    }

    stage.querySelector('#vkSpkScoreBtn').addEventListener('click', () => {
      stopSpeakingHardware();
      speakTranscript = trBox.value;
      const elapsed = speakElapsed > 0 ? speakElapsed : Math.round(target.speakSec * 0.75);
      lastSpeakGrade = scoreSpeakingMock(speakTranscript, speakRubric, elapsed, target.speakSec, langId);
      const st = loadCoachStats();
      st.speaking.unshift({ ...lastSpeakGrade, langId, level: selectedLevel, ts: Date.now() });
      st.speaking = st.speaking.slice(0, 25);
      saveCoachStats(st);
      renderSpeakingTab(stage, langId);
    });
  }

  function renderAutopsyDiplomaTab(stage, langId) {
    const coachStats = loadCoachStats();
    const canonExams = readCanonExamHistory();
    const autopsy = buildTrapAutopsy(canonExams, coachStats);

    // Best recent score for diploma preview
    const bestEssay = coachStats.essays[0];
    const bestSpeak = coachStats.speaking[0];
    const bestCanon = canonExams[0];
    const bestScore = Math.max(
      bestEssay ? Number(bestEssay.score || 0) : 0,
      bestSpeak ? Number(bestSpeak.score || 0) : 0,
      bestCanon ? Number(bestCanon.pct || bestCanon.score || 0) : 0,
      82
    );
    const meta = LANG_META[langId] || LANG_META.hi;
    const svgCode = generateDiplomaSVG({
      learnerName: learnerNameInput || 'VakYatra Scholar',
      langId,
      level: selectedLevel,
      score: bestScore,
      examTitle: `${meta.name} ${selectedLevel} Canon & Coach Assessment`
    });

    stage.innerHTML = `
      <div style="margin-bottom:14px;">
        <h3 style="margin:0 0 8px;font-size:15px;font-weight:800;">🔬 Canon Exam & Coach Trap Autopsy (${autopsy.totalAttempts} recorded run${autopsy.totalAttempts === 1 ? '' : 's'})</h3>
        ${autopsy.status === 'empty' ? `
          <div style="padding:12px;border-radius:11px;border:1px solid rgba(148,163,184,.3);font-size:13px;opacity:.82;">
            Complete a Canon Mock Exam, Essay Coach run, or Speaking Mock to populate your automated Trap Autopsy.
          </div>
        ` : autopsy.status === 'strong' ? `
          <div style="padding:12px;border-radius:11px;border:1px solid #10b981;background:rgba(16,185,129,.1);font-size:13px;">
            ✅ Zero high-risk exam traps flagged across your recent runs. Ready to step up a CEFR band!
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${autopsy.weaknesses.slice(0, 5).map((w, idx) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:11px 13px;border-radius:11px;border:1px solid rgba(239,68,68,.4);background:rgba(239,68,68,.06);">
                <div>
                  <div style="font-size:13px;font-weight:800;">⚠️ ${esc(w.area)} (${w.avgPct}%)</div>
                  <div style="font-size:12px;opacity:.82;margin-top:2px;">${esc(w.diagnosis)}</div>
                </div>
                <button type="button" data-autopsy-jump="${idx}" style="padding:7px 12px;border-radius:9px;border:none;background:#4f46e5;color:#fff;font-size:11px;font-weight:800;cursor:pointer;">${esc(w.actionLabel)} →</button>
              </div>
            `).join('')}
          </div>
        `}
      </div>

      <div style="border-top:1px solid rgba(148,163,184,.28);padding-top:14px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <h3 style="margin:0;font-size:15px;font-weight:800;">🎓 Downloadable SVG Proficiency Diploma</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input id="vkDipName" type="text" value="${esc(learnerNameInput)}" placeholder="Name on diploma..." style="padding:7px 10px;border-radius:9px;border:1px solid #94a3b8;background:transparent;font-size:12px;" />
            <button type="button" id="vkDipDownload" style="padding:8px 14px;border-radius:9px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;font-size:12px;">⬇ Download SVG Diploma</button>
          </div>
        </div>
        <div id="vkDipPreview" style="border-radius:12px;overflow:hidden;border:1px solid rgba(148,163,184,.35);line-height:0;">
          ${svgCode.replace('width="960" height="640"', 'style="width:100%;height:auto;display:block;"')}
        </div>
      </div>
    `;

    stage.querySelectorAll('[data-autopsy-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = autopsy.weaknesses[Number(btn.getAttribute('data-autopsy-jump'))];
        if (!w) return;
        if (w.actionMod === 'examCoach') { activeTab = w.actionTab || 'essay'; renderModal(); return; }
        closeExamCoach();
        if (window.VakYatraLab) {
          if (w.actionMod === 'activeDrills') window.VakYatraLab.openActiveDrills(w.actionTab || 'dictation');
          else if (w.actionMod === 'unitsConfusables') window.VakYatraLab.openUnitsClinic(w.actionTab || 'traps');
          else if (w.actionMod === 'gradedReaders') window.VakYatraLab.openGradedReaders();
          else if (w.actionMod === 'shadowingCoach') window.VakYatraLab.openShadowingCoach();
        }
      });
    });

    const nameIn = stage.querySelector('#vkDipName');
    nameIn.addEventListener('change', () => {
      learnerNameInput = nameIn.value.trim();
      const st = loadCoachStats();
      st.learnerName = learnerNameInput;
      saveCoachStats(st);
      renderAutopsyDiplomaTab(stage, langId);
    });

    stage.querySelector('#vkDipDownload').addEventListener('click', () => {
      learnerNameInput = nameIn.value.trim();
      const st = loadCoachStats();
      st.learnerName = learnerNameInput;
      const finalSvg = generateDiplomaSVG({
        learnerName: learnerNameInput || 'VakYatra Scholar',
        langId,
        level: selectedLevel,
        score: bestScore,
        examTitle: `${meta.name} ${selectedLevel} Canon & Coach Assessment`
      });
      st.diplomas.unshift({ langId, level: selectedLevel, score: bestScore, ts: Date.now() });
      st.diplomas = st.diplomas.slice(0, 20);
      saveCoachStats(st);
      downloadSvg(finalSvg, `VakYatra_${langId.toUpperCase()}_${selectedLevel}_Diploma.svg`);
      if (typeof window.showToast === 'function') window.showToast('SVG Diploma downloaded!');
    });
  }

  const api = {
    CONNECTOR_BANKS,
    LEVEL_TARGETS,
    countWords,
    detectConnectors,
    gradeEssayHeuristic,
    scoreSpeakingMock,
    buildTrapAutopsy,
    generateDiplomaSVG,
    loadCoachStats,
    openExamCoach,
    closeExamCoach
  };

  window.VakYatraExamCoach = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('examCoach', api);
  }
})();
