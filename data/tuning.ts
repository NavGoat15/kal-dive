// Feel and difficulty numbers that are not tied to one item.
export const BASE_SPEED = 150; // world units per second with no fins
export const WORLD_WIDTH = 1400;
export const VIEW_WIDTH = 400; // world units visible across the phone screen

export const SURFACE_REFILL = 0.25; // share of full air per second at the surface
export const SNORKEL_REFILL_BONUS = 2; // any breathing gear refills this many times faster
export const DROWN_DAMAGE = 0.1; // share of max health per second with no air
export const CHEST_SECONDS = 2;

export const LOOT_PER_DIVE = 26;
export const COINS_PER_DIVE = 3;
export const CHESTS_PER_DIVE = 2;

export const GEAR_CHEST_CHANCE = 1 / 3; // chance that a dive has a blue chest
// What an average full dive earns in each zone. A blue chest pays this when no better gear is left to give.
export const ZONE_INCOME = [40, 110, 300, 800, 2000, 4000];
