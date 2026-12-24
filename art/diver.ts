// The diver and every piece of gear. The body is a skeleton of separate parts (head, chest, hips, upper and lower
// arms and legs, hands, feet) that art/swim.ts moves. Each part is drawn once; playing only moves the pictures.
// Units: about 192 tall, seven heads. (0, 0) is the middle of the spine. Light falls from above and behind.
import { BlendMode, ClipOp, Skia, type SkCanvas } from '@shopify/react-native-skia';
import type { GearLevels, GearPiece, Slot } from '../data/gear';
import { HAIR_COLORS, SKINS, type Look } from '../data/looks';
import { drawBackHair, drawFace } from './face';
import { BONE, fill, grad, line, radial, rect, round, shape, soft, solid, stain, STEEL, wear } from './pen.ts';
import { DEEP, DEEP_AT, METAL, suitChest, swapped, suitShoulder } from './deepgear.ts';
import { Atlas, put, vivid, type Box, type Ctx, type Sprite } from './sprites';

const RUBBER = '#1C262B', LEATHER = '#4A3324', BRASS = '#8A6B36', CLOTH = '#5F6766', GUN = '#4D5A60';
const HEAD_K = 0.275; // face.ts draws a head of 100 units
export const SOLE = 113; // from the middle of the spine to the ground

/** `alt` = the second item of the same level. */
type Piece = (c: SkCanvas, lv: number, alt?: boolean) => void;
const at = (c: SkCanvas, x: number, y: number, deg: number, k: number, draw: () => void) => { c.save(); c.translate(x, y); c.rotate(deg, 0, 0); c.scale(k, k); draw(); c.restore(); };
const rivets = (c: SkCanvas, dots: [number, number][], r = 1) => { for (const [x, y] of dots) { c.drawCircle(x + r * 0.3, y + r * 0.4, r, fill('#05090C', 0.7)); c.drawCircle(x, y, r * 0.85, fill('#93A0A3')); } };

/** Round body part: light on the back edge, dark on the front, no outline at the joints. */
function flesh(c: SkCanvas, svg: string, base: string, light: string, dark: string, w: number, muscle = '') {
  c.save();
  c.clipPath(shape(svg), ClipOp.Intersect, true);
  c.drawPaint(grad(-w, 0, w, 0, [light, base, base, dark], [0, 0.32, 0.55, 1]));
  if (muscle) { c.drawPath(shape(muscle), soft('#06080B', 1.3, 0.5, 2)); c.save(); c.translate(-2.2, -0.6); c.drawPath(shape(muscle), soft(light, 1.4, 0.35, 1.8)); c.restore(); }
  c.restore();
}

// ---------- Body ----------

const THIGH = 'M-10.5 -7 C-13 8 -11.5 24 -7.6 42 C-6 51 6.5 51 7.8 42 C10.5 28 12.5 10 10.5 -7 C6 -14 -6 -14 -10.5 -7 Z';
const SHIN = 'M-7.6 -3 C-12 9 -10 21 -5 38 C-4.2 45 4.4 45 5 38 C6.6 26 8 10 7.8 -3 C5 -9 -5 -9 -7.6 -3 Z';
const UPPER = 'M-7.6 -4 C-9.8 4 -6.2 12 -6.4 18 C-6.4 24 -4.6 28 -4.6 31 C-3.4 35.6 3.6 35.6 4.8 31 C5 26 7.6 20 7 13 C6.6 8 9 3 7.6 -4 C5 -10 -5 -10 -7.6 -4 Z';
const FORE = 'M-4.8 -1 C-7.6 6 -5.4 15 -3.2 27 C-2.6 30.6 2.6 30.6 3.3 27 C4.6 18 7 7 4.9 -1 C3.6 -5.4 -3.6 -5.4 -4.8 -1 Z';
const CHEST = {
  guy: 'M-12 5 C-13.5 -6 -18.5 -18 -20.5 -30 C-21.5 -40 -17 -45.5 -7 -48 L9 -48 C17 -46 22 -39 20.5 -28 C19 -17 14 -6 12.4 5 C8 9 -8 9 -12 5 Z',
  girl: 'M-11 5 C-12.5 -5 -16.5 -18 -17.5 -30 C-18 -39 -14 -45 -6 -47.5 L7 -47.5 C14 -45 17 -40 18 -32 C22 -25 20.5 -17 15 -13 C12.5 -7 11.5 -1 11.5 5 C7 8 -7 8 -11 5 Z',
};
const HIPS = {
  guy: 'M-12.2 -5 C-14 4 -15.4 12 -14.6 22 C-9 31 9 31 14 22 C15 12 13.8 4 12.6 -5 C8 -9 -8 -9 -12.2 -5 Z',
  girl: 'M-11.4 -5 C-15 3 -18 12 -17 22 C-10 31 9 31 15 22 C17 12 14.5 3 11.8 -5 C7 -9 -7 -9 -11.4 -5 Z',
};

const SUITS = [ // `plate` = the armor strapped over it
  { base: CLOTH, light: '#8E9794', dark: '#262C2D', plate: GUN }, // worn gray undersuit
  { base: '#22343B', light: '#54707A', dark: '#0A1318', plate: GUN }, // shorty wetsuit with steel plates
  { base: '#1A2A38', light: '#5A86A8', dark: '#080F16', plate: METAL[0].main }, // thick full wetsuit
  { base: '#231F2C', light: '#7A6C94', dark: '#0B0910', plate: METAL[1].main }, // drysuit
  { base: '#3A3426', light: '#A9966A', dark: '#14110A', plate: METAL[2].main }, // atmospheric suit
  { base: '#1E1416', light: '#8E4A3E', dark: '#090506', plate: METAL[3].main }, // Leviathan exosuit
  { base: '#2A4654', light: '#A9D8E8', dark: '#0C1A22', plate: METAL[4].main }, // Icebreaker armor
  { base: '#2A1A14', light: '#C0703A', dark: '#0A0504', plate: METAL[5].main }, // Magma shell
  { base: '#1E1830', light: '#8E74C8', dark: '#08060F', plate: METAL[6].main }, // armor of the drowned king
];
const suitOf = (lv: number, tint = 0) => { const s = SUITS[lv - 1], t = TINTS[tint]; return t ? { ...s, base: t[0], light: t[1], dark: t[2] } : s; };

// Suit colors earned with quests: they change the cloth, never the armor.
const TINTS: ([string, string, string] | null)[] = [null, ['#2E4238', '#7FA08C', '#0C1410'], ['#4A2A2C', '#A86A64', '#170B0C'], ['#24384E', '#6E9AC4', '#0A121C'], ['#46402E', '#A99C74', '#15130C'], ['#3A2A4A', '#9474B8', '#120C18'], ['#0E1114', '#5A646A', '#040506']];
/** A steel plate strapped over the suit. */
function plate(c: SkCanvas, svg: string, spots: [number, number][] = [], seed = 1, hex = GUN) {
  c.save(); c.translate(1, 1.4); c.drawPath(shape(svg), soft('#030608', 1.2, 0.7)); c.restore();
  solid(c, svg, hex, 5, { lit: 0.75, inside: () => { stain(c, [[6, -16, 7], [-9, -30, 5]], '#7A4526', 0.4); wear(c, [-22, -48, 44, 60], 34, '#B9C6C7', seed, 0.4, 0.8); wear(c, [-22, -48, 44, 60], 22, '#0A0F12', seed + 3, 0.5, 0.8); } });
  rivets(c, spots, 0.95);
}

