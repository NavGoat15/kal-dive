// Gear of levels 3 to 9. Each level has its own metal, light and glow; each item its own shape.
// Same places on the body and the same sizes as the level 1 and 2 drawings in art/diver.ts.
import type { SkCanvas } from '@shopify/react-native-skia';
import type { Slot } from '../data/gear.ts';
import { fill, grad, line, radial, rect, round, shape, soft, solid, stain, wear } from './pen.ts';

export interface Metal { main: string; dark: string; light: string; glow: string }
export const METAL: Metal[] = [
  { main: '#3A5468', dark: '#14222C', light: '#BFDDF0', glow: '#6FC3F2' }, // 3 blue steel
  { main: '#4A4258', dark: '#17131F', light: '#D8C8F0', glow: '#A98AE0' }, // 4 violet iron
  { main: '#86703E', dark: '#2A2314', light: '#FFEFC0', glow: '#F0C860' }, // 5 old gold
  { main: '#6A2420', dark: '#1C0C0E', light: '#FFC0A0', glow: '#FF6A3A' }, // 6 red steel from the deep
  { main: '#7FAABC', dark: '#1C3644', light: '#F4FFFF', glow: '#9FF0FF' }, // 7 ice and steel
  { main: '#4A3C38', dark: '#150E0D', light: '#FFC48A', glow: '#FF8A1E' }, // 8 black stone with fire inside
  { main: '#3A3258', dark: '#0C0914', light: '#F0DCA0', glow: '#B67AFF' }, // 9 the drowned king's armor
];
/** The gear of the later oceans is forged in the shapes of level 5 and 6. Level 9 swaps the two items, except what is held in the hand. */
const FORGED = [5, 6, 6];
export const shapeOf = (lv: number) => (lv > 6 ? FORGED[lv - 7] : lv);
export const swapped = (slot: Slot, lv: number) => lv === 9 && slot !== 'weapon' && slot !== 'light' && slot !== 'computer';
let worn = METAL[0]; // the metal of the piece that is being drawn
const STEEL = '#59656A';

type Deep = (c: SkCanvas, lv: number, alt?: boolean) => void;
/** A worn metal part. */
const part = (c: SkCanvas, svg: string, hex: string, m: Metal, depth = 4, seed = 3) => solid(c, svg, hex, depth, { light: m.light, lit: 0.85, inside: () => wear(c, [-40, -100, 130, 200], 150, m.light, seed, 0.3, 0.8) });
const lamp = (c: SkCanvas, x: number, y: number, r: number, m: Metal) => { c.drawCircle(x, y, r * 2.6, radial(x, y, r * 2.6, [`${m.glow}99`, `${m.glow}00`])); c.drawCircle(x, y, r * 1.35, fill('#05080A')); c.drawCircle(x, y, r, fill(m.glow)); c.drawCircle(x - r * 0.3, y - r * 0.3, r * 0.35, fill('#FFFFFF', 0.9)); };
const glowLine = (c: SkCanvas, svg: string, m: Metal, w = 1.4) => { c.drawPath(shape(svg), soft(m.glow, w * 1.4, 0.7, w * 2)); c.drawPath(shape(svg), line(m.glow, w)); };
const bolts = (c: SkCanvas, dots: [number, number][], r = 1) => { for (const [x, y] of dots) { c.drawCircle(x + r * 0.3, y + r * 0.4, r, fill('#05090C', 0.8)); c.drawCircle(x, y, r * 0.85, fill('#A9B6B8')); } };

