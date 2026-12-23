// Loot, coins, chests and menu icons. Every drawing is centered on (0, 0) and about 40 units wide.
import type { SkCanvas } from '@shopify/react-native-skia';
import { BONE, fill, grad, line, radial, rect, shape, soft, solid, stain, wear } from './pen.ts';

const GOLD = '#A07C35', SILVER = '#8B979A', RUSTY = '#6E3D24';

const ITEMS: Record<string, (c: SkCanvas) => void> = {
  seashell: (c) => {
    // A dark, broken scallop
    solid(c, 'M-4 15 L-8 11 C-17 6 -20 -3 -17 -9 L-13 -8 L-11 -14 L-5 -13 L-1 -17 L4 -14 L8 -15 L11 -10 L17 -8 C19 0 14 8 7 12 L5 15 Z', '#6D6A66', 6, { lit: 0.7, inside: () => {
      c.drawPath(shape('M0 13 L-1 -18 M-3 12 L-9 -15 M-5 11 L-17 -9 M3 12 L8 -16 M5 11 L17 -8'), line('#23221F', 1.4)); c.drawPath(shape('M-1.6 11 L-2.6 -14 M-5 10 L-11 -11 M2 10 L6.6 -13'), line('#C3BBAA', 0.7, 0.6));
      c.drawPath(shape('M-15 0 C-6 -5 6 -5 15 0 M-11 7 C-4 3 4 3 11 7'), soft('#0A0B0B', 1, 0.5, 1.6)); stain(c, [[8, -4, 6]], '#3E4A38', 0.6);
    } });
  },
  seaglass: (c) => {
    // Old green bottle, half buried in dirt
    c.save(); c.rotate(32, 0, 0);
    solid(c, 'M-2.8 -20 H2.8 V-11 C7 -9 8 -6 8 -2 V17 C8 19 5 20 0 20 C-5 20 -8 19 -8 17 V-2 C-8 -6 -7 -9 -2.8 -11 Z', '#33513F', 5, { light: '#BFE0C6', lit: 0.8, inside: () => { c.drawPath(shape('M-9 2 H9 V12 H-9 Z'), fill('#8E8468', 0.75)); c.drawPath(shape('M-5 5 H4 M-5 8.6 H2'), line('#2E2718', 1)); stain(c, [[3, 17, 6], [-5, -4, 3]], '#1A2017', 0.7); } });
    c.drawPath(shape('M-3.6 -20.5 H3.6 V-17.5 H-3.6 Z'), fill('#4A3324')); c.drawPath(shape('M-5 -5 V14'), line('#D5EBDA', 1.1, 0.5));
    c.restore();
  },
  flipflop: (c) => {
    // Rotten leather boot
    solid(c, 'M-11 -18 L3 -17 L2.6 -2 C9 1 17 3 18 9 L17 15 H-12 C-13 6 -9 -6 -11 -18 Z', '#4A3828', 6, { lit: 0.55, inside: () => { c.drawPath(shape('M-12 -11 C-6 -9 0 -9 4 -11 M-11 -1 C-6 2 -2 2 3 -2 M4 0 C2 5 3 8 6 10'), line('#17100A', 1.3)); c.drawCircle(-6, 5, 2.6, fill('#0C0906')); stain(c, [[10, 8, 5], [-8, -14, 4]], '#33402F', 0.6); wear(c, [-12, -18, 30, 30], 20, '#8F7758', 4, 0.4, 0.8); } });
    c.drawPath(shape('M-12.6 13 H17.6 V17 H8 L7 16 H-3 L-4 18 H-12.6 Z'), fill('#14100C')); c.drawPath(shape('M-1 -15 L4 -12 M-2 -10 L4 -7 M-1 -5 L5 -3'), line('#8F7758', 1.1));
  },
  sunglasses: (c) => {
    c.save(); c.rotate(-10, 0, 0);
    for (const x of [-10, 10]) { c.drawOval(rect(x - 8, -7, 16, 14), fill('#0B1012')); c.drawOval(rect(x - 6.8, -5.8, 13.6, 11.6), grad(x - 6, -6, x + 6, 6, ['#5C7072', '#141E22'])); c.drawOval(rect(x - 8, -7, 16, 14), line('#7F6B45', 1.8)); }
    c.drawPath(shape('M-3 -2 Q0 -5 3 -2 M-18 -2 L-20 -7 L-14 -12 M18 -2 L20 -7'), line('#7F6B45', 1.8)); c.drawPath(shape('M7 -6 L10 0 L7 5 M10 0 L15 2 M10 0 L14 -4'), line('#D5DEDC', 0.8, 0.9)); stain(c, [[-12, 3, 3]], '#33402F', 0.7);
    c.restore();
  },
  toyduck: (c) => {
    // Rusted brass compass
    c.drawCircle(0, 2, 15, fill('#120D08')); c.drawCircle(0, 2, 14, grad(-10, -10, 10, 14, ['#A98A50', '#4A3518'])); stain(c, [[-8, 9, 5], [9, -4, 4]], '#3F6B60', 0.6); c.drawCircle(0, 2, 10.4, fill('#14100B')); c.drawCircle(0, 2, 9.6, radial(-2, 0, 11, ['#B8AE94', '#6B6250']));
    c.drawPath(shape('M0 -5 L2 2 L0 9 L-2 2 Z'), fill('#1D1A16')); c.save(); c.rotate(38, 0, 2); c.drawPath(shape('M0 -6 L1.8 2 H-1.8 Z'), fill('#7A2A20')); c.drawPath(shape('M0 10 L1.8 2 H-1.8 Z'), fill('#2A2D2E')); c.restore();
    c.drawPath(shape('M-6 -3 L6 6'), line('#E4E6DC', 0.7, 0.55)); c.drawPath(shape('M-3 -12 V-16 A3 3 0 0 1 3 -16 V-12'), line('#8A6B36', 2));
  },
  silverring: (c) => {
    c.drawOval(rect(-11, -5, 22, 22), line('#15191B', 6.4)); c.drawOval(rect(-11, -5, 22, 22), line('#7C888B', 4.6)); c.drawPath(shape('M-10 2 A11 11 0 0 1 -2 -5 M9 12 A11 11 0 0 1 2 17'), line('#D9E0DE', 1.5, 0.9)); c.drawPath(shape('M-6 15 A11 11 0 0 1 -11 7'), line('#23282A', 2, 0.7));
    solid(c, 'M-7 -9 L-4 -15 H4 L7 -9 L0 -2 Z', '#3B4A66', 4, { light: '#C9D8EE', lit: 0.9, inside: () => c.drawPath(shape('M-7 -9 H7 M-3 -9 L0 -2 L3 -9 L0 -15 Z'), line('#A9BDD8', 0.7, 0.7)) });
  },
  silverspoon: (c) => {
    // Silver dagger
    c.save(); c.rotate(38, 0, 0);
    solid(c, 'M0 -22 L4 -14 L3.2 5 H-3.2 L-4 -14 Z', SILVER, 3, { lit: 0.95, inside: () => { c.drawPath(shape('M0 -20 V5'), line('#3A4345', 1.1)); stain(c, [[2, 0, 3], [-2, -11, 2.4]], '#2B2F2C', 0.6); } });
    solid(c, 'M-9 4 L9 4 L7.6 8 H-7.6 Z', SILVER, 2, { lit: 0.8 }); solid(c, 'M-2.4 8 H2.4 V18 H-2.4 Z', '#2B211B', 2, { lit: 0.4 }); c.drawPath(shape('M-2.4 11 L2.4 13 M-2.4 14 L2.4 16'), line('#8B979A', 0.9)); c.drawCircle(0, 20, 3, fill('#5E696C')); c.drawCircle(-0.8, 19.2, 1, fill('#D9E0DE'));
    c.restore();
  },
  oldwatch: (c) => {
    solid(c, 'M-5 -20 H5 L6 -9 H-6 Z', '#32261C', 3, { lit: 0.5 }); solid(c, 'M-6 9 H6 L5 20 L1 18 L-4 20 Z', '#32261C', 3, { lit: 0.5 });
    c.drawCircle(0, 0, 12.6, fill('#120D08')); c.drawCircle(0, 0, 11.8, grad(-9, -9, 9, 9, ['#C9A85E', '#5A431E'])); c.drawCircle(0, 0, 8.8, fill('#14100B')); c.drawCircle(0, 0, 8.2, radial(-2, -2, 10, ['#CFC8B0', '#7C745C']));
    c.drawPath(shape('M0 0 V-5.4 M0 0 L3.6 2.4 M0 -7.4 v1 M0 7.4 v-1 M-7.4 0 h1 M7.4 0 h-1'), line('#1D1A16', 1.3)); c.drawPath(shape('M-5 -6 L-1 -1 L-3 4 M-1 -1 L5 -3'), line('#F0EFE4', 0.7, 0.8)); c.drawPath(shape('M12 -2 h3 v4 h-3 Z'), fill('#8A6B36'));
  },
  goldnecklace: (c) => {
    const chain = shape('M-15 -17 C-14 0 -7 4 0 5 C7 4 14 0 15 -17');
    c.drawPath(chain, line('#1A130A', 4.4)); for (let i = 0; i <= 14; i++) { const a = -1 + i / 7, x = a * 15 * (1 - 0.12 * a * a), y = 5 - 22 * a * a * Math.abs(a); c.drawCircle(x, y, 1.9, fill(i % 2 ? '#D3AE5B' : '#7F6128')); }
    solid(c, 'M0 1 L9 10 L0 21 L-9 10 Z', GOLD, 5, { light: '#F6E2A8', lit: 1, inside: () => wear(c, [-9, 1, 18, 20], 14, '#4A3612', 3, 0.5, 0.6) }); solid(c, 'M0 6 L4.4 10.4 L0 15.4 L-4.4 10.4 Z', '#7A1F22', 2.4, { light: '#FFB3A6', lit: 0.9 });
  },
};

