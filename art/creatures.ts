// All creatures and friendly animals. Each is drawn once, looking to the right with its middle at (0, 0),
// with a closed and an attacking face. While playing, the picture is bent in slices, so bodies and arms swim.
import type { SkCanvas } from '@shopify/react-native-skia';
import type { Foe } from '../game/foes.ts';
import { FOE, FRIENDS } from '../data/foes.ts';
import { ZONES } from '../data/zones.ts';
import { fill, grad, line, radial, rect, shape, soft, solid, stain, tint, wear } from './pen.ts';
import type { Atlas, Box, Ctx, Sprite } from './sprites';

type Draw = (c: SkCanvas, open: boolean) => void;
interface Art {
  box: Box; draw: Draw; scale?: number;
  bend?: { along: 'x' | 'y'; from: number; to: number; by: number; speed: number }; // `from` stays still, `to` swings most
  lights?: [x: number, y: number, r: number, color: string][]; // seen even in the dark
}

const eye = (c: SkCanvas, x: number, y: number, r: number, color: string) => { c.drawCircle(x, y, r * 1.5, fill('#04070A')); c.drawCircle(x, y, r, fill(color)); c.drawOval(rect(x - r * 0.25, y - r * 0.9, r * 0.5, r * 1.8), fill('#04070A')); c.drawCircle(x - r * 0.4, y - r * 0.45, r * 0.25, fill('#F2F4EC')); };
/** A row of teeth from (x0, y0) to (x1, y1), pointing by (dx, dy). */
function teeth(c: SkCanvas, x0: number, y0: number, x1: number, y1: number, n: number, dx: number, dy: number, color = '#DAD6C6') {
  let svg = '';
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, m = (a + b) / 2, k = i % 2 ? 0.7 : 1;
    svg += `M${x0 + (x1 - x0) * a} ${y0 + (y1 - y0) * a} L${x0 + (x1 - x0) * m + dx * k} ${y0 + (y1 - y0) * m + dy * k} L${x0 + (x1 - x0) * b} ${y0 + (y1 - y0) * b} Z `;
  }
  c.drawPath(shape(svg), fill(color));
}

interface Shark { hex: string; belly: string; light: string; eye?: string; stripes?: boolean; nose?: number; scars?: number; fat?: number }
const shark = ({ hex, belly, light, eye: iris = '#0A0C0D', stripes, nose = 0, scars = 0, fat = 1 }: Shark): Draw => (c, open) => {
  c.save(); c.scale(1, fat);
  solid(c, 'M-14 10 C-20 24 -34 32 -44 34 C-38 24 -36 16 -34 8 Z', hex, 6, { light, lit: 0.3 }); // far fin
  solid(c, 'M0 -20 C-2 -34 -14 -46 -26 -50 C-22 -38 -24 -26 -32 -16 Z', hex, 7, { light, lit: 0.7 });
  solid(c, 'M-58 -8 L-66 -18 L-68 -5 Z M-52 6 L-62 15 L-64 4 Z', hex, 3, { light });
  const jaw = open ? 'L52 1 L40 7 L50 17 C44 21 30 21 16 19' : 'C62 5 44 15 16 18';
  solid(c, `M${76 + nose} ${-4 - nose * 0.15} C${62 + nose * 0.4} -15 36 -24 6 -24 C-20 -24 -48 -12 -68 -5 L-98 -34 C-94 -18 -90 -8 -86 -1 C-90 8 -92 14 -94 22 L-68 4 C-42 14 -10 20 16 19 ${open ? '' : ''} ${open ? 'C30 21 44 21 50 17 L40 7 L56 1' : 'C44 16 62 8 70 1'} Z`, hex, 13, { light, lit: 0.8, inside: () => {
    c.drawPath(shape('M80 2 C50 4 20 6 -10 8 C-40 6 -60 4 -90 2 L-60 40 H80 Z'), soft(belly, 3, 0.85));
    if (stripes) c.drawPath(shape('M30 -30 L26 -4 M16 -30 L13 -2 M2 -30 L0 0 M-12 -30 L-14 2 M-26 -26 L-28 2 M-40 -22 L-42 2 M-54 -18 L-54 2'), soft('#0B1216', 1.2, 0.6, 4.5));
    c.drawPath(shape('M36 -8 C33 -2 33 4 36 9 M31 -9 C28 -2 28 5 31 10 M26 -10 C23 -2 23 5 26 11 M21 -10 C18 -2 18 6 21 12'), line('#070C0F', 1.5, 0.8));
    wear(c, [-90, -30, 170, 52], 60, light, 4, 0.16, 1.6); wear(c, [-60, -26, 130, 44], 24, '#05090B', 9, 0.35, 1.8);
    if (scars) { c.drawPath(shape('M44 -22 L30 6 M38 -24 L26 -2 M8 -26 L-16 4 M0 -26 L-20 -2 M-40 -16 L-52 4'), line('#D9C9BC', 2.2, 0.8)); c.drawPath(shape('M45 -21 L31 7 M9 -25 L-15 5'), line('#5A2622', 1, 0.8)); }
  } });
  if (open) { c.drawPath(shape('M58 0 L40 7 L50 17 C46 11 47 6 58 0 Z'), fill('#2A0D0E')); teeth(c, 58, -0.4, 40, 6, 7, 1, 6); teeth(c, 42, 8, 50, 16, 5, 5, -4); }
  else { c.drawPath(shape('M66 3 C58 7 50 8 41 7'), line('#05080A', 1.8)); teeth(c, 63, 4.4, 44, 7.6, 7, 0.4, 2.6); }
  solid(c, 'M20 12 C16 28 0 42 -16 46 C-8 34 -6 24 -4 12 Z', hex, 7, { light, lit: 0.6 });
  c.restore();
  if (scars) { c.drawOval(rect(43, -11.6, 7, 5), fill('#C9CDC8')); c.drawPath(shape('M50 -19 L42 1'), line('#D9C9BC', 1.8, 0.9)); } else eye(c, 47, -8 * fat, 2.6, iris);
};

interface Eel { hex: string; light: string; belly: string; spots?: string; eye: string; fin?: string }
const eel = ({ hex, light, belly, spots, eye: iris, fin }: Eel): Draw => (c, open) => {
  if (fin) solid(c, 'M30 -13 C10 -28 -30 -26 -70 -18 C-96 -12 -116 -6 -130 0 C-100 -4 -40 -6 30 -8 Z', fin, 5, { light, lit: 0.5 });
  solid(c, open ? 'M56 -14 L70 -10 L46 -1 L62 11 C52 17 38 16 24 14 C-10 12 -60 12 -130 1 C-70 -14 -10 -12 20 -14 C32 -20 46 -20 56 -14 Z' : 'M70 -5 C64 -15 46 -19 30 -15 C-10 -10 -60 -14 -130 1 C-60 13 -10 12 24 14 C44 16 62 11 70 2 Z', hex, 10, { light, lit: 0.75, inside: () => {
    c.drawPath(shape('M80 8 C30 6 -40 6 -130 4 V30 H80 Z'), soft(belly, 3, 0.7));
    if (spots) stain(c, Array.from({ length: 26 }, (_, i) => [58 - i * 7, -8 + ((i * 7) % 11), 1.6 + (i % 3)] as const), spots, 0.75);
    c.drawPath(shape('M24 -8 C21 -2 21 4 24 9'), line('#05080A', 2, 0.7));
  } });
  if (open) { c.drawPath(shape('M68 -9 L46 -1 L60 10 C54 4 56 -3 68 -9 Z'), fill('#2A0D0E')); teeth(c, 68, -9, 48, -2, 6, 1, 6); teeth(c, 48, 1, 61, 10, 5, 3, -5); }
  else { c.drawPath(shape('M69 1 C60 4 50 4 40 3'), line('#05080A', 1.8)); teeth(c, 66, 2, 48, 4, 5, 0, 3); }
  eye(c, 50, -9, 2.6, iris);
};

