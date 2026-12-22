import { soundEngine } from './audio';
import { normalizeLanguageCode } from './languages';
import { Language } from './types';

const LANGUAGE_TO_LOCALE_CANDIDATES: Record<string, string[]> = {
  bn: ['bn-BD', 'bn-IN', 'bn'],
  en: ['en-US', 'en-GB', 'en-IN', 'en'],
  ja: ['ja-JP', 'ja'],
  'zh-CN': ['zh-CN', 'zh-Hans-CN', 'zh'],
  'zh-TW': ['zh-TW', 'zh-HK', 'zh-Hant-TW', 'zh'],
  ru: ['ru-RU', 'ru'],
  fr: ['fr-FR', 'fr-CA', 'fr'],
  hi: ['hi-IN', 'hi'],
  ar: ['ar-SA', 'ar-EG', 'ar-AE', 'ar'],
  es: ['es-ES', 'es-US', 'es-MX', 'es'],
  pt: ['pt-BR', 'pt-PT', 'pt'],
  de: ['de-DE', 'de-AT', 'de'],
  ko: ['ko-KR', 'ko'],
  tr: ['tr-TR', 'tr'],
  it: ['it-IT', 'it'],
  vi: ['vi-VN', 'vi'],
  th: ['th-TH', 'th'],
  id: ['id-ID', 'id'],
  ms: ['ms-MY', 'ms'],
  ur: ['ur-PK', 'ur-IN', 'ur'],
  pl: ['pl-PL', 'pl'],
  nl: ['nl-NL', 'nl-BE', 'nl'],
  uk: ['uk-UA', 'uk'],
  ro: ['ro-RO', 'ro'],
  el: ['el-GR', 'el'],
  cs: ['cs-CZ', 'cs'],
  hu: ['hu-HU', 'hu'],
  sv: ['sv-SE', 'sv'],
  no: ['nb-NO', 'no-NO', 'no'],
  da: ['da-DK', 'da'],
  fi: ['fi-FI', 'fi'],
  sk: ['sk-SK', 'sk'],
  bg: ['bg-BG', 'bg'],
  sr: ['sr-RS', 'sr'],
  hr: ['hr-HR', 'hr'],
  bs: ['bs-BA', 'bs'],
  sl: ['sl-SI', 'sl'],
  sq: ['sq-AL', 'sq'],
  lt: ['lt-LT', 'lt'],
  lv: ['lv-LV', 'lv'],
  et: ['et-EE', 'et'],
  is: ['is-IS', 'is'],
  ga: ['ga-IE', 'ga'],
  cy: ['cy-GB', 'cy'],
  gd: ['gd-GB', 'gd'],
  eu: ['eu-ES', 'eu'],
  ca: ['ca-ES', 'ca'],
  gl: ['gl-ES', 'gl'],
  mt: ['mt-MT', 'mt'],
  mk: ['mk-MK', 'mk'],
  be: ['be-BY', 'be'],
  fa: ['fa-IR', 'fa'],
  he: ['he-IL', 'iw-IL', 'he'],
  ka: ['ka-GE', 'ka'],
  hy: ['hy-AM', 'hy'],
  az: ['az-AZ', 'az'],
  kk: ['kk-KZ', 'kk'],
  uz: ['uz-UZ', 'uz'],
  ky: ['ky-KG', 'ky'],
  tg: ['tg-TJ', 'tg'],
  tk: ['tk-TM', 'tk'],
  mn: ['mn-MN', 'mn'],
  ps: ['ps-AF', 'ps'],
  ku: ['ku-TR', 'ku'],
  ckb: ['ckb-IQ', 'ku'],
  ta: ['ta-IN', 'ta-LK', 'ta'],
  te: ['te-IN', 'te'],
  mr: ['mr-IN', 'mr'],
  gu: ['gu-IN', 'gu'],
  pa: ['pa-IN', 'pa-PK', 'pa'],
  kn: ['kn-IN', 'kn'],
  ml: ['ml-IN', 'ml'],
  or: ['or-IN', 'or'],
  as: ['as-IN', 'bn-IN', 'as'],
  ne: ['ne-NP', 'ne-IN', 'ne'],
  si: ['si-LK', 'si'],
  sd: ['sd-PK', 'sd'],
  sa: ['sa-IN', 'hi-IN', 'sa'],
  mai: ['mai-IN', 'hi-IN', 'mai'],
  bho: ['bho-IN', 'hi-IN', 'bho'],
  my: ['my-MM', 'my'],
  km: ['km-KH', 'km'],
  lo: ['lo-LA', 'lo'],
  tl: ['fil-PH', 'tl-PH', 'tl'],
  jv: ['jv-ID', 'jv'],
  su: ['su-ID', 'su'],
  ceb: ['ceb-PH', 'fil-PH', 'ceb'],
  mi: ['mi-NZ', 'mi'],
  sw: ['sw-KE', 'sw-TZ', 'sw'],
  am: ['am-ET', 'am'],
  ha: ['ha-NG', 'ha'],
  yo: ['yo-NG', 'yo'],
  ig: ['ig-NG', 'ig'],
  zu: ['zu-ZA', 'zu'],
  xh: ['xh-ZA', 'xh'],
  af: ['af-ZA', 'af'],
  so: ['so-SO', 'so'],
};

