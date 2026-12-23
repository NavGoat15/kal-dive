// Everything the player owns, and the rules for buying and selling. Pure functions: each returns a new save.
import { itemOf, MAX_GEAR_LEVEL, samePiece, SELL_BACK, SLOTS, wear, wornPiece, type GearLevels, type GearPiece, type Slot } from '../data/gear.ts';
import { LOOT_BY_ID } from '../data/loot.ts';
import type { Look } from '../data/looks.ts';
import { bagValue, type Dive } from './dive.ts';

export interface Spare extends GearPiece { fresh?: boolean } // fresh = from a chest, not looked at yet

export interface Save {
  look: Look | null; // null until the player has made a diver
  coins: number;
  gear: GearLevels;
  stash: Record<string, number>; // loot at home, waiting to be sold
  spares: Spare[]; // gear at home that is not worn. Nothing leaves this list unless the player wears or sells it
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
  const gear = { ...NEW_SAVE.gear, ...raw.gear };
  // Before the dive shop, a better spare could only come from a chest and always had a red "!"
  const spares = (raw.spares ?? []).map((g) => (gear.alt ? g : { ...g, fresh: g.level > gear[g.slot] }));
  return { ...NEW_SAVE, ...raw, gear: { ...gear, alt: gear.alt ?? {} }, spares };
}

const earn = (s: Save, n: number): Save => ({ ...s, coins: s.coins + n, totalCoins: s.totalCoins + n });

export function finishDive(s: Save, d: Dive): Save {
  const stash = { ...s.stash };
  for (const id of d.bag) stash[id] = (stash[id] ?? 0) + 1;
  return {
    ...earn(s, d.coins), stash, spares: [...s.spares, ...d.gearFound.map((g) => ({ ...g, fresh: true }))],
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

export const sparePrice = (g: GearPiece) => Math.floor(itemOf(g).price * SELL_BACK);
/** Suits stay: they are what opens the deeper zones. */
export const canSell = (g: GearPiece) => g.slot !== 'suit';

export function sellSpare(s: Save, index: number): Save {
  const g = s.spares[index];
  return g && canSell(g) ? { ...earn(s, sparePrice(g)), spares: s.spares.filter((_, i) => i !== index) } : s;
}

/** The best level owned in each slot, counting spare gear at home. */
export function ownedGear(s: Save): GearLevels {
  const best = { ...s.gear };
  for (const g of s.spares) best[g.slot] = Math.max(best[g.slot], g.level);
  return best;
}

export const owns = (s: Save, p: GearPiece) => samePiece(wornPiece(s.gear, p.slot), p) || s.spares.some((g) => samePiece(g, p));

/** The suit decides the deepest zone, and with it which gear the shop shows. The next suit is always for sale. */
export function isLocked(s: Save, p: GearPiece): boolean {
  const zone = ownedGear(s).suit;
  return p.level > MAX_GEAR_LEVEL || p.level > (p.slot === 'suit' ? zone + 1 : zone);
}

export const canBuy = (s: Save, p: GearPiece) => !isLocked(s, p) && !owns(s, p) && s.coins >= itemOf(p).price;

/** Puts `p` on. What was worn goes to the spares. */
function putOn(s: Save, { slot, level, alt }: GearPiece): Save {
  const old = wornPiece(s.gear, slot);
  return { ...s, gear: wear(s.gear, { slot, level, alt }), spares: old.level > 0 ? [...s.spares, old] : s.spares };
}

/** Pays for a new item and puts it on. */
export const buy = (s: Save, p: GearPiece): Save => (canBuy(s, p) ? putOn({ ...s, coins: s.coins - itemOf(p).price }, p) : s);

/** Wear any spare piece. */
export function equip(s: Save, index: number): Save {
  const g = s.spares[index];
  return g ? putOn({ ...s, spares: s.spares.filter((_, i) => i !== index) }, g) : s;
}

/** The player has looked at this slot, so its "!" can go. */
export const seen = (s: Save, slot: Slot): Save => (hasFresh(s, slot) ? { ...s, spares: s.spares.map((g) => (g.slot === slot ? { ...g, fresh: false } : g)) } : s);
export const hasFresh = (s: Save, slot: Slot) => s.spares.some((g) => g.slot === slot && g.fresh);

/** Is there something to do on each page? Decides where the "!" shows in the menu. */
export const toSell = (s: Save) => Object.keys(s.stash).length > 0;
/** Something of a higher level than all you own in this slot, and you can pay for it. */
export const toBuyIn = (s: Save, slot: Slot) => {
  const best = ownedGear(s)[slot];
  for (let level = best + 1; level <= MAX_GEAR_LEVEL; level++) if (canBuy(s, { slot, level }) || (slot !== 'suit' && canBuy(s, { slot, level, alt: true }))) return true;
  return false;
};
// What helps a diver most comes first
const ADVICE: Slot[] = ['bag', 'breathing', 'fins', 'weapon', 'light', 'mask', 'gloves', 'buoyancy', 'computer'];
/** The one thing the shop suggests: the most useful slot of the lowest level, and the next suit when all the rest is up to date. */
export function nextBuy(s: Save): GearPiece | undefined {
  const best = ownedGear(s);
  const list = ADVICE.map((slot) => ({ slot, level: best[slot] + 1 })).filter((p) => !isLocked(s, p)).sort((a, b) => a.level - b.level);
  const suit = { slot: 'suit' as const, level: best.suit + 1 };
  return list[0] ?? (isLocked(s, suit) ? undefined : suit);
}
export const toBuy = (s: Save) => SLOTS.some((slot) => toBuyIn(s, slot));
export const toEquip = (s: Save) => s.spares.some((g) => g.fresh);
