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
    <div className="flex h-full w-full flex-col border-r border-slate-200 bg-[#F3F5F8] dark:border-white/[0.1] dark:bg-[#050507]">
      {/* Sidebar header */}
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-6 w-6 shrink-0" />
          <span className="font-[family-name:var(--font-display)] text-base font-semibold tracking-tight text-slate-950 dark:text-white whitespace-nowrap">
            {t.appName}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t.closeHistory}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-black/[0.05] hover:text-slate-950 dark:text-[#9BA3B4] dark:hover:bg-white/[0.08] dark:hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary New Chat + Search */}
      <div className="shrink-0 space-y-2.5 border-b border-slate-200 p-3 dark:border-white/[0.07]">
        <button
          type="button"
          onClick={handleCreateNew}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#111318] px-4 py-2.5 text-sm font-semibold text-white transition-transform active:scale-[0.98] hover:bg-[#1E222B] dark:bg-[#E8B059] dark:text-black dark:hover:bg-[#F0BE6E] whitespace-nowrap"
        >
          <Plus className="h-4 w-4 stroke-[2.25]" />
          <span>{t.newChat}</span>
        </button>

        {chats.length > 0 && (
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-[#7C8598]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchPlaceholder}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B4690E] focus:outline-none dark:border-white/[0.1] dark:bg-black dark:text-[#EDF0F5] dark:placeholder:text-[#747D90] dark:focus:border-[#E8B059]/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t.cancel}
                className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:text-slate-950 dark:text-[#8D96A8] dark:hover:text-white"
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
            <MessageSquare className="mb-2.5 h-6 w-6 text-slate-400 dark:text-[#5B6375]" />
            <p className="text-sm font-medium text-slate-700 dark:text-[#C5CCD9]">
              {t.noChatsTitle}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-[#7E8799]">
              {t.noChatsBody}
            </p>
          </div>
        ) : groupedChats.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm text-slate-500 dark:text-[#9BA3B4]">{t.noMatchingChats}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {groupedChats.map((group) => (
              <div key={group.label}>
                <h2 className="px-2.5 pb-1.5 text-xs font-medium text-slate-500 dark:text-[#7C8598]">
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
                          className={`flex min-h-[48px] w-full flex-col justify-center rounded-xl px-3 py-2 pr-11 text-left transition-colors ${
                            isActive
                              ? "border border-slate-300 bg-white text-slate-950 shadow-2xs dark:border-white/[0.14] dark:bg-[#111317] dark:text-white dark:shadow-none"
                              : "border border-transparent text-slate-700 hover:bg-black/[0.04] dark:text-[#D4DAE4] dark:hover:bg-white/[0.05]"
                          }`}
                        >
                          <span className="truncate text-sm font-medium leading-snug">
                            {chat.title}
                          </span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-[#868FA1] tabular-nums">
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
                          className="absolute right-1 flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 opacity-100 transition-colors hover:bg-black/[0.06] hover:text-red-600 dark:text-[#7C8598] dark:hover:bg-white/[0.08] dark:hover:text-[#F27979] lg:opacity-0 lg:group-hover:opacity-100 focus-visible:opacity-100"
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
      <div className="shrink-0 space-y-2 border-t border-slate-200 p-3 pb-safe dark:border-white/[0.08]">
        <button
          type="button"
          onClick={handleSettings}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#0B0C0E] dark:text-[#E2E6EE] dark:hover:border-white/[0.2] dark:hover:bg-[#14161A]"
        >
          <span className="flex items-center gap-2">
            <Settings className="h-4 w-4 text-[#9A580A] dark:text-[#E8B059]" />
            <span>{t.settings}</span>
          </span>
          <span className="text-[11px] text-slate-500 dark:text-[#8E97A8]">
            {t.tabTerms}
          </span>
        </button>

        {chats.length > 0 && (
          !confirmClearAll ? (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-950 dark:border-white/[0.08] dark:bg-black dark:text-[#A8B1C2] dark:hover:border-white/[0.16] dark:hover:text-white"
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
                className="min-h-[44px] flex-1 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-700"
              >
                {t.confirmClear}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/[0.1] dark:bg-[#111317] dark:text-[#CBD3DF] dark:hover:bg-white/[0.06]"
              >
                {t.cancel}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent / collapsible sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ease-out overflow-hidden ${
          isCollapsedDesktop ? "w-0" : "w-72"
        }`}
        aria-label={t.openHistory}
      >
        <div className="h-full w-72">{sidebarContent}</div>
      </aside>

      {/* Mobile slide-over drawer */}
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
