import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Dive } from './game/dive';
import { finishDive, fromStored, NEW_SAVE, type Save } from './game/save';
import { DiverPage } from './ui/DiverPage';
import { DiveScreen } from './ui/DiveScreen';
import { Home } from './ui/Home';
import { C, Coins, Icon, T } from './ui/kit';
import { Market } from './ui/Market';
import { Results } from './ui/Results';

const KEY = 'kal-dive-save';
const PAGES = ['Home', 'Map', 'Market', 'Quests', 'Diver'] as const;
type Page = (typeof PAGES)[number];
const ICONS = { Home: 'home', Map: 'map', Market: 'market', Quests: 'quests', Diver: 'diver' } as const;

function Game() {
  const inset = useSafeAreaInsets();
  const [save, setSaveState] = useState<Save | null>(null);
  const [page, setPage] = useState<Page>('Home');
  const [diveNumber, setDiveNumber] = useState(0); // a new number means a fresh dive
  const [mode, setMode] = useState<'menu' | 'dive' | 'results'>('menu');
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

  if (!save) return <View style={{ flex: 1, backgroundColor: C.page }} />;

  const startDive = () => { setDiveNumber((n) => n + 1); setMode('dive'); };
  const go = (p: Page) => { setPage(p); setMode('menu'); };

  if (mode === 'dive') {
    return (
      <Animated.View key={diveNumber} entering={FadeIn.duration(350)} style={{ flex: 1 }}>
        <StatusBar style="light" />
        <DiveScreen save={save} setSave={setSave} onEnd={(d) => { setSave(finishDive(save, d)); setLast(d); setMode('results'); }} />
      </Animated.View>
    );
  }
  if (mode === 'results' && last) {
    return (
      <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1 }}>
        <StatusBar style="dark" />
        <Results dive={last} onMarket={() => go('Market')} onAgain={startDive} onHome={() => go('Home')} />
      </Animated.View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.page }}>
      <StatusBar style="dark" />
      <Animated.View key={page} entering={FadeIn.duration(220)} style={{ flex: 1 }}>
        {page !== 'Home' && (
          <View style={[s.header, { paddingTop: inset.top + 14 }]}>
            <T bold size={28}>{page}</T>
            {page !== 'Map' && <Coins n={save.coins} size={20} />}
          </View>
        )}
        {page === 'Home' && <Home save={save} setSave={setSave} onDive={startDive} onReset={() => setSave(NEW_SAVE)} />}
        {page === 'Market' && <Market save={save} setSave={setSave} />}
        {page === 'Diver' && <DiverPage save={save} />}
        {(page === 'Map' || page === 'Quests') && (
          <View style={s.soon}>
            <Icon name={ICONS[page]} size={88} color={C.main} />
            <T bold size={22}>Coming soon</T>
          </View>
        )}
      </Animated.View>
      <View style={[s.menu, { paddingBottom: Math.max(inset.bottom, 8) }]}>
        {PAGES.map((p) => (
          <Pressable key={p} accessibilityRole="tab" accessibilityState={{ selected: p === page }} onPress={() => setPage(p)} style={s.menuItem}>
            <View style={[s.menuIcon, p === page && { backgroundColor: '#D5F0F4' }]}><Icon name={ICONS[p]} size={25} color={p === page ? C.mainDark : C.soft} /></View>
            <T bold size={11} color={p === page ? C.mainDark : C.soft}>{p}</T>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 14 },
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingBottom: 60 },
  menu: { flexDirection: 'row', backgroundColor: '#FFFFFF', paddingTop: 8, borderTopWidth: 1, borderTopColor: C.line },
  menuItem: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52 },
  menuIcon: { paddingHorizontal: 14, paddingVertical: 4, borderRadius: 16 },
});
