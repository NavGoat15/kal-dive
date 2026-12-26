// Everything the player owns, and the rules for buying and selling. Pure functions: each returns a new save.
import { itemOf, MAX_GEAR_LEVEL, samePiece, SELL_BACK, SLOTS, TROPHY_ZONE, wear, wornPiece, type GearLevels, type GearPiece, type Slot } from '../data/gear.ts';
import { LOOT_BY_ID } from '../data/loot.ts';
import type { Look } from '../data/looks.ts';
import type { Skill } from '../data/quests.ts';
import { REEL_PRICE, supplyPrice, type Supply } from '../data/supplies.ts';
import { LOST_PAY, MAP_PIECES, ZONE_INCOME } from '../data/tuning.ts';
import { isFirst, OCEANS, ZONES } from '../data/zones.ts';
import { bagValue, type Dive } from './dive.ts';
import type { Tutor } from './tutor.ts';

export interface Spare extends GearPiece { fresh?: boolean } // fresh = from a chest, not looked at yet

/** What the player has done in one ocean. `startFrom` 0 = the surface. */
export interface Sea { deepest: number; checkpoints: number[]; startFrom: number }
/** An X on the map. `side` = left or right of the rope. */
export interface Spot { ocean: number; depth: number; side: 1 | -1 }
/** The bag of a diver who had to be rescued. Only the next dive in that ocean can bring it back. */
export interface Sunk { ocean: number; x: number; y: number; depth: number; ids: string[] }

export interface Save {
  look: Look | null; // null until the player has made a diver
  coins: number;
  gear: GearLevels;
  stash: Record<string, number>; // loot at home, waiting to be sold
  spares: Spare[]; // gear at home that is not worn. Nothing leaves this list unless the player wears or sells it
  ocean: number; seas: Sea[]; // where the boat is, and one entry for each ocean
  pieces: number; spot: Spot | null; // torn pieces of a treasure map, and the X once it is complete
  sunk: Sunk | null;
  found: string[];
  dives: number;
  deepest: number; // in any ocean
  bestDive: number;
  totalCoins: number;
  vibration: boolean;
  showFps: boolean;
  sound: boolean; music: boolean;
  lefty: boolean; // attack button on the left
  bigText: boolean;
  trophies: number[]; // zones of beaten bosses
  supplies: Partial<Record<Supply, number>>; kit: Supply | null; // kit = the one taken on a dive
  reel: boolean; // guideline for caves
  tally: Record<string, number>; // everything ever done, for quests
  xp: number; skills: Partial<Record<Skill, number>>;
  claimed: string[]; // rewards already taken
  daily: { day: string; ids: string[]; base: Record<string, number>; got: string[] } | null;
  listings: { id: string; percent: number }[]; news: { id: string; coins: number }[]; // for sale, and sold during the last dive
  dealDay: string; // the last day the daily deal was bought
  tutor: Tutor; // how far the tutorial is
}

export const NEW_SAVE: Save = {
  look: null,
  coins: 0,
  gear: { suit: 1, breathing: 0, mask: 0, fins: 0, light: 0, weapon: 0, buoyancy: 0, bag: 0, gloves: 0, computer: 0 },
  stash: {}, spares: [], ocean: 0, seas: OCEANS.map(() => ({ deepest: 0, checkpoints: [], startFrom: 0 })), pieces: 0, spot: null, sunk: null, found: [],
  dives: 0, deepest: 0, bestDive: 0, totalCoins: 0, vibration: true, showFps: false,
  sound: true, music: true, lefty: false, bigText: false, trophies: [], supplies: {}, kit: null, reel: false, tally: {}, xp: 0, skills: {}, claimed: [], daily: null,
  listings: [], news: [], dealDay: '', tutor: 'dive',
};

