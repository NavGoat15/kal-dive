// Test builds only (see App.tsx): draws many pictures on one sheet, so all art can be checked at a glance.
import { Skia, type SkCanvas } from '@shopify/react-native-skia';
import { bakeDiver, drawDiver, drawGearIcon } from '../art/diver';
import { drawItem } from '../art/items';
import { bakeCreatures, drawBent } from '../art/creatures';
import { Atlas, type Ctx } from '../art/sprites';
import { standPose } from '../art/swim';
import { GATES, drawBoulder, drawCaveMouth, drawExit, drawFloor, drawJet, drawKey, drawMural, drawPocket, drawSpikes, drawSwitch, drawVent, ZONE_DECOR } from '../art/places';
import { SLOTS, type GearLevels } from '../data/gear';
import { LOOT } from '../data/loot';
import type { Look } from '../data/looks';

type Cell = (c: SkCanvas) => void;
function sheet(cells: Cell[], cols: number, size: number, bg = '#22363E') {
  const w = cols * size, h = Math.ceil(cells.length / cols) * size, sf = Skia.Surface.Make(w, h)!, c = sf.getCanvas();
  c.clear(Skia.Color(bg));
  cells.forEach((draw, i) => { c.save(); c.translate((i % cols) * size, Math.floor(i / cols) * size); c.clipRect(Skia.XYWHRect(0, 0, size, size), 1, true); draw(c); c.restore(); });
  sf.flush();
  return `data:image/png;base64,${sf.makeImageSnapshot().encodeToBase64()}`;
}
const mid = (size: number, k: number, draw: Cell): Cell => (c) => { c.translate(size / 2, size / 2); c.scale(k, k); draw(c); };
(globalThis as Record<string, unknown>).gallery = {
  loot: () => sheet(LOOT.map((l) => mid(130, 2.6, (c) => drawItem(c, l.id))), 9, 130),
  gear: (from: number) => sheet(SLOTS.flatMap((slot) => [from, from + 1].flatMap((level) => (slot === 'suit' ? [false] : [false, true]).map((alt) => (c: SkCanvas) => { c.scale(1.5, 1.5); drawGearIcon(c, { slot, level, alt }, false); }))), 8, 150),
  places: () => sheet([...ZONE_DECOR.flat().map((d) => mid(220, 2, (c) => { c.translate(0, 38); d(c); })), ...Object.values(GATES).map((d) => mid(220, 0.95, d)), mid(220, 1.2, drawCaveMouth), mid(220, 1.3, drawExit), mid(220, 1.8, drawPocket), mid(220, 2, drawKey), mid(220, 2, (c) => drawSwitch(c, false)), mid(220, 2, (c) => drawSwitch(c, true)), mid(220, 1.5, drawSpikes), mid(220, 2, drawBoulder), mid(220, 1.6, drawVent), mid(220, 0.6, (c) => { c.translate(0, 150); drawJet(c); }), ...[0, 1, 2, 3, 4, 5].map((z) => mid(220, 1.6, (c) => drawMural(c, z))), mid(220, 0.3, (c) => { c.translate(-350, 0); drawFloor(0)(c); })], 7, 220),
  foes: (ocean: number) => {
    const atlas = new Atlas(), art = bakeCreatures(atlas, 1.6, ocean), names = Object.keys(art), el = document.createElement('canvas'), W = 250;
    el.width = 8 * W; el.height = Math.ceil((names.length * 2) / 8) * 180;
    const x = el.getContext('2d') as Ctx;
    x.fillStyle = '#22363E'; x.fillRect(0, 0, el.width, el.height);
    names.flatMap((n) => [[n, false], [n, true]] as const).forEach(([n, open], i) => { const a = art[n], k = Math.min(230 / a.art.box[2], 165 / a.art.box[3]); x.save(); x.translate((i % 8) * W + W / 2 - (a.art.box[0] + a.art.box[2] / 2) * k, Math.floor(i / 8) * 180 + 90 - (a.art.box[1] + a.art.box[3] / 2) * k); x.scale(k, k); drawBent(x, a, 1.3, open); x.restore(); });
    return el.toDataURL();
  },
  divers: (alt: boolean) => {
    const el = document.createElement('canvas'); el.width = 6 * 330; el.height = 560;
    const x = el.getContext('2d') as Ctx; x.fillStyle = '#22363E'; x.fillRect(0, 0, el.width, el.height);
    [4, 5, 6, 7, 8, 9].forEach((n) => { const gear = Object.fromEntries(SLOTS.map((k) => [k, n])) as unknown as GearLevels; gear.alt = Object.fromEntries(SLOTS.map((k) => [k, alt])); const look = { name: '', body: n % 2 ? 'guy' : 'girl', skin: 'tan', hair: 'wavy', hairColor: 'brown', beard: 'none', eyes: 'round', eyeColor: 'brown', brows: 'thick', nose: 'straight', mouth: 'calm' } as Look; const d = bakeDiver(gear, look, 2.5); x.save(); x.translate(n * 330 - 170, 260); x.scale(2.3, 2.3); drawDiver(x, d, standPose(1)); x.restore(); });
    return el.toDataURL();
  },
};

// Every picture placed on a page, to find what takes the memory of the phone
const placed: [key: string, w: number, h: number][] = ((globalThis as Record<string, unknown>).placed = []) as never;
const proto = Atlas.prototype as unknown as { place: (k: string, b: unknown, w: number, h: number) => unknown };
const place = proto.place;
proto.place = function (k, b, w, h) { placed.push([k, w, h]); return place.call(this, k, b, w, h); };
