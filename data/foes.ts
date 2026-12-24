// All creatures: numbers only. Their pictures are in art/creatures.ts, their behavior in game/foes.ts.
import { GEAR } from './gear.ts';
import { ZONES } from './zones.ts';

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
export const ZONE_DAMAGE = [8, 14, 22, 32, 48, 70, 95, 140, 165, 160, 220, 260, 260, 370, 440];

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
  // The Frozen Sea
  f('icecrab', 'Ice Crab', 6, 'guard', 32, 3, 270, 0.65, 8),
  f('frostjelly', 'Frost Jelly', 6, 'drift', 34, 3, 0, 0, 9, { sting: true, glow: '#BFE8F8' }),
  f('wolfeel', 'Wolf Eel', 7, 'ambush', 40, 4, 320, 0.55, 8),
  f('sleeper', 'Ice Sleeper', 7, 'hunt', 50, 5, 440, 0.65, 7, { shark: true }),
  f('glasssquid', 'Glass Squid', 8, 'hunt', 44, 4, 460, 0.6, 8, { glow: '#9FE0F8' }),
  f('frostangler', 'Frost Angler', 8, 'ambush', 46, 5, 320, 0.55, 8, { glow: '#CFF4FF' }),
  // The Burning Deep
  f('cindercrab', 'Cinder Crab', 9, 'guard', 36, 4, 300, 0.6, 8, { glow: '#FF8A4A' }),
  f('emberfish', 'Ember Lionfish', 9, 'guard', 36, 3, 280, 0.6, 9, { sting: true, glow: '#FF7A3A' }),
  f('lavaeel', 'Lava Eel', 10, 'ambush', 44, 4, 340, 0.55, 9, { glow: '#FF6A2A' }),
  f('brimray', 'Brimstone Ray', 10, 'guard', 46, 5, 330, 0.55, 8, { sting: true }),
  f('magmashark', 'Magma Shark', 11, 'hunt', 52, 5, 480, 0.55, 8, { shark: true, glow: '#FF7A2A' }),
  f('emberswarm', 'Ember Swarm', 11, 'drift', 48, 3, 0, 0, 10, { sting: true, glow: '#FFA04A' }),
  // The Black Ocean
  f('graveshark', 'Grave Shark', 12, 'hunt', 50, 5, 480, 0.55, 8, { shark: true, glow: '#9FE0C0' }),
  f('mourner', 'The Mourner', 12, 'drift', 44, 4, 0, 0, 9, { sting: true, glow: '#A08AE0' }),
  f('voidgulper', 'Void Gulper', 13, 'ambush', 49, 5, 360, 0.52, 9, { glow: '#B07AFF' }),
  f('falselight', 'False Light', 13, 'ambush', 46, 5, 330, 0.52, 9, { glow: '#C9A24A' }),
  f('throneguard', 'Throne Guard', 14, 'guard', 48, 5, 380, 0.52, 9, { glow: '#B07AFF' }),
  f('nameless', 'The Nameless', 14, 'hunt', 49, 5, 520, 0.52, 9, { glow: '#D05AFF' }),
  f('kingcrab', 'Giant King Crab', 0, 'guard', 74, 16, 420, 0.95, 1, { boss: true }),
  f('titanmoray', 'Titan Moray', 1, 'hunt', 72, 20, 440, 0.9, 1, { boss: true }),
  f('octopus', 'Ghost Ship Octopus', 2, 'hunt', 84, 22, 460, 0.9, 1, { boss: true, glow: '#B7A9E0' }),
  f('scarred', 'Scarred Great White', 3, 'hunt', 88, 24, 520, 0.8, 1, { boss: true, shark: true }),
  f('colossal', 'Colossal Squid', 4, 'hunt', 100, 26, 520, 0.85, 1, { boss: true, glow: '#E0705A' }),
  f('leviathan', 'The Leviathan', 5, 'hunt', 112, 28, 560, 0.9, 1, { boss: true, glow: '#F0803A' }),
  f('paleeel', 'The Pale Eel', 6, 'hunt', 84, 28, 520, 0.85, 1, { boss: true, glow: '#CFF4FF' }),
  f('lancer', 'The Ice Lancer', 7, 'hunt', 92, 31, 560, 0.8, 1, { boss: true, glow: '#9FE0F8' }),
  f('whitewhale', 'The White Whale', 8, 'hunt', 128, 36, 600, 0.85, 1, { boss: true, glow: '#E8F8FF' }),
  f('ashoctopus', 'The Ash Widow', 9, 'hunt', 96, 32, 540, 0.8, 1, { boss: true, glow: '#FF8A4A' }),
  f('forgecrab', 'The Living Forge', 10, 'guard', 100, 36, 520, 0.8, 1, { boss: true, glow: '#FF6A2A' }),
  f('calderaworm', 'The Caldera Worm', 11, 'hunt', 118, 42, 600, 0.78, 1, { boss: true, glow: '#FF7A2A' }),
  f('undertaker', 'The Undertaker', 12, 'hunt', 108, 36, 580, 0.78, 1, { boss: true, glow: '#9FE0C0' }),
  f('blindking', 'The Blind Shark', 13, 'hunt', 112, 42, 620, 0.75, 1, { boss: true, shark: true, glow: '#B07AFF' }),
  f('drownedking', 'The Drowned King', 14, 'hunt', 132, 50, 660, 0.75, 1, { boss: true, glow: '#C07AFF' }),
];
export const FOE: Record<string, FoeKind> = Object.fromEntries(FOES.map((k) => [k.id, k]));
export const BOSS = FOES.filter((k) => k.boss); // BOSS[zone]
export const foeHealth = (k: FoeKind) => k.hits * GEAR.weapon.values[ZONES[k.zone].suit];

/** Friendly animals. They cannot be hurt. Stay close for a moment to take their picture. */
export const FRIENDS = [
  { id: 'turtle', name: 'Old Turtle', zones: [0, 1, 2, 6], speed: 38 },
  { id: 'dolphin', name: 'Dolphin', zones: [0, 1, 2, 6, 9], speed: 120 },
  { id: 'whale', name: 'Gray Whale', zones: [3, 4, 5, 7, 8, 12, 13], speed: 45 },
] as const;
export type FriendId = (typeof FRIENDS)[number]['id'];

/** How far each weapon level reaches, seconds between hits, and what is special about it. Index = level, 0 = fists. */
export const WEAPONS = [
  { range: 60, every: 0.5 }, { range: 85, every: 0.45 }, { range: 135, every: 0.55 },
  { range: 360, every: 0.75, shoots: true }, { range: 430, every: 0.7, shoots: true },
  { range: 210, every: 0.6, stun: 1.1 }, { range: 500, every: 0.75, shoots: true, pierces: true },
  { range: 250, every: 0.5, stun: 0.9 }, { range: 520, every: 0.65, shoots: true, pierces: true }, { range: 560, every: 0.55, shoots: true, pierces: true },
] as { range: number; every: number; shoots?: boolean; stun?: number; pierces?: boolean }[];
