import { getBossArchetypeForLevel } from './bossArchetypes';
import { toBnDigits } from './format';
import { EnemyKind } from './types';

export const TIER_LEVEL_SPAN = 100000;
export const MAX_LEVEL = 999999999;
export const ARENA_W = 1960;
export const ARENA_H = 1220;

export interface DangerTierInfo {
  tier: number;
  nameEn: string;
  nameBn: string;
  color: string;
  badgeBg: string;
  borderColor: string;
}

export function getDangerTierInfo(rawLevel: number): DangerTierInfo {
  const safe = Math.max(1, Math.floor(Number.isFinite(rawLevel) ? rawLevel : 1));
  const tier = Math.floor((safe - 1) / TIER_LEVEL_SPAN) + 1;

  if (tier === 1) {
    return {
      tier,
      nameEn: 'Standard',
      nameBn: 'সাধারণ',
      color: '#FCD34D',
      badgeBg: 'rgba(245, 158, 11, 0.14)',
      borderColor: 'rgba(245, 158, 11, 0.35)',
    };
  }
  if (tier === 2) {
    return {
      tier,
      nameEn: 'Nightmare',
      nameBn: 'দুঃস্বপ্ন',
      color: '#FB923C',
      badgeBg: 'rgba(249, 115, 22, 0.18)',
      borderColor: 'rgba(249, 115, 22, 0.45)',
    };
  }
  if (tier === 3) {
    return {
      tier,
      nameEn: 'Hell',
      nameBn: 'নরক',
      color: '#FB7185',
      badgeBg: 'rgba(244, 63, 94, 0.2)',
      borderColor: 'rgba(244, 63, 94, 0.5)',
    };
  }
  if (tier === 4) {
    return {
      tier,
      nameEn: 'Abyss',
      nameBn: 'অতল',
      color: '#E879F9',
      badgeBg: 'rgba(217, 70, 239, 0.2)',
      borderColor: 'rgba(232, 121, 249, 0.5)',
    };
  }
  if (tier === 5) {
    return {
      tier,
      nameEn: 'Cataclysm',
      nameBn: 'প্রলয়',
      color: '#C084FC',
      badgeBg: 'rgba(168, 85, 247, 0.22)',
      borderColor: 'rgba(192, 132, 252, 0.5)',
    };
  }
  return {
    tier,
    nameEn: `Void Epoch ${tier}`,
    nameBn: `মহাশূন্য ${toBnDigits(tier)}`,
    color: '#38BDF8',
    badgeBg: 'rgba(56, 189, 248, 0.2)',
    borderColor: 'rgba(56, 189, 248, 0.5)',
  };
}

export type BiomeKind = 'meadow' | 'mangrove' | 'temple';

export interface LevelTheme {
  id: number;
  nameBn: string;
  nameEn: string;
  skyTop: string;
  skyBot: string;
  hill1: string;
  hill2: string;
  forest: string;
  outerBg: string;
  floorBg: string;
  floorLitBg: string;
  borderColor: string;
  accentColor: string;
}

export interface GeneratedLevel {
  level: number;
  dangerTier: number;
  tierNameEn: string;
  tierNameBn: string;
  tierColor: string;
  biome: BiomeKind;
  theme: LevelTheme;
  isMilestone5: boolean;
  isMilestone10: boolean;
  isMilestone25: boolean;
  isMilestone50: boolean;
  isMilestone100: boolean;
  isBossLevel: boolean;
  isGiantWave: boolean;
  isGroup50Battle?: boolean;
  giantTier: number;
  largeEnemyScaleMult: number;
  titleBn: string;
  titleEn: string;
  objectiveBn: string;
  objectiveEn: string;
  pillars: { x: number; y: number; r: number }[];
  braziers: { x: number; y: number; r: number }[];
  windStreams: { x: number; y: number; w: number; h: number; dirX: number; dirY: number; phase: number }[];
  flowBoosts: { x: number; y: number; r: number }[];
  wave1: { kind: EnemyKind; x: number; y: number }[];
  wave2: { kind: EnemyKind; x: number; y: number }[];
  wave3: { kind: EnemyKind; x: number; y: number }[];
  waves: { kind: EnemyKind; x: number; y: number }[][];
  enemySpeedMult: number;
  enemyHpMult: number;
  enemyFireRateMult: number;
  enemyDamageMult: number;
  bulletSpeedMult: number;
  bulletDensityBonus: number;
  hasHazards: boolean;
  hazardInterval: number;
}

