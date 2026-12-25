// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { itemOf, JOB, SLOTS, STATS, statsOf, type GearPiece, type Item, type Stat } from '../data/gear.ts';
import { ZONE_INCOME } from '../data/tuning.ts';
import { depthAt, yAtDepth, OCEANS, sail, seaFloor, wallLeft, wallRight, ZONE_END, ZONE_Y, zoneAt, ZONES } from '../data/zones.ts';
import { bagValue, DIVER_R, ledgeGap, makeDive, rescue, rollGear, ROPE_X, step, type Dive } from '../game/dive.ts';
import { oceanOpen, buy, canBuy, equip, isLocked, nextBuy, nextSuit, ownedGear, owns, seen, saveCode, fromCode, shoppingList, toBuy, toEquip, toSell, finishDive, fromStored, NEW_SAVE, sellAll, sellOne, sellSpare, type Save } from '../game/save.ts';
import { PRESETS } from '../data/looks.ts';
import { seeded } from './seeded.ts';

const dive = (s: Save, seed = 1, start = 0) => makeDive(s.gear, start, s.seas[0].checkpoints, s.found, seeded(seed));
const run = (d: Dive, seconds: number, ix: number, iy: number) => {
  for (let i = 0; i < seconds * 60; i++) step(d, ix, iy, 1 / 60, seeded(i));
};

test('depth and world position convert both ways, and zones join up', () => {
  OCEANS.forEach((o, n) => {
    sail(n);
    const end = ZONES[o.last].to;
    for (const m of [0, 5, end * 0.4, ...o.lamps, end]) assert.ok(Math.abs(depthAt(yAtDepth(m)) - m) < 0.01, `${m} m`);
    assert.ok(Math.abs(yAtDepth(end) - seaFloor()) < 1e-6 && zoneAt(0) === o.first && zoneAt(1e6) === o.last);
    for (let i = o.first; i <= o.last; i++) assert.ok(ZONE_END[i] > ZONE_Y[i] && ZONES[i].ocean === n && (i === o.first ? ZONE_Y[i] === 0 && ZONES[i].from === 0 : ZONES[i].from === ZONES[i - 1].to && ZONE_Y[i] === ZONE_END[i - 1]));
  });
  sail(0);
  assert.equal(ZONES[5].to, 1000);
});

test('every random map is playable: loot is reachable and the rope is clear', () => {
  for (let seed = 0; seed < 200; seed++) {
    const ocean = seed % 4, first = OCEANS[ocean].first, spot = { ocean, depth: Math.round(ZONES[first].to * 1.5), side: 1 as const };
    const d = makeDive(NEW_SAVE.gear, 0, [], [], seeded(seed), NEW_SAVE.gear, { ocean, spot, piece: true });
    assert.equal(d.props.filter((p) => p.kind === 'dig').length, 1);
    assert.equal(d.props.filter((p) => p.sub).length, 1);
    for (const p of d.props) assert.ok(d.ledges.every((l) => ledgeGap(l, p.x, p.y) > 0), `seed ${seed}: ${p.kind} inside a rock`);
    for (const o of [...d.loot, ...d.coinSpots, ...d.chests]) {
      assert.ok(o.x > wallLeft(o.y) + 20 && o.x < wallRight(o.y) - 20, `seed ${seed} x ${o.x}`);
      assert.ok(d.ledges.every((l) => ledgeGap(l, o.x, o.y) > 0), `seed ${seed}: item inside a rock`);
    }
    for (let y = 0; y < seaFloor(); y += 10) assert.ok(d.ledges.every((l) => ledgeGap(l, ROPE_X, y) > DIVER_R));
  }
});

test('air runs out, then health, then you are rescued without the loot', () => {
  const d = dive(NEW_SAVE);
  d.loot = []; d.coinSpots = []; d.chests = []; d.foes = []; d.hazards = [];
  d.y = 600; d.x = ROPE_X;
  run(d, 24, 0, 0);
  assert.ok(d.air > 0 && d.hp === 100);
  d.bag = ['seashell', 'seashell', 'oldwatch', 'toyduck'];
  run(d, 6, 0, 0);
  assert.ok(d.hp > 40 && d.hp < 60);
  run(d, 6, 0, 0);
  assert.equal(d.over, 'rescued');
  assert.equal(d.bag.length, 0);
  assert.equal(d.lost.length, 4);
});

