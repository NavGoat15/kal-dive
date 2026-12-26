// The rules of one dive. No drawing and no React here, so tests can run it directly.
import { SLOTS, statsOf, type GearLevels, type GearPiece, type Stats } from '../data/gear.ts';
import { FOES, FRIENDS, ZONE_DAMAGE, type FriendId } from '../data/foes.ts';
import { CHEST_COINS, COIN_VALUE, LOOT, LOOT_BY_ID, LOOT_RARITY } from '../data/loot.ts';
import type { Supply } from '../data/supplies.ts';
import {
  BASE_SPEED, CHEST_SECONDS, CHESTS_PER_ZONE, COIN_GROUPS, DIG_PAY, DIG_SECONDS, DROWN_DAMAGE, ENTER_SECONDS, GEAR_CHEST_CHANCE, HUNTER_CHANCE, HUNTER_STORM, LOOT_LATER, LOOT_PER_ZONE,
  PIECE_CHANCE, PRESSURE, PRESSURE_DEEP, SNORKEL_REFILL_BONUS, STORM_FOES, SURFACE_REFILL, ZONE_INCOME, LOST_AIR, LOST_SECONDS,
} from '../data/tuning.ts';
import { CENTER, depthAt, halfWidth, isFirst, lamps, OCEANS, safeDepth, sail, seaFloor, wallLeft, wallRight, yAtDepth, ZONE_END, ZONE_Y, zoneAt, ZONES } from '../data/zones.ts';
import { CAVES, makeCave, type CaveMap } from './cave.ts';
import { attack, hurtDiver, moveFoes, moveShots, newFoe, pace, type Foe, type Shot } from './foes.ts';
import { moveHunter, slipAway, type Hunter } from './hunter.ts';
import type { Spot, Sunk } from './save.ts';

export type Rng = () => number;
export const DIVER_R = 22;
export const ROPE_X = CENTER;
const SURFACE_Y = 12;
const SURFACE_ZONE = 45; // closer to the surface than this counts as "at the surface"

/** A rounded bar of rock from (x1, y) to (x2, y2). Outside caves they are always flat. `gate` = can be opened. */
export interface Ledge { x1: number; x2: number; y: number; y2?: number; r: number; look: number; shape: number; zone: number; gate?: 'rock' | 'lock' | 'switch'; hp?: number }
export interface Loot { x: number; y: number; id: string; floating: boolean; taken: boolean }
export interface Coin { x: number; y: number; taken: boolean }
/** Brown chests hold loot (id), and `rich` ones many coins too. Blue chests hold gear that is better than all you own, or many coins if there is none left. */
export interface Chest { x: number; y: number; id: string; blue: boolean; gear?: GearPiece; hold: number; open: boolean; zone: number; rich?: number }
export interface School { x: number; y: number; dir: number; look: number; scare: number }
export interface Bubble { x: number; y: number; r: number; age: number }
/** Things you use by staying next to them. */
export interface Prop { kind: 'cave' | 'exit' | 'pocket' | 'key' | 'switch' | 'drawing' | 'piece' | 'dig' | 'lost' | 'sack'; x: number; y: number; hold: number; used: boolean; zone?: number; sub?: boolean }
export interface Hazard { kind: 'spikes' | 'falling' | 'mud' | 'flow' | 'vent'; x: number; y: number; w: number; h: number; t: number; on: boolean; vx: number; vy: number }
export interface Friend { id: FriendId; x: number; y: number; dir: 1 | -1; hold: number; done: boolean; seed: number }

/** `path` is where you swam, so a guest never swims through a rock. */
export interface Guest { x: number; y: number; vx: number; vy: number; dir: 1 | -1; zone: number; path: { x: number; y: number }[] }

export type DiveEvent =
  | { type: 'loot'; id: string; first: boolean }
  | { type: 'coin'; amount: number }
  | { type: 'gear'; piece: GearPiece }
  | { type: 'treasure'; amount: number }
  | { type: 'bagFull' } | { type: 'lowAir' } | { type: 'noAir' } | { type: 'hurt' } | { type: 'pressure' } | { type: 'turnBack' }
  | { type: 'swing' } | { type: 'hit' } | { type: 'strike' }
  | { type: 'kill'; kind: string } | { type: 'boss'; kind: string } | { type: 'trophy'; zone: number; amount: number }
  | { type: 'cave'; place: number } | { type: 'hunter'; what: 'near' | 'lost' | 'strike' | 'escaped' | 'full' } | { type: 'dug'; amount: number; id: string } | { type: 'outside' } | { type: 'opened'; what: 'rock' | 'lock' | 'switch' }
  | { type: 'prop'; kind: Prop['kind'] } | { type: 'photo'; id: FriendId } | { type: 'supply'; id: Supply }
  | { type: 'checkpoint'; depth: number } | { type: 'sos' } | { type: 'sack'; depth: number }
  | { type: 'zone'; zone: number };

/** Everything that belongs to the place the diver is in. Going into a cave swaps it for the cave's. */
interface Place { ledges: Ledge[]; loot: Loot[]; coinSpots: Coin[]; chests: Chest[]; schools: School[]; foes: Foe[]; props: Prop[]; hazards: Hazard[]; friends: Friend[] }
/** Extra strength from skills and levels. */
export interface Perks { hp: number; air: number; speed: number; luck: number; damage: number }
export const NO_PERKS: Perks = { hp: 0, air: 0, speed: 0, luck: 0, damage: 0 };

