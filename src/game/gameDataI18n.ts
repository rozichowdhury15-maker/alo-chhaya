import { AchievementDefinition } from './achievements';
import { BossArchetype, getBossArchetypeForLevel } from './bossArchetypes';
import { CHARACTER_BUNDLES, getBundleById } from './bundles';
import {
  getDynamicBundleName,
  normalizeLanguageCode,
  setBundleCatalogForHydration,
  t,
  td,
  TranslationKey,
} from './languages';
import { RelicDefinition } from './relics';
import {
  DailyQuest,
  Language,
  MailMessage,
  ProjectileVisualStyle,
  RewardItem,
  ShooterBundle,
  TechUpgradeId,
  WingmanDrone,
} from './types';

// Register all 230 bundle English names once so runtime hydration can localize non-featured languages automatically.
setBundleCatalogForHydration(
  Object.fromEntries(CHARACTER_BUNDLES.map((b) => [b.id, b.name]))
);

const DRONE_ID_TO_KEYS: Record<string, { name: TranslationKey; role: TranslationKey }> = {
  drone_pulse: { name: 'dronePulseName', role: 'dronePulseRole' },
  drone_blaze: { name: 'droneBlazeName', role: 'droneBlazeRole' },
  drone_cryo: { name: 'droneCryoName', role: 'droneCryoRole' },
  drone_crimson: { name: 'droneCrimsonName', role: 'droneCrimsonRole' },
  drone_emerald: { name: 'droneEmeraldName', role: 'droneEmeraldRole' },
  drone_void: { name: 'droneVoidName', role: 'droneVoidRole' },
  drone_storm: { name: 'droneStormName', role: 'droneStormRole' },
  drone_nova: { name: 'droneNovaName', role: 'droneNovaRole' },
};

const TECH_ID_TO_KEYS: Record<
  TechUpgradeId,
  { name: TranslationKey; desc: TranslationKey; bonus: TranslationKey }
> = {
  weapon_power: { name: 'techWeaponName', desc: 'techWeaponDesc', bonus: 'techWeaponBonus' },
  shield_matrix: { name: 'techShieldName', desc: 'techShieldDesc', bonus: 'techShieldBonus' },
  drone_sync: { name: 'techDroneName', desc: 'techDroneDesc', bonus: 'techDroneBonus' },
  skill_core: { name: 'techSkillName', desc: 'techSkillDesc', bonus: 'techSkillBonus' },
  crit_amp: { name: 'techCritName', desc: 'techCritDesc', bonus: 'techCritBonus' },
};

const BOX_ID_TO_KEYS: Record<string, { title: TranslationKey; sub: TranslationKey }> = {
  treasure_classic: { title: 'boxTreasureClassicTitle', sub: 'boxTreasureClassicSub' },
  treasure_ultimate: { title: 'boxTreasureUltimateTitle', sub: 'boxTreasureUltimateSub' },
  squad_random_fighter: { title: 'boxSquadFighterTitle', sub: 'boxSquadFighterSub' },
  squad_drone_box: { title: 'boxSquadDroneTitle', sub: 'boxSquadDroneSub' },
  gear_evo_crate: { title: 'boxGearEvoTitle', sub: 'boxGearEvoSub' },
  gear_overdrive_pack: { title: 'boxGearOverdriveTitle', sub: 'boxGearOverdriveSub' },
};

const QUEST_ID_TO_KEY: Record<string, TranslationKey> = {
  q_defeat_30: 'questDefeat30',
  q_clear_2: 'questClear2',
  q_skill_5: 'questSkill5',
  q_box_1: 'questBox1',
};

const MAIL_ID_TO_KEYS: Record<string, { title: TranslationKey; body: TranslationKey }> = {
  mail_welcome_commander: { title: 'mailWelcomeTitle', body: 'mailWelcomeBody' },
  mail_wingman_sync: { title: 'mailWingmanTitle', body: 'mailWingmanBody' },
};

