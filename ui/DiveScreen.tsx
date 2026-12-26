import * as Haptics from 'expo-haptics';
import { memo, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AppState, BackHandler, Pressable, StyleSheet, View, type PointerEvent, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { drawDive, freeView, newView, warmUp } from '../art/ocean';
import { itemOf, RARITY, type GearPiece } from '../data/gear';
import type { Look } from '../data/looks';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { VIEW_HEIGHT, LOST_AFTER, LOST_CHANCE } from '../data/tuning';
import { BOSS, FOE } from '../data/foes';
import { DRAWINGS } from '../data/quests';
import { SUPPLIES } from '../data/supplies';
import { darkAt, ZONES } from '../data/zones';
import { bagValue, CAVES, depthOf, makeDive, rescue, step, useKit as spendKit, wayHome, type Dive, type DiveEvent } from '../game/dive';
import { hidden } from '../game/hunter';
import { dayKey, perksOf, stormOn, storyNow } from '../game/quests';
import { ownedGear, type Save } from '../game/save';
import { DIVE_LESSONS, mayGoHome, maySkip, protect } from '../game/tutor';
import { Animated2D, Button, C, Coins, GearIcon, Glow, Glowing, GoingDown, Icon, Sheet, sharpness, SupplyIcon, T } from './kit';
import { useScreen } from './screen';
import { Settings } from './Settings';
import { setMood, sfx, sleepSound, wakeSound, type Sfx } from './sound';

const STICK = 48; // how far the joystick moves
const BASE = 62; // half the size of its ring

/** Image sharpness of the dive: at most 2 pixels per point. */
export const diveRes = (height: number) => (height / VIEW_HEIGHT) * sharpness(2);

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
    case 'cave': return { text: CAVES[e.place].name, color: C.ink, big: true };
    case 'opened': return { text: { rock: 'The wall breaks', lock: 'The lock opens', switch: 'A heavy door opens' }[e.what], color: C.gold };
    case 'sos': return { text: 'A distress light! A lost diver is down there. Follow the orange arrow', color: C.gold, big: true, long: true };
    case 'sack': return { text: `Your lost bag is ${e.depth.toLocaleString('en-US')} m deep. Follow the orange arrow. This dive is your only chance`, color: C.gold, big: true, long: true };
    case 'prop': return e.kind === 'sack' ? { text: `You got your lost bag back! Loot worth ${bagValue(d?.sack?.ids ?? []).toLocaleString('en-US')}`, color: C.gold, big: true } : e.kind === 'lost' ? { text: 'You found a lost diver! Bring them home alive. You share your air', color: C.gold, big: true, long: true } : e.kind === 'piece' ? { text: 'A torn piece of a treasure map. You keep it, even after a rescue', color: C.gold, big: true } : e.kind === 'pocket' ? { text: 'Air pocket: your air is full again', color: '#8FC4CC' } : e.kind === 'key' ? { text: 'You found a key. Find the locked door', color: C.gold }
      : e.kind === 'switch' ? { text: 'Something moves behind the walls', color: C.gold } : e.kind === 'drawing' ? { text: DRAWINGS[d?.cave?.zone ?? 0], color: '#D88A4A', long: true } : null;
    case 'dug': return { text: `Treasure dug up  +${e.amount.toLocaleString('en-US')} coins and ${LOOT_BY_ID[e.id].name}`, color: C.gold, big: true };
    case 'hunter': return { near: { text: 'Something huge is near. Stop beside a rock and do not move!', color: C.red, big: true, long: true }, lost: { text: 'It lost you. Stay still', color: C.good }, strike: null, escaped: { text: 'The Hunter is gone', color: C.good, big: true }, full: { text: 'The Hunter swims away', color: C.good } }[e.what];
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
      <Icon name={icon} size={13} color={C.ink} />
      <View style={s.bar}>
        <View style={[s.barFill, { backgroundColor: color, width: `${part}%` }]} />
      </View>
      <T bold size={11} color={C.ink} style={{ width: 22 }}>{value}</T>
    </View>
  );
});

