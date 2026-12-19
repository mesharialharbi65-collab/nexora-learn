// درس ومرح — shared audio: recorded Saudi voice + soft background music that builds with the child's streak.
// No audio files for music: everything is synthesized with Web Audio (no licences needed).

let ctx = null, master, musicBus, sfxBus, voiceBus;
export function audio(){
  if (!ctx){
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.42; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
    voiceBus = ctx.createGain(); voiceBus.gain.value = 1.15; voiceBus.connect(master);
  }
  return ctx;
}
export function unlock(){ audio(); if (ctx.state === 'suspended') ctx.resume(); }
let muted = false;
export function setMuted(m){ muted = m; audio(); master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05); if (m) stopVoice(); }
export const isMuted = () => muted;

// ---------------- Voice ----------------
const NAMES = [...Array(20).keys()].map(i=>'n'+i)
  .concat([20,30,40,50,60,70,80,90].flatMap(t=>['t'+t,'wt'+t]))
  .concat(['h100','h200','h300','h400','hw100','hw200','hw300','hw400','q','add','sub','mul','div','or',
           'start','p0','p1','p2','p3','p4','p5','wrong','got','from','endgood','endagain',
           'find','intro_balloons','intro_camel','yum','nope','streak3','streak5','timeup','levelup','full','hurry','tryagain']);