/** Arms toward the diver on the right, body behind. */
const squid = (hex: string, light: string, iris: string, spots: string, armor = false): Draw => (c, open) => {
  const spread = open ? 1.7 : 0.8;
  for (let i = 0; i < 8; i++) {
    const a = (i - 3.5) * 5 * spread, long = i === 2 || i === 5 ? 100 : 68 + ((i * 13) % 14);
    const svg = `M14 ${(i - 3.5) * 3.4} C${30} ${a * 1.3} ${long * 0.7} ${a * 1.7 + (i % 2 ? 8 : -8)} ${long} ${a * 0.8 + (i % 2 ? -6 : 7)}`;
    c.drawPath(shape(svg), line('#05080B', i === 2 || i === 5 ? 5 : 7.6)); c.drawPath(shape(svg), line(i % 2 ? hex : light, i === 2 || i === 5 ? 3 : 5.2, i % 2 ? 1 : 0.55)); c.drawPath(shape(svg), line(hex, i === 2 || i === 5 ? 2 : 3.8, 0.9));
    if (i === 2 || i === 5) solid(c, `M${long - 6} ${a * 0.8 + (i % 2 ? -8 : 4)} l16 -4 l6 6 l-14 7 Z`, hex, 3, { light });
  }
  solid(c, 'M-62 -8 L-96 -34 C-92 -12 -92 12 -96 34 L-62 8 Z', hex, 7, { light, lit: 0.6 });
  solid(c, 'M-100 0 C-80 -18 -40 -27 -8 -20 C8 -19 20 -14 24 -4 C26 8 18 17 2 19 C-40 27 -80 18 -100 0 Z', hex, 13, { light, lit: 0.7, inside: () => {
    stain(c, Array.from({ length: 22 }, (_, i) => [-84 + i * 4.4, ((i * 17) % 34) - 17, 2 + (i % 4)] as const), spots, 0.6);
    c.drawPath(shape('M-8 -24 C-3 -10 -3 10 -8 24'), line('#05080A', 2.4, 0.6));
    if (armor) { c.drawPath(shape('M-20 -26 C-14 -10 -14 10 -20 26 M-38 -28 C-32 -10 -32 10 -38 28 M-56 -26 C-50 -10 -50 10 -56 26 M-74 -20 C-69 -8 -69 8 -74 20'), line('#0B0608', 3, 0.7)); wear(c, [-96, -24, 100, 48], 60, '#E3B9A8', 3, 0.35, 2); }
  } });
  if (open) { solid(c, 'M20 -9 L36 -2 L21 1 Z M20 10 L34 4 L21 1 Z', '#1C1614', 3, { light: '#D8C7A8', lit: 0.9 }); }
  eye(c, 9, -8, 5, iris);
};

const crab = (hex: string, light: string, king: boolean): Draw => (c, open) => {
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const svg = `M${s * 14} ${4 + i * 3} L${s * (30 + i * 3)} ${-6 + i * 8} L${s * (39 + i * 2)} ${18 + i * 2}`;
    c.drawPath(shape(svg), line('#05080A', 6)); c.drawPath(shape(svg), line(hex, 4)); c.drawPath(shape(svg), line(light, 0.9, 0.6));
  }
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 22, -4); c.rotate(s * (open ? -26 : 6), 0, 0); c.scale(s, 1);
    c.drawPath(shape('M0 0 L12 -10'), line('#05080A', 8)); c.drawPath(shape('M0 0 L12 -10'), line(hex, 5.6));
    solid(c, open ? 'M8 -10 C4 -26 14 -40 26 -42 L20 -28 L34 -34 C38 -22 28 -8 14 -6 Z' : 'M8 -10 C4 -26 16 -38 28 -38 L22 -26 L32 -26 C36 -18 28 -7 14 -6 Z', hex, 6, { light, lit: 0.9, inside: () => wear(c, [4, -42, 34, 38], 16, light, 3, 0.4, 1) });
    c.restore();
  }
  solid(c, king ? 'M-30 6 L-27 -8 L-20 -7 L-17 -18 L-9 -13 L-4 -25 L4 -14 L12 -23 L14 -12 L22 -15 L22 -5 L30 -6 L29 7 C20 21 -20 21 -30 6 Z' : 'M-27 5 L-25 -7 L-15 -14 L0 -12 L14 -15 L25 -7 L27 5 C18 18 -18 18 -27 5 Z', hex, 9, { light, lit: 0.85, inside: () => { stain(c, [[-14, 6, 7], [12, -2, 6], [2, 12, 6]], '#2A1610', 0.6); wear(c, [-30, -24, 60, 44], 40, light, 6, 0.35, 1.2); c.drawPath(shape('M-20 2 C-8 7 8 7 20 2'), line('#05080A', 1.6, 0.7)); } });
  if (king) for (const [x, y] of [[-20, 12], [0, 15], [19, 11]]) solid(c, `M${x - 3} ${y - 4} L${x} ${y + 9} L${x + 4} ${y - 3} Z`, '#8E8A78', 2, {});
  for (const x of [-8, 9]) { c.drawPath(shape(`M${x} -10 L${x * 1.15} -20`), line('#05080A', 3)); eye(c, x * 1.15, -21, 1.9, king ? '#E05A3A' : '#C9A24A'); }
};

