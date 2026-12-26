// The map: pick an ocean at the top, see its waters from the surface down, and choose where to start on the right.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { BOSS } from '../data/foes';
import { GEAR } from '../data/gear';
import { MAP_PIECES } from '../data/tuning';
import { OCEANS, zoneOf, ZONES } from '../data/zones';
import { CAVES, WRECK } from '../game/cave';
import { bagValue } from '../game/dive';
import { dayKey, stormOn } from '../game/quests';
import { atSea, conquered, oceanOpen, ownedGear, type Save } from '../game/save';
import { Button, C, FoeIcon, Icon, T } from './kit';

const meters = (m: number) => `${m.toLocaleString('en-US')} m`;

export function MapPage({ save, setSave, onDive }: { save: Save; setSave: (s: Save) => void; onDive: () => void }) {
  const [ocean, setOcean] = useState(save.ocean);
  const sea = save.seas[ocean], { first, last, name } = OCEANS[ocean], open = oceanOpen(save, ocean), suit = ownedGear(save).suit;
  const reached = zoneOf(ocean, sea.deepest), spotZone = save.spot?.ocean === ocean ? zoneOf(ocean, save.spot.depth) : -1;
  const [pick, setPick] = useState(reached);
  const zone = ZONES[pick], won = save.trophies.includes(pick), known = pick <= reached;
  const show = (o: number) => { setOcean(o); setPick(zoneOf(o, save.seas[o].deepest)); if (oceanOpen(save, o)) setSave({ ...save, ocean: o }); };

  return (
    <View style={{ flex: 1 }}>
      <View style={s.tabs}>
        {OCEANS.map((o, i) => {
          const can = oceanOpen(save, i), on = i === ocean, done = conquered(save, i);
          return (
            <Pressable key={o.name} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${o.name}, ${done ? 'conquered' : can ? 'open' : 'locked'}`} onPress={() => show(i)}
              style={[s.tab, { borderBottomColor: on ? o.color : 'transparent', backgroundColor: on ? '#1B2A31' : '#0C161C', opacity: can || on ? 1 : 0.6 }]}>
              <T bold size={16} lines={1} color={on ? C.ink : '#A9B4B4'}>{o.name}</T>
              <T bold size={12} lines={1} color={done ? C.good : can ? '#E9C48C' : '#98A5A7'}>{done ? 'Conquered' : can ? meters(ZONES[o.last].to) : 'Locked'}</T>
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={s.list}>
          {ZONES.slice(first, last + 1).map((z, i) => {
            const at = first + i, on = at === pick, beaten = save.trophies.includes(at), far = z.suit > suit;
            return (
              <Pressable key={z.name} accessibilityRole="button" accessibilityLabel={`${z.name}, ${z.from} to ${z.to} meters`} accessibilityState={{ selected: on }} onPress={() => setPick(at)}
                style={[s.zone, { borderColor: on ? C.ink : '#0A1218', backgroundColor: z.bottom, experimental_backgroundImage: `linear-gradient(${z.top}, ${z.bottom})`, opacity: open ? 1 : 0.55 } as ViewStyle]}>
                <View style={{ flex: 1 }}>
                  <T bold size={16.5} lines={1}>{z.name}</T>
                  <T bold size={12.5} lines={1} color="#C9D3D0">{z.from.toLocaleString('en-US')} to {meters(z.to)}</T>
                </View>
                {at === spotZone && <T bold size={26} color="#FF6A4A" style={{ lineHeight: 28 }}>X</T>}
                <T bold size={13} lines={1} color={beaten ? '#8FE0A8' : far ? '#F0B090' : '#E9C48C'}>{beaten ? 'Boss beaten' : far ? `Needs suit ${z.suit}` : at === reached && sea.deepest > 0 ? `Your best: ${meters(Math.floor(sea.deepest))}` : at > reached ? 'Not explored' : ''}</T>
                <Icon name="chevron" size={16} color={on ? C.ink : '#7F8D91'} />
              </Pressable>
            );
          })}
        </View>
        <View style={s.side}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 7, paddingBottom: 6 }}>
            {!open ? (
              <><T bold size={20}>{name}</T><T color={C.soft}>{OCEANS[ocean].about}</T><T bold color="#E9C48C">Beat {BOSS[OCEANS[ocean - 1].last].name} in the {OCEANS[ocean - 1].name} to sail here.</T></>
            ) : (
              <>
                <View style={s.boss}>
                  <FoeIcon id={BOSS[pick].id} size={58} dark={!won} />
                  <View style={{ flex: 1 }}><T bold size={17} lines={2}>{zone.name}</T><T size={13} bold color={won ? C.good : C.soft}>{won ? `${BOSS[pick].name} beaten` : known ? `Boss: ${BOSS[pick].name}` : 'Boss: unknown'}</T></View>
                </View>
                <T size={13.5} color={(save.tally[`cave:${pick}`] ?? 0) > 0 ? C.ink : C.soft}>Cave: {(save.tally[`cave:${pick}`] ?? 0) > 0 ? CAVES[pick].name : 'not found yet'}</T>
                {pick === OCEANS[ocean].sub && <T size={13.5} color={(save.tally[`wreck:${ocean}`] ?? 0) > 0 ? C.ink : '#8FC4CC'}>Wreck: {(save.tally[`wreck:${ocean}`] ?? 0) > 0 ? CAVES[WRECK + ocean].name : 'a submarine lies here'}</T>}
                {zone.suit > suit && <T bold size={13.5} color="#F0B090">You need the {GEAR.suit.names[zone.suit - 1]}.</T>}
                {pick === spotZone && <T bold size={13.5} color="#FF8A6A">Treasure at {meters(save.spot!.depth)}, {save.spot!.side < 0 ? 'left' : 'right'} of the rope.</T>}
                <T bold caps size={12.5} color={C.soft} style={{ marginTop: 3 }}>Start from</T>
                <View style={s.lamps}>
                  {[0, ...sea.checkpoints].map((m) => (
                    <Pressable key={m} accessibilityRole="button" accessibilityLabel={m === 0 ? 'Start at the surface' : `Start at the ${m} m lamp`} accessibilityState={{ selected: m === sea.startFrom }} onPress={() => setSave(atSea({ ...save, ocean }, { startFrom: m }))}
                      style={[s.lamp, m === sea.startFrom && { backgroundColor: '#3A2A16', borderColor: '#F2B45A' }]}><T bold size={14}>{m === 0 ? 'Surface' : meters(m)}</T></Pressable>
                  ))}
                </View>
              </>
            )}
            {save.sunk && <T bold size={13} color="#FF9A6A">Lost bag: {OCEANS[save.sunk.ocean].name}, {meters(save.sunk.depth)}, worth {bagValue(save.sunk.ids).toLocaleString('en-US')}. One dive to fetch it.</T>}
            {!save.spot && <T size={13} color={C.soft}>Torn map pieces: {save.pieces} of {MAP_PIECES}</T>}
            {save.spot && spotZone < 0 && <T bold size={13} color="#FF8A6A">Your X is in the {OCEANS[save.spot.ocean].name}.</T>}
            {stormOn(save, dayKey()) && <T bold size={13} color="#E9C48C">Storm today: loot pays double.</T>}
          </ScrollView>
          <Button kind="main" size={21} title={open ? 'Dive' : 'Locked'} disabled={!open} onPress={onDive} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 4, paddingHorizontal: 12, paddingTop: 6 },
  tab: { flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderTopLeftRadius: 4, borderTopRightRadius: 4, paddingHorizontal: 4 },
  list: { flex: 1, gap: 4, paddingLeft: 12, paddingRight: 8, paddingVertical: 8 },
  zone: { flex: 1, maxHeight: 92, minHeight: 38, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: 4, borderWidth: 1.5 },
  side: { width: 252, padding: 10, gap: 8, borderLeftWidth: 1, borderColor: C.line, backgroundColor: '#0C161C' },
  boss: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  lamps: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  lamp: { minWidth: 70, minHeight: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: 4, borderWidth: 1.5, borderColor: '#4A5D66', backgroundColor: '#1B2A31' },
});
