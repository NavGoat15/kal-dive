// The diver and every piece of gear. Each piece is one function, used both on the diver and as its market icon.
import { BlendMode, Skia, type SkCanvas } from '@shopify/react-native-skia';
import type { GearLevels, Slot } from '../data/gear.ts';
import { SKINS, type Look } from '../data/looks';
import { drawBackHair, drawFace } from './face';
import { fill, grad, line, radial, rect, round, shape } from './pen.ts';
import { Atlas, put, turn, type Box, type Ctx, type Sprite } from './sprites';

const rad = (deg: number) => (deg * Math.PI) / 180;

const SUITS = [
  { body: ['#B3BEC5', '#87949E'], trim: '#D3DBE0', limb: '#9AA7B0' },
  { body: ['#2C5566', '#173543'], trim: '#35C27E', limb: '#234959' },
];

type Piece = (c: SkCanvas, lv: number, skin?: string) => void;
const ICON_SKIN = SKINS.light.base;

const torso: Piece = (c, lv, skin = ICON_SKIN) => {
  const s = SUITS[lv - 1];
  c.drawRRect(round(-24, -34, 48, 66, 21), grad(-20, -30, 22, 30, s.body));
  if (lv === 1) {
    // Tank-top cut: skin at the shoulders and chest, two straps, and a patched hole
    c.drawPath(shape('M-24 -8 C-24 -26 -18 -34 -8 -34 H8 C18 -34 24 -26 24 -8 C20 -14 17 -18 16 -20 H-14 C-17 -18 -20 -14 -24 -8 Z'), fill(skin));
    c.drawPath(shape('M-15 -20 C-10 -10 14 -10 17 -20 L17 -16 H-15 Z'), fill(skin));
    c.drawPath(shape('M-14 -31 C-14 -16 -6 -11 2 -11 C10 -11 17 -16 17 -31'), line(s.body[0], 6.5));
    c.drawPath(shape('M-11 -31 C-11 -19 -5 -14 2 -14 C9 -14 14 -19 14 -31'), line(s.trim, 2));
    c.drawRRect(round(-14, 10, 12, 11, 3), fill('#A3AEB6'));
    c.drawPath(shape('M-14 13 h-3 M-14 18 h-3 M-2 13 h3 M-2 18 h3'), line('#6E7B85', 1.5));
  } else {
    c.drawPath(shape('M-24 -4 C-12 6 12 6 24 -4 L24 6 C12 16 -12 16 -24 6 Z'), fill(s.trim));
    c.drawPath(shape('M4 -34 V-8'), line('#8FB3BF', 2));
    c.drawPath(shape('M-12 -33 Q3 -24 17 -33'), line('#0F2833', 4));
  }
};

const foot: Piece = (c, lv, skin = ICON_SKIN) => {
  if (lv === 0) {
    c.drawRRect(round(-7, -3, 25, 12, 6), fill(skin));
    c.drawPath(shape('M13 3 v3 M9 4 v2'), line('#00000040', 1.2));
  } else if (lv === 1) {
    c.drawRRect(round(-9, -9, 18, 16, 6), fill('#5A6B77'));
    c.drawRRect(round(-9, -3, 30, 13, 6.5), grad(0, -3, 0, 10, ['#8597A3', '#5F717D']));
    c.drawRRect(round(-9, 6, 30, 5, 2.5), fill('#D7E0E5'));
    c.drawPath(shape('M4 -1 l5 0 M7 2 l5 0'), line('#D7E0E5', 1.6));
  } else {
    c.drawPath(shape('M4 -6 C22 -6 38 -9 54 -10 C59 -10 60 -5 58 0 C59 6 58 12 53 11 C36 9 20 10 2 9 Z'), grad(0, 0, 58, 0, ['#1E9C62', '#4FE09C']));
    c.drawPath(shape('M18 -3 L52 -6 M18 2 L54 1 M18 6 L51 7'), line('#17804F', 1.8));
    c.drawRRect(round(-10, -8, 26, 18, 8), fill('#1D3E4C'));
  }
};

