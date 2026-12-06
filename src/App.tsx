import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Menu,
  Mic,
  MicOff,
  Moon,
  PanelLeft,
  Paperclip,
  Plus,
  Settings,
  Square,
  Sun,
  X,
} from "lucide-react";
import { EmptyState } from "./components/EmptyState";
import { GalaxySky } from "./components/GalaxySky";
import { IntroSplash } from "./components/IntroSplash";
import { MessageItem } from "./components/MessageItem";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { useAmbientMusic } from "./hooks/useAmbientMusic";
import { TRANSLATIONS } from "./i18n/translations";
import type {
  AppLanguage,
  ChatSession,
  FontSizeOption,
  ImageAttachment,
  Message,
  ResponseStyle,
  ThemeMode,
} from "./types/chat";
import { askGemini } from "./utils/geminiRest";
import {
  cleanMarkdownForSpeech,
  getRecognitionLangCode,
  getSpeechLangCode,
  processImageFile,
} from "./utils/mediaAndSpeech";
import { AURA_PALETTES, detectMoodFromMessages } from "./utils/mood";
import type { AuraMood } from "./utils/mood";
import {
  buildChatTitle,
  createId,
  loadActiveChatId,
  loadAutoVoice,
  loadChats,
  loadCustomInstructions,
  loadFontSize,
  loadLanguage,
  loadMemoryEnabled,
  loadMusicSettings,
  loadResponseStyle,
  loadTheme,
  loadVoiceInput,
  saveActiveChatId,
  saveAutoVoice,
  saveChats,
  saveCustomInstructions,
  saveFontSize,
  saveLanguage,
  saveMemoryEnabled,
  saveMusicSettings,
  saveResponseStyle,
  saveTheme,
  saveVoiceInput,
} from "./utils/storage";
import type { MusicSettings } from "./utils/storage";

