// builds audio/v/lines.json: every line the games read, with its clip id, language and the exact text to send to the voice
globalThis.window = globalThis; globalThis.localStorage = {getItem:()=>null, setItem:()=>{}};
const R = '/home/claude/nl-repo/shared/';
const {SCIENCE} = await import(R + 'cur-science.js?v=8');
const {ARABIC} = await import(R + 'cur-arabic.js?v=8');
const {EN_GRADES} = await import(R + 'en-grades.js?v=8');
const {UNITS, fullSentence, PREPS, prepSentence, clipId} = await import(R + 'sg1.js?v=8');
const {BANK} = await import(R + 'bank.js?v=8');
const {MATH} = await import(R + 'cur-math.js?v=8');
const V = await import(R + 'voice.js?v=8');
const {speakAr} = await import(R + 'speech.js?v=8');
const fs = await import('fs');
const EM = new Set(JSON.parse(fs.readFileSync('/home/claude/nl-repo/audio/en/manifest.json')));
const lines = new Map();
const arSay = t => V.spoken(t).replace(/×/g, ' ضرب ').replace(/÷/g, ' تقسيم ').replace(/\+/g, ' زائد ').replace(/[−]/g, ' ناقص ').replace(/=/g, ' يساوي ').replace(/٪/g, ' بالمية').replace(/²/g, ' تربيع').replace(/\s+/g, ' ').trim();
function add(t){
  t = String(t).trim(); if (!t) return;
  const id = V.lineId(t), en = V.isEnText(t);
  if (en && !t.includes('___') && EM.has(clipId(t))) return;   // already recorded (SuperGoal 1)
  if (!lines.has(id)) lines.set(id, {id, lang: en ? 'en' : 'ar', text: en ? V.spoken(t) : arSay(t), src: t});
}
// Arabic questions: only the question is read (options are read for English questions only)
const addQ = (q, o) => { add(speakAr(q)); if (o.some(V.isEnText) || V.isEnText(q)) o.forEach(add); };
for (const S of [SCIENCE, ARABIC]) for (const g in S) for (const u of S[g]) for (const [q, o] of u.q) addQ(q, o);
for (const g in MATH) for (const c of MATH[g]){ for (const [q, o] of (c.q || [])) addQ(q, o); for (const it of (c.pool || [])) if (it.sp) add(it.sp); }
for (const s in BANK) for (const st of ['p','m']) for (const it of BANK[s][st]) addQ(it.q, it.o);
const courses = [...Object.values(EN_GRADES), UNITS];
for (const units of courses) for (const u of units){
  u.words.forEach(w => { add(w[0]); add(w[1]); });
  u.sents.forEach(s => { add(s[0]); add(s[1]); });
  u.gram.forEach(g => { add(g.q); g.o.forEach(add); add(fullSentence(g)); });
}
add('The cat is ___ the box.');
['وش اسم هذي بالإنجليزي؟', 'اسمع، وش الكلمة؟', 'كمّل الجملة صح'].forEach(add);
// short phrases and the extra number clips
const extra = [];
for (const [k, t] of Object.entries(V.FR)) if (!['q','add','sub','mul','div','or','find'].includes(k)) extra.push({id: 'f_' + k, lang: 'ar', text: t});
const H = {500:'خمسمية', 600:'ستمية', 700:'سبعمية', 800:'ثمانمية', 900:'تسعمية'};
for (const [h, t] of Object.entries(H)){ extra.push({id: 'c_h' + h, lang: 'ar', text: t}); extra.push({id: 'c_hw' + h, lang: 'ar', text: t + ' و'}); }
const K = ['ألف','ألفين','ثلاثة آلاف','أربعة آلاف','خمسة آلاف','ستة آلاف','سبعة آلاف','ثمانية آلاف','تسعة آلاف'];
K.forEach((t, i) => { extra.push({id: 'c_k' + (i + 1), lang: 'ar', text: t}); extra.push({id: 'c_kw' + (i + 1), lang: 'ar', text: t + ' و'}); });
const all = [...extra, ...lines.values()];
fs.writeFileSync('/home/claude/nl-repo/audio/v/lines.json', JSON.stringify(all));
const c = l => all.filter(x => x.lang === l);
console.log('lines', all.length, 'ar', c('ar').length, c('ar').reduce((a, x) => a + x.text.length, 0), 'en', c('en').length, c('en').reduce((a, x) => a + x.text.length, 0));
