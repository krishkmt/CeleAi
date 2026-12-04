import { ArrowUpRight } from "lucide-react";
import type { TranslationBundle } from "../i18n/translations";
import { BrandMark } from "./BrandMark";

interface EmptyStateProps {
  t: TranslationBundle;
  onSelectPrompt: (prompt: string) => void;
}

export function EmptyState({ t, onSelectPrompt }: EmptyStateProps) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-center px-4 py-8 sm:py-14">
      <BrandMark className="mb-4 h-11 w-11" />
      <h1 className="text-center font-[family-name:var(--font-display)] text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
        {t.emptyHeadline}
      </h1>
      <p className="mt-2.5 max-w-lg text-center text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-[#A3ACB9]">
        {t.emptySubtitle}
      </p>

      <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
        {t.starters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPrompt(item.prompt)}
            className="group flex min-h-[88px] flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[#B4690E]/50 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#090A0C] dark:hover:border-[#E8B059]/50 dark:hover:bg-[#111317] focus-visible:outline-2 focus-visible:outline-[#B4690E] dark:focus-visible:outline-[#E8B059]"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9A580A] dark:text-[#E8B059]">
                {item.category}
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#9A580A] dark:text-[#6F788B] dark:group-hover:text-[#E8B059]" />
            </div>
            <p className="mt-2 text-sm font-medium leading-snug text-slate-900 dark:text-[#ECEFF5]">
              {item.title}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
