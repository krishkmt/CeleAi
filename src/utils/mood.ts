import type { Message } from "../types/chat";

export type AuraMood = "calm" | "sad" | "happy" | "angry";

export const AURA_PALETTES: Record<AuraMood, [string, string, string]> = {
  sad: ["#4f6bff", "#38bdf8", "#a78bfa"],
  happy: ["#ff9a3d", "#ff5ea8", "#ffd166"],
  angry: ["#ff4d4d", "#ff9a3d", "#c026d3"],
  calm: ["#7c5cff", "#22d3ee", "#ff7ac6"],
};

const MOOD_PATTERNS: Array<{ mood: AuraMood; regex: RegExp }> = [
  { mood: "angry", regex: /gussa|angry|pagal|frustrat|chid|irritat|hate|dimag kharab/i },
  { mood: "happy", regex: /khush|mast|badhiya|haha|great|party|maja|win|jeet|awesome|yay/i },
  {
    mood: "sad",
    regex: /dost|friend|tod|akela|sad|ro |rona|bura|dukh|miss|alone|hurt|cry|breakup|broken/i,
  },
];

export function detectMoodFromText(text: string): AuraMood {
  for (const entry of MOOD_PATTERNS) {
    if (entry.regex.test(text)) {
      return entry.mood;
    }
  }
  return "calm";
}

export function detectMoodFromMessages(messages: Message[]): AuraMood {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user" && messages[i].text.trim()) {
      return detectMoodFromText(messages[i].text);
    }
  }
  return "calm";
}
