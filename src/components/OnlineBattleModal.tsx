import React, { useMemo, useState } from 'react';

export interface OnlineBattlePlayer {
  id: string;
  name: string;
  tag?: string;
  online?: boolean;
}

export interface OnlineBattleChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp?: number;
}

export interface OnlineBattleModalProps {
  isOpen: boolean;
  lang?: 'bn' | 'en';
  connectionStatus?: string;
  profile?: { name?: string; tag?: string };
  players?: OnlineBattlePlayer[];
  friends?: OnlineBattlePlayer[];
  incomingInvites?: Array<{ id: string; from: string; roomCode?: string }>;
  activeRoomCode?: string | null;
  roomPlayers?: OnlineBattlePlayer[];
  matchCount?: number;
  lobbyMessages?: OnlineBattleChatMessage[];
  roomMessages?: OnlineBattleChatMessage[];
  onClose: () => void;
  onUpdateProfile?: (name: string) => Promise<void> | void;
  onSendFriendRequest?: (tagOrName: string) => Promise<void> | void;
  onRemoveFriend?: (id: string) => Promise<void> | void;
  onRespondInvite?: (id: string, accept: boolean) => Promise<void> | void;
  onCreateRoom?: () => Promise<string | void> | string | void;
  onJoinRoom?: (code: string) => Promise<void> | void;
  onLeaveRoom?: () => Promise<void> | void;
  onChangeMatchCount?: (count: number) => void;
  onSendLobbyMessage?: (text: string) => Promise<void> | void;
  onSendRoomMessage?: (text: string) => Promise<void> | void;
  onSendEmojiReaction?: (emojiKey: string, label: string) => Promise<void> | void;
  onReconnect?: () => Promise<void> | void;
}

const MATCH_PRESETS = [5, 10, 30, 40];
const EMOJI_REACTIONS = [
  { key: 'limp', label: 'ভয়ঙ্কর খোঁড়া', icon: '🦵' },
  { key: 'respect', label: 'সম্মান', icon: '🙏' },
  { key: 'highfive', label: 'হাই-ফাইভ', icon: '🙌' },
  { key: 'kill', label: 'খুন', icon: '⚔️' },
];

