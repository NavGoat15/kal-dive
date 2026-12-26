import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { itemOf, RARITY, samePiece } from '../data/gear';
import { bagValue, type Dive } from '../game/dive';
import { isDone, levelOf, progress, sideNow, storyNow } from '../game/quests';
import { MAP_PIECES } from '../data/tuning';
import { OCEANS } from '../data/zones';
import { diveXp, equip, lostPay, stormPay, type Save } from '../game/save';
import { Button, C, Card, Coins, GearIcon, ItemIcon, Meter, T } from './kit';
import { useScreen } from './screen';

export function Results({ dive, before, save, setSave, onMarket, onAgain, onQuests, onHome }: { dive: Dive; before: Save; save: Save; onQuests: () => void; setSave: (s: Save) => void; onMarket: () => void; onAgain: () => void; onHome: () => void }) {
  const { inset } = useScreen();
  const counts = new Map<string, number>();
  for (const id of dive.bag) counts.set(id, (counts.get(id) ?? 0) + 1);
  const rescued = dive.over === 'rescued';
  const story = storyNow(save), level = levelOf(save.xp);
  // Quests this dive moved forward
  const moved = [story, ...sideNow(save)].filter((q) => q && progress(save, q.key) > progress(before, q.key)).map((q) => q!).slice(0, 4);
  return (
    <View style={{ flex: 1, backgroundColor: C.page, flexDirection: 'row', paddingLeft: inset.left + 16, paddingRight: inset.right }}>
      <View style={[s.left, { paddingBottom: inset.bottom + 10 }]}>
      <T bold caps size={24} style={{ textAlign: 'center' }}>{rescued ? 'You were rescued' : 'Back home safely'}</T>
      {rescued && <T color={C.soft} size={13.5} style={{ textAlign: 'center' }}>{dive.lost.length > 0 ? `Your bag, worth ${bagValue(dive.lost).toLocaleString('en-US')}, sank at ${dive.sankAt!.depth.toLocaleString('en-US')} m. You get one dive to fetch it. Your coins and gear are safe.` : 'Nothing was lost.'}</T>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Card style={s.stat}><T size={13} color={C.soft}>Deepest</T><T bold size={18}>{dive.maxDepth.toFixed(1)} m</T></Card>
          <Card style={s.stat}><T size={13} color={C.soft}>Loot value</T><Coins n={bagValue(dive.bag)} size={18} /></Card>
          <Card style={s.stat}><T size={13} color={C.soft}>Coins</T><Coins n={dive.coins} size={18} /></Card>
        </View>
        <Card style={{ gap: 5, paddingVertical: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T bold>Diver level {level.level}</T><T bold color="#8FC4CC">+{diveXp(before, dive)} XP</T></View>
          <Meter part={level.have / level.need} color="#5E9AA6" />
        </Card>
        <View style={{ flex: 1 }} />
        <Button kind="main" title="Market" size={18} glow="toMarket" onPress={onMarket} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button title="Home" style={{ flex: 1 }} onPress={onHome} />
          <Button title="Dive again" glow="again" style={{ flex: 1.4 }} onPress={onAgain} />
        </View>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 10 }}>
        {moved.map((q) => (
          <Card key={q.id} style={[s.item, isDone(save, q) && { borderColor: C.main }]}>
            <View style={{ flex: 1 }}><T bold size={13} color={C.soft}>Quest</T><T bold size={16}>{q.goal}</T></View>
            {isDone(save, q) ? <Button kind="main" title="Reward" onPress={onQuests} /> : <T bold color="#E9C48C">{Math.min(q.need, progress(save, q.key))} of {q.need}</T>}
          </Card>
        ))}
        {dive.guest && <Card style={[s.item, { borderColor: '#8A6B36' }]}><View style={{ flex: 1 }}><T bold size={16}>{rescued ? 'The lost diver is safe too' : 'You saved a lost diver'}</T><T size={13} color={C.soft}>{rescued ? 'The rescue boat took you both. No reward this time.' : 'Their family pays you a big reward.'}</T></View>{!rescued && <Coins n={lostPay(dive)} />}</Card>}
        {dive.sack && <Card style={[s.item, { borderColor: '#8A6B36' }]}><View style={{ flex: 1 }}><T bold size={16}>{!dive.sack.got ? 'Your old lost bag is gone' : rescued ? 'Your lost bag sank again' : 'You brought your lost bag home'}</T><T size={13} color={C.soft}>{!dive.sack.got ? 'You had one dive to fetch it.' : rescued ? 'You get one more dive for all of it.' : 'Its loot is yours again.'}</T></View></Card>}
        {stormPay(dive) > 0 && <Card style={[s.item, { borderColor: '#8A6B36' }]}><View style={{ flex: 1 }}><T bold size={16}>Storm bonus</T><T size={13} color={C.soft}>Paid now. You can still sell the loot.</T></View><Coins n={stormPay(dive)} /></Card>}
        {dive.pieces > 0 && <Card style={[s.item, { borderColor: '#8A6B36' }]}><View style={{ flex: 1 }}><T bold size={16}>{save.spot ? 'Your treasure map is complete' : 'A torn piece of a treasure map'}</T><T size={13.5} color={C.soft}>{save.spot ? `The X is in the ${OCEANS[save.spot.ocean].name}, ${save.spot.depth.toLocaleString('en-US')} m deep. An arrow shows the way.` : `${save.pieces} of ${MAP_PIECES} pieces`}</T></View></Card>}
        {save.news.map((n, i) => <Card key={`n${i}`} style={s.item}><ItemIcon id={n.id} size={40} /><T style={{ flex: 1 }}>Sold at the market while you were diving</T><Coins n={n.coins} /></Card>)}
        {dive.gearFound.map((g) => {
          const at = save.spares.findIndex((x) => samePiece(x, g));
          return (
            <Card key={g.slot} style={[s.item, { borderWidth: 1.5, borderColor: RARITY[g.level].color }]}>
              <GearIcon {...g} size={60} />
              <View style={{ flex: 1 }}>
                <T bold size={13} color={C.gold}>Gear from a chest</T>
                <T bold size={17}>{itemOf(g).name}</T>
              </View>
              {at >= 0 ? <Button kind="main" title="Put it on" onPress={() => setSave(equip(save, at))} /> : <T bold color={C.good}>Wearing it</T>}
            </Card>
          );
        })}
        {counts.size === 0 && dive.gearFound.length === 0 && <Card><T style={{ textAlign: 'center' }}>{dive.lost.length > 0 ? 'Your bag waits where you left it. Only your next dive in this ocean can bring it back.' : 'No loot this time. Swim into glowing items to take them.'}</T></Card>}
        {[...counts].sort((a, b) => LOOT_BY_ID[b[0]].value - LOOT_BY_ID[a[0]].value).map(([id, n], i) => {
          const item = LOOT_BY_ID[id];
          return (
            <Animated.View key={id} entering={FadeInDown.delay(80 * i).duration(260)}>
              <Card style={s.item}>
                <ItemIcon id={id} />
                <View style={{ flex: 1 }}>
                  <T bold size={16}>{item.name}{n > 1 ? `  x${n}` : ''}</T>
                  <T size={13} bold color={LOOT_RARITY[item.rarity].color}>{LOOT_RARITY[item.rarity].name}{dive.newFinds.includes(id) ? '  ·  New discovery' : ''}</T>
                </View>
                <Coins n={item.value * n} />
              </Card>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  left: { width: '42%', maxWidth: 340, paddingTop: 10, gap: 8 },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 4, paddingVertical: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
});
