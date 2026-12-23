// The diver's head: face, hair and beard. (0, 0) is just behind the middle of the face, looking right.
import { ClipOp, type SkCanvas } from '@shopify/react-native-skia';
import { EYE_COLORS, HAIR_COLORS, SKINS, type Look } from '../data/looks';
import { fill, grad, line, rect, shape } from './pen';

const CAP = 'M-27 8 C-37 -14 -27 -36 2 -36 C22 -36 35 -24 31.5 -5 C29 -12 27 -17 22 -19 C10 -21 -2 -20 -10 -14 C-13 -9 -13 -4 -16 -3 C-22 -4 -25 1 -27 8 Z';
const BANGS = 'M-30 4 C-37 -24 -19 -40 4 -40 C27 -40 37 -24 31.5 -4 C30 -10 29 -13 27 -15 C13 -11 0 -12 -11 -12 C-13 2 -15 16 -20 25 C-28 22 -31 14 -30 4 Z';
const SWEEP = 'M-30 4 C-37 -24 -19 -40 4 -40 C27 -40 37 -24 31.5 -4 C29 -13 24 -20 16 -22 C8 -14 -2 -12 -11 -10 C-13 2 -15 16 -20 25 C-28 22 -31 14 -30 4 Z';

type Dots = [number, number, number][];
const CURLS: Dots = [[-26, -2, 9], [-28, -14, 11], [-22, -28, 12], [-9, -37, 13], [7, -39, 13], [22, -33, 12], [31, -20, 9], [-13, -20, 10], [0, -25, 10], [13, -25, 9], [24, -22, 7]];
const AFRO: Dots = [[-34, -6, 13], [-38, -22, 15], [-30, -40, 17], [-12, -52, 18], [10, -53, 18], [30, -42, 17], [40, -25, 13]];

/** Hair that hangs down behind the shoulders. Drawn before the body. */
export function drawBackHair(c: SkCanvas, look: Look) {
  const [dark, light] = HAIR_COLORS[look.hairColor];
  if (look.hair === 'straight') {
    c.drawPath(shape('M-31 -10 C-42 20 -40 46 -36 66 C-16 72 12 70 22 62 C30 36 33 10 31 -10 Z'), fill(dark));
    c.drawPath(shape('M-30 14 C-33 32 -32 46 -30 58 M-20 24 V60'), line(light, 2.4, 0.6));
  } else if (look.hair === 'wavy') {
    c.drawPath(shape('M-30 -12 C-46 4 -34 16 -43 30 C-50 44 -38 50 -42 62 C-30 74 -14 64 -4 70 C8 72 20 66 27 56 C22 44 34 34 28 20 C36 8 34 -2 31 -12 Z'), fill(dark));
    c.drawPath(shape('M-34 8 C-30 18 -38 28 -35 42 M-22 24 C-18 36 -26 46 -22 58'), line(light, 2.6, 0.6));
  } else if (look.hair === 'ponytail') {
    c.drawPath(shape('M-24 -26 C-50 -34 -56 -4 -48 20 C-44 34 -46 42 -52 48 C-32 48 -28 22 -30 4 C-30 -8 -28 -16 -20 -18 Z'), fill(dark));
    c.drawPath(shape('M-38 -18 C-46 -4 -42 14 -40 28'), line(light, 2.6, 0.6));
  } else if (look.hair === 'locs') {
    for (const [x0, x1, y1] of [[-26, -36, 44], [-18, -25, 54], [-9, -13, 58], [0, 0, 58], [10, 12, 54], [20, 23, 44]]) {
      c.drawLine(x0, -6, x1, y1, line(dark, 9.5));
      c.drawLine(x0 - 1, 4, x1 - 1, y1 - 2, line(light, 1.8, 0.45));
    }
  } else if (look.hair === 'cornrows') {
    for (const [x0, x1, y1] of [[-24, -31, 32], [-16, -20, 38], [-7, -8, 40]]) c.drawLine(x0, 0, x1, y1, line(dark, 6.5));
  }
}

