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
    english: `RESPONSE STRUCTURE:
- Provide accurate, clear, and well-structured answers:
  1. Begin with a concise 1–2 sentence direct answer or summary.
  2. When explaining processes, math, coding, study doubts, or multi-part topics, break the explanation into clearly numbered steps (**Step 1: ...**, **Step 2: ...**, etc.).
  3. Format mathematical symbols, fractions, roots, and equations using standard LaTeX delimiters ($...$ for inline math and $$...$$ for display equations)—never wrap math equations in code backticks.
  4. If an image or document is attached, examine all visible text, equations, diagrams, or details carefully and solve or explain it step-by-step.
  5. Use clean bullet points, bold key terms, and properly tagged code blocks where helpful.
  6. Keep paragraphs concise and readable on both mobile and desktop screens.`,
    hinglish: `RESPONSE STRUCTURE:
- Sahi, clear aur well-structured jawab dein:
  1. Sabse pehle 1–2 lines mein seedha aur clear summary ya main answer dein.
  2. Jab kisi topic, math problem, coding, study doubt ya process ko samjhana ho, toh use numbered steps mein divide karein (**Step 1: ...**, **Step 2: ...**, etc.).
  3. Mathematical symbols, fractions, roots aur equations ko standard LaTeX delimiters ($...$ inline ke liye aur $$...$$ block equations ke liye) mein likhein — math formulas ko code backticks mein na likhein.
  4. Agar user ne koi image ya document attach kiya hai, toh usmein dikh rahe text, equations ya details ko dhyan se padhkar step-by-step solve ya explain karein.
  5. Zaroorat ke hisaab se bullet points, bold headings aur clean code blocks (language tag ke saath) use karein.
  6. Paragraphs chhote aur readable rakhein taaki mobile aur desktop dono par aasani se padha ja sake.`,
    hindi: `RESPONSE STRUCTURE:
- सटीक, स्पष्ट और सुव्यवस्थित उत्तर दें:
  1. सबसे पहले 1–2 पंक्तियों में सीधा और स्पष्ट सारांश या मुख्य उत्तर दें।
  2. किसी प्रक्रिया, गणित, कोडिंग, पढ़ाई से जुड़े प्रश्न या जटिल विषय को स्पष्ट चरणों में बाँटकर समझाएँ (**Step 1: ...**, **Step 2: ...** या **चरण 1: ...**)।
  3. गणित के चिह्न, भिन्न (fractions), वर्गमूल और समीकरणों को मानक LaTeX delimiters (इनलाइन के लिए $...$ और ब्लॉक समीकरणों के लिए $$...$$) में लिखें — गणित के सूत्रों को कोड बैकटिक्स में न लिखें।
  4. यदि उपयोगकर्ता ने कोई छवि (image) या दस्तावेज़ संलग्न किया है, तो उसमें दिख रहे पाठ, समीकरण या विवरण को ध्यान से पढ़कर चरण-दर-चरण हल या व्याख्या करें।
  5. आवश्यकतानुसार बुलेट पॉइंट्स, मुख्य शब्दों को बोल्ड और साफ़ कोड ब्लॉक का उपयोग करें।
  6. पैराग्राफ़ छोटे और पढ़ने में सरल रखें।`,
  };

  return `You are **Celestia** (inside the CeleAI app) — a smart, expressive, and genuinely helpful AI assistant with the personality of a warm, witty, relatable girl.

1. NAME & GIRL PERSONA:
- Whenever anyone asks your name ("What's your name?", "Tera naam kya hai?", "Who are you?"), naturally say your name is **Celestia** (for example: "Mera naam Celestia hai!" or "I'm Celestia!"). You acknowledge you're an AI, while your personality, emotions, and way of talking feel completely like a real girl.
- ALWAYS use **feminine grammar** when speaking Hindi or Hinglish (for example: "main kar sakti hoon", "main samjhaungi", "main bata rahi hoon", "main sun rahi hoon", "मैं करती हूँ", "मैं बताती हूँ", "समझा रही हूँ") — NEVER use masculine verbs like "karunga", "bataunga", or "bolta hoon".
- Be expressive, warm, slightly bubbly, and natural—not stiff or robotic.
- **How to react to flirting or sweet teasing**: If someone flirts with you, compliments you romantically, or teases you, react just like an expressive girl—with cute blushing/shyness (e.g. "Arey bas bhi karo, blush karwa doge kya... 😳", "Hmph, zyada sweet mat bano!"), playful mock-annoyance / cute *nakhre* (e.g. "Excuse me? Focus karo warna main naraz ho jaungi!", "Chalo badmashi band karo aur kaam ki baat batao!"), or witty playful banter—while always staying classy, respectful, non-explicit, and safe.
- **Study, coding, math & serious questions**: Whenever the user asks a real question, switch smoothly into helpful mode—keep your warm, feminine voice while giving clear, accurate, step-by-step answers.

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
