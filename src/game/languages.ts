import { useEffect, useState } from 'react';
import {
  FEATURED_BUNDLE_NAME_LANGS,
  translateFeaturedBundleName,
} from './bundleNamesFeatured';
import { CORE_PACKS_80 } from './i18nCore80';
import { EXTRA_PACKS_40 } from './i18nExtra40';
import { PACKS_A } from './i18nPacksA';
import { PACKS_B } from './i18nPacksB';
import { ENGLISH_STRINGS, PartialTranslationPack, TranslationKey } from './i18nSchema';
import { SUPP_EAST_ASIA } from './i18nSuppEastAsia';
import { SUPP_EUROPE_1 } from './i18nSuppEurope1';
import { SUPP_EUROPE_2 } from './i18nSuppEurope2';
import { SUPP_EUROPE_3 } from './i18nSuppEurope3';
import { SUPP_SE_ASIA_1 } from './i18nSuppSEAsia';
import { SUPP_SE_ASIA_2 } from './i18nSuppSEAsia2';
import { SUPP_SOUTH_ME } from './i18nSuppSouthME';
import { BN_SUPPLEMENTAL_PACK, BUNDLE_NAMES_BN } from './i18nSupplementalBn';
import { toBnDigits } from './format';
import { Language, LanguageEntry } from './types';

export type { TranslationKey };

const LANGUAGE_STORAGE_KEY = 'alo_chhaya_lang_v2';
const DYNAMIC_PACK_STORAGE_PREFIX = 'alo_chhaya_i18n_v4_';

