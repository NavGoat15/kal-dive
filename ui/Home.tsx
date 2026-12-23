import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawDiver, SOLE } from '../art/diver';
import { drawDeck, drawRain, drawStorm, drawWaves, warmDive, WAVE } from '../art/ocean';
import { standPose } from '../art/swim';
import { Atlas, put, putAt, vivid } from '../art/sprites';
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
        <Pressable accessibilityRole="button" onPress={onDive} style={({ pressed }) => [s.dive, { opacity: pressed ? 0.75 : 1 }]}>
          <T bold size={36} color="#FFF6EA" style={{ letterSpacing: 12, marginRight: -12 }}>DIVE</T>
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
            <Button key={m} title={from(m)} style={m === save.startFrom && { borderColor: C.ink }} onPress={() => { setSave({ ...save, startFrom: m }); setOpen(null); }} />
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
  const feet = h - 158;
  const scale = Math.min((feet - top - 64) / 202, w / 160);
  const sharp = sharpness(3);
  const diver = useDiver(gear, look, scale * sharp);
  const sea = Math.round(feet - h * 0.17);
  const scene = useMemo(() => {
    const atlas = new Atlas();
    return {
      atlas,
      sky: atlas.bake('sky', [0, 0, w, h], 0.6, (c) => drawStorm(c, w, h, sea)),
      far: atlas.bake('far', [0, 0, w + WAVE, 90], Math.min(sharp, 2), (c) => drawWaves(c, w, 90, false)),
      near: atlas.bake('near', [0, 0, w + WAVE, 130], Math.min(sharp, 2), (c) => drawWaves(c, w, 130, true)),
      deck: atlas.bake('deck', [0, -4, w, h - feet + 6], Math.min(sharp, 1.5), (c) => drawDeck(c, w, h - feet)),
      rain: atlas.bake('rain', [0, 0, 200, 200], sharp, drawRain),
      shadow: atlas.paint('shadow', [-60, -7, 120, 14], sharp, (c) => { c.fillStyle = vivid('#020507', 0.6); c.beginPath(); c.ellipse(0, 0, 56, 5, 0, 0, Math.PI * 2); c.fill(); }),
    };
  }, [w, h, feet, sea, sharp]);
  useEffect(() => () => scene.atlas.free(), [scene]);
  return (
    <Animated2D width={w} height={h} sharp={sharp} opaque draw={(ctx, dt) => {
      const t = (time.current += dt);
      put(ctx, scene.sky);
      putAt(ctx, scene.far, -((t * 9) % WAVE), sea - 12 + Math.sin(t * 0.7) * 3);
      putAt(ctx, scene.near, -WAVE + ((t * 16) % WAVE), sea + 22 + Math.sin(t * 0.9 + 1) * 5);
      put(ctx, { ...scene.deck, y: feet - 4 });
      putAt(ctx, scene.shadow, w / 2 + 4, feet + 3, scale * 0.9);
      ctx.save();
      ctx.translate(w / 2 - 8 * scale, feet + 2 - SOLE * scale);
      ctx.scale(scale, scale);
      drawDiver(ctx, diver, standPose(t));
      ctx.restore();
      const fall = (t * 620) % 200, slide = (t * 136) % 200;
      for (let y = fall - 200; y < h; y += 200) for (let x = -slide; x < w; x += 200) putAt(ctx, scene.rain, x, y);
    }} />
  );
});

const s = StyleSheet.create({
  avatar: { position: 'absolute', left: 14, borderRadius: 4, borderWidth: 1, borderColor: '#6E7B80' },
  settings: { position: 'absolute', right: 14, width: 46, height: 46, borderRadius: 4, borderWidth: 1, borderColor: '#4A5D66', backgroundColor: '#0A1218B0', alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 24, right: 24, bottom: 10, alignItems: 'center', gap: 4 },
  dive: { width: '100%', maxWidth: 380, height: 76, borderRadius: 4, borderWidth: 1, borderColor: '#D98A5E', backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  from: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
