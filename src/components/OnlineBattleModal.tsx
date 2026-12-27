import React, { useEffect, useMemo, useState } from 'react';
import type {
  ConnectionStatus,
  FriendEntry,
  LobbyMessage,
  PlayerProfile,
  RoomInvite,
} from '../game/multiplayer';
import { ChatPanel } from './ChatPanel';

export interface OnlineBattleModalProps {
  isOpen: boolean;
  onClose: () => void;
  connectionStatus: ConnectionStatus;
  onlineCount: number;
  profile: PlayerProfile;
  onUpdateName: (name: string) => void;
  matchCount: number;
  onSelectMatchCount: (count: number) => void;
  roomCode: string | null;
  role: 'host' | 'guest';
  opponent: PlayerProfile | null;
  onJoinCodeSubmit: (code: string) => void;
  onCreateRoom?: () => void;
  onLeaveRoom: () => void;
  friends: FriendEntry[];
  onlinePlayers: PlayerProfile[];
  onAddFriend: (player: PlayerProfile) => void;
  onRemoveFriend: (playerId: string) => void;
  onSendInvite: (player: PlayerProfile) => void;
  incomingInvites: RoomInvite[];
  onAcceptInvite: (invite: RoomInvite) => void;
  onDeclineInvite: (inviteId: string) => void;
  lobbyMessages: LobbyMessage[];
  roomMessages: LobbyMessage[];
  onSendLobbyChat: (text: string) => void;
  onSendRoomChat: (text: string) => void;
  onStartBattle: () => void;
  errorMessage: string | null;
}

const PRESET_MATCH_COUNTS = [5, 10, 30, 40];
const QUICK_EMOJIS = ['😀', '🔥', '👍', '⚡', '🎯'];

