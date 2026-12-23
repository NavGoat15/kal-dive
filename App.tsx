import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Dive } from './game/dive';
import { finishDive, fromStored, NEW_SAVE, toBuy, toEquip, toSell, type Save } from './game/save';
import { DiverPage } from './ui/DiverPage';
import { DiveScreen } from './ui/DiveScreen';
import { Fps } from './ui/Fps';
import { Home } from './ui/Home';
import { C, Coins, Mark, PAGE, T, TabIcon, type Page } from './ui/kit';
import { LookEditor } from './ui/LookEditor';
import { Market } from './ui/Market';
import { Results } from './ui/Results';

const KEY = 'kal-dive-save';
const PAGES: Page[] = ['Diver', 'Quests', 'Home', 'Market', 'Map'];

/** The game, with the speed meter on top when it is switched on in Settings. */
function Game() {
  const [fps, setFps] = useState(false);
  return <><Pages onFps={setFps} />{fps && <Fps />}</>;
}

function Pages({ onFps }: { onFps: (on: boolean) => void }) {
  const inset = useSafeAreaInsets();
  const [save, setSaveState] = useState<Save | null>(null);
  const [page, setPage] = useState<Page>('Home');
  const [diveNumber, setDiveNumber] = useState(0); // a new number means a fresh dive
  const [mode, setMode] = useState<'menu' | 'dive' | 'results' | 'look'>('menu');
  const [last, setLast] = useState<Dive | null>(null);

  useEffect(() => {
    (async () => {
      const text = await AsyncStorage.getItem(KEY).catch(() => null);
      try {
        setSaveState(text ? fromStored(JSON.parse(text)) : NEW_SAVE);
      } catch {
        await AsyncStorage.setItem(`${KEY}-damaged`, text ?? '').catch(() => {}); // keep the unreadable save, do not destroy it
        setSaveState(NEW_SAVE);
      }
    })();
  }, []);

  const setSave = useCallback((s: Save) => {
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

  const showFps = !!save?.showFps;
  useEffect(() => onFps(showFps), [onFps, showFps]);

  if (!save) return <View style={{ flex: 1, backgroundColor: C.page }} />;

  const { look } = save;
  if (!look || mode === 'look') {
    return (
      <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <LookEditor look={look} gear={save.gear} onDone={(l) => { setSave({ ...save, look: l }); setMode('menu'); }} onCancel={look ? () => setMode('menu') : undefined} />
      </Animated.View>
    );
  }
  // Quests and Map get their marks when those pages are built (stages 3 and 4)
  const marks: Record<Page, boolean> = { Diver: toEquip(save), Quests: false, Home: false, Market: toSell(save) || toBuy(save), Map: false };

  const startDive = () => { setDiveNumber((n) => n + 1); setMode('dive'); };
  const go = (p: Page) => { setPage(p); setMode('menu'); };

  if (mode === 'dive') {
    return (
      <Animated.View key={diveNumber} entering={FadeIn.duration(350)} style={{ flex: 1 }}>
        <StatusBar style="light" />
        <DiveScreen save={save} look={look} setSave={setSave} onEnd={(d) => { setSave(finishDive(save, d)); setLast(d); setMode('results'); }} />
      </Animated.View>
    );
  }
  if (mode === 'results' && last) {
    return (
      <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <Results dive={last} save={save} setSave={setSave} onMarket={() => go('Market')} onAgain={startDive} onHome={() => go('Home')} />
      </Animated.View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: PAGE[page].pale }}>
      <StatusBar style={page === 'Home' ? 'dark' : 'light'} />
      <Animated.View key={page} entering={FadeIn.duration(220)} style={{ flex: 1 }}>
        {page !== 'Home' && (
          <View style={[s.header, { paddingTop: inset.top + 14, backgroundColor: PAGE[page].strong }]}>
            <T bold size={28} color="#FFFFFF" lines={1} style={{ flexShrink: 1 }}>{page === 'Diver' && look.name ? look.name : page}</T>
            {page !== 'Map' && <View style={s.coins}><Coins n={save.coins} size={19} /></View>}
          </View>
        )}
        {page === 'Home' && <Home save={save} look={look} onEditLook={() => setMode('look')} setSave={setSave} onDive={startDive} onReset={() => setSave(NEW_SAVE)} />}
        {page === 'Market' && <Market save={save} setSave={setSave} />}
        {page === 'Diver' && <DiverPage save={save} look={look} setSave={setSave} />}
        {(page === 'Map' || page === 'Quests') && (
          <View style={s.soon}>
            <TabIcon page={page} size={110} />
            <T bold size={22}>Coming soon</T>
          </View>
        )}
      </Animated.View>
      <View style={[s.menu, { paddingBottom: Math.max(inset.bottom, 8) }]}>
        {PAGES.map((p) => (
          <Pressable key={p} accessibilityRole="tab" accessibilityLabel={marks[p] ? `${p}, something to do` : p} accessibilityState={{ selected: p === page }} onPress={() => setPage(p)} style={s.menuItem}>
            <View style={[s.menuIcon, { backgroundColor: p === page ? PAGE[p].strong : PAGE[p].pale }]}>
              <TabIcon page={p} />
              {marks[p] && <Mark />}
            </View>
            <T bold size={12} color={PAGE[p].strong}>{p}</T>
          </Pressable>
        ))}
      </View>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 16, borderBottomLeftRadius: 26, borderBottomRightRadius: 26 },
  coins: { backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 6 },
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingBottom: 60 },
  menu: { flexDirection: 'row', backgroundColor: '#FFFFFF', paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line },
  menuItem: { flex: 1, alignItems: 'center', gap: 3, minHeight: 60 },
  menuIcon: { width: 56, height: 42, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
