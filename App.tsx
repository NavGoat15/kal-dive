import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { warmDive } from './art/ocean';
import { SUIT_SAFE_DEPTH } from './data/gear';
import type { Dive } from './game/dive';
import { collectionMark, dayKey, freshDay, pointsLeft, questsReady } from './game/quests';
import { finishDive, fromStored, NEW_SAVE, toBuy, toEquip, toSell, type Save } from './game/save';
import { lessonOn, maySkip, teach } from './game/tutor';
import { Celebrate, momentsOf, Opening, type Moment } from './ui/Celebrate';
import { DiverPage } from './ui/DiverPage';
import { DiveScreen, diveRes } from './ui/DiveScreen';
import { Fps } from './ui/Fps';
import { Gate, TurnPhone } from './ui/Gate';
import { Home } from './ui/Home';
import { Button, C, Glow, Glowing, Icon, Mark, setBigText, Sheet, T, type Page } from './ui/kit';
import { LookEditor } from './ui/LookEditor';
import { MapPage } from './ui/MapPage';
import { Market } from './ui/Market';
import { Quests } from './ui/Quests';
import { Results } from './ui/Results';
import { RAIL, useScreen } from './ui/screen';
import { setAudio, wakeSound } from './ui/sound';

// eslint-disable-next-line @typescript-eslint/no-require-imports
if (process.env.EXPO_PUBLIC_TEST) require('./ui/gallery'); // left out of the published game

const KEY = 'kal-dive-save';
const PAGES: Page[] = ['Diver', 'Quests', 'Home', 'Market', 'Map'];

/** The game, with the speed meter on top when it is switched on in Settings. */
function Game() {
  const [fps, setFps] = useState(false);
  return <><Pages onFps={setFps} />{fps && <Fps />}<TurnPhone /><Opening /></>;
}

