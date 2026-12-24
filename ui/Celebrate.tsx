// Full-screen moments: the opening, a beaten boss, a new depth, a new level and the end of the story.
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, ZoomIn } from 'react-native-reanimated';
import { BOSS } from '../data/foes';
import { ZONES, zoneAt, yAtDepth } from '../data/zones';
import { levelOf } from '../game/quests';
import type { Save } from '../game/save';
import { C, FoeIcon, Icon, T } from './kit';
import { prepareSound, sfx } from './sound';

export interface Moment { kind: 'boss' | 'zone' | 'level' | 'end'; n: number }

/** What is worth a big screen after a dive. */
export function momentsOf(before: Save, after: Save): Moment[] {
  const out: Moment[] = after.trophies.filter((z) => !before.trophies.includes(z)).map((n) => ({ kind: 'boss', n }));
  const a = before.dives ? zoneAt(yAtDepth(before.deepest)) : 0, b = zoneAt(yAtDepth(after.deepest) - 5);
  if (b > a) out.push({ kind: 'zone', n: b });
  const lv = levelOf(after.xp).level;
  if (lv > levelOf(before.xp).level) out.push({ kind: 'level', n: lv });
  return out;
}

const END = ['The singing has stopped.', 'The city was fed for a thousand years, so that something under it would sleep. You did what its king could not.', 'Old Oddvar has put the lamp on. Vera poured four glasses and says yours is free. It is the only free thing they ever gave away.', 'The sea is quiet now. It is still deep, and it is still yours.'];

export function Celebrate({ moments, onDone }: { moments: Moment[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const m = moments[i];
  useEffect(() => { sfx('win'); }, [i]);
  const show: [string, string, ReactNode] = m.kind === 'boss' ? ['Beaten', BOSS[m.n].name, <FoeIcon key="f" id={BOSS[m.n].id} size={250} />]
    : m.kind === 'zone' ? [`Below ${ZONES[m.n].from} m`, ZONES[m.n].name, <Icon key="i" name="Map" size={130} color="#6E9AA6" />]
      : m.kind === 'level' ? ['Diver level', String(m.n), <Icon key="i" name="Diver" size={130} color="#D0A04A" />]
        : ['The end', 'Kal Dive', <Icon key="i" name="Home" size={110} color="#D0A04A" />];
  return (
    <Animated.View entering={FadeIn.duration(250)} style={s.full}>
      <Pressable accessibilityRole="button" accessibilityLabel="Continue" style={[s.page, { flexDirection: 'row', gap: 40 }]} onPress={() => (i + 1 < moments.length ? setI(i + 1) : onDone())}>
        <Animated.View key={`p${i}`} entering={ZoomIn.duration(420)}>{show[2]}</Animated.View>
        <Animated.View key={`t${i}`} entering={FadeInDown.delay(180).duration(380)} style={{ alignItems: 'center', gap: 6, flexShrink: 1, maxWidth: 480 }}>
          <T bold caps size={18} color="#E9C48C" style={{ letterSpacing: 5 }}>{show[0]}</T>
          <T bold caps size={34} style={{ textAlign: 'center' }}>{show[1]}</T>
          {m.kind === 'boss' && <T color={C.soft} style={{ textAlign: 'center' }}>You keep its trophy. It can be used to order the next heavy suit.</T>}
          {m.kind === 'level' && <T color={C.soft}>+3 health and one skill point</T>}
          {m.kind === 'end' && END.map((line) => <T key={line} size={15} style={{ textAlign: 'center', marginTop: 4 }}>{line}</T>)}
          <T bold color={C.soft} style={{ marginTop: 14 }}>Tap to continue</T>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** The name of the game, for a moment at the start. Never blocks a tap. */
export function Opening() {
  const [on, setOn] = useState(true);
  useEffect(() => { prepareSound(); const id = setTimeout(() => setOn(false), 1300); return () => clearTimeout(id); }, []);
  if (!on) return null;
  return (
    <Animated.View pointerEvents="none" exiting={FadeOut.duration(450)} style={[s.full, s.page]}>
      <Animated.View entering={FadeIn.duration(350)} style={{ alignItems: 'center' }}>
        <Icon name="Home" size={74} color="#B5532A" />
        <T bold size={58} style={{ letterSpacing: 14, marginRight: -14 }}>KAL</T>
        <View style={s.rule} />
        <T bold size={30} color="#98A5A7" style={{ letterSpacing: 20, marginRight: -20 }}>DIVE</T>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  full: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#050B0FF5', zIndex: 50 },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  rule: { width: 190, height: 2, backgroundColor: '#B5532A', marginVertical: 6 },
});
