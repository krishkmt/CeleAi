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

interface GeminiRestCandidate {
  content?: {
    parts?: Array<{ text?: string }>;
  };
}

interface GeminiRestChunk {
  candidates?: GeminiRestCandidate[];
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

export async function streamGeminiRest(params: {
  prompt: string;
  history: SharedIncomingMessage[];
  language: SharedAppLanguage;
  image?: SharedImageAttachment | null;
  signal: AbortSignal;
  onChunk: (accumulatedText: string) => void;
}): Promise<string> {
  const apiKey = getClientGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "Missing API key: VITE_GEMINI_API_KEY (or GEMINI_API_KEY) is not configured in environment variables."
    );
  }

  const contents = buildContents(params.history, params.prompt, params.image);
  const requestBody = JSON.stringify({
    systemInstruction: {
      parts: [{ text: buildSystemInstruction(params.language) }],
    },
    contents,
  });

  let lastErrorMessage = "";

  for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
    const model = MODEL_CANDIDATES[i];
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
      apiKey
    )}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: requestBody,
      signal: params.signal,
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      const exactError = extractExactGoogleError(response.status, errBody);
      lastErrorMessage = exactError;

      // Only fallback to secondary model if this model name returned 404 NOT_FOUND
      if (response.status === 404 && i < MODEL_CANDIDATES.length - 1) {
        continue;
      }
      throw new Error(exactError);
    }

    if (!response.body) {
      // Fallback to non-streaming generateContent if ReadableStream is unavailable
      const nonStreamUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const jsonRes = await fetch(nonStreamUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
        signal: params.signal,
      });

      if (!jsonRes.ok) {
        const errBody = await jsonRes.text().catch(() => "");
        throw new Error(extractExactGoogleError(jsonRes.status, errBody));
      }

      const data = (await jsonRes.json()) as GeminiRestChunk;
      if (data.error?.message) {
        throw new Error(
          `HTTP ${data.error.code ?? 500}${data.error.status ? ` (${data.error.status})` : ""}: ${data.error.message}`
        );
      }

      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("") ?? "";

      if (text) {
        params.onChunk(text);
      }
      return text;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let accumulated = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr || jsonStr === "[DONE]") continue;

        let parsed: GeminiRestChunk;
        try {
          parsed = JSON.parse(jsonStr) as GeminiRestChunk;
        } catch {
          continue;
        }

        if (parsed.error?.message) {
          const statusTag = parsed.error.status ? ` (${parsed.error.status})` : "";
          throw new Error(
            `HTTP ${parsed.error.code ?? 500}${statusTag}: ${parsed.error.message}`
          );
        }

        const chunkText =
          parsed.candidates?.[0]?.content?.parts
            ?.map((p) => p.text ?? "")
            .join("") ?? "";

        if (chunkText) {
          accumulated += chunkText;
          params.onChunk(accumulated);
        }
      }
    }

    return accumulated;
  }

  throw new Error(lastErrorMessage || "Gemini REST API request failed.");
}
