import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Crown, Flame, Lock, Play, Unlock, X } from 'lucide-react';
import { formatNumber, parseLocalizedInt, toBnDigits } from '../game/format';
import { localizeTierName, t, td } from '../game/languages';
import { getDangerTierInfo, MAX_LEVEL } from '../game/levels';
import { Language } from '../game/types';

interface LevelSelectModalProps {
  lang: Language;
  currentLevel: number;
  unlockedLevel: number;
  onSelectLevel: (level: number) => void;
  onClose: () => void;
}

const PAGE_SIZE = 100;

const UNLOCKED_TIER_MILESTONE_LEVELS = [100001, 200001, 300001, 400001];

export const LevelSelectModal: React.FC<LevelSelectModalProps> = ({
  lang,
  currentLevel,
  unlockedLevel,
  onSelectLevel,
  onClose,
}) => {
  const totalPages = Math.ceil(MAX_LEVEL / PAGE_SIZE);
  const initialPage = Math.max(1, Math.min(totalPages, Math.ceil(currentLevel / PAGE_SIZE)));

  const [page, setPage] = useState<number>(initialPage);
  const [inputVal, setInputVal] = useState<string>(
    lang === 'bn' ? toBnDigits(currentLevel) : String(currentLevel)
  );
  const [lockedNoticeLevel, setLockedNoticeLevel] = useState<number | null>(null);

  useEffect(() => {
    setInputVal(lang === 'bn' ? toBnDigits(currentLevel) : String(currentLevel));
    setPage(Math.max(1, Math.min(totalPages, Math.ceil(currentLevel / PAGE_SIZE))));
  }, [currentLevel, lang, totalPages]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const startLevel = (page - 1) * PAGE_SIZE + 1;
  const endLevel = Math.min(MAX_LEVEL, page * PAGE_SIZE);

  const levelsOnPage = useMemo(() => {
    const list: number[] = [];
    for (let l = startLevel; l <= endLevel; l++) {
      list.push(l);
    }
    return list;
  }, [startLevel, endLevel]);

  const parsedInput = useMemo(() => parseLocalizedInt(inputVal), [inputVal]);
  const isInputValid = Number.isFinite(parsedInput) && parsedInput >= 1 && parsedInput <= MAX_LEVEL;
  const isInputLocked = isInputValid && parsedInput > unlockedLevel;
  const canJump = isInputValid && parsedInput <= unlockedLevel;

  const previewTier = useMemo(
    () => getDangerTierInfo(isInputValid ? parsedInput : currentLevel),
    [isInputValid, parsedInput, currentLevel]
  );
  const pageTier = useMemo(() => getDangerTierInfo(startLevel), [startLevel]);

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canJump) {
      if (isInputLocked) {
        setLockedNoticeLevel(parsedInput);
      }
      return;
    }
    setLockedNoticeLevel(null);
    setPage(Math.max(1, Math.min(totalPages, Math.ceil(parsedInput / PAGE_SIZE))));
    onSelectLevel(parsedInput);
  };

  const latestUnlockedPage = Math.max(1, Math.ceil(unlockedLevel / PAGE_SIZE));

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-1.5 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'levelSelect')}
        className="animate-modal-in w-full max-w-5xl h-[92dvh] sm:h-[90dvh] max-h-[95dvh] min-w-0 flex flex-col bg-[#0B1021] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        {/* Compact Fixed Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 sm:px-6 py-2.5 sm:py-3.5 border-b border-[#2A3868] bg-[#141B33] min-w-0">
          <div className="min-w-0 flex-1">
            <h2 className="text-base sm:text-xl font-extrabold text-[#FFFFFF] tracking-tight truncate">
              {t(lang, 'levelSelect')}
            </h2>
            <p className="text-[11px] sm:text-sm font-bold text-emerald-400 font-mono-num mt-0.5 leading-snug truncate">
              {t(lang, 'currentUnlockedStatus', {
                current: formatNumber(currentLevel, lang),
                unlocked: formatNumber(unlockedLevel, lang),
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="touch-manipulation min-h-[40px] min-w-[40px] sm:min-h-[44px] sm:min-w-[44px] w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Fixed Range Switcher Bar (Always 100% Inside Modal Width) */}
        <div className="shrink-0 px-3 sm:px-6 py-2 sm:py-3 border-b border-[#2A3868] bg-[#141B33]/80 space-y-2 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl bg-[#0B1021] border border-[#FFB000]/60 text-xs sm:text-sm font-mono-num font-extrabold text-[#FFB000] min-w-0 max-w-full truncate">
              {t(lang, 'pageRange', {
                page: formatNumber(page, lang),
                start: formatNumber(startLevel, lang),
                end: formatNumber(endLevel, lang),
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span
                className="text-[11px] sm:text-xs font-extrabold px-2.5 py-1 rounded-lg border max-w-full truncate"
                style={{
                  color: pageTier.color,
                  backgroundColor: '#0B1021',
                  borderColor: pageTier.borderColor,
                }}
              >
                {t(lang, 'tierLabel')} {td(pageTier.tier, lang)}:{' '}
                {localizeTierName(lang, pageTier.tier, pageTier.nameEn, pageTier.nameBn)}
              </span>

              {page !== latestUnlockedPage && (
                <button
                  type="button"
                  onClick={() => {
                    setLockedNoticeLevel(null);
                    setPage(latestUnlockedPage);
                  }}
                  className="touch-manipulation active:scale-95 min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 text-xs font-extrabold text-[#FFFFFF] bg-[#7C3AED] hover:bg-[#6D28D9] border border-[#8B5CF6]/75 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t(lang, 'unlockedPage')}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 w-full min-w-0">
            <button
              type="button"
              onClick={() => {
                setLockedNoticeLevel(null);
                setPage((p) => Math.max(1, p - 1));
              }}
              disabled={page <= 1}
              aria-label={t(lang, 'previousPage')}
              className={`touch-manipulation min-h-[42px] sm:min-h-[44px] w-full min-w-0 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border text-xs sm:text-sm font-extrabold transition-all cursor-pointer active:scale-95 ${
                page <= 1
                  ? 'bg-[#0B1021] border-[#1E294D] text-slate-500 cursor-not-allowed active:scale-100'
                  : 'bg-[#0B1021] hover:bg-[#1C2647] border-[#2A3868] text-[#FFFFFF] shadow-sm'
              }`}
            >
              <ChevronLeft className="w-4 h-4 shrink-0 stroke-[2.75]" />
              <span className="truncate">{t(lang, 'previousPage')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLockedNoticeLevel(null);
                setPage((p) => Math.min(totalPages, p + 1));
              }}
              disabled={page >= totalPages}
              aria-label={t(lang, 'nextPage')}
              className={`touch-manipulation min-h-[42px] sm:min-h-[44px] w-full min-w-0 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border text-xs sm:text-sm font-extrabold transition-all cursor-pointer active:scale-95 ${
                page >= totalPages
                  ? 'bg-[#0B1021] border-[#1E294D] text-slate-500 cursor-not-allowed active:scale-100'
                  : 'bg-[#FFB000] hover:bg-[#FFC425] border-[#FFCA28] text-[#0B1021] shadow-sm'
              }`}
            >
              <span className="truncate">{t(lang, 'nextPage')}</span>
              <ChevronRight className="w-4 h-4 shrink-0 stroke-[2.75]" />
            </button>
          </div>
        </div>

        {/* Spacious Scrollable Body: Quick Jump + Legend + 100 Level Tiles Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-3 sm:px-6 pt-3 pb-10 space-y-3 bg-[#0B1021]">
          {/* Compact Direct Jump & Quick Jump Bar */}
          <div className="p-2.5 sm:p-3.5 rounded-xl bg-[#141B33] border border-[#2A3868] space-y-2 min-w-0">
            <p className="text-[11px] sm:text-xs font-bold text-[#FFB000] leading-snug">
              {t(lang, 'levelSelectHint')}
            </p>

            <form onSubmit={handleJumpSubmit} className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0">
                <label
                  htmlFor="level-jump-input"
                  className="text-xs sm:text-sm font-extrabold text-[#FFFFFF] leading-snug min-w-0"
                >
                  {unlockedLevel > 1
                    ? t(lang, 'goToUnlockedRange', { unlocked: formatNumber(unlockedLevel, lang) })
                    : t(lang, 'unlockedLevel1Only')}
                </label>
                <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
                  <input
                    id="level-jump-input"
                    type="text"
                    inputMode="numeric"
                    value={inputVal}
                    placeholder={td(1, lang)}
                    onChange={(e) => setInputVal(e.target.value)}
                    className="flex-1 min-w-0 sm:flex-initial sm:w-36 min-h-[42px] px-3 py-1.5 bg-[#0B1021] border border-[#2A3868] focus:border-[#FFB000] rounded-xl text-base font-extrabold font-mono-num text-[#FFFFFF] placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!canJump}
                    className="touch-manipulation min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-1.5 bg-[#FFB000] hover:bg-[#FFC425] active:scale-95 border border-[#FFCA28] text-[#0B1021] text-sm font-extrabold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm disabled:bg-[#0B1021] disabled:text-slate-500 disabled:border-[#2A3868] disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100"
                  >
                    {isInputLocked ? (
                      <Lock className="w-4 h-4 shrink-0" />
                    ) : (
                      <Play className="w-4 h-4 fill-current shrink-0" />
                    )}
                    <span>{t(lang, 'goBtn')}</span>
                  </button>
                </div>
              </div>

              <div
                className="inline-flex items-center self-start sm:self-auto gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-extrabold shrink-0 max-w-full"
                style={{
                  color: previewTier.color,
                  backgroundColor: '#0B1021',
                  borderColor: previewTier.borderColor,
                }}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {t(lang, 'tierLabel')} {td(previewTier.tier, lang)}:{' '}
                  {localizeTierName(lang, previewTier.tier, previewTier.nameEn, previewTier.nameBn)}
                </span>
              </div>
            </form>

            {/* Quick Jump Buttons */}
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => onSelectLevel(1)}
                className="touch-manipulation min-h-[36px] px-2.5 py-1 text-xs font-extrabold text-[#FFFFFF] bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t(lang, 'levelN', { n: formatNumber(1, lang) })}
              </button>
              {unlockedLevel > 1 && (
                <button
                  type="button"
                  onClick={() => onSelectLevel(unlockedLevel)}
                  className="touch-manipulation min-h-[36px] px-2.5 py-1 text-xs font-mono-num font-extrabold text-[#0B1021] bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] rounded-xl whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1"
                >
                  <Unlock className="w-3.5 h-3.5 text-[#0B1021] shrink-0" />
                  <span>{t(lang, 'latestUnlocked', { n: formatNumber(unlockedLevel, lang) })}</span>
                </button>
              )}
              {UNLOCKED_TIER_MILESTONE_LEVELS.filter((lvl) => lvl <= unlockedLevel).map((lvl) => {
                const info = getDangerTierInfo(lvl);
                const tName = localizeTierName(lang, info.tier, info.nameEn, info.nameBn);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onSelectLevel(lvl)}
                    style={{ borderColor: info.borderColor }}
                    className="touch-manipulation min-h-[36px] px-2.5 py-1 text-xs font-extrabold rounded-xl bg-[#0B1021] hover:bg-[#1C2647] border transition-all active:scale-95 max-w-full truncate cursor-pointer"
                  >
                    <span style={{ color: info.color }}>
                      {t(lang, 'tierLabel')} {td(info.tier, lang)}: {tName} ({formatNumber(lvl, lang)})
                    </span>
                  </button>
                );
              })}
            </div>

            {isInputLocked && (
              <p className="text-xs text-rose-400 font-extrabold inline-flex items-center gap-1.5" role="alert">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {t(lang, 'levelLockedAlert', {
                    target: formatNumber(parsedInput, lang),
                    unlocked: formatNumber(unlockedLevel, lang),
                  })}
                </span>
              </p>
            )}
          </div>

          {/* High-Contrast Status Legend */}
          <div className="px-2.5 py-2 rounded-xl bg-[#141B33] border border-[#2A3868] flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] sm:text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5 text-[#FFB000]">
              <span className="w-3.5 h-3.5 rounded bg-[#FFB000] border border-[#FFCA28] inline-block shrink-0" />
              <span>{t(lang, 'levelN', { n: formatNumber(currentLevel, lang) })}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <Unlock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{t(lang, 'latestUnlocked', { n: formatNumber(unlockedLevel, lang) })}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#FFFFFF]">
              <span className="w-3.5 h-3.5 rounded bg-[#141B33] border border-[#2A3868] inline-block shrink-0" />
              <span>{t(lang, 'unlocked')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>{t(lang, 'locked')}</span>
            </span>
          </div>

          {/* 100 Level Tiles Grid */}
          {lockedNoticeLevel !== null && (
            <div
              role="alert"
              className="px-3 py-2 rounded-xl bg-[#141B33] border border-rose-500/70 text-xs font-extrabold text-rose-300 flex items-center justify-between gap-2"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>
                  {t(lang, 'levelLockedAlert', {
                    target: formatNumber(lockedNoticeLevel, lang),
                    unlocked: formatNumber(unlockedLevel, lang),
                  })}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setLockedNoticeLevel(null)}
                aria-label={t(lang, 'close')}
                className="touch-manipulation shrink-0 min-h-[28px] min-w-[28px] flex items-center justify-center rounded-md bg-[#0B1021] border border-[#2A3868] text-[#FFFFFF] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="grid grid-cols-4 sm:grid-cols-8 md:grid-cols-10 gap-2 sm:gap-2.5 min-w-0">
            {levelsOnPage.map((lvl) => {
              const isUnlocked = lvl <= unlockedLevel;
              const isCurrent = lvl === currentLevel;
              const isLatestUnlocked = lvl === unlockedLevel && !isCurrent;
              const isBoss = lvl % 10 === 0;
              const numSizeClass =
                lvl >= 100000
                  ? 'text-[11px] sm:text-xs'
                  : lvl >= 1000
                  ? 'text-sm sm:text-base'
                  : 'text-base sm:text-lg';

              return (
                <button
                  key={lvl}
                  type="button"
                  aria-disabled={!isUnlocked}
                  onClick={() => {
                    if (isUnlocked) {
                      setLockedNoticeLevel(null);
                      onSelectLevel(lvl);
                    } else {
                      setLockedNoticeLevel(lvl);
                    }
                  }}
                  title={
                    isUnlocked
                      ? t(lang, 'playLevel', { level: formatNumber(lvl, lang) })
                      : t(lang, 'locked')
                  }
                  className={`touch-manipulation relative w-full min-w-0 overflow-hidden min-h-[58px] sm:min-h-[62px] px-1 py-2 flex flex-col items-center justify-center gap-1 rounded-xl font-mono-num font-black leading-none transition-all active:scale-95 ${numSizeClass} ${
                    isCurrent
                      ? 'bg-[#FFB000] text-[#0B1021] border-2 border-[#FFCA28] shadow-md ring-2 ring-[#FFB000]/50 cursor-pointer'
                      : isLatestUnlocked
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-[#FFFFFF] border-2 border-emerald-400 shadow-sm cursor-pointer'
                      : isUnlocked
                      ? isBoss
                        ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-[#FFFFFF] border border-[#8B5CF6]/75 shadow-sm cursor-pointer'
                        : 'bg-[#141B33] hover:bg-[#1C2647] text-[#FFFFFF] border border-[#2A3868] shadow-xs cursor-pointer'
                      : 'bg-[#0B1021] text-slate-400 border border-[#1E294D] hover:border-rose-500/50 cursor-pointer'
                  }`}
                >
                  <span className="tabular-nums tracking-normal max-w-full truncate">
                    {formatNumber(lvl, lang)}
                  </span>
                  {!isUnlocked ? (
                    <Lock className="w-3.5 h-3.5 text-rose-400/80 shrink-0" />
                  ) : isBoss ? (
                    <Crown
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isCurrent ? 'text-[#0B1021]' : 'text-[#FFB000]'
                      }`}
                    />
                  ) : isCurrent ? (
                    <Play className="w-3.5 h-3.5 fill-[#0B1021] text-[#0B1021] shrink-0" />
                  ) : isLatestUnlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
                  ) : (
                    <Unlock className="w-3 h-3 text-emerald-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
