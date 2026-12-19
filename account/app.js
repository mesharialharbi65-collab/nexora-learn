// درس ومرح — لوحة ولي الأمر الحقيقية (بيانات من السيرفر فقط)
import { sb, setKid, currentKid } from '/play/shared/dm.js?v=29';
import { STAGES, gradeName, getSel, setSel, unitInfo } from '/play/shared/curriculum.js?v=21';
import { recommend, stateOf } from '/play/shared/path.js?v=21';
import { mascot } from '/play/shared/mascot.js?v=21';
const $ = id => document.getElementById(id);
const ar = n => Number(n).toLocaleString('ar-SA', { maximumFractionDigits: 0 });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast = t => { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2600); };
const SUBJ = { math:'الرياضيات', english:'الإنجليزي', science:'العلوم', arabic:'لغتي', logic:'التفكير المنطقي' };
const GAME = { quiz:'تحدي المعرفة', falcon:'مغامرة الصقر', 'falcon-en':'مغامرة الصقر', runner:'الركض السريع', balloons:'فقّع البالونات', camel:'جمّول الجوعان', english:'مشوار الدروس', puzzle:'مكينة الجمل', spell:'تهجئة الكلمات', teams:'تحدي الفرق', memory:'ذاكرة الأبطال', tower:'ابنِ برجك', code:'لغز البرمجة', detective:'المحقق الصغير', treasure:'البحث عن الكنز' };
const COLORS = ['#FFC93C','#3DD68C','#2EC4F1','#FF8FC7','#E58A3C','#FF8A3D'];
const pct = (c, a) => a ? Math.round(c / a * 100) : null;
const show = id => ['auth','recover','loading','empty','app'].forEach(x => $(x).classList.toggle('hide', x !== id));
const DAY = 864e5, today = new Date(); today.setHours(0,0,0,0);
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
const fmtD = (d, long) => d.toLocaleDateString('ar-SA-u-ca-gregory', long ? { weekday:'long', day:'numeric', month:'long' } : { day:'numeric', month:'short' });
const wkDay = d => d.toLocaleDateString('ar-SA', { weekday:'short' });
const rel = t => { const d = new Date(t), dd = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / DAY); return dd <= 0 ? 'اليوم' : dd === 1 ? 'أمس' : fmtD(d); };
['logoM'].forEach(i => $(i).innerHTML = mascot('idle', { size: 38, static: true }));
$('authM').innerHTML = mascot('hi', { size: 120 }); $('emptyM').innerHTML = mascot('hi', { size: 130 });

let user = null, profile = null, kids = [], kid = null, S = null, REP = null, RANGE = null, goalsRow = null, LST = [];

import { wireAuth } from './auth.js?v=21';
// ================= الرأس والأبناء =================
function renderTabs(){
  $('kidTabs').innerHTML = kids.map(k => `<button class="kid ${k === kid ? 'on' : ''}" data-k="${k.id}" aria-pressed="${k === kid}"><span class="av" style="background:${esc(k.avatar?.color || '#FFC93C')}">${mascot('idle', { size: 32, static: true })}</span>${esc(k.nickname)}</button>`).join('') + `<button class="kid add" data-add>+ إضافة طفل</button>`;
  $('kidTabs').querySelectorAll('[data-k]').forEach(b => b.onclick = () => selectKid(kids.find(k => k.id === b.dataset.k)));
  bindAdd();
}
function bindAdd(){ document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => openKid(null)); }
$('bell').onclick = e => { e.stopPropagation(); $('notes').classList.toggle('open'); $('bell').querySelector('.dm-dot')?.remove(); try { localStorage.setItem('dm_seen_' + (kid && kid.id), Date.now()); } catch(e){} };
document.addEventListener('click', e => { if (!$('notes').contains(e.target)) $('notes').classList.remove('open'); });
$('gear').onclick = () => $('settings').scrollIntoView({ behavior:'smooth' });
function renderNotes(){
  const seen = +(localStorage.getItem('dm_seen_' + kid.id) || 0), list = [];
  (REP?.badges_recent || []).forEach(b => list.push({ i:b.icon, t:`${esc(kid.nickname)} حصل على شارة «${esc(b.name)}»`, at:b.earned_at }));
  (S?.missions || []).filter(m => m.done).forEach(m => list.push({ i:'✅', t:`خلّص مهمة «${esc(m.title)}»`, at:null }));
  if (REP?.last_play){ const d = Math.round((Date.now() - new Date(REP.last_play)) / DAY); if (d >= 3) list.push({ i:'⏰', t:`${esc(kid.nickname)} ما لعب من ${ar(d)} أيام`, at:null }); }
  $('noteList').innerHTML = list.length ? list.map(n => `<div class="note"><i style="background:var(--dm-brand-50)">${n.i}</i><div>${n.t}<small>${n.at ? rel(n.at) : ''}</small></div></div>`).join('') : '<div class="dm-empty">ما فيه إشعارات جديدة</div>';
  const fresh = list.some(n => n.at && new Date(n.at).getTime() > seen) && $('nBadges').checked;
  if (fresh && !$('bell').querySelector('.dm-dot')) $('bell').insertAdjacentHTML('beforeend', '<span class="dm-dot"></span>');
}
try { $('nBadges').checked = localStorage.getItem('dm_n_badges') !== '0'; } catch(e){ $('nBadges').checked = true; }
$('nBadges').onchange = () => { try { localStorage.setItem('dm_n_badges', $('nBadges').checked ? '1' : '0'); } catch(e){} renderNotes(); };

