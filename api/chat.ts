import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";
import {
  buildContents,
  buildSystemInstruction,
  getDefaultImagePrompt,
  normalizeLanguage,
  parseGeminiErrorDetails,
  runWithGeminiRetry,
} from "../src/shared/celeaiPrompt.ts";
import type {
  SharedAppLanguage,
  SharedImageAttachment,
  SharedIncomingMessage,
} from "../src/shared/celeaiPrompt.ts";

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

interface ChatRequestBody {
  message?: string;
  history?: SharedIncomingMessage[];
  language?: SharedAppLanguage;
  image?: SharedImageAttachment | null;
}

async function readJsonBody(req: VercelRequest): Promise<ChatRequestBody> {
  if (req.body && typeof req.body === "object") {
    return req.body as ChatRequestBody;
  }
  if (typeof req.body === "string") {
    return JSON.parse(req.body) as ChatRequestBody;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw) as ChatRequestBody;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.API_KEY ||
    ""
  ).trim();
  if (!apiKey) {
    throw new Error("API Key missing in Vercel Environment Variables");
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

async function generateSingleAttempt(
  ai: GoogleGenAI,
  model: string,
  contents: Content[],
  language: SharedAppLanguage,
  attemptTimeoutMs: number
): Promise<string> {
  let timerId: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(
        () => reject(new Error("Gemini request timed out.")),
        attemptTimeoutMs
      );
    });

    const callPromise = ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: buildSystemInstruction(language),
      },
    });

    const response = await Promise.race([callPromise, timeoutPromise]);
    const text = response.text ?? "";
    if (!text.trim()) {
      throw new Error("Gemini returned an empty response.");
    }
    return text;
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

async function generateWithTimeout(
  ai: GoogleGenAI,
  contents: Content[],
  language: SharedAppLanguage
): Promise<string> {
  return runWithGeminiRetry((model, attemptTimeoutMs) =>
    generateSingleAttempt(ai, model, contents, language, attemptTimeoutMs)
  );
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  let body: ChatRequestBody = {};
  try {
    body = await readJsonBody(req);
  } catch {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Invalid JSON request body." }));
    return;
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  const hasImage = Boolean(body.image?.data && body.image?.mimeType);
  const language = normalizeLanguage(body.language);

  if (!rawMessage && !hasImage) {
    res.statusCode = 400;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Please enter a question or attach an image." }));
    return;
  }

  const prompt = rawMessage || getDefaultImagePrompt(language);

  try {
    const ai = getGeminiClient();
    const contents = buildContents(body.history, prompt, body.image) as Content[];
    const text = await generateWithTimeout(ai, contents, language);
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ text }));
  } catch (err) {
    const formatted = parseGeminiErrorDetails(err);
    res.statusCode = formatted.status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: formatted.message }));
  }
}
