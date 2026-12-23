// Draws the dive (drawDive) and the storm behind the diver on the Home page (drawStorm and the pieces after it).
// The first half draws every piece once, before the dive. The second half only moves those images around.
import { BlendMode, type SkCanvas } from '@shopify/react-native-skia';
import { LOOT, LOOT_RARITY } from '../data/loot.ts';
import type { Look } from '../data/looks';
import { VIEW_WIDTH } from '../data/tuning.ts';
import { bulge, CENTER, CHECKPOINTS, CLIFF_TILE, halfWidth, wallLeft, wallRight, yAtDepth, ZONE_Y, zoneAt, ZONES, BUILT_ZONES } from '../data/zones.ts';
import { BUILT_BOTTOM, ROCKS, ROPE_X, type Dive } from '../game/dive.ts';
import { bakeDiver, drawDiver } from './diver.ts';
import { drawChest, drawCoin, drawGlow, drawItem } from './items.ts';
import { fill, grad, line, radial, rect, round, shape, soft, solid, stain, wear } from './pen.ts';
import { newMotion, swim, type Motion } from './swim';
import { Atlas, context, gradient, NOT_NOW, put, putAt, turn, vivid, type Ctx, type Sprite } from './sprites';

const DIVER_SCALE = 0.62;
const THINGS = 1.25; // loot and chests are drawn a little larger, so they stay easy to see from far away
const CHAIN = 400; // height of one piece of the anchor chain

// ---------- Drawn once ----------

/** What stands on the rocks. The first two bend with the water; the rest are dead weight. */
const DECOR: ((c: SkCanvas) => void)[] = [
  (c) => { // kelp
    for (const [svg, dark, light] of [['M-8 6 C-16 -14 -4 -30 -14 -56 C-10 -40 2 -30 -2 6 Z', '#1B2F22', '#4E6B4A'], ['M-2 6 C-8 -22 12 -44 2 -84 C16 -52 12 -24 6 6 Z', '#22392A', '#5C7A54'], ['M6 6 C8 -12 20 -22 16 -46 C26 -24 20 -8 13 6 Z', '#16271D', '#40583F']]) {
      solid(c, svg, dark, 4, { light, lit: 0.55 });
    }
    c.drawPath(shape('M3 4 C0 -22 13 -44 4 -76'), line('#0C1710', 0.8, 0.7));
  },
  (c) => { // dead coral
    const twigs = shape('M0 6 L-1 -16 L-10 -28 L-9 -42 M-10 -28 L-19 -34 M-1 -16 L8 -30 L6 -48 M8 -30 L18 -38 L19 -50 M-1 -10 L-14 -14 L-20 -22');
    c.drawPath(twigs, line('#0B1214', 7)); c.drawPath(twigs, line('#59605C', 4.6)); c.save(); c.translate(-1, -0.6); c.drawPath(twigs, line('#A5A698', 1.1, 0.6)); c.restore();
  },
  (c) => { // ribs of something big
    for (const [x, h] of [[-22, 40], [-10, 52], [3, 50], [15, 38]]) { const svg = `M${x} 6 C${x - 9} ${-h * 0.5} ${x - 2} ${-h * 0.95} ${x + 15} ${-h}`; c.drawPath(shape(svg), line('#0C1213', 6.4)); c.drawPath(shape(svg), line('#8E8A78', 4)); c.save(); c.translate(-0.9, -0.5); c.drawPath(shape(svg), line('#D8D3C4', 1.1, 0.7)); c.restore(); }
    c.drawPath(shape('M-28 5 L26 3'), line('#0C1213', 8)); c.drawPath(shape('M-28 4 L26 2'), line('#6F6C5E', 5)); c.drawPath(shape('M-22 1 v6 M-14 1 v6 M-6 1 v6 M2 0 v6 M10 0 v6 M18 0 v6'), line('#0C1213', 1.2));
  },
  (c) => { // broken ship frame
    solid(c, 'M-26 8 L-20 -46 L-15 -50 L-12 -44 L-16 8 Z', '#3A2C20', 5, { lit: 0.5, inside: () => wear(c, [-28, -50, 20, 60], 26, '#7D6549', 3, 0.4, 1.1) });
    solid(c, 'M2 8 L10 -30 L14 -27 L16 -34 L20 -30 L13 8 Z', '#33261B', 4, { lit: 0.5 });
    solid(c, 'M-30 -18 L22 -10 L20 -3 L-31 -10 Z', '#443426', 4, { lit: 0.55, inside: () => { wear(c, [-30, -18, 52, 16], 26, '#8A6F50', 6, 0.4, 1.2); for (const x of [-18, 11]) c.drawCircle(x, -10, 1.6, fill('#0A0806')); } });
  },
  (c) => { // torn steel pipe and plate
    solid(c, 'M-28 8 L-24 -20 L-16 -24 L-8 -18 L-2 -28 L4 -22 L2 8 Z', '#4B5254', 5, { lit: 0.6, inside: () => { stain(c, [[-20, -4, 8], [-4, -14, 7]], '#6E3D24', 0.65); wear(c, [-28, -28, 32, 36], 24, '#A9B6B8', 4, 0.35, 1); } });
    for (const [x, y] of [[-22, -12], [-21, 0], [-6, -10], [-3, 2]]) c.drawCircle(x, y, 1.5, fill('#0C1113'));
    solid(c, 'M6 8 L7 -34 L20 -36 L20 8 Z', '#3D4749', 6, { lit: 0.7, inside: () => stain(c, [[14, -8, 9], [12, -30, 6]], '#6E3D24', 0.7) }); c.drawOval(rect(6, -39, 14, 7), fill('#070B0D')); c.drawOval(rect(6, -39, 14, 7), line('#7C898B', 1.2));
  },
  (c) => { // old skull in the silt
    solid(c, 'M-12 7 C-14 1 -17 -4 -16 -12 C-15 -22 -5 -27 4 -25 C14 -23 18 -14 16 -5 L12 -1 L12 6 L4 8 Z', '#8E8A78', 6, { light: '#D8D3C4', lit: 0.7, inside: () => { c.drawPath(shape('M-4 -24 L-2 -17 L-5 -13'), line('#2A2820', 0.9)); wear(c, [-16, -26, 32, 34], 14, '#4A4739', 3, 0.5, 0.8); } });
    c.drawOval(rect(-4, -12, 8, 8), fill('#0A0D0E')); c.drawOval(rect(8, -12, 6, 7.4), fill('#0A0D0E')); c.drawPath(shape('M6 -4 L4 1 H8 Z'), fill('#0A0D0E')); c.drawPath(shape('M0 3 V8 M3 3 V8 M6 3 V7 M9 3 V7'), line('#1A1914', 1));
  },
];

