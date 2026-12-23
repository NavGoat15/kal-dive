// Quest progress, rewards, levels and skills. Pure functions, like game/save.ts.
import { SLOTS, type Slot } from '../data/gear.ts';
import { FOES } from '../data/foes.ts';
import { LOOT } from '../data/loot.ts';
import { ACHIEVEMENTS, DAILY, SIDE, STORY, SKILL_MAX, type Quest, type Skill } from '../data/quests.ts';
import { ZONE_INCOME } from '../data/tuning.ts';
import type { Perks } from './dive.ts';
import { earn, ownedGear, type Save } from './save.ts';

/** How far the player is with something that is counted. */
export function progress(s: Save, key: string): number {
  const [what, part] = key.split(':');
  if (what === 'gear') return ownedGear(s)[part as Slot];
  if (what === 'checkpoint') return s.checkpoints.includes(+part) ? 1 : 0;
  if (what === 'killzone') return FOES.filter((k) => k.zone === +part).reduce((sum, k) => sum + (s.tally[`kill:${k.id}`] ?? 0), 0);
  if (what === 'found') return s.found.length;
  if (what === 'bosses') return new Set(s.trophies).size;
  if (what === 'boss') return s.trophies.includes(+part) ? 1 : 0;
  if (what === 'dives') return s.dives;
  if (what === 'earned') return s.totalCoins;
  return s.tally[key] ?? 0;
}

// ---------- Levels ----------

export const xpNeeded = (level: number) => Math.round(100 * level ** 1.5);
export function levelOf(xp: number) {
  let level = 1, left = xp;
  while (left >= xpNeeded(level)) left -= xpNeeded(level++);
  return { level, have: left, need: xpNeeded(level) };
}
export const pointsLeft = (s: Save) => levelOf(s.xp).level - 1 - Object.values(s.skills).reduce((a, b) => a + b, 0);
export const learn = (s: Save, k: Skill): Save => (pointsLeft(s) > 0 && (s.skills[k] ?? 0) < SKILL_MAX ? { ...s, skills: { ...s.skills, [k]: (s.skills[k] ?? 0) + 1 } } : s);
export function perksOf(s: Save): Perks {
  const n = (k: Skill) => s.skills[k] ?? 0;
  return { hp: (levelOf(s.xp).level - 1) * 3, air: n('lungs') * 0.02, speed: n('kick') * 0.01, luck: n('luck') * 0.04, damage: n('fight') * 0.02 };
}

// ---------- Quests ----------

const openZones = (s: Save) => ownedGear(s).suit; // zones 0 .. this - 1 are safe to visit
export const isDone = (s: Save, q: { key: string; need: number }) => progress(s, q.key) >= q.need;
/** The story goes one step at a time. */
export const storyNow = (s: Save): Quest | undefined => STORY.find((q) => !s.claimed.includes(q.id));
/** Only side quests of zones the suit can visit. */
export const sideNow = (s: Save) => SIDE.filter((q) => q.zone < openZones(s) && !s.claimed.includes(q.id));