const hand: Piece = (c, lv, skin = ICON_SKIN) => {
  if (lv === 0) c.drawCircle(0, 2, 7.5, fill(skin));
  else if (lv === 1) {
    c.drawCircle(0, 3, 9, fill('#E9DDBF'));
    c.drawCircle(-5, 0, 4, fill('#E9DDBF'));
    c.drawRRect(round(-8, -9, 16, 7, 3), fill('#7E9B57'));
    c.drawCircle(-2, 4, 1.4, fill('#7E9B57')); c.drawCircle(3, 2, 1.4, fill('#7E9B57')); c.drawCircle(2, 7, 1.4, fill('#7E9B57'));
  } else {
    c.drawCircle(0, 3, 9, fill('#1D3E4C'));
    c.drawCircle(-5, 0, 4, fill('#1D3E4C'));
    c.drawRRect(round(-8, -9, 16, 7, 3), fill('#35C27E'));
    c.drawPath(shape('M-2 7 Q2 9 5 6'), line('#3E6A7B', 1.6));
  }
};

const belt: Piece = (c, lv) => {
  if (lv === 1) {
    c.drawRRect(round(-25, 14, 50, 8, 4), fill('#3C4A54'));
    for (const x of [-20, 9]) c.drawRRect(round(x, 11, 12, 14, 3.5), grad(0, 11, 0, 25, ['#9FB0BA', '#6D7E89']));
    c.drawRRect(round(-4, 12.5, 10, 11, 2.5), fill('#D7E0E5'));
    c.drawRRect(round(-1, 15.5, 4, 5, 1), fill('#3C4A54'));
  } else {
    c.drawPath(shape('M-20 -30 C-27 -16 -25 6 -17 16 C-10 21 -3 14 -3 6 L-3 -14 C-4 -22 -12 -30 -20 -30 Z M21 -30 C28 -16 26 6 21 16 C15 21 9 14 9 6 L9 -14 C10 -22 14 -30 21 -30 Z'), grad(0, -30, 0, 18, ['#FFD75E', '#F2A92B']));
    c.drawPath(shape('M-17 -20 C-21 -10 -20 0 -15 8 M20 -20 C24 -10 22 0 18 8'), line('#FFF0B8', 2.4));
    c.drawRRect(round(-6, 2, 18, 6, 3), fill('#2FB573'));
  }
};

const bagPiece: Piece = (c, lv) => {
  if (lv === 1) {
    c.drawPath(shape('M-12 -8 C-20 8 -16 26 0 27 C16 26 20 8 12 -8 Z'), fill('#C9D4DA', 0.55));
    c.drawPath(shape('M-13 -2 L10 24 M-16 8 L2 27 M-6 -8 L17 14 M13 -2 L-10 24 M16 8 L-2 27 M6 -8 L-17 14'), line('#7D8D98', 1.5));
    c.drawPath(shape('M-12 -8 C-20 8 -16 26 0 27 C16 26 20 8 12 -8 Z'), line('#7D8D98', 2.4));
    c.drawRRect(round(-14, -12, 28, 6, 3), fill('#5F717D'));
  } else {
    c.drawPath(shape('M-15 -8 C-25 10 -20 33 0 34 C20 33 25 10 15 -8 Z'), grad(0, -8, 0, 34, ['#3CCB87', '#1C8D5A']));
    c.drawPath(shape('M-17 12 C-6 18 6 18 17 12'), line('#BFF3D8', 2.4));
    c.drawOval(rect(-16, -14, 32, 12), fill('#16432F'));
    c.drawOval(rect(-16, -14, 32, 12), line('#D7E0E5', 3));
  }
};

const bottle: Piece = (c) => {
  // Pony bottle, worn on the back (level 2 breathing)
  c.drawRRect(round(-8, -24, 17, 48, 8), grad(-8, 0, 9, 0, ['#27A566', '#55E0A0', '#1E8E57']));
  c.drawRRect(round(-8, -6, 17, 7, 0.5), fill('#E9FFF4', 0.85));
  c.drawRRect(round(-4, -31, 9, 9, 3), fill('#8A9AA4'));
  c.drawRRect(round(-8, -34, 17, 5, 2.5), fill('#3C4A54'));
};

