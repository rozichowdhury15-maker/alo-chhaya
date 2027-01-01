import React, { useState, useRef, useEffect } from 'react';

export type GroupLobbyDurationSec = 10 | 20 | 30 | 40 | 50 | 60;
export type RoomRangeOption = '5-10' | '10-20' | '30-40' | '50' | '50+';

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
    mode?: 'DUO' | 'ARENA50' | 'CUSTOM';
    timerSec?: GroupLobbyDurationSec;
    matches?: number;
    roomRange?: RoomRangeOption;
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

const TIMERS_6: GroupLobbyDurationSec[] = [10, 20, 30, 40, 50, 60];
const MATCH_OPTIONS = [1, 3, 5, 7, 10];

const ROOM_RANGES: Array<{ key: RoomRangeOption; label: string; maxPlayers: number }> = [
  { key: '5-10', label: '৫–১০', maxPlayers: 10 },
  { key: '10-20', label: '১০–২০', maxPlayers: 20 },
  { key: '30-40', label: '৩০–৪০', maxPlayers: 40 },
  { key: '50', label: '৫০', maxPlayers: 50 },
  { key: '50+', label: '৫০+', maxPlayers: 100 },
];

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
  const [tab, setTab] = useState<'ALL' | 'ARENA50' | 'CHAT' | 'INFO'>('ALL');
  const [timerSec, setTimerSec] = useState<GroupLobbyDurationSec>(groupLobby?.durationSec || 30);
  const [matches, setMatches] = useState<number>(matchCount);
  const [roomRange, setRoomRange] = useState<RoomRangeOption>('50');
  const [customRoomCode, setCustomRoomCode] = useState<string>(activeRoomCode || '');
  const [roomTitle, setRoomTitle] = useState<string>('আলোছায়া ব্যাটল রুম');
  const [activeCode, setActiveCode] = useState<string | null>(activeRoomCode || null);
  const [joinCode, setJoinCode] = useState<string>(initialJoinCode);
  const [playerName, setPlayerName] = useState<string>(profile?.name || 'Player');
  const [search, setSearch] = useState<string>('');
  const [voiceOn, setVoiceOn] = useState<boolean>(false);
  const [joinedArena, setJoinedArena] = useState<boolean>(false);
  const [chatText, setChatText] = useState<string>('');
  const [localMessages, setLocalMessages] = useState<
    Array<{ id: string; sender: string; text: string; isMe?: boolean }>
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [lastEmote, setLastEmote] = useState<string | null>(latestLobbyEmote?.emote || null);
  const [banner, setBanner] = useState<string>('টাইমার ও রুম কোড সেট করে তৈরি করুন');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMatches(matchCount);
  }, [matchCount]);

  useEffect(() => {
    if (activeRoomCode !== undefined) {
      setActiveCode(activeRoomCode);
      if (activeRoomCode) setCustomRoomCode(activeRoomCode);
    }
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

  const rangeObj = ROOM_RANGES.find((r) => r.key === roomRange) || ROOM_RANGES[3];

  const selectTimer = (sec: GroupLobbyDurationSec) => {
    setTimerSec(sec);
    onSelectGroupDuration?.(sec);
    setBanner(`টাইমার ${sec} সেকেন্ড সিলেক্ট হয়েছে`);
  };

  const selectMatchCount = (n: number) => {
    setMatches(n);
    onChangeMatchCount?.(n);
    setBanner(`ম্যাচ সংখ্যা: ${n}`);
  };

  const createCustomRoom = (mode: 'DUO' | 'ARENA50' | 'CUSTOM' = 'CUSTOM') => {
    const cleanCode =
      customRoomCode.trim().toUpperCase() ||
      `${mode === 'ARENA50' ? 'A50' : 'LS'}-${Math.floor(1000 + Math.random() * 9000)}`;
    setCustomRoomCode(cleanCode);
    setActiveCode(cleanCode);
    onCreateRoom?.({
      roomCode: cleanCode,
      mode,
      timerSec,
      matches,
      roomRange,
      maxPlayers: rangeObj.maxPlayers,
      roomTitle: roomTitle.trim() || 'আলোছায়া রুম',
    });
    setBanner(`রুম তৈরি হয়েছে: ${cleanCode} (${rangeObj.label} জন, ${timerSec}s, ${matches} ম্যাচ)`);
  };

  const deleteRoomOrMatch = () => {
    onDeleteMatch?.(activeCode);
    onCancelRoom?.();
    onLeaveGroupLobby?.();
    setActiveCode(null);
    setJoinedArena(false);
    setBanner('রুম / ম্যাচ ডিলিট করা হয়েছে');
  };

  const joinArena = () => {
    setJoinedArena(true);
    onJoinGroupLobby?.(timerSec);
    setBanner(`50-Player Arena-এ যুক্ত হয়েছেন (${timerSec}s টাইমার)`);
  };

  const sendEmote = (em: string) => {
    setLastEmote(em);
    onSendLobbyEmote?.(em);
    setBanner(`ইমোজি পাঠানো হয়েছে: ${em}`);
  };

  const sendChat = () => {
    const t = chatText.trim();
    if (!t) return;
    onSendLobbyMessage?.(t);
    if (lobbyMessages.length === 0) {
      setLocalMessages((prev) => [
        ...prev,
        { id: String(Date.now()), sender: playerName || 'Player', text: t, isMe: true },
      ]);
    }
    setChatText('');
  };

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    onToggleVoice?.(next);
    setBanner(next ? 'ভয়েস মাইক চালু' : 'ভয়েস মাইক বন্ধ');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm">
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-amber-500/60 bg-gradient-to-b from-[#1a152c] via-[#0e0d1a] to-[#07070e] text-amber-50 shadow-[0_0_40px_rgba(245,158,11,0.25)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-amber-500/30 bg-[#1e1733] px-4 py-3">
          <div>
            <h2 className="text-base font-extrabold tracking-wide text-amber-400">
              LIGHT &amp; SHADOW — Online Battle &amp; 50-Player Lobby
            </h2>
            <p className="text-[11px] text-amber-200/80">
              {connectionStatus === 'connected' ? '● Online' : connectionStatus} • Timer: {timerSec}s • Range: {rangeObj.label}
              {activeCode ? ` • Room: ${activeCode}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoice}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                voiceOn ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-amber-200'
              }`}
            >
              {voiceOn ? '🎤 Mic On' : '🔇 Mic Off'}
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

        {/* Notice */}
        <div className="flex items-center justify-between border-b border-amber-500/20 bg-amber-500/10 px-4 py-1.5 text-xs text-amber-200">
          <span className="truncate">{notice || banner}</span>
          {lastEmote && <span className="ml-2 rounded bg-black/50 px-2 py-0.5 text-base">{lastEmote}</span>}
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-4 border-b border-amber-500/25 bg-[#131020] text-xs font-bold">
          {[
            ['ALL', '⚔️ রুম ও কন্ট্রোল'],
            ['ARENA50', '👥 50-Player Lobby'],
            ['CHAT', '💬 চ্যাট ও ৫০ ইমোজি'],
            ['INFO', '📋 সব বিবরণ'],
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
          {tab === 'ALL' && (
            <>
              {/* Custom Room Code + Range + Create/Delete */}
              <div className="space-y-3 rounded-xl border border-amber-500/35 bg-[#161326] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-amber-300">নিজের ইচ্ছামতো রুম কোড ও সাইজ</span>
                  <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                    {activeCode ? `সক্রিয়: ${activeCode}` : 'রুম তৈরি হয়নি'}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    value={customRoomCode}
                    onChange={(e) => setCustomRoomCode(e.target.value)}
                    placeholder="কাস্টম রুম কোড লিখুন (যেমন: MITHU50)"
                    className="rounded-lg border border-amber-500/30 bg-black/65 px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={roomTitle}
                    onChange={(e) => setRoomTitle(e.target.value)}
                    placeholder="রুমের নাম..."
                    className="rounded-lg border border-slate-700 bg-black/65 px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ROOM_RANGES.map((r) => (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => {
                        setRoomRange(r.key);
                        setBanner(`রুম সাইজ সিলেক্ট: ${r.label} জন`);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        roomRange === r.key ? 'bg-amber-500 text-black' : 'bg-slate-800 text-amber-100'
                      }`}
                    >
                      {r.label} জন
                    </button>
                  ))}
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-bold text-slate-300">টাইমার সিলেক্ট করুন (10s – 60s): {timerSec}s</p>
                  <div className="grid grid-cols-6 gap-1.5">
                    {TIMERS_6.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => selectTimer(sec)}
                        className={`rounded-lg py-2 text-xs font-extrabold ${
                          timerSec === sec ? 'bg-emerald-500 text-black' : 'bg-slate-800 text-amber-100'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {MATCH_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => selectMatchCount(n)}
                      className={`rounded-lg px-3 py-1 text-xs font-bold ${
                        matches === n ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {n} ম্যাচ
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => createCustomRoom('CUSTOM')}
                    className="rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-2.5 text-xs font-extrabold text-black"
                  >
                    + রুম তৈরি করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!joinCode.trim()) return;
                      onJoinRoomCode?.(joinCode.trim());
                      setBanner(`কোডে জয়েন পাঠানো হয়েছে: ${joinCode.trim()}`);
                    }}
                    className="rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white"
                  >
                    কোডে ঢুকুন
                  </button>
                  <button
                    type="button"
                    onClick={deleteRoomOrMatch}
                    className="rounded-xl bg-rose-700 py-2.5 text-xs font-bold text-white"
                  >
                    🗑 ম্যাচ / রুম ডিলিট
                  </button>
                </div>

                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="অন্যের রুম কোড দিয়ে জয়েন করতে এখানে লিখুন..."
                  className="w-full rounded-lg border border-slate-700 bg-black/65 px-3 py-2 text-xs text-white"
                />
              </div>

              {/* Players & Name */}
              <div className="space-y-2.5 rounded-xl border border-slate-800 bg-[#161326] p-3.5">
                <div className="flex gap-2">
                  <input
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="আপনার নাম..."
                    className="flex-1 rounded-lg border border-slate-700 bg-black/65 px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = playerName.trim() || 'Player';
                      setPlayerName(clean);
                      onSaveName?.(clean);
                      setBanner(`নাম সেভ হয়েছে: ${clean}`);
                    }}
                    className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-extrabold text-black"
                  >
                    নাম সেভ
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-300">অনলাইন প্লেয়ার ({players.length})</span>
                  <div className="flex gap-1.5">
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="খুঁজুন..."
                      className="w-28 rounded border border-slate-700 bg-black/65 px-2 py-1 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => onRefreshPlayers?.(search)}
                      className="rounded bg-slate-800 px-2.5 py-1 text-[11px] font-bold"
                    >
                      ↻
                    </button>
                  </div>
                </div>

                {players.length === 0 ? (
                  <p className="py-2 text-center text-xs text-slate-400">এখনো কোনো অনলাইন প্লেয়ার তালিকাভুক্ত নেই</p>
                ) : (
                  players.map((p, i) => {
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
                  })
                )}
              </div>
            </>
          )}

          {tab === 'ARENA50' && (
            <div className="space-y-4 rounded-xl border border-amber-500/40 bg-[#161326] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-amber-300">50-Player Group Lobby</h3>
                  <p className="text-xs text-slate-400">
                    {joinedArena ? '● Arena Joined' : 'Open seats'} • {groupLobby?.playersCount ?? 0}/{groupLobby?.maxPlayers ?? 50}
                  </p>
                </div>
                <span className="rounded-lg bg-amber-500/20 px-3 py-1 text-sm font-extrabold text-amber-200">
                  {timerSec}s
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {TIMERS_6.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => selectTimer(sec)}
                    className={`rounded-xl py-3 text-xs font-extrabold ${
                      timerSec === sec
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-black'
                        : 'bg-slate-800 text-amber-100'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => createCustomRoom('ARENA50')}
                  className="rounded-xl bg-amber-500 py-3 text-xs font-extrabold text-black"
                >
                  + 50-Player Room
                </button>
                <button
                  type="button"
                  onClick={joinArena}
                  className="rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white"
                >
                  Join 50-Player Arena
                </button>
                <button
                  type="button"
                  onClick={deleteRoomOrMatch}
                  className="rounded-xl bg-rose-600 py-3 text-xs font-extrabold text-white"
                >
                  Leave / Delete
                </button>
              </div>
            </div>
          )}

          {tab === 'CHAT' && (
            <div className="flex h-[54vh] flex-col space-y-2.5">
              <div className="grid max-h-28 grid-cols-10 gap-1 overflow-y-auto rounded-xl border border-amber-500/25 bg-black/50 p-2">
                {EMOTES_50.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => sendEmote(em)}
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
                  onKeyDown={(e) => e.key === 'Enter' && sendChat()}
                  placeholder="মেসেজ লিখুন..."
                  className="flex-1 rounded-xl border border-amber-500/30 bg-black/70 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={sendChat}
                  className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-black"
                >
                  পাঠান
                </button>
              </div>
            </div>
          )}

          {tab === 'INFO' && (
            <div className="space-y-3 rounded-xl border border-amber-500/35 bg-[#161326] p-4 text-xs">
              <h3 className="text-sm font-extrabold text-amber-400">LIGHT &amp; SHADOW — গেমের সব বিবরণ</h3>
              <ul className="space-y-1.5 text-slate-200">
                <li>• প্লেয়ার নাম: <strong>{playerName}</strong></li>
                <li>• কানেকশন স্ট্যাটাস: <strong>{connectionStatus}</strong></li>
                <li>• সক্রিয় রুম কোড: <strong>{activeCode || 'নেই'}</strong></li>
                <li>• রুম সাইজ রেঞ্জ: <strong>{rangeObj.label} জন (ম্যাক্স {rangeObj.maxPlayers})</strong></li>
                <li>• টাইমার: <strong>{timerSec} সেকেন্ড</strong> (10s, 20s, 30s, 40s, 50s, 60s সমর্থিত)</li>
                <li>• ম্যাচ সংখ্যা: <strong>{matches} ম্যাচ</strong></li>
                <li>• ভয়েস মাইক: <strong>{voiceOn ? 'চালু' : 'বন্ধ'}</strong></li>
                <li>• চ্যাট ও ইমোজি: <strong>৫০টি কুইক ইমোজি + এডিট/ডিলিট মেসেজ</strong></li>
                <li>• ম্যাচ/রুম ডিলিট: <strong>যেকোনো সময় বাতিল বা ডিলিট করা যাবে</strong></li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnlineBattleModal;
