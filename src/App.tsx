import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Menu,
  Mic,
  MicOff,
  PanelLeft,
  Plus,
  Settings,
  Square,
  X,
} from "lucide-react";
import { BrandMark } from "./components/BrandMark";
import { EmptyState } from "./components/EmptyState";
import { MessageItem } from "./components/MessageItem";
import { SettingsModal } from "./components/SettingsModal";
import { Sidebar } from "./components/Sidebar";
import { TRANSLATIONS } from "./i18n/translations";
import type {
  AppLanguage,
  ChatSession,
  ImageAttachment,
  Message,
  ThemeMode,
} from "./types/chat";
import {
  cleanMarkdownForSpeech,
  getRecognitionLangCode,
  getSpeechLangCode,
  processImageFile,
} from "./utils/mediaAndSpeech";
import {
  getClientGeminiApiKey,
  streamGeminiClientFallback,
} from "./utils/geminiFallback";
import {
  buildChatTitle,
  createId,
  loadActiveChatId,
  loadAutoVoice,
  loadChats,
  loadLanguage,
  loadTheme,
  saveActiveChatId,
  saveAutoVoice,
  saveChats,
  saveLanguage,
  saveTheme,
} from "./utils/storage";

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

const CLIENT_TIMEOUT_MS = 50000;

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
  const [language, setLanguage] = useState<AppLanguage>(() => loadLanguage());
  const [autoVoice, setAutoVoice] = useState<boolean>(() => loadAutoVoice());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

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

  useEffect(() => {
    saveChats(chats);
  }, [chats]);

  useEffect(() => {
    saveActiveChatId(activeChatId);
  }, [activeChatId]);

  useEffect(() => {
    saveTheme(theme);
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    saveLanguage(language);
  }, [language]);

  useEffect(() => {
    saveAutoVoice(autoVoice);
  }, [autoVoice]);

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
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 144)}px`;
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
  }, [input, isListening, language, stopListening, stopSpeaking, t.micPermissionError, t.micUnsupportedError]);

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
        let accumulated = "";
        let shouldUseClientFallback = false;
        let serverErrorMessage: string | null = null;

        try {
          const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: prompt,
              history: historyForApi,
              language: targetLanguage,
              image: imagePayload ?? null,
            }),
            signal: controller.signal,
          });

          const contentType = response.headers.get("content-type") || "";

          if (!response.ok) {
            let errMsg = localized.genericFetchError;
            try {
              const data = await response.json();
              if (typeof data?.error === "string") errMsg = data.error;
            } catch {
              // Keep default message
            }
            if (
              (response.status === 404 ||
                response.status === 405 ||
                response.status === 500) &&
              Boolean(getClientGeminiApiKey())
            ) {
              shouldUseClientFallback = true;
              serverErrorMessage = errMsg;
            } else {
              throw new Error(errMsg);
            }
          } else if (!contentType.includes("text/event-stream") || !response.body) {
            if (getClientGeminiApiKey()) {
              shouldUseClientFallback = true;
            } else {
              throw new Error(localized.noStreamError);
            }
          } else {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";

            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });

              const lines = buffer.split("\n");
              buffer = lines.pop() ?? "";

              for (const rawLine of lines) {
                const line = rawLine.trim();
                if (!line.startsWith("data:")) continue;
                const jsonStr = line.slice(5).trim();
                if (!jsonStr) continue;

                try {
                  const payload = JSON.parse(jsonStr) as {
                    text?: string;
                    done?: boolean;
                    error?: string;
                  };

                  if (payload.error) {
                    throw new Error(payload.error);
                  }

                  if (payload.text) {
                    accumulated += payload.text;
                    const snapshot = accumulated;
                    setChats((prev) =>
                      prev.map((c) => {
                        if (c.id !== targetChatId) return c;
                        return {
                          ...c,
                          updatedAt: Date.now(),
                          messages: c.messages.map((m) =>
                            m.id === assistantMessageId ? { ...m, text: snapshot } : m
                          ),
                        };
                      })
                    );
                  }
                } catch (parseErr) {
                  if (parseErr instanceof Error && !jsonStr.startsWith("{")) {
                    continue;
                  }
                  if (
                    parseErr instanceof Error &&
                    parseErr.message !== "Unexpected end of JSON input"
                  ) {
                    throw parseErr;
                  }
                }
              }
            }
          }
        } catch (fetchErr) {
          if (fetchErr instanceof DOMException && fetchErr.name === "AbortError") {
            throw fetchErr;
          }
          if (getClientGeminiApiKey()) {
            shouldUseClientFallback = true;
            serverErrorMessage =
              fetchErr instanceof Error ? fetchErr.message : localized.genericFetchError;
          } else {
            throw fetchErr;
          }
        }

        if (shouldUseClientFallback) {
          try {
            accumulated = await streamGeminiClientFallback({
              prompt,
              history: historyForApi,
              language: targetLanguage,
              image: imagePayload ?? null,
              signal: controller.signal,
              onChunk: (snapshot) => {
                setChats((prev) =>
                  prev.map((c) => {
                    if (c.id !== targetChatId) return c;
                    return {
                      ...c,
                      updatedAt: Date.now(),
                      messages: c.messages.map((m) =>
                        m.id === assistantMessageId ? { ...m, text: snapshot } : m
                      ),
                    };
                  })
                );
              },
            });
          } catch (fallbackErr) {
            if (fallbackErr instanceof DOMException && fallbackErr.name === "AbortError") {
              throw fallbackErr;
            }
            const msg =
              fallbackErr instanceof Error
                ? fallbackErr.message
                : serverErrorMessage || localized.genericFetchError;
            throw new Error(msg);
          }
        }

        if (!accumulated.trim()) {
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
        } else if (autoVoice) {
          speakMessage(assistantMessageId, accumulated, targetLanguage);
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
            : err instanceof Error
              ? err.message
              : localized.networkError;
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
    [autoVoice, speakMessage]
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
      let historyForApi: Array<{ role: "user" | "assistant"; text: string; imageDataUrl?: string }> = [];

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
        historyForApi,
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
      historyForApi,
      newAssistantId,
      language,
      regenImage
    );
  }, [activeChat, isStreaming, language, stopSpeaking, streamResponse]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isStreaming) {
      stopGeneration();
      return;
    }
    void sendMessage(input);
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
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#F8F9FB] text-[#111318] dark:bg-black dark:text-[#F3F4F6]">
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

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact 56px Top App Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-[#F8F9FB]/90 px-3 sm:px-5 backdrop-blur-md dark:border-white/[0.09] dark:bg-black/90">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer toggle */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label={t.openHistory}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-black/[0.05] hover:text-slate-950 dark:text-[#B4BCCB] dark:hover:bg-white/[0.08] dark:hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop sidebar collapse toggle */}
            <button
              type="button"
              onClick={() => setIsDesktopSidebarCollapsed((prev) => !prev)}
              aria-label={isDesktopSidebarCollapsed ? t.showSidebar : t.hideSidebar}
              className="hidden lg:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-black/[0.05] hover:text-slate-950 dark:text-[#9DA6B8] dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <PanelLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              className={`items-center gap-2.5 rounded-lg px-1 py-1 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B4690E] dark:focus-visible:outline-[#E8B059] ${
                isDesktopSidebarCollapsed ? "flex" : "flex lg:hidden"
              }`}
            >
              <BrandMark className="h-6 w-6 shrink-0" />
              <span className="font-[family-name:var(--font-display)] text-[17px] font-semibold tracking-tight text-slate-950 dark:text-white">
                {t.appName}
              </span>
            </button>
          </div>

          {/* Center active chat title on desktop */}
          {activeChat && (
            <div className="hidden md:block min-w-0 max-w-md truncate text-center text-sm font-medium text-slate-600 dark:text-[#9DA6B8]">
              {activeChat.title}
            </div>
          )}

          {/* Right Actions: Settings + New Chat */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label={t.settings}
              title={t.settings}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 dark:border-white/[0.12] dark:bg-[#0B0C0E] dark:text-[#D5DBE5] dark:hover:border-white/[0.22] dark:hover:bg-[#14161A] dark:hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 transition-colors hover:border-[#B4690E]/50 hover:bg-slate-50 dark:border-white/[0.12] dark:bg-[#0B0C0E] dark:text-[#F1F3F6] dark:hover:border-[#E8B059]/50 dark:hover:bg-[#14161A] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
              <span>{t.newChat}</span>
            </button>
          </div>
        </header>

        {/* Scrollable Chat Stage */}
        <main className="relative flex-1 overflow-hidden">
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="h-full overflow-y-auto scroll-smooth px-3 sm:px-6"
          >
            {messages.length === 0 ? (
              <div className="flex min-h-full items-center justify-center">
                <EmptyState
                  t={t}
                  onSelectPrompt={(prompt) => void sendMessage(prompt, null)}
                />
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 py-5 sm:py-7">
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
              className="absolute bottom-3 left-1/2 -translate-x-1/2 flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white/95 px-3.5 py-1.5 text-xs font-medium text-slate-900 shadow-lg backdrop-blur-md transition-transform hover:bg-slate-100 active:scale-95 dark:border-white/[0.16] dark:bg-[#0D0E12]/95 dark:text-[#E5E9F0] dark:hover:bg-[#16181F]"
            >
              <ArrowDown className="h-3.5 w-3.5 text-[#9A580A] dark:text-[#E8B059]" />
              <span>{t.latestButton}</span>
            </button>
          )}
        </main>

        {/* Bottom Thumb-Zone Composer */}
        <footer className="shrink-0 border-t border-slate-200 bg-[#F8F9FB]/95 px-3 pt-2.5 pb-safe sm:px-6 sm:pt-3 dark:border-white/[0.09] dark:bg-black/95">
          <form onSubmit={handleSubmit} className="mx-auto w-full max-w-3xl space-y-2">
            {/* Inline voice/image status notice */}
            {(composerNotice || isListening) && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-white/[0.1] dark:bg-[#0B0C0E] dark:text-[#D5DBE5]">
                <span>{isListening ? t.listeningLabel : composerNotice}</span>
                {composerNotice && !isListening && (
                  <button
                    type="button"
                    onClick={() => setComposerNotice(null)}
                    aria-label={t.close}
                    className="rounded-md p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Image Preview Bar before sending */}
            {attachedImage && (
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2.5 dark:border-white/[0.12] dark:bg-[#0B0C0E]">
                <img
                  src={attachedImage.dataUrl}
                  alt={attachedImage.name || "Attached preview"}
                  className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-white/[0.1]"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-slate-900 dark:text-white">
                    {attachedImage.name || t.imageChatTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#8E97A8]">
                    {t.imageAttachedDefaultPrompt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  aria-label={t.removeImageLabel}
                  title={t.removeImageLabel}
                  className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-[#9AA3B2] dark:hover:bg-white/[0.08] dark:hover:text-white"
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

            <div className="flex items-end gap-1.5 rounded-2xl border border-slate-300 bg-white p-1.5 shadow-2xs transition-colors focus-within:border-[#B4690E] dark:border-white/[0.14] dark:bg-[#0B0C0E] dark:shadow-none dark:focus-within:border-[#E8B059]/70">
              {/* Image Upload / Camera Button */}
              <button
                type="button"
                disabled={isStreaming}
                onClick={() => fileInputRef.current?.click()}
                aria-label={t.attachImageLabel}
                title={t.attachImageLabel}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 disabled:opacity-40 dark:text-[#A3ACB9] dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <ImagePlus className="h-5 w-5" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t.inputPlaceholder}
                aria-label={t.inputAriaLabel}
                className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[15.5px] leading-snug text-slate-950 placeholder:text-slate-400 focus:outline-none dark:text-white dark:placeholder:text-[#788296]"
              />

              {/* Voice Input Microphone Button */}
              <button
                type="button"
                disabled={isStreaming}
                onClick={toggleVoiceInput}
                aria-label={isListening ? t.micStopLabel : t.micStartLabel}
                title={isListening ? t.micStopLabel : t.micStartLabel}
                aria-pressed={isListening}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 ${
                  isListening
                    ? "bg-[#B4690E]/15 text-[#9A580A] dark:bg-[#E8B059]/20 dark:text-[#E8B059]"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-[#A3ACB9] dark:hover:bg-white/[0.08] dark:hover:text-white"
                }`}
              >
                {isListening ? (
                  <MicOff className="h-5 w-5" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>

              {isStreaming ? (
                <button
                  type="submit"
                  aria-label={t.stopLabel}
                  title={t.stopLabel}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-900 transition-colors hover:bg-slate-300 active:scale-95 dark:bg-[#1C1F26] dark:text-white dark:hover:bg-[#282C36]"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label={t.sendLabel}
                  title={t.sendLabel}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 ${
                    canSend
                      ? "bg-[#111318] text-white hover:bg-[#1E222B] dark:bg-[#E8B059] dark:text-black dark:hover:bg-[#F0BE6E]"
                      : "bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-[#16181D] dark:text-[#5F687B]"
                  }`}
                >
                  <ArrowUp className="h-5 w-5 stroke-[2.25]" />
                </button>
              )}
            </div>

            <p className="hidden sm:block text-center text-[11px] text-slate-500 dark:text-[#6F788B]">
              {t.composerHint}
            </p>
          </form>
        </footer>
      </div>

      <SettingsModal
        isOpen={isSettingsOpen}
        theme={theme}
        language={language}
        autoVoice={autoVoice}
        t={t}
        onClose={() => setIsSettingsOpen(false)}
        onChangeTheme={setTheme}
        onChangeLanguage={setLanguage}
        onChangeAutoVoice={setAutoVoice}
      />
    </div>
  );
}
