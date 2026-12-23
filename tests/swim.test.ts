import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newMotion, swim, type Water } from '../art/swim.ts';

const calm: Water = { t: 0, vx: 0, vy: 0, ix: 0, iy: 0, surface: false, air: 1, hurt: 9, reach: null, lamp: false, armed: false };
const go = (ix: number, iy: number): Partial<Water> => ({ ix, iy, vx: ix * 160, vy: iy * 160 });

test('the body answers the thumb at once, but rolls instead of flipping', () => {
  const m = newMotion();
  let t = 0;
  const play = (seconds: number, w: Partial<Water>, look?: (p: ReturnType<typeof swim>) => void) => {
    for (let i = 0; i < seconds * 60; i++) { t += 1 / 60; const p = swim(m, { ...calm, ...w, t }, 1 / 60); look?.(p); }
  };
  play(1, go(1, 0));
  assert.ok(Math.abs(m.turn - 90) < 5 && m.roll === 1, 'lies to the right');
  const before = m.turn;
  play(0.1, go(-1, 0));
  assert.ok(before - m.turn > 15, `turned only ${before - m.turn} degrees in 0.1 s`);
  let face = 9, turn = m.turn;
  play(1, go(-1, 0), (p) => {
    if (face !== 9) assert.ok(Math.abs(p.face - face) < 0.2, 'the roll jumped');
    assert.ok(Math.abs(p.turn - turn) < 15, 'the turn jumped');
    face = p.face; turn = p.turn;
  });
  assert.ok(Math.abs(m.turn + 90) < 5 && (m.roll as number) === -1, 'lies to the left');
});

test('knees and elbows never bend the wrong way, and numbers stay sane in every state', () => {
  const m = newMotion();
  for (let i = 0; i < 6000; i++) {
    const a = Math.floor(i / 40) * 2.1, on = Math.floor(i / 90) % 3 > 0 ? 1 : 0;
    const p = swim(m, {
      ...calm, ...go(Math.cos(a) * on, Math.sin(a) * on), t: i / 60, air: i % 1000 < 300 ? 0.1 : 1, hurt: (i % 400) / 60,
      reach: i % 500 < 90 ? { x: Math.cos(a) * 40, y: Math.sin(a) * 40, ago: (i % 90) / 60 } : null, lamp: i % 2000 > 1000, armed: i % 3000 > 1500,
    }, i % 7 === 0 ? 0.08 : 1 / 60);
    for (const leg of [p.nearLeg, p.farLeg]) assert.ok(leg[0] - leg[1] > 0, `knee ${leg}`);
    for (const arm of [p.nearArm, p.farArm]) assert.ok(arm[1] - arm[0] > -8, `elbow ${arm} at ${i}`);
    for (const v of Object.values(p).flat()) assert.ok(typeof v === 'boolean' || (Number.isFinite(v) && Math.abs(v) < 400));
  }
});
