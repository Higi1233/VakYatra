/* =========================================================================
 * VakYatra — VerbaVia Smart Feature Suite (v1.0)
 * =========================================================================
 *  1. Language-Aware IPA Engine (/.../) + Toggle on Flashcards
 *  2. Color-Coded Gender & Grammatical Class Tags (M / F / N)
 *  3. Interactive 9-Language Verb Conjugation Studio (Tables + MCQ & Typing Drill)
 *  4. Timed Harder Canon Mock Exams (A1-C2, 4 Non-Speaking Sections + Autosave)
 *  5. Clean Semantic URL Routing (/hindi/a1, /urdu/b2, etc.) & Dynamic Tab Title
 * ========================================================================= */
(() => {
  const PREFS_KEY = "vakyatra_vv_prefs_v1";
  const EXAM_SNAP_KEY = "vakyatra_canon_exam_snap_v1";
  const EXAM_HIST_KEY = "vakyatra_canon_exam_hist_v1";

  const DEFAULT_PREFS = { showIPA: true };
  let prefs = (() => {
    try { return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(PREFS_KEY) || "null") || {}) }; }
    catch { return { ...DEFAULT_PREFS }; }
  })();
  function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {} }

  function loadExamHist() {
    try { return JSON.parse(localStorage.getItem(EXAM_HIST_KEY) || "{}") || {}; }
    catch { return {}; }
  }
  function saveExamHist(h) { try { localStorage.setItem(EXAM_HIST_KEY, JSON.stringify(h)); } catch {} }

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "\x26amp;")
      .replace(/</g, "\x26lt;")
      .replace(/>/g, "\x26gt;")
      .replace(/"/g, "\x26quot;");
  }

  function normCmp(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[\u0964\u0965.,!?'"()\-]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function speak(text, langId) {
    if (!text) return;
    if (typeof window.speakText === "function") {
      window.speakText(text, langId || (typeof state !== "undefined" ? state.langId : "hi"));
    }
  }

  function toast(msg, icon = "✨") {
    if (typeof window.showToast === "function") window.showToast(msg, icon);
  }

  /* -------------------- 1. Language-Aware ISO/Roman -> IPA Converter -------------------- */
  function toIPA(roman, langId) {
    const raw = String(roman || "").trim();
    if (!raw) return "";
    let s = raw.toLowerCase();

    // Multi-char sequences first (ordered longest -> shortest)
    const multi = [
      ["kṣ", "kʂ"], ["jñ", "ɡj"], ["chh", "tʃʰ"], ["shh", "ʂ"],
      ["kh", "kʰ"], ["gh", "ɡʱ"], ["ch", "tʃ"], ["jh", "dʒʱ"],
      ["ṭh", "ʈʰ"], ["ḍh", "ɖʱ"], ["th", "t̪ʰ"], ["dh", "d̪ʱ"],
      ["ph", "pʰ"], ["bh", "bʱ"], ["ṛh", "ɽʱ"], ["sh", "ʃ"],
      ["ng", "ŋɡ"], ["ny", "ɲ"], ["ai", "ɛː"], ["au", "ɔː"],
      ["ḵẖ", "x"], ["kẖ", "x"], ["zh", "ʒ"]
    ];
    for (const [a, b] of multi) s = s.split(a).join(b);

    // Language-specific refinements
    if (langId === "sa") {
      s = s.replace(/ɡj/g, "dʑɲ").replace(/ɛː/g, "əi").replace(/ɔː/g, "əu");
    } else if (langId === "bn") {
      s = s.replace(/ô/g, "ɔ").replace(/v/g, "bʱ");
    } else if (langId === "ta" || langId === "ml") {
      s = s.replace(/ḻ/g, "ɻ").replace(/ṟ/g, "r").replace(/ṉ/g, "n").replace(/ṇ/g, "ɳ").replace(/ḷ/g, "ɭ");
    } else if (langId === "ur") {
      s = s.replace(/ġ/g, "ɣ").replace(/q/g, "q").replace(/x/g, "x");
    }

    // Single-character ISO 15919 / IAST -> IPA mapping
    const map = {
      "ā": "ɑː", "ī": "iː", "ū": "uː", "ē": "eː", "ō": "oː",
      "ṛ": "r̩", "ṝ": "r̩ː", "ḷ": "ɭ", "ṭ": "ʈ", "ḍ": "ɖ",
      "ṇ": "ɳ", "ṅ": "ŋ", "ñ": "ɲ", "ś": "ɕ", "ṣ": "ʂ",
      "ḥ": "h", "ṁ": "̃", "ṃ": "̃", "̃": "̃", "c": "tʃ",
      "j": "dʒ", "g": "ɡ", "v": "ʋ", "y": "j", "r": "ɾ",
      "a": (langId === "hi" || langId === "ur" || langId === "mr" || langId === "sa") ? "ə" : "a",
      "t": "t̪", "d": "d̪"
    };
    let out = "";
    for (const ch of Array.from(s)) {
      out += Object.prototype.hasOwnProperty.call(map, ch) ? map[ch] : ch;
    }
    out = out.replace(/̃+/g, "̃").replace(/\s+/g, " ").trim();
    return out ? `/${out}/` : "";
  }

  /* -------------------- 2. 9-Language Verb Conjugation Database -------------------- */
  const CONJ_DB = {
    hi: {
      title: "Hindi Verb Conjugation (क्रिया रूप)",
      tenses: ["Habitual Present", "Simple Past", "Future", "Subjunctive"],
      verbs: [
        {
          inf: "करना", rom: "karnā", en: "to do",
          forms: {
            "Habitual Present": [["मैं (m.)", "करता हूँ", "kartā hū̃"], ["मैं (f.)", "करती हूँ", "kartī hū̃"], ["तुम (m.)", "करते हो", "karte ho"], ["आप", "करते हैं", "karte haĩ"], ["वह (m.)", "करता है", "kartā hai"], ["वह (f.)", "करती है", "kartī hai"]],
            "Simple Past": [["मैंने (m.obj)", "किया", "kiyā"], ["मैंने (f.obj)", "की", "kī"], ["हमने (m.pl)", "किए", "kie"], ["आपने (f.pl)", "कीं", "kī̃"]],
            "Future": [["मैं (m.)", "करूँगा", "karū̃gā"], ["मैं (f.)", "करूँगी", "karū̃gī"], ["तुम (m.)", "करोगे", "karoge"], ["आप", "करेंगे", "kareṅge"], ["वह (m.)", "करेगा", "karegā"], ["वह (f.)", "करेगी", "karegī"]],
            "Subjunctive": [["मैं", "करूँ", "karū̃"], ["तुम", "करो", "karo"], ["आप / वे", "करें", "karẽ"], ["वह", "करे", "kare"]]
          }
        },
        {
          inf: "जाना", rom: "jānā", en: "to go",
          forms: {
            "Habitual Present": [["मैं (m.)", "जाता हूँ", "jātā hū̃"], ["मैं (f.)", "जाती हूँ", "jātī hū̃"], ["तुम", "जाते हो", "jāte ho"], ["आप / हम", "जाते हैं", "jāte haĩ"], ["वह (m.)", "जाता है", "jātā hai"], ["वह (f.)", "जाती है", "jātī hai"]],
            "Simple Past": [["मैं / वह (m.sg)", "गया", "gayā"], ["मैं / वह (f.sg)", "गई", "gaī"], ["हम / वे (m.pl)", "गए", "gae"], ["वे (f.pl)", "गईं", "gaī̃"]],
            "Future": [["मैं (m.)", "जाऊँगा", "jāū̃gā"], ["मैं (f.)", "जाऊँगी", "jāū̃gī"], ["तुम (m.)", "जाओगे", "jāoge"], ["आप / हम", "जाएँगे", "jāeṅge"], ["वह (m.)", "जाएगा", "jāegā"], ["वह (f.)", "जाएगी", "jāegī"]],
            "Subjunctive": [["मैं", "जाऊँ", "jāū̃"], ["तुम", "जाओ", "jāo"], ["आप / वे", "जाएँ", "jāẽ"], ["वह", "जाए", "jāe"]]
          }
        },
        {
          inf: "बोलना", rom: "bolnā", en: "to speak",
          forms: {
            "Habitual Present": [["मैं (m.)", "बोलता हूँ", "boltā hū̃"], ["मैं (f.)", "बोलती हूँ", "boltī hū̃"], ["तुम", "बोलते हो", "bolte ho"], ["आप", "बोलते हैं", "bolte haĩ"], ["वह (m.)", "बोलता है", "boltā hai"], ["वह (f.)", "बोलती है", "boltī hai"]],
            "Simple Past": [["मैं / वह (m.)", "बोला", "bolā"], ["मैं / वह (f.)", "बोली", "bolī"], ["हम / वे (m.pl)", "बोले", "bole"], ["वे (f.pl)", "बोलीं", "bolī̃"]],
            "Future": [["मैं (m.)", "बोलूँगा", "bolū̃gā"], ["मैं (f.)", "बोलूँगी", "bolū̃gī"], ["तुम (m.)", "बोलोगे", "bologe"], ["आप", "बोलेंगे", "boleṅge"], ["वह (m.)", "बोलेगा", "bolegā"], ["वह (f.)", "बोलेगी", "bolegī"]],
            "Subjunctive": [["मैं", "बोलूँ", "bolū̃"], ["तुम", "बोलो", "bolo"], ["आप", "बोलें", "bolẽ"], ["वह", "बोले", "bole"]]
          }
        }
      ]
    },
    ur: {
      title: "Urdu Verb Conjugation (گردانے افعال)",
      tenses: ["Habitual Present", "Simple Past", "Future", "Subjunctive"],
      verbs: [
        {
          inf: "کرنا", rom: "karnā", en: "to do",
          forms: {
            "Habitual Present": [["میں (m.)", "کرتا ہوں", "kartā hūṅ"], ["میں (f.)", "کرتی ہوں", "kartī hūṅ"], ["تم", "کرتے ہو", "karte ho"], ["آپ", "کرتے ہیں", "karte haiṅ"], ["وہ (m.)", "کرتا ہے", "kartā hai"], ["وہ (f.)", "کرتی ہے", "kartī hai"]],
            "Simple Past": [["میں نے (m.sg)", "کیا", "kiyā"], ["میں نے (f.sg)", "کی", "kī"], ["ہم نے (m.pl)", "کیے", "kiye"], ["آپ نے (f.pl)", "کیں", "kīṅ"]],
            "Future": [["میں (m.)", "کروں گا", "karūṅgā"], ["میں (f.)", "کروں گی", "karūṅgī"], ["تم (m.)", "کرو گے", "karoge"], ["آپ", "کریں گے", "kareṅge"], ["وہ (m.)", "کرے گا", "karegā"], ["وہ (f.)", "کرے گی", "karegī"]],
            "Subjunctive": [["میں", "کروں", "karūṅ"], ["تم", "کرو", "karo"], ["آپ", "کریں", "kareṅ"], ["وہ", "کرے", "kare"]]
          }
        },
        {
          inf: "جانا", rom: "jānā", en: "to go",
          forms: {
            "Habitual Present": [["میں (m.)", "جاتا ہوں", "jātā hūṅ"], ["میں (f.)", "جاتی ہوں", "jātī hūṅ"], ["تم", "جاتے ہو", "jāte ho"], ["آپ", "جاتے ہیں", "jāte haiṅ"], ["وہ (m.)", "جاتا ہے", "jātā hai"], ["وہ (f.)", "جاتی ہے", "jātī hai"]],
            "Simple Past": [["وہ (m.sg)", "گیا", "gayā"], ["وہ (f.sg)", "گئی", "gaī"], ["ہم / وہ (m.pl)", "گئے", "gaye"], ["وہ (f.pl)", "گئیں", "gaīṅ"]],
            "Future": [["میں (m.)", "جاؤں گا", "jāūṅgā"], ["میں (f.)", "جاؤں گی", "jāūṅgī"], ["تم (m.)", "جاؤ گے", "jāoge"], ["آپ", "جائیں گے", "jāeṅge"], ["وہ (m.)", "جائے گا", "jāegā"], ["وہ (f.)", "جائے گی", "jāegī"]],
            "Subjunctive": [["میں", "جاؤں", "jāūṅ"], ["تم", "جاؤ", "jāo"], ["آپ", "جائیں", "jāeṅ"], ["وہ", "جائے", "jāe"]]
          }
        },
        {
          inf: "لکھنا", rom: "likhnā", en: "to write",
          forms: {
            "Habitual Present": [["میں (m.)", "لکھتا ہوں", "likhtā hūṅ"], ["میں (f.)", "لکھتی ہوں", "likhtī hūṅ"], ["آپ", "لکھتے ہیں", "likhte haiṅ"], ["وہ (m.)", "لکھتا ہے", "likhtā hai"]],
            "Simple Past": [["میں نے (m.sg)", "لکھا", "likhā"], ["میں نے (f.sg)", "لکھی", "likhī"], ["ہم نے (m.pl)", "لکھے", "likhe"]],
            "Future": [["میں (m.)", "لکھوں گا", "likhūṅgā"], ["میں (f.)", "لکھوں گی", "likhūṅgī"], ["آپ", "لکھیں گے", "likheṅge"], ["وہ (m.)", "لکھے گا", "likhegā"]],
            "Subjunctive": [["میں", "لکھوں", "likhūṅ"], ["تم", "لکھو", "likho"], ["آپ", "لکھیں", "likheṅ"], ["وہ", "لکھے", "likhe"]]
          }
        }
      ]
    },
    ta: {
      title: "Tamil Verb Conjugation (வினைச்சொல் விகாரம்)",
      tenses: ["Present", "Past", "Future"],
      verbs: [
        {
          inf: "படி (Strong)", rom: "paṭi", en: "to study / read",
          forms: {
            "Present": [["நான் (I)", "படிக்கிறேன்", "paṭikkiṟēṉ"], ["நீ (You)", "படிக்கிறாய்", "paṭikkiṟāy"], ["அவன் (He)", "படிக்கிறான்", "paṭikkiṟāṉ"], ["அவள் (She)", "படிக்கிறாள்", "paṭikkiṟāḷ"], ["நீங்கள் (You pl.)", "படிக்கிறீர்கள்", "paṭikkiṟīrkaḷ"], ["நாம் (We)", "படிக்கிறோம்", "paṭikkiṟōm"]],
            "Past": [["நான்", "படித்தேன்", "paṭittēṉ"], ["நீ", "படித்தாய்", "paṭittāy"], ["அவன்", "படித்தான்", "paṭittāṉ"], ["அவள்", "படித்தாள்", "paṭittāḷ"], ["நீங்கள்", "படித்தீர்கள்", "paṭittīrkaḷ"], ["நாம்", "படித்தோம்", "paṭittōm"]],
            "Future": [["நான்", "படிப்பேன்", "paṭippēṉ"], ["நீ", "படிப்பாய்", "paṭippāy"], ["அவன்", "படிப்பான்", "paṭippāṉ"], ["அவள்", "படிப்பாள்", "paṭippāḷ"], ["நீங்கள்", "படிப்பீர்கள்", "paṭippīrkaḷ"], ["நாம்", "படிப்போம்", "paṭippōm"]]
          }
        },
        {
          inf: "செய் (Weak)", rom: "cey", en: "to do",
          forms: {
            "Present": [["நான்", "செய்கிறேன்", "ceykiṟēṉ"], ["அவன்", "செய்கிறான்", "ceykiṟāṉ"], ["அவள்", "செய்கிறாள்", "ceykiṟāḷ"], ["நீங்கள்", "செய்கிறீர்கள்", "ceykiṟīrkaḷ"], ["நாம்", "செய்கிறோம்", "ceykiṟōm"], ["அது (It)", "செய்கிறது", "ceykiṟatu"]],
            "Past": [["நான்", "செய்தேன்", "ceytēṉ"], ["அவன்", "செய்தான்", "ceytāṉ"], ["அவள்", "செய்தாள்", "ceytāḷ"], ["நீங்கள்", "செய்தீர்கள்", "ceytīrkaḷ"], ["நாம்", "செய்தோம்", "ceytōm"], ["அது", "செய்தது", "ceytatu"]],
            "Future": [["நான்", "செய்வேன்", "ceyvēṉ"], ["அவன்", "செய்வான்", "ceyvāṉ"], ["அவள்", "செய்வாள்", "ceyvāḷ"], ["நீங்கள்", "செய்வீர்கள்", "ceyvīrkaḷ"], ["நாம்", "செய்வோம்", "ceyvōm"], ["அது", "செய்யும்", "ceyyum"]]
          }
        },
        {
          inf: "போ (Irregular)", rom: "pō", en: "to go",
          forms: {
            "Present": [["நான்", "போகிறேன்", "pōkiṟēṉ"], ["அவன்", "போகிறான்", "pōkiṟāṉ"], ["அவள்", "போகிறாள்", "pōkiṟāḷ"], ["நீங்கள்", "போகிறீர்கள்", "pōkiṟīrkaḷ"], ["நாம்", "போகிறோம்", "pōkiṟōm"]],
            "Past": [["நான்", "போனேன்", "pōṉēṉ"], ["அவன்", "போனான்", "pōṉāṉ"], ["அவள்", "போனாள்", "pōṉāḷ"], ["நீங்கள்", "போனீர்கள்", "pōṉīrkaḷ"], ["நாம்", "போனோம்", "pōṉōm"]],
            "Future": [["நான்", "போவேன்", "pōvēṉ"], ["அவன்", "போவான்", "pōvāṉ"], ["அவள்", "போவாள்", "pōvāḷ"], ["நீங்கள்", "போவீர்கள்", "pōvīrkaḷ"], ["நாம்", "போவோம்", "pōvōm"]]
          }
        }
      ]
    },
    te: {
      title: "Telugu Verb Conjugation (క్రియా రూపాలు)",
      tenses: ["Present Cont.", "Past", "Future / Habitual"],
      verbs: [
        {
          inf: "చేయు", rom: "cēyu", en: "to do",
          forms: {
            "Present Cont.": [["నేను (I)", "చేస్తున్నాను", "cēstunnānu"], ["నువ్వు (You)", "చేస్తున్నావు", "cēstunnāvu"], ["అతను (He)", "చేస్తున్నాడు", "cēstunnāḍu"], ["ఆమె / అది (She/It)", "చేస్తున్నది", "cēstunnadi"], ["మీరు (You pol.)", "చేస్తున్నారు", "cēstunnāru"], ["మనం (We)", "చేస్తున్నాము", "cēstunnāmu"]],
            "Past": [["నేను", "చేశాను", "cēśānu"], ["నువ్వు", "చేశావు", "cēśāvu"], ["అతను", "చేశాడు", "cēśāḍu"], ["ఆమె / అది", "చేసింది", "cēsindi"], ["మీరు", "చేశారు", "cēśāru"], ["మనం", "చేశాము", "cēśāmu"]],
            "Future / Habitual": [["నేను", "చేస్తాను", "cēstānu"], ["నువ్వు", "చేస్తావు", "cēstāvu"], ["అతను", "చేస్తాడు", "cēstāḍu"], ["ఆమె / అది", "చేస్తుంది", "cēstundi"], ["మీరు", "చేస్తారు", "cēstāru"], ["మనం", "చేస్తాము", "cēstāmu"]]
          }
        },
        {
          inf: "వెళ్ళు", rom: "veḷḷu", en: "to go",
          forms: {
            "Present Cont.": [["నేను", "వెళ్తున్నాను", "veḷtunnānu"], ["అతను", "వెళ్తున్నాడు", "veḷtunnāḍu"], ["ఆమె / అది", "వెళ్తున్నది", "veḷtunnadi"], ["మీరు", "వెళ్తున్నారు", "veḷtunnāru"], ["మనం", "వెళ్తున్నాము", "veḷtunnāmu"]],
            "Past": [["నేను", "వెళ్ళాను", "veḷḷānu"], ["అతను", "వెళ్ళాడు", "veḷḷāḍu"], ["ఆమె / అది", "వెళ్ళింది", "veḷḷindi"], ["మీరు", "వెళ్ళారు", "veḷḷāru"], ["మనం", "వెళ్ళాము", "veḷḷāmu"]],
            "Future / Habitual": [["నేను", "వెళ్తాను", "veḷtānu"], ["అతను", "వెళ్తాడు", "veḷtāḍu"], ["ఆమె / అది", "వెళ్తుంది", "veḷtundi"], ["మీరు", "వెళ్తారు", "veḷtāru"], ["మనం", "వెళ్తాము", "veḷtāmu"]]
          }
        }
      ]
    },
    kn: {
      title: "Kannada Verb Conjugation (ಕ್ರಿಯಾಪದ ರೂಪಗಳು)",
      tenses: ["Present / Future", "Past", "Negative"],
      verbs: [
        {
          inf: "ಮಾಡು", rom: "māḍu", en: "to do",
          forms: {
            "Present / Future": [["ನಾನು (I)", "ಮಾಡುತ್ತೇನೆ", "māḍuttēne"], ["ನೀನು (You)", "ಮಾಡುತ್ತೀಯೆ", "māḍuttīye"], ["ಅವನು (He)", "ಮಾಡುತ್ತಾನೆ", "māḍuttāne"], ["ಅವಳು (She)", "ಮಾಡುತ್ತಾಳೆ", "māḍuttāḷe"], ["ನೀವು (You pol.)", "ಮಾಡುತ್ತೀರಿ", "māḍuttīri"], ["ನಾವು (We)", "ಮಾಡುತ್ತೇವೆ", "māḍuttēve"]],
            "Past": [["ನಾನು", "ಮಾಡಿದೆನು", "māḍidenu"], ["ಅವನು", "ಮಾಡಿದನು", "māḍidanu"], ["ಅವಳು", "ಮಾಡಿದಳು", "māḍidaḷu"], ["ನೀವು", "ಮಾಡಿದಿರಿ", "māḍidiri"], ["ನಾವು", "ಮಾಡಿದೆವು", "māḍidevu"], ["ಅದು (It)", "ಮಾಡಿತು", "māḍitu"]],
            "Negative": [["Habitual Neg.", "ಮಾಡುವುದಿಲ್ಲ", "māḍuvudilla"], ["Past Neg.", "ಮಾಡಲಿಲ್ಲ", "māḍalilla"], ["Prohibitive", "ಮಾಡಬೇಡಿ", "māḍabēḍi"]]
          }
        },
        {
          inf: "ಹೋಗು", rom: "hōgu", en: "to go",
          forms: {
            "Present / Future": [["ನಾನು", "ಹೋಗುತ್ತೇನೆ", "hōguttēne"], ["ಅವನು", "ಹೋಗುತ್ತಾನೆ", "hōguttāne"], ["ಅವಳು", "ಹೋಗುತ್ತಾಳೆ", "hōguttāḷe"], ["ನೀವು", "ಹೋಗುತ್ತೀರಿ", "hōguttīri"], ["ನಾವು", "ಹೋಗುತ್ತೇವೆ", "hōguttēve"]],
            "Past": [["ನಾನು", "ಹೋದೆನು", "hōdenu"], ["ಅವನು", "ಹೋದನು", "hōdanu"], ["ಅವಳು", "ಹೋದಳು", "hōdaḷu"], ["ನೀವು", "ಹೋದಿರಿ", "hōdiri"], ["ನಾವು", "ಹೋದೆವು", "hōdevu"]],
            "Negative": [["Habitual Neg.", "ಹೋಗುವುದಿಲ್ಲ", "hōguvudilla"], ["Past Neg.", "ಹೋಗಲಿಲ್ಲ", "hōgalilla"], ["Prohibitive", "ಹೋಗಬೇಡಿ", "hōgabēḍi"]]
          }
        }
      ]
    },
    ml: {
      title: "Malayalam Verb Conjugation (Zero Person Agreement!)",
      tenses: ["All Tenses (Any Subject)"],
      verbs: [
        {
          inf: "ചെയ്യുക", rom: "ceyyuka", en: "to do",
          forms: {
            "All Tenses (Any Subject)": [["Present", "ചെയ്യുന്നു", "ceyyunnu"], ["Past", "ചെയ്തു", "ceytu"], ["Future / Habitual", "ചെയ്യും", "ceyyuṁ"], ["Present Neg.", "ചെയ്യുന്നില്ല", "ceyyunnilla"], ["Past Neg.", "ചെയ്തില്ല", "ceytilla"], ["Obligative (must)", "ചെയ്യണം", "ceyyaṇaṁ"]]
          }
        },
        {
          inf: "പോകുക", rom: "pōkuka", en: "to go",
          forms: {
            "All Tenses (Any Subject)": [["Present", "പോകുന്നു", "pōkunnu"], ["Past", "പോയി", "pōyi"], ["Future / Habitual", "പോകും", "pōkuṁ"], ["Present Neg.", "പോകുന്നില്ല", "pōkunnilla"], ["Past Neg.", "പോയില്ല", "pōyilla"], ["Obligative (must)", "പോകണം", "pōkaṇaṁ"]]
          }
        },
        {
          inf: "പഠിക്കുക", rom: "paṭhikkuka", en: "to study",
          forms: {
            "All Tenses (Any Subject)": [["Present", "പഠിക്കുന്നു", "paṭhikkunnu"], ["Past", "പഠിച്ചു", "paṭhiccu"], ["Future / Habitual", "പഠിക്കും", "paṭhikkuṁ"], ["Present Neg.", "പഠിക്കുന്നില്ല", "paṭhikkunnilla"], ["Past Neg.", "പഠിച്ചില്ല", "paṭhiccilla"], ["Obligative (must)", "പഠിക്കണം", "paṭhikkaṇaṁ"]]
          }
        }
      ]
    },
    sa: {
      title: "Sanskrit Verb Conjugation (तिङन्त लकाराः)",
      tenses: ["Laṭ (Present)", "Laṅ (Past)", "Lṛṭ (Future)", "Loṭ (Imperative)"],
      verbs: [
        {
          inf: "पठ् (1P)", rom: "paṭh", en: "to read / study",
          forms: {
            "Laṭ (Present)": [["सः (3sg)", "पठति", "paṭhati"], ["तौ (3du)", "पठतः", "paṭhataḥ"], ["ते (3pl)", "पठन्ति", "paṭhanti"], ["त्वम् (2sg)", "पठसि", "paṭhasi"], ["अहम् (1sg)", "पठामि", "paṭhāmi"], ["वयम् (1pl)", "पठामः", "paṭhāmaḥ"]],
            "Laṅ (Past)": [["सः", "अपठत्", "apaṭhat"], ["तौ", "अपठताम्", "apaṭhatām"], ["ते", "अपठन्", "apaṭhan"], ["त्वम्", "अपठः", "apaṭhaḥ"], ["अहम्", "अपठम्", "apaṭham"], ["वयम्", "अपठाम", "apaṭhāma"]],
            "Lṛṭ (Future)": [["सः", "पठिष्यति", "paṭhiṣyati"], ["ते", "पठिष्यन्ति", "paṭhiṣyanti"], ["त्वम्", "पठिष्यसि", "paṭhiṣyasi"], ["अहम्", "पठिष्यामि", "paṭhiṣyāmi"], ["वयम्", "पठिष्यामः", "paṭhiṣyāmaḥ"]],
            "Loṭ (Imperative)": [["सः", "पठतु", "paṭhatu"], ["ते", "पठन्तु", "paṭhantu"], ["त्वम्", "पठ", "paṭha"], ["अहम्", "पठानि", "paṭhāni"]]
          }
        },
        {
          inf: "गम् (1P)", rom: "gam", en: "to go",
          forms: {
            "Laṭ (Present)": [["सः", "गच्छति", "gacchati"], ["तौ", "गच्छतः", "gacchataḥ"], ["ते", "गच्छन्ति", "gacchanti"], ["त्वम्", "गच्छसि", "gacchasi"], ["अहम्", "गच्छामि", "gacchāmi"], ["वयम्", "गच्छामः", "gacchāmaḥ"]],
            "Laṅ (Past)": [["सः", "अगच्छत्", "agacchat"], ["ते", "अगच्छन्", "agacchan"], ["अहम्", "अगच्छम्", "agaccham"], ["वयम्", "अगच्छाम", "agacchāma"]],
            "Lṛṭ (Future)": [["सः", "गमिष्यति", "gamiṣyati"], ["ते", "गमिष्यन्ति", "gamiṣyanti"], ["अहम्", "गमिष्यामि", "gamiṣyāmi"], ["वयम्", "गमिष्यामः", "gamiṣyāmaḥ"]],
            "Loṭ (Imperative)": [["सः", "गच्छतु", "gacchatu"], ["ते", "गच्छन्तु", "gacchantu"], ["त्वम्", "गच्छ", "gaccha"], ["अहम्", "गच्छानि", "gacchāni"]]
          }
        },
        {
          inf: "कृ (8U)", rom: "kṛ", en: "to do",
          forms: {
            "Laṭ (Present)": [["सः (P)", "करोति", "karoti"], ["ते (P)", "कुर्वन्ति", "kurvanti"], ["अहम् (P)", "करोमि", "karomi"], ["सः (Ā)", "कुरुते", "kurute"], ["वयम् (P)", "कुर्मः", "kurmaḥ"]],
            "Laṅ (Past)": [["सः", "अकरोत्", "akarot"], ["ते", "अकुर्वन्", "akurvan"], ["अहम्", "अकरवम्", "akaravam"]],
            "Lṛṭ (Future)": [["सः", "करिष्यति", "kariṣyati"], ["ते", "करिष्यन्ति", "kariṣyanti"], ["अहम्", "करिष्यामि", "kariṣyāmi"]],
            "Loṭ (Imperative)": [["सः", "करोतु", "karotu"], ["त्वम्", "कुरु", "kuru"], ["अहम्", "करवाणि", "karavāṇi"]]
          }
        }
      ]
    },
    bn: {
      title: "Bengali Verb Conjugation (ক্রিয়ার কাল ও পুরুষ)",
      tenses: ["Simple Present", "Present Cont.", "Simple Past", "Future"],
      verbs: [
        {
          inf: "করা", rom: "korā", en: "to do",
          forms: {
            "Simple Present": [["আমি (I)", "করি", "kori"], ["তুমি (You fam.)", "করো", "koro"], ["আপনি (You hon.)", "করেন", "koren"], ["সে (He/She)", "করে", "kore"], ["তিনি (Hon.)", "করেন", "koren"]],
            "Present Cont.": [["আমি", "করছি", "korchi"], ["তুমি", "করছ", "korcho"], ["আপনি", "করছেন", "korchen"], ["সে", "করছে", "korche"]],
            "Simple Past": [["আমি", "করলাম", "korlām"], ["তুমি", "করলে", "korle"], ["আপনি", "করলেন", "korlen"], ["সে", "করল", "korlo"]],
            "Future": [["আমি", "করব", "korbo"], ["তুমি", "করবে", "korbe"], ["আপনি", "করবেন", "korben"], ["সে", "করবে", "korbe"]]
          }
        },
        {
          inf: "যাওয়া", rom: "jāoā", en: "to go",
          forms: {
            "Simple Present": [["আমি", "যাই", "jāi"], ["তুমি", "যাও", "jāo"], ["আপনি", "যান", "jān"], ["সে", "যায়", "jāy"]],
            "Present Cont.": [["আমি", "যাচ্ছি", "jācchi"], ["তুমি", "যাচ্ছ", "jāccho"], ["আপনি", "যাচ্ছেন", "jācchen"], ["সে", "যাচ্ছে", "jācche"]],
            "Simple Past": [["আমি", "গেলাম", "gelām"], ["তুমি", "গেলে", "gele"], ["আপনি", "গেলেন", "gelen"], ["সে", "গেল", "gelo"]],
            "Future": [["আমি", "যাব", "jābo"], ["তুমি", "যাবে", "jābe"], ["আপনি", "যাবেন", "jāben"], ["সে", "যাবে", "jābe"]]
          }
        }
      ]
    },
    mr: {
      title: "Marathi Verb Conjugation (क्रियापद रूपे)",
      tenses: ["Present", "Past", "Future"],
      verbs: [
        {
          inf: "करणे", rom: "karṇe", en: "to do",
          forms: {
            "Present": [["मी (m.)", "करतो", "karto"], ["मी (f.)", "करते", "karte"], ["तू (m.)", "करतोस", "kartos"], ["तुम्ही / आपण", "करतो / करता", "karto / kartā"], ["तो (He)", "करतो", "karto"], ["ती (She)", "करते", "karte"]],
            "Past": [["मी (m.obj)", "केला", "kelā"], ["मी (f.obj)", "केली", "kelī"], ["मी (n.obj)", "केले", "kele"], ["तू (n.obj)", "केलेस", "keles"]],
            "Future": [["मी", "करीन", "karīn"], ["तू", "करशील", "karśīl"], ["तो / ती / ते", "करेल", "karel"], ["आम्ही / आपण", "करू", "karū"], ["ते (They)", "करतील", "kartīl"]]
          }
        },
        {
          inf: "जाणे", rom: "jāṇe", en: "to go",
          forms: {
            "Present": [["मी (m.)", "जातो", "jāto"], ["मी (f.)", "जाते", "jāte"], ["तुम्ही", "जाता", "jātā"], ["आपण", "जातो", "jāto"], ["ते (They)", "जातात", "jātāt"]],
            "Past": [["मी (m.)", "गेलो", "gelo"], ["मी (f.)", "गेले", "gele"], ["तो", "गेला", "gelā"], ["ती", "गेली", "gelī"], ["ते (n.)", "गेले", "gele"]],
            "Future": [["मी", "जाईन", "jāīn"], ["तू", "जाशील", "jāśīl"], ["तो / ती", "जाईल", "jāīl"], ["आपण", "जाऊ", "jāū"], ["ते (They)", "जातील", "jātīl"]]
          }
        }
      ]
    }
  };

  /* -------------------- 3. Canon Mock Exam Metadata (NTS-I / CEFR Aligned, No Speaking) -------------------- */
  const CANON_EXAMS = {
    hi: { title: "Prabodh / Pragya · CEFR Canon Mock", org: "Central Hindi / NTS-I Standard" },
    ur: { title: "NCPUL / NTS-I Urdu Canon Mock", org: "CEFR-Aligned Proficiency Standard" },
    ta: { title: "Tamil Classical & NTS-I Canon Mock", org: "TVU / NTS-I Proficiency Standard" },
    te: { title: "Telugu NTS-I & Sahitya Canon Mock", org: "CIIL / NTS-I Proficiency Standard" },
    kn: { title: "Kannada NTS-I & Sahitya Canon Mock", org: "KSA / NTS-I Proficiency Standard" },
    ml: { title: "Malayalam CEFR & Literary Canon Mock", org: "Kerala / NTS-I Proficiency Standard" },
    sa: { title: "Praveśa → Śāstrī Vyākaraṇa Canon Mock", org: "Pāṇinian & CEFR Standard" },
    bn: { title: "Bangla CEFR & Chalit/Sādhu Canon Mock", org: "CEFR-Aligned Proficiency Standard" },
    mr: { title: "Marathi Balbodh & CEFR Canon Mock", org: "CEFR-Aligned Proficiency Standard" }
  };

  /* -------------------- 4. Clean Semantic Routing (/hindi/a1, /urdu/b2, etc.) -------------------- */
  const SLUG_TO_LANG = {
    hindi: "hi", hi: "hi", tamil: "ta", ta: "ta", telugu: "te", te: "te",
    kannada: "kn", kn: "kn", malayalam: "ml", ml: "ml", sanskrit: "sa", sa: "sa",
    bengali: "bn", bn: "bn", marathi: "mr", mr: "mr", urdu: "ur", ur: "ur"
  };
  const LANG_TO_SLUG = {
    hi: "hindi", ta: "tamil", te: "telugu", kn: "kannada",
    ml: "malayalam", sa: "sanskrit", bn: "bengali", mr: "marathi", ur: "urdu"
  };

  function syncUrlAndTitle() {
    if (typeof state === "undefined") return;
    if (/(?:access_token|refresh_token|code=|type=magiclink|error_description)/i.test(window.location.hash + window.location.search)) return;
    const studyEl = document.getElementById("studyAppView");
    if (!studyEl || studyEl.classList.contains("hidden")) return;
    const slug = LANG_TO_SLUG[state.langId] || state.langId;
    const lv = String(state.level || "A1").toLowerCase();
    const targetPath = `/${slug}/${lv}`;
    if (window.location.pathname !== targetPath && window.location.pathname !== "/") {
      try { window.history.replaceState({}, "", targetPath); } catch {}
    }
    const langObj = (typeof LANGUAGES !== "undefined" ? LANGUAGES.find((l) => l.id === state.langId) : null);
    if (langObj) {
      document.title = `${langObj.name} ${state.level} · VakYatra (वाक्यात्रा)`;
    }
  }

  function applyInitialSemanticRoute() {
    const parts = window.location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase().split("/").filter(Boolean);
    if (!parts.length) return;
    const langId = SLUG_TO_LANG[parts[0]];
    if (!langId) return;
    const lv = parts[1] && /^(a1|a2|b1|b2|c1|c2)$/i.test(parts[1]) ? parts[1].toUpperCase() : null;
    setTimeout(() => {
      if (typeof state === "undefined") return;
      const changedLang = state.langId !== langId;
      const changedLv = lv && state.level !== lv;
      if (changedLang && typeof window.selectLanguage === "function") {
        window.selectLanguage(langId);
      }
      if (changedLv && typeof window.selectLevel === "function") {
        setTimeout(() => window.selectLevel(lv), changedLang ? 120 : 10);
      }
      // Ensure study workspace is open if homepage was shown
      const homeEl = document.getElementById("homePageView");
      const studyEl = document.getElementById("studyAppView");
      if (homeEl && studyEl && !homeEl.classList.contains("hidden")) {
        homeEl.classList.add("hidden");
        studyEl.classList.remove("hidden");
      }
    }, 180);
  }

  /* -------------------- 5. Styles -------------------- */
  function injectStyles() {
    if (document.getElementById("vk-vv-styles")) return;
    const css = `
      .vk-ipa-pill { display:inline-block; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12px; font-weight:600; padding:2px 9px; border-radius:999px; background:rgba(55,48,163,.09); color:#4338CA; border:1px solid rgba(99,102,241,.22); margin-top:4px; }
      html.dark .vk-ipa-pill { background:rgba(99,102,241,.2); color:#C7D2FE; border-color:rgba(129,140,248,.35); }
      .card-3d-back .vk-ipa-pill { background:rgba(255,255,255,.12); color:#FDE68A; border-color:rgba(251,191,36,.32); }
      .vk-gen-m { background:rgba(59,130,246,.14)!important; color:#1D4ED8!important; border:1px solid rgba(59,130,246,.35)!important; }
      html.dark .vk-gen-m { color:#93C5FD!important; }
      .vk-gen-f { background:rgba(244,63,94,.14)!important; color:#BE123C!important; border:1px solid rgba(244,63,94,.35)!important; }
      html.dark .vk-gen-f { color:#FDA4AF!important; }
      .vk-gen-n { background:rgba(168,85,247,.14)!important; color:#7E22CE!important; border:1px solid rgba(168,85,247,.35)!important; }
      html.dark .vk-gen-n { color:#D8B4FE!important; }
      .vk-vv-bar { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-top:10px; padding-top:10px; border-top:1px dashed rgba(148,163,184,.28); }
      .vk-vv-btn { font-size:11.5px; font-weight:800; padding:6px 12px; border-radius:12px; border:1px solid #CBD5E1; background:#FAF8F4; color:#1E293B; cursor:pointer; transition:all .15s ease; display:inline-flex; align-items:center; gap:6px; }
      html.dark .vk-vv-btn { background:#1E293B; border-color:#334155; color:#F1F5F9; }
      .vk-vv-btn:hover { border-color:#D97706; transform:translateY(-1px); }
      .vk-vv-btn-gold { background:linear-gradient(135deg,#D97706,#B45309); color:#FFFFFF!important; border-color:#F59E0B!important; box-shadow:0 3px 12px rgba(217,119,6,.28); }
      .vk-vv-bd { position:fixed; inset:0; z-index:80; background:rgba(15,23,42,.74); backdrop-filter:blur(5px); display:flex; align-items:center; justify-content:center; padding:12px; }
      .vk-vv-bd.hidden { display:none !important; }
      .vk-vv-modal { width:100%; max-width:780px; max-height:90vh; border-radius:24px; background:var(--bg-card); color:var(--text-main); border:1px solid rgba(148,163,184,.28); box-shadow:0 28px 70px rgba(0,0,0,.45); display:flex; flex-direction:column; overflow:hidden; }
      .vk-vv-head { padding:14px 20px; border-bottom:1px solid rgba(148,163,184,.2); display:flex; align-items:center; justify-content:space-between; gap:10px; }
      .vk-vv-body { padding:18px 20px; overflow-y:auto; flex:1; }
      .vk-conj-tbl { width:100%; border-collapse:collapse; font-size:13px; }
      .vk-conj-tbl th, .vk-conj-tbl td { padding:10px 12px; border-bottom:1px solid rgba(148,163,184,.18); text-align:left; }
      .vk-conj-tbl th { font-size:11px; text-transform:uppercase; letter-spacing:.05em; opacity:.65; }
      .vk-conj-cell { cursor:pointer; font-weight:700; transition:color .12s ease; }
      .vk-conj-cell:hover { color:#D97706; }
      .vk-exam-opt { width:100%; text-align:left; padding:12px 14px; border-radius:14px; border:1.5px solid rgba(148,163,184,.3); background:transparent; cursor:pointer; font-size:13.5px; font-weight:600; transition:all .14s ease; }
      .vk-exam-opt:hover:not(:disabled) { border-color:#D97706; }
      .vk-exam-opt.ok { border-color:#10B981!important; background:rgba(16,185,129,.14)!important; color:#047857; }
      html.dark .vk-exam-opt.ok { color:#6EE7B7; }
      .vk-exam-opt.bad { border-color:#EF4444!important; background:rgba(239,68,68,.14)!important; color:#B91C1C; }
      html.dark .vk-exam-opt.bad { color:#FCA5A5; }
    `;
    const st = document.createElement("style");
    st.id = "vk-vv-styles";
    st.textContent = css;
    document.head.appendChild(st);
  }

  /* -------------------- 6. Modal Shell -------------------- */
  let examTimer = null;
  function stopExamTimer() {
    if (examTimer) { clearInterval(examTimer); examTimer = null; }
  }
  function openVvModal(titleHtml, bodyHtml) {
    stopExamTimer();
    let bd = document.getElementById("vkVvBackdrop");
    if (!bd) {
      bd = document.createElement("div");
      bd.id = "vkVvBackdrop";
      bd.className = "vk-vv-bd hidden";
      bd.innerHTML = `
        <div class="vk-vv-modal" role="dialog" aria-modal="true">
          <div class="vk-vv-head">
            <div id="vkVvTitle" class="font-serif text-xl sm:text-2xl font-bold"></div>
            <button type="button" id="vkVvClose" class="px-3 py-1 rounded-xl border border-editorialBorder dark:border-slate-700 text-xs font-bold">✕ Close</button>
          </div>
          <div id="vkVvBody" class="vk-vv-body"></div>
        </div>`;
      document.body.appendChild(bd);
      document.getElementById("vkVvClose").onclick = closeVvModal;
    }
    document.getElementById("vkVvTitle").innerHTML = titleHtml;
    document.getElementById("vkVvBody").innerHTML = bodyHtml;
    bd.classList.remove("hidden");
  }
  function closeVvModal() {
    stopExamTimer();
    document.getElementById("vkVvBackdrop")?.classList.add("hidden");
  }

  /* -------------------- 7. Interactive 9-Language Verb Conjugation Studio -------------------- */
  function openConjugationStudio() {
    const lid = (typeof state !== "undefined" && state.langId) || "hi";
    const db = CONJ_DB[lid] || CONJ_DB.hi;
    let mode = "table"; // table | mcq | type
    let vIdx = 0;
    let tIdx = 0;
    let score = 0, total = 0, streak = 0;

    function allEntries() {
      const out = [];
      db.verbs.forEach((v) => {
        Object.entries(v.forms).forEach(([tense, rows]) => {
          rows.forEach(([pron, form, rom]) => out.push({ verb: v, tense, pron, form, rom }));
        });
      });
      return out;
    }

    function draw() {
      const v = db.verbs[vIdx] || db.verbs[0];
      const tenseList = Object.keys(v.forms);
      const tense = tenseList[tIdx] || tenseList[0];

      const topTabs = `
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div class="flex flex-wrap gap-1.5">
            <button type="button" data-cm="table" class="vk-vv-btn ${mode === "table" ? "vk-vv-btn-gold" : ""}">📋 Paradigm Tables</button>
            <button type="button" data-cm="mcq" class="vk-vv-btn ${mode === "mcq" ? "vk-vv-btn-gold" : ""}">⚡ MCQ Drill</button>
            <button type="button" data-cm="type" class="vk-vv-btn ${mode === "type" ? "vk-vv-btn-gold" : ""}">⌨ Type Drill</button>
          </div>
          ${mode !== "table" ? `<span class="text-xs font-bold opacity-80">Score: <strong>${score}/${total}</strong> · Streak: 🔥 ${streak}</span>` : ""}
        </div>`;

      let html = "";
      if (mode === "table") {
        const rows = v.forms[tense] || [];
        html = `
          <div class="flex flex-wrap items-center gap-2 mb-3">
            <select id="vkConjVerb" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-ivory dark:bg-slate-800 border border-editorialBorder dark:border-slate-700">
              ${db.verbs.map((x, i) => `<option value="${i}" ${i === vIdx ? "selected" : ""}>${esc(x.inf)} (${esc(x.rom)}) — ${esc(x.en)}</option>`).join("")}
            </select>
            <div class="flex flex-wrap gap-1.5">
              ${tenseList.map((t, i) => `<button type="button" data-ct="${i}" class="px-2.5 py-1 rounded-lg text-xs font-bold border ${i === tIdx ? "bg-royal text-white border-royal" : "border-editorialBorder dark:border-slate-700"}">${esc(t)}</button>`).join("")}
            </div>
          </div>
          <p class="text-xs opacity-70 mb-3">Click any conjugated form to hear pronunciation & inspect IPA.</p>
          <table class="vk-conj-tbl">
            <thead><tr><th>Subject / Role</th><th>Conjugated Form</th><th>Transliteration</th><th>IPA</th></tr></thead>
            <tbody>
              ${rows.map(([pron, form, rom]) => `
                <tr>
                  <td class="font-semibold">${esc(pron)}</td>
                  <td class="script-${lid} text-lg vk-conj-cell" data-say="${esc(form)}">🔊 ${esc(form)} <button type="button" class="vk-slow-btn ml-1" data-slow-say="${esc(form)}" title="Slow 0.7x">🐢</button></td>
                  <td class="text-saffron font-semibold">${esc(rom)}</td>
                  <td class="font-mono text-xs opacity-75">${esc(toIPA(rom, lid))}</td>
                </tr>`).join("")}
            </tbody>
          </table>`;
      } else {
        const pool = allEntries();
        const target = pool[Math.floor(Math.random() * pool.length)];
        const promptCard = `
          <div class="p-5 rounded-2xl bg-ivory dark:bg-slate-900 border border-editorialBorder dark:border-slate-700 text-center space-y-1.5 mb-4">
            <span class="text-[11px] font-extrabold uppercase tracking-wider text-saffron">${esc(target.tense)}</span>
            <div class="script-${lid} text-2xl sm:text-3xl font-bold">${esc(target.verb.inf)} <span class="text-base font-normal opacity-75">(${esc(target.verb.en)})</span></div>
            <div class="text-sm font-bold text-royal dark:text-indigo-300">Conjugate for: <span class="underline">${esc(target.pron)}</span></div>
          </div>`;

        if (mode === "mcq") {
          const dists = shuffle(pool.filter((x) => x.form !== target.form)).slice(0, 3);
          const opts = shuffle([target, ...dists]);
          html = `
            ${promptCard}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5" id="vkCdOpts">
              ${opts.map((o, i) => `
                <button type="button" class="vk-exam-opt" data-co="${i}" data-ok="${o.form === target.form ? "1" : "0"}">
                  <div class="script-${lid} text-lg font-bold">${esc(o.form)}</div>
                  <div class="text-xs opacity-70">${esc(o.rom)} · ${esc(toIPA(o.rom, lid))}</div>
                </button>`).join("")}
            </div>
            <div id="vkCdFb" class="hidden mt-3 p-3 rounded-xl text-xs font-bold"></div>
            <div class="mt-4 text-right"><button type="button" id="vkCdNext" class="hidden px-4 py-2 rounded-xl bg-royal text-white text-xs font-bold">Next Drill →</button></div>`;
        } else {
          html = `
            ${promptCard}
            <form id="vkCdForm" class="space-y-3">
              <input id="vkCdInp" type="text" autocomplete="off" placeholder="Type conjugated form in native script or transliteration (e.g. ${esc(target.rom.slice(0, 3))}...)"
                class="w-full px-4 py-3 rounded-xl bg-ivory dark:bg-slate-900 border border-editorialBorder dark:border-slate-700 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-saffron/40" />
              <div class="flex items-center justify-between gap-2">
                <span class="text-[11px] opacity-65">Diacritics optional (e.g. "karta hun" matches "kartā hū̃")</span>
                <button type="submit" id="vkCdCheck" class="px-5 py-2 rounded-xl bg-royal text-white text-xs font-bold">Check Answer</button>
              </div>
            </form>
            <div id="vkCdFb" class="hidden mt-3 p-3 rounded-xl text-xs font-bold"></div>
            <div class="mt-4 text-right"><button type="button" id="vkCdNext" class="hidden px-4 py-2 rounded-xl bg-royal text-white text-xs font-bold">Next Drill →</button></div>`;
        }

        openVvModal(`⚡ ${esc(db.title)}`, topTabs + html);
        const body = document.getElementById("vkVvBody");
        body.querySelectorAll("[data-cm]").forEach((b) => { b.onclick = () => { mode = b.dataset.cm; draw(); }; });

        if (mode === "mcq") {
          let done = false;
          body.querySelectorAll("[data-co]").forEach((b) => {
            b.onclick = () => {
              if (done) return; done = true; total++;
              const ok = b.dataset.ok === "1";
              body.querySelectorAll("[data-co]").forEach((x) => {
                x.disabled = true;
                if (x.dataset.ok === "1") x.classList.add("ok");
              });
              if (ok) { score++; streak++; if (typeof playSfx === "function") playSfx("srs-good"); }
              else { streak = 0; b.classList.add("bad"); if (typeof playSfx === "function") playSfx("srs-again"); }
              const fb = document.getElementById("vkCdFb");
              fb.className = `mt-3 p-3 rounded-xl text-xs font-bold ${ok ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300" : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"}`;
              fb.innerHTML = `${ok ? "✓ Spot on!" : "✗ Answer:"} <span class="script-${lid} text-base">${esc(target.form)}</span> (${esc(target.rom)} · ${esc(toIPA(target.rom, lid))})`;
              fb.classList.remove("hidden");
              document.getElementById("vkCdNext").classList.remove("hidden");
              speak(target.form, lid);
            };
          });
        } else {
          const inp = document.getElementById("vkCdInp");
          if (inp) inp.focus();
          let done = false;
          document.getElementById("vkCdForm").onsubmit = (e) => {
            e.preventDefault();
            if (done) return; done = true; total++;
            const val = normCmp(inp.value);
            const ok = val && (val === normCmp(target.form) || val === normCmp(target.rom));
            inp.disabled = true;
            document.getElementById("vkCdCheck").disabled = true;
            if (ok) { score++; streak++; if (typeof playSfx === "function") playSfx("srs-easy"); }
            else { streak = 0; if (typeof playSfx === "function") playSfx("srs-again"); }
            const fb = document.getElementById("vkCdFb");
            fb.className = `mt-3 p-3 rounded-xl text-xs font-bold ${ok ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300" : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"}`;
            fb.innerHTML = `${ok ? "✓ Exact match!" : "✗ Expected:"} <span class="script-${lid} text-base">${esc(target.form)}</span> (${esc(target.rom)})`;
            fb.classList.remove("hidden");
            document.getElementById("vkCdNext").classList.remove("hidden");
            speak(target.form, lid);
          };
        }
        document.getElementById("vkCdNext").onclick = draw;
        return;
      }

      openVvModal(`⚡ ${esc(db.title)}`, topTabs + html);
      const body = document.getElementById("vkVvBody");
      body.querySelectorAll("[data-cm]").forEach((b) => { b.onclick = () => { mode = b.dataset.cm; draw(); }; });
      body.querySelectorAll("[data-ct]").forEach((b) => { b.onclick = () => { tIdx = Number(b.dataset.ct); draw(); }; });
      const sel = document.getElementById("vkConjVerb");
      if (sel) sel.onchange = (e) => { vIdx = Number(e.target.value); tIdx = 0; draw(); };
      body.querySelectorAll("[data-say]").forEach((c) => { c.onclick = () => speak(c.dataset.say, lid); });
      body.querySelectorAll("[data-slow-say]").forEach((b) => { b.onclick = (e) => { e.stopPropagation(); if (typeof window.vkSpeakSlow === "function") window.vkSpeakSlow(b.dataset.slowSay, lid); }; });
    }
    draw();
  }

  /* -------------------- 8. Harder Canon Mock Exams (4 Non-Speaking Sections + Timer + Autosave) -------------------- */
  function buildCanonQuestions(langId, level) {
    const deck = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
    const gram = typeof getActiveGrammarDeck === "function" ? (getActiveGrammarDeck().items || []) : [];
    const conj = CONJ_DB[langId] || CONJ_DB.hi;
    if (deck.length < 8) return [];

    const qs = [];
    const picked = shuffle(deck);

    // Helper: harder traps from same POS or starting character
    function hardDistractors(item, count, isWord) {
      const same = deck.filter((c) => c.id !== item.id && (c.pos === item.pos || String(c.word)[0] === String(item.word)[0]));
      const rest = deck.filter((c) => c.id !== item.id);
      const cand = shuffle(same).concat(shuffle(rest));
      const used = new Set([isWord ? item.word : item.meaning]);
      const out = [];
      for (const c of cand) {
        const val = isWord ? c.word : c.meaning;
        if (val && !used.has(val)) { used.add(val); out.push(c); if (out.length === count) break; }
      }
      return out;
    }

    // Section 1: Listening Comprehension (6 Qs — Audio-only, harder 4-choice)
    picked.slice(0, 6).forEach((it) => {
      const d = hardDistractors(it, 3, false);
      qs.push({
        sec: "Listening",
        audio: it.word,
        prompt: "Listen carefully (no script shown) and choose the exact English meaning:",
        sub: "You may replay the audio clip up to 2 times.",
        opts: shuffle([it, ...d]).map((c) => ({ ok: c.id === it.id, html: esc(c.meaning) })),
        exp: `<span class="script-${langId} font-bold">${esc(it.word)}</span> (${esc(it.roman)} ${esc(toIPA(it.roman, langId))}) = ${esc(it.meaning)}`
      });
    });

    // Section 2: Reading & Contextual Cloze (6 Qs — prefers authentic deck sentences)
    const withEx = shuffle(deck.filter((c) => c.example && c.word && c.example.includes(c.word)));
    const readPool = withEx.slice(0, 6);
    if (readPool.length < 6) {
      picked.slice(6, 6 + (6 - readPool.length)).forEach((c) => readPool.push(c));
    }
    readPool.forEach((it) => {
      const d = hardDistractors(it, 3, true);
      const hasCloze = it.example && it.example.includes(it.word);
      const blanked = hasCloze ? it.example.replace(it.word, " ______ ") : "";
      qs.push({
        sec: "Reading & Cloze",
        audio: hasCloze ? "" : it.word,
        prompt: hasCloze
          ? `<span class="script-${langId} text-xl leading-relaxed">${esc(blanked)}</span>`
          : `Select the precise target-language word for: <strong>"${esc(it.meaning)}"</strong>`,
        sub: hasCloze ? (it.exampleMeaning ? `Context clue: "${esc(it.exampleMeaning)}"` : "Select the word that completes the sentence grammatically.") : `POS: ${esc(it.pos || "Word")} ${it.register ? "· " + esc(it.register) : ""}`,
        opts: shuffle([it, ...d]).map((c) => ({ ok: c.id === it.id, html: `<span class="script-${langId} text-base font-bold">${esc(c.word)}</span> <span class="text-xs opacity-70">(${esc(c.roman)})</span>` })),
        exp: hasCloze ? `<span class="script-${langId}">${esc(it.example)}</span> — <strong>${esc(it.word)}</strong> = ${esc(it.meaning)}` : `${esc(it.word)} (${esc(it.roman)}) = ${esc(it.meaning)}`
      });
    });

    // Section 3: Grammar & Conjugation Precision (6 Qs)
    const conjPool = [];
    conj.verbs.forEach((v) => Object.entries(v.forms).forEach(([t, rows]) => rows.forEach(([p, f, r]) => conjPool.push({ v, t, p, f, r }))));
    shuffle(conjPool).slice(0, 4).forEach((entry) => {
      const dist = shuffle(conjPool.filter((x) => x.f !== entry.f)).slice(0, 3);
      qs.push({
        sec: "Grammar & Conjugation",
        audio: "",
        prompt: `Conjugate <span class="script-${langId} font-bold">${esc(entry.v.inf)}</span> (${esc(entry.v.en)}) — <strong>${esc(entry.t)} · ${esc(entry.p)}</strong>`,
        sub: "Choose the grammatically exact inflected form:",
        opts: shuffle([entry, ...dist]).map((x) => ({ ok: x.f === entry.f, html: `<span class="script-${langId} text-base font-bold">${esc(x.f)}</span> <span class="text-xs opacity-70">(${esc(x.r)})</span>` })),
        exp: `${esc(entry.v.inf)} (${esc(entry.t)}, ${esc(entry.p)}) → <strong class="script-${langId}">${esc(entry.f)}</strong> (${esc(entry.r)})`
      });
    });
    shuffle(gram).slice(0, 2).forEach((g) => {
      const others = shuffle(gram.filter((x) => x.id !== g.id)).slice(0, 3);
      if (others.length >= 1) {
        qs.push({
          sec: "Grammar & Conjugation",
          audio: "",
          prompt: `Which structural rule defines <strong>"${esc(g.title)}"</strong>?`,
          sub: g.example ? `Example: ${esc(g.example)}` : "",
          opts: shuffle([g, ...others]).map((x) => ({ ok: x.id === g.id, html: esc(x.formula || x.explanation || x.title) })),
          exp: `${esc(g.title)}: ${esc(g.formula)} — ${esc(g.pitfall || g.insight || "")}`
        });
      }
    });

    // Section 4: High-Trap Lexicon (6 Qs — Reverse Recall, tight traps)
    picked.slice(12, 18).forEach((it) => {
      const d = hardDistractors(it, 3, true);
      qs.push({
        sec: "Lexicon & Nuance",
        audio: "",
        prompt: `Identify the exact ${level} term meaning: <strong>"${esc(it.meaning)}"</strong>`,
        sub: `${it.pos ? esc(it.pos) : "Term"}${it.gender ? " · " + esc(it.gender) : ""}${it.topic ? " · " + esc(it.topic) : ""}`,
        opts: shuffle([it, ...d]).map((c) => ({ ok: c.id === it.id, html: `<span class="script-${langId} text-base font-bold">${esc(c.word)}</span>` })),
        exp: `<span class="script-${langId} font-bold">${esc(it.word)}</span> (${esc(it.roman)} ${esc(toIPA(it.roman, langId))}) = ${esc(it.meaning)}`
      });
    });

    return qs;
  }

  function openCanonMockExam() {
    const lid = (typeof state !== "undefined" && state.langId) || "hi";
    const lv = (typeof state !== "undefined" && state.level) || "A1";
    const meta = CANON_EXAMS[lid] || CANON_EXAMS.hi;
    const hist = loadExamHist();
    const rec = hist[`${lid}-${lv}`] || null;

    // Check for resumable autosaved exam
    let savedSnap = null;
    try {
      const raw = JSON.parse(localStorage.getItem(EXAM_SNAP_KEY) || "null");
      if (raw && raw.lid === lid && raw.lv === lv && Date.now() - raw.ts < 86400000 && raw.idx < raw.qs.length) {
        savedSnap = raw;
      }
    } catch {}

    openVvModal(
      `🏆 ${esc(meta.title)} (${esc(lv)})`,
      `<div class="text-center space-y-4 py-2">
         <div class="inline-block px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300">${esc(meta.org)} · Excluding Speaking</div>
         <p class="text-sm opacity-85 max-w-xl mx-auto leading-relaxed">
           Slightly harder standardized mock exam across <strong>4 non-speaking sections</strong>:
           <strong>Listening (Audio-Only)</strong>, <strong>Reading & Cloze</strong>, <strong>Grammar & Conjugation</strong>, and <strong>High-Trap Lexicon</strong>.
           <br><span class="text-xs opacity-75">Pass requirement: <strong>≥ 70% overall</strong> and <strong>≥ 55% in every section</strong> · 25-minute timer · Autosaves on refresh.</span>
         </p>
         ${rec ? `<div class="text-xs font-bold text-emerald-600 dark:text-emerald-400">Personal Best (${esc(lv)}): ${rec.bestPct}% (${rec.passed ? "PASSED ✓" : "Attempted"}) · ${rec.attempts} run(s)</div>` : ""}
         <div class="flex flex-wrap justify-center gap-2.5 pt-1">
           ${savedSnap ? `<button type="button" id="vkExamResume" class="vk-vv-btn vk-vv-btn-gold">▶ Resume Saved Exam (Q${savedSnap.idx + 1}/${savedSnap.qs.length})</button>` : ""}
           <button type="button" id="vkExamStart" class="vk-vv-btn ${savedSnap ? "" : "vk-vv-btn-gold"}">${savedSnap ? "Start Fresh Exam" : "Begin Canon Mock Exam (25 Min)"}</button>
         </div>
       </div>`
    );

    if (savedSnap) {
      document.getElementById("vkExamResume").onclick = () => runCanonExam(savedSnap);
    }
    document.getElementById("vkExamStart").onclick = () => {
      const qs = buildCanonQuestions(lid, lv);
      if (!qs.length) { toast("Need at least 8 cards loaded in this level.", "⚠️"); return; }
      runCanonExam({ lid, lv, qs, idx: 0, secLeft: 1500, secStats: {}, score: 0, misses: [], ts: Date.now() });
    };
  }

  function runCanonExam(snap) {
    let answered = false;
    let replayLeft = 2;

    function saveSnap() {
      snap.ts = Date.now();
      try { localStorage.setItem(EXAM_SNAP_KEY, JSON.stringify(snap)); } catch {}
    }

    function fmtClock(sec) {
      const m = Math.floor(Math.max(0, sec) / 60);
      const s = Math.max(0, sec) % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function finish(timedOut = false) {
      stopExamTimer();
      try { localStorage.removeItem(EXAM_SNAP_KEY); } catch {}
      const total = snap.qs.length || 1;
      const pct = Math.round((snap.score / total) * 100);
      const secRows = Object.entries(snap.secStats);
      const allSecPass = secRows.every(([_, v]) => Math.round((v.ok / Math.max(1, v.tot)) * 100) >= 55);
      const passed = pct >= 70 && allSecPass;

      const hist = loadExamHist();
      const k = `${snap.lid}-${snap.lv}`;
      const prev = hist[k] || { bestPct: 0, attempts: 0, passed: false };
      hist[k] = { bestPct: Math.max(prev.bestPct, pct), attempts: prev.attempts + 1, passed: prev.passed || passed };
      saveExamHist(hist);

      if (typeof state !== "undefined") {
        state.xp = (state.xp || 0) + snap.score * 10;
        if (typeof saveMeta === "function") saveMeta();
        if (typeof renderMetrics === "function") renderMetrics();
      }

      document.getElementById("vkVvTitle").innerHTML = `🏆 Canon Mock Exam Results (${esc(snap.lv)})`;
      document.getElementById("vkVvBody").innerHTML = `
        <div class="text-center space-y-2 mb-5">
          <div class="text-4xl">${passed ? "🎓" : "📜"}</div>
          <div class="text-2xl font-extrabold ${passed ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}">
            ${timedOut ? "Time Expired · " : ""}${snap.score} / ${total} (${pct}%) — ${passed ? "CERTIFIED PASS" : "BELOW PASS FLOOR"}
          </div>
          <p class="text-xs opacity-75">${passed ? "Cleared both ≥70% overall and ≥55% in every section!" : "Canon exams require ≥70% overall AND ≥55% in each of the 4 sections."}</p>
        </div>
        <table class="vk-conj-tbl mb-5">
          <thead><tr><th>Section</th><th>Score</th><th>Accuracy</th><th>Status</th></tr></thead>
          <tbody>
            ${secRows.map(([sec, v]) => {
              const sp = Math.round((v.ok / Math.max(1, v.tot)) * 100);
              return `<tr><td class="font-bold">${esc(sec)}</td><td>${v.ok} / ${v.tot}</td><td>${sp}%</td><td class="font-bold ${sp >= 55 ? "text-emerald-600" : "text-rose-600"}">${sp >= 55 ? "✓ Pass" : "✗ Below 55%"}</td></tr>`;
            }).join("")}
          </tbody>
        </table>
        ${snap.misses.length ? `
          <div class="space-y-2 mb-4">
            <div class="text-xs font-extrabold uppercase tracking-wider text-rose-500">Missed Items Review (${snap.misses.length})</div>
            ${snap.misses.slice(0, 10).map((m) => `<div class="p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 text-xs">${m}</div>`).join("")}
          </div>` : ""}
        <div class="text-center"><button type="button" id="vkExamDone" class="vk-vv-btn vk-vv-btn-gold">Close & Return</button></div>`;
      document.getElementById("vkExamDone").onclick = closeVvModal;
    }

    function drawQ() {
      if (snap.idx >= snap.qs.length) { finish(false); return; }
      saveSnap();
      const q = snap.qs[snap.idx];
      answered = false;
      replayLeft = 2;

      document.getElementById("vkVvTitle").innerHTML = `🏆 Canon Mock (${esc(snap.lv)}) <span id="vkExamClock" class="ml-2 text-xs font-mono px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200">⏱ ${fmtClock(snap.secLeft)}</span>`;
      document.getElementById("vkVvBody").innerHTML = `
        <div class="flex items-center justify-between text-xs font-bold mb-3 opacity-80">
          <span>Question ${snap.idx + 1} / ${snap.qs.length} · Score: ${snap.score}</span>
          <span class="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-royal dark:text-indigo-200">${esc(q.sec)}</span>
        </div>
        <div class="p-5 rounded-2xl bg-ivory dark:bg-slate-900 border border-editorialBorder dark:border-slate-700 text-center space-y-2.5 mb-4">
          ${q.audio ? `<button type="button" id="vkExamPlay" class="px-5 py-2.5 rounded-2xl bg-royal text-white text-sm font-bold shadow">🔊 Play Audio (<span id="vkRepCnt">${replayLeft}</span> replays left)</button>` : ""}
          <div class="text-base sm:text-lg font-bold">${q.prompt}</div>
          ${q.sub ? `<div class="text-xs opacity-70">${q.sub}</div>` : ""}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5" id="vkExOpts">
          ${q.opts.map((o, i) => `<button type="button" class="vk-exam-opt" data-ei="${i}">${o.html}</button>`).join("")}
        </div>
        <div id="vkExFb" class="hidden mt-3 p-3 rounded-xl text-xs font-bold"></div>
        <div class="mt-4 text-right"><button type="button" id="vkExNext" class="hidden px-5 py-2 rounded-xl bg-royal text-white text-xs font-bold">${snap.idx + 1 >= snap.qs.length ? "View Results →" : "Next Question →"}</button></div>`;

      const playBtn = document.getElementById("vkExamPlay");
      if (playBtn && q.audio) {
        setTimeout(() => speak(q.audio, snap.lid), 180);
        playBtn.onclick = () => {
          if (replayLeft <= 0) return;
          replayLeft--;
          const rc = document.getElementById("vkRepCnt");
          if (rc) rc.textContent = String(replayLeft);
          if (replayLeft <= 0) playBtn.disabled = true;
          speak(q.audio, snap.lid);
        };
      }

      document.querySelectorAll("#vkExOpts [data-ei]").forEach((btn) => {
        btn.onclick = () => {
          if (answered) return;
          answered = true;
          const idxOpt = Number(btn.dataset.ei);
          const ok = q.opts[idxOpt].ok;
          snap.secStats[q.sec] = snap.secStats[q.sec] || { ok: 0, tot: 0 };
          snap.secStats[q.sec].tot += 1;
          document.querySelectorAll("#vkExOpts [data-ei]").forEach((x, i) => {
            x.disabled = true;
            if (q.opts[i].ok) x.classList.add("ok");
          });
          if (ok) { snap.score++; snap.secStats[q.sec].ok += 1; if (typeof playSfx === "function") playSfx("srs-good"); }
          else { btn.classList.add("bad"); snap.misses.push(q.exp); if (typeof playSfx === "function") playSfx("srs-again"); }
          const fb = document.getElementById("vkExFb");
          fb.className = `mt-3 p-3 rounded-xl text-xs font-bold ${ok ? "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300" : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300"}`;
          fb.innerHTML = `${ok ? "✓ Correct!" : "✗ Incorrect."} ${q.exp}`;
          fb.classList.remove("hidden");
          document.getElementById("vkExNext").classList.remove("hidden");
          saveSnap();
        };
      });
      document.getElementById("vkExNext").onclick = () => { snap.idx++; drawQ(); };
    }

    drawQ();
    stopExamTimer();
    examTimer = setInterval(() => {
      snap.secLeft--;
      const cl = document.getElementById("vkExamClock");
      if (cl) cl.textContent = `⏱ ${fmtClock(snap.secLeft)}`;
      if (snap.secLeft <= 0) finish(true);
    }, 1000);
  }

  /* -------------------- 9. Inject Action Bar inside HUD + IPA & Gender Badges on Cards -------------------- */
  function enhanceHudAndCards() {
    if (typeof state === "undefined") return;
    syncUrlAndTitle();

    // A) Add Conjugation Studio, Canon Mock Exam & IPA Toggle inside #vkApHud
    const hud = document.getElementById("vkApHud");
    if (hud && !document.getElementById("vkVvBar")) {
      const bar = document.createElement("div");
      bar.id = "vkVvBar";
      bar.className = "vk-vv-bar";
      bar.innerHTML = `
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="vkBtnConj" class="vk-vv-btn">⚡ Conjugation Studio</button>
          <button type="button" id="vkBtnCanon" class="vk-vv-btn vk-vv-btn-gold">🏆 Canon Mock Exam (${esc(state.level)})</button>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="vkBtnIpaToggle" class="vk-vv-btn">${prefs.showIPA ? "🔤 IPA: ON" : "🔤 IPA: OFF"}</button>
        </div>`;
      hud.appendChild(bar);
      document.getElementById("vkBtnConj").onclick = openConjugationStudio;
      document.getElementById("vkBtnCanon").onclick = openCanonMockExam;
      document.getElementById("vkBtnIpaToggle").onclick = () => {
        prefs.showIPA = !prefs.showIPA;
        savePrefs();
        document.getElementById("vkBtnIpaToggle").textContent = prefs.showIPA ? "🔤 IPA: ON" : "🔤 IPA: OFF";
        document.querySelectorAll(".vk-ipa-pill").forEach((n) => n.classList.toggle("hidden", !prefs.showIPA));
      };
    } else {
      const cb = document.getElementById("vkBtnCanon");
      if (cb) cb.textContent = `🏆 Canon Mock Exam (${state.level})`;
    }

    // B) Inject Live IPA + Color-Coded Gender Badges on Active Flashcard
    const cardInner = document.getElementById("vocabCardInner");
    if (cardInner && !cardInner.dataset.vkVvDone) {
      cardInner.dataset.vkVvDone = "1";
      const rateBtn = document.querySelector('#vocabResultsArea button[onclick^="rateSRS("]');
      const m = rateBtn ? rateBtn.getAttribute("onclick").match(/rateSRS\('([^']+)'/) : null;
      const cardId = m ? m[1] : null;
      const deck = typeof getActiveVocabDeck === "function" ? (getActiveVocabDeck().items || []) : [];
      const card = cardId ? deck.find((c) => c.id === cardId) : null;

      if (card) {
        // Color-code gender badge (m. / f. / n.) on front
        const frontFace = cardInner.querySelector(".card-3d-front");
        if (frontFace && card.gender) {
          const g = String(card.gender).toLowerCase();
          const cls = g.startsWith("m") ? "vk-gen-m" : g.startsWith("f") ? "vk-gen-f" : g.startsWith("n") ? "vk-gen-n" : "";
          if (cls) {
            frontFace.querySelectorAll("span").forEach((sp) => {
              if ((sp.textContent || "").includes(card.gender)) sp.classList.add(cls);
            });
          }
        }
        // Append IPA pill on front & back (works on both normal & Recovery cards)
        const ipa = toIPA(card.roman, state.langId);
        if (ipa) {
          const scriptNode = frontFace?.querySelector(`.script-${state.langId}, [class*="script-"]`);
          const frontTarget = scriptNode?.parentElement || frontFace?.querySelector(".text-center");
          if (frontTarget && state.cardDirection !== "en-script" && !frontFace.querySelector(".vk-ipa-pill")) {
            const p = document.createElement("div");
            p.className = `vk-ipa-pill ${prefs.showIPA ? "" : "hidden"}`;
            p.textContent = ipa;
            p.title = "International Phonetic Alphabet (IPA)";
            frontTarget.appendChild(p);
          }
          const backRoot = cardInner.querySelector(".card-3d-back");
          const backTarget = backRoot?.querySelector(".space-y-4, .space-y-3, .my-5, .my-4") || backRoot?.querySelector(".font-serif")?.parentElement;
          if (backTarget && !backRoot.querySelector(".vk-ipa-pill")) {
            const p2 = document.createElement("div");
            p2.className = `vk-ipa-pill ${prefs.showIPA ? "" : "hidden"}`;
            p2.textContent = `${ipa}${card.gender ? " · " + card.gender : ""}`;
            backTarget.insertBefore(p2, backTarget.children[1] || null);
          }
        }
      }
    }
  }

  function boot() {
    injectStyles();
    applyInitialSemanticRoute();

    document.addEventListener("keydown", (e) => {
      if (document.getElementById("vkRecallModal")?.classList.contains("open")) return;
      if (e.key === "Escape") { closeVvModal(); return; }
      const open = !document.getElementById("vkVvBackdrop")?.classList.contains("hidden");
      const inInput = document.activeElement && ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName);
      if (open && !inInput && ["Space", "ArrowLeft", "ArrowRight", "1", "2", "3", "4"].includes(e.key)) {
        e.stopImmediatePropagation();
      }
    }, true);

    ["selectLanguage", "selectLevel", "setTab"].forEach((fn) => {
      if (typeof window[fn] === "function") {
        const orig = window[fn];
        window[fn] = function (...a) {
          const out = orig.apply(this, a);
          setTimeout(enhanceHudAndCards, 80);
          return out;
        };
      }
    });

    let scheduled = false;
    const kick = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => { scheduled = false; enhanceHudAndCards(); });
    };
    const ws = document.getElementById("workspace");
    if (window.VakYatraUnified && typeof window.VakYatraUnified.registerCallback === "function") {
      window.VakYatraUnified.registerCallback(kick);
    } else if (ws) {
      new MutationObserver(kick).observe(ws, { childList: true, subtree: true });
    }
    const studyEl = document.getElementById("studyAppView");
    if (!(window.VakYatraUnified && window.VakYatraUnified.registerCallback) && studyEl) new MutationObserver(kick).observe(studyEl, { attributes: true, attributeFilter: ["class"] });
    kick();
    setTimeout(kick, 500);
  }

  window.VakYatraVerbaVia = { openConjugationStudio, openCanonMockExam, toIPA, CONJ_DB };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();