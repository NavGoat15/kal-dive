// The rules of one dive. No drawing and no React here, so tests can run it directly.
import { MAX_GEAR_LEVEL, SLOTS, statsOf, SUIT_SAFE_DEPTH, type GearLevels, type GearPiece, type Stats } from '../data/gear.ts';
import { CHEST_COINS, COIN_VALUE, LOOT, LOOT_BY_ID, LOOT_RARITY } from '../data/loot.ts';
import {
  BASE_SPEED, CHEST_SECONDS, CHESTS_PER_DIVE, COINS_PER_DIVE, DROWN_DAMAGE, GEAR_CHEST_CHANCE, LOOT_PER_DIVE,
  SNORKEL_REFILL_BONUS, SURFACE_REFILL, WORLD_WIDTH, ZONE_INCOME,
} from '../data/tuning.ts';
import { BUILT_ZONES, CHECKPOINTS, depthAt, yAtDepth, ZONE_Y, zoneAt } from '../data/zones.ts';

export type Rng = () => number;
export const DIVER_R = 22;
export const ROPE_X = WORLD_WIDTH / 2;
export const BUILT_BOTTOM = ZONE_Y[BUILT_ZONES];
const SURFACE_Y = 12;
const SURFACE_ZONE = 45; // closer to the surface than this counts as "at the surface"

export interface Ledge { x1: number; x2: number; y: number; r: number; look: number }
export interface Loot { x: number; y: number; id: string; floating: boolean; taken: boolean }
export interface Coin { x: number; y: number; taken: boolean }
/** Brown chests hold loot (id). Blue chests hold gear that is better than all you own, or many coins if there is none left. */
export interface Chest { x: number; y: number; id: string; blue: boolean; gear?: GearPiece; hold: number; open: boolean }
export interface School { x: number; y: number; dir: number; look: number; scare: number }
export interface Bubble { x: number; y: number; r: number; age: number }

export type DiveEvent =
  | { type: 'loot'; id: string; first: boolean }
  | { type: 'coin'; amount: number }
  | { type: 'gear'; piece: GearPiece }
  | { type: 'treasure'; amount: number }
  | { type: 'bagFull' } | { type: 'lowAir' } | { type: 'noAir' } | { type: 'hurt' }
  | { type: 'checkpoint'; depth: number }
  | { type: 'zone'; zone: number };

export interface Dive {
  gear: GearLevels;
  stats: Stats;
  chestTime: number; // seconds beside a chest to open it
  t: number;
  x: number; y: number; vx: number; vy: number;
  ix: number; iy: number; // the joystick, for drawing the body
  reach: { x: number; y: number; t: number } | null; // last thing the diver reached for, and when
  hurtAt: number;
  hp: number; maxHp: number; air: number; maxAir: number;
  bag: string[]; bagMax: number; coins: number;
  maxDepth: number; zone: number;
  unlocked: number[]; // checkpoints open to this player
  found: Set<string>; // loot ever found, for "New!" marks
  newFinds: string[];
  gearFound: GearPiece[]; // kept even after a rescue
  ledges: Ledge[]; loot: Loot[]; coinSpots: Coin[]; chests: Chest[]; schools: School[]; bubbles: Bubble[];
  left: boolean; // has swum away from the start, so "go home" makes sense
  canGoHome: boolean;
  over: null | 'home' | 'rescued';
  lost: string[];
  events: DiveEvent[];
  hurtTimer: number; bubbleTimer: number; fullTimer: number; startX: number; startY: number;
}

export const wallLeft = (y: number) => 34 + 22 * Math.sin(y / 170) + 12 * Math.sin(y / 67 + 1);
export const wallRight = (y: number) => WORLD_WIDTH - 34 - 22 * Math.sin(y / 150 + 2) - 12 * Math.sin(y / 71);

export function rollLoot(zone: number, rng: Rng, minRarity = 0): string {
  const chances = LOOT_RARITY.map((r, i) => (i < minRarity ? 0 : r.chance));
  let roll = rng() * chances.reduce((a, b) => a + b, 0);
  let rarity = minRarity;
  for (let i = 0; i < chances.length; i++) {
    if (roll < chances[i]) { rarity = i; break; }
    roll -= chances[i];
  }
  const options = LOOT.filter((l) => l.zone === zone && l.rarity === rarity);
  return options[Math.floor(rng() * options.length)].id;
}

