// درس ومرح — مسار الدروس ومحرّك «التالي لك»
// الحالة لكل درس: من السيرفر إذا فيه طفل مسجّل، وإلا من تقدّم هذا الجهاز (نفس القواعد: ٢٠ جواب، ٨٥٪، جلستين، و٣٠ يوم للمراجعة)
import { getSel, setSel, unitInfo } from './curriculum.js?v=21';
import { GAMES, gameFor } from './game-list.js?v=25';

const DAY = 864e5;
export function localState(grade, subject, lesson){
  let x = null; try{ x = JSON.parse(localStorage.getItem('dm_lp') || '{}')[grade + '|' + subject + '|' + lesson]; }catch(e){}
  if (!x || !x.a) return { state:'not_started', answers:0, sessions:0, accuracy:null, need:{ answers:20, sessions:2 } };
  const acc = Math.round(x.c / x.a * 100), age = Date.now() - x.last;
  const state = age > 30 * DAY ? 'review' : x.a >= 20 && acc >= 85 && x.s >= 2 ? 'mastered' : x.a >= 10 && acc < 60 ? 'review' : 'practising';
  return { state, answers:x.a, sessions:x.s, accuracy:acc, last:x.last, need:{ answers:Math.max(0, 20 - x.a), sessions:Math.max(0, 2 - x.s) } };
}
// server: مصفوفة lesson_states (أو null للضيف)
export function stateOf(sel, lesson, server){
  if (server){ const r = server.find(p => p.lesson === lesson && p.subject === sel.subject); return r ? { ...r, need: r.need || {} } : { state:'not_started', answers:0, sessions:0, need:{ answers:20, sessions:2 } }; }
  return localState(sel.grade, sel.subject, lesson);
}
export function lessons(sel){
  const all = unitInfo(sel.grade, sel.subject), f = sel.sem ? all.filter(u => u.sem === sel.sem) : all;
  return f.length ? f : all;
}

const playable = (id, subject) => { const g = GAMES.find(x => x.id === id); return g && !(g.onlyEn && subject !== 'english') && !(g.onlyMath && subject !== 'math') && !(g.noSubject); };
// اختيار اللعبة حسب مرحلة الطالب في الدرس
export function pickGame(st, subject, title = ''){
  let last = ''; try{ last = localStorage.getItem('dm_lastgame') || ''; }catch(e){}
  const pools = subject === 'english'
    ? { learn:['english', 'spell', 'memory'], weak:['camel', 'memory', 'detective'], practise:['balloons', 'detective', 'runner', 'tower', 'treasure', 'spell'], push:['falcon', 'quiz', 'puzzle'] }
    : { learn:['quiz', 'camel', 'memory'], weak:['camel', 'memory', 'spell'], practise:['balloons', 'runner', 'tower', 'treasure', 'memory'], push:['falcon', 'quiz', 'tower'] };
  const key = st.state === 'not_started' ? 'learn' : st.state === 'review' ? 'weak' : (st.accuracy ?? 100) < 70 ? 'weak' : st.answers >= 12 ? 'push' : 'practise';
  // دروس الكسور والعشري والقيمة المنزلية: ورشة صقّور (أدوات بدل اختيار من متعدد) لما يبدأ الدرس أو يحتاج مراجعة
  if (subject === 'math' && /كسر|كسور|عشري|منزل/.test(title) && (key === 'learn' || key === 'weak') && last !== 'workshop') return gameFor(GAMES.find(g => g.id === 'workshop'), subject);
  const list = pools[key].filter(id => playable(id, subject) && id !== last);
  const id = list[(st.answers || 0) % Math.max(1, list.length)] || pools[key][0];
  return gameFor(GAMES.find(g => g.id === id), subject);
}
function reason(st){
  if (st.state === 'review') return st.accuracy != null && st.accuracy < 60 ? 'هالدرس يحتاج مراجعة هادية — بدون وقت وبشرح لكل غلطة' : 'صار لك فترة عنه، نراجعه عشان ما ينسى';
  if (st.state === 'not_started') return 'درس جديد عليك، نبدأه بلعبة فيها شرح';
  const n = st.need || {}, parts = [];
  if (n.answers > 0) parts.push(`${ar(n.answers)} ${n.answers >= 3 && n.answers <= 10 ? 'أجوبة' : 'جواب'}`);
  if (n.sessions > 0) parts.push(n.sessions === 1 ? 'جلسة ثانية' : `${ar(n.sessions)} جلسات`);
  if ((st.accuracy ?? 0) < 85) parts.push('دقة ٨٥٪');
  return parts.length ? `باقي لك ${parts.join(' و')} لين تتقنه` : 'قريب من الإتقان!';
}
export const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

// «التالي لك»: أول درس يحتاج مراجعة، وإلا أول درس شغّال عليه، وإلا أول درس ما بديته
export function recommend(sel, server){
  const us = lessons(sel); if (!us.length) return null;
  const rows = us.map(u => ({ u, st: stateOf(sel, u.t, server) }));
  const pick = rows.find(r => r.st.state === 'review') || rows.find(r => r.st.state === 'practising') || rows.find(r => r.st.state === 'not_started') || rows[0];
  const all = rows.every(r => r.st.state === 'mastered');
  return { unit: pick.u, state: pick.st, game: pickGame(pick.st, sel.subject, pick.u.t), reason: all ? 'أتقنت كل دروس هالفصل! هذي جولة مراجعة سريعة' : reason(pick.st), rows };
}
// يحفظ الدرس المختار ويفتح اللعبة
export function go(sel, unitIndex, game){
  setSel({ ...sel, unit: unitIndex });
  location.href = '/play/' + game.href;
}
export { getSel };
