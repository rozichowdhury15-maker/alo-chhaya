LIGHT & SHADOW – COMPLETE GAME BUG FIX, RESTORATION & VERIFICATION SPEC

I want you to carefully inspect, diagnose, and repair my existing LIGHT & SHADOW game without rewriting it from scratch.

CRITICAL PRESERVATION RULES (DO NOT BREAK ANY OF THESE):
- Do NOT rebuild the game from scratch.
- Do NOT remove, replace, rename, or damage any existing features, menus, settings, or screens.
- Keep the original UI design, colors, layout, animations, characters, maps, sound/settings controls, top header buttons, and bottom controls (movement, power, life, navigation) intact.
- Do NOT leave empty or blank spaces where buttons, icons, or sections previously existed.
- Do NOT use fake/mock multiplayer rooms or temporary demos in place of real multiplayer logic.
- Do NOT introduce new bugs or regressions while fixing existing ones.

TARGET FILES TO INSPECT FIRST:
- src/App.tsx
- src/components/OnlineBattleModal.tsx
- src/components/GroupLobbyModal.tsx
- src/game/multiplayer.ts
- All top-bar, HUD, modal, and bottom-control components

1. FIX ALL BUTTONS & TOP BAR / EMPTY SECTIONS
- Inspect every single button, icon, tab, and control across the entire game (home, top bar, settings, lobby, modals, and gameplay HUD).
- Restore any missing top-bar buttons, settings icons, or previously visible sections so no blank/empty areas remain.
- Fix unresponsive click/touch handlers, event propagation issues, z-index/overlay blockers, and broken navigation.
- Remove restrictive connection locks (such as permanently disabling buttons when status is not 'connected') while keeping proper duplicate-request guards.
- Ensure every button works reliably on both mobile touch screens and desktop.

2. FIX ONLINE FRIEND BATTLE (MULTIPLAYER)
- Completely inspect Online Friend Battle and fix crashes when opening the modal or creating a room.
- Fix room creation, joining an existing room via code or invite link, leaving a room, and player synchronization.
- Prevent duplicate players and freezing/black screens.
- Display clear error messages plus Retry/Close options instead of crashing.
- Keep profile editing, friend search/add/invite, room chat, lobby chat, and emoji reactions working smoothly.

3. FIX 50-PLAYER GROUP LOBBY / ARENA
- Fix the issue where only a small number of players (e.g., 5 players) can enter.
- Support up to 50 players in the Arena with accurate capacity validation, deduplication, live player count updates, and Start Arena/Match functionality.
- Keep the Arena stable when multiple players join or leave.

4. FIX MATCH TIMER SELECTION (10 & 20 MINUTES)
- Make 10-minute and 20-minute match timer selections actually update the real match duration, countdown, and player sync.
- Keep any existing match/series options intact if present, without confusing them with the active match timer.
- Never display a selected time as active unless the match duration has actually been updated.

5. EMOJI & CHAT CONTROLS
- Ensure emoji buttons and chat inputs work reliably in Online Friend Battle and lobby/room chat without blocking or crashing the UI.

6. CRASH PREVENTION & ERROR BOUNDARIES
- Fix JavaScript runtime errors, API/multiplayer errors, bad state updates, and race conditions.
- Wrap modals in proper Error Boundaries with Retry and Close buttons so a modal error never blanks out the full game screen.
- Guard against duplicate clicks on Create Room, Join, Start, and Save actions.

7. MANDATORY TESTING BEFORE COMPLETION
Verify and confirm every item below:
- Top bar buttons, settings, and all previously existing sections are restored and visible.
- Bottom controls (movement, power, life, navigation) and existing game modes still work with zero regressions.
- Every button responds on mobile and desktop.
- Online Friend Battle opens without black screen or crash.
- Creating a room and joining a room both work.
- 50-Player Arena supports up to 50 players with accurate count.
- 10-minute and 20-minute timers actually apply to matches.
- Emoji and chat controls work properly.
- Clear error messages appear instead of freezes.

FINAL INSTRUCTION:
First inspect the existing source code and identify the actual root causes. Apply targeted, surgical fixes while preserving 100% of the existing LIGHT & SHADOW game. Only mark the work complete after verifying all functionality.
