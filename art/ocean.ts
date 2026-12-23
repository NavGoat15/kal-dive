// Draws the dive (drawDive) and the calm beach behind the diver on the Home page (drawBeach).
// The first half draws every piece once, before the dive. The second half only moves those images around.
import type { SkCanvas } from '@shopify/react-native-skia';
import { GEAR } from '../data/gear.ts';
import { LOOT, LOOT_RARITY } from '../data/loot.ts';
import type { Look } from '../data/looks';
import { CHEST_SECONDS, VIEW_WIDTH, WORLD_WIDTH } from '../data/tuning.ts';
import { CHECKPOINTS, yAtDepth, ZONE_Y, ZONES } from '../data/zones.ts';
import { BUILT_BOTTOM, ROPE_X, wallLeft, wallRight, type Dive, type Ledge } from '../game/dive.ts';
import { bakeDiver, drawDiver } from './diver.ts';
import { drawChest, drawCoin, drawGlow, drawItem } from './items.ts';
import { fill, grad, line, radial, rect, round, shape } from './pen.ts';
import { Atlas, context, gradient, NOT_NOW, put, putAt, turn, vivid, type Ctx, type Sprite } from './sprites';

const DIVER_SCALE = 0.5;

// ---------- Drawn once ----------

function drawWeed(c: SkCanvas, look: number) {
  const colors = [['#3BC98F', '#1C8D6B'], ['#7ED957', '#3E9E4B'], ['#FF9EB5', '#D9608A']][look];
  if (look === 2) { // branching coral
    const twigs = shape('M0 2 V-26 M0 -10 C-8 -12 -11 -18 -11 -28 M0 -14 C8 -16 11 -22 10 -34 M0 -24 C-3 -28 -3 -34 -2 -38');
    c.drawPath(twigs, line(colors[1], 8));
    c.drawPath(twigs, line(colors[0], 5));
    return;
  }
  const blades = look === 0 ? 'M-6 4 C-16 -16 -2 -30 -10 -54 C2 -36 2 -16 0 4 Z M0 4 C-6 -24 10 -40 3 -74 C16 -46 12 -20 7 4 Z M6 4 C8 -12 18 -20 18 -40 C26 -20 18 -6 12 4 Z'
    : 'M-9 4 C-14 -8 -20 -14 -24 -28 C-12 -20 -6 -10 -4 4 Z M-3 4 C-6 -14 -6 -24 -8 -42 C2 -26 4 -12 3 4 Z M3 4 C6 -10 12 -18 20 -32 C20 -16 14 -4 9 4 Z';
  c.drawPath(shape(blades), grad(0, -70, 0, 4, colors));
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawLedge(ctx: Ctx, l: Ledge) {
  const w = (l.x2 - l.x1) / 2, r = Math.round(l.r);
  const body = (x: number, y: number) => {
    ctx.beginPath();
    ctx.arc(-x, y, r, Math.PI / 2, Math.PI * 1.5);
    ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2);
    ctx.closePath();
  };
  body(w - 6, 12);
  ctx.fillStyle = vivid('#0B5E78', 0.18);
  ctx.fill();
  const under = gradient(ctx, -r, r * 1.3, [[0, '#5798A6'], [1, '#35708A']]);
  for (const [x, k] of [[-0.6, 0.62], [0.05, 0.8], [0.62, 0.55]]) oval(ctx, x * w, r * 0.5, r * k, r * k, under);
  body(w, 0);
  ctx.fillStyle = gradient(ctx, -r, r, [[0, '#8CC3BE'], [0.5, '#5798A6'], [1, '#3D7C93']]);
  ctx.fill();
  ctx.clip();
  // Rounded stones inside the rock, then a cap of sand
  for (let i = 0; i < 4; i++) {
    const x = -w - r + ((i + 0.5 + ((l.look >> i) % 3) * 0.14) / 4) * (w + r) * 2;
    oval(ctx, x, r * 0.75, r * 0.8, r * 0.8, vivid(i % 2 ? '#4A8CA0' : '#66A9B2', 0.55));
  }
  oval(ctx, 0, -r * 1.225, w + r * 1.3, r * 0.875, vivid('#D9BE84'));
  oval(ctx, 0, -r * 1.375, w + r * 1.3, r * 0.875, vivid('#F6E3B0'));
}

