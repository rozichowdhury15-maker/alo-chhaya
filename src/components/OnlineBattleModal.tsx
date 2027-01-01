import React, { useState, useRef, useEffect } from 'react';

export type GroupLobbyDurationSec = 10 | 20 | 30 | 50 | 60;

export interface OnlineBattleModalProps {
  lang?: string;
  profile?: {
    playerId?: string;
    name?: string;
    avatar?: string;
  };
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
  onCreateRoom?: () => void;
  onCancelRoom?: () => void;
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

const EMOTES = ['😀', '🔥', '😂', '👍', '❤️', '😮', '⚔️', '👑', '😭', '🎮'];
const TIMER_OPTIONS: GroupLobbyDurationSec[] = [10, 20, 30, 50, 60];
const MATCH_OPTIONS = [1, 3, 5, 7, 10];

export const OnlineBattleModal: React.FC<OnlineBattleModalProps> = ({
  profile,
  connectionStatus = 'disconnected',
  players = [],
  invitedTargets = [],
  activeRoomCode,
  activeRoomExpiresAt,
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
  const [activeTab, setActiveTab] = useState<'ONLINE' | 'ARENA50' | 'CHAT' | 'CONTROLS'>('ONLINE');
  const [nameInput, setNameInput] = useState(profile?.name || '');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [chatText, setChatText] = useState('');
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [voiceOn, setVoiceOn] = useState(false);
  const [selectedTimer, setSelectedTimer] = useState<GroupLobbyDurationSec>(groupLobby?.durationSec || 30);
  const [localMatchCount, setLocalMatchCount] = useState<number>(matchCount);
  const [searchQuery, setSearchQuery] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocalMatchCount(matchCount);
  }, [matchCount]);

