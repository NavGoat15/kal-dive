// Small drawing helpers. Paints, gradients and shapes are made once and reused, which keeps drawing fast.
import { PaintStyle, Skia, StrokeCap, StrokeJoin, TileMode, type SkCanvas, type SkPaint, type SkPath, type SkPicture } from '@shopify/react-native-skia';

const cache = new Map<string, SkPaint>();
const shapes = new Map<string, SkPath>();
const pictures = new Map<string, SkPicture>();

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

export function record(draw: (c: SkCanvas) => void): SkPicture {
  const rec = Skia.PictureRecorder();
  draw(rec.beginRecording(Skia.XYWHRect(-5000, -5000, 10000, 30000)));
  const picture = rec.finishRecordingAsPicture();
  rec.dispose(); // browsers do not free drawing memory by themselves
  return picture;
}

/** A drawing that never changes: recorded the first time, then replayed. */
export function still(key: string, draw: (c: SkCanvas) => void): SkPicture {
  let p = pictures.get(key);
  if (!p) pictures.set(key, (p = record(draw)));
  return p;
}

/** Draw a shape that is only needed for this one frame, then free its memory. */
export function drawOnce(c: SkCanvas, path: SkPath, ...paints: SkPaint[]) {
  for (const p of paints) c.drawPath(path, p);
  path.dispose();
}
