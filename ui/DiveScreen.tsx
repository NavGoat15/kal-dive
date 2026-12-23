import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AppState, BackHandler, Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawDive, freeView, newView, warmUp } from '../art/ocean';
import { itemOf, RARITY, type GearPiece } from '../data/gear';
import type { Look } from '../data/looks';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { VIEW_WIDTH } from '../data/tuning';
import { BOSS, FOE } from '../data/foes';
import { DRAWINGS } from '../data/quests';
import { SUPPLIES } from '../data/supplies';
import { darkAt, ZONES } from '../data/zones';
import { CAVES, depthOf, makeDive, rescue, step, useKit as spendKit, wayHome, type Dive, type DiveEvent } from '../game/dive';
import { perksOf, storyNow } from '../game/quests';
import { ownedGear, type Save } from '../game/save';
import { Animated2D, Button, C, Coins, GearIcon, Icon, Sheet, sharpness, SupplyIcon, T } from './kit';
import { Settings } from './Settings';
import { setMood, sfx, sleepSound, wakeSound, type Sfx } from './sound';

const STICK = 56; // how far the joystick moves

/** Image sharpness of the dive: at most 2 pixels per point. */
export const diveRes = (width: number) => (width / VIEW_WIDTH) * sharpness(2);

interface Toast { text: string; color: string; big?: boolean; long?: boolean; gear?: GearPiece }

