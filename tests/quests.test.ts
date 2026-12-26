import { depthList, RIVALS } from '../data/rivals.ts';
import assert from 'node:assert/strict';
import test from 'node:test';
import { FOE } from '../data/foes.ts';
import { SLOTS } from '../data/gear.ts';
import { LOOT, LOOT_BY_ID } from '../data/loot.ts';
import { OCEANS, ZONES } from '../data/zones.ts';
import { ACHIEVEMENTS, DAILY, DRAWINGS, SIDE, STORY } from '../data/quests.ts';
import { DIG_PAY, LOST_AIR, LOST_PAY, ZONE_INCOME } from '../data/tuning.ts';
import { ledgeGap, makeDive, rescue, step } from '../game/dive.ts';
import { bonusReady, claim, claimBonus, claimCollection, claimDaily, claimMedal, dailyList, dayKey, stormOn, freshDay, learn, levelOf, perksOf, pointsLeft, progress, questsReady, sideNow, storyNow, tintsOpen, xpNeeded } from '../game/quests.ts';
import { buyDeal, buyKit, buyReel, dealOf, dealPrice, finishDive, fromStored, isLocked, kitPrice, list, listPrice, NEW_SAVE, saleChance, sellAll, unlist, type Save } from '../game/save.ts';
import { seeded } from './seeded.ts';

test('every quest counts something real', () => {
  for (let z = 0; z < ZONES.length; z++) {
    const later = z > 5;
    assert.equal(STORY.filter((q) => q.zone === z).length, later ? 3 : 5);
    assert.ok(STORY.filter((q) => q.zone === z).at(-1)!.key === `boss:${z}`, 'each zone ends with its boss');
    const side = SIDE.filter((q) => q.zone === z);
    assert.ok(side.length >= (later ? 2 : 4) && side.some((q) => /^(treasure|drawing|cave|secret|sub)/.test(q.key)), 'one side quest in the cave');
    assert.equal(LOOT.filter((l) => l.zone === z && !l.wreck).length, later ? 5 : 9);
  }
  const known = /^(home|sold|cave|secret|drawing|treasure|photo|kill|chest|clean|loot|supply|dives|meters|bosses|found|earned|dug|escaped|oceans)$|^gear:(\w+)$|^checkpoint:\d+(:[1-3])?$|^(boss|killzone|cave|treasure|drawing):(\d|1[0-4])$|^(ocean|sub):[0-3]$|^photo:(turtle|dolphin|whale)$|^kill:(\w+)$|^loot:(\w+)$/;
  for (const q of [...STORY, ...SIDE, ...DAILY, ...ACHIEVEMENTS]) {
    const m = known.exec(q.key);
    assert.ok(m, q.key);
    if (q.key.startsWith('checkpoint:')) { const [, lamp, ocean] = q.key.split(':'); assert.ok(OCEANS[+(ocean ?? 0)].lamps.includes(+lamp), q.key); }
    if (q.key.startsWith('gear:')) assert.ok((SLOTS as readonly string[]).includes(q.key.slice(5)));
    if (q.key.startsWith('kill:')) assert.ok(FOE[q.key.slice(5)], q.key);
    if (q.key.startsWith('loot:')) assert.ok(LOOT_BY_ID[q.key.slice(5)], q.key);
  }
  assert.equal(new Set([...STORY, ...SIDE].map((q) => q.id)).size, STORY.length + SIDE.length);
  assert.equal(DRAWINGS.length, ZONES.length);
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
  const old = { coins: 321, gear: { ...NEW_SAVE.gear, suit: 2, fins: 2, alt: { fins: true } }, spares: [{ slot: 'fins', level: 1 }], stash: { oldwatch: 3 }, found: ['oldwatch'], dives: 22, deepest: 10.4 } as Partial<Save>;
  const s = fromStored(JSON.parse(JSON.stringify(old)));
  for (const [k, v] of Object.entries(old)) assert.deepEqual(s[k as keyof Save], v, k);
  assert.deepEqual([s.trophies, s.xp, s.claimed, s.tally], [[], 0, [], {}]);
  assert.deepEqual(fromStored(JSON.parse(JSON.stringify(s))), s);
});

