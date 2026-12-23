// Loot by zone. Later zones are added here in later stages.
export const LOOT_RARITY = [
  { name: 'Common', chance: 0.6, color: '#2FB573' },
  { name: 'Rare', chance: 0.25, color: '#2F8BEA' },
  { name: 'Epic', chance: 0.1, color: '#9A57E0' },
  { name: 'Legendary', chance: 0.04, color: '#E8A71C' },
  { name: 'Mythic', chance: 0.01, color: '#E5383B' },
];

export interface LootItem { id: string; name: string; zone: number; rarity: number; value: number }

export const LOOT: LootItem[] = [
  { id: 'seashell', name: 'Seashell', zone: 0, rarity: 0, value: 3 },
  { id: 'seaglass', name: 'Sea glass', zone: 0, rarity: 0, value: 3 },
  { id: 'flipflop', name: 'Lost flip-flop', zone: 0, rarity: 0, value: 3 },
  { id: 'sunglasses', name: 'Lost sunglasses', zone: 0, rarity: 1, value: 5 },
  { id: 'toyduck', name: 'Rubber duck', zone: 0, rarity: 1, value: 5 },
  { id: 'silverring', name: 'Silver ring', zone: 0, rarity: 2, value: 10 },
  { id: 'silverspoon', name: 'Silver spoon', zone: 0, rarity: 2, value: 10 },
  { id: 'oldwatch', name: 'Old watch', zone: 0, rarity: 3, value: 20 },
  { id: 'goldnecklace', name: 'Gold necklace', zone: 0, rarity: 4, value: 50 },
];

export const LOOT_BY_ID: Record<string, LootItem> = Object.fromEntries(LOOT.map((l) => [l.id, l]));

// By zone: what one loose coin is worth, and the coins inside a chest.
export const COIN_VALUE = [1];
export const CHEST_COINS = [3];
