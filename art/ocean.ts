// Draws the dive (drawDive) and the calm background behind the diver on the Home page (drawBeach).
import { ClipOp, Skia, type SkCanvas, type SkPicture } from '@shopify/react-native-skia';
import { GEAR } from '../data/gear.ts';
import type { Look } from '../data/looks';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot.ts';
import { CHEST_SECONDS, VIEW_WIDTH, WORLD_WIDTH } from '../data/tuning.ts';
import { CHECKPOINTS, yAtDepth, ZONE_Y, ZONES } from '../data/zones.ts';
import { BUILT_BOTTOM, ROPE_X, wallLeft, wallRight, type Dive, type Ledge } from '../game/dive.ts';
import { drawDiver } from './diver.ts';
import { drawChest, drawCoin, drawGlow, drawItem } from './items.ts';
import { drawOnce, fill, grad, line, radial, record, rect, round, shape, still } from './pen.ts';

const WORLD_BOTTOM = ZONE_Y[ZONE_Y.length - 1];
const DIVER_SCALE = 0.5;

const weed = (look: number) => still(`weed${look}`, (c) => {
  const colors = [['#3BC98F', '#1C8D6B'], ['#7ED957', '#3E9E4B'], ['#FF9EB5', '#D9608A']][look];
  if (look === 2) { // branching coral
    c.drawPath(shape('M0 2 V-26 M0 -10 C-8 -12 -11 -18 -11 -28 M0 -14 C8 -16 11 -22 10 -34 M0 -24 C-3 -28 -3 -34 -2 -38'), line(colors[1], 8));
    c.drawPath(shape('M0 2 V-26 M0 -10 C-8 -12 -11 -18 -11 -28 M0 -14 C8 -16 11 -22 10 -34 M0 -24 C-3 -28 -3 -34 -2 -38'), line(colors[0], 5));
    return;
  }
  const blades = look === 0 ? 'M-6 4 C-16 -16 -2 -30 -10 -54 C2 -36 2 -16 0 4 Z M0 4 C-6 -24 10 -40 3 -74 C16 -46 12 -20 7 4 Z M6 4 C8 -12 18 -20 18 -40 C26 -20 18 -6 12 4 Z'
    : 'M-9 4 C-14 -8 -20 -14 -24 -28 C-12 -20 -6 -10 -4 4 Z M-3 4 C-6 -14 -6 -24 -8 -42 C2 -26 4 -12 3 4 Z M3 4 C6 -10 12 -18 20 -32 C20 -16 14 -4 9 4 Z';
  c.drawPath(shape(blades), grad(0, -70, 0, 4, colors));
});

const ledgePictures = new WeakMap<Ledge, SkPicture>();
function ledgePicture(l: Ledge): SkPicture {
  let p = ledgePictures.get(l);
  if (!p) {
    p = record((c) => {
      const w = (l.x2 - l.x1) / 2, r = Math.round(l.r);
      const body = round(-w - r, -r, (w + r) * 2, r * 2, r);
      c.drawRRect(round(-w - r + 6, -r + 12, (w + r) * 2 - 12, r * 2, r), fill('#0B5E78', 0.18));
      for (const [x, k] of [[-0.6, 0.62], [0.05, 0.8], [0.62, 0.55]]) c.drawCircle(x * w, r * 0.5, r * k, grad(0, -r, 0, r * 1.3, ['#5798A6', '#35708A']));
      c.drawRRect(body, grad(0, -r, 0, r, ['#8CC3BE', '#5798A6', '#3D7C93']));
      c.save();
      c.clipRRect(body, ClipOp.Intersect, true);
      // Rounded stones inside the rock, then a cap of sand
      for (let i = 0; i < 4; i++) {
        const x = -w - r + ((i + 0.5 + ((l.look >> i) % 3) * 0.14) / 4) * (w + r) * 2;
        c.drawCircle(x, r * 0.75, r * 0.8, fill(i % 2 ? '#4A8CA0' : '#66A9B2', 0.55));
      }
      c.drawOval(rect(-w - r * 1.3, -r * 2.1, (w + r * 1.3) * 2, r * 1.75), fill('#D9BE84'));
      c.drawOval(rect(-w - r * 1.3, -r * 2.25, (w + r * 1.3) * 2, r * 1.75), fill('#F6E3B0'));
      c.restore();
    });
    ledgePictures.set(l, p);
  }
  return p;
}