const breathing: Deep = (c, lv, alt) => {
  const m = worn;
  const tank = (x: number, w: number, top: number, hex: string) => { part(c, `M${x - w} ${top + 7} C${x - w} ${top} ${x + w} ${top} ${x + w} ${top + 7} V23 C${x + w} 28 ${x - w} 28 ${x - w} 23 Z`, hex, m, 5, x + 9); c.drawPath(shape(`M${x - w} ${top + 16} H${x + w} M${x - w} 14 H${x + w}`), line('#0B1012', 2)); part(c, `M${x - 2.4} ${top - 5} H${x + 2.4} V${top + 2} H${x - 2.4} Z`, '#8D9A9B', m, 2); };
  if (lv === 6 && !alt) { // rebreather: a closed armored shell
    part(c, 'M-9 -27 L-4 -32 H5 L10 -27 L12 -4 L10 22 L5 28 H-5 L-11 22 L-12 -4 Z', m.dark, m, 6); part(c, 'M-8 -22 L8 -22 L9 -6 H-9 Z', m.main, m, 4); part(c, 'M-9 -2 H9 L8 20 L4 24 H-4 L-8 20 Z', m.main, m, 4, 8); glowLine(c, 'M-5 4 H5 M-5 9 H5 M-4 14 H4', m, 1.6); lamp(c, 0, -14, 3.2, m); return;
  }
  if (lv === 6) { // lung: ribs around something that glows
    c.drawOval(rect(-10, -27, 20, 53), soft(m.glow, 3, 0.8)); solid(c, 'M0 -30 C10 -26 12 -10 11 2 C11 16 6 27 0 28 C-6 27 -11 16 -11 2 C-12 -10 -10 -26 0 -30 Z', '#8E2A1C', true ? 6 : 5, { light: m.light, lit: 1 }); c.drawPath(shape('M0 -30 V28 M-11 -16 C-4 -11 4 -11 11 -16 M-12 -5 C-4 0 4 0 12 -5 M-12 6 C-4 11 4 11 12 6 M-9 17 C-4 21 4 21 9 17'), line(m.dark, 3.6)); c.drawPath(shape('M-1 -30 V28'), line(m.light, 0.7, 0.6)); return;
  }
  const xs = lv === 3 ? [0] : lv === 4 ? (alt ? [-8, 0, 8] : [-5.4, 5.4]) : [-6, 6], w = lv === 3 ? (alt ? 10.4 : 8.6) : lv === 4 && alt ? 4 : 5;
  for (const x of xs) tank(x, w, x === 0 && lv === 4 ? -30 : -25, alt ? m.dark : m.main);
  if (lv === 3 && alt) { c.drawRect(rect(-10, -10, 20, 7), fill('#B9B29A')); bolts(c, [[-8, -16], [8, -16], [-8, 6], [8, 6], [-8, 20], [8, 20]], 1.1); }
  if (lv === 5) { part(c, alt ? 'M-12 -14 H12 V-6 H-12 Z M-12 8 H12 V16 H-12 Z' : 'M-4 -20 H4 V22 H-4 Z', alt ? STEEL : m.dark, m, 3); lamp(c, 0, alt ? 1 : -12, 2.6, m); if (!alt) glowLine(c, 'M0 -4 V14', m, 1.4); }
  c.drawPath(shape('M-9 -30 H9'), line('#7C898B', 2.2));
};

const mask: Deep = (c, lv, alt) => {
  const m = worn, strap = () => { c.drawPath(shape('M-38 -8 C-28 -4 -20 -4 -11 -4'), line('#0C1113', 7.4)); c.drawPath(shape('M-38 -10.6 C-28 -6.6 -20 -6.6 -11 -6.6'), line(m.main, 1.6)); };
  const glass = (svg: string, a: string, b: string) => { c.drawPath(shape(svg), grad(-10, -12, 28, 14, [a, b])); c.drawPath(shape(svg), line('#05080A', 1.6)); c.drawPath(shape('M-3 6 L9 -11 L13 -11 L1 7 Z'), fill('#FFFFFF', 0.2)); };
  if (lv === 3 && !alt) { strap(); part(c, 'M-13 -10 C0 -15 20 -15 31 -10 L29 5 C22 9 18 11 14 8 C6 9 -4 10 -12 5 Z', m.dark, m, 4); glass('M-9 -7 C2 -11 18 -11 27 -7 L25 3 C18 6 14 7 11 4 C4 6 -3 6 -9 3 Z', '#7FB0C899', '#1A344488'); c.drawPath(shape('M-13 -10 C0 -15 20 -15 31 -10'), line(m.glow, 1, 0.8)); return; }
  if (lv === 3) { strap(); part(c, 'M-16 -22 L26 -24 L32 -14 L30 16 L20 28 L-6 26 L-16 14 Z', '#38444A', m, 7); c.drawPath(shape('M-8 -8 H27 V2 H-8 Z'), fill('#05080A')); c.drawRect(rect(-6, -6.4, 31, 6.8), grad(-6, 0, 26, 0, ['#2A5A4A', '#8FE0B0'])); c.drawPath(shape('M-10 12 H24 M-8 18 H20'), line('#05080A', 2)); bolts(c, [[-12, -18], [26, -18], [-12, 11], [26, 13]], 1.8); return; }
  if (lv === 4 && !alt) { strap(); part(c, 'M-14 -16 C0 -24 22 -23 32 -14 C35 4 31 26 22 40 C14 46 2 45 -5 39 C-13 26 -17 2 -14 -16 Z', m.dark, m, 6); glass('M-9 -12 C2 -18 20 -18 28 -11 C30 2 27 12 22 17 C12 21 2 20 -5 16 C-10 8 -11 -2 -9 -12 Z', '#A9B0E099', '#1E1C3888'); part(c, 'M4 22 H22 L20 37 H6 Z', m.main, m, 3); c.drawPath(shape('M7 26 H19 M7 30 H19 M8 34 H18'), line('#05080A', 1.8)); lamp(c, -9, 26, 2.6, m); return; }
  if (lv === 4) { part(c, 'M-34 -8 C-36 -44 -10 -56 8 -54 C30 -52 40 -30 37 -6 C36 16 32 34 24 46 H-22 C-31 30 -34 12 -34 -8 Z', '#474D50', m, 12); c.drawCircle(13, -2, 21, fill('#05080A')); c.drawCircle(13, -2, 18, grad(0, -16, 28, 16, ['#A9A0D0', '#1A1828'])); c.drawPath(shape('M13 -22 V18 M-7 -2 H33'), line('#05080A', 5)); c.drawPath(shape('M13 -22 V18 M-7 -2 H33'), line('#7C898B', 3)); bolts(c, [[-8, -22], [34, -20], [-9, 18], [31, 21], [13, -29], [12, 26]], 2.4); c.drawPath(shape('M-20 -40 L-26 30'), line(m.glow, 1.6, 0.6)); return; }
  if (lv === 5 && !alt) { strap(); part(c, 'M-18 -14 L-2 -19 L30 -17 L36 -8 L32 7 L18 12 L-4 11 L-18 4 Z', m.dark, m, 5); glass('M-11 -9 L0 -13 L27 -12 L31 -6 L28 3 L16 7 L-3 6 L-11 1 Z', '#F0C860AA', '#4A3A1488'); glowLine(c, 'M-4 -5 H7 M-4 -1 H3 M16 -8 L24 -8 V-1', m, 1.2); part(c, 'M-24 -15 H-14 V7 H-24 Z', m.main, m, 3); lamp(c, -19, -4, 2.8, m); return; }
  if (lv === 5) { strap(); part(c, 'M-20 -18 L6 -26 L34 -18 L40 -4 L28 8 L18 20 L4 14 L-18 8 Z', m.main, m, 6); for (const [x, y, r] of [[4, -6, 7], [22, -7, 6], [14, 5, 4]] as const) { c.drawCircle(x, y, r + 2, fill('#05080A')); lamp(c, x, y, r * 0.75, m); } c.drawPath(shape('M-18 -16 L4 -24 L33 -17'), line(m.light, 1.6, 0.8)); return; }
  // Level 6: helmets that hide the whole head
  part(c, 'M-36 -10 C-36 -48 -8 -62 12 -56 C32 -50 42 -30 40 -8 L34 22 L20 46 H-20 L-33 24 Z', m.dark, m, 13); part(c, 'M10 -56 C-10 -74 -34 -72 -56 -58 C-36 -56 -20 -48 -8 -36 Z M-22 -40 C-40 -44 -56 -36 -66 -22 C-50 -26 -40 -22 -30 -14 Z', m.main, m, 5); part(c, 'M-8 14 L30 12 L20 42 H-4 Z', m.main, m, 6); c.drawPath(shape('M0 20 L4 38 M8 19 L9 40 M16 19 L14 39 M24 17 L19 36'), line('#05080A', 2.6));
  if (alt) { c.drawCircle(12, -9, 17, fill('#05080A')); lamp(c, 12, -9, 11, m); c.drawOval(rect(9, -19, 6, 20), fill('#1C0806')); } else { c.drawPath(shape('M-12 -16 L34 -20 L36 -6 L22 2 L10 -4 L-6 2 L-14 -6 Z'), fill('#05080A')); glowLine(c, 'M-7 -11 L6 -9 M20 -11 L32 -14', m, 5); }
};

