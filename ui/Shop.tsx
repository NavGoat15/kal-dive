// The dive shop: a wall of crates (Shop), one open crate (Box) and one item on the diver (ItemView).
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { drawDiver, drawGearIcon, SOLE, type DiverParts } from '../art/diver';
import { drawCoin, drawGlow } from '../art/items';
import { Atlas, putAt } from '../art/sprites';
import { standPose } from '../art/swim';
import { GEAR, itemOf, JOB, RARITY, samePiece, SLOTS, STATS, statsOf, statText, wear, wornPiece, type GearLevels, type GearPiece, type Slot, type Stat } from '../data/gear';
import type { Look } from '../data/looks';
import { BOSS } from '../data/foes';
import { OCEANS, safeDepth, suitSea, ZONES } from '../data/zones';
import { dayKey } from '../game/quests';
import { buy, buyDeal, dealOf, dealPrice, needsTrophy, canBuy, equip, isLocked, nextBuy, ownedGear, owns, shoppingList, type Save } from '../game/save';
import { Animated2D, Button, C, Coins, Crate, FULL, GearIcon, Glow, HALF, Icon, Mark, Purse, sharpness, T, useDiver } from './kit';
import { usePageWidth, useScreen } from './screen';
import { thud, wakeSound } from './sound';

const OPEN_MS = 330;
/** How far a suit goes, and in which ocean once there is more than one. */
const reach = (level: number) => { const o = suitSea(level); return `Down to ${safeDepth(level, o).toLocaleString('en-US')} m${o ? `, ${OCEANS[o].name}` : ''}`; };

/** The shop's advice: what to buy with the coins you have, in order, or what to save for. */
function Advice({ save, onOpen }: { save: Save; onOpen: (slot: Slot, item?: GearPiece) => void }) {
  const list = shoppingList(save, save.tutor === 'buy' ? 1 : 3), goal = nextBuy(save);
  if (!goal) return null;
  const steps: { p: GearPiece; at: Save }[] = [];
  for (let at = save, i = 0; i < list.length; at = buy(at, list[i++])) steps.push({ p: list[i], at });
  return (
    <>
      <T bold caps size={14} color={C.soft} style={FULL}>{list.length > 1 ? `Your ${save.coins.toLocaleString('en-US')} coins are enough for all of these` : list.length ? `Best buy for your ${save.coins.toLocaleString('en-US')} coins` : goal && needsTrophy(save, goal) !== undefined ? 'Your next goal' : 'Not enough coins yet. Save for this'}</T>
      {(steps.length ? steps : [{ p: goal, at: save }]).map(({ p, at }, i) => <Pick key={p.slot} p={p} at={at} first={i === 0} onPress={() => onOpen(p.slot, p)} />)}
    </>
  );
}

