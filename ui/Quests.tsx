// Story, side quests, daily missions, medals and the depth list.
import { useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ACHIEVEMENTS, MEDALS, PEOPLE, type Quest } from '../data/quests';
import { depthList } from '../data/rivals';
import { ZONES } from '../data/zones';
import { bonusReady, claim, claimBonus, claimDaily, claimMedal, dailyCoins, dailyList, isDone, medalCoins, medalGot, medalOf, progress, questXp, sideNow, storyNow } from '../game/quests';
import type { Save } from '../game/save';
import { Avatar, Button, C, Card, Coins, FULL, HALF, Meter, T, Tabs, TWO } from './kit';
import { sfx } from './sound';

const MEDAL_COLOR = ['#4A5D66', '#A8704A', '#A9B6B8', '#D0A04A'];

export function Quests({ save, setSave }: { save: Save; setSave: (s: Save) => void }) {
  const [tab, setTab] = useState<'Quests' | 'Daily' | 'Medals' | 'Ranks'>('Quests');
  const take = (next: Save) => { if (next !== save) { sfx('win'); setSave(next); } };
  const story = storyNow(save), side = sideNow(save), daily = dailyList(save);
  const marks = {
    Quests: (!!story && isDone(save, story)) || side.some((q) => isDone(save, q)),
    Daily: daily.some((m) => !m.got && m.have >= m.need) || bonusReady(save), Medals: ACHIEVEMENTS.some((a) => medalOf(save, a) > medalGot(save, a)),
  };
  const bar = (have: number, need: number) => (need > 1 ? <View style={{ gap: 3 }}><Meter part={have / need} /><T size={13} color={C.soft}>{Math.min(have, need).toLocaleString('en-US')} of {need.toLocaleString('en-US')}</T></View> : null);
  const card = (q: Quest, main: boolean) => {
    const who = PEOPLE[q.who], done = isDone(save, q);
    return (
      <Card key={q.id} style={[{ gap: 8 }, main ? FULL : HALF, main && { borderColor: '#8A6B36' }, done && { borderColor: C.main }]}>
        <View style={s.head}>
          <View style={s.face}><Avatar look={who.look} size={main ? 64 : 48} /></View>
          <View style={{ flex: 1 }}><T bold size={main ? 20 : 17}>{q.title}</T><T size={13} color={C.soft}>{who.name}, {who.job.toLowerCase()}</T></View>
        </View>
        <T color="#BFC4BA">{q.text}</T>
        <View style={s.goal}><T bold color="#E9C48C" style={{ flex: 1 }}>{q.goal}</T><Coins n={q.coins} size={15} /><T bold size={13} color={C.soft}>+{questXp(q.zone)} XP</T></View>
        {!done && bar(progress(save, q.key), q.need)}
        {done && <Button kind="main" title="Take the reward" glow={main ? 'reward' : undefined} onPress={() => take(claim(save, q))} />}
      </Card>
    );
  };
  return (
    <View style={{ flex: 1 }}>
      <Tabs names={['Quests', 'Daily', 'Medals', 'Ranks'] as const} now={tab} coins={save.coins} marks={marks} onPick={setTab} />
      <ScrollView key={tab} contentContainerStyle={TWO}>
        {tab === 'Quests' && (
          <>
            <T bold caps size={14} color={C.soft} style={FULL}>{story ? `Story: ${ZONES[story.zone].name}` : 'Story'}</T>
            {story ? card(story, true) : <Card style={FULL}><T style={{ textAlign: 'center' }}>The four mouths are closed, and nobody has to feed them again. The story is over, but every ocean is still yours.</T></Card>}
            {side.length > 0 && <T bold caps size={14} color={C.soft} style={FULL}>Side quests</T>}
            {[...side].sort((a, b) => Number(isDone(save, b)) - Number(isDone(save, a)) || b.zone - a.zone).map((q) => card(q, false))}
          </>
        )}
        {tab === 'Daily' && (
          <>
            <T color={C.soft} style={FULL}>Three new missions every day. Missing a day costs nothing.</T>
            {daily.map((m) => (
              <Card key={m.id} style={{ ...HALF, gap: 8, opacity: m.got ? 0.55 : 1 }}>
                <View style={s.goal}><T bold size={17} style={{ flex: 1 }}>{m.goal}</T>{m.got ? <T bold color={C.good}>Done</T> : <Coins n={dailyCoins(save)} size={16} />}</View>
                {!m.got && m.have < m.need && <View style={{ gap: 3 }}><Meter part={m.have / m.need} /><T size={13} color={C.soft}>{m.have} of {m.need}</T></View>}
                {!m.got && m.have >= m.need && <Button kind="main" title="Take the reward" onPress={() => take(claimDaily(save, m.id))} />}
              </Card>
            ))}
            <Card style={[{ gap: 8 }, HALF, bonusReady(save) && { borderColor: C.main }]}>
              <View style={s.goal}><T bold size={17} style={{ flex: 1 }}>Bonus for all three</T><Coins n={dailyCoins(save) * 2} size={16} /></View>
              <T color={C.soft}>And one free medkit</T>
              {bonusReady(save) ? <Button kind="main" title="Take the bonus" onPress={() => take(claimBonus(save))} /> : save.daily?.got.includes('bonus') ? <T bold color={C.good}>Done. Come back tomorrow.</T> : null}
            </Card>
          </>
        )}
        {tab === 'Ranks' && <Ranks save={save} />}
        {tab === 'Medals' && ACHIEVEMENTS.map((a) => {
          const got = medalGot(save, a), next = Math.min(got, 2), have = progress(save, a.key), ready = medalOf(save, a) > got;
          return (
            <Card key={a.id} style={[{ gap: 8 }, HALF]}>
              <View style={s.head}>
                <View style={[s.medal, { backgroundColor: MEDAL_COLOR[got] }]}><T bold size={20} color={C.page}>{got || ' '}</T></View>
                <View style={{ flex: 1 }}><T bold size={17}>{a.name}</T><T size={13.5} color={C.soft}>{a.goal}</T></View>
                {got < 3 ? <View style={{ alignItems: 'flex-end' }}><T bold size={13} color={MEDAL_COLOR[got + 1]}>{MEDALS[got]}</T><Coins n={medalCoins(got + 1)} size={15} /></View> : <T bold color={C.good}>Complete</T>}
              </View>
              {got < 3 && !ready && bar(have, a.needs[next])}
              {ready && <Button kind="main" title={`Take the ${MEDALS[got].toLowerCase()} medal`} onPress={() => take(claimMedal(save, a.id))} />}
            </Card>
          );
        })}
      </ScrollView>
    </View>
  );
}

