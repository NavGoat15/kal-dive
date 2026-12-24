// The drawing engine (Skia) draws each piece ONCE into an image. While playing, the browser only moves these
// images around, which is far cheaper than redrawing shapes: this is what keeps the game at 60 frames per second.
import { AlphaType, ColorType, Skia, type SkCanvas } from '@shopify/react-native-skia';

export type Ctx = CanvasRenderingContext2D;
export type Box = readonly [x: number, y: number, w: number, h: number]; // in drawing units
export interface Sprite { page: HTMLCanvasElement; sx: number; sy: number; sw: number; sh: number; x: number; y: number; w: number; h: number }

const P3 = { colorSpace: 'display-p3' } as const; // vivid colors on phones that can show them

export const context = (canvas: HTMLCanvasElement, opaque = false) => canvas.getContext('2d', { ...P3, alpha: !opaque })!;

/** A color for direct browser drawing, matching the colors inside the images. */
export function vivid(hex: string, alpha = 1): string {
  const n = parseInt(hex.slice(1, 7), 16);
  return `color(display-p3 ${((n >> 16) / 255).toFixed(4)} ${(((n >> 8) & 255) / 255).toFixed(4)} ${((n & 255) / 255).toFixed(4)} / ${alpha})`;
}

export const NOT_NOW = new Error('Drawing continues later');

/** A few big images that hold many small drawings. */
export class Atlas {
  constructor(private readonly size = 2048) {}
  private pages: HTMLCanvasElement[] = [];
  private ctx: Ctx | null = null;
  private x = 0;
  private y = 0;
  private row = 0;
  private done = new Map<string, Sprite>();

  /** How many more new drawings may be made now. After that, `bake` throws NOT_NOW; the finished ones are kept. */
  allowed = Infinity;

  get(key: string) { return this.done.get(key); }

  /** `res` = image pixels for each drawing unit. */
  bake(key: string, box: Box, res: number, draw: (c: SkCanvas) => void): Sprite {
    const have = this.done.get(key);
    if (have) return have;
    if (this.allowed-- <= 0) throw NOT_NOW;
    const [x, y, w, h] = box;
    const sw = Math.min(this.size - 2, Math.ceil(w * res)), sh = Math.min(this.size - 2, Math.ceil(h * res));
    const surface = Skia.Surface.Make(sw, sh)!;
    const c = surface.getCanvas();
    c.clear(Skia.Color('#00000000'));
    c.scale(sw / w, sh / h);
    c.translate(-x, -y);
    draw(c);
    surface.flush();
    const shot = surface.makeImageSnapshot();
    const pixels = shot.readPixels(0, 0, { width: sw, height: sh, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul }) as Uint8Array;
    shot.dispose();
    surface.dispose();

    const sprite = this.place(key, box, sw, sh);
    this.ctx!.putImageData(new ImageData(new Uint8ClampedArray(pixels), sw, sh, P3), sprite.sx, sprite.sy);
    return sprite;
  }

  /** Same as `bake`, but drawn by the browser itself. Much faster to prepare, so it is used for the big, simple pieces. */
  paint(key: string, box: Box, res: number, draw: (ctx: Ctx) => void): Sprite {
    const have = this.done.get(key); // without this, every step of `warmDive` paints a new copy and phones run out of memory
    if (have) return have;
    if (this.allowed-- <= 0) throw NOT_NOW;
    const [x, y, w, h] = box;
    const sw = Math.min(this.size - 2, Math.ceil(w * res)), sh = Math.min(this.size - 2, Math.ceil(h * res));
    const sprite = this.place(key, box, sw, sh);
    const ctx = this.ctx!;
    ctx.save();
    ctx.beginPath();
    ctx.rect(sprite.sx, sprite.sy, sw, sh);
    ctx.clip();
    ctx.translate(sprite.sx, sprite.sy);
    ctx.scale(sw / w, sh / h);
    ctx.translate(-x, -y);
    draw(ctx);
    ctx.restore();
    return sprite;
  }

  private place(key: string, [x, y, w, h]: Box, sw: number, sh: number): Sprite {
    if (!this.ctx || this.x + sw + 2 > this.size) { this.x = 0; this.y += this.row; this.row = 0; }
    if (!this.ctx || this.y + sh + 2 > this.size) {
      const page = document.createElement('canvas');
      page.width = page.height = this.size;
      this.pages.push(page);
      this.ctx = context(page);
      this.ctx.fillRect(this.size - 1, this.size - 1, 1, 1); // a corner no drawing uses, see `alive`
      this.x = this.y = this.row = 0;
    }
    const sprite = { page: this.pages[this.pages.length - 1], sx: this.x, sy: this.y, sw, sh, x, y, w, h };
    this.x += sw + 2; // a small gap, so neighbors never bleed into each other
    this.row = Math.max(this.row, sh + 2);
    this.done.set(key, sprite);
    return sprite;
  }

  /** False when the pictures were given back, or when the phone threw them away while the game was in the background. */
  alive() {
    const probe = document.createElement('canvas');
    probe.width = this.pages.length;
    probe.height = 1;
    const ctx = probe.getContext('2d', { willReadFrequently: true })!;
    if (!this.pages.length || this.pages.some((p) => !p.width)) return false;
    this.pages.forEach((p, i) => ctx.drawImage(p, this.size - 1, this.size - 1, 1, 1, i, 0, 1, 1));
    return ctx.getImageData(0, 0, this.pages.length, 1).data.every((v, i) => i % 4 !== 3 || v > 0);
  }

  /** Give the memory back right away; phones do not do that quickly by themselves. */
  free() {
    for (const p of this.pages) p.width = p.height = 0;
    this.pages = [];
    this.ctx = null;
    this.done.clear();
  }
}

/** Colors from y0 to y1; each stop is [0..1, color, alpha]. */
export function gradient(ctx: Ctx, y0: number, y1: number, stops: [number, string, number?][]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color, alpha] of stops) g.addColorStop(at, vivid(color, alpha));
  return g;
}

export function put(ctx: Ctx, s: Sprite) {
  ctx.drawImage(s.page, s.sx, s.sy, s.sw, s.sh, s.x, s.y, s.w, s.h);
}

export function putAt(ctx: Ctx, s: Sprite, x: number, y: number, scale = 1) {
  ctx.drawImage(s.page, s.sx, s.sy, s.sw, s.sh, x + s.x * scale, y + s.y * scale, s.w * scale, s.h * scale);
}

export const turn = (ctx: Ctx, degrees: number) => ctx.rotate((degrees * Math.PI) / 180);
