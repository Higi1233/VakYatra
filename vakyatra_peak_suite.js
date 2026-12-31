/* =========================================================================
 * VakYatra Peak Suite (v2.0 — Sastrasvam HUD + 3-Mode Ambient Bar + Live AI)
 * ========================================================================= */
(() => {
  const PREFS_KEY = "vakyatra_peak_prefs_v2";
  const AI_EX_KEY = "vakyatra_ai_examples_v1";
  const DEFAULT_PREFS = {
    studyOrder: "cefr",
    hideBackDetails: true,
    barMode: "weak",       // weak | classics | cognates
    barPaused: false,
    barHidden: false
  };

  let prefs = (() => {
    try { return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(PREFS_KEY) || "null") || {}) }; }
    catch { return { ...DEFAULT_PREFS }; }
  })();
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {} }

  function loadAiExamples() {
    try { return JSON.parse(localStorage.getItem(AI_EX_KEY) || "{}") || {}; }
    catch { return {}; }
  }
  function saveAiExample(cardId, payload) {
    try {
      const m = loadAiExamples();
      m[cardId] = payload;
      const keys = Object.keys(m);
      if (keys.length > 600) delete m[keys[0]];
      localStorage.setItem(AI_EX_KEY, JSON.stringify(m));
    } catch {}
  }

  /* -------------------- Language-Specific Classical Lines & Cognate Bridges -------------------- */
  const NATIVE_CLASSICS = {
    hi: [
      { line: "काल्ह करै सो आज कर, आज करै सो अब।", rom: "kālha karai so āj kar, āj karai so ab", en: "Do today what you leave for tomorrow; do right now what you leave for today.", src: "Sant Kabir" },
      { line: "ऐसी बानी बोलिए, मन का आपा खोय।", rom: "aisī bānī boliye, man kā āpā khoy", en: "Speak such gentle words that ego melts and hearts are cooled.", src: "Sant Kabir" },
      { line: "परहित सरिस धर्म नहिं भाई।", rom: "parahit saris dharma nahĩ bhāī", en: "There is no dharma equal to the welfare of others.", src: "Tulsidas" },
      { line: "रहिमन धागा प्रेम का, मत तोड़ो चटकाय।", rom: "rahiman dhāgā prem kā, mat toṛo caṭkāy", en: "Never snap the delicate thread of affection in haste.", src: "Rahim" }
    ],
    ur: [
      { line: "ہزاروں خواہشیں ایسی کہ ہر خواہش پہ دم نکلے", rom: "hazāroṅ ḵẖvāhisheṅ aisī ki har ḵẖvāhish pe dam nikle", en: "A thousand desires, each one worth giving one's breath for.", src: "Mirza Ghalib" },
      { line: "خودی کو کر بلند اتنا کہ ہر تقدیر سے پہلے", rom: "ḵẖudī ko kar buland itnā ki har taqdīr se pahle", en: "Elevate your selfhood so high that destiny itself asks your will.", src: "Allama Iqbal" },
      { line: "دلِ ناداں تجھے ہوا کیا ہے", rom: "dil-e-nādāṅ tujhe huā kyā hai", en: "O naive heart, what has come over you?", src: "Mirza Ghalib" },
      { line: "بات کرنی مجھے مشکل کبھی ایسی تو نہ تھی", rom: "bāt karnī mujhe mushkil kabhī aisī to na thī", en: "Speaking my heart was never this difficult before.", src: "Bahadur Shah Zafar" }
    ],
    ta: [
      { line: "கற்க கசடறக் கற்பவை கற்றபின் நிற்க அதற்குத் தக.", rom: "kaṟka kacaṭaṟak kaṟpavai kaṟṟapiṉ niṟka ataṟkut taka", en: "Learn flawlessly what is worthy, and then live true to what you learned.", src: "Thirukkural 391" },
      { line: "யாதும் ஊரே யாவரும் கேளிர்.", rom: "yātum ūrē yāvarum kēḷir", en: "Every town is our hometown; all people are our kin.", src: "Purananuru 192" },
      { line: "அன்பின் வழியது உயிர்நிலை.", rom: "aṉpiṉ vaḻiyatu uyirnilai", en: "A living soul is known by the path of love.", src: "Thirukkural 80" },
      { line: "தீயினால் சுட்டபுண் உள்ளாறும் ஆறாதே நாவினால் சுட்ட வடு.", rom: "tīyiṉāl cuṭṭapuṇ uḷḷāṟum āṟātē nāviṉāl cuṭṭa vaṭu", en: "A wound from fire heals within; a scar burned by harsh speech never fades.", src: "Thirukkural 129" }
    ],
    te: [
      { line: "ఎందరో మహానుభావులు, అందరికీ వందనములు.", rom: "endarō mahānubhāvulu, andarikī vandanamulu", en: "Countless are the noble souls; my salutations to all of them.", src: "Saint Tyagaraja" },
      { line: "బ్రహ్మమొక్కటే పరబ్రహ్మమొక్కటే.", rom: "brahmamokkaṭē parabrahmamokkaṭē", en: "The Supreme Reality is one alone across all beings.", src: "Annamacharya" },
      { line: "ఉప్పు కప్పురంబు నొక్క పోలికనుండు.", rom: "uppu kappurambu nokka pōlikanuṇḍu", en: "Salt and camphor look identical, yet their essence is worlds apart.", src: "Vemana Satakam" },
      { line: "తల్లిదండ్రులపై దయలేని పుత్రుండు పుట్టనేమి వాడు గిట్టనేమి.", rom: "tallidaṇḍrulapai dayalēni putruṇḍu puṭṭanēmi...", en: "Compassion and gratitude are the true measure of a life.", src: "Sumati Satakam" }
    ],
    kn: [
      { line: "ಕೆರೆಯ ನೀರನು ಕೆರೆಗೆ ಚೆಲ್ಲಿ ವರವ ಪಡೆದವರಂತೆ.", rom: "kereya nīranu kerege celli varava paḍedavarante", en: "Like pouring water from the lake back into the lake and receiving grace.", src: "Purandara Dasa" },
      { line: "ಕುಲ ಕುಲ ಕುಲವೆಂದು ಹೊಡೆದಾಡದಿರಿ.", rom: "kula kula kulavendu hoḍedāḍadiri", en: "Do not quarrel and divide yourselves in the name of lineage.", src: "Kanaka Dasa" },
      { line: "ಕಾಯಕವೇ ಕೈಲಾಸ.", rom: "kāyakavē kailāsa", en: "Honest, dedicated work itself is heaven.", src: "Basavanna" },
      { line: "ಇವನಾರವ ಎನದಿರಯ್ಯಾ, ಇವ ನಮ್ಮವ ಎನಿಸಯ್ಯಾ.", rom: "ivanārava enadirayyā, iva nammava enisayyā", en: "Let me never ask 'whose is he?'—let me say 'he is ours.'", src: "Basavanna" }
    ],
    ml: [
      { line: "ഇന്നലെയോളമെന്തെന്നറിഞ്ഞീല, ഇനി നാളെയുമെന്തെന്നറിഞ്ഞീല.", rom: "innaleyōḷamentennaṟiññīla, ini nāḷeyumentennaṟiññīla", en: "We knew not what came before yesterday, nor what tomorrow holds.", src: "Poonthanam · Jnanappana" },
      { line: "വിദ്യാധനം സർവ്വധനാൽ പ്രധാനം.", rom: "vidyādhanaṁ sarvvadhanāl pradhānaṁ", en: "The wealth of knowledge stands supreme above every other treasure.", src: "Malayalam Subhashitam" },
      { line: "ദീപസ്തംഭം മഹാശ്ചര്യം, നമുക്കും കിട്ടണം പണം.", rom: "dīpastambhaṁ mahāścaryaṁ, namukkuṁ kiṭṭaṇaṁ paṇaṁ", en: "The lamp-pillar is wondrous indeed—yet practical life still demands our wage!", src: "Kunchan Nambiar" },
      { line: "ഒരുമയുണ്ടെങ്കിൽ ഉലക്കമേലും കിടക്കാം.", rom: "orumayuṇṭeṅkil ulakkamēluṁ kiṭakkāṁ", en: "Where unity lives, people find comfort even in tight quarters.", src: "Malayalam Proverb" }
    ],
    sa: [
      { line: "विद्या ददाति विनयं, विनयाद्याति पात्रताम्।", rom: "vidyā dadāti vinayaṁ, vinayād yāti pātratām", en: "Knowledge bestows humility; from humility arises worthiness.", src: "Hitopadeśa" },
      { line: "उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः।", rom: "udyamena hi sidhyanti kāryāṇi na manorathaiḥ", en: "Goals are accomplished through steady effort, never by mere wishes.", src: "Subhāṣita" },
      { line: "सत्यं ब्रूयात् प्रियं ब्रूयात् न ब्रूयात् सत्यमप्रियम्।", rom: "satyaṁ brūyāt priyaṁ brūyāt na brūyāt satyam apriyam", en: "Speak truth, and speak pleasantly; never wield truth harshly.", src: "Manusmṛti" },
      { line: "वागर्थाविव सम्पृक्तौ वागर्थप्रतिपत्तये।", rom: "vāgarthāv iva sampṛktau vāgarthapratipattaye", en: "Inseparably united like word and meaning.", src: "Kālidāsa · Raghuvaṁśa" }
    ],
    bn: [
      { line: "চিত্ত যেথা ভয়শূন্য, উচ্চ যেথা শির।", rom: "citto jethā bhoyśūnyo, ucco jethā śir", en: "Where the mind is without fear and the head is held high.", src: "Rabindranath Tagore" },
      { line: "সবার উপরে মানুষ সত্য, তাহার উপরে নাই।", rom: "sobār upore mānuṣ sotyo, tāhār upore nāi", en: "Above all else humanity is the highest truth; nothing stands above it.", src: "Chandidasa" },
      { line: "আমার সন্তান যেন থাকে দুধে ভাতে।", rom: "āmār sontān jeno thāke dudhe bhāte", en: "May my children always dwell in peace and abundance.", src: "Bharatchandra" },
      { line: "নাই মামার চেয়ে কানা মামা ভালো।", rom: "nāi māmār ceye kānā māmā bhālo", en: "Something imperfect is still better than nothing at all.", src: "Bengali Probad" }
    ],
    mr: [
      { line: "वृक्षवल्ली आम्हां सोयरीं वनचरें।", rom: "vṛkṣavallī āmhā̃ soyrī̃ vanacarẽ", en: "Trees, creepers, and forest creatures are our own kin.", src: "Sant Tukaram" },
      { line: "जो जें वांच्छील तो तें लाहो, प्राणिजात।", rom: "jo jẽ vāñchīl to tẽ lāho, prāṇijāt", en: "May every living being attain whatever noble thing it desires.", src: "Sant Dnyaneshwar · Pasayadan" },
      { line: "आधी केले मग सांगितले।", rom: "ādhī kele mag sāṅgitle", en: "Practice first, and only then preach.", src: "Sant Ramdas" },
      { line: "थेंबे थेंबे तळे साचे।", rom: "theṁbe theṁbe taḷe sāce", en: "Drop by drop, an entire lake fills.", src: "Marathi Proverb" }
    ]
  };

  const COGNATE_BRIDGES = {
    ur: [
      { title: "کتاب (kitāb) · Root k-t-b", desc: "Arabic triconsonantal root k-t-b ('write') → کتاب (book), مکتب (school), کاتب (scribe), مکتوب (letter)." },
      { title: "علم (ilm) · Root ʿ-l-m", desc: "Root ʿ-l-m ('know') → علم (knowledge), عالم (scholar), معلوم (known), تعلیم (education), معلم (teacher)." },
      { title: "Urdu ↔ Hindi Register Pair", desc: "وقت (vaqt) ↔ समय (samay) · فیصلہ (faislā) ↔ निर्णय (nirṇay) · سفر (safar) ↔ यात्रा (yātrā)." },
      { title: "سفر (safar) · Root s-f-r", desc: "Root s-f-r ('travel') → سفر (journey), مسافر (traveler), سفارت (embassy)." }
    ],
    hi: [
      { title: "अग्नि → आग (Tatsama → Tadbhava)", desc: "Sanskrit अग्नि (agni) softened to Hindi आग (āg), Marathi आग, Bengali আগুন." },
      { title: "कर्म → काम · धर्म → धरम", desc: "Sanskrit consonant clusters simplify into long vowels + single stops in everyday Hindi." },
      { title: "Hindi ↔ Urdu Bridge", desc: "धन्यवाद ↔ شکریہ · अनुभव ↔ تجربہ · पर्यावरण ↔ ماحول · समाचार ↔ خبر." }
    ],
    ta: [
      { title: "Proto-Dravidian *nīr (Water)", desc: "Tamil நீர் · Malayalam നീർ · Kannada ನೀರು · Telugu నీరు — 4,000-year shared Dravidian root." },
      { title: "Proto-Dravidian *kaṇ (Eye)", desc: "Tamil கண் · Malayalam കണ്ണ് · Kannada ಕಣ್ಣು · Telugu కన్ను." },
      { title: "Pure Tamil ↔ Sanskrit Loan", desc: "பண்பாடு (paṇpāṭu) ↔ संस्कृति · சுற்றுச்சூழல் ↔ पर्यावरण · திறனாய்வு ↔ समीक्षा." }
    ],
    te: [
      { title: "Dravidian Core *pāl (Milk)", desc: "Telugu పాలు · Tamil பால் · Kannada ಹಾಲು (p→h shift!) · Malayalam പാൽ." },
      { title: "Ajanta Vowel Endings", desc: "Telugu rounds Sanskrit -a/-am endings into melodious -ము/-డు: धर्म → ధర్మము, राम → రాముడు." },
      { title: "Dravidian Core *maram (Tree)", desc: "Telugu మ్రాను/మొక్క · Tamil மரம் · Malayalam മരം · Kannada ಮರ." }
    ],
    kn: [
      { title: "Famous p- → h- Sound Shift", desc: "Old Kannada & Tamil p- became Modern Kannada h-: பால் → ಹಾಲು (milk), பழைய → ಹಳೆಯ (old), பொன் → ಹೊನ್ನು (gold)." },
      { title: "Dravidian Core *mane (House)", desc: "Kannada ಮನೆ · Tamil மனை (plot/home) · Malayalam മന." },
      { title: "Sanskrit Tatsama in Kannada", desc: "Kannada keeps Sanskrit stems crisp with -ಅ: ಜ್ಞಾನ (jñāna), ಅನುಭವ (anubhava), ಸಂಸ್ಕೃತಿ (sanskṛti)." }
    ],
    ml: [
      { title: "Tamil ↔ Malayalam Regular Shifts", desc: "Tamil -ன்ற- → Malayalam -ന്ന- (நன்றி/வந்த → വന്ന); Tamil -ஐ → Malayalam -അ (மலை → മല 'hill')." },
      { title: "Dravidian Core *kāl (Foot/Time)", desc: "Malayalam കാൽ · Tamil கால் · Kannada ಕಾಲು · Telugu కాలు." },
      { title: "Maṇipravāḷam Dual Lexicon", desc: "Everyday Dravidian വെള്ളം (water) pairs with literary Sanskrit ജലം (jalam)." }
    ],
    sa: [
      { title: "√गम् (gam, 'go') Descendants", desc: "Sanskrit गमन / आगम → Hindi/Marathi आगमन, Kannada ಆಗಮನ, Telugu ఆగమనం, Bengali আগমন." },
      { title: "√ज्ञा (jñā, 'know') Descendants", desc: "ज्ञान (jñāna) · प्रज्ञा (prajñā) · विज्ञान (vijñāna) · जिज्ञासा (jijñāsā) — shared across all 8 Indic languages." },
      { title: "√कृ (kṛ, 'do') Family", desc: "कर्म (karma) · कार्य (kārya) · कृति (kṛti) · संस्कृति (saṁskṛti) · अधिकार (adhikāra)." }
    ],
    bn: [
      { title: "Bengali অ → ô & ব-phala Doubling", desc: "Sanskrit सत्य (satya) → Bengali সত্য (sotto); आत्मा → আত্মা (āttā); विश्वास → বিশ্বাস (biśśāś)." },
      { title: "Chalit ↔ Sadhu Compression", desc: "করিতেছি → করছি · বলিয়াছি → বলেছি · তাহাদের → তাদের." },
      { title: "Pan-Indic Cognates", desc: "বাংলা জল (jol) ↔ Sanskrit जलम् · বাড়ি ↔ Hindi बड़ी/बाड़ा · মন ↔ मनस्." }
    ],
    mr: [
      { title: "Signature Retroflex ळ (ḷa)", desc: "Marathi preserves Vedic/Dravidian ळ where Hindi uses ल: वेळ (time), शाळा (school), फळ (fruit), बाळ (child)." },
      { title: "Three Genders Preserved from Sanskrit", desc: "Marathi keeps Neuter: ते पाणी (n.), ते घर (n.), ते पुस्तक (n.) — just like Sanskrit जलम्, गृहम्, पुस्तकम्." },
      { title: "Marathi ↔ Kannada Clusivity", desc: "Marathi आपण (inclusive 'we') vs आम्ही (exclusive 'we') mirrors Dravidian ನಾವು/நாம் vs நாங்கள்." }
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

  function isMasteredFast(id) {
    try {
      if (typeof window.isVkCardMastered === "function") return window.isVkCardMastered(id);
      const rec = typeof srsStore !== "undefined" ? srsStore[id] : null;
      return Array.isArray(rec) && Number(rec[2]) >= 3;
    } catch { return false; }
  }

  /* -------------------- 1. Inject Styles -------------------- */
  function injectStyles() {
    if (document.getElementById("vk-peak-styles")) return;
    const css = `
      body.vk-has-ticker { padding-bottom: 46px; }
      .vk-ap-hud { border-radius:18px; padding:12px 16px; border:1px solid #E5E0D6; background:#FFFFFF; box-shadow:0 4px 16px rgba(15,23,42,.05); }
      html.dark .vk-ap-hud { background:#111827; border-color:rgba(148,163,184,.2); box-shadow:0 6px 24px rgba(0,0,0,.35); }
      .vk-ap-row { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; }
      .vk-ap-title { font-size:12px; font-weight:800; letter-spacing:.06em; color:#D97706; text-transform:uppercase; }
      html.dark .vk-ap-title { color:#E0A952; }
      .vk-ap-decktag { font-size:11px; font-weight:800; padding:2px 10px; border-radius:999px; background:rgba(217,119,6,.12); border:1px solid rgba(217,119,6,.35); color:#B45309; }
      html.dark .vk-ap-decktag { background:rgba(224,169,82,.14); border-color:rgba(224,169,82,.38); color:#FCD34D; }
      .vk-ap-segs { display:inline-flex; align-items:center; gap:3px; }
      .vk-ap-seg { width:9px; height:8px; border-radius:999px; background:rgba(148,163,184,.28); transition:background .2s ease; }
      .vk-ap-seg.on { background:#E0A952; }
      .vk-ap-seg.full { background:#10B981; }
      .vk-ap-pills { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:10px; }
      .vk-ap-pill { font-size:12px; font-weight:700; padding:5px 12px; border-radius:999px; border:1px solid #CBD5E1; background:#F8FAFC; color:#334155; cursor:pointer; transition:all .15s ease; }
      html.dark .vk-ap-pill { background:#1E293B; border-color:#334155; color:#E2E8F0; }
      .vk-ap-pill:hover { transform:translateY(-1px); border-color:#D97706; }
      .vk-ap-pill.p-warn { border-color:#D97706; background:rgba(217,119,6,.12); color:#B45309; }
      html.dark .vk-ap-pill.p-warn { border-color:#E0A952; background:rgba(224,169,82,.14); color:#FCD34D; }
      .vk-ap-pill.p-danger { border-color:#EF4444; background:rgba(239,68,68,.14); color:#DC2626; }
      html.dark .vk-ap-pill.p-danger { color:#FCA5A5; }
      .vk-ap-pill.p-blue { border-color:#3B82F6; background:rgba(59,130,246,.14); color:#1D4ED8; }
      html.dark .vk-ap-pill.p-blue { border-color:#60A5FA; color:#93C5FD; }
      .vk-ap-pill.p-ok { border-color:#10B981; background:rgba(16,185,129,.14); color:#047857; }
      html.dark .vk-ap-pill.p-ok { border-color:#34D399; color:#6EE7B7; }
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
      .vk-ticker-track { display:inline-flex; align-items:center; gap:20px; white-space:nowrap; will-change:transform; animation:vkScroll var(--vk-dur,65s) linear infinite; }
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

  /* -------------------- 2. Sastrasvam Anti-Procrastination HUD + SM-2 Due Review Modal -------------------- */
  function getDeckSrsDueCards() {
    const deck = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
    const curMin = Math.floor(Date.now() / 60000);
    return deck.filter((c) => {
      const rec = typeof srsStore !== "undefined" ? srsStore[c.id] : null;
      return Array.isArray(rec) && Number(rec[3]) <= curMin;
    });
  }

  function renderApHud() {
    const ws = document.getElementById("workspace");
    const studyEl = document.getElementById("studyAppView");
    if (!ws || !studyEl || studyEl.classList.contains("hidden")) return;

    let hud = document.getElementById("vkApHud");
    if (!hud) {
      hud = document.createElement("section");
      hud.id = "vkApHud";
      hud.className = "vk-ap-hud";
      ws.parentNode.insertBefore(hud, ws);
    }

    const langObj = (typeof LANGUAGES !== "undefined" ? LANGUAGES.find((l) => l.id === state.langId) : null) || { name: state.langId.toUpperCase() };
    const bKey = `${state.langId}-${state.level}`;
    const cpMap = (state.retentionState && state.retentionState.checkpoints) || {};
    const bucket = cpMap[bKey] || { studiedIds: [], recoveryQueue: [], hardAgainIds: [] };
    const studied = Math.min(25, (bucket.studiedIds || []).length);
    const recCount = (bucket.recoveryQueue ? bucket.recoveryQueue.length : 0) + (bucket.hardAgainIds ? bucket.hardAgainIds.length : 0);

    const today = localDateKey(0);
    const allErrs = Object.values((state.retentionState && state.retentionState.errorLog) || {}).filter((e) => e && e.langId === state.langId && !e.graduated);
    const dueErr = allErrs.filter((e) => e.nextDueDate && e.nextDueDate <= today).length;
    const pendErr = Math.max(0, allErrs.length - dueErr);

    const srsDueList = getDeckSrsDueCards();
    const deckItems = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
    const masteredCnt = deckItems.filter((c) => isMasteredFast(c.id)).length;
    const pct = deckItems.length ? Math.min(100, Math.round((masteredCnt / deckItems.length) * 100)) : 0;
    const nextMs = [25, 50, 75, 100].find((m) => pct < m) || 100;

    let segs = "";
    for (let i = 0; i < 25; i++) {
      segs += `<span class="vk-ap-seg ${i < studied ? (studied >= 25 ? "full" : "on") : ""}"></span>`;
    }

    hud.innerHTML = `
      <div class="vk-ap-row">
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="vk-ap-title">Anti-Procrastination</span>
          <span class="vk-ap-decktag">${esc(langObj.name.toUpperCase())} · ${esc(state.level)}</span>
          <span class="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">${masteredCnt} / ${deckItems.length} Mastered <span class="opacity-70">(1× Best · 3× Good)</span></span></span>
        </div>
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">Checkpoint: <strong class="text-slate-900 dark:text-white">${studied} / 25</strong></span>
          <div class="vk-ap-segs" title="${studied} of 25 Good/Easy cards toward 30Q Checkpoint">${segs}</div>
          <button type="button" id="vkHudReset25" class="text-[11px] font-bold px-2 py-0.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition" title="Reset 25-card cycle cleanly to 0/25">↺ 0/25</button>
        </div>
      </div>
      <div class="vk-ap-pills">
        <button type="button" id="vkHudErr" class="vk-ap-pill ${dueErr > 0 ? "p-danger" : (pendErr > 0 ? "p-warn" : "")}">
          Error Log: ${dueErr} Due${pendErr ? ` · ${pendErr} Pending` : ""}
        </button>
        <button type="button" id="vkHudRec" class="vk-ap-pill ${recCount > 0 ? "p-danger" : ""}">
          Recovery 2×: ${recCount}
        </button>
        <button type="button" id="vkHudSrs" class="vk-ap-pill ${srsDueList.length > 0 ? "p-blue" : ""}">
          SM-2 Due: ${srsDueList.length}
        </button>
        <button type="button" id="vkHudMs" class="vk-ap-pill">
          Milestone: ${pct}% → ${nextMs}%
        </button>
        <button type="button" id="vkHudStreak" class="vk-ap-pill p-ok">
          🔥 ${state.streak || 1}d
        </button>
      </div>`;

    document.getElementById("vkHudReset25").onclick = () => {
      if (state.retentionState && state.retentionState.checkpoints && state.retentionState.checkpoints[bKey]) {
        state.retentionState.checkpoints[bKey].studiedIds = [];
        state.retentionState.checkpoints[bKey].hardAgainIds = [];
        state.retentionState.checkpoints[bKey].recoveryQueue = [];
        state.retentionState.checkpoints[bKey].lastAt = Date.now();
        try { localStorage.setItem("vakyatra_retention_v1", JSON.stringify(state.retentionState)); } catch {}
        if (typeof saveMeta === "function") saveMeta();
        if (typeof showToast === "function") showToast(`${langObj.name} ${state.level} reset cleanly to 0/25.`, "↺");
        renderApHud();
        if (typeof renderWorkspace === "function") renderWorkspace();
      }
    };
    document.getElementById("vkHudErr").onclick = () => {
      if (dueErr > 0 && typeof startErrorRetest === "function") startErrorRetest();
      else if (typeof openErrorLogModal === "function") openErrorLogModal();
    };
    document.getElementById("vkHudRec").onclick = () => {
      if (typeof setTab === "function") setTab("vocab");
      state.vocabView = "flashcard";
      if (typeof showToast === "function") {
        showToast(recCount > 0 ? `${recCount} card(s) queued for 2× Recovery.` : "0 cards in 2× Recovery queue.", "🔁");
      }
    };
    document.getElementById("vkHudSrs").onclick = () => openSrsDueModal(srsDueList);
    document.getElementById("vkHudMs").onclick = () => {
      if (typeof openDeckMasteryModal === "function") openDeckMasteryModal();
    };
    document.getElementById("vkHudStreak").onclick = () => {
      if (typeof openDataModal === "function") openDataModal();
    };
  }

  function openSrsDueModal(dueCards) {
    if (!dueCards.length) {
      if (typeof showToast === "function") showToast("No SM-2 cards due right now in this level!", "✓");
      return;
    }
    let bd = document.getElementById("vkSrsDueBd");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "vkSrsDueBd";
      bd.className = "vk-cmd-bd";
      bd.onclick = (e) => { if (e.target === bd) bd.classList.add("hidden"); };
      document.body.appendChild(bd);
    }
    let idx = 0, flipped = false;
    const queue = dueCards.slice(0, 40);

    function draw() {
      bd.classList.remove("hidden");
      if (idx >= queue.length) {
        bd.innerHTML = `
          <div class="vk-cmd-box p-6 text-center space-y-3" style="max-width:480px">
            <div class="text-4xl">🎯</div>
            <h3 class="font-serif text-2xl">SM-2 Due Queue Cleared!</h3>
            <p class="text-xs opacity-75">Reviewed ${queue.length} due card(s) without disrupting your 25-card checkpoint cycle.</p>
            <button type="button" id="vkSrsDone" class="px-5 py-2 rounded-xl bg-royal text-white text-xs font-bold">Return to Study</button>
          </div>`;
        document.getElementById("vkSrsDone").onclick = () => { bd.classList.add("hidden"); renderApHud(); if (typeof renderMetrics === "function") renderMetrics(); };
        return;
      }
      const c = queue[idx];
      bd.innerHTML = `
        <div class="vk-cmd-box p-5 space-y-4" style="max-width:520px">
          <div class="flex items-center justify-between">
            <span class="vk-cmd-tag">SM-2 Due Review · ${idx + 1} / ${queue.length}</span>
            <button type="button" id="vkSrsClose" class="px-2.5 py-1 rounded-lg text-xs font-bold border border-editorialBorder dark:border-slate-700">✕</button>
          </div>
          <div id="vkSrsCard" class="p-6 rounded-2xl bg-ivory dark:bg-slate-900 border border-editorialBorder dark:border-slate-700 text-center space-y-2 cursor-pointer">
            <div class="script-${state.langId} text-3xl font-bold">${esc(c.word)}</div>
            ${c.roman ? `<div class="text-xs font-semibold text-saffron">${esc(c.roman)}</div>` : ""}
            <button type="button" id="vkSrsSay" class="mt-1 px-3 py-1 rounded-xl bg-white dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 text-xs font-bold">🔊 Listen</button>
            ${flipped ? `<div class="pt-3 mt-3 border-t border-editorialBorder dark:border-slate-700 text-base font-bold">${esc(c.meaning)}</div>` : `<div class="text-[11px] opacity-60 pt-2">Tap to reveal meaning</div>`}
          </div>
          ${flipped ? `
            <div class="grid grid-cols-4 gap-2">
              <button type="button" data-sq="1" class="py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">Again<div class="text-[10px] opacity-75">10m · 0/3</div></button>
              <button type="button" data-sq="2" class="py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold">Hard<div class="text-[10px] opacity-75">1d · 0/3</div></button>
              <button type="button" data-sq="3" class="py-2 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-bold">Good<div class="text-[10px] opacity-75">${previewNextInterval(c.id, 3)}</div></button>
              <button type="button" data-sq="4" class="py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold">Easy<div class="text-[10px] opacity-75">${previewNextInterval(c.id, 4)}</div></button>
            </div>` : `<button type="button" id="vkSrsFlip" class="w-full py-2.5 rounded-xl bg-royal text-white text-xs font-bold">Reveal Answer</button>`}
        </div>`;
      document.getElementById("vkSrsClose").onclick = () => { bd.classList.add("hidden"); renderApHud(); };
      document.getElementById("vkSrsSay").onclick = (e) => { e.stopPropagation(); if (typeof speakText === "function") speakText(c.word, state.langId); };
      if (!flipped) {
        const flip = () => { flipped = true; draw(); };
        document.getElementById("vkSrsCard").onclick = flip;
        document.getElementById("vkSrsFlip").onclick = flip;
      } else {
        bd.querySelectorAll("[data-sq]").forEach((b) => {
          b.onclick = () => {
            const q = Number(b.dataset.sq);
            const cur = Math.floor(Date.now() / 60000);
            const prev = srsStore[c.id] || [250, 0, 0, cur];
            let [ease, intD, reps] = prev;
            if (q === 1) { reps = 0; intD = 0; ease = Math.max(130, ease - 20); srsStore[c.id] = [ease, intD, reps, cur + 10]; }
            else if (q === 2) { reps = 0; intD = 1; ease = Math.max(130, ease - 15); srsStore[c.id] = [ease, intD, reps, cur + 1440]; }
            else if (q === 3) { reps += 1; intD = reps === 1 ? 1 : (reps === 2 ? 3 : (reps === 3 ? 7 : Math.max(7, Math.round(intD * (ease / 100))))); srsStore[c.id] = [ease, intD, reps, cur + intD * 1440]; }
            else { reps = Math.max(3, reps + 1); ease = Math.min(300, ease + 15); intD = reps <= 3 ? 7 : Math.max(7, Math.round(intD * (ease / 100) * 1.3)); srsStore[c.id] = [ease, intD, reps, cur + intD * 1440]; }
            state.xp += q * 5;
            state.todayCount += 1;
            if (typeof saveSRS === "function") saveSRS();
            if (typeof saveMeta === "function") saveMeta();
            idx++; flipped = false; draw();
          };
        });
      }
    }
    draw();
  }

  /* -------------------- 3. Diacritic-Insensitive Search + Study Order -------------------- */
  function applyStudyOrder(items) {
    if (!Array.isArray(items) || items.length <= 1) return items;
    const ord = prefs.studyOrder || "cefr";
    if (ord === "cefr") return items;
    const copy = items.slice();
    const loc = (typeof state !== "undefined" && state.langId) ? state.langId : "hi";
    if (ord === "alpha_native") copy.sort((a, b) => String(a.word || "").localeCompare(String(b.word || ""), loc));
    else if (ord === "alpha_rev") copy.sort((a, b) => String(b.word || "").localeCompare(String(a.word || ""), loc));
    else if (ord === "alpha_roman") copy.sort((a, b) => normSearch(a.roman || a.word).localeCompare(normSearch(b.roman || b.word)));
    else if (ord === "examples_first") copy.sort((a, b) => (b.example ? 1 : 0) - (a.example ? 1 : 0));
    else if (ord === "unmastered_first") copy.sort((a, b) => (isMasteredFast(a.id) ? 1 : 0) - (isMasteredFast(b.id) ? 1 : 0));
    return copy;
  }

  if (typeof window.getFilteredVocab === "function") {
    window.getFilteredVocab = function () {
      const deck = typeof getActiveVocabDeck === "function" ? getActiveVocabDeck() : { items: [] };
      const q = normSearch(state.searchQuery || "").trim();
      let items = Array.isArray(deck.items) ? deck.items : [];
      if (state.topicFilter && state.topicFilter !== "ALL") items = items.filter((it) => it.topic === state.topicFilter);
      if (state.srsFilter && state.srsFilter !== "ALL") items = items.filter((it) => getCardStatus(it.id) === state.srsFilter);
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

  /* -------------------- 4. SM-2 Previews, 250ms Guard, Daily Log & On-Demand AI Example -------------------- */
  let lastFlipAt = 0;
  if (typeof window.flipVocab === "function") {
    const _origFlip = window.flipVocab;
    window.flipVocab = function (...args) { lastFlipAt = Date.now(); return _origFlip.apply(this, args); };
  }

  function previewNextInterval(cardId, quality) {
    const alreadyM = isMasteredFast(cardId);
    const rec = (typeof srsStore !== "undefined" && srsStore[cardId]) ? srsStore[cardId] : [250, 0, 0, 0];
    let [ease, intD, reps] = rec;
    if (quality === 1) return "10m · 0/3";
    if (quality === 2) return "1d · 0/3";
    if (quality === 3) {
      const nReps = reps + 1;
      const nInt = nReps === 1 ? 1 : (nReps === 2 ? 3 : (nReps === 3 ? 7 : Math.max(7, Math.round((intD || 7) * (ease / 100)))));
      if (alreadyM) return `${nInt}d · Mastered (No 30Q)`;
      return nReps >= 3 ? `${nInt}d · 3/3 ★ Master` : `${nInt}d · ${nReps}/3 Good`;
    }
    const nInt = reps <= 2 ? 7 : Math.max(7, Math.round((intD || 7) * (ease / 100) * 1.3));
    return alreadyM ? `${nInt}d · Mastered (No 30Q)` : `${nInt}d · ★ Master`;
  }

  if (typeof window.rateSRS === "function") {
    const _prevRatePeak = window.rateSRS;
    window.rateSRS = function (cardId, quality, ...rest) {
      if (state.activeTab === "vocab" && state.vocabView === "flashcard" && Date.now() - lastFlipAt < 250) return;
      const res = _prevRatePeak.call(this, cardId, quality, ...rest);
      try {
        if (!state.userProfile || typeof state.userProfile !== "object") state.userProfile = {};
        if (!state.userProfile.dailyLog || typeof state.userProfile.dailyLog !== "object") state.userProfile.dailyLog = {};
        const tk = localDateKey(0);
        state.userProfile.dailyLog[tk] = (Number(state.userProfile.dailyLog[tk]) || 0) + 1;
        if (typeof saveMeta === "function") saveMeta();
      } catch {}
      setTimeout(() => { renderApHud(); renderAmbientBar(); }, 40);
      return res;
    };
  }

  async function requestAiExampleForCard(card, btnEl) {
    if (!card || !btnEl) return;
    btnEl.disabled = true;
    btnEl.textContent = "⏳ Generating authentic sentence...";
    try {
      const langName = (typeof LANGUAGES !== "undefined" && LANGUAGES.find((l) => l.id === state.langId)?.name) || state.langId;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "example",
          language: langName,
          langId: state.langId,
          level: state.level,
          word: card.word,
          roman: card.roman,
          meaning: card.meaning,
          pos: card.pos
        })
      });
      const data = await res.json();
      if (!res.ok || !data.example) throw new Error(data.error || "Failed");
      card.example = data.example;
      card.exampleRoman = data.exampleRoman || "";
      card.exampleMeaning = data.exampleMeaning || "";
      saveAiExample(card.id, { example: card.example, exampleRoman: card.exampleRoman, exampleMeaning: card.exampleMeaning });
      if (typeof renderWorkspace === "function") renderWorkspace();
      if (typeof showToast === "function") showToast("Authentic example generated & saved!", "✨");
    } catch {
      btnEl.disabled = false;
      btnEl.textContent = "✨ Retry Authentic Example";
      if (typeof showToast === "function") showToast("Could not generate example right now.", "⚠️");
    }
  }

  function enhanceVocabUI() {
    if (typeof state === "undefined" || state.activeTab !== "vocab") return;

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
        <button type="button" id="vk-toggle-disclosure" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${prefs.hideBackDetails ? "bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700" : "bg-ivory dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-editorialBorder dark:border-slate-700"}">
          ${prefs.hideBackDetails ? "👁 Clean Back: ON" : "👁 Clean Back: OFF"}
        </button>`;
      batchWrap.appendChild(ctrl);
      document.getElementById("vk-order-select").onchange = (e) => {
        prefs.studyOrder = e.target.value; savePrefs();
        state.cardIndexInSet = 0; state.listPage = 0; state.shuffledIds = null; state.vocabFlipped = false;
        if (typeof renderWorkspace === "function") renderWorkspace();
      };
      document.getElementById("vk-toggle-disclosure").onclick = () => {
        prefs.hideBackDetails = !prefs.hideBackDetails; savePrefs();
        if (typeof renderWorkspace === "function") renderWorkspace();
      };
    }

    const rateBtns = document.querySelectorAll('#vocabResultsArea button[onclick^="rateSRS("]');
    let activeCard = null;
    if (rateBtns.length === 4) {
      const m = rateBtns[0].getAttribute("onclick").match(/rateSRS\('([^']+)'/);
      const activeId = m ? m[1] : null;
      if (activeId) {
        [1, 2, 3, 4].forEach((q, idx) => {
          const sub = rateBtns[idx].querySelector("div:nth-child(2)");
          if (sub) sub.textContent = previewNextInterval(activeId, q);
        });
        const deck = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
        activeCard = deck.find((c) => c.id === activeId) || null;
        const pill = document.querySelector('#vocabResultsArea .rounded-full.text-\\[10px\\]');
        if (pill) {
          const rec = typeof srsStore !== "undefined" ? srsStore[activeId] : null;
          const m = isMasteredFast(activeId);
          const due = Array.isArray(rec) && Number(rec[3]) <= Math.floor(Date.now() / 60000);
          const gs = (typeof window.getVkGoodStreak === "function") ? window.getVkGoodStreak(activeId) : (Array.isArray(rec) ? Number(rec[2]) || 0 : 0);
          if (m) {
            pill.textContent = due ? "MASTERED · DUE (NO 30Q)" : "MASTERED (NO 30Q)";
            pill.className = "px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300";
          } else if (gs === 2) {
            pill.textContent = "GOOD 2/3";
            pill.className = "px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/40 text-royal dark:text-indigo-300";
          } else if (gs === 1) {
            pill.textContent = "GOOD 1/3";
            pill.className = "px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300";
          } else if (Array.isArray(rec)) {
            pill.textContent = "LEARNING · 0/3";
            pill.className = "px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300";
          } else {
            pill.textContent = "NEW · 0/3";
          }
        }
      }
    }

    const backFace = document.querySelector("#vocabCardInner .card-3d-back");
    if (backFace && !backFace.dataset.vkDisclosed) {
      backFace.dataset.vkDisclosed = "1";
      const exBox = backFace.querySelector(".bg-white\\/10.rounded-2xl");
      const noteEl = Array.from(backFace.querySelectorAll("div.text-xs")).find((d) => /^\s*Note:/i.test(d.textContent || ""));
      const midArea = backFace.querySelector(".space-y-4");

      if (exBox || noteEl) {
        if (prefs.hideBackDetails) {
          const bar = document.createElement("div");
          bar.className = "flex flex-wrap items-center gap-2 pt-1";
          if (exBox) {
            exBox.classList.add("hidden");
            const bEx = document.createElement("button");
            bEx.type = "button"; bEx.className = "vk-reveal-btn"; bEx.textContent = "Show Example Sentence";
            bEx.onclick = (e) => { e.stopPropagation(); const open = !exBox.classList.toggle("hidden"); bEx.textContent = open ? "Hide Example Sentence" : "Show Example Sentence"; };
            bar.appendChild(bEx);
          }
          if (noteEl) {
            noteEl.classList.add("hidden");
            const bNt = document.createElement("button");
            bNt.type = "button"; bNt.className = "vk-reveal-btn"; bNt.textContent = "Show Usage Note";
            bNt.onclick = (e) => { e.stopPropagation(); const open = !noteEl.classList.toggle("hidden"); bNt.textContent = open ? "Hide Usage Note" : "Show Usage Note"; };
            bar.appendChild(bNt);
          }
          const anchor = exBox || noteEl;
          anchor.parentNode.insertBefore(bar, anchor);
        }
      } else if (activeCard && midArea) {
        const genBtn = document.createElement("button");
        genBtn.type = "button";
        genBtn.className = "vk-reveal-btn";
        genBtn.textContent = "✨ Generate Authentic Example";
        genBtn.onclick = (e) => { e.stopPropagation(); requestAiExampleForCard(activeCard, genBtn); };
        midArea.appendChild(genBtn);
      }
    }
  }

  /* -------------------- 5. 3-Mode Language-Locked Ambient Bar -------------------- */
  function openAmbientDetailModal(title, badge, nativeLine, roman, english, note, speakVal) {
    let bd = document.getElementById("vkRuleModalBd");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "vkRuleModalBd";
      bd.className = "vk-cmd-bd";
      bd.onclick = (e) => { if (e.target === bd) bd.classList.add("hidden"); };
      document.body.appendChild(bd);
    }
    bd.classList.remove("hidden");
    bd.innerHTML = `
      <div class="vk-cmd-box p-5 space-y-3" style="max-width:540px">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="vk-cmd-tag">${esc(badge)}</span>
            <h3 class="font-serif text-2xl mt-1">${esc(title)}</h3>
          </div>
          <button type="button" id="vkRuleClose" class="px-2.5 py-1 rounded-xl bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 text-xs font-bold">✕</button>
        </div>
        ${nativeLine ? `<div class="script-${state.langId} text-xl font-bold leading-relaxed">${esc(nativeLine)}</div>` : ""}
        ${roman ? `<div class="text-xs font-semibold text-saffron">${esc(roman)}</div>` : ""}
        ${english ? `<p class="text-sm leading-relaxed opacity-90">${esc(english)}</p>` : ""}
        ${note ? `<p class="text-xs opacity-75">${esc(note)}</p>` : ""}
        ${speakVal ? `<button type="button" id="vkRuleSay" class="px-4 py-2 rounded-xl bg-royal text-white text-xs font-bold">🔊 Listen</button>` : ""}
      </div>`;
    document.getElementById("vkRuleClose").onclick = () => bd.classList.add("hidden");
    const say = document.getElementById("vkRuleSay");
    if (say && speakVal && typeof speakText === "function") say.onclick = () => speakText(speakVal, state.langId);
  }

  function renderAmbientBar() {
    const studyEl = document.getElementById("studyAppView");
    const existing = document.getElementById("vkGrammarTicker");
    if (!studyEl || studyEl.classList.contains("hidden")) {
      if (existing) existing.classList.add("hidden");
      document.body.classList.remove("vk-has-ticker");
      return;
    }

    let bar = existing;
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "vkGrammarTicker";
      document.body.appendChild(bar);
    }
    bar.classList.remove("hidden");

    if (prefs.barHidden) {
      bar.className = "vk-ticker vk-ticker-min";
      document.body.classList.remove("vk-has-ticker");
      bar.innerHTML = `<button type="button" id="vkTkShow" class="text-xs font-bold text-royal dark:text-amber-300">✨ Ambient Strip</button>`;
      document.getElementById("vkTkShow").onclick = () => { prefs.barHidden = false; savePrefs(); renderAmbientBar(); };
      return;
    }

    const lid = state.langId || "hi";
    const mode = prefs.barMode || "weak";
    let items = [];
    let label = "";

    if (mode === "weak") {
      label = `${lid.toUpperCase()} Focus`;
      const errs = Object.values((state.retentionState && state.retentionState.errorLog) || {}).filter((e) => e && e.langId === lid && !e.graduated);
      errs.slice(0, 14).forEach((e) => items.push({
        tag: "Error",
        main: e.word,
        sub: `${e.roman ? e.roman + " · " : ""}${String(e.meaning || "").split(";")[0].slice(0, 34)}`,
        speak: e.word,
        detail: () => openAmbientDetailModal("Error Log Focus Word", `${lid.toUpperCase()} · Error Log`, e.word, e.roman, e.meaning, `Misses: ${e.misses || 1}`, e.word)
      }));
      if (items.length < 6) {
        const deck = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
        const learning = deck.filter((c) => {
          const rec = typeof srsStore !== "undefined" ? srsStore[c.id] : null;
          return Array.isArray(rec) && !isMasteredFast(c.id);
        });
        const fill = learning.length ? learning.slice(0, 12) : deck.slice(0, 10);
        fill.forEach((c) => {
          if (items.some((x) => x.main === c.word)) return;
          items.push({
            tag: learning.length ? `${(typeof window.getVkGoodStreak === "function" ? window.getVkGoodStreak(c.id) : 0)}/3` : state.level,
            main: c.word,
            sub: `${c.roman ? c.roman + " · " : ""}${String(c.meaning || "").split(";")[0].slice(0, 34)}`,
            speak: c.word,
            detail: () => openAmbientDetailModal("Active Focus Word", `${lid.toUpperCase()} · ${state.level}`, c.word, c.roman, c.meaning, c.example || "", c.word)
          });
        });
      }
    } else if (mode === "classics") {
      label = `${lid.toUpperCase()} Classics`;
      (NATIVE_CLASSICS[lid] || NATIVE_CLASSICS.hi).forEach((q) => items.push({
        tag: q.src,
        main: q.line,
        sub: q.en,
        speak: q.line,
        detail: () => openAmbientDetailModal(q.src, `${lid.toUpperCase()} · Classical Line`, q.line, q.rom, q.en, "", q.line)
      }));
    } else {
      label = `${lid.toUpperCase()} Roots`;
      (COGNATE_BRIDGES[lid] || COGNATE_BRIDGES.hi).forEach((b) => items.push({
        tag: "Bridge",
        main: b.title,
        sub: b.desc,
        speak: "",
        detail: () => openAmbientDetailModal(b.title, `${lid.toUpperCase()} · South Asian Cognate Bridge`, "", "", b.desc, "", "")
      }));
    }

    document.body.classList.add("vk-has-ticker");
    bar.className = `vk-ticker ${prefs.barPaused ? "paused" : ""}`;
    const chips = items.map((x, idx) => `
      <button type="button" class="vk-ticker-chip" data-tk-i="${idx}">
        <span style="font-weight:800;color:#D97706">${esc(x.tag)}</span>
        <span class="script-${lid}" style="font-weight:700">${esc(x.main)}</span>
        <span style="opacity:.8">— ${esc(x.sub)}</span>
      </button>`).join("");
    const dur = Math.max(40, items.length * 11);

    bar.innerHTML = `
      <span class="font-extrabold text-[10px] uppercase tracking-wider text-royal dark:text-amber-400 shrink-0">${esc(label)}</span>
      <div class="vk-ticker-viewport">
        <div class="vk-ticker-track" style="--vk-dur:${dur}s">${chips}${chips}</div>
      </div>
      <select id="vkTkMode" aria-label="Ambient bar mode" class="px-1.5 py-0.5 rounded-lg text-[10px] font-bold bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 shrink-0">
        <option value="weak" ${mode === "weak" ? "selected" : ""}>Weak Words</option>
        <option value="classics" ${mode === "classics" ? "selected" : ""}>Classics</option>
        <option value="cognates" ${mode === "cognates" ? "selected" : ""}>Root Bridges</option>
      </select>
      <button type="button" id="vkTkPause" class="px-2 py-0.5 rounded-lg text-[10px] font-bold border border-editorialBorder dark:border-slate-700 shrink-0">${prefs.barPaused ? "▶" : "⏸"}</button>
      <button type="button" id="vkTkHide" class="px-1.5 py-0.5 rounded-lg text-[10px] font-bold opacity-60 hover:opacity-100 shrink-0" title="Minimize">✕</button>`;

    bar.querySelectorAll("[data-tk-i]").forEach((b) => {
      b.onclick = () => {
        const it = items[Number(b.dataset.tkI)];
        if (!it) return;
        if (mode === "weak" && it.speak && typeof speakText === "function") speakText(it.speak, lid);
        else it.detail();
      };
    });
    document.getElementById("vkTkMode").onchange = (e) => { prefs.barMode = e.target.value; savePrefs(); renderAmbientBar(); };
    document.getElementById("vkTkPause").onclick = () => { prefs.barPaused = !prefs.barPaused; savePrefs(); renderAmbientBar(); };
    document.getElementById("vkTkHide").onclick = () => { prefs.barHidden = true; savePrefs(); renderAmbientBar(); };
  }

  /* -------------------- 6. Global Command Palette (Ctrl+K or /) -------------------- */
  let cmdActiveIdx = 0, cmdHits = [];
  function ensureCmdPalette() {
    if (document.getElementById("vkCmdBackdrop")) return;
    const div = document.createElement("div");
    div.id = "vkCmdBackdrop";
    div.className = "vk-cmd-bd hidden";
    div.innerHTML = `
      <div class="vk-cmd-box" role="dialog" aria-modal="true" aria-label="VakYatra Instant Lookup">
        <div class="vk-cmd-inrow">
          <span>🔍</span>
          <input id="vkCmdInput" type="search" class="vk-cmd-input" placeholder="Search active deck or grammar (script, roman, English)..." />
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
  function closeCmdPalette() { document.getElementById("vkCmdBackdrop")?.classList.add("hidden"); }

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
    if (!hits.length) { res.innerHTML = `<div style="padding:24px;text-align:center;opacity:.65;font-size:13px">No matches in ${state.langId.toUpperCase()} ${state.level}.</div>`; return; }
    res.innerHTML = hits.map((h, i) => `
      <div class="vk-cmd-item ${i === cmdActiveIdx ? "active" : ""}" data-vci="${i}">
        <div style="min-width:0">
          <div class="script-${state.langId}" style="font-weight:700;font-size:15px">${esc(h.title)}</div>
          <div style="font-size:12px;opacity:.72;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:470px">${esc(h.sub)}</div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          <button type="button" data-vcsay="${i}" class="px-2 py-1 rounded-lg bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 text-xs">🔊</button>
          <span class="vk-cmd-tag">${esc(h.kind)}</span>
        </div>
      </div>`).join("");
    res.querySelectorAll("[data-vcsay]").forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); const h = cmdHits[Number(b.dataset.vcsay)]; if (h && typeof speakText === "function") speakText(h.type === "vocab" ? h.item.word : (h.item.example || h.item.title), state.langId); };
    });
    res.querySelectorAll(".vk-cmd-item").forEach((el) => {
      el.onclick = () => {
        const h = cmdHits[Number(el.dataset.vci)]; if (!h) return;
        closeCmdPalette();
        if (h.type === "vocab") {
          state.searchQuery = ""; state.topicFilter = "ALL"; state.srsFilter = "ALL"; state.shuffledIds = null;
          if (typeof setTab === "function") setTab("vocab");
          state.vocabView = "flashcard";
          const pos = getFilteredVocab().findIndex((x) => x.id === h.item.id);
          state.cardIndexInSet = pos >= 0 ? pos : 0; state.vocabFlipped = false;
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
    btn.id = "vkBtnQuickSearch"; btn.type = "button"; btn.title = "Instant Search (Ctrl+K or /)";
    btn.className = "px-2.5 py-1.5 rounded-xl text-xs font-bold bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-saffron transition flex items-center gap-1.5";
    btn.innerHTML = `<span>🔍</span><span class="vk-cmd-kbd">Ctrl+K</span>`;
    btn.onclick = () => openCmdPalette("");
    bar.insertAdjacentElement("beforebegin", btn);
  }

  /* -------------------- 7. 12-Week Heatmap, Weakspots & Anki Export -------------------- */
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
    return `<div id="vkHeatmapBlock" class="space-y-2 pt-3 border-t border-editorialBorder dark:border-slate-700"><div class="flex items-center justify-between text-xs"><span class="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">12-Week Consistency Heatmap</span><span class="font-bold text-royal dark:text-amber-400">${total84} Reviews (84d)</span></div><div class="vk-hm-grid">${cols.join("")}</div></div>`;
  }

  function exportAnkiTSV(mode) {
    let rows = [];
    const deck = typeof getActiveVocabDeck === "function" ? getActiveVocabDeck().items || [] : [];
    if (mode === "deck") rows = deck.map((c) => [`${c.word} (${c.roman})`, `${c.meaning} [${c.pos || ""} ${c.topic || ""}]`.trim(), c.example ? `${c.example} — ${c.exampleMeaning || ""}` : (c.note || "")]);
    else if (mode === "mastered") rows = deck.filter((c) => isMasteredFast(c.id)).map((c) => [`${c.word} (${c.roman})`, c.meaning, c.example || ""]);
    else if (mode === "errors") rows = Object.values((state.retentionState && state.retentionState.errorLog) || {}).filter((e) => e && e.langId === state.langId).map((e) => [`${e.word} (${e.roman || ""})`, e.meaning || "", `Misses: ${e.misses || 1}`]);
    if (!rows.length) { if (typeof showToast === "function") showToast("No cards available for this Anki export.", "⚠️"); return; }
    const tsv = rows.map((r) => r.map((x) => String(x || "").replace(/\t|\r|\n/g, " ")).join("\t")).join("\n");
    const blob = new Blob(["\uFEFF" + tsv], { type: "text/tab-separated-values;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `vakyatra_${state.langId}_${state.level}_${mode}_anki.tsv`; a.click();
    if (typeof showToast === "function") showToast(`Exported ${rows.length.toLocaleString()} cards to Anki TSV!`, "⬇");
  }

  function enhanceModals() {
    const dataBody = document.querySelector("#dataModal .overflow-y-auto");
    if (dataBody) {
      document.getElementById("vkHeatmapBlock")?.remove();
      dataBody.insertAdjacentHTML("beforeend", buildHeatmapHTML());
      if (!document.getElementById("vkAnkiBlock")) {
        const div = document.createElement("div");
        div.id = "vkAnkiBlock"; div.className = "space-y-2.5 pt-3 border-t border-editorialBorder dark:border-slate-700";
        div.innerHTML = `<h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Anki Export (UTF-8 TSV)</h4><div class="flex flex-wrap gap-2"><button type="button" id="vkAnkiDeck" class="px-3 py-2 rounded-xl bg-ivory dark:bg-slate-700 border border-editorialBorder dark:border-slate-600 text-xs font-bold hover:border-saffron transition">⬇ Active Level Deck</button><button type="button" id="vkAnkiMast" class="px-3 py-2 rounded-xl bg-ivory dark:bg-slate-700 border border-editorialBorder dark:border-slate-600 text-xs font-bold hover:border-saffron transition">⬇ Mastered Cards</button><button type="button" id="vkAnkiErr" class="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold transition">⬇ Active Error Log</button></div>`;
        dataBody.appendChild(div);
        document.getElementById("vkAnkiDeck").onclick = () => exportAnkiTSV("deck");
        document.getElementById("vkAnkiMast").onclick = () => exportAnkiTSV("mastered");
        document.getElementById("vkAnkiErr").onclick = () => exportAnkiTSV("errors");
      }
    }
    const errBody = document.getElementById("errorLogBody");
    if (errBody && !document.getElementById("vkWeakspots")) {
      const errs = Object.values((state.retentionState && state.retentionState.errorLog) || {}).filter((e) => e && e.langId === state.langId);
      if (errs.length) {
        const leeches = errs.filter((e) => (Number(e.misses) || 0) >= 4).length;
        const byLv = {};
        errs.forEach((e) => { const lv = e.level || "A1"; byLv[lv] = (byLv[lv] || 0) + (Number(e.misses) || 1); });
        const sorted = Object.entries(byLv).sort((a, b) => b[1] - a[1]);
        const maxV = sorted[0] ? sorted[0][1] : 1;
        const box = document.createElement("div");
        box.id = "vkWeakspots"; box.className = "p-3.5 rounded-2xl bg-ivory dark:bg-slate-900/70 border border-editorialBorder dark:border-slate-700 space-y-2 mb-3";
        box.innerHTML = `<div class="flex items-center justify-between text-[11px] font-bold"><span class="uppercase tracking-wider text-slate-500">Weakspot Forensics (${state.langId.toUpperCase()})</span><span class="${leeches ? "text-rose-600 dark:text-rose-400" : "text-emerald-600"}">${leeches ? `⚠ ${leeches} Leech${leeches > 1 ? "es" : ""}` : "0 Leeches"}</span></div>${sorted.map(([lv, cnt]) => `<div class="flex items-center gap-2 text-xs"><span class="w-8 font-bold">${esc(lv)}</span><div class="vk-bar-track"><div class="vk-bar-fill" style="width:${Math.round((cnt / maxV) * 100)}%"></div></div><span class="w-12 text-right font-semibold opacity-75">${cnt} err</span></div>`).join("")}`;
        errBody.insertBefore(box, errBody.firstChild);
      }
    }
  }

  ["openDataModal", "openErrorLogModal"].forEach((fn) => {
    if (typeof window[fn] === "function") {
      const orig = window[fn];
      window[fn] = function (...a) { const o = orig.apply(this, a); setTimeout(enhanceModals, 30); return o; };
    }
  });

  ["selectLanguage", "selectLevel", "setTab"].forEach((fn) => {
    if (typeof window[fn] === "function") {
      const orig = window[fn];
      window[fn] = function (...a) {
        const o = orig.apply(this, a);
        setTimeout(() => { renderApHud(); renderAmbientBar(); }, 60);
        return o;
      };
    }
  });

  /* -------------------- 8. Live Creative AI Hydration for 2-Blank & 3-Blank GRE Questions -------------------- */
  window.__vkHydrateCreativeGRE = function (q) {
    if (!q || q.kind !== "gre_tc" || q._aiRequested || !Array.isArray(q.blanks) || q.blanks.length < 2) return;
    q._aiRequested = true;
    const payload = {
      mode: "gre_tc",
      language: q.langName || state.langId,
      langId: q.langId || state.langId,
      level: state.level || "A1",
      items: q.blanks.map((b) => ({ word: b.word, roman: b.roman, meaning: b.shortM || b.meaning, pos: b.pos }))
    };
    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || !data.passage) return;
        q.aiPassage = data.passage;
        q.aiRoman = data.roman || "";
        q.aiTranslation = data.translation || "";
        q.aiLogic = data.logicNote || "";
        if (q.aiLogic) q.explain = `${q.aiLogic} · ${q.explain}`;
        if (state.activeTab === "quiz" && typeof renderWorkspace === "function") renderWorkspace();
      })
      .catch(() => {});
  };

  /* -------------------- 9. Swipe, Keyboard Shortcuts, Display Mode & Boot -------------------- */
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
      window.setDisplayMode(order[(order.indexOf((state && state.displayMode) || "both") + 1) % 3]);
    };
  }

  function boot() {
    injectStyles();
    if (typeof migrateLegacyMasteryRecords === 'function') migrateLegacyMasteryRecords();
    injectHeaderSearchButton();

    const ws = document.getElementById("workspace");
    if (ws && !ws.dataset.vkSwipeBound) {
      ws.dataset.vkSwipeBound = "1";
      let sx = 0, sy = 0;
      ws.addEventListener("touchstart", (e) => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
      ws.addEventListener("touchend", (e) => {
        if (state.activeTab !== "vocab" || state.vocabView !== "flashcard" || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.5 && typeof navVocab === "function") navVocab(dx < 0 ? 1 : -1);
      }, { passive: true });
    }

    document.addEventListener("keydown", (e) => {
      if (document.getElementById("vkRecallModal")?.classList.contains("open")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openCmdPalette(""); return; }
      if (e.key === "Escape") {
        closeCmdPalette();
        document.getElementById("vkRuleModalBd")?.classList.add("hidden");
        document.getElementById("vkSrsDueBd")?.classList.add("hidden");
        return;
      }
      const inInput = document.activeElement && ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName);
      const anyOpen = ["vkCmdBackdrop", "vkRuleModalBd", "vkSrsDueBd"].some((id) => {
        const n = document.getElementById(id); return n && !n.classList.contains("hidden");
      });
      if (anyOpen && !inInput) { e.stopImmediatePropagation(); return; }
      if (!inInput && e.key === "/" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); openCmdPalette(""); }
    }, true);

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
    }

    let scheduled = false;
    const kick = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        renderApHud();
        enhanceVocabUI();
        renderAmbientBar();
      });
    };
    if (window.VakYatraUnified && typeof window.VakYatraUnified.registerCallback === "function") {
      window.VakYatraUnified.registerCallback(kick);
    } else if (ws) {
      new MutationObserver(kick).observe(ws, { childList: true, subtree: true });
    }
    const studyEl = document.getElementById("studyAppView");
    if (!(window.VakYatraUnified && window.VakYatraUnified.registerCallback) && studyEl) new MutationObserver(kick).observe(studyEl, { attributes: true, attributeFilter: ["class"] });

    kick();
    setTimeout(kick, 450);
  }

  window.VakYatraPeak = { openCmdPalette, exportAnkiTSV, renderAmbientBar, renderApHud };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();