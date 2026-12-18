// درس ومرح — sound slots. ASSET SLOT: put a file URL (short .mp3/.ogg, already trimmed and normalised) next to a name
// and it plays instead of the built-in synth sound. Every name is used by the game today, so a slot can be filled at any time.
export const AUDIO = {
  // الحقول
  'plant.open': null, 'plant.ok': null, 'harvest': null,
  // سوق الديرة (crate label)
  'crate.open': null, 'crate.ok': null,
  // منجم صقّور
  'mine.select': null, 'mine.break': null, 'mine.ok': null,
  // ميزان صقّور
  'scale.add': null, 'scale.remove': null, 'scale.level': null, 'scale.ok': null,
  // منشرة صقّور
  'saw.cut': null, 'saw.ok': null,
  // shared
  'hint': null, 'wrong.soft': null, 'whoosh': null, 'reward.coin': null, 'reward.iron': null, 'reward.wood': null, 'reward.star': null, 'upgrade': null, 'chomp': null,
  // juice + surprises (village taps, station feel)
  'mine.windup': null, 'scale.clack': null, 'saw.slide': null, 'saw.chime': null,
  'chicken.cluck': null, 'palm.rustle': null, 'saq.hello': null, 'pond.splash': null, 'tap.pop': null,
  // the rising chime for first-try answers in a row: 'streak.1' … 'streak.8' (empty → a synth note one step higher each time)
  'streak.1': null, 'streak.2': null, 'streak.3': null, 'streak.4': null, 'streak.5': null, 'streak.6': null, 'streak.7': null, 'streak.8': null
};
// what plays while a slot is empty (the site's existing synth sounds in /play/shared/nx-audio.js) — never a harsh buzzer
const FALLBACK = {
  'plant.ok': 'sfxSuccess', 'crate.ok': 'sfxSuccess', 'mine.ok': 'sfxSuccess', 'scale.ok': 'sfxSuccess', 'saw.ok': 'sfxSuccess', 'mine.break': 'sfxPop', 'scale.level': 'sfxTick',
  'harvest': 'sfxCoin', 'reward.coin': 'sfxCoin', 'reward.iron': 'sfxCoin', 'reward.wood': 'sfxCoin', 'reward.star': 'sfxCoin',
  'mine.select': 'sfxTick', 'scale.add': 'sfxPop', 'scale.remove': 'sfxPop', 'saw.cut': 'sfxWhoosh', 'whoosh': 'sfxWhoosh',
  'hint': 'sfxPop', 'wrong.soft': 'sfxPop', 'upgrade': 'sfxFanfare', 'chomp': 'sfxChomp', 'plant.open': null, 'crate.open': null,
  'mine.windup': 'syn:windup', 'scale.clack': 'syn:clack', 'saw.slide': 'syn:rasp', 'saw.chime': 'syn:chime', 'chicken.cluck': 'syn:cluck', 'palm.rustle': 'syn:rustle',
  'saq.hello': 'syn:hello', 'pond.splash': 'syn:splash', 'tap.pop': 'sfxPop'
};
let NX = null; const cache = {};
export function initAudio(nx) { NX = nx; for (const [k, u] of Object.entries(AUDIO)) if (u) { const a = new Audio(u); a.preload = 'auto'; cache[k] = a; } }
export function sfx(name) {
  try {
    if (NX && NX.isMuted && NX.isMuted()) return;
    const a = cache[name];
    if (a) { const c = a.cloneNode(); c.volume = 0.8; c.play().catch(() => {}); return; }
    const f = FALLBACK[name] !== undefined ? FALLBACK[name] : name;   // legacy names like 'sfxPop' still work
    if (f && f.startsWith('syn:')) return SYN[f.slice(4)] && SYN[f.slice(4)]();
    if (f && NX && NX[f]) NX[f]();
  } catch (e) {}
}
// rising pentatonic chime: step 1, 2, 3… (a file in 'streak.N' replaces the synth note)
export function chime(step) {
  const n = Math.max(1, Math.min(8, step | 0)), k = 'streak.' + n;
  if (cache[k]) return sfx(k);
  tone([0, 2, 4, 7, 9, 12, 14, 16][n - 1], 0.32, 'sine', 0.22, 0.02); tone([0, 2, 4, 7, 9, 12, 14, 16][n - 1] + 12, 0.25, 'triangle', 0.06, 0.03);
}
// ---------- tiny synth for the new slots (soft, short, never harsh) ----------
function ac() { if (!NX || (NX.isMuted && NX.isMuted())) return null; try { const c = NX.audio(); if (c.state === 'suspended') c.resume(); return c; } catch (e) { return null; } }
function tone(semi, dur, type = 'sine', vol = 0.2, delay = 0, base = 659.25, bend = 0) {
  const c = ac(); if (!c) return; const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(base * Math.pow(2, semi / 12), t); if (bend) o.frequency.exponentialRampToValueAtTime(base * Math.pow(2, (semi + bend) / 12), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
}
let NB = null;
function noise(dur, freq, q, vol, delay = 0, type = 'bandpass', sweep) {
  const c = ac(); if (!c) return; const t = c.currentTime + delay;
  if (!NB) { NB = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(); s.buffer = NB; const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q; if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + dur + 0.05);
}
const SYN = {
  cluck: () => { tone(-5, 0.07, 'square', 0.05, 0, 659.25, -4); tone(-3, 0.09, 'square', 0.05, 0.1, 659.25, -6); },
  rustle: () => { noise(0.35, 3500, 0.8, 0.12, 0, 'highpass'); noise(0.25, 5000, 0.6, 0.08, 0.12, 'highpass'); },
  hello: () => { tone(0, 0.18, 'sine', 0.16); tone(7, 0.26, 'sine', 0.16, 0.12); },
  splash: () => { noise(0.3, 1200, 1.2, 0.18, 0, 'bandpass', 400); tone(12, 0.12, 'sine', 0.05, 0.04, 659.25, 7); },
  clack: () => { noise(0.05, 1800, 3, 0.3); tone(-12, 0.06, 'triangle', 0.12, 0, 659.25); },
  windup: () => noise(0.28, 500, 1.5, 0.12, 0, 'bandpass', 1600),
  rasp: () => { for (let i = 0; i < 3; i++) noise(0.09, 2600, 2, 0.12, i * 0.1); },
  chime: () => { tone(4, 0.3, 'sine', 0.16); tone(9, 0.3, 'sine', 0.14, 0.09); tone(16, 0.45, 'sine', 0.12, 0.18); }
};
