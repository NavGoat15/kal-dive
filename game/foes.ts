// How creatures move and fight. Works on the same Dive as game/dive.ts.
import { GEAR } from '../data/gear.ts';
import { FOE, foeHealth, WEAPONS, ZONE_DAMAGE, type FoeKind } from '../data/foes.ts';
import { BASE_SPEED, STORM_DAMAGE, ZONE_INCOME } from '../data/tuning.ts';
import { ZONES } from '../data/zones.ts';
import { DIVER_R, ledgeGap, rollLoot, type Dive, type Rng } from './dive.ts';

export interface Foe {
  kind: string; x: number; y: number; homeX: number; homeY: number; vx: number; vy: number;
  hp: number; maxHp: number; state: 'idle' | 'chase' | 'warn' | 'dash' | 'rest'; t: number; // t = seconds in this state
  dir: 1 | -1; aimX: number; aimY: number; stun: number; hurtAt: number; spit: number; seed: number;
}
export interface Shot { x: number; y: number; vx: number; vy: number; left: number; bad: boolean; hit: Foe[] }

export function newFoe(kind: string, x: number, y: number, rng: Rng): Foe {
  const hp = foeHealth(FOE[kind]);
  return { kind, x, y, homeX: x, homeY: y, vx: 0, vy: 0, hp, maxHp: hp, state: 'idle', t: 0, dir: rng() < 0.5 ? 1 : -1, aimX: 1, aimY: 0, stun: 0, hurtAt: -9, spit: 0, seed: rng() * 100 };
}

/** How fast a diver with matching gear swims in this zone. Creatures are measured against it. */
export const pace = (zone: number) => (BASE_SPEED * GEAR.fins.values[ZONES[zone].suit]) / 100;
const go = (f: Foe, state: Foe['state']) => { f.state = state; f.t = 0; };

export function hurtDiver(d: Dive, amount: number, sting: boolean, fromX: number, fromY: number) {
  if (d.t < d.safeUntil || d.over) return;
  const guard = (d.stats.guard / 100) * (sting ? 1 : 0.5);
  d.hp = Math.max(0, d.hp - amount * (d.storm ? STORM_DAMAGE : 1) * (1 - guard));
  d.safeUntil = d.t + 1.1;
  d.hurtAt = d.t;
  d.tally.hurt = (d.tally.hurt ?? 0) + 1;
  const len = Math.hypot(d.x - fromX, d.y - fromY) || 1;
  d.vx += ((d.x - fromX) / len) * 260;
  d.vy += ((d.y - fromY) / len) * 260;
  d.events.push({ type: 'hurt' });
}

export function moveFoes(d: Dive, dt: number, rng: Rng) {
  d.boss = null;
  for (const f of d.foes) {
    if (Math.abs(f.y - d.y) > 1300 || Math.abs(f.x - d.x) > 1300) {
      if (FOE[f.kind].boss && f.hp < f.maxHp) { f.hp = f.maxHp; f.x = f.homeX; f.y = f.homeY; go(f, 'idle'); } // a boss you run from is fresh again
      continue;
    }
    moveFoe(d, f, FOE[f.kind], dt, rng);
  }
}

