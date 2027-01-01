import React, { useState, useRef, useEffect } from 'react';

export type GroupLobbyDurationSec = 10 | 20 | 30 | 40 | 50 | 60;
export type RoomSizeRangeKey = '5-10' | '10-20' | '30-40' | '50' | '50+';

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
    mode?: 'DUO' | 'ARENA50' | 'CUSTOM';
    timerSec?: GroupLobbyDurationSec;
    matches?: number;
    roomRange?: RoomSizeRangeKey;
    maxPlayers?: number;
    roomTitle?: string;
  }) => void;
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
  onSelectGroupDuration?: (sec: GroupLobbyDurationSec) => void;
  onToggleVoice?: (enabled: boolean) => void;
  onClose?: () => void;
}

const ROOM_RANGES: Array<{
  key: RoomSizeRangeKey;
  label: string;
  maxPlayers: number;
  desc: string;
}> = [
  { key: '5-10', label: '৫ – ১০ জন', maxPlayers: 10, desc: 'ছোট ফ্রেন্ড স্কোয়াড ও দ্রুত ম্যাচ' },
  { key: '10-20', label: '১০ – ২০ জন', maxPlayers: 20, desc: 'মিডিয়াম কাস্টম রুম ও প্র্যাকটিস' },
  { key: '30-40', label: '৩০ – ৪০ জন', maxPlayers: 40, desc: 'বড় কমিউনিটি লবি ও সারভাইভাল' },
  { key: '50', label: '৫০ জন', maxPlayers: 50, desc: 'স্ট্যান্ডার্ড ৫০-প্লেয়ার এরিনা' },
  { key: '50+', label: '৫০+ (আরও বেশি)', maxPlayers: 100, desc: 'মেগা রুম—সর্বোচ্চ প্লেয়ার ক্যাপাসিটি' },
];

const TIMERS_6: GroupLobbyDurationSec[] = [10, 20, 30, 40, 50, 60];
const MATCH_COUNTS = [1, 3, 5, 7, 10];