// ================= إضافة / تعديل طفل =================
let editing = null, color = COLORS[0];
$('kGrade').innerHTML = STAGES.flatMap(s => s.grades).map(g => `<option value="${g}">${gradeName(g)}</option>`).join('');
const paintColors = () => { $('kColors').innerHTML = COLORS.map(c => `<button type="button" class="${c === color ? 'on' : ''}" style="background:${c}" data-c="${c}" aria-label="لون"></button>`).join(''); $('kColors').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { color = b.dataset.c; paintColors(); }); };
function openKid(k){ editing = k; $('kTitle').textContent = k ? 'تعديل ' + k.nickname : 'طفل جديد'; $('kName').value = k ? k.nickname : ''; $('kGrade').value = k ? k.grade : (getSel().grade || 'p1'); color = k?.avatar?.color || COLORS[kids.length % COLORS.length]; paintColors(); $('kErr').textContent = ''; $('kidModal').classList.add('open'); $('kName').focus(); }
$('kCancel').onclick = () => $('kidModal').classList.remove('open');
$('kSave').onclick = async () => {
  const nickname = $('kName').value.trim(); if (!nickname){ $('kErr').textContent = 'اكتب اسم مستعار'; return; }
  const row = { nickname, grade: $('kGrade').value, avatar: { face:'🦅', color } }; $('kSave').disabled = true;
  try {
    if (editing){ const { error } = await sb.from('students').update(row).eq('id', editing.id); if (error) throw error; if (currentKid()?.id === editing.id) setKid({ ...currentKid(), ...row }); }
    else { const { data, error } = await sb.from('students').insert({ ...row, parent_id: user.id }).select().single(); if (error) throw error; editing = data; }
    $('kidModal').classList.remove('open'); await loadKids(editing.id); toast('✅ انحفظ');
  } catch(e){ $('kErr').textContent = 'ما انحفظ: ' + e.message; } finally { $('kSave').disabled = false; }
};
function playAs(k){ setKid({ id:k.id, nickname:k.nickname, grade:k.grade, avatar:k.avatar }); const s = getSel(); if (s.grade !== k.grade){ s.grade = k.grade; s.unit = -1; } setSel(s); location.href = '/play/games/'; }

// ================= البيانات =================
async function loadKids(pickId){
  const { data, error } = await sb.from('students').select('*').order('created_at'); kids = error ? [] : data;
  if (!kids.length){ $('topbar').classList.remove('hide'); renderTabs(); show('empty'); bindAdd(); return; }
  const want = kids.find(k => k.id === pickId) || kids.find(k => k.id === currentKid()?.id) || kids[0];
  await selectKid(want);
}
async function selectKid(k){
  kid = k; renderTabs(); show('loading');
  const f = new Date(today - 27 * DAY);
  const [s, r, g, ls] = await Promise.all([
    sb.rpc('student_summary', { p_student: k.id }),
    sb.rpc('student_report', { p_student: k.id, p_from: iso(f), p_to: iso(today) }),
    sb.from('student_goals').select('*').eq('student_id', k.id).maybeSingle(),
    sb.rpc('lesson_states', { p_student: k.id })
  ]);
  if (s.error || r.error){ show('app'); $('hello').innerHTML = '<div class="dm-alert err">ما قدرنا نجيب التقرير، جرّب تحدّث الصفحة.</div>'; return; }
  S = s.data; REP = r.data; goalsRow = g.data || null; RANGE = null; LST = ls.data || [];
  show('app'); renderAll();
}
const rowsOf = rep => (rep?.days || []).map(x => ({ d: new Date(String(x.day).slice(0, 10) + 'T00:00:00'), minutes: x.minutes, games: x.games, lessons: x.lessons,
  mAcc: x.math_a ? Math.round(x.math_c / x.math_a * 100) : null, eAcc: x.eng_a ? Math.round(x.eng_c / x.eng_a * 100) : null, answers: x.answers, correct: x.correct }));