const REDEEM_CODE_TO_KEY: Record<string, TranslationKey> = {
  LIGHT2026: 'redeemLight2026',
  SHADOW500: 'redeemShadow500',
  GALAXYSQUAD: 'redeemGalaxysquad',
  FREEGEM: 'redeemFreegem',
};

const RELIC_ID_TO_KEYS: Record<string, { name: TranslationKey; desc: TranslationKey }> = {
  thunder_lantern: { name: 'relicThunderName', desc: 'relicThunderDesc' },
  gale_step: { name: 'relicGaleName', desc: 'relicGaleDesc' },
  nectar_flame: { name: 'relicNectarName', desc: 'relicNectarDesc' },
  solar_deflect: { name: 'relicSolarName', desc: 'relicSolarDesc' },
  lotus_heart: { name: 'relicLotusName', desc: 'relicLotusDesc' },
};

const ACHIEVEMENT_ID_TO_KEYS: Record<
  string,
  { title: TranslationKey; desc: TranslationKey; cat: TranslationKey }
> = {
  first_spark: { title: 'achFirstSparkTitle', desc: 'achFirstSparkDesc', cat: 'achCatProgress' },
  perfect_clear: {
    title: 'achPerfectClearTitle',
    desc: 'achPerfectClearDesc',
    cat: 'achCatMastery',
  },
  quick_finisher: {
    title: 'achQuickFinisherTitle',
    desc: 'achQuickFinisherDesc',
    cat: 'achCatSpeed',
  },
  bestiary_completionist: {
    title: 'achBestiaryTitle',
    desc: 'achBestiaryDesc',
    cat: 'achCatCollection',
  },
  combo_15: { title: 'achCombo15Title', desc: 'achCombo15Desc', cat: 'achCatCombat' },
  shield_defender: {
    title: 'achIronDefenderTitle',
    desc: 'achIronDefenderDesc',
    cat: 'achCatDefense',
  },
  flame_keeper: { title: 'achFlameKeeperTitle', desc: 'achFlameKeeperDesc', cat: 'achCatProgress' },
  boss_vanquisher: {
    title: 'achBossVanquisherTitle',
    desc: 'achBossVanquisherDesc',
    cat: 'achCatCombat',
  },
};

const BOSS_ID_TO_KEYS: Record<string, { name: TranslationKey; trait: TranslationKey }> = {
  inferno_colossus: { name: 'bossInfernoName', trait: 'bossInfernoTrait' },
  cyber_prism: { name: 'bossCyberName', trait: 'bossCyberTrait' },
  frost_leviathan: { name: 'bossFrostName', trait: 'bossFrostTrait' },
  shadow_phantom: { name: 'bossShadowName', trait: 'bossShadowTrait' },
  plasma_juggernaut: { name: 'bossPlasmaName', trait: 'bossPlasmaTrait' },
  toxic_hydra: { name: 'bossToxicName', trait: 'bossToxicTrait' },
  storm_archon: { name: 'bossStormName', trait: 'bossStormTrait' },
  abyssal_kraken: { name: 'bossAbyssalName', trait: 'bossAbyssalTrait' },
  crimson_berserker: { name: 'bossCrimsonName', trait: 'bossCrimsonTrait' },
  celestial_eclipse: { name: 'bossEclipseName', trait: 'bossEclipseTrait' },
};

const BIOME_THEME_KEYS: TranslationKey[] = [
  'biomeDawnMeadow',
  'biomeEmeraldStream',
  'biomeTwilightDusk',
  'biomeMoonlitNight',
  'biomeStormViolet',
  'biomeLotusDusk',
  'biomeCobaltMist',
  'biomeCrimsonDusk',
  'biomeGoldenSanctuary',
  'biomeEmberSanctum',
  'biomeCenturyEclipse',
];