const LEVEL_THEMES: LevelTheme[] = [
  {
    id: 0,
    nameBn: 'ভোরের মাঠ',
    nameEn: 'Dawn Meadow',
    skyTop: '#0B1021',
    skyBot: '#141B33',
    hill1: '#1C2954',
    hill2: '#131C3A',
    forest: '#0D1429',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#142C42',
    floorLitBg: '#1D4959',
    borderColor: 'rgba(255, 176, 0, 0.62)',
    accentColor: '#FFB000',
  },
  {
    id: 1,
    nameBn: 'সবুজ স্রোত',
    nameEn: 'Emerald Stream',
    skyTop: '#0D3847',
    skyBot: '#1D635C',
    hill1: '#16524C',
    hill2: '#0F3D39',
    forest: '#092B27',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#113F37',
    floorLitBg: '#195E4D',
    borderColor: 'rgba(16, 185, 129, 0.62)',
    accentColor: '#10B981',
  },
  {
    id: 2,
    nameBn: 'গোধূলি আকাশ',
    nameEn: 'Twilight Dusk',
    skyTop: '#2B1A61',
    skyBot: '#6B2C73',
    hill1: '#422370',
    hill2: '#2B1B59',
    forest: '#18133D',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#1E2152',
    floorLitBg: '#2F2C73',
    borderColor: 'rgba(255, 176, 0, 0.62)',
    accentColor: '#FFB000',
  },
  {
    id: 3,
    nameBn: 'চাঁদের রাত',
    nameEn: 'Moonlit Night',
    skyTop: '#0B1021',
    skyBot: '#1B2D5C',
    hill1: '#192957',
    hill2: '#121E40',
    forest: '#0B1329',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#152042',
    floorLitBg: '#213363',
    borderColor: 'rgba(124, 58, 237, 0.65)',
    accentColor: '#7C3AED',
  },
  {
    id: 4,
    nameBn: 'বেগুনি ঝড়',
    nameEn: 'Storm Violet',
    skyTop: '#141033',
    skyBot: '#3C1E73',
    hill1: '#2D1A5E',
    hill2: '#1C1340',
    forest: '#100C2B',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#1B1B47',
    floorLitBg: '#2E246E',
    borderColor: 'rgba(124, 58, 237, 0.68)',
    accentColor: '#7C3AED',
  },
  {
    id: 5,
    nameBn: 'পদ্ম-সন্ধ্যা',
    nameEn: 'Lotus Dusk',
    skyTop: '#38154D',
    skyBot: '#7A2768',
    hill1: '#542061',
    hill2: '#361647',
    forest: '#1E0B2C',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#2A1847',
    floorLitBg: '#452369',
    borderColor: 'rgba(236, 72, 153, 0.64)',
    accentColor: '#EC4899',
  },
  {
    id: 6,
    nameBn: 'নীল কুয়াশা',
    nameEn: 'Cobalt Mist',
    skyTop: '#0E2C57',
    skyBot: '#1C578C',
    hill1: '#16416E',
    hill2: '#0F2F54',
    forest: '#091E38',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#122F54',
    floorLitBg: '#1B4978',
    borderColor: 'rgba(14, 165, 233, 0.64)',
    accentColor: '#0EA5E9',
  },
  {
    id: 7,
    nameBn: 'রক্তিম সাঁঝ',
    nameEn: 'Crimson Dusk',
    skyTop: '#3B1025',
    skyBot: '#7A1E40',
    hill1: '#541732',
    hill2: '#381124',
    forest: '#210915',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#2D1326',
    floorLitBg: '#4A1C38',
    borderColor: 'rgba(244, 63, 94, 0.64)',
    accentColor: '#F43F5E',
  },
  {
    id: 8,
    nameBn: 'সোনালি প্রান্তর',
    nameEn: 'Golden Sanctuary',
    skyTop: '#382A0F',
    skyBot: '#6B4E19',
    hill1: '#4F3A13',
    hill2: '#36270E',
    forest: '#211808',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#221E1A',
    floorLitBg: '#3D321B',
    borderColor: 'rgba(255, 176, 0, 0.65)',
    accentColor: '#FFB000',
  },
  {
    id: 9,
    nameBn: 'অগ্নি-মন্দির',
    nameEn: 'Ember Sanctum',
    skyTop: '#241219',
    skyBot: '#592317',
    hill1: '#401B13',
    hill2: '#2B1311',
    forest: '#1A0B0D',
    outerBg: 'rgba(11, 16, 33, 0.85)',
    floorBg: '#261719',
    floorLitBg: '#42231B',
    borderColor: 'rgba(255, 176, 0, 0.64)',
    accentColor: '#FFB000',
  },
  {
    id: 10,
    nameBn: 'শতক সূর্যগ্রহণ',
    nameEn: 'Century Eclipse',
    skyTop: '#1A0B26',
    skyBot: '#54164B',
    hill1: '#3B113B',
    hill2: '#260D2B',
    forest: '#14081A',
    outerBg: 'rgba(11, 16, 33, 0.86)',
    floorBg: '#21112E',
    floorLitBg: '#3E194F',
    borderColor: 'rgba(255, 176, 0, 0.68)',
    accentColor: '#FFB000',
  },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shiftHexColor(hex: string, hueShiftDeg: number, satDelta: number, lightDelta: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r0 = parseInt(clean.slice(0, 2), 16) / 255;
  const g0 = parseInt(clean.slice(2, 4), 16) / 255;
  const b0 = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r0, g0, b0);
  const min = Math.min(r0, g0, b0);
  let h = 0;
  let s = 0;
  const l0 = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l0 > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r0:
        h = (g0 - b0) / d + (g0 < b0 ? 6 : 0);
        break;
      case g0:
        h = (b0 - r0) / d + 2;
        break;
      default:
        h = (r0 - g0) / d + 4;
        break;
    }
    h /= 6;
  }

  h = (((h * 360 + hueShiftDeg) % 360) + 360) % 360 / 360;
  s = Math.max(0.14, Math.min(0.95, s + satDelta));
  const l = Math.max(0.12, Math.min(0.78, l0 + lightDelta));

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const r = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
  const g = Math.round(hue2rgb(p, q, h) * 255);
  const b = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function buildDynamicTheme(
  level: number,
  base: LevelTheme,
  rng: () => number,
  isBossLevel: boolean,
  dangerTier: number
): LevelTheme {
  // Rich, vivid hue variation per level with glowing jewel tones across all tiers
  const hueOffset = isBossLevel
    ? ((level / 10) * 19) % 40 - 20
    : ((level * 23 + Math.round(rng() * 17)) % 76) - 38;
  const tierDarken = Math.min(0.04, Math.max(0, dangerTier - 1) * 0.01);
  const satDelta = 0.09 + (rng() - 0.5) * 0.07 + Math.min(0.14, Math.max(0, dangerTier - 1) * 0.035);
  const lightDelta = -0.02 + (rng() - 0.5) * 0.02 - tierDarken;

  return {
    ...base,
    skyTop: shiftHexColor(base.skyTop, hueOffset, satDelta, lightDelta),
    skyBot: shiftHexColor(base.skyBot, hueOffset * 0.9, satDelta, lightDelta),
    hill1: shiftHexColor(base.hill1, hueOffset * 0.85, satDelta, lightDelta * 0.7),
    hill2: shiftHexColor(base.hill2, hueOffset * 0.8, satDelta, lightDelta * 0.7),
    forest: shiftHexColor(base.forest, hueOffset * 0.75, satDelta * 0.6, lightDelta * 0.3),
    floorBg: shiftHexColor(base.floorBg, hueOffset * 0.7, satDelta * 0.75, lightDelta * 0.65),
    floorLitBg: shiftHexColor(base.floorLitBg, hueOffset * 0.7, satDelta * 0.75, lightDelta * 0.65),
    accentColor:
      dangerTier >= 3
        ? shiftHexColor('#FB7185', hueOffset * 0.35, 0.08, 0.04)
        : dangerTier === 2
        ? shiftHexColor('#FB923C', hueOffset * 0.4, 0.06, 0.04)
        : shiftHexColor(base.accentColor, hueOffset * 0.55, 0.05, 0.03),
  };
}

