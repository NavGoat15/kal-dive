import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawDive, newView } from '../art/ocean';
import { GEAR, RARITY } from '../data/gear';
import type { Look } from '../data/looks';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { depthAt, ZONES } from '../data/zones';
import { BUILT_BOTTOM, makeDive, rescue, ROPE_X, step, type Dive, type DiveEvent } from '../game/dive';
import type { Save } from '../game/save';
import { Animated2D, Button, C, Coins, Icon, Sheet, T } from './kit';
import { Settings } from './Settings';

const STICK = 56; // how far the joystick moves

interface Toast { key: number; text: string; color: string; big?: boolean }

function eventToast(e: DiveEvent): Omit<Toast, 'key'> | null {
  switch (e.type) {
    case 'loot': {
      const l = LOOT_BY_ID[e.id];
      return { text: `${e.first ? 'New! ' : ''}${l.name}  +${l.value}`, color: LOOT_RARITY[l.rarity].color };
    }
    case 'gear': return { text: `Gear: ${GEAR[e.piece.slot].names[e.piece.level - 1]}!`, color: RARITY[e.piece.level].color, big: true };
    case 'bagFull': return { text: 'Your bag is full. Swim home!', color: C.gold };
    case 'lowAir': return { text: 'Air is running low', color: C.red };
    case 'noAir': return { text: 'Out of air! Get to the surface', color: C.red };
    case 'checkpoint': return { text: `Checkpoint ${e.depth} m!`, color: C.gold, big: true };
    default: return null;
  }
}

function Bar({ icon, color, value, max }: { icon: 'heart' | 'air'; color: string; value: number; max: number }) {
  return (
    <View style={s.barRow} accessibilityLabel={`${icon === 'heart' ? 'Health' : 'Air'} ${Math.ceil(value)} of ${max}`}>
      <Icon name={icon} size={20} color="#FFFFFF" />
      <View style={s.bar}>
        <View style={{ width: `${Math.max(0, (value / max) * 100)}%`, height: '100%', borderRadius: 8, backgroundColor: color }} />
      </View>
      <T bold size={13} color="#FFFFFF" style={{ width: 34 }}>{Math.ceil(value)}</T>
    </View>
  );
}

