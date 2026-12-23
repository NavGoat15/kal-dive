import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GEAR, gearText, MAX_GEAR_LEVEL, RARITY, SLOTS } from '../data/gear';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { buy, canBuy, nextPrice, sellAll, sellOne, sellSpare, sparePrice, stashValue, toBuy, toSell, type Save } from '../game/save';
import { Button, C, Card, Coins, GearIcon, ItemIcon, Mark, PAGE, T } from './kit';

export function Market({ save, setSave }: { save: Save; setSave: (s: Save) => void }) {
  const [tab, setTab] = useState<'Sell' | 'Gear'>(Object.keys(save.stash).length > 0 ? 'Sell' : 'Gear');
  const items = Object.entries(save.stash).sort((a, b) => LOOT_BY_ID[b[0]].value - LOOT_BY_ID[a[0]].value);
  return (
    <View style={{ flex: 1 }}>
      <View style={s.tabs}>
        {(['Sell', 'Gear'] as const).map((t) => (
          <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={[s.tab, tab === t && { backgroundColor: PAGE.Market.strong }]}>
            <T bold size={16} color={tab === t ? '#FFFFFF' : C.soft}>{t}</T>
            {(t === 'Sell' ? toSell(save) : toBuy(save)) && <Mark style={{ top: 2, right: 6 }} />}
          </Pressable>
        ))}
      </View>
      {tab === 'Sell' ? (
        <ScrollView key="sell" contentContainerStyle={s.list}>
          {items.length === 0 && save.spares.length === 0 && <Card><T style={{ textAlign: 'center' }}>Nothing to sell yet. Dive and bring something back!</T></Card>}
          {items.length > 0 && (
            <Button title={`Sell all loot for ${stashValue(save).toLocaleString('en-US')} coins`} size={18} color={PAGE.Market.strong} style={{ minHeight: 58 }} onPress={() => setSave(sellAll(save))} />
          )}
          {items.map(([id, n]) => {
            const item = LOOT_BY_ID[id];
            return (
              <Card key={id} style={s.row}>
                <ItemIcon id={id} />
                <View style={{ flex: 1 }}>
                  <T bold size={16}>{item.name}{n > 1 ? `  x${n}` : ''}</T>
                  <T bold size={13} color={LOOT_RARITY[item.rarity].color}>{LOOT_RARITY[item.rarity].name}</T>
                </View>
                <Coins n={item.value} />
                <Button title={n > 1 ? 'Sell 1' : 'Sell'} kind="quiet" onPress={() => setSave(sellOne(save, id))} />
              </Card>
            );
          })}
          {save.spares.length > 0 && <T bold size={18} style={{ marginTop: 8 }}>Spare gear</T>}
          {save.spares.map((g, i) => (
            <Card key={i} style={s.row}>
              <GearIcon slot={g.slot} level={g.level} size={48} />
              <View style={{ flex: 1 }}>
                <T bold size={16}>{GEAR[g.slot].names[g.level - 1]}</T>
                {g.level > save.gear[g.slot] && <T bold size={13} color={PAGE.Diver.strong}>Better than yours. Put it on in the Diver page</T>}
              </View>
              <Coins n={sparePrice(g)} />
              <Button title="Sell" kind="quiet" onPress={() => setSave(sellSpare(save, i))} />
            </Card>
          ))}
        </ScrollView>
      ) : (
        <ScrollView key="gear" contentContainerStyle={s.list}>
          {SLOTS.map((slot) => {
            const have = save.gear[slot];
            const next = have + 1;
            const locked = next > MAX_GEAR_LEVEL;
            return (
              <Card key={slot} style={{ gap: 10 }}>
                <View style={s.row}>
                  <View style={[s.icon, { borderColor: RARITY[have].color }]}>{have > 0 ? <GearIcon slot={slot} level={have} /> : <T size={12} color={C.soft}>Empty</T>}</View>
                  <T bold size={20} color={C.soft}>→</T>
                  <View style={[s.icon, { borderColor: RARITY[next].color }, locked && { backgroundColor: '#C9DDE3' }]}><GearIcon slot={slot} level={next} locked={locked} /></View>
                  <View style={{ flex: 1 }}>
                    <T size={13} color={C.soft}>{GEAR[slot].label}</T>
                    <T bold size={16}>{locked ? '???' : GEAR[slot].names[have]}</T>
                    <T bold size={13} color={RARITY[next].color}>{RARITY[next].name}</T>
                  </View>
                </View>
                {locked ? <T color={C.soft}>Level {next} gear arrives in a later update.</T> : (
                  <View style={[s.row, { justifyContent: 'space-between' }]}>
                    <View style={{ flex: 1 }}>
                      <T size={13} color={C.soft}>{GEAR[slot].effect}</T>
                      <T bold>{gearText(slot, have)} → {gearText(slot, next)}</T>
                      {(slot === 'weapon' || slot === 'gloves') && <T size={12} color={C.soft}>Useful when creatures arrive</T>}
                      {slot === 'light' && <T size={12} color={C.soft}>Useful in dark water and caves, later</T>}
                    </View>
                    <Button title={`Buy  ${nextPrice(save, slot)}`} color={PAGE.Market.strong} disabled={!canBuy(save, slot)} onPress={() => setSave(buy(save, slot))} />
                  </View>
                )}
              </Card>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', marginHorizontal: 18, marginTop: 16, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 5 },
  tab: { flex: 1, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 18, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 66, height: 66, borderRadius: 18, borderWidth: 3, backgroundColor: '#F1FAFB', alignItems: 'center', justifyContent: 'center' },
});
