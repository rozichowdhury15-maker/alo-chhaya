import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Coins,
  Crown,
  FileText,
  Gem,
  Layers,
  LogOut,
  Music,
  PartyPopper,
  Play,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Trophy,
  UserCog,
  Volume2,
  X,
} from 'lucide-react';
import { BundleThumbnail } from './CharacterBundlesModal';
import { EmoteBar } from './EmoteBar';
import { SpeechStatusBanner, useSpeechController, VoiceReadoutButton } from './VoiceReadoutButton';
import { GameDesignFormStudio } from './GameDesignFormStudio';
import { getBundleById } from '../game/bundles';
import {
  ensureLocalizedCodexAndGuide,
  getLocalizedGuideSections,
  useLocalizedCodexAndGuide,
} from '../game/contentLocalization';
import { formatDuration, formatNumber } from '../game/format';
import { localizeBundle, localizeRelic, localizeRewardItem } from '../game/gameDataI18n';
import { getLanguageMeta, localizeTierName, t, td } from '../game/languages';
import { getDangerTierInfo, getLevelConfig } from '../game/levels';
import { getDroneById } from '../game/metaProgression';
import { RelicDefinition } from '../game/relics';
import { EmoteId, HudSnapshot, Language, OnlineEmoteEvent, RelicId, RewardItem } from '../game/types';

const VICTORY_ART_URL = '/src/assets/images/victory_temple_art_1795787477591.jpg';

const SENSITIVITY_MAP = [0.65, 0.85, 1.0, 1.3, 1.6];

