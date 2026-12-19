// درس ومرح — QuestionEngine
// One engine for every subject. A generator is a JSON file (see gen/*.json) that declares:
//   params   : {name: {min,max} | {pick:[...]} | {fromPool:"param"} | {switch:"param", cases:{...}}}
//   byGrade  : per-grade overrides of params + an optional "modes" whitelist
//   modes    : forward | inverse | error_spot | exam_mirror — each with weight w, prompt, say, answer, distractors
//   hint     : one gentle Saqqour hint (template)
//   curated  : hand-written items served first
// Anti-fatigue: mode cooldown, a 15-item parameter-signature window, spaced re-queue of missed items.
// Exhaustion fallback (never an "out of questions" screen): curated → generator → SR remix → stretch → sandbox.

import * as M from './mastery.js?v=1';
export const MODES = ['forward', 'inverse', 'error_spot', 'exam_mirror'];
export const MODE_NAMES = { forward: 'مباشر', inverse: 'عكسي (المجهول)', error_spot: 'اكتشف الخطأ', exam_mirror: 'مثل الاختبار' };
const GRADES = ['k1', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'm1', 'm2', 'm3'];
const WINDOW = 15;               // last N parameter signatures that may not repeat
const SR_STEPS = [3, 7, 15];     // a missed item comes back after 3, then 7, then 15 more questions
const AR = '٠١٢٣٤٥٦٧٨٩';
export const ar = v => String(v).replace(/\d/g, d => AR[d]);
const isEn = s => /[A-Za-z]/.test(s) && !/[\u0600-\u06FF]/.test(s);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- a tiny safe arithmetic evaluator (no eval): + - * / ( ) numbers and param names ----------
function evalExpr(src, vars) {
  const t = String(src).match(/\d+(\.\d+)?|[A-Za-z_]\w*|[-+*/()]/g) || [];
  let i = 0;
  const peek = () => t[i], next = () => t[i++];
  const prim = () => {
    const x = next();
    if (x === '(') { const v = sum(); next(); return v; }
    if (x === '-') return -prim();
    if (/^\d/.test(x)) return parseFloat(x);
    if (!(x in vars)) throw new Error('unknown ' + x);
    return +vars[x];
  };
  const prod = () => { let v = prim(); while (peek() === '*' || peek() === '/') { const o = next(), r = prim(); v = o === '*' ? v * r : v / r; } return v; };
  const sum = () => { let v = prod(); while (peek() === '+' || peek() === '-') { const o = next(), r = prod(); v = o === '+' ? v + r : v - r; } return v; };
  return sum();
}
// "{w}{rule}" → text, numbers shown in Arabic digits inside Arabic sentences
const fill = (tpl, p) => {
  const en = isEn(tpl.replace(/\{\w+\}/g, ''));
  return tpl.replace(/\{(\w+)\}/g, (_, k) => k in p ? (en || typeof p[k] !== 'number' ? String(p[k]) : ar(p[k])) : '');
};
// an answer is an arithmetic expression (math) or a template (words)
const value = (spec, p) => /\{/.test(spec) ? fill(spec, p) : evalExpr(spec, p);

export class QuestionEngine {
  constructor(gens, saved, visit) {
    this.visit = visit || Math.random().toString(36).slice(2, 10);   // one sitting = one visit to ديرتي
    this.g = Object.fromEntries(gens.map(x => [x.id, x]));
    const s = saved || {};
    this.st = { n: s.n || 0, hist: s.hist || [], lastModes: s.lastModes || [], sr: s.sr || [], stats: s.stats || {}, missed: s.missed || [], curatedDone: s.curatedDone || [], tot: s.tot || {} };
  }
  state() { return this.st; }

  // ---------- params for a grade (rush = one grade above) ----------
  spec(gen, grade, rush) {
    let gi = GRADES.indexOf(grade); if (gi < 0) gi = 3;
    if (rush) gi = Math.min(GRADES.length - 1, gi + 1);
    // nearest defined override at or below the grade
    let over = {};
    for (let k = gi; k >= 0; k--) if (gen.byGrade && gen.byGrade[GRADES[k]]) { over = gen.byGrade[GRADES[k]]; break; }
    const params = { ...gen.params };
    for (const [k, v] of Object.entries(over)) if (k !== 'modes') params[k] = v;
    const modes = (over.modes || Object.keys(gen.modes)).filter(m => gen.modes[m]);
    return { params, modes, grade: GRADES[gi] };
  }
  roll(gen, params) {
    const p = {};
    for (const [k, d] of Object.entries(params)) {
      if (d.min !== undefined) p[k] = rnd(d.min, d.max);
      else if (d.pick) p[k] = pick(d.pick);
      else if (d.fromPool) p[k] = pick(gen.pools[p[d.fromPool]]);
      else if (d.switch) p[k] = d.cases[p[d.switch]];
    }
    return p;
  }
  sig(genId, mode, p) { return genId + '|' + mode + '|' + Object.keys(p).sort().map(k => k + '=' + p[k]).join(','); }

  // ---------- choose a mode: weights × exam filter × cooldown (no mode 3 times in a row) ----------
  chooseMode(gen, modes, opt) {
    const recent = this.st.lastModes.slice(-2);
    const w = modes.map(m => {
      let x = gen.modes[m].w || 1;
      if (opt.exam) x *= m === 'exam_mirror' ? 4 : m === 'inverse' ? 2 : 1;
      if (recent.length === 2 && recent.every(r => r === m)) x = 0;   // cooldown
      else if (recent[recent.length - 1] === m) x *= 0.5;
      return x;
    });
    let tot = w.reduce((a, b) => a + b, 0);
    if (!tot) return modes[0];
    let r = Math.random() * tot;
    for (let i = 0; i < modes.length; i++) { r -= w[i]; if (r <= 0) return modes[i]; }
    return modes[modes.length - 1];
  }

  // ---------- next question ----------
  // opt: {gen:'math.mul.arrays', grade:'p3', exam:false, rush:false}
  next(opt) {
    const gen = this.g[opt.gen]; this.st.n++;
    const sp = this.spec(gen, opt.grade, opt.rush);
    // 1) spaced re-queue: a missed item that is due comes back first, remixed to a sibling mode when possible
    const due = this.st.sr.find(x => x.gen === gen.id && x.due <= this.st.n);
    if (due && !opt.rush) {
      const remix = sp.modes.filter(m => m !== due.mode);
      const mode = due.step > 0 && remix.length ? pick(remix) : due.mode;
      return this.build(gen, mode, due.params, 'sr', sp.grade);
    }
    // 2) curated items first (once each)
    if (!opt.rush && gen.curated) {
      const c = gen.curated.find((x, i) => !this.st.curatedDone.includes(gen.id + i) && sp.modes.includes(x.mode));
      if (c) { this.st.curatedDone.push(gen.id + gen.curated.indexOf(c)); return this.build(gen, c.mode, { ...this.roll(gen, sp.params), ...c.params }, 'curated', sp.grade); }
    }
    // 3) generator, avoiding the last 15 signatures
    const mode = this.chooseMode(gen, sp.modes, opt);
    for (let t = 0; t < 40; t++) {
      const p = this.roll(gen, sp.params);
      if (!this.st.hist.includes(this.sig(gen.id, mode, p))) return this.build(gen, mode, p, opt.rush ? 'rush' : 'gen', sp.grade);
    }
    // 3b) a small grade space (e.g. counting 1–5): relax the window to the last 4 before leaving the generator
    for (let t = 0; t < 40; t++) {
      const p = this.roll(gen, sp.params);
      if (!this.st.hist.slice(-4).includes(this.sig(gen.id, mode, p))) return this.build(gen, mode, p, 'review', sp.grade);
    }
    // 4) the grade's space is small and used up → SR remix of an older miss
    const old = this.st.sr.find(x => x.gen === gen.id);
    if (old) return this.build(gen, pick(sp.modes), old.params, 'sr', sp.grade);
    // 5) stretch pack: one grade up
    const st = this.spec(gen, opt.grade, true);
    for (let t = 0; t < 40; t++) {
      const p = this.roll(gen, st.params);
      if (!this.st.hist.includes(this.sig(gen.id, mode, p))) return this.build(gen, mode, p, 'stretch', st.grade);
    }
    // 6) sandbox: still a real question (repeats allowed), and the game switches to decoration mode + parent prompt
    return this.build(gen, mode, this.roll(gen, sp.params), 'sandbox', sp.grade);
  }

  build(gen, mode, p0, source, grade) {
    const M = gen.modes[mode], p = { ...p0 };
    // dependent params (e.g. the «other» ending) follow the final values, also for curated items
    for (const [k, d] of Object.entries(gen.params || {})) if (d.switch) p[k] = d.cases[p[d.switch]];
    for (const [k, e] of Object.entries(M.derive || {})) p[k] = evalExpr(e, p);
    const right = value(M.answer, p);
    let options, answer, claim;
    if (mode === 'error_spot') {
      // show a claim that is right half of the time; the child decides صح / غلط
      const wrongs = (M.distractors || []).map(d => value(d, p)).filter(v => v !== right && (typeof v !== 'number' || v > 0));
      const ok = Math.random() < 0.5 || !wrongs.length;
      claim = ok ? right : pick(wrongs);
      p.claim = typeof claim === 'number' ? claim : claim;
      options = ['صح ✓', 'غلط ✗']; answer = ok ? 0 : 1;
    } else {
      const ds = [...new Set((M.distractors || []).map(d => value(d, p)))].filter(v => v !== right && (typeof v !== 'number' || v >= 0));
      options = shuffle([right, ...shuffle(ds).slice(0, 3)]);
      answer = options.indexOf(right);
    }
    // spoken with recorded human clips: fixed phrases ({k}), numbers ({n}: a param or expression) and recorded words ({t})
    const sayT = M.voice ? M.voice.map(s => s.n !== undefined ? { n: Number(value(s.n, p)) } : s.t ? { t: fill(s.t, p) } : s).filter(s => s.n === undefined || Number.isFinite(s.n))
      : Array.isArray(M.say) ? M.say.map(s => s.t ? { t: fill(s.t, p) } : s) : [{ t: fill(M.say || M.prompt, p) }];
    const sig = this.sig(gen.id, mode, p0);
    this.st.hist.push(sig); if (this.st.hist.length > WINDOW) this.st.hist.shift();
    this.st.lastModes.push(mode); if (this.st.lastModes.length > 4) this.st.lastModes.shift();
    const fmt = v => typeof v === 'number' ? ar(v) : String(v);
    return {
      id: sig + '#' + this.st.n, gen: gen.id, subject: gen.subject, skill: gen.skill, mode, source, grade, params: p0,
      prompt: fill(M.prompt, p), say: sayT, options: options.map(fmt), answer,
      right: fmt(right), hint: fill(gen.hint || '', p), exam: !!M.exam,
      render: gen.render ? Object.fromEntries(Object.entries(gen.render).map(([k, v]) => [k, k === 'kind' ? v : (v in p ? p[v] : fill(v, p))])) : null
    };
  }

  // ---------- record an answer: stats per skill × mode, spaced re-queue of misses ----------
  record(q, ok, tries = 1) {
    const sk = this.st.stats[q.gen] = this.st.stats[q.gen] || {};
    const m = sk[q.mode] = sk[q.mode] || { a: 0, c: 0 };
    m.a++; if (ok && tries === 1) m.c++;
    // totals for the shared mastery rule: answers, first-try right, separate sittings, last answer
    const T = this.st.tot = this.st.tot || {}, t = T[q.gen] = T[q.gen] || { a: 0, c: 0, sit: [], last: 0 };
    t.a++; if (ok && tries === 1) t.c++; t.last = Date.now();
    if (!t.sit.includes(this.visit)) { t.sit.push(this.visit); if (t.sit.length > 12) t.sit.shift(); t.n = (t.n || 0) + 1; }
    const i = this.st.sr.findIndex(x => x.gen === q.gen && JSON.stringify(x.params) === JSON.stringify(q.params));
    if (!ok || tries > 1) {
      const step = i >= 0 ? Math.min(this.st.sr[i].step + 1, SR_STEPS.length - 1) : 0;
      const it = { gen: q.gen, mode: q.mode, params: q.params, step, due: this.st.n + SR_STEPS[step] };
      if (i >= 0) this.st.sr[i] = it; else this.st.sr.push(it);
      this.st.missed.unshift({ gen: q.gen, mode: q.mode, prompt: q.prompt, at: Date.now() });
      this.st.missed = this.st.missed.slice(0, 12);
    } else if (i >= 0 && q.source === 'sr') {
      // answered right when it came back: one step further, or done after the last step
      if (this.st.sr[i].step >= SR_STEPS.length - 1) this.st.sr.splice(i, 1);
      else { this.st.sr[i].step++; this.st.sr[i].due = this.st.n + SR_STEPS[this.st.sr[i].step]; }
    }
  }

  // ---------- mastery: the shared rule (mastery.js ← public.mastery_rule()) — same as every lesson on the site ----------
  // question types (forward / inverse / error_spot / exam_mirror) stay as a diagnostic for parents, they do not gate readiness
  skill(genId) {
    const s = this.st.stats[genId] || {};
    let t = (this.st.tot || {})[genId];
    if (!t) {   // saves from before the shared rule: rebuild totals from the per-type counts (counted as one sitting)
      const sum = Object.values(s).reduce((x, m) => ({ a: x.a + m.a, c: x.c + m.c }), { a: 0, c: 0 });
      t = { a: sum.a, c: sum.c, n: sum.a ? 1 : 0, last: 0 };
    }
    const total = { a: t.a, c: t.c, n: t.n || 0 }, st = M.state({ a: t.a, c: t.c, n: t.n || 0, last: t.last });
    const examReady = st === 'mastered';
    const passed = MODES.filter(m => s[m] && s[m].a >= 4 && s[m].c / s[m].a >= 0.8);   // diagnostic only
    // kid-facing ring: not started / review → dashed · practising → glowing · mastered → crowned
    const ring = examReady ? 'crowned' : st === 'practising' ? 'glow' : 'practice';
    return { modes: s, total, acc: t.a ? t.c / t.a : 0, passed, examReady, state: st, need: M.need({ a: t.a, n: t.n || 0 }), ring, due: this.st.sr.filter(x => x.gen === genId).length };
  }
}
