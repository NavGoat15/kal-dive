// All sounds and the music, made by the browser itself: no sound files.
let audio: AudioContext | null = null;
let soundOn = true, musicOn = true;

/** Getting the loudspeaker ready can block the phone for a moment, so it happens behind the opening screen and not at the first dive. */
export function prepareSound() {
  try { audio ??= new AudioContext(); } catch { /* no sound on this phone */ }
}
addEventListener('click', () => wakeSound(), { once: true, capture: true }); // the very first press, wherever it is

/** Phones only allow sound that begins with a touch, so call this when the finger goes down. */
export function wakeSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
    startMusic();
  } catch { /* no sound on this phone: the game works without it */ }
}

/** One ringing tone that fades out. */
function tone(at: number, from: number, to: number, seconds: number, loud: number, type: OscillatorType = 'sine') {
  const o = audio!.createOscillator(), g = audio!.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + seconds);
  g.gain.setValueAtTime(loud, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  o.connect(g).connect(audio!.destination);
  o.start(at);
  o.stop(at + seconds);
}

/** A heavy metal thud after `delay` seconds, with falling coins before it if something was paid. */
export function thud(delay: number, coins: boolean) {
  if (!audio || !soundOn) return;
  const t = audio.currentTime + 0.02;
  if (coins) for (let i = 0; i < 9; i++) { const f = 2300 + ((i * 677) % 1500); tone(t + 0.08 + i * 0.055, f, f * 0.97, 0.13, 0.035, 'triangle'); }
  const hit = t + delay;
  tone(hit, 120, 38, 0.5, 0.7);
  for (const [f, loud] of [[196, 0.12], [311, 0.08], [523, 0.05], [837, 0.03]]) tone(hit, f, f * 0.98, 0.6, loud, 'triangle');
  noise(hit, 0.14, 700, 0.55); // the dull part of the blow
}

/** A short rush of water or a dull knock: noise below `low` Hz. */
function noise(at: number, seconds: number, low: number, loud: number) {
  if (!audio) return;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * seconds), audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  const n = audio.createBufferSource(), filter = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = low;
  g.gain.value = loud;
  n.connect(filter).connect(g).connect(audio.destination);
  n.start(at);
}

const SFX = {
  coin: (t: number) => { tone(t, 1900, 2300, 0.12, 0.05, 'triangle'); tone(t + 0.05, 2600, 2500, 0.16, 0.035, 'triangle'); },
  loot: (t: number) => { tone(t, 520, 780, 0.16, 0.09, 'triangle'); tone(t + 0.07, 1040, 1100, 0.22, 0.05); },
  chest: (t: number) => { noise(t, 0.2, 500, 0.4); tone(t, 90, 60, 0.3, 0.4); [392, 523, 784].forEach((f, i) => tone(t + 0.12 + i * 0.09, f, f, 0.5, 0.07, 'triangle')); },
  swing: (t: number) => noise(t, 0.16, 1500, 0.16),
  hit: (t: number) => { tone(t, 170, 55, 0.16, 0.45); noise(t, 0.08, 1800, 0.3); },
  strike: (t: number) => noise(t, 0.35, 420, 0.5),
  hurt: (t: number) => { tone(t, 150, 48, 0.4, 0.55, 'sawtooth'); noise(t, 0.2, 700, 0.4); },
  kill: (t: number) => { tone(t, 220, 60, 0.4, 0.3); for (let i = 0; i < 6; i++) tone(t + 0.05 + i * 0.05, 400 + i * 130, 700 + i * 150, 0.09, 0.04); },
  boss: (t: number) => { tone(t, 58, 36, 2.2, 0.55, 'sawtooth'); tone(t + 0.1, 87, 52, 2, 0.25, 'sawtooth'); noise(t, 1.4, 180, 0.7); },
  hunter: (t: number) => { tone(t, 44, 30, 3.2, 0.7, 'sawtooth'); tone(t + 0.4, 130, 62, 2.4, 0.22); tone(t + 1.5, 118, 55, 2.2, 0.2); noise(t, 2.4, 140, 0.8); },
  win: (t: number) => [294, 440, 587, 880].forEach((f, i) => { tone(t + i * 0.12, f, f, 0.9, 0.09, 'triangle'); tone(t + i * 0.12, f / 2, f / 2, 0.9, 0.06); }),
  alarm: (t: number) => { tone(t, 620, 610, 0.14, 0.12, 'square'); tone(t + 0.22, 620, 610, 0.14, 0.12, 'square'); },
  bubble: (t: number) => { tone(t, 260, 620, 0.12, 0.08); tone(t + 0.1, 320, 760, 0.12, 0.06); },
  cave: (t: number) => { tone(t, 110, 55, 1.4, 0.3); noise(t, 0.9, 260, 0.45); },
};
export type Sfx = keyof typeof SFX;
export function sfx(name: Sfx) { if (audio?.state === 'running' && soundOn) SFX[name](audio.currentTime + 0.01); }

// ---------- Music: a slow low chord, with single notes over it. Deeper water makes it darker and nearer. ----------

let band: { out: GainNode; filter: BiquadFilterNode; low: OscillatorNode[] } | null = null;
let mood = 0, timer: ReturnType<typeof setInterval> | undefined;
const CHORDS = [[73.4, 110, 146.8], [65.4, 98, 155.6], [58.3, 87.3, 138.6], [55, 82.4, 130.8]], NOTES = [293.7, 349.2, 392, 440, 523.3, 587.3];

function startMusic() {
  if (band || !audio) return;
  const out = audio.createGain(), filter = audio.createBiquadFilter();
  out.gain.value = 0;
  filter.type = 'lowpass';
  filter.connect(out).connect(audio.destination);
  const low = CHORDS[0].flatMap((f) => [-4, 4].map((cents) => { const o = audio!.createOscillator(), g = audio!.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents; g.gain.value = 0.16; o.connect(g).connect(filter); o.start(); return o; }));
  band = { out, filter, low };
  let beat = 0;
  timer ??= setInterval(() => {
    if (!band || !audio || !musicOn || audio.state !== 'running') return;
    const t = audio.currentTime + 0.05, chord = CHORDS[Math.floor(beat / 4) % 4];
    band.low.forEach((o, i) => o.frequency.setTargetAtTime(chord[i >> 1] * (mood > 0.6 ? 0.75 : 1), t, 0.8));
    if (beat % 2 === 0 && Math.random() < 0.75 - mood * 0.35) { const f = NOTES[Math.floor(Math.random() * NOTES.length)] * (mood > 0.5 ? 0.5 : 1); tone(t, f, f * 0.995, 2.6, 0.035); tone(t + 0.4, f, f * 0.995, 2, 0.014); }
    if (mood > 0.3) { tone(t, 52, 40, 0.28, 0.2 * mood); tone(t + 0.3, 48, 38, 0.24, 0.13 * mood); } // a heartbeat
    beat++;
  }, 1700);
  setMood(mood);
}
/** 0 = calm at the surface, 1 = a boss in the dark. */
export function setMood(m: number) {
  mood = m;
  if (!band || !audio) return;
  band.out.gain.setTargetAtTime(musicOn ? 0.075 + m * 0.05 : 0, audio.currentTime, 0.8);
  band.filter.frequency.setTargetAtTime(520 - m * 260, audio.currentTime, 1);
}
export function setAudio(sound: boolean, music: boolean) { soundOn = sound; musicOn = music; setMood(mood); }
/** Silence while the game is in the background. */
export function sleepSound(asleep: boolean) { if (audio) (asleep ? audio.suspend() : audio.resume()).catch(() => {}); }
