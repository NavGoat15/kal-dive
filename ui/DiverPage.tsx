import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { drawDiver, SOLE } from '../art/diver';
import { standPose } from '../art/swim';
import { GEAR, itemOf, JOB, RARITY, SLOTS, STATS, statsOf, statText, wear, wornPiece, type Slot, type Stat } from '../data/gear';
import type { Look } from '../data/looks';
import { FOES } from '../data/foes';
import { LOOT_RARITY } from '../data/loot';
import { SKILL_MAX, SKILLS, type Skill } from '../data/quests';
import { SUPPLIES, type Supply } from '../data/supplies';
import { ZONES } from '../data/zones';
import { claimCollection, collectionCoins, collectionMark, collectionReady, learn, levelOf, pointsLeft, tintsOpen, zoneFound, zoneLoot } from '../game/quests';
import { equip, hasFresh, oceanOpen, seen, toEquip, type Save } from '../game/save';
import { Animated2D, Button, C, Card, Coins, FoeIcon, GearIcon, HALF, ItemIcon, Mark, Meter, Sheet, sharpness, SupplyIcon, T, Tabs, TWO, useDiver } from './kit';
import { useScreen } from './screen';
import { sfx } from './sound';
import { Compare } from './Shop';

type Props = { save: Save; look: Look; setSave: (s: Save) => void };
export function DiverPage(props: Props) {
  const { save } = props;
  const [tab, setTab] = useState<'Gear' | 'Skills' | 'Finds'>('Gear');
  return (
    <View style={{ flex: 1 }}>
      <Tabs names={['Gear', 'Skills', 'Finds'] as const} now={tab} coins={save.coins} marks={{ Gear: toEquip(save), Skills: pointsLeft(save) > 0, Finds: collectionMark(save) }} onPick={setTab} />
      {tab === 'Gear' ? <Gear {...props} /> : tab === 'Skills' ? <SkillList {...props} /> : <Finds {...props} />}
    </View>
  );
}

function SkillList({ save, setSave }: Props) {
  const { level, have, need } = levelOf(save.xp), points = pointsLeft(save);
  return (
    <ScrollView contentContainerStyle={TWO}>
      <Card style={{ width: '100%', gap: 7 }}>
        <View style={s.line}><T bold size={22}>Diver level {level}</T><T bold color={points > 0 ? C.gold : C.soft}>{points === 1 ? '1 point to spend' : `${points} points to spend`}</T></View>
        <Meter part={have / need} color="#5E9AA6" />
        <T size={13.5} color={C.soft}>{have.toLocaleString('en-US')} of {need.toLocaleString('en-US')} XP. Every level gives 3 health and one skill point.</T>
      </Card>
      {(Object.keys(SKILLS) as Skill[]).map((k) => {
        const n = save.skills[k] ?? 0;
        return (
          <Card key={k} style={{ ...HALF, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 5 }}>
              <T bold size={17}>{SKILLS[k].name}</T><T size={14} color={C.good}>{SKILLS[k].does} for each point</T>
              <View accessibilityLabel={`${n} of ${SKILL_MAX}`} style={{ flexDirection: 'row', gap: 3 }}>{Array.from({ length: SKILL_MAX }, (_, i) => <View key={i} style={{ flex: 1, height: 7, backgroundColor: i < n ? C.gold : '#04080B', borderWidth: 1, borderColor: '#4A5D66' }} />)}</View>
            </View>
            <Button title="+1" kind={points > 0 && n < SKILL_MAX ? 'main' : 'quiet'} disabled={points < 1 || n >= SKILL_MAX} onPress={() => { sfx('coin'); setSave(learn(save, k)); }} />
          </Card>
        );
      })}
    </ScrollView>
  );
}

/** The collection book: all loot and creatures by depth. */
function Finds({ save, setSave }: Props) {
  return (
    <ScrollView contentContainerStyle={TWO}>
      {ZONES.map((z, i) => {
        const items = zoneLoot(i), n = zoneFound(save, i);
        if (!oceanOpen(save, z.ocean)) return null;
        return (
          <Card key={z.name} style={[{ gap: 9 }, HALF, collectionReady(save, i) && { borderColor: C.main }]}>
            <View style={s.line}><T bold size={17}>{z.name}</T><T bold color={n === items.length ? C.good : C.soft}>{n} of {items.length}</T></View>
            <View style={s.grid}>
              {items.map((l) => { const got = save.found.includes(l.id); return <View key={l.id} accessibilityLabel={got ? l.name : 'Not found yet'} style={[s.find, { borderColor: got ? LOOT_RARITY[l.rarity].color : C.line }]}>{got ? <ItemIcon id={l.id} size={42} /> : <T bold size={20} color="#4A5D66">?</T>}</View>; })}
            </View>
            <View style={s.grid}>{FOES.filter((f) => f.zone === i).map((f) => { const won = (save.tally[`kill:${f.id}`] ?? 0) > 0; return <View key={f.id} accessibilityLabel={won ? f.name : 'Unknown creature'} style={s.find}><FoeIcon id={f.id} size={44} dark={!won} /></View>; })}</View>
            {collectionReady(save, i) ? <Button kind="main" title={`Take ${collectionCoins(i).toLocaleString('en-US')} coins`} onPress={() => { sfx('win'); setSave(claimCollection(save, i)); }} />
              : !save.claimed.includes(`c${i}`) && <View style={s.line}><T size={13.5} color={C.soft}>Find all of them</T><Coins n={collectionCoins(i)} size={14} /></View>}
          </Card>
        );
      })}
    </ScrollView>
  );
}

