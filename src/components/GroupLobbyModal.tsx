import React, { useEffect, useState } from 'react';
import { Clock, LogOut, Play, Timer, Users, X } from 'lucide-react';
import { getBundleById } from '../game/bundles';
import { toBnDigits } from '../game/format';
import { t, td } from '../game/languages';
import {
  ConnectionStatus,
  GroupLobbyDurationSec,
  GroupLobbyState,
  Language,
} from '../game/types';
import { BundleThumbnail } from './CharacterBundlesModal';

interface GroupLobbyModalProps {
  lang: Language;
  myPlayerId: string;
  connectionStatus: ConnectionStatus;
  lobby: GroupLobbyState;
  onJoin: () => void;
  onLeave: () => void;
  onSelectDuration: (durationSec: GroupLobbyDurationSec) => void;
  onClose: () => void;
}

const TIMER_OPTIONS: readonly GroupLobbyDurationSec[] = [10, 20, 30, 50, 60];

export const GroupLobbyModal: React.FC<GroupLobbyModalProps> = ({
  lang,
  myPlayerId,
  connectionStatus,
  lobby,
  onJoin,
  onLeave,
  onSelectDuration,
  onClose,
}) => {
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(() => lobby.serverNow - Date.now());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    setClockOffsetMs(lobby.serverNow - Date.now());
    setNowMs(Date.now());
  }, [lobby.serverNow]);

  useEffect(() => {
    if (lobby.status !== 'counting' || !lobby.endsAt) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 200);
    return () => window.clearInterval(id);
  }, [lobby.status, lobby.endsAt]);

  const syncedNow = nowMs + clockOffsetMs;
  const remainingMs =
    lobby.status === 'counting' && lobby.endsAt ? Math.max(0, lobby.endsAt - syncedNow) : 0;
  const remainingSec =
    lobby.status === 'counting'
      ? Math.max(0, Math.ceil(remainingMs / 1000))
      : lobby.durationSec;

  const isJoined = lobby.participants.some((p) => p.playerId === myPlayerId);
  const isFull = lobby.participants.length >= lobby.maxPlayers && !isJoined;
  const formattedClock = `00:${String(remainingSec).padStart(2, '0')}`;
  const displayClock = lang === 'bn' ? toBnDigits(formattedClock) : formattedClock;

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/85 backdrop-blur-xs p-2 sm:p-4 overflow-hidden"
    >
      <div className="animate-modal-in w-full max-w-2xl max-h-[94dvh] flex flex-col bg-[#0B1021] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]">
        {/* Header */}
        <div className="flex items-center justify-between gap-2.5 px-4 py-3 border-b border-[#2A3868] bg-[#141B33] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#7C3AED] border border-[#8B5CF6]/70 text-[#FFFFFF] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF] truncate">
                  {t(lang, 'groupLobbyTitle')}
                </h2>
                <span className="px-2.5 py-0.5 rounded-lg bg-[#0B1021] border border-[#FFB000]/75 text-xs font-mono-num font-extrabold text-[#FFB000]">
                  {t(lang, 'groupLobbyCapacity', {
                    count: td(lobby.participants.length, lang),
                    max: td(lobby.maxPlayers, lang),
                  })}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-100 font-semibold mt-0.5">
                {t(lang, 'groupLobbySubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="touch-manipulation min-h-[44px] min-w-[44px] w-10 h-10 flex items-center justify-center rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
          {/* 10s / 20s / 30s / 50s / 60s Countdown Timer Selector */}
          <div className="bg-[#141B33] border border-[#2A3868] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#FFFFFF]">
                <Timer className="w-4 h-4 text-[#FFB000] shrink-0" />
                <span>{t(lang, 'groupLobbyCountdownLabel')}</span>
              </div>
              <p className="text-xs sm:text-[13px] text-slate-100 font-semibold">
                {lobby.status === 'counting'
                  ? t(lang, 'groupLobbyCountingHint', { s: td(remainingSec, lang) })
                  : t(lang, 'groupLobbyWaitingHint')}
              </p>
              <p className="text-[11px] sm:text-xs text-[#FFB000] font-bold">
                {t(lang, 'group50HardNote')}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {TIMER_OPTIONS.map((sec) => {
                const active = lobby.durationSec === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    disabled={connectionStatus !== 'connected'}
                    onClick={() => onSelectDuration(sec)}
                    className={`touch-manipulation min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-mono-num font-extrabold border transition-all cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-sm'
                        : 'bg-[#0B1021] hover:bg-[#1C2647] border-[#2A3868] text-[#FFFFFF]'
                    }`}
                  >
                    {t(lang, 'groupLobbySecOption', { s: td(sec, lang) })}
                  </button>
                );
              })}

              <div
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border font-mono-num text-sm sm:text-base font-extrabold inline-flex items-center gap-1.5 ${
                  lobby.status === 'counting'
                    ? 'bg-[#7C3AED] border-[#A78BFA] text-[#FFFFFF]'
                    : 'bg-[#0B1021] border-[#2A3868] text-[#FFB000]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" />
                <span>{displayClock}</span>
              </div>
            </div>
          </div>

          {/* 50-Player Participant Roster */}
          <div className="bg-[#141B33] border border-[#2A3868] rounded-xl p-3 min-h-[120px]">
            {lobby.participants.length === 0 ? (
              <div className="py-6 text-center space-y-1">
                <p className="text-sm font-extrabold text-[#FFFFFF]">
                  {t(lang, 'groupLobbyEmptySlots')}
                </p>
                <p className="text-xs sm:text-[13px] text-slate-100 font-semibold">
                  {t(lang, 'groupLobbyWaitingHint')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-[30dvh] overflow-y-auto pr-1">
                {lobby.participants.map((member, idx) => {
                  const isMe = member.playerId === myPlayerId;
                  const bundle = getBundleById(member.bundleId);
                  return (
                    <div
                      key={member.playerId}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${
                        isMe
                          ? 'bg-[#0B1021] border-[#FFB000]'
                          : 'bg-[#0B1021] border-[#2A3868]'
                      }`}
                    >
                      <span className="text-xs font-mono-num font-extrabold text-slate-200 w-6 shrink-0">
                        #{td(idx + 1, lang)}
                      </span>
                      <div className="w-8 h-8 rounded-lg bg-[#141B33] border border-[#FFB000]/70 flex items-center justify-center shrink-0 overflow-hidden">
                        <BundleThumbnail bundle={bundle} size={28} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs sm:text-sm font-extrabold text-[#FFFFFF] truncate">
                            {member.name}
                          </span>
                          {isMe && (
                            <span className="text-[11px] font-extrabold text-[#FFB000] shrink-0">
                              {t(lang, 'youParen')}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-num font-bold text-slate-200 truncate">
                          #{member.tag}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer Join / Leave */}
        <div className="px-4 py-3 border-t border-[#2A3868] bg-[#141B33] flex items-center justify-end gap-2.5 shrink-0">
          {isJoined ? (
            <button
              type="button"
              onClick={onLeave}
              className="flex-1 sm:flex-initial touch-manipulation min-h-[44px] px-6 py-2 bg-rose-600 hover:bg-rose-500 border border-rose-400/70 text-[#FFFFFF] text-sm font-extrabold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>{t(lang, 'groupLobbyLeaveBtn')}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={isFull || connectionStatus !== 'connected'}
              onClick={onJoin}
              className="flex-1 sm:flex-initial touch-manipulation min-h-[44px] px-6 py-2 bg-[#FFB000] hover:bg-[#FFC425] disabled:bg-[#0B1021] disabled:text-slate-500 disabled:border-[#2A3868] border border-[#FFCA28] text-[#0B1021] text-sm font-extrabold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>{t(lang, 'groupLobbyJoinBtn')}</span>
              <span className="font-mono-num text-xs px-2 py-0.5 rounded-md bg-[#0B1021]/15">
                {t(lang, 'groupLobbySecOption', { s: td(lobby.durationSec, lang) })}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