const mouthpiece: Piece = (c, lv) => {
  // Drawn in head space
  if (lv === 1) {
    c.drawPath(shape('M19 14 C10 24 -12 22 -17 6 C-20 -6 -19 -30 -21 -50'), line('#8597A3', 7));
    c.drawPath(shape('M19 14 C10 24 -12 22 -17 6 C-20 -6 -19 -30 -21 -50'), line('#C3D0D8', 2.4));
    c.drawPath(shape('M-20.4 -40 L-21 -52'), line('#FF7A59', 8));
    c.drawRRect(round(12, 9, 12, 9, 4), fill('#4C5B66'));
  } else {
    c.drawPath(shape('M18 16 C6 30 -20 30 -30 34'), line('#24404D', 5));
    c.drawCircle(18, 14, 9, fill('#24404D'));
    c.drawCircle(18, 14, 5, fill('#35C27E'));
  }
};

const maskPiece: Piece = (c, lv) => {
  if (lv === 1) {
    c.drawPath(shape('M-32 -8 Q-12 -14 2 -6'), line('#6E7B85', 5));
    for (const [x, r] of [[7, 11], [25, 9.5]]) {
      c.drawCircle(x, -3, r, fill('#E6F3F5', 0.62));
      c.drawOval(rect(x - r * 0.6, -3, r * 1.2, r * 0.8), fill('#FFFFFF', 0.55));
      c.drawCircle(x, -3, r, line('#8597A3', 3.6));
    }
  } else {
    c.drawPath(shape('M-32 -6 Q-12 -12 0 -6'), line('#1D3E4C', 6));
    c.drawPath(shape('M4 -18 H26 C34 -18 37 -12 36 -3 C35 6 30 9 25 8 C21 7 20 3 17 3 C14 3 12 8 6 9 C-3 9 -6 3 -6 -4 C-6 -13 -3 -18 4 -18 Z'), fill('#A9ECFF', 0.45));
    c.drawPath(shape('M4 -18 H26 C34 -18 37 -12 36 -3 C35 6 30 9 25 8 C21 7 20 3 17 3 C14 3 12 8 6 9 C-3 9 -6 3 -6 -4 C-6 -13 -3 -18 4 -18 Z'), line('#2FB573', 4));
    c.drawPath(shape('M2 -10 L8 -13'), line('#FFFFFF', 3, 0.9));
  }
};

const lightPiece: Piece = (c, lv) => {
  if (lv === 1) {
    c.drawCircle(0, 0, 20, radial(0, 0, 20, ['#B8FF6ACC', '#B8FF6A00']));
    c.drawPath(shape('M0 -9 V9'), line('#D9FF9E', 7));
    c.drawPath(shape('M0 -8 V8'), line('#8BEA3A', 3.5));
    c.drawCircle(0, -13, 2.4, line('#6E7B85', 1.8));
  } else {
    c.drawPath(shape('M7 13 L30 86 H-30 L-7 13 Z'), grad(0, 13, 0, 86, ['#FFF6B8AA', '#FFF6B800']));
    c.drawRRect(round(-5, -10, 10, 20, 4), fill('#1D3E4C'));
    c.drawRRect(round(-8, 5, 16, 9, 3.5), fill('#2FB573'));
    c.drawRRect(round(-6, 12, 12, 3.5, 1.7), fill('#FFFBE0'));
  }
};

const weapon: Piece = (c, lv) => {
  if (lv === 1) {
    c.drawPath(shape('M-3.5 -8 L-3.5 -28 Q-2 -37 4 -40 L4.5 -8 Z'), grad(-4, 0, 5, 0, ['#F4F8FA', '#AEBDC6']));
    c.drawRRect(round(-8, -10, 16, 4.5, 2), fill('#4C5B66'));
    c.drawRRect(round(-4, -8, 8, 19, 3.5), fill('#2D3942'));
    c.drawPath(shape('M-2 -1 h4 M-2 4 h4'), line('#8597A3', 1.6));
  } else {
    c.drawPath(shape('M0 -100 V52'), line('#C08A4E', 5));
    c.drawPath(shape('M0 -100 V52'), line('#E3B67C', 1.6));
    c.drawPath(shape('M0 -98 V-122 M-7 -104 Q-7 -98 0 -98 Q7 -98 7 -104 M-7 -104 V-116 M7 -104 V-116'), line('#DCE6EB', 3.2));
    c.drawRRect(round(-4, -99, 8, 10, 3), fill('#2FB573'));
    c.drawPath(shape('M0 50 Q8 58 1 64 Q-6 58 0 50'), line('#2D3942', 2.4));
  }
};