export function DiveScreen({ save, look, setSave, onEnd }: { save: Save; look: Look; setSave: (s: Save) => void; onEnd: (d: Dive) => void }) {
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [dive] = useState(() => makeDive(save.gear, save.startFrom, save.checkpoints, save.found));
  const [view] = useState(() => newView(dive));
  const stick = useRef({ x: 0, y: 0 });
  const [paused, setPaused] = useState<null | 'menu' | 'settings'>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [zone, setZone] = useState<string | null>(null);
  const [, refresh] = useState(0);
  const hudClock = useRef(0);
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
    for (const e of dive.events.splice(0)) {
      const next = eventToast(e);
      if (next) setToast({ ...next, key: Math.random() });
      if (e.type === 'zone') setZone(ZONES[e.zone].name);
      if (e.type === 'hurt' || e.type === 'lowAir') buzz('hurt');
      else if (e.type === 'checkpoint' || e.type === 'gear') buzz('win');
      else if (e.type === 'loot' || e.type === 'coin') buzz('tap');
    }
    hudClock.current += dt;
    if (hudClock.current > 0.1) { hudClock.current = 0; refresh((n) => n + 1); }
    if (dive.over) end();
  };

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.big ? 2600 : 1500);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!zone) return;
    const id = setTimeout(() => setZone(null), 2600);
    return () => clearTimeout(id);
  }, [zone]);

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

  const depth = depthAt(dive.y);
  const lowAir = dive.air < dive.maxAir * 0.3;
  const full = dive.bag.length >= dive.bagMax;
  // Level 2 computer: arrow toward the nearest way home (surface or an unlocked checkpoint)
  const homeY = [0, ...dive.unlocked.map((m) => (m === 10 ? BUILT_BOTTOM : Infinity))].reduce((a, b) => (Math.abs(b - dive.y) < Math.abs(a - dive.y) ? b : a));
  const angle = (Math.atan2(homeY === 0 ? 0 : ROPE_X - dive.x, dive.y - homeY) * 180) / Math.PI;

  return (
    <View style={{ flex: 1, backgroundColor: '#1583B4' }}>
      <GestureDetector gesture={pan}>
        <View style={StyleSheet.absoluteFill} collapsable={false}>
          <Animated2D width={width} height={height} draw={(c, dt) => { frame(dt); drawDive(c, dive, look, view, width, height, paused ? 0 : dt); }} />
          <Animated.View pointerEvents="none" style={[s.stickBase, baseStyle]}>
            <Animated.View style={[s.stickKnob, knobStyle]} />
          </Animated.View>
        </View>
      </GestureDetector>

      <View pointerEvents="box-none" style={[s.top, { top: inset.top + 8 }]}>
        <View pointerEvents="none" style={[s.panel, { flex: 1 }]}>
          <Bar icon="heart" color="#F0504E" value={dive.hp} max={dive.maxHp} />
          <Bar icon="air" color={lowAir ? '#FFB02E' : '#48C2FF'} value={dive.air} max={dive.maxAir} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Pause" hitSlop={10} onPress={() => setPaused('menu')} style={s.pause}>
          <Icon name="pause" size={26} color="#FFFFFF" />
        </Pressable>
      </View>
      <View pointerEvents="none" style={[s.info, { top: inset.top + 82 }]}>
        <View style={s.chip}>
          <T bold size={17} color="#FFFFFF">{save.gear.computer > 0 ? `${depth.toFixed(1)} m` : `about ${Math.round(depth)} m`}</T>
          {save.gear.computer > 1 && <View style={{ transform: [{ rotate: `${angle}deg` }] }}><Icon name="arrow" size={20} color="#FFE58A" /></View>}
        </View>
        <View style={s.chip}>
          <Icon name="bag" size={20} color={full ? '#FFE58A' : '#FFFFFF'} />
          <T bold size={16} color={full ? '#FFE58A' : '#FFFFFF'}>{dive.bag.length}/{dive.bagMax}</T>
        </View>
        <View style={s.chip}><Coins n={save.coins + dive.coins} size={16} color="#FFFFFF" /></View>
      </View>

      <View pointerEvents="none" style={[s.middle, { top: inset.top + 136 }]}>
        {toast && (
          <Animated.View key={toast.key} entering={FadeInDown.duration(180)} exiting={FadeOut.duration(200)} style={[s.toast, { borderColor: toast.color }]}>
            <T bold size={toast.big ? 22 : 15} color={toast.big ? toast.color : C.ink}>{toast.text}</T>
          </Animated.View>
        )}
        {zone && (
          <Animated.View entering={FadeIn.duration(600)} exiting={FadeOut.duration(800)} style={{ marginTop: 40 }}>
            <T bold size={34} color="#FFFFFF" style={s.zone}>{zone}</T>
          </Animated.View>
        )}
        {dive.y > BUILT_BOTTOM + 60 && (
          <View style={{ marginTop: 40, alignItems: 'center' }}>
            <T bold size={28} color="#FFFFFF" style={s.zone}>Coral Reef</T>
            <T bold size={18} color="#D5F5FF" style={s.zone}>Coming soon. The current pushes you back up.</T>
          </View>
        )}
      </View>

      <View pointerEvents="box-none" style={[s.bottom, { bottom: inset.bottom + 26 }]}>
        {save.dives === 0 && !dive.canGoHome && (
          <View pointerEvents="none" style={s.hint}>
            <T bold color="#FFFFFF" style={{ textAlign: 'center' }}>
              {dive.t < 6 && !dive.left ? 'Hold and drag anywhere to swim'
                : full ? 'Your bag is full. Swim back up to the surface'
                  : dive.bag.length === 0 ? 'Touch treasure to pick it up. Watch your blue air bar'
                    : 'Swim up to the surface to go home and keep your loot'}
            </T>
          </View>
        )}
        {dive.canGoHome && <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)}><Button size={20} title="Go home" style={s.home} onPress={() => { dive.over = 'home'; end(); }} /></Animated.View>}
      </View>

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

const glass = '#0B3A5366';
const s = StyleSheet.create({
  top: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', gap: 10 },
  panel: { backgroundColor: glass, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { flex: 1, height: 14, borderRadius: 8, backgroundColor: '#FFFFFF40', overflow: 'hidden' },
  pause: { width: 52, height: 52, borderRadius: 20, backgroundColor: glass, alignItems: 'center', justifyContent: 'center' },
  info: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: glass, borderRadius: 16, paddingHorizontal: 12, height: 36 },
  middle: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: { backgroundColor: '#FFFFFFF2', borderRadius: 18, borderWidth: 2.5, paddingHorizontal: 18, paddingVertical: 9 },
  zone: { textAlign: 'center', textShadowColor: '#0B3A5380', textShadowRadius: 10, textShadowOffset: { width: 0, height: 2 } },
  bottom: { position: 'absolute', left: 24, right: 24, alignItems: 'center' },
  hint: { backgroundColor: '#0B3A5399', borderRadius: 18, paddingHorizontal: 18, paddingVertical: 12 },
  home: { minWidth: 200, minHeight: 60, borderRadius: 24 },
  stickBase: { position: 'absolute', left: 0, top: 0, width: 124, height: 124, borderRadius: 62, backgroundColor: '#FFFFFF2B', borderWidth: 2, borderColor: '#FFFFFF66', alignItems: 'center', justifyContent: 'center' },
  stickKnob: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#FFFFFFCC' },
});
