import { getBundleById, getBundlePowerTier, CHARACTER_BUNDLES } from './bundles';
import { toBnDigits } from './format';
import { localizeRankTitle } from './gameDataI18n';
import {
  DailyQuest,
  MailMessage,
  MetaProgressionState,
  RewardItem,
  SquadSlot,
  StageVariant,
  TechUpgradeId,
  WingmanDrone,
} from './types';

export const META_STORAGE_KEY = 'alo_chhaya_meta_v1';

export const WINGMAN_DRONES: WingmanDrone[] = [
  {
    id: 'drone_pulse',
    nameEn: 'Aegis Pulse',
    nameBn: 'এজিস পালস ড্রোন',
    roleEn: 'Rapid Piercing Bolts',
    roleBn: 'দ্রুত ভেদী এনার্জি বোল্ট',
    bodyColor: '#38BDF8',
    glowColor: '#BAE6FD',
    projectileColor: '#7DD3FC',
    fireInterval: 0.44,
    damageBase: 14,
    powerScore: 185,
    shape: 'blade',
    projectileStyle: 'pierce_bolt',
  },
  {
    id: 'drone_blaze',
    nameEn: 'Solar Flare',
    nameBn: 'সোলার ফ্লেয়ার ড্রোন',
    roleEn: 'Heavy Comet Ember',
    roleBn: 'ভারী ধূমকেতু ফায়ার শট',
    bodyColor: '#F59E0B',
    glowColor: '#FDE68A',
    projectileColor: '#FBBF24',
    fireInterval: 0.56,
    damageBase: 20,
    powerScore: 230,
    shape: 'cannon',
    projectileStyle: 'solar_comet',
  },
  {
    id: 'drone_cryo',
    nameEn: 'Cryo Shard',
    nameBn: 'ক্রায়ো শার্ড ড্রোন',
    roleEn: 'Seeker Ice Darts',
    roleBn: 'লক্ষ্যভেদী বরফ ডার্ট',
    bodyColor: '#22D3EE',
    glowColor: '#A5F3FC',
    projectileColor: '#67E8F9',
    fireInterval: 0.48,
    damageBase: 16,
    powerScore: 208,
    shape: 'prism',
    projectileStyle: 'seeker_dart',
  },
  {
    id: 'drone_crimson',
    nameEn: 'Valkyrie Spike',
    nameBn: 'ভ্যালকিরি স্পাইক',
    roleEn: 'Crescent Blade Strike',
    roleBn: 'বক্র ব্লেড উচ্চ-ক্ষতি শট',
    bodyColor: '#F43F5E',
    glowColor: '#FECDD3',
    projectileColor: '#FB7185',
    fireInterval: 0.52,
    damageBase: 22,
    powerScore: 250,
    shape: 'blade',
    projectileStyle: 'crescent_blade',
  },
  {
    id: 'drone_emerald',
    nameEn: 'Lotus Bit',
    nameBn: 'পদ্ম বিট ড্রোন',
    roleEn: 'Balanced Energy Orb',
    roleBn: 'সুষম এনার্জি অর্ব শট',
    bodyColor: '#10B981',
    glowColor: '#A7F3D0',
    projectileColor: '#34D399',
    fireInterval: 0.42,
    damageBase: 15,
    powerScore: 215,
    shape: 'orbiter',
    projectileStyle: 'orb',
  },
  {
    id: 'drone_void',
    nameEn: 'Abyssal Fang',
    nameBn: 'অতল ফ্যাং ড্রোন',
    roleEn: 'Vortex Shadow Star',
    roleBn: 'ঘূর্ণি ছায়া-তারকা আক্রমণ',
    bodyColor: '#A855F7',
    glowColor: '#E9D5FF',
    projectileColor: '#C084FC',
    fireInterval: 0.46,
    damageBase: 19,
    powerScore: 260,
    shape: 'prism',
    projectileStyle: 'vortex_star',
  },
  {
    id: 'drone_storm',
    nameEn: 'Tempest Arc',
    nameBn: 'টেম্পেস্ট আর্ক ড্রোন',
    roleEn: 'Thunder Spark Bolt',
    roleBn: 'বিদ্যুৎ বেগের স্পার্ক শট',
    bodyColor: '#6366F1',
    glowColor: '#C7D2FE',
    projectileColor: '#818CF8',
    fireInterval: 0.36,
    damageBase: 18,
    powerScore: 275,
    shape: 'blade',
    projectileStyle: 'tempest_spark',
  },
  {
    id: 'drone_nova',
    nameEn: 'Starfire Core',
    nameBn: 'স্টারফায়ার কোর',
    roleEn: 'Supernova Shock Salvo',
    roleBn: 'সুপারনোভা শক-অর্ব বিস্ফোরণ',
    bodyColor: '#EAB308',
    glowColor: '#FEF08A',
    projectileColor: '#FDE047',
    fireInterval: 0.5,
    damageBase: 25,
    powerScore: 325,
    shape: 'orbiter',
    projectileStyle: 'shock_orb',
  },
];