// ================= الأقسام =================
const ICON = {
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  book:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M9 8h6"/></svg>',
  pad:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="11" rx="5"/><path d="M7 11v3M5.5 12.5h3"/><circle cx="16" cy="11.5" r="1"/><circle cx="18" cy="13.5" r="1"/></svg>',
  target:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z"/></svg>',
  fire:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2s5 4.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 10.5 11C10.5 7 12 2 12 2z"/></svg>',
  up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>',
  alert:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/></svg>',
  medal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="15" r="6"/><path d="M8 3l4 6 4-6"/><path d="M12 12.5v5"/></svg>',
  bulb:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>'
};
function delta(a, b, unit=''){ if (b == null || a == null) return ''; const d = a - b; if (!d) return `<span class="delta eq">نفس الأسبوع الماضي</span>`; return `<span class="delta ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${ar(Math.abs(d))}${unit} عن الأسبوع الماضي</span>`; }
function renderHello(){
  const span = (S.next_level_xp || S.xp + 1) - S.level_xp, p = Math.max(3, Math.min(100, (S.xp - S.level_xp) / span * 100));
  const rows = rowsOf(REP).slice(-7), mins = sum(rows, x => x.minutes), days = rows.filter(x => x.minutes > 0 || x.games > 0).length, g = goals();
  const nx = nextAction();
  $('hello').innerHTML = `<div>${mascot(S.streak >= 3 ? 'cheer' : 'hi', { size: 92 })}</div>
    <div><h1>${esc(kid.nickname)} · ${gradeName(kid.grade)}</h1><p>${S.games ? (S.streak >= 2 ? `ماشاء الله، يتعلّم ${ar(S.streak)} أيام ورا بعض 🔥 — ` : '') + `تدرّب ${ar(days)} ${days >= 3 && days <= 10 ? 'أيام' : 'يوم'} من ٧، و${ar(mins)} دقيقة من هدف ${ar(g.minutes)} دقيقة.` : 'ما لعب للحين — اضغط «العب باسمه» تحت وخلّه يبدأ 🎮'}</p>
    ${nx ? `<div class="nextAct"><b>الخطوة الجاية:</b> ${esc(nx.subjectName)} — «${esc(nx.unit.t)}» <span>${esc(nx.reason)}</span><button class="dm-btn dm-btn-ok dm-btn-sm" id="nxGo">العب «${esc(nx.game.t)}» باسمه ▶</button></div>` : ''}</div>
    <div class="lvl"><div style="display:flex;justify-content:space-between;align-items:baseline"><span>المستوى</span><b>${ar(S.level)}</b></div>
    <div style="font-weight:800">${esc(S.level_title || '')}</div><div class="dm-bar"><i style="width:${p}%;--c:var(--dm-sun)"></i></div>
    <small style="opacity:.8;font-weight:700">${S.next_level_xp ? `${ar(S.next_level_xp - S.xp)} نقطة للمستوى ${ar(S.level + 1)}` : 'أعلى مستوى!'}</small></div>`;
}
// خطوة واحدة واضحة لولي الأمر: من نفس محرّك «التالي لك»، على المادة اللي فيها مراجعة أو مادة التركيز
function nextAction(){
  try{
    const g = goals(), order = g.focus ? [g.focus, g.focus === 'math' ? 'english' : 'math'] : ['math', 'english'];
    let best = null;
    for (const subject of order){
      const r = recommend({ grade: kid.grade, subject, sem: 0, unit: -1 }, LST); if (!r) continue;
      r.subject = subject; r.subjectName = subject === 'math' ? 'الرياضيات' : 'الإنجليزي';
      if (!best || (r.state.state === 'review' && best.state.state !== 'review')) best = r;
    }
    return best;
  }catch(e){ return null; }
}
function wireNext(){
  const b = document.getElementById('nxGo'); if (!b) return; const nx = nextAction(); if (!nx) return;
  b.onclick = () => { setKid({ id:kid.id, nickname:kid.nickname, grade:kid.grade, avatar:kid.avatar }); setSel({ ...getSel(), grade: kid.grade, subject: nx.subject, sem: 0, unit: nx.unit.i }); location.href = '/play/' + nx.game.href; };
}
function renderKpis(){
  const rows = rowsOf(REP), w = rows.slice(-7), p = rows.slice(-14, -7);
  const acc = (r) => { const a = sum(r, x => x.answers), c = sum(r, x => x.correct); return a ? Math.round(c / a * 100) : null; };
  const m = sum(w, x => x.minutes), pm = sum(p, x => x.minutes), l = sum(w, x => x.lessons), pl = sum(p, x => x.lessons), g = sum(w, x => x.games), pg = sum(p, x => x.games), a = acc(w), pa = acc(p);
  const last = REP.last_play ? rel(REP.last_play) : '—';
  const K = [
    { ic:'clock', bg:'var(--dm-brand-50)', c:'var(--dm-brand)', v:ar(m), u:'دقيقة', t:'وقت التعلم', e:'مجموع دقائق اللعب', d:delta(m, pm, ' د') },
    { ic:'book', bg:'var(--dm-math-50)', c:'var(--dm-math)', v:ar(l), u:'درس', t:'دروس مكتملة', e:'٥ أسئلة فأكثر بدقة ٨٠٪', d:delta(l, pl) },
    { ic:'pad', bg:'var(--dm-eng-50)', c:'var(--dm-eng)', v:ar(g), u:'لعبة', t:'ألعاب مكتملة', e:'لعبها لين النهاية', d:delta(g, pg) },
    { ic:'target', bg:'var(--dm-ok-50)', c:'var(--dm-ok)', v:a == null ? '—' : ar(a) + '٪', u:'', t:'متوسط الإجابات الصحيحة', e:a == null ? 'لا توجد بيانات كافية' : 'من كل الأسئلة', d:delta(a, pa, '٪') },
    { ic:'star', bg:'#FFF6D6', c:'#C98A00', v:ar(S.level), u:'', t:'المستوى الحالي', e:esc(S.level_title || ''), d:'' },
    { ic:'fire', bg:'#FFE9E2', c:'#E5484D', v:ar(S.streak), u:'يوم', t:'أيام ورا بعض', e:'آخر لعب: ' + last, d:'' }
  ];
  $('kpis').innerHTML = K.map((k, i) => `<div class="kpi dm-in" style="animation-delay:${i * 50}ms"><div class="ic" style="background:${k.bg};color:${k.c}">${ICON[k.ic]}</div><b>${k.v}<small>${k.u}</small></b><span>${k.t}</span><em>${k.e}</em>${k.d}</div>`).join('');
}
function ring(p, c){ const r = 40, C = 2 * Math.PI * r; return `<div class="ring"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="${r}" fill="none" stroke="#ECE8F8" stroke-width="10"/><circle cx="48" cy="48" r="${r}" fill="none" stroke="${c}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * (p || 0) / 100} ${C}" transform="rotate(-90 48 48)"/></svg><b>${p == null ? '—' : ar(p) + '٪'}</b></div>`; }
function weeksAcc(key){ const rows = rowsOf(REP); return [3,2,1,0].map(w => { const r = rows.slice(rows.length - 7 * (w + 1), rows.length - 7 * w); const t = r.filter(x => (key === 'm' ? x.mAcc : x.eAcc) != null); return t.length ? Math.round(sum(t, x => key === 'm' ? x.mAcc : x.eAcc) / t.length) : null; }); }
function subjectCard(key){
  const isM = key === 'math', c = isM ? 'var(--dm-math)' : 'var(--dm-eng)', L = (REP.lessons || []).filter(x => x.subject === key);
  const dA = (REP.days || []).reduce((s, x) => s + (isM ? x.math_a : x.eng_a), 0), dC = (REP.days || []).reduce((s, x) => s + (isM ? x.math_c : x.eng_c), 0);
  const mastery = dA >= 5 ? Math.round(dC / dA * 100) : null;
  // الإتقان من محرك السيرفر: ٨٥٪ + ٢٠ جواب + جولتين
  const st = LST.filter(x => x.subject === key), done = st.filter(x => x.state === 'mastered'), review = st.filter(x => x.state === 'review' || (x.answers >= 10 && x.accuracy < 75)).sort((a, b) => a.accuracy - b.accuracy);
  const units = unitInfo(kid.grade, key), sel0 = { grade: kid.grade, subject: key };
  const map = units.map((u, i) => { const x = stateOf(sel0, u.t, LST); return `<i class="ls ${x.state}" title="${esc(u.t)} — ${({not_started:'ما بدأه',practising:'يتدرّب',mastered:'أتقنه',review:'يحتاج مراجعة'})[x.state]}"></i>`; }).join('');
  const wk = weeksAcc(isM ? 'm' : 'e');
  const trend = wk[3] != null && wk[0] != null ? (wk[3] >= wk[0] ? `تحسّن ${ar(wk[3] - wk[0])}٪` : `نزل ${ar(wk[0] - wk[3])}٪`) : '';
  return `<div class="dm-card subj dm-in" style="--c:${c}">
    <div class="dm-card-h"><h3>${isM ? '🔢 الرياضيات' : '🔤 اللغة الإنجليزية'}</h3>${goals().focus === key ? '<span class="dm-chip">مادة التركيز</span>' : ''}</div>
    ${!L.length && mastery == null ? '<div class="dm-empty">لا توجد بيانات كافية حتى الآن — العب درس محدد عشان يظهر تقريره</div>' : `
    <div class="row">${ring(mastery, c)}<div class="facts">
      <div class="fact"><b>${ar(done.length)}<small style="font-size:14px"> من ${ar(units.length)}</small></b><span>دروس متقنة</span></div>
      <div class="fact"><b>${ar(review.length)}</b><span>تحتاج مراجعة</span></div>
      <div class="fact"><b>${ar(L.length)}</b><span>دروس لعب فيها</span></div></div></div>
    <b style="display:block;margin-top:14px;font-size:14px">خريطة الدروس</b>
    <div class="lmap" role="img" aria-label="حالة كل دروس السنة">${map}</div>
    <div class="lkey"><span><i class="ls not_started"></i>ما بدأه</span><span><i class="ls practising"></i>يتدرّب</span><span><i class="ls mastered"></i>أتقنه</span><span><i class="ls review"></i>مراجعة</span></div>
    <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">تطوّر الدقة — آخر ٤ أسابيع</b><span class="dm-muted" style="font-size:13px;font-weight:700">${trend}</span></div>
    <div class="mini" role="img" aria-label="الدقة الأسبوعية">${wk.map(v => `<i style="height:${v == null ? 4 : Math.max(8, (v - 50) / 50 * 100)}%;${v == null ? 'opacity:.25' : ''}"></i>`).join('')}</div>
    <div class="mini-l">${['قبل ٣ أسابيع','قبل أسبوعين','الأسبوع الماضي','هالأسبوع'].map((t, i) => `<span>${t}<br><b style="color:var(--dm-ink)">${wk[i] == null ? '—' : ar(wk[i]) + '٪'}</b></span>`).join('')}</div>
    <b style="display:block;margin-top:14px;font-size:14px">${isM ? 'دروس تحتاج مراجعة' : 'مهارات تحتاج تدريب'}</b>
    ${review.length ? `<ul class="list">${review.slice(0, 4).map(x => `<li><span ${isM ? '' : 'dir="auto"'}>${esc(x.lesson)}</span><span class="dm-chip warn">${ar(x.accuracy)}٪ صح</span></li>`).join('')}</ul>` : '<div class="dm-empty">👏 ما فيه دروس تحتاج مراجعة حالياً</div>'}`}
  </div>`;
}
function renderSubjects(){ $('subjects').innerHTML = subjectCard('math') + subjectCard('english'); }

