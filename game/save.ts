// Everything the player owns, and the rules for buying and selling. Pure functions: each returns a new save.
import { GEAR, MAX_GEAR_LEVEL, SELL_BACK, type GearLevels, type Slot } from '../data/gear.ts';
import { LOOT_BY_ID } from '../data/loot.ts';
import { bagValue, type Dive } from './dive.ts';

export interface Spare { slot: Slot; level: number }

export interface Save {
  coins: number;
  gear: GearLevels;
  stash: Record<string, number>; // loot at home, waiting to be sold
  spares: Spare[]; // old gear that can be sold back
  checkpoints: number[];
  startFrom: number; // 0 = surface
  found: string[];
  dives: number;
  deepest: number;
  bestDive: number;
  totalCoins: number;
  vibration: boolean;
}

export const NEW_SAVE: Save = {
  coins: 0,
  gear: { suit: 1, breathing: 0, mask: 0, fins: 0, light: 0, weapon: 0, buoyancy: 0, bag: 0, gloves: 0, computer: 0 },
  stash: {}, spares: [], checkpoints: [], startFrom: 0, found: [],
  dives: 0, deepest: 0, bestDive: 0, totalCoins: 0, vibration: true,
};

/** Fill in anything missing, so saves from older versions of the game keep working. */
export function fromStored(raw: Partial<Save>): Save {
  return { ...NEW_SAVE, ...raw, gear: { ...NEW_SAVE.gear, ...raw.gear } };
}

const earn = (s: Save, n: number): Save => ({ ...s, coins: s.coins + n, totalCoins: s.totalCoins + n });

export function finishDive(s: Save, d: Dive): Save {
  const stash = { ...s.stash };
  for (const id of d.bag) stash[id] = (stash[id] ?? 0) + 1;
  return {
    ...earn(s, d.coins), stash,
    checkpoints: d.unlocked, found: [...d.found], dives: s.dives + 1,
    deepest: Math.max(s.deepest, d.maxDepth), bestDive: Math.max(s.bestDive, bagValue(d.bag) + d.coins),
  };
}

export const stashValue = (s: Save) =>
  Object.entries(s.stash).reduce((sum, [id, n]) => sum + LOOT_BY_ID[id].value * n, 0);

export function sellOne(s: Save, id: string): Save {
  const have = s.stash[id] ?? 0;
  if (have < 1) return s;
  const stash = { ...s.stash, [id]: have - 1 };
  if (have === 1) delete stash[id];
  return { ...earn(s, LOOT_BY_ID[id].value), stash };
}

export const sellAll = (s: Save): Save => ({ ...earn(s, stashValue(s)), stash: {} });

export const sparePrice = (g: Spare) => Math.floor(GEAR[g.slot].prices[g.level - 1] * SELL_BACK);

export function sellSpare(s: Save, index: number): Save {
  const g = s.spares[index];
  return g ? { ...earn(s, sparePrice(g)), spares: s.spares.filter((_, i) => i !== index) } : s;
}

export const nextPrice = (s: Save, slot: Slot) => GEAR[slot].prices[s.gear[slot]]; // prices[0] is level 1

export function canBuy(s: Save, slot: Slot): boolean {
  return s.gear[slot] < MAX_GEAR_LEVEL && s.coins >= nextPrice(s, slot);
}

export function buy(s: Save, slot: Slot): Save {
  if (!canBuy(s, slot)) return s;
  const old = s.gear[slot];
  const keepOld = old > 0 && !(slot === 'suit' && old === 1); // the starting swimsuit is never for sale
  return {
    ...s,
    coins: s.coins - nextPrice(s, slot),
    gear: { ...s.gear, [slot]: old + 1 },
    spares: keepOld ? [...s.spares, { slot, level: old }] : s.spares,
  };
}