function buildUniquePillars(
  level: number,
  rng: () => number,
  isBossLevel: boolean
): { x: number; y: number; r: number }[] {
  // Balanced tactical layout: 2 Large Center Cover Zones + 2 Small Side/Flank Zones
  // Scaled generously for the expanded 1960x1220 arena so center and flank lanes stay wide open.
  const flipY = ((level >> 1) & 1) === 1 ? -1 : 1;
  const centerXShift = isBossLevel ? 0 : Math.round((rng() - 0.5) * 64);
  const centerGapHalf = isBossLevel ? 256 : 232 + Math.round(rng() * 34);
  const sideOffsetY = isBossLevel ? 0 : flipY * Math.round(rng() * 135);
  const largeR = isBossLevel ? 58 : 56 + Math.round(rng() * 6);
  const smallR = 30;
  const sideXBase = isBossLevel ? 520 : 570;

  return [
    // 2 Large Center Cover Zones
    {
      x: Math.round(ARENA_W / 2 + centerXShift),
      y: Math.round(ARENA_H / 2 - centerGapHalf),
      r: largeR,
    },
    {
      x: Math.round(ARENA_W / 2 - centerXShift * 0.5),
      y: Math.round(ARENA_H / 2 + centerGapHalf),
      r: largeR,
    },
    // 2 Small Side / Flank Cover Zones
    {
      x: Math.round(sideXBase + (isBossLevel ? 0 : (rng() - 0.5) * 52)),
      y: Math.round(ARENA_H / 2 + sideOffsetY),
      r: smallR,
    },
    {
      x: Math.round(ARENA_W - sideXBase + (isBossLevel ? 0 : (rng() - 0.5) * 52)),
      y: Math.round(ARENA_H / 2 - sideOffsetY),
      r: smallR,
    },
  ];
}

