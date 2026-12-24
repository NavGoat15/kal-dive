// The tutorial: one guided dive, then selling, buying and what to do next. Plain rules, so tests can play it.
import { itemOf } from '../data/gear.ts';
import type { Dive } from './dive.ts';
import { canBuy, nextBuy, ownedGear, toSell, type Save } from './save.ts';

export type Tutor = 'dive' | 'sell' | 'buy' | 'end' | 'done';
/** What to say, which things on screen glow, and the text of the button when the player has to confirm. */
export interface Lesson { text: string; glow: string[]; ok?: string }

export const DIVE_LESSONS: (Lesson & { done?: (d: Dive) => boolean })[] = [
  { text: 'Put your thumb on the joystick and drag it. That is how you swim.', glow: ['stick'], done: (d) => Math.hypot(d.x - d.startX, d.y - d.startY) > 120 },
  { text: 'Red is your health, blue is your air. Air runs out under water and refills at the surface.', glow: ['bars'], ok: 'Got it' },
  { text: 'Swim down and touch something that glows to pick it up.', glow: [], done: (d) => d.bag.length > 0 },
  { text: 'This button hits the nearest creature. Press it once.', glow: ['attack'], done: (d) => d.fire },
  { text: 'Pick up one more thing. The bag shows how much you carry.', glow: ['bag'], done: (d) => d.bag.length > 1 },
  { text: 'Now your air is running out. Swim up to the surface before it is empty.', glow: ['bars'], done: (d) => d.canGoHome },
  { text: 'Press Go home to keep what you found. It works at the surface and at lit lamps.', glow: ['home'] },
];
const AIR_LESSON = 5;
/** "Go home" stays hidden until there is something to bring home. */
export const mayGoHome = (lesson: number) => lesson >= AIR_LESSON;

/** Nobody can fail the guided dive: air waits until its lesson, and health never gets really low. */
export function protect(d: Dive, lesson: number) {
  if (lesson < AIR_LESSON) d.air = d.maxAir;
  d.hp = Math.max(d.hp, d.maxHp * 0.4);
}

const GIFT = 20; // the tutorial never gives more coins than this
const gearCount = (s: Save) => s.spares.length + Object.values(ownedGear(s)).filter((n) => typeof n === 'number' && n > 0).length;

/** Moves the tutorial on after anything changed in the save. */
export function teach(before: Save, s: Save): Save {
  if (s.tutor === 'dive' && s.dives > before.dives && toSell(s)) return { ...s, tutor: 'sell' };
  if (s.tutor === 'sell' && !toSell(s)) {
    const p = nextBuy(s), price = p ? itemOf(p).price : 0;
    return { ...s, tutor: 'buy', coins: price <= GIFT ? Math.max(s.coins, price) : s.coins }; // a poor first dive must still pay for a first item
  }
  if (s.tutor === 'buy' && s.coins < before.coins && gearCount(s) > gearCount(before)) return { ...s, tutor: 'end' };
  return s;
}

export const LAST_TIPS: Lesson[] = [
  { text: 'This bar shows your next suit. A better suit takes you deeper and opens better gear in the shop.', glow: ['next'], ok: 'Next' },
  { text: 'Quests pay extra coins. A red ! means there is something to do on that page.', glow: ['Quests'], ok: 'Next' },
  { text: 'Dive, come home before the air is gone, sell, buy, go deeper. That is the whole game. Good luck.', glow: ['dive'], ok: 'Done' },
];

/** What the tutorial says outside of a dive. `page` is a menu page, or "Results". */
export function lessonOn(s: Save, page: string, tip: number): Lesson | null {
  switch (s.tutor) {
    case 'dive': return page === 'Home' ? { text: 'Press DIVE. Your first dive shows you how everything works.', glow: ['dive'] }
      : page === 'Results' ? { text: 'Nothing came home this time. Press Dive again.', glow: ['again'] } : { text: 'Open Home to start your dive.', glow: ['Home'] };
    case 'sell': return page === 'Results' ? { text: 'This is what you brought home. Press Market to sell it.', glow: ['toMarket'] }
      : page === 'Market' ? { text: 'Press the orange button to sell everything for coins.', glow: ['Sell', 'sellAll'] } : { text: 'Open the Market to sell what you found.', glow: ['Market'] };
    case 'buy': {
      if (page !== 'Market') return { text: 'You have coins now. Open the Market to buy your first gear.', glow: ['Market'] };
      const p = nextBuy(s);
      return p && canBuy(s, p) ? { text: 'Open Shop, tap “Buy next”, then hold the orange button until it is full.', glow: ['Shop', 'advice', 'hold'] }
        : { text: 'The Shop shows what to buy next. You need more coins for it, so come back after another dive.', glow: ['Shop'], ok: 'OK' };
    }
    case 'end': return page === 'Home' ? LAST_TIPS[Math.min(tip, LAST_TIPS.length - 1)] : { text: 'Well done. New gear is put on right away. Now open Home.', glow: ['Home'] };
    default: return null;
  }
}
