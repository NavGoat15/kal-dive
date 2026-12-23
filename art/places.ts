// Scenery of the deeper zones and everything found inside caves. Drawn once, like all art.
import type { SkCanvas } from '@shopify/react-native-skia';
import { CELL, WALL_R } from '../game/cave.ts';
import { fill, grad, line, radial, rect, round, shape, soft, solid, stain, wear } from './pen.ts';
import { gradient, vivid, type Ctx } from './sprites';

type Draw = (c: SkCanvas) => void;
const RUST_ = '#6E3D24';

/** What stands on the rocks of zones 2 to 6. All in the box x -34..34, y -88..10. */
export const ZONE_DECOR: Draw[][] = [[], [
  (c) => { // broken coral fan
    const t = 'M0 8 V-14 M0 -10 C-10 -20 -18 -30 -20 -46 M-8 -20 L-26 -26 M0 -14 C2 -32 -4 -44 0 -62 M0 -30 L-9 -44 M0 -12 C10 -22 20 -30 22 -50 M10 -22 L28 -24 M1 -34 L10 -48'; c.drawPath(shape(t), line('#0D1212', 8)); c.drawPath(shape(t), line('#6A5A56', 5.4)); c.save(); c.translate(-1.2, -1); c.drawPath(shape(t), line('#C9B4A8', 1.1, 0.7)); c.restore();
  },
  (c) => { // brain coral, gray and dead
    solid(c, 'M-28 8 C-32 -14 -16 -30 2 -30 C20 -30 32 -14 28 8 Z', '#5A5E54', 9, { light: '#D8DCC8', lit: 0.7, inside: () => { c.drawPath(shape('M-24 -2 C-14 -12 -10 4 0 -6 C8 -14 14 2 24 -8 M-20 -14 C-10 -22 -4 -10 6 -18 C12 -22 16 -14 22 -18 M-24 6 C-14 -2 -6 10 4 2 C12 -4 18 8 27 2'), line('#141A18', 2.4)); stain(c, [[-14, 0, 7], [14, -12, 6]], '#2E3A2A', 0.6); } });
  },
], [
  (c) => { // barrel from a wreck
    c.save(); c.rotate(-8, 0, 0); solid(c, 'M-17 8 C-21 -8 -21 -22 -17 -36 H15 C19 -22 19 -8 15 8 Z', '#4A3626', 7, { lit: 0.6, inside: () => { c.drawPath(shape('M-10 -38 C-12 -20 -12 -6 -10 10 M0 -38 V10 M9 -38 C11 -20 11 -6 9 10'), line('#17100A', 1.6)); wear(c, [-20, -36, 40, 44], 34, '#A08054', 3, 0.35, 1.2); } }); for (const y of [-30, -14, 1]) c.drawPath(shape(`M-20 ${y} C-8 ${y + 3} 8 ${y + 3} 18 ${y}`), line('#6E7B80', 3.4)); stain(c, [[-12, -30, 5], [10, 2, 5]], RUST_, 0.6); c.restore();
  },
  (c) => { // broken mast with a torn sail
    solid(c, 'M-5 8 L-3 -72 L4 -80 L5 8 Z', '#3E2E20', 4, { lit: 0.7, inside: () => wear(c, [-6, -80, 12, 88], 20, '#A08054', 4, 0.35, 1.4) }); c.drawPath(shape('M-24 -54 L26 -62'), line('#2B2016', 5)); solid(c, 'M-22 -52 L24 -60 L20 -32 L12 -38 L8 -22 L-2 -34 L-8 -18 L-16 -30 Z', '#6A6A5C', 6, { lit: 0.4, inside: () => stain(c, [[0, -44, 8], [16, -40, 5]], '#2A3328', 0.6) }); c.drawPath(shape('M4 -76 C20 -50 26 -20 30 6'), line('#6A5A40', 1.4));
  },
], [
  (c) => { // ribs of something big
    for (let i = 0; i < 5; i++) { const x = -24 + i * 12, h = 46 + (i % 3) * 14, svg = `M${x} 8 C${x - 8} ${-h * 0.4} ${x - 2} ${-h * 0.8} ${x + 14} ${-h}`; c.drawPath(shape(svg), line('#0B1014', 7.4)); c.drawPath(shape(svg), line('#8E8A78', 5)); c.save(); c.translate(-1, -0.6); c.drawPath(shape(svg), line('#E6E0CC', 1, 0.7)); c.restore(); }
  },
  (c) => { // tube sponges
    for (const [x, h, w] of [[-18, 34, 8], [-4, 58, 9], [12, 44, 8], [24, 24, 6]]) { solid(c, `M${x - w} 8 L${x - w * 0.8} ${-h} H${x + w * 0.8} L${x + w} 8 Z`, '#2E3E4C', 6, { light: '#A9C4D8', lit: 0.7, inside: () => stain(c, [[x, -h * 0.4, 5]], '#16202A', 0.6) }); c.drawOval(rect(x - w * 0.8, -h - 3, w * 1.6, 6.4), fill('#0A1016')); c.drawOval(rect(x - w * 0.8, -h - 3, w * 1.6, 6.4), line('#7F97AA', 1.2)); }
  },
], [
  (c) => { // crystals with their own light
    c.drawOval(rect(-30, -50, 60, 60), soft('#5E6FE0', 9, 0.45)); for (const [x, h, a, w] of [[-14, 40, -22, 7], [14, 46, 20, 7], [0, 72, 2, 9], [-24, 22, -40, 5], [24, 26, 36, 5]]) { c.save(); c.translate(x * 0.6, 8); c.rotate(a, 0, 0); solid(c, `M${-w} 0 L${-w} ${-h * 0.75} L0 ${-h} L${w} ${-h * 0.7} V0 Z`, '#3A3F8E', 6, { light: '#E6EAFF', lit: 1, dark: 0.5, inside: () => { c.drawPath(shape(`M${-w * 0.2} 0 V${-h}`), line('#A9B4FF', 1.4, 0.8)); } }); c.restore(); }
  },
  (c) => { // glowing mushrooms
    for (const [x, h, k] of [[-14, 34, 1], [6, 56, 1.3], [22, 24, 0.8]]) { c.drawPath(shape(`M${x} 8 C${x - 5} ${-h * 0.4} ${x + 4} ${-h * 0.7} ${x} ${-h}`), line('#0A1018', 6 * k)); c.drawPath(shape(`M${x} 8 C${x - 5} ${-h * 0.4} ${x + 4} ${-h * 0.7} ${x} ${-h}`), line('#7F8EA8', 3.6 * k)); c.drawCircle(x, -h, 16 * k, soft('#4FD0C8', 5, 0.5)); solid(c, `M${x - 14 * k} ${-h + 3} C${x - 12 * k} ${-h - 13 * k} ${x + 12 * k} ${-h - 13 * k} ${x + 14 * k} ${-h + 3} C${x + 6} ${-h + 7} ${x - 6} ${-h + 7} ${x - 14 * k} ${-h + 3} Z`, '#1F6A72', 5, { light: '#D8FFFA', lit: 1, dark: 0.5 }); }
  },
], [
  (c) => { // column of the lost city
    solid(c, 'M-15 8 L-12 -58 L-4 -66 L2 -58 L9 -70 L13 -56 L15 8 Z', '#4A4642', 7, { light: '#E0C9B0', lit: 0.7, inside: () => { c.drawPath(shape('M-7 -70 V8 M0 -70 V8 M7 -70 V8'), line('#14110F', 2.2)); wear(c, [-15, -70, 30, 78], 30, '#B9A48C', 5, 0.35, 1.4); } }); solid(c, 'M-22 0 H22 V9 H-22 Z', '#4A4642', 4, { light: '#E0C9B0' }); c.drawPath(shape('M-10 -30 H-2 L-6 -22 Z M3 -30 H10'), line('#E0602A', 1.6, 0.9));
  },
  (c) => { // fallen stone head
    c.save(); c.rotate(-14, 0, 0); solid(c, 'M-24 8 C-30 -14 -24 -44 0 -48 C22 -48 28 -28 24 -12 L29 -4 L23 0 L22 10 Z', '#4E4844', 9, { light: '#E6D0B8', lit: 0.75, inside: () => { c.drawPath(shape('M4 -26 C10 -30 18 -30 23 -26 M6 -20 H21 M10 2 H22 M-10 -46 L-16 -20 L-8 -4'), line('#14110F', 2.4)); c.drawPath(shape('M8 -20 H19'), line('#F0803A', 1.8, 0.9)); wear(c, [-28, -48, 56, 58], 30, '#B9A48C', 6, 0.35, 1.4); } }); c.restore();
  },
]];
/** Which scenery gives light in the dark: zone, piece, x, y, radius, color. */
export const DECOR_LIGHT: Record<string, [number, number, number, string]> = { '4/0': [0, -28, 62, '#5E6FE0'], '4/1': [4, -44, 58, '#4FD0C8'], '5/0': [-4, -28, 30, '#E0602A'], '5/1': [12, -16, 28, '#E0602A'] };

