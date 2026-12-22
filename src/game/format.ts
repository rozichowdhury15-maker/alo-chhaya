import { Language } from './types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(val: number | string): string {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function normalizeDigits(raw: string): string {
  return raw.replace(/[০-৯]/g, (ch) => {
    const idx = BN_DIGITS.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function parseLocalizedInt(raw: string): number {
  const cleaned = normalizeDigits(raw).replace(/[,\s]/g, '').trim();
  if (!cleaned) return NaN;
  return Math.floor(Number(cleaned));
}

export function formatNumber(val: number, lang: Language): string {
  const rounded = Math.round(val);
  if (lang === 'bn') {
    return toBnDigits(rounded.toLocaleString('en-US'));
  }
  try {
    return new Intl.NumberFormat(lang, { numberingSystem: 'latn' }).format(rounded);
  } catch {
    return rounded.toLocaleString('en-US');
  }
}

export function formatDuration(totalSeconds: number, lang: Language): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = String(totalSeconds % 60).padStart(2, '0');
  const raw = `${mins}:${secs}`;
  return lang === 'bn' ? toBnDigits(raw) : raw;
}
