// Caves, creatures, pressure and supplies.
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOSS, FOE, FOES } from '../data/foes.ts';
import { SLOTS, type GearLevels } from '../data/gear.ts';
import { LOOT_BY_ID } from '../data/loot.ts';
import { OCEANS, sail, seaFloor, ZONE_END, ZONE_Y, ZONES, yAtDepth } from '../data/zones.ts';
import { CAVES, CELL, makeCave, WRECK } from '../game/cave.ts';
import { bagValue, besideCave, DIVER_R, ledgeGap, makeDive, ROPE_X, step, useKit, wayHome, type Dive, type Ledge } from '../game/dive.ts';
import { newFoe } from '../game/foes.ts';
import { hidden } from '../game/hunter.ts';
import { NEW_SAVE } from '../game/save.ts';
import { seeded } from './seeded.ts';

const level = (n: number) => Object.fromEntries(SLOTS.map((x) => [x, n])) as unknown as GearLevels;
const run = (d: Dive, seconds: number, ix = 0, iy = 0) => { for (let i = 0; i < seconds * 60 && !d.over; i++) step(d, ix, iy, 1 / 60, seeded(i)); };
const empty = (n: number, start = 0, ocean = 0) => { const d = makeDive(level(n), start, [], [], seeded(3), level(n), { ocean, calm: true }); Object.assign(d, { ledges: [], hazards: [], loot: [], chests: [], coinSpots: [], foes: [], friends: [], props: [] }); return d; };

/** All places a diver can swim to, found by flooding a fine grid. */
function flood(ledges: Ledge[], x: number, y: number, w: number, h: number) {
  const S = 20, key = (a: number, b: number) => a * 1000 + b, seen = new Set([key(Math.round(x / S), Math.round(y / S))]), todo = [[Math.round(x / S), Math.round(y / S)]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) {
      if (p < 0 || q < 0 || p * S > w || q * S > h || seen.has(key(p, q)) || ledges.some((l) => ledgeGap(l, p * S, q * S) < DIVER_R)) continue;
      seen.add(key(p, q)); todo.push([p, q]);
    }
  }
  return (o: { x: number; y: number }, near = 50) => { for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (Math.hypot(i, k) * S <= near && seen.has(key(Math.round(o.x / S) + i, Math.round(o.y / S) + k))) return true; return false; };
}

const GATED = [2, 5, 7, 8, 10, 11, 12, 14];
for (let zone = 0; zone < ZONES.length; zone++) test(`${CAVES[zone].name}: every cave has a way to the treasure and back`, () => {
  for (let seed = 0; seed < 14; seed++) {
    const c = makeCave(zone, seeded(seed * 31 + zone)), w = c.cols * CELL, h = c.rows * CELL;
    // With every door still shut: keys and switches must be in reach
    const before = flood(c.ledges, c.start.x, c.start.y, w, h);
    for (const p of c.props) assert.ok(before(p), `seed ${seed}: ${p.kind} out of reach`);
    assert.ok(c.props.some((p) => p.kind === 'exit') && c.props.some((p) => p.kind === 'pocket'));
    // Doors open, cracked walls still whole
    const after = flood(c.ledges.filter((l) => l.gate !== 'lock' && l.gate !== 'switch'), c.start.x, c.start.y, w, h);
    assert.ok(after(c.treasure), `seed ${seed}: no way to the treasure`);
    // Everything can be reached once all is open
    const all = flood(c.ledges.filter((l) => !l.gate), c.start.x, c.start.y, w, h);
    for (const o of [...c.loot, ...c.chests, ...c.coinSpots]) assert.ok(all(o, 70), `seed ${seed}: something is stuck in the rock`);
    assert.ok(!after({ x: -CELL, y: 0 }));
    const gates = c.ledges.filter((l) => l.gate === 'lock' || l.gate === 'switch').length;
    assert.equal(gates, GATED.includes(zone) ? 1 : 0);
  }
});

