// Everything a player can choose for their diver's face. Ids are saved on the phone, so never rename one.
export const SKINS = {
  porcelain: { base: '#F9D5BD', light: '#FFE6D5', shade: '#E8B597', lip: '#C96F62' },
  light: { base: '#F2BC94', light: '#F8CBA7', shade: '#E0A078', lip: '#B4614F' },
  honey: { base: '#E6AE80', light: '#F0C097', shade: '#CF9263', lip: '#AB5A47' },
  tan: { base: '#CB8F62', light: '#DAA377', shade: '#B0754A', lip: '#91473A' },
  brown: { base: '#A66C45', light: '#B97F56', shade: '#8B5633', lip: '#76352C' },
  deep: { base: '#7F4E30', light: '#94603F', shade: '#673C23', lip: '#A9574C' },
  dark: { base: '#5C3722', light: '#71482F', shade: '#472817', lip: '#94473F' },
} as const;

export const HAIR_COLORS = {
  black: ['#23201F', '#4A4441'], brown: ['#5B3A29', '#7F5742'], chestnut: ['#8A4B2A', '#B06C45'], blond: ['#E3B455', '#F6D688'],
  red: ['#C4512A', '#E37B4E'], gray: ['#9CA6AD', '#C9D1D6'], blue: ['#2F7FE6', '#79B4FF'], pink: ['#EC6FA5', '#FFA9CC'],
} as const;

export const EYE_COLORS = { brown: '#8A5230', dark: '#4B2E1E', hazel: '#9A8434', green: '#3E9E5B', blue: '#3D8FE0' } as const;

export const HAIRS = ['bald', 'buzz', 'shaggy', 'sidepart', 'spiky', 'flattop', 'curly', 'afro', 'cornrows', 'locs', 'puffs', 'bun', 'bob', 'ponytail', 'straight', 'wavy'] as const;
export const BEARDS = ['none', 'stubble', 'mustache', 'goatee', 'short', 'full'] as const;
export const EYES = ['round', 'almond', 'soft', 'lashes', 'relaxed'] as const;
export const BROWS = ['soft', 'thick', 'arched'] as const;
export const NOSES = ['button', 'wide', 'straight'] as const;
export const MOUTHS = ['smile', 'grin', 'calm', 'full'] as const;
export const BODIES = ['guy', 'girl'] as const;

export interface Look {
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