const SERVER_MESSAGE_TO_KEY: Record<string, TranslationKey> = {
  'Server is at capacity. Please try again shortly.': 'errServerCapacity',
  'You are already in a battle.': 'errAlreadyInBattle',
  'Group lobby is full (50/50).': 'errGroupLobbyFull',
  'Too many active rooms. Please try again shortly.': 'errTooManyRooms',
  'Please enter a valid 4–10 character room code.': 'errInvalidRoomCode',
  'Room code not found or expired.': 'errRoomNotFound',
  'Host is temporarily away or switching apps. Room stays valid for 1 hour — try again in a moment!':
    'errHostAway',
  'You are hosting this room. Share the link or code with your friend!': 'errHostSelf',
  'Player is no longer online.': 'errPlayerOffline',
  'Too many pending invites. Wait a moment.': 'errTooManyInvites',
  'Challenger disconnected.': 'errChallengerDisconnected',
  'Match is no longer available.': 'errMatchUnavailable',
  'Battle arenas are currently full. Try again shortly.': 'errArenasFull',
  'Idle Timeout': 'idleTimeout',
};

export function localizeRankTitle(
  victories: number,
  lang: Language
): { title: string; color: string } {
  if (victories >= 50) return { title: t(lang, 'rankGrandmaster'), color: '#FDE047' };
  if (victories >= 25) return { title: t(lang, 'rankGalaxyCommander'), color: '#F59E0B' };
  if (victories >= 10) return { title: t(lang, 'rankStarCaptain'), color: '#38BDF8' };
  if (victories >= 3) return { title: t(lang, 'rankLightGuardian'), color: '#34D399' };
  return { title: t(lang, 'rankLightCadet'), color: '#94A3B8' };
}

export function localizeDrone(
  drone: WingmanDrone,
  lang: Language
): { name: string; role: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return { name: drone.nameBn, role: drone.roleBn };
  if (code === 'en') return { name: drone.nameEn, role: drone.roleEn };
  const keys = DRONE_ID_TO_KEYS[drone.id];
  if (!keys) return { name: drone.nameEn, role: drone.roleEn };
  return { name: t(code, keys.name), role: t(code, keys.role) };
}

export function localizeTech(
  tech: {
    id: TechUpgradeId;
    nameEn: string;
    nameBn: string;
    descEn: string;
    descBn: string;
    bonusPerLevelLabelEn: string;
    bonusPerLevelLabelBn: string;
  },
  lang: Language
): { name: string; desc: string; bonus: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') {
    return { name: tech.nameBn, desc: tech.descBn, bonus: tech.bonusPerLevelLabelBn };
  }
  if (code === 'en') {
    return { name: tech.nameEn, desc: tech.descEn, bonus: tech.bonusPerLevelLabelEn };
  }
  const keys = TECH_ID_TO_KEYS[tech.id];
  if (!keys) {
    return { name: tech.nameEn, desc: tech.descEn, bonus: tech.bonusPerLevelLabelEn };
  }
  return { name: t(code, keys.name), desc: t(code, keys.desc), bonus: t(code, keys.bonus) };
}

export function localizeShopBox(
  box: { id: string; titleEn: string; titleBn: string; subtitleEn: string; subtitleBn: string },
  lang: Language
): { title: string; subtitle: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return { title: box.titleBn, subtitle: box.subtitleBn };
  if (code === 'en') return { title: box.titleEn, subtitle: box.subtitleEn };
  const keys = BOX_ID_TO_KEYS[box.id];
  if (!keys) return { title: box.titleEn, subtitle: box.subtitleEn };
  return { title: t(code, keys.title), subtitle: t(code, keys.sub) };
}

export function localizeQuestTitle(quest: DailyQuest, lang: Language): string {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return quest.titleBn;
  if (code === 'en') return quest.titleEn;
  const key = QUEST_ID_TO_KEY[quest.id];
  return key ? t(code, key) : quest.titleEn;
}

export function localizeMail(
  mail: MailMessage,
  lang: Language
): { title: string; body: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return { title: mail.titleBn, body: mail.bodyBn };
  if (code === 'en') return { title: mail.titleEn, body: mail.bodyEn };
  const keys = MAIL_ID_TO_KEYS[mail.id];
  if (!keys) return { title: mail.titleEn, body: mail.bodyEn };
  return { title: t(code, keys.title), body: t(code, keys.body) };
}

