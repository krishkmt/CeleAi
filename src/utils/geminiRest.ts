import { GoogleGenAI } from "@google/genai";
import type { Content } from "@google/genai";
import {
  buildContents,
  buildSystemInstruction,
  isTransientGeminiError,
  parseGeminiErrorDetails,
  runWithGeminiRetry,
} from "../shared/celeaiPrompt";
import type {
  RestContent,
  SharedAppLanguage,
  SharedImageAttachment,
  SharedIncomingMessage,
  SharedResponseStyle,
} from "../shared/celeaiPrompt";
import {
  CALCULATE_TOOL_DECLARATION,
  MAX_MATH_TOOL_ROUNDS,
  evaluateMathExpression,
  runSdkWithMathTool,
} from "../shared/mathTool";

declare const process: {
  env: {
    GEMINI_API_KEY?: string;
    API_KEY?: string;
  };
};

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
    const definedGeminiKey = process.env.GEMINI_API_KEY;
    if (isValidKeyValue(definedGeminiKey)) {
      return definedGeminiKey.trim();
    }
  } catch {
    // Ignore if process is not defined
  }

  try {
    const definedApiKey = process.env.API_KEY;
    if (isValidKeyValue(definedApiKey)) {
      return definedApiKey.trim();
    }
  } catch {
    // Ignore if process is not defined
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

interface GeminiRestPart {
  text?: string;
  functionCall?: {
    id?: string;
    name?: string;
    args?: Record<string, unknown>;
  };
  [key: string]: unknown;
}

interface GeminiRestCandidateContent {
  role?: string;
  parts?: GeminiRestPart[];
}

interface GeminiRestResponse {
  candidates?: Array<{
    content?: GeminiRestCandidateContent;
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

async function callBackendChatOnce(params: {
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  customInstructions?: string;
  responseStyle?: SharedResponseStyle;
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
      customInstructions: params.customInstructions ?? "",
      responseStyle: params.responseStyle ?? "mid",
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

async function callBackendChat(params: {
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  customInstructions?: string;
  responseStyle?: SharedResponseStyle;
  signal: AbortSignal;
}): Promise<string> {
  try {
    return await callBackendChatOnce(params);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    const { status, message } = parseGeminiErrorDetails(err);
    if (!isTransientGeminiError(status, message)) {
      throw err;
    }
    await new Promise<void>((resolve, reject) => {
      if (params.signal.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      const timer = window.setTimeout(resolve, 900);
      params.signal.addEventListener(
        "abort",
        () => {
          window.clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true }
      );
    });
    return callBackendChatOnce(params);
  }
}

async function callDirectRestForModel(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  initialContents: RestContent[];
  attemptTimeoutMs: number;
  signal: AbortSignal;
}): Promise<string> {
  const restUrl = `https://generativelanguage.googleapis.com/v1beta/models/${params.model}:generateContent?key=${encodeURIComponent(
    params.apiKey
  )}`;

  const attemptController = new AbortController();
  const onParentAbort = () => attemptController.abort();
  if (params.signal.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
  params.signal.addEventListener("abort", onParentAbort, { once: true });

  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    attemptController.abort();
  }, params.attemptTimeoutMs);

  const conversation: Array<RestContent | GeminiRestCandidateContent> = [
    ...params.initialContents,
  ];

  try {
    for (let round = 0; round <= MAX_MATH_TOOL_ROUNDS; round++) {
      const allowTools = round < MAX_MATH_TOOL_ROUNDS;
      const response = await fetch(restUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemInstruction }],
          },
          contents: conversation,
          ...(allowTools
            ? { tools: [{ functionDeclarations: [CALCULATE_TOOL_DECLARATION] }] }
            : {}),
        }),
        signal: attemptController.signal,
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => "");
        throw new Error(extractExactGoogleError(response.status, errBody));
      }

      const data = (await response.json()) as GeminiRestResponse;
      if (data.error?.message) {
        const statusTag = data.error.status ? ` (${data.error.status})` : "";
        throw new Error(
          `HTTP ${data.error.code ?? 500}${statusTag}: ${data.error.message}`
        );
      }

      const candidateContent = data.candidates?.[0]?.content;
      const parts = candidateContent?.parts ?? [];
      const functionCalls = parts
        .map((p) => p.functionCall)
        .filter((fc): fc is NonNullable<typeof fc> => Boolean(fc));

      if (!allowTools || functionCalls.length === 0 || !candidateContent) {
        const text = parts.map((p) => p.text ?? "").join("");
        if (!text.trim()) {
          throw new Error("Gemini returned an empty response.");
        }
        return text;
      }

      conversation.push(candidateContent);

      const responseParts = functionCalls.map((fc) => {
        const result =
          fc.name === "calculate"
            ? evaluateMathExpression(fc.args)
            : { ok: false, error: `Unknown function ${fc.name}` };
        return {
          functionResponse: {
            ...(fc.id ? { id: fc.id } : {}),
            name: fc.name || "calculate",
            response: { ...result },
          },
        };
      });

      conversation.push({
        role: "user",
        parts: responseParts as unknown as RestContent["parts"],
      });
    }

    throw new Error("Gemini exceeded calculation tool steps.");
  } catch (err) {
    if (timedOut && !params.signal.aborted) {
      throw new Error("HTTP 504 (DEADLINE_EXCEEDED): Gemini request timed out.");
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    params.signal.removeEventListener("abort", onParentAbort);
  }
}