// ---------- Caves ----------

const seedNo = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };

/** A piece of cave wall lying flat, `long` between the middles of its round ends. */
export function drawWall(ctx: Ctx, long: number, seed: number, [light, mid, dark]: readonly string[]) {
  const half = long / 2 + WALL_R, n = Math.max(5, Math.round(half / 11));
  const edge = (x: number) => { const e = Math.max(0, Math.abs(x) - long / 2) / WALL_R; return WALL_R * Math.sqrt(Math.max(0, 1 - e * e)); };
  ctx.beginPath(); ctx.moveTo(-half, 0);
  for (let i = 1; i < n * 2; i++) { const x = -half + (i / (n * 2)) * half * 2; ctx.lineTo(x, -edge(x) + (i % 2 ? -5 : 3) * seedNo(seed + i)); }
  ctx.lineTo(half, 0);
  for (let i = 1; i < n * 2; i++) { const x = half - (i / (n * 2)) * half * 2; ctx.lineTo(x, edge(x) + (i % 2 ? 5 : -3) * seedNo(seed + i + 50)); }
  ctx.closePath(); ctx.save();
  ctx.fillStyle = gradient(ctx, -WALL_R, WALL_R, [[0, light], [0.25, mid], [0.5, dark], [0.75, mid], [1, light]]); ctx.fill();
  ctx.strokeStyle = vivid('#A9BDB9', 0.45); ctx.lineWidth = 2; ctx.stroke(); ctx.clip();
  for (let i = 0; i < long / 9 + 6; i++) { const x = -half + seedNo(seed + i * 3) * half * 2, y = (seedNo(seed + i * 7) - 0.5) * WALL_R * 2, s = 7 + seedNo(seed + i) * 13; ctx.fillStyle = vivid(i % 3 ? '#03080B' : '#A9C4C0', i % 3 ? 0.3 : 0.12); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y - s * 0.4); ctx.lineTo(x + s * 0.5, y + s * 0.7); ctx.fill(); }
  ctx.restore();
}