function hairBehindFace(c: SkCanvas, look: Look) {
  const [dark] = HAIR_COLORS[look.hairColor];
  const p = fill(dark);
  switch (look.hair) {
    case 'shaggy': c.drawPath(shape('M-31 6 C-42 -14 -34 -40 -8 -41 C18 -44 36 -30 32 -8 C18 -14 4 -14 -8 -10 C-14 2 -18 14 -24 18 C-29 16 -31 12 -31 6 Z'), p); break;
    case 'afro': for (const [x, y, r] of AFRO) c.drawCircle(x, y, r, p); c.drawCircle(1, -20, 37, p); break;
    case 'puffs': c.drawCircle(-25, -35, 18, p); c.drawCircle(-36, -28, 11, p); c.drawCircle(27, -36, 16, p); c.drawCircle(35, -28, 9, p); break;
    case 'bun': c.drawCircle(-15, -44, 14, p); break;
    case 'bob': c.drawPath(shape('M-31 -10 C-44 10 -43 30 -36 37 C-18 41 18 41 27 34 C33 22 34 4 31 -10 Z'), p); break;
  }
}

/** Very short hair: see-through, so it must stay inside the head. */
function shaved(c: SkCanvas, color: string, alpha: number) {
  c.save();
  c.clipPath(shape('M-26 0 A29 29 0 1 1 32 0 A29 29 0 1 1 -26 0 Z'), ClipOp.Intersect, true);
  c.drawPath(shape(CAP), fill(color, alpha));
  c.restore();
}

function hairOnTop(c: SkCanvas, look: Look) {
  const [dark, light] = HAIR_COLORS[look.hairColor];
  const p = fill(dark), shine = line(light, 3.2, 0.8);
  switch (look.hair) {
    case 'bald': c.drawPath(shape('M-8 -23 C-2 -27 6 -27 11 -25'), line('#FFFFFF', 3, 0.35)); break;
    case 'buzz': shaved(c, dark, 0.72); break;
    case 'shaggy':
      c.drawPath(shape('M-28 0 C-33 -26 -14 -40 6 -39 C24 -39 34 -26 33 -12 C28 -14 25 -19 23 -23 C21 -16 15 -13 9 -13 C12 -16 13 -19 13 -22 C6 -14 -6 -12 -14 -11 C-20 -8 -23 -4 -28 0 Z'), p);
      c.drawPath(shape('M-20 -22 C-12 -34 4 -36 14 -33'), shine);
      break;
    case 'sidepart':
      shaved(c, dark, 0.8);
      c.drawPath(shape('M-22 -18 C-20 -42 6 -48 24 -42 C38 -37 39 -22 33 -12 C24 -20 8 -18 -4 -21 C-12 -22 -18 -20 -22 -18 Z'), p);
      c.drawPath(shape('M-12 -30 C-2 -39 14 -40 25 -35'), shine);
      break;
    case 'spiky':
      c.drawPath(shape('M-29 6 C-34 -4 -36 -12 -41 -17 C-35 -18 -34 -22 -38 -31 C-30 -30 -27 -34 -27 -44 C-19 -38 -15 -42 -11 -51 C-5 -43 1 -45 7 -53 C10 -44 16 -44 23 -48 C23 -40 28 -37 36 -37 C32 -30 34 -24 38 -18 C35 -16 34 -12 33 -7 C28 -13 24 -20 21 -23 C18 -18 14 -16 10 -15 C10 -19 9 -21 7 -23 C2 -16 -6 -13 -13 -12 C-14 -6 -15 -3 -17 -3 C-23 -3 -26 1 -29 6 Z'), p);
      c.drawPath(shape('M-18 -28 L-14 -36 M0 -30 L4 -39 M16 -30 L20 -37'), shine);
      break;
    case 'flattop':
      shaved(c, dark, 0.62);
      c.drawPath(shape('M-24 -15 C-28 -30 -27 -47 -19 -49 C-6 -52 20 -52 30 -48 C36 -40 36 -24 33 -13 C28 -18 22 -20 10 -21 C-4 -21 -14 -19 -24 -15 Z'), p);
      c.drawPath(shape('M-14 -42 C-4 -44 12 -44 22 -42'), shine);
      break;
    case 'curly':
      for (const [x, y, r] of CURLS) c.drawCircle(x, y, r, p);
      c.drawPath(shape('M-26 -26 A7 7 0 0 1 -18 -33 M-10 -41 A7 7 0 0 1 -1 -43 M12 -42 A7 7 0 0 1 21 -38'), shine);
      break;
    case 'afro':
      c.drawPath(shape('M-31 8 C-42 -16 -24 -44 4 -44 C34 -44 44 -22 33 -5 C31 -15 23 -20 11 -21 C-3 -21 -11 -15 -13 -4 C-20 -6 -27 0 -31 8 Z'), p);
      c.drawPath(shape('M-34 -34 A14 14 0 0 1 -20 -51 M2 -60 A14 14 0 0 1 18 -58'), shine);
      break;
    case 'cornrows':
      c.drawPath(shape(CAP), p);
      c.drawPath(shape('M22 -21 C10 -31 -10 -32 -25 -18 M29 -20 C18 -36 -8 -38 -24 -28 M12 -22 C2 -26 -12 -24 -25 -8'), line(SKINS[look.skin].base, 1.8, 0.8));
      break;
    case 'locs':
      c.drawPath(shape(CAP), p);
      c.drawPath(shape('M-24 -8 C-31 6 -31 20 -29 32 M-17 -12 C-24 4 -23 16 -21 24'), line(dark, 8));
      c.drawPath(shape('M-20 -25 C-10 -34 6 -35 16 -31'), shine);
      break;
    case 'puffs':
      c.drawPath(shape(CAP), p);
      c.drawPath(shape('M4 -35 C3 -30 4 -25 6 -21'), line(SKINS[look.skin].base, 1.8, 0.8));
      c.drawLine(-19, -28, -15, -33, line('#FFC94D', 5)); c.drawLine(20, -31, 24, -27, line('#FFC94D', 5));
      c.drawPath(shape('M-36 -38 A10 10 0 0 1 -26 -47 M22 -46 A9 9 0 0 1 32 -45'), shine);
      break;
    case 'bun':
      c.drawPath(shape(CAP), p);
      c.drawLine(-20, -33, -8, -36, line('#FF7A59', 4.5));
      c.drawPath(shape('M-22 -48 A9 9 0 0 1 -11 -53 M-20 -20 C-10 -32 6 -33 18 -29'), shine);
      break;
    case 'ponytail':
      c.drawPath(shape(CAP), p);
      c.drawPath(shape('M28 -20 C36 -10 36 2 32 9 C30 0 27 -8 18 -18 Z'), p);
      c.drawCircle(-29, -20, 5, fill('#FF7A59'));
      c.drawPath(shape('M-20 -22 C-10 -33 6 -34 18 -30'), shine);
      break;
    case 'bob': case 'straight':
      c.drawPath(shape(BANGS), p);
      c.drawPath(shape('M-21 -24 C-12 -34 6 -35 18 -31'), shine);
      break;
    case 'wavy':
      c.drawPath(shape(SWEEP), p);
      c.drawPath(shape('M29 -22 C39 -8 38 8 33 18 C32 6 30 -6 22 -18 Z'), p);
      c.drawPath(shape('M-21 -24 C-12 -34 6 -35 14 -32'), shine);
      break;
  }
}

