// Small drawing helpers. Paints, gradients and shapes are made once and reused, which keeps drawing fast.
import { BlurStyle, ClipOp, PaintStyle, Skia, StrokeCap, StrokeJoin, TileMode, type SkCanvas, type SkPaint, type SkPath } from '@shopify/react-native-skia';

const cache = new Map<string, SkPaint>();
const shapes = new Map<string, SkPath>();

function remember(key: string, make: () => SkPaint): SkPaint {
  let p = cache.get(key);
  if (!p) cache.set(key, (p = make()));
  return p;
}

function basePaint(): SkPaint {
  const p = Skia.Paint();
  p.setAntiAlias(true);
  return p;
}

export function fill(color: string, alpha = 1): SkPaint {
  const a = Math.round(alpha * 50) / 50; // few alpha steps, so the cache stays small
  return remember(`f${color}${a}`, () => {
    const p = basePaint();
    p.setColor(Skia.Color(color));
    if (a !== 1) p.setAlphaf(p.getAlphaf() * a);
    return p;
  });
}

export function line(color: string, width: number, alpha = 1): SkPaint {
  const a = Math.round(alpha * 50) / 50;
  return remember(`l${color}${width}/${a}`, () => {
    const p = fill(color, a).copy();
    p.setStyle(PaintStyle.Stroke);
    p.setStrokeWidth(width);
    p.setStrokeCap(StrokeCap.Round);
    p.setStrokeJoin(StrokeJoin.Round);
    return p;
  });
}

export function grad(x0: number, y0: number, x1: number, y1: number, colors: string[], pos: number[] | null = null): SkPaint {
  return remember(`g${[x0, y0, x1, y1, colors, pos]}`, () => {
    const p = basePaint();
    p.setDither(true);
    p.setShader(Skia.Shader.MakeLinearGradient({ x: x0, y: y0 }, { x: x1, y: y1 }, colors.map((c) => Skia.Color(c)), pos, TileMode.Clamp));
    return p;
  });
}

export function radial(x: number, y: number, r: number, colors: string[], pos: number[] | null = null): SkPaint {
  return remember(`r${[x, y, r, colors, pos]}`, () => {
    const p = basePaint();
    p.setDither(true);
    p.setShader(Skia.Shader.MakeRadialGradient({ x, y }, r, colors.map((c) => Skia.Color(c)), pos, TileMode.Clamp));
    return p;
  });
}

export function shape(svg: string): SkPath {
  let p = shapes.get(svg);
  if (!p) shapes.set(svg, (p = Skia.Path.MakeFromSVGString(svg)!));
  return p;
}

export const rect = (x: number, y: number, w: number, h: number) => Skia.XYWHRect(x, y, w, h);
export const round = (x: number, y: number, w: number, h: number, r: number) => Skia.RRectXY(Skia.XYWHRect(x, y, w, h), r, r);

/** The colors of the whole game: "Drowned Steel". */
export const INK = '#0A1218', SEA = '#12303A', TEAL = '#2F5D62', STEEL = '#6E7B80', BONE = '#D8D3C4', RUST = '#B5532A';

/** Soft paint. Only for pictures that are drawn once, never while playing. */
export function soft(color: string, blur: number, alpha = 1, width = 0): SkPaint {
  return remember(`s${color}${blur}/${alpha}/${width}`, () => {
    const p = basePaint();
    p.setColor(Skia.Color(color));
    p.setAlphaf(alpha);
    p.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, blur, true));
    if (width > 0) { p.setStyle(PaintStyle.Stroke); p.setStrokeWidth(width); p.setStrokeCap(StrokeCap.Round); p.setStrokeJoin(StrokeJoin.Round); }
    return p;
  });
}

/**
 * A shape with weight: a base color, a deep shadow on its lower right side and a thin cold light on its upper left edge.
 * `inside` adds details that must not leave the shape.
 */
export function solid(c: SkCanvas, svg: string, color: string, depth: number, o: { light?: string; lit?: number; dark?: number; inside?: () => void } = {}) {
  const path = shape(svg);
  c.save();
  c.clipPath(path, ClipOp.Intersect, true);
  c.drawPaint(fill(color));
  o.inside?.();
  c.save(); c.translate(-depth * 0.45, -depth * 0.4);
  c.drawPath(path, soft('#04090D', depth * 0.55, o.dark ?? 0.75, depth * 1.7));
  c.restore();
  c.save(); c.translate(depth * 0.12, depth * 0.12);
  c.drawPath(path, soft(o.light ?? '#CFE3E2', depth * 0.1, o.lit ?? 0.4, depth * 0.24));
  c.restore();
  c.restore();
}

/** Draws something in the shades of another color. `strong` = how much of the old color goes, `bright` = how light it gets. */
export function tint(c: SkCanvas, hex: string, draw: () => void, strong = 0.85, bright = 1.7) {
  const n = parseInt(hex.slice(1), 16), gray = [0.3 * bright * strong, 0.59 * bright * strong, 0.11 * bright * strong];
  const row = (i: number) => { const k = ((n >> (16 - i * 8)) & 255) / 255, r = gray.map((g) => g * k); r[i] += 1 - strong; return [...r, 0, 0]; };
  const p = Skia.Paint();
  p.setColorFilter(Skia.ColorFilter.MakeMatrix([...row(0), ...row(1), ...row(2), 0, 0, 0, 1, 0]));
  c.saveLayer(p);
  draw();
  c.restore();
}

/** Scratches, rust or dirt: short random strokes that are always the same for the same seed. */
export function wear(c: SkCanvas, [x, y, w, h]: readonly [number, number, number, number], n: number, color: string, seed = 1, alpha = 0.5, size = 1) {
  let r = seed * 7919;
  const next = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const a = x + next() * w, b = y + next() * h, l = (1 + next() * 5) * size, k = next() * 6.3;
    c.drawLine(a, b, a + Math.cos(k) * l, b + Math.sin(k) * l, line(color, (0.3 + Math.round(next() * 3) * 0.2) * size, alpha));
  }
}

/** Patches of rust or grime with soft edges. */
export function stain(c: SkCanvas, spots: readonly (readonly [number, number, number])[], color: string, alpha = 0.5) {
  for (const [x, y, r] of spots) c.drawCircle(x, y, r, soft(color, r * 0.4, alpha));
}