/** The rock far behind a room. */
export function drawCaveBack(ctx: Ctx, zone: number, [, mid, dark]: readonly string[]) {
  ctx.fillStyle = vivid(dark); ctx.fillRect(0, 0, CELL, CELL);
  for (let i = 0; i < 90; i++) { const x = seedNo(i + zone * 40) * (CELL - 60), y = seedNo(i * 3 + zone) * (CELL - 60), s = 14 + seedNo(i * 5) * 40; ctx.fillStyle = vivid(i % 2 ? mid : '#02060A', i % 2 ? 0.22 : 0.32); ctx.beginPath(); ctx.moveTo(x, y + s * 0.3); ctx.lineTo(x + s, y); ctx.lineTo(x + s * 0.8, y + s); ctx.fill(); }
}

export const GATES: Record<'rock' | 'lock' | 'switch', Draw> = {
  rock: (c) => solid(c, 'M-108 -6 L-88 -24 L-52 -18 L-20 -26 L14 -20 L50 -26 L90 -18 L108 2 L86 22 L44 18 L8 26 L-34 18 L-80 24 Z', '#5E5648', 10, { light: '#F0E2C4', lit: 0.8, inside: () => { c.drawPath(shape('M-70 -24 L-52 -4 L-64 24 M-52 -4 L-12 6 L-20 26 M-12 6 L16 -22 M-12 6 L40 8 L52 -26 M40 8 L48 22 M40 8 L92 -6'), line('#0A0806', 3.4)); c.drawPath(shape('M-52 -4 L-12 6 L40 8'), line('#F0C080', 0.9, 0.5)); } }),
  lock: (c) => { solid(c, 'M-110 -20 H110 V20 H-110 Z', '#4A3626', 8, { lit: 0.7, inside: () => { c.drawPath(shape('M-110 -7 H110 M-110 7 H110'), line('#17100A', 2)); wear(c, [-110, -20, 220, 40], 60, '#A08054', 3, 0.35, 1.6); } }); for (const x of [-80, 80]) solid(c, `M${x - 8} -23 H${x + 8} V23 H${x - 8} Z`, '#59656A', 3, { lit: 0.9 }); solid(c, 'M-17 -21 H17 V21 H-17 Z', '#8A6B36', 5, { light: '#F1DDA6', lit: 1 }); c.drawCircle(0, -4, 5, fill('#0B0806')); c.drawPath(shape('M-3 -2 H3 L4 11 H-4 Z'), fill('#0B0806')); },
  switch: (c) => { solid(c, 'M-110 -20 H110 V20 H-110 Z', '#3E3A3A', 8, { light: '#E0C9B0', lit: 0.7, inside: () => wear(c, [-110, -20, 220, 40], 50, '#B9A48C', 7, 0.35, 1.6) }); c.drawPath(shape('M-90 0 H-30 M30 0 H90'), line('#E0602A', 3)); c.drawCircle(0, 0, 15, fill('#0B0806')); c.drawCircle(0, 0, 11, line('#E0602A', 3)); c.drawPath(shape('M-8 0 H8 M0 -8 V8'), line('#E0602A', 2)); },
};

