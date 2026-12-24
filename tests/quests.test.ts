import { depthList, RIVALS } from '../data/rivals.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { FOE } from '../data/foes.ts';
import { SLOTS } from '../data/gear.ts';
import { LOOT, LOOT_BY_ID } from '../data/loot.ts';
import { ACHIEVEMENTS, DAILY, SIDE, STORY } from '../data/quests.ts';
import { makeDive } from '../game/dive.ts';
import { bonusReady, claim, claimBonus, claimCollection, claimDaily, claimMedal, dailyList, freshDay, learn, levelOf, perksOf, pointsLeft, progress, questsReady, sideNow, storyNow, tintsOpen, xpNeeded } from '../game/quests.ts';
import { buyDeal, buyKit, buyReel, dealOf, dealPrice, finishDive, fromStored, isLocked, kitPrice, list, listPrice, NEW_SAVE, saleChance, sellAll, unlist, type Save } from '../game/save.ts';
import { seeded } from './seeded.ts';

test('every quest counts something real', () => {
  assert.equal(STORY.length, 30);
  for (let z = 0; z < 6; z++) {
    assert.equal(STORY.filter((q) => q.zone === z).length, 5);
    assert.ok(STORY.filter((q) => q.zone === z)[4].key === `boss:${z}`, 'each zone ends with its boss');
    const side = SIDE.filter((q) => q.zone === z);
    assert.ok(side.length >= 4 && side.some((q) => /^(treasure|drawing|cave|secret)/.test(q.key)), 'one side quest in the cave');
    assert.equal(LOOT.filter((l) => l.zone === z).length, 9);
  }
  const known = /^(home|sold|cave|secret|drawing|treasure|photo|kill|chest|clean|loot|supply|dives|meters|bosses|found|earned)$|^gear:(\w+)$|^checkpoint:\d+$|^(boss|killzone|cave|treasure|drawing):[0-5]$|^photo:(turtle|dolphin|whale)$|^kill:(\w+)$|^loot:(\w+)$/;
  for (const q of [...STORY, ...SIDE, ...DAILY, ...ACHIEVEMENTS]) {
    const m = known.exec(q.key);
    assert.ok(m, q.key);
    if (q.key.startsWith('gear:')) assert.ok((SLOTS as readonly string[]).includes(q.key.slice(5)));
    if (q.key.startsWith('kill:')) assert.ok(FOE[q.key.slice(5)], q.key);
    if (q.key.startsWith('loot:')) assert.ok(LOOT_BY_ID[q.key.slice(5)], q.key);
  }
  assert.equal(new Set([...STORY, ...SIDE].map((q) => q.id)).size, 54);
});

test('quests pay once, in order, and only for zones you can visit', () => {
  let s: Save = NEW_SAVE;
  const first = storyNow(s)!;
  assert.equal(claim(s, first), s, 'not done yet');
  s = { ...s, tally: { home: 1, sold: 9, 'boss:0': 1 } };
  assert.ok(questsReady(s));
  assert.equal(claim(s, STORY[1]), s, 'one step at a time');
  s = claim(s, first);
  assert.ok(s.coins === first.coins && s.xp > 0);
  assert.equal(claim(s, first), s);
  assert.equal(storyNow(s), STORY[1]);
  assert.ok(sideNow(s).every((q) => q.zone === 0));
  assert.ok(sideNow({ ...s, gear: { ...s.gear, suit: 3 } }).some((q) => q.zone === 2));
  const all = SIDE.filter((q) => q.zone === 0).map((q) => q.id);
  assert.deepEqual(tintsOpen({ ...s, claimed: all }), [1]);
});

test('daily missions: three each day, paid once, missing a day costs nothing', () => {
  let s: Save = freshDay({ ...NEW_SAVE, dives: 9, coins: 50, tally: { kill: 40, sold: 100 } }, '2026-12-24');
  assert.equal(new Set(s.daily!.ids).size, 3);
  assert.ok(dailyList(s).every((m) => m.have === 0), 'only what is done today counts');
  assert.equal(freshDay(s, '2026-12-24'), s);
  const big = Object.fromEntries(DAILY.map((m) => [m.key, 500]));
  s = { ...s, tally: big };
  for (const m of dailyList(s)) s = claimDaily(s, m.id);
  const paid = s.coins;
  assert.ok(paid > 50 && bonusReady(s));
  s = claimBonus(s);
  assert.ok(s.coins > paid && s.supplies.medkit === 1 && claimBonus(s) === s);
  const next = freshDay(s, '2026-12-29');
  assert.ok(next.coins === s.coins && next.daily!.got.length === 0);
  for (let i = 1; i < 60; i++) assert.equal(freshDay(NEW_SAVE, `2027-1-${i}`).daily!.ids.length, 3);
});

