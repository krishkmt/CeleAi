import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";
import {
  GEMINI_MODEL,
  buildContents,
  buildSystemInstruction,
  getDefaultImagePrompt,
  normalizeLanguage,
  parseGeminiErrorDetails,
  runWithGeminiRetry,
} from "./src/shared/celeaiPrompt.ts";
import type {
  SharedAppLanguage,
  SharedImageAttachment,
  SharedIncomingMessage,
  SharedResponseStyle,
  SystemInstructionOptions,
} from "./src/shared/celeaiPrompt.ts";
import { runSdkWithMathTool } from "./src/shared/mathTool.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ChatRequestBody {
  message?: string;
  history?: SharedIncomingMessage[];
  language?: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  customInstructions?: string;
  responseStyle?: SharedResponseStyle;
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

async function generateSingleAttempt(
  ai: GoogleGenAI,
  model: string,
  contents: Content[],
  language: SharedAppLanguage,
  attemptTimeoutMs: number,
  options?: SystemInstructionOptions
): Promise<string> {
  return runSdkWithMathTool({
    ai,
    model,
    contents,
    systemInstruction: buildSystemInstruction(language, options),
    attemptTimeoutMs,
  });
}

async function generateWithTimeout(
  ai: GoogleGenAI,
  contents: Content[],
  language: SharedAppLanguage,
  options?: SystemInstructionOptions
): Promise<string> {
  return runWithGeminiRetry((model, attemptTimeoutMs) =>
    generateSingleAttempt(ai, model, contents, language, attemptTimeoutMs, options)
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "10mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasKey: Boolean(getServerApiKey()),
      model: GEMINI_MODEL,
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
    const responseStyle: SharedResponseStyle =
      body.responseStyle === "short" || body.responseStyle === "long" ? body.responseStyle : "mid";
    const customInstructions =
      typeof body.customInstructions === "string" ? body.customInstructions : "";

    try {
      const ai = getGeminiClient();
      const contents = buildContents(body.history, prompt, body.image) as Content[];
      const text = await generateWithTimeout(ai, contents, language, {
        customInstructions,
        responseStyle,
      });
      res.status(200).json({ text });
    } catch (err) {
      const formatted = parseGeminiErrorDetails(err);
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