const TINT_COLOR = ['#5A7480', '#4F7A62', '#8E4A48', '#3E6A96', '#8E8258', '#6E4E92', '#2A3034'];
function Gear({ save, look, setSave }: Props) {
  const { width, height, inset } = useScreen();
  const [open, setOpen] = useState<Slot | null>(null);
  const time = useRef(0);
  const tall = height - inset.bottom - 78 - (save.tutor === 'done' ? 0 : 52); // under the tabs
  const box = Math.max(44, Math.min(58, (tall - 24) / 5)), mid = Math.round(Math.min(190, width * 0.21));
  const k = Math.min(mid / 128, tall / 212);
  const sharp = sharpness(3);
  const diver = useDiver(save.gear, look, k * sharp);
  const column = (slots: readonly Slot[]) => (
    <View style={{ gap: 6 }}>
      {slots.map((slot) => {
        const lv = save.gear[slot];
        return (
          <Pressable key={slot} accessibilityRole="button" accessibilityLabel={GEAR[slot].label} onPress={() => { setOpen(slot); if (hasFresh(save, slot)) setSave(seen(save, slot)); }} style={[s.slot, { width: box, height: box, borderColor: RARITY[lv].color }]}>
            {lv > 0 ? <GearIcon {...wornPiece(save.gear, slot)} size={Math.round(box - 8)} /> : <T size={10.5} lines={1} color={C.soft}>{GEAR[slot].label}</T>}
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
    <View style={{ flex: 1, flexDirection: 'row' }}>
      <View style={s.stage}>
        {column(SLOTS.slice(0, 5))}
        <Animated2D width={mid} height={tall} sharp={sharp} draw={(ctx, dt) => {
          const t = (time.current += dt);
          ctx.translate(mid / 2 - 14, tall / 2 - (SOLE - 101) * k);
          ctx.scale(k, k);
          drawDiver(ctx, diver, standPose(t));
        }} />
        {column(SLOTS.slice(5))}
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingRight: 16, paddingTop: 12, paddingBottom: 24, gap: 12 }}>
      {look.name !== '' && <T bold caps size={22} lines={1}>{look.name}</T>}
      <Card style={{ gap: 8 }}>
        <T bold caps size={17}>Take along</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {(Object.keys(SUPPLIES) as Supply[]).map((id) => {
            const n = save.supplies[id] ?? 0, on = save.kit === id && n > 0;
            return (
              <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${SUPPLIES[id].name}, ${n}`} accessibilityState={{ selected: on }} disabled={n < 1} onPress={() => setSave({ ...save, kit: on ? null : id })} style={[s.slot, { width: 58, height: 58, opacity: n > 0 ? 1 : 0.4, borderColor: on ? C.main : C.line, borderWidth: on ? 2.5 : 1.5 }]}>
                <SupplyIcon id={id} size={42} /><T bold size={12} style={{ position: 'absolute', right: 4, bottom: 0 }}>{n}</T>
              </Pressable>
            );
          })}
        </View>
        <T size={13.5} color={C.soft}>{save.kit && save.supplies[save.kit] ? `${SUPPLIES[save.kit].name}: ${SUPPLIES[save.kit].does.toLowerCase()}` : 'Supplies are sold in the Market.'}</T>
      </Card>
      {tintsOpen(save).length > 0 && (
        <Card style={{ gap: 8 }}>
          <T bold caps size={17}>Suit color</T>
          <View style={{ flexDirection: 'row', gap: 9 }}>
            {[0, ...tintsOpen(save)].map((n) => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Suit color ${n}`} onPress={() => setSave({ ...save, look: { ...look, tint: n } })} style={{ width: 42, height: 42, borderRadius: 4, backgroundColor: TINT_COLOR[n], borderWidth: 2.5, borderColor: (look.tint ?? 0) === n ? C.ink : '#0A1218' }} />)}
          </View>
          <T size={13.5} color={C.soft}>Finish all side quests of a depth to earn its color.</T>
        </Card>
      )}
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
      </ScrollView>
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
          <View style={{ gap: 10 }}>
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
          </View>
          <Button title="Close" onPress={() => setOpen(null)} />
        </Sheet>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  stage: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 16, paddingTop: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  find: { width: 52, height: 52, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: '#1B2A31', alignItems: 'center', justifyContent: 'center' },
  slot: { width: 64, height: 64, borderRadius: 4, borderWidth: 1.5, backgroundColor: '#2A3C43', alignItems: 'center', justifyContent: 'center' },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16, paddingVertical: 5 },
});