const fins: Deep = (c, lv, alt) => {
  const m = worn, shoe = () => { part(c, 'M-9 -10 C-2 -13 6 -12 9 -8 C17 -6 24 -5 25 -1 L24 9 H-9 C-11 3 -11 -4 -9 -10 Z', m.dark, m, 4); bolts(c, [[-5, -5], [4, -6], [17, 0]], 1.2); };
  const blade = (svg: string, hex = m.main) => part(c, svg, hex, m, 5);
  if (lv === 3) { blade(alt ? 'M8 -5 C28 -12 44 -16 66 -18 C60 -8 62 0 70 9 C46 6 28 9 8 9 Z' : 'M8 -6 C24 -8 40 -11 58 -14 L64 -9 L66 3 L60 11 C42 10 24 10 8 9 Z', alt ? '#4A565A' : m.main); c.drawPath(shape('M14 -2 L60 -9 M14 3 L62 1 M14 7 L60 7'), line('#0B1215', 1.6)); }
  if (lv === 4) { blade('M8 -5 C26 -9 46 -13 72 -17 L74 -8 L20 1 Z'); blade('M8 9 C28 10 48 10 74 9 L72 0 L20 2 Z', alt ? m.dark : m.main); if (alt) glowLine(c, 'M22 -4 L70 -11 M22 5 L70 5', m, 1.2); else c.drawPath(shape('M16 -3 L68 -12 M16 6 L68 5'), line('#0B1215', 1.4)); }
  if (lv === 5) { blade(alt ? 'M8 -5 C30 -10 54 -15 80 -19 L70 -9 L78 -6 L66 -1 L74 3 L60 5 C40 8 24 9 8 9 Z' : 'M8 -4 C30 -8 54 -13 80 -17 L80 -2 C56 5 30 9 8 9 Z', alt ? m.dark : '#22262A'); glowLine(c, 'M16 1 C38 -1 58 -5 76 -10', m, 1.4); if (!alt) for (let i = 0; i < 8; i++) c.drawPath(shape(`M${22 + i * 7} ${-5 - i * 1.1} L${28 + i * 7} ${6 - i * 1.2}`), line('#5A6268', 0.8, 0.7)); }
  if (lv === 6) { // jets
    if (alt) { part(c, 'M6 -14 H34 L40 -9 V8 L34 12 H6 Z', m.main, m, 6); c.drawCircle(38, -1, 9, fill('#05080A')); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * 60, 38, -1); c.drawPath(shape('M38 -1 L36 -9 L41 -8 Z'), fill(m.glow)); c.restore(); } c.drawCircle(38, -1, 2.4, fill(m.light)); }
    else { part(c, 'M4 -13 L36 -15 L42 -8 L40 0 H4 Z', m.main, m, 5); part(c, 'M4 2 H40 L42 8 L36 12 L4 11 Z', m.main, m, 4, 7); }
    c.drawPath(shape('M42 -10 L80 -4 L42 1 Z M42 3 L72 7 L42 10 Z'), grad(42, 0, 80, 0, [m.glow, `${m.glow}00`])); lamp(c, 14, -5, 2.6, m);
  }
  shoe();
};

