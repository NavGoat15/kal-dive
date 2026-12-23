// How the diver moves: turns the state of the dive into the angles of the skeleton in art/diver.ts.
// All angles are in degrees. Arms and legs: 0 = hanging down, positive = forward, 180 = above the head.
import type { Pose } from './diver';

const blink = (t: number) => t % 4.3 < 0.12;

/** Standing on land: slow breathing, weight on both legs. */
export function standPose(t: number): Pose {
  const b = Math.sin(t * 1.5);
  return {
    turn: 0, face: 1, chest: 1 + b * 0.5, hips: 0, head: 1 - b * 0.8,
    nearArm: [-9 - b, 4 - b], farArm: [9 + b, 13 + b * 1.5],
    nearLeg: [-4, -6, 0], farLeg: [9, 3, 0],
    hand: 0, weapon: 0, hair: b * 1.2, bag: b * 2, strap: b * 4, breath: 1 + b * 0.008, blink: blink(t),
  };
}

/** What the body needs to know each frame. */
export interface Water {
  t: number;
  vx: number; vy: number; // speed in the water
  ix: number; iy: number; // thumb, -1 to 1
  surface: boolean;
  air: number; // share of the air left, 0 to 1
  hurt: number; // seconds since the last pain
  reach: { x: number; y: number; ago: number } | null; // thing being taken, measured from the diver
  blow?: { x: number; y: number; ago: number } | null; // last strike with the weapon, measured from the diver
  lamp: boolean; armed: boolean; // what the far and the near hand carry
}

/** The body's memory between frames. */
export interface Motion {
  turn: number; roll: number; side: 1 | -1; spin: number;
  effort: number; kick: number; pull: number; breath: number;
  tired: number; grab: number; grabAngle: number;
  hair: Spring; bag: Spring; strap: Spring;
}
interface Spring { at: number; v: number }

export const newMotion = (): Motion => ({
  turn: 14, roll: 1, side: 1, spin: 0, effort: 0, kick: 0, pull: 0, breath: 0, tired: 0, grab: 0, grabAngle: 60,
  hair: { at: 0, v: 0 }, bag: { at: 0, v: 0 }, strap: { at: 0, v: 0 },
});

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const near = (a: number, b: number, rate: number, dt: number) => mix(a, b, 1 - Math.exp(-rate * dt));
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** Loose things swing past their goal and settle. */
function swing(s: Spring, goal: number, stiff: number, drag: number, dt: number) {
  s.v += ((goal - s.at) * stiff - s.v * drag) * dt;
  s.at = clamp(s.at + s.v * dt, -70, 70);
}

/** Moves the body on by dt seconds and gives its pose. */
export function swim(m: Motion, w: Water, dt: number): Pose {
  // A late frame is played as small steps, or the springs would jump
  for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 60) advance(m, w, Math.min(left, 1 / 60));
  return pose(m, w);
}

