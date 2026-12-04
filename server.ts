import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";
import {
  MODEL_CANDIDATES,
  STREAM_TIMEOUT_MS,
  buildContents,
  buildSystemInstruction,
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

function getServerApiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    process.env.API_KEY ||
    ""
  ).trim();
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = getServerApiKey();
  if (!apiKey) {
    throw new Error("API Key missing in Environment Variables");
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

function extractExactErrorMessage(err: unknown): { status: number; message: string } {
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
  status = statusMatch ? Number(statusMatch[1]) : 500;
  return { status, message: cleanMessage };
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasKey: Boolean(getServerApiKey()),
      model: MODEL_CANDIDATES[0],
      app: "CeleAI",
    });
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatRequestBody;
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    const hasImage = Boolean(body.image?.data && body.image?.mimeType);
    const language = normalizeLanguage(body.language);

    if (!rawMessage && !hasImage) {
      res.status(400).json({ error: "Please enter a question or attach an image." });
      return;
    }

    const prompt = rawMessage || getDefaultImagePrompt(language);

    try {
      const ai = getGeminiClient();
      const contents = buildContents(body.history, prompt, body.image) as Content[];
      const text = await generateWithTimeout(ai, contents, language);
      res.status(200).json({ text });
    } catch (err) {
      const formatted = extractExactErrorMessage(err);
      console.error("[CeleAI /api/chat error]", err);
      res.status(formatted.status).json({ error: formatted.message });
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
