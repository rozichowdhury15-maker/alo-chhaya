import type { EmoteId } from './emotes';

export type { EmoteId };

export type GameMode = 'SOLO' | 'VERSUS' | 'ONLINE_VERSUS';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

export interface OnlinePlayer {
  playerId: string;
  tag: string;
  name: string;
  status: 'online' | 'in_battle';
}

export interface IncomingInvite {
  inviteId: string;
  fromId: string;
  fromName: string;
  fromTag: string;
  winTarget?: number;
  seriesMatches?: number;
}

export type GroupLobbyDurationSec = 10 | 20 | 30 | 50 | 60;

export interface GroupLobbyParticipant {
  playerId: string;
  tag: string;
  name: string;
  bundleId: string;
  joinedAt: number;
}

export interface GroupLobbyState {
  maxPlayers: number;
  durationSec: GroupLobbyDurationSec;
  status: 'waiting' | 'counting';
  endsAt: number | null;
  serverNow: number;
  participants: GroupLobbyParticipant[];
}

export type ChatScope = 'lobby' | 'room';

export interface ChatMessage {
  id: string;
  scope: ChatScope;
  senderId: string;
  senderName: string;
  senderTag: string;
  text: string;
  timestamp: number;
  edited?: boolean;
}

export type VoiceConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'unsupported'
  | 'error';

export interface VoiceStateSnapshot {
  status: VoiceConnectionStatus;
  micAvailable: boolean;
  micPermissionDenied: boolean;
  myMicMuted: boolean;
  remoteMuted: boolean;
  mySpeaking: boolean;
  peerSpeaking: boolean;
  peerMicMuted: boolean;
  peerVoiceReady: boolean;
}

export interface RemoteFighterDto {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  facingAngle: number;
  strikeAnimTimer: number;
  strikeAngle: number;
  guardTimer: number;
  guardReadyRatio: number;
  dashCharges: number;
  maxDashCharges: number;
  dashRechargeRatio: number;
  dashTimer: number;
  invulnTimer: number;
  hurtFlash: number;
  rapidFireTimer: number;
  overchargeTimer: number;
  multishotTimer: number;
}

export interface RemoteProjectileDto {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  owner: 1 | 2;
  color: string;
}

export interface RemotePowerUpDto {
  kind: 'shield_boost' | 'rapid_fire' | 'overcharge' | 'multishot';
  x: number;
  y: number;
  r: number;
  life?: number;
  maxLife?: number;
}

export interface RemoteBattleEvent {
  kind: 'hit' | 'block' | 'deflect' | 'dash' | 'strike' | 'auto_shot' | 'powerup' | 'round_over';
  x: number;
  y: number;
  color?: string;
  text?: string;
  role?: 1 | 2;
}

export interface RemoteBattleState {
  roomId: string;
  p1Name: string;
  p2Name: string;
  p1Wins: number;
  p2Wins: number;
  winTarget: number;
  seriesMatches?: number;
  seriesFinished?: boolean;
  roundNumber: number;
  winner: 1 | 2 | null;
  matchWinner: 1 | 2 | null;
  roundSeconds: number;
  nextOrbIn?: number;
  p1RematchReady: boolean;
  p2RematchReady: boolean;
  p1: RemoteFighterDto;
  p2: RemoteFighterDto;
  projectiles: RemoteProjectileDto[];
  powerUps: RemotePowerUpDto[];
  events: RemoteBattleEvent[];
}

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'SCENE_TRANSITION'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'VERSUS_OVER';

export type Language = string;

export interface LanguageEntry {
  code: Language;
  nativeName: string;
  englishName: string;
  region: string;
  rtl?: boolean;
}

export type SceneId = 1 | 2 | 3;

export type EnemyKind =
  | 'wisp'
  | 'stalker'
  | 'spitter'
  | 'predictor'
  | 'shielded'
  | 'splitter'
  | 'healer'
  | 'brute'
  | 'giant_shooter'
  | 'titan'
  | 'boss';

export type PowerUpKind =
  | 'shield_boost'
  | 'life_heal'
  | 'speed_boost'
  | 'rapid_fire'
  | 'magnet'
  | 'shockwave'
  | 'overcharge'
  | 'multishot';

export type RelicId =
  | 'thunder_lantern'
  | 'gale_step'
  | 'nectar_flame'
  | 'solar_deflect'
  | 'lotus_heart';

