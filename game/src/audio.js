// Tiny WebAudio synth — no audio files, no network. Starts on first user gesture.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  play() { tone(520, 0.09, 'triangle', 0.08, 220); },
  hit() { tone(160, 0.14, 'sawtooth', 0.10, -90); tone(90, 0.18, 'square', 0.05, -40); },
  block() { tone(300, 0.12, 'triangle', 0.09, -60); },
  heal() { tone(523, 0.16, 'sine', 0.09); tone(784, 0.22, 'sine', 0.09, 0, 0.09); },
  resonance() { [660, 880, 1320].forEach((f, i) => tone(f, 0.18, 'sine', 0.08, 0, i * 0.06)); },
  hurt() { tone(220, 0.2, 'sawtooth', 0.11, -120); },
  coin() { tone(1180, 0.08, 'square', 0.05); tone(1560, 0.14, 'square', 0.05, 0, 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 0, i * 0.12)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, 0, i * 0.16)); },
  turn() { tone(440, 0.1, 'sine', 0.06, 110); },
};