test('levels: 100 x level^1.5, three health and one point each', () => {
  assert.equal(xpNeeded(1), 100); assert.equal(xpNeeded(4), 800);
  assert.deepEqual(levelOf(99), { level: 1, have: 99, need: 100 });
  let s: Save = { ...NEW_SAVE, xp: 100 + xpNeeded(2) };
  assert.ok(levelOf(s.xp).level === 3 && pointsLeft(s) === 2 && perksOf(s).hp === 6);
  s = learn(learn(learn(s, 'lungs'), 'fight'), 'kick');
  assert.ok(pointsLeft(s) === 0 && s.skills.kick === undefined);
  const d = makeDive(s.gear, 0, [], [], seeded(1), s.gear, { perks: perksOf(s) });
  assert.ok(d.maxHp === 106 && d.maxAir === 26);
});

test('market: selling at your own price, supplies, reel and the daily deal', () => {
  assert.ok(saleChance(100) > 0.9 && saleChance(150) > 0.2 && saleChance(150) < 0.3);
  let s: Save = { ...NEW_SAVE, coins: 100, stash: { oldwatch: 2, seashell: 1 } };
  s = list(list(s, 'oldwatch', 150), 'oldwatch', 100);
  assert.ok(s.listings.length === 2 && s.stash.oldwatch === undefined);
  assert.equal(unlist(s, 0).stash.oldwatch, 1);
  const d = makeDive(s.gear, 0, [], [], seeded(2)); d.over = 'home';
  const lucky = finishDive(s, d, () => 0), unlucky = finishDive(s, d, () => 0.99);
  assert.ok(lucky.coins === 100 + listPrice('oldwatch', 150) + 20 && lucky.listings.length === 0 && lucky.news.length === 2);
  assert.ok(unlucky.coins === 100 && unlucky.listings.length === 2, 'nothing is ever lost');
  s = buyKit(s, 'medkit');
  assert.ok(s.supplies.medkit === 1 && s.kit === 'medkit' && s.coins === 100 - kitPrice(NEW_SAVE, 'medkit'));
  assert.ok(buyReel(s).reel && buyReel(buyReel(s)).coins === buyReel(s).coins);
  const deal = dealOf(s, '2026-12-24')!;
  assert.ok(!isLocked(s, deal) && dealPrice(deal) < 20);
  const after = buyDeal(s, '2026-12-24');
  assert.ok(after.gear[deal.slot] === 1 && dealOf(after, '2026-12-24') === undefined && buyDeal(after, '2026-12-24') === after);
  assert.equal(sellAll({ ...NEW_SAVE, stash: { goldnecklace: 2 }, skills: { haggle: 10 } }).coins, 110);
});

test('collection and medals pay once', () => {
  let s: Save = { ...NEW_SAVE, found: LOOT.filter((l) => l.zone === 0).map((l) => l.id), dives: 12 };
  s = claimCollection(s, 0);
  assert.ok(s.coins === 40 && claimCollection(s, 0) === s && claimCollection(s, 1) === s);
  s = claimMedal(s, 'a-dives');
  assert.ok(s.coins === 60 && claimMedal(s, 'a-dives') === s && progress(s, 'dives') === 12);
});

test('saves from before this update keep everything and get the new fields', () => {
  const old = { coins: 321, gear: { ...NEW_SAVE.gear, suit: 2, fins: 2, alt: { fins: true } }, spares: [{ slot: 'fins', level: 1 }], stash: { oldwatch: 3 }, checkpoints: [10], found: ['oldwatch'], dives: 22, deepest: 10.4 } as Partial<Save>;
  const s = fromStored(JSON.parse(JSON.stringify(old)));
  for (const [k, v] of Object.entries(old)) assert.deepEqual(s[k as keyof Save], v, k);
  assert.deepEqual([s.trophies, s.xp, s.claimed, s.tally], [[], 0, [], {}]);
  assert.deepEqual(fromStored(JSON.parse(JSON.stringify(s))), s);
});

test('the depth list: the player moves up with every deeper dive and can become number one', () => {
  const rank = (m: number) => depthList('Kal', m).findIndex((p) => p.you) + 1;
  assert.equal(rank(0), RIVALS.length + 1);
  for (const [i, [, m]] of RIVALS.entries()) { assert.equal(rank(m), i + 1); assert.ok(m < 2000 && m > (RIVALS[i + 1]?.[1] ?? 0)); }
  assert.equal(rank(1999), 1);
});