function Pages({ onFps }: { onFps: (on: boolean) => void }) {
  const { height, inset } = useScreen();
  const [save, setSaveState] = useState<Save | null>(null);
  const [page, setPage] = useState<Page>('Home');
  const [diveNumber, setDiveNumber] = useState(0); // a new number means a fresh dive
  const [mode, setMode] = useState<'menu' | 'dive' | 'results' | 'look'>('menu');
  const [last, setLast] = useState<{ dive: Dive; before: Save } | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [loading, setLoading] = useState(false);
  const latest = useRef<Save>(NEW_SAVE);
  const [place, setPlace] = useState(''); // where in the Market the player is
  const [tip, setTip] = useState(0); // which of the last tips of the tutorial
  const [asking, setAsking] = useState(false); // the checkpoint is deeper than the suit allows

  useEffect(() => {
    (async () => {
      const text = await AsyncStorage.getItem(KEY).catch(() => null);
      try {
        setSaveState((latest.current = freshDay(text ? fromStored(JSON.parse(text)) : NEW_SAVE, dayKey())));
      } catch {
        await AsyncStorage.setItem(`${KEY}-damaged`, text ?? '').catch(() => {}); // keep the unreadable save, do not destroy it
        setSaveState(NEW_SAVE);
      }
    })();
  }, []);

  const setSave = useCallback((next: Save) => {
    const s = (latest.current = teach(latest.current, freshDay(next, dayKey())));
    setSaveState(s);
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch((e) => console.warn('Could not save the game', e));
  }, []);

  // Phone back button: go to Home first, and only leave the app from there
  useEffect(() => {
    if (mode === 'dive') return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (mode === 'menu' && page === 'Home') return false;
      setMode('menu');
      setPage('Home');
      return true;
    });
    return () => back.remove();
  }, [mode, page]);

  const sound = save?.sound ?? true, music = save?.music ?? true;
  useEffect(() => setAudio(sound, music), [sound, music]);
  setBigText(!!save?.bigText);

  const showFps = !!save?.showFps;
  useEffect(() => onFps(showFps), [onFps, showFps]);

  if (!save) return <View style={{ flex: 1, backgroundColor: C.page }} />;

  const { look } = save;
  if (!look || mode === 'look') {
    return (
      <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1 }}>
        <StatusBar style="light" />
        <LookEditor look={look} gear={save.gear} onDone={(l) => { setSave({ ...save, look: l }); setMode('menu'); }} onCancel={look ? () => setMode('menu') : undefined} />
      </Animated.View>
    );
  }
  const marks: Record<Page, boolean> = { Diver: toEquip(save) || pointsLeft(save) > 0 || collectionMark(save), Quests: questsReady(save), Home: false, Market: toSell(save) || toBuy(save), Map: false };

  const reallyDive = () => {
    const go = () => { setLoading(false); setDiveNumber((n) => n + 1); setMode('dive'); };
    wakeSound();
    setAsking(false);
    if (warmDive(diveRes(height))) return go();
    setLoading(true); // not all pictures are drawn yet: show that first, then do the rest
    setTimeout(go, 60);
  };
  const startDive = () => (save.tutor !== 'dive' && save.startFrom > SUIT_SAFE_DEPTH[save.gear.suit] ? setAsking(true) : reallyDive());
  const warning = asking && (
    <Sheet title="Too deep for your suit" onClose={() => setAsking(false)}>
      <T style={{ textAlign: 'center' }}>You start at {save.startFrom} m, but the suit you are wearing is only safe down to {SUIT_SAFE_DEPTH[save.gear.suit]} m. The pressure will hurt you right away.</T>
      <Button title="Dive from the surface" onPress={() => { setSave({ ...save, startFrom: 0 }); reallyDive(); }} />
      <Button kind="danger" title="Dive there anyway" onPress={reallyDive} />
      <Button title="Go back" onPress={() => setAsking(false)} />
    </Sheet>
  );
  const wait = loading && <View style={[StyleSheet.absoluteFill, { zIndex: 60, backgroundColor: '#050B0F', alignItems: 'center', justifyContent: 'center', gap: 14 }]}><Icon name="Home" size={64} color="#B5532A" /><T bold caps size={22}>Going down</T></View>;
  // The story is over: show its last page once
  const ending = !save.ended && save.claimed.includes('s5-4');
  const show: Moment[] = ending ? [...moments, { kind: 'end', n: 0 }] : moments;
  const big = show.length > 0 && mode !== 'dive' && <Celebrate moments={show} onDone={() => { setMoments([]); if (ending) setSave({ ...save, ended: true }); }} />;
  const go = (p: Page) => { setPage(p); setMode('menu'); };
  const lesson = lessonOn(save, mode === 'results' ? 'Results' : page, tip, place);
  const next = () => { if (save.tutor === 'end' && page === 'Home' && tip < 1) return setTip(tip + 1); setTip(0); setSave({ ...save, tutor: save.tutor === 'buy' ? 'end' : 'done' }); };
  const coach = lesson && (
    <View id="coach" style={[s.coach, { paddingTop: inset.top + 6, paddingLeft: inset.left + 16, paddingRight: mode === 'results' ? inset.right + 12 : 12 }]}>
      {!big && !loading && <Gate />}
      <T bold size={16} style={{ flex: 1 }}>{lesson.text}</T>
      {lesson.ok ? <Button kind="main" title={lesson.ok} glow="ok" size={14} style={s.coachButton} onPress={next} /> : maySkip(save) && <Button title="Skip" size={13} style={s.coachButton} onPress={() => setSave({ ...save, tutor: 'done' })} />}
    </View>
  );

  if (mode === 'dive') {
    return (
      <Animated.View key={diveNumber} entering={FadeIn.duration(350)} style={{ flex: 1 }}>
        <StatusBar style="light" />
        <DiveScreen save={save} look={look} setSave={setSave} onEnd={(d) => { const after = finishDive(save, d); setSave(after); setLast({ dive: d, before: save }); setMoments(momentsOf(save, after)); setMode('results'); }} />
      </Animated.View>
    );
  }
  if (mode === 'results' && last) {
    return (
      <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1 }}>
        <StatusBar style="light" />
        <Glowing.Provider value={lesson?.glow ?? []}>
        {coach}
        <Results dive={last.dive} before={last.before} save={save} setSave={setSave} onMarket={() => go('Market')} onAgain={startDive} onQuests={() => go('Quests')} onHome={() => go('Home')} />
        </Glowing.Provider>
        {warning}{big}{wait}
      </Animated.View>
    );
  }

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: C.page }}>
      <Glowing.Provider value={lesson?.glow ?? []}>
      <StatusBar style="light" />
      <View style={{ flex: 1 }}>
      {coach}
      <Animated.View key={page} entering={FadeIn.duration(220)} style={{ flex: 1, paddingLeft: page === 'Home' ? 0 : inset.left, paddingTop: page === 'Home' || lesson ? 0 : inset.top }}>
        {page === 'Home' && <Home save={save} look={look} onEditLook={() => setMode('look')} setSave={setSave} onDive={startDive} onMarket={() => go('Market')} onReset={() => setSave(NEW_SAVE)} />}
        {page === 'Market' && <Market save={save} look={look} setSave={setSave} onPlace={setPlace} />}
        {page === 'Diver' && <DiverPage save={save} look={look} setSave={setSave} />}
        {page === 'Quests' && <Quests save={save} setSave={setSave} />}
        {page === 'Map' && <MapPage save={save} setSave={setSave} onDive={startDive} />}
      </Animated.View>
      </View>
      <View style={[s.menu, { width: RAIL + inset.right, paddingRight: inset.right, paddingTop: inset.top, paddingBottom: inset.bottom }]}>
        {PAGES.map((p) => (
          <Pressable key={p} accessibilityRole="tab" accessibilityLabel={marks[p] ? `${p}, something to do` : p} accessibilityState={{ selected: p === page }} onPress={() => { wakeSound(); setPage(p); }} style={s.menuItem}>
            <View style={[s.active, p === page && { backgroundColor: C.ink }]} />
            <View style={s.menuIcon}>
              <Icon name={p} size={26} color={p === page ? C.ink : '#7F8D91'} />
              {marks[p] && <Mark />}
            </View>
            <T bold caps size={11.5} color={p === page ? C.ink : '#98A5A7'}>{p}</T>
            <Glow name={p} />
          </Pressable>
        ))}
      </View>
      </Glowing.Provider>
      {warning}{big}{wait}
    </View>
  );
}

export default function App() {
  return <View style={{ flex: 1 }}><Game /></View>;
}

const s = StyleSheet.create({
  coach: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingBottom: 6, backgroundColor: '#3A2A16', borderBottomWidth: 1, borderBottomColor: '#C9822F' },
  coachButton: { minHeight: 38, paddingVertical: 4 },
  menu: { backgroundColor: '#0C161C', borderLeftWidth: 1, borderLeftColor: C.line },
  menuItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1 },
  active: { position: 'absolute', right: 0, top: 8, bottom: 8, width: 3 },
  menuIcon: { width: 40, height: 28, alignItems: 'center', justifyContent: 'center' },
});