function moveFoe(d: Dive, f: Foe, k: FoeKind, dt: number, rng: Rng) {
  f.t += dt;
  const speed = pace(k.zone), dx = d.x - f.x, dy = d.y - f.y, dist = Math.hypot(dx, dy) || 1, gap = dist - k.r - DIVER_R;
  const angry = k.boss && f.hp < f.maxHp / 2; // a wounded boss is faster
  if (k.boss && f.state !== 'idle') d.boss = f;
  if (f.stun > 0) { f.stun -= dt; f.vx *= 1 - 4 * dt; f.vy *= 1 - 4 * dt; f.x += f.vx * dt; f.y += f.vy * dt; return; }

  let wantX = 0, wantY = 0, quick = 3;
  const sight = k.sight * (d.gear.breathing > 5 ? 0.65 : 1); // the rebreather makes no bubbles
  const sees = !d.over && k.sight > 0 && dist < sight + k.r && (k.boss || d.repel <= 0);
  const far = Math.hypot(f.x - f.homeX, f.y - f.homeY) > (k.boss ? 900 : k.style === 'hunt' ? 750 : 330);

  if (k.style === 'drift') {
    wantX = Math.sin(d.t * 0.35 + f.seed) * 24; wantY = Math.sin(d.t * 0.9 + f.seed * 2) * 26 + (f.homeY - f.y) * 0.2; quick = 1.5;
  } else if (k.style !== 'still') {
    if (d.repel > 0 && !k.boss && dist < 420) { wantX = (-dx / dist) * speed * 0.8; wantY = (-dy / dist) * speed * 0.8; go(f, 'idle'); }
    else if (f.state === 'idle') {
      const backX = f.homeX - f.x, backY = f.homeY - f.y;
      if (k.style === 'ambush') { wantX = backX * 1.2; wantY = backY * 1.2; }
      else { wantX = f.dir * speed * 0.22; wantY = backY * 0.6 + Math.sin(d.t + f.seed) * 10; if (Math.abs(backX) > (k.boss ? 160 : 190) && Math.sign(backX) !== f.dir) f.dir = f.dir > 0 ? -1 : 1; }
      if (sees && f.t > 0.5 && !far) { go(f, 'chase'); if (k.boss) d.events.push({ type: 'boss', kind: f.kind }); }
    } else if (f.state === 'chase') {
      const run = speed * (k.style === 'hunt' ? 0.68 : 0.42) * (angry ? 1.25 : 1);
      wantX = (dx / dist) * run; wantY = (dy / dist) * run;
      if (far || (!sees && dist > sight * 1.5 + k.r)) go(f, 'idle');
      else if (gap < (k.boss ? 260 : 150) && f.t > 0.35) go(f, 'warn');
    } else if (f.state === 'warn') {
      wantX = (-dx / dist) * 40; wantY = (-dy / dist) * 40; // draws back before it strikes
      if (f.t < k.warn * 0.75) { f.aimX = dx / dist; f.aimY = dy / dist; } // after this it no longer turns: time to dodge
      if (f.t > k.warn * (angry ? 0.8 : 1)) {
        go(f, 'dash');
        if (k.boss && ++f.spit % 2 === 0) { // every second attack of a boss is a spray
          const n = angry ? 7 : 5, base = Math.atan2(dy, dx);
          for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.32; d.shots.push({ x: f.x + Math.cos(a) * k.r * 0.8, y: f.y + Math.sin(a) * k.r * 0.8, vx: Math.cos(a) * speed * 0.95, vy: Math.sin(a) * speed * 0.95, left: 2.6, bad: true, hit: [] }); }
          go(f, 'rest');
        }
        d.events.push({ type: 'strike' });
      }
    } else if (f.state === 'dash') {
      const run = speed * (k.boss ? 1.75 : 1.65); quick = 14;
      wantX = f.aimX * run; wantY = f.aimY * run;
      if (f.t > (k.boss ? 0.6 : 0.42)) go(f, 'rest');
    } else { // rest: the moment to hit back
      wantX = Math.sin(f.seed + d.t) * 20; wantY = Math.cos(f.seed + d.t) * 20;
      if (f.t > (k.boss ? (angry ? 1 : 1.5) : 1.3)) go(f, sees ? 'chase' : 'idle');
    }
  }
  const e = 1 - Math.exp(-quick * dt);
  f.vx += (wantX - f.vx) * e; f.vy += (wantY - f.vy) * e;
  if (k.style !== 'still') { f.x += f.vx * dt; f.y += f.vy * dt; }
  if (k.style !== 'drift' && k.style !== 'still') {
    const look = f.state === 'dash' ? f.aimX : f.state === 'idle' ? f.vx : dx;
    if (Math.abs(look) > (f.state === 'idle' ? 6 : 0.1)) f.dir = look > 0 ? 1 : -1;
    // Rocks stop creatures too, except those that live in them
    if (k.style !== 'ambush' && !k.boss) for (const l of d.ledges) {
      const push = Math.min(k.r, 30) - ledgeGap(l, f.x, f.y);
      if (push > 0) { const nx = Math.max(l.x1, Math.min(l.x2, f.x)), ny = Math.max(l.y, Math.min(l.y2 ?? l.y, f.y)), len = Math.hypot(f.x - nx, f.y - ny) || 1; f.x += ((f.x - nx) / len) * push; f.y += ((f.y - ny) / len) * push; }
    }
    if (f.y < 60 + k.r && !d.cave) f.y = 60 + k.r;
  }
  if (gap < -8 && (k.sting && (k.style === 'drift' || k.style === 'still') || f.state === 'dash')) hurtDiver(d, ZONE_DAMAGE[k.zone] * (k.boss ? 1.4 : 1), !!k.sting, f.x, f.y);
}

