import { BESTIARY_ORDER } from './bestiary';
import { toBnDigits } from './format';

export type AchievementId =
  | 'first_spark'
  | 'perfect_clear'
  | 'quick_finisher'
  | 'bestiary_completionist'
  | 'combo_15'
  | 'shield_defender'
  | 'flame_keeper'
  | 'boss_vanquisher';

export interface AchievementDefinition {
  id: AchievementId;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  categoryBn: string;
  categoryEn: string;
  target?: number;
  accentColor: string;
}

export interface AchievementStats {
  levelsCleared: number;
  perfectClears: number;
  fastestClearSec: number | null;
  braziersLit: number;
  guardBlocks: number;
  bossesDefeated: number;
  bestCombo: number;
}

export interface AchievementSaveState {
  unlocked: Partial<Record<AchievementId, string>>;
  stats: AchievementStats;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_spark',
    titleBn: 'প্রথম আলো',
    titleEn: 'First Light',
    descBn: 'যেকোনো ১টি লেভেল সম্পূর্ণ করুন।',
    descEn: 'Clear your first level.',
    categoryBn: 'অভিযান',
    categoryEn: 'Progress',
    accentColor: '#F59E0B',
  },
  {
    id: 'perfect_clear',
    titleBn: 'নিখুঁত জয়',
    titleEn: 'Perfect Clear',
    descBn: 'কোনো ক্ষতি ছাড়াই একটি লেভেল জিতুন।',
    descEn: 'Complete any level without taking health damage.',
    categoryBn: 'দক্ষতা',
    categoryEn: 'Mastery',
    accentColor: '#34D399',
  },
  {
    id: 'quick_finisher',
    titleBn: 'দ্রুত জয়ী',
    titleEn: 'Quick Finisher',
    descBn: '৪৫ সেকেন্ড বা তার কম সময়ে একটি লেভেল শেষ করুন।',
    descEn: 'Clear any level in 45 seconds or less.',
    categoryBn: 'গতি',
    categoryEn: 'Speed',
    accentColor: '#38BDF8',
  },
  {
    id: 'bestiary_completionist',
    titleBn: 'শত্রু-জ্ঞানী',
    titleEn: 'Bestiary Completionist',
    descBn: `শত্রু তালিকার সব ${toBnDigits(BESTIARY_ORDER.length)}টি ছায়া-শত্রুর তথ্য জেনে নিন।`,
    descEn: `Discover all ${BESTIARY_ORDER.length} enemy types in the Bestiary.`,
    categoryBn: 'সংগ্রহ',
    categoryEn: 'Collection',
    target: BESTIARY_ORDER.length,
    accentColor: '#A855F7',
  },
  {
    id: 'combo_15',
    titleBn: 'টানা আঘাত',
    titleEn: 'Combo Master',
    descBn: 'একটানা ১৫ বার বা তার বেশি কম্বো গড়ে তুলুন।',
    descEn: 'Reach a 15x combo streak in combat.',
    categoryBn: 'যুদ্ধ',
    categoryEn: 'Combat',
    target: 15,
    accentColor: '#FB923C',
  },
  {
    id: 'shield_defender',
    titleBn: 'অটল কবচ',
    titleEn: 'Iron Defender',
    descBn: 'ঢাল বা লণ্ঠন দিয়ে মোট ৫টি আক্রমণ প্রতিহত করুন।',
    descEn: 'Block or deflect 5 enemy attacks with Shield or Strike.',
    categoryBn: 'সুরক্ষা',
    categoryEn: 'Defense',
    target: 5,
    accentColor: '#7DD3FC',
  },
  {
    id: 'flame_keeper',
    titleBn: 'দীপ-প্রহরী',
    titleEn: 'Flame Keeper',
    descBn: 'মোট ২৫টি পবিত্র দীপ-স্তম্ভ প্রজ্বলিত করুন।',
    descEn: 'Ignite 25 sacred braziers across your runs.',
    categoryBn: 'অভিযান',
    categoryEn: 'Progress',
    target: 25,
    accentColor: '#FDE047',
  },
  {
    id: 'boss_vanquisher',
    titleBn: 'মহা-অসুর বিজয়ী',
    titleEn: 'Mega Boss Slayer',
    descBn: 'যেকোনো একটি মহা-অসুর বা বসকে পরাজিত করুন।',
    descEn: 'Defeat a Mega Boss in combat.',
    categoryBn: 'যুদ্ধ',
    categoryEn: 'Combat',
    accentColor: '#FB7185',
  },
];

export const DEFAULT_ACHIEVEMENT_STATE: AchievementSaveState = {
  unlocked: {},
  stats: {
    levelsCleared: 0,
    perfectClears: 0,
    fastestClearSec: null,
    braziersLit: 0,
    guardBlocks: 0,
    bossesDefeated: 0,
    bestCombo: 0,
  },
};

export function getAchievementProgress(
  def: AchievementDefinition,
  state: AchievementSaveState,
  discoveredBestiaryCount: number
): number {
  if (!def.target) return state.unlocked[def.id] ? 1 : 0;
  switch (def.id) {
    case 'bestiary_completionist':
      return Math.min(def.target, discoveredBestiaryCount);
    case 'combo_15':
      return Math.min(def.target, state.stats.bestCombo);
    case 'shield_defender':
      return Math.min(def.target, state.stats.guardBlocks);
    case 'flame_keeper':
      return Math.min(def.target, state.stats.braziersLit);
    default:
      return 0;
  }
}
