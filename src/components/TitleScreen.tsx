import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Cpu,
  Crown,
  FileText,
  Gem,
  Globe,
  Home,
  Map,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Package,
  Play,
  Plus,
  RotateCcw,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { getBundleById, getBundlePowerTier } from '../game/bundles';
import { formatNumber, parseLocalizedInt, toBnDigits } from '../game/format';
import { getFullscreenLabel, useFullscreen } from '../game/fullscreen';
import { localizeBundle, localizeDrone } from '../game/gameDataI18n';
import { getLanguageMeta, localizeTierName, t, td } from '../game/languages';
import { getDangerTierInfo } from '../game/levels';
import { computeSquadPowerPct, getDroneById, getPlayerRankTitle } from '../game/metaProgression';
import { PlayerProfile } from '../game/multiplayer';
import { HomeModeTab, Language, MetaProgressionState, StageVariant } from '../game/types';
import { BundleThumbnail } from './CharacterBundlesModal';
import { DroneBadgeIcon } from './ShopAndMenuModals';

interface TitleScreenProps {
  lang: Language;
  muted: boolean;
  modalOpen: boolean;
  bestScore: number;
  unlockedLevel: number;
  selectedLevel: number;
  equippedBundleId: string;
  opponentBundleId: string;
  winTarget: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  onlineCount: number;
  groupLobbyCount: number;
  meta: MetaProgressionState;
  profile: PlayerProfile;
  activeModeTab: HomeModeTab;
  onChangeModeTab: (tab: HomeModeTab) => void;
  onSelectSquadSlot: (idx: 0 | 1 | 2 | 3) => void;
  onSelectLevel: (level: number) => void;
  onChangeWinTarget: (target: number) => void;
  onOpenLanguagePicker: () => void;
  onToggleMute: () => void;
  onStartGame: (startLevel: number, variant?: StageVariant) => void;
  onStartVersus: () => void;
  onOpenBundles: () => void;
  onOpenOpponentBundles: () => void;
  onOpenOnlineLobby: () => void;
  onOpenGroupLobby: () => void;
  onOpenLevelSelect: () => void;
  onOpenBrief: () => void;
  onOpenDesignForm: () => void;
  onOpenBestiary: () => void;
  onOpenAchievements: () => void;
  onOpenSquadModal: () => void;
  onOpenShopModal: () => void;
  onOpenTechModal: () => void;
  onOpenMenuModal: () => void;
  onOpenQuestsModal: () => void;
  onOpenProfileModal: () => void;
}

