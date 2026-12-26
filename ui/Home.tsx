import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { drawDiver, SOLE } from '../art/diver';
import { drawDeck, drawLamps, drawRain, drawStorm, drawWaves, warmDive, WAVE } from '../art/ocean';
import { standPose } from '../art/swim';
import { Atlas, put, putAt, vivid } from '../art/sprites';
import { BOSS } from '../data/foes';
import { itemOf, type GearLevels } from '../data/gear';
import type { Look } from '../data/looks';
import { OCEANS, safeDepth, suitSea } from '../data/zones';
import { bagValue } from '../game/dive';
import { dayKey, stormOn } from '../game/quests';
import { atSea, nextSuit, oceanOpen, type Save } from '../game/save';
import { Animated2D, Avatar, Button, C, Glow, Icon, Meter, Sheet, sharpness, T, useDiver } from './kit';
import { diveRes } from './DiveScreen';
import { useScreen } from './screen';
import { Settings } from './Settings';

interface Props { save: Save; look: Look; onEditLook: () => void; setSave: (s: Save) => void; onDive: () => void; onMarket: () => void; onMap: () => void; onReset: () => void }

export function Home({ save, look, onEditLook, setSave, onDive, onMarket, onMap, onReset }: Props) {
  const { height, inset } = useScreen();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [open, setOpen] = useState<null | 'start' | 'settings'>(null);
  const { ocean } = save, sea = save.seas[ocean], { first, last } = OCEANS[ocean], storm = stormOn(save, dayKey()), more = oceanOpen(save, 1);
  const won = Math.round((save.trophies.filter((z) => z >= first && z <= last).length / (last - first + 1)) * 6);
  const from = (m: number) => (m === 0 ? 'Surface' : `${m} m checkpoint`);

  // Draw the pieces of the dive now, so pressing DIVE starts right away
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const born = performance.now();
    const work = () => {
      const start = performance.now(), opening = start - born < 1300;
      let done = false;
      // Fast behind the opening screen, then one piece at a time with a rest, so slow phones stay smooth
      do done = warmDive(diveRes(height), ocean); while (!done && opening && performance.now() - start < 40);
      if (!done) id = setTimeout(work, opening ? 5 : Math.max(50, (performance.now() - start) * 4));
    };
    id = setTimeout(work, 60);
    return () => clearTimeout(id);
  }, [height, ocean]);

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {size.w > 0 && (
        <View style={StyleSheet.absoluteFill}>
          <HomeScene w={size.w} h={size.h} top={inset.top} gear={save.gear} look={look} won={won} ocean={ocean} storm={storm} />
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Edit your diver" hitSlop={8} onPress={onEditLook} style={[s.avatar, { top: inset.top + 10, left: inset.left + 14 }]}>
        <Avatar look={look} size={50} />
      </Pressable>
      <NextSuit save={save} top={inset.top + 10} left={inset.left + 78} onPress={onMarket} />
      <Pressable accessibilityRole="button" accessibilityLabel="Settings" hitSlop={10} onPress={() => setOpen('settings')} style={[s.settings, { top: inset.top + 12, right: 14 }]}>
        <Icon name="gear" size={26} />
      </Pressable>
      <View style={[s.bottom, { right: 18, bottom: inset.bottom + 6 }]}>
        {save.sunk?.ocean === ocean && <T bold size={14} color="#FF9A6A" lines={1} style={s.storm}>Lost bag: {save.sunk.depth.toLocaleString('en-US')} m, worth {bagValue(save.sunk.ids).toLocaleString('en-US')}</T>}
        {storm && <T bold size={14} color="#E9C48C" style={s.storm}>Storm day: loot pays double</T>}
        <Pressable accessibilityRole="button" onPress={onDive} style={({ pressed }) => [s.dive, { opacity: pressed ? 0.75 : 1 }]}>
          <T bold size={36} color="#FFF6EA" style={{ letterSpacing: 12, marginRight: -12 }}>DIVE</T>
          <Glow name="dive" />
        </Pressable>
        <View style={{ height: 36, justifyContent: 'center' }}>
          {(more || sea.checkpoints.length > 0) && (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setOpen('start')} style={s.from}>
              <T bold color={C.ink} lines={1}>{more ? `${OCEANS[ocean].name}: ${sea.startFrom ? `${sea.startFrom} m` : 'surface'}` : `Start from: ${from(sea.startFrom)}`}</T>
              <Icon name="chevron" size={18} />
            </Pressable>
          )}
        </View>
      </View>
      {open === 'start' && (
        <Sheet title="Start from" onClose={() => setOpen(null)}>
          {more && <Button kind="main" title="Choose another ocean" onPress={onMap} />}
          {[0, ...sea.checkpoints].map((m) => (
            <Button key={m} title={from(m)} style={m === sea.startFrom && { borderColor: C.ink }} onPress={() => { setSave(atSea(save, { startFrom: m })); setOpen(null); }} />
          ))}
        </Sheet>
      )}
      {open === 'settings' && <Settings save={save} setSave={setSave} onReset={onReset} onClose={() => setOpen(null)} />}
    </View>
  );
}

