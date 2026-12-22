import { BESTIARY_ENTRIES } from './bestiary';
import { DESIGN_BRIEF_SECTIONS } from './designBriefData';
import { getLanguageMeta } from './languages';
import { EnemyKind, Language } from './types';

export type ProductionStatus =
  | 'concept'
  | 'pre_production'
  | 'in_production'
  | 'alpha'
  | 'beta'
  | 'live';

export type MilestonePriority = 'high' | 'medium' | 'low';
export type MilestoneStatus = 'planned' | 'in_progress' | 'done';

export interface ControlEntry {
  id: string;
  action: string;
  keyboard: string;
  mobile: string;
  description: string;
}

export interface EnemySpec {
  id: string;
  name: string;
  role: string;
  hp: string;
  threat: string;
  weakness: string;
  counterTip: string;
}

export interface ProductionMilestone {
  id: string;
  title: string;
  owner: string;
  dueDate: string;
  priority: MilestonePriority;
  status: MilestoneStatus;
  notes: string;
}

export interface GameDesignDocument {
  id: string;
  updatedAt: string;
  createdAt: string;
  // Section 1: Overview
  title: string;
  tagline: string;
  genre: string;
  platforms: string[];
  artStyle: string;
  targetAudience: string;
  status: ProductionStatus;
  version: string;
  leadDesigner: string;
  engine: string;
  elevatorPitch: string;
  usp: string;
  // Section 2: Controls & Mechanics
  controls: ControlEntry[];
  coreLoop: string;
  progressionSystem: string;
  winLossConditions: string;
  difficultyNotes: string;
  // Section 3: Levels & Enemies
  levelCount: string;
  biomes: string;
  bossMilestones: string;
  powerUps: string;
  enemies: EnemySpec[];
  // Section 4: Production & Team
  releaseDate: string;
  budget: string;
  teamSize: string;
  teamRoles: string;
  audioDirection: string;
  risks: string;
  milestones: ProductionMilestone[];
}

export const PLATFORM_OPTIONS = ['Web', 'Android', 'iOS', 'PC', 'Console'] as const;

export const PRODUCTION_STATUS_OPTIONS: {
  value: ProductionStatus;
  bn: string;
  en: string;
}[] = [
  { value: 'concept', bn: 'ধারণা (Concept)', en: 'Concept' },
  { value: 'pre_production', bn: 'প্রি-প্রোডাকশন', en: 'Pre-Production' },
  { value: 'in_production', bn: 'নির্মাণাধীন (In Production)', en: 'In Production' },
  { value: 'alpha', bn: 'আলফা (Alpha)', en: 'Alpha' },
  { value: 'beta', bn: 'বিটা (Beta)', en: 'Beta' },
  { value: 'live', bn: 'প্রকাশিত (Live)', en: 'Live' },
];

