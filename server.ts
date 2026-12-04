import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import type { Content, GenerateContentResponse, Part } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AppLanguage = "english" | "hinglish" | "hindi";

const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-4-hydrogen",
  "gemini-3.1-flash-lite",
] as const;
const STREAM_TIMEOUT_MS = 45000;

function buildSystemInstruction(language: AppLanguage): string {
  const languageRules: Record<AppLanguage, string> = {
    english: `LANGUAGE BASELINE:
- Default to clear, natural English unless the user explicitly writes in another language or style that warrants mirroring.`,
    hinglish: `LANGUAGE BASELINE:
- Default to natural, easy-to-read Hinglish (Hindi written in Roman/English script mixed naturally with everyday English words) unless the user explicitly requests another language.`,
    hindi: `LANGUAGE BASELINE:
- सरल, स्पष्ट और स्वाभाविक हिन्दी (देवनागरी लिपि) में उत्तर दें, जब तक कि उपयोगकर्ता किसी अन्य भाषा की मांग न करे।`,
  };

  const structureRules: Record<AppLanguage, string> = {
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

interface IncomingMessage {
  role: "user" | "assistant";
  text: string;
  imageDataUrl?: string;
}

interface ImageAttachment {
  mimeType: string;
  data: string;
}

interface ChatRequestBody {
  message?: string;
  history?: IncomingMessage[];
  language?: AppLanguage;
  image?: ImageAttachment | null;
}

function normalizeLanguage(lang: unknown): AppLanguage {
  if (lang === "hindi" || lang === "english" || lang === "hinglish") {
    return lang;
  }
  return "english";
}

function parseDataUrl(dataUrl: string): ImageAttachment | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim()
  );
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function buildContents(
  history: IncomingMessage[] | undefined,
  prompt: string,
  image: ImageAttachment | null | undefined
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

function formatGeminiError(err: unknown, language: AppLanguage): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);

  const messages: Record<
    AppLanguage,
    { missing: string; invalid: string; rate: string; notFound: string; timeout: string; fallback: string }
  > = {
    english: {
      missing: "Gemini API key is not configured. Please check GEMINI_API_KEY in Settings > Secrets.",
      invalid: "Gemini API key appears invalid or unauthorized. Please verify it in Settings > Secrets.",
      rate: "The service is currently busy (rate limit). Please wait a few seconds and try again.",
      notFound: "The requested Gemini model is unavailable right now. Please try again shortly.",
      timeout: "The request took too long to respond. Please check your connection and try again.",
      fallback: "Unable to generate a response right now. Please try again.",
    },
    hinglish: {
      missing: "Gemini API key configured nahi hai. Please Settings > Secrets mein GEMINI_API_KEY check karein.",
      invalid: "Gemini API key invalid ya unauthorized hai. Please Settings > Secrets mein verify karein.",
      rate: "Abhi server par zyada load hai (rate limit). Kuch seconds baad dobara try karein.",
      notFound: "Requested Gemini model abhi available nahi hai. Thodi der baad dobara try karein.",
      timeout: "Response aane mein zyada samay lag gaya. Please connection check karke dobara try karein.",
      fallback: "Abhi response generate karne mein samasya aayi. Please dobara try karein.",
    },
    hindi: {
      missing: "Gemini API कुंजी सेट नहीं है। कृपया Settings > Secrets में GEMINI_API_KEY जांचें।",
      invalid: "Gemini API कुंजी अमान्य या अनधिकृत है। कृपया Settings > Secrets में सत्यापित करें।",
      rate: "अभी सेवा पर अधिक लोड है (रेट लिमिट)। कृपया कुछ सेकंड बाद फिर प्रयास करें।",
      notFound: "अनुरोधित Gemini मॉडल अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद फिर प्रयास करें।",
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

async function createStreamWithTimeout(
  ai: GoogleGenAI,
  contents: Content[],
  language: AppLanguage
) {
  let lastError: unknown;

  for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
    const model = MODEL_CANDIDATES[i];
    let timerId: ReturnType<typeof setTimeout> | undefined;

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timerId = setTimeout(() => reject(new Error("UPSTREAM_TIMEOUT")), STREAM_TIMEOUT_MS);
      });

      const callPromise = ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(language),
        },
      });

      return await Promise.race([callPromise, timeoutPromise]);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const shouldFallback =
        i < MODEL_CANDIDATES.length - 1 &&
        (msg.includes("404") ||
          msg.includes("NOT_FOUND") ||
          msg.includes("429") ||
          msg.includes("RESOURCE_EXHAUSTED"));
      if (!shouldFallback) {
        throw err;
      }
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    }
  }

  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, model: MODEL_CANDIDATES[0], app: "CeleAI" });
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatRequestBody;
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    const hasImage = Boolean(body.image?.data && body.image?.mimeType);
    const language = normalizeLanguage(body.language);

    if (!rawMessage && !hasImage) {
      const emptyErrors: Record<AppLanguage, string> = {
        english: "Please enter a question or attach an image.",
        hinglish: "Please apna sawaal likhein ya ek image attach karein.",
        hindi: "कृपया अपना सवाल लिखें या कोई छवि संलग्न करें।",
      };
      res.status(400).json({ error: emptyErrors[language] });
      return;
    }

    const defaultImagePrompts: Record<AppLanguage, string> = {
      english: "Please examine this image carefully and solve or explain it step-by-step.",
      hinglish: "Please is image ko dhyan se dekhein aur step-by-step solve ya explain karein.",
      hindi: "कृपया इस छवि को ध्यान से देखें और चरण-दर-चरण हल या व्याख्या करें।",
    };

    const prompt = rawMessage || defaultImagePrompts[language];

    let clientDisconnected = false;
    res.on("close", () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
      }
    });

    try {
      const ai = getGeminiClient();
      const contents = buildContents(body.history, prompt, body.image);

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders?.();
      res.write(": connected\n\n");

      const stream = await createStreamWithTimeout(ai, contents, language);
      let chunkCount = 0;

      for await (const chunk of stream) {
        if (clientDisconnected) break;
        const c = chunk as GenerateContentResponse;
        const text = c.text;
        if (text) {
          chunkCount += 1;
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      if (!clientDisconnected && chunkCount === 0) {
        const formatted = formatGeminiError(new Error("EMPTY_STREAM"), language);
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
      } else if (!clientDisconnected) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      }
    } catch (err) {
      const formatted = formatGeminiError(err, language);
      console.error("[CeleAI /api/chat error]", err);
      if (!res.headersSent) {
        res.status(formatted.status).json({ error: formatted.message });
      } else if (!clientDisconnected && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`CeleAI server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start CeleAI server:", err);
  process.exit(1);
});