test('the bag never overfills and the rest stays in the sea', () => {
  const d = dive(NEW_SAVE);
  d.loot = Array.from({ length: 6 }, () => ({ x: d.x, y: d.y, id: 'seashell', floating: true, taken: false }));
  run(d, 0.1, 0, 0);
  assert.equal(d.bag.length, 4);
  assert.equal(d.loot.filter((l) => !l.taken).length, 2);
});

test('chest needs 2 seconds beside it', () => {
  const d = dive(NEW_SAVE);
  d.loot = []; d.coinSpots = [];
  d.chests = [{ x: d.x + 20, y: d.y, id: 'silverring', blue: false, hold: 0, open: false, zone: 0 }];
  run(d, 1.8, 0, 0);
  assert.equal(d.bag.length, 0);
  run(d, 0.4, 0, 0);
  assert.deepEqual(d.bag, ['silverring']);
});

test('a brand new diver can reach and unlock 10 m, and later start there with full air', () => {
  const d = dive(NEW_SAVE);
  d.loot = [];
  run(d, 16, 0, 1);
  assert.deepEqual(d.unlocked, [10]);
  assert.ok(d.canGoHome && !d.over);
  const s = finishDive(NEW_SAVE, d);
  const again = dive(s, 2, 10);
  assert.ok(Math.abs(depthAt(again.y) - 10) < 0.01 && again.air === again.maxAir && !again.canGoHome);
});

test('buying and selling', () => {
  let s: Save = { ...NEW_SAVE, coins: 60, stash: { seashell: 2, oldwatch: 1 } };
  s = sellOne(s, 'seashell');
  assert.equal(s.coins, 63);
  s = sellAll(s);
  assert.equal(s.coins, 86);
  assert.equal(sellOne(s, 'seashell'), s);
  const sack: GearPiece = { slot: 'bag', level: 1, alt: true }, net: GearPiece = { slot: 'bag', level: 1 };
  s = buy(buy(s, net), sack);
  assert.equal(s.coins, 86 - 10 - 11);
  assert.ok(s.gear.bag === 1 && s.gear.alt!.bag && owns(s, net) && owns(s, sack), 'both are kept, the new one is worn');
  assert.equal(buy(s, net), s, 'never pay twice');
  s = equip(s, 0);
  assert.ok(!s.gear.alt!.bag && s.spares.length === 1 && owns(s, sack), 'switching loses nothing');
  assert.equal(sellSpare(s, 0).coins, s.coins + 4);
  assert.equal(buy(NEW_SAVE, net), NEW_SAVE);
});

test('the suit opens the shop: gear above the deepest zone is locked', () => {
  const rich: Save = { ...NEW_SAVE, coins: 1e6 };
  assert.ok(!isLocked(rich, { slot: 'fins', level: 1 }) && isLocked(rich, { slot: 'fins', level: 2 }));
  const deep = buy(rich, { slot: 'suit', level: 2 });
  assert.ok(deep.gear.suit === 2 && owns(deep, { slot: 'suit', level: 1 }));
  assert.ok(canBuy(deep, { slot: 'fins', level: 2, alt: true }));
  const third = buy(deep, { slot: 'suit', level: 3 });
  assert.ok(third.gear.suit === 3 && !canBuy(third, { slot: 'suit', level: 4 }), 'level 4 needs the trophy of zone 3');
  assert.ok(canBuy({ ...third, trophies: [2] }, { slot: 'suit', level: 4 }));
  const back = equip(deep, 0);
  assert.ok(back.gear.suit === 1 && !isLocked(back, { slot: 'fins', level: 2 }), 'wearing the old suit does not lock the shop');
  assert.equal(sellSpare(back, 0), back, 'suits cannot be sold');
});

