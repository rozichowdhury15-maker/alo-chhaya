import { RelicId } from './types';

export interface RelicDefinition {
  id: RelicId;
  nameBn: string;
  nameEn: string;
  descBn: string;
  descEn: string;
  accentColor: string;
}

export const RELICS: Record<RelicId, RelicDefinition> = {
  thunder_lantern: {
    id: 'thunder_lantern',
    nameBn: 'বজ্র-লণ্ঠন',
    nameEn: 'Thunder Lantern',
    descBn: 'আঘাতের পাল্লা ২৫% বাড়ে এবং +৮ বাড়তি শক্তি দেয়।',
    descEn: 'Lantern Strike reach & arc +25% wider, dealing +8 bonus lightning damage per hit.',
    accentColor: '#38BDF8',
  },
  gale_step: {
    id: 'gale_step',
    nameBn: 'বায়ু-বেগ',
    nameEn: 'Gale Step',
    descBn: 'মোট ৩টি ড্যাশ পাওয়া যায় এবং দ্রুত রিচার্জ হয়।',
    descEn: '+1 maximum Dash charge (3 total) and 25% faster Dash recharge.',
    accentColor: '#34D399',
  },
  nectar_flame: {
    id: 'nectar_flame',
    nameBn: 'অমৃত-শিখা',
    nameEn: 'Nectar Flame',
    descBn: 'জীবন +২৫ বাড়ে ও দীপ জ্বালালে +২৫ জীবন ফেরে।',
    descEn: '+25 Max HP, instant +30 heal, and lighting braziers restores +25 HP.',
    accentColor: '#F59E0B',
  },
  solar_deflect: {
    id: 'solar_deflect',
    nameBn: 'সূর্য-প্রতিরোধ',
    nameEn: 'Solar Deflect',
    descBn: 'গোলা ফেরালে আরও ২টি আলোর কণা ছোটে।',
    descEn: 'Deflecting orbs launches 2 bonus solar sparks and restores +25% Spirit.',
    accentColor: '#FDE047',
  },
  lotus_heart: {
    id: 'lotus_heart',
    nameBn: 'পদ্ম-হৃদয়',
    nameEn: 'Spirit Heart',
    descBn: 'পদ্ম-বিস্ফোরণ বড় হয় এবং ব্যবহারে +১২ জীবন মেলে।',
    descEn: 'Spirit Pulse radius +35%, Spirit charges 35% faster, and casting heals +12 HP.',
    accentColor: '#E879F9',
  },
};

export const RELIC_LIST: RelicDefinition[] = Object.values(RELICS);

export function pickRandomRelics(exclude: RelicId[], count: number = 3): RelicDefinition[] {
  const pool = RELIC_LIST.filter((r) => !exclude.includes(r.id));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}