function chest(c: SkCanvas, gear: GearLevels, look: Look) {
  const skin = SKINS[look.skin], s = suitOf(gear.suit, look.tint), body = CHEST[look.body];
  const girl = look.body === 'girl';
  // Neck
  flesh(c, girl ? 'M-5 -40 C-5 -50 -6 -56 -5 -62 H7 C7 -55 8 -50 9 -42 Z' : 'M-9 -40 C-7 -48 -7.5 -56 -6 -62 H8 C8.5 -55 10 -50 13 -42 Z', skin.base, skin.light, skin.shade, 9);
  c.drawPath(shape('M-5 -53 C0 -50 6 -50 9 -54'), soft('#06080B', 1.8, 0.7, 6)); // shadow of the chin
  if (gear.suit === 1) {
    flesh(c, body, skin.base, skin.light, skin.shade, 22);
    c.save();
    c.clipPath(shape(body), ClipOp.Intersect, true);
    solid(c, 'M-30 12 L-30 -27 C-20 -29 -15 -36 -14 -50 L-6 -50 C-4 -38 10 -37 13 -50 L19 -50 C17 -40 21 -31 30 -28 L30 12 Z', s.base, 6, { lit: 0.35, inside: () => {
      c.drawPath(shape('M-12 -30 C-6 -24 2 -24 4 -30 M4 -30 C8 -25 16 -25 19 -30 M3 -26 C3 -14 2 -4 2 6'), soft('#07090B', 1.8, 0.5, 2.4));
      c.drawPath(shape('M-16 -14 C-6 -10 6 -12 16 -8 M-14 -4 C-6 0 6 -2 13 1'), soft('#07090B', 1.2, 0.4, 1.6));
      stain(c, [[-8, -6, 7], [10, -20, 5]], '#3A3F3C', 0.5); wear(c, [-22, -46, 44, 54], 60, '#2B3030', 4, 0.35, 0.7);
      c.drawPath(shape('M6 -12 l7 5 M8 -13.5 l-2 3 M10.5 -11.5 l-2 3 M12.6 -9.5 l-2 3'), line('#1A1D1D', 0.8)); // stitched tear
    } });
    c.restore();
    c.drawPath(shape('M-14 -46 C-13 -36 -10 -32 -4 -32 M13 -47 C12 -38 9 -34 4 -33'), soft('#06080B', 0.8, 0.35, 1.2));
  } else {
    flesh(c, body, s.base, s.light, s.dark, 22);
    c.save();
    c.clipPath(shape(body), ClipOp.Intersect, true);
    c.drawPath(shape('M-14 -4 C-6 1 6 1 14 -4 M-13 1 C-6 5 6 5 13 1'), soft('#04080A', 1, 0.6, 1.6));
    plate(c, 'M-17 -38 C-8 -43 9 -43 18 -37 C20 -28 17 -20 13 -15 L3 -11 L-10 -15 C-16 -22 -18 -30 -17 -38 Z', [[-13, -36], [14, -35], [-9, -18], [10, -18], [3, -13.5]], 5, s.plate);
    c.drawPath(shape('M2 -41 L3 -12 M-15 -27 C-6 -23 10 -23 17 -27'), line('#0B1215', 1.1, 0.8));
    plate(c, 'M-9 -11 L12 -11 L10 -4 L-7 -4 Z', [], 8, s.plate);
    if (gear.suit > 2) suitChest(c, gear.suit);
    c.restore();
    c.drawPath(shape('M-8 -48 C-4 -44 6 -44 10 -48'), line('#0D161A', 3.4));
  }
  if (hasTank(gear)) c.drawPath(shape('M-15 -44 C-12 -30 -12 -14 -14 0 M14 -46 C17 -32 16 -14 12 0'), line('#15191A', 3.2)), c.drawPath(shape('M-15.6 -44 C-12.8 -30 -12.8 -14 -14.8 0 M13.3 -46 C16.2 -32 15.2 -14 11.2 0'), line('#4B5557', 0.8, 0.8)), c.drawRRect(round(12.6, -26, 5.4, 5, 0.8), fill('#7C898B'));
  if (gear.buoyancy > 0 && gear.alt?.buoyancy) second(c, 'buoyancy', gear.buoyancy);
  else if (gear.buoyancy > 2) DEEP.buoyancy(c, gear.buoyancy); else if (gear.buoyancy > 1) vest(c);
  if (gear.light === 1 || (gear.light > 1 && gear.alt?.light)) at(c, 13, gear.light > 1 ? -28 : -30, 8, gear.light > 1 ? 0.9 : 1, () => lightPiece(c, gear.light, gear.alt?.light));
  if (gear.computer > 1 && !gear.alt?.computer) { c.drawPath(shape('M-10 -44 C-12 -30 -8 -20 -3 -16'), line('#0C1113', 2)); at(c, -2, -12, 6, 0.82, () => computer(c, gear.computer)); }
}

function hips(c: SkCanvas, gear: GearLevels, look: Look) {
  const s = suitOf(gear.suit, look.tint);
  flesh(c, HIPS[look.body], s.base, s.light, s.dark, 17, 'M-10 14 C-4 20 6 20 12 14');
  if (gear.suit === 1) { c.save(); c.clipPath(shape(HIPS[look.body]), ClipOp.Intersect, true); wear(c, [-18, -8, 36, 38], 30, '#2B3030', 9, 0.35, 0.7); c.restore(); c.drawPath(shape('M-13.6 -2 C-6 2 7 2 14 -2'), line('#2B3030', 1.4)); }
  if (gear.buoyancy === 1 && !gear.alt?.buoyancy) belt(c, 1);
  else { c.drawPath(shape('M-14.6 2 C-6 6 7 6 14.8 2'), line('#12181B', 5)); c.drawPath(shape('M-14.6 0.6 C-6 4.6 7 4.6 14.8 0.6'), line('#4B5557', 0.7)); c.drawRRect(round(1.5, 1.6, 7, 6, 1), fill('#7C898B')); c.drawRRect(round(3.4, 3.2, 3.2, 2.8, 0.5), fill('#1B2224')); }
}

/** The chest and hips seen from behind: shown for a moment while the diver rolls over. */
function bodyBack(c: SkCanvas, gear: GearLevels, look: Look) {
  const skin = SKINS[look.skin], s = suitOf(gear.suit, look.tint);
  const k = look.body === 'girl' ? 0.86 : 1;
  flesh(c, 'M-7 -40 C-6 -48 -6 -56 -6 -62 H6 C6 -56 6 -48 7 -40 Z', skin.shade, skin.base, skin.shade, 7);
  c.save(); c.scale(k, 1);
  flesh(c, 'M-15 4 C-17 -8 -24 -22 -25 -36 C-24 -44 -14 -47 -7 -48 H7 C14 -47 24 -44 25 -36 C24 -22 17 -8 15 4 L17 22 C10 31 -10 31 -17 22 Z', s.base, s.light, s.dark, 25, 'M-10 -36 C-5 -28 -5 -22 -8 -16 M10 -36 C5 -28 5 -22 8 -16 M0 -40 V6 M-1 14 V27');
  c.drawPath(shape('M-16 4 C-6 7 6 7 16 4'), line('#12181B', 5));
  if (gear.suit > 1) plate(c, 'M-19 -40 C-8 -45 8 -45 19 -40 L14 -22 L0 -12 L-14 -22 Z', [[-15, -38], [15, -38], [0, -15]], 4, s.plate);
  if (gear.buoyancy > 1 && !gear.alt?.buoyancy) solid(c, 'M-18 -42 C-8 -46 8 -46 18 -42 C22 -26 20 -10 13 -2 C6 3 -6 3 -13 -2 C-20 -10 -22 -26 -18 -42 Z', '#33464A', 7);
  c.restore();
  if (hasTank(gear)) at(c, 0, -20, 0, 1, () => bottle(c, gear.breathing, gear.alt?.breathing));
}

function headBack(c: SkCanvas, gear: GearLevels, look: Look) {
  const skin = SKINS[look.skin], [dark, light] = HAIR_COLORS[look.hairColor];
  const bald = look.hair === 'bald';
  solid(c, 'M-30 -10 C-30 -40 -16 -51 0 -51 C16 -51 30 -40 30 -10 C28 14 20 36 12 46 H-12 C-20 36 -28 14 -30 -10 Z', skin.base, 13, { light: skin.light });
  if (!bald) solid(c, look.hair === 'afro' ? 'M-50 -28 C-50 -58 -24 -72 0 -72 C24 -72 50 -58 50 -28 C48 2 26 16 0 16 C-26 16 -48 2 -50 -28 Z' : 'M-34 -14 C-34 -44 -18 -56 0 -56 C18 -56 34 -44 34 -14 C32 10 22 28 0 30 C-22 28 -32 10 -34 -14 Z', dark, 10, { light, inside: () => c.drawPath(shape('M-18 -44 C-24 -20 -22 6 -14 24 M-6 -50 C-9 -20 -8 6 -4 28 M8 -50 C10 -20 10 6 6 28 M20 -42 C25 -20 23 4 15 22'), line(light, 1.4, 0.35)) });
  if (gear.mask > 0) c.drawPath(shape('M-34 -4 C-16 2 16 2 34 -4'), line('#0E1416', 8));
}

// ---------- Gear ----------

const steel = (c: SkCanvas, svg: string, seed: number, depth = 3, hex = GUN) => solid(c, svg, hex, depth, { lit: 0.75, inside: () => wear(c, [-40, -100, 110, 200], 170, '#B9C6C7', seed, 0.4, 0.7) });