test('every box does one job, and neither item of a level beats the other', () => {
  assert.equal(new Set(SLOTS.map((x) => JOB[x].stat)).size, SLOTS.length);
  for (const slot of SLOTS) {
    if (slot === 'suit') continue;
    for (let level = 1; level <= 9; level++) {
      const a: Item = itemOf({ slot, level }), b: Item = itemOf({ slot, level, alt: true });
      assert.ok(a.name !== b.name && b.price >= a.price && b.price <= a.price * 1.3 + 1);
      const wins = (x: Item, y: Item) => (Object.keys(STATS) as Stat[]).some((k) => (x.changes[k] ?? 0) > (y.changes[k] ?? 0));
      assert.ok(wins(a, b) && wins(b, a), `${a.name} / ${b.name}`);
      assert.ok(Object.keys(b.changes).length <= 2, 'at most one thing to weigh');
      if (level > 1) assert.ok(a.value > itemOf({ slot, level: level - 1, alt: true }).value || slot === 'computer', `${a.name} must beat both items of the level before`);
    }
  }
  // Even the worst mix must leave a diver who can swim and breathe
  for (let level = 1; level <= 9; level++) for (let mix = 0; mix < 512; mix++) {
    const gear = Object.fromEntries(SLOTS.map((x) => [x, level])) as unknown as Save['gear'];
    gear.alt = Object.fromEntries(SLOTS.slice(1).map((x, i) => [x, !!(mix & (1 << i))]));
    const t = statsOf(gear);
    assert.ok(t.speed >= 85 && t.air >= 28 && t.view >= 0 && t.lift >= 0 && t.bag >= 8, JSON.stringify(t));
  }
});

test('the shop suggests what the coins can pay for', () => {
  const all = (n: number) => Object.fromEntries(SLOTS.map((x) => [x, n])) as unknown as Save['gear'];
  assert.equal(nextBuy(NEW_SAVE)!.slot, 'bag'); // no coins: what to save for
  assert.deepEqual(shoppingList(NEW_SAVE), []);
  // Whatever the coins, everything on the list can be bought in that order
  for (let suit = 1; suit <= 9; suit++) for (let coins = 5; coins < 4e6; coins = Math.ceil(coins * 1.7)) for (const n of [0, suit - 1, suit]) {
    let s: Save = { ...NEW_SAVE, coins, gear: { ...all(n), suit }, trophies: suit % 2 ? [2, 3, 4, 5, 8, 11] : [] };
    for (const p of shoppingList(s)) { assert.ok(canBuy(s, p)); s = buy(s, p); }
  }
  // Straight to the best level the coins allow, not one step at a time
  assert.deepEqual(nextBuy({ ...NEW_SAVE, coins: 800, gear: { ...all(1), suit: 4 }, trophies: [3] }), { slot: 'bag', level: 4 });
  // The deeper suit as soon as the important gear is up to date, before gloves and the like
  assert.deepEqual(nextBuy({ ...NEW_SAVE, coins: 600, gear: { ...all(2), gloves: 0 } }), { slot: 'suit', level: 3 });
  // A boss is in the way of the next suit: a stronger weapon comes first
  assert.equal(nextBuy({ ...NEW_SAVE, coins: 5000, gear: { ...all(2), suit: 3 } })!.slot, 'weapon');
});

test('saves from before the dive shop keep every coin and piece', () => {
  const old = { coins: 212, gear: { ...NEW_SAVE.gear, suit: 2, fins: 2, mask: 1, bag: 1 }, spares: [{ slot: 'fins', level: 1 }, { slot: 'bag', level: 2 }], stash: { oldwatch: 1 }, dives: 14 } as Partial<Save>;
  const s = fromStored(JSON.parse(JSON.stringify(old)));
  assert.equal(s.coins, 212);
  for (const slot of SLOTS) assert.equal(s.gear[slot], old.gear![slot]);
  assert.deepEqual(s.spares.map((g) => [g.slot, g.level]), [['fins', 1], ['bag', 2]]);
  assert.ok(toEquip(s) && !toEquip(seen(s, 'bag')), 'only the better bag asks for attention');
  assert.deepEqual(fromStored(JSON.parse(JSON.stringify(s))), s, 'saving and loading again changes nothing');
});

