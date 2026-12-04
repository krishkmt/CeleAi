import { useMemo, useState } from "react";
import { MessageSquare, Plus, Search, Settings, Trash2, X } from "lucide-react";
import type { TranslationBundle } from "../i18n/translations";
import type { ChatSession } from "../types/chat";
import { formatTime, groupChatsByDate } from "../utils/storage";
import { BrandMark } from "./BrandMark";

interface SidebarProps {
  chats: ChatSession[];
  activeChatId: string | null;
  t: TranslationBundle;
  isOpenMobile: boolean;
  isCollapsedDesktop: boolean;
  onCloseMobile: () => void;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onClearAllChats: () => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  chats,
  activeChatId,
  t,
  isOpenMobile,
  isCollapsedDesktop,
  onCloseMobile,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onClearAllChats,
  onOpenSettings,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const filteredChats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [chats, searchQuery]);

  const groupedChats = useMemo(() => groupChatsByDate(filteredChats, t), [filteredChats, t]);

  const handleSelect = (chatId: string) => {
    onSelectChat(chatId);
    onCloseMobile();
  };

  const handleCreateNew = () => {
    onNewChat();
    onCloseMobile();
  };

  const handleSettings = () => {
    onCloseMobile();
    onOpenSettings();
  };

  const sidebarContent = (
    <div className="flex h-full w-full flex-col border-r border-[var(--line)] bg-[var(--panel)]/95 backdrop-blur-xl">
      {/* Sidebar header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--line)] px-4">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-5 w-5" />
          <span className="text-sm font-bold tracking-[0.04em] text-[var(--ink)] whitespace-nowrap">
            {t.appName}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t.closeHistory}
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)] lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary New Chat + Search */}
      <div className="shrink-0 space-y-2.5 border-b border-[var(--line)] p-3">
        <button
          type="button"
          onClick={handleCreateNew}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white transition-transform active:scale-[0.98] whitespace-nowrap"
          style={{
            background: "linear-gradient(135deg, var(--h1), var(--h3))",
          }}
        >
          <Plus className="h-4 w-4 stroke-[2.25]" />
          <span>{t.newChat}</span>
        </button>

        {chats.length > 0 && (
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="min-h-[42px] w-full rounded-full border border-[var(--line)] bg-[var(--glass)] pl-9 pr-9 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--h1)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t.cancel}
                className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Chat History List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3">
        {chats.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <MessageSquare className="mb-2.5 h-6 w-6 text-[var(--muted)]" />
            <p className="text-sm font-medium text-[var(--ink)]">{t.noChatsTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{t.noChatsBody}</p>
          </div>
        ) : groupedChats.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-[var(--muted)]">{t.noMatchingChats}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedChats.map((group) => (
              <div key={group.label}>
                <h2 className="px-2.5 pb-1.5 text-xs font-medium text-[var(--muted)]">
                  {group.label}
                </h2>
                <ul className="space-y-1">
                  {group.items.map((chat) => {
                    const isActive = chat.id === activeChatId;
                    const msgCount = chat.messages.length;
                    return (
                      <li key={chat.id} className="group relative flex items-center">
                        <button
                          type="button"
                          onClick={() => handleSelect(chat.id)}
                          className={`flex min-h-[48px] w-full flex-col justify-center rounded-2xl px-3 py-2 pr-11 text-left transition-colors ${
                            isActive
                              ? "border border-[var(--line)] bg-[var(--glass)] text-[var(--ink)]"
                              : "border border-transparent text-[var(--ink)]/85 hover:bg-[var(--glass)]/60"
                          }`}
                        >
                          <span className="truncate text-sm font-medium leading-snug">
                            {chat.title}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--muted)] tabular-nums">
                            <span>
                              {msgCount} {msgCount === 1 ? t.msgSingular : t.msgPlural}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatTime(chat.updatedAt)}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChat(chat.id);
                          }}
                          aria-label={`${t.deleteChat}: ${chat.title}`}
                          title={t.deleteChat}
                          className="absolute right-1 flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] opacity-100 transition-colors hover:bg-[var(--glass)] hover:text-red-400 lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Settings & Clear History */}
      <div className="shrink-0 space-y-2 border-t border-[var(--line)] p-3 pb-safe">
        <button
          type="button"
          onClick={handleSettings}
          className="flex min-h-[44px] w-full items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--glass)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--h1)]/50"
        >
          <span className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-[var(--h2)]" />
            <span>{t.settings}</span>
          </span>
        </button>

        {chats.length > 0 &&
          (!confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-[var(--line)] bg-transparent px-3 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--glass)] hover:text-[var(--ink)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.clearHistory}</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllChats();
                  setConfirmClearAll(false);
                }}
                className="min-h-[42px] flex-1 rounded-2xl bg-red-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700"
              >
                {t.confirmClear}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="min-h-[42px] flex-1 rounded-2xl border border-[var(--line)] bg-[var(--glass)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:opacity-90"
              >
                {t.cancel}
              </button>
            </div>
          ))}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out overflow-hidden relative z-20 ${
          isCollapsedDesktop ? "w-0" : "w-72"
        }`}
        aria-label={t.openHistory}
      >
        <div className="h-full w-72">{sidebarContent}</div>
      </aside>

      {isOpenMobile && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t.openHistory}
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full w-[84vw] max-w-[320px] shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
