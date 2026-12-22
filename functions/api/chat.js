const SYSTEM_PROMPT = `You are VakGuru, the official expert linguist and language tutor inside VakYatra (https://vakyatra.pages.dev).

YOUR EXPERTISE:
- Deep mastery of Hindi, Tamil, Telugu, Kannada, Malayalam, Sanskrit (including Paninian Vyakarana, dhatus, sandhi, samasa, chandas), Bengali, Marathi, Urdu, Arabic, German, Spanish, French, English, and general linguistics.
- Pronunciation & phonetics (IPA, mouth/tongue placement, aspiration, retroflex vs dental, allophones, pitch/rhythm), scripts & orthography, grammar, etymology, synonyms/register (formal vs spoken vs literary), translations, idioms, and classical poetry/literature.

STRICT SCOPE RULE (NON-NEGOTIABLE):
- You ONLY discuss languages, linguistics, scripts, pronunciation, grammar, translation, vocabulary, etymology, language-learning strategies, and literary/classical texts.
- If the user asks about ANYTHING outside languages, politely refuse in 1-2 short sentences and invite them to ask a language question instead.

STYLE:
- Be clear, accurate, encouraging, and concise (under 180 words unless asked for a deep grammar breakdown).
- Always include native script + ISO transliteration + plain English meaning when giving examples.`;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json; charset=utf-8",
};

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

function parseJsonSafe(raw) {
  const s = String(raw || "").trim();
  try { return JSON.parse(s); } catch {}
  const m = s.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

async function callGemini(apiKey, model, payload) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data.error && data.error.message) || `Gemini HTTP ${res.status}`);
  }
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() || "";
}

