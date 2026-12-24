// Shared look: colors, cards, buttons and small drawings used on every page.
import { Skia, type SkCanvas, type SkSurface } from '@shopify/react-native-skia';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { Image, Modal, PixelRatio, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { bakeDiver, drawGearIcon, type DiverParts } from '../art/diver';
import { drawPortrait } from '../art/creatures';
import { drawCoin, drawCrate, drawIcon, drawItem, drawSupply, type IconName } from '../art/items';
import { BONE, grad, INK, RUST } from '../art/pen';
import { context, type Ctx } from '../art/sprites';
import { drawBackHair, drawFace } from '../art/face';
import type { GearLevels, GearPiece, Slot } from '../data/gear';
import type { Look } from '../data/looks';

export const C = {
  ink: BONE, soft: '#98A5A7', page: INK, card: '#101C23', line: '#2D3D44', deep: '#070D11',
  main: RUST, steel: '#22323A', off: '#18242B', gold: '#D0A04A', red: '#C24440', good: '#6FB48A', bad: '#D0675C',
};

export type Page = 'Diver' | 'Quests' | 'Home' | 'Market' | 'Map';

export const FONT = 'Barlow Condensed';
let textScale = 1;
/** Bigger letters everywhere, chosen in Settings. */
export const setBigText = (on: boolean) => { textScale = on ? 1.14 : 1; };
/** All text. Sizes are a little enlarged here, because the condensed letters are narrow. */
export function T({ children, size = 15, bold, caps, color = C.ink, style, lines }: { children: ReactNode; size?: number; bold?: boolean; caps?: boolean; color?: string; style?: StyleProp<TextStyle>; lines?: number }) {
  return <Text numberOfLines={lines} maxFontSizeMultiplier={1.25} style={[{ fontFamily: FONT, fontSize: size * 1.14 * textScale, color, fontWeight: bold ? '700' : '500', letterSpacing: caps ? 1.2 : 0.2, textTransform: caps ? 'uppercase' : 'none' }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

/** The names of the things the tutorial points at right now. */
export const Glowing = createContext<string[]>([]);
/** A pulsing frame around its parent while the tutorial points at it. */
export function Glow({ name }: { name: string }) {
  return useContext(Glowing).includes(name) ? <div className="glow" /> : null;
}
/** Two cards beside each other: HALF goes on each card, TWO on what holds them. */
export const HALF = { width: 'calc(50% - 6px)' } as unknown as ViewStyle;
export const TWO: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 };
export const FULL: ViewStyle = { width: '100%' };

/** Rust orange ("main") is only for the important action on a page. */
export function Button({ title, onPress, kind = 'quiet', disabled, style, size = 16, glow }: { title: string; onPress: () => void; kind?: 'main' | 'quiet' | 'danger'; disabled?: boolean; style?: StyleProp<ViewStyle>; size?: number; glow?: string }) {
  const bg = disabled ? C.off : kind === 'main' ? C.main : kind === 'danger' ? '#5C1F1F' : C.steel;
  const edge = disabled ? C.line : kind === 'main' ? '#D98A5E' : kind === 'danger' ? '#A8504A' : '#4A5D66';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [s.button, { backgroundColor: bg, borderColor: edge, opacity: pressed ? 0.75 : 1 }, style]}>
      <T bold caps size={size} color={disabled ? '#6E7B80' : kind === 'main' ? '#FFF6EA' : C.ink} style={{ textAlign: 'center' }}>{title}</T>
      {glow && <Glow name={glow} />}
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

export function SupplyIcon({ id, size = 48 }: { id: string; size?: number }) {
  return <Drawing id={`supply${id}`} size={size} draw={(c) => { c.translate(size / 2, size / 2); c.scale(size / 48, size / 48); drawSupply(c, id); }} />;
}

/** A creature or animal. Dark = only its shape. */
export function FoeIcon({ id, size = 64, dark = false }: { id: string; size?: number; dark?: boolean }) {
  return <View style={{ opacity: dark ? 0.16 : 1 }}><Drawing id={`foe${id}`} size={size} draw={(c) => drawPortrait(c, id, size)} /></View>;
}

export function GearIcon({ slot, level, alt, locked = false, size = 56 }: GearPiece & { locked?: boolean; size?: number }) {
  return <Drawing id={`gear${slot}${level}${!!alt}${locked}`} size={size} draw={(c) => { c.scale(size / 100, size / 100); drawGearIcon(c, { slot, level, alt }, locked); }} />;
}

export function Crate({ part, size }: { part: 'inside' | 'front' | 'lid'; size: number }) {
  return <Drawing id={`crate${part}`} size={size} draw={(c) => { c.scale(size / 100, size / 100); drawCrate(c, part); }} />;
}

/** The diver's face in a steel frame. */
export function Avatar({ look, size }: { look: Look; size: number }) {
  const id = Object.entries(look).filter(([k]) => k !== 'name').map(([, v]) => v).join();
  return (
    <View style={{ width: size, height: size, borderRadius: 3, overflow: 'hidden' }}>
      <Drawing id={`face${id}`} size={size} draw={(c) => {
        c.scale(size / 100, size / 100);
        c.drawRect(Skia.XYWHRect(0, 0, 100, 100), grad(0, 0, 0, 100, ['#4B6064', '#12232B']));
        c.translate(53, 55);
        c.scale(0.76, 0.76);
        drawBackHair(c, look);
        drawFace(c, look, true, false);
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

/** Covers the screen while a dive is prepared, so the player never sees a sea that stands still. */
export function GoingDown({ gone = false }: { gone?: boolean }) {
  return <div className={gone ? 'going gone' : 'going'}><Icon name="Home" size={64} color="#B5532A" /><T bold caps size={22}>Going down</T><span><i /></span></div>;
}

/** The parts of one diver, drawn again only when the look or gear changes. `like` and `changed`: see bakeDiver. */
export function useDiver(gear: GearLevels, look: Look, res: number, like?: DiverParts, changed?: Slot): DiverParts {
  const key = JSON.stringify([gear, { ...look, name: '' }, res]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the key holds everything that matters
  const parts = useMemo(() => bakeDiver(gear, look, Math.min(res, 5), like, changed), [key]); // sharper than 5 costs time and cannot be seen
  useEffect(() => () => parts.atlas.free(), [parts]);
  return parts;
}

/** The top line of a page: its tabs and your coins. */
export function Tabs<K extends string>({ names, now, marks, coins, onPick }: { names: readonly K[]; now: K; coins: number; marks?: Partial<Record<K, boolean>>; onPick: (k: K) => void }) {
  return (
    <View style={s.tabs}>
      {names.map((t) => (
        <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: now === t }} onPress={() => onPick(t)} style={[s.tab, now === t && { backgroundColor: C.steel, borderColor: C.ink }]}>
          <T bold caps size={15} lines={1} color={now === t ? C.ink : C.soft}>{t}</T>
          {marks?.[t] && <Mark style={{ top: 2, right: 4 }} />}
          <Glow name={t} />
        </Pressable>
      ))}
      <Purse n={coins} />
    </View>
  );
}

export const Purse = ({ n }: { n: number }) => <View style={s.purse}><Coins n={n} size={18} /></View>;

/** How far something is, as a bar. */
export function Meter({ part, color = C.good }: { part: number; color?: string }) {
  return <View style={s.meter}><View style={{ height: '100%', width: `${Math.min(1, part) * 100}%`, backgroundColor: color }} /></View>;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={s.shade}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <Card style={s.sheet}>
          <T bold caps size={22} style={{ textAlign: 'center', marginBottom: 2 }}>{title}</T>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 10, padding: 2 }}>{children}</ScrollView>
        </Card>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 4, borderWidth: 1, borderColor: C.line, borderTopColor: '#4A5D66', padding: 14 },
  button: { minHeight: 48, borderRadius: 3, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center' },
  mark: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 3, backgroundColor: '#D03A34', borderWidth: 1.5, borderColor: '#0A1218', alignItems: 'center', justifyContent: 'center', zIndex: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tabs: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 16, marginTop: 10, gap: 8 },
  purse: { height: 40, minWidth: 92, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, backgroundColor: C.deep, borderRadius: 3, paddingHorizontal: 10 },
  tab: { flex: 1, height: 42, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  meter: { height: 9, borderRadius: 1, borderWidth: 1, borderColor: '#4A5D66', backgroundColor: '#04080B', overflow: 'hidden' },
  shade: { flex: 1, backgroundColor: '#04080BCC', justifyContent: 'center', alignItems: 'center', padding: 12 },
  sheet: { width: '100%', maxWidth: 480, maxHeight: '100%', gap: 8, padding: 14 },
});
