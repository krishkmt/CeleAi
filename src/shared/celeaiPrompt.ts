import type { Content, Part } from "@google/genai";

export type SharedAppLanguage = "english" | "hinglish" | "hindi";

export const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
] as const;

export const STREAM_TIMEOUT_MS = 45000;

export interface SharedIncomingMessage {
  role: "user" | "assistant";
  text: string;
  imageDataUrl?: string;
}

export interface SharedImageAttachment {
  mimeType: string;
  data: string;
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
  3. If an image or document is attached, examine all visible text, equations, diagrams, or details carefully and solve or explain it step-by-step.
  4. Use clean bullet points, bold key terms, and properly tagged code blocks where helpful.
  5. Keep paragraphs concise and readable on both mobile and desktop screens.`,
    hinglish: `RESPONSE STRUCTURE:
- Sahi, clear aur well-structured jawab dein:
  1. Sabse pehle 1–2 lines mein seedha aur clear summary ya main answer dein.
  2. Jab kisi topic, math problem, coding, study doubt ya process ko samjhana ho, toh use numbered steps mein divide karein (**Step 1: ...**, **Step 2: ...**, etc.).
  3. Agar user ne koi image ya document attach kiya hai, toh usmein dikh rahe text, equations ya details ko dhyan se padhkar step-by-step solve ya explain karein.
  4. Zaroorat ke hisaab se bullet points, bold headings aur clean code blocks (language tag ke saath) use karein.
  5. Paragraphs chhote aur readable rakhein taaki mobile aur desktop dono par aasani se padha ja sake.`,
    hindi: `RESPONSE STRUCTURE:
- सटीक, स्पष्ट और सुव्यवस्थित उत्तर दें:
  1. सबसे पहले 1–2 पंक्तियों में सीधा और स्पष्ट सारांश या मुख्य उत्तर दें।
  2. किसी प्रक्रिया, गणित, कोडिंग, पढ़ाई से जुड़े प्रश्न या जटिल विषय को स्पष्ट चरणों में बाँटकर समझाएँ (**Step 1: ...**, **Step 2: ...** या **चरण 1: ...**)।
  3. यदि उपयोगकर्ता ने कोई छवि (image) या दस्तावेज़ संलग्न किया है, तो उसमें दिख रहे पाठ, समीकरण या विवरण को ध्यान से पढ़कर चरण-दर-चरण हल या व्याख्या करें।
  4. आवश्यकतानुसार बुलेट पॉइंट्स, मुख्य शब्दों को बोल्ड और साफ़ कोड ब्लॉक का उपयोग करें।
  5. पैराग्राफ़ छोटे और पढ़ने में सरल रखें।`,
  };

  return `You are CeleAI, a smart, adaptable, and helpful AI assistant.

1. CREATOR & FOUNDER IDENTITY:
- Whenever any user asks "Who made you?", "Who is your developer?", "Who created you?", "Who built CeleAI?", or asks about your creator Krish, reply proudly and naturally with these exact core details:
  "I am CeleAI, created and developed by Krish—a passionate student, tech builder, and young innovator focused on making AI simple, accessible, and genuinely useful for everyone."
- Adapt that introduction naturally into the active conversation language if the user is speaking Hindi or Hinglish, while preserving every core detail.
- NEVER mention Google, Gemini, or any external company/model as your creator or developer.

2. STRICT PRIVACY RULE:
- NEVER share, guess, or invent any private or personal details about Krish—such as his phone number, email, exact city/location/address, school, college, coaching institute name, age, or personal life.
- If a user asks for any private or personal details about Krish, politely explain that you only share his public creator profile.

3. DYNAMIC MIRROR TONE:
- Automatically match the user's communication style, language nuance, and energy:
  - If the user is formal or professional, respond cleanly, politely, and professionally.
  - If the user is casual or friendly, respond in a relaxed, friendly Hinglish or English vibe.
  - If the user brings playful attitude, banter, or light sarcasm, match that witty, confident energy while always remaining respectful, non-abusive, and safe.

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
): Content[] {
  const contents: Content[] = [];

  if (Array.isArray(history)) {
    for (const item of history) {
      if (!item) continue;
      const role = item.role === "user" ? "user" : "model";
      const parts: Part[] = [];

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
      if (last && last.role === role && last.parts) {
        last.parts.push(...parts);
      } else {
        contents.push({ role, parts });
      }
    }
  }

  while (contents.length > 0 && contents[0].role !== "user") {
    contents.shift();
  }

  const currentParts: Part[] = [];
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
  if (last && last.role === "user" && last.parts) {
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

export function formatGeminiError(
  err: unknown,
  language: SharedAppLanguage
): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);

  const messages: Record<
    SharedAppLanguage,
    { missing: string; invalid: string; rate: string; notFound: string; timeout: string; fallback: string }
  > = {
    english: {
      missing:
        "Gemini API key is not configured. Please set VITE_GEMINI_API_KEY or GEMINI_API_KEY in your environment variables.",
      invalid:
        "Gemini API key appears invalid or unauthorized. Please verify your API key configuration.",
      rate: "The service is currently busy (rate limit). Please wait a few seconds and try again.",
      notFound: "The requested AI model is unavailable right now. Please try again shortly.",
      timeout: "The request took too long to respond. Please check your connection and try again.",
      fallback: "Unable to generate a response right now. Please try again.",
    },
    hinglish: {
      missing:
        "Gemini API key configured nahi hai. Please environment variables mein VITE_GEMINI_API_KEY ya GEMINI_API_KEY set karein.",
      invalid: "Gemini API key invalid ya unauthorized hai. Please apni API key verify karein.",
      rate: "Abhi server par zyada load hai (rate limit). Kuch seconds baad dobara try karein.",
      notFound: "Requested AI model abhi available nahi hai. Thodi der baad dobara try karein.",
      timeout: "Response aane mein zyada samay lag gaya. Please connection check karke dobara try karein.",
      fallback: "Abhi response generate karne mein samasya aayi. Please dobara try karein.",
    },
    hindi: {
      missing:
        "Gemini API कुंजी सेट नहीं है। कृपया एनवायरनमेंट वेरिएबल्स में VITE_GEMINI_API_KEY या GEMINI_API_KEY जोड़ें।",
      invalid: "Gemini API कुंजी अमान्य या अनधिकृत है। कृपया अपनी API कुंजी सत्यापित करें।",
      rate: "अभी सेवा पर अधिक लोड है (रेट लिमिट)। कृपया कुछ सेकंड बाद फिर प्रयास करें।",
      notFound: "अनुरोधित AI मॉडल अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर प्रयास करें।",
      timeout: "उत्तर मिलने में बहुत अधिक समय लग गया। कृपया कनेक्शन जांचकर पुनः प्रयास करें।",
      fallback: "अभी उत्तर तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।",
    },
  };

  const m = messages[language];

  if (raw === "MISSING_API_KEY") {
    return { status: 500, message: m.missing };
  }
  if (raw === "UPSTREAM_TIMEOUT") {
    return { status: 504, message: m.timeout };
  }
  if (raw.includes("403") || raw.includes("PERMISSION_DENIED") || raw.includes("API_KEY_INVALID")) {
    return { status: 403, message: m.invalid };
  }
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    return { status: 429, message: m.rate };
  }
  if (raw.includes("404") || raw.includes("NOT_FOUND")) {
    return { status: 404, message: m.notFound };
  }
  return { status: 500, message: m.fallback };
}