export interface SpeechStartResult {
  supported: boolean;
  hasNativeVoice: boolean;
  usedFallbackVoice: boolean;
  locale: string;
  voiceName: string;
  hasBengaliText: boolean;
  engine: 'neural' | 'speechSynthesis';
}

export interface SpeakOptions {
  sectionKey: string;
  text: string;
  lang: Language;
  rate?: number;
  pitch?: number;
  volume?: number;
  neuralEndpoint?: string | null;
  neuralVoice?: 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
  onStart?: (sectionKey: string, result: SpeechStartResult) => void;
  onEnd?: (sectionKey: string) => void;
  onError?: (sectionKey: string, reason: 'unsupported' | 'failed') => void;
}

const DEFAULT_RATE = 0.95;
const DEFAULT_PITCH = 1.08;
const DEFAULT_VOLUME = 1.0;

let activeSessionId = 0;
let activeSectionKey: string | null = null;
let activeWatchdogTimer: number | null = null;
let activeStartDelayTimer: number | null = null;
let activeAbortController: AbortController | null = null;
let activeAudioElement: HTMLAudioElement | null = null;
let activeAudioObjectUrl: string | null = null;

// Per-language locking prevents mid-read or cross-section voice drift (e.g. Kore Neural -> English Unit)
const neuralCooldownByLang = new Map<string, number>();
const lockedEngineByLang = new Map<string, 'neural' | 'speechSynthesis'>();
const lockedWebVoiceByLang = new Map<
  string,
  { voiceName: string; voiceLang: string; locale: string; hasNativeVoice: boolean }
>();

const clientNeuralBlobCache = new Map<string, Blob>();
const MAX_CLIENT_BLOB_CACHE = 48;
const NEURAL_FETCH_TIMEOUT_MS = 8500;
const NEURAL_CHUNK_MAX_LEN = 260;

function clearTimers(): void {
  if (activeWatchdogTimer !== null) {
    window.clearTimeout(activeWatchdogTimer);
    activeWatchdogTimer = null;
  }
  if (activeStartDelayTimer !== null) {
    window.clearTimeout(activeStartDelayTimer);
    activeStartDelayTimer = null;
  }
}

function cleanupActiveAudio(): void {
  if (activeAbortController) {
    try {
      activeAbortController.abort();
    } catch {
      // ignore abort errors
    }
    activeAbortController = null;
  }
  if (activeAudioElement) {
    try {
      activeAudioElement.onended = null;
      activeAudioElement.onerror = null;
      activeAudioElement.pause();
      activeAudioElement.removeAttribute('src');
      activeAudioElement.load();
    } catch {
      // ignore cleanup errors
    }
    activeAudioElement = null;
  }
  if (activeAudioObjectUrl) {
    try {
      URL.revokeObjectURL(activeAudioObjectUrl);
    } catch {
      // ignore revoke errors
    }
    activeAudioObjectUrl = null;
  }
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    (('speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined') ||
      typeof Audio !== 'undefined')
  );
}

function isWebSpeechAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function normalizeLocaleTag(tag: string): string {
  return tag.trim().replace(/_/g, '-');
}

/**
 * Scores Web Speech voices to prefer natural, neural, and pleasant female voices
 * while avoiding harsh robotic defaults (eSpeak, festival, mbrola, deep robotic male voices).
 */
export function scoreVoiceQuality(voice: SpeechSynthesisVoice): number {
  const name = voice.name.toLowerCase();
  let score = 0;

  // Strongly reward neural / natural / cloud voices
  if (/\b(natural|neural|online|wavenet|studio)\b/i.test(name)) score += 45;
  if (/\bgoogle\b/i.test(name)) score += 32;
  if (/\bmicrosoft\b/i.test(name)) score += 22;
  if (!voice.localService) score += 14;

  // Strongly reward known pleasant / warm / female voices across major locales
  if (
    /\b(female|woman|girl|kalpana|heera|swara|lekha|neerja|ananya|nabanita|tanisha|priti|nanami|kyoko|haruka|ayumi|sayaka|mayu|xiaoxiao|xiaoyi|meijia|hsiao-chen|yating|samantha|aria|jenny|ava|allison|susan|zira|sara|salma|zariyah|fatima|rana|yuna|seoyeon|sunhi|helena|elena|monica|paulina|amelie|denise|julie|claire|alice|elsa|isabella|luciana|francisca|fernanda|katja|hedda|vicki|anna|milena|svetlana|irina|uzma|gul)\b/i.test(
      name
    )
  ) {
    score += 28;
  }

  // Gentle penalty for known harsh/male/robotic defaults when a sweeter alternative exists
  if (
    /\b(male|man|boy|madhur|prabhat|bashkar|hemant|otoya|keita|rishi|david|mark|george|daniel|fred|albert|ralph|bruce|junior|bahh|boing|bubbles|cellos|deranged|good news|hysterical|pipe organ|trinoids|whisper|zarvox|eddy|reed|rocko|sandy|shelley|grandpa|grandma)\b/i.test(
      name
    )
  ) {
    score -= 18;
  }

  // Heavy penalty for robotic concatenative / formant synthesizers
  if (/\b(espeak|festival|mbrola|pico|rhvoice|flite)\b/i.test(name)) {
    score -= 45;
  }

  if (voice.default) score += 2;
  return score;
}

function pickHighestQuality(matches: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (matches.length === 0) return null;
  return [...matches].sort((a, b) => scoreVoiceQuality(b) - scoreVoiceQuality(a))[0];
}

export function resolveSpeechLocaleCandidates(lang: Language): string[] {
  const normalized = normalizeLanguageCode(lang);
  const direct = LANGUAGE_TO_LOCALE_CANDIDATES[normalized];
  if (direct && direct.length > 0) {
    return direct;
  }
  const base = normalized.split('-')[0].toLowerCase();
  if (normalized.includes('-')) {
    return [normalized, base];
  }
  return [`${base}-${base.toUpperCase()}`, base];
}

function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (!isWebSpeechAvailable()) return [];
  try {
    return window.speechSynthesis.getVoices() || [];
  } catch {
    return [];
  }
}