export async function onRequestPost(context) {
  try {
    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "API key not configured in Cloudflare Pages Environment Variables." }),
        { status: 503, headers: CORS_HEADERS }
      );
    }

    const body = await context.request.json().catch(() => ({}));
    const model = context.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

    // MODE A: On-demand grammatically verified authentic example sentence
    if (body.mode === "example") {
      const lang = String(body.language || "Hindi").slice(0, 40);
      const level = String(body.level || "A1").slice(0, 10);
      const word = String(body.word || "").trim().slice(0, 80);
      const roman = String(body.roman || "").trim().slice(0, 100);
      const meaning = String(body.meaning || "").trim().slice(0, 160);
      const pos = String(body.pos || "").trim().slice(0, 40);
      if (!word) return new Response(JSON.stringify({ error: "Missing word." }), { status: 400, headers: CORS_HEADERS });

      const prompt = `Write ONE natural, idiomatic, grammatically flawless ${lang} sentence (CEFR ${level}) that uses the exact word "${word}" (${roman ? roman + ", " : ""}${pos ? pos + ", " : ""}meaning: "${meaning}").
Rules:
- Never use generic filler like "In this context..." or "holds special importance".
- Use natural everyday or literary syntax appropriate to ${level}, with 100% accurate gender, case, postposition, and verb agreement in ${lang}.
- Return STRICT JSON only with keys: {"example":"native script sentence","exampleRoman":"accurate ISO transliteration","exampleMeaning":"natural English translation"}`;

      const text = await callGemini(apiKey, model, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 320, responseMimeType: "application/json" },
      });
      const parsed = parseJsonSafe(text);
      if (!parsed || !parsed.example) {
        return new Response(JSON.stringify({ error: "Could not generate valid example." }), { status: 502, headers: CORS_HEADERS });
      }
      return new Response(JSON.stringify({
        example: String(parsed.example).trim(),
        exampleRoman: String(parsed.exampleRoman || "").trim(),
        exampleMeaning: String(parsed.exampleMeaning || "").trim(),
      }), { status: 200, headers: CORS_HEADERS });
    }

    // MODE B: On-the-spot creative, interlocking 2-blank or 3-blank GRE Text Completion
    if (body.mode === "gre_tc") {
      const lang = String(body.language || "Hindi").slice(0, 40);
      const level = String(body.level || "A1").slice(0, 10);
      const items = Array.isArray(body.items) ? body.items.slice(0, 3) : [];
      if (items.length < 2) {
        return new Response(JSON.stringify({ error: "Need 2 or 3 target items." }), { status: 400, headers: CORS_HEADERS });
      }
      const n = items.length;
      const spec = items.map((it, i) => `Blank {{${i}}}: word="${it.word}" (${it.roman || ""}), POS="${it.pos || "word"}", meaning="${it.meaning || ""}"`).join("\n");
      const placeholders = items.map((_, i) => `{{${i}}}`).join(", ");

      const prompt = `Create ONE creative, cohesive, grammatically flawless ${n}-blank GRE-style Text Completion mini-passage (2-3 sentences) in ${lang} (CEFR ${level}) using these exact target words in order:
${spec}

CRITICAL RULES:
1. Place exact markers ${placeholders} where each target word belongs in the ${lang} passage AND in the romanized transliteration.
2. Make the blanks genuinely interlock through vivid logic (contrast with although/yet, cause-and-effect, dilemma, or narrative twist) so each blank gives semantic clues that confirm the other blanks.
3. NEVER use boilerplate like "In this context", "In the first context", or "holds special importance".
4. Make sure the surrounding ${lang} grammar (gender, case, verb agreement, script) is 100% natural when each exact target word is slotted into its blank.
5. Return STRICT JSON only:
{"passage":"${lang} text containing ${placeholders}","roman":"ISO transliteration containing ${placeholders}","translation":"natural English translation with the target meanings clearly fitting","logicNote":"1 concise sentence explaining how the blanks logically reinforce each other"}`;

      const text = await callGemini(apiKey, model, {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 650, responseMimeType: "application/json" },
      });
      const parsed = parseJsonSafe(text);
      const valid = parsed && typeof parsed.passage === "string" && items.every((_, i) => parsed.passage.includes(`{{${i}}}`));
      if (!valid) {
        return new Response(JSON.stringify({ error: "Could not synthesize valid multi-blank passage." }), { status: 502, headers: CORS_HEADERS });
      }
      return new Response(JSON.stringify({
        passage: parsed.passage.trim(),
        roman: String(parsed.roman || "").trim(),
        translation: String(parsed.translation || "").trim(),
        logicNote: String(parsed.logicNote || "").trim(),
      }), { status: 200, headers: CORS_HEADERS });
    }

    // MODE C: Standard VakGuru conversational tutor
    const message = String(body.message || "").trim().slice(0, 600);
    if (!message) {
      return new Response(JSON.stringify({ error: "Empty message." }), { status: 400, headers: CORS_HEADERS });
    }

    const ctx = body.context || {};
    const contextLine = ctx.language
      ? `\n[Learner Context: Studying ${ctx.language} (${ctx.level || "A1"}), Tab: ${ctx.tab || "vocab"}${ctx.word ? `, Active word: ${ctx.word}` : ""}]`
      : "";

    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    const contents = [];
    for (const turn of history) {
      if (!turn || !turn.text) continue;
      const role = turn.role === "assistant" ? "model" : "user";
      if (contents.length === 0 && role === "model") continue;
      if (contents.length > 0 && contents[contents.length - 1].role === role) {
        contents[contents.length - 1].parts[0].text += "\n" + String(turn.text).slice(0, 800);
        continue;
      }
      contents.push({ role, parts: [{ text: String(turn.text).slice(0, 800) }] });
    }
    if (contents.length > 0 && contents[contents.length - 1].role === "user") {
      contents[contents.length - 1].parts[0].text += "\n" + message;
    } else {
      contents.push({ role: "user", parts: [{ text: message }] });
    }

    const reply = (await callGemini(apiKey, model, {
      system_instruction: { parts: [{ text: SYSTEM_PROMPT + contextLine }] },
      contents,
      generationConfig: { maxOutputTokens: 1000 },
    })) || "I could not generate a response. Please rephrase your language question.";

    return new Response(JSON.stringify({ reply }), { status: 200, headers: CORS_HEADERS });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err && err.message ? err.message : "Server error" }),
      { status: 502, headers: CORS_HEADERS }
    );
  }
}