import { useEffect, useState } from 'react';
import { BESTIARY_ENTRIES } from './bestiary';
import {
  BESTIARY_LOCALE_PACKS,
  BestiaryLocalePack,
  LocalizedBestiaryEntry,
} from './bestiaryTranslations';
import { DESIGN_BRIEF_SECTIONS } from './designBriefData';
import {
  DESIGN_BRIEF_LOCALE_PACKS,
  LocalizedDesignSection,
} from './designBriefTranslations';
import { getLanguageMeta, normalizeLanguageCode } from './languages';
import { EnemyKind, Language } from './types';

interface DynamicContentCacheEntry {
  guideSections?: LocalizedDesignSection[];
  bestiary?: BestiaryLocalePack;
}

const STORAGE_PREFIX = 'alo_chhaya_localized_codex_v1_';
const dynamicMemoryCache = new Map<string, DynamicContentCacheEntry>();
const inflightRequests = new Map<string, Promise<DynamicContentCacheEntry | null>>();

function readStorageCache(lang: string): DynamicContentCacheEntry | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${lang}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DynamicContentCacheEntry;
    if (parsed && typeof parsed === 'object') {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStorageCache(lang: string, entry: DynamicContentCacheEntry): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${lang}`, JSON.stringify(entry));
  } catch {
    // ignore quota errors
  }
}

export function hasStaticCodexAndGuidePack(lang: Language): boolean {
  const code = normalizeLanguageCode(lang);
  return (
    code === 'en' ||
    code === 'bn' ||
    (Boolean(BESTIARY_LOCALE_PACKS[code]) && Boolean(DESIGN_BRIEF_LOCALE_PACKS[code]))
  );
}

export function getLocalizedBestiaryEntry(
  kind: EnemyKind,
  lang: Language,
  dynamicPack?: BestiaryLocalePack | null
): LocalizedBestiaryEntry {
  const base = BESTIARY_ENTRIES[kind];
  const code = normalizeLanguageCode(lang);

  if (code === 'bn') {
    return {
      name: base.nameBn,
      title: base.titleBn,
      habitat: base.habitatBn,
      threat: base.threatBn,
      lore: base.loreBn,
      weaknesses: base.weaknessesBn,
      counterTip: base.counterTipBn,
    };
  }

  if (code === 'en') {
    return {
      name: base.nameEn,
      title: base.titleEn,
      habitat: base.habitatEn,
      threat: base.threatEn,
      lore: base.loreEn,
      weaknesses: base.weaknessesEn,
      counterTip: base.counterTipEn,
    };
  }

  const staticEntry = BESTIARY_LOCALE_PACKS[code]?.[kind];
  if (staticEntry) {
    return staticEntry;
  }

  const cached = dynamicPack?.[kind] ?? dynamicMemoryCache.get(code)?.bestiary?.[kind];
  if (cached) {
    return cached;
  }

  return {
    name: base.nameEn,
    title: base.titleEn,
    habitat: base.habitatEn,
    threat: base.threatEn,
    lore: base.loreEn,
    weaknesses: base.weaknessesEn,
    counterTip: base.counterTipEn,
  };
}

export function getLocalizedGuideSections(
  lang: Language,
  dynamicSections?: LocalizedDesignSection[] | null
): LocalizedDesignSection[] {
  const code = normalizeLanguageCode(lang);

  if (code === 'bn') {
    return DESIGN_BRIEF_SECTIONS.map((sec) => ({
      title: sec.titleBn,
      items: sec.items.map((item) => ({
        label: item.labelBn,
        value: item.valueBn,
      })),
    }));
  }

  if (code === 'en') {
    return DESIGN_BRIEF_SECTIONS.map((sec) => ({
      title: sec.titleEn,
      items: sec.items.map((item) => ({
        label: item.labelEn,
        value: item.valueEn,
      })),
    }));
  }

  const staticPack = DESIGN_BRIEF_LOCALE_PACKS[code];
  if (staticPack) {
    return staticPack;
  }

  const cached = dynamicSections ?? dynamicMemoryCache.get(code)?.guideSections;
  if (cached && cached.length === DESIGN_BRIEF_SECTIONS.length) {
    return cached;
  }

  return DESIGN_BRIEF_SECTIONS.map((sec) => ({
    title: sec.titleEn,
    items: sec.items.map((item) => ({
      label: item.labelEn,
      value: item.valueEn,
    })),
  }));
}

async function fetchLocalizedBundle(lang: Language): Promise<DynamicContentCacheEntry | null> {
  const code = normalizeLanguageCode(lang);
  if (hasStaticCodexAndGuidePack(code)) return null;

  const existingMem = dynamicMemoryCache.get(code);
  if (existingMem?.bestiary && existingMem?.guideSections) {
    return existingMem;
  }

  const stored = readStorageCache(code);
  if (stored?.bestiary && stored?.guideSections) {
    dynamicMemoryCache.set(code, stored);
    return stored;
  }

  const pending = inflightRequests.get(code);
  if (pending) return pending;

  const meta = getLanguageMeta(code);
  const task = (async (): Promise<DynamicContentCacheEntry | null> => {
    try {
      const response = await fetch('/api/localize-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang: code,
          languageName: `${meta.englishName} (${meta.nativeName})`,
          guideSections: DESIGN_BRIEF_SECTIONS.map((sec) => ({
            title: sec.titleEn,
            items: sec.items.map((item) => ({
              label: item.labelEn,
              value: item.valueEn,
            })),
          })),
          bestiary: Object.fromEntries(
            Object.entries(BESTIARY_ENTRIES).map(([k, entry]) => [
              k,
              {
                name: entry.nameEn,
                title: entry.titleEn,
                habitat: entry.habitatEn,
                threat: entry.threatEn,
                lore: entry.loreEn,
                weaknesses: entry.weaknessesEn,
                counterTip: entry.counterTipEn,
              },
            ])
          ),
        }),
      });

      if (!response.ok) return null;
      const data = (await response.json()) as DynamicContentCacheEntry;
      if (data?.guideSections && data?.bestiary) {
        dynamicMemoryCache.set(code, data);
        writeStorageCache(code, data);
        return data;
      }
      return null;
    } catch {
      return null;
    } finally {
      inflightRequests.delete(code);
    }
  })();

  inflightRequests.set(code, task);
  return task;
}

export async function ensureLocalizedCodexAndGuide(
  lang: Language
): Promise<DynamicContentCacheEntry | null> {
  const code = normalizeLanguageCode(lang);
  if (hasStaticCodexAndGuidePack(code)) return null;
  const cached = dynamicMemoryCache.get(code) ?? readStorageCache(code);
  if (cached?.bestiary && cached?.guideSections) {
    dynamicMemoryCache.set(code, cached);
    return cached;
  }
  return fetchLocalizedBundle(code);
}

export function useLocalizedCodexAndGuide(lang: Language) {
  const code = normalizeLanguageCode(lang);
  const [dynamicEntry, setDynamicEntry] = useState<DynamicContentCacheEntry | null>(() => {
    if (hasStaticCodexAndGuidePack(code)) return null;
    return dynamicMemoryCache.get(code) ?? readStorageCache(code);
  });
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (hasStaticCodexAndGuidePack(code)) {
      setDynamicEntry(null);
      setLoading(false);
      return;
    }

    const cached = dynamicMemoryCache.get(code) ?? readStorageCache(code);
    if (cached?.bestiary && cached?.guideSections) {
      dynamicMemoryCache.set(code, cached);
      setDynamicEntry(cached);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void fetchLocalizedBundle(code).then((res) => {
      if (cancelled) return;
      if (res) {
        setDynamicEntry(res);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [code]);

  return {
    loading,
    guideSections: getLocalizedGuideSections(code, dynamicEntry?.guideSections),
    getBestiaryEntry: (kind: EnemyKind) =>
      getLocalizedBestiaryEntry(kind, code, dynamicEntry?.bestiary),
  };
}
