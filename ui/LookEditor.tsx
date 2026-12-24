// Make or change the diver's face. Shown on the first start, and from the circle on the Home page.
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { drawDiver } from '../art/diver';
import { standPose } from '../art/swim';
import type { GearLevels } from '../data/gear';
import { fromCode, type Save } from '../game/save';
import { BEARDS, BODIES, BROWS, EYE_COLORS, EYES, HAIR_COLORS, HAIRS, MOUTHS, NOSES, PRESETS, SKINS, type Look } from '../data/looks';
import { Animated2D, Avatar, Button, C, FONT, Sheet, sharpness, T, useDiver } from './kit';
import { useScreen } from './screen';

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

export function LookEditor({ look, gear, onDone, onCancel, onSaved }: { onSaved: (s: Save) => void; look: Look | null; gear: GearLevels; onDone: (l: Look) => void; onCancel?: () => void }) {
  const { width, height, inset } = useScreen();
  const [draft, setDraft] = useState<Look>(look ?? PRESETS[0]);
  const [tab, setTab] = useState<'ready' | (typeof PARTS)[number]['key']>('ready');
  const [paste, setPaste] = useState<null | 'ask' | 'wrong'>(null);
  const tryCode = (text: string) => { const s = fromCode(text); if (s) onSaved(s); else setPaste('wrong'); };
  const time = useRef(0);
  const part = PARTS.find((p) => p.key === tab);
  const w = Math.round(Math.min(width * 0.4, 360));
  const stage = Math.round(Math.max(120, height - inset.top - inset.bottom - (look ? 196 : 236))); // what the title, name and button leave free
  // Bare face while editing, so masks and hoses do not hide what you choose
  const bare = { ...gear, mask: 0, breathing: 0, weapon: 0 };
  const k = stage / 118;
  const sharp = sharpness(3);
  const diver = useDiver(bare, draft, k * sharp);

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#22343A' }}>
      <View style={{ marginLeft: inset.left, width: w, paddingTop: inset.top + 8 }}>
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
        <TextInput value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} maxLength={14} placeholder="Diver name" placeholderTextColor={C.soft}
          accessibilityLabel="Diver name" autoCorrect={false} returnKeyType="done" style={s.name} />
        <Button kind="main" title={look ? 'Save' : 'Start playing'} size={19} style={{ marginHorizontal: 14, minHeight: 54, marginTop: 10 }} onPress={() => onDone({ ...draft, name: draft.name.trim() })} />
        {!look && <Button kind="quiet" title="I already have a game" size={14} style={{ marginHorizontal: 14, minHeight: 36, paddingVertical: 2, marginTop: 6 }} onPress={() => setPaste('ask')} />}
        {paste && (
          <Sheet title="Bring your game here" onClose={() => setPaste(null)}>
            <T>First open your old icon: Settings, “Move my game”, “Copy my game”. Then press this button and allow pasting.</T>
            <Button kind="main" title="Paste my game" onPress={() => navigator.clipboard.readText().then(tryCode, () => setPaste('wrong'))} />
            {paste === 'wrong' && <T bold color={C.bad}>No game found in what you copied. Copy it again in the old icon, or paste it into this box.</T>}
            {paste === 'wrong' && <TextInput placeholder="Paste here" placeholderTextColor={C.soft} accessibilityLabel="Your copied game" onChangeText={tryCode} style={s.name} />}
            <Button title="Back" onPress={() => setPaste(null)} />
          </Sheet>
        )}
      </View>
      <View style={[s.panel, { paddingRight: inset.right }]}>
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
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, minHeight: 48 },
  panel: { flex: 1, backgroundColor: C.page, borderLeftWidth: 1, borderLeftColor: '#4A5D66', paddingTop: 12, gap: 12 },
  name: { marginHorizontal: 14, height: 46, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontFamily: FONT, fontSize: 19, fontWeight: '700', color: C.ink },
  tab: { paddingHorizontal: 15, height: 42, borderRadius: 3, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6, paddingHorizontal: 10, paddingBottom: 10 },
  choice: { borderWidth: 2, borderRadius: 5, padding: 3 },
});