const TITLE_ART_URL = '/src/assets/images/title_ghat_backdrop_1795787476985.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  lang,
  muted,
  modalOpen,
  bestScore,
  unlockedLevel,
  selectedLevel,
  equippedBundleId,
  opponentBundleId,
  winTarget,
  achievementsUnlocked,
  achievementsTotal,
  onlineCount,
  groupLobbyCount,
  meta,
  profile,
  activeModeTab,
  onChangeModeTab,
  onSelectSquadSlot,
  onSelectLevel,
  onChangeWinTarget,
  onOpenLanguagePicker,
  onToggleMute,
  onStartGame,
  onStartVersus,
  onOpenBundles,
  onOpenOpponentBundles,
  onOpenOnlineLobby,
  onOpenGroupLobby,
  onOpenLevelSelect,
  onOpenBrief,
  onOpenDesignForm,
  onOpenBestiary,
  onOpenAchievements,
  onOpenSquadModal,
  onOpenShopModal,
  onOpenTechModal,
  onOpenMenuModal,
  onOpenQuestsModal,
  onOpenProfileModal,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [customTargetInput, setCustomTargetInput] = useState(() =>
    lang === 'bn' ? toBnDigits(winTarget) : String(winTarget)
  );
  const latestLevelRef = useRef(selectedLevel);
  latestLevelRef.current = selectedLevel;
  const latestWinTargetRef = useRef(winTarget);
  latestWinTargetRef.current = winTarget;

  const equippedBundle = getBundleById(equippedBundleId);
  const opponentBundle = getBundleById(opponentBundleId);
  const locEquippedBundle = localizeBundle(equippedBundle, lang);
  const locOpponentBundle = localizeBundle(opponentBundle, lang);
  const activeLangMeta = getLanguageMeta(lang);

  const activeSquad = meta.squads[meta.activeSquadIdx];
  const squadFighter = getBundleById(activeSquad.mainBundleId);
  const locSquadFighter = localizeBundle(squadFighter, lang);
  const leftDrone = getDroneById(activeSquad.leftDroneId);
  const rightDrone = getDroneById(activeSquad.rightDroneId);
  const locLeftDrone = localizeDrone(leftDrone, lang);
  const locRightDrone = localizeDrone(rightDrone, lang);
  const squadPowerPct = computeSquadPowerPct(activeSquad, meta.techLevels);
  const rank = getPlayerRankTitle(meta.victories, lang);

  const claimableQuests = meta.quests.filter((q) => q.progress >= q.target && !q.claimed).length;
  const unreadMails = meta.mail.filter((m) => !m.claimed).length;

  useEffect(() => {
    setCustomTargetInput(lang === 'bn' ? toBnDigits(winTarget) : String(winTarget));
  }, [winTarget, lang]);

  const commitWinTarget = (raw: number) => {
    const safe = Number.isFinite(raw) ? Math.max(1, Math.min(999, Math.floor(raw))) : 10;
    latestWinTargetRef.current = safe;
    onChangeWinTarget(safe);
    setCustomTargetInput(lang === 'bn' ? toBnDigits(safe) : String(safe));
  };

  useEffect(() => {
    if (modalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.tagName === 'SELECT' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (activeModeTab === 'multiplayer') {
          onStartVersus();
        } else {
          onStartGame(selectedLevel, activeModeTab);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeModeTab, modalOpen, onStartGame, onStartVersus, selectedLevel]);

  const stepLevel = (delta: number) => {
    const next = Math.max(1, Math.min(unlockedLevel, latestLevelRef.current + delta));
    latestLevelRef.current = next;
    onSelectLevel(next);
  };

  const selectedTier = getDangerTierInfo(selectedLevel);
  const tierName = localizeTierName(lang, selectedTier.tier, selectedTier.nameEn, selectedTier.nameBn);
  const bundleNumLabel = `#${td(String(equippedBundle.number).padStart(3, '0'), lang)}`;
  const opponentNumLabel = `#${td(String(opponentBundle.number).padStart(3, '0'), lang)}`;
  const appTitleText = t(lang, 'appTitle');

  const stageVariantToLaunch: StageVariant =
    activeModeTab === 'multiplayer' ? 'adventure' : activeModeTab;

  const nearestBossLevel =
    selectedLevel >= 10 && selectedLevel % 10 === 0
      ? selectedLevel
      : Math.max(
          10,
          Math.min(unlockedLevel >= 10 ? unlockedLevel - (unlockedLevel % 10) : 10, unlockedLevel)
        );

  const { isFullscreen, toggleFullscreen, supported: fullscreenSupported } = useFullscreen();
  const fsLabel = getFullscreenLabel(lang, isFullscreen);

  return (
    <div
      dir={activeLangMeta.rtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#0B1021] text-[#FFFFFF] flex flex-col"
    >
      {/* Subtle Atmospheric Backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_ART_URL}
          alt={appTitleText}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="fixed inset-0 w-full h-full object-cover object-center pointer-events-none opacity-[0.12] saturate-125"
        />
      ) : (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 8%, rgba(124, 58, 237, 0.28), transparent 55%), linear-gradient(180deg, #0B1021 0%, #10172E 60%, #0B1021 100%)',
          }}
        />
      )}

      {/* Deep Saturated Midnight Navy Scrim with Gold & Royal Violet Depth */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 20% 8%, rgba(255, 176, 0, 0.11), transparent 46%), radial-gradient(circle at 82% 14%, rgba(124, 58, 237, 0.18), transparent 50%), linear-gradient(to bottom, rgba(11, 16, 33, 0.90), rgba(11, 16, 33, 0.86), rgba(11, 16, 33, 0.96))',
        }}
      />

      {/* Top Player, Currency, Quests, Menu & Language Header (Unclipped & Crisp) */}
      <header className="relative z-30 shrink-0 w-full bg-[#141B33] border-b border-[#2A3868] px-2 sm:px-4 lg:px-6 py-0.5 sm:py-1.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-2 gap-y-1 shadow-md">
        {/* Profile */}
        <button
          type="button"
          onClick={onOpenProfileModal}
          className="order-1 touch-manipulation min-h-[28px] sm:min-h-[36px] px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#0B1021] hover:bg-[#10172E] border border-[#2A3868] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
        >
          <div className="w-5.5 h-5.5 sm:w-7 sm:h-7 rounded-md bg-[#10172E] border border-[#FFB000]/80 flex items-center justify-center shrink-0 overflow-hidden">
            <BundleThumbnail bundle={squadFighter} size={20} />
          </div>
          <div className="text-start leading-tight">
            <div className="text-[10.5px] sm:text-xs font-extrabold text-[#FFFFFF] max-w-[84px] sm:max-w-[128px] truncate">{profile.name}</div>
            <div className="text-[9.5px] sm:text-[10.5px] font-bold text-[#FFB000] flex items-center gap-0.5">
              <Crown className="w-2.5 h-2.5 shrink-0 text-[#FFB000]" />
              <span className="truncate max-w-[78px] sm:max-w-[112px]">{rank.title}</span>
            </div>
          </div>
        </button>

        {/* Currency & Energy Strip */}
        <div className="order-3 lg:order-2 w-full lg:w-auto grid grid-cols-4 lg:flex lg:flex-nowrap items-center gap-1 sm:gap-1.5">
          <div className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-[#0B1021] border border-[#2A3868] flex items-center justify-center gap-1 text-[10px] sm:text-xs font-mono-num font-bold text-[#FFFFFF] whitespace-nowrap">
            <Zap className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>
              {td(meta.energy, lang)}/{td(meta.maxEnergy, lang)}
            </span>
          </div>

          <div className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-[#0B1021] border border-[#2A3868] flex items-center justify-center gap-1 text-[10px] sm:text-xs font-mono-num font-bold text-[#FFFFFF] whitespace-nowrap">
            <Coins className="w-3 h-3 text-[#FFB000] shrink-0" />
            <span>{formatNumber(meta.coins, lang)}</span>
          </div>

          <div className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-[#0B1021] border border-[#2A3868] flex items-center justify-center gap-1 text-[10px] sm:text-xs font-mono-num font-bold text-[#FFFFFF] whitespace-nowrap">
            <Gem className="w-3 h-3 text-[#8B5CF6] shrink-0" />
            <span>{formatNumber(meta.gems, lang)}</span>
          </div>

          <div className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-[#0B1021] border border-[#2A3868] flex items-center justify-center gap-1 text-[10px] sm:text-xs font-mono-num font-bold text-[#FFFFFF] whitespace-nowrap">
            <Sparkles className="w-3 h-3 text-[#7C3AED] shrink-0" />
            <span>{formatNumber(meta.evoStones, lang)}</span>
          </div>
        </div>

        {/* Right: Quests, Menu, Golden Yellow Language Picker + Companion Mute */}
        <div className="order-2 lg:order-3 flex flex-nowrap items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenQuestsModal}
            aria-label={t(lang, 'questsBtn')}
            className="relative touch-manipulation min-h-[28px] sm:min-h-[36px] px-1.5 sm:px-2.5 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[10.5px] sm:text-xs font-bold text-[#FFFFFF] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Award className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
            <span className="hidden sm:inline">{t(lang, 'questsBtn')}</span>
            {claimableQuests > 0 && (
              <span className="w-2 h-2 rounded-sm bg-[#FFB000]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenMenuModal}
            aria-label={t(lang, 'menuBtn')}
            className="relative touch-manipulation min-h-[28px] sm:min-h-[36px] px-1.5 sm:px-2.5 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[10.5px] sm:text-xs font-bold text-[#FFFFFF] inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Menu className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
            <span className="hidden sm:inline">{t(lang, 'menuBtn')}</span>
            {unreadMails > 0 && (
              <span className="w-2 h-2 rounded-sm bg-[#7C3AED]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLanguagePicker}
            aria-label={`${t(lang, 'languageButtonLabel')}: ${activeLangMeta.nativeName}`}
            title={t(lang, 'selectLanguageTitle')}
            className="touch-manipulation min-h-[28px] sm:min-h-[36px] px-2 sm:px-2.5 text-[10.5px] sm:text-xs font-extrabold text-[#0B1021] bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] rounded-lg shadow-sm active:scale-95 transition-all inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span aria-hidden="true" className="text-xs leading-none shrink-0">🌐</span>
            <span className="text-[#0B1021]/90 hidden xl:inline shrink-0">
              {t(lang, 'languageButtonLabel')}
            </span>
            <span className="font-extrabold text-[#0B1021]" dir={activeLangMeta.rtl ? 'rtl' : 'ltr'}>
              {activeLangMeta.nativeName}
            </span>
            <ChevronDown className="w-3 h-3 text-[#0B1021] shrink-0" />
          </button>

          {fullscreenSupported && (
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={fsLabel}
              title={fsLabel}
              className="touch-manipulation min-h-[28px] min-w-[28px] sm:min-h-[36px] sm:min-w-[36px] w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center text-[#FFFFFF] bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] rounded-lg active:scale-95 cursor-pointer transition-colors"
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
            onClick={onToggleMute}
            aria-label={muted ? t(lang, 'unmuteAudio') : t(lang, 'muteAudio')}
            className="touch-manipulation min-h-[28px] min-w-[28px] sm:min-h-[36px] sm:min-w-[36px] w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center text-[#FFB000] bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] rounded-lg active:scale-95 cursor-pointer transition-colors"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
        </div>
      </header>

      {/* Main Full-Screen Body (Zero-Scroll Fit on Standard Phones & Desktops) */}
      <div
        dir={activeLangMeta.rtl ? 'rtl' : 'ltr'}
        className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain"
      >
        <div className="min-h-full w-full max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-6 py-1 sm:py-2 flex flex-col justify-between gap-1 sm:gap-2">
          {/* SECTION 1 (TOP): Game Title, Single Mode Row, Level Selector & Play Controls */}
          <section className="bg-[#141B33] border border-[#2A3868] rounded-xl p-1.5 sm:p-2.5 shadow-lg space-y-1 sm:space-y-2 shrink-0">
            {/* Game Title & Core Progress Metadata */}
            <div className="flex flex-row items-center justify-between gap-1.5 pb-0.5 sm:pb-1 border-b border-white/10">
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#0B1021] border border-[#FFB000]/75 flex items-center justify-center shrink-0 shadow-md overflow-hidden">
                  <img
                    src="/icon-192.png"
                    alt="আলো ও ছায়া"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="text-[13.5px] sm:text-lg lg:text-xl font-extrabold tracking-normal text-[#FFFFFF] leading-tight truncate">
                    {appTitleText}
                  </h1>
                  <p className="hidden sm:block text-xs text-slate-200 font-semibold truncate leading-snug">
                    {t(lang, 'appSubtitle')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs font-mono-num shrink-0">
                <span className="px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#0B1021] border border-[#2A3868] text-[#FFFFFF] font-bold whitespace-nowrap inline-flex items-center gap-1">
                  <Unlock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-400 shrink-0" />
                  <span>
                    {formatNumber(selectedLevel, lang)} / {formatNumber(unlockedLevel, lang)}
                  </span>
                </span>
                {bestScore > 0 && (
                  <span className="hidden min-[400px]:inline-block px-1.5 sm:px-2 py-0.5 rounded-lg bg-[#0B1021] border border-[#7C3AED]/70 text-[#FFFFFF] font-bold whitespace-nowrap">
                    {t(lang, 'bestLabel')}: <span className="text-[#FFB000]">{formatNumber(bestScore, lang)}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Single Clean Mode Row (All 5 Modes Fit Unclipped on 1 Row) */}
            <div className="grid grid-cols-[1.18fr_0.82fr_0.98fr_0.92fr_1.15fr] sm:grid-cols-5 gap-1 bg-[#0B1021] border border-[#2A3868] rounded-lg p-0.5 sm:p-1">
              {(
                [
                  {
                    id: 'adventure',
                    label: t(lang, 'modeAdventure'),
                    icon: <Play className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" />,
                  },
                  {
                    id: 'hunter',
                    label: t(lang, 'modeHunter'),
                    icon: <Sparkles className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" />,
                  },
                  {
                    id: 'titan_boss',
                    label: t(lang, 'modeTitanBoss'),
                    icon: <Skull className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" />,
                  },
                  {
                    id: 'quick_play',
                    label: t(lang, 'modeQuickPlay'),
                    icon: <Zap className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" />,
                  },
                  {
                    id: 'multiplayer',
                    label: t(lang, 'modeMultiplayer'),
                    icon: <Swords className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" />,
                  },
                ] as const
              ).map((m) => {
                const active = activeModeTab === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeModeTab(m.id)}
                    className={`min-w-0 touch-manipulation active:scale-95 min-h-[28px] sm:min-h-[34px] px-0.5 sm:px-2 py-0.5 rounded-md text-[9.5px] min-[400px]:text-[10.5px] sm:text-xs font-extrabold leading-tight text-center flex flex-col min-[560px]:flex-row items-center justify-center gap-0.5 min-[560px]:gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FFB000] text-[#0B1021] shadow-sm'
                        : 'text-slate-100 hover:bg-[#141B33] hover:text-[#FFFFFF]'
                    }`}
                  >
                    {m.icon}
                    <span className="truncate max-w-full block">{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Level Selector + Primary Golden Yellow Play Button */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-1 sm:gap-2">
              <div
                className="flex items-center justify-between lg:justify-center gap-1 bg-[#0B1021] border border-[#2A3868] rounded-lg p-0.5 sm:p-1 w-full lg:w-auto min-w-0"
                dir="ltr"
              >
                <button
                  type="button"
                  onClick={() => stepLevel(-10)}
                  disabled={selectedLevel <= 1}
                  className="touch-manipulation min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 rounded-md bg-[#141B33] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[10px] sm:text-xs font-mono-num font-bold text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer shrink-0 transition-all"
                >
                  -{td(10, lang)}
                </button>
                <button
                  type="button"
                  onClick={() => stepLevel(-1)}
                  disabled={selectedLevel <= 1}
                  aria-label={t(lang, 'prevLevelAria')}
                  className="touch-manipulation min-h-[30px] sm:min-h-[34px] w-7.5 sm:w-8 rounded-md bg-[#141B33] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] flex items-center justify-center text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer shrink-0 transition-all"
                >
                  <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenLevelSelect}
                  className="touch-manipulation active:scale-[0.98] flex-1 lg:flex-initial min-w-0 min-h-[30px] sm:min-h-[34px] px-1.5 sm:px-3.5 py-0.5 rounded-md bg-[#141B33] hover:bg-[#1A2344] border border-[#FFB000]/70 flex items-center sm:flex-col justify-center gap-1 sm:gap-0 leading-tight cursor-pointer shadow-xs transition-all"
                >
                  <span className="text-[10.5px] sm:text-xs font-mono-num font-extrabold text-[#FFFFFF] truncate max-w-full">
                    {t(lang, 'levelLabel')} {formatNumber(selectedLevel, lang)}{' '}
                    <span className="text-slate-200 font-bold">/ {formatNumber(unlockedLevel, lang)}</span>
                  </span>
                  <span className="hidden sm:inline-flex text-[10.5px] font-bold truncate max-w-full items-center gap-1">
                    <span className="text-[#FFB000] font-extrabold">{tierName}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="text-emerald-300 font-extrabold">{t(lang, 'unlocked')}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => stepLevel(1)}
                  disabled={selectedLevel >= unlockedLevel}
                  aria-label={t(lang, 'nextLevelAria')}
                  className="touch-manipulation min-h-[30px] sm:min-h-[34px] w-7.5 sm:w-8 rounded-md bg-[#141B33] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] flex items-center justify-center text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer shrink-0 transition-all"
                >
                  <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepLevel(10)}
                  disabled={selectedLevel >= unlockedLevel}
                  className="touch-manipulation min-h-[30px] sm:min-h-[34px] px-2 sm:px-2.5 rounded-md bg-[#141B33] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[10px] sm:text-xs font-mono-num font-bold text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer shrink-0 transition-all"
                >
                  +{td(10, lang)}
                </button>
              </div>

              {/* Primary Golden Yellow Play Button + Companion Actions (Single Unwrapped Row) */}
              <div className="flex flex-nowrap items-center justify-center gap-1 sm:gap-1.5 w-full lg:w-auto min-w-0">
                {unlockedLevel > 1 && selectedLevel !== 1 && (
                  <button
                    type="button"
                    onClick={() => onStartGame(1, stageVariantToLaunch)}
                    className="touch-manipulation active:scale-95 min-h-[30px] sm:min-h-[36px] px-1.5 sm:px-3 py-0.5 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] text-[10px] sm:text-xs font-extrabold rounded-lg inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 transition-all"
                  >
                    <RotateCcw className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
                    <span>{t(lang, 'fromLevel1')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (activeModeTab === 'multiplayer') {
                      onStartVersus();
                      return;
                    }
                    onStartGame(
                      activeModeTab === 'titan_boss'
                        ? nearestBossLevel
                        : activeModeTab === 'quick_play'
                        ? unlockedLevel
                        : selectedLevel,
                      stageVariantToLaunch
                    );
                  }}
                  className="flex-1 lg:flex-initial min-w-0 touch-manipulation min-h-[30px] sm:min-h-[38px] px-2 sm:px-5 py-0.5 bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 text-[#0B1021] font-extrabold text-[11px] sm:text-sm rounded-lg border border-[#FFCA28] shadow-[0_2px_14px_rgba(255,176,0,0.34)] inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-all"
                >
                  <Play className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-[#0B1021] shrink-0" />
                  <span className="truncate">
                    {activeModeTab === 'multiplayer'
                      ? t(lang, 'local2pBattle')
                      : activeModeTab === 'titan_boss'
                      ? `${t(lang, 'modeTitanBoss')} · ${formatNumber(nearestBossLevel, lang)}`
                      : unlockedLevel > 1
                      ? t(lang, 'playLevel', {
                          level: formatNumber(
                            activeModeTab === 'quick_play' ? unlockedLevel : selectedLevel,
                            lang
                          ),
                        })
                      : t(lang, 'startGame')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLevelSelect}
                  className="touch-manipulation active:scale-95 min-h-[30px] sm:min-h-[36px] px-1.5 sm:px-3 py-0.5 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] text-[10px] sm:text-xs font-extrabold rounded-lg inline-flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0 transition-all"
                >
                  <Map className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
                  <span>{t(lang, 'levelSelect')}</span>
                </button>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-1 sm:gap-2 items-stretch">
            {/* SECTION 2: Squad 1-4 Selector, Squad Power & 3 Formation Cards */}
            <section className="bg-[#141B33] border border-[#2A3868] rounded-xl p-1.5 sm:p-2.5 shadow-lg flex flex-col justify-between gap-1 sm:gap-2 min-w-0">
              <div className="flex items-center justify-between gap-1 min-w-0">
                <div className="grid grid-cols-4 gap-1 flex-1 min-w-0">
                  {meta.squads.map((sq, idx) => {
                    const active = idx === meta.activeSquadIdx;
                    return (
                      <button
                        key={sq.slotIndex}
                        type="button"
                        onClick={() => onSelectSquadSlot(idx as 0 | 1 | 2 | 3)}
                        className={`min-w-0 touch-manipulation active:scale-95 min-h-[26px] sm:min-h-[32px] px-0.5 sm:px-1.5 py-0.5 rounded-lg text-[9.5px] min-[400px]:text-[10.5px] sm:text-xs font-extrabold border transition-all flex items-center justify-center cursor-pointer ${
                          active
                            ? 'bg-[#FFB000] text-[#0B1021] border-[#FFCA28] shadow-xs'
                            : 'bg-[#0B1021] text-[#FFFFFF] border-[#2A3868] hover:bg-[#1C2647]'
                        }`}
                      >
                        <span className="truncate max-w-full block">
                          {t(lang, 'squadTitle', { n: td(idx + 1, lang) })}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-[#0B1021] border border-[#FFB000]/65 text-[9.5px] min-[400px]:text-[10.5px] sm:text-xs font-mono-num font-extrabold text-[#FFB000] whitespace-nowrap shrink-0">
                  {t(lang, 'squadPower')}: {td(squadPowerPct, lang)}%
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1 sm:gap-2 items-stretch flex-1 min-w-0">
                <button
                  type="button"
                  onClick={onOpenSquadModal}
                  className="min-w-0 min-h-[48px] sm:min-h-[78px] p-1 sm:p-2 rounded-lg bg-[#0B1021] hover:bg-[#10172E] active:scale-[0.98] border border-[#2A3868] hover:border-[#7C3AED] flex flex-col items-center justify-center gap-0.5 sm:gap-1 text-center transition-all cursor-pointer"
                >
                  <span className="text-[9.5px] sm:text-[11px] font-bold text-sky-300 truncate max-w-full leading-none">
                    {t(lang, 'leftWingman')}
                  </span>
                  <div className="rounded-full flex items-center justify-center">
                    <DroneBadgeIcon drone={leftDrone} size={20} />
                  </div>
                  <span className="text-[9.5px] sm:text-xs font-extrabold text-[#FFFFFF] truncate max-w-full leading-none">
                    {locLeftDrone.name}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenBundles}
                  className="min-w-0 min-h-[48px] sm:min-h-[78px] p-1 sm:p-2 rounded-lg bg-[#0B1021] hover:bg-[#10172E] active:scale-[0.98] border-2 border-[#FFB000] flex flex-col items-center justify-center gap-0.5 sm:gap-1 text-center shadow-xs transition-all cursor-pointer"
                >
                  <span className="text-[9.5px] sm:text-[11px] font-extrabold text-[#FFB000] truncate max-w-full leading-none">
                    {t(lang, 'mainFighter')} ·{' '}
                    {getBundlePowerTier(squadFighter) === 50
                      ? `⚡ ${td(50, lang)}x`
                      : getBundlePowerTier(squadFighter) === 30
                      ? `★ ${td(30, lang)}x`
                      : getBundlePowerTier(squadFighter) === 25
                      ? `◆ ${td(25, lang)}x`
                      : getBundlePowerTier(squadFighter) === 20
                      ? `${td(20, lang)}x`
                      : `◇ ${td(10, lang)}x`}
                  </span>
                  <div className="w-6 h-6 sm:w-9 sm:h-9 rounded-lg bg-[#10172E] border border-[#FFB000] flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                    <BundleThumbnail bundle={squadFighter} size={22} />
                  </div>
                  <span className="text-[9.5px] sm:text-xs font-extrabold text-[#FFFFFF] truncate max-w-full leading-none">
                    #{td(String(squadFighter.number).padStart(3, '0'), lang)} {locSquadFighter.name}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSquadModal}
                  className="min-w-0 min-h-[48px] sm:min-h-[78px] p-1 sm:p-2 rounded-lg bg-[#0B1021] hover:bg-[#10172E] active:scale-[0.98] border border-[#2A3868] hover:border-[#7C3AED] flex flex-col items-center justify-center gap-0.5 sm:gap-1 text-center transition-all cursor-pointer"
                >
                  <span className="text-[9.5px] sm:text-[11px] font-bold text-emerald-300 truncate max-w-full leading-none">
                    {t(lang, 'rightWingman')}
                  </span>
                  <div className="rounded-full flex items-center justify-center">
                    <DroneBadgeIcon drone={rightDrone} size={20} />
                  </div>
                  <span className="text-[9.5px] sm:text-xs font-extrabold text-[#FFFFFF] truncate max-w-full leading-none">
                    {locRightDrone.name}
                  </span>
                </button>
              </div>
            </section>

            {/* SECTION 3: Combat Characters P1 vs P2 (Equal 1000/1000 HP), Round Presets & Action Buttons */}
            <section
              id="battle-setup-card"
              className={`bg-[#141B33] rounded-xl p-1.5 sm:p-2.5 shadow-lg border flex flex-col justify-between gap-1 sm:gap-2 min-w-0 ${
                activeModeTab === 'multiplayer' ? 'border-[#7C3AED] ring-1 ring-[#7C3AED]/55' : 'border-[#2A3868]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] sm:text-[13px] font-extrabold text-[#FFFFFF] truncate">{t(lang, 'battleFightersTitle')}</span>
                <span className="text-[10px] sm:text-xs font-mono-num font-bold text-emerald-300 whitespace-nowrap shrink-0">
                  {t(lang, 'equalHpNote')}
                </span>
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-1 sm:gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onOpenBundles}
                  className="min-w-0 touch-manipulation min-h-[36px] sm:min-h-[52px] flex items-center justify-between gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-[#0B1021] hover:bg-[#10172E] border border-[#FFB000]/80 text-start cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                    <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-lg bg-[#10172E] border border-[#FFB000] flex items-center justify-center shrink-0 overflow-hidden">
                      <BundleThumbnail bundle={equippedBundle} size={22} />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[9.5px] sm:text-[11px] font-bold text-[#FFB000] truncate">
                        {t(lang, 'yourCharacterSide')} ·{' '}
                        {getBundlePowerTier(equippedBundle) === 50
                          ? `⚡ ${td(50, lang)}x`
                          : getBundlePowerTier(equippedBundle) === 30
                          ? `★ ${td(30, lang)}x`
                          : getBundlePowerTier(equippedBundle) === 25
                          ? `◆ ${td(25, lang)}x`
                          : getBundlePowerTier(equippedBundle) === 20
                          ? `${td(20, lang)}x`
                          : `◇ ${td(10, lang)}x`}
                      </div>
                      <div className="text-[10.5px] sm:text-xs font-extrabold text-[#FFFFFF] truncate">
                        {bundleNumLabel} · {locEquippedBundle.name}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] sm:text-xs font-mono-num font-extrabold text-[#FFB000] shrink-0">
                    {td(1000, lang)}
                  </span>
                </button>

                <div className="flex items-center justify-center">
                  <span className="px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md bg-[#7C3AED] text-[10px] sm:text-xs font-extrabold text-[#FFFFFF] shadow-sm">
                    {t(lang, 'vsShort')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onOpenOpponentBundles}
                  className="min-w-0 touch-manipulation min-h-[36px] sm:min-h-[52px] flex items-center justify-between gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-lg bg-[#0B1021] hover:bg-[#10172E] border border-[#7C3AED]/85 text-start cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                    <div className="w-6.5 h-6.5 sm:w-8 sm:h-8 rounded-lg bg-[#10172E] border border-[#7C3AED] flex items-center justify-center shrink-0 overflow-hidden">
                      <BundleThumbnail bundle={opponentBundle} size={22} />
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[9.5px] sm:text-[11px] font-bold text-[#E9D5FF] truncate">
                        {t(lang, 'opponentCharacterSide')} ·{' '}
                        {getBundlePowerTier(opponentBundle) === 50
                          ? `⚡ ${td(50, lang)}x`
                          : getBundlePowerTier(opponentBundle) === 30
                          ? `★ ${td(30, lang)}x`
                          : getBundlePowerTier(opponentBundle) === 25
                          ? `◆ ${td(25, lang)}x`
                          : getBundlePowerTier(opponentBundle) === 20
                          ? `${td(20, lang)}x`
                          : `◇ ${td(10, lang)}x`}
                      </div>
                      <div className="text-[10.5px] sm:text-xs font-extrabold text-[#FFFFFF] truncate">
                        {opponentNumLabel} · {locOpponentBundle.name}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] sm:text-xs font-mono-num font-extrabold text-[#E9D5FF] shrink-0">
                    {td(1000, lang)}
                  </span>
                </button>
              </div>

              {/* Clean Single-Row Round Target Selector (10, 20, 30, 50 + Custom -/+ Controls) */}
              <div className="pt-0.5 sm:pt-1 border-t border-white/10 flex flex-nowrap items-center justify-between gap-1" dir="ltr">
                <div className="flex flex-nowrap items-center gap-0.5 sm:gap-1 min-w-0">
                  <span className="min-[480px]:hidden text-[9.5px] font-bold text-slate-100 whitespace-nowrap shrink-0">
                    {t(lang, 'targetShort')}
                  </span>
                  <span className="hidden min-[480px]:inline text-[10.5px] sm:text-xs font-bold text-slate-100 mr-0.5 whitespace-nowrap shrink-0">
                    {t(lang, 'winTargetLabel')}:
                  </span>
                  {[10, 20, 30, 50].map((preset) => {
                    const active = winTarget === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => commitWinTarget(preset)}
                        className={`touch-manipulation active:scale-95 min-h-[28px] sm:min-h-[30px] px-1.5 sm:px-2.5 py-0.5 rounded-md text-[10px] sm:text-xs font-mono-num font-extrabold border transition-all cursor-pointer shrink-0 ${
                          active
                            ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-sm'
                            : 'bg-[#0B1021] border-[#2A3868] hover:bg-[#1C2647] text-[#FFFFFF]'
                        }`}
                      >
                        {td(preset, lang)}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-nowrap items-center gap-0.5 sm:gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => commitWinTarget(latestWinTargetRef.current - 1)}
                    disabled={winTarget <= 1}
                    aria-label="-1"
                    className="touch-manipulation active:scale-95 min-h-[28px] sm:min-h-[30px] w-7 sm:w-7.5 flex items-center justify-center rounded-md bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer transition-all"
                  >
                    <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customTargetInput}
                    aria-label={t(lang, 'winTargetLabel')}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setCustomTargetInput(raw);
                      const parsed = parseLocalizedInt(raw);
                      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 999) {
                        const floored = Math.floor(parsed);
                        latestWinTargetRef.current = floored;
                        onChangeWinTarget(floored);
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseLocalizedInt(customTargetInput);
                      commitWinTarget(Number.isFinite(parsed) && parsed >= 1 ? parsed : latestWinTargetRef.current);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        (e.currentTarget as HTMLInputElement).blur();
                      }
                    }}
                    className="w-8.5 sm:w-11 min-h-[28px] sm:min-h-[30px] px-0.5 sm:px-1 text-center bg-[#0B1021] border border-[#2A3868] focus:border-[#FFB000] rounded-md text-[10px] sm:text-xs font-mono-num font-extrabold text-[#FFFFFF] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => commitWinTarget(latestWinTargetRef.current + 1)}
                    disabled={winTarget >= 999}
                    aria-label="+1"
                    className="touch-manipulation active:scale-95 min-h-[28px] sm:min-h-[30px] w-7 sm:w-7.5 flex items-center justify-center rounded-md bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer transition-all"
                  >
                    <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => commitWinTarget(latestWinTargetRef.current + 10)}
                    disabled={winTarget >= 999}
                    className="touch-manipulation active:scale-95 min-h-[28px] sm:min-h-[30px] px-2 sm:px-2.5 rounded-md bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/75 text-[10px] sm:text-xs font-mono-num font-bold text-[#FFFFFF] disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100 cursor-pointer transition-all"
                  >
                    +{td(10, lang)}
                  </button>
                </div>
              </div>

              {/* Side-by-Side Primary Action Buttons + 50-Player Group Lobby Option */}
              <div className="space-y-1 sm:space-y-1.5 pt-0.5 min-w-0">
                <div className="grid grid-cols-2 gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={onOpenOnlineLobby}
                    className="min-w-0 touch-manipulation min-h-[30px] sm:min-h-[38px] px-1.5 sm:px-3 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-extrabold text-[#FFFFFF] bg-[#7C3AED] hover:bg-[#6D28D9] active:scale-[0.99] border border-[#8B5CF6]/80 rounded-lg shadow-[0_2px_14px_rgba(124,58,237,0.38)] inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFFFFF] shrink-0" />
                    <span className="truncate">{t(lang, 'onlineFriendBattle')}</span>
                    {onlineCount > 0 && <span className="font-mono-num text-[10.5px] sm:text-xs text-[#FFB000] shrink-0">({td(onlineCount, lang)})</span>}
                  </button>

                  <button
                    type="button"
                    onClick={onStartVersus}
                    className="min-w-0 touch-manipulation min-h-[30px] sm:min-h-[38px] px-1.5 sm:px-3 py-0.5 sm:py-1 text-[10.5px] sm:text-xs font-extrabold text-[#0B1021] bg-[#FFB000] hover:bg-[#FFC425] active:scale-[0.99] border border-[#FFCA28] rounded-lg shadow-[0_2px_12px_rgba(255,176,0,0.3)] inline-flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0B1021] shrink-0" />
                    <span className="truncate">{t(lang, 'local2pBattle')}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenGroupLobby}
                  className="w-full min-w-0 touch-manipulation min-h-[26px] sm:min-h-[34px] px-2.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-[#FFFFFF] bg-[#0B1021] hover:bg-[#1C2647] active:scale-[0.99] border border-[#7C3AED] rounded-lg inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FFB000] shrink-0" />
                  <span className="truncate">{t(lang, 'groupLobbyTitle')}</span>
                  <span className="font-mono-num text-[10px] sm:text-xs text-emerald-300 shrink-0">
                    ({td(groupLobbyCount, lang)}/{td(50, lang)})
                  </span>
                </button>
              </div>
            </section>
          </div>

          {/* Quick Codex / Fighters / Achievements / Design Form Shortcuts */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenBundles}
              className="touch-manipulation active:scale-95 min-w-0 min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-[#141B33] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000] text-[10px] sm:text-xs font-bold text-[#FFFFFF] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <div className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5 rounded-md bg-[#10172E] border border-[#FFB000]/90 flex items-center justify-center shrink-0 overflow-hidden">
                <BundleThumbnail bundle={equippedBundle} size={16} />
              </div>
              <span className="truncate">{t(lang, 'characterBundles')}</span>
            </button>
            <button
              type="button"
              onClick={onOpenBestiary}
              className="touch-manipulation active:scale-95 min-w-0 min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-[#141B33] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#7C3AED] text-[10px] sm:text-xs font-bold text-[#FFFFFF] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#8B5CF6] shrink-0" />
              <span className="truncate">{t(lang, 'bestiary')}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="touch-manipulation active:scale-95 min-w-0 min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-[#141B33] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000] text-[10px] sm:text-xs font-bold text-[#FFFFFF] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <Trophy className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
              <span className="truncate">
                {t(lang, 'achievements')} ({td(achievementsUnlocked, lang)}/{td(achievementsTotal, lang)})
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenBrief}
              className="touch-manipulation active:scale-95 min-w-0 min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-[#141B33] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#7C3AED] text-[10px] sm:text-xs font-bold text-[#FFFFFF] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">{t(lang, 'guideAndTips')}</span>
            </button>
            <button
              type="button"
              onClick={onOpenDesignForm}
              className="col-span-2 sm:col-span-1 touch-manipulation active:scale-95 min-w-0 min-h-[28px] sm:min-h-[34px] px-2 sm:px-2.5 py-0.5 rounded-lg bg-[#141B33] hover:bg-[#1C2647] border border-[#FFB000]/70 hover:border-[#FFB000] text-[10px] sm:text-xs font-extrabold text-[#FFB000] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FFB000] shrink-0" />
              <span className="truncate">{lang === 'bn' ? 'ডিজাইন ফর্ম' : 'Design Form'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 5-Tab Bottom Navigation Bar */}
      <nav className="relative z-30 shrink-0 w-full bg-[#141B33] border-t border-[#2A3868] px-2 sm:px-4 lg:px-6 py-0.5 sm:py-1 pb-[max(0.15rem,env(safe-area-inset-bottom))] shadow-lg">
        <div className="w-full max-w-[1440px] mx-auto grid grid-cols-5 gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onOpenLevelSelect}
            className="min-w-0 px-0.5 sm:px-1 touch-manipulation active:scale-95 min-h-[40px] sm:min-h-[46px] rounded-lg hover:bg-[#0B1021] text-[#FFFFFF] flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-xs font-bold cursor-pointer transition-all"
          >
            <Map className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 text-sky-400 shrink-0" />
            <span className="truncate max-w-full leading-none">{t(lang, 'navMap')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSquadModal}
            className="min-w-0 px-0.5 sm:px-1 touch-manipulation active:scale-95 min-h-[40px] sm:min-h-[46px] rounded-lg hover:bg-[#0B1021] text-[#FFFFFF] flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-xs font-bold cursor-pointer transition-all"
          >
            <Users className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 text-emerald-400 shrink-0" />
            <span className="truncate max-w-full leading-none">{t(lang, 'navSquad')}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeModeTab('adventure')}
            className="min-w-0 px-0.5 sm:px-1 touch-manipulation active:scale-95 min-h-[40px] sm:min-h-[46px] rounded-lg bg-[#FFB000] hover:bg-[#FFC425] text-[#0B1021] border border-[#FFCA28] shadow-sm flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-xs font-extrabold cursor-pointer transition-all"
          >
            <Home className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 shrink-0" />
            <span className="truncate max-w-full leading-none">{t(lang, 'navHome')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenShopModal}
            className="min-w-0 px-0.5 sm:px-1 touch-manipulation active:scale-95 min-h-[40px] sm:min-h-[46px] rounded-lg hover:bg-[#0B1021] text-[#FFFFFF] flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-xs font-bold cursor-pointer transition-all"
          >
            <Package className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 text-[#FFB000] shrink-0" />
            <span className="truncate max-w-full leading-none">{t(lang, 'navShop')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenTechModal}
            className="min-w-0 px-0.5 sm:px-1 touch-manipulation active:scale-95 min-h-[40px] sm:min-h-[46px] rounded-lg hover:bg-[#0B1021] text-[#FFFFFF] flex flex-col items-center justify-center gap-0.5 text-[10.5px] sm:text-xs font-bold cursor-pointer transition-all"
          >
            <Cpu className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 text-[#8B5CF6] shrink-0" />
            <span className="truncate max-w-full leading-none">{t(lang, 'navTech')}</span>
          </button>
        </div>
      </nav>
    </div>
  );
};
