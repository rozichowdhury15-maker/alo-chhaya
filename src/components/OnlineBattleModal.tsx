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

const fmtTime = (sec: number) => {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  profile,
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
  const tag = profile?.playerId || '#39CE';
  const [matches, setMatches] = useState<number>(matchCount || 40);
  const [roomCode, setRoomCode] = useState<string | null>(activeRoomCode || null);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [search, setSearch] = useState('');
  const [voiceOn, setVoiceOn] = useState(false);

  // Special focus: Timer select + delete
  const [selectedTimer, setSelectedTimer] = useState<GroupLobbyDurationSec | null>(
    groupLobby?.durationSec || 10
  );
  const [timerLeft, setTimerLeft] = useState<number>(groupLobby?.durationSec || 10);
  const [timerActive, setTimerActive] = useState(false);

  // Special focus: Message assistant when alone
  const [assistantEnabled, setAssistantEnabled] = useState(true);
  const [emoteToast, setEmoteToast] = useState<string | null>(null);
  const [copiedToast, setCopiedToast] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [localMsgs, setLocalMsgs] = useState<
    Array<{ id: string; sender: string; text: string; time: string; isMe?: boolean }>
  >([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeRoomCode !== undefined) setRoomCode(activeRoomCode);
  }, [activeRoomCode]);

  useEffect(() => {
    if (latestLobbyEmote?.emote) setEmoteToast(`আপনি পাঠিয়েছেন ${latestLobbyEmote.emote}`);
  }, [latestLobbyEmote]);

  useEffect(() => {
    if (!timerActive || selectedTimer === null) return;
    const id = window.setInterval(() => {
      setTimerLeft((prev) => {
        if (prev <= 1) {
          setTimerActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerActive, selectedTimer]);

  const messages =
    lobbyMessages.length > 0
      ? lobbyMessages.map((m, i) => ({
          id: m.id || String(i),
          sender: m.sender || 'আপনি',
          text: m.text || '',
          time: m.time || '',
          isMe: m.isMe ?? true,
        }))
      : localMsgs;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const setMatchesSafe = (n: number) => {
    const safe = Math.max(1, n);
    setMatches(safe);
    onChangeMatchCount?.(safe);
  };

  const handleTimerSelect = (sec: GroupLobbyDurationSec) => {
    setSelectedTimer(sec);
    setTimerLeft(sec);
    setTimerActive(true);
    onSelectGroupDuration?.(sec);
    onJoinGroupLobby?.(sec);
  };

  const handleDeleteTimer = () => {
    setSelectedTimer(null);
    setTimerLeft(0);
    setTimerActive(false);
    onSelectGroupDuration?.(null);
    onLeaveGroupLobby?.();
  };

  const handleCreateRoom = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i += 1) code += chars[Math.floor(Math.random() * chars.length)];
    setRoomCode(code);
    onCreateRoom?.({ roomCode: code, timerSec: selectedTimer || 10, matches });
  };

  const copyText = (txt: string) => {
    navigator.clipboard?.writeText?.(txt).catch(() => {});
    setCopiedToast('Copied');
    window.setTimeout(() => setCopiedToast(null), 1500);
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
      if (assistantEnabled && players.length === 0) {
        const reply =
          selectedTimer !== null
            ? `অ্যাসিস্ট্যান্ট: লবিতে আপনি একা আছেন। টাইমার ${selectedTimer}সে সেট আছে—রুম কোড শেয়ার করুন বা 50-Player Arena-এ অপেক্ষা করুন।`
            : 'অ্যাসিস্ট্যান্ট: লবিতে আপনি একা আছেন। আগে একটি টাইমার (10s–60s) সিলেক্ট করে রুম তৈরি করুন।';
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
            <h2 className="text-sm font-extrabold text-white">অনলাইন বন্ধু যুদ্ধ</h2>
            <p className="text-[11px] text-emerald-300">
              ● সার্ভার সংযুক্ত • অনলাইন: {players.length}
              {notice ? ` • ${notice}` : ''}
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

        <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5">
          {/* Profile */}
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
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 py-2.5 text-xs font-extrabold text-slate-950"
            >
              নাম সংরক্ষণ
            </button>
          </div>

          {/* Match count */}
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
                  onClick={() => setMatchesSafe(n)}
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
              <button type="button" onClick={() => setMatchesSafe(matches - 1)} className="flex-1 rounded bg-slate-800 py-1.5 text-xs font-bold">
                −
              </button>
              <span className="px-2 text-xs font-extrabold">{matches}</span>
              <button type="button" onClick={() => setMatchesSafe(matches + 1)} className="flex-1 rounded bg-slate-800 py-1.5 text-xs font-bold">
                +
              </button>
              <button type="button" onClick={() => setMatchesSafe(matches + 10)} className="rounded bg-indigo-600 px-2.5 py-1.5 text-xs font-extrabold text-white">
                +১০
              </button>
            </div>
          </div>

          {/* Special Focus: Timer Select + Delete */}
          <div className="space-y-2.5 rounded-xl border border-amber-400/35 bg-[#171c36] p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-extrabold text-amber-300">বিশেষ গুরুত্ব: টাইমার সিলেক্ট ও ডিলিট</p>
                <p className="text-[11px] text-slate-300">
                  {selectedTimer !== null ? `সিলেক্ট: ${selectedTimer}সে • কাউন্টডাউন: ${fmtTime(timerLeft)}` : 'টাইমার ডিলিট করা আছে'}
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
              {TIMERS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleTimerSelect(sec)}
                  className={`rounded-xl py-2.5 text-xs font-extrabold ${
                    selectedTimer === sec
                      ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950'
                      : 'bg-slate-800 text-slate-100'
                  }`}
                >
                  {sec}সে
                </button>
              ))}
              <div className="flex items-center justify-center rounded-xl border border-slate-700 bg-black/50 font-mono text-xs font-extrabold text-amber-300">
                ⏱ {fmtTime(timerLeft)}
              </div>
            </div>
          </div>

          {/* Room Code */}
          <div className="space-y-2 rounded-xl border border-indigo-400/25 bg-[#191f3d] p-3.5">
            <button
              type="button"
              onClick={handleCreateRoom}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-extrabold text-white"
            >
              + রুম তৈরি ও লিংক কপি
            </button>
            {roomCode && (
              <div className="space-y-2 rounded-xl border border-indigo-400/35 bg-black/45 p-3">
                <p className="font-mono text-xl font-black tracking-widest text-white">{roomCode}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => copyText(roomCode)} className="rounded-lg bg-slate-800 py-2 text-xs font-bold">
                    📋 কোড কপি
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteMatch?.(roomCode);
                      onCancelRoom?.();
                      setRoomCode(null);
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

          {/* Players */}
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
              {copiedToast && <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px]">{copiedToast}</span>}
            </div>
            {emoteToast && (
              <div className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200">
                {emoteToast}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {EMOTES.map((em) => (
                <button
                  key={em.label}
                  type="button"
                  onClick={() => {
                    setEmoteToast(`আপনি পাঠিয়েছেন ${em.label}`);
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
                            {m.sender} {m.isMe ? tag : ''} {m.time}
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
                                  setLocalMsgs((prev) => prev.filter((x) => x.id !== m.id));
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
                                  setLocalMsgs((prev) => prev.map((x) => (x.id === m.id ? { ...x, text: t } : x)));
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
                    onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                    placeholder="এখানে মেসেজ লিখুন..."
                    className="flex-1 rounded-xl border border-slate-700 bg-black/50 px-3 py-2 text-xs text-white"
                  />
                  <button type="button" onClick={handleSendChat} className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">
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
