// The four oceans, their zones and the checkpoints. Zones are numbered through all oceans: 0 to 5 is the first ocean, 6 to 8 the second...
// The meters shown are not real distance: each zone is as tall as a diver with matching gear can swim in `cross` seconds.
import { GEAR } from './gear.ts';
import { BASE_SPEED } from './tuning.ts';

/** `suit` = the suit level that is safe here; creatures are measured against it. `dark` = where the zone starts: 0 is daylight, 1 is black. */
interface Zone { name: string; ocean: number; from: number; to: number; top: string; bottom: string; suit: number; half: number; dark: number }
const zone = (ocean: number, name: string, from: number, to: number, top: string, bottom: string, suit: number, half: number, dark: number): Zone => ({ name, ocean, from, to, top, bottom, suit, half, dark });
export const ZONES: Zone[] = [
  zone(0, 'Storm Shallows', 0, 10, '#4C6568', '#28434C', 1, 1000, 0),
  zone(0, 'Dead Reef', 10, 30, '#28434C', '#1C3843', 2, 1150, 0.04),
  zone(0, 'Shipwreck Coast', 30, 70, '#1C3843', '#142E3A', 3, 1450, 0.3),
  zone(0, 'The Drop-Off', 70, 200, '#142E3A', '#0E2632', 4, 1750, 0.62),
  zone(0, 'Twilight Zone', 200, 500, '#0E2632', '#0A1A24', 5, 2050, 0.86),
  zone(0, 'Midnight Trench', 500, 1000, '#0A1A24', '#04090D', 6, 2300, 0.95),
  zone(1, 'Broken Ice', 0, 200, '#8FB4C0', '#3E6C80', 6, 1900, 0.02),
  zone(1, 'Glacier Halls', 200, 700, '#3E6C80', '#173A50', 7, 2150, 0.42),
  zone(1, 'White Silence', 700, 1600, '#173A50', '#07141F', 7, 2350, 0.84),
  zone(2, 'Ash Waters', 0, 400, '#6E5A4E', '#4A3430', 7, 1900, 0.12),
  zone(2, 'Boiling Fields', 400, 1200, '#4A3430', '#30191A', 8, 2150, 0.55),
  zone(2, 'The Caldera', 1200, 2600, '#30191A', '#120708', 8, 2350, 0.86),
  zone(3, 'Graveyard Water', 0, 600, '#3E4A46', '#22303A', 8, 1900, 0.3),
  zone(3, 'The Silent Plain', 600, 1900, '#22303A', '#161528', 9, 2150, 0.72),
  zone(3, 'The Drowned Throne', 1900, 4000, '#161528', '#07040E', 9, 2350, 0.93),
];

/** `gear` = the gear level made for this ocean's deep part. `sub` = the zone of its submarine wreck. `mist` = the color of far water. */
export const OCEANS = [
  { name: 'Storm Coast', about: 'Your home water. Every diver starts here.', gear: 6, first: 0, last: 5, lamps: [10, 30, 70, 120, 200, 350, 500, 700], sub: 3, mist: '#0E2A33', sky: '#1C2A30', color: '#6E9AA6' },
  { name: 'Frozen Sea', about: 'Broken ice above, old giants below.', gear: 7, first: 6, last: 8, lamps: [100, 200, 450, 700, 1100], sub: 7, mist: '#1A4254', sky: '#4A6470', color: '#8FC9DC' },
  { name: 'Burning Deep', about: 'The sea floor is on fire.', gear: 8, first: 9, last: 11, lamps: [200, 400, 800, 1200, 1800], sub: 10, mist: '#2E1A18', sky: '#3A2826', color: '#D98A62' },
  { name: 'Black Ocean', about: 'Nobody has ever come back from its floor.', gear: 9, first: 12, last: 14, lamps: [300, 600, 1200, 1900, 2800], sub: 13, mist: '#141A26', sky: '#14181E', color: '#A08AD0' },
];
/** The darkness on the floor of each ocean. */
const FLOOR_DARK = [0.98, 0.97, 0.97, 0.985], FLOOR_HALF = 2500;
export const isFirst = (z: number) => OCEANS[ZONES[z].ocean].first === z;
const isLast = (z: number) => OCEANS[ZONES[z].ocean].last === z;
export const floorOf = (ocean: number) => ZONES[OCEANS[ocean].last].to;