/** Fill in anything missing, so saves from older versions of the game keep working. */
/** The whole game as text, to carry it to another icon or phone. */
export const saveCode = (s: Save) => `KALDIVE${btoa(encodeURIComponent(JSON.stringify(s)))}`;
export function fromCode(text: string): Save | null {
  try {
    const raw = JSON.parse(decodeURIComponent(atob(/KALDIVE([\w+/=]+)/.exec(text.replace(/\s/g, ''))![1])));
    return raw.look && raw.gear && Number.isFinite(raw.coins) ? fromStored(raw) : null;
  } catch { return null; }
}
/** The first ocean used to be 2000 m deep. The places are the same, only their meters changed. */
const oldMeters = (m: number) => (m <= 200 ? m : m <= 700 ? 200 + (m - 200) * 0.6 : 500 + ((m - 700) * 500) / 1300);
const OLD_LAMPS: Record<number, number> = { 400: 350, 700: 500, 1200: 700 };
const lampNow = (m: number) => OLD_LAMPS[m] ?? m;
type OldSave = Partial<Save> & { checkpoints?: number[]; startFrom?: number };
export function fromStored({ checkpoints = [], startFrom = 0, ...raw }: OldSave): Save {
  const deepest = raw.seas ? raw.deepest ?? 0 : oldMeters(raw.deepest ?? 0);
  const seas = NEW_SAVE.seas.map((sea, i) => raw.seas?.[i] ?? (i ? sea : { deepest, checkpoints: checkpoints.map(lampNow), startFrom: lampNow(startFrom) }));
  const gear = { ...NEW_SAVE.gear, ...raw.gear };
  // Before the dive shop, a better spare could only come from a chest and always had a red "!"
  const spares = (raw.spares ?? []).map((g) => (gear.alt ? g : { ...g, fresh: g.level > gear[g.slot] }));
  // Whoever has dived before already knows the game; Settings can start the tutorial again
  return { ...NEW_SAVE, tutor: raw.dives ? 'done' : 'dive', ...raw, deepest, seas, gear: { ...gear, alt: gear.alt ?? {} }, spares };
}

export const conquered = (s: Save, ocean: number) => s.trophies.includes(OCEANS[ocean].last);
/** Beating the ruler of one ocean opens the way to the next. */
export const oceanOpen = (s: Save, ocean: number) => ocean === 0 || conquered(s, ocean - 1);
/** The best suit the player owns is safe there. */
export const zoneOpen = (s: Save, zone: number) => ZONES[zone].suit <= ownedGear(s).suit && oceanOpen(s, ZONES[zone].ocean);
/** The deepest zone of all oceans the player can visit. */
export const deepZone = (s: Save) => ZONES.reduce((best, _, z) => (zoneOpen(s, z) ? z : best), 0);
/** Changes what is known about the ocean the boat is in. */
export const atSea = (s: Save, part: Partial<Sea>): Save => ({ ...s, seas: s.seas.map((sea, i) => (i === s.ocean ? { ...sea, ...part } : sea)) });

export const earn = (s: Save, n: number): Save => ({ ...s, coins: s.coins + n, totalCoins: s.totalCoins + n });

const plus = (a: Record<string, number>, b: Record<string, number>) => { const out = { ...a }; for (const [k, n] of Object.entries(b)) out[k] = (out[k] ?? 0) + n; return out; };

/** Experience from one dive: loot, creatures, finds, bosses and new depth. */
export function diveXp(s: Save, d: Dive): number {
  let xp = 0;
  const sea = s.seas[d.ocean];
  for (const id of d.bag) xp += 2 * (LOOT_BY_ID[id].zone + 1);
  xp += (d.tally.kill ?? 0) * 5 * (Math.max(0, d.zone) + 1) + d.trophies.reduce((a, z) => a + 150 * (z + 1), 0);
  for (const id of d.newFinds) xp += 15 * (LOOT_BY_ID[id].zone + 1);
  xp += 40 * (d.unlocked.length - sea.checkpoints.length) + (d.tally.treasure ?? 0) * 40 + (d.tally.escaped ?? 0) * 60;
  return xp + (d.maxDepth > sea.deepest ? Math.round(Math.sqrt(d.maxDepth - sea.deepest) * 6) : 0);
}

/** A higher price is a smaller chance that somebody buys it while you dive. */
export const saleChance = (percent: number) => 0.95 - ((percent - 100) / 50) * 0.7;
export const listPrice = (id: string, percent: number) => Math.round((LOOT_BY_ID[id].value * percent) / 100);

/** On a storm day everything that comes home is paid once more, right away. */
export const stormPay = (d: Dive) => (d.storm ? bagValue(d.bag) : 0);

/** Bringing a lost diver home alive. Nothing when you were rescued yourself. */
export const lostPay = (d: Dive) => (d.guest && d.over === 'home' ? ZONE_INCOME[d.guest.zone] * LOST_PAY : 0);

