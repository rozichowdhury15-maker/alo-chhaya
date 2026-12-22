import { soundEngine } from './audio';
import { BossArchetype, getBossArchetypeForLevel } from './bossArchetypes';
import { drawUniqueBossBody } from './bossRenderer';
import { DEFAULT_BUNDLE_ID, getBundleById, getBundlePowerTier } from './bundles';
import { isLargeBombSlot } from './bundlesTop10';
import { drawBundleCharacterBody } from './bundleRenderer';
import { drawDistinctProjectile, resolveBundleProjectileStyle } from './projectileRenderer';
import { getProjectilePowerProfile, SIDE_BOMB_POWER_MULT, SIDE_DRONE_POWER_MULT, SIDE_SHOT_POWER_MULT } from './projectilePower';
import { EMOTE_MAP, EmoteId } from './emotes';
import { formatNumber } from './format';
import { localizeBossArchetype, localizeOnlineEventText } from './gameDataI18n';
import { isRtlLanguage, localizeTierName, t, td } from './languages';
import { GeneratedLevel, getGroup50ArenaConfig, getLevelConfig, LevelTheme, MAX_LEVEL, TIER_LEVEL_SPAN } from './levels';
import { getDroneById } from './metaProgression';
import { EnemyKind, GameMode, HudSnapshot, Language, PowerUpKind, ProjectileVisualStyle, RelicId, RemoteBattleState, RemoteFighterDto, SceneId, ShooterBundle, StageVariant, VersusFighterSnapshot, WeaponFireMode, WingmanDrone } from './types';

const MULTISCRIPT_FONT_STACK =
  '"Noto Sans Bengali", "Hind Siliguri", "Noto Sans Arabic", "Noto Sans Devanagari", "Noto Sans JP", "Noto Sans SC", "Noto Sans TC", "Noto Sans KR", "Noto Sans Thai", "Noto Sans", "JetBrains Mono", system-ui, sans-serif';

const AUTO_SPREAD_PATTERNS: Record<number, { angles: readonly number[]; offsets: readonly number[] }> = {
  2: { angles: [-0.075, 0.075], offsets: [-3.5, 3.5] },
  3: { angles: [-0.14, 0, 0.14], offsets: [-4.5, 0, 4.5] },
  4: { angles: [-0.195, -0.065, 0.065, 0.195], offsets: [-5.5, -1.8, 1.8, 5.5] },
  5: { angles: [-0.24, -0.12, 0, 0.12, 0.24], offsets: [-6.5, -3.2, 0, 3.2, 6.5] },
};

const MANUAL_SPREAD_PATTERNS: Record<number, { angles: readonly number[]; offsets: readonly number[] }> = {
  2: { angles: [-0.1, 0.1], offsets: [-4, 4] },
  3: { angles: [-0.17, 0, 0.17], offsets: [-5, 0, 5] },
  4: { angles: [-0.225, -0.075, 0.075, 0.225], offsets: [-6, -2, 2, 6] },
  5: { angles: [-0.27, -0.135, 0, 0.135, 0.27], offsets: [-7, -3.5, 0, 3.5, 7] },
};

interface Vec2 {
  x: number;
  y: number;
}

interface Pillar {
  x: number;
  y: number;
  r: number;
}

interface Brazier {
  x: number;
  y: number;
  r: number;
  lit: boolean;
  pulse: number;
}

interface SpiritOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  value: number;
}

interface LotusBloom {
  x: number;
  y: number;
  r: number;
  pulse: number;
  life: number;
  bloomProgress: number;
}

interface WindStream {
  x: number;
  y: number;
  w: number;
  h: number;
  dirX: number;
  dirY: number;
  phase: number;
}

interface FlowBoost {
  x: number;
  y: number;
  r: number;
  cooldown: number;
  pulse: number;
}

interface ColorWave {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  alpha: number;
}

interface MeadowFlower {
  x: number;
  y: number;
  size: number;
  color: string;
  open: number;
  swayPhase: number;
}

interface TrailPoint {
  x: number;
  y: number;
  life: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface ArenaHazard {
  kind: 'mist' | 'lightning';
  x: number;
  y: number;
  r: number;
  telegraph: number; // >0 means warning phase
  active: number;    // >0 means active hazard phase
  maxTelegraph: number;
}

interface PowerUp {
  kind: PowerUpKind;
  x: number;
  y: number;
  r: number;
  life: number;
  maxLife: number;
  pulse: number;
}

interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  shieldHp: number;
  maxShieldHp: number;
  buffTimer: number;
  isMiniSplit?: boolean;
  speed: number;
  state: 'chase' | 'telegraph' | 'attack' | 'recover';
  stateTimer: number;
  attackCooldown: number;
  flashTimer: number;
  aimAngle: number;
  phase: 1 | 2 | 3;
  attackPattern: number;
  squashX: number;
  squashY: number;
  bossArchetype?: BossArchetype;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  fromPlayer: boolean;
  owner?: 'p1' | 'p2';
  isAuto?: boolean;
  damage: number;
  life: number;
  color: string;
  pierceLeft?: number;
  hitEnemyIds: number[];
  bouncesLeft?: number;
  homingRate?: number;
  splashRadius?: number;
  waveAmp?: number;
  waveFreq?: number;
  waveAge?: number;
  boomerang?: boolean;
  boomerangAge?: number;
  boomerangDuration?: number;
  returning?: boolean;
  chainLeft?: number;
  vortexSpin?: number;
  isBomb?: boolean;
  isLargeBomb?: boolean;
  secondaryColor?: string;
  twinStream?: boolean;
  visualStyle?: ProjectileVisualStyle;
  splashTriggered?: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  kind: 'spark' | 'ring' | 'afterimage' | 'rain' | 'petal';
  angle: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  alpha?: number;
}

interface BossLaser {
  x: number;
  y: number;
  angle: number;
  angVel: number;
  length: number;
  width: number;
  telegraph: number;
  maxTelegraph: number;
  active: number;
  maxActive: number;
  color: string;
  damageCooldown: number;
}

interface Firefly {
  x: number;
  y: number;
  phase: number;
  speed: number;
  amp: number;
  size: number;
}

export type AchievementEvent =
  | { type: 'level_cleared'; level: number; durationSeconds: number; hpLost: number }
  | { type: 'boss_defeated'; level: number }
  | { type: 'combo'; combo: number }
  | { type: 'brazier_lit' }
  | { type: 'guard_block' }
  | { type: 'enemy_defeated'; kind: EnemyKind }
  | { type: 'skill_used'; skillId: 'missile' | 'surge' | 'wave' };

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onLevelCleared: (nextLevel: number) => void;
  onVictory: (snapshot: HudSnapshot) => void;
  onGameOver: (snapshot: HudSnapshot) => void;
  onVersusMatchOver?: (snapshot: HudSnapshot) => void;
  onOnlineInput?: (input: { mx: number; my: number; strike?: boolean; dash?: boolean; guard?: boolean }) => void;
  onPauseRequest: () => void;
  onEnemyFirstInteraction?: (kind: EnemyKind) => void;
  onAchievementEvent?: (event: AchievementEvent) => void;
}

const ARENA_W = 1960;
const ARENA_H = 1220;
const PVP_W = 1380;
const PVP_H = 820;
const MAX_PARTICLES = 160;
const MAX_PROJECTILES = 460;
const MAX_FLOATING_TEXTS = 18;
const MAX_ORBS = 96;
const MAX_ENEMY_POOL = 96;
const MAX_COLOR_WAVES = 16;
const MAX_TRAIL_POOL = 64;
const MAX_ACTIVE_EMOTES = 10;
const MAX_FIREWORK_PARTICLES = 144;

interface FireworkParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  kind: 'spark' | 'burst_ring' | 'confetti';
  rot: number;
  vRot: number;
}

interface ActiveEmote {
  target: 1 | 2 | 'solo';
  emoteId: EmoteId;
  life: number;
  maxLife: number;
  phase: number;
}

type QualityTier = 'high' | 'medium' | 'low';

type ProjectileInit = Omit<Projectile, 'hitEnemyIds'> & { hitEnemyIds?: number[] };

interface FighterState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  guardTimer: number;
  guardCooldown: number;
  guardMaxCooldown: number;
  overchargeTimer: number;
  rapidFireTimer: number;
  multishotTimer: number;
  magnetTimer: number;
  slowTimer: number;
  speedBoostTimer: number;
  spirit: number;
  maxSpirit: number;
  dashCharges: number;
  maxDashCharges: number;
  dashRecharge: number;
  dashRechargeTime: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  invulnTimer: number;
  strikeCooldown: number;
  strikeAnimTimer: number;
  strikeAngle: number;
  facingAngle: number;
  squashX: number;
  squashY: number;
  hurtFlash: number;
  pulseWaveTimer: number;
}

function createFighterState(
  x: number,
  y: number,
  facingAngle: number,
  maxHp = 100,
  maxShield = 50,
  maxSpirit = 100
): FighterState {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    r: 17,
    hp: maxHp,
    maxHp,
    shield: maxShield,
    maxShield,
    shieldRegenDelay: 0,
    guardTimer: 0,
    guardCooldown: 0,
    guardMaxCooldown: 3.2,
    overchargeTimer: 0,
    rapidFireTimer: 0,
    multishotTimer: 0,
    magnetTimer: 0,
    slowTimer: 0,
    speedBoostTimer: 0,
    spirit: maxSpirit > 100 ? maxSpirit : 35,
    maxSpirit,
    dashCharges: 2,
    maxDashCharges: 2,
    dashRecharge: 0,
    dashRechargeTime: 1.05,
    dashTimer: 0,
    dashDirX: Math.cos(facingAngle),
    dashDirY: Math.sin(facingAngle),
    invulnTimer: 0,
    strikeCooldown: 0,
    strikeAnimTimer: 0,
    strikeAngle: facingAngle,
    facingAngle,
    squashX: 1,
    squashY: 1,
    hurtFlash: 0,
    pulseWaveTimer: 0,
  };
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private lang: Language = 'en';

  private rafId: number | null = null;
  private lastTimestamp: number = 0;
  private running: boolean = false;
  private paused: boolean = false;

  // Logical viewport dimensions
  private viewW: number = 1280;
  private viewH: number = 720;
  private dpr: number = 1;

  // Input state
  private heldKeys = new Set<string>();
  private mouseScreen: Vec2 = { x: 640, y: 360 };
  private mouseActive: boolean = false;
  private touchMoveVec: Vec2 = { x: 0, y: 0 };
  private touchSensitivity: number = 1.0;

  // Input buffers (seconds remaining)
  private strikeBuffer: number = 0;
  private dashBuffer: number = 0;
  private pulseBuffer: number = 0;
  private guardBuffer: number = 0;
  private strikeHeld: boolean = false;
  private p2StrikeHeld: boolean = false;

  // Camera & Juice
  private camX: number = ARENA_W / 2;
  private camY: number = ARENA_H / 2;
  private camLeadX: number = 0;
  private camLeadY: number = 0;
  private zoomFactor: number = 1.0;
  private targetZoomFactor: number = 1.0;
  private lastZoomTick: number = 0;
  private pinchPointers = new Map<number, Vec2>();
  private pinchStartDist: number = 0;
  private pinchStartZoom: number = 1.0;
  private isPinching: boolean = false;
  private shakeMag: number = 0;
  private hitstopTimer: number = 0;
  private lightningAlpha: number = 0;
  private sceneFadeAlpha: number = 0;
  private footstepTimer: number = 0;
  private lightningCooldown: number = 6;
  private timeElapsed: number = 0;

  // Mode & Versus state
  private mode: GameMode = 'SOLO';
  private p1Wins: number = 0;
  private p2Wins: number = 0;
  private versusWinTarget: number = 10;
  private versusRound: number = 1;
  private versusWinner: 1 | 2 | null = null;
  private versusMatchWinner: 1 | 2 | null = null;
  private versusStartTime: number = 0;
  private p2TouchMoveVec: Vec2 = { x: 0, y: 0 };
  private p2StrikeBuffer: number = 0;
  private p2DashBuffer: number = 0;
  private p2GuardBuffer: number = 0;
  private p2AutoFireCooldown: number = 0;
  private p2DashCritWindow: number = 0;
  private p2TrailSpawnTimer: number = 0;
  private p2LanternTrail: TrailPoint[] = [];

  // Online Versus state
  private onlineRoomId: string = '';
  private onlineRole: 1 | 2 = 1;
  private onlineP1Name: string = 'Player 1';
  private onlineP2Name: string = 'Player 2';
  private onlineSeriesMatches: number | undefined = undefined;
  private onlineSeriesFinished: boolean = false;
  private onlineP1RematchReady: boolean = false;
  private onlineP2RematchReady: boolean = false;
  private onlineRoundSeconds: number = 0;
  private onlineNextOrbIn: number = 0;
  private onlineTargetP1: Vec2 = { x: 135, y: PVP_H / 2 };
  private onlineTargetP2: Vec2 = { x: PVP_W - 135, y: PVP_H / 2 };
  private onlineMatchOverEmitted: boolean = false;
  private onlineInputSendTimer: number = 0;
  private onlineLastSentMx: number = 0;
  private onlineLastSentMy: number = 0;

  // Player states
  private player: FighterState = createFighterState(ARENA_W / 2, ARENA_H / 2, 0, 100, 50);
  private player2: FighterState = createFighterState(PVP_W - 140, PVP_H / 2, Math.PI, 150, 75);

  // Run & Endless Multi-Tier Level progression (100,000-level Danger Tiers)
  private level: number = 1;
  private currentLevelConfig: GeneratedLevel = getLevelConfig(1);
  private levelTheme: LevelTheme = this.currentLevelConfig.theme;
  private scene: SceneId = 1;
  private score: number = 0;
  private combo: number = 0;
  private comboTimer: number = 0;
  private bestCombo: number = 0;
  private totalBraziersLitRun: number = 0;
  private totalEnemiesDefeated: number = 0;
  private levelStartTime: number = 0;
  private levelHpLost: number = 0;

  private pillars: Pillar[] = [];
  private braziers: Brazier[] = [];
  private enemies: Enemy[] = [];
  private projectiles: Projectile[] = [];
  private orbs: SpiritOrb[] = [];
  private powerUps: PowerUp[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private fireflies: Firefly[] = [];

  private nextEnemyId: number = 1;
  private waveStage: number = 1;
  private waveBannerText: string = '';
  private waveBannerTimer: number = 0;
  private stageVariant: StageVariant = 'adventure';
  private leftDrone: WingmanDrone = getDroneById('drone_pulse');
  private rightDrone: WingmanDrone = getDroneById('drone_blaze');
  private leftDroneCooldown: number = 0;
  private rightDroneCooldown: number = 0.22;
  private techDamageMult: number = 1;
  private techBonusShield: number = 0;
  private techBonusHp: number = 0;
  private techDronePowerMult: number = 1;
  private techCooldownMult: number = 1;
  private techCritBonus: number = 0;
  private techPowerLevel: number = 12;
  private weaponMode: WeaponFireMode = 'default';
  private skillMissileCd: number = 0;
  private skillSurgeCd: number = 0;
  private skillWaveCd: number = 0;
  private skillLifeSurgeCd: number = 0;
  private static readonly SKILL_MISSILE_BASE_CD = 11;
  private static readonly SKILL_SURGE_BASE_CD = 14;
  private static readonly SKILL_WAVE_BASE_CD = 13;
  private static readonly SKILL_LIFE_SURGE_BASE_CD = 14;
  private portalOpen: boolean = false;
  private portalPos: Vec2 = { x: ARENA_W - 130, y: ARENA_H / 2 };
  private portalPulse: number = 0;
  private hudSyncTimer: number = 0;
  private comboPopScale: number = 1;
  private bestScore: number = 0;
  private dashCritWindow: number = 0;
  private activeRelics = new Set<RelicId>();
  private blooms: LotusBloom[] = [];
  private hazards: ArenaHazard[] = [];
  private bossLasers: BossLaser[] = [];
  private bloomSpawnTimer: number = 8;
  private hazardSpawnTimer: number = 5;
  private powerUpSpawnTimer: number = 10;
  private discoveredKinds = new Set<EnemyKind>();

  private windStreams: WindStream[] = [];
  private flowBoosts: FlowBoost[] = [];
  private colorWaves: ColorWave[] = [];
  private meadowFlowers: MeadowFlower[] = [];
  private lanternTrail: TrailPoint[] = [];
  private dustMotes: DustMote[] = [];
  private windBoostTimer: number = 0;
  private windBlessingActive: boolean = false;
  private trailSpawnTimer: number = 0;
  private autoFireCooldown: number = 0;
  private lastManualAimTime: number = -10;
  private lockedTargetId: number = -1;
  private particleCursor: number = 0;
  private lastOnlineHudSyncMs: number = 0;
  private resizeObserver: ResizeObserver | null = null;
  private resizeRafId: number | null = null;
  private cachedSkyGrad: CanvasGradient | null = null;
  private cachedSkyKey: string = '';
  private cachedFloorGrad: CanvasGradient | null = null;
  private cachedFloorKey: string = '';
  private cachedVersusFloorGrad: CanvasGradient | null = null;
  private cachedVersusFloorKey: string = '';

  // Pre-allocated Object Pools (eliminates mid-game GC pauses & memory growth)
  private projectilePool: Projectile[] = [];
  private enemyPool: Enemy[] = [];
  private orbPool: SpiritOrb[] = [];
  private floatingTextPool: FloatingText[] = [];
  private colorWavePool: ColorWave[] = [];
  private trailPool: TrailPoint[] = [];
  private powerUpPool: PowerUp[] = [];
  private activeEmotes: ActiveEmote[] = [];
  private emotePool: ActiveEmote[] = [];
  private chainVisitedIds: number[] = [];
  private fireworkParticles: FireworkParticle[] = [];
  private fireworkCursor: number = 0;
  private fireworkCelebrationTimer: number = 0;
  private fireworkSpawnTimer: number = 0;
  private fireworkIntensity: 'round' | 'grand' = 'grand';

  // Automatic Adaptive Quality Scaling (adjusts particle budget for 60 FPS while preserving 100% native DPR sharpness)
  private qualityTier: QualityTier = 'high';
  private emaFrameMs: number = 16.6;
  private qualityDownTimer: number = 0;
  private qualityUpTimer: number = 0;

  private getEffectiveMaxParticles(): number {
    if (this.stageVariant === 'group_50') {
      return this.qualityTier === 'high' ? 75 : this.qualityTier === 'medium' ? 52 : 34;
    }
    return this.qualityTier === 'high' ? MAX_PARTICLES : this.qualityTier === 'medium' ? 105 : 60;
  }

  private getEffectiveMaxProjectiles(): number {
    return this.stageVariant === 'group_50' ? 240 : MAX_PROJECTILES;
  }

  private updateAdaptiveQuality(rawFrameMs: number, dt: number): void {
    if (this.paused || rawFrameMs >= 95) return;
    this.emaFrameMs += (rawFrameMs - this.emaFrameMs) * 0.08;

    let nextTier = this.qualityTier;
    const stepDownThreshold = this.qualityTier === 'high' ? 20.5 : 25.0;
    if (this.emaFrameMs > stepDownThreshold) {
      this.qualityDownTimer += dt;
      this.qualityUpTimer = 0;
      if (this.qualityDownTimer >= 0.8) {
        this.qualityDownTimer = 0;
        nextTier = this.qualityTier === 'high' ? 'medium' : 'low';
      }
    } else if (this.emaFrameMs < 15.8 && this.qualityTier !== 'high') {
      this.qualityUpTimer += dt;
      this.qualityDownTimer = 0;
      if (this.qualityUpTimer >= 3.5) {
        this.qualityUpTimer = 0;
        nextTier = this.qualityTier === 'low' ? 'medium' : 'high';
      }
    } else {
      this.qualityDownTimer = Math.max(0, this.qualityDownTimer - dt * 0.5);
      this.qualityUpTimer = 0;
    }

    if (nextTier !== this.qualityTier) {
      this.qualityTier = nextTier;
      const cap = this.getEffectiveMaxParticles();
      for (let i = cap; i < MAX_PARTICLES; i++) {
        this.particles[i].active = false;
      }
    }
  }

  private createBlankProjectile(): Projectile {
    return {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 4,
      fromPlayer: true,
      owner: undefined,
      isAuto: undefined,
      damage: 0,
      life: 0,
      color: '#F59E0B',
      pierceLeft: undefined,
      hitEnemyIds: [],
      bouncesLeft: undefined,
      homingRate: undefined,
      splashRadius: undefined,
      waveAmp: undefined,
      waveFreq: undefined,
      waveAge: undefined,
      boomerang: undefined,
      boomerangAge: undefined,
      boomerangDuration: undefined,
      returning: undefined,
      chainLeft: undefined,
      vortexSpin: undefined,
      isBomb: undefined,
      isLargeBomb: undefined,
      secondaryColor: undefined,
      twinStream: undefined,
      visualStyle: undefined,
      splashTriggered: undefined,
    };
  }

  private acquireProjectile(): Projectile {
    return this.projectilePool.pop() ?? this.createBlankProjectile();
  }

  private releaseProjectileAt(idx: number): void {
    const arr = this.projectiles;
    const item = arr[idx];
    if (!item) return;
    item.hitEnemyIds.length = 0;
    item.owner = undefined;
    item.isAuto = undefined;
    item.pierceLeft = undefined;
    item.bouncesLeft = undefined;
    item.homingRate = undefined;
    item.splashRadius = undefined;
    item.waveAmp = undefined;
    item.waveFreq = undefined;
    item.waveAge = undefined;
    item.boomerang = undefined;
    item.boomerangAge = undefined;
    item.boomerangDuration = undefined;
    item.returning = undefined;
    item.chainLeft = undefined;
    item.vortexSpin = undefined;
    item.isBomb = undefined;
    item.isLargeBomb = undefined;
    item.secondaryColor = undefined;
    item.twinStream = undefined;
    item.visualStyle = undefined;
    item.splashTriggered = undefined;
    if (this.projectilePool.length < MAX_PROJECTILES) {
      this.projectilePool.push(item);
    }
    const last = arr.length - 1;
    if (idx !== last) {
      arr[idx] = arr[last];
    }
    arr.pop();
  }

  private acquireEnemy(): Enemy {
    return (
      this.enemyPool.pop() ?? {
        id: 0,
        kind: 'wisp',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        r: 14,
        hp: 1,
        maxHp: 1,
        shieldHp: 0,
        maxShieldHp: 0,
        buffTimer: 0,
        isMiniSplit: false,
        speed: 100,
        state: 'chase',
        stateTimer: 0,
        attackCooldown: 0,
        flashTimer: 0,
        aimAngle: 0,
        phase: 1,
        attackPattern: 0,
        squashX: 1,
        squashY: 1,
        bossArchetype: undefined,
      }
    );
  }

  private releaseEnemyAt(idx: number): void {
    const arr = this.enemies;
    const item = arr[idx];
    if (!item) return;
    if (this.enemyPool.length < MAX_ENEMY_POOL) {
      this.enemyPool.push(item);
    }
    const last = arr.length - 1;
    if (idx !== last) {
      arr[idx] = arr[last];
    }
    arr.pop();
  }

  private spawnOrb(x: number, y: number, vx: number, vy: number, life: number, value: number): void {
    if (this.orbs.length >= MAX_ORBS) {
      const oldest = this.orbs[0];
      if (oldest) {
        oldest.x = x;
        oldest.y = y;
        oldest.vx = vx;
        oldest.vy = vy;
        oldest.life = life;
        oldest.value = value;
        return;
      }
    }
    const orb = this.orbPool.pop() ?? { x: 0, y: 0, vx: 0, vy: 0, life: 0, value: 10 };
    orb.x = x;
    orb.y = y;
    orb.vx = vx;
    orb.vy = vy;
    orb.life = life;
    orb.value = value;
    this.orbs.push(orb);
  }

  private releaseOrbAt(idx: number): void {
    const arr = this.orbs;
    const item = arr[idx];
    if (!item) return;
    if (this.orbPool.length < MAX_ORBS) {
      this.orbPool.push(item);
    }
    const last = arr.length - 1;
    if (idx !== last) {
      arr[idx] = arr[last];
    }
    arr.pop();
  }

  private releaseFloatingTextAt(idx: number): void {
    const arr = this.floatingTexts;
    const item = arr[idx];
    if (!item) return;
    if (this.floatingTextPool.length < MAX_FLOATING_TEXTS) {
      this.floatingTextPool.push(item);
    }
    const last = arr.length - 1;
    if (idx !== last) {
      arr[idx] = arr[last];
    }
    arr.pop();
  }

  private spawnColorWave(x: number, y: number, r: number, maxR: number, color: string, alpha: number): void {
    if (this.colorWaves.length >= MAX_COLOR_WAVES) {
      this.releaseColorWaveAt(0);
    }
    const cw = this.colorWavePool.pop() ?? { x: 0, y: 0, r: 0, maxR: 100, color: '#5EEAD4', alpha: 0.4 };
    cw.x = x;
    cw.y = y;
    cw.r = r;
    cw.maxR = maxR;
    cw.color = color;
    cw.alpha = alpha;
    this.colorWaves.push(cw);
  }

  private releaseColorWaveAt(idx: number): void {
    const arr = this.colorWaves;
    const item = arr[idx];
    if (!item) return;
    if (this.colorWavePool.length < MAX_COLOR_WAVES) {
      this.colorWavePool.push(item);
    }
    const last = arr.length - 1;
    if (idx !== last) {
      arr[idx] = arr[last];
    }
    arr.pop();
  }

  private pushTrailPoint(trail: TrailPoint[], maxLen: number, x: number, y: number, life: number): void {
    let pt: TrailPoint;
    if (trail.length >= maxLen) {
      pt = trail.shift()!;
    } else {
      pt = this.trailPool.pop() ?? { x: 0, y: 0, life: 0 };
    }
    pt.x = x;
    pt.y = y;
    pt.life = life;
    trail.push(pt);
  }

  private releaseTrailPointAt(trail: TrailPoint[], idx: number): void {
    const item = trail[idx];
    if (item && this.trailPool.length < MAX_TRAIL_POOL) {
      this.trailPool.push(item);
    }
    trail.splice(idx, 1);
  }

  private releasePowerUpAt(idx: number): void {
    const arr = this.powerUps;
    const item = arr[idx];
    if (!item) return;
    if (this.powerUpPool.length < 16) {
      this.powerUpPool.push(item);
    }
    const last = arr.length - 1;
    if (idx !== last) {
      arr[idx] = arr[last];
    }
    arr.pop();
  }

  private clearActiveEntitiesToPool(): void {
    while (this.projectiles.length > 0) this.releaseProjectileAt(this.projectiles.length - 1);
    while (this.enemies.length > 0) this.releaseEnemyAt(this.enemies.length - 1);
    while (this.orbs.length > 0) this.releaseOrbAt(this.orbs.length - 1);
    while (this.floatingTexts.length > 0) this.releaseFloatingTextAt(this.floatingTexts.length - 1);
    while (this.colorWaves.length > 0) this.releaseColorWaveAt(this.colorWaves.length - 1);
    while (this.powerUps.length > 0) this.releasePowerUpAt(this.powerUps.length - 1);
    while (this.lanternTrail.length > 0) this.releaseTrailPointAt(this.lanternTrail, this.lanternTrail.length - 1);
    while (this.p2LanternTrail.length > 0) this.releaseTrailPointAt(this.p2LanternTrail, this.p2LanternTrail.length - 1);
    while (this.activeEmotes.length > 0) {
      const em = this.activeEmotes.pop()!;
      if (this.emotePool.length < MAX_ACTIVE_EMOTES) {
        this.emotePool.push(em);
      }
    }
    this.blooms.length = 0;
    this.hazards.length = 0;
    this.bossLasers.length = 0;
    this.chainVisitedIds.length = 0;
  }

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not initialize 2D context');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    this.canvas.style.touchAction = 'none';

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#F59E0B',
        alpha: 1,
        kind: 'spark',
        angle: 0,
      });
    }

    for (let i = 0; i < MAX_FIREWORK_PARTICLES; i++) {
      this.fireworkParticles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 1,
        color: '#FDE047',
        alpha: 1,
        kind: 'spark',
        rot: 0,
        vRot: 0,
      });
    }

    // Pre-warm core entity pools cleanly on startup
    for (let i = 0; i < 64; i++) {
      this.projectilePool.push(this.createBlankProjectile());
    }
    for (let i = 0; i < 24; i++) {
      this.orbPool.push({ x: 0, y: 0, vx: 0, vy: 0, life: 0, value: 10 });
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.floatingTextPool.push({ x: 0, y: 0, vy: 0, text: '', color: '#FDE68A', life: 0, maxLife: 0.78, scale: 1, alpha: 1 });
    }
    for (let i = 0; i < 8; i++) {
      this.colorWavePool.push({ x: 0, y: 0, r: 0, maxR: 100, color: '#5EEAD4', alpha: 0.4 });
    }

    for (let i = 0; i < 26; i++) {
      this.fireflies.push({
        x: Math.random() * ARENA_W,
        y: Math.random() * ARENA_H,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.1,
        amp: 14 + Math.random() * 22,
        size: 1.5 + Math.random() * 2.2,
      });
    }

    for (let i = 0; i < 26; i++) {
      this.dustMotes.push({
        x: Math.random() * ARENA_W,
        y: Math.random() * ARENA_H,
        vx: 14 + Math.random() * 18,
        vy: -5 + Math.random() * 10,
        r: 1 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.handleResize();
    this.attachEvents();
  }

  private equippedBundle: ShooterBundle = getBundleById(DEFAULT_BUNDLE_ID);
  private opponentBundle: ShooterBundle = getBundleById('bundle-02');

  private getEqualVersusStats(): { maxHp: number; maxShield: number } {
    const equalMaxHp = Math.max(
      1000,
      this.equippedBundle.baseHp ?? 1000,
      this.opponentBundle.baseHp ?? 1000
    );
    const equalMaxShield = Math.max(
      150,
      Math.min(
        250,
        Math.round(((this.equippedBundle.baseShield ?? 150) + (this.opponentBundle.baseShield ?? 150)) / 2)
      )
    );
    return { maxHp: equalMaxHp, maxShield: equalMaxShield };
  }

  private clampVersusFighterPosition(f: FighterState): void {
    f.x = Math.max(66, Math.min(PVP_W - 66, f.x));
    f.y = Math.max(66, Math.min(PVP_H - 66, f.y));
    for (const pil of this.pillars) {
      const dx = f.x - pil.x;
      const dy = f.y - pil.y;
      const dist = Math.hypot(dx, dy);
      const minDist = f.r + pil.r;
      if (dist < minDist && dist > 0.001) {
        f.x += (dx / dist) * (minDist - dist);
        f.y += (dy / dist) * (minDist - dist);
      }
    }
  }

  private syncEqualVersusVitals(): void {
    const { maxHp, maxShield } = this.getEqualVersusStats();
    this.player.maxHp = maxHp;
    this.player.hp = maxHp;
    this.player.maxShield = maxShield;
    this.player.shield = maxShield;
    this.player2.maxHp = maxHp;
    this.player2.hp = maxHp;
    this.player2.maxShield = maxShield;
    this.player2.shield = maxShield;
  }

  public setLanguage(lang: Language): void {
    this.lang = lang;
    if (this.waveBannerTimer > 0 && this.currentLevelConfig) {
      const cfg = this.currentLevelConfig;
      const totalWaves = Math.max(1, cfg.waves.length);
      if (this.stageVariant === 'group_50') {
        this.waveBannerText = `⚔ ${t(this.lang, 'group50ArenaBadge')} · ${t(this.lang, 'wave')} ${td(this.waveStage, this.lang)}/${td(totalWaves, this.lang)}`;
      } else if (cfg.isBossLevel) {
        const bossArch = getBossArchetypeForLevel(cfg.level);
        const bossName = localizeBossArchetype(bossArch, this.lang).name;
        this.waveBannerText = `⚠ ${bossName} · ${t(this.lang, 'levelN', { n: formatNumber(cfg.level, this.lang) })}`;
      } else {
        const hcTag = cfg.level >= 100 ? '🔥 ' : '';
        const isFinal = this.waveStage === totalWaves && this.waveStage > 1;
        this.waveBannerText = `${hcTag}${t(this.lang, isFinal ? 'finalWaveBanner' : 'stageWaveBanner', {
          stage: formatNumber(cfg.level, this.lang),
          wave: td(this.waveStage, this.lang),
          total: td(totalWaves, this.lang),
        })}`;
      }
    }
    this.emitHudSnapshot();
  }

  public setVersusWinTarget(target: number): void {
    const safe = Number.isFinite(target) ? Math.max(1, Math.min(999, Math.floor(target))) : 10;
    this.versusWinTarget = safe;
    if (this.mode === 'VERSUS') {
      this.emitHudSnapshot();
    }
  }

  public triggerFireworksCelebration(
    durationSec: number = 6.5,
    intensity: 'round' | 'grand' = 'grand'
  ): void {
    this.fireworkCelebrationTimer = Math.max(this.fireworkCelebrationTimer, durationSec);
    this.fireworkIntensity =
      this.fireworkIntensity === 'grand' && this.fireworkCelebrationTimer > 0.2 ? 'grand' : intensity;
    this.fireworkSpawnTimer = 0;
    const w = Math.max(320, this.viewW);
    const h = Math.max(240, this.viewH);
    this.spawnFireworkBurst(w * 0.22, h * 0.26, intensity);
    this.spawnFireworkBurst(w * 0.78, h * 0.24, intensity);
    this.spawnFireworkBurst(w * 0.5, h * 0.16, intensity);
    if (intensity === 'grand') {
      this.spawnFireworkBurst(w * 0.35, h * 0.36, 'grand');
      this.spawnFireworkBurst(w * 0.65, h * 0.34, 'grand');
    }
  }

  public stopFireworksCelebration(): void {
    this.fireworkCelebrationTimer = 0;
    this.fireworkSpawnTimer = 0;
    this.fireworkIntensity = 'round';
    for (let i = 0; i < MAX_FIREWORK_PARTICLES; i++) {
      this.fireworkParticles[i].active = false;
    }
  }

  private getEffectiveFireworkCap(): number {
    return this.qualityTier === 'high' ? MAX_FIREWORK_PARTICLES : this.qualityTier === 'medium' ? 96 : 56;
  }

  private spawnFireworkSlot(
    opts: Omit<FireworkParticle, 'active' | 'life' | 'rot' | 'vRot'> & { rot?: number; vRot?: number }
  ): void {
    const cap = this.getEffectiveFireworkCap();
    for (let step = 0; step < cap; step++) {
      const idx = (this.fireworkCursor + step) % cap;
      const slot = this.fireworkParticles[idx];
      if (!slot.active) {
        this.fireworkCursor = (idx + 1) % cap;
        slot.active = true;
        slot.x = opts.x;
        slot.y = opts.y;
        slot.vx = opts.vx;
        slot.vy = opts.vy;
        slot.size = opts.size;
        slot.maxLife = opts.maxLife;
        slot.life = opts.maxLife;
        slot.color = opts.color;
        slot.alpha = opts.alpha;
        slot.kind = opts.kind;
        slot.rot = opts.rot ?? 0;
        slot.vRot = opts.vRot ?? 0;
        return;
      }
    }
    const slot = this.fireworkParticles[this.fireworkCursor % cap];
    this.fireworkCursor = (this.fireworkCursor + 1) % cap;
    slot.active = true;
    slot.x = opts.x;
    slot.y = opts.y;
    slot.vx = opts.vx;
    slot.vy = opts.vy;
    slot.size = opts.size;
    slot.maxLife = opts.maxLife;
    slot.life = opts.maxLife;
    slot.color = opts.color;
    slot.alpha = opts.alpha;
    slot.kind = opts.kind;
    slot.rot = opts.rot ?? 0;
    slot.vRot = opts.vRot ?? 0;
  }

  private spawnFireworkBurst(cx: number, cy: number, intensity: 'round' | 'grand' = 'grand'): void {
    const palette = ['#FDE047', '#38BDF8', '#FB7185', '#34D399', '#C084FC', '#FB923C', '#F472B6', '#FEF08A'];
    const baseColor = palette[Math.floor(Math.random() * palette.length)];
    const secondaryColor = palette[Math.floor(Math.random() * palette.length)];
    this.spawnFireworkSlot({
      x: cx,
      y: cy,
      vx: 0,
      vy: 0,
      size: intensity === 'grand' ? 124 : 92,
      maxLife: 0.72,
      color: baseColor,
      alpha: 0.65,
      kind: 'burst_ring',
    });
    if (intensity === 'grand') {
      this.spawnFireworkSlot({
        x: cx,
        y: cy,
        vx: 0,
        vy: 0,
        size: 74,
        maxLife: 0.52,
        color: '#FEF9C3',
        alpha: 0.7,
        kind: 'burst_ring',
      });
    }
    const sparkCount =
      this.qualityTier === 'high'
        ? intensity === 'grand'
          ? 22
          : 15
        : this.qualityTier === 'medium'
        ? 14
        : 9;
    for (let i = 0; i < sparkCount; i++) {
      const ang = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = (intensity === 'grand' ? 145 : 115) + Math.random() * 195;
      this.spawnFireworkSlot({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 2.8 + Math.random() * 2.4,
        maxLife: 0.95 + Math.random() * 0.65,
        color: i % 3 === 0 ? secondaryColor : baseColor,
        alpha: 0.98,
        kind: 'spark',
      });
    }
    const confettiCount =
      this.qualityTier === 'low'
        ? intensity === 'grand'
          ? 5
          : 3
        : intensity === 'grand'
        ? 12
        : 6;
    for (let c = 0; c < confettiCount; c++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 145;
      this.spawnFireworkSlot({
        x: cx + (Math.random() - 0.5) * 20,
        y: cy + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 95,
        size: 4.5 + Math.random() * 3.5,
        maxLife: 1.6 + Math.random() * 0.9,
        color: palette[(c + Math.floor(Math.random() * palette.length)) % palette.length],
        alpha: 0.95,
        kind: 'confetti',
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
      });
    }
  }

  private updateFireworks(dt: number): void {
    if (this.fireworkCelebrationTimer > 0) {
      this.fireworkCelebrationTimer = Math.max(0, this.fireworkCelebrationTimer - dt);
      this.fireworkSpawnTimer -= dt;
      if (this.fireworkSpawnTimer <= 0) {
        const isGrand = this.fireworkIntensity === 'grand';
        this.fireworkSpawnTimer =
          this.qualityTier === 'low'
            ? isGrand
              ? 0.42
              : 0.58
            : isGrand
            ? 0.26 + Math.random() * 0.16
            : 0.4 + Math.random() * 0.2;
        const w = Math.max(320, this.viewW);
        const h = Math.max(240, this.viewH);
        const sidePick = Math.random();
        const fx =
          sidePick < 0.4
            ? w * (0.08 + Math.random() * 0.26)
            : sidePick < 0.8
            ? w * (0.66 + Math.random() * 0.26)
            : w * (0.28 + Math.random() * 0.44);
        const fy = h * (0.12 + Math.random() * 0.38);
        this.spawnFireworkBurst(fx, fy, this.fireworkIntensity);
      }
    }

    for (let i = 0; i < MAX_FIREWORK_PARTICLES; i++) {
      const p = this.fireworkParticles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.kind === 'spark') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 185 * dt;
        p.vx *= Math.exp(-1.8 * dt);
      } else if (p.kind === 'confetti') {
        p.x += (p.vx + Math.sin(p.life * 7 + p.rot) * 28) * dt;
        p.y += p.vy * dt;
        p.vy += 125 * dt;
        p.vx *= Math.exp(-1.4 * dt);
        p.rot += p.vRot * dt;
      }
    }
  }

  private renderFireworks(ctx: CanvasRenderingContext2D): void {
    let hasActive = false;
    for (let i = 0; i < MAX_FIREWORK_PARTICLES; i++) {
      if (this.fireworkParticles[i].active) {
        hasActive = true;
        break;
      }
    }
    if (!hasActive && this.fireworkCelebrationTimer <= 0) return;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Subtle radiant golden victory beams behind champion modal during grand celebrations
    if (this.fireworkCelebrationTimer > 0 && this.fireworkIntensity === 'grand' && this.qualityTier !== 'low') {
      const cx = this.viewW * 0.5;
      const cy = this.viewH * 0.44;
      const rayRadius = Math.max(this.viewW, this.viewH) * 0.58;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.timeElapsed * 0.22);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.055)';
      const rayCount = 10;
      for (let r = 0; r < rayCount; r++) {
        const a = (r / rayCount) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - 0.08) * rayRadius, Math.sin(a - 0.08) * rayRadius);
        ctx.lineTo(Math.cos(a + 0.08) * rayRadius, Math.sin(a + 0.08) * rayRadius);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    for (let i = 0; i < MAX_FIREWORK_PARTICLES; i++) {
      const p = this.fireworkParticles[i];
      if (!p.active) continue;
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = p.alpha * ratio;
      if (p.kind === 'burst_ring') {
        const radius = p.size * (1 - ratio * 0.84);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, 3.2 * ratio);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const flutter = 0.45 + 0.55 * Math.abs(Math.cos(p.rot * 1.7));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.55, -p.size * 0.28 * flutter, p.size * 1.1, Math.max(1.4, p.size * 0.56 * flutter));
        ctx.restore();
      } else {
        const sr = Math.max(1.3, p.size * (0.35 + ratio * 0.65));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
        ctx.fill();
        if (sr > 2.2) {
          ctx.fillStyle = '#FFFBEB';
          ctx.beginPath();
          ctx.arc(p.x, p.y, sr * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  public setEquippedBundle(bundleId: string): void {
    const prevBaseHp = this.equippedBundle.baseHp ?? 1000;
    const prevBaseShield = this.equippedBundle.baseShield ?? 50;
    const prevBaseSpirit = this.equippedBundle.baseSpirit ?? 100;
    this.equippedBundle = getBundleById(bundleId);
    const nextBaseHp = this.equippedBundle.baseHp ?? 1000;
    const nextBaseShield = this.equippedBundle.baseShield ?? 50;
    const nextBaseSpirit = this.equippedBundle.baseSpirit ?? 100;
    if (this.mode === 'SOLO') {
      const relicHp = this.activeRelics.has('nectar_flame') ? 25 : 0;
      const relicShield = this.activeRelics.has('nectar_flame') ? 20 : 0;
      const nextMaxHp = nextBaseHp + relicHp;
      const nextMaxShield = nextBaseShield + relicShield;
      const nextMaxSpirit = nextBaseSpirit;
      if (nextBaseHp !== prevBaseHp) {
        const hpRatio = this.player.maxHp > 0 ? this.player.hp / this.player.maxHp : 1;
        this.player.maxHp = nextMaxHp;
        this.player.hp = Math.min(nextMaxHp, Math.max(1, Math.round(nextMaxHp * hpRatio)));
      }
      if (nextBaseShield !== prevBaseShield) {
        const shieldRatio = this.player.maxShield > 0 ? this.player.shield / this.player.maxShield : 1;
        this.player.maxShield = nextMaxShield;
        this.player.shield =
          nextBaseShield > prevBaseShield && this.timeElapsed < 2
            ? nextMaxShield
            : Math.min(nextMaxShield, Math.max(0, Math.round(nextMaxShield * shieldRatio)));
      }
      if (nextBaseSpirit !== prevBaseSpirit) {
        const spiritRatio = this.player.maxSpirit > 0 ? this.player.spirit / this.player.maxSpirit : 1;
        this.player.maxSpirit = nextMaxSpirit;
        this.player.spirit =
          nextBaseSpirit > prevBaseSpirit && this.timeElapsed < 2
            ? nextMaxSpirit
            : Math.min(nextMaxSpirit, Math.max(0, Math.round(nextMaxSpirit * spiritRatio)));
      }
      this.player.r = this.getBundlePlayerRadius(this.equippedBundle, false);
      const extraWallPad = Math.max(0, this.player.r - 17) * 0.65;
      const minX = (this.scene === 1 ? 110 : 72) + extraWallPad;
      const maxX = ARENA_W - 72 - extraWallPad;
      const minY = 76 + extraWallPad;
      const maxY = (this.scene === 1 ? ARENA_H - 110 : ARENA_H - 76) - extraWallPad;
      this.player.x = Math.max(minX, Math.min(maxX, this.player.x));
      this.player.y = Math.max(minY, Math.min(maxY, this.player.y));
      for (const pil of this.pillars) {
        const dx = this.player.x - pil.x;
        const dy = this.player.y - pil.y;
        const dist = Math.hypot(dx, dy);
        const minDist = this.player.r + pil.r;
        if (dist < minDist && dist > 0.001) {
          this.player.x += (dx / dist) * (minDist - dist);
          this.player.y += (dy / dist) * (minDist - dist);
        }
      }
      this.emitHudSnapshot();
    } else if (this.mode === 'VERSUS') {
      this.player.r = this.getBundlePlayerRadius(this.equippedBundle, true);
      this.clampVersusFighterPosition(this.player);
      this.syncEqualVersusVitals();
      this.emitHudSnapshot();
    } else if (this.mode === 'ONLINE_VERSUS') {
      this.emitHudSnapshot();
    }
  }

  private getBundlePlayerRadius(bundle: ShooterBundle, isVersus: boolean): number {
    const pTier = getBundlePowerTier(bundle);
    if (pTier === 50) {
      // Tier 5 (50x): LARGE 2-HEAD BOMBER ("বড়") — ~38.0-42.5px radius (~76-85px diameter)
      const twinScale = Math.max(1.6, Math.min(1.74, bundle.sizeScale));
      const baseR = isVersus ? 24.4 : 23.4;
      return Math.round(baseR * twinScale * 10) / 10;
    }
    if (pTier === 30 || bundle.featured) {
      // Tier 1 (30x): VERY LARGE ("অনেক বড়") — ~41.0-46.2px radius (~82-92px diameter)
      const specialScale = Math.max(1.68, Math.min(1.82, bundle.sizeScale));
      const baseR = isVersus ? 25.4 : 24.4;
      return Math.round(baseR * specialScale * 10) / 10;
    }
    if (pTier === 25) {
      // Tier 2 (25x): LARGE ("বড়") — ~24.8-28.1px radius (~50-56px diameter)
      const eliteScale = Math.max(1.24, Math.min(1.34, bundle.sizeScale));
      const baseR = isVersus ? 21.0 : 20.0;
      return Math.round(baseR * eliteScale * 10) / 10;
    }
    if (pTier === 10) {
      // Tier 4 (10x): LIGHT SCOUT — ~9.0-10.4px radius (~18-21px diameter)
      const lightScale = Math.max(0.64, Math.min(0.7, bundle.sizeScale));
      const baseR = isVersus ? 14.8 : 14.0;
      return Math.round(baseR * lightScale * 10) / 10;
    }
    // Tier 3 (20x): MEDIUM ("মিডিয়াম") — ~13.1-15.0px radius (~26-30px diameter)
    const medScale = Math.max(0.86, Math.min(0.94, bundle.sizeScale));
    const baseR = isVersus ? 16.0 : 15.2;
    return Math.round(baseR * medScale * 10) / 10;
  }

  public setOpponentBundle(bundleId: string): void {
    this.opponentBundle = getBundleById(bundleId);
    if (this.mode === 'VERSUS') {
      this.player2.r = this.getBundlePlayerRadius(this.opponentBundle, true);
      this.clampVersusFighterPosition(this.player2);
      this.syncEqualVersusVitals();
      this.emitHudSnapshot();
    } else if (this.mode === 'ONLINE_VERSUS') {
      this.emitHudSnapshot();
    }
  }

  private addSpirit(baseAmount: number): void {
    const scale = Math.max(1, this.player.maxSpirit / 100);
    this.player.spirit = Math.min(this.player.maxSpirit, this.player.spirit + baseAmount * scale);
  }

  private pushProjectile(opts: ProjectileInit): void {
    const maxProj = this.getEffectiveMaxProjectiles();
    if (this.projectiles.length >= maxProj) {
      let evictIdx = -1;
      for (let i = 0; i < this.projectiles.length; i++) {
        if (this.projectiles[i].fromPlayer === opts.fromPlayer) {
          evictIdx = i;
          break;
        }
      }
      this.releaseProjectileAt(evictIdx >= 0 ? evictIdx : 0);
    }
    const slot = this.acquireProjectile();
    slot.x = opts.x;
    slot.y = opts.y;
    slot.vx = opts.vx;
    slot.vy = opts.vy;
    slot.r = opts.r;
    slot.fromPlayer = opts.fromPlayer;
    slot.owner = opts.owner;
    slot.isAuto = opts.isAuto;
    slot.damage = opts.damage;
    slot.life = opts.life;
    slot.color = opts.color;
    slot.pierceLeft = opts.pierceLeft;
    slot.hitEnemyIds.length = 0;
    slot.bouncesLeft = opts.bouncesLeft;
    slot.homingRate = opts.homingRate;
    slot.splashRadius = opts.splashRadius;
    slot.waveAmp = opts.waveAmp;
    slot.waveFreq = opts.waveFreq;
    slot.waveAge = opts.waveAge;
    slot.boomerang = opts.boomerang;
    slot.boomerangAge = opts.boomerangAge;
    slot.boomerangDuration = opts.boomerangDuration;
    slot.returning = opts.returning;
    slot.chainLeft = opts.chainLeft;
    slot.vortexSpin = opts.vortexSpin;
    slot.isBomb = opts.isBomb;
    slot.isLargeBomb = opts.isLargeBomb;
    slot.secondaryColor = opts.secondaryColor;
    slot.twinStream = opts.twinStream;
    slot.visualStyle = opts.visualStyle;
    slot.splashTriggered = undefined;
    this.projectiles.push(slot);
  }

  public setDiscoveredKinds(kinds: EnemyKind[]): void {
    this.discoveredKinds = new Set(kinds);
  }

  public setBestScore(score: number): void {
    this.bestScore = Math.max(this.bestScore, score);
  }

  public applyRelic(id: RelicId): void {
    if (this.activeRelics.has(id)) return;
    this.activeRelics.add(id);
    soundEngine.playRelicPick();

    if (id === 'gale_step') {
      this.player.maxDashCharges = 3;
      this.player.dashCharges = 3;
      this.player.dashRechargeTime = 0.78;
    } else if (id === 'nectar_flame') {
      this.player.maxHp += 25;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 30);
      this.player.maxShield += 20;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 25);
    }
    this.emitHudSnapshot();
  }

  private registerEnemyInteraction(kind: EnemyKind): void {
    if (this.discoveredKinds.has(kind)) return;
    this.discoveredKinds.add(kind);
    soundEngine.playDiscoveryChime();
    this.callbacks.onEnemyFirstInteraction?.(kind);
  }

  public setSquadLoadout(opts: {
    leftDroneId: string;
    rightDroneId: string;
    damageMult: number;
    bonusShield: number;
    bonusHp: number;
    dronePowerMult: number;
    cooldownMult: number;
    critBonus: number;
    powerLevel: number;
  }): void {
    this.leftDrone = getDroneById(opts.leftDroneId);
    this.rightDrone = getDroneById(opts.rightDroneId);
    this.techDamageMult = opts.damageMult;
    this.techBonusShield = opts.bonusShield;
    this.techBonusHp = opts.bonusHp;
    this.techDronePowerMult = opts.dronePowerMult;
    this.techCooldownMult = opts.cooldownMult;
    this.techCritBonus = opts.critBonus;
    this.techPowerLevel = opts.powerLevel;
    this.emitHudSnapshot();
  }

  public startNewRun(startLevel: number = 1, variant: StageVariant = 'adventure'): void {
    this.mode = 'SOLO';
    this.stageVariant = variant;
    this.versusWinner = null;
    this.versusMatchWinner = null;
    this.stopFireworksCelebration();
    this.clearAllInputs();
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboPopScale = 1;
    this.bestCombo = 0;
    this.timeElapsed = 0;
    this.totalBraziersLitRun = 0;
    this.totalEnemiesDefeated = 0;
    this.levelStartTime = 0;
    this.levelHpLost = 0;
    this.activeRelics.clear();
    this.dashCritWindow = 0;
    this.guardBuffer = 0;
    this.weaponMode = 'default';
    this.skillMissileCd = 0;
    this.skillSurgeCd = 0;
    this.skillWaveCd = 0;
    this.skillLifeSurgeCd = 0;
    this.leftDroneCooldown = 0;
    this.rightDroneCooldown = 0.22;

    const baseHp = (this.equippedBundle.baseHp ?? 1000) + this.techBonusHp;
    const baseShield = (this.equippedBundle.baseShield ?? 50) + this.techBonusShield;
    const baseSpirit = this.equippedBundle.baseSpirit ?? 100;
    this.player.r = this.getBundlePlayerRadius(this.equippedBundle, false);
    this.player.hp = baseHp;
    this.player.maxHp = baseHp;
    this.player.shield = baseShield;
    this.player.maxShield = baseShield;
    this.player.shieldRegenDelay = 0;
    this.player.guardTimer = 0;
    this.player.guardCooldown = 0;
    this.player.overchargeTimer = 0;
    this.player.rapidFireTimer = 0;
    this.player.multishotTimer = 0;
    this.player.magnetTimer = 0;
    this.player.slowTimer = 0;
    this.player.speedBoostTimer = 0;
    this.player.maxSpirit = baseSpirit;
    this.player.spirit = this.equippedBundle.baseSpirit !== undefined ? baseSpirit : 40;
    this.player.maxDashCharges = 2;
    this.player.dashCharges = 2;
    this.player.dashRecharge = 0;
    this.player.dashRechargeTime = 1.05;
    this.player.invulnTimer = 0;
    this.player.hurtFlash = 0;
    this.lockedTargetId = -1;

    let effectiveStart = startLevel;
    if (variant === 'titan_boss' && effectiveStart % 10 !== 0) {
      effectiveStart = Math.max(10, Math.ceil(effectiveStart / 10) * 10);
    }

    this.loadLevel(effectiveStart);
    this.paused = false;
    soundEngine.setPaused(false);
    soundEngine.unlock();
    this.startLoop();
  }

  public startVersusMatch(resetWins: boolean = true): void {
    this.mode = 'VERSUS';
    this.stopFireworksCelebration();
    this.clearAllInputs();
    if (resetWins || this.versusMatchWinner !== null) {
      this.p1Wins = 0;
      this.p2Wins = 0;
      this.versusRound = 1;
      this.versusMatchWinner = null;
    } else {
      this.versusRound += 1;
    }
    this.versusWinner = null;
    this.versusStartTime = this.timeElapsed;

    const cfg = getLevelConfig(3);
    this.currentLevelConfig = cfg;
    this.levelTheme = cfg.theme;
    this.scene = 3;

    this.clearActiveEntitiesToPool();
    this.braziers = [];
    this.windStreams = [];
    this.flowBoosts = [];
    this.meadowFlowers = [];
    this.portalOpen = false;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.lightningAlpha = 0;
    this.sceneFadeAlpha = 0.65;
    this.combo = 0;
    this.comboTimer = 0;

    this.strikeBuffer = 0;
    this.dashBuffer = 0;
    this.pulseBuffer = 0;
    this.guardBuffer = 0;
    this.p2StrikeBuffer = 0;
    this.p2DashBuffer = 0;
    this.p2GuardBuffer = 0;
    this.dashCritWindow = 0;
    this.p2DashCritWindow = 0;
    this.autoFireCooldown = 0.45;
    this.p2AutoFireCooldown = 0.45;
    this.powerUpSpawnTimer = 7.5;

    for (const p of this.particles) {
      p.active = false;
    }

    // Spawn Player 1 on the far LEFT side facing right, Player 2 on the far RIGHT side facing left with EQUAL HP & Shield
    const { maxHp: equalMaxHp, maxShield: equalMaxShield } = this.getEqualVersusStats();
    const p1BaseSpirit = this.equippedBundle.baseSpirit ?? 100;
    const p2BaseSpirit = this.opponentBundle.baseSpirit ?? 100;
    this.player = createFighterState(135, PVP_H / 2, 0, equalMaxHp, equalMaxShield, p1BaseSpirit);
    this.player.r = this.getBundlePlayerRadius(this.equippedBundle, true);
    this.player.invulnTimer = 0.7;

    this.player2 = createFighterState(PVP_W - 135, PVP_H / 2, Math.PI, equalMaxHp, equalMaxShield, p2BaseSpirit);
    this.player2.r = this.getBundlePlayerRadius(this.opponentBundle, true);
    this.player2.invulnTimer = 0.7;

    // Arena obstacle layout: 2 large zones near the center + 2 smaller flank zones on the sides
    this.pillars = [
      { x: PVP_W / 2, y: PVP_H / 2 - 172, r: 56 },
      { x: PVP_W / 2, y: PVP_H / 2 + 172, r: 56 },
      { x: 405, y: PVP_H / 2, r: 30 },
      { x: PVP_W - 405, y: PVP_H / 2, r: 30 },
    ];

    this.spawnRandomPvpPowerUp(PVP_W / 2, PVP_H / 2);

    this.addFloatingText(
      PVP_W / 2,
      PVP_H / 2 - 60,
      `${t(this.lang, 'roundShort', { n: td(this.versusRound, this.lang) })}!`,
      '#FDE68A',
      1.38
    );

    this.camX = PVP_W / 2;
    this.camY = PVP_H / 2;
    this.zoomFactor = 1.0;
    this.targetZoomFactor = 1.0;
    this.paused = false;
    soundEngine.setPaused(false);
    soundEngine.unlock();
    this.emitHudSnapshot();
    this.startLoop();
  }

  public startOnlineVersusMatch(
    roomId: string,
    myRole: 1 | 2,
    p1Name: string,
    p2Name: string,
    initialState: RemoteBattleState
  ): void {
    this.mode = 'ONLINE_VERSUS';
    this.stopFireworksCelebration();
    this.clearAllInputs();
    this.onlineRoomId = roomId;
    this.onlineRole = myRole;
    this.onlineP1Name = p1Name;
    this.onlineP2Name = p2Name;
    this.versusWinTarget =
      typeof initialState.winTarget === 'number' && Number.isFinite(initialState.winTarget)
        ? Math.max(1, Math.min(999, Math.floor(initialState.winTarget)))
        : 10;
    this.onlineSeriesMatches =
      typeof initialState.seriesMatches === 'number' && Number.isFinite(initialState.seriesMatches)
        ? Math.max(1, Math.min(99, Math.floor(initialState.seriesMatches)))
        : undefined;
    this.onlineSeriesFinished = Boolean(initialState.seriesFinished);
    this.versusMatchWinner = initialState.matchWinner ?? null;
    this.onlineMatchOverEmitted = false;
    this.onlineInputSendTimer = 0;
    this.onlineLastSentMx = 0;
    this.onlineLastSentMy = 0;

    const cfg = getLevelConfig(3);
    this.currentLevelConfig = cfg;
    this.levelTheme = cfg.theme;
    this.scene = 3;

    this.clearActiveEntitiesToPool();
    this.braziers = [];
    this.windStreams = [];
    this.flowBoosts = [];
    this.meadowFlowers = [];
    this.portalOpen = false;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.lightningAlpha = 0;
    this.sceneFadeAlpha = 0.65;
    this.combo = 0;
    this.comboTimer = 0;

    this.strikeBuffer = 0;
    this.dashBuffer = 0;
    this.pulseBuffer = 0;
    this.guardBuffer = 0;

    for (const p of this.particles) {
      p.active = false;
    }

    this.player = createFighterState(135, PVP_H / 2, 0, 1000, 150);
    this.player.r = 20;
    this.player2 = createFighterState(PVP_W - 135, PVP_H / 2, Math.PI, 1000, 150);
    this.player2.r = 20;

    this.pillars = [
      { x: PVP_W / 2, y: PVP_H / 2 - 172, r: 56 },
      { x: PVP_W / 2, y: PVP_H / 2 + 172, r: 56 },
      { x: 405, y: PVP_H / 2, r: 30 },
      { x: PVP_W - 405, y: PVP_H / 2, r: 30 },
    ];

    this.applyOnlineRoomState(initialState, true);

    this.addFloatingText(
      PVP_W / 2,
      PVP_H / 2 - 64,
      `${t(this.lang, 'roundShort', { n: td(initialState.roundNumber, this.lang) })}!`,
      '#FDE68A',
      1.35
    );

    this.camX = PVP_W / 2;
    this.camY = PVP_H / 2;
    this.zoomFactor = 1.0;
    this.targetZoomFactor = 1.0;
    this.paused = false;
    soundEngine.setPaused(false);
    soundEngine.unlock();
    this.emitHudSnapshot();
    this.startLoop();
  }

  private syncFighterFromRemote(target: FighterState, dto: RemoteFighterDto, snapPosition: boolean): void {
    if (snapPosition) {
      target.x = dto.x;
      target.y = dto.y;
    }
    target.vx = dto.vx;
    target.vy = dto.vy;
    target.hp = dto.hp;
    target.maxHp = dto.maxHp;
    target.shield = dto.shield;
    target.maxShield = dto.maxShield;
    target.facingAngle = dto.facingAngle;
    target.strikeAnimTimer = dto.strikeAnimTimer;
    target.strikeAngle = dto.strikeAngle;
    target.guardTimer = dto.guardTimer;
    target.guardCooldown = (1 - Math.max(0, Math.min(1, dto.guardReadyRatio))) * target.guardMaxCooldown;
    target.dashCharges = dto.dashCharges;
    target.maxDashCharges = dto.maxDashCharges;
    target.dashRecharge = dto.dashRechargeRatio * target.dashRechargeTime;
    target.dashTimer = dto.dashTimer;
    target.invulnTimer = dto.invulnTimer;
    target.hurtFlash = dto.hurtFlash;
    target.rapidFireTimer = dto.rapidFireTimer;
    target.overchargeTimer = dto.overchargeTimer;
    target.multishotTimer = dto.multishotTimer ?? 0;
  }

  public applyOnlineRoomState(state: RemoteBattleState, snapPositions: boolean = false): void {
    if (this.mode !== 'ONLINE_VERSUS' || state.roomId !== this.onlineRoomId) return;

    this.onlineP1Name = state.p1Name;
    this.onlineP2Name = state.p2Name;
    this.p1Wins = state.p1Wins;
    this.p2Wins = state.p2Wins;
    if (typeof state.winTarget === 'number' && Number.isFinite(state.winTarget)) {
      this.versusWinTarget = Math.max(1, Math.min(999, Math.floor(state.winTarget)));
    }
    if (typeof state.seriesMatches === 'number' && Number.isFinite(state.seriesMatches)) {
      this.onlineSeriesMatches = Math.max(1, Math.min(99, Math.floor(state.seriesMatches)));
    }
    this.onlineSeriesFinished = Boolean(state.seriesFinished);
    this.versusRound = state.roundNumber;
    this.versusWinner = state.winner;
    this.versusMatchWinner = state.matchWinner ?? null;
    this.onlineRoundSeconds = state.roundSeconds;
    this.onlineNextOrbIn = typeof state.nextOrbIn === 'number' ? state.nextOrbIn : 0;
    this.onlineP1RematchReady = state.p1RematchReady;
    this.onlineP2RematchReady = state.p2RematchReady;

    this.onlineTargetP1 = { x: state.p1.x, y: state.p1.y };
    this.onlineTargetP2 = { x: state.p2.x, y: state.p2.y };
    this.syncFighterFromRemote(this.player, state.p1, snapPositions);
    this.syncFighterFromRemote(this.player2, state.p2, snapPositions);

    const remoteProjs = state.projectiles;
    const targetProjCount = Math.min(MAX_PROJECTILES, remoteProjs.length);
    while (this.projectiles.length > targetProjCount) {
      this.releaseProjectileAt(this.projectiles.length - 1);
    }
    for (let i = 0; i < targetProjCount; i++) {
      const rp = remoteProjs[i];
      let slot = this.projectiles[i];
      if (!slot) {
        slot = this.acquireProjectile();
        this.projectiles.push(slot);
      }
      slot.x = rp.x;
      slot.y = rp.y;
      slot.vx = rp.vx;
      slot.vy = rp.vy;
      slot.r = rp.r;
      slot.fromPlayer = true;
      slot.owner = rp.owner === 1 ? 'p1' : 'p2';
      slot.damage = 0;
      slot.life = 1;
      slot.color = rp.color;
      slot.visualStyle = rp.r >= 6.4 ? 'shock_orb' : 'twin_needle';
    }

    const remotePus = state.powerUps;
    while (this.powerUps.length > remotePus.length) {
      this.releasePowerUpAt(this.powerUps.length - 1);
    }
    for (let i = 0; i < remotePus.length; i++) {
      const rpu = remotePus[i];
      let slot = this.powerUps[i];
      if (!slot) {
        slot = this.powerUpPool.pop() ?? { kind: rpu.kind, x: 0, y: 0, r: 18, life: 10, maxLife: 16, pulse: 0 };
        this.powerUps.push(slot);
      }
      slot.kind = rpu.kind;
      slot.x = rpu.x;
      slot.y = rpu.y;
      slot.r = rpu.r;
      slot.life = typeof rpu.life === 'number' ? rpu.life : 10;
      slot.maxLife = typeof rpu.maxLife === 'number' ? rpu.maxLife : 16;
      slot.pulse = this.timeElapsed * 2;
    }

    if (Array.isArray(state.events)) {
      for (const ev of state.events) {
        if (ev.kind === 'hit') {
          const col = ev.color ?? '#EF4444';
          this.burstSparks(ev.x, ev.y, col, 7);
          this.shakeMag = Math.max(this.shakeMag, 4.5);
          if (col === '#EF4444') soundEngine.playPlayerHurt();
          else soundEngine.playShieldBlock();
          if (ev.text) {
            this.addFloatingText(ev.x, ev.y - 26, localizeOnlineEventText(ev.text, this.lang) ?? ev.text, col === '#EF4444' ? '#F87171' : '#7DD3FC', 1.0);
          }
        } else if (ev.kind === 'block') {
          soundEngine.playShieldBlock();
          this.burstSparks(ev.x, ev.y, ev.color ?? '#38BDF8', 8);
          if (ev.text) {
            this.addFloatingText(ev.x, ev.y - 26, localizeOnlineEventText(ev.text, this.lang) ?? ev.text, '#7DD3FC', 0.96);
          }
        } else if (ev.kind === 'deflect') {
          soundEngine.playDeflect();
          this.burstSparks(ev.x, ev.y, ev.color ?? '#FDE047', 10);
        } else if (ev.kind === 'dash') {
          soundEngine.playDash();
          this.burstSparks(ev.x, ev.y, ev.color ?? '#FDE68A', 8);
        } else if (ev.kind === 'strike') {
          soundEngine.playStrike();
        } else if (ev.kind === 'auto_shot') {
          soundEngine.playAutoShot();
        } else if (ev.kind === 'powerup') {
          soundEngine.playRelicPick();
          this.burstSparks(ev.x, ev.y, ev.color ?? '#FACC15', 14);
          if (ev.text) {
            this.addFloatingText(ev.x, ev.y - 24, localizeOnlineEventText(ev.text, this.lang) ?? ev.text, ev.color ?? '#FACC15', 1.08);
          }
        } else if (ev.kind === 'round_over') {
          const winPos = ev.role === 2 ? this.player2 : this.player;
          this.burstSparks(winPos.x, winPos.y, ev.role === 2 ? '#FB7185' : '#FBBF24', 30);
          this.spawnParticle({
            x: winPos.x,
            y: winPos.y,
            vx: 0,
            vy: 0,
            size: 160,
            maxLife: 0.45,
            color: ev.role === 2 ? '#FDA4AF' : '#FDE68A',
            alpha: 0.9,
            kind: 'ring',
          });
          soundEngine.playLevelClear();
        }
      }
    }

    if (state.winner !== null && !this.onlineMatchOverEmitted) {
      this.onlineMatchOverEmitted = true;
      if (state.seriesFinished || state.matchWinner !== null) {
        this.triggerFireworksCelebration(7.5, 'grand');
        soundEngine.playVictoryFanfare();
      } else {
        this.triggerFireworksCelebration(5.5, 'grand');
        soundEngine.playVictoryFanfare();
      }
      const snap = this.buildSnapshot();
      this.lastOnlineHudSyncMs = performance.now();
      this.callbacks.onHudUpdate(snap);
      this.callbacks.onVersusMatchOver?.(snap);
    } else {
      const nowMs = performance.now();
      if (snapPositions || nowMs - this.lastOnlineHudSyncMs >= 90) {
        this.lastOnlineHudSyncMs = nowMs;
        this.emitHudSnapshot();
      }
    }
  }

  public retryCurrentLevel(): void {
    this.player.hp = this.player.maxHp;
    this.player.shield = this.player.maxShield;
    this.player.shieldRegenDelay = 0;
    this.player.guardTimer = 0;
    this.player.guardCooldown = 0;
    this.player.overchargeTimer = 0;
    this.player.rapidFireTimer = 0;
    this.player.multishotTimer = 0;
    this.player.magnetTimer = 0;
    this.player.slowTimer = 0;
    this.player.speedBoostTimer = 0;
    this.player.spirit = this.player.maxSpirit > 100 ? this.player.maxSpirit : Math.max(this.player.spirit, 40);
    this.player.dashCharges = this.player.maxDashCharges;
    this.player.invulnTimer = 0.6;
    this.player.hurtFlash = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.loadLevel(this.level);
    this.paused = false;
    this.startLoop();
  }

  public jumpToLevel(levelNum: number, bannerText?: string): void {
    const safeLevel = Math.max(1, Math.min(MAX_LEVEL, Math.floor(levelNum)));
    this.player.hp = this.player.maxHp;
    this.player.shield = this.player.maxShield;
    this.player.shieldRegenDelay = 0;
    this.player.guardTimer = 0;
    this.player.guardCooldown = 0;
    this.player.overchargeTimer = 0;
    this.player.rapidFireTimer = 0;
    this.player.multishotTimer = 0;
    this.player.magnetTimer = 0;
    this.player.slowTimer = 0;
    this.player.speedBoostTimer = 0;
    this.player.spirit = this.player.maxSpirit > 100 ? this.player.maxSpirit : Math.max(this.player.spirit, 40);
    this.player.dashCharges = this.player.maxDashCharges;
    this.player.invulnTimer = 0.7;
    this.player.hurtFlash = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.loadLevel(safeLevel);
    if (bannerText) {
      this.addFloatingText(this.player.x, this.player.y - 54, bannerText, '#5EEAD4', 1.3);
    }
    this.paused = false;
    this.startLoop();
  }

  public advanceToNextLevelSeamless(nextLevelNum: number): void {
    const safeLevel = Math.max(1, Math.min(MAX_LEVEL, Math.floor(nextLevelNum)));
    const clearedLevel = Math.max(1, safeLevel - 1);
    const nextCfg = getLevelConfig(safeLevel);
    const enteredNewTier = nextCfg.dangerTier > 1 && safeLevel % TIER_LEVEL_SPAN === 1;
    const levelClearHeal = Math.max(24, Math.round(this.player.maxHp * 0.08));
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + levelClearHeal);
    this.player.shield = Math.min(this.player.maxShield, this.player.shield + Math.max(25, Math.round(this.player.maxShield * 0.45)));
    this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.75);
    this.loadLevel(safeLevel);
    this.spawnColorWave(
      this.player.x,
      this.player.y,
      25,
      460,
      enteredNewTier ? nextCfg.tierColor : '#5EEAD4',
      0.36
    );
    this.addFloatingText(
      this.player.x,
      this.player.y - 52,
      enteredNewTier
        ? `${t(this.lang, 'tierLabel').toUpperCase()} ${td(nextCfg.dangerTier, this.lang)}: ${localizeTierName(this.lang, nextCfg.dangerTier, nextCfg.tierNameEn, nextCfg.tierNameBn).toUpperCase()}!`
        : t(this.lang, 'levelClearedNext', {
            prev: formatNumber(clearedLevel, this.lang),
            next: formatNumber(safeLevel, this.lang),
          }),
      enteredNewTier ? nextCfg.tierColor : '#34D399',
      enteredNewTier ? 1.4 : 1.25
    );
    this.paused = false;
    soundEngine.setPaused(false);
    soundEngine.unlock();
    this.startLoop();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    soundEngine.setPaused(paused);
    if (paused) {
      this.clearAllInputs();
    } else {
      this.lastTimestamp = performance.now();
    }
  }

  public clearAllInputs(): void {
    this.heldKeys.clear();
    this.mouseActive = false;
    this.touchMoveVec = { x: 0, y: 0 };
    this.p2TouchMoveVec = { x: 0, y: 0 };
    this.strikeHeld = false;
    this.p2StrikeHeld = false;
    this.strikeBuffer = 0;
    this.dashBuffer = 0;
    this.pulseBuffer = 0;
    this.guardBuffer = 0;
    this.p2StrikeBuffer = 0;
    this.p2DashBuffer = 0;
    this.p2GuardBuffer = 0;
  }

  private clearTouchInputs = (): void => {
    this.touchMoveVec = { x: 0, y: 0 };
    this.p2TouchMoveVec = { x: 0, y: 0 };
    this.strikeHeld = false;
    this.p2StrikeHeld = false;
    this.strikeBuffer = 0;
    this.p2StrikeBuffer = 0;
    this.pinchPointers.clear();
    this.isPinching = false;
    this.pinchStartDist = 0;
  };

  public setTouchSensitivity(mult: number): void {
    const safe = Number.isFinite(mult) ? Math.max(0.65, Math.min(1.65, mult)) : 1.0;
    this.touchSensitivity = safe;
  }

  public setStrikeHeld(held: boolean): void {
    if (held) soundEngine.unlock();
    this.strikeHeld = held;
    if (held) {
      this.strikeBuffer = Math.max(this.strikeBuffer, 0.22);
    }
  }

  public setP2StrikeHeld(held: boolean): void {
    if (held) soundEngine.unlock();
    this.p2StrikeHeld = held;
    if (held) {
      this.p2StrikeBuffer = Math.max(this.p2StrikeBuffer, 0.22);
    }
  }

  public triggerTouchMove(dx: number, dy: number): void {
    const scaledX = dx * this.touchSensitivity;
    const scaledY = dy * this.touchSensitivity;
    const mag = Math.hypot(scaledX, scaledY);
    if (mag > 1) {
      this.touchMoveVec.x = scaledX / mag;
      this.touchMoveVec.y = scaledY / mag;
    } else {
      this.touchMoveVec.x = scaledX;
      this.touchMoveVec.y = scaledY;
    }
    if (Math.hypot(dx, dy) > 0.12) {
      this.mouseActive = false;
    }
  }

  public triggerStrike(): void {
    soundEngine.unlock();
    this.strikeBuffer = 0.22;
  }

  public triggerDash(): void {
    soundEngine.unlock();
    this.dashBuffer = 0.22;
  }

  public triggerPulse(): void {
    soundEngine.unlock();
    this.pulseBuffer = 0.24;
  }

  public triggerGuard(): void {
    soundEngine.unlock();
    this.guardBuffer = 0.24;
  }

  public triggerSkillMissile(): void {
    if (this.mode !== 'SOLO' || this.paused || this.skillMissileCd > 0 || this.player.hp <= 0) return;
    soundEngine.unlock();
    this.skillMissileCd = GameEngine.SKILL_MISSILE_BASE_CD * this.techCooldownMult;
    const p = this.player;
    const tierIdx = this.currentLevelConfig.dangerTier - 1;
    const dmg = Math.round(
      (56 + Math.min(280, this.level * 12)) * (1 + tierIdx * 0.95) * this.techDamageMult
    );
    const volleyCount = this.qualityTier === 'low' ? 8 : 10;
    for (let i = 0; i < volleyCount; i++) {
      const ang = p.facingAngle + ((i - (volleyCount - 1) / 2) * 0.21);
      this.pushProjectile({
        x: p.x + Math.cos(ang) * (p.r + 10),
        y: p.y + Math.sin(ang) * (p.r + 10),
        vx: Math.cos(ang) * 780,
        vy: Math.sin(ang) * 780,
        r: 9.5,
        fromPlayer: true,
        damage: dmg,
        life: 1.75,
        color: '#FB923C',
        homingRate: 5.6,
        splashRadius: 72,
        isBomb: true,
        isLargeBomb: true,
        visualStyle: 'magma_bomb',
      });
    }
    this.shakeMag = Math.max(this.shakeMag, 5.0);
    this.spawnColorWave(p.x, p.y, p.r, 180, '#FB923C', 0.38);
    this.burstSparks(p.x, p.y, '#FDBA74', 14);
    soundEngine.playShockwave();
    this.addFloatingText(p.x, p.y - p.r - 28, t(this.lang, 'skillMissile').toUpperCase() + '!', '#FB923C', 1.25);
    this.callbacks.onAchievementEvent?.({ type: 'skill_used', skillId: 'missile' });
    this.emitHudSnapshot();
  }

  public triggerSkillSurge(): void {
    if (this.mode !== 'SOLO' || this.paused || this.skillSurgeCd > 0 || this.player.hp <= 0) return;
    soundEngine.unlock();
    this.skillSurgeCd = GameEngine.SKILL_SURGE_BASE_CD * this.techCooldownMult;
    const p = this.player;
    p.overchargeTimer = Math.max(p.overchargeTimer, 8.5);
    p.rapidFireTimer = Math.max(p.rapidFireTimer, 8.5);
    p.multishotTimer = Math.max(p.multishotTimer, 8.5);
    p.speedBoostTimer = Math.max(p.speedBoostTimer, 6.0);
    this.spawnColorWave(p.x, p.y, p.r, 290, '#FACC15', 0.35);
    this.burstSparks(p.x, p.y, '#FDE047', 14);
    soundEngine.playPowerUp();
    this.addFloatingText(p.x, p.y - p.r - 28, t(this.lang, 'skillSurge').toUpperCase() + '!', '#FDE047', 1.25);
    this.callbacks.onAchievementEvent?.({ type: 'skill_used', skillId: 'surge' });
    this.emitHudSnapshot();
  }

  public triggerSkillShieldWave(): void {
    if (this.mode !== 'SOLO' || this.paused || this.skillWaveCd > 0 || this.player.hp <= 0) return;
    soundEngine.unlock();
    this.skillWaveCd = GameEngine.SKILL_WAVE_BASE_CD * this.techCooldownMult;
    const p = this.player;
    p.shield = Math.min(p.maxShield, p.shield + Math.max(25, Math.round(p.maxShield * 0.45)));
    p.guardTimer = Math.max(p.guardTimer, 2.1);
    const waveR = 320;
    this.spawnColorWave(p.x, p.y, p.r, waveR, '#38BDF8', 0.48);
    this.burstSparks(p.x, p.y, '#7DD3FC', 16);
    soundEngine.playPulse();

    // Clear nearby enemy projectiles & push/damage close foes
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (!proj.fromPlayer && Math.hypot(proj.x - p.x, proj.y - p.y) <= waveR) {
        this.burstSparks(proj.x, proj.y, '#7DD3FC', 3);
        this.releaseProjectileAt(i);
      }
    }
    const waveDmg = Math.round(70 * (1 + (this.currentLevelConfig.dangerTier - 1) * 0.9) * this.techDamageMult);
    for (const e of this.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= waveR + e.r) {
        const nx = dist > 0.1 ? dx / dist : 1;
        const ny = dist > 0.1 ? dy / dist : 0;
        this.damageEnemy(e, waveDmg, nx * 240, ny * 240);
      }
    }
    this.addFloatingText(p.x, p.y - p.r - 28, t(this.lang, 'skillShieldWave').toUpperCase() + '!', '#38BDF8', 1.25);
    this.callbacks.onAchievementEvent?.({ type: 'skill_used', skillId: 'wave' });
    this.emitHudSnapshot();
  }

  public setWeaponMode(mode: WeaponFireMode): void {
    if (this.mode !== 'SOLO' || this.player.hp <= 0) return;
    soundEngine.unlock();
    const nextMode: WeaponFireMode = this.weaponMode === mode && mode !== 'default' ? 'default' : mode;
    this.weaponMode = nextMode;
    const labelKey =
      nextMode === 'multishot'
        ? 'weaponMultiShort'
        : nextMode === 'bomb'
        ? 'weaponBombShort'
        : nextMode === 'plasma'
        ? 'weaponPlasmaShort'
        : 'shooterLabel';
    const accent =
      nextMode === 'multishot'
        ? '#22D3EE'
        : nextMode === 'bomb'
        ? '#FB923C'
        : nextMode === 'plasma'
        ? '#C084FC'
        : '#FDE047';
    this.burstSparks(this.player.x, this.player.y, accent, 5);
    this.addFloatingText(this.player.x, this.player.y - this.player.r - 22, t(this.lang, labelKey), accent, 1.08);
    this.emitHudSnapshot();
  }

  public triggerLifeSurge(): void {
    if (this.mode !== 'SOLO' || this.paused || this.skillLifeSurgeCd > 0 || this.player.hp <= 0) return;
    soundEngine.unlock();
    this.skillLifeSurgeCd = GameEngine.SKILL_LIFE_SURGE_BASE_CD * this.techCooldownMult;
    const p = this.player;
    const hpHeal = Math.max(120, Math.round(p.maxHp * 0.3));
    const shieldHeal = Math.max(20, Math.round(p.maxShield * 0.4));
    p.hp = Math.min(p.maxHp, p.hp + hpHeal);
    p.shield = Math.min(p.maxShield, p.shield + shieldHeal);
    p.invulnTimer = Math.max(p.invulnTimer, 0.45);
    this.spawnColorWave(p.x, p.y, p.r, 170, '#34D399', 0.32);
    this.burstSparks(p.x, p.y, '#6EE7B7', 10);
    soundEngine.playPowerUp();
    this.addFloatingText(p.x, p.y - p.r - 26, `+${td(hpHeal, this.lang)} ${t(this.lang, 'hpShort')}`, '#34D399', 1.24);
    this.emitHudSnapshot();
  }

  public triggerP2TouchMove(dx: number, dy: number): void {
    const scaledX = dx * this.touchSensitivity;
    const scaledY = dy * this.touchSensitivity;
    const mag = Math.hypot(scaledX, scaledY);
    if (mag > 1) {
      this.p2TouchMoveVec.x = scaledX / mag;
      this.p2TouchMoveVec.y = scaledY / mag;
    } else {
      this.p2TouchMoveVec.x = scaledX;
      this.p2TouchMoveVec.y = scaledY;
    }
  }

  public triggerP2Strike(): void {
    soundEngine.unlock();
    this.p2StrikeBuffer = 0.22;
  }

  public triggerP2Dash(): void {
    soundEngine.unlock();
    this.p2DashBuffer = 0.22;
  }

  public triggerP2Guard(): void {
    soundEngine.unlock();
    this.p2GuardBuffer = 0.24;
  }

  public triggerEmote(target: 1 | 2 | 'solo', emoteId: EmoteId, playSound: boolean = true): void {
    // Reuse any existing slot for this fighter so emotes replace cleanly without clutter
    let slot: ActiveEmote | undefined;
    for (let i = 0; i < this.activeEmotes.length; i++) {
      if (this.activeEmotes[i].target === target) {
        slot = this.activeEmotes[i];
        break;
      }
    }
    if (!slot) {
      if (this.activeEmotes.length >= MAX_ACTIVE_EMOTES) {
        slot = this.activeEmotes.shift()!;
      } else {
        slot = this.emotePool.pop() ?? {
          target,
          emoteId,
          life: 2.5,
          maxLife: 2.5,
          phase: 0,
        };
      }
      this.activeEmotes.push(slot);
    }
    slot.target = target;
    slot.emoteId = emoteId;
    slot.maxLife = 2.5;
    slot.life = 2.5;
    slot.phase = 0;
    if (playSound) {
      soundEngine.playEmote(emoteId);
    }
  }

  public destroy(): void {
    this.stopLoop();
    this.detachEvents();
    this.clearActiveEntitiesToPool();
    this.projectilePool.length = 0;
    this.enemyPool.length = 0;
    this.orbPool.length = 0;
    this.floatingTextPool.length = 0;
    this.colorWavePool.length = 0;
    this.trailPool.length = 0;
    this.powerUpPool.length = 0;
    this.emotePool.length = 0;
    this.heldKeys.clear();
    this.cachedSkyGrad = null;
    this.cachedFloorGrad = null;
    this.cachedVersusFloorGrad = null;
  }

  private startLoop(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      if (!this.running) return;
      const rawMs = now - this.lastTimestamp;
      const rawDt = rawMs / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.033);

      this.updateAdaptiveQuality(Math.max(1, rawMs), dt);
      if (!this.paused) {
        this.update(dt);
      }
      this.updateFireworks(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public loadLevel(levelNum: number): void {
    const isGroup50 = this.stageVariant === 'group_50';
    const cfg = isGroup50 ? getGroup50ArenaConfig() : getLevelConfig(levelNum);
    this.level = cfg.level;
    this.currentLevelConfig = cfg;
    this.levelTheme = cfg.theme;
    this.scene = isGroup50 ? 3 : cfg.biome === 'meadow' ? 1 : cfg.biome === 'mangrove' ? 2 : 3;
    this.levelStartTime = this.timeElapsed;
    this.levelHpLost = 0;

    this.clearActiveEntitiesToPool();
    this.pillars = [];
    this.braziers = [];
    this.portalOpen = false;
    this.waveStage = 1;
    this.hitstopTimer = 0;
    this.shakeMag = 0;
    this.lightningAlpha = 0;
    this.bloomSpawnTimer = 6.5;
    this.hazardSpawnTimer = Math.min(4.2, cfg.hazardInterval * 0.75);
    this.powerUpSpawnTimer = cfg.isBossLevel ? 4.8 : 5.8;
    this.windStreams = [];
    this.flowBoosts = [];
    this.meadowFlowers = [];
    this.windBoostTimer = 0;
    this.windBlessingActive = false;
    this.autoFireCooldown = 0;

    this.player.shield = this.player.maxShield;
    this.player.shieldRegenDelay = 0;
    this.player.guardTimer = 0;
    this.player.guardCooldown = 0;
    this.player.overchargeTimer = 0;
    this.player.rapidFireTimer = 0;
    this.player.multishotTimer = 0;
    this.player.magnetTimer = 0;
    this.player.slowTimer = 0;
    this.player.speedBoostTimer = 0;

    for (const p of this.particles) {
      p.active = false;
    }

    this.player.x = cfg.biome === 'meadow' ? 235 : 210;
    this.player.y = ARENA_H / 2;
    this.portalPos = cfg.isBossLevel
      ? { x: ARENA_W / 2, y: ARENA_H / 2 }
      : { x: ARENA_W - 125, y: ARENA_H / 2 };

    this.pillars = cfg.pillars.map((p) => ({ ...p }));
    this.braziers = cfg.braziers.map((b, idx) => ({
      ...b,
      lit: false,
      pulse: idx * 1.1,
    }));
    this.windStreams = cfg.windStreams.map((w) => ({ ...w }));
    this.flowBoosts = cfg.flowBoosts.map((f, idx) => ({
      ...f,
      cooldown: 0,
      pulse: idx * 1.4,
    }));

    this.spawnFlowersCluster(ARENA_W * 0.23, ARENA_H * 0.25, 6);
    this.spawnFlowersCluster(ARENA_W * 0.62, ARENA_H * 0.72, 7);

    const initialWave = cfg.waves[0] ?? cfg.wave1;
    for (const enemySpec of initialWave) {
      this.spawnEnemy(enemySpec.kind, enemySpec.x, enemySpec.y);
    }

    if (cfg.isMilestone5 || cfg.isBossLevel) {
      this.spawnRandomPowerUp(ARENA_W * 0.42, ARENA_H * 0.5 + (Math.random() - 0.5) * 200);
    }
    if (cfg.isMilestone50 || cfg.isMilestone100) {
      this.spawnRandomPowerUp(ARENA_W * 0.36, ARENA_H * 0.34);
    }
    if (cfg.isMilestone100) {
      this.spawnRandomPowerUp(ARENA_W * 0.36, ARENA_H * 0.66);
    }

    if (isGroup50) {
      this.lightningCooldown = 2.8;
      this.addFloatingText(
        this.player.x,
        this.player.y - 54,
        `⚔ ${t(this.lang, 'group50ArenaBadge').toUpperCase()}`,
        cfg.theme.accentColor,
        1.35,
        2.1
      );
      this.waveBannerText = `⚔ ${t(this.lang, 'group50ArenaBadge')} · ${t(this.lang, 'wave')} ${td(1, this.lang)}/${td(cfg.waves.length, this.lang)}`;
      this.waveBannerTimer = 2.3;
    } else if (cfg.isBossLevel) {
      const bossArch = getBossArchetypeForLevel(cfg.level);
      const bossName = localizeBossArchetype(bossArch, this.lang).name;
      this.lightningCooldown = 2.5;
      this.addFloatingText(
        this.player.x,
        this.player.y - 56,
        `⚠ ${bossName.toUpperCase()} · ${t(this.lang, 'levelN', { n: formatNumber(cfg.level, this.lang) })}`,
        bossArch.accentColor,
        1.35,
        2.1
      );
      this.waveBannerText = `⚠ ${bossName} · ${t(this.lang, 'levelN', { n: formatNumber(cfg.level, this.lang) })}`;
      this.waveBannerTimer = 2.8;
    } else {
      if (cfg.dangerTier >= 2) {
        this.addFloatingText(
          this.player.x,
          this.player.y - 52,
          `${t(this.lang, 'tierLabel').toUpperCase()} ${td(cfg.dangerTier, this.lang)}: ${localizeTierName(this.lang, cfg.dangerTier, cfg.tierNameEn, cfg.tierNameBn).toUpperCase()} · ${t(this.lang, 'levelN', { n: formatNumber(cfg.level, this.lang) })}`,
          cfg.tierColor,
          1.28
        );
      }
      const hcTag = cfg.level >= 100 ? '🔥 ' : '';
      this.waveBannerText = `${hcTag}${t(this.lang, 'stageWaveBanner', {
        stage: formatNumber(cfg.level, this.lang),
        wave: td(1, this.lang),
        total: td(cfg.waves.length, this.lang),
      })}`;
      this.waveBannerTimer = cfg.level >= 100 ? 2.1 : 1.5;
    }

    this.camX = this.player.x;
    this.camY = this.player.y;
    this.camLeadX = 0;
    this.camLeadY = 0;
    this.zoomFactor = 1.0;
    this.targetZoomFactor = 1.0;
    this.clampSoloCamera();
    this.sceneFadeAlpha = 0.85;
    this.emitHudSnapshot();
  }

  private spawnFlowersCluster(cx: number, cy: number, count: number): void {
    const palette = ['#FDE047', '#F472B6', '#6EE7B7', '#FDBA74', '#C4B5FD'];
    for (let i = 0; i < count; i++) {
      if (this.meadowFlowers.length >= 65) break;
      const ang = Math.random() * Math.PI * 2;
      const dist = 24 + Math.random() * 115;
      this.meadowFlowers.push({
        x: Math.max(125, Math.min(ARENA_W - 105, cx + Math.cos(ang) * dist)),
        y: Math.max(95, Math.min(ARENA_H - 125, cy + Math.sin(ang) * dist)),
        size: 5 + Math.random() * 4.5,
        color: palette[Math.floor(Math.random() * palette.length)],
        open: 0.05,
        swayPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  private isLargeEnemyKind(kind: EnemyKind): boolean {
    return kind === 'brute' || kind === 'giant_shooter' || kind === 'titan';
  }

  private spawnEnemy(kind: EnemyKind, rawX: number, rawY: number, isMiniSplit: boolean = false): void {
    const id = this.nextEnemyId++;
    const x = Math.max(150, Math.min(ARENA_W - 120, rawX));
    const y = Math.max(125, Math.min(ARENA_H - 135, rawY));
    const isGroup50 = this.stageVariant === 'group_50';
    const powerArmorScale = isGroup50
      ? Math.max(1, getBundlePowerTier(this.equippedBundle) / 22)
      : 1;
    const hpMult = this.currentLevelConfig.enemyHpMult * powerArmorScale;
    const spdMult = this.currentLevelConfig.enemySpeedMult;
    const largeMult = this.currentLevelConfig.largeEnemyScaleMult;
    const tierIdx = this.currentLevelConfig.dangerTier - 1;
    // Clear 3-stage enemy size scaling: Normal (<100) -> Every 10th level bigger -> Level 100+ massive
    const isLv100Plus = this.level >= 100;
    const twoLevelStep = Math.floor(this.level / 2);
    const smallRadiusStep = Math.min(2, Math.floor(twoLevelStep / 3) + Math.min(1, tierIdx));
    const bruteRadiusBoost = Math.min(
      8,
      Math.round(Math.min(5, twoLevelStep * 0.85) + Math.min(3, Math.sqrt(Math.max(0, twoLevelStep - 5)) * 0.45 + tierIdx))
    );
    const colossusRadiusBoost = Math.min(
      10,
      Math.round(Math.min(6, twoLevelStep * 0.95) + Math.min(4, Math.sqrt(Math.max(0, twoLevelStep - 5)) * 0.55 + tierIdx))
    );
    const lv100SmallBoost = isLv100Plus ? 5 + Math.min(3, Math.floor((this.level - 100) / 25)) : 0;
    const lv100MediumMult = isLv100Plus ? 1.32 + Math.min(0.14, (this.level - 100) * 0.002) : 1;

    const resolveSpawnClearance = (sx: number, sy: number, r: number): { x: number; y: number } => {
      const margin = Math.max(105, r + 24);
      let cx = Math.max(margin, Math.min(ARENA_W - margin, sx));
      let cy = Math.max(margin, Math.min(ARENA_H - margin, sy));
      for (const pil of this.pillars) {
        const pdx = cx - pil.x;
        const pdy = cy - pil.y;
        const pdist = Math.hypot(pdx, pdy);
        const minDist = r + pil.r + 6;
        if (pdist < minDist) {
          const ang = pdist > 0.001 ? Math.atan2(pdy, pdx) : 0;
          cx = pil.x + Math.cos(ang) * minDist;
          cy = pil.y + Math.sin(ang) * minDist;
        }
      }
      return {
        x: Math.max(margin, Math.min(ARENA_W - margin, cx)),
        y: Math.max(margin, Math.min(ARENA_H - margin, cy)),
      };
    };

    const e = this.acquireEnemy();
    e.id = id;
    e.kind = kind;
    e.x = x;
    e.y = y;
    e.vx = 0;
    e.vy = 0;
    e.shieldHp = 0;
    e.maxShieldHp = 0;
    e.buffTimer = 0;
    e.isMiniSplit = isMiniSplit;
    e.state = 'chase';
    e.stateTimer = 0;
    e.flashTimer = 0;
    e.aimAngle = Math.PI;
    e.phase = 1;
    e.attackPattern = 0;
    e.squashX = 1;
    e.squashY = 1;
    e.bossArchetype = undefined;

    const consecRateScale = 1.08 + Math.min(0.55, (this.level - 1) * 0.018) + tierIdx * 0.16;

    if (kind === 'wisp') {
      const hp = Math.round(78 * hpMult);
      e.r = 16 + Math.min(2, smallRadiusStep) + lv100SmallBoost;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round(212 * spdMult);
      e.attackCooldown = (0.45 + Math.random() * 0.35) / consecRateScale;
    } else if (kind === 'stalker') {
      const hp = Math.round(118 * hpMult);
      e.r = 18 + smallRadiusStep + lv100SmallBoost;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round(268 * spdMult);
      e.attackCooldown = (0.35 + Math.random() * 0.28) / consecRateScale;
    } else if (kind === 'spitter') {
      const hp = Math.round(128 * hpMult);
      e.r = 20 + smallRadiusStep + lv100SmallBoost;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round(168 * spdMult);
      e.attackCooldown = (0.48 + Math.random() * 0.32) / consecRateScale;
    } else if (kind === 'predictor') {
      const hp = Math.round(110 * hpMult);
      e.r = 19 + smallRadiusStep + lv100SmallBoost;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round(176 * spdMult);
      e.attackCooldown = (0.5 + Math.random() * 0.3) / consecRateScale;
    } else if (kind === 'shielded') {
      const hp = Math.round(145 * hpMult);
      const shieldHp = Math.round(98 * hpMult);
      e.r = 21 + smallRadiusStep + lv100SmallBoost;
      e.hp = hp;
      e.maxHp = hp;
      e.shieldHp = shieldHp;
      e.maxShieldHp = shieldHp;
      e.speed = Math.round(162 * spdMult);
      e.attackCooldown = (0.55 + Math.random() * 0.32) / Math.max(1, consecRateScale - 0.04);
    } else if (kind === 'splitter') {
      const hp = isMiniSplit ? Math.round(64 * hpMult) : Math.round(122 * hpMult);
      e.r = isMiniSplit ? 13 + Math.min(2, smallRadiusStep) + Math.floor(lv100SmallBoost * 0.5) : 19 + smallRadiusStep + lv100SmallBoost;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round((isMiniSplit ? 285 : 186) * spdMult);
      e.attackCooldown = (isMiniSplit ? 0.32 : 0.48 + Math.random() * 0.3) / consecRateScale;
    } else if (kind === 'healer') {
      const hp = Math.round(120 * hpMult);
      e.r = 19 + smallRadiusStep + lv100SmallBoost;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round(154 * spdMult);
      e.attackCooldown = (0.95 + Math.random() * 0.35) / Math.max(1, consecRateScale - 0.06);
    } else if (kind === 'brute') {
      const baseBruteR = Math.min(43, 35 + Math.round(bruteRadiusBoost));
      const r = Math.min(62, Math.round(baseBruteR * lv100MediumMult));
      const pos = resolveSpawnClearance(x, y, r);
      const bruteEliteBonus = 560 + Math.min(480, twoLevelStep * 36);
      const hp = Math.round(bruteEliteBonus * hpMult);
      e.x = pos.x;
      e.y = pos.y;
      e.r = r;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round(174 * spdMult);
      e.attackCooldown = (0.52 + Math.random() * 0.28) / Math.max(1, consecRateScale - 0.06);
    } else if (kind === 'giant_shooter') {
      const baseShooterR = Math.min(47, 38 + Math.round(colossusRadiusBoost * 0.9));
      const r = Math.min(66, Math.round(baseShooterR * lv100MediumMult));
      const pos = resolveSpawnClearance(x, y, r);
      const shooterEliteBonus = 880 + Math.min(680, twoLevelStep * 48);
      const hp = Math.round(shooterEliteBonus * hpMult);
      e.x = pos.x;
      e.y = pos.y;
      e.r = r;
      e.hp = hp;
      e.maxHp = hp;
      e.speed = Math.round(142 * spdMult);
      e.attackCooldown = (0.52 + Math.random() * 0.28) / Math.max(1, consecRateScale - 0.06);
    } else if (kind === 'titan') {
      const baseTitanR = Math.min(62, 52 + Math.round(colossusRadiusBoost));
      const r = Math.min(86, Math.round(baseTitanR * lv100MediumMult));
      const pos = resolveSpawnClearance(x, y, r);
      const titanEliteBonus = 1280 + Math.min(920, twoLevelStep * 65);
      const hp = Math.round(titanEliteBonus * hpMult);
      const shieldHp = Math.round((420 + Math.min(420, twoLevelStep * 30)) * hpMult);
      e.x = pos.x;
      e.y = pos.y;
      e.r = r;
      e.hp = hp;
      e.maxHp = hp;
      e.shieldHp = shieldHp;
      e.maxShieldHp = shieldHp;
      e.speed = Math.round(156 * spdMult);
      e.attackCooldown = (0.56 + Math.random() * 0.26) / Math.max(1, consecRateScale - 0.04);
    } else {
      const bossTier = Math.max(0, Math.floor(this.level / 10) - 1);
      const bossStep = Math.max(1, Math.floor(this.level / 10));
      const bossArch = getBossArchetypeForLevel(this.level);
      const milestoneMult = this.currentLevelConfig.isMilestone100
        ? 2.45
        : this.currentLevelConfig.isMilestone50
        ? 1.78
        : 1.15 + Math.min(0.95, bossStep * 0.11);
      const clampedBossBase =
        3200 + Math.min(3400, bossTier * 340) + Math.min(1800, Math.sqrt(bossTier) * 340);
      const bossHp = Math.round(clampedBossBase * hpMult * milestoneMult);
      const bossBaseR = isLv100Plus ? 108 : this.currentLevelConfig.isMilestone50 ? 92 : 86;
      const bossRadius = Math.min(
        isLv100Plus ? 124 : 104,
        bossBaseR +
          bossArch.radiusBonus +
          Math.min(14, Math.round(Math.min(10, bossTier * 1.8) + Math.sqrt(Math.max(0, bossTier - 5)) + tierIdx * 2))
      );
      const pos = resolveSpawnClearance(x, y, bossRadius);
      e.x = pos.x;
      e.y = pos.y;
      e.kind = 'boss';
      e.bossArchetype = bossArch;
      e.r = bossRadius;
      e.hp = bossHp;
      e.maxHp = bossHp;
      if (this.level >= 10 || bossArch.plasmaShieldRegen) {
        const bossShieldBase = (bossArch.plasmaShieldRegen ? 720 : 480) + Math.min(820, bossTier * 120);
        const bossShield = Math.round(bossShieldBase * hpMult * (milestoneMult > 1.25 ? 1.24 : 1));
        e.shieldHp = bossShield;
        e.maxShieldHp = bossShield;
      }
      e.speed = Math.round((this.currentLevelConfig.isMilestone100 ? 245 : 225) * bossArch.speedMult * spdMult);
      e.attackCooldown = (this.currentLevelConfig.isMilestone100 ? 0.45 : 0.55) / consecRateScale;
    }

    // Every 10th-level Titan Boss stage spawns visibly bigger non-boss enemies; Level 100+ grows them even larger
    if (this.currentLevelConfig.isBossLevel && e.kind !== 'boss' && !isMiniSplit) {
      const bossGuardMult = isLv100Plus ? 1.38 : 1.32;
      const minGuardR = isLv100Plus ? 30 : 25;
      const maxGuardR = isLv100Plus ? 94 : 80;
      e.r = Math.min(maxGuardR, Math.max(minGuardR, Math.round(e.r * bossGuardMult)));
      const pos = resolveSpawnClearance(e.x, e.y, e.r);
      e.x = pos.x;
      e.y = pos.y;
    }

    this.enemies.push(e);
  }

  private update(dt: number): void {
    this.timeElapsed += dt;

    // Fast, smooth exponential shake decay & subtle atmospheric transitions (zero harsh strobe flicker)
    this.shakeMag = this.shakeMag > 0.05 ? this.shakeMag * Math.exp(-16 * dt) : 0;
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.6);
    this.sceneFadeAlpha = Math.max(0, this.sceneFadeAlpha - dt * 3.0);

    if (this.currentLevelConfig.biome === 'temple') {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningAlpha = 0.06;
        this.lightningCooldown = 7.5 + Math.random() * 6.0;
        soundEngine.playThunder();
      }
      // Gentle monsoon rain particles (adaptive quality skip on low-end GPUs)
      const rainProb = this.qualityTier === 'low' ? 0.14 : this.qualityTier === 'medium' ? 0.32 : 0.48;
      if (Math.random() < rainProb) {
        this.spawnParticle({
          x: this.camX - this.viewW / 2 + Math.random() * (this.viewW + 240),
          y: this.camY - this.viewH / 2 - 20,
          vx: -180,
          vy: 740,
          size: 14,
          maxLife: 0.65,
          color: '#93C5FD',
          alpha: 0.3,
          kind: 'rain',
        });
      }
    }

    // Update input buffers
    this.strikeBuffer = Math.max(0, this.strikeBuffer - dt);
    this.dashBuffer = Math.max(0, this.dashBuffer - dt);
    this.pulseBuffer = Math.max(0, this.pulseBuffer - dt);
    this.guardBuffer = Math.max(0, this.guardBuffer - dt);
    this.p2StrikeBuffer = Math.max(0, this.p2StrikeBuffer - dt);
    this.p2DashBuffer = Math.max(0, this.p2DashBuffer - dt);
    this.p2GuardBuffer = Math.max(0, this.p2GuardBuffer - dt);
    this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
    this.updateEmotes(dt);

    if (this.mode === 'VERSUS') {
      this.updateVersus(dt);
      while (this.projectiles.length > MAX_PROJECTILES) {
        this.releaseProjectileAt(0);
      }
      return;
    }

    if (this.mode === 'ONLINE_VERSUS') {
      this.updateOnlineVersus(dt);
      while (this.projectiles.length > MAX_PROJECTILES) {
        this.releaseProjectileAt(0);
      }
      return;
    }

    this.updatePlayer(dt);
    this.updateWindAndAtmosphere(dt);
    this.updateBraziers(dt);
    this.updateBlooms(dt);
    this.updatePowerUps(dt);
    this.updateHazards(dt);
    this.updateEnemies(dt);
    this.updateBossLasers(dt);
    this.updateProjectiles(dt);
    const maxProj = this.getEffectiveMaxProjectiles();
    while (this.projectiles.length > maxProj) {
      this.releaseProjectileAt(0);
    }
    this.updateOrbs(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);
    this.checkWaveAndPortal(dt);

    // Smooth velocity-based camera tracking matched to fast movement speed
    const vxNorm = Math.max(-1, Math.min(1, this.player.vx / 1120));
    const vyNorm = Math.max(-1, Math.min(1, this.player.vy / 1120));
    const leadTargetX = vxNorm * 52;
    const leadTargetY = vyNorm * 34;
    const leadLerp = 1 - Math.exp(-9.0 * dt);
    this.camLeadX += (leadTargetX - this.camLeadX) * leadLerp;
    this.camLeadY += (leadTargetY - this.camLeadY) * leadLerp;

    const targetCamX = this.player.x + this.camLeadX;
    const targetCamY = this.player.y + this.camLeadY;
    const camLerp = 1 - Math.exp(-19.0 * dt);
    this.camX += (targetCamX - this.camX) * camLerp;
    this.camY += (targetCamY - this.camY) * camLerp;

    this.clampSoloCamera();

    // Combo decay & elastic pop spring
    this.comboPopScale = 1 + (this.comboPopScale - 1) * Math.exp(-14 * dt);
    if (this.combo > 0) {
      this.comboTimer -= dt * 0.26;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
        this.comboPopScale = 1;
      }
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    this.skillMissileCd = Math.max(0, this.skillMissileCd - dt);
    this.skillSurgeCd = Math.max(0, this.skillSurgeCd - dt);
    this.skillWaveCd = Math.max(0, this.skillWaveCd - dt);
    this.skillLifeSurgeCd = Math.max(0, this.skillLifeSurgeCd - dt);
    this.leftDroneCooldown = Math.max(0, this.leftDroneCooldown - dt);
    this.rightDroneCooldown = Math.max(0, this.rightDroneCooldown - dt);
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
      if (this.waveBannerTimer <= 0) {
        this.waveBannerText = '';
      }
    }

    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.strikeCooldown = Math.max(0, p.strikeCooldown - dt);
    p.strikeAnimTimer = Math.max(0, p.strikeAnimTimer - dt);
    p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    p.pulseWaveTimer = Math.max(0, p.pulseWaveTimer - dt);
    p.guardTimer = Math.max(0, p.guardTimer - dt);
    p.guardCooldown = Math.max(0, p.guardCooldown - dt);
    p.shieldRegenDelay = Math.max(0, p.shieldRegenDelay - dt);
    p.overchargeTimer = Math.max(0, p.overchargeTimer - dt);
    p.rapidFireTimer = Math.max(0, p.rapidFireTimer - dt);
    p.multishotTimer = Math.max(0, p.multishotTimer - dt);
    p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    p.slowTimer = Math.max(0, p.slowTimer - dt);
    p.speedBoostTimer = Math.max(0, p.speedBoostTimer - dt);

    // Passive shield recharge out of danger
    if (p.shieldRegenDelay <= 0 && p.shield < p.maxShield) {
      const regenScale = Math.max(1, p.maxShield / 100);
      p.shield = Math.min(p.maxShield, p.shield + 6.5 * regenScale * dt);
    }

    // Recover squash & stretch smoothly
    p.squashX += (1 - p.squashX) * (1 - Math.exp(-16 * dt));
    p.squashY += (1 - p.squashY) * (1 - Math.exp(-16 * dt));

    // Recharge dash pips
    if (p.dashCharges < p.maxDashCharges) {
      p.dashRecharge += dt;
      if (p.dashRecharge >= p.dashRechargeTime) {
        p.dashCharges++;
        p.dashRecharge = 0;
      }
    }

    // Movement vector from held keys + touch
    let mx = this.touchMoveVec.x;
    let my = this.touchMoveVec.y;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) my -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) my += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) mx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) mx += 1;

    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }

    // Smart viewport-wide threat-weighted enemy selection with anti-flip hysteresis
    const soloScale = this.getSoloCameraScale();
    const AUTO_SHOOT_RANGE = Math.max(
      900,
      Math.min(1340, Math.hypot(this.viewW / (2 * soloScale), this.viewH / (2 * soloScale)) + 180)
    );
    let nearestEnemy: Enemy | null = null;
    let bestEnemyScore = Infinity;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      const edgeDist = Math.max(0, d - e.r);
      if (d <= AUTO_SHOOT_RANGE + e.r) {
        let score = edgeDist;
        if (e.id === this.lockedTargetId) score -= 56;
        if (e.state === 'telegraph' || e.state === 'attack') score -= 60;
        if (e.hp / Math.max(1, e.maxHp) < 0.35) score -= 30;
        if (e.kind === 'boss') score -= 22;
        if (score < bestEnemyScore) {
          bestEnemyScore = score;
          nearestEnemy = e;
        }
      }
    }
    this.lockedTargetId = nearestEnemy ? nearestEnemy.id : -1;

    // Aiming: face locked target with predictive lead (unless recently manually aimed)
    if (nearestEnemy && this.timeElapsed - this.lastManualAimTime > 0.24) {
      const targetAngle = this.computePredictiveAimAngle(
        p.x,
        p.y,
        nearestEnemy.x,
        nearestEnemy.y,
        nearestEnemy.vx,
        nearestEnemy.vy,
        1020 * this.equippedBundle.bulletSpeedMult
      );
      const diff = this.normalizeAngle(targetAngle - p.facingAngle);
      p.facingAngle = this.normalizeAngle(p.facingAngle + diff * (1 - Math.exp(-36 * dt)));
    } else if (this.mouseActive) {
      const soloScale = this.getSoloCameraScale();
      const worldMouseX = (this.mouseScreen.x - this.viewW / 2) / soloScale + this.camX;
      const worldMouseY = (this.mouseScreen.y - this.viewH / 2) / soloScale + this.camY;
      const targetAngle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
      const diff = this.normalizeAngle(targetAngle - p.facingAngle);
      p.facingAngle = this.normalizeAngle(p.facingAngle + diff * (1 - Math.exp(-34 * dt)));
    } else if (mag > 0.1) {
      const targetAngle = Math.atan2(my, mx);
      const diff = this.normalizeAngle(targetAngle - p.facingAngle);
      p.facingAngle = this.normalizeAngle(p.facingAngle + diff * (1 - Math.exp(-34 * dt)));
    }

    this.dashCritWindow = Math.max(0, this.dashCritWindow - dt);

    // Execute buffered Dash
    if (this.dashBuffer > 0 && p.dashCharges > 0 && p.dashTimer <= 0) {
      this.dashBuffer = 0;
      p.dashCharges--;
      p.dashTimer = 0.16;
      this.dashCritWindow = 0.42;
      p.invulnTimer = Math.max(p.invulnTimer, 0.29);
      if (mag > 0.1) {
        p.dashDirX = mx;
        p.dashDirY = my;
      } else {
        p.dashDirX = Math.cos(p.facingAngle);
        p.dashDirY = Math.sin(p.facingAngle);
      }
      p.squashX = 1.38;
      p.squashY = 0.72;
      soundEngine.playDash();

      for (let i = 0; i < 8; i++) {
        this.spawnParticle({
          x: p.x,
          y: p.y,
          vx: -p.dashDirX * (120 + Math.random() * 140) + (Math.random() - 0.5) * 75,
          vy: -p.dashDirY * (120 + Math.random() * 140) + (Math.random() - 0.5) * 75,
          size: 4.4,
          maxLife: 0.34,
          color: '#FDE68A',
          alpha: 0.85,
          kind: 'spark',
        });
      }
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      this.dashCritWindow = 0.26;
      const dashSpeed = 2240;
      p.vx = p.dashDirX * dashSpeed;
      p.vy = p.dashDirY * dashSpeed;

      // Afterimage trail
      if (Math.random() < 0.85) {
        this.spawnParticle({
          x: p.x,
          y: p.y,
          vx: 0,
          vy: 0,
          size: p.r,
          maxLife: 0.22,
          color: '#F59E0B',
          alpha: 0.48,
          kind: 'afterimage',
          angle: p.facingAngle,
        });
      }
    } else {
      const baseSpeed = 1280;
      const flowMult = this.windBoostTimer > 0 ? 1.35 : this.windBlessingActive ? 1.15 : 1.0;
      const speedOrbMult = p.speedBoostTimer > 0 ? 1.32 : 1.0;
      const moveSpeed = baseSpeed * flowMult * speedOrbMult * this.equippedBundle.moveSpeedMult;
      const accelRate = this.equippedBundle.moveSpeedMult >= 1.3 ? 96 : 78;
      const accel = 1 - Math.exp(-accelRate * dt);

      // Gentle ambient wind stream glide push
      let streamVx = 0;
      let streamVy = 0;
      for (const ws of this.windStreams) {
        if (p.x >= ws.x && p.x <= ws.x + ws.w && p.y >= ws.y && p.y <= ws.y + ws.h) {
          streamVx += ws.dirX * 110;
          streamVy += ws.dirY * 110;
        }
      }

      p.vx += (mx * moveSpeed + streamVx - p.vx) * accel;
      p.vy += (my * moveSpeed + streamVy - p.vy) * accel;

      if (mag > 0.35) {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = this.windBoostTimer > 0 ? 0.08 : 0.13;
          this.spawnParticle({
            x: p.x - Math.cos(p.facingAngle) * 8 + (Math.random() - 0.5) * 10,
            y: p.y - Math.sin(p.facingAngle) * 8 + 10,
            vx: -p.vx * 0.12 + (Math.random() - 0.5) * 20,
            vy: -p.vy * 0.12 - 8,
            size: this.windBoostTimer > 0 ? 3.2 : 2.2,
            maxLife: 0.32,
            color: this.windBoostTimer > 0 ? '#5EEAD4' : this.scene === 2 ? '#6EE7B7' : '#94A3B8',
            alpha: this.windBoostTimer > 0 ? 0.5 : 0.32,
            kind: 'spark',
          });
        }
      }
    }

    // Light trail behind lantern
    this.trailSpawnTimer -= dt;
    if (this.trailSpawnTimer <= 0 && (Math.hypot(p.vx, p.vy) > 45 || p.dashTimer > 0)) {
      this.trailSpawnTimer = 0.025;
      const lx = p.x + Math.cos(p.facingAngle) * (p.r + 3);
      const ly = p.y + Math.sin(p.facingAngle) * (p.r + 3);
      this.pushTrailPoint(this.lanternTrail, 26, lx, ly, 0.42);
    }

    // Wind Blessing passive spirit regeneration & extra dash recharge while boosted
    if (this.windBlessingActive) {
      this.addSpirit(5.5 * dt);
    }
    if ((this.windBoostTimer > 0 || p.speedBoostTimer > 0) && p.dashCharges < p.maxDashCharges) {
      p.dashRecharge += dt * 0.65;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Arena boundary collision (with shore margin on Scene 1 left/bottom)
    const extraWallPad = Math.max(0, p.r - 17) * 0.65;
    const minX = (this.scene === 1 ? 110 : 72) + extraWallPad;
    const maxX = ARENA_W - 72 - extraWallPad;
    const minY = 76 + extraWallPad;
    const maxY = (this.scene === 1 ? ARENA_H - 110 : ARENA_H - 76) - extraWallPad;
    p.x = Math.max(minX, Math.min(maxX, p.x));
    p.y = Math.max(minY, Math.min(maxY, p.y));

    // Pillar collision
    for (const pil of this.pillars) {
      const dx = p.x - pil.x;
      const dy = p.y - pil.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p.r + pil.r;
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        p.x += (dx / dist) * push;
        p.y += (dy / dist) * push;
      }
    }

    // Execute buffered Shield Guard
    if (this.guardBuffer > 0 && p.guardCooldown <= 0) {
      this.guardBuffer = 0;
      this.activateShieldGuard();
    }

    // Execute buffered or held Lantern Strike
    if ((this.strikeBuffer > 0 || this.strikeHeld) && p.strikeCooldown <= 0) {
      this.strikeBuffer = 0;
      this.performLanternStrike();
    }

    // Execute buffered Spirit Pulse
    if (this.pulseBuffer > 0 && p.spirit >= p.maxSpirit) {
      this.pulseBuffer = 0;
      this.performSpiritPulse();
    }

    // Continuous auto-fire from front (mouth/nose) toward nearest enemy in range
    this.autoFireCooldown = Math.max(0, this.autoFireCooldown - dt);
    if (nearestEnemy && this.autoFireCooldown <= 0 && p.hp > 0) {
      this.fireAutoShot(nearestEnemy);
    }

    // Dual Wingman Drones flanking rapid auto-fire with predictive aim
    if (nearestEnemy && p.hp > 0) {
      const perpX = -Math.sin(p.facingAngle);
      const perpY = Math.cos(p.facingAngle);
      const wingDist = p.r + 22;
      const tierIdx = this.currentLevelConfig.dangerTier - 1;
      const tierMult = 1 + tierIdx * 0.92 + Math.pow(tierIdx, 1.25) * 0.4;
      const droneLvSurvivalMult =
        this.level >= 300
          ? 2.25 + Math.min(2.4, Math.sqrt(this.level - 300) * 0.13)
          : this.level >= 200
          ? 1.42 + Math.min(0.8, (this.level - 200) * 0.008)
          : 1;
      const droneLvCdScale = this.level >= 300 ? 0.78 : this.level >= 200 ? 0.88 : 1;
      const lvlBase = 8 + Math.min(58, Math.floor(this.level * 1.05));
      const droneProjSpd = 1080;

      if (this.leftDroneCooldown <= 0) {
        const dx = p.x - perpX * wingDist;
        const dy = p.y - perpY * wingDist;
        const leftStyle = this.leftDrone.projectileStyle ?? 'pierce_bolt';
        const leftProfile = getProjectilePowerProfile(leftStyle);
        const leftSpd = droneProjSpd * leftProfile.speedFactor;
        const ang = this.computePredictiveAimAngle(
          dx,
          dy,
          nearestEnemy.x,
          nearestEnemy.y,
          nearestEnemy.vx,
          nearestEnemy.vy,
          leftSpd
        );
        const dDmg = Math.max(
          18,
          Math.round(
            lvlBase *
              4 *
              tierMult *
              droneLvSurvivalMult *
              (this.leftDrone.damageBase / 11) *
              SIDE_DRONE_POWER_MULT *
              leftProfile.powerMult *
              this.techDronePowerMult *
              (p.overchargeTimer > 0 ? 1.4 : 1)
          )
        );
        for (const spread of [-0.045, 0.045]) {
          const sAng = ang + spread;
          this.pushProjectile({
            x: dx + Math.cos(sAng) * 8,
            y: dy + Math.sin(sAng) * 8,
            vx: Math.cos(sAng) * leftSpd,
            vy: Math.sin(sAng) * leftSpd,
            r: 4.9,
            fromPlayer: true,
            isAuto: true,
            damage: dDmg,
            life: 0.94,
            color: this.leftDrone.projectileColor,
            visualStyle: leftStyle,
          });
        }
        this.leftDroneCooldown = Math.max(
          0.095,
          (this.leftDrone.fireInterval * 0.58 * droneLvCdScale) / (p.rapidFireTimer > 0 ? 1.55 : 1)
        );
      }

      if (this.rightDroneCooldown <= 0) {
        const dx = p.x + perpX * wingDist;
        const dy = p.y + perpY * wingDist;
        const rightStyle = this.rightDrone.projectileStyle ?? 'shock_orb';
        const rightProfile = getProjectilePowerProfile(rightStyle);
        const rightSpd = droneProjSpd * rightProfile.speedFactor;
        const ang = this.computePredictiveAimAngle(
          dx,
          dy,
          nearestEnemy.x,
          nearestEnemy.y,
          nearestEnemy.vx,
          nearestEnemy.vy,
          rightSpd
        );
        const dDmg = Math.max(
          18,
          Math.round(
            lvlBase *
              4 *
              tierMult *
              droneLvSurvivalMult *
              (this.rightDrone.damageBase / 11) *
              SIDE_DRONE_POWER_MULT *
              rightProfile.powerMult *
              this.techDronePowerMult *
              (p.overchargeTimer > 0 ? 1.4 : 1)
          )
        );
        for (const spread of [-0.045, 0.045]) {
          const sAng = ang + spread;
          this.pushProjectile({
            x: dx + Math.cos(sAng) * 8,
            y: dy + Math.sin(sAng) * 8,
            vx: Math.cos(sAng) * rightSpd,
            vy: Math.sin(sAng) * rightSpd,
            r: 4.9,
            fromPlayer: true,
            isAuto: true,
            damage: dDmg,
            life: 0.94,
            color: this.rightDrone.projectileColor,
            visualStyle: rightStyle,
          });
        }
        this.rightDroneCooldown = Math.max(
          0.095,
          (this.rightDrone.fireInterval * 0.58 * droneLvCdScale) / (p.rapidFireTimer > 0 ? 1.55 : 1)
        );
      }
    }
  }

  private computePredictiveAimAngle(
    sx: number,
    sy: number,
    tx: number,
    ty: number,
    tvx: number,
    tvy: number,
    projSpeed: number
  ): number {
    const dx = tx - sx;
    const dy = ty - sy;
    const dist = Math.hypot(dx, dy);
    const tLead = Math.min(0.32, dist / Math.max(260, projSpeed)) * 0.82;
    return Math.atan2(ty + tvy * tLead - sy, tx + tvx * tLead - sx);
  }

  private getEnemyStrengthShotCount(
    target: Enemy | null,
    isOvercharged: boolean,
    isRapid: boolean,
    hasThunder: boolean,
    isMultishot: boolean = false
  ): number {
    if (!target) {
      return Math.min(12, 6 + (isMultishot ? 2 : 0) + (isOvercharged || isRapid ? 2 : 0));
    }

    const tierIdx = this.currentLevelConfig.dangerTier - 1;
    const hpMult = Math.max(1, this.currentLevelConfig.enemyHpMult);
    const relativeHp = target.maxHp / hpMult;
    const isBoss = target.kind === 'boss';
    const isLarge = this.isLargeEnemyKind(target.kind);
    const hasArmor = target.shieldHp > 0;

    let shots = 6;
    if (isBoss) {
      shots = target.phase >= 2 || this.level >= 20 || tierIdx >= 1 ? 11 : 9;
    } else if (target.kind === 'titan' || target.r >= 64) {
      shots = tierIdx >= 1 || target.r >= 72 || relativeHp >= 420 ? 10 : 9;
    } else if (isLarge || target.r >= 44) {
      shots = tierIdx >= 2 || target.r >= 58 || relativeHp >= 300 ? 9 : 8;
    } else if (
      hasArmor ||
      relativeHp >= 120 ||
      target.r >= 20 ||
      (tierIdx >= 1 && target.kind !== 'wisp' && !target.isMiniSplit)
    ) {
      shots = tierIdx >= 2 && hasArmor ? 8 : 7;
    }

    if (isMultishot) {
      shots = Math.min(13, shots + 2);
    }
    if (isOvercharged || isRapid) {
      shots = Math.min(14, shots + 2);
    } else if (hasThunder && shots < 10) {
      shots = Math.min(10, shots + 1);
    }

    return Math.max(6, Math.min(14, shots));
  }

  private fireAutoShot(target: Enemy): void {
    const p = this.player;
    const bundle = this.equippedBundle;
    const hasThunder = this.activeRelics.has('thunder_lantern');
    const isOvercharged = p.overchargeTimer > 0;
    const isRapid = p.rapidFireTimer > 0;
    const isMultishot = p.multishotTimer > 0 || this.weaponMode === 'multishot';
    const modeBomb = this.weaponMode === 'bomb';
    const modePlasma = this.weaponMode === 'plasma';
    const bp = bundle.bombProfile;
    const projVisualStyle: ProjectileVisualStyle = modePlasma
      ? 'chain_arc'
      : modeBomb && !bp
      ? 'magma_bomb'
      : this.weaponMode === 'multishot'
      ? 'pierce_bolt'
      : resolveBundleProjectileStyle(bundle);
    const projProfile = getProjectilePowerProfile(projVisualStyle);
    const baseBulletSpeed =
      (isOvercharged || isRapid || isMultishot || modePlasma ? 1140 : 1020) *
      bundle.bulletSpeedMult *
      projProfile.speedFactor;
    const shotAngle = this.computePredictiveAimAngle(
      p.x,
      p.y,
      target.x,
      target.y,
      target.vx,
      target.vy,
      baseBulletSpeed
    );

    const muzzleX = p.x + Math.cos(shotAngle) * (p.r + 5);
    const muzzleY = p.y + Math.sin(shotAngle) * (p.r + 5);
    const perpX = -Math.sin(shotAngle);
    const perpY = Math.cos(shotAngle);
    const tierIdx = this.currentLevelConfig.dangerTier - 1;
    const tierWeaponMult = 1 + tierIdx * 1.05 + Math.pow(tierIdx, 1.3) * 0.52;
    const isLv200Plus = this.level >= 200;
    const isLv300Plus = this.level >= 300;
    const extraSurvivalShots = isLv300Plus ? 6 : isLv200Plus ? 3 : 0;
    const maxVolleyCap = isLv300Plus ? 30 : isLv200Plus ? 25 : 20;
    const lvSurvivalPowerMult = isLv300Plus
      ? 2.35 + Math.min(2.65, Math.sqrt(this.level - 300) * 0.14)
      : isLv200Plus
      ? 1.45 + Math.min(0.85, (this.level - 200) * 0.0085)
      : 1;
    const twoStepWep = Math.floor(this.level / 2);
    const levelScale = Math.min(165, Math.floor(Math.min(28, twoStepWep) * 1.85 + Math.sqrt(Math.max(0, this.level - 36)) * 0.65));
    const isTwinHuge = bundle.abilityType === 'twin_huge_bombs' || getBundlePowerTier(bundle) === 50;
    let shotCount: number;
    if (isTwinHuge) {
      // Signature 2-Head 50x form always launches strictly 2 giant twin bomb warheads
      shotCount = 2;
    } else if (bundle.abilityType === 'balanced_spread') {
      shotCount = Math.max(
        Math.max(7, bundle.baseShots),
        this.getEnemyStrengthShotCount(target, isOvercharged, isRapid, hasThunder, isMultishot)
      ) + extraSurvivalShots;
    } else {
      const orbExtra = (isMultishot ? 3 : 0) + (isOvercharged ? 2 : 0) + (isRapid ? 1 : 0);
      shotCount = Math.min(maxVolleyCap, Math.max(10, bundle.baseShots + 2) + orbExtra + extraSurvivalShots);
    }
    if (!isTwinHuge) {
      if (this.weaponMode === 'multishot') {
        shotCount = Math.min(maxVolleyCap, shotCount + 4);
      } else if (modeBomb) {
        shotCount = Math.max(isLv200Plus ? 10 : 8, Math.min(isLv300Plus ? 20 : isLv200Plus ? 17 : 14, shotCount));
      } else if (modePlasma) {
        shotCount = Math.min(maxVolleyCap, shotCount + 2);
      }
    }

    const classicPowerNorm =
      !bundle.featured && !isTwinHuge
        ? Math.min(1.36, Math.max(1.06, 1.22 / Math.max(0.72, bundle.fireRateMult)))
        : 1;
    let dmg = Math.round(
      (11 + levelScale + (hasThunder ? 3 : 0)) *
        tierWeaponMult *
        lvSurvivalPowerMult *
        bundle.damageMult *
        projProfile.powerMult *
        classicPowerNorm *
        this.techDamageMult
    );
    if (isTwinHuge && isLv200Plus) dmg = Math.round(dmg * (isLv300Plus ? 1.28 : 1.15));
    if (isMultishot) dmg = Math.round(dmg * (isTwinHuge ? 1.28 : 1.18));
    if (modeBomb) dmg = Math.round(dmg * 1.24);
    if (modePlasma) dmg = Math.round(dmg * 1.16);
    if (isOvercharged) dmg = Math.round(dmg * 1.65);
    if (this.techCritBonus > 0 && Math.random() < this.techCritBonus) {
      dmg = Math.round(dmg * 1.48);
    }
    dmg = Math.max(3, dmg);

    const totalSpreadRad =
      bundle.spreadDeg >= 359
        ? Math.PI * 2
        : (Math.max(bundle.spreadDeg, this.weaponMode === 'multishot' ? 58 : shotCount >= 7 ? 38 : bundle.spreadDeg) * Math.PI) / 180;
    const isRing = bundle.spreadDeg >= 359;
    const bulletColor =
      this.weaponMode === 'multishot'
        ? '#22D3EE'
        : modeBomb
        ? '#FB923C'
        : modePlasma
        ? '#C084FC'
        : isMultishot
        ? '#22D3EE'
        : isOvercharged
        ? '#FEF08A'
        : bundle.projectileColor;
    const baseBulletR = bundle.bulletRadius * (isOvercharged || isMultishot ? 1.12 : 1.02);
    const pierce = Math.max(modePlasma ? 2 : 0, bundle.pierceCount + (isOvercharged && bundle.pierceCount > 0 ? 1 : 0));
    const bounces = bundle.bounceCount + (isMultishot && bundle.bounceCount > 0 ? 1 : 0);
    const isBoomerang = Boolean(bundle.boomerang);
    const chainCount = Math.max(modePlasma ? 2 : 0, bundle.chainCount ?? 0);
    const vortexSpin = bundle.vortexSpin ?? 0;

    const pattern = bundle.volleyPattern ?? 'standard';
    const latScale = Math.min(1.6, Math.max(1, p.r / 18));
    for (let idx = 0; idx < shotCount; idx++) {
      let ang = shotAngle;
      let lat = 0;
      let speedScale = 1;
      let leadOffset = 0;
      let isSideShot = false;

      if (isTwinHuge && shotCount === 2) {
        const side = idx === 0 ? -1 : 1;
        ang = shotAngle + side * 0.065;
        lat = side * Math.max(18, p.r * 0.54);
        isSideShot = true;
      } else if (isRing) {
        ang = shotAngle + (idx / shotCount) * Math.PI * 2;
        isSideShot = idx % 2 === 1;
      } else if (shotCount > 1) {
        if (pattern === 'twin_arc') {
          const half = Math.ceil(shotCount / 2);
          const side = idx % 2 === 0 ? -1 : 1;
          const slot = Math.floor(idx / 2);
          const subT = half > 1 ? slot / (half - 1) : 0.5;
          ang = shotAngle + side * (0.045 + (subT - 0.12) * totalSpreadRad * 0.48);
          lat = side * (4.5 + subT * 11) * latScale;
          speedScale = 1.05 - subT * 0.08;
          isSideShot = shotCount >= 3 && subT >= 0.45;
        } else if (pattern === 'alternating_stagger') {
          const t = idx / (shotCount - 1) - 0.5;
          const isInner = idx % 2 === 0;
          ang = shotAngle + t * totalSpreadRad * (isInner ? 0.72 : 1.06);
          lat = t * Math.min(18, shotCount * 1.8) * latScale;
          speedScale = isInner ? 1.12 : 0.93;
          leadOffset = isInner ? 5 : 0;
          isSideShot = shotCount >= 3 && Math.abs(t) >= 0.25;
        } else {
          const t = idx / (shotCount - 1) - 0.5;
          ang = shotAngle + t * totalSpreadRad;
          lat = t * Math.min(18, shotCount * 2.0) * latScale;
          isSideShot = shotCount >= 3 && Math.abs(t) >= 0.25;
        }
      }

      const isLargeBomb = bp ? isLargeBombSlot(bp.pattern, idx, shotCount) : modeBomb && idx % 3 === 0;
      const isBombProj = Boolean(bp) || modeBomb;
      const sidePowerMult = isSideShot ? (isBombProj ? SIDE_BOMB_POWER_MULT : SIDE_SHOT_POWER_MULT) : 1;
      const shotR =
        (bp
          ? (isLargeBomb ? bp.largeRadius : bp.smallRadius) * (isOvercharged || isMultishot ? 1.06 : 1)
          : modeBomb
          ? (isLargeBomb ? 9.5 : 6.4)
          : baseBulletR) * (isSideShot ? (isBombProj ? 1.03 : 1.08) : 1);
      const shotSpd =
        baseBulletSpeed *
        speedScale *
        (bp ? (isLargeBomb ? bp.largeSpeedMult : bp.smallSpeedMult) : modeBomb ? (isLargeBomb ? 0.88 : 0.98) : 1);
      const shotDmg = Math.max(
        3,
        Math.round(
          (bp
            ? dmg * (isLargeBomb ? bp.largeDamageMult : bp.smallDamageMult)
            : modeBomb
            ? dmg * (isLargeBomb ? 1.3 : 0.92)
            : dmg) * sidePowerMult
        )
      );
      const splashBoostMult = isOvercharged ? 1.18 : 1;
      const shotSplash = bp
        ? Math.round((isLargeBomb ? bp.largeSplash : bp.smallSplash) * splashBoostMult)
        : modeBomb
        ? Math.round((isLargeBomb ? 78 : 50) * splashBoostMult)
        : Math.round(bundle.splashRadius * splashBoostMult);

      const spawnX = isRing
        ? p.x + Math.cos(ang) * (p.r + 4)
        : muzzleX + Math.cos(shotAngle) * leadOffset + perpX * lat;
      const spawnY = isRing
        ? p.y + Math.sin(ang) * (p.r + 4)
        : muzzleY + Math.sin(shotAngle) * leadOffset + perpY * lat;

      const waveAmpVal =
        bundle.waveAmp > 0
          ? bundle.waveAmp * (idx % 2 === 0 ? 1 : -1)
          : modePlasma
          ? 75 * (idx % 2 === 0 ? 1 : -1)
          : undefined;
      const waveFreqVal = bundle.waveFreq > 0 ? bundle.waveFreq : modePlasma ? 14 : undefined;

      this.pushProjectile({
        x: spawnX,
        y: spawnY,
        vx: Math.cos(ang) * shotSpd,
        vy: Math.sin(ang) * shotSpd,
        r: shotR,
        fromPlayer: true,
        isAuto: true,
        damage: shotDmg,
        life: isBoomerang ? 1.25 : bounces > 0 ? 1.5 : bundle.homingTurnRate > 0 ? 1.35 : 1.22,
        color: bulletColor,
        pierceLeft: pierce > 0 ? pierce : undefined,
        bouncesLeft: bounces > 0 ? bounces : undefined,
        homingRate: bundle.homingTurnRate > 0 ? bundle.homingTurnRate : modePlasma ? 1.4 : undefined,
        splashRadius: shotSplash > 0 ? shotSplash : undefined,
        waveAmp: waveAmpVal,
        waveFreq: waveFreqVal,
        waveAge: waveAmpVal ? idx * 0.45 : undefined,
        boomerang: isBoomerang || undefined,
        boomerangAge: isBoomerang ? 0 : undefined,
        boomerangDuration: isBoomerang ? 0.36 : undefined,
        chainLeft: chainCount > 0 ? chainCount : undefined,
        vortexSpin: vortexSpin !== 0 ? vortexSpin * (idx % 2 === 0 ? 1 : -1) : undefined,
        isBomb: isBombProj || undefined,
        isLargeBomb: isBombProj ? isLargeBomb : undefined,
        secondaryColor: bundle.dualToneColor ?? (getBundlePowerTier(bundle) === 25 ? bundle.trimColor : undefined),
        twinStream: bundle.twinStream,
        visualStyle: projVisualStyle,
      });
    }

    // Combo grants up to +40% bonus attack speed; ultra-responsive rapid-fire cadence + Lv200/300+ survivability boost
    const comboSpeedMult = 1 + Math.min(0.4, this.combo * 0.024);
    const rapidMult = isRapid ? 1.75 : 1;
    const lvCadenceBoost = isLv300Plus ? 1.24 : isLv200Plus ? 1.12 : 1;
    const modeRateMult = this.weaponMode === 'multishot' ? 1.25 : modeBomb ? 0.92 : modePlasma ? 1.12 : 1;
    const baseCd = (isOvercharged ? 0.082 : hasThunder ? 0.092 : 0.105) / (Math.max(0.72, bundle.fireRateMult) * modeRateMult);
    this.autoFireCooldown = baseCd / (comboSpeedMult * rapidMult * lvCadenceBoost);
    soundEngine.playAutoShot();

    if (this.projectiles.length < 280 || Math.random() < 0.5) {
      this.spawnParticle({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(shotAngle) * 165 + (Math.random() - 0.5) * 45,
        vy: Math.sin(shotAngle) * 165 + (Math.random() - 0.5) * 45,
        size: isOvercharged || shotCount >= 6 ? 4.0 : 3.0,
        maxLife: 0.12,
        color: bundle.trimColor,
        alpha: 0.88,
        kind: 'spark',
      });
    }
  }

  private activateShieldGuard(): void {
    const p = this.player;
    p.guardTimer = 1.15;
    p.guardCooldown = p.guardMaxCooldown;
    p.shield = Math.min(p.maxShield, p.shield + 8);
    soundEngine.playShieldBlock();

    this.spawnParticle({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      size: 62,
      maxLife: 0.3,
      color: '#38BDF8',
      alpha: 0.85,
      kind: 'ring',
    });
    this.burstSparks(p.x, p.y, '#7DD3FC', 10);
    this.addFloatingText(
      p.x,
      p.y - 34,
      t(this.lang, 'shieldGuard'),
      '#7DD3FC',
      1.1
    );

    // Immediately deflect nearby enemy bolts and push close attackers
    for (const proj of this.projectiles) {
      if (proj.fromPlayer) continue;
      if (Math.hypot(proj.x - p.x, proj.y - p.y) <= 84) {
        proj.fromPlayer = true;
        proj.damage = 55;
        proj.color = '#7DD3FC';
        proj.life = 2.0;
        const ang = Math.atan2(proj.y - p.y, proj.x - p.x);
        const spd = Math.hypot(proj.vx, proj.vy) * 1.65;
        proj.vx = Math.cos(ang) * spd;
        proj.vy = Math.sin(ang) * spd;
        soundEngine.playDeflect();
        this.callbacks.onAchievementEvent?.({ type: 'guard_block' });
      }
    }
    for (const e of this.enemies) {
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d <= 80 + e.r && d > 0.1) {
        const push = e.kind === 'boss' ? 140 : 320;
        e.vx += (dx / d) * push;
        e.vy += (dy / d) * push;
        if (e.kind !== 'boss') {
          e.state = 'recover';
          e.stateTimer = 0.45;
        }
      }
    }
  }

  private performLanternStrike(): void {
    const p = this.player;
    const isDashCrit = this.dashCritWindow > 0;
    const isOvercharged = p.overchargeTimer > 0;
    const isRapid = p.rapidFireTimer > 0;
    const comboSpeedMult = 1 + Math.min(0.4, this.combo * 0.024);
    this.dashCritWindow = 0;

    p.strikeCooldown = (isOvercharged || isRapid ? 0.11 : 0.165) / comboSpeedMult;
    p.strikeAnimTimer = 0.2;
    p.strikeAngle = p.facingAngle;
    p.squashX = isDashCrit || isOvercharged ? 1.35 : 1.24;
    p.squashY = isDashCrit || isOvercharged ? 0.75 : 0.82;

    // Small forward lunge clamped smoothly against arena walls and pillars
    p.x += Math.cos(p.strikeAngle) * (isDashCrit ? 16 : 10);
    p.y += Math.sin(p.strikeAngle) * (isDashCrit ? 16 : 10);
    const strikeWallPad = Math.max(0, p.r - 17) * 0.65;
    const minX = (this.scene === 1 ? 110 : 72) + strikeWallPad;
    const maxX = ARENA_W - 72 - strikeWallPad;
    const minY = 76 + strikeWallPad;
    const maxY = (this.scene === 1 ? ARENA_H - 110 : ARENA_H - 76) - strikeWallPad;
    p.x = Math.max(minX, Math.min(maxX, p.x));
    p.y = Math.max(minY, Math.min(maxY, p.y));
    for (const pil of this.pillars) {
      const pdx = p.x - pil.x;
      const pdy = p.y - pil.y;
      const dist = Math.hypot(pdx, pdy);
      const minDist = p.r + pil.r;
      if (dist < minDist && dist > 0.001) {
        p.x += (pdx / dist) * (minDist - dist);
        p.y += (pdy / dist) * (minDist - dist);
      }
    }

    soundEngine.playStrike();
    if (isDashCrit) soundEngine.playCritStrike();

    const hasThunder = this.activeRelics.has('thunder_lantern');
    const hasSolar = this.activeRelics.has('solar_deflect');
    const reach = (hasThunder ? 130 : 106) * (isDashCrit ? 1.12 : 1) * (isOvercharged ? 1.16 : 1);
    const coneHalf = Math.PI * (hasThunder ? 0.6 : 0.48); // wide crisp arc
    let hitSomething = false;
    let heavyHit = isDashCrit || isOvercharged;

    // Check enemies in arc
    for (const enemy of this.enemies) {
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reach + enemy.r) {
        const angleTo = Math.atan2(dy, dx);
        const diff = Math.abs(this.normalizeAngle(angleTo - p.strikeAngle));
        if (diff <= coneHalf || dist < p.r + enemy.r + 12) {
          const tierIdx = this.currentLevelConfig.dangerTier - 1;
          const tierWeaponMult = 1 + tierIdx * 1.05 + Math.pow(tierIdx, 1.3) * 0.52;
          const twoStepMelee = Math.floor(this.level / 2);
          const levelBonus = Math.min(145, Math.floor(Math.min(18, twoStepMelee) * 2.1 + Math.sqrt(Math.max(0, this.level - 36)) * 0.6));
          const meleeTier = getBundlePowerTier(this.equippedBundle);
          const bundleMeleeScale = meleeTier === 50 ? 24 : meleeTier === 30 ? 18 : meleeTier === 25 ? 14 : meleeTier === 20 ? 9 : 6;
          let baseDmg = Math.round((24 + levelBonus + Math.min(this.combo * 2, 16) + (hasThunder ? 8 : 0)) * tierWeaponMult * bundleMeleeScale * this.techDamageMult);
          if (isDashCrit) baseDmg = Math.round(baseDmg * 1.45);
          if (isOvercharged) baseDmg = Math.round(baseDmg * 1.55);
          if (this.techCritBonus > 0 && Math.random() < this.techCritBonus) {
            baseDmg = Math.round(baseDmg * 1.35);
          }

          // Check Shield Guard / Armored Titan frontal shield
          if ((enemy.kind === 'shielded' || enemy.kind === 'titan') && enemy.shieldHp > 0) {
            const incomingFromAngle = Math.atan2(p.y - enemy.y, p.x - enemy.x);
            const shieldAngleDiff = Math.abs(this.normalizeAngle(incomingFromAngle - enemy.aimAngle));
            const hitFrontShield = shieldAngleDiff < 1.18;

            if (isDashCrit || isOvercharged) {
              enemy.shieldHp = 0;
              this.burstSparks(enemy.x, enemy.y, '#38BDF8', 14);
              this.addFloatingText(enemy.x, enemy.y - enemy.r - 22, t(this.lang, 'shieldShatter'), '#38BDF8', 1.15);
              this.damageEnemy(enemy, baseDmg, Math.cos(angleTo) * 300, Math.sin(angleTo) * 300);
            } else if (hitFrontShield) {
              enemy.shieldHp = Math.max(0, enemy.shieldHp - Math.round(baseDmg * 0.65));
              enemy.vx += Math.cos(angleTo) * 180;
              enemy.vy += Math.sin(angleTo) * 180;
              soundEngine.playShieldBlock();
              this.burstSparks(enemy.x + Math.cos(enemy.aimAngle) * enemy.r, enemy.y + Math.sin(enemy.aimAngle) * enemy.r, '#38BDF8', 8);
              this.addFloatingText(
                enemy.x,
                enemy.y - enemy.r - 12,
                enemy.shieldHp <= 0 ? t(this.lang, 'broken') : t(this.lang, 'blocked'),
                '#7DD3FC',
                1.0
              );
            } else {
              // Flanked from behind/side!
              this.damageEnemy(enemy, Math.round(baseDmg * 1.25), Math.cos(angleTo) * 280, Math.sin(angleTo) * 280);
            }
          } else {
            this.damageEnemy(enemy, baseDmg, Math.cos(angleTo) * 280, Math.sin(angleTo) * 280);
            if (isDashCrit) {
              this.addFloatingText(enemy.x, enemy.y - enemy.r - 24, t(this.lang, 'crit'), '#FDE047', 1.12);
            }
          }

          if (hasThunder) {
            this.burstSparks(enemy.x, enemy.y, '#38BDF8', 6);
          }
          hitSomething = true;
          if (enemy.hp <= 0 || enemy.kind === 'boss') heavyHit = true;
        }
      }
    }

    // Deflect enemy projectiles in arc!
    const tierIdxForStrike = this.currentLevelConfig.dangerTier - 1;
    const tierWeaponMultForStrike = 1 + tierIdxForStrike * 1.05 + Math.pow(tierIdxForStrike, 1.3) * 0.52;
    for (const proj of this.projectiles) {
      if (proj.fromPlayer) continue;
      const dx = proj.x - p.x;
      const dy = proj.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reach + proj.r + 14) {
        const angleTo = Math.atan2(dy, dx);
        const diff = Math.abs(this.normalizeAngle(angleTo - p.strikeAngle));
        if (diff <= coneHalf + 0.2) {
          proj.fromPlayer = true;
          proj.damage = Math.round(280 * tierWeaponMultForStrike);
          proj.color = '#FDE047';
          proj.life = 2.0;
          const speed = Math.hypot(proj.vx, proj.vy) * 1.75;
          proj.vx = Math.cos(p.strikeAngle) * speed;
          proj.vy = Math.sin(p.strikeAngle) * speed;

          if (hasSolar) {
            for (const offset of [-0.26, 0.26]) {
              const ang = p.strikeAngle + offset;
              this.pushProjectile({
                x: proj.x,
                y: proj.y,
                vx: Math.cos(ang) * speed * 0.9,
                vy: Math.sin(ang) * speed * 0.9,
                r: 6,
                fromPlayer: true,
                damage: Math.round(140 * tierWeaponMultForStrike),
                life: 1.5,
                color: '#FBBF24',
              });
            }
          }

          hitSomething = true;
          heavyHit = true;
          this.score += 60;
          this.addSpirit(hasSolar ? 25 : 12);
          soundEngine.playDeflect();
          this.callbacks.onAchievementEvent?.({ type: 'guard_block' });
          this.addFloatingText(proj.x, proj.y - 16, t(this.lang, 'deflect'), '#FDE047', 1.15);
          this.burstSparks(proj.x, proj.y, '#FDE047', 10);
        }
      }
    }

    // Launch dense enemy-strength-scaled energy volleys forward from the player's front on manual attack
    const strikeSoloScale = this.getSoloCameraScale();
    const strikeRange = Math.max(
      900,
      Math.min(1340, Math.hypot(this.viewW / (2 * strikeSoloScale), this.viewH / (2 * strikeSoloScale)) + 180)
    );
    let strikeTarget: Enemy | null = null;
    let bestTargetScore = Infinity;
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue;
      const dist = Math.hypot(enemy.x - p.x, enemy.y - p.y);
      if (dist > strikeRange + enemy.r) continue;
      const edgeDist = Math.max(0, dist - enemy.r);
      const angDiff = Math.abs(this.normalizeAngle(Math.atan2(enemy.y - p.y, enemy.x - p.x) - p.strikeAngle));
      const score = edgeDist + angDiff * 165;
      if (score < bestTargetScore) {
        bestTargetScore = score;
        strikeTarget = enemy;
      }
    }

    const bundle = this.equippedBundle;
    const isMultishot = p.multishotTimer > 0 || this.weaponMode === 'multishot';
    const modeBomb = this.weaponMode === 'bomb';
    const modePlasma = this.weaponMode === 'plasma';
    const bp = bundle.bombProfile;
    const manualVisualStyle: ProjectileVisualStyle = modePlasma
      ? 'chain_arc'
      : modeBomb && !bp
      ? 'magma_bomb'
      : this.weaponMode === 'multishot'
      ? 'pierce_bolt'
      : resolveBundleProjectileStyle(bundle);
    const manualProfile = getProjectilePowerProfile(manualVisualStyle);
    const manualSpeed =
      (isOvercharged || isDashCrit || isMultishot || modePlasma ? 1080 : 980) *
      bundle.bulletSpeedMult *
      manualProfile.speedFactor;
    const manualFireAngle =
      strikeTarget && this.timeElapsed - this.lastManualAimTime > 0.24
        ? this.computePredictiveAimAngle(
            p.x,
            p.y,
            strikeTarget.x,
            strikeTarget.y,
            strikeTarget.vx,
            strikeTarget.vy,
            manualSpeed
          )
        : p.strikeAngle;

    const muzzleX = p.x + Math.cos(manualFireAngle) * (p.r + 6);
    const muzzleY = p.y + Math.sin(manualFireAngle) * (p.r + 6);
    const perpX = -Math.sin(manualFireAngle);
    const perpY = Math.cos(manualFireAngle);

    const isLv200Strike = this.level >= 200;
    const isLv300Strike = this.level >= 300;
    const extraStrikeShots = isLv300Strike ? 6 : isLv200Strike ? 3 : 0;
    const maxStrikeCap = isLv300Strike ? 30 : isLv200Strike ? 25 : 20;
    const strikeLvSurvivalMult = isLv300Strike
      ? 2.35 + Math.min(2.65, Math.sqrt(this.level - 300) * 0.14)
      : isLv200Strike
      ? 1.45 + Math.min(0.85, (this.level - 200) * 0.0085)
      : 1;

    const isTwinHugeStrike = bundle.abilityType === 'twin_huge_bombs' || getBundlePowerTier(bundle) === 50;
    let manualCount: number;
    if (isTwinHugeStrike) {
      manualCount = 2;
    } else if (bundle.abilityType === 'balanced_spread') {
      manualCount = Math.max(
        Math.max(8, bundle.baseShots),
        this.getEnemyStrengthShotCount(strikeTarget, isOvercharged || isDashCrit, isRapid, hasThunder, isMultishot) + 1
      ) + extraStrikeShots;
    } else {
      const orbExtra = (isMultishot ? 3 : 0) + (isDashCrit || isOvercharged ? 2 : 0) + (isRapid ? 1 : 0);
      manualCount = Math.min(maxStrikeCap, Math.max(10, bundle.baseShots + 2) + orbExtra + extraStrikeShots);
    }
    if (!isTwinHugeStrike) {
      if (this.weaponMode === 'multishot') {
        manualCount = Math.min(maxStrikeCap, manualCount + 4);
      } else if (modeBomb) {
        manualCount = Math.max(isLv200Strike ? 10 : 8, Math.min(isLv300Strike ? 20 : isLv200Strike ? 17 : 14, manualCount));
      } else if (modePlasma) {
        manualCount = Math.min(maxStrikeCap, manualCount + 2);
      }
    }

    const twoStepOrb = Math.floor(this.level / 2);
    const manualLevelBonus = Math.min(185, Math.floor(Math.min(28, twoStepOrb) * 2.1 + Math.sqrt(Math.max(0, this.level - 36)) * 0.72));
    const classicStrikeNorm =
      !bundle.featured && !isTwinHugeStrike
        ? Math.min(1.4, Math.max(1.08, 1.26 / Math.max(0.72, bundle.fireRateMult)))
        : 1;
    let orbDmg = Math.round(
      (16 + manualLevelBonus + (hasThunder ? 5 : 0)) *
        tierWeaponMultForStrike *
        strikeLvSurvivalMult *
        bundle.damageMult *
        manualProfile.powerMult *
        classicStrikeNorm
    );
    if (isTwinHugeStrike && isLv200Strike) orbDmg = Math.round(orbDmg * (isLv300Strike ? 1.28 : 1.15));
    if (isDashCrit) orbDmg = Math.round(orbDmg * 1.35);
    if (isMultishot) orbDmg = Math.round(orbDmg * (isTwinHugeStrike ? 1.28 : 1.18));
    if (modeBomb) orbDmg = Math.round(orbDmg * 1.24);
    if (modePlasma) orbDmg = Math.round(orbDmg * 1.16);
    if (isOvercharged) orbDmg = Math.round(orbDmg * 1.65);
    orbDmg = Math.max(4, orbDmg);

    const totalSpreadRad =
      bundle.spreadDeg >= 359
        ? Math.PI * 2
        : (Math.max(bundle.spreadDeg, this.weaponMode === 'multishot' ? 60 : manualCount >= 7 ? 42 : bundle.spreadDeg) * Math.PI) / 180;
    const isRing = bundle.spreadDeg >= 359;
    const pierce = Math.max(modePlasma ? 2 : 0, bundle.pierceCount + (isDashCrit && bundle.pierceCount > 0 ? 1 : 0));
    const bounces = bundle.bounceCount + (isMultishot && bundle.bounceCount > 0 ? 1 : 0);
    const isBoomerang = Boolean(bundle.boomerang);
    const chainCount = Math.max(modePlasma ? 2 : 0, bundle.chainCount ?? 0);
    const vortexSpin = bundle.vortexSpin ?? 0;
    const manualColor =
      this.weaponMode === 'multishot'
        ? '#22D3EE'
        : modeBomb
        ? '#FB923C'
        : modePlasma
        ? '#C084FC'
        : isDashCrit
        ? '#FDE047'
        : isOvercharged
        ? '#FEF08A'
        : bundle.projectileColor;

    const manualPattern = bundle.volleyPattern ?? 'standard';
    const manualLatScale = Math.min(1.6, Math.max(1, p.r / 18));
    for (let idx = 0; idx < manualCount; idx++) {
      let ang = manualFireAngle;
      let lat = 0;
      let speedScale = 1;
      let leadOffset = 0;
      let isSideShot = false;

      if (isTwinHugeStrike && manualCount === 2) {
        const side = idx === 0 ? -1 : 1;
        ang = manualFireAngle + side * 0.065;
        lat = side * Math.max(18, p.r * 0.54);
        isSideShot = true;
      } else if (isRing) {
        ang = manualFireAngle + (idx / manualCount) * Math.PI * 2;
        isSideShot = idx % 2 === 1;
      } else if (manualCount > 1) {
        if (manualPattern === 'twin_arc') {
          const half = Math.ceil(manualCount / 2);
          const side = idx % 2 === 0 ? -1 : 1;
          const slot = Math.floor(idx / 2);
          const subT = half > 1 ? slot / (half - 1) : 0.5;
          ang = manualFireAngle + side * (0.045 + (subT - 0.12) * totalSpreadRad * 0.48);
          lat = side * (4.5 + subT * 12) * manualLatScale;
          speedScale = 1.05 - subT * 0.08;
          isSideShot = manualCount >= 3 && subT >= 0.45;
        } else if (manualPattern === 'alternating_stagger') {
          const t = idx / (manualCount - 1) - 0.5;
          const isInner = idx % 2 === 0;
          ang = manualFireAngle + t * totalSpreadRad * (isInner ? 0.72 : 1.06);
          lat = t * Math.min(20, manualCount * 1.8) * manualLatScale;
          speedScale = isInner ? 1.12 : 0.93;
          leadOffset = isInner ? 5 : 0;
          isSideShot = manualCount >= 3 && Math.abs(t) >= 0.25;
        } else {
          const t = idx / (manualCount - 1) - 0.5;
          ang = manualFireAngle + t * totalSpreadRad;
          lat = t * Math.min(20, manualCount * 2.0) * manualLatScale;
          isSideShot = manualCount >= 3 && Math.abs(t) >= 0.25;
        }
      }

      const isLargeBomb = bp ? isLargeBombSlot(bp.pattern, idx, manualCount) : modeBomb && idx % 3 === 0;
      const isBombProj = Boolean(bp) || modeBomb;
      const sidePowerMult = isSideShot ? (isBombProj ? SIDE_BOMB_POWER_MULT : SIDE_SHOT_POWER_MULT) : 1;
      const orbR =
        (bp
          ? (isLargeBomb ? bp.largeRadius * 1.08 : bp.smallRadius * 1.08) * (isOvercharged || isDashCrit ? 1.08 : 1)
          : modeBomb
          ? (isLargeBomb ? 10 : 6.8)
          : Math.max(5.4, bundle.bulletRadius * (isOvercharged || isDashCrit ? 1.2 : 1.1))) *
        (isSideShot ? (isBombProj ? 1.03 : 1.08) : 1);
      const orbSpd =
        manualSpeed *
        speedScale *
        (bp ? (isLargeBomb ? bp.largeSpeedMult : bp.smallSpeedMult) : modeBomb ? (isLargeBomb ? 0.88 : 0.98) : 1);
      const shotDmg = Math.max(
        3,
        Math.round(
          (bp
            ? orbDmg * (isLargeBomb ? bp.largeDamageMult : bp.smallDamageMult)
            : modeBomb
            ? orbDmg * (isLargeBomb ? 1.3 : 0.92)
            : orbDmg) * sidePowerMult
        )
      );
      const strikeSplashBoost = isOvercharged ? 1.14 : 1;
      const shotSplash = bp
        ? Math.round((isLargeBomb ? bp.largeSplash : bp.smallSplash) * 1.15 * strikeSplashBoost)
        : modeBomb
        ? Math.round((isLargeBomb ? 82 : 54) * strikeSplashBoost)
        : Math.round(bundle.splashRadius * 1.15 * strikeSplashBoost);

      const spawnX = isRing
        ? p.x + Math.cos(ang) * (p.r + 4)
        : muzzleX + Math.cos(manualFireAngle) * leadOffset + perpX * lat;
      const spawnY = isRing
        ? p.y + Math.sin(ang) * (p.r + 4)
        : muzzleY + Math.sin(manualFireAngle) * leadOffset + perpY * lat;

      const waveAmpVal =
        bundle.waveAmp > 0
          ? bundle.waveAmp * (idx % 2 === 0 ? 1 : -1)
          : modePlasma
          ? 75 * (idx % 2 === 0 ? 1 : -1)
          : undefined;
      const waveFreqVal = bundle.waveFreq > 0 ? bundle.waveFreq : modePlasma ? 14 : undefined;

      this.pushProjectile({
        x: spawnX,
        y: spawnY,
        vx: Math.cos(ang) * orbSpd,
        vy: Math.sin(ang) * orbSpd,
        r: orbR,
        fromPlayer: true,
        isAuto: false,
        damage: shotDmg,
        life: isBoomerang ? 1.25 : bounces > 0 ? 1.5 : bundle.homingTurnRate > 0 ? 1.3 : 1.18,
        color: manualColor,
        pierceLeft: pierce > 0 ? pierce : undefined,
        bouncesLeft: bounces > 0 ? bounces : undefined,
        homingRate: bundle.homingTurnRate > 0 ? bundle.homingTurnRate : modePlasma ? 1.4 : undefined,
        splashRadius: shotSplash > 0 ? shotSplash : undefined,
        waveAmp: waveAmpVal,
        waveFreq: waveFreqVal,
        waveAge: waveAmpVal ? idx * 0.45 : undefined,
        boomerang: isBoomerang || undefined,
        boomerangAge: isBoomerang ? 0 : undefined,
        boomerangDuration: isBoomerang ? 0.4 : undefined,
        chainLeft: chainCount > 0 ? chainCount : undefined,
        vortexSpin: vortexSpin !== 0 ? vortexSpin * (idx % 2 === 0 ? 1 : -1) : undefined,
        isBomb: isBombProj || undefined,
        isLargeBomb: isBombProj ? isLargeBomb : undefined,
        secondaryColor: bundle.dualToneColor ?? (getBundlePowerTier(bundle) === 25 ? bundle.trimColor : undefined),
        twinStream: bundle.twinStream,
        visualStyle: manualVisualStyle,
      });
    }
    this.burstSparks(muzzleX, muzzleY, bundle.trimColor, 4);

    // Also allow striking nearby unlit braziers or lotus blooms
    for (const b of this.braziers) {
      if (b.lit) continue;
      const dist = Math.hypot(b.x - p.x, b.y - p.y);
      if (dist <= reach + b.r) {
        this.igniteBrazier(b);
      }
    }

    for (let i = this.blooms.length - 1; i >= 0; i--) {
      const bl = this.blooms[i];
      if (Math.hypot(bl.x - p.x, bl.y - p.y) <= reach + bl.r) {
        this.collectBloom(i);
      }
    }

    if (hitSomething) {
      this.hitstopTimer = heavyHit ? 0.055 : 0.035;
      this.shakeMag = Math.max(this.shakeMag, heavyHit ? 9 : 5);
      soundEngine.playHit(heavyHit);
    }
  }

  private performSpiritPulse(): void {
    const p = this.player;
    const hasLotusHeart = this.activeRelics.has('lotus_heart');
    const pulseRadius = hasLotusHeart ? 335 : 250;

    p.spirit = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.55);
    p.pulseWaveTimer = 0.45;
    p.squashX = 1.35;
    p.squashY = 1.35;

    if (hasLotusHeart) {
      p.hp = Math.min(p.maxHp, p.hp + 12);
    }

    this.hitstopTimer = 0.065;
    this.shakeMag = 14;
    soundEngine.playPulse();

    this.spawnParticle({
      x: p.x,
      y: p.y,
      vx: 0,
      vy: 0,
      size: pulseRadius * 0.92,
      maxLife: 0.45,
      color: '#FDE68A',
      alpha: 0.9,
      kind: 'ring',
    });

    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const spd = 220 + Math.random() * 140;
      this.spawnParticle({
        x: p.x,
        y: p.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 6,
        maxLife: 0.55,
        color: i % 2 === 0 ? '#F59E0B' : '#FEF08A',
        alpha: 1,
        kind: 'petal',
        angle: ang,
      });
    }

    // Clear enemy projectiles in radius
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (!proj.fromPlayer && Math.hypot(proj.x - p.x, proj.y - p.y) < pulseRadius + 10) {
        this.burstSparks(proj.x, proj.y, '#FDE047', 5);
        this.releaseProjectileAt(i);
      }
    }

    // Massive radial lotus damage (shatters shields too)
    const tierIdxForPulse = this.currentLevelConfig.dangerTier - 1;
    const pulseDmg = Math.round(220 * (1 + tierIdxForPulse * 0.78 + Math.pow(tierIdxForPulse, 1.18) * 0.28));
    for (const enemy of this.enemies) {
      const dx = enemy.x - p.x;
      const dy = enemy.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= pulseRadius + enemy.r) {
        const ang = Math.atan2(dy, dx);
        enemy.shieldHp = 0;
        this.damageEnemy(enemy, pulseDmg, Math.cos(ang) * 420, Math.sin(ang) * 420);
      }
    }

    this.addFloatingText(
      p.x,
      p.y - 34,
      t(this.lang, 'lotusPulse'),
      '#FDE68A',
      1.3
    );
  }

  private damageEnemy(
    enemy: Enemy,
    dmg: number,
    kbX: number,
    kbY: number,
    isAutoShot: boolean = false,
    heavyHit: boolean = false
  ): void {
    this.registerEnemyInteraction(enemy.kind);
    const isLarge = this.isLargeEnemyKind(enemy.kind);
    enemy.hp -= dmg;
    enemy.flashTimer = heavyHit ? 0.08 : isAutoShot ? 0.055 : 0.09;
    enemy.squashX = isAutoShot && !heavyHit ? (isLarge ? 0.94 : 0.9) : isLarge ? 0.86 : 0.78;
    enemy.squashY = isAutoShot && !heavyHit ? (isLarge ? 1.06 : 1.1) : isLarge ? 1.14 : 1.24;

    const kbResist = (enemy.kind === 'boss' ? 0.16 : isLarge ? 0.28 : 1) * (isAutoShot ? (heavyHit ? 0.24 : 0.16) : 1);
    enemy.vx += kbX * kbResist;
    enemy.vy += kbY * kbResist;

    // Interrupt non-boss/non-giant telegraph slightly on manual heavy hit
    if (!isAutoShot && enemy.kind !== 'boss' && !isLarge && enemy.state === 'telegraph' && Math.random() < 0.45) {
      enemy.state = 'chase';
      enemy.attackCooldown = 0.7;
    }

    this.combo++;
    this.comboTimer = 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;

    if (this.combo >= 5) {
      this.callbacks.onAchievementEvent?.({ type: 'combo', combo: this.combo });
      if (this.combo === 5 || this.combo % 10 === 0) {
        this.comboPopScale = Math.min(1.28, 1.14 + (this.combo - 5) * 0.01);
        const comboColor = this.combo >= 10 ? '#FB923C' : '#FDE047';
        const comboScale = 0.94 + Math.min(this.combo - 5, 25) * 0.006;
        this.addFloatingText(
          this.player.x,
          this.player.y - 74,
          t(this.lang, 'comboPopup', { n: td(this.combo, this.lang) }),
          comboColor,
          comboScale,
          0.62
        );
      }
    }

    const baseSpirit = isAutoShot ? 2 : 7;
    const spiritGain = this.activeRelics.has('lotus_heart') ? Math.round(baseSpirit * 1.35) : baseSpirit;
    this.addSpirit(spiritGain);
    this.score += Math.round(dmg * (1 + this.combo * 0.1));

    this.burstSparks(
      enemy.x,
      enemy.y,
      enemy.kind === 'boss' ? '#C084FC' : isLarge ? '#FB923C' : '#F59E0B',
      isAutoShot ? (heavyHit ? 5 : isLarge ? 4 : 3) : isLarge ? 12 : 8
    );
    const roundedDmg = Math.round(dmg);
    const dmgText = td(roundedDmg, this.lang);
    const showHeavyNum = heavyHit || !isAutoShot;
    if (showHeavyNum ? this.floatingTexts.length < 9 : this.floatingTexts.length < 6 && Math.random() < 0.45) {
      const jitterX = (Math.random() - 0.5) * (heavyHit ? 18 : 10);
      const numColor = heavyHit ? '#FACC15' : !isAutoShot ? '#FEF08A' : '#FDE68A';
      const numScale = heavyHit ? 0.98 : !isAutoShot ? 0.9 : 0.78;
      this.addFloatingText(enemy.x + jitterX, enemy.y - enemy.r - 10, dmgText, numColor, numScale, showHeavyNum ? 0.94 : 0.82);
    }

    // Multi-phase Boss Escalation (Phase 2 at 65% HP, Phase 3 at 30% HP)
    if (enemy.kind === 'boss' && enemy.hp > 0) {
      if (enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.65) {
        enemy.phase = 2;
        this.shakeMag = 16;
        this.hitstopTimer = 0.075;
        soundEngine.playPhaseShift();
        this.spawnParticle({
          x: enemy.x,
          y: enemy.y,
          vx: 0,
          vy: 0,
          size: 210,
          maxLife: 0.42,
          color: '#FB7185',
          alpha: 0.9,
          kind: 'ring',
        });
        this.addFloatingText(
          enemy.x,
          enemy.y - 60,
          t(this.lang, 'phase2Banner'),
          '#FB7185',
          1.35
        );
        this.spawnEnemy('stalker', enemy.x - 135, enemy.y - 95);
        this.spawnEnemy('predictor', enemy.x - 135, enemy.y + 95);
        if (this.level >= 20) {
          this.spawnEnemy('shielded', enemy.x + 125, enemy.y - 110);
        }
        this.spawnRandomPowerUp(ARENA_W * 0.45, ARENA_H * 0.5 + (Math.random() - 0.5) * 180);
      } else if (enemy.phase === 2 && enemy.hp <= enemy.maxHp * 0.3) {
        enemy.phase = 3;
        this.shakeMag = 20;
        this.hitstopTimer = 0.085;
        soundEngine.playPhaseShift();
        this.spawnParticle({
          x: enemy.x,
          y: enemy.y,
          vx: 0,
          vy: 0,
          size: 260,
          maxLife: 0.48,
          color: '#FACC15',
          alpha: 0.95,
          kind: 'ring',
        });
        this.burstSparks(enemy.x, enemy.y, '#FB7185', 24);
        this.addFloatingText(
          enemy.x,
          enemy.y - 64,
          t(this.lang, 'phase3Banner'),
          '#FACC15',
          1.45
        );
        if (this.level >= 20) {
          this.spawnEnemy('brute', enemy.x - 150, enemy.y + (Math.random() > 0.5 ? 110 : -110));
        }
        this.spawnRandomPowerUp(ARENA_W * 0.35, ARENA_H * 0.5 + (Math.random() - 0.5) * 200);
      }
    }
  }

  private updateBraziers(dt: number): void {
    const p = this.player;
    for (const b of this.braziers) {
      b.pulse += dt * 3;
      if (!b.lit) {
        const dist = Math.hypot(p.x - b.x, p.y - b.y);
        if (dist <= p.r + b.r + 18) {
          this.igniteBrazier(b);
        }
      } else if (Math.random() < 0.14) {
        this.spawnParticle({
          x: b.x + (Math.random() - 0.5) * 14,
          y: b.y - 8,
          vx: (Math.random() - 0.5) * 18,
          vy: -35 - Math.random() * 25,
          size: 3,
          maxLife: 0.6,
          color: '#FBBF24',
          alpha: 0.85,
          kind: 'spark',
        });
      }
    }
  }

  private updateWindAndAtmosphere(dt: number): void {
    this.windBoostTimer = Math.max(0, this.windBoostTimer - dt);

    for (const ws of this.windStreams) {
      ws.phase += dt * 2.4;
    }

    // Flow Boost pickup points
    for (const fb of this.flowBoosts) {
      fb.pulse += dt * 3.8;
      if (fb.cooldown > 0) {
        fb.cooldown = Math.max(0, fb.cooldown - dt);
      } else if (Math.hypot(this.player.x - fb.x, this.player.y - fb.y) <= this.player.r + fb.r + 6) {
        fb.cooldown = 7.5;
        this.windBoostTimer = 2.6;
        this.score += 50;
        this.addSpirit(12);
        soundEngine.playWindBoost();
        this.spawnParticle({
          x: fb.x,
          y: fb.y,
          vx: 0,
          vy: 0,
          size: 70,
          maxLife: 0.36,
          color: '#5EEAD4',
          alpha: 0.85,
          kind: 'ring',
        });
        this.burstSparks(fb.x, fb.y, '#5EEAD4', 12);
        this.addFloatingText(
          fb.x,
          fb.y - 24,
          t(this.lang, 'windFlow').toUpperCase() + '!',
          '#5EEAD4',
          1.12
        );
      }
    }

    // Lantern trail decay
    for (let i = this.lanternTrail.length - 1; i >= 0; i--) {
      this.lanternTrail[i].life -= dt;
      if (this.lanternTrail[i].life <= 0) {
        this.releaseTrailPointAt(this.lanternTrail, i);
      }
    }

    // Floating dust motes drift with breeze
    for (const dm of this.dustMotes) {
      dm.x += dm.vx * dt;
      dm.y += (dm.vy + Math.sin(this.timeElapsed * 1.4 + dm.phase) * 8) * dt;
      if (dm.x > ARENA_W) dm.x = 0;
      if (dm.y < 0) dm.y = ARENA_H;
      if (dm.y > ARENA_H) dm.y = 0;
    }

    // Expanding environmental color bloom waves & flower opening animations
    for (let i = this.colorWaves.length - 1; i >= 0; i--) {
      const cw = this.colorWaves[i];
      cw.r += (cw.maxR - cw.r) * (1 - Math.exp(-3.4 * dt)) + 90 * dt;
      cw.alpha = Math.max(0, cw.alpha - dt * 0.42);
      if (cw.r >= cw.maxR || cw.alpha <= 0.01) {
        this.releaseColorWaveAt(i);
      }
    }

    for (const fl of this.meadowFlowers) {
      if (fl.open < 1) {
        fl.open = Math.min(1, fl.open + dt * 1.3);
      }
    }
  }

  private igniteBrazier(b: Brazier): void {
    if (b.lit) return;
    b.lit = true;
    this.totalBraziersLitRun++;
    this.callbacks.onAchievementEvent?.({ type: 'brazier_lit' });
    this.score += 150;
    const healAmt = this.activeRelics.has('nectar_flame') ? 25 : 15;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + healAmt);
    this.addSpirit(20);
    this.shakeMag = Math.max(this.shakeMag, 6);
    soundEngine.playShrine();
    soundEngine.playColorBloom();

    // Radiate color bloom wave & sprout blooming flowers around the brazier
    this.spawnColorWave(b.x, b.y, 20, 340, this.scene === 2 ? '#34D399' : '#FBBF24', 0.42);
    this.spawnFlowersCluster(b.x, b.y, 9);

    // Check if all braziers in the scene are now lit -> awaken Wind Song Blessing!
    if (!this.windBlessingActive && this.braziers.every((br) => br.lit)) {
      this.windBlessingActive = true;
      this.spawnColorWave(this.player.x, this.player.y, 30, 620, '#5EEAD4', 0.48);
      this.addFloatingText(
        this.player.x,
        this.player.y - 54,
        t(this.lang, 'windSongAwakened'),
        '#5EEAD4',
        1.25
      );
    }

    this.spawnParticle({
      x: b.x,
      y: b.y,
      vx: 0,
      vy: 0,
      size: 95,
      maxLife: 0.35,
      color: '#FBBF24',
      alpha: 0.85,
      kind: 'ring',
    });
    this.burstSparks(b.x, b.y, '#FDE047', 16);
    this.addFloatingText(
      b.x,
      b.y - 28,
      t(this.lang, 'brazierLitHeal', { hp: healAmt }),
      '#FDE68A',
      1.15
    );
  }

  private updateBlooms(dt: number): void {
    this.bloomSpawnTimer -= dt;
    if (this.bloomSpawnTimer <= 0 && this.blooms.length < 2) {
      this.bloomSpawnTimer = 11 + Math.random() * 5;
      const bx = 220 + Math.random() * (ARENA_W - 440);
      const by = 180 + Math.random() * (ARENA_H - 360);
      this.blooms.push({ x: bx, y: by, r: 16, pulse: 0, life: 22, bloomProgress: 0 });
    }

    for (let i = this.blooms.length - 1; i >= 0; i--) {
      const bl = this.blooms[i];
      bl.pulse += dt * 3.5;
      bl.bloomProgress = Math.min(1, bl.bloomProgress + dt * 1.8);
      bl.life -= dt;
      if (bl.life <= 0) {
        const last = this.blooms.length - 1;
        if (i !== last) this.blooms[i] = this.blooms[last];
        this.blooms.pop();
        continue;
      }
      if (this.player.magnetTimer > 0) {
        const dx = this.player.x - bl.x;
        const dy = this.player.y - bl.y;
        const d = Math.hypot(dx, dy);
        if (d > 1) {
          bl.x += (dx / d) * 340 * dt;
          bl.y += (dy / d) * 340 * dt;
        }
      }
      if (Math.hypot(this.player.x - bl.x, this.player.y - bl.y) <= this.player.r + bl.r + 4) {
        this.collectBloom(i);
      }
    }
  }

  private collectBloom(index: number): void {
    const bl = this.blooms[index];
    if (!bl) return;
    const bx = bl.x;
    const by = bl.y;
    const last = this.blooms.length - 1;
    if (index !== last) this.blooms[index] = this.blooms[last];
    this.blooms.pop();
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12);
    this.addSpirit(15);
    this.score += 80;
    soundEngine.playBloomPickup();
    this.burstSparks(bx, by, '#34D399', 12);
    this.addFloatingText(
      bx,
      by - 18,
      `+${td(12, this.lang)} ${t(this.lang, 'hpShort')}`,
      '#6EE7B7',
      1.05
    );
  }

  private pickSafeArenaPoint(radius: number, arenaW: number, arenaH: number): Vec2 {
    const candidates: Vec2[] = [
      { x: arenaW / 2, y: arenaH / 2 },
      { x: arenaW / 2, y: Math.round(arenaH * 0.16) },
      { x: arenaW / 2, y: Math.round(arenaH * 0.84) },
      { x: Math.round(arenaW * 0.38), y: Math.round(arenaH * 0.28) },
      { x: Math.round(arenaW * 0.38), y: Math.round(arenaH * 0.72) },
      { x: Math.round(arenaW * 0.62), y: Math.round(arenaH * 0.28) },
      { x: Math.round(arenaW * 0.62), y: Math.round(arenaH * 0.72) },
    ];
    for (let attempt = 0; attempt < 18; attempt++) {
      const base =
        attempt < 6
          ? candidates[Math.floor(Math.random() * candidates.length)]
          : {
              x: 180 + Math.random() * (arenaW - 360),
              y: 110 + Math.random() * (arenaH - 220),
            };
      const jx = attempt < 6 ? (Math.random() - 0.5) * 56 : 0;
      const jy = attempt < 6 ? (Math.random() - 0.5) * 56 : 0;
      const x = Math.max(150, Math.min(arenaW - 150, base.x + jx));
      const y = Math.max(105, Math.min(arenaH - 105, base.y + jy));
      const clear = this.pillars.every((pil) => Math.hypot(x - pil.x, y - pil.y) >= pil.r + radius + 24);
      if (clear) return { x, y };
    }
    return { x: arenaW / 2, y: arenaH / 2 };
  }

  private spawnRandomPowerUp(rawX?: number, rawY?: number): void {
    if (this.powerUps.length >= 4) return;
    const p = this.player;
    const hpRatio = p.hp / Math.max(1, p.maxHp);
    const shieldRatio = p.shield / Math.max(1, p.maxShield);

    const kinds: PowerUpKind[] = [
      'overcharge',
      'overcharge',
      'multishot',
      'rapid_fire',
      'speed_boost',
      'shield_boost',
      'shockwave',
      'magnet',
    ];
    if (hpRatio < 0.72) {
      kinds.push('life_heal', 'life_heal', 'life_heal');
    } else if (hpRatio < 0.94) {
      kinds.push('life_heal', 'life_heal');
    } else {
      kinds.push('life_heal');
    }
    if (shieldRatio < 0.55) {
      kinds.push('shield_boost');
    }

    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const pos =
      rawX !== undefined && rawY !== undefined
        ? {
            x: Math.max(165, Math.min(ARENA_W - 165, rawX)),
            y: Math.max(150, Math.min(ARENA_H - 150, rawY)),
          }
        : this.pickSafeArenaPoint(18, ARENA_W, ARENA_H);
    const pu = this.powerUpPool.pop() ?? { kind, x: 0, y: 0, r: 18, life: 22, maxLife: 22, pulse: 0 };
    pu.kind = kind;
    pu.x = pos.x;
    pu.y = pos.y;
    pu.r = 18;
    pu.life = 22;
    pu.maxLife = 22;
    pu.pulse = 0;
    this.powerUps.push(pu);
  }

  private updatePowerUps(dt: number): void {
    if (this.powerUps.length < 3) {
      this.powerUpSpawnTimer -= dt;
      if (this.powerUpSpawnTimer <= 0) {
        this.powerUpSpawnTimer = 6.2 + Math.random() * 2.8;
        this.spawnRandomPowerUp();
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.pulse += dt * 4.2;
      pu.life -= dt;
      if (pu.life <= 0) {
        this.releasePowerUpAt(i);
        continue;
      }
      const dx = this.player.x - pu.x;
      const dy = this.player.y - pu.y;
      const dist = Math.hypot(dx, dy);
      if (this.player.magnetTimer > 0 && dist > 1) {
        pu.x += (dx / dist) * 440 * dt;
        pu.y += (dy / dist) * 440 * dt;
      }
      if (dist <= this.player.r + pu.r + 8) {
        this.collectPowerUp(i);
      }
    }
  }

  private collectPowerUp(index: number): void {
    const pu = this.powerUps[index];
    if (!pu) return;
    const puKind = pu.kind;
    const puX = pu.x;
    const puY = pu.y;
    this.releasePowerUpAt(index);
    const p = this.player;
    this.score += 140;
    soundEngine.playPowerUp();

    if (puKind === 'life_heal') {
      const healAmt = Math.max(60, Math.round(p.maxHp * 0.25));
      const beforeHp = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      const actualHeal = Math.round(p.hp - beforeHp);
      if (actualHeal < Math.round(healAmt * 0.45)) {
        const overflowShield = Math.max(25, Math.round(p.maxShield * 0.35));
        p.shield = Math.min(p.maxShield, p.shield + overflowShield);
        this.score += 120;
      }
      p.invulnTimer = Math.max(p.invulnTimer, 0.55);
      this.spawnParticle({
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        size: p.r + 48,
        maxLife: 0.36,
        color: '#FB7185',
        alpha: 0.78,
        kind: 'ring',
      });
      this.burstSparks(puX, puY, '#FB7185', 16);
      this.addFloatingText(
        puX,
        puY - 22,
        t(this.lang, 'puHeal', { hp: actualHeal > 0 ? actualHeal : healAmt }),
        '#FDA4AF',
        1.24
      );
    } else if (puKind === 'speed_boost') {
      p.speedBoostTimer = 8.5;
      p.dashCharges = Math.min(p.maxDashCharges, p.dashCharges + 1);
      p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      this.burstSparks(puX, puY, '#A3E635', 16);
      this.addFloatingText(puX, puY - 22, t(this.lang, 'puSpeed'), '#BEF264', 1.22);
    } else if (puKind === 'shield_boost') {
      const shieldGain = Math.max(40, Math.round(p.maxShield * 0.5));
      const spiritGain = Math.max(30, Math.round(p.maxSpirit * 0.35));
      const minorHeal = Math.max(20, Math.round(p.maxHp * 0.06));
      p.shield = Math.min(p.maxShield, p.shield + shieldGain);
      p.hp = Math.min(p.maxHp, p.hp + minorHeal);
      this.addSpirit(spiritGain);
      p.invulnTimer = Math.max(p.invulnTimer, 0.5);
      this.burstSparks(puX, puY, '#38BDF8', 16);
      this.addFloatingText(puX, puY - 22, `${t(this.lang, 'puShield')} +${td(shieldGain, this.lang)}`, '#7DD3FC', 1.18);
    } else if (puKind === 'rapid_fire') {
      p.rapidFireTimer = 8.5;
      this.burstSparks(puX, puY, '#FB923C', 16);
      this.addFloatingText(puX, puY - 22, t(this.lang, 'puRapid'), '#FDBA74', 1.2);
    } else if (puKind === 'multishot') {
      p.multishotTimer = 9.0;
      this.burstSparks(puX, puY, '#22D3EE', 18);
      this.addFloatingText(puX, puY - 22, t(this.lang, 'puMulti'), '#67E8F9', 1.24);
    } else if (puKind === 'magnet') {
      p.magnetTimer = 10.0;
      this.burstSparks(puX, puY, '#34D399', 16);
      this.addFloatingText(puX, puY - 22, t(this.lang, 'puMagnet'), '#6EE7B7', 1.2);
    } else if (puKind === 'shockwave') {
      p.slowTimer = 5.5;
      soundEngine.playShockwave();
      this.shakeMag = Math.max(this.shakeMag, 12);
      const tierIdx = this.currentLevelConfig.dangerTier - 1;
      const tierShockMult = 1 + tierIdx * 1.05 + Math.pow(tierIdx, 1.3) * 0.52;
      const shockDmg = Math.round((44 + Math.min(95, this.level * 1.6)) * tierShockMult);
      this.spawnParticle({
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        size: 380,
        maxLife: 0.45,
        color: '#C084FC',
        alpha: 0.9,
        kind: 'ring',
      });
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        if (!this.projectiles[i].fromPlayer) {
          this.burstSparks(this.projectiles[i].x, this.projectiles[i].y, '#C084FC', 4);
          this.releaseProjectileAt(i);
        }
      }
      for (const e of this.enemies) {
        const edx = e.x - p.x;
        const edy = e.y - p.y;
        const edist = Math.hypot(edx, edy) || 1;
        if (edist <= 460 + e.r) {
          this.damageEnemy(e, shockDmg, (edx / edist) * 320, (edy / edist) * 320);
        }
      }
      this.burstSparks(puX, puY, '#C084FC', 18);
      this.addFloatingText(puX, puY - 22, t(this.lang, 'puShockwave'), '#E9D5FF', 1.25);
    } else {
      p.overchargeTimer = 9.0;
      this.spawnParticle({
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        size: p.r + 44,
        maxLife: 0.34,
        color: '#FACC15',
        alpha: 0.8,
        kind: 'ring',
      });
      this.burstSparks(puX, puY, '#FACC15', 18);
      this.addFloatingText(puX, puY - 22, t(this.lang, 'puOvercharge'), '#FDE047', 1.24);
    }
  }

  private updateHazards(dt: number): void {
    if (!this.currentLevelConfig.hasHazards) return;

    this.hazardSpawnTimer -= dt;
    const maxHazards = this.level >= 35 ? 5 : this.level >= 12 ? 4 : 3;
    if (this.hazardSpawnTimer <= 0 && this.hazards.length < maxHazards) {
      this.hazardSpawnTimer = this.currentLevelConfig.hazardInterval;
      // Bias near player slightly to encourage movement
      const targetX = Math.max(170, Math.min(ARENA_W - 170, this.player.x + (Math.random() - 0.5) * 520));
      const targetY = Math.max(155, Math.min(ARENA_H - 155, this.player.y + (Math.random() - 0.5) * 400));
      if (this.currentLevelConfig.biome === 'temple') {
        this.hazards.push({
          kind: 'lightning',
          x: targetX,
          y: targetY,
          r: 62,
          telegraph: 1.2,
          maxTelegraph: 1.2,
          active: 0.25,
        });
      } else {
        this.hazards.push({
          kind: 'mist',
          x: targetX,
          y: targetY,
          r: 68,
          telegraph: 1.35,
          maxTelegraph: 1.35,
          active: 4.5,
        });
      }
    }

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      if (hz.telegraph > 0) {
        hz.telegraph -= dt;
        if (hz.telegraph <= 0 && hz.kind === 'lightning') {
          // Lightning strike impact! Damages BOTH player AND enemies/boss!
          this.shakeMag = Math.max(this.shakeMag, 6);
          this.lightningAlpha = Math.max(this.lightningAlpha, 0.06);
          soundEngine.playThunder();
          this.burstSparks(hz.x, hz.y, '#38BDF8', 18);
          this.spawnParticle({
            x: hz.x,
            y: hz.y,
            vx: 0,
            vy: 0,
            size: hz.r * 1.4,
            maxLife: 0.3,
            color: '#93C5FD',
            alpha: 0.9,
            kind: 'ring',
          });

          if (Math.hypot(this.player.x - hz.x, this.player.y - hz.y) <= hz.r + this.player.r - 4) {
            this.hurtPlayer(
              Math.round(16 * this.currentLevelConfig.enemyDamageMult),
              Math.atan2(this.player.y - hz.y, this.player.x - hz.x)
            );
          }
          for (const enemy of this.enemies) {
            if (Math.hypot(enemy.x - hz.x, enemy.y - hz.y) <= hz.r + enemy.r) {
              this.damageEnemy(enemy, 160, 0, 0);
            }
          }
        }
      } else {
        hz.active -= dt;
        if (hz.kind === 'mist') {
          // Drain spirit while standing inside mangrove mist pocket
          if (Math.hypot(this.player.x - hz.x, this.player.y - hz.y) <= hz.r) {
            const drainScale = Math.max(1, this.player.maxSpirit / 100);
            this.player.spirit = Math.max(0, this.player.spirit - 14 * drainScale * dt);
          }
        }
        if (hz.active <= 0) {
          const last = this.hazards.length - 1;
          if (i !== last) this.hazards[i] = this.hazards[last];
          this.hazards.pop();
        }
      }
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const slowMult = p.slowTimer > 0 ? 0.48 : 1.0;
    const fireRateMult = this.currentLevelConfig.enemyFireRateMult;
    const bulletSpdMult = this.currentLevelConfig.bulletSpeedMult;
    const dmgMult = this.currentLevelConfig.enemyDamageMult;
    const densityBonus = this.currentLevelConfig.bulletDensityBonus;
    const tierIdx = this.currentLevelConfig.dangerTier - 1;
    const lvl = this.level;
    const isHardcore100 = lvl >= 100;
    const lungeBoost =
      (1 + Math.min(0.45, tierIdx * 0.14) + Math.min(0.24, Math.sqrt(Math.max(0, lvl - 1)) * 0.03)) *
      (isHardcore100 ? 1.16 : 1);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.onEnemyDefeated(e);
        this.releaseEnemyAt(i);
        continue;
      }

      e.buffTimer = Math.max(0, e.buffTimer - dt);
      const buffMult = e.buffTimer > 0 ? 1.45 : 1.0;
      const effDt = dt * slowMult;
      const effSpeed = e.speed * slowMult * buffMult;

      e.flashTimer = Math.max(0, e.flashTimer - dt);
      e.attackCooldown = Math.max(0, e.attackCooldown - effDt * fireRateMult * (isHardcore100 ? 1.18 : 1));
      e.squashX += (1 - e.squashX) * (1 - Math.exp(-12 * dt));
      e.squashY += (1 - e.squashY) * (1 - Math.exp(-12 * dt));

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const angleToPlayer = Math.atan2(dy, dx);

      const engageDist =
        e.kind === 'spitter' || e.kind === 'predictor' || e.kind === 'healer' || e.kind === 'boss'
          ? 560
          : 340;
      if (dist <= engageDist) {
        this.registerEnemyInteraction(e.kind);
      }

      if (e.kind === 'wisp' || e.kind === 'stalker' || e.kind === 'splitter') {
        const triggerDist =
          (e.kind === 'wisp' ? 250 : e.kind === 'splitter' ? 265 : 315) +
          Math.min(85, Math.floor(lvl * 2.8) + tierIdx * 18);
        if (e.state === 'chase') {
          // Fast Chasers predict player drift & aggressively flank from Lv 2+ to encircle the player
          const interceptLead =
            e.kind === 'stalker' || lvl >= 2 || tierIdx >= 1
              ? Math.min(0.66, dist / 680 + Math.min(0.22, lvl * 0.007) + tierIdx * 0.05)
              : 0;
          const targetAng =
            interceptLead > 0
              ? Math.atan2(p.y + p.vy * interceptLead - e.y, p.x + p.vx * interceptLead - e.x)
              : angleToPlayer;
          e.aimAngle = targetAng;
          const flankStrength = lvl >= 2 || tierIdx >= 1 ? Math.min(0.56, 0.22 + lvl * 0.011 + tierIdx * 0.12) : 0;
          const flankBias = dist > 145 ? (e.id % 2 === 0 ? 1 : -1) * flankStrength : 0;
          const zigzag = e.kind === 'splitter' ? Math.sin(this.timeElapsed * 8.6 + e.id) * 0.56 : flankBias;
          const moveAng = targetAng + zigzag;
          const desiredVx = Math.cos(moveAng) * effSpeed;
          const desiredVy = Math.sin(moveAng) * effSpeed;
          e.vx += (desiredVx - e.vx) * (1 - Math.exp(-13.5 * dt));
          e.vy += (desiredVy - e.vy) * (1 - Math.exp(-13.5 * dt));

          if (dist < triggerDist && e.attackCooldown <= 0) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.15, (e.kind === 'wisp' ? 0.27 : e.kind === 'splitter' ? 0.24 : 0.29) / Math.sqrt(fireRateMult));
            e.aimAngle = targetAng;
            e.vx *= 0.18;
            e.vy *= 0.18;
            e.squashX = 1.28;
            e.squashY = 0.76;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-11 * dt);
          e.vy *= Math.exp(-11 * dt);
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.stateTimer = e.kind === 'stalker' ? 0.24 : 0.22;
            const baseLunge = e.kind === 'wisp' ? 545 : e.kind === 'splitter' ? 595 : 680;
            const lungeSpeed = baseLunge * lungeBoost * slowMult * buffMult;
            e.vx = Math.cos(e.aimAngle) * lungeSpeed;
            e.vy = Math.sin(e.aimAngle) * lungeSpeed;
            e.squashX = 1.34;
            e.squashY = 0.72;

            // Consecutively stronger enemies fire razor plasma darts as they lunge!
            if (
              !e.isMiniSplit &&
              ((e.kind === 'wisp' && (lvl >= 2 || densityBonus >= 1)) ||
                (e.kind === 'splitter' && (lvl >= 2 || densityBonus >= 1)) ||
                (e.kind === 'stalker' && (lvl >= 1 || densityBonus >= 1)))
            ) {
              const dartOffsets =
                lvl >= 14 || densityBonus >= 3
                  ? [-0.2, 0, 0.2]
                  : lvl >= 5 || densityBonus >= 2
                  ? [-0.14, 0.14]
                  : [0];
              const dartSpd = (e.kind === 'stalker' ? 515 : 460) * bulletSpdMult * slowMult;
              const dartBonus = Math.min(10, Math.floor((lvl - 1) * 0.34));
              for (const off of dartOffsets) {
                const ang = e.aimAngle + off;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 5),
                  y: e.y + Math.sin(ang) * (e.r + 5),
                  vx: Math.cos(ang) * dartSpd,
                  vy: Math.sin(ang) * dartSpd,
                  r: 5.6,
                  fromPlayer: false,
                  damage: Math.round((15 + dartBonus) * dmgMult),
                  life: 2.7,
                  color: e.kind === 'stalker' ? '#FB7185' : e.kind === 'splitter' ? '#FB923C' : '#C084FC',
                });
              }
            }
          }
        } else if (e.state === 'attack') {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) {
            e.state = 'recover';
            e.stateTimer = 0.12;
            e.attackCooldown = e.kind === 'wisp' ? 0.62 : e.kind === 'splitter' ? 0.48 : 0.5;
          }
        } else {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-10 * dt);
          e.vy *= Math.exp(-10 * dt);
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'shielded') {
        const turnRate = 3.8 + Math.min(2.2, lvl * 0.06) + tierIdx * 0.65;
        const turnDiff = this.normalizeAngle(angleToPlayer - e.aimAngle);
        e.aimAngle = this.normalizeAngle(
          e.aimAngle + Math.sign(turnDiff) * Math.min(Math.abs(turnDiff), turnRate * effDt)
        );

        if (e.state === 'chase') {
          const desiredVx = Math.cos(e.aimAngle) * effSpeed;
          const desiredVy = Math.sin(e.aimAngle) * effSpeed;
          e.vx += (desiredVx - e.vx) * (1 - Math.exp(-7.5 * dt));
          e.vy += (desiredVy - e.vy) * (1 - Math.exp(-7.5 * dt));

          if (dist < 285 + Math.min(60, lvl * 2 + tierIdx * 14) && e.attackCooldown <= 0) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.22, 0.45 / Math.sqrt(fireRateMult));
            e.vx *= 0.2;
            e.vy *= 0.2;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-10 * dt);
          e.vy *= Math.exp(-10 * dt);
          if (e.stateTimer <= 0) {
            e.state = 'attack';
            e.stateTimer = 0.34;
            const rushSpd = 560 * lungeBoost * slowMult * buffMult;
            e.vx = Math.cos(e.aimAngle) * rushSpd;
            e.vy = Math.sin(e.aimAngle) * rushSpd;
            e.squashX = 1.3;
            e.squashY = 0.76;
          }
        } else if (e.state === 'attack') {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) {
            // From Lv 2+, Shielded Vanguard unleashes a crisp frontal shockwave arc on slam finish
            if (lvl >= 2 || tierIdx >= 1) {
              const arcOffsets =
                lvl >= 24 || densityBonus >= 4
                  ? [-0.38, -0.19, 0, 0.19, 0.38]
                  : lvl >= 10 || densityBonus >= 2
                  ? [-0.24, 0, 0.24]
                  : [-0.16, 0.16];
              const arcSpd = 375 * bulletSpdMult * slowMult;
              for (const off of arcOffsets) {
                const ang = e.aimAngle + off;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 5),
                  y: e.y + Math.sin(ang) * (e.r + 5),
                  vx: Math.cos(ang) * arcSpd,
                  vy: Math.sin(ang) * arcSpd,
                  r: 6,
                  fromPlayer: false,
                  damage: Math.round(14 * dmgMult),
                  life: 2.3,
                  color: '#38BDF8',
                });
              }
            }
            e.state = 'recover';
            e.stateTimer = 0.28;
            e.attackCooldown = 1.18;
          }
        } else {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-8 * dt);
          e.vy *= Math.exp(-8 * dt);
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'spitter') {
        if (e.state === 'chase') {
          e.aimAngle = angleToPlayer;
          let moveDir = 0;
          if (dist > 390) moveDir = 1;
          else if (dist < 225) moveDir = -0.85;
          const strafeSign = e.id % 2 === 0 ? 1 : -1;
          const strafeAngle = angleToPlayer + strafeSign * (Math.PI / 2);
          const strafeSpd = 106 * slowMult;
          const desiredVx = Math.cos(angleToPlayer) * effSpeed * moveDir + Math.cos(strafeAngle) * strafeSpd;
          const desiredVy = Math.sin(angleToPlayer) * effSpeed * moveDir + Math.sin(strafeAngle) * strafeSpd;
          e.vx += (desiredVx - e.vx) * (1 - Math.exp(-7.5 * dt));
          e.vy += (desiredVy - e.vy) * (1 - Math.exp(-7.5 * dt));

          if (e.attackCooldown <= 0 && dist < 940) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.22, 0.45 / Math.sqrt(fireRateMult));
            e.aimAngle = angleToPlayer;
            e.squashX = 0.78;
            e.squashY = 1.3;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          e.aimAngle = angleToPlayer;
          e.vx *= Math.exp(-10 * dt);
          e.vy *= Math.exp(-10 * dt);
          if (e.stateTimer <= 0) {
            const boltSpd = 435 * bulletSpdMult * slowMult;
            const spreadOffsets =
              isHardcore100
                ? [-0.46, -0.28, -0.14, 0, 0.14, 0.28, 0.46]
                : lvl >= 18 || densityBonus >= 3
                ? [-0.36, -0.18, 0, 0.18, 0.36]
                : lvl >= 5 || densityBonus >= 2
                ? [-0.24, 0, 0.24]
                : lvl >= 2 || densityBonus >= 1
                ? [-0.15, 0.15]
                : [0];
            for (let si = 0; si < spreadOffsets.length; si++) {
              const off = spreadOffsets[si];
              const shotAng = e.aimAngle + off;
              const speedFactor = spreadOffsets.length >= 5 && si % 2 === 1 ? 1.14 : 1.0;
              this.pushProjectile({
                x: e.x + Math.cos(shotAng) * (e.r + 6),
                y: e.y + Math.sin(shotAng) * (e.r + 6),
                vx: Math.cos(shotAng) * boltSpd * speedFactor,
                vy: Math.sin(shotAng) * boltSpd * speedFactor,
                r: 6.2,
                fromPlayer: false,
                damage: Math.round(15 * dmgMult),
                life: 3.4,
                color: tierIdx >= 2 || lvl >= 25 ? '#FB7185' : '#E879F9',
              });
            }
            e.squashX = 1.28;
            e.squashY = 0.78;
            e.state = 'recover';
            e.stateTimer = 0.16;
            e.attackCooldown = 0.86;
          }
        } else {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'predictor') {
        const boltSpd = 520 * bulletSpdMult * slowMult;
        const leadTime = Math.min(0.88, dist / Math.max(240, boltSpd));
        const predX = p.x + p.vx * leadTime;
        const predY = p.y + p.vy * leadTime;
        const predAngle = Math.atan2(predY - e.y, predX - e.x);

        if (e.state === 'chase') {
          e.aimAngle = predAngle;
          let moveDir = 0;
          if (dist > 480) moveDir = 1;
          else if (dist < 270) moveDir = -0.95;
          const strafeSign = e.id % 2 === 0 ? 1 : -1;
          const strafeAngle = angleToPlayer + strafeSign * (Math.PI / 2);
          const desiredVx = Math.cos(angleToPlayer) * effSpeed * moveDir + Math.cos(strafeAngle) * 108 * slowMult;
          const desiredVy = Math.sin(angleToPlayer) * effSpeed * moveDir + Math.sin(strafeAngle) * 108 * slowMult;
          e.vx += (desiredVx - e.vx) * (1 - Math.exp(-7.5 * dt));
          e.vy += (desiredVy - e.vy) * (1 - Math.exp(-7.5 * dt));

          if (e.attackCooldown <= 0 && dist < 1020) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.24, 0.5 / Math.sqrt(fireRateMult));
            e.aimAngle = predAngle;
            e.squashX = 0.8;
            e.squashY = 1.28;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          if (e.stateTimer > 0.12) {
            e.aimAngle = predAngle;
          }
          e.vx *= Math.exp(-10 * dt);
          e.vy *= Math.exp(-10 * dt);
          if (e.stateTimer <= 0) {
            const predOffsets =
              lvl >= 11 || densityBonus >= 2
                ? [-0.15, 0, 0.15]
                : lvl >= 2 || densityBonus >= 1
                ? [-0.08, 0.08]
                : [0];
            for (const off of predOffsets) {
              const ang = e.aimAngle + off;
              this.pushProjectile({
                x: e.x + Math.cos(ang) * (e.r + 6),
                y: e.y + Math.sin(ang) * (e.r + 6),
                vx: Math.cos(ang) * boltSpd,
                vy: Math.sin(ang) * boltSpd,
                r: 6,
                fromPlayer: false,
                damage: Math.round(17 * dmgMult),
                life: 3.3,
                color: tierIdx >= 1 || lvl >= 15 ? '#FB923C' : '#38BDF8',
              });
            }
            // High-level Sniper Lance follow-up bolt (triggers from Lv 12+)
            if (lvl >= 12 || tierIdx >= 1) {
              this.pushProjectile({
                x: e.x + Math.cos(e.aimAngle) * (e.r + 8),
                y: e.y + Math.sin(e.aimAngle) * (e.r + 8),
                vx: Math.cos(e.aimAngle) * boltSpd * 1.22,
                vy: Math.sin(e.aimAngle) * boltSpd * 1.22,
                r: 6.8,
                fromPlayer: false,
                damage: Math.round(20 * dmgMult),
                life: 3.3,
                color: '#FDE047',
              });
            }
            e.squashX = 1.32;
            e.squashY = 0.74;
            e.state = 'recover';
            e.stateTimer = 0.16;
            e.attackCooldown = 0.86;
          }
        } else {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'healer') {
        if (e.state === 'chase') {
          e.aimAngle = angleToPlayer;
          let moveDir = 0;
          if (dist > 510) moveDir = 1;
          else if (dist < 305) moveDir = -1.05;
          const strafeAngle = angleToPlayer - Math.PI / 2;
          const desiredVx = Math.cos(angleToPlayer) * effSpeed * moveDir + Math.cos(strafeAngle) * 85 * slowMult;
          const desiredVy = Math.sin(angleToPlayer) * effSpeed * moveDir + Math.sin(strafeAngle) * 85 * slowMult;
          e.vx += (desiredVx - e.vx) * (1 - Math.exp(-7 * dt));
          e.vy += (desiredVy - e.vy) * (1 - Math.exp(-7 * dt));

          if (e.attackCooldown <= 0) {
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.26, 0.55 / Math.sqrt(fireRateMult));
            e.vx *= 0.2;
            e.vy *= 0.2;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-9 * dt);
          e.vy *= Math.exp(-9 * dt);
          if (e.stateTimer <= 0) {
            soundEngine.playHealerPulse();
            this.spawnParticle({
              x: e.x,
              y: e.y,
              vx: 0,
              vy: 0,
              size: 165,
              maxLife: 0.32,
              color: '#34D399',
              alpha: 0.52,
              kind: 'ring',
            });
            let buffedCount = 0;
            for (const ally of this.enemies) {
              if (ally.id === e.id || ally.hp <= 0) continue;
              if (Math.hypot(ally.x - e.x, ally.y - e.y) <= 360) {
                ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.25));
                ally.buffTimer = 5.0;
                this.burstSparks(ally.x, ally.y, '#34D399', 4);
                buffedCount++;
              }
            }
            if (buffedCount === 0 || dist < 460 || lvl >= 3 || tierIdx >= 1) {
              const healerOffsets =
                lvl >= 8 || densityBonus >= 1
                  ? [-0.2, 0, 0.2]
                  : [0];
              for (const off of healerOffsets) {
                const ang = angleToPlayer + off;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 6),
                  y: e.y + Math.sin(ang) * (e.r + 6),
                  vx: Math.cos(ang) * 385 * bulletSpdMult * slowMult,
                  vy: Math.sin(ang) * 385 * bulletSpdMult * slowMult,
                  r: 5.8,
                  fromPlayer: false,
                  damage: Math.round(14 * dmgMult),
                  life: 3.0,
                  color: '#34D399',
                });
              }
            }
            e.state = 'recover';
            e.stateTimer = 0.24;
            e.attackCooldown = 2.15;
          }
        } else {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'brute') {
        const tierDmg = Math.min(22, Math.floor(Math.sqrt(Math.max(0, lvl - 1)) * 1.45));
        if (e.state === 'chase') {
          e.aimAngle = angleToPlayer;
          e.vx += (Math.cos(angleToPlayer) * effSpeed - e.vx) * (1 - Math.exp(-6.8 * dt));
          e.vy += (Math.sin(angleToPlayer) * effSpeed - e.vy) * (1 - Math.exp(-6.8 * dt));

          if (dist < 375 + Math.min(85, lvl * 2 + tierIdx * 16) && e.attackCooldown <= 0) {
            e.attackPattern = lvl >= 2 ? (e.attackPattern + 1) % 2 : 0;
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.25, 0.52 / Math.sqrt(fireRateMult));
            e.aimAngle = angleToPlayer;
            e.vx *= 0.16;
            e.vy *= 0.16;
            e.squashX = 0.82;
            e.squashY = 1.24;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-10 * dt);
          e.vy *= Math.exp(-10 * dt);
          if (e.stateTimer <= 0) {
            if (e.attackPattern === 1 && lvl >= 2) {
              // Pattern 1: Heavy Aimed Magma Mortar Cone + Boulder Orb
              const coneCount = lvl >= 18 ? 5 : 3;
              const coneSpread = 0.2;
              const coneSpd = 385 * bulletSpdMult * slowMult;
              for (let c = 0; c < coneCount; c++) {
                const ang = e.aimAngle + (c - (coneCount - 1) / 2) * coneSpread;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 8),
                  y: e.y + Math.sin(ang) * (e.r + 8),
                  vx: Math.cos(ang) * coneSpd,
                  vy: Math.sin(ang) * coneSpd,
                  r: 7.2,
                  fromPlayer: false,
                  damage: Math.round((18 + tierDmg) * dmgMult),
                  life: 2.9,
                  color: '#FB923C',
                });
              }
              this.pushProjectile({
                x: e.x + Math.cos(e.aimAngle) * (e.r + 10),
                y: e.y + Math.sin(e.aimAngle) * (e.r + 10),
                vx: Math.cos(e.aimAngle) * (coneSpd * 0.88),
                vy: Math.sin(e.aimAngle) * (coneSpd * 0.88),
                r: 9.5,
                fromPlayer: false,
                damage: Math.round((22 + tierDmg) * dmgMult),
                life: 3.1,
                color: '#EF4444',
              });
              this.shakeMag = Math.max(this.shakeMag, 4.5);
              e.state = 'recover';
              e.stateTimer = 0.3;
              e.attackCooldown = 1.38;
            } else {
              e.state = 'attack';
              e.stateTimer = 0.34;
              const chargeSpd = 585 * lungeBoost * slowMult * buffMult;
              e.vx = Math.cos(e.aimAngle) * chargeSpd;
              e.vy = Math.sin(e.aimAngle) * chargeSpd;
              e.squashX = 1.32;
              e.squashY = 0.74;
            }
          }
        } else if (e.state === 'attack') {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) {
            // Heavy Slam Shockwave Ring!
            const boltCount = Math.min(12, (lvl >= 16 ? 10 : lvl >= 6 ? 8 : 6) + Math.floor(densityBonus / 2));
            const boltSpd = 345 * bulletSpdMult * slowMult;
            for (let k = 0; k < boltCount; k++) {
              const ang = (k / boltCount) * Math.PI * 2 + e.aimAngle;
              this.pushProjectile({
                x: e.x + Math.cos(ang) * (e.r + 4),
                y: e.y + Math.sin(ang) * (e.r + 4),
                vx: Math.cos(ang) * boltSpd,
                vy: Math.sin(ang) * boltSpd,
                r: 7.5,
                fromPlayer: false,
                damage: Math.round((19 + tierDmg) * dmgMult),
                life: 2.7,
                color: tierIdx >= 2 || lvl >= 20 ? '#EF4444' : '#F97316',
              });
            }
            this.spawnParticle({
              x: e.x,
              y: e.y,
              vx: 0,
              vy: 0,
              size: e.r * 1.85,
              maxLife: 0.28,
              color: tierIdx >= 2 ? '#EF4444' : '#F97316',
              alpha: 0.56,
              kind: 'ring',
            });
            this.shakeMag = Math.max(this.shakeMag, 4.5);
            e.state = 'recover';
            e.stateTimer = 0.2;
            e.attackCooldown = 0.92;
          }
        } else {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-8 * dt);
          e.vy *= Math.exp(-8 * dt);
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'giant_shooter') {
        const tierDmg = Math.min(22, Math.floor(Math.sqrt(Math.max(0, lvl - 1)) * 1.45));
        const boltSpd = 405 * bulletSpdMult * slowMult;
        const leadT = Math.min(0.68, dist / Math.max(240, boltSpd));
        const aimLeadAng = Math.atan2(p.y + p.vy * leadT - e.y, p.x + p.vx * leadT - e.x);

        if (e.state === 'chase') {
          e.aimAngle = aimLeadAng;
          let moveDir = 0;
          if (dist > 510) moveDir = 1;
          else if (dist < 295) moveDir = -0.8;
          const strafeAng = angleToPlayer + (e.id % 2 === 0 ? 1 : -1) * (Math.PI / 2);
          const desiredVx = Math.cos(angleToPlayer) * effSpeed * moveDir + Math.cos(strafeAng) * 76 * slowMult;
          const desiredVy = Math.sin(angleToPlayer) * effSpeed * moveDir + Math.sin(strafeAng) * 76 * slowMult;
          e.vx += (desiredVx - e.vx) * (1 - Math.exp(-5.8 * dt));
          e.vy += (desiredVy - e.vy) * (1 - Math.exp(-5.8 * dt));

          if (e.attackCooldown <= 0 && dist < 980) {
            e.attackPattern = lvl >= 4 ? (e.attackPattern + 1) % 2 : 0;
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.26, 0.54 / Math.sqrt(fireRateMult));
            e.aimAngle = aimLeadAng;
            e.squashX = 0.82;
            e.squashY = 1.24;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          if (e.stateTimer > 0.14) e.aimAngle = aimLeadAng;
          e.vx *= Math.exp(-9 * dt);
          e.vy *= Math.exp(-9 * dt);
          if (e.stateTimer <= 0) {
            if (e.attackPattern === 1 && lvl >= 4) {
              // Pattern 1: Crossfire Spiral Ring + Aimed 3-Orb Spear
              const ringArms = Math.min(12, 8 + Math.floor(lvl / 12) * 2 + Math.floor(densityBonus / 2));
              const ringSpd = boltSpd * 0.82;
              for (let k = 0; k < ringArms; k++) {
                const ang = (k / ringArms) * Math.PI * 2 + this.timeElapsed * 0.7;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 8),
                  y: e.y + Math.sin(ang) * (e.r + 8),
                  vx: Math.cos(ang) * ringSpd,
                  vy: Math.sin(ang) * ringSpd,
                  r: 6.8,
                  fromPlayer: false,
                  damage: Math.round((17 + tierDmg) * dmgMult),
                  life: 3.4,
                  color: '#C084FC',
                });
              }
              for (const off of [-0.14, 0, 0.14]) {
                const ang = e.aimAngle + off;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 10),
                  y: e.y + Math.sin(ang) * (e.r + 10),
                  vx: Math.cos(ang) * boltSpd * 1.12,
                  vy: Math.sin(ang) * boltSpd * 1.12,
                  r: 8,
                  fromPlayer: false,
                  damage: Math.round((21 + tierDmg) * dmgMult),
                  life: 3.5,
                  color: '#38BDF8',
                });
              }
            } else {
              // Pattern 0: Heavy Cannon Salvo + Central Plasma Orb
              const sideBolts =
                lvl >= 18 || densityBonus >= 3
                  ? [-0.36, -0.18, 0.18, 0.36]
                  : [-0.22, 0.22];
              for (const off of sideBolts) {
                const ang = e.aimAngle + off;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 8),
                  y: e.y + Math.sin(ang) * (e.r + 8),
                  vx: Math.cos(ang) * boltSpd,
                  vy: Math.sin(ang) * boltSpd,
                  r: 7.5,
                  fromPlayer: false,
                  damage: Math.round((18 + tierDmg) * dmgMult),
                  life: 3.4,
                  color: tierIdx >= 2 || lvl >= 20 ? '#F43F5E' : '#A855F7',
                });
              }
              // Central plasma cannon orb
              this.pushProjectile({
                x: e.x + Math.cos(e.aimAngle) * (e.r + 10),
                y: e.y + Math.sin(e.aimAngle) * (e.r + 10),
                vx: Math.cos(e.aimAngle) * (boltSpd * 0.96),
                vy: Math.sin(e.aimAngle) * (boltSpd * 0.96),
                r: 10,
                fromPlayer: false,
                damage: Math.round((24 + tierDmg) * dmgMult),
                life: 3.5,
                color: '#38BDF8',
              });
            }
            e.squashX = 1.28;
            e.squashY = 0.76;
            e.state = 'recover';
            e.stateTimer = 0.2;
            e.attackCooldown = 0.98;
          }
        } else {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'titan') {
        const tierDmg = Math.min(24, Math.floor(Math.sqrt(Math.max(0, lvl - 1)) * 1.55));
        const turnRate = 3.0 + Math.min(1.8, lvl * 0.04) + tierIdx * 0.55;
        const turnDiff = this.normalizeAngle(angleToPlayer - e.aimAngle);
        e.aimAngle = this.normalizeAngle(
          e.aimAngle + Math.sign(turnDiff) * Math.min(Math.abs(turnDiff), turnRate * effDt)
        );

        if (e.state === 'chase') {
          const desiredVx = Math.cos(e.aimAngle) * effSpeed;
          const desiredVy = Math.sin(e.aimAngle) * effSpeed;
          e.vx += (desiredVx - e.vx) * (1 - Math.exp(-5.8 * dt));
          e.vy += (desiredVy - e.vy) * (1 - Math.exp(-5.8 * dt));

          if (dist < 445 + Math.min(90, lvl * 2 + tierIdx * 18) && e.attackCooldown <= 0) {
            e.attackPattern = (e.attackPattern + 1) % 2;
            e.state = 'telegraph';
            e.stateTimer = Math.max(0.26, 0.54 / Math.sqrt(fireRateMult));
            e.vx *= 0.16;
            e.vy *= 0.16;
          }
        } else if (e.state === 'telegraph') {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-9 * dt);
          e.vy *= Math.exp(-9 * dt);
          if (e.stateTimer <= 0) {
            if (e.attackPattern === 0) {
              // Armored Titan Heavy Charge + Escalating Shock-Fan Volley (active from Lv 2+!)
              e.state = 'attack';
              e.stateTimer = 0.36;
              const rushSpd = 555 * lungeBoost * slowMult * buffMult;
              e.vx = Math.cos(e.aimAngle) * rushSpd;
              e.vy = Math.sin(e.aimAngle) * rushSpd;
              e.squashX = 1.28;
              e.squashY = 0.78;
              if (lvl >= 2 || tierIdx >= 1) {
                const shockOffsets =
                  lvl >= 20 || densityBonus >= 3
                    ? [-0.36, -0.18, 0, 0.18, 0.36]
                    : [-0.2, 0, 0.2];
                for (const off of shockOffsets) {
                  const ang = e.aimAngle + off;
                  this.pushProjectile({
                    x: e.x + Math.cos(ang) * (e.r + 8),
                    y: e.y + Math.sin(ang) * (e.r + 8),
                    vx: Math.cos(ang) * 425 * bulletSpdMult * slowMult,
                    vy: Math.sin(ang) * 425 * bulletSpdMult * slowMult,
                    r: 7.2,
                    fromPlayer: false,
                    damage: Math.round((19 + tierDmg) * dmgMult),
                    life: 2.6,
                    color: '#FB7185',
                  });
                }
              }
            } else {
              // Titan Radial Shockwave Burst (+ Dual-Ring Offset Burst from Lv 6+)
              const burstCount = Math.min(14, (lvl >= 14 ? 10 : 8) + Math.floor(densityBonus * 1.2));
              const burstSpd = 335 * bulletSpdMult * slowMult;
              for (let k = 0; k < burstCount; k++) {
                const ang = (k / burstCount) * Math.PI * 2 + e.aimAngle;
                this.pushProjectile({
                  x: e.x + Math.cos(ang) * (e.r + 6),
                  y: e.y + Math.sin(ang) * (e.r + 6),
                  vx: Math.cos(ang) * burstSpd,
                  vy: Math.sin(ang) * burstSpd,
                  r: 7.8,
                  fromPlayer: false,
                  damage: Math.round((21 + tierDmg) * dmgMult),
                  life: 2.8,
                  color: k % 2 === 0 ? (tierIdx >= 2 ? '#FB7185' : '#22D3EE') : '#F59E0B',
                });
              }
              if (lvl >= 6 || tierIdx >= 1) {
                const innerCount = Math.min(8, Math.max(5, Math.floor(burstCount * 0.55)));
                const innerSpd = burstSpd * 0.72;
                for (let k = 0; k < innerCount; k++) {
                  const ang = ((k + 0.5) / innerCount) * Math.PI * 2 + e.aimAngle;
                  this.pushProjectile({
                    x: e.x + Math.cos(ang) * (e.r + 4),
                    y: e.y + Math.sin(ang) * (e.r + 4),
                    vx: Math.cos(ang) * innerSpd,
                    vy: Math.sin(ang) * innerSpd,
                    r: 6.5,
                    fromPlayer: false,
                    damage: Math.round((18 + tierDmg) * dmgMult),
                    life: 3.0,
                    color: '#F59E0B',
                  });
                }
              }
              this.spawnParticle({
                x: e.x,
                y: e.y,
                vx: 0,
                vy: 0,
                size: e.r * 1.95,
                maxLife: 0.3,
                color: tierIdx >= 2 ? '#FB7185' : '#22D3EE',
                alpha: 0.58,
                kind: 'ring',
              });
              this.shakeMag = Math.max(this.shakeMag, 5.5);
              e.state = 'recover';
              e.stateTimer = 0.32;
              e.attackCooldown = 1.46;
            }
          }
        } else if (e.state === 'attack') {
          e.stateTimer -= effDt;
          if (e.stateTimer <= 0) {
            e.state = 'recover';
            e.stateTimer = 0.28;
            e.attackCooldown = 1.3;
          }
        } else {
          e.stateTimer -= effDt;
          e.vx *= Math.exp(-8 * dt);
          e.vy *= Math.exp(-8 * dt);
          if (e.stateTimer <= 0) e.state = 'chase';
        }
      } else if (e.kind === 'boss') {
        this.updateBossBehavior(e, effDt, dist, angleToPlayer, slowMult, buffMult);
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Soft separation between enemies so small swarmers flank cleanly around towering Giants & Bosses
      for (const other of this.enemies) {
        if (other.id === e.id) continue;
        const sdx = e.x - other.x;
        const sdy = e.y - other.y;
        const sdist = Math.hypot(sdx, sdy);
        const minSep = (e.r + other.r) * 0.88;
        if (sdist < minSep && sdist > 0.001) {
          const overlap = (minSep - sdist) * 0.35;
          const weight = other.r > e.r ? 0.78 : e.r > other.r ? 0.22 : 0.5;
          e.x += (sdx / sdist) * overlap * weight;
          e.y += (sdy / sdist) * overlap * weight;
        }
      }

      // Clamp to arena with size-aware margin so huge colossi stay fully inside bounds
      const wallMargin = Math.max(80, e.r + 14);
      e.x = Math.max(wallMargin, Math.min(ARENA_W - wallMargin, e.x));
      e.y = Math.max(wallMargin, Math.min(ARENA_H - wallMargin, e.y));

      // Pillar collisions with tangential steer slide so huge Giants/Titans never get stuck on cover
      for (const pil of this.pillars) {
        const pdx = e.x - pil.x;
        const pdy = e.y - pil.y;
        const pdist = Math.hypot(pdx, pdy);
        const minDist = e.r + pil.r;
        if (pdist < minDist && pdist > 0.001) {
          const nx = pdx / pdist;
          const ny = pdy / pdist;
          const push = minDist - pdist;
          e.x += nx * push;
          e.y += ny * push;
          if (e.r >= 40) {
            // Slide along pillar tangent toward player side so colossi glide cleanly around obstacles
            const tx1 = -ny;
            const ty1 = nx;
            const dot = (p.x - e.x) * tx1 + (p.y - e.y) * ty1;
            const sign = dot >= 0 ? 1 : -1;
            e.x += tx1 * sign * Math.min(8, push * 0.65);
            e.y += ty1 * sign * Math.min(8, push * 0.65);
          }
        }
      }

      // Final wall clamp after pillar resolution so colossi are never pushed outside arena bounds
      e.x = Math.max(wallMargin, Math.min(ARENA_W - wallMargin, e.x));
      e.y = Math.max(wallMargin, Math.min(ARENA_H - wallMargin, e.y));

      // Contact damage to player (fair hitbox scaling cleanly for medium bodies)
      const cDist = Math.hypot(p.x - e.x, p.y - e.y);
      const contactPad = p.r >= 32 ? 12 : p.r >= 22 ? 7 : 3;
      if (cDist < p.r + e.r - contactPad) {
        const baseContactDmg =
          e.kind === 'boss'
            ? 22
            : e.kind === 'titan'
            ? 21
            : e.kind === 'brute' || e.kind === 'giant_shooter'
            ? 18
            : 14;
        this.hurtPlayer(Math.round(baseContactDmg * dmgMult), Math.atan2(p.y - e.y, p.x - e.x));
      }
    }
  }

  private updateBossBehavior(
    boss: Enemy,
    dt: number,
    dist: number,
    angleToPlayer: number,
    slowMult: number,
    buffMult: number
  ): void {
    if (boss.kind !== 'boss' || !this.currentLevelConfig.isBossLevel || boss.hp <= 0) {
      return;
    }
    const tierIdx = this.currentLevelConfig.dangerTier - 1;
    const bossTier = Math.max(0, Math.floor(this.level / 10) - 1);
    const arch = boss.bossArchetype ?? getBossArchetypeForLevel(this.level);
    const dmgMult = this.currentLevelConfig.enemyDamageMult;
    const bulletSpdMult = this.currentLevelConfig.bulletSpeedMult;
    const densityBonus = this.currentLevelConfig.bulletDensityBonus;
    const tierCooldownScale = 1 / (1.16 + Math.min(0.48, bossTier * 0.1) + Math.min(0.55, tierIdx * 0.16));
    const phaseMult = (boss.phase === 3 ? 0.56 : boss.phase === 2 ? 0.7 : 0.9) * tierCooldownScale;
    const p = this.player;
    const primaryStyle = arch.projectileStyle;
    const secondaryStyle = arch.secondaryStyle;
    const isBombShot = Boolean(arch.usesBombs);
    const bounceCount = arch.acidBounce ? 2 : 0;

    if (boss.state === 'chase') {
      boss.aimAngle = angleToPlayer;
      const spdMult = boss.phase === 3 ? 1.46 : boss.phase === 2 ? 1.26 : 1.05;
      const spd = boss.speed * spdMult * slowMult * buffMult;
      boss.vx += (Math.cos(angleToPlayer) * spd - boss.vx) * (1 - Math.exp(-5.8 * dt));
      boss.vy += (Math.sin(angleToPlayer) * spd - boss.vy) * (1 - Math.exp(-5.8 * dt));

      if (boss.attackCooldown <= 0) {
        const patternCount =
          this.currentLevelConfig.isMilestone50 ||
          this.currentLevelConfig.isMilestone100 ||
          boss.phase >= 2 ||
          bossTier >= 1 ||
          tierIdx >= 1
            ? 6
            : 5;
        boss.attackPattern = (boss.attackPattern + 1) % patternCount;
        boss.state = 'telegraph';
        boss.aimAngle = angleToPlayer;
        boss.vx *= 0.14;
        boss.vy *= 0.14;
        soundEngine.playBossTelegraph();

        if (boss.attackPattern === 0) {
          boss.stateTimer = (arch.shadowClones || arch.sawWeave ? 0.42 : 0.5) * phaseMult;
        } else if (boss.attackPattern === 1) {
          boss.stateTimer = 0.56 * phaseMult;
        } else if (boss.attackPattern === 2) {
          boss.stateTimer = (arch.laserMaster ? 0.38 : 0.46) * phaseMult;
        } else if (boss.attackPattern === 3) {
          boss.stateTimer = 0.48 * phaseMult;
        } else if (boss.attackPattern === 4) {
          boss.stateTimer = 0.56 * phaseMult;
        } else {
          boss.stateTimer = 0.52 * phaseMult;
        }
      }
    } else if (boss.state === 'telegraph') {
      boss.stateTimer -= dt;
      boss.vx *= Math.exp(-10 * dt);
      boss.vy *= Math.exp(-10 * dt);
      if (boss.attackPattern === 3) {
        const leadT = Math.min(0.68, dist / 420);
        boss.aimAngle = Math.atan2(p.y + p.vy * leadT - boss.y, p.x + p.vx * leadT - boss.x);
      } else if (boss.attackPattern !== 0) {
        boss.aimAngle = angleToPlayer;
      }

      if (boss.stateTimer <= 0) {
        if (boss.attackPattern === 0) {
          // Dash + Trait Counter-Volley (Shadow Clones, Cyber Twin Laser, or Bomb Dash!)
          boss.state = 'attack';
          boss.stateTimer = arch.shadowClones ? 0.28 : 0.36;
          const lungeBoost =
            (arch.shadowClones || arch.sawWeave ? 1.18 : 1) +
            Math.min(0.24, bossTier * 0.05) +
            Math.min(0.3, tierIdx * 0.09);
          const lungeSpd = (boss.phase === 3 ? 810 : boss.phase === 2 ? 745 : 660) * lungeBoost * slowMult;
          boss.vx = Math.cos(boss.aimAngle) * lungeSpd;
          boss.vy = Math.sin(boss.aimAngle) * lungeSpd;
          boss.squashX = 1.34;
          boss.squashY = 0.72;
          this.shakeMag = Math.max(this.shakeMag, 5.5);

          for (const off of [-0.24, 0, 0.24]) {
            const ang = boss.aimAngle + off;
            this.pushProjectile({
              x: boss.x + Math.cos(ang) * (boss.r + 8),
              y: boss.y + Math.sin(ang) * (boss.r + 8),
              vx: Math.cos(ang) * 435 * bulletSpdMult * slowMult,
              vy: Math.sin(ang) * 435 * bulletSpdMult * slowMult,
              r: isBombShot && off === 0 ? 11.2 : 7.2,
              fromPlayer: false,
              damage: Math.round(16 * dmgMult),
              life: 2.8,
              color: off === 0 ? arch.projectileColor : arch.secondaryColor,
              visualStyle: off === 0 ? primaryStyle : secondaryStyle,
              isBomb: isBombShot && off === 0,
              isLargeBomb: isBombShot && off === 0,
              splashRadius: isBombShot && off === 0 ? 58 : undefined,
              bouncesLeft: bounceCount,
              vortexSpin: arch.vortexCurve ? (off >= 0 ? 0.85 : -0.85) : undefined,
              waveAmp: arch.sawWeave ? 115 : undefined,
              waveFreq: arch.sawWeave ? 7.5 : undefined,
            });
          }

          if (arch.laserMaster) {
            this.bossLasers.push({
              x: boss.x,
              y: boss.y,
              angle: boss.aimAngle - 0.35,
              angVel: 0.92,
              length: 1260,
              width: 16,
              telegraph: 0.42,
              maxTelegraph: 0.42,
              active: 0.56,
              maxActive: 0.56,
              color: arch.laserColor,
              damageCooldown: 0,
            });
          }
        } else if (boss.attackPattern === 1) {
          // Pattern 1: Signature Radial Nova (Frost Nova / Inferno Bombs / Acid Ring / Plasma Ring)
          const bonusBolts =
            (this.currentLevelConfig.isMilestone100 ? 4 : this.currentLevelConfig.isMilestone50 ? 2 : 0) +
            Math.min(4, bossTier) +
            Math.min(3, Math.floor(densityBonus / 2));
          const count = Math.min(20, (boss.phase === 3 ? 14 : boss.phase === 2 ? 12 : 10) + bonusBolts);
          const ringSpd = (boss.phase === 3 ? 375 : 338) * bulletSpdMult * slowMult;
          for (let k = 0; k < count; k++) {
            const ang = (k / count) * Math.PI * 2 + this.timeElapsed * 0.55;
            const bombHere = isBombShot && k % 2 === 0;
            this.pushProjectile({
              x: boss.x + Math.cos(ang) * (boss.r + 6),
              y: boss.y + Math.sin(ang) * (boss.r + 6),
              vx: Math.cos(ang) * ringSpd,
              vy: Math.sin(ang) * ringSpd,
              r: bombHere ? 11.4 : 7.6,
              fromPlayer: false,
              damage: Math.round((bombHere ? 20 : 17) * dmgMult),
              life: 3.4,
              color: bombHere ? arch.projectileColor : arch.secondaryColor,
              visualStyle: bombHere ? primaryStyle : secondaryStyle,
              isBomb: bombHere,
              isLargeBomb: bombHere,
              splashRadius: bombHere ? 62 : undefined,
              bouncesLeft: arch.acidBounce && k % 3 === 0 ? 1 : 0,
              vortexSpin: arch.vortexCurve ? 1.15 : undefined,
            });
          }
          if (bossTier >= 1 || boss.phase >= 2 || arch.frostChill) {
            const innerCount = Math.min(10, Math.max(6, Math.floor(count * 0.55)));
            const innerSpd = ringSpd * 0.74;
            for (let k = 0; k < innerCount; k++) {
              const ang = ((k + 0.5) / innerCount) * Math.PI * 2 - this.timeElapsed * 0.45;
              this.pushProjectile({
                x: boss.x + Math.cos(ang) * (boss.r + 4),
                y: boss.y + Math.sin(ang) * (boss.r + 4),
                vx: Math.cos(ang) * innerSpd,
                vy: Math.sin(ang) * innerSpd,
                r: 6.8,
                fromPlayer: false,
                damage: Math.round(15 * dmgMult),
                life: 3.5,
                color: arch.secondaryColor,
                visualStyle: secondaryStyle,
                vortexSpin: arch.vortexCurve ? -1.1 : undefined,
              });
            }
          }
          if (arch.lightningStrikes) {
            for (let s = 0; s < 2; s++) {
              const hx = Math.max(160, Math.min(ARENA_W - 160, p.x + (s === 0 ? 0 : (Math.random() - 0.5) * 240)));
              const hy = Math.max(150, Math.min(ARENA_H - 150, p.y + (s === 0 ? 0 : (Math.random() - 0.5) * 200)));
              this.hazards.push({
                kind: 'lightning',
                x: hx,
                y: hy,
                r: 66,
                telegraph: 0.92,
                maxTelegraph: 0.92,
                active: 0.25,
              });
            }
          }
          this.spawnParticle({
            x: boss.x,
            y: boss.y,
            vx: 0,
            vy: 0,
            size: 145,
            maxLife: 0.3,
            color: arch.accentColor,
            alpha: 0.65,
            kind: 'ring',
          });
          this.shakeMag = Math.max(this.shakeMag, 6.5);
          boss.state = 'recover';
          boss.stateTimer = 0.32;
          boss.attackCooldown = 1.28 * phaseMult;
        } else if (boss.attackPattern === 2) {
          // Pattern 2: Sweeping Laser Beams (Cyber Twin-Laser & Eclipse get boosted multi-beam sweeps)
          const extraLaser = arch.laserMaster ? 1 : 0;
          const beamCount = Math.min(
            4,
            (boss.phase === 3
              ? tierIdx >= 1 || bossTier >= 3
                ? 4
                : 3
              : boss.phase === 2 || bossTier >= 1 || this.currentLevelConfig.isMilestone50 || tierIdx >= 2
              ? 2
              : 1) + extraLaser
          );
          for (let b = 0; b < beamCount; b++) {
            const offset =
              beamCount === 4
                ? (b - 1.5) * 0.58
                : beamCount === 3
                ? (b - 1) * 0.72
                : beamCount === 2
                ? b === 0
                  ? -0.45
                  : 0.45
                : -0.28;
            const sweepDir = b % 2 === 0 ? 1 : -1;
            this.bossLasers.push({
              x: boss.x,
              y: boss.y,
              angle: angleToPlayer + offset,
              angVel:
                sweepDir *
                (boss.phase === 3 ? 1.08 : boss.phase === 2 ? 0.94 : 0.74) *
                (arch.laserMaster ? 1.15 : 1) *
                (1 + Math.min(0.18, bossTier * 0.04) + Math.min(0.3, tierIdx * 0.09)),
              length: 1320,
              width: boss.phase === 3 ? 21 : boss.phase === 2 ? 19 : 16,
              telegraph: Math.max(0.42, 0.7 - bossTier * 0.04 - tierIdx * 0.05),
              maxTelegraph: Math.max(0.42, 0.7 - bossTier * 0.04 - tierIdx * 0.05),
              active: 0.66,
              maxActive: 0.66,
              color: arch.laserColor,
              damageCooldown: 0,
            });
          }
          this.addFloatingText(
            boss.x,
            boss.y - 52,
            t(this.lang, 'laserBeam'),
            arch.accentColor,
            1.18
          );
          boss.state = 'recover';
          boss.stateTimer = 0.74;
          boss.attackCooldown = 1.42 * phaseMult;
        } else if (boss.attackPattern === 3) {
          // Pattern 3: Aimed Signature Barrage (Fire Bombs, Rail Bolts, Plasma Spread + Big Bomb, Acid Bounce, Saw Blades)
          const shots = Math.min(
            9,
            (boss.phase === 3 ? 7 : boss.phase === 2 ? 5 : 4) +
              (arch.plasmaShieldRegen ? 2 : 0) +
              Math.min(2, bossTier + Math.floor(densityBonus / 3))
          );
          const spread = arch.plasmaShieldRegen ? 0.145 : 0.165;
          const centerIdx = Math.floor((shots - 1) / 2);
          for (let s = 0; s < shots; s++) {
            const offset = (s - (shots - 1) / 2) * spread;
            const ang = boss.aimAngle + offset;
            const isCenterHeavy = (arch.usesBombs || arch.plasmaShieldRegen) && s === centerIdx;
            this.pushProjectile({
              x: boss.x + Math.cos(ang) * (boss.r + 8),
              y: boss.y + Math.sin(ang) * (boss.r + 8),
              vx: Math.cos(ang) * (arch.laserMaster ? 545 : 465) * bulletSpdMult * slowMult,
              vy: Math.sin(ang) * (arch.laserMaster ? 545 : 465) * bulletSpdMult * slowMult,
              r: isCenterHeavy ? 13 : isBombShot ? 10 : 7.4,
              fromPlayer: false,
              damage: Math.round((isCenterHeavy ? 22 : 17) * dmgMult),
              life: 3.2,
              color: isCenterHeavy ? arch.projectileColor : arch.secondaryColor,
              visualStyle: isCenterHeavy || isBombShot ? primaryStyle : secondaryStyle,
              isBomb: isCenterHeavy || isBombShot,
              isLargeBomb: isCenterHeavy,
              splashRadius: isCenterHeavy ? 72 : isBombShot ? 52 : undefined,
              bouncesLeft: bounceCount,
              waveAmp: arch.sawWeave ? 110 : undefined,
              waveFreq: arch.sawWeave ? 8 : undefined,
            });
          }
          if (bossTier >= 1 || boss.phase >= 2) {
            const innerShots = Math.min(5, Math.max(3, Math.floor(shots * 0.55)));
            for (let s = 0; s < innerShots; s++) {
              const offset = (s - (innerShots - 1) / 2) * (spread * 1.18);
              const ang = boss.aimAngle + offset;
              this.pushProjectile({
                x: boss.x + Math.cos(ang) * (boss.r + 8),
                y: boss.y + Math.sin(ang) * (boss.r + 8),
                vx: Math.cos(ang) * 525 * bulletSpdMult * slowMult,
                vy: Math.sin(ang) * 525 * bulletSpdMult * slowMult,
                r: 6.6,
                fromPlayer: false,
                damage: Math.round(16 * dmgMult),
                life: 3.1,
                color: arch.projectileColor,
                visualStyle: secondaryStyle,
              });
            }
          }
          boss.state = 'recover';
          boss.stateTimer = 0.3;
          boss.attackCooldown = 1.2 * phaseMult;
        } else if (boss.attackPattern === 4) {
          // Pattern 4: Archetype Special + Summon (Plasma Shield Regen, Acid Mist Pool, Lightning Field, or Shadow Clones)
          if (arch.plasmaShieldRegen && boss.maxShieldHp > 0 && boss.shieldHp < boss.maxShieldHp * 0.6) {
            boss.shieldHp = Math.min(boss.maxShieldHp, boss.shieldHp + Math.round(boss.maxShieldHp * 0.4));
            this.spawnParticle({
              x: boss.x,
              y: boss.y,
              vx: 0,
              vy: 0,
              size: boss.r * 1.9,
              maxLife: 0.34,
              color: '#38BDF8',
              alpha: 0.72,
              kind: 'ring',
            });
          }
          if (arch.acidBounce) {
            this.hazards.push({
              kind: 'mist',
              x: Math.max(170, Math.min(ARENA_W - 170, p.x + (Math.random() - 0.5) * 140)),
              y: Math.max(160, Math.min(ARENA_H - 160, p.y + (Math.random() - 0.5) * 140)),
              r: 76,
              telegraph: 0.9,
              maxTelegraph: 0.9,
              active: 4.0,
            });
          }
          if (arch.lightningStrikes) {
            for (let s = 0; s < 3; s++) {
              this.hazards.push({
                kind: 'lightning',
                x: Math.max(170, Math.min(ARENA_W - 170, p.x + (Math.random() - 0.5) * 320)),
                y: Math.max(160, Math.min(ARENA_H - 160, p.y + (Math.random() - 0.5) * 260)),
                r: 64,
                telegraph: 0.88 + s * 0.18,
                maxTelegraph: 0.88 + s * 0.18,
                active: 0.25,
              });
            }
          }

          const maxBossAdds = Math.min(7, (arch.shadowClones ? 5 : 4) + Math.min(2, bossTier) + (tierIdx >= 1 ? 1 : 0));
          if (this.enemies.length < maxBossAdds) {
            const summonPool: EnemyKind[] = arch.shadowClones
              ? ['stalker', 'wisp', 'splitter']
              : [arch.guardKinds[1], 'stalker', 'predictor', 'healer'];
            const k1 = summonPool[Math.floor(Math.random() * summonPool.length)];
            const k2 = summonPool[Math.floor(Math.random() * summonPool.length)];
            this.spawnEnemy(k1, boss.x - 115, boss.y - 85);
            this.spawnEnemy(k2, boss.x + 115, boss.y + 85);
            this.addFloatingText(
              boss.x,
              boss.y - 48,
              t(this.lang, 'summoning'),
              arch.accentColor,
              1.15
            );
          } else {
            const burstN = Math.min(12, 8 + Math.min(4, bossTier + Math.floor(densityBonus / 2)));
            for (let k = 0; k < burstN; k++) {
              const ang = (k / burstN) * Math.PI * 2 + 0.3;
              this.pushProjectile({
                x: boss.x + Math.cos(ang) * (boss.r + 6),
                y: boss.y + Math.sin(ang) * (boss.r + 6),
                vx: Math.cos(ang) * 365 * bulletSpdMult * slowMult,
                vy: Math.sin(ang) * 365 * bulletSpdMult * slowMult,
                r: isBombShot ? 9.8 : 7,
                fromPlayer: false,
                damage: Math.round(16 * dmgMult),
                life: 3.1,
                color: arch.projectileColor,
                visualStyle: primaryStyle,
                isBomb: isBombShot,
                splashRadius: isBombShot ? 50 : undefined,
              });
            }
          }
          boss.state = 'recover';
          boss.stateTimer = 0.36;
          boss.attackCooldown = 1.38 * phaseMult;
        } else {
          // Pattern 5: Double-Ring Vortex / Spiral Bullet-Hell
          const arms = Math.min(12, (this.currentLevelConfig.isMilestone100 ? 10 : 8) + Math.min(4, bossTier + Math.floor(densityBonus / 2)));
          for (let ring = 0; ring < 2; ring++) {
            const speed = (ring === 0 ? 385 : 290) * bulletSpdMult * slowMult;
            const twist = ring * 0.32 + this.timeElapsed * 0.9;
            for (let k = 0; k < arms; k++) {
              const ang = (k / arms) * Math.PI * 2 + twist;
              this.pushProjectile({
                x: boss.x + Math.cos(ang) * (boss.r + 8),
                y: boss.y + Math.sin(ang) * (boss.r + 8),
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                r: ring === 0 && isBombShot ? 10.4 : 7.0,
                fromPlayer: false,
                damage: Math.round(17 * dmgMult),
                life: 3.3,
                color: ring === 0 ? arch.projectileColor : arch.secondaryColor,
                visualStyle: ring === 0 ? primaryStyle : secondaryStyle,
                isBomb: ring === 0 && isBombShot,
                isLargeBomb: ring === 0 && isBombShot,
                splashRadius: ring === 0 && isBombShot ? 54 : undefined,
                vortexSpin: arch.vortexCurve ? (ring === 0 ? 1.35 : -1.25) : undefined,
                waveAmp: arch.sawWeave ? 95 : undefined,
                waveFreq: arch.sawWeave ? 7 : undefined,
              });
            }
          }
          this.shakeMag = Math.max(this.shakeMag, 7);
          boss.state = 'recover';
          boss.stateTimer = 0.36;
          boss.attackCooldown = 1.34 * phaseMult;
        }
      }
    } else if (boss.state === 'attack') {
      boss.stateTimer -= dt;
      if (Math.random() < 0.65) {
        this.spawnParticle({
          x: boss.x,
          y: boss.y,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 60,
          size: arch.shadowClones ? boss.r * 0.72 : 6.5,
          maxLife: 0.24,
          color: arch.accentColor,
          alpha: 0.7,
          kind: arch.shadowClones ? 'afterimage' : 'spark',
        });
      }
      if (boss.stateTimer <= 0) {
        // Boss Slam Shockwave volley at end of Dash
        const slamShots = Math.min(7, (boss.phase >= 3 ? 5 : boss.phase >= 2 ? 4 : 3) + (bossTier >= 1 ? 1 : 0));
        const slamSpread = 0.22;
        for (let s = 0; s < slamShots; s++) {
          const ang = boss.aimAngle + (s - (slamShots - 1) / 2) * slamSpread;
          this.pushProjectile({
            x: boss.x + Math.cos(ang) * (boss.r + 6),
            y: boss.y + Math.sin(ang) * (boss.r + 6),
            vx: Math.cos(ang) * 365 * bulletSpdMult * slowMult,
            vy: Math.sin(ang) * 365 * bulletSpdMult * slowMult,
            r: isBombShot ? 10.6 : 7.4,
            fromPlayer: false,
            damage: Math.round(16 * dmgMult),
            life: 2.6,
            color: arch.projectileColor,
            visualStyle: primaryStyle,
            isBomb: isBombShot,
            splashRadius: isBombShot ? 52 : undefined,
            bouncesLeft: bounceCount,
          });
        }
        this.spawnParticle({
          x: boss.x,
          y: boss.y,
          vx: 0,
          vy: 0,
          size: boss.r * 1.75,
          maxLife: 0.26,
          color: arch.accentColor,
          alpha: 0.6,
          kind: 'ring',
        });
        boss.state = 'recover';
        boss.stateTimer = 0.32;
        boss.attackCooldown = (dist < 180 ? 1.02 : 1.28) * phaseMult;
      }
    } else {
      boss.stateTimer -= dt;
      boss.vx *= Math.exp(-8 * dt);
      boss.vy *= Math.exp(-8 * dt);
      if (boss.stateTimer <= 0) boss.state = 'chase';
    }
  }

  private updateBossLasers(dt: number): void {
    const p = this.player;
    const slowMult = p.slowTimer > 0 ? 0.5 : 1.0;

    for (let i = this.bossLasers.length - 1; i >= 0; i--) {
      const lz = this.bossLasers[i];
      if (lz.telegraph > 0) {
        lz.telegraph -= dt;
        if (lz.telegraph <= 0) {
          if (this.mode === 'SOLO' && this.currentLevelConfig.isBossLevel) {
            const bossArch = getBossArchetypeForLevel(this.level);
            soundEngine.playBossLaserAlarm(bossArch.index);
          } else {
            soundEngine.playLaserBeam();
          }
          this.shakeMag = Math.max(this.shakeMag, 10);
          this.burstSparks(lz.x, lz.y, lz.color, 12);
        }
      } else {
        lz.active -= dt;
        lz.angle += lz.angVel * dt * slowMult;
        lz.damageCooldown = Math.max(0, lz.damageCooldown - dt);

        if (lz.damageCooldown <= 0 && p.invulnTimer <= 0) {
          const ex = lz.x + Math.cos(lz.angle) * lz.length;
          const ey = lz.y + Math.sin(lz.angle) * lz.length;
          const dist = this.pointToSegmentDist(p.x, p.y, lz.x, lz.y, ex, ey);
          if (dist <= lz.width * 0.5 + p.r - 3) {
            lz.damageCooldown = 0.35;
            this.hurtPlayer(Math.round(20 * this.currentLevelConfig.enemyDamageMult), lz.angle + Math.PI * 0.5);
          }
        }

        if (lz.active <= 0) {
          const last = this.bossLasers.length - 1;
          if (i !== last) this.bossLasers[i] = this.bossLasers[last];
          this.bossLasers.pop();
        }
      }
    }
  }

  private pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  private onEnemyDefeated(e: Enemy): void {
    this.totalEnemiesDefeated++;
    this.callbacks.onAchievementEvent?.({ type: 'enemy_defeated', kind: e.kind });
    const isLarge = this.isLargeEnemyKind(e.kind);
    // Fast kill combo bonus: reinforces combo momentum, speed boost, and score multiplier
    this.combo += e.kind === 'boss' ? 5 : isLarge ? 2 : 1;
    this.comboTimer = 1;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.comboPopScale = Math.min(1.28, 1.12 + Math.min(this.combo, 20) * 0.008);
    if (this.combo >= 5) {
      this.callbacks.onAchievementEvent?.({ type: 'combo', combo: this.combo });
    }

    const comboMult = 1 + Math.min(3.0, this.combo * 0.12);
    const levelRewardBonus = Math.min(450, this.level * 12) + (this.currentLevelConfig.dangerTier - 1) * 180;
    const baseReward =
      e.kind === 'boss'
        ? 4200 + Math.min(24000, this.level * 220) + (this.currentLevelConfig.dangerTier - 1) * 2000
        : e.kind === 'titan'
        ? 580 + levelRewardBonus
        : e.kind === 'brute' || e.kind === 'giant_shooter'
        ? 440 + Math.round(levelRewardBonus * 0.75)
        : e.kind === 'shielded' || e.kind === 'healer'
        ? 185 + Math.round(levelRewardBonus * 0.3)
        : e.kind === 'predictor' || e.kind === 'spitter'
        ? 155 + Math.round(levelRewardBonus * 0.25)
        : 95 + Math.round(levelRewardBonus * 0.15);
    this.score += Math.round(baseReward * comboMult);

    const explosionColor =
      e.kind === 'boss'
        ? e.bossArchetype?.accentColor ?? '#FDE68A'
        : e.kind === 'brute'
        ? '#F97316'
        : e.kind === 'giant_shooter'
        ? '#A855F7'
        : e.kind === 'titan'
        ? '#22D3EE'
        : e.kind === 'splitter'
        ? '#FB923C'
        : '#A855F7';

    this.burstSparks(e.x, e.y, explosionColor, e.kind === 'boss' ? 18 : isLarge ? 14 : 10);
    this.spawnParticle({
      x: e.x,
      y: e.y,
      vx: 0,
      vy: 0,
      size: e.r * (isLarge ? 1.95 : 1.75),
      maxLife: isLarge ? 0.32 : 0.26,
      color: explosionColor,
      alpha: 0.65,
      kind: 'ring',
    });

    if (isLarge) {
      soundEngine.playShockwave();
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.04);
      this.shakeMag = Math.max(this.shakeMag, 8);
      this.spawnParticle({
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        size: e.r * 2.35,
        maxLife: 0.36,
        color: '#FEF08A',
        alpha: 0.5,
        kind: 'ring',
      });
      this.addFloatingText(
        e.x,
        e.y - e.r - 14,
        `${t(this.lang, 'giantSurge').toUpperCase()}!`,
        explosionColor,
        1.12
      );
    }

    // Splitter enemy divides into 2-3 fast mini-chasers with an outward burst!
    if (e.kind === 'splitter' && !e.isMiniSplit) {
      soundEngine.playSplitterBurst();
      const splitCount = this.level >= 15 ? 3 : 2;
      for (let s = 0; s < splitCount; s++) {
        const ang = (s / splitCount) * Math.PI * 2 + Math.random() * 0.5;
        this.spawnEnemy('splitter', e.x + Math.cos(ang) * 32, e.y + Math.sin(ang) * 32, true);
        const spawned = this.enemies[this.enemies.length - 1];
        if (spawned) {
          spawned.vx = Math.cos(ang) * 260;
          spawned.vy = Math.sin(ang) * 260;
        }
      }
      this.addFloatingText(
        e.x,
        e.y - 20,
        t(this.lang, 'split'),
        '#FB923C',
        1.05
      );
    }

    // Drop helpful power-ups from defeated enemies (higher chance from Giants & elites)
    const dropChance = isLarge ? 0.48 : e.kind === 'shielded' || e.kind === 'healer' || e.kind === 'splitter' ? 0.38 : 0.26;
    if (e.kind !== 'boss' && !e.isMiniSplit && Math.random() < dropChance) {
      this.spawnRandomPowerUp(e.x, e.y);
    }

    // Drop spirit orbs
    const orbCount = e.kind === 'boss' ? 24 : isLarge ? 6 : e.isMiniSplit ? 1 : 2;
    for (let k = 0; k < orbCount; k++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (isLarge ? 90 : 60) + Math.random() * 100;
      this.spawnOrb(e.x, e.y, Math.cos(ang) * spd, Math.sin(ang) * spd, 14, 10);
    }

    if (e.kind === 'boss') {
      this.hitstopTimer = 0.1;
      this.shakeMag = 24;
      this.bossLasers.length = 0;
      const bossHeal = Math.max(45, Math.round(this.player.maxHp * 0.16));
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + bossHeal);
      this.player.shield = this.player.maxShield;
      this.addSpirit(Math.max(50, Math.round(this.player.maxSpirit * 0.45)));
      this.spawnParticle({
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        size: e.r * 3.8,
        maxLife: 0.56,
        color: '#FACC15',
        alpha: 0.92,
        kind: 'ring',
      });
      this.addFloatingText(
        e.x,
        e.y - e.r - 22,
        t(this.lang, 'bossDefeatedPopup'),
        '#FDE047',
        1.45
      );
      this.callbacks.onAchievementEvent?.({ type: 'boss_defeated', level: this.level });

      if (this.stageVariant === 'group_50') {
        // In 50-Player Hard Arena, continue until all 50 combatants & braziers are cleared
        return;
      }

      while (this.projectiles.length > 0) this.releaseProjectileAt(this.projectiles.length - 1);
      for (let k = this.enemies.length - 1; k >= 0; k--) {
        if (this.enemies[k].id !== e.id) {
          this.releaseEnemyAt(k);
        }
      }
      const durationSeconds = Math.max(1, Math.round(this.timeElapsed - this.levelStartTime));
      const hpLost = Math.round(this.levelHpLost);
      this.callbacks.onAchievementEvent?.({
        type: 'level_cleared',
        level: this.level,
        durationSeconds,
        hpLost,
      });
      this.paused = true;
      this.triggerFireworksCelebration(5.5, 'grand');
      soundEngine.playVictoryFanfare();
      this.emitHudSnapshot();
      this.callbacks.onLevelCleared(this.level + 1);
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    const minX = 40;
    const maxX = ARENA_W - 40;
    const minY = 40;
    const maxY = ARENA_H - 40;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      if (proj.life <= 0) {
        this.releaseProjectileAt(i);
        continue;
      }

      // Spiral vortex angular curvature
      if (proj.vortexSpin && proj.vortexSpin !== 0) {
        const rot = proj.vortexSpin * dt;
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        const nvx = proj.vx * c - proj.vy * s;
        const nvy = proj.vx * s + proj.vy * c;
        proj.vx = nvx;
        proj.vy = nvy;
      }

      // Boomerang curve: fly outward, decelerate near apex, and slice back to shooter
      if (proj.boomerang) {
        proj.boomerangAge = (proj.boomerangAge ?? 0) + dt;
        const turnAt = proj.boomerangDuration ?? 0.38;
        if (!proj.returning && proj.boomerangAge >= turnAt) {
          proj.returning = true;
          proj.hitEnemyIds.length = 0;
        }
        if (proj.returning) {
          const rdx = p.x - proj.x;
          const rdy = p.y - proj.y;
          const rdist = Math.hypot(rdx, rdy);
          if (rdist <= p.r + proj.r + 6) {
            this.releaseProjectileAt(i);
            continue;
          }
          const spd = Math.max(540, Math.hypot(proj.vx, proj.vy));
          const inv = 1 / Math.max(1, rdist);
          proj.vx = proj.vx * 0.8 + rdx * inv * spd * 0.24;
          proj.vy = proj.vy * 0.8 + rdy * inv * spd * 0.24;
        }
      }

      // Guided homing steering toward nearest enemy
      if (proj.fromPlayer && proj.homingRate && proj.homingRate > 0 && this.enemies.length > 0) {
        let bestE: Enemy | null = null;
        let bestD = 460;
        for (const e of this.enemies) {
          if (proj.hitEnemyIds.includes(e.id)) continue;
          const d = Math.hypot(e.x - proj.x, e.y - proj.y);
          if (d < bestD) {
            bestD = d;
            bestE = e;
          }
        }
        if (bestE) {
          const curAng = Math.atan2(proj.vy, proj.vx);
          const spd = Math.hypot(proj.vx, proj.vy);
          const desired = Math.atan2(bestE.y - proj.y, bestE.x - proj.x);
          const diff = this.normalizeAngle(desired - curAng);
          const maxTurn = proj.homingRate * dt;
          const nextAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
          proj.vx = Math.cos(nextAng) * spd;
          proj.vy = Math.sin(nextAng) * spd;
        }
      }

      // Refined sinusoidal snake-wave lateral weave (bounded lateral oscillation for accurate tracking)
      let moveVx = proj.vx;
      let moveVy = proj.vy;
      if (proj.waveAmp && proj.waveFreq) {
        proj.waveAge = (proj.waveAge ?? 0) + dt;
        const spd = Math.hypot(proj.vx, proj.vy) || 1;
        const perpX = -proj.vy / spd;
        const perpY = proj.vx / spd;
        const maxWeave = Math.min(proj.waveAmp, spd * 0.24);
        const latSpeed = Math.cos(proj.waveAge * proj.waveFreq) * maxWeave;
        moveVx += perpX * latSpeed;
        moveVy += perpY * latSpeed;
      }

      proj.x += moveVx * dt;
      proj.y += moveVy * dt;

      // Arena wall check (with optional ricochet bounce)
      let hitWall = false;
      if (proj.x < minX || proj.x > maxX) {
        if (proj.bouncesLeft && proj.bouncesLeft > 0) {
          proj.x = Math.max(minX, Math.min(maxX, proj.x));
          proj.vx = -proj.vx;
          proj.bouncesLeft--;
          this.burstSparks(proj.x, proj.y, proj.color, 3);
        } else {
          hitWall = true;
        }
      }
      if (!hitWall && (proj.y < minY || proj.y > maxY)) {
        if (proj.bouncesLeft && proj.bouncesLeft > 0) {
          proj.y = Math.max(minY, Math.min(maxY, proj.y));
          proj.vy = -proj.vy;
          proj.bouncesLeft--;
          this.burstSparks(proj.x, proj.y, proj.color, 3);
        } else {
          hitWall = true;
        }
      }
      if (hitWall) {
        this.releaseProjectileAt(i);
        continue;
      }

      // Check pillar hit (with optional ricochet bounce)
      let removedByPillar = false;
      for (const pil of this.pillars) {
        const dx = proj.x - pil.x;
        const dy = proj.y - pil.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= pil.r + proj.r) {
          if (proj.bouncesLeft && proj.bouncesLeft > 0 && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const dot = proj.vx * nx + proj.vy * ny;
            proj.vx -= 2 * dot * nx;
            proj.vy -= 2 * dot * ny;
            proj.x = pil.x + nx * (pil.r + proj.r + 2);
            proj.y = pil.y + ny * (pil.r + proj.r + 2);
            proj.bouncesLeft--;
            this.burstSparks(proj.x, proj.y, proj.color, 4);
          } else {
            if (proj.isLargeBomb) {
              this.spawnParticle({
                x: proj.x,
                y: proj.y,
                vx: 0,
                vy: 0,
                size: 26,
                maxLife: 0.14,
                color: proj.color,
                alpha: 0.56,
                kind: 'ring',
              });
            }
            this.burstSparks(proj.x, proj.y, proj.color, proj.isLargeBomb ? 6 : 4);
            this.releaseProjectileAt(i);
            removedByPillar = true;
          }
          break;
        }
      }
      if (removedByPillar) continue;

      if (proj.fromPlayer) {
        let consumed = false;
        for (const e of this.enemies) {
          if (proj.hitEnemyIds.includes(e.id)) continue;
          if (Math.hypot(proj.x - e.x, proj.y - e.y) <= e.r + proj.r) {
            if (proj.isAuto && (e.kind === 'shielded' || e.kind === 'titan') && e.shieldHp > 0 && !(proj.pierceLeft && proj.pierceLeft > 0)) {
              const incomingFromAngle = Math.atan2(proj.y - e.y, proj.x - e.x);
              const shieldAngleDiff = Math.abs(this.normalizeAngle(incomingFromAngle - e.aimAngle));
              if (shieldAngleDiff < 1.18) {
                const shieldDmgRatio = proj.isLargeBomb ? 1.08 : proj.isBomb ? 0.85 : 0.35;
                const shieldHit = Math.max(2, Math.round(proj.damage * shieldDmgRatio));
                const overflow = Math.max(0, shieldHit - e.shieldHp);
                e.shieldHp = Math.max(0, e.shieldHp - shieldHit);
                this.burstSparks(proj.x, proj.y, proj.isBomb ? proj.color : '#38BDF8', proj.isLargeBomb ? 6 : 4);
                if (proj.isBomb && proj.splashRadius && proj.splashRadius > 0) {
                  this.spawnParticle({
                    x: proj.x,
                    y: proj.y,
                    vx: 0,
                    vy: 0,
                    size: Math.min(44, proj.splashRadius * 0.56),
                    maxLife: 0.14,
                    color: '#38BDF8',
                    alpha: 0.42,
                    kind: 'ring',
                  });
                  const shieldSplashDmg = Math.max(2, Math.round(proj.damage * (proj.isLargeBomb ? 0.56 : 0.42)));
                  for (const other of this.enemies) {
                    if (other.id === e.id || other.hp <= 0) continue;
                    if (Math.hypot(other.x - proj.x, other.y - proj.y) <= proj.splashRadius + other.r) {
                      this.damageEnemy(other, shieldSplashDmg, 0, 0, true, Boolean(proj.isLargeBomb));
                    }
                  }
                }
                if (e.shieldHp <= 0) {
                  this.addFloatingText(e.x, e.y - e.r - 12, t(this.lang, 'broken'), '#7DD3FC', 1.05);
                  if (overflow > 0) {
                    this.damageEnemy(e, overflow, proj.vx * 0.45, proj.vy * 0.45, true, Boolean(proj.isLargeBomb));
                  }
                }
                this.releaseProjectileAt(i);
                consumed = true;
                break;
              }
            }

            const knockMult = proj.isLargeBomb ? 1.18 : proj.isBomb ? 0.88 : proj.splashRadius ? 0.55 : 0.35;
            this.damageEnemy(
              e,
              proj.damage,
              proj.vx * knockMult,
              proj.vy * knockMult,
              Boolean(proj.isAuto),
              Boolean(proj.isLargeBomb)
            );

            // Crisp AoE splash visuals & blast radius (runs once per projectile to keep 60fps smooth under piercing multi-hits)
            if (proj.splashRadius && proj.splashRadius > 0 && !proj.splashTriggered) {
              proj.splashTriggered = true;
              const visualRingR = Math.min(
                proj.isAuto ? (proj.isLargeBomb ? 92 : 60) : (proj.isLargeBomb ? 110 : 72),
                proj.splashRadius * (proj.isAuto ? (proj.isLargeBomb ? 0.68 : 0.55) : 0.76)
              );
              if (!proj.isAuto || proj.isLargeBomb) {
                this.spawnParticle({
                  x: proj.x,
                  y: proj.y,
                  vx: 0,
                  vy: 0,
                  size: visualRingR,
                  maxLife: proj.isAuto ? 0.16 : 0.2,
                  color: proj.color,
                  alpha: proj.isAuto ? (proj.isLargeBomb ? 0.68 : 0.48) : 0.72,
                  kind: 'ring',
                });
                if (proj.isLargeBomb && this.qualityTier !== 'low') {
                  this.spawnParticle({
                    x: proj.x,
                    y: proj.y,
                    vx: 0,
                    vy: 0,
                    size: Math.round(visualRingR * 0.62),
                    maxLife: 0.13,
                    color: '#FEF9C3',
                    alpha: 0.82,
                    kind: 'ring',
                  });
                }
              } else if (proj.isBomb && this.qualityTier !== 'low' && Math.random() < 0.52) {
                this.spawnParticle({
                  x: proj.x,
                  y: proj.y,
                  vx: 0,
                  vy: 0,
                  size: Math.min(46, proj.splashRadius * 0.56),
                  maxLife: 0.12,
                  color: proj.color,
                  alpha: 0.48,
                  kind: 'ring',
                });
              }
              if (proj.isLargeBomb) {
                this.burstSparks(proj.x, proj.y, proj.color, proj.isAuto ? 4 : 6);
              } else if (proj.isBomb && Math.random() < 0.65) {
                this.burstSparks(proj.x, proj.y, proj.color, 3);
              }
              const splashMult = proj.isLargeBomb ? 1.15 : proj.isBomb ? 0.98 : 0.54;
              const splashDmg = Math.max(2, Math.round(proj.damage * splashMult));
              for (const other of this.enemies) {
                if (other.id === e.id || other.hp <= 0) continue;
                const dOther = Math.hypot(other.x - proj.x, other.y - proj.y);
                if (dOther <= proj.splashRadius + other.r) {
                  this.damageEnemy(other, splashDmg, 0, 0, true, Boolean(proj.isLargeBomb));
                }
              }
            }

            // Chain Lightning jumps cleanly to nearby enemies with crisp electric glints
            if (proj.chainLeft && proj.chainLeft > 0) {
              let sourceX = e.x;
              let sourceY = e.y;
              this.chainVisitedIds.length = 0;
              this.chainVisitedIds.push(e.id);
              const arcDmg = Math.max(2, Math.round(proj.damage * 0.6));
              for (let hop = 0; hop < proj.chainLeft; hop++) {
                let nextTarget: Enemy | null = null;
                let nextDist = 210;
                for (const cand of this.enemies) {
                  if (cand.hp <= 0 || this.chainVisitedIds.includes(cand.id)) continue;
                  const dc = Math.hypot(cand.x - sourceX, cand.y - sourceY);
                  if (dc < nextDist) {
                    nextDist = dc;
                    nextTarget = cand;
                  }
                }
                if (!nextTarget) break;
                this.chainVisitedIds.push(nextTarget.id);
                this.damageEnemy(nextTarget, arcDmg, 0, 0, true);
                this.burstSparks(nextTarget.x, nextTarget.y, '#38BDF8', 2);
                sourceX = nextTarget.x;
                sourceY = nextTarget.y;
              }
            }

            if (!proj.isAuto || proj.isBomb) {
              soundEngine.playHit(Boolean(!proj.isAuto || proj.isLargeBomb));
            }

            if (proj.pierceLeft && proj.pierceLeft > 0) {
              proj.pierceLeft--;
              proj.hitEnemyIds.push(e.id);
              this.burstSparks(proj.x, proj.y, proj.color, 4);
            } else if (proj.boomerang && !proj.returning) {
              proj.hitEnemyIds.push(e.id);
            } else {
              this.releaseProjectileAt(i);
              consumed = true;
              break;
            }
          }
        }
        if (consumed) continue;
      } else {
        const hitPad = p.r >= 32 ? 10 : p.r >= 22 ? 5 : 2;
        if (Math.hypot(proj.x - p.x, proj.y - p.y) <= p.r + proj.r - hitPad) {
          if (proj.isBomb && proj.splashRadius && proj.splashRadius > 0) {
            this.spawnParticle({
              x: proj.x,
              y: proj.y,
              vx: 0,
              vy: 0,
              size: Math.min(70, proj.splashRadius * 0.72),
              maxLife: 0.2,
              color: proj.color,
              alpha: 0.6,
              kind: 'ring',
            });
            this.burstSparks(proj.x, proj.y, proj.color, 6);
          }
          if (p.invulnTimer <= 0) {
            this.hurtPlayer(proj.damage, Math.atan2(proj.vy, proj.vx));
            this.releaseProjectileAt(i);
          }
        }
      }
    }
  }

  private hurtPlayer(amount: number, knockAngle: number): void {
    const p = this.player;
    if (p.invulnTimer > 0) return;

    // Active Shield Guard blocks 85% of damage & spares combo/HP
    if (p.guardTimer > 0) {
      const chip = Math.max(0, Math.round(amount * 0.15));
      p.shield = Math.max(0, p.shield - chip);
      p.invulnTimer = 0.3;
      p.vx += Math.cos(knockAngle) * 110;
      p.vy += Math.sin(knockAngle) * 110;
      soundEngine.playShieldBlock();
      this.callbacks.onAchievementEvent?.({ type: 'guard_block' });
      this.burstSparks(p.x, p.y, '#38BDF8', 8);
      this.addFloatingText(p.x, p.y - 28, t(this.lang, 'guarded'), '#7DD3FC', 1.1);
      this.emitHudSnapshot();
      return;
    }

    p.shieldRegenDelay = 5.4;
    const absorbed = Math.min(p.shield, amount);
    p.shield -= absorbed;
    const hpDamage = amount - absorbed;

    if (hpDamage > 0) {
      p.hp = Math.max(0, p.hp - hpDamage);
      this.levelHpLost += hpDamage;
      this.combo = 0;
      this.comboTimer = 0;
    }

    p.invulnTimer = 0.36;
    p.hurtFlash = 0.25;
    p.vx += Math.cos(knockAngle) * 240;
    p.vy += Math.sin(knockAngle) * 240;
    p.squashX = 0.76;
    p.squashY = 1.28;

    this.shakeMag = hpDamage > 0 ? 11 : 6;
    this.hitstopTimer = hpDamage > 0 ? 0.04 : 0.02;
    if (hpDamage > 0) {
      soundEngine.playPlayerHurt();
      this.burstSparks(p.x, p.y, '#EF4444', 10);
      const hpText = `-${td(Math.round(hpDamage), this.lang)}`;
      this.addFloatingText(p.x, p.y - 28, hpText, '#F87171', 1.15);
    } else {
      soundEngine.playShieldBlock();
      this.burstSparks(p.x, p.y, '#38BDF8', 9);
      const absText = `-${td(Math.round(absorbed), this.lang)}`;
      this.addFloatingText(p.x, p.y - 28, absText, '#7DD3FC', 1.05);
    }

    this.emitHudSnapshot();

    if (p.hp <= 0) {
      this.paused = true;
      this.callbacks.onGameOver(this.buildSnapshot());
    }
  }

  private updateOrbs(dt: number): void {
    const p = this.player;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      orb.life -= dt;
      if (orb.life <= 0) {
        this.releaseOrbAt(i);
        continue;
      }

      orb.vx *= Math.exp(-5 * dt);
      orb.vy *= Math.exp(-5 * dt);

      const dx = p.x - orb.x;
      const dy = p.y - orb.y;
      const dist = Math.hypot(dx, dy);

      const magnetActive = p.magnetTimer > 0;
      const magnetRadius = magnetActive ? 1400 : 175;
      if (dist < magnetRadius && dist > 0.1) {
        const pull = magnetActive ? 1050 : (1 - dist / 175) * 520;
        orb.vx += (dx / dist) * pull * dt * 6;
        orb.vy += (dy / dist) * pull * dt * 6;
      }

      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;

      if (dist <= p.r + 14) {
        this.addSpirit(orb.value);
        this.score += 25;
        soundEngine.playOrb(this.combo);
        this.burstSparks(orb.x, orb.y, '#FDE68A', 4);
        this.releaseOrbAt(i);
      }
    }
  }

  private checkWaveAndPortal(dt: number): void {
    if (this.currentLevelConfig.isBossLevel) return;

    const allBraziersLit = this.braziers.every((b) => b.lit);

    const waves = this.currentLevelConfig.waves;
    const totalWaves = waves.length;

    if (this.waveStage < totalWaves && this.enemies.length === 0) {
      // Reward surviving each intense wave with a crisp score bonus + shield top-up
      const waveBonus = 120 + Math.min(1600, this.level * 18) + (this.currentLevelConfig.dangerTier - 1) * 240;
      this.score += waveBonus;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 12);

      const nextWaveIdx = this.waveStage;
      this.waveStage += 1;
      for (const spec of waves[nextWaveIdx] ?? []) {
        this.spawnEnemy(spec.kind, spec.x, spec.y);
      }
      if (this.waveStage === totalWaves || (this.level >= 8 && this.waveStage === 3)) {
        this.spawnRandomPowerUp(
          ARENA_W * 0.5 + (Math.random() - 0.5) * 140,
          ARENA_H * 0.5 + (Math.random() - 0.5) * 140
        );
      }
      const isFinal = this.waveStage === totalWaves;
      if (this.stageVariant === 'group_50') {
        this.waveBannerText = `⚔ ${t(this.lang, 'group50ArenaBadge')} · ${t(this.lang, 'wave')} ${td(this.waveStage, this.lang)}/${td(totalWaves, this.lang)}`;
      } else {
        this.waveBannerText = isFinal
          ? t(this.lang, 'finalWaveBanner', {
              stage: formatNumber(this.level, this.lang),
              wave: td(this.waveStage, this.lang),
              total: td(totalWaves, this.lang),
            })
          : t(this.lang, 'stageWaveBanner', {
              stage: formatNumber(this.level, this.lang),
              wave: td(this.waveStage, this.lang),
              total: td(totalWaves, this.lang),
            });
      }
      this.waveBannerTimer = 1.5;
      this.addFloatingText(
        this.player.x,
        this.player.y - 52,
        `${t(this.lang, 'wave').toUpperCase()} ${td(this.waveStage, this.lang)}/${td(totalWaves, this.lang)}! (+${td(waveBonus, this.lang)})`,
        isFinal ? '#FB923C' : '#FDE047',
        isFinal ? 1.3 : 1.25
      );
      this.emitHudSnapshot();
    }

    if (!this.portalOpen && allBraziersLit && this.waveStage >= totalWaves && this.enemies.length === 0) {
      this.portalOpen = true;
      soundEngine.playPortalOpen();
      this.addFloatingText(
        this.portalPos.x,
        this.portalPos.y - 48,
        t(this.lang, 'portalOpenBanner'),
        '#34D399',
        1.3
      );
    }

    if (this.portalOpen) {
      this.portalPulse += dt * 4;
      const dist = Math.hypot(this.player.x - this.portalPos.x, this.player.y - this.portalPos.y);
      if (dist <= 52) {
        const durationSeconds = Math.max(1, Math.round(this.timeElapsed - this.levelStartTime));
        const hpLost = Math.round(this.levelHpLost);
        this.callbacks.onAchievementEvent?.({
          type: 'level_cleared',
          level: this.level,
          durationSeconds,
          hpLost,
        });
        const milestoneBonus = this.currentLevelConfig.isMilestone5 ? 450 : this.currentLevelConfig.isGiantWave ? 260 : 0;
        this.score +=
          300 +
          Math.min(8000, this.level * 48) +
          milestoneBonus +
          (this.currentLevelConfig.dangerTier - 1) * 650;
        this.paused = true;
        this.triggerFireworksCelebration(5.2, 'grand');
        this.emitHudSnapshot();
        soundEngine.playVictoryFanfare();
        this.callbacks.onLevelCleared(this.level + 1);
      }
    }
  }

  private spawnParticle(opts: Partial<Particle> & { x: number; y: number }): void {
    const cap = this.getEffectiveMaxParticles();
    for (let step = 0; step < cap; step++) {
      const idx = (this.particleCursor + step) % cap;
      const p = this.particles[idx];
      if (!p.active) {
        this.particleCursor = (idx + 1) % cap;
        p.active = true;
        p.x = opts.x;
        p.y = opts.y;
        p.vx = opts.vx ?? 0;
        p.vy = opts.vy ?? 0;
        p.size = opts.size ?? 4;
        p.maxLife = opts.maxLife ?? 0.4;
        p.life = p.maxLife;
        p.color = opts.color ?? '#F59E0B';
        p.alpha = opts.alpha ?? 1;
        p.kind = opts.kind ?? 'spark';
        p.angle = opts.angle ?? 0;
        return;
      }
    }
    const slot = this.particles[this.particleCursor % cap];
    this.particleCursor = (this.particleCursor + 1) % cap;
    slot.active = true;
    slot.x = opts.x;
    slot.y = opts.y;
    slot.vx = opts.vx ?? 0;
    slot.vy = opts.vy ?? 0;
    slot.size = opts.size ?? 4;
    slot.maxLife = opts.maxLife ?? 0.4;
    slot.life = slot.maxLife;
    slot.color = opts.color ?? '#F59E0B';
    slot.alpha = opts.alpha ?? 1;
    slot.kind = opts.kind ?? 'spark';
    slot.angle = opts.angle ?? 0;
  }

  private burstSparks(x: number, y: number, color: string, count: number): void {
    const isGroup50 = this.stageVariant === 'group_50';
    const scale = this.qualityTier === 'low' ? 0.4 : this.qualityTier === 'medium' ? 0.65 : 0.85;
    const maxBurst = isGroup50 ? 6 : 12;
    const capped = Math.min(maxBurst, Math.max(1, Math.round(count * scale)));
    for (let i = 0; i < capped; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 82 + Math.random() * 185;
      this.spawnParticle({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.2 + Math.random() * 2.2,
        maxLife: 0.22 + Math.random() * 0.16,
        color: i % 3 === 0 ? '#FEF9C3' : color,
        alpha: 0.94,
        kind: 'spark',
      });
    }
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale: number,
    alpha: number = 1
  ): void {
    const maxTexts = this.stageVariant === 'group_50' ? 10 : MAX_FLOATING_TEXTS;
    const slot =
      this.floatingTexts.length >= maxTexts
        ? this.floatingTexts.shift()!
        : this.floatingTextPool.pop() ?? { x: 0, y: 0, vy: -44, text: '', color: '#FDE68A', life: 0.78, maxLife: 0.78, scale: 1, alpha: 1 };
    slot.x = x;
    slot.y = y;
    slot.vy = -44;
    slot.text = text;
    slot.color = color;
    slot.life = 0.78;
    slot.maxLife = 0.78;
    slot.scale = scale;
    slot.alpha = alpha;
    this.floatingTexts.push(slot);
  }

  private updateParticles(dt: number): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark' || p.kind === 'petal') {
        p.vx *= Math.exp(-4.5 * dt);
        p.vy *= Math.exp(-4.5 * dt);
      }
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) {
        this.releaseFloatingTextAt(i);
      }
    }
  }

  private clampSoloCamera(): void {
    const soloScale = this.getSoloCameraScale();
    const viewWorldW = this.viewW / soloScale;
    const viewWorldH = this.viewH / soloScale;
    if (viewWorldW >= ARENA_W) {
      this.camX = ARENA_W / 2;
    } else {
      const halfW = viewWorldW / 2;
      this.camX = Math.max(halfW, Math.min(ARENA_W - halfW, this.camX));
    }
    if (viewWorldH >= ARENA_H) {
      this.camY = ARENA_H / 2;
    } else {
      const halfH = viewWorldH / 2;
      this.camY = Math.max(halfH, Math.min(ARENA_H - halfH, this.camY));
    }
  }

  private getMaxZoomFactor(): number {
    const isPvp = this.mode === 'VERSUS' || this.mode === 'ONLINE_VERSUS';
    const base = isPvp ? this.getVersusBaseFitScale() : this.getSoloBaseFitScale();
    // Allow zooming in comfortably from full-boundary Fit up to crisp close-up combat
    const closeUpCap = isPvp ? 2.4 : 0.92;
    return Math.max(2.4, Math.min(4.2, closeUpCap / Math.max(0.14, base)));
  }

  private getMinZoomFactor(): number {
    // 1.0 already reveals 100% of all four arena boundaries; allow slight extra margin zoom-out
    return 0.85;
  }

  private clampZoomFactor(val: number): number {
    const safe = Number.isFinite(val) ? val : 1.0;
    return Math.max(this.getMinZoomFactor(), Math.min(this.getMaxZoomFactor(), safe));
  }

  public setCameraZoom(factor: number): number {
    this.targetZoomFactor = this.clampZoomFactor(factor);
    if (this.mode !== 'VERSUS' && this.mode !== 'ONLINE_VERSUS') {
      this.clampSoloCamera();
    }
    this.emitHudSnapshot();
    return this.targetZoomFactor;
  }

  public zoomIn(): number {
    const step = this.targetZoomFactor >= 2.0 ? 0.35 : 0.25;
    return this.setCameraZoom(this.targetZoomFactor + step);
  }

  public zoomOut(): number {
    const step = this.targetZoomFactor > 2.0 ? 0.35 : 0.25;
    return this.setCameraZoom(this.targetZoomFactor - step);
  }

  public resetCameraZoom(): number {
    return this.setCameraZoom(1.0);
  }

  public getCameraZoom(): number {
    return this.targetZoomFactor;
  }

  private stepZoomInterpolation(): void {
    const now = performance.now();
    const dt = this.lastZoomTick > 0 ? Math.min(0.05, Math.max(0.001, (now - this.lastZoomTick) / 1000)) : 0.016;
    this.lastZoomTick = now;

    this.targetZoomFactor = this.clampZoomFactor(this.targetZoomFactor);
    const diff = this.targetZoomFactor - this.zoomFactor;
    if (Math.abs(diff) <= 0.002) {
      this.zoomFactor = this.targetZoomFactor;
    } else {
      const rate = this.isPinching ? 28 : 14;
      this.zoomFactor += diff * (1 - Math.exp(-rate * dt));
    }
    if (this.mode !== 'VERSUS' && this.mode !== 'ONLINE_VERSUS') {
      this.clampSoloCamera();
    }
  }

  private getSoloBaseFitScale(): number {
    const isNarrow = this.viewW < 640;
    const isShort = this.viewH < 520;
    const padX = isNarrow ? 12 : Math.min(36, this.viewW * 0.025);
    const padY = isShort ? 34 : isNarrow ? 44 : this.viewH >= 780 ? 74 : 52;
    const fitScale = Math.min((this.viewW - padX) / ARENA_W, (this.viewH - padY) / ARENA_H);
    return Math.max(0.16, Math.min(1.08, fitScale));
  }

  private getSoloCameraScale(): number {
    return Math.max(0.14, Math.min(2.2, this.getSoloBaseFitScale() * this.zoomFactor));
  }

  private getVersusViewportMetrics(): { pvpScale: number; centerY: number } {
    const isNarrowPvp = this.viewW < 640;
    const isShortPvp = this.viewH < 520;
    const topReserve = isShortPvp ? 52 : isNarrowPvp ? 86 : 74;
    const botReserve = isShortPvp ? 40 : isNarrowPvp ? 72 : 54;
    const sidePad = isNarrowPvp ? 8 : 16;
    const availW = Math.max(240, this.viewW - sidePad * 2);
    const availH = Math.max(160, this.viewH - topReserve - botReserve);
    const pvpScale = Math.min(2.0, availW / PVP_W, availH / PVP_H);
    return { pvpScale, centerY: topReserve + availH / 2 };
  }

  private getVersusBaseFitScale(): number {
    return this.getVersusViewportMetrics().pvpScale;
  }

  private renderBoundaryIndicators(ctx: CanvasRenderingContext2D, soloScale: number): void {
    const viewWWorld = this.viewW / soloScale;
    const viewHWorld = this.viewH / soloScale;
    const leftClipped = this.camX - viewWWorld / 2 > 16;
    const rightClipped = this.camX + viewWWorld / 2 < ARENA_W - 16;
    const topClipped = this.camY - viewHWorld / 2 > 16;
    const botClipped = this.camY + viewHWorld / 2 < ARENA_H - 16;

    if (!leftClipped && !rightClipped && !topClipped && !botClipped) return;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const pulse = 0.28 + 0.14 * Math.sin(this.timeElapsed * 4.2);

    if (leftClipped) {
      const g = ctx.createLinearGradient(0, 0, 14, 0);
      g.addColorStop(0, `rgba(255, 176, 0, ${pulse})`);
      g.addColorStop(1, 'rgba(255, 176, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 14, this.viewH);
    }
    if (rightClipped) {
      const g = ctx.createLinearGradient(this.viewW, 0, this.viewW - 14, 0);
      g.addColorStop(0, `rgba(255, 176, 0, ${pulse})`);
      g.addColorStop(1, 'rgba(255, 176, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(this.viewW - 14, 0, 14, this.viewH);
    }
    if (topClipped) {
      const g = ctx.createLinearGradient(0, 0, 0, 12);
      g.addColorStop(0, `rgba(255, 176, 0, ${pulse})`);
      g.addColorStop(1, 'rgba(255, 176, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.viewW, 12);
    }
    if (botClipped) {
      const g = ctx.createLinearGradient(0, this.viewH, 0, this.viewH - 12);
      g.addColorStop(0, `rgba(255, 176, 0, ${pulse})`);
      g.addColorStop(1, 'rgba(255, 176, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, this.viewH - 12, this.viewW, 12);
    }
    ctx.restore();
  }

  // ==================== RENDER ====================

  private render(): void {
    this.stepZoomInterpolation();
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.save();

    // Clear outer backdrop with deep midnight navy #0B1021
    ctx.fillStyle = '#0B1021';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Multi-layer Parallax Sky, Distant Hills & Mid-Ground Forest
    this.renderParallaxBackground(ctx);

    // Smooth bounded harmonic shake (capped <= 4.5px, zero harsh white-noise jitter)
    const effectiveShake = this.paused ? 0 : Math.min(4.5, this.shakeMag * 0.3);
    const shakeX = effectiveShake > 0.15 ? Math.sin(this.timeElapsed * 56) * effectiveShake : 0;
    const shakeY = effectiveShake > 0.15 ? Math.cos(this.timeElapsed * 43) * effectiveShake * 0.72 : 0;

    if (this.mode === 'VERSUS' || this.mode === 'ONLINE_VERSUS') {
      const { pvpScale: basePvpScale, centerY } = this.getVersusViewportMetrics();
      const pvpScale = Math.max(0.28, Math.min(2.6, basePvpScale * this.zoomFactor));

      ctx.translate(
        Math.round((this.viewW / 2 + shakeX) * 2) / 2,
        Math.round((centerY + shakeY) * 2) / 2
      );
      ctx.scale(pvpScale, pvpScale);
      ctx.translate(-PVP_W / 2, -PVP_H / 2);

      this.renderVersusArenaFloor(ctx);
      this.renderPowerUps(ctx);
      this.renderPillars(ctx);
      this.renderFighterTrail(ctx, this.lanternTrail, '#FFB000');
      this.renderFighterTrail(ctx, this.p2LanternTrail, '#7C3AED');
      this.renderFighter(ctx, this.player, 1);
      this.renderFighter(ctx, this.player2, 2);
      this.renderProjectiles(ctx);
      this.renderParticles(ctx);
      this.renderDustAndFireflies(ctx);
      this.renderVersusLightingOverlay(ctx);
      this.renderFloatingTexts(ctx);
      this.renderFighterEmotes(ctx);

      ctx.restore();
    } else {
      const soloScale = this.getSoloCameraScale();
      ctx.translate(
        Math.round((this.viewW / 2 + shakeX) * 2) / 2,
        Math.round((this.viewH / 2 + shakeY) * 2) / 2
      );
      if (soloScale !== 1) {
        ctx.scale(soloScale, soloScale);
      }
      ctx.translate(-this.camX, -this.camY);

      this.renderArenaFloor(ctx);
      this.renderColorWavesAndFlowers(ctx);
      this.renderWindStreams(ctx);
      this.renderFlowBoosts(ctx);
      this.renderHazards(ctx);
      this.renderBraziers(ctx);
      this.renderBlooms(ctx);
      this.renderPowerUps(ctx);
      this.renderPortal(ctx);
      this.renderOrbs(ctx);
      this.renderPillars(ctx);
      this.renderLanternTrail(ctx);
      this.renderEnemies(ctx);
      this.renderBossLasers(ctx);
      this.renderPlayer(ctx);
      this.renderProjectiles(ctx);
      this.renderParticles(ctx);
      this.renderDustAndFireflies(ctx);
      this.renderLightingOverlay(ctx);
      this.renderFloatingTexts(ctx);
      this.renderFighterEmotes(ctx);

      // Crisp subtle outer arena frame so all four boundaries read unmistakably at Fit zoom
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 176, 0, 0.55)';
      ctx.lineWidth = Math.max(2, 1.5 / Math.max(0.18, soloScale));
      ctx.strokeRect(2, 2, ARENA_W - 4, ARENA_H - 4);
      ctx.restore();

      ctx.restore();

      // Foreground soft swaying leaves parallax frame (1.2x)
      this.renderForegroundFoliage(ctx);

      // Subtle glowing boundary indicators when zoomed in or arena walls extend off-screen
      this.renderBoundaryIndicators(ctx, soloScale);

      // Transparent low-opacity Mini-Map
      this.renderMiniMap(ctx);

      // Screen-space Floating Combo Multiplier Effect (5x or higher)
      if (this.combo >= 5) {
        this.renderScreenComboEffect(ctx);
      }
    }

    // Subtle Temple atmospheric flash (capped low to prevent screen strobing)
    if (this.lightningAlpha > 0.005) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = `rgba(224, 242, 254, ${Math.min(0.032, this.lightningAlpha)})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    // Smooth scene fade-in transition
    if (this.sceneFadeAlpha > 0.01) {
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = `rgba(7, 11, 22, ${this.sceneFadeAlpha})`;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.restore();
    }

    // Lightweight object-pooled Fireworks Victory Celebration (screen space)
    this.renderFireworks(ctx);
    ctx.restore();
  }

  private renderArenaFloor(ctx: CanvasRenderingContext2D): void {
    const litRatio = this.braziers.length > 0 ? this.braziers.filter((b) => b.lit).length / this.braziers.length : 0;
    const theme = this.levelTheme;
    const tierInfo = this.currentLevelConfig;
    const tierIdx = tierInfo.dangerTier;
    const tierCol = tierInfo.tierColor;
    const litBucket = Math.round(litRatio * 4);

    if (this.scene === 1) {
      // Padma River Shoreline + Sunlit Emerald Courtyard
      const fx = 68;
      const fy = 26;
      const fw = ARENA_W - 94;
      const fh = ARENA_H - 80;
      const cx = fx + fw * 0.5;
      const cy = fy + fh * 0.5;

      // Deep saturated turquoise-cerulean river water backdrop along left & bottom banks
      ctx.fillStyle = '#0B3B5E';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Animated crisp cyan & warm-gold river current ripples on the left & bottom shore
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.56)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 16; i++) {
        const waveY = 85 + i * 72;
        const offset = Math.sin(this.timeElapsed * 1.45 + i) * 14;
        ctx.beginPath();
        ctx.moveTo(12, waveY);
        ctx.quadraticCurveTo(56 + offset, waveY - 10, 96, waveY + 4);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      for (let j = 0; j < 14; j++) {
        const waveX = 140 + j * 130;
        const offset = Math.cos(this.timeElapsed * 1.2 + j) * 12;
        ctx.beginPath();
        ctx.moveTo(waveX, ARENA_H - 42);
        ctx.quadraticCurveTo(waveX + 44, ARENA_H - 54 + offset, waveX + 92, ARENA_H - 40);
        ctx.stroke();
      }

      // Sun-warmed golden teak Ghat / Pier deck stepping onto the western shore
      ctx.fillStyle = '#75482B';
      ctx.beginPath();
      ctx.roundRect(14, ARENA_H * 0.5 - 125, 96, 250, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
      ctx.lineWidth = 1.8;
      for (let py = ARENA_H * 0.5 - 110; py <= ARENA_H * 0.5 + 110; py += 22) {
        ctx.beginPath();
        ctx.moveTo(18, py);
        ctx.lineTo(104, py);
        ctx.stroke();
      }
      for (const postY of [ARENA_H * 0.5 - 118, ARENA_H * 0.5 + 118]) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(24, postY, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(24, postY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer courtyard drop shadow onto river bank
      ctx.fillStyle = 'rgba(6, 24, 44, 0.42)';
      ctx.beginPath();
      ctx.roundRect(fx - 6, fy - 4, fw + 14, fh + 16, 26);
      ctx.fill();

      // Cached multi-stop radial radiant emerald-jade courtyard floor
      const fKey = `s1b|${theme.floorBg}|${theme.floorLitBg}|${litBucket}|${tierIdx}`;
      if (!this.cachedFloorGrad || this.cachedFloorKey !== fKey) {
        const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, fw * 0.66);
        grad.addColorStop(0, litRatio > 0.5 ? '#2C8E6F' : '#216F5A');
        grad.addColorStop(0.55, litRatio > 0.5 ? theme.floorLitBg : '#185349');
        grad.addColorStop(1, '#0F3542');
        this.cachedFloorGrad = grad;
        this.cachedFloorKey = fKey;
      }
      ctx.fillStyle = this.cachedFloorGrad;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 22);
      ctx.fill();

      // Sunlit emerald & teal-cyan moss terraces with wildflower blossom dots
      for (let p = 0; p < 7; p++) {
        const gx = 240 + p * 255;
        const gy = p % 2 === 0 ? 270 : ARENA_H - 290;
        ctx.fillStyle = `rgba(52, 211, 153, ${0.20 + litRatio * 0.12})`;
        ctx.beginPath();
        ctx.ellipse(gx, gy, 134, 72, 0.2 * p, 0, Math.PI * 2);
        ctx.fill();

        const blossomCol = p % 3 === 0 ? 'rgba(244, 114, 182, 0.65)' : p % 3 === 1 ? 'rgba(251, 191, 36, 0.65)' : 'rgba(56, 189, 248, 0.65)';
        ctx.fillStyle = blossomCol;
        ctx.beginPath();
        ctx.arc(gx - 38, gy - 12, 4.5, 0, Math.PI * 2);
        ctx.arc(gx + 42, gy + 14, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inlaid stone courtyard flagstones & colorful central lotus compass medallion
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
      ctx.lineWidth = 1.2;
      for (let gx = 210; gx < ARENA_W - 120; gx += 120) {
        for (let gy = 140; gy < ARENA_H - 130; gy += 120) {
          ctx.beginPath();
          ctx.moveTo(gx - 6, gy);
          ctx.lineTo(gx + 6, gy);
          ctx.moveTo(gx, gy - 6);
          ctx.lineTo(gx, gy + 6);
          ctx.stroke();
        }
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 155, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 92, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.strokeStyle = k % 2 === 0 ? 'rgba(56, 189, 248, 0.26)' : 'rgba(251, 191, 36, 0.24)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 92, Math.sin(a) * 92);
        ctx.lineTo(Math.cos(a) * 155, Math.sin(a) * 155);
        ctx.stroke();
      }
      ctx.restore();

      // Colorful corner tier stone medallions
      for (const [rx, ry] of [
        [fx + 38, fy + 38],
        [fx + fw - 38, fy + 38],
        [fx + 38, fy + fh - 38],
        [fx + fw - 38, fy + fh - 38],
      ]) {
        ctx.strokeStyle = tierIdx >= 2 ? `${tierCol}77` : 'rgba(56, 189, 248, 0.34)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rx, ry, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = tierIdx >= 2 ? `${tierCol}88` : 'rgba(52, 211, 153, 0.45)';
        ctx.beginPath();
        ctx.arc(rx, ry, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous warm gold & emerald parapet rim
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 22);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.36)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(fx + 5, fy + 5, fw - 10, fh - 10, 18);
      ctx.stroke();
    } else if (this.scene === 2) {
      // Flowing Grove & Mossy Ancient Stone Ruins
      const fx = 24;
      const fy = 24;
      const fw = ARENA_W - 48;
      const fh = ARENA_H - 48;
      const cx = ARENA_W / 2;
      const cy = ARENA_H / 2;

      ctx.fillStyle = '#0A362E';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      ctx.fillStyle = 'rgba(6, 24, 22, 0.40)';
      ctx.beginPath();
      ctx.roundRect(fx - 6, fy - 4, fw + 12, fh + 14, 28);
      ctx.fill();

      const fKey = `s2b|${theme.floorBg}|${theme.floorLitBg}|${litBucket}|${tierIdx}`;
      if (!this.cachedFloorGrad || this.cachedFloorKey !== fKey) {
        const grad = ctx.createRadialGradient(cx, cy, 45, cx, cy, fw * 0.65);
        grad.addColorStop(0, litRatio > 0.5 ? '#268A6C' : '#1D6B57');
        grad.addColorStop(0.58, litRatio > 0.5 ? theme.floorLitBg : '#164E44');
        grad.addColorStop(1, '#0D3036');
        this.cachedFloorGrad = grad;
        this.cachedFloorKey = fKey;
      }
      ctx.fillStyle = this.cachedFloorGrad;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 24);
      ctx.fill();

      // Flowing translucent turquoise-cyan stream winding across the grove
      ctx.save();
      ctx.strokeStyle = 'rgba(20, 184, 166, 0.28)';
      ctx.lineWidth = 68;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(100, ARENA_H * 0.34);
      ctx.bezierCurveTo(ARENA_W * 0.35, ARENA_H * 0.47, ARENA_W * 0.64, ARENA_H * 0.22, ARENA_W - 100, ARENA_H * 0.39);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 36;
      ctx.beginPath();
      ctx.moveTo(100, ARENA_H * 0.34);
      ctx.bezierCurveTo(ARENA_W * 0.35, ARENA_H * 0.47, ARENA_W * 0.64, ARENA_H * 0.22, ARENA_W - 100, ARENA_H * 0.39);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(165, 243, 252, 0.38)';
      ctx.lineWidth = 3;
      ctx.setLineDash([28, 34]);
      ctx.lineDashOffset = -this.timeElapsed * 55;
      ctx.beginPath();
      ctx.moveTo(100, ARENA_H * 0.34);
      ctx.bezierCurveTo(ARENA_W * 0.35, ARENA_H * 0.47, ARENA_W * 0.64, ARENA_H * 0.22, ARENA_W - 100, ARENA_H * 0.39);
      ctx.stroke();
      ctx.restore();

      // Mossy stepping stone ovals across the stream
      for (const [sx, sy] of [
        [Math.round(ARENA_W * 0.3), Math.round(ARENA_H * 0.385)],
        [Math.round(ARENA_W * 0.5), Math.round(ARENA_H * 0.34)],
        [Math.round(ARENA_W * 0.7), Math.round(ARENA_H * 0.315)],
      ]) {
        ctx.fillStyle = 'rgba(71, 85, 105, 0.62)';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 28, 18, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Lotus lily pads with colorful pink/golden lotus blooms
      const pads = [
        { x: Math.round(ARENA_W * 0.18), y: 170, r: 24, bloom: 'rgba(244, 114, 182, 0.72)' },
        { x: Math.round(ARENA_W * 0.5), y: 155, r: 28, bloom: 'rgba(251, 191, 36, 0.72)' },
        { x: Math.round(ARENA_W * 0.5), y: ARENA_H - 165, r: 26, bloom: 'rgba(244, 114, 182, 0.72)' },
        { x: Math.round(ARENA_W * 0.82), y: ARENA_H - 185, r: 24, bloom: 'rgba(56, 189, 248, 0.72)' },
      ];
      for (const pad of pads) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, pad.r, 0.25, Math.PI * 2 - 0.25);
        ctx.lineTo(pad.x, pad.y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = pad.bloom;
        ctx.beginPath();
        ctx.arc(pad.x - 4, pad.y - 3, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Corner ancient grove rune rings
      for (const [rx, ry] of [
        [fx + 38, fy + 38],
        [fx + fw - 38, fy + 38],
        [fx + 38, fy + fh - 38],
        [fx + fw - 38, fy + fh - 38],
      ]) {
        ctx.strokeStyle = tierIdx >= 2 ? `${tierCol}77` : 'rgba(52, 211, 153, 0.38)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rx, ry, 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.38)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 24);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.34)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(fx + 5, fy + 5, fw - 10, fh - 10, 20);
      ctx.stroke();
    } else {
      // Twilight & Storm Temple Sanctuary (rich luminous violet/magenta/amber/sapphire terraced courtyard)
      const fx = 24;
      const fy = 24;
      const fw = ARENA_W - 48;
      const fh = ARENA_H - 48;
      const cx = ARENA_W / 2;
      const cy = ARENA_H / 2;

      ctx.fillStyle = '#0B1021';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      ctx.fillStyle = 'rgba(7, 11, 22, 0.56)';
      ctx.beginPath();
      ctx.roundRect(fx - 6, fy - 4, fw + 12, fh + 14, 24);
      ctx.fill();

      const fKey = `s3c|${theme.floorBg}|${theme.floorLitBg}|${theme.accentColor}|${litBucket}|${tierIdx}|${tierInfo.isBossLevel ? 1 : 0}`;
      if (!this.cachedFloorGrad || this.cachedFloorKey !== fKey) {
        const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, fw * 0.65);
        grad.addColorStop(0, tierInfo.isBossLevel ? '#5C1E56' : litRatio > 0.5 ? '#392F6E' : '#252E59');
        grad.addColorStop(0.56, litRatio > 0.5 ? theme.floorLitBg : theme.floorBg);
        grad.addColorStop(1, '#10172E');
        this.cachedFloorGrad = grad;
        this.cachedFloorKey = fKey;
      }
      ctx.fillStyle = this.cachedFloorGrad;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 20);
      ctx.fill();

      // Subtle luminous radial stone slab inlays
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.075)';
      ctx.lineWidth = 1.4;
      for (let rx = fx + 120; rx < fx + fw - 80; rx += 160) {
        for (let ry = fy + 100; ry < fy + fh - 80; ry += 160) {
          ctx.beginPath();
          ctx.arc(rx, ry, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Sacred Temple Courtyard Mandala in center (crisp multi-color geometric inlays)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.timeElapsed * 0.05);
      ctx.strokeStyle = tierInfo.isBossLevel ? 'rgba(244, 63, 94, 0.55)' : 'rgba(124, 58, 237, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 224, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `${theme.accentColor}88`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 148, 0, Math.PI * 2);
      ctx.stroke();
      for (let p = 0; p < 8; p++) {
        const ang = (p / 8) * Math.PI * 2;
        ctx.strokeStyle = p % 2 === 0 ? `${theme.accentColor}77` : 'rgba(56, 189, 248, 0.42)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 148, Math.sin(ang) * 148);
        ctx.lineTo(Math.cos(ang) * 224, Math.sin(ang) * 224);
        ctx.stroke();
      }
      ctx.restore();

      // Tier-reactive temple corner runes
      for (const [rx, ry] of [
        [fx + 40, fy + 40],
        [fx + fw - 40, fy + 40],
        [fx + 40, fy + fh - 40],
        [fx + fw - 40, fy + fh - 40],
      ]) {
        ctx.strokeStyle = `${tierCol}88`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rx, ry, 15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = `${theme.accentColor}88`;
        ctx.beginPath();
        ctx.arc(rx, ry, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Crisp luminous gold & indigo beveled parapet perimeter
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.40)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(fx, fy, fw, fh, 20);
      ctx.stroke();
      ctx.strokeStyle = `${theme.accentColor}66`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(fx + 5, fy + 5, fw - 10, fh - 10, 16);
      ctx.stroke();
    }
  }

  private renderPillars(ctx: CanvasRenderingContext2D): void {
    for (const pil of this.pillars) {
      const isLargeCenter = pil.r >= 40;
      const zoneRingR = pil.r + (isLargeCenter ? 10 : 7);

      // Subtle architectural runic perimeter ring around cover zone
      ctx.strokeStyle = isLargeCenter
        ? 'rgba(245, 158, 11, 0.24)'
        : 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = isLargeCenter ? 2 : 1.5;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, zoneRingR, 0, Math.PI * 2);
      ctx.stroke();

      // 4 crisp cardinal rune notches around the perimeter ring
      ctx.strokeStyle = isLargeCenter
        ? 'rgba(253, 224, 71, 0.34)'
        : 'rgba(125, 211, 252, 0.34)';
      ctx.lineWidth = isLargeCenter ? 2 : 1.5;
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + Math.PI * 0.25;
        ctx.beginPath();
        ctx.moveTo(pil.x + Math.cos(ang) * (zoneRingR - 3), pil.y + Math.sin(ang) * (zoneRingR - 3));
        ctx.lineTo(pil.x + Math.cos(ang) * (zoneRingR + 3), pil.y + Math.sin(ang) * (zoneRingR + 3));
        ctx.stroke();
      }

      // Soft depth drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.beginPath();
      ctx.ellipse(pil.x + 6, pil.y + 10, pil.r * 1.02, pil.r * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();

      // Architectural stone bastion base
      ctx.fillStyle = isLargeCenter
        ? this.scene === 2
          ? '#4D2622'
          : '#321E26'
        : this.scene === 2
        ? '#39282B'
        : '#23263A';
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r, 0, Math.PI * 2);
      ctx.fill();

      // Directional semi-realistic top-left stone bevel sheen & bottom-right ambient shadow arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = isLargeCenter ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r - 1.5, Math.PI * 0.85, Math.PI * 1.85);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(2, 6, 23, 0.5)';
      ctx.lineWidth = isLargeCenter ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r - 1.5, -Math.PI * 0.1, Math.PI * 0.82);
      ctx.stroke();

      // Carved stone bevel rim
      ctx.strokeStyle = isLargeCenter ? '#D97706' : '#64748B';
      ctx.lineWidth = isLargeCenter ? 3.2 : 2.4;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r - 4, 0, Math.PI * 2);
      ctx.stroke();

      // Inner architectural octagon stone cap
      ctx.fillStyle = isLargeCenter ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.035)';
      ctx.strokeStyle = isLargeCenter ? 'rgba(253, 186, 116, 0.34)' : 'rgba(148, 163, 184, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let s = 0; s < 8; s++) {
        const a = (s / 8) * Math.PI * 2;
        const rx = pil.x + Math.cos(a) * (pil.r * 0.72);
        const ry = pil.y + Math.sin(a) * (pil.r * 0.72);
        if (s === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner dark rune medallion + gemstone core glint
      ctx.fillStyle = isLargeCenter ? '#1E1117' : '#141B2D';
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r * 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = isLargeCenter ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.48)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, pil.r * 0.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = isLargeCenter ? 'rgba(251, 191, 36, 0.65)' : 'rgba(125, 211, 252, 0.6)';
      ctx.beginPath();
      ctx.arc(pil.x, pil.y, isLargeCenter ? 4.8 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.arc(pil.x - (isLargeCenter ? 1.5 : 1), pil.y - (isLargeCenter ? 1.5 : 1), isLargeCenter ? 1.8 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderBraziers(ctx: CanvasRenderingContext2D): void {
    for (const b of this.braziers) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 8, b.r + 3, b.r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brass bowl
      ctx.fillStyle = b.lit ? '#B45309' : '#334155';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.lit ? '#FDE68A' : '#64748B';
      ctx.lineWidth = 3;
      ctx.stroke();

      if (b.lit) {
        const flicker = 1 + Math.sin(b.pulse * 4) * 0.14;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 12 * flicker, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 6 * flicker, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Subtle prompt ring so players recognize unlit braziers
        const ringR = b.r + 6 + Math.sin(b.pulse) * 3;
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  private renderPortal(ctx: CanvasRenderingContext2D): void {
    if (!this.portalOpen || this.currentLevelConfig.isBossLevel) return;
    const { x, y } = this.portalPos;
    const r = 34 + Math.sin(this.portalPulse) * 4;

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 230, 138, 0.52)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(this.timeElapsed * 2.2);
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private renderOrbs(ctx: CanvasRenderingContext2D): void {
    for (const orb of this.orbs) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const p = this.player;

    // Spirit Pulse expansion ring
    if (p.pulseWaveTimer > 0) {
      const progress = 1 - p.pulseWaveTimer / 0.45;
      ctx.strokeStyle = `rgba(253, 230, 138, ${1 - progress})`;
      ctx.lineWidth = 5 * (1 - progress) + 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30 + progress * 220, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Lantern Strike Golden Arc
    if (p.strikeAnimTimer > 0) {
      const t = p.strikeAnimTimer / 0.2;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.strikeAngle);
      ctx.strokeStyle = `rgba(253, 224, 71, ${t * 0.95})`;
      ctx.lineWidth = 14 * t + 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 82, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      ctx.strokeStyle = `rgba(245, 158, 11, ${t * 0.7})`;
      ctx.lineWidth = 26 * t;
      ctx.beginPath();
      ctx.arc(0, 0, 74, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    // Gentle rhythmic floating sway on player body (no aim arcs or targeting lines)
    const floatSway = Math.sin(this.timeElapsed * 3.6) * 2.2;
    ctx.save();
    ctx.translate(p.x, p.y + floatSway);

    // Invulnerability blink
    if (p.invulnTimer > 0 && Math.floor(this.timeElapsed * 24) % 2 === 0 && p.dashTimer <= 0) {
      ctx.globalAlpha = 0.55;
    }

    // Wind Flow / Wind Blessing / Overcharge aura rings
    if (this.windBoostTimer > 0 || this.windBlessingActive) {
      ctx.strokeStyle = this.windBoostTimer > 0 ? 'rgba(94, 234, 212, 0.48)' : 'rgba(253, 224, 71, 0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 7 + Math.sin(this.timeElapsed * 6) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.rapidFireTimer > 0) {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 9 + Math.cos(this.timeElapsed * 16) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.magnetTimer > 0) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.62)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 16 + Math.sin(this.timeElapsed * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.overchargeTimer > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 11 + Math.sin(this.timeElapsed * 14) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.speedBoostTimer > 0) {
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.75)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 13 + Math.sin(this.timeElapsed * 18) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (p.multishotTimer > 0) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.82)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 14 + Math.cos(this.timeElapsed * 13) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active Shield Guard Dome
    if (p.guardTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 14, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shield > 0) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, p.r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Drop shadow (stays grounded cleanly below medium & small bodies)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, Math.max(14, p.r * 0.62) - floatSway * 0.5, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(p.facingAngle);
    ctx.scale(p.squashX, p.squashY);

    const moveFactor = Math.min(1, Math.hypot(p.vx, p.vy) / 280);
    drawBundleCharacterBody(ctx, this.equippedBundle, {
      r: p.r,
      timeElapsed: this.timeElapsed,
      hurtFlash: p.hurtFlash > 0,
      windBoostActive: this.windBoostTimer > 0,
      dashCritActive: this.dashCritWindow > 0,
      moveFactor,
    });

    // Dual flanking Wingman Drones hovering beside the fighter
    const wingY = p.r + 22;
    const bobL = Math.sin(this.timeElapsed * 5.2) * 2.2;
    const bobR = Math.cos(this.timeElapsed * 5.2) * 2.2;
    const drones: Array<{ side: -1 | 1; drone: WingmanDrone; bob: number }> = [
      { side: -1, drone: this.leftDrone, bob: bobL },
      { side: 1, drone: this.rightDrone, bob: bobR },
    ];
    for (const d of drones) {
      ctx.save();
      ctx.translate(d.bob, d.side * wingY);
      ctx.fillStyle = d.drone.bodyColor;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(-2.5, 0);
      ctx.lineTo(-5, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = d.drone.glowColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(1.5, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private renderEnemies(ctx: CanvasRenderingContext2D): void {
    const dangerTier = this.currentLevelConfig.dangerTier;
    for (const e of this.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);

      // Subtle Nightmare / Hell / Abyss hazard aura on Large Enemies & Bosses at Tier 2+
      if (dangerTier >= 2 && (this.isLargeEnemyKind(e.kind) || e.kind === 'boss')) {
        const ringPulse = 1 + Math.sin(this.timeElapsed * 6.5 + e.id) * 0.04;
        ctx.strokeStyle = dangerTier >= 3 ? 'rgba(244, 63, 94, 0.48)' : 'rgba(251, 146, 60, 0.44)';
        ctx.lineWidth = dangerTier >= 3 ? 2.2 : 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, (e.r + 7) * ringPulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Buffed aura from Healer
      if (e.buffTimer > 0) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.56)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 5 + Math.sin(this.timeElapsed * 9) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Compact body charge pulse right before heavy attacks (no sightlines or targeting lines)
      if (e.state === 'telegraph') {
        const pulseScale = 1 + 0.1 * Math.sin(this.timeElapsed * 28);
        const flareColor =
          e.kind === 'healer'
            ? 'rgba(52, 211, 153, 0.24)'
            : e.kind === 'predictor' || (e.kind === 'boss' && e.attackPattern === 3)
            ? 'rgba(56, 189, 248, 0.24)'
            : 'rgba(244, 63, 94, 0.24)';
        ctx.fillStyle = flareColor;
        ctx.beginPath();
        ctx.arc(0, 0, (e.r + 5) * pulseScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, e.r * 0.75, e.r * 0.9, e.r * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(e.squashX, e.squashY);

      if (e.kind === 'boss') {
        drawUniqueBossBody(
          ctx,
          {
            r: e.r,
            aimAngle: e.aimAngle,
            phase: e.phase,
            shieldHp: e.shieldHp,
            state: e.state,
            bossArchetype: e.bossArchetype ?? getBossArchetypeForLevel(this.level),
          },
          this.timeElapsed
        );
      } else {
        // Completely Overhauled & Visually Inverted Dark Bio-Horror / Jagged Arachnid Constructs
        // Zero silhouette or color overlap with any heroic 2-head / player starfighter!
        ctx.rotate(e.aimAngle);
        const legTwitch = Math.sin(this.timeElapsed * 9 + e.id) * (e.r * 0.14);

        // Reverse-swept segmented arachnid chitin legs (3 jointed claws per side curving backward & outward)
        ctx.strokeStyle =
          e.kind === 'healer'
            ? '#10B981'
            : e.kind === 'predictor'
            ? '#A855F7'
            : e.kind === 'titan'
            ? '#EF4444'
            : '#FB7185';
        ctx.lineWidth = Math.max(1.8, e.r * 0.12);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const side of [-1, 1]) {
          for (let leg = 0; leg < 3; leg++) {
            const baseAngle = side * (0.95 + leg * 0.56);
            const midX = Math.cos(baseAngle) * (e.r * 0.85) - leg * e.r * 0.18;
            const midY = Math.sin(baseAngle) * (e.r * 1.18) + (leg % 2 === 0 ? legTwitch : -legTwitch);
            const tipX = midX - e.r * 0.42;
            const tipY = midY + side * (e.r * 0.34);
            ctx.beginPath();
            ctx.moveTo(Math.cos(baseAngle) * (e.r * 0.38), Math.sin(baseAngle) * (e.r * 0.38));
            ctx.lineTo(midX, midY);
            ctx.lineTo(tipX, tipY);
            ctx.stroke();
          }
        }

        // Wicked barbed scorpion stinger tail extending strictly backward
        ctx.fillStyle = '#1E0514';
        ctx.strokeStyle = e.state === 'telegraph' ? '#FDE047' : '#F43F5E';
        ctx.lineWidth = Math.max(1.6, e.r * 0.08);
        ctx.beginPath();
        ctx.moveTo(-e.r * 0.5, -e.r * 0.24);
        ctx.lineTo(-e.r * 1.38, -e.r * 0.16);
        ctx.lineTo(-e.r * 1.62, 0);
        ctx.lineTo(-e.r * 1.38, e.r * 0.16);
        ctx.lineTo(-e.r * 0.5, e.r * 0.24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Archetype-distinct inverted jagged dark exoskeleton abdomen
        if (e.kind === 'wisp' || e.kind === 'stalker') {
          ctx.fillStyle = '#1A0412';
          ctx.strokeStyle = e.kind === 'stalker' ? '#C026D3' : '#818CF8';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-e.r * 1.12, 0);
          ctx.lineTo(e.r * 0.48, -e.r * 0.96);
          ctx.lineTo(e.r * 0.18, 0);
          ctx.lineTo(e.r * 0.48, e.r * 0.96);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (e.kind === 'spitter' || e.kind === 'splitter') {
          ctx.fillStyle = e.kind === 'spitter' ? '#2A073B' : '#330A06';
          ctx.strokeStyle = e.kind === 'spitter' ? '#E879F9' : '#FB923C';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const ang = (k / 7) * Math.PI * 2 + Math.PI;
            const rad = k % 2 === 0 ? e.r * 1.05 : e.r * 0.72;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (e.kind === 'healer') {
          ctx.fillStyle = '#042F21';
          ctx.strokeStyle = '#34D399';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-e.r * 1.05, 0);
          ctx.lineTo(0, -e.r * 0.92);
          ctx.lineTo(e.r * 0.72, -e.r * 0.46);
          ctx.lineTo(e.r * 0.72, e.r * 0.46);
          ctx.lineTo(0, e.r * 0.92);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#34D399';
          ctx.fillRect(-e.r * 0.35, -2.2, e.r * 0.56, 4.4);
          ctx.fillRect(-e.r * 0.12, -e.r * 0.3, 4.4, e.r * 0.6);
        } else if (e.kind === 'brute' || e.kind === 'giant_shooter' || e.kind === 'titan') {
          // Huge Jagged Obsidian Bio-Siege Beast Carapace
          ctx.fillStyle = e.kind === 'giant_shooter' ? '#23063B' : e.kind === 'titan' ? '#091524' : '#32060B';
          ctx.strokeStyle = e.kind === 'giant_shooter' ? '#D946EF' : e.kind === 'titan' ? '#F43F5E' : '#FB923C';
          ctx.lineWidth = Math.max(3.4, e.r * 0.088);
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const ang = (k / 10) * Math.PI * 2 + Math.PI;
            const rad = k % 2 === 0 ? e.r * 1.08 : e.r * 0.76;
            const px = Math.cos(ang) * rad;
            const py = Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Dark pulsating bio-reactor sac
          ctx.fillStyle = e.state === 'telegraph' ? '#FEF08A' : '#E11D48';
          ctx.beginPath();
          ctx.arc(-e.r * 0.1, 0, e.r * 0.34, 0, Math.PI * 2);
          ctx.fill();

          if (e.kind === 'giant_shooter') {
            // Curved twin venomous fang-cannons jutting outward from rear shoulders
            for (const side of [-1, 1]) {
              ctx.fillStyle = '#1E0836';
              ctx.strokeStyle = '#F472B6';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(0, side * e.r * 0.42);
              ctx.lineTo(e.r * 0.96, side * e.r * 0.78);
              ctx.lineTo(e.r * 0.84, side * e.r * 0.38);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
          }
        } else {
          // predictor / shielded jagged chitin triangle
          ctx.fillStyle = '#0B162C';
          ctx.strokeStyle = e.kind === 'predictor' ? '#38BDF8' : '#FB7185';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-e.r * 1.08, 0);
          ctx.lineTo(e.r * 0.56, -e.r * 0.95);
          ctx.lineTo(e.r * 0.34, 0);
          ctx.lineTo(e.r * 0.56, e.r * 0.95);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Front bone-shield barrier for shielded & titan enemies
        if ((e.kind === 'shielded' || e.kind === 'titan') && e.shieldHp > 0) {
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = Math.max(5.5, e.r * 0.15);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, e.r + 7, -1.12, 1.12);
          ctx.stroke();
        }

        // Unmistakable 3 HORNED DEMONIC SKULL HEADS ("শত্রুর মাথা থাকবে তিনটা") — zero overlap with 2-head heroes
        const headR = Math.max(4.4, e.r * 0.27);
        const headPositions = [
          { hx: e.r * 0.92, hy: -e.r * 0.58, scale: 0.92, tilt: -0.35 },
          { hx: e.r * 1.15, hy: 0, scale: 1.08, tilt: 0 },
          { hx: e.r * 0.92, hy: e.r * 0.58, scale: 0.92, tilt: 0.35 },
        ];
        for (let h = 0; h < 3; h++) {
          const hpPos = headPositions[h];
          const hr = headR * hpPos.scale;
          ctx.save();
          ctx.translate(hpPos.hx, hpPos.hy);
          ctx.rotate(hpPos.tilt);

          // Wicked dark crimson skull + curved horns & fangs
          ctx.fillStyle = '#1E0410';
          ctx.strokeStyle = e.state === 'telegraph' ? '#FDE047' : '#F43F5E';
          ctx.lineWidth = Math.max(1.4, e.r * 0.055);
          ctx.beginPath();
          ctx.moveTo(-hr * 0.8, -hr * 0.72);
          ctx.lineTo(hr * 0.55, -hr * 1.25); // upper horn
          ctx.lineTo(hr * 0.96, -hr * 0.3);
          ctx.lineTo(hr * 1.28, 0); // jagged fang snout
          ctx.lineTo(hr * 0.96, hr * 0.3);
          ctx.lineTo(hr * 0.55, hr * 1.25); // lower horn
          ctx.lineTo(-hr * 0.8, hr * 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glowing toxic crimson-gold predator eye slit
          ctx.fillStyle = e.state === 'telegraph' ? '#FEF08A' : '#FB7185';
          ctx.beginPath();
          ctx.arc(hr * 0.28, 0, Math.max(1.6, hr * 0.36), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Semi-realistic top-left metallic/organic specular bevel & lower-right shade rim
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = Math.max(1.5, e.r * 0.055);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, e.r * 0.84), Math.PI * 0.9, Math.PI * 1.75);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(2, 6, 23, 0.36)';
      ctx.lineWidth = Math.max(1.3, e.r * 0.055);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(4, e.r * 0.88), -Math.PI * 0.1, Math.PI * 0.78);
      ctx.stroke();

      if (e.flashTimer > 0) {
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.88)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, e.r + 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();

      // Scaled non-boss HP & shield bar (crisp rounded framed segmented bars)
      const isLarge = this.isLargeEnemyKind(e.kind);
      if (e.kind !== 'boss' && (e.hp < e.maxHp || e.shieldHp > 0 || isLarge)) {
        const w = isLarge ? Math.max(76, Math.round(e.r * 1.72)) : 36;
        const barH = isLarge ? 8 : 5;
        const barX = e.x - w / 2;
        const barY = e.y - e.r - 17;
        const ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = 'rgba(7, 11, 22, 0.92)';
        ctx.beginPath();
        ctx.roundRect(barX - 1.5, barY - 1.5, w + 3, barH + 3, 3.5);
        ctx.fill();

        if (ratio > 0) {
          ctx.fillStyle = isLarge ? (ratio > 0.35 ? '#FB7185' : '#F43F5E') : '#F59E0B';
          ctx.beginPath();
          ctx.roundRect(barX, barY, Math.max(3, w * ratio), barH, 2.5);
          ctx.fill();
        }
        if (isLarge) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
          for (let q = 1; q <= 3; q++) {
            ctx.fillRect(barX + (w * q) / 4 - 0.5, barY, 1, barH);
          }
          ctx.strokeStyle = e.kind === 'titan' ? 'rgba(56, 189, 248, 0.72)' : 'rgba(251, 146, 60, 0.65)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(barX - 1.5, barY - 1.5, w + 3, barH + 3, 3.5);
          ctx.stroke();
        }
        if (e.maxShieldHp > 0 && e.shieldHp > 0) {
          const shY = barY - 6;
          ctx.fillStyle = 'rgba(7, 11, 22, 0.9)';
          ctx.beginPath();
          ctx.roundRect(barX - 1.5, shY - 1, w + 3, 5.5, 2.5);
          ctx.fill();
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.roundRect(barX, shY, Math.max(2, w * Math.max(0, e.shieldHp / e.maxShieldHp)), 3.8, 2);
          ctx.fill();
        }
      }
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    const t = this.timeElapsed;
    const isLowQuality = this.qualityTier === 'low';
    for (const proj of this.projectiles) {
      const enemyVariant = !proj.fromPlayer
        ? proj.r >= 9
          ? 'heavy'
          : proj.r >= 6.8 || proj.color === '#FB7185' || proj.color === '#C084FC'
          ? 'shard'
          : 'orb'
        : undefined;

      drawDistinctProjectile(ctx, {
        x: proj.x,
        y: proj.y,
        vx: proj.vx,
        vy: proj.vy,
        r: proj.r,
        color: proj.color,
        time: t,
        fromPlayer: proj.fromPlayer,
        style: proj.visualStyle ?? (proj.boomerang ? 'crescent_blade' : 'orb'),
        isBomb: proj.isBomb,
        isLargeBomb: proj.isLargeBomb,
        boomerang: proj.boomerang,
        secondaryColor: proj.secondaryColor,
        twinStream: proj.twinStream,
        enemyVariant,
        skipTrail: isLowQuality && Boolean(proj.isAuto),
      });
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const t = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.alpha * t;
      if (p.kind === 'ring') {
        const radius = p.size * (1 - t * 0.7);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.0, 1.8 * t);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'afterimage') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'rain') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 4, p.y + p.size);
        ctx.stroke();
      } else if (p.kind === 'petal') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.4, p.size * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sr = p.size * (0.4 + t * 0.6);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderParallaxBackground(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    const theme = this.levelTheme;

    const skyKey = `${theme.skyTop}|${theme.skyBot}|${this.viewH}`;
    if (!this.cachedSkyGrad || this.cachedSkyKey !== skyKey) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, this.viewH);
      skyGrad.addColorStop(0, theme.skyTop);
      skyGrad.addColorStop(1, theme.skyBot);
      this.cachedSkyGrad = skyGrad;
      this.cachedSkyKey = skyKey;
    }
    ctx.fillStyle = this.cachedSkyGrad;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Crisp Sunlit Celestial Body + Radiant Ring
    const celX = this.viewW * 0.82 - (this.camX * 0.04) % 90;
    const celY = this.viewH * 0.18;
    ctx.strokeStyle = `${theme.accentColor}88`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(celX, celY, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = this.scene === 1 ? 'rgba(254, 240, 138, 0.65)' : 'rgba(224, 242, 254, 0.48)';
    ctx.beginPath();
    ctx.arc(celX, celY, 28, 0, Math.PI * 2);
    ctx.fill();

    // Layer 1 (0.14x): Distant hills / mountains
    const p1X = -(this.camX * 0.14) % 420;
    const baseY1 = this.viewH * 0.42;
    ctx.fillStyle = theme.hill1;
    ctx.beginPath();
    ctx.moveTo(-420, this.viewH);
    for (let x = p1X - 420; x <= this.viewW + 420; x += 210) {
      ctx.quadraticCurveTo(x + 105, baseY1 - 65, x + 210, baseY1 + 12);
    }
    ctx.lineTo(this.viewW + 420, this.viewH);
    ctx.closePath();
    ctx.fill();

    // Layer 2 (0.28x): Mid-ground hills & swaying forest treeline
    const p2X = -(this.camX * 0.28) % 280;
    const baseY2 = this.viewH * 0.62;
    ctx.fillStyle = theme.hill2;
    ctx.beginPath();
    ctx.moveTo(-280, this.viewH);
    for (let x = p2X - 280; x <= this.viewW + 280; x += 140) {
      ctx.quadraticCurveTo(x + 70, baseY2 - 42, x + 140, baseY2 + 6);
    }
    ctx.lineTo(this.viewW + 280, this.viewH);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.forest;
    const sway = Math.sin(this.timeElapsed * 1.1) * 3;
    for (let x = p2X - 180; x <= this.viewW + 180; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, this.viewH);
      ctx.lineTo(x + 22 + sway, baseY2 + 12);
      ctx.lineTo(x + 44, this.viewH);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private renderForegroundFoliage(_ctx: CanvasRenderingContext2D): void {
    // Removed blurry foreground corner leaf overlays so the battle arena & touch controls remain crystal-clear
  }

  private renderColorWavesAndFlowers(ctx: CanvasRenderingContext2D): void {
    // Clean, razor-thin expanding energy waves (zero hazy white screen wash)
    for (const cw of this.colorWaves) {
      ctx.save();
      ctx.strokeStyle = cw.color;
      ctx.globalAlpha = Math.min(0.32, cw.alpha * 0.35);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cw.x, cw.y, cw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Animated blooming meadow wildflowers
    for (const fl of this.meadowFlowers) {
      const sway = Math.sin(this.timeElapsed * 2.2 + fl.swayPhase) * 0.12;
      const scale = fl.open;
      ctx.save();
      ctx.translate(fl.x, fl.y);
      ctx.rotate(sway);
      ctx.scale(scale, scale);

      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p / 5) * Math.PI * 2);
        ctx.fillStyle = fl.color;
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(fl.size * 0.65, 0, fl.size * 0.52, fl.size * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(0, 0, fl.size * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderWindStreams(ctx: CanvasRenderingContext2D): void {
    for (const ws of this.windStreams) {
      ctx.save();
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.22)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const progress = ((this.timeElapsed * 0.55 + i * 0.25 + ws.phase) % 1);
        const sx = ws.x + ws.w * progress;
        const sy = ws.y + 20 + ((i + 0.5) / 4) * (ws.h - 40) + Math.sin(progress * Math.PI * 2) * 8;
        ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.55;
        ctx.beginPath();
        ctx.moveTo(sx - ws.dirX * 36, sy - ws.dirY * 36);
        ctx.lineTo(sx + ws.dirX * 18, sy + ws.dirY * 18);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderFlowBoosts(ctx: CanvasRenderingContext2D): void {
    for (const fb of this.flowBoosts) {
      const ready = fb.cooldown <= 0;
      const pulse = 1 + Math.sin(fb.pulse) * 0.1;
      ctx.save();
      ctx.translate(fb.x, fb.y);
      ctx.scale(pulse, pulse);

      if (ready) {
        ctx.fillStyle = 'rgba(94, 234, 212, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, fb.r + 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(this.timeElapsed * 2.5);
        ctx.strokeStyle = '#5EEAD4';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, fb.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#CCFBF1';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, fb.r * 0.85, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderLanternTrail(ctx: CanvasRenderingContext2D): void {
    if (this.lanternTrail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < this.lanternTrail.length; i++) {
      const prev = this.lanternTrail[i - 1];
      const curr = this.lanternTrail[i];
      const t = Math.max(0, curr.life / 0.42);
      ctx.strokeStyle = this.windBoostTimer > 0 ? '#5EEAD4' : this.equippedBundle.trimColor;
      ctx.globalAlpha = t * 0.4;
      ctx.lineWidth = 7 * t;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderDustAndFireflies(ctx: CanvasRenderingContext2D): void {
    const tier = this.currentLevelConfig.dangerTier;
    const maxAmbient = this.qualityTier === 'high' ? 26 : this.qualityTier === 'medium' ? 14 : 8;
    const dustLimit = Math.min(maxAmbient, this.dustMotes.length);
    for (let i = 0; i < dustLimit; i++) {
      const dm = this.dustMotes[i];
      ctx.fillStyle =
        tier >= 3
          ? `rgba(251, 113, 133, ${dm.alpha * 0.95})`
          : tier === 2
          ? `rgba(251, 146, 60, ${dm.alpha * 0.95})`
          : `rgba(226, 232, 240, ${dm.alpha})`;
      ctx.beginPath();
      ctx.arc(dm.x, dm.y, dm.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const wispCoreColor =
      tier >= 4
        ? '#E879F9'
        : tier === 3
        ? '#FB7185'
        : tier === 2
        ? '#FB923C'
        : this.scene === 2
        ? '#5EEAD4'
        : '#FEF08A';
    const fireflyLimit = Math.min(maxAmbient, this.fireflies.length);
    for (let i = 0; i < fireflyLimit; i++) {
      const f = this.fireflies[i];
      const fx = f.x + Math.sin(this.timeElapsed * f.speed + f.phase) * f.amp;
      const fy = f.y + Math.cos(this.timeElapsed * f.speed * 0.8 + f.phase) * f.amp;
      const glow = 0.4 + 0.55 * (0.5 + 0.5 * Math.sin(this.timeElapsed * 2.5 + f.phase));

      ctx.save();
      ctx.globalAlpha = glow;
      ctx.fillStyle = wispCoreColor;
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(1.2, f.size * 0.85), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private renderLightingOverlay(ctx: CanvasRenderingContext2D): void {
    // Crisp, bright luminous accent rings instead of foggy radial glow discs
    ctx.save();
    const pColor = this.windBoostTimer > 0 ? '#FDE047' : this.equippedBundle.coreColor;
    ctx.strokeStyle = pColor;
    ctx.globalAlpha = 0.64;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.r + 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FEF9C3';
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.r + 8, 0, Math.PI * 2);
    ctx.stroke();

    for (const b of this.braziers) {
      if (!b.lit) continue;
      ctx.strokeStyle = '#FCD34D';
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    const dangerTier = this.currentLevelConfig.dangerTier;
    for (const e of this.enemies) {
      if (!this.isLargeEnemyKind(e.kind) && e.kind !== 'boss') continue;
      const glowColor =
        dangerTier >= 3
          ? '#F43F5E'
          : e.kind === 'boss'
          ? '#FB7185'
          : e.kind === 'brute'
          ? '#F97316'
          : e.kind === 'giant_shooter'
          ? dangerTier === 2
            ? '#EF4444'
            : '#F59E0B'
          : '#FBBF24';
      ctx.strokeStyle = glowColor;
      ctx.globalAlpha = 0.48;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderBossLasers(ctx: CanvasRenderingContext2D): void {
    for (const lz of this.bossLasers) {
      ctx.save();
      ctx.translate(lz.x, lz.y);
      ctx.rotate(lz.angle);

      if (lz.telegraph > 0) {
        const progress = 1 - lz.telegraph / lz.maxTelegraph;
        const chargeR = 12 + progress * 16;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.24 + progress * 0.42})`;
        ctx.beginPath();
        ctx.arc(0, 0, chargeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF9C3';
        ctx.beginPath();
        ctx.arc(0, 0, 4.5 + progress * 5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const fade = Math.min(1, lz.active / 0.18);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = fade;
        ctx.fillStyle = lz.color;
        ctx.beginPath();
        ctx.roundRect(0, -lz.width * 0.68, lz.length, lz.width * 1.36, lz.width * 0.68);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(0, -lz.width * 0.26, lz.length, lz.width * 0.52, lz.width * 0.26);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      const lifeFade = Math.min(1, ft.life / 0.32);
      const alpha = lifeFade * (ft.alpha ?? 1);
      const age = ft.maxLife - ft.life;
      const pop = age < 0.12 ? 1 + Math.sin((age / 0.12) * Math.PI) * 0.16 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, ft.y);
      ctx.scale(pop, pop);
      ctx.font = `800 ${Math.round(14 * ft.scale)}px ${MULTISCRIPT_FONT_STACK}`;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }

  private getMiniMapLayout(): { mapW: number; mapH: number; mapX: number; mapY: number } | null {
    if (this.viewW < 300) return null;
    const isNarrow = this.viewW < 640;
    const isShort = this.viewH < 520;
    const isRtl = isRtlLanguage(this.lang);
    const mapW = isNarrow ? 88 : 148;
    const mapH = isShort ? 50 : isNarrow ? 55 : 92;
    const mapX = isRtl ? 10 : this.viewW - mapW - 10;
    const mapY = isShort ? 54 : isNarrow ? 78 : 66;
    if (mapX < 4 || mapX + mapW > this.viewW - 4) return null;
    return { mapW, mapH, mapX, mapY };
  }

  private renderMiniMap(ctx: CanvasRenderingContext2D): void {
    const layout = this.getMiniMapLayout();
    if (!layout) return;
    const { mapW, mapH, mapX, mapY } = layout;

    const scaleX = mapW / ARENA_W;
    const scaleY = mapH / ARENA_H;
    const nearbyRadius = 940;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Transparent, low-opacity panel
    ctx.beginPath();
    ctx.roundRect(mapX, mapY, mapW, mapH, 10);
    ctx.fillStyle = 'rgba(11, 16, 33, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 176, 0, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.clip();

    // Exact playable boundary inset matching renderArenaFloor
    const bFx = this.scene === 1 ? 68 : 24;
    const bFy = this.scene === 1 ? 26 : 24;
    const bFw = this.scene === 1 ? ARENA_W - 94 : ARENA_W - 48;
    const bFh = this.scene === 1 ? ARENA_H - 80 : ARENA_H - 48;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      mapX + bFx * scaleX,
      mapY + bFy * scaleY,
      bFw * scaleX,
      bFh * scaleY
    );

    // Current camera viewport box synced with live zoom & position
    const soloScale = this.getSoloCameraScale();
    const viewWWorld = Math.min(ARENA_W, this.viewW / soloScale);
    const viewHWorld = Math.min(ARENA_H, this.viewH / soloScale);
    const camLeft = Math.max(0, Math.min(ARENA_W - viewWWorld, this.camX - viewWWorld / 2));
    const camTop = Math.max(0, Math.min(ARENA_H - viewHWorld, this.camY - viewHWorld / 2));
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.fillRect(
      mapX + camLeft * scaleX,
      mapY + camTop * scaleY,
      viewWWorld * scaleX,
      viewHWorld * scaleY
    );
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 0.85;
    ctx.strokeRect(
      mapX + camLeft * scaleX,
      mapY + camTop * scaleY,
      viewWWorld * scaleX,
      viewHWorld * scaleY
    );

    // Faint pillars for spatial orientation
    ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
    for (const pil of this.pillars) {
      ctx.beginPath();
      ctx.arc(mapX + pil.x * scaleX, mapY + pil.y * scaleY, Math.max(1.8, pil.r * scaleX), 0, Math.PI * 2);
      ctx.fill();
    }

    const px = mapX + this.player.x * scaleX;
    const py = mapY + this.player.y * scaleY;

    // Subtle proximity radar circle around player
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.14)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(px, py, nearbyRadius * scaleX, 0, Math.PI * 2);
    ctx.stroke();

    // Braziers
    const pulse = 0.5 + 0.5 * Math.sin(this.timeElapsed * 4.5);
    for (const b of this.braziers) {
      const bx = mapX + b.x * scaleX;
      const by = mapY + b.y * scaleY;

      if (b.lit) {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.26)';
        ctx.beginPath();
        ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const dist = Math.hypot(b.x - this.player.x, b.y - this.player.y);
      if (dist <= nearbyRadius) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.28 + pulse * 0.45})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(bx, by, 3.2 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(253, 224, 71, 0.9)';
        ctx.beginPath();
        ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.beginPath();
        ctx.arc(bx, by, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Open portal indicator
    if (this.portalOpen && !this.currentLevelConfig.isBossLevel) {
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mapX + this.portalPos.x * scaleX, mapY + this.portalPos.y * scaleY, 4.2 + pulse * 1.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active enemies & prominent pulsing boss marker
    let bossEnemy: Enemy | null = null;
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (e.kind === 'boss') {
        bossEnemy = e;
        continue;
      }
      const ex = mapX + e.x * scaleX;
      const ey = mapY + e.y * scaleY;
      const isHeavy = e.kind === 'titan' || e.kind === 'giant_shooter' || e.kind === 'brute';
      ctx.fillStyle = isHeavy ? 'rgba(251, 146, 60, 0.95)' : 'rgba(244, 63, 94, 0.88)';
      ctx.beginPath();
      ctx.arc(ex, ey, isHeavy ? 2.5 : 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    if (bossEnemy) {
      const bx = mapX + bossEnemy.x * scaleX;
      const by = mapY + bossEnemy.y * scaleY;
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by, 5 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = '#FFF7ED';
      ctx.lineWidth = 0.9;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.strokeRect(-3, -3, 6, 6);
      ctx.restore();
    }

    // Player current position & facing chevron
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(this.player.facingAngle);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(7, 11, 22, 0.95)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(5.2, 0);
    ctx.lineTo(-3.6, -3.4);
    ctx.lineTo(-2.1, 0);
    ctx.lineTo(-3.6, 3.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private renderScreenComboEffect(ctx: CanvasRenderingContext2D): void {
    const layout = this.getMiniMapLayout();
    if (!layout) return;
    const { mapW, mapH, mapX, mapY } = layout;
    const floatY = Math.sin(this.timeElapsed * 4.2) * 2;
    const x = mapX + mapW / 2;
    const y = mapY + mapH + 24 + floatY;
    const fadeAlpha = Math.min(1, this.comboTimer * 3.5) * 0.78;
    const isBlazing = this.combo >= 10;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = fadeAlpha;
    ctx.translate(x, y);
    ctx.scale(Math.min(1.22, this.comboPopScale), Math.min(1.22, this.comboPopScale));

    // Compact Combo Multiplier Value tucked cleanly beneath top-right Mini-Map
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font =
      this.lang === 'en'
        ? '700 22px "JetBrains Mono", sans-serif'
        : `700 20px ${MULTISCRIPT_FONT_STACK}`;
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(7, 11, 22, 0.88)';
    const countText = `${td(this.combo, this.lang)}×`;
    ctx.strokeText(countText, 0, -4);
    ctx.fillStyle = isBlazing ? '#FB923C' : '#FDE047';
    ctx.fillText(countText, 0, -4);

    // Compact Bonus Readout
    const speedBonusPct = Math.min(35, this.combo * 2);
    const ptsMult = (1 + Math.min(3.0, this.combo * 0.12)).toFixed(1);
    ctx.font = `700 9.5px ${MULTISCRIPT_FONT_STACK}`;
    const labelText = `${ptsMult}× · +${td(speedBonusPct, this.lang)}%`;
    ctx.strokeText(labelText, 0, 13);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillText(labelText, 0, 13);

    // Sleek rounded combo decay bar
    const barW = 64;
    const fillW = barW * Math.max(0, Math.min(1, this.comboTimer));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.beginPath();
    ctx.roundRect(-barW / 2, 22, barW, 3, 1.5);
    ctx.fill();
    if (fillW > 0.5) {
      ctx.fillStyle = isBlazing ? '#FB923C' : '#FDE047';
      ctx.beginPath();
      ctx.roundRect(-barW / 2, 22, fillW, 3, 1.5);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderBlooms(ctx: CanvasRenderingContext2D): void {
    for (const bl of this.blooms) {
      const unfold = bl.bloomProgress;
      const bob = (1 + Math.sin(bl.pulse) * 0.12) * (0.25 + 0.75 * unfold);
      ctx.save();
      ctx.translate(bl.x, bl.y);
      ctx.scale(bob, bob);

      // Soft emerald halo
      ctx.fillStyle = 'rgba(52, 211, 153, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, bl.r + 4, 0, Math.PI * 2);
      ctx.fill();

      // Lotus petals
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i / 6) * Math.PI * 2 + this.timeElapsed * 0.6);
        ctx.fillStyle = i % 2 === 0 ? '#34D399' : '#6EE7B7';
        ctx.beginPath();
        ctx.ellipse(7, 0, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  private renderPowerUps(ctx: CanvasRenderingContext2D): void {
    for (const pu of this.powerUps) {
      const bob = 1 + Math.sin(pu.pulse) * 0.08;
      const ratio = Math.max(0, Math.min(1, pu.life / Math.max(1, pu.maxLife)));
      const color =
        pu.kind === 'life_heal'
          ? '#FB7185'
          : pu.kind === 'speed_boost'
          ? '#A3E635'
          : pu.kind === 'shield_boost'
          ? '#38BDF8'
          : pu.kind === 'rapid_fire'
          ? '#FB923C'
          : pu.kind === 'multishot'
          ? '#22D3EE'
          : pu.kind === 'magnet'
          ? '#34D399'
          : pu.kind === 'shockwave'
          ? '#C084FC'
          : '#FACC15';
      const glowRgba =
        pu.kind === 'life_heal'
          ? 'rgba(251, 113, 133, 0.24)'
          : pu.kind === 'speed_boost'
          ? 'rgba(163, 230, 53, 0.22)'
          : pu.kind === 'shield_boost'
          ? 'rgba(56, 189, 248, 0.20)'
          : pu.kind === 'rapid_fire'
          ? 'rgba(251, 146, 60, 0.22)'
          : pu.kind === 'multishot'
          ? 'rgba(34, 211, 238, 0.22)'
          : pu.kind === 'magnet'
          ? 'rgba(52, 211, 153, 0.20)'
          : pu.kind === 'shockwave'
          ? 'rgba(192, 132, 252, 0.20)'
          : 'rgba(250, 204, 21, 0.24)';
      const tag =
        pu.kind === 'life_heal'
          ? t(this.lang, 'puOrbHpTag')
          : pu.kind === 'speed_boost'
          ? t(this.lang, 'puOrbSpeedTag')
          : pu.kind === 'shield_boost'
          ? t(this.lang, 'puOrbShieldTag')
          : pu.kind === 'rapid_fire'
          ? t(this.lang, 'puOrbRapidTag')
          : pu.kind === 'multishot'
          ? t(this.lang, 'puOrbMultiTag')
          : pu.kind === 'magnet'
          ? t(this.lang, 'puOrbMagnetTag')
          : pu.kind === 'shockwave'
          ? t(this.lang, 'puOrbWaveTag')
          : t(this.lang, 'puOrbPowerTag');

      ctx.save();
      ctx.translate(pu.x, pu.y);

      // Crisp despawn countdown arc around orb
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r + 4.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r + 4.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();

      ctx.save();
      ctx.scale(bob, bob);

      // Compact glowing energy orb aura
      ctx.fillStyle = glowRgba;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.2;
      ctx.beginPath();
      ctx.arc(0, 0, pu.r + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Spherical glowing orb body + specular rim glint
      ctx.fillStyle = 'rgba(12, 18, 34, 0.92)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(-3.6, -3.8, 2.0, 0, Math.PI * 2);
      ctx.fill();

      // Dual counter-orbiting energy sparks
      const orbitAng = this.timeElapsed * 3.6;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(Math.cos(orbitAng) * 12.5, Math.sin(orbitAng) * 12.5, 1.8, 0, Math.PI * 2);
      ctx.arc(Math.cos(orbitAng + Math.PI) * 12.5, Math.sin(orbitAng + Math.PI) * 12.5, 1.5, 0, Math.PI * 2);
      ctx.fill();

      // Clear center icon per orb kind
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (pu.kind === 'life_heal') {
        // Crisp glowing medical/life cross
        ctx.fillStyle = '#FDA4AF';
        ctx.fillRect(-1.8, -5.8, 3.6, 11.6);
        ctx.fillRect(-5.8, -1.8, 11.6, 3.6);
      } else if (pu.kind === 'speed_boost') {
        // Winged speed chevrons + spark dot
        ctx.beginPath();
        ctx.moveTo(-4.8, -4.5);
        ctx.lineTo(0.2, 0);
        ctx.lineTo(-4.8, 4.5);
        ctx.moveTo(0.8, -4.5);
        ctx.lineTo(5.8, 0);
        ctx.lineTo(0.8, 4.5);
        ctx.stroke();
      } else if (pu.kind === 'shield_boost') {
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.lineTo(5.5, -3.5);
        ctx.lineTo(4.5, 3);
        ctx.lineTo(0, 6.5);
        ctx.lineTo(-4.5, 3);
        ctx.lineTo(-5.5, -3.5);
        ctx.closePath();
        ctx.stroke();
      } else if (pu.kind === 'multishot') {
        // 3 diverging shot dots
        ctx.beginPath();
        ctx.arc(-4.5, 3.5, 2.1, 0, Math.PI * 2);
        ctx.arc(0, -4.5, 2.3, 0, Math.PI * 2);
        ctx.arc(4.5, 3.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (pu.kind === 'rapid_fire') {
        ctx.beginPath();
        ctx.moveTo(-4, -5);
        ctx.lineTo(1, 0);
        ctx.lineTo(-4, 5);
        ctx.moveTo(1, -5);
        ctx.lineTo(6, 0);
        ctx.lineTo(1, 5);
        ctx.stroke();
      } else if (pu.kind === 'magnet') {
        ctx.beginPath();
        ctx.arc(0, 1, 5.5, Math.PI, 0, false);
        ctx.lineTo(5.5, 6);
        ctx.moveTo(-5.5, 1);
        ctx.lineTo(-5.5, 6);
        ctx.stroke();
      } else if (pu.kind === 'shockwave') {
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // 4-point radiant power star/burst for Bullet Power Orb
        ctx.beginPath();
        ctx.moveTo(0, -6.8);
        ctx.lineTo(2.1, -2.1);
        ctx.lineTo(6.8, 0);
        ctx.lineTo(2.1, 2.1);
        ctx.lineTo(0, 6.8);
        ctx.lineTo(-2.1, 2.1);
        ctx.lineTo(-6.8, 0);
        ctx.lineTo(-2.1, -2.1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Floating UPGRADE tag above weapon upgrade drops
      if (pu.kind === 'overcharge' || pu.kind === 'multishot' || pu.kind === 'rapid_fire') {
        ctx.font = `800 8.5px ${MULTISCRIPT_FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(7, 11, 22, 0.94)';
        const topBadge =
          pu.kind === 'overcharge'
            ? t(this.lang, 'puUpgradeTag')
            : pu.kind === 'multishot'
            ? t(this.lang, 'puMultiTag')
            : t(this.lang, 'puRapidTag');
        ctx.strokeText(topBadge, 0, -(pu.r + 9));
        ctx.fillStyle = '#FEF08A';
        ctx.fillText(topBadge, 0, -(pu.r + 9));
      }

      // Crisp short label + remaining seconds beneath orb
      ctx.font = `700 9.5px ${MULTISCRIPT_FONT_STACK}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(7, 11, 22, 0.94)';
      const secs = Math.max(1, Math.ceil(pu.life));
      const label = `${tag} ${td(secs, this.lang)}${t(this.lang, 'secUnit')}`;
      ctx.strokeText(label, 0, pu.r + 16);
      ctx.fillStyle = color;
      ctx.fillText(label, 0, pu.r + 16);

      ctx.restore();
    }
  }

  private renderHazards(ctx: CanvasRenderingContext2D): void {
    for (const hz of this.hazards) {
      ctx.save();
      ctx.translate(hz.x, hz.y);
      if (hz.telegraph > 0) {
        const progress = 1 - hz.telegraph / hz.maxTelegraph;
        ctx.strokeStyle = hz.kind === 'lightning' ? 'rgba(56, 189, 248, 0.85)' : 'rgba(192, 132, 252, 0.7)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, hz.r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = hz.kind === 'lightning' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(168, 85, 247, 0.14)';
        ctx.beginPath();
        ctx.arc(0, 0, hz.r * progress, 0, Math.PI * 2);
        ctx.fill();
      } else if (hz.kind === 'mist') {
        const fade = Math.min(1, hz.active / 0.8);
        ctx.fillStyle = `rgba(139, 92, 246, ${0.07 * fade})`;
        ctx.beginPath();
        ctx.arc(0, 0, hz.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(168, 85, 247, ${0.72 * fade})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, hz.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(52, 211, 153, ${0.62 * fade})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, hz.r * 0.68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
  }

  private updateVersus(dt: number): void {
    this.updateVersusFighter(1, dt);
    this.updateVersusFighter(2, dt);

    // Prevent fighters from overlapping cleanly
    const dx = this.player2.x - this.player.x;
    const dy = this.player2.y - this.player.y;
    const dist = Math.hypot(dx, dy);
    const minSep = this.player.r + this.player2.r + 2;
    if (dist < minSep && dist > 0.001) {
      const overlap = (minSep - dist) * 0.5;
      const nx = dx / dist;
      const ny = dy / dist;
      this.player.x = Math.max(66, Math.min(PVP_W - 66, this.player.x - nx * overlap));
      this.player.y = Math.max(66, Math.min(PVP_H - 66, this.player.y - ny * overlap));
      this.player2.x = Math.max(66, Math.min(PVP_W - 66, this.player2.x + nx * overlap));
      this.player2.y = Math.max(66, Math.min(PVP_H - 66, this.player2.y + ny * overlap));
    }

    this.updateVersusPowerUps(dt);
    this.updateVersusProjectiles(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Decay lantern trails
    for (let i = this.lanternTrail.length - 1; i >= 0; i--) {
      this.lanternTrail[i].life -= dt;
      if (this.lanternTrail[i].life <= 0) this.releaseTrailPointAt(this.lanternTrail, i);
    }
    for (let i = this.p2LanternTrail.length - 1; i >= 0; i--) {
      this.p2LanternTrail[i].life -= dt;
      if (this.p2LanternTrail[i].life <= 0) this.releaseTrailPointAt(this.p2LanternTrail, i);
    }

    for (const dm of this.dustMotes) {
      dm.x += dm.vx * dt;
      dm.y += (dm.vy + Math.sin(this.timeElapsed * 1.4 + dm.phase) * 8) * dt;
      if (dm.x > PVP_W) dm.x = 0;
      if (dm.y < 0) dm.y = PVP_H;
      if (dm.y > PVP_H) dm.y = 0;
    }

    this.camX = PVP_W / 2;
    this.camY = PVP_H / 2;

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.05) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private updateOnlineVersus(dt: number): void {
    // Read single-player inputs for the local user and forward to server
    if (this.versusWinner === null) {
      let mx = this.touchMoveVec.x;
      let my = this.touchMoveVec.y;
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) my -= 1;
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) my += 1;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) mx -= 1;
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) mx += 1;
      const mag = Math.hypot(mx, my);
      if (mag > 1) {
        mx /= mag;
        my /= mag;
      }

      const wantStrike = this.strikeBuffer > 0 || this.strikeHeld;
      const wantDash = this.dashBuffer > 0;
      const wantGuard = this.guardBuffer > 0;
      if (wantStrike) this.strikeBuffer = 0;
      if (wantDash) this.dashBuffer = 0;
      if (wantGuard) this.guardBuffer = 0;

      this.onlineInputSendTimer += dt;
      const movedChanged =
        Math.abs(mx - this.onlineLastSentMx) > 0.015 || Math.abs(my - this.onlineLastSentMy) > 0.015;

      if (wantStrike || wantDash || wantGuard || movedChanged || this.onlineInputSendTimer >= 0.024) {
        this.onlineInputSendTimer = 0;
        this.onlineLastSentMx = mx;
        this.onlineLastSentMy = my;
        this.callbacks.onOnlineInput?.({
          mx: Math.round(mx * 100) / 100,
          my: Math.round(my * 100) / 100,
          strike: wantStrike,
          dash: wantDash,
          guard: wantGuard,
        });
      }
    }

    // Smooth sub-tick fighter position interpolation
    const posLerp = 1 - Math.exp(-34 * dt);
    this.player.x += (this.onlineTargetP1.x - this.player.x) * posLerp;
    this.player.y += (this.onlineTargetP1.y - this.player.y) * posLerp;
    this.player2.x += (this.onlineTargetP2.x - this.player2.x) * posLerp;
    this.player2.y += (this.onlineTargetP2.y - this.player2.y) * posLerp;

    // Extrapolate projectiles smoothly between 30Hz server ticks
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    this.trailSpawnTimer += dt;
    if (this.trailSpawnTimer >= 0.045) {
      this.trailSpawnTimer = 0;
      if (Math.hypot(this.player.vx, this.player.vy) > 40) {
        this.pushTrailPoint(this.lanternTrail, 14, this.player.x, this.player.y, 0.36);
      }
      if (Math.hypot(this.player2.vx, this.player2.vy) > 40) {
        this.pushTrailPoint(this.p2LanternTrail, 14, this.player2.x, this.player2.y, 0.36);
      }
    }
    for (let i = this.lanternTrail.length - 1; i >= 0; i--) {
      this.lanternTrail[i].life -= dt;
      if (this.lanternTrail[i].life <= 0) this.releaseTrailPointAt(this.lanternTrail, i);
    }
    for (let i = this.p2LanternTrail.length - 1; i >= 0; i--) {
      this.p2LanternTrail[i].life -= dt;
      if (this.p2LanternTrail[i].life <= 0) this.releaseTrailPointAt(this.p2LanternTrail, i);
    }

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    for (const dm of this.dustMotes) {
      dm.x += dm.vx * dt;
      dm.y += (dm.vy + Math.sin(this.timeElapsed * 1.4 + dm.phase) * 8) * dt;
      if (dm.x > PVP_W) dm.x = 0;
      if (dm.y < 0) dm.y = PVP_H;
      if (dm.y > PVP_H) dm.y = 0;
    }

    this.camX = PVP_W / 2;
    this.camY = PVP_H / 2;
  }

  private updateVersusFighter(num: 1 | 2, dt: number): void {
    const f = num === 1 ? this.player : this.player2;
    const foe = num === 1 ? this.player2 : this.player;

    f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    f.strikeCooldown = Math.max(0, f.strikeCooldown - dt);
    f.strikeAnimTimer = Math.max(0, f.strikeAnimTimer - dt);
    f.hurtFlash = Math.max(0, f.hurtFlash - dt);
    f.pulseWaveTimer = Math.max(0, f.pulseWaveTimer - dt);
    f.guardTimer = Math.max(0, f.guardTimer - dt);
    f.guardCooldown = Math.max(0, f.guardCooldown - dt);
    f.shieldRegenDelay = Math.max(0, f.shieldRegenDelay - dt);
    f.overchargeTimer = Math.max(0, f.overchargeTimer - dt);
    f.rapidFireTimer = Math.max(0, f.rapidFireTimer - dt);
    f.multishotTimer = Math.max(0, f.multishotTimer - dt);

    if (f.shieldRegenDelay <= 0 && f.shield < f.maxShield) {
      f.shield = Math.min(f.maxShield, f.shield + 6.5 * dt);
    }

    f.squashX += (1 - f.squashX) * (1 - Math.exp(-16 * dt));
    f.squashY += (1 - f.squashY) * (1 - Math.exp(-16 * dt));

    if (f.dashCharges < f.maxDashCharges) {
      f.dashRecharge += dt;
      if (f.dashRecharge >= f.dashRechargeTime) {
        f.dashCharges++;
        f.dashRecharge = 0;
      }
    }

    let mx = num === 1 ? this.touchMoveVec.x : this.p2TouchMoveVec.x;
    let my = num === 1 ? this.touchMoveVec.y : this.p2TouchMoveVec.y;

    if (num === 1) {
      if (this.heldKeys.has('KeyW')) my -= 1;
      if (this.heldKeys.has('KeyS')) my += 1;
      if (this.heldKeys.has('KeyA')) mx -= 1;
      if (this.heldKeys.has('KeyD')) mx += 1;
    } else {
      if (this.heldKeys.has('ArrowUp')) my -= 1;
      if (this.heldKeys.has('ArrowDown')) my += 1;
      if (this.heldKeys.has('ArrowLeft')) mx -= 1;
      if (this.heldKeys.has('ArrowRight')) mx += 1;
    }

    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }

    const distToFoe = Math.hypot(foe.x - f.x, foe.y - f.y);
    const PVP_AUTO_RANGE = 880;

    // Face opponent cleanly with predictive tracking when in combat range, otherwise movement direction
    if (distToFoe <= PVP_AUTO_RANGE + 140) {
      const targetAngle = this.computePredictiveAimAngle(f.x, f.y, foe.x, foe.y, foe.vx, foe.vy, 950);
      const diff = this.normalizeAngle(targetAngle - f.facingAngle);
      f.facingAngle = this.normalizeAngle(f.facingAngle + diff * (1 - Math.exp(-36 * dt)));
    } else if (mag > 0.1) {
      const targetAngle = Math.atan2(my, mx);
      const diff = this.normalizeAngle(targetAngle - f.facingAngle);
      f.facingAngle = this.normalizeAngle(f.facingAngle + diff * (1 - Math.exp(-26 * dt)));
    }

    if (num === 1) {
      this.dashCritWindow = Math.max(0, this.dashCritWindow - dt);
    } else {
      this.p2DashCritWindow = Math.max(0, this.p2DashCritWindow - dt);
    }

    const dashRequested = num === 1 ? this.dashBuffer > 0 : this.p2DashBuffer > 0;
    if (dashRequested && f.dashCharges > 0 && f.dashTimer <= 0) {
      if (num === 1) {
        this.dashBuffer = 0;
        this.dashCritWindow = 0.4;
      } else {
        this.p2DashBuffer = 0;
        this.p2DashCritWindow = 0.4;
      }
      f.dashCharges--;
      f.dashTimer = 0.16;
      f.invulnTimer = Math.max(f.invulnTimer, 0.28);
      if (mag > 0.1) {
        f.dashDirX = mx;
        f.dashDirY = my;
      } else {
        f.dashDirX = Math.cos(f.facingAngle);
        f.dashDirY = Math.sin(f.facingAngle);
      }
      f.squashX = 1.38;
      f.squashY = 0.72;
      soundEngine.playDash();

      for (let i = 0; i < 8; i++) {
        this.spawnParticle({
          x: f.x,
          y: f.y,
          vx: -f.dashDirX * (120 + Math.random() * 120) + (Math.random() - 0.5) * 70,
          vy: -f.dashDirY * (120 + Math.random() * 120) + (Math.random() - 0.5) * 70,
          size: 4.5,
          maxLife: 0.34,
          color: num === 1 ? '#FDE68A' : '#FDA4AF',
          alpha: 0.85,
          kind: 'spark',
        });
      }
    }

    if (f.dashTimer > 0) {
      f.dashTimer -= dt;
      if (num === 1) this.dashCritWindow = 0.26;
      else this.p2DashCritWindow = 0.26;
      const dashSpeed = 2080;
      f.vx = f.dashDirX * dashSpeed;
      f.vy = f.dashDirY * dashSpeed;

      if (Math.random() < 0.85) {
        this.spawnParticle({
          x: f.x,
          y: f.y,
          vx: 0,
          vy: 0,
          size: f.r,
          maxLife: 0.22,
          color: num === 1 ? '#F59E0B' : '#F43F5E',
          alpha: 0.48,
          kind: 'afterimage',
          angle: f.facingAngle,
        });
      }
    } else {
      const activeBundle = num === 1 ? this.equippedBundle : this.opponentBundle;
      const moveSpeed = 1160 * (this.mode === 'VERSUS' ? activeBundle.moveSpeedMult : 1);
      const accelRate = activeBundle.moveSpeedMult >= 1.3 ? 94 : 76;
      const accel = 1 - Math.exp(-accelRate * dt);
      f.vx += (mx * moveSpeed - f.vx) * accel;
      f.vy += (my * moveSpeed - f.vy) * accel;
    }

    // Lantern trail
    if (num === 1) {
      this.trailSpawnTimer -= dt;
      if (this.trailSpawnTimer <= 0 && (Math.hypot(f.vx, f.vy) > 45 || f.dashTimer > 0)) {
        this.trailSpawnTimer = 0.025;
        this.pushTrailPoint(
          this.lanternTrail,
          22,
          f.x + Math.cos(f.facingAngle) * (f.r + 3),
          f.y + Math.sin(f.facingAngle) * (f.r + 3),
          0.4
        );
      }
    } else {
      this.p2TrailSpawnTimer -= dt;
      if (this.p2TrailSpawnTimer <= 0 && (Math.hypot(f.vx, f.vy) > 45 || f.dashTimer > 0)) {
        this.p2TrailSpawnTimer = 0.025;
        this.pushTrailPoint(
          this.p2LanternTrail,
          22,
          f.x + Math.cos(f.facingAngle) * (f.r + 3),
          f.y + Math.sin(f.facingAngle) * (f.r + 3),
          0.4
        );
      }
    }

    f.x += f.vx * dt;
    f.y += f.vy * dt;

    f.x = Math.max(66, Math.min(PVP_W - 66, f.x));
    f.y = Math.max(66, Math.min(PVP_H - 66, f.y));

    for (const pil of this.pillars) {
      const pdx = f.x - pil.x;
      const pdy = f.y - pil.y;
      const pdist = Math.hypot(pdx, pdy);
      const minDist = f.r + pil.r;
      if (pdist < minDist && pdist > 0.001) {
        const push = minDist - pdist;
        f.x += (pdx / pdist) * push;
        f.y += (pdy / pdist) * push;
      }
    }

    const guardReq = num === 1 ? this.guardBuffer > 0 : this.p2GuardBuffer > 0;
    if (guardReq && f.guardCooldown <= 0) {
      if (num === 1) this.guardBuffer = 0;
      else this.p2GuardBuffer = 0;
      this.activateVersusGuard(num);
    }

    const strikeReq = num === 1 ? this.strikeBuffer > 0 || this.strikeHeld : this.p2StrikeBuffer > 0 || this.p2StrikeHeld;
    if (strikeReq && f.strikeCooldown <= 0) {
      if (num === 1) this.strikeBuffer = 0;
      else this.p2StrikeBuffer = 0;
      this.performVersusStrike(num);
    }

    // Continuous front auto-fire toward opponent when within range
    if (num === 1) {
      this.autoFireCooldown = Math.max(0, this.autoFireCooldown - dt);
      if (distToFoe <= PVP_AUTO_RANGE && this.autoFireCooldown <= 0 && f.hp > 0 && foe.hp > 0) {
        this.fireVersusAutoShot(1);
      }
    } else {
      this.p2AutoFireCooldown = Math.max(0, this.p2AutoFireCooldown - dt);
      if (distToFoe <= PVP_AUTO_RANGE && this.p2AutoFireCooldown <= 0 && f.hp > 0 && foe.hp > 0) {
        this.fireVersusAutoShot(2);
      }
    }
  }

  private fireVersusAutoShot(num: 1 | 2): void {
    const f = num === 1 ? this.player : this.player2;
    const foe = num === 1 ? this.player2 : this.player;
    const isOvercharged = f.overchargeTimer > 0;
    const isRapid = f.rapidFireTimer > 0;
    const isMultishot = f.multishotTimer > 0;
    const useBundle = this.mode === 'VERSUS';
    const bundle = num === 1 ? this.equippedBundle : this.opponentBundle;

    const vsVisualStyle: ProjectileVisualStyle = useBundle
      ? resolveBundleProjectileStyle(bundle)
      : isOvercharged
      ? 'shock_orb'
      : 'twin_needle';
    const vsProfile = getProjectilePowerProfile(vsVisualStyle);
    const pvpStyleMult = 0.94 + (vsProfile.powerMult - 1) * 0.72;
    const bulletSpeed =
      (isOvercharged || isRapid || isMultishot ? 1020 : 920) *
      (useBundle ? bundle.bulletSpeedMult : 1) *
      vsProfile.speedFactor;
    const shotAngle = this.computePredictiveAimAngle(f.x, f.y, foe.x, foe.y, foe.vx, foe.vy, bulletSpeed);

    const muzzleX = f.x + Math.cos(shotAngle) * (f.r + 5);
    const muzzleY = f.y + Math.sin(shotAngle) * (f.r + 5);
    const perpX = -Math.sin(shotAngle);
    const perpY = Math.cos(shotAngle);

    const isTwinHugeVs = useBundle && (bundle.abilityType === 'twin_huge_bombs' || getBundlePowerTier(bundle) === 50);
    let shotCount: number;
    if (isTwinHugeVs) {
      shotCount = 2;
    } else if (useBundle && (bundle.abilityType !== 'balanced_spread' || bundle.baseShots >= 8)) {
      shotCount = Math.min(20, Math.max(9, bundle.baseShots + 2) + (isMultishot ? 2 : 0) + (isOvercharged ? 1 : 0));
    } else {
      const bonusAuto = (isMultishot ? 2 : 0) + (isOvercharged ? 1 : 0) + (isRapid ? 1 : 0);
      shotCount = Math.min(10, Math.max(useBundle ? Math.max(5, bundle.baseShots) : 5, 5) + bonusAuto);
    }

    const dmgScale = useBundle
      ? isTwinHugeVs
        ? 0.24
        : bundle.featured
        ? shotCount >= 8
          ? Math.min(1, 3.85 / shotCount)
          : 1
        : Math.min(0.98, Math.max(0.66, 0.88 / Math.max(0.68, bundle.fireRateMult)))
      : 1;
    const pvpBundleDmg = bundle.damageMult / getBundlePowerTier(bundle);
    const dmg = Math.max(
      3,
      Math.round(
        (8 + (isMultishot ? 2 : 0) + (isOvercharged ? 4 : 0)) *
          (useBundle ? pvpBundleDmg * dmgScale : 1) *
          pvpStyleMult
      )
    );
    const color = isMultishot
      ? '#22D3EE'
      : useBundle
      ? bundle.projectileColor
      : num === 1
      ? isRapid
        ? '#FB923C'
        : '#FBBF24'
      : isRapid
      ? '#F472B6'
      : '#FB7185';

    const totalSpreadRad = useBundle
      ? bundle.spreadDeg >= 359
        ? Math.PI * 2
        : (Math.max(bundle.spreadDeg, shotCount >= 6 ? 34 : bundle.spreadDeg) * Math.PI) / 180
      : 0.34;
    const isRing = useBundle && bundle.spreadDeg >= 359;
    const bounces = useBundle ? bundle.bounceCount : 0;
    const vortexSpin = useBundle ? (bundle.vortexSpin ?? 0) : 0;

    const vsPattern = useBundle ? (bundle.volleyPattern ?? 'standard') : 'standard';
    const vsLatScale = Math.min(1.5, Math.max(1, f.r / 20));
    const vsBp = useBundle ? bundle.bombProfile : undefined;
    for (let idx = 0; idx < shotCount; idx++) {
      let ang = shotAngle;
      let lat = 0;
      let speedScale = 1;
      let isSideShot = false;
      if (isTwinHugeVs && shotCount === 2) {
        const side = idx === 0 ? -1 : 1;
        ang = shotAngle + side * 0.065;
        lat = side * Math.max(16, f.r * 0.54);
        isSideShot = true;
      } else if (isRing) {
        ang = shotAngle + (idx / shotCount) * Math.PI * 2;
        isSideShot = idx % 2 === 1;
      } else if (shotCount > 1) {
        if (vsPattern === 'twin_arc') {
          const half = Math.ceil(shotCount / 2);
          const side = idx % 2 === 0 ? -1 : 1;
          const slot = Math.floor(idx / 2);
          const subT = half > 1 ? slot / (half - 1) : 0.5;
          ang = shotAngle + side * (0.045 + (subT - 0.12) * totalSpreadRad * 0.48);
          lat = side * (4.5 + subT * 11) * vsLatScale;
          speedScale = 1.05 - subT * 0.08;
          isSideShot = shotCount >= 3 && subT >= 0.45;
        } else if (vsPattern === 'alternating_stagger') {
          const t = idx / (shotCount - 1) - 0.5;
          const isInner = idx % 2 === 0;
          ang = shotAngle + t * totalSpreadRad * (isInner ? 0.72 : 1.06);
          lat = t * Math.min(18, shotCount * 1.8) * vsLatScale;
          speedScale = isInner ? 1.12 : 0.93;
          isSideShot = shotCount >= 3 && Math.abs(t) >= 0.25;
        } else {
          const t = idx / (shotCount - 1) - 0.5;
          ang = shotAngle + t * totalSpreadRad;
          lat = t * Math.min(18, shotCount * 2.0) * vsLatScale;
          isSideShot = shotCount >= 3 && Math.abs(t) >= 0.25;
        }
      }

      const isLargeBomb = vsBp ? isLargeBombSlot(vsBp.pattern, idx, shotCount) : false;
      const sidePowerMult = isSideShot ? (vsBp ? 1.05 : 1.09) : 1;
      const shotR =
        (vsBp
          ? isLargeBomb
            ? vsBp.largeRadius
            : vsBp.smallRadius
          : useBundle
          ? bundle.bulletRadius
          : isOvercharged || isMultishot
          ? 5.8
          : 5.0) * (isSideShot ? 1.04 : 1);
      const shotSpd =
        bulletSpeed *
        speedScale *
        (vsBp ? (isLargeBomb ? vsBp.largeSpeedMult : vsBp.smallSpeedMult) : 1);
      const shotDmg = Math.max(
        3,
        Math.round((vsBp ? dmg * (isLargeBomb ? vsBp.largeDamageMult : vsBp.smallDamageMult) : dmg) * sidePowerMult)
      );
      const shotSplash = vsBp
        ? Math.round((isLargeBomb ? vsBp.largeSplash : vsBp.smallSplash) * 0.75)
        : 0;

      this.pushProjectile({
        x: isRing ? f.x + Math.cos(ang) * (f.r + 4) : muzzleX + perpX * lat,
        y: isRing ? f.y + Math.sin(ang) * (f.r + 4) : muzzleY + perpY * lat,
        vx: Math.cos(ang) * shotSpd,
        vy: Math.sin(ang) * shotSpd,
        r: shotR,
        fromPlayer: true,
        owner: num === 1 ? 'p1' : 'p2',
        isAuto: true,
        damage: shotDmg,
        life: bounces > 0 ? 1.4 : 0.92,
        color,
        bouncesLeft: bounces > 0 ? bounces : undefined,
        homingRate: useBundle && bundle.homingTurnRate > 0 ? bundle.homingTurnRate * 0.75 : undefined,
        splashRadius: shotSplash > 0 ? shotSplash : undefined,
        waveAmp: useBundle && bundle.waveAmp > 0 ? bundle.waveAmp * (idx % 2 === 0 ? 1 : -1) : undefined,
        waveFreq: useBundle && bundle.waveFreq > 0 ? bundle.waveFreq : undefined,
        waveAge: useBundle && bundle.waveAmp > 0 ? idx * 0.45 : undefined,
        vortexSpin: vortexSpin !== 0 ? vortexSpin * (idx % 2 === 0 ? 1 : -1) : undefined,
        isBomb: vsBp ? true : undefined,
        isLargeBomb: vsBp ? isLargeBomb : undefined,
        secondaryColor: useBundle ? (bundle.dualToneColor ?? (getBundlePowerTier(bundle) === 25 ? bundle.trimColor : undefined)) : undefined,
        twinStream: useBundle ? bundle.twinStream : undefined,
        visualStyle: vsVisualStyle,
      });
    }

    const baseCd = (isOvercharged ? 0.105 : 0.132) / (useBundle ? Math.max(0.72, bundle.fireRateMult) : 1);
    const cd = baseCd / (isRapid ? 1.65 : 1);
    if (num === 1) this.autoFireCooldown = cd;
    else this.p2AutoFireCooldown = cd;
    soundEngine.playAutoShot();
  }

  private activateVersusGuard(num: 1 | 2): void {
    const f = num === 1 ? this.player : this.player2;
    const ownerTag = num === 1 ? 'p1' : 'p2';
    f.guardTimer = 1.05;
    f.guardCooldown = f.guardMaxCooldown;
    f.shield = Math.min(f.maxShield, f.shield + 10);
    soundEngine.playShieldBlock();

    this.spawnParticle({
      x: f.x,
      y: f.y,
      vx: 0,
      vy: 0,
      size: 62,
      maxLife: 0.3,
      color: num === 1 ? '#38BDF8' : '#F472B6',
      alpha: 0.85,
      kind: 'ring',
    });
    this.burstSparks(f.x, f.y, num === 1 ? '#7DD3FC' : '#FBCFE8', 10);

    // Reflect nearby enemy-player bolts back as ours!
    for (const proj of this.projectiles) {
      if (proj.owner === ownerTag) continue;
      if (Math.hypot(proj.x - f.x, proj.y - f.y) <= 84) {
        proj.owner = ownerTag;
        proj.damage = Math.max(18, proj.damage * 2);
        proj.color = num === 1 ? '#FDE047' : '#F472B6';
        proj.life = 1.6;
        const ang = Math.atan2(proj.y - f.y, proj.x - f.x);
        const spd = Math.hypot(proj.vx, proj.vy) * 1.45;
        proj.vx = Math.cos(ang) * spd;
        proj.vy = Math.sin(ang) * spd;
        soundEngine.playDeflect();
      }
    }
  }

  private performVersusStrike(num: 1 | 2): void {
    const f = num === 1 ? this.player : this.player2;
    const foe = num === 1 ? this.player2 : this.player;
    const ownerTag = num === 1 ? 'p1' : 'p2';
    const isDashCrit = num === 1 ? this.dashCritWindow > 0 : this.p2DashCritWindow > 0;
    const isOvercharged = f.overchargeTimer > 0;
    const isRapid = f.rapidFireTimer > 0;
    const isMultishot = f.multishotTimer > 0;
    if (num === 1) this.dashCritWindow = 0;
    else this.p2DashCritWindow = 0;

    f.strikeCooldown = isOvercharged || isRapid ? 0.13 : 0.19;
    f.strikeAnimTimer = 0.2;
    f.strikeAngle = f.facingAngle;
    f.squashX = isDashCrit || isOvercharged ? 1.35 : 1.24;
    f.squashY = isDashCrit || isOvercharged ? 0.75 : 0.82;

    f.x = Math.max(66, Math.min(PVP_W - 66, f.x + Math.cos(f.strikeAngle) * (isDashCrit ? 15 : 9)));
    f.y = Math.max(66, Math.min(PVP_H - 66, f.y + Math.sin(f.strikeAngle) * (isDashCrit ? 15 : 9)));
    for (const pil of this.pillars) {
      const pdx = f.x - pil.x;
      const pdy = f.y - pil.y;
      const pdist = Math.hypot(pdx, pdy);
      const minDist = f.r + pil.r;
      if (pdist < minDist && pdist > 0.001) {
        f.x += (pdx / pdist) * (minDist - pdist);
        f.y += (pdy / pdist) * (minDist - pdist);
      }
    }

    soundEngine.playStrike();
    if (isDashCrit) soundEngine.playCritStrike();

    const reach = 98 * (isDashCrit ? 1.12 : 1) * (isOvercharged ? 1.14 : 1);
    const coneHalf = Math.PI * 0.5;
    let hitSomething = false;

    // Close-quarters melee hit against opponent
    const dx = foe.x - f.x;
    const dy = foe.y - f.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= reach + foe.r) {
      const angleTo = Math.atan2(dy, dx);
      const diff = Math.abs(this.normalizeAngle(angleTo - f.strikeAngle));
      if (diff <= coneHalf || dist < f.r + foe.r + 12) {
        let dmg = 85;
        if (isDashCrit) dmg = Math.round(dmg * 1.4);
        if (isOvercharged) dmg = Math.round(dmg * 1.35);
        if (isMultishot) dmg = Math.round(dmg * 1.15);
        this.hurtVersusFighter(num === 1 ? 2 : 1, dmg, angleTo);
        hitSomething = true;
      }
    }

    // Deflect opposing projectiles in strike arc
    for (const proj of this.projectiles) {
      if (proj.owner === ownerTag) continue;
      const pdx = proj.x - f.x;
      const pdy = proj.y - f.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist <= reach + proj.r + 12) {
        const angleTo = Math.atan2(pdy, pdx);
        const diff = Math.abs(this.normalizeAngle(angleTo - f.strikeAngle));
        if (diff <= coneHalf + 0.2) {
          proj.owner = ownerTag;
          proj.damage = Math.max(18, Math.round(proj.damage * 1.6));
          proj.color = num === 1 ? '#FDE047' : '#F472B6';
          proj.life = 1.6;
          const speed = Math.hypot(proj.vx, proj.vy) * 1.45;
          proj.vx = Math.cos(f.strikeAngle) * speed;
          proj.vy = Math.sin(f.strikeAngle) * speed;
          hitSomething = true;
          soundEngine.playDeflect();
          this.burstSparks(proj.x, proj.y, proj.color, 8);
        }
      }
    }

    // Launch manual spread energy bolts forward
    const useBundle = this.mode === 'VERSUS';
    const bundle = num === 1 ? this.equippedBundle : this.opponentBundle;
    const muzzleX = f.x + Math.cos(f.strikeAngle) * (f.r + 6);
    const muzzleY = f.y + Math.sin(f.strikeAngle) * (f.r + 6);
    const perpX = -Math.sin(f.strikeAngle);
    const perpY = Math.cos(f.strikeAngle);
    const bonusCount =
      (isMultishot ? 1 : 0) + (isOvercharged ? 1 : 0) + (isRapid ? 1 : 0) + (isDashCrit ? 1 : 0);

    const isTwinHugeVsStrike = useBundle && (bundle.abilityType === 'twin_huge_bombs' || getBundlePowerTier(bundle) === 50);
    let manualCount = Math.min(8, 5 + bonusCount);
    let totalSpreadRad = 0.36;
    let isRing = false;
    if (isTwinHugeVsStrike) {
      manualCount = 2;
      totalSpreadRad = (bundle.spreadDeg * Math.PI) / 180;
    } else if (useBundle && (bundle.abilityType !== 'balanced_spread' || bundle.baseShots >= 8)) {
      manualCount = Math.min(20, Math.max(10, bundle.baseShots + 2) + (isMultishot ? 2 : 0) + (isOvercharged || isDashCrit ? 1 : 0));
      totalSpreadRad =
        bundle.spreadDeg >= 359
          ? Math.PI * 2
          : (Math.max(bundle.spreadDeg, 36) * Math.PI) / 180;
      isRing = bundle.spreadDeg >= 359;
    }

    const vsStrikeBp = useBundle ? bundle.bombProfile : undefined;
    const vsStrikeVisualStyle: ProjectileVisualStyle = useBundle
      ? resolveBundleProjectileStyle(bundle)
      : isOvercharged || isDashCrit
      ? 'shock_orb'
      : 'pierce_bolt';
    const vsStrikeProfile = getProjectilePowerProfile(vsStrikeVisualStyle);
    const pvpStrikeStyleMult = 0.94 + (vsStrikeProfile.powerMult - 1) * 0.72;

    const manualSpeed =
      (isOvercharged || isDashCrit || isMultishot ? 990 : 900) *
      (useBundle ? bundle.bulletSpeedMult : 1) *
      vsStrikeProfile.speedFactor;
    let orbDmg = 13;
    if (isDashCrit) orbDmg = 18;
    if (isOvercharged) orbDmg = 19;
    if (isMultishot) orbDmg += 4;
    if (useBundle) {
      const burstScale = isTwinHugeVsStrike
        ? 0.22
        : bundle.featured
        ? manualCount >= 8
          ? Math.min(1, 3.35 / manualCount)
          : 1
        : Math.min(0.98, Math.max(0.66, 0.88 / Math.max(0.68, bundle.fireRateMult)));
      const pvpBundleDmg = bundle.damageMult / getBundlePowerTier(bundle);
      orbDmg = Math.max(3, Math.round(orbDmg * pvpBundleDmg * burstScale * pvpStrikeStyleMult));
    } else {
      orbDmg = Math.max(3, Math.round(orbDmg * pvpStrikeStyleMult));
    }

    const pattern =
      !useBundle || (bundle.abilityType === 'balanced_spread' && bundle.baseShots < 8)
        ? MANUAL_SPREAD_PATTERNS[manualCount] ?? null
        : null;

    const projColor = isMultishot
      ? '#22D3EE'
      : useBundle
      ? bundle.projectileColor
      : num === 1
      ? isDashCrit
        ? '#FDE047'
        : '#F59E0B'
      : isDashCrit
      ? '#FBCFE8'
      : '#F43F5E';

    const bounces = useBundle ? bundle.bounceCount : 0;
    const vortexSpin = useBundle ? (bundle.vortexSpin ?? 0) : 0;
    const vsStrikePattern = useBundle ? (bundle.volleyPattern ?? 'standard') : 'standard';
    const vsStrikeLatScale = Math.min(1.5, Math.max(1, f.r / 20));

    for (let idx = 0; idx < manualCount; idx++) {
      let ang = f.strikeAngle;
      let lat = 0;
      let speedScale = 1;
      let isSideShot = false;
      if (isTwinHugeVsStrike && manualCount === 2) {
        const side = idx === 0 ? -1 : 1;
        ang = f.strikeAngle + side * 0.065;
        lat = side * Math.max(16, f.r * 0.54);
        isSideShot = true;
      } else if (pattern) {
        ang = f.strikeAngle + pattern.angles[idx];
        lat = pattern.offsets[idx];
        isSideShot = manualCount >= 3 && Math.abs(pattern.angles[idx]) >= 0.13;
      } else if (isRing) {
        ang = f.strikeAngle + (idx / manualCount) * Math.PI * 2;
        isSideShot = idx % 2 === 1;
      } else if (manualCount > 1) {
        if (vsStrikePattern === 'twin_arc') {
          const half = Math.ceil(manualCount / 2);
          const side = idx % 2 === 0 ? -1 : 1;
          const slot = Math.floor(idx / 2);
          const subT = half > 1 ? slot / (half - 1) : 0.5;
          ang = f.strikeAngle + side * (0.045 + (subT - 0.12) * totalSpreadRad * 0.48);
          lat = side * (4.5 + subT * 12) * vsStrikeLatScale;
          speedScale = 1.05 - subT * 0.08;
          isSideShot = manualCount >= 3 && subT >= 0.45;
        } else if (vsStrikePattern === 'alternating_stagger') {
          const t = idx / (manualCount - 1) - 0.5;
          const isInner = idx % 2 === 0;
          ang = f.strikeAngle + t * totalSpreadRad * (isInner ? 0.72 : 1.06);
          lat = t * Math.min(20, manualCount * 1.8) * vsStrikeLatScale;
          speedScale = isInner ? 1.12 : 0.93;
          isSideShot = manualCount >= 3 && Math.abs(t) >= 0.25;
        } else {
          const t = idx / (manualCount - 1) - 0.5;
          ang = f.strikeAngle + t * totalSpreadRad;
          lat = t * Math.min(20, manualCount * 2.0) * vsStrikeLatScale;
          isSideShot = manualCount >= 3 && Math.abs(t) >= 0.25;
        }
      }

      const isLargeBomb = vsStrikeBp ? isLargeBombSlot(vsStrikeBp.pattern, idx, manualCount) : false;
      const sidePowerMult = isSideShot ? (vsStrikeBp ? 1.05 : 1.09) : 1;
      const shotR =
        (vsStrikeBp
          ? isLargeBomb
            ? vsStrikeBp.largeRadius * 1.06
            : vsStrikeBp.smallRadius * 1.06
          : useBundle
          ? bundle.bulletRadius + 0.8
          : isOvercharged || isDashCrit || isMultishot
          ? 6.8
          : 6) * (isSideShot ? 1.04 : 1);
      const shotSpd =
        manualSpeed *
        speedScale *
        (vsStrikeBp ? (isLargeBomb ? vsStrikeBp.largeSpeedMult : vsStrikeBp.smallSpeedMult) : 1);
      const shotDmg = Math.max(
        3,
        Math.round((vsStrikeBp ? orbDmg * (isLargeBomb ? vsStrikeBp.largeDamageMult : vsStrikeBp.smallDamageMult) : orbDmg) * sidePowerMult)
      );
      const shotSplash = vsStrikeBp
        ? Math.round((isLargeBomb ? vsStrikeBp.largeSplash : vsStrikeBp.smallSplash) * 0.85)
        : 0;

      this.pushProjectile({
        x: isRing ? f.x + Math.cos(ang) * (f.r + 4) : muzzleX + perpX * lat,
        y: isRing ? f.y + Math.sin(ang) * (f.r + 4) : muzzleY + perpY * lat,
        vx: Math.cos(ang) * shotSpd,
        vy: Math.sin(ang) * shotSpd,
        r: shotR,
        fromPlayer: true,
        owner: ownerTag,
        isAuto: false,
        damage: shotDmg,
        life: bounces > 0 ? 1.45 : 1.05,
        color: projColor,
        bouncesLeft: bounces > 0 ? bounces : undefined,
        homingRate: useBundle && bundle.homingTurnRate > 0 ? bundle.homingTurnRate * 0.75 : undefined,
        splashRadius: shotSplash > 0 ? shotSplash : undefined,
        waveAmp: useBundle && bundle.waveAmp > 0 ? bundle.waveAmp * (idx % 2 === 0 ? 1 : -1) : undefined,
        waveFreq: useBundle && bundle.waveFreq > 0 ? bundle.waveFreq : undefined,
        waveAge: useBundle && bundle.waveAmp > 0 ? idx * 0.45 : undefined,
        vortexSpin: vortexSpin !== 0 ? vortexSpin * (idx % 2 === 0 ? 1 : -1) : undefined,
        isBomb: vsStrikeBp ? true : undefined,
        isLargeBomb: vsStrikeBp ? isLargeBomb : undefined,
        secondaryColor: useBundle ? (bundle.dualToneColor ?? (getBundlePowerTier(bundle) === 25 ? bundle.trimColor : undefined)) : undefined,
        twinStream: useBundle ? bundle.twinStream : undefined,
        visualStyle: vsStrikeVisualStyle,
      });
    }
    this.burstSparks(muzzleX, muzzleY, useBundle ? bundle.accentColor : num === 1 ? '#FDE68A' : '#FECDD3', 5);

    if (hitSomething) {
      this.shakeMag = Math.max(this.shakeMag, 8);
      soundEngine.playHit(true);
    }
  }

  private spawnRandomPvpPowerUp(rawX?: number, rawY?: number): void {
    if (this.powerUps.length >= 2) return;
    const kinds: PowerUpKind[] = ['multishot', 'multishot', 'overcharge', 'rapid_fire', 'shield_boost'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const pos =
      rawX !== undefined && rawY !== undefined
        ? { x: rawX, y: rawY }
        : this.pickSafeArenaPoint(18, PVP_W, PVP_H);
    const pu = this.powerUpPool.pop() ?? { kind, x: 0, y: 0, r: 18, life: 16, maxLife: 16, pulse: 0 };
    pu.kind = kind;
    pu.x = pos.x;
    pu.y = pos.y;
    pu.r = 18;
    pu.life = 16;
    pu.maxLife = 16;
    pu.pulse = 0;
    this.powerUps.push(pu);
  }

  private updateVersusPowerUps(dt: number): void {
    if (this.powerUps.length < 2) {
      this.powerUpSpawnTimer -= dt;
      if (this.powerUpSpawnTimer <= 0) {
        this.powerUpSpawnTimer = 7.5 + Math.random() * 3;
        this.spawnRandomPvpPowerUp();
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const pu = this.powerUps[i];
      pu.pulse += dt * 4.2;
      pu.life -= dt;
      if (pu.life <= 0) {
        this.releasePowerUpAt(i);
        continue;
      }

      const d1 = Math.hypot(this.player.x - pu.x, this.player.y - pu.y);
      const d2 = Math.hypot(this.player2.x - pu.x, this.player2.y - pu.y);
      const picker: 1 | 2 | null =
        d1 <= this.player.r + pu.r + 8 ? 1 : d2 <= this.player2.r + pu.r + 8 ? 2 : null;
      if (picker) {
        const puKind = pu.kind;
        const puX = pu.x;
        const puY = pu.y;
        this.releasePowerUpAt(i);
        const f = picker === 1 ? this.player : this.player2;
        soundEngine.playPowerUp();
        if (puKind === 'shield_boost') {
          f.shield = Math.min(f.maxShield, f.shield + 60);
          f.hp = Math.min(f.maxHp, f.hp + 75);
          this.burstSparks(puX, puY, '#38BDF8', 14);
          this.addFloatingText(puX, puY - 20, t(this.lang, 'puShield'), '#7DD3FC', 1.15);
        } else if (puKind === 'rapid_fire') {
          f.rapidFireTimer = 8.0;
          this.burstSparks(puX, puY, '#FB923C', 14);
          this.addFloatingText(puX, puY - 20, t(this.lang, 'puRapid'), '#FDBA74', 1.15);
        } else if (puKind === 'multishot') {
          f.multishotTimer = 9.0;
          this.burstSparks(puX, puY, '#22D3EE', 16);
          this.addFloatingText(puX, puY - 20, t(this.lang, 'puMulti'), '#67E8F9', 1.2);
        } else {
          f.overchargeTimer = 8.0;
          this.burstSparks(puX, puY, '#FACC15', 14);
          this.addFloatingText(puX, puY - 20, t(this.lang, 'puOvercharge'), '#FDE047', 1.15);
        }
      }
    }
  }

  private updateVersusProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      if (proj.life <= 0) {
        this.releaseProjectileAt(i);
        continue;
      }

      if (proj.vortexSpin && proj.vortexSpin !== 0) {
        const rot = proj.vortexSpin * dt;
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        const nvx = proj.vx * c - proj.vy * s;
        const nvy = proj.vx * s + proj.vy * c;
        proj.vx = nvx;
        proj.vy = nvy;
      }

      if (proj.homingRate && proj.homingRate > 0) {
        const foe = proj.owner === 'p1' ? this.player2 : this.player;
        const curAng = Math.atan2(proj.vy, proj.vx);
        const spd = Math.hypot(proj.vx, proj.vy);
        const desired = Math.atan2(foe.y - proj.y, foe.x - proj.x);
        const diff = this.normalizeAngle(desired - curAng);
        const maxTurn = proj.homingRate * dt;
        const nextAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
        proj.vx = Math.cos(nextAng) * spd;
        proj.vy = Math.sin(nextAng) * spd;
      }

      let moveVx = proj.vx;
      let moveVy = proj.vy;
      if (proj.waveAmp && proj.waveFreq) {
        proj.waveAge = (proj.waveAge ?? 0) + dt;
        const spd = Math.hypot(proj.vx, proj.vy) || 1;
        const perpX = -proj.vy / spd;
        const perpY = proj.vx / spd;
        const latSpeed = Math.cos(proj.waveAge * proj.waveFreq) * proj.waveAmp;
        moveVx += perpX * latSpeed;
        moveVy += perpY * latSpeed;
      }

      proj.x += moveVx * dt;
      proj.y += moveVy * dt;

      let hitWall = false;
      if (proj.x < 36 || proj.x > PVP_W - 36) {
        if (proj.bouncesLeft && proj.bouncesLeft > 0) {
          proj.x = Math.max(36, Math.min(PVP_W - 36, proj.x));
          proj.vx = -proj.vx;
          proj.bouncesLeft--;
        } else {
          hitWall = true;
        }
      }
      if (!hitWall && (proj.y < 36 || proj.y > PVP_H - 36)) {
        if (proj.bouncesLeft && proj.bouncesLeft > 0) {
          proj.y = Math.max(36, Math.min(PVP_H - 36, proj.y));
          proj.vy = -proj.vy;
          proj.bouncesLeft--;
        } else {
          hitWall = true;
        }
      }
      if (hitWall) {
        this.releaseProjectileAt(i);
        continue;
      }

      let hitPillar = false;
      for (const pil of this.pillars) {
        const dx = proj.x - pil.x;
        const dy = proj.y - pil.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= pil.r + proj.r) {
          if (proj.bouncesLeft && proj.bouncesLeft > 0 && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const dot = proj.vx * nx + proj.vy * ny;
            proj.vx -= 2 * dot * nx;
            proj.vy -= 2 * dot * ny;
            proj.x = pil.x + nx * (pil.r + proj.r + 2);
            proj.y = pil.y + ny * (pil.r + proj.r + 2);
            proj.bouncesLeft--;
          } else {
            this.burstSparks(proj.x, proj.y, proj.color, 5);
            this.releaseProjectileAt(i);
            hitPillar = true;
          }
          break;
        }
      }
      if (hitPillar) continue;

      if (proj.owner === 'p1') {
        const foe = this.player2;
        if (Math.hypot(proj.x - foe.x, proj.y - foe.y) <= foe.r + proj.r) {
          if (proj.splashRadius && proj.splashRadius > 0) {
            this.spawnParticle({
              x: proj.x,
              y: proj.y,
              vx: 0,
              vy: 0,
              size: proj.splashRadius,
              maxLife: proj.isLargeBomb ? 0.22 : 0.16,
              color: proj.color,
              alpha: proj.isLargeBomb ? 0.74 : 0.48,
              kind: 'ring',
            });
          }
          if (foe.invulnTimer <= 0) {
            this.hurtVersusFighter(2, proj.damage, Math.atan2(proj.vy, proj.vx));
          }
          this.releaseProjectileAt(i);
        }
      } else if (proj.owner === 'p2') {
        const foe = this.player;
        if (Math.hypot(proj.x - foe.x, proj.y - foe.y) <= foe.r + proj.r) {
          if (proj.splashRadius && proj.splashRadius > 0) {
            this.spawnParticle({
              x: proj.x,
              y: proj.y,
              vx: 0,
              vy: 0,
              size: proj.splashRadius,
              maxLife: proj.isLargeBomb ? 0.22 : 0.16,
              color: proj.color,
              alpha: proj.isLargeBomb ? 0.74 : 0.48,
              kind: 'ring',
            });
          }
          if (foe.invulnTimer <= 0) {
            this.hurtVersusFighter(1, proj.damage, Math.atan2(proj.vy, proj.vx));
          }
          this.releaseProjectileAt(i);
        }
      }
    }
  }

  private hurtVersusFighter(victim: 1 | 2, amount: number, knockAngle: number): void {
    const f = victim === 1 ? this.player : this.player2;
    if (f.invulnTimer > 0 || this.versusWinner !== null) return;

    if (f.guardTimer > 0) {
      const chip = Math.max(0, Math.round(amount * 0.15));
      f.shield = Math.max(0, f.shield - chip);
      f.invulnTimer = 0.22;
      f.vx += Math.cos(knockAngle) * 90;
      f.vy += Math.sin(knockAngle) * 90;
      soundEngine.playShieldBlock();
      this.burstSparks(f.x, f.y, '#38BDF8', 7);
      this.addFloatingText(f.x, f.y - 26, t(this.lang, 'guarded'), '#7DD3FC', 1.0);
      return;
    }

    f.shieldRegenDelay = 3.5;
    const absorbed = Math.min(f.shield, amount);
    f.shield -= absorbed;
    const hpDamage = amount - absorbed;

    if (hpDamage > 0) {
      f.hp = Math.max(0, f.hp - hpDamage);
    }

    f.invulnTimer = 0.22;
    f.hurtFlash = 0.16;
    f.vx += Math.cos(knockAngle) * 165;
    f.vy += Math.sin(knockAngle) * 165;
    f.squashX = 0.8;
    f.squashY = 1.22;

    this.shakeMag = Math.max(this.shakeMag, hpDamage > 0 ? 7 : 4);
    if (hpDamage > 0) {
      soundEngine.playPlayerHurt();
      this.burstSparks(f.x, f.y, '#EF4444', 8);
      this.addFloatingText(f.x, f.y - 26, `-${Math.round(hpDamage)}`, '#F87171', 1.02);
    } else {
      soundEngine.playShieldBlock();
      this.burstSparks(f.x, f.y, '#38BDF8', 6);
      this.addFloatingText(f.x, f.y - 26, `-${Math.round(absorbed)}`, '#7DD3FC', 0.96);
    }

    this.emitHudSnapshot();

    if (f.hp <= 0) {
      const winner: 1 | 2 = victim === 1 ? 2 : 1;
      this.finishVersusRound(winner);
    }
  }

  private finishVersusRound(winner: 1 | 2): void {
    if (this.versusWinner !== null) return;
    this.versusWinner = winner;
    if (winner === 1) this.p1Wins += 1;
    else this.p2Wins += 1;

    const wWins = winner === 1 ? this.p1Wins : this.p2Wins;
    const isMatchVictory = wWins >= this.versusWinTarget;
    if (isMatchVictory) {
      this.versusMatchWinner = winner;
    }

    const winFighter = winner === 1 ? this.player : this.player2;
    this.burstSparks(winFighter.x, winFighter.y, winner === 1 ? '#FBBF24' : '#FB7185', 32);
    this.spawnParticle({
      x: winFighter.x,
      y: winFighter.y,
      vx: 0,
      vy: 0,
      size: 160,
      maxLife: 0.45,
      color: winner === 1 ? '#FDE68A' : '#FDA4AF',
      alpha: 0.9,
      kind: 'ring',
    });

    if (isMatchVictory) {
      this.triggerFireworksCelebration(7.5, 'grand');
      soundEngine.playVictoryFanfare();
    } else {
      this.triggerFireworksCelebration(4.2, 'round');
      soundEngine.playVictoryFanfare();
    }
    this.paused = true;
    const snap = this.buildSnapshot();
    this.callbacks.onHudUpdate(snap);
    this.callbacks.onVersusMatchOver?.(snap);
  }

  private renderVersusArenaFloor(ctx: CanvasRenderingContext2D): void {
    const theme = this.levelTheme;
    ctx.fillStyle = '#0B1021';
    ctx.fillRect(-500, -500, PVP_W + 1000, PVP_H + 1000);

    // Subtle shadowed frame around duel courtyard
    ctx.fillStyle = 'rgba(6, 9, 20, 0.65)';
    ctx.beginPath();
    ctx.roundRect(36, 36, PVP_W - 72, PVP_H - 72, 26);
    ctx.fill();

    // Cached deep-navy courtyard floor (#1F2A54 -> #141B33 -> #0B1021)
    const vsKey = `vsc5|${theme.floorLitBg}|${theme.accentColor}`;
    if (!this.cachedVersusFloorGrad || this.cachedVersusFloorKey !== vsKey) {
      const grad = ctx.createRadialGradient(PVP_W / 2, PVP_H / 2, 30, PVP_W / 2, PVP_H / 2, PVP_W * 0.62);
      grad.addColorStop(0, '#1F2A54');
      grad.addColorStop(0.55, '#141B33');
      grad.addColorStop(1, '#0B1021');
      this.cachedVersusFloorGrad = grad;
      this.cachedVersusFloorKey = vsKey;
    }
    ctx.fillStyle = this.cachedVersusFloorGrad;
    ctx.beginPath();
    ctx.roundRect(42, 42, PVP_W - 84, PVP_H - 84, 22);
    ctx.fill();

    // Luminous center golden & violet duel circles
    ctx.strokeStyle = 'rgba(255, 176, 0, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(PVP_W / 2, PVP_H / 2, 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(PVP_W / 2, PVP_H / 2, 54, 0, Math.PI * 2);
    ctx.stroke();

    // Circular side spawn sanctuaries (Deep Golden Amber Left P1 vs Deep Royal Violet Right P2)
    ctx.fillStyle = 'rgba(255, 176, 0, 0.16)';
    ctx.strokeStyle = 'rgba(255, 176, 0, 0.72)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(135, PVP_H / 2, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(124, 58, 237, 0.17)';
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.72)';
    ctx.beginPath();
    ctx.arc(PVP_W - 135, PVP_H / 2, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Subtle stone paver cross ticks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
    ctx.lineWidth = 1.2;
    for (let gx = 160; gx < PVP_W - 100; gx += 120) {
      for (let gy = 140; gy < PVP_H - 100; gy += 120) {
        ctx.beginPath();
        ctx.moveTo(gx - 5, gy);
        ctx.lineTo(gx + 5, gy);
        ctx.moveTo(gx, gy - 5);
        ctx.lineTo(gx, gy + 5);
        ctx.stroke();
      }
    }

    // Center duel line & luminous golden sanctuary ring
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 176, 0, 0.34)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.moveTo(PVP_W / 2, 54);
    ctx.lineTo(PVP_W / 2, PVP_H - 54);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255, 176, 0, 0.42)';
    ctx.beginPath();
    ctx.arc(PVP_W / 2, PVP_H / 2, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Crisp luminous golden-amber courtyard perimeter bevel
    ctx.strokeStyle = 'rgba(255, 176, 0, 0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(42, 42, PVP_W - 84, PVP_H - 84, 22);
    ctx.stroke();
  }

  private renderFighterTrail(ctx: CanvasRenderingContext2D, trail: TrailPoint[], rgb: string): void {
    if (trail.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const prev = trail[i - 1];
      const curr = trail[i];
      const t = Math.max(0, curr.life / 0.4);
      ctx.strokeStyle = rgb;
      ctx.globalAlpha = t * 0.36;
      ctx.lineWidth = 7 * t;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(curr.x, curr.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderFighter(ctx: CanvasRenderingContext2D, f: FighterState, num: 1 | 2): void {
    const isP1 = num === 1;
    const primaryHex = isP1 ? '#FFB000' : '#7C3AED';
    const rimHex = isP1 ? '#FFCA28' : '#DDD6FE';
    const arcRgba = isP1 ? '255, 176, 0' : '139, 92, 246';
    const arcGlowRgba = isP1 ? '245, 158, 11' : '124, 58, 237';

    if (f.strikeAnimTimer > 0) {
      const t = f.strikeAnimTimer / 0.2;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.strikeAngle);
      ctx.strokeStyle = `rgba(${arcRgba}, ${t * 0.95})`;
      ctx.lineWidth = 14 * t + 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 78, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${arcGlowRgba}, ${t * 0.7})`;
      ctx.lineWidth = 24 * t;
      ctx.beginPath();
      ctx.arc(0, 0, 70, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    const floatSway = Math.sin(this.timeElapsed * 3.6 + (isP1 ? 0 : 1.7)) * 2.2;
    ctx.save();
    ctx.translate(f.x, f.y + floatSway);

    if (f.invulnTimer > 0 && Math.floor(this.timeElapsed * 24) % 2 === 0 && f.dashTimer <= 0) {
      ctx.globalAlpha = 0.65;
    }

    if (f.rapidFireTimer > 0) {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.75)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, f.r + 9 + Math.cos(this.timeElapsed * 16) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (f.overchargeTimer > 0) {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, f.r + 12 + Math.sin(this.timeElapsed * 14) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (f.multishotTimer > 0) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, f.r + 15 + Math.cos(this.timeElapsed * 13) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (f.guardTimer > 0) {
      ctx.fillStyle = isP1 ? 'rgba(56, 189, 248, 0.24)' : 'rgba(124, 58, 237, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, f.r + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isP1 ? '#7DD3FC' : '#DDD6FE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, f.r + 14, 0, Math.PI * 2);
      ctx.stroke();
    } else if (f.shield > 0) {
      ctx.strokeStyle = isP1 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(139, 92, 246, 0.52)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, f.r + 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, Math.max(15, f.r * 0.62) - floatSway * 0.5, f.r, f.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(f.facingAngle);
    ctx.scale(f.squashX, f.squashY);

    const fighterBundle =
      this.mode === 'ONLINE_VERSUS'
        ? this.onlineRole === num
          ? this.equippedBundle
          : this.opponentBundle
        : isP1
        ? this.equippedBundle
        : this.opponentBundle;
    const moveFactor = Math.min(1, Math.hypot(f.vx, f.vy) / 280);
    drawBundleCharacterBody(ctx, fighterBundle, {
      r: f.r,
      timeElapsed: this.timeElapsed,
      hurtFlash: f.hurtFlash > 0,
      windBoostActive: false,
      dashCritActive: isP1 ? this.dashCritWindow > 0 : this.p2DashCritWindow > 0,
      moveFactor,
    });
    ctx.restore();

    // Clean crisp overhead tag + mini rounded HP bar so both fighters remain unmistakably distinct
    ctx.font = `700 11px ${MULTISCRIPT_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(7, 11, 22, 0.92)';
    const rawName =
      this.mode === 'ONLINE_VERSUS'
        ? (isP1 ? this.onlineP1Name : this.onlineP2Name).slice(0, 12) +
          (this.onlineRole === num ? ` ${t(this.lang, 'youParen')}` : '')
        : isP1
        ? t(this.lang, 'p1ShortBadge')
        : t(this.lang, 'p2ShortBadge');
    ctx.strokeText(rawName, 0, -f.r - 17);
    ctx.fillStyle = rimHex;
    ctx.fillText(rawName, 0, -f.r - 17);

    const barW = 42;
    const hpFillW = barW * Math.max(0, f.hp / f.maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(-barW / 2, -f.r - 13, barW, 5, 2.5);
    ctx.fill();
    if (hpFillW > 0.5) {
      ctx.fillStyle = primaryHex;
      ctx.beginPath();
      ctx.roundRect(-barW / 2, -f.r - 13, Math.max(3, hpFillW), 5, 2.5);
      ctx.fill();
    }

    ctx.restore();
  }

  private updateEmotes(dt: number): void {
    for (let i = this.activeEmotes.length - 1; i >= 0; i--) {
      const em = this.activeEmotes[i];
      em.life -= dt;
      em.phase += dt;
      if (em.life <= 0) {
        const last = this.activeEmotes.length - 1;
        if (i !== last) {
          this.activeEmotes[i] = this.activeEmotes[last];
        }
        const popped = this.activeEmotes.pop();
        if (popped && this.emotePool.length < MAX_ACTIVE_EMOTES) {
          this.emotePool.push(popped);
        }
      }
    }
  }

  private renderFighterEmotes(ctx: CanvasRenderingContext2D): void {
    if (this.activeEmotes.length === 0) return;

    for (let i = 0; i < this.activeEmotes.length; i++) {
      const em = this.activeEmotes[i];
      const f = em.target === 2 ? this.player2 : this.player;
      const def = EMOTE_MAP[em.emoteId];
      if (!def) continue;

      const age = em.phase;
      const fadeOut = em.life < 0.35 ? Math.max(0, em.life / 0.35) : 1;
      const popIn = age < 0.16 ? 0.45 + (age / 0.16) * 0.65 : age < 0.28 ? 1.1 - ((age - 0.16) / 0.12) * 0.1 : 1;

      let jitterX = 0;
      let bobY = Math.sin(age * 6.5) * 2.5;
      let tilt = 0;

      if (em.emoteId === 'cry' || em.emoteId === 'pleading') {
        jitterX = Math.sin(age * 34) * 2.2;
        bobY = Math.abs(Math.sin(age * 9)) * 2.5;
      } else if (em.emoteId === 'laugh' || em.emoteId === 'rofl' || em.emoteId === 'party') {
        bobY = -Math.abs(Math.sin(age * 11)) * 5.5;
        tilt = Math.sin(age * 12) * (em.emoteId === 'rofl' ? 0.13 : 0.08);
      } else if (em.emoteId === 'angry' || em.emoteId === 'rage' || em.emoteId === 'fire' || em.emoteId === 'boom') {
        jitterX = Math.sin(age * 48) * (em.emoteId === 'rage' || em.emoteId === 'boom' ? 3.4 : 2.8);
        bobY = Math.cos(age * 32) * 2.2;
      } else if (em.emoteId === 'shocked' || em.emoteId === 'mindblown' || em.emoteId === 'lightning') {
        jitterX = Math.sin(age * 42) * 2.8;
        bobY = Math.cos(age * 30) * 1.8;
      } else if (em.emoteId === 'scared' || em.emoteId === 'sweat') {
        jitterX = Math.sin(age * 52) * (em.emoteId === 'scared' ? 3.2 : 1.8);
        bobY = Math.sin(age * 16) * 1.5;
      } else if (em.emoteId === 'wave' || em.emoteId === 'tease' || em.emoteId === 'wink' || em.emoteId === 'clown') {
        tilt = Math.sin(age * 10) * 0.14;
        bobY = Math.sin(age * 7) * 2.5;
      } else if (em.emoteId === 'dizzy') {
        jitterX = Math.cos(age * 8) * 3.2;
        bobY = Math.sin(age * 8) * 2.6;
        tilt = Math.sin(age * 6) * 0.12;
      } else if (em.emoteId === 'cool' || em.emoteId === 'thumbsup' || em.emoteId === 'smirk' || em.emoteId === 'gem') {
        bobY = Math.sin(age * 4.4) * 3.5;
        tilt = Math.sin(age * 3.0) * 0.05;
      } else if (em.emoteId === 'sleepy' || em.emoteId === 'eyeroll') {
        bobY = Math.sin(age * 2.4) * 4.2;
        tilt = -0.06 + Math.sin(age * 1.8) * 0.04;
      } else if (em.emoteId === 'thinking' || em.emoteId === 'nerd' || em.emoteId === 'eyes') {
        bobY = Math.sin(age * 3.5) * 3.0;
        tilt = Math.sin(age * 2.2) * 0.07;
      } else if (em.emoteId === 'shhh' || em.emoteId === 'zipped' || em.emoteId === 'ghost' || em.emoteId === 'alien') {
        bobY = Math.sin(age * 2.8) * 3.5;
      } else if (em.emoteId === 'highfive' || em.emoteId === 'salute' || em.emoteId === 'flex' || em.emoteId === 'rock' || em.emoteId === 'rocket') {
        bobY = -Math.abs(Math.sin(age * 8.5)) * 4.8;
      } else {
        bobY = Math.sin(age * 5.5) * 4.2;
      }

      const anchorX = f.x + jitterX;
      const anchorY = f.y - f.r - 52 + bobY;

      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.translate(anchorX, anchorY);
      ctx.rotate(tilt);
      ctx.scale(popIn, popIn);

      const label = t(this.lang, def.labelKey);
      const pillW = Math.max(72, Math.min(138, 44 + label.length * 6.5));
      const pillH = 34;

      // Subtle outer aura
      ctx.fillStyle = def.accentColor;
      ctx.globalAlpha = fadeOut * 0.2;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2 - 4, -pillH / 2 - 4, pillW + 8, pillH + 8, 18);
      ctx.fill();

      // Main speech bubble + pointer tail
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = def.bubbleBg;
      ctx.strokeStyle = def.borderColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, -pillH / 2, pillW, pillH, 15);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = def.bubbleBg;
      ctx.beginPath();
      ctx.moveTo(-6, pillH / 2 - 1);
      ctx.lineTo(0, pillH / 2 + 8);
      ctx.lineTo(6, pillH / 2 - 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = def.borderColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, pillH / 2);
      ctx.lineTo(0, pillH / 2 + 8);
      ctx.lineTo(6, pillH / 2);
      ctx.stroke();

      // Custom animated vector accents around bubble (zero allocations)
      if (em.emoteId === 'cry' || em.emoteId === 'pleading') {
        for (let tIdx = 0; tIdx < 4; tIdx++) {
          const cycle = (age * 2.4 + tIdx * 0.35) % 1;
          const side = tIdx % 2 === 0 ? -1 : 1;
          const tx = side * (pillW * 0.34 + (tIdx > 1 ? 7 : 0));
          const ty = -2 + cycle * 26;
          ctx.fillStyle = `rgba(125, 211, 252, ${(1 - cycle) * fadeOut * 0.92})`;
          ctx.beginPath();
          ctx.moveTo(tx, ty - 4.5);
          ctx.quadraticCurveTo(tx + 4, ty + 1, tx, ty + 4.5);
          ctx.quadraticCurveTo(tx - 4, ty + 1, tx, ty - 4.5);
          ctx.fill();
        }
      } else if (em.emoteId === 'laugh' || em.emoteId === 'rofl') {
        const pulse = (age * 1.8) % 1;
        ctx.strokeStyle = `rgba(253, 224, 71, ${(1 - pulse) * fadeOut * 0.55})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(
          -pillW / 2 - pulse * 14,
          -pillH / 2 - pulse * 9,
          pillW + pulse * 28,
          pillH + pulse * 18,
          18
        );
        ctx.stroke();

        ctx.font = `800 9px ${MULTISCRIPT_FONT_STACK}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FEF08A';
        const giggleY = -pillH / 2 - 7 - Math.abs(Math.sin(age * 11)) * 4;
        ctx.fillText(t(this.lang, em.emoteId === 'rofl' ? 'laughRofl' : 'laughHaha'), -pillW * 0.28, giggleY);
        ctx.fillText(t(this.lang, 'laughHehe'), pillW * 0.3, giggleY + 2);

        for (let sIdx = 0; sIdx < 5; sIdx++) {
          const a = age * 4.1 + (sIdx * Math.PI * 2) / 5;
          const sx = Math.cos(a) * (pillW * 0.48);
          const sy = Math.sin(a) * (pillH * 0.62);
          ctx.fillStyle = sIdx % 2 === 0 ? '#FEF08A' : def.borderColor;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.4 + Math.sin(age * 12 + sIdx) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (em.emoteId === 'angry' || em.emoteId === 'rage' || em.emoteId === 'devil') {
        for (let pIdx = 0; pIdx < 3; pIdx++) {
          const cyc = (age * 2.1 + pIdx * 0.33) % 1;
          const sx = (pIdx - 1) * (pillW * 0.28);
          const sy = -pillH / 2 - 4 - cyc * 18;
          ctx.fillStyle = em.emoteId === 'devil'
            ? `rgba(192, 132, 252, ${(1 - cyc) * fadeOut * 0.85})`
            : `rgba(248, 113, 113, ${(1 - cyc) * fadeOut * 0.85})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 3.2 + cyc * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = def.borderColor;
        ctx.lineWidth = 1.8;
        const rx = pillW / 2 + 5;
        const ry = -pillH / 2 - 2;
        ctx.beginPath();
        ctx.moveTo(rx - 4, ry);
        ctx.lineTo(rx, ry - 4);
        ctx.moveTo(rx + 4, ry);
        ctx.lineTo(rx, ry + 4);
        ctx.stroke();
      } else if (em.emoteId === 'fire' || em.emoteId === 'rocket') {
        for (let fIdx = 0; fIdx < 4; fIdx++) {
          const cyc = (age * 2.6 + fIdx * 0.25) % 1;
          const fx = (fIdx - 1.5) * (pillW * 0.24) + Math.sin(age * 12 + fIdx) * 2.5;
          const fy = em.emoteId === 'rocket' ? pillH / 2 + 2 + cyc * 18 : -pillH / 2 - 2 - cyc * 20;
          ctx.fillStyle = fIdx % 2 === 0 ? `rgba(251, 146, 60, ${(1 - cyc) * fadeOut * 0.9})` : `rgba(253, 224, 71, ${(1 - cyc) * fadeOut * 0.9})`;
          ctx.beginPath();
          ctx.moveTo(fx, fy - 5);
          ctx.lineTo(fx + 3.5, fy + 2);
          ctx.lineTo(fx - 3.5, fy + 2);
          ctx.closePath();
          ctx.fill();
        }
      } else if (em.emoteId === 'heart') {
        for (let hIdx = 0; hIdx < 3; hIdx++) {
          const cyc = (age * 1.6 + hIdx * 0.33) % 1;
          const hx = (hIdx - 1) * (pillW * 0.3) + Math.sin(age * 6 + hIdx) * 3;
          const hy = -pillH / 2 - 4 - cyc * 20;
          ctx.fillStyle = `rgba(251, 113, 133, ${(1 - cyc) * fadeOut * 0.95})`;
          ctx.beginPath();
          ctx.arc(hx - 2, hy, 2.2, 0, Math.PI * 2);
          ctx.arc(hx + 2, hy, 2.2, 0, Math.PI * 2);
          ctx.moveTo(hx - 4.1, hy + 0.8);
          ctx.lineTo(hx, hy + 5.2);
          ctx.lineTo(hx + 4.1, hy + 0.8);
          ctx.fill();
        }
      } else if (em.emoteId === 'thinking' || em.emoteId === 'nerd' || em.emoteId === 'eyeroll') {
        ctx.font = '800 10px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = def.borderColor;
        const sym = em.emoteId === 'nerd' ? '!' : em.emoteId === 'eyeroll' ? '...' : '?';
        for (let qIdx = 0; qIdx < 3; qIdx++) {
          const qy = -pillH / 2 - 7 - Math.abs(Math.sin(age * 4 + qIdx * 0.9)) * 5;
          ctx.fillText(sym, (qIdx - 1) * 16, qy);
        }
      } else if (em.emoteId === 'mindblown' || em.emoteId === 'boom' || em.emoteId === 'lightning' || em.emoteId === 'bullseye') {
        const ring = (age * 2.2) % 1;
        ctx.strokeStyle = def.borderColor;
        ctx.globalAlpha = (1 - ring) * fadeOut * 0.85;
        ctx.lineWidth = 1.8;
        for (let rIdx = 0; rIdx < 6; rIdx++) {
          const ang = (rIdx * Math.PI) / 3 + age * 1.4;
          const r1 = pillH * 0.58 + ring * 8;
          const r2 = r1 + 7;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * (pillW * 0.42 + r1 * 0.3), Math.sin(ang) * r1);
          ctx.lineTo(Math.cos(ang) * (pillW * 0.48 + r2 * 0.35), Math.sin(ang) * r2);
          ctx.stroke();
        }
      } else if (em.emoteId === 'sleepy') {
        ctx.font = '800 10px "Inter", system-ui, sans-serif';
        ctx.textAlign = 'center';
        for (let zIdx = 0; zIdx < 3; zIdx++) {
          const cyc = (age * 1.1 + zIdx * 0.33) % 1;
          ctx.fillStyle = `rgba(199, 210, 254, ${(1 - cyc) * fadeOut * 0.9})`;
          ctx.fillText(zIdx === 0 ? 'Z' : 'z', pillW * 0.32 + cyc * 14, -pillH / 2 - 4 - cyc * 18);
        }
      } else if (em.emoteId === 'scared' || em.emoteId === 'sweat') {
        const dropCyc = (age * 2.3) % 1;
        ctx.fillStyle = `rgba(186, 230, 253, ${(1 - dropCyc) * fadeOut * 0.92})`;
        const dx = pillW / 2 + 5;
        const dy = -pillH / 2 + 4 + dropCyc * 18;
        ctx.beginPath();
        ctx.moveTo(dx, dy - 4);
        ctx.quadraticCurveTo(dx + 3.5, dy + 1, dx, dy + 4);
        ctx.quadraticCurveTo(dx - 3.5, dy + 1, dx, dy - 4);
        ctx.fill();
      } else if (em.emoteId === 'party' || em.emoteId === 'clown') {
        for (let cIdx = 0; cIdx < 6; cIdx++) {
          const a = age * 4.5 + (cIdx * Math.PI) / 3;
          const dist = 1 + (age * 1.8) % 0.45;
          const cx = Math.cos(a) * (pillW * 0.46) * dist;
          const cy = Math.sin(a) * (pillH * 0.65) * dist;
          ctx.fillStyle = cIdx % 3 === 0 ? '#FDE047' : cIdx % 3 === 1 ? '#F472B6' : '#38BDF8';
          ctx.fillRect(cx - 2, cy - 2, 4, 4);
        }
      } else if (em.emoteId === 'cool' || em.emoteId === 'salute' || em.emoteId === 'gem' || em.emoteId === 'robot') {
        const sweep = ((age * 1.4) % 1) * (pillW - 18) - (pillW / 2 - 9);
        ctx.strokeStyle = def.borderColor;
        ctx.globalAlpha = fadeOut * 0.72;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sweep - 5, -pillH / 2 + 4);
        ctx.lineTo(sweep + 5, pillH / 2 - 4);
        ctx.stroke();
      } else if (em.emoteId === 'wave' || em.emoteId === 'shhh' || em.emoteId === 'zipped' || em.emoteId === 'ghost' || em.emoteId === 'alien' || em.emoteId === 'eyes') {
        const rip = (age * (em.emoteId === 'shhh' || em.emoteId === 'zipped' ? 1.1 : 1.6)) % 1;
        ctx.strokeStyle = def.borderColor;
        ctx.globalAlpha = (1 - rip) * fadeOut * 0.58;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(
          -pillW / 2 - rip * 11,
          -pillH / 2 - rip * 7,
          pillW + rip * 22,
          pillH + rip * 14,
          17
        );
        ctx.stroke();
      } else if (em.emoteId === 'highfive' || em.emoteId === 'flex' || em.emoteId === 'rock' || em.emoteId === 'peace') {
        ctx.strokeStyle = def.borderColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-pillW / 2 - 7, -4);
        ctx.lineTo(-pillW / 2 - 2, -10);
        ctx.moveTo(-pillW / 2 - 7, 4);
        ctx.lineTo(-pillW / 2 - 2, 10);
        ctx.moveTo(pillW / 2 + 7, -4);
        ctx.lineTo(pillW / 2 + 2, -10);
        ctx.moveTo(pillW / 2 + 7, 4);
        ctx.lineTo(pillW / 2 + 2, 10);
        ctx.stroke();
      } else if (em.emoteId === 'shocked' || em.emoteId === 'skull' || em.emoteId === 'dizzy') {
        ctx.strokeStyle = em.emoteId === 'skull' ? '#94A3B8' : '#FDE047';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-pillW / 2 - 8, -10);
        ctx.lineTo(-pillW / 2 - 2, -16);
        ctx.moveTo(pillW / 2 + 8, -10);
        ctx.lineTo(pillW / 2 + 2, -16);
        ctx.stroke();
      } else {
        // victory, gg, thumbsup, tease, wink, smirk, starstruck, king, hundred, angel, medal
        for (let sIdx = 0; sIdx < 4; sIdx++) {
          const a = age * 3.2 + (sIdx * Math.PI) / 2;
          const sx = Math.cos(a) * (pillW * 0.44);
          const sy = Math.sin(a) * (pillH * 0.56);
          ctx.fillStyle = def.borderColor;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 + Math.sin(age * 10 + sIdx) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Emoji + localized label inside bubble
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.font = '18px sans-serif';
      const contentW = 24 + label.length * 6.2;
      const startX = -contentW / 2;
      ctx.fillText(def.emoji, startX, 0.5);

      ctx.font = `800 11px ${MULTISCRIPT_FONT_STACK}`;
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(label, startX + 23, 0.5);

      ctx.restore();
    }
  }

  private renderVersusLightingOverlay(ctx: CanvasRenderingContext2D): void {
    // Crisp, bright player ground rings (no blurry additive radial fog)
    ctx.save();
    ctx.globalAlpha = 0.46;
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#FFB000';
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.r + 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#7C3AED';
    ctx.beginPath();
    ctx.arc(this.player2.x, this.player2.y, this.player2.r + 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private toVersusFighterSnap(f: FighterState): VersusFighterSnapshot {
    const guardReadyRatio =
      f.guardCooldown <= 0 ? 1 : Math.max(0, Math.min(1, 1 - f.guardCooldown / f.guardMaxCooldown));
    return {
      hp: Math.max(0, Math.round(f.hp)),
      maxHp: f.maxHp,
      shield: Math.max(0, Math.round(f.shield)),
      maxShield: f.maxShield,
      guardReadyRatio,
      guardActive: f.guardTimer > 0,
      dashCharges: f.dashCharges,
      maxDashCharges: f.maxDashCharges,
      dashRechargeRatio: f.dashRecharge / f.dashRechargeTime,
      rapidFireTimer: f.rapidFireTimer,
      overchargeTimer: f.overchargeTimer,
      multishotTimer: f.multishotTimer,
    };
  }

  private normalizeAngle(a: number): number {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  private buildSnapshot(): HudSnapshot {
    const boss = this.enemies.find((e) => e.kind === 'boss');
    const braziersLit = this.braziers.filter((b) => b.lit).length;
    const guardReadyRatio =
      this.player.guardCooldown <= 0
        ? 1
        : Math.max(0, Math.min(1, 1 - this.player.guardCooldown / this.player.guardMaxCooldown));

    return {
      mode: this.mode,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      shield: Math.round(this.player.shield),
      maxShield: this.player.maxShield,
      guardReadyRatio,
      guardActive: this.player.guardTimer > 0,
      spirit: Math.round(this.player.spirit),
      maxSpirit: this.player.maxSpirit,
      dashCharges: this.player.dashCharges,
      maxDashCharges: this.player.maxDashCharges,
      dashRechargeRatio: this.player.dashRecharge / this.player.dashRechargeTime,
      overchargeTimer: this.player.overchargeTimer,
      rapidFireTimer: this.player.rapidFireTimer,
      multishotTimer: this.player.multishotTimer,
      magnetTimer: this.player.magnetTimer,
      slowTimer: this.player.slowTimer,
      speedBoostTimer: this.player.speedBoostTimer,
      score: this.score,
      bestScore: Math.max(this.bestScore, this.score),
      combo: this.combo,
      comboTimer: this.comboTimer,
      scene: this.scene,
      braziersLit,
      braziersTotal: this.braziers.length,
      enemiesRemaining: this.enemies.length,
      waveStage: this.waveStage,
      wavesTotal: this.currentLevelConfig.waves.length,
      waveBannerText: this.waveBannerText,
      waveBannerTimer: this.waveBannerTimer,
      powerLevel:
        this.techPowerLevel +
        (this.player.overchargeTimer > 0 ? 12 : 0) +
        (this.player.multishotTimer > 0 ? 8 : 0) +
        (this.player.rapidFireTimer > 0 ? 6 : 0) +
        Math.min(20, this.activeRelics.size * 5),
      weaponMode: this.weaponMode,
      skills: {
        missile: {
          cooldown: this.skillMissileCd,
          maxCooldown: GameEngine.SKILL_MISSILE_BASE_CD * this.techCooldownMult,
          ready: this.skillMissileCd <= 0.05,
        },
        surge: {
          cooldown: this.skillSurgeCd,
          maxCooldown: GameEngine.SKILL_SURGE_BASE_CD * this.techCooldownMult,
          ready: this.skillSurgeCd <= 0.05,
        },
        wave: {
          cooldown: this.skillWaveCd,
          maxCooldown: GameEngine.SKILL_WAVE_BASE_CD * this.techCooldownMult,
          ready: this.skillWaveCd <= 0.05,
        },
        lifeSurge: {
          cooldown: this.skillLifeSurgeCd,
          maxCooldown: GameEngine.SKILL_LIFE_SURGE_BASE_CD * this.techCooldownMult,
          ready: this.skillLifeSurgeCd <= 0.05,
        },
      },
      portalOpen: this.portalOpen,
      bossActive: Boolean(boss),
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
      bossMaxHp: boss ? boss.maxHp : 1,
      bossPhase: boss ? boss.phase : 1,
      bossNameEn: boss?.bossArchetype?.nameEn,
      bossNameBn: boss?.bossArchetype?.nameBn,
      bossTraitEn: boss?.bossArchetype?.traitEn,
      bossTraitBn: boss?.bossArchetype?.traitBn,
      bossAccentColor: boss?.bossArchetype?.accentColor,
      elapsedSeconds: Math.floor(this.timeElapsed),
      totalBraziersLitRun: this.totalBraziersLitRun,
      totalEnemiesDefeated: this.totalEnemiesDefeated,
      bestCombo: this.bestCombo,
      activeRelics: Array.from(this.activeRelics),
      windBoostActive: this.windBoostTimer > 0,
      windBlessingActive: this.windBlessingActive,
      level: this.level,
      maxLevel: this.currentLevelConfig.dangerTier * TIER_LEVEL_SPAN,
      dangerTier: this.currentLevelConfig.dangerTier,
      tierNameEn: this.currentLevelConfig.tierNameEn,
      tierNameBn: this.currentLevelConfig.tierNameBn,
      tierColor: this.currentLevelConfig.tierColor,
      isGiantWave: this.currentLevelConfig.isGiantWave && !this.currentLevelConfig.isBossLevel,
      isMilestone5: this.currentLevelConfig.isMilestone5,
      isMilestone10: this.currentLevelConfig.isMilestone10,
      isMilestone25: this.currentLevelConfig.isMilestone25,
      isMilestone50: this.currentLevelConfig.isMilestone50,
      isMilestone100: this.currentLevelConfig.isMilestone100,
      isGroup50Battle: this.stageVariant === 'group_50',
      cameraZoom: Math.round(this.targetZoomFactor * 100) / 100,
      levelTitleBn: this.currentLevelConfig.titleBn,
      levelTitleEn: this.currentLevelConfig.titleEn,
      levelObjectiveBn: this.currentLevelConfig.objectiveBn,
      levelObjectiveEn: this.currentLevelConfig.objectiveEn,
      versus:
        this.mode === 'VERSUS' || this.mode === 'ONLINE_VERSUS'
          ? {
              p1: this.toVersusFighterSnap(this.player),
              p2: this.toVersusFighterSnap(this.player2),
              p1BundleId:
                this.mode === 'ONLINE_VERSUS' && this.onlineRole === 2
                  ? this.opponentBundle.id
                  : this.equippedBundle.id,
              p2BundleId:
                this.mode === 'ONLINE_VERSUS' && this.onlineRole === 2
                  ? this.equippedBundle.id
                  : this.opponentBundle.id,
              p1Wins: this.p1Wins,
              p2Wins: this.p2Wins,
              winTarget: this.versusWinTarget,
              seriesMatches: this.mode === 'ONLINE_VERSUS' ? this.onlineSeriesMatches : undefined,
              seriesFinished: this.mode === 'ONLINE_VERSUS' ? this.onlineSeriesFinished : undefined,
              roundNumber: this.versusRound,
              winner: this.versusWinner,
              matchWinner: this.versusMatchWinner,
              roundSeconds:
                this.mode === 'ONLINE_VERSUS'
                  ? this.onlineRoundSeconds
                  : Math.max(0, Math.floor(this.timeElapsed - this.versusStartTime)),
              activeOrbCount: this.powerUps.length,
              nextOrbIn:
                this.mode === 'ONLINE_VERSUS'
                  ? this.onlineNextOrbIn
                  : this.powerUps.length >= 2
                  ? 0
                  : Math.max(0, Math.ceil(this.powerUpSpawnTimer)),
              online:
                this.mode === 'ONLINE_VERSUS'
                  ? {
                      roomId: this.onlineRoomId,
                      myRole: this.onlineRole,
                      p1Name: this.onlineP1Name,
                      p2Name: this.onlineP2Name,
                      p1RematchReady: this.onlineP1RematchReady,
                      p2RematchReady: this.onlineP2RematchReady,
                    }
                  : undefined,
            }
          : undefined,
    };
  }

  private emitHudSnapshot(): void {
    this.callbacks.onHudUpdate(this.buildSnapshot());
  }

  // ==================== INPUT & EVENTS ====================

  private onKeyDown = (e: KeyboardEvent): void => {
    const targetEl = e.target as HTMLElement | null;
    const isTyping =
      Boolean(targetEl) &&
      (targetEl!.tagName === 'INPUT' ||
        targetEl!.tagName === 'TEXTAREA' ||
        targetEl!.tagName === 'SELECT' ||
        targetEl!.isContentEditable);
    if (isTyping) {
      if (e.code === 'Escape') {
        targetEl?.blur();
      }
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.heldKeys.add(e.code);

    if (e.repeat) return;
    soundEngine.unlock();

    if (e.code === 'Escape') {
      this.callbacks.onPauseRequest();
      return;
    }

    if (e.code === 'Equal' || e.code === 'NumpadAdd') {
      this.zoomIn();
      return;
    }
    if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
      this.zoomOut();
      return;
    }
    if (e.code === 'Digit0' || e.code === 'Numpad0') {
      this.resetCameraZoom();
      return;
    }

    if (this.paused) return;

    if (this.mode === 'ONLINE_VERSUS') {
      if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'KeyJ' || e.code === 'Enter') {
        this.strikeBuffer = 0.14;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyG' || e.code === 'KeyK') {
        this.dashBuffer = 0.14;
      } else if (e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'KeyC') {
        this.guardBuffer = 0.18;
      }
      return;
    }

    if (this.mode === 'VERSUS') {
      // Player 1 (Left): WASD + Space/KeyF (Strike) + ShiftLeft/KeyG (Dash) + KeyE/KeyQ (Guard)
      if (e.code === 'Space' || e.code === 'KeyF') {
        this.strikeBuffer = 0.14;
      } else if (e.code === 'ShiftLeft' || e.code === 'KeyG') {
        this.dashBuffer = 0.14;
      } else if (e.code === 'KeyE' || e.code === 'KeyQ') {
        this.guardBuffer = 0.18;
      }

      // Player 2 (Right): ArrowKeys + Slash/Enter/KeyK (Strike) + ShiftRight/Period (Dash) + KeyL/Semicolon (Guard)
      if (e.code === 'Slash' || e.code === 'Enter' || e.code === 'KeyK') {
        this.p2StrikeBuffer = 0.14;
      } else if (e.code === 'ShiftRight' || e.code === 'Period') {
        this.p2DashBuffer = 0.14;
      } else if (e.code === 'KeyL' || e.code === 'Semicolon') {
        this.p2GuardBuffer = 0.18;
      }
      return;
    }

    if (e.code === 'Space' || e.code === 'KeyJ') {
      this.strikeBuffer = 0.14;
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK') {
      this.dashBuffer = 0.14;
    } else if (e.code === 'KeyE' || e.code === 'KeyQ') {
      this.pulseBuffer = 0.16;
    } else if (e.code === 'KeyF' || e.code === 'KeyC') {
      this.guardBuffer = 0.18;
    } else if (e.code === 'Digit1') {
      this.triggerSkillMissile();
    } else if (e.code === 'Digit2') {
      this.triggerSkillSurge();
    } else if (e.code === 'Digit3') {
      this.triggerSkillShieldWave();
    } else if (e.code === 'Digit4') {
      this.triggerLifeSurge();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.clearAllInputs();
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    if (e.pointerType === 'touch') {
      if (this.pinchPointers.has(e.pointerId)) {
        this.pinchPointers.set(e.pointerId, { x: lx, y: ly });
        if (this.pinchPointers.size >= 2) {
          const pts = Array.from(this.pinchPointers.values());
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          if (this.pinchStartDist < 12) {
            this.pinchStartDist = Math.max(12, dist);
            this.pinchStartZoom = this.targetZoomFactor;
          } else {
            const ratio = dist / this.pinchStartDist;
            this.targetZoomFactor = this.clampZoomFactor(this.pinchStartZoom * ratio);
            this.zoomFactor = this.targetZoomFactor;
            if (this.mode !== 'VERSUS' && this.mode !== 'ONLINE_VERSUS') {
              this.clampSoloCamera();
            }
          }
        }
      }
      return;
    }

    this.mouseScreen.x = lx;
    this.mouseScreen.y = ly;
    this.mouseActive = true;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.pinchPointers.has(e.pointerId)) {
      this.pinchPointers.delete(e.pointerId);
      if (this.pinchPointers.size < 2) {
        if (this.isPinching) {
          this.isPinching = false;
          this.pinchStartDist = 0;
          this.emitHudSnapshot();
        } else {
          this.pinchStartDist = 0;
        }
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    if (e.target !== this.canvas) return;
    e.preventDefault();
    if (e.deltaY === 0) return;
    const step = e.deltaY < 0 ? 0.14 : -0.14;
    this.setCameraZoom(this.targetZoomFactor + step);
  };

  private onPointerDown = (e: PointerEvent): void => {
    // Strictly ignore any touch/click originating inside HUD buttons, joystick, or overlays
    if (e.target !== this.canvas) return;
    soundEngine.unlock();

    const rect = this.canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    if (e.pointerType === 'touch') {
      this.pinchPointers.set(e.pointerId, { x: lx, y: ly });
      if (this.pinchPointers.size >= 2) {
        const pts = Array.from(this.pinchPointers.values());
        this.isPinching = true;
        this.pinchStartDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        this.pinchStartZoom = this.targetZoomFactor;
        // Cancel any accidental single-tap strike when transitioning into a two-finger pinch
        this.strikeBuffer = 0;
        return;
      }
    }

    if (this.paused || this.mode === 'VERSUS') return;
    if (this.mode === 'ONLINE_VERSUS') {
      if (e.pointerType === 'mouse') {
        if (e.button === 0) this.strikeBuffer = 0.22;
        else if (e.button === 2) this.dashBuffer = 0.22;
      }
      return;
    }

    this.mouseScreen.x = lx;
    this.mouseScreen.y = ly;

    if (e.pointerType === 'mouse') {
      this.mouseActive = true;
      if (e.button === 0) {
        this.lastManualAimTime = this.timeElapsed;
        this.strikeBuffer = 0.14;
      } else if (e.button === 2) {
        this.dashBuffer = 0.14;
      }
    } else if (!this.isPinching) {
      // Single touch tap directly on canvas aims & strikes immediately
      const soloScale = this.getSoloCameraScale();
      const worldX = (this.mouseScreen.x - this.viewW / 2) / soloScale + this.camX;
      const worldY = (this.mouseScreen.y - this.viewH / 2) / soloScale + this.camY;
      this.player.facingAngle = Math.atan2(worldY - this.player.y, worldX - this.player.x);
      this.lastManualAimTime = this.timeElapsed;
      this.strikeBuffer = 0.14;
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextW = Math.max(320, Math.round(w));
    const nextH = Math.max(240, Math.round(h));
    const targetBufW = Math.round(nextW * nextDpr);
    const targetBufH = Math.round(nextH * nextDpr);

    this.dpr = nextDpr;
    this.viewW = nextW;
    this.viewH = nextH;

    if (this.canvas.width !== targetBufW || this.canvas.height !== targetBufH) {
      this.canvas.width = targetBufW;
      this.canvas.height = targetBufH;
    }
    this.ctx.setTransform(nextDpr, 0, 0, nextDpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'medium';
    if (this.mode !== 'VERSUS' && this.mode !== 'ONLINE_VERSUS') {
      this.clampSoloCamera();
    }
  };

  private scheduleResize = (): void => {
    if (this.resizeRafId !== null) return;
    this.resizeRafId = requestAnimationFrame(() => {
      this.resizeRafId = null;
      this.handleResize();
    });
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) {
      this.onWindowBlur();
      soundEngine.setPaused(true);
    } else if (!this.paused) {
      this.lastTimestamp = performance.now();
      soundEngine.setPaused(false);
      soundEngine.unlock();
    }
  };

  private attachEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('touchcancel', this.clearTouchInputs);
    window.addEventListener('resize', this.scheduleResize);
    window.visualViewport?.addEventListener('resize', this.scheduleResize);
    document.addEventListener('fullscreenchange', this.scheduleResize);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.scheduleResize);
      this.resizeObserver.observe(this.canvas.parentElement);
    }
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointercancel', this.clearTouchInputs);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private detachEvents(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('touchcancel', this.clearTouchInputs);
    window.removeEventListener('resize', this.scheduleResize);
    window.visualViewport?.removeEventListener('resize', this.scheduleResize);
    document.removeEventListener('fullscreenchange', this.scheduleResize);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.resizeRafId !== null) {
      cancelAnimationFrame(this.resizeRafId);
      this.resizeRafId = null;
    }
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointercancel', this.clearTouchInputs);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }
}