/** One suggestion. `at` is the save as it will be when the suggestions before it are bought. */
function Pick({ p, at, first, onPress }: { p: GearPiece; at: Save; first: boolean; onPress: () => void }) {
  const it = itemOf(p), short = it.price - at.coins, { stat, does } = JOB[p.slot];
  const boss = needsTrophy(at, { slot: 'suit', level: ownedGear(at).suit + 1 });
  const now = statsOf(at.gear)[stat], then = statsOf(wear(at.gear, p))[stat];
  const why = p.slot === 'weapon' && boss !== undefined ? `For beating the ${BOSS[boss].name.replace('The ', '')}` : p.slot === 'suit' ? (needsTrophy(at, p) !== undefined ? `First beat the ${BOSS[needsTrophy(at, p)!].name.replace('The ', '')}` : 'Opens deeper water and new gear') : '';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${short > 0 ? 'Save for' : 'Buy next'}: ${it.name}`} onPress={onPress} style={({ pressed }) => [s.advice, { minWidth: 200, borderColor: first && short <= 0 ? C.main : C.line, opacity: pressed ? 0.8 : 1 }]}>
      <View style={[s.advicePicture, { width: 60, height: 60 }]}><GearIcon {...p} size={54} /></View>
      <View style={{ flex: 1 }}>
        <T bold size={16} lines={1}>{it.name}</T>
        <T size={13.5} color={C.good} bold>{does}{stat === 'info' ? '' : p.slot === 'suit' ? `: ${reach(p.level)}` : `: ${statText(stat, now)} → ${statText(stat, then)}`}</T>
        {why !== '' && <T bold size={12.5} color="#E08A58">{why}</T>}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Coins n={it.price} size={16} color={short > 0 ? C.bad : C.ink} />{short > 0 && <T size={12.5} color={C.soft}>{short.toLocaleString('en-US')} more</T>}</View>
      </View>
      {first && <Glow name="advice" />}
    </Pressable>
  );
}

/** One cheaper piece of gear each day. */
function Deal({ save, setSave }: { save: Save; setSave: (s: Save) => void }) {
  const p = dealOf(save, dayKey());
  if (!p) return null;
  const it = itemOf(p), price = dealPrice(p), { stat } = JOB[p.slot];
  return (
    <View style={[s.advice, { borderColor: '#8A6B36' }]}>
      <View style={[s.advicePicture, { width: 60, height: 60 }]}><GearIcon {...p} size={54} /></View>
      <View style={{ flex: 1 }}><T bold caps size={12} color={C.gold}>Deal of the day</T><T bold size={16} lines={1}>{it.name}</T><T bold size={13.5} color={C.good}>{JOB[p.slot].does}{stat === 'info' ? '' : `: ${statText(stat, it.value)}`}</T></View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}><T size={12.5} color={C.soft} style={{ textDecorationLine: 'line-through' }}>{it.price.toLocaleString('en-US')}</T><Button title={price.toLocaleString('en-US')} disabled={save.coins < price} style={{ minHeight: 38, paddingVertical: 4 }} onPress={() => { wakeSound(); setSave(buyDeal(save, dayKey())); thud(0.3, true); }} /></View>
    </View>
  );
}

/** One crate for each kind of gear. The lid comes off before the crate is shown from inside. */
export function Shop({ save, setSave, onOpen }: { save: Save; setSave: (s: Save) => void; onOpen: (slot: Slot, item?: GearPiece) => void }) {
  const width = usePageWidth(), row = Math.floor((width + 12) / 142);
  const size = Math.floor((width - 12 * (row - 1)) / row);
  const [opening, setOpening] = useState<Slot | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const picks = shoppingList(save);
  const open = (slot: Slot) => {
    if (opening) return;
    setOpening(slot);
    timer.current = setTimeout(() => onOpen(slot), OPEN_MS + 60);
  };
  return (
    <ScrollView contentContainerStyle={s.wall}>
      <Advice save={save} onOpen={onOpen} />
      <Deal save={save} setSave={setSave} />
      {SLOTS.map((slot) => <CrateTile key={slot} slot={slot} size={size} level={ownedGear(save)[slot]} open={opening === slot} mark={picks.some((p) => p.slot === slot)} onPress={() => open(slot)} />)}
    </ScrollView>
  );
}

function CrateTile({ slot, size, level, open, mark, onPress }: { slot: Slot; size: number; level: number; open: boolean; mark: boolean; onPress: () => void }) {
  const lift = useSharedValue(0);
  useEffect(() => { lift.value = withTiming(open ? 1 : 0, { duration: OPEN_MS, easing: Easing.out(Easing.cubic) }); }, [open, lift]);
  const lid = useAnimatedStyle(() => ({ transform: [{ translateY: -size * 0.2 * lift.value }, { translateX: -size * 0.05 * lift.value }, { rotate: `${-13 * lift.value}deg` }] }));
  const item = useAnimatedStyle(() => ({ opacity: Math.min(1, lift.value * 2), transform: [{ translateY: size * (0.12 - 0.26 * lift.value) }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${GEAR[slot].label} box`} onPress={onPress} style={({ pressed }) => [s.crate, { width: size, height: size * 0.86, opacity: pressed ? 0.8 : 1 }]}>
      <View style={[s.layer, { top: -size * 0.1 }]}><Crate part="inside" size={size} /></View>
      <Animated.View style={[s.layer, { left: size * 0.27, top: size * 0.18 }, item]}><GearIcon slot={slot} level={1} size={size * 0.46} /></Animated.View>
      <View style={[s.layer, { top: -size * 0.1 }]}><Crate part="front" size={size} /></View>
      <Animated.View style={[s.layer, { top: -size * 0.1 }, lid]}><Crate part="lid" size={size} /></Animated.View>
      <View style={[s.stencil, { top: size * 0.4 }]}>
        <T bold caps size={20} color="#D8D3C4" lines={1} style={{ lineHeight: 25 }}>{GEAR[slot].label}</T>
        <T bold size={13.5} color="#E9C48C" lines={1}>{JOB[slot].does}</T>
        <Pips level={level} />
      </View>
      {mark && <Mark style={{ top: 4, right: 0 }} />}
    </Pressable>
  );
}