export const DOCS_STORAGE_KEY = 'alo_chhaya_design_docs_v1';
export const DRAFT_STORAGE_KEY = 'alo_chhaya_design_draft_v1';

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultAloChhayaDoc(lang: Language): GameDesignDocument {
  const isBn = lang === 'bn';
  const now = new Date().toISOString();
  const briefControls = DESIGN_BRIEF_SECTIONS[0]?.items ?? [];
  const enemyKeys: EnemyKind[] = [
    'wisp',
    'stalker',
    'spitter',
    'shielded',
    'healer',
    'boss',
  ];

  return {
    id: 'alo_chhaya_master_gdd',
    createdAt: now,
    updatedAt: now,
    title: isBn ? 'আলো ও ছায়া — Alo & Chhaya' : 'Alo & Chhaya — Light & Shadow',
    tagline: isBn
      ? 'বাংলার লোকজ প্রদীপ-অ্যাকশন অ্যাডভেঞ্চার ও ৫০-প্লেয়ার এরিনা'
      : 'Mythic Bengali lantern-action adventure with 2P duel & 50-player arena',
    genre: isBn ? 'অ্যাকশন অ্যাডভেঞ্চার / বুলেট-হেল' : 'Action Adventure / Bullet-Hell',
    platforms: ['Web', 'Android', 'PC'],
    artStyle: isBn
      ? 'ডার্ক নেভি (#171C2E), সোনালি প্রদীপ আলো (#FFB000), টেরাকোটা মন্দির ও নদীর কুয়াশা'
      : 'Dark navy (#171C2E), warm golden lantern light (#FFB000), terracotta temple & river mist',
    targetAudience: isBn
      ? 'মোবাইল ও ওয়েব অ্যাকশন গেমার (১৩+ বছর)'
      : 'Mobile & web action gamers (13+)',
    status: 'beta',
    version: '2.4.0',
    leadDesigner: isBn ? 'প্রধান গেম ডিজাইনার' : 'Lead Game Designer',
    engine: 'React + TypeScript + HTML5 Canvas + WebSocket',
    elevatorPitch: isBn
      ? 'সন্ধ্যায় ঘেরা নদীর ঘাট, কুয়াশাচ্ছন্ন ম্যানগ্রোভ ও টেরাকোটা মন্দির জুড়ে হাতে প্রদীপ নিয়ে ছায়া-দানবদের মোকাবিলা করার দ্রুতগতির ২ডি অ্যাকশন গেম। একক অভিযান, ২-প্লেয়ার বন্ধু যুদ্ধ ও ৫০-প্লেয়ার গ্রুপ এরিনা—সবই এক ব্রাউজারে।'
      : 'A fast-paced 2D mythic lantern-action game across twilight river ghats, misty mangrove ruins, and a storm-lit terracotta temple—featuring solo endless tiers, 2P duels, and a 50-player group arena.',
    usp: isBn
      ? '১,০০,০০০+ অসীম লেভেল সিস্টেম, ২৩০টি চরিত্র রূপ, ১৪০+ ভাষার সাপোর্ট, লকড ভয়েস রিডআউট ও রিয়েল-টাইম অনলাইন রুম কোড।'
      : 'Endless 100,000-level tier system, 230 playable forms, 140+ language localization, locked multi-language TTS readout, and 1-hour online room codes.',
    controls: briefControls.map((item, idx) => ({
      id: `ctrl_${idx + 1}`,
      action: isBn ? item.labelBn : item.labelEn,
      keyboard:
        idx === 0
          ? 'WASD / Arrows + Mouse'
          : idx === 1
          ? 'Auto-Fire + Space / Click'
          : idx === 2
          ? 'Shift / Right Click / K'
          : idx === 3
          ? 'F (Shield) · E (Pulse)'
          : 'P1: WASD+Space · P2: Arrows+Enter',
      mobile:
        idx === 0
          ? isBn
            ? 'বাঁ দিকের জয়স্টিক'
            : 'Left virtual joystick'
          : idx === 1
          ? isBn
            ? 'আঘাত বাটন + অটো-ফায়ার'
            : 'Strike button + Auto-fire'
          : idx === 2
          ? isBn
            ? 'ড্যাশ বাটন'
            : 'Dash button'
          : idx === 3
          ? isBn
            ? 'রক্ষা / বিস্ফোরণ বাটন'
            : 'Guard / Pulse buttons'
          : isBn
          ? 'ডুয়াল টাচ প্যাড'
          : 'Dual touch pads',
      description: isBn ? item.valueBn : item.valueEn,
    })),
    coreLoop: isBn
      ? 'লড়াই শুরু → শত্রু ওয়েভ ধ্বংস ও গোলা ফিরিয়ে দেওয়া → দীপ-স্তম্ভ জ্বালিয়ে সুস্থ হওয়া → পাওয়ার-আপ/রিলিক সংগ্রহ → ডানের দ্বারে প্রবেশ → পরবর্তী লেভেল ও ২৩০ রূপ আনলক।'
      : 'Enter arena → Clear waves & deflect bolts → Light brass braziers to heal → Collect power-ups & relics → Step into exit portal → Unlock next level & stronger forms.',
    progressionSystem: isBn
      ? 'ধারাবাহিক লেভেল আনলক, অটো-সেভ, প্রতি ১০ লেভেলে স্থায়ী রিলিক, কয়েন/জেম আপগ্রেড, স্কোয়াড ও ড্রোন প্রযুক্তি এবং ২৩০টি আনলকযোগ্য চরিত্র ফর্ম।'
      : 'Sequential stage unlock with auto-save, permanent relics every 10 levels, coin/gem upgrades, squad & drone tech tree, and 230 unlockable fighter forms.',
    winLossConditions: isBn
      ? 'জয়: সব ওয়েভ ও বস হারিয়ে পোর্টালে প্রবেশ (ভার্সাস মোডে টার্গেট রাউন্ড জয়)। পরাজয়: HP ০ হয়ে যাওয়া।'
      : 'Win: Clear all waves/boss and enter exit portal (or reach target round wins in Versus). Loss: Player HP drops to 0.',
    difficultyNotes: isBn
      ? 'স্তর ১ (১–১ লক্ষ): সাধারণ · স্তর ২ (১,০০,০০১–২ লক্ষ): দুঃস্বপ্ন · স্তর ৩ (২,০০,০০১–৩ লক্ষ): নরক · প্রতি +১ লক্ষে অতল, প্রলয় ও মহাশূন্য স্তর।'
      : 'Tier 1 (1–100k): Standard · Tier 2 (100k–200k): Nightmare · Tier 3 (200k–300k): Hell · Every +100k unlocks Abyss, Cataclysm & Void epochs.',
    levelCount: isBn ? 'অসীম (১,০০,০০০+ প্রতি টায়ার)' : 'Endless (100,000+ per tier)',
    biomes: isBn
      ? '১. সন্ধ্যার নদীর ঘাট · ২. কুয়াশাচ্ছন্ন ম্যানগ্রোভ ধ্বংসাবশেষ · ৩. ঝড়ো টেরাকোটা মন্দির · ৪. ৫০-প্লেয়ার মহারণ এরিনা'
      : '1. Twilight River Ghat · 2. Misty Mangrove Ruins · 3. Storm-lit Terracotta Temple · 4. 50-Player Grand Arena',
    bossMilestones: isBn
      ? 'প্রতি ২ লেভেলে জায়ান্ট/টাইটান এবং প্রতি ১০, ২৫, ৫০ ও ১০০ লেভেলে বহু-ধাপের মহা-অসুর বস।'
      : 'Giants & Titans every 2 levels; multi-phase Mega Boss milestones every 10, 25, 50, and 100 levels.',
    powerUps: isBn
      ? 'শিল্ড বুস্ট, র‍্যাপিড ফায়ার, ম্যাগনেট, শকওয়েভ, ওভারচার্জ এবং প্রতি ১০ লেভেলে স্থায়ী রিলিক।'
      : 'Shield Boost, Rapid Fire, Magnet, Shockwave, Overcharge drops, plus permanent Relics every 10 levels.',
    enemies: enemyKeys.map((key) => {
      const e = BESTIARY_ENTRIES[key];
      return {
        id: `enemy_${key}`,
        name: isBn ? e.nameBn : e.nameEn,
        role: isBn ? e.titleBn : e.titleEn,
        hp: String(e.hp),
        threat: isBn ? e.threatBn : e.threatEn,
        weakness: (isBn ? e.weaknessesBn : e.weaknessesEn).join(' '),
        counterTip: isBn ? e.counterTipBn : e.counterTipEn,
      };
    }),
    releaseDate: '2027-02-15',
    budget: isBn ? '৳ ১,৫০,০০০ (আনুমানিক)' : '$1,500 (estimated)',
    teamSize: '4',
    teamRoles: isBn
      ? 'গেম ডিজাইনার (১), ফ্রন্টএন্ড/গেম ইঞ্জিনিয়ার (১), আর্ট ও অডিও ডিজাইনার (১), QA ও লোকালাইজেশন (১)'
      : 'Game Designer (1), Game/Frontend Engineer (1), Art & Audio Designer (1), QA & Localization (1)',
    audioDirection: isBn
      ? 'বাঁশি ও ঢোলের আবহে ডাইনামিক ব্যাকগ্রাউন্ড মিউজিক, স্পার্ক/ড্যাশ সাউন্ড এবং ভাষা-লকড ন্যাচারাল TTS ভয়েস গাইড।'
      : 'Dynamic ambient mythic music, crisp combat SFX, and language-locked natural TTS guide readout.',
    risks: isBn
      ? '৫০-প্লেয়ার এরিনায় মোবাইল FPS ড্রপ (পার্টিকেল ও প্রজেক্টাইল ক্যাপ দিয়ে সমাধান), এবং ডিভাইসে বাংলা TTS ভয়েস প্যাক না থাকা (নিউরাল TTS ও স্পষ্ট ফলব্যাক নোটিশ)।'
      : 'Mobile FPS dips in 50-player arena (mitigated via particle/projectile caps), missing native OS voice packs (mitigated via neural TTS & clear fallback notices).',
    milestones: [
      {
        id: 'ms_1',
        title: isBn ? 'মূল কম্ব্যাট ও ফুল-বাউন্ডারি ক্যামেরা' : 'Core combat & full-boundary camera',
        owner: isBn ? 'ইঞ্জিনিয়ারিং' : 'Engineering',
        dueDate: '2026-12-28',
        priority: 'high',
        status: 'done',
        notes: isBn
          ? 'পিঞ্চ-টু-জুম, ফিট বাটন ও মিনিম্যাপ সিঙ্ক সম্পন্ন।'
          : 'Pinch-to-zoom, Fit toggle, and minimap sync complete.',
      },
      {
        id: 'ms_2',
        title: isBn ? '১৪০+ ভাষা, RTL ও ভয়েস লকিং' : '140+ languages, RTL & voice lock',
        owner: isBn ? 'লোকালাইজেশন' : 'Localization',
        dueDate: '2027-01-10',
        priority: 'high',
        status: 'in_progress',
        notes: isBn
          ? 'bn / hi / ja / en / ar ভয়েস টেস্ট ও প্রুফরিডিং চলছে।'
          : 'Testing & proofreading bn / hi / ja / en / ar readouts.',
      },
      {
        id: 'ms_3',
        title: isBn ? '৫০-প্লেয়ার এরিনা লোড ও ব্যালেন্স টেস্ট' : '50-player arena load & balance QA',
        owner: 'QA',
        dueDate: '2027-01-28',
        priority: 'medium',
        status: 'planned',
        notes: isBn
          ? 'লো-এন্ড অ্যান্ড্রয়েড ডিভাইসে ৬০ FPS নিশ্চিত করা।'
          : 'Verify smooth frame pacing on low-end Android devices.',
      },
    ],
  };
}

