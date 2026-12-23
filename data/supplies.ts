import { ZONE_INCOME } from './tuning.ts';
/** Things that are used up. The price is a share of what a dive earns in your deepest zone. */
export const SUPPLIES = {
  medkit: { name: 'Medkit', does: 'Heals half of your health', share: 0.15 },
  air: { name: 'Spare air', does: 'Refills 60% of your air', share: 0.15 },
  repellent: { name: 'Repellent', does: 'Creatures keep away for 15 seconds', share: 0.12 },
  flare: { name: 'Flare', does: 'Lights up the dark for 20 seconds', share: 0.1 },
  lift: { name: 'Lift bag', does: 'Takes you home at once with all loot', share: 0.25 },
} as const;
export type Supply = keyof typeof SUPPLIES;
export const supplyPrice = (id: Supply, zone: number) => Math.max(4, Math.round(ZONE_INCOME[zone] * SUPPLIES[id].share));
export const REEL_PRICE = 60;