const reward = (s: Save, id: string, coins: number, xp: number): Save => ({ ...earn(s, coins), xp: s.xp + xp, claimed: [...s.claimed, id] });
export const questXp = (zone: number) => 40 * (zone + 1);
export function claim(s: Save, q: Quest): Save {
  if (s.claimed.includes(q.id) || !isDone(s, q)) return s;
  if (q.id.startsWith('s') && storyNow(s) !== q) return s;
  return reward(s, q.id, q.coins, questXp(q.zone));
}

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const dayNumber = (day: string) => [...day].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/** New missions on a new day. Yesterday's are simply gone; that never costs anything. */
export function freshDay(s: Save, day: string): Save {
  if (s.daily?.day === day) return s;
  // Nothing that needs gear or a cave before the first dives are done
  const list = DAILY.filter((m) => s.dives > 4 || !['d-kill', 'd-treasure', 'd-cave', 'd-supply'].includes(m.id));
  const ids: string[] = [];
  for (let h = dayNumber(day); ids.length < 3; h = (Math.imul(h, 1103515245) + 12345) >>> 0) { const m = list[(h >>> 8) % list.length]; if (!ids.includes(m.id)) ids.push(m.id); }
  return { ...s, daily: { day, ids, base: Object.fromEntries(ids.map((id) => [id, progress(s, DAILY.find((m) => m.id === id)!.key)])), got: [] } };
}
export const dailyList = (s: Save) => (s.daily?.ids ?? []).map((id) => { const m = DAILY.find((x) => x.id === id)!; return { ...m, have: Math.min(m.need, progress(s, m.key) - s.daily!.base[id]), got: s.daily!.got.includes(id) }; });
export const dailyCoins = (s: Save) => Math.max(3, Math.round(ZONE_INCOME[openZones(s) - 1] * 0.08));
export function claimDaily(s: Save, id: string): Save {
  const m = dailyList(s).find((x) => x.id === id);
  if (!m || m.got || m.have < m.need) return s;
  return { ...earn(s, dailyCoins(s)), xp: s.xp + 25 * openZones(s), daily: { ...s.daily!, got: [...s.daily!.got, id] } };
}
/** The chest for finishing all three. */
export const bonusReady = (s: Save) => !!s.daily && s.daily.ids.every((id) => s.daily!.got.includes(id)) && !s.daily.got.includes('bonus');
export const claimBonus = (s: Save): Save => (bonusReady(s) ? { ...earn(s, dailyCoins(s) * 2), supplies: { ...s.supplies, medkit: (s.supplies.medkit ?? 0) + 1 }, daily: { ...s.daily!, got: [...s.daily!.got, 'bonus'] } } : s);

/** Medals: 0 none, 1 bronze, 2 silver, 3 gold. */
export const medalOf = (s: Save, a: (typeof ACHIEVEMENTS)[number]) => a.needs.filter((n) => progress(s, a.key) >= n).length;
export const medalGot = (s: Save, a: (typeof ACHIEVEMENTS)[number]) => [1, 2, 3].filter((m) => s.claimed.includes(`${a.id}${m}`)).length;
export const medalCoins = (m: number) => [0, 20, 200, 2500][m];
export function claimMedal(s: Save, id: string): Save {
  const a = ACHIEVEMENTS.find((x) => x.id === id)!, m = medalGot(s, a) + 1;
  return m <= medalOf(s, a) ? reward(s, `${id}${m}`, medalCoins(m), 50 * m * m) : s;
}

// ---------- Collection ----------

export const zoneLoot = (zone: number) => LOOT.filter((l) => l.zone === zone);
export const zoneFound = (s: Save, zone: number) => zoneLoot(zone).filter((l) => s.found.includes(l.id)).length;
export const collectionCoins = (zone: number) => ZONE_INCOME[zone];
export const collectionReady = (s: Save, zone: number) => zoneFound(s, zone) === zoneLoot(zone).length && !s.claimed.includes(`c${zone}`);
export const claimCollection = (s: Save, zone: number): Save => (collectionReady(s, zone) ? reward(s, `c${zone}`, collectionCoins(zone), 100 * (zone + 1)) : s);

/** Suit colors: one for finishing all side quests of a zone. 0 = the normal color. */
export const tintsOpen = (s: Save) => [0, 1, 2, 3, 4, 5].filter((z) => SIDE.filter((q) => q.zone === z).every((q) => s.claimed.includes(q.id))).map((z) => z + 1);

export const questsReady = (s: Save) => {
  const now = storyNow(s);
  return (!!now && isDone(s, now)) || sideNow(s).some((q) => isDone(s, q)) || dailyList(s).some((m) => !m.got && m.have >= m.need) || bonusReady(s) || ACHIEVEMENTS.some((a) => medalOf(s, a) > medalGot(s, a));
};
export const collectionMark = (s: Save) => [0, 1, 2, 3, 4, 5].some((z) => collectionReady(s, z));
export const allGear = (s: Save, level: number) => SLOTS.every((x) => ownedGear(s)[x] >= level);
