আলো ও ছায়া (ALO & CHHAYA) — COMPLETE MASTER RESTORE, BUG FIX & BUILD SPEC (NO REWRITE)

CRITICAL DIRECTIVE:
Carefully inspect, diagnose, and repair my existing LIGHT & SHADOW / আলো ও ছায়া game without rebuilding from scratch. Do NOT delete, replace, rename, or damage any existing features, Bangla UI, colors, layouts, animations, characters, maps, sound/settings controls, pause menus, or bottom navigation. Do NOT leave blank/empty spaces, do NOT use fake/mock multiplayer rooms, and do NOT break Vite / TypeScript / GitHub Pages builds (never repeat commit #19 or #21 style build failures).

TARGET FILES (SURGICAL EDITS ONLY):
- src/App.tsx
- src/components/OnlineBattleModal.tsx
- src/components/GroupLobbyModal.tsx
- src/game/multiplayer.ts
- Top bar, HUD, pause menu, modal, and bottom-control components

1. RESTORE EXACT ORIGINAL UI, TOP BAR, PAUSE MENU & NAVIGATION
- Match the exact Bangla layout and flows from my working video:
  - Profile & Top Bar: MUSTAKIM CHOWDHURY, প্রাণশক্তি, বাংলা toggle, currency counters, আলো ও ছায়া (১০১ / ১০১), tabs (ম্যাপ, ট্রায়াল রান, হালনাগাদ, হাইলাইটস), and all top-bar settings/sound/back/close buttons.
  - Home & Controls: লেভেল ১০১ / ১০১, খেলুন (লেভেল ১০১), ফোকাস ১–৩ (২৫০%), মূল যোদ্ধা - ২০x #১১১ সৌর লণ্ঠন, যুদ্ধ গতি, সাময়িক জীবন ১০০০/১০০০, আক্রমণ শক্তি, প্রতিপক্ষ, টার্গেট (১০, ২০, ৩০, ৫০, -, ৪০, +, +১০), কাস্টমাইজ লোডআউট (২০০), শত্রু তালিকা, অর্জন (৬/৬), খেলার তথ্য.
  - Gameplay HUD: স্তর ১০১ • ওয়েভ ১/৫, জুম/ফিট, জয়স্টিক, জুম, ফ্রুট জোন, পজ, আঘাত.
  - Pause Menu ("খেলা থামানো হয়েছে"): সঙ্গীতের শব্দ, খেলা ও আঘাতের শব্দ, সংবেদনশীলতা sliders plus বের হন!, চালিয়ে যান, আবার শুরু করুন, নেক্সট তালিকা, ক্যারেক্টার মডেল, শব্দ চালু, শব্দ তালিকা, খেলার তথ্য, ভাষা: বাংলা.
  - Bottom Navigation: ম্যাপ, স্কোয়াড, হোম, বক্স/শপ, টেক/উন্নত.
- Restore any missing/empty sections and ensure every button works on both mobile touch and desktop without z-index/backdrop blockers or permanent connection-based disabled locks.

2. FIX ONLINE FRIEND BATTLE (NO BLACK SCREEN, FULL ROOM / EMOJI / CHAT)
- Clicking "অনলাইন বন্ধু যুদ্ধ" must open the modal immediately with zero black screen, freeze, or crash.
- Preserve সার্ভার সংযুক্ত status, player tag (e.g. MUSTAKIM CHOWDHURY#8DE0 + copy), name input + "নাম সংরক্ষণ", friend search/add/invite, and match count controls (৫টি, ১০টি, ৩০টি, ৪০টি ম্যাচ + -, count, +, +১০).
- Fix "+ রুম তৈরি ও লিংক কপি": generate a valid room code (e.g. ST5YE9), update room state immediately, prevent duplicate clicks, and keep "কোড কপি", "লিংক কপি করুন", "বাতিল", and join-by-code/link working.
- Fix all Emoji reactions (ভয়ঙ্কর খোঁড়া, সম্মান, হাই-ফাইভ, খুন + quick emojis) and Lobby/Room chat inputs so clicking/sending immediately updates and shows feedback (e.g. "আপনি পাঠিয়েছেন সম্মান").
- Show clear error banners + Retry/Close on failures instead of crashing.

3. FIX 50-PLAYER GROUP LOBBY / ARENA & MATCH TIMERS
- Support up to 50 players (০ / ৫০ জন) with accurate capacity validation, deduplication, live count updates, and working join/start flow (fix any 5-player cap or stuck lobby).
- Fix auto-start timer buttons (১০সে, ২০সে, ৩০সে, ৫০সে, ৯০সে) so selecting one updates the active countdown and button state.
- Ensure OK/Confirm and "৫০ জন লড়াইয়ে যোগ দিন" buttons are visible, responsive, and start the arena properly.
- Fix 10-minute and 20-minute match timer selections so they actually update real match duration, countdown, and player sync without breaking existing series/match-count buttons.

4. CRASH GUARDS, ERROR BOUNDARIES & MANDATORY VERIFICATION
- Fix all TypeScript/Vite errors, race conditions, duplicate-request triggers, and invalid multiplayer method calls.
- Wrap OnlineBattleModal and GroupLobbyModal in ErrorBoundaries with Retry and Close.
- Before marking complete, verify:
  - GitHub Actions / Vite / TypeScript build passes with zero errors.
  - Top bar, pause menu, bottom nav, and all buttons work on mobile.
  - Online Friend Battle opens without black screen; room create, copy, join, emojis, and chat work.
  - 50-Player Arena supports up to 50 players, timer selection, and OK/Start button.
  - 10-minute and 20-minute timers apply to actual matches.
