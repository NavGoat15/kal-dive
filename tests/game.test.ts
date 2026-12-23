// Run with: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { SLOTS } from '../data/gear.ts';
import { CHEST_COINS } from '../data/loot.ts';
import { WORLD_WIDTH, ZONE_INCOME } from '../data/tuning.ts';
import { depthAt, yAtDepth, CHECKPOINTS, ZONE_Y, ZONES } from '../data/zones.ts';
import { bagValue, BUILT_BOTTOM, DIVER_R, ledgeGap, makeDive, rescue, rollGear, ROPE_X, step, type Dive } from '../game/dive.ts';
import { betterSpare, buy, canBuy, equip, ownedGear, toBuy, toEquip, toSell, finishDive, fromStored, NEW_SAVE, sellAll, sellOne, sellSpare, type Save } from '../game/save.ts';

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dive = (s: Save, seed = 1, start = 0) => makeDive(s.gear, start, s.checkpoints, s.found, seeded(seed));
const run = (d: Dive, seconds: number, ix: number, iy: number) => {
  for (let i = 0; i < seconds * 60; i++) step(d, ix, iy, 1 / 60, seeded(i));
};

test('depth and world position convert both ways, and zones join up', () => {
  for (const m of [0, 5, 10, 30, 200, 700, ...CHECKPOINTS, 2000]) assert.ok(Math.abs(depthAt(yAtDepth(m)) - m) < 0.01, `${m} m`);
  ZONES.forEach((z, i) => assert.ok(ZONE_Y[i + 1] > ZONE_Y[i] && (i === 0 || z.from === ZONES[i - 1].to)));
});

test('every random map is playable: loot is reachable and the rope is clear', () => {
  for (let seed = 0; seed < 400; seed++) {
    const d = dive(NEW_SAVE, seed);
    for (const o of [...d.loot, ...d.coinSpots, ...d.chests]) {
      assert.ok(o.x > 60 && o.x < WORLD_WIDTH - 60, `seed ${seed} x ${o.x}`);
      assert.ok(d.ledges.every((l) => ledgeGap(l, o.x, o.y) > 0), `seed ${seed}: item inside a rock`);
    }
    for (let y = 0; y < BUILT_BOTTOM; y += 10) assert.ok(d.ledges.every((l) => ledgeGap(l, ROPE_X, y) > DIVER_R));
  }
});

