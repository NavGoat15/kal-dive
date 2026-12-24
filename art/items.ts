// Loot, coins, chests and menu icons. Every drawing is centered on (0, 0) and about 40 units wide.
import type { SkCanvas } from '@shopify/react-native-skia';
import { BONE, fill, grad, line, radial, rect, round, shape, soft, solid, stain, wear } from './pen.ts';

const GOLD = '#A07C35', SILVER = '#8B979A', RUSTY = '#6E3D24';

// Shapes that several things share, each time in other colors
const gem = (c: SkCanvas, hex: string, light: string) => solid(c, 'M-10 -14 H9 L19 -3 L1 20 L-19 -4 Z', hex, 6, { light, lit: 1, inside: () => c.drawPath(shape('M-19 -4 H19 M-10 -14 L-6 -4 L1 20 L8 -4 L9 -14 M-6 -4 L0 -14 L8 -4'), line(light, 1.1, 0.7)) });
const crown = (c: SkCanvas, hex: string, light: string, stone: string) => { solid(c, 'M-17 14 L-20 -8 L-11 0 L-8 -18 L0 -4 L8 -18 L11 0 L20 -8 L17 14 Z', hex, 6, { light, lit: 1, inside: () => c.drawPath(shape('M-20 7 H20'), line(light, 1, 0.6)) }); for (const [x, y] of [[-10, 10], [0, 10], [10, 10], [-8, -18], [8, -18]]) { c.drawCircle(x, y, 4, soft(stone, 1.6, 0.7)); c.drawCircle(x, y, 2.2, fill(stone)); } };
const ring = (c: SkCanvas, hex: string, stone: string, light: string) => { c.drawOval(rect(-13, -7, 26, 26), line('#0C1012', 9)); c.drawOval(rect(-13, -7, 26, 26), line(hex, 6.6)); c.drawPath(shape('M-12 0 A13 13 0 0 1 -3 -6 M11 11 A13 13 0 0 1 3 18'), line('#FFFFFF', 1.6, 0.9)); solid(c, 'M-9 -9 L-5 -19 H5 L9 -9 L0 -1 Z', stone, 4, { light, lit: 1 }); };
const heart = (c: SkCanvas, hex: string, light: string, glow: string) => { c.drawCircle(0, 0, 17, soft(glow, 6, 0.7)); solid(c, 'M0 20 C-20 6 -20 -14 -8 -15 C-3 -16 0 -10 1 -8 C3 -14 7 -16 11 -14 C20 -9 17 8 0 20 Z', hex, 7, { light, lit: 1 }); c.drawPath(shape('M-9 -4 L-2 2 L-5 10 M-2 2 L8 -4 L12 -9 M8 -4 L6 6'), line(glow, 1.8)); };
const idol = (c: SkCanvas, hex: string, light: string, eyes: string) => { solid(c, 'M-10 20 L-12 4 L-8 -2 L-11 -12 L-5 -20 H5 L11 -12 L8 -2 L12 4 L10 20 Z', hex, 7, { light, lit: 0.9, inside: () => c.drawPath(shape('M-8 -2 H8 M-6 6 L0 12 L6 6 M-4 -5 H4'), line('#0A1A22', 1.6)) }); for (const x of [-4, 4]) c.drawCircle(x, -11, 2, fill(eyes)); };
const mask = (c: SkCanvas, hex: string, light: string, holes: string) => { solid(c, 'M-15 -16 L-6 -13 L0 -19 L6 -13 L15 -16 C18 0 12 14 0 21 C-12 14 -18 0 -15 -16 Z', hex, 7, { light, lit: 0.9 }); c.drawPath(shape('M-11 -4 L-3 -1 L-5 3 L-11 1 Z M11 -4 L3 -1 L5 3 L11 1 Z M-5 10 H5 L3 14 H-3 Z'), fill(holes)); c.drawPath(shape('M0 -12 V6'), line(light, 1.2, 0.6)); };
const skull = (c: SkCanvas, hex: string, light: string, holes: string) => { solid(c, 'M-15 -4 C-16 -24 16 -24 15 -4 C15 4 10 5 10 9 L8 18 H-8 L-10 9 C-10 5 -15 4 -15 -4 Z', hex, 7, { light, lit: 1 }); c.drawOval(rect(-11, -8, 9, 10), fill(holes)); c.drawOval(rect(2, -8, 9, 10), fill(holes)); c.drawPath(shape('M0 3 L-3 8 H3 Z'), fill(holes)); c.drawPath(shape('M-5 12 V18 M-1.6 12 V18 M1.6 12 V18 M5 12 V18'), line(holes, 1.3)); };
const eyeball = (c: SkCanvas, iris: string, lid: string) => { solid(c, 'M-20 0 C-12 -17 12 -17 20 0 C12 17 -12 17 -20 0 Z', lid, 6, { light: '#F4E8E0', lit: 0.8 }); c.drawOval(rect(-14, -9, 28, 18), fill('#E8DCC4')); c.drawCircle(0, 0, 8.6, radial(0, 0, 9, ['#FFF0C0', iris, '#1A0A08'])); c.drawOval(rect(-2, -8, 4, 16), fill('#050304')); c.drawCircle(-3, -4, 1.6, fill('#FFFFFF')); };
const book = (c: SkCanvas, hex: string, sign: string, pic: string) => { solid(c, 'M-14 -18 H14 V17 H-14 Z', hex, 5, { light: sign, lit: 0.7, inside: () => wear(c, [-14, -18, 28, 35], 18, sign, 3, 0.3, 0.8) }); c.drawPath(shape('M-12 17 V20 H15 V-15'), line('#D8CFB8', 2.4)); c.drawPath(shape('M-9 -18 V17'), line('#0A0705', 1.6)); c.save(); c.translate(3, 3); c.scale(0.9, 0.9); c.drawPath(shape(pic), line(sign, 2)); c.restore(); };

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
  // ---------- Zone 2 ----------
  conch: (c) => { solid(c, 'M-18 8 C-14 -8 0 -16 16 -14 L20 -8 C10 -8 6 -2 6 6 C4 14 -8 16 -18 8 Z', '#7D6A50', 6, { lit: 0.8, inside: () => { c.drawPath(shape('M-12 0 L-8 12 M-5 -7 L0 10 M3 -12 L7 0'), line('#2A2016', 1.6)); wear(c, [-18, -16, 38, 30], 18, '#D8C49A', 3, 0.4, 0.8); } }); c.drawPath(shape('M20 -14 H12 V-6 H20'), line(GOLD, 3)); },
  coralstone: (c) => { const t = 'M0 18 V2 M0 6 C-8 2 -12 -6 -12 -14 M-8 -3 L-17 -8 M0 0 C2 -8 0 -14 2 -20 M0 4 C8 0 10 -8 14 -14 M8 -3 L17 -4'; c.drawPath(shape(t), line('#17080A', 7.6)); c.drawPath(shape(t), line('#7A2226', 5.4)); c.save(); c.translate(-1, -1); c.drawPath(shape(t), line('#E0887A', 1.1, 0.8)); c.restore(); },
  pearl: (c) => { solid(c, 'M-18 4 C-14 -6 14 -6 18 4 C12 16 -12 16 -18 4 Z', '#4E5552', 5, { lit: 0.7 }); c.drawCircle(0, 0, 9, fill('#0A0F10')); c.drawCircle(0, 0, 8.2, radial(-3, -3, 12, ['#FFFFFF', '#D8D3C8', '#6E7476'])); },
  camera: (c) => { solid(c, 'M-17 -8 H-8 L-6 -13 H6 L8 -8 H17 V13 H-17 Z', '#2B2723', 5, { lit: 0.7, inside: () => { stain(c, [[-12, 9, 5], [13, -4, 4]], RUSTY, 0.6); wear(c, [-17, -13, 34, 26], 26, '#A9987C', 4, 0.4, 0.8); } }); c.drawCircle(0, 3, 8.4, fill('#8A6B36')); c.drawCircle(0, 3, 6.4, grad(-5, -3, 5, 9, ['#8FB0AE', '#0E1A1E'])); c.drawPath(shape('M-3 -1 L2 6 M-1 2 L3 0'), line('#E6EEEA', 0.7, 0.8)); },
  blackpearl: (c) => { solid(c, 'M-18 6 C-16 -8 -6 -4 0 -8 C6 -4 16 -8 18 6 C10 17 -10 17 -18 6 Z', '#6A5A38', 5, { lit: 0.8 }); c.drawCircle(0, -1, 10, fill('#05070A')); c.drawCircle(0, -1, 9.2, radial(-3.4, -5, 13, ['#C9C4E0', '#3E3A56', '#0B0A14'])); },
  fishhook: (c) => { const h = 'M4 -18 V4 C4 16 -12 16 -12 4 L-12 0 L-7 5'; c.drawPath(shape(h), line('#14110C', 6)); c.drawPath(shape(h), line('#A9A08A', 3.8)); c.drawCircle(4, -18, 3, line('#A9A08A', 2)); c.drawPath(shape('M4 -14 C12 -10 14 0 20 4'), line('#6A5138', 1.6)); },
  claypot: (c) => { solid(c, 'M-6 -16 L4 -17 L8 -12 L5 -8 C16 -4 16 10 7 17 H-7 C-16 10 -15 -4 -5 -9 Z', '#6E4630', 7, { lit: 0.6, inside: () => { c.drawPath(shape('M-16 0 H16 M-16 4 L-12 1 L-8 4 L-4 1 L0 4 L4 1 L8 4 L12 1 L16 4'), line('#D8B48A', 1.2, 0.7)); c.drawPath(shape('M2 -8 L6 2 L3 8 L7 17'), line('#140B07', 1.4)); } }); },
  spyglass: (c) => { c.save(); c.rotate(-28, 0, 0); solid(c, 'M-20 -4 H-8 V4 H-20 Z', '#8A6B36', 3, { lit: 0.8 }); solid(c, 'M-9 -5.4 H6 V5.4 H-9 Z', '#4A3324', 4, { lit: 0.6 }); solid(c, 'M5 -7 H20 V7 H5 Z', '#8A6B36', 4, { lit: 0.9, inside: () => stain(c, [[10, 5, 4]], '#2F5D4A', 0.6) }); c.drawOval(rect(18, -7, 4, 14), fill('#BFD6D6')); c.restore(); },
  brassbell: (c) => { solid(c, 'M-4 -18 H4 V-13 C12 -11 11 2 17 10 V14 H-17 V10 C-11 2 -12 -11 -4 -13 Z', '#8A6B36', 7, { light: '#F1DDA6', lit: 0.9, inside: () => { stain(c, [[-9, 8, 6], [8, -4, 4]], '#2F5D4A', 0.7); c.drawPath(shape('M-14 6 H14 M-11 -6 H11'), line('#3A2A12', 1.2)); } }); c.drawCircle(0, 16, 3.4, fill('#4A3518')); },
  // ---------- Zone 3 ----------
  anchorbit: (c) => { solid(c, 'M-3 -18 H4 V8 C10 7 14 3 16 -3 L20 3 C16 13 8 17 0 18 L-7 12 L-2 8 Z', '#5E3A28', 5, { lit: 0.7, inside: () => { stain(c, [[4, 12, 6], [0, -10, 4]], '#A05A30', 0.6); wear(c, [-8, -18, 28, 36], 26, '#C98A60', 5, 0.4, 0.9); } }); c.drawCircle(0, -18, 4, line('#5E3A28', 2.6)); },
  porthole: (c) => { c.drawCircle(0, 0, 18, fill('#0F0B07')); c.drawCircle(0, 0, 17, grad(-12, -12, 12, 12, ['#D3AE66', '#4A3518'])); stain(c, [[11, 9, 6], [-13, 5, 4]], '#2F5D4A', 0.7); c.drawCircle(0, 0, 11, fill('#0B1012')); c.drawCircle(0, 0, 10, grad(-8, -8, 8, 8, ['#8FB0AE', '#14272C'])); for (let i = 0; i < 6; i++) { const a = i * 1.047; c.drawCircle(Math.cos(a) * 14, Math.sin(a) * 14, 1.6, fill('#2A1E0C')); } c.drawPath(shape('M-4 -8 L1 0 L-2 7 M1 0 L8 3'), line('#E6EEEA', 0.8, 0.8)); },
  silvercoins: (c) => { for (const [x, y, k] of [[-8, 8, 1], [8, 9, 1], [0, 2, 1.05], [-4, -7, 0.9], [9, -5, 0.85]]) { c.drawOval(rect(x - 9 * k, y - 6 * k, 18 * k, 13 * k), fill('#0C1012')); c.drawOval(rect(x - 8 * k, y - 6 * k, 16 * k, 10.6 * k), grad(x - 8, y - 6, x + 8, y + 6, ['#D9E0DE', '#5E696C'])); c.drawOval(rect(x - 5 * k, y - 4 * k, 10 * k, 6.4 * k), line('#3A4345', 0.9)); } },
  captaincompass: (c) => { solid(c, 'M-15 -14 H15 V15 H-15 Z', '#4A2E1E', 5, { lit: 0.7, inside: () => wear(c, [-15, -14, 30, 29], 20, '#A07C54', 3, 0.4, 0.8) }); c.drawCircle(0, 0, 12, fill('#120D08')); c.drawCircle(0, 0, 11, grad(-8, -8, 8, 8, ['#F1DDA6', '#7F6128'])); c.drawCircle(0, 0, 8.6, fill('#1B2A2C')); c.drawPath(shape('M0 -8 L2 0 L0 8 L-2 0 Z M-8 0 L0 -2 L8 0 L0 2 Z'), fill('#D3AE5B')); c.drawPath(shape('M0 -8 L2 0 H-2 Z'), fill('#B03A2E')); },
  crown: (c) => { solid(c, 'M-18 12 L-20 -8 L-11 0 L-7 -15 L0 -3 L8 -16 L11 0 L20 -9 L17 12 Z', '#A07C35', 6, { light: '#FBE9B0', lit: 1, inside: () => { c.drawPath(shape('M-20 6 H20'), line('#4A3612', 1.4)); stain(c, [[-12, 10, 4], [14, 0, 4]], '#3E4A38', 0.6); } }); for (const [x, y, h] of [[-10, 9, '#8E2A2A'], [0, 9, '#2F6A7A'], [10, 9, '#8E2A2A'], [-7, -15, '#D8D3C4'], [8, -16, '#D8D3C4']] as const) { c.drawCircle(x, y, 2.6, fill('#0A0705')); c.drawCircle(x, y, 2, fill(h)); c.drawCircle(x - 0.6, y - 0.7, 0.6, fill('#FFFFFF')); } },
  cannonball: (c) => { c.drawCircle(0, 0, 15, fill('#06090A')); c.drawCircle(0, 0, 14, radial(-5, -6, 20, ['#7C898B', '#2B3437', '#0B1012'])); stain(c, [[6, 6, 5], [-7, 5, 4], [2, -8, 3]], '#8A4A28', 0.6); },
  shipnail: (c) => { for (const [a, x] of [[-30, -4], [18, 5], [62, 0]]) { c.save(); c.translate(x, 0); c.rotate(a, 0, 0); solid(c, 'M-4 -18 H4 V-14 H1.8 L2 8 L-0.4 18 L-2 8 L-1.8 -14 H-4 Z', '#6E4632', 2.6, { lit: 0.8 }); c.restore(); } },
  rumbottle: (c) => { solid(c, 'M-3 -20 H3 V-10 C10 -8 11 -2 11 2 V18 H-11 V2 C-11 -2 -10 -8 -3 -10 Z', '#3A2A18', 6, { light: '#E0B070', lit: 0.8, inside: () => { c.drawPath(shape('M-12 3 H12 V13 H-12 Z'), fill('#A9987C', 0.85)); c.drawPath(shape('M-7 7 H7 M-5 10 H5'), line('#3A2A18', 1.1)); } }); c.drawPath(shape('M-4 -21 H4 V-15 H-4 Z'), fill('#7A2A20')); },
  flintlock: (c) => { c.save(); c.rotate(-16, 0, 0); solid(c, 'M-20 -7 H8 V-1 H-20 Z', '#7C888A', 3, { lit: 0.9 }); solid(c, 'M-12 -2 L8 -4 C16 -2 18 8 20 16 L13 18 C11 10 8 5 2 4 L-12 3 Z', '#4A2E1E', 4, { lit: 0.6, inside: () => wear(c, [-12, -4, 32, 22], 16, '#A07C54', 4, 0.4, 0.8) }); solid(c, 'M2 -7 L6 -15 L11 -12 L8 -5 Z', GOLD, 2, { lit: 0.8 }); c.drawPath(shape('M-3 4 C-3 10 4 10 5 5'), line(GOLD, 1.6)); c.restore(); },
  // ---------- Zone 4 ----------
  sharktooth: (c) => solid(c, 'M-14 -12 C-6 -17 6 -17 14 -12 C10 -2 6 8 1 19 C-5 8 -10 -2 -14 -12 Z', '#A9A593', 6, { light: '#FFFFFF', lit: 0.9, inside: () => { c.drawPath(shape('M-16 -12 C-6 -7 6 -7 16 -12 V-20 H-16 Z'), fill('#4A4538')); wear(c, [-10, -8, 20, 24], 14, '#5E5A4A', 3, 0.5, 0.8); } }),
  divinghelmet: (c) => { solid(c, 'M-15 12 C-20 -2 -14 -18 0 -18 C14 -18 20 -2 15 12 L19 17 H-19 Z', '#8A6B36', 8, { light: '#F1DDA6', lit: 0.8, inside: () => { stain(c, [[-11, 2, 6], [10, 12, 6], [6, -14, 4]], '#2F5D4A', 0.7); c.drawPath(shape('M-20 12 H20'), line('#2A1E0C', 1.6)); } }); c.drawCircle(1, -2, 9, fill('#1A1208')); c.drawCircle(1, -2, 7.4, grad(-5, -8, 7, 5, ['#8FB0AE', '#0E1A1E'])); c.drawPath(shape('M1 -10 V6 M-7 -2 H9'), line('#5A431E', 1.7)); for (const x of [-16, 16]) c.drawCircle(x, 0, 2.6, fill('#4A3518')); },
  goldbar: (c) => { solid(c, 'M-20 10 L-13 -6 H11 L20 10 L16 14 H-16 Z', '#A07C35', 6, { light: '#FFF0B8', lit: 1, inside: () => { c.drawPath(shape('M-13 -6 L-11 -1 H9 L11 -6 M-11 -1 L-17 12 M9 -1 L17 12'), line('#5A431E', 1.2)); wear(c, [-20, -6, 40, 20], 14, '#4A3612', 3, 0.5, 0.7); } }); c.drawPath(shape('M-5 3 H5 M-4 6 H4'), line('#4A3612', 1.4)); },
  jeweldagger: (c) => { c.save(); c.rotate(38, 0, 0); solid(c, 'M0 -23 L4.6 -14 L3.6 4 H-3.6 L-4.6 -14 Z', '#A9B6B8', 3, { lit: 1, inside: () => c.drawPath(shape('M0 -20 V4'), line('#4A585C', 1)) }); solid(c, 'M-11 2 L0 5 L11 2 L9 8 H-9 Z', GOLD, 2.4, { lit: 0.9 }); solid(c, 'M-2.6 8 H2.6 V18 H-2.6 Z', '#4A1E2A', 2, { lit: 0.5 }); c.drawCircle(0, 6, 2.6, fill('#9E2A33')); c.drawCircle(0, 20, 3.6, fill(GOLD)); c.drawCircle(-0.7, 5.2, 0.8, fill('#FFC9C0')); c.restore(); },
  idol: (c) => solid(c, 'M-10 -19 H10 L13 -10 L9 -4 L14 2 L11 18 H-11 L-14 2 L-9 -4 L-13 -10 Z', '#1F6A4A', 7, { light: '#BFFFDC', lit: 0.9, inside: () => { c.drawPath(shape('M-8 -12 L-3 -10 M8 -12 L3 -10 M-5 -5 H5 M-9 4 L0 10 L9 4 M-7 13 H7'), line('#07231A', 2)); c.drawCircle(-5, -9, 1.6, fill('#F0E2A0')); c.drawCircle(5, -9, 1.6, fill('#F0E2A0')); } }),
  vertebra: (c) => { solid(c, 'M-8 -8 L-18 -14 L-14 -3 L-20 6 L-8 6 L-4 17 L4 17 L8 6 L20 6 L14 -3 L18 -14 L8 -8 C4 -12 -4 -12 -8 -8 Z', '#8E8A78', 5, { light: '#F2EEDC', lit: 0.8, inside: () => wear(c, [-20, -14, 40, 32], 20, '#4A4739', 4, 0.5, 0.8) }); c.drawCircle(0, -1, 4.4, fill('#1A1914')); },
  blackcoral: (c) => { const t = 'M0 19 V0 M0 8 L-10 -4 L-9 -15 M-10 -4 L-18 -7 M0 4 L3 -18 M2 -6 L-3 -14 M0 6 L11 -2 L13 -14 M11 -2 L19 -3'; c.drawPath(shape(t), line('#030507', 6)); c.drawPath(shape(t), line('#23262E', 4)); c.save(); c.translate(-1, -0.8); c.drawPath(shape(t), line('#8E96A8', 0.9, 0.8)); c.restore(); },
  sextant: (c) => { c.drawPath(shape('M0 -18 L-15 12 C-6 18 6 18 15 12 Z'), line('#120D08', 5)); c.drawPath(shape('M0 -18 L-15 12 C-6 18 6 18 15 12 Z M0 -18 L5 14 M-9 0 H9'), line('#A98A50', 2.8)); c.drawPath(shape('M-13 11 l1.4 -2.4 M-8 13.6 l1 -2.6 M-2 15 l0.4 -2.6 M4 15 l-0.4 -2.6 M9 13.6 l-1 -2.6'), line('#F1DDA6', 0.9)); solid(c, 'M-4 -20 H7 V-14 H-4 Z', '#5A431E', 2, { lit: 0.8 }); },
  ruby: (c) => solid(c, 'M-15 -4 L-8 -14 H9 L16 -3 L3 17 L-6 13 Z', '#6E1420', 5, { light: '#FFB0A8', lit: 1, inside: () => { c.drawPath(shape('M-15 -4 H16 M-8 -14 L-4 -4 L0 17 M9 -14 L6 -4 L0 17'), line('#E07A78', 1, 0.8)); c.drawPath(shape('M-8 -14 L-4 -4 H-15 Z'), fill('#C2404A', 0.7)); } }),
  // ---------- Zone 5 ----------
  glowshell: (c) => { c.drawCircle(0, 0, 18, soft('#4FC0D8', 5, 0.6)); solid(c, 'M12 14 C-6 20 -20 6 -14 -6 C-8 -18 10 -18 14 -6 C16 4 4 10 -2 4 C-6 -2 2 -8 6 -4 L16 8 Z', '#2F6A7A', 5, { light: '#D8FFFF', lit: 1, inside: () => c.drawPath(shape('M-12 -4 L-2 0 M-8 -12 L0 -5 M2 -15 L3 -6 M11 -11 L6 -5 M-12 6 L-3 4'), line('#8FF0FF', 1.3, 0.8)) }); },
  meteorite: (c) => solid(c, 'M-16 2 L-10 -14 L4 -17 L17 -7 L15 9 L2 17 L-12 13 Z', '#2B2A30', 7, { light: '#C9C4D8', lit: 0.8, inside: () => { stain(c, [[-6, -4, 4], [6, 4, 5], [5, -10, 3], [-5, 9, 3]], '#08080B', 0.9); c.drawPath(shape('M-12 4 L-2 0 L4 6 L14 2'), line('#F0803A', 1.4, 0.9)); } }),
  subpart: (c) => { solid(c, 'M-17 -10 H17 V10 H-17 Z', '#46545A', 5, { lit: 0.8, inside: () => { stain(c, [[-12, 7, 5], [12, -6, 4]], RUSTY, 0.6); wear(c, [-17, -10, 34, 20], 20, '#C8DCE6', 4, 0.4, 0.8); } }); c.drawCircle(-6, 0, 6.4, fill('#0A1012')); c.drawCircle(-6, 0, 5.4, fill('#C9C5B2')); c.drawPath(shape('M-6 0 L-3 -3'), line('#7A1F18', 1.3)); c.drawPath(shape('M4 -5 H13 M4 0 H13 M4 5 H10'), line('#0E1417', 1.8)); c.drawPath(shape('M-12 10 V17 M12 10 V16 M-12 -10 V-15'), line('#7C898B', 3)); },
  tablet: (c) => solid(c, 'M-14 -18 H10 L15 -12 L13 18 H-12 L-15 6 Z', '#4A564E', 6, { light: '#C9D8C4', lit: 0.8, inside: () => { c.drawPath(shape('M-9 -11 L-5 -14 L-1 -11 M3 -13 V-8 M7 -12 L10 -9 M-10 -4 H-4 M0 -5 L4 -1 M8 -4 V1 M-9 3 L-6 7 L-3 3 M2 4 H9 M-9 11 H-2 M3 9 L7 13'), line('#7FE0D0', 1.5, 0.9)); wear(c, [-15, -18, 30, 36], 16, '#0E1410', 4, 0.6, 1.2); } }),
  relic: (c) => { c.drawCircle(0, -2, 17, soft('#F0B050', 5, 0.5)); solid(c, 'M0 -20 L6 -9 L18 -8 L10 2 L13 15 L0 9 L-13 15 L-10 2 L-18 -8 L-6 -9 Z', '#A07C35', 5, { light: '#FFF4C4', lit: 1 }); c.drawCircle(0, -1, 5.4, fill('#1A1006')); c.drawCircle(0, -1, 4.4, radial(-1, -2, 6, ['#D8FFF4', '#3FB0A0', '#0E3A3A'])); },
  squidbeak: (c) => { solid(c, 'M-14 12 C-16 -6 -4 -18 14 -16 C6 -10 4 -4 8 4 C0 2 -4 8 -14 12 Z', '#1E1814', 6, { light: '#D8B08A', lit: 0.9 }); solid(c, 'M-10 14 C0 6 8 8 16 2 C14 12 4 18 -10 14 Z', '#33261C', 4, { light: '#D8B08A', lit: 0.7 }); },
  glassponge: (c) => { solid(c, 'M-8 18 C-12 4 -13 -8 -10 -18 L-4 -14 L0 -19 L5 -14 L10 -17 C13 -6 11 6 7 18 Z', '#6E8E94', 5, { light: '#F4FFFF', lit: 0.9, dark: 0.45, inside: () => c.drawPath(shape('M-14 -10 L14 14 M-14 0 L10 20 M-10 -18 L14 4 M14 -10 L-14 14 M14 0 L-10 20 M10 -18 L-14 4'), line('#E0F6F6', 0.9, 0.7)) }); },
  torpedo: (c) => { c.save(); c.rotate(-24, 0, 0); solid(c, 'M-14 -6 H12 C18 -5 21 -2 21 0 C21 2 18 5 12 6 H-14 Z', '#4A5A4C', 5, { lit: 0.8, inside: () => { stain(c, [[-4, 4, 5], [8, -3, 4]], RUSTY, 0.6); c.drawPath(shape('M10 -8 V8 M-6 -8 V8'), line('#0E1410', 1.4)); } }); solid(c, 'M-13 -5 L-22 -11 V-3 H-20 V3 H-22 V11 L-13 5 Z', '#33403A', 3, { lit: 0.7 }); c.restore(); },
  crystalorb: (c) => { c.drawCircle(0, -2, 17, soft('#8E7FE0', 5, 0.6)); solid(c, 'M-10 12 H10 L13 18 H-13 Z', '#5A431E', 3, { lit: 0.8 }); c.drawCircle(0, -1, 13.6, fill('#0B0A14')); c.drawCircle(0, -1, 12.8, radial(-4, -6, 18, ['#F0ECFF', '#8E7FD8', '#241C48'])); c.drawPath(shape('M-5 4 L0 -6 L3 1 L7 -4'), line('#FFFFFF', 0.9, 0.6)); },
  // ---------- Zone 6 ----------
  volcanic: (c) => { c.drawCircle(0, 4, 16, soft('#E0502A', 5, 0.6)); for (const [x, h, a] of [[-7, 22, -20], [7, 24, 18], [0, 32, 0]]) { c.save(); c.translate(x, 15); c.rotate(a, 0, 0); solid(c, `M-5 0 L-5 ${-h * 0.7} L0 ${-h} L5 ${-h * 0.66} V0 Z`, '#7A2416', 3.6, { light: '#FFD0A0', lit: 1, inside: () => c.drawPath(shape(`M0 0 V${-h}`), line('#FF9A5A', 1.2, 0.8)) }); c.restore(); } solid(c, 'M-15 17 L-10 10 H11 L16 17 Z', '#1C1614', 3, {}); },
  abysspearl: (c) => { solid(c, 'M-18 6 L-12 -4 L0 0 L12 -4 L18 6 L8 16 H-8 Z', '#241E24', 4, { lit: 0.7 }); c.drawCircle(0, -2, 11, soft('#C2503A', 3, 0.6)); c.drawCircle(0, -2, 9.6, radial(-3, -5, 14, ['#FFE8D8', '#A03A34', '#1E0A10'])); },
  fossilskull: (c) => { solid(c, 'M-18 -2 C-16 -14 -2 -18 8 -13 L21 -3 L19 4 L6 4 L2 10 L-9 9 L-11 4 C-16 4 -18 2 -18 -2 Z', '#8A7F68', 6, { light: '#F2E8CC', lit: 0.8, inside: () => wear(c, [-18, -18, 40, 28], 22, '#3A3426', 4, 0.5, 0.9) }); c.drawOval(rect(-10, -9, 9, 8), fill('#0D0B08')); c.drawOval(rect(8, -7, 4, 3), fill('#0D0B08')); c.drawPath(shape('M18 4 L16 10 L14 4 L12 9 L10 4 L8 8 L6 4 M2 10 L3 15 L-1 10 L-2 14 L-4 9'), fill('#DAD0B4')); },
  machine: (c) => { solid(c, 'M-15 -12 L0 -18 L15 -12 V12 L0 18 L-15 12 Z', '#2B3238', 6, { light: '#C9DCE6', lit: 0.9, inside: () => wear(c, [-15, -18, 30, 36], 18, '#8D9A9B', 5, 0.4, 0.8) }); c.drawCircle(0, 0, 8.4, fill('#05080A')); c.drawCircle(0, 0, 7, line('#E0602A', 1.6)); c.drawPath(shape('M0 -5 L4.4 2.6 H-4.4 Z'), fill('#FFB070')); c.drawPath(shape('M-15 -4 H-9 M9 4 H15 M0 -18 V-10 M0 10 V18'), line('#E0602A', 1.4, 0.9)); },
  heart: (c) => { c.drawCircle(0, 0, 19, soft('#FF5A3A', 6, 0.8)); solid(c, 'M0 18 L-16 2 L-14 -11 L-5 -15 L0 -8 L6 -15 L15 -10 L16 3 Z', '#8E1E1E', 6, { light: '#FFE0C0', lit: 1, inside: () => { c.drawPath(shape('M-14 -11 L-4 -2 L0 18 M15 -10 L4 -2 L0 18 M-4 -2 H4 L0 -8 Z'), line('#FFB08A', 1.1, 0.9)); c.drawCircle(0, 0, 6, soft('#FFD890', 3, 0.9)); } }); },
  obsidian: (c) => { c.save(); c.rotate(34, 0, 0); solid(c, 'M0 -21 L6 -10 L4 6 H-4 L-6 -8 Z', '#15131C', 4, { light: '#C9C0F0', lit: 1, inside: () => c.drawPath(shape('M0 -21 L1 -8 L-3 6 M1 -8 L6 -10'), line('#7F76A8', 1, 0.8)) }); solid(c, 'M-3 6 H3 L4 19 H-4 Z', '#4A3324', 2.4, { lit: 0.6, inside: () => c.drawPath(shape('M-4 9 L4 11 M-4 13 L4 15'), line('#C9A24A', 1.1)) }); c.restore(); },
  anglerlight: (c) => { c.drawPath(shape('M-14 18 C-16 0 -4 -14 6 -8'), line('#05080A', 5)); c.drawPath(shape('M-14 18 C-16 0 -4 -14 6 -8'), line('#5A4A3E', 3)); c.drawCircle(8, -7, 14, soft('#8FE3A8', 4, 0.6)); c.drawCircle(8, -7, 7, radial(6, -9, 9, ['#FFFFFF', '#8FE3A8', '#1F5A40'])); },
  citymask: (c) => solid(c, 'M-14 -15 L0 -19 L14 -15 L15 2 L6 18 H-6 L-15 2 Z', '#3E5A56', 6, { light: '#D8FFF0', lit: 0.8, inside: () => { c.drawPath(shape('M-11 -4 L-3 -2 L-5 2 L-11 0 Z M11 -4 L3 -2 L5 2 L11 0 Z'), fill('#05080A')); c.drawPath(shape('M0 -19 V6 M-6 11 H6 M-14 -9 L0 -6 L14 -9'), line('#C9A24A', 1.6)); stain(c, [[-9, 8, 4], [9, -12, 4]], '#1C2A24', 0.6); } }),
  kingseal: (c) => { c.drawCircle(0, 0, 17, fill('#0A0604')); solid(c, 'M0 -16 L11 -12 L16 0 L11 12 L0 16 L-11 12 L-16 0 L-11 -12 Z', '#8E6B2E', 5, { light: '#FFF0B8', lit: 1 }); c.drawCircle(0, 0, 9.4, line('#3A2810', 1.5)); c.drawPath(shape('M-6 4 V-3 L-3 0 L0 -6 L3 0 L6 -3 V4 Z'), fill('#7A1F1A')); c.drawPath(shape('M-6 6.6 H6'), line('#3A2810', 1.5)); },
  // ---------- The Frozen Sea ----------
  icetusk: (c) => { solid(c, 'M-20 16 C-6 10 8 -4 20 -20 C14 0 2 14 -16 21 Z', '#D8CFB8', 5, { light: '#FFFFFF', lit: 1, inside: () => c.drawPath(shape('M-16 12 L-10 20 M-8 7 L-2 15 M0 0 L6 7 M7 -7 L12 -2'), line('#7F745C', 1.4)) }); },
  iceaxe: (c) => { c.save(); c.rotate(24, 0, 0); solid(c, 'M-2 -16 H3 V21 H-2 Z', '#5A3E28', 3, { lit: 0.7 }); solid(c, 'M-20 -8 C-12 -18 8 -20 19 -14 L18 -9 C8 -13 -8 -11 -20 -8 Z', '#7F939C', 4, { light: '#FFFFFF', lit: 1 }); c.drawPath(shape('M-2 6 H3 M-2 10 H3 M-2 14 H3'), line('#C9B48A', 1.2)); solid(c, 'M-10 -11 L-7 -1 L-4 -12 Z M8 -13 L10 -4 L13 -13 Z', '#BFE8F8', 2, { light: '#FFFFFF', lit: 1 }); c.restore(); },
  icegem: (c) => gem(c, '#3E8AB0', '#E8FCFF'),
  journal: (c) => book(c, '#4A3626', '#C9D8DC', 'M-6 -7 H6 M0 -12 V2 M-4 6 H4'),
  frostcrown: (c) => crown(c, '#8FB4C4', '#F4FFFF', '#BFF4FF'),
  mammoth: (c) => { solid(c, 'M-16 -8 C-14 -18 14 -18 17 -7 C18 2 12 6 10 18 L4 8 L-1 19 L-6 8 L-11 17 C-12 6 -18 2 -16 -8 Z', '#A8987A', 6, { light: '#FFF6E0', lit: 0.9, inside: () => c.drawPath(shape('M-14 -8 C-8 -3 -4 -12 0 -7 C4 -2 8 -12 15 -7 M-13 -2 C-7 2 -3 -5 1 -1 C5 4 9 -5 14 -1'), line('#4A3E2A', 1.8)) }); },
  sledbell: (c) => { c.drawPath(shape('M-7 -14 C-7 -21 7 -21 7 -14'), line('#5A3E28', 3)); c.drawCircle(0, 2, 16, fill('#14100A')); c.drawCircle(0, 2, 14.6, radial(-5, -4, 20, ['#F4F0D8', '#A98A50', '#3A2A12'])); c.drawPath(shape('M-14 2 H14'), line('#3A2A12', 1.6)); c.drawPath(shape('M-7 9 H7 M0 9 V15'), line('#0A0805', 3)); c.drawCircle(0, 9, 2.6, fill('#0A0805')); },
  iceidol: (c) => idol(c, '#5EA0BC', '#F4FFFF', '#F4FFFF'),
  northstar: (c) => { c.drawCircle(0, 0, 18, soft('#9FE0F8', 5, 0.7)); solid(c, 'M0 -20 L4 -5 L18 0 L4 5 L0 20 L-4 5 L-18 0 L-4 -5 Z', '#4E94B4', 5, { light: '#FFFFFF', lit: 1 }); c.drawPath(shape('M0 -20 V20 M-18 0 H18'), line('#E8FCFF', 1, 0.8)); c.drawCircle(0, 0, 4, fill('#FFFFFF')); },
  whitepearl: (c) => { solid(c, 'M-19 6 C-15 -8 15 -8 19 6 C12 18 -12 18 -19 6 Z', '#7FA0AC', 5, { light: '#FFFFFF', lit: 0.8 }); c.drawCircle(0, -2, 15, soft('#DFF6FF', 4, 0.6)); c.drawCircle(0, -2, 11, radial(-4, -6, 15, ['#FFFFFF', '#E0F0F4', '#7F9AA6'])); },
  frozenrose: (c) => { c.drawPath(shape('M2 20 C-2 10 2 4 0 -2'), line('#2E5A4A', 3)); solid(c, 'M-1 10 C-10 4 -14 8 -15 13 C-8 15 -3 14 -1 10 Z', '#3E6E5A', 3, { light: '#DFF6FF' }); solid(c, 'M0 1 C-13 0 -15 -10 -8 -16 C-3 -21 5 -21 9 -16 C15 -10 13 0 0 1 Z', '#8A4A6A', 5, { light: '#F4FFFF', lit: 1, inside: () => c.drawPath(shape('M-8 -12 C-2 -6 4 -6 9 -13 M-4 -16 C0 -10 6 -12 5 -17 M-10 -6 C-4 0 6 0 11 -6'), line('#3A1A2A', 1.4)) }); },
  runestone: (c) => { solid(c, 'M-12 18 L-15 -8 L-6 -19 L8 -18 L15 -6 L12 18 Z', '#5A6A72', 7, { light: '#E8F8FF', lit: 0.8, inside: () => wear(c, [-15, -19, 30, 38], 20, '#C9DCE4', 3, 0.35, 1) }); const r = 'M-5 -11 V10 M-5 -6 L4 -11 M-5 1 L4 -4 M6 -2 V10 M6 3 L1 8'; c.drawPath(shape(r), soft('#9FF0FF', 2, 0.8, 3)); c.drawPath(shape(r), line('#BFF8FF', 1.8)); },
  warhorn: (c) => { solid(c, 'M-20 -6 C-12 14 6 16 19 -4 L21 8 C10 24 -16 20 -20 -6 Z', '#8B979A', 6, { light: '#FFFFFF', lit: 1, inside: () => c.drawPath(shape('M-15 4 L-7 0 M-8 14 L-3 6 M6 17 L5 7'), line('#C9A85E', 3)) }); c.drawOval(rect(16, -8, 7, 18), fill('#101618')); c.drawOval(rect(16, -8, 7, 18), line('#D9E0DE', 1.6)); },
  giantring: (c) => ring(c, '#A9B6B8', '#4E94B4', '#E8FCFF'),
  winterheart: (c) => heart(c, '#2E7AA8', '#F4FFFF', '#9FE8FF'),
  // ---------- The Burning Deep ----------
  ashglass: (c) => gem(c, '#3A3436', '#C9B8B0'),
  meltedcoins: (c) => { solid(c, 'M-18 10 C-20 0 -12 -4 -8 -8 C-4 -16 8 -16 11 -8 C18 -4 20 6 17 13 C8 19 -10 18 -18 10 Z', '#A07C35', 6, { light: '#FFF0B8', lit: 1 }); for (const [x, y] of [[-7, 5], [6, 7], [1, -6]]) { c.drawOval(rect(x - 7, y - 4, 14, 9), line('#4A3612', 1.6)); c.drawOval(rect(x - 4, y - 2, 8, 5), line('#F6E2A8', 0.9)); } },
  fireopal: (c) => gem(c, '#B8421E', '#FFE0A0'),
  bronzemask: (c) => mask(c, '#7A5230', '#FFD8A0', '#140A06'),
  emberfeather: (c) => { c.save(); c.rotate(30, 0, 0); c.drawOval(rect(-9, -20, 18, 34), soft('#FF7A2A', 5, 0.6)); solid(c, 'M0 -22 C10 -14 10 4 2 14 L-2 14 C-10 4 -10 -14 0 -22 Z', '#C2501E', 4, { light: '#FFE8A0', lit: 1, inside: () => c.drawPath(shape('M0 -8 L8 -14 M0 -2 L9 -7 M0 4 L7 0 M0 -8 L-8 -14 M0 -2 L-9 -7 M0 4 L-7 0'), line('#4A140A', 1.3)) }); c.drawPath(shape('M0 -18 V21'), line('#FFE8B0', 1.6)); c.restore(); },
  sulfur: (c) => { for (const [x, h, a] of [[-9, 20, -20], [9, 22, 18], [0, 30, 0]]) { c.save(); c.translate(x * 0.7, 16); c.rotate(a, 0, 0); solid(c, `M-6 0 V${-h * 0.7} L0 ${-h} L6 ${-h * 0.7} V0 Z`, '#B8982A', 4, { light: '#FFFFC0', lit: 1 }); c.restore(); } solid(c, 'M-17 19 L-12 12 L12 12 L17 19 Z', '#3A3230', 3, { lit: 0.5 }); },
  basaltknife: (c) => { c.save(); c.rotate(40, 0, 0); solid(c, 'M0 -22 L5 -10 L3 4 L-4 4 L-5 -9 Z', '#2E2A2E', 3, { light: '#E0D8E8', lit: 1, inside: () => c.drawPath(shape('M0 -20 L-1 -8 L2 0 M-1 -8 L-5 -4 M2 -10 L5 -6'), line('#7F7A8E', 1)) }); solid(c, 'M-4 4 H4 L3 20 H-3 Z', '#6A3A24', 3, { lit: 0.7 }); c.drawPath(shape('M-4 8 L4 10 M-4 13 L4 15'), line('#D8A06A', 1.4)); c.restore(); },
  goldskull: (c) => skull(c, '#A07C35', '#FFF0B8', '#1A1006'),
  hammer: (c) => { c.save(); c.rotate(28, 0, 0); solid(c, 'M-2.6 -8 H2.6 V22 H-2.6 Z', '#5A3420', 3, { lit: 0.7 }); solid(c, 'M-15 -19 H12 L17 -15 V-9 L12 -5 H-15 Z', '#4A4444', 5, { light: '#FFC8A0', lit: 1 }); c.drawPath(shape('M-9 -12 H9 M-4 -15 L0 -9 L4 -15'), line('#FF8A3A', 1.8)); c.restore(); },
  sunstone: (c) => { c.drawCircle(0, 0, 19, soft('#FFB04A', 5, 0.7)); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * 45, 0, 0); solid(c, 'M-3 -11 L0 -20 L3 -11 Z', '#C9822F', 2, { light: '#FFF0B0', lit: 1 }); c.restore(); } c.drawCircle(0, 0, 11.6, fill('#3A1E08')); c.drawCircle(0, 0, 10.6, radial(-3, -4, 14, ['#FFF8D0', '#F0A030', '#9A4A10'])); },
  magmapearl: (c) => { solid(c, 'M-19 6 C-15 -8 15 -8 19 6 C12 18 -12 18 -19 6 Z', '#3A2C2A', 5, { light: '#FFB08A', lit: 0.8 }); c.drawCircle(0, -2, 15, soft('#FF7A2A', 4, 0.7)); c.drawCircle(0, -2, 10.6, radial(-3, -5, 14, ['#FFF0C0', '#FF7A2A', '#6A1408'])); },
  burntscale: (c) => { solid(c, 'M0 20 C-16 10 -18 -8 -12 -18 C-4 -22 4 -22 12 -18 C18 -8 16 10 0 20 Z', '#3A2624', 7, { light: '#FFB89A', lit: 0.9, inside: () => c.drawPath(shape('M-10 -14 C-6 -4 6 -4 10 -14 M-12 -4 C-6 6 6 6 12 -4 M-8 6 C-4 12 4 12 8 6'), line('#FF7A2A', 1.6)) }); },
  ironheart: (c) => heart(c, '#4A4648', '#FFD0B0', '#FF7A2A'),
  fireblade: (c) => { c.save(); c.rotate(42, 0, 0); c.drawPath(shape('M0 -23 V6'), soft('#FF7A2A', 4, 0.9, 10)); solid(c, 'M0 -25 L4 -18 L3 6 H-3 L-4 -18 Z', '#F0702A', 3, { light: '#FFF8D0', lit: 1 }); c.drawPath(shape('M0 -20 V5'), line('#FFF0B0', 1.4)); solid(c, 'M-10 6 H10 L8 10 H-8 Z', '#4A3A2A', 2, { light: '#FFE0A0', lit: 1 }); solid(c, 'M-2.4 10 H2.4 V21 H-2.4 Z', '#2A1A14', 2, {}); c.drawCircle(0, 22, 3, fill('#C9822F')); c.restore(); },
  calderaeye: (c) => eyeball(c, '#FF7A2A', '#3A2624'),
  // ---------- The Black Ocean ----------
  deadcoin: (c) => { c.drawCircle(0, 0, 17, fill('#0A0E0E')); c.drawCircle(0, 0, 15.6, grad(-11, -11, 11, 11, ['#B9C4B0', '#3E4A42'])); c.drawCircle(0, 0, 12, line('#1E2824', 1.4)); c.save(); c.scale(0.55, 0.55); c.translate(0, 1); skull(c, '#7F8E80', '#F0FFE8', '#0E1412'); c.restore(); },
  coffinnail: (c) => { c.save(); c.rotate(32, 0, 0); solid(c, 'M-8 -20 H8 L6 -14 H3 L1 21 L-1 21 L-3 -14 H-6 Z', SILVER, 3, { light: '#FFFFFF', lit: 1 }); c.drawPath(shape('M0 -17 V-19 M-2 -4 L2 -2 M-2 3 L2 5'), line('#2A3234', 1.2)); c.restore(); },
  boneflute: (c) => { c.save(); c.rotate(-36, 0, 0); solid(c, 'M-22 -4 C-24 -8 -17 -9 -16 -4 H16 C17 -9 24 -8 22 -3 C25 1 20 7 16 4 H-16 C-20 7 -25 2 -22 -4 Z', '#B9B094', 4, { light: '#FFFFF0', lit: 1 }); for (const x of [-9, -2, 5, 11]) c.drawCircle(x, 0, 1.9, fill('#1A1610')); c.restore(); },
  ghostlamp: (c) => { c.drawCircle(0, 3, 18, soft('#9FF0C8', 6, 0.7)); c.drawPath(shape('M-8 -12 C-8 -22 8 -22 8 -12'), line('#5E6E68', 2.4)); solid(c, 'M-9 -13 H9 L7 -9 H-7 Z M-10 15 H10 L8 20 H-8 Z', '#3E4A46', 3, { light: '#DFF6E8', lit: 0.9 }); c.drawRect(rect(-8, -9, 16, 24), grad(0, -9, 0, 15, ['#E8FFF0', '#4E9A7A'])); c.drawPath(shape('M-8 -9 V15 M8 -9 V15 M0 -9 V15'), line('#24302C', 2)); },
  blackcrown: (c) => crown(c, '#2A2632', '#C9B8F0', '#A04AD0'),
  voidshard: (c) => gem(c, '#3A2468', '#E0C8FF'),
  stoneeye: (c) => eyeball(c, '#8E9A94', '#4A5250'),
  kinghand: (c) => { solid(c, 'M-10 20 L-12 2 L-16 -6 L-12 -9 L-8 -3 L-8 -17 L-4 -18 L-3 -5 L-1 -20 L3 -20 L3 -5 L6 -17 L10 -16 L9 -2 L13 -9 L16 -6 L11 6 L9 20 Z', '#4A4266', 5, { light: '#E8DCFF', lit: 0.9, inside: () => c.drawPath(shape('M-8 -10 H-3 M-2 -12 H3 M4 -10 H10 M-12 6 H11 M-10 12 H10'), line('#C9A24A', 1.6)) }); c.drawCircle(0, 1, 3, fill('#B07AFF')); },
  whisperbox: (c) => { solid(c, 'M-16 -8 L-11 -16 H11 L16 -8 V16 H-16 Z', '#2E2440', 6, { light: '#D8C0FF', lit: 0.9, inside: () => c.drawPath(shape('M-16 -6 H16 M-16 12 H16'), line('#C9A24A', 2)) }); c.drawPath(shape('M-9 4 C-6 -1 -3 9 0 4 C3 -1 6 9 9 4'), soft('#B07AFF', 2, 0.9, 3)); c.drawPath(shape('M-9 4 C-6 -1 -3 9 0 4 C3 -1 6 9 9 4'), line('#E8D0FF', 1.6)); },
  starmap: (c) => { solid(c, 'M-20 -12 L-6 -15 L7 -11 L20 -15 V12 L7 15 L-6 11 L-20 15 Z', '#1E2446', 5, { light: '#C9D0FF', lit: 0.8 }); const dots = [[-13, -5], [-6, 3], [2, -3], [9, 5], [14, -7]] as const; c.drawPath(shape(`M${dots.map((d) => d.join(' ')).join(' L')}`), line('#8E9AE0', 1)); for (const [x, y] of dots) { c.drawCircle(x, y, 3, soft('#FFF0B0', 1.6, 0.8)); c.drawCircle(x, y, 1.5, fill('#FFFFFF')); } },
  throneshard: (c) => { solid(c, 'M-14 20 L-16 -2 L-8 -20 L2 -12 L9 -19 L15 2 L10 20 Z', '#3A3448', 7, { light: '#D8C8F8', lit: 0.8 }); const r = 'M-8 12 V-6 L-2 2 L4 -7 V12 M-10 4 H7'; c.drawPath(shape(r), soft('#C9A24A', 2, 0.8, 3)); c.drawPath(shape(r), line('#F0D88A', 1.6)); },
  godtooth: (c) => { solid(c, 'M-13 -14 C-8 -21 8 -21 14 -14 C15 0 8 12 -4 22 C-6 8 -14 0 -13 -14 Z', '#B9AE94', 7, { light: '#FFFFF0', lit: 1, inside: () => { c.drawPath(shape('M-15 -12 C-6 -7 6 -7 16 -12'), line('#5A3A4A', 3)); wear(c, [-13, -20, 27, 42], 16, '#5A5240', 3, 0.5, 1); } }); },
  scepter: (c) => { c.save(); c.rotate(34, 0, 0); solid(c, 'M-2 -8 H2 V22 H-2 Z', GOLD, 2, { light: '#FFF0B8', lit: 1 }); solid(c, 'M-9 -10 C-9 -4 9 -4 9 -10 L5 -8 L0 -12 L-5 -8 Z', GOLD, 3, { light: '#FFF0B8', lit: 1 }); c.drawCircle(0, -15, 10, soft('#B07AFF', 3, 0.8)); c.drawCircle(0, -15, 6.4, radial(-2, -17, 9, ['#FFFFFF', '#B07AFF', '#3A1A6A'])); c.restore(); },
  deepbook: (c) => book(c, '#241A38', '#C9A24A', 'M0 -12 V4 M-6 -5 H6 M-7 6 C-3 2 3 2 7 6'),
  lastlight: (c) => { c.drawCircle(0, 0, 20, soft('#FFF4D0', 6, 0.9)); c.drawCircle(0, 0, 12, radial(0, 0, 12, ['#FFFFFF', '#FFF0C0', '#E0B04A'])); c.drawPath(shape('M-14 -12 C-22 0 -14 16 0 18 C14 16 22 0 14 -12'), line('#1A1428', 5)); c.drawPath(shape('M-14 -12 C-22 0 -14 16 0 18 C14 16 22 0 14 -12'), line('#8E74C8', 2.6)); },
  // ---------- From the submarines ----------
  blackbox: (c) => { solid(c, 'M-18 -10 L-12 -16 H18 V9 L12 15 H-18 Z', '#8E3A1E', 5, { light: '#FFD0B0', lit: 0.9, inside: () => { c.drawPath(shape('M-18 -10 H12 V15 M12 -10 L18 -16'), line('#2A0E06', 1.6)); wear(c, [-18, -16, 36, 32], 24, '#E0A080', 3, 0.4, 0.9); } }); c.drawPath(shape('M-12 -3 H6 M-12 2 H6 M-12 7 H-2'), line('#F4ECD8', 1.8)); c.drawCircle(5, 9, 2.2, fill('#FF5A3A')); },
  icecore: (c) => { c.drawCircle(0, 0, 19, soft('#7FE8FF', 6, 0.8)); solid(c, 'M-9 -20 H9 V-14 H-9 Z M-9 14 H9 V20 H-9 Z', '#5E6E76', 3, { light: '#FFFFFF', lit: 1 }); c.drawRect(rect(-6.4, -14, 12.8, 28), grad(-6, 0, 6, 0, ['#4EB8E0', '#F0FFFF', '#4EB8E0'])); c.drawPath(shape('M-8 -14 V14 M8 -14 V14 M-8 -5 H8 M-8 5 H8'), line('#33424A', 2)); solid(c, 'M-16 20 L-11 4 L-8 18 Z M9 -14 L14 -2 L16 -16 Z', '#BFF0FF', 2, { light: '#FFFFFF', lit: 1 }); },
  codemachine: (c) => { solid(c, 'M-18 -6 L-14 -16 H14 L18 -6 V16 H-18 Z', '#2E2826', 6, { light: '#FFC8A0', lit: 0.8, inside: () => stain(c, [[-12, 12, 7], [14, -6, 6]], '#0A0606', 0.7) }); for (let i = 0; i < 3; i++) { c.drawRRect(round(-11 + i * 8, -14, 6, 7, 1), fill('#A98A50')); c.drawPath(shape(`M${-11 + i * 8} -10.5 h6`), line('#2A1E0C', 1)); } for (let y = 0; y < 3; y++) for (let x = 0; x < 6 - (y % 2); x++) { c.drawCircle(-12.5 + x * 5 + (y % 2) * 2.5, -1 + y * 5.4, 1.9, fill('#D8CFB8')); } },
  lastsignal: (c) => { solid(c, 'M-17 -8 H17 V16 H-17 Z', '#2A2838', 6, { light: '#D8C8F8', lit: 0.8 }); c.drawPath(shape('M10 -8 L15 -21'), line('#8E9AA0', 1.8)); c.drawCircle(15, -21, 5, soft('#B07AFF', 2, 0.9)); c.drawCircle(15, -21, 2, fill('#F0E0FF')); c.drawRect(rect(-13, -4, 17, 12), fill('#0A1210')); c.drawPath(shape('M-12 2 H-8 L-6 -2 L-3 6 L-1 2 H3'), line('#8FF0C0', 1.5)); c.drawCircle(11, 2, 3.4, fill('#C9A24A')); c.drawPath(shape('M-12 12 H12'), line('#5E5A72', 1.6)); },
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
  attack: 'M5 19 L15 9 M12.6 5.4 L20 4 L18.6 11.4 Z M4 16 L8 20',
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