/** The second item of each level (level 1, level 2). Same places on the body as the first. */
const SECOND: Record<Exclude<Slot, 'suit'>, [(c: SkCanvas) => void, (c: SkCanvas) => void]> = {
  breathing: [
    (c) => { // dented can on a rope
      solid(c, 'M-7 -8 C-7 -13 -4 -15 0 -15 C4 -15 7 -13 7 -8 L6.2 2 L7 6 V16 C7 19 4 20 0 20 C-4 20 -7 19 -7 16 Z', '#5E5A46', 5, { lit: 0.7, inside: () => { stain(c, [[4, 10, 6], [-4, -8, 5]], '#6E3D24', 0.7); wear(c, [-7, -15, 14, 35], 30, '#C9C5A8', 8, 0.4, 0.7); c.drawPath(shape('M7 -2 C3 0 3 4 7 6'), soft('#0A0C0A', 1, 0.8, 2)); } });
      c.drawPath(shape('M-8 -5 H8 M-8 12 H8'), line('#8A7A58', 2)); steel(c, 'M-3 -21 H3 V-14 H-3 Z', 2, 2, '#7C898B');
    },
    (c) => { // two tanks in a frame
      for (const x of [-5.6, 4.6]) solid(c, `M${x - 5} -16 C${x - 5} -23 ${x - 3} -25 ${x} -25 C${x + 3} -25 ${x + 5} -23 ${x + 5} -16 V24 C${x + 5} 27 ${x - 5} 27 ${x - 5} 24 Z`, x < 0 ? '#4C5659' : '#5E686B', 4, { lit: 0.8, inside: () => { stain(c, [[x, 16, 5]], '#6E3D24', 0.6); wear(c, [x - 5, -25, 10, 50], 28, '#C6D1D2', 5 + x, 0.4, 0.7); } });
      c.drawPath(shape('M-11 -8 H10 M-11 12 H10'), line('#0E1417', 4)); c.drawPath(shape('M-11 -9 H10 M-11 11 H10'), line('#7C898B', 1)); c.drawPath(shape('M-6 -26 V-31 H5 V-26'), line('#7C898B', 2.4)); steel(c, 'M-4 -35 H4 V-30 H-4 Z', 3, 2, '#30393C');
    },
  ],
  mask: [
    (c) => { // one big brass porthole
      c.drawPath(shape('M-38 -9 C-28 -5 -18 -4 -8 -4'), line('#1E1610', 7)); c.drawPath(shape('M-38 -11 C-28 -7 -18 -6 -8 -6'), line('#6A5138', 1.6));
      solid(c, 'M-11 -2 C-11 -14 0 -18 11 -17 C22 -17 30 -11 30 -2 C30 8 22 14 11 14 C0 14 -11 9 -11 -2 Z', BRASS, 5, { lit: 0.7, inside: () => { stain(c, [[24, 8, 8], [-6, 8, 6]], '#2F5D4A', 0.6); wear(c, [-12, -18, 44, 34], 40, '#F1DDA6', 4, 0.4, 0.8); } });
      c.drawOval(rect(-5, -12, 28.5, 20.5), fill('#0F0B07')); c.drawOval(rect(-3.4, -10.6, 25.4, 17.8), grad(-3, -10, 22, 8, ['#8FB0AE', '#2B474C', '#14272C'], [0, 0.45, 1])); c.drawPath(shape('M0 2 L10 -10 L14 -10 L3 5 Z'), fill('#E6EEEA', 0.35)); rivets(c, [[-7.6, -4], [-2, -13], [10, -15], [22, -12], [27, -2], [20, 9.6], [2, 10.4]], 1.3);
    },
    (c) => { // steel bars over the glass
      maskPiece(c, 2);
      const bars = shape('M-13 -3.4 C-2 -6 18 -6 31 -3.6 M-12 3 C-2 1 18 1 28 3 M-3 -13 C-4.6 -4 -4 4 -2 11 M8 -15 C7.4 -4 7.4 6 8.4 14 M19 -14.6 C19.6 -4 19.6 4 18.6 12.6'); c.drawPath(bars, line('#070B0D', 3.6)); c.drawPath(bars, line('#7C898B', 2.2)); c.save(); c.translate(-0.4, -0.5); c.drawPath(bars, line('#C6D1D2', 0.6, 0.8)); c.restore();
    },
  ],
  fins: [
    (c) => { // cracked old fin tied on with rope
      solid(c, 'M6 -3 C18 -5 32 -6 42 -8 L45 -2 L40 0 L46 4 L42 8 C30 9 18 9 6 9 Z', '#5B4A34', 4, { lit: 0.5, inside: () => { c.drawPath(shape('M14 0 L41 -4 M14 5 L42 5'), line('#1E140C', 1.2)); stain(c, [[34, 2, 6]], '#24301F', 0.6); wear(c, [6, -9, 40, 18], 34, '#B39A74', 7, 0.4, 0.8); } });
      solid(c, 'M-7 -9 C-2 -11 5 -10 8 -6 C15 -4 21 -3 22 1 L21 9 H-7.6 C-9.4 3 -9 -4 -7 -9 Z', '#33302A', 4, { lit: 0.5 }); c.drawPath(shape('M-9 -4 L9 0 M-9 -1 L10 3 M12 -4 L15 9 M15 -4 L18 9'), line('#A8926C', 1.5));
    },
    (c) => { // long narrow blades
      solid(c, 'M8 -3 C26 -5 50 -8 74 -13 L80 -9 L76 -5 L78 -1 C54 5 30 8 8 8 Z', '#3C4A50', 4, { lit: 0.85, inside: () => { c.drawPath(shape('M14 2 C36 0 56 -4 76 -8'), line('#0B1215', 2)); c.drawPath(shape('M14 0.8 C36 -1.2 56 -5.2 76 -9.2'), line('#A9B6B8', 0.8)); wear(c, [10, -13, 70, 22], 60, '#C6D1D2', 9, 0.35, 0.9); } });
      steel(c, 'M-9 -9 C-2 -12 6 -11 9 -7 C17 -5 24 -4 25 0 L24 9 H-9 C-11 3 -11 -4 -9 -9 Z', 4, 4, '#2A3438'); rivets(c, [[-5, -4], [4, -5], [18, 1], [12, 4]], 1.3);
    },
  ],
  light: [
    (c) => { // small signal lantern
      c.drawCircle(0, 4, 20, radial(0, 4, 20, ['#E0B45A88', '#E0B45A2A', '#E0B45A00'])); c.drawPath(shape('M-4 -7 C-4 -12 4 -12 4 -7'), line('#7C898B', 1.2));
      steel(c, 'M-5 -8 H5 L6 -4 H-6 Z', 2, 2); c.drawRRect(round(-4.6, -4, 9.2, 11, 1), grad(0, -4, 0, 7, ['#F6E2A8', '#C9822F'])); c.drawPath(shape('M-4.8 -4 V7 M0 -4 V7 M4.8 -4 V7'), line('#1B2224', 1.1)); steel(c, 'M-6 7 H6 V11 H-6 Z', 3, 2);
    },
    (c) => { // lamp bolted to a chest plate
      steel(c, 'M-9 -9 L9 -9 L10 9 L-10 9 Z', 3, 3, '#30393C'); rivets(c, [[-7, -7], [7, -7], [-7.6, 7], [7.6, 7]], 1); c.drawCircle(0, 0, 7.2, fill('#0B1012')); c.drawCircle(0, 0, 6.4, grad(-5, -5, 5, 5, ['#C6D1D2', '#56646A'])); c.drawCircle(0, 0, 4.8, radial(0, 0, 4.8, ['#FFF9E2', '#F0E2B0', '#C9A24A']));
    },
  ],
  weapon: [
    (c) => { // crowbar
      const bar = shape('M-1 26 V-30 C-1 -38 8 -39 9 -32 L9.4 -29'); c.drawPath(bar, line('#0B1012', 5.4)); c.drawPath(bar, line('#5B4A44', 3.8)); c.save(); c.translate(-0.9, -0.3); c.drawPath(bar, line('#B39A8C', 0.8, 0.8)); c.restore();
      steel(c, 'M-3 25 H1.4 L2.6 34 L-1 36 L-4 33 Z', 4, 2, '#7C6A60'); c.drawPath(shape('M-1 -6 V10'), line('#1A1310', 5)); c.drawPath(shape('M-3.4 -4 L1.4 -2 M-3.4 0 L1.4 2 M-3.4 4 L1.4 6 M-3.4 8 L1.4 10'), line('#6A5138', 0.9)); stain(c, [[-1, -22, 3], [-1, 18, 3]], '#8A4A28', 0.8);
    },
    (c) => { // boarding axe with a spike
      c.drawPath(shape('M0 34 C-1 10 1 -20 0 -50'), line('#0B1012', 5.4)); c.drawPath(shape('M0 34 C-1 10 1 -20 0 -50'), line('#5A4028', 4)); c.drawPath(shape('M-0.8 32 C-1.8 10 0.2 -20 -0.8 -48'), line('#A07C54', 0.8));
      steel(c, 'M-2.6 -52 L3 -53 C9 -57 14 -58 18 -57 C16 -48 16 -40 19 -31 C13 -32 7 -35 3 -39 L-2.6 -40 L-12 -45 Z', 6, 3, '#7C888A'); c.drawPath(shape('M17.4 -56 C15.6 -48 15.6 -40 18 -32'), line('#E2EAE8', 1.1)); c.drawPath(shape('M0 -7 V9 M0 24 V33'), line('#1A1310', 5)); c.drawPath(shape('M-2.4 -5 L2.4 -3 M-2.4 -1 L2.4 1 M-2.4 3 L2.4 5 M-2.4 7 L2.4 9'), line('#6A5138', 0.9));
    },
  ],
  buoyancy: [
    (c) => { // cork blocks on rope, over the chest
      c.drawPath(shape('M-14 -46 C-16 -36 -16 -24 -14 -12 M14 -46 C17 -36 17 -24 14 -12'), line('#7D6A48', 2.4));
      for (const [x, y] of [[-19, -36], [-19, -25], [-18, -14], [9, -37], [9.6, -26], [8, -15]]) solid(c, `M${x} ${y} L${x + 10} ${y - 1} L${x + 10.6} ${y + 9} L${x + 0.6} ${y + 9.6} Z`, '#7E6343', 3, { lit: 0.55, inside: () => { wear(c, [x, y, 10, 10], 12, '#33230F', x + y, 0.7, 0.9); } });
      c.drawPath(shape('M-20 -22 H21 M-19 -11 H19'), line('#A8926C', 1.7));
    },
    (c) => { // steel frame with ballast blocks
      const cage = shape('M-14 -47 L-17 -28 L-13 0 M13 -47 L18 -28 L13 0 M-17 -28 H18 M-15 -12 H15.6'); c.drawPath(cage, line('#070B0D', 6)); c.drawPath(cage, line('#59656A', 4)); c.save(); c.translate(-0.8, -0.8); c.drawPath(cage, line('#B9C6C7', 0.9, 0.7)); c.restore();
      for (const [x, y] of [[-13.6, -25], [3, -25], [-12, -9.6], [2, -9.6]]) steel(c, `M${x} ${y} H${x + 11} V${y + 11} H${x} Z`, x + 20, 3, '#454F52'); rivets(c, [[-16.6, -28], [18, -28], [-15, -12], [15.6, -12], [1, -28]], 1.7);
    },
  ],
  bag: [
    (c) => { // canvas sack tied with rope
      solid(c, 'M-7 -3 C-16 6 -15 26 -3 28 C10 30 16 12 7 -3 L10 -9 L4 -7 L0 -10 L-4 -7 L-10 -9 Z', '#6B5F47', 6, { lit: 0.45, inside: () => { stain(c, [[5, 20, 8], [-8, 8, 5]], '#2F2A1C', 0.6); wear(c, [-15, -8, 30, 36], 40, '#B3A47F', 5, 0.35, 0.8); c.drawPath(shape('M-3 2 C-8 10 -7 20 -2 26 M4 2 C8 10 7 18 4 24'), soft('#0E0B06', 1.2, 0.6, 1.8)); } }); c.drawPath(shape('M-7.6 -3 H7.6 M-7.6 -1 H7.6'), line('#A8926C', 1.5)); solid(c, 'M-4 10 H5 V18 H-4 Z', '#4A4231', 1.4, { lit: 0.4 });
    },
    (c) => { // riveted iron basket
      c.drawPath(shape('M-9 -5 C-8 -14 8 -14 9 -5'), line('#0B1012', 3.6)); c.drawPath(shape('M-9 -5 C-8 -14 8 -14 9 -5'), line('#7C898B', 2));
      c.drawPath(shape('M-12 -4 L-9 27 H9 L12 -4 Z'), fill('#0A1012', 0.8)); const bars = shape('M-12 -4 L-9 27 H9 L12 -4 M-7 -4 L-5.4 27 M-2.4 -4 L-1.8 27 M2.4 -4 L1.8 27 M7 -4 L5.4 27 M-11 8 H11 M-10 18 H10'); c.drawPath(bars, line('#070B0D', 3)); c.drawPath(bars, line('#6E5A4C', 1.9)); steel(c, 'M-13.4 -7 H13.4 V-1.6 H-13.4 Z', 5, 2); rivets(c, [[-10, -4.4], [0, -4.4], [10, -4.4]], 1.1);
    },
  ],
  gloves: [
    (c) => { // steel rings
      solid(c, GLOVE, '#4C5659', 3.4, { lit: 0.7, inside: () => { for (let y = -5; y < 16; y += 2.2) for (let x = -7; x < 7; x += 2.4) c.drawCircle(x + (Math.round(y / 2.2) % 2) * 1.2, y, 1, line('#B9C6C7', 0.5, 0.75)); } }); solid(c, 'M-6.6 -10 H6.6 L5.8 -3 H-5.8 Z', '#4A3A2A', 2.4, { lit: 0.4 });
    },
    (c) => { // armored gauntlet with studs
      solid(c, GLOVE, '#1A2124', 3.6, { lit: 0.6 }); for (const y of [-1, 3.4, 7.6]) steel(c, `M-5.6 ${y} L6 ${y - 0.6} L5.6 ${y + 4} L-4.4 ${y + 4.2} Z`, y + 3, 2.4, '#59656A'); steel(c, 'M-8.4 -13.6 L8.4 -13.6 L6.4 -1.6 H-6.4 Z', 5, 3.4, '#59656A'); rivets(c, [[-5.4, -10.6], [0, -10.6], [5.4, -10.6], [-4.4, -5], [4.4, -5]], 1.2);
    },
  ],
  computer: [
    (c) => { // heavy old watch
      c.drawRRect(round(-7.4, -2.6, 14.8, 5.2, 1), fill('#14191B')); steel(c, 'M-4 -5.8 H4 L6 -3 V3 L4 5.8 H-4 L-6 3 V-3 Z', 3, 2, '#7C898B'); c.drawCircle(0, 0, 4, fill('#10181B')); c.drawPath(shape('M0 0 V-3 M0 0 L2.2 1'), line('#C9E0B8', 0.8)); c.drawPath(shape('M0 -3.5 v0.7 M0 3.5 v-0.7 M-3.5 0 h0.7 M3.5 0 h-0.7'), line('#C9E0B8', 0.6));
    },
    (c) => { // compass on a strap
      c.drawRRect(round(-7.4, -2.8, 14.8, 5.6, 1), fill('#1E1610')); c.drawCircle(0, 0, 6.4, fill('#0F0B07')); c.drawCircle(0, 0, 5.8, grad(-5, -5, 5, 5, ['#C2A264', '#5A4420'])); c.drawCircle(0, 0, 4.5, fill('#1B2A2C')); c.drawPath(shape('M0 -4 L1.4 0 H-1.4 Z'), fill('#C2463A')); c.drawPath(shape('M0 4 L1.4 0 H-1.4 Z'), fill(BONE)); c.drawCircle(0, 0, 0.7, fill('#C2A264'));
    },
  ],
};
const second = (c: SkCanvas, slot: Exclude<Slot, 'suit'>, lv: number) => (lv > 2 ? DEEP[slot](c, lv, true) : SECOND[slot][lv - 1](c));