/** Everybody's deepest dive. */
function Ranks({ save }: { save: Save }) {
  const list = depthList(save.look?.name ?? '', save.deepest), mine = list.findIndex((p) => p.you), ahead = list[mine - 1];
  const row = useRef<ComponentRef<typeof View>>(null);
  const meters = (m: number) => `${m > 0 && m < 100 && m % 1 ? m.toFixed(1) : Math.floor(m).toLocaleString('en-US')} m`;
  return (
    <>
      <Card style={[s.head, FULL, { borderColor: '#8A6B36' }]}>
        {save.look && <View style={s.face}><Avatar look={save.look} size={56} /></View>}
        <View style={{ flex: 1 }}>
          <T bold size={20}>You are number {mine + 1} of {list.length}</T>
          <T color="#E9C48C">{ahead ? `Dive to ${Math.floor(ahead.meters) + 1} m to pass ${ahead.name}` : 'Nobody has ever been deeper than you'}</T>
        </View>
        <Button title="Show me" size={13} onPress={() => (row.current as unknown as Element).scrollIntoView({ block: 'center', behavior: 'smooth' })} />
      </Card>
      <T bold caps size={14} color={C.soft} style={FULL}>Deepest divers of the harbor</T>
      <Card style={[FULL, { padding: 0, overflow: 'hidden' }]}>
        {list.map((p, i) => (
          <View key={p.name + i} ref={p.you ? row : undefined} style={[s.rank, i > 0 && { borderTopWidth: 1, borderTopColor: C.line }, p.you && { backgroundColor: '#3A2A16' }]}>
            <T bold size={17} color={i < 3 ? MEDAL_COLOR[3 - i] : C.soft} style={{ width: 34 }}>{i + 1}</T>
            <T bold size={16} lines={1} style={{ flex: 1 }}>{p.name}{p.you && p.name !== 'You' ? ' (you)' : ''}</T>
            <T bold size={16} color={p.you ? '#E9C48C' : C.ink}>{meters(p.meters)}</T>
          </View>
        ))}
      </Card>
    </>
  );
}

const s = StyleSheet.create({
  rank: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 38, paddingHorizontal: 14 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  face: { borderWidth: 1, borderColor: '#6E7B80', borderRadius: 4 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  medal: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: '#0A1218', alignItems: 'center', justifyContent: 'center' },
});
