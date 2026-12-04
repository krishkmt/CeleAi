import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Check, Copy } from "lucide-react";
import { copyTextToClipboard } from "../utils/storage";

/**
 * Normalizes LaTeX math delimiters (\[...\] and \(...\)) into $$...$$ and $...$
 * so remark-math renders them cleanly, while preserving fenced and inline code blocks.
 */
function normalizeMathDelimiters(markdown: string): string {
  const segments = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment;

      let out = segment;
      out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => {
        return `\n\n$$\n${inner.trim()}\n$$\n\n`;
      });
      out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner: string) => {
        return `\n\n$$\n${inner.trim()}\n$$\n\n`;
      });
      out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => {
        return `$${inner.trim()}$`;
      });
      out = out.replace(/\n{3,}/g, "\n\n");
      return out;
    })
    .join("");
}

interface CodeBlockProps {
  language: string;
  code: string;
  copyLabel: string;
  copiedLabel: string;
}

function CodeBlock({ language, code, copyLabel, copiedLabel }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--panel)] font-[family-name:var(--font-sans)]">
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--glass)] px-3.5 py-2">
        <span className="font-mono text-xs text-[var(--muted)]">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--h1)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--h2)]" />
              <span className="text-[var(--ink)]">{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{copyLabel}</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-[var(--ink)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

interface MarkdownAnswerProps {
  content: string;
  copyLabel: string;
  copiedLabel: string;
}

export function MarkdownAnswer({ content, copyLabel, copiedLabel }: MarkdownAnswerProps) {
  const normalizedContent = useMemo(() => normalizeMathDelimiters(content), [content]);

  return (
    <div className="celeai-prose font-[family-name:var(--font-serif)] text-[length:calc(var(--chat-font-size)*1.04)] leading-[1.68] text-[var(--ink)] [&_.katex-display]:my-4 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:rounded-2xl [&_.katex-display]:border [&_.katex-display]:border-[var(--line)] [&_.katex-display]:bg-[var(--glass)] [&_.katex-display]:px-4 [&_.katex-display]:py-3 [&_.katex]:text-[1.03em] [&_.katex]:text-[var(--ink)]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-5 mb-2.5 font-[family-name:var(--font-sans)] text-lg font-bold tracking-tight text-[var(--ink)] first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-5 mb-2 font-[family-name:var(--font-sans)] text-[16.5px] font-bold tracking-tight text-[var(--ink)] first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-4 mb-2 font-[family-name:var(--font-sans)] text-[15px] font-semibold text-[var(--h2)] first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-3 last:mb-0 leading-[1.68] text-[var(--ink)]">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="mb-4 space-y-2.5 pl-5 list-disc marker:text-[var(--h3)] last:mb-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4 space-y-3 pl-5 list-decimal tabular-nums marker:font-semibold marker:text-[var(--h2)] last:mb-0">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-1.5 leading-[1.68] text-[var(--ink)] [&>p]:mb-2 [&>p:last-child]:mb-0">
              {children}
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-[var(--ink)]">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-[var(--ink)]/90">{children}</em>,
          blockquote: ({ children }) => (
            <blockquote className="my-3.5 rounded-2xl border border-[var(--line)] bg-[var(--glass)] px-4 py-3 text-[15px] text-[var(--ink)]/90 backdrop-blur-md">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-4 border-[var(--line)]" />,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--h2)] underline decoration-[var(--h2)]/40 underline-offset-4 hover:decoration-[var(--h2)]"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="my-3.5 overflow-x-auto rounded-2xl border border-[var(--line)] bg-[var(--glass)] font-[family-name:var(--font-sans)]">
              <table className="w-full border-collapse text-left text-sm tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-[var(--line)] bg-[var(--panel)] text-xs font-semibold text-[var(--muted)]">
              {children}
            </thead>
          ),
          th: ({ children }) => <th className="px-3.5 py-2.5">{children}</th>,
          td: ({ children }) => (
            <td className="border-t border-[var(--line)] px-3.5 py-2.5 text-[var(--ink)]">
              {children}
            </td>
          ),
          code: ({ className, children }) => {
            const match = /language-(\w+)/.exec(className || "");
            const rawCode = String(children ?? "").replace(/\n$/, "");
            const isBlock = Boolean(match) || rawCode.includes("\n");
            if (isBlock) {
              return (
                <CodeBlock
                  language={match?.[1] || ""}
                  code={rawCode}
                  copyLabel={copyLabel}
                  copiedLabel={copiedLabel}
                />
              );
            }
            return (
              <code className="rounded-md border border-[var(--line)] bg-[var(--glass)] px-1.5 py-0.5 font-mono text-[13.5px] text-[var(--ink)]">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <>{children}</>,
        }}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}
