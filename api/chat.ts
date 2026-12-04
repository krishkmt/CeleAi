import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";
import {
  MODEL_CANDIDATES,
  STREAM_TIMEOUT_MS,
  buildContents,
  buildSystemInstruction,
  getDefaultImagePrompt,
  normalizeLanguage,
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

async function generateWithTimeout(
  ai: GoogleGenAI,
  contents: Content[],
  language: SharedAppLanguage
): Promise<string> {
  let lastError: unknown;

  for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
    const model = MODEL_CANDIDATES[i];
    let timerId: ReturnType<typeof setTimeout> | undefined;

    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timerId = setTimeout(
          () => reject(new Error("Gemini request timed out after 45 seconds.")),
          STREAM_TIMEOUT_MS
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
    const raw = err instanceof Error ? err.message : String(err);
    let status = 500;
    let message = raw || "Unknown error from Gemini API.";
    try {
      const parsed = JSON.parse(raw) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) {
        status = typeof parsed.error.code === "number" ? parsed.error.code : 500;
        const statusTag = parsed.error.status ? ` (${parsed.error.status})` : "";
        message = `HTTP ${status}${statusTag}: ${parsed.error.message}`;
      }
    } catch {
      const statusMatch = /\b(400|401|403|404|429|500|502|503|504)\b/.exec(raw);
      status = statusMatch ? Number(statusMatch[1]) : 500;
    }
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: message }));
  }
}
