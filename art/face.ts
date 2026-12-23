// The diver's head in three-quarter view, looking right. About 100 units tall, (0, 0) is the middle of the skull.
import { ClipOp, type SkCanvas } from '@shopify/react-native-skia';
import { EYE_COLORS, HAIR_COLORS, SKINS, type Look } from '../data/looks';
import { fill, line, shape, soft, solid, wear } from './pen';

const SHADE = '#0B0A10';
const HEAD = 'M24 -30 C28 -23 29.5 -16 28.5 -10 C27 -6 26.6 -3 27.4 1 C29.4 7 29 13 27.4 18 C26.6 25 25.4 32 22.6 39 C20 46.5 12 50 4 47.5 C-5 44.5 -13 37 -18 26 L-23 10 C-32 8 -38.5 -4 -38 -18 C-36 -39 -20 -50 -2 -50 C11 -50 20 -41 24 -30 Z';
// Hair that sits on the skull: hairline over the forehead, temple, around the ear, down to the neck
const CAP = 'M25 -29 C20 -36 12 -36 6 -34 C-2 -31 -7 -28 -8 -20 C-9 -13 -11 -9 -14 -6 L-15 -2 C-20 -7 -27 -4 -27 6 L-26 14 C-36 8 -41 -6 -40 -20 C-38 -42 -20 -53 -1 -53 C14 -53 23 -43 25 -29 Z';

/** Strands: thin light and dark lines that follow the shape of the hair. */
function strands(c: SkCanvas, svg: string, color: string, w = 1, alpha = 0.6) { c.drawPath(shape(svg), line(color, w, alpha)); }

/** Hair that hangs down behind the shoulders. Drawn before the body. */
export function drawBackHair(c: SkCanvas, look: Look) {
  const [dark, light] = HAIR_COLORS[look.hairColor];
  const hang = (svg: string, lines: string) => solid(c, svg, dark, 9, { light, lit: 0.35, inside: () => strands(c, lines, light, 1.1, 0.35) });
  switch (look.hair) {
    case 'straight': hang('M-36 -24 C-46 0 -46 40 -40 78 C-32 84 -22 82 -14 78 C-6 66 -4 30 -8 -10 Z', 'M-36 -6 C-40 20 -39 50 -35 76 M-28 0 C-31 26 -30 54 -26 78 M-19 6 C-21 30 -20 54 -18 74'); break;
    case 'wavy': hang('M-36 -24 C-52 -4 -40 14 -49 32 C-56 48 -44 58 -47 74 C-38 82 -28 74 -20 80 C-12 70 -4 40 -8 -8 Z', 'M-38 -4 C-45 12 -36 24 -42 44 C-46 56 -38 64 -38 74 M-28 4 C-34 20 -26 34 -31 50 C-34 60 -27 66 -26 76'); break;
    case 'ponytail': hang('M-32 -30 C-52 -34 -60 -10 -55 16 C-53 34 -58 44 -62 56 C-50 56 -42 42 -41 24 C-40 6 -44 -8 -30 -16 Z', 'M-40 -24 C-52 -14 -49 12 -48 28 C-48 38 -52 46 -56 52'); break;
    case 'locs':
      for (const [x0, x1, y1] of [[-34, -43, 58], [-29, -34, 68], [-23, -25, 72], [-17, -16, 70], [-11, -8, 60]]) {
        c.drawLine(x0, -8, x1, y1, line('#0A0A0C', 7.4)); c.drawLine(x0, -8, x1, y1, line(dark, 6)); c.drawLine(x0 - 1.4, 0, x1 - 1.4, y1 - 2, line(light, 1, 0.5));
        for (let y = 8; y < y1; y += 7) c.drawLine(x0 + ((x1 - x0) * (y + 8)) / (y1 + 8) - 2.6, y, x0 + ((x1 - x0) * (y + 8)) / (y1 + 8) + 2.4, y + 2, line('#0A0A0C', 0.9, 0.6));
      }
      break;
    case 'cornrows':
      for (const [x0, x1, y1] of [[-33, -37, 40], [-26, -28, 47], [-19, -19, 46]]) { c.drawLine(x0, 0, x1, y1, line('#0A0A0C', 5.6)); c.drawLine(x0, 0, x1, y1, line(dark, 4.4)); c.drawLine(x0 - 1, 4, x1 - 1, y1, line(light, 0.8, 0.5)); }
      break;
  }
}

