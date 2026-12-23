import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import type { Save } from '../game/save';
import { Button, C, Sheet, T } from './kit';

export function Settings({ save, setSave, onReset, onClose }: { save: Save; setSave: (s: Save) => void; onReset?: () => void; onClose: () => void }) {
  const [asked, setAsked] = useState(0);
  return (
    <Sheet title="Settings" onClose={onClose}>
      <View style={s.row}>
        <T bold size={17}>Vibration</T>
        <Switch accessibilityLabel="Vibration" value={save.vibration} onValueChange={(vibration) => setSave({ ...save, vibration })} trackColor={{ true: '#4F8A8C', false: '#2D3D44' }} thumbColor={C.ink} />
      </View>
      <View style={s.row}>
        <T bold size={17}>Show FPS</T>
        <Switch accessibilityLabel="Show FPS" value={save.showFps} onValueChange={(showFps) => setSave({ ...save, showFps })} trackColor={{ true: '#4F8A8C', false: '#2D3D44' }} thumbColor={C.ink} />
      </View>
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

const s = StyleSheet.create({ row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48 } });
