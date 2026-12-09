// Nexora Learn — الرياضيات: مولّدات أسئلة لكل صف (ابتدائي ١-٦، متوسط ١-٣)
// كل مولّد يرجع: {text, ans, speech, clips?, neg?}  — الجواب محسوب بالكود فيكون صحيح دائمًا
import { numClips, questionClips } from './nx-audio.js?v=6';

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[R(0, a.length - 1)];
export const fmt = n => { n = Math.round(n * 100) / 100; return String(n).replace('-', '−').replace('.', '٫').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); };
const f = fmt;
const N = n => ({n}), K = k => ({k}), P = {p: 250};
const okClips = (...ns) => ns.every(n => Number.isInteger(n) && n >= 0 && n <= 499);

// basic operations (recorded Saudi voice when the numbers are 0–499)
const op = (o, a, b) => {
  const ans = o === 'add' ? a + b : o === 'sub' ? a - b : o === 'mul' ? a * b : a / b;
  const sym = {add:'+', sub:'−', mul:'×', div:'÷'}[o], word = {add:'زائد', sub:'ناقص', mul:'ضرب', div:'تقسيم'}[o];
  return {say:[K('q'), N(a), K(o), N(b)], text:`${f(a)} ${sym} ${f(b)} = ؟`, ans, speech:`كم تطلع ${a} ${word} ${b}؟`, clips: okClips(a, b) ? questionClips(a, o, b) : null, kind:o, a, b};
};
const add = (m1, m2 = m1) => () => op('add', R(1, m1), R(1, m2));
const sub = (m) => () => { const a = R(2, m), b = R(1, a); return op('sub', a, b); };
const mul = (t1, t2, o1 = 1, o2 = 10) => () => op('mul', R(t1, t2), R(o1, o2));
const div = (t1, t2, q2 = 10) => () => { const b = R(t1, t2), q = R(1, q2); return op('div', b * q, b); };
const find = (m) => () => { const n = R(0, m); return {say:[K('find'), N(n)], text: f(n), ans: n, speech:`دوّر على ${n}`, clips:['find', ...numClips(n)], kind:'count'}; };
const missing = (m) => () => { const a = R(1, m), b = R(1, m); return {say:[K('missing1'), N(a), K('missing2'), N(a + b)], text:`${f(a)} + ؟ = ${f(a + b)}`, ans: b, speech:`${a} زائد كم يساوي ${a + b}؟`}; };
const skip = () => { const s = pick([2, 5, 10]), st = R(0, 10) * s; return {say:[N(st), P, N(st + s), P, N(st + 2 * s), K('next')], text:`${f(st)}، ${f(st + s)}، ${f(st + 2 * s)}، ؟`, ans: st + 3 * s, speech:`وش العدد اللي بعده؟`}; };
const tensOnes = (m) => () => { const n = R(11, m); const t = Math.random() < .5; return {say:[K(t ? 'tens' : 'ones'), N(n)], text:`كم ${t ? 'عشرة' : 'آحاد'} في العدد ${f(n)}؟`, ans: t ? Math.floor(n / 10) % 10 : n % 10, speech:`كم ${t ? 'عشرة' : 'آحاد'} في العدد ${n}؟`}; };
const hundreds = () => { const n = R(100, 9999); return {say:[K('hundredsQ'), N(n)], text:`ما رقم منزلة المئات في العدد ${f(n)}؟`, ans: Math.floor(n / 100) % 10, speech:`وش رقم منزلة المئات في ${n}؟`}; };
const roundTen = () => { const n = R(11, 989); const r = Math.round(n / 10) * 10; return {say:[K('round1'), N(n), K('round2')], text:`قرّب ${f(n)} لأقرب عشرة`, ans: r, speech:`قرّب ${n} لأقرب عشرة`}; };
const half = () => { const n = R(1, 25) * 2; return {say:[K('half'), N(n)], text:`نصف ${f(n)} = ؟`, ans: n / 2, speech:`كم نصف ${n}؟`}; };
const fracOf = () => { const d = pick([2, 3, 4, 5]), k = R(2, 12); return {say:[K(['','','half','third','quarter','fifth'][d]), N(d * k)], text:`${['','','نصف','ثلث','ربع','خمس'][d]} العدد ${f(d * k)} = ؟`, ans: k, speech:`كم ${['','','نصف','ثلث','ربع','خمس'][d]} ${d * k}؟`}; };
const perim = () => { const l = R(3, 15), w = R(2, l); return {say:[K('perim'), N(l), K('width'), N(w)], text:`محيط مستطيل طوله ${f(l)} وعرضه ${f(w)}`, ans: 2 * (l + w), speech:`كم محيط مستطيل طوله ${l} وعرضه ${w}؟`}; };
const area = () => { const l = R(3, 15), w = R(2, 12); return {say:[K('area'), N(l), K('width'), N(w)], text:`مساحة مستطيل طوله ${f(l)} وعرضه ${f(w)}`, ans: l * w, speech:`كم مساحة مستطيل طوله ${l} وعرضه ${w}؟`}; };
const timeH = () => { const h = R(1, 3); return {say:[K('min' + h)], text:`كم دقيقة في ${f(h)} ${h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : 'ساعات'}؟`, ans: 60 * h, speech:`كم دقيقة في ${h} ساعات؟`}; };
const money = () => { const n = R(2, 9), v = pick([5, 10, 50]); return {say:[N(n), K('money1'), N(v), K('money2')], text:`${f(n)} أوراق من فئة ${f(v)} ريال = كم ريال؟`, ans: n * v, speech:`${n} أوراق من فئة ${v} ريال، كم المجموع؟`}; };
const orderOps = () => { const a = R(2, 20), b = R(2, 9), c = R(2, 9); return {say:[K('q'), N(a), K('add'), N(b), K('mul'), N(c)], text:`${f(a)} + ${f(b)} × ${f(c)} = ؟`, ans: a + b * c, speech:`كم تطلع ${a} زائد ${b} ضرب ${c}؟ الضرب أول`}; };
const orderOps2 = () => { const a = R(2, 9), b = R(2, 9), c = R(2, 9); return {say:[K('q'), K('open'), N(a), K('add'), N(b), K('close'), K('mul'), N(c)], text:`(${f(a)} + ${f(b)}) × ${f(c)} = ؟`, ans: (a + b) * c, speech:`الأقواس أول`}; };
const mulBig = () => op('mul', R(11, 99), R(2, 9));
const mul2x2 = () => op('mul', R(11, 30), R(11, 25));
const mulTens = () => op('mul', R(1, 9) * pick([10, 100]), R(2, 9));
const divBig = () => { const b = R(2, 9), q = R(11, 99); return op('div', b * q, b); };
const decAdd = () => { const a = R(1, 49) / 10, b = R(1, 49) / 10; return {say:[K('q'), N(a), K('add'), N(b)], text:`${f(a)} + ${f(b)} = ؟`, ans: Math.round((a + b) * 10) / 10, speech:`اجمع الكسور العشرية`}; };
const decMul10 = () => { const a = R(11, 999) / 10, m = pick([10, 100]); return {say:[K('q'), N(a), K('mul'), N(m)], text:`${f(a)} × ${f(m)} = ؟`, ans: Math.round(a * m * 10) / 10, speech:`اضرب في ${m}`}; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const gcf = () => { const g = R(2, 9), a = g * R(1, 6), b = g * R(1, 6); return {say:[K('gcf'), N(a), K('and'), N(b)], text:`القاسم المشترك الأكبر لـ ${f(a)} و ${f(b)}`, ans: gcd(a, b), speech:`وش القاسم المشترك الأكبر للعددين ${a} و ${b}؟`}; };
const lcm = () => { const a = R(2, 12), b = R(2, 12); return {say:[K('lcm'), N(a), K('and'), N(b)], text:`المضاعف المشترك الأصغر لـ ${f(a)} و ${f(b)}`, ans: a * b / gcd(a, b), speech:`وش المضاعف المشترك الأصغر للعددين ${a} و ${b}؟`}; };
const pct = () => { const p = pick([10, 20, 25, 50, 75]), n = pick([20, 40, 60, 80, 100, 120, 200, 400]); return {say:[K('q'), N(p), K('pct'), N(n)], text:`${f(p)}٪ من ${f(n)} = ؟`, ans: p * n / 100, speech:`كم ${p} بالمية من ${n}؟`}; };
const ratio = () => { const a = R(1, 6), b = R(2, 7), k = R(2, 6); return {say:[N(a), K('ratio1'), N(b), K('ratio2'), N(a * k), K('ratio3')], text:`${f(a)} : ${f(b)} = ${f(a * k)} : ؟`, ans: b * k, speech:`أكمل النسبة`}; };
const mean = () => { const m = R(3, 20), d = R(1, 4); return {say:[K('mean'), N(m - d), P, N(m), P, N(m + d)], text:`المتوسط الحسابي للأعداد ${f(m - d)}، ${f(m)}، ${f(m + d)}`, ans: m, speech:`وش المتوسط الحسابي؟`}; };
const power = () => { const b = R(2, 5), e = b > 3 ? 2 : R(2, 4); return {say:[K('q'), N(b), K('pow'), N(e)], text:`${f(b)}${['','','²','³','⁴'][e]} = ؟`, ans: b ** e, speech:`${b} أس ${e}`}; };
const square = () => { const n = R(2, 15); return {say:[K('q'), N(n), K('sq')], text:`${f(n)}² = ؟`, ans: n * n, speech:`${n} تربيع`}; };
const sqrt = () => { const n = R(2, 15); return {say:[K('sqrt'), N(n * n)], text:`√${f(n * n)} = ؟`, ans: n, speech:`الجذر التربيعي لـ ${n * n}`}; };
const intAdd = () => { const a = R(-15, 15), b = R(-15, 15); return {say:[K('q'), N(a), K('add'), N(b)], text:`(${f(a)}) + (${f(b)}) = ؟`, ans: a + b, neg:true, speech:`اجمع الأعداد الصحيحة`}; };
const intSub = () => { const a = R(-12, 12), b = R(-12, 12); return {say:[K('q'), N(a), K('sub'), N(b)], text:`(${f(a)}) − (${f(b)}) = ؟`, ans: a - b, neg:true, speech:`اطرح الأعداد الصحيحة`}; };
const intMul = () => { const a = R(-9, 9) || 2, b = R(-9, 9) || -3; return {say:[K('q'), N(a), K('mul'), N(b)], text:`(${f(a)}) × (${f(b)}) = ؟`, ans: a * b, neg:true, speech:`اضرب الأعداد الصحيحة`}; };
const eq1 = () => { const x = R(1, 20), b = R(1, 20); return Math.random() < .5
  ? {say:[K('x'), K('add'), N(b), K('eq'), N(x + b), K('whatx')], text:`س + ${f(b)} = ${f(x + b)}، س = ؟`, ans: x, speech:`حل المعادلة`}
  : {say:[K('x'), K('sub'), N(b), K('eq'), N(x), K('whatx')], text:`س − ${f(b)} = ${f(x)}، س = ؟`, ans: x + b, speech:`حل المعادلة`}; };
const eq1m = () => { const x = R(2, 12), a = R(2, 9); return {say:[N(a), K('x'), K('eq'), N(a * x), K('whatx')], text:`${f(a)}س = ${f(a * x)}، س = ؟`, ans: x, speech:`حل المعادلة`}; };
const eq2 = () => { const x = R(-6, 12), a = R(2, 7), b = R(1, 15); return {say:[N(a), K('x'), K('add'), N(b), K('eq'), N(a * x + b), K('whatx')], text:`${f(a)}س + ${f(b)} = ${f(a * x + b)}، س = ؟`, ans: x, neg:true, speech:`حل المعادلة بخطوتين`}; };
const evalExpr = () => { const x = R(1, 9), a = R(2, 6), b = R(1, 12); return {say:[K('ifx'), N(x), K('thenq'), N(a), K('x'), K('add'), N(b)], text:`إذا س = ${f(x)}، فإن ${f(a)}س + ${f(b)} = ؟`, ans: a * x + b, speech:`عوّض قيمة س`}; };
const pyth = () => { const [a, b, c] = pick([[3,4,5],[6,8,10],[5,12,13],[8,15,17],[9,12,15],[12,16,20]]); return {say:[K('pyth1'), N(a), K('and'), N(b), K('pyth2')], text:`مثلث قائم ساقاه ${f(a)} و ${f(b)}، طول الوتر = ؟`, ans: c, speech:`استخدم نظرية فيثاغورس`}; };
const slope = () => { const m = R(-5, 6) || 2, x1 = R(0, 5), y1 = R(-5, 5), dx = R(1, 4); return {say:[K('slope1'), N(x1), K('and'), N(y1), K('slope2'), N(x1 + dx), K('and'), N(y1 + m * dx)], text:`ميل المستقيم المار بـ (${f(x1)}، ${f(y1)}) و (${f(x1 + dx)}، ${f(y1 + m * dx)})`, ans: m, neg:true, speech:`احسب الميل`}; };
const linFn = () => { const a = R(-4, 6) || 3, b = R(-9, 9), x = R(-3, 6); return {say:[K('fn1'), N(a), K('x'), K(b < 0 ? 'sub' : 'add'), N(Math.abs(b)), K('fn2'), N(x)], text:`د(س) = ${f(a)}س ${b < 0 ? '−' : '+'} ${f(Math.abs(b))}، د(${f(x)}) = ؟`, ans: a * x + b, neg:true, speech:`احسب قيمة الدالة`}; };
const system = () => { const x = R(1, 12), y = R(1, 12); return {say:[K('sys1'), N(x + y), K('sys2'), N(x - y), K('whatx')], text:`س + ص = ${f(x + y)} و س − ص = ${f(x - y)}، س = ؟`, ans: x, speech:`حل النظام`}; };
const quad = () => { const r = R(2, 12); return {say:[K('quad1'), N(r * r), K('quad2')], text:`س² = ${f(r * r)}، الحل الموجب س = ؟`, ans: r, speech:`حل المعادلة التربيعية`}; };
const expand = () => { const a = R(1, 9), b = R(1, 9); return {say:[K('exp1'), N(a), K('exp2'), N(b), K('exp3')], text:`(س + ${f(a)})(س + ${f(b)}) = س² + ؟س + ${f(a * b)}`, ans: a + b, speech:`أوجد معامل س`}; };
const angleTri = () => { const a = R(30, 80), b = R(20, 150 - a); return {say:[K('tri1'), N(a), K('and'), N(b), K('tri2')], text:`زاويتان في مثلث ${f(a)}° و ${f(b)}°، الثالثة = ؟`, ans: 180 - a - b, speech:`مجموع زوايا المثلث ١٨٠`}; };
const volume = () => { const l = R(2, 10), w = R(2, 8), h = R(2, 6); return {say:[K('vol1'), N(l), K('in'), N(w), K('in'), N(h)], text:`حجم متوازي مستطيلات أبعاده ${f(l)} × ${f(w)} × ${f(h)}`, ans: l * w * h, speech:`احسب الحجم`}; };
const circleish = () => { const r = R(1, 10); return {text:`قطر دائرة نصف قطرها ${f(r)} = ؟`, ans: 2 * r, speech:`القطر ضعف نصف القطر`}; };

export const MATH = {
  p1: [{t:'الأعداد حتى ٢٠', g: find(20)}, {t:'الجمع ضمن ١٠', g: add(5, 5)}, {t:'الطرح ضمن ١٠', g: sub(10)}, {t:'الجمع ضمن ٢٠', g: add(10, 9)}, {t:'الطرح ضمن ٢٠', g: sub(20)}, {t:'العدد المفقود', g: missing(9)}],
  p2: [{t:'الأعداد حتى ١٠٠', g: find(100)}, {t:'الآحاد والعشرات', g: tensOnes(99)}, {t:'العد القفزي', g: skip}, {t:'الجمع ضمن ١٠٠', g: add(60, 39)}, {t:'الطرح ضمن ١٠٠', g: sub(99)}, {t:'النقود', g: money}],
  p3: [{t:'الجمع حتى ١٠٠٠', g: add(500, 499)}, {t:'الطرح حتى ١٠٠٠', g: sub(999)}, {t:'التقريب لأقرب عشرة', g: roundTen}, {t:'جداول الضرب ٢-٥ و١٠', g: () => op('mul', pick([2,3,4,5,10]), R(1, 10))}, {t:'القسمة على ٢-٥', g: div(2, 5)}, {t:'الزمن', g: timeH}],
  p4: [{t:'جداول الضرب حتى ١٢', g: mul(2, 12, 2, 12)}, {t:'القسمة على عدد من رقم', g: div(2, 9)}, {t:'ضرب عدد من رقمين', g: mulBig}, {t:'منزلة المئات', g: hundreds}, {t:'الكسور: جزء من عدد', g: fracOf}, {t:'المحيط', g: perim}],
  p5: [{t:'ضرب رقمين في رقمين', g: mul2x2}, {t:'القسمة المطولة', g: divBig}, {t:'ترتيب العمليات', g: orderOps}, {t:'الكسور العشرية', g: decAdd}, {t:'القواسم والمضاعفات', g: gcf}, {t:'المساحة', g: area}],
  p6: [{t:'النسبة والتناسب', g: ratio}, {t:'النسبة المئوية', g: pct}, {t:'المضاعف المشترك الأصغر', g: lcm}, {t:'الأقواس وترتيب العمليات', g: orderOps2}, {t:'الضرب في ١٠ و١٠٠', g: decMul10}, {t:'الحجم', g: volume}],
  m1: [{t:'الأعداد الصحيحة: الجمع', g: intAdd}, {t:'الأعداد الصحيحة: الطرح', g: intSub}, {t:'الأعداد الصحيحة: الضرب', g: intMul}, {t:'المعادلات بخطوة', g: eq1}, {t:'معادلات الضرب', g: eq1m}, {t:'القوى', g: power}],
  m2: [{t:'المربعات', g: square}, {t:'الجذور التربيعية', g: sqrt}, {t:'نظرية فيثاغورس', g: pyth}, {t:'المعادلات بخطوتين', g: eq2}, {t:'زوايا المثلث', g: angleTri}, {t:'المتوسط الحسابي', g: mean}],
  m3: [{t:'الدوال الخطية', g: linFn}, {t:'الميل', g: slope}, {t:'أنظمة المعادلات', g: system}, {t:'المعادلات التربيعية', g: quad}, {t:'ضرب كثيرات الحدود', g: expand}, {t:'تعويض قيم المتغيرات', g: evalExpr}]
};

// close, believable wrong answers
export function numOptions(q, n){
  const a = q.ans, set = new Set([a]);
  const step = Number.isInteger(a) ? 1 : 0.1;
  const spread = Math.max(2, Math.round(Math.abs(a) * 0.2));
  const cand = [a + step, a - step, a + 2 * step, a - 2 * step, a + 10, a - 10, a + spread, a - spread];
  if (q.kind === 'mul') cand.push(q.a * (q.b + 1), q.a * (q.b - 1));
  if (q.neg) cand.push(-a);
  for (let i = cand.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
  for (let c of cand){ c = Math.round(c * 10) / 10; if (set.size >= n) break; if ((c >= 0 || q.neg) && c !== a) set.add(c); }
  let k = 3; while (set.size < n) set.add(a + k++);
  const out = [...set];
  for (let i = out.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