export function createBlankDoc(lang: Language): GameDesignDocument {
  const isBn = lang === 'bn';
  const now = new Date().toISOString();
  return {
    id: makeId('gdd'),
    createdAt: now,
    updatedAt: now,
    title: '',
    tagline: '',
    genre: isBn ? 'অ্যাকশন' : 'Action',
    platforms: ['Web'],
    artStyle: '',
    targetAudience: '',
    status: 'concept',
    version: '0.1.0',
    leadDesigner: '',
    engine: '',
    elevatorPitch: '',
    usp: '',
    controls: [
      {
        id: makeId('ctrl'),
        action: isBn ? 'চলাচল' : 'Move',
        keyboard: 'WASD / Arrows',
        mobile: isBn ? 'জয়স্টিক' : 'Joystick',
        description: '',
      },
    ],
    coreLoop: '',
    progressionSystem: '',
    winLossConditions: '',
    difficultyNotes: '',
    levelCount: '',
    biomes: '',
    bossMilestones: '',
    powerUps: '',
    enemies: [
      {
        id: makeId('enemy'),
        name: '',
        role: '',
        hp: '100',
        threat: isBn ? 'মাঝারি' : 'Medium',
        weakness: '',
        counterTip: '',
      },
    ],
    releaseDate: '',
    budget: '',
    teamSize: '1',
    teamRoles: '',
    audioDirection: '',
    risks: '',
    milestones: [
      {
        id: makeId('ms'),
        title: isBn ? 'প্রোটোটাইপ তৈরি' : 'Build playable prototype',
        owner: '',
        dueDate: '',
        priority: 'high',
        status: 'planned',
        notes: '',
      },
    ],
  };
}

