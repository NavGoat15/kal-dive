// The six zones and the checkpoints. The meters shown are not real distance:
// each zone is as tall as a diver with matching gear can swim in SECONDS_TO_CROSS.
import { GEAR } from './gear.ts';
import { BASE_SPEED } from './tuning.ts';

export const ZONES = [
  { name: 'Sunny Shallows', from: 0, to: 10, top: '#6FE9E4', bottom: '#1FB4CC' },
  { name: 'Coral Reef', from: 10, to: 30, top: '#1FB4CC', bottom: '#1583B4' },
  { name: 'Shipwreck Coast', from: 30, to: 70, top: '#1583B4', bottom: '#0F5487' },
  { name: 'The Drop-Off', from: 70, to: 200, top: '#0F5487', bottom: '#0A2F58' },
  { name: 'Twilight Zone', from: 200, to: 700, top: '#0A2F58', bottom: '#071831' },
  { name: 'Midnight Trench', from: 700, to: 2000, top: '#071831', bottom: '#02060F' },
];

export const CHECKPOINTS = [10, 30, 70, 120, 200, 400, 700, 1200];

// Zones that are finished in this version. Water below them says "coming soon".
export const BUILT_ZONES = 1;

const SECONDS_TO_CROSS = 12.5;

// World y where each zone starts, plus the bottom of the last one.
export const ZONE_Y: number[] = [0];
ZONES.forEach((_, i) => {
  const lv = i + 1;
  const speed = BASE_SPEED * (GEAR.fins.values[lv] / 100) * (1 + GEAR.buoyancy.values[lv] / 100);
  ZONE_Y.push(ZONE_Y[i] + speed * SECONDS_TO_CROSS);
});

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
