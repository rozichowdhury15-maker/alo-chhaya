import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Bomb, BookOpen, Crosshair, Flame, Gamepad2, Heart, Maximize2, Minimize2, Minus, Pause, Plus, Shield, Sparkles, Volume2, VolumeX, Waves, X, Zap } from 'lucide-react';
import { BOSS_ARCHETYPES, getBossArchetypeForLevel } from '../game/bossArchetypes';
import { formatNumber } from '../game/format';
import { getFullscreenLabel, getZoomLabels, useFullscreen } from '../game/fullscreen';
import { localizeBossArchetype, localizeLevelTitleAndObjective, localizeRelic } from '../game/gameDataI18n';
import { isRtlLanguage, localizeTierName, t, td } from '../game/languages';
import { getLevelConfig } from '../game/levels';
import { RELICS } from '../game/relics';
import { HudSnapshot, Language, WeaponFireMode } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  lang: Language;
  muted: boolean;
  controlsActive: boolean;
  resetKey: number;
  discoveredCount: number;
  totalBestiaryCount: number;
  onToggleMute: () => void;
  onPause: () => void;
  onOpenBestiary: () => void;
  onTouchMove: (dx: number, dy: number) => void;
  onTouchStrike: () => void;
  onStrikeHeldChange: (held: boolean) => void;
  onTouchDash: () => void;
  onTouchGuard: () => void;
  onTouchPulse: () => void;
  onTriggerSkillMissile: () => void;
  onTriggerSkillSurge: () => void;
  onTriggerSkillWave: () => void;
  onSetWeaponMode: (mode: WeaponFireMode) => void;
  onTriggerLifeSurge: () => void;
  cameraZoom?: number;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onZoomFit?: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  lang,
  muted,
  controlsActive,
  resetKey,
  discoveredCount,
  totalBestiaryCount,
  onToggleMute,
  onPause,
  onOpenBestiary,
  onTouchMove,
  onTouchStrike,
  onStrikeHeldChange,
  onTouchDash,
  onTouchGuard,
  onTouchPulse,
  onTriggerSkillMissile,
  onTriggerSkillSurge,
  onTriggerSkillWave,
  onSetWeaponMode,
  onTriggerLifeSurge,
  cameraZoom = 1,
  onZoomIn,
  onZoomOut,
  onZoomFit,
}) => {
  const [showTouchControls, setShowTouchControls] = useState(true);
  const { isFullscreen, toggleFullscreen, supported: fullscreenSupported } = useFullscreen();
  const isRtl = isRtlLanguage(lang);
  const fsLabel = getFullscreenLabel(lang, isFullscreen);
  const zoomLabels = getZoomLabels(lang);
  const isFitZoom = Math.abs(cameraZoom - 1) < 0.03;
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [strikePressed, setStrikePressed] = useState(false);
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const strikePointerIdRef = useRef<number | null>(null);
  const onTouchMoveRef = useRef(onTouchMove);
  const onStrikeHeldChangeRef = useRef(onStrikeHeldChange);

  useEffect(() => {
    onTouchMoveRef.current = onTouchMove;
  }, [onTouchMove]);

  useEffect(() => {
    onStrikeHeldChangeRef.current = onStrikeHeldChange;
  }, [onStrikeHeldChange]);

  useEffect(() => {
    const onPointerTouch = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setShowTouchControls(true);
      }
    };
    window.addEventListener('pointerdown', onPointerTouch, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onPointerTouch);
    };
  }, []);

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = Math.max(18, rect.width * 0.38);
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.5 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 0.5 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });

    if (dist < 1.8) {
      onTouchMoveRef.current(0, 0);
    } else {
      const norm = Math.min(1, Math.pow(clamped / maxRadius, 0.88));
      onTouchMoveRef.current(Math.cos(angle) * norm, Math.sin(angle) * norm);
    }
  };

  const resetJoystick = useCallback(() => {
    activePointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onTouchMoveRef.current(0, 0);
  }, []);

  const releaseStrikeHold = useCallback(() => {
    strikePointerIdRef.current = null;
    setStrikePressed(false);
    onStrikeHeldChangeRef.current(false);
  }, []);

  const resetAllTouches = useCallback(() => {
    resetJoystick();
    releaseStrikeHold();
  }, [resetJoystick, releaseStrikeHold]);

  useEffect(() => {
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (activePointerIdRef.current !== null && activePointerIdRef.current === e.pointerId) {
        resetJoystick();
      }
      if (strikePointerIdRef.current !== null && strikePointerIdRef.current === e.pointerId) {
        releaseStrikeHold();
      }
    };
    const onWindowTouchCancel = () => {
      resetAllTouches();
    };
    const onWindowBlur = () => {
      resetAllTouches();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        resetAllTouches();
      }
    };
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    window.addEventListener('touchcancel', onWindowTouchCancel);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      window.removeEventListener('touchcancel', onWindowTouchCancel);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [releaseStrikeHold, resetAllTouches, resetJoystick]);

  useEffect(() => {
    resetAllTouches();
  }, [controlsActive, resetKey, resetAllTouches]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100));
  const maxSpirit = Math.max(1, hud.maxSpirit ?? 100);
  const spiritPct = Math.max(0, Math.min(100, (hud.spirit / maxSpirit) * 100));
  const spiritFull = hud.spirit >= maxSpirit;
  const bossPct = hud.bossActive ? Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100)) : 0;
  const guardReady = hud.guardReadyRatio >= 0.99;
  const wavePct = hud.portalOpen
    ? 100
    : hud.bossActive
    ? Math.max(5, Math.round(100 - bossPct))
    : Math.max(
        5,
        Math.min(100, Math.round(((Math.max(1, hud.waveStage) - 0.5) / Math.max(1, hud.wavesTotal)) * 100))
      );
  const powerLevel = hud.powerLevel ?? 12;
  const skillStates = hud.skills ?? {
    missile: { cooldown: 0, maxCooldown: 11, ready: true },
    surge: { cooldown: 0, maxCooldown: 14, ready: true },
    wave: { cooldown: 0, maxCooldown: 13, ready: true },
    lifeSurge: { cooldown: 0, maxCooldown: 14, ready: true },
  };
  const lifeSurgeState = skillStates.lifeSurge ?? { cooldown: 0, maxCooldown: 14, ready: true };
  const activeWeaponMode: WeaponFireMode = hud.weaponMode ?? 'default';

  const levelConfig = getLevelConfig(hud.level);
  const localizedLevelTitle = hud.isGroup50Battle
    ? t(lang, 'group50ArenaTitle')
    : localizeLevelTitleAndObjective(levelConfig, lang).title;
  const matchedBoss = hud.bossActive
    ? BOSS_ARCHETYPES.find((b) => b.nameEn === hud.bossNameEn) ?? getBossArchetypeForLevel(hud.level)
    : null;
  const localizedBoss = matchedBoss ? localizeBossArchetype(matchedBoss, lang) : null;

  const levelLabel = hud.isGroup50Battle
    ? t(lang, 'group50ArenaBadge')
    : `${t(lang, 'levelLabel')}: ${formatNumber(hud.level, lang)}`;
  const tierName = localizeTierName(lang, hud.dangerTier, hud.tierNameEn, hud.tierNameBn);
  const tierLabel = hud.isGroup50Battle
    ? t(lang, 'groupLobbyTitle')
    : `${t(lang, 'tierLabel')} ${td(hud.dangerTier, lang)}: ${tierName}`;

  const renderWeaponBoostStrip = () => {
    const weaponButtons: Array<{
      mode: Exclude<WeaponFireMode, 'default'>;
      label: string;
      icon: React.ReactNode;
      activeCls: string;
    }> = [
      {
        mode: 'multishot',
        label: t(lang, 'weaponMultiShort'),
        icon: <Sparkles className="w-3.5 h-3.5 shrink-0" />,
        activeCls: 'bg-cyan-400/95 border-cyan-100 text-slate-950 shadow-md shadow-cyan-500/25',
      },
      {
        mode: 'bomb',
        label: t(lang, 'weaponBombShort'),
        icon: <Bomb className="w-3.5 h-3.5 shrink-0" />,
        activeCls: 'bg-orange-400/95 border-orange-100 text-slate-950 shadow-md shadow-orange-500/25',
      },
      {
        mode: 'plasma',
        label: t(lang, 'weaponPlasmaShort'),
        icon: <Zap className="w-3.5 h-3.5 shrink-0" />,
        activeCls: 'bg-purple-400/95 border-purple-100 text-slate-950 shadow-md shadow-purple-500/25',
      },
    ];

    const lifeCd = Math.max(0, lifeSurgeState.cooldown);
    const lifeMaxCd = Math.max(0.1, lifeSurgeState.maxCooldown);
    const lifeFillPct = lifeSurgeState.ready ? 100 : Math.max(0, Math.min(100, (1 - lifeCd / lifeMaxCd) * 100));

    return (
      <div className="pointer-events-auto relative z-50 flex flex-wrap items-center gap-1 max-w-[216px] sm:max-w-none">
        {weaponButtons.map((btn) => {
          const isActive = activeWeaponMode === btn.mode;
          return (
            <button
              key={btn.mode}
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onSetWeaponMode(btn.mode);
              }}
              onClick={(e) => e.stopPropagation()}
              aria-pressed={isActive}
              className={`touch-none select-none min-h-[28px] h-7 sm:h-9 px-1.5 sm:px-2.5 rounded-lg border text-[9.5px] sm:text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap transition-transform duration-100 active:scale-95 cursor-pointer ${
                isActive
                  ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-sm'
                  : 'bg-[#0B1021] border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647]'
              }`}
            >
              {btn.icon}
              <span>{btn.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (lifeSurgeState.ready) onTriggerLifeSurge();
          }}
          onClick={(e) => e.stopPropagation()}
          disabled={!lifeSurgeState.ready}
          title={`${t(lang, 'skillLifeSurge')} (4)`}
          className={`relative overflow-hidden touch-none select-none min-h-[28px] h-7 sm:h-9 px-1.5 sm:px-2.5 rounded-lg border text-[9.5px] sm:text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap transition-transform duration-100 active:scale-95 ${
            lifeSurgeState.ready
              ? 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] shadow-sm cursor-pointer'
              : 'bg-[#141B33]/95 border-[#2A3868] text-slate-300 cursor-not-allowed'
          }`}
        >
          <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span>{lifeSurgeState.ready ? t(lang, 'skillLifeSurge') : `${td(Math.ceil(lifeCd), lang)}${t(lang, 'secUnit')}`}</span>
          {!lifeSurgeState.ready && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0B1021]">
              <div
                className="h-full bg-emerald-400 origin-left rtl:origin-right transition-transform duration-150"
                style={{ width: '100%', transform: `scaleX(${lifeFillPct / 100})` }}
              />
            </div>
          )}
        </button>
      </div>
    );
  };

  const renderSkillButtons = (compact: boolean) => {
    const defs = [
      {
        id: 'missile',
        keyHint: '1',
        label: t(lang, 'skillMissile'),
        state: skillStates.missile,
        onUse: onTriggerSkillMissile,
        icon: <Crosshair className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />,
        activeCls: 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] shadow-sm',
        barCls: 'bg-[#7C3AED]',
      },
      {
        id: 'surge',
        keyHint: '2',
        label: t(lang, 'skillSurge'),
        state: skillStates.surge,
        onUse: onTriggerSkillSurge,
        icon: <Zap className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />,
        activeCls: 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] shadow-sm',
        barCls: 'bg-[#7C3AED]',
      },
      {
        id: 'wave',
        keyHint: '3',
        label: t(lang, 'skillShieldWave'),
        state: skillStates.wave,
        onUse: onTriggerSkillWave,
        icon: <Waves className="w-3 h-3 sm:w-4 sm:h-4 shrink-0" />,
        activeCls: 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] shadow-sm',
        barCls: 'bg-[#7C3AED]',
      },
    ];

    return (
      <div className="pointer-events-auto relative z-50 flex items-center gap-1 sm:gap-1.5">
        {defs.map((sk) => {
          const cd = Math.max(0, sk.state.cooldown);
          const maxCd = Math.max(0.1, sk.state.maxCooldown);
          const fillPct = sk.state.ready ? 100 : Math.max(0, Math.min(100, (1 - cd / maxCd) * 100));
          return (
            <button
              key={sk.id}
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (sk.state.ready) sk.onUse();
              }}
              onClick={(e) => {
                e.stopPropagation();
              }}
              disabled={!sk.state.ready}
              aria-label={sk.label}
              title={`${sk.label} (${sk.keyHint})`}
              className={`relative overflow-hidden touch-none select-none rounded-lg sm:rounded-xl border font-extrabold transition-transform duration-100 active:scale-95 flex flex-col items-center justify-center ${
                compact ? 'min-w-[40px] h-9 px-1 sm:min-w-[48px] sm:h-11 sm:px-1.5' : 'min-w-[48px] h-10 px-1.5 sm:min-w-[54px] sm:h-12 sm:px-2'
              } ${
                sk.state.ready
                  ? `${sk.activeCls} cursor-pointer`
                  : 'bg-[#141B33]/95 border-[#2A3868] text-slate-300 cursor-not-allowed'
              }`}
            >
              <div className="relative z-10 flex items-center gap-0.5 sm:gap-1">
                {sk.icon}
                {!sk.state.ready ? (
                  <span className="font-mono-num text-[9.5px] sm:text-[10.5px] font-extrabold text-[#FFFFFF]">
                    {td(Math.ceil(cd), lang)}
                  </span>
                ) : (
                  <span className="hidden sm:inline text-[9px] font-mono-num opacity-80">[{sk.keyHint}]</span>
                )}
              </div>
              <span className="relative z-10 text-[8px] sm:text-[9px] leading-tight mt-0.5 truncate max-w-[42px] sm:max-w-[52px]">
                {sk.label}
              </span>
              {!sk.state.ready && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 sm:h-1 bg-[#0B1021]">
                  <div
                    className={`h-full ${sk.barCls} origin-left rtl:origin-right transition-transform duration-150`}
                    style={{ width: '100%', transform: `scaleX(${fillPct / 100})` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`pointer-events-none fixed inset-0 ${
        controlsActive ? 'z-50' : 'z-20'
      } flex flex-col justify-between p-1 sm:p-1.5 select-none`}
    >
      {/* Top Perimeter Bar */}
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-1 sm:gap-2">
          {/* Top-Left (Top-Right in RTL): Compact Mini-HUD + Zoom Controls */}
          <div className="flex-initial flex flex-col items-start gap-1">
            <div className="flex flex-col gap-0.5 sm:gap-1 min-w-[132px] max-w-[186px] sm:max-w-[236px] sm:min-w-[196px] bg-[#141B33]/95 border border-[#2A3868] shadow-md rounded-xl px-2 py-1 text-[#FFFFFF]">
            {/* Mobile Level Summary */}
            <div className="flex md:hidden flex-col gap-0.5 text-[10.5px] font-extrabold border-b border-white/10 pb-0.5">
              <div className="flex items-center justify-between gap-1 text-[#FFFFFF]">
                <span className="font-mono-num truncate">{levelLabel}</span>
                <span className="font-mono-num text-slate-200 whitespace-nowrap shrink-0">
                  {hud.portalOpen
                    ? t(lang, 'portalOpen')
                    : `${td(hud.waveStage, lang)}/${td(hud.wavesTotal, lang)} · ${td(wavePct, lang)}%`}
                </span>
              </div>
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span
                  className="font-extrabold tracking-wide truncate px-1 py-0.2 rounded bg-[#0B1021] border border-white/10"
                  style={{ color: hud.tierColor }}
                >
                  {tierLabel}
                </span>
                <span className="font-mono-num font-extrabold text-[#FFB000] shrink-0">
                  {t(lang, 'powerLevelShort', { level: td(powerLevel, lang) })}
                </span>
              </div>
            </div>

            {/* HP Bar */}
            <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-xs min-w-0">
              <span className="inline-flex items-center gap-0.5 sm:gap-1 font-extrabold text-[#FFB000] min-w-0">
                <Flame className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
                <span className="truncate">{t(lang, 'health')}</span>
              </span>
              <span className="font-mono-num tabular-nums font-extrabold text-[#FFFFFF] whitespace-nowrap shrink-0">
                {td(hud.hp, lang)}/{td(hud.maxHp, lang)}
              </span>
            </div>
            <div className="w-full h-1.5 sm:h-2 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
              <div
                className="h-full will-change-transform transition-transform duration-150 ease-out origin-left rtl:origin-right"
                style={{
                  width: '100%',
                  transform: `scaleX(${hpPct / 100})`,
                  backgroundColor: hpPct > 35 ? '#FFB000' : '#F43F5E',
                }}
              />
            </div>

            {/* Energy Shield Bar */}
            <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-xs min-w-0">
              <span className="inline-flex items-center gap-0.5 sm:gap-1 font-extrabold text-sky-300 min-w-0">
                <Shield className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">{t(lang, 'shield')}</span>
              </span>
              <span className="font-mono-num tabular-nums font-bold text-[#FFFFFF] whitespace-nowrap shrink-0">
                {td(hud.shield, lang)}/{td(hud.maxShield, lang)}
                <span className="hidden sm:inline">
                  {hud.guardActive
                    ? ` · ${t(lang, 'onShort')}`
                    : guardReady
                    ? ` · ${t(lang, 'rdyShort')}`
                    : ''}
                </span>
              </span>
            </div>
            <div className="w-full h-1 sm:h-1.5 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
              <div
                className="h-full will-change-transform transition-transform duration-150 ease-out origin-left rtl:origin-right"
                style={{
                  width: '100%',
                  transform: `scaleX(${shieldPct / 100})`,
                  backgroundColor: hud.guardActive ? '#7C3AED' : '#38BDF8',
                }}
              />
            </div>

            {/* Spirit Gauge */}
            <div className="flex items-center justify-between gap-1 text-[9.5px] sm:text-xs min-w-0">
              <span className="inline-flex items-center gap-0.5 sm:gap-1 font-extrabold text-[#DDD6FE] min-w-0">
                <Sparkles className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
                <span className="truncate">{t(lang, 'spirit')}</span>
              </span>
              <span className="font-mono-num tabular-nums font-bold text-[#FFFFFF] whitespace-nowrap shrink-0">
                {td(hud.spirit, lang)}/{td(maxSpirit, lang)}
                {spiritFull ? (
                  <span className="hidden sm:inline text-[#FFB000] font-extrabold">{` · ${t(lang, 'ready')}`}</span>
                ) : null}
              </span>
            </div>
            <div className="w-full h-1 sm:h-1.5 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
              <div
                className="h-full will-change-transform transition-transform duration-150 ease-out origin-left rtl:origin-right"
                style={{
                  width: '100%',
                  transform: `scaleX(${spiritPct / 100})`,
                  backgroundColor: spiritFull ? '#FFB000' : '#7C3AED',
                }}
              />
            </div>

            {/* Dash Pips */}
            <div className="flex items-center justify-between gap-1.5 pt-0.5 text-[9.5px] sm:text-xs font-bold text-slate-200">
              <span className="inline-flex items-center gap-0.5 sm:gap-1">
                <Zap className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#FFB000] shrink-0" />
                <span>{t(lang, 'dash')}</span>
              </span>
              <div className="flex items-center gap-1 sm:gap-1.5">
                {Array.from({ length: hud.maxDashCharges }).map((_, idx) => {
                  const filled = idx < hud.dashCharges;
                  const recharging = idx === hud.dashCharges;
                  const fillRatio = filled ? 1 : recharging ? Math.max(0, Math.min(1, hud.dashRechargeRatio)) : 0;
                  return (
                    <span
                      key={idx}
                      className="relative w-3.5 sm:w-5 h-1 sm:h-1.5 rounded-sm bg-[#0B1021] border border-white/10 overflow-hidden"
                    >
                      <span
                        className={`block h-full w-full origin-left rtl:origin-right will-change-transform ${
                          filled ? 'bg-[#FFB000]' : 'bg-[#FFB000]/65'
                        }`}
                        style={{ transform: `scaleX(${fillRatio})` }}
                      />
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Active Power-Up Timers */}
            {(hud.multishotTimer > 0 ||
              hud.rapidFireTimer > 0 ||
              hud.magnetTimer > 0 ||
              hud.overchargeTimer > 0 ||
              hud.speedBoostTimer > 0 ||
              hud.slowTimer > 0) && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-1 border-t border-white/10 text-[10px] sm:text-[11px] font-mono-num">
                {hud.multishotTimer > 0 && (
                  <span className="text-sky-300 font-bold">
                    {t(lang, 'buffShots', { s: td(Math.ceil(hud.multishotTimer), lang) })}
                  </span>
                )}
                {hud.rapidFireTimer > 0 && (
                  <span className="text-orange-300 font-bold">
                    {t(lang, 'buffRapid', { s: td(Math.ceil(hud.rapidFireTimer), lang) })}
                  </span>
                )}
                {hud.magnetTimer > 0 && (
                  <span className="text-emerald-300 font-bold">
                    {t(lang, 'buffMagnet', { s: td(Math.ceil(hud.magnetTimer), lang) })}
                  </span>
                )}
                {hud.overchargeTimer > 0 && (
                  <span className="text-[#FFB000] font-bold">
                    {t(lang, 'buffPower', { s: td(Math.ceil(hud.overchargeTimer), lang) })}
                  </span>
                )}
                {hud.speedBoostTimer > 0 && (
                  <span className="text-lime-300 font-bold">
                    {t(lang, 'buffSpeed', { s: td(Math.ceil(hud.speedBoostTimer), lang) })}
                  </span>
                )}
                {hud.slowTimer > 0 && (
                  <span className="text-[#DDD6FE] font-bold">
                    {t(lang, 'buffSlow', { s: td(Math.ceil(hud.slowTimer), lang) })}
                  </span>
                )}
              </div>
            )}

            {hud.activeRelics.length > 0 && (
              <div className="pt-1 mt-0.5 border-t border-white/10 flex flex-wrap gap-1 text-[10px] sm:text-[11px]">
                {hud.activeRelics.map((id) => {
                  const r = RELICS[id];
                  const rLoc = localizeRelic(r, lang);
                  return (
                    <span
                      key={id}
                      title={rLoc.desc}
                      style={{ color: r.accentColor }}
                      className="font-bold px-1.5 py-0.5 rounded bg-[#0B1021] border border-[#2A3868]"
                    >
                      {rLoc.name}
                    </span>
                  );
                })}
              </div>
            )}
            </div>

            {onZoomIn && onZoomOut && onZoomFit && (
              <div
                dir="ltr"
                className="pointer-events-auto relative z-50 inline-flex items-center gap-0.5 bg-[#141B33]/95 border border-[#2A3868] rounded-lg p-0.5 shadow-sm w-fit"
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
          </div>

          {/* Top-Center: Level Progress, Wave, or Boss Bar (Desktop & Tablet) */}
          <div className="hidden md:flex flex-col items-center text-center bg-[#141B33]/95 border border-[#2A3868] shadow-md rounded-xl px-3.5 py-1 max-w-xl text-[#FFFFFF]">
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs font-extrabold tracking-wide">
              <span className="font-mono-num text-[#FFFFFF]">{levelLabel}</span>
              <span className="text-slate-400" aria-hidden="true">|</span>
              <span
                className="font-extrabold px-1.5 py-0.5 rounded bg-[#0B1021] border border-white/10"
                style={{ color: hud.tierColor }}
              >
                {tierLabel}
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-slate-200">
                {localizedLevelTitle}
              </span>
            </div>

            {hud.bossActive ? (
              <div className="w-72 mt-1.5">
                <div className="flex items-center justify-between gap-2 text-xs mb-0.5">
                  <span
                    className="font-extrabold truncate px-1.5 py-0.5 rounded bg-[#0B1021] border border-white/10"
                    style={{ color: hud.bossAccentColor ?? '#FDA4AF' }}
                  >
                    {localizedBoss?.name ?? t(lang, 'demonBoss')}
                    {hud.bossPhase === 3
                      ? ` · ${t(lang, 'phase3Overdrive')}`
                      : hud.bossPhase === 2
                      ? ` · ${t(lang, 'phase2Enraged')}`
                      : ''}
                  </span>
                  <span className="font-mono-num font-extrabold text-[#FFFFFF] shrink-0">
                    {td(hud.bossHp, lang)}/{td(hud.bossMaxHp, lang)}
                  </span>
                </div>
                {localizedBoss?.trait && (
                  <div className="text-[10px] font-bold text-[#FFB000] truncate mb-1">
                    {localizedBoss.trait}
                  </div>
                )}
                <div className="w-full h-2 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full will-change-transform transition-transform duration-150 ease-out origin-left rtl:origin-right"
                    style={{
                      width: '100%',
                      transform: `scaleX(${bossPct / 100})`,
                      backgroundColor: hud.bossAccentColor ?? '#7C3AED',
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold mt-1">
                <span className="font-mono-num text-[#FFFFFF] font-extrabold">
                  {t(lang, 'wave')} {td(hud.waveStage, lang)}/{td(hud.wavesTotal, lang)} · {t(lang, 'wavePctLabel', { pct: td(wavePct, lang) })}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num font-extrabold text-[#FFB000]">
                  {t(lang, 'powerLevelShort', { level: td(powerLevel, lang) })}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t(lang, 'braziers')} {td(hud.braziersLit, lang)}/{td(hud.braziersTotal, lang)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {hud.portalOpen
                    ? t(lang, 'enterPortal')
                    : `${t(lang, 'enemies')} ${td(hud.enemiesRemaining, lang)}`}
                </span>
                {(hud.windBoostActive || hud.windBlessingActive) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-sky-300 font-bold">
                      {hud.windBoostActive ? t(lang, 'windFlow') : t(lang, 'windSong')}
                    </span>
                  </>
                )}
                {hud.isGiantWave && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-orange-300 font-extrabold">
                      {t(lang, 'giantSurge')}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Top-Right: Score & Clear Pause/Close Controls */}
          <div className="relative z-50 flex flex-col sm:flex-row items-end sm:items-center justify-end gap-1 sm:gap-2 shrink-0">
            <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 sm:order-2">
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowTouchControls((prev) => !prev);
                }}
                aria-label={t(lang, 'togglePadsLabel')}
                title={t(lang, 'touchControlsTitle')}
                className={`pointer-events-auto touch-none select-none min-h-[32px] min-w-[32px] h-8 w-8 sm:min-h-[36px] sm:min-w-[36px] sm:h-9 sm:w-9 flex items-center justify-center border shadow-sm rounded-lg sm:rounded-xl active:scale-95 transition-all shrink-0 cursor-pointer ${
                  showTouchControls
                    ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]'
                    : 'bg-[#0B1021] border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647]'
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
                  className="pointer-events-auto touch-none select-none min-h-[32px] min-w-[32px] h-8 w-8 sm:min-h-[36px] sm:min-w-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl text-[#FFFFFF] active:scale-95 transition-all shrink-0 cursor-pointer"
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
                className="pointer-events-auto touch-none select-none min-h-[32px] min-w-[32px] h-8 w-8 sm:min-h-[36px] sm:min-w-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl text-[#FFB000] active:scale-95 transition-all shrink-0 cursor-pointer"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFB000]" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFB000]" />}
              </button>

              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onPause();
                }}
                aria-label={t(lang, 'pause')}
                title={t(lang, 'pause')}
                className="pointer-events-auto touch-none select-none min-h-[32px] min-w-[32px] h-8 w-8 sm:min-h-[36px] sm:min-w-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] shadow-sm rounded-lg sm:rounded-xl text-[#0B1021] active:scale-95 transition-all shrink-0 cursor-pointer"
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
                title={t(lang, 'pauseExitMenu')}
                className="pointer-events-auto touch-none select-none min-h-[32px] min-w-[32px] h-8 w-8 sm:min-h-[36px] sm:min-w-[36px] sm:h-9 sm:w-9 flex items-center justify-center bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl text-[#FFFFFF] active:scale-95 transition-all shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1 sm:gap-2 sm:order-1">
              <div className="bg-[#141B33]/95 border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl px-1.5 py-0.5 sm:px-2.5 sm:py-1 text-end text-[#FFFFFF]">
                <div className="text-[8.5px] sm:text-[10.5px] font-bold text-slate-300 leading-tight whitespace-nowrap">
                  {t(lang, 'score')}
                  {hud.combo > 1 ? (
                    <span className="ms-1 font-mono-num text-[#FFB000] font-extrabold">
                      {td(hud.combo, lang)}×
                    </span>
                  ) : null}
                </div>
                <div className="font-mono-num tabular-nums text-[11px] sm:text-sm font-extrabold text-[#FFFFFF] leading-tight whitespace-nowrap">
                  {formatNumber(hud.score, lang)}
                </div>
              </div>

              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenBestiary();
                }}
                aria-label={t(lang, 'bestiary')}
                title={t(lang, 'bestiary')}
                className="pointer-events-auto touch-none select-none min-h-[32px] h-8 sm:min-h-[40px] sm:h-9 px-1.5 sm:px-2.5 flex items-center gap-1 bg-[#141B33]/95 hover:bg-[#1C2647] border border-[#2A3868] shadow-sm rounded-lg sm:rounded-xl text-[#FFFFFF] active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3 h-3 sm:w-4 sm:h-4 text-[#FFB000] shrink-0" />
                <span className="font-mono-num tabular-nums text-[10px] sm:text-xs font-extrabold">
                  {td(discoveredCount, lang)}/{td(totalBestiaryCount, lang)}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Dedicated Compact Mobile Boss HP Bar */}
        {hud.bossActive && (
          <div className="md:hidden mx-auto w-full max-w-[300px] bg-[#141B33]/95 border border-[#2A3868] shadow-md rounded-xl px-2.5 py-1 text-[#FFFFFF]">
            <div className="flex items-center justify-between gap-2 text-[10px] mb-0.5">
              <span
                className="font-extrabold truncate px-1.5 py-0.5 rounded bg-[#0B1021] border border-white/10"
                style={{ color: hud.bossAccentColor ?? '#FDA4AF' }}
              >
                {localizedBoss?.name ?? t(lang, 'demonBoss')}
                {hud.bossPhase === 3
                  ? ` · ${t(lang, 'phase3Overdrive')}`
                  : hud.bossPhase === 2
                  ? ` · ${t(lang, 'phase2Enraged')}`
                  : ''}
              </span>
              <span className="font-mono-num tabular-nums font-extrabold text-[#FFFFFF] whitespace-nowrap shrink-0">
                {td(hud.bossHp, lang)}/{td(hud.bossMaxHp, lang)}
              </span>
            </div>
            {localizedBoss?.trait && (
              <div className="text-[9px] font-bold text-[#FFB000] truncate mb-0.5">
                {localizedBoss.trait}
              </div>
            )}
            <div className="w-full h-1.5 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
              <div
                className="h-full origin-left rtl:origin-right will-change-transform transition-transform duration-150 ease-out"
                style={{
                  width: '100%',
                  transform: `scaleX(${bossPct / 100})`,
                  backgroundColor: hud.bossAccentColor ?? '#7C3AED',
                }}
              />
            </div>
          </div>
        )}
        {/* Prominent Auto-Fading Wave or 10th-Level Titan Monster Warning Banner */}
        {(hud.waveBannerTimer ?? 0) > 0 && hud.waveBannerText && (
          <div
            className={`pointer-events-none mx-auto mt-0.5 px-3.5 py-1.5 sm:px-5 sm:py-2 rounded-xl shadow-xl text-center transition-opacity duration-200 border ${
              hud.bossActive
                ? 'bg-[#0B1021]/95 border-[#7C3AED] text-[#FFFFFF]'
                : 'bg-[#141B33]/95 border-[#FFB000] text-[#FFFFFF]'
            }`}
            style={{
              opacity: Math.max(0, Math.min(1, (hud.waveBannerTimer ?? 0) < 0.45 ? (hud.waveBannerTimer ?? 0) / 0.45 : 1)),
            }}
          >
            <div
              className={`font-mono-num text-[11px] sm:text-sm font-black tracking-wider uppercase ${
                hud.bossActive ? 'text-rose-300' : 'text-[#FFB000]'
              }`}
            >
              {hud.waveBannerText}
            </div>
            {hud.bossActive && localizedBoss?.trait && (
              <div className="text-[10px] sm:text-xs font-bold text-[#FFB000] mt-0.5">
                {localizedBoss.trait}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls Layer: Left-Side Weapon/Boost Strip + 3 Active Skills + Virtual Joystick & Action Buttons */}
      {controlsActive && (
        <div className="pointer-events-none relative z-50 flex items-end justify-between gap-2.5 pb-0.5 select-none">
          <div className="pointer-events-none flex flex-col items-start gap-1.5 shrink-0">
            {/* Compact 4-Button Weapon Mode & Life+ Strip */}
            {renderWeaponBoostStrip()}
            {/* 3 Left-Side Active Skill Buttons */}
            {renderSkillButtons(showTouchControls)}

            {showTouchControls && (
              <div
                ref={stickBaseRef}
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) {
                try {
                  if (e.currentTarget.hasPointerCapture(activePointerIdRef.current)) {
                    e.currentTarget.releasePointerCapture(activePointerIdRef.current);
                  }
                } catch {
                  // ignore
                }
              }
              activePointerIdRef.current = e.pointerId;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore unsupported capture
              }
              updateJoystick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (activePointerIdRef.current !== e.pointerId) return;
              updateJoystick(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (activePointerIdRef.current === e.pointerId) {
                try {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                } catch {
                  // ignore
                }
                resetJoystick();
              }
            }}
            onPointerCancel={(e) => {
              if (activePointerIdRef.current === null || activePointerIdRef.current === e.pointerId) {
                resetJoystick();
              }
            }}
            onLostPointerCapture={resetJoystick}
            aria-label={t(lang, 'dash')}
            className="pointer-events-auto relative w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-full bg-[#141B33]/88 border-2 border-[#FFB000] flex items-center justify-center touch-none select-none shrink-0 shadow-lg"
          >
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full border border-white/20 pointer-events-none" />
            <div
              className="absolute w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-full bg-[#FFB000] border-2 border-[#0B1021] shadow-md pointer-events-none will-change-transform"
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
            />
          </div>
            )}
          </div>

          {showTouchControls && (
          <div className="pointer-events-auto relative z-50 flex flex-col items-end gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTouchGuard();
                }}
                onClick={(e) => e.stopPropagation()}
                className={`min-h-[36px] h-8 sm:h-10 px-2.5 sm:px-3 rounded-lg sm:rounded-xl text-[10.5px] sm:text-xs font-extrabold border touch-none select-none transition-transform duration-100 active:scale-95 cursor-pointer ${
                  hud.guardActive
                    ? 'bg-[#7C3AED] text-[#FFFFFF] border-[#8B5CF6]'
                    : guardReady
                    ? 'bg-[#0B1021] text-sky-300 border-[#2A3868] hover:bg-[#1C2647]'
                    : 'bg-[#141B33]/85 text-slate-400 border-[#2A3868]'
                }`}
              >
                {t(lang, 'guard')}
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTouchDash();
                }}
                onClick={(e) => e.stopPropagation()}
                className="min-h-[36px] h-8 sm:h-10 px-2.5 sm:px-3 bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] rounded-lg sm:rounded-xl text-[10.5px] sm:text-xs font-extrabold text-[#FFFFFF] shadow-md touch-none select-none transition-transform duration-100 cursor-pointer"
              >
                {t(lang, 'dash')}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTouchPulse();
                }}
                onClick={(e) => e.stopPropagation()}
                className={`min-h-[38px] h-9 sm:h-11 px-2.5 sm:px-3.5 rounded-lg sm:rounded-xl text-[10.5px] sm:text-xs font-extrabold border touch-none select-none transition-transform duration-100 active:scale-95 cursor-pointer ${
                  spiritFull
                    ? 'bg-[#FFB000] text-[#0B1021] border-[#FFCA28] shadow-md'
                    : 'bg-[#7C3AED] text-[#FFFFFF] border-[#8B5CF6]/70'
                }`}
              >
                {t(lang, 'pulse')}
              </button>
              <button
                type="button"
                onContextMenu={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (strikePointerIdRef.current !== null && strikePointerIdRef.current !== e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(strikePointerIdRef.current)) {
                        e.currentTarget.releasePointerCapture(strikePointerIdRef.current);
                      }
                    } catch {
                      // ignore
                    }
                  }
                  strikePointerIdRef.current = e.pointerId;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore
                  }
                  setStrikePressed(true);
                  onTouchStrike();
                  onStrikeHeldChange(true);
                }}
                onPointerUp={(e) => {
                  if (strikePointerIdRef.current === null || strikePointerIdRef.current === e.pointerId) {
                    try {
                      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                        e.currentTarget.releasePointerCapture(e.pointerId);
                      }
                    } catch {
                      // ignore
                    }
                    releaseStrikeHold();
                  }
                }}
                onPointerCancel={releaseStrikeHold}
                onLostPointerCapture={releaseStrikeHold}
                onClick={(e) => e.stopPropagation()}
                className={`min-h-[44px] h-11 sm:h-13 px-3.5 sm:px-5 text-[#0B1021] rounded-xl text-xs sm:text-sm font-extrabold border-2 border-[#FFCA28] touch-none select-none cursor-pointer shadow-lg transition-transform duration-100 ${
                  strikePressed
                    ? 'bg-[#FFC425] scale-95'
                    : 'bg-[#FFB000] hover:bg-[#FFC425] active:scale-95'
                }`}
              >
                {t(lang, 'strike')}
              </button>
            </div>
          </div>
          )}
        </div>
      )}
    </div>
  );
};