/** A number from 0 to 1 that is always the same for the same input. */
const chance = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function facets(ctx: Ctx, x0: number, y0: number, w: number, h: number, n: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const x = x0 + chance(seed + i) * w, y = y0 + chance(seed + i * 1.7 + 9) * h, s = 9 + chance(seed + i * 2.3) * 20;
    ctx.fillStyle = vivid(i % 3 ? '#040A0D' : '#8FB0AE', i % 3 ? 0.28 : 0.13);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s * 0.9, y - s * (0.2 + chance(i + seed) * 0.5));
    ctx.lineTo(x + s * 0.5, y + s * 0.8);
    ctx.fill();
  }
}

/** A sharp shelf of rock. It fills the same space as the rounded shape the diver bumps into. */
function drawLedge(ctx: Ctx, w: number, r: number, seed: number, [light, mid, dark]: readonly string[]) {
  const n = 9, half = w + r;
  ctx.beginPath();
  ctx.moveTo(-half, r * 0.1);
  for (let i = 1; i < n; i++) {
    const x = -half + (i / n) * half * 2;
    const edge = Math.max(0, Math.abs(x) - w) / r;
    ctx.lineTo(x, -r * Math.sqrt(Math.max(0, 1 - edge * edge)) + (i % 2 ? 3.5 : 0) * chance(seed + i));
  }
  ctx.lineTo(half, -r * 0.05);
  for (let i = 1; i < n + 2; i++) {
    const x = half - ((i + (chance(seed + i * 11) - 0.5) * 0.9) / (n + 2)) * half * 2;
    const edge = Math.min(1, Math.abs(x) / half) ** 2;
    ctx.lineTo(x, r * (1 - edge) * (i % 3 === 1 ? 1.2 + chance(seed + i * 3) * 0.6 : 0.75 + chance(seed + i * 5) * 0.45) + r * 0.12);
  }
  ctx.closePath();
  ctx.save();
  ctx.fillStyle = gradient(ctx, -r, r * 1.5, [[0, light], [0.35, mid], [1, dark]]);
  ctx.fill();
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = gradient(ctx, -r, r * 0.4, [[0, '#A9BDB9', 0.85], [1, '#A9BDB9', 0]]);
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.clip();
  facets(ctx, -half, -r * 0.7, half * 2, r * 2, 26, seed);
  // Gray silt on top
  ctx.fillStyle = vivid('#8B9088', 0.5);
  ctx.beginPath();
  ctx.moveTo(-half, -r * 0.6);
  for (let i = 0; i <= 12; i++) ctx.lineTo(-half + (i / 12) * half * 2, -r * 0.82 + chance(seed + i * 5) * r * 0.2);
  ctx.lineTo(half, -r * 2); ctx.lineTo(-half, -r * 2);
  ctx.fill();
  ctx.restore();
}