export const DRONE_MAP: Record<string, WingmanDrone> = Object.fromEntries(
  WINGMAN_DRONES.map((d) => [d.id, d])
);

export function getDroneById(id: string): WingmanDrone {
  return DRONE_MAP[id] ?? WINGMAN_DRONES[0];
}

export interface TechUpgradeDef {
  id: TechUpgradeId;
  nameEn: string;
  nameBn: string;
  descEn: string;
  descBn: string;
  maxLevel: number;
  baseCoins: number;
  stepCoins: number;
  baseStones: number;
  accentColor: string;
  bonusPerLevelLabelEn: string;
  bonusPerLevelLabelBn: string;
}

export const TECH_UPGRADES: TechUpgradeDef[] = [
  {
    id: 'weapon_power',
    nameEn: 'Main Cannon Matrix',
    nameBn: 'মেইন অস্ত্র শক্তি',
    descEn: 'Boosts projectile & strike damage across all battles.',
    descBn: 'সব লড়াইয়ে মূল অস্ত্রের আঘাতের শক্তি বাড়ায়।',
    maxLevel: 20,
    baseCoins: 350,
    stepCoins: 240,
    baseStones: 2,
    accentColor: '#F59E0B',
    bonusPerLevelLabelEn: '+6% Damage / Lv',
    bonusPerLevelLabelBn: '+৬% আঘাত / স্তর',
  },
  {
    id: 'shield_matrix',
    nameEn: 'Aegis Shield Core',
    nameBn: 'ঢাল ও জীবন কোর',
    descEn: 'Increases max Energy Shield & hull durability in Solo stages.',
    descBn: 'একক অভিযানে ঢাল ও জীবন ক্ষমতা বৃদ্ধি করে।',
    maxLevel: 20,
    baseCoins: 320,
    stepCoins: 210,
    baseStones: 2,
    accentColor: '#38BDF8',
    bonusPerLevelLabelEn: '+8 Shield & +25 HP / Lv',
    bonusPerLevelLabelBn: '+৮ ঢাল ও +২৫ জীবন / স্তর',
  },
  {
    id: 'drone_sync',
    nameEn: 'Wingman Drone Sync',
    nameBn: 'উইংম্যান ড্রোন সিঙ্ক',
    descEn: 'Accelerates Left & Right side drone fire rate and salvo power.',
    descBn: 'বাম ও ডান সাইড ড্রোনের ফায়ার গতি ও শক্তি বাড়ায়।',
    maxLevel: 20,
    baseCoins: 380,
    stepCoins: 260,
    baseStones: 3,
    accentColor: '#34D399',
    bonusPerLevelLabelEn: '+8% Drone Power / Lv',
    bonusPerLevelLabelBn: '+৮% ড্রোন শক্তি / স্তর',
  },
  {
    id: 'skill_core',
    nameEn: 'Active Skill Reactor',
    nameBn: 'অ্যাক্টিভ স্কিল রিয়্যাক্টর',
    descEn: 'Reduces cooldown of Missile, Power+ and Shield Wave skills.',
    descBn: 'বাম পাশের ৩টি অ্যাক্টিভ স্কিলের কুলডাউন কমায়।',
    maxLevel: 15,
    baseCoins: 420,
    stepCoins: 290,
    baseStones: 3,
    accentColor: '#C084FC',
    bonusPerLevelLabelEn: '-4% Cooldown / Lv',
    bonusPerLevelLabelBn: '-৪% কুলডাউন / স্তর',
  },
  {
    id: 'crit_amp',
    nameEn: 'Lotus Critical Lens',
    nameBn: 'ক্রিটিক্যাল লেন্স',
    descEn: 'Increases critical hit chance & combo score multiplier.',
    descBn: 'ক্রিটিক্যাল হিট ও কম্বো স্কোর বোনাস বাড়ায়।',
    maxLevel: 15,
    baseCoins: 360,
    stepCoins: 250,
    baseStones: 2,
    accentColor: '#FB7185',
    bonusPerLevelLabelEn: '+3% Crit Bonus / Lv',
    bonusPerLevelLabelBn: '+৩% ক্রিট বোনাস / স্তর',
  },
];