function hairBehindFace(c: SkCanvas, look: Look) {
  const [dark, light] = HAIR_COLORS[look.hairColor];
  const mass = (svg: string) => solid(c, svg, dark, 10, { light, lit: 0.3 });
  switch (look.hair) {
    case 'afro': mass('M22 -34 C34 -40 30 -60 16 -66 C4 -76 -18 -76 -30 -68 C-48 -62 -58 -42 -54 -22 C-56 -4 -46 14 -32 18 C-20 20 -10 0 0 -20 Z'); break;
    case 'puffs': mass('M-30 -28 C-34 -46 -56 -48 -62 -32 C-68 -16 -56 -2 -42 -6 C-34 -8 -30 -18 -30 -28 Z'); mass('M6 -48 C2 -62 14 -70 24 -64 C34 -58 32 -44 22 -40 Z'); break;
    case 'bun': mass('M-26 -40 C-28 -56 -46 -60 -54 -48 C-60 -36 -50 -24 -38 -26 C-30 -28 -26 -34 -26 -40 Z'); break;
    case 'bob': mass('M-38 -20 C-46 0 -44 26 -34 38 C-24 42 -14 38 -10 32 L-8 -10 Z'); break;
  }
}

/** Very short hair: see-through stubble that stays inside the skull. */
function shaved(c: SkCanvas, color: string, alpha: number) {
  c.save();
  c.clipPath(shape(HEAD), ClipOp.Intersect, true);
  c.drawPath(shape(CAP), soft(color, 1.4, alpha));
  c.restore();
}