sail(0);
test('going into a cave and out again keeps the sea as it was', () => {
  const d = makeDive(level(1), 0, [], [], seeded(4)), hole = d.props.find((p) => p.kind === 'cave' && p.zone === 0)!, sea = d.ledges;
  d.foes = [];
  Object.assign(d, { x: hole.x, y: hole.y, bag: ['seashell'] });
  run(d, 1.3);
  assert.ok(d.cave && d.ledges !== sea && !d.canGoHome);
  d.foes = [];
  const exit = d.props.find((p) => p.kind === 'exit')!;
  run(d, 2.5);
  Object.assign(d, { x: exit.x, y: exit.y });
  run(d, 1.8);
  assert.ok(!d.cave && d.ledges === sea && Math.hypot(d.x - hole.x, d.y - hole.y) > 100);
  assert.deepEqual(d.bag.slice(0, 1), ['seashell']);
  run(d, 6); // resting outside never takes the diver back in
  assert.ok(!d.cave);
  Object.assign(d, { x: hole.x, y: hole.y, moved: d.t }); // carried straight back onto the opening: still outside
  run(d, 6);
  assert.ok(!d.cave);
  assert.equal(d.tally['cave:0'], 1);
  Object.assign(d, { x: hole.x, y: hole.y - 130 }); // away once, then back on purpose
  run(d, 0.2);
  Object.assign(d, { x: hole.x, y: hole.y });
  run(d, 1.3);
  assert.ok(d.cave, 'can still be entered again');
});

test('there is always open water outside a cave, and nearly always straight above it', () => {
  let all = 0, above = 0;
  for (let ocean = 0; ocean < OCEANS.length; ocean++) for (let seed = 0; seed < 40; seed++) {
    const d = makeDive(level(1), 0, [], [], seeded(seed), level(1), { ocean });
    for (const hole of d.props.filter((p) => p.kind === 'cave')) {
      const p = besideCave(hole, d.ledges);
      assert.ok(p, `ocean ${ocean} seed ${seed} zone ${hole.zone}`);
      assert.ok(d.ledges.every((l) => ledgeGap(l, p.x, p.y) > DIVER_R));
      all++; if (p.y < hole.y - 60) above++;
    }
  }
  sail(0);
  assert.ok(above / all > 0.9, `${above} of ${all}`);
});

test('every creature warns before it strikes, can be escaped, and falls to a few hits', () => {
  for (const k of FOES) {
    const d = empty(ZONES[k.zone].suit, 0, ZONES[k.zone].ocean);
    d.y = (ZONE_Y[k.zone] + ZONE_END[k.zone]) / 2; d.x = ROPE_X; d.air = d.maxAir = 1e6; d.hp = d.maxHp = 1e6;
    const f = newFoe(k.id, d.x + (k.sight ? Math.min(k.sight * 0.8, 240) : k.r + 5), d.y, seeded(1));
    d.foes = [f];
    let warned = 0, first = 0;
    for (let i = 0; i < 60 * 25 && !first; i++) {
      step(d, 0, 0, 1 / 60, seeded(i));
      if (f.state === 'warn') warned += 1 / 60;
      if (d.hp < 1e6) first = i;
    }
    assert.ok(first > 0, `${k.name} never hurts`);
    if (k.sight) assert.ok(warned >= 0.45, `${k.name} warned for ${warned.toFixed(2)} s`);
    assert.ok(k.hits >= 3 && (k.boss || k.hits <= 5));
    // Swinging until it is gone
    d.fire = true; d.hp = 1e6;
    for (let i = 0; i < 60 * 90 && d.foes.length; i++) { f.x = ROPE_X; d.x = f.x - k.r - 40; d.y = f.y; d.vx = d.vy = 0; step(d, 0, 0, 1 / 60, seeded(i)); }
    assert.equal(d.foes.length, 0, `${k.name} cannot be beaten`);
    if (k.boss) assert.deepEqual(d.trophies, [k.zone]);
  }
  assert.deepEqual(BOSS.map((k) => k.zone), ZONES.map((_, z) => z));
});

test('a swimmer who keeps moving gets away from every hunter', () => {
  for (const k of FOES) {
    if (k.style !== 'hunt') continue;
    const d = empty(ZONES[k.zone].suit, 0, ZONES[k.zone].ocean);
    d.y = (ZONE_Y[k.zone] + ZONE_END[k.zone]) / 2; d.x = ROPE_X - 700; d.air = d.maxAir = 1e6;
    d.foes = [newFoe(k.id, d.x - 330, d.y, seeded(2))];
    run(d, 4, 1, 0);
    assert.ok(d.hp === d.maxHp, `${k.name} catches a fleeing diver`);
  }
});