function sensitivityMultToScale(mult: number): number {
  let bestIdx = 2;
  let bestDiff = Infinity;
  SENSITIVITY_MAP.forEach((v, idx) => {
    const d = Math.abs(mult - v);
    if (d < bestDiff) {
      bestDiff = d;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

interface PauseModalProps {
  lang: Language;
  muted: boolean;
  musicVolume: number;
  soundVolume: number;
  touchSensitivity: number;
  level: number;
  isVersus?: boolean;
  isOnlineVersus?: boolean;
  isGroup50?: boolean;
  onResume: () => void;
  onRestartLevel: () => void;
  onOpenLevelSelect: () => void;
  onOpenBundles?: () => void;
  onOpenOpponentBundles?: () => void;
  onOpenLanguagePicker: () => void;
  onToggleMute: () => void;
  onChangeMusicVolume: (vol: number) => void;
  onChangeSoundVolume: (vol: number) => void;
  onChangeTouchSensitivity: (mult: number) => void;
  onOpenBestiary: () => void;
  onOpenBrief: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  lang,
  muted,
  musicVolume,
  soundVolume,
  touchSensitivity,
  level,
  isVersus = false,
  isOnlineVersus = false,
  isGroup50 = false,
  onResume,
  onRestartLevel,
  onOpenLevelSelect,
  onOpenBundles,
  onOpenOpponentBundles,
  onOpenLanguagePicker,
  onToggleMute,
  onChangeMusicVolume,
  onChangeSoundVolume,
  onChangeTouchSensitivity,
  onOpenBestiary,
  onOpenBrief,
  onReturnTitle,
}) => {
  const tier = getDangerTierInfo(level);
  const tierName = localizeTierName(lang, tier.tier, tier.nameEn, tier.nameBn);
  const activeLangMeta = getLanguageMeta(lang);
  const sensScale = sensitivityMultToScale(touchSensitivity);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="animate-modal-in w-full max-w-md bg-[#141B33] border-2 border-[#2A3868] rounded-2xl p-5 sm:p-6 shadow-2xl my-auto text-[#FFFFFF]">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            {isVersus ? (
              <div className={`text-xs font-extrabold mb-1 ${isOnlineVersus ? 'text-[#DDD6FE]' : 'text-[#FFB000]'}`}>
                {isOnlineVersus ? t(lang, 'onlineFriendBattle') : t(lang, 'local2pBattle')}
              </div>
            ) : isGroup50 ? (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#FFB000] mb-1">
                <span className="font-extrabold px-2 py-0.5 rounded bg-[#0B1021] border border-[#FFB000]/70">
                  {t(lang, 'group50ArenaBadge')}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-num text-slate-200 mb-1">
                <span className="font-bold">
                  {t(lang, 'levelLabel')}: {formatNumber(level, lang)}
                </span>
                <span className="text-slate-500">|</span>
                <span className="font-bold px-1.5 py-0.5 rounded bg-[#0B1021] border border-[#2A3868]" style={{ color: tier.color }}>
                  {t(lang, 'tierLabel')} {td(tier.tier, lang)}: {tierName}
                </span>
              </div>
            )}
            <h2 className="text-xl font-extrabold text-[#FFFFFF]">
              {isOnlineVersus ? t(lang, 'matchMenu') : t(lang, 'paused')}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">{t(lang, 'chooseOption')}</p>
          </div>
          <button
            type="button"
            onClick={onResume}
            aria-label={t(lang, 'continueBtn')}
            className="touch-manipulation min-h-[40px] min-w-[40px] w-10 h-10 flex items-center justify-center rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {/* Music, Sound & 0-4 Sensitivity Sliders */}
          <div className="bg-[#0B1021] border border-[#2A3868] rounded-xl p-3.5 space-y-3" dir="ltr">
            <div>
              <div className="flex items-center justify-between text-xs text-[#FFFFFF] mb-1">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Music className="w-3.5 h-3.5 text-[#FFB000]" />
                  <span>{t(lang, 'musicVolume')}</span>
                </span>
                <span className="font-mono-num text-[#FFB000] font-extrabold">
                  {td(Math.round(musicVolume * 100), lang)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(musicVolume * 100)}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#FFB000] cursor-pointer h-2 rounded-lg bg-[#141B33]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#FFFFFF] mb-1">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Volume2 className="w-3.5 h-3.5 text-[#DDD6FE]" />
                  <span>{t(lang, 'soundVolume')}</span>
                </span>
                <span className="font-mono-num text-[#DDD6FE] font-extrabold">
                  {td(Math.round(soundVolume * 100), lang)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(soundVolume * 100)}
                onChange={(e) => onChangeSoundVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#7C3AED] cursor-pointer h-2 rounded-lg bg-[#141B33]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[#FFFFFF] mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t(lang, 'sensitivityScale')}</span>
                </span>
                <span className="font-mono-num font-extrabold text-emerald-400">
                  {td(sensScale, lang)} / {td(4, lang)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={sensScale}
                onChange={(e) => {
                  const idx = Math.max(0, Math.min(4, Number(e.target.value)));
                  onChangeTouchSensitivity(SENSITIVITY_MAP[idx]);
                }}
                className="w-full accent-emerald-400 cursor-pointer h-2 rounded-lg bg-[#141B33]"
              />
              <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400 mt-0.5 px-0.5">
                {[0, 1, 2, 3, 4].map((tick) => (
                  <button
                    key={tick}
                    type="button"
                    onClick={() => onChangeTouchSensitivity(SENSITIVITY_MAP[tick])}
                    className={`px-1.5 py-0.5 rounded cursor-pointer font-bold ${
                      sensScale === tick ? 'text-[#0B1021] bg-[#FFB000] border border-[#FFCA28]' : 'hover:text-[#FFFFFF]'
                    }`}
                  >
                    {td(tick, lang)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Dark Navy Exit Beside Golden Continue */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReturnTitle}
              className="touch-manipulation min-h-[46px] py-2.5 px-4 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] font-extrabold rounded-xl inline-flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-sm"
            >
              <LogOut className="w-4 h-4 text-[#FFB000] shrink-0" />
              <span>{t(lang, 'exitBtn')}</span>
            </button>

            <button
              type="button"
              onClick={onResume}
              className="touch-manipulation min-h-[46px] py-2.5 px-4 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] active:scale-95 text-[#0B1021] font-extrabold rounded-xl inline-flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-[#0B1021] shrink-0" />
              <span>{t(lang, 'continueBtn')}</span>
            </button>
          </div>

          {/* Secondary Utilities Grid */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
            {!isOnlineVersus && (
              <button
                type="button"
                onClick={onRestartLevel}
                className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
                <span>{isVersus ? t(lang, 'rematch') : t(lang, 'restart')}</span>
              </button>
            )}

            {!isVersus && !isGroup50 && (
              <button
                type="button"
                onClick={onOpenLevelSelect}
                className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Layers className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
                <span>{t(lang, 'levelSelect')}</span>
              </button>
            )}

            {onOpenBundles && (
              <button
                type="button"
                onClick={onOpenBundles}
                className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#0B1021] hover:bg-[#1C2647] text-[#FFB000] border border-[#FFB000]/60 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
                <span className="truncate">{t(lang, 'characterBundles')}</span>
              </button>
            )}

            {onOpenOpponentBundles && (
              <button
                type="button"
                onClick={onOpenOpponentBundles}
                className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#7C3AED] hover:bg-[#6D28D9] text-[#FFFFFF] border border-[#8B5CF6]/70 text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <UserCog className="w-3.5 h-3.5 text-[#FFFFFF] shrink-0" />
                <span className="truncate">{t(lang, 'changeOpponent')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleMute}
              className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#0B1021] border border-[#2A3868] hover:bg-[#1C2647] text-[#FFFFFF] text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              {muted ? t(lang, 'muted') : t(lang, 'soundOn')}
            </button>

            {!isVersus && (
              <button
                type="button"
                onClick={onOpenBestiary}
                className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#0B1021] border border-[#2A3868] hover:bg-[#1C2647] text-[#FFFFFF] text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
                <span>{t(lang, 'bestiary')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenBrief}
              className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#0B1021] border border-[#2A3868] hover:bg-[#1C2647] text-[#FFFFFF] text-xs font-bold rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-[#DDD6FE] shrink-0" />
              <span>{t(lang, 'guideAndTips')}</span>
            </button>

            <button
              type="button"
              onClick={onOpenLanguagePicker}
              className="touch-manipulation min-h-[42px] py-2 px-3 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] font-extrabold text-xs rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer col-span-2 shadow-sm"
            >
              <span aria-hidden="true" className="text-sm leading-none shrink-0">🌐</span>
              <span className="text-[#0B1021]/85 shrink-0">{t(lang, 'languageButtonLabel')}:</span>
              <span className="truncate" dir={activeLangMeta.rtl ? 'rtl' : 'ltr'}>
                {activeLangMeta.nativeName}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ResumeCountdownOverlayProps {
  secondsLeft: number;
  lang: Language;
}

export const ResumeCountdownOverlay: React.FC<ResumeCountdownOverlayProps> = ({ secondsLeft, lang }) => (
  <div
    onPointerDown={(e) => e.stopPropagation()}
    className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0B1021]/75 backdrop-blur-xs pointer-events-auto"
  >
    <div className="text-xs sm:text-sm font-extrabold tracking-widest uppercase text-[#0B1021] bg-[#FFB000] border border-[#FFCA28] px-3 py-1 rounded-lg mb-3 shadow-sm">
      {t(lang, 'resumingIn')}
    </div>
    <div
      key={secondsLeft}
      className="animate-modal-in w-28 h-28 rounded-full bg-[#141B33] border-4 border-[#FFB000] shadow-2xl flex items-center justify-center"
    >
      <span className="font-mono-num text-5xl font-extrabold text-[#FFFFFF]">
        {td(secondsLeft, lang)}
      </span>
    </div>
  </div>
);

interface SceneTransitionModalProps {
  nextLevel: number;
  score: number;
  lang: Language;
  rewards: RewardItem[];
  ownedBalances: { coins: number; gems: number; stones: number; heroCards: number; droneCards: number };
  relicChoices: RelicDefinition[];
  selectedRelic: RelicId | null;
  onSelectRelic: (id: RelicId) => void;
  onContinue: () => void;
  onReturnTitle: () => void;
}

export const SceneTransitionModal: React.FC<SceneTransitionModalProps> = ({
  nextLevel,
  score,
  lang,
  rewards,
  ownedBalances,
  relicChoices,
  selectedRelic,
  onSelectRelic,
  onContinue,
  onReturnTitle,
}) => {
  const [inspectReward, setInspectReward] = useState<RewardItem | null>(null);
  const cfg = getLevelConfig(nextLevel);
  const tierName = localizeTierName(lang, cfg.dangerTier, cfg.tierNameEn, cfg.tierNameBn);
  const clearedStage = Math.max(1, nextLevel - 1);
  const clearedBossLevel = nextLevel > 2 && clearedStage % 10 === 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && inspectReward) {
        e.stopPropagation();
        setInspectReward(null);
        return;
      }
      if ((e.code === 'Enter' || e.code === 'Space') && (relicChoices.length === 0 || selectedRelic) && !inspectReward) {
        e.preventDefault();
        onContinue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectReward, onContinue, relicChoices.length, selectedRelic]);

  const getRewardOwned = (kind: RewardItem['kind']) => {
    if (kind === 'coins') return ownedBalances.coins;
    if (kind === 'gems') return ownedBalances.gems;
    if (kind === 'evo_stones') return ownedBalances.stones;
    if (kind === 'drone_card') return ownedBalances.droneCards;
    return ownedBalances.heroCards;
  };

  const renderRewardIcon = (item: RewardItem) => {
    if (item.kind === 'coins') return <Coins className="w-6 h-6 text-amber-400" />;
    if (item.kind === 'gems') return <Gem className="w-6 h-6 text-[#A78BFA]" />;
    if (item.kind === 'evo_stones') return <Sparkles className="w-6 h-6 text-cyan-400" />;
    return <Shield className="w-6 h-6 text-emerald-400" />;
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
    >
      <div className="animate-modal-in relative overflow-hidden w-full max-w-2xl bg-[#141B33] border-2 border-[#2A3868] rounded-2xl p-6 sm:p-7 text-center shadow-2xl my-auto text-[#FFFFFF]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[380px] h-[380px] rounded-full opacity-25 animate-ray-spin bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,176,0,0.72)_18deg,transparent_36deg,transparent_72deg,rgba(124,58,237,0.6)_90deg,transparent_108deg,transparent_144deg,rgba(255,176,0,0.72)_162deg,transparent_180deg,transparent_216deg,rgba(124,58,237,0.6)_234deg,transparent_252deg,transparent_288deg,rgba(255,176,0,0.72)_306deg,transparent_324deg)]"
        />

        <div className="relative z-10">
          {clearedBossLevel && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-lg bg-[#7C3AED] border border-[#8B5CF6]/70 text-[#FFFFFF] text-xs font-extrabold tracking-wider uppercase mb-2.5">
              <Crown className="w-3.5 h-3.5 text-[#FFB000]" />
              <span>{t(lang, 'demonBossDefeatedBanner')}</span>
            </div>
          )}

          <div className="animate-crown-float w-14 h-14 mx-auto mb-2.5 rounded-2xl bg-[#FFB000] border border-[#FFCA28] text-[#0B1021] flex items-center justify-center shadow-md">
            <Trophy className="w-7 h-7" />
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-wider text-[#FFB000] mb-1">
            {t(lang, 'victoryBannerTitle')}
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold font-mono-num text-slate-300 mb-4">
            <span>{t(lang, 'stageClearedSubtitle', { stage: formatNumber(clearedStage, lang) })}</span>
            <span className="text-slate-500">·</span>
            <span className="text-[#FFB000] font-extrabold">
              {t(lang, 'score')}: {formatNumber(score, lang)}
            </span>
            <span className="text-slate-500">·</span>
            <span className="px-1.5 py-0.5 rounded bg-[#0B1021] border border-[#2A3868]" style={{ color: cfg.tierColor }}>
              {t(lang, 'tierLabel')} {td(cfg.dangerTier, lang)}: {tierName}
            </span>
          </div>

          {/* Interactive Your Rewards Grid */}
          <div className="mb-5 bg-[#0B1021] border border-[#2A3868] rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs sm:text-sm font-extrabold text-[#FFFFFF] uppercase tracking-wider">
                {t(lang, 'yourRewards')}
              </span>
              <span className="text-[11px] text-slate-300 font-semibold">{t(lang, 'tapRewardHint')}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {rewards.map((item) => {
                const rewardLoc = localizeRewardItem(item, lang, getDroneById);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInspectReward(item)}
                    className="touch-manipulation p-3 rounded-xl bg-[#141B33] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000] transition-all active:scale-95 flex flex-col items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center border border-[#FFB000]/70 bg-[#10172E] shadow-xs">
                      {renderRewardIcon(item)}
                    </div>
                    <div className="text-xs font-extrabold text-[#FFFFFF] truncate max-w-full">
                      {rewardLoc.title}
                    </div>
                    <div className="font-mono-num text-xs font-extrabold text-[#FFB000]">
                      +{formatNumber(item.amount, lang)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Relic Draft on Milestones */}
          {relicChoices.length > 0 && (
            <div className="mb-5 text-left">
              <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#FFB000] mb-2.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFB000]" />
                <span>{t(lang, 'chooseRelic')}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {relicChoices.map((relic) => {
                  const active = selectedRelic === relic.id;
                  const relicLoc = localizeRelic(relic, lang);
                  return (
                    <button
                      key={relic.id}
                      type="button"
                      onClick={() => onSelectRelic(relic.id)}
                      className={`touch-manipulation min-h-[72px] p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer ${
                        active
                          ? 'bg-[#0B1021] border-2 border-[#FFB000] ring-2 ring-[#FFB000]/40'
                          : 'bg-[#0B1021] border-[#2A3868] hover:border-[#FFB000]/60'
                      }`}
                    >
                      <div className="inline-block px-1.5 py-0.5 rounded bg-[#141B33] border border-[#2A3868] text-xs sm:text-sm font-bold mb-1" style={{ color: relic.accentColor }}>
                        {relicLoc.name}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed font-medium">
                        {relicLoc.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dark Navy Home Beside Golden Next Stage */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onReturnTitle}
              className="touch-manipulation min-h-[48px] px-5 py-2.5 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] text-sm font-extrabold rounded-xl transition-all cursor-pointer"
            >
              {t(lang, 'navHome')}
            </button>
            <button
              type="button"
              onClick={onContinue}
              disabled={relicChoices.length > 0 && !selectedRelic}
              className={`touch-manipulation min-h-[48px] inline-flex items-center justify-center gap-2 px-8 py-3 font-extrabold rounded-xl border transition-all active:scale-95 ${
                relicChoices.length > 0 && !selectedRelic
                  ? 'bg-[#0B1021] border-[#2A3868] text-slate-500 cursor-not-allowed'
                  : 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] shadow-lg cursor-pointer'
              }`}
            >
              <span>
                {t(lang, 'nextStageBtn')} ({formatNumber(nextLevel, lang)})
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Reward Item Info Popup */}
      {inspectReward && (() => {
        const inspectLoc = localizeRewardItem(inspectReward, lang, getDroneById);
        return (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1021]/85 p-4"
          >
            <div
              role="dialog"
              aria-modal="true"
              className="animate-modal-in w-full max-w-xs bg-[#141B33] border-2 border-[#FFB000] rounded-2xl p-5 text-center shadow-2xl text-[#FFFFFF]"
            >
              <div className="flex justify-end mb-1">
                <button
                  type="button"
                  onClick={() => setInspectReward(null)}
                  aria-label={t(lang, 'close')}
                  className="touch-manipulation active:scale-95 min-h-[40px] min-w-[40px] w-10 h-10 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="w-14 h-14 mx-auto mb-3 rounded-2xl flex items-center justify-center border border-[#FFB000]/70 bg-[#10172E] shadow-xs">
                {renderRewardIcon(inspectReward)}
              </div>
              <h3 className="text-lg font-extrabold text-[#FFFFFF]">
                {inspectLoc.title}
              </h3>
              <div className="font-mono-num text-sm font-extrabold text-[#FFB000] mt-1">
                +{formatNumber(inspectReward.amount, lang)}
              </div>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed font-medium">
                {inspectLoc.desc}
              </p>
              <div className="mt-3 pt-3 border-t border-white/10 text-xs font-mono-num font-bold text-[#FFB000]">
                {t(lang, 'rewardInfoOwned', { count: formatNumber(getRewardOwned(inspectReward.kind), lang) })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

interface VictoryModalProps {
  hud: HudSnapshot;
  lang: Language;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  hud,
  lang,
  onPlayAgain,
  onReturnTitle,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="animate-modal-in relative w-full max-w-2xl bg-[#141B33] border-2 border-[#FFB000] rounded-2xl overflow-hidden shadow-2xl my-auto text-[#FFFFFF]">
        <div className="relative h-48 sm:h-56 w-full bg-[#0B1021] overflow-hidden">
          {!imgFailed ? (
            <img
              src={VICTORY_ART_URL}
              alt={t(lang, 'victoryTitle')}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#0B1021] via-[#141B33] to-[#7C3AED]/40" />
          )}
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[420px] opacity-30 animate-ray-spin rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,176,0,0.72)_18deg,transparent_36deg,transparent_72deg,rgba(124,58,237,0.55)_90deg,transparent_108deg,transparent_144deg,rgba(255,176,0,0.72)_162deg,transparent_180deg,transparent_216deg,rgba(124,58,237,0.55)_234deg,transparent_252deg,transparent_288deg,rgba(255,176,0,0.72)_306deg,transparent_324deg)]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1021]/95 via-[#0B1021]/40 to-transparent" />
          <div className="absolute bottom-4 left-6 flex items-center gap-3.5">
            <div className="animate-crown-float w-12 h-12 rounded-xl bg-[#FFB000] border border-[#FFCA28] text-[#0B1021] flex items-center justify-center shrink-0 shadow-lg">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#FFB000]">
                {hud.isGroup50Battle ? t(lang, 'group50ArenaBadge') : t(lang, 'victoryTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-[#FFFFFF]/95 font-medium">
                {hud.isGroup50Battle ? t(lang, 'group50HardNote') : t(lang, 'victorySubtitle')}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 bg-[#141B33]">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-white/10 mb-6">
            <div>
              <div className="text-xs font-semibold text-slate-300">{t(lang, 'finalScore')}</div>
              <div className="font-mono-num text-xl font-extrabold text-[#FFB000]">
                {formatNumber(hud.score, lang)}
              </div>
              <div className="font-mono-num text-[11px] text-slate-400">
                {t(lang, 'bestLabel')} {formatNumber(hud.bestScore, lang)}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-300">{t(lang, 'time')}</div>
              <div className="font-mono-num text-xl font-extrabold text-[#FFFFFF]">
                {formatDuration(hud.elapsedSeconds, lang)}
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-300">{t(lang, 'bestCombo')}</div>
              <div className="font-mono-num text-xl font-extrabold text-[#DDD6FE]">
                {td(hud.bestCombo, lang)}×
              </div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-300">{t(lang, 'defeated')}</div>
              <div className="font-mono-num text-xl font-extrabold text-[#FFFFFF]">
                {formatNumber(hud.totalEnemiesDefeated, lang)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={onReturnTitle}
              className="touch-manipulation min-h-[44px] px-5 py-2.5 text-sm font-extrabold text-[#FFFFFF] bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] rounded-xl transition-all cursor-pointer"
            >
              {t(lang, 'exitToMenu')}
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="touch-manipulation min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] active:scale-95 text-[#0B1021] font-extrabold rounded-xl transition-all cursor-pointer shadow-lg"
            >
              <Play className="w-4 h-4 fill-[#0B1021]" />
              <span>{t(lang, 'playAgain')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  hud: HudSnapshot;
  lang: Language;
  onRetryScene: () => void;
  onRestartRun: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  hud,
  lang,
  onRetryScene,
  onRestartRun,
}) => {
  const tierName = localizeTierName(lang, hud.dangerTier, hud.tierNameEn, hud.tierNameBn);
  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-4 overflow-y-auto"
    >
      <div className="animate-modal-in w-full max-w-md bg-[#141B33] border-2 border-[#2A3868] rounded-2xl p-6 sm:p-7 text-center shadow-2xl my-auto text-[#FFFFFF]">
        <h2 className="text-2xl font-extrabold text-rose-400 mb-2">
          {t(lang, 'gameOverTitle')}
        </h2>
        <p className="text-sm text-slate-300 mb-6 font-medium">{t(lang, 'gameOverSubtitle')}</p>

        <div className="grid grid-cols-3 gap-4 py-3.5 border-y border-white/10 mb-6">
          <div>
            <div className="text-xs font-semibold text-slate-300">{t(lang, 'score')}</div>
            <div className="font-mono-num text-lg font-extrabold text-[#FFB000]">
              {formatNumber(hud.score, lang)}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-300">{t(lang, 'bestLabel')}</div>
            <div className="font-mono-num text-lg font-extrabold text-[#FFFFFF]">
              {formatNumber(hud.bestScore, lang)}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-300">
              {hud.isGroup50Battle ? t(lang, 'groupLobbyTitle') : t(lang, 'levelLabel')}
            </div>
            <div className="font-mono-num text-sm sm:text-lg font-extrabold text-[#FFFFFF]">
              {hud.isGroup50Battle ? t(lang, 'group50ArenaBadge') : formatNumber(hud.level, lang)}
            </div>
            {!hud.isGroup50Battle && (
              <div className="inline-block px-1.5 py-0.5 mt-0.5 rounded bg-[#0B1021] border border-[#2A3868] text-[10px] font-bold" style={{ color: hud.tierColor }}>
                {t(lang, 'tierLabel')} {td(hud.dangerTier, lang)}: {tierName}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={onRetryScene}
            className="touch-manipulation min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] active:scale-95 text-[#0B1021] font-extrabold rounded-xl transition-all cursor-pointer shadow-lg"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t(lang, 'retryLevel')}</span>
          </button>
          <button
            type="button"
            onClick={onRestartRun}
            className="touch-manipulation min-h-[48px] px-5 py-2.5 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] active:scale-95 text-[#FFFFFF] text-sm font-extrabold rounded-xl transition-all cursor-pointer"
          >
            {hud.isGroup50Battle ? t(lang, 'playAgain') : t(lang, 'fromLevel1')}
          </button>
        </div>
      </div>
    </div>
  );
};

const CONFETTI_PIECES = [
  { left: '6%', delay: '0s', duration: '2.9s', color: '#FFB000', size: 'w-2 h-3' },
  { left: '12%', delay: '0.5s', duration: '3.4s', color: '#8B5CF6', size: 'w-2.5 h-2' },
  { left: '18%', delay: '1.1s', duration: '2.8s', color: '#34D399', size: 'w-2 h-2.5' },
  { left: '25%', delay: '0.2s', duration: '3.2s', color: '#FFFFFF', size: 'w-1.5 h-2.5' },
  { left: '32%', delay: '0.9s', duration: '3.5s', color: '#FFB000', size: 'w-2.5 h-2.5' },
  { left: '39%', delay: '0.4s', duration: '3.0s', color: '#38BDF8', size: 'w-2 h-3' },
  { left: '46%', delay: '1.4s', duration: '2.7s', color: '#FFB000', size: 'w-2 h-2' },
  { left: '54%', delay: '0.7s', duration: '3.3s', color: '#8B5CF6', size: 'w-2.5 h-2.5' },
  { left: '61%', delay: '1.6s', duration: '2.9s', color: '#34D399', size: 'w-2 h-3' },
  { left: '68%', delay: '0.3s', duration: '3.1s', color: '#FFFFFF', size: 'w-1.5 h-2' },
  { left: '75%', delay: '1.0s', duration: '3.4s', color: '#FFB000', size: 'w-2.5 h-2' },
  { left: '82%', delay: '0.6s', duration: '2.8s', color: '#38BDF8', size: 'w-2 h-2.5' },
  { left: '89%', delay: '1.3s', duration: '3.2s', color: '#8B5CF6', size: 'w-2 h-3' },
  { left: '94%', delay: '0.1s', duration: '3.0s', color: '#FFB000', size: 'w-2.5 h-2.5' },
];

interface VersusResultModalProps {
  hud: HudSnapshot;
  lang: Language;
  myPlayerId?: string;
  friendMatchWins?: number;
  justWonFriendMatch?: boolean;
  latestEmote?: OnlineEmoteEvent | null;
  onSendEmote?: (emoteId: EmoteId) => void;
  onOpenOpponentBundles?: () => void;
  onRematch: () => void;
  onReturnTitle: () => void;
}

export const VersusResultModal: React.FC<VersusResultModalProps> = ({
  hud,
  lang,
  myPlayerId = '',
  friendMatchWins = 0,
  justWonFriendMatch = false,
  latestEmote = null,
  onSendEmote,
  onOpenOpponentBundles,
  onRematch,
  onReturnTitle,
}) => {
  const vs = hud.versus;
  const online = vs?.online;
  const seriesMatches =
    online && vs?.seriesMatches && vs.seriesMatches > 0 ? vs.seriesMatches : null;
  const winTarget = seriesMatches ?? Math.max(1, vs?.winTarget || 10);
  const p1Wins = vs?.p1Wins ?? 0;
  const p2Wins = vs?.p2Wins ?? 0;
  const roundNumber = vs?.roundNumber ?? 1;

  const isSeriesOver = seriesMatches
    ? Boolean(vs?.seriesFinished || roundNumber >= seriesMatches)
    : vs?.matchWinner !== null && vs?.matchWinner !== undefined
    ? true
    : Math.max(p1Wins, p2Wins) >= winTarget;

  const isTie = Boolean(
    seriesMatches &&
      isSeriesOver &&
      p1Wins === p2Wins &&
      (vs?.matchWinner === null || vs?.matchWinner === undefined)
  );

  const spotlightRole: 1 | 2 = isSeriesOver && seriesMatches && !isTie
    ? vs?.matchWinner ?? (p1Wins > p2Wins ? 1 : 2)
    : vs?.winner ?? 1;
  const isP1 = spotlightRole === 1;
  const winnerWins = isP1 ? p1Wins : p2Wins;

  const p1Name = online?.p1Name ?? t(lang, 'player1Left');
  const p2Name = online?.p2Name ?? t(lang, 'player2Right');
  const winnerName = isP1 ? p1Name : p2Name;
  const p1Bundle = vs?.p1BundleId ? getBundleById(vs.p1BundleId) : null;
  const p2Bundle = vs?.p2BundleId ? getBundleById(vs.p2BundleId) : null;
  const winnerBundle = isP1 ? p1Bundle : p2Bundle;

  const myReady = online
    ? online.myRole === 1
      ? online.p1RematchReady
      : online.p2RematchReady
    : false;
  const foeReady = online
    ? online.myRole === 1
      ? online.p2RematchReady
      : online.p1RematchReady
    : false;

  const headlineText = isTie
    ? t(lang, 'seriesTieTitle', {
        p1: td(p1Wins, lang),
        p2: td(p2Wins, lang),
      })
    : isSeriesOver
    ? online && online.myRole === spotlightRole
      ? t(lang, 'youWin')
      : t(lang, 'matchChampionTitle', { name: winnerName })
    : online && online.myRole === spotlightRole
    ? t(lang, 'youWin')
    : t(lang, 'playerWins', { name: winnerName });

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B1021]/68 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
    >
      <div
        className={`animate-modal-in relative overflow-hidden w-full max-w-md bg-[#141B33] rounded-2xl p-5 sm:p-6 text-center shadow-2xl my-auto border-2 text-[#FFFFFF] ${
          isTie || !isP1 ? 'border-[#8B5CF6]' : 'border-[#FFB000]'
        }`}
      >
        {/* Festive Falling Confetti Ribbons */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          {CONFETTI_PIECES.map((piece, idx) => (
            <span
              key={idx}
              className={`animate-confetti-fall absolute -top-4 rounded-xs ${piece.size}`}
              style={{
                left: piece.left,
                backgroundColor: piece.color,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
              }}
            />
          ))}
        </div>

        {/* Festive Rotating Glory Rays Behind Winner Crest */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[360px] h-[360px] rounded-full animate-ray-spin ${
            isSeriesOver ? 'opacity-35' : 'opacity-25'
          } bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,176,0,0.78)_18deg,transparent_36deg,transparent_72deg,rgba(124,58,237,0.68)_90deg,transparent_108deg,transparent_144deg,rgba(255,176,0,0.78)_162deg,transparent_180deg,transparent_216deg,rgba(124,58,237,0.68)_234deg,transparent_252deg,transparent_288deg,rgba(255,176,0,0.78)_306deg,transparent_324deg)]`}
        />

        <div className="relative z-10">
          {/* Celebration Header Badge */}
          <div
            className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg border text-xs font-extrabold tracking-wider uppercase mb-2.5 shadow-sm ${
              isTie
                ? 'bg-[#7C3AED] border-[#8B5CF6]/80 text-[#FFFFFF]'
                : isSeriesOver || isP1
                ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]'
                : 'bg-[#7C3AED] border-[#8B5CF6]/80 text-[#FFFFFF]'
            }`}
          >
            <PartyPopper
              className={`w-3.5 h-3.5 shrink-0 ${
                !isTie && (isSeriesOver || isP1) ? 'text-[#0B1021]' : 'text-[#FFB000]'
              }`}
            />
            <span>
              {isTie
                ? t(lang, 'seriesTieBadge')
                : isSeriesOver
                ? t(lang, 'seriesChampionBadge')
                : t(lang, 'winnerCelebrationBadge')}
            </span>
            <Sparkles
              className={`w-3.5 h-3.5 shrink-0 ${
                !isTie && (isSeriesOver || isP1) ? 'text-[#0B1021]' : 'text-[#FFB000]'
              }`}
            />
          </div>

          {/* Winner Avatar Spotlight + Animated Crown */}
          <div className="flex flex-col items-center mb-2.5">
            <div
              className={`animate-crown-float relative w-16 h-16 rounded-2xl flex items-center justify-center border-2 animate-celebration-glow ${
                isTie
                  ? 'bg-[#0B1021] border-[#8B5CF6]'
                  : isP1
                  ? 'bg-[#0B1021] border-[#FFB000]'
                  : 'bg-[#0B1021] border-[#8B5CF6]'
              }`}
            >
              {winnerBundle && !isTie ? (
                <BundleThumbnail bundle={winnerBundle} size={50} />
              ) : isSeriesOver ? (
                <Crown className="w-8 h-8 text-[#FFB000]" />
              ) : (
                <Trophy className="w-7 h-7 text-[#FFB000]" />
              )}
              <span
                className={`absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full flex items-center justify-center border-2 border-[#141B33] shadow-md ${
                  isTie
                    ? 'bg-[#7C3AED] text-[#FFFFFF]'
                    : 'bg-[#FFB000] text-[#0B1021]'
                }`}
              >
                {isSeriesOver ? <Crown className="w-3.5 h-3.5" /> : <Trophy className="w-3.5 h-3.5" />}
              </span>
            </div>
          </div>

          <h2
            className={`text-2xl sm:text-3xl font-extrabold leading-tight mb-1 ${
              isTie ? 'text-[#DDD6FE]' : isP1 ? 'text-[#FFB000]' : 'text-[#DDD6FE]'
            }`}
          >
            {headlineText}
          </h2>
          <p className="text-[11px] sm:text-xs font-bold text-emerald-300 mb-1">
            {t(lang, 'celebrationBannerSub')}
          </p>
          <p className="text-xs text-slate-300 mb-3.5 font-medium">
            {seriesMatches
              ? `${t(lang, 'matchProgressLabel', {
                  current: td(Math.min(roundNumber, seriesMatches), lang),
                  total: td(seriesMatches, lang),
                })} · `
              : ''}
            {t(lang, 'roundComplete', {
              round: td(roundNumber, lang),
              time: formatDuration(vs?.roundSeconds ?? 0, lang),
            })}
            {!seriesMatches && (
              <>
                {' · '}
                {t(lang, isSeriesOver ? 'matchVictoryBanner' : 'roundVictoryBanner', {
                  wins: td(winnerWins, lang),
                  target: td(winTarget, lang),
                })}
              </>
            )}
          </p>

          {/* Match Scoreboard */}
          <div className="grid grid-cols-2 gap-3 py-3 border-y border-white/10 mb-3">
            <div
              className={`rounded-xl bg-[#0B1021] py-2.5 px-3 transition-all ${
                !isTie && isP1
                  ? 'border-2 border-[#FFB000] shadow-[0_0_16px_rgba(255,176,0,0.28)]'
                  : 'border border-[#FFB000]/45'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-xs text-[#FFB000] font-extrabold truncate">
                {!isTie && isP1 && <Crown className="w-3.5 h-3.5 shrink-0 text-[#FFB000]" />}
                <span className="truncate">{p1Name}</span>
              </div>
              {p1Bundle && (
                <div className="mt-1 inline-flex items-center justify-center gap-1 max-w-full text-[10px] text-slate-200 font-semibold">
                  <div className="w-6 h-6 rounded-md bg-[#10172E] border border-[#FFB000]/70 flex items-center justify-center shrink-0 overflow-hidden">
                    <BundleThumbnail bundle={p1Bundle} size={22} />
                  </div>
                  <span className="truncate">
                    #{td(String(p1Bundle.number).padStart(3, '0'), lang)} {localizeBundle(p1Bundle, lang).name}
                  </span>
                </div>
              )}
              <div className="font-mono-num text-2xl font-extrabold text-[#FFFFFF] mt-0.5">
                {td(p1Wins, lang)}{' '}
                <span className="text-sm font-semibold text-slate-400">/ {td(winTarget, lang)}</span>
              </div>
              <div className="text-[11px] font-semibold text-slate-300">{t(lang, 'wins')}</div>
            </div>

            <div
              className={`rounded-xl bg-[#0B1021] py-2.5 px-3 transition-all ${
                !isTie && !isP1
                  ? 'border-2 border-[#8B5CF6] shadow-[0_0_16px_rgba(139,92,246,0.34)]'
                  : 'border border-[#7C3AED]/55'
              }`}
            >
              <div className="flex items-center justify-center gap-1 text-xs text-[#DDD6FE] font-extrabold truncate">
                {!isTie && !isP1 && <Crown className="w-3.5 h-3.5 shrink-0 text-[#FFB000]" />}
                <span className="truncate">{p2Name}</span>
              </div>
              {p2Bundle && (
                <div className="mt-1 inline-flex items-center justify-center gap-1 max-w-full text-[10px] text-slate-200 font-semibold">
                  <div className="w-6 h-6 rounded-md bg-[#10172E] border border-[#8B5CF6]/70 flex items-center justify-center shrink-0 overflow-hidden">
                    <BundleThumbnail bundle={p2Bundle} size={22} />
                  </div>
                  <span className="truncate">
                    #{td(String(p2Bundle.number).padStart(3, '0'), lang)} {localizeBundle(p2Bundle, lang).name}
                  </span>
                </div>
              )}
              <div className="font-mono-num text-2xl font-extrabold text-[#FFFFFF] mt-0.5">
                {td(p2Wins, lang)}{' '}
                <span className="text-sm font-semibold text-slate-400">/ {td(winTarget, lang)}</span>
              </div>
              <div className="text-[11px] font-semibold text-slate-300">{t(lang, 'wins')}</div>
            </div>
          </div>

          {/* Updated Match-Win Tally Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 mb-3.5 rounded-xl bg-[#0B1021] border border-[#2A3868] text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-200">
              <Trophy className="w-3.5 h-3.5 text-[#FFB000] shrink-0" />
              <span>{t(lang, 'totalFriendWins')}:</span>
              <span className="font-mono-num font-extrabold text-[#FFB000]">
                {td(friendMatchWins, lang)}
              </span>
            </span>
            {justWonFriendMatch && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/70 text-emerald-300 text-[11px] font-extrabold">
                {t(lang, 'matchTallyUpdated')}
              </span>
            )}
          </div>

          {online && (myReady || foeReady) && (
            <p className="text-xs font-bold text-[#FFB000] mb-3">
              {myReady
                ? isSeriesOver
                  ? t(lang, 'waitingNewMatch')
                  : t(lang, 'waitingRematch')
                : isSeriesOver
                ? t(lang, 'friendWantsNewMatch')
                : t(lang, 'friendWantsRematch')}
            </p>
          )}

          {onSendEmote && (
            <div className="mb-4 bg-[#0B1021] border border-[#2A3868] rounded-xl p-3 text-left">
              <EmoteBar
                lang={lang}
                compact
                latestEmote={latestEmote}
                myPlayerId={myPlayerId}
                onTriggerEmote={onSendEmote}
              />
            </div>
          )}

          {/* Golden Rematch Beside Violet/Dark Companion Buttons */}
          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 justify-center">
            <button
              type="button"
              disabled={myReady}
              onClick={onRematch}
              className={`touch-manipulation min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 font-extrabold rounded-xl border transition-all whitespace-nowrap ${
                myReady
                  ? 'bg-[#0B1021] border-[#2A3868] text-slate-400 cursor-default'
                  : 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] active:scale-95 text-[#0B1021] cursor-pointer shadow-sm'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {myReady
                  ? t(lang, 'readyWaiting')
                  : isSeriesOver
                  ? seriesMatches
                    ? t(lang, 'newSeriesBtn')
                    : t(lang, 'newMatchResetBtn')
                  : seriesMatches
                  ? t(lang, 'nextMatchBtn', {
                      next: td(roundNumber + 1, lang),
                      total: td(seriesMatches, lang),
                    })
                  : t(lang, 'nextRoundBtn', { round: td(roundNumber + 1, lang) })}
              </span>
            </button>
            {onOpenOpponentBundles && (
              <button
                type="button"
                onClick={onOpenOpponentBundles}
                className="touch-manipulation min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/70 active:scale-95 text-[#FFFFFF] text-sm font-extrabold rounded-xl transition-all cursor-pointer whitespace-nowrap shadow-sm"
              >
                <UserCog className="w-4 h-4 text-[#FFFFFF] shrink-0" />
                <span>{t(lang, 'changeOpponent')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReturnTitle}
              className="touch-manipulation min-h-[48px] px-5 py-2.5 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] active:scale-95 text-[#FFFFFF] text-sm font-extrabold rounded-xl transition-all cursor-pointer whitespace-nowrap shadow-sm"
            >
              {t(lang, 'exitToMenu')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DesignBriefModalProps {
  lang: Language;
  initialTab?: 'guide' | 'form';
  onClose: () => void;
}

export const DesignBriefModal: React.FC<DesignBriefModalProps> = ({
  lang,
  initialTab = 'guide',
  onClose,
}) => {
  const [activeTab, setActiveTab] = React.useState<'guide' | 'form'>(initialTab);
  const speech = useSpeechController(lang);
  const { guideSections } = useLocalizedCodexAndGuide(lang);
  const isRtl = Boolean(getLanguageMeta(lang).rtl);
  const isBn = lang === 'bn';

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const handleCloseModal = React.useCallback(() => {
    speech.stop();
    onClose();
  }, [onClose, speech]);

  const handleSwitchTab = (tab: 'guide' | 'form') => {
    if (tab !== activeTab) {
      speech.stop();
      setActiveTab(tab);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        handleCloseModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCloseModal]);

  const loadGuideSpeechText = React.useCallback(
    async (sectionIndex?: number) => {
      const bundle = await ensureLocalizedCodexAndGuide(lang);
      const freshSections = getLocalizedGuideSections(lang, bundle?.guideSections);
      const formatSection = (sec: (typeof freshSections)[number]) =>
        `${sec.title}. ${sec.items.map((item) => `${item.label}: ${item.value}`).join('. ')}`;
      if (typeof sectionIndex === 'number') {
        const sec = freshSections[sectionIndex];
        return sec ? formatSection(sec) : '';
      }
      return freshSections.map(formatSection).join(' ');
    },
    [lang]
  );

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2 sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        dir={isRtl ? 'rtl' : 'ltr'}
        aria-label={
          activeTab === 'form'
            ? isBn
              ? 'গেম ডিজাইন ও প্রোডাকশন ফর্ম'
              : 'Game Design & Production Form'
            : t(lang, 'guideAndTips')
        }
        className={`animate-modal-in w-full ${
          activeTab === 'form' ? 'max-w-5xl h-[93dvh]' : 'max-w-3xl h-[92dvh] sm:h-auto sm:max-h-[88dvh]'
        } flex flex-col bg-[#0B1021] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF] transition-all duration-200`}
      >
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-3.5 border-b border-[#2A3868] bg-[#141B33] min-w-0">
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-xl font-extrabold text-[#FFFFFF] truncate">
              {activeTab === 'form'
                ? isBn
                  ? 'গেম ডিজাইন ও প্রোডাকশন ফর্ম'
                  : 'Game Design & Production Form'
                : t(lang, 'guideAndTips')}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 font-medium truncate">
              {activeTab === 'form'
                ? isBn
                  ? 'তথ্য ইনপুট দিন, অটো-সেভ ও সংরক্ষণ করুন এবং JSON / Markdown / CSV / HTML এক্সপোর্ট করুন'
                  : 'Fill, save drafts, import JSON, and export as Markdown, CSV, or printable HTML'
                : t(lang, 'guideSubtitle')}
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {activeTab === 'guide' && (
              <VoiceReadoutButton
                lang={lang}
                active={speech.speakingKey === 'guide:all'}
                pending={speech.pendingKey === 'guide:all'}
                onClick={() => speech.toggleSpeak('guide:all', () => loadGuideSpeechText())}
                idleLabel={t(lang, 'voiceReadAll')}
              />
            )}
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label={t(lang, 'close')}
              className="touch-manipulation active:scale-95 min-h-[44px] min-w-[44px] w-11 h-11 flex items-center justify-center rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Switcher: Guide & Tips | Interactive Design & Production Form */}
        <div className="shrink-0 grid grid-cols-2 gap-1.5 px-4 sm:px-6 py-2 bg-[#141B33]/85 border-b border-[#2A3868]">
          <button
            type="button"
            onClick={() => handleSwitchTab('guide')}
            className={`touch-manipulation active:scale-95 min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-all truncate ${
              activeTab === 'guide'
                ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-xs'
                : 'bg-[#0B1021] hover:bg-[#1C2647] border-[#2A3868] text-slate-200'
            }`}
          >
            {t(lang, 'guideAndTips')}
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('form')}
            className={`touch-manipulation active:scale-95 min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-all truncate ${
              activeTab === 'form'
                ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021] shadow-xs'
                : 'bg-[#0B1021] hover:bg-[#1C2647] border-[#2A3868] text-slate-200'
            }`}
          >
            {isBn ? 'ডিজাইন ও প্রোডাকশন ফর্ম' : 'Design & Production Form'}
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 sm:py-5 space-y-6 bg-[#0B1021]">
          {(speech.speakingKey !== null || speech.notice) && (
            <div className="sticky top-0 z-10">
              <SpeechStatusBanner lang={lang} speech={speech} />
            </div>
          )}

          {activeTab === 'form' ? (
            <GameDesignFormStudio lang={lang} speech={speech} />
          ) : (
            guideSections.map((sec, idx) => (
              <section key={idx} className={idx > 0 ? 'pt-5 border-t border-white/10' : ''}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h3 className="text-sm font-extrabold text-[#FFB000] min-w-0">
                    {sec.title}
                  </h3>
                  <VoiceReadoutButton
                    lang={lang}
                    compact
                    active={speech.speakingKey === `guide:sec:${idx}`}
                    pending={speech.pendingKey === `guide:sec:${idx}`}
                    onClick={() =>
                      speech.toggleSpeak(`guide:sec:${idx}`, () => loadGuideSpeechText(idx))
                    }
                  />
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                  {sec.items.map((item, i) => (
                    <div key={i}>
                      <dt className="text-xs font-bold text-slate-300">
                        {item.label}
                      </dt>
                      <dd className="text-sm text-[#FFFFFF] mt-0.5 leading-relaxed font-medium">
                        {item.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