function detectNonLatinScriptLocale(textSample: string): {
  hasBengaliText: boolean;
  hasNonLatinScript: boolean;
} {
  const hasBengaliText = /[\u0980-\u09FF]/.test(textSample);
  const hasNonLatinScript =
    hasBengaliText ||
    /[\u0900-\u097F\u0A00-\u0D7F\u0E00-\u0E7F\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/.test(
      textSample
    );
  return { hasBengaliText, hasNonLatinScript };
}

function matchesVoiceByLanguageName(base: string, voiceName: string): boolean {
  if (base === 'bn' && /\b(bangla|bengali)\b/i.test(voiceName)) return true;
  if (base === 'hi' && /\b(hindi)\b/i.test(voiceName)) return true;
  if (base === 'ja' && /\b(japanese|nihongo)\b/i.test(voiceName)) return true;
  if (base === 'ar' && /\b(arabic|arab)\b/i.test(voiceName)) return true;
  if (base === 'en' && /\b(english)\b/i.test(voiceName)) return true;
  if (base === 'ko' && /\b(korean)\b/i.test(voiceName)) return true;
  if (base === 'zh' && /\b(chinese|mandarin|cantonese)\b/i.test(voiceName)) return true;
  if (base === 'ru' && /\b(russian)\b/i.test(voiceName)) return true;
  if (base === 'ur' && /\b(urdu)\b/i.test(voiceName)) return true;
  return false;
}

export function pickBestVoice(
  lang: Language,
  textSample: string,
  voices: SpeechSynthesisVoice[]
): {
  voice: SpeechSynthesisVoice | null;
  locale: string;
  voiceName: string;
  hasNativeVoice: boolean;
  usedFallback: boolean;
  hasBengaliText: boolean;
} {
  const normalizedLang = normalizeLanguageCode(lang);
  const langBase = normalizedLang.toLowerCase().split('-')[0];
  const candidates = resolveSpeechLocaleCandidates(lang);
  const { hasBengaliText, hasNonLatinScript } = detectNonLatinScriptLocale(textSample);

  const effectiveCandidates =
    hasBengaliText || langBase === 'bn'
      ? Array.from(new Set(['bn-BD', 'bn-IN', 'bn', ...candidates]))
      : candidates;

  if (voices.length === 0) {
    return {
      voice: null,
      locale: effectiveCandidates[0] || 'en-US',
      voiceName: '',
      hasNativeVoice: false,
      usedFallback: true,
      hasBengaliText,
    };
  }

  // 0. Reuse the previously locked voice for this exact language if still installed
  const prevLock = lockedWebVoiceByLang.get(normalizedLang);
  if (prevLock && prevLock.hasNativeVoice && prevLock.voiceName) {
    const lockedVoice = voices.find(
      (v) =>
        v.name === prevLock.voiceName &&
        normalizeLocaleTag(v.lang).toLowerCase() === normalizeLocaleTag(prevLock.voiceLang).toLowerCase()
    );
    if (lockedVoice) {
      return {
        voice: lockedVoice,
        locale: prevLock.locale,
        voiceName: lockedVoice.name,
        hasNativeVoice: true,
        usedFallback: false,
        hasBengaliText,
      };
    }
  }

  // 1. Exact locale match (normalizing Android underscores e.g. bn_BD -> bn-bd)
  for (const candidate of effectiveCandidates) {
    const targetLow = normalizeLocaleTag(candidate).toLowerCase();
    const exactMatches = voices.filter(
      (v) => normalizeLocaleTag(v.lang).toLowerCase() === targetLow
    );
    const best = pickHighestQuality(exactMatches);
    if (best) {
      const resolvedLocale = normalizeLocaleTag(best.lang);
      lockedWebVoiceByLang.set(normalizedLang, {
        voiceName: best.name,
        voiceLang: best.lang,
        locale: resolvedLocale,
        hasNativeVoice: true,
      });
      return {
        voice: best,
        locale: resolvedLocale,
        voiceName: best.name,
        hasNativeVoice: true,
        usedFallback: false,
        hasBengaliText,
      };
    }
  }

  // 2. Language prefix / language-name match (e.g. any bn-*, hi-*, ja-*, ar-*, en-*)
  for (const candidate of effectiveCandidates) {
    const base = normalizeLocaleTag(candidate).toLowerCase().split('-')[0];
    const prefixMatches = voices.filter((v) => {
      const vBase = normalizeLocaleTag(v.lang).toLowerCase().split('-')[0];
      return vBase === base || matchesVoiceByLanguageName(base, v.name);
    });
    const best = pickHighestQuality(prefixMatches);
    if (best) {
      const resolvedLocale = normalizeLocaleTag(best.lang) || candidate;
      lockedWebVoiceByLang.set(normalizedLang, {
        voiceName: best.name,
        voiceLang: best.lang,
        locale: resolvedLocale,
        hasNativeVoice: true,
      });
      return {
        voice: best,
        locale: resolvedLocale,
        voiceName: best.name,
        hasNativeVoice: true,
        usedFallback: false,
        hasBengaliText,
      };
    }
  }

  // 3. NEVER bind an English voice object when the active UI language is non-English or script is non-Latin
  if (langBase !== 'en' || hasNonLatinScript) {
    return {
      voice: null,
      locale: effectiveCandidates[0] || normalizedLang,
      voiceName: '',
      hasNativeVoice: false,
      usedFallback: true,
      hasBengaliText,
    };
  }

  // English fallback strictly for English UI language only
  const enMatches = voices.filter((v) =>
    normalizeLocaleTag(v.lang).toLowerCase().startsWith('en')
  );
  const enVoice = pickHighestQuality(enMatches);
  if (enVoice) {
    const resolvedLocale = normalizeLocaleTag(enVoice.lang);
    lockedWebVoiceByLang.set(normalizedLang, {
      voiceName: enVoice.name,
      voiceLang: enVoice.lang,
      locale: resolvedLocale,
      hasNativeVoice: true,
    });
    return {
      voice: enVoice,
      locale: resolvedLocale,
      voiceName: enVoice.name,
      hasNativeVoice: true,
      usedFallback: false,
      hasBengaliText,
    };
  }

  return {
    voice: null,
    locale: effectiveCandidates[0] || 'en-US',
    voiceName: '',
    hasNativeVoice: false,
    usedFallback: true,
    hasBengaliText,
  };
}

export function chunkTextForSpeech(rawText: string, maxLen: number = 240): string[] {
  const cleaned = rawText
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/[•▪◦▸►]/g, '. ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const rawSentences = cleaned
    .split(/(?<=[।॥.!?。！？؟])\s+/)
    .map((s) => s.trim())
    .filter((s) => /[\p{L}\p{N}]/u.test(s));

  const chunks: string[] = [];

  const pushWrapped = (segment: string) => {
    if (segment.length <= maxLen) {
      chunks.push(segment);
      return;
    }
    const words = segment.split(/\s+/);
    let current = '';
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxLen) {
        current += ` ${word}`;
      } else {
        chunks.push(current);
        current = word;
      }
    }
    if (current) {
      chunks.push(current);
    }
  };

  for (const sentence of rawSentences) {
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
      continue;
    }
    const clauses = sentence
      .split(/(?<=[,;:\u0965、，；：])\s+/)
      .map((c) => c.trim())
      .filter((c) => /[\p{L}\p{N}]/u.test(c));
    if (clauses.length > 1) {
      let buffer = '';
      for (const clause of clauses) {
        if (!buffer) {
          buffer = clause;
        } else if (buffer.length + 1 + clause.length <= maxLen) {
          buffer += ` ${clause}`;
        } else {
          pushWrapped(buffer);
          buffer = clause;
        }
      }
      if (buffer) {
        pushWrapped(buffer);
      }
    } else {
      pushWrapped(sentence);
    }
  }

  return chunks;
}

