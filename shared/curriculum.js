// درس ومرح — المناهج: الصف ← المادة ← الدرس، ومنها تاخذ كل لعبة أسئلتها
import { MATH, numOptions, fmt } from './cur-math.js?v=10';
// العلوم ولغتي مخفية: ما نحمّل ملفاتها (١٥٠ ك.ب) في كل صفحة لين تنفتح
const SCIENCE = {}, ARABIC = {};
import { EN_GRADES } from './en-grades.js?v=9';
import { UNITS as SG1 } from './sg1.js?v=9';
import { BANK } from './bank.js?v=9';

export { fmt };
export const STAGES = [
  {id:'k', name:'روضة', grades:['k1']},
  {id:'p', name:'ابتدائي', grades:['p1','p2','p3','p4','p5','p6']},
  {id:'m', name:'متوسط', grades:['m1','m2','m3']}
];
const ORD = ['أول','ثاني','ثالث','رابع','خامس','سادس'];
export const gradeName = g => g === 'k1' ? 'الروضة' : `${ORD[+g[1] - 1]} ${g[0] === 'p' ? 'ابتدائي' : 'متوسط'}`;
export const gradeShort = g => g === 'k1' ? 'روضة' : '١٢٣٤٥٦'[+g[1] - 1];
export const SEMS = ['كل الفصول', 'الفصل الدراسي الأول', 'الفصل الدراسي الثاني'];
export const SUBJECTS = {
  math:    {name:'رياضيات', color:'#2EC4F1'},
  science: {name:'علوم',    color:'#3DD68C'},
  arabic:  {name:'لغتي',    color:'#FF6B5B'},
  english: {name:'إنجليزي', color:'#FFC93C'}
};

export const enCourse = g => g === 'm1' ? SG1 : (EN_GRADES[g] || SG1);
export const enCourseName = g => `الإنجليزي — ${gradeName(g)}`;
// which subjects a grade has (the kindergarten has no لغتي unit set here)
// الإطلاق: رياضيات وإنجليزي بس (العلوم ولغتي مخفية لين يراجعها معلم)
export const gradeSubjects = g => ['math', 'english'];

// the old general bank becomes a review lesson at the end of primary and intermediate
const REVIEW = {p6:'p', m3:'m'};
const reviewUnit = (g, s) => {
  const st = REVIEW[g]; if (!st || !BANK[s] || !BANK[s][st]) return null;
  return {t:'مراجعة عامة', items: BANK[s][st].map(it => ({q:it.q, o:it.o, a:it.a, e:it.e}))};
};
const half = (i, n) => i < Math.ceil(n / 2) ? 1 : 2;
const asItems = q => (q || []).map(([q, o, e]) => ({q, o, a:0, e}));
const listUnits = (g, s) => {
  if (s === 'math') { const r = reviewUnit(g, 'math'); return [...(MATH[g] || []).map(u => ({t:u.t, sem:u.sem, gen:u.g, items: asItems(u.q)})), ...(r ? [{...r, sem:2}] : [])]; }
  if (s === 'english') { const us = enCourse(g); return us.map((u, i) => ({t:`Unit ${u.n} · ${u.t}`, sem: half(i, us.length), en:u})); }
  const src = s === 'science' ? SCIENCE : ARABIC;
  const list = src[g] || [];
  const r = reviewUnit(g, s);
  return [...list.map((u, i) => ({t:u.t, sem: u.sem || half(i, list.length), items: asItems(u.q)})), ...(r ? [{...r, sem:2}] : [])];
};
export const unitList = (g, s) => listUnits(g, s).map(u => ({t:u.t, sem:u.sem}));
export const unitTitles = (g, s) => listUnits(g, s).map(u => u.t);

// --------- the saved choice (shared by all games) ---------
const KEY = 'nx_sel';
export function getSel(){
  let s; try{ s = JSON.parse(localStorage.getItem(KEY)); }catch(e){}
  s = s || {};
  if (!/^(k1|p[1-6]|m[1-3])$/.test(s.grade)) s.grade = 'p3';
  if (!gradeSubjects(s.grade).includes(s.subject)) s.subject = 'math';
  if (!(s.unit >= -1 && s.unit < listUnits(s.grade, s.subject).length)) s.unit = -1;
  if (![0, 1, 2].includes(s.sem)) s.sem = 0;
  return s;
}
export function setSel(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){} }
export const selLabel = s => `${SUBJECTS[s.subject].name} · ${gradeName(s.grade)}` + (s.unit >= 0 ? ` · ${unitTitles(s.grade, s.subject)[s.unit]}` : s.sem ? ` · ${SEMS[s.sem]}` : '');

const shuffle = a => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mix = it => { const idx = shuffle(it.o.map((_, i) => i)); return {...it, o: idx.map(i => it.o[i]), os: it.os && idx.map(i => it.os[i]), a: idx.indexOf(it.a)}; };

