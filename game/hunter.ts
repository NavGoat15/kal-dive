// The Hunter: one huge animal that sometimes comes in deep water. Nothing hurts it. It always gives a clear warning first, it always
// loses a diver who stops beside a rock or goes into a cave, and it always leaves again after a while.
import { BASE_SPEED, HUNTER_BITE, STORM_DAMAGE } from '../data/tuning.ts';
import { isFirst, wallLeft, wallRight } from '../data/zones.ts';
import { DIVER_R, ledgeGap, type Dive, type Rng } from './dive.ts';

/** x, y is its mouth. warn: far away, only heard. hunt: comes for you. aim: opens its mouth. lunge: strikes. turn: swims past after a strike. search: lost you. */
export interface Hunter { x: number; y: number; vx: number; vy: number; dir: 1 | -1; state: 'warn' | 'hunt' | 'aim' | 'lunge' | 'turn' | 'search' | 'leave'; t: number; age: number; bites: number; seenX: number; seenY: number; aimX: number; aimY: number }

const WARN = 4.5, AIM = 0.75, LUNGE = 0.8, TURN = 2.2, SEARCH = 6, LEAVE = 5, LONGEST = 32;
/** Water deep enough for it: from the Drop-Off in the first ocean, below the first zone in the others. */
export const huntsIn = (zone: number) => (zone < 6 ? zone > 2 : !isFirst(zone));

const besideRock = (d: Dive) => d.x < wallLeft(d.y) + DIVER_R + 60 || d.x > wallRight(d.y) - DIVER_R - 60 || d.ledges.some((l) => ledgeGap(l, d.x, d.y) < DIVER_R + 42);
export const hidden = (d: Dive) => d.hide >= 1;

function go(h: Hunter, state: Hunter['state']) { h.state = state; h.t = 0; }
function leave(d: Dive, h: Hunter, escaped: boolean) {
  go(h, 'leave');
  h.aimX = h.x < d.x ? -1 : 1;
  if (escaped) d.tally.escaped = (d.tally.escaped ?? 0) + 1;
  d.events.push({ type: 'hunter', what: escaped ? 'escaped' : 'full' });
}
/** A cave is too small for it. */
export function slipAway(d: Dive) {
  if (!d.hunter) return;
  if (d.hunter.state !== 'leave') { d.tally.escaped = (d.tally.escaped ?? 0) + 1; d.events.push({ type: 'hunter', what: 'escaped' }); }
  d.hunter = null;
  d.hunterIn = 90;
}

export function moveHunter(d: Dive, dt: number, rng: Rng) {
  if (d.cave) return;
  const still = Math.hypot(d.ix, d.iy) < 0.15 && Math.hypot(d.vx, d.vy) < 150;
  d.hide = Math.max(0, Math.min(1.2, d.hide + (still && besideRock(d) ? dt / 0.6 : -dt / 0.15)));
  const deep = huntsIn(d.zone), v = (BASE_SPEED * d.stats.speed) / 100;
  const h = d.hunter;
  if (!h) {
    if (!deep || d.boss) return;
    d.hunterIn -= dt;
    if (d.hunterIn > 0) return;
    const side = rng() < 0.5 ? -1 : 1;
    d.hunter = { x: d.x + side * 1900, y: d.y + 260, vx: 0, vy: 0, dir: side < 0 ? 1 : -1, state: 'warn', t: 0, age: 0, bites: 0, seenX: d.x, seenY: d.y, aimX: 0, aimY: 0 };
    d.events.push({ type: 'hunter', what: 'near' });
    return;
  }
  h.t += dt;
  h.age += dt;
  const dx = d.x - h.x, dy = d.y - h.y, dist = Math.hypot(dx, dy) || 1, lost = hidden(d);
  let wantX = 0, wantY = 0, quick = 2;
  const to = (x: number, y: number, speed: number) => { const a = x - h.x, b = y - h.y, len = Math.hypot(a, b) || 1, k = Math.min(1, len / 120); wantX = (a / len) * speed * k; wantY = (b / len) * speed * k; };
  if (h.state !== 'leave' && h.state !== 'warn' && !lost) { h.seenX = d.x; h.seenY = d.y; }
  if (h.state !== 'leave' && (!deep || h.age > LONGEST)) leave(d, h, true);

  if (h.state === 'warn') { // keeps out of sight, on the same side
    h.x = d.x - h.dir * 1900 + h.dir * 700 * (h.t / WARN); h.y = d.y + 260;
    if (h.t > WARN) go(h, lost ? 'search' : 'hunt');
  } else if (h.state === 'hunt') {
    to(d.x, d.y, v * 0.8);
    if (lost) { go(h, 'search'); d.events.push({ type: 'hunter', what: 'lost' }); } else if (dist < 400) { go(h, 'aim'); d.events.push({ type: 'hunter', what: 'strike' }); }
  } else if (h.state === 'aim') {
    wantX = -h.dir * 60; quick = 5;
    if (h.t < AIM * 0.7) { h.aimX = dx / dist; h.aimY = dy / dist; } // after this it no longer turns: time to dodge
    if (lost) go(h, 'search'); else if (h.t > AIM) go(h, 'lunge');
  } else if (h.state === 'lunge') {
    wantX = h.aimX * v * 1.9; wantY = h.aimY * v * 1.9; quick = 12;
    if (dist < 84 && d.t > d.safeUntil && !d.over) {
      d.hp = Math.max(0, d.hp - d.maxHp * HUNTER_BITE * (d.storm ? STORM_DAMAGE : 1) * (1 - d.stats.guard / 200));
      d.safeUntil = d.t + 1.6; d.hurtAt = d.t; h.bites++;
      d.tally.hurt = (d.tally.hurt ?? 0) + 1;
      d.vx += h.aimX * 420; d.vy += h.aimY * 420;
      d.events.push({ type: 'hurt' });
    }
    if (h.t > LUNGE) { if (h.bites > 1) leave(d, h, false); else go(h, 'turn'); }
  } else if (h.state === 'turn') {
    wantX = h.dir * v * 0.9; wantY = Math.sign(h.aimY) * v * 0.2;
    if (h.t > TURN) go(h, lost ? 'search' : 'hunt');
  } else if (h.state === 'search') { // slowly past the last place it saw you
    to(h.seenX + Math.sin(h.t * 0.9) * 420, h.seenY - 150 + Math.sin(h.t * 1.7) * 70, v * 0.55);
    if (!lost && dist < 700) go(h, 'hunt'); else if (h.t > SEARCH) leave(d, h, true);
  } else {
    wantX = h.aimX * v * 1.1; wantY = v * 0.35;
    if (h.t > LEAVE) { d.hunter = null; d.hunterIn = 70 + rng() * 60; return; }
  }
  const e = 1 - Math.exp(-quick * dt);
  h.vx += (wantX - h.vx) * e; h.vy += (wantY - h.vy) * e;
  if (h.state !== 'warn') { h.x += h.vx * dt; h.y = Math.max(200, h.y + h.vy * dt); }
  const look = h.state === 'aim' || h.state === 'lunge' ? h.aimX : h.state === 'warn' ? h.dir : h.vx;
  if (Math.abs(look) > (h.state === 'aim' || h.state === 'lunge' ? 0.05 : 30)) h.dir = look > 0 ? 1 : -1;
}