const CLIFF_TILE = 460;
const CLIFF_W = 100;
/** One piece of the rock cliff at a side of the world. */
function drawCliff(ctx: Ctx, right: boolean, top: number) {
  const edge = right ? wallRight : wallLeft;
  const out = right ? WORLD_WIDTH + 60 : -60;
  const from = Math.max(-26, top - 30);
  ctx.beginPath();
  ctx.moveTo(out, from);
  for (let y = from; y <= top + CLIFF_TILE + 30; y += 10) ctx.lineTo(edge(y), y);
  ctx.lineTo(out, top + CLIFF_TILE + 30);
  ctx.closePath();
  ctx.fillStyle = gradient(ctx, 0, BUILT_BOTTOM + 900, [[0, '#79BDBB'], [1 / 3, '#3F8CA0'], [2 / 3, '#1F6786'], [1, '#0E3F63']]);
  ctx.fill();
  ctx.strokeStyle = vivid('#BDEBE0', 0.35);
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

const FISH = [['#FFC25C', '#F28C38'], ['#8FE3FF', '#3BA3E8'], ['#FFA3B8', '#F0617F']];
function drawFish(c: SkCanvas, look: number) {
  c.drawPath(shape('M-6 0 C-10 -5 -14 -6 -16 -6 C-14 -2 -14 2 -16 6 C-14 6 -10 5 -6 0 Z'), fill(FISH[look][1]));
  c.drawPath(shape('M-8 0 C-4 -8 6 -8 12 0 C6 8 -4 8 -8 0 Z'), grad(0, -6, 0, 6, FISH[look]));
  c.drawCircle(7, -1.4, 1.5, fill('#1B2F3A'));
}

function drawBubble(c: SkCanvas, r: number, alpha: number) {
  c.drawCircle(0, 0, r, fill('#FFFFFF', alpha * 0.25));
  c.drawCircle(0, 0, r, line('#FFFFFF', 1.4, alpha));
  c.drawCircle(-r * 0.35, -r * 0.35, r * 0.22, fill('#FFFFFF', alpha));
}

function drawAnchor(c: SkCanvas, ink: string) {
  const anchor = shape('M0 -18 V24 M-12 -8 H12 M-22 8 C-20 22 -8 26 0 26 C8 26 20 22 22 8');
  c.drawPath(anchor, line('#0B3A53', 11, 0.25));
  c.drawPath(anchor, line(ink, 7));
  c.drawCircle(0, -25, 6.5, line(ink, 5));
}

/** Pieces that are the same in every dive. */
function makeCommon(res: number, atlas: Atlas) {
  const all = <T extends string | number>(names: readonly T[], make: (n: T) => Sprite) => Object.fromEntries(names.map((n) => [n, make(n)])) as Record<T, Sprite>;
  const glowBox = [-56, -56, 112, 112] as const;
  const loot = (floating: boolean) => all(LOOT.map((l) => l.id), (id) => atlas.bake(`${id}${floating}`, glowBox, res, (c) => {
    const { rarity } = LOOT.find((l) => l.id === id)!;
    drawGlow(c, LOOT_RARITY[rarity].color, 30 + rarity * 5);
    drawItem(c, id);
    if (floating) drawBubble(c, 25, 0.55);
  }));
  const chest = (blue: boolean) => (open: boolean) => atlas.bake(`chest${blue}${open}`, [-66, -66, 132, 132], res, (c) => {
    if (!open) drawGlow(c, blue ? '#5CC8FF' : '#FFE58A', blue ? 64 : 46);
    drawChest(c, open, blue);
  });
  const anchor = (open: boolean) => ({
    glow: atlas.bake(`glow${open}`, [-96, -96, 192, 192], res * 0.4, (c) => drawGlow(c, open ? '#FFE58A' : '#FFFFFF', 95)),
    body: atlas.bake(`anchor${open}`, [-30, -36, 60, 68], res, (c) => drawAnchor(c, open ? '#F5B92E' : '#E8F6F8')),
  });
  return {
    res, atlas,
    loot: loot(false), lootFloating: loot(true),
    chest: { shut: chest(false)(false), open: chest(false)(true), blueShut: chest(true)(false), blueOpen: chest(true)(true) },
    coin: atlas.bake('coin', [-12, -12, 24, 24], res, drawCoin),
    weed: [0, 1, 2].map((i) => atlas.bake(`weed${i}`, [-30, -80, 60, 88], res, (c) => drawWeed(c, i))),
    fish: [0, 1, 2].map((i) => atlas.bake(`fish${i}`, [-18, -10, 32, 20], res, (c) => drawFish(c, i))),
    bubble: atlas.bake('bubble', [-8, -8, 16, 16], res, (c) => drawBubble(c, 6, 1)),
    anchorOpen: anchor(true), anchorShut: anchor(false),
    buoy: atlas.bake('buoy', [-17, -17, 34, 34], res, (c) => {
      c.drawCircle(0, 0, 15, grad(0, -15, 0, 15, ['#FF8E6E', '#EE5A40']));
      c.drawRRect(round(-15, -4, 30, 7, 3), fill('#FFFFFF'));
    }),
    // Soft, blurry things need very few pixels
    ray: atlas.bake('ray', [-120, 0, 240, 900], res * 0.3, (c) => {
      for (let i = 0; i < 7; i++) {
        const w = 34 - i * 4.4;
        c.drawPath(shape(`M${-w} -20 H${w} L${w * 3.4} 900 H${-w * 3.4} Z`), grad(0, 0, 0, 900, ['#FFFFFF12', '#FFFFFF00']));
      }
    }),
    far: atlas.bake('far', [-200, -100, 400, 270], res * 0.5, (c) =>
      c.drawPath(shape('M-190 130 C-200 40 -120 20 -90 -30 C-60 -90 20 -100 50 -40 C70 0 150 10 180 60 C200 100 190 130 180 130 C100 170 -110 170 -190 130 Z'), fill('#0E7E9E', 0.16))),
    rope: atlas.bake('rope', [0, 0, 8, 8], 1, (c) => c.drawRect(rect(0, 0, 8, 8), fill('#F6E3B0'))),
    streak: atlas.bake('streak', [-3, -3, 6, 50], res, (c) => c.drawLine(0, 0, 0, 44, line('#D5F5FF', 3))),
    danger: atlas.bake('danger', [0, 0, 1, 1], 256, (c) => c.drawRect(rect(0, 0, 1, 1), radial(0.5, 0.5, 0.72, ['#E5383B00', '#E5383B00', '#E5383BCC'], [0, 0.45, 1]))),
  };
}
type Common = ReturnType<typeof makeCommon>;
let common: Common | null = null;
let started: { res: number; atlas: Atlas } | null = null;

/** The shared pieces of every dive. Whatever `warmDive` has not finished yet is drawn now. */
function getCommon(res: number, allowed = Infinity): Common {
  if (common?.res === res) return common;
  if (started?.res !== res) {
    started?.atlas.free();
    started = { res, atlas: new Atlas() };
  }
  started.atlas.allowed = allowed;
  return (common = makeCommon(res, started.atlas));
}

/** Prepares one shared piece while the player is on the Home page, so the page never freezes. True = all done. */
export function warmDive(res: number): boolean {
  try {
    getCommon(res, 1);
    return true;
  } catch (e) {
    if (e === NOT_NOW) return false;
    throw e;
  }
}

/** What the camera and the diver's body are doing, and all images of this dive. */
export interface View {
  camX: number; camY: number; facing: number; tilt: number;
  common: Common; atlas: Atlas; diver: ReturnType<typeof bakeDiver>;
  ledges: Sprite[]; cliffs: Sprite[][]; haze: Sprite;
  water: HTMLCanvasElement; deep: HTMLCanvasElement; sky: CanvasGradient | null;
}

// Tall one-pixel-wide images that are stretched over the screen
const STRIP = 1024;
const WATER_TOP = -400, WATER_H = BUILT_BOTTOM + 2400, DEEP_H = 1600;
function strip(stops: [y: number, color: string, alpha?: number][], from: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = STRIP;
  const ctx = context(canvas);
  ctx.scale(1, STRIP / height);
  ctx.translate(0, -from);
  const last = stops[stops.length - 1][0];
  ctx.fillStyle = gradient(ctx, 0, last, stops.map(([y, color, alpha]) => [y / last, color, alpha]));
  ctx.fillRect(0, from, 1, height);
  return canvas;
}

/** All the heavy drawing for one dive. Runs before the dive clock starts. */
export function newView(d: Dive, look: Look, res: number): View {
  const atlas = new Atlas();
  const clear = 135 * (1 + GEAR.mask.values[d.gear.mask] / 100) + (d.gear.mask > 0 ? 35 : 0);
  const tiles = Math.ceil((BUILT_BOTTOM + 800) / CLIFF_TILE);
  return {
    camX: d.x, camY: d.y, facing: 1, tilt: 30,
    common: getCommon(res), atlas, diver: bakeDiver(d.gear, look, res * DIVER_SCALE),
    ledges: d.ledges.map((l, i) => {
      const w = (l.x2 - l.x1) / 2 + l.r + 2;
      return atlas.paint(`ledge${i}`, [-w, -l.r - 2, w * 2, l.r * 2 + 18], res, (c) => drawLedge(c, l));
    }),
    cliffs: [false, true].map((right) => Array.from({ length: tiles }, (_, i) => {
      const top = -40 + i * CLIFF_TILE;
      return atlas.paint(`cliff${right}${i}`, [right ? WORLD_WIDTH - CLIFF_W + 20 : -20, top, CLIFF_W, CLIFF_TILE], res, (c) => drawCliff(c, right, top));
    })),
    // Haze: everything far from the diver is hard to see until you own a good mask
    haze: atlas.paint('haze', [-820, -820, 1640, 1640], 0.24, (ctx) => {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, clear + 330);
      for (const [at, color, alpha] of [[0, '#1A93AE', 0], [clear / (clear + 330), '#1A93AE', 0], [(clear + 210) / (clear + 330), '#1A93AE', 0.72], [1, '#1787A4', 0.85]] as const) g.addColorStop(at, vivid(color, alpha));
      ctx.fillStyle = g;
      ctx.fillRect(-820, -820, 1640, 1640);
    }),
    water: strip([[0, ZONES[0].top], ...ZONES.map((z, i) => [ZONE_Y[i + 1], z.bottom] as [number, string])], WATER_TOP, WATER_H),
    deep: strip([[0, '#0B4E78', 0], [240, '#0B4E78', 0.88], [480, '#093A5E', 1]], 0, DEEP_H),
    sky: null,
  };
}