function eventToast(e: DiveEvent, d?: Dive): Toast | null {
  switch (e.type) {
    case 'loot': {
      const l = LOOT_BY_ID[e.id];
      return { text: `${e.first ? 'New: ' : ''}${l.name}  +${l.value}`, color: LOOT_RARITY[l.rarity].color };
    }
    case 'gear': return { text: itemOf(e.piece).name, color: RARITY[e.piece.level].color, big: true, gear: e.piece };
    case 'treasure': return { text: `Treasure  +${e.amount} coins`, color: C.gold, big: true };
    case 'pressure': return { text: 'Too deep! Swim up', color: C.red, big: true };
    case 'turnBack': return { text: 'Turn back now: just enough air to get out', color: C.gold, big: true };
    case 'trophy': return { text: `${BOSS[e.zone].name} beaten  +${e.amount}`, color: C.gold, big: true };
    case 'cave': return { text: CAVES[e.zone].name, color: C.ink, big: true };
    case 'opened': return { text: { rock: 'The wall breaks', lock: 'The lock opens', switch: 'A heavy door opens' }[e.what], color: C.gold };
    case 'prop': return e.kind === 'pocket' ? { text: 'Air pocket: your air is full again', color: '#8FC4CC' } : e.kind === 'key' ? { text: 'You found a key. Find the locked door', color: C.gold }
      : e.kind === 'switch' ? { text: 'Something moves behind the walls', color: C.gold } : e.kind === 'drawing' ? { text: DRAWINGS[d?.cave?.zone ?? 0], color: '#D88A4A', long: true } : null;
    case 'photo': return { text: `Photo taken: ${{ turtle: 'Old Turtle', dolphin: 'Dolphin', whale: 'Gray Whale' }[e.id]}`, color: '#8FC4CC' };
    case 'supply': return e.id === 'lift' ? null : { text: SUPPLIES[e.id].name, color: C.good };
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
      if (!t.big && !t.long && now < bigUntil.current) return; // picking up a shell must not hide a big reward
      bigUntil.current = t.long ? now + 5000 : t.big ? now + 1800 : 0;
      setToast(t);
      setOn(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setOn(false), t.long ? 6000 : t.big ? 2600 : 1500);
    };
    return () => clearTimeout(timer.current);
  }, [show]);
  return (
    <View style={[s.toast, { borderColor: toast.color }, fade(on, 180, 10)]}>
      {toast.gear && <GearIcon {...toast.gear} size={64} />}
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
interface Shown { hp: number; hpPart: number; air: number; airPart: number; depth: string; deep: boolean; angle: number | null; bag: number; coins: number; zone: string; home: boolean; hint: string; kit: number; boss: string; bossPart: number; key: boolean; busy: string }

function shownNow(d: Dive, save: Save): Shown {
  const depth = depthOf(d);
  const full = d.bag.length >= d.bagMax;
  let angle: number | null = null;
  if (save.gear.computer > 1) { // arrow toward the nearest way home, or out of the cave
    const to = wayHome(d);
    angle = Math.round((Math.atan2(to.x - d.x, d.y - to.y) * 180) / Math.PI / 10) * 10;
  }
  return {
    hp: Math.ceil(d.hp), hpPart: Math.ceil((d.hp / d.maxHp) * 200) / 2, air: Math.ceil(d.air), airPart: Math.ceil((d.air / d.maxAir) * 200) / 2, angle, bag: d.bag.length, coins: save.coins + d.coins,
    depth: save.gear.computer > 0 ? `${depth.toFixed(1)} m` : `about ${Math.round(depth)} m`,
    deep: d.pressed > 0, kit: d.kitLeft, key: d.key,
    boss: d.boss ? FOE[d.boss.kind].name : '', bossPart: d.boss ? Math.ceil((d.boss.hp / d.boss.maxHp) * 100) : 0,
    busy: d.repel > 0 ? `Repellent ${Math.ceil(d.repel)} s` : d.flare > 0 ? `Flare ${Math.ceil(d.flare)} s` : '',
    zone: !d.cave && d.zone >= 0 && d.t - (zoneSince.get(d) ?? 0) < 3 ? ZONES[d.zone].name : '',
    home: d.canGoHome,
    hint: save.dives > 0 || d.canGoHome ? ''
      : d.t < 6 && !d.left ? 'Hold and drag anywhere to swim'
        : full ? 'Your bag is full. Swim back up to the surface'
          : d.bag.length === 0 ? 'Swim into treasure to take it. Watch your air'
            : 'Swim up to the surface to go home and keep your loot',
  };
}

/** When the diver came into the zone they are in, for showing its name. */
const zoneSince = new WeakMap<Dive, number>();

const Hud = memo(function Hud({ dive, save, update, onPause, onHome }: { dive: Dive; save: Save; update: RefObject<() => void>; onPause: () => void; onHome: () => void }) {
  const quest = storyNow(save);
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
          <T bold size={17} color={now.deep ? C.red : C.ink}>{now.depth}</T>
          {now.angle !== null && <View style={{ transform: [{ rotate: `${now.angle}deg` }] }}><Icon name="arrow" size={20} color={C.gold} /></View>}
        </View>
        <BagChip n={now.bag} max={dive.bagMax} />
        <CoinChip n={now.coins} />
        {now.key && <View style={s.chip}><T bold size={15} color={C.gold}>Key</T></View>}
        {now.busy !== '' && <View style={s.chip}><T bold size={15} color={C.good}>{now.busy}</T></View>}
      </View>
      {quest && now.boss === '' && <View pointerEvents="none" style={[s.quest, { top: inset.top + 121 }]}><T size={13} bold color="#E9C48C" lines={1}>{quest.goal}</T></View>}
      {now.boss !== '' && (
        <View pointerEvents="none" style={[s.boss, { top: inset.top + 122 }]}>
          <T bold caps size={14} color="#F0B0A0">{now.boss}</T>
          <View style={[s.bar, { flexGrow: 0, flexShrink: 0, flexBasis: 11, alignSelf: 'stretch' }]}><View style={[s.barFill, { backgroundColor: '#C2503A', width: `${now.bossPart}%` }]} /></View>
        </View>
      )}
      <View pointerEvents="none" style={[s.middle, { top: inset.top + 250 }]}>
        <View style={fade(now.zone !== '', 800)}><T bold caps size={30} color={C.ink} style={s.zone}>{ZONES[Math.max(0, dive.zone)].name}</T></View>
      </View>
      <Fight dive={dive} left={now.kit} lefty={save.lefty} bottom={inset.bottom} />
      <View pointerEvents="box-none" style={[s.bottom, save.lefty ? { left: 132, right: 14 } : { left: 14, right: 132 }, { bottom: inset.bottom + 26 }]}>
        {now.hint !== '' && <View pointerEvents="none" style={s.hint}><T bold color={C.ink} style={{ textAlign: 'center' }}>{now.hint}</T></View>}
        {now.home && <Button kind="main" size={20} title="Go home" style={s.home} onPress={onHome} />}
      </View>
    </>
  );
});