function generateRoomCode(): string {
  return Math.random().toString(36).slice(2, 7).toUpperCase();
}

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  isOpen,
  onClose,
  connectionStatus,
  onlineCount,
  profile,
  onUpdateName,
  matchCount,
  onSelectMatchCount,
  roomCode,
  role,
  opponent,
  onJoinCodeSubmit,
  onCreateRoom,
  onLeaveRoom,
  friends,
  onlinePlayers,
  onAddFriend,
  onRemoveFriend,
  onSendInvite,
  incomingInvites,
  onAcceptInvite,
  onDeclineInvite,
  lobbyMessages,
  roomMessages,
  onSendLobbyChat,
  onSendRoomChat,
  onStartBattle,
  errorMessage,
}) => {
  const [nameInput, setNameInput] = useState(profile.name);
  const [joinCodeInput, setJoinCodeInput] = useState(roomCode ?? '');
  const [friendSearch, setFriendSearch] = useState('');
  const [activeChatTab, setActiveChatTab] = useState<'lobby' | 'room'>('lobby');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [localNotice, setLocalNotice] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    setNameInput(profile.name);
  }, [profile.name]);

  useEffect(() => {
    if (roomCode) {
      setJoinCodeInput(roomCode);
      setActiveChatTab('room');
    }
  }, [roomCode]);

  const inviteLink = useMemo(() => {
    const code = (roomCode || joinCodeInput || '').trim().toUpperCase();
    if (!code || typeof window === 'undefined') return '';
    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    return url.toString();
  }, [roomCode, joinCodeInput]);

  const friendIds = useMemo(() => new Set(friends.map((f) => f.playerId)), [friends]);

  const filteredOnlinePlayers = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    return onlinePlayers.filter((p) => {
      if (p.playerId === profile.playerId) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.playerId.toLowerCase().includes(q);
    });
  }, [onlinePlayers, profile.playerId, friendSearch]);

  if (!isOpen) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 24);
    if (!cleaned) return;
    onUpdateName(cleaned);
    setLocalNotice(`Name updated: ${cleaned}`);
  };

  const triggerCreateRoom = () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const nextCode = generateRoomCode();
      setJoinCodeInput(nextCode);
      setLocalNotice(`Room code ready: ${nextCode}`);
      if (onCreateRoom) {
        onCreateRoom();
      } else {
        onJoinCodeSubmit(nextCode);
      }
    } finally {
      setTimeout(() => setIsBusy(false), 350);
    }
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned) {
      setLocalNotice('Enter a room code first.');
      return;
    }
    setIsBusy(true);
    try {
      setLocalNotice(`Joining room ${cleaned}...`);
      onJoinCodeSubmit(cleaned);
    } finally {
      setTimeout(() => setIsBusy(false), 350);
    }
  };

  const copyText = async (value: string, type: 'code' | 'invite') => {
    if (!value) return;
    try {
      await navigator.clipboard?.writeText(value);
      if (type === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedInvite(true);
        setTimeout(() => setCopiedInvite(false), 1800);
      }
      setLocalNotice(type === 'code' ? 'Room code copied.' : 'Invite link copied.');
    } catch {
      setLocalNotice(value);
    }
  };

  const sendEmojiReaction = (emoji: string) => {
    if (activeChatTab === 'room' && roomCode) {
      onSendRoomChat(emoji);
    } else {
      onSendLobbyChat(emoji);
    }
  };

  const statusLabel =
    connectionStatus === 'connected'
      ? 'Connected'
      : connectionStatus === 'connecting'
        ? 'Connecting...'
        : 'Reconnecting / Ready';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Online Friend Battle"
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-amber-500/30 bg-slate-900 p-4 text-slate-100 shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-bold text-amber-300">Online Friend Battle</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
              <span
                className={`rounded-full px-2.5 py-0.5 font-semibold ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {statusLabel}
              </span>
              <span>Online: {onlineCount}</span>
              {roomCode && (
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-amber-200">
                  Room: {roomCode} ({role})
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
          >
            Close
          </button>
        </div>

        {(errorMessage || localNotice) && (
          <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
            {errorMessage || localNotice}
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <form
              onSubmit={handleSaveName}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5"
            >
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Your Player Name
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter player name"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
                >
                  Save Name
                </button>
              </div>
            </form>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Match Count / Series
                </span>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-bold text-amber-300">
                  {matchCount} Matches
                </span>
              </div>
              <div className="mt-2.5 grid grid-cols-4 gap-2">
                {PRESET_MATCH_COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onSelectMatchCount(count)}
                    className={`rounded-lg py-2 text-xs font-bold ${
                      matchCount === count
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectMatchCount(Math.max(1, matchCount - 1))}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-bold hover:bg-slate-700"
                >
                  -
                </button>
                <span className="flex-1 text-center text-sm font-bold">{matchCount}</span>
                <button
                  type="button"
                  onClick={() => onSelectMatchCount(matchCount + 1)}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-bold hover:bg-slate-700"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMatchCount(matchCount + 10)}
                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-bold text-white hover:bg-violet-500"
                >
                  +10
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Direct Room Code & Invite Link
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={triggerCreateRoom}
                    className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
                  >
                    + Create Room
                  </button>
                  {roomCode && (
                    <button
                      type="button"
                      onClick={onLeaveRoom}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
                    >
                      Leave
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleJoinSubmit} className="mt-2.5 flex gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Room code (e.g. AB12C)"
                  className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm uppercase text-white outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  className="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-400 disabled:opacity-60"
                >
                  Join
                </button>
              </form>

              <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void copyText((roomCode || joinCodeInput).trim().toUpperCase(), 'code')
                  }
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
                >
                  {copiedCode
                    ? 'Copied Code'
                    : `Copy Code: ${roomCode || joinCodeInput || '---'}`}
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(inviteLink, 'invite')}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700"
                >
                  {copiedInvite ? 'Copied Link' : 'Copy Invite Link'}
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                <span className="text-slate-300">
                  Opponent: <strong className="text-white">{opponent?.name || 'Waiting...'}</strong>
                </span>
                <button
                  type="button"
                  onClick={onStartBattle}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                >
                  Start Battle
                </button>
              </div>
            </div>

            {incomingInvites.length > 0 && (
              <div className="rounded-xl border border-indigo-500/40 bg-indigo-950/30 p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                  Incoming Invites
                </div>
                <div className="mt-2 space-y-2">
                  {incomingInvites.map((invite) => (
                    <div
                      key={invite.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 p-2 text-xs"
                    >
                      <span>
                        <strong>{invite.from.name}</strong> → Room <code>{invite.roomCode}</code>
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAcceptInvite(invite)}
                          className="rounded bg-emerald-500 px-2.5 py-1 font-bold text-slate-950"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeclineInvite(invite.id)}
                          className="rounded bg-slate-700 px-2.5 py-1 font-semibold text-slate-200"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Friends & Online Players
                </span>
                <input
                  type="text"
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                  placeholder="Search player..."
                  className="w-40 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>

              <div className="mt-2.5 max-h-44 space-y-1.5 overflow-y-auto">
                {filteredOnlinePlayers.length === 0 ? (
                  <div className="rounded-lg bg-slate-900/70 p-3 text-xs text-slate-400">
                    No other players online right now. Share your Room Code or Invite Link.
                  </div>
                ) : (
                  filteredOnlinePlayers.map((player) => {
                    const isFriend = friendIds.has(player.playerId);
                    return (
                      <div
                        key={player.playerId}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 p-2 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-white">{player.name}</div>
                          <div className="text-[11px] text-slate-400">{player.playerId}</div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSendInvite(player)}
                            className="rounded bg-amber-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-amber-400"
                          >
                            Invite
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              isFriend ? onRemoveFriend(player.playerId) : onAddFriend(player)
                            }
                            className={`rounded px-2.5 py-1 font-semibold ${
                              isFriend
                                ? 'bg-slate-700 text-slate-200'
                                : 'bg-indigo-600 text-white hover:bg-indigo-500'
                            }`}
                          >
                            {isFriend ? 'Friend ✓' : 'Add'}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveChatTab('lobby')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      activeChatTab === 'lobby'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    Lobby Chat ({lobbyMessages.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveChatTab('room')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      activeChatTab === 'room'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    Room Chat ({roomMessages.length})
                  </button>
                </div>

                <div className="flex gap-1">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => sendEmojiReaction(emoji)}
                      className="rounded bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <ChatPanel
                messages={activeChatTab === 'lobby' ? lobbyMessages : roomMessages}
                onSend={activeChatTab === 'lobby' ? onSendLobbyChat : onSendRoomChat}
                placeholder={
                  activeChatTab === 'lobby'
                    ? 'Message online lobby...'
                    : 'Message your battle room...'
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnlineBattleModal;