/** Rock cliffs on both sides of the world. */
const cliffs = () => still('cliffs', (c) => {
  for (const side of [0, 1]) {
    const b = Skia.PathBuilder.Make();
    const edge = side ? wallRight : wallLeft;
    const out = side ? WORLD_WIDTH + 400 : -400;
    b.moveTo(out, -26);
    b.lineTo(edge(-26), -26);
    for (let y = -10; y < BUILT_BOTTOM + 1400; y += 14) b.lineTo(edge(y), y);
    b.lineTo(out, BUILT_BOTTOM + 1400).close();
    const path = b.detach();
    c.drawPath(path, grad(0, 0, 0, BUILT_BOTTOM + 900, ['#79BDBB', '#3F8CA0', '#1F6786', '#0E3F63']));
    c.drawPath(path, line('#BDEBE0', 5, 0.35));
  }
});

/** Soft rock shapes far away. They move slower than the diver, which gives a feeling of depth. */
const farRocks = () => still('far', (c) => {
  for (let i = 0; i < 9; i++) {
    const x = (i * 397) % 1000, y = 420 + i * 190;
    c.save();
    c.translate(x, y);
    c.drawPath(shape('M-190 130 C-200 40 -120 20 -90 -30 C-60 -90 20 -100 50 -40 C70 0 150 10 180 60 C200 100 190 130 180 130 C100 170 -110 170 -190 130 Z'), fill('#0E7E9E', 0.16));
    c.restore();
  }
});

const ray = () => still('ray', (c) => {
  // Many thin layers, each a little narrower, give the beam soft edges
  for (let i = 0; i < 7; i++) {
    const w = 34 - i * 4.4;
    c.drawPath(shape(`M${-w} -20 H${w} L${w * 3.4} 900 H${-w * 3.4} Z`), grad(0, 0, 0, 900, ['#FFFFFF12', '#FFFFFF00']));
  }
});

const FISH = [['#FFC25C', '#F28C38'], ['#8FE3FF', '#3BA3E8'], ['#FFA3B8', '#F0617F']];
const fish = (look: number) => still(`fish${look}`, (c) => {
  c.drawPath(shape('M-6 0 C-10 -5 -14 -6 -16 -6 C-14 -2 -14 2 -16 6 C-14 6 -10 5 -6 0 Z'), fill(FISH[look][1]));
  c.drawPath(shape('M-8 0 C-4 -8 6 -8 12 0 C6 8 -4 8 -8 0 Z'), grad(0, -6, 0, 6, FISH[look]));
  c.drawCircle(7, -1.4, 1.5, fill('#1B2F3A'));
});

const glowItem = (id: string) => still(`loot${id}`, (c) => {
  const { rarity } = LOOT_BY_ID[id];
  drawGlow(c, LOOT_RARITY[rarity].color, 30 + rarity * 5);
  drawItem(c, id);
});

function bubble(c: SkCanvas, x: number, y: number, r: number, alpha: number) {
  c.drawCircle(x, y, r, fill('#FFFFFF', alpha * 0.25));
  c.drawCircle(x, y, r, line('#FFFFFF', 1.4, alpha));
  c.drawCircle(x - r * 0.35, y - r * 0.35, r * 0.22, fill('#FFFFFF', alpha));
}

/** What the camera and the diver's body are doing. Only affects looks, so it lives here and not in the rules. */
export interface View { camX: number; camY: number; facing: number; tilt: number; flash: number }
export const newView = (d: Dive): View => ({ camX: d.x, camY: d.y, facing: 1, tilt: 30, flash: 0 });