export interface Dive extends Place {
  ocean: number; storm: boolean;
  hunter: Hunter | null; hunterIn: number; hide: number; // seconds of deep water until it comes; 1 = hidden from it
  guest: Guest | null; // a lost diver who follows you home
  sack: { ids: string[]; got: boolean } | null; sankAt: { x: number; y: number; depth: number } | null; // your own lost bag in this dive, and where this one was lost
  pieces: number; dug: boolean; // torn map pieces found, and the X was dug up
  gear: GearLevels;
  stats: Stats;
  luck: number;
  chestTime: number; // seconds beside a chest to open it
  t: number;
  x: number; y: number; vx: number; vy: number;
  ix: number; iy: number; // the joystick, for drawing the body
  reach: { x: number; y: number; t: number } | null; // last thing the diver reached for, and when
  swing: { x: number; y: number; t: number } | null; // last blow: where and when
  hurtAt: number; safeUntil: number;
  hp: number; maxHp: number; air: number; maxAir: number;
  bag: string[]; bagMax: number; coins: number;
  maxDepth: number; zone: number;
  unlocked: number[]; // checkpoints open to this player
  found: Set<string>; // loot ever found, for "New!" marks
  newFinds: string[];
  gearFound: GearPiece[]; // kept even after a rescue
  trophies: number[]; // zones of bosses beaten in this dive
  tally: Record<string, number>; // what was done, for quests
  bubbles: Bubble[]; shots: Shot[];
  boss: Foe | null; // awake and near
  fire: boolean; cool: number; // attack button, and seconds to the next blow
  kit: Supply | null; kitLeft: number; kitUsed: number; repel: number; flare: number;
  pressed: number; // 0 = safe, up to 1 = crushed
  cave: CaveMap | null; caveDepth: number; sea: { place: Place; x: number; y: number } | null; moved: number; // when the place last changed
  key: boolean; reel: boolean; trail: { x: number; y: number }[];
  left: boolean; // has swum away from the start, so "go home" makes sense
  canGoHome: boolean;
  over: null | 'home' | 'rescued';
  lost: string[];
  events: DiveEvent[];
  hurtTimer: number; bubbleTimer: number; fullTimer: number; startX: number; startY: number;
}

/** `double`: caves have twice the chance of Epic, Legendary and Mythic, taken from Common. `luck` adds a little of the same. */
export function rollLoot(zone: number, rng: Rng, minRarity = 0, double = false, luck = 0): string {
  const more = (double ? 2 : 1) * (1 + luck);
  const best = LOOT_RARITY.slice(2).reduce((a, r) => a + r.chance, 0) * (more - 1);
  const chances = LOOT_RARITY.map((r, i) => (i < minRarity ? 0 : i > 1 ? r.chance * more : i === 0 ? r.chance - best : r.chance));
  let roll = rng() * chances.reduce((a, b) => a + b, 0);
  let rarity = minRarity;
  for (let i = 0; i < chances.length; i++) {
    if (roll < chances[i]) { rarity = i; break; }
    roll -= chances[i];
  }
  const options = LOOT.filter((l) => l.zone === zone && l.rarity === rarity && !l.wreck);
  return options[Math.floor(rng() * options.length)].id;
}

/** Distance from a point to the edge of a rock ledge (negative = inside). */
export function ledgeGap(l: Ledge, x: number, y: number): number {
  const nx = Math.max(l.x1, Math.min(l.x2, x));
  return Math.hypot(x - nx, y - Math.max(l.y, Math.min(l.y2 ?? l.y, y))) - l.r;
}

/**
 * Gear for a blue chest, one of the two items: always one level above the best piece owned in that slot, worn or not, and never above the
 * level of the zone. Undefined when nothing better is left. Suits are only sold, because they open new zones.
 */
export function rollGear(owned: GearLevels, zone: number, rng: Rng): GearPiece | undefined {
  const cap = ZONES[zone].suit;
  const slots = SLOTS.filter((s) => s !== 'suit' && owned[s] < cap);
  const slot = slots[Math.floor(rng() * slots.length)];
  return slot && { slot, level: owned[slot] + 1, alt: rng() < 0.5 };
}

/** The rocks come in these sizes: half the length and the thickness. Each size is drawn once and used many times. */
export const ROCKS = [[36, 24], [46, 30], [58, 26], [66, 34], [78, 30], [90, 36], [104, 32], [122, 40]] as const;

function makeLedges(zone: number, rng: Rng): Ledge[] {
  const out: Ledge[] = [];
  for (let y = ZONE_Y[zone] + (isFirst(zone) ? 340 : 150); y < ZONE_END[zone] - 130; y += 270) {
    const from = wallLeft(y), width = wallRight(y) - from, cells = Math.round(width / 370), cell = width / cells;
    for (let c = 0; c < cells; c++) {
      if (rng() > 0.58) continue;
      const shape = Math.floor(rng() * ROCKS.length), [half, r] = ROCKS[shape];
      let x = from + cell * (c + 0.5) + (rng() - 0.5) * 90;
      // The anchor rope always hangs in open water, so there is always a way down and up.
      const clear = half + r + 95;
      if (Math.abs(x - ROPE_X) < clear) x = ROPE_X + (x < ROPE_X ? -clear : clear);
      out.push({ x1: x - half, x2: x + half, y: y + (rng() - 0.5) * 120, r, look: Math.floor(rng() * 1000), shape, zone });
    }
  }
  return out;
}

/** Water that pulls: long lanes that carry a diver up or down, and one that guards the best loot of the zone by pushing everybody away from it. */
function makeCurrents(zone: number, away: number, storm: boolean, rng: Rng) {
  const top = ZONE_Y[zone], tall = ZONE_END[zone] - top, strong = pace(zone) * (storm ? 1.2 : 1);
  const flow = (x: number, y: number, w: number, h: number, vx: number, vy: number): Hazard => ({ kind: 'flow', x, y, w, h, t: 0, on: true, vx, vy });
  const lanes = [1, -1].map((dir, i) => { const y = top + tall * (0.42 + rng() * 0.12); return flow(ROPE_X + (away || (rng() < 0.5 ? -1 : 1)) * halfWidth(y) * (i ? 0.66 : 0.45), y, 230, tall * 0.5, 0, dir * strong * 0.85); });
  const side = rng() < 0.5 ? -1 : 1, y = top + tall * (0.3 + rng() * 0.4), wall = side < 0 ? wallLeft(y) : wallRight(y);
  return { lanes, guard: flow(wall - side * 330, y, 620, 270, -side * strong * 0.6, 0), side, prize: { x: wall - side * 130, y: y + 66 } };
}