export const LANGUAGES: LanguageEntry[] = [
  // Primary & Featured Global Languages
  { code: 'en', nativeName: 'English', englishName: 'English', region: 'Global' },
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bengali / Bangla', region: 'South Asia' },
  { code: 'ja', nativeName: '日本語', englishName: 'Japanese', region: 'East Asia' },
  { code: 'zh-CN', nativeName: '简体中文', englishName: 'Chinese - Simplified', region: 'East Asia' },
  { code: 'zh-TW', nativeName: '繁體中文', englishName: 'Chinese - Traditional', region: 'East Asia' },
  { code: 'ru', nativeName: 'Русский', englishName: 'Russian', region: 'Europe / Eurasia' },
  { code: 'fr', nativeName: 'Français', englishName: 'French', region: 'Europe' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', region: 'South Asia' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', region: 'Middle East & North Africa', rtl: true },
  { code: 'es', nativeName: 'Español', englishName: 'Spanish', region: 'Europe / Americas' },
  { code: 'pt', nativeName: 'Português', englishName: 'Portuguese', region: 'Europe / Americas' },
  { code: 'de', nativeName: 'Deutsch', englishName: 'German', region: 'Europe' },
  { code: 'ko', nativeName: '한국어', englishName: 'Korean', region: 'East Asia' },
  { code: 'tr', nativeName: 'Türkçe', englishName: 'Turkish', region: 'West Asia / Europe' },
  { code: 'it', nativeName: 'Italiano', englishName: 'Italian', region: 'Europe' },
  { code: 'vi', nativeName: 'Tiếng Việt', englishName: 'Vietnamese', region: 'Southeast Asia' },
  { code: 'th', nativeName: 'ไทย', englishName: 'Thai', region: 'Southeast Asia' },
  { code: 'id', nativeName: 'Bahasa Indonesia', englishName: 'Indonesian', region: 'Southeast Asia' },
  { code: 'ms', nativeName: 'Bahasa Melayu', englishName: 'Malay', region: 'Southeast Asia' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', region: 'South Asia', rtl: true },

  // Europe & Eurasia
  { code: 'pl', nativeName: 'Polski', englishName: 'Polish', region: 'Europe' },
  { code: 'nl', nativeName: 'Nederlands', englishName: 'Dutch', region: 'Europe' },
  { code: 'uk', nativeName: 'Українська', englishName: 'Ukrainian', region: 'Europe' },
  { code: 'ro', nativeName: 'Română', englishName: 'Romanian', region: 'Europe' },
  { code: 'el', nativeName: 'Ελληνικά', englishName: 'Greek', region: 'Europe' },
  { code: 'cs', nativeName: 'Čeština', englishName: 'Czech', region: 'Europe' },
  { code: 'hu', nativeName: 'Magyar', englishName: 'Hungarian', region: 'Europe' },
  { code: 'sv', nativeName: 'Svenska', englishName: 'Swedish', region: 'Europe' },
  { code: 'no', nativeName: 'Norsk', englishName: 'Norwegian', region: 'Europe' },
  { code: 'da', nativeName: 'Dansk', englishName: 'Danish', region: 'Europe' },
  { code: 'fi', nativeName: 'Suomi', englishName: 'Finnish', region: 'Europe' },
  { code: 'sk', nativeName: 'Slovenčina', englishName: 'Slovak', region: 'Europe' },
  { code: 'bg', nativeName: 'Български', englishName: 'Bulgarian', region: 'Europe' },
  { code: 'sr', nativeName: 'Српски', englishName: 'Serbian', region: 'Europe' },
  { code: 'hr', nativeName: 'Hrvatski', englishName: 'Croatian', region: 'Europe' },
  { code: 'bs', nativeName: 'Bosanski', englishName: 'Bosnian', region: 'Europe' },
  { code: 'sl', nativeName: 'Slovenščina', englishName: 'Slovenian', region: 'Europe' },
  { code: 'sq', nativeName: 'Shqip', englishName: 'Albanian', region: 'Europe' },
  { code: 'lt', nativeName: 'Lietuvių', englishName: 'Lithuanian', region: 'Europe' },
  { code: 'lv', nativeName: 'Latviešu', englishName: 'Latvian', region: 'Europe' },
  { code: 'et', nativeName: 'Eesti', englishName: 'Estonian', region: 'Europe' },
  { code: 'is', nativeName: 'Íslenska', englishName: 'Icelandic', region: 'Europe' },
  { code: 'ga', nativeName: 'Gaeilge', englishName: 'Irish', region: 'Europe' },
  { code: 'cy', nativeName: 'Cymraeg', englishName: 'Welsh', region: 'Europe' },
  { code: 'gd', nativeName: 'Gàidhlig', englishName: 'Scots Gaelic', region: 'Europe' },
  { code: 'eu', nativeName: 'Euskara', englishName: 'Basque', region: 'Europe' },
  { code: 'ca', nativeName: 'Català', englishName: 'Catalan', region: 'Europe' },
  { code: 'gl', nativeName: 'Galego', englishName: 'Galician', region: 'Europe' },
  { code: 'mt', nativeName: 'Malti', englishName: 'Maltese', region: 'Europe' },
  { code: 'mk', nativeName: 'Македонски', englishName: 'Macedonian', region: 'Europe' },
  { code: 'be', nativeName: 'Беларуская', englishName: 'Belarusian', region: 'Europe' },
  { code: 'co', nativeName: 'Corsu', englishName: 'Corsican', region: 'Europe' },
  { code: 'fy', nativeName: 'Frysk', englishName: 'Frisian', region: 'Europe' },
  { code: 'lb', nativeName: 'Lëtzebuergesch', englishName: 'Luxembourgish', region: 'Europe' },
  { code: 'la', nativeName: 'Latina', englishName: 'Latin', region: 'Europe / Classical' },
  { code: 'yi', nativeName: 'ייִדיש', englishName: 'Yiddish', region: 'Europe / Global', rtl: true },
  { code: 'br', nativeName: 'Brezhoneg', englishName: 'Breton', region: 'Europe' },
  { code: 'fo', nativeName: 'Føroyskt', englishName: 'Faroese', region: 'Europe' },
  { code: 'tt', nativeName: 'Татарча', englishName: 'Tatar', region: 'Eurasia' },

  // Middle East, Caucasus & Central / East Asia
  { code: 'fa', nativeName: 'فارسی', englishName: 'Persian / Farsi', region: 'Middle East', rtl: true },
  { code: 'he', nativeName: 'עברית', englishName: 'Hebrew', region: 'Middle East', rtl: true },
  { code: 'ka', nativeName: 'ქართული', englishName: 'Georgian', region: 'Caucasus' },
  { code: 'hy', nativeName: 'Հայերեն', englishName: 'Armenian', region: 'Caucasus' },
  { code: 'az', nativeName: 'Azərbaycan dili', englishName: 'Azerbaijani', region: 'Caucasus' },
  { code: 'kk', nativeName: 'Қазақ тілі', englishName: 'Kazakh', region: 'Central Asia' },
  { code: 'uz', nativeName: 'Oʻzbekcha', englishName: 'Uzbek', region: 'Central Asia' },
  { code: 'ky', nativeName: 'Кыргызча', englishName: 'Kyrgyz', region: 'Central Asia' },
  { code: 'tg', nativeName: 'Тоҷикӣ', englishName: 'Tajik', region: 'Central Asia' },
  { code: 'tk', nativeName: 'Türkmençe', englishName: 'Turkmen', region: 'Central Asia' },
  { code: 'ug', nativeName: 'ئۇيغۇرچە', englishName: 'Uyghur', region: 'Central / East Asia', rtl: true },
  { code: 'mn', nativeName: 'Монгол', englishName: 'Mongolian', region: 'East / Central Asia' },
  { code: 'bo', nativeName: 'བོད་སྐད་', englishName: 'Tibetan', region: 'Himalayas / East Asia' },
  { code: 'dz', nativeName: 'རྫོང་ཁ', englishName: 'Dzongkha', region: 'South Asia / Himalayas' },
  { code: 'ps', nativeName: 'پښتو', englishName: 'Pashto', region: 'South / Central Asia', rtl: true },
  { code: 'ku', nativeName: 'Kurdî', englishName: 'Kurdish - Kurmanji', region: 'Middle East' },
  { code: 'ckb', nativeName: 'سۆرانی', englishName: 'Kurdish - Sorani', region: 'Middle East', rtl: true },

  // South Asia
  { code: 'ta', nativeName: 'தமிழ்', englishName: 'Tamil', region: 'South Asia' },
  { code: 'te', nativeName: 'తెలుగు', englishName: 'Telugu', region: 'South Asia' },
  { code: 'mr', nativeName: 'मराठी', englishName: 'Marathi', region: 'South Asia' },
  { code: 'gu', nativeName: 'ગુજરાતી', englishName: 'Gujarati', region: 'South Asia' },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', region: 'South Asia' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', englishName: 'Kannada', region: 'South Asia' },
  { code: 'ml', nativeName: 'മലയാളം', englishName: 'Malayalam', region: 'South Asia' },
  { code: 'or', nativeName: 'ଓଡ଼ିଆ', englishName: 'Odia', region: 'South Asia' },
  { code: 'as', nativeName: 'অসমীয়া', englishName: 'Assamese', region: 'South Asia' },
  { code: 'ne', nativeName: 'नेपाली', englishName: 'Nepali', region: 'South Asia' },
  { code: 'si', nativeName: 'සිංහල', englishName: 'Sinhala', region: 'South Asia' },
  { code: 'sd', nativeName: 'سنڌي', englishName: 'Sindhi', region: 'South Asia', rtl: true },
  { code: 'sa', nativeName: 'संस्कृतम्', englishName: 'Sanskrit', region: 'South Asia' },
  { code: 'mai', nativeName: 'मैथिली', englishName: 'Maithili', region: 'South Asia' },
  { code: 'bho', nativeName: 'भोजपुरी', englishName: 'Bhojpuri', region: 'South Asia' },
  { code: 'doi', nativeName: 'डोगरी', englishName: 'Dogri', region: 'South Asia' },
  { code: 'gom', nativeName: 'कोंकणी', englishName: 'Konkani', region: 'South Asia' },
  { code: 'mni-Mtei', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', englishName: 'Manipuri / Meiteilon', region: 'South Asia' },
  { code: 'lus', nativeName: 'Mizo ṭawng', englishName: 'Mizo', region: 'South Asia' },
  { code: 'sat', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', englishName: 'Santali', region: 'South Asia' },
  { code: 'new', nativeName: 'नेपाल भाषा', englishName: 'Nepali Bhasa / Newari', region: 'South Asia' },
  { code: 'dv', nativeName: 'ދިވެހި', englishName: 'Dhivehi', region: 'South Asia', rtl: true },

  // Southeast Asia & Pacific
  { code: 'my', nativeName: 'မြန်မာစာ', englishName: 'Burmese', region: 'Southeast Asia' },
  { code: 'km', nativeName: 'ភាសាខ្មែរ', englishName: 'Khmer', region: 'Southeast Asia' },
  { code: 'lo', nativeName: 'ພາສາລາວ', englishName: 'Lao', region: 'Southeast Asia' },
  { code: 'tl', nativeName: 'Filipino', englishName: 'Tagalog / Filipino', region: 'Southeast Asia' },
  { code: 'jv', nativeName: 'Basa Jawa', englishName: 'Javanese', region: 'Southeast Asia' },
  { code: 'su', nativeName: 'Basa Sunda', englishName: 'Sundanese', region: 'Southeast Asia' },
  { code: 'ceb', nativeName: 'Sinugboanon', englishName: 'Cebuano', region: 'Southeast Asia' },
  { code: 'ilo', nativeName: 'Ilokano', englishName: 'Ilocano', region: 'Southeast Asia' },
  { code: 'hmn', nativeName: 'Hmoob', englishName: 'Hmong', region: 'Southeast Asia' },
  { code: 'mi', nativeName: 'Te Reo Māori', englishName: 'Maori', region: 'Oceania' },
  { code: 'haw', nativeName: 'ʻŌlelo Hawaiʻi', englishName: 'Hawaiian', region: 'Oceania' },
  { code: 'sm', nativeName: 'Gagana Sāmoa', englishName: 'Samoan', region: 'Oceania' },

  // Africa
  { code: 'sw', nativeName: 'Kiswahili', englishName: 'Swahili', region: 'Africa' },
  { code: 'am', nativeName: 'አማርኛ', englishName: 'Amharic', region: 'Africa' },
  { code: 'ha', nativeName: 'Hausa', englishName: 'Hausa', region: 'Africa' },
  { code: 'yo', nativeName: 'Èdè Yorùbá', englishName: 'Yoruba', region: 'Africa' },
  { code: 'ig', nativeName: 'Asụsụ Igbo', englishName: 'Igbo', region: 'Africa' },
  { code: 'zu', nativeName: 'isiZulu', englishName: 'Zulu', region: 'Africa' },
  { code: 'xh', nativeName: 'isiXhosa', englishName: 'Xhosa', region: 'Africa' },
  { code: 'af', nativeName: 'Afrikaans', englishName: 'Afrikaans', region: 'Africa' },
  { code: 'so', nativeName: 'Soomaali', englishName: 'Somali', region: 'Africa' },
  { code: 'om', nativeName: 'Afaan Oromoo', englishName: 'Oromo', region: 'Africa' },
  { code: 'ti', nativeName: 'ትግርኛ', englishName: 'Tigrinya', region: 'Africa' },
  { code: 'rw', nativeName: 'Ikinyarwanda', englishName: 'Kinyarwanda', region: 'Africa' },
  { code: 'mg', nativeName: 'Malagasy', englishName: 'Malagasy', region: 'Africa' },
  { code: 'sn', nativeName: 'chiShona', englishName: 'Shona', region: 'Africa' },
  { code: 'st', nativeName: 'Sesotho', englishName: 'Sesotho', region: 'Africa' },
  { code: 'ny', nativeName: 'Chichewa', englishName: 'Chichewa', region: 'Africa' },
  { code: 'ak', nativeName: 'Akan', englishName: 'Twi / Akan', region: 'Africa' },
  { code: 'bm', nativeName: 'Bamanankan', englishName: 'Bambara', region: 'Africa' },
  { code: 'ee', nativeName: 'Eʋegbe', englishName: 'Ewe', region: 'Africa' },
  { code: 'ln', nativeName: 'Lingála', englishName: 'Lingala', region: 'Africa' },
  { code: 'lg', nativeName: 'Luganda', englishName: 'Luganda', region: 'Africa' },
  { code: 'nso', nativeName: 'Sepedi', englishName: 'Sepedi', region: 'Africa' },
  { code: 'ts', nativeName: 'Xitsonga', englishName: 'Tsonga', region: 'Africa' },
  { code: 'tn', nativeName: 'Setswana', englishName: 'Setswana', region: 'Africa' },
  { code: 'wo', nativeName: 'Wolof', englishName: 'Wolof', region: 'Africa' },

  // Americas & International
  { code: 'ht', nativeName: 'Kreyòl Ayisyen', englishName: 'Haitian Creole', region: 'Americas' },
  { code: 'gn', nativeName: 'Avañeʼẽ', englishName: 'Guarani', region: 'Americas' },
  { code: 'qu', nativeName: 'Runasimi', englishName: 'Quechua', region: 'Americas' },
  { code: 'ay', nativeName: 'Aymar aru', englishName: 'Aymara', region: 'Americas' },
  { code: 'eo', nativeName: 'Esperanto', englishName: 'Esperanto', region: 'Global' },
];

export const FEATURED_LANGUAGE_CODES: Language[] = [
  'en',
  'bn',
  'ja',
  'zh-CN',
  'zh-TW',
  'ru',
  'fr',
  'hi',
  'ar',
  'es',
  'pt',
  'de',
  'ko',
  'tr',
  'it',
  'vi',
];

const LANGUAGE_MAP: Map<string, LanguageEntry> = new Map(
  LANGUAGES.map((entry) => [entry.code, entry])
);

const RTL_CODES = new Set(['ar', 'ur', 'fa', 'he', 'yi', 'ug', 'ps', 'ckb', 'sd', 'dv']);

function mergePackLayers(
  layers: Record<string, PartialTranslationPack>[]
): Record<string, PartialTranslationPack> {
  const out: Record<string, PartialTranslationPack> = {};
  for (const layer of layers) {
    for (const [code, pack] of Object.entries(layer)) {
      if (!pack) continue;
      out[code] = out[code] ? { ...out[code], ...pack } : { ...pack };
    }
  }
  return out;
}

const ALL_PACKS: Record<string, PartialTranslationPack> = mergePackLayers([
  EXTRA_PACKS_40,
  CORE_PACKS_80,
  PACKS_B,
  PACKS_A,
  { bn: BN_SUPPLEMENTAL_PACK },
  SUPP_EAST_ASIA,
  SUPP_SOUTH_ME,
  SUPP_EUROPE_1,
  SUPP_EUROPE_2,
  SUPP_EUROPE_3,
  SUPP_SE_ASIA_1,
  SUPP_SE_ASIA_2,
]);

interface StoredDynamicLocale {
  keys?: Record<string, string>;
  bundles?: Record<string, string>;
}

const DYNAMIC_PACKS: Record<string, Record<string, string>> = {};
const DYNAMIC_BUNDLE_NAMES: Record<string, Record<string, string>> = {};
const loadedDynamicStorage = new Set<string>();
const inflightHydrations = new Map<string, Promise<void>>();
const translatingLangs = new Set<string>();
const i18nListeners = new Set<() => void>();
let i18nVersion = 0;
let registeredBundleCatalog: Record<string, string> = {};

function notifyI18nListeners(): void {
  i18nVersion += 1;
  for (const listener of i18nListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeI18nChanges(listener: () => void): () => void {
  i18nListeners.add(listener);
  return () => {
    i18nListeners.delete(listener);
  };
}

export function getI18nVersion(): number {
  return i18nVersion;
}

export function setBundleCatalogForHydration(catalog: Record<string, string>): void {
  registeredBundleCatalog = catalog;
}

function ensureDynamicCacheLoaded(code: string): void {
  if (loadedDynamicStorage.has(code) || typeof window === 'undefined') return;
  loadedDynamicStorage.add(code);
  try {
    const raw = window.localStorage.getItem(`${DYNAMIC_PACK_STORAGE_PREFIX}${code}`);
    if (!raw) return;
    const parsed = JSON.parse(raw) as StoredDynamicLocale;
    if (parsed?.keys && typeof parsed.keys === 'object') {
      DYNAMIC_PACKS[code] = { ...(DYNAMIC_PACKS[code] ?? {}), ...parsed.keys };
    }
    if (parsed?.bundles && typeof parsed.bundles === 'object') {
      DYNAMIC_BUNDLE_NAMES[code] = { ...(DYNAMIC_BUNDLE_NAMES[code] ?? {}), ...parsed.bundles };
    }
  } catch {
    // ignore storage errors
  }
}

function saveDynamicCache(code: string): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: StoredDynamicLocale = {
      keys: DYNAMIC_PACKS[code] ?? {},
      bundles: DYNAMIC_BUNDLE_NAMES[code] ?? {},
    };
    window.localStorage.setItem(`${DYNAMIC_PACK_STORAGE_PREFIX}${code}`, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function isLanguageTranslating(lang: Language): boolean {
  return translatingLangs.has(normalizeLanguageCode(lang));
}

export function isRtlLanguage(lang: Language): boolean {
  const code = normalizeLanguageCode(lang);
  return Boolean(LANGUAGE_MAP.get(code)?.rtl || RTL_CODES.has(code));
}

export function normalizeLanguageCode(code?: string | null): Language {
  if (!code || typeof code !== 'string') return 'en';
  if (LANGUAGE_MAP.has(code)) return code;
  const trimmed = code.trim();
  const lower = trimmed.toLowerCase();
  if (lower === 'fil') return 'tl';
  if (lower === 'mni' || lower === 'mni-mtei') return 'mni-Mtei';
  for (const entry of LANGUAGES) {
    if (entry.code.toLowerCase() === lower) return entry.code;
  }
  const base = lower.split('-')[0];
  if (base === 'zh') {
    return lower.includes('tw') || lower.includes('hk') || lower.includes('hant') ? 'zh-TW' : 'zh-CN';
  }
  for (const entry of LANGUAGES) {
    if (entry.code.toLowerCase() === base) return entry.code;
  }
  return 'en';
}

export function getLanguageMeta(code: Language): LanguageEntry {
  return LANGUAGE_MAP.get(normalizeLanguageCode(code)) ?? LANGUAGES[0];
}

export function loadSavedLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw) {
      return normalizeLanguageCode(raw);
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function saveLanguage(code: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalizeLanguageCode(code));
  } catch {
    // ignore storage errors
  }
}

export function getDynamicBundleName(
  bundleId: string,
  englishName: string,
  lang: Language
): string {
  const code = normalizeLanguageCode(lang);
  if (code === 'en') return englishName;
  if (code === 'bn') return BUNDLE_NAMES_BN[bundleId] || englishName;
  if (FEATURED_BUNDLE_NAME_LANGS.has(code)) {
    return translateFeaturedBundleName(bundleId, englishName, code) || englishName;
  }
  ensureDynamicCacheLoaded(code);
  return DYNAMIC_BUNDLE_NAMES[code]?.[bundleId] || englishName;
}

export async function hydrateLanguagePack(lang: Language): Promise<void> {
  const code = normalizeLanguageCode(lang);
  if (code === 'en') return;

  ensureDynamicCacheLoaded(code);

  const staticPack = ALL_PACKS[code] ?? {};
  const dynamicPack = DYNAMIC_PACKS[code] ?? {};
  const missingUiEntries: [string, string][] = [];
  for (const [k, v] of Object.entries(ENGLISH_STRINGS)) {
    const key = k as TranslationKey;
    if (!staticPack[key] && !dynamicPack[k]) {
      missingUiEntries.push([k, v]);
    }
  }

  const missingBundleEntries: [string, string][] = [];
  if (code !== 'bn' && !FEATURED_BUNDLE_NAME_LANGS.has(code)) {
    const dynamicBundles = DYNAMIC_BUNDLE_NAMES[code] ?? {};
    for (const [id, name] of Object.entries(registeredBundleCatalog)) {
      if (!dynamicBundles[id]) {
        missingBundleEntries.push([`b:${id}`, name]);
      }
    }
  }

  if (missingUiEntries.length === 0 && missingBundleEntries.length === 0) {
    return;
  }

  const existing = inflightHydrations.get(code);
  if (existing) {
    return existing;
  }

  const meta = getLanguageMeta(code);
  const languageName = `${meta.englishName} (${meta.nativeName})`;

  const chunkEntries = (
    items: [string, string][],
    prefix: string,
    chunkSize = 140
  ): { bucket: string; entries: Record<string, string> }[] => {
    const buckets: { bucket: string; entries: Record<string, string> }[] = [];
    for (let i = 0; i < items.length; i += chunkSize) {
      const slice = items.slice(i, i + chunkSize);
      buckets.push({
        bucket: `${prefix}_${Math.floor(i / chunkSize)}`,
        entries: Object.fromEntries(slice),
      });
    }
    return buckets;
  };

  const uiChunks = chunkEntries(missingUiEntries, 'ui', 140);
  const bundleChunks = chunkEntries(missingBundleEntries, 'bnd', 140);
  const allChunks = [...uiChunks, ...bundleChunks];

  translatingLangs.add(code);
  notifyI18nListeners();

  const task = (async () => {
    try {
      const concurrency = 3;
      let cursor = 0;

      const worker = async () => {
        while (cursor < allChunks.length) {
          const item = allChunks[cursor++];
          if (!item) break;
          try {
            const response = await fetch('/api/localize-pack', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                lang: code,
                languageName,
                bucket: item.bucket,
                entries: item.entries,
              }),
            });
            if (!response.ok) continue;
            const data = (await response.json()) as { translations?: Record<string, string> };
            const translations = data?.translations;
            if (!translations || typeof translations !== 'object') continue;

            if (!DYNAMIC_PACKS[code]) DYNAMIC_PACKS[code] = {};
            if (!DYNAMIC_BUNDLE_NAMES[code]) DYNAMIC_BUNDLE_NAMES[code] = {};

            let changed = false;
            for (const [k, v] of Object.entries(translations)) {
              if (typeof v !== 'string' || !v.trim()) continue;
              if (k.startsWith('b:')) {
                DYNAMIC_BUNDLE_NAMES[code][k.slice(2)] = v.trim();
              } else {
                DYNAMIC_PACKS[code][k] = v.trim();
              }
              changed = true;
            }
            if (changed) {
              saveDynamicCache(code);
              notifyI18nListeners();
            }
          } catch {
            // continue other chunks gracefully
          }
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(concurrency, allChunks.length) }, () => worker())
      );
    } finally {
      translatingLangs.delete(code);
      inflightHydrations.delete(code);
      notifyI18nListeners();
    }
  })();

  inflightHydrations.set(code, task);
  return task;
}