test('old or partial saves load', () => {
  const s = fromStored({ coins: 5, gear: { bag: 1 } as Save['gear'] });
  assert.equal(s.gear.suit, 1);
  assert.equal(s.gear.bag, 1);
  assert.deepEqual(s.stash, {});
});

test('a rescue takes even a single item, and an empty bag is fine', () => {
  const d = dive(NEW_SAVE);
  rescue(d);
  assert.deepEqual([d.bag, d.lost, d.over], [[], [], 'rescued']);
  d.bag = ['seashell'];
  rescue(d);
  assert.deepEqual([d.bag, d.lost], [[], ['seashell']]);
});

test('blue chests: gear is usable, needs no bag space, survives a rescue and can be worn', () => {
  let seen = 0;
  for (let seed = 0; seed < 300; seed++) {
    const g = dive(NEW_SAVE, seed).chests.find((c) => c.gear)?.gear;
    if (g) { seen++; assert.ok(g.slot !== 'suit' && g.level === 1); }
  }
  assert.ok(seen > 75 && seen < 125, `${seen} of 300 dives had one`);
  console.log(`blue chest in ${seen} of 300 dives`);

  const d = dive(NEW_SAVE);
  d.loot = []; d.coinSpots = []; d.bag = ['seashell', 'seashell', 'seashell', 'seashell'];
  d.chests = [{ x: d.x, y: d.y, id: '', blue: true, gear: { slot: 'fins', level: 1 }, hold: 0, open: false, zone: 0 }];
  run(d, 2.2, 0, 0);
  assert.equal(d.chests[0].open, true);
  rescue(d);
  let s = finishDive(NEW_SAVE, d);
  assert.ok(toEquip(s));
  s = equip(s, s.spares.findIndex((g) => g.slot === 'fins'));
  assert.equal(s.gear.fins, 1);
  assert.ok(!toEquip(s) && s.spares.length === 0);
  assert.equal(equip(s, 0), s);

  const all = Object.fromEntries(SLOTS.map((x) => [x, 2])) as unknown as Save['gear'];
  for (let seed = 0; seed < 20; seed++) assert.equal(rollGear(all, 0, seeded(seed)), undefined);
});

test('menu marks: only when there is something to do', () => {
  assert.ok(!toSell(NEW_SAVE) && !toBuy(NEW_SAVE) && !toEquip(NEW_SAVE));
  assert.ok(toSell({ ...NEW_SAVE, stash: { seashell: 1 } }));
  assert.ok(toBuy({ ...NEW_SAVE, coins: 8 }));
  const found: Save = { ...NEW_SAVE, spares: [{ slot: 'mask', level: 1, fresh: true }] };
  assert.ok(toEquip(found) && !toSell(found), 'a better piece is for wearing, not for selling');
});

test('blue chests are never worthless: always better than all owned gear, or a full dive of coins', () => {
  // Random players: some gear worn, some better or equal pieces lying at home unworn
  for (let seed = 0; seed < 3000; seed++) {
    const rng = seeded(seed);
    const gear = { ...NEW_SAVE.gear };
    const spares: Save['spares'] = [];
    for (const slot of SLOTS) {
      if (slot !== 'suit') gear[slot] = Math.floor(rng() * 3);
      if (rng() < 0.4) spares.push({ slot, level: 1 + Math.floor(rng() * 2) });
    }
    const s: Save = { ...NEW_SAVE, gear, spares };
    for (const zone of [0, 1, 2]) {
      const g = rollGear(ownedGear(s), zone, rng);
      if (!g) { for (const slot of SLOTS) assert.ok(slot === 'suit' || ownedGear(s)[slot] >= Math.min(2, zone + 1), 'gear was still left'); continue; }
      assert.ok(g.level <= zone + 1, 'above the zone');
      assert.ok(g.level > gear[g.slot] && spares.every((x) => x.slot !== g.slot || x.level < g.level), 'not better');
    }
  }
  const d = dive(NEW_SAVE);
  d.loot = []; d.coinSpots = [];
  d.chests = [{ x: d.x, y: d.y, id: '', blue: true, hold: 0, open: false, zone: 0 }];
  run(d, 2.2, 0, 0);
  assert.equal(d.coins, ZONE_INCOME[0]);
});