function buildFormationPositions(
  count: number,
  waveNum: number,
  formationId: number,
  rng: () => number
): { x: number; y: number }[] {
  const positions: { x: number; y: number }[] = [];
  const pattern = (formationId + waveNum) % 8;

  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    let x = ARENA_W * 0.62;
    let y = ARENA_H / 2;

    if (pattern === 0) {
      // Phalanx line (3 staggered columns so 20 units space out cleanly)
      x = 1040 + (i % 3) * 205 + rng() * 65;
      y = 180 + t * (ARENA_H - 360);
    } else if (pattern === 1) {
      // Pincer top & bottom flank (2 staggered rows per side)
      const top = i % 2 === 0;
      const sideIdx = Math.floor(i / 2);
      const col = sideIdx % 5;
      const row = Math.floor(sideIdx / 5);
      x = 760 + col * 205 + rng() * 60;
      y = top ? 170 + row * 125 + rng() * 55 : ARENA_H - 170 - row * 125 - rng() * 55;
    } else if (pattern === 2) {
      // Ring ambush around arena center-right
      const ang = (i / count) * Math.PI * 2 + rng() * 0.2;
      const ringScale = i % 2 === 0 ? 1 : 0.72;
      x = 1160 + Math.cos(ang) * 440 * ringScale;
      y = ARENA_H / 2 + Math.sin(ang) * 360 * ringScale;
    } else if (pattern === 3) {
      // Crescent arc
      const ang = -Math.PI * 0.44 + t * Math.PI * 0.88;
      const arcShift = (i % 2) * 145;
      x = 980 + arcShift + Math.cos(ang) * 520;
      y = ARENA_H / 2 + Math.sin(ang) * 405;
    } else if (pattern === 4) {
      // Spearhead V-wedge
      const distFromTip = Math.abs(t - 0.5) * 2;
      x = 840 + distFromTip * 760 + rng() * 55;
      y = 180 + t * (ARENA_H - 360);
    } else if (pattern === 5) {
      // Four-corner crossfire + center
      const corner = i % 4;
      const depth = Math.floor(i / 4) * 75;
      x = corner < 2 ? 760 + depth + rng() * 90 : ARENA_W - 460 + rng() * 160;
      y = corner % 2 === 0 ? 185 + (i % 3) * 65 + rng() * 65 : ARENA_H - 185 - (i % 3) * 65 - rng() * 65;
    } else if (pattern === 6) {
      // Twin flanking squads (clean grid per wing)
      const half = Math.ceil(count / 2);
      const upper = i < half;
      const idx = upper ? i : i - half;
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      x = 840 + col * 190 + rng() * 55;
      y = upper ? 190 + row * 128 + rng() * 50 : ARENA_H - 190 - row * 128 - rng() * 50;
    } else {
      // Scattered dynamic hunt
      x = 800 + rng() * (ARENA_W - 970);
      y = 175 + rng() * (ARENA_H - 350);
    }

    positions.push({
      x: Math.round(Math.max(540, Math.min(ARENA_W - 145, x))),
      y: Math.round(Math.max(155, Math.min(ARENA_H - 155, y))),
    });
  }

  return positions;
}