const EMOTES_50 = [
  '😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇',
  '🙂','😉','😍','🥰','😘','😋','😜','🤪','🤩','😎',
  '🥳','😏','😒','🙄','😔','😪','🤤','😷','🤒','🤯',
  '🤠','😡','🤬','😱','😨','😭','😤','👍','👎','👏',
  '🙌','🤝','🙏','💪','🔥','⚡','💥','⚔️','👑','🎮',
];

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  profile,
  connectionStatus = 'disconnected',
  players = [],
  invitedTargets = [],
  activeRoomCode,
  matchCount = 1,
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
  const [tab, setTab] = useState<'OVERVIEW' | 'ROOM' | 'ARENA50' | 'CHAT' | 'CONTROLS'>('ROOM');
  const [selectedRange, setSelectedRange] = useState<RoomSizeRangeKey>('30-40');
  const [timerSec, setTimerSec] = useState<GroupLobbyDurationSec>(groupLobby?.durationSec || 30);
  const [matches, setMatches] = useState<number>(matchCount);
  const [roomTitle, setRoomTitle] = useState('আলোছায়া কাস্টম রুম');
  const [roomCode, setRoomCode] = useState<string | null>(activeRoomCode || null);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [playerName, setPlayerName] = useState(profile?.name || 'Player');
  const [chatText, setChatText] = useState('');
  const [localMessages, setLocalMessages] = useState<
    Array<{ id: string; sender: string; text: string; isMe?: boolean }>
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [lastEmote, setLastEmote] = useState<string | null>(latestLobbyEmote?.emote || null);
  const [voiceOn, setVoiceOn] = useState(false);
  const [search, setSearch] = useState('');
  const [statusNote, setStatusNote] = useState<string>('আগে রুমের সাইজ সিলেক্ট করুন, তারপর রুম তৈরি চাপুন');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMatches(matchCount);
  }, [matchCount]);

  useEffect(() => {
    if (activeRoomCode !== undefined) setRoomCode(activeRoomCode);
  }, [activeRoomCode]);

  useEffect(() => {
    if (groupLobby?.durationSec) setTimerSec(groupLobby.durationSec);
  }, [groupLobby?.durationSec]);

  useEffect(() => {
    if (latestLobbyEmote?.emote) setLastEmote(latestLobbyEmote.emote);
  }, [latestLobbyEmote]);

  const combinedMessages = lobbyMessages.length > 0 ? lobbyMessages : localMessages;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [combinedMessages.length]);

  const activeRangeInfo = ROOM_RANGES.find((r) => r.key === selectedRange) || ROOM_RANGES[2];

  const handlePickRange = (key: RoomSizeRangeKey) => {
    setSelectedRange(key);
    const info = ROOM_RANGES.find((r) => r.key === key);
    setStatusNote(`সিলেক্ট হয়েছে: ${info?.label} (${info?.desc}) — এখন রুম তৈরি চাপুন`);
  };

  const handlePickTimer = (sec: GroupLobbyDurationSec) => {
    setTimerSec(sec);
    onSelectGroupDuration?.(sec);
    setStatusNote(`টাইমার ${sec} সেকেন্ড সেট করা হয়েছে`);
  };

  const handlePickMatches = (count: number) => {
    setMatches(count);
    onChangeMatchCount?.(count);
    setStatusNote(`ম্যাচ সংখ্যা ${count} নির্ধারণ করা হয়েছে`);
  };

  const handleCreateSelectedRoom = (forcedMode?: 'DUO' | 'ARENA50' | 'CUSTOM') => {
    const mode = forcedMode || (selectedRange === '50' || selectedRange === '50+' ? 'ARENA50' : 'CUSTOM');
    const prefix = mode === 'ARENA50' ? 'A50' : 'RM';
    const generatedCode = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
    setRoomCode(generatedCode);
    onCreateRoom?.({
      mode,
      timerSec,
      matches,
      roomRange: selectedRange,
      maxPlayers: activeRangeInfo.maxPlayers,
      roomTitle: roomTitle.trim() || 'আলোছায়া রুম',
    });
    setStatusNote(`রুম তৈরি হয়েছে: ${generatedCode} (${activeRangeInfo.label}, ${timerSec}s, ${matches} ম্যাচ)`);
  };

  const handleDeleteRoomOrMatch = () => {
    onDeleteMatch?.(roomCode);
    onCancelRoom?.();
    setRoomCode(null);
    setStatusNote('বর্তমান ম্যাচ ও রুম ডিলিট করা হয়েছে');
  };

  const handleSendEmote = (emote: string) => {
    setLastEmote(emote);
    onSendLobbyEmote?.(emote);
    setStatusNote(`ইমোজি পাঠানো হয়েছে: ${emote}`);
  };

  const handleSendChat = () => {
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendLobbyMessage?.(trimmed);
    if (lobbyMessages.length === 0) {
      setLocalMessages((prev) => [
        ...prev,
        { id: String(Date.now()), sender: playerName || 'Player', text: trimmed, isMe: true },
      ]);
    }
    setChatText('');
  };

  const handleSaveName = () => {
    const clean = playerName.trim() || 'Player';
    setPlayerName(clean);
    onSaveName?.(clean);
    setStatusNote(`প্লেয়ার নাম সেভ হয়েছে: ${clean}`);
  };

  const handleVoiceToggle = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    onToggleVoice?.(next);
    setStatusNote(next ? 'ভয়েস মাইক চালু হয়েছে' : 'ভয়েস মাইক বন্ধ করা হয়েছে');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm">
      <div className="flex max-h-[93vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-amber-500/60 bg-gradient-to-b from-[#1a142c] via-[#0e0d1a] to-[#07070e] text-amber-50 shadow-[0_0_40px_rgba(245,158,11,0.22)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-500/30 bg-[#1e1733] px-4 py-3">
          <div>
            <h2 className="text-base font-extrabold tracking-wide text-amber-400">
              LIGHT &amp; SHADOW — পূর্ণ গেম ও রুম হাব
            </h2>
            <p className="text-[11px] text-amber-200/80">
              {connectionStatus === 'connected' ? '● Online' : connectionStatus} • রেঞ্জ: {activeRangeInfo.label} • টাইমার: {timerSec}s
              {roomCode ? ` • কোড: ${roomCode}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                voiceOn ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-amber-200'
              }`}
            >
              {voiceOn ? '🎤 মাইক অন' : '🔇 মাইক অফ'}
            </button>
            <button
              type="button"
              onClick={() => onClose?.()}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Status / Notice Bar */}
        <div className="flex items-center justify-between border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
          <span className="truncate">{notice || statusNote}</span>
          {lastEmote && <span className="ml-2 shrink-0 rounded bg-black/50 px-2 py-0.5 text-base">{lastEmote}</span>}
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-5 border-b border-amber-500/25 bg-[#131020] text-[11px] font-bold">
          {[
            ['OVERVIEW', '📋 বিবরণ'],
            ['ROOM', '🏠 রুম ও রেঞ্জ'],
            ['ARENA50', '👥 ৫০+ এরিনা'],
            ['CHAT', '💬 চ্যাট/ইমোজি'],
            ['CONTROLS', '🎮 কন্ট্রোল'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key as typeof tab)}
              className={`py-2.5 ${
                tab === key
                  ? 'border-b-2 border-amber-400 bg-amber-500/15 text-amber-300'
                  : 'text-slate-400 hover:text-amber-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
          {/* TAB 0: GAME DETAILS */}
          {tab === 'OVERVIEW' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/35 bg-[#161326] p-4 space-y-2 text-xs">
                <h3 className="text-sm font-extrabold text-amber-400">গেমের সম্পূর্ণ বিবরণ</h3>
                <p className="text-slate-200">
                  • <strong>রুম তৈরি নিয়ম:</strong> রুম ও রেঞ্জ ট্যাবে গিয়ে ৫–১০, ১০–২০, ৩০–৪০, ৫০ বা ৫০+ সিলেক্ট করে তারপর{' '}
                  <strong>রুম তৈরি করুন</strong> চাপুন।
                </p>
                <p className="text-slate-200">
                  • <strong>টাইমার ও ম্যাচ:</strong> ১০ থেকে ৬০ সেকেন্ড টাইমার এবং ১ থেকে ১০ ম্যাচ সিরিজ বেছে নেওয়া যায়।
                </p>
                <p className="text-slate-200">
                  • <strong>ম্যাচ ডিলিট:</strong> সক্রিয় রুম বা ম্যাচ বাতিল/ডিলিট করতে যেকোনো সময় ডিলিট বাটন চাপুন।
                </p>
                <p className="text-slate-200">
                  • <strong>যোগাযোগ:</strong> ৫০টি কুইক ইমোজি, লাইভ চ্যাট (এডিট/ডিলিটসহ) এবং মাইক টগল যুক্ত আছে।
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-slate-800 bg-black/50 p-3">
                  <p className="text-slate-400">সিলেক্টেড রেঞ্জ</p>
                  <p className="mt-1 font-extrabold text-amber-300">{activeRangeInfo.label}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-black/50 p-3">
                  <p className="text-slate-400">ম্যাক্স প্লেয়ার</p>
                  <p className="mt-1 font-extrabold text-emerald-300">{activeRangeInfo.maxPlayers} জন</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-black/50 p-3">
                  <p className="text-slate-400">টাইমার</p>
                  <p className="mt-1 font-extrabold text-sky-300">{timerSec}s</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-black/50 p-3">
                  <p className="text-slate-400">ম্যাচ সংখ্যা</p>
                  <p className="mt-1 font-extrabold text-purple-300">{matches} ম্যাচ</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 1: SELECT RANGE FIRST -> CREATE ROOM */}
          {tab === 'ROOM' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-500/35 bg-[#161326] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-amber-300">
                    ধাপ ১: রুমের প্লেয়ার সংখ্যা / রেঞ্জ সিলেক্ট করুন
                  </h3>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                    {activeRangeInfo.label}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {ROOM_RANGES.map((item) => {
                    const active = selectedRange === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handlePickRange(item.key)}
                        className={`rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-white'
                            : 'border-slate-800 bg-black/45 text-slate-300 hover:border-amber-500/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-extrabold">
                          <span>{item.label}</span>
                          <span>{active ? '✓ সিলেক্টেড' : 'বাছুন'}</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-[#161326] p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-amber-300">ধাপ ২: রুমের নাম, ম্যাচ ও টাইমার</p>
                  <input
                    value={roomTitle}
                    onChange={(e) => setRoomTitle(e.target.value)}
                    placeholder="রুমের নাম..."
                    className="w-full rounded-lg border border-slate-700 bg-black/60 px-3 py-2 text-xs text-white"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {MATCH_COUNTS.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => handlePickMatches(n)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                          matches === n ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {n} ম্যাচ
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {TIMERS_6.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => handlePickTimer(sec)}
                        className={`rounded-lg py-1.5 text-[11px] font-bold ${
                          timerSec === sec ? 'bg-emerald-500 text-black' : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-amber-500/35 bg-[#161326] p-3.5 space-y-2.5">
                  <p className="text-xs font-bold text-emerald-300">ধাপ ৩: রুম তৈরি বা ডিলিট</p>
                  <button
                    type="button"
                    onClick={() => handleCreateSelectedRoom()}
                    className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-3 text-xs font-extrabold text-black"
                  >
                    + রুম তৈরি করুন ({activeRangeInfo.label})
                  </button>
                  {roomCode && (
                    <div className="rounded-lg border border-emerald-500/30 bg-black/60 p-2 text-center text-xs font-bold text-emerald-300">
                      সক্রিয় রুম কোড: {roomCode}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleDeleteRoomOrMatch}
                    className="w-full rounded-xl bg-rose-700 py-2.5 text-xs font-bold text-white"
                  >
                    🗑 ম্যাচ / রুম ডিলিট করুন
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-[#161326] p-3.5 space-y-2">
                <p className="text-xs font-bold text-sky-300">রুম কোড দিয়ে জয়েন করুন</p>
                <div className="flex gap-2">
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="রুম কোড লিখুন..."
                    className="flex-1 rounded-lg border border-slate-700 bg-black/60 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!joinCode.trim()) return;
                      onJoinRoomCode?.(joinCode.trim());
                      setStatusNote(`রুমে জয়েন রিকোয়েস্ট পাঠানো হয়েছে: ${joinCode.trim()}`);
                    }}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
                  >
                    জয়েন
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 50+ ARENA */}
          {tab === 'ARENA50' && (
            <div className="space-y-3 rounded-xl border border-amber-500/40 bg-[#161326] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-amber-300">৫০+ প্লেয়ার গ্রুপ এরিনা</h3>
                <span className="rounded-full bg-amber-500/20 px-3 py-0.5 text-xs font-bold text-amber-200">
                  {groupLobby?.playersCount ?? 0} / {groupLobby?.maxPlayers ?? activeRangeInfo.maxPlayers}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {TIMERS_6.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handlePickTimer(sec)}
                    className={`rounded-lg py-2.5 text-xs font-extrabold ${
                      timerSec === sec ? 'bg-amber-500 text-black' : 'bg-slate-800 text-amber-100'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => handleCreateSelectedRoom('ARENA50')}
                  className="rounded-xl bg-amber-500 py-3 text-xs font-extrabold text-black"
                >
                  + ৫০+ রুম তৈরি
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJoinGroupLobby?.(timerSec);
                    setStatusNote(`এরিনায় জয়েন করা হয়েছে (${timerSec}s)`);
                  }}
                  className="rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white"
                >
                  Join Arena ({timerSec}s)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onLeaveGroupLobby?.();
                    handleDeleteRoomOrMatch();
                  }}
                  className="rounded-xl bg-rose-600 py-3 text-xs font-extrabold text-white"
                >
                  Leave / Delete
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: CHAT & 50 EMOTES */}
          {tab === 'CHAT' && (
            <div className="flex h-[52vh] flex-col space-y-2.5">
              <div className="grid max-h-28 grid-cols-10 gap-1 overflow-y-auto rounded-xl border border-amber-500/25 bg-black/50 p-2">
                {EMOTES_50.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => handleSendEmote(em)}
                    className="rounded bg-slate-800/90 py-1 text-base hover:bg-amber-500/30"
                  >
                    {em}
                  </button>
                ))}
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-black/60 p-3">
                {combinedMessages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">কোনো মেসেজ নেই</p>
                ) : (
                  combinedMessages.map((m, i) => {
                    const id = m.id || String(i);
                    return (
                      <div key={id} className="rounded-lg bg-slate-900 p-2 text-xs">
                        <div className="mb-1 flex justify-between">
                          <span className="font-bold text-amber-300">{m.sender || 'Player'}</span>
                          {m.isMe && (
                            <div className="flex gap-2 text-[10px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(id);
                                  setEditingText(m.text || '');
                                }}
                                className="text-sky-400"
                              >
                                এডিট
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteLobbyMessage?.(id);
                                  setLocalMessages((prev) => prev.filter((x) => x.id !== id));
                                }}
                                className="text-rose-400"
                              >
                                ডিলিট
                              </button>
                            </div>
                          )}
                        </div>
                        {editingId === id ? (
                          <div className="flex gap-1">
                            <input
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="flex-1 rounded bg-black px-2 py-1"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const t = editingText.trim();
                                if (t) {
                                  onEditLobbyMessage?.(id, t);
                                  setLocalMessages((prev) =>
                                    prev.map((x) => (x.id === id ? { ...x, text: t } : x))
                                  );
                                }
                                setEditingId(null);
                              }}
                              className="rounded bg-emerald-600 px-2 py-1 text-[10px]"
                            >
                              সেভ
                            </button>
                          </div>
                        ) : (
                          <p>{m.text}</p>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                  placeholder="মেসেজ লিখুন..."
                  className="flex-1 rounded-xl border border-amber-500/30 bg-black/70 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSendChat}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-black"
                >
                  পাঠান
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: CONTROLS & PLAYERS */}
          {tab === 'CONTROLS' && (
            <div className="space-y-3 rounded-xl border border-amber-500/30 bg-[#161326] p-4">
              <div className="flex gap-2">
                <input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="প্লেয়ার নাম..."
                  className="flex-1 rounded-lg border border-slate-700 bg-black/60 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-extrabold text-black"
                >
                  সেভ
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="অনলাইন প্লেয়ার খুঁজুন..."
                  className="flex-1 rounded-lg border border-slate-700 bg-black/60 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => onRefreshPlayers?.(search)}
                  className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-bold"
                >
                  ↻ রিফ্রেশ
                </button>
              </div>
              <div className="space-y-1.5">
                {players.map((p, i) => {
                  const id = p.playerId || p.id || String(i);
                  const invited = invitedTargets.includes(id);
                  return (
                    <div key={id} className="flex items-center justify-between rounded-lg bg-black/50 px-3 py-2 text-xs">
                      <span>{p.name || 'Player'}</span>
                      <button
                        type="button"
                        disabled={invited}
                        onClick={() => onInvitePlayer?.(id)}
                        className="rounded bg-amber-500 px-2.5 py-1 font-bold text-black disabled:opacity-50"
                      >
                        {invited ? 'আমন্ত্রিত' : 'ইনভাইট'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnlineBattleModal;
