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
  'hint': null, 'wrong.soft': null, 'whoosh': null, 'reward.coin': null, 'reward.iron': null, 'reward.wood': null, 'reward.star': null, 'upgrade': null, 'chomp': null
};
// what plays while a slot is empty (the site's existing synth sounds in /play/shared/nx-audio.js) — never a harsh buzzer
const FALLBACK = {
  'plant.ok': 'sfxSuccess', 'crate.ok': 'sfxSuccess', 'mine.ok': 'sfxSuccess', 'scale.ok': 'sfxSuccess', 'saw.ok': 'sfxSuccess', 'mine.break': 'sfxPop', 'scale.level': 'sfxTick',
  'harvest': 'sfxCoin', 'reward.coin': 'sfxCoin', 'reward.iron': 'sfxCoin', 'reward.wood': 'sfxCoin', 'reward.star': 'sfxCoin',
  'mine.select': 'sfxTick', 'scale.add': 'sfxPop', 'scale.remove': 'sfxPop', 'saw.cut': 'sfxWhoosh', 'whoosh': 'sfxWhoosh',
  'hint': 'sfxPop', 'wrong.soft': 'sfxPop', 'upgrade': 'sfxFanfare', 'chomp': 'sfxChomp', 'plant.open': null, 'crate.open': null
};
let NX = null; const cache = {};
export function initAudio(nx) { NX = nx; for (const [k, u] of Object.entries(AUDIO)) if (u) { const a = new Audio(u); a.preload = 'auto'; cache[k] = a; } }
export function sfx(name) {
  try {
    if (NX && NX.isMuted && NX.isMuted()) return;
    const a = cache[name];
    if (a) { const c = a.cloneNode(); c.volume = 0.8; c.play().catch(() => {}); return; }
    const f = FALLBACK[name] !== undefined ? FALLBACK[name] : name;   // legacy names like 'sfxPop' still work
    if (f && NX && NX[f]) NX[f]();
  } catch (e) {}
}
