// Everything the player owns, and the rules for buying and selling. Pure functions: each returns a new save.
import { GEAR, MAX_GEAR_LEVEL, SELL_BACK, SLOTS, type GearLevels, type Slot } from '../data/gear.ts';
import { LOOT_BY_ID } from '../data/loot.ts';
import type { Look } from '../data/looks.ts';
import { bagValue, type Dive, type GearPiece } from './dive.ts';

export interface Save {
  look: Look | null; // null until the player has made a diver
  coins: number;
  gear: GearLevels;
  stash: Record<string, number>; // loot at home, waiting to be sold
  spares: GearPiece[]; // gear at home that is not worn: old pieces, and pieces found in chests
  checkpoints: number[];
  startFrom: number; // 0 = surface
  found: string[];
  dives: number;
  deepest: number;
  bestDive: number;
  totalCoins: number;
  vibration: boolean;
  showFps: boolean;
}

export const NEW_SAVE: Save = {
  look: null,
  coins: 0,
  gear: { suit: 1, breathing: 0, mask: 0, fins: 0, light: 0, weapon: 0, buoyancy: 0, bag: 0, gloves: 0, computer: 0 },
  stash: {}, spares: [], checkpoints: [], startFrom: 0, found: [],
  dives: 0, deepest: 0, bestDive: 0, totalCoins: 0, vibration: true, showFps: false,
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
    ...earn(s, d.coins), stash, spares: [...s.spares, ...d.gearFound],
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

export const sparePrice = (g: GearPiece) => Math.floor(GEAR[g.slot].prices[g.level - 1] * SELL_BACK);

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

/** The best level owned in each slot, counting spare gear at home. */
export function ownedGear(s: Save): GearLevels {
  const best = { ...s.gear };
  for (const g of s.spares) best[g.slot] = Math.max(best[g.slot], g.level);
  return best;
}

/** Position in `spares` of the best piece that is better than what the player wears in this slot, or -1. */
export function betterSpare(s: Save, slot: Slot): number {
  let best = -1;
  s.spares.forEach((g, i) => { if (g.slot === slot && g.level > (best < 0 ? s.gear[slot] : s.spares[best].level)) best = i; });
  return best;
}

/** Wear a better piece. The old one becomes a spare that can be sold. */
export function equip(s: Save, index: number): Save {
  const g = s.spares[index];
  if (!g || g.level <= s.gear[g.slot]) return s;
  const spares = s.spares.filter((_, i) => i !== index);
  if (s.gear[g.slot] > 0) spares.push({ slot: g.slot, level: s.gear[g.slot] });
  return { ...s, gear: { ...s.gear, [g.slot]: g.level }, spares };
}

/** Is there something to do on each page? Decides where the "!" shows in the menu. */
export const toSell = (s: Save) => Object.keys(s.stash).length > 0 || s.spares.some((g) => g.level <= s.gear[g.slot]);
export const toBuy = (s: Save) => SLOTS.some((slot) => canBuy(s, slot));
export const toEquip = (s: Save) => SLOTS.some((slot) => betterSpare(s, slot) >= 0);
