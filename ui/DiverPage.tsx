import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { drawDiver } from '../art/diver';
import { GEAR, gearText, RARITY, SLOTS, type Slot } from '../data/gear';
import type { Save } from '../game/save';
import { Animated2D, C, Card, Coins, GearIcon, Sheet, T } from './kit';

export function DiverPage({ save }: { save: Save }) {
  const { width } = useWindowDimensions();
  const [open, setOpen] = useState<Slot | null>(null);
  const time = useRef(0);
  const mid = Math.min(width, 460) - 36 - 2 * 66;
  const column = (slots: readonly Slot[]) => (
    <View style={{ gap: 10 }}>
      {slots.map((slot) => {
        const lv = save.gear[slot];
        return (
          <Pressable key={slot} accessibilityRole="button" accessibilityLabel={GEAR[slot].label} onPress={() => setOpen(slot)} style={[s.slot, { borderColor: RARITY[lv].color }]}>
            {lv > 0 ? <GearIcon slot={slot} level={lv} size={48} /> : <T size={10} lines={1} color={C.soft}>{GEAR[slot].label}</T>}
          </Pressable>
        );
      })}
    </View>
  );
  const lv = open ? save.gear[open] : 0;
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 24, gap: 14 }}>
      <View style={s.stage}>
        {column(SLOTS.slice(0, 5))}
        <Animated2D width={mid} height={370} draw={(c, dt) => {
          const t = (time.current += dt);
          const k = Math.min(mid / 150, 1.5);
          c.translate(mid / 2, 200);
          c.scale(k, k);
          drawDiver(c, save.gear, { t, swim: 0, power: 0, facing: 1, tilt: 0 });
        }} />
        {column(SLOTS.slice(5))}
      </View>
      <Card>
        <T bold size={18} style={{ marginBottom: 6 }}>Total stats</T>
        {SLOTS.map((slot) => (
          <View key={slot} style={s.line}><T color={C.soft}>{GEAR[slot].effect}</T><T bold style={{ flexShrink: 1, textAlign: 'right' }}>{gearText(slot, save.gear[slot])}</T></View>
        ))}
      </Card>
      <Card>
        <T bold size={18} style={{ marginBottom: 6 }}>Records</T>
        <View style={s.line}><T color={C.soft}>Deepest dive</T><T bold>{save.deepest.toFixed(1)} m</T></View>
        <View style={s.line}><T color={C.soft}>Most valuable dive</T><Coins n={save.bestDive} size={15} /></View>
        <View style={s.line}><T color={C.soft}>Total coins earned</T><Coins n={save.totalCoins} size={15} /></View>
        <View style={s.line}><T color={C.soft}>Dives</T><T bold>{save.dives}</T></View>
      </Card>
      {open && (
        <Sheet title={lv > 0 ? GEAR[open].names[lv - 1] : `${GEAR[open].label}: empty`} onClose={() => setOpen(null)}>
          {lv > 0 && <View style={{ alignItems: 'center' }}><GearIcon slot={open} level={lv} size={110} /><T bold color={RARITY[lv].color}>{RARITY[lv].name}</T></View>}
          <T size={17} style={{ textAlign: 'center' }}>{GEAR[open].effect}: {gearText(open, lv)}</T>
        </Sheet>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  stage: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', alignSelf: 'center', width: '100%', maxWidth: 424 },
  slot: { width: 64, height: 64, borderRadius: 18, borderWidth: 3, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, paddingVertical: 5 },
});
