import type { TranslationBundle } from "../i18n/translations";
import type {
  AppLanguage,
  ChatSession,
  FontSizeOption,
  ResponseStyle,
  ThemeMode,
} from "../types/chat";

const CHATS_STORAGE_KEY = "celeai_chats_v1";
const ACTIVE_CHAT_STORAGE_KEY = "celeai_active_chat_v1";
const LEGACY_CHATS_KEY = "calestia_chats_v1";
const LEGACY_ACTIVE_KEY = "calestia_active_chat_v1";
const THEME_STORAGE_KEY = "celeai_theme_v1";
const LANGUAGE_STORAGE_KEY = "celeai_lang_v1";
const AUTO_VOICE_STORAGE_KEY = "celeai_autovoice_v1";
const FONT_SIZE_STORAGE_KEY = "celeai_fontsize_v1";
const VOICE_INPUT_STORAGE_KEY = "celeai_voiceinput_v1";
const CUSTOM_INSTRUCTIONS_KEY = "celeai_custom_inst_v1";
const RESPONSE_STYLE_KEY = "celeai_response_style_v1";
const MEMORY_ENABLED_KEY = "celeai_memory_v1";
const MUSIC_SETTINGS_KEY = "celeai_music_v1";

export interface MusicSettings {
  enabled: boolean;
  volume: number;
}

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadChats(): ChatSession[] {
  try {
    let raw = localStorage.getItem(CHATS_STORAGE_KEY);
    if (!raw) {
      const legacy = localStorage.getItem(LEGACY_CHATS_KEY);
      if (legacy) {
        raw = legacy;
        localStorage.setItem(CHATS_STORAGE_KEY, legacy);
      }
    }
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is ChatSession =>
          Boolean(c) &&
          typeof c.id === "string" &&
          typeof c.title === "string" &&
          Array.isArray(c.messages)
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatSession[]): void {
  try {
    localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(chats));
  } catch {
    // If localStorage quota is full due to images, strip older image data URLs and retry
    try {
      const slim = chats.map((c, idx) =>
        idx === 0
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.imageDataUrl ? { ...m, imageDataUrl: undefined } : m
              ),
            }
      );
      localStorage.setItem(CHATS_STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // Ignore storage errors gracefully
    }
  }
}

export function loadActiveChatId(): string | null {
  try {
    return (
      localStorage.getItem(ACTIVE_CHAT_STORAGE_KEY) ||
      localStorage.getItem(LEGACY_ACTIVE_KEY)
    );
  } catch {
    return null;
  }
}

export function saveActiveChatId(chatId: string | null): void {
  try {
    if (chatId) {
      localStorage.setItem(ACTIVE_CHAT_STORAGE_KEY, chatId);
    } else {
      localStorage.removeItem(ACTIVE_CHAT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === "light" || val === "system" || val === "dark") {
      return val;
    }
    return "dark";
  } catch {
    return "dark";
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function loadLanguage(): AppLanguage {
  try {
    const val = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (val === "hindi" || val === "english" || val === "hinglish") {
      return val;
    }
    return "english";
  } catch {
    return "english";
  }
}

export function saveLanguage(language: AppLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage errors
  }
}

export function loadAutoVoice(): boolean {
  try {
    return localStorage.getItem(AUTO_VOICE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveAutoVoice(enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_VOICE_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage errors
  }
}

export function loadFontSize(): FontSizeOption {
  try {
    const val = localStorage.getItem(FONT_SIZE_STORAGE_KEY);
    if (val === "14" || val === "16" || val === "18") return val;
    return "16";
  } catch {
    return "16";
  }
}

export function saveFontSize(size: FontSizeOption): void {
  try {
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, size);
  } catch {
    // Ignore storage errors
  }
}

export function loadVoiceInput(): boolean {
  try {
    const val = localStorage.getItem(VOICE_INPUT_STORAGE_KEY);
    return val === "false" ? false : true;
  } catch {
    return true;
  }
}

export function saveVoiceInput(enabled: boolean): void {
  try {
    localStorage.setItem(VOICE_INPUT_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage errors
  }
}

export function loadCustomInstructions(): string {
  try {
    return localStorage.getItem(CUSTOM_INSTRUCTIONS_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveCustomInstructions(text: string): void {
  try {
    localStorage.setItem(CUSTOM_INSTRUCTIONS_KEY, text);
  } catch {
    // Ignore storage errors
  }
}

export function loadResponseStyle(): ResponseStyle {
  try {
    const val = localStorage.getItem(RESPONSE_STYLE_KEY);
    if (val === "short" || val === "mid" || val === "long") return val;
    return "mid";
  } catch {
    return "mid";
  }
}

export function saveResponseStyle(style: ResponseStyle): void {
  try {
    localStorage.setItem(RESPONSE_STYLE_KEY, style);
  } catch {
    // Ignore storage errors
  }
}

export function loadMemoryEnabled(): boolean {
  try {
    const val = localStorage.getItem(MEMORY_ENABLED_KEY);
    return val === "false" ? false : true;
  } catch {
    return true;
  }
}

export function saveMemoryEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(MEMORY_ENABLED_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage errors
  }
}

export function loadMusicSettings(): MusicSettings {
  try {
    const raw = localStorage.getItem(MUSIC_SETTINGS_KEY);
    if (!raw) return { enabled: true, volume: 0.5 };
    const parsed = JSON.parse(raw) as Partial<MusicSettings>;
    const enabled = typeof parsed.enabled === "boolean" ? parsed.enabled : true;
    const volume =
      typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : 0.5;
    return { enabled, volume };
  } catch {
    return { enabled: true, volume: 0.5 };
  }
}

export function saveMusicSettings(settings: MusicSettings): void {
  try {
    localStorage.setItem(MUSIC_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function buildChatTitle(firstPrompt: string, fallback: string): string {
  const cleaned = firstPrompt.replace(/\s+/g, " ").trim();
  if (!cleaned) return fallback;
  if (cleaned.length <= 44) return cleaned;
  return `${cleaned.slice(0, 41).trimEnd()}...`;
}

export function formatTime(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export interface GroupedChats {
  label: string;
  items: ChatSession[];
}

export function groupChatsByDate(
  chats: ChatSession[],
  t: Pick<TranslationBundle, "today" | "yesterday" | "previous7Days" | "older">
): GroupedChats[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfLast7Days = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const today: ChatSession[] = [];
  const yesterday: ChatSession[] = [];
  const last7Days: ChatSession[] = [];
  const older: ChatSession[] = [];

  for (const chat of chats) {
    if (chat.updatedAt >= startOfToday) {
      today.push(chat);
    } else if (chat.updatedAt >= startOfYesterday) {
      yesterday.push(chat);
    } else if (chat.updatedAt >= startOfLast7Days) {
      last7Days.push(chat);
    } else {
      older.push(chat);
    }
  }

  const groups: GroupedChats[] = [];
  if (today.length > 0) groups.push({ label: t.today, items: today });
  if (yesterday.length > 0) groups.push({ label: t.yesterday, items: yesterday });
  if (last7Days.length > 0) groups.push({ label: t.previous7Days, items: last7Days });
  if (older.length > 0) groups.push({ label: t.older, items: older });
  return groups;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
