import { Type } from "@google/genai";
import type { Content, FunctionDeclaration, GoogleGenAI } from "@google/genai";
import { all, create } from "mathjs";

const math = create(all, {
  number: "number",
  precision: 14,
});

export const MAX_MATH_TOOL_ROUNDS = 6;

export const CALCULATE_TOOL_DECLARATION: FunctionDeclaration = {
  name: "calculate",
  description:
    "Evaluate, simplify, or differentiate mathematical expressions with exact precision. ALWAYS use this tool to compute and verify every arithmetic, fraction, percentage, algebraic, trigonometric, logarithmic, physics, chemistry, or financial calculation instead of doing mental math.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      expression: {
        type: Type.STRING,
        description:
          "Mathematical expression to compute, e.g. '(17389 * 4827) + 125', 'sqrt(144) + 3/4', 'sin(30 deg)', 'log(1000, 10)', 'det([[1,2],[3,4]])', or for simplify/derivative mode e.g. '2*x^2 + 3*x + x^2'.",
      },
      mode: {
        type: Type.STRING,
        description:
          "Operation mode: 'evaluate' (default numeric/symbolic evaluation), 'simplify' (algebraic simplification), or 'derivative' (symbolic derivative with respect to variable).",
      },
      variable: {
        type: Type.STRING,
        description: "Differentiation variable when mode is 'derivative' (default 'x').",
      },
    },
    required: ["expression"],
  },
};

function sanitizeMathInput(raw: string): string {
  return raw
    .trim()
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/π/g, "pi")
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\s+/gi, "($1 / 100) * ")
    .replace(/(\d+(?:\.\d+)?)%/g, "($1 / 100)");
}

export interface MathToolResult {
  ok: boolean;
  expression: string;
  result?: string;
  fraction?: string;
  error?: string;
}

export function evaluateMathExpression(args: Record<string, unknown> | undefined): MathToolResult {
  const rawExpr = typeof args?.expression === "string" ? args.expression : "";
  const mode = typeof args?.mode === "string" ? args.mode.toLowerCase() : "evaluate";
  const variable =
    typeof args?.variable === "string" && /^[a-zA-Z]$/.test(args.variable.trim())
      ? args.variable.trim()
      : "x";

  const expr = sanitizeMathInput(rawExpr);
  if (!expr) {
    return { ok: false, expression: rawExpr, error: "Empty mathematical expression." };
  }
  if (expr.length > 500) {
    return { ok: false, expression: rawExpr, error: "Expression is too long." };
  }
  if (/\b\d{4,}\s*!/.test(expr)) {
    return { ok: false, expression: rawExpr, error: "Factorial argument too large." };
  }

  try {
    if (mode === "simplify") {
      const simplified = math.simplify(expr).toString();
      return { ok: true, expression: expr, result: simplified };
    }

    if (mode === "derivative") {
      const deriv = math.derivative(expr, variable).toString();
      return { ok: true, expression: expr, result: deriv };
    }

    const value: unknown = math.evaluate(expr);

    if (typeof value === "number") {
      if (!Number.isFinite(value)) {
        return { ok: false, expression: expr, error: `Non-finite result (${String(value)}).` };
      }
      const cleanStr = math.format(value, { precision: 12 });
      let fractionStr: string | undefined;
      if (!Number.isInteger(value) && Math.abs(value) < 1_000_000) {
        try {
          const frac = math.fraction(value);
          if (frac.d <= 10000n) {
            const sign = frac.s < 0n ? "-" : "";
            fractionStr = `${sign}${frac.n.toString()}/${frac.d.toString()}`;
          }
        } catch {
          // ignore if irrational/unrepresentable cleanly
        }
      }
      return {
        ok: true,
        expression: expr,
        result: cleanStr,
        ...(fractionStr ? { fraction: fractionStr } : {}),
      };
    }

    return {
      ok: true,
      expression: expr,
      result: math.format(value, { precision: 12 }),
    };
  } catch (err) {
    return {
      ok: false,
      expression: expr,
      error: err instanceof Error ? err.message : "Could not evaluate expression.",
    };
  }
}

export async function runSdkWithMathTool(params: {
  ai: GoogleGenAI;
  model: string;
  contents: Content[];
  systemInstruction: string;
  attemptTimeoutMs: number;
}): Promise<string> {
  const conversation: Content[] = [...params.contents];
  let timerId: ReturnType<typeof setTimeout> | undefined;

  try {
    const deadlinePromise = new Promise<never>((_, reject) => {
      timerId = setTimeout(
        () => reject(new Error("HTTP 504 (DEADLINE_EXCEEDED): Gemini request timed out.")),
        params.attemptTimeoutMs
      );
    });

    const executeLoop = async (): Promise<string> => {
      for (let round = 0; round <= MAX_MATH_TOOL_ROUNDS; round++) {
        const allowTools = round < MAX_MATH_TOOL_ROUNDS;
        const response = await params.ai.models.generateContent({
          model: params.model,
          contents: conversation,
          config: {
            systemInstruction: params.systemInstruction,
            ...(allowTools
              ? { tools: [{ functionDeclarations: [CALCULATE_TOOL_DECLARATION] }] }
              : {}),
          },
        });

        const candidateContent = response.candidates?.[0]?.content;
        const functionCalls =
          response.functionCalls && response.functionCalls.length > 0
            ? response.functionCalls
            : (candidateContent?.parts ?? [])
                .map((p) => p.functionCall)
                .filter((fc): fc is NonNullable<typeof fc> => Boolean(fc));

        if (!allowTools || functionCalls.length === 0 || !candidateContent) {
          const text = response.text ?? "";
          if (!text.trim()) {
            throw new Error("Gemini returned an empty response.");
          }
          return text;
        }

        conversation.push(candidateContent);

        const responseParts = functionCalls.map((fc) => {
          const result =
            fc.name === "calculate"
              ? evaluateMathExpression(fc.args as Record<string, unknown> | undefined)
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
          parts: responseParts,
        });
      }

      throw new Error("Gemini exceeded calculation tool steps.");
    };

    return await Promise.race([executeLoop(), deadlinePromise]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}