function advance(m: Motion, w: Water, dt: number) {
  const push = Math.min(1, Math.hypot(w.ix, w.iy)), speed = Math.min(1.3, Math.hypot(w.vx, w.vy) / 150);
  m.effort = near(m.effort, push, push > m.effort ? 12 : 4, dt);

  // The thumb decides the direction at once; after letting go, the glide does.
  const [dx, dy] = push > 0.1 ? [w.ix, w.iy] : [w.vx / 150, w.vy / 150];
  if (Math.abs(dx) > 0.12) m.side = dx > 0 ? 1 : -1;
  else if (w.blow && w.blow.ago < 0.3 && Math.abs(w.blow.x) > 10) m.side = w.blow.x > 0 ? 1 : -1;
  else if (w.reach && push < 0.1 && Math.abs(w.reach.x) > 14) m.side = w.reach.x > 0 ? 1 : -1;
  const heading = Math.atan2(dx, -dy) * (180 / Math.PI);
  let goal = m.side * 14 + 5 * Math.sin(w.t * 0.8);
  if (w.surface && dy < 0.3) goal = m.side * (10 + 48 * Math.min(1, Math.abs(dx)));
  else if (push > 0.1 || speed > 0.25) goal = heading;

  // Left to right goes through upright; only a really long way around is taken the short way.
  let off = goal - m.turn;
  if (off > 200) off -= 360; else if (off < -200) off += 360;
  const still = push < 0.1 && speed <= 0.25;
  m.spin = near(m.spin, clamp(off * (still ? 3 : 10), -560, 560), 24, dt);
  m.turn = wrap(m.turn + m.spin * dt);
  m.roll = clamp(m.roll + Math.sign(m.side - m.roll) * Math.min(5.5 * dt, Math.abs(m.side - m.roll)), -1, 1);

  m.tired = near(m.tired, w.air < 0.3 && !w.surface ? 1 : 0, 3, dt);
  m.kick += dt * (1.9 + m.effort * (4 + 5.5 * speed) + m.tired * m.effort * 2);
  m.pull += dt * (1.1 + m.effort * 2.2);
  m.breath += dt * (1.7 + m.effort * 1.2 + m.tired * 4.5);

  const taking = w.reach && w.reach.ago < 0.35;
  m.grab = near(m.grab, taking ? 1 : 0, taking ? 16 : 6, dt);
  if (taking) {
    // Direction of the thing as seen by the turned body
    const a = (m.turn * Math.PI) / 180, bx = w.reach!.x * Math.cos(a) + w.reach!.y * Math.sin(a), by = -w.reach!.x * Math.sin(a) + w.reach!.y * Math.cos(a);
    let aim = Math.atan2(bx * (m.roll < 0 ? -1 : 1), by) * (180 / Math.PI);
    if (aim < -60) aim += 360; // arms do not go far behind the back
    m.grabAngle = near(m.grabAngle, clamp(aim, -50, 195), 14, dt);
  }

  // The water drags loose things behind the turn
  const drag = clamp(-m.spin * (m.roll < 0 ? -1 : 1) * 0.12, -45, 45);
  swing(m.hair, drag * 0.6 + Math.sin(w.t * 1.6) * 5 + Math.sin(m.kick) * 2 * m.effort, 60, 8, dt);
  swing(m.bag, drag * 0.7 + Math.sin(w.t * 1.2) * 4 + Math.sin(m.kick - 1) * 5 * m.effort, 45, 6, dt);
  swing(m.strap, drag * 1.3 + Math.sin(w.t * 2.1) * 12 + Math.sin(m.kick - 2) * 12 * m.effort, 38, 4, dt);
}

