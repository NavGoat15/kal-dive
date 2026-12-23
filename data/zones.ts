// The six zones and the checkpoints. The meters shown are not real distance:
// each zone is as tall as a diver with matching gear can swim in SECONDS_TO_CROSS.
import { GEAR } from './gear.ts';
import { BASE_SPEED } from './tuning.ts';

export const ZONES = [
  { name: 'Storm Shallows', from: 0, to: 10, top: '#4C6568', bottom: '#28434C' },
  { name: 'Dead Reef', from: 10, to: 30, top: '#28434C', bottom: '#1C3843' },
  { name: 'Shipwreck Coast', from: 30, to: 70, top: '#1C3843', bottom: '#142E3A' },
  { name: 'The Drop-Off', from: 70, to: 200, top: '#142E3A', bottom: '#0E2632' },
  { name: 'Twilight Zone', from: 200, to: 700, top: '#0E2632', bottom: '#0A1A24' },
  { name: 'Midnight Trench', from: 700, to: 2000, top: '#0A1A24', bottom: '#04090D' },
];

export const CHECKPOINTS = [10, 30, 70, 120, 200, 400, 700, 1200];

/** How dark each zone is where it starts, and at the very bottom. 0 = daylight, 1 = black. */
export const DARK = [0, 0.04, 0.3, 0.62, 0.86, 0.95, 0.98];
export function darkAt(y: number) {
  const i = zoneAt(y);
  return DARK[i] + (DARK[i + 1] - DARK[i]) * Math.max(0, Math.min(1, (y - ZONE_Y[i]) / (ZONE_Y[i + 1] - ZONE_Y[i])));
}

const SECONDS_TO_CROSS = 12.5;

// World y where each zone starts, plus the bottom of the last one.
export const ZONE_Y: number[] = [0];
ZONES.forEach((_, i) => {
  const lv = i + 1;
  const speed = BASE_SPEED * (GEAR.fins.values[lv] / 100) * (1 + GEAR.buoyancy.values[lv] / 100);
  ZONE_Y.push(ZONE_Y[i] + speed * SECONDS_TO_CROSS);
});

// The sea gets wider on the way down: half its width where each zone starts, and at the very bottom.
const HALF = [1000, 1150, 1450, 1750, 2050, 2300, 2500];
export const WORLD_WIDTH = 5200;
export const CENTER = WORLD_WIDTH / 2;
export const CLIFF_TILE = 560; // the cliffs are made of pieces this tall; a piece is slanted to follow the width

function halfAt(y: number) {
  const i = zoneAt(y);
  return HALF[i] + (HALF[i + 1] - HALF[i]) * Math.max(0, Math.min(1, (y - ZONE_Y[i]) / (ZONE_Y[i + 1] - ZONE_Y[i])));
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
  let i = 0;
  while (i < ZONES.length - 1 && y >= ZONE_Y[i + 1]) i++;
  return i;
}

export function depthAt(y: number): number {
  const i = zoneAt(y);
  const f = Math.max(0, (y - ZONE_Y[i]) / (ZONE_Y[i + 1] - ZONE_Y[i]));
  return ZONES[i].from + f * (ZONES[i].to - ZONES[i].from);
}

export function yAtDepth(m: number): number {
  let i = 0;
  while (i < ZONES.length - 1 && m > ZONES[i].to) i++;
  const z = ZONES[i];
  return ZONE_Y[i] + ((m - z.from) / (z.to - z.from)) * (ZONE_Y[i + 1] - ZONE_Y[i]);
}
