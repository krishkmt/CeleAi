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
      // Odd indices are code blocks / inline code — leave untouched
      if (index % 2 === 1) return segment;

      let out = segment;
      // Display math: \[ ... \] -> padded $$ ... $$ block
      out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner: string) => {
        return `\n\n$$\n${inner.trim()}\n$$\n\n`;
      });
      // Ensure $$ ... $$ always sits on its own blank-line-separated block
      out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner: string) => {
        return `\n\n$$\n${inner.trim()}\n$$\n\n`;
      });
      // Inline math: \( ... \) -> $ ... $
      out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner: string) => {
        return `$${inner.trim()}$`;
      });
      // Collapse excessive 3+ newlines down to 2 cleanly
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
    <div className="my-3.5 overflow-hidden rounded-xl border border-slate-200 bg-[#F4F5F8] dark:border-white/[0.1] dark:bg-black">
      <div className="flex items-center justify-between border-b border-slate-200 bg-[#ECEEF2] px-3.5 py-2 dark:border-white/[0.08] dark:bg-[#0B0C0E]">
        <span className="font-mono text-xs text-slate-600 dark:text-[#A1AAB8]">
          {language || "code"}
        </span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-black/[0.06] hover:text-slate-950 dark:text-[#C8CFD9] dark:hover:bg-white/[0.08] dark:hover:text-white focus-visible:outline-2 focus-visible:outline-[#B4690E] dark:focus-visible:outline-[#E8B059]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#9A580A] dark:text-[#E8B059]" />
              <span className="text-[#9A580A] dark:text-[#E8B059]">{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{copyLabel}</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-slate-900 dark:text-[#E7EBEF]">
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
    <div className="celeai-prose text-[15.5px] leading-[1.82] tracking-[0.008em] text-slate-800 dark:text-[#E7EAEF] [&_.katex-display]:my-4 [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:rounded-xl [&_.katex-display]:border [&_.katex-display]:border-slate-200/80 [&_.katex-display]:bg-slate-50/75 [&_.katex-display]:px-4 [&_.katex-display]:py-3 dark:[&_.katex-display]:border-white/[0.08] dark:[&_.katex-display]:bg-white/[0.03] [&_.katex]:text-[1.06em] [&_.katex]:text-slate-950 dark:[&_.katex]:text-white">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-6 mb-3 font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-slate-950 dark:text-white first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-6 mb-2.5 font-[family-name:var(--font-display)] text-[17px] font-semibold tracking-tight text-slate-950 dark:text-white first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-5 mb-2 font-[family-name:var(--font-display)] text-[15.5px] font-semibold text-[#9A580A] dark:text-[#F4D59D] first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-4 last:mb-0 leading-[1.82] text-slate-800 dark:text-[#E4E8EE]">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="mb-4.5 space-y-3 pl-5 list-disc marker:text-[#9A580A] dark:marker:text-[#E8B059]/85 last:mb-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4.5 space-y-3.5 pl-5 list-decimal tabular-nums marker:font-semibold marker:text-[#9A580A] dark:marker:text-[#E8B059] last:mb-0">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-1.5 leading-[1.8] text-slate-800 dark:text-[#E4E8EE] [&>p]:mb-2.5 [&>p:last-child]:mb-0">
              {children}
            </li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-slate-950 dark:text-white">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="italic text-slate-700 dark:text-[#D4DBE6]">{children}</em>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-[14.5px] text-slate-700 dark:border-white/[0.1] dark:bg-[#0B0C0E] dark:text-[#CFD6E2]">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-5 border-slate-200 dark:border-white/[0.08]" />,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#9A580A] underline decoration-[#9A580A]/40 underline-offset-4 hover:decoration-[#9A580A] dark:text-[#E8B059] dark:decoration-[#E8B059]/40 dark:hover:decoration-[#E8B059]"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="my-3.5 overflow-x-auto rounded-xl border border-slate-200 dark:border-white/[0.1]">
              <table className="w-full border-collapse text-left text-sm tabular-nums">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700 dark:border-white/[0.08] dark:bg-[#0B0C0E] dark:text-[#CFD6E2]">
              {children}
            </thead>
          ),
          th: ({ children }) => <th className="px-3.5 py-2.5">{children}</th>,
          td: ({ children }) => (
            <td className="border-t border-slate-200 px-3.5 py-2.5 text-slate-800 dark:border-white/[0.07] dark:text-[#E0E4EC]">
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
              <code className="rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[13px] text-[#9A580A] dark:border-white/[0.1] dark:bg-black dark:text-[#F4D59D]">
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
