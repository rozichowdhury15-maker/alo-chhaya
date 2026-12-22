import { Language } from './types';

export interface DesignSection {
  titleBn: string;
  titleEn: string;
  items: { labelBn: string; labelEn: string; valueBn: string; valueEn: string }[];
}

export const DESIGN_BRIEF_SECTIONS: DesignSection[] = [
  {
    titleBn: '১. খেলার নিয়ন্ত্রণ',
    titleEn: '1. Controls & Responsiveness',
    items: [
      {
        labelBn: 'চলাচল ও লক্ষ্য',
        labelEn: 'Move & Aim',
        valueBn: 'তীর চিহ্ন বা কীবোর্ডে চলাচল · মাউসে লক্ষ্য ঠিক করা (মোবাইলে বাঁ দিকের জয়স্টিক)',
        valueEn: 'WASD or Arrow Keys to move · Aim with Mouse cursor (or left Touch Joystick on mobile)',
      },
      {
        labelBn: 'স্বয়ংক্রিয় গুলি ও আঘাত',
        labelEn: 'Auto-Fire & Lantern Strike',
        valueBn: 'শত্রুর কাছে গেলেই তার শক্তির ওপর নির্ভর করে সামনে থেকে ২–৫টি গুলি ছোটে (দুর্বল শত্রুতে ২টি, শক্তিশালী/বস শত্রুতে ৩–৫টি)।',
        valueEn: 'Move near enemies to auto-fire from the front: weak foes trigger 2 bolts, while armored, giant, and boss targets scale up to 3–5 spread projectiles.',
      },
      {
        labelBn: 'দ্রুত ঝাঁপ ও ক্রিটিক্যাল',
        labelEn: 'Dash & Dash-Crit',
        valueBn: 'শিফট বা ডান ক্লিকে দ্রুত ঝাঁপ দিন—ঝাঁপের পরপরই আঘাত করলে শত্রুর ঢাল ভেঙে যায়',
        valueEn: 'Shift, Right Click, or K for i-frame Dash. Striking right after a Dash triggers a shield-breaking Crit!',
      },
      {
        labelBn: 'সুরক্ষা ঢাল ও পদ্ম-বিস্ফোরণ',
        labelEn: 'Shield & Spirit Pulse',
        valueBn: 'ঢাল দিয়ে আক্রমণ ঠেকান এবং ১০০% শক্তি হলে পদ্ম-বিস্ফোরণ চালান',
        valueEn: 'Press F (or C) to activate Shield Guard, and E (or Q) at 100% Spirit to unleash a radial Spirit Pulse',
      },
      {
        labelBn: '২ প্লেয়ার বন্ধু যুদ্ধ',
        labelEn: '2P Friend Battle (Vs Friend)',
        valueBn: 'দুই বন্ধু বিপরীত প্রান্ত থেকে লড়াই করে—P1 (বাম): WASD + Space/F + LShift + E, P2 (ডান): তীর চিহ্ন + Enter/K + RShift + L অথবা বাম-ডান টাচ প্যাড।',
        valueEn: 'Spawn on opposite sides of the courtyard: P1 Left uses WASD + Space/F + LShift + E; P2 Right uses Arrows + Enter/K + RShift + L (or separate Left & Right Touch Pads).',
      },
    ],
  },
  {
    titleBn: '২. অসীম লেভেল ও ১,০০,০০০-স্তরের বিপদ',
    titleEn: '2. Endless 100,000-Level Difficulty Tiers',
    items: [
      {
        labelBn: '১ লক্ষ লেভেলের বিপদ-স্তর',
        labelEn: '100,000-Level Danger Tiers',
        valueBn: 'স্তর ১ (১–১ লক্ষ): সাধারণ · স্তর ২ (১,০০,০০১–২ লক্ষ): দুঃস্বপ্ন · স্তর ৩ (২,০০,০০১–৩ লক্ষ): নরক · এরপর প্রতি ১ লক্ষে অতল, প্রলয় ও মহাশূন্য স্তর খুলে যায়।',
        valueEn: 'Tier 1 (1–100,000): Standard · Tier 2 (100,001–200,000): Nightmare · Tier 3 (200,001–300,000): Hell · Every +100,000 unlocks Abyss, Cataclysm & Void Epochs with faster, deadlier enemies.',
      },
      {
        labelBn: 'ধারাবাহিক লেভেল ও অটো-সেভ',
        labelEn: 'Sequential Unlock & Auto-Save',
        valueBn: 'সবাই লেভেল ১ থেকে শুরু করে—প্রতিটি লেভেল জিতলে পরের লেভেল খুলে যায় এবং আপনার অগ্রগতি স্বয়ংক্রিয়ভাবে সেভ থাকে।',
        valueEn: 'Every run begins at Level 1. Defeating a level unlocks the next stage (N + 1), with your earned progress auto-saved.',
      },
      {
        labelBn: 'বিশেষ বস অধ্যায়',
        labelEn: 'Mega Boss Milestones',
        valueBn: 'প্রতি ১০, ২৫, ৫০ ও ১০০ লেভেলে বিশেষ মহা-অসুরের লড়াই—উচ্চ স্তরে এদের গতি ও লেজার আরও মারাত্মক।',
        valueEn: 'Face multi-phase Mega Bosses every 10, 25, 50, and 100 levels with escalating multi-laser sweeps and bullet density in Nightmare+ Tiers.',
      },
      {
        labelBn: 'মূল লক্ষ্য',
        labelEn: 'How to Clear a Level',
        valueBn: 'সব ওয়েভের শত্রু হারিয়ে দীপ-স্তম্ভ জ্বালিয়ে ডানের দ্বারে প্রবেশ করুন',
        valueEn: 'Clear all enemy waves, ignite every brass brazier to heal, and step into the glowing exit portal.',
      },
      {
        labelBn: 'পাওয়ার-আপ ও রিলিক',
        labelEn: 'Power-Ups & Relics',
        valueBn: 'যুদ্ধের মাঝে শিল্ড, র‍্যাপিড ফায়ার, ম্যাগনেট, শকওয়েভ ও রিলিক সংগ্রহ করুন',
        valueEn: 'Collect Shield Boost, Rapid Fire, Magnet, Shockwave, and Overcharge drops mid-fight, and unlock permanent Relics every 10 levels.',
      },
    ],
  },
  {
    titleBn: '৩. শত্রুর ধরন ও কৌশল',
    titleEn: '3. Enemy Types & Counter Tactics',
    items: [
      {
        labelBn: 'দ্রুত শিকারী ও জোনাকি',
        labelEn: 'Fast Chaser & Shadow Wisp',
        valueBn: 'শরীরে লাল আভা জ্বলে উঠলেই পাশে ড্যাশ করে সরে যান',
        valueEn: 'Track you down rapidly. Watch for their crimson charge flare and Dash sideways right before their lunge.',
      },
      {
        labelBn: 'তীরন্দাজ ও কাঁটা-প্রহরী',
        labelEn: 'Predictive Shooter & Thorn Caster',
        valueBn: 'আকাশী চার্জ দেখেই দিক বদলান এবং আঘাত দিয়ে গোলা ফিরিয়ে দিন',
        valueEn: 'Predictors charge a cyan flare and lead shots ahead of your path—cut back sharply or deflect their bolts with Strike.',
      },
      {
        labelBn: 'ঢাল-রক্ষী ও ভাগ হওয়া শত্রু',
        labelEn: 'Shielded Defender & Splitter',
        valueBn: 'ঢাল-রক্ষীর পেছনে ড্যাশ করুন ও ভাগ হওয়া শত্রুর সময় প্রস্তুত থাকুন',
        valueEn: 'Dash behind Shielded Defenders or break them with Dash-Crit/Pulse; step back when Splitters burst into mini-foes.',
      },
      {
        labelBn: 'মায়া-বৈদ্য ও মহা-অসুর',
        labelEn: 'Buffer / Healer & Mega Boss',
        valueBn: 'সবুজ হিলারকে আগে থামান এবং বসের লেজার ও গোলার রেখা থেকে ড্যাশ করুন',
        valueEn: 'Focus down Healers before their green pulse lands. Watch Boss laser lanes, dash telegraphs, and bullet-hell rings.',
      },
      {
        labelBn: 'বিশাল দানব ও টাইটান (প্রতি ২ লেভেলে)',
        labelEn: 'Giant Enemies & Titans (Every 2 Levels)',
        valueBn: 'প্রতি ২ লেভেলে হেভি ব্রুট, জায়ান্ট শুটার ও আর্মার্ড টাইটান সংখ্যায় ও শক্তিতে বাড়ে',
        valueEn: 'Every 2 levels, Heavy Brutes, Giant Shooters, and Armored Titans surge in size, count, HP, and heavy bursts.',
      },
    ],
  },
];

export function getBriefText(lang: Language, bn: string, en: string): string {
  return lang === 'bn' ? bn : en;
}
