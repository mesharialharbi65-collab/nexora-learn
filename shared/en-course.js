// درس ومرح — the units the "course" games (path, spelling, sentence machine) use.
// English: the real English book of the chosen grade. Any other subject: the lessons of that subject, turned into the same shape.
import { UNITS as SG1 } from './sg1.js?v=9';
import { EN_GRADES } from './en-grades.js?v=9';
import { getSel, enCourseName, gradeName, SUBJECTS, SEMS, unitInfo, unitPool } from './curriculum.js?v=12';
const SEL = getSel();
export const GRADE = SEL.grade;
export const SUBJECT = SEL.subject;
export const GENERIC = SEL.subject !== 'english';
const ICON = {math:'📐', science:'🔬', arabic:'📖'};

const TASHKEEL = /[ً-ْٰـ]/g;
// «…» stays one piece; punctuation at the end is dropped
const tokens = s => (String(s).match(/«[^»]*»|\S+/g) || []).map(t => t.replace(/[:؛،.؟?!]+$/, '')).filter(Boolean);
// a sentence made of the question and its answer: "٧ × ٨ = ٥٦", "النشويات تعطي الجسم الطاقة"
function sentenceOf(it){
  const ans = it.o[it.a];
  const q = String(it.q).trim();
  if (/=\s*؟/.test(q)) return q.replace(/؟/, ans);
  if (/(:|：)\s*$/.test(q)) return q.replace(/[:：]\s*$/, '') + ' ' + ans;
  return null;
}
// a single word (or number) answer to spell
function spellOf(it){
  const ans = String(it.o[it.a]).trim();
  if (/\s/.test(ans) || /[«»()]/.test(ans)) return null;
  const clean = ans.replace(TASHKEEL, '');
  const n = [...clean].length;
  return n >= 2 && n <= 9 ? clean : null;
}

function genericUnits(sel){
  const all = unitInfo(sel.grade, sel.subject);
  const list = sel.sem ? all.filter(u => u.sem === sel.sem) : all;
  return (list.length ? list : all).map(u => {
    const pool = unitPool(sel.grade, sel.subject, u.i, 16);
    const sents = [], spell = [];
    pool.forEach(it => {
      const s = sentenceOf(it); if (s){ const n = tokens(s).length; if (n >= 3 && n <= 8) sents.push([s, it.q, it]); }
      const w = spellOf(it); if (w) spell.push({w, q: it.q, it});
    });
    return {n: u.i + 1, ar: u.t, t: `${SUBJECTS[sel.subject].name} · ${gradeName(sel.grade)}`, icon: ICON[sel.subject], words: [], gram: pool, sents, spell, generic: true};
  });
}
export const tokenize = tokens;
export const UNITS = GENERIC ? genericUnits(SEL) : (GRADE === 'm1' ? SG1 : EN_GRADES[GRADE]);
export const COURSE_KEY = GENERIC ? `_${SUBJECT}_${GRADE}` : GRADE === 'm1' ? '' : '_' + GRADE;   // first intermediate keeps its old saved progress
export const COURSE_NAME = GENERIC ? `${SUBJECTS[SUBJECT].name} — ${gradeName(GRADE)}${SEL.sem ? ' · ' + SEMS[SEL.sem].replace('الفصل الدراسي ', 'الفصل ') : ''}` : enCourseName(GRADE);