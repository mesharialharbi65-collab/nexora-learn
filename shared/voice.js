// درس ومرح — reads a question and then its options out loud.
// Each piece uses a recorded human clip when there is one (audio/v/, audio/en/, audio/), otherwise the device voice.
// A spoken line is a list of segments:  {t:'text'} recorded text · {k:'key'} short phrase · {n:12.5} number · {p:300} pause (ms)
import * as A from './nx-audio.js?v=26';
import { clipId as enClipId } from './sg1.js?v=21';
import { speakAr, arVoice } from './speech.js?v=21';

// short phrases (Saudi Arabic) used to build math questions and prompts
export const FR = {
  q:'كم تطلع', add:'زائد', sub:'ناقص', mul:'ضرب', div:'تقسيم', or:'ولا', find:'دوّر على',
  eq:'يساوي', x:'س', y:'ص', and:'و', neg:'سالب', point:'فاصلة', in:'في',
  missing1:'كم نضيف على', missing2:'عشان يصير', next:'وش العدد اللي بعدها؟',
  tens:'كم عشرة في العدد', ones:'كم آحاد في العدد', hundredsQ:'وش رقم منزلة المئات في العدد',
  round1:'قرّب العدد', round2:'لأقرب عشرة', half:'كم نص', third:'كم ثلث', quarter:'كم ربع', fifth:'كم خمس',
  perim:'كم محيط مستطيل طوله', area:'كم مساحة مستطيل طوله', width:'وعرضه',
  min1:'كم دقيقة في ساعة؟', min2:'كم دقيقة في ساعتين؟', min3:'كم دقيقة في ثلاث ساعات؟',
  money1:'أوراق من فئة', money2:'ريال، كم المجموع؟',
  open:'قوس', close:'سكّر القوس',
  gcf:'وش القاسم المشترك الأكبر للعددين', lcm:'وش المضاعف المشترك الأصغر للعددين',
  pct:'بالمية من', ratio1:'إلى', ratio2:'تساوي', ratio3:'إلى كم؟',
  mean:'وش المتوسط الحسابي للأعداد', pow:'أس', sq:'تربيع', sqrt:'الجذر التربيعي للعدد',
  whatx:'كم قيمة س؟', ifx:'إذا كانت س تساوي', thenq:'كم تطلع',
  pyth1:'مثلث قائم ساقاه', pyth2:'كم طول الوتر؟',
  slope1:'كم ميل المستقيم اللي يمر بالنقطتين', slope2:'والنقطة',
  fn1:'إذا كانت الدالة تساوي', fn2:'كم قيمتها لما س تساوي',
  sys1:'س زائد ص يساوي', sys2:'و س ناقص ص يساوي',
  quad1:'س تربيع يساوي', quad2:'كم قيمة س الموجبة؟',
  exp1:'قوس س زائد', exp2:'ضرب قوس س زائد', exp3:'كم معامل س؟',
  tri1:'زاويتين في مثلث', tri2:'درجة، كم الزاوية الثالثة؟',
  vol1:'كم حجم صندوق أبعاده',
  meaning:'وش معنى', howsay:'كيف تقول', inEnglish:'بالإنجليزي؟',
  blank:'فراغ',
  after:'وش العدد اللي بعد', before:'وش العدد اللي قبل',
  cmIn:'كم سنتيمتر في', meter:'متر؟', gIn:'كم جرام في', kilo:'كيلوجرام؟', mlIn:'كم مللتر في', liter:'لتر؟', minIn:'كم دقيقة في', hours:'ساعات؟',
  supp:'زاويتان متكاملتان، إحداهما', compl:'زاويتان متتامتان، إحداهما', other:'درجة، كم الثانية؟',
  polySum:'كم مجموع زوايا مضلع عدد أضلاعه', triArea:'كم مساحة مثلث قاعدته', height:'وارتفاعه',
  price:'سعر لعبة', discount:'ريال، وعليها خصم', afterDisc:'بالمية، كم سعرها بعد الخصم؟',
  median:'وش وسيط الأعداد', range:'كم مدى الأعداد', ineq1:'وش أصغر عدد صحيح يحقق', ineq2:'أكبر من',
  fac1:'حلّل: س تربيع زائد', fac2:'وش العدد الناقص في التحليل؟',
  qv1:'إذا كانت الدالة س تربيع زائد', qv2:'س زائد', vx1:'دالة تربيعية: س تربيع زائد', vx2:'س، وش الإحداثي السيني لرأسها؟',
  cube:'كم حجم مكعب طول حرفه', sqArea:'كم مساحة مربع طول ضلعه',
  sim1:'مثلثان متشابهان، أضلاع الأول', sim2:'والضلع المناظر للأول في الثاني', sim3:'كم يناظر الضلع الثاني؟',
  tr1:'نقطة إحداثيها السيني', tr2:'انسحبت', tr3:'وحدات أفقيًا، كم إحداثيها الجديد؟',
  ur1:'أقلام بـ', ur2:'ريال، كم سعر القلم الواحد؟', diam:'كم قطر دائرة نصف قطرها'
};
// clips that already sit in audio/ (recorded earlier)
const ROOT = new Set(['q','add','sub','mul','div','or','find','start','wrong','got','from','full','hurry','levelup','endgood','endagain','tryagain','streak3','streak5',
  ...Array.from({length:20}, (_, i) => 'n' + i), ...[20,30,40,50,60,70,80,90].flatMap(t => ['t' + t, 'wt' + t]),
  ...[100,200,300,400].flatMap(h => ['h' + h, 'hw' + h])]);