const ART: Record<string, Art> = {
  jelly: { box: [-28, -30, 56, 84], bend: { along: 'y', from: 0, to: 50, by: 7, speed: 2.2 }, lights: [[0, -8, 34, '#8FB8C8']], draw: (c) => {
    for (let i = 0; i < 9; i++) { const x = -16 + i * 4, l = 24 + ((i * 11) % 22); c.drawPath(shape(`M${x} 2 C${x - 5} ${l * 0.4} ${x + 6} ${l * 0.7} ${x - 1} ${l + 4}`), line(i % 2 ? '#A9C4CC' : '#5E8490', i % 3 ? 1.1 : 2.6, 0.7)); }
    solid(c, 'M-22 4 C-25 -14 -14 -26 0 -26 C14 -26 25 -14 22 4 L16 0 L11 6 L5 1 L0 7 L-6 1 L-11 6 L-16 0 Z', '#4E7683', 8, { light: '#E3F2F4', lit: 0.9, dark: 0.5, inside: () => { c.drawOval(rect(-11, -17, 22, 15), soft('#BFE0E6', 3, 0.6)); c.drawPath(shape('M0 -26 V4 M-9 -24 C-13 -12 -13 -4 -12 4 M9 -24 C13 -12 13 -4 12 4'), line('#DCEFF2', 0.8, 0.5)); } });
  } },
  urchin: { box: [-34, -34, 68, 60], draw: (c) => {
    for (const pass of [0, 1]) for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2 + pass * 0.1, l = 23 + ((i * 7) % 9), y = Math.sin(a) * l; if (y > 20) continue; c.drawLine(Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * l, y, line(pass ? '#7C6F86' : '#05070A', pass ? 0.8 : 2.8)); }
    solid(c, 'M-15 3 C-16 -8 -8 -14 0 -14 C9 -14 16 -7 15 4 C13 13 -12 13 -15 3 Z', '#2A2433', 7, { light: '#B9AFC9', lit: 0.7 }); stain(c, [[4, 5, 4]], '#6E3D24', 0.6);
  } },
  crab: { box: [-62, -50, 124, 88], scale: 0.86, draw: crab('#6A3A28', '#E0A27E', false) },
  kingcrab: { box: [-62, -50, 124, 88], scale: 2.7, draw: crab('#7A2E22', '#F0B08C', true), lights: [[-9.2, -21, 7, '#E05A3A'], [10.4, -21, 7, '#E05A3A']] },
  lionfish: { box: [-52, -44, 96, 80], scale: 0.82, bend: { along: 'x', from: 0, to: -40, by: 5, speed: 5 }, draw: (c, open) => {
    for (let i = 0; i < 9; i++) { const x = 16 - i * 5, l = 26 + ((i * 5) % 9); c.drawPath(shape(`M${x} -8 Q${x - 6} ${-l * 0.7} ${x - (open ? 4 : 12)} ${-l - 10}`), line('#0A0706', 3)); c.drawPath(shape(`M${x} -8 Q${x - 6} ${-l * 0.7} ${x - (open ? 4 : 12)} ${-l - 10}`), line(i % 2 ? '#C9A08A' : '#7A2F22', 1.7)); }
    for (let i = 0; i < 6; i++) c.drawPath(shape(`M8 6 Q${-2 - i * 5} ${18} ${-4 - i * 7} ${30 - i * 3}`), line(i % 2 ? '#C9A08A' : '#7A2F22', 2.4, 0.9));
    solid(c, 'M36 0 C28 -14 8 -15 -8 -9 C-18 -7 -24 -4 -28 -3 L-46 -14 L-42 0 L-46 13 L-28 4 C-16 12 6 15 20 11 C28 9 34 5 36 0 Z', '#7A2F22', 8, { light: '#F0C9B0', lit: 0.7, inside: () => c.drawPath(shape('M24 -20 L20 20 M15 -20 L11 20 M6 -20 L2 20 M-3 -20 L-7 20 M-12 -20 L-16 20 M-21 -20 L-25 20 M-32 -20 L-36 20'), line('#D8C0AE', 2.4, 0.8)) });
    eye(c, 25, -4, 2.2, '#D8A24A'); c.drawPath(shape('M35 2 C32 4 29 4 26 4'), line('#05080A', 1.4));
  } },
  stingray: { box: [-96, -30, 144, 62], scale: 0.95, bend: { along: 'x', from: 20, to: -90, by: 9, speed: 3.4 }, draw: (c) => {
    c.drawPath(shape('M-30 2 C-50 6 -70 0 -92 6'), line('#05080A', 5)); c.drawPath(shape('M-30 2 C-50 6 -70 0 -92 6'), line('#5E6A5E', 3)); solid(c, 'M-62 2 L-74 -9 L-70 3 Z', '#D8D3C4', 2, {});
    solid(c, 'M42 3 C32 -8 18 -13 4 -14 C-6 -24 -22 -28 -34 -26 C-28 -16 -28 -6 -32 2 C-28 10 -24 20 -26 28 C-12 26 0 18 8 12 C22 12 34 9 42 3 Z', '#4E5A4C', 9, { light: '#C9D3B8', lit: 0.75, inside: () => { stain(c, [[-10, -10, 4], [6, -4, 4], [-14, 6, 5], [12, 5, 3], [-22, -16, 4], [-4, 14, 3]], '#8FB0AE', 0.5); wear(c, [-34, -26, 76, 54], 30, '#0A0F0C', 3, 0.4, 1.4); } });
    eye(c, 25, -4, 2.2, '#D8B45A');
  } },
  moray: { box: [-134, -26, 210, 48], scale: 0.62, bend: { along: 'x', from: 20, to: -130, by: 20, speed: 3 }, draw: eel({ hex: '#3F4A2C', light: '#B9C48A', belly: '#77754C', spots: '#1A2010', eye: '#E0C04A' }) },
  titanmoray: { box: [-134, -34, 210, 56], scale: 2.5, bend: { along: 'x', from: 10, to: -130, by: 22, speed: 2.4 }, lights: [[50, -9, 10, '#E8D04A']], draw: (c, o) => { eel({ hex: '#33452F', light: '#A9C48A', belly: '#6A6A44', spots: '#0E160C', eye: '#F0D04A', fin: '#243322' })(c, o); c.drawPath(shape('M34 -14 L22 6 M28 -14 L18 2 M-8 -11 L-22 7'), line('#C9B9A0', 1.6, 0.7)); } },
  barracuda: { box: [-76, -24, 146, 44], scale: 0.8, bend: { along: 'x', from: 0, to: -70, by: 9, speed: 7 }, draw: (c, open) => {
    solid(c, 'M-8 -8 L-18 -20 L-22 -7 Z M-34 -6 L-44 -16 L-46 -5 Z M-20 7 L-32 15 L-32 5 Z', '#33454C', 3, { light: '#C9DAD6' });
    solid(c, `M${open ? 64 : 68} ${open ? -6 : 0} C50 -9 30 -11 8 -10 C-20 -9 -40 -5 -52 -3 L-74 -20 L-66 0 L-74 17 L-52 4 C-34 8 -6 9 18 8 ${open ? 'C36 9 50 12 62 10 L40 1' : 'C40 8 56 5 68 2'} Z`, '#566C72', 7, { light: '#EAF3EF', lit: 0.95, inside: () => { c.drawPath(shape('M70 4 C30 4 -20 3 -60 2 V20 H70 Z'), soft('#B9C6C3', 2, 0.7)); c.drawPath(shape('M20 -12 L16 0 M8 -12 L4 1 M-4 -12 L-8 1 M-16 -11 L-20 1 M-28 -10 L-32 1'), line('#1B2A30', 2.4, 0.6)); } });
    if (open) { teeth(c, 63, -5, 42, 1, 7, 1, 5); teeth(c, 42, 2, 61, 9.6, 7, 2, -5); } else { c.drawPath(shape('M68 1.4 C56 4 46 4 36 3'), line('#05080A', 1.5)); teeth(c, 65, 2, 44, 3.6, 7, 0, 3); }
    eye(c, 37, -4, 2.6, '#E0C870');
  } },
  reefshark: { box: [-102, -54, 184, 104], scale: 0.62, bend: { along: 'x', from: 0, to: -96, by: 16, speed: 5 }, draw: shark({ hex: '#4A5A5E', belly: '#A9B3AE', light: '#D9E6E4' }) },
  bullshark: { box: [-102, -64, 184, 122], scale: 0.7, bend: { along: 'x', from: 0, to: -96, by: 15, speed: 4.4 }, draw: shark({ hex: '#4B4A44', belly: '#9A968A', light: '#D8D3C4', fat: 1.18, eye: '#C9A24A' }) },
  tigershark: { box: [-102, -60, 184, 116], scale: 0.82, bend: { along: 'x', from: 0, to: -96, by: 16, speed: 4.6 }, draw: shark({ hex: '#44555A', belly: '#A9ACA0', light: '#D5E2DE', stripes: true, fat: 1.08 }) },
  greatwhite: { box: [-102, -66, 184, 126], scale: 0.95, bend: { along: 'x', from: 0, to: -96, by: 15, speed: 4 }, draw: shark({ hex: '#3E4A52', belly: '#C9CCC4', light: '#DCE8EA', fat: 1.2 }) },
  scarred: { box: [-102, -66, 184, 126], scale: 1.65, bend: { along: 'x', from: 0, to: -96, by: 15, speed: 3.6 }, draw: shark({ hex: '#77807F', belly: '#D8D6CC', light: '#F2F6F2', fat: 1.22, scars: 1 }) },
  goblin: { box: [-102, -54, 214, 104], scale: 0.8, bend: { along: 'x', from: 0, to: -96, by: 18, speed: 3.6 }, lights: [[47, -8, 7, '#E08A7A']], draw: shark({ hex: '#7A5A5C', belly: '#A98A86', light: '#F0CFC8', nose: 26, eye: '#F0B0A0' }) },
  humboldt: { box: [-102, -40, 230, 80], scale: 0.5, bend: { along: 'x', from: 0, to: 120, by: 8, speed: 5 }, lights: [[9, -8, 14, '#D86A50'], [-50, 0, 34, '#8A3426']], draw: squid('#7A3026', '#F0A890', '#F0D8A0', '#3A100C') },
  giantsquid: { box: [-102, -42, 230, 84], scale: 0.86, bend: { along: 'x', from: 0, to: 120, by: 12, speed: 3 }, lights: [[9, -8, 14, '#9FD0E0']], draw: squid('#5A4652', '#D9C0CC', '#BFE6F0', '#2A1A26') },
  colossal: { box: [-102, -42, 230, 84], scale: 1.95, bend: { along: 'x', from: 0, to: 120, by: 13, speed: 2.4 }, lights: [[9, -8, 16, '#F0805A'], [-40, 0, 30, '#7A2418']], draw: squid('#5E2A2A', '#E8A898', '#FFC070', '#240A0C', true) },
  octopus: { box: [-66, -58, 132, 128], scale: 1.6, bend: { along: 'y', from: 0, to: 66, by: 11, speed: 2.2 }, lights: [[-9, -14, 9, '#E8D04A'], [15, -14, 9, '#E8D04A']], draw: (c, open) => {
    for (let i = 0; i < 8; i++) {
      const s = i < 4 ? -1 : 1, n = i % 4, x = s * (open ? 24 + n * 12 : 14 + n * 11), y = 60 - n * (open ? 18 : 13), svg = `M${s * (4 + n * 4)} 8 C${s * (8 + n * 14)} ${20 - n * 3} ${x + s * 16} ${y - 26} ${x} ${y} C${x - s * 8} ${y + 5} ${x - s * 11} ${y - 2} ${x - s * 6} ${y - 6}`;
      c.drawPath(shape(svg), line('#06070B', 11 - n)); c.drawPath(shape(svg), line('#4A4560', 8 - n)); c.save(); c.translate(-1.2, -1.2); c.drawPath(shape(svg), line('#B9AEDC', 1.2, 0.5)); c.restore();
    }
    solid(c, 'M-22 14 C-30 2 -24 -8 -34 -20 C-50 -36 -44 -56 -20 -56 C6 -56 30 -44 32 -22 C33 -8 32 4 26 13 C14 22 -12 22 -22 14 Z', '#565070', 13, { light: '#D9D0F2', lit: 0.7, inside: () => { stain(c, [[-26, -42, 8], [-6, -46, 6], [12, -36, 6], [-20, -26, 6], [-2, -28, 5], [-14, 6, 6], [18, 8, 6], [-34, -34, 4]], '#2A2540', 0.7); wear(c, [-46, -56, 78, 72], 60, '#D9D0F2', 7, 0.22, 1.6); c.drawPath(shape('M-30 -30 C-14 -24 -4 -30 2 -40 M-24 -14 C-12 -10 -4 -16 4 -24'), soft('#0B0A14', 1.4, 0.7, 3)); } });
    for (const x of [-9, 15]) { c.drawOval(rect(x - 9, -21, 18, 14), fill('#3A3452')); c.drawOval(rect(x - 9, -21, 18, 14), line('#8E84B4', 1.2, 0.6)); c.drawOval(rect(x - 5, -17, 10, 6.4), fill('#C9A24A')); c.drawRect(rect(x - 4.4, -14.8, 8.8, 1.9), fill('#06070B')); }
  } },
  swarm: { box: [-52, -44, 104, 92], bend: { along: 'y', from: -20, to: 46, by: 6, speed: 1.8 }, lights: [[-24, -16, 22, '#6FC3F2'], [18, -22, 24, '#6FC3F2'], [0, 8, 26, '#7FE0E8'], [-30, 20, 18, '#6FC3F2'], [30, 14, 20, '#7FE0E8']], draw: (c) => {
    for (const [x, y, k] of [[-24, -16, 0.8], [18, -22, 0.95], [0, 8, 1.1], [-30, 20, 0.7], [30, 14, 0.8]]) { c.save(); c.translate(x, y); c.scale(k, k); for (let i = 0; i < 5; i++) c.drawPath(shape(`M${-6 + i * 3} 2 C${-9 + i * 3} 10 ${-2 + i * 3} 14 ${-6 + i * 3} ${20 + (i % 3) * 4}`), line('#9FDCF2', 1, 0.7)); solid(c, 'M-10 3 C-11 -7 -5 -11 0 -11 C5 -11 11 -7 10 3 C5 6 -5 6 -10 3 Z', '#2F7FA0', 4, { light: '#F0FFFF', lit: 1, dark: 0.3, inside: () => c.drawCircle(0, -2, 5, soft('#C9F6FF', 1.6, 0.9)) }); c.restore(); }
  } },
  angler: { box: [-62, -58, 128, 100], scale: 0.92, bend: { along: 'x', from: 0, to: -60, by: 7, speed: 3 }, lights: [[46, -46, 30, '#8FE3A8'], [18, -15, 6, '#DDE8B0']], draw: (c, open) => {
    c.drawPath(shape('M10 -24 C14 -50 34 -56 46 -46'), line('#05080A', 4)); c.drawPath(shape('M10 -24 C14 -50 34 -56 46 -46'), line('#5A4A3E', 2.2)); c.drawCircle(46, -46, 5.6, radial(46, -46, 5.6, ['#F4FFE8', '#8FE3A8', '#2F7F5A'])); // looks like loot from far away
    solid(c, 'M-26 -4 L-58 -20 L-50 0 L-58 20 L-26 8 Z M-8 -24 L-26 -38 L-28 -16 Z', '#33261F', 5, { light: '#B99A80' });
    solid(c, open ? 'M44 -14 C30 -30 2 -32 -20 -20 C-32 -12 -34 8 -24 18 C-6 36 26 38 46 28 L22 6 Z' : 'M44 -4 C34 -26 6 -32 -18 -20 C-32 -12 -34 8 -24 18 C-8 32 22 34 42 20 L38 6 Z', '#40322A', 12, { light: '#C9AC90', lit: 0.6, inside: () => { wear(c, [-32, -30, 78, 64], 50, '#120C09', 4, 0.6, 2); stain(c, [[-8, -14, 6], [6, 20, 7], [-20, 6, 5]], '#1C1410', 0.6); } });
    if (open) { c.drawPath(shape('M43 -12 L22 6 L44 26 C32 16 32 0 43 -12 Z'), fill('#2A0D0E')); teeth(c, 44, -13, 24, 4, 7, 5, 9); teeth(c, 25, 8, 46, 27, 7, 6, -10); }
    else { c.drawPath(shape('M43 -3 C34 8 24 10 14 8'), line('#05080A', 2.4)); teeth(c, 42, -1, 20, 8, 6, 3, 9); teeth(c, 20, 9, 42, 8, 6, 2, -10); }
    eye(c, 18, -15, 3.2, '#DDE8B0');
  } },
  gulper: { box: [-134, -44, 214, 86], scale: 0.92, bend: { along: 'x', from: 10, to: -130, by: 24, speed: 2.6 }, lights: [[-124, 1, 16, '#D06A9A'], [30, -15, 6, '#F0A0C0']], draw: (c, open) => {
    solid(c, open ? 'M66 -34 C46 -30 30 -26 16 -14 C-20 -9 -70 -8 -130 1 C-70 9 -20 14 10 16 C26 32 50 40 74 38 L26 2 Z' : 'M70 -8 C54 -20 34 -22 14 -14 C-20 -9 -70 -8 -130 1 C-70 9 -20 14 10 20 C32 30 56 20 70 0 Z', '#1E1A26', 10, { light: '#8E7FA8', lit: 0.7, inside: () => { c.drawPath(shape('M10 -8 C-30 -4 -70 -3 -124 1'), line('#D06A9A', 1.3, 0.7)); wear(c, [-120, -30, 190, 60], 40, '#8E7FA8', 5, 0.25, 1.6); } });
    if (open) { c.drawPath(shape('M65 -32 L26 2 L72 36 C44 18 42 -12 65 -32 Z'), fill('#3A0E1C')); teeth(c, 65, -32, 32, -4, 9, 3, 5); teeth(c, 32, 6, 72, 36, 9, 3, -5); } else c.drawPath(shape('M70 -4 C54 2 34 6 12 4'), line('#D06A9A', 1.4, 0.8));
    c.drawCircle(-124, 1, 4, fill('#F0A0C0')); eye(c, 30, -15, 2.4, '#F0C0D8');
  } },
  stalker: { box: [-84, -50, 160, 96], scale: 0.88, bend: { along: 'x', from: 0, to: -80, by: 13, speed: 4.4 }, lights: [[36, -11, 9, '#FF5A3A'], [-10, 6, 6, '#E05A3A'], [-24, 5, 6, '#E05A3A'], [-38, 4, 5, '#E05A3A']], draw: (c, open) => {
    for (let i = 0; i < 8; i++) c.drawPath(shape(`M${22 - i * 11} -12 L${8 - i * 12} ${-40 + i * 3}`), line(i % 2 ? '#3A3038' : '#17121A', 2.6));
    solid(c, 'M6 12 L-10 40 L-14 12 Z M-30 8 L-46 28 L-46 6 Z', '#231C28', 4, { light: '#A88A98' });
    solid(c, open ? 'M60 -26 C44 -24 30 -22 14 -17 C-20 -14 -48 -8 -60 -4 L-82 -20 L-74 0 L-82 18 L-60 5 C-40 12 -8 17 12 16 C30 24 48 28 64 22 L30 0 Z' : 'M62 -6 C48 -20 30 -22 12 -17 C-20 -14 -48 -8 -60 -4 L-82 -20 L-74 0 L-82 18 L-60 5 C-40 12 -8 17 14 16 C36 20 54 12 62 4 Z', '#1D1722', 10, { light: '#B08A98', lit: 0.7, inside: () => { c.drawPath(shape('M6 -20 L2 20 M-10 -18 L-14 18 M-26 -16 L-30 14 M-42 -12 L-46 12'), line('#05060A', 2.4, 0.8)); wear(c, [-70, -24, 130, 46], 40, '#B08A98', 8, 0.3, 1.6); } });
    if (open) { c.drawPath(shape('M58 -24 L30 0 L62 20 C46 10 44 -10 58 -24 Z'), fill('#3A0A0A')); teeth(c, 60, -25, 34, -2, 6, 5, 14); teeth(c, 34, 2, 63, 21, 6, 5, -14); }
    else { c.drawPath(shape('M62 0 C50 5 36 6 24 4'), line('#05060A', 2)); teeth(c, 60, 0, 32, 5, 5, 2, 13); teeth(c, 32, 5, 58, 3, 5, 2, -12); }
    for (const x of [-10, -24, -38]) c.drawCircle(x, 6 - (x + 38) * -0.02, 1.8, fill('#FF7A5A')); eye(c, 36, -11, 3, '#FF6A4A');
  } },
  leviathan: { box: [-150, -58, 240, 104], scale: 2.1, bend: { along: 'x', from: 10, to: -146, by: 26, speed: 2 }, lights: [[42, -17, 12, '#FF8A3A'], [54, 4, 22, '#C2401A'], [-6, 2, 14, '#E0602A'], [-34, 2, 13, '#E0602A'], [-62, 2, 11, '#E0602A'], [-90, 2, 9, '#E0602A']], draw: (c, open) => {
    for (let i = 0; i < 9; i++) solid(c, `M${16 - i * 17} ${-20 + i * 1.6} L${2 - i * 17} ${-46 + i * 3.4} L${-1 - i * 17} ${-16 + i * 1.6} Z`, '#3A2A28', 5, { light: '#E0B49A', lit: 0.8 });
    solid(c, 'M20 -18 C10 -40 -4 -50 -20 -54 C-8 -38 -4 -28 2 -16 Z M34 -20 C28 -40 18 -52 6 -56 C14 -42 18 -30 22 -18 Z', '#8E8474', 5, { light: '#F2EAD4', lit: 0.8 });
    solid(c, open ? 'M86 -26 C66 -34 44 -34 24 -24 C-20 -20 -90 -16 -146 0 C-90 14 -20 20 18 22 C40 34 66 38 84 30 L36 2 Z' : 'M88 -8 C72 -28 46 -32 24 -24 C-20 -20 -90 -16 -146 0 C-90 14 -20 20 18 22 C48 28 76 18 88 4 Z', '#2B2024', 14, { light: '#D09A84', lit: 0.75, inside: () => {
      for (let i = 0; i < 11; i++) c.drawPath(shape(`M${14 - i * 14} -30 C${4 - i * 14} -12 ${4 - i * 14} 10 ${12 - i * 14} 30`), line('#07060A', 3, 0.85));
      for (let i = 0; i < 9; i++) c.drawPath(shape(`M${4 - i * 14} -4 L${-2 - i * 14} 2 L${4 - i * 14} 8`), line('#F0803A', 1.8, 0.9)); wear(c, [-140, -30, 226, 60], 80, '#D09A84', 9, 0.28, 2.2);
    } });
    if (open) { c.drawPath(shape('M84 -24 L36 2 L82 28 C62 14 60 -8 84 -24 Z'), fill('#5A1408')); c.drawCircle(50, 3, 14, soft('#FF7A2A', 6, 0.8)); teeth(c, 86, -25, 40, 0, 8, 4, 15, '#E8DEC4'); teeth(c, 40, 4, 84, 29, 8, 4, -14, '#E8DEC4'); }
    else { c.drawPath(shape('M88 -1 C70 8 50 10 32 8'), line('#07060A', 3)); teeth(c, 85, 0, 42, 8, 8, 1, 10, '#E8DEC4'); teeth(c, 42, 8, 82, 5, 7, 2, -9, '#E8DEC4'); }
    eye(c, 42, -17, 4, '#FFA04A');
  } },
  // ---------- The Frozen Sea ----------
  icecrab: { box: [-62, -50, 124, 88], scale: 0.95, draw: crab('#5E8CA0', '#F0FCFF', false) },
  wolfeel: { box: [-134, -34, 210, 56], scale: 0.78, bend: { along: 'x', from: 20, to: -130, by: 20, speed: 3 }, draw: eel({ hex: '#5A6C78', light: '#E4F4FA', belly: '#9AAAB0', spots: '#1C2830', eye: '#BFEFFF', fin: '#3A4C58' }) },
  sleeper: { box: [-102, -66, 184, 126], scale: 0.92, bend: { along: 'x', from: 0, to: -96, by: 14, speed: 3.2 }, lights: [[47, -9.6, 7, '#CFF4FF']], draw: (c, o) => { shark({ hex: '#66787E', belly: '#B9C4C4', light: '#F0FAFC', fat: 1.2, eye: '#E8F8FF' })(c, o); c.drawPath(shape('M10 -26 L16 -12 L8 -4 M-22 -22 L-14 -8 M-40 -14 L-32 0'), line('#DFF6FF', 1.8, 0.7)); } },
  glasssquid: { box: [-102, -40, 230, 80], scale: 0.62, bend: { along: 'x', from: 0, to: 120, by: 9, speed: 4.4 }, lights: [[9, -8, 16, '#9FE0F8'], [-50, 0, 40, '#5EB0D8']], draw: squid('#5E9CB8', '#F0FCFF', '#F0F8D0', '#2A5E7A') },
  paleeel: { box: [-134, -34, 210, 56], scale: 2.7, bend: { along: 'x', from: 10, to: -130, by: 24, speed: 2.4 }, lights: [[50, -9, 12, '#CFF4FF'], [-20, 0, 30, '#8FC9DC'], [-80, 0, 24, '#8FC9DC']], draw: (c, o) => { eel({ hex: '#A9BCC4', light: '#FFFFFF', belly: '#E0ECEE', spots: '#6E8A98', eye: '#FF9A9A', fin: '#6E9CB0' })(c, o); c.drawPath(shape('M36 -15 L28 7 M20 -13 L12 9 M-10 -11 L-16 8 M-40 -11 L-46 8'), line('#4E6A78', 1.4, 0.8)); } },
  lancer: { box: [-102, -58, 266, 110], scale: 1.65, bend: { along: 'x', from: 0, to: -96, by: 15, speed: 3.4 }, lights: [[120, -8, 40, '#9FE0F8'], [47, -9, 9, '#CFF4FF']], draw: (c, o) => {
    const horn = 'M66 -10 L160 -16 L68 -1 Z'; shark({ hex: '#4E6876', belly: '#C9D8DC', light: '#F0FCFF', fat: 1.12, eye: '#BFF4FF', scars: 0 })(c, o);
    solid(c, horn, '#D8CFB8', 4, { light: '#FFFFFF', lit: 1, inside: () => { for (let i = 0; i < 13; i++) c.drawPath(shape(`M${70 + i * 7} -18 L${64 + i * 7} 2`), line('#7F745C', 1.4)); } });
    for (let i = 0; i < 5; i++) solid(c, `M${20 - i * 15} ${-24 + i * 2} L${10 - i * 15} ${-44 + i * 4} L${6 - i * 15} ${-21 + i * 2} Z`, '#9FD8EC', 3, { light: '#FFFFFF', lit: 1 });
  } },
  whitewhale: { box: [-150, -60, 300, 116], scale: 2.25, bend: { along: 'x', from: 0, to: -146, by: 18, speed: 1.6 }, lights: [[98, -6, 9, '#FF8A7A'], [20, 0, 70, '#8FB4C8']], draw: (c, open) => {
    solid(c, 'M44 26 C32 46 10 54 -4 52 C8 40 12 32 14 22 Z', '#A9B4B4', 6, { light: '#FFFFFF' });
    solid(c, open ? 'M146 -22 C130 -34 92 -40 40 -38 C-20 -36 -80 -18 -116 -4 L-148 -26 C-142 -8 -140 2 -146 20 L-114 6 C-70 24 -10 36 40 38 C80 42 116 42 138 36 L74 10 Z' : 'M146 2 C146 -26 104 -40 40 -38 C-20 -36 -80 -18 -116 -4 L-148 -26 C-142 -8 -140 2 -146 20 L-114 6 C-70 24 -10 36 40 36 C94 36 136 28 146 2 Z', '#BCC6C4', 18, { light: '#FFFFFF', lit: 0.9, inside: () => {
      c.drawPath(shape('M150 14 C90 22 20 22 -60 14 V50 H150 Z'), soft('#7F8E92', 5, 0.6)); wear(c, [-120, -38, 260, 76], 120, '#5E6E74', 5, 0.35, 2.2);
      c.drawPath(shape('M100 -34 L84 -4 M90 -36 L72 -8 M30 -36 L4 6 M20 -36 L-8 2 M-40 -28 L-58 6 M-50 -26 L-70 4'), line('#8E5A58', 2.4, 0.8));
    } });
    if (open) { c.drawPath(shape('M144 -20 L74 10 L136 34 C116 18 118 -4 144 -20 Z'), fill('#3A1014')); teeth(c, 142, -20, 80, 7, 9, 2, 10, '#FFF8E8'); teeth(c, 82, 14, 134, 33, 8, 3, -10, '#FFF8E8'); } else { c.drawPath(shape('M145 8 C120 18 96 18 74 12'), line('#3A4448', 3)); teeth(c, 140, 10, 84, 14, 9, 0, 6, '#FFF8E8'); }
    for (const [x, a] of [[10, -24], [-26, -40], [44, -14]]) { c.save(); c.translate(x, -32); c.rotate(a, 0, 0); c.drawPath(shape('M0 6 V-24'), line('#1C1612', 4)); c.drawPath(shape('M0 6 V-24'), line('#7A5A3E', 2.2)); c.restore(); } // old harpoons
    eye(c, 98, -6, 3.2, '#D04A3A');
  } },
  // ---------- The Black Ocean and the Burning Deep: own shapes ----------
  lavaeel: { box: [-134, -34, 210, 56], scale: 0.84, bend: { along: 'x', from: 20, to: -130, by: 20, speed: 3.4 }, lights: [[50, -9, 8, '#FFB04A'], [0, 0, 22, '#E0502A'], [-40, 0, 20, '#E0502A'], [-80, 0, 16, '#E0502A']], draw: (c, o) => { eel({ hex: '#2A1E1E', light: '#E0A080', belly: '#4A2420', eye: '#FFC04A', fin: '#5A2018' })(c, o); c.drawPath(shape('M20 -10 L8 -2 L14 8 M8 -2 L-14 2 L-8 9 M-14 2 L-30 -7 M-30 4 L-50 -3 L-46 7 M-50 -3 L-74 2 M-86 -3 L-106 1'), line('#FF7A2A', 1.8)); } },
  magmashark: { box: [-102, -64, 184, 122], scale: 1, bend: { along: 'x', from: 0, to: -96, by: 15, speed: 4.4 }, lights: [[47, -9, 8, '#FFC04A'], [0, 0, 30, '#E0502A'], [-40, 0, 24, '#E0502A']], draw: (c, o) => { shark({ hex: '#2E2222', belly: '#5A2A1E', light: '#E0A890', fat: 1.16, eye: '#FFC04A' })(c, o); c.drawPath(shape('M24 -24 L14 -10 L22 2 M14 -10 L-8 -4 L-2 12 M-8 -4 L-26 -14 M-26 4 L-46 -2 L-42 8 M-46 -2 L-66 -4'), line('#FF7A2A', 2.2)); } },
  forgecrab: { box: [-62, -56, 124, 94], scale: 2.9, lights: [[0, -2, 30, '#FF6A2A'], [-9, -21, 7, '#FFD04A'], [10, -21, 7, '#FFD04A']], draw: (c, o) => {
    c.drawPath(shape('M-12 -14 C-16 -30 -8 -36 -12 -50 M10 -14 C6 -30 14 -36 8 -52'), soft('#C9B4A8', 3, 0.5, 5)); crab('#3A2C2A', '#FFB08A', true)(c, o);
    c.drawPath(shape('M-20 -2 L-8 4 L-12 14 M-8 4 L6 -4 L18 6 M6 -4 L4 -16 M-22 8 L-14 12'), line('#FF7A2A', 2.2)); c.drawOval(rect(-9, -4, 18, 11), fill('#1A0806')); c.drawOval(rect(-7, -2.6, 14, 8), radial(0, 1.4, 8, ['#FFF0B0', '#FF7A2A']));
  } },
  calderaworm: { box: [-150, -52, 236, 104], scale: 2.4, bend: { along: 'x', from: 10, to: -146, by: 28, speed: 1.9 }, lights: [[54, 0, 34, '#FF6A2A'], [-10, 0, 18, '#E0502A'], [-50, 0, 16, '#E0502A'], [-90, 0, 12, '#E0502A']], draw: (c, open) => {
    const r = open ? 40 : 30; // a body of rings with a round mouth full of teeth
    solid(c, `M62 ${-r} C40 ${-r - 6} 20 -34 0 -30 C-50 -26 -110 -14 -146 0 C-110 14 -50 26 0 30 C20 34 40 ${r + 6} 62 ${r} Z`, '#38262A', 14, { light: '#F0B090', lit: 0.75, inside: () => { for (let i = 0; i < 14; i++) { c.drawPath(shape(`M${46 - i * 14} -46 C${36 - i * 14} -14 ${36 - i * 14} 14 ${46 - i * 14} 46`), line('#0A0608', 4, 0.8)); c.drawPath(shape(`M${41 - i * 14} -12 C${39 - i * 14} -4 ${39 - i * 14} 4 ${41 - i * 14} 12`), line('#FF7A2A', 2, 0.9)); } } });
    c.drawOval(rect(46, -r, 32, r * 2), fill('#0A0506')); c.drawOval(rect(48, -r + 2, 28, r * 2 - 4), radial(60, 0, r, ['#FFE08A', '#D0401A', '#3A0A08']));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = 62 + Math.cos(a) * 15, y = Math.sin(a) * (r - 1); c.drawPath(shape(`M${x + Math.sin(a) * 3} ${y - Math.cos(a) * 5} L${62 + Math.cos(a) * 4} ${Math.sin(a) * r * 0.45} L${x - Math.sin(a) * 3} ${y + Math.cos(a) * 5} Z`), fill('#EADFC6')); }
    for (let i = 0; i < 6; i++) solid(c, `M${30 - i * 24} ${-30 + i * 3} L${14 - i * 24} ${-50 + i * 6} L${12 - i * 24} ${-27 + i * 3} Z`, '#5A3A34', 4, { light: '#FFC0A0', lit: 0.9 });
  } },
  graveshark: { box: [-102, -66, 184, 126], scale: 0.96, bend: { along: 'x', from: 0, to: -96, by: 16, speed: 4.2 }, lights: [[47, -9, 9, '#9FE0C0'], [-10, 0, 26, '#4E8A74']], draw: (c, o) => { shark({ hex: '#34423E', belly: '#6E7F74', light: '#C9E4D4', fat: 1.14, eye: '#9FF0C8' })(c, o); for (let i = 0; i < 7; i++) { const x = 14 - i * 9; c.drawPath(shape(`M${x} -8 C${x - 6} 0 ${x - 5} 8 ${x + 1} 15`), line('#0A100E', 5)); c.drawPath(shape(`M${x} -8 C${x - 6} 0 ${x - 5} 8 ${x + 1} 15`), line('#C9CDB8', 2.8)); } } },
  throneguard: { box: [-62, -56, 124, 94], scale: 1.2, lights: [[-9, -21, 8, '#B07AFF'], [10, -21, 8, '#B07AFF'], [0, 3, 18, '#6A3AB0']], draw: (c, o) => { crab('#3E3658', '#D8C8F8', true)(c, o); c.drawPath(shape('M-16 4 H-4 L0 -5 L4 4 H16 M0 -5 V13'), line('#B07AFF', 1.8)); c.drawPath(shape('M-12 -18 L-14 -28 L-6 -23 L0 -32 L6 -23 L14 -28 L12 -18'), line('#0A0810', 4)); c.drawPath(shape('M-12 -18 L-14 -28 L-6 -23 L0 -32 L6 -23 L14 -28 L12 -18'), line('#C9A24A', 2.2)); } },
  blindking: { box: [-102, -70, 194, 134], scale: 2.15, bend: { along: 'x', from: 0, to: -96, by: 16, speed: 3 }, lights: [[60, 6, 18, '#8A4AD0'], [0, -4, 26, '#5A2E9A'], [-44, -2, 20, '#5A2E9A']], draw: (c, o) => {
    shark({ hex: '#1C1826', belly: '#3A3048', light: '#A98AE0', fat: 1.28, scars: 1 })(c, o); solid(c, 'M36 -20 C44 -26 60 -22 66 -12 L58 -4 L38 -4 Z', '#2A2438', 5, { light: '#C0A8F0', lit: 0.8 }); // skin grew over the eyes
    c.drawPath(shape('M42 -10 L54 -14 M44 -6 L58 -10'), line('#0A0810', 2)); c.drawPath(shape('M30 -14 C10 -20 -20 -18 -60 -5 M28 2 C6 6 -20 4 -56 0'), line('#B07AFF', 1.6, 0.8));
  } },
  drownedking: { box: [-150, -78, 244, 134], scale: 2.55, bend: { along: 'x', from: 0, to: -146, by: 26, speed: 1.8 }, lights: [[40, -14, 16, '#D09AFF'], [16, -52, 26, '#E0B04A'], [-20, 0, 26, '#6A3AB0'], [-60, 0, 22, '#6A3AB0'], [-100, 0, 16, '#6A3AB0']], draw: (c, open) => {
    for (let i = 0; i < 7; i++) { const svg = `M${-10 - i * 4} ${14 - i * 4} C${-50 - i * 6} ${34 - i * 10} ${-90 - i * 4} ${(i % 2 ? 26 : -10) + i * 2} ${-146 + (i % 3) * 14} ${36 - i * 12}`; c.drawPath(shape(svg), line('#07050C', 13 - i)); c.drawPath(shape(svg), line(i % 2 ? '#2A2240' : '#3E3260', 9.6 - i)); c.drawPath(shape(svg), line('#A98AE0', 0.9, 0.5)); } // his cloak is made of arms
    solid(c, 'M20 -34 C-10 -40 -44 -26 -62 -4 C-44 18 -8 32 22 30 Z', '#2A2240', 13, { light: '#C9B4F0', lit: 0.7, inside: () => { c.drawPath(shape('M6 -40 C-4 -14 -4 12 8 34 M-16 -40 C-26 -14 -26 12 -14 34 M-36 -34 C-44 -12 -44 10 -34 28'), line('#07050C', 3)); wear(c, [-62, -40, 84, 74], 40, '#A98AE0', 5, 0.3, 2); } });
    solid(c, open ? 'M12 -40 C34 -50 66 -42 76 -22 L74 -6 L56 -2 L74 26 C56 38 34 36 18 24 C2 10 0 -24 12 -40 Z' : 'M12 -40 C34 -50 66 -42 76 -22 L78 0 L72 14 C56 26 34 30 18 22 C2 8 0 -24 12 -40 Z', '#A39A82', 12, { light: '#FFF8E0', lit: 0.85, inside: () => { wear(c, [2, -48, 78, 82], 60, '#4A4232', 5, 0.45, 1.8); c.drawPath(shape('M20 -44 L30 -28 L24 -20 M62 -40 L56 -28'), line('#2A2418', 1.8)); } });
    c.drawPath(shape('M28 -24 C34 -30 48 -28 50 -18 C48 -8 34 -6 29 -12 Z M58 -26 C66 -28 73 -22 72 -14 C68 -9 60 -10 57 -16 Z M56 -8 L62 -2 L54 0 Z'), fill('#0A0610')); for (const x of [40, 65]) { c.drawCircle(x, -18, 6, soft('#B07AFF', 3, 0.9)); c.drawCircle(x, -18, 2.6, fill('#F4E8FF')); }
    if (open) { c.drawPath(shape('M72 -4 L46 2 L72 24 C58 14 58 6 72 -4 Z'), fill('#1A0A24')); teeth(c, 74, -5, 46, 2, 7, 2, 10, '#F0E4C8'); teeth(c, 46, 5, 72, 24, 7, 4, -9, '#F0E4C8'); } else { c.drawPath(shape('M77 4 C62 12 44 12 32 8'), line('#1A1208', 2.6)); teeth(c, 75, 4, 38, 9, 8, 0, 7, '#F0E4C8'); }
    solid(c, 'M4 -36 L-4 -66 L14 -54 L22 -76 L34 -54 L50 -74 L54 -52 L74 -62 L70 -36 C50 -46 26 -46 4 -36 Z', '#A07C35', 6, { light: '#FFF0B8', lit: 1, inside: () => { c.drawPath(shape('M2 -42 C26 -52 52 -52 74 -42'), line('#4A3612', 2.4)); wear(c, [-4, -76, 80, 42], 30, '#4A3612', 3, 0.4, 1.4); } }); for (const [x, y] of [[16, -46], [36, -49], [56, -46]]) { c.drawCircle(x, y, 3.6, fill('#1A1006')); c.drawCircle(x, y, 2.6, fill('#A03AD0')); }
  } },
  // ---------- The Hunter. Its mouth is at (0, 0) ----------
  hunter: { box: [-262, -74, 280, 142], scale: 3.3, bend: { along: 'x', from: -90, to: -262, by: 26, speed: 1.5 }, lights: [[-46, -26, 10, '#E8F4D8'], [-60, -31, 8, '#E8F4D8'], [-32, -20, 6, '#E8F4D8'], [-74, -33, 6, '#E8F4D8'], [-110, 6, 26, '#3E6A64'], [-160, 4, 20, '#3E6A64']], draw: (c, open) => {
    for (let i = 0; i < 9; i++) solid(c, `M${-60 - i * 20} ${-36 + i * 2.6} L${-82 - i * 20} ${-66 + i * 4.6} L${-84 - i * 20} ${-31 + i * 2.6} Z`, '#141C20', 6, { light: '#7F9A9A', lit: 0.7 });
    solid(c, 'M-104 26 C-116 48 -140 62 -160 66 C-150 50 -150 36 -146 20 Z', '#10171A', 7, { light: '#6E8888', lit: 0.6 });
    solid(c, open ? 'M12 -34 C-10 -46 -50 -46 -86 -38 C-150 -30 -210 -14 -240 -4 L-258 -34 L-254 0 L-260 32 L-240 6 C-200 18 -150 32 -92 40 C-60 58 -14 62 8 48 L-52 8 Z' : 'M14 -6 C2 -32 -46 -46 -86 -38 C-150 -30 -210 -14 -240 -4 L-258 -34 L-254 0 L-260 32 L-240 6 C-200 18 -150 32 -92 36 C-50 42 -4 32 14 6 Z', '#161F23', 18, { light: '#8FAAA8', lit: 0.75, inside: () => {
      c.drawPath(shape('M20 24 C-60 30 -160 24 -250 4 V70 H20 Z'), soft('#3A4646', 6, 0.6)); wear(c, [-250, -50, 270, 100], 130, '#8FAAA8', 7, 0.2, 2.6); c.drawPath(shape('M-88 -34 C-98 -10 -98 14 -88 38 M-98 -34 C-108 -10 -108 14 -98 36 M-108 -32 C-118 -10 -118 12 -108 34'), line('#05080A', 3.6)); c.drawPath(shape('M-20 -40 L-44 -8 M-66 -42 L-84 -16 M-150 -26 L-172 2 M-160 -24 L-184 0'), line('#A9B4AE', 2.2, 0.5));
      for (let i = 0; i < 6; i++) c.drawCircle(-104 - i * 22, 6 - i * 0.6, 3, fill('#6FB0A4'));
    } });
    if (open) { c.drawPath(shape('M10 -32 L-52 8 L6 46 C-22 24 -22 -8 10 -32 Z'), fill('#2A080C')); teeth(c, 12, -33, -48, 6, 10, 5, 19, '#E4DCC4'); teeth(c, -48, 12, 7, 47, 9, 6, -18, '#E4DCC4'); } else { c.drawPath(shape('M13 2 C-14 16 -40 16 -66 8'), line('#05080A', 4)); teeth(c, 8, 4, -56, 10, 10, 2, 14, '#E4DCC4'); teeth(c, -54, 11, 4, 8, 9, 3, -12, '#E4DCC4'); }
    for (const [x, y, r] of [[-46, -26, 3.6], [-60, -31, 2.8], [-32, -20, 2.2], [-74, -33, 2]]) { c.drawCircle(x, y, r * 1.6, fill('#04070A')); c.drawCircle(x, y, r, fill('#E8F4D8')); }
  } },
  // ---------- Friends ----------
  turtle: { box: [-50, -34, 100, 66], scale: 0.95, draw: (c) => {
    solid(c, 'M22 4 C16 18 2 28 -12 30 C-6 20 -4 12 -2 6 Z M-24 4 L-42 14 L-36 0 Z M-4 -14 L-16 -32 L4 -20 Z', '#4A5A44', 5, { light: '#C9D8A9' }); solid(c, 'M24 -6 C32 -14 46 -12 47 -4 C47 3 34 6 24 4 Z', '#5E6E50', 5, { light: '#D8E6B8', lit: 0.8 });
    solid(c, 'M30 -1 C20 -20 -12 -24 -34 -4 C-30 8 12 12 30 -1 Z', '#3E3A28', 9, { light: '#D8C99A', lit: 0.8, inside: () => { c.drawPath(shape('M-20 -16 L-14 -2 L-22 8 M-14 -2 H2 M2 -22 L2 -2 L-4 8 M2 -2 L16 -4 M16 -16 L16 -4 L20 6'), line('#14120A', 2)); stain(c, [[-6, -10, 5], [10, -10, 4]], '#6A7A4A', 0.6); } }); eye(c, 38, -6, 1.6, '#D8C060');
  } },
  dolphin: { box: [-66, -36, 130, 62], bend: { along: 'x', from: 0, to: -60, by: 10, speed: 5 }, draw: (c) => {
    solid(c, 'M2 -16 C-2 -28 -12 -33 -20 -34 C-16 -26 -18 -18 -22 -12 Z M12 8 C8 18 0 24 -8 25 C-4 18 -4 12 -6 8 Z', '#445660', 4, { light: '#CFE3E8' });
    solid(c, 'M62 2 L50 -2 C44 -13 26 -18 6 -17 C-18 -15 -36 -7 -48 -2 L-64 -14 L-58 0 L-64 12 L-46 5 C-28 11 -4 14 18 12 C36 11 48 7 62 5 Z', '#4E626C', 9, { light: '#E0F0F4', lit: 0.85, inside: () => c.drawPath(shape('M64 6 C30 4 -10 6 -50 4 V24 H64 Z'), soft('#C2CDCE', 3, 0.8)) }); eye(c, 40, -3, 1.5, '#1A2226'); c.drawPath(shape('M61 3 C54 5 48 5 43 3'), line('#0A1014', 1.2));
  } },
  whale: { box: [-150, -50, 296, 100], scale: 1.5, bend: { along: 'x', from: 0, to: -146, by: 16, speed: 1.3 }, draw: (c) => {
    solid(c, 'M50 24 C38 42 16 50 2 48 C14 38 18 30 20 22 Z', '#2E3C44', 5, { light: '#A9BDC4' });
    solid(c, 'M142 6 C130 -22 92 -36 40 -36 C-20 -36 -80 -18 -116 -4 L-148 -22 C-142 -8 -140 2 -146 18 L-114 6 C-70 24 -10 34 40 34 C94 34 130 26 142 6 Z', '#3A4A52', 18, { light: '#B9CDD2', lit: 0.7, inside: () => { c.drawPath(shape('M142 14 C90 20 20 20 -60 14 V50 H142 Z'), soft('#7F9096', 5, 0.7)); c.drawPath(shape('M130 20 C90 28 50 30 10 28 M124 25 C90 32 50 34 14 32 M134 14 C96 22 50 24 6 23'), line('#17232A', 1.4, 0.7)); stain(c, [[90, -24, 6], [100, -16, 4], [60, -30, 5], [-30, -18, 6]], '#8E9A94', 0.5); wear(c, [-110, -34, 240, 60], 50, '#C9D8DA', 6, 0.25, 2.4); } });
    eye(c, 96, 4, 2.2, '#1A2226'); c.drawPath(shape('M141 8 C124 14 108 14 92 10'), line('#0E171C', 2));
  } },
};