export type BundleShapeId =
  | 'lantern_cloak'
  | 'twin_wings'
  | 'dreadnought'
  | 'demon_titan'
  | 'prism_star'
  | 'void_ring'
  | 'solar_crown'
  | 'serpent_coil'
  | 'phoenix_crest'
  | 'mecha_gunner'
  | 'crystal_spire'
  | 'phantom_blade'
  | 'lotus_avatar'
  | 'abyss_overlord'
  | 'rail_sentinel'
  | 'storm_trident'
  | 'dragon_colossus'
  | 'hydra_maw'
  | 'black_hole'
  | 'octa_spider'
  | 'blade_wheel'
  | 'eclipse_halo'
  | 'lightning_coil'
  | 'crystal_titan'
  | 'dragon_maw'
  | 'hydra_crown'
  | 'solar_maw'
  | 'wyvern_wings'
  | 'prism_maw'
  | 'void_predator'
  | 'cryo_fang'
  | 'storm_serpent'
  | 'cyber_maw'
  | 'cosmic_beast'
  | 'twin_head_bomber'
  | 'twin_head_valkyrie'
  | 'twin_head_solar'
  | 'twin_head_emerald'
  | 'twin_head_aurora'
  | 'twin_head_paladin'
  | 'twin_head_seraph'
  | 'twin_head_cyclone'
  | 'twin_head_fortress'
  | 'twin_head_zenith';

export type BundleAbilityType =
  | 'balanced_spread'
  | 'twin_huge_bombs'
  | 'titan_10_burst'
  | 'nova_10_ring'
  | 'rapid_twin'
  | 'quad_barrage'
  | 'piercing_rail'
  | 'ricochet_orb'
  | 'heavy_cannon'
  | 'scatter_volley'
  | 'spiral_wave'
  | 'homing_seeker'
  | 'boomerang_blade'
  | 'chain_lightning'
  | 'spiral_vortex';

export type BundleCategory =
  | 'all'
  | 'tier_35_twin'
  | 'top_10'
  | 'tier_18'
  | 'tier_10'
  | 'tier_10_new'
  | 'titan_10'
  | 'piercing'
  | 'ricochet_wave'
  | 'rapid_scatter'
  | 'heavy_homing';

export interface BundleBombProfile {
  pattern:
    | 'all_large_twin'
    | 'alternating'
    | 'twin_core_heavy'
    | 'center_heavy'
    | 'wave_bombs'
    | 'triple_apex'
    | 'flank_heavy'
    | 'crescent_bombs'
    | 'outer_pair'
    | 'staggered_cluster'
    | 'cosmic_nova';
  largeRadius: number;
  smallRadius: number;
  largeSplash: number;
  smallSplash: number;
  largeDamageMult: number;
  smallDamageMult: number;
  largeSpeedMult: number;
  smallSpeedMult: number;
}

export type ProjectileVisualStyle =
  | 'twin_mega_bomb'
  | 'twin_valkyrie_bomb'
  | 'twin_jade_bomb'
  | 'twin_solar_bomb'
  | 'twin_aurora_bomb'
  | 'twin_sky_bomb'
  | 'twin_pearl_bomb'
  | 'twin_cyclone_bomb'
  | 'twin_amber_bomb'
  | 'twin_zenith_bomb'
  | 'magma_bomb'
  | 'depth_bomb'
  | 'solar_bomb'
  | 'gale_bomb'
  | 'prism_bomb'
  | 'void_bomb'
  | 'cryo_bomb'
  | 'storm_bomb'
  | 'saw_bomb'
  | 'cosmic_bomb'
  | 'apex_lance'
  | 'halo_glaive'
  | 'tempest_spark'
  | 'solar_comet'
  | 'pierce_bolt'
  | 'shock_orb'
  | 'seeker_dart'
  | 'chain_arc'
  | 'crescent_blade'
  | 'vortex_star'
  | 'twin_needle'
  | 'orb';

