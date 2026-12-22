import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Coins,
  Cpu,
  Crown,
  FileText,
  Gem,
  Gift,
  Globe,
  Mail,
  Music,
  Package,
  Settings,
  Share2,
  Shield,
  Sliders,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  User,
  Users,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { getBundleById } from '../game/bundles';
import { formatNumber } from '../game/format';
import {
  localizeBundle,
  localizeDrone,
  localizeMail,
  localizeQuestTitle,
  localizeRewardItem,
  localizeShopBox,
  localizeTech,
} from '../game/gameDataI18n';
import { getLanguageMeta, t, td } from '../game/languages';
import {
  computeSquadPowerPct,
  getDroneById,
  getPlayerRankTitle,
  REDEEM_CODES,
  SHOP_BOXES,
  ShopBoxDef,
  TECH_UPGRADES,
  WINGMAN_DRONES,
} from '../game/metaProgression';
import { PlayerProfile } from '../game/multiplayer';
import {
  Language,
  MetaProgressionState,
  RewardItem,
  TechUpgradeId,
  WingmanDrone,
} from '../game/types';
import { BundleThumbnail } from './CharacterBundlesModal';

export const DroneBadgeIcon: React.FC<{ drone: WingmanDrone; size?: number }> = ({
  drone,
  size = 34,
}) => (
  <svg width={size} height={size} viewBox="0 0 36 36" className="shrink-0">
    <circle cx="18" cy="18" r="16" fill="#0B1021" stroke="#FFB000" strokeWidth="1.8" />
    <circle cx="18" cy="18" r="13.5" fill={drone.bodyColor} fillOpacity="0.24" />
    <polygon
      points="18,6 28,23 18,19 8,23"
      fill={drone.bodyColor}
      stroke="#FFFFFF"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
    <circle cx="18" cy="15.5" r="2.9" fill={drone.glowColor} stroke="#0B1021" strokeWidth="0.9" />
    <circle cx="18" cy="15.2" r="1.2" fill="#FFFFFF" />
  </svg>
);

const RewardIcon: React.FC<{ item: RewardItem }> = ({ item }) => {
  if (item.kind === 'coins') return <Coins className="w-5 h-5 text-amber-400" />;
  if (item.kind === 'gems') return <Gem className="w-5 h-5 text-[#A78BFA]" />;
  if (item.kind === 'evo_stones') return <Sparkles className="w-5 h-5 text-cyan-400" />;
  if (item.kind === 'energy') return <Zap className="w-5 h-5 text-emerald-400" />;
  return <Shield className="w-5 h-5 text-sky-400" />;
};

interface SquadModalProps {
  lang: Language;
  meta: MetaProgressionState;
  onSelectSquadSlot: (idx: 0 | 1 | 2 | 3) => void;
  onSelectDrone: (side: 'left' | 'right', droneId: string) => void;
  onUpgradeSquadDrones: () => void;
  onOpenBundlePicker: () => void;
  onClose: () => void;
}

