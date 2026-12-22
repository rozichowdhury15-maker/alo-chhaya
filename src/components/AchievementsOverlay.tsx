import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  Lock,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Timer,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENTS,
  AchievementId,
  AchievementSaveState,
  getAchievementProgress,
} from '../game/achievements';
import { localizeAchievement } from '../game/gameDataI18n';
import { t, td } from '../game/languages';
import { Language } from '../game/types';

interface AchievementsOverlayProps {
  lang: Language;
  state: AchievementSaveState;
  discoveredBestiaryCount: number;
  onClose: () => void;
  onReset: () => void;
}

type FilterTab = 'all' | 'unlocked' | 'locked';

const AchievementIcon: React.FC<{ id: AchievementId; unlocked: boolean }> = ({
  id,
  unlocked,
}) => {
  const colorMap: Record<AchievementId, string> = {
    first_spark: '#FBBF24',
    perfect_clear: '#34D399',
    quick_finisher: '#38BDF8',
    bestiary_completionist: '#A78BFA',
    combo_15: '#FB923C',
    shield_defender: '#60A5FA',
    flame_keeper: '#F87171',
    boss_vanquisher: '#C084FC',
  };
  const color = unlocked ? colorMap[id] : '#64748B';
  const props = { className: 'w-5 h-5 shrink-0', style: { color } };

  switch (id) {
    case 'first_spark':
      return <Sparkles {...props} />;
    case 'perfect_clear':
      return <Award {...props} />;
    case 'quick_finisher':
      return <Timer {...props} />;
    case 'bestiary_completionist':
      return <BookOpen {...props} />;
    case 'combo_15':
      return <Zap {...props} />;
    case 'shield_defender':
      return <Shield {...props} />;
    case 'flame_keeper':
      return <Flame {...props} />;
    case 'boss_vanquisher':
      return <Skull {...props} />;
  }
};

