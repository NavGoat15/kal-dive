// Shared look: colors, cards, buttons and small drawings used on every page.
import { Skia, type SkCanvas, type SkSurface } from '@shopify/react-native-skia';
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { Image, Modal, PixelRatio, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { bakeDiver, drawGearIcon, type DiverParts } from '../art/diver';
import { drawCoin, drawIcon, drawItem, TAB_ICONS, type IconName } from '../art/items';
import { grad } from '../art/pen';
import { context, type Ctx } from '../art/sprites';
import { drawBackHair, drawFace } from '../art/face';
import type { GearLevels, Slot } from '../data/gear';
import type { Look } from '../data/looks';

export const C = {
  ink: '#0B3A53', soft: '#54788A', page: '#E4F6F8', card: '#FFFFFF', line: '#D3E9ED',
  main: '#0E9FB5', mainDark: '#0B7F93', off: '#BFD3DA', gold: '#B87A08', red: '#D93A3C',
};

export type Page = 'Diver' | 'Quests' | 'Home' | 'Market' | 'Map';
/** Every page has its own color: strong for its title bar and buttons, pale for its background. */
export const PAGE: Record<Page, { strong: string; pale: string }> = {
  Diver: { strong: '#D9481F', pale: '#FFF0E8' },
  Quests: { strong: '#7A4BD6', pale: '#F3ECFF' },
  Home: { strong: '#0B7F93', pale: '#E4F6F8' },
  Market: { strong: '#14804B', pale: '#E7F8EC' },
  Map: { strong: '#2566CF', pale: '#E6F1FF' },
};

export function T({ children, size = 15, bold, color = C.ink, style, lines }: { children: ReactNode; size?: number; bold?: boolean; color?: string; style?: StyleProp<TextStyle>; lines?: number }) {
  return <Text numberOfLines={lines} maxFontSizeMultiplier={1.25} style={[{ fontSize: size, color, fontWeight: bold ? '800' : '500' }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({ title, onPress, kind = 'main', disabled, style, size = 16, color = C.mainDark }: { title: string; onPress: () => void; kind?: 'main' | 'quiet' | 'danger'; disabled?: boolean; style?: StyleProp<ViewStyle>; size?: number; color?: string }) {
  const bg = disabled ? C.off : kind === 'main' ? color : kind === 'danger' ? C.red : '#DDF1F4';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: bg, transform: [{ scale: pressed ? 0.96 : 1 }] }, style]}>
      <T bold size={size} color={disabled ? C.soft : kind === 'quiet' ? C.ink : '#FFFFFF'} style={{ textAlign: 'center' }}>{title}</T>
    </Pressable>
  );
}

// Icons are drawn once at the phone's full sharpness, then reused as normal images.
// A live canvas for each icon would be far too heavy for a page full of them.
const images = new Map<string, string>();
const PAD_PX = 640; // one shared drawing surface; bigger than any icon on any phone
let pad: SkSurface | null = null;
function Drawing({ id, size, draw }: { id: string; size: number; draw: (c: SkCanvas) => void }) {
  const key = `${id}/${size}`;
  let uri = images.get(key);
  if (!uri) {
    const px = Math.min(PAD_PX, Math.ceil(size * PixelRatio.get()));
    pad ??= Skia.Surface.Make(PAD_PX, PAD_PX)!;
    const canvas = pad.getCanvas();
    canvas.clear(Skia.Color('#00000000'));
    canvas.save();
    canvas.scale(px / size, px / size);
    draw(canvas);
    canvas.restore();
    pad.flush();
    const shot = pad.makeImageSnapshot(Skia.XYWHRect(0, 0, px, px));
    uri = `data:image/png;base64,${shot.encodeToBase64()}`;
    shot.dispose();
    if (images.size > 400) images.clear(); // trying many faces makes many pictures
    images.set(key, uri);
  }
  return <Image source={{ uri }} style={{ width: size, height: size }} fadeDuration={0} />;
}

export function Icon({ name, size = 24, color = C.ink }: { name: IconName; size?: number; color?: string }) {
  return <Drawing id={`icon${name}${color}`} size={size} draw={(c) => { c.scale(size / 24, size / 24); drawIcon(c, name, color); }} />;
}

export function ItemIcon({ id, size = 48 }: { id: string; size?: number }) {
  return <Drawing id={`item${id}`} size={size} draw={(c) => { c.translate(size / 2, size / 2); c.scale(size / 48, size / 48); drawItem(c, id); }} />;
}