// stable id for a recorded line: a_ for Arabic, e_ for English
export const isEnText = t => /[A-Za-z]/.test(t) && !/[؀-ۿ]/.test(t);
const norm = t => t.replace(/_{2,}/g, '___').replace(/\s+/g, ' ').trim();
export function lineId(t){
  t = norm(t); let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++){ h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (isEnText(t) ? 'e_' : 'a_') + h.toString(16).padStart(8, '0');
}
// text as it should be spoken (blanks become a short pause)
export const spoken = t => norm(t).replace(/___/g, '…').replace(/[«»]/g, '');

let base = '../audio', VM = new Set(), EM = new Set(), ready = null;
export function init(dir = '../audio'){
  base = dir;
  ready = ready || Promise.all([
    fetch(`${base}/v/manifest.json`, {cache:'no-cache'}).then(r => r.ok ? r.json() : []).then(a => VM = new Set(a)).catch(() => {}),
    fetch(`${base}/en/manifest.json`, {cache:'no-cache'}).then(r => r.ok ? r.json() : []).then(a => EM = new Set(a)).catch(() => {})
  ]);
  return ready;
}

// number → segments (recorded number clips when they exist)
export function numSegs(n){
  n = Math.round(n * 100) / 100;
  if (n < 0) return [{k:'neg'}, ...numSegs(-n)];
  if (!Number.isInteger(n)){
    const [i, f] = String(n).split('.');
    return [...numSegs(+i), {k:'point'}, ...(f.length === 2 && f[0] === '0' ? [{c:'n0'}] : []), ...numSegs(+f)];
  }
  if (n === 0) return [{c:'n0'}];
  if (n > 9999) return [{say: String(n), lang:'ar'}];
  const out = [], th = Math.floor(n / 1000), rest = n % 1000, h = Math.floor(rest / 100), r = rest % 100;
  if (th) out.push({c: (rest ? 'kw' : 'k') + th});
  if (h) out.push({c: (r ? 'hw' : 'h') + h * 100});
  if (r){ if (r < 20) out.push({c:'n' + r}); else { const u = r % 10, t = r - u; if (u) out.push({c:'n' + u}, {c:'wt' + t}); else out.push({c:'t' + t}); } }
  return out;
}