/** The nearest open water to where a bag was lost: the rocks are new in every dive. */
function openWater(from: { x: number; y: number }, ledges: Ledge[], props: Prop[]): { x: number; y: number } {
  for (let far = 0; far < 900; far += 40) for (let i = 0; i < (far ? 12 : 1); i++) {
    const a = (i * Math.PI) / 6, y = Math.max(150, Math.min(seaFloor() - 80, from.y + Math.sin(a) * far));
    const x = Math.max(wallLeft(y) + 70, Math.min(wallRight(y) - 70, from.x + Math.cos(a) * far));
    if (ledges.every((l) => ledgeGap(l, x, y) > DIVER_R + 24) && props.every((p) => Math.hypot(p.x - x, p.y - y) > 170)) return { x, y };
  }
  return { x: from.x, y: from.y };
}

export interface Options { ocean?: number; storm?: boolean; calm?: boolean; piece?: boolean; lost?: boolean; spot?: Spot | null; sunk?: Sunk | null; perks?: Perks; kit?: Supply | null; kitLeft?: number; reel?: boolean }

export function makeDive(gear: GearLevels, startDepth: number, unlocked: number[], found: string[], rng: Rng = Math.random, owned: GearLevels = gear, more: Options = {}): Dive {
  const ledges: Ledge[] = [], loot: Loot[] = [], coinSpots: Coin[] = [], chests: Chest[] = [], foes: Foe[] = [], props: Prop[] = [], friends: Friend[] = [];
  const perks = more.perks ?? NO_PERKS, { ocean = 0, storm = false, spot } = more, hazards: Hazard[] = [];
  const { first, last, sub } = OCEANS[ocean];
  sail(ocean);
  let deepest = first; // the deepest water the diver can visit
  while (deepest < last && ZONES[deepest + 1].suit <= owned.suit) deepest++;
  const blueZone = rng() < GEAR_CHEST_CHANCE ? deepest : -1, pieceZone = more.piece && rng() < PIECE_CHANCE ? deepest : -1;
  for (let zone = first; zone <= last; zone++) {
    let rocks = makeLedges(zone, rng);
    const top = isFirst(zone) ? 150 : ZONE_Y[zone] + 40, tall = ZONE_END[zone] - 60 - top;
    // Special places first: they need open water, and loot is then put around them
    const full: { x: number; y: number; r: number }[] = [];
    const makeRoom = (x: number, y: number, w: number, h: number) => { rocks = rocks.filter((l) => l.x2 + l.r < x - w / 2 || l.x1 - l.r > x + w / 2 || l.y + l.r < y - h / 2 || l.y - l.r > y + h / 2); };
    const shelf = (x: number, y: number, shape = 7) => { const [half, r] = ROCKS[shape]; rocks.push({ x1: x - half, x2: x + half, y: y + r, r, look: Math.floor(rng() * 1000), shape, zone }); };
    if (zone > 0) { // the very first water stays calm
      const subSide = ocean % 2 ? -1 : 1, { lanes, guard, side, prize } = makeCurrents(zone, zone === sub ? -subSide : 0, storm, rng);
      for (const o of [...lanes, guard]) { makeRoom(o.x, o.y, o.w, o.h); hazards.push(o); }
      shelf(prize.x, prize.y, 1);
      chests.push({ x: prize.x, y: prize.y - 14, id: rollLoot(zone, rng, 2, false, perks.luck), blue: false, hold: 0, open: false, zone });
      for (const up of [40, 100]) loot.push({ x: prize.x - side * 50, y: prize.y - up, id: rollLoot(zone, rng, 1, false, perks.luck), floating: true, taken: false });
      full.push({ x: prize.x, y: prize.y - 40, r: 130 });
      if (zone === sub) { // the submarine lies on a long shelf, always on the same side of the rope
        const y = ZONE_Y[zone] + (ZONE_END[zone] - ZONE_Y[zone]) * 0.55, x = ROPE_X + subSide * halfWidth(y) * 0.5;
        makeRoom(x, y, 900, 420);
        for (const dx of [-220, 0, 220]) shelf(x + dx, y + 82);
        props.push({ kind: 'cave', x, y, hold: 0, used: false, zone, sub: true });
        full.push({ x: x - 170, y, r: 250 }, { x: x + 170, y, r: 250 });
      }
    }
    if (spot?.ocean === ocean && zoneAt(yAtDepth(spot.depth)) === zone) {
      const y = yAtDepth(spot.depth), x = ROPE_X + spot.side * Math.max(270, halfWidth(y) * 0.2);
      makeRoom(x, y, 300, 260);
      shelf(x, y + 34);
      props.push({ kind: 'dig', x, y, hold: 0, used: false, zone });
      full.push({ x, y, r: 130 });
    }
    ledges.push(...rocks);
    const openSpot = () => {
      for (;;) {
        // The square root puts a bit more loot deeper down, where it costs more air to reach.
        const y = top + Math.sqrt(rng()) * tall, from = wallLeft(y) + 60;
        const x = from + rng() * (wallRight(y) - 60 - from);
        if (rocks.every((l) => ledgeGap(l, x, y) > DIVER_R + 24) && full.every((o) => Math.hypot(o.x - x, o.y - y) > o.r)) return { x, y };
      }
    };
    // Kept away from the side cliffs, which can cover the end of a ledge.
    const onLedge = (l: Ledge) => { const y = l.y - l.r - 17; return { x: Math.max(wallLeft(y) + 60, Math.min(wallRight(y) - 60, l.x1 + rng() * (l.x2 - l.x1))), y }; };
    const clear = (o: { x: number; y: number }) => rocks.every((l) => ledgeGap(l, o.x, o.y) > 5);
    const free = rocks.filter((l) => clear({ x: (l.x1 + l.x2) / 2, y: l.y - l.r - 14 }) && full.every((o) => Math.hypot(o.x - (l.x1 + l.x2) / 2, o.y - l.y) > o.r + 60)).sort(() => rng() - 0.5);
    const addChest = (c: Partial<Chest>) => { const l = free.pop(); if (l) chests.push({ x: (l.x1 + l.x2) / 2, y: l.y - l.r - 14, id: '', blue: false, hold: 0, open: false, zone, ...c }); };
    for (let i = 0; i < CHESTS_PER_ZONE + (ocean ? 1 : 0); i++) addChest({ id: rollLoot(zone, rng, 1, false, perks.luck) });
    if (zone === blueZone) addChest({ blue: true, gear: rollGear(owned, zone, rng) });
    if (zone === pieceZone) props.push({ kind: 'piece', ...openSpot(), hold: 0, used: false, zone });
    if (more.lost && zone === deepest) props.push({ kind: 'lost', ...openSpot(), hold: 0, used: false, zone });
    for (let i = 0; i < (ocean ? LOOT_LATER : LOOT_PER_ZONE);) {
      const floating = rng() < 0.5;
      const p = floating ? openSpot() : onLedge(rocks[Math.floor(rng() * rocks.length)]);
      if (!clear(p)) continue;
      if (loot.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 60) || chests.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 50)) {
        if (rng() < 0.9) continue; // allow a rare close pair rather than ever looping forever
      }
      loot.push({ ...p, id: rollLoot(zone, rng, 0, false, perks.luck), floating, taken: false });
      i++;
    }
    // One opening to a cave in every zone. Creatures keep away from the rope, and from the place where a first dive begins.
    { const p = openSpot(); props.push({ kind: 'cave', ...p, hold: 0, used: false, zone }); }
    for (const k of FOES) {
      if (k.zone !== zone) continue;
      if (k.boss) { // guards a treasure low in its zone, far from the rope
        const y = ZONE_END[zone] - 420, side = rng() < 0.5 ? -1 : 1, x = ROPE_X + side * (wallRight(y) - ROPE_X) * 0.62;
        for (let i = ledges.length - 1; i >= 0; i--) if (ledgeGap(ledges[i], x, y) < 210) ledges.splice(i, 1);
        foes.push(newFoe(k.id, x, y, rng));
        chests.push({ x: x + side * 130, y: y + 60, id: rollLoot(zone, rng, 2), blue: false, hold: 0, open: false, zone, rich: Math.round(ZONE_INCOME[zone] * 0.12) });
        continue;
      }
      for (let i = 0; i < Math.round(k.count * (storm ? STORM_FOES : 1)); i++) {
        const sits = k.style === 'still' || k.id.endsWith('crab') || (k.style === 'ambush' && zone < 2);
        let p = openSpot();
        for (let n = 0; n < 40; n++) {
          p = sits ? onLedge(rocks[Math.floor(rng() * rocks.length)]) : openSpot();
          if (Math.abs(p.x - ROPE_X) > 190 && p.y > 420 && foes.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 230)) break;
        }
        foes.push(newFoe(k.id, p.x, p.y, rng));
      }
    }
    for (const a of FRIENDS) if ((a.zones as readonly number[]).includes(zone) && rng() < 0.6) { const p = openSpot(); friends.push({ id: a.id, ...p, dir: rng() < 0.5 ? 1 : -1, hold: 0, done: false, seed: rng() * 9 }); }
    for (let i = 0; i < COIN_GROUPS; i++) {
      const p = openSpot();
      for (let k = 0; k < 3; k++) coinSpots.push({ x: p.x + (k - 1) * 30, y: p.y + Math.abs(k - 1) * 8, taken: false });
    }
  }
  if (more.sunk) props.push({ kind: 'sack', ...openWater(more.sunk, ledges, props), hold: 0, used: false });
  const schools: School[] = Array.from({ length: 48 }, (_, i) => ({
    x: ROPE_X + (rng() - 0.5) * 2000, y: 140 + ((i + rng()) / 48) * (seaFloor() - 200), dir: rng() < 0.5 ? -1 : 1, look: i % 3, scare: 0,
  }));

  const x = ROPE_X + 50; // beside the rope
  const y = startDepth > 0 ? yAtDepth(startDepth) : SURFACE_Y;
  const stats = statsOf(gear);
  stats.hp += perks.hp;
  stats.air = Math.round(stats.air * (1 + perks.air));
  stats.speed = Math.round(stats.speed * (1 + perks.speed));
  stats.damage = Math.round(stats.damage * (1 + perks.damage));
  const { hp: maxHp, air: maxAir } = stats;
  const hunted = !more.calm && rng() < (storm ? HUNTER_STORM : HUNTER_CHANCE);
  return {
    ocean, storm, hunter: null, hunterIn: hunted ? 20 + rng() * 45 : Infinity, hide: 0, guest: null, sack: more.sunk ? { ids: more.sunk.ids, got: false } : null, sankAt: null, pieces: 0, dug: false,
    gear, stats, luck: perks.luck, chestTime: CHEST_SECONDS, t: 0, x, y, vx: 0, vy: 0, ix: 0, iy: 0, reach: null, swing: null, hurtAt: -9, safeUntil: 0, hp: maxHp, maxHp, air: maxAir, maxAir,
    bag: [], bagMax: stats.bag, coins: 0, maxDepth: startDepth, zone: -1,
    unlocked: [...unlocked], found: new Set(found), newFinds: [], gearFound: [], trophies: [], tally: {},
    ledges, loot, coinSpots, chests, schools, foes, props, hazards, friends, bubbles: [], shots: [],
    boss: null, fire: false, cool: 0, kit: more.kit ?? null, kitLeft: more.kitLeft ?? 0, kitUsed: 0, repel: 0, flare: 0, pressed: 0,
    cave: null, caveDepth: 0, sea: null, moved: -9, key: false, reel: !!more.reel, trail: [],
    left: false, canGoHome: false, over: null, lost: [], events: [...(more.sunk ? [{ type: 'sack', depth: more.sunk.depth } as const] : []), ...(more.lost ? [{ type: 'sos' } as const] : [])],
    hurtTimer: 0, bubbleTimer: 0, fullTimer: 0, startX: x, startY: y,
  };
}

