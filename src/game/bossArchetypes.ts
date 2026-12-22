import { EnemyKind, ProjectileVisualStyle } from './types';

export type BossArchetypeId =
  | 'inferno_colossus'
  | 'cyber_prism'
  | 'frost_leviathan'
  | 'shadow_phantom'
  | 'plasma_juggernaut'
  | 'toxic_hydra'
  | 'storm_archon'
  | 'abyssal_kraken'
  | 'crimson_berserker'
  | 'celestial_eclipse';

export interface BossArchetype {
  index: number;
  id: BossArchetypeId;
  nameEn: string;
  nameBn: string;
  traitEn: string;
  traitBn: string;
  hullColor: string;
  armorColor: string;
  coreColor: string;
  accentColor: string;
  projectileColor: string;
  secondaryColor: string;
  laserColor: string;
  projectileStyle: ProjectileVisualStyle;
  secondaryStyle: ProjectileVisualStyle;
  guardKinds: [EnemyKind, EnemyKind];
  usesBombs?: boolean;
  laserMaster?: boolean;
  frostChill?: boolean;
  shadowClones?: boolean;
  plasmaShieldRegen?: boolean;
  acidBounce?: boolean;
  lightningStrikes?: boolean;
  vortexCurve?: boolean;
  sawWeave?: boolean;
  eclipseOmni?: boolean;
  speedMult: number;
  radiusBonus: number;
}

