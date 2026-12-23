// Loot by zone. Later zones are added here in later stages.
export const LOOT_RARITY = [
  { name: 'Common', chance: 0.655, color: '#4F9A6E' },
  { name: 'Rare', chance: 0.23, color: '#4A86BC' },
  { name: 'Epic', chance: 0.08, color: '#8E68B4' },
  { name: 'Legendary', chance: 0.027, color: '#C9973A' },
  { name: 'Mythic', chance: 0.008, color: '#B8403E' },
];

// The ids are saved on the phone, so they keep their first names even when the item has changed.
export interface LootItem { id: string; name: string; zone: number; rarity: number; value: number }

export const LOOT: LootItem[] = [
  { id: 'seashell', name: 'Black shell', zone: 0, rarity: 0, value: 3 },
  { id: 'seaglass', name: 'Old bottle', zone: 0, rarity: 0, value: 3 },
  { id: 'flipflop', name: 'Rotten boot', zone: 0, rarity: 0, value: 3 },
  { id: 'sunglasses', name: 'Cracked glasses', zone: 0, rarity: 1, value: 5 },
  { id: 'toyduck', name: 'Rusted compass', zone: 0, rarity: 1, value: 5 },
  { id: 'silverring', name: 'Tarnished ring', zone: 0, rarity: 2, value: 10 },
  { id: 'silverspoon', name: 'Silver dagger', zone: 0, rarity: 2, value: 10 },
  { id: 'oldwatch', name: 'Drowned watch', zone: 0, rarity: 3, value: 20 },
  { id: 'goldnecklace', name: 'Gold amulet', zone: 0, rarity: 4, value: 50 },
];

export const LOOT_BY_ID: Record<string, LootItem> = Object.fromEntries(LOOT.map((l) => [l.id, l]));

// By zone: what one loose coin is worth, and the coins inside a chest.
export const COIN_VALUE = [1];
export const CHEST_COINS = [2];