const light: Deep = (c, lv, alt) => {
  const m = worn, warm = ['#FFF9E2', '#F6F0D8', '#FFF0C0', '#FFE2B0'][lv - 3];
  const bulb = (x: number, y: number, r: number) => { c.drawCircle(x, y, r * 2.2, radial(x, y, r * 2.2, [`${m.glow}AA`, `${m.glow}00`])); c.drawCircle(x, y, r * 1.3, fill('#05080A')); c.drawCircle(x, y, r * 1.12, fill('#8D9A9B')); c.drawCircle(x, y, r, radial(x, y, r, ['#FFFFFF', warm, m.glow])); };
  if (alt) { // worn on the chest
    if (lv === 3) { part(c, 'M-11 -7 H7 L10 -4 V6 L7 9 H-11 Z', m.main, m, 3); bulb(3, 1, 5); }
    if (lv === 4) { part(c, 'M-11 -11 H11 V11 H-11 Z', m.dark, m, 4); bulb(0, 0, 8); c.drawPath(shape('M-9 -4 H9 M-9 1 H9 M-9 6 H9'), line('#05080A', 1.2)); }
    if (lv === 5) { part(c, 'M-9 -11 L9 -11 L12 0 L9 11 H-9 L-12 0 Z', m.main, m, 4); c.drawCircle(0, 0, 8.6, fill('#05080A')); glowLine(c, 'M-6 -4 L-1 1 L-3 4 L6 -3 M-5 4 L1 -2 L5 4', m, 1.5); }
    if (lv === 6) { bulb(0, 0, 8.4); c.drawPath(shape('M-11 -11 L11 11 M11 -11 L-11 11 M0 -13 V13 M-13 0 H13'), line(m.dark, 2.8)); c.drawCircle(0, 0, 12, line(m.main, 3)); }
    return;
  }
  const wide = [40, 40, 34, 36][lv - 3];
  c.drawPath(shape(`M-7 20 L${-wide + 4} 112 H${wide - 4} L7 20 Z`), grad(0, 18, 0, 110, [`${warm}90`, `${warm}00`]));
  if (lv === 3) { part(c, 'M-4.4 -9 H4.4 V8 L8 13 V21 H-8 V13 L-4.4 8 Z', m.main, m, 4); c.drawOval(rect(-7, 18.6, 14, 4.4), fill(warm)); }
  if (lv === 4) { part(c, 'M-7 -12 H7 V6 H-7 Z', m.dark, m, 4); part(c, 'M-5 6 H5 L10 14 V22 H-10 L-10 14 Z', m.main, m, 4); c.drawOval(rect(-9, 19.6, 18, 4.6), fill(warm)); lamp(c, 0, -4, 1.9, m); }
  if (lv === 5) { part(c, 'M-3.4 -8 H3.4 V8 H-3.4 Z', m.dark, m, 3); for (const x of [-10, 10]) { part(c, `M${x - 6} 6 H${x + 6} L${x + 7.4} 21 H${x - 7.4} Z`, m.main, m, 4); c.drawOval(rect(x - 6.6, 18.6, 13.2, 4.6), fill(warm)); } part(c, 'M-12 5 H12 V9 H-12 Z', STEEL, m, 2); }
  if (lv === 6) { part(c, 'M-3.6 -10 H3.6 V6 H-3.6 Z', m.dark, m, 3); bulb(0, 17, 9.6); part(c, 'M-13 9 L-9 5 H9 L13 9 L10 12 H-10 Z', m.main, m, 3); c.drawPath(shape('M-11 12 C-14 20 -8 28 0 28 C8 28 14 20 11 12'), line(m.main, 2.6)); }
};

