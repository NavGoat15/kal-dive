import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { bagValue, type Dive } from '../game/dive';
import { Button, C, Card, Coins, ItemIcon, T } from './kit';

export function Results({ dive, onMarket, onAgain, onHome }: { dive: Dive; onMarket: () => void; onAgain: () => void; onHome: () => void }) {
  const inset = useSafeAreaInsets();
  const counts = new Map<string, number>();
  for (const id of dive.bag) counts.set(id, (counts.get(id) ?? 0) + 1);
  const rescued = dive.over === 'rescued';
  return (
    <View style={{ flex: 1, backgroundColor: C.page, paddingTop: inset.top + 18, paddingBottom: inset.bottom + 14 }}>
      <T bold size={30} style={{ textAlign: 'center' }}>{rescued ? 'You were rescued' : 'Back home safely'}</T>
      {rescued && <T color={C.soft} style={{ textAlign: 'center', marginTop: 4 }}>{dive.lost.length > 0 ? `Lost ${dive.lost.length} of ${dive.lost.length + dive.bag.length} items. Your coins and gear are safe.` : 'Nothing was lost.'}</T>}
      <ScrollView contentContainerStyle={{ padding: 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={s.stat}><T color={C.soft}>Deepest</T><T bold size={24}>{dive.maxDepth.toFixed(1)} m</T></Card>
          <Card style={s.stat}><T color={C.soft}>Loot value</T><Coins n={bagValue(dive.bag)} size={22} /></Card>
          <Card style={s.stat}><T color={C.soft}>Coins</T><Coins n={dive.coins} size={22} /></Card>
        </View>
        {counts.size === 0 && <Card><T style={{ textAlign: 'center' }}>No loot this time. Touch glowing items to pick them up.</T></Card>}
        {[...counts].sort((a, b) => LOOT_BY_ID[b[0]].value - LOOT_BY_ID[a[0]].value).map(([id, n], i) => {
          const item = LOOT_BY_ID[id];
          return (
            <Animated.View key={id} entering={FadeInDown.delay(80 * i).duration(260)}>
              <Card style={s.item}>
                <ItemIcon id={id} />
                <View style={{ flex: 1 }}>
                  <T bold size={16}>{item.name}{n > 1 ? `  x${n}` : ''}</T>
                  <T size={13} bold color={LOOT_RARITY[item.rarity].color}>{LOOT_RARITY[item.rarity].name}{dive.newFinds.includes(id) ? '  ·  New discovery!' : ''}</T>
                </View>
                <Coins n={item.value * n} />
              </Card>
            </Animated.View>
          );
        })}
      </ScrollView>
      <View style={s.buttons}>
        <Button title="Market" style={{ flex: 1 }} size={18} onPress={onMarket} />
        <Button title="Dive again" kind="quiet" style={{ flex: 1 }} size={18} onPress={onAgain} />
      </View>
      <Button title="Home" kind="quiet" style={{ marginHorizontal: 18, marginTop: 10 }} onPress={onHome} />
    </View>
  );
}

const s = StyleSheet.create({
  stat: { flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  buttons: { flexDirection: 'row', gap: 12, paddingHorizontal: 18 },
});