/** Distance from a point to the edge of a rock ledge (negative = inside). */
export function ledgeGap(l: Ledge, x: number, y: number): number {
  const nx = Math.max(l.x1, Math.min(l.x2, x));
  return Math.hypot(x - nx, y - l.y) - l.r;
}

/**
 * Gear for a blue chest, one of the two items: always one level above the best piece owned in that slot, worn or not, and never above the
 * level of the zone. Undefined when nothing better is left. Suits are only sold, because they open new zones.
 */
export function rollGear(owned: GearLevels, zone: number, rng: Rng): GearPiece | undefined {
  const cap = Math.min(MAX_GEAR_LEVEL, zone + 1);
  const slots = SLOTS.filter((s) => s !== 'suit' && owned[s] < cap);
  const slot = slots[Math.floor(rng() * slots.length)];
  return slot && { slot, level: owned[slot] + 1, alt: rng() < 0.5 };
}

function makeLedges(rng: Rng): Ledge[] {
  const out: Ledge[] = [];
  const cell = WORLD_WIDTH / 4;
  for (let y = 330; y < BUILT_BOTTOM - 130; y += 230) {
    for (let c = 0; c < 4; c++) {
      if (rng() > 0.62) continue;
      const half = 38 + rng() * 52;
      const r = 24 + rng() * 12;
      let x = cell * (c + 0.5) + (rng() - 0.5) * 90;
      // The anchor rope always hangs in open water, so there is always a way down and up.
      const clear = half + r + 95;
      if (Math.abs(x - ROPE_X) < clear) x = ROPE_X + (x < ROPE_X ? -clear : clear);
      out.push({ x1: x - half, x2: x + half, y: y + (rng() - 0.5) * 110, r, look: Math.floor(rng() * 1000) });
    }
  }
  return out;
}

export function makeDive(gear: GearLevels, startDepth: number, unlocked: number[], found: string[], rng: Rng = Math.random, owned: GearLevels = gear): Dive {
  const ledges = makeLedges(rng);
  const openSpot = () => {
    for (;;) {
      // The square root puts a bit more loot deeper down, where it costs more air to reach.
      const y = 150 + Math.sqrt(rng()) * (BUILT_BOTTOM - 210);
      const x = 110 + rng() * (WORLD_WIDTH - 220);
      if (ledges.every((l) => ledgeGap(l, x, y) > DIVER_R + 24)) return { x, y };
    }
  };
  // Kept away from the side cliffs, which can cover the end of a ledge.
  const onLedge = (l: Ledge) => ({ x: Math.max(100, Math.min(WORLD_WIDTH - 100, l.x1 + rng() * (l.x2 - l.x1))), y: l.y - l.r - 17 });
  const pick = () => ledges[Math.floor(rng() * ledges.length)];

  const chests: Chest[] = [];
  for (const l of [...ledges].sort((a, b) => b.y - a.y).filter((_, i) => i % 3 === 1).slice(0, CHESTS_PER_DIVE)) {
    chests.push({ x: (l.x1 + l.x2) / 2, y: l.y - l.r - 14, id: rollLoot(0, rng, 1), blue: false, hold: 0, open: false });
  }
  const blue = rng() < GEAR_CHEST_CHANCE;
  const free = ledges.filter((l) => !chests.some((o) => ledgeGap(l, o.x, o.y) < 30));
  if (blue && free.length > 0) {
    const l = free[Math.floor(rng() * free.length)];
    chests.push({ x: (l.x1 + l.x2) / 2, y: l.y - l.r - 14, id: '', blue: true, gear: rollGear(owned, 0, rng), hold: 0, open: false });
  }
  const loot: Loot[] = [];
  while (loot.length < LOOT_PER_DIVE) {
    const floating = rng() < 0.5 || ledges.length === 0;
    const p = floating ? openSpot() : onLedge(pick());
    if (loot.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 60) || chests.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 50)) {
      if (rng() < 0.9) continue; // allow a rare close pair rather than ever looping forever
    }
    loot.push({ ...p, id: rollLoot(0, rng), floating, taken: false });
  }
  const coinSpots: Coin[] = [];
  while (coinSpots.length < COINS_PER_DIVE) {
    const p = openSpot();
    for (let i = 0; i < 3; i++) coinSpots.push({ x: p.x + (i - 1) * 30, y: p.y + Math.abs(i - 1) * 8, taken: false });
  }
  const schools: School[] = Array.from({ length: 7 }, (_, i) => ({
    x: rng() * WORLD_WIDTH, y: 140 + ((i + rng()) / 7) * (BUILT_BOTTOM - 200), dir: rng() < 0.5 ? -1 : 1, look: i % 3, scare: 0,
  }));

  const x = ROPE_X + 50; // beside the rope
  const y = startDepth > 0 ? yAtDepth(startDepth) : SURFACE_Y;
  const stats = statsOf(gear);
  const { hp: maxHp, air: maxAir } = stats;
  return {
    gear, stats, chestTime: CHEST_SECONDS / (stats.hands / 100), t: 0, x, y, vx: 0, vy: 0, ix: 0, iy: 0, reach: null, hurtAt: -9, hp: maxHp, maxHp, air: maxAir, maxAir,
    bag: [], bagMax: stats.bag, coins: 0, maxDepth: startDepth, zone: -1,
    unlocked: [...unlocked], found: new Set(found), newFinds: [], gearFound: [],
    ledges, loot, coinSpots, chests, schools, bubbles: [],
    left: false, canGoHome: false, over: null, lost: [], events: [],
    hurtTimer: 0, bubbleTimer: 0, fullTimer: 0, startX: x, startY: y,
  };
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

