import { ProjectileVisualStyle } from './types';

export interface ProjectilePowerProfile {
  style: ProjectileVisualStyle;
  /** Strictly unique multiplier across all 22 bullet types so no two share identical power output */
  powerMult: number;
  /** Subtle velocity signature for distinct bullet feel */
  speedFactor: number;
  /** True for named/special bullets & Tier 1 bombs */
  isSpecial: boolean;
  nameEn: string;
  nameBn: string;
}

/** Slight power bonus for outer/flanking side shots in multi-shot spreads */
export const SIDE_SHOT_POWER_MULT = 1.14;

/** Slight power bonus for outer/flanking side bombs without overpowering large vs small bomb roles */
export const SIDE_BOMB_POWER_MULT = 1.08;

/** Slight power bonus for Left & Right side Wingman shooter drones */
export const SIDE_DRONE_POWER_MULT = 1.16;

/**
 * Single source of truth for all 22 distinct projectile types.
 * Every bullet style has its own unique `powerMult` value (zero duplicates),
 * with side/special & named bullets slightly stronger than baseline shots.
 */
export const PROJECTILE_POWER_PROFILES: Record<ProjectileVisualStyle, ProjectilePowerProfile> = {
  // Baseline & Classic Tier 3 Bullets (1.00 – 1.15)
  orb: {
    style: 'orb',
    powerMult: 1.0,
    speedFactor: 1.0,
    isSpecial: false,
    nameEn: 'Standard Energy Orb',
    nameBn: 'সাধারণ এনার্জি অর্ব',
  },
  twin_needle: {
    style: 'twin_needle',
    powerMult: 1.02,
    speedFactor: 1.05,
    isSpecial: false,
    nameEn: 'Twin Needle Bolt',
    nameBn: 'যুগল সুঁচ বোল্ট',
  },
  seeker_dart: {
    style: 'seeker_dart',
    powerMult: 1.05,
    speedFactor: 1.01,
    isSpecial: true,
    nameEn: 'Homing Seeker Dart',
    nameBn: 'লক্ষ্যভেদী সিকার ডার্ট',
  },
  crescent_blade: {
    style: 'crescent_blade',
    powerMult: 1.07,
    speedFactor: 0.99,
    isSpecial: true,
    nameEn: 'Crescent Boomerang Blade',
    nameBn: 'বক্র বুমেরাং ব্লেড',
  },
  pierce_bolt: {
    style: 'pierce_bolt',
    powerMult: 1.09,
    speedFactor: 1.08,
    isSpecial: true,
    nameEn: 'Piercing Rail Bolt',
    nameBn: 'ভেদী রেল বোল্ট',
  },
  shock_orb: {
    style: 'shock_orb',
    powerMult: 1.11,
    speedFactor: 0.97,
    isSpecial: true,
    nameEn: 'Concussion Shock Orb',
    nameBn: 'শক-ওয়েভ অর্ব',
  },
  chain_arc: {
    style: 'chain_arc',
    powerMult: 1.13,
    speedFactor: 1.07,
    isSpecial: true,
    nameEn: 'Plasma Chain Arc',
    nameBn: 'প্লাজমা চেইন আর্ক',
  },
  vortex_star: {
    style: 'vortex_star',
    powerMult: 1.15,
    speedFactor: 1.03,
    isSpecial: true,
    nameEn: 'Vortex Spiral Star',
    nameBn: 'ঘূর্ণি স্পাইরাল স্টার',
  },

  // Tier 2 Elite Apex Special Bullets (1.12 – 1.18)
  apex_lance: {
    style: 'apex_lance',
    powerMult: 1.12,
    speedFactor: 1.1,
    isSpecial: true,
    nameEn: 'Apex Spear Lance',
    nameBn: 'অ্যাপেক্স বর্শা গুলি',
  },
  solar_comet: {
    style: 'solar_comet',
    powerMult: 1.14,
    speedFactor: 1.02,
    isSpecial: true,
    nameEn: 'Solar Comet Core',
    nameBn: 'সোলার ধূমকেতু গুলি',
  },
  tempest_spark: {
    style: 'tempest_spark',
    powerMult: 1.16,
    speedFactor: 1.12,
    isSpecial: true,
    nameEn: 'Tempest Arc Spark',
    nameBn: 'টেম্পেস্ট বিদ্যুৎ গুলি',
  },
  halo_glaive: {
    style: 'halo_glaive',
    powerMult: 1.18,
    speedFactor: 1.04,
    isSpecial: true,
    nameEn: 'Halo Star Glaive',
    nameBn: 'হ্যালো গ্লেইভ চক্র',
  },

  // Tier 1 Named Heavy Bomb Warheads (#001–#010, all distinct unique multipliers)
  depth_bomb: {
    style: 'depth_bomb',
    powerMult: 1.04,
    speedFactor: 0.98,
    isSpecial: true,
    nameEn: 'Abyssal Depth Bomb',
    nameBn: 'অতল ডেপথ বোমা',
  },
  gale_bomb: {
    style: 'gale_bomb',
    powerMult: 1.06,
    speedFactor: 1.04,
    isSpecial: true,
    nameEn: 'Gale Cyclone Bomb',
    nameBn: 'ঘূর্ণি বায়ু বোমা',
  },
  cryo_bomb: {
    style: 'cryo_bomb',
    powerMult: 1.08,
    speedFactor: 1.0,
    isSpecial: true,
    nameEn: 'Cryo Shard Bomb',
    nameBn: 'তুষার শার্ড বোমা',
  },
  prism_bomb: {
    style: 'prism_bomb',
    powerMult: 1.1,
    speedFactor: 1.02,
    isSpecial: true,
    nameEn: 'Prism Radiant Bomb',
    nameBn: 'প্রিজম রশ্মি বোমা',
  },
  saw_bomb: {
    style: 'saw_bomb',
    powerMult: 1.17,
    speedFactor: 1.03,
    isSpecial: true,
    nameEn: 'Serrated Saw Bomb',
    nameBn: 'করাত-চক্র বোমা',
  },
  storm_bomb: {
    style: 'storm_bomb',
    powerMult: 1.19,
    speedFactor: 1.06,
    isSpecial: true,
    nameEn: 'Thunder Storm Bomb',
    nameBn: 'বজ্র ঝড় বোমা',
  },
  solar_bomb: {
    style: 'solar_bomb',
    powerMult: 1.2,
    speedFactor: 0.99,
    isSpecial: true,
    nameEn: 'Solar Flare Bomb',
    nameBn: 'সোলার ফ্লেয়ার বোমা',
  },
  magma_bomb: {
    style: 'magma_bomb',
    powerMult: 1.21,
    speedFactor: 0.97,
    isSpecial: true,
    nameEn: 'Dragon Magma Bomb',
    nameBn: 'ড্রাগন ম্যাগমা বোমা',
  },
  void_bomb: {
    style: 'void_bomb',
    powerMult: 1.22,
    speedFactor: 1.01,
    isSpecial: true,
    nameEn: 'Void Singularity Bomb',
    nameBn: 'শূন্যতা সিঙ্গুলারিটি বোমা',
  },
  cosmic_bomb: {
    style: 'cosmic_bomb',
    powerMult: 1.24,
    speedFactor: 1.05,
    isSpecial: true,
    nameEn: 'Cosmic Nova Bomb',
    nameBn: 'কসমিক নোভা বোমা',
  },
  twin_valkyrie_bomb: {
    style: 'twin_valkyrie_bomb',
    powerMult: 1.25,
    speedFactor: 1.07,
    isSpecial: true,
    nameEn: 'Sun-Wing Valkyrie Twin Bomb',
    nameBn: 'সোনালী ডানা ভ্যালকিরি বোমা',
  },
  twin_mega_bomb: {
    style: 'twin_mega_bomb',
    powerMult: 1.26,
    speedFactor: 1.05,
    isSpecial: true,
    nameEn: 'Aqua Sovereign Torpedo Bomb',
    nameBn: 'অ্যাকোয়া টর্পেডো বিশাল বোমা',
  },
  twin_aurora_bomb: {
    style: 'twin_aurora_bomb',
    powerMult: 1.27,
    speedFactor: 1.1,
    isSpecial: true,
    nameEn: 'Aurora Shuriken Twin Bomb',
    nameBn: 'অরোরা ঘূর্ণি শুরিকেন বোমা',
  },
  twin_jade_bomb: {
    style: 'twin_jade_bomb',
    powerMult: 1.28,
    speedFactor: 1.06,
    isSpecial: true,
    nameEn: 'Emerald Drill Siege Bomb',
    nameBn: 'সবুজ ড্রিল সিইজ বোমা',
  },
  twin_sky_bomb: {
    style: 'twin_sky_bomb',
    powerMult: 1.29,
    speedFactor: 1.09,
    isSpecial: true,
    nameEn: 'Sapphire Twin-Spear Bomb',
    nameBn: 'নীলকান্ত বর্শা বোমা',
  },
  twin_solar_bomb: {
    style: 'twin_solar_bomb',
    powerMult: 1.3,
    speedFactor: 1.04,
    isSpecial: true,
    nameEn: 'Dawn Solar Nuke Bomb',
    nameBn: 'সূর্য-বিস্ফোরণ নিউক বোমা',
  },
  twin_pearl_bomb: {
    style: 'twin_pearl_bomb',
    powerMult: 1.31,
    speedFactor: 1.08,
    isSpecial: true,
    nameEn: 'Pearl Halo Ring Bomb',
    nameBn: 'মুক্তা-বলয় হ্যালো বোমা',
  },
  twin_cyclone_bomb: {
    style: 'twin_cyclone_bomb',
    powerMult: 1.32,
    speedFactor: 1.07,
    isSpecial: true,
    nameEn: 'Mint Cyclone Vortex Bomb',
    nameBn: 'পুদিনা ঘূর্ণিঝড় বোমা',
  },
  twin_amber_bomb: {
    style: 'twin_amber_bomb',
    powerMult: 1.33,
    speedFactor: 1.05,
    isSpecial: true,
    nameEn: 'Amber Spiked Mine Bomb',
    nameBn: 'অ্যাম্বার কাঁটা-মাইন বোমা',
  },
  twin_zenith_bomb: {
    style: 'twin_zenith_bomb',
    powerMult: 1.35,
    speedFactor: 1.11,
    isSpecial: true,
    nameEn: 'Celestial Zenith Omega Bomb',
    nameBn: 'মহাজাগতিক জেনিথ ওমেগা বোমা',
  },
};

export function getProjectilePowerProfile(style?: ProjectileVisualStyle): ProjectilePowerProfile {
  return (style && PROJECTILE_POWER_PROFILES[style]) || PROJECTILE_POWER_PROFILES.orb;
}