export function loadSavedDesignDocs(): GameDesignDocument[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DOCS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => item && typeof item === 'object' && typeof item.id === 'string');
  } catch {
    return [];
  }
}

export function saveDesignDocs(docs: GameDesignDocument[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveDraft(): GameDesignDocument | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && typeof parsed.id === 'string') {
      return parsed as GameDesignDocument;
    }
  } catch {
    // ignore corrupted draft
  }
  return null;
}

export function saveActiveDraft(doc: GameDesignDocument): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(doc));
  } catch {
    // ignore quota errors
  }
}

export function computeCompletionStats(doc: GameDesignDocument): {
  filled: number;
  total: number;
  percent: number;
} {
  const checks = [
    doc.title,
    doc.tagline,
    doc.genre,
    doc.platforms.length > 0 ? 'ok' : '',
    doc.artStyle,
    doc.targetAudience,
    doc.leadDesigner,
    doc.elevatorPitch,
    doc.usp,
    doc.coreLoop,
    doc.progressionSystem,
    doc.winLossConditions,
    doc.difficultyNotes,
    doc.levelCount,
    doc.biomes,
    doc.bossMilestones,
    doc.powerUps,
    doc.releaseDate,
    doc.budget,
    doc.teamRoles,
    doc.audioDirection,
    doc.risks,
    doc.controls.some((c) => c.action.trim()) ? 'ok' : '',
    doc.enemies.some((e) => e.name.trim()) ? 'ok' : '',
    doc.milestones.some((m) => m.title.trim()) ? 'ok' : '',
  ];
  const filled = checks.filter((v) => v.trim().length > 0).length;
  const total = checks.length;
  return {
    filled,
    total,
    percent: Math.round((filled / total) * 100),
  };
}

export function getStatusLabel(status: ProductionStatus, lang: Language): string {
  const found = PRODUCTION_STATUS_OPTIONS.find((o) => o.value === status);
  if (!found) return status;
  return lang === 'bn' ? found.bn : found.en;
}

export function serializeDocToJson(doc: GameDesignDocument): string {
  return JSON.stringify(
    {
      schema: 'game-design-production-form-v1',
      exportedAt: new Date().toISOString(),
      document: doc,
    },
    null,
    2
  );
}

