// درس ومرح — island map with lesson lanterns.
// Every lesson of the chosen grade is a lantern: unstarted (dark) · in progress (lit) · جاهز للاختبار (golden, crowned).
// Math + English states use the site's own rules (shared/path.js: 20 answers, 85٪, 2 sessions; server states when a kid is signed in).
// ديرتي's lanterns are the village skills from the QuestionEngine (Exam-Ready = two modes passed).
import * as MR from './mastery.js?v=1';
const AR = '٠١٢٣٤٥٦٧٨٩', ar = v => String(v).replace(/\d/g, d => AR[d]);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATE = { off: 'ما بدأته', lit: 'قاعد تتعلّمه', ready: 'جاهز للاختبار' };
const LANTERN = st => `<svg viewBox="0 0 32 40" aria-hidden="true"><path d="M10 6h12M16 2v4" stroke="#2A1708" stroke-width="2.5"/><path d="M8 10q8-5 16 0v18q-8 5-16 0z" class="glass"/><path d="M8 10q8-5 16 0v18q-8 5-16 0z" fill="none" stroke="#2A1708" stroke-width="2.5"/><rect x="6" y="28" width="20" height="5" rx="2" fill="#8E5A2C" stroke="#2A1708" stroke-width="2"/><ellipse cx="16" cy="19" rx="4" ry="6" class="flame"/>${st === 'ready' ? '<path d="M9 2l3 4 4-5 4 5 3-4v6H9z" fill="#FFC93C" stroke="#2A1708" stroke-width="1.5" transform="translate(0 -3) scale(1 .8)"/>' : ''}</svg>`;

let PATH = null, server = null;
async function loadPath() { if (!PATH) PATH = await import('/play/shared/path.js?v=21'); return PATH; }
// signed-in kid: lesson states from the server (same RPC the site uses); guests: this device
async function loadServer() {
  try {
    const kid = JSON.parse(localStorage.getItem('dm_kid') || 'null');
    const tok = Object.keys(localStorage).find(k => /^sb-.*-auth-token$/.test(k));
    if (!kid || !tok) return null;
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    const sb = createClient('https://xhhxjmuipdtxytikyzab.supabase.co', 'sb_publishable_pYsNehU4c9dmaEg5zu05hQ_s2czwQeN', { auth: { persistSession: true } });
    const { data, error } = await sb.rpc('lesson_states', { p_student: kid.id });
    return error ? null : data;
  } catch (e) { return null; }
}
// guests: this device's progress through the shared rule; signed-in kids: the server already applied the same rule
const kidState = st => MR.lantern(st.state);
function localLesson(grade, subject, lesson) {
  let x = null; try { x = JSON.parse(localStorage.getItem('dm_lp') || '{}')[grade + '|' + subject + '|' + lesson]; } catch (e) {}
  const a = x ? x.a : 0, c = x ? x.c : 0, n = x ? x.s : 0;
  return { state: MR.state({ a, c, n, last: x ? x.last : 0 }), answers: a, sessions: n, accuracy: a ? Math.round(c / a * 100) : null, need: MR.need({ a, n }) };
}

