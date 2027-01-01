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
];

const EXTRA_EMOTES = [
  '😀','😃','😄','😁','😆','😅','🤣','😊','😇','🙂',
  '😉','😍','🥰','😘','😋','😜','🤪','🤩','🥳','😏',
  '😒','🙄','😔','😪','🤤','😷','🤒','🤯','🤠','🤬',
  '😱','😨','😤','👍','👎','👏','🙌','🤝','🙏','⚡',
];

const formatClock = (sec: number) => {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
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
  const tag = profile?.playerId || '#39CE';
  const [nameInput, setNameInput] = useState(profile?.name || 'MUSTAKIM CHOWDHURY');
  const [matches, setMatches] = useState<number>(matchCount || 40);
  const [customCode, setCustomCode] = useState(activeRoomCode || '');
  const [roomCode, setRoomCode] = useState<string | null>(activeRoomCode || null);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [search, setSearch] = useState('');
  const [voiceOn, setVoiceOn] = useState(false);

  // 50-Player Arena Timer State (Single Source of Truth)
  const [selectedTimer, setSelectedTimer] = useState<GroupLobbyDurationSec | null>(
    groupLobby?.durationSec ?? 10
  );
  const [timerLeft, setTimerLeft] = useState<number>(groupLobby?.durationSec ?? 10);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [arenaJoined, setArenaJoined] = useState<boolean>(false);

  // Chat & Message Assistant
  const [assistantOn, setAssistantOn] = useState<boolean>(true);
  const [chatOpen, setChatOpen] = useState<boolean>(true);
  const [chatInput, setChatInput] = useState<string>('');
  const [localMsgs, setLocalMsgs] = useState<
    Array<{ id: string; sender: string; text: string; time: string; isMe?: boolean }>
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [emoteToast, setEmoteToast] = useState<string | null>(null);
  const [copiedToast, setCopiedToast] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string>('টাইমার ও রুম প্রস্তুত');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeRoomCode !== undefined) {
      setRoomCode(activeRoomCode);
      if (activeRoomCode) setCustomCode(activeRoomCode);
    }
  }, [activeRoomCode]);

  useEffect(() => {
    if (latestLobbyEmote?.emote) {
      setEmoteToast(`আপনি পাঠিয়েছেন ${latestLobbyEmote.emote}`);
    }
  }, [latestLobbyEmote]);

  useEffect(() => {
    if (!timerRunning || selectedTimer === null) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, selectedTimer]);

  const messages =
    lobbyMessages.length > 0
      ? lobbyMessages.map((m, idx) => ({
          id: m.id || String(idx),
          sender: m.sender || 'আপনি',
          text: m.text || '',
          time: m.time || '',
          isMe: m.isMe ?? true,
        }))
      : localMsgs;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const updateMatches = (next: number) => {
    const safe = Math.max(1, next);
    setMatches(safe);
    onChangeMatchCount?.(safe);
  };

  const handleSelectTimer = (sec: GroupLobbyDurationSec) => {
    setSelectedTimer(sec);
    setTimerLeft(sec);
    setTimerRunning(true);
    setArenaJoined(true);
    setStatusBanner(`৫০-প্লেয়ার টাইমার ${sec}সে চালু হয়েছে`);
    onSelectGroupDuration?.(sec);
    onJoinGroupLobby?.(sec);
  };

  const handleDeleteTimer = () => {
    setSelectedTimer(null);
    setTimerLeft(0);
    setTimerRunning(false);
    setArenaJoined(false);
    setStatusBanner('টাইমার ডিলিট / রিসেট করা হয়েছে');
    onSelectGroupDuration?.(null);
    onLeaveGroupLobby?.();
  };

  const handleCreateRoom = () => {
    const generated =
      customCode.trim().toUpperCase() ||
      Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(
        ''
      );
    setCustomCode(generated);
    setRoomCode(generated);
    setStatusBanner(`রুম তৈরি হয়েছে: ${generated}`);
    onCreateRoom?.({
      roomCode: generated,
      timerSec: selectedTimer ?? 10,
      matches,
    });
  };

  const handleDeleteRoomOrMatch = () => {
    onDeleteMatch?.(roomCode);
    onCancelRoom?.();
    setRoomCode(null);
    setStatusBanner('ম্যাচ / রুম ডিলিট করা হয়েছে');
  };

  const copyText = (value: string) => {
    navigator.clipboard?.writeText?.(value).catch(() => {});
    setCopiedToast('Copied');
    window.setTimeout(() => setCopiedToast(null), 1500);
  };

  const handleSendEmote = (icon: string, label?: string) => {
    setEmoteToast(label ? `আপনি পাঠিয়েছেন ${label}` : `আপনি পাঠিয়েছেন ${icon}`);
    onSendLobbyEmote?.(icon);
  };

  const handleSendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const userMsg = { id: `${Date.now()}`, sender: 'আপনি', text, time: t, isMe: true };

    onSendLobbyMessage?.(text);
    setLocalMsgs((prev) => {
      const next = [...prev, userMsg];
      if (assistantOn && players.length === 0) {
        const reply =
          selectedTimer !== null
            ? `অ্যাসিস্ট্যান্ট: লবিতে আপনি একা আছেন। টাইমার ${selectedTimer}সে সেট আছে—রুম কোড শেয়ার করুন বা অপেক্ষা করুন।`
            : 'অ্যাসিস্ট্যান্ট: লবিতে আপনি একা আছেন। আগে 10s–60s টাইমার সিলেক্ট করে রুম তৈরি করুন।';
        next.push({
          id: `${Date.now()}-ai`,
          sender: 'মেসেজ অ্যাসিস্ট্যান্ট',
          text: reply,
          time: t,
          isMe: false,
        });
      }
      return next;
    });
    setChatInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-indigo-400/35 bg-[#12162b] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-indigo-400/20 bg-[#171d3a] px-4 py-3">
          <div>
            <h2 className="text-sm font-extrabold text-white">অনলাইন বন্ধু যুদ্ধ — আলো ও ছায়া</h2>
            <p className="text-[11px] text-emerald-300">
              ● {connectionStatus === 'connected' ? 'সার্ভার সংযুক্ত' : connectionStatus} • অনলাইন: {players.length} •{' '}
              {notice || statusBanner}
            </p>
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
              className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5">
          {/* 1. Player Profile */}
          <div className="space-y-2 rounded-xl border border-amber-400/25 bg-[#191f3d] p-3.5">
            <p className="text-xs font-bold text-amber-300">আপনার খেলোয়াড় পরিচয়</p>
            <div className="flex items-center justify-between rounded-lg bg-black/35 px-3 py-2 text-xs">
              <span className="font-mono font-bold text-amber-200">
                {nameInput}
                {tag}
              </span>
              <button type="button" onClick={() => copyText(`${nameInput}${tag}`)} className="rounded bg-slate-800 px-2 py-0.5">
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
                setStatusBanner(`নাম সংরক্ষিত: ${clean}`);
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-2.5 text-xs font-extrabold text-slate-950"
            >
              নাম সংরক্ষণ
            </button>
          </div>

          {/* 2. Match Count */}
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
              <button type="button" onClick={() => updateMatches(matches - 1)} className="flex-1 rounded bg-slate-800 py-1.5 text-xs font-bold">
                −
              </button>
              <span className="px-2 text-xs font-extrabold">{matches}</span>
              <button type="button" onClick={() => updateMatches(matches + 1)} className="flex-1 rounded bg-slate-800 py-1.5 text-xs font-bold">
                +
              </button>
              <button type="button" onClick={() => updateMatches(matches + 10)} className="rounded bg-indigo-600 px-2.5 py-1.5 text-xs font-extrabold text-white">
                +১০
              </button>
            </div>
          </div>

          {/* 3. Priority: 50-Player Arena Timer Select & Delete */}
          <div className="space-y-2.5 rounded-xl border border-amber-400/40 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-amber-300">৫০ জন গ্রুপ লবি — টাইমার কন্ট্রোল</h3>
                <p className="text-[11px] text-slate-300">
                  {arenaJoined ? '● যুক্ত আছেন' : 'Open seats'} • {groupLobby?.playersCount ?? 0}/{groupLobby?.maxPlayers ?? 50} •{' '}
                  {selectedTimer !== null ? `সিলেক্ট: ${selectedTimer}সে` : 'টাইমার ডিলিট'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleDeleteTimer}
                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                🗑 টাইমার ডিলিট
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {TIMERS.map((sec) => {
                const active = selectedTimer === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleSelectTimer(sec)}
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
              <div className="flex items-center justify-center rounded-xl border border-slate-700 bg-black/50 font-mono text-xs font-extrabold text-amber-300">
                ⏱ {formatClock(timerLeft)}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectTimer(selectedTimer ?? 10)}
                className="rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-2.5 text-xs font-extrabold text-slate-950"
              >
                ▶ ৫০ জন লড়াইয়ে যোগ দিন ({selectedTimer ?? 10}সে)
              </button>
              <button
                type="button"
                onClick={handleDeleteRoomOrMatch}
                className="rounded-xl bg-rose-700 py-2.5 text-xs font-bold text-white"
              >
                🗑 ম্যাচ / রুম ডিলিট
              </button>
            </div>
          </div>

          {/* 4. Custom Room Code Create / Join / Cancel */}
          <div className="space-y-2 rounded-xl border border-indigo-400/25 bg-[#191f3d] p-3.5">
            <p className="text-xs font-bold text-indigo-200">সরাসরি রুম কোড তৈরি ও আমন্ত্রণ</p>
            <input
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="নিজের ইচ্ছামতো রুম কোড লিখুন (খালি রাখলে অটো তৈরি হবে)"
              className="w-full rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs text-white"
            />
            