export const drawItem = (c: SkCanvas, id: string) => ITEMS[id](c);

/** Worn gold coin with an anchor. */
export function drawCoin(c: SkCanvas) {
  solid(c, 'M-9 -4 C-7 -9 -2 -10.4 3 -9.6 C8 -8 10.4 -3 9.6 2 C9 7 4 10.4 -1 10 C-6.4 9.6 -10.4 5 -10 0 Z', GOLD, 4, { light: '#F1D994', lit: 0.95, inside: () => {
    c.drawCircle(0, 0, 7, line('#5A431E', 1.1)); c.drawPath(shape('M0 -4.4 V4.6 M-2.2 -2 H2.2 M-4 1 C-3.6 4 -1.6 4.8 0 4.8 C1.6 4.8 3.6 4 4 1'), line('#4A3612', 1.5)); wear(c, [-9, -9, 18, 18], 8, '#E8D08C', 2, 0.5, 0.5);
  } });
}

/** Brown chests hold loot. Blue steel lockers hold a piece of gear. */
export function drawChest(c: SkCanvas, open: boolean, gear: boolean) {
  c.drawOval(rect(-26, 9, 52, 9), soft('#03070A', 2, 0.6));
  const wall = gear ? '#2F4A60' : '#4B3626', band = gear ? '#8FA3B0' : '#5B5148', light = gear ? '#BFE0F5' : '#D8C3A0';
  const wood = () => { if (!gear) { c.drawPath(shape('M-24 -9 H24 M-24 2 H24 M-24 7 H24'), line('#1B120B', 1.1)); stain(c, [[-14, 8, 6], [12, -12, 6]], '#2E3A2A', 0.6); wear(c, [-23, -22, 46, 38], 34, '#8A6A4A', 5, 0.35, 1); } else { stain(c, [[-16, 9, 6], [14, -2, 4]], RUSTY, 0.55); wear(c, [-23, -22, 46, 38], 34, '#C8DCE6', 5, 0.35, 0.9); } };
  if (open) {
    solid(c, 'M-21 -5 L-24 -20 L-18 -27 H18 L24 -20 L21 -5 Z', gear ? '#1E3140' : '#33251A', 7, { light, lit: 0.6, inside: wood });
    c.drawPath(shape('M-20 -5 C-10 -10 10 -10 20 -5 L19 1 H-19 Z'), fill('#050709')); c.drawOval(rect(-16, -7, 32, 7), soft(gear ? '#5FA9D8' : '#C9973A', 2.4, 0.75));
  } else {
    solid(c, gear ? 'M-22 -3 V-15 L-18 -19 H18 L22 -15 V-3 Z' : 'M-22 -3 V-9 C-21 -20 -13 -21 0 -21 C13 -21 21 -20 22 -9 V-3 Z', wall, 7, { light, lit: 0.75, inside: wood });
  }
  solid(c, 'M-22 -4 H22 L21 14 H-21 Z', wall, 7, { light, lit: 0.6, inside: wood });
  // Iron bands and lock
  for (const x of [-15, 11]) solid(c, `M${x} ${open ? -4 : -19} H${x + 4.4} V14 H${x} Z`, band, 2, { light, lit: 0.7, inside: () => stain(c, [[x + 2, 6, 3], [x + 2, -12, 2]], RUSTY, 0.7) });
  c.drawPath(shape('M-22 -4 H22'), line('#07090A', 2.4)); c.drawPath(shape('M-22 -2.6 H22'), line(band, 1.4));
  if (gear) {
    solid(c, 'M-7 -8 H7 V4 L4 7 H-4 L-7 4 Z', '#54697A', 3, { light, lit: 0.9 }); c.drawCircle(0, -1, 3.6, fill('#0A141B')); c.drawCircle(0, -1, 2.6, fill('#6FC3F2')); c.drawCircle(0, -1, 6, radial(0, -1, 6, ['#6FC3F2AA', '#6FC3F200']));
  } else { solid(c, 'M-5 -8 H5 V3 L0 6.4 L-5 3 Z', '#7F6B45', 3, { lit: 0.8, inside: () => stain(c, [[2, 1, 3]], RUSTY, 0.6) }); c.drawPath(shape('M-1.2 -3 H1.2 L1.6 1.4 H-1.6 Z'), fill('#0B0806')); }
}