export const BOSS_ARCHETYPES: readonly BossArchetype[] = [
  {
    index: 0,
    id: 'inferno_colossus',
    nameEn: 'Inferno Fire-Bomb Titan',
    nameBn: 'অগ্নি-বোমা দানব',
    traitEn: 'Inferno Fire-Bomb Barrage',
    traitBn: 'অগ্নি-বোমা বৃষ্টি ও বিস্ফোরণ',
    hullColor: '#2A0A08',
    armorColor: '#7C2D12',
    coreColor: '#FDE047',
    accentColor: '#F97316',
    projectileColor: '#FB923C',
    secondaryColor: '#EF4444',
    laserColor: '#F97316',
    projectileStyle: 'magma_bomb',
    secondaryStyle: 'orb',
    guardKinds: ['brute', 'spitter'],
    usesBombs: true,
    speedMult: 1.0,
    radiusBonus: 2,
  },
  {
    index: 1,
    id: 'cyber_prism',
    nameEn: 'Cyber Twin-Laser Overlord',
    nameBn: 'সাইবার লেজার টাইটান',
    traitEn: 'Cyber Twin-Laser Sweep',
    traitBn: 'দ্বিমুখী সাইবার লেজার ও রেইলগান',
    hullColor: '#071526',
    armorColor: '#0E7490',
    coreColor: '#E0F2FE',
    accentColor: '#22D3EE',
    projectileColor: '#38BDF8',
    secondaryColor: '#67E8F9',
    laserColor: '#22D3EE',
    projectileStyle: 'pierce_bolt',
    secondaryStyle: 'twin_needle',
    guardKinds: ['giant_shooter', 'predictor'],
    laserMaster: true,
    speedMult: 1.04,
    radiusBonus: 0,
  },
  {
    index: 2,
    id: 'frost_leviathan',
    nameEn: 'Frost Nova Leviathan',
    nameBn: 'হিম-ঝড় দানব',
    traitEn: 'Frost Nova Shockwave',
    traitBn: 'হিম-নোভা শকওয়েভ ও তুষার ঘূর্ণি',
    hullColor: '#0A1E36',
    armorColor: '#1D4ED8',
    coreColor: '#F0F9FF',
    accentColor: '#7DD3FC',
    projectileColor: '#38BDF8',
    secondaryColor: '#BAE6FD',
    laserColor: '#7DD3FC',
    projectileStyle: 'cryo_bomb',
    secondaryStyle: 'pierce_bolt',
    guardKinds: ['shielded', 'predictor'],
    frostChill: true,
    speedMult: 0.98,
    radiusBonus: 3,
  },
  {
    index: 3,
    id: 'shadow_phantom',
    nameEn: 'Shadow Dash Fiend',
    nameBn: 'ছায়া-ক্লোন অসুর',
    traitEn: 'Shadow Dash & Clones',
    traitBn: 'ভৌতিক ছায়া-ড্যাশ ও ক্লোন দল',
    hullColor: '#160726',
    armorColor: '#581C87',
    coreColor: '#F5D0FE',
    accentColor: '#C084FC',
    projectileColor: '#A855F7',
    secondaryColor: '#E879F9',
    laserColor: '#C084FC',
    projectileStyle: 'crescent_blade',
    secondaryStyle: 'void_bomb',
    guardKinds: ['stalker', 'splitter'],
    shadowClones: true,
    speedMult: 1.18,
    radiusBonus: -2,
  },
  {
    index: 4,
    id: 'plasma_juggernaut',
    nameEn: 'Heavy Plasma Bastion',
    nameBn: 'প্লাজমা ঢাল টাইটান',
    traitEn: 'Heavy Plasma Shield + Spread',
    traitBn: 'ভারী প্লাজমা ঢাল ও ব্রড স্প্রেড',
    hullColor: '#1C1917',
    armorColor: '#B45309',
    coreColor: '#FEF08A',
    accentColor: '#F59E0B',
    projectileColor: '#38BDF8',
    secondaryColor: '#FBBF24',
    laserColor: '#F59E0B',
    projectileStyle: 'shock_orb',
    secondaryStyle: 'prism_bomb',
    guardKinds: ['titan', 'shielded'],
    plasmaShieldRegen: true,
    usesBombs: true,
    speedMult: 0.94,
    radiusBonus: 5,
  },
  {
    index: 5,
    id: 'toxic_hydra',
    nameEn: 'Toxic Acid Hydra',
    nameBn: 'বিষ-অ্যাসিড হাইড্রা',
    traitEn: 'Toxic Acid Ricochet Volley',
    traitBn: 'প্রতিফলিত বিষাক্ত অ্যাসিড গোলা',
    hullColor: '#051F14',
    armorColor: '#15803D',
    coreColor: '#ECFCCB',
    accentColor: '#4ADE80',
    projectileColor: '#22C55E',
    secondaryColor: '#A3E635',
    laserColor: '#4ADE80',
    projectileStyle: 'shock_orb',
    secondaryStyle: 'orb',
    guardKinds: ['spitter', 'healer'],
    acidBounce: true,
    speedMult: 1.02,
    radiusBonus: 2,
  },
  {
    index: 6,
    id: 'storm_archon',
    nameEn: 'Lightning Chain Archon',
    nameBn: 'বজ্র-শিকল অধিপতি',
    traitEn: 'Lightning Chain Strike',
    traitBn: 'বজ্রপাত ও বিদ্যুৎ শিকল হামলা',
    hullColor: '#0B102D',
    armorColor: '#1E40AF',
    coreColor: '#FEF9C3',
    accentColor: '#60A5FA',
    projectileColor: '#93C5FD',
    secondaryColor: '#FACC15',
    laserColor: '#FACC15',
    projectileStyle: 'chain_arc',
    secondaryStyle: 'storm_bomb',
    guardKinds: ['giant_shooter', 'wisp'],
    lightningStrikes: true,
    speedMult: 1.08,
    radiusBonus: 1,
  },
  {
    index: 7,
    id: 'abyssal_kraken',
    nameEn: 'Abyssal Vortex Kraken',
    nameBn: 'মহাসমুদ্র ঘূর্ণি দানব',
    traitEn: 'Abyssal Vortex Spiral',
    traitBn: 'গভীর ঘূর্ণি গোলা ও টেণ্টাকল',
    hullColor: '#031920',
    armorColor: '#0F766E',
    coreColor: '#FBCFE8',
    accentColor: '#2DD4BF',
    projectileColor: '#14B8A6',
    secondaryColor: '#F472B6',
    laserColor: '#2DD4BF',
    projectileStyle: 'vortex_star',
    secondaryStyle: 'depth_bomb',
    guardKinds: ['titan', 'spitter'],
    vortexCurve: true,
    speedMult: 1.0,
    radiusBonus: 4,
  },
  {
    index: 8,
    id: 'crimson_berserker',
    nameEn: 'Crimson Saw Ravager',
    nameBn: 'রক্ত-করাত রাক্ষস',
    traitEn: 'Saw-Blade Whirlwind',
    traitBn: 'ঘূর্ণায়মান করাত-চক্র হামলা',
    hullColor: '#23060F',
    armorColor: '#9F1239',
    coreColor: '#FFE4E6',
    accentColor: '#FB7185',
    projectileColor: '#F43F5E',
    secondaryColor: '#FDA4AF',
    laserColor: '#FB7185',
    projectileStyle: 'saw_bomb',
    secondaryStyle: 'crescent_blade',
    guardKinds: ['brute', 'stalker'],
    sawWeave: true,
    usesBombs: true,
    speedMult: 1.16,
    radiusBonus: 2,
  },
  {
    index: 9,
    id: 'celestial_eclipse',
    nameEn: 'Century Eclipse Sovereign',
    nameBn: 'শতক সূর্যগ্রহণ মহারাজ',
    traitEn: 'Eclipse Omni-Cataclysm',
    traitBn: 'সূর্যগ্রহণ সৌর-বোমা ও মহা-লেজার',
    hullColor: '#17071E',
    armorColor: '#A16207',
    coreColor: '#FEF9C3',
    accentColor: '#FACC15',
    projectileColor: '#FACC15',
    secondaryColor: '#FB7185',
    laserColor: '#FACC15',
    projectileStyle: 'solar_bomb',
    secondaryStyle: 'cosmic_bomb',
    guardKinds: ['titan', 'giant_shooter'],
    eclipseOmni: true,
    usesBombs: true,
    laserMaster: true,
    speedMult: 1.1,
    radiusBonus: 6,
  },
];

export function getBossArchetypeForLevel(rawLevel: number): BossArchetype {
  const safe = Math.max(10, Math.floor(Number.isFinite(rawLevel) ? rawLevel : 10));
  const bossTier = Math.max(0, Math.floor(safe / 10) - 1);
  return BOSS_ARCHETYPES[bossTier % BOSS_ARCHETYPES.length];
}