export const AchievementsOverlay: React.FC<AchievementsOverlayProps> = ({
  lang,
  state,
  discoveredBestiaryCount,
  onClose,
  onReset,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');

  const unlockedCount = ACHIEVEMENTS.filter((a) => Boolean(state.unlocked[a.id])).length;
  const totalCount = ACHIEVEMENTS.length;
  const pct = Math.round((unlockedCount / totalCount) * 100);

  const visibleAchievements = ACHIEVEMENTS.filter((item) => {
    const isUnlocked = Boolean(state.unlocked[item.id]);
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'locked') return !isUnlocked;
    return true;
  });

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B1021]/80 backdrop-blur-xs p-4 sm:p-6"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(lang, 'achievements')}
        className="animate-modal-in w-full max-w-3xl max-h-[88vh] flex flex-col bg-[#0B1021] border-2 border-[#2A3868] rounded-2xl shadow-2xl overflow-hidden text-[#FFFFFF]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#2A3868] bg-[#141B33]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#FFB000] border border-[#FFCA28] flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5 text-[#0B1021]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#FFFFFF] truncate">
                {t(lang, 'achievements')}
              </h2>
              <p className="text-xs font-semibold text-slate-300 font-mono-num">
                {t(lang, 'unlockedProgress', {
                  count: td(unlockedCount, lang),
                  total: td(totalCount, lang),
                  pct: td(pct, lang),
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onReset}
              className="touch-manipulation min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-[#0B1021] bg-[#FFB000] hover:bg-[#FFC425] border border-[#FFCA28] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t(lang, 'reset')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={t(lang, 'close')}
              className="touch-manipulation min-h-[44px] min-w-[44px] w-10 h-10 flex items-center justify-center rounded-lg bg-[#0B1021] hover:bg-[#1C2647] border border-[#2A3868] text-[#FFFFFF] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Summary Metrics & Filter Controls */}
        <div className="px-6 py-3.5 border-b border-[#2A3868] flex flex-wrap items-center justify-between gap-3 bg-[#141B33]/80">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-slate-200 font-mono-num">
            <span>
              {t(lang, 'perfectClears', { n: td(state.stats.perfectClears, lang) })}
            </span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span>
              {t(lang, 'fastest', {
                s:
                  state.stats.fastestClearSec !== null
                    ? `${td(state.stats.fastestClearSec, lang)}${t(lang, 'secUnit')}`
                    : '—',
              })}
            </span>
            <span aria-hidden="true" className="text-slate-500">
              ·
            </span>
            <span>
              {t(lang, 'bestCombo')}: {td(state.stats.bestCombo, lang)}×
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0B1021] border border-[#2A3868] rounded-lg">
            {(['all', 'unlocked', 'locked'] as FilterTab[]).map((tab) => {
              const active = filter === tab;
              const label =
                tab === 'all'
                  ? t(lang, 'allTab')
                  : tab === 'unlocked'
                  ? t(lang, 'unlockedTab')
                  : t(lang, 'lockedTab');
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`touch-manipulation min-h-[34px] px-3 py-1 text-xs font-extrabold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FFB000] text-[#0B1021] border border-[#FFCA28]'
                      : 'text-slate-300 hover:text-[#FFFFFF]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Achievement Cards Grid */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#0B1021]">
          {visibleAchievements.length === 0 ? (
            <div className="py-12 text-center text-sm font-medium text-slate-400">
              {filter === 'unlocked'
                ? t(lang, 'noAchievementsYet')
                : t(lang, 'allAchievementsDone')}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {visibleAchievements.map((item) => {
                const unlockedAt = state.unlocked[item.id];
                const isUnlocked = Boolean(unlockedAt);
                const progress = getAchievementProgress(item, state, discoveredBestiaryCount);
                const progressPct = item.target
                  ? Math.max(0, Math.min(100, Math.round((progress / item.target) * 100)))
                  : isUnlocked
                  ? 100
                  : 0;

                const loc = localizeAchievement(item, lang);

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl p-4 border transition-colors ${
                      isUnlocked
                        ? 'bg-[#141B33] border-[#FFB000]/80'
                        : 'bg-[#141B33]/60 border-[#2A3868]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-xs ${
                          isUnlocked
                            ? 'bg-[#10172E] border-[#FFB000]'
                            : 'bg-[#0B1021] border-[#2A3868]'
                        }`}
                      >
                        <AchievementIcon id={item.id} unlocked={isUnlocked} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-300 mb-0.5">
                          <span>{loc.category}</span>
                          <span className="inline-flex items-center gap-1 font-extrabold">
                            {isUnlocked ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">
                                  {t(lang, 'unlocked')}
                                </span>
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3 text-slate-400" />
                                <span className="text-slate-400">
                                  {t(lang, 'locked')}
                                </span>
                              </>
                            )}
                          </span>
                        </div>

                        <h3
                          className={`text-sm font-extrabold leading-snug ${
                            isUnlocked ? 'text-[#FFFFFF]' : 'text-slate-200'
                          }`}
                        >
                          {loc.title}
                        </h3>

                        <p className="text-xs font-medium text-slate-300 mt-1 leading-relaxed">
                          {loc.desc}
                        </p>

                        {item.target && (
                          <div className="mt-2.5">
                            <div className="flex items-center justify-between text-[11px] font-bold font-mono-num text-slate-300 mb-1">
                              <span>{t(lang, 'progress')}</span>
                              <span>
                                {td(progress, lang)}/{td(item.target, lang)}
                              </span>
                            </div>
                            <div className="w-full h-2 bg-[#0B1021] border border-white/10 rounded-full overflow-hidden">
                              <div
                                className="h-full transition-transform duration-200 origin-left"
                                style={{
                                  width: '100%',
                                  transform: `scaleX(${progressPct / 100})`,
                                  backgroundColor: isUnlocked ? item.accentColor : '#64748B',
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface AchievementToastProps {
  id: AchievementId;
  lang: Language;
  onDismiss: () => void;
}

export const AchievementToast: React.FC<AchievementToastProps> = ({ id, lang, onDismiss }) => {
  const def = ACHIEVEMENTS.find((a) => a.id === id);
  if (!def) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 sm:top-6 z-40 flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        onPointerDown={(e) => e.stopPropagation()}
        className="pointer-events-auto animate-modal-in flex items-center gap-3 bg-[#141B33] border-2 border-[#FFB000] rounded-xl px-4 py-3 shadow-2xl max-w-sm w-full text-[#FFFFFF]"
      >
        <div className="w-9 h-9 rounded-xl bg-[#10172E] border border-[#FFB000] flex items-center justify-center shrink-0 shadow-xs">
          <AchievementIcon id={def.id} unlocked={true} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-extrabold text-[#FFB000]">
            {t(lang, 'achievementUnlockedToast')}
          </div>
          <div className="text-sm font-extrabold text-[#FFFFFF] truncate">
            {localizeAchievement(def, lang).title}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={t(lang, 'close')}
          className="touch-manipulation min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[#0B1021] border border-[#2A3868] text-[#FFFFFF] hover:bg-[#1C2647] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