export function drawGlow(c: SkCanvas, color: string, r: number) {
  c.drawCircle(0, 0, r, radial(0, 0, r, [`${color}B0`, `${color}48`, `${color}00`], [0, 0.5, 1]));
}

// ---------- One-color icons in a 24 x 24 box ----------

const ICON_PATHS = {
  gear: 'M12 3 L19.8 7.5 V16.5 L12 21 L4.2 16.5 V7.5 Z M12 8.6 A3.4 3.4 0 1 0 12 15.4 A3.4 3.4 0 1 0 12 8.6',
  pause: 'M9 6.5 V17.5 M15 6.5 V17.5',
  bag: 'M7 9 L5 19.5 H19 L17 9 Z M9 9 V6 H15 V9 M9 13 H15',
  arrow: 'M12 19 V5 M6.5 10.5 L12 5 L17.5 10.5',
  heart: 'M12 5 V19 M5 12 H19',
  air: 'M9 8 H15 V20 H9 Z M10.5 8 V5 H13.5 V8 M8 5 H14 M9 12 H15',
  chevron: 'M8 10 L12 14 L16 10',
  lock: 'M6 11 H18 V20 H6 Z M8.5 11 V8 C8.5 3.4 15.5 3.4 15.5 8 V11 M12 14 V17',
  close: 'M6 6 L18 18 M18 6 L6 18',
  back: 'M15 5 L8 12 L15 19',
  // The bottom menu
  Diver: 'M4 7.5 H20 L21 12 L18.4 16.5 H15 L12 13.6 L9 16.5 H5.6 L3 12 Z M6.6 10 H11 M20.5 7.5 V3',
  Quests: 'M6 3.5 H18 V20.5 H6 Z M9 8 H15 M9 12 H15 M9 16 H12.5',
  Home: 'M12 6.5 A2 2 0 1 0 12 2.6 A2 2 0 1 0 12 6.5 V21 M8 9.5 H16 M4 13 C4.6 18.4 8 20.6 12 21 C16 20.6 19.4 18.4 20 13 M4 13 L2.8 15.6 M4 13 L6.6 14.4 M20 13 L21.2 15.6 M20 13 L17.4 14.4',
  Market: 'M4 9 L6 4 H18 L20 9 V20 H4 Z M4 9 H20 M10 9 V13.5 H14 V9',
  Map: 'M3.5 6.5 L9 4 L15 6.5 L20.5 4 V17.5 L15 20 L9 17.5 L3.5 20 Z M9 4 V17.5 M15 6.5 V20',
};
export type IconName = keyof typeof ICON_PATHS;
export const drawIcon = (c: SkCanvas, name: IconName, color: string) => {
  const p = line(color, 1.7).copy();
  p.setStrokeCap(1); p.setStrokeJoin(0); // hard corners: cut steel, not marker pen
  c.drawPath(shape(ICON_PATHS[name]), p);
  p.dispose();
};

