// All creatures: numbers only. Their pictures are in art/creatures.ts, their behavior in game/foes.ts.
import { GEAR } from './gear.ts';

/** drift: floats, stings on touch. still: sits, stings on touch. guard: attacks near its place. hunt: follows you. ambush: hides, then strikes. */
export type Style = 'drift' | 'still' | 'guard' | 'hunt' | 'ambush';
export interface FoeKind {
  id: string; name: string; zone: number; boss?: boolean;
  style: Style; r: number; hits: number; // hits = blows with a weapon of this zone's level
  sight: number; warn: number; // warn = seconds of clear warning before an attack
  count: number; // in each dive
  sting?: boolean; // gloves protect fully against stings, half against bites
  shark?: boolean; glow?: string;
}

/** Health lost for each hit, by zone. */
export const ZONE_DAMAGE = [10, 18, 30, 45, 70, 100];

const f = (id: string, name: string, zone: number, style: Style, r: number, hits: number, sight: number, warn: number, count: number, more: Partial<FoeKind> = {}): FoeKind => ({ id, name, zone, style, r, hits, sight, warn, count, ...more });
export const FOES: FoeKind[] = [
  f('jelly', 'Ghost Jellyfish', 0, 'drift', 24, 3, 0, 0, 5, { sting: true, glow: '#8FB8C8' }),
  f('urchin', 'Iron Urchin', 0, 'still', 22, 3, 0, 0, 5, { sting: true }),
  f('crab', 'Scrap Crab', 0, 'guard', 26, 3, 230, 0.8, 4),
  f('lionfish', 'Lionfish', 1, 'guard', 26, 3, 210, 0.75, 6, { sting: true }),
  f('stingray', 'Stingray', 1, 'guard', 34, 4, 260, 0.7, 5, { sting: true }),
  f('moray', 'Moray Eel', 1, 'ambush', 26, 4, 230, 0.6, 6),
  f('barracuda', 'Barracuda', 2, 'hunt', 24, 3, 420, 0.55, 6),
  f('reefshark', 'Reef Shark', 2, 'hunt', 36, 4, 400, 0.65, 5, { shark: true }),
  f('bullshark', 'Bull Shark', 2, 'hunt', 42, 5, 380, 0.7, 4, { shark: true }),
  f('tigershark', 'Tiger Shark', 3, 'hunt', 44, 4, 440, 0.65, 6, { shark: true }),
  f('greatwhite', 'Great White', 3, 'hunt', 52, 5, 420, 0.7, 4, { shark: true }),
  f('humboldt', 'Humboldt Squid', 3, 'hunt', 28, 3, 400, 0.6, 7, { glow: '#B8584A' }),
  f('goblin', 'Goblin Shark', 4, 'ambush', 44, 4, 330, 0.55, 7, { shark: true }),
  f('giantsquid', 'Giant Squid', 4, 'hunt', 50, 5, 440, 0.65, 5),
  f('swarm', 'Glow Swarm', 4, 'drift', 46, 3, 0, 0, 8, { sting: true, glow: '#6FC3F2' }),
  f('angler', 'Anglerfish', 5, 'ambush', 42, 4, 270, 0.6, 9, { glow: '#8FE3A8' }),
  f('gulper', 'Gulper Eel', 5, 'ambush', 48, 5, 330, 0.6, 7, { glow: '#D06A9A' }),
  f('stalker', 'Trench Stalker', 5, 'hunt', 46, 5, 480, 0.6, 7, { glow: '#E05A3A' }),
  f('kingcrab', 'Giant King Crab', 0, 'guard', 74, 16, 420, 0.95, 1, { boss: true }),
  f('titanmoray', 'Titan Moray', 1, 'hunt', 72, 20, 440, 0.9, 1, { boss: true }),
  f('octopus', 'Ghost Ship Octopus', 2, 'hunt', 84, 22, 460, 0.9, 1, { boss: true, glow: '#B7A9E0' }),
  f('scarred', 'Scarred Great White', 3, 'hunt', 88, 24, 520, 0.8, 1, { boss: true, shark: true }),
  f('colossal', 'Colossal Squid', 4, 'hunt', 100, 26, 520, 0.85, 1, { boss: true, glow: '#E0705A' }),
  f('leviathan', 'The Leviathan', 5, 'hunt', 112, 32, 560, 0.85, 1, { boss: true, glow: '#F0803A' }),
];
export const FOE: Record<string, FoeKind> = Object.fromEntries(FOES.map((k) => [k.id, k]));
export const BOSS = FOES.filter((k) => k.boss); // BOSS[zone]
export const foeHealth = (k: FoeKind) => k.hits * GEAR.weapon.values[k.zone + 1];

/** Friendly animals. They cannot be hurt. Stay close for a moment to take their picture. */
export const FRIENDS = [
  { id: 'turtle', name: 'Old Turtle', zones: [0, 1, 2], speed: 38 },
  { id: 'dolphin', name: 'Dolphin', zones: [0, 1, 2], speed: 120 },
  { id: 'whale', name: 'Gray Whale', zones: [3, 4, 5], speed: 45 },
] as const;
export type FriendId = (typeof FRIENDS)[number]['id'];

/** How far each weapon level reaches, seconds between hits, and what is special about it. Index = level, 0 = fists. */
export const WEAPONS = [
  { range: 60, every: 0.5 }, { range: 85, every: 0.45 }, { range: 135, every: 0.55 },
  { range: 360, every: 0.75, shoots: true }, { range: 430, every: 0.7, shoots: true },
  { range: 210, every: 0.6, stun: 1.1 }, { range: 500, every: 0.75, shoots: true, pierces: true },
] as { range: number; every: number; shoots?: boolean; stun?: number; pierces?: boolean }[];