/** Things from the supplies tab, in the same size as loot. */
const SUPPLY: Record<string, (c: SkCanvas) => void> = {
  medkit: (c) => { solid(c, 'M-18 -9 H18 V15 H-18 Z', '#6E2A26', 5, { light: '#F0C0B0', lit: 0.8, inside: () => wear(c, [-18, -9, 36, 24], 20, '#E0A898', 3, 0.35, 0.8) }); c.drawPath(shape('M-7 -9 V-15 H7 V-9'), line('#8D9A9B', 2.6)); c.drawPath(shape('M0 -4 V10 M-7 3 H7'), line('#E6E0D0', 4.6)); },
  air: (c) => { solid(c, 'M-7 -10 C-7 -15 7 -15 7 -10 V17 C7 20 -7 20 -7 17 Z', '#4E7A86', 5, { light: '#E0F4F8', lit: 0.9 }); c.drawPath(shape('M-7 -2 H7 M-7 10 H7'), line('#0E1A1E', 2)); solid(c, 'M-3 -20 H3 V-13 H-3 Z', '#8D9A9B', 2, {}); c.drawPath(shape('M3 -18 H11 V-13'), line('#8D9A9B', 2.4)); },
  repellent: (c) => { solid(c, 'M-9 -7 H9 V18 H-9 Z', '#8A6B1E', 5, { light: '#FFF0B0', lit: 0.8, inside: () => { c.drawPath(shape('M-14 14 L-2 2 M-6 20 L12 2 M4 20 L14 10'), line('#15120A', 4)); } }); solid(c, 'M-5 -15 H5 V-7 H-5 Z', '#2B2E30', 3, { lit: 0.8 }); c.drawPath(shape('M8 -14 L15 -18 M8 -11 H16 M8 -8 L15 -4'), line('#D8D3C4', 1.6)); },
  flare: (c) => { c.save(); c.rotate(28, 0, 0); c.drawCircle(0, -17, 13, soft('#FF6A3A', 4, 0.8)); solid(c, 'M-4.4 -13 H4.4 V18 H-4.4 Z', '#7A2A22', 4, { light: '#FFC0A8', lit: 0.8 }); c.drawPath(shape('M-4.4 0 H4.4 M-4.4 5 H4.4'), line('#E6E0D0', 1.6)); c.drawPath(shape('M0 -26 L3 -18 L9 -19 L4 -13 H-4 L-9 -19 L-3 -18 Z'), fill('#FFD890')); c.restore(); },
  lift: (c) => { solid(c, 'M-14 -8 C-14 -24 14 -24 14 -8 C14 0 6 6 4 10 H-4 C-6 6 -14 0 -14 -8 Z', '#8E5A2A', 6, { light: '#FFE0B0', lit: 0.8, inside: () => c.drawPath(shape('M-5 -20 L-3 10 M5 -20 L3 10'), line('#2A1808', 1.4)) }); c.drawPath(shape('M-4 10 L0 19 L4 10'), line('#A9987C', 1.6)); c.drawCircle(0, 20, 2, line('#8D9A9B', 1.6)); },
  reel: (c) => { c.drawCircle(0, 0, 16, fill('#0B1012')); c.drawCircle(0, 0, 15, line('#6E7B80', 3)); c.drawCircle(0, 0, 9, fill('#B89A2A')); c.drawPath(shape('M-8 -3 H8 M-8 0 H8 M-8 3 H8'), line('#5A4A10', 1.2)); c.drawCircle(0, 0, 3, fill('#0B1012')); c.drawPath(shape('M9 0 C16 4 14 14 19 18'), line('#E8D04A', 1.8)); },
};
export const drawSupply = (c: SkCanvas, id: string) => SUPPLY[id](c);