/** The depth to show. A cave counts as deep as its opening. */
export const depthOf = (d: Dive) => (d.cave ? d.caveDepth : depthAt(d.y));
const count = (d: Dive, what: string, n = 1) => { d.tally[what] = (d.tally[what] ?? 0) + n; };

function enterCave(d: Dive, zone: number, rng: Rng, sub = false) {
  slipAway(d);
  // The captain's room holds its one rare thing the first time, and later only now and then
  const rare = LOOT.find((l) => l.wreck && l.zone === zone)?.id;
  const cave = makeCave(zone, rng, sub ? (rare && (!d.found.has(rare) || rng() < 0.2) ? rare : rollLoot(zone, rng, 3)) : undefined);
  const { ledges, loot, coinSpots, chests, schools, foes, props, hazards, friends } = d;
  d.sea = { place: { ledges, loot, coinSpots, chests, schools, foes, props, hazards, friends }, x: d.x, y: d.y };
  d.caveDepth = depthAt(d.y);
  Object.assign(d, { ledges: cave.ledges, loot: cave.loot, coinSpots: cave.coinSpots, chests: cave.chests, schools: [], foes: cave.foes, props: cave.props, hazards: cave.hazards, friends: [], shots: [], bubbles: [] });
  Object.assign(d, cave.start, { vx: 0, vy: 0, cave, key: false, trail: [{ ...cave.start }], moved: d.t, reach: null, swing: null, safeUntil: d.t + 1.5 });
  count(d, 'cave'); count(d, sub ? `wreck:${d.ocean}` : `cave:${zone}`);
  d.events.push({ type: 'cave', place: cave.place });
}

