import type { TranslationKey } from './i18nSchema';

export type EmoteId =
  | 'cry'
  | 'laugh'
  | 'victory'
  | 'gg'
  | 'shocked'
  | 'angry'
  | 'wave'
  | 'cool'
  | 'heart'
  | 'thinking'
  | 'fire'
  | 'mindblown'
  | 'tease'
  | 'salute'
  | 'highfive'
  | 'sleepy'
  | 'scared'
  | 'party'
  | 'thumbsup'
  | 'shhh'
  | 'rofl'
  | 'wink'
  | 'smirk'
  | 'starstruck'
  | 'pleading'
  | 'sweat'
  | 'dizzy'
  | 'nerd'
  | 'king'
  | 'flex'
  | 'rock'
  | 'peace'
  | 'hundred'
  | 'bullseye'
  | 'lightning'
  | 'boom'
  | 'rocket'
  | 'gem'
  | 'clown'
  | 'ghost'
  | 'devil'
  | 'angel'
  | 'robot'
  | 'alien'
  | 'skull'
  | 'eyes'
  | 'rage'
  | 'eyeroll'
  | 'zipped'
  | 'medal';

export interface EmoteDef {
  id: EmoteId;
  emoji: string;
  labelKey: TranslationKey;
  accentColor: string;
  bubbleBg: string;
  borderColor: string;
}

