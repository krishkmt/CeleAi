import { useEffect, useState } from "react";
import { Check, Globe, Moon, ShieldCheck, Sun, Volume2, X } from "lucide-react";
import type { TranslationBundle } from "../i18n/translations";
import type { AppLanguage, ThemeMode } from "../types/chat";

interface SettingsModalProps {
  isOpen: boolean;
  theme: ThemeMode;
  language: AppLanguage;
  autoVoice: boolean;
  t: TranslationBundle;
  initialTab?: "preferences" | "terms";
  onClose: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeLanguage: (language: AppLanguage) => void;
  onChangeAutoVoice: (enabled: boolean) => void;
}

const LANGUAGES: AppLanguage[] = ["english", "hinglish", "hindi"];

export function SettingsModal({
  isOpen,
  theme,
  language,
  autoVoice,
  t,
  initialTab = "preferences",
  onClose,
  onChangeTheme,
  onChangeLanguage,
  onChangeAutoVoice,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<"preferences" | "terms">(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-white/[0.14] dark:bg-[#07080A]">
        {/* Mobile grab handle */}
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-white/[0.18] sm:hidden" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-white/[0.08]">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-slate-950 dark:text-white">
              {t.settingsTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#949DAE]">
              {t.settingsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-[#9AA3B2] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Interactive Tab Bar */}
        <div className="border-b border-slate-200 px-5 py-2.5 dark:border-white/[0.08]">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-black dark:border dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setActiveTab("preferences")}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "preferences"
                  ? "bg-white text-slate-950 shadow-xs dark:bg-[#14161C] dark:text-white dark:shadow-none"
                  : "text-slate-600 hover:text-slate-950 dark:text-[#8E97A8] dark:hover:text-white"
              }`}
            >
              {t.tabPreferences}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("terms")}
              className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === "terms"
                  ? "bg-white text-slate-950 shadow-xs dark:bg-[#14161C] dark:text-white dark:shadow-none"
                  : "text-slate-600 hover:text-slate-950 dark:text-[#8E97A8] dark:hover:text-white"
              }`}
            >
              {t.tabTerms}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 pb-safe space-y-6">
          {activeTab === "preferences" ? (
            <>
              {/* Dark / Light Mode Selector */}
              <section aria-labelledby="theme-heading">
                <h3
                  id="theme-heading"
                  className="font-[family-name:var(--font-display)] text-sm font-semibold text-slate-950 dark:text-white"
                >
                  {t.themeLabel}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-[#949DAE]">
                  {t.themeDescription}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onChangeTheme("dark")}
                    className={`flex min-h-[56px] items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors ${
                      theme === "dark"
                        ? "border-[#B4690E] bg-[#B4690E]/8 text-slate-950 dark:border-[#E8B059] dark:bg-[#E8B059]/12 dark:text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/[0.1] dark:bg-black dark:text-[#C5CCD9] dark:hover:border-white/[0.2]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium">
                      <Moon className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
                      <span>{t.darkMode}</span>
                    </span>
                    {theme === "dark" && (
                      <Check className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeTheme("light")}
                    className={`flex min-h-[56px] items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors ${
                      theme === "light"
                        ? "border-[#B4690E] bg-[#B4690E]/8 text-slate-950 dark:border-[#E8B059] dark:bg-[#E8B059]/12 dark:text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/[0.1] dark:bg-black dark:text-[#C5CCD9] dark:hover:border-white/[0.2]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium">
                      <Sun className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
                      <span>{t.lightMode}</span>
                    </span>
                    {theme === "light" && (
                      <Check className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
                    )}
                  </button>
                </div>
              </section>

              {/* 3-Language Selector: English, Hinglish, Hindi */}
              <section
                aria-labelledby="lang-heading"
                className="border-t border-slate-200 pt-5 dark:border-white/[0.08]"
              >
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
                  <h3
                    id="lang-heading"
                    className="font-[family-name:var(--font-display)] text-sm font-semibold text-slate-950 dark:text-white"
                  >
                    {t.languageLabel}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-[#949DAE]">
                  {t.languageDescription}
                </p>

                <div className="mt-3 space-y-2">
                  {LANGUAGES.map((langKey) => {
                    const option = t.languageOptions[langKey];
                    const selected = language === langKey;
                    return (
                      <button
                        key={langKey}
                        type="button"
                        onClick={() => onChangeLanguage(langKey)}
                        className={`flex min-h-[52px] w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left transition-colors ${
                          selected
                            ? "border-[#B4690E] bg-[#B4690E]/8 text-slate-950 dark:border-[#E8B059] dark:bg-[#E8B059]/12 dark:text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/[0.1] dark:bg-black dark:text-[#CFD6E2] dark:hover:border-white/[0.2]"
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold">{option.label}</div>
                          <div className="text-xs text-slate-500 dark:text-[#8E97A8]">
                            {option.native}
                          </div>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0 text-[#9A580A] dark:text-[#E8B059]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Auto-Voice Response Toggle */}
              <section
                aria-labelledby="autovoice-heading"
                className="border-t border-slate-200 pt-5 dark:border-white/[0.08]"
              >
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoVoice}
                  aria-labelledby="autovoice-heading"
                  onClick={() => onChangeAutoVoice(!autoVoice)}
                  className="flex min-h-[56px] w-full items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition-colors hover:border-slate-300 dark:border-white/[0.1] dark:bg-black dark:hover:border-white/[0.2]"
                >
                  <div className="flex items-start gap-3">
                    <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-[#9A580A] dark:text-[#E8B059]" />
                    <div>
                      <div
                        id="autovoice-heading"
                        className="font-[family-name:var(--font-display)] text-sm font-semibold text-slate-950 dark:text-white"
                      >
                        {t.autoVoiceLabel}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#949DAE]">
                        {t.autoVoiceDescription}
                      </p>
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      autoVoice
                        ? "bg-[#B4690E] dark:bg-[#E8B059]"
                        : "bg-slate-300 dark:bg-white/[0.18]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white transition-transform dark:bg-black ${
                        autoVoice ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </span>
                </button>
              </section>
            </>
          ) : (
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
                <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-slate-950 dark:text-white">
                  {t.termsTitle}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-[#A3ACB9]">
                {t.termsIntro}
              </p>

              <div className="space-y-3">
                {t.termsPoints.map((point) => (
                  <div
                    key={point.title}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/[0.08] dark:bg-black"
                  >
                    <h4 className="text-sm font-semibold text-slate-950 dark:text-white">
                      {point.title}
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#9CA5B5]">
                      {point.body}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
