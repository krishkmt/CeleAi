import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";
import {
  MODEL_CANDIDATES,
  buildContents,
  buildSystemInstruction,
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

function isValidKeyValue(val: string | undefined): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (
    trimmed === "undefined" ||
    trimmed === "null" ||
    trimmed === "MY_GEMINI_API_KEY"
  ) {
    return false;
  }
  return true;
}

export function getClientGeminiApiKey(): string {
  const viteKey =
    typeof import.meta !== "undefined" && import.meta.env
      ? (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)
      : undefined;

  if (isValidKeyValue(viteKey)) {
    return viteKey.trim();
  }

  try {
    if (typeof process !== "undefined" && process?.env) {
      if (isValidKeyValue(process.env.GEMINI_API_KEY)) {
        return process.env.GEMINI_API_KEY.trim();
      }
      if (isValidKeyValue(process.env.API_KEY)) {
        return process.env.API_KEY.trim();
      }
    }
  } catch {
    // Ignore if process is unavailable
  }

  return "";
}

interface GoogleErrorPayload {
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

interface GeminiRestResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function extractExactGoogleError(status: number, rawBody: string): string {
  const trimmed = rawBody.trim();
  if (trimmed) {
    try {
      const parsed = JSON.parse(trimmed) as GoogleErrorPayload;
      if (parsed?.error?.message) {
        const statusTag = parsed.error.status ? ` (${parsed.error.status})` : "";
        return `HTTP ${status}${statusTag}: ${parsed.error.message}`;
      }
    } catch {
      // Fallback to raw text below
    }
    return `HTTP ${status}: ${trimmed.slice(0, 300)}`;
  }
  return `HTTP ${status}: Empty error response from Gemini API.`;
}

async function checkLiveBackend(): Promise<{ active: boolean; hasKey: boolean }> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    const res = await fetch("/api/health", {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
    }).finally(() => window.clearTimeout(timer));

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok || !contentType.includes("application/json")) {
      return { active: false, hasKey: false };
    }
    const data = (await res.json()) as { ok?: boolean; hasKey?: boolean; app?: string };
    if (data?.ok === true && data?.app === "CeleAI") {
      return { active: true, hasKey: Boolean(data.hasKey) };
    }
    return { active: false, hasKey: false };
  } catch {
    return { active: false, hasKey: false };
  }
}

async function callBackendChat(params: {
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  signal: AbortSignal;
}): Promise<string> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: params.prompt,
      history: params.history,
      language: params.language,
      image: params.image ?? null,
    }),
    signal: params.signal,
  });

  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const raw = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${raw.slice(0, 200) || "Invalid server response"}`);
  }

  const data = (await res.json()) as { text?: string; error?: string };
  if (!res.ok) {
    throw new Error(data?.error || `HTTP ${res.status}: Request failed.`);
  }
  if (!data?.text) {
    throw new Error("Gemini returned an empty response.");
  }
  return data.text;
}

async function callSdkNonStreaming(params: {
  apiKey: string;
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  signal: AbortSignal;
}): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const contents = buildContents(params.history, params.prompt, params.image) as Content[];
  let lastError: unknown;

  for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
    if (params.signal.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    const model = MODEL_CANDIDATES[i];
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: buildSystemInstruction(params.language),
        },
      });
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
        (msg.includes("404") || msg.includes("NOT_FOUND"));
      if (!shouldFallback) {
        const statusMatch = /\b(400|401|403|404|429|500|502|503|504)\b/.exec(msg);
        const code = statusMatch ? Number(statusMatch[1]) : 500;
        throw new Error(extractExactGoogleError(code, msg));
      }
    }
  }

  const finalMsg = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(extractExactGoogleError(500, finalMsg));
}

export async function askGemini(params: {
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  signal: AbortSignal;
}): Promise<string> {
  const apiKey = getClientGeminiApiKey();
  const backend = await checkLiveBackend();

  // 1. Inside Google AI Studio (or Vercel serverless backend with server key):
  //    Use server-side @google/genai SDK non-streaming generateContent.
  if (backend.active && backend.hasKey) {
    return callBackendChat(params);
  }

  // 2. If no client environment API key is found, show clear error instead of broken fetch.
  if (!apiKey) {
    throw new Error("API Key missing in Vercel Environment Variables");
  }

  // 3. Direct non-streaming REST fetch to googleapis.com, with @google/genai SDK fallback.
  const contents = buildContents(params.history, params.prompt, params.image);
  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{ text: buildSystemInstruction(params.language) }],
    },
    contents,
  });

  const restUrl = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_CANDIDATES[0]}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  try {
    const response = await fetch(restUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: requestBody,
      signal: params.signal,
    });

    if (response.ok) {
      const data = (await response.json()) as GeminiRestResponse;
      if (data.error?.message) {
        const statusTag = data.error.status ? ` (${data.error.status})` : "";
        throw new Error(
          `HTTP ${data.error.code ?? 500}${statusTag}: ${data.error.message}`
        );
      }
      const text =
        data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      if (!text.trim()) {
        throw new Error("Gemini returned an empty response.");
      }
      return text;
    }

    const errBody = await response.text().catch(() => "");
    const exactError = extractExactGoogleError(response.status, errBody);

    // If model 404 (e.g., sandbox), try SDK fallback across MODEL_CANDIDATES;
    // otherwise immediately show Google's exact HTTP error message.
    if (response.status !== 404) {
      throw new Error(exactError);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    // If we already threw a structured Google HTTP error (non-404), propagate it directly
    if (err instanceof Error && err.message.startsWith("HTTP ")) {
      throw err;
    }
    // Otherwise direct REST fetch failed (e.g., network/Failed to fetch) -> fallback to @google/genai SDK
  }

  return callSdkNonStreaming({
    apiKey,
    prompt: params.prompt,
    history: params.history,
    language: params.language,
    image: params.image,
    signal: params.signal,
  });
}