function hairOnTop(c: SkCanvas, look: Look) {
  const [dark, light] = HAIR_COLORS[look.hairColor];
  const mass = (svg: string, lines = '', w = 1.1) => solid(c, svg, dark, 8, { light, lit: 0.45, dark: 0.7, inside: () => { if (lines) { strands(c, lines, '#050507', w * 1.2, 0.5); c.save(); c.translate(-1.2, -1); strands(c, lines, light, w, 0.5); c.restore(); } } });
  switch (look.hair) {
    case 'bald': c.drawPath(shape('M-20 -40 C-12 -46 2 -47 10 -42'), soft('#FFFFFF', 2, 0.22, 4)); break;
    case 'buzz': shaved(c, dark, 0.82); break;
    case 'shaggy':
      mass('M27 -20 C24 -27 20 -30 17 -31 C18 -26 16 -23 13 -21 C12 -27 9 -30 5 -31 C4 -25 0 -21 -5 -19 C-8 -13 -10 -8 -13 0 C-16 -4 -20 -6 -24 -3 C-26 4 -27 12 -31 20 C-42 12 -45 -8 -43 -22 C-41 -46 -20 -57 0 -56 C18 -55 30 -42 27 -20 Z',
        'M-6 -52 C-16 -40 -14 -28 -18 -14 M6 -53 C-2 -44 0 -36 -3 -26 M16 -49 C10 -44 12 -36 10 -28 M-20 -49 C-32 -36 -32 -16 -33 4 M-30 -40 C-38 -26 -38 -8 -36 8 M22 -44 C18 -40 21 -34 21 -29'); break;
    case 'sidepart':
      shaved(c, dark, 0.7);
      mass('M27 -24 C24 -34 12 -36 0 -34 C-10 -32 -16 -27 -22 -26 C-32 -28 -36 -34 -34 -40 C-26 -54 -8 -58 8 -56 C24 -53 31 -40 27 -24 Z', 'M-32 -36 C-20 -48 2 -50 25 -38 M-30 -31 C-16 -41 6 -43 26 -31 M-24 -44 C-10 -54 10 -53 24 -43'); break;
    case 'spiky':
      shaved(c, dark, 0.7);
      mass('M26 -24 C22 -31 14 -34 5 -33 C-4 -31 -10 -26 -13 -18 C-20 -16 -30 -16 -36 -14 L-41 -26 L-37 -30 L-42 -40 L-33 -41 L-33 -52 L-22 -49 L-17 -60 L-8 -53 L2 -63 L8 -54 L19 -60 L20 -50 L30 -51 L26 -41 L33 -36 L28 -32 Z', 'M-34 -28 L-26 -20 M-28 -42 L-20 -28 M-14 -50 L-9 -34 M2 -54 L3 -38 M16 -50 L13 -37 M24 -42 L19 -34'); break;
    case 'flattop':
      shaved(c, dark, 0.8);
      mass('M26 -30 C18 -36 6 -36 -4 -33 C-14 -30 -26 -28 -36 -26 C-38 -38 -36 -52 -31 -57 C-14 -61 14 -61 27 -57 C31 -50 30 -38 26 -30 Z', 'M-30 -52 L-30 -34 M-22 -55 L-22 -36 M-12 -56 L-13 -38 M0 -57 L-2 -40 M12 -56 L10 -41 M22 -54 L20 -40', 0.8); break;
    case 'curly':
      shaved(c, dark, 0.8);
      mass('M28 -24 C32 -30 31 -37 27 -40 C29 -47 23 -53 17 -52 C13 -59 3 -59 -1 -56 C-7 -61 -17 -59 -20 -53 C-28 -55 -35 -49 -34 -42 C-42 -40 -45 -31 -41 -25 C-46 -18 -43 -8 -37 -6 C-37 2 -32 8 -27 8 C-26 0 -21 -6 -15 -6 C-12 -12 -10 -18 -6 -22 C0 -19 6 -21 8 -26 C14 -22 21 -22 28 -24 Z',
        'M-36 -30 a5 5 0 1 1 7 4 M-28 -42 a5 5 0 1 1 7 5 M-15 -49 a5 5 0 1 1 8 4 M0 -50 a5 5 0 1 1 8 4 M15 -45 a5 5 0 1 1 7 5 M-34 -14 a4 4 0 1 1 6 4 M-20 -28 a5 5 0 1 1 7 5 M-4 -36 a5 5 0 1 1 7 4 M12 -33 a4 4 0 1 1 6 4', 1.4); break;
    case 'afro':
      mass('M26 -26 C19 -34 8 -35 -1 -31 C-9 -27 -11 -16 -14 -4 C-22 -8 -28 0 -28 14 C-46 8 -54 -8 -52 -26 C-54 -48 -38 -66 -18 -68 C4 -74 26 -62 30 -44 C32 -36 30 -30 26 -26 Z'); wear(c, [-48, -64, 72, 42], 90, light, 3, 0.32, 0.9); wear(c, [-48, -40, 34, 40], 40, '#050507', 5, 0.5, 0.9); break;
    case 'cornrows':
      mass(CAP); c.drawPath(shape('M18 -33 C4 -48 -20 -46 -36 -28 M24 -34 C10 -56 -26 -54 -39 -18 M10 -33 C-4 -40 -20 -36 -34 -16 M0 -31 C-8 -31 -20 -26 -31 -6'), line(SKINS[look.skin].shade, 1.7, 0.9)); break;
    case 'locs':
      mass(CAP, 'M-6 -52 C-18 -46 -28 -30 -32 -8 M8 -51 C-6 -48 -16 -36 -20 -14 M20 -42 C8 -44 -2 -38 -8 -26');
      for (const [x0, y0, x1, y1] of [[-14, -14, -22, 34], [-22, -14, -31, 42], [-30, -12, -40, 38]]) { c.drawLine(x0, y0, x1, y1, line('#0A0A0C', 7)); c.drawLine(x0, y0, x1, y1, line(dark, 5.6)); c.drawLine(x0 - 1.4, y0 + 4, x1 - 1.4, y1 - 3, line(light, 1, 0.55)); }
      break;
    case 'puffs': mass(CAP, 'M-2 -52 C-14 -44 -26 -34 -36 -24 M14 -48 C2 -42 -10 -32 -30 -10 M22 -38 C16 -40 14 -44 16 -50'); wear(c, [-62, -46, 28, 36], 34, light, 8, 0.3); c.drawLine(-34, -38, -30, -16, line('#6E7B80', 2.6)); break;
    case 'bun': mass(CAP, 'M22 -38 C4 -48 -18 -46 -34 -38 M12 -34 C-6 -42 -22 -40 -36 -32 M-6 -28 C-16 -32 -28 -30 -36 -26 M-16 -8 C-24 -16 -32 -20 -37 -24'); c.drawLine(-37, -44, -29, -30, line('#6E7B80', 2.8)); break;
    case 'ponytail': mass(CAP, 'M22 -38 C4 -48 -18 -44 -34 -28 M12 -34 C-6 -42 -22 -36 -36 -24 M-6 -28 C-16 -30 -28 -26 -36 -20 M-16 -8 C-24 -14 -32 -16 -37 -18'); c.drawLine(-35, -32, -32, -16, line('#6E7B80', 3)); break;
    case 'bob':
      mass('M27 -14 C27 -24 20 -30 8 -31 C0 -30 -4 -24 -6 -14 C-8 4 -10 20 -14 36 C-24 42 -34 40 -38 34 C-44 16 -46 -4 -43 -22 C-39 -46 -20 -56 0 -55 C20 -54 32 -38 27 -14 Z', 'M2 -52 C-12 -38 -14 -8 -20 34 M-12 -52 C-26 -38 -28 0 -30 36 M12 -50 C2 -42 -2 -34 -6 -20 M20 -44 C16 -40 15 -36 16 -30 M-28 -42 C-38 -24 -37 6 -36 26'); break;
    case 'straight':
      mass('M26 -18 C24 -30 16 -36 8 -35 C0 -30 -6 -22 -8 -8 C-10 14 -12 40 -16 66 C-26 74 -36 70 -40 62 C-45 30 -47 0 -43 -22 C-39 -46 -20 -55 0 -54 C18 -53 30 -40 26 -18 Z', 'M4 -51 C-12 -36 -16 0 -22 64 M-10 -51 C-26 -34 -28 10 -30 66 M14 -48 C2 -40 -4 -28 -8 -8 M-28 -40 C-38 -20 -38 20 -37 56'); break;
    case 'wavy':
      mass('M27 -16 C27 -28 18 -36 9 -36 C1 -28 -6 -24 -8 -10 C-4 4 -14 14 -10 28 C-8 42 -18 50 -18 62 C-28 72 -38 66 -44 60 C-52 44 -42 30 -47 14 C-50 0 -46 -12 -44 -24 C-39 -46 -20 -56 0 -55 C19 -54 31 -38 27 -16 Z', 'M4 -51 C-14 -34 -12 -10 -18 8 C-24 26 -16 40 -26 62 M-10 -51 C-28 -32 -22 -6 -30 14 C-36 32 -28 44 -36 60 M14 -48 C2 -40 -4 -30 -8 -14 M-28 -42 C-40 -22 -36 -2 -40 14'); break;
  }
}