export interface ShopBoxDef {
  id: string;
  category: 'treasure' | 'squad' | 'gear';
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  currency: 'coins' | 'gems';
  priceSingle: number;
  priceX20: number;
  ultimate?: boolean;
  accentColor: string;
}

export const SHOP_BOXES: ShopBoxDef[] = [
  {
    id: 'treasure_classic',
    category: 'treasure',
    titleEn: 'Solar Relic Chest',
    titleBn: 'সোলার ট্রেজার বক্স',
    subtitleEn: 'Gold Coins, Gems & Evolution Stones',
    subtitleBn: 'কয়েন, জেম ও ইভোলিউশন স্টোন',
    currency: 'coins',
    priceSingle: 400,
    priceX20: 7200,
    accentColor: '#F59E0B',
  },
  {
    id: 'treasure_ultimate',
    category: 'treasure',
    titleEn: 'Ultimate Treasure Box',
    titleBn: 'আল্টিমেট ট্রেজার বক্স',
    subtitleEn: 'Guaranteed Epic/Legendary Fighter & Drone Cards + Gems',
    subtitleBn: 'লেজেন্ডারি ক্যারেক্টার, ড্রোন কার্ড ও বিশাল পুরস্কার',
    currency: 'gems',
    priceSingle: 60,
    priceX20: 1080,
    ultimate: true,
    accentColor: '#FBBF24',
  },
  {
    id: 'squad_random_fighter',
    category: 'squad',
    titleEn: 'Random Character Pack',
    titleBn: 'র‍্যান্ডম ক্যারেক্টার বক্স',
    subtitleEn: 'Unlock & empower 210 Squad Fighters',
    subtitleBn: '২১০টি শুটার থেকে ক্যারেক্টার কার্ড ও শক্তি',
    currency: 'gems',
    priceSingle: 35,
    priceX20: 620,
    accentColor: '#38BDF8',
  },
  {
    id: 'squad_drone_box',
    category: 'squad',
    titleEn: 'Wingman Drone Box',
    titleBn: 'উইংম্যান ড্রোন বক্স',
    subtitleEn: 'Side Drone Cards & Sync Evolution Stones',
    subtitleBn: 'সাইড ড্রোন কার্ড ও আপগ্রেড পাথর',
    currency: 'coins',
    priceSingle: 500,
    priceX20: 9000,
    accentColor: '#34D399',
  },
  {
    id: 'gear_evo_crate',
    category: 'gear',
    titleEn: 'Evolution Stone Crate',
    titleBn: 'ইভোলিউশন স্টোন ক্রেট',
    subtitleEn: 'Tech Lab Evolution Stones & Energy Cells',
    subtitleBn: 'টেক ল্যাব স্টোন ও এনার্জি সেল',
    currency: 'coins',
    priceSingle: 450,
    priceX20: 8100,
    accentColor: '#A855F7',
  },
  {
    id: 'gear_overdrive_pack',
    category: 'gear',
    titleEn: 'Titan Overdrive Pack',
    titleBn: 'টাইটান গিয়ার বক্স',
    subtitleEn: 'High-tier Coins, Stones & Hero/Drone Cards',
    subtitleBn: 'উচ্চস্তরের কয়েন, স্টোন ও স্কোয়াড কার্ড',
    currency: 'gems',
    priceSingle: 45,
    priceX20: 800,
    accentColor: '#F43F5E',
  },
];

