import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Minus,
  Pencil,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { t, td } from '../game/languages';
import { ChatMessage, Language } from '../game/types';

interface ChatPanelProps {
  variant: 'lobby' | 'room';
  lang: Language;
  messages: ChatMessage[];
  myPlayerId: string;
  disabled?: boolean;
  collapsed: boolean;
  unreadCount?: number;
  onToggleCollapse: () => void;
  onSendMessage: (text: string) => void;
  onDeleteMessage?: (messageId: string) => void;
  onEditMessage?: (messageId: string, text: string) => void;
}

function formatMsgTime(ts: number, lang: Language): string {
  try {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return td(`${hh}:${mm}`, lang);
  } catch {
    return '';
  }
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  variant,
  lang,
  messages,
  myPlayerId,
  disabled = false,
  collapsed,
  unreadCount = 0,
  onToggleCollapse,
  onSendMessage,
  onDeleteMessage,
  onEditMessage,
}) => {
  const [draft, setDraft] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!collapsed && listRef.current && !editingMsgId) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, collapsed, editingMsgId]);

  useEffect(() => {
    if (!editingMsgId) return;
    const target = messages.find((m) => m.id === editingMsgId);
    if (!target) {
      setEditingMsgId(null);
      setDraft('');
    }
  }, [editingMsgId, messages]);

  const startEdit = (msg: ChatMessage) => {
    if (disabled || msg.senderId !== myPlayerId) return;
    setEditingMsgId(msg.id);
    setDraft(msg.text);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const cancelEdit = () => {
    setEditingMsgId(null);
    setDraft('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const cleaned = draft.replace(/\s+/g, ' ').trim();
    if (!cleaned || disabled) return;

    if (editingMsgId) {
      const target = messages.find((m) => m.id === editingMsgId);
      if (target && cleaned !== target.text) {
        onEditMessage?.(editingMsgId, cleaned);
      }
      setEditingMsgId(null);
      setDraft('');
      return;
    }

    onSendMessage(cleaned);
    setDraft('');
  };

  const renderMessageList = (compact: boolean) => {
    if (messages.length === 0) {
      return (
        <div className="h-full flex items-center justify-center text-slate-400 font-medium text-center px-2">
          {t(lang, variant === 'lobby' ? 'lobbyChatEmpty' : 'matchChatEmpty')}
        </div>
      );
    }

    return messages.map((msg) => {
      const isMine = msg.senderId === myPlayerId;
      const isEditingThis = editingMsgId === msg.id;

      const mineColor =
        variant === 'lobby'
          ? 'bg-[#141B33] border border-[#FFB000]/70 text-[#FFFFFF]'
          : 'bg-[#141B33] border border-[#FFB000]/70 text-[#FFFFFF]';
      const peerColor =
        variant === 'lobby'
          ? 'bg-[#141B33] border border-[#2A3868] text-[#FFFFFF]'
          : 'bg-[#141B33] border border-[#7C3AED]/75 text-[#FFFFFF]';
      const senderColor =
        variant === 'lobby'
          ? isMine
            ? 'font-extrabold text-[#FFB000]'
            : 'font-extrabold text-[#FFFFFF]'
          : isMine
          ? 'font-extrabold text-[#FFB000]'
          : 'font-extrabold text-[#DDD6FE]';

      return (
        <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
          <div
            className={`max-w-[92%] rounded-lg ${compact ? 'px-2 py-1' : 'px-2.5 py-1.5'} ${
              isMine ? mineColor : peerColor
            } ${isEditingThis ? 'ring-2 ring-[#FFB000]' : ''}`}
          >
            <div className="flex items-center gap-1.5 text-[10px] mb-0.5">
              <span className={senderColor}>
                {isMine ? t(lang, 'you') : msg.senderName}
              </span>
              {variant === 'lobby' && msg.senderTag && (
                <span className="text-slate-400 font-mono-num">#{msg.senderTag}</span>
              )}
              <span className="text-slate-400 font-mono-num ml-auto inline-flex items-center gap-1">
                {msg.edited && (
                  <span className="text-slate-400 italic">({t(lang, 'editedLabel')})</span>
                )}
                <span>{formatMsgTime(msg.timestamp, lang)}</span>
              </span>
              {isMine && (onEditMessage || onDeleteMessage) && (
                <span className="inline-flex items-center gap-0.5 ml-1">
                  {onEditMessage && (
                    <button
                      type="button"
                      disabled={disabled}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEdit(msg);
                      }}
                      aria-label={t(lang, 'editMessage')}
                      title={t(lang, 'editMessage')}
                      className="touch-manipulation min-w-[26px] min-h-[26px] flex items-center justify-center rounded-md text-slate-300 hover:text-[#0B1021] hover:bg-[#FFB000] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  )}
                  {onDeleteMessage && (
                    <button
                      type="button"
                      disabled={disabled}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (editingMsgId === msg.id) cancelEdit();
                        onDeleteMessage(msg.id);
                      }}
                      aria-label={t(lang, 'deleteMessage')}
                      title={t(lang, 'deleteMessage')}
                      className="touch-manipulation min-w-[26px] min-h-[26px] flex items-center justify-center rounded-md text-slate-300 hover:text-rose-200 hover:bg-rose-600/40 disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </span>
              )}
            </div>
            <p className="break-words leading-snug font-medium text-[#FFFFFF]">{msg.text}</p>
          </div>
        </div>
      );
    });
  };

  if (variant === 'lobby') {
    return (
      <div className="bg-[#141B33] border border-[#2A3868] rounded-xl overflow-hidden text-[#FFFFFF]">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left bg-[#141B33] hover:bg-[#1C2647] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare className="w-4 h-4 text-[#FFB000] shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold text-[#FFFFFF]">
              {t(lang, 'lobbyTextChat')}
            </span>
            {unreadCount > 0 && collapsed && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono-num font-extrabold bg-[#FFB000] text-[#0B1021] rounded-md">
                {td(unreadCount, lang)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <span className="font-mono-num">{td(messages.length, lang)}</span>
            {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </div>
        </button>

        {!collapsed && (
          <div className="border-t border-[#2A3868] p-3 space-y-2.5 bg-[#141B33]">
            <div
              ref={listRef}
              className="h-40 overflow-y-auto space-y-1.5 pr-1 text-xs bg-[#0B1021] border border-[#2A3868] rounded-lg p-2.5"
            >
              {renderMessageList(false)}
            </div>

            {editingMsgId && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-[#0B1021] border border-[#FFB000] text-[11px] text-[#FFB000]">
                <span className="inline-flex items-center gap-1.5 font-extrabold truncate">
                  <Pencil className="w-3 h-3 shrink-0" />
                  <span>{t(lang, 'editingMessageHint')}</span>
                </span>
                <button
                  type="button"
                  onClick={cancelEdit}
                  aria-label={t(lang, 'cancel')}
                  className="touch-manipulation px-1.5 py-0.5 rounded bg-[#141B33] hover:bg-[#1C2647] text-[#FFFFFF] inline-flex items-center gap-1 text-[11px] font-bold cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>{t(lang, 'cancel')}</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-2">
              <div className="relative flex-1 min-w-0">
                <input
                  ref={inputRef}
                  type="text"
                  value={draft}
                  disabled={disabled}
                  maxLength={220}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Escape') {
                      if (editingMsgId) {
                        cancelEdit();
                      } else {
                        inputRef.current?.blur();
                      }
                    }
                  }}
                  placeholder={t(lang, 'typeLobbyMessage')}
                  aria-label={t(lang, 'lobbyTextChat')}
                  className={`w-full min-h-[42px] pl-3 ${
                    draft ? 'pr-9' : 'pr-3'
                  } bg-[#0B1021] border rounded-xl text-xs sm:text-sm font-semibold text-[#FFFFFF] placeholder:text-slate-400 outline-none disabled:opacity-50 ${
                    editingMsgId
                      ? 'border-[#FFB000]'
                      : 'border-[#2A3868] focus:border-[#FFB000]'
                  }`}
                />
                {draft.length > 0 && !disabled && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraft('');
                      inputRef.current?.focus();
                    }}
                    aria-label={t(lang, 'clearInput')}
                    title={t(lang, 'clearInput')}
                    className="touch-manipulation absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-[#FFFFFF] hover:bg-[#1C2647] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                disabled={disabled || !draft.trim()}
                className="touch-manipulation min-h-[42px] px-3.5 active:scale-95 border border-[#FFCA28] bg-[#FFB000] hover:bg-[#FFC425] disabled:bg-[#0B1021] disabled:text-slate-500 disabled:border-[#2A3868] text-[#0B1021] text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shrink-0"
              >
                {editingMsgId ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                <span>{t(lang, editingMsgId ? 'saveEdit' : 'send')}</span>
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  // In-Match Room Chat Drawer (compact, pointer-events-auto, unobstructed)
  if (collapsed) {
    return null;
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="pointer-events-auto w-[min(92vw,344px)] bg-[#141B33]/95 border-2 border-[#2A3868] rounded-xl shadow-2xl overflow-hidden text-[#FFFFFF]"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-[#2A3868] bg-[#0B1021]">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FFFFFF]">
          <MessageSquare className="w-3.5 h-3.5 text-[#FFB000]" />
          <span>{t(lang, 'matchChat')}</span>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={t(lang, 'close')}
          title={t(lang, 'close')}
          className="touch-manipulation min-h-[30px] min-w-[30px] flex items-center justify-center rounded-lg bg-[#141B33] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
      </div>

      <div
        ref={listRef}
        className="h-36 sm:h-40 overflow-y-auto px-2.5 py-2 space-y-1.5 text-xs bg-[#0B1021]"
      >
        {renderMessageList(true)}
      </div>

      {editingMsgId && (
        <div className="flex items-center justify-between gap-2 px-2.5 py-1 border-t border-[#FFB000]/40 bg-[#141B33] text-[11px] text-[#FFB000]">
          <span className="inline-flex items-center gap-1 font-extrabold truncate">
            <Pencil className="w-3 h-3 shrink-0" />
            <span>{t(lang, 'editingMessageHint')}</span>
          </span>
          <button
            type="button"
            onClick={cancelEdit}
            aria-label={t(lang, 'cancel')}
            className="touch-manipulation px-1.5 py-0.5 rounded bg-[#0B1021] hover:bg-[#1C2647] text-[#FFFFFF] inline-flex items-center gap-1 text-[10px] font-bold cursor-pointer"
          >
            <X className="w-3 h-3" />
            <span>{t(lang, 'cancel')}</span>
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-1.5 p-2 border-t border-[#2A3868] bg-[#141B33]">
        <div className="relative flex-1 min-w-0">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            disabled={disabled}
            maxLength={220}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') {
                if (editingMsgId) {
                  cancelEdit();
                } else {
                  inputRef.current?.blur();
                  onToggleCollapse();
                }
              }
            }}
            placeholder={t(lang, 'typeMessage')}
            aria-label={t(lang, 'matchChat')}
            className={`w-full min-h-[38px] pl-2.5 ${
              draft ? 'pr-8' : 'pr-2.5'
            } bg-[#0B1021] border rounded-lg text-xs font-semibold text-[#FFFFFF] placeholder:text-slate-400 outline-none ${
              editingMsgId
                ? 'border-[#FFB000]'
                : 'border-[#2A3868] focus:border-[#FFB000]'
            }`}
          />
          {draft.length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => {
                setDraft('');
                inputRef.current?.focus();
              }}
              aria-label={t(lang, 'clearInput')}
              title={t(lang, 'clearInput')}
              className="touch-manipulation absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md text-slate-400 hover:text-[#FFFFFF] hover:bg-[#1C2647] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={disabled || !draft.trim()}
          aria-label={t(lang, editingMsgId ? 'saveEdit' : 'send')}
          className="touch-manipulation min-h-[38px] px-3 active:scale-95 border border-[#FFCA28] bg-[#FFB000] hover:bg-[#FFC425] disabled:bg-[#0B1021] disabled:text-slate-500 disabled:border-[#2A3868] text-[#0B1021] text-xs font-extrabold rounded-lg inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed shrink-0"
        >
          {editingMsgId ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
        </button>
      </form>
    </div>
  );
};
