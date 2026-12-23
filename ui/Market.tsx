import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { itemOf, RARITY, type GearPiece, type Slot } from '../data/gear';
import type { Look } from '../data/looks';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { canSell, sellAll, sellOne, sellSpare, sparePrice, stashValue, toBuy, toSell, type Save } from '../game/save';
import { Button, C, Card, Coins, GearIcon, ItemIcon, Mark, T } from './kit';
import { Box, Shop } from './Shop';

export function Market({ save, look, setSave }: { save: Save; look: Look; setSave: (s: Save) => void }) {
  const [tab, setTab] = useState<'Sell' | 'Shop'>(Object.keys(save.stash).length > 0 ? 'Sell' : 'Shop');
  const [box, setBox] = useState<{ slot: Slot; first?: GearPiece } | null>(null);
  if (box) return <Box {...box} save={save} look={look} setSave={setSave} onClose={() => setBox(null)} />;
  const spares = save.spares.map((g, i) => ({ g, i })).filter(({ g }) => canSell(g));
  const items = Object.entries(save.stash).sort((a, b) => LOOT_BY_ID[b[0]].value - LOOT_BY_ID[a[0]].value);
  return (
    <View style={{ flex: 1 }}>
      <View style={s.tabs}>
        {(['Sell', 'Shop'] as const).map((t) => (
          <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)} style={[s.tab, tab === t && { backgroundColor: C.steel, borderColor: C.ink }]}>
            <T bold caps size={16} color={tab === t ? C.ink : C.soft}>{t}</T>
            {(t === 'Sell' ? toSell(save) : toBuy(save)) && <Mark style={{ top: 2, right: 6 }} />}
          </Pressable>
        ))}
      </View>
      {tab === 'Sell' ? (
        <ScrollView key="sell" contentContainerStyle={s.list}>
          {items.length === 0 && spares.length === 0 && <Card><T style={{ textAlign: 'center' }}>Nothing to sell. Dive and bring something back.</T></Card>}
          {items.length > 0 && (
            <Button title={`Sell all loot for ${stashValue(save).toLocaleString('en-US')} coins`} kind="main" size={17} style={{ minHeight: 58 }} onPress={() => setSave(sellAll(save))} />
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
          {spares.length > 0 && <T bold caps size={16} color={C.soft} style={{ marginTop: 8 }}>Gear you are not wearing</T>}
          {spares.map(({ g, i }) => (
            <Card key={i} style={s.row}>
              <GearIcon {...g} size={48} />
              <View style={{ flex: 1 }}>
                <T bold size={16}>{itemOf(g).name}</T>
                <T bold size={13} color={g.fresh ? C.gold : RARITY[g.level].color}>{g.fresh ? 'New from a chest. See the Diver page' : RARITY[g.level].name}</T>
              </View>
              <Coins n={sparePrice(g)} />
              <Button title="Sell" kind="quiet" onPress={() => setSave(sellSpare(save, i))} />
            </Card>
          ))}
        </ScrollView>
      ) : (
        <Shop key="shop" save={save} onOpen={(slot, first) => setBox({ slot, first })} />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', marginHorizontal: 18, marginTop: 14, gap: 8 },
  tab: { flex: 1, height: 46, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 18, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