export function serializeDocToMarkdown(doc: GameDesignDocument, lang: Language): string {
  const isBn = lang === 'bn';
  const lines: string[] = [];
  lines.push(`# ${doc.title || (isBn ? 'শিরোনামহীন গেম প্রজেক্ট' : 'Untitled Game Project')}`);
  if (doc.tagline) lines.push(`> ${doc.tagline}`);
  lines.push('');
  lines.push(`- **${isBn ? 'ধরন' : 'Genre'}:** ${doc.genre || '-'}`);
  lines.push(`- **${isBn ? 'প্ল্যাটফর্ম' : 'Platforms'}:** ${doc.platforms.join(', ') || '-'}`);
  lines.push(`- **${isBn ? 'অবস্থা' : 'Status'}:** ${getStatusLabel(doc.status, lang)}`);
  lines.push(`- **${isBn ? 'ভার্সন' : 'Version'}:** ${doc.version || '-'}`);
  lines.push(`- **${isBn ? 'প্রধান ডিজাইনার' : 'Lead Designer'}:** ${doc.leadDesigner || '-'}`);
  lines.push(`- **${isBn ? 'ইঞ্জিন / স্ট্যাক' : 'Engine / Stack'}:** ${doc.engine || '-'}`);
  lines.push(`- **${isBn ? 'টার্গেট অডিয়েন্স' : 'Target Audience'}:** ${doc.targetAudience || '-'}`);
  lines.push(`- **${isBn ? 'আর্ট স্টাইল' : 'Art Style'}:** ${doc.artStyle || '-'}`);
  lines.push('');

  lines.push(`## ${isBn ? '১. মূল ধারণা' : '1. Concept Overview'}`);
  lines.push(`### ${isBn ? 'সারাংশ (Elevator Pitch)' : 'Elevator Pitch'}`);
  lines.push(doc.elevatorPitch || '-');
  lines.push('');
  lines.push(`### ${isBn ? 'বিশেষত্ব (USP)' : 'Unique Selling Points'}`);
  lines.push(doc.usp || '-');
  lines.push('');

  lines.push(`## ${isBn ? '২. নিয়ন্ত্রণ ও মেকানিক্স' : '2. Controls & Mechanics'}`);
  if (doc.controls.length > 0) {
    lines.push(
      isBn
        ? '| কাজ | কীবোর্ড | মোবাইল | বিবরণ |'
        : '| Action | Keyboard | Mobile | Description |'
    );
    lines.push('| --- | --- | --- | --- |');
    for (const c of doc.controls) {
      lines.push(
        `| ${c.action || '-'} | ${c.keyboard || '-'} | ${c.mobile || '-'} | ${(c.description || '-').replace(/\|/g, '\\|')} |`
      );
    }
    lines.push('');
  }
  lines.push(`- **${isBn ? 'কোর গেম লুপ' : 'Core Loop'}:** ${doc.coreLoop || '-'}`);
  lines.push(`- **${isBn ? 'অগ্রগতি ব্যবস্থা' : 'Progression'}:** ${doc.progressionSystem || '-'}`);
  lines.push(`- **${isBn ? 'জয়/পরাজয় শর্ত' : 'Win/Loss Conditions'}:** ${doc.winLossConditions || '-'}`);
  lines.push(`- **${isBn ? 'কঠিনতার স্তর' : 'Difficulty Tiers'}:** ${doc.difficultyNotes || '-'}`);
  lines.push('');

  lines.push(`## ${isBn ? '৩. লেভেল, শত্রু ও বস' : '3. Levels, Enemies & Bosses'}`);
  lines.push(`- **${isBn ? 'মোট লেভেল' : 'Total Levels'}:** ${doc.levelCount || '-'}`);
  lines.push(`- **${isBn ? 'বায়োম / পরিবেশ' : 'Biomes / Environments'}:** ${doc.biomes || '-'}`);
  lines.push(`- **${isBn ? 'বস মাইলস্টোন' : 'Boss Milestones'}:** ${doc.bossMilestones || '-'}`);
  lines.push(`- **${isBn ? 'পাওয়ার-আপ ও রিলিক' : 'Power-Ups & Relics'}:** ${doc.powerUps || '-'}`);
  lines.push('');
  if (doc.enemies.length > 0) {
    lines.push(
      isBn
        ? '| শত্রু | ভূমিকা | HP | হুমকি | দুর্বলতা ও কৌশল |'
        : '| Enemy | Role | HP | Threat | Weakness & Counter |'
    );
    lines.push('| --- | --- | --- | --- | --- |');
    for (const e of doc.enemies) {
      const tip = `${e.weakness} ${e.counterTip}`.trim() || '-';
      lines.push(
        `| ${e.name || '-'} | ${e.role || '-'} | ${e.hp || '-'} | ${e.threat || '-'} | ${tip.replace(/\|/g, '\\|')} |`
      );
    }
    lines.push('');
  }

  lines.push(`## ${isBn ? '৪. প্রোডাকশন, টিম ও মাইলস্টোন' : '4. Production, Team & Milestones'}`);
  lines.push(`- **${isBn ? 'প্রকাশের লক্ষ্য তারিখ' : 'Target Release'}:** ${doc.releaseDate || '-'}`);
  lines.push(`- **${isBn ? 'বাজেট' : 'Budget'}:** ${doc.budget || '-'}`);
  lines.push(`- **${isBn ? 'টিম সাইজ' : 'Team Size'}:** ${doc.teamSize || '-'}`);
  lines.push(`- **${isBn ? 'টিমের ভূমিকা' : 'Team Roles'}:** ${doc.teamRoles || '-'}`);
  lines.push(`- **${isBn ? 'অডিও ও ভয়েস পরিকল্পনা' : 'Audio & Voice Direction'}:** ${doc.audioDirection || '-'}`);
  lines.push(`- **${isBn ? 'ঝুঁকি ও সমাধান' : 'Risks & Mitigation'}:** ${doc.risks || '-'}`);
  lines.push('');
  if (doc.milestones.length > 0) {
    lines.push(
      isBn
        ? '| মাইলস্টোন | দায়িত্ব | তারিখ | গুরুত্ব | অবস্থা | নোট |'
        : '| Milestone | Owner | Due Date | Priority | Status | Notes |'
    );
    lines.push('| --- | --- | --- | --- | --- | --- |');
    for (const m of doc.milestones) {
      lines.push(
        `| ${m.title || '-'} | ${m.owner || '-'} | ${m.dueDate || '-'} | ${m.priority} | ${m.status} | ${(m.notes || '-').replace(/\|/g, '\\|')} |`
      );
    }
  }
  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  const clean = value.replace(/\r?\n/g, ' ');
  return `"${clean.replace(/"/g, '""')}"`;
}