export function getLevelConfig(rawLevel: number): GeneratedLevel {
  const safeRaw = Number.isFinite(rawLevel) ? rawLevel : 1;
  const level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(safeRaw)));
  const rng = mulberry32(((level * 2654435761) ^ 0x9e3779b9) >>> 0);

  const tierInfo = getDangerTierInfo(level);
  const dangerTier = tierInfo.tier;
  const tierIdx = dangerTier - 1;
  const withinTierNorm = ((level - 1) % TIER_LEVEL_SPAN) / (TIER_LEVEL_SPAN - 1);
  const earlyNorm = Math.min(1, (level - 1) / 4999);

  const isMilestone100 = level % 100 === 0;
  const isMilestone50 = level % 50 === 0;
  const isMilestone25 = false;
  const isMilestone10 = level % 10 === 0;
  const isMilestone5 = level % 5 === 0;
  const isBossLevel = isMilestone10;
  const isGiantWave = false;
  const giantTier = Math.floor(level / 10);
  const bossArchetype = isBossLevel ? getBossArchetypeForLevel(level) : null;

  // Rotate biomes smoothly every 5 levels (10th-level Titan Monsters play in the dramatic Temple)
  const biomeCycle: BiomeKind[] = ['meadow', 'mangrove', 'temple'];
  const biome: BiomeKind = isBossLevel
    ? 'temple'
    : dangerTier >= 3 && level % 3 === 0
    ? 'temple'
    : biomeCycle[(Math.floor((level - 1) / 5) + Math.floor(rng() * 2)) % biomeCycle.length];

  // Shift color palette dynamically per level + dramatic 10th-level Boss themes
  const baseThemeIndex = isMilestone100
    ? 10
    : isMilestone50
    ? 8
    : isMilestone10
    ? (9 + ((Math.floor(level / 10) - 1) % 2)) % LEVEL_THEMES.length
    : dangerTier >= 3
    ? 7
    : dangerTier === 2
    ? 9
    : (Math.floor((level - 1) / 3) + Math.floor(rng() * 8)) % 8;
  const theme = buildDynamicTheme(level, LEVEL_THEMES[baseThemeIndex], rng, isBossLevel, dangerTier);

  const titleBn = bossArchetype
    ? bossArchetype.nameBn
    : isMilestone5
    ? 'নতুন পরিবেশ ও চমক'
    : biome === 'meadow'
    ? 'সবুজ মাঠ ও ঘাট'
    : biome === 'mangrove'
    ? 'জলের ধারা ও বন'
    : 'সন্ধ্যার মন্দির';

  const titleEn = bossArchetype
    ? bossArchetype.nameEn
    : isMilestone5
    ? 'Shifting Horizon'
    : biome === 'meadow'
    ? 'Emerald Meadow'
    : biome === 'mangrove'
    ? 'Flowing Grove'
    : 'Storm Temple';

  const hasWave4 = !isBossLevel;
  const hasWave5 = !isBossLevel;
  const waveCountTextBn = '৫';
  const waveCountTextEn = '5';

  const objectiveBn = bossArchetype
    ? `${bossArchetype.nameBn} ও প্রহরীদের হারাও (${bossArchetype.traitBn})`
    : `${waveCountTextBn} ওয়েভের শত্রু সরাও ও দীপ জ্বালাও`;
  const objectiveEn = bossArchetype
    ? `Defeat ${bossArchetype.nameEn} (${bossArchetype.traitEn})`
    : `Clear ${waveCountTextEn} Waves & Light Braziers`;

  const pillars = buildUniquePillars(level, rng, isBossLevel);

  // Unique brazier layout per level (2 to 4 braziers) scaled cleanly for expanded 1960x1220 arena
  const brazierCount = isBossLevel ? 4 : level <= 4 ? 2 : level <= 20 ? 3 : 4;
  const braziers: { x: number; y: number; r: number }[] = [];
  if (isBossLevel) {
    braziers.push(
      { x: 290, y: 215, r: 22 },
      { x: 290, y: ARENA_H - 215, r: 22 },
      { x: ARENA_W - 290, y: 215, r: 22 },
      { x: ARENA_W - 290, y: ARENA_H - 215, r: 22 }
    );
  } else {
    const patternOffset = (level % 3) * 0.45;
    for (let i = 0; i < brazierCount; i++) {
      const bx = 440 + ((i + 0.5) / brazierCount) * (ARENA_W - 780) + (rng() - 0.5) * 110;
      const topOrBot = (i + (level % 2)) % 2 === 0;
      const by = topOrBot
        ? 205 + rng() * 170 + patternOffset * 24
        : ARENA_H - 205 - rng() * 170 - patternOffset * 24;
      braziers.push({ x: Math.round(bx), y: Math.round(by), r: 22 });
    }
  }

  // Unique wind currents & flow boosts across expanded bounds
  const windSign = rng() > 0.5 ? 1 : -1;
  const windStreams = [
    {
      x: 340 + Math.round(rng() * 240),
      y: 230 + Math.round(rng() * 220),
      w: 390 + Math.round(rng() * 90),
      h: 136,
      dirX: 0.92,
      dirY: 0.28 * windSign,
      phase: rng() * 4,
    },
    {
      x: 960 + Math.round(rng() * 320),
      y: ARENA_H - 430 - Math.round(rng() * 150),
      w: 400 + Math.round(rng() * 80),
      h: 136,
      dirX: 0.9,
      dirY: -0.3 * windSign,
      phase: rng() * 4,
    },
  ];

  const boostCount = isMilestone100 ? 4 : isMilestone5 || isBossLevel ? 3 : 2;
  const flowBoosts: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < boostCount; i++) {
    flowBoosts.push({
      x: Math.round(500 + (i / Math.max(1, boostCount - 1)) * (ARENA_W - 880) + (rng() - 0.5) * 110),
      y: Math.round(240 + rng() * (ARENA_H - 480)),
      r: 22,
    });
  }

  // Balanced, engaging challenge ("slightly tough yet fair") with clear milestone spikes and Level 100+ endgame ramp
  const lvDelta = level - 1;
  const twoLevelStep = Math.floor(level / 2);
  const withinTierLevel = (lvDelta % TIER_LEVEL_SPAN) + 1;
  const isHardcore100 = level >= 100;
  const lv100Excess = Math.max(0, level - 100);
  const linearPerLevelHp = Math.min(85, lvDelta) * 0.4 + Math.max(0, lvDelta - 85) * 0.15;
  const powerPerLevelHp = Math.pow(Math.min(150, lvDelta), 1.13) * 0.125;
  const tailSqrtHp = Math.sqrt(Math.max(0, withinTierLevel - 1)) * 0.6;
  const twoStepDurabilityBonus = Math.min(60, twoLevelStep) * 0.38;

  const tierSpeedBoost = Math.min(0.76, tierIdx * 0.21 + Math.sqrt(tierIdx) * 0.12);
  const perLevelSpeedRamp = Math.min(0.76, lvDelta * 0.028) + Math.min(0.62, Math.sqrt(lvDelta) * 0.088);
  const baseSpeedMult =
    1.2 + perLevelSpeedRamp + withinTierNorm * 0.18 + tierSpeedBoost + lvDelta * 0.0018;
  const enemySpeedMult = isHardcore100
    ? Math.min(3.65, baseSpeedMult + 0.44 + Math.min(0.38, lv100Excess * 0.0025))
    : Math.min(3.05, Math.max(1.2, baseSpeedMult));

  const tierHpBoost = 1 + tierIdx * 1.48 + Math.pow(tierIdx, 1.32) * 0.82;
  const baseHpMult =
    (1.0 + linearPerLevelHp + powerPerLevelHp + tailSqrtHp + twoStepDurabilityBonus + withinTierNorm * 2.0) *
    tierHpBoost *
    17.2;
  const enemyHpMult = isHardcore100
    ? baseHpMult * (2.2 + Math.min(3.2, lv100Excess * 0.019 + Math.sqrt(lv100Excess) * 0.1))
    : baseHpMult;

  const perLevelFireRamp = Math.min(1.05, lvDelta * 0.032) + Math.min(0.88, Math.sqrt(lvDelta) * 0.1);
  const baseFireMult =
    (1.24 + perLevelFireRamp + withinTierNorm * 0.25 + lvDelta * 0.0022) *
    (1 + Math.min(1.55, tierIdx * 0.35));
  const enemyFireRateMult = isHardcore100
    ? Math.min(5.0, baseFireMult * (1.35 + Math.min(0.45, lv100Excess * 0.003)))
    : Math.min(3.7, baseFireMult);

  const perLevelDmgRamp = Math.min(95, lvDelta) * 0.072 + Math.sqrt(lvDelta) * 0.24;
  const baseDmgMult =
    3.25 + perLevelDmgRamp + Math.min(2.8, tierIdx * 0.72 + withinTierNorm * 0.32);
  const milestoneDmgBoost = isBossLevel
    ? 1 + Math.min(0.48, Math.floor(level / 10) * 0.05)
    : 1;
  const enemyDamageMult = isHardcore100
    ? Math.min(17.5, baseDmgMult * milestoneDmgBoost * (1.52 + Math.min(0.95, lv100Excess * 0.0055)))
    : Math.min(11.0, baseDmgMult * milestoneDmgBoost);

  const baseBulletSpd =
    1.14 +
    Math.min(0.46, lvDelta * 0.018) +
    Math.min(0.46, Math.sqrt(lvDelta) * 0.065) +
    tierIdx * 0.16 +
    withinTierNorm * 0.12;
  const bulletSpeedMult = isHardcore100
    ? Math.min(2.75, baseBulletSpd + 0.28 + Math.min(0.3, lv100Excess * 0.0022))
    : Math.min(2.3, baseBulletSpd);

  const levelDensityTier =
    level >= 24 ? 5 : level >= 12 ? 4 : level >= 5 ? 3 : level >= 2 ? 2 : 1;
  const bulletDensityBonus = isHardcore100
    ? Math.min(10, levelDensityTier + Math.min(3, tierIdx) + 3)
    : Math.min(8, levelDensityTier + Math.min(2, tierIdx) + (withinTierNorm > 0.5 && dangerTier >= 2 ? 1 : 0));

  const clampedGiantForScale = Math.min(2500, giantTier);
  const largeEnemyScaleMult =
    1.0 +
    Math.min(1.05, twoLevelStep * 0.11) +
    Math.sqrt(clampedGiantForScale / 2500) * 1.15 +
    Math.min(1.2, tierIdx * 0.45);

  const wave1: { kind: EnemyKind; x: number; y: number }[] = [];
  const wave2: { kind: EnemyKind; x: number; y: number }[] = [];
  const wave3: { kind: EnemyKind; x: number; y: number }[] = [];
  const waves: { kind: EnemyKind; x: number; y: number }[][] = [];

  if (isBossLevel && bossArchetype) {
    wave1.push({ kind: 'boss', x: ARENA_W - 410, y: ARENA_H / 2 });
    wave1.push({ kind: bossArchetype.guardKinds[0], x: ARENA_W - 580, y: 260 });
    wave1.push({ kind: bossArchetype.guardKinds[1], x: ARENA_W - 320, y: 220 });
    wave1.push({ kind: 'stalker', x: ARENA_W - 320, y: ARENA_H - 220 });
    wave1.push({ kind: level >= 20 ? 'healer' : 'predictor', x: ARENA_W - 430, y: 340 });
    if (level >= 10) {
      wave1.push({ kind: 'spitter', x: ARENA_W - 440, y: ARENA_H - 340 });
      wave1.push({ kind: level >= 20 ? 'giant_shooter' : 'shielded', x: ARENA_W - 640, y: ARENA_H - 270 });
    }
    if (level >= 30 || isMilestone50 || isMilestone100 || dangerTier >= 2) {
      wave1.push({ kind: level >= 40 || dangerTier >= 3 ? 'titan' : 'giant_shooter', x: ARENA_W - 690, y: ARENA_H - 360 });
    }
    if (level >= 50 || dangerTier >= 2) {
      wave1.push({ kind: 'titan', x: ARENA_W - 620, y: 215 });
    }
    if (level >= 70 || dangerTier >= 3) {
      wave1.push({ kind: 'giant_shooter', x: ARENA_W - 510, y: ARENA_H - 220 });
    }
    if (isHardcore100) {
      wave1.push({ kind: 'titan', x: ARENA_W - 680, y: 240 });
      wave1.push({ kind: 'healer', x: ARENA_W - 520, y: ARENA_H / 2 + 190 });
    }
    waves.push(wave1);
  } else {
    // Normal levels spawn exactly 5 medium-sized enemies + 15 small-sized enemies per wave (20 total)
    const mediumPerWave = 5;
    const smallPerWave = 15;
    const waveTotalCount = mediumPerWave + smallPerWave;

    const w1Count = waveTotalCount;
    const w2Count = waveTotalCount;
    const w3Count = waveTotalCount;
    const w4Count = hasWave4 ? waveTotalCount : 0;
    const w5Count = hasWave5 ? waveTotalCount : 0;

    // Seeded squad bias per level so each level feels tactically distinct
    const squadBias = (level + Math.floor(rng() * 7)) % 5;

    const pickSmallEnemyForLevel = (waveNum: 1 | 2 | 3 | 4 | 5, slot: number): EnemyKind => {
      if (level === 1) {
        const seq1: EnemyKind[] = ['stalker', 'predictor', 'wisp', 'stalker', 'spitter'];
        const seq2: EnemyKind[] = ['shielded', 'predictor', 'splitter', 'stalker', 'wisp'];
        const seq3: EnemyKind[] = ['healer', 'shielded', 'splitter', 'predictor', 'stalker'];
        const pool = waveNum === 1 ? seq1 : waveNum === 2 ? seq2 : seq3;
        return pool[slot % pool.length] ?? 'stalker';
      }
      if (level === 2) {
        const pool: EnemyKind[] = ['stalker', 'predictor', 'shielded', 'splitter', 'healer', 'spitter'];
        return pool[(slot + waveNum) % pool.length];
      }
      if (level === 3) {
        const pool: EnemyKind[] = ['stalker', 'predictor', 'shielded', 'splitter', 'healer', 'spitter'];
        return pool[(slot + waveNum * 2) % pool.length];
      }

      const roll = rng();
      const aggroNorm = Math.max(earlyNorm, Math.min(1, tierIdx * 0.45 + withinTierNorm));
      const healerChance = waveNum >= 2 ? Math.min(0.22, 0.11 + aggroNorm * 0.09) : 0.07;
      const splitterChance = (squadBias === 1 ? 0.24 : 0.15) + aggroNorm * 0.06;
      const shieldedChance = (squadBias === 2 ? 0.24 : 0.15) + aggroNorm * 0.06;
      const predictorChance = (squadBias === 3 ? 0.27 : 0.18) + aggroNorm * 0.07;
      const spitterChance = (squadBias === 4 ? 0.19 : 0.13) + (dangerTier >= 2 ? 0.03 : 0);
      const stalkerChance = squadBias === 0 ? 0.24 : 0.18;

      let acc = healerChance;
      if (roll < acc) return 'healer';
      acc += splitterChance;
      if (roll < acc) return 'splitter';
      acc += shieldedChance;
      if (roll < acc) return 'shielded';
      acc += predictorChance;
      if (roll < acc) return 'predictor';
      acc += spitterChance;
      if (roll < acc) return 'spitter';
      acc += stalkerChance;
      if (roll < acc) return 'stalker';
      return 'wisp';
    };

    const pickMediumEnemyForWave = (waveNum: 1 | 2 | 3 | 4 | 5, mediumIdx: number): EnemyKind => {
      if (isHardcore100 && (mediumIdx === 0 || (waveNum >= 3 && mediumIdx === 3))) {
        return 'titan';
      }
      return (waveNum + mediumIdx + level) % 2 === 0 ? 'brute' : 'giant_shooter';
    };

    const populateWave = (
      target: { kind: EnemyKind; x: number; y: number }[],
      waveNum: 1 | 2 | 3 | 4 | 5,
      count: number,
      formationId: number
    ) => {
      const positions = buildFormationPositions(count, Math.min(4, waveNum) as 1 | 2 | 3 | 4, formationId, rng);
      let mediumCursor = 0;
      let smallCursor = 0;
      positions.forEach((pos, idx) => {
        // Place the 5 medium enemies evenly at every 4th slot (0, 4, 8, 12, 16) and the 15 small enemies in the remaining slots
        const isMediumSlot = idx % 4 === 0 && mediumCursor < mediumPerWave;
        const kind = isMediumSlot
          ? pickMediumEnemyForWave(waveNum, mediumCursor++)
          : pickSmallEnemyForLevel(waveNum, smallCursor++);
        target.push({ kind, ...pos });
      });
    };

    // Higher levels prefer tighter flanking/ambush formations (1: pincer, 2: ring ambush, 5: four-corner crossfire, 6: twin flanks)
    const rawFormation = (level * 3 + Math.floor(rng() * 8)) % 8;
    const tightFormations = [1, 2, 4, 5, 6];
    const formationId =
      dangerTier >= 2 || level >= 8
        ? tightFormations[(level + Math.floor(rng() * 5)) % tightFormations.length]
        : rawFormation;

    populateWave(wave1, 1, w1Count, formationId);
    populateWave(wave2, 2, w2Count, (formationId + 1) % 8);
    populateWave(wave3, 3, w3Count, (formationId + 2) % 8);

    waves.push(wave1, wave2, wave3);

    if (hasWave4 && w4Count > 0) {
      const wave4: { kind: EnemyKind; x: number; y: number }[] = [];
      populateWave(wave4, 4, w4Count, (formationId + 3) % 8);
      waves.push(wave4);
    }

    if (hasWave5 && w5Count > 0) {
      const wave5: { kind: EnemyKind; x: number; y: number }[] = [];
      populateWave(wave5, 5, w5Count, formationId);
      waves.push(wave5);
    }
  }

  const hasHazards = true;
  const baseHazardInterval = Math.max(
    1.25,
    4.15 - Math.min(1.75, Math.sqrt(Math.max(0, level - 1)) * 0.25) - Math.sqrt(earlyNorm) * 0.8 - tierIdx * 0.5 - withinTierNorm * 0.3
  );
  const hazardInterval = isHardcore100 ? Math.max(0.95, baseHazardInterval * 0.78) : baseHazardInterval;

  return {
    level,
    dangerTier,
    tierNameEn: tierInfo.nameEn,
    tierNameBn: tierInfo.nameBn,
    tierColor: tierInfo.color,
    biome,
    theme,
    isMilestone5,
    isMilestone10,
    isMilestone25,
    isMilestone50,
    isMilestone100,
    isBossLevel,
    isGiantWave,
    giantTier,
    largeEnemyScaleMult,
    titleBn,
    titleEn,
    objectiveBn,
    objectiveEn,
    pillars,
    braziers,
    windStreams,
    flowBoosts,
    wave1,
    wave2,
    wave3,
    waves,
    enemySpeedMult,
    enemyHpMult,
    enemyFireRateMult,
    enemyDamageMult,
    bulletSpeedMult,
    bulletDensityBonus,
    hasHazards,
    hazardInterval,
  };
}

