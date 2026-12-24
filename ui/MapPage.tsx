// The whole ocean from the side. Parts you have not reached are dark.
import { Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { BOSS } from '../data/foes';
import { SUIT_SAFE_DEPTH } from '../data/gear';
import { CHECKPOINTS, ZONES } from '../data/zones';
import { CAVES } from '../game/dive';
import type { Save } from '../game/save';
import { Button, C, FoeIcon, Purse, T } from './kit';

const TALL = 212; // height of one zone on the map
const placeOf = (m: number) => { const z = Math.max(0, ZONES.findIndex((o) => m <= o.to)), { from, to } = ZONES[z]; return (z + (m - from) / (to - from)) * TALL; };

export function MapPage({ save, setSave, onDive }: { save: Save; setSave: (s: Save) => void; onDive: () => void }) {
  const safe = SUIT_SAFE_DEPTH[save.gear.suit], { deepest } = save;
  const stop = (m: number) => {
    const open = m === 0 || save.checkpoints.includes(m), on = save.startFrom === m;
    return (
      <Pressable key={m} accessibilityRole="button" accessibilityLabel={m === 0 ? 'Start at the surface' : `Checkpoint ${m} m${open ? '' : ', not lit yet'}`} disabled={!open} onPress={() => setSave({ ...save, startFrom: m })} hitSlop={6}
        style={[s.stop, { top: placeOf(m) - 17 + (m === 0 ? 20 : 0), borderColor: on ? C.ink : open ? '#C9822F' : '#33444C', backgroundColor: on ? C.main : open ? '#3A2A16' : '#0C151A' }]}>
        <View style={[s.lamp, { backgroundColor: open ? '#F6C860' : '#33444C' }]} />
        <T bold size={14} color={open ? C.ink : '#8D9A9B'}>{m === 0 ? 'Surface' : `${m} m`}</T>
      </Pressable>
    );
  };
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <ScrollView contentContainerStyle={{ height: ZONES.length * TALL + 30 }}>
        <View style={s.rope} />
        {ZONES.map((z, i) => {
          const seen = i === 0 || deepest > z.from, been = (save.tally[`cave:${i}`] ?? 0) > 0, won = save.trophies.includes(i);
          return (
            <View key={z.name} style={[s.zone, { top: i * TALL, backgroundColor: z.bottom, experimental_backgroundImage: `linear-gradient(${z.top}, ${z.bottom})` } as ViewStyle]}>
              <View style={{ opacity: seen ? 1 : 0.35 }}>
                <T bold caps size={17}>{seen ? z.name : 'Unknown water'}</T>
                <T size={13} color="#BCC6C4">{z.from} to {z.to} m</T>
              </View>
              {seen && (
                <View style={s.things}>
                  <View style={s.thing}><View style={[s.hole, { borderColor: been ? '#C9A24A' : '#4A5D66' }]} /><T size={13.5} bold={been} color={been ? C.ink : '#98A5A7'}>{been ? CAVES[i].name : 'Cave not found'}</T></View>
                  <View style={s.thing}><FoeIcon id={BOSS[i].id} size={46} dark={!won} /><T size={13.5} bold={won} color={won ? C.gold : '#98A5A7'}>{won ? `${BOSS[i].name} beaten` : 'Something big is here'}</T></View>
                </View>
              )}
            </View>
          );
        })}
        {deepest < 2000 && <View pointerEvents="none" style={[s.dark, { top: Math.max(placeOf(deepest) + 26, 120) }]} />}
        <View pointerEvents="none" style={[s.mark, { top: placeOf(safe) - 22 }]}><T bold size={12} color="#E08A58">Your suit is safe to {safe} m</T></View>
        {deepest > 0 && <View pointerEvents="none" style={[s.deep, { top: placeOf(deepest) - 9 }]}><T bold size={12.5} color={C.page}>Deepest {deepest.toFixed(deepest < 100 ? 1 : 0)} m</T></View>}
        {[0, ...CHECKPOINTS].map(stop)}
      </ScrollView>
      <View style={s.side}>
        <Purse n={save.coins} />
        <T color={C.soft}>Touch a lit lamp to start your dive there.</T>
        <View style={{ flex: 1 }} />
        <Button kind="main" size={19} title={save.startFrom === 0 ? 'Dive from the surface' : `Dive from ${save.startFrom} m`} onPress={onDive} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  zone: { position: 'absolute', left: 0, right: 0, height: TALL, paddingLeft: 16, paddingTop: 14, paddingRight: 128 },
  things: { marginTop: 12, gap: 8 },
  thing: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 },
  hole: { width: 40, height: 32, marginHorizontal: 3, borderRadius: 14, borderWidth: 3, backgroundColor: '#04080B' },
  rope: { position: 'absolute', right: 62, top: 0, bottom: 30, width: 3, backgroundColor: '#6E7B80', zIndex: 1 },
  dark: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#04080BB8' },
  stop: { position: 'absolute', right: 14, width: 98, height: 34, borderRadius: 4, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, zIndex: 3 },
  lamp: { width: 9, height: 9, borderRadius: 5 },
  mark: { position: 'absolute', left: 0, right: 0, height: 22, borderBottomWidth: 1.5, borderStyle: 'dashed', borderColor: '#B5532A', paddingLeft: 16, zIndex: 2 },
  deep: { position: 'absolute', right: 122, backgroundColor: C.ink, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 2, zIndex: 2 },
  side: { width: 176, padding: 12, gap: 12, borderLeftWidth: 1, borderColor: C.line, backgroundColor: C.page },
});