const computer: Piece = (c, lv) => {
  if (lv === 1) {
    c.drawRRect(round(-9, -3.5, 18, 7, 3), fill('#4C5B66'));
    c.drawCircle(0, 0, 7.5, fill('#8597A3'));
    c.drawCircle(0, 0, 5.6, fill('#FFFFFF'));
    c.drawPath(shape('M0 0 L2.6 -3'), line('#E5533B', 1.6));
  } else {
    c.drawRRect(round(-8, -13, 16, 26, 7), fill('#1D3E4C'));
    c.drawCircle(0, -5, 5.6, fill('#E9FFF4'));
    c.drawPath(shape('M0 -9 L2 -5 L0 -1 L-2 -5 Z'), fill('#E5533B'));
    c.drawCircle(0, 6.5, 4.4, fill('#55E0A0'));
    c.drawPath(shape('M0 6.5 L2.2 4.5'), line('#1D3E4C', 1.4));
  }
};

const art = (lv: number) => Math.min(lv, 2); // drawings exist up to level 2 for now

export interface Pose {
  t: number;
  swim: number; // 0 = standing, 1 = in the water
  power: number; // how hard the diver kicks, 0..1
  facing: number; // 1 = right, -1 = left, between = turning
  tilt: number; // body rotation in degrees, 0 = upright
}

/** Every moving part of one diver, drawn once. Make a new set only when the look or the gear changes. */
export function bakeDiver(gear: GearLevels, look: Look, res: number) {
  const atlas = new Atlas(res > 2 ? 2048 : 1024);
  const skin = SKINS[look.skin];
  const slim = look.body === 'girl' ? 0.88 : 1;
  const suit = SUITS[art(gear.suit) - 1];
  const sleeve = gear.suit > 1 ? suit.limb : null;
  const part = (key: string, box: Box, draw: (c: SkCanvas) => void) => atlas.bake(key, box, res, draw);
  const bone = (key: string, length: number, width: number, color: string, cover: string | null) => part(key, [-13, -13, 26, length + 26], (c) => {
    c.drawLine(0, 0, 0, length, line(color, width));
    if (cover) c.drawLine(0, 0, 0, length * 0.72, line(cover, width + 3.5));
  });
  const side = (tone: string, far: boolean) => ({
    thigh: bone(`thigh${far}`, 25, 16 * slim, tone, suit.limb),
    shin: bone(`shin${far}`, 26, 16 * slim, tone, null),
    foot: part(`foot${far}`, [-13, -14, 76, 30], (c) => foot(c, art(gear.fins), tone)),
    upperArm: bone(`upper${far}`, 22, 13 * slim, tone, sleeve),
    foreArm: bone(`fore${far}`, 22, 13 * slim, tone, null),
    hand: part(`hand${far}`, far && gear.light > 1 ? [-34, -14, 68, 102] : [-14, -14, 28, 30], (c) => {
      if (far && gear.light > 1) lightPiece(c, art(gear.light));
      hand(c, art(gear.gloves), tone);
    }),
  });
  const headBox: Box = [-60, -76, 126, 126];
  const head = (key: string, t: number) => part(key, headBox, (c) => {
    drawFace(c, look, t, gear.breathing > 0);
    if (gear.mask > 0) maskPiece(c, art(gear.mask));
    if (gear.breathing > 0) mouthpiece(c, art(gear.breathing));
  });
  return {
    atlas, slim, gear,
    near: side(skin.base, false),
    far: side(skin.shade, true),
    head: head('head', 1),
    blink: head('blink', 0),
    backHair: ['straight', 'wavy', 'ponytail', 'locs', 'cornrows'].includes(look.hair) ? part('hair', [-60, -40, 104, 116], (c) => drawBackHair(c, look)) : null,
    body: part('body', [-40, -42, 80, 80], (c) => {
      c.save();
      c.scale(slim, 1);
      torso(c, art(gear.suit), skin.base);
      if (gear.buoyancy > 0) belt(c, art(gear.buoyancy));
      c.restore();
      if (gear.light === 1) { c.save(); c.translate(15, -4); c.rotate(12, 0, 0); lightPiece(c, 1); c.restore(); }
      if (gear.computer > 1) {
        c.drawPath(shape('M-16 -24 Q-14 -6 -6 -2'), line('#1D3E4C', 3.4));
        c.save(); c.translate(-5, 6); computer(c, 2); c.restore();
      }
    }),
    bottle: gear.breathing > 1 ? part('bottle', [-12, -38, 24, 66], (c) => bottle(c, 2)) : null,
    bag: gear.bag > 0 ? part('bag', [-26, -18, 52, 56], (c) => bagPiece(c, art(gear.bag))) : null,
    weapon: gear.weapon > 0 ? part('weapon', [-13, -126, 26, 194], (c) => weapon(c, art(gear.weapon))) : null,
    gauge: gear.computer === 1 ? part('gauge', [-11, -10, 22, 20], (c) => computer(c, 1)) : null,
  };
}
export type DiverParts = ReturnType<typeof bakeDiver>;

