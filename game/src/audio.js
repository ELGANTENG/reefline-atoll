// Lagoon sound from WebAudio oscillators only: cast whoosh, splash, bite
// plink, reel clicks, the catch jingle and gentle wave wash. No audio files.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWaveWash();
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = filterFreq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

function startWaveWash() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 480;
  const gain = ctx.createGain(); gain.gain.value = 0.12;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.06;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start(); lfo.start();
}

export const sfx = {
  cast: () => noiseBurst(0.35, 0.25, 900),
  splash: () => { noiseBurst(0.3, 0.4, 1400); tone(320, 0.18, 'sine', 0.12, 140); },
  bite: () => { tone(880, 0.12, 'triangle', 0.25); tone(1174, 0.16, 'triangle', 0.25, null, 0.1); },
  hook: () => tone(520, 0.15, 'square', 0.12, 780),
  reelClick: () => tone(1500 + Math.random() * 500, 0.03, 'square', 0.05),
  snap: () => { noiseBurst(0.12, 0.4, 2600); tone(900, 0.3, 'sawtooth', 0.12, 200); },
  escape: () => tone(600, 0.4, 'sine', 0.15, 240),
  coin: () => { tone(1318, 0.1, 'triangle', 0.2); tone(1760, 0.22, 'triangle', 0.2, null, 0.09); },
  catchJingle: (stars) => {
    const notes = [523, 659, 784, 1046, 1318];
    for (let i = 0; i < 2 + stars; i++) tone(notes[i % notes.length], 0.28, 'triangle', 0.22, null, i * 0.11);
  },
  questDone: () => { tone(784, 0.2, 'triangle', 0.22); tone(1046, 0.35, 'triangle', 0.22, null, 0.14); },
};