/** Zero health: half of the bag, picked at random, is lost. */
export function rescue(d: Dive, rng: Rng = Math.random) {
  for (let n = Math.floor(d.bag.length / 2); n > 0; n--) {
    d.lost.push(...d.bag.splice(Math.floor(rng() * d.bag.length), 1));
  }
  d.over = 'rescued';
}

/** Move the dive forward by dt seconds. ix, iy is the joystick, each from -1 to 1. */
export function step(d: Dive, ix: number, iy: number, dt: number, rng: Rng = Math.random) {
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
  let wantY = iy * speed * (1 + d.stats.lift / 100);
  // Unfinished water: a visible upward current that gets stronger the deeper you push.
  if (d.y > BUILT_BOTTOM) wantY -= ((d.y - BUILT_BOTTOM) / 260) * speed * 1.5;
  d.vx += (ix * speed - d.vx) * ease;
  d.vy += (wantY - d.vy) * ease;
  d.x += d.vx * dt;
  d.y += d.vy * dt;

  // Rocks and cliffs
  for (const l of d.ledges) {
    const nx = Math.max(l.x1, Math.min(l.x2, d.x));
    const dx = d.x - nx, dy = d.y - l.y;
    const dist = Math.hypot(dx, dy) || 0.001;
    const push = l.r + DIVER_R - dist;
    if (push > 0) { d.x += (dx / dist) * push; d.y += (dy / dist) * push; }
  }
  d.x = Math.max(wallLeft(d.y) + DIVER_R, Math.min(wallRight(d.y) - DIVER_R, d.x));
  if (d.y < SURFACE_Y) { d.y = SURFACE_Y; d.vy = Math.max(0, d.vy); }

  const depth = depthAt(d.y);
  d.maxDepth = Math.max(d.maxDepth, depth);
  const zone = zoneAt(d.y);
  if (zone !== d.zone && zone < BUILT_ZONES) { d.zone = zone; d.events.push({ type: 'zone', zone }); }

  // Air and health
  const atSurface = d.y < SURFACE_ZONE;
  const before = d.air;
  if (atSurface) {
    d.air = Math.min(d.maxAir, d.air + d.maxAir * SURFACE_REFILL * (d.gear.breathing > 0 ? SNORKEL_REFILL_BONUS : 1) * dt);
  } else {
    d.air = Math.max(0, d.air - dt);
    if (before > d.maxAir * 0.3 && d.air <= d.maxAir * 0.3) d.events.push({ type: 'lowAir' });
    if (before > 0 && d.air === 0) d.events.push({ type: 'noAir' });
    if (d.air === 0) {
      d.hp = Math.max(0, d.hp - d.maxHp * DROWN_DAMAGE * dt);
      d.hurtTimer -= dt;
      if (d.hurtTimer <= 0) { d.events.push({ type: 'hurt' }); d.hurtTimer = 1; d.hurtAt = d.t; }
    }
  }

  // Picking things up
  d.fullTimer -= dt;
  const reach = (DIVER_R + 20) * (d.stats.reach / 100);
  for (const l of d.loot) {
    if (!l.taken && Math.hypot(l.x - d.x, l.y - d.y) < reach) {
      l.taken = takeItem(d, l.id);
      if (l.taken) d.reach = { x: l.x, y: l.y, t: d.t };
    }
  }
  for (const c of d.coinSpots) {
    if (!c.taken && Math.hypot(c.x - d.x, c.y - d.y) < DIVER_R + 18) {
      c.taken = true;
      d.reach = { x: c.x, y: c.y, t: d.t };
      d.coins += COIN_VALUE[0];
      d.events.push({ type: 'coin', amount: COIN_VALUE[0] });
    }
  }
  for (const c of d.chests) {
    if (c.open) continue;
    const near = Math.hypot(c.x - d.x, c.y - d.y) < DIVER_R + 48;
    if (near) d.reach = { x: c.x, y: c.y, t: d.t };
    c.hold = near ? c.hold + dt : Math.max(0, c.hold - dt * 2);
    if (c.hold >= d.chestTime) {
      if (c.gear) {
        c.open = true;
        d.gearFound.push(c.gear);
        d.events.push({ type: 'gear', piece: c.gear });
      } else if (c.blue) {
        c.open = true;
        d.coins += ZONE_INCOME[0];
        d.events.push({ type: 'treasure', amount: ZONE_INCOME[0] });
      } else if (takeItem(d, c.id)) {
        c.open = true;
        d.coins += CHEST_COINS[0];
        d.events.push({ type: 'coin', amount: CHEST_COINS[0] });
      } else c.hold = d.chestTime;
    }
  }

  // Checkpoints and going home
  let atCheckpoint = false;
  for (const m of CHECKPOINTS) {
    if (m > SUIT_SAFE_DEPTH[d.gear.suit] || Math.hypot(ROPE_X - d.x, yAtDepth(m) - d.y) > 75) continue;
    if (!d.unlocked.includes(m)) { d.unlocked.push(m); d.events.push({ type: 'checkpoint', depth: m }); d.left = true; }
    atCheckpoint = true;
  }
  if (Math.hypot(d.x - d.startX, d.y - d.startY) > 160) d.left = true;
  d.canGoHome = d.left && (atSurface || atCheckpoint);

  // Decoration that moves: fish and bubbles
  for (const s of d.schools) {
    const near = Math.hypot(s.x - d.x, s.y - d.y) < 110;
    s.scare = Math.max(0, Math.min(1, s.scare + (near ? dt * 4 : -dt * 0.7)));
    s.x += s.dir * (26 + s.scare * 120) * dt;
    if (s.x < -120) s.x = WORLD_WIDTH + 100;
    if (s.x > WORLD_WIDTH + 120) s.x = -100;
  }
  d.bubbleTimer -= dt;
  if (d.bubbleTimer <= 0 && !atSurface) {
    d.bubbleTimer = 0.35 + rng() * 0.7;
    d.bubbles.push({ x: d.x + (rng() - 0.5) * 16, y: d.y - 14, r: 2 + rng() * 4, age: 0 });
  }
  for (const b of d.bubbles) { b.age += dt; b.y -= (45 + b.r * 6) * dt; b.x += Math.sin(b.age * 5 + b.r) * 14 * dt; }
  // The oldest bubble is always first
  while (d.bubbles.length > 0 && (d.bubbles[0].age >= 5 || d.bubbles[0].y <= 0)) d.bubbles.shift();

  if (d.hp <= 0) rescue(d, rng);
}

export const bagValue = (ids: string[]) => ids.reduce((sum, id) => sum + LOOT_BY_ID[id].value, 0);