export function stopSpeech(): void {
  activeSessionId += 1;
  activeSectionKey = null;
  clearTimers();
  cleanupActiveAudio();
  soundEngine.setSpeechDucking(false);
  if (!isWebSpeechAvailable()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore speechSynthesis cancel errors
  }
}

export function getActiveSpeechSection(): string | null {
  return activeSectionKey;
}

function resolveDefaultNeuralEndpoint(override?: string | null): string | null {
  if (override === null || override === '') return null;
  if (typeof override === 'string') return override;
  const envEndpoint =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_NEURAL_TTS_URL
      : undefined;
  return envEndpoint || '/api/tts';
}

async function fetchNeuralAudioBlob(
  endpoint: string,
  text: string,
  locale: string,
  voice: string,
  signal: AbortSignal
): Promise<{ blob: Blob | null; fatalUnavailable: boolean }> {
  const key = `${endpoint}|${locale}|${voice}|${text}`;
  const cached = clientNeuralBlobCache.get(key);
  if (cached) return { blob: cached, fatalUnavailable: false };

  const timeoutController = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    timeoutController.abort();
  }, NEURAL_FETCH_TIMEOUT_MS);
  const onParentAbort = () => timeoutController.abort();
  signal.addEventListener('abort', onParentAbort, { once: true });

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, locale, voice }),
      signal: timeoutController.signal,
    });
    if (!res.ok) {
      const fatalUnavailable = res.status === 503 || res.status === 404;
      return { blob: null, fatalUnavailable };
    }
    const blob = await res.blob();
    if (!blob || blob.size < 100) {
      return { blob: null, fatalUnavailable: false };
    }

    if (clientNeuralBlobCache.size >= MAX_CLIENT_BLOB_CACHE) {
      const oldest = clientNeuralBlobCache.keys().next().value;
      if (oldest) clientNeuralBlobCache.delete(oldest);
    }
    clientNeuralBlobCache.set(key, blob);
    return { blob, fatalUnavailable: false };
  } catch {
    return { blob: null, fatalUnavailable: !signal.aborted && !timedOut };
  } finally {
    window.clearTimeout(timeoutId);
    signal.removeEventListener('abort', onParentAbort);
  }
}

