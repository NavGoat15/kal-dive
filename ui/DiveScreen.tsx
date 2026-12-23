import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AppState, BackHandler, Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawDive, freeView, newView, warmUp } from '../art/ocean';
import { GEAR, RARITY } from '../data/gear';
import type { Look } from '../data/looks';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { VIEW_WIDTH } from '../data/tuning';
import { depthAt, ZONES } from '../data/zones';
import { BUILT_BOTTOM, makeDive, rescue, ROPE_X, step, type Dive, type DiveEvent, type GearPiece } from '../game/dive';
import { ownedGear, type Save } from '../game/save';
import { Animated2D, Button, C, Coins, GearIcon, Icon, Sheet, sharpness, T } from './kit';
import { Settings } from './Settings';

const STICK = 56; // how far the joystick moves

/** Image sharpness of the dive: at most 2 pixels per point. */
export const diveRes = (width: number) => (width / VIEW_WIDTH) * sharpness(2);

interface Toast { text: string; color: string; big?: boolean; gear?: GearPiece }

function eventToast(e: DiveEvent): Toast | null {
  switch (e.type) {
    case 'loot': {
      const l = LOOT_BY_ID[e.id];
      return { text: `${e.first ? 'New: ' : ''}${l.name}  +${l.value}`, color: LOOT_RARITY[l.rarity].color };
    }
    case 'gear': return { text: GEAR[e.piece.slot].names[e.piece.level - 1], color: RARITY[e.piece.level].color, big: true, gear: e.piece };
    case 'treasure': return { text: `Sealed treasure  +${e.amount} coins`, color: C.gold, big: true };
    case 'bagFull': return { text: 'Your bag is full. Swim home', color: C.gold };
    case 'lowAir': return { text: 'Air is running low', color: C.red };
    case 'noAir': return { text: 'Out of air! Get to the surface', color: C.red };
    case 'checkpoint': return { text: `Checkpoint ${e.depth} m`, color: C.gold, big: true };
    default: return null;
  }
}

// Fades done by the browser itself: they stay smooth and need no work from the game
const fade = (on: boolean, ms: number, lift = 0) => ({
  opacity: on ? 1 : 0, transform: [{ translateY: on ? 0 : lift }],
  transitionProperty: 'opacity, transform', transitionDuration: `${ms}ms`, willChange: 'opacity, transform',
}) as ViewStyle;

/** The message box. It is always there, only see-through, and starts out holding the chest reward, so showing it costs almost nothing. */
const Messages = memo(function Messages({ show, first }: { show: RefObject<(t: Toast) => void>; first: Toast }) {
  const [toast, setToast] = useState(first);
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const bigUntil = useRef(0);
  useEffect(() => {
    show.current = (t) => {
      const now = performance.now();
      if (!t.big && now < bigUntil.current) return; // picking up a shell must not hide a big reward
      bigUntil.current = t.big ? now + 1800 : 0;
      setToast(t);
      setOn(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setOn(false), t.big ? 2600 : 1500);
    };
    return () => clearTimeout(timer.current);
  }, [show]);
  return (
    <View style={[s.toast, { borderColor: toast.color }, fade(on, 180, 10)]}>
      {toast.gear && <GearIcon slot={toast.gear.slot} level={toast.gear.level} size={64} />}
      <View style={{ flexShrink: 1 }}>
        {toast.gear && <T bold size={13} color={C.soft}>You found gear</T>}
        <T bold size={toast.big ? 22 : 15} color={toast.big ? toast.color : C.ink}>{toast.text}</T>
      </View>
    </View>
  );
});

const Bar = memo(function Bar({ icon, color, value, max, part }: { icon: 'heart' | 'air'; color: string; value: number; max: number; part: number }) {
  return (
    <View style={s.barRow} accessibilityLabel={`${icon === 'heart' ? 'Health' : 'Air'} ${value} of ${max}`}>
      <Icon name={icon} size={20} color={C.ink} />
      <View style={s.bar}>
        <View style={[s.barFill, { backgroundColor: color, width: `${part}%` }]} />
      </View>
      <T bold size={13} color={C.ink} style={{ width: 34 }}>{value}</T>
    </View>
  );
});

