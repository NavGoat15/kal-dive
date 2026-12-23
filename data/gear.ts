// All gear: names, prices, effects. Change numbers here to change the balance.
export const SLOTS = ['suit', 'breathing', 'mask', 'fins', 'light', 'weapon', 'buoyancy', 'bag', 'gloves', 'computer'] as const;
export type Slot = (typeof SLOTS)[number];
export type GearLevels = Record<Slot, number>; // 0 = empty slot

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
  effect: string;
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
    effect: 'Health', values: [100, 100, 140, 200, 280, 400, 560], unit: '',
  },
  breathing: {
    label: 'Breathing',
    names: ['Snorkel', 'Pony Bottle', 'Single Tank + Regulator', 'Twin Tanks', 'Trimix Tank Set', 'Closed-Circuit Rebreather'],
    prices: [18, 75, 300, 1125, 3900, 16500],
    effect: 'Air', values: [25, 35, 60, 100, 150, 210, 300], unit: ' s',
  },
  mask: {
    label: 'Mask',
    names: ['Foggy Goggles', 'Single-Lens Mask', 'Low-Volume Mask', 'Full-Face Mask', 'Heads-Up Display Mask', 'Abyss Vision Helmet'],
    prices: CHEAP, effect: 'Clear view', values: [0, 10, 20, 35, 50, 75, 100], unit: '%',
  },
  fins: {
    label: 'Fins',
    names: ['Water Shoes', 'Snorkel Fins', 'Paddle Fins + Booties', 'Split Fins', 'Carbon Freediving Fins', 'Diver Propulsion Jets'],
    prices: SHARED, effect: 'Swim speed', values: [100, 115, 130, 150, 170, 195, 225], unit: '%',
  },
  light: {
    label: 'Light',
    names: ['Glow Stick', 'Pocket Torch', 'Dive Light', 'Canister Light', 'Twin Video Lights', 'Artificial Sun'],
    prices: SHARED, effect: 'Light', values: [0, 1, 2, 3, 4, 5, 6], unit: '',
  },
  weapon: {
    label: 'Weapon',
    names: ['Dive Knife', 'Pole Spear', 'Band Speargun', 'Pneumatic Speargun', 'Shock Lance', 'Leviathan Harpoon'],
    prices: [15, 60, 240, 900, 3100, 13200], effect: 'Damage', values: [2, 8, 18, 40, 90, 200, 450], unit: '',
  },
  buoyancy: {
    label: 'Buoyancy',
    names: ['Weight Belt', 'Snorkel Vest', 'Jacket BCD', 'Back-Inflate BCD', 'Wing + Backplate', 'Auto-Balance Wing'],
    prices: SHARED, effect: 'Up/down speed', values: [0, 10, 20, 30, 45, 60, 80], unit: '%',
  },
  bag: {
    label: 'Bag',
    names: ['Mesh Bag', 'Catch Bag', 'Lift Bag', 'Salvage Crate', 'Cargo Sled', 'Cargo Drone'],
    prices: [10, 40, 160, 600, 2100, 8800], effect: 'Item spaces', values: [4, 8, 12, 16, 20, 25, 30], unit: '',
  },
  gloves: {
    label: 'Gloves',
    names: ['Garden Gloves', 'Neoprene Gloves', 'Kevlar Gloves', 'Dry Gloves', 'Armored Gauntlets', 'Titan Claws'],
    prices: CHEAP, effect: 'Sting protection', values: [0, 10, 20, 35, 50, 65, 80], unit: '%',
  },
  computer: {
    label: 'Computer',
    names: ['Depth Gauge', 'Compass Console', 'Wrist Computer', 'Sonar Computer', 'Treasure Scanner', 'Abyss AI'],
    prices: SHARED, effect: 'Computer', values: [0, 1, 2, 3, 4, 5, 6], unit: '',
  },
};

export const SUIT_SAFE_DEPTH = [10, 10, 30, 70, 200, 700, 2000]; // meters, by suit level
export const LIGHT_SIZE = ['Almost none', 'Tiny', 'Small', 'Medium', 'Large', 'Very large', 'Whole screen'];
export const COMPUTER_INFO = ['Rough depth only', 'Exact depth', 'Arrow to the way home', 'Warns when to turn back', 'Shows nearby creatures', 'Shows nearby loot', 'Shows rare loot and bosses'];

export function gearText(slot: Slot, level: number): string {
  if (slot === 'light') return LIGHT_SIZE[level];
  if (slot === 'computer') return COMPUTER_INFO[level];
  return `${GEAR[slot].values[level]}${GEAR[slot].unit}`;
}