const BagChip = memo(function BagChip({ n, max }: { n: number; max: number }) {
  const color = n >= max ? C.gold : C.ink;
  return <View style={s.chip}><Icon name="bag" size={13} color={color} /><T bold size={12} color={color}>{n}/{max}</T></View>;
});
const CoinChip = memo(function CoinChip({ n }: { n: number }) {
  return <View style={s.chip}><Coins n={n} size={12} color={C.ink} /></View>;
});

/** Everything on screen that depends on the dive. Compared field by field, and only redrawn when one changed. */
interface Shown { hp: number; hpPart: number; air: number; airPart: number; depth: string; deep: boolean; angle: number | null; bag: number; coins: number; zone: string; home: boolean; kit: number; boss: string; bossPart: number; key: boolean; busy: string; hunter: string }

function shownNow(d: Dive, save: Save): Shown {
  const depth = depthOf(d);
  let angle: number | null = null;
  if (save.gear.computer > 1) { // arrow toward the nearest way home, or out of the cave
    const to = wayHome(d);
    angle = Math.round((Math.atan2(to.x - d.x, d.y - to.y) * 180) / Math.PI / 10) * 10;
  }
  return {
    hp: Math.ceil(d.hp), hpPart: Math.ceil((d.hp / d.maxHp) * 200) / 2, air: Math.ceil(d.air), airPart: Math.ceil((d.air / d.maxAir) * 200) / 2, angle, bag: d.bag.length, coins: save.coins + d.coins,
    depth: save.gear.computer > 0 ? `${depth.toFixed(depth < 1000 ? 1 : 0)} m` : `about ${Math.round(depth)} m`,
    deep: d.pressed > 0, kit: d.kitLeft, key: d.key,
    boss: d.boss ? FOE[d.boss.kind].name : '', bossPart: d.boss ? Math.ceil((d.boss.hp / d.boss.maxHp) * 100) : 0,
    busy: d.repel > 0 ? `Repellent ${Math.ceil(d.repel)} s` : d.flare > 0 ? `Flare ${Math.ceil(d.flare)} s` : d.guest ? (d.cave ? 'Lost diver waits outside' : 'Lost diver follows you') : d.sack && !d.sack.got ? 'Find your lost bag' : '',
    zone: !d.cave && d.zone >= 0 && d.t - (zoneSince.get(d) ?? 0) < 3 ? ZONES[d.zone].name : '',
    home: d.canGoHome,
    hunter: !d.hunter || d.cave || d.hunter.state === 'leave' ? '' : hidden(d) ? 'Hidden. Do not move' : d.hunter.state === 'warn' ? 'Something is coming. Hide!' : d.hunter.state === 'search' ? 'It is looking for you' : 'It sees you! Hide beside a rock',
  };
}

/** When the diver came into the zone they are in, for showing its name. */
const zoneSince = new WeakMap<Dive, number>();

