import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import type { TranslationBundle } from "../i18n/translations";
import type {
  AppLanguage,
  FontSizeOption,
  ResponseStyle,
  ThemeMode,
} from "../types/chat";

interface SettingsModalProps {
  isOpen: boolean;
  theme: ThemeMode;
  language: AppLanguage;
  fontSize: FontSizeOption;
  autoVoice: boolean;
  voiceInputEnabled: boolean;
  customInstructions: string;
  responseStyle: ResponseStyle;
  memoryEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  chatCount: number;
  t: TranslationBundle;
  onClose: () => void;
  onOpenHistory: () => void;
  onClearAllChats: () => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeLanguage: (language: AppLanguage) => void;
  onChangeFontSize: (size: FontSizeOption) => void;
  onChangeAutoVoice: (enabled: boolean) => void;
  onChangeVoiceInputEnabled: (enabled: boolean) => void;
  onChangeCustomInstructions: (text: string) => void;
  onChangeResponseStyle: (style: ResponseStyle) => void;
  onChangeMemoryEnabled: (enabled: boolean) => void;
  onChangeMusicEnabled: (enabled: boolean) => void;
  onChangeMusicVolume: (volume: number) => void;
}

function AuraSwitch({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <label className="relative h-[27px] w-[46px] shrink-0 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={ariaLabel}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-[var(--line)] bg-[var(--panel)] transition-all duration-200 peer-checked:border-transparent"
        style={
          checked
            ? { background: "linear-gradient(135deg, var(--h1), var(--h3))" }
            : undefined
        }
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute top-[3px] left-[3px] h-[19px] w-[19px] rounded-full transition-all duration-200 ${
          checked ? "translate-x-[19px] bg-white" : "translate-x-0 bg-[var(--muted)]"
        }`}
      />
    </label>
  );
}

export function SettingsModal({
  isOpen,
  theme,
  language,
  fontSize,
  autoVoice,
  voiceInputEnabled,
  customInstructions,
  responseStyle,
  memoryEnabled,
  musicEnabled,
  musicVolume,
  chatCount,
  t,
  onClose,
  onOpenHistory,
  onClearAllChats,
  onChangeTheme,
  onChangeLanguage,
  onChangeFontSize,
  onChangeAutoVoice,
  onChangeVoiceInputEnabled,
  onChangeCustomInstructions,
  onChangeResponseStyle,
  onChangeMemoryEnabled,
  onChangeMusicEnabled,
  onChangeMusicVolume,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const instTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 1800);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setToastText(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (instTimerRef.current) window.clearTimeout(instTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const chatCountText =
    chatCount === 0
      ? t.chatCountZero
      : `${chatCount} ${chatCount === 1 ? t.chatCountSingle : t.chatCountPlural}`;

  const handleInstructionsChange = (value: string) => {
    onChangeCustomInstructions(value);
    if (instTimerRef.current) {
      window.clearTimeout(instTimerRef.current);
    }
    instTimerRef.current = window.setTimeout(() => {
      showToast(t.toastInstructionsSaved);
    }, 700);
  };

  const handleViewHistory = () => {
    if (chatCount === 0) {
      showToast(t.toastNoChats);
      return;
    }
    onClose();
    onOpenHistory();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)] text-[var(--ink)]"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
    >
      {/* Ambient Aura Glows */}
      <div className="aura-ambient-1" aria-hidden="true" />
      <div className="aura-ambient-2" aria-hidden="true" />

      <div className="relative z-10 mx-auto max-w-[720px] px-4 pb-12">
        {/* Sticky Header matching CeleAI – Settings */}
        <header className="sticky top-0 z-10 -mx-4 flex items-center gap-3 bg-[var(--bg)]/85 px-4 pt-3.5 pb-2.5 backdrop-blur-md">
          <button
            type="button"
            onClick={onClose}
            aria-label={t.settingsBackLabel}
            title={t.settingsBackLabel}
            className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--ink)] transition-colors hover:border-[var(--h1)]/50"
          >
            <ChevronLeft className="h-[18px] w-[18px]" />
          </button>

          <h1 className="flex-1 font-[family-name:var(--font-sans)] text-[1.2rem] font-bold text-[var(--ink)]">
            {t.settingsTitle}
          </h1>

          <div className="aura-orb h-[34px] w-[34px] shrink-0" aria-hidden="true">
            <i />
            <i />
          </div>
        </header>

        {/* SECTION 1: GENERAL */}
        <section className="mt-5">
          <h2 className="mx-1.5 mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            {t.sectionGeneral}
          </h2>

          <div className="overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--glass)] backdrop-blur-md">
            {/* Theme */}
            <div className="flex items-center justify-between gap-3.5 px-4 py-3.5">
              <div className="text-[0.95rem] font-medium">{t.themeLabel}</div>
              <div className="flex gap-0.5 rounded-full border border-[var(--line)] bg-[var(--panel)] p-[3px]">
                {(
                  [
                    { value: "system", label: t.themeAuto },
                    { value: "dark", label: t.themeDark },
                    { value: "light", label: t.themeLight },
                  ] as const
                ).map((item) => {
                  const active = theme === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => onChangeTheme(item.value)}
                      className={`rounded-full px-3 py-1.5 text-[0.8rem] font-medium transition-all ${
                        active ? "text-white" : "text-[var(--muted)] hover:text-[var(--ink)]"
                      }`}
                      style={
                        active
                          ? { background: "linear-gradient(135deg, var(--h1), var(--h3))" }
                          : undefined
                      }
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Language */}
            <div className="flex items-center justify-between gap-3.5 border-t border-[var(--line)] px-4 py-3.5">
              <div className="text-[0.95rem] font-medium">{t.languageLabel}</div>
              <select
                value={language}
                aria-label={t.languageLabel}
                onChange={(e) => {
                  onChangeLanguage(e.target.value as AppLanguage);
                  showToast(t.toastSaved);
                }}
                className="rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-[0.9rem] text-[var(--ink)] focus:border-[var(--h2)] focus:outline-none"
              >
                <option value="hinglish">Hinglish</option>
                <option value="hindi">हिन्दी</option>
                <option value="english">English</option>
              </select>
            </div>

            {/* Font size */}
            <div className="flex items-center justify-between gap-3.5 border-t border-[var(--line)] px-4 py-3.5">
              <div className="text-[0.95rem] font-medium">{t.fontSizeLabel}</div>
              <div className="flex gap-0.5 rounded-full border border-[var(--line)] bg-[var(--panel)] p-[3px]">
                {(
                  [
                    { value: "14", label: t.fontSmall },
                    { value: "16", label: t.fontNormal },
                    { value: "18", label: t.fontLarge },
                  ] as const
                ).map((item) => {
                  const active = fontSize === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => onChangeFontSize(item.value)}
                      className={`rounded-full px-3 py-1.5 text-[0.8rem] font-medium transition-all ${
                        active ? "text-white" : "text-[var(--muted)] hover:text-[var(--ink)]"
                      }`}
                      style={
                        active
                          ? { background: "linear-gradient(135deg, var(--h1), var(--h3))" }
                          : undefined
                      }
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Font Size Preview */}
            <div
              className="mx-4 mt-1 mb-4 pl-4 py-2 font-[family-name:var(--font-serif)] leading-[1.6] text-[var(--ink)]"
              style={{
                fontSize: `${fontSize}px`,
                borderLeft: "2px solid",
                borderImage: "linear-gradient(var(--h2), var(--h1) 60%, transparent) 1",
              }}
            >
              {t.fontPreviewText}
            </div>
          </div>
        </section>

        {/* SECTION 2: CHAT */}
        <section className="mt-[22px]">
          <h2 className="mx-1.5 mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            {t.sectionChat}
          </h2>

          <div className="overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--glass)] backdrop-blur-md">
            {/* Chat history */}
            <div className="flex items-center justify-between gap-3.5 px-4 py-3.5">
              <div>
                <div className="text-[0.95rem] font-medium">{t.chatHistoryLabel}</div>
                <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">{chatCountText}</div>
              </div>
              <button
                type="button"
                onClick={handleViewHistory}
                className="shrink-0 rounded-full border border-[var(--line)] bg-[var(--panel)] px-3.5 py-2 text-[0.85rem] font-medium text-[var(--ink)] transition-colors hover:border-[var(--h1)]/50"
              >
                {t.viewChatsBtn}
              </button>
            </div>

            {/* Clear all chats */}
            <div className="flex items-center justify-between gap-3.5 border-t border-[var(--line)] px-4 py-3.5">
              {!confirmClear ? (
                <>
                  <div>
                    <div className="text-[0.95rem] font-medium">{t.clearAllChatsTitle}</div>
                    <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">
                      {t.clearAllChatsSubtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="shrink-0 rounded-full border border-[var(--danger)] px-3.5 py-2 text-[0.85rem] font-medium text-[var(--danger)] transition-opacity hover:opacity-85"
                  >
                    {t.clearBtn}
                  </button>
                </>
              ) : (
                <>
                  <div>
                    <div className="text-[0.95rem] font-medium">{t.confirmDeleteTitle}</div>
                    <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">
                      {t.confirmDeleteSubtitle}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded-full border border-[var(--line)] bg-[var(--panel)] px-3.5 py-2 text-[0.85rem] font-medium text-[var(--ink)]"
                    >
                      {t.confirmNo}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllChats();
                        setConfirmClear(false);
                        showToast(t.toastCleared);
                      }}
                      className="rounded-full border border-[var(--danger)] bg-[var(--danger)] px-3.5 py-2 text-[0.85rem] font-medium text-white"
                    >
                      {t.confirmYes}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Read aloud */}
            <div className="flex items-center justify-between gap-3.5 border-t border-[var(--line)] px-4 py-3.5">
              <div>
                <div className="text-[0.95rem] font-medium">{t.readAloudTitle}</div>
                <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">
                  {t.readAloudSubtitle}
                </div>
              </div>
              <AuraSwitch
                checked={autoVoice}
                onChange={onChangeAutoVoice}
                ariaLabel={t.readAloudTitle}
              />
            </div>

            {/* Voice input */}
            <div className="flex items-center justify-between gap-3.5 border-t border-[var(--line)] px-4 py-3.5">
              <div>
                <div className="text-[0.95rem] font-medium">{t.voiceInputTitle}</div>
                <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">
                  {t.voiceInputSubtitle}
                </div>
              </div>
              <AuraSwitch
                checked={voiceInputEnabled}
                onChange={onChangeVoiceInputEnabled}
                ariaLabel={t.voiceInputTitle}
              />
            </div>
          </div>
        </section>

        {/* SECTION 3: BEHAVIOR (Tone & Model removed as requested) */}
        <section className="mt-[22px]">
          <h2 className="mx-1.5 mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            {t.sectionBehavior}
          </h2>

          <div className="overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--glass)] backdrop-blur-md">
            {/* Custom instructions */}
            <div className="flex flex-col gap-2.5 px-4 py-3.5">
              <div>
                <div className="text-[0.95rem] font-medium">{t.customInstructionsTitle}</div>
                <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">
                  {t.customInstructionsSubtitle}
                </div>
              </div>
              <textarea
                value={customInstructions}
                onChange={(e) => handleInstructionsChange(e.target.value)}
                placeholder={t.customInstructionsPlaceholder}
                aria-label={t.customInstructionsTitle}
                className="h-[84px] w-full resize-none rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2.5 text-[0.9rem] text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--h2)] focus:outline-none"
              />
            </div>

            {/* Response style */}
            <div className="flex items-center justify-between gap-3.5 border-t border-[var(--line)] px-4 py-3.5">
              <div className="text-[0.95rem] font-medium">{t.responseStyleLabel}</div>
              <div className="flex gap-0.5 rounded-full border border-[var(--line)] bg-[var(--panel)] p-[3px]">
                {(
                  [
                    { value: "short", label: t.styleShort },
                    { value: "mid", label: t.styleMid },
                    { value: "long", label: t.styleLong },
                  ] as const
                ).map((item) => {
                  const active = responseStyle === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => onChangeResponseStyle(item.value)}
                      className={`rounded-full px-3 py-1.5 text-[0.8rem] font-medium transition-all ${
                        active ? "text-white" : "text-[var(--muted)] hover:text-[var(--ink)]"
                      }`}
                      style={
                        active
                          ? { background: "linear-gradient(135deg, var(--h1), var(--h3))" }
                          : undefined
                      }
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Memory */}
            <div className="flex items-center justify-between gap-3.5 border-t border-[var(--line)] px-4 py-3.5">
              <div>
                <div className="text-[0.95rem] font-medium">{t.memoryTitle}</div>
                <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">{t.memorySubtitle}</div>
              </div>
              <AuraSwitch
                checked={memoryEnabled}
                onChange={onChangeMemoryEnabled}
                ariaLabel={t.memoryTitle}
              />
            </div>
          </div>
        </section>

        {/* SECTION 4: MUSIC */}
        <section className="mt-[22px]">
          <h2 className="mx-1.5 mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[var(--muted)]">
            {t.sectionMusic}
          </h2>

          <div className="overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--glass)] backdrop-blur-md">
            {/* Music On / Off */}
            <div className="flex items-center justify-between gap-3.5 px-4 py-3.5">
              <div>
                <div className="text-[0.95rem] font-medium">{t.musicLabel}</div>
                <div className="mt-0.5 text-[0.78rem] text-[var(--muted)]">{t.musicSubtitle}</div>
              </div>
              <AuraSwitch
                checked={musicEnabled}
                onChange={onChangeMusicEnabled}
                ariaLabel={t.musicLabel}
              />
            </div>

            {/* Music Volume Slider */}
            <div className="flex items-center justify-between gap-4 border-t border-[var(--line)] px-4 py-3.5">
              <div className="flex items-baseline gap-2">
                <span className="text-[0.95rem] font-medium">{t.musicVolumeLabel}</span>
                <span className="text-[0.75rem] tabular-nums text-[var(--muted)]">
                  {Math.round(musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(musicVolume * 100)}
                aria-label={t.musicVolumeLabel}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="w-full max-w-[200px] cursor-pointer accent-[var(--h1)]"
              />
            </div>
          </div>
        </section>

        {/* FOOTER + MADE BY KRISH (Extra section removed as requested) */}
        <footer className="mt-7 space-y-1.5 text-center">
          <p className="font-[family-name:var(--font-serif)] text-[0.85rem] italic text-[var(--muted)]">
            {t.settingsFooterNote}
          </p>
          <p className="font-[family-name:var(--font-sans)] text-[0.82rem] font-semibold tracking-wide text-[var(--ink)]/80">
            {t.madeByKrish}
          </p>
        </footer>
      </div>

      {/* Bottom Pill Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed left-1/2 bottom-6 z-20 -translate-x-1/2 rounded-full border border-[var(--line)] bg-[var(--panel)] px-[18px] py-2.5 text-[0.85rem] text-[var(--ink)] shadow-lg transition-all duration-300 ${
          toastText ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
        }`}
      >
        {toastText ?? ""}
      </div>
    </div>
  );
}
