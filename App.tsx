import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { warmDive } from './art/ocean';
import { SUIT_SAFE_DEPTH } from './data/gear';
import type { Dive } from './game/dive';
import { collectionMark, dayKey, freshDay, pointsLeft, questsReady } from './game/quests';
import { finishDive, fromStored, NEW_SAVE, toBuy, toEquip, toSell, type Save } from './game/save';
import { Celebrate, momentsOf, Opening, type Moment } from './ui/Celebrate';
import { DiverPage } from './ui/DiverPage';
import { DiveScreen, diveRes } from './ui/DiveScreen';
import { Fps } from './ui/Fps';
import { Home } from './ui/Home';
import { Button, C, Coins, Icon, Mark, setBigText, Sheet, T, type Page } from './ui/kit';
import { LookEditor } from './ui/LookEditor';
import { MapPage } from './ui/MapPage';
import { Market } from './ui/Market';
import { Quests } from './ui/Quests';
import { Results } from './ui/Results';
import { setAudio, wakeSound } from './ui/sound';

// eslint-disable-next-line @typescript-eslint/no-require-imports
if (process.env.EXPO_PUBLIC_TEST) require('./ui/gallery'); // left out of the published game

const KEY = 'kal-dive-save';
const PAGES: Page[] = ['Diver', 'Quests', 'Home', 'Market', 'Map'];

/** The game, with the speed meter on top when it is switched on in Settings. */
function Game() {
  const [fps, setFps] = useState(false);
  return <><Pages onFps={setFps} />{fps && <Fps />}<Opening /></>;
}

function Pages({ onFps }: { onFps: (on: boolean) => void }) {
  const inset = useSafeAreaInsets();
  const [save, setSaveState] = useState<Save | null>(null);
  const [page, setPage] = useState<Page>('Home');
  const [diveNumber, setDiveNumber] = useState(0); // a new number means a fresh dive
  const [mode, setMode] = useState<'menu' | 'dive' | 'results' | 'look'>('menu');
  const [last, setLast] = useState<{ dive: Dive; before: Save } | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [loading, setLoading] = useState(false);
  const { width } = useWindowDimensions();
  const [asking, setAsking] = useState(false); // the checkpoint is deeper than the suit allows

  useEffect(() => {
    (async () => {
      const text = await AsyncStorage.getItem(KEY).catch(() => null);
      try {
        setSaveState(freshDay(text ? fromStored(JSON.parse(text)) : NEW_SAVE, dayKey()));
      } catch {
        await AsyncStorage.setItem(`${KEY}-damaged`, text ?? '').catch(() => {}); // keep the unreadable save, do not destroy it
        setSaveState(NEW_SAVE);
      }
    })();
  }, []);

  const setSave = useCallback((next: Save) => {
    const s = freshDay(next, dayKey());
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
    if (warmDive(diveRes(width))) return go();
    setLoading(true); // not all pictures are drawn yet: show that first, then do the rest
    setTimeout(go, 60);
  };
  const startDive = () => (save.startFrom > SUIT_SAFE_DEPTH[save.gear.suit] ? setAsking(true) : reallyDive());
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
        <Results dive={last.dive} before={last.before} save={save} setSave={setSave} onMarket={() => go('Market')} onAgain={startDive} onQuests={() => go('Quests')} onHome={() => go('Home')} />
        {warning}{big}{wait}
      </Animated.View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.page }}>
      <StatusBar style="light" />
      <Animated.View key={page} entering={FadeIn.duration(220)} style={{ flex: 1 }}>
        {page !== 'Home' && (
          <View style={[s.header, { paddingTop: inset.top + 12 }]}>
            <T bold caps size={26} lines={1} style={{ flexShrink: 1 }}>{page === 'Diver' && look.name ? look.name : page}</T>
            {page !== 'Map' && <View style={s.coins}><Coins n={save.coins} size={19} /></View>}
          </View>
        )}
        {page === 'Home' && <Home save={save} look={look} onEditLook={() => setMode('look')} setSave={setSave} onDive={startDive} onMarket={() => go('Market')} onReset={() => setSave(NEW_SAVE)} />}
        {page === 'Market' && <Market save={save} look={look} setSave={setSave} />}
        {page === 'Diver' && <DiverPage save={save} look={look} setSave={setSave} />}
        {page === 'Quests' && <Quests save={save} setSave={setSave} />}
        {page === 'Map' && <MapPage save={save} setSave={setSave} onDive={startDive} />}
      </Animated.View>
      <View style={[s.menu, { paddingBottom: Math.max(inset.bottom, 8) }]}>
        {PAGES.map((p) => (
          <Pressable key={p} accessibilityRole="tab" accessibilityLabel={marks[p] ? `${p}, something to do` : p} accessibilityState={{ selected: p === page }} onPress={() => { wakeSound(); setPage(p); }} style={s.menuItem}>
            <View style={[s.active, p === page && { backgroundColor: C.ink }]} />
            <View style={s.menuIcon}>
              <Icon name={p} size={28} color={p === page ? C.ink : '#7F8D91'} />
              {marks[p] && <Mark />}
            </View>
            <T bold caps size={11.5} color={p === page ? C.ink : '#98A5A7'}>{p}</T>
          </Pressable>
        ))}
      </View>
      {warning}{big}{wait}
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider><Game /></SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingBottom: 12, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
  coins: { borderWidth: 1, borderColor: C.line, backgroundColor: C.deep, borderRadius: 3, paddingHorizontal: 10, paddingVertical: 5 },
  menu: { flexDirection: 'row', backgroundColor: '#0C161C', borderTopWidth: 1, borderTopColor: C.line },
  menuItem: { flex: 1, alignItems: 'center', gap: 2, minHeight: 62 },
  active: { height: 2, width: 38, marginBottom: 7 },
  menuIcon: { width: 40, height: 30, alignItems: 'center', justifyContent: 'center' },
});