export function speakTextSection(options: SpeakOptions): void {
  const {
    sectionKey,
    text,
    lang,
    rate = DEFAULT_RATE,
    pitch = DEFAULT_PITCH,
    volume = DEFAULT_VOLUME,
    neuralEndpoint,
    neuralVoice = 'Kore',
    onStart,
    onEnd,
    onError,
  } = options;

  if (!isSpeechSupported()) {
    stopSpeech();
    onError?.(sectionKey, 'unsupported');
    return;
  }

  const speechChunks = chunkTextForSpeech(text, 240);
  if (speechChunks.length === 0) {
    stopSpeech();
    onEnd?.(sectionKey);
    return;
  }

  const wasSpeaking =
    Boolean(activeSectionKey) ||
    (isWebSpeechAvailable() &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending));

  stopSpeech();
  const sessionId = activeSessionId;
  activeSectionKey = sectionKey;
  soundEngine.setSpeechDucking(true);

  const normalizedLang = normalizeLanguageCode(lang);
  const primaryLocale = resolveSpeechLocaleCandidates(lang)[0] || 'en-US';
  const hasBengaliText = /[\u0980-\u09FF]/.test(text);
  const resolvedEndpoint = resolveDefaultNeuralEndpoint(neuralEndpoint);

  let hasEmittedStart = false;
  const emitStartOnce = (meta: SpeechStartResult) => {
    if (hasEmittedStart || sessionId !== activeSessionId) return;
    hasEmittedStart = true;
    onStart?.(sectionKey, meta);
  };

  const finishSessionCleanly = () => {
    if (sessionId !== activeSessionId) return;
    clearTimers();
    cleanupActiveAudio();
    activeSectionKey = null;
    soundEngine.setSpeechDucking(false);
    onEnd?.(sectionKey);
  };

  const startWebSpeechFallback = (fallbackText: string = text) => {
    if (sessionId !== activeSessionId || hasEmittedStart) return;
    if (!isWebSpeechAvailable()) {
      clearTimers();
      activeSectionKey = null;
      soundEngine.setSpeechDucking(false);
      onError?.(sectionKey, 'unsupported');
      return;
    }

    const activeSpeechChunks = chunkTextForSpeech(fallbackText, 240);
    if (activeSpeechChunks.length === 0) {
      finishSessionCleanly();
      return;
    }

    const startSpeakingWithVoices = (voices: SpeechSynthesisVoice[]) => {
      if (sessionId !== activeSessionId || hasEmittedStart) return;

      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cancel errors
      }

      // Lock ONE matching voice for the active UI language — never bind English voice to non-English text
      const lockedSelection = pickBestVoice(lang, fallbackText, voices);
      emitStartOnce({
        supported: true,
        hasNativeVoice: lockedSelection.hasNativeVoice,
        usedFallbackVoice: lockedSelection.usedFallback,
        locale: lockedSelection.locale,
        voiceName: lockedSelection.voiceName,
        hasBengaliText: lockedSelection.hasBengaliText,
        engine: 'speechSynthesis',
      });

      const speakChunkAt = (index: number) => {
        if (sessionId !== activeSessionId) return;
        if (index >= activeSpeechChunks.length) {
          finishSessionCleanly();
          return;
        }

        const chunk = activeSpeechChunks[index];
        let advanced = false;
        const advanceNext = () => {
          if (advanced || sessionId !== activeSessionId) return;
          advanced = true;
          clearTimers();
          speakChunkAt(index + 1);
        };

        try {
          const utterance = new window.SpeechSynthesisUtterance(chunk);
          utterance.lang = lockedSelection.locale;
          if (lockedSelection.voice) {
            utterance.voice = lockedSelection.voice;
          }
          utterance.rate = rate;
          utterance.pitch = pitch;
          utterance.volume = volume;

          utterance.onend = () => {
            advanceNext();
          };

          utterance.onerror = (event) => {
            if (sessionId !== activeSessionId) return;
            const errCode = (event as SpeechSynthesisErrorEvent | undefined)?.error;
            if (errCode === 'canceled' || errCode === 'interrupted') {
              return;
            }
            clearTimers();
            activeSectionKey = null;
            soundEngine.setSpeechDucking(false);
            onError?.(sectionKey, 'failed');
          };

          clearTimers();
          const estimatedMs = Math.max(4000, chunk.length * 100);
          activeWatchdogTimer = window.setTimeout(() => {
            advanceNext();
          }, estimatedMs);

          window.speechSynthesis.speak(utterance);
          if (window.speechSynthesis.paused) {
            try {
              window.speechSynthesis.resume();
            } catch {
              // ignore resume error
            }
          }
        } catch {
          clearTimers();
          if (sessionId === activeSessionId) {
            activeSectionKey = null;
            soundEngine.setSpeechDucking(false);
            onError?.(sectionKey, 'failed');
          }
        }
      };

      activeStartDelayTimer = window.setTimeout(
        () => {
          activeStartDelayTimer = null;
          speakChunkAt(0);
        },
        wasSpeaking ? 45 : 10
      );
    };

    const initialVoices = getAvailableVoices();
    if (initialVoices.length > 0) {
      startSpeakingWithVoices(initialVoices);
      return;
    }

    let started = false;
    const finishInit = () => {
      if (started || sessionId !== activeSessionId) return;
      started = true;
      try {
        window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      } catch {
        // ignore listener removal error
      }
      startSpeakingWithVoices(getAvailableVoices());
    };

    const onVoicesChanged = () => {
      finishInit();
    };

    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    } catch {
      // ignore listener error
    }

    window.setTimeout(() => {
      finishInit();
    }, 220);
  };

  const cooldownUntil = neuralCooldownByLang.get(normalizedLang) ?? 0;
  const lockedEngine = lockedEngineByLang.get(normalizedLang);
  const canTryNeural =
    Boolean(resolvedEndpoint) &&
    typeof Audio !== 'undefined' &&
    Date.now() > cooldownUntil &&
    lockedEngine !== 'speechSynthesis';

  // Try neural TTS first; lock the winning engine per language and NEVER switch from Kore Neural to English Unit mid-read
  if (canTryNeural && resolvedEndpoint) {
    const neuralChunks = chunkTextForSpeech(text, NEURAL_CHUNK_MAX_LEN);
    const controller = new AbortController();
    activeAbortController = controller;

    const handleNeuralFailure = (idx: number, fatalUnavailable: boolean) => {
      if (sessionId !== activeSessionId || controller.signal.aborted) return;
      cleanupActiveAudio();
      if (idx === 0 && !hasEmittedStart) {
        if (fatalUnavailable) {
          neuralCooldownByLang.set(normalizedLang, Date.now() + 60_000);
        }
        // Only fall back to Web Speech BEFORE neural has started, and only if this language has no locked neural voice
        if (lockedEngineByLang.get(normalizedLang) !== 'neural') {
          startWebSpeechFallback(text);
          return;
        }
        clearTimers();
        activeSectionKey = null;
        soundEngine.setSpeechDucking(false);
        onError?.(sectionKey, 'failed');
      } else {
        // Already reading with locked neural voice — finish cleanly instead of switching to a different voice mid-read
        finishSessionCleanly();
      }
    };

    const playNeuralIndex = async (
      idx: number,
      prefetched?: Promise<{ blob: Blob | null; fatalUnavailable: boolean }>
    ) => {
      if (sessionId !== activeSessionId || controller.signal.aborted) return;
      if (idx >= neuralChunks.length) {
        finishSessionCleanly();
        return;
      }

      let result = await (prefetched ??
        fetchNeuralAudioBlob(
          resolvedEndpoint,
          neuralChunks[idx],
          primaryLocale,
          neuralVoice,
          controller.signal
        ));

      if (sessionId !== activeSessionId || controller.signal.aborted) return;

      // Retry once on transient mid-read failure so neural voice stays locked continuously
      if (!result.blob && !result.fatalUnavailable && idx > 0) {
        result = await fetchNeuralAudioBlob(
          resolvedEndpoint,
          neuralChunks[idx],
          primaryLocale,
          neuralVoice,
          controller.signal
        );
        if (sessionId !== activeSessionId || controller.signal.aborted) return;
      }

      if (!result.blob) {
        handleNeuralFailure(idx, result.fatalUnavailable);
        return;
      }

      // Pre-fetch next chunk while current chunk plays for gapless reading
      const nextPrefetch =
        idx + 1 < neuralChunks.length
          ? fetchNeuralAudioBlob(
              resolvedEndpoint,
              neuralChunks[idx + 1],
              primaryLocale,
              neuralVoice,
              controller.signal
            )
          : undefined;

      try {
        const objUrl = URL.createObjectURL(result.blob);
        activeAudioObjectUrl = objUrl;
        const audio = new Audio(objUrl);
        audio.volume = Math.max(0, Math.min(1, volume));
        activeAudioElement = audio;

        audio.onended = () => {
          if (activeAudioObjectUrl === objUrl) {
            URL.revokeObjectURL(objUrl);
            activeAudioObjectUrl = null;
          }
          if (sessionId !== activeSessionId || controller.signal.aborted) return;
          void playNeuralIndex(idx + 1, nextPrefetch);
        };

        audio.onerror = () => {
          handleNeuralFailure(idx, false);
        };

        await audio.play();
        if (sessionId !== activeSessionId || controller.signal.aborted) {
          cleanupActiveAudio();
          return;
        }
        lockedEngineByLang.set(normalizedLang, 'neural');
        emitStartOnce({
          supported: true,
          hasNativeVoice: true,
          usedFallbackVoice: false,
          locale: primaryLocale,
          voiceName: `${neuralVoice} Neural`,
          hasBengaliText,
          engine: 'neural',
        });
      } catch {
        handleNeuralFailure(idx, false);
      }
    };

    void playNeuralIndex(0);
    return;
  }

  startWebSpeechFallback(text);
}


