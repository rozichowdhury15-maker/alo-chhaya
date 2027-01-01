import React, { useState, useRef, useEffect } from 'react';

export type GroupLobbyDurationSec = 10 | 20 | 30 | 50 | 60;
export type ArenaCapacityOption = 50 | 150;

export interface OnlineBattleModalProps {
  lang?: string;
  profile?: { playerId?: string; name?: string; avatar?: string };
  connectionStatus?: 'connected' | 'connecting' | 'disconnected' | string;
  players?: Array<{ id?: string; playerId?: string; name?: string; status?: string }>;
  invitedTargets?: string[];
  activeRoomCode?: string | null;
  activeRoomExpiresAt?: number | null;
  activeRoomSeriesMatches?: number;
  matchCount?: number;
  initialJoinCode?: string;
  notice?: string | null;
  lobbyMessages?: Array<{ id?: string; sender?: string; text?: string; isMe?: boolean; time?: string }>;
  latestLobbyEmote?: { id?: string; emote?: string; sender?: string } | null;
  groupLobby?: {
    durationSec?: GroupLobbyDurationSec;
    playersCount?: number;
    maxPlayers?: number;
    status?: string;
  };
  onSaveName?: (name: string) => void;
  onChangeMatchCount?: (count: number) => void;
  onInvitePlayer?: (targetId: string) => void;
  onCreateRoom?: (opts?: {
    roomCode?: string;
    mode?: 'DUO' | 'ARENA50' | 'ARENA150' | 'CUSTOM';
    timerSec?: GroupLobbyDurationSec;
    matches?: number;
    maxPlayers?: ArenaCapacityOption;
  }) => void;
  onCancelRoom?: () => void;
  onDeleteMatch?: (roomCode?: string | null) => void;
  onJoinRoomCode?: (codeOrUrl: string) => void;
  onSendLobbyMessage?: (text: string) => void;
  onDeleteLobbyMessage?: (id: string) => void;
  onEditLobbyMessage?: (id: string, text: string) => void;
  onSendLobbyEmote?: (emote: string) => void;
  onRefreshPlayers?: (query?: string) => void;
  onJoinGroupLobby?: (durationSec: GroupLobbyDurationSec, maxPlayers?: ArenaCapacityOption) => void;
  onLeaveGroupLobby?: () => void;
  onSelectGroupDuration?: (sec: GroupLobbyDurationSec) => void;
  onToggleVoice?: (enabled: boolean) => void;
  onClose?: () => void;
}

const TIMERS: GroupLobbyDurationSec[] = [10, 20, 30, 50, 60];

const LABELED_EMOTES = [
  { icon: '😭', label: 'কান্না' },
  { icon: '😂', label: 'হাসি' },
  { icon: '🏆', label: 'জয়' },
  { icon: '🔥', label: 'দারুণ খেলা' },
  { icon: '😮', label: 'অবাক' },
  { icon: '😡', label: 'রাগ' },
  { icon: '👋', label: 'হাত নাড়ানো' },
  { icon: '😎', label: 'কুল' },
  { icon: '👑', label: 'রাজা' },
  { icon: '💪', label: 'শক্তি' },
  { icon: '💯', label: '১০০% সেরা' },
  { icon: '⚡', label: 'বিদ্যুৎ গতি' },
  { icon: '⚔️', label: 'যুদ্ধ শুরু' },
  { icon: '🎮', label: 'চ্যাম্পিয়ন' },
];