export const EMOTE_DEFS: readonly EmoteDef[] = [
  {
    id: 'cry',
    emoji: '😭',
    labelKey: 'emoteCry',
    accentColor: '#38BDF8',
    bubbleBg: 'rgba(12, 74, 110, 0.94)',
    borderColor: '#7DD3FC',
  },
  {
    id: 'laugh',
    emoji: '😂',
    labelKey: 'emoteLaugh',
    accentColor: '#FACC15',
    bubbleBg: 'rgba(113, 63, 18, 0.94)',
    borderColor: '#FDE047',
  },
  {
    id: 'victory',
    emoji: '🏆',
    labelKey: 'emoteVictory',
    accentColor: '#F59E0B',
    bubbleBg: 'rgba(120, 53, 15, 0.94)',
    borderColor: '#FCD34D',
  },
  {
    id: 'gg',
    emoji: '👏',
    labelKey: 'emoteGg',
    accentColor: '#34D399',
    bubbleBg: 'rgba(6, 78, 59, 0.94)',
    borderColor: '#6EE7B7',
  },
  {
    id: 'shocked',
    emoji: '😱',
    labelKey: 'emoteShocked',
    accentColor: '#C084FC',
    bubbleBg: 'rgba(88, 28, 135, 0.94)',
    borderColor: '#E9D5FF',
  },
  {
    id: 'angry',
    emoji: '😡',
    labelKey: 'emoteAngry',
    accentColor: '#EF4444',
    bubbleBg: 'rgba(127, 29, 29, 0.94)',
    borderColor: '#FCA5A5',
  },
  {
    id: 'wave',
    emoji: '👋',
    labelKey: 'emoteWave',
    accentColor: '#60A5FA',
    bubbleBg: 'rgba(30, 58, 138, 0.94)',
    borderColor: '#93C5FD',
  },
  {
    id: 'cool',
    emoji: '😎',
    labelKey: 'emoteCool',
    accentColor: '#22D3EE',
    bubbleBg: 'rgba(22, 78, 99, 0.94)',
    borderColor: '#67E8F9',
  },
  {
    id: 'heart',
    emoji: '❤️',
    labelKey: 'emoteHeart',
    accentColor: '#FB7185',
    bubbleBg: 'rgba(136, 19, 55, 0.94)',
    borderColor: '#FDA4AF',
  },
  {
    id: 'thinking',
    emoji: '🤔',
    labelKey: 'emoteThinking',
    accentColor: '#FBBF24',
    bubbleBg: 'rgba(92, 61, 14, 0.94)',
    borderColor: '#FDE68A',
  },
  {
    id: 'fire',
    emoji: '🔥',
    labelKey: 'emoteFire',
    accentColor: '#F97316',
    bubbleBg: 'rgba(124, 45, 18, 0.94)',
    borderColor: '#FDBA74',
  },
  {
    id: 'mindblown',
    emoji: '🤯',
    labelKey: 'emoteMindblown',
    accentColor: '#E879F9',
    bubbleBg: 'rgba(112, 26, 117, 0.94)',
    borderColor: '#F5D0FE',
  },
  {
    id: 'tease',
    emoji: '😜',
    labelKey: 'emoteTease',
    accentColor: '#EC4899',
    bubbleBg: 'rgba(131, 24, 67, 0.94)',
    borderColor: '#F9A8D4',
  },
  {
    id: 'salute',
    emoji: '🫡',
    labelKey: 'emoteSalute',
    accentColor: '#A3E635',
    bubbleBg: 'rgba(54, 83, 20, 0.94)',
    borderColor: '#D9F99D',
  },
  {
    id: 'highfive',
    emoji: '🙌',
    labelKey: 'emoteHighfive',
    accentColor: '#2DD4BF',
    bubbleBg: 'rgba(17, 94, 89, 0.94)',
    borderColor: '#99F6E4',
  },
  {
    id: 'sleepy',
    emoji: '😴',
    labelKey: 'emoteSleepy',
    accentColor: '#818CF8',
    bubbleBg: 'rgba(49, 46, 129, 0.94)',
    borderColor: '#C7D2FE',
  },
  {
    id: 'scared',
    emoji: '😨',
    labelKey: 'emoteScared',
    accentColor: '#94A3B8',
    bubbleBg: 'rgba(30, 41, 59, 0.95)',
    borderColor: '#CBD5E1',
  },
  {
    id: 'party',
    emoji: '🥳',
    labelKey: 'emoteParty',
    accentColor: '#F472B6',
    bubbleBg: 'rgba(107, 33, 168, 0.94)',
    borderColor: '#FBCFE8',
  },
  {
    id: 'thumbsup',
    emoji: '👍',
    labelKey: 'emoteThumbsup',
    accentColor: '#4ADE80',
    bubbleBg: 'rgba(20, 83, 45, 0.94)',
    borderColor: '#86EFAC',
  },
  {
    id: 'shhh',
    emoji: '🤫',
    labelKey: 'emoteShhh',
    accentColor: '#A78BFA',
    bubbleBg: 'rgba(59, 7, 100, 0.94)',
    borderColor: '#DDD6FE',
  },
  {
    id: 'rofl',
    emoji: '🤣',
    labelKey: 'emoteRofl',
    accentColor: '#FACC15',
    bubbleBg: 'rgba(133, 77, 14, 0.94)',
    borderColor: '#FEF08A',
  },
  {
    id: 'wink',
    emoji: '😉',
    labelKey: 'emoteWink',
    accentColor: '#38BDF8',
    bubbleBg: 'rgba(7, 89, 133, 0.94)',
    borderColor: '#BAE6FD',
  },
  {
    id: 'smirk',
    emoji: '😏',
    labelKey: 'emoteSmirk',
    accentColor: '#A855F7',
    bubbleBg: 'rgba(76, 29, 149, 0.94)',
    borderColor: '#D8B4FE',
  },
  {
    id: 'starstruck',
    emoji: '🤩',
    labelKey: 'emoteStarstruck',
    accentColor: '#FBBF24',
    bubbleBg: 'rgba(120, 53, 15, 0.94)',
    borderColor: '#FDE68A',
  },
  {
    id: 'pleading',
    emoji: '🥺',
    labelKey: 'emotePleading',
    accentColor: '#60A5FA',
    bubbleBg: 'rgba(30, 64, 175, 0.94)',
    borderColor: '#BFDBFE',
  },
  {
    id: 'sweat',
    emoji: '😅',
    labelKey: 'emoteSweat',
    accentColor: '#38BDF8',
    bubbleBg: 'rgba(14, 116, 144, 0.94)',
    borderColor: '#A5F3FC',
  },
  {
    id: 'dizzy',
    emoji: '😵',
    labelKey: 'emoteDizzy',
    accentColor: '#C084FC',
    bubbleBg: 'rgba(88, 28, 135, 0.94)',
    borderColor: '#E9D5FF',
  },
  {
    id: 'nerd',
    emoji: '🤓',
    labelKey: 'emoteNerd',
    accentColor: '#34D399',
    bubbleBg: 'rgba(6, 95, 70, 0.94)',
    borderColor: '#A7F3D0',
  },
  {
    id: 'king',
    emoji: '👑',
    labelKey: 'emoteKing',
    accentColor: '#F59E0B',
    bubbleBg: 'rgba(113, 63, 18, 0.94)',
    borderColor: '#FDE047',
  },
  {
    id: 'flex',
    emoji: '💪',
    labelKey: 'emoteFlex',
    accentColor: '#FB923C',
    bubbleBg: 'rgba(124, 45, 18, 0.94)',
    borderColor: '#FED7AA',
  },
  {
    id: 'rock',
    emoji: '🤘',
    labelKey: 'emoteRock',
    accentColor: '#F43F5E',
    bubbleBg: 'rgba(136, 19, 55, 0.94)',
    borderColor: '#FDA4AF',
  },
  {
    id: 'peace',
    emoji: '✌️',
    labelKey: 'emotePeace',
    accentColor: '#2DD4BF',
    bubbleBg: 'rgba(19, 78, 74, 0.94)',
    borderColor: '#99F6E4',
  },
  {
    id: 'hundred',
    emoji: '💯',
    labelKey: 'emoteHundred',
    accentColor: '#EF4444',
    bubbleBg: 'rgba(127, 29, 29, 0.94)',
    borderColor: '#FECACA',
  },
  {
    id: 'bullseye',
    emoji: '🎯',
    labelKey: 'emoteBullseye',
    accentColor: '#F43F5E',
    bubbleBg: 'rgba(136, 19, 55, 0.94)',
    borderColor: '#FECDD3',
  },
  {
    id: 'lightning',
    emoji: '⚡',
    labelKey: 'emoteLightning',
    accentColor: '#FACC15',
    bubbleBg: 'rgba(113, 63, 18, 0.94)',
    borderColor: '#FEF08A',
  },
  {
    id: 'boom',
    emoji: '💥',
    labelKey: 'emoteBoom',
    accentColor: '#F97316',
    bubbleBg: 'rgba(124, 45, 18, 0.94)',
    borderColor: '#FDBA74',
  },
  {
    id: 'rocket',
    emoji: '🚀',
    labelKey: 'emoteRocket',
    accentColor: '#38BDF8',
    bubbleBg: 'rgba(12, 74, 110, 0.94)',
    borderColor: '#7DD3FC',
  },
  {
    id: 'gem',
    emoji: '💎',
    labelKey: 'emoteGem',
    accentColor: '#22D3EE',
    bubbleBg: 'rgba(21, 94, 117, 0.94)',
    borderColor: '#A5F3FC',
  },
  {
    id: 'clown',
    emoji: '🤡',
    labelKey: 'emoteClown',
    accentColor: '#FB7185',
    bubbleBg: 'rgba(131, 24, 67, 0.94)',
    borderColor: '#FBCFE8',
  },
  {
    id: 'ghost',
    emoji: '👻',
    labelKey: 'emoteGhost',
    accentColor: '#E2E8F0',
    bubbleBg: 'rgba(30, 41, 59, 0.95)',
    borderColor: '#F1F5F9',
  },
  {
    id: 'devil',
    emoji: '😈',
    labelKey: 'emoteDevil',
    accentColor: '#C084FC',
    bubbleBg: 'rgba(88, 28, 135, 0.94)',
    borderColor: '#D8B4FE',
  },
  {
    id: 'angel',
    emoji: '😇',
    labelKey: 'emoteAngel',
    accentColor: '#FDE047',
    bubbleBg: 'rgba(30, 58, 138, 0.94)',
    borderColor: '#FEF08A',
  },
  {
    id: 'robot',
    emoji: '🤖',
    labelKey: 'emoteRobot',
    accentColor: '#94A3B8',
    bubbleBg: 'rgba(15, 23, 42, 0.95)',
    borderColor: '#CBD5E1',
  },
  {
    id: 'alien',
    emoji: '👽',
    labelKey: 'emoteAlien',
    accentColor: '#4ADE80',
    bubbleBg: 'rgba(20, 83, 45, 0.94)',
    borderColor: '#86EFAC',
  },
  {
    id: 'skull',
    emoji: '💀',
    labelKey: 'emoteSkull',
    accentColor: '#CBD5E1',
    bubbleBg: 'rgba(15, 23, 42, 0.95)',
    borderColor: '#94A3B8',
  },
  {
    id: 'eyes',
    emoji: '👀',
    labelKey: 'emoteEyes',
    accentColor: '#60A5FA',
    bubbleBg: 'rgba(30, 41, 59, 0.95)',
    borderColor: '#93C5FD',
  },
  {
    id: 'rage',
    emoji: '🤬',
    labelKey: 'emoteRage',
    accentColor: '#DC2626',
    bubbleBg: 'rgba(127, 29, 29, 0.95)',
    borderColor: '#FCA5A5',
  },
  {
    id: 'eyeroll',
    emoji: '🙄',
    labelKey: 'emoteEyeroll',
    accentColor: '#94A3B8',
    bubbleBg: 'rgba(51, 65, 85, 0.95)',
    borderColor: '#CBD5E1',
  },
  {
    id: 'zipped',
    emoji: '🤐',
    labelKey: 'emoteZipped',
    accentColor: '#A78BFA',
    bubbleBg: 'rgba(49, 46, 129, 0.94)',
    borderColor: '#C4B5FD',
  },
  {
    id: 'medal',
    emoji: '🥇',
    labelKey: 'emoteMedal',
    accentColor: '#F59E0B',
    bubbleBg: 'rgba(120, 53, 15, 0.94)',
    borderColor: '#FDE68A',
  },
] as const;

