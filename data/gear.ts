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
    prices: SHARED, values: [0, 1, 2, 3, 4, 5, 6], unit: '',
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
export const LIGHT_SIZE = ['Almost none', 'Tiny', 'Small', 'Medium', 'Large', 'Very large', 'Whole screen'];
export const COMPUTER_INFO = ['Rough depth only', 'Exact depth', 'Arrow to the way home', 'Warns when to turn back', 'Shows nearby creatures', 'Shows nearby loot', 'Shows rare loot and bosses'];

// ---------- The two items of each level ----------

/** What gear changes. `reach` = how far things are picked up, `hands` = how fast chests open. */
export const STATS = {
  hp: { label: 'Health', base: 100, unit: '' },
  air: { label: 'Air', base: 25, unit: ' s' },
  speed: { label: 'Swim speed', base: 100, unit: '%' },
  lift: { label: 'Up/down speed', base: 0, unit: '%' },
  view: { label: 'Clear view', base: 0, unit: '%' },
  bag: { label: 'Item spaces', base: 4, unit: '' },
  hands: { label: 'Chest opening', base: 100, unit: '%' },
  reach: { label: 'Reach', base: 100, unit: '%' },
  damage: { label: 'Damage', base: 2, unit: '' },
  sting: { label: 'Sting protection', base: 0, unit: '%' },
  light: { label: 'Light', base: 0, unit: '' },
  info: { label: 'Computer', base: 0, unit: '' },
} as const;
export type Stat = keyof typeof STATS;
export type Stats = Record<Stat, number>;
const MAIN: Record<Slot, Stat> = { suit: 'hp', breathing: 'air', mask: 'view', fins: 'speed', light: 'light', weapon: 'damage', buoyancy: 'lift', bag: 'bag', gloves: 'sting', computer: 'info' };

/** Side effects of the first item (`a`), and the whole second item (`b`). `main` is the slot's own effect, like `values` above. */
interface Pair { a: Partial<Stats>; about: string; b: { name: string; price: number; main: number; mods: Partial<Stats>; about: string } }
const PAIRS: Record<Exclude<Slot, 'suit'>, Pair[]> = {
  breathing: [
    { a: { speed: 2, lift: -1 }, about: 'Light and simple. Little air.', b: { name: 'Dented Air Can', price: 20, main: 42, mods: { speed: -6 }, about: 'More air, but it drags.' } },
    { a: { reach: 3, lift: -2 }, about: 'One small steel tank. Easy to swim with.', b: { name: 'Twin Bail-Out Tanks', price: 82, main: 72, mods: { speed: -8, lift: -5 }, about: 'Long dives, slow and heavy.' } },
  ],
  mask: [
    { a: { speed: 2, reach: -4 }, about: 'Slim, fogged and cracked.', b: { name: 'Brass Porthole', price: 10, main: 18, mods: { speed: -4 }, about: 'Clear glass in a heavy frame.' } },
    { a: { air: 3, reach: -4 }, about: 'Small inside, so it saves breath.', b: { name: 'Caged Mask', price: 40, main: 28, mods: { hp: 10, speed: -5 }, about: 'Steel bars over thick glass.' } },
  ],
  fins: [
    { a: { hands: 10, lift: -1 }, about: 'Firm grip on the rocks.', b: { name: 'Salvaged Fins', price: 14, main: 123, mods: { air: -3 }, about: 'Faster, but tiring.' } },
    { a: { air: 3, lift: -2 }, about: 'Easy kicks that save breath.', b: { name: 'Long Blades', price: 56, main: 142, mods: { air: -6 }, about: 'Very fast. Burns your air.' } },
  ],
  light: [
    { a: { speed: 2, view: -2 }, about: 'Weighs nothing. Weak glow.', b: { name: 'Signal Lantern', price: 14, main: 1, mods: { view: 6, speed: -3 }, about: 'Cuts the murk, hangs heavy.' } },
    { a: { view: 5, hands: -10 }, about: 'Strong beam, but one hand is busy.', b: { name: 'Chest Lamp', price: 54, main: 2, mods: { hands: 20, speed: -4 }, about: 'Both hands stay free.' } },
  ],
  weapon: [
    { a: { speed: 2, lift: -1 }, about: 'A quick, light blade.', b: { name: 'Crowbar', price: 17, main: 6, mods: { hands: 35, speed: -4 }, about: 'Weak hit. Breaks chests open fast.' } },
    { a: { reach: 12, speed: -3 }, about: 'Long reach, steady thrust.', b: { name: 'Boarding Axe', price: 66, main: 23, mods: { hands: 25, speed: -7 }, about: 'Hits hard. Slows you down.' } },
  ],
  buoyancy: [
    { a: { hp: 5, speed: -2 }, about: 'Lead weights on thick leather.', b: { name: 'Cork Harness', price: 14, main: 17, mods: { speed: -5 }, about: 'Quick up and down, clumsy sideways.' } },
    { a: { air: 3, speed: -3 }, about: 'Patched vest with a sip of air inside.', b: { name: 'Ballast Rig', price: 56, main: 29, mods: { hp: 10, speed: -8 }, about: 'Steel frame. Drops like a stone.' } },
  ],
  bag: [
    { a: { reach: 5, lift: -1 }, about: 'An open net, quick to fill.', b: { name: 'Canvas Sack', price: 12, main: 9, mods: { speed: -5 }, about: 'Holds more, drags in the water.' } },
    { a: { reach: 5, lift: -2 }, about: 'Strong cloth with a wide mouth.', b: { name: 'Iron Basket', price: 46, main: 15, mods: { speed: -8 }, about: 'Carries a lot. Heavy when empty.' } },
  ],
  gloves: [
    { a: { hands: 10, reach: -3 }, about: 'Thin leather. Quick fingers.', b: { name: 'Chain Gloves', price: 10, main: 18, mods: { hands: -12 }, about: 'Steel rings. Safe but slow.' } },
    { a: { reach: 6, hands: -5 }, about: 'Good grip, some padding.', b: { name: 'Riveted Gauntlets', price: 40, main: 31, mods: { hp: 10, hands: -20 }, about: 'Armor for the hands.' } },
  ],
  computer: [
    { a: { view: 3, reach: -3 }, about: 'Shows your exact depth.', b: { name: 'Salvaged Dive Watch', price: 14, main: 1, mods: { air: 3, hands: -10 }, about: 'Shows depth and paces your breath.' } },
    { a: { view: 4, speed: -3 }, about: 'Points the way home.', b: { name: 'Wrist Compass', price: 54, main: 2, mods: { speed: 3, view: -4 }, about: 'Points the way home. Small and light.' } },
  ],
};

export interface Item { name: string; price: number; about: string; changes: Partial<Stats> }

/** One item. `changes` holds everything it does compared with an empty slot. */
export function itemOf({ slot, level, alt }: GearPiece): Item {
  const g = GEAR[slot], pair = slot === 'suit' ? undefined : PAIRS[slot][level - 1];
  const b = alt ? pair?.b : undefined;
  return {
    name: b?.name ?? g.names[level - 1], price: b?.price ?? g.prices[level - 1],
    about: b?.about ?? pair?.about ?? `Safe down to ${SUIT_SAFE_DEPTH[level]} m.`,
    changes: { ...(b ? b.mods : pair?.a), [MAIN[slot]]: (b?.main ?? g.values[level]) - g.values[0] },
  };
}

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

export function statText(stat: Stat, n: number): string {
  if (stat === 'light') return LIGHT_SIZE[n];
  if (stat === 'info') return COMPUTER_INFO[n];
  return `${n}${STATS[stat].unit}`;
}