async function callSdkNonStreaming(params: {
  apiKey: string;
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  customInstructions?: string;
  responseStyle?: SharedResponseStyle;
  signal: AbortSignal;
}): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });
  const contents = buildContents(params.history, params.prompt, params.image) as Content[];
  const systemInstruction = buildSystemInstruction(params.language, {
    customInstructions: params.customInstructions,
    responseStyle: params.responseStyle,
  });

  return runWithGeminiRetry(async (model, attemptTimeoutMs) => {
    if (params.signal.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }

    try {
      return await runSdkWithMathTool({
        ai,
        model,
        contents,
        systemInstruction,
        attemptTimeoutMs,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.startsWith("HTTP ")) {
        throw err instanceof Error ? err : new Error(msg);
      }
      const statusMatch = /\b(400|401|403|404|429|500|502|503|504)\b/.exec(msg);
      const code = statusMatch ? Number(statusMatch[1]) : 500;
      throw new Error(extractExactGoogleError(code, msg));
    }
  }, params.signal);
}

export async function askGemini(params: {
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  customInstructions?: string;
  responseStyle?: SharedResponseStyle;
  signal: AbortSignal;
}): Promise<string> {
  const apiKey = getClientGeminiApiKey();
  const backend = await checkLiveBackend();

  // 1. Inside Google AI Studio (or Vercel serverless backend with server key):
  //    Use server-side @google/genai SDK with automatic retry + fallback models.
  if (backend.active && backend.hasKey) {
    return callBackendChat(params);
  }

  // 2. If no client environment API key is found, show clear error instead of broken fetch.
  if (!apiKey) {
    throw new Error("API Key missing in Vercel Environment Variables");
  }

  // 3. Direct non-streaming REST fetch with exponential retry & model fallback, plus SDK fallback.
  const contents = buildContents(params.history, params.prompt, params.image);
  const systemInstruction = buildSystemInstruction(params.language, {
    customInstructions: params.customInstructions,
    responseStyle: params.responseStyle,
  });

  try {
    return await runWithGeminiRetry(
      (model, attemptTimeoutMs) =>
        callDirectRestForModel({
          apiKey,
          model,
          systemInstruction,
          initialContents: contents,
          attemptTimeoutMs,
          signal: params.signal,
        }),
      params.signal
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    if (err instanceof Error && err.message.startsWith("HTTP ")) {
      throw err;
    }
    // Direct REST fetch failed at network layer -> fallback to @google/genai SDK
  }

  return callSdkNonStreaming({
    apiKey,
    prompt: params.prompt,
    history: params.history,
    language: params.language,
    image: params.image,
    customInstructions: params.customInstructions,
    responseStyle: params.responseStyle,
    signal: params.signal,
  });
}
