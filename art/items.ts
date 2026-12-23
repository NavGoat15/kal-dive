// Loot, coins, chests and menu icons. Every drawing is centered on (0, 0) and about 40 units wide.
import type { SkCanvas } from '@shopify/react-native-skia';
import { fill, grad, line, radial, rect, round, shape } from './pen.ts';

const GOLD = ['#FFE58A', '#E8A71C'], SILVER = ['#F6FAFC', '#A5B5C0'];

const ITEMS: Record<string, (c: SkCanvas) => void> = {
  seashell: (c) => {
    c.drawPath(shape('M0 15 C-6 15 -8 11 -8 11 C-20 4 -20 -10 -10 -14 C-6 -18 6 -18 10 -14 C20 -10 20 4 8 11 C8 11 6 15 0 15 Z'), grad(0, -16, 0, 15, ['#FFD9C9', '#FF9E8C']));
    c.drawPath(shape('M0 9 V-15 M-4 9 L-10 -11 M4 9 L10 -11 M-6 9 L-15 -2 M6 9 L15 -2'), line('#F07F70', 1.8));
  },
  seaglass: (c) => {
    c.drawPath(shape('M-13 4 C-15 -8 -4 -16 4 -13 C14 -10 17 0 11 8 C6 15 -10 14 -13 4 Z'), grad(-10, -12, 10, 12, ['#B9FBE0', '#3FC6A0']));
    c.drawPath(shape('M-7 -3 C-5 -8 -1 -9 3 -9'), line('#FFFFFF', 3, 0.8));
  },
  flipflop: (c) => {
    c.drawPath(shape('M-9 -10 C-9 -19 7 -20 9 -10 C10 -3 6 2 7 9 C8 19 -7 19 -8 9 C-8 2 -9 -3 -9 -10 Z'), grad(0, -18, 0, 17, ['#5CC8FF', '#2C8DE0']));
    c.drawPath(shape('M0 -11 C-5 -6 -8 -2 -7 3 M0 -11 C5 -6 7 -2 6 3'), line('#FFE36B', 3.4));
  },
  sunglasses: (c) => {
    c.drawRRect(round(-19, -7, 17, 14, 6), grad(0, -7, 0, 7, ['#4A3B6B', '#A85AA5']));
    c.drawRRect(round(2, -7, 17, 14, 6), grad(0, -7, 0, 7, ['#4A3B6B', '#A85AA5']));
    c.drawPath(shape('M-3 -3 Q0 -6 3 -3 M-19 -4 L-20 -9 M19 -4 L20 -9'), line('#FF7A59', 3));
    c.drawPath(shape('M-15 -3 L-11 -4 M6 -3 L10 -4'), line('#FFFFFF', 2, 0.8));
  },
  toyduck: (c) => {
    c.drawPath(shape('M-17 1 C-13 5 -8 2 -4 0 H8 C16 0 17 14 4 15 H-6 C-15 15 -18 8 -17 1 Z'), grad(0, 0, 0, 15, ['#FFE36B', '#F8BE2C']));
    c.drawCircle(6, -7, 9, fill('#FFE05C'));
    c.drawPath(shape('M13 -7 Q21 -8 19 -4 Q16 -1 12 -3 Z'), fill('#FF8A3D'));
    c.drawCircle(8, -9, 1.9, fill('#33261F'));
    c.drawPath(shape('M-7 6 Q-1 11 5 6'), line('#E39F17', 2.2));
  },
  silverring: (c) => {
    c.drawCircle(0, 4, 11, line('#A5B5C0', 5));
    c.drawCircle(0, 4, 11, line('#EEF4F7', 2));
    c.drawPath(shape('M-7 -11 L-4 -16 H4 L7 -11 L0 -4 Z'), grad(0, -16, 0, -4, ['#D9F6FF', '#5CC8FF']));
  },
  silverspoon: (c) => {
    c.save(); c.rotate(38, 0, 0);
    c.drawPath(shape('M0 -2 V18'), line('#A5B5C0', 4.5));
    c.drawPath(shape('M0 -2 V18'), line('#EEF4F7', 1.6));
    c.drawOval(rect(-7, -20, 14, 20), grad(-7, -20, 7, 0, SILVER));
    c.drawPath(shape('M-3 -14 Q-1 -17 2 -16'), line('#FFFFFF', 2));
    c.restore();
  },
  oldwatch: (c) => {
    c.drawPath(shape('M-5 -19 H5 L6 -9 H-6 Z M-6 9 H6 L5 19 H-5 Z'), fill('#8A5A3B'));
    c.drawCircle(0, 0, 12, grad(-10, -10, 10, 10, GOLD));
    c.drawCircle(0, 0, 8.6, fill('#FFFBEF'));
    c.drawPath(shape('M0 0 V-5 M0 0 L4 2'), line('#5B3A29', 2));
    c.drawRRect(round(11, -2, 4, 4, 1.5), fill('#E8A71C'));
  },
  goldnecklace: (c) => {
    c.drawPath(shape('M-15 -14 C-14 4 -6 7 0 7 C6 7 14 4 15 -14'), line('#C98A10', 4.4));
    c.drawPath(shape('M-15 -14 C-14 4 -6 7 0 7 C6 7 14 4 15 -14'), line('#FFE58A', 2));
    c.drawCircle(0, 11, 7.5, grad(-6, 4, 6, 18, GOLD));
    c.drawCircle(0, 11, 4, fill('#E5383B'));
    c.drawCircle(-1.4, 9.6, 1.4, fill('#FFFFFF', 0.9));
  },
};