const weapon: Deep = (c, lv, alt) => {
  const m = worn, shaft = (y0: number, y1: number, w = 4) => { c.drawPath(shape(`M0 ${y0} V${y1}`), line('#0B1012', w + 1.6)); c.drawPath(shape(`M0 ${y0} V${y1}`), line(m.main, w)); c.drawPath(shape(`M-0.9 ${y0 - 2} V${y1 + 2}`), line(m.light, 0.8, 0.7)); };
  const grip = () => { c.drawPath(shape('M0 -6 V9'), line('#1A1310', 5.6)); c.drawPath(shape('M-2.6 -4 L2.6 -2 M-2.6 0 L2.6 2 M-2.6 4 L2.6 6'), line('#7A6048', 1)); };
  const tip = (y: number, k = 1) => part(c, `M0 ${y - 20 * k} L${5 * k} ${y} L${2 * k} ${y - 2} V${y + 8} H${-2 * k} V${y - 2} L${-5 * k} ${y} Z`, '#A9B6B8', m, 2.4);
  if (lv < 5) { // guns: long barrel, handle, a loaded spear
    const fat = lv === 4 ? (alt ? 7 : 4.6) : alt ? 4.4 : 3;
    tip(-78, alt ? 1.3 : 1); shaft(-80, -30, 2.2);
    part(c, `M${-fat} -62 H${fat} V24 L${fat + 1} 34 H${-fat - 1} L${-fat} 24 Z`, alt ? m.dark : m.main, m, 4);
    if (lv === 3) { c.drawPath(shape(alt ? 'M-5 -40 H5 M-5 -20 H5' : 'M-3 -60 L-9 -22 M3 -60 L9 -22 M-9 -22 H9'), line(alt ? '#A98A50' : '#8E2A22', alt ? 3 : 2.4)); } else { part(c, `M${fat} -44 H${fat + 7} V-8 H${fat} Z`, m.main, m, 3, 8); lamp(c, fat + 3.4, -36, 1.9, m); if (alt) c.drawPath(shape('M-7 -52 H7 M-7 -34 H7 M-7 -14 H7'), line(STEEL, 3.4)); }
    part(c, `M${fat - 1} 0 L13 4 L12 16 L7 15 L6 8 H${fat - 1} Z`, '#2B211B', m, 2.4); grip(); return;
  }
  if (lv === 5 && !alt) { shaft(62, -66, 4.4); part(c, 'M-7 -58 H7 L5 -48 H-5 Z', m.dark, m, 3); part(c, 'M-7 -58 C-12 -74 -9 -88 -3 -98 L-2 -76 Z M7 -58 C12 -74 9 -88 3 -98 L2 -76 Z', m.main, m, 3); glowLine(c, 'M-5 -90 L3 -84 L-4 -78 L4 -72 L-3 -66 L3 -60', m, 1.6); lamp(c, 0, -53, 2.6, m); grip(); return; }
  if (lv === 5) { shaft(62, -52, 4.2); part(c, 'M-3 -50 C-6 -70 0 -92 18 -100 C13 -84 21 -66 14 -50 L4 -42 L-3 -44 Z', m.main, m, 4); glowLine(c, 'M15 -96 C10 -82 17 -66 11 -52', m, 1.4); part(c, 'M-3 -52 L-12 -60 L-9 -46 Z', m.dark, m, 2); grip(); return; }
  if (!alt) { shaft(66, -56, 5.4); part(c, 'M0 -101 L8 -80 L5 -80 L13 -58 L5 -62 L4 -48 H-4 L-5 -62 L-13 -58 L-5 -80 L-8 -80 Z', m.main, m, 4); glowLine(c, 'M0 -92 V-54', m, 1.8); part(c, 'M-6 -46 H6 L4 -36 H-4 Z', m.dark, m, 3); c.drawPath(shape('M0 66 C-6 62 -8 54 -4 48'), line('#8D9A9B', 1.8)); grip(); return; }
  shaft(50, -40, 5.4); part(c, 'M-2 -36 C-14 -48 -14 -80 4 -101 C2 -84 10 -74 20 -72 C14 -58 16 -44 6 -34 Z', m.main, m, 5); part(c, 'M-4 48 L-11 66 L0 58 L11 66 L4 48 Z', m.dark, m, 3); glowLine(c, 'M2 -90 C-5 -74 -5 -56 1 -42 M6 -66 L14 -68 M5 -56 L13 -56', m, 1.6); grip();
};

