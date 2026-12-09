// Nexora Learn — المناهج: الصف ← المادة ← الدرس، ومنها تاخذ كل لعبة أسئلتها
import { MATH, numOptions, fmt } from './cur-math.js?v=6';
import { SCIENCE } from './cur-science.js?v=6';
import { ARABIC } from './cur-arabic.js?v=6';
import { EN_GRADES } from './en-grades.js?v=6';
import { UNITS as SG1 } from './sg1.js?v=6';
import { BANK } from './bank.js?v=6';

export { fmt };
export const STAGES = [
  {id:'p', name:'ابتدائي', grades:['p1','p2','p3','p4','p5','p6']},
  {id:'m', name:'متوسط', grades:['m1','m2','m3']}
];
const ORD = ['أول','ثاني','ثالث','رابع','خامس','سادس'];
export const gradeName = g => `${ORD[+g[1] - 1]} ${g[0] === 'p' ? 'ابتدائي' : 'متوسط'}`;
export const gradeShort = g => '١٢٣٤٥٦'[+g[1] - 1];
export const SUBJECTS = {
  math:    {name:'رياضيات', color:'#2EC4F1'},
  science: {name:'علوم',    color:'#3DD68C'},
  arabic:  {name:'لغتي',    color:'#FF6B5B'},
  english: {name:'إنجليزي', color:'#FFC93C'}
};

export const enCourse = g => g === 'm1' ? SG1 : (EN_GRADES[g] || SG1);
export const enCourseName = g => g === 'm1' ? 'SuperGoal 1 — أول متوسط' : gradeName(g);

// the old general bank becomes a review lesson at the end of primary and intermediate
const REVIEW = {p6:'p', m3:'m'};
const reviewUnit = (g, s) => {
  const st = REVIEW[g]; if (!st || !BANK[s] || !BANK[s][st]) return null;
  return {t:'مراجعة عامة', items: BANK[s][st].map(it => ({q:it.q, o:it.o, a:it.a, e:it.e}))};
};
const listUnits = (g, s) => {
  if (s === 'math') { const r = reviewUnit(g, 'math'); return [...MATH[g].map(u => ({t:u.t, gen:u.g})), ...(r ? [r] : [])]; }
  if (s === 'english') return enCourse(g).map(u => ({t:`Unit ${u.n} · ${u.ar}`, en:u}));
  const src = s === 'science' ? SCIENCE : ARABIC;
  const r = reviewUnit(g, s);
  return [...src[g].map(u => ({t:u.t, items: u.q.map(([q, o, e]) => ({q, o, a:0, e}))})), ...(r ? [r] : [])];
};
export const unitTitles = (g, s) => listUnits(g, s).map(u => u.t);

// --------- the saved choice (shared by all games) ---------
const KEY = 'nx_sel';
export function getSel(){
  let s; try{ s = JSON.parse(localStorage.getItem(KEY)); }catch(e){}
  s = s || {};
  if (!/^(p[1-6]|m[1-3])$/.test(s.grade)) s.grade = 'p3';
  if (!SUBJECTS[s.subject]) s.subject = 'math';
  if (!(s.unit >= -1 && s.unit < listUnits(s.grade, s.subject).length)) s.unit = -1;
  return s;
}
export function setSel(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); }catch(e){} }
export const selLabel = s => `${SUBJECTS[s.subject].name} · ${gradeName(s.grade)}` + (s.unit >= 0 ? ` · ${unitTitles(s.grade, s.subject)[s.unit]}` : '');

const shuffle = a => { for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mix = it => { const idx = shuffle(it.o.map((_, i) => i)); return {...it, o: idx.map(i => it.o[i]), os: it.os && idx.map(i => it.os[i]), a: idx.indexOf(it.a)}; };

function englishItems(u){
  const out = [], W = u.words;
  W.forEach(w => {
    const others = shuffle(W.filter(x => x !== w)).slice(0, 3);
    if (Math.random() < .6) out.push({q:`وش معنى «${w[0]}»؟`, say:[{k:'meaning'}, {t:w[0]}], o:[w[1], ...others.map(x => x[1])], a:0, e:`${w[0]} = ${w[1]}`});
    else out.push({q:`كيف تقول «${w[1]}» بالإنجليزي؟`, say:[{k:'howsay'}, {t:w[1]}, {k:'inEnglish'}], o:[w[0], ...others.map(x => x[0])], a:0, e:`${w[1]} = ${w[0]}`, en:true});
  });
  u.gram.forEach(g => out.push({q:g.q, o:g.o.slice(), a:g.a, e:g.e, en:true}));
  return out;
}
function mathItem(gen){
  const q = gen(), o = numOptions(q, 4);
  return {q: q.text, say: q.say, o: o.map(fmt), os: o.map(v => [{n: v}]), a: o.indexOf(q.ans), e: `الجواب: ${fmt(q.ans)}`};
}

// n multiple-choice questions for the chosen lesson (or all lessons of the grade)
export function questions(sel, n = 10){
  const all = listUnits(sel.grade, sel.subject);
  const us = sel.unit >= 0 && all[sel.unit] ? [all[sel.unit]] : all;
  let pool = [];
  for (const u of us){
    if (u.gen) for (let i = 0; i < Math.ceil(n / us.length) + 1; i++) pool.push(mathItem(u.gen));
    else if (u.en) pool.push(...englishItems(u.en));
    else pool.push(...u.items);
  }
  pool = shuffle(pool);
  while (pool.length && pool.length < n) pool = pool.concat(shuffle(pool.slice()));
  return pool.slice(0, n).map(it => mix({...it, en: it.en || false}));
}

// numeric question for the number games (runner, balloons, camel) — always math of the chosen grade
export function numQuestion(sel, nOpts = 4){
  const all = MATH[sel.grade] || MATH.p3;
  const u = sel.subject === 'math' && sel.unit >= 0 && all[sel.unit] ? all[sel.unit] : all[Math.floor(Math.random() * all.length)];
  const q = u.g();
  const options = numOptions(q, nOpts);
  return {...q, options, op: q.kind === 'count' ? 'count' : (q.kind || 'other')};
}
export const mathUnitTitles = g => (MATH[g] || []).map(u => u.t);