/** The picture on the phone's home screen, in a 100 x 100 box. */
export function drawIconBackground(c: SkCanvas) {
  c.drawRect(rect(0, 0, 100, 100), grad(0, 0, 0, 100, ['#2F5D62', '#12303A', '#0A1218']));
  c.drawPath(shape('M20 0 L34 0 L62 100 L8 100 Z M58 0 L66 0 L100 90 V100 H84 Z'), fill(BONE, 0.05));
}

/** Smuggler's crate for the shop, in a 100 x 100 box. The pieces lie on top of each other, so the lid can move. */
export function drawCrate(c: SkCanvas, part: 'inside' | 'front' | 'lid') {
  if (part === 'inside') {
    c.drawPath(shape('M9 34 L16 26 H84 L91 34 V60 H9 Z'), fill('#05090B'));
    c.drawOval(rect(18, 26, 64, 34), radial(50, 44, 32, ['#C98A3A66', '#C98A3A00']));
    return;
  }
  const wood = (svg: string, seed: number, y: number, h: number) => solid(c, svg, '#3B3228', 4, { lit: 0.4, inside: () => {
    for (let i = 0; i * 12.6 < h; i++) c.drawPath(shape(`M4 ${y + i * 12.6} H96`), line('#0D0A07', 1.4));
    wear(c, [4, y, 92, h], 70, '#7D6A4E', seed, 0.35, 1.2); wear(c, [4, y, 92, h], 40, '#0D0A07', seed + 3, 0.5, 1.6); stain(c, [[24, y + h - 6, 12], [80, y + 6, 10]], '#151B1A', 0.6);
  } });
  const band = (svg: string, seed: number) => solid(c, svg, '#47545A', 2.4, { lit: 0.8, inside: () => { stain(c, [[14, 60, 8], [86, 44, 8], [20, 30, 6]], '#6E3D24', 0.5); wear(c, [4, 14, 92, 80], 70, '#B9C6C7', seed, 0.4, 0.8); } });
  const bolts = (dots: [number, number][]) => { for (const [x, y] of dots) { c.drawCircle(x + 0.5, y + 0.6, 1.9, fill('#05090B')); c.drawCircle(x, y, 1.6, fill('#93A0A3')); } };
  if (part === 'front') {
    wood('M7 36 H93 V92 H7 Z', 5, 36, 56);
    band('M6 34 H17 V93 H6 Z', 2); band('M83 34 H94 V93 H83 Z', 6); band('M6 84 H94 V93 H6 Z', 4);
    bolts([[11.5, 40], [11.5, 62], [11.5, 88], [88.5, 40], [88.5, 62], [88.5, 88], [36, 88.5], [64, 88.5]]);
  } else {
    wood('M5 24 H95 V38 H5 Z', 8, 24, 14);
    band('M4 21 H96 V26 H4 Z', 3); band('M5 22 H16 V39 H5 Z', 7); band('M84 22 H95 V39 H84 Z', 9); band('M43 24 H57 V46 H43 Z', 5);
    bolts([[10.5, 27], [10.5, 35], [89.5, 27], [89.5, 35], [50, 28]]); c.drawCircle(50, 38, 2.6, fill('#05090B')); c.drawPath(shape('M50 38 V43'), line('#05090B', 2));
  }
}