const buoyancy: Deep = (c, lv, alt) => {
  const m = worn, cloth = lv === 3 && !alt ? '#2B3E4A' : m.dark;
  const straps = () => { c.drawPath(shape('M-14 -46 C-17 -34 -16 -16 -13 0 M13 -46 C18 -34 17 -16 13 0'), line('#0B1012', 6)); c.drawPath(shape('M-14.8 -46 C-17.8 -34 -16.8 -16 -13.8 0 M12.2 -46 C17.2 -34 16.2 -16 12.2 0'), line(m.main, 2)); };
  const half = (w: number) => { part(c, `M${-20 - w} -30 C${-21 - w} -41 -16 -48 -9 -48 C-6 -40 -5 -28 -5 -16 L-5 1 C-9 4 -14 3 ${-16 - w} -2 C${-18 - w} -10 ${-20 - w} -20 ${-20 - w} -30 Z`, cloth, m, 5); part(c, `M10 -48 C17 -47 ${22 + w} -40 ${21 + w} -28 C20 -16 18 -8 ${16 + w} -1 C14 4 10 4 7 1 L7 -18 C8 -30 9 -40 10 -48 Z`, cloth, m, 5, 8); };
  const buckle = (y: number) => { c.drawPath(shape(`M-6 ${y} H8`), line('#0B1012', 4)); c.drawRRect(round(-1.4, y - 2.8, 5.6, 5.6, 0.8), fill('#A9B6B8')); };
  if (lv === 3) { half(0); if (alt) { for (const x of [-19, 9]) { part(c, `M${x} -34 H${x + 11} V-6 H${x} Z`, '#5A4630', m, 4); c.drawPath(shape(`M${x} -28 H${x + 11} M${x} -12 H${x + 11}`), line('#8D9A9B', 2)); } } buckle(-22); buckle(-6); return; }
  if (lv === 4) { straps(); if (alt) { const f = 'M-17 -40 L18 -42 L16 -6 L-15 -4 Z M0 -41 V-5'; c.drawPath(shape(f), line('#05080A', 6)); c.drawPath(shape(f), line(m.main, 3.8)); bolts(c, [[-17, -40], [18, -42], [16, -6], [-15, -4], [0, -23]], 1.8); } else { part(c, 'M-22 -36 C-26 -22 -23 -8 -17 0 L-13 -4 C-17 -14 -17 -26 -15 -38 Z M20 -38 C26 -24 24 -8 18 0 L13 -4 C17 -14 18 -26 16 -38 Z', m.main, m, 4); } buckle(-24); buckle(-9); lamp(c, -10, -34, 1.9, m); return; }
  straps();
  if (lv === 5) { part(c, 'M-10 -40 L10 -42 L13 -22 L8 -4 H-7 L-12 -20 Z', m.main, m, 5); if (alt) part(c, 'M-24 -40 C-30 -24 -27 -6 -17 4 L-14 -8 C-19 -18 -18 -30 -15 -42 Z M22 -42 C28 -26 26 -8 17 4 L14 -8 C18 -20 18 -30 16 -44 Z', m.dark, m, 5); glowLine(c, 'M-6 -30 H7 M-5 -14 H6', m, 1.3); bolts(c, [[-8, -37], [8, -38], [-5, -7], [6, -7]], 1.3); return; }
  part(c, 'M-15 -44 L15 -46 L19 -28 L12 -4 H-11 L-18 -26 Z', m.main, m, 6); c.drawPath(shape('M-15 -30 L-2 -24 M17 -31 L4 -24 M-12 -14 L-2 -14 M14 -14 L4 -14'), line('#05080A', 2)); lamp(c, 1, -25, alt ? 3.4 : 5, m);
  if (alt) for (const x of [-20, 21]) { part(c, `M${x - 5} -20 H${x + 5} L${x + 6} -4 H${x - 6} Z`, m.dark, m, 4); c.drawPath(shape(`M${x - 4} -3 L${x} 14 L${x + 4} -3 Z`), grad(0, -3, 0, 14, [m.glow, `${m.glow}00`])); }
};