test('the depth list: the player moves up with every deeper dive and can become number one', () => {
  const rank = (m: number) => depthList('Kal', m).findIndex((p) => p.you) + 1;
  assert.equal(rank(0), RIVALS.length + 1);
  for (const [i, [, m]] of RIVALS.entries()) { assert.equal(rank(m), i + 1); assert.ok(m < 4000 && m > (RIVALS[i + 1]?.[1] ?? 0)); }
  assert.equal(rank(3999), 1);
});

test('storm days: about one in four, never for new divers, and loot is paid twice', () => {
  const old = { ...NEW_SAVE, dives: 30 }, days = Array.from({ length: 400 }, (_, i) => dayKey(new Date(2027, 0, 1 + i)));
  const storms = days.filter((day) => stormOn(old, day)).length;
  assert.ok(storms > 70 && storms < 130, `${storms} of 400 days`);
  assert.ok(days.every((day) => !stormOn(NEW_SAVE, day)));
  const d = makeDive(old.gear, 0, [], [], seeded(1), old.gear, { storm: true });
  d.bag = ['oldwatch']; d.over = 'home';
  const s = finishDive(old, d);
  assert.ok(s.coins === 20 && s.stash.oldwatch === 1);
});

test('treasure maps: four pieces make an X, digging pays once, and pieces survive a rescue', () => {
  let s: Save = { ...NEW_SAVE, dives: 9 };
  for (let i = 0; i < 4; i++) {
    assert.ok(s.pieces === i && !s.spot);
    const d = makeDive(s.gear, 0, [], [], seeded(i)); d.pieces = 1; d.over = 'rescued';
    s = finishDive(s, d, seeded(i));
  }
  assert.ok(s.pieces === 0 && s.spot && s.spot.ocean === 0 && s.spot.depth <= 10, 'the X is where the suit is safe');
  const d = makeDive(s.gear, 0, [], [], seeded(5), s.gear, { spot: s.spot }), dig = d.props.find((p) => p.kind === 'dig')!;
  Object.assign(d, { x: dig.x, y: dig.y, foes: [], hazards: [], loot: [], chests: [], coinSpots: [] });
  for (let i = 0; i < 180; i++) step(d, 0, 0, 1 / 60, seeded(i));
  assert.ok(d.dug && d.coins === ZONE_INCOME[0] * DIG_PAY && LOOT_BY_ID[d.bag[0]].rarity >= 3 && d.tally.dug === 1);
  const after = finishDive(s, d);
  assert.ok(after.spot === null && after.coins >= d.coins);
  // The X stays until it is dug up
  const other = makeDive(s.gear, 0, [], [], seeded(6)); other.over = 'home';
  assert.deepEqual(finishDive(s, other).spot, s.spot);
});

test('a rescue costs all loot, but not coins, gear or the one rare thing of a submarine', () => {
  const s: Save = { ...NEW_SAVE, coins: 50, dives: 9 }, d = makeDive(s.gear, 0, [], [], seeded(1));
  Object.assign(d, { bag: ['oldwatch', 'blackbox'], newFinds: ['oldwatch', 'blackbox'], found: new Set(['oldwatch', 'blackbox']), coins: 30, storm: true, gearFound: [{ slot: 'fins', level: 1, alt: false }] });
  rescue(d);
  const after = finishDive(s, d);
  assert.deepEqual([after.stash, after.coins, after.spares.length, after.found], [{}, 80, 1, ['oldwatch']]);
});

