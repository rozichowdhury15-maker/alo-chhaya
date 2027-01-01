import React, { useState, useRef, useEffect } from 'react';

export type GroupLobbyDurationSec = 10 | 20 | 30 | 50 | 60;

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
  onCreateRoom?: (opts?: { roomCode?: string; timerSec?: GroupLobbyDurationSec; matches?: number }) => void;
  onCancelRoom?: () => void;
  onDeleteMatch?: (roomCode?: string | null) => void;
  onJoinRoomCode?: (codeOrUrl: string) => void;
  onSendLobbyMessage?: (text: string) => void;
  onDeleteLobbyMessage?: (id: string) => void;
  onEditLobbyMessage?: (id: string, text: string) => void;
  onSendLobbyEmote?: (emote: string) => void;
  onRefreshPlayers?: (query?: string) => void;
  onJoinGroupLobby?: (durationSec: GroupLobbyDurationSec) => void;
  onLeaveGroupLobby?: () => void;
  onSelectGroupDuration?: (sec: GroupLobbyDurationSec | null) => void;
  onToggleVoice?: (enabled: boolean) => void;
  onClose?: () => void;
}

const ARENA_TIMERS: GroupLobbyDurationSec[] = [10, 20, 30, 50, 60];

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
];

const EXTRA_EMOTES = [
  '😀','😃','😄','😁','😆','😅','🤣','😊','😇','🙂',
  '😉','😍','🥰','😘','😋','😜','🤪','🤩','🥳','😏',
  '😒','🙄','😔','😪','🤤','😷','🤒','🤯','🤠','🤬',
  '😱','😨','😤','👍','👎','👏','🙌','🤝','🙏','⚡',
];