/** Rock colors of each zone: light top, middle, dark bottom. */
const ROCK_COLORS = [['#46585B', '#26383E', '#0B161B'], ['#4E5A52', '#2B3A38', '#0C1717'], ['#54504A', '#2F3233', '#0D1316'], ['#37475A', '#1E2B3A', '#080F17'], ['#3D3A5A', '#232239', '#0A0A18'], ['#5A3F3A', '#2F2324', '#0D0909']] as const;

const CLIFF_W = 320;
/** One piece of the rock cliff at the left side. x = 0 is where the cliff would be if it were flat; mirrored for the right side. */
function drawCliff(ctx: Ctx, [light, mid, dark]: readonly string[], seed: number) {
  ctx.beginPath();
  ctx.moveTo(-CLIFF_W, -30);
  for (let y = -40; y <= CLIFF_TILE + 40; y += 20) { const k = (y + CLIFF_TILE) % CLIFF_TILE; ctx.lineTo(bulge(y) + chance(k * 0.37 + seed) * 16 - 9, y + chance(k) * 7); }
  ctx.lineTo(-CLIFF_W, CLIFF_TILE + 40);
  ctx.closePath();
  ctx.save();
  const g = ctx.createLinearGradient(-90, 0, 60, 0);
  g.addColorStop(0, vivid(dark)); g.addColorStop(0.6, vivid(mid)); g.addColorStop(1, vivid(light));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = vivid('#8FA8A5', 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  facets(ctx, -80, 20, 130, CLIFF_TILE - 50, 60, seed);
  ctx.restore();
}

function drawFish(c: SkCanvas, look: number) {
  const [body, light] = [['#2A3B40', '#9DB2B0'], ['#22343B', '#7F9A9E'], ['#38403C', '#A5A698']][look];
  c.drawPath(shape('M-8 0 L-16 -6 L-13.6 0 L-16 6 Z'), fill(body)); c.drawPath(shape('M-2 -4 L2 -7.6 L5 -4 Z'), fill(body));
  solid(c, 'M-10 0 C-5 -5 5 -6 13 -0.6 L10 1.4 C4 5 -5 4.4 -10 0 Z', body, 3, { light, lit: 0.9 });
  c.drawCircle(8.6, -1.2, 0.9, fill('#D8D3C4'));
}

function drawBubble(c: SkCanvas, r: number) {
  c.drawCircle(0, 0, r, line('#C9DAD6', 0.9, 0.7));
  c.drawPath(shape(`M${-r * 0.6} ${-r * 0.2} A${r * 0.65} ${r * 0.65} 0 0 1 ${-r * 0.1} ${-r * 0.62}`), line('#FFFFFF', 1.1, 0.8));
}

/** Iron anchor with a lamp. A lit lamp is an open checkpoint. */
function drawAnchor(c: SkCanvas, lit: boolean) {
  solid(c, 'M-3 -14 H3 V-8 H13 V-3 H3 V18 C10 17 15 12 17 6 L12 8 L20 -3 L25 9 L21 8 C18 18 10 26 0 28 C-10 26 -18 18 -21 8 L-25 9 L-20 -3 L-12 8 L-17 6 C-15 12 -10 17 -3 18 V-3 H-13 V-8 H-3 Z', '#3B4648', 5, { lit: 0.8, inside: () => { stain(c, [[0, 22, 7], [-18, 10, 5], [2, -8, 4]], '#6E3D24', 0.7); wear(c, [-25, -14, 50, 42], 26, '#A9B6B8', 5, 0.4, 0.9); } });
  c.drawRRect(round(-7, -31, 14, 17, 2), fill('#0B1012'));
  c.drawRRect(round(-4.6, -28, 9.2, 11, 1), lit ? grad(0, -28, 0, -17, ['#F6E2A8', '#C9822F']) : fill('#22343B'));
  c.drawPath(shape('M-8 -31 H8 M-8 -14.6 H8 M0 -28 V-17 M-3 -34 H3'), line('#6E7B80', 1.8));
}

/** Shapes far away in the murk: rock spires and the broken hull of a ship. */
function drawFar(c: SkCanvas, wreck: boolean) {
  const p = soft('#0B1E26', 5, 0.5);
  if (!wreck) c.drawPath(shape('M-190 160 L-150 40 L-128 70 L-96 -50 L-78 -8 L-60 -84 L-30 10 L-8 -30 L16 60 L40 20 L66 -64 L90 30 L110 8 L150 90 L190 160 Z'), p);
  else { c.drawPath(shape('M-180 60 L-150 -20 L-60 -4 L-52 -60 L-44 -4 L40 6 L46 -74 L54 6 L120 14 L184 -10 L150 84 L60 110 L-90 104 Z'), p); c.drawPath(shape('M-52 -58 L20 -20 M46 -72 L110 10 M46 -72 L-10 0'), soft('#0B1E26', 1.6, 0.5, 3)); }
}

/** Erases the lower part, so a far shape sinks into the murk instead of ending in a line. */
const fadeOut = grad(0, 20, 0, 150, ['#00000000', '#000000FF']).copy();
fadeOut.setBlendMode(BlendMode.DstOut);

/** Pieces that are the same in every dive. */
function makeCommon(res: number, atlas: Atlas) {
  const all = <T extends string | number>(names: readonly T[], make: (n: T) => Sprite) => Object.fromEntries(names.map((n) => [n, make(n)])) as Record<T, Sprite>;
  const glowBox = [-56, -56, 112, 112] as const;
  const loot = all(LOOT.map((l) => l.id), (id) => atlas.bake(id, glowBox, res, (c) => {
    const { rarity } = LOOT.find((l) => l.id === id)!;
    drawGlow(c, LOOT_RARITY[rarity].color, 34 + rarity * 5);
    drawItem(c, id);
  }));
  const chest = (blue: boolean) => (open: boolean) => atlas.bake(`chest${blue}${open}`, [-66, -66, 132, 132], res, (c) => {
    if (!open) drawGlow(c, blue ? '#5FA9D8' : '#C9A24A', blue ? 64 : 48);
    drawChest(c, open, blue);
  });
  // Rocks and cliffs in the colors of each zone. Used again and again in every dive.
  const rocks = ZONES.map((_, z) => (z < BUILT_ZONES ? ROCKS.map(([w, r], i) => atlas.paint(`rock${z}/${i}`, [-w - r - 2, -r - 2, (w + r + 2) * 2, r * 2 + 20], res, (c) => drawLedge(c, w, r, z * 31 + i * 7 + 1, ROCK_COLORS[z]))) : []));
  const cliffs = ZONES.map((_, z) => (z < BUILT_ZONES ? atlas.paint(`cliff${z}`, [-CLIFF_W + 70, 0, CLIFF_W, CLIFF_TILE + 1.5], res, (c) => drawCliff(c, ROCK_COLORS[z], z * 13 + 1)) : null));
  const anchor = (open: boolean) => ({
    glow: atlas.bake(`glow${open}`, [-96, -96, 192, 192], res * 0.4, (c) => drawGlow(c, open ? '#E0A040' : '#6E7B80', 95)),
    body: atlas.bake(`anchor${open}`, [-30, -38, 60, 70], res, (c) => drawAnchor(c, open)),
  });
  return {
    res, atlas,
    loot, rocks, cliffs,
    chest: { shut: chest(false)(false), open: chest(false)(true), blueShut: chest(true)(false), blueOpen: chest(true)(true) },
    coin: atlas.bake('coin', [-12, -12, 24, 24], res, drawCoin),
    decor: DECOR.map((draw, i) => atlas.bake(`decor${i}`, [-34, -88, 68, 98], res, draw)),
    fish: [0, 1, 2].map((i) => atlas.bake(`fish${i}`, [-18, -10, 32, 20], res, (c) => drawFish(c, i))),
    bubble: atlas.bake('bubble', [-8, -8, 16, 16], res, (c) => drawBubble(c, 6)),
    anchorOpen: anchor(true), anchorShut: anchor(false),
    buoy: atlas.bake('buoy', [-20, -52, 40, 72], res, (c) => {
      c.drawPath(shape('M-9 0 L-4 -34 M9 0 L4 -34 M-7 -14 H7 M-5.4 -26 H5.4'), line('#0B1012', 4)); c.drawPath(shape('M-9 0 L-4 -34 M9 0 L4 -34 M-7 -14 H7 M-5.4 -26 H5.4'), line('#59646A', 2.2));
      c.drawCircle(0, -40, 12, radial(0, -40, 12, ['#D9713C', '#D9713C00'])); c.drawRRect(round(-4, -45, 8, 10, 1.5), fill('#C25A30'));
      solid(c, 'M-17 0 H17 L14 15 C8 19 -8 19 -14 15 Z', '#5B3320', 6, { lit: 0.6, inside: () => { stain(c, [[-8, 8, 6], [10, 4, 5]], '#2A1A12', 0.6); wear(c, [-17, 0, 34, 18], 18, '#B98A66', 3, 0.4, 0.9); } });
    }),
    // Soft, blurry things need very few pixels
    ray: atlas.paint('ray', [-120, 0, 240, 900], res * 0.8, (ctx) => {
      ctx.fillStyle = gradient(ctx, 0, 720, [[0, '#CFE3E2', 0.05], [1, '#CFE3E2', 0]]);
      for (let i = 0; i < 6; i++) {
        const w = 26 - i * 4;
        ctx.beginPath();
        ctx.moveTo(-w, -20); ctx.lineTo(w, -20); ctx.lineTo(w * 3.2, 900); ctx.lineTo(-w * 3.2, 900);
        ctx.fill();
      }
    }),
    far: [false, true].map((wreck) => atlas.bake(`far${wreck}`, [-205, -100, 410, 275], res * 0.4, (c) => { drawFar(c, wreck); c.drawRect(rect(-205, -100, 410, 275), fadeOut); })),
    halo: atlas.bake('halo', [-110, -110, 220, 220], res * 0.3, (c) => c.drawCircle(0, 0, 108, radial(0, 0, 108, ['#BFD6D066', '#9FC4BE2E', '#9FC4BE00'], [0, 0.5, 1]))),
    dust: atlas.bake('dust', [0, 0, 400, 400], res * 0.8, (c) => {
      for (let i = 0; i < 90; i++) { const r = 0.4 + chance(i * 3.1) * 1.1; c.drawCircle(4 + chance(i) * 392, 4 + chance(i + 77) * 392, r, chance(i * 5) > 0.75 ? soft('#D8D3C4', 1.4, 0.4) : fill('#D8D3C4', 0.12 + chance(i * 9) * 0.3)); }
    }),
    clouds: atlas.bake('clouds', [0, 0, 800, 130], res * 0.2, (c) => {
      for (let i = 0; i < 34; i++) c.drawOval(rect(chance(i) * 640, chance(i + 40) * 70 - 20, 90 + chance(i * 2) * 70, 26 + chance(i * 3) * 26), soft(i % 3 ? '#0E191F' : '#5E7074', 9, 0.42));
    }),
    chain: atlas.bake('chain', [-6, 0, 12, CHAIN], res, (c) => {
      for (let y = 0; y < CHAIN; y += 20) { c.drawRRect(round(-3.6, y - 1, 7.2, 13, 3.6), line('#0B1012', 3.8)); c.drawRRect(round(-3.6, y - 1, 7.2, 13, 3.6), line(y % 60 ? '#7C898B' : '#7F5335', 2)); c.drawLine(0, y + 9.6, 0, y + 21, line('#0B1012', 4)); c.drawLine(0, y + 9.6, 0, y + 21, line('#5E6D71', 2.2)); }
    }),
    streak: atlas.bake('streak', [-3, -3, 6, 50], res, (c) => c.drawLine(0, 0, 0, 44, line('#7FA3A3', 2.4))),
    danger: atlas.bake('danger', [0, 0, 1, 1], 256, (c) => c.drawRect(rect(0, 0, 1, 1), radial(0.5, 0.5, 0.72, ['#8E1B1B00', '#8E1B1B00', '#7A1414DD'], [0, 0.45, 1]))),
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
  camX: number; camY: number; body: Motion;
  common: Common; atlas: Atlas; diver: ReturnType<typeof bakeDiver>;
  haze: Sprite;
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
  const clear = 230 * (1 + d.stats.view / 100) + (d.gear.mask > 0 ? 40 : 0);
  return {
    camX: d.x, camY: d.y, body: newMotion(),
    common: getCommon(res), atlas, diver: bakeDiver(d.gear, look, res * DIVER_SCALE),
    // Haze: everything far from the diver is hard to see until you own a good mask
    haze: atlas.paint('haze', [-1300, -1300, 2600, 2600], 0.16, (ctx) => {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, clear + 470);
      for (const [at, color, alpha] of [[0, '#0E2A33', 0], [clear / (clear + 470), '#0E2A33', 0], [(clear + 300) / (clear + 470), '#0C232C', 0.76], [1, '#081820', 0.92]] as const) g.addColorStop(at, vivid(color, alpha));
      ctx.fillStyle = g;
      ctx.fillRect(-1300, -1300, 2600, 2600);
    }),
    water: strip([[0, ZONES[0].top], ...ZONES.map((z, i) => [ZONE_Y[i + 1], z.bottom] as [number, string])], WATER_TOP, WATER_H),
    deep: strip([[0, '#081820', 0], [240, '#081820', 0.86], [480, '#050D12', 1]], 0, DEEP_H),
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
  const { camX, camY, body } = v;
  v.body = structuredClone(body);
  const spots = [[ROPE_X, 0], [wallLeft(500) + 50, 500], [wallRight(900) - 50, 900], [ROPE_X, BUILT_BOTTOM + 100]];
  for (const [px, py] of spots) {
    d.x = v.camX = px; d.y = v.camY = py; d.air = 0;
    d.bubbles = [{ x: px, y: py, r: 4, age: 1 }, { x: px + 20, y: py, r: 6, age: 4 }];
    d.chests = [false, true].flatMap((blue) => [false, true].map((open) => ({ x: px + (blue ? 60 : -60), y: py + (open ? 90 : -90), id: '', blue, open, hold: 1, zone: 0 })));
    drawDive(ctx, d, v, w, h, 0);
  }
  Object.assign(d, { x, y, vx, vy, t, air, bubbles, chests });
  Object.assign(v, { camX, camY, body });
  const every = [...Object.values(v.common.loot), ...v.common.decor, ...v.common.far, v.common.halo, v.common.dust, v.common.clouds, v.common.chain, ...v.common.fish, ...v.common.rocks.flat(), v.diver.blink, v.diver.headBack, v.diver.bodyBack];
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
  const left = Math.max(wallLeft(v.camY) - 90, Math.min(wallRight(v.camY) + 90 - VIEW_WIDTH, v.camX - VIEW_WIDTH / 2));
  const top = Math.max(-250, v.camY - vh / 2);
  const bottom = top + vh, right = left + VIEW_WIDTH;
  const sees = (x: number, y: number, m: number) => x > left - m && x < right + m && y > top - m && y < bottom + m;

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);

  // Water. Images, not live color fills: a live fill can make the graphics chip stop for a third of a second.
  ctx.drawImage(v.water, 0, ((top - WATER_TOP) / WATER_H) * STRIP, 1, (vh / WATER_H) * STRIP, left, top, VIEW_WIDTH, vh + 1);
  if (top < 900) {
    for (let i = 0; i < 9; i++) {
      const x = CENTER - 1200 + i * 300 + (left - CENTER) * 0.25;
      if (x < left - 220 || x > right + 260) continue;
      ctx.save();
      ctx.translate(x, 0);
      turn(ctx, 9 + Math.sin(t * 0.35 + i * 1.7) * 4);
      put(ctx, art.ray);
      ctx.restore();
    }
  }
  // Soft rocks far away. They move slower than the diver, which gives a feeling of depth.
  for (let i = Math.max(0, Math.ceil((top * 0.55 - 680) / 230)); i * 230 < bottom - top * 0.45 - 180; i++) {
    const x = ((((i * 597 - left * 0.45) % 1300) + 1300) % 1300) - 300;
    putAt(ctx, art.far[i % 2], left + x, top * 0.45 + 420 + i * 230, 1.25);
  }
  // Dust drifting in the water, in two depths
  for (const [k, size] of [[0.8, 1], [1.25, 1.5]]) {
    const tile = 400 * size;
    const ox = left * k + t * 5, oy = top * k - t * 7;
    for (let y = -(((oy % tile) + tile) % tile); y < vh; y += tile) for (let x = -(((ox % tile) + tile) % tile); x < VIEW_WIDTH; x += tile) putAt(ctx, art.dust, left + x, top + y, size);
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

  // The anchor chain, with a lamp at each built checkpoint
  if (ROPE_X > left - 6 && ROPE_X < right + 6) {
    const end = BUILT_BOTTOM - 34;
    for (let y = -8; y < end; y += CHAIN) {
      if (y > bottom || y + CHAIN < top) continue;
      const part = Math.min(1, (end - y) / CHAIN);
      ctx.drawImage(art.chain.page, art.chain.sx, art.chain.sy, art.chain.sw, art.chain.sh * part, ROPE_X - 6, y, 12, CHAIN * part);
    }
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
      const kind = i === 0 ? 2 + (l.look % 4) : (l.look >> i) % 2; // one dead thing and two plants
      const s = 0.62 + ((l.look >> i) % 4) * 0.1;
      ctx.save();
      ctx.translate(x + ((((l.look * (i + 3)) % 97) / 97) * 2 - 1) * w2, l.y - l.r + 5);
      if (kind < 2) turn(ctx, Math.sin(t * 0.9 + l.look + i * 2) * (kind ? 1 : 6));
      ctx.scale(l.look % 2 ? s : -s, s);
      put(ctx, art.decor[kind]);
      ctx.restore();
    }
    putAt(ctx, art.rocks[l.zone][l.shape], x, l.y);
  }
  for (const right_ of [false, true]) {
    const shift = right_ ? CLIFF_TILE / 2 : 0, wall = (y: number) => CENTER + halfWidth(y) * (right_ ? 1 : -1);
    for (let y = Math.floor((top - shift) / CLIFF_TILE) * CLIFF_TILE + shift; y < bottom; y += CLIFF_TILE / 2) {
      const at = wall(y);
      if (right_ ? at > right + 260 : at < left - 260) continue;
      // Half a piece at a time: the width of the sea bends only at whole pieces
      const c = art.cliffs[Math.min(BUILT_ZONES - 1, zoneAt(y))]!, half = ((y - shift) / (CLIFF_TILE / 2)) & 1, tall = CLIFF_TILE / 2;
      ctx.save();
      ctx.transform(right_ ? -1 : 1, 0, (wall(y + tall) - at) / tall, 1, at, y);
      ctx.drawImage(c.page, c.sx, c.sy + (half * c.sh) / 2, c.sw, c.sh / 2, c.x, 0, c.w, c.h / 2);
      ctx.restore();
    }
  }

  // Treasure
  for (const o of d.chests) {
    if (!sees(o.x, o.y, 66)) continue;
    putAt(ctx, o.blue ? (o.open ? art.chest.blueOpen : art.chest.blueShut) : o.open ? art.chest.open : art.chest.shut, o.x, o.y - 3, THINGS);
    if (o.hold > 0 && !o.open) {
      ctx.fillStyle = vivid('#050B0F', 0.7);
      ctx.beginPath();
      ctx.arc(o.x, o.y - 44, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = vivid('#D8D3C4');
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(o.x, o.y - 44, 11, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * o.hold) / d.chestTime);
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
    if (!o.floating) { putAt(ctx, art.loot[o.id], o.x, o.y - 4, THINGS); continue; }
    ctx.save();
    ctx.translate(o.x, o.y + Math.sin(t * 1.1 + o.x) * 5);
    turn(ctx, Math.sin(t * 0.7 + o.y) * 12);
    putAt(ctx, art.loot[o.id], 0, 0, THINGS);
    ctx.restore();
  }
  for (const b of d.bubbles) {
    ctx.globalAlpha = Math.max(0, Math.min(0.8, (5 - b.age) * 0.4));
    putAt(ctx, art.bubble, b.x, b.y, b.r / 6);
  }
  ctx.globalAlpha = 1;

  // Unfinished water: rising streaks show the current that pushes the diver back
  if (bottom > BUILT_BOTTOM - 60) {
    ctx.drawImage(v.deep, left, BUILT_BOTTOM - 60, VIEW_WIDTH, DEEP_H);
    for (let i = 0; i < 12; i++) {
      const x = Math.floor(left / 60) * 60 + i * 60 - 20;
      const y = BUILT_BOTTOM + 360 - ((t * 170 + ((x * 7919) % 340)) % 340);
      const a = 0.4 * Math.sin(((y - BUILT_BOTTOM - 20) / 340) * Math.PI);
      if (a > 0) { ctx.globalAlpha = a; putAt(ctx, art.streak, x, y); }
    }
    ctx.globalAlpha = 1;
  }

  putAt(ctx, art.halo, d.x, d.y);
  ctx.globalAlpha = d.y < 120 ? d.y / 120 : 1;
  putAt(ctx, v.haze, d.x, d.y);
  ctx.globalAlpha = 1;

  // Sky and waves, in front of the haze
  if (top < 20) {
    ctx.beginPath();
    ctx.moveTo(left - 20, top - 5);
    for (let x = left - 20; x <= right + 20; x += 20) ctx.lineTo(x, Math.sin(x / 46 + t * 1.5) * 4.5 + Math.sin(x / 19 - t * 1.4) * 2.2);
    ctx.lineTo(right + 20, top - 5);
    v.sky ??= gradient(ctx, -250, 0, [[0, '#1C2A30'], [0.7, '#4B5F64'], [1, '#7D9091']]);
    ctx.fillStyle = v.sky;
    ctx.fill();
    ctx.strokeStyle = vivid('#B9C9C6', 0.8);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    putAt(ctx, art.clouds, left + 20 - ((left * 0.1 + t * 6) % 200), -252);
    putAt(ctx, art.buoy, ROPE_X, Math.sin(t * 1.3) * 3 - 6);
  }
  const reach = d.reach && { x: d.reach.x - d.x, y: d.reach.y - d.y, ago: d.t - d.reach.t };
  const pose = swim(v.body, {
    t, vx: d.vx, vy: d.vy, ix: d.ix, iy: d.iy, surface: d.y < 40, air: d.air / d.maxAir, hurt: d.t - d.hurtAt, reach,
    lamp: d.gear.light > 1 && !d.gear.alt?.light, armed: d.gear.weapon > 0,
  }, dt);
  const lean = (pose.turn * Math.PI) / 180, mid = 16 * DIVER_SCALE; // the middle of the body, not of the spine, is at (x, y)
  ctx.save();
  ctx.translate(d.x + Math.sin(lean) * mid, d.y - Math.cos(lean) * mid + Math.sin(t * 1.4) * 3);
  ctx.scale(DIVER_SCALE, DIVER_SCALE);
  drawDiver(ctx, v.diver, pose);
  ctx.restore();

  ctx.restore();

  // Red edges while drowning
  if (d.air <= 0 && !d.over) {
    ctx.globalAlpha = 0.5 + 0.35 * Math.sin(t * 6);
    ctx.drawImage(art.danger.page, art.danger.sx, art.danger.sy, art.danger.sw, art.danger.sh, 0, 0, w, h);
    ctx.globalAlpha = 1;
  }
}
// ---------- Home: a wreck in a storm ----------

export const WAVE = 180; // the waves repeat after this many points

/** Heavy sky, a cold gap of light behind the diver and a dead ship on the horizon. */
export function drawStorm(c: SkCanvas, w: number, h: number, sea: number) {
  c.drawRect(rect(0, 0, w, h), grad(0, 0, 0, sea, ['#0C151A', '#22343A', '#5B7073'], [0, 0.45, 1]));
  c.drawCircle(w * 0.42, sea * 0.62, w * 0.75, radial(w * 0.42, sea * 0.62, w * 0.75, ['#A9BDB955', '#A9BDB922', '#A9BDB900'], [0, 0.45, 1]));
  for (let i = 0; i < 30; i++) {
    const y = chance(i + 3) * sea * 0.62 - 30, k = w * (0.3 + chance(i * 2) * 0.35);
    c.drawOval(rect(chance(i) * w * 1.2 - k * 0.6, y, k, 24 + chance(i * 3) * 44), soft(i % 4 ? '#0B1318' : '#6F8285', 14, 0.34));
  }
  const ship = `M${w * 0.6} ${sea + 4} L${w * 0.56} ${sea - 26} L${w * 0.66} ${sea - 21} L${w * 0.668} ${sea - 74} L${w * 0.676} ${sea - 20} L${w * 0.79} ${sea - 14} L${w * 0.81} ${sea - 58} L${w * 0.818} ${sea - 13} L${w * 0.93} ${sea - 22} L${w * 0.89} ${sea + 4} Z`;
  c.drawPath(shape(ship), soft('#16252B', 1.2, 0.85));
  c.drawPath(shape(`M${w * 0.668} ${sea - 72} L${w * 0.74} ${sea - 18} M${w * 0.81} ${sea - 56} L${w * 0.87} ${sea - 18} M${w * 0.64} ${sea - 56} H${w * 0.7}`), line('#16252B', 1, 0.8));
  c.drawRect(rect(0, sea, w, h - sea), grad(0, sea, 0, h, ['#4A6062', '#1B2F36', '#0A1218'], [0, 0.3, 1]));
}

/** One band of rough water, `WAVE` wider than the screen so it can slide forever. */
export function drawWaves(c: SkCanvas, w: number, tall: number, near: boolean) {
  let top = 'M0 14';
  for (let x = 0; x <= w + WAVE; x += 6) { const a = (x / WAVE) * Math.PI * 2; top += ` L${x} ${12 + Math.sin(a) * 6 + Math.abs(Math.sin(a * 1.5)) * -7 + Math.sin(a * 4) * 1.6}`; }
  const body = `${top} V${tall} H0 Z`;
  c.drawPath(shape(body), grad(0, 0, 0, tall, near ? ['#2C4448', '#0E1D23'] : ['#3E5558', '#1B2F36']));
  c.drawPath(shape(top), line('#B9C9C6', near ? 1.4 : 1, near ? 0.4 : 0.28));
}

/** Rusted deck plates. The diver stands on its edge at y = 0. */
export function drawDeck(c: SkCanvas, w: number, h: number) {
  solid(c, `M-10 0 L${w * 0.2} -1.5 L${w * 0.5} 0 L${w + 10} -1 V${h + 20} H-10 Z`, '#2B363A', 12, { lit: 0.8, inside: () => {
    c.drawRect(rect(0, 0, w, h), grad(0, 0, 0, h, ['#46545855', '#0A121800', '#05090CDD'], [0, 0.35, 1]));
    stain(c, [[w * 0.12, 18, 30], [w * 0.82, 26, 36], [w * 0.5, 60, 40], [w * 0.3, 110, 30]], '#6E3D24', 0.32);
    wear(c, [0, 2, w, h * 0.6], 130, '#8D9A9B', 6, 0.22, 2); wear(c, [0, 2, w, h * 0.7], 90, '#05090B', 9, 0.4, 2.4);
    c.drawPath(shape(`M0 24 H${w} M${w * 0.27} 24 V${h} M${w * 0.73} 24 V${h}`), line('#070C0F', 2)); c.drawPath(shape(`M0 25.6 H${w} M${w * 0.27 + 1.6} 26 V${h} M${w * 0.73 + 1.6} 26 V${h}`), line('#6E7B80', 0.8, 0.5));
    for (let x = 12; x < w; x += 24) { c.drawCircle(x + 0.6, 13, 2.6, fill('#05090B')); c.drawCircle(x, 12.2, 2.1, fill('#7C898B')); }
  } });
}

export function drawRain(c: SkCanvas) {
  for (let i = 0; i < 46; i++) { const x = chance(i) * 188 + 6, y = chance(i + 31) * 176 + 4, l = 9 + chance(i * 3) * 11; c.drawLine(x, y, x - l * 0.22, y + l, line('#C9DAD6', 0.8, 0.14 + chance(i * 7) * 0.22)); }
}