/** Where a diver comes out: above the opening and out of its reach, or beside it when a rock or the surface is in the way. */
export function besideCave(hole: { x: number; y: number }, ledges: Ledge[]): { x: number; y: number } | undefined {
  for (let turn = 0; turn <= 12; turn++) for (const side of [1, -1]) {
    const a = (turn * side * Math.PI) / 12, at = (far: number) => ({ x: hole.x + Math.sin(a) * far, y: hole.y - Math.cos(a) * far });
    const end = at(OUT_OF_CAVE);
    if (end.y < SURFACE_ZONE || end.y > seaFloor() - 60 || end.x < wallLeft(end.y) + 60 || end.x > wallRight(end.y) - 60) continue;
    // The whole way there must be open water, so nobody comes out behind a rock
    if ([0.25, 0.5, 0.75, 1].every((k) => { const p = at(OUT_OF_CAVE * k); return ledges.every((l) => ledgeGap(l, p.x, p.y) > DIVER_R); })) return end;
  }
}
const OUT_OF_CAVE = 130; // an opening pulls a diver in from 84

function leaveCave(d: Dive) {
  const { place, x, y } = d.sea!;
  const hole = place.props.filter((p) => p.kind === 'cave').sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  Object.assign(d, place, besideCave(hole, place.ledges) ?? { x, y }, { vx: 0, vy: 0, cave: null, sea: null, moved: d.t, trail: [], shots: [], bubbles: [], reach: null, swing: null, safeUntil: d.t + 1.5 });
  d.events.push({ type: 'outside' });
}

/** Uses one of the supplies the diver took along. */
export function useKit(d: Dive) {
  if (!d.kit || d.kitLeft < 1 || d.over) return;
  if ((d.kit === 'medkit' && d.hp >= d.maxHp) || (d.kit === 'air' && d.air >= d.maxAir)) return; // nothing to gain: keep it
  d.kitLeft--; d.kitUsed++;
  count(d, 'supply');
  if (d.kit === 'medkit') d.hp = Math.min(d.maxHp, d.hp + d.maxHp / 2);
  if (d.kit === 'air') d.air = Math.min(d.maxAir, d.air + d.maxAir * 0.6);
  if (d.kit === 'repellent') d.repel = 15;
  if (d.kit === 'flare') d.flare = 20;
  if (d.kit === 'lift') d.over = 'home';
  d.events.push({ type: 'supply', id: d.kit });
}

/** Where the diver can end the dive: the surface or the nearest open checkpoint. */
export function wayHome(d: Dive): { x: number; y: number } {
  if (d.cave) { const e = d.props.find((p) => p.kind === 'exit')!; return { x: e.x, y: e.y }; }
  let best = { x: d.x, y: 0 }, far = d.y;
  for (const m of d.unlocked) { const y = yAtDepth(m), len = Math.hypot(ROPE_X - d.x, y - d.y); if (len < far) { far = len; best = { x: ROPE_X, y }; } }
  return best;
}

function takeItem(d: Dive, id: string): boolean {
  if (d.bag.length >= d.bagMax) {
    if (d.fullTimer <= 0) { d.events.push({ type: 'bagFull' }); d.fullTimer = 2.5; }
    return false;
  }
  d.bag.push(id);
  const first = !d.found.has(id);
  if (first) { d.found.add(id); d.newFinds.push(id); }
  d.events.push({ type: 'loot', id, first });
  return true;
}

