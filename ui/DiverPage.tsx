import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { drawDiver } from '../art/diver';
import { standPose } from '../art/swim';
import { GEAR, itemOf, JOB, RARITY, SLOTS, STATS, statsOf, statText, wear, wornPiece, type Slot, type Stat } from '../data/gear';
import type { Look } from '../data/looks';
import { equip, hasFresh, seen, type Save } from '../game/save';
import { Animated2D, Button, C, Card, Coins, GearIcon, Mark, Sheet, sharpness, T, useDiver } from './kit';
import { Compare } from './Shop';

export function DiverPage({ save, look, setSave }: { save: Save; look: Look; setSave: (s: Save) => void }) {
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<Slot | null>(null);
  const time = useRef(0);
  const mid = Math.min(width, 460) - 36 - 2 * 66;
  const k = Math.min(mid / 128, 1.7);
  const sharp = sharpness(3);
  const diver = useDiver(save.gear, look, k * sharp);
  const column = (slots: readonly Slot[]) => (
    <View style={{ gap: 10 }}>
      {slots.map((slot) => {
        const lv = save.gear[slot];
        return (
          <Pressable key={slot} accessibilityRole="button" accessibilityLabel={GEAR[slot].label} onPress={() => { setOpen(slot); if (hasFresh(save, slot)) setSave(seen(save, slot)); }} style={[s.slot, { borderColor: RARITY[lv].color }]}>
            {lv > 0 ? <GearIcon {...wornPiece(save.gear, slot)} size={56} /> : <T size={11} lines={1} color={C.soft}>{GEAR[slot].label}</T>}
            {hasFresh(save, slot) && <Mark />}
          </Pressable>
        );
      })}
    </View>
  );
  const lv = open ? save.gear[open] : 0;
  const stats = statsOf(save.gear);
  const others = save.spares.map((g, i) => ({ g, i })).filter(({ g }) => g.slot === open).sort((a, b) => b.g.level - a.g.level);
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, gap: 14 }}>
      <View style={s.stage}>
        {column(SLOTS.slice(0, 5))}
        <Animated2D width={mid} height={370} sharp={sharp} draw={(ctx, dt) => {
          const t = (time.current += dt);
          ctx.translate(mid / 2 - 18, 160);
          ctx.scale(k, k);
          drawDiver(ctx, diver, standPose(t));
        }} />
        {column(SLOTS.slice(5))}
      </View>
      <Card>
        <T bold caps size={17} style={{ marginBottom: 6 }}>Total stats</T>
        {(Object.keys(STATS) as Stat[]).map((k) => (
          <View key={k} style={s.line}><T>{STATS[k].label}  <T size={13} color={C.soft}>{GEAR[SLOTS.find((x) => JOB[x].stat === k)!].label}</T></T><T bold style={{ flexShrink: 1, textAlign: 'right' }}>{statText(k, stats[k])}</T></View>
        ))}
      </Card>
      <Card>
        <T bold caps size={17} style={{ marginBottom: 6 }}>Records</T>
        <View style={s.line}><T color={C.soft}>Deepest dive</T><T bold>{save.deepest.toFixed(1)} m</T></View>
        <View style={s.line}><T color={C.soft}>Most valuable dive</T><Coins n={save.bestDive} size={15} /></View>
        <View style={s.line}><T color={C.soft}>Total coins earned</T><Coins n={save.totalCoins} size={15} /></View>
        <View style={s.line}><T color={C.soft}>Dives</T><T bold>{save.dives}</T></View>
      </Card>
      {open && (
        <Sheet title={GEAR[open].label} onClose={() => setOpen(null)}>
          {lv > 0 ? (
            <View style={{ alignItems: 'center', gap: 2 }}>
              <GearIcon {...wornPiece(save.gear, open)} size={96} />
              <T bold size={18}>{itemOf(wornPiece(save.gear, open)).name}</T>
              <T bold size={13} color={RARITY[lv].color}>{RARITY[lv].name}  ·  Wearing it</T>
              <T color={C.soft} style={{ textAlign: 'center' }}>{JOB[open].does}: {statText(JOB[open].stat, stats[JOB[open].stat])}</T>
            </View>
          ) : <T color={C.soft} style={{ textAlign: 'center' }}>Nothing worn here</T>}
          {others.length === 0 && <T color={C.soft} style={{ textAlign: 'center' }}>You own no other piece. Look in the Market.</T>}
          <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 10 }}>
            {others.map(({ g, i }) => (
              <Card key={i} style={{ gap: 8, backgroundColor: C.deep }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <GearIcon {...g} size={52} />
                  <View style={{ flex: 1 }}><T bold size={16}>{itemOf(g).name}</T><T bold size={13} color={RARITY[g.level].color}>{RARITY[g.level].name}</T></View>
                  <Button kind="main" title="Put it on" size={14} onPress={() => { setSave(equip(save, i)); setOpen(null); }} />
                </View>
                <Compare slot={g.slot} from={save.gear} to={wear(save.gear, g)} />
              </Card>
            ))}
          </ScrollView>
          <Button title="Close" onPress={() => setOpen(null)} />
        </Sheet>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  stage: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'center', width: '100%', maxWidth: 424 },
  slot: { width: 64, height: 64, borderRadius: 4, borderWidth: 1.5, backgroundColor: '#2A3C43', alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, paddingVertical: 5 },
});