export function hitFoe(d: Dive, f: Foe, damage: number, rng: Rng) {
  const k = FOE[f.kind], { stun } = WEAPONS[d.gear.weapon];
  f.hp -= damage;
  f.hurtAt = d.t;
  if (stun) f.stun = k.boss ? stun * 0.25 : stun;
  if (!k.boss) { const len = Math.hypot(f.x - d.x, f.y - d.y) || 1; f.vx += ((f.x - d.x) / len) * 120; f.vy += ((f.y - d.y) / len) * 120; if (k.style !== 'drift' && k.style !== 'still' && f.state === 'idle') go(f, 'chase'); }
  d.events.push({ type: 'hit' });
  if (f.hp > 0) return;
  d.foes.splice(d.foes.indexOf(f), 1);
  d.tally.kill = (d.tally.kill ?? 0) + 1;
  d.tally[`kill:${f.kind}`] = (d.tally[`kill:${f.kind}`] ?? 0) + 1;
  for (let i = 0; i < (k.boss ? 26 : 9); i++) d.bubbles.unshift({ x: f.x + (rng() - 0.5) * k.r * 2, y: f.y + (rng() - 0.5) * k.r * 1.6, r: 3 + rng() * 6, age: 1.5 + rng() * 1.5 });
  if (k.boss) {
    d.trophies.push(k.zone);
    d.tally[`boss:${k.zone}`] = 1;
    const pay = Math.round(ZONE_INCOME[k.zone] * 0.6);
    d.coins += pay;
    for (let i = 0; i < 3; i++) d.loot.push({ x: f.x + (i - 1) * 70, y: f.y, id: rollLoot(k.zone, rng, 2), floating: true, taken: false });
    d.events.push({ type: 'trophy', zone: k.zone, amount: pay });
    d.boss = null;
  } else {
    if (rng() < 0.4) d.loot.push({ x: f.x, y: f.y, id: rollLoot(k.zone, rng), floating: true, taken: false });
    d.events.push({ type: 'kill', kind: f.kind });
  }
}

/** The attack button: strikes the nearest creature in reach, or swings at the water. */
export function attack(d: Dive, rng: Rng) {
  const w = WEAPONS[d.gear.weapon];
  let best: Foe | undefined, near = Infinity;
  for (const f of d.foes) {
    const gap = Math.hypot(f.x - d.x, f.y - d.y) - FOE[f.kind].r;
    if (gap < w.range && gap < near) { best = f; near = gap; }
  }
  // Cracked walls can be broken too
  const wall = d.ledges.find((l) => l.gate === 'rock' && ledgeGap(l, d.x, d.y) < Math.max(70, Math.min(w.range, 140)));
  d.cool = w.every;
  const damage = d.stats.damage;
  if (!best && wall) {
    d.swing = { x: (wall.x1 + wall.x2) / 2, y: (wall.y + (wall.y2 ?? wall.y)) / 2, t: d.t };
    wall.hp = (wall.hp ?? 3) - 1;
    d.events.push({ type: 'hit' });
    if (wall.hp <= 0) { d.ledges.splice(d.ledges.indexOf(wall), 1); d.tally.secret = (d.tally.secret ?? 0) + 1; d.events.push({ type: 'opened', what: 'rock' }); }
    return;
  }
  const fx = best ? best.x - d.x : d.vx || 1, fy = best ? best.y - d.y : d.vy, len = Math.hypot(fx, fy) || 1;
  d.swing = { x: d.x + (fx / len) * 80, y: d.y + (fy / len) * 80, t: d.t };
  if (w.shoots) d.shots.push({ x: d.x, y: d.y, vx: (fx / len) * 950, vy: (fy / len) * 950, left: (w.range + 60) / 950, bad: false, hit: [] });
  else if (best) hitFoe(d, best, damage, rng);
  d.events.push({ type: 'swing' });
}

export function moveShots(d: Dive, dt: number, rng: Rng) {
  for (let i = d.shots.length - 1; i >= 0; i--) {
    const s = d.shots[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.left -= dt;
    let gone = s.left <= 0;
    if (s.bad) {
      if (Math.hypot(s.x - d.x, s.y - d.y) < DIVER_R + 10) { hurtDiver(d, ZONE_DAMAGE[d.cave?.zone ?? Math.max(0, d.zone)], false, s.x, s.y); gone = true; }
    } else {
      for (const f of [...d.foes]) {
        if (s.hit.includes(f) || Math.hypot(f.x - s.x, f.y - s.y) > FOE[f.kind].r + 12) continue;
        s.hit.push(f);
        hitFoe(d, f, d.stats.damage, rng);
        if (!WEAPONS[d.gear.weapon].pierces) { gone = true; break; }
      }
    }
    if (gone) d.shots.splice(i, 1);
  }
}
