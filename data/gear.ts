// All gear: names, prices, effects. Change numbers here to change the balance.
export const SLOTS = ['suit', 'breathing', 'mask', 'fins', 'light', 'weapon', 'buoyancy', 'bag', 'gloves', 'computer'] as const;
export type Slot = (typeof SLOTS)[number];
/** Level worn in each slot, 0 = empty. Every level has two items; `alt` marks the slots where the second one is worn. */
export type GearLevels = Record<Slot, number> & { alt?: Partial<Record<Slot, boolean>> };
export interface GearPiece { slot: Slot; level: number; alt?: boolean }

export const RARITY = [
  { name: 'None', color: '#59656A' },
  { name: 'Basic', color: '#8A969A' },
  { name: 'Common', color: '#4F9A6E' },
  { name: 'Rare', color: '#4A86BC' },
  { name: 'Epic', color: '#8E68B4' },
  { name: 'Legendary', color: '#C9973A' },
  { name: 'Mythic', color: '#B8403E' },
  { name: 'Glacial', color: '#7CC4DC' },
  { name: 'Volcanic', color: '#E0965A' },
  { name: 'Abyssal', color: '#A98AE8' },
];

export const MAX_GEAR_LEVEL = 9;
export const SELL_BACK = 0.4;

interface GearSlot {
  label: string;
  names: string[]; // level 1..9: six for the first ocean, then one for each ocean
  prices: number[];
  values: number[]; // index 0 = empty slot, then level 1..9
  unit: string;
}

const SHARED = [12, 55, 170, 530, 1500, 5500, 44000, 160000, 550000];
const CHEAP = [8, 38, 120, 370, 1050, 3900, 31000, 110000, 380000];

export const GEAR: Record<Slot, GearSlot> = {
  suit: {
    label: 'Suit',
    names: ['Old Gray Swimsuit', 'Shorty Wetsuit', '7mm Full Wetsuit', 'Drysuit', 'Atmospheric Diving Suit', 'Leviathan Exosuit', 'Icebreaker Armor', 'Magma Shell', 'Armor of the Drowned'],
    prices: [0, 90, 350, 1100, 3200, 9000, 62000, 230000, 800000],
    values: [100, 100, 140, 200, 280, 400, 560, 760, 1000, 1350], unit: '',
  },
  breathing: {
    label: 'Breathing',
    names: ['Snorkel', 'Pony Bottle', 'Single Tank + Regulator', 'Twin Tanks', 'Trimix Tank Set', 'Closed-Circuit Rebreather', 'Coldwater Twin Set', 'Furnace Lung', 'Endless Breath'],
    prices: [18, 80, 250, 790, 2250, 8200, 65000, 240000, 820000],
    values: [25, 35, 60, 100, 150, 210, 300, 400, 510, 650], unit: ' s',
  },
  mask: {
    label: 'Mask',
    names: ['Foggy Goggles', 'Single-Lens Mask', 'Low-Volume Mask', 'Full-Face Mask', 'Heads-Up Display Mask', 'Abyss Vision Helmet', 'Whiteout Mask', 'Smoke Visor', 'Helm of the Blind King'],
    prices: CHEAP, values: [0, 10, 20, 35, 50, 75, 100, 130, 160, 200], unit: '%',
  },
  fins: {
    label: 'Fins',
    names: ['Water Shoes', 'Snorkel Fins', 'Paddle Fins + Booties', 'Split Fins', 'Carbon Freediving Fins', 'Diver Propulsion Jets', 'Glacier Blades', 'Ember Jets', 'Fins of the Hunter'],
    prices: SHARED, values: [100, 115, 130, 150, 170, 195, 225, 250, 265, 280], unit: '%',
  },
  light: {
    label: 'Light',
    names: ['Glow Stick', 'Pocket Torch', 'Dive Light', 'Canister Light', 'Twin Video Lights', 'Artificial Sun', 'Aurora Lamp', 'Magma Lantern', 'Dead Star'],
    prices: SHARED, values: [0, 10, 20, 35, 50, 75, 100, 130, 160, 190], unit: '%',
  },
  weapon: {
    label: 'Weapon',
    names: ['Dive Knife', 'Pole Spear', 'Band Speargun', 'Pneumatic Speargun', 'Shock Lance', 'Leviathan Harpoon', 'Ice Lance', 'Eruption Cannon', 'Kingslayer'],
    prices: [15, 65, 200, 620, 1800, 6600, 53000, 190000, 670000], values: [2, 8, 18, 40, 90, 200, 450, 1000, 2200, 5000], unit: '',
  },
  buoyancy: {
    label: 'Buoyancy',
    names: ['Weight Belt', 'Snorkel Vest', 'Jacket BCD', 'Back-Inflate BCD', 'Wing + Backplate', 'Auto-Balance Wing', 'Iceberg Rig', 'Steam Wing', 'Void Anchor'],
    prices: SHARED, values: [0, 10, 20, 30, 45, 60, 80, 100, 116, 132], unit: '%',
  },
  bag: {
    label: 'Bag',
    names: ['Mesh Bag', 'Catch Bag', 'Lift Bag', 'Salvage Crate', 'Cargo Sled', 'Cargo Drone', 'Sled Chest', 'Basalt Coffer', 'Royal Treasury'],
    prices: [10, 43, 135, 420, 1200, 4400, 36000, 130000, 450000], values: [4, 8, 12, 16, 20, 25, 30, 38, 44, 50], unit: '',
  },
  gloves: {
    label: 'Gloves',
    names: ['Garden Gloves', 'Neoprene Gloves', 'Kevlar Gloves', 'Dry Gloves', 'Armored Gauntlets', 'Titan Claws', 'Frostbite Gauntlets', 'Forge Hands', 'Hands of the King'],
    prices: CHEAP, values: [0, 10, 20, 35, 50, 65, 80, 89, 92, 95], unit: '%',
  },
  computer: {
    label: 'Computer',
    names: ['Depth Gauge', 'Compass Console', 'Wrist Computer', 'Sonar Computer', 'Treasure Scanner', 'Abyss AI', 'Polar Navigator', 'Seismic Console', 'Mind of the Deep'],
    prices: SHARED, values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], unit: '',
  },
};