test('swimming goes equally far at 120, 60, 30 and 12 frames per second', () => {
  const far = [120, 60, 30, 12].map((fps) => {
    const d = dive(NEW_SAVE);
    d.ledges = [];
    for (let i = 0; i < fps * 3; i++) step(d, 0.6, 0.8, 1 / fps, seeded(i));
    return Math.hypot(d.x - d.startX, d.y - d.startY);
  });
  for (const x of far) assert.ok(Math.abs(x - far[1]) < 4, far.map((v) => v.toFixed(1)).join(' / '));
});

test('the bar on Home shows the next suit, its boss, and disappears after the last suit', () => {
  const at = (suit: number, coins: number, trophies: number[] = []) => nextSuit({ ...NEW_SAVE, coins, trophies, gear: { ...NEW_SAVE.gear, suit } });
  assert.equal(at(1, 0)!.ready, false);
  assert.equal(at(1, 1e6)!.ready, true);
  assert.deepEqual([at(3, 1e6)!.boss, at(3, 1e6)!.ready], [2, false]);
  assert.equal(at(3, 1e6, [2])!.ready, true);
  assert.deepEqual([at(6, 1e6)!.boss, at(8, 1e8, [11])!.ready], [5, true]);
  assert.equal(at(9, 1e9), undefined);
});

test('a game can be carried to another icon as text', () => {
  const s: Save = { ...NEW_SAVE, look: { ...PRESETS[0], name: 'קל ü' }, coins: 3228, tutor: 'done', stash: { seashell: 2 } };
  assert.deepEqual(fromCode(` ${saveCode(s)}\n`), fromStored(JSON.parse(JSON.stringify(s))));
  for (const bad of ['', 'hello', 'KALDIVE', 'KALDIVEabc', saveCode(s).slice(0, -9), saveCode(NEW_SAVE)]) assert.equal(fromCode(bad), null);
});

test('saves from before the four oceans: nothing is lost and every lamp stays in its place', () => {
  const old = { coins: 48213, gear: { ...NEW_SAVE.gear, suit: 6, fins: 5, alt: { fins: true } }, spares: [{ slot: 'suit', level: 5 }], stash: { oldwatch: 3 }, checkpoints: [10, 30, 70, 120, 200, 400, 700, 1200], startFrom: 700, deepest: 1350, trophies: [0, 1, 2, 3, 4], xp: 900, claimed: ['s0-0', 'e1-2'], dives: 80, found: ['oldwatch'], ended: false, tutor: 'done' };
  const s = fromStored(JSON.parse(JSON.stringify(old)) as Partial<Save>);
  for (const k of ['coins', 'gear', 'spares', 'stash', 'trophies', 'xp', 'claimed', 'dives', 'found'] as const) assert.deepEqual(s[k], old[k as keyof typeof old], k);
  assert.deepEqual(s.seas[0].checkpoints, OCEANS[0].lamps);
  assert.equal(s.seas[0].startFrom, 500);
  assert.ok(s.seas[0].deepest === 750 && s.deepest === 750, 'half of the last zone stays half of the last zone');
  assert.ok(s.ocean === 0 && s.seas.length === 4 && s.pieces === 0 && s.spot === null);
  assert.deepEqual(fromStored(JSON.parse(JSON.stringify(s))), s, 'and it is changed only once');
  assert.ok(!oceanOpen(s, 1) && oceanOpen({ ...s, trophies: [...s.trophies, 5] }, 1));
});