function englishItems(u){
  const out = [], W = u.words;
  W.forEach(w => {
    const others = shuffle(W.filter(x => x !== w)).slice(0, 3);
    if (Math.random() < .5) out.push({q:`وش معنى «${w[0]}»؟`, say:[{k:'meaning'}, {t:w[0]}], o:[w[1], ...others.map(x => x[1])], a:0, e:`${w[0]} = ${w[1]}`, en:true, key:'m:' + w[0]});
    else out.push({q:`كيف تقول «${w[1]}» بالإنجليزي؟`, say:[{k:'howsay'}, {t:w[1]}, {k:'inEnglish'}], o:[w[0], ...others.map(x => x[0])], a:0, e:`${w[1]} = ${w[0]}`, en:true, key:'m:' + w[0]});
  });
  u.gram.forEach(g => out.push({q:g.q, o:g.o.slice(), a:g.a, e:g.e, en:true}));
  return out;
}
function mathItem(gen){
  const q = genAt(gen), o = numOptions(q, 4);
  return {q: q.text, say: q.say, o: o.map(fmt), os: o.map(v => typeof v === 'string' ? [{t: v}] : [{n: v}]), a: o.indexOf(q.ans), e: q.ex || `الجواب: ${fmt(q.ans)}`};
}

// ---------- الصعوبة المتكيّفة (٣ مستويات) ----------
// ٥ صح ورا بعض = نطلع مستوى، غلطتين ورا بعض = ننزل. نختار من بين ٣ أسئلة مولّدة الأسهل/الأوسط/الأصعب حسب المستوى.
let LV = 1, UP = 0, DOWN = 0;
try{ LV = +sessionStorage.getItem('dm_lv') || 1; }catch(e){}
export const level = () => LV;
export function adapt(ok){
  if (ok){ UP++; DOWN = 0; if (UP >= 5 && LV < 3){ LV++; UP = 0; changed(1); } }
  else { DOWN++; UP = 0; if (DOWN >= 2 && LV > 1){ LV--; DOWN = 0; changed(-1); } }
}
function changed(dir){ try{ sessionStorage.setItem('dm_lv', LV); dispatchEvent(new CustomEvent('dm-level', { detail: { level: LV, dir } })); }catch(e){} }
if (typeof addEventListener === 'function') addEventListener('dm-answer', e => adapt(!!(e.detail && e.detail.ok)));
const cx = (text, ans) => { const a = typeof ans === 'number' ? Math.abs(ans) : NaN; return (isFinite(a) ? String(Math.round(a * 100) / 100).replace('.', '').length * 10 + (a % 1 ? 8 : 0) : String(ans).length * 2) + String(text).replace(/[^0-9\u0660-\u0669]/g, '').length; };
const byLevel = list => { const s = list.slice().sort((a, b) => a.c - b.c); return s[LV === 1 ? 0 : LV === 3 ? s.length - 1 : Math.floor(s.length / 2)]; };
const genAt = gen => byLevel([0, 1, 2].map(() => { const q = gen(); return { q, c: cx(q.text, q.ans) }; })).q;

// questions already asked in this visit: a game does not repeat a question until the lesson runs out of new ones
const SEEN = new Set();
const qKey = it => it.key || (it.q + '|' + (it.o ? it.o[it.a] : ''));
const fresh = it => !SEEN.has(qKey(it));
const remember = it => SEEN.add(qKey(it));
// units of the choice: one lesson, the lessons of one semester, or the whole grade
const chosenUnits = sel => {
  const all = listUnits(sel.grade, sel.subject);
  if (sel.unit >= 0 && all[sel.unit]) return [all[sel.unit]];
  const bySem = sel.sem ? all.filter(u => u.sem === sel.sem) : all;
  return bySem.length ? bySem : all;
};

