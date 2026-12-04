import type { IncomingMessage, ServerResponse } from "node:http";
import { GoogleGenAI } from "@google/genai";
import type { Content, GenerateContentResponse } from "@google/genai";
import {
  MODEL_CANDIDATES,
  STREAM_TIMEOUT_MS,
  buildContents,
  buildSystemInstruction,
  formatGeminiError,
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
  const apiKey =
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.API_KEY;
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

async function createStreamWithTimeout(
  ai: GoogleGenAI,
  contents: Content[],
  language: SharedAppLanguage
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
  let clientDisconnected = false;
  res.on("close", () => {
    if (!res.writableEnded) {
      clientDisconnected = true;
    }
  });

  try {
    const ai = getGeminiClient();
    const contents = buildContents(body.history, prompt, body.image);

    res.statusCode = 200;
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
      if (c.text) {
        chunkCount += 1;
        res.write(`data: ${JSON.stringify({ text: c.text })}\n\n`);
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
    console.error("[CeleAI Vercel /api/chat error]", err);
    if (!res.headersSent) {
      res.statusCode = formatted.status;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: formatted.message }));
      return;
    } else if (!clientDisconnected && !res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: formatted.message })}\n\n`);
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}
