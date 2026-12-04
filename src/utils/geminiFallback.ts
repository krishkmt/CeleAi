import { GoogleGenAI } from "@google/genai";
import type { GenerateContentResponse } from "@google/genai";
import {
  MODEL_CANDIDATES,
  buildContents,
  buildSystemInstruction,
  formatGeminiError,
} from "../shared/celeaiPrompt";
import type {
  SharedAppLanguage,
  SharedImageAttachment,
  SharedIncomingMessage,
} from "../shared/celeaiPrompt";

declare const process:
  | {
      env?: {
        GEMINI_API_KEY?: string;
        API_KEY?: string;
      };
    }
  | undefined;

export function getClientGeminiApiKey(): string {
  const viteKey =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)
      : undefined;

  if (viteKey && viteKey.trim()) {
    return viteKey.trim();
  }

  try {
    if (typeof process !== "undefined" && process?.env) {
      const envKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (envKey && envKey.trim()) {
        return envKey.trim();
      }
    }
  } catch {
    // process may not exist in strict browser globals
  }

  return "";
}

export async function streamGeminiClientFallback(params: {
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  signal: AbortSignal;
  onChunk: (accumulatedText: string) => void;
}): Promise<string> {
  const apiKey = getClientGeminiApiKey();
  if (!apiKey) {
    throw new Error(formatGeminiError(new Error("MISSING_API_KEY"), params.language).message);
  }

  const ai = new GoogleGenAI({ apiKey });
  const contents = buildContents(params.history, params.prompt, params.image);
  let lastError: unknown;

  for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
    const model = MODEL_CANDIDATES[i];
    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(params.language),
        },
      });

      let accumulated = "";
      for await (const chunk of stream) {
        if (params.signal.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }
        const c = chunk as GenerateContentResponse;
        if (c.text) {
          accumulated += c.text;
          params.onChunk(accumulated);
        }
      }

      return accumulated;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw err;
      }
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const shouldFallback =
        i < MODEL_CANDIDATES.length - 1 &&
        (msg.includes("404") ||
          msg.includes("NOT_FOUND") ||
          msg.includes("429") ||
          msg.includes("RESOURCE_EXHAUSTED"));
      if (!shouldFallback) {
        throw new Error(formatGeminiError(err, params.language).message);
      }
    }
  }

  throw new Error(formatGeminiError(lastError, params.language).message);
}