export function drawDive(c: SkCanvas, d: Dive, look: Look, v: View, w: number, h: number, dt: number) {
  const scale = w / VIEW_WIDTH;
  const vh = h / scale;
  const t = d.t;

  // Camera: glides toward a point slightly ahead of the diver
  const follow = Math.min(1, dt * 4);
  v.camX += (d.x + d.vx * 0.25 - v.camX) * follow;
  v.camY += (d.y + d.vy * 0.3 - v.camY) * follow;
  const left = Math.max(-10, Math.min(WORLD_WIDTH + 10 - VIEW_WIDTH, v.camX - VIEW_WIDTH / 2));
  const top = Math.max(-170, v.camY - vh / 2);
  const bottom = top + vh, right = left + VIEW_WIDTH;
  const sees = (x: number, y: number, m: number) => x > left - m && x < right + m && y > top - m && y < bottom + m;

  c.save();
  c.scale(scale, scale);
  c.translate(-left, -top);

  // Water
  const stops = [ZONES[0].top, ...ZONES.map((z) => z.bottom)];
  c.drawRect(rect(left, top, VIEW_WIDTH, vh + 1), grad(0, 0, 0, WORLD_BOTTOM, stops, ZONE_Y.map((y) => y / WORLD_BOTTOM)));
  if (top < 900) {
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(120 + i * 300 + (left - 500) * 0.25, 0);
      c.rotate(9 + Math.sin(t * 0.35 + i * 1.7) * 4, 0, 0);
      c.drawPicture(ray());
      c.restore();
    }
  }
  c.save();
  c.translate(left * 0.55, top * 0.45);
  c.drawPicture(farRocks());
  c.restore();

  // Fish
  for (const s of d.schools) {
    if (!sees(s.x, s.y, 90)) continue;
    for (let i = 0; i < 7; i++) {
      const spread = 1 + s.scare * 1.3;
      c.save();
      c.translate(s.x + ((i * 37) % 90 - 45) * spread, s.y + ((i * 23) % 54 - 27) * spread + Math.sin(t * 2 + i) * 4);
      c.scale(s.dir * 0.85, 0.85);
      c.rotate(Math.sin(t * 7 + i * 2) * 5, 0, 0);
      c.drawPicture(fish(s.look));
      c.restore();
    }
  }

  // The anchor rope, with a glowing marker at each built checkpoint
  c.drawLine(ROPE_X, -8, ROPE_X, BUILT_BOTTOM - 26, line('#F6E3B0', 3, 0.8));
  for (const m of CHECKPOINTS) {
    const y = yAtDepth(m);
    if (y > BUILT_BOTTOM + 1 || !sees(ROPE_X, y, 120)) continue;
    const open = d.unlocked.includes(m);
    const pulse = 1 + Math.sin(t * 3) * 0.08;
    c.save();
    c.translate(ROPE_X, y);
    c.save(); c.scale(pulse, pulse); drawGlow(c, open ? '#FFE58A' : '#FFFFFF', 95); c.restore();
    const ink = open ? '#F5B92E' : '#E8F6F8';
    c.drawPath(shape('M0 -18 V24 M-12 -8 H12 M-22 8 C-20 22 -8 26 0 26 C8 26 20 22 22 8'), line('#0B3A53', 11, 0.25));
    c.drawPath(shape('M0 -18 V24 M-12 -8 H12 M-22 8 C-20 22 -8 26 0 26 C8 26 20 22 22 8'), line(ink, 7));
    c.drawCircle(0, -25, 6.5, line(ink, 5));
    c.restore();
  }

  // Rocks, plants and cliffs
  for (const l of d.ledges) {
    const x = (l.x1 + l.x2) / 2;
    if (!sees(x, l.y, 200)) continue;
    const w2 = (l.x2 - l.x1) / 2;
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(x + ((((l.look * (i + 3)) % 97) / 97) * 2 - 1) * w2, l.y - l.r + 5);
      c.rotate(Math.sin(t * 1.1 + l.look + i * 2) * 6, 0, 0);
      const s = 0.65 + ((l.look >> i) % 4) * 0.12;
      c.scale(s, s);
      c.drawPicture(weed((l.look + i * 2) % 3));
      c.restore();
    }
    c.save();
    c.translate(x, l.y);
    c.drawPicture(ledgePicture(l));
    c.restore();
  }
  if (left < 90 || right > WORLD_WIDTH - 90) c.drawPicture(cliffs());

  // Treasure
  for (const o of d.chests) {
    if (!sees(o.x, o.y, 60)) continue;
    c.save();
    c.translate(o.x, o.y);
    if (!o.open) drawGlow(c, o.gear ? '#5CC8FF' : '#FFE58A', o.gear ? 64 : 46);
    c.drawPicture(still(`chest${o.open}${!!o.gear}`, (k) => drawChest(k, o.open, !!o.gear)));
    if (o.hold > 0 && !o.open) {
      c.drawCircle(0, -44, 15, fill('#0B3A53', 0.45));
      c.drawArc(rect(-11, -55, 22, 22), -90, (360 * o.hold) / CHEST_SECONDS, false, line('#FFE58A', 5));
    }
    c.restore();
  }
  for (const o of d.coinSpots) {
    if (o.taken || !sees(o.x, o.y, 20)) continue;
    c.save();
    c.translate(o.x, o.y + Math.sin(t * 2 + o.x) * 3);
    const spin = Math.cos(t * 2.4 + o.x);
    c.scale(Math.abs(spin) < 0.2 ? 0.2 : spin, 1);
    c.drawPicture(still('coin', drawCoin));
    c.restore();
  }
  for (const o of d.loot) {
    if (o.taken || !sees(o.x, o.y, 50)) continue;
    c.save();
    c.translate(o.x, o.y + (o.floating ? Math.sin(t * 1.4 + o.x) * 6 : 0));
    c.drawPicture(glowItem(o.id));
    if (o.floating) bubble(c, 0, 0, 25, 0.55);
    c.restore();
  }
  for (const b of d.bubbles) bubble(c, b.x, b.y, b.r, Math.min(0.8, (5 - b.age) * 0.4));

  // Diver. The body turns toward where it swims; when still, it floats half upright.
  const move = Math.min(1, Math.hypot(d.vx, d.vy) / 110);
  const side = d.vx > 12 ? 1 : d.vx < -12 ? -1 : v.facing >= 0 ? 1 : -1;
  const pitch = (Math.atan2(d.vy, Math.abs(d.vx) + 1) * 180) / Math.PI;
  const wantTilt = d.y < 40 && d.vy < 20 ? 14 + 40 * Math.min(1, Math.abs(d.vx) / 110) : 24 + (66 + pitch - 0) * move;
  v.facing += (side - v.facing) * Math.min(1, dt * 11);
  v.tilt += (wantTilt - v.tilt) * Math.min(1, dt * 6);
  c.save();
  c.translate(d.x, d.y + Math.sin(t * 1.8) * 3);
  c.scale(DIVER_SCALE, DIVER_SCALE);
  drawDiver(c, d.gear, look, { t, swim: 1, power: move, facing: v.facing, tilt: v.tilt });
  c.restore();

  // Sky and waves
  if (top < 20) {
    const sky = Skia.PathBuilder.Make();
    sky.moveTo(left, -400);
    for (let x = left; x <= right + 20; x += 20) sky.lineTo(x, Math.sin(x / 46 + t * 1.3) * 3.5 + Math.sin(x / 19 - t) * 1.2);
    sky.lineTo(right + 20, -400).close();
    drawOnce(c, sky.detach(), grad(0, -200, 0, 0, ['#9FE4FF', '#E9FBFF']), line('#FFFFFF', 4, 0.9));
    sky.dispose();
    c.save();
    c.translate(ROPE_X, Math.sin(t * 1.3) * 3 - 6);
    c.drawCircle(0, 0, 15, grad(0, -15, 0, 15, ['#FF8E6E', '#EE5A40']));
    c.drawRRect(round(-15, -4, 30, 7, 3), fill('#FFFFFF'));
    c.restore();
  }

  // Unfinished water: rising streaks show the current that pushes the diver back
  if (bottom > BUILT_BOTTOM) {
    c.drawRect(rect(left, BUILT_BOTTOM - 60, VIEW_WIDTH, 1500), grad(0, BUILT_BOTTOM - 60, 0, BUILT_BOTTOM + 420, ['#0B4E7800', '#0B4E78E0', '#093A5EFF']));
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(left / 60) * 60 + i * 60 - 20;
      const y = BUILT_BOTTOM + 360 - ((t * 170 + ((x * 7919) % 340)) % 340);
      const a = 0.4 * Math.sin(((y - BUILT_BOTTOM - 20) / 340) * Math.PI);
      if (a > 0) c.drawLine(x, y, x, y + 44, line('#D5F5FF', 3, a));
    }
  }

  // Haze: everything far from the diver is hard to see until you own a good mask
  const clear = 135 * (1 + GEAR.mask.values[d.gear.mask] / 100) + (d.gear.mask > 0 ? 35 : 0);
  c.save();
  c.translate(d.x, d.y);
  const haze = d.y < 120 ? d.y / 120 : 1;
  const hazePaint = radial(0, 0, clear + 330, ['#1A93AE00', '#1A93AE00', '#1A93AEB8', '#1787A4D8'], [0, clear / (clear + 330), (clear + 210) / (clear + 330), 1]);
  hazePaint.setAlphaf(haze);
  c.drawRect(rect(left - d.x, Math.max(top, 0) - d.y, VIEW_WIDTH, vh + 200), hazePaint);
  c.restore();
  c.restore();

  // Red edges while drowning
  v.flash = d.air <= 0 && !d.over ? 0.5 + 0.35 * Math.sin(t * 6) : 0;
  if (v.flash > 0) {
    const red = radial(w / 2, h / 2, h * 0.62, ['#E5383B00', '#E5383B00', '#E5383BCC'], [0, 0.55, 1]);
    red.setAlphaf(v.flash);
    c.drawRect(rect(0, 0, w, h), red);
  }
}