const foot: Piece = (c, lv, alt) => {
  if (alt) return second(c, 'fins', lv);
  if (lv > 2) return DEEP.fins(c, lv);
  if (lv === 1) {
    // Old rubber sea boots
    solid(c, 'M-7.6 -16 C-3 -18.5 4 -18.5 7.4 -16 L7.4 -4 C13 -2 21 -1 24.5 3 C26 5 26 7 25.4 8.4 H-8.4 C-9.6 2 -8.6 -8 -7.6 -16 Z', '#2B3437', 5, { lit: 0.6, inside: () => { c.drawPath(shape('M-9 -9 C-3 -7 4 -7 9 -9 M7 -3 C5 1 6 5 8 8'), line('#0B1012', 1.2)); stain(c, [[2, 5, 6], [19, 4, 4]], '#5A4632', 0.5); wear(c, [-9, -16, 34, 24], 26, '#7C898B', 3, 0.4, 0.7); } });
    c.drawRRect(round(-9, 6.4, 35, 3.8, 1), fill('#0C1113')); c.drawPath(shape('M-5 10.2 v-2 M0 10.2 v-2 M5 10.2 v-2 M10 10.2 v-2 M15 10.2 v-2 M20 10.2 v-2'), line('#3C474A', 1));
  } else if (lv > 1) {
    // Heavy black fins with a steel spine
    solid(c, 'M8 -4 C20 -5 36 -8 54 -11.5 L58 -9.6 L56.6 -3 L60 2 L55 8 C40 8 24 9 8 9 Z', '#20292D', 5, { lit: 0.6, inside: () => { c.drawPath(shape('M14 -1 L55 -7 M14 3 L57 1 M14 6.6 L54 6'), line('#070B0D', 1.4)); c.drawPath(shape('M14 -2 L55 -8 M14 2 L57 0'), line('#5A696D', 0.7)); wear(c, [16, -12, 50, 20], 36, '#8D9A9B', 6, 0.35, 0.9); } });
    solid(c, 'M-9 -9 C-2 -12 6 -11 9 -7 C17 -5 24 -4 25 0 L24 9 H-9 C-11 3 -11 -4 -9 -9 Z', RUBBER, 4, { lit: 0.6 });
    c.drawPath(shape('M-9 -3 C0 -7 8 -5 13 8'), line('#6B7779', 2.6)); rivets(c, [[-6, -3], [13, 5]], 1.3);
  }
};
function bareFoot(c: SkCanvas, look: Look) {
  const skin = SKINS[look.skin];
  solid(c, 'M-5 -8 C-2 -10 3 -10 5 -7 C9 -2 16 0 21 4 C23 6 23 8 21 9 H-6 C-8.6 5 -7 -2 -5 -8 Z', skin.base, 4, { light: skin.light, lit: 0.4, inside: () => c.drawPath(shape('M17 5 v4 M14 4.6 v3 M-4 6 C2 5 8 6 11 9'), soft('#06080B', 0.5, 0.45, 0.9)) });
}

const GLOVE = 'M-5 -5 C-2 -6.4 3 -6.4 5 -4.6 C6.6 1 6.4 7 5 11 C4 15 0.6 16.4 -1.6 14.6 C-3 12.4 -3 9.6 -3.4 7.4 C-6 8.4 -7.6 6.4 -6.8 3.4 C-6.4 0 -6 -3 -5 -5 Z';
function hand(c: SkCanvas, lv: number, look?: Look, alt?: boolean) {
  if (alt && lv > 0) return second(c, 'gloves', lv);
  if (lv > 2) return DEEP.gloves(c, lv);
  const skin = SKINS[look?.skin ?? 'light'];
  if (lv === 0) { solid(c, GLOVE, skin.base, 3.4, { light: skin.light, lit: 0.45, inside: () => c.drawPath(shape('M1 6 C0.8 9 0.6 12 0.4 15 M3.4 5.6 C3.4 9 3 12 2.4 14 M-3.4 7 C-3 4 -2 2 -1 1'), soft('#06080B', 0.4, 0.55, 0.8)) }); return; }
  if (lv === 1) {
    solid(c, GLOVE, '#6A5138', 3.6, { lit: 0.4, inside: () => { c.drawPath(shape('M1 6 C0.8 9 0.6 12 0.4 15 M3.4 5.6 L2.8 14 M-5 1 H5'), line('#1E140C', 0.9, 0.8)); wear(c, [-7, -5, 13, 20], 16, '#A68A66', 2, 0.4, 0.5); } });
    solid(c, 'M-6.6 -10 H6.6 L5.8 -3 H-5.8 Z', '#4A3A2A', 2.4, { lit: 0.4 });
  } else {
    solid(c, GLOVE, RUBBER, 3.6, { lit: 0.6 });
    solid(c, 'M-5.4 0 L5.6 0 L5.4 6 L-3 6 Z', GUN, 2.4, { lit: 0.8 }); rivets(c, [[-2.6, 3], [0.6, 3], [3.6, 3]], 0.9);
    solid(c, 'M-7 -12 H7 L6 -3 H-6 Z', GUN, 3, { lit: 0.7, inside: () => wear(c, [-7, -12, 14, 9], 10, '#B9C6C7', 4, 0.5, 0.5) });
  }
}

