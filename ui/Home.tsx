import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawDiver } from '../art/diver';
import { drawBeach, drawBeachBack, drawBeachSand, warmDive } from '../art/ocean';
import { Atlas, putAt, vivid } from '../art/sprites';
import type { GearLevels } from '../data/gear';
import type { Look } from '../data/looks';
import type { Save } from '../game/save';
import { Animated2D, Avatar, Button, C, Icon, Sheet, sharpness, T, useDiver } from './kit';
import { diveRes } from './DiveScreen';
import { Settings } from './Settings';

interface Props { save: Save; look: Look; onEditLook: () => void; setSave: (s: Save) => void; onDive: () => void; onReset: () => void }

export function Home({ save, look, onEditLook, setSave, onDive, onReset }: Props) {
  const inset = useSafeAreaInsets();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [open, setOpen] = useState<null | 'start' | 'settings'>(null);
  const from = (m: number) => (m === 0 ? 'Surface' : `${m} m checkpoint`);

  // Draw the pieces of the dive now, so pressing DIVE starts right away
  const { width } = useWindowDimensions();
  useEffect(() => {
    const id = setInterval(() => { if (warmDive(diveRes(width))) clearInterval(id); }, 60);
    return () => clearInterval(id);
  }, [width]);

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 && (
        <View style={StyleSheet.absoluteFill}>
          <HomeScene w={size.w} h={size.h} top={inset.top} gear={save.gear} look={look} />
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Edit your diver" hitSlop={8} onPress={onEditLook} style={[s.avatar, { top: inset.top + 10 }]}>
        <Avatar look={look} size={50} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10} onPress={() => setOpen('settings')} style={[s.settings, { top: inset.top + 12 }]}>
        <Icon name="gear" size={26} />
      </Pressable>
      <View style={s.bottom}>
        <Pressable accessibilityRole="button" onPress={onDive} style={({ pressed }) => [s.dive, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
          <T bold size={34} color="#FFFFFF" style={{ letterSpacing: 5 }}>DIVE</T>
        </Pressable>
        <View style={{ height: 40, justifyContent: 'center' }}>
          {save.checkpoints.length > 0 && (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setOpen('start')} style={s.from}>
              <T bold color={C.ink}>Start from: {from(save.startFrom)}</T>
              <Icon name="chevron" size={18} />
            </Pressable>
          )}
        </View>
      </View>
      {open === 'start' && (
        <Sheet title="Start from" onClose={() => setOpen(null)}>
          {[0, ...save.checkpoints].map((m) => (
            <Button key={m} title={from(m)} kind={m === save.startFrom ? 'main' : 'quiet'} onPress={() => { setSave({ ...save, startFrom: m }); setOpen(null); }} />
          ))}
        </Sheet>
      )}
      {open === 'settings' && <Settings save={save} setSave={setSave} onReset={onReset} onClose={() => setOpen(null)} />}
    </View>
  );
}

const HomeScene = memo(function HomeScene({ w, h, top, gear, look }: { w: number; h: number; top: number; gear: GearLevels; look: Look }) {
  const time = useRef(0);
  // The diver stands above the DIVE box and is as big as the free space allows
  const feet = h - 176;
  const scale = Math.min((w * 0.62) / 130, (feet - top - 70) / 235, 2.3);
  const sharp = sharpness(3);
  const diver = useDiver(gear, look, scale * sharp);
  const beach = useMemo(() => {
    const atlas = new Atlas();
    return {
      atlas,
      back: atlas.paint('back', [0, 0, w, h], Math.min(sharp, 2), (c) => drawBeachBack(c, w, h, feet)),
      sand: atlas.paint('sand', [0, Math.round(feet - h * 0.045) - 30, w, h - feet + h * 0.045 + 45], sharp, (c) => drawBeachSand(c, w, h, feet)),
      shadow: atlas.paint('shadow', [-54, -8, 108, 16], scale * sharp, (c) => { c.fillStyle = vivid('#B98F4E', 0.28); c.beginPath(); c.ellipse(0, 0, 52, 6.5, 0, 0, Math.PI * 2); c.fill(); }),
    };
  }, [w, h, feet, scale, sharp]);
  useEffect(() => () => beach.atlas.free(), [beach]);
  return (
    <Animated2D width={w} height={h} sharp={sharp} opaque draw={(ctx, dt) => {
      const t = (time.current += dt);
      drawBeach(ctx, beach.back, beach.sand, w, h, feet, t);
      putAt(ctx, beach.shadow, w / 2, feet, scale);
      ctx.save();
      ctx.translate(w / 2, feet - 86 * scale + Math.sin(t * 2.1) * 1.5);
      ctx.scale(scale, scale);
      drawDiver(ctx, diver, { t, swim: 0, power: 0, facing: 1, tilt: Math.sin(t * 1.05) * 1.2 });
      ctx.restore();
    }} />
  );
});

const s = StyleSheet.create({
  avatar: { position: 'absolute', left: 16, borderRadius: 29, borderWidth: 3, borderColor: '#FFFFFF' },
  settings: { position: 'absolute', right: 18, width: 46, height: 46, borderRadius: 23, backgroundColor: '#FFFFFFB0', alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 28, right: 28, bottom: 14, alignItems: 'center', gap: 6 },
  dive: { width: '100%', maxWidth: 380, height: 92, borderRadius: 30, backgroundColor: C.mainDark, alignItems: 'center', justifyContent: 'center', shadowColor: '#0B5E78', shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  from: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