/** Draws the diver around (0, 0) = the middle of the body. About 200 units tall when upright. */
export function drawDiver(ctx: Ctx, d: DiverParts, p: Pose) {
  const { t, swim, power } = p;
  const breathe = Math.sin(t * 2.1);
  const kick = t * (3 + power * 9);
  const amp = swim * (10 + power * 18);
  const mix = (stand: number, water: number) => stand + (water - stand) * swim;

  ctx.save();
  ctx.scale(Math.abs(p.facing) < 0.15 ? 0.15 * (p.facing < 0 ? -1 : 1) : p.facing, 1);
  turn(ctx, p.tilt);

  // Angles: 0 = straight down, positive = toward the front. The lower part goes under the upper part.
  const limb = (x: number, y: number, a1: number, l1: number, a2: number, l2: number, upper: Sprite, lower: Sprite, end: Sprite, endTurn: number) => {
    const kx = x + Math.sin(rad(a1)) * l1, ky = y + Math.cos(rad(a1)) * l1;
    ctx.save();
    ctx.translate(kx, ky);
    turn(ctx, -a2);
    put(ctx, lower);
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    turn(ctx, -a1);
    put(ctx, upper);
    ctx.restore();
    ctx.save();
    ctx.translate(kx + Math.sin(rad(a2)) * l2, ky + Math.cos(rad(a2)) * l2);
    turn(ctx, endTurn);
    put(ctx, end);
    ctx.restore();
  };
  const leg = (x: number, side: number, parts: DiverParts['near']) => {
    const hip = mix(side * 3, 6 + side * amp * Math.sin(kick));
    const knee = hip - mix(0, 16 + amp * 0.6 * Math.sin(kick - side * 1.1));
    limb(x, 27, hip, 25, knee, 26, parts.thigh, parts.shin, parts.foot, -knee * swim + mix(0, 74));
  };
  const arm = (x: number, a1: number, a2: number, parts: DiverParts['near']) =>
    limb(x * d.slim, -21, a1, 22, a2, 22, parts.upperArm, parts.foreArm, parts.hand, -a2);
  const atHead = (sprite: Sprite) => {
    ctx.save();
    ctx.translate(0, -34 + breathe * 0.8);
    turn(ctx, -p.tilt * 0.72);
    ctx.translate(2, -24);
    put(ctx, sprite);
    ctx.restore();
  };

  if (d.backHair) atHead(d.backHair);
  if (d.bottle) { ctx.save(); ctx.translate(-29, -6); turn(ctx, 6); put(ctx, d.bottle); ctx.restore(); }
  if (d.bag) { ctx.save(); ctx.translate(-27, 24); turn(ctx, -p.tilt * 0.55 + breathe * 3); put(ctx, d.bag); ctx.restore(); }
  arm(17, mix(17 + breathe * 2, 118 + 10 * Math.sin(kick * 0.35)), mix(26 + breathe * 2, 100 + 12 * Math.sin(kick * 0.35 + 0.6)), d.far);
  leg(10, 1, d.far);
  leg(-10, -1, d.near);
  ctx.save();
  ctx.scale(1 + breathe * 0.012, 1 + breathe * 0.008);
  put(ctx, d.body);
  ctx.restore();
  atHead(t % 3.7 < 0.13 ? d.blink : d.head);

  // Near arm on top, holding the weapon
  const a1 = mix(-16 - breathe * 2, -28 + 18 * Math.sin(kick * 0.35 + 2));
  const a2 = mix(-4 - breathe * 2, 22 + 16 * Math.sin(kick * 0.35 + 1.4));
  const wx = -18 * d.slim + Math.sin(rad(a1)) * 22 + Math.sin(rad(a2)) * 22;
  const wy = -21 + Math.cos(rad(a1)) * 22 + Math.cos(rad(a2)) * 22;
  if (d.weapon) { ctx.save(); ctx.translate(wx, wy); turn(ctx, d.gear.weapon === 1 ? -24 : -3); put(ctx, d.weapon); ctx.restore(); }
  arm(-18, a1, a2, d.near);
  if (d.gauge) {
    ctx.save();
    ctx.translate(wx - Math.sin(rad(a2)) * 13, wy - Math.cos(rad(a2)) * 13);
    turn(ctx, -a2);
    put(ctx, d.gauge);
    ctx.restore();
  }
  ctx.restore();
}