/** The opening of a cave, seen from the sea. */
export const drawCaveMouth: Draw = (c) => {
  c.drawCircle(0, 0, 84, soft('#04080B', 14, 0.7));
  solid(c, 'M-74 40 L-80 -4 L-58 -46 L-22 -66 L20 -70 L56 -48 L78 -8 L74 38 L46 62 L-44 64 Z', '#3A464A', 16, { lit: 0.8, inside: () => { wear(c, [-80, -70, 160, 136], 70, '#A9BDB9', 5, 0.3, 2.6); } });
  c.drawPath(shape('M-50 34 L-54 -4 L-36 -34 L-4 -46 L34 -34 L52 -2 L48 34 L22 46 L-24 48 Z'), fill('#020507')); c.drawPath(shape('M-50 34 L-54 -4 L-36 -34 L-4 -46 L34 -34 L52 -2 L48 34 L22 46 L-24 48 Z'), line('#0A1014', 5));
  for (const [x, h] of [[-26, 22], [-8, 30], [12, 20], [28, 14]]) solid(c, `M${x - 6} -44 L${x + 7} -44 L${x} ${-40 + h} Z`, '#33403F', 3, { lit: 0.6 });
  c.drawOval(rect(-30, 2, 60, 36), soft('#C9A24A', 9, 0.2));
};
export const drawExit: Draw = (c) => { c.drawCircle(0, 0, 74, radial(0, 0, 74, ['#BFE0E699', '#7FB0BA44', '#7FB0BA00'], [0, 0.5, 1])); c.drawPath(shape('M-30 26 L-34 -6 L-18 -30 L10 -34 L32 -14 L30 24 L6 36 Z'), fill('#9FC4CC', 0.75)); c.drawPath(shape('M-30 26 L-34 -6 L-18 -30 L10 -34 L32 -14 L30 24 L6 36 Z'), line('#22343B', 5)); c.drawPath(shape('M0 16 V-14 M-11 -3 L0 -14 L11 -3'), line('#0A1A20', 4)); };
export const drawPocket: Draw = (c) => { c.drawCircle(0, 0, 54, radial(0, 0, 54, ['#BFE8F044', '#BFE8F000'])); solid(c, 'M-42 -8 C-30 -20 30 -20 42 -8 C34 16 14 20 0 16 C-16 22 -36 14 -42 -8 Z', '#6E9AA6', 8, { light: '#FFFFFF', lit: 1, dark: 0.3 }); c.drawPath(shape('M-28 -6 C-16 -12 4 -13 14 -10'), line('#F4FFFF', 2.6, 0.8)); };
export const drawKey: Draw = (c) => { c.drawCircle(0, 0, 40, radial(0, 0, 40, ['#F0C86088', '#F0C86000'])); c.drawCircle(-9, 0, 8.4, line('#2A1E0C', 7)); c.drawPath(shape('M-1 0 H20 M12 0 V7 M18 0 V8'), line('#2A1E0C', 7)); c.drawCircle(-9, 0, 8.4, line('#D3AE5B', 4)); c.drawPath(shape('M-1 0 H20 M12 0 V7 M18 0 V8'), line('#D3AE5B', 4)); };
export const drawSwitch = (c: SkCanvas, on: boolean) => { const hot = on ? '#6FE0A8' : '#E0602A'; c.drawCircle(0, 0, 46, radial(0, 0, 46, [`${hot}77`, `${hot}00`])); solid(c, 'M-24 26 L-20 -20 L-10 -28 H10 L20 -20 L24 26 Z', '#4A4642', 7, { light: '#E0C9B0', lit: 0.8 }); c.drawCircle(0, -2, 13, fill('#0B0806')); c.drawCircle(0, -2, 9.4, line(hot, 3)); c.drawPath(shape(on ? 'M-5 -2 L-1 2 L6 -7' : 'M0 -7 V3'), line(hot, 3)); };
/** What people of the lost city left on the walls, one picture for each cave. */
export function drawMural(c: SkCanvas, zone: number) {
  c.drawCircle(0, 0, 66, radial(0, 0, 66, ['#D8B07A3A', '#D8B07A00'])); solid(c, 'M-52 -32 L-20 -40 L30 -36 L54 -26 L50 30 L16 38 L-36 34 L-56 24 Z', '#5A5044', 8, { light: '#F0DEBE', lit: 0.5 });
  const man = (x: number, y: number) => `M${x} ${y - 12} v0.1 M${x} ${y - 8} V${y + 2} L${x - 4} ${y + 10} M${x} ${y + 2} L${x + 4} ${y + 10} M${x - 6} ${y - 5} H${x + 6}`, wave = 'M-44 20 Q-36 12 -28 20 T-12 20 T4 20 T20 20 T36 20';
  const pic = [`${man(-26, 2)} ${man(-10, 2)} ${man(6, 2)} ${wave} M28 -18 a8 8 0 1 0 0.1 0`, `M-44 -10 L-34 -20 L-24 -10 M-14 -14 L-6 -24 L4 -12 M18 -10 L26 -22 L36 -10 M-44 14 C-20 -2 10 28 42 10 M34 6 L42 10 L36 17`, `M-34 0 H8 L0 12 H-26 Z M-14 0 V-24 L4 -6 H-14 M28 30 V-26 L36 -32 L44 -26 V30 M10 20 V28 M16 14 V26`, `M0 -36 V34 ${man(-14, -14)} ${man(14, 4)} ${man(-14, 22)}`, `M-46 26 L-6 -4 M-20 26 L6 -4 M-34 14 L-22 6 M-12 18 L2 10 M18 -20 C30 -34 44 -20 40 -6 C36 8 20 4 18 -20 M24 -16 L30 -8 L36 -16`, `M-40 28 V-22 H-10 V28 M-40 -22 L-25 -34 L-10 -22 ${man(-25, 12)} M2 6 C14 -26 42 -22 46 4 C36 -4 32 18 24 2 C18 18 10 -4 2 6 M20 -10 v0.1 M32 -10 v0.1`][zone];
  c.drawPath(shape(pic), line('#1A120C', 4.4)); c.drawPath(shape(pic), line('#D88A4A', 2.4));
}

