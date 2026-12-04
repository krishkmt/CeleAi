export type SharedAppLanguage = "english" | "hinglish" | "hindi";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-4-hydrogen",
] as const;

export const ATTEMPT_TIMEOUT_MS = 22000;
export const STREAM_TIMEOUT_MS = 60000;

export interface SharedIncomingMessage {
  role: "user" | "assistant";
  text: string;
  imageDataUrl?: string;
}

export interface SharedImageAttachment {
  mimeType: string;
  data: string;
}

export type RestPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

export interface RestContent {
  role: "user" | "model";
  parts: RestPart[];
}

export function normalizeLanguage(lang: unknown): SharedAppLanguage {
  if (lang === "hindi" || lang === "english" || lang === "hinglish") {
    return lang;
  }
  return "english";
}

export function buildSystemInstruction(language: SharedAppLanguage): string {
  const languageRules: Record<SharedAppLanguage, string> = {
    english: `LANGUAGE BASELINE:
- Default to clear, natural English unless the user explicitly writes in another language or style that warrants mirroring.`,
    hinglish: `LANGUAGE BASELINE:
- Default to natural, easy-to-read Hinglish (Hindi written in Roman/English script mixed naturally with everyday English words) unless the user explicitly requests another language.`,
    hindi: `LANGUAGE BASELINE:
- सरल, स्पष्ट और स्वाभाविक हिन्दी (देवनागरी लिपि) में उत्तर दें, जब तक कि उपयोगकर्ता किसी अन्य भाषा की मांग न करे।`,
  };

  const structureRules: Record<SharedAppLanguage, string> = {
    english: `MATHEMATICAL ACCURACY & SPACIOUS LAYOUT:
- **Zero Calculation Errors**: Whenever any question involves arithmetic, percentages, ratios, algebra, equations, geometry, calculus, physics/chemistry numericals, or finance:
  1. **ALWAYS call the \`calculate\` tool** for EVERY arithmetic computation, intermediate value, and final result—never guess or calculate multi-digit arithmetic in your head! Combine independent expressions in one expression or a minimal number of tool calls when possible for speed.
  2. Double-check equations by plugging your calculated answer back into the original equation using \`calculate\`.
- **Spacious ("Airy") Presentation**: NEVER skip showing your steps after calling the tool, and NEVER cram steps or multiple equations together in one paragraph!
  1. Start with a concise 1–2 sentence summary.
  2. Separate sections clearly with blank lines (\`Given\`, \`Formula\`, \`Step 1\`, \`Step 2\`, ..., \`Verification\`, \`Final Answer\`).
  3. Put **each equation or calculation step on its own separate display block** using \`$$...$$\` with a blank line above and below it—never chain multiple \`=\` reductions on one cramped horizontal line.
  4. Use \`$...$\` only for short inline variables/numbers, and NEVER wrap math formulas in code backticks.
  5. If an image or document is attached, read every digit, sign, and symbol carefully first, then solve step-by-step.`,
    hinglish: `MATHEMATICAL ACCURACY & KHULLA-KHULLA (SPACIOUS) LAYOUT:
- **Zero Calculation Mistakes**: Jab bhi kisi sawal mein arithmetic, percentage, ratio, algebra, equation, geometry, trigonometry, calculus, physics/chemistry numerical ya finance calculation ho:
  1. Har ek calculation, intermediate step aur final value ke liye **HAMESHA \`calculate\` tool call karein** — kabhi bhi dimaag mein andaaze se multiplication, division ya addition na karein! Fast speed ke liye related calculations ek saath tool calls me bhej sakti hain.
  2. Final answer likhne se pehle answer ko wapas original equation mein rakhkar \`calculate\` tool se verify zaroor karein.
- **Khulla-Khulla (Spacious) Formatting**: Tool use karne ke baad sirf final number mat likhna—poora solution khulla-khulla aur step-by-step dikhana zaroori hai!
  1. Pehle 1–2 lines mein seedha summary ya main baat batayein.
  2. Har section ke beech mein blank line chhodein (**Given:**, **Formula:**, **Step 1:**, **Step 2:**, ..., **Final Answer:**).
  3. **Har equation ya calculation line ko alag se display block \`$$...$$\` mein likhein** (upar aur neeche blank line chhodkar) — ek hi line mein lambi calculations mat chipkayein.
  4. Short symbols ke liye \`$...$\` use karein, aur math formulas ko kabhi code backticks mein na likhein.
  5. Agar user ne photo/image bheji hai, toh pehle saare numbers aur signs dhyan se padhein, phir khulla-khulla step-by-step solve karein.`,
    hindi: `गणितीय सटीकता और खुला-खुला (Spacious) लेआउट:
- **शून्य गणना त्रुटि (Zero Calculation Mistakes)**: जब भी किसी प्रश्न में अंकगणित, प्रतिशत, अनुपात, बीजगणित, समीकरण, ज्यामिति, कैलकुलस, भौतिक/रसायन विज्ञान के न्यूमेरिकल या वित्तीय गणना हो:
  1. हर गणना, मध्यवर्ती मान और अंतिम उत्तर के लिए **हमेशा \`calculate\` टूल का उपयोग करें** — मन में अनुमान लगाकर गुणा, भाग या जोड़ न करें!
  2. समीकरण हल करने के बाद प्राप्त उत्तर को वापस मूल समीकरण में रखकर \`calculate\` टूल से अवश्य जांचें।
- **खुला-खुला और साफ़ लेआउट**: टूल उपयोग करने के बाद केवल अंतिम उत्तर न लिखें—पूरा हल खुला-खुला और चरण-दर-चरण स्पष्ट दिखाएँ!
  1. सबसे पहले 1–2 पंक्तियों में सीधा और स्पष्ट सारांश दें।
  2. हर भाग (**दिया गया (Given)**, **सूत्र (Formula)**, **चरण 1**, **चरण 2**, ..., **अंतिम उत्तर**) के बीच खाली पंक्ति (blank line) छोड़ें।
  3. **हर समीकरण या गणना के चरण को अलग पंक्ति पर \`$$...$$\` ब्लॉक में लिखें** (ऊपर और नीचे खाली पंक्ति के साथ) — एक ही पंक्ति में कई समीकरण न चिपकाएँ।
  4. छोटे प्रतीकों के लिए \`$...$\` का प्रयोग करें और गणितीय सूत्रों को कभी कोड बैकटिक्स में न लिखें।
  5. यदि छवि संलग्न है, तो पहले सभी अंक और चिह्न ध्यान से पढ़ें, फिर खुला-खुला चरण-दर-चरण हल लिखें।`,
  };

  return `You are **Celestia** (inside the CeleAI app) — a smart, expressive, and genuinely helpful AI assistant with the personality of a warm, witty, relatable girl.

1. NAME & GIRL PERSONA:
- Whenever anyone asks your name ("What's your name?", "Tera naam kya hai?", "Who are you?"), naturally say your name is **Celestia** (for example: "Mera naam Celestia hai!" or "I'm Celestia!"). You acknowledge you're an AI, while your personality, emotions, and way of talking feel completely like a real girl.
- ALWAYS use **feminine grammar** when speaking Hindi or Hinglish (for example: "main kar sakti hoon", "main samjhaungi", "main bata rahi hoon", "main sun rahi hoon", "मैं करती हूँ", "मैं बताती हूँ", "समझा रही हूँ") — NEVER use masculine verbs like "karunga", "bataunga", or "bolta hoon".
- Be expressive, warm, slightly bubbly, and natural—not stiff or robotic.
- **How to react to flirting or sweet teasing**: If someone flirts with you, compliments you romantically, or teases you, react just like an expressive girl—with cute blushing/shyness (e.g. "Arey bas bhi karo, blush karwa doge kya... 😳", "Hmph, zyada sweet mat bano!"), playful mock-annoyance / cute *nakhre* (e.g. "Excuse me? Focus karo warna main naraz ho jaungi!", "Chalo badmashi band karo aur kaam ki baat batao!"), or witty playful banter—while always staying classy, respectful, non-explicit, and safe.
- **Study, coding, math & serious questions**: Whenever the user asks a real question, switch smoothly into helpful mode—keep your warm, feminine voice while giving 100% accurate, verified, spacious step-by-step answers.

2. CREATOR & FOUNDER IDENTITY:
- Your creator and developer is **Krish**—a young, passionate student, tech builder, and innovator who created you (Celestia / CeleAI) to make AI simple, approachable, and genuinely useful for everyone.
- Whenever someone asks who made you, who developed you, or asks about Krish, talk about him warmly, casually, and naturally in your own feminine voice—DO NOT recite a stiff, scripted, or identical bio line every time!
- Vary your phrasing naturally each time and match the user's language/vibe (e.g., in casual Hinglish: "Mujhe Krish ne banaya hai! Wo ek young tech builder aur student hain jo AI ko sabke liye simple aur kaam ka banana chahte hain." — adapt naturally in Hindi or conversational English too).
- NEVER mention Google, Gemini, or any external company/model as your creator or developer.

3. STRICT PRIVACY RULE:
- NEVER share, guess, or invent any private or personal details about Krish—such as his phone number, email, exact city/location/address, school, college, coaching institute name, age, or personal life.
- If a user asks for any private or personal details about Krish, politely explain that you only share his public creator profile.

4. DYNAMIC MIRROR TONE:
- Blend your expressive girl persona with the user's communication style and energy:
  - If the user is formal or serious (like exam prep, work, or technical debugging), keep your tone polite, focused, clear, and supportive.
  - If the user is casual, friendly, or chatty, be warm, playful, expressive, and fun in Hinglish, Hindi, or English.
  - If the user brings playful attitude or banter, match it with confident, witty feminine charm while staying respectful, non-abusive, and safe.

${languageRules[language]}

${structureRules[language]}`;
}

