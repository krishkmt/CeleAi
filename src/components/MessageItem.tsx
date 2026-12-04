import { useState } from "react";
import { AlertCircle, Check, Copy, RotateCcw, Volume2, VolumeX } from "lucide-react";
import type { TranslationBundle } from "../i18n/translations";
import type { Message } from "../types/chat";
import { copyTextToClipboard } from "../utils/storage";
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
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  if (message.role === "user") {
    return (
      <div className="aura-msg-in flex justify-end">
        <div className="max-w-[88%] sm:max-w-[78%] space-y-2 rounded-[22px_22px_4px_22px] border border-[var(--line)] bg-[var(--glass)] px-4 py-2.5 text-[length:var(--chat-font-size)] leading-relaxed text-[var(--ink)] backdrop-blur-md">
          {message.imageDataUrl && (
            <img
              src={message.imageDataUrl}
              alt="Uploaded attachment"
              referrerPolicy="no-referrer"
              className="max-h-64 w-auto rounded-2xl border border-[var(--line)] object-contain"
            />
          )}
          {message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>}
        </div>
      </div>
    );
  }

  return (
    <article className="aura-msg-in group self-start max-w-[92%] sm:max-w-[88%] aura-assistant-prose">
      {message.isError ? (
        <div className="rounded-2xl border border-red-400/35 bg-red-500/10 p-3.5 text-sm text-[var(--ink)] backdrop-blur-md">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <div className="flex-1 space-y-2.5">
              <p className="leading-relaxed">{message.text}</p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--glass)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--panel)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.tryAgain}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : isStreaming && !message.text ? (
        <div className="aura-dots" aria-live="polite" aria-label={t.thinkingLabel}>
          <s />
          <s />
          <s />
        </div>
      ) : (
        <MarkdownAnswer
          content={message.text}
          copyLabel={t.copyCode}
          copiedLabel={t.copied}
        />
      )}

      {!message.isError && message.text && !isStreaming && (
        <div
          className={`mt-1.5 -ml-1.5 flex items-center gap-0.5 transition-opacity duration-200 ${
            isLastAssistant || isSpeaking || copied
              ? "opacity-100"
              : "opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={handleCopy}
            title={copied ? t.copied : t.copyAnswer}
            aria-label={copied ? t.copied : t.copyAnswer}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--h1)]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--h2)]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onToggleSpeak(message)}
            aria-pressed={isSpeaking}
            title={isSpeaking ? t.stopReading : t.readAloud}
            aria-label={isSpeaking ? t.stopReading : t.readAloud}
            className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--h1)] ${
              isSpeaking ? "bg-[var(--glass)] text-[var(--h3)]" : "text-[var(--muted)]"
            }`}
          >
            {isSpeaking ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>

          {isLastAssistant && onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              title={t.regenerate}
              aria-label={t.regenerate}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--h1)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