const CROSS = [12.5, 15, 15, 15];

/** World y where each zone starts and ends. Every ocean has its own surface at y = 0. */
export const ZONE_Y: number[] = [], ZONE_END: number[] = [];
ZONES.forEach((z, i) => {
  const speed = BASE_SPEED * (GEAR.fins.values[z.suit] / 100) * (1 + GEAR.buoyancy.values[z.suit] / 100);
  ZONE_Y.push(isFirst(i) ? 0 : ZONE_END[i - 1]);
  ZONE_END.push(ZONE_Y[i] + speed * CROSS[z.ocean]);
});

/** The ocean all functions below are about. A dive sets it before it does anything, see `step` and `drawDive`. */
let now = 0;
export const sail = (ocean: number) => { now = ocean; };
export const lamps = () => OCEANS[now].lamps;
/** The y of the sea floor. */
export const seaFloor = () => ZONE_END[OCEANS[now].last];

/** 0 = the start of the zone, 1 = its end, and never more or less. */
const part = (y: number, i: number) => Math.max(0, Math.min(1, (y - ZONE_Y[i]) / (ZONE_END[i] - ZONE_Y[i])));
export function darkAt(y: number) {
  const i = zoneAt(y), end = isLast(i) ? FLOOR_DARK[now] : ZONES[i + 1].dark;
  return ZONES[i].dark + (end - ZONES[i].dark) * part(y, i);
}

export const WORLD_WIDTH = 5200;
export const CENTER = WORLD_WIDTH / 2;
export const CLIFF_TILE = 560; // the cliffs are made of pieces this tall; a piece is slanted to follow the width

// The sea gets wider on the way down
function halfAt(y: number) {
  const i = zoneAt(y), end = isLast(i) ? FLOOR_HALF : ZONES[i + 1].half;
  return ZONES[i].half + (end - ZONES[i].half) * part(y, i);
}
/** Half the width of the sea, straight between the ends of each cliff piece. */
export function halfWidth(y: number) {
  const k = Math.floor(y / CLIFF_TILE), f = y / CLIFF_TILE - k;
  return halfAt(k * CLIFF_TILE) * (1 - f) + halfAt((k + 1) * CLIFF_TILE) * f;
}
/** How far the rock sticks out, the same on every cliff piece. */
export const bulge = (y: number) => { const a = (y / CLIFF_TILE) * Math.PI * 2; return 34 + 20 * Math.sin(a) + 12 * Math.sin(a * 3 + 1); };
export const wallLeft = (y: number) => CENTER - halfWidth(y) + bulge(y);
export const wallRight = (y: number) => CENTER + halfWidth(y) - bulge(y - CLIFF_TILE / 2);

export function zoneAt(y: number): number {
  const { first, last } = OCEANS[now];
  let i = first;
  while (i < last && y >= ZONE_END[i]) i++;
  return i;
}
/** The zone of a depth in any ocean. */
export function zoneOf(ocean: number, m: number): number {
  const { first, last } = OCEANS[ocean];
  let i = first;
  while (i < last && m > ZONES[i].to) i++;
  return i;
}

export function depthAt(y: number): number {
  const i = zoneAt(y);
  return ZONES[i].from + Math.max(0, (y - ZONE_Y[i]) / (ZONE_END[i] - ZONE_Y[i])) * (ZONES[i].to - ZONES[i].from);
}

export function yAtDepth(m: number): number {
  const i = zoneOf(now, m), z = ZONES[i];
  return ZONE_Y[i] + ((m - z.from) / (z.to - z.from)) * (ZONE_END[i] - ZONE_Y[i]);
}

/** The ocean a suit is made for. */
export const suitSea = (suit: number) => OCEANS.findIndex((o) => o.gear >= suit);
/** How deep a suit is safe in an ocean, in meters. */
export function safeDepth(suit: number, ocean: number): number {
  let m = ocean ? 10 : ZONES[0].to;
  for (let i = OCEANS[ocean].first; i <= OCEANS[ocean].last; i++) if (ZONES[i].suit <= suit) m = ZONES[i].to;
  return m;
}