export function localizeRedeemLabel(
  codeKey: string,
  lang: Language,
  fallbackEn: string,
  fallbackBn: string
): string {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return fallbackBn;
  if (code === 'en') return fallbackEn;
  const key = REDEEM_CODE_TO_KEY[codeKey];
  return key ? t(code, key) : fallbackEn;
}

export function localizeBulletName(
  style: ProjectileVisualStyle | undefined,
  lang: Language
): string {
  const key = `proj_${style ?? 'orb'}` as TranslationKey;
  return t(lang, key);
}

export function localizeBundle(
  bundle: ShooterBundle,
  lang: Language
): { name: string; shapeLabel: string; abilityTitle: string; abilityDesc: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'en') {
    return {
      name: bundle.name,
      shapeLabel: bundle.shapeLabel,
      abilityTitle: bundle.abilityTitle,
      abilityDesc: bundle.abilityDesc,
    };
  }

  const name = getDynamicBundleName(bundle.id, bundle.name, code);
  const shapeKey = `shape_${bundle.shape}` as TranslationKey;
  const shapeLabel = t(code, shapeKey);
  const abilityKey = `ability_${bundle.abilityType}` as TranslationKey;
  const abilityTitle = t(code, abilityKey, { shots: bundle.baseShots });
  const bullet = localizeBulletName(bundle.projectileStyle, code);

  let abilityDesc: string;
  if (bundle.bombProfile || bundle.splashRadius > 0) {
    const blast = bundle.bombProfile
      ? Math.max(bundle.bombProfile.largeSplash, bundle.bombProfile.smallSplash)
      : bundle.splashRadius;
    abilityDesc = t(code, 'bundleDescBombs', {
      shape: shapeLabel,
      shots: bundle.baseShots,
      bullet,
      blast: Math.round(blast),
    });
  } else {
    abilityDesc = t(code, 'bundleDescStandard', {
      shape: shapeLabel,
      shots: bundle.baseShots,
      bullet,
      cadence: Math.round(bundle.fireRateMult * 100),
      power: Math.round(bundle.damageMult * 100),
    });
  }

  return { name, shapeLabel, abilityTitle, abilityDesc };
}

export function localizeRewardItem(
  item: RewardItem,
  lang: Language,
  droneResolver?: (id: string) => WingmanDrone
): { title: string; desc: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'en') return { title: item.titleEn, desc: item.descEn };

  if (item.kind === 'coins') {
    return { title: t(code, 'rewardCoinsTitle'), desc: t(code, 'rewardCoinsDesc') };
  }
  if (item.kind === 'gems') {
    return { title: t(code, 'rewardGemsTitle'), desc: t(code, 'rewardGemsDesc') };
  }
  if (item.kind === 'evo_stones') {
    return { title: t(code, 'rewardStonesTitle'), desc: t(code, 'rewardStonesDesc') };
  }
  if (item.kind === 'hero_card' && item.bundleId) {
    const bundle = getBundleById(item.bundleId);
    const localizedName = getDynamicBundleName(bundle.id, bundle.name, code);
    const num = td(String(bundle.number).padStart(3, '0'), code);
    return {
      title: t(code, 'rewardHeroCardTitle', { name: localizedName }),
      desc: t(code, 'rewardHeroCardDesc', { name: localizedName, num }),
    };
  }
  if (item.kind === 'drone_card' && item.droneId && droneResolver) {
    const drone = droneResolver(item.droneId);
    const loc = localizeDrone(drone, code);
    return {
      title: t(code, 'rewardDroneCardTitle', { name: loc.name }),
      desc: t(code, 'rewardDroneCardDesc', { name: loc.name }),
    };
  }

  return code === 'bn'
    ? { title: item.titleBn, desc: item.descBn }
    : { title: item.titleEn, desc: item.descEn };
}

export function localizeRelic(
  relic: RelicDefinition,
  lang: Language
): { name: string; desc: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return { name: relic.nameBn, desc: relic.descBn };
  if (code === 'en') return { name: relic.nameEn, desc: relic.descEn };
  const keys = RELIC_ID_TO_KEYS[relic.id];
  if (!keys) return { name: relic.nameEn, desc: relic.descEn };
  return { name: t(code, keys.name), desc: t(code, keys.desc) };
}

