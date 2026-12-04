import { useState } from "react";
import { AlertCircle, Check, Copy, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { TranslationBundle } from "../i18n/translations";
import type { Message } from "../types/chat";
import { copyTextToClipboard, formatTime } from "../utils/storage";
import { BrandMark } from "./BrandMark";
import { MarkdownAnswer } from "./MarkdownAnswer";

interface MessageItemProps {
  message: Message;
  t: TranslationBundle;
  isStreaming: boolean;
  isSpeaking: boolean;
  isLastAssistant: boolean;
  onToggleSpeak: (message: Message) => void;
  onRegenerate?: () => void;
  onRetry?: () => void;
}

export function MessageItem({
  message,
  t,
  isStreaming,
  isSpeaking,
  isLastAssistant,
  onToggleSpeak,
  onRegenerate,
  onRetry,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(message.text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] sm:max-w-[78%] space-y-2.5 rounded-2xl rounded-br-md border border-slate-200 bg-white px-4 py-3 text-[15.5px] leading-relaxed text-slate-950 shadow-xs dark:border-white/[0.12] dark:bg-[#111317] dark:text-[#F4F6FA] dark:shadow-none">
          {message.imageDataUrl && (
            <img
              src={message.imageDataUrl}
              alt="Uploaded attachment"
              referrerPolicy="no-referrer"
              className="max-h-64 w-auto rounded-xl border border-slate-200 object-contain dark:border-white/[0.1]"
            />
          )}
          {message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>}
        </div>
      </div>
    );
  }

  return (
    <article className="w-full rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs dark:border-white/[0.1] dark:bg-[#090A0C] dark:shadow-none">
      {/* Unboxed Header Line */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BrandMark className="h-5 w-5 shrink-0" />
          <span className="font-[family-name:var(--font-display)] text-sm font-semibold text-slate-950 dark:text-white">
            {t.appName}
          </span>
          <span aria-hidden="true" className="text-xs text-slate-400 dark:text-[#6B7385]">
            ·
          </span>
          <span className="text-xs text-slate-500 dark:text-[#8E97A8] tabular-nums">
            {formatTime(message.createdAt)}
          </span>
        </div>
      </div>

      {/* Answer Content */}
      {message.isError ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 dark:border-[#D94E4E]/35 dark:bg-[#19090B] dark:text-[#F7B7B7]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-[#F27979]" />
            <div className="flex-1 space-y-2.5">
              <p className="leading-relaxed">{message.text}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-900 transition-colors hover:bg-red-100 dark:border-white/[0.14] dark:bg-[#111317] dark:text-white dark:hover:bg-white/[0.08]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.tryAgain}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : isStreaming && !message.text ? (
        <div
          className="flex items-center gap-2 py-2 text-sm text-slate-600 dark:text-[#9BA3B4]"
          aria-live="polite"
        >
          <span>{t.thinkingLabel}</span>
          <span className="inline-flex gap-1" aria-hidden="true">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B4690E] dark:bg-[#E8B059] animate-bounce [animation-delay:0ms]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#B4690E] dark:bg-[#E8B059] animate-bounce [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#B4690E] dark:bg-[#E8B059] animate-bounce [animation-delay:300ms]" />
          </span>
        </div>
      ) : (
        <MarkdownAnswer
          content={message.text}
          copyLabel={t.copyCode}
          copiedLabel={t.copied}
        />
      )}

      {/* Copy, Read Aloud & Regenerate Action Bar */}
      {!message.isError && message.text && !isStreaming && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex min-h-[40px] sm:min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              copied
                ? "border-[#B4690E]/45 bg-[#B4690E]/10 text-[#9A580A] dark:border-[#E8B059]/45 dark:bg-[#E8B059]/12 dark:text-[#F6D393]"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:border-white/[0.1] dark:bg-[#111317] dark:text-[#D5DBE5] dark:hover:border-white/[0.2] dark:hover:bg-[#181B21] dark:hover:text-white"
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#9A580A] dark:text-[#E8B059]" />
                <span>{t.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{t.copyAnswer}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleSpeak(message)}
            aria-pressed={isSpeaking}
            className={`inline-flex min-h-[40px] sm:min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              isSpeaking
                ? "border-[#B4690E]/45 bg-[#B4690E]/10 text-[#9A580A] dark:border-[#E8B059]/45 dark:bg-[#E8B059]/12 dark:text-[#F6D393]"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:border-white/[0.1] dark:bg-[#111317] dark:text-[#D5DBE5] dark:hover:border-white/[0.2] dark:hover:bg-[#181B21] dark:hover:text-white"
            }`}
          >
            {isSpeaking ? (
              <>
                <VolumeX className="h-3.5 w-3.5 text-[#9A580A] dark:text-[#E8B059]" />
                <span>{t.stopReading}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                <span>{t.readAloud}</span>
              </>
            )}
          </button>

          {isLastAssistant && onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex min-h-[40px] sm:min-h-[44px] items-center gap-2 rounded-xl border border-transparent px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-[#9AA3B2] dark:hover:bg-white/[0.06] dark:hover:text-white whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.regenerate}</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