  useEffect(() => {
    if (groupLobby?.durationSec) {
      setSelectedTimer(groupLobby.durationSec);
    }
  }, [groupLobby?.durationSec]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lobbyMessages.length]);

  const handleMatchCount = (count: number) => {
    const safeCount = Math.max(1, Math.min(999, Math.floor(count)));
    setLocalMatchCount(safeCount);
    onChangeMatchCount?.(safeCount);
  };

  const handleTimerSelect = (sec: GroupLobbyDurationSec) => {
    setSelectedTimer(sec);
    onSelectGroupDuration?.(sec);
  };

  const handleSendChat = () => {
    const trimmed = chatText.trim();
    if (!trimmed) return;
    onSendLobbyMessage?.(trimmed);
    setChatText('');
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editingText.trim();
    if (trimmed) {
      onEditLobbyMessage?.(id, trimmed);
    }
    setEditingMsgId(null);
    setEditingText('');
  };

  const handleVoiceToggle = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    onToggleVoice?.(next);
  };

  const isConnected = connectionStatus === 'connected';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 backdrop-blur-sm">
      <div className="flex w-full max-w-2xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-amber-500/40 bg-slate-950 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-3">
          <div>
            <h2 className="text-lg font-bold text-amber-400">LIGHT &amp; SHADOW — Online Hub</h2>
            <p className="text-xs text-slate-400">
              স্ট্যাটাস:{' '}
              <span className={isConnected ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                {isConnected ? 'অনলাইন (Connected)' : connectionStatus}
              </span>
              {activeRoomCode ? ` • রুম: ${activeRoomCode}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceToggle}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                voiceOn
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {voiceOn ? '🎤 মাইক অন' : '🔇 মাইক অফ'}
            </button>
            <button
              type="button"
              onClick={() => onClose?.()}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
            >
              বন্ধ করুন ✕
            </button>
          </div>
        </div>

        {/* Notice & Latest Emote Banner */}
        {(notice || latestLobbyEmote?.emote) && (
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/70 px-4 py-1.5 text-xs">
            <span className="text-amber-300 truncate">{notice || ''}</span>
            {latestLobbyEmote?.emote && (
              <span className="ml-2 shrink-0 rounded-full bg-slate-800 px-2 py-0.5">
                {latestLobbyEmote.sender ? `${latestLobbyEmote.sender}: ` : ''}
                {latestLobbyEmote.emote}
              </span>
            )}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 border-b border-slate-800 bg-slate-900/50 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('ONLINE')}
            className={`py-2.5 transition ${
              activeTab === 'ONLINE' ? 'border-b-2 border-amber-400 text-amber-400 bg-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            ⚔️ অনলাইন ব্যাটল
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ARENA50')}
            className={`py-2.5 transition ${
              activeTab === 'ARENA50' ? 'border-b-2 border-emerald-400 text-emerald-400 bg-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            👥 ৫০ জনের এরিনা
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CHAT')}
            className={`py-2.5 transition ${
              activeTab === 'CHAT' ? 'border-b-2 border-sky-400 text-sky-400 bg-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            💬 চ্যাট ও ইমোজি
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('CONTROLS')}
            className={`py-2.5 transition ${
              activeTab === 'CONTROLS' ? 'border-b-2 border-purple-400 text-purple-400 bg-slate-900' : 'text-slate-400 hover:text-white'
            }`}
          >
            🎮 কন্ট্রোল ও নাম
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: ONLINE FRIEND BATTLE */}
          {activeTab === 'ONLINE' && (
            <div className="space-y-4">
              {/* Match Count Selector */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <p className="mb-2 text-xs font-semibold text-slate-300">ম্যাচ সংখ্যা (Match Count): {localMatchCount}</p>
                <div className="flex flex-wrap gap-2">
                  {MATCH_OPTIONS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleMatchCount(num)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                        localMatchCount === num
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {num} ম্যাচ
                    </button>
                  ))}
                </div>
              </div>

              {/* Create / Cancel / Join Room */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2">
                  <p className="text-xs font-semibold text-amber-300">রুম তৈরি করুন</p>
                  {activeRoomCode ? (
                    <div className="space-y-2">
                      <div className="rounded-lg bg-slate-950 p-2 text-center font-mono text-base font-bold tracking-widest text-emerald-400 border border-emerald-500/30">
                        {activeRoomCode}
                      </div>
                      {activeRoomExpiresAt && (
                        <p className="text-[11px] text-slate-400 text-center">মেয়াদ আছে</p>
                      )}
                      <button
                        type="button"
                        onClick={() => onCancelRoom?.()}
                        className="w-full rounded-lg bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-500"
                      >
                        রুম বাতিল করুন
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCreateRoom?.()}
                      className="w-full rounded-lg bg-amber-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400"
                    >
                      ➕ নতুন রুম তৈরি করুন
                    </button>
                  )}
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2">
                  <p className="text-xs font-semibold text-sky-300">কোড দিয়ে জয়েন করুন</p>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                    placeholder="রুম কোড লিখুন..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => joinCode.trim() && onJoinRoomCode?.(joinCode.trim())}
                    className="w-full rounded-lg bg-sky-600 py-2 text-xs font-bold text-white hover:bg-sky-500"
                  >
                    🚪 রুমে ঢুকুন
                  </button>
                </div>
              </div>

              {/* Online Players List */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-300">অনলাইন প্লেয়ার ({players.length})</p>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="খুঁজুন..."
                      className="w-28 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-white"
                    />
                    <button
                      type="button"
                      onClick={() => onRefreshPlayers?.(searchQuery)}
                      className="rounded-md bg-slate-800 px-2.5 py-1 text-[11px] font-bold hover:bg-slate-700"
                    >
                      🔄 রিফ্রেশ
                    </button>
                  </div>
                </div>
                <div className="max-h-40 space-y-1.5 overflow-y-auto">
                  {players.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-500">এখনো কোনো অনলাইন প্লেয়ার পাওয়া যায়নি</p>
                  ) : (
                    players.map((p, idx) => {
                      const targetId = p.playerId || p.id || String(idx);
                      const isInvited = invitedTargets.includes(targetId);
                      return (
                        <div
                          key={targetId}
                          className="flex items-center justify-between rounded-lg bg-slate-950 px-3 py-2 border border-slate-800"
                        >
                          <div>
                            <p className="text-xs font-semibold text-white">{p.name || 'Player'}</p>
                            <p className="text-[10px] text-emerald-400">{p.status || 'Online'}</p>
                          </div>
                          <button
                            type="button"
                            disabled={isInvited}
                            onClick={() => onInvitePlayer?.(targetId)}
                            className={`rounded-lg px-3 py-1 text-[11px] font-bold ${
                              isInvited
                                ? 'bg-slate-800 text-slate-400 cursor-not-allowed'
                                : 'bg-indigo-600 text-white hover:bg-indigo-500'
                            }`}
                          >
                            {isInvited ? 'আমন্ত্রিত' : 'ইনভাইট'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: 50-PLAYER ARENA / GROUP LOBBY */}
          {activeTab === 'ARENA50' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-500/30 bg-slate-900/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-emerald-400">৫০ জনের গ্রুপ এরিনা</h3>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                    {groupLobby?.playersCount ?? 0} / {groupLobby?.maxPlayers ?? 50} জন
                  </span>
                </div>

                <div>
                  <p className="mb-2 text-xs text-slate-300">অটো-স্টার্ট টাইমার সিলেক্ট করুন: {selectedTimer} সেকেন্ড</p>
                  <div className="grid grid-cols-5 gap-2">
                    {TIMER_OPTIONS.map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => handleTimerSelect(sec)}
                        className={`rounded-lg py-2 text-xs font-bold transition ${
                          selectedTimer === sec
                            ? 'bg-emerald-500 text-slate-950 shadow-lg'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onJoinGroupLobby?.(selectedTimer)}
                    className="rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white hover:bg-emerald-500"
                  >
                    🚀 এরিনায় জয়েন করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => onLeaveGroupLobby?.()}
                    className="rounded-xl bg-rose-600 py-3 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    🚪 বের হন (Leave)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CHAT & EMOJIS */}
          {activeTab === 'CHAT' && (
            <div className="flex flex-col h-[50vh] space-y-3">
              {/* Quick Emotes */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {EMOTES.map((emote) => (
                  <button
                    key={emote}
                    type="button"
                    onClick={() => onSendLobbyEmote?.(emote)}
                    className="shrink-0 rounded-lg bg-slate-800 px-2.5 py-1.5 text-lg hover:bg-slate-700 active:scale-95"
                  >
                    {emote}
                  </button>
                ))}
              </div>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2">
                {lobbyMessages.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-8">কোনো মেসেজ নেই। কথা বলা শুরু করুন!</p>
                ) : (
                  lobbyMessages.map((msg, i) => {
                    const msgId = msg.id || String(i);
                    const isEditing = editingMsgId === msgId;
                    return (
                      <div
                        key={msgId}
                        className={`rounded-lg p-2 text-xs ${
                          msg.isMe ? 'bg-indigo-900/40 ml-6 border border-indigo-500/30' : 'bg-slate-900 mr-6'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-amber-300">{msg.sender || 'Player'}</span>
                          {msg.isMe && !isEditing && (
                            <div className="flex gap-2 text-[10px]">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMsgId(msgId);
                                  setEditingText(msg.text || '');
                                }}
                                className="text-sky-400 hover:underline"
                              >
                                এডিট
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteLobbyMessage?.(msgId)}
                                className="text-rose-400 hover:underline"
                              >
                                মুছুন
                              </button>
                            </div>
                          )}
                        </div>
                        {isEditing ? (
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="flex-1 rounded bg-slate-950 px-2 py-1 text-white border border-slate-700"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(msgId)}
                              className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold"
                            >
                              সেভ
                            </button>
                          </div>
                        ) : (
                          <p className="text-slate-100 break-words">{msg.text}</p>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                  placeholder="মেসেজ লিখুন..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSendChat}
                  className="rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-sky-500"
                >
                  পাঠান
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: CONTROLS & PROFILE NAME */}
          {activeTab === 'CONTROLS' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2">
                <p className="text-xs font-semibold text-purple-300">আপনার প্লেয়ার নাম পরিবর্তন করুন</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="নতুন নাম লিখুন..."
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => nameInput.trim() && onSaveName?.(nameInput.trim())}
                    className="rounded-lg bg-purple-600 px-4 py-2 text-xs font-bold text-white hover:bg-purple-500"
                  >
                    সেভ
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2">
                <p className="text-xs font-semibold text-slate-300">গেম কন্ট্রোল ও ভয়েস</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleVoiceToggle}
                    className={`rounded-lg py-2.5 font-bold ${
                      voiceOn ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200'
                    }`}
                  >
                    {voiceOn ? '🎤 ভয়েস চালু আছে' : '🔇 ভয়েস বন্ধ আছে'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRefreshPlayers?.()}
                    className="rounded-lg bg-slate-800 py-2.5 font-bold text-slate-200 hover:bg-slate-700"
                  >
                    🔄 লবি রিফ্রেশ
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnlineBattleModal;