/** Empty beach: soft sky, calm sea, sand under the diver's feet. groundY is where the feet stand. */
export function drawBeach(c: SkCanvas, w: number, h: number, groundY: number, t: number) {
  const sea = Math.round(groundY - h * 0.2), shore = Math.round(groundY - h * 0.045);
  c.drawRect(rect(0, 0, w, h), grad(0, 0, 0, sea, ['#BDEBFA', '#EAFBFB']));
  const sun = w * 0.76;
  c.drawCircle(sun, sea - 60, 120, radial(sun, sea - 60, 120, ['#FFF3C4', '#FFF3C466', '#FFF3C400'], [0, 0.35, 1]));
  c.drawCircle(sun, sea - 60, 30, fill('#FFF7D6'));
  c.drawRect(rect(0, sea, w, h - sea), grad(0, sea, 0, shore + 20, ['#4FCFD6', '#8FE8E0']));
  for (let i = 0; i < 4; i++) {
    const y = sea + 14 + (i * (shore - sea - 24)) / 3.4;
    const x = ((i * 0.37 + 0.1) % 0.8) * w + Math.sin(t * 0.5 + i * 2) * 14;
    c.drawLine(x, y, x + 46 + i * 12, y, line('#FFFFFF', 3, 0.45));
  }
  // The shoreline slides gently in and out
  const s = shore + Math.sin(t * 0.8) * 5;
  const beach = (dy: number) => {
    const b = Skia.PathBuilder.Make();
    b.moveTo(0, s + 10 + dy).cubicTo(w * 0.3, s - 14 + dy, w * 0.65, s + 22 + dy, w, s - 4 + dy).lineTo(w, h).lineTo(0, h).close();
    const path = b.detach();
    b.dispose();
    return path;
  };
  drawOnce(c, beach(-7), fill('#FFFFFF', 0.75));
  drawOnce(c, beach(0), grad(0, shore, 0, h, ['#F3DDA6', '#FBEFD0', '#FDF6E3']));
}
