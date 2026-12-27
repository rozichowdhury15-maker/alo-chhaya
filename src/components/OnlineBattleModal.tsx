import React, { useEffect, useMemo, useState } from 'react';
import { multiplayer, type ConnectionStatus, type PlayerProfile } from '../game/multiplayer';

export interface ChatItem {
  id: string;
  sender?: PlayerProfile | { name?: string; playerId?: string };
  text: string;
  timestamp?: number;
}

export interface OnlineBattleModalProps {
  isOpen: boolean;
  onClose: () => void;
  status?: ConnectionStatus;
  onlineCount?: number;
  profile?: PlayerProfile;
  roomCode?: string | null;
  role?: 'host' | 'guest';
  opponent?: PlayerProfile | null;
  matchCount?: number;
  onSelectMatchCount?: (count: number) => void;
  onUpdateName?: (name: string) => void;
  onCreateRoom?: (code?: string) => void;
  onJoinRoom?: (code: string) => void;
  onLeaveRoom?: () => void;
  onSendChat?: (text: string) => void;
  messages?: ChatItem[];
}

const PRESET_MATCH_COUNTS = [5, 10, 30, 40];

function makeRoomCode(): string {
  return Math.random().toString(36).slice(2, 7).toUpperCase();
}

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  isOpen,
  onClose,
  status: externalStatus,
  onlineCount: externalOnlineCount = 0,
  profile: externalProfile,
  roomCode: externalRoomCode,
  role: externalRole = 'host',
  opponent: externalOpponent = null,
  matchCount: externalMatchCount = 10,
  onSelectMatchCount,
  onUpdateName,
  onCreateRoom,
  onJoinRoom,
  onLeaveRoom,
  onSendChat,
  messages: externalMessages = [],
}) => {
  const initialProfile = useMemo(() => externalProfile ?? multiplayer.getProfile(), [externalProfile]);

  const [status, setStatus] = useState<ConnectionStatus>(
    externalStatus ?? multiplayer.getStatus()
  );
  const [name, setName] = useState<string>(initialProfile?.name ?? 'Player_1000');
  const [matchCount, setMatchCount] = useState<number>(externalMatchCount);
  const [roomCode, setRoomCode] = useState<string>(externalRoomCode ?? '');
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [role, setRole] = useState<'host' | 'guest'>(externalRole);
  const [opponent, setOpponent] = useState<PlayerProfile | null>(externalOpponent);
  const [onlineCount, setOnlineCount] = useState<number>(externalOnlineCount);
  const [chatInput, setChatInput] = useState<string>('');
  const [localMessages, setLocalMessages] = useState<ChatItem[]>(externalMessages);
  const [feedback, setFeedback] = useState<string>('');

  useEffect(() => {
    if (externalStatus) setStatus(externalStatus);
  }, [externalStatus]);

  useEffect(() => {
    if (externalProfile?.name) setName(externalProfile.name);
  }, [externalProfile]);

  useEffect(() => {
    if (typeof externalMatchCount === 'number') setMatchCount(externalMatchCount);
  }, [externalMatchCount]);

  useEffect(() => {
    if (externalRoomCode !== undefined) setRoomCode(externalRoomCode ?? '');
  }, [externalRoomCode]);

  useEffect(() => {
    setRole(externalRole);
  }, [externalRole]);

  useEffect(() => {
    setOpponent(externalOpponent);
  }, [externalOpponent]);

  useEffect(() => {
    setOnlineCount(externalOnlineCount);
  }, [externalOnlineCount]);

  useEffect(() => {
    setLocalMessages(externalMessages);
  }, [externalMessages]);

  useEffect(() => {
    if (!isOpen) return;

    multiplayer.connect();
    setStatus(multiplayer.getStatus());

    multiplayer.setCallbacks({
      onStatusChange: (nextStatus) => {
        setStatus(nextStatus);
      },
      onRoomCreated: (data) => {
        setRoomCode(data.roomCode);
        setRole('host');
        setFeedback(`Room ${data.roomCode} created`);
      },
      onRoomJoined: (data) => {
        setRoomCode(data.roomCode);
        setRole(data.role);
        setFeedback(`Joined room ${data.roomCode}`);
      },
      onOpponentJoined: (p) => {
        setOpponent(p);
        setOnlineCount((c) => Math.max(2, c + 1));
        setFeedback(`${p.name} joined`);
      },
      onOpponentLeft: () => {
        setOpponent(null);
        setFeedback('Opponent left');
      },
      onChatMessage: (raw) => {
        const msg = raw as ChatItem;
        if (!msg?.text) return;
        setLocalMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
      },
      onRoomError: (err) => {
        setFeedback(err);
      },
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const inviteUrl = roomCode
    ? `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomCode)}`
    : '';

  const handleSaveName = () => {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    multiplayer.updateName(clean);
    onUpdateName?.(clean);
    setFeedback(`Name saved: ${clean}`);
  };

  const handlePickMatches = (next: number) => {
    const clamped = Math.max(1, Math.min(500, next));
    setMatchCount(clamped);
    onSelectMatchCount?.(clamped);
  };

  const handleCreateRoom = () => {
    const code = makeRoomCode();
    setRoomCode(code);
    setJoinCodeInput(code);
    setRole('host');
    setOpponent(null);
    multiplayer.createRoom(code);
    onCreateRoom?.(code);
    setFeedback(`Room created: ${code}`);
  };

  const handleJoinRoom = () => {
    const clean = joinCodeInput.trim().toUpperCase();
    if (!clean) {
      setFeedback('Enter a room code first');
      return;
    }
    setRoomCode(clean);
    setRole('guest');
    multiplayer.joinRoom(clean);
    onJoinRoom?.(clean);
    setFeedback(`Joining room: ${clean}`);
  };

  const handleLeaveRoom = () => {
    multiplayer.leaveRoom();
    onLeaveRoom?.();
    setRoomCode('');
    setOpponent(null);
    setFeedback('Left room');
  };

  const handleCopy = async (value: string, label: string) => {
    if (!value) return;
    try {
      await navigator.clipboard?.writeText(value);
      setFeedback(`${label} copied`);
    } catch {
      setFeedback(`Copy failed — ${value}`);
    }
  };

  const handleSendChat = () => {
    const clean = chatInput.trim();
    if (!clean) return;
    const item: ChatItem = {
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: { playerId: initialProfile?.playerId ?? 'me', name: name || 'You' },
      text: clean,
      timestamp: Date.now(),
    };
    setLocalMessages((prev) => [...prev, item]);
    multiplayer.sendChatMessage(clean, 'room');
    onSendChat?.(clean);
    setChatInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-lg font-bold">Online Friend Battle</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span
                className={
                  status === 'connected'
                    ? 'text-emerald-400 font-semibold'
                    : 'text-amber-400 font-semibold'
                }
              >
                {status === 'connected' ? 'Connected' : 'Reconnecting...'}
              </span>
              <span>·</span>
              <span>Online: {Math.max(onlineCount, roomCode ? (opponent ? 2 : 1) : 0)}</span>
              {roomCode && (
                <>
                  <span>·</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-amber-300">
                    {roomCode} ({role})
                  </span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-semibold hover:bg-slate-700"
          >
            ✕
          </button>
        </div>

        {feedback && (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            {feedback}
          </div>
        )}

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-sm font-semibold">Your Player Profile</div>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Player name"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={handleSaveName}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Save Name
            </button>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">Match Count / Series</div>
            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
              {matchCount} Matches
            </span>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-2">
            {PRESET_MATCH_COUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handlePickMatches(preset)}
                className={`rounded-lg py-2 text-xs font-bold ${
                  matchCount === preset
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handlePickMatches(matchCount - 1)}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-bold hover:bg-slate-700"
            >
              -
            </button>
            <span className="text-sm font-bold">{matchCount}</span>
            <button
              type="button"
              onClick={() => handlePickMatches(matchCount + 1)}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-bold hover:bg-slate-700"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => handlePickMatches(matchCount + 10)}
              className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-violet-500"
            >
              +10
            </button>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-sm font-semibold">Direct Room Code & Invite Link</div>
          <p className="mt-1 text-xs text-slate-400">
            Create a room and share the Room Code or Invite Link with your friend.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCreateRoom}
              className="flex-1 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400"
            >
              + Create Room
            </button>
            {roomCode && (
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-bold text-white hover:bg-rose-500"
              >
                Leave
              </button>
            )}
          </div>

          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="Room Code (e.g. AB12C)"
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm uppercase outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={handleJoinRoom}
              className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-400"
            >
              Join
            </button>
          </div>

          {roomCode && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopy(roomCode, 'Room code')}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
              >
                Copy Code: {roomCode}
              </button>
              <button
                type="button"
                onClick={() => void handleCopy(inviteUrl, 'Invite link')}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
              >
                Copy Invite Link
              </button>
            </div>
          )}

          <div className="mt-3 text-xs text-slate-300">
            Opponent: <span className="font-semibold">{opponent?.name ?? 'Waiting...'}</span>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="text-sm font-semibold">Room Chat</div>
          <div className="mt-2 max-h-36 space-y-1.5 overflow-y-auto rounded-lg bg-slate-900 p-2 text-xs">
            {localMessages.length === 0 ? (
              <div className="text-slate-500">No messages yet</div>
            ) : (
              localMessages.map((m) => (
                <div key={m.id}>
                  <span className="font-bold text-amber-300">
                    {m.sender?.name || 'Player'}:
                  </span>{' '}
                  <span>{m.text}</span>
                </div>
              ))
            )}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendChat();
              }}
              placeholder="Send a message..."
              className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-amber-400"
            />
            <button
              type="button"
              onClick={handleSendChat}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnlineBattleModal;