const bag: Deep = (c, lv, alt) => {
  const m = worn;
  if (lv === 3 && !alt) { part(c, 'M-12 -8 C-17 6 -15 20 -5 29 H5 C15 20 17 6 12 -8 C6 -14 -6 -14 -12 -8 Z', '#8E5A2A', m, 6); c.drawPath(shape('M-13 -6 C-4 -2 4 -2 13 -6 M-4 -12 V29 M4 -12 V29'), line('#1A1008', 1.6)); c.drawPath(shape('M-9 -8 C-6 -15 6 -15 9 -8'), line('#7C898B', 2.2)); return; }
  if (lv === 3) { part(c, 'M-13 -10 H13 V-4 H-13 Z M-13 21 H13 V27 H-13 Z', m.main, m, 3); c.drawPath(shape('M-11 -4 H11 V21 H-11 Z'), fill('#0B1216', 0.8)); for (let i = 0; i < 6; i++) c.drawPath(shape(`M-11 ${-3 + i * 4.4} C-4 ${1 + i * 4.4} 4 ${1 + i * 4.4} 11 ${-3 + i * 4.4}`), line(i % 2 ? '#A9987C' : '#6E624A', 2.6)); return; }
  if (lv === 4) { part(c, 'M-15 -8 H15 V27 H-15 Z', alt ? '#4A3626' : m.main, m, 5); c.drawPath(shape(alt ? 'M-15 4 H15 M-8 -8 V27 M8 -8 V27' : 'M-15 2 H15 M-15 14 H15'), line('#07090C', 2.4)); for (const [x, y] of [[-13, -6], [13, -6], [-13, 25], [13, 25]] as const) part(c, `M${x - 3.4} ${y - 3.4} H${x + 3.4} V${y + 3.4} H${x - 3.4} Z`, alt ? '#8A6B36' : STEEL, m, 2); if (alt) { part(c, 'M-4 0 H4 V9 H-4 Z', '#A98A50', m, 2); } else lamp(c, 0, 8, 2.2, m); return; }
  if (lv === 5) { if (alt) { part(c, 'M-15 -11 H15 V-4 H-15 Z M-15 22 H15 V28 H-15 Z', m.main, m, 3); const bars = 'M-13 -4 V22 M-6.5 -4 V22 M0 -4 V22 M6.5 -4 V22 M13 -4 V22 M-13 9 H13'; c.drawPath(shape('M-13 -4 H13 V22 H-13 Z'), fill('#0A0A06', 0.8)); c.drawPath(shape(bars), line('#07090C', 3.8)); c.drawPath(shape(bars), line(m.main, 2.2)); } else { part(c, 'M-16 -2 L14 -8 L16 20 L-14 26 Z', m.dark, m, 5); part(c, 'M-12 0 L11 -4 L12 9 L-11 13 Z', m.main, m, 3); c.drawPath(shape('M-16 29 C-6 31 10 26 16 22'), line('#A9B6B8', 3)); lamp(c, 8, 16, 2, m); } return; }
  part(c, alt ? 'M-16 -8 L-11 -13 H11 L16 -8 V24 L11 29 H-11 L-16 24 Z' : 'M-14 -2 L-7 -12 H7 L14 -2 V14 L7 25 H-7 L-14 14 Z', m.main, m, 6); if (alt) { c.drawCircle(0, 8, 9.6, fill('#07090C')); c.drawCircle(0, 8, 8, line('#8D9A9B', 2)); c.drawPath(shape('M0 1 V15 M-7 8 H7'), line('#8D9A9B', 2)); lamp(c, 0, 8, 2.6, m); } else { part(c, 'M-17 2 L-12 -2 V14 L-17 10 Z M17 2 L12 -2 V14 L17 10 Z', m.dark, m, 3); lamp(c, 0, 4, 4.6, m); c.drawPath(shape('M-5 25 L0 30 L5 25 Z'), fill(m.glow, 0.8)); }
};

const HAND = 'M-5 -5 C-2 -6.4 3 -6.4 5 -4.6 C6.6 1 6.4 7 5 11 C4 15 0.6 16.4 -1.6 14.6 C-3 12.4 -3 9.6 -3.4 7.4 C-6 8.4 -7.6 6.4 -6.8 3.4 C-6.4 0 -6 -3 -5 -5 Z';
const gloves: Deep = (c, lv, alt) => {
  const m = worn; part(c, HAND, lv === 3 && !alt ? '#6A6234' : m.dark, m, 3.6);
  if (lv === 3 && alt) c.drawPath(shape('M-4 -2 l2 3 l2 -3 l2 3 l2 -3 M-4 3 l2 3 l2 -3 l2 3 l2 -3 M-2 8 l2 3 l2 -3 l2 3'), line('#A9C4D0', 0.9, 0.8));
  if (lv === 3 && !alt) c.drawPath(shape('M-5 -2 L5 6 M-5 3 L4 11 M5 -4 L-5 5 M5 2 L-3 10'), line('#1E1C0C', 0.7, 0.8));
  if (lv > 3) for (const y of alt || lv > 4 ? [-2, 2.6, 7] : [0]) part(c, `M-5.8 ${y} L6.2 ${y - 0.8} L5.8 ${y + 4.4} L-4.4 ${y + 4.6} Z`, m.main, m, 2.4, y + 5);
  part(c, lv > 4 ? 'M-9 -14 L9 -14 L7 -1 H-7 Z' : 'M-7 -12 H7 L6 -3 H-6 Z', lv === 3 ? '#38444A' : m.main, m, 3); bolts(c, [[-4.6, -9], [4.6, -9]], 1);
  if (lv === 5) part(c, alt ? 'M-9 -14 L-12 -8 L-7 -6 Z M9 -14 L12 -8 L7 -6 Z' : 'M-2 -11 L0 -14 L2 -11 L0 -5 Z', m.light, m, 1.6);
  if (lv === 6) { if (!alt) for (const x of [-1.6, 1.6, 4.4]) part(c, `M${x - 1.3} 11 L${x} 17.6 L${x + 1.3} 10 Z`, '#E8DEC4', m, 1); glowLine(c, alt ? 'M-4 -1 H4 M-4 3.6 H4 M-4 8 H3' : 'M-4 -9 H4 M-3 4 H4', m, 1); }
};