const Hud = memo(function Hud({ dive, save, lesson, update, onPause, onHome }: { dive: Dive; save: Save; lesson: number | null; update: RefObject<() => void>; onPause: () => void; onHome: () => void }) {
  const quest = storyNow(save);
  const { inset } = useScreen();
  const [now, setNow] = useState(() => shownNow(dive, save));
  useEffect(() => {
    update.current = () => setNow((old) => {
      const next = shownNow(dive, save);
      return (Object.keys(next) as (keyof Shown)[]).every((k) => next[k] === old[k]) ? old : next;
    });
  }, [update, dive, save]);
  return (
    <>
      <View pointerEvents="none" style={[s.corner, { top: inset.top + 8, left: inset.left + 10 }]}>
        <View style={s.panel}>
          <Bar icon="heart" color="#A83A34" value={now.hp} part={now.hpPart} max={dive.maxHp} />
          <Bar icon="air" color={now.air < dive.maxAir * 0.3 ? '#D08A2E' : '#5E9AA6'} value={now.air} part={now.airPart} max={dive.maxAir} />
          <Glow name="bars" />
        </View>
        <View style={s.info}>
        <View style={s.chip}>
          <T bold size={12} color={now.deep ? C.red : C.ink}>{now.depth}</T>
          {now.angle !== null && <View style={{ transform: [{ rotate: `${now.angle}deg` }] }}><Icon name="arrow" size={14} color={C.gold} /></View>}
        </View>
        <View><BagChip n={now.bag} max={dive.bagMax} /><Glow name="bag" /></View>
        <CoinChip n={now.coins} />
        {now.key && <View style={s.chip}><T bold size={12} color={C.gold}>Key</T></View>}
        {dive.storm && <View style={s.chip}><T bold size={12} color="#E9C48C">Storm: loot x2</T></View>}
        {now.busy !== '' && <View style={s.chip}><T bold size={12} color={C.good}>{now.busy}</T></View>}
        </View>
        {quest && lesson === null && <View style={s.quest}><T size={11} bold color="#E9C48C" lines={1}>{quest.goal}</T></View>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Pause and settings" hitSlop={10} onPress={onPause} style={[s.pause, { top: inset.top + 8, right: inset.right + 10 }]}>
        <Icon name="gear" size={22} color={C.ink} />
      </Pressable>
      {now.boss !== '' && (
        <View pointerEvents="none" style={[s.boss, { top: inset.top + 8 }]}>
          <T bold caps size={14} color="#F0B0A0">{now.boss}</T>
          <View style={[s.bar, { flexGrow: 0, flexShrink: 0, flexBasis: 11, alignSelf: 'stretch' }]}><View style={[s.barFill, { backgroundColor: '#C2503A', width: `${now.bossPart}%` }]} /></View>
        </View>
      )}
      <View pointerEvents="none" style={[s.boss, { top: inset.top + 8 }, fade(now.hunter !== '' && now.boss === '', 200)]}>
        <View style={[s.hunter, now.hunter.startsWith('Hidden') && { borderColor: C.good }]}><T bold size={15} color={now.hunter.startsWith('Hidden') ? C.good : '#F0B0A0'}>{now.hunter || ' '}</T></View>
      </View>
      <View pointerEvents="none" style={[s.middle, { top: '64%', left: '20%', right: '20%' }]}>
        <View style={fade(now.zone !== '', 800)}><T bold caps size={26} color={C.ink} style={s.zone}>{ZONES[Math.max(0, dive.zone)].name}</T></View>
      </View>
      <Fight dive={dive} left={now.kit} lefty={save.lefty} />
      <View pointerEvents="box-none" style={[s.bottom, { bottom: inset.bottom + 14 }]}>
        {now.home && (lesson === null || mayGoHome(lesson)) && <Button kind="main" size={20} glow="home" title="Go home" style={s.home} onPress={onHome} />}
      </View>
    </>
  );
});

/** The round attack button and, over it, the small button for the supply taken along. */
const Fight = memo(function Fight({ dive, left, lefty }: { dive: Dive; left: number; lefty: boolean }) {
  const [down, setDown] = useState(false);
  // Real finger events, because the other thumb is on the joystick at the same time
  const press = (on: boolean) => { dive.fire = on; setDown(on); if (on) wakeSound(); };
  const { inset } = useScreen();
  const edge = (far: number) => (lefty ? { left: inset.left + far } : { right: inset.right + far });
  return (
    <>
      <View accessible accessibilityRole="button" accessibilityLabel="Attack" onPointerDown={() => press(true)} onPointerUp={() => press(false)} onPointerCancel={() => press(false)} onPointerLeave={() => press(false)}
        style={[s.attack, edge(22), { bottom: inset.bottom + 24, backgroundColor: down ? '#D8703C' : '#B5532AE6', transform: [{ scale: down ? 0.94 : 1 }] }, HANDS_OFF]}>
        <Icon name="attack" size={50} color="#FFF6EA" />
        <Glow name="attack" />
      </View>
      {dive.kit && (
        <View accessible accessibilityRole="button" accessibilityLabel={`Use ${SUPPLIES[dive.kit].name}, ${left} left`} onPointerDown={() => spendKit(dive)} style={[s.kit, edge(132), { bottom: inset.bottom + 24, opacity: left > 0 ? 1 : 0.35 }, HANDS_OFF]}>
          <SupplyIcon id={dive.kit} size={42} />
          <View style={s.kitCount}><T bold size={12} color={C.page}>{left}</T></View>
        </View>
      )}
    </>
  );
});
const NO_GLOW: string[] = [];
const HANDS_OFF = { touchAction: 'none', userSelect: 'none', cursor: 'pointer' } as unknown as ViewStyle;

const HUNTER_SOUND = { near: 'hunter', lost: undefined, strike: 'strike', escaped: 'win', full: undefined } as const;
const EVENT_SOUND: Partial<Record<DiveEvent['type'], Sfx>> = {
  loot: 'loot', coin: 'coin', gear: 'chest', treasure: 'chest', hurt: 'hurt', noAir: 'alarm', lowAir: 'alarm', pressure: 'alarm', turnBack: 'alarm', swing: 'swing', hit: 'hit', strike: 'strike', kill: 'kill', boss: 'boss',
  trophy: 'win', dug: 'win', cave: 'cave', outside: 'cave', opened: 'chest', prop: 'bubble', sos: 'alarm', photo: 'coin', supply: 'bubble', checkpoint: 'win',
};

export function DiveScreen({ save, look, setSave, onEnd }: { save: Save; look: Look; setSave: (s: Save) => void; onEnd: (d: Dive) => void }) {
  const { width, height, inset, upright } = useScreen();
  const teaching = save.tutor === 'dive';
  const [lesson, setLesson] = useState(0);
  // Everything heavy happens here, before the dive clock starts
  const [dive] = useState(() => makeDive(save.gear, teaching ? 0 : save.seas[save.ocean].startFrom, save.seas[teaching ? 0 : save.ocean].checkpoints, save.found, Math.random, ownedGear(save), {
    ocean: teaching ? 0 : save.ocean, storm: !teaching && stormOn(save, dayKey()), calm: teaching, piece: save.dives > 3 && !save.spot, lost: !teaching && save.dives >= LOST_AFTER && Math.random() < LOST_CHANCE, spot: save.spot, sunk: !teaching && save.sunk?.ocean === save.ocean ? save.sunk : null, perks: perksOf(save), kit: save.kit, kitLeft: save.kit ? save.supplies[save.kit] ?? 0 : 0, reel: save.reel }));
  const [view] = useState(() => newView(dive, look, diveRes(height)));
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
  const [ready, setReady] = useState(false);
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
    if (teaching) {
      protect(dive, lesson);
      if (DIVE_LESSONS[lesson].done?.(dive)) { setLesson(lesson + 1); sfx('coin'); }
    }
    if (dive.events.length > 0) {
      for (const e of dive.events) {
        const next = eventToast(e, dive), noise = e.type === 'hunter' ? HUNTER_SOUND[e.what] : EVENT_SOUND[e.type];
        if (noise) sfx(noise);
        if (e.type === 'zone') zoneSince.set(dive, dive.t);
        if (next) showToast.current(next);
        if (e.type === 'hurt' || e.type === 'lowAir' || e.type === 'pressure') buzz('hurt');
        else if (e.type === 'checkpoint' || e.type === 'gear' || e.type === 'treasure' || e.type === 'trophy' || e.type === 'dug' || (e.type === 'prop' && (e.kind === 'lost' || e.kind === 'sack'))) buzz('win');
        else if (e.type === 'hunter' && e.what === 'near') buzz('hurt');
        else if (e.type === 'loot' || e.type === 'coin') buzz('tap');
      }
      dive.events.length = 0;
    }
    hudClock.current += dt;
    if (hudClock.current > 0.1) {
      hudClock.current = 0;
      updateHud.current();
      const m = dive.boss || dive.hunter ? 1 : dive.cave ? 0.75 : 0.15 + 0.6 * darkAt(dive.y); // the deeper, the darker the music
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

  useEffect(() => { if (upright) setPaused((p) => p ?? 'menu'); }, [upright]);

  // The joystick rests in its corner. A thumb that lands beside it brings it along, until it lets go.
  const rest = { x: save.lefty ? width - inset.right - 100 : inset.left + 100, y: height - inset.bottom - 86 };
  const base = useRef(rest), finger = useRef<number | null>(null);
  const baseX = useSharedValue(rest.x), baseY = useSharedValue(rest.y), knobX = useSharedValue(0), knobY = useSharedValue(0), shown = useSharedValue(0.6);
  const place = (x: number, y: number) => { base.current = { x, y }; baseX.value = x; baseY.value = y; };
  const release = () => { finger.current = null; stick.current = { x: 0, y: 0 }; knobX.value = knobY.value = 0; shown.value = 0.6; place(rest.x, rest.y); };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the corner itself moves (phone turned, or sides swapped)
  useEffect(release, [rest.x, rest.y]);
  const drag = (p: { x: number; y: number }) => {
    const dx = p.x - base.current.x, dy = p.y - base.current.y, len = Math.hypot(dx, dy) || 1, k = Math.min(1, STICK / len);
    knobX.value = dx * k;
    knobY.value = dy * k;
    stick.current = len < 6 ? { x: 0, y: 0 } : { x: (dx * k) / STICK, y: (dy * k) / STICK };
  };
  const touch = {
    onPointerDown: (e: PointerEvent) => {
      if (finger.current !== null) return;
      finger.current = e.nativeEvent.pointerId as number;
      (e.target as unknown as Element).setPointerCapture(finger.current); // a mouse may leave this half of the screen
      const p = { x: e.nativeEvent.clientX as number, y: e.nativeEvent.clientY as number };
      if (Math.hypot(p.x - rest.x, p.y - rest.y) > BASE) place(p.x, p.y);
      shown.value = 1;
      drag(p);
    },
    onPointerMove: (e: PointerEvent) => { if (e.nativeEvent.pointerId === finger.current) drag({ x: e.nativeEvent.clientX as number, y: e.nativeEvent.clientY as number }); },
    onPointerUp: (e: PointerEvent) => { if (e.nativeEvent.pointerId === finger.current) release(); },
    onPointerCancel: (e: PointerEvent) => { if (e.nativeEvent.pointerId === finger.current) release(); },
  };
  const baseStyle = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateX: baseX.value - BASE }, { translateY: baseY.value - BASE }] }));
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: knobX.value }, { translateY: knobY.value }] }));

  return (
    <View style={{ flex: 1, backgroundColor: '#0A1A22' }}>
          <Animated2D width={width} height={height} sharp={sharpness(2)} opaque draw={(ctx, dt) => {
          // Behind the cover: the dive starts once the graphics chip has seen everything and runs calmly.
          // 45 ms, because phones that save battery only draw 30 times a second and must not wait for more.
          const g = warm.current;
          if (g.calm < 3 && g.frames < 24) {
            if (g.frames++ < 3) warmUp(ctx, dive, view, width, height);
            g.calm = g.frames > 3 && dt < 0.045 ? g.calm + 1 : 0;
            if (g.calm >= 3 || g.frames >= 24) setReady(true);
            dt = 0;
          } else frame(dt);
          drawDive(ctx, dive, view, width, height, paused ? 0 : dt);
        }} />
      <Glowing.Provider value={teaching ? DIVE_LESSONS[lesson].glow : NO_GLOW}>
      <View {...touch} accessibilityLabel="Joystick" style={[s.half, save.lefty ? { right: 0 } : { left: 0 }, HANDS_OFF]} />
      <Animated.View pointerEvents="none" style={[s.stickBase, baseStyle]}>
        <Animated.View style={[s.stickKnob, knobStyle]} />
        <Glow name="stick" />
      </Animated.View>

      <Hud lesson={teaching ? lesson : null} dive={dive} save={save} update={updateHud} onPause={pause} onHome={home} />
      <View pointerEvents="none" style={[s.middle, { top: inset.top + (teaching ? 92 : 56) }]}><Messages show={showToast} first={reward} /></View>
      {teaching && (
        <View pointerEvents="box-none" style={{ position: 'absolute', top: inset.top + 8, left: inset.left + 226, right: inset.right + 64 }}>
          <View style={s.lesson}>
            <T bold size={16} style={{ flex: 1 }}>{DIVE_LESSONS[lesson].text}</T>
            {DIVE_LESSONS[lesson].ok ? <Button kind="main" size={14} title={DIVE_LESSONS[lesson].ok!} onPress={() => setLesson(lesson + 1)} />
              : maySkip(save) && <Button size={12} title="Skip" onPress={() => setSave({ ...save, tutor: 'done' })} />}
          </View>
        </View>
      )}
      </Glowing.Provider>
      {/* The reward picture is made now, unseen, so opening the chest does not have to wait for it */}
      {reward.gear && <View pointerEvents="none" style={{ position: 'absolute', opacity: 0 }}><GearIcon {...reward.gear} size={64} /></View>}

      <GoingDown gone={ready} />

      {paused === 'menu' && (
        <Sheet title="Paused" onClose={() => setPaused(null)}>
          <Button title="Continue" onPress={() => setPaused(null)} />
          <Button kind="quiet" title="Settings" onPress={() => setPaused('settings')} />
          <Button kind="danger" title="Give up the dive" onPress={() => { setPaused(null); rescue(dive); end(); }} />
          <T size={13} color={C.soft} style={{ textAlign: 'center' }}>Giving up means a rescue: your bag stays down here, and only your next dive can bring it back.</T>
        </Sheet>
      )}
      {paused === 'settings' && <Settings save={save} setSave={setSave} onClose={() => setPaused('menu')} />}
    </View>
  );
}