export const drawSpikes: Draw = (c) => { for (const [x, h, w] of [[-56, 26, 8], [-42, 38, 9], [-26, 30, 9], [-10, 44, 10], [8, 32, 9], [24, 42, 10], [40, 30, 9], [55, 24, 8]]) solid(c, `M${x - w} 18 L${x + w * 0.2} ${18 - h} L${x + w} 18 Z`, '#5A6266', 5, { light: '#FFFFFF', lit: 0.9, inside: () => stain(c, [[x, 18 - h, 5]], '#8E2A22', 0.7) }); };
export const drawBoulder: Draw = (c) => solid(c, 'M-34 10 L-38 -10 L-18 -32 L12 -34 L34 -16 L38 8 L18 30 L-14 32 Z', '#4A4E4E', 12, { light: '#E0E8E4', lit: 0.8, inside: () => { c.drawPath(shape('M-18 -32 L-6 -4 L-14 32 M-6 -4 L34 -16'), line('#0A0E10', 2.6)); wear(c, [-38, -34, 76, 66], 30, '#B9C6C3', 4, 0.35, 2); } });
export const drawMud: Draw = (c) => { for (let i = 0; i < 16; i++) c.drawOval(rect(-150 + seedNo(i) * 190, -140 + seedNo(i * 3) * 190, 90 + seedNo(i * 5) * 60, 70 + seedNo(i * 7) * 50), soft(i % 2 ? '#2A241C' : '#4A4234', 16, 0.5)); };
export const drawVent: Draw = (c) => { solid(c, 'M-46 14 L-20 -26 L-9 -30 H9 L20 -26 L46 14 Z', '#2B2220', 9, { light: '#E0A080', lit: 0.8, inside: () => { c.drawPath(shape('M-12 -26 L-20 14 M8 -28 L18 14 M0 -28 L-2 14'), line('#F0702A', 1.8, 0.8)); } }); c.drawOval(rect(-10, -35, 20, 9), fill('#FF9A4A')); };
export const drawJet: Draw = (c) => { c.drawPath(shape('M-9 0 C-24 -100 -30 -200 -34 -300 H34 C30 -200 24 -100 9 0 Z'), soft('#E0602A', 9, 0.5)); c.drawPath(shape('M-7 0 C-14 -100 -18 -180 -16 -280 H16 C18 -180 14 -100 7 0 Z'), grad(0, 0, 0, -290, ['#FFF0C0', '#FFA050CC', '#E0502A00'])); };