export const REDEEM_CODES: Record<
  string,
  { coins: number; gems: number; stones: number; energy: number; labelEn: string; labelBn: string }
> = {
  LIGHT2026: {
    coins: 1500,
    gems: 80,
    stones: 8,
    energy: 30,
    labelEn: 'Lantern Welcome Gift',
    labelBn: 'আলো ও ছায়া স্বাগত উপহার',
  },
  SHADOW500: {
    coins: 2000,
    gems: 50,
    stones: 10,
    energy: 25,
    labelEn: 'Shadow Hunter Bonus',
    labelBn: 'শ্যাডো হান্টার বোনাস',
  },
  GALAXYSQUAD: {
    coins: 1200,
    gems: 100,
    stones: 12,
    energy: 40,
    labelEn: 'Galaxiga Squad Pack',
    labelBn: 'স্কোয়াড পাওয়ার প্যাক',
  },
  FREEGEM: {
    coins: 800,
    gems: 120,
    stones: 6,
    energy: 20,
    labelEn: 'Cosmic Gem Drop',
    labelBn: 'কসমিক জেম উপহার',
  },
};

export function createDefaultQuests(): DailyQuest[] {
  return [
    {
      id: 'q_defeat_30',
      titleEn: 'Defeat 30 Shadow Enemies',
      titleBn: '৩০টি ছায়া-শত্রু পরাজিত করুন',
      target: 30,
      progress: 0,
      claimed: false,
      rewardCoins: 600,
      rewardGems: 25,
      rewardStones: 3,
    },
    {
      id: 'q_clear_2',
      titleEn: 'Clear 2 Arena Stages',
      titleBn: '২টি স্টেজ সম্পন্ন করুন',
      target: 2,
      progress: 0,
      claimed: false,
      rewardCoins: 850,
      rewardGems: 40,
      rewardStones: 5,
    },
    {
      id: 'q_skill_5',
      titleEn: 'Activate Left-Side Skills 5 Times',
      titleBn: '৫ বার অ্যাক্টিভ স্কিল ব্যবহার করুন',
      target: 5,
      progress: 0,
      claimed: false,
      rewardCoins: 500,
      rewardGems: 20,
      rewardStones: 3,
    },
    {
      id: 'q_box_1',
      titleEn: 'Open Any Box in Box / Shop',
      titleBn: 'শপ থেকে ১টি বক্স খুলুন',
      target: 1,
      progress: 0,
      claimed: false,
      rewardCoins: 450,
      rewardGems: 30,
      rewardStones: 4,
    },
  ];
}

export function createDefaultMail(): MailMessage[] {
  return [
    {
      id: 'mail_welcome_commander',
      titleEn: 'Commander Supply Drop',
      titleBn: 'কমান্ডার সাপ্লাই উপহার',
      bodyEn: 'Welcome to Light & Shadow Squad Command! Claim your starter Coins, Cosmic Gems, and Evolution Stones.',
      bodyBn: 'আলো ও ছায়া স্কোয়াডে স্বাগতম! আপনার শুরুর কয়েন, জেম ও ইভোলিউশন স্টোন সংগ্রহ করুন।',
      claimed: false,
      rewardCoins: 1000,
      rewardGems: 60,
      rewardStones: 6,
    },
    {
      id: 'mail_wingman_sync',
      titleEn: 'Wingman Drone Activation',
      titleBn: 'উইংম্যান ড্রোন সক্রিয়করণ',
      bodyEn: 'Squads 1–4 now deploy dual side Drones with real-time synchronized fire!',
      bodyBn: 'এখন স্কোয়াড ১–৪ এ আপনার চরিত্রের দুই পাশে ২টি ড্রোন একসাথে লড়াই করবে!',
      claimed: false,
      rewardCoins: 750,
      rewardGems: 35,
      rewardStones: 4,
    },
  ];
}

