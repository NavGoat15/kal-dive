# Kal Dive: progress

Phone game that runs as a website: https://navgoat15.github.io/kal-dive/ (user's choice: added to the phone's home screen, NOT Expo Go). Built with Expo SDK 58, React Native for web, TypeScript, Skia. The full design is the user's original brief; stages below follow it.
The user is new to coding: explain in plain words, and finish work without checking in (their request on 2026-12-23).

## Done
- **Stage 1, playable core:** zone 1, joystick, air, health, loot, chests, coins, bag, surfacing, rescue (lose the whole bag since 2026-12-25), results, saving, 10 m checkpoint, Home, Market (sell + shop), Diver page, vibration and reset in Settings.

- **Added on request after stage 1:** menu order Diver, Quests, Home, Market, Map; red "!" on a menu item when there is something to do; diver creator on first start and from the face circle on Home (`data/looks.ts`, `art/face.ts`, `ui/LookEditor.tsx`); blue chests with gear to wear (`GEAR_CHEST_*` in `data/tuning.ts`).

- **Speed fix before stage 2:** the cause was Skia redrawing every shape each frame. Now Skia (or the browser) draws each piece once into images (`art/sprites.ts`) and a plain browser canvas moves them. 6x slowed processor: 16 to 60 fps. Show FPS switch in Settings.
- **Blue chest rules:** 1 dive in 3; gear always better than all owned (worn or spare), never above the zone's level; otherwise one full dive of coins (`ZONE_INCOME`).

## "Drowned Steel" update (replaces the cartoon style; the user was away, so these choices were made for them)
Safe point before it: git tag `backup-before-drowned-steel`.
- **Part 1, new look (live):** palette constants in `art/pen.ts`; realistic diver, faces, gear, loot, storm Home, murky zone 1. Rust orange only on the important button of a page. One-color icons, no page colors.
- Decisions: font Barlow Condensed (free license, files in `public/`, works offline). Zone 1 is "Storm Shallows" (was Sunny), zone 2 "Dead Reef". Some loot renamed to fit (duck -> Rusted compass, spoon -> Silver dagger, ...); ids and prices did not change, so saves are safe. Skin, hair and eye colors became natural tones with the same ids. The diver is about 20% bigger in the water and has a soft light behind them, so they stay visible in daylight. Water is dark but never black in zone 1.
- **Part 2, swimming (live):** `art/swim.ts` keeps the body's memory (`Motion`) and gives a `Pose`; `art/diver.ts` draws it. States: swim, glide, float, reach for items, hurt, low air. Left/right turns roll through the back view.
- Decisions: thumb response was made a little quicker (6 instead of 5) and letting go now glides about 3 times longer (1.9). With a lamp the front arm holds it ahead; with empty hands the arms pull. A diver holding both spear and lamp shows low air by gasping only.
- **Part 3, dive shop (live):** `ui/Shop.tsx` (crates, open box, item on the diver, hold to buy), `ui/sound.ts` (coins and thud made in code), items in `PAIRS` in `data/gear.ts`, second-item drawings in `SECOND` in `art/diver.ts`.
- How items are stored: `gear[slot]` is still the level; `gear.alt[slot]` means the second item of that level. Old saves have no `alt`, so all their gear became the first item. Always use `itemOf`, `statsOf`, `wear`, never `GEAR.values` directly.
- Decisions: gear of level N opens when the player owns the level N suit (the suit is the "deepest zone"); the next suit is always for sale. Only levels 1-2 can be bought, as before; levels 3-6 are dark shapes, and their second items get names, numbers and art together with their zones. Suits cannot be sold. "!" on Diver = new gear from a chest not looked at yet; "!" on Market = loot to sell, or a higher level you can pay for. Spare gear no longer causes "!".
- Side effects of gear now matter in a dive: `reach` (pick-up distance) and `hands` (chest speed) are new stats.
- Balance: 4.9 dives, 49 coins per dive (limits 3.75-6.25 and 30-50, both tested). Epic and Legendary loot became slightly rarer to pay for the bigger bags.
- A button whose text changes while a finger is on it must put that text in a `pointerEvents="none"` view, or the browser never reports the finger lifting.
- Old saves are tested by hand-made saves from both earlier versions.

## The whole game (user asked on 2026-12-23 to finish everything without checking in)
Safe point before it: git tag `backup-before-full-game`.
- **Wider sea and view (live):** `VIEW_WIDTH` 600 (was 400), sea 2000 wide at the top and 5000 at the bottom (`HALF` in `data/zones.ts`). Cliffs and rocks are a small set of pictures used again and again. Swimming is 190 instead of 150 units/s, so it feels the same on the wider screen.
- **Simpler shop (live):** each box does ONE job (`JOB` in `data/gear.ts`), one number per item. Item 1 of a level has no downside, item 2 is stronger but costs a little of one other thing. "Buy next" on top gives one suggestion (`nextBuy`). The old side effects (reach, chest speed) are gone.

