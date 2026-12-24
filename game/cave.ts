// Builds one cave: a grid of rooms joined by a random maze, so every room can always be reached and left.
import { FOES } from '../data/foes.ts';
import { ZONE_INCOME } from '../data/tuning.ts';
import { ZONES } from '../data/zones.ts';
import { ROCKS, rollLoot, type Chest, type Coin, type Hazard, type Ledge, type Loot, type Prop, type Rng } from './dive.ts';
import { newFoe, type Foe } from './foes.ts';

export const CELL = 440; // size of one room
export const WALL_R = 32;
const GAP = 178; // width of a doorway
// The two pieces of wall beside a doorway, for the three places it can be
const STUBS = [[60, 440 - 60 - GAP - 2 * WALL_R], [99, 99], [440 - 60 - GAP - 2 * WALL_R, 60]] as const;
export const WALL_LENGTHS = [CELL, 60, 99, 440 - 60 - GAP - 2 * WALL_R];

export const CAVES = [
  { name: 'Sea Grotto', cols: 3, rows: 3 }, { name: 'Coral Tunnels', cols: 4, rows: 3 }, { name: 'Sunken Ship', cols: 4, rows: 4 },
  { name: 'Blue Hole', cols: 3, rows: 6 }, { name: 'Crystal Cavern', cols: 5, rows: 4 }, { name: 'Lost City Ruins', cols: 5, rows: 5 },
  { name: 'Ice Caves', cols: 5, rows: 4 }, { name: 'Blue Vault', cols: 4, rows: 6 }, { name: 'Frozen Tomb', cols: 5, rows: 5 },
  { name: 'Ash Caves', cols: 6, rows: 4 }, { name: 'Old Forge', cols: 5, rows: 5 }, { name: 'Magma Tubes', cols: 4, rows: 7 },
  { name: 'Crypts', cols: 6, rows: 4 }, { name: 'The Hollow', cols: 6, rows: 5 }, { name: 'King\'s Halls', cols: 6, rows: 6 },
  // The submarines, one for each ocean: long and low, with locked rooms
  { name: 'Submarine K-19', cols: 6, rows: 2 }, { name: 'Submarine K-41', cols: 7, rows: 2 }, { name: 'Submarine U-977', cols: 7, rows: 2 }, { name: 'The Last Signal', cols: 8, rows: 2 },
];
export const WRECK = ZONES.length; // the submarines come after the caves of all zones
/** What shuts the treasure room of a cave. */
const GATE: Record<number, 'lock' | 'switch'> = { 2: 'lock', 5: 'switch', 7: 'lock', 8: 'switch', 10: 'lock', 11: 'switch', 12: 'lock', 14: 'switch' };
type Room = 'shelf' | 'spikes' | 'falling' | 'mud' | 'flow' | 'foe' | 'vent' | 'open';
/** Which rooms a cave is made of. */
const ROOMS: Room[][] = [
  ['shelf', 'open', 'shelf', 'mud', 'foe'], ['shelf', 'foe', 'foe', 'spikes', 'mud'], ['shelf', 'foe', 'falling', 'mud', 'open'],
  ['flow', 'flow', 'spikes', 'shelf', 'foe'], ['shelf', 'foe', 'spikes', 'falling', 'open'], ['vent', 'vent', 'foe', 'falling', 'spikes', 'shelf'],
  ['falling', 'spikes', 'foe', 'shelf', 'flow'], ['flow', 'falling', 'foe', 'spikes', 'shelf'], ['falling', 'foe', 'foe', 'spikes', 'flow'],
  ['vent', 'mud', 'foe', 'shelf', 'mud'], ['vent', 'vent', 'foe', 'falling', 'mud'], ['vent', 'vent', 'foe', 'flow', 'spikes'],
  ['mud', 'foe', 'spikes', 'falling', 'foe'], ['flow', 'foe', 'mud', 'spikes', 'foe'], ['foe', 'foe', 'spikes', 'falling', 'vent', 'flow'],
];
const SUB_ROOMS: Room[] = ['foe', 'open', 'foe', 'spikes', 'mud', 'open'];

export interface CaveMap {
  place: number; sub: boolean; // place = its number in CAVES
  zone: number; cols: number; rows: number; start: { x: number; y: number }; treasure: { x: number; y: number };
  ledges: Ledge[]; loot: Loot[]; coinSpots: Coin[]; chests: Chest[]; foes: Foe[]; props: Prop[]; hazards: Hazard[];
}

