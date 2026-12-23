import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, View } from 'react-native';
import type { Save } from '../game/save';
import { Button, C, Sheet, T } from './kit';

type Choice = 'sound' | 'music' | 'vibration' | 'lefty' | 'bigText' | 'showFps';
const ROWS: [Choice, string][] = [['sound', 'Sounds'], ['music', 'Music'], ['vibration', 'Vibration'], ['lefty', 'Left-handed'], ['bigText', 'Bigger text'], ['showFps', 'Show FPS']];
const HELP: [string, string][] = [
  ['Swim', 'Hold and drag anywhere on the screen.'],
  ['Air', 'It runs out under water. At the surface it fills up again. With no air left you lose health.'],
  ['Loot', 'Swim into glowing things. Your bag only holds so much. Sell it all in the Market.'],
  ['Going home', 'End the dive at the surface or at a lamp you have lit. If your health runs out you are rescued, but lose half of the bag.'],
  ['Fighting', 'Press the round button. It hits the nearest creature. A red ring means it is about to attack: swim aside, then hit back.'],
  ['Depth', 'Your suit decides how deep is safe. Deeper than that, the pressure hurts you.'],
  ['Caves', 'Wait at a dark opening to go in. The best loot is at the end. Bubbles under the ceiling fill your air once.'],
];

export function Settings({ save, setSave, onReset, onClose }: { save: Save; setSave: (s: Save) => void; onReset?: () => void; onClose: () => void }) {
  const [asked, setAsked] = useState(0);
  const [help, setHelp] = useState(false);
  if (help) {
    return (
      <Sheet title="How to play" onClose={() => setHelp(false)}>
        <ScrollView style={{ maxHeight: 430 }} contentContainerStyle={{ gap: 10 }}>
          {HELP.map(([title, text]) => <View key={title}><T bold size={17} color="#E9C48C">{title}</T><T>{text}</T></View>)}
        </ScrollView>
        <Button title="Back" onPress={() => setHelp(false)} />
      </Sheet>
    );
  }
  return (
    <Sheet title="Settings" onClose={onClose}>
      {asked === 0 && ROWS.map(([key, label]) => (
        <View key={key} style={s.row}>
          <T bold size={17}>{label}</T>
          <Switch accessibilityLabel={label} value={save[key]} onValueChange={(on) => setSave({ ...save, [key]: on })} trackColor={{ true: '#4F8A8C', false: '#2D3D44' }} thumbColor={C.ink} />
        </View>
      ))}
      {asked === 0 && <Button kind="quiet" title="How to play" onPress={() => setHelp(true)} />}
      {onReset && asked === 0 && <Button kind="quiet" title="Reset game" onPress={() => setAsked(1)} />}
      {onReset && asked > 0 && (
        <>
          <T style={{ textAlign: 'center' }}>{asked === 1 ? 'Reset the game? All coins, gear and loot will be gone.' : 'Really sure? This cannot be undone.'}</T>
          <Button kind="danger" title={asked === 1 ? 'Yes, reset' : 'Delete everything'} onPress={() => (asked === 1 ? setAsked(2) : (onReset(), onClose()))} />
        </>
      )}
      <Button title={asked > 0 ? 'Keep my game' : 'Done'} onPress={onClose} />
    </Sheet>
  );
}

const s = StyleSheet.create({ row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 } });