/** Creatures of the later oceans that share the build of one from the first ocean, in other colors. */
const kin = (id: string, from: string, hex: string, glow: string, scale = 1, bright = 1.7, more?: Draw): void => {
  const a = ART[from];
  ART[id] = { ...a, scale: (a.scale ?? 1) * scale, lights: (a.lights ?? [[0, -4, 24, glow] as [number, number, number, string]]).map(([x, y, r]) => [x, y, r, glow]), draw: (c, open) => { tint(c, hex, () => a.draw(c, open), 0.9, bright); more?.(c, open); } };
};
kin('frostjelly', 'jelly', '#BFE4F4', '#BFE8F8', 1.25);
kin('frostangler', 'angler', '#8FB8CC', '#CFF4FF', 1.05, 2.2);
kin('cindercrab', 'crab', '#7A6A66', '#FF8A4A', 1.1, 1.7, (c) => c.drawPath(shape('M-16 0 L-4 5 L6 -3 L16 4 M-4 5 L-6 12'), line('#FF8A4A', 1.8)));
kin('emberfish', 'lionfish', '#E07A3A', '#FF7A3A', 1.2, 2);
kin('brimray', 'stingray', '#A8763A', '#E0A02A', 1.05, 1.9);
kin('emberswarm', 'swarm', '#FF9A4A', '#FFA04A', 1.1, 1.6);
kin('ashoctopus', 'octopus', '#8A7A78', '#FF8A4A', 1.12, 1.9, (c) => c.drawPath(shape('M-34 -38 L-20 -30 L-26 -18 M-20 -30 L-2 -40 L10 -32 M-2 -40 L0 -52 M-14 4 L0 10 L14 2'), line('#FF7A2A', 2)));
kin('mourner', 'jelly', '#7A62B8', '#A08AE0', 1.6, 1.8);
kin('undertaker', 'colossal', '#7F9A8E', '#9FE0C0', 1.05, 2, (c) => { c.drawPath(shape('M-60 -22 L-52 22 M-70 -18 L-64 18'), line('#C9CDB8', 3, 0.7)); });
kin('voidgulper', 'gulper', '#7A5AB8', '#B07AFF', 1.05, 2.4);
kin('falselight', 'angler', '#8A7A5E', '#C9A24A', 1.08, 1.8);
kin('nameless', 'stalker', '#8A4AB0', '#D05AFF', 1.05, 2.4);

