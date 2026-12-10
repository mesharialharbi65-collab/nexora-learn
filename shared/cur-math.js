// Nexora Learn — الرياضيات: مولّدات أسئلة لكل صف (ابتدائي ١-٦، متوسط ١-٣)
// كل مولّد يرجع: {text, ans, speech, clips?, neg?}  — الجواب محسوب بالكود فيكون صحيح دائمًا
import { numClips, questionClips } from './nx-audio.js?v=7';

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
const circleish = () => { const r = R(1, 10); return {say:[K('diam'), N(r)], text:`قطر دائرة نصف قطرها ${f(r)} = ؟`, ans: 2 * r, speech:`القطر ضعف نصف القطر`}; };

// more generators for the official 1448 chapters
const after = (m) => () => { const n = R(0, m - 1); return {say:[K('after'), N(n)], text:`وش العدد اللي بعد ${f(n)}؟`, ans: n + 1, speech:''}; };
const before = (m) => () => { const n = R(1, m); return {say:[K('before'), N(n)], text:`وش العدد اللي قبل ${f(n)}؟`, ans: n - 1, speech:''}; };
const dbl = (m) => () => { const n = R(1, m); return op('add', n, n); };
const tbl = (ts) => () => op('mul', pick(ts), R(1, 10));
const divT = (ts) => () => { const b = pick(ts), q = R(1, 10); return op('div', b * q, b); };
const cmM = () => { const m = R(1, 9); return {say:[K('cmIn'), N(m), K('meter')], text:`كم سنتيمترًا في ${f(m)} متر؟`, ans: m * 100, speech:''}; };
const gKg = () => { const k = R(1, 9); return {say:[K('gIn'), N(k), K('kilo')], text:`كم جرامًا في ${f(k)} كيلوجرام؟`, ans: k * 1000, speech:''}; };
const mlL = () => { const k = R(1, 9); return {say:[K('mlIn'), N(k), K('liter')], text:`كم مللترًا في ${f(k)} لتر؟`, ans: k * 1000, speech:''}; };
const hourMin = () => { const h = R(1, 5); return {say:[K('minIn'), N(h), K('hours')], text:`كم دقيقة في ${f(h)} ساعات؟`, ans: h * 60, speech:''}; };
const decSub = () => { const a = R(20, 99) / 10, b = R(1, 19) / 10; return {say:[K('q'), N(a), K('sub'), N(b)], text:`${f(a)} − ${f(b)} = ؟`, ans: Math.round((a - b) * 10) / 10, speech:''}; };
const decMul = () => { const a = R(11, 49) / 10, b = R(2, 9); return {say:[K('q'), N(a), K('mul'), N(b)], text:`${f(a)} × ${f(b)} = ؟`, ans: Math.round(a * b * 10) / 10, speech:''}; };
const decDiv10 = () => { const a = R(11, 999), m = pick([10, 100]); return {say:[K('q'), N(a), K('div'), N(m)], text:`${f(a)} ÷ ${f(m)} = ؟`, ans: Math.round(a / m * 100) / 100, speech:''}; };
const supp = () => { const a = R(20, 160); return {say:[K('supp'), N(a), K('other')], text:`زاويتان متكاملتان إحداهما ${f(a)}°، كم الثانية؟`, ans: 180 - a, speech:''}; };
const compl = () => { const a = R(10, 80); return {say:[K('compl'), N(a), K('other')], text:`زاويتان متتامتان إحداهما ${f(a)}°، كم الثانية؟`, ans: 90 - a, speech:''}; };
const polySum = () => { const n = R(3, 10); return {say:[K('polySum'), N(n)], text:`مجموع قياسات زوايا مضلع عدد أضلاعه ${f(n)} = ؟`, ans: (n - 2) * 180, speech:''}; };
const triArea = () => { const b = R(2, 12) * 2, h = R(2, 12); return {say:[K('triArea'), N(b), K('height'), N(h)], text:`مساحة مثلث قاعدته ${f(b)} وارتفاعه ${f(h)}`, ans: b * h / 2, speech:''}; };
const discount = () => { const p = pick([10, 20, 25, 50]), n = pick([40, 80, 100, 120, 200, 400]); return {say:[K('price'), N(n), K('discount'), N(p), K('afterDisc')], text:`سعر لعبة ${f(n)} ريال وعليها خصم ${f(p)}٪، كم سعرها بعد الخصم؟`, ans: n - n * p / 100, speech:''}; };
const median = () => { const a = R(1, 10), b = a + R(1, 5), c = b + R(1, 5), d = c + R(1, 5), e = d + R(1, 5); const xs = [a, b, c, d, e].sort(() => Math.random() - .5); return {say:[K('median'), ...xs.flatMap(x => [N(x), P])], text:`وسيط الأعداد ${xs.map(f).join('، ')} = ؟`, ans: c, speech:''}; };
const range = () => { const xs = Array.from({length: 5}, () => R(2, 40)); return {say:[K('range'), ...xs.flatMap(x => [N(x), P])], text:`مدى الأعداد ${xs.map(f).join('، ')} = ؟`, ans: Math.max(...xs) - Math.min(...xs), speech:''}; };
const ineq = () => { const x = R(2, 15), b = R(1, 12); return {say:[K('ineq1'), K('x'), K('add'), N(b), K('ineq2'), N(x + b)], text:`أصغر عدد صحيح يحقق: س + ${f(b)} > ${f(x + b)}`, ans: x + 1, speech:''}; };
const factorSum = () => { const a = R(1, 9), b = R(1, 9); return {say:[K('fac1'), N(a + b), K('x'), K('add'), N(a * b), K('fac2')], text:`س² + ${f(a + b)}س + ${f(a * b)} = (س + ${f(a)})(س + ؟)`, ans: b, speech:''}; };
const quadVal = () => { const b = R(-6, 6), c = R(-9, 9), x = R(-4, 4); return {say:[K('qv1'), N(b), K('qv2'), N(c), K('fn2'), N(x)], text:`د(س) = س² ${b < 0 ? '−' : '+'} ${f(Math.abs(b))}س ${c < 0 ? '−' : '+'} ${f(Math.abs(c))}، د(${f(x)}) = ؟`, ans: x * x + b * x + c, neg:true, speech:''}; };
const vertex = () => { const h = R(-6, 6), k = R(-5, 5); return {say:[K('vx1'), N(-2 * h), K('vx2')], text:`الإحداثي السيني لرأس منحنى د(س) = س² ${-2 * h < 0 ? '−' : '+'} ${f(Math.abs(2 * h))}س + ${f(h * h + k)} = ؟`, ans: h, neg:true, speech:''}; };
const cubeVol = () => { const a = R(2, 9); return {say:[K('cube'), N(a)], text:`حجم مكعب طول حرفه ${f(a)} = ؟`, ans: a ** 3, speech:''}; };
const sqArea = () => { const a = R(2, 15); return {say:[K('sqArea'), N(a)], text:`مساحة مربع طول ضلعه ${f(a)} = ؟`, ans: a * a, speech:''}; };
const ratDiv = () => { const a = R(-9, 9) || 4, b = pick([-3, -2, 2, 3, 4]); return {say:[K('q'), N(a * b), K('div'), N(b)], text:`(${f(a * b)}) ÷ (${f(b)}) = ؟`, ans: a, neg:true, speech:''}; };
const simTri = () => { const a = R(2, 8), k = R(2, 4), b = R(3, 9); return {say:[K('sim1'), N(a), K('and'), N(b), K('sim2'), N(a * k), K('sim3')], text:`مثلثان متشابهان: أضلاع الأول ${f(a)} و ${f(b)}، والضلع المناظر لـ ${f(a)} في الثاني ${f(a * k)}. كم يناظر ${f(b)}؟`, ans: b * k, speech:''}; };
const translate = () => { const x = R(-6, 6), d = R(-5, 5) || 3; return {say:[K('tr1'), N(x), K('tr2'), N(d), K('tr3')], text:`نقطة إحداثيها السيني ${f(x)} انسحبت ${f(d)} وحدات أفقيًا. كم إحداثيها الجديد؟`, ans: x + d, neg:true, speech:''}; };
const unitRate = () => { const n = R(2, 9), p = R(2, 15); return {say:[N(n), K('ur1'), N(n * p), K('ur2')], text:`${f(n)} أقلام بـ ${f(n * p)} ريال، كم سعر القلم الواحد؟`, ans: p, speech:''}; };
const one = g => Array.isArray(g) ? () => pick(g)() : g;
const C = (t, sem, g, q) => ({t, sem, g: g && one(g), q});
// static questions for chapters that are not about computing a number: [question, [right, wrong, wrong, wrong], explanation]
const S = {
 compare:[['أي مجموعة فيها عدد أكبر؟',['٥ تفاحات','٣ تفاحات','تفاحتان','تفاحة واحدة'],'خمسة أكثر من ثلاثة واثنين وواحد.'],['أي كلمة تعني أن العددين متساويان؟',['يساوي','أكبر','أصغر','أقل'],'يساوي يعني نفس العدد.'],['القلم والمسطرة والممحاة كلها:',['أدوات مدرسية','فواكه','حيوانات','ألوان'],'نصنّفها في مجموعة الأدوات المدرسية.'],['أي شي يختلف عن البقية: قطة، كلب، تفاحة، أرنب؟',['تفاحة','قطة','كلب','أرنب'],'التفاحة فاكهة والبقية حيوانات.'],['أي واحد أطول؟',['الزرافة','القطة','الأرنب','الفأر'],'الزرافة أطول الحيوانات.']],
 pattern:[['أكمل النمط: 🔴🔵🔴🔵🔴 ...',['🔵','🔴','🟢','🟡'],'النمط يتكرر: أحمر ثم أزرق.'],['أكمل النمط: ⭐⭐🌙⭐⭐ ...',['🌙','⭐','☀️','🔴'],'نجمتان ثم هلال.'],['الكرة فوق الطاولة يعني:',['أعلى الطاولة','تحت الطاولة','بجانب الطاولة','داخل الطاولة'],'فوق = أعلى.'],['القطة تحت الكرسي يعني:',['أسفل الكرسي','فوق الكرسي','داخل الكرسي','خلف الكرسي'],'تحت = أسفل.'],['أكمل: ١، ٢، ١، ٢، ١ ...',['٢','١','٣','٠'],'النمط ١ ثم ٢ يتكرر.']],
 measure1:[['أي شي أثقل؟',['البطيخة','العنبة','الريشة','الورقة'],'البطيخة أثقل بكثير.'],['نقيس طول الطاولة بـ:',['المسطرة أو الشبر','الميزان','الساعة','الكأس'],'الطول نقيسه بالمسطرة.'],['أي إناء يتسع ماء أكثر؟',['الدلو','الكأس','الملعقة','الفنجان'],'الدلو أكبر سعة.'],['الساعة تقيس:',['الزمن','الطول','الوزن','السعة'],'الساعة لقياس الوقت.'],['نقيس الوزن بـ:',['الميزان','المسطرة','الساعة','الترمومتر'],'الميزان للوزن.']],
 shapes1:[['كم ضلعًا للمثلث؟',['٣','٤','٥','٠'],'المثلث له ٣ أضلاع.'],['كم ضلعًا للمربع؟',['٤','٣','٥','٦'],'المربع له ٤ أضلاع متساوية.'],['شكل بدون أضلاع ولا رؤوس:',['الدائرة','المربع','المثلث','المستطيل'],'الدائرة ما لها أضلاع.'],['إذا قسمنا الكعكة جزأين متساويين، كل جزء:',['نصف','ربع','ثلث','كامل'],'جزآن متساويان = نصفان.'],['كم ربعًا في الكل؟',['٤','٢','٣','٥'],'الكل = ٤ أرباع.']],
 money1:[['كم هللة في الريال؟',['١٠٠','١٠','٥٠','١٠٠٠'],'الريال = ١٠٠ هللة.'],['ريالان وريال = كم ريال؟',['٣','٢','٤','٥'],'٢ + ١ = ٣.'],['أيهما أكثر: ٥ ريالات أو ١٠ ريالات؟',['١٠ ريالات','٥ ريالات','متساويان','لا نعرف'],'١٠ أكبر من ٥.'],['عملة المملكة العربية السعودية:',['الريال','الدينار','الدرهم','الجنيه'],'نتعامل بالريال السعودي.']],
 data:[['الجدول اللي نرسم فيه علامات لعدّ الأشياء اسمه:',['جدول الإشارات','الساعة','المسطرة','الميزان'],'جدول الإشارات (التكرار) نعد فيه بالعلامات.'],['في التمثيل بالأعمدة، العمود الأطول يعني:',['العدد الأكبر','العدد الأصغر','لا شيء','الصفر'],'كلما طال العمود زاد العدد.'],['التمثيل بالصور: كل صورة ⭐ = ٢. كم تمثل ⭐⭐⭐؟',['٦','٣','٥','٢'],'٣ × ٢ = ٦.'],['القيمة الأكثر تكرارًا في البيانات اسمها:',['المنوال','المدى','الوسيط','المتوسط'],'المنوال = الأكثر تكرارًا.'],['نجمع البيانات عن طريق:',['الأسئلة والملاحظة','التخمين','النوم','الرسم فقط'],'نسأل ونلاحظ ثم نسجّل.']],
 frac1:[['ما الكسر المظلل إذا ظُلل جزء من ٤ أجزاء متساوية؟',['١/٤','٤/١','١/٢','٣/٤'],'جزء واحد من أربعة = ربع.'],['أي كسر أكبر؟',['١/٢','١/٣','١/٤','١/٥'],'كلما صغر المقام كبر الجزء.'],['البسط في الكسر ٣/٥ هو:',['٣','٥','٨','٢'],'البسط هو الرقم فوق.'],['٢/٤ يساوي:',['١/٢','١/٤','٢','٤/٢'],'٢/٤ = ١/٢ بعد التبسيط.'],['المقام في الكسر ٢/٧ هو:',['٧','٢','٩','٥'],'المقام هو الرقم تحت.']],
 shapes2:[['شكل ثلاثي الأبعاد مثل علبة المناديل:',['متوازي مستطيلات','دائرة','مثلث','مربع'],'العلبة متوازي مستطيلات.'],['الكرة شكل:',['ثلاثي الأبعاد','ثنائي الأبعاد','بدون أبعاد','خط'],'الكرة مجسم.'],['كم وجهًا للمكعب؟',['٦','٤','٨','١٢'],'المكعب له ٦ أوجه.'],['شكل له ٥ أضلاع:',['خماسي','سداسي','رباعي','مثلث'],'خماسي = ٥ أضلاع.'],['مستقيمان لا يتقاطعان أبدًا:',['متوازيان','متعامدان','متقاطعان','منحنيان'],'المستقيمان المتوازيان لا يلتقيان.']],
 geo3:[['زاوية قياسها ٩٠°:',['قائمة','حادة','منفرجة','مستقيمة'],'القائمة = ٩٠ درجة.'],['زاوية أقل من ٩٠°:',['حادة','قائمة','منفرجة','مستقيمة'],'الحادة أصغر من القائمة.'],['زاوية أكبر من ٩٠° وأقل من ١٨٠°:',['منفرجة','حادة','قائمة','صفرية'],'هذه المنفرجة.'],['مثلث أضلاعه الثلاثة متساوية:',['متطابق الأضلاع','مختلف الأضلاع','قائم','منفرج'],'كل أضلاعه متساوية.'],['شكل رباعي كل أضلاعه متساوية وزواياه قائمة:',['المربع','المعين فقط','شبه المنحرف','المثلث'],'هذا المربع.'],['النقطة (٠، ٠) في المستوى الإحداثي اسمها:',['نقطة الأصل','الرأس','المركز فقط','الضلع'],'تقاطع المحورين = نقطة الأصل.']],
 frac2:[['١/٤ + ٢/٤ = ؟',['٣/٤','٣/٨','١/٢','٢/٨'],'نجمع البسطين والمقام كما هو.'],['٥/٦ − ٢/٦ = ؟',['٣/٦','٣/٠','٧/٦','٣/١٢'],'نطرح البسطين.'],['أبسط صورة للكسر ٦/٨:',['٣/٤','٢/٣','١/٢','٦/٤'],'نقسم البسط والمقام على ٢.'],['الكسر غير الفعلي:',['٧/٤','٣/٤','١/٢','٢/٥'],'بسطه أكبر من مقامه.'],['٢ ١/٢ كسر غير فعلي يساوي:',['٥/٢','٣/٢','٢/٥','٤/٢'],'٢ × ٢ + ١ = ٥، والمقام ٢.'],['١/٢ × ١/٣ = ؟',['١/٦','٢/٥','١/٥','٢/٣'],'نضرب البسط في البسط والمقام في المقام.']],
 prob:[['احتمال ظهور شعار عند رمي قطعة نقود:',['١/٢','١','٠','١/٤'],'وجهان متساويان.'],['احتمال ظهور ٣ عند رمي مكعب أرقام:',['١/٦','١/٣','١/٢','٣/٦'],'وجه واحد من ستة.'],['حادثة مستحيلة احتمالها:',['٠','١','١/٢','٢'],'المستحيل = صفر.'],['حادثة مؤكدة احتمالها:',['١','٠','١/٢','١٠٠'],'المؤكد = واحد.'],['كيس فيه ٣ كرات حمراء و١ زرقاء. احتمال سحب الزرقاء:',['١/٤','٣/٤','١/٣','١/٢'],'كرة واحدة من أربع.']],
 trans:[['تحويل يقلب الشكل كالمرآة:',['الانعكاس','الانسحاب','الدوران','التمدد'],'الانعكاس مثل المرآة.'],['تحويل ينقل الشكل بدون تدوير أو قلب:',['الانسحاب','الانعكاس','الدوران','التمدد'],'الانسحاب إزاحة.'],['تحويل يدير الشكل حول نقطة:',['الدوران','الانسحاب','الانعكاس','التطابق'],'الدوران حول مركز.'],['التمدد بمعامل ٢ يجعل أطوال الشكل:',['ضعفها','نصفها','كما هي','صفر'],'معامل ٢ يضاعف الأطوال.'],['الأشكال المتطابقة لها:',['نفس الشكل ونفس القياس','نفس الشكل فقط','ألوان مختلفة','أضلاع أكثر'],'التطابق = تساوي الشكل والقياس.']],
 poly:[['درجة كثيرة الحدود ٣س² + ٢س − ٥:',['٢','٣','١','٥'],'أكبر أس هو ٢.'],['ناتج ٢س + ٣س:',['٥س','٦س','٥س²','٦'],'نجمع المعاملات.'],['ناتج س × س:',['س²','٢س','س','٢'],'س × س = س تربيع.'],['ناتج ٣س² − س²:',['٢س²','٣','٢س','٤س²'],'٣ − ١ = ٢.'],['ناتج (س + ٢)(س − ٢):',['س² − ٤','س² + ٤','س² − ٢','٢س'],'فرق بين مربعين.']],
 radic:[['√٤٩ = ؟',['٧','٨','٦','٤٩'],'٧ × ٧ = ٤٩.'],['√٢ × √٨ = ؟',['٤','√١٠','١٦','٢'],'√١٦ = ٤.'],['حل المعادلة √س = ٥:',['٢٥','٥','١٠','√٥'],'نربّع الطرفين.'],['في المثلث القائم: الضلع المقابل للزاوية القائمة اسمه:',['الوتر','الساق','القاعدة','الارتفاع'],'الوتر أطول ضلع.'],['أبسط صورة لـ √١٢:',['٢√٣','٣√٢','٤√٣','٦'],'√(٤×٣) = ٢√٣.']]
};
export const MATH = {
  k1: [C('الأعداد حتى ٥', 1, find(5)), C('العد حتى ١٠', 1, [find(10), after(10)]), C('المقارنة والتصنيف', 1, null, S.compare), C('الأشكال', 2, null, S.shapes1.slice(0, 3)), C('الجمع البسيط', 2, add(3, 2)), C('الأنماط', 2, null, S.pattern)],
  p1: [C('المقارنة والتصنيف', 1, null, S.compare), C('الأعداد حتى ٥', 1, [find(5), after(5)]), C('الموقع والنمط', 1, null, S.pattern), C('الأعداد حتى ١٠', 1, [find(10), after(10), before(10)]), C('الأعداد حتى ٢٠', 1, [find(20), after(20), before(20)]), C('الجمع', 1, add(5, 5)),
       C('الطرح', 2, sub(10)), C('طرائق الجمع والطرح', 2, [dbl(9), add(10, 9), sub(20), missing(9)]), C('القيمة المنزلية', 2, tensOnes(99)), C('القياس', 2, null, S.measure1), C('الأعداد والأنماط', 2, [skip, after(100)]), C('الأشكال الهندسية والكسور', 2, null, S.shapes1), C('النقود', 2, money, S.money1)],
  p2: [C('القيمة المنزلية حتى ١٠٠ والأنماط', 1, [tensOnes(99), skip, find(100)]), C('طرائق الجمع', 1, [add(10, 9), dbl(20), missing(20)]), C('طرائق الطرح', 1, sub(20)), C('تمثيل البيانات وقراءتها', 1, null, S.data), C('جمع الأعداد المكونة من رقمين', 1, add(60, 39)), C('طرح الأعداد المكونة من رقمين', 1, sub(99)),
       C('القياس: النقود والزمن', 2, [money, timeH], S.money1), C('الكسور', 2, null, S.frac1.slice(0, 3)), C('الأعداد حتى ١٠٠٠', 2, [hundreds, after(999), find(999)]), C('الأشكال الهندسية', 2, null, S.shapes2), C('القياس: الطول والمساحة', 2, [cmM, sqArea]), C('القياس: السعة والكتلة', 2, [gKg, mlL]), C('جمع الأعداد من ٣ أرقام وطرحها', 2, [add(500, 499), sub(999)])],
  p3: [C('القيمة المنزلية', 1, [hundreds, roundTen]), C('الجمع', 1, add(500, 499)), C('الطرح', 1, sub(999)), C('الضرب (١)', 1, tbl([2, 3, 4, 5, 10])), C('الضرب (٢)', 1, tbl([6, 7, 8, 9])),
       C('القسمة (١)', 2, divT([2, 3, 4, 5, 10])), C('القسمة (٢)', 2, divT([6, 7, 8, 9])), C('القياس', 2, [cmM, gKg, mlL, hourMin]), C('الكسور', 2, fracOf, S.frac1), C('الأشكال الهندسية', 2, [perim, sqArea], S.shapes2), C('عرض البيانات وتفسيرها', 2, null, S.data)],
  p4: [C('القيمة المنزلية', 1, [hundreds, roundTen]), C('الجمع والطرح', 1, [add(5000, 4999), sub(9999)]), C('تنظيم البيانات وعرضها وتفسيرها', 1, [range], S.data), C('الأنماط والجبر', 1, [skip, missing(50), evalExpr]), C('الضرب في عدد من رقم واحد', 1, [mulBig, mulTens]), C('الضرب في عدد من رقمين', 1, mul2x2),
       C('القسمة على عدد من رقم', 2, [div(2, 9), divBig]), C('الأشكال الهندسية والاستدلال المكاني', 2, null, S.geo3), C('القياس', 2, [perim, area, cmM, gKg]), C('الكسور الاعتيادية', 2, fracOf, S.frac1), C('الكسور العشرية', 2, decDiv10), C('جمع الكسور العشرية وطرحها', 2, [decAdd, decSub])],
  p5: [C('القيمة المنزلية والكسور العشرية', 1, [hundreds, decDiv10]), C('الجمع والطرح', 1, [decAdd, decSub]), C('الضرب', 1, [mul2x2, decMul, mulTens]), C('القسمة', 1, [divBig, decDiv10]), C('الجبر: العبارات والمعادلات', 1, [evalExpr, eq1, orderOps]), C('الكسور', 1, fracOf, S.frac2.slice(2, 5)),
       C('الإحصاء والاحتمال', 2, [mean, median, range], S.prob), C('القواسم والأعداد الأولية والكسور المتكافئة', 2, [gcf, lcm]), C('جمع الكسور وطرحها', 2, null, S.frac2.slice(0, 5)), C('القياس', 2, [cmM, gKg, mlL, hourMin]), C('الهندسة والمستوى الإحداثي', 2, [angleTri, translate], S.geo3), C('المحيط والمساحة والحجم', 2, [perim, area, volume])],
  p6: [C('الجبر: الأنماط والدوال', 1, [evalExpr, eq1, skip]), C('الإحصاء والتمثيلات البيانية', 1, [mean, median, range]), C('العمليات على الكسور العشرية', 1, [decAdd, decSub, decMul, decMul10]), C('الكسور الاعتيادية والعشرية', 1, [gcf, lcm, fracOf], S.frac2.slice(2, 4)), C('القياس: الطول والكتلة والسعة', 1, [cmM, gKg, mlL]),
       C('العمليات على الكسور', 2, null, S.frac2), C('النسبة والتناسب', 2, [ratio, unitRate]), C('النسبة المئوية والاحتمال', 2, [pct, discount], S.prob), C('الهندسة: الزوايا والمضلعات', 2, [angleTri, supp, compl, polySum]), C('القياس: المحيط والمساحة والحجم', 2, [perim, area, triArea, volume, circleish])],
  m1: [C('الجبر والدوال', 1, [evalExpr, orderOps2, power, eq1]), C('الأعداد الصحيحة', 1, [intAdd, intSub, intMul, ratDiv]), C('المعادلات الخطية والدوال', 1, [eq1, eq1m, eq2]), C('النسبة والتناسب', 1, [ratio, unitRate]),
       C('تطبيقات النسبة المئوية', 2, [pct, discount]), C('الإحصاء', 2, [mean, median, range]), C('الاحتمال', 2, null, S.prob), C('الهندسة: المضلعات', 2, [polySum, angleTri, supp, compl], S.geo3), C('القياس: المساحة والحجم', 2, [area, triArea, volume, cubeVol])],
  m2: [C('الأعداد النسبية', 1, [intAdd, intMul, ratDiv, decSub]), C('الأعداد الحقيقية ونظرية فيثاغورس', 1, [square, sqrt, pyth]), C('التناسب والتشابه', 1, [ratio, simTri, unitRate]), C('النسبة المئوية', 1, [pct, discount]), C('الهندسة والتحويلات الهندسية', 1, translate, S.trans),
       C('الإحصاء', 2, [mean, median, range]), C('الاحتمال', 2, null, S.prob), C('القياس: المساحة والحجم', 2, [area, triArea, volume, cubeVol]), C('المعادلات والمتباينات', 2, [eq2, ineq]), C('الدوال الخطية', 2, [linFn, slope])],
  m3: [C('المعادلات الخطية', 1, [eq2, eq1m]), C('العلاقات والدوال الخطية', 1, linFn), C('الدوال الخطية', 1, [slope, linFn]), C('المتباينات الخطية', 1, ineq), C('أنظمة المعادلات الخطية', 1, system),
       C('كثيرات الحدود', 2, expand, S.poly), C('التحليل والمعادلات التربيعية', 2, [factorSum, quad]), C('الدوال التربيعية', 2, [quadVal, vertex]), C('المعادلات الجذرية والمثلثات', 2, [sqrt, pyth], S.radic), C('الإحصاء والاحتمال', 2, [mean, median, range], S.prob)]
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