export const SquadEditorModal: React.FC<SquadModalProps> = ({
  lang,
  meta,
  onSelectSquadSlot,
  onSelectDrone,
  onUpgradeSquadDrones,
  onOpenBundlePicker,
  onClose,
}) => {
  const [dronePickerSide, setDronePickerSide] = useState<'left' | 'right' | null>(null);
  const [upgradeNotice, setUpgradeNotice] = useState<{ tone: 'ok' | 'warn' | 'max'; text: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const squad = meta.squads[meta.activeSquadIdx];
  const mainBundle = getBundleById(squad.mainBundleId);
  const locMainBundle = localizeBundle(mainBundle, lang);
  const leftDrone = getDroneById(squad.leftDroneId);
  const rightDrone = getDroneById(squad.rightDroneId);
  const locLeftDrone = localizeDrone(leftDrone, lang);
  const locRightDrone = localizeDrone(rightDrone, lang);
  const powerPct = computeSquadPowerPct(squad, meta.techLevels);
  const upgradeCoins = 300 + squad.droneLevel * 220;
  const upgradeCards = 1 + Math.floor(squad.droneLevel / 2);
  const isMaxDrone = squad.droneLevel >= 30;
  const canUpgrade =
    meta.coins >= upgradeCoins && meta.droneCards >= upgradeCards && !isMaxDrone;

  const handleDroneUpgradeTap = () => {
    if (isMaxDrone) {
      setUpgradeNotice({
        tone: 'max',
        text: t(lang, 'droneMaxNotice', { lv: 30, max: 30 }),
      });
      return;
    }
    if (!canUpgrade) {
      const needCoins = Math.max(0, upgradeCoins - meta.coins);
      const needCards = Math.max(0, upgradeCards - meta.droneCards);
      const req = [
        needCoins > 0 ? `${formatNumber(needCoins, lang)} ${t(lang, 'coinsUnit')}` : '',
        needCards > 0 ? `${td(needCards, lang)} ${t(lang, 'droneCardsUnit')}` : '',
      ]
        .filter(Boolean)
        .join(' + ');
      setUpgradeNotice({
        tone: 'warn',
        text: t(lang, 'droneNeedCurrencyNotice', { req }),
      });
      return;
    }
    onUpgradeSquadDrones();
    setUpgradeNotice({
      tone: 'ok',
      text: t(lang, 'droneUpgradedNotice', { lv: squad.droneLevel + 1 }),
    });
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2.5 sm:p-5 overflow-hidden"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'navSquad')}
        className="animate-modal-in w-full max-w-2xl max-h-[92dvh] flex flex-col bg-[#141B33] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#2A3868] bg-[#141B33]">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF] truncate">
              {t(lang, 'navSquad')} · {t(lang, 'squadTitle', { n: td(meta.activeSquadIdx + 1, lang) })}
            </h2>
            <p className="text-xs text-[#FFB000] font-mono-num font-bold mt-0.5">
              {t(lang, 'squadPower')}: {td(powerPct, lang)}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="touch-manipulation min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer shrink-0 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {/* Squad 1-4 Tabs */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {meta.squads.map((sq, idx) => {
              const active = idx === meta.activeSquadIdx;
              return (
                <button
                  key={sq.slotIndex}
                  type="button"
                  onClick={() => {
                    onSelectSquadSlot(idx as 0 | 1 | 2 | 3);
                    setUpgradeNotice(null);
                  }}
                  className={`touch-manipulation min-h-[40px] py-2 px-2 rounded-xl text-xs font-extrabold border active:scale-95 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#FFB000] text-[#0B1021] border-[#FFCA28] shadow-sm'
                      : 'bg-[#0B1021] text-slate-200 border-[#2A3868] hover:bg-[#1C2647] hover:text-[#FFFFFF]'
                  }`}
                >
                  {t(lang, 'squadTitle', { n: td(idx + 1, lang) })}
                </button>
              );
            })}
          </div>

        {/* 3-Slot Formation Showcase */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          {/* Left Wingman Drone */}
          <button
            type="button"
            onClick={() => setDronePickerSide('left')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              dronePickerSide === 'left'
                ? 'bg-[#10172E] border-[#FFB000] ring-1 ring-[#FFB000]'
                : 'bg-[#0B1021] border-[#2A3868] hover:border-[#FFB000]/60'
            }`}
          >
            <div className="text-[11px] font-bold text-sky-400 mb-2">{t(lang, 'leftWingman')}</div>
            <div className="flex items-center gap-2.5">
              <div className="rounded-full shrink-0">
                <DroneBadgeIcon drone={leftDrone} size={38} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#FFFFFF] truncate">
                  {locLeftDrone.name}
                </div>
                <div className="text-[10.5px] text-slate-300 truncate">
                  {locLeftDrone.role}
                </div>
              </div>
            </div>
          </button>

          {/* Main Character */}
          <button
            type="button"
            onClick={onOpenBundlePicker}
            className="p-3.5 rounded-xl bg-[#0B1021] hover:bg-[#10172E] border-2 border-[#FFB000]/80 text-left transition-all cursor-pointer shadow-xs"
          >
            <div className="text-[11px] font-extrabold text-[#FFB000] mb-2">{t(lang, 'mainFighter')}</div>
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-[#10172E] border border-[#FFB000]/70 p-0.5 shrink-0 shadow-xs">
                <BundleThumbnail bundle={mainBundle} size={38} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#FFFFFF] truncate">
                  #{td(String(mainBundle.number).padStart(3, '0'), lang)} {locMainBundle.name}
                </div>
                <div className="text-[10.5px] text-[#FFB000] font-semibold truncate">{t(lang, 'changeFighter')}</div>
              </div>
            </div>
          </button>

          {/* Right Wingman Drone */}
          <button
            type="button"
            onClick={() => setDronePickerSide('right')}
            className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
              dronePickerSide === 'right'
                ? 'bg-[#10172E] border-[#7C3AED] ring-1 ring-[#7C3AED]'
                : 'bg-[#0B1021] border-[#2A3868] hover:border-[#7C3AED]/75'
            }`}
          >
            <div className="text-[11px] font-bold text-emerald-400 mb-2">{t(lang, 'rightWingman')}</div>
            <div className="flex items-center gap-2.5">
              <div className="rounded-full shrink-0">
                <DroneBadgeIcon drone={rightDrone} size={38} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#FFFFFF] truncate">
                  {locRightDrone.name}
                </div>
                <div className="text-[10.5px] text-slate-300 truncate">
                  {locRightDrone.role}
                </div>
              </div>
            </div>
          </button>
        </div>

        {/* Drone Picker Strip when Left/Right clicked */}
        {dronePickerSide && (
          <div className="mb-4 p-3 rounded-xl bg-[#0B1021] border border-[#2A3868]">
            <div className="flex items-center justify-between text-xs font-bold text-[#FFFFFF] mb-2">
              <span>
                {dronePickerSide === 'left' ? t(lang, 'leftWingman') : t(lang, 'rightWingman')} · {t(lang, 'selectDroneLabel')}
              </span>
              <button
                type="button"
                onClick={() => setDronePickerSide(null)}
                className="text-slate-400 hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
              {WINGMAN_DRONES.map((dr) => {
                const equippedId = dronePickerSide === 'left' ? squad.leftDroneId : squad.rightDroneId;
                const active = dr.id === equippedId;
                return (
                  <button
                    key={dr.id}
                    type="button"
                    onClick={() => {
                      onSelectDrone(dronePickerSide, dr.id);
                      setDronePickerSide(null);
                    }}
                    className={`p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer ${
                      active
                        ? 'bg-[#FFB000] border-[#FFCA28] text-[#0B1021]'
                        : 'bg-[#141B33] border-[#2A3868] hover:border-[#FFB000]/70 text-[#FFFFFF]'
                    }`}
                  >
                    <div className="rounded-full shrink-0">
                      <DroneBadgeIcon drone={dr} size={28} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold truncate">
                        {localizeDrone(dr, lang).name}
                      </div>
                      <div className={`text-[9.5px] font-mono-num font-bold ${active ? 'text-[#0B1021]/80' : 'text-[#FFB000]'}`}>
                        {t(lang, 'powerShortPrefix')} +{td(dr.powerScore, lang)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Drone Level Upgrade Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B1021] border border-[#2A3868] rounded-xl p-3.5">
          <div>
            <div className="text-xs font-extrabold text-[#FFFFFF]">
              {t(lang, 'upgradeDrones')} · {t(lang, 'levelShortPrefix')}{td(squad.droneLevel, lang)} / {td(30, lang)}
            </div>
            <div className="text-[11px] font-mono-num text-slate-300 mt-0.5 font-semibold">
              {td(upgradeCoins, lang)} {t(lang, 'coinsLabel')} + {td(upgradeCards, lang)} {t(lang, 'droneCardsLabel')} (
              {td(meta.droneCards, lang)})
            </div>
          </div>
          <button
            type="button"
            aria-disabled={!canUpgrade}
            onClick={handleDroneUpgradeTap}
            className={`touch-manipulation min-h-[44px] px-4 py-2 rounded-xl text-xs font-extrabold border active:scale-95 transition-all cursor-pointer ${
              isMaxDrone
                ? 'bg-[#7C3AED] hover:bg-[#6D28D9] border-[#8B5CF6]/75 text-[#FFFFFF]'
                : canUpgrade
                ? 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021]'
                : 'bg-[#141B33] hover:bg-[#1C2647] border-[#2A3868] text-slate-300'
            }`}
          >
            {isMaxDrone ? t(lang, 'maxLevelReached') : t(lang, 'upgradeBtn')}
          </button>
        </div>

        {upgradeNotice && (
          <div
            role="status"
            className={`mt-3 px-3.5 py-2 rounded-xl border text-xs font-bold ${
              upgradeNotice.tone === 'ok'
                ? 'bg-emerald-950/70 border-emerald-400/70 text-emerald-200'
                : upgradeNotice.tone === 'max'
                ? 'bg-[#10172E] border-[#8B5CF6]/80 text-[#E9D5FF]'
                : 'bg-rose-950/70 border-rose-400/70 text-rose-200'
            }`}
          >
            {upgradeNotice.text}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};

interface BoxShopModalProps {
  lang: Language;
  meta: MetaProgressionState;
  onOpenBox: (box: ShopBoxDef, count: 1 | 20) => RewardItem[] | null;
  onClose: () => void;
}

export const BoxShopModal: React.FC<BoxShopModalProps> = ({
  lang,
  meta,
  onOpenBox,
  onClose,
}) => {
  const [tab, setTab] = useState<'treasure' | 'squad' | 'gear'>('treasure');
  const [openedRewards, setOpenedRewards] = useState<RewardItem[] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (openedRewards) {
          setOpenedRewards(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, openedRewards]);

  const visibleBoxes = SHOP_BOXES.filter((b) => b.category === tab);

  const handleBuy = (box: ShopBoxDef, count: 1 | 20) => {
    setErrorMsg(null);
    const items = onOpenBox(box, count);
    if (!items) {
      setErrorMsg(t(lang, 'notEnoughCurrency'));
      return;
    }
    setOpenedRewards(items);
  };

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2.5 sm:p-5 overflow-hidden"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'navShop')}
        className="animate-modal-in w-full max-w-2xl max-h-[92dvh] flex flex-col bg-[#141B33] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        <div className="shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b border-[#2A3868] bg-[#141B33] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FFB000] border border-[#FFCA28] flex items-center justify-center shrink-0">
                <Package className="w-5 h-5 text-[#0B1021]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF] truncate">{t(lang, 'navShop')}</h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono-num text-slate-300">
                  <span className="text-[#FFB000] font-extrabold">
                    {t(lang, 'coinsLabel')}: {formatNumber(meta.coins, lang)}
                  </span>
                  <span className="text-[#DDD6FE] font-extrabold">
                    {t(lang, 'gemsLabel')}: {formatNumber(meta.gems, lang)}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="touch-manipulation min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer shrink-0 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 3 Shop Tabs: Treasure Box / Squad Box / Gear Box */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'treasure', label: t(lang, 'shopTreasureBox') },
                { id: 'squad', label: t(lang, 'shopSquadBox') },
                { id: 'gear', label: t(lang, 'shopGearBox') },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setErrorMsg(null);
                }}
                className={`touch-manipulation min-h-[44px] py-2 px-2 rounded-xl text-xs font-extrabold border active:scale-95 transition-all cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#FFB000] text-[#0B1021] border-[#FFCA28] shadow-sm'
                    : 'bg-[#0B1021] text-slate-200 border-[#2A3868] hover:bg-[#1C2647] hover:text-[#FFFFFF]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div role="alert" className="px-3.5 py-2 rounded-xl bg-rose-950/75 border border-rose-400/75 text-rose-200 text-xs font-bold">
              {errorMsg}
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {visibleBoxes.map((box) => {
              const balance = box.currency === 'coins' ? meta.coins : meta.gems;
              const canSingle = balance >= box.priceSingle;
              const canX20 = balance >= box.priceX20;
              const locBox = localizeShopBox(box, lang);
              return (
                <div
                  key={box.id}
                  className={`rounded-2xl p-4 border flex flex-col justify-between gap-3 ${
                    box.ultimate
                      ? 'bg-[#0B1021] border-2 border-[#7C3AED] shadow-sm'
                      : 'bg-[#0B1021] border-[#2A3868]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-extrabold text-[#FFFFFF]">
                        {locBox.title}
                      </span>
                      {box.ultimate && (
                        <span className="px-2 py-0.5 rounded bg-[#7C3AED] text-[#FFFFFF] text-[10px] font-extrabold uppercase">
                          {t(lang, 'ultimateBadge')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 font-medium">
                      {locBox.subtitle}
                    </p>
                  </div>

                  {/* Golden Yellow Open x1 Beside Violet Open x20 */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleBuy(box, 1)}
                      className={`touch-manipulation min-h-[46px] py-2 px-3 rounded-xl text-xs font-extrabold flex flex-col items-center justify-center border active:scale-95 transition-all cursor-pointer ${
                        canSingle
                          ? 'bg-[#FFB000] hover:bg-[#FFC425] text-[#0B1021] border-[#FFCA28]'
                          : 'bg-[#141B33] hover:bg-[#1C2647] text-slate-300 border-[#2A3868]'
                      }`}
                    >
                      <span>{t(lang, 'openX1')}</span>
                      <span className="font-mono-num text-[11px]">
                        {formatNumber(box.priceSingle, lang)} {box.currency === 'coins' ? '🪙' : '💎'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleBuy(box, 20)}
                      className={`touch-manipulation min-h-[46px] py-2 px-3 rounded-xl text-xs font-extrabold flex flex-col items-center justify-center border active:scale-95 transition-all cursor-pointer ${
                        canX20
                          ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-[#FFFFFF] border-[#8B5CF6]/70'
                          : 'bg-[#141B33] hover:bg-[#1C2647] text-slate-300 border-[#2A3868]'
                      }`}
                    >
                      <span>{t(lang, 'openX20')}</span>
                      <span className="font-mono-num text-[11px]">
                        {formatNumber(box.priceX20, lang)} {box.currency === 'coins' ? '🪙' : '💎'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Opened Box Rewards Popup (explicit close via × or OK button — no accidental backdrop dismissal) */}
      {openedRewards && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1021]/85 p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t(lang, 'boxRewardsTitle')}
            className="animate-modal-in w-full max-w-md bg-[#141B33] border-2 border-[#FFB000] rounded-2xl p-5 text-center shadow-2xl text-[#FFFFFF]"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-lg sm:text-xl font-extrabold text-[#FFB000] truncate">
                {t(lang, 'boxRewardsTitle')}
              </h3>
              <button
                type="button"
                onClick={() => setOpenedRewards(null)}
                aria-label={t(lang, 'close')}
                className="touch-manipulation min-h-[40px] min-w-[40px] w-10 h-10 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4 max-h-[55dvh] overflow-y-auto">
              {openedRewards.map((item) => (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-[#0B1021] border border-[#2A3868] flex flex-col items-center gap-1"
                >
                  <div className="w-9 h-9 rounded-xl bg-[#10172E] border border-[#FFB000]/70 flex items-center justify-center shadow-xs">
                    <RewardIcon item={item} />
                  </div>
                  <div className="text-[11px] font-bold text-[#FFFFFF] truncate max-w-full">
                    {localizeRewardItem(item, lang, getDroneById).title}
                  </div>
                  <div className="font-mono-num text-xs font-extrabold text-[#FFB000]">
                    +{formatNumber(item.amount, lang)}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setOpenedRewards(null)}
              className="touch-manipulation min-h-[44px] px-7 py-2.5 bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 border border-[#FFCA28] text-[#0B1021] font-extrabold rounded-xl cursor-pointer transition-all"
            >
              {t(lang, 'okBtn')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface TechLabModalProps {
  lang: Language;
  meta: MetaProgressionState;
  onUpgradeTech: (id: TechUpgradeId) => void;
  onClose: () => void;
}

export const TechLabModal: React.FC<TechLabModalProps> = ({
  lang,
  meta,
  onUpgradeTech,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'warn' | 'max'; text: string } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2.5 sm:p-5 overflow-hidden"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'techLabTitle')}
        className="animate-modal-in w-full max-w-2xl max-h-[92dvh] flex flex-col bg-[#141B33] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        <div className="shrink-0 px-4 sm:px-6 pt-4 pb-3 border-b border-[#2A3868] bg-[#141B33] space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FFB000] border border-[#FFCA28] flex items-center justify-center shrink-0">
                <Cpu className="w-5 h-5 text-[#0B1021]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF] truncate">
                  {t(lang, 'techLabTitle')}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-mono-num text-slate-300">
                  <span className="text-[#FFB000] font-extrabold">
                    🪙 {formatNumber(meta.coins, lang)}
                  </span>
                  <span className="text-[#DDD6FE] font-extrabold">
                    ✨ {formatNumber(meta.evoStones, lang)} {t(lang, 'stonesLabel')}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="touch-manipulation min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer shrink-0 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {feedback && (
            <div
              role="status"
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold ${
                feedback.tone === 'ok'
                  ? 'bg-emerald-950/75 border-emerald-400/75 text-emerald-200'
                  : feedback.tone === 'max'
                  ? 'bg-[#0B1021] border-[#8B5CF6]/80 text-[#E9D5FF]'
                  : 'bg-rose-950/75 border-rose-400/75 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-2.5">
          {TECH_UPGRADES.map((tech) => {
            const lv = meta.techLevels[tech.id] || 1;
            const isMax = lv >= tech.maxLevel;
            const coinCost = tech.baseCoins + (lv - 1) * tech.stepCoins;
            const stoneCost = tech.baseStones + Math.floor((lv - 1) / 2);
            const canBuy = !isMax && meta.coins >= coinCost && meta.evoStones >= stoneCost;
            const locTech = localizeTech(tech, lang);
            const techTitle = locTech.name;

            const handleTap = () => {
              if (isMax) {
                setFeedback({
                  tone: 'max',
                  text: t(lang, 'techMaxNotice', {
                    title: techTitle,
                    lv,
                    max: tech.maxLevel,
                  }),
                });
                return;
              }
              if (!canBuy) {
                const needCoins = Math.max(0, coinCost - meta.coins);
                const needStones = Math.max(0, stoneCost - meta.evoStones);
                const req = [
                  needCoins > 0 ? `${formatNumber(needCoins, lang)} ${t(lang, 'coinsUnit')}` : '',
                  needStones > 0 ? `${td(needStones, lang)} ${t(lang, 'stonesUnit')}` : '',
                ]
                  .filter(Boolean)
                  .join(' + ');
                setFeedback({
                  tone: 'warn',
                  text: t(lang, 'techNeedCurrencyNotice', { title: techTitle, req }),
                });
                return;
              }
              onUpgradeTech(tech.id);
              setFeedback({
                tone: 'ok',
                text: t(lang, 'techUpgradedNotice', { title: techTitle, lv: lv + 1 }),
              });
            };

            return (
              <div
                key={tech.id}
                className="rounded-xl bg-[#0B1021] border border-[#2A3868] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-[#FFFFFF]">
                      {techTitle}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded bg-[#141B33] border border-[#2A3868] text-[10.5px] font-mono-num font-bold"
                      style={{ color: tech.accentColor }}
                    >
                      {t(lang, 'levelShortPrefix')}{td(lv, lang)}/{td(tech.maxLevel, lang)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 font-medium">
                    {locTech.desc}
                  </p>
                  <div className="inline-block px-1.5 py-0.5 rounded bg-[#141B33] border border-[#2A3868] text-[10.5px] font-semibold mt-1" style={{ color: tech.accentColor }}>
                    {locTech.bonus}
                  </div>
                </div>

                <button
                  type="button"
                  aria-disabled={!canBuy && !isMax}
                  onClick={handleTap}
                  className={`touch-manipulation min-h-[46px] min-w-[116px] px-4 py-2 rounded-xl text-xs font-extrabold border shrink-0 active:scale-95 transition-all cursor-pointer ${
                    isMax
                      ? 'bg-[#7C3AED] hover:bg-[#6D28D9] border-[#8B5CF6]/75 text-[#FFFFFF]'
                      : canBuy
                      ? 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021]'
                      : 'bg-[#141B33] hover:bg-[#1C2647] border-[#2A3868] text-slate-300'
                  }`}
                >
                  {isMax ? (
                    t(lang, 'maxLevelReached')
                  ) : (
                    <div className="flex flex-col items-center">
                      <span>{t(lang, 'upgradeBtn')}</span>
                      <span className="font-mono-num text-[10px]">
                        {td(coinCost, lang)} 🪙 · {td(stoneCost, lang)} ✨
                      </span>
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface DailyQuestsModalProps {
  lang: Language;
  meta: MetaProgressionState;
  onClaimQuest: (questId: string) => void;
  onClose: () => void;
}

export const DailyQuestsModal: React.FC<DailyQuestsModalProps> = ({
  lang,
  meta,
  onClaimQuest,
  onClose,
}) => (
  <div
    onPointerDown={(e) => e.stopPropagation()}
    className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2.5 sm:p-5 overflow-hidden"
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(lang, 'dailyQuestsTitle')}
      className="animate-modal-in w-full max-w-lg max-h-[92dvh] flex flex-col bg-[#141B33] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
    >
      <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#2A3868] bg-[#141B33]">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-[#FFB000]" />
          <h2 className="text-lg font-extrabold text-[#FFFFFF]">{t(lang, 'dailyQuestsTitle')}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t(lang, 'close')}
          className="touch-manipulation min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-all"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">

      <div className="space-y-2.5">
        {meta.quests.map((q) => {
          const pct = Math.max(0, Math.min(100, (q.progress / Math.max(1, q.target)) * 100));
          const ready = q.progress >= q.target && !q.claimed;
          return (
            <div
              key={q.id}
              className="rounded-xl bg-[#0B1021] border border-[#2A3868] p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-[#FFFFFF] truncate">
                  {localizeQuestTitle(q, lang)}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-2 bg-[#141B33] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FFB000] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-slate-300 shrink-0">
                    {td(Math.min(q.progress, q.target), lang)}/{td(q.target, lang)}
                  </span>
                </div>
                <div className="text-[11px] font-mono-num font-bold text-[#FFB000] mt-1">
                  +{td(q.rewardCoins, lang)} 🪙 · +{td(q.rewardGems, lang)} 💎 · +{td(q.rewardStones, lang)} ✨
                </div>
              </div>

              <button
                type="button"
                disabled={!ready}
                onClick={() => onClaimQuest(q.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-extrabold border shrink-0 ${
                  q.claimed
                    ? 'bg-[#141B33] border-[#2A3868] text-emerald-400 cursor-default'
                    : ready
                    ? 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] cursor-pointer active:scale-95'
                    : 'bg-[#141B33] border-[#2A3868] text-slate-500 cursor-not-allowed'
                }`}
              >
                {q.claimed ? t(lang, 'claimedBtn') : t(lang, 'claimBtn')}
              </button>
            </div>
          );
        })}
      </div>
      </div>
    </div>
  </div>
);

interface PlayerProfileModalProps {
  lang: Language;
  profile: PlayerProfile;
  meta: MetaProgressionState;
  bestScore: number;
  unlockedLevel: number;
  onSaveName: (name: string) => void;
  onClose: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  lang,
  profile,
  meta,
  bestScore,
  unlockedLevel,
  onSaveName,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(profile.name);
  const rank = getPlayerRankTitle(meta.victories, lang);
  const activeSquad = meta.squads[meta.activeSquadIdx];
  const squadBundle = getBundleById(activeSquad.mainBundleId);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2.5 sm:p-5 overflow-hidden"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'playerProfileTitle')}
        className="animate-modal-in w-full max-w-md max-h-[92dvh] flex flex-col bg-[#141B33] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#2A3868] bg-[#141B33]">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#FFB000]" />
            <h2 className="text-lg font-extrabold text-[#FFFFFF]">{t(lang, 'playerProfileTitle')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="touch-manipulation min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">

        <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#0B1021] border border-[#FFB000]/60 mb-4">
          <div className="rounded-xl bg-[#10172E] border border-[#FFB000]/70 p-1 shrink-0 shadow-xs">
            <BundleThumbnail bundle={squadBundle} size={46} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-extrabold text-[#FFFFFF] truncate">
              {profile.name} <span className="text-xs text-slate-300 font-mono-num">#{profile.tag}</span>
            </div>
            <div className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FFB000] mt-0.5">
              <Crown className="w-3.5 h-3.5 text-[#FFB000]" />
              <span>{rank.title}</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (nameInput.trim()) onSaveName(nameInput.trim());
          }}
          className="flex gap-2 mb-4"
        >
          <input
            type="text"
            maxLength={18}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="flex-1 px-3 py-2 bg-[#0B1021] border border-[#2A3868] focus:border-[#FFB000] rounded-xl text-sm font-semibold text-[#FFFFFF] outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] font-extrabold text-xs rounded-xl cursor-pointer"
          >
            {t(lang, 'saveEdit')}
          </button>
        </form>

        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="p-3 rounded-xl bg-[#0B1021] border border-[#2A3868]">
            <div className="text-[11px] font-semibold text-slate-300">{t(lang, 'bestLabel')}</div>
            <div className="font-mono-num text-base font-extrabold text-[#FFB000]">{formatNumber(bestScore, lang)}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#0B1021] border border-[#2A3868]">
            <div className="text-[11px] font-semibold text-slate-300">{t(lang, 'reachedLabel')}</div>
            <div className="font-mono-num text-base font-extrabold text-[#DDD6FE]">{formatNumber(unlockedLevel, lang)}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#0B1021] border border-[#2A3868]">
            <div className="text-[11px] font-semibold text-slate-300">{t(lang, 'victoriesMatchesLabel')}</div>
            <div className="font-mono-num text-base font-extrabold text-emerald-400">
              {td(meta.victories, lang)} / {td(meta.matchesPlayed, lang)}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#0B1021] border border-[#2A3868]">
            <div className="text-[11px] font-semibold text-slate-300">{t(lang, 'defeated')}</div>
            <div className="font-mono-num text-base font-extrabold text-rose-400">{formatNumber(meta.totalKills, lang)}</div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

interface MenuDrawerModalProps {
  lang: Language;
  meta: MetaProgressionState;
  muted: boolean;
  musicVolume: number;
  soundVolume: number;
  touchSensitivity: number;
  onChangeMusicVolume: (v: number) => void;
  onChangeSoundVolume: (v: number) => void;
  onChangeTouchSensitivity: (v: number) => void;
  onToggleMute: () => void;
  onOpenLanguagePicker: () => void;
  onOpenOnlineLobby: () => void;
  onOpenAchievements: () => void;
  onOpenBestiary: () => void;
  onOpenBrief: () => void;
  onClaimMail: (mailId: string) => void;
  onClaimDailyGift: () => boolean;
  onRedeemCode: (code: string) => { ok: boolean; label?: string };
  onClose: () => void;
}

type MenuSubView = 'grid' | 'mail' | 'daily' | 'settings' | 'social' | 'code';

export const MenuDrawerModal: React.FC<MenuDrawerModalProps> = ({
  lang,
  meta,
  muted,
  musicVolume,
  soundVolume,
  touchSensitivity,
  onChangeMusicVolume,
  onChangeSoundVolume,
  onChangeTouchSensitivity,
  onToggleMute,
  onOpenLanguagePicker,
  onOpenOnlineLobby,
  onOpenAchievements,
  onOpenBestiary,
  onOpenBrief,
  onClaimMail,
  onClaimDailyGift,
  onRedeemCode,
  onClose,
}) => {
  const [subView, setSubView] = useState<MenuSubView>('grid');
  const [codeInput, setCodeInput] = useState('');
  const [codeFeedback, setCodeFeedback] = useState<string | null>(null);
  const [dailyStatus, setDailyStatus] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const activeLangMeta = getLanguageMeta(lang);
  const unreadMailCount = meta.mail.filter((m) => !m.claimed).length;
  const sensScale = [0.65, 0.85, 1.0, 1.3, 1.6].reduce(
    (bestIdx, val, idx, arr) => (Math.abs(val - touchSensitivity) < Math.abs(arr[bestIdx] - touchSensitivity) ? idx : bestIdx),
    2
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-2.5 sm:p-5 overflow-hidden"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'menuBtn')}
        className="animate-modal-in w-full max-w-lg max-h-[92dvh] flex flex-col bg-[#141B33] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#2A3868] bg-[#141B33]">
          <div className="flex items-center gap-2">
            {subView !== 'grid' && (
              <button
                type="button"
                onClick={() => setSubView('grid')}
                className="touch-manipulation min-h-[38px] min-w-[38px] px-2.5 py-1 rounded-lg bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-xs font-bold text-[#FFFFFF] cursor-pointer"
              >
                ←
              </button>
            )}
            <h2 className="text-lg font-extrabold text-[#FFFFFF]">{t(lang, 'menuBtn')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="touch-manipulation min-h-[44px] min-w-[44px] w-11 h-11 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] active:scale-95 border border-[#2A3868] text-[#FFFFFF] flex items-center justify-center cursor-pointer transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">

        {subView === 'grid' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOnlineLobby();
              }}
              className="p-4 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/70 flex flex-col items-center gap-2 cursor-pointer"
            >
              <Users className="w-6 h-6 text-[#FFFFFF]" />
              <span className="text-xs font-extrabold text-[#FFFFFF]">{t(lang, 'menuFriend')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('mail')}
              className="relative p-4 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] flex flex-col items-center gap-2 cursor-pointer"
            >
              {unreadMailCount > 0 && (
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-[#FFB000] text-[#0B1021] text-[10px] font-extrabold">
                  {td(unreadMailCount, lang)}
                </span>
              )}
              <Mail className="w-6 h-6 text-[#FFB000]" />
              <span className="text-xs font-extrabold text-[#FFFFFF]">{t(lang, 'menuMail')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDailyStatus(null);
                setSubView('daily');
              }}
              className="p-4 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000]/70 flex flex-col items-center gap-2 cursor-pointer transition-colors"
            >
              <Gift className="w-6 h-6 text-[#FFB000]" />
              <span className="text-xs font-extrabold text-[#FFFFFF]">{t(lang, 'menuDailyGift')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAchievements();
              }}
              className="p-4 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000]/70 flex flex-col items-center gap-2 cursor-pointer transition-colors"
            >
              <Trophy className="w-6 h-6 text-[#FFB000]" />
              <span className="text-xs font-extrabold text-[#FFFFFF]">{t(lang, 'menuAchievement')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('settings')}
              className="p-4 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000]/70 flex flex-col items-center gap-2 cursor-pointer transition-colors"
            >
              <Settings className="w-6 h-6 text-[#FFFFFF]" />
              <span className="text-xs font-extrabold text-[#FFFFFF]">{t(lang, 'menuSettings')}</span>
            </button>

            <button
              type="button"
              onClick={() => setSubView('social')}
              className="p-4 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] hover:border-[#FFB000]/70 flex flex-col items-center gap-2 cursor-pointer transition-colors"
            >
              <Share2 className="w-6 h-6 text-[#FFFFFF]" />
              <span className="text-xs font-extrabold text-[#FFFFFF]">{t(lang, 'menuSocial')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCodeFeedback(null);
                setSubView('code');
              }}
              className="p-4 rounded-xl bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] flex flex-col items-center gap-2 cursor-pointer col-span-2 sm:col-span-3"
            >
              <Ticket className="w-6 h-6 text-[#0B1021]" />
              <span className="text-xs font-extrabold text-[#0B1021]">{t(lang, 'menuCode')}</span>
            </button>
          </div>
        )}

        {subView === 'mail' && (
          <div className="space-y-2.5">
            {meta.mail.map((m) => {
              const locMail = localizeMail(m, lang);
              return (
                <div
                  key={m.id}
                  className="rounded-xl bg-[#0B1021] border border-[#2A3868] p-3.5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-[#FFFFFF]">
                      {locMail.title}
                    </span>
                    <button
                      type="button"
                      disabled={m.claimed}
                      onClick={() => onClaimMail(m.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border ${
                        m.claimed
                          ? 'bg-[#141B33] border-[#2A3868] text-emerald-400 cursor-default'
                          : 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] cursor-pointer'
                      }`}
                    >
                      {m.claimed ? t(lang, 'claimedBtn') : t(lang, 'claimBtn')}
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 font-medium">{locMail.body}</p>
                  <div className="text-[11px] font-mono-num font-bold text-[#FFB000]">
                    +{td(m.rewardCoins, lang)} 🪙 · +{td(m.rewardGems, lang)} 💎 · +{td(m.rewardStones, lang)} ✨
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {subView === 'daily' && (
          <div className="text-center space-y-4 py-3">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FFB000] border border-[#FFCA28] flex items-center justify-center">
              <Gift className="w-8 h-8 text-[#0B1021]" />
            </div>
            <div className="text-base font-extrabold text-[#FFFFFF]">
              {t(lang, 'menuDailyGift')} · #{td(meta.dailyGiftClaimedCount + 1, lang)}
            </div>
            <div className="text-xs font-mono-num font-bold text-[#FFB000]">
              +{formatNumber(1000, lang)} 🪙 · +{td(50, lang)} 💎 · +{td(5, lang)} ✨ · +{td(30, lang)} ⚡
            </div>
            {dailyStatus && <div className="text-xs font-bold text-emerald-400">{dailyStatus}</div>}
            <button
              type="button"
              onClick={() => {
                const ok = onClaimDailyGift();
                setDailyStatus(
                  ok
                    ? t(lang, 'claimedBtn') + '!'
                    : t(lang, 'alreadyClaimedToday')
                );
              }}
              className="min-h-[44px] px-7 py-2.5 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] font-extrabold rounded-xl cursor-pointer"
            >
              {t(lang, 'claimBtn')}
            </button>
          </div>
        )}

        {subView === 'settings' && (
          <div className="space-y-3" dir="ltr">
            <div>
              <div className="flex justify-between text-xs text-[#FFFFFF] mb-1">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Music className="w-3.5 h-3.5 text-[#FFB000]" />
                  <span>{t(lang, 'musicVolume')}</span>
                </span>
                <span className="font-mono-num text-[#FFB000] font-extrabold">{td(Math.round(musicVolume * 100), lang)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(musicVolume * 100)}
                onChange={(e) => onChangeMusicVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#FFB000] bg-[#0B1021] rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#FFFFFF] mb-1">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Volume2 className="w-3.5 h-3.5 text-[#DDD6FE]" />
                  <span>{t(lang, 'soundVolume')}</span>
                </span>
                <span className="font-mono-num text-[#DDD6FE] font-extrabold">{td(Math.round(soundVolume * 100), lang)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(soundVolume * 100)}
                onChange={(e) => onChangeSoundVolume(Number(e.target.value) / 100)}
                className="w-full accent-[#7C3AED] bg-[#0B1021] rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-[#FFFFFF] mb-1">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t(lang, 'sensitivityScale')}</span>
                </span>
                <span className="font-mono-num text-emerald-400 font-extrabold">{td(sensScale, lang)} / {td(4, lang)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={4}
                step={1}
                value={sensScale}
                onChange={(e) => {
                  const arr = [0.65, 0.85, 1.0, 1.3, 1.6];
                  onChangeTouchSensitivity(arr[Math.max(0, Math.min(4, Number(e.target.value)))]);
                }}
                className="w-full accent-emerald-400 bg-[#0B1021] rounded-lg cursor-pointer"
              />
            </div>

            {/* Dark Mute Beside Golden Language */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={onToggleMute}
                className="min-h-[42px] px-3 py-2 bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-xs font-extrabold text-[#FFFFFF] rounded-xl cursor-pointer"
              >
                {muted ? t(lang, 'muted') : t(lang, 'soundOn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLanguagePicker();
                }}
                className="min-h-[42px] px-3 py-2 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-xs font-extrabold text-[#0B1021] rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#0B1021]" />
                <span className="truncate">{activeLangMeta.nativeName}</span>
              </button>
            </div>
          </div>
        )}

        {subView === 'social' && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBestiary();
              }}
              className="w-full p-3.5 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] flex items-center gap-3 text-left cursor-pointer"
            >
              <BookOpen className="w-5 h-5 text-[#FFB000] shrink-0" />
              <span className="text-sm font-extrabold text-[#FFFFFF]">{t(lang, 'bestiary')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenBrief();
              }}
              className="w-full p-3.5 rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] flex items-center gap-3 text-left cursor-pointer"
            >
              <FileText className="w-5 h-5 text-[#DDD6FE] shrink-0" />
              <span className="text-sm font-extrabold text-[#FFFFFF]">{t(lang, 'guideAndTips')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(window.location.href).catch(() => {});
                setCopiedInvite(true);
                window.setTimeout(() => setCopiedInvite(false), 2000);
              }}
              className="w-full p-3.5 rounded-xl bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-3 text-sm font-extrabold text-[#0B1021]">
                <Swords className="w-5 h-5 text-[#0B1021] shrink-0" />
                <span>{t(lang, 'copyInviteLink')}</span>
              </span>
              {copiedInvite && <Check className="w-4 h-4 text-[#0B1021]" />}
            </button>
          </div>
        )}

        {subView === 'code' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = onRedeemCode(codeInput);
                if (res.ok) {
                  setCodeFeedback(t(lang, 'rewardClaimedMsg', { label: res.label ?? '' }));
                  setCodeInput('');
                } else {
                  setCodeFeedback(t(lang, 'invalidRedeemCode'));
                }
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder={t(lang, 'redeemCodePlaceholder')}
                className="flex-1 px-3 py-2.5 bg-[#0B1021] border border-[#2A3868] focus:border-[#FFB000] rounded-xl text-sm font-mono-num font-bold text-[#FFFFFF] placeholder:text-slate-400 outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] text-[#0B1021] font-extrabold text-xs rounded-xl cursor-pointer"
              >
                {t(lang, 'redeemBtn')}
              </button>
            </form>
            {codeFeedback && (
              <div className="text-xs font-bold text-[#FFB000]">{codeFeedback}</div>
            )}
            <div className="p-3 rounded-xl bg-[#0B1021] border border-[#2A3868]">
              <div className="text-[11px] font-bold text-slate-300 mb-1.5">{t(lang, 'activeCodesLabel')}</div>
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(REDEEM_CODES).map((c) => {
                  const used = meta.redeemedCodes.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={used}
                      onClick={() => setCodeInput(c)}
                      className={`px-2 py-1 rounded text-[11px] font-mono-num font-bold ${
                        used
                          ? 'bg-[#141B33] text-slate-500 line-through'
                          : 'bg-[#7C3AED] text-[#FFFFFF] border border-[#8B5CF6]/75 cursor-pointer'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
