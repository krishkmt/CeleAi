export type MessageRole = "user" | "assistant";
export type ThemeMode = "system" | "dark" | "light";
export type AppLanguage = "english" | "hinglish" | "hindi";
export type FontSizeOption = "14" | "16" | "18";
export type ResponseStyle = "short" | "mid" | "long";

export interface ImageAttachment {
  mimeType: string;
  data: string;
  dataUrl: string;
  name?: string;
}

export interface Message {
  id: string;
  role: MessageRole;
  text: string;
  imageDataUrl?: string;
  createdAt: number;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: Message[];
}

export interface PromptStarter {
  id: string;
  category: string;
  title: string;
  prompt: string;
}