const BagChip = memo(function BagChip({ n, max }: { n: number; max: number }) {
  const color = n >= max ? C.gold : C.ink;
  return <View style={s.chip}><Icon name="bag" size={20} color={color} /><T bold size={16} color={color}>{n}/{max}</T></View>;
});
const CoinChip = memo(function CoinChip({ n }: { n: number }) {
  return <View style={s.chip}><Coins n={n} size={16} color={C.ink} /></View>;
});

/** Everything on screen that depends on the dive. Compared field by field, and only redrawn when one changed. */
interface Shown { hp: number; hpPart: number; air: number; airPart: number; depth: string; angle: number | null; bag: number; coins: number; zone: string; home: boolean; below: boolean; hint: string }

function shownNow(d: Dive, save: Save): Shown {
  const depth = depthAt(d.y);
  const full = d.bag.length >= d.bagMax;
  let angle: number | null = null;
  if (save.gear.computer > 1) {
    // Level 2 computer: arrow toward the nearest way home (surface or an unlocked checkpoint)
    const homeY = d.unlocked.includes(10) && BUILT_BOTTOM - d.y < d.y ? BUILT_BOTTOM : 0;
    angle = Math.round((Math.atan2(homeY === 0 ? 0 : ROPE_X - d.x, d.y - homeY) * 180) / Math.PI / 10) * 10;
  }
  return {
    hp: Math.ceil(d.hp), hpPart: Math.ceil((d.hp / d.maxHp) * 200) / 2, air: Math.ceil(d.air), airPart: Math.ceil((d.air / d.maxAir) * 200) / 2, angle, bag: d.bag.length, coins: save.coins + d.coins,
    depth: save.gear.computer > 0 ? `${depth.toFixed(1)} m` : `about ${Math.round(depth)} m`,
    zone: d.t < 3 && d.zone >= 0 ? ZONES[d.zone].name : '',
    home: d.canGoHome, below: d.y > BUILT_BOTTOM + 60,
    hint: save.dives > 0 || d.canGoHome ? ''
      : d.t < 6 && !d.left ? 'Hold and drag anywhere to swim'
        : full ? 'Your bag is full. Swim back up to the surface'
          : d.bag.length === 0 ? 'Swim into treasure to take it. Watch your air'
            : 'Swim up to the surface to go home and keep your loot',
  };
}

const Hud = memo(function Hud({ dive, save, update, onPause, onHome }: { dive: Dive; save: Save; update: RefObject<() => void>; onPause: () => void; onHome: () => void }) {
  const inset = useSafeAreaInsets();
  const [now, setNow] = useState(() => shownNow(dive, save));
  useEffect(() => {
    update.current = () => setNow((old) => {
      const next = shownNow(dive, save);
      return (Object.keys(next) as (keyof Shown)[]).every((k) => next[k] === old[k]) ? old : next;
    });
  }, [update, dive, save]);
  return (
    <>
      <View pointerEvents="box-none" style={[s.top, { top: inset.top + 8 }]}>
        <View pointerEvents="none" style={[s.panel, { flex: 1 }]}>
          <Bar icon="heart" color="#A83A34" value={now.hp} part={now.hpPart} max={dive.maxHp} />
          <Bar icon="air" color={now.air < dive.maxAir * 0.3 ? '#D08A2E' : '#5E9AA6'} value={now.air} part={now.airPart} max={dive.maxAir} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Pause" hitSlop={10} onPress={onPause} style={s.pause}>
          <Icon name="pause" size={26} color={C.ink} />
        </Pressable>
      </View>
      <View pointerEvents="none" style={[s.info, { top: inset.top + 82 }]}>
        <View style={s.chip}>
          <T bold size={17} color={C.ink}>{now.depth}</T>
          {now.angle !== null && <View style={{ transform: [{ rotate: `${now.angle}deg` }] }}><Icon name="arrow" size={20} color={C.gold} /></View>}
        </View>
        <BagChip n={now.bag} max={dive.bagMax} />
        <CoinChip n={now.coins} />
      </View>
      <View pointerEvents="none" style={[s.middle, { top: inset.top + 236 }]}>
        <View style={fade(now.zone !== '', 800)}><T bold caps size={30} color={C.ink} style={s.zone}>{ZONES[Math.max(0, dive.zone)].name}</T></View>
        {now.below && (
          <View style={{ alignItems: 'center' }}>
            <T bold size={28} color={C.ink} style={s.zone}>Dead Reef</T>
            <T bold size={18} color={C.soft} style={s.zone}>Not open yet. The current drives you back.</T>
          </View>
        )}
      </View>
      <View pointerEvents="box-none" style={[s.bottom, { bottom: inset.bottom + 26 }]}>
        {now.hint !== '' && <View pointerEvents="none" style={s.hint}><T bold color={C.ink} style={{ textAlign: 'center' }}>{now.hint}</T></View>}
        {now.home && <Button kind="main" size={20} title="Go home" style={s.home} onPress={onHome} />}
      </View>
    </>
  );
});