const BEARD_SHAPES = {
  none: '',
  stubble: 'M-17 8 C-16 24 -8 42 6 47.5 C16 50 22 44 25 32 C27 26 27.4 20 27 17 C24 19 21 20 18 20 C10 20 4 26 0 24 C-6 20 -11 14 -12 4 Z',
  mustache: 'M4.5 25.5 C7 20.5 12 18.8 16 19.8 C20 18.6 25 20 26 24 C24 24.6 20 23.4 16.6 23.6 C12 23.6 9 24.6 4.5 25.5 Z',
  goatee: 'M5 24 C8 19.5 12 18.8 16 19.8 C20 18.6 25 20 26 24 C27 34 24 48 14 51 C7 51 3 42 5 24 Z',
  short: 'M-17 6 C-17 24 -9 43 5 49 C16 52.5 23 46 25.6 33 C27.4 27 27.4 22 26 20.6 C22 18.6 19 19 16 19.8 C10 18.6 5 22 2 26 C-6 22 -11 12 -12 2 Z',
  full: 'M-18 4 C-20 28 -13 52 2 63 C12 69 22 62 26 46 C28.4 34 28 24 26 20.6 C22 18.4 19 19 16 19.8 C10 18.4 4 22 1 26 C-7 20 -12 10 -12.6 0 Z',
};