export function freeView(v: View) {
  v.atlas.free();
  v.diver.atlas.free();
}

/**
 * The graphics chip needs extra time the first time it sees each image and each way of drawing. So everything is drawn
 * once in every way before the dive clock starts; the real picture is painted over it right away.
 */
export function warmUp(ctx: Ctx, d: Dive, v: View, w: number, h: number) {
  const { x, y, vx, vy, t, air, bubbles, chests } = d;
  const { camX, camY, facing, tilt } = v;
  const spots = [[ROPE_X, 0], [80, 500], [WORLD_WIDTH - 80, 900], [ROPE_X, BUILT_BOTTOM + 100]];
  for (const [px, py] of spots) {
    d.x = v.camX = px; d.y = v.camY = py; d.air = 0;
    d.bubbles = [{ x: px, y: py, r: 4, age: 1 }, { x: px + 20, y: py, r: 6, age: 4 }];
    d.chests = [false, true].flatMap((blue) => [false, true].map((open) => ({ x: px + (blue ? 60 : -60), y: py + (open ? 90 : -90), id: '', blue, open, hold: 1 })));
    drawDive(ctx, d, v, w, h, 0);
  }
  Object.assign(d, { x, y, vx, vy, t, air, bubbles, chests });
  Object.assign(v, { camX, camY, facing, tilt });
  const every = [...Object.values(v.common.loot), ...Object.values(v.common.lootFloating), ...v.common.weed, ...v.common.fish, ...v.ledges, v.diver.blink];
  for (const s of every) { ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(0.1); put(ctx, s); ctx.restore(); }
}