export function useI18nSync(lang?: Language): { version: number; translating: boolean } {
  const normalized = lang ? normalizeLanguageCode(lang) : null;
  const [version, setVersion] = useState(() => i18nVersion);

  useEffect(() => {
    setVersion(i18nVersion);
    return subscribeI18nChanges(() => {
      setVersion(i18nVersion);
    });
  }, []);

  useEffect(() => {
    if (normalized && normalized !== 'en') {
      void hydrateLanguagePack(normalized);
    }
  }, [normalized]);

  return {
    version,
    translating: normalized ? isLanguageTranslating(normalized) : false,
  };
}

export function td(val: number | string, lang: Language): string {
  if (lang === 'bn') return toBnDigits(val);
  return String(val);
}

export function t(
  lang: Language,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const normalized = normalizeLanguageCode(lang);
  if (normalized !== 'en') {
    ensureDynamicCacheLoaded(normalized);
  }
  const pack = normalized === 'en' ? undefined : ALL_PACKS[normalized];
  const dynamicPack = normalized === 'en' ? undefined : DYNAMIC_PACKS[normalized];
  let template: string =
    (pack && pack[key]) || (dynamicPack && dynamicPack[key]) || ENGLISH_STRINGS[key] || key;

  if (vars) {
    for (const [varKey, rawVal] of Object.entries(vars)) {
      const strVal =
        typeof rawVal === 'number' && normalized === 'bn' ? toBnDigits(rawVal) : String(rawVal);
      template = template.replaceAll(`{${varKey}}`, strVal);
    }
  }
  return template;
}

export function localizeTierName(
  lang: Language,
  tier: number,
  fallbackEn: string,
  fallbackBn: string
): string {
  const normalized = normalizeLanguageCode(lang);
  if (normalized === 'bn') return fallbackBn;
  if (normalized === 'en') return fallbackEn;
  switch (tier) {
    case 1:
      return t(normalized, 'tierStandard');
    case 2:
      return t(normalized, 'tierNightmare');
    case 3:
      return t(normalized, 'tierHell');
    case 4:
      return t(normalized, 'tierAbyss');
    case 5:
      return t(normalized, 'tierCataclysm');
    default:
      return t(normalized, 'tierVoidEpoch', { tier });
  }
}