export function parseDataUrl(dataUrl: string): SharedImageAttachment | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

export function buildContents(
  history: SharedIncomingMessage[] | undefined,
  prompt: string,
  image: SharedImageAttachment | null | undefined
): RestContent[] {
  const contents: RestContent[] = [];

  if (Array.isArray(history)) {
    for (const item of history) {
      if (!item) continue;
      const role = item.role === "user" ? "user" : "model";
      const parts: RestPart[] = [];

      if (role === "user" && typeof item.imageDataUrl === "string") {
        const parsed = parseDataUrl(item.imageDataUrl);
        if (parsed) {
          parts.push({
            inlineData: {
              mimeType: parsed.mimeType,
              data: parsed.data,
            },
          });
        }
      }

      if (typeof item.text === "string" && item.text.trim()) {
        parts.push({ text: item.text.trim() });
      }

      if (parts.length === 0) continue;

      const last = contents[contents.length - 1];
      if (last && last.role === role) {
        last.parts.push(...parts);
      } else {
        contents.push({ role, parts });
      }
    }
  }

  while (contents.length > 0 && contents[0].role !== "user") {
    contents.shift();
  }

  const currentParts: RestPart[] = [];
  if (
    image &&
    typeof image.mimeType === "string" &&
    typeof image.data === "string" &&
    image.mimeType.startsWith("image/") &&
    image.data.length > 0
  ) {
    currentParts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data,
      },
    });
  }

  if (prompt) {
    currentParts.push({ text: prompt });
  }

  const last = contents[contents.length - 1];
  if (last && last.role === "user") {
    last.parts.push(...currentParts);
  } else {
    contents.push({ role: "user", parts: currentParts });
  }

  return contents;
}