export const COMPUTER_INFO = ['Rough depth only', 'Exact depth', 'Arrow to the way home', 'Warns when to turn back', 'Shows nearby creatures', 'Shows nearby loot', 'Shows rare loot and bosses', 'Shows submarine wrecks', 'Shows where the Hunter is', 'Shows everything from twice as far'];

// ---------- One box, one job ----------

/** What gear changes. Each kind of gear raises exactly one of these. */
export const STATS = {
  hp: { label: 'Health', base: 100, unit: '' },
  air: { label: 'Air', base: 25, unit: ' s' },
  view: { label: 'Clear sight', base: 0, unit: '%' },
  speed: { label: 'Swim speed', base: 100, unit: '%' },
  light: { label: 'Light', base: 0, unit: '%' },
  damage: { label: 'Damage', base: 2, unit: '' },
  lift: { label: 'Up and down', base: 0, unit: '%' },
  bag: { label: 'Bag space', base: 4, unit: '' },
  guard: { label: 'Protection', base: 0, unit: '%' },
  info: { label: 'Computer', base: 0, unit: '' },
} as const;
export type Stat = keyof typeof STATS;
export type Stats = Record<Stat, number>;

/** The one thing each kind of gear is for, in words a new player understands. */
export const JOB: Record<Slot, { stat: Stat; does: string; why: string }> = {
  suit: { stat: 'hp', does: 'Go deeper', why: 'Opens the next depth and gives more health.' },
  breathing: { stat: 'air', does: 'Stay down longer', why: 'More seconds of air on every dive.' },
  mask: { stat: 'view', does: 'See further', why: 'Pushes back the murky water around you.' },
  fins: { stat: 'speed', does: 'Swim faster', why: 'Get to loot, and away from danger, sooner.' },
  light: { stat: 'light', does: 'Light up the dark', why: 'Needed in caves and below 30 m.' },
  weapon: { stat: 'damage', does: 'Hit harder', why: 'Creatures go down in fewer hits.' },
  buoyancy: { stat: 'lift', does: 'Rise and sink faster', why: 'Quicker trips down and back up.' },
  bag: { stat: 'bag', does: 'Carry more', why: 'More loot from one dive means more coins.' },
  gloves: { stat: 'guard', does: 'Get hurt less', why: 'Softens stings, spikes and bites.' },
  computer: { stat: 'info', does: 'Find your way', why: 'Shows the way home, creatures and loot.' },
};