// ---------- Every frame ----------

/** Moves `now` toward `goal` at the same real speed, whether frames are early or late. */
const glide = (now: number, goal: number, speed: number, dt: number) => goal + (now - goal) * Math.exp(-speed * dt);

export function drawDive(ctx: Ctx, d: Dive, v: View, w: number, h: number, dt: number) {
  const scale = w / VIEW_WIDTH;
  const vh = h / scale;
  const t = d.t;
  const art = v.common;

  // Camera: glides toward a point slightly ahead of the diver
  v.camX = glide(v.camX, d.x + d.vx * 0.25, 4, dt);
  v.camY = glide(v.camY, d.y + d.vy * 0.3, 4, dt);
  const left = Math.max(-10, Math.min(WORLD_WIDTH + 10 - VIEW_WIDTH, v.camX - VIEW_WIDTH / 2));
  const top = Math.max(-170, v.camY - vh / 2);
  const bottom = top + vh, right = left + VIEW_WIDTH;
  const sees = (x: number, y: number, m: number) => x > left - m && x < right + m && y > top - m && y < bottom + m;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);

  // Water. Images, not live color fills: a live fill can make the graphics chip stop for a third of a second.
  ctx.drawImage(v.water, 0, ((top - WATER_TOP) / WATER_H) * STRIP, 1, (vh / WATER_H) * STRIP, left, top, VIEW_WIDTH, vh + 1);
  if (top < 900) {
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 300 + (left - 500) * 0.25;
      if (x < left - 220 || x > right + 260) continue;
      ctx.save();
      ctx.translate(x, 0);
      turn(ctx, 9 + Math.sin(t * 0.35 + i * 1.7) * 4);
      put(ctx, art.ray);
      ctx.restore();
    }
  }
  // Soft rocks far away. They move slower than the diver, which gives a feeling of depth.
  for (let i = 0; i < 9; i++) {
    const x = left * 0.55 + ((i * 397) % 1000), y = top * 0.45 + 420 + i * 190;
    if (sees(x, y, 200)) putAt(ctx, art.far, x, y);
  }

  for (const s of d.schools) {
    if (!sees(s.x, s.y, 90)) continue;
    for (let i = 0; i < 7; i++) {
      const spread = 1 + s.scare * 1.3;
      ctx.save();
      ctx.translate(s.x + ((i * 37) % 90 - 45) * spread, s.y + ((i * 23) % 54 - 27) * spread + Math.sin(t * 2 + i) * 4);
      ctx.scale(s.dir * 0.85, 0.85);
      turn(ctx, Math.sin(t * 7 + i * 2) * 5);
      put(ctx, art.fish[s.look]);
      ctx.restore();
    }
  }

  // The anchor rope, with a glowing marker at each built checkpoint
  if (ROPE_X > left && ROPE_X < right) {
    ctx.globalAlpha = 0.8;
    const from = Math.max(top, -8);
    ctx.drawImage(art.rope.page, art.rope.sx + 2, art.rope.sy + 2, 4, 4, ROPE_X - 1.5, from, 3, Math.min(bottom, BUILT_BOTTOM - 26) - from);
    ctx.globalAlpha = 1;
  }
  for (const m of CHECKPOINTS) {
    const y = yAtDepth(m);
    if (y > BUILT_BOTTOM + 1) break;
    if (!sees(ROPE_X, y, 120)) continue;
    const a = d.unlocked.includes(m) ? art.anchorOpen : art.anchorShut;
    putAt(ctx, a.glow, ROPE_X, y, 1 + Math.sin(t * 3) * 0.08);
    putAt(ctx, a.body, ROPE_X, y);
  }

  // Rocks, plants and cliffs
  for (let k = 0; k < d.ledges.length; k++) {
    const l = d.ledges[k];
    const x = (l.x1 + l.x2) / 2;
    if (!sees(x, l.y, 150)) continue;
    const w2 = (l.x2 - l.x1) / 2;
    for (let i = 0; i < 3; i++) {
      const s = 0.65 + ((l.look >> i) % 4) * 0.12;
      ctx.save();
      ctx.translate(x + ((((l.look * (i + 3)) % 97) / 97) * 2 - 1) * w2, l.y - l.r + 5);
      turn(ctx, Math.sin(t * 1.1 + l.look + i * 2) * 6);
      ctx.scale(s, s);
      put(ctx, art.weed[(l.look + i * 2) % 3]);
      ctx.restore();
    }
    putAt(ctx, v.ledges[k], x, l.y);
  }
  if (left < 90 || right > WORLD_WIDTH - 90) {
    for (const c of v.cliffs[left < 90 ? 0 : 1]) if (c.y < bottom && c.y + c.h > top) put(ctx, c);
  }

  // Treasure
  for (const o of d.chests) {
    if (!sees(o.x, o.y, 66)) continue;
    putAt(ctx, o.blue ? (o.open ? art.chest.blueOpen : art.chest.blueShut) : o.open ? art.chest.open : art.chest.shut, o.x, o.y);
    if (o.hold > 0 && !o.open) {
      ctx.fillStyle = vivid('#0B3A53', 0.45);
      ctx.beginPath();
      ctx.arc(o.x, o.y - 44, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = vivid('#FFE58A');
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(o.x, o.y - 44, 11, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * o.hold) / CHEST_SECONDS);
      ctx.stroke();
    }
  }
  for (const o of d.coinSpots) {
    if (o.taken || !sees(o.x, o.y, 20)) continue;
    const spin = Math.cos(t * 2.4 + o.x);
    ctx.save();
    ctx.translate(o.x, o.y + Math.sin(t * 2 + o.x) * 3);
    ctx.scale(Math.abs(spin) < 0.2 ? 0.2 : spin, 1);
    put(ctx, art.coin);
    ctx.restore();
  }
  for (const o of d.loot) {
    if (o.taken || !sees(o.x, o.y, 50)) continue;
    putAt(ctx, (o.floating ? art.lootFloating : art.loot)[o.id], o.x, o.y + (o.floating ? Math.sin(t * 1.4 + o.x) * 6 : 0));
  }
  for (const b of d.bubbles) {
    ctx.globalAlpha = Math.max(0, Math.min(0.8, (5 - b.age) * 0.4));
    putAt(ctx, art.bubble, b.x, b.y, b.r / 6);
  }
  ctx.globalAlpha = 1;

  // Diver. The body turns toward where it swims; when still, it floats half upright.
  const move = Math.min(1, Math.hypot(d.vx, d.vy) / 110);
  const side = d.vx > 12 ? 1 : d.vx < -12 ? -1 : v.facing >= 0 ? 1 : -1;
  const pitch = (Math.atan2(d.vy, Math.abs(d.vx) + 1) * 180) / Math.PI;
  const wantTilt = d.y < 40 && d.vy < 20 ? 14 + 40 * Math.min(1, Math.abs(d.vx) / 110) : 24 + (66 + pitch) * move;
  v.facing = glide(v.facing, side, 11, dt);
  v.tilt = glide(v.tilt, wantTilt, 6, dt);
  ctx.save();
  ctx.translate(d.x, d.y + Math.sin(t * 1.8) * 3);
  ctx.scale(DIVER_SCALE, DIVER_SCALE);
  POSE.t = t; POSE.power = move; POSE.facing = v.facing; POSE.tilt = v.tilt;
  drawDiver(ctx, v.diver, POSE);
  ctx.restore();

  // Unfinished water: rising streaks show the current that pushes the diver back
  if (bottom > BUILT_BOTTOM - 60) {
    ctx.drawImage(v.deep, left, BUILT_BOTTOM - 60, VIEW_WIDTH, DEEP_H);
    for (let i = 0; i < 9; i++) {
      const x = Math.floor(left / 60) * 60 + i * 60 - 20;
      const y = BUILT_BOTTOM + 360 - ((t * 170 + ((x * 7919) % 340)) % 340);
      const a = 0.4 * Math.sin(((y - BUILT_BOTTOM - 20) / 340) * Math.PI);
      if (a > 0) { ctx.globalAlpha = a; putAt(ctx, art.streak, x, y); }
    }
    ctx.globalAlpha = 1;
  }

  ctx.globalAlpha = d.y < 120 ? d.y / 120 : 1;
  putAt(ctx, v.haze, d.x, d.y);
  ctx.globalAlpha = 1;

  // Sky and waves, in front of the haze
  if (top < 20) {
    ctx.beginPath();
    ctx.moveTo(left, top - 5);
    for (let x = left; x <= right + 20; x += 20) ctx.lineTo(x, Math.sin(x / 46 + t * 1.3) * 3.5 + Math.sin(x / 19 - t) * 1.2);
    ctx.lineTo(right + 20, top - 5);
    v.sky ??= gradient(ctx, -200, 0, [[0, '#9FE4FF'], [1, '#E9FBFF']]);
    ctx.fillStyle = v.sky;
    ctx.fill();
    ctx.strokeStyle = vivid('#FFFFFF', 0.9);
    ctx.lineWidth = 4;
    ctx.stroke();
    putAt(ctx, art.buoy, ROPE_X, Math.sin(t * 1.3) * 3 - 6);
  }
  ctx.restore();

  // Red edges while drowning
  if (d.air <= 0 && !d.over) {
    ctx.globalAlpha = 0.5 + 0.35 * Math.sin(t * 6);
    ctx.drawImage(art.danger.page, art.danger.sx, art.danger.sy, art.danger.sw, art.danger.sh, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}
const POSE = { t: 0, swim: 1, power: 0, facing: 1, tilt: 0 };

/** The still part of the beach: soft sky, sun and sea. groundY is where the feet stand. */
export function drawBeachBack(ctx: Ctx, w: number, h: number, groundY: number) {
  const sea = Math.round(groundY - h * 0.2), shore = Math.round(groundY - h * 0.045);
  ctx.fillStyle = gradient(ctx, 0, sea, [[0, '#BDEBFA'], [1, '#EAFBFB']]);
  ctx.fillRect(0, 0, w, h);
  const sun = w * 0.76;
  const glow = ctx.createRadialGradient(sun, sea - 60, 0, sun, sea - 60, 120);
  for (const [at, alpha] of [[0, 1], [0.35, 0.4], [1, 0]]) glow.addColorStop(at, vivid('#FFF3C4', alpha));
  oval(ctx, sun, sea - 60, 120, 120, glow);
  oval(ctx, sun, sea - 60, 30, 30, vivid('#FFF7D6'));
  ctx.fillStyle = gradient(ctx, sea, shore + 20, [[0, '#4FCFD6'], [1, '#8FE8E0']]);
  ctx.fillRect(0, sea, w, h - sea);
}

/** The sand with its foam. It slides gently up and down as one piece. */
export function drawBeachSand(ctx: Ctx, w: number, h: number, groundY: number) {
  const s = Math.round(groundY - h * 0.045);
  const beach = (dy: number) => new Path2D(`M0 ${s + 10 + dy} C${w * 0.3} ${s - 14 + dy} ${w * 0.65} ${s + 22 + dy} ${w} ${s - 4 + dy} V${h + 20} H0 Z`);
  ctx.fillStyle = vivid('#FFFFFF', 0.75);
  ctx.fill(beach(-7));
  ctx.fillStyle = gradient(ctx, s, h, [[0, '#F3DDA6'], [0.5, '#FBEFD0'], [1, '#FDF6E3']]);
  ctx.fill(beach(0));
}

export function drawBeach(ctx: Ctx, back: Sprite, sand: Sprite, w: number, h: number, groundY: number, t: number) {
  const sea = Math.round(groundY - h * 0.2), shore = Math.round(groundY - h * 0.045);
  put(ctx, back);
  ctx.strokeStyle = vivid('#FFFFFF', 0.45);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const y = sea + 14 + (i * (shore - sea - 24)) / 3.4;
    const x = ((i * 0.37 + 0.1) % 0.8) * w + Math.sin(t * 0.5 + i * 2) * 14;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 46 + i * 12, y);
  }
  ctx.stroke();
  putAt(ctx, sand, 0, Math.sin(t * 0.8) * 5);
}