/** Four pieces make a map: an X somewhere in the deepest water the diver can visit in this ocean. */
function readMap(s: Save, pieces: number, ocean: number, rng: () => number): Pick<Save, 'pieces' | 'spot'> {
  if (s.spot || pieces < MAP_PIECES) return { pieces, spot: s.spot };
  let zone = OCEANS[ocean].first;
  while (zone < OCEANS[ocean].last && zoneOpen(s, zone + 1)) zone++;
  const { from, to } = ZONES[zone], low = isFirst(zone) ? 0.4 : 0.15; // never right at the surface
  return { pieces: 0, spot: { ocean, depth: Math.max(4, Math.round(from + (to - from) * (low + rng() * (0.85 - low)))), side: rng() < 0.5 ? -1 : 1 } };
}

export function finishDive(s: Save, d: Dive, rng: () => number = Math.random): Save {
  const stash = { ...s.stash };
  for (const id of d.bag) stash[id] = (stash[id] ?? 0) + 1;
  const did: Record<string, number> = { ...d.tally, meters: Math.round(d.maxDepth), loot: d.bag.length };
  if (d.over === 'home') did.home = 1;
  if (lostPay(d)) did.saved = 1;
  if (d.over === 'home' && !d.tally.hurt && d.hp >= d.maxHp && d.maxDepth > 5) did.clean = 1;
  for (const id of d.bag) did[`loot:${id}`] = (did[`loot:${id}`] ?? 0) + 1;
  const sold = s.listings.map((l) => rng() < saleChance(l.percent));
  const news = s.listings.filter((_, i) => sold[i]).map((l) => ({ id: l.id, coins: listPrice(l.id, l.percent) }));
  const tally = plus(s.tally, did);
  tally.sold = (tally.sold ?? 0) + news.length;
  const supplies = d.kit ? { ...s.supplies, [d.kit]: Math.max(0, (s.supplies[d.kit] ?? 0) - d.kitUsed) } : s.supplies;
  const seas = s.seas.map((sea, i) => (i === d.ocean ? { ...sea, deepest: Math.max(sea.deepest, d.maxDepth), checkpoints: [...d.unlocked].sort((a, b) => a - b) } : sea));
  const map = d.dug ? { pieces: 0, spot: null } : readMap(s, s.pieces + d.pieces, d.ocean, rng);
  const sunk = d.lost.length && d.sankAt ? { ocean: d.ocean, ...d.sankAt, ids: d.lost } : d.sack ? null : s.sunk;
  return {
    ...earn(s, d.coins + stormPay(d) + lostPay(d) + news.reduce((a, n) => a + n.coins, 0)), ...map, sunk, seas, stash, spares: [...s.spares, ...d.gearFound.map((g) => ({ ...g, fresh: true }))],
    found: [...d.found], dives: s.dives + 1, listings: s.listings.filter((_, i) => !sold[i]), news, tally, supplies,
    kit: d.kit && !supplies[d.kit] ? null : s.kit, trophies: [...new Set([...s.trophies, ...d.trophies])], xp: s.xp + diveXp(s, d),
    deepest: Math.max(s.deepest, d.maxDepth), bestDive: Math.max(s.bestDive, bagValue(d.bag) + d.coins + stormPay(d) + lostPay(d)),
  };
}

const haggle = (s: Save) => 1 + (s.skills.haggle ?? 0) * 0.01;
const sold = (s: Save, n: number): Save => ({ ...s, tally: { ...s.tally, sold: (s.tally.sold ?? 0) + n } });
export const stashValue = (s: Save) =>
  Math.round(Object.entries(s.stash).reduce((sum, [id, n]) => sum + LOOT_BY_ID[id].value * n, 0) * haggle(s));

function takeOne(s: Save, id: string): Save {
  const stash = { ...s.stash, [id]: s.stash[id] - 1 };
  if (stash[id] < 1) delete stash[id];
  return { ...s, stash };
}
/** Offers one item on the market. Up to three at a time. */
export const list = (s: Save, id: string, percent: number): Save => (s.listings.length < 3 && s.stash[id] > 0 ? { ...takeOne(s, id), listings: [...s.listings, { id, percent }] } : s);
export const unlist = (s: Save, i: number): Save => { const l = s.listings[i]; return l ? { ...s, listings: s.listings.filter((_, k) => k !== i), stash: { ...s.stash, [l.id]: (s.stash[l.id] ?? 0) + 1 } } : s; };

export const kitPrice = (s: Save, id: Supply) => supplyPrice(id, deepZone(s));
export const buyKit = (s: Save, id: Supply): Save => (s.coins >= kitPrice(s, id) ? { ...s, coins: s.coins - kitPrice(s, id), supplies: { ...s.supplies, [id]: (s.supplies[id] ?? 0) + 1 }, kit: s.kit ?? id } : s);
export const buyReel = (s: Save): Save => (!s.reel && s.coins >= REEL_PRICE ? { ...s, coins: s.coins - REEL_PRICE, reel: true } : s);