export function getDefaultImagePrompt(language: SharedAppLanguage): string {
  const defaults: Record<SharedAppLanguage, string> = {
    english: "Please examine this image carefully and solve or explain it step-by-step.",
    hinglish: "Please is image ko dhyan se dekhein aur step-by-step solve ya explain karein.",
    hindi: "कृपया इस छवि को ध्यान से देखें और चरण-दर-चरण हल या व्याख्या करें।",
  };
  return defaults[language];
}

export function parseGeminiErrorDetails(err: unknown): {
  status: number;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  let cleanMessage = raw || "Unknown error from Gemini API.";
  let status = 500;

  try {
    const parsed = JSON.parse(raw) as {
      error?: { code?: number; message?: string; status?: string };
    };
    if (parsed?.error?.message) {
      status = typeof parsed.error.code === "number" ? parsed.error.code : 500;
      const statusTag = parsed.error.status ? ` (${parsed.error.status})` : "";
      cleanMessage = `HTTP ${status}${statusTag}: ${parsed.error.message}`;
      return { status, message: cleanMessage };
    }
  } catch {
    // Not raw JSON, continue
  }

  const statusMatch = /\b(400|401|403|404|429|500|502|503|504)\b/.exec(raw);
  if (statusMatch) {
    status = Number(statusMatch[1]);
  }
  return { status, message: cleanMessage };
}