export function DiveScreen({ save, look, setSave, onEnd }: { save: Save; look: Look; setSave: (s: Save) => void; onEnd: (d: Dive) => void }) {
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Everything heavy happens here, before the dive clock starts
  const [dive] = useState(() => makeDive(save.gear, save.startFrom, save.checkpoints, save.found, Math.random, ownedGear(save)));
  const [view] = useState(() => newView(dive, look, diveRes(width)));
  useEffect(() => () => freeView(view), [view]);
  if (process.env.EXPO_PUBLIC_TEST) (globalThis as { dive?: Dive }).dive = dive; // speed tests only, not in the published game
  const [reward] = useState<Toast>(() => {
    const piece = dive.chests.find((c) => c.gear)?.gear;
    return (piece && eventToast({ type: 'gear', piece })) ?? { text: ' ', color: C.gold };
  });
  const stick = useRef({ x: 0, y: 0 });
  const [paused, setPaused] = useState<null | 'menu' | 'settings'>(null);
  const showToast = useRef<(t: Toast) => void>(() => {});
  const updateHud = useRef<() => void>(() => {});
  const hudClock = useRef(0);
  const warm = useRef({ frames: 0, calm: 0 });
  const ended = useRef(false);
  const vibrate = save.vibration;

  const buzz = useCallback((kind: 'tap' | 'hurt' | 'win') => {
    if (!vibrate) return;
    const done = kind === 'tap' ? Haptics.selectionAsync()
      : Haptics.notificationAsync(kind === 'hurt' ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success);
    done.catch(() => {}); // some phones have no vibration motor
  }, [vibrate]);

  const end = () => {
    if (ended.current) return;
    ended.current = true;
    onEnd(dive);
  };

  const frame = (dt: number) => {
    if (paused || dive.over) return;
    step(dive, stick.current.x, stick.current.y, dt);
    if (dive.events.length > 0) {
      for (const e of dive.events) {
        const next = eventToast(e);
        if (next) showToast.current(next);
        if (e.type === 'hurt' || e.type === 'lowAir') buzz('hurt');
        else if (e.type === 'checkpoint' || e.type === 'gear' || e.type === 'treasure') buzz('win');
        else if (e.type === 'loot' || e.type === 'coin') buzz('tap');
      }
      dive.events.length = 0;
    }
    hudClock.current += dt;
    if (hudClock.current > 0.1) { hudClock.current = 0; updateHud.current(); }
    if (dive.over) end();
  };
  const goHome = useRef(() => {});
  useEffect(() => { goHome.current = () => { dive.over = 'home'; end(); }; });
  const pause = useCallback(() => setPaused('menu'), []);
  const home = useCallback(() => goHome.current(), []);

  // Pause when the phone's back button is used or the app goes to the background
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { setPaused((p) => (p ? null : 'menu')); return true; });
    const app = AppState.addEventListener('change', (state) => { if (state !== 'active') setPaused((p) => p ?? 'menu'); });
    return () => { back.remove(); app.remove(); };
  }, []);

  // Floating joystick: it appears wherever the thumb lands
  const baseX = useSharedValue(0), baseY = useSharedValue(0), knobX = useSharedValue(0), knobY = useSharedValue(0), shown = useSharedValue(0);
  const pan = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    maxPointers: 1,
    onBegin: (e) => { baseX.value = e.x; baseY.value = e.y; knobX.value = 0; knobY.value = 0; shown.value = 1; },
    onUpdate: (e) => {
      const len = Math.hypot(e.translationX, e.translationY) || 1;
      const k = Math.min(1, STICK / len);
      knobX.value = e.translationX * k;
      knobY.value = e.translationY * k;
      const dead = len < 6 ? 0 : 1;
      stick.current = { x: (dead * e.translationX * k) / STICK, y: (dead * e.translationY * k) / STICK };
    },
    onFinalize: () => { shown.value = 0; stick.current = { x: 0, y: 0 }; },
  });
  const baseStyle = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateX: baseX.value - 62 }, { translateY: baseY.value - 62 }] }));
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: knobX.value }, { translateY: knobY.value }] }));

  return (
    <View style={{ flex: 1, backgroundColor: '#25505A' }}>
      <GestureDetector gesture={pan}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <Animated2D width={width} height={height} sharp={sharpness(2)} opaque draw={(ctx, dt) => {
          // The dive clock starts once the graphics chip has seen everything and runs calmly (at most about 1 second)
          const g = warm.current;
          if (g.calm < 5 && g.frames < 60) {
            if (g.frames++ < 3) warmUp(ctx, dive, view, width, height);
            g.calm = g.frames > 3 && dt < 0.025 ? g.calm + 1 : 0;
            dt = 0;
          } else frame(dt);
          drawDive(ctx, dive, view, width, height, paused ? 0 : dt);
        }} />
          <Animated.View pointerEvents="none" style={[s.stickBase, baseStyle]}>
            <Animated.View style={[s.stickKnob, knobStyle]} />
          </Animated.View>
        </View>
      </GestureDetector>

      <Hud dive={dive} save={save} update={updateHud} onPause={pause} onHome={home} />
      <View pointerEvents="none" style={[s.middle, { top: inset.top + 136 }]}><Messages show={showToast} first={reward} /></View>
      {/* The reward picture is made now, unseen, so opening the chest does not have to wait for it */}
      {reward.gear && <View pointerEvents="none" style={{ position: 'absolute', opacity: 0 }}><GearIcon slot={reward.gear.slot} level={reward.gear.level} size={64} /></View>}

      {paused === 'menu' && (
        <Sheet title="Paused" onClose={() => setPaused(null)}>
          <Button title="Continue" onPress={() => setPaused(null)} />
          <Button kind="quiet" title="Settings" onPress={() => setPaused('settings')} />
          <Button kind="danger" title="Give up the dive" onPress={() => { setPaused(null); rescue(dive); end(); }} />
          <T size={13} color={C.soft} style={{ textAlign: 'center' }}>Giving up means a rescue: you lose half of your bag.</T>
        </Sheet>
      )}
      {paused === 'settings' && <Settings save={save} setSave={setSave} onClose={() => setPaused('menu')} />}
    </View>
  );
}