test('all zones are filled, creatures stay in their zone and the start is calm', () => {
  for (let seed = 0; seed < 40; seed++) {
    const ocean = seed % 4, d = makeDive(NEW_SAVE.gear, 0, [], [], seeded(seed), NEW_SAVE.gear, { ocean, storm: seed % 3 === 0 });
    ZONES.forEach((zone, z) => {
      if (zone.ocean !== ocean) return;
      const here = (o: { y: number }) => o.y >= ZONE_Y[z] - 130 && o.y <= ZONE_END[z] + 10;
      assert.ok(d.foes.filter((f) => FOE[f.kind].zone === z).every(here));
      assert.equal(d.foes.filter((f) => FOE[f.kind].boss && FOE[f.kind].zone === z).length, 1);
      assert.equal(d.props.filter((p) => p.kind === 'cave' && p.zone === z && !p.sub).length, 1);
      assert.ok(d.loot.filter(here).length > 25);
    });
    assert.ok(d.foes.every((f) => Math.hypot(f.x - d.x, f.y - d.y) > 350), `seed ${seed}: a creature beside the start`);
  }
});

test('too deep for the suit: it hurts more with depth, but nothing blocks the way', () => {
  const lost = [12, 28, 60].map((m) => { const d = empty(1); d.y = yAtDepth(m); d.air = 100; run(d, 1); return d.maxHp - d.hp; });
  assert.ok(lost[0] > 0 && lost[1] > lost[0] && lost[2] > lost[1], lost.join());
  const ok = empty(2); ok.y = yAtDepth(28); run(ok, 1);
  assert.equal(ok.hp, ok.maxHp);
  const deep = empty(6, 700); deep.air = 1000; run(deep, 20, 0, 1);
  assert.ok(Math.abs(deep.y - (seaFloor() - DIVER_R)) < 2 && deep.hp === deep.maxHp, 'the sea floor can be reached');
});

test('with matching gear every zone takes 10 to 18 seconds to cross', () => {
  for (let z = 0; z < ZONES.length; z++) {
    const d = empty(ZONES[z].suit, 0, ZONES[z].ocean); d.y = ZONE_Y[z] + 30; let t = 0;
    while (d.y < ZONE_END[z] - 60 && t < 40) { step(d, 0, 1, 1 / 60, seeded(1)); t += 1 / 60; }
    assert.ok(t > 9.5 && t < 18, `zone ${z + 1}: ${t.toFixed(1)} s`);
  }
});

test('supplies do what they say and are never wasted', () => {
  const make = (kit: Dive['kit']) => { const d = empty(1); d.kit = kit; d.kitLeft = 2; d.y = 800; return d; };
  const m = make('medkit'); useKit(m); assert.ok(m.kitUsed === 0, 'full health keeps the medkit');
  m.hp = 20; useKit(m); assert.deepEqual([m.hp, m.kitLeft, m.kitUsed], [70, 1, 1] as number[]);
  const a = make('air'); a.air = 2; useKit(a); assert.ok(a.air > 20);
  const l = make('lift'); l.bag = ['oldwatch']; useKit(l); assert.ok(l.over === 'home' && bagValue(l.bag) === 20);
  const r = make('repellent'); r.foes = [newFoe('crab', r.x + 120, r.y, seeded(1))]; useKit(r); run(r, 6); assert.equal(r.hp, r.maxHp);
});

test('the way home is the nearest open lamp or the surface', () => {
  const d = empty(3); d.y = yAtDepth(28); assert.equal(wayHome(d).y, 0);
  d.unlocked = [10, 30]; assert.equal(wayHome(d).y, yAtDepth(30));
});