/** The floor of the trench: dead ground and what is left of the city. One piece, 700 wide, y = 0 is where the diver stops. */
export function drawFloor(c: SkCanvas) {
  const wall = (x: number, w: number, h: number) => { solid(c, `M${x} 30 V${-h} L${x + w * 0.3} ${-h - 12} L${x + w * 0.5} ${-h + 4} L${x + w * 0.8} ${-h - 8} L${x + w} ${-h + 6} V30 Z`, '#2E2A2C', 10, { light: '#C9A890', lit: 0.5, inside: () => { for (let y = -h + 16; y < 20; y += 16) c.drawPath(shape(`M${x} ${y} H${x + w}`), line('#0A0809', 1.6, 0.7)); c.drawRRect(round(x + w * 0.34, -h + 30, w * 0.3, 26, 6), fill('#E0602A', 0.55)); } }); };
  wall(40, 90, 120); wall(168, 52, 190); wall(330, 120, 86); wall(520, 60, 150); for (const x of [250, 286, 470, 620]) { c.save(); c.translate(x, 6); ZONE_DECOR[5][0](c); c.restore(); }
  solid(c, 'M-10 14 L60 2 L150 12 L240 0 L340 10 L430 2 L520 14 L620 4 L710 14 V340 H-10 Z', '#1C1719', 16, { light: '#B99A88', lit: 0.6, inside: () => { c.drawPath(shape('M20 40 L90 26 L130 50 L210 34 M380 40 L450 24 L540 46 L640 30 M230 70 L330 48 L400 74'), line('#E0502A', 2.4, 0.7)); wear(c, [0, 0, 700, 90], 90, '#8E7A70', 3, 0.3, 3); c.drawRect(rect(-10, 0, 720, 340), grad(0, 40, 0, 200, ['#04060800', '#040608'])); } });
}
export const drawRoundGlow = (c: SkCanvas, color: string) => c.drawCircle(0, 0, 50, radial(0, 0, 50, [`${color}E0`, `${color}55`, `${color}00`], [0, 0.35, 1]));