export const ChatPanel: React.FC<{
  title: string;
  messages: OnlineBattleChatMessage[];
  busy: boolean;
  onSend: (text: string) => Promise<void> | void;
}> = ({ title, messages, busy, onSend }) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;
    setDraft('');
    await onSend(text);
  };

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-950/80 p-3">
      <div className="mb-2 text-xs font-semibold text-amber-300">{title}</div>
      <div className="max-h-36 space-y-1.5 overflow-y-auto pr-1 text-xs">
        {messages.length === 0 ? (
          <div className="text-slate-400">কোনো বার্তা নেই</div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded bg-slate-900/90 px-2 py-1 text-slate-100">
              <span className="font-semibold text-amber-200">{m.sender}: </span>
              <span>{m.text}</span>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleSubmit} className="mt-2 flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="বার্তা লিখুন..."
          className="flex-1 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          className="rounded bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-50"
        >
          পাঠান
        </button>
      </form>
    </div>
  );
};

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  isOpen,
  lang = 'bn',
  connectionStatus = 'offline',
  profile,
  players = [],
  friends = [],
  incomingInvites = [],
  activeRoomCode = null,
  roomPlayers = [],
  matchCount = 10,
  lobbyMessages = [],
  roomMessages = [],
  onClose,
  onUpdateProfile,
  onSendFriendRequest,
  onRemoveFriend,
  onRespondInvite,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onChangeMatchCount,
  onSendLobbyMessage,
  onSendRoomMessage,
  onSendEmojiReaction,
  onReconnect,
}) => {
  const [nameInput, setNameInput] = useState(profile?.name ?? 'Lantern-1385');
  const [joinCode, setJoinCode] = useState('');
  const [friendQuery, setFriendQuery] = useState('');
  const [localRoomCode, setLocalRoomCode] = useState<string | null>(activeRoomCode);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveRoomCode = activeRoomCode ?? localRoomCode;

  const uniqueRoomPlayers = useMemo(() => {
    const map = new Map<string, OnlineBattlePlayer>();
    for (const p of roomPlayers) {
      if (p?.id && !map.has(p.id)) map.set(p.id, p);
    }
    return Array.from(map.values());
  }, [roomPlayers]);

  if (!isOpen) return null;

  const runAction = async (key: string, fn: () => Promise<void> | void) => {
    if (busyAction) return;
    setBusyAction(key);
    setErrorMsg(null);
    const timer = window.setTimeout(() => {
      setBusyAction((curr) => (curr === key ? null : curr));
    }, 8000);
    try {
      await fn();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'কাজটি সম্পন্ন করা যায়নি');
    } finally {
      window.clearTimeout(timer);
      setBusyAction((curr) => (curr === key ? null : curr));
    }
  };

  const copyText = async (value: string, successLabel: string) => {
    if (!value) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setFeedback(successLabel);
    } catch {
      setFeedback(`${successLabel}: ${value}`);
    }
  };

  const applyMatchCount = (nextValue: number) => {
    const clamped = Math.max(1, Math.min(100, Math.round(nextValue)));
    onChangeMatchCount?.(clamped);
    setFeedback(`ম্যাচ সংখ্যা: ${clamped}`);
  };

  const handleSaveName = () =>
    runAction('save-name', async () => {
      const trimmed = nameInput.trim();
      if (!trimmed) return;
      await onUpdateProfile?.(trimmed);
      setFeedback('নাম সংরক্ষণ হয়েছে');
    });

  const handleCopyTag = () => copyText(profile?.tag ?? 'Lantern-1385', 'ট্যাগ কপি হয়েছে');

  const handleCopyCode = () =>
    copyText(effectiveRoomCode ?? '', 'রুম কোড কপি হয়েছে');

  const handleCopyInviteLink = () => {
    const code = effectiveRoomCode ?? 'LOBBY';
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(code)}`;
    return copyText(url, 'লিংক কপি হয়েছে');
  };

  const handleJoinCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = joinCode.trim().toUpperCase();
    if (!normalized) return;
    void runAction('join-room', async () => {
      await onJoinRoom?.(normalized);
      setLocalRoomCode(normalized);
      setFeedback(`রুমে যুক্ত হয়েছে: ${normalized}`);
    });
  };

  const handleCreateRoomClick = () =>
    runAction('create-room', async () => {
      const created = await onCreateRoom?.();
      const code =
        typeof created === 'string' && created.trim()
          ? created.trim().toUpperCase()
          : Math.random().toString(36).slice(2, 8).toUpperCase();
      setLocalRoomCode(code);
      await handleCopyInviteLink();
      setFeedback(`রুম তৈরি হয়েছে: ${code}`);
    });

  const handleLeaveRoomClick = () =>
    runAction('leave-room', async () => {
      await onLeaveRoom?.();
      setLocalRoomCode(null);
      setFeedback('রুম বাতিল করা হয়েছে');
    });

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
      style={{ pointerEvents: 'auto' }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-400/40 bg-slate-900 p-4 text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <h2 className="text-base font-bold text-amber-300">
              {lang === 'en' ? 'Online Friend Battle' : 'অনলাইন বন্ধু যুদ্ধ'}
            </h2>
            <div className="text-xs text-slate-300">
              স্ট্যাটাস: {connectionStatus} {profile?.tag ? `• ${profile.tag}` : ''}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onReconnect && (
              <button
                type="button"
                onClick={() => void runAction('reconnect', onReconnect)}
                disabled={Boolean(busyAction)}
                className="rounded-lg border border-amber-400/50 px-2.5 py-1 text-xs text-amber-200 disabled:opacity-50"
              >
                পুনরায় যুক্ত
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white"
            >
              বন্ধ
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-3 flex items-center justify-between rounded-lg border border-rose-500/60 bg-rose-950/70 px-3 py-2 text-xs text-rose-200">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="rounded bg-rose-700 px-2 py-0.5 text-white"
            >
              ঠিক আছে
            </button>
          </div>
        )}

        {feedback && (
          <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-3 py-1.5 text-xs text-emerald-200">
            {feedback}
          </div>
        )}

        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="flex gap-2">
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
              placeholder="খেলোয়াড়ের নাম"
            />
            <button
              type="button"
              onClick={() => void handleSaveName()}
              disabled={busyAction === 'save-name'}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-50"
            >
              নাম সংরক্ষণ
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopyTag()}
              className="rounded-lg border border-slate-600 px-2.5 py-1.5 text-xs hover:bg-slate-800"
            >
              ট্যাগ কপি
            </button>
            <button
              type="button"
              onClick={() => void handleCreateRoomClick()}
              disabled={busyAction === 'create-room'}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-50"
            >
              + রুম তৈরি ও লিংক কপি
            </button>
          </div>
        </div>

        <form onSubmit={handleJoinCodeSubmit} className="mt-3 flex flex-wrap gap-2">
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="রুম কোড (যেমন ST5YE9)"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs uppercase text-white"
          />
          <button
            type="submit"
            disabled={busyAction === 'join-room' || !joinCode.trim()}
            className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 disabled:opacity-50"
          >
            যুক্ত হন
          </button>
          {effectiveRoomCode && (
            <>
              <button
                type="button"
                onClick={() => void handleCopyCode()}
                className="rounded-lg border border-slate-600 px-2.5 py-1.5 text-xs"
              >
                কোড: {effectiveRoomCode}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyInviteLink()}
                className="rounded-lg border border-slate-600 px-2.5 py-1.5 text-xs"
              >
                লিংক কপি করুন
              </button>
              <button
                type="button"
                onClick={() => void handleLeaveRoomClick()}
                disabled={busyAction === 'leave-room'}
                className="rounded-lg bg-rose-700 px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50"
              >
                বাতিল
              </button>
            </>
          )}
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs">
          <span className="text-slate-300">ম্যাচ সংখ্যা:</span>
          {MATCH_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyMatchCount(preset)}
              className={`rounded px-2.5 py-1 font-semibold ${
                matchCount === preset ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200'
              }`}
            >
              {preset}
            </button>
          ))}
          <button
            type="button"
            onClick={() => applyMatchCount(matchCount - 1)}
            className="rounded bg-slate-800 px-2 py-1"
          >
            -
          </button>
          <span className="px-1 font-bold text-amber-300">{matchCount}</span>
          <button
            type="button"
            onClick={() => applyMatchCount(matchCount + 1)}
            className="rounded bg-slate-800 px-2 py-1"
          >
            +
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {EMOJI_REACTIONS.map((item) => (
            <button
              key={item.key}
              type="button"
              disabled={busyAction === `emoji-${item.key}`}
              onClick={() =>
                void runAction(`emoji-${item.key}`, async () => {
                  await onSendEmojiReaction?.(item.key, item.label);
                  setFeedback(`আপনি পাঠিয়েছেন ${item.label}`);
                })
              }
              className="rounded-lg border border-amber-400/40 bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 disabled:opacity-50"
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs">
            <div className="mb-1.5 font-semibold text-amber-300">
              রুমের খেলোয়াড় ({uniqueRoomPlayers.length})
            </div>
            <div className="space-y-1">
              {uniqueRoomPlayers.length === 0 ? (
                <div className="text-slate-400">কেউ নেই</div>
              ) : (
                uniqueRoomPlayers.map((p) => (
                  <div key={p.id} className="rounded bg-slate-900 px-2 py-1">
                    {p.name}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs">
            <div className="mb-1.5 font-semibold text-amber-300">
              বন্ধু ও অনলাইন ({friends.length + players.length})
            </div>
            <div className="flex gap-1.5">
              <input
                value={friendQuery}
                onChange={(e) => setFriendQuery(e.target.value)}
                placeholder="ট্যাগ বা নাম"
                className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs"
              />
              <button
                type="button"
                disabled={!friendQuery.trim() || Boolean(busyAction)}
                onClick={() =>
                  void runAction('add-friend', async () => {
                    await onSendFriendRequest?.(friendQuery.trim());
                    setFriendQuery('');
                    setFeedback('রিকোয়েস্ট পাঠানো হয়েছে');
                  })
                }
                className="rounded bg-amber-500 px-2 py-1 font-semibold text-slate-950 disabled:opacity-50"
              >
                যোগ
              </button>
            </div>
            <div className="mt-2 max-h-24 space-y-1 overflow-y-auto">
              {friends.map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded bg-slate-900 px-2 py-1">
                  <span>{f.name}</span>
                  {onRemoveFriend && (
                    <button
                      type="button"
                      onClick={() => void onRemoveFriend(f.id)}
                      className="text-rose-400"
                    >
                      বাদ
                    </button>
                  )}
                </div>
              ))}
              {incomingInvites.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded bg-slate-900 px-2 py-1">
                  <span>{inv.from}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => void onRespondInvite?.(inv.id, true)}
                      className="rounded bg-emerald-600 px-1.5 py-0.5"
                    >
                      হ্যাঁ
                    </button>
                    <button
                      type="button"
                      onClick={() => void onRespondInvite?.(inv.id, false)}
                      className="rounded bg-rose-700 px-1.5 py-0.5"
                    >
                      না
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <ChatPanel
            title="লবি চ্যাট"
            messages={lobbyMessages}
            busy={busyAction === 'lobby-chat'}
            onSend={(text) =>
              runAction('lobby-chat', async () => {
                await onSendLobbyMessage?.(text);
              })
            }
          />
          <ChatPanel
            title="রুম চ্যাট"
            messages={roomMessages}
            busy={busyAction === 'room-chat'}
            onSend={(text) =>
              runAction('room-chat', async () => {
                await onSendRoomMessage?.(text);
              })
            }
          />
        </div>
      </div>
    </div>
  );
};

export default OnlineBattleModal;
