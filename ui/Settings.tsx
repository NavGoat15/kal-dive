import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { saveCode, type Save } from '../game/save';
import { Button, C, HALF, Sheet, T } from './kit';

type Choice = 'sound' | 'music' | 'vibration' | 'lefty' | 'bigText' | 'showFps';
const ROWS: [Choice, string][] = [['sound', 'Sounds'], ['music', 'Music'], ['vibration', 'Vibration'], ['lefty', 'Joystick on the right'], ['bigText', 'Bigger text'], ['showFps', 'Show FPS']];
const HELP: [string, string][] = [
  ['Swim', 'Drag the joystick. In Settings you can swap it with the attack button.'],
  ['Air', 'It runs out under water. At the surface it fills up again. With no air left you lose health.'],
  ['Loot', 'Swim into glowing things. Your bag only holds so much. Sell it all in the Market.'],
  ['Going home', 'End the dive at the surface or at a lamp you have lit. If your health runs out you are rescued, but your bag stays where you were. Your next dive in that ocean is the only chance to fetch it. Coins and gear are kept.'],
  ['Fighting', 'Press the round button. It hits the nearest creature. A red ring means it is about to attack: swim aside, then hit back.'],
  ['Depth', 'Your suit decides how deep is safe. Deeper than that, the pressure hurts you.'],
  ['Caves', 'Wait at a dark opening to go in. The best loot is at the end. Bubbles under the ceiling fill your air once.'],
];

export function Settings({ save, setSave, onReset, onClose }: { save: Save; setSave: (s: Save) => void; onReset?: () => void; onClose: () => void }) {
  const [asked, setAsked] = useState(0);
  const [help, setHelp] = useState(false);
  const [moving, setMoving] = useState<null | 'ask' | 'copied' | 'failed'>(null);
  if (help) {
    return (
      <Sheet title="How to play" onClose={() => setHelp(false)}>
        {onReset && <Button kind="main" title="Play the tutorial" onPress={() => { setSave({ ...save, tutor: 'dive' }); onClose(); }} />}
        {HELP.map(([title, text]) => <View key={title}><T bold size={17} color="#E9C48C">{title}</T><T>{text}</T></View>)}
        <Button title="Back" onPress={() => setHelp(false)} />
      </Sheet>
    );
  }
  if (moving) {
    return (
      <Sheet title="Move my game" onClose={() => setMoving(null)}>
        <T>A new icon starts empty. This takes your coins, gear and diver along.</T>
        <Button kind="main" title={moving === 'copied' ? 'Copied' : '1. Copy my game'} onPress={() => navigator.clipboard.writeText(saveCode(save)).then(() => setMoving('copied'), () => setMoving('failed'))} />
        {moving === 'failed' && <T bold color={C.bad}>The phone did not allow copying. Try once more.</T>}
        <T>2. Open this game in Safari, press Share, then “Add to Home Screen”.</T>
        <T>3. Open the new icon and press “I already have a game”.</T>
        <T bold color="#E9C48C">Keep the old icon until you see your coins in the new one.</T>
        <Button title="Back" onPress={() => setMoving(null)} />
      </Sheet>
    );
  }
  return (
    <Sheet title="Settings" onClose={onClose}>
      {asked === 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, rowGap: 4 }}>{ROWS.map(([key, label]) => (
        <View key={key} style={[s.row, HALF]}>
          <T bold size={17}>{label}</T>
          <Switch accessibilityLabel={label} value={save[key]} onValueChange={(on) => setSave({ ...save, [key]: on })} trackColor={{ true: '#4F8A8C', false: '#2D3D44' }} thumbColor={C.ink} />
        </View>
      ))}</View>}
      {asked === 0 && (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button kind="quiet" title="How to play" size={14} style={{ flex: 1 }} onPress={() => setHelp(true)} />
          {onReset && <Button kind="quiet" title="Move my game" size={14} style={{ flex: 1 }} onPress={() => setMoving('ask')} />}
          {onReset && <Button kind="quiet" title="Reset game" size={14} style={{ flex: 1 }} onPress={() => setAsked(1)} />}
        </View>
      )}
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
