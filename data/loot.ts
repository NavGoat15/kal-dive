// Loot by zone.
export const LOOT_RARITY = [
  { name: 'Common', chance: 0.69, color: '#4F9A6E' },
  { name: 'Rare', chance: 0.23, color: '#4A86BC' },
  { name: 'Epic', chance: 0.063, color: '#8E68B4' },
  { name: 'Legendary', chance: 0.012, color: '#C9973A' },
  { name: 'Mythic', chance: 0.005, color: '#B8403E' },
];

// The ids are saved on the phone, so they keep their first names even when the item has changed.
export interface LootItem { id: string; name: string; zone: number; rarity: number; value: number; wreck?: boolean } // wreck = only lies in the captain's room of a submarine

/** The zones after the first ocean have one thing of each rarity. `value` is what the common one is worth. */
function later(zone: number, value: number, things: [id: string, name: string][]): LootItem[] {
  return things.map(([id, name], rarity) => ({ id, name, zone, rarity, value: Math.round(value * [1, 2, 4, 8, 20][rarity]) }));
}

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
  { id: 'conch', name: 'Drowned horn', zone: 1, rarity: 0, value: 5 },
  { id: 'coralstone', name: 'Blood coral', zone: 1, rarity: 1, value: 9 },
  { id: 'pearl', name: 'Pearl', zone: 1, rarity: 2, value: 18 },
  { id: 'camera', name: 'Antique camera', zone: 1, rarity: 3, value: 36 },
  { id: 'blackpearl', name: 'Black pearl', zone: 1, rarity: 4, value: 90 },
  { id: 'fishhook', name: 'Bone hook', zone: 1, rarity: 0, value: 5 },
  { id: 'claypot', name: 'Broken jar', zone: 1, rarity: 0, value: 5 },
  { id: 'spyglass', name: 'Old spyglass', zone: 1, rarity: 1, value: 9 },
  { id: 'brassbell', name: 'Brass bell', zone: 1, rarity: 2, value: 18 },
  { id: 'anchorbit', name: 'Rusty anchor piece', zone: 2, rarity: 0, value: 10 },
  { id: 'porthole', name: 'Brass porthole', zone: 2, rarity: 1, value: 19 },
  { id: 'silvercoins', name: 'Silver coins', zone: 2, rarity: 2, value: 38 },
  { id: 'captaincompass', name: 'Captain\'s compass', zone: 2, rarity: 3, value: 76 },
  { id: 'crown', name: 'Pirate crown', zone: 2, rarity: 4, value: 190 },
  { id: 'cannonball', name: 'Cannonball', zone: 2, rarity: 0, value: 10 },
  { id: 'shipnail', name: 'Bent ship nails', zone: 2, rarity: 0, value: 10 },
  { id: 'rumbottle', name: 'Sealed rum', zone: 2, rarity: 1, value: 19 },
  { id: 'flintlock', name: 'Flintlock pistol', zone: 2, rarity: 2, value: 38 },
  { id: 'sharktooth', name: 'Shark tooth', zone: 3, rarity: 0, value: 20 },
  { id: 'divinghelmet', name: 'Old diving helmet', zone: 3, rarity: 1, value: 40 },
  { id: 'goldbar', name: 'Gold bar', zone: 3, rarity: 2, value: 80 },
  { id: 'jeweldagger', name: 'Jeweled dagger', zone: 3, rarity: 3, value: 160 },
  { id: 'idol', name: 'Lost emerald idol', zone: 3, rarity: 4, value: 400 },
  { id: 'vertebra', name: 'Whale bone', zone: 3, rarity: 0, value: 20 },
  { id: 'blackcoral', name: 'Black coral', zone: 3, rarity: 0, value: 20 },
  { id: 'sextant', name: 'Drowned sextant', zone: 3, rarity: 1, value: 40 },
  { id: 'ruby', name: 'Raw ruby', zone: 3, rarity: 2, value: 80 },
  { id: 'glowshell', name: 'Glowing shell', zone: 4, rarity: 0, value: 40 },
  { id: 'meteorite', name: 'Meteorite chunk', zone: 4, rarity: 1, value: 80 },
  { id: 'subpart', name: 'Submarine part', zone: 4, rarity: 2, value: 160 },
  { id: 'tablet', name: 'Ancient tablet', zone: 4, rarity: 3, value: 320 },
  { id: 'relic', name: 'Sunken city relic', zone: 4, rarity: 4, value: 800 },
  { id: 'squidbeak', name: 'Squid beak', zone: 4, rarity: 0, value: 40 },
  { id: 'glassponge', name: 'Glass sponge', zone: 4, rarity: 0, value: 40 },
  { id: 'torpedo', name: 'Dead torpedo', zone: 4, rarity: 1, value: 80 },
  { id: 'crystalorb', name: 'Crystal orb', zone: 4, rarity: 2, value: 160 },
  { id: 'volcanic', name: 'Volcanic crystal', zone: 5, rarity: 0, value: 65 },
  { id: 'abysspearl', name: 'Abyss pearl', zone: 5, rarity: 1, value: 130 },
  { id: 'fossilskull', name: 'Fossil skull', zone: 5, rarity: 2, value: 265 },
  { id: 'machine', name: 'Unknown machine', zone: 5, rarity: 3, value: 530 },
  { id: 'heart', name: 'Heart of the Ocean Floor', zone: 5, rarity: 4, value: 1330 },
  { id: 'obsidian', name: 'Obsidian blade', zone: 5, rarity: 0, value: 65 },
  { id: 'anglerlight', name: 'Dead angler light', zone: 5, rarity: 0, value: 65 },
  { id: 'citymask', name: 'City guard\'s mask', zone: 5, rarity: 1, value: 130 },
  { id: 'kingseal', name: 'Seal of the last king', zone: 5, rarity: 2, value: 265 },
  ...later(6, 85, [['icetusk', 'Narwhal tusk'], ['iceaxe', 'Frozen ice axe'], ['icegem', 'Blue ice gem'], ['journal', 'Explorer\'s journal'], ['frostcrown', 'Crown of frost']]),
  ...later(7, 118, [['mammoth', 'Mammoth tooth'], ['sledbell', 'Sled bell'], ['iceidol', 'Ice idol'], ['northstar', 'North star stone'], ['whitepearl', 'White whale pearl']]),
  ...later(8, 163, [['frozenrose', 'Frozen sea rose'], ['runestone', 'Rune stone'], ['warhorn', 'Silver war horn'], ['giantring', 'Ring of a giant'], ['winterheart', 'Heart of winter']]),
  ...later(9, 215, [['ashglass', 'Ash glass'], ['meltedcoins', 'Melted coins'], ['fireopal', 'Fire opal'], ['bronzemask', 'Bronze war mask'], ['emberfeather', 'Ember feather']]),
  ...later(10, 295, [['sulfur', 'Sulfur crystal'], ['basaltknife', 'Basalt knife'], ['goldskull', 'Gilded skull'], ['hammer', 'Forge hammer'], ['sunstone', 'Sun stone']]),
  ...later(11, 408, [['magmapearl', 'Magma pearl'], ['burntscale', 'Burnt scale'], ['ironheart', 'Iron heart'], ['fireblade', 'Blade that never cooled'], ['calderaeye', 'Eye of the Caldera']]),
  ...later(12, 520, [['deadcoin', 'Dead man\'s coin'], ['coffinnail', 'Silver coffin nail'], ['boneflute', 'Bone flute'], ['ghostlamp', 'Ghost lamp'], ['blackcrown', 'Black crown']]),
  ...later(13, 720, [['voidshard', 'Void shard'], ['stoneeye', 'Stone eye'], ['kinghand', 'Gauntlet of a king'], ['whisperbox', 'Whisper box'], ['starmap', 'Drowned star map']]),
  ...later(14, 1000, [['throneshard', 'Throne shard'], ['godtooth', 'Tooth of the old god'], ['scepter', 'Sunken scepter'], ['deepbook', 'Book of the Deep'], ['lastlight', 'The last light']]),
  // One in each submarine
  { id: 'blackbox', name: 'Captain\'s black box', zone: 3, rarity: 4, value: 900, wreck: true },
  { id: 'icecore', name: 'Frozen reactor core', zone: 7, rarity: 4, value: 14000, wreck: true },
  { id: 'codemachine', name: 'Burnt code machine', zone: 10, rarity: 4, value: 38000, wreck: true },
  { id: 'lastsignal', name: 'The last signal', zone: 13, rarity: 4, value: 100000, wreck: true },
];

export const LOOT_BY_ID: Record<string, LootItem> = Object.fromEntries(LOOT.map((l) => [l.id, l]));

// By zone: what one loose coin is worth, and the coins inside a chest.
export const COIN_VALUE = [1, 3, 7, 18, 45, 90, 140, 200, 280, 420, 580, 800, 1150, 1600, 2200];
export const CHEST_COINS = [2, 6, 15, 40, 100, 200, 320, 450, 620, 950, 1300, 1800, 2600, 3600, 5000];