const BEARD_SHAPES = {
  none: '',
  stubble: 'M-17 6 C-15 22 -5 30 7 30 C20 30 30 21 31 6 C27 12 23 9 17 9 C9 9 -6 16 -12 4 Z',
  mustache: 'M17 8 C12 6 7 9 4 14 C9 14 14 13 17.5 11 C21 13 25 14 29 13 C28 9 22 6 17 8 Z',
  goatee: 'M17 8 C11 7 7 10 7 15 C6 26 11 33 18 33 C25 33 29 25 28.5 14 C28 9 22 7 17 8 Z',
  short: 'M-18 1 C-18 20 -8 31.5 8 31.5 C22 31.5 31 21 31 7 C27 11 23 9 17 9 C8 9 0 19 -8 11 C-12 7 -12 3 -12 -1 Z',
  full: 'M-19 0 C-22 24 -8 44 10 44 C27 44 34 24 31.5 5 C28 10 23 8 17 8 C8 8 -1 17 -9 8 C-12 4 -12 1 -12 -2 Z',
};

function drawEyes(c: SkCanvas, look: Look, blink: boolean) {
  const ink = '#2A1D17', skin = SKINS[look.skin];
  for (const [x, w] of [[9, 5.4], [24.3, 4.5]]) {
    if (blink) { c.drawLine(x - w, 1, x + w, 1, line(ink, 2.4)); continue; }
    const h = look.eyes === 'almond' ? 11.5 : look.eyes === 'soft' ? 10.5 : 14;
    const rx = look.eyes === 'almond' || look.eyes === 'soft' ? w * 1.12 : w;
    c.drawOval(rect(x - rx, -h / 2, rx * 2, h), fill('#FFFFFF'));
    const ix = x + 0.7, iw = w * 0.8, ih = Math.min(h * 0.92, 11.5);
    c.drawOval(rect(ix - iw, -ih / 2 + 0.3, iw * 2, ih), fill(ink));
    c.drawOval(rect(ix - iw * 0.66, ih * 0.04, iw * 1.32, ih * 0.38), fill(EYE_COLORS[look.eyeColor]));
    c.drawCircle(ix + 1.2, -ih * 0.2, 1.8, fill('#FFFFFF'));
    if (look.eyes === 'relaxed') c.drawPath(shape(`M${x - rx - 1} ${-h / 2 + 4.6} Q${x} ${-h / 2 + 2} ${x + rx + 1} ${-h / 2 + 4.6} V${-h / 2 - 1} H${x - rx - 1} Z`), fill(skin.light));
    // Upper eyelid: a soft arch that follows the eye
    const lid = look.eyes === 'relaxed' ? 4.6 : h * 0.3, rise = look.eyes === 'relaxed' ? 2 : -h * 0.2;
    if (look.eyes !== 'round') c.drawPath(shape(`M${x - rx} ${-h / 2 + lid} Q${x} ${-h / 2 + rise} ${x + rx} ${-h / 2 + lid}`), line(ink, look.eyes === 'lashes' ? 2.4 : 1.9));
    if (look.eyes === 'lashes') {
      const s = x < 15 ? -1 : 1; // lashes point away from the nose
      c.drawLine(x + s * rx, -h / 2 + 4, x + s * (rx + 3), -h / 2 + 1.4, line(ink, 1.9));
      c.drawLine(x + s * rx * 0.75, -h / 2 + 1.8, x + s * (rx + 0.6), -h / 2 - 1.4, line(ink, 1.8));
    }
  }
}