export function createDefaultMetaState(defaultBundleId: string): MetaProgressionState {
  const b1 = getBundleById(defaultBundleId).id;
  const b2 = CHARACTER_BUNDLES[1]?.id ?? b1;
  const b3 = CHARACTER_BUNDLES[2]?.id ?? b1;
  const b4 = CHARACTER_BUNDLES[3]?.id ?? b1;

  return {
    energy: 90,
    maxEnergy: 100,
    coins: 2800,
    gems: 260,
    evoStones: 14,
    heroCards: 8,
    droneCards: 6,
    activeSquadIdx: 0,
    squads: [
      {
        slotIndex: 0,
        nameEn: 'Squad 1',
        nameBn: 'স্কোয়াড ১',
        mainBundleId: b1,
        leftDroneId: 'drone_pulse',
        rightDroneId: 'drone_blaze',
        droneLevel: 2,
      },
      {
        slotIndex: 1,
        nameEn: 'Squad 2',
        nameBn: 'স্কোয়াড ২',
        mainBundleId: b2,
        leftDroneId: 'drone_cryo',
        rightDroneId: 'drone_crimson',
        droneLevel: 1,
      },
      {
        slotIndex: 2,
        nameEn: 'Squad 3',
        nameBn: 'স্কোয়াড ৩',
        mainBundleId: b3,
        leftDroneId: 'drone_emerald',
        rightDroneId: 'drone_void',
        droneLevel: 1,
      },
      {
        slotIndex: 3,
        nameEn: 'Squad 4',
        nameBn: 'স্কোয়াড ৪',
        mainBundleId: b4,
        leftDroneId: 'drone_storm',
        rightDroneId: 'drone_nova',
        droneLevel: 1,
      },
    ],
    techLevels: {
      weapon_power: 1,
      shield_matrix: 1,
      drone_sync: 1,
      skill_core: 1,
      crit_amp: 1,
    },
    quests: createDefaultQuests(),
    mail: createDefaultMail(),
    dailyGiftClaimedCount: 0,
    lastDailyGiftDay: '',
    redeemedCodes: [],
    matchesPlayed: 0,
    victories: 0,
    totalKills: 0,
    totalBossesDefeated: 0,
  };
}

export function loadMetaState(defaultBundleId: string): MetaProgressionState {
  const fallback = createDefaultMetaState(defaultBundleId);
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<MetaProgressionState>;
    if (!parsed || typeof parsed !== 'object') return fallback;

    const squads = Array.isArray(parsed.squads) && parsed.squads.length === 4
      ? (parsed.squads.map((sq, idx) => ({
          ...fallback.squads[idx],
          ...(sq && typeof sq === 'object' ? sq : {}),
          slotIndex: idx as 0 | 1 | 2 | 3,
          mainBundleId: getBundleById(sq?.mainBundleId ?? fallback.squads[idx].mainBundleId).id,
          leftDroneId: getDroneById(sq?.leftDroneId ?? fallback.squads[idx].leftDroneId).id,
          rightDroneId: getDroneById(sq?.rightDroneId ?? fallback.squads[idx].rightDroneId).id,
          droneLevel: Math.max(1, Math.min(30, Number(sq?.droneLevel) || 1)),
        })) as [SquadSlot, SquadSlot, SquadSlot, SquadSlot])
      : fallback.squads;

    const activeIdx = Number(parsed.activeSquadIdx);
    return {
      energy: Math.max(0, Math.min(100, Number.isFinite(parsed.energy) ? Number(parsed.energy) : fallback.energy)),
      maxEnergy: 100,
      coins: Math.max(0, Math.floor(Number(parsed.coins) || 0)),
      gems: Math.max(0, Math.floor(Number(parsed.gems) || 0)),
      evoStones: Math.max(0, Math.floor(Number(parsed.evoStones) || 0)),
      heroCards: Math.max(0, Math.floor(Number(parsed.heroCards) || 0)),
      droneCards: Math.max(0, Math.floor(Number(parsed.droneCards) || 0)),
      activeSquadIdx: (activeIdx >= 0 && activeIdx <= 3 ? activeIdx : 0) as 0 | 1 | 2 | 3,
      squads,
      techLevels: {
        ...fallback.techLevels,
        ...(parsed.techLevels && typeof parsed.techLevels === 'object' ? parsed.techLevels : {}),
      },
      quests: Array.isArray(parsed.quests) && parsed.quests.length > 0 ? parsed.quests : fallback.quests,
      mail: Array.isArray(parsed.mail) && parsed.mail.length > 0 ? parsed.mail : fallback.mail,
      dailyGiftClaimedCount: Math.max(0, Math.floor(Number(parsed.dailyGiftClaimedCount) || 0)),
      lastDailyGiftDay: typeof parsed.lastDailyGiftDay === 'string' ? parsed.lastDailyGiftDay : '',
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
      matchesPlayed: Math.max(0, Math.floor(Number(parsed.matchesPlayed) || 0)),
      victories: Math.max(0, Math.floor(Number(parsed.victories) || 0)),
      totalKills: Math.max(0, Math.floor(Number(parsed.totalKills) || 0)),
      totalBossesDefeated: Math.max(0, Math.floor(Number(parsed.totalBossesDefeated) || 0)),
    };
  } catch {
    return fallback;
  }
}