// ---- الرسم البياني ----
let metric = 'minutes', period = 7, showTbl = false, custom = null, CHART = [];
function rowsFor(){ return CHART; }
async function loadChart(){
  let f, t = today;
  if (period === 'custom' && custom){ f = custom[0]; t = custom[1]; } else f = new Date(today - ((period === 'custom' ? 14 : period) - 1) * DAY);
  if (period !== 'custom' && period <= 28){ CHART = rowsOf(REP).slice(-period); return renderChart(); }
  const r = await sb.rpc('student_report', { p_student: kid.id, p_from: iso(f), p_to: iso(t) });
  CHART = r.error ? [] : rowsOf(r.data); renderChart();
}
function niceMax(v){ if (v <= 0) return 10; const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p * 2) / 2 * p; }
function renderChart(){
  const rows = rowsFor(), W = Math.max(300, Math.round($('viz').clientWidth || 900)), H = W < 560 ? 240 : 280, L = 12, R = 48, T = 14, B = 34, pw = W - L - R, ph = H - T - B;
  const n = rows.length, step = pw / Math.max(1, n), every = n > (W < 560 ? 8 : 20) ? Math.ceil(n / (W < 560 ? 4 : 10)) : 1;
  const X = i => L + step * (n - 1 - i); // الأحدث يسار، الأقدم يمين (اتجاه عربي)
  let svg = '', hits = '', legend = '', sumHtml = '';
  const xLab = (x, i) => (i % every === 0 || i === n - 1) ? `<text x="${X(i) + step / 2}" y="${H - 10}" text-anchor="middle" font-size="12" fill="var(--dm-ink-3)" font-weight="700">${n <= 7 ? wkDay(x.d) : fmtD(x.d)}</text>` : '';
  const grid = (max, unit, min = 0) => { let g = ''; for (let k = 0; k <= 4; k++){ const v = min + (max - min) * k / 4, y = T + ph - ph * k / 4; g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="${k ? '#EEEAF8' : '#D6CFF0'}" stroke-width="1"/><text x="${W - R + 8}" y="${y + 4}" text-anchor="start" font-size="12" fill="var(--dm-ink-3)" font-family="var(--dm-num)">${ar(v)}${unit}</text>`; } return g; };
  if (metric === 'acc'){
    const max = 100, min = 40, y = v => T + ph - ph * (Math.max(min, v) - min) / (max - min);
    svg += grid(max, '٪', min);
    for (const [key, col, name] of [['mAcc', 'var(--dm-math)', 'الرياضيات'], ['eAcc', 'var(--dm-eng)', 'الإنجليزي']]){
      let d = '', pen = false;
      rows.forEach((x, i) => { const v = x[key]; if (v == null){ pen = false; return; } const px = X(i) + step / 2; d += (pen ? 'L' : 'M') + px + ' ' + y(v); pen = true; });
      svg += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      rows.forEach((x, i) => { const v = x[key]; if (v != null && n <= 31) svg += `<circle cx="${X(i) + step / 2}" cy="${y(v)}" r="${n <= 7 ? 5 : 3.5}" fill="${col}" stroke="#fff" stroke-width="2"/>`; });
      legend += `<span><i style="background:${col}"></i>${name}</span>`;
    }
    const mA = rows.filter(x => x.mAcc != null), eA = rows.filter(x => x.eAcc != null);
    sumHtml = `<span>متوسط الرياضيات <b>${mA.length ? ar(sum(mA, x => x.mAcc) / mA.length) + '٪' : '—'}</b></span><span>متوسط الإنجليزي <b>${eA.length ? ar(sum(eA, x => x.eAcc) / eA.length) + '٪' : '—'}</b></span><span class="dm-muted">الأيام اللي ما لعب فيها ما تنحسب</span>`;
  } else {
    const key = metric, vals = rows.map(x => x[key]), max = niceMax(Math.max(...vals, key === 'lessons' ? 2 : 10)), y = v => T + ph - ph * v / max;
    svg += grid(max, '');
    const bw = Math.max(3, Math.min(42, step - 4)), col = key === 'minutes' ? 'var(--dm-brand)' : 'var(--dm-math)';
    rows.forEach((x, i) => { const v = x[key]; if (!v) return; const px = X(i) + step / 2 - bw / 2, top = y(v), h = T + ph - top; svg += `<path d="M${px} ${T + ph}V${top + Math.min(4, h)}q0 -4 4 -4h${bw - 8}q4 0 4 4V${T + ph}z" fill="${col}"/>`; });
    const tot = sum(rows, x => x[key]), act = rows.filter(x => x[key]).length;
    sumHtml = key === 'minutes'
      ? `<span>المجموع <b>${ar(tot)}</b> دقيقة</span><span>تعلّم في <b>${ar(act)}</b> من ${ar(n)} يوم</span><span>متوسط اليوم <b>${ar(act ? tot / act : 0)}</b> دقيقة</span>`
      : `<span>المجموع <b>${ar(tot)}</b> درس مكتمل</span><span>خلال <b>${ar(n)}</b> يوم</span>`;
  }
  rows.forEach((x, i) => { hits += `<rect x="${X(i)}" y="${T}" width="${step}" height="${ph}" fill="transparent" data-i="${i}"/>` + xLab(x, i); });
  $('viz').innerHTML = `<div class="tip" id="tip"></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="رسم بياني">${svg}<line id="cross" x1="0" x2="0" y1="${T}" y2="${T + ph}" stroke="#B9B0DD" stroke-dasharray="4 4" opacity="0"/>${hits}</svg>`;
  $('legend').innerHTML = legend; $('chartSum').innerHTML = sumHtml;
  if (!rows.length){ $('viz').innerHTML = '<div class="dm-empty">لا توجد بيانات كافية في هالفترة</div>'; }
  const tip = $('tip'), sv = $('viz').querySelector('svg');
  sv?.querySelectorAll('rect[data-i]').forEach(r => {
    const show = () => {
      const i = +r.dataset.i, x = rows[i], bb = sv.getBoundingClientRect(), sc = bb.width / W;
      const cx = (X(i) + step / 2); $('cross').setAttribute('x1', cx); $('cross').setAttribute('x2', cx); $('cross').setAttribute('opacity', 1);
      tip.innerHTML = `<div style="opacity:.75;margin-bottom:2px">${fmtD(x.d, true)}</div>` + (metric === 'acc'
        ? (x.mAcc == null ? 'ما لعب هاليوم' : `<div><span class="sw" style="background:var(--dm-math)"></span>رياضيات: ${ar(x.mAcc)}٪</div><div><span class="sw" style="background:var(--dm-eng)"></span>إنجليزي: ${ar(x.eAcc)}٪</div>`)
        : metric === 'minutes' ? (x.minutes ? `${ar(x.minutes)} دقيقة · ${ar(x.games)} ألعاب` : 'ما لعب هاليوم') : `${ar(x.lessons)} درس مكتمل`);
      tip.style.left = Math.min(bb.width - 90, Math.max(90, cx * sc)) + 'px'; tip.style.top = (T + 10) * sc + 'px'; tip.classList.add('show');
    };
    r.addEventListener('pointerenter', show); r.addEventListener('pointerdown', show);
  });
  sv?.addEventListener('pointerleave', () => { tip.classList.remove('show'); $('cross')?.setAttribute('opacity', 0); });
  // جدول
  $('tbl').hidden = !showTbl;
  if (showTbl) $('tbl').innerHTML = `<table class="tbl"><tr><th>اليوم</th><th>دقائق</th><th>ألعاب</th><th>دروس</th><th>دقة الرياضيات</th><th>دقة الإنجليزي</th></tr>${rows.slice().reverse().map(x => `<tr><td>${fmtD(x.d, true)}</td><td>${ar(x.minutes)}</td><td>${ar(x.games)}</td><td>${ar(x.lessons)}</td><td>${x.mAcc == null ? '—' : ar(x.mAcc) + '٪'}</td><td>${x.eAcc == null ? '—' : ar(x.eAcc) + '٪'}</td></tr>`).join('')}</table>`;
}

$('metric').onclick = e => { const b = e.target.closest('button'); if (!b) return; metric = b.dataset.m; $('metric').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderChart(); };
$('period').onclick = e => { const b = e.target.closest('button'); if (!b) return; period = b.dataset.p === 'custom' ? 'custom' : +b.dataset.p; $('period').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('range').classList.toggle('show', period === 'custom'); loadChart(); };
$('from').value = iso(new Date(today - 20 * DAY)); $('to').value = iso(today); $('to').max = iso(today); $('from').min = iso(new Date(today - 179 * DAY));
const onRange = () => { const a = new Date($('from').value + 'T00:00:00'), b = new Date($('to').value + 'T00:00:00'); if (a <= b) custom = [a, b]; loadChart(); };
$('from').onchange = onRange; $('to').onchange = onRange; custom = [new Date(today - 20 * DAY), today];
$('tblBtn').onclick = () => { showTbl = !showTbl; $('tblBtn').setAttribute('aria-pressed', showTbl); $('tblBtn').textContent = showTbl ? 'إخفاء الجدول' : 'جدول'; renderChart(); };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => kid && renderChart(), 150); });

// ---- القوة والتحسين ----
function renderSW(){
  const L = (REP.lessons || []).filter(x => x.answers >= 5);
  const strong = L.filter(x => x.correct / x.answers >= .85).sort((a, b) => b.correct / b.answers - a.correct / a.answers).slice(0, 4);
  const weak = L.filter(x => x.correct / x.answers < .75).sort((a, b) => a.correct / a.answers - b.correct / b.answers).slice(0, 3);
  const improved = []; [['m', 'الرياضيات'], ['e', 'الإنجليزي']].forEach(([k, n]) => { const w = weeksAcc(k); const first = w.find(v => v != null), last = w[3]; if (first != null && last != null && last > first) improved.push(`${n}: من ${ar(first)}٪ إلى ${ar(last)}٪`); });
  const li = (x, i) => `<li>${i}<div>${esc(x.lesson)}<small>${SUBJ[x.subject] || ''} · ${ar(Math.round(x.correct / x.answers * 100))}٪ إجابات صحيحة · لعبه ${ar(x.plays)} مرة</small></div></li>`;
  $('sw').innerHTML = `<div class="dm-card sw-card"><h3><i style="background:var(--dm-ok-50);color:var(--dm-ok)">${ICON.up}</i>نقاط القوة</h3><ul>${strong.map(x => li(x, '✅')).join('')}${improved.map(t => `<li>📈<div>تحسّن واضح<small>${t}</small></div></li>`).join('')}${!strong.length && !improved.length ? '<div class="dm-empty">لا توجد بيانات كافية حتى الآن</div>' : ''}</ul></div>
    <div class="dm-card sw-card"><h3><i style="background:var(--dm-warn-50);color:var(--dm-warn)">${ICON.bulb}</i>فرص للتحسين</h3><ul>${weak.map(x => li(x, '🔁')).join('')}${!weak.length ? '<div class="dm-empty">👏 ما فيه دروس متعثّر فيها حالياً</div>' : ''}</ul></div>`;
}
// ---- النشاط ----
function renderTL(){
  const items = [];
  (S.recent || []).slice(0, 6).forEach(r => items.push({ ic:'pad', bg:'var(--dm-eng-50)', c:'var(--dm-eng)', t:`لعب «${GAME[r.game] || esc(r.game)}» — ${SUBJ[r.subject] || ''}`, s:`${ar(r.correct)} من ${ar(r.total)} صح${r.xp_awarded ? ' · +' + ar(r.xp_awarded) + ' نقطة' : ''}${r.lesson ? ' · ' + esc(r.lesson) : ''}`, at:r.created_at }));
  (REP.badges_recent || []).slice(0, 3).forEach(b => items.push({ ic:'medal', bg:'#FFF6D6', c:'#C98A00', t:`حصل على شارة «${esc(b.name)}» ${b.icon}`, s:'إنجاز جديد', at:b.earned_at }));
  items.sort((a, b) => new Date(b.at) - new Date(a.at));
  $('tl').innerHTML = items.length ? items.slice(0, 7).map(x => `<li><div class="ic" style="background:${x.bg};color:${x.c}">${ICON[x.ic]}</div><div><b>${x.t}</b><span>${x.s}</span></div><time>${rel(x.at)}</time></li>`).join('') : '<div class="dm-empty">ما فيه نشاط للحين</div>';
}
// ---- التوصيات: قواعد واضحة من البيانات ----
function renderRecs(){
  const R = [], L = (REP.lessons || []).filter(x => x.answers >= 5);
  const weakM = L.filter(x => x.subject === 'math' && x.correct / x.answers < .75).sort((a, b) => a.correct / a.answers - b.correct / b.answers)[0];
  if (weakM) R.push({ ic:'book', bg:'var(--dm-math-50)', c:'var(--dm-math)', t:`ننصح بمراجعة درس «${weakM.lesson}»`, p:'جولة في «جمّول الجوعان» أو «ذاكرة الأبطال» على هالدرس — بدون ضغط وقت.', why:`السبب: دقّته فيه ${ar(Math.round(weakM.correct / weakM.answers * 100))}٪ (أقل من ٧٥٪)` });
  const weakE = L.filter(x => x.subject === 'english' && x.correct / x.answers < .8)[0];
  if (weakE) R.push({ ic:'pad', bg:'var(--dm-eng-50)', c:'var(--dm-eng)', t:'جرّب «تهجئة الكلمات» ١٠ دقائق', p:`على «${weakE.lesson}» — الكلمات تنقال بنطق أمريكي.`, why:`السبب: ${ar(Math.round(weakE.correct / weakE.answers * 100))}٪ في هالدرس` });
  const wm = weeksAcc('m'); if (wm[3] != null && wm[2] != null && wm[3] > wm[2]) R.push({ ic:'up', bg:'var(--dm-ok-50)', c:'var(--dm-ok)', t:'أداؤه في الرياضيات تحسّن هالأسبوع', p:'كلمة تشجيع منك تفرق معه 🌟', why:`السبب: ${ar(wm[2])}٪ ← ${ar(wm[3])}٪` });
  const g = goals(), w = rowsOf(REP).slice(-7), les = sum(w, x => x.lessons), mins = sum(w, x => x.minutes);
  if (les < g.lessons) R.push({ ic:'target', bg:'var(--dm-warn-50)', c:'var(--dm-warn)', t:'ما كمّل هدفه الأسبوعي للحين', p:`باقي ${ar(g.lessons - les)} درس و${ar(Math.max(0, g.minutes - mins))} دقيقة على الهدف.`, why:'السبب: مقارنة بالهدف اللي حددته' });
  if (!S.games) R.push({ ic:'pad', bg:'var(--dm-brand-50)', c:'var(--dm-brand)', t:'خلّه يجرب أول لعبة', p:'«فقّع البالونات» أو «ذاكرة الأبطال» بداية حلوة.', why:'السبب: ما فيه ألعاب مسجّلة للحين' });
  $('recs').innerHTML = R.length ? R.map(r => `<div class="rec dm-in"><div class="ic" style="background:${r.bg};color:${r.c}">${ICON[r.ic]}</div><div><b>${esc(r.t)}</b><p>${esc(r.p)}</p><div class="why">${esc(r.why)}</div></div></div>`).join('') : '<div class="dm-card dm-empty">👏 ما عندنا توصيات جديدة — كمّلوا على نفس الوتيرة</div>';
}
// ---- الأهداف (محفوظة في السيرفر) ----
function goals(){ return goalsRow ? { minutes: goalsRow.minutes, lessons: goalsRow.lessons, games: goalsRow.games, focus: goalsRow.focus } : { minutes: 120, lessons: 4, games: 10, focus: '' }; }
function renderGoals(){
  const g = goals(), w = rowsOf(REP).slice(-7), have = { minutes: sum(w, x => x.minutes), lessons: sum(w, x => x.lessons), games: sum(w, x => x.games) };
  const rows = [['minutes', 'دقائق التعلم', 'دقيقة', 'var(--dm-brand)'], ['lessons', 'الدروس المكتملة', 'درس', 'var(--dm-math)'], ['games', 'الألعاب', 'لعبة', 'var(--dm-eng)']];
  const P = rows.map(([k]) => Math.min(100, Math.round(have[k] / Math.max(1, g[k]) * 100)));
  $('goalH').textContent = `وين وصل ${kid.nickname} من هدفه؟`; $('goalPct').textContent = `${ar(Math.round(P.reduce((a, b) => a + b, 0) / 3))}٪ من الهدف`;
  $('goalBars').innerHTML = rows.map(([k, t, u, c], i) => `<div class="goal"><b>${t}</b><span>${ar(have[k])} / ${ar(g[k])} ${u}</span><div class="dm-bar"><i style="width:${P[i]}%;--c:${P[i] >= 100 ? 'var(--dm-ok)' : c}"></i></div></div>`).join('')
    + (g.focus ? `<div class="goal"><b>مادة التركيز</b><span class="dm-chip ${g.focus === 'math' ? 'math' : 'eng'}">${SUBJ[g.focus]}</span></div>` : '')
    + (goalsRow ? '' : '<p class="dm-muted" style="font-size:13px;font-weight:700;margin:8px 0 0">هذا هدف مقترح — عدّله واحفظه.</p>');
  $('gMin').value = g.minutes; $('gLes').value = g.lessons; $('gGam').value = g.games; $('gSub').value = g.focus;
}
document.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.st.split(':'); const el = $(id); el.value = Math.max(0, (+el.value || 0) + +d); });
$('gSave').onclick = async () => {
  const row = { student_id: kid.id, minutes: Math.min(2000, Math.max(10, +$('gMin').value || 10)), lessons: Math.min(50, Math.max(1, +$('gLes').value || 1)), games: Math.min(100, Math.max(1, +$('gGam').value || 1)), focus: $('gSub').value, updated_at: new Date().toISOString() };
  $('gSave').disabled = true;
  const { data, error } = await sb.from('student_goals').upsert(row).select().single();
  $('gSave').disabled = false;
  if (error){ toast('ما انحفظ الهدف: ' + error.message); return; }
  goalsRow = data; renderGoals(); renderRecs(); renderSubjects(); toast('✅ انحفظ الهدف');
};
// ---- الأبناء ----
async function renderKids(){
  $('kgrid').innerHTML = kids.map(k => `<div class="kcard ${k === kid ? 'on' : ''}">
    <div class="hd"><div class="av" style="background:${esc(k.avatar?.color || '#FFC93C')}">${mascot(k === kid ? 'hi' : 'idle', { size: 52, static: k !== kid })}</div><div><b style="font-size:18px">${esc(k.nickname)}</b><div class="dm-muted" style="font-weight:700;font-size:14px">${gradeName(k.grade)}</div></div></div>
    <div class="acts">${k === kid ? '<span class="dm-chip">تعرض تقريره الحين</span>' : `<button class="dm-btn soft sm" data-sw="${k.id}">اعرض تقريره</button>`}<button class="dm-btn ghost sm" data-ed="${k.id}">تعديل</button><button class="dm-btn ok sm" data-pl="${k.id}">العب باسمه ▶</button></div>
  </div>`).join('') + `<div class="kcard new" role="button" tabindex="0" data-add>＋<br>إضافة طفل<small class="dm-muted" style="font-weight:600">اسم مستعار + الصف بس</small></div>`;
  $('kgrid').querySelectorAll('[data-sw]').forEach(b => b.onclick = () => { selectKid(kids.find(k => k.id === b.dataset.sw)); window.scrollTo({ top: 0, behavior:'smooth' }); });
  $('kgrid').querySelectorAll('[data-ed]').forEach(b => b.onclick = () => openKid(kids.find(k => k.id === b.dataset.ed)));
  $('kgrid').querySelectorAll('[data-pl]').forEach(b => b.onclick = () => playAs(kids.find(k => k.id === b.dataset.pl)));
  bindAdd();
}
// ---- الإعدادات ----
function renderSettings(){ $('sName').textContent = profile?.display_name || '—'; $('sEmail').textContent = user.email; $('sKid1').textContent = kid.nickname; $('sKid2').textContent = kid.nickname; }
$('editName').onclick = async () => { const v = prompt('اسمك', profile?.display_name || ''); if (v == null) return; const { error } = await sb.from('profiles').update({ display_name: v.trim().slice(0, 60) }).eq('id', user.id); if (error){ toast('ما انحفظ'); return; } profile.display_name = v.trim(); renderSettings(); head(); toast('✅ انحفظ'); };
$('dlData').onclick = async () => {
  const [s, r] = await Promise.all([sb.rpc('student_summary', { p_student: kid.id }), sb.rpc('student_report', { p_student: kid.id, p_from: iso(new Date(today - 179 * DAY)), p_to: iso(today) })]);
  const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), child: { nickname: kid.nickname, grade: kid.grade }, summary: s.data, report: r.data, goals: goalsRow }, null, 2)], { type:'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `darsmarah-${kid.nickname}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$('delKid').onclick = async () => {
  if (!confirm(`متأكد؟ بينحذف «${kid.nickname}» وكل نقاطه وتقاريره نهائياً، وما نقدر نرجّعها.`)) return;
  const { error } = await sb.from('students').delete().eq('id', kid.id);
  if (error){ toast('ما انحذف: ' + error.message); return; }
  if (currentKid()?.id === kid.id) setKid(null); toast('انحذف'); loadKids();
};
$('logout').onclick = async () => { await sb.auth.signOut(); setKid(null); location.reload(); };

function head(){ const n = profile?.display_name || user.email; $('pav').textContent = (n || '؟').trim().slice(0, 1); $('pav').title = n; }
function renderAll(){ renderTabs(); renderHello(); wireNext(); renderKpis(); renderSubjects(); CHART = rowsOf(REP).slice(-7); period = 7; $('period').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.p === '7')); $('range').classList.remove('show'); renderChart(); renderSW(); renderTL(); renderRecs(); renderGoals(); renderKids(); renderSettings(); renderNotes(); }

async function boot(){
  if (!sb){ show('auth'); $('aErr').textContent = 'ما قدرنا نتصل بالخدمة، تأكد من الإنترنت وحدّث الصفحة'; return; }
  show('loading');
  const { data } = await sb.auth.getSession();
  if (!data.session){ $('topbar').classList.add('hide'); $('betaBar').classList.add('hide'); show('auth'); return; }
  user = data.session.user; $('topbar').classList.remove('hide'); $('betaBar').classList.remove('hide');
  const { data: p } = await sb.from('profiles').select('display_name').single(); profile = p || {}; head();
  await loadKids();
}
wireAuth({ sb, $, show, boot, toast });
boot();