const belt: Piece = (c) => {
  // Lead weights on a cracked strap
  c.drawPath(shape('M-15.5 2 C-6 6 7 6 15.5 2'), line('#1A1512', 6.4)); c.drawPath(shape('M-15.5 -0.2 C-6 3.8 7 3.8 15.5 -0.2'), line('#5A4632', 0.8));
  for (const x of [-15, -6.4, 8.4]) solid(c, `M${x} -1 L${x + 7} 0 L${x + 7} 10 L${x + 0.4} 9 Z`, '#59646A', 3, { lit: 0.75, inside: () => { stain(c, [[x + 5, 8, 3]], '#7A4526', 0.5); wear(c, [x, -1, 7, 11], 6, '#B9C6C7', 3 + x, 0.4, 0.5); } });
  solid(c, 'M1.8 0.6 H7.4 V9 H1.8 Z', BRASS, 2, { lit: 0.6 }); c.drawRRect(round(3.4, 2.8, 2.4, 4, 0.4), fill('#15100B'));
};

/** Old inflatable vest with patched panels (level 2). */
function vest(c: SkCanvas) {
  const cloth = '#46483A';
  const half = (svg: string, seed: number) => solid(c, svg, cloth, 5, { lit: 0.45, inside: () => { stain(c, [[-12, -14, 6], [14, -30, 5]], '#23251D', 0.6); wear(c, [-22, -48, 44, 54], 40, '#1B1D16', seed, 0.4, 0.7); } });
  half('M-20 -30 C-21 -40 -16 -47 -9 -48 C-6 -40 -4 -30 -4 -18 L-4 1 C-9 4 -14 3 -16 -2 C-18 -10 -20 -20 -20 -30 Z', 4);
  half('M10 -48 C17 -47 22 -40 21 -28 C20 -16 18 -8 16 -1 C14 4 10 4 7 1 L7 -18 C8 -30 9 -40 10 -48 Z', 7);
  c.drawPath(shape('M-17 -34 L-5 -30 M-18 -20 L-5 -17 M-16 -8 L-5 -6 M20 -32 L9 -29 M19 -18 L8 -16'), line('#1D1F18', 1.1));
  c.drawPath(shape('M-5 -22 H8 M-5 -8 H8'), line('#15191A', 2.6)); c.drawRRect(round(-0.6, -24.4, 4.6, 4.8, 0.6), fill('#7C898B')); c.drawRRect(round(-0.6, -10.4, 4.6, 4.8, 0.6), fill('#7C898B'));
  c.drawPath(shape('M-13 -46 C-17 -38 -15 -30 -12 -26'), line('#0E1214', 2.2));
}

const bagPiece: Piece = (c, lv, alt) => {
  if (alt) return second(c, 'bag', lv);
  if (lv > 2) return DEEP.bag(c, lv);
  if (lv === 1) {
    // Net bag, half torn
    const net = 'M-9 -4 C-14 8 -12 24 -1 27 C11 27 14 9 9 -4 Z';
    c.save(); c.clipPath(shape(net), ClipOp.Intersect, true); c.drawPaint(fill('#20261F', 0.55));
    for (let i = -6; i < 8; i++) { c.drawLine(i * 4.4 - 14, -6, i * 4.4 + 12, 30, line('#7B7A62', 0.9)); c.drawLine(i * 4.4 + 14, -6, i * 4.4 - 12, 30, line('#5C5C49', 0.9)); }
    c.restore();
    c.drawPath(shape(net), line('#4A4A3A', 1.6)); solid(c, 'M-11 -7 H11 V-2.6 H-11 Z', '#55605F', 2, { lit: 0.6 });
  } else {
    solid(c, 'M-11 -6 C-16 8 -14 27 0 28 C14 27 16 8 11 -6 Z', '#4B4A38', 6, { lit: 0.45, inside: () => { c.drawPath(shape('M-15 8 C-6 12 6 12 15 8 M-13 18 C-5 22 5 22 13 18'), line('#1C1C14', 1.6)); stain(c, [[6, 20, 7], [-8, 4, 5]], '#24241A', 0.6); wear(c, [-15, -6, 30, 34], 34, '#8B8A6E', 5, 0.3, 0.7); } });
    solid(c, 'M-12.6 -9.6 H12.6 V-4 H-12.6 Z', GUN, 2.4, { lit: 0.8 }); c.drawPath(shape('M-6 -5 V26 M6 -5 V26'), line('#1E1A14', 2.2)); rivets(c, [[-6, 6], [6, 6]], 1.2);
  }
};

const bottle: Piece = (c, lv, alt) => {
  if (alt) return second(c, 'breathing', lv);
  if (lv > 2) return DEEP.breathing(c, lv);
  // Scratched steel tank on the back
  solid(c, 'M-7.6 -18 C-7.6 -25 -4 -27 0 -27 C4 -27 7.6 -25 7.6 -18 V23 C7.6 26 5 27 0 27 C-5 27 -7.6 26 -7.6 23 Z', '#56645F', 6, { lit: 0.75, inside: () => { c.drawRect(rect(-9, -12, 18, 5), fill('#6E3D24')); stain(c, [[4, 14, 6], [-4, -20, 5]], '#6E3D24', 0.45); wear(c, [-8, -26, 16, 52], 40, '#B9C6C7', 4, 0.4, 0.8); } });
  c.drawPath(shape('M-8 2 H8 M-8 15 H8'), line('#14191B', 2.6));
  solid(c, 'M-3 -33 H3 V-26 H-3 Z', '#7C898B', 2, {}); solid(c, 'M-6.4 -35.4 H2 V-31.6 H-6.4 Z', '#30393C', 1.6, { lit: 0.6 });
};

const mouthpiece: Piece = (c, lv) => {
  // In head units (see face.ts)
  if (lv === 1) {
    const tube = shape('M17 29 C6 40 -20 34 -25 12 C-28 -8 -27 -40 -30 -70');
    c.drawPath(tube, line('#0A0E10', 9.6)); c.drawPath(tube, line('#3B474B', 7.4)); c.save(); c.translate(-1.8, -0.6); c.drawPath(tube, line('#8D9A9B', 1.6, 0.7)); c.restore();
    c.drawPath(shape('M-28.4 -44 L-29.8 -68'), line('#6E3D24', 8)); c.drawPath(shape('M-30 -8 L-22 -9 M-29.6 -14 L-23 -15'), line('#0E1214', 2.6));
    solid(c, 'M7 23 H25 C27 28 26 33 23 35 H9 C6 32 6 27 7 23 Z', RUBBER, 4, { lit: 0.6 });
  } else {
    solid(c, 'M4 22 C10 17 24 17 27 22 C30 28 28 36 24 39 C17 42 9 41 5 37 C2 32 2 26 4 22 Z', RUBBER, 5, { lit: 0.7 });
    c.drawCircle(16.5, 29.5, 7.4, fill('#0A0F11')); c.drawCircle(16.5, 29.5, 6.2, grad(12, 23, 21, 36, ['#8D9A9B', '#39464A'])); c.drawPath(shape('M12.6 27.6 H20.4 M12 30 H21 M13 32.4 H20'), line('#0E1214', 1.1)); rivets(c, [[7, 25], [7, 34], [25.4, 26]], 1.2);
  }
};

const maskPiece: Piece = (c, lv, alt) => {
  if (alt) return second(c, 'mask', lv);
  if (lv > 2) return DEEP.mask(c, lv);
  if (lv === 1) {
    // Brass work goggles, fogged and cracked
    c.drawPath(shape('M-38 -10 C-28 -6 -18 -4 -10 -3'), line('#1E1610', 6)); c.drawPath(shape('M-38 -12 C-28 -8 -18 -6 -10 -5'), line('#6A5138', 1.4));
    for (const [x, r] of [[1.4, 9.4], [22.6, 6.8]] as const) {
      c.drawOval(rect(x - r, -10.4, r * 2, 20), fill('#0F0B07')); c.drawOval(rect(x - r + 1, -9.6, r * 2 - 2, 18.4), grad(x - r, -10, x + r, 10, ['#C2A264', '#5A4420']));
      c.drawOval(rect(x - r + 2.6, -7.8, r * 2 - 5.2, 14.8), fill('#1B2A2C', 0.92)); c.drawOval(rect(x - r + 2.6, -7.8, r * 2 - 5.2, 14.8), grad(x - r, -8, x + r, 8, ['#C9DAD6AA', '#6F8A8944', '#1B2A2C00']));
    }
    c.drawPath(shape('M-4 -5 L0 -1 L-1.6 3 M0 -1 L4 1'), line('#E6EEEA', 0.7, 0.8)); c.drawPath(shape('M10.6 -1 L16 -1'), line('#5A4420', 3.4));
  } else {
    c.drawPath(shape('M-38 -8 C-28 -4 -20 -4 -11 -4'), line('#0C1113', 7.4)); c.drawPath(shape('M-38 -10.6 C-28 -6.6 -20 -6.6 -11 -6.6'), line('#4B5557', 1.2)); c.drawRRect(round(-19, -8.4, 6, 8, 1), fill('#7C898B'));
    solid(c, 'M-12 -11 C-4 -16 20 -16 30 -12 C32.6 -4 31 5 27.6 9 C22 11 21 15 16.6 15.4 C11 15.4 8 11 2 11 C-6 11 -11 8 -13 2 C-14 -3 -13.4 -8 -12 -11 Z', '#151D20', 4, { lit: 0.8 });
    const glass = 'M-8.6 -8.4 C-1 -12 19 -12 27 -9 C28.6 -4 27.6 2 25 5.4 C20 6.6 19 10 16 10.4 C12 10 9 7 2.6 7 C-3 7 -7.6 5 -9.2 1 C-10 -3 -9.6 -6 -8.6 -8.4 Z';
    c.drawPath(shape(glass), fill('#14272C', 0.62)); c.save(); c.clipPath(shape(glass), ClipOp.Intersect, true);
    c.drawPath(shape('M-12 8 L4 -14 L10 -14 L-6 10 Z M8 10 L22 -14 L24 -14 L11 10 Z'), fill('#BFD6D6', 0.3)); c.restore();
    c.drawPath(shape(glass), line('#5E6D71', 1.1)); rivets(c, [[-11, -8], [-12, 3], [29, -9]], 1);
  }
};

