import React, { useState, useRef, useEffect, useCallback } from 'react';

export type GroupLobbyDurationSec = 10 | 20 | 30 | 40 | 50 | 60;

export interface GroupBucketMeta {
  sec: GroupLobbyDurationSec;
  label: string;
  groupId: string;
  groupName: string;
  badgeClass: string;
  buttonActiveClass: string;
  borderClass: string;
  accentHex: string;
}

export const GROUP_BUCKETS: Record<GroupLobbyDurationSec, GroupBucketMeta> = {
  10: {
    sec: 10,
    label: '১০সে',
    groupId: 'ARENA-G10',
    groupName: 'গোল্ড ১০সে গ্রুপ',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-400/50',
    buttonActiveClass: 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/25',
    borderClass: 'border-amber-400/60',
    accentHex: '#f59e0b',
  },
  20: {
    sec: 20,
    label: '২০সে',
    groupId: 'ARENA-G20',
    groupName: 'স্কাই ২০সে গ্রুপ',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
    buttonActiveClass: 'bg-gradient-to-r from-sky-500 to-blue-400 text-slate-950 shadow-lg shadow-sky-500/25',
    borderClass: 'border-sky-400/60',
    accentHex: '#0ea5e9',
  },
  30: {
    sec: 30,
    label: '৩০সে',
    groupId: 'ARENA-G30',
    groupName: 'এমারেল্ড ৩০সে গ্রুপ',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
    buttonActiveClass: 'bg-gradient-to-r from-emerald-500 to-green-400 text-slate-950 shadow-lg shadow-emerald-500/25',
    borderClass: 'border-emerald-400/60',
    accentHex: '#10b981',
  },
  40: {
    sec: 40,
    label: '৪০সে',
    groupId: 'ARENA-G40',
    groupName: 'ভায়োলেট ৪০সে গ্রুপ',
    badgeClass: 'bg-violet-500/20 text-violet-300 border-violet-400/50',
    buttonActiveClass: 'bg-gradient-to-r from-violet-500 to-purple-400 text-white shadow-lg shadow-violet-500/25',
    borderClass: 'border-violet-400/60',
    accentHex: '#8b5cf6',
  },
  50: {
    sec: 50,
    label: '৫০সে',
    groupId: 'ARENA-G50',
    groupName: 'রোজ ৫০সে গ্রুপ',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-400/50',
    buttonActiveClass: 'bg-gradient-to-r from-rose-500 to-pink-400 text-white shadow-lg shadow-rose-500/25',
    borderClass: 'border-rose-400/60',
    accentHex: '#f43f5e',
  },
  60: {
    sec: 60,
    label: '৬০সে',
    groupId: 'ARENA-G60',
    groupName: 'সায়ান ৬০সে গ্রুপ',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50',
    buttonActiveClass: 'bg-gradient-to-r from-cyan-500 to-teal-400 text-slate-950 shadow-lg shadow-cyan-500/25',
    borderClass: 'border-cyan-400/60',
    accentHex: '#06b6d4',
  },
};

const TIMER_LIST: GroupLobbyDurationSec[] = [10, 20, 30, 40, 50, 60];

const EMOTES = [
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
    groupCounts?: Partial<Record<GroupLobbyDurationSec, number>>;
  };
  onSaveName?: (name: string) => void;
  onChangeMatchCount?: (count: number) => void;
  onInvitePlayer?: (targetId: string) => void;
  onCreateRoom?: (opts?: { roomCode?: string; timerSec?: GroupLobbyDurationSec; matches?: number; groupId?: string }) => void;
  onCancelRoom?: () => void;
  onDeleteMatch?: (roomCode?: string | null) => void;
  onJoinRoomCode?: (codeOrUrl: string) => void;
  onSendLobbyMessage?: (text: string) => void;
  onDeleteLobbyMessage?: (id: string) => void;
  onEditLobbyMessage?: (id: string, text: string) => void;
  onSendLobbyEmote?: (emote: string) => void;
  onRefreshPlayers?: (query?: string) => void;
  onJoinGroupLobby?: (durationSec: GroupLobbyDurationSec) => void;
  onArenaStart?: (payload: {
    durationSec: GroupLobbyDurationSec;
    groupId: string;
    groupColor: string;
    maxPlayers: number;
    roomCode: string | null;
    matches: number;
  }) => void;
  onLeaveGroupLobby?: () => void;
  onSelectGroupDuration?: (sec: GroupLobbyDurationSec | null) => void;
  onToggleVoice?: (enabled: boolean) => void;
  onClose?: () => void;
}