export interface ShooterBundle {
  id: string;
  number: number; // 1 to 230
  tier?: 1 | 2 | 3 | 4 | 5; // 5 = #221–#230 (50x Twin-Head 2-Bomb), 1 = #001–#010 (30x), 2 = #011–#110 (25x), 3 = #111–#210 (20x), 4 = #211–#220 (10x)
  powerTier?: 50 | 30 | 25 | 20 | 10;
  featured?: boolean; // First 10 featured large dual-tone 10-bomb shooters (#001–#010)
  name: string;
  shape: BundleShapeId;
  shapeLabel: string;
  category: Exclude<BundleCategory, 'all' | 'tier_35_twin' | 'top_10' | 'tier_18' | 'tier_10' | 'tier_10_new'>;
  abilityType: BundleAbilityType;
  abilityTitle: string;
  abilityDesc: string;
  volleyPattern?: 'standard' | 'twin_arc' | 'alternating_stagger';
  bombProfile?: BundleBombProfile;
  projectileStyle?: ProjectileVisualStyle;
  // Distinct color palette
  hullColor: string;
  trimColor: string;
  coreColor: string;
  accentColor: string;
  projectileColor: string;
  dualToneColor?: string;
  twinStream?: boolean;
  // Visual silhouette geometry variations
  sizeScale: number; // 1.60–1.74 (Tier 5 50x), 1.68–1.82 (Tier 1 30x), 1.24–1.34 (Tier 2 25x), 0.86–0.94 (Tier 3 20x), 0.64–0.70 (Tier 4 10x)
  crestVariant: number; // 0..7+ geometry variation inside shape family
  // Distinct combat tuning & mechanics
  baseHp?: number; // base health pool (1000 across all 230 bundles)
  baseShield?: number; // base shield pool (550 Tier 5, 500 Tier 1, 180 Tier 2, 50 Tier 3, 35 Tier 4)
  baseSpirit?: number; // base spirit/energy pool (550 Tier 5, 500 Tier 1, 220 Tier 2, 100 Tier 3, 80 Tier 4)
  baseShots: number; // 1 to 14
  spreadDeg: number; // total angular spread in degrees (360 = full ring)
  fireRateMult: number; // cadence multiplier
  damageMult: number; // per-bullet damage multiplier (scaled by 50x / 30x / 25x / 20x / 10x)
  bulletSpeedMult: number;
  bulletRadius: number;
  moveSpeedMult: number;
  pierceCount: number; // how many enemies each bullet passes through
  bounceCount: number; // how many wall/pillar bounces
  homingTurnRate: number; // radians/sec toward nearest foe
  splashRadius: number; // explosive AoE radius on impact
  waveAmp: number; // sinusoidal lateral weave speed
  waveFreq: number;
  boomerang?: boolean; // returns back to shooter after reaching apex
  chainCount?: number; // jumps lightning arc to N nearby enemies on impact
  vortexSpin?: number; // angular curve velocity (rad/s) for vortex orbits
}

export interface SceneMetadata {
  id: SceneId;
  nameBn: string;
  nameEn: string;
  subtitleBn: string;
  subtitleEn: string;
  objectiveBn: string;
  objectiveEn: string;
}

export interface VersusFighterSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  guardReadyRatio: number;
  guardActive: boolean;
  dashCharges: number;
  maxDashCharges: number;
  dashRechargeRatio: number;
  rapidFireTimer: number;
  overchargeTimer: number;
  multishotTimer: number;
}

export type WeaponFireMode = 'default' | 'multishot' | 'bomb' | 'plasma';

export interface HudSnapshot {
  mode: GameMode;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  guardReadyRatio: number; // 0 to 1 (1 = ready)
  guardActive: boolean;
  spirit: number; // 0 to maxSpirit
  maxSpirit: number;
  dashCharges: number;
  maxDashCharges: number;
  dashRechargeRatio: number; // 0 to 1
  overchargeTimer: number;
  rapidFireTimer: number;
  multishotTimer: number;
  magnetTimer: number;
  slowTimer: number;
  speedBoostTimer: number;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number; // 0 to 1
  scene: SceneId;
  braziersLit: number;
  braziersTotal: number;
  enemiesRemaining: number;
  waveStage: number;
  wavesTotal: number;
  waveBannerText?: string;
  waveBannerTimer?: number;
  powerLevel?: number;
  weaponMode?: WeaponFireMode;
  skills?: {
    missile: { cooldown: number; maxCooldown: number; ready: boolean };
    surge: { cooldown: number; maxCooldown: number; ready: boolean };
    wave: { cooldown: number; maxCooldown: number; ready: boolean };
    lifeSurge?: { cooldown: number; maxCooldown: number; ready: boolean };
  };
  portalOpen: boolean;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2 | 3;
  bossNameEn?: string;
  bossNameBn?: string;
  bossTraitEn?: string;
  bossTraitBn?: string;
  bossAccentColor?: string;
  elapsedSeconds: number;
  totalBraziersLitRun: number;
  totalEnemiesDefeated: number;
  bestCombo: number;
  activeRelics: RelicId[];
  windBoostActive?: boolean;
  windBlessingActive?: boolean;
  level: number;
  maxLevel: number;
  dangerTier: number;
  tierNameEn: string;
  tierNameBn: string;
  tierColor: string;
  isGiantWave?: boolean;
  isMilestone5?: boolean;
  isMilestone10?: boolean;
  isMilestone25?: boolean;
  isMilestone50?: boolean;
  isMilestone100?: boolean;
  isGroup50Battle?: boolean;
  cameraZoom?: number;
  levelTitleBn?: string;
  levelTitleEn?: string;
  levelObjectiveBn?: string;
  levelObjectiveEn?: string;
  versus?: {
    p1: VersusFighterSnapshot;
    p2: VersusFighterSnapshot;
    p1BundleId?: string;
    p2BundleId?: string;
    p1Wins: number;
    p2Wins: number;
    winTarget: number;
    seriesMatches?: number;
    seriesFinished?: boolean;
    roundNumber: number;
    winner: 1 | 2 | null;
    matchWinner: 1 | 2 | null;
    roundSeconds: number;
    activeOrbCount: number;
    nextOrbIn: number;
    online?: {
      roomId: string;
      myRole: 1 | 2;
      p1Name: string;
      p2Name: string;
      p1RematchReady: boolean;
      p2RematchReady: boolean;
    };
  };
}

