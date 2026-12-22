import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Flame,
  Gamepad2,
  Maximize2,
  MessageSquare,
  Mic,
  MicOff,
  Minimize2,
  Minus,
  Pause,
  Plus,
  RefreshCw,
  Shield,
  Smile,
  Swords,
  UserCog,
  UserX,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { BundleThumbnail } from './CharacterBundlesModal';
import { ChatPanel } from './ChatPanel';
import { EmoteBar } from './EmoteBar';
import { getBundleById } from '../game/bundles';
import { EMOTE_MAP } from '../game/emotes';
import { formatDuration } from '../game/format';
import { getFullscreenLabel, getZoomLabels, useFullscreen } from '../game/fullscreen';
import { localizeBundle } from '../game/gameDataI18n';
import { isRtlLanguage, t, td } from '../game/languages';
import {
  ChatMessage,
  ConnectionStatus,
  EmoteId,
  HudSnapshot,
  Language,
  OnlineEmoteEvent,
  VoiceStateSnapshot,
} from '../game/types';

interface VersusHUDProps {
  hud: HudSnapshot;
  lang: Language;
  muted: boolean;
  controlsActive: boolean;
  resetKey: number;
  connectionStatus?: ConnectionStatus;
  myPlayerId?: string;
  voiceState?: VoiceStateSnapshot;
  roomMessages?: ChatMessage[];
  latestRoomEmote?: OnlineEmoteEvent | null;
  onToggleMute: () => void;
  onToggleMyMic?: () => void;
  onToggleMuteFriend?: () => void;
  onRetryVoice?: () => void;
  onSendRoomMessage?: (text: string) => void;
  onDeleteRoomMessage?: (messageId: string) => void;
  onEditRoomMessage?: (messageId: string, text: string) => void;
  onSendEmote?: (emoteId: EmoteId) => void;
  onOpenChangeOpponent?: () => void;
  onPause: () => void;
  onP1Move: (dx: number, dy: number) => void;
  onP1Strike: () => void;
  onP1StrikeHeldChange?: (held: boolean) => void;
  onP1Dash: () => void;
  onP1Guard: () => void;
  onP2Move: (dx: number, dy: number) => void;
  onP2Strike: () => void;
  onP2StrikeHeldChange?: (held: boolean) => void;
  onP2Dash: () => void;
  onP2Guard: () => void;
  cameraZoom?: number;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onZoomFit?: () => void;
}

interface SideJoystickProps {
  accentClass: string;
  ringClass: string;
  label: string;
  sizeClass?: string;
  controlsActive: boolean;
  resetKey: number;
  onMove: (dx: number, dy: number) => void;
}

const SideJoystick: React.FC<SideJoystickProps> = ({
  accentClass,
  ringClass,
  label,
  sizeClass = 'w-20 h-20 sm:w-24 sm:h-24',
  controlsActive,
  resetKey,
  onMove,
}) => {
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);

  useEffect(() => {
    onMoveRef.current = onMove;
  }, [onMove]);

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.max(16, rect.width * 0.38);
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.5 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });

    if (dist < 1.8) {
      onMoveRef.current(0, 0);
    } else {
      const norm = Math.min(1, Math.pow(clamped / maxRadius, 0.88));
      onMoveRef.current(Math.cos(angle) * norm, Math.sin(angle) * norm);
    }
  };

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onMoveRef.current(0, 0);
  }, []);

  useEffect(() => {
    const onWinEnd = (e: PointerEvent) => {
      if (pointerIdRef.current !== null && pointerIdRef.current === e.pointerId) {
        resetStick();
      }
    };
    const onTouchCancel = () => resetStick();
    const onWinBlur = () => resetStick();
    const onVisChange = () => {
      if (document.hidden) resetStick();
    };
    window.addEventListener('pointerup', onWinEnd);
    window.addEventListener('pointercancel', onWinEnd);
    window.addEventListener('touchcancel', onTouchCancel);
    window.addEventListener('blur', onWinBlur);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pointerup', onWinEnd);
      window.removeEventListener('pointercancel', onWinEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
      window.removeEventListener('blur', onWinBlur);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [resetStick]);

  useEffect(() => {
    resetStick();
  }, [controlsActive, resetKey, resetStick]);

  return (
    <div
      ref={baseRef}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (pointerIdRef.current !== null && pointerIdRef.current !== e.pointerId) {
          try {
            if (e.currentTarget.hasPointerCapture(pointerIdRef.current)) {
              e.currentTarget.releasePointerCapture(pointerIdRef.current);
            }
          } catch {
            // ignore
          }
        }
        pointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore unsupported capture
        }
        updateStick(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateStick(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current === e.pointerId) {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // ignore
          }
          resetStick();
        }
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current === null || pointerIdRef.current === e.pointerId) {
          resetStick();
        }
      }}
      onLostPointerCapture={resetStick}
      aria-label={label}
      className={`pointer-events-auto relative ${sizeClass} rounded-full bg-[#141B33]/90 border-2 ${ringClass} flex items-center justify-center touch-none select-none shrink-0 cursor-grab active:cursor-grabbing shadow-lg`}
    >
      <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/20 pointer-events-none" />
      <div
        className={`absolute w-7 h-7 sm:w-9 sm:h-9 rounded-full border-2 border-[#0B1021] shadow-md pointer-events-none will-change-transform ${accentClass}`}
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
        }}
      />
    </div>
  );
};

