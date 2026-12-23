// Everything a player can choose for their diver's face. Ids are saved on the phone, so never rename one.
export const SKINS = {
  porcelain: { base: '#BFA091', light: '#DCC4B6', shade: '#84685B', lip: '#8D5A52' },
  light: { base: '#B08D77', light: '#D0B09A', shade: '#775A4A', lip: '#84524A' },
  honey: { base: '#9F7C62', light: '#BF9C82', shade: '#6A4E3C', lip: '#7A4B40' },
  tan: { base: '#87654D', light: '#A68269', shade: '#573E2E', lip: '#6B4035' },
  brown: { base: '#6C4C3A', light: '#8A6853', shade: '#432E22', lip: '#58342B' },
  deep: { base: '#52382B', light: '#6F5141', shade: '#312018', lip: '#5E382F' },
  dark: { base: '#3D2A20', light: '#5A4235', shade: '#22160F', lip: '#50302A' },
} as const;

export const HAIR_COLORS = {
  black: ['#17171A', '#5A626A'], brown: ['#3A281E', '#7B5B45'], chestnut: ['#57301F', '#955F42'], blond: ['#8E7244', '#CDB27C'],
  red: ['#6F2F1C', '#AE5F3D'], gray: ['#6B7175', '#B6BCBD'], blue: ['#23405E', '#5C86AC'], pink: ['#7C3F57', '#B87A92'],
} as const;

export const EYE_COLORS = { brown: '#6B4427', dark: '#3A2517', hazel: '#7D6F35', green: '#4E7A58', blue: '#5486A6' } as const;

export const HAIRS = ['bald', 'buzz', 'shaggy', 'sidepart', 'spiky', 'flattop', 'curly', 'afro', 'cornrows', 'locs', 'puffs', 'bun', 'bob', 'ponytail', 'straight', 'wavy'] as const;
export const BEARDS = ['none', 'stubble', 'mustache', 'goatee', 'short', 'full'] as const;
export const EYES = ['round', 'almond', 'soft', 'lashes', 'relaxed'] as const;
export const BROWS = ['soft', 'thick', 'arched'] as const;
export const NOSES = ['button', 'wide', 'straight'] as const;
export const MOUTHS = ['smile', 'grin', 'calm', 'full'] as const;
export const BODIES = ['guy', 'girl'] as const;

export interface Look {
  tint?: number; // suit color earned with quests, 0 = normal
  name: string;
  body: (typeof BODIES)[number];
  skin: keyof typeof SKINS;
  hair: (typeof HAIRS)[number];
  hairColor: keyof typeof HAIR_COLORS;
  beard: (typeof BEARDS)[number];
  eyes: (typeof EYES)[number];
  eyeColor: keyof typeof EYE_COLORS;
  brows: (typeof BROWS)[number];
  nose: (typeof NOSES)[number];
  mouth: (typeof MOUTHS)[number];
}

export const PRESETS: Look[] = [
  { name: '', body: 'guy', skin: 'deep', hair: 'flattop', hairColor: 'black', beard: 'short', eyes: 'round', eyeColor: 'dark', brows: 'thick', nose: 'wide', mouth: 'smile' },
  { name: '', body: 'girl', skin: 'deep', hair: 'afro', hairColor: 'black', beard: 'none', eyes: 'lashes', eyeColor: 'brown', brows: 'arched', nose: 'button', mouth: 'full' },
  { name: '', body: 'guy', skin: 'light', hair: 'shaggy', hairColor: 'brown', beard: 'none', eyes: 'round', eyeColor: 'blue', brows: 'soft', nose: 'straight', mouth: 'smile' },
  { name: '', body: 'girl', skin: 'porcelain', hair: 'wavy', hairColor: 'blond', beard: 'none', eyes: 'lashes', eyeColor: 'green', brows: 'arched', nose: 'button', mouth: 'smile' },
  { name: '', body: 'guy', skin: 'honey', hair: 'spiky', hairColor: 'black', beard: 'none', eyes: 'almond', eyeColor: 'dark', brows: 'thick', nose: 'straight', mouth: 'grin' },
  { name: '', body: 'girl', skin: 'porcelain', hair: 'bob', hairColor: 'black', beard: 'none', eyes: 'almond', eyeColor: 'dark', brows: 'soft', nose: 'button', mouth: 'smile' },
];