export function saveMetaState(state: MetaProgressionState): void {
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function computeSquadPowerPct(
  squad: SquadSlot,
  techLevels: Record<TechUpgradeId, number>
): number {
  const bundle = getBundleById(squad.mainBundleId);
  const left = getDroneById(squad.leftDroneId);
  const right = getDroneById(squad.rightDroneId);
  const techSum =
    (techLevels.weapon_power || 1) +
    (techLevels.shield_matrix || 1) +
    (techLevels.drone_sync || 1) +
    (techLevels.skill_core || 1) +
    (techLevels.crit_amp || 1);

  const bundleTier = getBundlePowerTier(bundle);
  const bundleScore =
    (bundleTier === 50 ? 240 : bundleTier === 30 ? 165 : bundleTier === 25 ? 142 : bundleTier === 20 ? 122 : 102) +
    Math.round(bundle.baseShots * 4.5 + bundle.damageMult * 14);
  const droneScore = Math.round(
    (left.powerScore + right.powerScore) * 0.24 + squad.droneLevel * 12
  );
  const techScore = techSum * 11;
  return Math.max(100, bundleScore + droneScore + techScore);
}

export function computeTechBonusMultipliers(
  squad: SquadSlot,
  techLevels: Record<TechUpgradeId, number>
): {
  damageMult: number;
  bonusShield: number;
  bonusHp: number;
  dronePowerMult: number;
  cooldownMult: number;
  critBonus: number;
  powerLevel: number;
} {
  const wp = Math.max(0, (techLevels.weapon_power || 1) - 1);
  const sm = Math.max(0, (techLevels.shield_matrix || 1) - 1);
  const ds = Math.max(0, (techLevels.drone_sync || 1) - 1);
  const sc = Math.max(0, (techLevels.skill_core || 1) - 1);
  const ca = Math.max(0, (techLevels.crit_amp || 1) - 1);
  const squadPowerPct = computeSquadPowerPct(squad, techLevels);

  return {
    damageMult: 1 + wp * 0.06,
    bonusShield: sm * 8,
    bonusHp: sm * 25,
    dronePowerMult: 1 + ds * 0.08 + (squad.droneLevel - 1) * 0.07,
    cooldownMult: Math.max(0.45, 1 - sc * 0.04),
    critBonus: ca * 0.03,
    powerLevel: Math.max(1, Math.round(squadPowerPct / 25)),
  };
}

export function generateStageVictoryRewards(
  clearedLevel: number,
  score: number,
  variant: StageVariant,
  isBossClear: boolean
): RewardItem[] {
  const tierFactor = 1 + Math.min(6, Math.floor(clearedLevel / 5) * 0.18);
  const modeBonus =
    variant === 'group_50'
      ? 1.85
      : variant === 'titan_boss' || isBossClear
      ? 1.45
      : variant === 'hunter'
      ? 1.25
      : 1.0;
  const coins = Math.round((320 + Math.min(2500, clearedLevel * 38) + Math.min(800, score * 0.04)) * tierFactor * modeBonus);
  const gems = Math.max(12, Math.round((14 + (clearedLevel % 5 === 0 ? 18 : 6) + (isBossClear ? 35 : 0)) * modeBonus));
  const evoStones = Math.max(2, Math.round((2 + (clearedLevel % 3 === 0 ? 2 : 0) + (isBossClear ? 5 : 0)) * modeBonus));
  const cardsCount = isBossClear ? 3 : clearedLevel % 2 === 0 ? 2 : 1;

  const pickedBundle = CHARACTER_BUNDLES[(clearedLevel * 7 + Math.floor(score % 50)) % CHARACTER_BUNDLES.length];
  const pickedDrone = WINGMAN_DRONES[(clearedLevel + 2) % WINGMAN_DRONES.length];

  const items: RewardItem[] = [
    {
      id: `rew_coins_${clearedLevel}`,
      kind: 'coins',
      titleEn: 'Gold Coins',
      titleBn: 'গোল্ড কয়েন',
      descEn: 'Used to upgrade Tech Lab weapon matrices, open Boxes, and power up Squads.',
      descBn: 'টেক ল্যাব আপগ্রেড, বক্স খোলা ও স্কোয়াড শক্তিশালী করতে ব্যবহৃত হয়।',
      amount: coins,
      rarity: 'common',
      accentColor: '#FBBF24',
    },
    {
      id: `rew_gems_${clearedLevel}`,
      kind: 'gems',
      titleEn: 'Cosmic Gems',
      titleBn: 'কসমিক জেম',
      descEn: 'Premium crystal used for Ultimate Treasure Boxes and Rare Character Packs.',
      descBn: 'আল্টিমেট ট্রেজার বক্স ও স্পেশাল প্যাক খুলতে ব্যবহৃত হয়।',
      amount: gems,
      rarity: isBossClear ? 'legendary' : 'rare',
      accentColor: '#38BDF8',
    },
    {
      id: `rew_stones_${clearedLevel}`,
      kind: 'evo_stones',
      titleEn: 'Evolution Stones',
      titleBn: 'ইভোলিউশন স্টোন',
      descEn: 'Core catalyst required to ascend Tech Upgrades and Wingman Drones.',
      descBn: 'টেক আপগ্রেড ও উইংম্যান ড্রোন উন্নত করার মূল উপাদান।',
      amount: evoStones,
      rarity: 'epic',
      accentColor: '#C084FC',
    },
    {
      id: `rew_hero_${clearedLevel}`,
      kind: isBossClear || clearedLevel % 2 === 1 ? 'hero_card' : 'drone_card',
      titleEn:
        isBossClear || clearedLevel % 2 === 1
          ? `${pickedBundle.name} Card`
          : `${pickedDrone.nameEn} Card`,
      titleBn:
        isBossClear || clearedLevel % 2 === 1
          ? `${pickedBundle.name} কার্ড`
          : `${pickedDrone.nameBn} কার্ড`,
      descEn:
        isBossClear || clearedLevel % 2 === 1
          ? `Collect Fighter Cards to empower ${pickedBundle.name} (#${String(pickedBundle.number).padStart(3, '0')}).`
          : `Collect Drone Cards to level up ${pickedDrone.nameEn} and boost Wingman fire rate.`,
      descBn:
        isBossClear || clearedLevel % 2 === 1
          ? `${pickedBundle.name} (#${toBnDigits(String(pickedBundle.number).padStart(3, '0'))}) শক্তিশালী করতে ক্যারেক্টার কার্ড সংগ্রহ করুন।`
          : `${pickedDrone.nameBn} আপগ্রেড করতে ড্রোন কার্ড সংগ্রহ করুন।`,
      amount: cardsCount,
      rarity: isBossClear ? 'legendary' : 'epic',
      accentColor: '#34D399',
      bundleId: pickedBundle.id,
      droneId: pickedDrone.id,
    },
  ];

  return items;
}

export function rollShopBoxRewards(box: ShopBoxDef, count: 1 | 20): RewardItem[] {
  const mult = count === 20 ? 20 : 1;
  const bonusMult = count === 20 ? 1.15 : 1;
  const coins = Math.round(
    (box.ultimate ? 1400 : box.currency === 'gems' ? 900 : 480) *
      mult *
      bonusMult *
      (0.9 + Math.random() * 0.25)
  );
  const gems = Math.round(
    (box.ultimate ? 55 : box.category === 'treasure' ? 18 : 10) *
      mult *
      (0.85 + Math.random() * 0.35)
  );
  const stones = Math.max(
    1,
    Math.round((box.ultimate ? 6 : box.category === 'gear' ? 5 : 2) * mult * bonusMult)
  );
  const heroCards = Math.max(
    1,
    Math.round((box.ultimate ? 4 : box.category === 'squad' ? 3 : 1) * mult)
  );
  const droneCards = Math.max(
    1,
    Math.round((box.ultimate ? 3 : box.id === 'squad_drone_box' ? 4 : 1) * mult)
  );

  const randBundle =
    CHARACTER_BUNDLES[Math.floor(Math.random() * CHARACTER_BUNDLES.length)];
  const randDrone =
    WINGMAN_DRONES[Math.floor(Math.random() * WINGMAN_DRONES.length)];

  return [
    {
      id: `box_coins_${Date.now()}`,
      kind: 'coins',
      titleEn: 'Gold Coins',
      titleBn: 'গোল্ড কয়েন',
      descEn: 'Spent on Tech Upgrades, Drone training, and Coin Boxes.',
      descBn: 'টেক ল্যাব আপগ্রেড, ড্রোন ট্রেনিং ও বক্সে ব্যবহৃত হয়।',
      amount: coins,
      rarity: 'common',
      accentColor: '#FBBF24',
    },
    {
      id: `box_gems_${Date.now()}`,
      kind: 'gems',
      titleEn: 'Cosmic Gems',
      titleBn: 'কসমিক জেম',
      descEn: 'Used for Ultimate Treasure Boxes and Rare Packs.',
      descBn: 'আল্টিমেট ট্রেজার বক্স ও স্পেশাল প্যাকের রত্ন।',
      amount: gems,
      rarity: 'rare',
      accentColor: '#38BDF8',
    },
    {
      id: `box_stones_${Date.now()}`,
      kind: 'evo_stones',
      titleEn: 'Evolution Stones',
      titleBn: 'ইভোলিউশন স্টোন',
      descEn: 'Ascends Squad Tech and Wingman Drone tiers.',
      descBn: 'স্কোয়াড টেক ও ড্রোন আপগ্রেডের মূল পাথর।',
      amount: stones,
      rarity: 'epic',
      accentColor: '#C084FC',
    },
    {
      id: `box_hero_${Date.now()}`,
      kind: 'hero_card',
      titleEn: `${randBundle.name} Card`,
      titleBn: `${randBundle.name} কার্ড`,
      descEn: `Unlocked Fighter Shard for #${String(randBundle.number).padStart(3, '0')} ${randBundle.name}.`,
      descBn: `#${toBnDigits(String(randBundle.number).padStart(3, '0'))} ${randBundle.name} ফাইটারের কার্ড।`,
      amount: heroCards,
      rarity: box.ultimate ? 'legendary' : 'epic',
      accentColor: '#FB7185',
      bundleId: randBundle.id,
    },
    {
      id: `box_drone_${Date.now()}`,
      kind: 'drone_card',
      titleEn: `${randDrone.nameEn} Card`,
      titleBn: `${randDrone.nameBn} কার্ড`,
      descEn: `Wingman Drone Shard for ${randDrone.nameEn} (${randDrone.roleEn}).`,
      descBn: `${randDrone.nameBn} ড্রোনের আপগ্রেড কার্ড।`,
      amount: droneCards,
      rarity: box.ultimate ? 'legendary' : 'rare',
      accentColor: '#34D399',
      droneId: randDrone.id,
    },
  ];
}

export function getPlayerRankTitle(
  victories: number,
  lang: string
): { title: string; color: string } {
  return localizeRankTitle(victories, lang);
}