export const VersusHUD: React.FC<VersusHUDProps> = ({
  hud,
  lang,
  muted,
  controlsActive,
  resetKey,
  connectionStatus = 'connected',
  myPlayerId = '',
  voiceState,
  roomMessages = [],
  latestRoomEmote = null,
  onToggleMute,
  onToggleMyMic,
  onToggleMuteFriend,
  onRetryVoice,
  onSendRoomMessage,
  onDeleteRoomMessage,
  onEditRoomMessage,
  onSendEmote,
  onOpenChangeOpponent,
  onPause,
  onP1Move,
  onP1Strike,
  onP1StrikeHeldChange,
  onP1Dash,
  onP1Guard,
  onP2Move,
  onP2Strike,
  onP2StrikeHeldChange,
  onP2Dash,
  onP2Guard,
  cameraZoom = 1,
  onZoomIn,
  onZoomOut,
  onZoomFit,
}) => {
  const [showPads, setShowPads] = useState(true);
  const [hasTouchUI, setHasTouchUI] = useState(false);
  const [chatCollapsed, setChatCollapsed] = useState(true);
  const [emotesOpen, setEmotesOpen] = useState(false);
  const [seenRoomCount, setSeenRoomCount] = useState(0);
  const [p1StrikeHeldUi, setP1StrikeHeldUi] = useState(false);
  const [p2StrikeHeldUi, setP2StrikeHeldUi] = useState(false);
  const p1StrikePointerRef = useRef<number | null>(null);
  const p2StrikePointerRef = useRef<number | null>(null);
  const onP1StrikeHeldChangeRef = useRef(onP1StrikeHeldChange);
  const onP2StrikeHeldChangeRef = useRef(onP2StrikeHeldChange);

  useEffect(() => {
    onP1StrikeHeldChangeRef.current = onP1StrikeHeldChange;
  }, [onP1StrikeHeldChange]);

  useEffect(() => {
    onP2StrikeHeldChangeRef.current = onP2StrikeHeldChange;
  }, [onP2StrikeHeldChange]);

  const releaseP1Hold = useCallback(() => {
    p1StrikePointerRef.current = null;
    setP1StrikeHeldUi(false);
    onP1StrikeHeldChangeRef.current?.(false);
  }, []);

  const releaseP2Hold = useCallback(() => {
    p2StrikePointerRef.current = null;
    setP2StrikeHeldUi(false);
    onP2StrikeHeldChangeRef.current?.(false);
  }, []);

  useEffect(() => {
    const detectTouchUI = () => {
      const hasTouch =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 1024;
      setHasTouchUI(hasTouch);
    };
    const onPointerTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setHasTouchUI(true);
      }
    };
    detectTouchUI();
    window.addEventListener('resize', detectTouchUI);
    window.addEventListener('pointerdown', onPointerTouch, { passive: true });
    return () => {
      window.removeEventListener('resize', detectTouchUI);
      window.removeEventListener('pointerdown', onPointerTouch);
    };
  }, []);

  const releaseAllHolds = useCallback(() => {
    releaseP1Hold();
    releaseP2Hold();
  }, [releaseP1Hold, releaseP2Hold]);

  useEffect(() => {
    const onWinEnd = (e: PointerEvent) => {
      if (p1StrikePointerRef.current !== null && p1StrikePointerRef.current === e.pointerId) {
        releaseP1Hold();
      }
      if (p2StrikePointerRef.current !== null && p2StrikePointerRef.current === e.pointerId) {
        releaseP2Hold();
      }
    };
    const onTouchCancel = () => releaseAllHolds();
    const onWinBlur = () => releaseAllHolds();
    const onVisChange = () => {
      if (document.hidden) releaseAllHolds();
    };
    window.addEventListener('pointerup', onWinEnd);
    window.addEventListener('pointercancel', onWinEnd);
    window.addEventListener('touchcancel', onTouchCancel);
    window.addEventListener('blur', onWinBlur);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('pointerup', onWinEnd);
      window.removeEventListener('pointercancel', onWinEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
      window.removeEventListener('blur', onWinBlur);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [releaseAllHolds, releaseP1Hold, releaseP2Hold]);

  useEffect(() => {
    releaseAllHolds();
  }, [controlsActive, resetKey, releaseAllHolds]);

  useEffect(() => {
    if (!chatCollapsed) {
      setSeenRoomCount(roomMessages.length);
    } else {
      setSeenRoomCount((prev) => Math.min(prev, roomMessages.length));
    }
  }, [chatCollapsed, roomMessages.length]);

  const vs = hud.versus;
  if (!vs) return null;

  const winTarget = Math.max(1, vs.winTarget || 10);
  const isOnline = hud.mode === 'ONLINE_VERSUS' && Boolean(vs.online);
  const seriesMatches =
    isOnline && vs.seriesMatches && vs.seriesMatches > 0 ? vs.seriesMatches : null;
  const scoreDenominator = seriesMatches ?? winTarget;
  const myRole = vs.online?.myRole ?? 1;
  const p1Label = isOnline
    ? `${vs.online?.p1Name ?? t(lang, 'player1')}${myRole === 1 ? ` ${t(lang, 'youParen')}` : ''}`
    : t(lang, 'player1');
  const p2Label = isOnline
    ? `${vs.online?.p2Name ?? t(lang, 'player2')}${myRole === 2 ? ` ${t(lang, 'youParen')}` : ''}`
    : t(lang, 'player2');

  const p1 = vs.p1;
  const p2 = vs.p2;
  const myFighter = myRole === 1 ? p1 : p2;

  const p1HpPct = Math.max(0, Math.min(100, (p1.hp / Math.max(1, p1.maxHp)) * 100));
  const p1ShPct = Math.max(0, Math.min(100, (p1.shield / Math.max(1, p1.maxShield)) * 100));
  const p1GuardReady = p1.guardReadyRatio >= 0.99;

  const p2HpPct = Math.max(0, Math.min(100, (p2.hp / Math.max(1, p2.maxHp)) * 100));
  const p2ShPct = Math.max(0, Math.min(100, (p2.shield / Math.max(1, p2.maxShield)) * 100));
  const p2GuardReady = p2.guardReadyRatio >= 0.99;

  const myGuardReady = myFighter.guardReadyRatio >= 0.99;
  const showOnlinePads = isOnline && (hasTouchUI || showPads);

  const unreadRoomCount = chatCollapsed ? Math.max(0, roomMessages.length - seenRoomCount) : 0;
  const latestRoomMsg = roomMessages.length > 0 ? roomMessages[roomMessages.length - 1] : null;

  const myMicOn = Boolean(voiceState && voiceState.micAvailable && !voiceState.myMicMuted);
  const friendMutedByMe = Boolean(voiceState?.remoteMuted);
  const p1IsMe = myRole === 1;
  const p1Speaking = isOnline && Boolean(p1IsMe ? voiceState?.mySpeaking : voiceState?.peerSpeaking);
  const p2Speaking = isOnline && Boolean(!p1IsMe ? voiceState?.mySpeaking : voiceState?.peerSpeaking);
  const p1MicOff = isOnline && Boolean(p1IsMe ? !myMicOn : voiceState?.peerMicMuted);
  const p2MicOff = isOnline && Boolean(!p1IsMe ? !myMicOn : voiceState?.peerMicMuted);
  const p1MutedByMe = isOnline && !p1IsMe && friendMutedByMe;
  const p2MutedByMe = isOnline && p1IsMe && friendMutedByMe;
  const activeEmoteDef = latestRoomEmote ? EMOTE_MAP[latestRoomEmote.emoteId] : null;
  const p1EmoteEmoji = latestRoomEmote && latestRoomEmote.role === 1 && activeEmoteDef ? activeEmoteDef.emoji : null;
  const p2EmoteEmoji = latestRoomEmote && latestRoomEmote.role === 2 && activeEmoteDef ? activeEmoteDef.emoji : null;
  const p1Bundle = vs.p1BundleId ? getBundleById(vs.p1BundleId) : null;
  const p2Bundle = vs.p2BundleId ? getBundleById(vs.p2BundleId) : null;

  const { isFullscreen, toggleFullscreen, supported: fullscreenSupported } = useFullscreen();
  const isRtl = isRtlLanguage(lang);
  const fsLabel = getFullscreenLabel(lang, isFullscreen);
  const zoomLabels = getZoomLabels(lang);
  const isFitZoom = Math.abs(cameraZoom - 1) < 0.03;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`pointer-events-none fixed inset-0 ${
        controlsActive ? 'z-50' : 'z-20'
      } flex flex-col justify-between p-1 sm:p-1.5 select-none`}
    >
      {/* Top Perimeter Bar: Separate P1 Left, Match Center, Separate P2 Right */}
      <div className="grid grid-cols-2 sm:grid-cols-[1fr_auto_1fr] items-start gap-1 sm:gap-2">
        {/* Top-Left: Player 1 Status */}
        <div className="min-w-0 w-full flex flex-col gap-0.5 sm:gap-1 bg-[#141B33]/95 border border-[#FFB000]/70 shadow-md rounded-xl px-1.5 py-0.5 sm:px-2 sm:py-1 sm:max-w-[196px] text-[#FFFFFF]">
          <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs">
            <span className="inline-flex items-center gap-0.5 sm:gap-1 font-extrabold text-[#FFB000] min-w-0">
              <Flame className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
              <span className="truncate">{p1Label}</span>
              {p1EmoteEmoji && <span className="text-xs sm:text-sm leading-none shrink-0">{p1EmoteEmoji}</span>}
            </span>
            <span className="font-mono-num text-[9.5px] sm:text-[11px] font-extrabold text-[#FFFFFF] shrink-0 whitespace-nowrap">
              {t(lang, 'wins')}: {td(vs.p1Wins, lang)}/{td(scoreDenominator, lang)}
            </span>
          </div>

          {p1Bundle && (
            <div className="flex items-center gap-1 text-[9px] sm:text-[10px] text-slate-200 min-w-0">
              <div className="rounded bg-[#10172E] border border-[#FFB000]/80 p-0.5 shrink-0">
                <BundleThumbnail bundle={p1Bundle} size={18} />
              </div>
              <span className="truncate font-bold">
                #{td(String(p1Bundle.number).padStart(3, '0'), lang)} {localizeBundle(p1Bundle, lang).name}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-[9.5px] sm:text-[11px] font-mono-num tabular-nums font-extrabold text-[#FFFFFF]">
            <span className="whitespace-nowrap text-slate-300">{t(lang, 'hpShort')}</span>
            <span className="whitespace-nowrap">{td(p1.hp, lang)}/{td(p1.maxHp, lang)}</span>
          </div>
          <div className="w-full h-1 sm:h-1.5 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
            <div
              className="h-full will-change-transform transition-transform duration-150 ease-out origin-left rtl:origin-right"
              style={{
                width: '100%',
                transform: `scaleX(${p1HpPct / 100})`,
                backgroundColor: p1HpPct > 30 ? '#FFB000' : '#F43F5E',
              }}
            />
          </div>

          <div className="flex items-center justify-between text-[9.5px] sm:text-[11px] font-mono-num tabular-nums font-bold text-sky-300">
            <span className="whitespace-nowrap">{t(lang, 'shield')}</span>
            <span className="whitespace-nowrap">{td(p1.shield, lang)}/{td(p1.maxShield, lang)}</span>
          </div>
          <div className="w-full h-1 sm:h-1.5 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
            <div
              className="h-full will-change-transform transition-transform duration-150 ease-out origin-left rtl:origin-right"
              style={{
                width: '100%',
                transform: `scaleX(${p1ShPct / 100})`,
                backgroundColor: p1.guardActive ? '#7C3AED' : '#38BDF8',
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-0.5 text-[9px] sm:text-[10px] font-bold text-slate-200">
            <span className="inline-flex items-center gap-0.5">
              <Zap className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#FFB000]" />
              <span>{t(lang, 'dash')}</span>
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: p1.maxDashCharges }).map((_, idx) => {
                const filled = idx < p1.dashCharges;
                const recharging = idx === p1.dashCharges;
                const ratio = filled ? 1 : recharging ? Math.max(0, Math.min(1, p1.dashRechargeRatio)) : 0;
                return (
                  <span key={idx} className="w-4 h-1 rounded-sm bg-[#0B1021] border border-white/10 overflow-hidden">
                    <span
                      className={`block h-full w-full origin-left rtl:origin-right ${filled ? 'bg-[#FFB000]' : 'bg-[#FFB000]/65'}`}
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </span>
                );
              })}
            </div>
          </div>

          {(p1.multishotTimer > 0 || p1.rapidFireTimer > 0 || p1.overchargeTimer > 0) && (
            <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[10px] font-mono-num">
              {(() => {
                const shotCount = Math.min(
                  5,
                  2 +
                    (p1.multishotTimer > 0 ? 1 : 0) +
                    (p1.overchargeTimer > 0 ? 1 : 0) +
                    (p1.rapidFireTimer > 0 ? 1 : 0)
                );
                const maxBuff = Math.ceil(
                  Math.max(p1.multishotTimer, p1.overchargeTimer, p1.rapidFireTimer)
                );
                return (
                  <span className="px-1.5 py-0.5 rounded bg-[#0B1021] border border-sky-400/60 text-sky-300 font-bold">
                    {td(shotCount, lang)}{t(lang, 'timesSuffix')} · {td(maxBuff, lang)}{t(lang, 'secUnit')}
                  </span>
                );
              })()}
              {p1.rapidFireTimer > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#0B1021] border border-orange-400/60 text-orange-300 font-semibold">
                  {t(lang, 'buffRapid', { s: td(Math.ceil(p1.rapidFireTimer), lang) })}
                </span>
              )}
              {p1.overchargeTimer > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#0B1021] border border-[#FFB000]/70 text-[#FFB000] font-semibold">
                  {t(lang, 'buffPower', { s: td(Math.ceil(p1.overchargeTimer), lang) })}
                </span>
              )}
            </div>
          )}

          {isOnline && (
            <div className="flex items-center gap-1.5 pt-0.5 text-[10px]">
              {p1MutedByMe ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0B1021] border border-rose-400/60 text-rose-300 font-bold">
                  <VolumeX className="w-3 h-3" />
                  <span>{t(lang, 'mutedByYou')}</span>
                </span>
              ) : p1Speaking ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0B1021] border border-emerald-400/60 text-emerald-300 font-bold">
                  <Mic className="w-3 h-3" />
                  <span>{t(lang, 'speaking')}</span>
                </span>
              ) : p1MicOff ? (
                <span className="inline-flex items-center gap-1 text-slate-400 font-semibold">
                  <MicOff className="w-3 h-3 text-slate-400" />
                  <span>{t(lang, 'micOff')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                  <Mic className="w-3 h-3" />
                  <span>{t(lang, 'micOn')}</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Center: Round Info & Quick Controls */}
        <div className="col-span-2 order-last sm:order-none sm:col-span-1 flex flex-col items-center gap-1">
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-2 bg-[#141B33]/95 border border-[#2A3868] shadow-md rounded-lg sm:rounded-xl px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs text-[#FFFFFF]">
            {isOnline ? (
              connectionStatus === 'connected' ? (
                <Wifi className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <WifiOff className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
              )
            ) : (
              <Swords className="w-3.5 h-3.5 text-[#FFB000] shrink-0 hidden sm:block" />
            )}
            {seriesMatches ? (
              <>
                <span className="font-extrabold text-[#FFFFFF] whitespace-nowrap">
                  {t(lang, 'matchProgressLabel', {
                    current: td(Math.min(vs.roundNumber, seriesMatches), lang),
                    total: td(seriesMatches, lang),
                  })}
                </span>
                <span className="text-slate-400">|</span>
                <span className="font-mono-num text-emerald-300 font-extrabold whitespace-nowrap">
                  {seriesMatches === 1
                    ? t(lang, 'matchSingleUnit')
                    : t(lang, 'matchesUnit', { n: td(seriesMatches, lang) })}
                </span>
              </>
            ) : (
              <>
                <span className="font-extrabold text-[#FFFFFF] whitespace-nowrap">
                  {t(lang, 'roundShort', { n: td(vs.roundNumber, lang) })}
                </span>
                <span className="text-slate-400">|</span>
                <span className="font-mono-num text-emerald-300 font-extrabold whitespace-nowrap">
                  {t(lang, 'targetRoundsShort', { n: td(winTarget, lang) })}
                </span>
              </>
            )}
            <span className="text-slate-400">|</span>
            <span className="font-mono-num text-[#FFB000] font-extrabold">
              {formatDuration(vs.roundSeconds, lang)}
            </span>
            <span className="text-slate-400">|</span>
            {vs.activeOrbCount > 0 ? (
              <span className="px-1.5 py-0.5 rounded bg-[#FFB000] border border-[#FFCA28] text-[#0B1021] font-extrabold whitespace-nowrap">
                {t(lang, 'orbActive')}
              </span>
            ) : (
              <span className="font-mono-num text-[#DDD6FE] font-bold whitespace-nowrap">
                {t(lang, 'orbIn', { s: td(Math.max(1, Math.ceil(vs.nextOrbIn)), lang) })}
              </span>
            )}
          </div>

          <div className="relative z-50 pointer-events-auto flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setShowPads((prev) => !prev);
              }}
              aria-label={t(lang, 'togglePadsLabel')}
              className={`pointer-events-auto touch-none select-none min-h-[32px] h-8 w-8 sm:min-h-[36px] sm:h-9 sm:w-9 flex items-center justify-center border shadow-sm rounded-lg sm:rounded-xl active:scale-95 transition-all cursor-pointer ${
                showPads ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]' : 'bg-[#0B1021] border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647]'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {fullscreenSupported && (
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  void toggleFullscreen();
                }}
                aria-label={fsLabel}
                title={fsLabel}
                className="pointer-events-auto touch-none select-none min-h-[32px] h-8 w-8 sm:min-h-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl text-[#FFFFFF] active:scale-95 transition-all cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFB000]" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFFFFF]" />
                )}
              </button>
            )}

            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onToggleMute();
              }}
              aria-label={muted ? t(lang, 'unmuteAudio') : t(lang, 'muteAudio')}
              className="pointer-events-auto touch-none select-none min-h-[32px] h-8 w-8 sm:min-h-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl text-[#FFB000] active:scale-95 transition-all cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
            </button>

            {!isOnline && onSendEmote && (
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setEmotesOpen((prev) => !prev);
                }}
                aria-label={t(lang, 'emotes')}
                className={`pointer-events-auto touch-none select-none min-h-[32px] h-8 px-2 sm:min-h-[36px] sm:h-9 sm:px-3 flex items-center justify-center gap-1 border rounded-lg sm:rounded-xl text-xs font-extrabold active:scale-95 transition-all cursor-pointer ${
                  emotesOpen
                    ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-sm'
                    : 'bg-[#7C3AED] hover:bg-[#6D28D9] border-[#8B5CF6]/70 text-[#FFFFFF]'
                }`}
              >
                <Smile className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">{t(lang, 'emotes')}</span>
              </button>
            )}

            {onOpenChangeOpponent && (
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenChangeOpponent();
                }}
                aria-label={t(lang, 'changeOpponent')}
                className="pointer-events-auto touch-none select-none min-h-[32px] h-8 px-2 sm:min-h-[36px] sm:h-9 sm:px-2.5 flex items-center justify-center gap-1 bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/70 shadow-sm rounded-lg sm:rounded-xl text-xs font-extrabold text-[#FFFFFF] active:scale-95 transition-all cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFB000] shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">{t(lang, 'changeOpponent')}</span>
              </button>
            )}

            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onPause();
              }}
              aria-label={t(lang, 'pause')}
              className="pointer-events-auto touch-none select-none min-h-[32px] h-8 w-8 sm:min-h-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] shadow-sm rounded-lg sm:rounded-xl text-[#0B1021] active:scale-95 transition-all cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onPause();
              }}
              aria-label={t(lang, 'pauseExitMenu')}
              className="pointer-events-auto touch-none select-none min-h-[32px] h-8 w-8 sm:min-h-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl text-[#FFFFFF] active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          {onZoomIn && onZoomOut && onZoomFit && (
            <div
              dir="ltr"
              className="pointer-events-auto relative z-50 inline-flex items-center gap-0.5 bg-[#141B33]/95 border border-[#2A3868] rounded-lg p-0.5 shadow-sm"
            >
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onZoomOut();
                }}
                onClick={(e) => e.stopPropagation()}
                aria-label={zoomLabels.zoomOut}
                title={zoomLabels.zoomOut}
                className="touch-none select-none min-w-[26px] h-[24px] sm:min-w-[28px] sm:h-[26px] flex items-center justify-center rounded-md bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] active:scale-95 transition-all cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onZoomFit();
                }}
                onClick={(e) => e.stopPropagation()}
                aria-label={zoomLabels.fit}
                title={zoomLabels.fit}
                className="touch-none select-none px-1.5 h-[24px] sm:h-[26px] flex items-center justify-center rounded-md bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[10px] sm:text-[10.5px] font-mono-num font-extrabold text-[#FFFFFF] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                {td(Math.round(cameraZoom * 100), lang)}%
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onZoomIn();
                }}
                onClick={(e) => e.stopPropagation()}
                aria-label={zoomLabels.zoomIn}
                title={zoomLabels.zoomIn}
                className="touch-none select-none min-w-[26px] h-[24px] sm:min-w-[28px] sm:h-[26px] flex items-center justify-center rounded-md bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onZoomFit();
                }}
                onClick={(e) => e.stopPropagation()}
                aria-label={zoomLabels.fit}
                title={zoomLabels.fit}
                className={`touch-none select-none px-1.5 sm:px-2 h-[24px] sm:h-[26px] flex items-center justify-center gap-0.5 rounded-md text-[10px] sm:text-[10.5px] font-extrabold border active:scale-95 transition-all cursor-pointer whitespace-nowrap ${
                  isFitZoom
                    ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]'
                    : 'bg-[#0B1021] hover:bg-[#1C2647] border-[#FFB000]/70 text-[#FFB000]'
                }`}
              >
                {zoomLabels.fit}
              </button>
            </div>
          )}

          {!isOnline && emotesOpen && onSendEmote && (
            <div className="pointer-events-auto w-full max-w-[360px] sm:max-w-[440px] bg-[#141B33] border border-[#2A3868] rounded-xl p-2 shadow-2xl">
              <EmoteBar
                lang={lang}
                compact
                latestEmote={latestRoomEmote}
                myPlayerId={myPlayerId}
                onTriggerEmote={(id) => {
                  onSendEmote(id);
                  setEmotesOpen(false);
                }}
              />
            </div>
          )}

          {/* Voice Chat + Mute Friend + Collapsible Text Chat Bar (Online Only) */}
          {isOnline && (
            <div className="flex flex-col items-center gap-1.5 mt-0.5">
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMyMic?.();
                  }}
                  aria-label={myMicOn ? t(lang, 'myMicOn') : t(lang, 'myMicMuted')}
                  className={`touch-manipulation min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                    myMicOn
                      ? voiceState?.mySpeaking
                        ? 'bg-emerald-600 border-emerald-400 text-[#FFFFFF] shadow-sm'
                        : 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] hover:bg-[#FFC425]'
                      : 'bg-[#0B1021] border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647]'
                  }`}
                >
                  {myMicOn ? <Mic className="w-3.5 h-3.5 shrink-0" /> : <MicOff className="w-3.5 h-3.5 shrink-0 text-[#FFB000]" />}
                  <span className="whitespace-nowrap">
                    {voiceState?.micPermissionDenied && !voiceState.micAvailable
                      ? t(lang, 'myMicOff')
                      : myMicOn
                      ? t(lang, 'myMicOn')
                      : t(lang, 'myMicMuted')}
                  </span>
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMuteFriend?.();
                  }}
                  aria-label={friendMutedByMe ? t(lang, 'friendMuted') : t(lang, 'muteFriend')}
                  className={`touch-manipulation min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                    friendMutedByMe
                      ? 'bg-rose-600 border-rose-400 text-[#FFFFFF] shadow-md'
                      : 'bg-[#0B1021] border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647]'
                  }`}
                >
                  {friendMutedByMe ? (
                    <UserX className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#FFB000]" />
                  )}
                  <span className="whitespace-nowrap">
                    {friendMutedByMe ? t(lang, 'friendMuted') : t(lang, 'muteFriend')}
                  </span>
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setChatCollapsed((prev) => {
                      const next = !prev;
                      if (!next) setSeenRoomCount(roomMessages.length);
                      return next;
                    });
                  }}
                  aria-label={t(lang, 'chat')}
                  className={`touch-manipulation min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                    !chatCollapsed
                      ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]'
                      : 'bg-[#7C3AED] border-[#8B5CF6]/70 text-[#FFFFFF] hover:bg-[#6D28D9]'
                  }`}
                >
                  <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${!chatCollapsed ? 'text-[#0B1021]' : 'text-[#FFB000]'}`} />
                  <span>{t(lang, 'chat')}</span>
                  {unreadRoomCount > 0 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono-num font-extrabold bg-[#FFB000] text-[#0B1021] rounded-md leading-none">
                      {td(unreadRoomCount, lang)}
                    </span>
                  )}
                </button>

                {onSendEmote && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setEmotesOpen((prev) => !prev);
                      if (!chatCollapsed) setChatCollapsed(true);
                    }}
                    aria-label={t(lang, 'emotes')}
                    className={`touch-manipulation min-h-[38px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                      emotesOpen
                        ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]'
                        : 'bg-[#141B33] border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647]'
                    }`}
                  >
                    <Smile className={`w-3.5 h-3.5 shrink-0 ${emotesOpen ? 'text-[#0B1021]' : 'text-[#FFB000]'}`} />
                    <span className="whitespace-nowrap">{t(lang, 'emotes')}</span>
                  </button>
                )}

                {voiceState && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onRetryVoice?.();
                    }}
                    title={voiceState.status === 'connected' ? t(lang, 'voiceConnectedTitle') : t(lang, 'voiceReconnectTitle')}
                    className={`touch-manipulation min-h-[38px] px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                      voiceState.status === 'connected'
                        ? voiceState.peerSpeaking
                          ? 'bg-emerald-600 border-emerald-400 text-[#FFFFFF]'
                          : 'bg-[#141B33] border-[#2A3868] text-emerald-300 hover:bg-[#1C2647]'
                        : voiceState.status === 'error'
                        ? 'bg-rose-600 border-rose-400 text-[#FFFFFF] hover:bg-rose-500'
                        : 'bg-[#141B33] border-[#2A3868] text-[#FFB000] hover:bg-[#1C2647]'
                    }`}
                  >
                    {voiceState.status === 'connected' ? (
                      <Wifi className={`w-3.5 h-3.5 shrink-0 ${voiceState.peerSpeaking ? 'text-[#FFFFFF]' : 'text-emerald-400'}`} />
                    ) : (
                      <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${voiceState.status === 'connecting' ? 'animate-spin text-[#FFB000]' : 'text-[#FFFFFF]'}`} />
                    )}
                    <span className="whitespace-nowrap">
                      {voiceState.status === 'connected'
                        ? voiceState.peerSpeaking
                          ? t(lang, 'speaking')
                          : t(lang, 'voiceHD')
                        : voiceState.status === 'error'
                        ? t(lang, 'refresh')
                        : '...'}
                    </span>
                  </button>
                )}
              </div>

              {emotesOpen && onSendEmote && (
                <div className="pointer-events-auto w-full max-w-[360px] sm:max-w-[440px] bg-[#141B33] border border-[#2A3868] rounded-xl p-2 shadow-2xl">
                  <EmoteBar
                    lang={lang}
                    compact
                    disabled={connectionStatus !== 'connected'}
                    latestEmote={latestRoomEmote}
                    myPlayerId={myPlayerId}
                    onTriggerEmote={(id) => {
                      onSendEmote(id);
                      setEmotesOpen(false);
                    }}
                  />
                </div>
              )}

              {!emotesOpen && latestRoomEmote && activeEmoteDef && (
                <div
                  className="pointer-events-none px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 shadow-lg animate-modal-in"
                  style={{
                    backgroundColor: activeEmoteDef.bubbleBg,
                    borderColor: activeEmoteDef.borderColor,
                    color: '#F8FAFC',
                  }}
                >
                  <span className="text-sm leading-none">{activeEmoteDef.emoji}</span>
                  <span className="truncate max-w-[200px]">
                    {t(lang, 'sentEmoteStatus', {
                      name: latestRoomEmote.senderId === myPlayerId ? t(lang, 'you') : latestRoomEmote.senderName,
                      emote: t(lang, activeEmoteDef.labelKey),
                    })}
                  </span>
                </div>
              )}

              {chatCollapsed && unreadRoomCount > 0 && latestRoomMsg && (
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSeenRoomCount(roomMessages.length);
                    setChatCollapsed(false);
                  }}
                  className="pointer-events-auto max-w-[260px] px-2.5 py-1 rounded-lg bg-[#141B33] border border-[#7C3AED] text-[11px] font-semibold text-[#FFFFFF] truncate cursor-pointer hover:bg-[#1C2647]"
                >
                  <span className="font-extrabold text-[#FFB000] mr-1">{latestRoomMsg.senderName}:</span>
                  <span>{latestRoomMsg.text}</span>
                </button>
              )}

              <ChatPanel
                variant="room"
                lang={lang}
                messages={roomMessages}
                myPlayerId={myPlayerId}
                disabled={connectionStatus !== 'connected'}
                collapsed={chatCollapsed}
                unreadCount={unreadRoomCount}
                onToggleCollapse={() => setChatCollapsed((prev) => !prev)}
                onSendMessage={(text) => onSendRoomMessage?.(text)}
                onDeleteMessage={onDeleteRoomMessage}
                onEditMessage={onEditRoomMessage}
              />
            </div>
          )}
        </div>

        {/* Top-Right: Player 2 Status */}
        <div className="min-w-0 justify-self-end flex flex-col gap-0.5 sm:gap-1 bg-[#141B33]/95 border border-[#7C3AED]/70 shadow-md rounded-xl px-1.5 py-0.5 sm:px-2 sm:py-1 w-full sm:max-w-[196px] text-[#FFFFFF]">
          <div className="flex items-center justify-between gap-1 text-[10px] sm:text-xs">
            <span className="font-mono-num text-[9.5px] sm:text-[11px] font-extrabold text-[#FFFFFF] shrink-0 whitespace-nowrap">
              {t(lang, 'wins')}: {td(vs.p2Wins, lang)}/{td(scoreDenominator, lang)}
            </span>
            <span className="inline-flex items-center gap-0.5 sm:gap-1 font-extrabold text-[#DDD6FE] min-w-0">
              {p2EmoteEmoji && <span className="text-xs sm:text-sm leading-none shrink-0">{p2EmoteEmoji}</span>}
              <span className="truncate">{p2Label}</span>
              <Flame className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#7C3AED] shrink-0" />
            </span>
          </div>

          {p2Bundle && (
            <div className="flex items-center justify-end gap-1 text-[9px] sm:text-[10px] text-slate-200 min-w-0">
              <span className="truncate font-bold">
                #{td(String(p2Bundle.number).padStart(3, '0'), lang)} {localizeBundle(p2Bundle, lang).name}
              </span>
              <div className="rounded bg-[#10172E] border border-[#7C3AED]/80 p-0.5 shrink-0">
                <BundleThumbnail bundle={p2Bundle} size={18} />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-[9.5px] sm:text-[11px] font-mono-num tabular-nums font-extrabold text-[#FFFFFF]">
            <span className="whitespace-nowrap">{td(p2.hp, lang)}/{td(p2.maxHp, lang)}</span>
            <span className="whitespace-nowrap text-slate-300">{t(lang, 'hpShort')}</span>
          </div>
          <div className="w-full h-1 sm:h-1.5 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
            <div
              className="h-full will-change-transform transition-transform duration-150 ease-out origin-right rtl:origin-left"
              style={{
                width: '100%',
                transform: `scaleX(${p2HpPct / 100})`,
                backgroundColor: p2HpPct > 30 ? '#7C3AED' : '#F43F5E',
              }}
            />
          </div>

          <div className="flex items-center justify-between text-[9.5px] sm:text-[11px] font-mono-num tabular-nums font-bold text-[#DDD6FE]">
            <span className="whitespace-nowrap">{td(p2.shield, lang)}/{td(p2.maxShield, lang)}</span>
            <span className="whitespace-nowrap">{t(lang, 'shield')}</span>
          </div>
          <div className="w-full h-1 sm:h-1.5 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
            <div
              className="h-full will-change-transform transition-transform duration-150 ease-out origin-right rtl:origin-left"
              style={{
                width: '100%',
                transform: `scaleX(${p2ShPct / 100})`,
                backgroundColor: p2.guardActive ? '#8B5CF6' : '#7C3AED',
              }}
            />
          </div>

          <div className="flex items-center justify-between gap-1.5 pt-0.5 text-[9px] sm:text-[10px] font-bold text-slate-200">
            <div className="flex items-center gap-1">
              {Array.from({ length: p2.maxDashCharges }).map((_, idx) => {
                const filled = idx < p2.dashCharges;
                const recharging = idx === p2.dashCharges;
                const ratio = filled ? 1 : recharging ? Math.max(0, Math.min(1, p2.dashRechargeRatio)) : 0;
                return (
                  <span key={idx} className="w-4 h-1 rounded-sm bg-[#0B1021] border border-white/10 overflow-hidden">
                    <span
                      className={`block h-full w-full origin-right rtl:origin-left ${filled ? 'bg-[#7C3AED]' : 'bg-[#7C3AED]/65'}`}
                      style={{ transform: `scaleX(${ratio})` }}
                    />
                  </span>
                );
              })}
            </div>
            <span className="inline-flex items-center gap-0.5">
              <span>{t(lang, 'dash')}</span>
              <Zap className="w-3 h-3 text-[#7C3AED]" />
            </span>
          </div>

          {(p2.multishotTimer > 0 || p2.rapidFireTimer > 0 || p2.overchargeTimer > 0) && (
            <div className="flex flex-wrap items-center justify-end gap-1 pt-0.5 text-[10px] font-mono-num">
              {p2.overchargeTimer > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#0B1021] border border-[#FFB000]/70 text-[#FFB000] font-semibold">
                  {t(lang, 'buffPower', { s: td(Math.ceil(p2.overchargeTimer), lang) })}
                </span>
              )}
              {p2.rapidFireTimer > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-[#0B1021] border border-orange-400/60 text-orange-300 font-semibold">
                  {t(lang, 'buffRapid', { s: td(Math.ceil(p2.rapidFireTimer), lang) })}
                </span>
              )}
              {(() => {
                const shotCount = Math.min(
                  5,
                  2 +
                    (p2.multishotTimer > 0 ? 1 : 0) +
                    (p2.overchargeTimer > 0 ? 1 : 0) +
                    (p2.rapidFireTimer > 0 ? 1 : 0)
                );
                const maxBuff = Math.ceil(
                  Math.max(p2.multishotTimer, p2.overchargeTimer, p2.rapidFireTimer)
                );
                return (
                  <span className="px-1.5 py-0.5 rounded bg-[#0B1021] border border-sky-400/60 text-sky-300 font-bold">
                    {td(shotCount, lang)}{t(lang, 'timesSuffix')} · {td(maxBuff, lang)}{t(lang, 'secUnit')}
                  </span>
                );
              })()}
            </div>
          )}

          {isOnline && (
            <div className="flex items-center justify-end gap-1.5 pt-0.5 text-[10px]">
              {p2MutedByMe ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0B1021] border border-rose-400/60 text-rose-300 font-bold">
                  <VolumeX className="w-3 h-3" />
                  <span>{t(lang, 'mutedByYou')}</span>
                </span>
              ) : p2Speaking ? (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0B1021] border border-emerald-400/60 text-emerald-300 font-bold">
                  <Mic className="w-3 h-3" />
                  <span>{t(lang, 'speaking')}</span>
                </span>
              ) : p2MicOff ? (
                <span className="inline-flex items-center gap-1 text-slate-400 font-semibold">
                  <MicOff className="w-3 h-3 text-slate-400" />
                  <span>{t(lang, 'micOff')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                  <Mic className="w-3 h-3" />
                  <span>{t(lang, 'micOn')}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls: Single-Player Touch Controls for Online Mode OR Split Dual Controls for Local 2P */}
      {!controlsActive ? null : isOnline ? (
        showOnlinePads ? (
          <div className="pointer-events-none relative z-50 flex items-end justify-between gap-2 pb-0.5 select-none">
            <SideJoystick
              accentClass={myRole === 1 ? 'bg-[#FFB000]' : 'bg-[#7C3AED]'}
              ringClass={myRole === 1 ? 'border-[#FFB000]' : 'border-[#7C3AED]'}
              label={t(lang, 'moveFighterLabel')}
              sizeClass="w-[74px] h-[74px] sm:w-22 sm:h-22"
              controlsActive={controlsActive}
              resetKey={resetKey}
              onMove={onP1Move}
            />
            <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onP1Guard();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className={`min-h-[36px] h-8 sm:h-10 px-2.5 sm:px-3 rounded-lg sm:rounded-xl text-[10.5px] sm:text-xs font-extrabold border touch-none select-none active:scale-95 cursor-pointer ${
                    myFighter.guardActive
                      ? 'bg-[#7C3AED] text-[#FFFFFF] border-[#8B5CF6]'
                      : myGuardReady
                      ? 'bg-[#0B1021] text-sky-300 border-[#2A3868] hover:bg-[#1C2647]'
                      : 'bg-[#141B33]/85 text-slate-400 border-[#2A3868]'
                  }`}
                >
                  <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 inline mr-1" />
                  {t(lang, 'guard')}
                </button>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onP1Dash();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="min-h-[36px] h-8 sm:h-10 px-2.5 sm:px-3 bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] rounded-lg sm:rounded-xl text-[10.5px] sm:text-xs font-extrabold text-[#FFFFFF] shadow-md touch-none select-none cursor-pointer"
                >
                  {t(lang, 'dash')}
                </button>
              </div>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (p1StrikePointerRef.current !== null && p1StrikePointerRef.current !== e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(p1StrikePointerRef.current)) {
                        e.currentTarget.releasePointerCapture(p1StrikePointerRef.current);
                      }
                    } catch {
                      // ignore
                    }
                  }
                  p1StrikePointerRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  setP1StrikeHeldUi(true);
                  onP1Strike();
                  onP1StrikeHeldChange?.(true);
                }}
                onPointerUp={(e) => {
                  if (p1StrikePointerRef.current === null || p1StrikePointerRef.current === e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // ignore
                    }
                    releaseP1Hold();
                  }
                }}
                onPointerCancel={releaseP1Hold}
                onLostPointerCapture={releaseP1Hold}
                onClick={(e) => e.stopPropagation()}
                className={`min-h-[44px] h-11 sm:h-12 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-extrabold border-2 touch-none select-none cursor-pointer shadow-lg transition-transform duration-100 ${
                  myRole === 1
                    ? p1StrikeHeldUi
                      ? 'bg-[#FFC425] border-[#FFCA28] text-[#0B1021] scale-95'
                      : 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021]'
                    : p1StrikeHeldUi
                    ? 'bg-[#6D28D9] border-[#8B5CF6] text-[#FFFFFF] scale-95'
                    : 'bg-[#7C3AED] hover:bg-[#6D28D9] border-[#8B5CF6] text-[#FFFFFF]'
                }`}
              >
                {t(lang, 'strike')}
              </button>
              <span className="hidden lg:block text-[10px] px-1.5 py-0.5 rounded bg-[#141B33]/90 border border-[#2A3868] text-slate-200 font-bold font-mono-num">
                {t(lang, 'onlineKeyboardHint')}
              </span>
            </div>
          </div>
        ) : (
          <div className="hidden sm:flex items-center justify-center text-[11px]">
            <span className="px-2 py-0.5 rounded bg-[#141B33]/90 text-slate-200 font-bold border border-[#2A3868]">
              {t(lang, 'onlineKeyboardHint')}
            </span>
          </div>
        )
      ) : showPads ? (
        <div className="pointer-events-none relative z-50 flex items-end justify-between gap-1.5 pb-0.5 select-none">
          {/* Player 1 Controls (Left Zone) */}
          <div className="pointer-events-none flex items-end gap-1 sm:gap-2 max-w-[48vw]">
            <SideJoystick
              accentClass="bg-[#FFB000]"
              ringClass="border-[#FFB000]"
              label={t(lang, 'player1Left')}
              sizeClass="w-[62px] h-[62px] min-[400px]:w-[68px] min-[400px]:h-[68px] sm:w-20 sm:h-20"
              controlsActive={controlsActive}
              resetKey={resetKey}
              onMove={onP1Move}
            />
            <div className="pointer-events-auto flex flex-col gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onP1Guard();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className={`min-h-[34px] h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-extrabold border touch-none select-none active:scale-95 cursor-pointer ${
                    p1.guardActive
                      ? 'bg-[#FFB000] text-[#0B1021] border-[#FFCA28]'
                      : p1GuardReady
                      ? 'bg-[#0B1021] text-[#FFB000] border-[#2A3868] hover:bg-[#1C2647]'
                      : 'bg-[#141B33]/85 text-slate-400 border-[#2A3868]'
                  }`}
                >
                  <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 inline mr-0.5 sm:mr-1" />
                  {t(lang, 'guard')}
                </button>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onP1Dash();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="min-h-[34px] h-8 sm:h-9 px-2 sm:px-2.5 bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-extrabold text-[#FFFFFF] shadow-md touch-none select-none cursor-pointer"
                >
                  {t(lang, 'dash')}
                </button>
              </div>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (p1StrikePointerRef.current !== null && p1StrikePointerRef.current !== e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(p1StrikePointerRef.current)) {
                        e.currentTarget.releasePointerCapture(p1StrikePointerRef.current);
                      }
                    } catch {
                      // ignore
                    }
                  }
                  p1StrikePointerRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  setP1StrikeHeldUi(true);
                  onP1Strike();
                  onP1StrikeHeldChange?.(true);
                }}
                onPointerUp={(e) => {
                  if (p1StrikePointerRef.current === null || p1StrikePointerRef.current === e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // ignore
                    }
                    releaseP1Hold();
                  }
                }}
                onPointerCancel={releaseP1Hold}
                onLostPointerCapture={releaseP1Hold}
                onClick={(e) => e.stopPropagation()}
                className={`min-h-[38px] h-9 sm:h-11 px-2.5 sm:px-3.5 text-[#0B1021] rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-extrabold border-2 border-[#FFCA28] touch-none select-none cursor-pointer shadow-lg transition-transform duration-100 ${
                  p1StrikeHeldUi
                    ? 'bg-[#FFC425] scale-95'
                    : 'bg-[#FFB000] hover:bg-[#FFC425] active:scale-95'
                }`}
              >
                {t(lang, 'p1Strike')}
              </button>
              <span className="hidden lg:block text-[10px] px-1.5 py-0.5 rounded bg-[#141B33]/90 border border-[#2A3868] text-slate-200 font-bold font-mono-num">
                {t(lang, 'p1KeyboardHint')}
              </span>
            </div>
          </div>

          {/* Player 2 Controls (Right Zone) */}
          <div className="pointer-events-none flex items-end justify-end gap-1 sm:gap-2 max-w-[48vw]">
            <div className="pointer-events-auto flex flex-col items-end gap-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onP2Dash();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className="min-h-[34px] h-8 sm:h-9 px-2 sm:px-2.5 bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-extrabold text-[#FFFFFF] shadow-md touch-none select-none cursor-pointer"
                >
                  {t(lang, 'dash')}
                </button>
                <button
                  type="button"
                  onContextMenu={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onP2Guard();
                  }}
                  onClick={(e) => e.stopPropagation()}
                  className={`min-h-[34px] h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg sm:rounded-xl text-[10px] sm:text-[11px] font-extrabold border touch-none select-none active:scale-95 cursor-pointer ${
                    p2.guardActive
                      ? 'bg-[#7C3AED] text-[#FFFFFF] border-[#8B5CF6]'
                      : p2GuardReady
                      ? 'bg-[#0B1021] text-[#DDD6FE] border-[#2A3868] hover:bg-[#1C2647]'
                      : 'bg-[#141B33]/85 text-slate-400 border-[#2A3868]'
                  }`}
                >
                  <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 inline mr-0.5 sm:mr-1" />
                  {t(lang, 'guard')}
                </button>
              </div>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (p2StrikePointerRef.current !== null && p2StrikePointerRef.current !== e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(p2StrikePointerRef.current)) {
                        e.currentTarget.releasePointerCapture(p2StrikePointerRef.current);
                      }
                    } catch {
                      // ignore
                    }
                  }
                  p2StrikePointerRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  setP2StrikeHeldUi(true);
                  onP2Strike();
                  onP2StrikeHeldChange?.(true);
                }}
                onPointerUp={(e) => {
                  if (p2StrikePointerRef.current === null || p2StrikePointerRef.current === e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // ignore
                    }
                    releaseP2Hold();
                  }
                }}
                onPointerCancel={releaseP2Hold}
                onLostPointerCapture={releaseP2Hold}
                onClick={(e) => e.stopPropagation()}
                className={`min-h-[38px] h-9 sm:h-11 px-2.5 sm:px-3.5 text-[#FFFFFF] rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-extrabold border-2 border-[#8B5CF6] touch-none select-none cursor-pointer shadow-lg transition-transform duration-100 ${
                  p2StrikeHeldUi ? 'bg-[#6D28D9] scale-95' : 'bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-95'
                }`}
              >
                {t(lang, 'p2Strike')}
              </button>
              <span className="hidden lg:block text-[10px] px-1.5 py-0.5 rounded bg-[#141B33]/90 border border-[#2A3868] text-slate-200 font-bold font-mono-num">
                {t(lang, 'p2KeyboardHint')}
              </span>
            </div>
            <SideJoystick
              accentClass="bg-[#7C3AED]"
              ringClass="border-[#7C3AED]"
              label={t(lang, 'player2Right')}
              sizeClass="w-[62px] h-[62px] min-[400px]:w-[68px] min-[400px]:h-[68px] sm:w-20 sm:h-20"
              controlsActive={controlsActive}
              resetKey={resetKey}
              onMove={onP2Move}
            />
          </div>
        </div>
      ) : (
        <div className="hidden sm:flex items-center justify-between text-[11px] px-2">
          <span className="px-2 py-0.5 rounded bg-[#141B33]/90 text-slate-200 font-bold border border-[#2A3868]">{t(lang, 'p1KeyboardHint')}</span>
          <span className="px-2 py-0.5 rounded bg-[#141B33]/90 text-slate-200 font-bold border border-[#2A3868]">{t(lang, 'p2KeyboardHint')}</span>
        </div>
      )}
    </div>
  );
};