- **Everything else (live):** all six zones to 2,000 m (`data/zones.ts`), 24 creatures with 6 bosses (`data/foes.ts`, `game/foes.ts`, `art/creatures.ts`), one cave maze per zone (`game/cave.ts`, `art/places.ts`), darkness and light, pressure below the suit's safe depth, supplies, gear levels 3-6 (`art/deepgear.ts`), 30 story + 24 side quests, daily missions, medals (`data/quests.ts`, `game/quests.ts`), levels and skills, collection book, suit colors, Map, offers and daily deal, sounds and music made in code (`ui/sound.ts`), opening, celebration screens and the ending (`ui/Celebrate.tsx`), left-handed and bigger text.
- Decisions: suits 4, 5 and 6 can only be bought after beating the boss of an earlier depth (`TROPHY_ZONE`). Quests from the first version start counting from now for old players, except dives, depth and coins. Income per zone is tested by `tests/balance.test.ts` (4 to 20 dives per zone). The guideline reel is bought once. A chosen offer price sells by chance during the next dive.
- The pictures of a dive are prepared on Home: fast behind the opening logo, then slowly. Pressing DIVE too early shows "Going down".
- `ui/gallery.ts` (test builds with `EXPO_PUBLIC_TEST=1` only) draws all art on sheets: `gallery.foes()`, `.gear(3)`, `.places()`, `.loot()`, `.divers(false)`.

## Speed rules (keep these in every stage)
- New art: add it to `makeCommon` (same in every dive) or `newView` (this dive only), never draw shapes with Skia per frame. Use `paint` for big simple pieces, `bake` for detailed ones.
- No full-screen live color fills (`fillRect`) and no CSS transition on the bars during a dive: each caused a freeze of 0.1 to 0.3 s. Anything new must also appear in `warmUp`.
- Text and bars change only through `shownNow` in `ui/DiveScreen.tsx`. Movement must use `dt` (`glide`, `step`).

- **Next suit bar on Home** (`nextSuit` in `game/save.ts`): the suit opens deeper water and its gear. The shop never says "level" (the user mixed it up with the diver level); it names the depth and the suit to buy.
- **Picture memory:** iPhones close the page when it holds too much. The first full version held 3.6 GB (rocks painted again at every warm-up step) and crashed on the user's iPhone. Measure total canvas width x height x 4 after Home has warmed up and during dives; 0.3 GB is known to work on their phone.