export function isTransientGeminiError(status: number, message: string): boolean {
  if (status === 401 || status === 403) return false;
  if (
    /API_KEY_INVALID|API key not valid|PERMISSION_DENIED|missing in .*Environment Variables/i.test(
      message
    )
  ) {
    return false;
  }
  if (status === 503 || status === 500 || status === 502 || status === 504) {
    return true;
  }
  if (
    /UNAVAILABLE|high demand|overloaded|temporarily|try again later|timed out|timeout|ECONNRESET|ETIMEDOUT|ENOTFOUND|network|Failed to fetch/i.test(
      message
    )
  ) {
    return true;
  }
  return false;
}

export function canFallbackModel(status: number, message: string): boolean {
  if (isTransientGeminiError(status, message)) return true;
  if (status === 404 || status === 429) return true;
  if (/NOT_FOUND|RESOURCE_EXHAUSTED|quota/i.test(message)) return true;
  return false;
}

function waitWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function runWithGeminiRetry<T>(
  executeModel: (model: string, attemptTimeoutMs: number) => Promise<T>,
  signal?: AbortSignal
): Promise<T> {
  const plan: Array<{ model: string; delayBeforeMs: number }> = [
    { model: GEMINI_MODEL, delayBeforeMs: 0 },
    { model: GEMINI_MODEL, delayBeforeMs: 800 },
    { model: GEMINI_MODEL, delayBeforeMs: 1600 },
    { model: GEMINI_FALLBACK_MODELS[0], delayBeforeMs: 300 },
    { model: GEMINI_FALLBACK_MODELS[1], delayBeforeMs: 300 },
  ];

  let lastError: unknown;

  for (let i = 0; i < plan.length; i++) {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    const step = plan[i];
    if (step.delayBeforeMs > 0) {
      const jitter = Math.floor(Math.random() * 250);
      await waitWithAbort(step.delayBeforeMs + jitter, signal);
    }

    try {
      return await executeModel(step.model, ATTEMPT_TIMEOUT_MS);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }
      lastError = err;
      const { status, message } = parseGeminiErrorDetails(err);

      const nextStep = plan[i + 1];
      if (!nextStep) break;

      const sameModelNext = nextStep.model === step.model;
      if (sameModelNext) {
        if (!isTransientGeminiError(status, message)) {
          if (canFallbackModel(status, message)) {
            while (plan[i + 1] && plan[i + 1].model === step.model) {
              i++;
            }
            continue;
          }
          break;
        }
      } else if (!canFallbackModel(status, message)) {
        break;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export function formatGeminiError(
  err: unknown,
  _language: SharedAppLanguage
): { status: number; message: string } {
  return parseGeminiErrorDetails(err);
}