// resolve one segment to {url} or {tts, lang}
function resolve(s){
  if (s.p) return s;
  if (s.n !== undefined) return numSegs(s.n).map(resolve).flat();
  if (s.say) return {tts: s.say, lang: s.lang || 'ar'};
  if (s.c){ // number clip
    if (ROOT.has(s.c)) return {url: `${base}/${s.c}.mp3`};
    if (VM.has('c_' + s.c)) return {url: `${base}/v/c_${s.c}.mp3`};
    return {tts: cWord(s.c), lang:'ar', num:true};
  }
  if (s.k){
    if (ROOT.has(s.k)) return {url: `${base}/${s.k}.mp3`};
    if (VM.has('f_' + s.k)) return {url: `${base}/v/f_${s.k}.mp3`};
    return {tts: FR[s.k] || s.k, lang:'ar'};
  }
  if (s.t !== undefined){
    const t = String(s.t), en = isEnText(t);
    const id = lineId(t);
    if (VM.has(id)) return {url: `${base}/v/${id}.mp3`};
    if (en){ const e = enClipId(norm(t).replace(/___/g, '').replace(/\s+/g, ' ')); if (EM.has(e) && !t.includes('___')) return {url: `${base}/en/${e}.mp3`}; }
    return {tts: en ? spoken(t) : arVoice(spoken(t)), lang: en ? 'en' : 'ar'};
  }
  return [];
}
// true when every piece of this segment plays a recorded human clip (no device voice)
export async function whenReady(){ await (ready || init()); }
export function recorded(seg){ const r = [seg.mark !== undefined || seg.p ? seg : resolve(seg)].flat(Infinity); return r.every(x => x.url || x.p || x.mark !== undefined); }
// a number clip name → digits for the device voice
function cWord(c){
  const m = c.match(/^(n|t|wt|h|hw|k|kw)(\d+)$/); if (!m) return c;
  const v = +m[2]; return m[1] === 'k' || m[1] === 'kw' ? String(v * 1000) : String(v);
}

// url of a recorded human clip for this exact text (audio/v), or null
export async function clipUrl(t){ await (ready || init()); const id = lineId(String(t)); return VM.has(id) ? `${base}/v/${id}.mp3` : null; }

// ---------- player ----------
let token = 0;
const bufs = new Map();
const load = url => { if (!bufs.has(url)) bufs.set(url, fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => A.audio().decodeAudioData(b))); return bufs.get(url); };
let voices = [];
const pickVoices = () => { if ('speechSynthesis' in window) voices = speechSynthesis.getVoices(); };
if ('speechSynthesis' in window){ pickVoices(); speechSynthesis.addEventListener?.('voiceschanged', pickVoices); }
function ttsVoice(lang){
  const sc = lang === 'en'
    ? v => (/^en-US/i.test(v.lang) ? 100 : /^en/i.test(v.lang) ? 40 : -999) + (/natural|neural|online/i.test(v.name) ? 30 : 0) + (/google us|samantha|aria|jenny/i.test(v.name) ? 20 : 0)
    : v => (/^ar-SA/i.test(v.lang) ? 100 : /^ar/i.test(v.lang) ? 50 : -999) + (/natural|online|neural/i.test(v.name) ? 30 : 0) + (/hamed|maged|zariyah/i.test(v.name) ? 20 : 0);
  return voices.filter(v => sc(v) > 0).sort((a, b) => sc(b) - sc(a))[0] || null;
}
function speakTTS(text, lang, my){
  return new Promise(res => {
    if (!window.dmAllowDeviceVoice || !('speechSynthesis' in window) || my !== token) return res();   // recorded teachers only: no computer voice
    const u = new SpeechSynthesisUtterance(text); const v = ttsVoice(lang);
    u.lang = lang === 'en' ? 'en-US' : 'ar-SA'; if (v) u.voice = v; u.rate = lang === 'en' ? .9 : .95;
    let done = false; const fin = () => { if (!done){ done = true; res(); } };
    u.onend = fin; u.onerror = fin; setTimeout(fin, 2500 + text.length * 120);
    speechSynthesis.speak(u);
  });
}
async function playUrl(url, my){
  try{
    const b = await load(url); if (my !== token) return;
    const ctx = A.audio(); if (ctx.state === 'suspended') await ctx.resume();
    await new Promise(res => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(A.voiceOut()); s.onended = res; s.start(); live.push(s); setTimeout(res, b.duration * 1000 + 300); });
  }catch(e){}
}
let live = [];
const wait = ms => new Promise(r => setTimeout(r, ms));