/** Zero health: everything in the bag is lost. Coins, gear and map pieces are kept. The bag stays there for one more dive (`finishDive`). */
export function rescue(d: Dive) {
  d.sankAt = { x: d.sea?.x ?? d.x, y: d.sea?.y ?? d.y, depth: Math.round(depthOf(d)) }; // a bag lost in a cave waits at its opening
  d.lost = d.bag.splice(0);
  // The one rare thing of a submarine waits there again, instead of being gone for good
  const again = d.newFinds.filter((id) => LOOT_BY_ID[id].wreck);
  for (const id of again) d.found.delete(id);
  d.newFinds = d.newFinds.filter((id) => !again.includes(id));
  d.over = 'rescued';
}


/** Move the dive forward by dt seconds. ix, iy is the joystick, each from -1 to 1. */
export function step(d: Dive, ix: number, iy: number, dt: number, rng: Rng = Math.random) {
  sail(d.ocean);
  // A late frame is played as several small steps, so swimming is the same at any frame rate.
  for (let left = dt; left > 1e-6 && !d.over; left -= STEP) tick(d, ix, iy, Math.min(left, STEP), rng);
}
const STEP = 1 / 60;

function tick(d: Dive, ix: number, iy: number, dt: number, rng: Rng) {
  d.t += dt;
  d.ix = ix;
  d.iy = iy;

  // Swimming
  const speed = BASE_SPEED * (d.stats.speed / 100);
  const ease = 1 - Math.exp(-(Math.hypot(ix, iy) > 0.05 ? 6 : 1.9) * dt); // quick with the thumb down, a long glide without
  let wantX = ix * speed, wantY = iy * speed * (1 + d.stats.lift / 100);
  for (const h of d.hazards) if (h.kind === 'flow' && Math.abs(h.x - d.x) < h.w / 2 && Math.abs(h.y - d.y) < h.h / 2) { wantX += h.vx; wantY += h.vy; }
  d.vx += (wantX - d.vx) * ease;
  d.vy += (wantY - d.vy) * ease;
  d.x += d.vx * dt;
  d.y += d.vy * dt;

  // Rocks and cliffs
  for (const l of d.ledges) {
    const nx = Math.max(l.x1, Math.min(l.x2, d.x));
    const dx = d.x - nx, dy = d.y - Math.max(l.y, Math.min(l.y2 ?? l.y, d.y));
    const dist = Math.hypot(dx, dy) || 0.001;
    const push = l.r + DIVER_R - dist;
    if (push > 0) { d.x += (dx / dist) * push; d.y += (dy / dist) * push; }
  }
  if (!d.cave) {
    d.x = Math.max(wallLeft(d.y) + DIVER_R, Math.min(wallRight(d.y) - DIVER_R, d.x));
    if (d.y < SURFACE_Y) { d.y = SURFACE_Y; d.vy = Math.max(0, d.vy); }
    if (d.y > seaFloor() - DIVER_R) { d.y = seaFloor() - DIVER_R; d.vy = Math.min(0, d.vy); }
  }

  const depth = depthOf(d), zone = d.cave ? d.cave.zone : zoneAt(d.y);
  d.maxDepth = Math.max(d.maxDepth, depth);
  if (zone !== d.zone) { d.zone = zone; d.events.push({ type: 'zone', zone }); }

  // Water too deep for the suit: it hurts more and more, but nothing stops you
  const safe = safeDepth(d.gear.suit, d.ocean);
  if (depth > safe + 0.05) {
    if (d.pressed === 0) d.events.push({ type: 'pressure' });
    d.pressed = Math.max(0.01, Math.min(1, (d.y - yAtDepth(safe)) / 9000));
    if (d.cave) d.pressed = 0.1;
    d.hp = Math.max(0, d.hp - d.maxHp * (PRESSURE + PRESSURE_DEEP * d.pressed) * dt);
  } else d.pressed = 0;

  // Air and health
  const atSurface = !d.cave && d.y < SURFACE_ZONE;
  const before = d.air;
  if (atSurface) {
    d.air = Math.min(d.maxAir, d.air + d.maxAir * SURFACE_REFILL * (d.gear.breathing > 0 ? SNORKEL_REFILL_BONUS : 1) * dt);
  } else {
    d.air = Math.max(0, d.air - dt * (d.guest ? LOST_AIR : 1));
    if (before > d.maxAir * 0.3 && d.air <= d.maxAir * 0.3) d.events.push({ type: 'lowAir' });
    if (before > 0 && d.air === 0) d.events.push({ type: 'noAir' });
    if (d.air === 0) {
      d.hp = Math.max(0, d.hp - d.maxHp * DROWN_DAMAGE * dt);
      d.hurtTimer -= dt;
      if (d.hurtTimer <= 0) { d.events.push({ type: 'hurt' }); d.hurtTimer = 1; d.hurtAt = d.t; }
    }
  }

  // A computer of level 3 says when there is just enough air to get home
  if (d.gear.computer > 2 && !atSurface && before > 0) {
    const home = wayHome(d), need = (Math.hypot(home.x - d.x, home.y - d.y) / speed) * 1.25 * (d.guest ? LOST_AIR : 1) + 4;
    if (before >= need && d.air < need) d.events.push({ type: 'turnBack' });
  }

  // Fighting
  d.cool -= dt;
  d.repel = Math.max(0, d.repel - dt);
  d.flare = Math.max(0, d.flare - dt);
  if (d.fire && d.cool <= 0) attack(d, rng);
  moveFoes(d, dt, rng);
  moveShots(d, dt, rng);
  moveHunter(d, dt, rng);
  moveHazards(d, dt, rng);
  moveFriends(d, dt);
  if (d.guest && !d.cave) moveGuest(d, d.guest, dt); // waits outside a cave
  for (const p of d.props) if (useProp(d, p, dt, rng)) return; // the diver is in another place now
  for (let i = d.ledges.length - 1; i >= 0; i--) {
    const l = d.ledges[i];
    if (l.gate === 'lock' && d.key && ledgeGap(l, d.x, d.y) < 70) { d.ledges.splice(i, 1); d.key = false; d.events.push({ type: 'opened', what: 'lock' }); }
    if (l.gate === 'switch' && d.props.every((p) => p.kind !== 'switch' || p.used)) { d.ledges.splice(i, 1); d.events.push({ type: 'opened', what: 'switch' }); }
  }
  if (d.cave && d.reel) { // the line follows the diver, and is taken in when they come back along it
    const last = d.trail[d.trail.length - 1];
    if (Math.hypot(last.x - d.x, last.y - d.y) > 45) {
      const back = d.trail.findIndex((p, i) => i < d.trail.length - 2 && Math.hypot(p.x - d.x, p.y - d.y) < 60);
      if (back >= 0) d.trail.length = back + 1; else d.trail.push({ x: d.x, y: d.y });
    }
  }

  // Picking things up
  d.fullTimer -= dt;
  const reach = DIVER_R + 26;
  for (const l of d.loot) {
    if (!l.taken && Math.hypot(l.x - d.x, l.y - d.y) < reach) {
      l.taken = takeItem(d, l.id);
      if (l.taken) d.reach = { x: l.x, y: l.y, t: d.t };
    }
  }
  for (const c of d.coinSpots) {
    if (!c.taken && Math.hypot(c.x - d.x, c.y - d.y) < DIVER_R + 24) {
      c.taken = true;
      d.reach = { x: c.x, y: c.y, t: d.t };
      d.coins += COIN_VALUE[zone];
      d.events.push({ type: 'coin', amount: COIN_VALUE[zone] });
    }
  }
  for (const c of d.chests) {
    if (c.open) continue;
    const near = Math.hypot(c.x - d.x, c.y - d.y) < DIVER_R + 54;
    if (near) d.reach = { x: c.x, y: c.y, t: d.t };
    c.hold = near ? c.hold + dt : Math.max(0, c.hold - dt * 2);
    if (c.hold >= d.chestTime) {
      const shut = !c.open;
      if (c.gear) {
        c.open = true;
        d.gearFound.push(c.gear);
        d.events.push({ type: 'gear', piece: c.gear });
      } else if (c.blue) {
        c.open = true;
        d.coins += ZONE_INCOME[c.zone];
        d.events.push({ type: 'treasure', amount: ZONE_INCOME[c.zone] });
      } else if (takeItem(d, c.id)) {
        c.open = true;
        const pay = c.rich ?? CHEST_COINS[c.zone];
        d.coins += pay;
        if (d.cave && Math.hypot(c.x - d.cave.treasure.x, c.y - d.cave.treasure.y) < 90) { count(d, 'treasure'); count(d, d.cave.sub ? `sub:${d.ocean}` : `treasure:${d.cave.zone}`); }
        d.events.push(c.rich ? { type: 'treasure', amount: pay } : { type: 'coin', amount: pay });
      } else c.hold = d.chestTime;
      if (shut && c.open) count(d, 'chest');
    }
  }

  // Checkpoints and going home
  let atCheckpoint = false;
  if (!d.cave) for (const m of lamps()) {
    if (m > safe || Math.hypot(ROPE_X - d.x, yAtDepth(m) - d.y) > 75) continue;
    if (!d.unlocked.includes(m)) { d.unlocked.push(m); d.events.push({ type: 'checkpoint', depth: m }); d.left = true; }
    atCheckpoint = true;
  }
  if (d.cave || Math.hypot(d.x - d.startX, d.y - d.startY) > 160) d.left = true;
  d.canGoHome = d.left && (atSurface || atCheckpoint);

  // Decoration that moves: fish and bubbles
  for (const s of d.schools) {
    const near = Math.hypot(s.x - d.x, s.y - d.y) < 110;
    s.scare = Math.max(0, Math.min(1, s.scare + (near ? dt * 4 : -dt * 0.7)));
    s.x += s.dir * (26 + s.scare * 120) * dt;
    const l = wallLeft(s.y) - 100, r = wallRight(s.y) + 100;
    if (s.x < l) s.x = r; else if (s.x > r) s.x = l;
  }
  d.bubbleTimer -= dt;
  if (d.bubbleTimer <= 0 && !atSurface && d.gear.breathing < 6) { // a rebreather makes no bubbles
    d.bubbleTimer = 0.35 + rng() * 0.7;
    d.bubbles.push({ x: d.x + (rng() - 0.5) * 16, y: d.y - 14, r: 2 + rng() * 4, age: 0 });
  }
  for (const b of d.bubbles) { b.age += dt; b.y -= (45 + b.r * 6) * dt; b.x += Math.sin(b.age * 5 + b.r) * 14 * dt; }
  // The oldest bubble is always first
  while (d.bubbles.length > 0 && (d.bubbles[0].age >= 5 || d.bubbles[0].y <= 0)) d.bubbles.shift();

  if (d.hp <= 0) rescue(d);
}