export function sellOne(s: Save, id: string): Save {
  if (!(s.stash[id] > 0)) return s;
  return sold(earn(takeOne(s, id), Math.round(LOOT_BY_ID[id].value * haggle(s))), 1);
}
export const sellAll = (s: Save): Save => ({ ...sold(earn(s, stashValue(s)), Object.values(s.stash).reduce((a, n) => a + n, 0)), stash: {} });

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

/** A suit may need the trophy of a boss. Gives the zone of that boss while it is still missing. */
export const needsTrophy = (s: Save, p: GearPiece) => { const z = p.slot === 'suit' ? TROPHY_ZONE[p.level] : undefined; return z !== undefined && !s.trophies.includes(z) ? z : undefined; };

/** The suit that opens the next depth and its gear. Undefined when the player owns the last one. */
export function nextSuit(s: Save): { piece: GearPiece; price: number; boss?: number; ready: boolean } | undefined {
  const piece = { slot: 'suit' as const, level: ownedGear(s).suit + 1 };
  return isLocked(s, piece) ? undefined : { piece, price: itemOf(piece).price, boss: needsTrophy(s, piece), ready: canBuy(s, piece) };
}

/** One piece of gear is cheaper each day. */
export const DEAL = 0.75;
export function dealOf(s: Save, day: string): GearPiece | undefined {
  if (s.dealDay === day) return undefined;
  const best = ownedGear(s), all: GearPiece[] = SLOTS.filter((x) => x !== 'suit').flatMap((slot) => [false, true].map((alt) => ({ slot, level: Math.min(best[slot] + 1, best.suit), alt }))).filter((p) => !owns(s, p));
  return all[[...day].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 11) % Math.max(1, all.length)];
}
export const dealPrice = (p: GearPiece) => Math.round(itemOf(p).price * DEAL);
export function buyDeal(s: Save, day: string): Save {
  const p = dealOf(s, day);
  return p && s.coins >= dealPrice(p) ? putOn({ ...s, coins: s.coins - dealPrice(p), dealDay: day }, p) : s;
}

export const canBuy = (s: Save, p: GearPiece) => !isLocked(s, p) && needsTrophy(s, p) === undefined && !owns(s, p) && s.coins >= itemOf(p).price;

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
// Without these, deeper water is no fun, so they come before a new suit
const NEEDED: Slot[] = ['bag', 'breathing', 'fins', 'weapon', 'light'];
/** The best thing the coins can pay for right now. */
function bestBuy(s: Save): GearPiece | undefined {
  const best = ownedGear(s), suit = { slot: 'suit' as const, level: best.suit + 1 };
  if (canBuy(s, suit) && NEEDED.every((k) => best[k] >= best.suit)) return suit;
  // In each slot straight to the best level the coins allow, so nothing is paid for twice
  const picks = ADVICE.flatMap((slot) => {
    for (let level = best.suit; level > best[slot]; level--) if (canBuy(s, { slot, level })) return [{ slot, level }];
    return [];
  });
  const boss = needsTrophy(s, suit) !== undefined; // one is in the way: a weapon counts a level more
  const rank = (p: GearPiece) => best[p.slot] - (boss && p.slot === 'weapon' ? 1 : 0);
  return picks.sort((a, b) => rank(a) - rank(b))[0] ?? (canBuy(s, suit) ? suit : undefined);
}
/** What to buy with the coins there are, in order. All of it together can be paid. */
export function shoppingList(s: Save, most = 3): GearPiece[] {
  const out: GearPiece[] = [];
  for (let p = bestBuy(s); p && out.length < most; p = bestBuy(s)) { out.push(p); s = buy(s, p); }
  return out;
}
/** The one thing the shop suggests: what the coins can pay for, or else what to save for. */
export function nextBuy(s: Save): GearPiece | undefined {
  const now = bestBuy(s);
  if (now) return now;
  const best = ownedGear(s);
  const list = ADVICE.map((slot) => ({ slot, level: best[slot] + 1 })).filter((p) => !isLocked(s, p)).sort((a, b) => a.level - b.level);
  const suit = { slot: 'suit' as const, level: best.suit + 1 };
  return list[0] ?? (isLocked(s, suit) ? undefined : suit);
}
export const toBuy = (s: Save) => SLOTS.some((slot) => toBuyIn(s, slot));
export const toEquip = (s: Save) => s.spares.some((g) => g.fresh);