export const drawItem = (c: SkCanvas, id: string) => ITEMS[id](c);

export function drawCoin(c: SkCanvas) {
  c.drawCircle(0, 0, 10, fill('#D9920F'));
  c.drawCircle(0, -0.8, 8.8, grad(-7, -7, 7, 7, GOLD));
  c.drawCircle(0, -0.8, 5.8, line('#D9920F', 1.6));
  c.drawPath(shape('M-3.2 0.6 Q-1.6 -1.6 0 0.6 T3.2 0.6'), line('#B97A0A', 1.8));
}

export function drawChest(c: SkCanvas, open: boolean) {
  c.drawOval(rect(-24, 9, 48, 9), fill('#0B3A53', 0.18));
  if (open) {
    c.drawPath(shape('M-20 -4 L-23 -20 C-14 -29 14 -29 23 -20 L20 -4 Z'), grad(0, -28, 0, -4, ['#8E5A34', '#6B4024']));
    c.drawOval(rect(-19, -9, 38, 11), fill('#3A2214'));
  } else {
    c.drawPath(shape('M-21 -2 V-9 C-21 -21 21 -21 21 -9 V-2 Z'), grad(0, -19, 0, -2, ['#C98550', '#9A5F35']));
  }
  c.drawRRect(round(-21, -4, 42, 18, 4), grad(0, -4, 0, 14, ['#B8743F', '#80492A']));
  c.drawPath(shape('M-21 -3 H21 M-13 -3 V13 M13 -3 V13'), line('#F0BE4B', 3.2));
  c.drawRRect(round(-5, -7, 10, 11, 3), fill('#FFE58A'));
  c.drawCircle(0, -2, 1.8, fill('#6B4024'));
}

export function drawGlow(c: SkCanvas, color: string, r: number) {
  c.drawCircle(0, 0, r, radial(0, 0, r, [`${color}88`, `${color}33`, `${color}00`], [0, 0.55, 1]));
}

// Icons in a 24 x 24 box, drawn with one color
const ICON_PATHS = {
  home: 'M4 11.5 L12 4.5 L20 11.5 M6.5 10 V19 H17.5 V10 M10.5 19 V14.5 H13.5 V19',
  map: 'M4 6.5 L9.5 4.5 L14.5 6.5 L20 4.5 V17.5 L14.5 19.5 L9.5 17.5 L4 19.5 Z M9.5 4.5 V17.5 M14.5 6.5 V19.5',
  market: 'M5 9.5 L6.5 4.5 H17.5 L19 9.5 M5 9.5 C5 12.4 9.6 12.4 9.6 9.5 C9.6 12.4 14.4 12.4 14.4 9.5 C14.4 12.4 19 12.4 19 9.5 Z M6.5 12.5 V19.5 H17.5 V12.5',
  quests: 'M6 4.5 H18 V19.5 H6 Z M9 9 H15 M9 12.5 H15 M9 16 H12.5',
  diver: 'M4 8 H20 V13 C20 15.5 17.5 16.5 15.5 15.5 L13.5 13.8 C12.6 13 11.4 13 10.5 13.8 L8.5 15.5 C6.5 16.5 4 15.5 4 13 Z',
  gear: 'M12 8.7 A3.3 3.3 0 1 0 12 15.3 A3.3 3.3 0 1 0 12 8.7 M12 3.5 V6 M12 18 V20.5 M3.5 12 H6 M18 12 H20.5 M6 6 L7.8 7.8 M16.2 16.2 L18 18 M6 18 L7.8 16.2 M16.2 7.8 L18 6',
  pause: 'M9 6.5 V17.5 M15 6.5 V17.5',
  bag: 'M7 9 C4 14 5.5 19.5 12 19.5 C18.5 19.5 20 14 17 9 Z M9 9 V7.5 A3 3 0 0 1 15 7.5 V9',
  arrow: 'M12 19 V5 M6.5 10.5 L12 5 L17.5 10.5',
  heart: 'M12 19 C3 13 4 6 8.5 6 C10.5 6 12 8 12 8 C12 8 13.5 6 15.5 6 C20 6 21 13 12 19 Z',
  air: 'M9.5 10 A4.5 4.5 0 1 0 9.6 10 M17 5 A2.5 2.5 0 1 0 17.1 5 M17.5 14.5 A1.6 1.6 0 1 0 17.6 14.5',
  chevron: 'M8 10 L12 14 L16 10',
};
export type IconName = keyof typeof ICON_PATHS;
export const drawIcon = (c: SkCanvas, name: IconName, color: string) => c.drawPath(shape(ICON_PATHS[name]), line(color, 2.1));
