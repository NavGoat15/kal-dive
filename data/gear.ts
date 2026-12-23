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
];

// Highest gear level the market sells in this version of the game.
export const MAX_GEAR_LEVEL = 2;
export const SELL_BACK = 0.4;

interface GearSlot {
  label: string;
  names: string[]; // level 1..6
  prices: number[]; // level 1..6
  values: number[]; // index 0 = empty slot, then level 1..6
  unit: string;
}

const SHARED = [12, 50, 200, 750, 2600, 11000];
const CHEAP = [8, 35, 140, 525, 1800, 7700];

export const GEAR: Record<Slot, GearSlot> = {
  suit: {
    label: 'Suit',
    names: ['Old Gray Swimsuit', 'Shorty Wetsuit', '7mm Full Wetsuit', 'Drysuit', 'Atmospheric Diving Suit', 'Leviathan Exosuit'],
    prices: [0, 100, 400, 1500, 5200, 22000],
    values: [100, 100, 140, 200, 280, 400, 560], unit: '',
  },
  breathing: {
    label: 'Breathing',
    names: ['Snorkel', 'Pony Bottle', 'Single Tank + Regulator', 'Twin Tanks', 'Trimix Tank Set', 'Closed-Circuit Rebreather'],
    prices: [18, 75, 300, 1125, 3900, 16500],
    values: [25, 35, 60, 100, 150, 210, 300], unit: ' s',
  },
  mask: {
    label: 'Mask',
    names: ['Foggy Goggles', 'Single-Lens Mask', 'Low-Volume Mask', 'Full-Face Mask', 'Heads-Up Display Mask', 'Abyss Vision Helmet'],
    prices: CHEAP, values: [0, 10, 20, 35, 50, 75, 100], unit: '%',
  },
  fins: {
    label: 'Fins',
    names: ['Water Shoes', 'Snorkel Fins', 'Paddle Fins + Booties', 'Split Fins', 'Carbon Freediving Fins', 'Diver Propulsion Jets'],
    prices: SHARED, values: [100, 115, 130, 150, 170, 195, 225], unit: '%',
  },
  light: {
    label: 'Light',
    names: ['Glow Stick', 'Pocket Torch', 'Dive Light', 'Canister Light', 'Twin Video Lights', 'Artificial Sun'],
    prices: SHARED, values: [0, 10, 20, 35, 50, 75, 100], unit: '%',
  },
  weapon: {
    label: 'Weapon',
    names: ['Dive Knife', 'Pole Spear', 'Band Speargun', 'Pneumatic Speargun', 'Shock Lance', 'Leviathan Harpoon'],
    prices: [15, 60, 240, 900, 3100, 13200], values: [2, 8, 18, 40, 90, 200, 450], unit: '',
  },
  buoyancy: {
    label: 'Buoyancy',
    names: ['Weight Belt', 'Snorkel Vest', 'Jacket BCD', 'Back-Inflate BCD', 'Wing + Backplate', 'Auto-Balance Wing'],
    prices: SHARED, values: [0, 10, 20, 30, 45, 60, 80], unit: '%',
  },
  bag: {
    label: 'Bag',
    names: ['Mesh Bag', 'Catch Bag', 'Lift Bag', 'Salvage Crate', 'Cargo Sled', 'Cargo Drone'],
    prices: [10, 40, 160, 600, 2100, 8800], values: [4, 8, 12, 16, 20, 25, 30], unit: '',
  },
  gloves: {
    label: 'Gloves',
    names: ['Garden Gloves', 'Neoprene Gloves', 'Kevlar Gloves', 'Dry Gloves', 'Armored Gauntlets', 'Titan Claws'],
    prices: CHEAP, values: [0, 10, 20, 35, 50, 65, 80], unit: '%',
  },
  computer: {
    label: 'Computer',
    names: ['Depth Gauge', 'Compass Console', 'Wrist Computer', 'Sonar Computer', 'Treasure Scanner', 'Abyss AI'],
    prices: SHARED, values: [0, 1, 2, 3, 4, 5, 6], unit: '',
  },
};

