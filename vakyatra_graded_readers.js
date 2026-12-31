/* VakYatra Batch 3: i+1 Graded Micro-Readers (v27)
 * Ported from VerbaVia graded-readers.js for all 9 Indian languages:
 *  - Curated A1–C2 passages per language + live i+1 Deck Reader built from active deck examples
 *  - Indic-safe Unicode word tokenization (never splits matras/virama/combining marks)
 *  - Interactive Tap-to-Gloss drawer (passage glossary + active deck lookup + TTS + Add to Error Log)
 *  - Sentence translation toggle, Normal/0.7x Slow passage audio & comprehension mini-quiz
 */
(function () {
  'use strict';

  const READER_STATS_KEY = 'vk_graded_readers_v1';

  const CURATED_PASSAGES = {
    hi: [
      {
        id: 'hi-a1-chai',
        level: 'A1',
        title: 'सुबह की चाय (Morning Tea)',
        text: 'आज सुबह मौसम बहुत सुहावना है। मैं रसोई में गरम चाय बनाता हूँ। मेरी माता मेज़ पर ताज़ा फल और रोटी रखती हैं। हम सब साथ बैठकर शांति से नाश्ता करते हैं।',
        translation: 'This morning the weather is very pleasant. I make hot tea in the kitchen. My mother places fresh fruit and roti on the table. We all sit together and have breakfast peacefully.',
        glossary: {
          'सुबह': { r: 'subah', m: 'morning', pos: 'Noun (f)' },
          'मौसम': { r: 'mausam', m: 'weather / season', pos: 'Noun (m)' },
          'सुहावना': { r: 'suhāvnā', m: 'pleasant', pos: 'Adj' },
          'रसोई': { r: 'rasoī', m: 'kitchen', pos: 'Noun (f)' },
          'गरम': { r: 'garam', m: 'hot / warm', pos: 'Adj' },
          'चाय': { r: 'cāy', m: 'tea', pos: 'Noun (f)' },
          'ताज़ा': { r: 'tāzā', m: 'fresh', pos: 'Adj' },
          'शांति': { r: 'śānti', m: 'peace / calm', pos: 'Noun (f)' },
          'नाश्ता': { r: 'nāśtā', m: 'breakfast', pos: 'Noun (m)' }
        },
        questions: [
          { q: 'लेखक रसोई में क्या बनाता है?', opts: ['गरम चाय', 'ठंडा पानी', 'दाल-चावल', 'मिठाई'], ans: 0, exp: '"मैं रसोई में गरम चाय बनाता हूँ।"' },
          { q: 'मेज़ पर क्या रखा जाता है?', opts: ['किताबें', 'ताज़ा फल और रोटी', 'फूल', 'अख़बार'], ans: 1, exp: '"ताज़ा फल और रोटी रखती हैं।"' }
        ]
      },
      {
        id: 'hi-b2-pustakalay',
        level: 'B2',
        title: 'पुराना पुस्तकालय (The Old Library)',
        text: 'शहर के बीचों-बीच एक शताब्दी पुराना पुस्तकालय स्थित है। उसकी ऊँची अलमारियों में दुर्लभ पांडुलिपियाँ और ऐतिहासिक ग्रंथ सुरक्षित हैं। यहाँ आने वाले शोधकर्ता धैर्यपूर्वक पुराने पृष्ठों का अध्ययन करते हैं।',
        translation: 'Right in the middle of the city stands a century-old library. In its tall shelves, rare manuscripts and historical treatises are preserved. Researchers who come here patiently study the ancient pages.',
        glossary: {
          'शताब्दी': { r: 'śatābdī', m: 'century', pos: 'Noun (f)' },
          'पुस्तकालय': { r: 'pustakālay', m: 'library', pos: 'Noun (m)' },
          'दुर्लभ': { r: 'durlabh', m: 'rare', pos: 'Adj' },
          'पांडुलिपियाँ': { r: 'pāṇḍulipiyā̃', m: 'manuscripts', pos: 'Noun (f)' },
          'ऐतिहासिक': { r: 'aitihāsik', m: 'historical', pos: 'Adj' },
          'शोधकर्ता': { r: 'śodhkartā', m: 'researcher', pos: 'Noun' },
          'धैर्यपूर्वक': { r: 'dhairyapūrvak', m: 'patiently', pos: 'Adv' },
          'अध्ययन': { r: 'adhyayan', m: 'study / examination', pos: 'Noun (m)' }
        },
        questions: [
          { q: 'अलमारियों में क्या सुरक्षित है?', opts: ['दुर्लभ पांडुलिपियाँ और ऐतिहासिक ग्रंथ', 'केवल नए उपन्यास', 'संगीत वाद्ययंत्र', 'चित्रकला'], ans: 0, exp: '"दुर्लभ पांडुलिपियाँ और ऐतिहासिक ग्रंथ सुरक्षित हैं।"' }
        ]
      }
    ],
    ta: [
      {
        id: 'ta-a1-sandhai',
        level: 'A1',
        title: 'காலைச் சந்தை (Morning Market)',
        text: 'இன்று காலை நாங்கள் நகரச் சந்தைக்குச் சென்றோம். அங்கே புதிய காய்கறிகளும் இனிப்பான மாம்பழங்களும் இருந்தன. என் தந்தை ஒரு கூடை நிறைய பழங்கள் வாங்கினார். வியாபாரி அன்புடன் புன்னகைத்தார்.',
        translation: 'This morning we went to the town market. There were fresh vegetables and sweet mangoes there. My father bought a basket full of fruit. The vendor smiled warmly.',
        glossary: {
          'காலை': { r: 'kālai', m: 'morning', pos: 'Noun' },
          'சந்தைக்குச்': { r: 'cantaikkuc', m: 'to the market', pos: 'Noun' },
          'காய்கறிகளும்': { r: 'kāykaṟikaḷum', m: 'vegetables as well', pos: 'Noun' },
          'இனிப்பான': { r: 'iṉippāṉa', m: 'sweet', pos: 'Adj' },
          'மாம்பழங்களும்': { r: 'māmpaḻaṅkaḷum', m: 'mangoes too', pos: 'Noun' },
          'தந்தை': { r: 'tantai', m: 'father', pos: 'Noun' },
          'கூடை': { r: 'kūṭai', m: 'basket', pos: 'Noun' },
          'புன்னகைத்தார்': { r: 'puṉṉakaittār', m: 'smiled (hon.)', pos: 'Verb' }
        },
        questions: [
          { q: 'தந்தை சந்தையில் என்ன வாங்கினார்?', opts: ['ஒரு கூடை பழங்கள்', 'புதிய புத்தகங்கள்', 'ஆடைகள்', 'பூக்கள்'], ans: 0, exp: '"ஒரு கூடை நிறைய பழங்கள் வாங்கினார்."' }
        ]
      },
      {
        id: 'ta-c1-kalvi',
        level: 'C1',
        title: 'கல்வியின் சிறப்பு (The Excellence of Learning)',
        text: 'கற்க கசடறக் கற்பவை கற்றபின் நிற்க அதற்குத் தக. உண்மையான கல்வி என்பது வெறும் மனப்பாடம் அல்ல; அது சிந்தனையைத் தெளிவுபடுத்தி நன்னெறியில் வழிநடத்தும் ஒளிவிளக்கு ஆகும்.',
        translation: 'Learn flawlessly what is worthy of learning; having learned, live in accordance with it. True education is not mere rote memorization; it is a guiding lamp that clarifies thought and leads along the ethical path.',
        glossary: {
          'கசடறக்': { r: 'kacaṭaṟak', m: 'flawlessly / without blemish', pos: 'Adv' },
          'உண்மையான': { r: 'uṇmaiyāṉa', m: 'true / genuine', pos: 'Adj' },
          'கல்வி': { r: 'kalvi', m: 'education / learning', pos: 'Noun' },
          'மனப்பாடம்': { r: 'maṉappāṭam', m: 'rote memorization', pos: 'Noun' },
          'சிந்தனையைத்': { r: 'cintaṉaiyait', m: 'thought (acc.)', pos: 'Noun' },
          'நன்னெறியில்': { r: 'naṉṉeṟiyil', m: 'on the righteous path', pos: 'Noun' },
          'ஒளிவிளக்கு': { r: 'oḷiviḷakku', m: 'shining lamp', pos: 'Noun' }
        },
        questions: [
          { q: 'இந்தப் பத்தியில் கல்வி எதனுடன் ஒப்பிடப்படுகிறது?', opts: ['ஒளிவிளக்கு', 'பெருங்கடல்', 'மலைச்சிகரம்', 'மேகம்'], ans: 0, exp: '"நன்னெறியில் வழிநடத்தும் ஒளிவிளக்கு ஆகும்."' }
        ]
      }
    ],
    te: [
      {
        id: 'te-a2-varsham',
        level: 'A2',
        title: 'తొలకరి వర్షం (First Monsoon Rain)',
        text: 'సాయంత్రం ఆకాశం నల్లని మేఘాలతో నిండిపోయింది. చల్లని గాలి వీచింది మరియు మెల్లగా వర్షం మొదలైంది. మట్టి సువాసన ప్రతి ఇంటికి చేరింది. పిల్లలు సంతోషంగా కిటికీ దగ్గర నిలబడి చూశారు.',
        translation: 'In the evening the sky filled with dark clouds. A cool breeze blew and rain gently began. The scent of wet earth reached every home. Children stood happily by the window watching.',
        glossary: {
          'సాయంత్రం': { r: 'sāyantraṁ', m: 'evening', pos: 'Noun' },
          'ఆకాశం': { r: 'ākāśaṁ', m: 'sky', pos: 'Noun' },
          'మేఘాలతో': { r: 'mēghālatō', m: 'with clouds', pos: 'Noun' },
          'గాలి': { r: 'gāli', m: 'wind / breeze', pos: 'Noun' },
          'వర్షం': { r: 'varṣaṁ', m: 'rain', pos: 'Noun' },
          'సువాసన': { r: 'suvāsana', m: 'fragrance', pos: 'Noun' },
          'సంతోషంగా': { r: 'santōṣaṅgā', m: 'happily', pos: 'Adv' }
        },
        questions: [
          { q: 'ప్రతి ఇంటికి ఏమి చేరింది?', opts: ['మట్టి సువాసన', 'సంగీతం', 'వెలుతురు', 'పొగ'], ans: 0, exp: '"మట్టి సువాసన ప్రతి ఇంటికి చేరింది."' }
        ]
      }
    ],
    kn: [
      {
        id: 'kn-a2-udyana',
        level: 'A2',
        title: 'ಮುಂಜಾನೆಯ ಉದ್ಯಾನ (Morning Park)',
        text: 'ಪ್ರತಿದಿನ ಬೆಳಗ್ಗೆ ನಾನು ಮನೆಯ ಹತ್ತಿರದ ಉದ್ಯಾನಕ್ಕೆ ನಡೆಯುತ್ತೇನೆ. ಅಲ್ಲಿ ಹಸಿರು ಮರಗಳ ನಡುವೆ ಹಕ್ಕಿಗಳು ಮಧುರವಾಗಿ ಹಾಡುತ್ತವೆ. ಹಿರಿಯರು ಶಾಂತವಾಗಿ ಯೋಗ ಅಭ್ಯಾಸ ಮಾಡುತ್ತಾರೆ.',
        translation: 'Every morning I walk to the park near my home. There, among green trees, birds sing melodiously. Elders calmly practice yoga.',
        glossary: {
          'ಬೆಳಗ್ಗೆ': { r: 'beḷagge', m: 'in the morning', pos: 'Noun' },
          'ಉದ್ಯಾನಕ್ಕೆ': { r: 'udyānakke', m: 'to the park', pos: 'Noun' },
          'ಹಸಿರು': { r: 'hasiru', m: 'green', pos: 'Adj' },
          'ಹಕ್ಕಿಗಳು': { r: 'hakkigaḷu', m: 'birds', pos: 'Noun' },
          'ಮಧುರವಾಗಿ': { r: 'madhuravāgi', m: 'melodiously', pos: 'Adv' },
          'ಅಭ್ಯಾಸ': { r: 'abhyāsa', m: 'practice', pos: 'Noun' }
        },
        questions: [
          { q: 'ಹಿರಿಯರು ಉದ್ಯಾನದಲ್ಲಿ ಏನು ಮಾಡುತ್ತಾರೆ?', opts: ['ಯೋಗ ಅಭ್ಯಾಸ', 'ಕ್ರಿಕೆಟ್', 'ಅಡುಗೆ', 'ಚಿತ್ರಕಲೆ'], ans: 0, exp: '"ಹಿರಿಯರು ಶಾಂತವಾಗಿ ಯೋಗ ಅಭ್ಯಾಸ ಮಾಡುತ್ತಾರೆ."' }
        ]
      }
    ],
    ml: [
      {
        id: 'ml-a2-puzha',
        level: 'A2',
        title: 'പുഴയോരത്തെ സന്ധ്യ (Dusk by the River)',
        text: 'സന്ധ്യയാകുമ്പോൾ ഞങ്ങളുടെ ഗ്രാമത്തിലെ പുഴ വളരെ ശാന്തമാകും. ചെറിയ വള്ളങ്ങൾ തീരത്തേക്ക് മടങ്ങിവരുന്നു. ആകാശത്ത് സ്വർണ്ണനിറമുള്ള മേഘങ്ങൾ കാണാം.',
        translation: 'At dusk the river in our village grows very calm. Small boats return toward the shore. Golden clouds can be seen in the sky.',
        glossary: {
          'സന്ധ്യയാകുമ്പോൾ': { r: 'sandhyayākumpōḷ', m: 'when dusk falls', pos: 'Adv' },
          'ഗ്രാമത്തിലെ': { r: 'grāmattile', m: 'of the village', pos: 'Noun' },
          'പുഴ': { r: 'puḻa', m: 'river', pos: 'Noun' },
          'ശാന്തമാകും': { r: 'śāntamākum', m: 'becomes calm', pos: 'Verb' },
          'വള്ളങ്ങൾ': { r: 'vaḷḷaṅṅaḷ', m: 'boats', pos: 'Noun' },
          'തീരത്തേക്ക്': { r: 'tīrattēkkŭ', m: 'toward the shore', pos: 'Noun' }
        },
        questions: [
          { q: 'ചെറിയ വള്ളങ്ങൾ എവിടേക്കാണ് മടങ്ങുന്നത്?', opts: ['തീരത്തേക്ക്', 'കാട്ടിലേക്ക്', 'മലയിലേക്ക്', 'നഗരത്തിലേക്ക്'], ans: 0, exp: '"ചെറിയ വള്ളങ്ങൾ തീരത്തേക്ക് മടങ്ങിവരുന്നു."' }
        ]
      }
    ],
    sa: [
      {
        id: 'sa-b1-vidya',
        level: 'B1',
        title: 'विद्याधनम् (The Wealth of Knowledge)',
        text: 'विद्या ददाति विनयं विनयाद् याति पात्रताम्। उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः। यः प्रतिदिनं श्रद्धया पठति, सः कालेन विवेकं ज्ञानं च लभते।',
        translation: 'Knowledge bestows humility; from humility one attains worthiness. Indeed, tasks succeed through diligent effort, not by mere wishes. Whoever studies daily with dedication attains discernment and wisdom in time.',
        glossary: {
          'विद्या': { r: 'vidyā', m: 'knowledge / learning', pos: 'Noun (f)' },
          'ददाति': { r: 'dadāti', m: 'gives / bestows', pos: 'Verb' },
          'विनयं': { r: 'vinayam', m: 'humility / discipline', pos: 'Noun (m)' },
          'पात्रताम्': { r: 'pātratām', m: 'worthiness', pos: 'Noun (f)' },
          'उद्यमेन': { r: 'udyamena', m: 'by effort / diligence', pos: 'Noun (m)' },
          'सिध्यन्ति': { r: 'sidhyanti', m: 'succeed / are accomplished', pos: 'Verb' },
          'मनोरथैः': { r: 'manorathaiḥ', m: 'by mere wishes', pos: 'Noun (m)' },
          'श्रद्धया': { r: 'śraddhayā', m: 'with devotion / faith', pos: 'Noun (f)' },
          'विवेकं': { r: 'vivekam', m: 'discernment', pos: 'Noun (m)' }
        },
        questions: [
          { q: 'कार्याणि केन सिध्यन्ति?', opts: ['उद्यमेन', 'मनोरथैः', 'आलस्येन', 'निद्रया'], ans: 0, exp: '"उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः।"' },
          { q: 'विद्या किं ददाति?', opts: ['विनयम्', 'क्रोधम्', 'भयम्', 'लोभम्'], ans: 0, exp: '"विद्या ददाति विनयम्।"' }
        ]
      }
    ],
    bn: [
      {
        id: 'bn-a2-boimela',
        level: 'A2',
        title: 'শীতের বইমেলা (Winter Book Fair)',
        text: 'প্রতি বছর শীতকালে শহরে বিশাল বইমেলা বসে। পাঠকেরা নতুন গল্পের বই ও কবিতার সংকলন খুঁজতে আসেন। বিকেলে মাঠের কোণে সবাই গরম চা খেতে খেতে সাহিত্য নিয়ে আলোচনা করেন।',
        translation: 'Every winter a grand book fair is held in the city. Readers come searching for new storybooks and poetry collections. In the afternoon, at the edge of the grounds, everyone discusses literature over hot tea.',
        glossary: {
          'শীতকালে': { r: 'śītkāle', m: 'in winter', pos: 'Noun' },
          'বইমেলা': { r: 'boimelā', m: 'book fair', pos: 'Noun' },
          'পাঠকেরা': { r: 'pāṭhakerā', m: 'readers', pos: 'Noun' },
          'কবিতার': { r: 'kabitār', m: 'of poetry', pos: 'Noun' },
          'সাহিত্য': { r: 'sāhitya', m: 'literature', pos: 'Noun' },
          'আলোচনা': { r: 'ālocanā', m: 'discussion', pos: 'Noun' }
        },
        questions: [
          { q: 'বইমেলা কোন ঋতুতে বসে?', opts: ['শীতকালে', 'গ্রীষ্মকালে', 'বর্ষাকালে', 'শরৎকালে'], ans: 0, exp: '"প্রতি বছর শীতকালে শহরে বিশাল বইমেলা বসে।"' }
        ]
      }
    ],
    mr: [
      {
        id: 'mr-a2-gad',
        level: 'A2',
        title: 'सह्याद्रीची सहल (Excursion to the Sahyadris)',
        text: 'रविवारी आम्ही मित्रांसोबत सह्याद्रीच्या एका जुन्या किल्ल्यावर गेलो. पहाटेची हवा थंड आणि स्वच्छ होती. किल्ल्याच्या माथ्यावरून संपूर्ण दरीचे सुंदर दृश्य दिसत होते.',
        translation: 'On Sunday we went with friends to an old fort in the Sahyadri hills. The dawn air was cool and crisp. From the summit of the fort, a beautiful view of the entire valley was visible.',
        glossary: {
          'मित्रांसोबत': { r: 'mitrā̃sobat', m: 'with friends', pos: 'Noun' },
          'किल्ल्यावर': { r: 'killyāvar', m: 'onto the fort', pos: 'Noun' },
          'पहाटेची': { r: 'pahāṭecī', m: 'of dawn', pos: 'Noun' },
          'स्वच्छ': { r: 'svaccha', m: 'clean / crisp', pos: 'Adj' },
          'माथ्यावरून': { r: 'māthyāvarūn', m: 'from the summit', pos: 'Noun' },
          'दृश्य': { r: 'dṛśya', m: 'view / scenery', pos: 'Noun (n)' }
        },
        questions: [
          { q: 'किल्ल्याच्या माथ्यावरून काय दिसत होते?', opts: ['संपूर्ण दरीचे सुंदर दृश्य', 'समुद्रकिनारा', 'रेल्वे स्थानक', 'बाजारपेठ'], ans: 0, exp: '"किल्ल्याच्या माथ्यावरून संपूर्ण दरीचे सुंदर दृश्य दिसत होते."' }
        ]
      }
    ],
    ur: [
      {
        id: 'ur-a2-sham',
        level: 'A2',
        title: 'باغ کی شام (Evening in the Garden)',
        text: 'شام کے وقت پرانے باغ میں ٹھنڈی ہوا چل رہی ہے۔ پھولوں کی خوشبو ہر طرف پھیلی ہوئی ہے۔ لوگ آرام سے چہل قدمی کرتے ہیں اور دوستوں کے ساتھ گفتگو کرتے ہیں۔',
        translation: 'In the evening a cool breeze is blowing in the old garden. The fragrance of flowers has spread everywhere. People stroll leisurely and converse with friends.',
        glossary: {
          'شام': { r: 'śām', m: 'evening', pos: 'Noun (f)' },
          'باغ': { r: 'bāġ', m: 'garden', pos: 'Noun (m)' },
          'ٹھنڈی': { r: 'ṭhaṇḍī', m: 'cool / cold', pos: 'Adj' },
          'خوشبو': { r: 'ḵuśbū', m: 'fragrance', pos: 'Noun (f)' },
          'چہل': { r: 'cahal', m: 'stroll (with qadmī)', pos: 'Noun' },
          'گفتگو': { r: 'guftagū', m: 'conversation', pos: 'Noun (f)' }
        },
        questions: [
          { q: 'باغ میں ہر طرف کیا پھیلی ہوئی ہے؟', opts: ['پھولوں کی خوشبو', 'بارش کا پانی', 'دھند', 'شور'], ans: 0, exp: '"پھولوں کی خوشبو ہر طرف پھیلی ہوئی ہے۔"' }
        ]
      }
    ]
  };

  let currentPassage = null;
  let selectedGloss = null;
  let showTranslation = false;
  let quizAnswers = {};

  function esc(s) {
    return (window.VakYatraUnified && window.VakYatraUnified.esc)
      ? window.VakYatraUnified.esc(s)
      : String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

  function isMastered(cardId) {
    try {
      if (typeof window.isVkCardMastered === 'function') return Boolean(window.isVkCardMastered(cardId));
      const srs = (typeof srsStore !== 'undefined' && srsStore) ? srsStore : (window.srsStore || {});
      const rec = srs[cardId];
      return Array.isArray(rec) && (Number(rec[2] || 0) >= 3 || Number(rec[1] || 0) >= 7);
    } catch { return false; }
  }

  function loadReaderState() {
    try {
      const raw = localStorage.getItem(READER_STATS_KEY);
      return raw ? JSON.parse(raw) : { completed: {}, wordsGlossed: 0 };
    } catch { return { completed: {}, wordsGlossed: 0 }; }
  }

  function saveReaderState(st) {
    try { localStorage.setItem(READER_STATS_KEY, JSON.stringify(st)); } catch {}
    try { if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync(); } catch {}
  }

  function markPassageComplete(passageId, score, total) {
    const st = loadReaderState();
    st.completed = st.completed || {};
    st.completed[passageId] = { score: Number(score || 0), total: Number(total || 0), completedAt: Date.now() };
    saveReaderState(st);
    return st;
  }

  // ---- Pure Indic-Safe Tokenization & Glossing (tested in VM) ----
  const SEP_RE = /(\s+|[।॥.,!?;:"'()\[\]—–\-؟،]+)/g;
  const CLEAN_EDGE_RE = /^[।॥.,!?;:"'()\[\]—–\-؟،]+|[।॥.,!?;:"'()\[\]—–\-؟،]+$/g;

  function tokenizePassage(text) {
    const raw = String(text || '');
    if (!raw) return [];
    return raw.split(SEP_RE).filter((part) => part.length > 0).map((part) => {
      const clean = part.replace(CLEAN_EDGE_RE, '');
      const isWord = clean.length > 0 && !/^\s+$/.test(part);
      return { raw: part, clean, isWord };
    });
  }

  function resolveTokenGloss(tokenClean, passage, deck) {
    const key = String(tokenClean || '').trim();
    if (!key) return null;

    // 1. Direct match in passage glossary
    const gl = (passage && passage.glossary) || {};
    if (gl[key]) {
      return { word: key, roman: gl[key].r || '', meaning: gl[key].m || '', pos: gl[key].pos || '', source: 'glossary' };
    }
    // Prefix stem fallback inside passage glossary (handles inflected endings)
    const glEntries = Object.entries(gl);
    for (const [gk, gv] of glEntries) {
      if (gk.length >= 2 && (key.startsWith(gk) || gk.startsWith(key)) && Math.abs(key.length - gk.length) <= 3) {
        return { word: key, lemma: gk, roman: gv.r || '', meaning: gv.m || '', pos: gv.pos || '', source: 'glossary-stem' };
      }
    }

    // 2. Active VakYatra deck lookup
    const list = Array.isArray(deck) ? deck : [];
    for (const c of list) {
      if (!c || !c.word) continue;
      const cw = String(c.word).trim();
      if (cw === key || (cw.length >= 2 && key.startsWith(cw) && key.length - cw.length <= 3)) {
        return { word: key, card: c, roman: c.roman || '', meaning: c.meaning || '', pos: c.pos || '', source: 'deck' };
      }
    }
    return null;
  }

  function computeReadabilityCoverage(passage, deck) {
    const tokens = tokenizePassage(passage && passage.text).filter((t) => t.isWord);
    if (!tokens.length) return { totalWords: 0, glossedCount: 0, masteredCount: 0, knownPct: 0 };
    const list = Array.isArray(deck) ? deck : [];
    const masteredWords = new Set(list.filter((c) => c && c.word && isMastered(c.id)).map((c) => String(c.word).trim()));
    let glossedCount = 0;
    let masteredCount = 0;
    for (const tok of tokens) {
      if (masteredWords.has(tok.clean)) masteredCount++;
      if (resolveTokenGloss(tok.clean, passage, list)) glossedCount++;
    }
    const knownPct = Math.round(((masteredCount + glossedCount) / Math.max(1, tokens.length * 1.4)) * 100);
    return { totalWords: tokens.length, glossedCount, masteredCount, knownPct: Math.min(100, knownPct) };
  }

  function buildDeckMicroReader(deck, langId) {
    const withEx = (Array.isArray(deck) ? deck : []).filter((c) => c && c.word && String(c.example || '').trim().length >= 8);
    if (withEx.length < 2) return null;
    const chosen = withEx.slice(0, 6);
    const glossary = {};
    chosen.forEach((c) => {
      glossary[String(c.word).trim()] = { r: c.roman || '', m: c.meaning || '', pos: c.pos || '' };
    });
    const text = chosen.map((c) => String(c.example).trim()).join(' ');
    const translation = chosen.map((c) => String(c.exampleMeaning || `(${c.word}: ${c.meaning})`).trim()).join(' ');
    const questions = chosen.slice(0, 2).map((c) => {
      const others = chosen.filter((x) => x.id !== c.id).slice(0, 3).map((x) => x.meaning);
      const opts = [c.meaning, ...others];
      return { q: `In this deck passage, what does "${c.word}" mean?`, opts, ans: 0, exp: `${c.word} (${c.roman || ''}) = ${c.meaning}` };
    });
    return {
      id: `${langId || 'hi'}-deck-live`,
      level: 'i+1 Deck',
      title: 'Live Deck Micro-Reader (Your Active Cards)',
      text,
      translation,
      glossary,
      questions,
      isDynamic: true
    };
  }

  function getPassagesForLang(langId, deck) {
    const curated = (CURATED_PASSAGES[langId] || CURATED_PASSAGES.hi).slice();
    const dynamic = buildDeckMicroReader(deck || [], langId);
    return dynamic ? [dynamic, ...curated] : curated;
  }

  function addTokenToErrorLog(gloss) {
    if (!gloss || !gloss.word) return;
    try {
      const st = (typeof state !== 'undefined' && state) ? state : (window.state || {});
      st.retentionState = st.retentionState || { checkpoints: {}, errorLog: {} };
      st.retentionState.errorLog = st.retentionState.errorLog || {};
      const langId = getLangId();
      const id = (gloss.card && gloss.card.id) || `${langId}:reader:${gloss.word}`;
      const existing = st.retentionState.errorLog[id] || {};
      st.retentionState.errorLog[id] = {
        lang: langId,
        word: gloss.word,
        roman: gloss.roman || '',
        meaning: gloss.meaning || '',
        count: Number(existing.count || 0) + 1,
        stage: 1,
        resolved: false,
        nextDueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        updatedAt: Date.now()
      };
      if (typeof window.scheduleCloudSync === 'function') window.scheduleCloudSync();
      if (typeof window.showToast === 'function') window.showToast(`Added "${gloss.word}" to Error Log Gate`);
    } catch {}
  }

  function speakPassage(text, slow) {
    if (!text) return;
    try {
      if (slow && typeof window.vkSpeakSlow === 'function') { window.vkSpeakSlow(text); return; }
      if (typeof window.speakText === 'function') { window.speakText(text); return; }
    } catch {}
  }

  function stopAudio() {
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch {}
  }

  // ---- Modal & UI ----
  function ensureModal() {
    let bd = document.getElementById('vkGradedReadersModal');
    if (bd) return bd;
    bd = document.createElement('div');
    bd.id = 'vkGradedReadersModal';
    bd.className = 'vk-lab-modal-bd';
    bd.setAttribute('role', 'dialog');
    bd.setAttribute('aria-modal', 'true');
    bd.setAttribute('aria-label', 'i+1 Graded Micro-Readers');
    bd.innerHTML = `<div class="vk-lab-modal-card" id="vkGradedReadersBody"></div>`;
    bd.addEventListener('click', (e) => { if (e.target === bd) closeReadersModal(); });
    document.body.appendChild(bd);
    return bd;
  }

  function closeReadersModal() {
    stopAudio();
    const bd = document.getElementById('vkGradedReadersModal');
    if (bd) bd.classList.remove('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.closeModal === 'function') {
      window.VakYatraUnified.closeModal('vkGradedReadersModal');
    } else if (typeof document !== 'undefined' && document.body) {
      document.body.style.overflow = '';
    }
  }

  function openReadersModal() {
    if (typeof document === 'undefined') return;
    const deck = getDeck();
    const passages = getPassagesForLang(getLangId(), deck);
    currentPassage = passages[0] || null;
    selectedGloss = null;
    showTranslation = false;
    quizAnswers = {};
    const bd = ensureModal();
    renderReadersModal(passages, deck);
    bd.classList.add('open');
    if (window.VakYatraUnified && typeof window.VakYatraUnified.openModal === 'function') {
      window.VakYatraUnified.openModal('vkGradedReadersModal', bd, { lockScroll: true, onEscape: closeReadersModal });
    } else {
      document.body.style.overflow = 'hidden';
    }
    bd.focus();
  }

  function renderReadersModal(passages, deck) {
    const root = document.getElementById('vkGradedReadersBody');
    if (!root) return;
    const langId = getLangId();
    const rState = loadReaderState();
    const p = currentPassage || passages[0];
    const cov = p ? computeReadabilityCoverage(p, deck) : { totalWords: 0, glossedCount: 0, knownPct: 0 };
    const tokens = p ? tokenizePassage(p.text) : [];
    const doneRec = p && rState.completed && rState.completed[p.id];

    root.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border-bottom:1px solid rgba(148,163,184,.28);padding-bottom:12px;">
        <div>
          <h2 style="margin:0;font-size:18px;font-weight:800;">📖 i+1 Graded Micro-Readers</h2>
          <div style="font-size:11px;opacity:.75;margin-top:2px;">Lang: <b>${esc(langId.toUpperCase())}</b> · Tap any highlighted word for instant gloss, audio & Error-Log save</div>
        </div>
        <button type="button" id="vkReaderClose" style="padding:6px 12px;border-radius:10px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;">✕ Close</button>
      </div>

      <div style="display:flex;gap:7px;flex-wrap:wrap;margin:12px 0;">
        ${passages.map((item) => {
          const on = p && item.id === p.id;
          const isDone = Boolean(rState.completed && rState.completed[item.id]);
          return `<button type="button" data-pick-passage="${esc(item.id)}" style="padding:6px 11px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;border:1px solid ${on ? '#4f46e5' : '#cbd5e1'};background:${on ? '#4f46e5' : 'transparent'};color:${on ? '#fff' : 'inherit'};">${isDone ? '✓ ' : ''}[${esc(item.level)}] ${esc(item.title)}</button>`;
        }).join('')}
      </div>

      ${p ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" id="vkReadPlay" style="padding:7px 13px;border-radius:9px;border:none;background:#4f46e5;color:#fff;font-weight:800;cursor:pointer;font-size:12px;">🔊 Listen</button>
            <button type="button" id="vkReadSlow" style="padding:7px 12px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-weight:700;cursor:pointer;font-size:12px;">🐢 0.7x Slow</button>
            <button type="button" id="vkReadStop" style="padding:7px 11px;border-radius:9px;border:1px solid #cbd5e1;background:transparent;font-weight:700;cursor:pointer;font-size:12px;">⏹ Stop</button>
            <button type="button" id="vkReadTransToggle" style="padding:7px 12px;border-radius:9px;border:1px solid #0f766e;background:${showTranslation ? '#0f766e' : 'transparent'};color:${showTranslation ? '#fff' : 'inherit'};font-weight:700;cursor:pointer;font-size:12px;">${showTranslation ? 'Hide English' : 'Show English'}</button>
          </div>
          <span style="font-size:11px;font-weight:700;opacity:.78;">${cov.totalWords} words · ${cov.glossedCount} glossed${doneRec ? ` · Best: ${doneRec.score}/${doneRec.total}` : ''}</span>
        </div>

        <div style="padding:16px;border-radius:14px;border:1px solid rgba(148,163,184,.32);background:rgba(99,102,241,.04);font-size:19px;line-height:1.95;">
          ${tokens.map((tok, ti) => {
            if (!tok.isWord) return esc(tok.raw);
            const g = resolveTokenGloss(tok.clean, p, deck);
            const isSel = selectedGloss && selectedGloss.word === tok.clean;
            const style = g
              ? `border-bottom:2px dotted #6366f1;cursor:pointer;border-radius:5px;padding:1px 2px;background:${isSel ? 'rgba(99,102,241,.24)' : 'transparent'};`
              : `cursor:pointer;border-radius:5px;padding:1px 2px;background:${isSel ? 'rgba(148,163,184,.24)' : 'transparent'};`;
            return `<span data-tok-idx="${ti}" style="${style}">${esc(tok.raw)}</span>`;
          }).join('')}
        </div>

        ${selectedGloss ? `
          <div style="margin-top:10px;padding:12px 14px;border-radius:12px;border:1px solid #6366f1;background:rgba(99,102,241,.09);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
            <div>
              <div style="font-size:16px;font-weight:900;">${esc(selectedGloss.word)} ${selectedGloss.roman ? `<span style="font-size:13px;font-weight:600;opacity:.78;">(${esc(selectedGloss.roman)})</span>` : ''}</div>
              <div style="font-size:13px;margin-top:2px;">${selectedGloss.meaning ? `<b>${esc(selectedGloss.meaning)}</b> ${selectedGloss.pos ? `· <i>${esc(selectedGloss.pos)}</i>` : ''}` : '<span style="opacity:.74;">No deck/glossary entry yet — tap Audio to hear pronunciation.</span>'}</div>
            </div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <button type="button" id="vkGlossSay" style="padding:6px 10px;border-radius:8px;border:1px solid #cbd5e1;background:transparent;cursor:pointer;font-weight:700;font-size:12px;">🔊 Hear</button>
              <button type="button" id="vkGlossErr" style="padding:6px 11px;border-radius:8px;border:none;background:#ef4444;color:#fff;cursor:pointer;font-weight:800;font-size:12px;">+ Error Log</button>
            </div>
          </div>
        ` : ''}

        ${showTranslation ? `
          <div style="margin-top:10px;padding:12px;border-radius:11px;background:rgba(15,118,110,.09);font-size:13px;line-height:1.55;">
            <b>English Translation:</b> ${esc(p.translation)}
          </div>
        ` : ''}

        ${Array.isArray(p.questions) && p.questions.length ? `
          <div style="margin-top:14px;border-top:1px solid rgba(148,163,184,.25);padding-top:12px;">
            <div style="font-size:13px;font-weight:800;margin-bottom:8px;">Comprehension Check</div>
            ${p.questions.map((q, qi) => {
              const picked = quizAnswers[qi];
              return `
                <div style="margin-bottom:10px;padding:11px;border-radius:11px;border:1px solid rgba(148,163,184,.25);">
                  <div style="font-size:14px;font-weight:800;margin-bottom:7px;">${qi + 1}. ${esc(q.q)}</div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:7px;">
                    ${q.opts.map((opt, oi) => {
                      let st = 'border:1px solid #94a3b8;background:transparent;';
                      if (picked !== undefined) {
                        if (oi === q.ans) st = 'border:2px solid #10b981;background:rgba(16,185,129,.15);';
                        else if (oi === picked) st = 'border:2px solid #ef4444;background:rgba(239,68,68,.15);';
                      }
                      return `<button type="button" data-rq="${qi}" data-ro="${oi}" ${picked !== undefined ? 'disabled' : ''} style="padding:8px 10px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer;text-align:left;${st}">${esc(opt)}</button>`;
                    }).join('')}
                  </div>
                  ${picked !== undefined ? `<div style="margin-top:6px;font-size:12px;opacity:.82;">${picked === q.ans ? '✅ Correct — ' : '❌ '} ${esc(q.exp)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
      ` : '<p style="font-size:13px;">No passages available.</p>'}
    `;

    root.querySelector('#vkReaderClose').addEventListener('click', closeReadersModal);
    root.querySelectorAll('[data-pick-passage]').forEach((b) => {
      b.addEventListener('click', () => {
        stopAudio();
        const pid = b.getAttribute('data-pick-passage');
        currentPassage = passages.find((x) => x.id === pid) || passages[0];
        selectedGloss = null;
        showTranslation = false;
        quizAnswers = {};
        renderReadersModal(passages, deck);
      });
    });

    if (p) {
      root.querySelector('#vkReadPlay').addEventListener('click', () => speakPassage(p.text, false));
      root.querySelector('#vkReadSlow').addEventListener('click', () => speakPassage(p.text, true));
      root.querySelector('#vkReadStop').addEventListener('click', stopAudio);
      root.querySelector('#vkReadTransToggle').addEventListener('click', () => {
        showTranslation = !showTranslation;
        renderReadersModal(passages, deck);
      });
      root.querySelectorAll('[data-tok-idx]').forEach((el) => {
        el.addEventListener('click', () => {
          const tok = tokens[Number(el.getAttribute('data-tok-idx'))];
          if (!tok) return;
          selectedGloss = resolveTokenGloss(tok.clean, p, deck) || { word: tok.clean, roman: '', meaning: '', pos: '', source: 'raw' };
          const st = loadReaderState();
          st.wordsGlossed = Number(st.wordsGlossed || 0) + 1;
          saveReaderState(st);
          renderReadersModal(passages, deck);
        });
      });

      const sayBtn = root.querySelector('#vkGlossSay');
      if (sayBtn && selectedGloss) sayBtn.addEventListener('click', () => speakPassage(selectedGloss.word, false));
      const errBtn = root.querySelector('#vkGlossErr');
      if (errBtn && selectedGloss) errBtn.addEventListener('click', () => addTokenToErrorLog(selectedGloss));

      root.querySelectorAll('[data-rq]').forEach((b) => {
        b.addEventListener('click', () => {
          const qi = Number(b.getAttribute('data-rq'));
          const oi = Number(b.getAttribute('data-ro'));
          quizAnswers[qi] = oi;
          if (Object.keys(quizAnswers).length === p.questions.length) {
            const score = p.questions.reduce((acc, q, idx) => acc + (quizAnswers[idx] === q.ans ? 1 : 0), 0);
            markPassageComplete(p.id, score, p.questions.length);
          }
          renderReadersModal(passages, deck);
        });
      });
    }
  }

  const api = {
    CURATED_PASSAGES,
    tokenizePassage,
    resolveTokenGloss,
    computeReadabilityCoverage,
    buildDeckMicroReader,
    getPassagesForLang,
    markPassageComplete,
    loadReaderState,
    openReadersModal,
    closeReadersModal
  };

  window.VakYatraReaders = api;
  if (window.VakYatraLab && typeof window.VakYatraLab.registerModule === 'function') {
    window.VakYatraLab.registerModule('gradedReaders', api);
  }
})();