export function localizeAchievement(
  ach: AchievementDefinition,
  lang: Language
): { title: string; desc: string; category: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') {
    return { title: ach.titleBn, desc: ach.descBn, category: ach.categoryBn };
  }
  if (code === 'en') {
    return { title: ach.titleEn, desc: ach.descEn, category: ach.categoryEn };
  }
  const keys = ACHIEVEMENT_ID_TO_KEYS[ach.id];
  if (!keys) {
    return { title: ach.titleEn, desc: ach.descEn, category: ach.categoryEn };
  }
  return {
    title: t(code, keys.title),
    desc: t(code, keys.desc, { n: ach.target ?? 11 }),
    category: t(code, keys.cat),
  };
}

export function localizeBossArchetype(
  boss: BossArchetype,
  lang: Language
): { name: string; trait: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return { name: boss.nameBn, trait: boss.traitBn };
  if (code === 'en') return { name: boss.nameEn, trait: boss.traitEn };
  const keys = BOSS_ID_TO_KEYS[boss.id];
  if (!keys) return { name: boss.nameEn, trait: boss.traitEn };
  return { name: t(code, keys.name), trait: t(code, keys.trait) };
}

export function localizeLevelThemeName(
  themeId: number,
  fallbackEn: string,
  fallbackBn: string,
  lang: Language
): string {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') return fallbackBn;
  if (code === 'en') return fallbackEn;
  const key = BIOME_THEME_KEYS[themeId];
  return key ? t(code, key) : fallbackEn;
}

export function localizeLevelTitleAndObjective(
  levelData: {
    level: number;
    isBossLevel: boolean;
    isGroup50Battle?: boolean;
    theme: { id: number; nameEn: string; nameBn: string };
    waves: unknown[];
    titleEn: string;
    titleBn: string;
    objectiveEn: string;
    objectiveBn: string;
  },
  lang: Language
): { title: string; objective: string } {
  const code = normalizeLanguageCode(lang);
  if (code === 'bn') {
    return { title: levelData.titleBn, objective: levelData.objectiveBn };
  }
  if (code === 'en') {
    return { title: levelData.titleEn, objective: levelData.objectiveEn };
  }
  if (levelData.isGroup50Battle) {
    return {
      title: t(code, 'group50ArenaTitle'),
      objective: t(code, 'levelObjectiveGroup50'),
    };
  }
  const title = localizeLevelThemeName(
    levelData.theme.id,
    levelData.theme.nameEn,
    levelData.theme.nameBn,
    code
  );
  if (levelData.isBossLevel) {
    const boss = localizeBossArchetype(getBossArchetypeForLevel(levelData.level), code);
    return {
      title,
      objective: t(code, 'levelObjectiveBoss', { boss: boss.name, trait: boss.trait }),
    };
  }
  return {
    title,
    objective: t(code, 'levelObjectiveWaves', { waves: levelData.waves.length }),
  };
}

export function localizeServerMessage(message: string, lang: Language): string {
  const code = normalizeLanguageCode(lang);
  if (!message) return message;
  const key = SERVER_MESSAGE_TO_KEY[message.trim()];
  if (key) return t(code, key);
  return message;
}

export function localizeOnlineEventText(text: string | undefined, lang: Language): string | undefined {
  if (!text) return text;
  const code = normalizeLanguageCode(lang);
  const trimmed = text.trim();
  if (trimmed === 'GUARD!') return t(code, 'guarded');
  if (trimmed === '+60 SHIELD / +75 HP!') {
    return `+${td(60, code)} ${t(code, 'shield')} / +${td(75, code)} ${t(code, 'hpShort')}`;
  }
  if (trimmed === 'RAPID +SHOT!') return t(code, 'puRapid');
  if (trimmed === '3+ BULLET ORB!') return t(code, 'puMulti');
  if (trimmed === 'OVERCHARGE!') return t(code, 'puOvercharge');
  if (/^[-+]?\d+$/.test(trimmed)) return td(trimmed, code);
  return text;
}