// n multiple-choice questions for the chosen lesson (or lessons), none repeated in this visit while new ones remain
export function questions(sel, n = 10){
  const us = chosenUnits(sel);
  const itemsOf = list => { const f = []; for (const u of list){ if (u.items) f.push(...u.items); if (u.en) f.push(...englishItems(u.en)); } return f; };
  const fixed = itemsOf(us);
  const gens = us.filter(u => u.gen);
  const out = [], inRound = new Set();
  const take = it => { out.push(it); inRound.add(qKey(it)); remember(it); };
  // generated questions share the round with the written ones
  const genShare = gens.length ? (fixed.length ? Math.ceil(n * gens.length / us.length) : n) : 0;
  for (let i = 0; i < genShare; i++){
    const u = gens[i % gens.length]; let it, tries = 0;
    do { it = mathItem(u.gen); } while ((!fresh(it) || inRound.has(qKey(it))) && ++tries < 40);
    if (inRound.has(qKey(it)) && sel.unit >= 0){ let t2 = 0; do { it = mathItem(u.gen); } while (inRound.has(qKey(it)) && ++t2 < 60); }   // درس محدد: نكرر من نفس الدرس بدل ما نجيب أسئلة دروس ثانية
    if (inRound.has(qKey(it)) && sel.unit < 0){   // a small lesson ran out of new numbers: borrow from the other lessons of the grade
      const others = listUnits(sel.grade, sel.subject).filter(x => x.gen && x !== u);
      for (let k = 0; k < 40 && others.length && inRound.has(qKey(it)); k++) it = mathItem(others[Math.floor(Math.random() * others.length)].gen);
      if (inRound.has(qKey(it))) continue;
    }
    take(it);
  }
  // written questions: new ones first, then new ones from the other lessons of the same semester / grade, then the oldest again
  const fill = pool => { for (const it of shuffle(pool.filter(it => fresh(it) && !inRound.has(qKey(it))))){ if (out.length >= n) break; take(it); } };
  fill(fixed);
  if (out.length < n && !gens.length && sel.unit >= 0){
    const all = listUnits(sel.grade, sel.subject), mine = all[sel.unit];
    fill(itemsOf(all.filter(u => u !== mine && u.sem === (mine && mine.sem))));
    if (out.length < n) fill(itemsOf(all.filter(u => u !== mine)));
  }
  if (out.length < n){ fixed.forEach(it => { if (!inRound.has(qKey(it))) SEEN.delete(qKey(it)); }); fill(fixed); }
  if (out.length < n && !gens.length){ const rest = itemsOf(listUnits(sel.grade, sel.subject)); rest.forEach(it => { if (!inRound.has(qKey(it))) SEEN.delete(qKey(it)); }); fill(rest); }
  while (out.length < n && gens.length){ const it = mathItem(gens[out.length % gens.length].gen); if (!inRound.has(qKey(it))) take(it); }
  return shuffle(out).slice(0, n).map(it => mix({...it, en: it.en || false}));
}

// numeric question for the number games (runner, balloons, camel) — always math of the chosen grade, never repeated while new ones exist
export function numQuestion(sel, nOpts = 4){
  const all = (MATH[sel.grade] || MATH.p3).map((u, i) => ({...u, i}));
  const withGen = all.filter(u => u.g);
  let pool = withGen;
  if (sel.subject === 'math' && sel.unit >= 0 && all[sel.unit] && all[sel.unit].g) pool = [all[sel.unit]];
  else if (sel.subject === 'math' && sel.sem){ const p = withGen.filter(u => u.sem === sel.sem); if (p.length) pool = p; }
  let q, tries = 0;
  do { q = genAt(pool[Math.floor(Math.random() * pool.length)].g); } while (SEEN.has('n:' + q.text) && ++tries < 40);
  SEEN.add('n:' + q.text);
  const options = numOptions(q, nOpts);
  return {...q, options, op: q.kind === 'count' ? 'count' : (q.kind || 'other')};
}
// every question of one lesson (math lessons get fresh generated ones), for games that build their own levels
export function unitPool(g, s, i, nGen = 14){
  const u = listUnits(g, s)[i]; if (!u) return [];
  const out = [...(u.items || [])], keys = new Set(out.map(qKey));
  if (u.gen) for (let k = 0, t = 0; k < nGen && t < nGen * 4; t++){ const it = mathItem(u.gen); if (!keys.has(qKey(it))){ keys.add(qKey(it)); out.push(it); k++; } }
  if (u.en) out.push(...englishItems(u.en));
  return out.map(it => mix({...it, en: it.en || false}));
}
export const unitInfo = (g, s) => listUnits(g, s).map((u, i) => ({i, t:u.t, sem:u.sem}));

// one question for the action games (runner, balloons, camel): math stays numeric, every other subject comes as short text answers
const VQ = q => ({say: q.say, o: q.options.map(fmt), os: q.options.map(v => [{n: v}])});
export function playQuestion(sel, nOpts = 4){
  if (sel.subject === 'math'){ const q = numQuestion(sel, nOpts); return {...q, vq: VQ(q)}; }
  const list = questions(sel, 6);
  const len = it => Math.max(...it.o.map(o => o.length));
  const it = list.sort((a, b) => len(a) - len(b))[0];
  const right = it.o[it.a];
  let idx = it.o.map((_, i) => i).filter(i => i !== it.a);
  idx = shuffle(idx).slice(0, nOpts - 1); idx.splice(Math.floor(Math.random() * nOpts), 0, it.a);
  const o = idx.map(i => it.o[i]);
  const vq = {...it, o, os: it.os && idx.map(i => it.os[i]), a: o.indexOf(right)};
  return {text: it.q, options: o, ans: right, op: 'text', kind: 'text', say: it.say, en: it.en, vq, e: it.e};
}
export const mathUnitTitles = g => (MATH[g] || []).map(u => u.t);