export const SCENES: Record<SceneId, SceneMetadata> = {
  1: {
    id: 1,
    nameBn: 'সবুজ মাঠ ও ঘাট',
    nameEn: 'Emerald Meadow',
    subtitleBn: 'পদ্মার তীরে সবুজ মাঠ ও কাঠের ঘাট',
    subtitleEn: 'Sunlit meadow and wooden pier',
    objectiveBn: 'দীপ জ্বালাও ও শত্রু সরাও',
    objectiveEn: 'Light braziers & defeat foes',
  },
  2: {
    id: 2,
    nameBn: 'জলের ধারা ও বন',
    nameEn: 'Flowing Grove',
    subtitleBn: 'বয়ে চলা জলের ধারা ও সবুজ অরণ্য',
    subtitleEn: 'Flowing forest streams & ancient ruins',
    objectiveBn: 'বাতাসে ভেসে দীপ জ্বালাও',
    objectiveEn: 'Ride wind currents & light braziers',
  },
  3: {
    id: 3,
    nameBn: 'সন্ধ্যার মন্দির',
    nameEn: 'Storm Temple',
    subtitleBn: 'সন্ধ্যার আলো ও ঝড়ো মন্দির প্রাঙ্গণ',
    subtitleEn: 'Twilight storm temple courtyard',
    objectiveBn: 'ছায়া-অসুরকে হারাও',
    objectiveEn: 'Defeat the Mega Boss',
  },
};

export interface OnlineEmoteEvent {
  id: string;
  scope: ChatScope;
  emoteId: EmoteId;
  senderId: string;
  senderName: string;
  senderTag: string;
  role?: 1 | 2;
  timestamp: number;
}

export type StageVariant = 'adventure' | 'hunter' | 'titan_boss' | 'quick_play' | 'group_50';

export type HomeModeTab = StageVariant | 'multiplayer';

export type HomeNavTab = 'map' | 'squad' | 'home' | 'shop' | 'tech';

export interface WingmanDrone {
  id: string;
  nameEn: string;
  nameBn: string;
  roleEn: string;
  roleBn: string;
  bodyColor: string;
  glowColor: string;
  projectileColor: string;
  fireInterval: number;
  damageBase: number;
  powerScore: number;
  shape: 'blade' | 'cannon' | 'prism' | 'orbiter';
  projectileStyle?: ProjectileVisualStyle;
}

export interface SquadSlot {
  slotIndex: 0 | 1 | 2 | 3;
  nameEn: string;
  nameBn: string;
  mainBundleId: string;
  leftDroneId: string;
  rightDroneId: string;
  droneLevel: number;
}

export type RewardKind = 'coins' | 'gems' | 'evo_stones' | 'hero_card' | 'drone_card' | 'energy';

export interface RewardItem {
  id: string;
  kind: RewardKind;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
  amount: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  accentColor: string;
  bundleId?: string;
  droneId?: string;
}

export type TechUpgradeId = 'weapon_power' | 'shield_matrix' | 'drone_sync' | 'skill_core' | 'crit_amp';

export interface DailyQuest {
  id: string;
  titleEn: string;
  titleBn: string;
  target: number;
  progress: number;
  claimed: boolean;
  rewardCoins: number;
  rewardGems: number;
  rewardStones: number;
}

export interface MailMessage {
  id: string;
  titleEn: string;
  titleBn: string;
  bodyEn: string;
  bodyBn: string;
  claimed: boolean;
  rewardCoins: number;
  rewardGems: number;
  rewardStones: number;
}

export interface MetaProgressionState {
  energy: number;
  maxEnergy: number;
  coins: number;
  gems: number;
  evoStones: number;
  heroCards: number;
  droneCards: number;
  activeSquadIdx: 0 | 1 | 2 | 3;
  squads: [SquadSlot, SquadSlot, SquadSlot, SquadSlot];
  techLevels: Record<TechUpgradeId, number>;
  quests: DailyQuest[];
  mail: MailMessage[];
  dailyGiftClaimedCount: number;
  lastDailyGiftDay: string;
  redeemedCodes: string[];
  matchesPlayed: number;
  victories: number;
  totalKills: number;
  totalBossesDefeated: number;
}