/** The round attack button and, over it, the small button for the supply taken along. */
const Fight = memo(function Fight({ dive, left, lefty, bottom }: { dive: Dive; left: number; lefty: boolean; bottom: number }) {
  const [down, setDown] = useState(false);
  // Real finger events, because the other thumb is on the joystick at the same time
  const press = (on: boolean) => { dive.fire = on; setDown(on); if (on) wakeSound(); };
  const edge = lefty ? { left: 18 } : { right: 18 };
  return (
    <>
      <View accessible accessibilityRole="button" accessibilityLabel="Attack" onPointerDown={() => press(true)} onPointerUp={() => press(false)} onPointerCancel={() => press(false)} onPointerLeave={() => press(false)}
        style={[s.attack, edge, { bottom: bottom + 34, backgroundColor: down ? '#D8703C' : '#B5532AE6', transform: [{ scale: down ? 0.94 : 1 }] }, HANDS_OFF]}>
        <Icon name="attack" size={50} color="#FFF6EA" />
      </View>
      {dive.kit && (
        <View accessible accessibilityRole="button" accessibilityLabel={`Use ${SUPPLIES[dive.kit].name}, ${left} left`} onPointerDown={() => spendKit(dive)} style={[s.kit, edge, { bottom: bottom + 142, opacity: left > 0 ? 1 : 0.35 }, HANDS_OFF]}>
          <SupplyIcon id={dive.kit} size={42} />
          <View style={s.kitCount}><T bold size={12} color={C.page}>{left}</T></View>
        </View>
      )}
    </>
  );
});
const HANDS_OFF = { touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as unknown as ViewStyle;

const EVENT_SOUND: Partial<Record<DiveEvent['type'], Sfx>> = {
  loot: 'loot', coin: 'coin', gear: 'chest', treasure: 'chest', hurt: 'hurt', noAir: 'alarm', lowAir: 'alarm', pressure: 'alarm', turnBack: 'alarm', swing: 'swing', hit: 'hit', strike: 'strike', kill: 'kill', boss: 'boss',
  trophy: 'win', cave: 'cave', outside: 'cave', opened: 'chest', prop: 'bubble', photo: 'coin', supply: 'bubble', checkpoint: 'win',
};

export function DiveScreen({ save, look, setSave, onEnd }: { save: Save; look: Look; setSave: (s: Save) => void; onEnd: (d: Dive) => void }) {
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  // Everything heavy happens here, before the dive clock starts
  const [dive] = useState(() => makeDive(save.gear, save.startFrom, save.checkpoints, save.found, Math.random, ownedGear(save), { perks: perksOf(save), kit: save.kit, kitLeft: save.kit ? save.supplies[save.kit] ?? 0 : 0, reel: save.reel }));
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
  const mood = useRef(0);
  useEffect(() => () => setMood(0), []);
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
        const next = eventToast(e, dive), noise = EVENT_SOUND[e.type];
        if (noise) sfx(noise);
        if (e.type === 'zone') zoneSince.set(dive, dive.t);
        if (next) showToast.current(next);
        if (e.type === 'hurt' || e.type === 'lowAir' || e.type === 'pressure') buzz('hurt');
        else if (e.type === 'checkpoint' || e.type === 'gear' || e.type === 'treasure' || e.type === 'trophy') buzz('win');
        else if (e.type === 'loot' || e.type === 'coin') buzz('tap');
      }
      dive.events.length = 0;
    }
    hudClock.current += dt;
    if (hudClock.current > 0.1) {
      hudClock.current = 0;
      updateHud.current();
      const m = dive.boss ? 1 : dive.cave ? 0.75 : 0.15 + 0.6 * darkAt(dive.y); // the deeper, the darker the music
      if (Math.abs(m - mood.current) > 0.05) setMood((mood.current = m));
    }
    if (dive.over) end();
  };
  const goHome = useRef(() => {});
  useEffect(() => { goHome.current = () => { dive.over = 'home'; end(); }; });
  const pause = useCallback(() => setPaused('menu'), []);
  const home = useCallback(() => goHome.current(), []);

  // Pause when the phone's back button is used or the app goes to the background
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => { setPaused((p) => (p ? null : 'menu')); return true; });
    const app = AppState.addEventListener('change', (state) => { sleepSound(state !== 'active'); if (state !== 'active') setPaused((p) => p ?? 'menu'); });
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
    <View style={{ flex: 1, backgroundColor: '#0A1A22' }}>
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
      <View pointerEvents="none" style={[s.middle, { top: inset.top + 162 }]}><Messages show={showToast} first={reward} /></View>
      {/* The reward picture is made now, unseen, so opening the chest does not have to wait for it */}
      {reward.gear && <View pointerEvents="none" style={{ position: 'absolute', opacity: 0 }}><GearIcon {...reward.gear} size={64} /></View>}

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
  bottom: { position: 'absolute', alignItems: 'center' },
  quest: { position: 'absolute', left: 10, maxWidth: 290, backgroundColor: '#0A1218A0', borderRadius: 3, paddingHorizontal: 9, paddingVertical: 2 },
  boss: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 3 },
  attack: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: '#E9A27A', alignItems: 'center', justifyContent: 'center' },
  kit: { position: 'absolute', width: 60, height: 60, marginHorizontal: 18, borderRadius: 30, borderWidth: 1.5, borderColor: '#6E7B80', backgroundColor: glass, alignItems: 'center', justifyContent: 'center' },
  kitCount: { position: 'absolute', right: -3, bottom: -3, minWidth: 21, height: 21, borderRadius: 11, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  hint: { backgroundColor: '#0A1218DD', borderRadius: 4, borderWidth: 1, borderColor: edge, paddingHorizontal: 16, paddingVertical: 10 },
  home: { minWidth: 170, minHeight: 60 },
  stickBase: { position: 'absolute', left: 0, top: 0, width: 124, height: 124, borderRadius: 62, backgroundColor: '#0A121840', borderWidth: 1.5, borderColor: '#D8D3C480', alignItems: 'center', justifyContent: 'center' },
  stickKnob: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#D8D3C4B0', borderWidth: 1, borderColor: '#0A1218' },
});
