// Make or change the diver's face. Shown on the first start, and from the circle on the Home page.
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { drawDiver } from '../art/diver';
import { standPose } from '../art/swim';
import type { GearLevels } from '../data/gear';
import { BEARDS, BODIES, BROWS, EYE_COLORS, EYES, HAIR_COLORS, HAIRS, MOUTHS, NOSES, PRESETS, SKINS, type Look } from '../data/looks';
import { Animated2D, Avatar, Button, C, FONT, sharpness, T, useDiver } from './kit';

const PARTS = [
  { key: 'skin', label: 'Skin', options: Object.keys(SKINS) },
  { key: 'hair', label: 'Hair', options: HAIRS },
  { key: 'hairColor', label: 'Hair color', options: Object.keys(HAIR_COLORS) },
  { key: 'beard', label: 'Beard', options: BEARDS },
  { key: 'eyes', label: 'Eyes', options: EYES },
  { key: 'eyeColor', label: 'Eye color', options: Object.keys(EYE_COLORS) },
  { key: 'brows', label: 'Eyebrows', options: BROWS },
  { key: 'nose', label: 'Nose', options: NOSES },
  { key: 'mouth', label: 'Mouth', options: MOUTHS },
  { key: 'body', label: 'Body', options: BODIES },
] as const;

const swatch = (key: string, id: string) =>
  key === 'skin' ? SKINS[id as Look['skin']].base : key === 'hairColor' ? HAIR_COLORS[id as Look['hairColor']][0] : key === 'eyeColor' ? EYE_COLORS[id as Look['eyeColor']] : null;

const sameFace = (a: Look, b: Look) => PARTS.every(({ key }) => a[key] === b[key]);

export function LookEditor({ look, gear, onDone, onCancel }: { look: Look | null; gear: GearLevels; onDone: (l: Look) => void; onCancel?: () => void }) {
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [draft, setDraft] = useState<Look>(look ?? PRESETS[0]);
  const [tab, setTab] = useState<'ready' | (typeof PARTS)[number]['key']>('ready');
  const time = useRef(0);
  const part = PARTS.find((p) => p.key === tab);
  const stage = Math.round(Math.min(300, height * 0.34));
  const w = Math.min(width, 460);
  // Bare face while editing, so masks and hoses do not hide what you choose
  const bare = { ...gear, mask: 0, breathing: 0, weapon: 0 };
  const k = stage / 118;
  const sharp = sharpness(3);
  const diver = useDiver(bare, draft, k * sharp);

  return (
    <View style={{ flex: 1, backgroundColor: '#22343A', paddingTop: inset.top + 10 }}>
      <View style={s.head}>
        <T bold caps size={22}>{look ? 'Edit your diver' : 'Create your diver'}</T>
        {onCancel && <Button title="Cancel" kind="quiet" onPress={onCancel} />}
      </View>
      <View style={{ alignSelf: 'center' }}>
        <Animated2D width={w} height={stage} sharp={sharp} draw={(ctx, dt) => {
          const t = (time.current += dt);
          ctx.translate(w / 2 - 4, stage * 0.74);
          ctx.scale(k, k);
          drawDiver(ctx, diver, standPose(t));
        }} />
      </View>
      <View style={s.panel}>
        <TextInput value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} maxLength={14} placeholder="Diver name" placeholderTextColor={C.soft}
          accessibilityLabel="Diver name" autoCorrect={false} returnKeyType="done" style={s.name} />
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}>
            {[{ key: 'ready', label: 'Ready-made' } as const, ...PARTS].map((p) => (
              <Pressable key={p.key} accessibilityRole="tab" accessibilityState={{ selected: tab === p.key }} onPress={() => setTab(p.key)} style={[s.tab, tab === p.key && { borderColor: C.ink, backgroundColor: C.steel }]}>
                <T bold size={14} color={tab === p.key ? C.ink : C.soft}>{p.label}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        <ScrollView key={tab} style={{ flex: 1 }} contentContainerStyle={s.grid}>
          {tab === 'ready' && PRESETS.map((p, i) => (
            <Choice key={i} label={`Ready-made diver ${i + 1}`} on={sameFace(p, draft)} onPress={() => setDraft({ ...p, name: draft.name })}><Avatar look={p} size={86} /></Choice>
          ))}
          {part?.options.map((id) => {
            const color = swatch(part.key, id);
            return (
              <Choice key={id} label={`${part.label}: ${id}`} on={draft[part.key] === id} onPress={() => setDraft({ ...draft, [part.key]: id } as Look)}>
                {color ? <View style={{ width: 58, height: 58, borderRadius: 3, backgroundColor: color }} /> : <Avatar look={{ ...draft, name: '', [part.key]: id } as Look} size={78} />}
              </Choice>
            );
          })}
        </ScrollView>
        <Button kind="main" title={look ? 'Save' : 'Start playing'} size={19} style={{ marginHorizontal: 18, minHeight: 58, marginBottom: Math.max(inset.bottom, 14) }} onPress={() => onDone({ ...draft, name: draft.name.trim() })} />
      </View>
    </View>
  );
}

function Choice({ children, on, label, onPress }: { children: React.ReactNode; on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress}
      style={({ pressed }) => [s.choice, { borderColor: on ? C.ink : 'transparent', opacity: pressed ? 0.7 : 1 }]}>{children}</Pressable>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, minHeight: 48 },
  panel: { flex: 1, backgroundColor: C.page, borderTopWidth: 1, borderTopColor: '#4A5D66', paddingTop: 14, gap: 12 },
  name: { marginHorizontal: 18, height: 48, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontFamily: FONT, fontSize: 19, fontWeight: '700', color: C.ink },
  tab: { paddingHorizontal: 15, height: 42, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, paddingHorizontal: 10, paddingBottom: 10 },
  choice: { borderWidth: 2, borderRadius: 5, padding: 3 },
});