export function GearIcon({ slot, level, locked = false, size = 56 }: { slot: Slot; level: number; locked?: boolean; size?: number }) {
  return <Drawing id={`gear${slot}${level}${locked}`} size={size} draw={(c) => { c.scale(size / 100, size / 100); drawGearIcon(c, slot, level, locked); }} />;
}

export function TabIcon({ page, size = 32 }: { page: Page; size?: number }) {
  return <Drawing id={`tab${page}`} size={size} draw={(c) => { c.scale(size / 32, size / 32); TAB_ICONS[page](c); }} />;
}

/** The diver's face in a circle. */
export function Avatar({ look, size }: { look: Look; size: number }) {
  const id = Object.entries(look).filter(([k]) => k !== 'name').map(([, v]) => v).join();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <Drawing id={`face${id}`} size={size} draw={(c) => {
        c.scale(size / 100, size / 100);
        c.drawRect(Skia.XYWHRect(0, 0, 100, 100), grad(0, 0, 0, 100, ['#D8F6FA', '#7FD8E6']));
        c.translate(48, 60);
        c.scale(0.86, 0.86);
        drawBackHair(c, look);
        drawFace(c, look, 1, false);
      }} />
    </View>
  );
}

/** Red "!" that says: there is something to do here. Goes on the top right of its parent. */
export function Mark({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View pointerEvents="none" accessibilityLabel="Something to do here" style={[s.mark, style]}><T bold size={13} color="#FFFFFF" style={{ lineHeight: 17 }}>!</T></View>;
}

export function Coins({ n, size = 18, color = C.ink }: { n: number; size?: number; color?: string }) {
  return (
    <View style={s.row} accessibilityLabel={`${n} coins`}>
      <Drawing id="coin" size={size + 4} draw={(c) => { c.translate(size / 2 + 2, size / 2 + 2); c.scale(size / 21, size / 21); drawCoin(c); }} />
      <T bold size={size} color={color}>{n.toLocaleString('en-US')}</T>
    </View>
  );
}

/** Image pixels per screen point. More than this cannot be seen, but costs a lot of speed. */
export const sharpness = (max: number) => Math.min(window.devicePixelRatio || 1, max);

/** A canvas that is redrawn on every frame, without involving the rest of the page. */
export function Animated2D({ width, height, sharp, opaque = false, draw }: { width: number; height: number; sharp: number; opaque?: boolean; draw: (ctx: Ctx, dt: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  useLayoutEffect(() => { latest.current = draw; });
  useEffect(() => {
    const el = canvas.current!;
    el.width = Math.round(width * sharp);
    el.height = Math.round(height * sharp);
    const ctx = context(el, opaque);
    let id = 0, last = 0;
    const loop = (now: number) => {
      id = requestAnimationFrame(loop);
      // A late frame moves everything further, but a long pause (app in the background) must not become one giant step
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
      if (!opaque) ctx.clearRect(0, 0, width, height);
      latest.current(ctx, dt);
    };
    id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); el.width = el.height = 0; };
  }, [width, height, sharp, opaque]);
  return <canvas ref={canvas} style={{ width, height, display: 'block', pointerEvents: 'none' }} />;
}

/** The parts of one diver, drawn again only when the look or gear changes. */
export function useDiver(gear: GearLevels, look: Look, res: number): DiverParts {
  const key = JSON.stringify([gear, { ...look, name: '' }, res]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key holds everything that matters
  const parts = useMemo(() => bakeDiver(gear, look, res), [key]);
  useEffect(() => () => parts.atlas.free(), [parts]);
  return parts;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={s.shade}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <Card style={s.sheet}>
          <T bold size={22} style={{ textAlign: 'center', marginBottom: 6 }}>{title}</T>
          {children}
        </Card>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 22, padding: 16, shadowColor: '#0B5E78', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  button: { minHeight: 48, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 10, justifyContent: 'center' },
  mark: { position: 'absolute', top: -5, right: -5, width: 21, height: 21, borderRadius: 11, backgroundColor: '#E5383B', borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shade: { flex: 1, backgroundColor: '#0B3A5399', justifyContent: 'center', alignItems: 'center', padding: 24 },
  sheet: { width: '100%', maxWidth: 380, gap: 10, padding: 22, borderRadius: 28 },
});