// plays segments in order; neighbouring device-voice pieces of the same language are said in one go
export async function play(segs, opts = {}){
  stop(); const my = ++token;
  if (A.isMuted()) { opts.onEnd && opts.onEnd(); return; }
  await (ready || init());
  const flat = segs.map(x => x.mark !== undefined ? x : resolve(x)).flat(Infinity);
  const merged = [];
  for (const s of flat){
    const last = merged[merged.length - 1];
    if (s.tts && last && last.tts && last.mark === undefined && last.lang === s.lang) last.tts += (s.num || last.num ? ' ' : '، ') + s.tts;
    else merged.push({...s});
  }
  A.duck(true);
  for (const s of merged){
    if (my !== token) return;
    if (s.mark !== undefined){ opts.onMark && opts.onMark(s.mark); continue; }
    if (s.p) await wait(s.p);
    else if (s.url) await playUrl(s.url, my);
    else if (s.tts) await speakTTS(s.tts, s.lang, my);
    if (opts.onStep) opts.onStep(s);
  }
  if (my === token){ A.duck(false); opts.onEnd && opts.onEnd(); }
}
export function stop(){
  token++; live.forEach(s => { try{ s.stop(); }catch(e){} }); live = [];
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// question segments and option segments of a question object
export const qSegs = q => q.say || [{t: speakAr(q.q)}];
export const oSegs = (q, i) => (q.os && q.os[i]) || [{t: q.o[i]}];
// is this an English question? (English subject, or English words in the question / options)
export const isEnglishQ = q => !!(q.en || isEnText(String(q.q || '')) || (q.o || []).some(o => isEnText(String(o))));
// read the question; for English questions also read each option. onOption(i) fires as option i starts (-1 at the end)
export function readQ(q, opts = {}){
  last = {q, opts}; replayButton();
  const segs = [...qSegs(q)];
  const withOpts = opts.options !== undefined ? opts.options : isEnglishQ(q);
  if (withOpts) q.o.forEach((_, i) => segs.push({p: 450}, {mark: i}, ...oSegs(q, i)));
  segs.push({mark: -1});
  return play(segs, {onEnd: opts.onEnd, onMark: opts.onOption});
}

// ---------- "hear it again": a button that reads the last question again, with all its answers and longer pauses ----------
let last = null, rbtn = null;
export function replay(){
  if (!last) return;
  const {q, opts} = last;
  A.unlock && A.unlock();
  const segs = [...qSegs(q)];
  (q.o || []).forEach((_, i) => segs.push({p: 650}, {mark: i}, ...oSegs(q, i)));
  segs.push({mark: -1});
  if (rbtn) rbtn.classList.add('on');
  return play(segs, {onMark: opts.onOption, onEnd: () => { rbtn && rbtn.classList.remove('on'); }});
}
export const forgetQ = () => { last = null; if (rbtn) rbtn.style.display = 'none'; };
function replayButton(){
  if (typeof document === 'undefined') return;
  if (!rbtn){
    const st = document.createElement('style');
    st.textContent = `#nxReplay{position:fixed;left:66px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:9999;width:54px;height:54px;padding:0;border-radius:50%;flex-direction:column;justify-content:center;gap:0;line-height:1;border:2px solid rgba(74,42,18,.85);background:#FFC93C;color:#4A2A12;font:800 11px Tajawal,sans-serif;display:flex;align-items:center;box-shadow:0 3px 0 rgba(74,42,18,.6);cursor:pointer;-webkit-tap-highlight-color:transparent;direction:rtl}
#nxReplay:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(74,42,18,.6)}
#nxReplay.on{animation:nxrp 1s ease-in-out infinite}
@keyframes nxrp{50%{transform:scale(1.07)}}`;
    document.head.appendChild(st);
    rbtn = document.createElement('button'); rbtn.type = 'button'; rbtn.id = 'nxReplay';
    rbtn.innerHTML = '<span style="font-size:21px">🔊</span><span>إعادة</span>';
    rbtn.setAttribute('aria-label', 'اسمع السؤال والأجوبة مرة ثانية');
    rbtn.addEventListener('pointerdown', e => e.stopPropagation());
    rbtn.onclick = e => { e.stopPropagation(); e.preventDefault(); replay(); };
    document.body.appendChild(rbtn);
  }
  rbtn.style.display = '';
}