const computer: Deep = (c, lv, alt) => {
  const m = worn;
  if (alt) { c.drawRRect(round(-7.4, -2.8, 14.8, 5.6, 1), fill('#101619')); part(c, lv % 2 ? 'M-6 -4 L-4 -6 H4 L6 -4 V4 L4 6 H-4 L-6 4 Z' : 'M0 -6.4 L6 -2 L4 5 H-4 L-6 -2 Z', m.main, m, 2.4); c.drawCircle(0, 0, 3.6, fill('#05080A')); glowLine(c, ['M-2 0 H2 M0 -2 V2', 'M-2.4 0 A2.4 2.4 0 0 1 2.4 0 M0 0 L1.6 -1.6', 'M-2 1.4 L0 -2 L2 1.4 Z', 'M0 -2.4 V2.4 M-2.2 -1 L2.2 1 M2.2 -1 L-2.2 1'][lv - 3], m, 0.8); return; }
  part(c, lv > 4 ? 'M-8 -9 L-4 -12 H4 L8 -9 V8 L5 12 H-5 L-8 8 Z' : 'M-7 -10 H7 L8 -7 V8 L5 11 H-5 L-8 8 V-7 Z', m.dark, m, 3); c.drawRRect(round(-5.4, -7.6, 10.8, 13, 0.8), fill('#05090B')); glowLine(c, ['M-3 -4 H2 M-3 -1 H3 M-3 2 H0', 'M-4 3 A4.4 4.4 0 0 1 4 3 M-2 3 A2.2 2.2 0 0 1 2 3 M0 3 L3 -3', 'M-3.6 -4.6 L0 -1 L3.6 -4.6 M-3.6 2.6 L0 -1 L3.6 2.6', 'M-3.6 -1 C-2 -5 2 -5 3.6 -1 C2 3 -2 3 -3.6 -1 M0 -2.4 V0.4'][lv - 3], m, 1); c.drawCircle(0, 8.4, 1, fill(m.glow));
};

const PIECES: Record<Exclude<Slot, 'suit'>, Deep> = { breathing, mask, fins, light, weapon, buoyancy, bag, gloves, computer };
export const DEEP = Object.fromEntries(Object.entries(PIECES).map(([slot, draw]) => [slot, (c, lv, alt) => { worn = METAL[lv - 3]; draw(c, shapeOf(lv), !!alt !== swapped(slot as Slot, lv)); }] as [string, Deep])) as typeof PIECES;
/** Middle and size of each picture in the shop, first and second item. */
export const DEEP_AT: Record<Exclude<Slot, 'suit'>, [[number, number, number], [number, number, number]]> = {
  breathing: [[0, -2, 1.35], [0, -2, 1.35]], mask: [[2, 6, 0.86], [2, 0, 0.8]], fins: [[34, -3, 0.98], [34, -4, 0.96]], light: [[0, 42, 0.76], [0, 0, 3.1]],
  weapon: [[0, -20, 0.6], [3, -22, 0.62]], buoyancy: [[0, -22, 1.55], [0, -20, 1.45]], bag: [[0, 8, 2], [0, 8, 1.95]], gloves: [[0, 1, 2.6], [0, 1, 2.6]], computer: [[0, 0, 3.4], [0, 0, 5]],
};

/** What makes the body armor of suits 3 to 9 different from each other: drawn over the chest plates. */
export function suitChest(c: SkCanvas, level: number) {
  const m = METAL[level - 3], lv = shapeOf(level);
  if (level === 9) glowLine(c, 'M-12 -8 L0 -14 L13 -8', m, 1.6);
  if (lv === 3) { c.drawPath(shape('M-17 -32 C-6 -28 10 -28 19 -32'), line(m.glow, 1.4, 0.7)); return; }
  if (lv === 4) { part(c, 'M-10 -47 C-4 -42 7 -42 12 -47 L14 -41 C6 -36 -6 -36 -13 -41 Z', m.main, m, 3); lamp(c, 9, -30, 2.2, m); return; }
  part(c, 'M-15 -50 C-6 -44 8 -44 16 -50 L19 -41 C8 -34 -8 -34 -18 -41 Z', lv === 6 ? m.dark : m.main, m, 4);
  if (lv === 5) { c.drawCircle(3, -26, 8, fill('#05080A')); c.drawCircle(3, -26, 6.4, line(m.main, 2.4)); lamp(c, 3, -26, 3, m); } else { lamp(c, 2, -26, 4.6, m); glowLine(c, 'M-14 -34 L-3 -29 M17 -35 L8 -29 M-10 -18 L-2 -22 M12 -18 L7 -22', m, 1.5); }
}
/** Shoulders of the two heaviest suits. */
export function suitShoulder(c: SkCanvas, level: number) {
  const m = METAL[level - 3], lv = shapeOf(level);
  if (lv < 5) return;
  part(c, 'M-12 -4 C-14 -14 -6 -16 0 -16 C7 -16 14 -13 12 -3 C8 4 -8 4 -12 -4 Z', m.main, m, 5);
  if (lv === 6) { part(c, 'M-9 -11 L-14 -16 L-5 -15 Z M0 -15 L4 -16 L8 -13 Z', m.light, m, 2); glowLine(c, 'M-8 -4 C-3 0 4 0 9 -4', m, 1.3); } else bolts(c, [[-7, -9], [0, -11], [7, -9]], 1.2);
}