/** One mark for each level: how many levels of this gear the player owns. */
function Pips({ level }: { level: number }) {
  return <View accessibilityLabel={`Level ${level} of 9`} style={{ flexDirection: 'row', gap: 3, marginTop: 3 }}>{[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <View key={n} style={{ width: 9, height: 6, borderWidth: 1, borderColor: '#05090B', backgroundColor: n <= level ? RARITY[n].color : '#0A1218' }} />)}</View>;
}

function Back({ title, coins, onPress }: { title: string; coins: number; onPress: () => void }) {
  return (
    <View style={s.top}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onPress} style={({ pressed }) => [s.back, { opacity: pressed ? 0.7 : 1 }]}><Icon name="back" size={24} /></Pressable>
      <T bold caps size={20} lines={1} style={{ flex: 1 }}>{title}</T>
      <Purse n={coins} />
    </View>
  );
}

const signed = (stat: Stat, n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}${STATS[stat].unit} ${STATS[stat].label.toLowerCase()}`;

/** Inside one crate: two items for each rarity, from Basic down to Abyssal. What you cannot buy yet is a dark shape. */
export function Box({ slot, first, save, look, setSave, onClose }: { slot: Slot; first?: GearPiece; save: Save; look: Look; setSave: (s: Save) => void; onClose: () => void }) {
  const [item, setItem] = useState<GearPiece | null>(first ?? null);
  const [worn, setWorn] = useState(save.gear); // stays the same while an item is open, so a purchase can show before and after
  const scroll = useRef(0);
  if (item) return <ItemView piece={item} save={save} worn={worn} look={look} setSave={setSave} onClose={() => { setItem(null); setWorn(save.gear); }} />;
  const { does, why, stat } = JOB[slot];
  const row = (level: number, locked: boolean) => (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {(slot === 'suit' ? [{ slot, level }] : [{ slot, level }, { slot, level, alt: true }]).map((p: GearPiece) => {
        const mine = owns(save, p), on = samePiece(wornPiece(save.gear, slot), p), it = itemOf(p), wide = slot === 'suit';
        return (
          <Pressable key={String(!!p.alt)} accessibilityRole="button" accessibilityLabel={locked ? `Locked item. ${lockReason(slot, level)}` : it.name} disabled={locked} onPress={() => setItem(p)}
            style={({ pressed }) => [s.cell, wide ? { width: '100%' } : HALF, { borderColor: locked ? C.line : on ? C.ink : RARITY[level].color, backgroundColor: locked ? '#0C151A' : C.card, opacity: pressed ? 0.75 : 1 }]}>
            <View style={[s.picture, locked && { backgroundColor: '#17232A' }]}><GearIcon {...p} locked={locked} size={78} /></View>
            {!locked && (
              <View style={{ flex: 1, gap: 1 }}>
                <T bold size={15.5} lines={1}>{it.name}</T>
                <T bold size={slot === 'computer' ? 13.5 : 17} color={C.good}>{wide ? reach(level) : slot === 'computer' ? statText(stat, it.value) : `${STATS[stat].label} ${statText(stat, it.value)}`}</T>
                {!wide && <T size={13} color={it.minus ? C.bad : C.soft}>{it.minus ? signed(it.minus.stat, -it.minus.n) : it.plus ? signed(it.plus.stat, it.plus.n) : 'No downside'}</T>}
                {on ? <T bold size={14} color={C.ink}>Wearing it</T> : mine ? <T bold size={14} color={C.gold}>Yours</T> : <Coins n={it.price} size={16} color={save.coins >= it.price ? C.ink : C.bad} />}
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <Back title={GEAR[slot].label} coins={save.coins} onPress={onClose} />
      <ScrollView contentContainerStyle={s.inside} contentOffset={{ x: 0, y: scroll.current }} onScroll={(e) => { scroll.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={64}>
        <View><T bold size={21} color="#E9C48C">{does}</T><T color={C.soft}>{why}</T></View>
        {RARITY.slice(1).map((_, i) => {
          const level = i + 1, sea = suitSea(level), locked = isLocked(save, { slot, level });
          return (
            <Animated.View key={level} entering={FadeInDown.delay(Math.min(i, 3) * 70).duration(260)} style={{ gap: 8 }}>
              <View style={s.zone}><T bold caps size={17} color={RARITY[level].color}>{RARITY[level].name}</T><T bold size={13} color="#8D9A9B">{locked ? `Locked. ${lockReason(slot, level)}` : (sea ? OCEANS[sea] : ZONES[i]).name}</T></View>
              {row(level, locked)}
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const lockReason = (slot: Slot, level: number) => (slot === 'suit' ? 'Buy the suit before it first' : `Buy the ${GEAR.suit.names[level - 1]} to open this`);

/** What changes when `to` is worn instead of `from`: a bar for what this gear is for, and small lines for the rest. */
export function Compare({ slot, from, to }: { slot: Slot; from: GearLevels; to: GearLevels }) {
  const a = statsOf(from), b = statsOf(to), { stat } = JOB[slot];
  const full = Math.max(a[stat], b[stat]) * 1.12 || 1, better = b[stat] >= a[stat];
  const rest = (Object.keys(STATS) as Stat[]).filter((k) => k !== stat && a[k] !== b[k]);
  return (
    <View style={{ gap: 5 }}>
      <View style={s.stat}>
        <T bold size={17}>{STATS[stat].label}</T>
        {stat === 'info' ? <T bold size={14} color={better ? C.good : C.bad} style={{ flexShrink: 1, textAlign: 'right' }}>{statText(stat, b[stat])}</T>
          : <T bold size={19} color={a[stat] === b[stat] ? C.ink : better ? C.good : C.bad}>{a[stat] === b[stat] ? 'Same' : `${statText(stat, a[stat])}  →  ${statText(stat, b[stat])}`}</T>}
      </View>
      {stat !== 'info' && (
        <View style={s.meter}>
          <View style={[s.meterPart, { width: `${(Math.max(a[stat], b[stat]) / full) * 100}%`, backgroundColor: better ? C.good : C.bad }]} />
          <View style={[s.meterPart, { width: `${(Math.min(a[stat], b[stat]) / full) * 100}%`, backgroundColor: '#8D9A9B' }]} />
        </View>
      )}
      {rest.map((k) => <T key={k} bold size={14.5} color={b[k] > a[k] ? C.good : C.bad}>{signed(k, b[k] - a[k])}</T>)}
    </View>
  );
}

// Where the camera looks for each kind of gear: x, y on the body, and how close
const LOOK_AT: Record<Slot, [number, number, number]> = {
  suit: [0, 14, 1.05], breathing: [-2, -34, 2], mask: [6, -66, 2.9], fins: [22, 86, 2], light: [12, -18, 1.8], weapon: [0, 6, 1.35],
  buoyancy: [0, -16, 2.1], bag: [-10, 14, 2.2], gloves: [6, 18, 2], computer: [0, 0, 2.1],
};
const HIT = 0.62; // seconds from paying to the heavy sound

function ItemView({ piece, save, worn, look, setSave, onClose }: { piece: GearPiece; save: Save; worn: GearLevels; look: Look; setSave: (s: Save) => void; onClose: () => void }) {
  const it = itemOf(piece), { slot } = piece;
  const { inset } = useScreen();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [done, setDone] = useState<null | 'bought' | 'worn'>(null);
  const start = useRef(-1); // stage time when the item was bought or put on
  const paid = useRef(false); // coins fall only for a purchase
  const mine = owns(save, piece), on = samePiece(wornPiece(worn, slot), piece);
  const act = (pay: boolean) => {
    const next = pay ? buy(save, piece) : equip(save, save.spares.findIndex((g) => samePiece(g, piece)));
    if (next === save) return;
    setSave(next); // saved first: the show after it cannot lose anything
    start.current = -2;
    paid.current = pay;
    setDone(pay ? 'bought' : 'worn');
    thud(HIT, pay);
    if (save.vibration) setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}), HIT * 1000);
  };
  const old = wornPiece(worn, slot);
  return (
    <Animated.View entering={FadeIn.duration(180)} style={{ flex: 1 }}>
      <Back title={it.name} coins={save.coins} onPress={onClose} />
      <View style={{ flex: 1, flexDirection: 'row', paddingHorizontal: 16, paddingBottom: Math.max(10, inset.bottom), gap: 14 }}>
      <View style={s.stage} onLayout={(e) => setSize({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}>
        {size.h > 0 && <Stage w={size.w} h={size.h} piece={piece} worn={worn} look={look} start={start} coins={paid} />}
        <View style={s.big} pointerEvents="none"><GearIcon {...piece} size={86} /></View>
      </View>
      <View style={{ width: '48%' }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 4, paddingBottom: 8 }}>
        <T bold size={18} color="#E9C48C">{JOB[slot].does}</T>
        <View style={s.rule} />
        {on ? <T color={C.soft}>You are wearing this.</T> : (
          <>
            <T bold caps size={12} color={C.soft}>{old.level > 0 ? `Instead of: ${itemOf(old).name}` : 'Instead of: nothing'}</T>
            <Compare slot={slot} from={worn} to={wear(worn, piece)} />
            {slot === 'suit' && <T bold size={14.5} color={C.good}>Safe {reach(piece.level).toLowerCase()}</T>}
          </>
        )}
      </ScrollView>
        {done === 'bought' || (!done && !mine && canBuy(save, piece)) ? <HoldButton price={it.price} paid={done === 'bought'} onDone={() => act(true)} onClose={onClose} />
          : done || on ? <Button title="Back to the box" style={s.pay} onPress={onClose} />
          : mine ? <Button kind="main" title="Put it on" style={s.pay} onPress={() => { wakeSound(); act(false); }} />
            : needsTrophy(save, piece) !== undefined ? <View style={[s.pay, s.poor]}><T bold size={16} color="#E08A58">First beat the {BOSS[needsTrophy(save, piece)!].name.replace('The ', '')}</T></View>
            : <View style={[s.pay, s.poor]}><T bold caps size={16} color="#8D9A9B">You need</T><Coins n={it.price - save.coins} size={18} color="#8D9A9B" /><T bold caps size={16} color="#8D9A9B">more</T></View>}
      </View>
      </View>
    </Animated.View>
  );
}

const HOLD_MS = 750;
/**
 * Pays only after the finger stays down until the button is full. After that the same button leads back, but lifting the
 * finger that paid must not close the page.
 */
function HoldButton({ price, paid, onDone, onClose }: { price: number; paid: boolean; onDone: () => void; onClose: () => void }) {
  const fill = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const leaving = useRef(false); // this touch began after paying
  useEffect(() => () => clearTimeout(timer.current), []);
  const bar = useAnimatedStyle(() => ({ transform: [{ translateX: `${-100 + fill.value * 100}%` }] }));
  const down = () => {
    leaving.current = paid;
    if (paid) return;
    wakeSound();
    clearTimeout(timer.current);
    timer.current = setTimeout(onDone, HOLD_MS);
    fill.value = withTiming(1, { duration: HOLD_MS, easing: Easing.linear });
  };
  const up = () => {
    clearTimeout(timer.current);
    // The short wait keeps this touch from also pressing something on the next page
    if (leaving.current) setTimeout(onClose, 60);
    fill.value = withTiming(0, { duration: 160 });
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={paid ? 'Yours. Back to the box' : `Hold to buy for ${price} coins`} onLongPress={() => {}} onPressIn={down} onPressOut={up}
      onPress={() => {}} /* without it, very quick taps never reach onPressIn */ style={[s.pay, s.hold, paid && { backgroundColor: C.steel, borderColor: '#4A5D66' }]}>
      {!paid && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#E07B3E' }, bar]} />}
      {/* Must not catch the finger: it is replaced while the finger is down, and then the button would never hear it lift */}
      <View pointerEvents="none" style={s.label}>
        {paid ? <T bold caps size={16}>Yours. Back to the box</T> : <><T bold caps size={21} color="#FFF6EA">Hold to buy</T><Coins n={price} size={21} color="#FFF6EA" /></>}
      </View>
      {!paid && <Glow name="hold" />}
    </Pressable>
  );
}

/** The diver under a lamp. After paying: coins fall, the item drops on the diver with a blow, and is worn. */
function Stage({ w, h, piece, worn, look, start, coins }: { w: number; h: number; piece: GearPiece; worn: GearLevels; look: Look; start: React.RefObject<number>; coins: React.RefObject<boolean> }) {
  const sharp = sharpness(2);
  const [cx, cy, close] = LOOK_AT[piece.slot];
  const full = Math.min(h / 205, w / 150), near = Math.min(full * close, 4);
  const before: DiverParts = useDiver(worn, look, near * sharp);
  const after = useDiver(wear(worn, piece), look, near * sharp, before, piece.slot);
  const art = useMemo(() => {
    const atlas = new Atlas(1024);
    return {
      atlas,
      coin: atlas.bake('coin', [-12, -12, 24, 24], sharp, drawCoin),
      glow: atlas.bake('glow', [-100, -100, 200, 200], sharp * 0.4, (c) => drawGlow(c, '#A9BDB9', 98)),
      item: atlas.bake('item', [0, 0, 100, 100], sharp * 1.4, (c) => drawGearIcon(c, piece, false)),
    };
  }, [sharp, piece]);
  useEffect(() => () => art.atlas.free(), [art]);
  const time = useRef(0);
  const mid = w / 2 + 24; // a bit to the right, beside the picture of the item
  return (
    <Animated2D width={w} height={h} sharp={sharp} draw={(ctx, dt) => {
      const t = (time.current += dt);
      if (start.current === -2) start.current = t;
      const s = start.current < 0 ? -1 : t - start.current; // seconds since paying
      const out = s < HIT ? 0 : 1 - Math.exp(-4 * (s - HIT)); // the camera moves back to show the whole diver
      const zoom = near + (full - near) * out, blow = s > HIT ? Math.exp(-7 * (s - HIT)) : 0;
      const x = cx * (1 - out), y = cy + (16 - cy) * out;
      ctx.save();
      ctx.translate(mid + Math.sin(s * 70) * 7 * blow, h / 2 + Math.cos(s * 83) * 8 * blow);
      putAt(ctx, art.glow, 0, 0, (Math.min(w, h) / 200) * (1.25 + blow * 1.6));
      ctx.scale(zoom, zoom);
      ctx.translate(-x, -y);
      ctx.fillStyle = '#05090B';
      ctx.fillRect(-60, SOLE - 1, 150, 2.5);
      drawDiver(ctx, s >= 0 && s < HIT ? before : after, standPose(t));
      ctx.restore();
      if (s < 0 || s > 2) return;
      if (s < HIT) { const f = (s / HIT) ** 3; putAt(ctx, art.item, mid - 70, -150 + (h / 2 + 80) * f, 1.4); }
      if (coins.current) for (let i = 0; i < 14; i++) { // falling coins that bounce once on the floor
        const u = s - i * 0.035, side = ((i * 37) % 100) / 100;
        if (u < 0) continue;
        const floor = h - 16, fall = Math.sqrt((2 * (floor + 20)) / 2400);
        const cyc = u < fall ? -20 + 1200 * u * u : floor - Math.max(0, 420 * (u - fall) - 1200 * (u - fall) ** 2);
        ctx.globalAlpha = Math.max(0, 1 - Math.max(0, u - 0.9) * 2.5);
        putAt(ctx, art.coin, w * (0.12 + side * 0.76), cyc, 0.9);
      }
      ctx.globalAlpha = 1;
    }} />
  );
}

const s = StyleSheet.create({
  wall: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, justifyContent: 'center' },
  crate: { marginBottom: 2 },
  advice: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 270, padding: 8, borderRadius: 4, borderWidth: 1.5, backgroundColor: C.card },
  advicePicture: { width: 80, height: 80, borderRadius: 3, backgroundColor: '#2A3C43', alignItems: 'center', justifyContent: 'center' },
  meter: { height: 12, borderRadius: 1, borderWidth: 1, borderColor: '#4A5D66', backgroundColor: '#04080B', overflow: 'hidden' },
  meterPart: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  layer: { position: 'absolute', left: 0, top: 0 },
  stencil: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  back: { width: 44, height: 40, borderRadius: 3, borderWidth: 1, borderColor: '#4A5D66', backgroundColor: C.steel, alignItems: 'center', justifyContent: 'center' },
  inside: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  zone: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 5 },
  cell: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 4, borderWidth: 1.5 },
  picture: { width: 86, height: 86, borderRadius: 3, backgroundColor: '#2A3C43', alignItems: 'center', justifyContent: 'center' },
  stage: { flex: 1, borderRadius: 4, borderWidth: 1, borderColor: C.line, backgroundColor: '#16252C', overflow: 'hidden' },
  big: { position: 'absolute', left: 8, top: 8, padding: 4, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: '#0A1218B0' },
  rule: { height: 1, backgroundColor: C.line, marginVertical: 4 },
  stat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  pay: { minHeight: 60 },
  hold: { borderRadius: 3, borderWidth: 1, borderColor: '#D98A5E', backgroundColor: C.main, overflow: 'hidden', justifyContent: 'center' },
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 },
  poor: { borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: C.off, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