export const EMOTE_MAP: Record<EmoteId, EmoteDef> = {
  cry: EMOTE_DEFS[0],
  laugh: EMOTE_DEFS[1],
  victory: EMOTE_DEFS[2],
  gg: EMOTE_DEFS[3],
  shocked: EMOTE_DEFS[4],
  angry: EMOTE_DEFS[5],
  wave: EMOTE_DEFS[6],
  cool: EMOTE_DEFS[7],
  heart: EMOTE_DEFS[8],
  thinking: EMOTE_DEFS[9],
  fire: EMOTE_DEFS[10],
  mindblown: EMOTE_DEFS[11],
  tease: EMOTE_DEFS[12],
  salute: EMOTE_DEFS[13],
  highfive: EMOTE_DEFS[14],
  sleepy: EMOTE_DEFS[15],
  scared: EMOTE_DEFS[16],
  party: EMOTE_DEFS[17],
  thumbsup: EMOTE_DEFS[18],
  shhh: EMOTE_DEFS[19],
  rofl: EMOTE_DEFS[20],
  wink: EMOTE_DEFS[21],
  smirk: EMOTE_DEFS[22],
  starstruck: EMOTE_DEFS[23],
  pleading: EMOTE_DEFS[24],
  sweat: EMOTE_DEFS[25],
  dizzy: EMOTE_DEFS[26],
  nerd: EMOTE_DEFS[27],
  king: EMOTE_DEFS[28],
  flex: EMOTE_DEFS[29],
  rock: EMOTE_DEFS[30],
  peace: EMOTE_DEFS[31],
  hundred: EMOTE_DEFS[32],
  bullseye: EMOTE_DEFS[33],
  lightning: EMOTE_DEFS[34],
  boom: EMOTE_DEFS[35],
  rocket: EMOTE_DEFS[36],
  gem: EMOTE_DEFS[37],
  clown: EMOTE_DEFS[38],
  ghost: EMOTE_DEFS[39],
  devil: EMOTE_DEFS[40],
  angel: EMOTE_DEFS[41],
  robot: EMOTE_DEFS[42],
  alien: EMOTE_DEFS[43],
  skull: EMOTE_DEFS[44],
  eyes: EMOTE_DEFS[45],
  rage: EMOTE_DEFS[46],
  eyeroll: EMOTE_DEFS[47],
  zipped: EMOTE_DEFS[48],
  medal: EMOTE_DEFS[49],
};

export const VALID_EMOTE_IDS: ReadonlySet<string> = new Set(EMOTE_DEFS.map((e) => e.id));

export function isValidEmoteId(value: unknown): value is EmoteId {
  return typeof value === 'string' && VALID_EMOTE_IDS.has(value);
}