function drawEye(c: SkCanvas, look: Look, x: number, w: number, blink: boolean) {
  // Small, half hidden under the brow: a steady, tired look
  const narrow = { round: 1, almond: 0.86, soft: 0.8, lashes: 0.95, relaxed: 0.66 }[look.eyes];
  const up = 3 * narrow, low = 1.9 * narrow, tilt = look.eyes === 'almond' ? -0.9 : look.eyes === 'soft' ? 0.8 : 0;
  const lid = `M${x - w} ${0.4 - tilt} C${x - w * 0.5} ${-up - 0.6} ${x + w * 0.4} ${-up - 0.6} ${x + w} ${0.3 + tilt}`;
  if (blink) { c.drawPath(shape(`M${x - w} 0.6 C${x - w * 0.4} 2.4 ${x + w * 0.4} 2.4 ${x + w} 0.6`), line('#120C0B', 1.3)); return; }
  const eye = shape(`${lid} C${x + w * 0.4} ${low + 0.8} ${x - w * 0.5} ${low + 0.8} ${x - w} ${0.4 - tilt} Z`);
  c.save();
  c.clipPath(eye, ClipOp.Intersect, true);
  c.drawPaint(fill('#B9B4A8'));
  c.drawCircle(x + 0.9, -0.5, 2.7, fill('#15100E'));
  c.drawCircle(x + 0.9, -0.4, 2.2, fill(EYE_COLORS[look.eyeColor]));
  c.drawCircle(x + 0.9, -0.5, 1.1, fill('#050404'));
  c.drawPath(shape(lid), soft('#000000', 0.8, 0.75, 2.6));
  c.drawCircle(x + 0.1, -1.3, 0.55, fill('#FFFFFF', 0.9));
  c.restore();
  c.drawPath(shape(lid), line('#120C0B', look.eyes === 'lashes' ? 1.7 : 1.15));
  if (look.eyes === 'lashes') c.drawPath(shape(`M${x - w} ${0.4 - tilt} l-1.8 -1.5 M${x - w * 0.6} ${-up * 0.55} l-1.4 -1.9`), line('#120C0B', 1));
}