/** One creature filling a box of `size`. */
export function drawPortrait(c: SkCanvas, id: string, size: number) {
  const { box: [x, y, w, h], draw } = ART[id], k = (size * 0.94) / Math.max(w, h);
  c.translate(size / 2 - (x + w / 2) * k, size / 2 - (y + h / 2) * k);
  c.scale(k, k);
  draw(c, true);
}

export interface FoeArt { art: Art; calm: Sprite; angry: Sprite; k: number }
/** The creatures that live in an ocean, and the Hunter, who swims in all of them. */
const livesIn = (ocean: number) => (id: string) => id === 'hunter' || (FOE[id] ? [FOE[id].zone] : FRIENDS.find((f) => f.id === id)!.zones).some((z) => ZONES[z].ocean === ocean);
/** Draws both faces of every creature of an ocean once. */
export function bakeCreatures(atlas: Atlas, res: number, ocean: number): Record<string, FoeArt> {
  const here = livesIn(ocean);
  return Object.fromEntries(Object.entries(ART).filter(([id]) => here(id)).map(([id, art]) => {
    const k = art.scale ?? 1, make = (open: boolean) => atlas.bake(`foe${id}${open}`, art.box, Math.min(res * k, res * 1.9), (c) => art.draw(c, open)), calm = make(false);
    return [id, { art, calm, angry: (FOE[id] || id === 'hunter') && !['jelly', 'urchin', 'swarm', 'stingray', 'frostjelly', 'mourner', 'emberswarm', 'brimray'].includes(id) ? make(true) : calm, k }];
  }));
}
export const lightColors = (ocean: number) => [...new Set(Object.entries(ART).filter(([id]) => livesIn(ocean)(id)).flatMap(([, a]) => a.lights ?? []).map((l) => l[3]))];