const glass = '#0A1218C4', edge = '#4A5D66';
const s = StyleSheet.create({
  half: { position: 'absolute', top: 0, bottom: 0, width: '50%' },
  corner: { position: 'absolute', width: 210, gap: 4 },
  panel: { width: 138, backgroundColor: glass, borderRadius: 4, borderWidth: 1, borderColor: edge, paddingHorizontal: 6, paddingVertical: 3, gap: 1 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  bar: { flex: 1, height: 7, borderRadius: 1, borderWidth: 1, borderColor: '#6E7B80', backgroundColor: '#04080B', overflow: 'hidden' },
  barFill: { height: '100%' },
  pause: { position: 'absolute', width: 42, height: 42, borderRadius: 4, borderWidth: 1, borderColor: edge, backgroundColor: glass, alignItems: 'center', justifyContent: 'center' },
  info: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: glass, borderRadius: 3, borderWidth: 1, borderColor: edge, paddingHorizontal: 6, height: 22 },
  middle: { position: 'absolute', left: '32%', right: '14%', alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#0A1218EE', borderRadius: 4, borderWidth: 1.5, paddingHorizontal: 16, paddingVertical: 8 },
  zone: { textAlign: 'center', letterSpacing: 4, textShadowColor: '#04080B', textShadowRadius: 8, textShadowOffset: { width: 0, height: 1 } },
  bottom: { position: 'absolute', left: '30%', right: '30%', alignItems: 'center' },
  quest: { alignSelf: 'flex-start', backgroundColor: '#0A1218A0', borderRadius: 3, paddingHorizontal: 6, paddingVertical: 1 },
  hunter: { backgroundColor: '#1A0A0CE8', borderWidth: 1.5, borderColor: '#C2503A', borderRadius: 4, paddingHorizontal: 12, paddingVertical: 4 },
  boss: { position: 'absolute', left: '34%', right: '16%', alignItems: 'center', gap: 3 },
  attack: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: '#E9A27A', alignItems: 'center', justifyContent: 'center' },
  kit: { position: 'absolute', width: 60, height: 60, marginHorizontal: 18, borderRadius: 30, borderWidth: 1.5, borderColor: '#6E7B80', backgroundColor: glass, alignItems: 'center', justifyContent: 'center' },
  kitCount: { position: 'absolute', right: -3, bottom: -3, minWidth: 21, height: 21, borderRadius: 11, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  lesson: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', minHeight: 74, backgroundColor: '#3A2A16F2', borderRadius: 4, borderWidth: 1.5, borderColor: '#C9822F', paddingHorizontal: 12, paddingVertical: 8 },
  home: { minWidth: 170, minHeight: 60 },
  stickBase: { position: 'absolute', left: 0, top: 0, width: 124, height: 124, borderRadius: 62, backgroundColor: '#0A121840', borderWidth: 1.5, borderColor: '#D8D3C480', alignItems: 'center', justifyContent: 'center' },
  stickKnob: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#D8D3C4B0', borderWidth: 1, borderColor: '#0A1218' },
});
