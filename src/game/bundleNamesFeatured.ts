import { BUNDLE_LEXICON_A } from './bundleNamesFeaturedA';
import { BUNDLE_LEXICON_B } from './bundleNamesFeaturedB';
import { BUNDLE_NAMES_BN } from './i18nSupplementalBn';

export const FEATURED_BUNDLE_NAME_LANGS = new Set<string>([
  'bn',
  ...Object.keys(BUNDLE_LEXICON_A),
  ...Object.keys(BUNDLE_LEXICON_B),
]);

const COMPOUND_KEYS = [
  'Dark Matter',
  'Blood Moon',
  'Mark V',
  'Twin-Head',
  'Twin-Wing',
  'Twin-Blade',
  'Twin-Arc',
  'Twin-Glaive',
  'Twin-Rail',
  'Black-Hole',
  'Star-Maw',
  'Cryo-Fang',
  'Cyber-Maw',
  'Sun-Crown',
  'Chrono-Gear',
  'Saw-Wheel',
  'Double-Back',
  'Hex-Turret',
  'Rail-Wing',
  'Frost-Blade',
  'Cyber-Spider',
  'Thunder-Spider',
  'Octa-Spider',
  'MK-X',
];

const NO_SPACE_LANGS = new Set(['ja', 'zh-CN', 'zh-TW']);
const HEAD_FIRST_LANGS = new Set(['fr', 'es', 'pt', 'it', 'ar', 'vi', 'th', 'id', 'ms']);
const TRAILING_MODEL_TOKENS = new Set(['X', 'V', 'MK-X', 'Mark V', 'Alpha', 'Omega']);

function tokenizeBundleName(raw: string): string[] {
  let working = raw;
  const placeholders: string[] = [];
  for (const comp of COMPOUND_KEYS) {
    if (working.includes(comp)) {
      const idx = placeholders.length;
      placeholders.push(comp);
      working = working.replaceAll(comp, ` __COMP_${idx}__ `);
    }
  }
  const rough = working
    .trim()
    .split(/\s+/)
    .flatMap((part) => {
      if (part.startsWith('__COMP_') && part.endsWith('__')) {
        const idx = Number(part.slice(7, -2));
        return [placeholders[idx]];
      }
      return part.split('-').filter(Boolean);
    });
  return rough;
}

export function translateFeaturedBundleName(
  bundleId: string,
  englishName: string,
  lang: string
): string | null {
  if (lang === 'en') return englishName;
  if (lang === 'bn') return BUNDLE_NAMES_BN[bundleId] ?? null;

  const lex = BUNDLE_LEXICON_A[lang] ?? BUNDLE_LEXICON_B[lang];
  if (!lex) return null;

  const tokens = tokenizeBundleName(englishName);
  if (tokens.length === 0) return englishName;

  // Preserve trailing model/tier tags (like X, Alpha, Mark V, MK-X) at the end for all languages
  let trailingModel: string | null = null;
  let coreTokens = tokens;
  if (tokens.length >= 2 && TRAILING_MODEL_TOKENS.has(tokens[tokens.length - 1])) {
    trailingModel = tokens[tokens.length - 1];
    coreTokens = tokens.slice(0, -1);
  }

  const mappedCore = coreTokens.map((tok) => lex[tok] ?? tok);

  let orderedCore: string[];
  if (HEAD_FIRST_LANGS.has(lang) && mappedCore.length >= 2) {
    const head = mappedCore[mappedCore.length - 1];
    const mods = mappedCore.slice(0, -1);
    orderedCore = [head, ...mods];
  } else {
    orderedCore = mappedCore;
  }

  if (trailingModel) {
    orderedCore.push(lex[trailingModel] ?? trailingModel);
  }

  if (NO_SPACE_LANGS.has(lang)) {
    return orderedCore.join('');
  }
  if (lang === 'th') {
    return orderedCore.join('');
  }
  return orderedCore.join(' ');
}