const formatClock = (sec: number) => {
  const safe = Math.max(0, Math.floor(sec));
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
  const playerTag = profile?.playerId || '#39CE';
  const [nameInput, setNameInput] = useState(profile?.name || 'MUSTAKIM CHOWDHURY');
  const [matches, setMatches] = useState<number>(matchCount || 40);
  const [customCode, setCustomCode] = useState(activeRoomCode || '');
  const [roomCode, setRoomCode] = useState<string | null>(activeRoomCode || null);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [search, setSearch] = useState('');
  const [voiceOn, setVoiceOn] = useState(false);

  const [arenaDuration, setArenaDuration] = useState<GroupLobbyDurationSec | null>(
    groupLobby?.durationSec ?? 10
  );
  const [arenaRemaining, setArenaRemaining] = useState<number>(groupLobby?.durationSec ?? 10);
  const [arenaRunning, setArenaRunning] = useState<boolean>(false);
  const [arenaJoined, setArenaJoined] = useState<boolean>(false);

  const [toast, setToast] = useState<string | null>(null);
  const [emoteBanner, setEmoteBanner] = useState<string | null>(null);
  const [assistantEnabled, setAssistantEnabled] = useState<boolean>(true);
  const [chatOpen, setChatOpen] = useState<boolean>(true);
  const [chatInput, setChatInput] = useState<string>('');
  const [localMessages, setLocalMessages] = useState<
    Array<{ id: string; sender: string; text: string; time: string; isMe?: boolean }>
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const chatEndRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (activeRoomCode !== undefined) {
      setRoomCode(activeRoomCode);
      if (activeRoomCode) setCustomCode(activeRoomCode);
    }
  }, [activeRoomCode]);

  useEffect(() => {
    if (latestLobbyEmote?.emote) {
      setEmoteBanner(`আপনি পাঠিয়েছেন ${latestLobbyEmote.emote}`);
    }
  }, [latestLobbyEmote]);

  useEffect(() => {
    if (!arenaRunning || arenaDuration === null) return;
    const id = window.setInterval(() => {
      setArenaRemaining((prev) => {
        if (prev <= 1) {
          setArenaRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [arenaRunning, arenaDuration]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const messages =
    lobbyMessages.length > 0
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

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1800);
  };

  const updateMatches = (next: number) => {
    const safe = Math.max(1, next);
    setMatches(safe);
    onChangeMatchCount?.(safe);
  };

  const selectArenaDuration = (sec: GroupLobbyDurationSec) => {
    setArenaDuration(sec);
    setArenaRemaining(sec);
    setArenaRunning(true);
    onSelectGroupDuration?.(sec);
    showToast(`টাইমার ${sec}সে সেট হয়েছে`);
  };

  const joinArenaNow = () => {
    const targetSec: GroupLobbyDurationSec = arenaDuration ?? 10;
    setArenaDuration(targetSec);
    setArenaRemaining(targetSec);
    setArenaRunning(true);
    setArenaJoined(true);
    onSelectGroupDuration?.(targetSec);
    onJoinGroupLobby?.(targetSec);
    showToast(`৫০ জন এরিনায় যুক্ত (${targetSec}সে)`);
  };

  const deleteArenaTimer = () => {
    setArenaDuration(null);
    setArenaRemaining(0);
    setArenaRunning(false);
    setArenaJoined(false);
    onSelectGroupDuration?.(null);
    onLeaveGroupLobby?.();
    showToast('টাইমার ডিলিট হয়েছে');
  };

  const createRoom = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const generated =
      customCode.trim().toUpperCase() ||
      Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    setCustomCode(generated);
    setRoomCode(generated);
    onCreateRoom?.({ roomCode: generated, timerSec: arenaDuration ?? 10, matches });
    showToast(`রুম তৈরি: ${generated}`);
  };

  const deleteRoomOrMatch = () => {
    onDeleteMatch?.(roomCode);
    onCancelRoom?.();
    setRoomCode(null);
    showToast('রুম / ম্যাচ বাতিল হয়েছে');
  };

  const copyValue = (val: string) => {
    navigator.clipboard?.writeText?.(val).catch(() => {});
    showToast('Copied');
  };

  const sendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const userMsg = { id: `${Date.now()}`, sender: 'আপনি', text, time, isMe: true };

    onSendLobbyMessage?.(text);
    setLocalMessages((prev) => {
      const next = [...prev, userMsg];
      if (assistantEnabled && players.length === 0) {
        next.push({
          id: `${Date.now()}-ai`,
          sender: 'মেসেজ অ্যাসিস্ট্যান্ট',
          text:
            arenaDuration !== null
              ? `লবিতে আপনি একা আছেন। ৫০ জন এরিনার টাইমার ${arenaDuration}সে সেট আছে—রুম কোড শেয়ার করুন বা অপেক্ষা করুন।`
              : 'লবিতে আপনি একা আছেন। আগে ১০সে–৬০সে টাইমার সিলেক্ট করে রুম তৈরি করুন।',
          time,
          isMe: false,
        });
      }
      return next;
    });
    setChatInput('');
  };

  const currentCount = groupLobby?.playersCount ?? (arenaJoined ? 1 : 0);
  const maxCount = groupLobby?.maxPlayers ?? 50;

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
                ● {connectionStatus === 'connected' ? 'সার্ভার সংযুক্ত' : connectionStatus} • অনলাইন: {players.length}
                {notice ? ` • ${notice}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {toast && (
              <span className="rounded bg-slate-800 px-2 py-1 text-[10px] font-bold text-amber-200">
                {toast}
              </span>
            )}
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
              className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5">
          {/* Player Identity */}
          <div className="space-y-2 rounded-xl border border-amber-400/25 bg-[#191f3d] p-3.5">
            <p className="text-xs font-bold text-amber-300">আপনার খেলোয়াড় পরিচয়</p>
            <div className="flex items-center justify-between rounded-lg bg-black/35 px-3 py-2 text-xs">
              <span className="font-mono font-bold text-amber-200">
                {nameInput}
                {playerTag}
              </span>
              <button
                type="button"
                onClick={() => copyValue(`${nameInput}${playerTag}`)}
                className="rounded bg-slate-800 px-2 py-0.5"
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
                showToast('নাম সংরক্ষিত');
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-2.5 text-xs font-extrabold text-slate-950"
            >
              নাম সংরক্ষণ
            </button>
          </div>

          {/* Match Counter */}
          <div className="space-y-2 rounded-xl border border-amber-400/25 bg-[#191f3d] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-amber-300">কয়টি ম্যাচ খেলবেন (ম্যাচ সংখ্যা)</p>
              <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-extrabold text-amber-200">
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

          {/* 50-Player Arena Card */}
          <div className="space-y-3 rounded-xl border border-amber-400/40 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-amber-500/20 px-2 py-1 text-sm">👥</span>
                <div>
                  <h3 className="text-sm font-extrabold text-amber-300">৫০ জন গ্রুপ লবি</h3>
                  <p className="text-[11px] text-slate-300">
                    {arenaJoined ? '● যুক্ত আছেন' : 'Open seats'} • {currentCount} / {maxCount} •{' '}
                    {arenaDuration !== null ? `${arenaDuration}সে` : 'টাইমার ডিলিট'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={deleteArenaTimer}
                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                🗑 টাইমার ডিলিট
              </button>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-700/80 bg-black/35 p-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>⏱ অটো-স্টার্ট টাইমার</span>
                <span className="rounded bg-indigo-500/25 px-2 py-0.5 text-[11px] text-indigo-200">
                  {arenaDuration !== null ? `মেয়াদ: ${arenaDuration}সে` : 'বন্ধ'}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                ১০সে, ২০সে, ৩০সে, ৫০সে বা ৬০সে বেছে নিন — টাইমার শেষে অটো ম্যাচ শুরু হবে
              </p>
              <div className="grid grid-cols-3 gap-2">
                {ARENA_TIMERS.map((sec) => {
                  const active = arenaDuration === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => selectArenaDuration(sec)}
                      className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                        active
                          ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow'
                          : 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                      }`}
                    >
                      {sec}সে
                    </button>
                  );
                })}
                <div className="flex items-center justify-center rounded-xl border border-slate-700 bg-[#12162b] font-mono text-xs font-extrabold text-amber-300">
                  ⏱ {formatClock(arenaRemaining)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={joinArenaNow}
                className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-3 text-xs font-extrabold text-slate-950"
              >
                {arenaJoined ? '● যুক্ত আছেন' : '▶'} ৫০ জন লড়াইয়ে যোগ দিন • {arenaDuration ?? 10}সে
              </button>
              <button
                type="button"
                onClick={deleteArenaTimer}
                className="w-full rounded-xl bg-slate-800 py-3 text-xs font-bold text-rose-300 hover:bg-slate-700"
              >
                এরিনা থেকে বের হন
              </button>
            </div>
          </div>

          {/* Room Code Create / Join / Cancel */}
          <div className="space-y-2 rounded-xl border border-indigo-400/25 bg-[#191f3d] p-3.5">
            <p className="text-xs font-bold text-indigo-200">সরাসরি রুম কোড ও আমন্ত্রণ লিংক</p>
            <input
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="নিজের ইচ্ছামতো রুম কোড লিখুন (খালি রাখলে অটো হবে)"
              className="w-full rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={createRoom}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-extrabold text-white"
            >
              + রুম তৈরি ও লিংক কপি
            </button>
            {roomCode && (
              <div className="space-y-2 rounded-xl border border-indigo-400/35 bg-black/45 p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>রুম কোড • মেয়াদ: {formatClock(arenaRemaining)}</span>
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
                  onClick={deleteRoomOrMatch}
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

          {/* Active Players */}
          <div className="space-y-2 rounded-xl border border-slate-800 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>👥 সক্রিয় খেলোয়াড় • {players.length} জন</span>
              <button
                type="button"
                onClick={() => onRefreshPlayers?.(search)}
                className="rounded bg-slate-800 px-2.5 py-1 text-[11px]"
              >
                ↻ রিফ্রেশ
              </button>
            </div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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

          {/* Emotes */}
          <div className="space-y-2 rounded-xl border border-slate-800 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>✨ ইমোজি ({LABELED_EMOTES.length + EXTRA_EMOTES.length})</span>
              <span className="text-[11px] text-slate-400">লাইভ ইমোজি</span>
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
                  onClick={() => {
                    setEmoteBanner(`আপনি পাঠিয়েছেন ${em.label}`);
                    onSendLobbyEmote?.(em.icon);
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-black/45 py-2 text-xs font-bold"
                >
                  <span>{em.icon}</span>
                  <span>{em.label}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-10 gap-1 rounded-xl bg-black/40 p-2">
              {EXTRA_EMOTES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setEmoteBanner(`আপনি পাঠিয়েছেন ${em}`);
                    onSendLobbyEmote?.(em);
                  }}
                  className="rounded bg-slate-800/80 py-1 text-sm hover:bg-amber-500/30"
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Lobby Chat + Assistant */}
          <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <button type="button" onClick={() => setChatOpen((v) => !v)}>
                💬 লবি টেক্সট চ্যাট {chatOpen ? '▲' : '▼'}
              </button>
              <button
                type="button"
                onClick={() => setAssistantEnabled((v) => !v)}
                className={`rounded px-2.5 py-1 text-[11px] ${
                  assistantEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                🤖 অ্যাসিস্ট্যান্ট: {assistantEnabled ? 'চালু' : 'বন্ধ'}
              </button>
            </div>
            {chatOpen && (
              <>
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl bg-black/45 p-3">
                  {messages.length === 0 ? (
                    <p className="py-5 text-center text-xs text-slate-400">
                      একা থাকলে মেসেজ অ্যাসিস্ট্যান্ট সাথে সাথে উত্তর দেবে...
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div key={m.id} className="rounded-lg border border-indigo-400/20 bg-[#1c2344] p-2.5 text-xs">
                        <div className="mb-1 flex items-center justify-between text-[11px] text-emerald-300">
                          <span className="font-bold">
                            {m.sender} {m.isMe ? playerTag : ''} {m.time}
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
                                  setLocalMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, text: t } : x)));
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
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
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