/** How close the next suit is. The suit is what opens deeper water and better gear. */
function NextSuit({ save, top, left, onPress }: { save: Save; top: number; left: number; onPress: () => void }) {
  const next = nextSuit(save);
  if (!next) return null;
  const { piece, price, boss, ready } = next;
  const todo = ready ? 'Ready! Buy it in the Market'
    : save.coins < price ? `${save.coins.toLocaleString('en-US')} of ${price.toLocaleString('en-US')} coins`
      : `Beat the ${BOSS[boss!].name.replace('The ', '')}`;
  const sea = suitSea(piece.level), title = `Next suit: ${sea ? OCEANS[sea].name : `${safeDepth(piece.level, 0)} m`}`;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${itemOf(piece).name}. ${todo}`} onPress={onPress} style={[s.next, { top, left }]}>
      <T bold size={14} lines={1}>{title}</T>
      <Meter part={Math.min(1, save.coins / price) * (boss === undefined ? 1 : 0.8)} color={ready ? C.good : C.gold} />
      <T bold size={12.5} lines={1} color={ready ? C.good : '#BFC4BA'}>{todo}</T>
      <Glow name="next" />
    </Pressable>
  );
}

const HomeScene = memo(function HomeScene({ w, h, top, gear, look, won, ocean, storm }: { w: number; h: number; top: number; gear: GearLevels; look: Look; won: number; ocean: number; storm: boolean }) {
  const time = useRef(0);
  // The diver stands in the middle, as big as the height allows, between the bar and the DIVE button
  const feet = h - 44;
  const scale = (feet - top - 14) / 202;
  const sharp = sharpness(3);
  const diver = useDiver(gear, look, scale * sharp);
  const sea = Math.round(feet - h * 0.17);
  const scene = useMemo(() => {
    const atlas = new Atlas();
    return {
      atlas,
      sky: atlas.bake('sky', [0, 0, w, h], 0.6, (c) => drawStorm(c, w, h, sea, storm ? 0 : won / 6, ocean ? OCEANS[ocean].color : '')),
      far: atlas.bake('far', [0, 0, w + WAVE, 90], Math.min(sharp, 2), (c) => drawWaves(c, w, 90, false)),
      near: atlas.bake('near', [0, 0, w + WAVE, 130], Math.min(sharp, 2), (c) => drawWaves(c, w, 130, true)),
      deck: atlas.bake('deck', [0, -4, w, h - feet + 6], Math.min(sharp, 1.5), (c) => drawDeck(c, w, h - feet)),
      lamps: atlas.bake('lamps', [0, -130, w, 136], Math.min(sharp, 2), (c) => drawLamps(c, w, won)),
      rain: atlas.bake('rain', [0, 0, 200, 200], sharp, drawRain),
      shadow: atlas.paint('shadow', [-60, -7, 120, 14], sharp, (c) => { c.fillStyle = vivid('#020507', 0.6); c.beginPath(); c.ellipse(0, 0, 56, 5, 0, 0, Math.PI * 2); c.fill(); }),
    };
  }, [w, h, feet, sea, sharp, won, ocean, storm]);
  useEffect(() => () => scene.atlas.free(), [scene]);
  return (
    <Animated2D width={w} height={h} sharp={sharp} opaque draw={(ctx, dt) => {
      const t = (time.current += dt);
      put(ctx, scene.sky);
      putAt(ctx, scene.far, -((t * 9) % WAVE), sea - 12 + Math.sin(t * 0.7) * 3);
      putAt(ctx, scene.near, -WAVE + ((t * 16) % WAVE), sea + 22 + Math.sin(t * 0.9 + 1) * 5);
      put(ctx, { ...scene.deck, y: feet - 4 });
      putAt(ctx, scene.lamps, 0, feet);
      putAt(ctx, scene.shadow, w * 0.53 + 4, feet + 3, scale * 0.9);
      ctx.save();
      ctx.translate(w * 0.53 - 8 * scale, feet + 2 - SOLE * scale);
      ctx.scale(scale, scale);
      drawDiver(ctx, diver, standPose(t));
      ctx.restore();
      ctx.globalAlpha = storm ? 1 : 1 - 0.14 * won; // the storm calms down with every beaten boss
      const fall = (t * 620) % 200, slide = (t * 136) % 200;
      for (let y = fall - 200; y < h; y += 200) for (let x = -slide; x < w; x += 200) putAt(ctx, scene.rain, x, y);
      ctx.globalAlpha = 1;
    }} />
  );
});

const s = StyleSheet.create({
  avatar: { position: 'absolute', borderRadius: 4, borderWidth: 1, borderColor: '#6E7B80' },
  settings: { position: 'absolute', width: 46, height: 46, borderRadius: 4, borderWidth: 1, borderColor: '#4A5D66', backgroundColor: '#0A1218B0', alignItems: 'center', justifyContent: 'center' },
  next: { position: 'absolute', width: '27%', minWidth: 160, minHeight: 52, justifyContent: 'center', gap: 2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4, borderWidth: 1, borderColor: '#4A5D66', backgroundColor: '#0A1218B0' },
  bottom: { position: 'absolute', width: '31%', alignItems: 'center', gap: 4 },
  dive: { width: '100%', height: 76, borderRadius: 4, borderWidth: 1, borderColor: '#D98A5E', backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  storm: { backgroundColor: '#0A1218C0', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 3 },
  from: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