const SLICES = 7;
/** Puts the picture at (0, 0), bent like a body that swims. */
export function drawBent(ctx: Ctx, { art, calm, angry }: FoeArt, t: number, open: boolean, hard = 1) {
  const s = open ? angry : calm, b = art.bend;
  if (!b) { ctx.drawImage(s.page, s.sx, s.sy, s.sw, s.sh, s.x, s.y, s.w, s.h); return; }
  const flat = b.along === 'x', start = flat ? s.x : s.y, size = flat ? s.w : s.h;
  const off = (p: number) => { const f = Math.max(0, (p - b.from) / (b.to - b.from)); return b.by * hard * f * Math.sin(t * b.speed - f * 2.6); };
  for (let i = 0; i < SLICES; i++) {
    const p0 = start + (i / SLICES) * size, step = size / SLICES, a = off(p0), slope = (off(p0 + step) - a) / step, more = i < SLICES - 1 ? 0.7 : 0;
    ctx.save();
    if (flat) { ctx.transform(1, slope, 0, 1, p0, a); ctx.drawImage(s.page, s.sx + (i / SLICES) * s.sw, s.sy, s.sw / SLICES, s.sh, 0, s.y, step + more, s.h); }
    else { ctx.transform(1, 0, slope, 1, a, p0); ctx.drawImage(s.page, s.sx, s.sy + (i / SLICES) * s.sh, s.sw, s.sh / SLICES, s.x, 0, s.w, step + more); }
    ctx.restore();
  }
}

/** Places a creature in the sea. */
export function drawFoe(ctx: Ctx, f: Foe, a: FoeArt, t: number) {
  const k = FOE[f.kind], open = f.state === 'dash' || (f.state === 'warn' && f.t > k.warn * 0.4);
  const shake = f.state === 'warn' ? Math.sin(t * 55) * 2.2 : 0, hit = t - f.hurtAt < 0.18 ? 1.08 : 1;
  ctx.save();
  ctx.translate(f.x + shake, f.y);
  if (k.style === 'hunt' || k.style === 'ambush') { const tilt = f.state === 'dash' ? Math.atan2(f.aimY, Math.abs(f.aimX)) : Math.max(-0.5, Math.min(0.5, f.vy / 220)); ctx.rotate(tilt * f.dir * 0.8); }
  ctx.scale(a.k * f.dir * hit, a.k * hit);
  drawBent(ctx, a, t + f.seed, open, f.stun > 0 ? 0.2 : f.state === 'idle' ? 0.7 : 1);
  ctx.restore();
}