export async function openMap(ctx) {
  const V = document.getElementById('mapView');
  V.hidden = false; document.body.classList.add('mapping');
  V.innerHTML = `<div class="mv"><header><h2>خريطة الجزر</h2><span class="g">${esc(ctx.gradeName)}</span><button class="bx" aria-label="رجوع لديرتي"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <div class="legend"><span><i class="lt off">${LANTERN('off')}</i>${STATE.off}</span><span><i class="lt lit">${LANTERN('lit')}</i>${STATE.lit}</span><span><i class="lt ready">${LANTERN('ready')}</i>${STATE.ready}</span></div>
    <p class="loading">نجهّز الفوانيس…</p><div class="isles"></div><div class="lpop" hidden role="dialog" aria-live="polite"></div></div>`;
  const close = () => { V.hidden = true; V.innerHTML = ''; document.body.classList.remove('mapping'); };
  V.querySelector('.bx').onclick = close;
  const P = await loadPath().catch(() => null);
  if (server === null) server = await loadServer();
  const isles = [];
  if (P) for (const [subject, name, sub, cover] of [['math', 'مملكة الأرقام', 'رياضيات', 'workshop'], ['english', 'جزيرة الكلمات', 'إنجليزي', 'english']]) {
    const sel = { grade: ctx.grade, subject, unit: -1, sem: 0 };
    const rec = P.recommend(sel, server);
    await MR.syncRule();
    const ls = P.lessons(sel).map(u => { const st = server ? P.stateOf(sel, u.t, server) : localLesson(ctx.grade, subject, u.t); return { t: u.t, i: u.i, st, s: kidState(st) }; });
    isles.push({ id: subject, name, sub, cover, ls, next: rec && rec.unit ? rec.unit.t : null, sel });
  }
  const village = ctx.skills.map(k => ({ t: k.name, full: k.full, key: k.key, s: k.s, st: k }));
  isles.splice(1, 0, { id: 'home', name: 'ديرتي', sub: 'مهارات الديرة', cover: 'town', ls: village, next: (village.find(v => v.s === 'lit') || village.find(v => v.s === 'off') || {}).t });
  isles.push({ id: 'sci', name: 'وادي الاكتشاف', sub: 'العلوم', soon: true, cover: 'lab' }, { id: 'story', name: 'غابة الحكايات', sub: 'لغتي', soon: true, cover: 'english' });
  V.querySelector('.loading').remove();
  const box = V.querySelector('.isles');
  box.innerHTML = isles.map(I => `<section class="isle ${I.soon ? 'soon' : ''}" aria-label="${esc(I.name)}">
    <div class="ih"><img src="/world/a/cover_${I.cover}.webp" alt="" loading="lazy"><div><h3>${esc(I.name)}</h3><small>${esc(I.sub)}${I.ls ? '، ' + ar(I.ls.filter(l => l.s === 'ready').length) + ' من ' + ar(I.ls.length) + ' جاهز' : ''}</small></div>${I.soon ? '<span class="soonb">قريبًا</span>' : ''}</div>
    ${I.soon ? '<p class="sp">هذي الجزيرة قاعدين نجهّزها.</p>' : `<ol class="path">${I.ls.map((l, k) => `<li><button class="lt ${l.s} ${l.t === I.next ? 'next' : ''}" data-isle="${I.id}" data-k="${k}" aria-label="${esc(l.t)} — ${STATE[l.s]}">${LANTERN(l.s)}<span class="ln">${esc(l.t)}</span></button></li>`).join('')}</ol>`}
  </section>`).join('');
  const pop = V.querySelector('.lpop');
  box.querySelectorAll('button.lt').forEach(b => b.onclick = () => {
    const I = isles.find(x => x.id === b.dataset.isle), l = I.ls[+b.dataset.k];
    const st = l.st || {};
    const a = I.id === 'home' ? st.total.a : st.answers || 0, n = I.id === 'home' ? st.total.n : st.sessions || 0, acc = I.id === 'home' ? Math.round(st.acc * 100) : st.accuracy;
    const nd = MR.need({ a, n });
    const prog = !a ? 'ما بدأته للحين' : `${ar(a)} جواب، دقة ${ar(acc ?? 0)}٪، ${ar(n)} جلسات` + (l.s !== 'ready' ? ` — باقي ${nd.answers ? ar(nd.answers) + ' جواب' : ''}${nd.answers && nd.sessions ? ' و' : ''}${nd.sessions ? (nd.sessions === 1 ? 'جلسة ثانية' : ar(nd.sessions) + ' جلسات') : ''}${!nd.answers && !nd.sessions ? 'دقة ' + ar(Math.round(MR.RULE.min_accuracy * 100)) + '٪' : ''}` : '');
    pop.innerHTML = `<b>${esc(l.full || l.t)}</b><span class="ps ${l.s}">${st.state === 'review' ? MR.LABEL.review : STATE[l.s]}</span><small>${prog}</small><div class="row"><button class="btn ok" id="lGo">${I.id === 'home' ? 'روح لها في ديرتي' : 'ابدأ الدرس'}</button><button class="btn" id="lX">رجوع</button></div>`;
    pop.hidden = false; pop.querySelector('#lGo').focus();
    pop.querySelector('#lX').onclick = () => { pop.hidden = true; };
    pop.querySelector('#lGo').onclick = () => {
      if (I.id === 'home') { close(); ctx.goVillage(l.key); return; }
      const game = PATH.pickGame(l.st, I.id, l.t);
      PATH.go(I.sel, l.i, game);   // the existing games get this lesson; their results feed these same lanterns
    };
  });
  const nb = box.querySelector('.lt.next'); if (nb) nb.scrollIntoView({ block: 'nearest', inline: 'center' });
}