function useProp(d: Dive, p: Prop, dt: number, rng: Rng): boolean {
  if (p.used) return false;
  const near = Math.hypot(p.x - d.x, p.y - d.y) < DIVER_R + (p.kind === 'cave' || p.kind === 'exit' ? 62 : 48);
  // The way out waits until you have been somewhere, so nobody is thrown out right after coming in
  if (p.kind === 'exit' && d.t - d.moved < 3) return false;
  // Someone who drifts back to the opening right after coming out must swim away from it once before it lets them in again
  if (p.kind === 'cave' && near && d.t - d.moved < 3) p.hold = -Infinity;
  const time = p.kind === 'cave' || p.kind === 'exit' ? ENTER_SECONDS : p.kind === 'switch' || p.kind === 'drawing' ? 1.2 : p.kind === 'dig' ? DIG_SECONDS : p.kind === 'lost' ? LOST_SECONDS : 0;
  p.hold = near ? p.hold + dt : Math.max(0, p.hold - dt * 2);
  if (!near || p.hold < time) return false;
  if (p.kind === 'cave') { p.hold = 0; enterCave(d, p.zone!, rng, p.sub); return true; }
  if (p.kind === 'exit') { leaveCave(d); return true; }
  p.used = true;
  if (p.kind === 'pocket') d.air = d.maxAir;
  if (p.kind === 'key') d.key = true;
  if (p.kind === 'drawing') { count(d, 'drawing'); count(d, `drawing:${d.cave!.zone}`); }
  d.reach = { x: p.x, y: p.y, t: d.t };
  if (p.kind === 'piece') d.pieces++;
  if (p.kind === 'sack') { // goes along even when the bag is full
    d.sack!.got = true;
    d.bag.push(...d.sack!.ids);
    for (const id of d.sack!.ids) if (!d.found.has(id)) { d.found.add(id); d.newFinds.push(id); }
  }
  if (p.kind === 'lost') d.guest = { x: p.x, y: p.y, vx: 0, vy: 0, dir: 1, zone: p.zone!, path: [{ x: p.x, y: p.y }] };
  if (p.kind === 'dig') { // the find goes into the bag even when it is full
    const id = rollLoot(p.zone!, rng, 3), amount = Math.round(ZONE_INCOME[p.zone!] * DIG_PAY);
    d.dug = true; d.coins += amount; d.bag.push(id);
    if (!d.found.has(id)) { d.found.add(id); d.newFinds.push(id); }
    count(d, 'dug');
    d.events.push({ type: 'dug', amount, id });
    return false;
  }
  d.events.push({ type: 'prop', kind: p.kind });
  return false;
}

