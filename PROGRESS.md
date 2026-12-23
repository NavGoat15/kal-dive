# Kal Dive: progress

Phone game that runs as a website: https://navgoat15.github.io/kal-dive/ (user's choice: added to the phone's home screen, NOT Expo Go). Built with Expo SDK 58, React Native for web, TypeScript, Skia. The full design is the user's original brief; stages below follow it.
The user is new to coding: explain in plain words, stop after each stage and wait for "continue".

## Done
- **Stage 1, playable core:** zone 1, joystick, air, health, loot, chests, coins, bag, surfacing, rescue (lose half the bag), results, saving, 10 m checkpoint, Home, Market (sell + Level 1-2 gear), Diver page, vibration and reset in Settings.

- **Added on request after stage 1:** menu order Diver, Quests, Home, Market, Map, each page with its own color (`PAGE` in `ui/kit.tsx`); red "!" on a menu item when there is something to do; diver creator on first start and from the face circle on Home (`data/looks.ts`, `art/face.ts`, `ui/LookEditor.tsx`); blue chests with gear to wear (`GEAR_CHEST_*` in `data/tuning.ts`).

## Next
- **Stage 2, danger:** weapons and attack button, zone 1-2 creatures, Giant King Crab and Titan Moray, zone 2 (raise `BUILT_ZONES`), pressure damage below the suit's safe depth, warning before diving from a too-deep checkpoint, supplies.
- Then stage 3 caves + Map, 4 quests + levels, 5 zones 3-4, 6 zones 5-6, 7 full app, 8 polish and full balance test.

## Left for later on purpose
- Weapon, gloves and light can be bought and worn, but do nothing until creatures and dark places exist. Suit health only matters for drowning so far.
- Computer level 3+ effects, gear level 3+ art, sound and mute (stage 8), left-handed controls (needs the attack button), suit colors and other cosmetics (stage 7).
- Quests will add about 20% income: check the zone 1 balance again in stage 4. Income is now about 48 per dive (target 40), dives about 5 (target 5).
- `BUILT_ZONES`, `COIN_VALUE`, `CHEST_COINS` and the loot zone in `game/dive.ts` assume zone 1 only; so does the home arrow in `ui/DiveScreen.tsx`.

- The "!" for Quests and Map is not wired yet: set it in `marks` in `App.tsx` when those pages are built.

## Where things are
- `data/` all balance numbers. `game/dive.ts` dive rules, `game/save.ts` money and saving (both plain code, tested). `art/` all drawings. `ui/` pages.
- `npm test` runs rules and the zone 1 balance test. `npm run check` finds type errors.
- **Publish:** `npm run build` makes the website in `docs/`, then commit and push `main`. GitHub Pages serves `docs/`. Never edit `docs/` by hand.
- Try it on the computer first: `npx expo start --web`. That mode has no offline support; the built site does (service worker made by `tools/build-web.mjs`).
- Drawings made every frame must be freed (`drawOnce`, `dispose`), because browsers do not free drawing memory by themselves.
- Vibration works in Android browsers only; iPhone browsers do not allow it.
- `Kal Dive.bat` on the Desktop opens the website.
