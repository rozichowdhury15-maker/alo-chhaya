import { EnemyKind } from './types';

export interface BestiaryEntry {
  kind: EnemyKind;
  nameBn: string;
  nameEn: string;
  titleBn: string;
  titleEn: string;
  habitatBn: string;
  habitatEn: string;
  threatBn: string;
  threatEn: string;
  hp: number;
  loreBn: string;
  loreEn: string;
  weaknessesBn: string[];
  weaknessesEn: string[];
  counterTipBn: string;
  counterTipEn: string;
  accentColor: string;
}

export const BESTIARY_ORDER: EnemyKind[] = [
  'wisp',
  'stalker',
  'spitter',
  'predictor',
  'shielded',
  'splitter',
  'healer',
  'brute',
  'giant_shooter',
  'titan',
  'boss',
];

export const BESTIARY_ENTRIES: Record<EnemyKind, BestiaryEntry> = {
  wisp: {
    kind: 'wisp',
    nameBn: 'ছায়া-জোনাকি',
    nameEn: 'Shadow Wisp',
    titleBn: 'নদীর ছায়া',
    titleEn: 'Mist Phantom',
    habitatBn: 'ঘাট ও বন',
    habitatEn: 'Riverbank & Ruins',
    threatBn: 'হালকা',
    threatEn: 'Low',
    hp: 56,
    loreBn: 'নদীর কুয়াশা থেকে তৈরি ছোট ছায়া। কাছাকাছি এলে হঠাৎ সামনে ঝাঁপিয়ে পড়ে।',
    loreEn: 'Agile mist phantoms that close distance quickly and lunge after a short red warning line.',
    weaknessesBn: [
      'লণ্ঠনের আঘাত দিয়ে সহজেই থামানো যায়।',
      'হামলার আগে লাল দাগ দেখা যায়, তখন সরে যান।',
    ],
    weaknessesEn: [
      'Interrupted cleanly by Lantern Strike.',
      'Telegraphs its lunge with a bright red line before striking.',
    ],
    counterTipBn: 'কম্বো ও পদ্ম-শক্তি বাড়াতে এরা বেশ কাজের।',
    counterTipEn: 'Great for building combos and charging Spirit energy.',
    accentColor: '#818CF8',
  },
  stalker: {
    kind: 'stalker',
    nameBn: 'দ্রুত শিকারী',
    nameEn: 'Fast Chaser',
    titleBn: 'অন্ধকার শিকারী',
    titleEn: 'Relentless Rusher',
    habitatBn: 'সব অঞ্চল',
    habitatEn: 'All Biomes',
    threatBn: 'উচ্চ',
    threatEn: 'High · Rusher',
    hp: 92,
    loreBn: 'খুব দ্রুত ছুটে আসা ছায়া। শিকার দেখলেই তীরের বেগে ধেয়ে আসে।',
    loreEn: 'High-speed pursuer that intercepts your path and launches rapid dash lunges.',
    weaknessesBn: [
      'লাল সতর্কতা রেখার পাশে ড্যাশ করে সরে যান।',
      'ঝাঁপ দেওয়ার পর একটু থামে, তখন মারুন।',
    ],
    weaknessesEn: [
      'Dash sideways off its red telegraph line right before impact.',
      'Briefly exposed during recovery right after a lunge.',
    ],
    counterTipBn: 'সোজা পেছনে না গিয়ে ডানে বা বাঁয়ে ড্যাশ করুন।',
    counterTipEn: 'Sidestep or Dash perpendicular instead of backing straight away.',
    accentColor: '#A855F7',
  },
  spitter: {
    kind: 'spitter',
    nameBn: 'কাঁটা-প্রহরী',
    nameEn: 'Thorn Caster',
    titleBn: 'দূরপাল্লার ছায়া',
    titleEn: 'Ranged Orb Spitter',
    habitatBn: 'জলের ধারা ও বন',
    habitatEn: 'Misty Ruins & Grove',
    threatBn: 'বেশি',
    threatEn: 'High · Ranged',
    hp: 96,
    loreBn: 'দূরে দাঁড়িয়ে বেগুনি গোলা ছোড়ে। কাছে গেলে পিছিয়ে যায়।',
    loreEn: 'Keeps its distance while firing multi-bolt violet volleys across the arena.',
    weaknessesBn: [
      'আঘাত বা ঢাল দিয়ে গোলা ফিরিয়ে দিলে বড় ক্ষতি হয়।',
      'স্তম্ভের আড়ালে থাকলে গোলা গায়ে লাগে না।',
    ],
    weaknessesEn: [
      'Deflect its orbs back with Lantern Strike or Shield Guard.',
      'Stone pillars block its projectiles cleanly.',
    ],
    counterTipBn: 'গোলা ফেরালে বাড়তি পদ্ম-শক্তি পাওয়া যায়।',
    counterTipEn: 'Deflecting orbs deals heavy counter-damage and restores Spirit.',
    accentColor: '#E879F9',
  },
  predictor: {
    kind: 'predictor',
    nameBn: 'তীরন্দাজ ছায়া',
    nameEn: 'Predictive Shooter',
    titleBn: 'লক্ষ্যভেদী ছায়া',
    titleEn: 'Trajectory Sniper',
    habitatBn: 'বন ও মন্দির',
    habitatEn: 'Forest & Temple',
    threatBn: 'কঠিন',
    threatEn: 'High · Sniper',
    hp: 88,
    loreBn: 'আপনি কোন দিকে যাচ্ছেন তা আগে থেকেই বুঝে নিয়ে সেই পথে দ্রুত গোলা ছোড়ে।',
    loreEn: 'Reads your movement velocity, charges an electric cyan aura, and fires high-speed bolts ahead of your path.',
    weaknessesBn: [
      'আকাশী চার্জ দেখার সাথে সাথে দিক বদলে দ্রুত সরে যান।',
      'কাছে গিয়ে আঘাত করলে সহজেই থামানো যায়।',
    ],
    weaknessesEn: [
      'Change direction or Dash as soon as its cyan body charge flares.',
      'Easy to interrupt once you close the distance.',
    ],
    counterTipBn: 'একই দিকে দৌড়াবেন না—নজরে রাখলে উল্টো দিকে ঘুরে বাঁচা সহজ।',
    counterTipEn: 'Bait its prediction in one direction, then cut sharply the other way.',
    accentColor: '#38BDF8',
  },
  shielded: {
    kind: 'shielded',
    nameBn: 'ঢাল-রক্ষী',
    nameEn: 'Shielded Defender',
    titleBn: 'সামনে ঢালধারী',
    titleEn: 'Front-Armored Sentinel',
    habitatBn: 'মন্দির ও প্রান্তর',
    habitatEn: 'Ruins & Temple',
    threatBn: 'কঠিন',
    threatEn: 'Armored · Heavy',
    hp: 128,
    loreBn: 'সামনে শক্তিশালী ঢাল নিয়ে এগোয়। সোজাসুজি সাধারণ আঘাত এর ঢালে আটকে যায়।',
    loreEn: 'Advances behind a heavy frontal energy barrier that blocks ordinary head-on strikes.',
    weaknessesBn: [
      'দ্রুত ড্যাশ করে এর পাশে বা পেছনে গিয়ে মারুন।',
      'ড্যাশ-আঘাত, পদ্ম-বিস্ফোরণ বা বিশেষ শক্তি দিয়ে ঢাল ভেঙে দিন।',
    ],
    weaknessesEn: [
      'Dash behind it to strike its unguarded back for bonus damage.',
      'Dash-Crit strikes, Overcharge, and Spirit Pulse shatter its shield instantly.',
    ],
    counterTipBn: 'সামনে না দাঁড়িয়ে ড্যাশ করে পেছন থেকে আঘাত করুন।',
    counterTipEn: 'Dash past its guard and counter-strike immediately.',
    accentColor: '#22D3EE',
  },
  splitter: {
    kind: 'splitter',
    nameBn: 'দ্বিখণ্ড ছায়া',
    nameEn: 'Splitter Enemy',
    titleBn: 'ভাগ হওয়া শত্রু',
    titleEn: 'Fission Hunter',
    habitatBn: 'বন ও মন্দির',
    habitatEn: 'Grove & Temple',
    threatBn: 'কঠিন',
    threatEn: 'Swarm Split',
    hp: 108,
    loreBn: 'বড় দেহ নিয়ে তাড়া করে। এটি ধ্বংস হলে ভেতর থেকে ছোট ও দ্রুতগতির শত্রু বেরিয়ে আসে।',
    loreEn: 'Relentless hunter that bursts into 2 to 3 super-fast mini-enemies upon defeat.',
    weaknessesBn: [
      'ভাঙার পর বের হওয়া ছোট শত্রুগুলো খুব দ্রুত, তাই ড্যাশ বা ঢাল তৈরি রাখুন।',
      'পদ্ম-বিস্ফোরণ দিয়ে ছোট দল একসাথে শেষ করা সহজ।',
    ],
    weaknessesEn: [
      'Keep Dash or Shield ready right before finishing it to evade the mini-swarm.',
      'Spirit Pulse clears all spawned mini-enemies in one blast.',
    ],
    counterTipBn: 'এটিকে মারার পরপরই একটু পিছিয়ে গিয়ে আঘাত করুন।',
    counterTipEn: 'Step back on the killing blow so the mini-chasers cannot surround you.',
    accentColor: '#FB923C',
  },
  healer: {
    kind: 'healer',
    nameBn: 'মায়া-বৈদ্য',
    nameEn: 'Buffer / Healer',
    titleBn: 'প্রাণদাতা ছায়া',
    titleEn: 'Support Conduit',
    habitatBn: 'গভীর অরণ্য ও মন্দির',
    habitatEn: 'Deep Grove & Temple',
    threatBn: 'উচ্চ',
    threatEn: 'Support · Priority',
    hp: 98,
    loreBn: 'সবুজ আলোর তরঙ্গ ছড়িয়ে অন্য শত্রুদের শক্তি ফিরিয়ে দেয় এবং তাদের গতি বাড়িয়ে দেয়।',
    loreEn: 'Channels emerald waves that restore nearby enemies’ health and surge their movement speed.',
    weaknessesBn: [
      'সবুজ গোল সতর্কতা দেখলেই এর কাছে ছুটে গিয়ে থামান।',
      'লড়াইয়ে সবার আগে একে সরানো সবচেয়ে ভালো।',
    ],
    weaknessesEn: [
      'Interrupt its glowing green ring telegraph before the heal pulse fires.',
      'Eliminate it first so frontline enemies stay manageable.',
    ],
    counterTipBn: 'অন্য শত্রুদের মারার আগে মায়া-বৈদ্যকে আগে শেষ করুন।',
    counterTipEn: 'Prioritize flanking or dashing straight to the Healer at wave start.',
    accentColor: '#34D399',
  },
  brute: {
    kind: 'brute',
    nameBn: 'বিশাল দৈত্য',
    nameEn: 'Heavy Brute',
    titleBn: 'বজ্র-দানব',
    titleEn: 'Giant Shockwave Charger',
    habitatBn: 'প্রতি ১০ লেভেলে (১০, ২০, ৩০...)',
    habitatEn: 'Every 10 Levels (Lv 10, 20, 30...)',
    threatBn: 'বিশাল · ভারী',
    threatEn: 'Large · Heavy Rusher',
    hp: 290,
    loreBn:
      'বিশাল দেহ ও জ্বলন্ত বর্ম পরা ভয়ঙ্কর দৈত্য। সামনে ছুটে এসে মাটিতে আঘাত হেনে চারপাশে আগুনের গোলা ছড়িয়ে দেয়।',
    loreEn:
      'Towering, heavy-armored juggernaut with a glowing molten core. Charges aggressively and slams out a radial ember shockwave.',
    weaknessesBn: [
      'আকার বড় হলেও আঘাতের আগে থেমে শক্তি জমায়—তখন পাশে ড্যাশ করুন।',
      'আটো-ফায়ার ও কম্বো আঘাতে দ্রুত এর বিশাল দেহ দুর্বল করা যায়।',
    ],
    weaknessesEn: [
      'Telegraphs its heavy slam charge with a pulsing crimson aura—Dash sideways.',
      'Large hitbox makes it easy to hit with continuous auto-fire and Rapid Fire.',
    ],
    counterTipBn: 'এর সামনে না দাঁড়িয়ে পাশ থেকে ঘুরতে ঘুরতে গুলি ও আঘাত চালান।',
    counterTipEn: 'Kite around its heavy charge and punish with Spirit Pulse or Shockwave.',
    accentColor: '#F97316',
  },
  giant_shooter: {
    kind: 'giant_shooter',
    nameBn: 'মহা-কামান',
    nameEn: 'Giant Shooter',
    titleBn: 'বিশাল গোলাবর্ষী',
    titleEn: 'Colossal Siege Cannon',
    habitatBn: 'প্রতি ১০ লেভেলে (১০, ২০, ৩০...)',
    habitatEn: 'Every 10 Levels (Lv 10, 20, 30...)',
    threatBn: 'বিশাল · দূরপাল্লা',
    threatEn: 'Large · Heavy Artillery',
    hp: 270,
    loreBn:
      'দ্বিমুখী কামান ও উজ্জ্বল শক্তি-বলয় নিয়ে দাঁড়ানো বিশাল শত্রু। একসাথে অনেকগুলো বড় এবং ভারী শক্তির গোলা ছোড়ে।',
    loreEn:
      'Imposing twin-cannon colossus wrapped in rotating plasma armor. Launches wide salvos crowned by a massive high-damage plasma orb.',
    weaknessesBn: [
      'বড় গোলাগুলো আঘাত বা ঢাল দিয়ে ফিরিয়ে দিলে বিশাল পাল্টা ক্ষতি হয়।',
      'স্তম্ভের আড়ালে থেকে ভারী গোলা এড়িয়ে কাছে যান।',
    ],
    weaknessesEn: [
      'Deflecting its giant plasma orbs with Strike or Guard deals huge counter-damage.',
      'Use stone pillars for cover while closing in between heavy cannon salvos.',
    ],
    counterTipBn: 'কামান গর্জনের আগেই ড্যাশ করে পাশে চলে যান।',
    counterTipEn: 'Strafe perpendicular to its dual barrels and reflect its giant center orb.',
    accentColor: '#A855F7',
  },
  titan: {
    kind: 'titan',
    nameBn: 'লৌহ-টাইটান',
    nameEn: 'Armored Titan',
    titleBn: 'মিনি-বস প্রহরী',
    titleEn: 'Shielded Mini-Boss',
    habitatBn: 'প্রতি ১০ লেভেলে (১০, ২০, ৩০...)',
    habitatEn: 'Every 10 Levels (Lv 10, 20, 30...)',
    threatBn: 'মিনি-বস · অটল',
    threatEn: 'Giant · Mini-Boss',
    hp: 360,
    loreBn:
      'উজ্জ্বল বর্ম আর সামনে বিশাল শক্তির ঢাল নিয়ে আসা মিনি-বস। চারপাশে শকওয়েভ গোলা ছোড়ে ও অটল গতিতে ধেয়ে আসে।',
    loreEn:
      'Massive armored mini-boss carrying a reinforced frontal energy bulwark and reactor core. Unleashes radial shockwave bursts and heavy charges.',
    weaknessesBn: [
      'সামনের ঢাল ভাঙতে ড্যাশ-ক্রিট, পদ্ম-বিস্ফোরণ বা ওভারচার্জ ব্যবহার করুন।',
      'পেছন বা পাশ থেকে আঘাত করলে সরাসরি বর্মে আঘাত লাগে।',
    ],
    weaknessesEn: [
      'Dash-Crit strikes, Overcharge, and Spirit Pulse shatter its heavy frontal bulwark.',
      'Flank behind its glowing armor plates to bypass the energy shield.',
    ],
    counterTipBn: 'ড্যাশ করে পেছনে যান অথবা পদ্ম-বিস্ফোরণ জমিয়ে এক আঘাতে ঢাল ভেঙে দিন।',
    counterTipEn: 'Dash past its shield arc or unleash Spirit Pulse to break its armor instantly.',
    accentColor: '#22D3EE',
  },
  boss: {
    kind: 'boss',
    nameBn: 'মহা-অসুর',
    nameEn: 'Mega Boss',
    titleBn: 'ছায়া-অধিপতি',
    titleEn: 'Multi-Phase Overlord',
    habitatBn: 'প্রতি ১০ লেভেলে (১০, ২০, ৩০...)',
    habitatEn: 'Every 10 Levels (Lv 10, 20, 30...)',
    threatBn: 'মহা-অসুর',
    threatEn: 'Extreme · Mega Boss',
    hp: 1050,
    loreBn:
      'মন্দিরের বিশাল অসুর। একাধিক হামলা চালায়, চলার পথ বুঝে তীর ছোড়ে এবং লড়াইয়ের মাঝে নতুন শত্রু ডেকে আনে।',
    loreEn:
      'Colossal multi-phase overlord unleashing bullet-hell novas, high-speed dash charges, sweeping laser beams, and ally summons.',
    weaknessesBn: [
      'সুরক্ষা ঢাল বা আঘাত দিয়ে এর গোলা ফিরিয়ে দিন।',
      'সতর্কতা রেখা দেখলেই পাশের দিকে ড্যাশ করুন।',
      'শক্তি কমে গেলে কোণের দীপ-স্তম্ভ জ্বালিয়ে প্রাণ ফিরে নিন।',
    ],
    weaknessesEn: [
      'Reflect bullet-hell orbs with Lantern Strike or Shield Guard.',
      'Watch laser and dash warning lines—Dash perpendicular before they fire.',
      'Ignite corner braziers mid-fight for emergency Health and Spirit.',
    ],
    counterTipBn: 'ঢাল আর বিশেষ শক্তি ঠিক সময়ে ব্যবহার করলে অসুর দ্রুত হারে।',
    counterTipEn: 'Save Spirit Pulse to clear summoned adds and shred boss health safely.',
    accentColor: '#FB7185',
  },
};