export function drawFace(c: SkCanvas, look: Look, eyesOpen: boolean, mouthCovered: boolean) {
  const skin = SKINS[look.skin];
  const [hair] = HAIR_COLORS[look.hairColor];
  hairBehindFace(c, look);
  solid(c, HEAD, skin.base, 13, {
    light: skin.light, lit: 0.5, dark: 0.55,
    inside: () => {
      const dark = (svg: string, blur: number, alpha: number, w: number) => c.drawPath(shape(svg), soft(SHADE, blur, alpha, w));
      // Light falls from above: forehead, cheekbone and nose catch it, everything below is dark
      c.drawPath(shape('M-8 -38 C4 -44 16 -40 22 -28'), soft(skin.light, 5, 0.8, 9));
      c.drawPath(shape('M-7 9 C-2 12 4 11 7 8'), soft(skin.light, 2.5, 0.7, 4));
      dark('M-20 14 C-14 30 -6 40 6 47 C14 50 20 46 24 38', 5, 0.6, 9); // under the jaw
      dark('M-14 13 C-8 18 -2 26 1 34', 3.4, 0.42, 6); // hollow cheek
      dark('M-7 -8 C-3 -9.5 3 -9.5 8 -7.5 M17.5 -7.5 C21 -9 25 -9 28 -8', 1.8, 0.62, 5.2); // deep eye sockets
      dark('M-8 3.6 C-4 6 3 6 7 4', 1.1, 0.34, 1.8);
      dark('M-24 -20 C-18 -14 -16 -6 -15 4', 4, 0.3, 6); // temple
      dark('M8 39.6 C12 37.8 17 37.8 20 39', 1.6, 0.3, 2.4);
    },
  });
  // Ear
  solid(c, 'M-15 -5 C-21 -9 -27 -5 -26 4 C-26 11 -22 17 -17 15 C-15 9 -14 2 -15 -5 Z', skin.base, 4.5, { light: skin.light, lit: 0.5 });
  c.drawPath(shape('M-17 -2 C-22 -4 -24 1 -22 6 C-20 7 -20 10 -19 12'), soft(SHADE, 0.7, 0.55, 1.5));
  if (look.beard !== 'none') {
    const stubble = look.beard === 'stubble';
    if (stubble) c.drawPath(shape(BEARD_SHAPES.stubble), soft(hair, 1.6, 0.42));
    else {
      solid(c, BEARD_SHAPES[look.beard], hair, 6, { light: HAIR_COLORS[look.hairColor][1], lit: 0.25, dark: 0.6, inside: () => {
        for (let i = 0; i < 16; i++) c.drawLine(-14 + i * 2.7, 20 + Math.abs(7 - i) * 0.6, -13 + i * 2.5, 60, line(i % 2 ? HAIR_COLORS[look.hairColor][1] : '#050507', 0.7, 0.28));
      } });
    }
  }

  drawEye(c, look, 1, 6.2, !eyesOpen);
  drawEye(c, look, 22.2, 4.3, !eyesOpen);
  const [near, far, w] = {
    soft: ['M-8 -7.6 C-4 -10.8 3 -10.4 8.4 -7.2', 'M17.4 -7.2 C20 -9.8 24 -10.4 27.8 -8.4', 1.9],
    thick: ['M-9 -7.2 C-4 -11.6 3 -11 9 -6.9', 'M16.9 -6.9 C20 -10.4 25 -11 28.2 -8.4', 3.4],
    arched: ['M-8.6 -6.8 C-5 -12.4 1 -11.8 8.2 -7.4', 'M17.6 -7.4 C21 -11.4 25 -12 28 -8', 1.6],
  }[look.brows] as [string, string, number];
  c.drawPath(shape(near), line(hair, w)); c.drawPath(shape(far), line(hair, w * 0.85));

  // Nose: a lit ridge, a dark side and nostrils
  const nw = { button: 0, wide: 2, straight: -0.6 }[look.nose], tip = { button: 13, wide: 14.4, straight: 15.6 }[look.nose];
  c.drawPath(shape(`M15.4 -5 C16 2 18 8 ${20.6 + nw * 0.4} ${tip - 1.4}`), soft(skin.light, 1, 0.85, 2.2));
  c.drawPath(shape(`M11.6 -5 C12 3 ${11 - nw} 8 ${9.6 - nw} ${tip}`), soft(SHADE, 1.5, 0.4, 2.8));
  c.drawPath(shape(`M${9.4 - nw} ${tip} C${9.6 - nw} ${tip + 3} ${13 - nw * 0.4} ${tip + 2.4} 15.4 ${tip + 3} C18 ${tip + 3.4} ${21.6 + nw * 0.6} ${tip + 2.2} ${22 + nw * 0.6} ${tip - 0.6}`), soft(SHADE, 0.5, 0.75, 1.5));

  if (!mouthCovered) {
    const y = 28.5;
    const [l, r, thick, bow] = { smile: [6.4, 24.2, 1, -0.2], grin: [5.8, 24.8, 1.1, -0.7], calm: [7, 24, 0.8, 0.9], full: [7, 24, 1.7, 0.2] }[look.mouth];
    c.drawPath(shape(`M${l + 1} ${y} C${l + 5} ${y - 2.4 * thick} 13.4 ${y - 3 * thick} 16 ${y - 1.8 * thick} C18.4 ${y - 3 * thick} 21 ${y - 2.2 * thick} ${r - 0.6} ${y} Z`), fill(skin.lip, 0.5));
    c.drawPath(shape(`M${l + 1.6} ${y} C10 ${y + 4 * thick} 20 ${y + 4 * thick} ${r - 1.4} ${y} Z`), fill(skin.lip, 0.68));
    c.drawPath(shape(`M11 ${y + 2.1 * thick} C14 ${y + 2.8 * thick} 17 ${y + 2.8 * thick} 19.6 ${y + 2 * thick}`), soft('#FFFFFF', 0.6, 0.22, 1));
    if (look.mouth === 'grin') { c.drawPath(shape(`M9 ${y - 0.6} C13 ${y + 0.4} 19 ${y + 0.4} 22.6 ${y - 0.8} C20 ${y + 2.4} 12 ${y + 2.4} 9 ${y - 0.6} Z`), fill('#C9C4B6')); }
    c.drawPath(shape(`M${l} ${y + bow} C${l + 4} ${y + 0.5} 13 ${y - 0.4} 16 ${y + 0.5} C19 ${y - 0.4} 22 ${y + 0.3} ${r} ${y + bow}`), line('#1C0E0D', 1.25));
    c.drawPath(shape(`M8 ${y + 7} C12 ${y + 5.6} 18 ${y + 5.6} 21 ${y + 6.6}`), soft(SHADE, 1.3, 0.4, 2));
  }
  hairOnTop(c, look);
}