const formatCountdown = (sec: number) => {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
};

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  profile,
  connectionStatus = 'connected',
  players = [],
  invitedTargets = [],
  activeRoomCode,
  matchCount = 40,
  initialJoinCode = '',
  notice,
  lobbyMessages = [],
  latestLobbyEmote,
  groupLobby,
  onSaveName,
  onChangeMatchCount,
  onInvitePlayer,
  onCreateRoom,
  onCancelRoom,
  onDeleteMatch,
  onJoinRoomCode,
  onSendLobbyMessage,
  onDeleteLobbyMessage,
  onEditLobbyMessage,
  onSendLobbyEmote,
  onRefreshPlayers,
  onJoinGroupLobby,
  onLeaveGroupLobby,
  onSelectGroupDuration,
  onToggleVoice,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(profile?.name || 'MUSTAKIM CHOWDHURY');
  const [playerTag, setPlayerTag] = useState(profile?.playerId || '#39CE');
  const [matches, setMatches] = useState<number>(matchCount || 40);
  const [roomCode, setRoomCode] = useState<string | null>(activeRoomCode || null);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [searchQuery, setSearchQuery] = useState('');
  const [voiceOn, setVoiceOn] = useState(false);

  const [arenaCapacity, setArenaCapacity] = useState<ArenaCapacityOption>(50);
  const [timerSec, setTimerSec] = useState<GroupLobbyDurationSec>(groupLobby?.durationSec || 10);
  const [countdownLeft, setCountdownLeft] = useState<number>(groupLobby?.durationSec || 10);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [joinedArena, setJoinedArena] = useState<boolean>(false);

  const [emoteBanner, setEmoteBanner] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState<boolean>(true);
  const [chatInput, setChatInput] = useState<string>('');
  const [localMessages, setLocalMessages] = useState<
    Array<{ id: string; sender: string; text: string; time: string; isMe?: boolean }>
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeRoomCode !== undefined) setRoomCode(activeRoomCode);
  }, [activeRoomCode]);

  useEffect(() => {
    if (groupLobby?.durationSec) {
      setTimerSec(groupLobby.durationSec);
      setCountdownLeft(groupLobby.durationSec);
    }
  }, [groupLobby?.durationSec]);

  useEffect(() => {
    if (latestLobbyEmote?.emote) {
      setEmoteBanner(`আপনি পাঠিয়েছেন ${latestLobbyEmote.emote}`);
    }
  }, [latestLobbyEmote]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setCountdownLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const messages = lobbyMessages.length > 0
    ? lobbyMessages.map((m, idx) => ({
        id: m.id || String(idx),
        sender: m.sender || 'আপনি',
        text: m.text || '',
        time: m.time || '',
        isMe: m.isMe ?? true,
      }))
    : localMessages;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const updateMatches = (next: number) => {
    const safe = Math.max(1, next);
    setMatches(safe);
    onChangeMatchCount?.(safe);
  };

  const generateCode = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    setRoomCode(code);
    onCreateRoom?.({
      roomCode: code,
      mode: arenaCapacity === 150 ? 'ARENA150' : 'ARENA50',
      timerSec,
      matches,
      maxPlayers: arenaCapacity,
    });
  };

  const cancelRoom = () => {
    onDeleteMatch?.(roomCode);
    onCancelRoom?.();
    setRoomCode(null);
  };

  const copyValue = (val: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedText('Copied');
    window.setTimeout(() => setCopiedText(null), 1600);
  };

  const selectArenaTimer = (sec: GroupLobbyDurationSec) => {
    setTimerSec(sec);
    setCountdownLeft(sec);
    setTimerRunning(true);
    onSelectGroupDuration?.(sec);
    onJoinGroupLobby?.(sec, arenaCapacity);
  };

  const sendEmote = (icon: string, label: string) => {
    setEmoteBanner(`আপনি পাঠিয়েছেন ${label}`);
    onSendLobbyEmote?.(icon);
  };

  const sendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    onSendLobbyMessage?.(text);
    if (lobbyMessages.length === 0) {
      setLocalMessages((prev) => [
        ...prev,
        { id: String(Date.now()), sender: 'আপনি', text, time: timeStr, isMe: true },
      ]);
    }
    setChatInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-indigo-400/35 bg-[#12162b] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-indigo-400/20 bg-[#171d3a] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm font-extrabold">
              🌐
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white">অনলাইন বন্ধু যুদ্ধ</h2>
              <p className="text-[11px] text-emerald-300">
                ● সার্ভার সংযুক্ত • অনলাইন: {Math.max(1, players.length)}
                {notice ? ` • ${notice}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !voiceOn;
                setVoiceOn(next);
                onToggleVoice?.(next);
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                voiceOn ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200'
              }`}
            >
              {voiceOn ? '🎤' : '🔇'}
            </button>
            <button
              type="button"
              onClick={() => onClose?.()}
              className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-slate-700"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5">
          {/* Profile Card */}
          <div className="space-y-2.5 rounded-xl border border-amber-400/25 bg-[#191f3d] p-3.5">
            <p className="text-xs font-bold text-amber-300">আপনার খেলোয়াড় পরিচয়</p>
            <div className="flex items-center justify-between rounded-lg bg-black/35 px-3 py-2 text-xs">
              <span className="font-mono font-bold text-amber-200">
                {nameInput}
                {playerTag}
              </span>
              <button
                type="button"
                onClick={() => copyValue(`${nameInput}${playerTag}`)}
                className="rounded bg-slate-800 px-2 py-0.5 text-[11px]"
              >
                📋
              </button>
            </div>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs font-semibold text-white"
            />
            <button
              type="button"
              onClick={() => {
                const clean = nameInput.trim() || 'Player';
                setNameInput(clean);
                onSaveName?.(clean);
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-2.5 text-xs font-extrabold text-slate-950"
            >
              নাম সংরক্ষণ
            </button>
          </div>

          {/* Match Count Selector */}
          <div className="space-y-2.5 rounded-xl border border-amber-400/25 bg-[#191f3d] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-amber-300">কয়টি ম্যাচ খেলবেন (ম্যাচ সংখ্যা)</p>
              <span className="rounded-md bg-amber-500/20 px-2.5 py-0.5 text-xs font-extrabold text-amber-200">
                {matches}টি ম্যাচ
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1, 10, 50].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateMatches(n)}
                  className={`rounded-lg py-2 text-xs font-bold ${
                    matches === n ? 'bg-amber-500 text-slate-950' : 'bg-black/40 text-slate-200'
                  }`}
                >
                  {n}টি ম্যাচ
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-black/40 p-2">
              <span className="rounded bg-amber-500 px-2.5 py-1 text-xs font-extrabold text-slate-950">
                {matches}টি ম্যাচ
              </span>
              <button
                type="button"
                onClick={() => updateMatches(matches - 1)}
                className="flex-1 rounded bg-slate-800 py-1.5 text-xs font-bold"
              >
                −
              </button>
              <span className="px-2 text-xs font-extrabold">{matches}</span>
              <button
                type="button"
                onClick={() => updateMatches(matches + 1)}
                className="flex-1 rounded bg-slate-800 py-1.5 text-xs font-bold"
              >
                +
              </button>
              <button
                type="button"
                onClick={() => updateMatches(matches + 10)}
                className="rounded bg-indigo-600 px-2.5 py-1.5 text-xs font-extrabold text-white"
              >
                +১০
              </button>
            </div>
          </div>

          {/* 50 / 150 Arena Timer Lobby */}
          <div className="space-y-3 rounded-xl border border-indigo-400/30 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-amber-300">
                  {arenaCapacity} জন গ্রুপ লবি
                </h3>
                <p className="text-[11px] text-slate-300">
                  অটো-স্টার্ট টাইমার বাটন চাপুন — সিলেক্ট ও কাউন্টডাউন সাথে সাথে শুরু হবে
                </p>
              </div>
              <div className="flex gap-1">
                {([50, 150] as ArenaCapacityOption[]).map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() => setArenaCapacity(cap)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                      arenaCapacity === cap ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    {cap} জন
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {TIMERS.map((sec) => {
                const active = timerSec === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => selectArenaTimer(sec)}
                    className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                      active
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow'
                        : 'bg-slate-800/90 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    {sec}সে
                  </button>
                );
              })}
              <div className="flex items-center justify-center rounded-xl border border-slate-700 bg-black/50 font-mono text-xs font-extrabold text-amber-300">
                ⏱ {formatCountdown(countdownLeft)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setJoinedArena(true);
                setTimerRunning(true);
                onJoinGroupLobby?.(timerSec, arenaCapacity);
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-3 text-xs font-extrabold text-slate-950"
            >
              {joinedArena ? '● যুক্ত আছেন' : '▶'} {arenaCapacity} জন লড়াইয়ে যোগ দিন • {timerSec}সে
            </button>
          </div>

          {/* Room Code Create / Join / Cancel */}
          <div className="space-y-2.5 rounded-xl border border-indigo-400/25 bg-[#191f3d] p-3.5">
            <p className="text-xs font-bold text-indigo-200">সরাসরি রুম কোড ও আমন্ত্রণ লিংক</p>
            <button
              type="button"
              onClick={generateCode}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-500"
            >
              + রুম তৈরি ও লিংক কপি
            </button>

            {roomCode && (
              <div className="space-y-2 rounded-xl border border-indigo-400/35 bg-black/45 p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>রুম কোড • মেয়াদ: {formatCountdown(countdownLeft)}</span>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-200">
                    সেটআপ: {matches}টি ম্যাচ
                  </span>
                </div>
                <p className="font-mono text-xl font-black tracking-widest text-white">{roomCode}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => copyValue(roomCode)}
                    className="rounded-lg bg-slate-800 py-2 text-xs font-bold"
                  >
                    📋 কোড কপি
                  </button>
                  <button
                    type="button"
                    onClick={() => copyValue(`?room=${roomCode}`)}
                    className="rounded-lg bg-indigo-600 py-2 text-xs font-bold text-white"
                  >
                    🔗 লিংক কপি করুন
                  </button>
                </div>
                <button
                  type="button"
                  onClick={cancelRoom}
                  className="w-full rounded-lg bg-rose-600 py-2 text-xs font-bold text-white"
                >
                  বাতিল
                </button>
              </div>
            )}

            <div className="flex gap-2">
              <input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="রুম কোড বা লিংক লিখুন..."
                className="flex-1 rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => joinCode.trim() && onJoinRoomCode?.(joinCode.trim())}
                className="rounded-lg bg-slate-800 px-3.5 py-2 text-xs font-bold"
              >
                → যোগ দিন
              </button>
            </div>
          </div>

          {/* Online Players */}
          <div className="space-y-2 rounded-xl border border-slate-800 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>👥 সক্রিয় খেলোয়াড় • {players.length} জন</span>
              <button
                type="button"
                onClick={() => onRefreshPlayers?.(searchQuery)}
                className="rounded bg-slate-800 px-2.5 py-1 text-[11px]"
              >
                ↻ রিফ্রেশ
              </button>
            </div>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="বন্ধুর নাম বা #ট্যাগ দিয়ে খুঁজুন..."
              className="w-full rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs"
            />
            {players.length === 0 ? (
              <p className="rounded-lg bg-black/30 py-3 text-center text-xs text-slate-400">
                এখনো অন্য কোনো খেলোয়াড় অনলাইনে নেই।
              </p>
            ) : (
              players.map((p, i) => {
                const id = p.playerId || p.id || String(i);
                const invited = invitedTargets.includes(id);
                return (
                  <div key={id} className="flex items-center justify-between rounded-lg bg-black/40 px-3 py-2 text-xs">
                    <span>{p.name || 'Player'}</span>
                    <button
                      type="button"
                      disabled={invited}
                      onClick={() => onInvitePlayer?.(id)}
                      className="rounded bg-amber-500 px-2.5 py-1 font-bold text-slate-950 disabled:opacity-50"
                    >
                      {invited ? 'আমন্ত্রিত' : 'ইনভাইট'}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Labeled Emotes */}
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>✨ ইমোজি ({LABELED_EMOTES.length})</span>
              {copiedText && <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px]">{copiedText}</span>}
            </div>
            {emoteBanner && (
              <div className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200">
                {emoteBanner}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {LABELED_EMOTES.map((em) => (
                <button
                  key={em.label}
                  type="button"
                  onClick={() => sendEmote(em.icon, em.label)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-black/45 py-2.5 text-xs font-bold hover:border-amber-400/60"
                >
                  <span className="text-base">{em.icon}</span>
                  <span>{em.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Lobby Text Chat */}
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#171c36] p-3.5">
            <button
              type="button"
              onClick={() => setChatOpen((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-bold"
            >
              <span>💬 লবি টেক্সট চ্যাট</span>
              <span>{chatOpen ? '▲' : '▼'}</span>
            </button>
            {chatOpen && (
              <>
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl bg-black/45 p-3">
                  {messages.length === 0 ? (
                    <p className="py-5 text-center text-xs text-slate-400">
                      অনলাইনে থাকা বন্ধুদের সাথে এখান থেকে বার্তা পাঠান...
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="rounded-lg border border-indigo-400/20 bg-[#1c2344] p-2.5 text-xs">
                        <div className="mb-1 flex items-center justify-between text-[11px] text-emerald-300">
                          <span className="font-bold">
                            {m.sender} {playerTag} {m.time}
                          </span>
                          {m.isMe && (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(m.id);
                                  setEditingText(m.text);
                                }}
                              >
                                ✎
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteLobbyMessage?.(m.id);
                                  setLocalMessages((prev) => prev.filter((x) => x.id !== m.id));
                                }}
                              >
                                🗑
                              </button>
                            </div>
                          )}
                        </div>
                        {editingId === m.id ? (
                          <div className="flex gap-1.5">
                            <input
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="flex-1 rounded bg-black/60 px-2 py-1 text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const t = editingText.trim();
                                if (t) {
                                  onEditLobbyMessage?.(m.id, t);
                                  setLocalMessages((prev) =>
                                    prev.map((x) => (x.id === m.id ? { ...x, text: t } : x))
                                  );
                                }
                                setEditingId(null);
                              }}
                              className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold"
                            >
                              সেভ
                            </button>
                          </div>
                        ) : (
                          <p className="text-white">{m.text}</p>
                        )}
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>
                <div className="flex gap-2">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                    placeholder="এখানে মেসেজ লিখুন..."
                    className="flex-1 rounded-xl border border-slate-700 bg-black/50 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={sendChat}
                    className="rounded-xl bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-600"
                  >
                    ➤ পাঠান
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnlineBattleModal;