test('air runs out, then health, then you are rescued with half the bag', () => {
  const d = dive(NEW_SAVE);
  d.loot = []; d.coinSpots = []; d.chests = [];
  d.y = 600; d.x = ROPE_X;
  run(d, 24, 0, 0);
  assert.ok(d.air > 0 && d.hp === 100);
  d.bag = ['seashell', 'seashell', 'oldwatch', 'toyduck'];
  run(d, 6, 0, 0);
  assert.ok(d.hp > 40 && d.hp < 60);
  run(d, 6, 0, 0);
  assert.equal(d.over, 'rescued');
  assert.equal(d.bag.length, 2);
  assert.equal(d.lost.length, 2);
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
  d.chests = [{ x: d.x + 20, y: d.y, id: 'silverring', blue: false, hold: 0, open: false }];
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

test('unfinished water pushes you back even with the best stage 1 gear', () => {
  const d = dive({ ...NEW_SAVE, gear: { ...NEW_SAVE.gear, fins: 2, buoyancy: 2, breathing: 2 } });
  run(d, 40, 0, 1);
  assert.ok(d.y < BUILT_BOTTOM + 260, `reached ${d.y - BUILT_BOTTOM} below`);
});

test('buying and selling', () => {
  let s: Save = { ...NEW_SAVE, coins: 60, stash: { seashell: 2, oldwatch: 1 } };
  s = sellOne(s, 'seashell');
  assert.equal(s.coins, 63);
  s = sellAll(s);
  assert.equal(s.coins, 86);
  assert.equal(sellOne(s, 'seashell'), s);
  s = buy(buy(s, 'bag'), 'bag');
  assert.equal(s.coins, 36);
  assert.equal(s.gear.bag, 2);
  assert.equal(canBuy({ ...s, coins: 1e6 }, 'bag'), false, 'level 3 is not sold yet');
  assert.equal(sellSpare(s, 0).coins, 40);
  assert.equal(buy({ ...NEW_SAVE, coins: 100 }, 'suit').spares.length, 0, 'swimsuit is never sold');
  assert.equal(buy(NEW_SAVE, 'bag'), NEW_SAVE);
});

test('old or partial saves load', () => {
  const s = fromStored({ coins: 5, gear: { bag: 1 } as Save['gear'] });
  assert.equal(s.gear.suit, 1);
  assert.equal(s.gear.bag, 1);
  assert.deepEqual(s.stash, {});
});

test('zone 1 balance: about 5 dives for all level 1 gear plus the next suit', () => {
  const games = 400;
  let total = 0, worstFirst = 1e9, income = 0, dives = 0;
  for (let g = 0; g < games; g++) {
    const rng = seeded(g);
    let s = NEW_SAVE;
    const wants = [...SLOTS].filter((x) => x !== 'suit').sort((a, b) => (a === 'bag' ? -1 : b === 'bag' ? 1 : 0));
    let n = 0;
    while (s.gear.suit < 2) {
      const d = makeDive(s.gear, 0, [], [], rng, ownedGear(s));
      // A normal player fills the bag, opens one of the two chests and finds about half the coins.
      d.bag = d.loot.slice(0, d.bagMax - 1).map((l) => l.id).concat(d.chests.filter((c) => !c.blue).slice(0, 1).map((c) => c.id));
      // Blue chests glow, so assume two out of three get opened. Better gear is worn, the rest is sold.
      for (const c of d.chests) if (c.gear && rng() < 0.67) d.gearFound.push(c.gear);
      d.coins = Math.round(d.coinSpots.length / 2) + CHEST_COINS[0];
      if (d.chests.some((c) => c.blue && !c.gear) && rng() < 0.67) d.coins += ZONE_INCOME[0];
      const worth = bagValue(d.bag) + d.coins;
      if (n === 0) worstFirst = Math.min(worstFirst, worth);
      s = sellAll(finishDive(s, d));
      for (const w of wants) if (betterSpare(s, w) >= 0) s = equip(s, betterSpare(s, w));
      while (s.spares.length > 0) s = sellSpare(s, 0);
      income += worth; dives++; n++;
      for (const w of wants) if (s.gear[w] < 1) s = buy(s, w);
      if (wants.every((w) => s.gear[w] >= 1)) s = buy(s, 'suit');
    }
    total += n;
  }
  const avg = total / games;
  console.log(`zone 1: ${avg.toFixed(1)} dives (target 5), ${(income / dives).toFixed(0)} coins per dive (target 40), worst first dive ${worstFirst}`);
  assert.ok(avg > 5 * 0.75 && avg < 5 * 1.25);
  assert.ok(worstFirst >= 10, 'first dive must pay for the bag');
});

test('rescue with an empty or single-item bag loses nothing', () => {
  const d = dive(NEW_SAVE);
  d.bag = ['seashell'];
  rescue(d);
  assert.deepEqual(d.bag, ['seashell']);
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
  d.chests = [{ x: d.x, y: d.y, id: '', blue: true, gear: { slot: 'fins', level: 1 }, hold: 0, open: false }];
  run(d, 2.2, 0, 0);
  assert.equal(d.chests[0].open, true);
  rescue(d);
  let s = finishDive(NEW_SAVE, d);
  assert.ok(toEquip(s));
  s = equip(s, betterSpare(s, 'fins'));
  assert.equal(s.gear.fins, 1);
  assert.ok(!toEquip(s) && s.spares.length === 0);
  assert.equal(equip(s, 0), s);

  const all = Object.fromEntries(SLOTS.map((x) => [x, 2])) as Save['gear'];
  for (let seed = 0; seed < 20; seed++) assert.equal(rollGear(all, 0, seeded(seed)), undefined);
});

test('menu marks: only when there is something to do', () => {
  assert.ok(!toSell(NEW_SAVE) && !toBuy(NEW_SAVE) && !toEquip(NEW_SAVE));
  assert.ok(toSell({ ...NEW_SAVE, stash: { seashell: 1 } }));
  assert.ok(toBuy({ ...NEW_SAVE, coins: 8 }));
  const found: Save = { ...NEW_SAVE, spares: [{ slot: 'mask', level: 1 }] };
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
  d.chests = [{ x: d.x, y: d.y, id: '', blue: true, hold: 0, open: false }];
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
