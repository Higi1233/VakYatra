/* VakYatra Batch 2: Guided Thematic Units, 9-Language Confusables Clinic & Trap Cloze Lab (v26)
 * Ported from VerbaVia units-confusables.js:
 *  1) 10 Thematic Units auto-mapped to any VakYatra deck with mastery progress + 1-click deck filter
 *  2) 9-Language Confusable Pairs Clinic (retroflex/dental, vowel length, aspiration, false friends)
 *  3) Dedicated Objective-Aware Trap Cloze Lab with post-answer trap autopsy
 */
(function () {
  'use strict';

  const CONFUSABLE_STATS_KEY = 'vk_confusables_v1';
  const UNIT_STATS_KEY = 'vk_units_progress_v1';

  const THEMATIC_UNITS = [
    { id: 'greetings', icon: '👋', title: 'Greetings & Etiquette', level: 'A1', re: /\b(hello|hi|bye|goodbye|thank|sorry|please|welcome|name|meet|excuse|namaste|vanakkam|morning|evening|night|friend|polite|sir|madam)\b/i },
    { id: 'family', icon: '👨‍👩‍👧‍👦', title: 'Family & People', level: 'A1', re: /\b(mother|father|mom|dad|sister|brother|son|daughter|wife|husband|child|baby|family|parent|uncle|aunt|grand|man|woman|boy|girl|person|people|neighbor)\b/i },
    { id: 'food', icon: '🍛', title: 'Food, Drink & Dining', level: 'A1', re: /\b(water|food|eat|drink|milk|tea|coffee|rice|bread|fruit|vegetable|sugar|salt|sweet|spicy|hungry|thirsty|cook|kitchen|meal|breakfast|lunch|dinner|mango|banana|apple)\b/i },
    { id: 'numbers_time', icon: '🕒', title: 'Numbers, Time & Calendar', level: 'A1', re: /\b(one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|day|week|month|year|today|tomorrow|yesterday|now|time|hour|minute|clock|morning|monday|sunday|early|late|always|never)\b/i },
    { id: 'travel', icon: '🚆', title: 'Travel & Directions', level: 'A1', re: /\b(go|come|road|street|train|bus|car|ticket|station|airport|city|village|left|right|straight|near|far|here|there|where|north|south|east|west|map|travel|hotel|market|shop)\b/i },
    { id: 'home', icon: '🏠', title: 'Home & Daily Routine', level: 'A2', re: /\b(house|home|room|door|window|bed|chair|table|sleep|wake|wash|clean|clothes|shirt|shoe|open|close|sit|stand|live|stay|light|key|money|price|buy|sell)\b/i },
    { id: 'work_study', icon: '📚', title: 'Work, Study & Society', level: 'A2', re: /\b(work|job|office|school|college|book|read|write|learn|teach|student|teacher|exam|question|answer|language|word|letter|news|paper|country|government|law|king|court|business)\b/i },
    { id: 'nature', icon: '🌿', title: 'Nature, Weather & Animals', level: 'A2', re: /\b(sun|moon|star|sky|rain|wind|fire|earth|river|sea|ocean|mountain|forest|tree|flower|leaf|animal|bird|dog|cat|cow|horse|tiger|fish|hot|cold|weather|season)\b/i },
    { id: 'body_health', icon: '❤️', title: 'Body, Health & Mind', level: 'A2', re: /\b(head|eye|ear|nose|mouth|hand|leg|foot|heart|body|blood|pain|sick|doctor|medicine|health|happy|sad|angry|fear|love|mind|dream|thought|soul|peace)\b/i },
    { id: 'core_actions', icon: '⚙️', title: 'Core Verbs & Connectors', level: 'A1–A2', re: /\b(do|make|give|take|see|look|hear|listen|speak|say|tell|know|think|want|need|like|can|must|and|but|or|because|if|when|why|how|what|who|very|more|less|all|some)\b/i }
  ];

  const CONFUSABLE_PAIRS = {
    hi: [
      { id: 'hi-1', tag: 'Vowel Length', a: { w: 'दिन', r: 'din', m: 'day' }, b: { w: 'दीन', r: 'dīn', m: 'poor / humble' }, note: 'Short ि (din) = day; long ी (dīn) = humble or distressed.' },
      { id: 'hi-2', tag: 'Vowel Length', a: { w: 'कल', r: 'kal', m: 'yesterday / tomorrow' }, b: { w: 'काल', r: 'kāl', m: 'time / era / tense' }, note: 'Adding the long ā (ा) shifts from calendar day to cosmic time/tense.' },
      { id: 'hi-3', tag: 'Vowel Sound', a: { w: 'और', r: 'aur', m: 'and / more' }, b: { w: 'ओर', r: 'or', m: 'direction / toward' }, note: 'औ (aur) joins clauses; ओ (or) marks direction (उस ओर = in that direction).' },
      { id: 'hi-4', tag: 'Aspiration', a: { w: 'बाग़', r: 'bāġ', m: 'garden' }, b: { w: 'बाघ', r: 'bāgh', m: 'tiger' }, note: 'Nuqta ग़ (velar fricative) = garden; aspirated घ (gh) = tiger.' },
      { id: 'hi-5', tag: 'Aspiration', a: { w: 'पल', r: 'pal', m: 'moment' }, b: { w: 'फल', r: 'phal', m: 'fruit / result' }, note: 'Unaspirated प (p) = moment; aspirated फ (ph) = fruit or outcome.' },
      { id: 'hi-6', tag: 'Vowel Length', a: { w: 'कुल', r: 'kul', m: 'total / lineage' }, b: { w: 'कूल', r: 'kūl', m: 'riverbank' }, note: 'Short ु (kul) = total/family; long ू (kūl) = shore/bank.' },
      { id: 'hi-7', tag: 'Vowel Sound', a: { w: 'शोक', r: 'śok', m: 'grief / sorrow' }, b: { w: 'शौक़', r: 'śauq', m: 'hobby / passion' }, note: 'ओ (śok) = mourning; औ (śauq) = keen interest or hobby.' },
      { id: 'hi-8', tag: 'Vowel Length', a: { w: 'कम', r: 'kam', m: 'less / few' }, b: { w: 'काम', r: 'kām', m: 'work / task' }, note: 'Short a (kam) = little/less; long ā (kām) = work.' }
    ],
    ta: [
      { id: 'ta-1', tag: 'Vowel Length', a: { w: 'கல்', r: 'kal', m: 'stone' }, b: { w: 'கால்', r: 'kāl', m: 'leg / quarter' }, note: 'Short a = stone; long ā (கா) = leg or 1/4.' },
      { id: 'ta-2', tag: 'Vowel Length', a: { w: 'பல்', r: 'pal', m: 'tooth' }, b: { w: 'பால்', r: 'pāl', m: 'milk' }, note: 'Short a (pal) = tooth; long ā (pāl) = milk.' },
      { id: 'ta-3', tag: 'Lateral (ல/ழ)', a: { w: 'அலை', r: 'alai', m: 'wave' }, b: { w: 'அழை', r: 'aḻai', m: 'call / invite' }, note: 'Alveolar ல (l) = wave; retroflex approximant ழ (ḻ) = invite.' },
      { id: 'ta-4', tag: 'Rhotic (ர/ற)', a: { w: 'கரை', r: 'karai', m: 'shore / bank' }, b: { w: 'கறை', r: 'kaṟai', m: 'stain / spot' }, note: 'Soft ர (r) = riverbank/coast; hard ற (ṟ) = stain.' },
      { id: 'ta-5', tag: 'Rhotic (ர/ற)', a: { w: 'மரம்', r: 'maram', m: 'tree' }, b: { w: 'மறம்', r: 'maṟam', m: 'valor / fierceness' }, note: 'Soft ர = tree; hard ற = classical heroic valor.' },
      { id: 'ta-6', tag: 'Lateral (ல/ள)', a: { w: 'வலை', r: 'valai', m: 'net' }, b: { w: 'வளை', r: 'vaḷai', m: 'burrow / bangle' }, note: 'Dental/alveolar ல = fishing net; retroflex ள = hole or bend.' }
    ],
    te: [
      { id: 'te-1', tag: 'Lateral (ల/ళ)', a: { w: 'కల', r: 'kala', m: 'dream' }, b: { w: 'కళ', r: 'kaḷa', m: 'art / radiance' }, note: 'Alveolar ల = dream; retroflex ళ = art or luster.' },
      { id: 'te-2', tag: 'Vowel Length', a: { w: 'నెల', r: 'nela', m: 'month' }, b: { w: 'నేల', r: 'nēla', m: 'earth / ground' }, note: 'Short e (నె) = month; long ē (నే) = land/floor.' },
      { id: 'te-3', tag: 'Consonant Pair', a: { w: 'కవి', r: 'kavi', m: 'poet' }, b: { w: 'కపి', r: 'kapi', m: 'monkey' }, note: 'Single consonant shift వ (v) vs ప (p).' },
      { id: 'te-4', tag: 'Vowel Length', a: { w: 'కలు', r: 'kalu', m: 'stone / toddy' }, b: { w: 'కాలు', r: 'kālu', m: 'leg / burn' }, note: 'Short a vs long ā (కా) changes both root and meaning.' }
    ],
    kn: [
      { id: 'kn-1', tag: 'Lateral (ಲ/ಳ)', a: { w: 'ಕಲೆ', r: 'kale', m: 'art / stain' }, b: { w: 'ಕಳೆ', r: 'kaḷe', m: 'weed / lose / glow' }, note: 'Alveolar ಲ vs retroflex ಳ distinguishes art from losing/weed.' },
      { id: 'kn-2', tag: 'Vowel Contrast', a: { w: 'ಬಲೆ', r: 'bale', m: 'net' }, b: { w: 'ಬೆಲೆ', r: 'bele', m: 'price / value' }, note: 'a (ಬ) = net; e (ಬೆ) = price.' },
      { id: 'kn-3', tag: 'Vowel Length', a: { w: 'ಕಲ್ಲು', r: 'kallu', m: 'stone' }, b: { w: 'ಕಾಲು', r: 'kālu', m: 'leg / quarter' }, note: 'Geminate short vowel vs long vowel + single consonant.' },
      { id: 'kn-4', tag: 'Vowel Length', a: { w: 'ಹಲ್ಲು', r: 'hallu', m: 'tooth' }, b: { w: 'ಹಾಲು', r: 'hālu', m: 'milk' }, note: 'Double ಲ್ಲು = tooth; long ಹಾ + single ಲು = milk.' }
    ],
    ml: [
      { id: 'ml-1', tag: 'Rhotic (ര/റ)', a: { w: 'കര', r: 'kara', m: 'shore / land' }, b: { w: 'കറ', r: 'kaṟa', m: 'stain / sap' }, note: 'Soft ര = shore; hard റ = stain.' },
      { id: 'ml-2', tag: 'Lateral (ല/ള)', a: { w: 'വല', r: 'vala', m: 'net' }, b: { w: 'വള', r: 'vaḷa', m: 'bangle' }, note: 'Alveolar ല = net; retroflex ള = bangle.' },
      { id: 'ml-3', tag: 'Vowel Length', a: { w: 'കല്ല്', r: 'kallu', m: 'stone' }, b: { w: 'കാൽ', r: 'kāl', m: 'leg / quarter' }, note: 'Geminate short vowel vs long ā.' },
      { id: 'ml-4', tag: 'Retroflex Pair', a: { w: 'പഴം', r: 'paḻam', m: 'ripe fruit' }, b: { w: 'പടം', r: 'paṭam', m: 'picture / movie' }, note: 'ഴ (ḻ) = fruit; ട (ṭ) = picture.' }
    ],
    sa: [
      { id: 'sa-1', tag: 'Vowel Contrast', a: { w: 'अनलः', r: 'analaḥ', m: 'fire' }, b: { w: 'अनिलः', r: 'anilaḥ', m: 'wind' }, note: 'Classic kāvya trap: an-a-la = fire; an-i-la = wind.' },
      { id: 'sa-2', tag: 'Vowel Length', a: { w: 'प्रसादः', r: 'prasādaḥ', m: 'grace / clarity' }, b: { w: 'प्रासादः', r: 'prāsādaḥ', m: 'palace / temple' }, note: 'Short pra = grace/serenity; long prā = palatial edifice.' },
      { id: 'sa-3', tag: 'Sibilant (श/स)', a: { w: 'शूरः', r: 'śūraḥ', m: 'hero / warrior' }, b: { w: 'सूरः', r: 'sūraḥ', m: 'sun / wise man' }, note: 'Palatal श (ś) = hero; dental स (s) = sun.' },
      { id: 'sa-4', tag: 'Sibilant (स/श)', a: { w: 'अंसः', r: 'aṃsaḥ', m: 'shoulder' }, b: { w: 'अंशः', r: 'aṃśaḥ', m: 'part / share' }, note: 'Dental स = shoulder; palatal श = portion/fraction.' },
      { id: 'sa-5', tag: 'Vowel Length', a: { w: 'तरणिः', r: 'taraṇiḥ', m: 'sun' }, b: { w: 'तरणी', r: 'taraṇī', m: 'boat' }, note: 'Short final i = sun; long final ī = boat/raft.' },
      { id: 'sa-6', tag: 'Vowel Length', a: { w: 'दिनम्', r: 'dinam', m: 'day' }, b: { w: 'दीनः', r: 'dīnaḥ', m: 'afflicted / poor' }, note: 'Short i = day; long ī = distressed.' }
    ],
    bn: [
      { id: 'bn-1', tag: 'Vowel Length', a: { w: 'দিন', r: 'din', m: 'day' }, b: { w: 'দীন', r: 'dīn', m: 'poor / humble' }, note: 'Hrasva-i (ি) = day; dirgha-i (ী) = poor.' },
      { id: 'bn-2', tag: 'Sibilant (শ/স)', a: { w: 'শব', r: 'śab', m: 'corpse' }, b: { w: 'সব', r: 'sab', m: 'all / everything' }, note: 'Talabya শ = corpse; dantya স = all.' },
      { id: 'bn-3', tag: 'Vowel Length', a: { w: 'জল', r: 'jal', m: 'water' }, b: { w: 'জাল', r: 'jāl', m: 'net / counterfeit' }, note: 'Short a = water; long ā (া) = net or fake.' },
      { id: 'bn-4', tag: 'Vowel Length', a: { w: 'কুল', r: 'kul', m: 'lineage / plum' }, b: { w: 'কূল', r: 'kūl', m: 'riverbank' }, note: 'Short u = clan/jujube; long ū = shore.' }
    ],
    mr: [
      { id: 'mr-1', tag: 'Lateral (ल/ळ)', a: { w: 'काल', r: 'kāl', m: 'yesterday' }, b: { w: 'काळ', r: 'kāḷ', m: 'time / era' }, note: 'Alveolar ल = yesterday; retroflex ळ = era/tense.' },
      { id: 'mr-2', tag: 'Aspiration', a: { w: 'पाट', r: 'pāṭ', m: 'low stool / canal' }, b: { w: 'पाठ', r: 'pāṭh', m: 'back / lesson' }, note: 'Unaspirated ट = stool/channel; aspirated ठ = back/chapter.' },
      { id: 'mr-3', tag: 'Vowel Length', a: { w: 'मन', r: 'man', m: 'mind' }, b: { w: 'मान', r: 'mān', m: 'neck / respect' }, note: 'Short a = mind; long ā = neck or honor.' },
      { id: 'mr-4', tag: 'Aspiration', a: { w: 'बाग', r: 'bāg', m: 'garden' }, b: { w: 'वाघ', r: 'vāgh', m: 'tiger' }, note: 'ब + ग (garden) vs व + घ (tiger).' }
    ],
    ur: [
      { id: 'ur-1', tag: 'Ayn vs Alif', a: { w: 'عام', r: 'ām', m: 'common / public' }, b: { w: 'آم', r: 'ām', m: 'mango' }, note: 'ع (ayn) = ordinary/general; آ (alif madd) = mango.' },
      { id: 'ur-2', tag: 'Sibilant (ص/س)', a: { w: 'صدا', r: 'sadā', m: 'voice / call' }, b: { w: 'سدا', r: 'sadā', m: 'always' }, note: 'ص (suād) = echo/call; س (sīn) = forever/always.' },
      { id: 'ur-3', tag: 'Ayn vs Alif', a: { w: 'عرض', r: 'arz', m: 'request / width' }, b: { w: 'ارض', r: 'arz', m: 'earth / land' }, note: 'ع = petition/breadth; ا = earth.' },
      { id: 'ur-4', tag: 'Uvular vs Velar', a: { w: 'قصر', r: 'qasr', m: 'palace' }, b: { w: 'کسر', r: 'kasar', m: 'shortfall / defect' }, note: 'ق + ص = palace; ک + س = deficit.' }
    ]
  };

  let activeTab = 'units';
  let activeUnitFilter = null; // unitId or null
  let confQuiz = null;
  let trapDrill = null;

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

  function getLangId() {
    const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    return st.langId || 'hi';
  }

  function getRawDeck() {
    try {
      if (typeof window.getFilteredVocab === 'function') {
        // Temporarily bypass unit filter when computing unit buckets
        const saved = activeUnitFilter;
        activeUnitFilter = null;
        const list = window.getFilteredVocab() || [];
        activeUnitFilter = saved;
        return list;
      }
    } catch {}
    return [];
  }

  function isCardMastered(card) {
    try {
      if (typeof window.isVkCardMastered === 'function') return Boolean(window.isVkCardMastered(card.id));
      const srs = (typeof srsStore !== 'undefined' && srsStore) ? srsStore : (window.srsStore || {});
      const rec = srs[card.id];
      return Array.isArray(rec) && (Number(rec[2] || 0) >= 3 || Number(rec[1] || 0) >= 7);
    } catch { return false; }
  }

  function loadConfStats() {
    try { return JSON.parse(localStorage.getItem(CONFUSABLE_STATS_KEY) || '{}') || {}; } catch { return {}; }
  }

  function saveConfStats(st) {
    try { localStorage.setItem(CONFUSABLE_STATS_KEY, JSON.stringify(st)); } catch {}
    try { if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync(); } catch {}
  }

  // ---- Pure Unit Matching & Filter Composition (tested in VM) ----
  function matchCardToUnit(card) {
    if (!card) return null;
    const hay = `${card.meaning || ''} ${card.topic || ''} ${card.category || ''} ${card.pos || ''}`;
    for (const u of THEMATIC_UNITS) {
      if (u.re.test(hay)) return u.id;
    }
    return null;
  }

  function buildUnitBuckets(deck) {
    const map = new Map(THEMATIC_UNITS.map((u) => [u.id, { ...u, cards: [], mastered: 0 }]));
    (Array.isArray(deck) ? deck : []).forEach((c) => {
      const uid = matchCardToUnit(c);
      if (uid && map.has(uid)) {
        const b = map.get(uid);
        b.cards.push(c);
        if (isCardMastered(c)) b.mastered++;
      }
    });
    return Array.from(map.values()).map((b) => ({
      ...b,
      pct: b.cards.length ? Math.round((b.mastered / b.cards.length) * 100) : 0
    }));
  }

  function installUnitFilterWrapper() {
    if (typeof window === 'undefined' || typeof window.getFilteredVocab !== 'function') return;
    if (window.getFilteredVocab._vkUnitWrapped) return;
    const orig = window.getFilteredVocab;
    const wrapped = function (...args) {
      const list = orig.apply(this, args) || [];
      if (!activeUnitFilter) return list;
      return list.filter((c) => matchCardToUnit(c) === activeUnitFilter);
    };
    wrapped._vkUnitWrapped = true;
    window.getFilteredVocab = wrapped;
  }

  function setActiveUnitFilter(unitId) {
    installUnitFilterWrapper();
    activeUnitFilter = unitId || null;
    try {
      const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
      st.setIndex = 0;
      st.cardIndexInSet = 0;
      st.listPage = 0;
      st.vocabFlipped = false;
      if (typeof window.renderVocabResultsOnly === 'function') window.renderVocabResultsOnly();
      else if (typeof window.renderWorkspace === 'function') window.renderWorkspace();
    } catch {}
    syncUnitChipOnHud();
    return activeUnitFilter;
  }

  function getActiveUnitFilter() { return activeUnitFilter; }

  function syncUnitChipOnHud() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('vkRecallHudBar');
    if (!bar) return;
    let chip = document.getElementById('vkActiveUnitChip');
    if (!activeUnitFilter) {
      if (chip) chip.remove();
      return;
    }
    const u = THEMATIC_UNITS.find((x) => x.id === activeUnitFilter);
    if (!chip) {
      chip = document.createElement('button');
      chip.type = 'button';
      chip.id = 'vkActiveUnitChip';
      chip.className = 'vk-pill-btn vk-pill-primary';
      chip.addEventListener('click', () => setActiveUnitFilter(null));
      bar.appendChild(chip);
    }
    chip.textContent = `${u ? u.icon : '🧭'} Unit: ${u ? u.title : activeUnitFilter} ✕`;
  }

  function getConfusablesForLang(langId) {
    return CONFUSABLE_PAIRS[langId] || CONFUSABLE_PAIRS.hi;
  }

  // ---- Modal & UI Rendering ----
  function ensureModal() {
    let bd = document.getElementById('vkUnitsClinicModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkUnitsClinicModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'Guided Units & Confusables Clinic');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkUnitsClinicBody"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeUnitsClinic(); });
    document.body.appendChild(bd);
    return bd;
  }

  function closeUnitsClinic() {
    const bd = document.getElementById('vkUnitsClinicModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkUnitsClinicModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function openUnitsClinic(tab) {
    if (typeof document === 'undefined') return;
    activeTab = ['units', 'confusables', 'traps'].includes(tab) ? tab : 'units';
    confQuiz = null;
    trapDrill = null;
    const bd = ensureModal();
    renderModal();
    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkUnitsClinicModal', bd, { lockScroll: true, onEscape: closeUnitsClinic });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function renderModal() {
    const root = document.getElementById('vkUnitsClinicBody');
    if (!root) return;
    const langId = getLangId();
    const tabBtn = (id, label) => {
      const on = activeTab === id;
      return `<button type="button" data-uc-tab="${id}" style="padding:7px 13px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${on ? '#0f766e' : '#cbd5e1'};background:${on ? '#0f766e' : 'transparent'};color:${on ? '#fff' : 'inherit'};">${label}</button>`;
    };

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,.28);padding-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;font-weight:800;">🧭 Guided Units & Confusables Clinic</h2>
          <div style="font-size:11px;opacity:.75;margin-top:2px;">Lang: <b>${esc(langId.toUpperCase())}</b> · Thematic deck routing, minimal-pair clinic & objective-aware trap cloze</div>
        </div>
        <button type="button" id="vkUcClose" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 14px;">
        ${tabBtn('units', '🧭 Thematic Units')}
        ${tabBtn('confusables', '⚖️ Confusable Pairs')}
        ${tabBtn('traps', '🎯 Trap Cloze Lab')}
      </div>
      <div id="vkUcStage"></div>
    `;

    root.querySelector('#vkUcClose').addEventListener('click', closeUnitsClinic);
    root.querySelectorAll('[data-uc-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.getAttribute('data-uc-tab');
        confQuiz = null;
        trapDrill = null;
        renderModal();
      });
    });

    const stage = root.querySelector('#vkUcStage');
    if (activeTab === 'units') renderUnitsTab(stage);
    else if (activeTab === 'confusables') renderConfusablesTab(stage);
    else renderTrapClozeTab(stage);
  }

  function renderUnitsTab(stage) {
    const deck = getRawDeck();
    const buckets = buildUnitBuckets(deck);
    const totalMatched = buckets.reduce((s, b) => s + b.cards.length, 0);

    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;font-size:12px;opacity:.82;">
        <span>Mapped <b>${totalMatched}</b> cards from your current deck into 10 guided units.</span>
        ${activeUnitFilter ? `<button type="button" id="vkClearUnitBtn" style="padding:5px 10px;border-radius:8px;border:1px solid #ef4444;color:#ef4444;background:transparent;font-weight:800;cursor:pointer;">Clear Active Unit Filter</button>` : ''}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:10px;">
        ${buckets.map((b) => {
          const isOn = activeUnitFilter === b.id;
          return `
            <div style="padding:12px;border-radius:13px;border:1px solid ${isOn ? '#0f766e' : 'rgba(148,163,184,.32)'};background:${isOn ? 'rgba(15,118,110,.09)' : 'transparent'};display:flex;flex-direction:column;gap:7px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:800;font-size:14px;">${b.icon} ${esc(b.title)}</span>
                <span style="font-size:10px;font-weight:800;padding:2px 6px;border-radius:99px;background:rgba(99,102,241,.14);">${esc(b.level)}</span>
              </div>
              <div style="font-size:12px;opacity:.78;">${b.mastered} / ${b.cards.length} mastered (${b.pct}%)</div>
              <div style="height:6px;border-radius:99px;background:rgba(148,163,184,.22);overflow:hidden;">
                <div style="height:100%;width:${b.pct}%;background:#0f766e;"></div>
              </div>
              <div style="display:flex;gap:6px;margin-top:4px;">
                <button type="button" data-filter-unit="${esc(b.id)}" ${b.cards.length ? '' : 'disabled'} style="flex:1;padding:6px 8px;border-radius:8px;border:none;background:${b.cards.length ? '#0f766e' : '#94a3b8'};color:#fff;font-size:11px;font-weight:800;cursor:${b.cards.length ? 'pointer' : 'not-allowed'};">${isOn ? '✓ Filtering' : 'Study Unit'}</button>
                <button type="button" data-drill-unit="${esc(b.id)}" ${b.cards.length >= 2 ? '' : 'disabled'} style="padding:6px 9px;border-radius:8px;border:1px solid #6366f1;background:transparent;font-size:11px;font-weight:800;cursor:${b.cards.length >= 2 ? 'pointer' : 'not-allowed'};">🎯 Drill</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    const clr = stage.querySelector('#vkClearUnitBtn');
    if (clr) clr.addEventListener('click', () => { setActiveUnitFilter(null); renderUnitsTab(stage); });
    stage.querySelectorAll('[data-filter-unit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-filter-unit');
        setActiveUnitFilter(activeUnitFilter === uid ? null : uid);
        closeUnitsClinic();
        if (typeof window.showToast === 'function') {
          window.showToast(activeUnitFilter ? `Filtered deck to unit: ${uid}` : 'Unit filter cleared');
        }
      });
    });
    stage.querySelectorAll('[data-drill-unit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const uid = btn.getAttribute('data-drill-unit');
        const bucket = buckets.find((x) => x.id === uid);
        if (bucket && bucket.cards.length) {
          activeTab = 'traps';
          trapDrill = { cards: shuffle(bucket.cards).slice(0, 10), idx: 0, score: 0, answered: 0, picked: null, currentQ: null, unitLabel: bucket.title };
          renderModal();
        }
      });
    });
  }

  function renderConfusablesTab(stage) {
    const langId = getLangId();
    const pairs = getConfusablesForLang(langId);
    const stats = loadConfStats();

    if (confQuiz) {
      if (confQuiz.idx >= confQuiz.items.length) {
        const pct = Math.round((confQuiz.score / confQuiz.items.length) * 100);
        stage.innerHTML = `
          <div style="text-align:center;padding:22px;border-radius:14px;border:1px solid #10b981;background:rgba(16,185,129,.08);">
            <h3 style="margin:0;font-size:20px;font-weight:900;">⚖️ Confusables Sprint Complete: ${confQuiz.score} / ${confQuiz.items.length} (${pct}%)</h3>
            <div style="display:flex;gap:8px;justify-content:center;margin-top:14px;">
              <button type="button" id="vkConfRetry" style="padding:9px 18px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">↻ Drill Again</button>
              <button type="button" id="vkConfBack" style="padding:9px 16px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;font-weight:700;cursor:pointer;">← Pair Sheet</button>
            </div>
          </div>
        `;
        stage.querySelector('#vkConfRetry').addEventListener('click', () => startConfusableQuiz(pairs, stage));
        stage.querySelector('#vkConfBack').addEventListener('click', () => { confQuiz = null; renderConfusablesTab(stage); });
        return;
      }

      const q = confQuiz.items[confQuiz.idx];
      const opts = q.order;
      stage.innerHTML = `
        <div style="padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,.32);">
          <div style="display:flex;justify-content:space-between;font-size:12px;opacity:.76;margin-bottom:8px;">
            <span>Pair ${confQuiz.idx + 1} / ${confQuiz.items.length} · Trap: <b>${esc(q.pair.tag)}</b></span>
            <span>Score: ${confQuiz.score}</span>
          </div>
          <div style="font-size:16px;font-weight:800;margin-bottom:14px;">Which word means: <span style="color:#0d9488;">"${esc(q.target.m)}"</span>?</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            ${opts.map((opt) => {
              let st = 'border:1px solid #94a3b8;background:transparent;';
              if (confQuiz.picked) {
                if (opt.w === q.target.w) st = 'border:2px solid #10b981;background:rgba(16,185,129,.15);';
                else if (opt.w === confQuiz.picked) st = 'border:2px solid #ef4444;background:rgba(239,68,68,.15);';
              }
              return `<button type="button" data-conf-pick="${esc(opt.w)}" ${confQuiz.picked ? 'disabled' : ''} style="padding:16px 10px;border-radius:12px;cursor:pointer;text-align:center;${st}">
                <div style="font-size:24px;font-weight:900;">${esc(opt.w)}</div>
                <div style="font-size:12px;opacity:.76;margin-top:4px;">${esc(opt.r)}</div>
              </button>`;
            }).join('')}
          </div>
          ${confQuiz.picked ? `
            <div style="margin-top:12px;padding:11px;border-radius:10px;background:rgba(99,102,241,.08);font-size:13px;">
              <div><b>${confQuiz.picked === q.target.w ? '✅ Sharp ear!' : '❌ Confusable trap!'}</b> ${esc(q.pair.note)}</div>
              <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
                <button type="button" id="vkConfHearA" style="padding:6px 10px;border-radius:8px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-size:12px;">🔊 ${esc(q.pair.a.w)}</button>
                <button type="button" id="vkConfHearB" style="padding:6px 10px;border-radius:8px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-size:12px;">🔊 ${esc(q.pair.b.w)}</button>
                <button type="button" id="vkConfNext" style="margin-left:auto;padding:7px 16px;border-radius:9px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">Next Pair →</button>
              </div>
            </div>
          ` : ''}
        </div>
      `;

      stage.querySelectorAll('[data-conf-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          const pick = b.getAttribute('data-conf-pick');
          confQuiz.picked = pick;
          const ok = pick === q.target.w;
          if (ok) confQuiz.score++;
          const cs = loadConfStats();
          const rec = cs[q.pair.id] || { seen: 0, correct: 0 };
          rec.seen++;
          if (ok) rec.correct++;
          cs[q.pair.id] = rec;
          saveConfStats(cs);
          renderConfusablesTab(stage);
        });
      });
      const ha = stage.querySelector('#vkConfHearA');
      if (ha) ha.addEventListener('click', () => window.speakText && window.speakText(q.pair.a.w));
      const hb = stage.querySelector('#vkConfHearB');
      if (hb) hb.addEventListener('click', () => window.speakText && window.speakText(q.pair.b.w));
      const nx = stage.querySelector('#vkConfNext');
      if (nx) nx.addEventListener('click', () => { confQuiz.idx++; confQuiz.picked = null; renderConfusablesTab(stage); });
      return;
    }

    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <div style="font-size:12px;opacity:.8;"><b>${pairs.length}</b> high-trap minimal pairs for <b>${esc(langId.toUpperCase())}</b>. Compare side-by-side or launch the drill.</div>
        <button type="button" id="vkStartConfQuiz" style="padding:8px 16px;border-radius:10px;border:none;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;font-size:12px;">▶ Start Minimal-Pair Quiz</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:9px;">
        ${pairs.map((p) => {
          const st = stats[p.id];
          const badge = st && st.seen ? `${Math.round((st.correct / st.seen) * 100)}% (${st.correct}/${st.seen})` : p.tag;
          return `
            <div style="padding:12px;border-radius:12px;border:1px solid rgba(148,163,184,.3);">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <button type="button" data-say="${esc(p.a.w)}" style="padding:4px 9px;border-radius:8px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:800;font-size:15px;">🔊 ${esc(p.a.w)} <span style="font-size:12px;font-weight:500;opacity:.76;">(${esc(p.a.r)}: ${esc(p.a.m)})</span></button>
                  <span style="font-weight:900;opacity:.5;">vs</span>
                  <button type="button" data-say="${esc(p.b.w)}" style="padding:4px 9px;border-radius:8px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:800;font-size:15px;">🔊 ${esc(p.b.w)} <span style="font-size:12px;font-weight:500;opacity:.76;">(${esc(p.b.r)}: ${esc(p.b.m)})</span></button>
                </div>
                <span style="font-size:10px;font-weight:800;padding:3px 8px;border-radius:99px;background:rgba(245,158,11,.16);">${esc(badge)}</span>
              </div>
              <div style="font-size:12px;opacity:.78;margin-top:6px;">💡 ${esc(p.note)}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    stage.querySelector('#vkStartConfQuiz').addEventListener('click', () => startConfusableQuiz(pairs, stage));
    stage.querySelectorAll('[data-say]').forEach((b) => {
      b.addEventListener('click', () => window.speakText && window.speakText(b.getAttribute('data-say')));
    });
  }

  function startConfusableQuiz(pairs, stage) {
    const items = shuffle(pairs).map((pair) => {
      const target = Math.random() < 0.5 ? pair.a : pair.b;
      const order = Math.random() < 0.5 ? [pair.a, pair.b] : [pair.b, pair.a];
      return { pair, target, order };
    });
    confQuiz = { items, idx: 0, score: 0, picked: null };
    renderConfusablesTab(stage);
  }

  function renderTrapClozeTab(stage) {
    const deck = getRawDeck();
    const langId = getLangId();
    if (!deck.length) {
      stage.innerHTML = `<p style="font-size:13px;opacity:.8;">Open a vocabulary deck first to launch the Objective-Aware Trap Cloze Lab.</p>`;
      return;
    }
    if (!trapDrill) {
      const withEx = deck.filter((c) => c && String(c.example || '').trim().length > 0);
      const pool = withEx.length >= 4 ? withEx : deck;
      trapDrill = { cards: shuffle(pool).slice(0, 10), idx: 0, score: 0, answered: 0, picked: null, currentQ: null, unitLabel: '' };
    }
    if (trapDrill.idx >= trapDrill.cards.length) {
      const pct = trapDrill.answered ? Math.round((trapDrill.score / trapDrill.answered) * 100) : 0;
      stage.innerHTML = `
        <div style="text-align:center;padding:22px;border-radius:14px;border:1px solid #10b981;background:rgba(16,185,129,.08);">
          <h3 style="margin:0;font-size:20px;font-weight:900;">🎯 Trap Cloze Complete: ${trapDrill.score} / ${trapDrill.answered} (${pct}%)</h3>
          <button type="button" id="vkTrapRestart" style="margin-top:14px;padding:9px 18px;border-radius:10px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">↻ Run Another 10 Traps</button>
        </div>
      `;
      stage.querySelector('#vkTrapRestart').addEventListener('click', () => { trapDrill = null; renderTrapClozeTab(stage); });
      return;
    }

    if (!trapDrill.currentQ) {
      const card = trapDrill.cards[trapDrill.idx];
      trapDrill.currentQ = window.VakYatraClozeTraps
        ? window.VakYatraClozeTraps.buildClozeQuestion(card, deck, langId)
        : null;
    }
    const q = trapDrill.currentQ;
    if (!q) {
      stage.innerHTML = `<p style="font-size:13px;opacity:.8;">Trap Cloze Engine unavailable.</p>`;
      return;
    }

    stage.innerHTML = `
      <div style="padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,.32);">
        <div style="display:flex;justify-content:space-between;font-size:12px;opacity:.76;margin-bottom:8px;">
          <span>${trapDrill.unitLabel ? `Unit: ${esc(trapDrill.unitLabel)} · ` : ''}Question ${trapDrill.idx + 1} / ${trapDrill.cards.length}</span>
          <span>Objective: <b>${esc(q.objective)}</b></span>
        </div>
        <div style="padding:14px;border-radius:12px;background:rgba(99,102,241,.07);font-size:17px;font-weight:800;line-height:1.5;margin-bottom:10px;">
          ${esc(q.prompt)}
        </div>
        ${q.hint ? `<div style="font-size:12px;opacity:.76;margin-bottom:12px;">💡 ${esc(q.hint)}</div>` : ''}
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;">
          ${q.options.map((opt) => {
            let st = 'border:1px solid #94a3b8;background:transparent;';
            if (trapDrill.picked !== null) {
              if (opt.isCorrect) st = 'border:2px solid #10b981;background:rgba(16,185,129,.15);';
              else if (opt.text === trapDrill.picked) st = 'border:2px solid #ef4444;background:rgba(239,68,68,.15);';
            }
            return `<button type="button" data-trap-opt="${esc(opt.text)}" ${trapDrill.picked !== null ? 'disabled' : ''} style="padding:12px;border-radius:11px;font-size:15px;font-weight:800;cursor:pointer;text-align:left;${st}">
              <div>${esc(opt.text)}</div>
              ${trapDrill.picked !== null ? `<div style="font-size:11px;font-weight:600;opacity:.76;margin-top:3px;">${esc(opt.reason || opt.trapType || '')}</div>` : ''}
            </button>`;
          }).join('')}
        </div>
        ${trapDrill.picked !== null ? `
          <div style="margin-top:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:13px;font-weight:800;">${trapDrill.picked === q.answer ? '✅ Beat the trap!' : `❌ Trap caught you — Answer: ${esc(q.answer)}`}</span>
            <button type="button" id="vkTrapNext" style="padding:8px 16px;border-radius:9px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;">Next →</button>
          </div>
        ` : ''}
      </div>
    `;

    stage.querySelectorAll('[data-trap-opt]').forEach((b) => {
      b.addEventListener('click', () => {
        const val = b.getAttribute('data-trap-opt');
        trapDrill.picked = val;
        trapDrill.answered++;
        if (val === q.answer) trapDrill.score++;
        renderTrapClozeTab(stage);
      });
    });
    const nx = stage.querySelector('#vkTrapNext');
    if (nx) {
      nx.addEventListener('click', () => {
        trapDrill.idx++;
        trapDrill.picked = null;
        trapDrill.currentQ = null;
        renderTrapClozeTab(stage);
      });
    }
  }

  const api = {
    THEMATIC_UNITS,
    CONFUSABLE_PAIRS,
    matchCardToUnit,
    buildUnitBuckets,
    getConfusablesForLang,
    installUnitFilterWrapper,
    setActiveUnitFilter,
    getActiveUnitFilter,
    openUnitsClinic,
    closeUnitsClinic
  };

  window.VakYatraUnitsClinic = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('unitsConfusables', api);
  }
  if (window.VakYatraUnified && typeof window.VakYatraUnified.registerCallback === 'function') {
    window.VakYatraUnified.registerCallback(syncUnitChipOnHud);
  }
  installUnitFilterWrapper();
})();
