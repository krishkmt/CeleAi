import { ArrowUpRight } from "lucide-react";
import type { TranslationBundle } from "../i18n/translations";

interface EmptyStateProps {
  t: TranslationBundle;
  onSelectPrompt: (prompt: string) => void;
}

export function EmptyState({ t, onSelectPrompt }: EmptyStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center px-4 py-6 sm:py-10">
      <h1 className="text-center font-[family-name:var(--font-serif)] text-2xl sm:text-3xl font-normal tracking-tight text-[var(--ink)] [text-wrap:balance]">
        {t.emptyHeadline}
      </h1>
      <p className="mt-2.5 max-w-md text-center text-sm leading-relaxed text-[var(--muted)]">
        {t.emptySubtitle}
      </p>

      <div className="mt-7 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {t.starters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPrompt(item.prompt)}
            className="group flex min-h-[84px] flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--glass)] p-4 text-left backdrop-blur-md transition-all hover:border-[var(--h1)]/60 hover:bg-[var(--panel)]/85 focus-visible:outline-2 focus-visible:outline-[var(--h1)]"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--h2)]">{item.category}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--ink)]" />
            </div>
            <p className="mt-2 text-sm font-medium leading-snug text-[var(--ink)]">{item.title}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