test('a lost bag waits for exactly one dive in the same ocean', () => {
  const ids = ['oldwatch', 'seashell', 'blackbox'];
  for (let seed = 0; seed < 40; seed++) {
    const ocean = seed % 4, gear = { ...NEW_SAVE.gear, suit: OCEANS[ocean].gear } as Save['gear'], old: Save = { ...NEW_SAVE, gear, dives: 9, ocean };
    const dead = makeDive(gear, 0, [], [], seeded(seed), gear, { ocean, calm: true }), rock = dead.ledges[seed * 3];
    Object.assign(dead, { x: rock.x1 - rock.r - 23, y: rock.y, bag: [...ids] }); // right beside a rock, and the next dive has other rocks
    rescue(dead);
    const s = fromStored(JSON.parse(JSON.stringify(finishDive(old, dead))));
    assert.ok(s.sunk?.ocean === ocean && s.sunk.ids.length === 3 && Object.keys(s.stash).length === 0);
    // Another ocean, or the tutorial, leaves it alone
    const away = makeDive(gear, 0, [], [], seeded(1), gear, { ocean: (ocean + 1) % 4 }); away.over = 'home';
    assert.deepEqual(finishDive(s, away).sunk, s.sunk);
    const next = () => makeDive(gear, 0, [], [], seeded(seed + 500), gear, { ocean, calm: true, sunk: s.sunk });
    const missed = next(); missed.over = 'home';
    assert.equal(finishDive(s, missed).sunk, null);
    const d = next(), p = d.props.find((o) => o.kind === 'sack')!;
    assert.ok(d.ledges.every((l) => ledgeGap(l, p.x, p.y) > 40) && Math.hypot(p.x - dead.x, p.y - dead.y) < 500, `seed ${seed}`);
    Object.assign(d, { x: p.x, y: p.y, foes: [], hazards: [], loot: [], chests: [], coinSpots: [], bag: Array(d.bagMax).fill('seashell') });
    step(d, 0, 0, 1 / 60);
    step(d, 0, 0, 1 / 60);
    assert.ok(d.sack!.got && d.bag.length === d.bagMax + 3 && d.found.has('blackbox'), 'once, and also with a full bag');
    const won = structuredClone(d); won.over = 'home';
    const after = finishDive(s, won);
    assert.ok(after.sunk === null && after.stash.oldwatch === 1 && after.found.includes('blackbox'));
    rescue(d);
    assert.equal(finishDive(s, d).sunk!.ids.length, d.bagMax + 3, 'sinks again with everything');
  }
  assert.equal(fromStored({ dives: 3, coins: 7 }).sunk, null); // saves from before
});

test('lost divers: found, led home through open water, and paid only when you come home', () => {
  for (let seed = 0; seed < 20; seed++) {
    const ocean = seed % 4, gear = { ...NEW_SAVE.gear, suit: OCEANS[ocean].gear, breathing: 3 } as Save['gear'];
    const d = makeDive(gear, 0, [], [], seeded(seed), gear, { ocean, lost: true, calm: true }), p = d.props.find((o) => o.kind === 'lost')!;
    assert.ok(d.events.some((e) => e.type === 'sos') && d.props.filter((o) => o.kind === 'lost').length === 1);
    Object.assign(d, { x: p.x, y: p.y, foes: [], hazards: [], hp: 1e6, maxHp: 1e6 });
    for (let i = 0; i < 120; i++) step(d, 0, 0, 1 / 60, seeded(i));
    assert.ok(d.guest, `seed ${seed}`);
    const air = d.air; step(d, 0, 0, 1 / 60); assert.ok(Math.abs(air - d.air - LOST_AIR / 60) < 1e-6);
    for (let i = 0; i < 600; i++) {
      step(d, Math.sin(i / 90), -0.6, 1 / 60, seeded(i));
      assert.ok(d.cave || d.ledges.every((l) => ledgeGap(l, d.guest!.x, d.guest!.y) > 0), 'never inside a rock');
      assert.ok(d.cave || Math.hypot(d.guest!.x - d.x, d.guest!.y - d.y) < 320, 'stays close');
    }
    const s: Save = { ...NEW_SAVE, dives: 9 }, coins = d.coins;
    d.over = 'home'; d.bag = [];
    assert.equal(finishDive(s, d).coins, coins + ZONE_INCOME[p.zone!] * LOST_PAY);
    d.over = 'rescued';
    assert.equal(finishDive(s, d).coins, coins);
  }
});