## Wide screen, tutorial and shop order (user asked on 2026-12-24)
Safe point before it: git tag `backup-before-landscape`.
- **The game is only played sideways** (user's wish). Upright, `#turn` in `public/index.html` covers everything; `ui/screen.ts` then keeps the last size and a dive pauses. There is no turned page any more.
- **Strip at the top on iPhone:** without `apple-mobile-web-app-status-bar-style: black-translucent` iOS keeps the height of the clock empty when sideways. iOS reads that line only when the icon is added, and a new icon has its own empty storage. So Settings has "Move my game" (`saveCode`) and the first screen "I already have a game" (`fromCode`).
- **Invisible dive (fixed):** turning the phone changed the picture size and freed the shared pictures while `common` still pointed at them. `getCommon` now forgets `common`, and `Atlas.alive` also notices pictures the phone threw away in the background.
- The view is `VIEW_HEIGHT` 640 units tall; its width follows the phone. The menu is a rail on the right (`RAIL`).
- Dive: joystick bottom left, attack bottom right, bars top left, settings (gear, also pauses) top right. "Joystick on the right" in Settings swaps the sides (still stored as `lefty`).
- **Tutorial** (`game/tutor.ts`, save field `tutor`): guided dive, sell, buy, last tips. Air waits and health stays during the lessons. It is forced (user's wish): `ui/Gate.tsx` swallows every press that is not on something with a `Glow`, so each lesson must make the right thing glow. No Skip for new players. Players who have dived before do not get it; Settings > How to play starts it again. `Glow name=...` marks what a lesson points at.
- **Clock and wifi:** iOS ignores the manifest's orientation and cannot hide the status bar for websites; it hides it itself when the phone lies sideways (rotation lock off).
- **Shop advice** (`shoppingList` in `game/save.ts`): up to three things the coins can pay for together, straight to the best affordable level; the next suit once bag, air, fins, weapon and light are up to date; a weapon a bit earlier when a boss blocks the next suit. With too few coins: what to save for.
- **Shop boxes** go from Basic at the top down to Mythic, locked ones as dark shapes. Supplies go from cheap to expensive. Quests name the gear to own instead of a level.

- **Start of a dive:** `GoingDown` covers the screen from the press until the dive clock runs, so the sea never stands still. The sound is prepared behind the opening screen (`prepareSound`), because that blocked the first dive for up to a second. The wait for calm frames must accept 30 per second (battery saving).
- **Ranks** (tab on Quests, `data/rivals.ts`): invented harbor divers sorted by deepest dive. Not real players.

## Four oceans, submarines, currents, storms, treasure maps, the Hunter (user asked on 2026-12-24)
Safe point before it: git tag `backup-before-oceans`. This section replaces older notes about depths, lamps and zone counts.
- **Oceans** (`OCEANS` in `data/zones.ts`): Storm Coast 1,000 m (zones 0-5), Frozen Sea 1,600 m (6-8), Burning Deep 2,600 m (9-11), Black Ocean 4,000 m (12-14). Beating the last boss of one conquers it and opens the next. Each has its own surface at 0 m, so `sail(ocean)` must run before `yAtDepth` and friends; tests too.
- **Difficulty:** simulated players need about 33 dives for the first ocean, then 23, 26 and 32 longer and harder ones. Suits 7, 8 and 9 belong to oceans 2, 3 and 4; prices and loot rise with them (`tests/balance.test.ts`).
- **Old saves** (`fromStored`): coins, gear, trophies and quests stay. Lamps moved to 350, 500 and 700 m, because the first ocean now ends at 1,000 m, and the record depth is moved in the same proportion.
- **Submarine:** one in each ocean (`sub` zone), two locked doors, keys always in reach (tested), one rare thing the first time.
- **Currents:** lanes that carry the diver, and some that push away from good loot. Always slow enough to swim out sideways.
- **Storm days:** about one day in four by date, after 5 dives. Darker, more creatures, loot is paid once extra on coming home.
- **Treasure maps:** four torn pieces make an X at a depth the suit can take. It stays until it is dug up.
- **The Hunter** (`game/hunter.ts`): deep water only. Warns first, cannot be hurt, loses a diver who stops beside a rock or enters a cave, always leaves, and one visit never kills a healthy diver.
- **Map page:** ocean tabs, one row per zone, everything about the picked zone on the right with its Dive button.
- Colors used by `glow()` must be in the `lights` list in `art/ocean.ts`; a missing one stops the drawing.

## Rescue and lost divers (user asked on 2026-12-25)
Safe point before it: git tag `backup-before-lost-divers`.
- **A rescue costs all loot** in the bag (also "Give up the dive"). Coins, gear from chests, map pieces and lamps are kept. The one rare thing of a submarine waits there again if it sank.
- **Lost divers:** 1 dive in 50, after 5 dives (`LOST_` numbers in `data/tuning.ts`). Orange arrow and blinking light, stay beside them 1.5 s, they follow in your track and air runs 1.25 times as fast. Bringing them home pays 10 average dives of that zone; a rescue pays nothing.
- The user does not want cards or bonuses to pick during a dive.

## Cave exit and page zoom (user reported on 2026-12-26)
- **Leaving a cave** puts the diver 130 above the opening (out of its reach), or beside it if a rock is in the way (`besideCave`). Someone who drifts back within 3 seconds must swim away once before it lets them in again.
- **The page can never zoom:** size rule and `touch-action` in `public/index.html`, pinch blocking and an automatic way back in `ui/screen.ts`. The iPhone's own Zoom (Accessibility, three fingers) cannot be blocked by a website.

## Lost bag (user asked on 2026-12-26)
Safe point before it: git tag `backup-before-lost-bag`.
- After a rescue (also "Give up the dive") the bag stays where the diver was, or at the opening of the cave. Save field `sunk`, one bag at a time.
- Only the next dive in the same ocean can fetch it; after that dive it is gone. Dives in other oceans and the tutorial do not count. Being rescued again with it sinks everything together at the new place.
- It is taken even when the bag is full. Orange arrow, blinking light, and a line on Home, Map and the results page.

## Not checked
- The four oceans, the Hunter and the treasure maps were only played by test programs, not by a person or on a real iPhone.
- Never tried on a real phone or by ear: sounds and music were only checked for errors.
- The balance numbers come from simulated players, not from people.

## Where things are
- `data/` all balance numbers. `game/dive.ts` dive rules, `game/save.ts` money and saving (both plain code, tested). `art/` all drawings. `ui/` pages.
- `npm test` runs the rules, cave, creature, quest and balance tests. `npm run check` finds type errors.
- **Publish:** `npm run build` makes the website in `docs/`, then commit and push `main`. GitHub Pages serves `docs/`. Never edit `docs/` by hand.
- Try it on the computer first: `npx expo start --web`. That mode has no offline support; the built site does (service worker made by `tools/build-web.mjs`).
- Image sets must be given back with `atlas.free()`, because phones do not free drawing memory quickly by themselves.
- Vibration works in Android browsers only; iPhone browsers do not allow it.
- `Kal Dive.bat` on the Desktop opens the website.