/** The second item of each level: more of the box's job, but it costs a little of something else. */
const SECOND: Record<Exclude<Slot, 'suit'>, { names: string[]; main: number[]; costs: Stat }> = {
  breathing: { names: ['Dented Air Can', 'Twin Bail-Out Tanks', 'Old Navy Tank', 'Triple Steel Tanks', 'Saturation Rig', 'Leviathan Lung', 'Iceberg Tanks', 'Bellows of the Forge', 'Breath of the Dead'], main: [42, 72, 120, 180, 250, 360, 470, 600, 770], costs: 'speed' },
  mask: { names: ['Brass Porthole', 'Caged Mask', 'Welder Mask', 'Iron Helmet', 'Hunter Visor', 'Eye of the Deep', 'Frozen Visor', 'Mask of Embers', 'Thousand Eyes'], main: [13, 25, 43, 60, 90, 120, 150, 185, 230], costs: 'air' },
  fins: { names: ['Salvaged Fins', 'Long Blades', 'Shark Fins', 'Twin Blades', 'Razor Fins', 'Turbine Boots', 'Narwhal Fins', 'Lava Runners', 'Leviathan Tail'], main: [123, 142, 165, 187, 215, 248, 262, 278, 295], costs: 'air' },
  light: { names: ['Signal Lantern', 'Chest Lamp', 'Shoulder Lamp', 'Ship Searchlight', 'Arc Lamp', 'Caged Star', 'Polar Beacon', 'Heart of the Forge', 'The Pale Lantern'], main: [13, 25, 43, 60, 90, 120, 150, 180, 220], costs: 'speed' },
  weapon: { names: ['Crowbar', 'Boarding Axe', 'Harpoon Rifle', 'Harpoon Cannon', 'Storm Glaive', 'Kraken Slayer', 'Glacier Splitter', 'Obsidian Greatblade', 'Godkiller'], main: [10, 23, 50, 112, 250, 560, 1250, 2750, 6200], costs: 'speed' },
  buoyancy: { names: ['Cork Harness', 'Ballast Rig', 'Barrel Vest', 'Pressure Frame', 'Twin Air Wings', 'Abyss Thrusters', 'Whale Harness', 'Eruption Pack', 'Wings of the Abyss'], main: [13, 25, 37, 55, 73, 96, 112, 128, 145], costs: 'speed' },
  bag: { names: ['Canvas Sack', 'Iron Basket', 'Net Drum', 'Smuggler Trunk', 'Winch Cage', 'Titan Vault', 'Whaler Chest', 'Iron Furnace', 'Tomb of Gold'], main: [9, 14, 19, 24, 29, 36, 42, 48, 55], costs: 'speed' },
  gloves: { names: ['Chain Gloves', 'Riveted Gauntlets', 'Sharkskin Gloves', 'Plate Gauntlets', 'Knight Gauntlets', 'Leviathan Fists', 'Glacier Fists', 'Magma Gauntlets', 'Grip of the Abyss'], main: [13, 25, 42, 58, 74, 88, 91, 94, 97], costs: 'lift' },
  // Computers of one level show the same; they differ in a small bonus
  computer: { names: ['Salvaged Dive Watch', 'Wrist Compass', 'Tide Clock', 'Sonar Bracer', 'Relic Finder', 'Oracle Core', 'Aurora Compass', 'Ember Dial', 'Crown Astrolabe'], main: [1, 2, 3, 4, 5, 6, 7, 8, 9], costs: 'air' },
};
const COST: Partial<Record<Stat, number[]>> = { speed: [5, 6, 7, 8, 9, 10, 11, 12, 13], air: [2, 4, 6, 9, 13, 18, 24, 30, 38], lift: [2, 3, 4, 6, 8, 10, 12, 14, 16] };
const SECOND_PRICE = 1.12;

export interface Item { name: string; price: number; stat: Stat; value: number; minus?: { stat: Stat; n: number }; plus?: { stat: Stat; n: number }; changes: Partial<Stats> }

/** One item. `changes` holds everything it does compared with an empty slot. */
export function itemOf({ slot, level, alt }: GearPiece): Item {
  const g = GEAR[slot], { stat } = JOB[slot], i = level - 1;
  const b = alt && slot !== 'suit' ? SECOND[slot] : undefined;
  const value = b ? b.main[i] : g.values[level];
  const item: Item = { name: b ? b.names[i] : g.names[i], price: b ? Math.round(g.prices[i] * SECOND_PRICE) : g.prices[i], stat, value, changes: { [stat]: value - g.values[0] } };
  if (slot === 'computer') {
    item.plus = b ? { stat: 'speed', n: [2, 3, 4, 5, 6, 8, 9, 10, 12][i] } : { stat: 'air', n: COST.air![i] };
    item.changes[item.plus.stat] = item.plus.n;
  } else if (b) {
    item.minus = { stat: b.costs, n: COST[b.costs]![i] };
    item.changes[b.costs] = -item.minus.n;
  }
  return item;
}

/** These suits also need the trophy of this zone's boss (0 = first zone). From 7 on it is the ruler of the ocean before. */
export const TROPHY_ZONE: Record<number, number> = { 4: 2, 5: 3, 6: 4, 7: 5, 8: 8, 9: 11 };

export const wornPiece = (gear: GearLevels, slot: Slot): GearPiece => ({ slot, level: gear[slot], alt: !!gear.alt?.[slot] });
export const samePiece = (a: GearPiece, b: GearPiece) => a.slot === b.slot && a.level === b.level && !a.alt === !b.alt;
export const wear = (gear: GearLevels, p: GearPiece): GearLevels => ({ ...gear, [p.slot]: p.level, alt: { ...gear.alt, [p.slot]: !!p.alt } });

/** Everything the worn gear adds up to. */
export function statsOf(gear: GearLevels): Stats {
  const sum = Object.fromEntries(Object.entries(STATS).map(([k, v]) => [k, v.base])) as Stats;
  for (const slot of SLOTS) {
    if (gear[slot] < 1) continue;
    for (const [k, n] of Object.entries(itemOf(wornPiece(gear, slot)).changes)) sum[k as Stat] += n;
  }
  return sum;
}

export const statText = (stat: Stat, n: number) => (stat === 'info' ? COMPUTER_INFO[n] : `${n}${STATS[stat].unit}`);