// Icons: where the middle of each piece is, and how much to enlarge it to fill a 100 x 100 box.
const ICONS: Record<Slot, { draw: Piece; at: [number, number, number][] }> = {
  suit: { draw: (c, lv) => { c.drawLine(-9, 26, -10, 36, line(SUITS[lv - 1].limb, 19)); c.drawLine(9, 26, 10, 36, line(SUITS[lv - 1].limb, 19)); if (lv > 1) { c.drawLine(-19, -20, -30, -8, line(SUITS[1].limb, 15)); c.drawLine(19, -20, 30, -8, line(SUITS[1].limb, 15)); } torso(c, lv); }, at: [[0, 5, 0.95], [0, 5, 0.95]] },
  breathing: { draw: (c, lv) => (lv === 1 ? mouthpiece(c, 1) : bottle(c, 2)), at: [[1, -17, 1.05], [0, -5, 1.35]] },
  mask: { draw: maskPiece, at: [[2, -4, 1.3], [2, -5, 1.25]] },
  fins: { draw: foot, at: [[6, 1, 2.5], [24, 0, 1.25]] },
  light: { draw: lightPiece, at: [[0, -1, 2.3], [0, 26, 0.95]] },
  weapon: { draw: (c, lv) => { c.rotate(40, 0, lv === 1 ? -14 : -30); weapon(c, lv); }, at: [[0, -14, 1.7], [0, -30, 0.55]] },
  buoyancy: { draw: belt, at: [[0, 18, 1.65], [0, -7, 1.6]] },
  bag: { draw: bagPiece, at: [[0, 8, 1.9], [0, 10, 1.6]] },
  gloves: { draw: hand, at: [[-1, 1, 3.4], [-1, 1, 3.4]] },
  computer: { draw: computer, at: [[0, 0, 4], [0, 0, 2.8]] },
};

/** Gear icon in a 100 x 100 box. Locked gear is a dark silhouette. */
export function drawGearIcon(c: SkCanvas, slot: Slot, level: number, locked: boolean) {
  const lv = art(level);
  const { draw, at } = ICONS[slot];
  const [x, y, s] = at[lv - 1];
  if (locked) {
    const p = Skia.Paint();
    p.setColorFilter(Skia.ColorFilter.MakeBlend(Skia.Color('#33566A'), BlendMode.SrcIn));
    c.saveLayer(p);
  } else c.save();
  c.translate(50, 50);
  c.scale(s, s);
  c.translate(-x, -y);
  draw(c, lv);
  c.restore();
}
