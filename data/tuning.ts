// Feel and difficulty numbers that are not tied to one item.
export const BASE_SPEED = 190; // world units per second with no fins
export const VIEW_HEIGHT = 640; // world units visible from the top to the bottom of the screen; the width follows the phone

export const SURFACE_REFILL = 0.25; // share of full air per second at the surface
export const SNORKEL_REFILL_BONUS = 2; // any breathing gear refills this many times faster
export const DROWN_DAMAGE = 0.1; // share of max health per second with no air
export const CHEST_SECONDS = 2;

export const LOOT_PER_ZONE = 38, LOOT_LATER = 48; // the zones of the later oceans are taller
export const COIN_GROUPS = 2; // in each zone, three coins each
export const CHESTS_PER_ZONE = 2;

export const PRESSURE = 0.02; // pressure: share of max health lost per second just below the safe depth...
export const PRESSURE_DEEP = 0.12; // ...and this much more one whole zone deeper
export const ENTER_SECONDS = 1; // beside an opening before you go in

export const GEAR_CHEST_CHANCE = 1 / 3; // chance that a dive has a blue chest
// What an average full dive earns in each zone. A blue chest pays this when no better gear is left to give.
export const ZONE_INCOME = [40, 110, 300, 800, 2000, 4000, 6500, 9000, 12500, 19000, 26000, 36000, 52000, 72000, 100000];

// Storm days: about one day in four the water is darker and creatures hit harder, but all loot is paid twice.
export const STORM_DAMAGE = 1.25, STORM_DARK = 0.2, STORM_FOES = 1.3;

// Lost divers: very rare, and the best paid thing in the game
export const LOST_CHANCE = 1 / 50, LOST_AFTER = 5; // for each dive, once the player has made some
export const LOST_PAY = 10; // average full dives of the zone where the diver was found
export const LOST_AIR = 1.25; // two divers on one tank
export const LOST_SECONDS = 1.5; // beside a lost diver before they follow you

// Treasure maps
export const MAP_PIECES = 4;
export const PIECE_CHANCE = 0.6; // chance that a dive has a torn piece, while no map is complete
export const DIG_SECONDS = 2.5, DIG_PAY = 2; // full dives of coins under the X

// The Hunter
export const HUNTER_CHANCE = 0.4, HUNTER_STORM = 0.65; // for each dive into deep water
export const HUNTER_BITE = 0.35; // share of full health, before gloves