const VENT = 4.2; // seconds between two hot jets
/** Is this vent hissing (a warning) or blowing? */
export const ventState = (h: Hazard) => (h.t > VENT - 1.1 ? 'blow' : h.t > VENT - 2.1 ? 'warn' : 'quiet');

function moveHazards(d: Dive, dt: number, rng: Rng) {
  const damage = ZONE_DAMAGE[d.cave?.zone ?? 0];
  for (const h of d.hazards) {
    const over = Math.abs(h.x - d.x) < h.w / 2 + 8;
    if (h.kind === 'spikes' && over && Math.abs(h.y - d.y) < h.h / 2 + DIVER_R) hurtDiver(d, damage, true, h.x, h.y + 60);
    if (h.kind === 'mud') h.t += dt;
    if (h.kind === 'vent') {
      h.t = (h.t + dt) % VENT;
      if (over && ventState(h) === 'blow' && d.y < h.y && d.y > h.y - h.h) hurtDiver(d, damage, true, h.x, h.y);
    }
    if (h.kind === 'falling') { // shakes for a moment, then drops
      if (h.t < 0 && over && d.y > h.y && d.y < h.y + 380) h.t = 0;
      else if (h.t >= 0) {
        h.t += dt;
        if (h.t > 0.8) { h.vy += 620 * dt; h.h += h.vy * dt; if (Math.hypot(h.x - d.x, h.y + h.h - d.y) < 48) hurtDiver(d, damage, false, h.x, h.y + h.h - 40); }
        if (h.h > 340) { h.t = -1 - rng() * 0; h.h = 0; h.vy = 0; h.on = false; h.x = -9999; }
      }
    }
  }
}

/** Follows in your track, a little behind you. */
function moveGuest(d: Dive, g: Guest, dt: number) {
  const last = g.path[g.path.length - 1];
  if (!last || Math.hypot(last.x - d.x, last.y - d.y) > 12) g.path.push({ x: d.x, y: d.y });
  while (g.path.length > 7) g.path.shift();
  const to = g.path[0], ease = 1 - Math.exp(-7 * dt), { x, y } = g;
  g.x += (to.x - x) * ease; g.y += (to.y - y) * ease;
  g.vx = (g.x - x) / dt; g.vy = (g.y - y) / dt;
  if (Math.abs(g.vx) > 25) g.dir = g.vx > 0 ? 1 : -1;
}

function moveFriends(d: Dive, dt: number) {
  for (const f of d.friends) {
    if (Math.abs(f.y - d.y) > 1400) continue;
    const near = Math.hypot(f.x - d.x, f.y - d.y), { speed } = FRIENDS.find((a) => a.id === f.id)!;
    let vx = f.dir * speed, vy = Math.sin(d.t * 0.6 + f.seed) * 12;
    if (f.id === 'dolphin' && near < 420) { // leads the way to a closed chest, and waits for you
      const c = d.chests.filter((o) => !o.open && Math.abs(o.y - d.y) < 1500).sort((a, b) => Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y))[0];
      if (c) { const dx = c.x - f.x, dy = c.y - 70 - f.y, len = Math.hypot(dx, dy) || 1, k = near > 260 ? 0.15 : 1.6; if (len > 50) { vx = (dx / len) * speed * k; vy = (dy / len) * speed * k; f.dir = dx > 0 ? 1 : -1; } else vx = 0; }
    }
    f.x += vx * dt; f.y = Math.max(130, f.y + vy * dt);
    if (f.x < wallLeft(f.y) + 160) f.dir = 1;
    if (f.x > wallRight(f.y) - 160) f.dir = -1;
    if (f.done) continue;
    f.hold = near < 190 ? f.hold + dt : 0;
    if (f.hold > 2) { f.done = true; count(d, 'photo'); count(d, `photo:${f.id}`); d.events.push({ type: 'photo', id: f.id }); }
  }
}


export { CAVES };
export const bagValue = (ids: string[]) => ids.reduce((sum, id) => sum + LOOT_BY_ID[id].value, 0);