export const SUIT_SAFE_DEPTH = [10, 10, 30, 70, 200, 700, 2000]; // meters, by suit level
export const COMPUTER_INFO = ['Rough depth only', 'Exact depth', 'Arrow to the way home', 'Warns when to turn back', 'Shows nearby creatures', 'Shows nearby loot', 'Shows rare loot and bosses'];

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
  breathing: { names: ['Dented Air Can', 'Twin Bail-Out Tanks', 'Old Navy Tank', 'Triple Steel Tanks', 'Saturation Rig', 'Leviathan Lung'], main: [42, 72, 120, 180, 250, 360], costs: 'speed' },
  mask: { names: ['Brass Porthole', 'Caged Mask', 'Welder Mask', 'Iron Helmet', 'Hunter Visor', 'Eye of the Deep'], main: [13, 25, 43, 60, 90, 120], costs: 'air' },
  fins: { names: ['Salvaged Fins', 'Long Blades', 'Shark Fins', 'Twin Blades', 'Razor Fins', 'Turbine Boots'], main: [123, 142, 165, 187, 215, 248], costs: 'air' },
  light: { names: ['Signal Lantern', 'Chest Lamp', 'Shoulder Lamp', 'Ship Searchlight', 'Arc Lamp', 'Caged Star'], main: [13, 25, 43, 60, 90, 120], costs: 'speed' },
  weapon: { names: ['Crowbar', 'Boarding Axe', 'Harpoon Rifle', 'Harpoon Cannon', 'Storm Glaive', 'Kraken Slayer'], main: [10, 23, 50, 112, 250, 560], costs: 'speed' },
  buoyancy: { names: ['Cork Harness', 'Ballast Rig', 'Barrel Vest', 'Pressure Frame', 'Twin Air Wings', 'Abyss Thrusters'], main: [13, 25, 37, 55, 73, 96], costs: 'speed' },
  bag: { names: ['Canvas Sack', 'Iron Basket', 'Net Drum', 'Smuggler Trunk', 'Winch Cage', 'Titan Vault'], main: [9, 14, 19, 24, 29, 36], costs: 'speed' },
  gloves: { names: ['Chain Gloves', 'Riveted Gauntlets', 'Sharkskin Gloves', 'Plate Gauntlets', 'Knight Gauntlets', 'Leviathan Fists'], main: [13, 25, 42, 58, 74, 88], costs: 'lift' },
  // Computers of one level show the same; they differ in a small bonus
  computer: { names: ['Salvaged Dive Watch', 'Wrist Compass', 'Tide Clock', 'Sonar Bracer', 'Relic Finder', 'Oracle Core'], main: [1, 2, 3, 4, 5, 6], costs: 'air' },
};
const COST: Partial<Record<Stat, number[]>> = { speed: [5, 6, 7, 8, 9, 10], air: [2, 4, 6, 9, 13, 18], lift: [2, 3, 4, 6, 8, 10] };
const SECOND_PRICE = 1.12;

export interface Item { name: string; price: number; stat: Stat; value: number; minus?: { stat: Stat; n: number }; plus?: { stat: Stat; n: number }; changes: Partial<Stats> }

/** One item. `changes` holds everything it does compared with an empty slot. */
export function itemOf({ slot, level, alt }: GearPiece): Item {
  const g = GEAR[slot], { stat } = JOB[slot], i = level - 1;
  const b = alt && slot !== 'suit' ? SECOND[slot] : undefined;
  const value = b ? b.main[i] : g.values[level];
  const item: Item = { name: b ? b.names[i] : g.names[i], price: b ? Math.round(g.prices[i] * SECOND_PRICE) : g.prices[i], stat, value, changes: { [stat]: value - g.values[0] } };
  if (slot === 'computer') {
    item.plus = b ? { stat: 'speed', n: [2, 3, 4, 5, 6, 8][i] } : { stat: 'air', n: COST.air![i] };
    item.changes[item.plus.stat] = item.plus.n;
  } else if (b) {
    item.minus = { stat: b.costs, n: COST[b.costs]![i] };
    item.changes[b.costs] = -item.minus.n;
  }
  return item;
}

/** Suits of level 4, 5 and 6 also need the trophy of this zone's boss (0 = first zone). */
export const TROPHY_ZONE: Record<number, number> = { 4: 2, 5: 3, 6: 4 };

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