const lightPiece: Piece = (c, lv, alt) => {
  if (alt) return second(c, 'light', lv);
  if (lv > 2) return DEEP.light(c, lv);
  if (lv === 1) {
    c.drawCircle(0, 4, 17, radial(0, 4, 17, ['#B9C46A88', '#B9C46A2A', '#B9C46A00']));
    c.drawRRect(round(-2.2, -5, 4.4, 16, 2), fill('#C6CC84')); c.drawRRect(round(-1, -4, 1.4, 14, 0.6), fill('#F1F2CE')); c.drawRRect(round(-2.8, -7, 5.6, 4, 0.8), fill('#2A3335')); c.drawRRect(round(-2.8, 8.6, 5.6, 3, 0.8), fill('#2A3335'));
  } else {
    // Torch: shines along +y
    c.drawPath(shape('M-5 19 L-32 104 H32 L5 19 Z'), grad(0, 18, 0, 100, ['#F0E2B07A', '#F0E2B000']));
    solid(c, 'M-3.6 -8 H3.6 V9 L6.4 13 V20 H-6.4 V13 L-3.6 9 Z', '#38444A', 3, { lit: 0.8, inside: () => { c.drawPath(shape('M-4 -4 H4 M-4 0 H4 M-4 4 H4'), line('#0E1417', 1.2)); wear(c, [-6, -8, 12, 28], 12, '#B9C6C7', 5, 0.5, 0.5); } });
    c.drawOval(rect(-5.6, 18, 11.2, 3.6), fill('#F4EBCB'));
  }
};

const weapon: Piece = (c, lv, alt) => {
  if (alt) return second(c, 'weapon', lv);
  if (lv > 2) return DEEP.weapon(c, lv);
  // Held at (0, 0), pointing up
  if (lv === 1) {
    solid(c, 'M-2.8 -4 L-3 -20 C-2.6 -26 0 -31 2.4 -33 C3.4 -26 3.2 -14 2.8 -4 Z', '#8D999B', 2.6, { lit: 0.9, inside: () => { c.drawPath(shape('M0.6 -28 L0.4 -6'), line('#3A4548', 1)); stain(c, [[0, -10, 3]], '#7A4526', 0.6); wear(c, [-3, -30, 6, 26], 10, '#E2EAE8', 3, 0.6, 0.5); } });
    c.drawPath(shape('M-3 -13 l-1.4 1.4 l1.4 1.4 l-1.4 1.4 l1.4 1.4'), line('#59646A', 1)); c.drawRRect(round(-5, -5, 10, 2.8, 0.8), fill('#59646A'));
    solid(c, 'M-2.6 -2.4 H2.6 L3 10 C2 12 -2 12 -3 10 Z', LEATHER, 2, { lit: 0.4, inside: () => c.drawPath(shape('M-4 1 L4 3 M-4 4 L4 6 M-4 7 L4 9'), line('#1B110A', 0.9)) });
  } else {
    c.drawPath(shape('M0 52 V-70'), line('#0B1012', 4.4)); c.drawPath(shape('M0 52 V-70'), line('#56646A', 3)); c.drawPath(shape('M-0.7 50 V-68'), line('#A9B6B8', 0.7));
    solid(c, 'M0 -100 L4.6 -82 L2 -84 L2 -70 H-2 L-2 -84 L-4.6 -82 Z', '#9AA6A8', 2.4, { lit: 0.9 });
    c.drawPath(shape('M-2 -73 L-6 -66 M2 -73 L6 -66'), line('#7C898B', 1.6)); c.drawPath(shape('M0 -70 V-60 M0 -7 V9'), line(LEATHER, 4.4)); c.drawPath(shape('M-2 -5 L2 -3 M-2 0 L2 2 M-2 5 L2 7 M-2 -67 L2 -65 M-2 -63 L2 -61'), line('#1B110A', 0.9)); c.drawPath(shape('M0 52 C-5 58 5 62 0 68 C-3 64 -3 58 0 52'), line('#1E1A14', 1.8));
  }
};

const computer: Piece = (c, lv, alt) => {
  if (alt) return second(c, 'computer', lv);
  if (lv > 2) return DEEP.computer(c, lv);
  if (lv === 1) {
    c.drawRRect(round(-7, -2.2, 14, 4.4, 1), fill('#1E1610')); c.drawCircle(0, 0, 5.4, fill('#0F0B07')); c.drawCircle(0, 0, 4.8, grad(-4, -4, 4, 4, ['#C2A264', '#5A4420'])); c.drawCircle(0, 0, 3.6, fill(BONE)); c.drawLine(0, 0, 1.8, -2, line('#7A1F18', 0.9)); c.drawPath(shape('M-2.6 0 h0.8 M0 -2.6 v0.8 M1.9 0.4 h0.7'), line('#1B1512', 0.6));
  } else {
    solid(c, 'M-6.4 -10 L6.4 -10 L7.4 -7 V8 L5 11 H-5 L-7.4 8 V-7 Z', '#262F32', 3, { lit: 0.8, inside: () => wear(c, [-7, -10, 14, 21], 14, '#8D9A9B', 6, 0.4, 0.5) });
    c.drawCircle(0, -3.4, 4.6, fill('#C9C5B2')); c.drawCircle(0, -3.4, 4.6, line('#7C898B', 1)); c.drawPath(shape('M0 -7 L1.4 -3.4 L0 0.2 L-1.4 -3.4 Z'), fill('#2A1512')); c.drawPath(shape('M0 -7 L1.4 -3.4 H-1.4 Z'), fill('#9A3A2E')); c.drawRRect(round(-4, 3.6, 8, 4, 0.6), fill('#0B1417')); c.drawPath(shape('M-2.6 5.6 h3.4'), line('#8FC0B4', 1));
  }
};

/** Everything worn on the head, in head units. */
function head(c: SkCanvas, gear: GearLevels, look: Look, open: boolean) {
  drawFace(c, look, open, gear.breathing > 0);
  if (gear.mask > 0) maskPiece(c, gear.mask, gear.alt?.mask);
  if (gear.breathing > 0 && !helmet(gear)) mouthpiece(c, hasTank(gear) ? 2 : 1);
}

/** Masked head for the picture on the phone's home screen. */
export const drawIconHead = (c: SkCanvas, look: Look) => head(c, { mask: 2, breathing: 2 } as unknown as GearLevels, look, true);

/** Air on the back, not just a snorkel. */
/** Level 6 masks and the iron helmet cover the whole head. */
const helmet = (gear: GearLevels) => gear.mask === 6 || gear.mask > 7 || (gear.mask === 4 && !!gear.alt?.mask);
const hasTank = (gear: GearLevels) => gear.breathing > 1 || (gear.breathing === 1 && !!gear.alt?.breathing);
const holdsTorch = (gear: GearLevels) => gear.light > 1 && !gear.alt?.light;

// ---------- Ready-made parts ----------

interface Side { thigh: Sprite; shin: Sprite; upper: Sprite; fore: Sprite; foot: Sprite; hand: Sprite }
export interface DiverParts {
  atlas: Atlas; gear: GearLevels; near: Side; far: Side;
  chest: Sprite; hips: Sprite; bodyBack: Sprite; head: Sprite; blink: Sprite; headBack: Sprite;
  backHair: Sprite | null; bottle: Sprite | null; bag: Sprite | null; weapon: Sprite | null; gauge: Sprite | null; beam: Sprite | null;
}

// Which parts look different when one kind of gear changes
const TOUCHES: Record<Exclude<Slot, 'suit'>, string[]> = {
  breathing: ['chest', 'bodyBack', 'head', 'blink', 'bottle'], mask: ['head', 'blink'], fins: ['foot'], light: ['chest', 'hand', 'beam'], weapon: ['weapon'],
  buoyancy: ['chest', 'hips', 'bodyBack'], bag: ['bag'], gloves: ['hand'], computer: ['chest', 'gauge'],
};

/**
 * Every moving part of one diver, drawn once. Make a new set only when the look or the gear changes.
 * `like` = a finished diver (same look and size) that differs only in the slot `changed`: its other parts are used again.
 */
