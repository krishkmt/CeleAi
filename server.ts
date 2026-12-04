import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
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
} from "./src/shared/celeaiPrompt.ts";
import type {
  SharedAppLanguage,
  SharedImageAttachment,
  SharedIncomingMessage,
} from "./src/shared/celeaiPrompt.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ChatRequestBody {
  message?: string;
  history?: SharedIncomingMessage[];
  language?: SharedAppLanguage;
  image?: SharedImageAttachment | null;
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
      const emptyErrors: Record<SharedAppLanguage, string> = {
        english: "Please enter a question or attach an image.",
        hinglish: "Please apna sawaal likhein ya ek image attach karein.",
        hindi: "कृपया अपना सवाल लिखें या कोई छवि संलग्न करें।",
      };
      res.status(400).json({ error: emptyErrors[language] });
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