export function serializeDocToCsv(doc: GameDesignDocument, lang: Language): string {
  const isBn = lang === 'bn';
  const rows: string[][] = [
    [isBn ? 'বিভাগ' : 'Section', isBn ? 'ফিল্ড / নাম' : 'Field / Name', isBn ? 'তথ্য' : 'Value', isBn ? 'অতিরিক্ত তথ্য' : 'Extra'],
    [isBn ? 'মূল তথ্য' : 'Overview', isBn ? 'গেমের নাম' : 'Title', doc.title, doc.tagline],
    [isBn ? 'মূল তথ্য' : 'Overview', isBn ? 'ধরন' : 'Genre', doc.genre, doc.platforms.join(' | ')],
    [isBn ? 'মূল তথ্য' : 'Overview', isBn ? 'অবস্থা' : 'Status', getStatusLabel(doc.status, lang), doc.version],
    [isBn ? 'মূল তথ্য' : 'Overview', isBn ? 'ডিজাইনার' : 'Lead Designer', doc.leadDesigner, doc.engine],
    [isBn ? 'মূল তথ্য' : 'Overview', isBn ? 'সারাংশ' : 'Pitch', doc.elevatorPitch, doc.usp],
    [isBn ? 'প্রোডাকশন' : 'Production', isBn ? 'প্রকাশের তারিখ' : 'Release Date', doc.releaseDate, doc.budget],
    [isBn ? 'প্রোডাকশন' : 'Production', isBn ? 'টিম' : 'Team', doc.teamSize, doc.teamRoles],
  ];
  for (const c of doc.controls) {
    rows.push([isBn ? 'নিয়ন্ত্রণ' : 'Control', c.action, `KB: ${c.keyboard} | Mobile: ${c.mobile}`, c.description]);
  }
  for (const e of doc.enemies) {
    rows.push([isBn ? 'শত্রু' : 'Enemy', e.name, `${e.role} | HP: ${e.hp} | ${e.threat}`, `${e.weakness} ${e.counterTip}`.trim()]);
  }
  for (const m of doc.milestones) {
    rows.push([isBn ? 'মাইলস্টোন' : 'Milestone', m.title, `${m.owner} | ${m.dueDate} | ${m.priority} | ${m.status}`, m.notes]);
  }
  // Prefix UTF-8 BOM so Bengali renders accurately in Excel/Sheets
  return `\uFEFF${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\n')}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function serializeDocToPrintableHtml(doc: GameDesignDocument, lang: Language): string {
  const isBn = lang === 'bn';
  const dir = getLanguageMeta(lang).rtl ? 'rtl' : 'ltr';
  const controlsRows = doc.controls
    .map(
      (c) =>
        `<tr><td>${escapeHtml(c.action)}</td><td>${escapeHtml(c.keyboard)}</td><td>${escapeHtml(c.mobile)}</td><td>${escapeHtml(c.description)}</td></tr>`
    )
    .join('');
  const enemyRows = doc.enemies
    .map(
      (e) =>
        `<tr><td><strong>${escapeHtml(e.name)}</strong><br/><small>${escapeHtml(e.role)}</small></td><td>${escapeHtml(e.hp)}</td><td>${escapeHtml(e.threat)}</td><td>${escapeHtml(`${e.weakness} ${e.counterTip}`.trim())}</td></tr>`
    )
    .join('');
  const milestoneRows = doc.milestones
    .map(
      (m) =>
        `<tr><td>${escapeHtml(m.title)}</td><td>${escapeHtml(m.owner)}</td><td>${escapeHtml(m.dueDate)}</td><td>${escapeHtml(m.priority)}</td><td>${escapeHtml(m.status)}</td><td>${escapeHtml(m.notes)}</td></tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="${escapeHtml(lang)}" dir="${dir}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(doc.title || 'Game Design Document')}</title>
<style>
  body { font-family: system-ui, -apple-system, 'Noto Sans Bengali', sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 28px; line-height: 1.55; }
  .sheet { max-width: 920px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 12px; padding: 28px 32px; }
  header { border-bottom: 3px solid #f59e0b; padding-bottom: 14px; margin-bottom: 22px; }
  h1 { margin: 0; font-size: 26px; color: #0f172a; }
  .tagline { margin: 6px 0 0; color: #475569; font-size: 14px; }
  .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin: 16px 0 22px; background: #f1f5f9; padding: 14px; border-radius: 8px; font-size: 13px; }
  h2 { font-size: 17px; color: #1e293b; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-top: 24px; }
  p { margin: 8px 0; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: start; vertical-align: top; }
  th { background: #141b33; color: #ffb000; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: none; padding: 0; } }
</style>
</head>
<body>
  <div class="sheet">
    <header>
      <h1>${escapeHtml(doc.title || (isBn ? 'শিরোনামহীন গেম প্রজেক্ট' : 'Untitled Game Project'))}</h1>
      <p class="tagline">${escapeHtml(doc.tagline)}</p>
    </header>
    <div class="meta">
      <div><strong>${isBn ? 'ধরন' : 'Genre'}:</strong> ${escapeHtml(doc.genre)}</div>
      <div><strong>${isBn ? 'প্ল্যাটফর্ম' : 'Platforms'}:</strong> ${escapeHtml(doc.platforms.join(', '))}</div>
      <div><strong>${isBn ? 'অবস্থা' : 'Status'}:</strong> ${escapeHtml(getStatusLabel(doc.status, lang))}</div>
      <div><strong>${isBn ? 'ভার্সন' : 'Version'}:</strong> ${escapeHtml(doc.version)}</div>
      <div><strong>${isBn ? 'প্রধান ডিজাইনার' : 'Lead Designer'}:</strong> ${escapeHtml(doc.leadDesigner)}</div>
      <div><strong>${isBn ? 'ইঞ্জিন' : 'Engine'}:</strong> ${escapeHtml(doc.engine)}</div>
    </div>
    <h2>${isBn ? '১. ধারণা ও বিশেষত্ব' : '1. Concept & Vision'}</h2>
    <p><strong>${isBn ? 'সারাংশ' : 'Elevator Pitch'}:</strong> ${escapeHtml(doc.elevatorPitch)}</p>
    <p><strong>${isBn ? 'বিশেষত্ব (USP)' : 'USP'}:</strong> ${escapeHtml(doc.usp)}</p>
    <p><strong>${isBn ? 'আর্ট স্টাইল' : 'Art Style'}:</strong> ${escapeHtml(doc.artStyle)}</p>
    <p><strong>${isBn ? 'টার্গেট অডিয়েন্স' : 'Target Audience'}:</strong> ${escapeHtml(doc.targetAudience)}</p>
    <h2>${isBn ? '২. নিয়ন্ত্রণ ও গেমপ্লে মেকানিক্স' : '2. Controls & Gameplay Mechanics'}</h2>
    <table><thead><tr><th>${isBn ? 'কাজ' : 'Action'}</th><th>${isBn ? 'কীবোর্ড' : 'Keyboard'}</th><th>${isBn ? 'মোবাইল' : 'Mobile'}</th><th>${isBn ? 'বিবরণ' : 'Description'}</th></tr></thead><tbody>${controlsRows}</tbody></table>
    <p><strong>${isBn ? 'কোর গেম লুপ' : 'Core Loop'}:</strong> ${escapeHtml(doc.coreLoop)}</p>
    <p><strong>${isBn ? 'অগ্রগতি ব্যবস্থা' : 'Progression'}:</strong> ${escapeHtml(doc.progressionSystem)}</p>
    <p><strong>${isBn ? 'জয়/পরাজয় শর্ত' : 'Win/Loss Conditions'}:</strong> ${escapeHtml(doc.winLossConditions)}</p>
    <p><strong>${isBn ? 'কঠিনতার স্তর' : 'Difficulty Tiers'}:</strong> ${escapeHtml(doc.difficultyNotes)}</p>
    <h2>${isBn ? '৩. লেভেল, শত্রু ও বস' : '3. Levels, Enemies & Bosses'}</h2>
    <p><strong>${isBn ? 'লেভেল সংখ্যা' : 'Levels'}:</strong> ${escapeHtml(doc.levelCount)} | <strong>${isBn ? 'বায়োম' : 'Biomes'}:</strong> ${escapeHtml(doc.biomes)}</p>
    <p><strong>${isBn ? 'বস মাইলস্টোন' : 'Boss Milestones'}:</strong> ${escapeHtml(doc.bossMilestones)}</p>
    <p><strong>${isBn ? 'পাওয়ার-আপ' : 'Power-Ups'}:</strong> ${escapeHtml(doc.powerUps)}</p>
    <table><thead><tr><th>${isBn ? 'শত্রু' : 'Enemy'}</th><th>HP</th><th>${isBn ? 'হুমকি' : 'Threat'}</th><th>${isBn ? 'দুর্বলতা ও কৌশল' : 'Weakness & Counter'}</th></tr></thead><tbody>${enemyRows}</tbody></table>
    <h2>${isBn ? '৪. প্রোডাকশন, টিম ও মাইলস্টোন' : '4. Production, Team & Milestones'}</h2>
    <p><strong>${isBn ? 'প্রকাশের লক্ষ্য তারিখ' : 'Target Release'}:</strong> ${escapeHtml(doc.releaseDate)} | <strong>${isBn ? 'বাজেট' : 'Budget'}:</strong> ${escapeHtml(doc.budget)} | <strong>${isBn ? 'টিম সাইজ' : 'Team Size'}:</strong> ${escapeHtml(doc.teamSize)}</p>
    <p><strong>${isBn ? 'টিমের ভূমিকা' : 'Team Roles'}:</strong> ${escapeHtml(doc.teamRoles)}</p>
    <p><strong>${isBn ? 'অডিও ও ভয়েস' : 'Audio & Voice'}:</strong> ${escapeHtml(doc.audioDirection)}</p>
    <p><strong>${isBn ? 'ঝুঁকি ও সমাধান' : 'Risks & Mitigation'}:</strong> ${escapeHtml(doc.risks)}</p>
    <table><thead><tr><th>${isBn ? 'মাইলস্টোন' : 'Milestone'}</th><th>${isBn ? 'দায়িত্ব' : 'Owner'}</th><th>${isBn ? 'তারিখ' : 'Due Date'}</th><th>${isBn ? 'গুরুত্ব' : 'Priority'}</th><th>${isBn ? 'অবস্থা' : 'Status'}</th><th>${isBn ? 'নোট' : 'Notes'}</th></tr></thead><tbody>${milestoneRows}</tbody></table>
  </div>
</body>
</html>`;
}

export function parseImportedDoc(rawJson: string): GameDesignDocument | null {
  try {
    const parsed = JSON.parse(rawJson);
    const candidate = parsed?.document && typeof parsed.document === 'object' ? parsed.document : parsed;
    if (!candidate || typeof candidate !== 'object') return null;

    const now = new Date().toISOString();
    const asStr = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
    const asArr = (v: unknown): string[] =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
    const statusVal = candidate.status as ProductionStatus;
    const validStatus: ProductionStatus = PRODUCTION_STATUS_OPTIONS.some((o) => o.value === statusVal)
      ? statusVal
      : 'concept';

    return {
      id: asStr(candidate.id) || makeId('gdd'),
      createdAt: asStr(candidate.createdAt) || now,
      updatedAt: now,
      title: asStr(candidate.title),
      tagline: asStr(candidate.tagline),
      genre: asStr(candidate.genre),
      platforms: asArr(candidate.platforms),
      artStyle: asStr(candidate.artStyle),
      targetAudience: asStr(candidate.targetAudience),
      status: validStatus,
      version: asStr(candidate.version, '0.1.0'),
      leadDesigner: asStr(candidate.leadDesigner),
      engine: asStr(candidate.engine),
      elevatorPitch: asStr(candidate.elevatorPitch),
      usp: asStr(candidate.usp),
      controls: Array.isArray(candidate.controls)
        ? candidate.controls.map((c: Record<string, unknown>) => ({
            id: asStr(c?.id) || makeId('ctrl'),
            action: asStr(c?.action),
            keyboard: asStr(c?.keyboard),
            mobile: asStr(c?.mobile),
            description: asStr(c?.description),
          }))
        : [],
      coreLoop: asStr(candidate.coreLoop),
      progressionSystem: asStr(candidate.progressionSystem),
      winLossConditions: asStr(candidate.winLossConditions),
      difficultyNotes: asStr(candidate.difficultyNotes),
      levelCount: asStr(candidate.levelCount),
      biomes: asStr(candidate.biomes),
      bossMilestones: asStr(candidate.bossMilestones),
      powerUps: asStr(candidate.powerUps),
      enemies: Array.isArray(candidate.enemies)
        ? candidate.enemies.map((e: Record<string, unknown>) => ({
            id: asStr(e?.id) || makeId('enemy'),
            name: asStr(e?.name),
            role: asStr(e?.role),
            hp: asStr(e?.hp, '100'),
            threat: asStr(e?.threat),
            weakness: asStr(e?.weakness),
            counterTip: asStr(e?.counterTip),
          }))
        : [],
      releaseDate: asStr(candidate.releaseDate),
      budget: asStr(candidate.budget),
      teamSize: asStr(candidate.teamSize, '1'),
      teamRoles: asStr(candidate.teamRoles),
      audioDirection: asStr(candidate.audioDirection),
      risks: asStr(candidate.risks),
      milestones: Array.isArray(candidate.milestones)
        ? candidate.milestones.map((m: Record<string, unknown>) => ({
            id: asStr(m?.id) || makeId('ms'),
            title: asStr(m?.title),
            owner: asStr(m?.owner),
            dueDate: asStr(m?.dueDate),
            priority: m?.priority === 'high' || m?.priority === 'low' ? m.priority : 'medium',
            status: m?.status === 'in_progress' || m?.status === 'done' ? m.status : 'planned',
            notes: asStr(m?.notes),
          }))
        : [],
    };
  } catch {
    return null;
  }
}

export function slugifyFilename(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'game-design-doc';
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
