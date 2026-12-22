import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Globe,
  Link2,
  LogIn,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Send,
  Swords,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ChatPanel } from './ChatPanel';
import { EmoteBar } from './EmoteBar';
import { parseLocalizedInt, toBnDigits } from '../game/format';
import { t, td } from '../game/languages';
import { PlayerProfile } from '../game/multiplayer';
import {
  ChatMessage,
  ConnectionStatus,
  EmoteId,
  Language,
  OnlineEmoteEvent,
  OnlinePlayer,
} from '../game/types';

interface OnlineBattleModalProps {
  lang: Language;
  profile: PlayerProfile;
  connectionStatus: ConnectionStatus;
  players: OnlinePlayer[];
  invitedTargets: Record<string, boolean>;
  activeRoomCode: string | null;
  activeRoomExpiresAt?: number | null;
  activeRoomSeriesMatches?: number;
  matchCount: number;
  initialJoinCode?: string;
  notice: string | null;
  lobbyMessages: ChatMessage[];
  latestLobbyEmote?: OnlineEmoteEvent | null;
  onSaveName: (name: string) => void;
  onChangeMatchCount: (count: number) => void;
  onInvitePlayer: (targetId: string) => void;
  onCreateRoom: () => void;
  onCancelRoom: () => void;
  onJoinRoomCode: (codeOrUrl: string) => void;
  onSendLobbyMessage: (text: string) => void;
  onDeleteLobbyMessage?: (messageId: string) => void;
  onEditLobbyMessage?: (messageId: string, text: string) => void;
  onSendLobbyEmote: (emoteId: EmoteId) => void;
  onRefreshPlayers: (query?: string) => void;
  onClose: () => void;
}

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  lang,
  profile,
  connectionStatus,
  players,
  invitedTargets,
  activeRoomCode,
  activeRoomExpiresAt = null,
  activeRoomSeriesMatches,
  matchCount,
  initialJoinCode = '',
  notice,
  lobbyMessages,
  latestLobbyEmote = null,
  onSaveName,
  onChangeMatchCount,
  onInvitePlayer,
  onCreateRoom,
  onCancelRoom,
  onJoinRoomCode,
  onSendLobbyMessage,
  onDeleteLobbyMessage,
  onEditLobbyMessage,
  onSendLobbyEmote,
  onRefreshPlayers,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(profile.name);
  const [searchQuery, setSearchQuery] = useState('');
  const [joinCodeInput, setJoinCodeInput] = useState(initialJoinCode);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCodeInput(initialJoinCode);
    }
  }, [initialJoinCode]);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [copiedRoomCode, setCopiedRoomCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [chatCollapsed, setChatCollapsed] = useState(false);
  const [seenChatCount, setSeenChatCount] = useState(lobbyMessages.length);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [matchCountInput, setMatchCountInput] = useState<string>(() =>
    lang === 'bn' ? toBnDigits(matchCount) : String(matchCount)
  );
  const latestMatchCountRef = useRef(matchCount);
  latestMatchCountRef.current = matchCount;

  useEffect(() => {
    setMatchCountInput(lang === 'bn' ? toBnDigits(matchCount) : String(matchCount));
  }, [matchCount, lang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const applyMatchCount = (nextRaw: number) => {
    const clamped = Math.max(1, Math.min(999, Math.floor(nextRaw)));
    latestMatchCountRef.current = clamped;
    onChangeMatchCount(clamped);
    setMatchCountInput(lang === 'bn' ? toBnDigits(clamped) : String(clamped));
  };

  useEffect(() => {
    if (!activeRoomCode || !activeRoomExpiresAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeRoomCode, activeRoomExpiresAt]);

  useEffect(() => {
    setNameInput(profile.name);
  }, [profile.name]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onRefreshPlayers(searchQuery);
    }, searchQuery ? 280 : 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery]);

  useEffect(() => {
    if (!chatCollapsed) {
      setSeenChatCount(lobbyMessages.length);
    } else {
      setSeenChatCount((prev) => Math.min(prev, lobbyMessages.length));
    }
  }, [chatCollapsed, lobbyMessages.length]);

  const unreadLobbyCount = chatCollapsed
    ? Math.max(0, lobbyMessages.length - seenChatCount)
    : 0;

  const otherPlayers = useMemo(
    () => players.filter((p) => p.playerId !== profile.playerId),
    [players, profile.playerId]
  );

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return otherPlayers;
    const cleanQ = q.replace(/^#+/, '').trim();
    return otherPlayers.filter((p) => {
      const nameLow = p.name.toLowerCase();
      const tagLow = p.tag.toLowerCase();
      const idLow = p.playerId.toLowerCase();
      return (
        nameLow.includes(q) ||
        (cleanQ.length > 0 && tagLow.includes(cleanQ)) ||
        `#${tagLow}`.includes(q) ||
        `${nameLow}#${tagLow}`.includes(q) ||
        (cleanQ.length > 0 && idLow.includes(cleanQ))
      );
    });
  }, [otherPlayers, searchQuery]);

  const inviteUrl = activeRoomCode
    ? `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(activeRoomCode)}`
    : '';

  const roomRemainingMs = activeRoomExpiresAt ? Math.max(0, activeRoomExpiresAt - nowMs) : 3_600_000;
  const roomRemainingSec = Math.max(0, Math.ceil(roomRemainingMs / 1000));
  const roomMins = Math.floor(roomRemainingSec / 60);
  const roomSecs = roomRemainingSec % 60;
  const rawTimeLabel = `${String(roomMins).padStart(2, '0')}:${String(roomSecs).padStart(2, '0')}`;
  const formattedRoomTime = lang === 'bn' ? toBnDigits(rawTimeLabel) : rawTimeLabel;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 2) return;
    onSaveName(cleaned);
    setNameInput(cleaned);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleCopyTag = async () => {
    const handle = profile.tag ? `${profile.name}#${profile.tag}` : profile.name;
    try {
      await navigator.clipboard.writeText(handle);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  const handleCopyCode = async () => {
    if (!activeRoomCode) return;
    try {
      await navigator.clipboard.writeText(activeRoomCode);
      setCopiedRoomCode(true);
      window.setTimeout(() => setCopiedRoomCode(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleCopyInviteLink = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedInviteLink(true);
      window.setTimeout(() => setCopiedInviteLink(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    onJoinRoomCode(joinCodeInput.trim());
  };

  const statusText =
    connectionStatus === 'connected'
      ? t(lang, 'connected')
      : connectionStatus === 'connecting'
      ? t(lang, 'connecting')
      : connectionStatus === 'reconnecting'
      ? t(lang, 'reconnecting')
      : t(lang, 'disconnected');

  const statusColor =
    connectionStatus === 'connected'
      ? 'text-emerald-400'
      : connectionStatus === 'disconnected'
      ? 'text-rose-400'
      : 'text-[#FFB000]';

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto"
    >
      <div className="animate-modal-in w-full max-w-5xl max-h-[94dvh] flex flex-col bg-[#0B1021] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden my-auto text-[#FFFFFF]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#2A3868] bg-[#141B33]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#7C3AED] border border-[#8B5CF6]/70 text-[#FFFFFF] flex items-center justify-center shrink-0 shadow-xs">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF] truncate">
                {t(lang, 'onlineFriendBattle')}
              </h2>
              <div className="flex items-center gap-2 text-xs mt-0.5">
                {connectionStatus === 'connected' ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
                )}
                <span className={`font-bold ${statusColor}`}>{statusText}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-100 font-bold font-mono-num">
                  {t(lang, 'onlineCountLabel', { count: td(players.length, lang) })}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="touch-manipulation min-h-[44px] min-w-[44px] w-10 h-10 flex items-center justify-center rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* My Player Profile */}
          <div className="bg-[#141B33] border border-[#2A3868] rounded-xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-extrabold text-[#FFFFFF]">
                {t(lang, 'yourPlayerProfile')}
              </span>
              {profile.tag && (
                <button
                  type="button"
                  onClick={handleCopyTag}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1021] border border-[#2A3868] text-xs font-mono-num font-bold text-[#FFB000] hover:bg-[#1C2647] cursor-pointer"
                >
                  <span>
                    {profile.name}#{profile.tag}
                  </span>
                  {copiedId ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>

            <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={22}
                placeholder={t(lang, 'enterDisplayName')}
                className="flex-1 min-h-[44px] px-3.5 bg-[#0B1021] border border-[#2A3868] focus:border-[#FFB000] rounded-xl text-sm font-semibold text-[#FFFFFF] placeholder:text-slate-400 outline-none"
              />
              <button
                type="submit"
                className="touch-manipulation min-h-[44px] px-4 py-2 bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 border border-[#FFCA28] text-[#0B1021] text-sm font-extrabold rounded-xl transition-all whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                {savedToast ? (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>{t(lang, 'saved')}</span>
                  </>
                ) : (
                  <span>{t(lang, 'saveName')}</span>
                )}
              </button>
            </form>
          </div>

          {notice && (
            <div className="px-4 py-2.5 bg-[#141B33] border border-[#FFB000] rounded-xl text-xs sm:text-sm font-bold text-[#FFB000]">
              {notice}
            </div>
          )}

          {/* Match Count / Series Selector */}
          <div className="bg-[#141B33] border border-[#7C3AED]/70 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#FFB000] text-[#0B1021] flex items-center justify-center shrink-0">
                  <Swords className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#FFFFFF]">
                    {t(lang, 'onlineMatchCountTitle')}
                  </h3>
                  <p className="text-xs font-semibold text-slate-100">
                    {t(lang, 'onlineMatchCountHint')}
                  </p>
                </div>
              </div>
              <div className="px-2.5 py-1 rounded-lg bg-[#0B1021] border border-[#FFB000]/70 font-mono-num text-xs font-extrabold text-[#FFB000]">
                {matchCount === 1
                  ? t(lang, 'matchSingleUnit')
                  : t(lang, 'matchesUnit', { n: td(matchCount, lang) })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[5, 10, 30, 40].map((preset) => {
                const active = matchCount === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChangeMatchCount(preset)}
                    className={`touch-manipulation min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-extrabold font-mono-num transition-all cursor-pointer active:scale-95 ${
                      active
                        ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-sm'
                        : 'bg-[#0B1021] hover:bg-[#1C2647] border-[#2A3868] text-[#FFFFFF]'
                    }`}
                  >
                    {t(lang, 'matchesUnit', { n: td(preset, lang) })}
                  </button>
                );
              })}

              <div className="flex items-center gap-1 ml-auto bg-[#0B1021] border border-[#2A3868] rounded-xl p-1">
                <button
                  type="button"
                  aria-label={t(lang, 'decreaseMatchCountLabel')}
                  disabled={matchCount <= 1}
                  onClick={() => applyMatchCount(latestMatchCountRef.current - 1)}
                  className="touch-manipulation active:scale-95 w-9 h-9 rounded-lg flex items-center justify-center bg-[#141B33] hover:bg-[#1C2647] disabled:opacity-40 disabled:active:scale-100 text-[#FFFFFF] cursor-pointer disabled:cursor-not-allowed transition-all"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  value={matchCountInput}
                  aria-label={t(lang, 'onlineMatchCountTitle')}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setMatchCountInput(raw);
                    const parsed = parseLocalizedInt(raw);
                    if (Number.isFinite(parsed) && parsed >= 1) {
                      const clamped = Math.min(999, Math.floor(parsed));
                      latestMatchCountRef.current = clamped;
                      onChangeMatchCount(clamped);
                    }
                  }}
                  onBlur={() => {
                    const parsed = parseLocalizedInt(matchCountInput);
                    const clamped =
                      Number.isFinite(parsed) && parsed >= 1
                        ? Math.min(999, Math.floor(parsed))
                        : latestMatchCountRef.current;
                    applyMatchCount(clamped);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      (e.currentTarget as HTMLInputElement).blur();
                    }
                  }}
                  className="w-12 text-center bg-transparent text-sm font-mono-num font-extrabold text-[#FFB000] outline-none"
                />
                <button
                  type="button"
                  aria-label={t(lang, 'increaseMatchCountLabel')}
                  disabled={matchCount >= 999}
                  onClick={() => applyMatchCount(latestMatchCountRef.current + 1)}
                  className="touch-manipulation active:scale-95 w-9 h-9 rounded-lg flex items-center justify-center bg-[#141B33] hover:bg-[#1C2647] disabled:opacity-40 disabled:active:scale-100 text-[#FFFFFF] cursor-pointer disabled:cursor-not-allowed transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={matchCount >= 999}
                  onClick={() => applyMatchCount(latestMatchCountRef.current + 10)}
                  className="touch-manipulation active:scale-95 min-w-[40px] h-9 px-2.5 rounded-lg flex items-center justify-center bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-40 disabled:active:scale-100 text-xs font-mono-num font-extrabold text-[#FFFFFF] cursor-pointer disabled:cursor-not-allowed transition-all"
                >
                  {t(lang, 'addTenMatchesBtn')}
                </button>
              </div>
            </div>
          </div>

          {/* Direct Room Code & Invite Link */}
          <div className="bg-[#141B33] border border-[#2A3868] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-extrabold text-[#FFFFFF]">
                  {t(lang, 'directRoomCodeLink')}
                </h3>
                <p className="text-xs font-semibold text-slate-100 mt-0.5">
                  {t(lang, 'directRoomHint')}
                </p>
              </div>
            </div>

            {activeRoomCode ? (
              <div className="bg-[#0B1021] border border-[#7C3AED] rounded-xl p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-100">{t(lang, 'roomCode')}</span>
                      <span className="inline-flex items-center gap-1 text-xs font-mono-num font-bold text-emerald-300">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{t(lang, 'roomExpiresIn', { time: formattedRoomTime })}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#7C3AED] text-[#FFFFFF] text-[11px] font-mono-num font-extrabold">
                        {t(lang, 'activeRoomSeriesInfo', {
                          n: td(activeRoomSeriesMatches ?? matchCount, lang),
                        })}
                      </span>
                    </div>
                    <div className="font-mono-num text-xl sm:text-2xl font-extrabold tracking-widest text-[#FFB000]">
                      {activeRoomCode}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="touch-manipulation min-h-[42px] px-3 py-1.5 bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/70 text-[#FFFFFF] text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {copiedRoomCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-300" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#FFFFFF]" />
                      )}
                      <span>{copiedRoomCode ? t(lang, 'copied') : t(lang, 'copyCode')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyInviteLink}
                      className="touch-manipulation min-h-[42px] px-3.5 py-1.5 bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 border border-[#FFCA28] text-[#0B1021] text-xs font-extrabold rounded-xl inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {copiedInviteLink ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedInviteLink ? t(lang, 'linkCopied') : t(lang, 'copyInviteLink')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onCancelRoom}
                      className="touch-manipulation min-h-[42px] px-3 py-1.5 bg-rose-600 hover:bg-rose-500 border border-rose-400/60 text-[#FFFFFF] text-xs font-extrabold rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      {t(lang, 'cancel')}
                    </button>
                  </div>
                </div>
                <div className="text-[11px] font-bold text-[#FFB000]">
                  {t(lang, 'waitingForFriendJoin')}
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  disabled={connectionStatus !== 'connected'}
                  onClick={onCreateRoom}
                  className="touch-manipulation min-h-[44px] px-4 py-2 bg-[#7C3AED] hover:bg-[#6D28D9] disabled:bg-[#0B1021] disabled:text-slate-500 disabled:border-[#2A3868] active:scale-95 border border-[#8B5CF6]/70 text-[#FFFFFF] text-xs sm:text-sm font-extrabold rounded-xl inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer disabled:cursor-not-allowed shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t(lang, 'createRoomInviteLink')}</span>
                </button>

                <form onSubmit={handleJoinSubmit} className="flex-1 flex gap-2">
                  <input
                    type="text"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    placeholder={t(lang, 'enterRoomCodeOrLink')}
                    aria-label={t(lang, 'roomCode')}
                    className="flex-1 min-w-0 min-h-[44px] px-3 bg-[#0B1021] border border-[#2A3868] focus:border-[#FFB000] rounded-xl text-xs sm:text-sm font-semibold text-[#FFFFFF] placeholder:text-slate-400 outline-none font-mono-num"
                  />
                  <button
                    type="submit"
                    disabled={connectionStatus !== 'connected' || !joinCodeInput.trim()}
                    className="touch-manipulation min-h-[44px] px-4 py-2 bg-[#FFB000] hover:bg-[#FFC425] disabled:bg-[#0B1021] disabled:text-slate-500 disabled:border-[#2A3868] active:scale-95 border border-[#FFCA28] text-[#0B1021] text-xs sm:text-sm font-extrabold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed shrink-0"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t(lang, 'join')}</span>
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Friend Search Box */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t(lang, 'searchFriendPlaceholder')}
              aria-label={t(lang, 'searchFriendPlaceholder')}
              className="w-full min-h-[46px] pl-10 pr-10 bg-[#141B33] border border-[#2A3868] focus:border-[#FFB000] rounded-xl text-sm font-semibold text-[#FFFFFF] placeholder:text-slate-400 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={t(lang, 'reset')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Online Players List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300 px-1">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#FFFFFF]">
                <Users className="w-3.5 h-3.5 text-[#FFB000]" />
                <span>{t(lang, 'activePlayers')}</span>
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono-num font-bold">
                  {t(lang, 'foundCount', { count: td(filteredPlayers.length, lang) })}
                </span>
                <button
                  type="button"
                  onClick={() => onRefreshPlayers(searchQuery)}
                  aria-label={t(lang, 'refresh')}
                  className="inline-flex items-center gap-1 font-bold text-[#FFB000] hover:text-[#FFC425] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{t(lang, 'refresh')}</span>
                </button>
              </div>
            </div>

            {filteredPlayers.length === 0 ? (
              <div className="bg-[#141B33] border border-[#2A3868] rounded-xl py-7 px-4 text-center">
                <p className="text-sm font-extrabold text-[#FFFFFF]">
                  {otherPlayers.length === 0
                    ? t(lang, 'noOtherPlayersOnline')
                    : t(lang, 'noPlayersMatched')}
                </p>
                <p className="text-xs font-semibold text-slate-100 mt-1">{t(lang, 'onlineEmptyHint')}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredPlayers.map((player) => {
                  const inBattle = player.status === 'in_battle';
                  const invited = Boolean(invitedTargets[player.playerId]);
                  return (
                    <div
                      key={player.playerId}
                      className="flex items-center justify-between gap-3 bg-[#141B33] border border-[#2A3868] hover:border-[#FFB000]/70 rounded-xl px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#FFFFFF] truncate">
                            {player.name}
                          </span>
                          <span className="text-xs font-mono-num font-bold text-[#FFB000] shrink-0">
                            #{player.tag}
                          </span>
                        </div>
                        <div className="text-xs font-bold mt-0.5">
                          <span className={inBattle ? 'text-rose-400' : 'text-emerald-400'}>
                            {inBattle ? t(lang, 'inBattle') : t(lang, 'readyToBattle')}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={inBattle || invited || connectionStatus !== 'connected'}
                        onClick={() => onInvitePlayer(player.playerId)}
                        className={`touch-manipulation min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold border inline-flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                          inBattle
                            ? 'bg-[#0B1021] border-[#2A3868] text-slate-500 cursor-not-allowed'
                            : invited
                            ? 'bg-[#7C3AED] border-[#8B5CF6]/70 text-[#FFFFFF] cursor-default'
                            : 'bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 border-[#FFCA28] text-[#0B1021] cursor-pointer'
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {inBattle
                            ? t(lang, 'busy')
                            : invited
                            ? t(lang, 'invited')
                            : t(lang, 'invite')}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Expressive Lobby Emotes Bar */}
          <div className="bg-[#141B33] border border-[#2A3868] rounded-xl p-3.5 sm:p-4">
            <EmoteBar
              lang={lang}
              disabled={connectionStatus !== 'connected'}
              latestEmote={latestLobbyEmote}
              myPlayerId={profile.playerId}
              showHint
              onTriggerEmote={onSendLobbyEmote}
            />
          </div>

          {/* Real-Time Lobby Text Chat (Collapsible) */}
          <ChatPanel
            variant="lobby"
            lang={lang}
            messages={lobbyMessages}
            myPlayerId={profile.playerId}
            disabled={connectionStatus !== 'connected'}
            collapsed={chatCollapsed}
            unreadCount={unreadLobbyCount}
            onToggleCollapse={() => {
              setChatCollapsed((prev) => {
                const next = !prev;
                if (!next) setSeenChatCount(lobbyMessages.length);
                return next;
              });
            }}
            onSendMessage={onSendLobbyMessage}
            onDeleteMessage={onDeleteLobbyMessage}
            onEditMessage={onEditLobbyMessage}
          />
        </div>
      </div>
    </div>
  );
};