function pose(m: Motion, w: Water): Pose {
  const e = m.effort, calm = 1 - e, t = w.t;
  const speed = Math.min(1, Math.hypot(w.vx, w.vy) / 150);
  const glide = calm * speed; // still moving, not kicking
  const rest = calm * (1 - speed);
  const side = m.roll < 0 ? -1 : 1;
  const bend = clamp(m.spin * side * 0.05, -22, 22); // the head leads a turn, the legs follow
  const gasp = m.tired * Math.sin(m.breath);
  const pain = w.hurt < 0.7 ? Math.sin(Math.min(1, w.hurt / 0.14) * (Math.PI / 2)) * (1 - w.hurt / 0.7) : 0;

  /** One kick: the hip starts it, the knee and then the fin come after. */
  const leg = (phase: number, forward: number): [number, number, number] => {
    const k = m.kick + phase, power = e * (11 + 8 * speed);
    const thigh = -bend * 0.8 + 2 + power * Math.sin(k) + rest * (forward + 7 * Math.sin(k)) + glide * 3 * Math.sin(k);
    const knee = 5 + power * 0.85 * (1 - Math.sin(k - 0.6)) + rest * (24 + 9 * Math.sin(k - 0.9)) + glide * 5; // knees only bend back
    const shin = thigh - knee;
    const foot = shin - 48 - (power * 1.1 + rest * 8) * Math.sin(k - 1.5) + rest * 14;
    return [mix(thigh, 62 + forward * 0.4, pain), mix(shin, -18, pain), mix(foot, -40, pain)];
  };

  // Far arm: leads with the lamp, or pulls through the water with an empty hand. Elbows only bend forward.
  const p = m.pull;
  const lead: [number, number] = w.lamp ? [146 + 5 * Math.sin(p), 160 + 6 * Math.sin(p - 0.6)] : [92 + 58 * Math.cos(p), 116 + 50 * Math.cos(p - 0.5)];
  let far: [number, number] = [
    e * lead[0] + glide * (w.lamp ? 130 : 24) + rest * (42 + 9 * Math.sin(t * 1.1)) + bend * 0.8,
    e * lead[1] + glide * (w.lamp ? 146 : 38) + rest * (78 + 13 * Math.sin(t * 1.1 - 0.8)) + bend * 0.8,
  ];
  const back: [number, number] = w.armed ? [-10 + 7 * Math.sin(p), 8 + 9 * Math.sin(p - 0.7)] : [40 - 52 * Math.cos(p), 66 - 46 * Math.cos(p - 0.5)];
  let nearArm: [number, number] = [
    e * back[0] + glide * -10 + rest * (16 + 9 * Math.sin(t * 1.1 + 2)) + bend * 1.2,
    e * back[1] + glide * 2 + rest * (50 + 14 * Math.sin(t * 1.1 + 1.2)) + bend * 1.2,
  ];
  const to = (arm: [number, number], a: number, b: number, k: number): [number, number] => [mix(arm[0], a, k), mix(arm[1], b, k)];
  // Out of breath: the free hand goes to the throat
  if (!w.armed) nearArm = to(nearArm, 74, 192, m.tired * (1 - e * 0.75));
  else if (!w.lamp) far = to(far, 70, 188, m.tired * (1 - e * 0.75));
  const pulled = w.reach ? clamp(w.reach.ago / 0.35, 0, 1) : 1; // the hand brings the thing back to the chest
  far = to(far, mix(m.grabAngle - 2, 30, pulled * 0.6), m.grabAngle + 4 + pulled * 40, m.grab);
  if (!w.armed) nearArm = to(nearArm, m.grabAngle - 20, m.grabAngle + 14, m.grab * 0.7);
  far = to(far, 58, 128, pain);
  nearArm = to(nearArm, 38, 112, pain);

  // A strike: the arm draws back for a moment, shoots out toward the target and comes home
  let weapon = w.armed ? nearArm[1] * 0.5 : 0;
  if (w.blow && w.blow.ago < 0.36) {
    const a = (m.turn * Math.PI) / 180, bx = w.blow.x * Math.cos(a) + w.blow.y * Math.sin(a), by = -w.blow.x * Math.sin(a) + w.blow.y * Math.cos(a);
    let aim = Math.atan2(bx * side, by) * (180 / Math.PI);
    if (aim < -75) aim += 360;
    const k = Math.sin(Math.min(1, w.blow.ago / 0.07) * (Math.PI / 2)) * (1 - Math.max(0, (w.blow.ago - 0.2) / 0.16));
    nearArm = to(nearArm, aim - 6, aim + 4, k);
    weapon = mix(weapon, aim - 180, k);
  }

  return {
    turn: m.turn + pain * 7 * Math.sin(w.hurt * 46) + gasp * 1.5,
    face: Math.sin((m.roll * Math.PI) / 2),
    chest: bend + rest * 5 + pain * 26 + gasp * 3,
    hips: -bend * 0.4 + 2 * e * Math.sin(m.kick) + pain * -8,
    head: -12 - 24 * e - 16 * glide + bend * 0.5 + pain * 34 - m.tired * 8 + 3 * Math.sin(t * 0.7) * rest,
    nearArm, farArm: far, nearLeg: leg(0, 18), farLeg: leg(Math.PI, 30),
    hand: 0, weapon,
    hair: m.hair.at, bag: m.bag.at, strap: m.strap.at,
    breath: 1 + Math.sin(m.breath) * (0.012 + 0.03 * m.tired),
    blink: blink(t) || pain > 0.25,
  };
}