const formatClock = (sec: number): string => {
  const safe = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  profile,
  connectionStatus = 'disconnected',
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
  onArenaStart,
  onLeaveGroupLobby,
  onSelectGroupDuration,
  onToggleVoice,
  onClose,
}) => {
  const playerTag = profile?.playerId || '#39CE';
  const [nameInput, setNameInput] = useState(profile?.name || 'MUSTAKIM CHOWDHURY');
  const [nameEdited, setNameEdited] = useState(false);
  const [matches, setMatches] = useState<number>(matchCount || 40);

  const [customCode, setCustomCode] = useState(activeRoomCode || '');
  const [roomCode, setRoomCode] = useState<string | null>(activeRoomCode || null);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [search, setSearch] = useState('');
  const [voiceOn, setVoiceOn] = useState(false);

  // Separate Group Timer State (10s - 60s, max 50 players per group)
  const [selectedSec, setSelectedSec] = useState<GroupLobbyDurationSec>(
    groupLobby?.durationSec && TIMER_LIST.includes(groupLobby.durationSec) ? groupLobby.durationSec : 10
  );
  const [remainingSec, setRemainingSec] = useState<number>(selectedSec);
  const [running, setRunning] = useState<boolean>(false);
  const [joinedSec, setJoinedSec] = useState<GroupLobbyDurationSec | null>(null);
  const [statusNote, setStatusNote] = useState<string>('টাইমার সিলেক্ট করুন (প্রতিটি টাইমার আলাদা গ্রুপ)');

  const [assistantOn, setAssistantOn] = useState(true);
  const [chatOpen, setChatOpen] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [localMessages, setLocalMessages] = useState<
    Array<{ id: string; sender: string; text: string; time: string; isMe: boolean }>
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [emoteBanner, setEmoteBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const toastRef = useRef<number | null>(null);
  const enteredRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setStatusNote(msg);
    if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(null), 2000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastRef.current !== null) window.clearTimeout(toastRef.current);
    };
  }, []);

  useEffect(() => {
    if (!nameEdited && profile?.name) setNameInput(profile.name);
  }, [profile?.name, nameEdited]);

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

  const enterGroupMatch = useCallback(
    (sec: GroupLobbyDurationSec, reason: 'MANUAL' | 'TIMER_END') => {
      if (enteredRef.current) return;
      enteredRef.current = true;
      const meta = GROUP_BUCKETS[sec];
      setRunning(false);
      setJoinedSec(sec);
      showToast(
        reason === 'TIMER_END'
          ? `সময় শেষ! ${meta.groupName}-এ ঢোকানো হচ্ছে...`
          : `${meta.groupName}-এ প্রবেশ করা হচ্ছে...`
      );
      onJoinGroupLobby?.(sec);
      onArenaStart?.({
        durationSec: sec,
        groupId: meta.groupId,
        groupColor: meta.accentHex,
        maxPlayers: 50,
        roomCode,
        matches,
      });
      onClose?.();
      window.setTimeout(() => {
        enteredRef.current = false;
      }, 1000);
    },
    [matches, onArenaStart, onClose, onJoinGroupLobby, roomCode, showToast]
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          window.setTimeout(() => enterGroupMatch(selectedSec, 'TIMER_END'), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, selectedSec, enterGroupMatch]);

  const activeBucket = GROUP_BUCKETS[selectedSec];
  const groupCount =
    groupLobby?.groupCounts?.[selectedSec] ??
    (joinedSec === selectedSec ? Math.min(50, Math.max(1, groupLobby?.playersCount ?? 1)) : 0);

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

  const handleSelectTimer = (sec: GroupLobbyDurationSec) => {
    enteredRef.current = false;
    setSelectedSec(sec);
    setRemainingSec(sec);
    setRunning(true);
    setJoinedSec(sec);
    onSelectGroupDuration?.(sec);
    onJoinGroupLobby?.(sec);
    showToast(`${GROUP_BUCKETS[sec].groupName} সিলেক্ট হয়েছে (${sec}সে)`);
  };

  const handleDeleteTimer = () => {
    enteredRef.current = false;
    setRunning(false);
    setRemainingSec(0);
    setJoinedSec(null);
    onSelectGroupDuration?.(null);
    onLeaveGroupLobby?.();
    showToast('টাইমার ডিলিট / রিসেট হয়েছে');
  };

  const updateMatches = (next: number) => {
    const safe = Math.max(1, next);
    setMatches(safe);
    onChangeMatchCount?.(safe);
  };

  const handleCreateRoom = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const generated =
      customCode.trim().toUpperCase() ||
      Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    setCustomCode(generated);
    setRoomCode(generated);
    onCreateRoom?.({
      roomCode: generated,
      timerSec: selectedSec,
      matches,
      groupId: activeBucket.groupId,
    });
    showToast(`রুম তৈরি: ${generated} (${activeBucket.groupName})`);
  };

  const copyValue = (txt: string) => {
    navigator.clipboard?.writeText?.(txt).catch(() => {});
    showToast('Copied');
  };

  const sendChat = () => {
    const text = chatInput.trim();
    if (!text) return;
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const mine = { id: `${Date.now()}`, sender: 'আপনি', text, time, isMe: true };
    onSendLobbyMessage?.(text);
    setLocalMessages((prev) => {
      const next = [...prev, mine];
      if (assistantOn && players.length === 0) {
        next.push({
          id: `${Date.now()}-ai`,
          sender: 'মেসেজ অ্যাসিস্ট্যান্ট',
          text: `লবিতে আপনি একা আছেন। আপনি এখন ${activeBucket.groupName}-এ (${activeBucket.groupId}, সর্বোচ্চ ৫০ জন) আছেন।`,
          time,
          isMe: false,
        });
      }
      return next;
    });
    setChatInput('');
  };

  const isConnected = connectionStatus === 'connected';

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
              <p className={`text-[11px] ${isConnected ? 'text-emerald-300' : 'text-amber-300'}`}>
                ● {isConnected ? 'সার্ভার সংযুক্ত' : connectionStatus} • অনলাইন: {players.length}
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
              onChange={(e) => {
                setNameInput(e.target.value);
                setNameEdited(true);
              }}
              className="w-full rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs font-semibold text-white"
            />
            <button
              type="button"
              onClick={() => {
                const clean = nameInput.trim() || 'Player';
                setNameInput(clean);
                setNameEdited(false);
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

          {/* 50-Player Color-Coded Group Lobby (10s - 60s Separate Groups) */}
          <div className={`space-y-3 rounded-xl border bg-[#171c36] p-3.5 transition-colors ${activeBucket.borderClass}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-white">
                  ৫০ জন গ্রুপ লবি — <span style={{ color: activeBucket.accentHex }}>{activeBucket.groupName}</span>
                </h3>
                <p className="text-[11px] text-slate-300">
                  গ্রুপ: {activeBucket.groupId} • সদস্য: {groupCount} / 50 • {statusNote}
                </p>
              </div>
              <button
                type="button"
                onClick={handleDeleteTimer}
                className="shrink-0 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                🗑 টাইমার ডিলিট
              </button>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-700/80 bg-black/35 p-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>⏱ অটো-স্টার্ট টাইমার (আলাদা গ্রুপ)</span>
                <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${activeBucket.badgeClass}`}>
                  মেয়াদ: {activeBucket.label}
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                যারা ১০সে বেছে নেবে তারা সবাই ১০সে গ্রুপে, ২০সে-এর সবাই ২০সে গ্রুপে (প্রতি গ্রুপে সর্বোচ্চ ৫০ জন)
              </p>

              {/* 6 Timer Buttons: 10s, 20s, 30s, 40s, 50s, 60s */}
              <div className="grid grid-cols-3 gap-2">
                {TIMER_LIST.map((sec) => {
                  const meta = GROUP_BUCKETS[sec];
                  const active = selectedSec === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => handleSelectTimer(sec)}
                      className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                        active ? meta.buttonActiveClass : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {meta.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-[#12162b] px-3 py-2 text-xs font-bold">
                <span style={{ color: activeBucket.accentHex }}>{activeBucket.groupName}</span>
                <span className="font-mono text-sm font-black text-white">⏱ {formatClock(remainingSec)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => enterGroupMatch(selectedSec, 'MANUAL')}
              className={`w-full rounded-xl py-3 text-xs font-extrabold transition ${activeBucket.buttonActiveClass}`}
            >
              ▶ {joinedSec === selectedSec ? 'যুক্ত আছেন • ' : ''}৫০ জন লড়াইয়ে যোগ দিন • {activeBucket.label} ({activeBucket.groupId})
            </button>
            <button
              type="button"
              onClick={handleDeleteTimer}
              className="w-full rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-rose-300 hover:bg-slate-700"
            >
              এরিনা থেকে বের হন
            </button>
          </div>

          {/* Room Code Create / Join / Cancel */}
          <div className="space-y-2 rounded-xl border border-indigo-400/25 bg-[#191f3d] p-3.5">
            <p className="text-xs font-bold text-indigo-200">সরাসরি রুম কোড ও আমন্ত্রণ লিংক</p>
            <input
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="কাস্টম রুম কোড লিখুন (খালি রাখলে অটো তৈরি হবে)"
              className="w-full rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={handleCreateRoom}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-extrabold text-white"
            >
              + রুম তৈরি ও লিংক কপি
            </button>
            {roomCode && (
              <div className="space-y-2 rounded-xl border border-indigo-400/35 bg-black/45 p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-300">
                  <span>রুম কোড • {activeBucket.groupId}</span>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 font-bold text-amber-200">
                    সেটআপ: {matches}টি ম্যাচ
                  </span>
                </div>
                <p className="font-mono text-xl font-black tracking-widest text-white">{roomCode}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => copyValue(roomCode)} className="rounded-lg bg-slate-800 py-2 text-xs font-bold">
                    📋 কোড কপি
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteMatch?.(roomCode);
                      onCancelRoom?.();
                      setRoomCode(null);
                      showToast('রুম বাতিল হয়েছে');
                    }}
                    className="rounded-lg bg-rose-600 py-2 text-xs font-bold text-white"
                  >
                    বাতিল
                  </button>
                </div>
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
              <button type="button" onClick={() => onRefreshPlayers?.(search)} className="rounded bg-slate-800 px-2.5 py-1 text-[11px]">
                ↻ রিফ্রেশ
              </button>
            </div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="বন্ধুর নাম বা #ট্যাগ দিয়ে খুঁজুন..."
              className="w-full rounded-lg border border-slate-700 bg-black/45 px-3 py-2 text-xs"
            />
            {players.map((p, i) => {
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
            })}
          </div>

          {/* Emotes */}
          <div className="space-y-2 rounded-xl border border-slate-800 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>✨ ইমোজি ({EMOTES.length})</span>
              {emoteBanner && <span className="text-[11px] text-amber-200">{emoteBanner}</span>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {EMOTES.map((em) => (
                <button
                  key={em.label}
                  type="button"
                  onClick={() => {
                    setEmoteBanner(`আপনি পাঠিয়েছেন ${em.label}`);
                    onSendLobbyEmote?.(em.icon);
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-black/45 py-2.5 text-xs font-bold"
                >
                  <span>{em.icon}</span>
                  <span>{em.label}</span>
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
                onClick={() => setAssistantOn((v) => !v)}
                className={`rounded px-2.5 py-1 text-[11px] ${
                  assistantOn ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                🤖 অ্যাসিস্ট্যান্ট: {assistantOn ? 'চালু' : 'বন্ধ'}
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
                  <button type="button" onClick={sendChat} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">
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