const clips = {}; let clipsReady = false, live = [], vtoken = 0, vbase = '../audio';
// التحميل صار على دفعات: مقاطع البداية بس، والباقي (الأرقام) وقت الحاجة أو بالخلفية بهدوء، بدل ~٨٠ طلب مرة وحدة
const CORE = ['start','q','p0','p1','p2','p3','p4','p5','tryagain','wrong','streak3','streak5','timeup','endgood','endagain'];
const pending = {};
function fetchClip(n){
  if (clips[n]) return Promise.resolve(clips[n]);
  if (!pending[n]) pending[n] = fetch(`${vbase}/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(b => ctx.decodeAudioData(b)).then(buf => (clips[n] = buf)).catch(() => { delete pending[n]; return null; });
  return pending[n];
}
let bgStarted = false;
function backgroundLoad(){
  if (bgStarted) return; bgStarted = true;
  const rest = NAMES.filter(n => !clips[n]); let i = 0;
  const next = () => { if (i >= rest.length) return; const n = rest[i++]; fetchClip(n).finally(() => setTimeout(next, 120)); };
  setTimeout(next, 2500);
}
export async function loadVoice(base){
  audio(); vbase = base;
  const got = await Promise.all(CORE.map(fetchClip));
  clipsReady = got.filter(Boolean).length >= CORE.length - 2;
  if (clipsReady) backgroundLoad();
  return clipsReady;
}
// extra recorded clips (e.g. new instruction lines); missing ones are simply skipped
export async function loadClips(base, names){
  audio();
  await Promise.all(names.map(async n => { try{ const r = await fetch(`${base}/${n}.mp3`); if (r.ok) clips[n] = await ctx.decodeAudioData(await r.arrayBuffer()); }catch(e){} }));
}
export const hasClip = n => !!clips[n];
// Saudi line only: plays the recorded clip if we have it, otherwise stays silent (no robotic fallback)
export function sayAr(name, onEnd){ if (clips[name]) speakClips([name], onEnd); else onEnd && setTimeout(onEnd, 50); }
function speakClips(list, onEnd){
  if (muted){ onEnd && setTimeout(onEnd, 300); return; }
  audio(); stopVoice(); musicBus.gain.setTargetAtTime(0.1, ctx.currentTime, 0.08);
  let t = ctx.currentTime + 0.05;
  for (const n of list){ const s = ctx.createBufferSource(); s.buffer = clips[n]; s.connect(voiceBus); s.start(t); live.push(s); t += clips[n].duration - 0.02; }
  setTimeout(() => { musicBus.gain.setTargetAtTime(0.42, ctx.currentTime, 0.25); onEnd && onEnd(); }, (t - ctx.currentTime) * 1000 + 80);
}
export function voiceOut(){ audio(); return voiceBus; }
export function duck(on){ audio(); musicBus.gain.setTargetAtTime(on ? 0.1 : 0.42, ctx.currentTime, 0.1); }

export function numClips(n){
  if (typeof n !== 'number') return [];
  n = Math.round(n);
  if (n === 0) return ['n0'];
  if (n < 0 || n > 499) return [];
  const out = [], h = Math.floor(n/100), r = n % 100;
  if (h) out.push((r ? 'hw' : 'h') + h*100);
  if (r){ if (r < 20) out.push('n'+r); else { const u = r%10, t = r-u; if (u) out.push('n'+u,'wt'+t); else out.push('t'+t); } }
  return out;
}
let deviceVoice = null;
function pickDeviceVoice(){
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang));
  const sc = v => (/SA/i.test(v.lang)?100:0) + (/hamed|maged/i.test(v.name)?30:0) + (/natural|online|enhanced/i.test(v.name)?15:0);
  deviceVoice = vs.sort((a,b)=>sc(b)-sc(a))[0] || null;
}
if ('speechSynthesis' in window){ pickDeviceVoice(); speechSynthesis.onvoiceschanged = pickDeviceVoice; }

export function stopVoice(){
  vtoken++; live.forEach(s => { try{ s.stop(); }catch(e){} }); live = [];
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (musicBus) musicBus.gain.setTargetAtTime(0.42, ctx.currentTime, 0.2);
}
// list: clip names, '|' = short pause. text: fallback for the device voice.
export function speak(list, text, onEnd, _retry){
  let done = false; const fin = () => { if (!done){ done = true; if (musicBus) musicBus.gain.setTargetAtTime(0.42, ctx.currentTime, 0.25); onEnd && onEnd(); } };
  if (muted){ setTimeout(fin, 1200); return; }
  audio(); stopVoice();
  musicBus.gain.setTargetAtTime(0.1, ctx.currentTime, 0.08); // duck the music under the voice
  // مقاطع معروفة بس ما تحمّلت للحين: نجيبها الحين (بحد أقصى ثانية ونص) وبعدين نتكلم
  const missing = clipsReady && list && !_retry ? list.filter(x => x !== '|' && !clips[x] && NAMES.includes(x)) : [];
  if (missing.length){
    const my = vtoken;
    Promise.race([Promise.all(missing.map(fetchClip)), new Promise(r => setTimeout(r, 1500))]).then(() => {
      if (my !== vtoken){ fin(); return; }
      musicBus.gain.setTargetAtTime(0.42, ctx.currentTime, 0.01); speak(list, text, onEnd, true);
    });
    return;
  }
  if (clipsReady && list && list.length && list.every(x => x === '|' || clips[x])){
    let t = ctx.currentTime + 0.06;
    for (const n of list){
      if (n === '|'){ t += 0.3; continue; }
      const s = ctx.createBufferSource(); s.buffer = clips[n]; s.connect(voiceBus); s.start(t); live.push(s);
      t += clips[n].duration - 0.02;
    }
    setTimeout(fin, (t - ctx.currentTime) * 1000 + 80);
    return;
  }
  if (window.dmAllowDeviceVoice && 'speechSynthesis' in window && text){   // recorded Saudi teacher only: no computer voice
    const u = new SpeechSynthesisUtterance(text);
    u.lang = deviceVoice ? deviceVoice.lang : 'ar-SA'; if (deviceVoice) u.voice = deviceVoice; u.rate = 0.9;
    u.onend = fin; u.onerror = fin; setTimeout(fin, 7000);
    speechSynthesis.speak(u);
  } else setTimeout(fin, 1200);
}
export function questionClips(a, op, b){ return ['q', ...numClips(a), op, ...numClips(b)]; }
export const praiseClip = i => 'p' + (i % 6);

// ---------------- Instruments ----------------
const D4 = 293.66;
const HIJAZ = [0,1,4,5,7,8,10,12,13,16,17,19];          // D Eb F# G A Bb C D' ...
const f = (deg, oct=0) => D4 * Math.pow(2, (HIJAZ[((deg%7)+7)%7] + 12*(Math.floor(deg/7)+oct))/12);

function env(g, t, a, peak, d){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t+a); g.gain.exponentialRampToValueAtTime(0.0001, t+a+d); }
function noiseBuf(){ const b = ctx.createBuffer(1, ctx.sampleRate*0.5, ctx.sampleRate); const d = b.getChannelData(0); for (let i=0;i<d.length;i++) d[i]=Math.random()*2-1; return b; }
let NOISE = null;
function noise(t, dur, type, freq, q, vol, out){
  NOISE = NOISE || noiseBuf();
  const s = ctx.createBufferSource(); s.buffer = NOISE;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
  const g = ctx.createGain(); env(g, t, 0.002, vol, dur);
  s.connect(fl).connect(g).connect(out); s.start(t); s.stop(t+dur+0.05);
}
// darbuka: doum (deep) and tak (crisp)
function doum(t, v=1, out=musicBus){
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type='sine';
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(70, t+0.18);
  env(g, t, 0.004, 0.55*v, 0.28); o.connect(g).connect(out); o.start(t); o.stop(t+0.35);
}
function tak(t, v=1, out=musicBus){ noise(t, 0.06, 'bandpass', 3200, 1.2, 0.35*v, out); }
function riq(t, v=1){ noise(t, 0.05, 'highpass', 7000, 0.7, 0.12*v, musicBus); }
function clap(t, v=1, out=musicBus){ for (let k=0;k<3;k++) noise(t+k*0.011, 0.09, 'bandpass', 1400, 0.8, 0.3*v, out); }
// oud/qanun-like pluck
function pluck(freq, t, dur=0.35, vol=0.18, out=musicBus, type='sawtooth'){
  const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  fl.type = 'lowpass'; fl.frequency.setValueAtTime(freq*6, t); fl.frequency.exponentialRampToValueAtTime(freq*1.2, t+dur);
  env(g, t, 0.005, vol, dur); o.connect(fl).connect(g).connect(out); o.start(t); o.stop(t+dur+0.05);
}
function bell(freq, t, vol=0.2, out=sfxBus){
  [1, 2.01, 3.03].forEach((m,i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type='sine'; o.frequency.value = freq*m; env(g, t, 0.003, vol/(i+1.5), 0.6/(i+1)); o.connect(g).connect(out); o.start(t); o.stop(t+0.8); });
}

// ---------------- Music: soft background, 4 levels that build with the child's streak ----------------
// warm electric-piano chords + round bass; level 1 adds a soft beat, 2 a gentle bell melody, 3 a light shaker.
// The child (or parent) can turn the music off with the 🎵 button; the choice is remembered on this device.
const MUSIC_KEY = 'nx_music';
let musicOn = true; try{ musicOn = localStorage.getItem(MUSIC_KEY) !== 'off'; }catch(e){}
export const isMusicOn = () => musicOn;
export function setMusicOn(on){
  musicOn = !!on; try{ localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off'); }catch(e){}
  if (!on){ const keep = wanted; stopMusic(); wanted = keep; } else if (wanted) startMusic(wanted);
  paintMusicBtn();
}
let musicBtn = null;
function paintMusicBtn(){ if (musicBtn){ musicBtn.textContent = musicOn ? '🎵' : '🔕'; musicBtn.title = musicOn ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى'; musicBtn.setAttribute('aria-label', musicBtn.title); musicBtn.style.opacity = musicOn ? '1' : '.75'; } }
function ensureMusicBtn(){
  if (musicBtn || typeof document === 'undefined' || !document.body) return;
  musicBtn = document.createElement('button'); musicBtn.type = 'button'; musicBtn.id = 'nxMusicBtn';
  musicBtn.style.cssText = 'position:fixed;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:9999;width:46px;height:46px;border-radius:50%;border:2px solid rgba(74,42,18,.85);background:rgba(255,255,255,.92);font-size:22px;line-height:1;box-shadow:0 3px 0 rgba(74,42,18,.6);cursor:pointer;-webkit-tap-highlight-color:transparent';
  musicBtn.onclick = e => { e.stopPropagation(); setMusicOn(!musicOn); };
  document.body.appendChild(musicBtn); paintMusicBtn();
}
const NOTE = m => 440 * Math.pow(2, (m - 69) / 12);
// Cmaj9 – Am9 – Fmaj7 – G6sus: calm and bright, never tense
const CHORDS = [[48, 64, 67, 71, 74], [45, 64, 67, 72, 76], [41, 64, 69, 72, 76], [43, 62, 67, 71, 74]];
const TUNE = [ // gentle pentatonic phrases over the chords (MIDI notes, null = rest), 8 steps per bar
  [76, null, 79, null, 81, null, 79, null], [76, null, null, 74, 72, null, null, null],
  [72, null, 74, null, 76, null, 79, null], [81, null, 79, null, 76, null, null, null]
];
let playing = false, level = 0, target = 0, step = 0, nextT = 0, timer = null, bar = 0, wanted = null;
function epiano(freq, t, dur, vol){
  const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1400; fl.Q.value = 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(vol * 0.45, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  [[1, 'sine', 1], [2, 'sine', 0.18], [1.003, 'triangle', 0.25]].forEach(([m, type, a]) => {
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = freq * m; og.gain.value = a;
    o.connect(og).connect(fl); o.start(t); o.stop(t + dur + 0.1);
  });
  fl.connect(g).connect(musicBus);
}
function softBass(freq, t, dur){
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(musicBus); o.start(t); o.stop(t + dur + 0.05);
}
function softKick(t){
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
  env(g, t, 0.004, 0.22, 0.22); o.connect(g).connect(musicBus); o.start(t); o.stop(t + 0.3);
}
function chime(freq, t, vol){
  [1, 3.0].forEach((m, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = freq * m; env(g, t, 0.006, vol / (i ? 6 : 1), i ? 0.4 : 1.1); o.connect(g).connect(musicBus); o.start(t); o.stop(t + 1.3); });
}
export function setIntensity(l){ target = Math.max(0, Math.min(3, l)); }
export function startMusic(opts={}){
  audio(); wanted = opts; ensureMusicBtn();
  if (!musicOn || playing) return;
  playing = true; level = target = Math.min(opts.level || 0, opts.calm ? 1 : 3); step = 0; bar = 0; nextT = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 25);
}
export function stopMusic(){ playing = false; wanted = null; clearInterval(timer); }
function schedule(){
  if (!playing) return;
  const sd = 60 / 76 / 2;           // 76 bpm, eighth notes
  while (nextT < ctx.currentTime + 0.15){
    const s = step % 8, t = nextT;
    if (s === 0){ level = target; bar++; }
    const L = level, ch = CHORDS[bar % 4];
    if (s === 0){ ch.slice(1).forEach((m, i) => epiano(NOTE(m), t + i * 0.012, sd * 8 * 0.98, 0.028)); softBass(NOTE(ch[0]), t, sd * 3.5); }
    if (s === 4) softBass(NOTE(ch[0] + 7), t, sd * 3);
    if (L >= 1 && (s === 0 || s === 4)) softKick(t);
    if (L >= 1 && (s === 2 || s === 6)) noise(t, 0.05, 'highpass', 8000, 0.5, 0.035, musicBus);
    if (L >= 2){ const n = TUNE[bar % 4][s]; if (n) chime(NOTE(n), t, 0.045); }
    if (L >= 3) noise(t + sd / 2, 0.03, 'highpass', 9500, 0.4, 0.02, musicBus);
    nextT += sd; step++;
  }
}

// ---------------- Stingers ----------------
// صقّور الصغير في الشريط السفلي يتفاعل مع اللعب: صح ← يحتفل، سلسلة ← يقفز، غلط ← يزعل شوي
let buddyMod = null, buddyT = 0, buddyStreak = 0;
if (typeof addEventListener === 'function') addEventListener('dm-level', e => {
  const b = document.getElementById('nxBuddy'); if (!b) return;
  let t = document.getElementById('nxLv'); if (!t){ t = document.createElement('div'); t.id = 'nxLv'; t.setAttribute('role', 'status'); t.style.cssText = 'position:fixed;left:50%;bottom:calc(var(--nxbar,64px) + 8px);transform:translateX(-50%);background:#2A1708;color:#fff;font:800 15px Tajawal,sans-serif;padding:8px 14px;border-radius:999px;z-index:9991;transition:opacity .25s;direction:rtl;white-space:nowrap'; document.body.appendChild(t); }
  const up = e.detail.dir > 0; t.textContent = up ? `⬆️ أسئلة أصعب شوي — المستوى ${'١٢٣'[e.detail.level - 1]}` : `⬇️ نهدّيها شوي — المستوى ${'١٢٣'[e.detail.level - 1]}`;
  t.style.opacity = '1'; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = '0', 2200);
});
function buddy(pose){
  const el = document.getElementById('nxBuddy'); if (!el) return;
  const draw = p => { if (buddyMod) el.innerHTML = buddyMod.falcon({ pose: p, size: 50, static: matchMedia('(prefers-reduced-motion: reduce)').matches }); };
  if (!buddyMod){ import('./mascot.js?v=21').then(m => { buddyMod = m; draw(pose); }).catch(() => {}); return; }
  draw(pose); clearTimeout(buddyT);
  if (pose !== 'idle') buddyT = setTimeout(() => draw('idle'), pose === 'sad' ? 1700 : 1500);
}
export function sfxSuccess(big=false){
  buddyStreak++; buddy(big || buddyStreak >= 3 ? 'jump' : 'celebrate'); try{ dispatchEvent(new CustomEvent('dm-answer', { detail: { ok: true } })); }catch(e){}
  if (muted) return; audio(); const t = ctx.currentTime + 0.01;
  [0,2,4,7].forEach((d,i) => bell(f(d,1), t + i*0.07, 0.22));
  clap(t+0.3, 0.8, sfxBus);
  if (big) [7,9,11,14].forEach((d,i) => bell(f(d,1), t + 0.32 + i*0.07, 0.2));
}
export function sfxFail(){
  buddyStreak = 0; buddy('sad'); try{ dispatchEvent(new CustomEvent('dm-answer', { detail: { ok: false } })); }catch(e){}
  if (muted) return; audio(); const t = ctx.currentTime + 0.01;
  // gentle "wah-wah" — friendly, not scary
  [[220,207],[207,196],[196,174]].forEach(([a,b],i) => {
    const o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type='sawtooth'; o.frequency.setValueAtTime(a, t+i*0.22); o.frequency.linearRampToValueAtTime(b, t+i*0.22+0.2);
    fl.type='lowpass'; fl.frequency.setValueAtTime(400, t+i*0.22); fl.frequency.linearRampToValueAtTime(1400, t+i*0.22+0.1); fl.frequency.linearRampToValueAtTime(500, t+i*0.22+0.2);
    env(g, t+i*0.22, 0.02, 0.12, i===2 ? 0.45 : 0.2); o.connect(fl).connect(g).connect(sfxBus); o.start(t+i*0.22); o.stop(t+i*0.22+0.6);
  });
}
export function sfxFanfare(){
  if (muted) return; audio(); const t = ctx.currentTime + 0.05;
  const seq = [0,2,4,7,4,7,9,11,14];
  seq.forEach((d,i) => { pluck(f(d), t+i*0.11, 0.4, 0.16, sfxBus); bell(f(d,1), t+i*0.11, 0.1); });
  for (let k=0;k<8;k++){ clap(t + 1.0 + k*0.12, 0.8, sfxBus); if (k%2===0) doum(t+1.0+k*0.12, 1, sfxBus); else tak(t+1.0+k*0.12, 1, sfxBus); }
  [0,4,7,14].forEach(d => pluck(f(d), t+2.0, 1.2, 0.12, sfxBus, 'triangle'));
}
export function sfxPop(){ if (muted) return; audio(); const t = ctx.currentTime; noise(t, 0.09, 'bandpass', 1800, 0.6, 0.6, sfxBus); bell(f(4,1), t+0.02, 0.08); }
export function sfxCoin(){ if (muted) return; audio(); const t = ctx.currentTime; bell(f(7,1), t, 0.12); bell(f(9,1), t+0.06, 0.1); }
export function sfxChomp(){ if (muted) return; audio(); const t = ctx.currentTime; for (let k=0;k<3;k++) noise(t+k*0.14, 0.07, 'lowpass', 700, 1, 0.5, sfxBus); }
export function sfxWhoosh(){ if (muted) return; audio(); const t = ctx.currentTime; NOISE = NOISE || noiseBuf(); const s = ctx.createBufferSource(); s.buffer = NOISE; const fl = ctx.createBiquadFilter(); fl.type='bandpass'; fl.Q.value=2; fl.frequency.setValueAtTime(400,t); fl.frequency.exponentialRampToValueAtTime(3000,t+0.25); const g = ctx.createGain(); env(g,t,0.05,0.25,0.25); s.connect(fl).connect(g).connect(sfxBus); s.start(t); s.stop(t+0.4); }
export function sfxTick(){ if (muted) return; audio(); tak(ctx.currentTime, 0.5, sfxBus); }

// ---------------- Shared question maker ----------------
const rnd = (a,b) => a + Math.floor(Math.random()*(b-a+1));
export const shuffle = a => { for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
export const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const SYM = {add:'+', sub:'−', mul:'×', div:'÷'};
export const WORD = {add:'زائد', sub:'ناقص', mul:'ضرب', div:'تقسيم'};
// op: add|sub|mul|div|mix|count ; lv 1..3 ; n = how many choices
export function makeQuestion(opSel, lv, n=3){
  if (opSel === 'count'){ // number recognition for little ones
    const ans = rnd(0, [10, 20, 50][lv-1]);
    const set = new Set([ans]); while (set.size < n) set.add(rnd(0, [10,20,50][lv-1]));
    return {op:'count', ans, options: shuffle([...set]), text:`${ar(ans)}`, clips: ['find', ...numClips(ans)], speech:`دوّر على ${ans}`};
  }
  const op = opSel === 'mix' ? ['add','sub','mul','div'][rnd(0,3)] : opSel;
  let a,b,ans;
  if (op==='add'){ const m=[10,50,200][lv-1]; a=rnd(1,m); b=rnd(1,m); ans=a+b; }
  else if (op==='sub'){ const m=[10,50,200][lv-1]; a=rnd(2,m); b=rnd(1,a); ans=a-b; }
  else if (op==='mul'){ const m=[5,10,12][lv-1]; a=rnd(lv===3?3:1,m); b=rnd(lv===3?3:1,m); ans=a*b; }
  else { const m=[5,10,12][lv-1]; b=rnd(lv===1?1:2,m); ans=rnd(1,m); a=b*ans; }
  const set = new Set([ans]);
  const cand = shuffle([ans+1, ans-1, ans+2, ans-2, ans+10, ans-10, ans+3, ans-3, ...(op==='mul'?[a*(b+1), a*(b-1)]:[])]);
  for (const c of cand){ if (set.size>=n) break; if (c>=0) set.add(c); }
  while (set.size<n) set.add(ans + rnd(4, 12));
  return {op, a, b, ans, options: shuffle([...set]), text:`${ar(a)} ${SYM[op]} ${ar(b)} = ؟`,
          clips: questionClips(a, op, b), speech:`كم تطلع ${a} ${WORD[op]} ${b}؟`};
}
export { rnd };

// ---------- a way out of every game: an exit button (top right) that asks once, then goes back to the games page ----------
(function exitButton(){
  if (typeof document === 'undefined') return;
  const GAMES = ['teams','quiz','falcon','falcon-en','lab','balloons','camel','runner','english','puzzle','spell','memory','tower','code','detective','treasure','workshop','path','race','town'];
  const dir = location.pathname.split('/').filter(Boolean).slice(-1)[0] === 'index.html' ? location.pathname.split('/').filter(Boolean).slice(-2)[0] : location.pathname.split('/').filter(Boolean).slice(-1)[0];
  if (!GAMES.includes(dir)) return;
  const go = () => { try{ stopMusic(); }catch(e){} try{ speechSynthesis.cancel(); }catch(e){} location.href = '../games/'; };
  const mount = () => {
    if (document.getElementById('nxExit')) return;
    const st = document.createElement('style');
    st.textContent = `#nxExit{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:10000;width:54px;height:54px;border-radius:50%;border:2px solid rgba(74,42,18,.85);background:#FF6B5B;color:#fff;font:800 11px Tajawal,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;box-shadow:0 3px 0 rgba(74,42,18,.6);cursor:pointer;-webkit-tap-highlight-color:transparent}
#nxExit b{font-size:20px;line-height:1}
#nxExit:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(74,42,18,.6)}
#nxExitSheet{position:fixed;inset:0;z-index:10001;background:rgba(27,20,66,.55);display:flex;align-items:center;justify-content:center;direction:rtl;font-family:Tajawal,sans-serif;animation:nxf .15s}
#nxExitSheet .c{background:#fff;color:#2A1708;border-radius:24px;padding:22px;width:min(92vw,340px);text-align:center;box-shadow:0 30px 60px -20px rgba(0,0,0,.5)}
#nxExitSheet h3{margin:0 0 6px;font-size:22px}#nxExitSheet p{margin:0 0 16px;opacity:.75;font-weight:700}
#nxExitSheet .r{display:flex;gap:10px}#nxExitSheet button{flex:1;border:0;border-radius:14px;padding:12px;font:800 17px Tajawal,sans-serif;cursor:pointer}
#nxExitSheet .y{background:#FF6B5B;color:#fff;box-shadow:0 4px 0 #C9463A}#nxExitSheet .n{background:#F6E6CB;color:#2A1708;box-shadow:0 4px 0 #D6D0F0}
@keyframes nxf{from{opacity:0}}`;
    document.head.appendChild(st);
    const b = document.createElement('button'); b.type = 'button'; b.id = 'nxExit';
    b.innerHTML = '<b>✕</b><span>خروج</span>'; b.setAttribute('aria-label', 'اطلع من اللعبة');
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.onclick = e => {
      e.stopPropagation(); e.preventDefault();
      const sh = document.createElement('div'); sh.id = 'nxExitSheet';
      sh.innerHTML = '<div class="c"><h3>تبي تطلع من اللعبة؟</h3><p>بترجع لصفحة الألعاب.</p><div class="r"><button class="y" type="button">إيه، اطلع</button><button class="n" type="button">لا، أكمّل</button></div></div>';
      sh.addEventListener('pointerdown', ev => ev.stopPropagation());
      sh.querySelector('.y').onclick = go;
      sh.querySelector('.n').onclick = () => sh.remove();
      sh.onclick = ev => { if (ev.target === sh) sh.remove(); };
      document.body.appendChild(sh);
    };
    document.body.appendChild(b);
  };
  // ---------- شريط الألعاب الموحّد: الأزرار العامة في شريط سفلي ثابت، واللعبة فوقه وما يتداخلون ----------
  const BAR = 64;
  const barCss = () => { if (document.getElementById('nxBarCss')) return; const st = document.createElement('style'); st.id = 'nxBarCss'; st.textContent = `
:root{--nxbar:calc(${BAR}px + env(safe-area-inset-bottom,0px))}
#nxBar{position:fixed;left:0;right:0;bottom:0;height:var(--nxbar);padding:0 10px env(safe-area-inset-bottom,0px);z-index:9990;display:flex;align-items:center;gap:8px;direction:ltr;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-top:1px solid rgba(74,42,18,.12);box-shadow:0 -6px 18px -10px rgba(74,42,18,.35)}
#nxBar .sp{flex:1;display:flex;justify-content:center;align-self:flex-end;height:100%;overflow:visible}#nxBuddy{display:block;width:50px;margin-top:-10px;pointer-events:none}#nxBuddy svg{display:block}#nxBar .l,#nxBar .r{display:flex;gap:8px;align-items:center}
#nxBar #nxMusicBtn,#nxBar #nxReplay,#nxBar #nxExit{position:static!important;left:auto!important;right:auto!important;bottom:auto!important;margin:0!important;width:48px!important;height:48px!important;box-shadow:0 3px 0 rgba(74,42,18,.35)!important}
#nxBar #nxReplay{width:auto!important;min-width:64px;padding:0 10px!important;border-radius:16px!important;flex-direction:row!important;gap:6px!important;font-size:13px!important}
#nxBar #nxExit{border-radius:16px!important;flex-direction:row!important;gap:4px;width:auto!important;padding:0 12px!important;font-size:13px!important}
body{padding-bottom:var(--nxbar)}
@media (prefers-reduced-motion:reduce){#nxBar *{animation:none!important}}`; document.head.appendChild(st); };
  const ours = el => el.closest && (el.closest('#nxBar') || el.closest('#nxExitSheet') || el.closest('.dmr') || el.closest('.dm-toast'));
  function layout(){
    let bar = document.getElementById('nxBar');
    if (!bar){ barCss(); bar = document.createElement('div'); bar.id = 'nxBar'; bar.innerHTML = '<span class="l"></span><span class="sp"><span id="nxBuddy" aria-hidden="true"></span></span><span class="r"></span>'; document.body.appendChild(bar); buddy('idle'); }
    const L = bar.querySelector('.l'), R = bar.querySelector('.r');
    ['nxMusicBtn', 'nxReplay'].forEach(id => { const e = document.getElementById(id); if (e && e.parentNode !== L) L.appendChild(e); });
    const x = document.getElementById('nxExit'); if (x && x.parentNode !== R) R.appendChild(x);
    const H = innerHeight;
    for (const el of document.body.querySelectorAll('*')){
      if (el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || ours(el)) continue;
      const cs = getComputedStyle(el); if (cs.position !== 'fixed' || cs.display === 'none') continue;
      if (el.dataset.nxFix) continue;
      const r = el.getBoundingClientRect();
      if (cs.pointerEvents === 'none' && r.height >= H - 4) continue;     // طبقات زينة
      if (r.top <= 2 && r.height >= H - 4){ el.style.bottom = 'var(--nxbar)'; if (cs.height !== 'auto') el.style.height = 'auto'; el.dataset.nxFix = 'full'; }
      else if (r.bottom > H - BAR - 2 && r.height < H * .7){ if (cs.bottom !== 'auto'){ const b = parseFloat(cs.bottom) || 0; el.style.bottom = `calc(${b}px + var(--nxbar))`; } else el.style.translate = '0 calc(-1 * var(--nxbar))'; el.dataset.nxFix = 'up'; }
    }
  }
  const start = () => { layout(); let busy = false; new MutationObserver(() => { if (busy) return; busy = true; setTimeout(() => { busy = false; layout(); }, 300); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] }); addEventListener('resize', () => { document.querySelectorAll('[data-nx-fix]').forEach(e => { delete e.dataset.nxFix; }); layout(); }); };
  if (document.body) mount(); else addEventListener('DOMContentLoaded', mount);
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
})();