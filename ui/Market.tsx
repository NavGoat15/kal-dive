import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { itemOf, RARITY, type GearPiece, type Slot } from '../data/gear';
import type { Look } from '../data/looks';
import { LOOT_BY_ID, LOOT_RARITY } from '../data/loot';
import { REEL_PRICE, SUPPLIES, type Supply } from '../data/supplies';
import { buyKit, buyReel, canSell, kitPrice, list, listPrice, saleChance, unlist, sellAll, sellOne, sellSpare, sparePrice, stashValue, toBuy, toSell, type Save } from '../game/save';
import { Button, C, Card, Coins, FULL, GearIcon, HALF, ItemIcon, Sheet, SupplyIcon, T, Tabs, TWO } from './kit';
import { sfx, wakeSound } from './sound';
import { Box, Shop } from './Shop';

export function Market({ save, look, setSave, onPlace }: { save: Save; look: Look; onPlace: (place: string) => void; setSave: (s: Save) => void }) {
  const [tab, setTab] = useState<'Sell' | 'Shop' | 'Supplies'>(Object.keys(save.stash).length > 0 ? 'Sell' : 'Shop');
  const [box, setBox] = useState<{ slot: Slot; first?: GearPiece } | null>(null);
  const place = box ? 'Box' : tab;
  useEffect(() => { onPlace(place); return () => onPlace(''); }, [place, onPlace]);
  const [offer, setOffer] = useState<string | null>(null);
  const cash = (next: Save) => { if (next !== save) { wakeSound(); sfx('coin'); setSave(next); } };
  if (box) return <Box {...box} save={save} look={look} setSave={setSave} onClose={() => setBox(null)} />;
  const spares = save.spares.map((g, i) => ({ g, i })).filter(({ g }) => canSell(g));
  const items = Object.entries(save.stash).sort((a, b) => LOOT_BY_ID[b[0]].value - LOOT_BY_ID[a[0]].value);
  return (
    <View style={{ flex: 1 }}>
      <Tabs names={['Sell', 'Shop', 'Supplies'] as const} now={tab} coins={save.coins} marks={{ Sell: toSell(save), Shop: toBuy(save) }} onPick={setTab} />
      {tab === 'Sell' ? (
        <ScrollView key="sell" contentContainerStyle={TWO}>
          {items.length === 0 && spares.length === 0 && <Card style={FULL}><T style={{ textAlign: 'center' }}>Nothing to sell. Dive and bring something back.</T></Card>}
          {items.length > 0 && (
            <Button title={`Sell all loot for ${stashValue(save).toLocaleString('en-US')} coins`} kind="main" glow="sellAll" size={17} style={FULL} onPress={() => cash(sellAll(save))} />
          )}
          {items.map(([id, n]) => {
            const item = LOOT_BY_ID[id];
            return (
              <Card key={id} style={[s.row, HALF]}>
                <ItemIcon id={id} />
                <View style={{ flex: 1 }}>
                  <T bold size={16}>{item.name}{n > 1 ? `  x${n}` : ''}</T>
                  <T bold size={13} color={LOOT_RARITY[item.rarity].color}>{LOOT_RARITY[item.rarity].name}</T>
                  <Coins n={item.value} size={16} />
                </View>
                <View style={{ gap: 6 }}>
                  <Button title={n > 1 ? 'Sell 1' : 'Sell'} size={13} onPress={() => cash(sellOne(save, id))} style={s.small} />
                  {save.listings.length < 3 && <Button title="Offer" size={13} onPress={() => setOffer(id)} style={s.small} />}
                </View>
              </Card>
            );
          })}
          {save.listings.length > 0 && <T bold caps size={16} color={C.soft} style={FULL}>Your offers ({save.listings.length} of 3)</T>}
          {save.listings.map((l, i) => (
            <Card key={`l${i}`} style={[s.row, HALF]}>
              <ItemIcon id={l.id} size={42} />
              <View style={{ flex: 1 }}><T bold size={16}>{LOOT_BY_ID[l.id].name}</T><T size={13} color={C.soft}>May be sold during your next dive</T></View>
              <Coins n={listPrice(l.id, l.percent)} />
              <Button title="Take back" size={13} onPress={() => setSave(unlist(save, i))} style={s.small} />
            </Card>
          ))}
          {spares.length > 0 && <T bold caps size={16} color={C.soft} style={FULL}>Gear you are not wearing</T>}
          {spares.map(({ g, i }) => (
            <Card key={i} style={[s.row, HALF]}>
              <GearIcon {...g} size={48} />
              <View style={{ flex: 1 }}>
                <T bold size={16}>{itemOf(g).name}</T>
                <T bold size={13} color={g.fresh ? C.gold : RARITY[g.level].color}>{g.fresh ? 'New from a chest. See the Diver page' : RARITY[g.level].name}</T>
              </View>
              <Coins n={sparePrice(g)} />
              <Button title="Sell" kind="quiet" onPress={() => cash(sellSpare(save, i))} />
            </Card>
          ))}
        </ScrollView>
      ) : tab === 'Supplies' ? (
        <ScrollView key="supplies" contentContainerStyle={TWO}>
          <T color={C.soft} style={FULL}>Used up in a dive with the small round button. You take one kind along; choose it on the Diver page.</T>
          {(Object.keys(SUPPLIES) as Supply[]).sort((a, b) => kitPrice(save, a) - kitPrice(save, b)).map((id) => {
            const price = kitPrice(save, id), n = save.supplies[id] ?? 0;
            return (
              <Card key={id} style={[s.row, HALF]}>
                <SupplyIcon id={id} size={52} />
                <View style={{ flex: 1 }}><T bold size={17}>{SUPPLIES[id].name}{n > 0 ? `  x${n}` : ''}</T><T size={14} color="#BFC4BA">{SUPPLIES[id].does}</T></View>
                <View style={s.pay}><Coins n={price} color={save.coins < price ? C.bad : C.ink} /><Button title="Buy" disabled={save.coins < price} onPress={() => cash(buyKit(save, id))} style={s.small} /></View>
              </Card>
            );
          })}
          <Card style={[s.row, HALF]}>
            <SupplyIcon id="reel" size={52} />
            <View style={{ flex: 1 }}><T bold size={17}>Guideline reel</T><T size={14} color="#BFC4BA">A bright line shows the way back out of every cave. Bought once, never used up.</T></View>
            {save.reel ? <T bold color={C.good}>Yours</T> : <View style={s.pay}><Coins n={REEL_PRICE} color={save.coins < REEL_PRICE ? C.bad : C.ink} /><Button title="Buy" disabled={save.coins < REEL_PRICE} onPress={() => cash(buyReel(save))} style={s.small} /></View>}
          </Card>
        </ScrollView>
      ) : (
        <Shop key="shop" save={save} setSave={setSave} onOpen={(slot, first) => setBox({ slot, first })} />
      )}
      {offer && (
        <Sheet title={LOOT_BY_ID[offer].name} onClose={() => setOffer(null)}>
          <T color={C.soft} style={{ textAlign: 'center' }}>Offer it for more. Somebody may buy it while you dive. Nothing is lost if they do not.</T>
          {[110, 125, 150].map((p) => (
            <Button key={p} title={`${listPrice(offer, p).toLocaleString('en-US')} coins: ${saleChance(p) > 0.7 ? 'likely' : saleChance(p) > 0.4 ? 'maybe' : 'lucky'}`} onPress={() => { setSave(list(save, offer, p)); setOffer(null); }} />
          ))}
          <Button title="Cancel" onPress={() => setOffer(null)} />
        </Sheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  small: { minHeight: 40, paddingVertical: 6, paddingHorizontal: 12 },
  pay: { alignItems: 'center', gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 },
});