interface SpeechRecognitionResultItem {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<SpeechRecognitionResultItem> & { isFinal: boolean }>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

const CLIENT_TIMEOUT_MS = 65000;

export default function App() {
  const [chats, setChats] = useState<ChatSession[]>(() => loadChats());
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const savedId = loadActiveChatId();
    const initialChats = loadChats();
    if (savedId && initialChats.some((c) => c.id === savedId)) {
      return savedId;
    }
    return initialChats[0]?.id ?? null;
  });

  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">(() => {
    const initial = loadTheme();
    if (initial === "system" && typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    return initial === "light" ? "light" : "dark";
  });
  const [language, setLanguage] = useState<AppLanguage>(() => loadLanguage());
  const [fontSize, setFontSize] = useState<FontSizeOption>(() => loadFontSize());
  const [autoVoice, setAutoVoice] = useState<boolean>(() => loadAutoVoice());
  const [voiceInputEnabled, setVoiceInputEnabled] = useState<boolean>(() => loadVoiceInput());
  const [customInstructions, setCustomInstructions] = useState<string>(() =>
    loadCustomInstructions()
  );
  const [responseStyle, setResponseStyle] = useState<ResponseStyle>(() => loadResponseStyle());
  const [memoryEnabled, setMemoryEnabled] = useState<boolean>(() => loadMemoryEnabled());
  const [musicSettings, setMusicSettings] = useState<MusicSettings>(() => loadMusicSettings());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  useAmbientMusic(musicSettings.enabled, musicSettings.volume);

  const [input, setInput] = useState("");
  const [attachedImage, setAttachedImage] = useState<ImageAttachment | null>(null);
  const [composerNotice, setComposerNotice] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const speechPrefixRef = useRef<string>("");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const shouldAutoScrollRef = useRef(true);

  const t = TRANSLATIONS[language];

  const activeChat = useMemo(
    () => chats.find((c) => c.id === activeChatId) ?? null,
    [chats, activeChatId]
  );

  const currentMood: AuraMood = useMemo(
    () => detectMoodFromMessages(activeChat?.messages ?? []),
    [activeChat?.messages]
  );

  const moodLabel = useMemo(() => {
    if (currentMood === "sad") return t.moodSad;
    if (currentMood === "happy") return t.moodHappy;
    if (currentMood === "angry") return t.moodAngry;
    return t.moodCalm;
  }, [currentMood, t.moodAngry, t.moodCalm, t.moodHappy, t.moodSad]);

  useEffect(() => {
    const root = document.documentElement;
    const [h1, h2, h3] = AURA_PALETTES[currentMood];
    root.style.setProperty("--h1", h1);
    root.style.setProperty("--h2", h2);
    root.style.setProperty("--h3", h3);
  }, [currentMood]);

  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    saveActiveChatId(activeChatId);
  }, [activeChatId]);

  useEffect(() => {
    saveTheme(theme);
    const root = document.documentElement;
    const applyEffectiveTheme = (effective: "dark" | "light") => {
      setResolvedTheme(effective);
      root.setAttribute("data-theme", effective);
      if (effective === "dark") {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    };

    if (theme === "system" && typeof window !== "undefined" && window.matchMedia) {
      const mql = window.matchMedia("(prefers-color-scheme: dark)");
      applyEffectiveTheme(mql.matches ? "dark" : "light");
      const listener = (e: MediaQueryListEvent) => applyEffectiveTheme(e.matches ? "dark" : "light");
      mql.addEventListener("change", listener);
      return () => mql.removeEventListener("change", listener);
    }

    applyEffectiveTheme(theme === "light" ? "light" : "dark");
    return undefined;
  }, [theme]);

  useEffect(() => {
    saveLanguage(language);
  }, [language]);

  useEffect(() => {
    saveFontSize(fontSize);
    document.documentElement.style.setProperty("--chat-font-size", `${fontSize}px`);
  }, [fontSize]);

  useEffect(() => {
    saveAutoVoice(autoVoice);
  }, [autoVoice]);

  useEffect(() => {
    saveVoiceInput(voiceInputEnabled);
  }, [voiceInputEnabled]);

  useEffect(() => {
    saveCustomInstructions(customInstructions);
  }, [customInstructions]);

  useEffect(() => {
    saveResponseStyle(responseStyle);
  }, [responseStyle]);

  useEffect(() => {
    saveMemoryEnabled(memoryEnabled);
  }, [memoryEnabled]);

  useEffect(() => {
    saveMusicSettings(musicSettings);
  }, [musicSettings]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  }, []);

  const speakMessage = useCallback(
    (messageId: string, rawText: string, lang: AppLanguage) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setComposerNotice(TRANSLATIONS[lang].ttsUnsupportedError);
        return;
      }

      const cleanText = cleanMarkdownForSpeech(rawText);
      if (!cleanText) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = getSpeechLangCode(lang);
      utterance.rate = 1;

      utterance.onend = () => {
        setSpeakingMessageId((current) => (current === messageId ? null : current));
      };
      utterance.onerror = () => {
        setSpeakingMessageId((current) => (current === messageId ? null : current));
      };

      setSpeakingMessageId(messageId);
      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const handleToggleSpeak = useCallback(
    (message: Message) => {
      if (speakingMessageId === message.id) {
        stopSpeaking();
      } else {
        speakMessage(message.id, message.text, language);
      }
    },
    [language, speakMessage, speakingMessageId, stopSpeaking]
  );

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 110;
    shouldAutoScrollRef.current = nearBottom;
    setShowScrollBottom(!nearBottom && el.scrollHeight > el.clientHeight + 120);
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom("auto");
    }
  }, [activeChat?.messages, scrollToBottom]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "42px";
    ta.style.height = `${Math.min(ta.scrollHeight, 124)}px`;
  }, [input]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const toggleVoiceInput = useCallback(() => {
    setComposerNotice(null);

    if (isListening) {
      stopListening();
      return;
    }

    stopSpeaking();

    const w = window as WindowWithSpeech;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setComposerNotice(t.micUnsupportedError);
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = getRecognitionLangCode(language);
      recognition.continuous = true;
      recognition.interimResults = true;

      speechPrefixRef.current = input.trim();

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalPart = "";
        let interimPart = "";
        for (let i = 0; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript ?? "";
          if (event.results[i].isFinal) {
            finalPart += `${transcript} `;
          } else {
            interimPart += transcript;
          }
        }
        const combined = `${finalPart}${interimPart}`.trim();
        const prefix = speechPrefixRef.current;
        setInput(prefix ? `${prefix} ${combined}`.trim() : combined);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setComposerNotice(t.micPermissionError);
        }
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setComposerNotice(t.micUnsupportedError);
      setIsListening(false);
    }
  }, [
    input,
    isListening,
    language,
    stopListening,
    stopSpeaking,
    t.micPermissionError,
    t.micUnsupportedError,
  ]);

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setComposerNotice(null);

    try {
      const processed = await processImageFile(file);
      setAttachedImage(processed);
      textareaRef.current?.focus();
    } catch {
      setComposerNotice(t.imageReadError);
    }
  };

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
  }, []);

  const handleNewChat = useCallback(() => {
    stopGeneration();
    stopListening();
    stopSpeaking();
    setActiveChatId(null);
    setInput("");
    setAttachedImage(null);
    setComposerNotice(null);
    shouldAutoScrollRef.current = true;
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  }, [stopGeneration, stopListening, stopSpeaking]);

  const handleSelectChat = useCallback(
    (chatId: string) => {
      if (chatId === activeChatId) return;
      stopGeneration();
      stopListening();
      stopSpeaking();
      setActiveChatId(chatId);
      setComposerNotice(null);
      shouldAutoScrollRef.current = true;
    },
    [activeChatId, stopGeneration, stopListening, stopSpeaking]
  );

  const handleDeleteChat = useCallback(
    (chatId: string) => {
      if (chatId === activeChatId) {
        stopGeneration();
        stopSpeaking();
      }
      setChats((prev) => {
        const remaining = prev.filter((c) => c.id !== chatId);
        if (chatId === activeChatId) {
          setActiveChatId(remaining[0]?.id ?? null);
        }
        return remaining;
      });
    },
    [activeChatId, stopGeneration, stopSpeaking]
  );

  const handleClearAllChats = useCallback(() => {
    stopGeneration();
    stopSpeaking();
    setChats([]);
    setActiveChatId(null);
  }, [stopGeneration, stopSpeaking]);

  const streamResponse = useCallback(
    async (
      targetChatId: string,
      prompt: string,
      historyForApi: Array<{ role: "user" | "assistant"; text: string; imageDataUrl?: string }>,
      assistantMessageId: string,
      targetLanguage: AppLanguage,
      imagePayload?: { mimeType: string; data: string } | null
    ) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsStreaming(true);
      shouldAutoScrollRef.current = true;
      const localized = TRANSLATIONS[targetLanguage];

      let timedOut = false;
      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, CLIENT_TIMEOUT_MS);

      try {
        const answerText = await askGemini({
          prompt,
          history: historyForApi,
          language: targetLanguage,
          image: imagePayload ?? null,
          customInstructions,
          responseStyle,
          signal: controller.signal,
        });

        if (!answerText.trim()) {
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetChatId) return c;
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId
                    ? {
                        ...m,
                        isError: true,
                        text: localized.emptyResponseError,
                      }
                    : m
                ),
              };
            })
          );
        } else {
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetChatId) return c;
              return {
                ...c,
                updatedAt: Date.now(),
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId ? { ...m, text: answerText } : m
                ),
              };
            })
          );
          if (autoVoice) {
            speakMessage(assistantMessageId, answerText, targetLanguage);
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError" && !timedOut) {
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetChatId) return c;
              return {
                ...c,
                messages: c.messages.filter(
                  (m) => m.id !== assistantMessageId || m.text.trim().length > 0
                ),
              };
            })
          );
        } else {
          const message = timedOut
            ? localized.timeoutError
            : err instanceof Error && err.message
              ? err.message
              : String(err) || localized.networkError;
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== targetChatId) return c;
              return {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMessageId
                    ? { ...m, isError: true, text: message }
                    : m
                ),
              };
            })
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
    },
    [autoVoice, customInstructions, responseStyle, speakMessage]
  );

  const sendMessage = useCallback(
    async (rawText: string, explicitImage?: ImageAttachment | null) => {
      const trimmed = rawText.trim();
      const imageToSend = explicitImage !== undefined ? explicitImage : attachedImage;
      if ((!trimmed && !imageToSend) || isStreaming) return;

      if (isListening) stopListening();
      stopSpeaking();
      setComposerNotice(null);

      const displayPrompt = trimmed || t.imageAttachedDefaultPrompt;
      const now = Date.now();
      const userMsg: Message = {
        id: createId(),
        role: "user",
        text: displayPrompt,
        imageDataUrl: imageToSend?.dataUrl,
        createdAt: now,
      };
      const assistantMsg: Message = {
        id: createId(),
        role: "assistant",
        text: "",
        createdAt: now + 1,
      };

      const titleSeed = trimmed || t.imageChatTitle;
      let targetChatId = activeChatId;
      let historyForApi: Array<{ role: "user" | "assistant"; text: string; imageDataUrl?: string }> =
        [];

      if (!targetChatId || !chats.some((c) => c.id === targetChatId)) {
        targetChatId = createId();
        const newSession: ChatSession = {
          id: targetChatId,
          title: buildChatTitle(titleSeed, t.defaultChatTitle),
          createdAt: now,
          updatedAt: now,
          messages: [userMsg, assistantMsg],
        };
        setChats((prev) => [newSession, ...prev]);
        setActiveChatId(targetChatId);
      } else {
        const currentChat = chats.find((c) => c.id === targetChatId);
        historyForApi = (currentChat?.messages ?? [])
          .filter((m) => !m.isError && (m.text.trim().length > 0 || Boolean(m.imageDataUrl)))
          .map((m) => ({ role: m.role, text: m.text, imageDataUrl: m.imageDataUrl }));

        setChats((prev) => {
          const updated = prev.map((c) => {
            if (c.id !== targetChatId) return c;
            const nextTitle =
              c.messages.length === 0
                ? buildChatTitle(titleSeed, t.defaultChatTitle)
                : c.title;
            return {
              ...c,
              title: nextTitle,
              updatedAt: now,
              messages: [...c.messages, userMsg, assistantMsg],
            };
          });
          return [...updated].sort((a, b) => b.updatedAt - a.updatedAt);
        });
      }

      setInput("");
      setAttachedImage(null);

      await streamResponse(
        targetChatId,
        displayPrompt,
        memoryEnabled ? historyForApi : [],
        assistantMsg.id,
        language,
        imageToSend ? { mimeType: imageToSend.mimeType, data: imageToSend.data } : null
      );
    },
    [
      activeChatId,
      attachedImage,
      chats,
      isListening,
      isStreaming,
      language,
      memoryEnabled,
      stopListening,
      stopSpeaking,
      streamResponse,
      t.defaultChatTitle,
      t.imageAttachedDefaultPrompt,
      t.imageChatTitle,
    ]
  );

  const handleRegenerateLast = useCallback(async () => {
    if (!activeChat || isStreaming) return;
    const msgs = activeChat.messages;
    if (msgs.length < 2) return;

    const lastIdx = msgs.length - 1;
    if (msgs[lastIdx].role !== "assistant") return;

    const lastUserIdx = lastIdx - 1;
    if (lastUserIdx < 0 || msgs[lastUserIdx].role !== "user") return;

    stopSpeaking();

    const lastUserMsg = msgs[lastUserIdx];
    const prompt = lastUserMsg.text;
    const historyForApi = msgs
      .slice(0, lastUserIdx)
      .filter((m) => !m.isError && (m.text.trim().length > 0 || Boolean(m.imageDataUrl)))
      .map((m) => ({ role: m.role, text: m.text, imageDataUrl: m.imageDataUrl }));

    let regenImage: { mimeType: string; data: string } | null = null;
    if (lastUserMsg.imageDataUrl) {
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(
        lastUserMsg.imageDataUrl
      );
      if (match) {
        regenImage = { mimeType: match[1], data: match[2] };
      }
    }

    const newAssistantId = createId();
    const now = Date.now();

    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== activeChat.id) return c;
        return {
          ...c,
          updatedAt: now,
          messages: [
            ...c.messages.slice(0, lastIdx),
            {
              id: newAssistantId,
              role: "assistant",
              text: "",
              createdAt: now,
            },
          ],
        };
      })
    );

    await streamResponse(
      activeChat.id,
      prompt,
      memoryEnabled ? historyForApi : [],
      newAssistantId,
      language,
      regenImage
    );
  }, [activeChat, isStreaming, language, memoryEnabled, stopSpeaking, streamResponse]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isStreaming) {
      stopGeneration();
      return;
    }
    if (canSend) {
      void sendMessage(input);
    } else if (voiceInputEnabled) {
      toggleVoiceInput();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && (input.trim() || attachedImage)) {
        void sendMessage(input);
      }
    }
  };

  const messages = activeChat?.messages ?? [];
  const lastAssistantIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return i;
    }
    return -1;
  }, [messages]);

  const canSend = Boolean(input.trim() || attachedImage);

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-[var(--bg)] text-[var(--ink)]">
      {/* Ambient Aura Glows & Galaxy Starfield */}
      <div className="aura-ambient-1" aria-hidden="true" />
      <div className="aura-ambient-2" aria-hidden="true" />
      <GalaxySky resolvedTheme={resolvedTheme} />

      {showIntro && (
        <IntroSplash appName={t.appName} onContinue={() => setShowIntro(false)} />
      )}

      {!showIntro && (
        <>
          <Sidebar
            chats={chats}
            activeChatId={activeChatId}
            t={t}
            isOpenMobile={isMobileSidebarOpen}
            isCollapsedDesktop={isDesktopSidebarCollapsed}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onSelectChat={handleSelectChat}
            onNewChat={handleNewChat}
            onDeleteChat={handleDeleteChat}
            onClearAllChats={handleClearAllChats}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          {/* Main Aura Workspace */}
          <div className="relative z-10 flex min-w-0 flex-1 flex-col aura-msg-in">
        {/* Centered Aura Orb Header with Circular Glass Tool Buttons */}
        <header className="relative flex shrink-0 flex-col items-center px-4 pt-3 pb-1.5">
          {/* Top-Left Sidebar Toggle */}
          <div className="absolute left-3.5 top-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label={t.openHistory}
              title={t.openHistory}
              className="grid h-10 w-10 place-items-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition-colors hover:border-[var(--h1)]/50 lg:hidden"
            >
              <Menu className="h-[17px] w-[17px]" />
            </button>

            <button
              type="button"
              onClick={() => setIsDesktopSidebarCollapsed((prev) => !prev)}
              aria-label={isDesktopSidebarCollapsed ? t.showSidebar : t.hideSidebar}
              title={isDesktopSidebarCollapsed ? t.showSidebar : t.hideSidebar}
              className="hidden lg:grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition-colors hover:border-[var(--h1)]/50"
            >
              <PanelLeft className="h-[17px] w-[17px]" />
            </button>
          </div>

          {/* Top-Right Aura Circular Tools: Theme, Settings, New Chat */}
          <div className="absolute right-3.5 top-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              aria-label={resolvedTheme === "dark" ? t.lightMode : t.darkMode}
              title={resolvedTheme === "dark" ? t.lightMode : t.darkMode}
              className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition-colors hover:border-[var(--h1)]/50"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-[17px] w-[17px]" />
              ) : (
                <Moon className="h-[17px] w-[17px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label={t.settings}
              title={t.settings}
              className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition-colors hover:border-[var(--h1)]/50"
            >
              <Settings className="h-[17px] w-[17px]" />
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              aria-label={t.newChat}
              title={t.newChat}
              className="grid h-9 w-9 sm:h-10 sm:w-10 place-items-center rounded-full border border-[var(--line)] bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition-colors hover:border-[var(--h1)]/50"
            >
              <Plus className="h-[18px] w-[18px]" />
            </button>
          </div>

          {/* Living Morphing Galaxy Orb */}
          <button
            type="button"
            onClick={handleNewChat}
            aria-label={t.newChat}
            className="mt-1 focus:outline-none"
          >
            <div
              className={`aura-orb h-[66px] w-[66px] sm:h-[78px] sm:w-[78px] ${
                isStreaming ? "think" : ""
              }`}
            >
              <i />
              <i />
            </div>
          </button>

          <strong className="mt-2 font-[family-name:var(--font-sans)] text-[18px] font-bold tracking-[0.02em] text-[var(--ink)]">
            {t.appName}
          </strong>
          <div
            aria-live="polite"
            className="mt-0.5 font-[family-name:var(--font-serif)] text-[13px] italic text-[var(--muted)] transition-opacity duration-300"
          >
            {isListening ? t.listeningLabel : moodLabel}
          </div>
        </header>

        {/* Scrollable Chat Stage with Soft Top Mask */}
        <main className="relative flex-1 overflow-hidden">
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="aura-chat-mask h-full overflow-y-auto scroll-smooth px-4 sm:px-6"
          >
            {messages.length === 0 ? (
              <div className="flex min-h-full items-center justify-center">
                <EmptyState
                  t={t}
                  onSelectPrompt={(prompt) => void sendMessage(prompt, null)}
                />
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5 py-5 sm:py-6">
                {messages.map((msg, idx) => (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    t={t}
                    isStreaming={
                      isStreaming && idx === messages.length - 1 && msg.role === "assistant"
                    }
                    isSpeaking={speakingMessageId === msg.id}
                    isLastAssistant={idx === lastAssistantIndex}
                    onToggleSpeak={handleToggleSpeak}
                    onRegenerate={handleRegenerateLast}
                    onRetry={handleRegenerateLast}
                  />
                ))}
              </div>
            )}
          </div>

          {showScrollBottom && (
            <button
              type="button"
              onClick={() => {
                shouldAutoScrollRef.current = true;
                scrollToBottom("smooth");
              }}
              aria-label={t.latestButton}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--panel)]/90 px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] shadow-lg backdrop-blur-md transition-transform active:scale-95"
            >
              <ArrowDown className="h-3.5 w-3.5 text-[var(--h2)]" />
              <span>{t.latestButton}</span>
            </button>
          )}
        </main>

        {/* Bottom Animated Gradient-Rimmed Aura Composer */}
        <footer className="shrink-0 px-3.5 pb-3 pt-1 pb-safe sm:px-6">
          <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[720px] space-y-2">
            {/* Inline voice/image notice */}
            {composerNotice && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--line)] bg-[var(--glass)] px-3.5 py-2 text-xs text-[var(--ink)] backdrop-blur-md">
                <span>{composerNotice}</span>
                <button
                  type="button"
                  onClick={() => setComposerNotice(null)}
                  aria-label={t.close}
                  className="rounded-full p-1 text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* Image Attachment Preview */}
            {attachedImage && (
              <div className="flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/90 p-2.5 backdrop-blur-md">
                <img
                  src={attachedImage.dataUrl}
                  alt={attachedImage.name || "Attached preview"}
                  className="h-12 w-12 shrink-0 rounded-xl border border-[var(--line)] object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-[var(--ink)]">
                    {attachedImage.name || t.imageChatTitle}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                    {t.imageAttachedDefaultPrompt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  aria-label={t.removeImageLabel}
                  title={t.removeImageLabel}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleImageFileChange(e)}
              className="hidden"
              aria-hidden="true"
            />

            <div className={`aura-bar ${canSend ? "has-content" : ""}`}>
              <div className="flex items-end gap-1 rounded-[29px] bg-[var(--panel)] p-1.5">
                {/* Attach Image / Photo */}
                <button
                  type="button"
                  disabled={isStreaming}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={t.attachImageLabel}
                  title={t.attachImageLabel}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)] disabled:opacity-40"
                >
                  <Paperclip className="h-[18px] w-[18px]" />
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={t.inputPlaceholder}
                  aria-label={t.inputAriaLabel}
                  className="max-h-[124px] min-h-[42px] flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] leading-snug text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
                />

                {/* Smart Aura Button: Stop when streaming, Send Arrow when text/image ready, Mic when empty */}
                {isStreaming ? (
                  <button
                    type="submit"
                    aria-label={t.stopLabel}
                    title={t.stopLabel}
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--glass)] text-[var(--ink)] transition-transform active:scale-95"
                  >
                    <Square className="h-4 w-4 fill-current" />
                  </button>
                ) : canSend || !voiceInputEnabled ? (
                  <button
                    type="submit"
                    disabled={!canSend}
                    aria-label={t.sendLabel}
                    title={t.sendLabel}
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-white transition-transform duration-200 active:scale-95 ${
                      canSend ? "-rotate-6 scale-105" : "opacity-35 cursor-not-allowed"
                    }`}
                    style={{
                      background: "linear-gradient(135deg, var(--h1), var(--h3))",
                    }}
                  >
                    <ArrowUp className="h-[18px] w-[18px] stroke-[2.25]" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    aria-label={isListening ? t.micStopLabel : t.micStartLabel}
                    title={isListening ? t.micStopLabel : t.micStartLabel}
                    aria-pressed={isListening}
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition-all active:scale-95 ${
                      isListening
                        ? "text-white scale-105"
                        : "bg-[var(--glass)] text-[var(--muted)] hover:text-[var(--ink)]"
                    }`}
                    style={
                      isListening
                        ? {
                            background: "linear-gradient(135deg, var(--h3), var(--h1))",
                          }
                        : undefined
                    }
                  >
                    {isListening ? (
                      <MicOff className="h-[18px] w-[18px]" />
                    ) : (
                      <Mic className="h-[18px] w-[18px]" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </form>
        </footer>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        theme={theme}
        language={language}
        fontSize={fontSize}
        autoVoice={autoVoice}
        voiceInputEnabled={voiceInputEnabled}
        customInstructions={customInstructions}
        responseStyle={responseStyle}
        memoryEnabled={memoryEnabled}
        musicEnabled={musicSettings.enabled}
        musicVolume={musicSettings.volume}
        chatCount={chats.length}
        t={t}
        onClose={() => setIsSettingsOpen(false)}
        onOpenHistory={() => {
          setIsMobileSidebarOpen(true);
          setIsDesktopSidebarCollapsed(false);
        }}
        onClearAllChats={handleClearAllChats}
        onChangeTheme={setTheme}
        onChangeLanguage={setLanguage}
        onChangeFontSize={setFontSize}
        onChangeAutoVoice={setAutoVoice}
        onChangeVoiceInputEnabled={setVoiceInputEnabled}
        onChangeCustomInstructions={setCustomInstructions}
        onChangeResponseStyle={setResponseStyle}
        onChangeMemoryEnabled={setMemoryEnabled}
        onChangeMusicEnabled={(enabled) =>
          setMusicSettings((prev) => ({ ...prev, enabled }))
        }
            onChangeMusicVolume={(volume) =>
              setMusicSettings((prev) => ({ ...prev, volume }))
            }
          />
        </>
      )}
    </div>
  );
}
