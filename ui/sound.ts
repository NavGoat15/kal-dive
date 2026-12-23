// The sound of a purchase, made by the browser itself: no sound files.
let audio: AudioContext | null = null;

/** Phones only allow sound that begins with a touch, so call this when the finger goes down. */
export function wakeSound() {
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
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
  if (!audio) return;
  const t = audio.currentTime + 0.02;
  if (coins) for (let i = 0; i < 9; i++) { const f = 2300 + ((i * 677) % 1500); tone(t + 0.08 + i * 0.055, f, f * 0.97, 0.13, 0.035, 'triangle'); }
  const hit = t + delay;
  tone(hit, 120, 38, 0.5, 0.7);
  for (const [f, loud] of [[196, 0.12], [311, 0.08], [523, 0.05], [837, 0.03]]) tone(hit, f, f * 0.98, 0.6, loud, 'triangle');
  // The dull part of the blow
  const noise = audio.createBuffer(1, audio.sampleRate * 0.14, audio.sampleRate), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  const n = audio.createBufferSource(), low = audio.createBiquadFilter(), g = audio.createGain();
  n.buffer = noise;
  low.type = 'lowpass';
  low.frequency.value = 700;
  g.gain.value = 0.55;
  n.connect(low).connect(g).connect(audio.destination);
  n.start(hit);
}