/** `prize` = this is the submarine of the zone's ocean, and that is what lies in the captain's room. */
export function makeCave(zone: number, rng: Rng, prize?: string): CaveMap {
  const sub = prize !== undefined, place = sub ? WRECK + ZONES[zone].ocean : zone;
  const { cols, rows } = CAVES[place], n = cols * rows;
  const pick = <T>(list: readonly T[]) => list[Math.floor(rng() * list.length)];
  const col = (c: number) => c % cols, row = (c: number) => Math.floor(c / cols);
  const mid = (c: number) => ({ x: (col(c) + 0.5) * CELL, y: (row(c) + 0.5) * CELL });
  const around = (c: number) => [col(c) > 0 ? c - 1 : -1, col(c) < cols - 1 ? c + 1 : -1, row(c) > 0 ? c - cols : -1, row(c) < rows - 1 ? c + cols : -1].filter((x) => x >= 0);
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

  // The maze: walk to random new rooms, and step back when stuck
  const begin = Math.floor(cols / 2), doors = new Set<string>(), far = new Map([[begin, 0]]), way = [begin];
  while (way.length > 0) {
    const at = way[way.length - 1], next = around(at).filter((c) => !far.has(c));
    if (next.length === 0) { way.pop(); continue; }
    const to = pick(next);
    doors.add(key(at, to)); far.set(to, far.get(at)! + 1); way.push(to);
  }
  const exits = (c: number) => around(c).filter((o) => doors.has(key(c, o)));
  const treasure = [...far].sort((a, b) => b[1] - a[1])[0][0];
  const ends = [...far.keys()].filter((c) => c !== begin && c !== treasure && exits(c).length === 1);
  if (sub && ends.length < 1) return makeCave(zone, rng, prize); // it needs a second room to lock
  const secret = !sub && ends.length > 1 ? pick(ends) : -1, locked = sub ? pick(ends) : -1;

  const ledges: Ledge[] = [], loot: Loot[] = [], coinSpots: Coin[] = [], chests: Chest[] = [], foes: Foe[] = [], props: Prop[] = [], hazards: Hazard[] = [];
  const wall = (x1: number, y1: number, x2: number, y2: number, gate?: Ledge['gate']) => ledges.push({ x1, x2, y: y1, y2, r: gate ? 22 : WALL_R, look: Math.floor(rng() * 1000), shape: -1, zone: sub ? WRECK : zone, gate });
  const edge = (x: number, y: number, down: boolean, door: boolean, gate?: Ledge['gate']) => {
    const along = (a: number, b: number, g?: Ledge['gate']) => (down ? wall(x, y + a, x, y + b, g) : wall(x + a, y, x + b, y, g));
    if (!door) { along(0, CELL); return; }
    const [a, b] = pick(STUBS);
    along(0, a); along(CELL - b, CELL);
    if (gate) along(a + WALL_R, CELL - b - WALL_R, gate);
  };
  const gateOf = (a: number, b: number): Ledge['gate'] => {
    if (a === secret || b === secret) return 'rock';
    if (a === locked || b === locked) return 'lock';
    if (a === treasure || b === treasure) return sub ? 'lock' : GATE[zone];
    return undefined;
  };
  for (let c = 0; c < n; c++) {
    const x = col(c) * CELL, y = row(c) * CELL;
    if (row(c) === 0) edge(x, 0, false, false);
    if (col(c) === 0) edge(0, y, true, false);
    edge(x + CELL, y, true, col(c) < cols - 1 && doors.has(key(c, c + 1)), gateOf(c, c + 1));
    edge(x, y + CELL, false, row(c) < rows - 1 && doors.has(key(c, c + cols)), gateOf(c, c + cols));
  }

  props.push({ kind: 'exit', ...mid(begin), hold: 0, used: false });
  // Rooms for special things: not the first one, not the treasure, not the secret one
  const free = [...far.keys()].filter((c) => c !== begin && c !== treasure && c !== secret && c !== locked).sort(() => rng() - 0.5);
  const special = (kind: Prop['kind']) => { const c = free.pop(); if (c !== undefined) { const m = mid(c); props.push({ kind, x: m.x, y: kind === 'pocket' ? m.y - CELL / 2 + WALL_R + 26 : m.y, hold: 0, used: false }); } return c; };
  if (sub || GATE[zone] === 'lock') special('key');
  if (!sub && GATE[zone] === 'switch') { special('switch'); special('switch'); }
  special('pocket');
  if (!sub) special('drawing');
  const seen = new Set(free);
  const lurkers = FOES.filter((k) => k.zone === zone && !k.boss && (zone < 2 ? k.style !== 'drift' : true) && k.r < 50);
  for (const c of far.keys()) {
    if (c === begin) continue;
    const { x, y } = mid(c);
    const put = (n: number, best = 0) => { for (let i = 0; i < n; i++) loot.push({ x: x + (rng() - 0.5) * 230, y: y + (rng() - 0.5) * 200, id: rollLoot(zone, rng, best, true), floating: true, taken: false }); };
    // Any key fits any lock, so both locked rooms hold another key
    if (sub && (c === treasure || c === locked)) props.push({ kind: 'key', x: x - 90, y: y - 60, hold: 0, used: false });
    if (c === locked) { chests.push({ x, y: y + 40, id: rollLoot(zone, rng, 3), blue: false, hold: 0, open: false, zone, rich: Math.round(ZONE_INCOME[zone] * 0.2) }); put(2, 1); continue; }
    if (c === treasure) {
      chests.push({ x, y: y + 40, id: prize ?? rollLoot(zone, rng, 2, true), blue: false, hold: 0, open: false, zone, rich: Math.round(ZONE_INCOME[zone] * 0.25) });
      put(3, 1);
      continue;
    }
    if (c === secret) { chests.push({ x, y: y + 40, id: rollLoot(zone, rng, 2, true), blue: false, hold: 0, open: false, zone, rich: Math.round(ZONE_INCOME[zone] * 0.1) }); continue; }
    put(rng() < 0.75 ? 1 : 0);
    if (!seen.has(c)) continue;
    const room = pick(sub ? SUB_ROOMS : ROOMS[zone]), floor = y + CELL / 2 - WALL_R;
    if (room === 'shelf') { const shape = Math.floor(rng() * 5), [half, r] = ROCKS[shape]; ledges.push({ x1: x - half, x2: x + half, y: y + 30, r, look: Math.floor(rng() * 1000), shape, zone }); loot.push({ x, y: y + 30 - r - 17, id: rollLoot(zone, rng, 0, true), floating: false, taken: false }); }
    if (room === 'open') for (let i = 0; i < 3; i++) coinSpots.push({ x: x + (i - 1) * 32, y, taken: false });
    if (room === 'spikes') hazards.push({ kind: 'spikes', x, y: floor - 14, w: 130, h: 34, t: 0, on: true, vx: 0, vy: 0 });
    if (room === 'falling') hazards.push({ kind: 'falling', x, y: y - CELL / 2 + WALL_R + 30, w: 90, h: 0, t: -1, on: false, vx: 0, vy: 0 });
    if (room === 'mud') hazards.push({ kind: 'mud', x, y, w: 300, h: 300, t: rng() * 9, on: true, vx: 0, vy: 0 });
    if (room === 'flow') { const down = rng() < 0.5; hazards.push({ kind: 'flow', x, y, w: 330, h: 370, t: 0, on: true, vx: 0, vy: down ? 150 : -150 }); }
    if (room === 'vent') hazards.push({ kind: 'vent', x: x + (rng() - 0.5) * 160, y: floor, w: 70, h: 300, t: rng() * 4, on: false, vx: 0, vy: 0 });
    if (room === 'foe') foes.push(newFoe(pick(lurkers).id, x + (rng() - 0.5) * 120, y + (rng() - 0.5) * 100, rng));
  }
  // Loot must not be inside a shelf
  for (const o of loot) if (o.floating) for (const l of ledges) if (l.shape >= 0 && Math.abs(o.y - l.y) < l.r + 24 && o.x > l.x1 - l.r - 20 && o.x < l.x2 + l.r + 20) o.y = l.y - l.r - 60;
  return { place, sub, zone, cols, rows, start: mid(begin), treasure: mid(treasure), ledges, loot, coinSpots, chests, foes, props, hazards };
}