export function drawFace(c: SkCanvas, look: Look, t: number, mouthCovered: boolean) {
  const skin = SKINS[look.skin];
  const hair = HAIR_COLORS[look.hairColor][0];
  hairBehindFace(c, look);
  c.drawCircle(3, 0, 29, grad(-10, -28, 14, 30, [skin.light, skin.base]));
  c.drawCircle(-20, 5, 7, fill(skin.base));
  c.drawCircle(-20, 5, 3.4, fill(skin.shade));
  c.drawCircle(3, 12, 5, fill('#F0705E', 0.3));
  c.drawCircle(28.5, 11, 3.2, fill('#F0705E', 0.3));
  if (look.beard !== 'none') c.drawPath(shape(BEARD_SHAPES[look.beard]), fill(hair, look.beard === 'stubble' ? 0.3 : 1));

  drawEyes(c, look, t % 3.7 < 0.13);
  const brow = {
    soft: ['M4 -12.5 Q9 -16 14 -13.8 M21 -13.8 Q25 -16 28 -13', 2.2],
    thick: ['M3.5 -12.5 Q9 -16 14.5 -13.6 M20.8 -13.6 Q25 -16 28.4 -13', 3.6],
    arched: ['M3.5 -11.8 Q8 -18 14.5 -14.6 M20.6 -14.6 Q26 -17.6 28.8 -12.6', 2.1],
  } as const;
  c.drawPath(shape(brow[look.brows][0]), line(hair, brow[look.brows][1]));
  const nose = { button: 'M16.5 6 Q18.5 8.4 20.5 6', wide: 'M14 5.5 Q15 8 17.5 7.2 Q20 8.4 22.5 5.5', straight: 'M18.5 0 Q21.5 5.4 20.5 6.6 Q18.6 8 16.5 6.8' };
  c.drawPath(shape(nose[look.nose]), line(skin.shade, 2.2));

  if (!mouthCovered) {
    const lip = look.beard === 'full' || look.beard === 'short' || look.beard === 'goatee' ? '#E08A7B' : skin.lip;
    if (look.mouth === 'grin') {
      c.drawPath(shape('M10.5 13.5 C14 15 22 15 26 13 C25 21 20 23.5 17 23 C13.5 22.5 11 19 10.5 13.5 Z'), fill('#7A2E2B'));
      c.drawPath(shape('M10.5 13.5 C14 15 22 15 26 13 L25.2 16.4 C21 17.6 15 17.8 11.3 16.8 Z'), fill('#FFFFFF'));
    } else if (look.mouth === 'full') {
      c.drawPath(shape('M12 15.5 C14 12.5 16.5 13 18 14.2 C19.5 13 22 12.5 24.5 15 C22 20 14.5 20.5 12 15.5 Z'), fill(lip));
      c.drawPath(shape('M12.6 15.6 Q18 17.4 24 15.2'), line('#5F2420', 1.2, 0.6));
    } else c.drawPath(shape(look.mouth === 'calm' ? 'M13.5 15.5 Q18 17 22.5 15' : 'M13 13.5 Q18 19 23.5 13'), line(lip, 2.6));
  }
  hairOnTop(c, look);
}