/**
 * Independent 50-Player Hard Survival Arena — completely separate from normal levels.
 * Spawns 50 relentless elite foes across 3 escalating waves (16 + 17 + 17 = 50),
 * culminating in Titans, Healers, Spitters, Predictors, and an Armored Boss.
 */
export function getGroup50ArenaConfig(): GeneratedLevel {
  const rng = mulberry32(0x50a4e9a1);
  const dangerTier = 3;
  const tierInfo = getDangerTierInfo(200001);
  const baseTheme = LEVEL_THEMES[10] ?? LEVEL_THEMES[7];
  const theme: LevelTheme = {
    ...baseTheme,
    nameBn: '৫০ জন কঠিন এরিনা',
    nameEn: '50-Player Crimson Arena',
    accentColor: '#FB7185',
    borderColor: 'rgba(251, 113, 133, 0.72)',
  };

  const pillars = buildUniquePillars(50, rng, false);
  const braziers: { x: number; y: number; r: number }[] = [
    { x: 310, y: 225, r: 22 },
    { x: 310, y: ARENA_H - 225, r: 22 },
    { x: ARENA_W - 310, y: 225, r: 22 },
    { x: ARENA_W - 310, y: ARENA_H - 225, r: 22 },
  ];

  const windStreams = [
    {
      x: 420,
      y: 250,
      w: 440,
      h: 138,
      dirX: 0.94,
      dirY: 0.24,
      phase: 0.6,
    },
    {
      x: 1020,
      y: ARENA_H - 420,
      w: 440,
      h: 138,
      dirX: 0.92,
      dirY: -0.26,
      phase: 2.1,
    },
  ];

  const flowBoosts: { x: number; y: number; r: number }[] = [
    { x: 520, y: ARENA_H / 2 - 220, r: 22 },
    { x: 980, y: ARENA_H / 2, r: 22 },
    { x: 1420, y: ARENA_H / 2 + 220, r: 22 },
  ];

  // Wave 1: 16 combatants (3 heavy/medium + 13 relentless hunters)
  const w1Kinds: EnemyKind[] = [
    'giant_shooter', 'stalker', 'predictor', 'shielded',
    'brute', 'spitter', 'healer', 'splitter',
    'titan', 'stalker', 'predictor', 'shielded',
    'spitter', 'splitter', 'healer', 'stalker',
  ];
  // Wave 2: 17 combatants (5 heavy/medium + 12 relentless elites)
  const w2Kinds: EnemyKind[] = [
    'titan', 'giant_shooter', 'brute', 'healer',
    'predictor', 'splitter', 'shielded', 'spitter',
    'giant_shooter', 'stalker', 'healer', 'predictor',
    'brute', 'splitter', 'shielded', 'spitter',
    'stalker',
  ];
  // Wave 3: 17 combatants (Final Boss + 2 Titans + 2 Giant Shooters + 2 Brutes + Elite Squadron) = 50 TOTAL
  const w3Kinds: EnemyKind[] = [
    'boss', 'titan', 'giant_shooter', 'healer',
    'shielded', 'predictor', 'splitter', 'spitter',
    'titan', 'brute', 'healer', 'giant_shooter',
    'brute', 'predictor', 'splitter', 'stalker',
    'shielded',
  ];

  const mapWave = (kinds: EnemyKind[], waveNum: number, formId: number): { kind: EnemyKind; x: number; y: number }[] => {
    const pos = buildFormationPositions(kinds.length, waveNum, formId, rng);
    return kinds.map((kind, idx) => ({
      kind,
      x: kind === 'boss' ? ARENA_W - 360 : pos[idx].x,
      y: kind === 'boss' ? ARENA_H / 2 : pos[idx].y,
    }));
  };

  const wave1 = mapWave(w1Kinds, 1, 2);
  const wave2 = mapWave(w2Kinds, 2, 5);
  const wave3 = mapWave(w3Kinds, 3, 1);

  return {
    level: 50,
    dangerTier,
    tierNameEn: tierInfo.nameEn,
    tierNameBn: tierInfo.nameBn,
    tierColor: theme.accentColor,
    biome: 'temple',
    theme,
    isMilestone5: true,
    isMilestone10: false,
    isMilestone25: true,
    isMilestone50: true,
    isMilestone100: false,
    isBossLevel: false,
    isGiantWave: true,
    isGroup50Battle: true,
    giantTier: 6,
    largeEnemyScaleMult: 1.48,
    titleBn: '৫০ জন কঠিন এরিনা',
    titleEn: '50-Player Hard Arena',
    objectiveBn: '৫০ জন ভয়ংকর শত্রুকে হারাও ও ৪টি দীপ জ্বালাও',
    objectiveEn: 'Defeat all 50 furious combatants & light 4 braziers',
    pillars,
    braziers,
    windStreams,
    flowBoosts,
    wave1,
    wave2,
    wave3,
    waves: [wave1, wave2, wave3],
    enemySpeedMult: 2.38,
    enemyHpMult: 980,
    enemyFireRateMult: 2.65,
    enemyDamageMult: 11.5,
    bulletSpeedMult: 1.88,
    bulletDensityBonus: 6,
    hasHazards: true,
    hazardInterval: 1.25,
  };
}