const glass = '#0A1218C4', edge = '#4A5D66';
const s = StyleSheet.create({
  top: { position: 'absolute', left: 10, right: 10, flexDirection: 'row', gap: 8 },
  panel: { backgroundColor: glass, borderRadius: 4, borderWidth: 1, borderColor: edge, paddingHorizontal: 10, paddingVertical: 7, gap: 5 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { flex: 1, height: 12, borderRadius: 1, borderWidth: 1, borderColor: '#6E7B80', backgroundColor: '#04080B', overflow: 'hidden' },
  barFill: { height: '100%' },
  pause: { width: 54, height: 54, borderRadius: 4, borderWidth: 1, borderColor: edge, backgroundColor: glass, alignItems: 'center', justifyContent: 'center' },
  info: { position: 'absolute', left: 10, right: 10, flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: glass, borderRadius: 4, borderWidth: 1, borderColor: edge, paddingHorizontal: 10, height: 34 },
  middle: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#0A1218EE', borderRadius: 4, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 8 },
  zone: { textAlign: 'center', letterSpacing: 4, textShadowColor: '#04080B', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
  bottom: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  hint: { backgroundColor: '#0A1218DD', borderRadius: 4, borderWidth: 1, borderColor: edge, paddingHorizontal: 16, paddingVertical: 10 },
  home: { minWidth: 200, minHeight: 60 },
  stickBase: { position: 'absolute', left: 0, top: 0, width: 124, height: 124, borderRadius: 62, backgroundColor: '#0A121840', borderWidth: 1.5, borderColor: '#D8D3C480', alignItems: 'center', justifyContent: 'center' },
  stickKnob: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#D8D3C4B0', borderWidth: 1, borderColor: '#0A1218' },
});
