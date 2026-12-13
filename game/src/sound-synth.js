// sound-synth.js — WebAudio oscillators + filtered noise. No audio files.
let ctx = null, muted = false;
export const setMuted = (m) => { muted = m; };
export const isMuted = () => muted;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return; const a = ac(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (muted) return; const a = ac(); if (!a) return;
  const t = a.currentTime + delay, len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(a.destination); src.start(t);
}
export const sfx = {
  cast()   { noise(0.35, 0.1, 1600); tone(700, 0.3, 'sine', 0.05, 240); },
  splash() { noise(0.4, 0.16, 700); },
  nibble() { tone(520, 0.09, 'sine', 0.07, 380); },
  bite()   { tone(880, 0.14, 'square', 0.1); tone(1180, 0.18, 'square', 0.1, null, 0.1); noise(0.3, 0.14, 800); },
  hook()   { tone(300, 0.18, 'triangle', 0.18, 720); noise(0.25, 0.12, 1000); },
  reel()   { tone(1400 + Math.random() * 500, 0.05, 'square', 0.03); },
  jump()   { noise(0.35, 0.15, 1100); tone(500, 0.3, 'sine', 0.06, 900); },
  caught() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.16, null, i * 0.11)); },
  escape() { tone(420, 0.5, 'sawtooth', 0.07, 140); },
  coin()   { tone(1320, 0.12, 'square', 0.08); tone(1760, 0.2, 'square', 0.08, null, 0.08); },
  buy()    { tone(784, 0.15, 'triangle', 0.14); tone(1047, 0.25, 'triangle', 0.14, null, 0.1); },
  medal()  { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.15, null, i * 0.13)); },
  click()  { tone(660, 0.06, 'sine', 0.06); },
};