test('submarines: both locked rooms can always be opened, and the rare thing is there the first time', () => {
  OCEANS.forEach((o, n) => {
    for (let seed = 0; seed < 25; seed++) {
      const c = makeCave(o.sub, seeded(seed * 13 + n), 'prize'), w = c.cols * CELL, h = c.rows * CELL;
      assert.equal(c.place, WRECK + n);
      const locks = c.ledges.filter((l) => l.gate === 'lock');
      assert.equal(locks.length, 2);
      const keysAt = (open: Ledge[]) => { const can = flood(c.ledges.filter((l) => l.gate !== 'rock' && !open.includes(l)), c.start.x, c.start.y, w, h); return c.props.filter((p) => p.kind === 'key' && can(p)).length; };
      assert.ok(keysAt([]) >= 1, `seed ${seed}: no first key`);
      for (const first of locks) assert.ok(keysAt([first]) >= 2, `seed ${seed}: the second door could stay shut forever`);
      const all = flood(c.ledges.filter((l) => !l.gate), c.start.x, c.start.y, w, h);
      for (const x of [...c.loot, ...c.chests, ...c.coinSpots, ...c.props]) assert.ok(all(x, 70), `seed ${seed}: out of reach`);
      assert.equal(c.chests.filter((x) => x.id === 'prize').length, 1);
    }
    const d = empty(o.gear, 0, n), made = makeDive(level(o.gear), 0, [], [], seeded(n), level(o.gear), { ocean: n, calm: true }), sub = made.props.find((p) => p.sub)!;
    d.props = [sub]; Object.assign(d, { x: sub.x, y: sub.y });
    run(d, 1.3);
    assert.ok(d.cave?.sub && d.tally[`wreck:${n}`] === 1 && d.chests.some((x) => LOOT_BY_ID[x.id]?.wreck));
  });
});

test('currents carry a diver, and never too fast to swim out of', () => {
  const d = makeDive(level(4), 0, [], [], seeded(8), level(4), { calm: true }), lane = d.hazards.find((o) => o.kind === 'flow' && o.vy > 0)!;
  Object.assign(d, { ledges: [], foes: [], loot: [], chests: [], coinSpots: [], props: [], x: lane.x, y: lane.y - lane.h * 0.4, air: 1e6, maxAir: 1e6 });
  const from = d.y;
  run(d, 1.5);
  assert.ok(d.y - from > 150, `only ${(d.y - from).toFixed(0)}`);
  run(d, 2.5, 1, 0);
  assert.ok(d.x > lane.x + lane.w / 2, 'one push to the side leaves it');
});

const hunted = (n = 4) => { const d = empty(n); d.y = yAtDepth(150); d.x = ROPE_X; d.air = d.maxAir = 1e6; d.hunterIn = 0.1; return d; };
test('the Hunter: warns first, cannot be hurt, and leaves', () => {
  const d = hunted();
  const seen: string[] = [];
  let first = 0;
  d.fire = true;
  for (let i = 0; i < 60 * 70; i++) {
    step(d, 0, 0, 1 / 60, seeded(i));
    for (const e of d.events) if (e.type === 'hunter') seen.push(e.what);
    d.events.length = 0;
    if (!first && d.hp < d.maxHp) first = i / 60;
  }
  assert.equal(seen[0], 'near');
  assert.ok(first > 5, `bites after ${first} s`);
  assert.ok(seen.includes('strike') && (seen.includes('full') || seen.includes('escaped')));
  assert.ok(d.hp > 0, 'one visit never kills a healthy diver');
});
test('the Hunter: a diver who stops beside a rock is safe, and so is one in a cave', () => {
  for (let seed = 0; seed < 12; seed++) {
    const d = hunted();
    d.ledges = [{ x1: d.x - 60, x2: d.x + 60, y: d.y + 60, r: 26, look: 1, shape: 0, zone: 3 }];
    let gone = false;
    for (let i = 0; i < 60 * 45 && !gone; i++) { step(d, 0, 0, 1 / 60, seeded(seed * 1000 + i)); gone = d.events.some((e) => e.type === 'hunter' && e.what === 'escaped'); d.events.length = 0; if (i > 120) assert.ok(hidden(d)); }
    assert.ok(gone && d.hp === d.maxHp && d.tally.escaped === 1, `seed ${seed}: hp ${d.hp}`);
  }
  const d = hunted(), made = makeDive(level(4), 0, [], [], seeded(1), level(4), { calm: true });
  d.props = made.props.filter((p) => p.kind === 'cave' && p.zone === 3 && !p.sub);
  run(d, 6); // it is hunting now
  assert.ok(d.hunter);
  Object.assign(d, { x: d.props[0].x, y: d.props[0].y });
  run(d, 1.3);
  assert.ok(d.cave && !d.hunter && d.tally.escaped === 1);
});
test('the Hunter never comes in shallow water, in the guided dive, or during a boss fight', () => {
  const d = hunted(); d.y = yAtDepth(20); d.hunterIn = 0; run(d, 5); assert.equal(d.hunter, null);
  assert.equal(makeDive(level(4), 0, [], [], seeded(1), level(4), { calm: true }).hunterIn, Infinity);
});