export function bakeDiver(gear: GearLevels, look: Look, res: number, like?: DiverParts, changed?: Slot): DiverParts {
  const atlas = new Atlas(res > 1.6 ? 2048 : 1024);
  const skin = SKINS[look.skin], s = suitOf(gear.suit, look.tint);
  const part = (key: string, box: Box, draw: (c: SkCanvas) => void) =>
    (like && changed && changed !== 'suit' && !TOUCHES[changed].some((k) => key.startsWith(k)) && like.atlas.get(key)) || atlas.bake(key, box, res, draw);
  const thin = look.body === 'girl' ? 0.84 : 1;
  const shaded = (hex: string, far: boolean) => { // the far arm and leg are in shadow
    if (!far) return hex;
    const n = parseInt(hex.slice(1), 16);
    return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * 0.56 + [4, 8, 11][i]).toString(16).padStart(2, '0')).join('')}`;
  };
  const side = (far: boolean) => {
    const col = (o: { base: string; light: string; shade?: string; dark?: string }) => [shaded(o.base, far), shaded(o.light, far), shaded(o.dark ?? o.shade!, far)] as const;
    const limb = (key: string, svg: string, len: number, on: { base: string; light: string; shade?: string; dark?: string }, muscle: string, more?: (c: SkCanvas) => void) => part(`${key}${far}`, [-15, -16, 30, len + 26], (c) => {
      c.scale(thin, 1);
      flesh(c, svg, ...col(on), 10, muscle);
      more?.(c);
    });
    const dim = (c: SkCanvas, svg: string) => { if (far) c.drawPath(shape(svg), fill('#060C10', 0.42)); };
    const worn = gear.suit === 1;
    return {
      thigh: limb('thigh', THIGH, 44, s, '', (c) => {
        if (worn) { // skin below the torn hem
          c.save(); c.clipPath(shape('M-20 27 L-8 30 L-3 26 L3 31 L9 27 L20 29 V60 H-20 Z'), ClipOp.Intersect, true); flesh(c, THIGH, ...col(skin), 10, 'M2 24 C5 32 4 38 1 43 M-5 40 C-2 37 3 37 6 40'); c.restore();
          c.drawPath(shape('M-11 27 L-8 30 L-3 26 L3 31 L9 27'), line('#1B2021', 1.1)); c.save(); c.clipPath(shape(THIGH), ClipOp.Intersect, true); wear(c, [-12, -10, 24, 36], 24, '#2B3030', 5, 0.35, 0.7); c.restore();
        } else { const p = 'M-8 6 C-3 3 5 3 9 6 L8 26 C4 30 -3 30 -7 26 Z'; plate(c, p, [[-5, 9], [6, 9], [0.6, 26]], 6, s.plate); dim(c, p); c.drawPath(shape('M-11 12 C-4 15 5 15 11 12'), line('#0C1113', 2)); }
      }),
      shin: limb('shin', SHIN, 42, worn ? skin : s, worn ? 'M-2 3 C-5 12 -4 20 -1 27 M3 4 C4 14 3 24 2 34 M-4 0 C-1 2 3 2 6 0' : '', worn ? undefined : (c) => { const p = 'M-3 1 C2 -3 8 -2 8.4 3 L6.4 28 C4 32 0 31 -1.6 28 Z'; plate(c, p, [[2.6, 3], [2.4, 26]], 7, s.plate); dim(c, p); }),
      upper: limb('upper', UPPER, 32, worn ? skin : s, 'M5 4 C2 8 -3 9 -7 7 M3 10 C1 15 1 21 2 26 M-3 12 C-4 18 -3 23 -1 27', worn ? undefined : (c) => { const p = 'M-10 -9 C-4 -14 6 -14 10.5 -8 L10 8 C4 13 -5 13 -10 8 Z'; plate(c, p, [[-6.6, 4], [6.6, 4], [0, -9]], 9, s.plate); c.drawPath(shape('M-10 0 C-4 4 5 4 10 0'), line('#0B1215', 1.1, 0.8)); suitShoulder(c, gear.suit); dim(c, p); }),
      fore: limb('fore', FORE, 28, worn ? skin : s, 'M-1 1 C-3 8 -2 14 0 21 M3 3 C4 9 3 15 2 20', worn ? undefined : (c) => c.drawPath(shape('M-7 7 C-2 9 3 9 7 7 M-6 15 C-2 17 3 17 6 15'), line('#04080A', 1, 0.7))),
      foot: part(`foot${far}`, [-12, -20, 94, 33], (c) => { if (gear.fins > 0) foot(c, gear.fins, gear.alt?.fins); else bareFoot(c, look); if (far) { const p = Skia.Paint(); p.setColor(Skia.Color('#060C10')); p.setAlphaf(0.4); p.setBlendMode(BlendMode.SrcATop); c.drawPaint(p); } }),
      hand: part(`hand${far}`, far && holdsTorch(gear) ? [-36, -14, 72, 130] : [-9, -14, 18, 32], (c) => {
        if (far && holdsTorch(gear)) at(c, 1, 8, 0, 1, () => lightPiece(c, gear.light));
        hand(c, gear.gloves, look, gear.alt?.gloves);
      }),
    };
  };
  const headBox: Box = [-20, -23, 40, 44];
  const face = (key: string, open: boolean) => part(key, headBox, (c) => { c.scale(HEAD_K, HEAD_K); head(c, gear, look, open); });
  return {
    atlas, gear,
    near: side(false),
    far: side(true),
    chest: part('chest', [-26, -66, 52, 78], (c) => chest(c, gear, look)),
    hips: part('hips', [-21, -12, 42, 46], (c) => hips(c, gear, look)),
    bodyBack: part('bodyBack', [-28, -64, 56, 98], (c) => bodyBack(c, gear, look)),
    head: face('head', true),
    blink: face('blink', false),
    headBack: part('headBack', headBox, (c) => { c.scale(HEAD_K, HEAD_K); headBack(c, gear, look); }),
    backHair: !helmet(gear) && ['straight', 'wavy', 'ponytail', 'locs', 'cornrows'].includes(look.hair) ? part('hair', [-19, -11, 22, 38], (c) => { c.scale(HEAD_K, HEAD_K); drawBackHair(c, look); }) : null,
    bottle: hasTank(gear) ? part('bottle', [-13, -37, 26, 66], (c) => bottle(c, gear.breathing, gear.alt?.breathing)) : null,
    bag: gear.bag > 0 ? part('bag', [-17, -15, 34, 46], (c) => bagPiece(c, gear.bag, gear.alt?.bag)) : null,
    weapon: gear.weapon > 0 ? part('weapon', [-14, -102, 36, 172], (c) => weapon(c, gear.weapon, gear.alt?.weapon)) : null,
    gauge: gear.computer > 0 && (gear.computer === 1 || gear.alt?.computer) ? part('gauge', [-8, -7, 16, 14], (c) => computer(c, gear.computer, gear.alt?.computer)) : null,
    beam: gear.light > 1 && gear.alt?.light ? part('beam', [-34, 0, 68, 110], (c) => c.drawPath(shape('M-4 2 L-30 106 H30 L4 2 Z'), grad(0, 2, 0, 104, ['#F0E2B07A', '#F0E2B000']))) : null,
  };
}


// ---------- Moving ----------

/** Angles in degrees. Limbs: 0 = straight down the body, positive = toward the front. */
export interface Pose {
  turn: number; // rotation of the whole body: 0 = upright, 90 = lying to the right
  face: number; // 1 = faces right, -1 = faces left, between = rolling over
  chest: number; hips: number; head: number; // positive = bends forward
  nearArm: [upper: number, fore: number]; farArm: [upper: number, fore: number];
  nearLeg: [thigh: number, shin: number, foot: number]; farLeg: [thigh: number, shin: number, foot: number];
  hand: number; weapon: number;
  hair: number; bag: number; strap: number; // how far loose things swing
  breath: number; // chest size, around 1
  blink: boolean;
}

const RAD = Math.PI / 180;
const CORD_DARK = vivid('#0E1416'), CORD_LIGHT = vivid('#6E7B80', 0.8);
const P = { x: 0, y: 0 };

/** Draws the diver around (0, 0) = the middle of the spine. */
export function drawDiver(ctx: Ctx, d: DiverParts, p: Pose) {
  const f = p.face, side = f < 0 ? -1 : 1, wide = Math.abs(f);
  const spread = (1 - wide) * 8; // shoulders and hips get wider while the back turns to us
  ctx.save();
  ctx.rotate(p.turn * RAD);

  // A point `x` forward and `y` down from a joint that is bent by `deg`
  const from = (ox: number, oy: number, x: number, y: number, deg: number) => {
    const s = Math.sin(deg * RAD), c = Math.cos(deg * RAD);
    P.x = ox + (x * c - y * s) * f; P.y = oy + x * s + y * c;
  };
  const place = (s: Sprite, x: number, y: number, deg: number, sx = 1, sy = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.atan2(Math.sin(deg * RAD) * f, Math.cos(deg * RAD)));
    ctx.scale(side * sx, sy);
    put(ctx, s);
    ctx.restore();
  };
  /** Two bones and an end piece. Bones that point toward us look shorter. */
  const chain = (x: number, y: number, a: number, la: number, b: number, lb: number, up: Sprite, low: Sprite, end: Sprite, endDeg: number, endWide: number) => {
    const vx = Math.sin(a * RAD) * f, vy = Math.cos(a * RAD), wx = Math.sin(b * RAD) * f, wy = Math.cos(b * RAD);
    const kx = x + vx * la, ky = y + vy * la;
    const ex = kx + wx * lb, ey = ky + wy * lb;
    place(end, ex, ey, endDeg, endWide);
    place(low, kx, ky, b, 1, Math.max(0.55, Math.hypot(wx, wy)));
    place(up, x, y, a, 1, Math.max(0.55, Math.hypot(vx, vy)));
    P.x = ex; P.y = ey;
  };

  const c = -p.chest, h = p.hips; // chest leans forward = its top moves forward
  from(0, 0, 0, -50, -c); const neckX = P.x, neckY = P.y;
  from(0, 0, -9, -39, -c); const nearX = P.x - spread, nearY = P.y;
  from(0, 0, 10, -39, -c); const farX = P.x + spread, farY = P.y;
  from(0, 0, -5, 19, -h); const hipNX = P.x - spread * 0.5, hipNY = P.y;
  from(0, 0, 5, 19, -h); const hipFX = P.x + spread * 0.5, hipFY = P.y;
  const endWide = Math.max(0.45, wide);

  // Behind the body
  chain(farX, farY, p.farArm[0], 32, p.farArm[1], 28, d.far.upper, d.far.fore, d.far.hand, p.farArm[1] + p.hand, 1);
  chain(hipFX, hipFY, p.farLeg[0], 44, p.farLeg[1], 42, d.far.thigh, d.far.shin, d.far.foot, p.farLeg[2], endWide);
  if (d.bottle && wide > 0.3) { from(0, 0, -22, -18, -c); place(d.bottle, P.x, P.y, c, wide); }
  if (d.bag) { from(0, 0, -15, 10, -h); place(d.bag, P.x, P.y, p.bag, endWide); }
  if (d.backHair) { from(neckX, neckY, 2, -14, p.head - c); place(d.backHair, P.x, P.y, -(p.head - c) + p.hair, endWide); }

  if (wide > 0.3) {
    ctx.globalAlpha = Math.min(1, (wide - 0.3) / 0.32);
    place(d.hips, 0, 0, -h, 0.55 + 0.45 * wide);
    ctx.globalAlpha = 1;
  }
  chain(hipNX, hipNY, p.nearLeg[0], 44, p.nearLeg[1], 42, d.near.thigh, d.near.shin, d.near.foot, p.nearLeg[2], endWide);
  if (wide < 0.62) place(d.bodyBack, 0, 0, c, 1, 1);
  if (wide > 0.3) {
    ctx.globalAlpha = Math.min(1, (wide - 0.3) / 0.32);
    place(d.chest, 0, 0, c, (0.55 + 0.45 * wide) * p.breath, p.breath);
    ctx.globalAlpha = 1;
  }
  if (d.beam && wide > 0.3) { from(0, 0, 15, -28, -c); ctx.globalAlpha = wide; place(d.beam, P.x, P.y, 62 + c + 2.6 * Math.max(0, -12 - p.head)); ctx.globalAlpha = 1; }
  from(neckX, neckY, 3, -15.5, p.head - c);
  if (wide < 0.62) place(d.headBack, P.x, P.y, c - p.head);
  if (wide > 0.3) {
    ctx.globalAlpha = Math.min(1, (wide - 0.3) / 0.32);
    place(p.blink ? d.blink : d.head, P.x, P.y, c - p.head, 0.6 + 0.4 * wide);
    ctx.globalAlpha = 1;
  }

  // Loose air hose from the bottle over the shoulder to the mouth, and a strap end at the hip
  const cord = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, width: number, color: string) => {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2);
    ctx.lineCap = 'round'; ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
  };
  if (d.bottle && wide > 0.45) {
    const swing = p.strap * 0.16;
    from(0, 0, -20, -52, -c); const hx = P.x, hy = P.y;
    from(neckX, neckY, 13, -8, p.head - c); const mx = P.x, my = P.y;
    from(0, 0, 2 + swing, -58 + swing, -c);
    cord(hx, hy, P.x, P.y + 14, mx, my, 3.4, CORD_DARK); cord(hx, hy, P.x, P.y + 13.4, mx, my, 1.1, CORD_LIGHT);
  }
  if (d.bag) {
    from(0, 0, -11, 9, -h); const sx = P.x, sy = P.y;
    const a = p.strap * RAD * 1.1, b = p.strap * RAD * 1.9;
    const mx = sx - (3 + Math.sin(a) * 10) * f, my = sy + Math.cos(a) * 10;
    cord(sx, sy, mx, my, mx - Math.sin(b) * 9 * f, my + Math.cos(b) * 9, 2.6, CORD_DARK);
  }

  // Near arm on top, holding the weapon
  if (d.weapon) {
    const [a, b] = p.nearArm;
    const hx = nearX + (Math.sin(a * RAD) * 32 + Math.sin(b * RAD) * 28 + Math.sin((b + p.hand) * RAD) * 7) * f;
    const hy = nearY + Math.cos(a * RAD) * 32 + Math.cos(b * RAD) * 28 + Math.cos((b + p.hand) * RAD) * 7;
    place(d.weapon, hx, hy, p.weapon);
  }
  chain(nearX, nearY, p.nearArm[0], 32, p.nearArm[1], 28, d.near.upper, d.near.fore, d.near.hand, p.nearArm[1] + p.hand, 1);
  if (d.gauge) place(d.gauge, P.x - Math.sin(p.nearArm[1] * RAD) * 6 * f, P.y - Math.cos(p.nearArm[1] * RAD) * 6, p.nearArm[1]);
  ctx.restore();
}

// ---------- Icons ----------

// Where the middle of each piece is, and how much to enlarge it to fill a 100 x 100 box.
const ICONS: Record<Slot, { draw: Piece; at: [number, number, number][] }> = {
  suit: { draw: (c, lv) => { const look = { body: 'guy', skin: 'light' } as Look, gear = { suit: lv } as GearLevels; const s = suitOf(lv);
    for (const x of [-7, 8]) flesh(c, `M${x - 9} 18 L${x - 8} 40 H${x + 8} L${x + 9} 18 Z`, s.base, s.light, s.dark, 16);
    if (lv > 1) for (const x of [-20, 21]) at(c, x, -36, x < 0 ? 14 : -14, 0.9, () => { flesh(c, UPPER, s.base, s.light, s.dark, 10); plate(c, 'M-10 -9 C-4 -14 6 -14 10.5 -8 L10 8 C4 13 -5 13 -10 8 Z', [[-6, 4], [6, 4]], 9, s.plate); suitShoulder(c, lv); });
    hips(c, gear, look); c.save(); c.clipRect(rect(-40, -49, 80, 100), ClipOp.Intersect, true); chest(c, gear, look); c.restore(); }, at: [[0, -4, 0.98], [0, -4, 0.98]] },
  breathing: { draw: (c, lv) => (lv === 1 ? mouthpiece(c, 1) : bottle(c, lv)), at: [[-3, -18, 0.78], [-1, -4, 1.35]] },
  mask: { draw: maskPiece, at: [[-4, 0, 1.25], [-3, 0, 1.25]] },
  fins: { draw: foot, at: [[8, -4, 2.4], [25, -1, 1.3]] },
  light: { draw: lightPiece, at: [[0, 2, 2.6], [0, 40, 0.82]] },
  weapon: { draw: (c, lv) => { c.rotate(40, 0, lv === 1 ? -10 : -20); weapon(c, lv); }, at: [[0, -11, 1.9], [0, -18, 0.62]] },
  buoyancy: { draw: (c, lv) => (lv === 1 ? belt(c, 1) : lv > 2 ? DEEP.buoyancy(c, lv) : vest(c)), at: [[0, 4, 2.5], [0, -22, 1.6]] },
  bag: { draw: bagPiece, at: [[0, 10, 2.2], [0, 9, 2.1]] },
  gloves: { draw: (c, lv) => hand(c, lv), at: [[0, 2, 3], [0, 1.5, 2.9]] },
  computer: { draw: computer, at: [[0, 0, 5.6], [0, 0.5, 3.8]] },
};

const SECOND_AT: Record<Exclude<Slot, 'suit'>, [number, number, number][]> = {
  breathing: [[0, 0, 2], [0, -4, 1.35]], mask: [[-2, -1, 1.25], [-3, 0, 1.25]], fins: [[18, 0, 1.6], [34, -2, 0.98]], light: [[0, 2, 2.4], [0, 0, 3.7]],
  weapon: [[2, 0, 1.15], [4, -12, 0.92]], buoyancy: [[0, -26, 1.9], [0, -23, 1.55]], bag: [[0, 10, 2.1], [0, 8, 2]], gloves: [[0, 2, 3], [0, 1, 2.7]], computer: [[0, 0, 5.6], [0, 0, 5.4]],
};

/** Gear icon in a 100 x 100 box. Locked gear is a dark silhouette. */
export function drawGearIcon(c: SkCanvas, { slot, level, alt }: GearPiece, locked: boolean) {
  const lv = level;
  const { draw, at: where } = ICONS[slot];
  const [x, y, s] = slot !== 'suit' && lv > 2 ? DEEP_AT[slot][!!alt !== swapped(slot, lv) ? 1 : 0] : slot !== 'suit' && alt ? SECOND_AT[slot][lv - 1] : where[Math.min(lv, 2) - 1];
  if (locked) {
    const p = Skia.Paint();
    p.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color('#05090C'), BlendMode.SrcIn));
    c.saveLayer(p);
  } else c.save();
  c.translate(50, 50);
  c.scale(s, s);
  c.translate(-x, -y);
  if (slot !== 'suit' && alt) {
    if (slot === 'weapon') c.rotate(40, x, y);
    second(c, slot, lv);
  } else draw(c, lv);
  c.restore();
}
