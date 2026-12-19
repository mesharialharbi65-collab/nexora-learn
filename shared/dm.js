// درس ومرح — الحسابات والتقدم: يربط أي لعبة بحساب ولي الأمر وملف الطفل.
// النقاط والمستويات والشارات والمهام كلها تنحسب على السيرفر (Supabase)، الجهاز يرسل النتيجة بس.
import './theme.js?v=28';
import './wallet.js?v=2';   // window.dmWallet: نقاط رياضيات/إنجليزي يصرفها الطفل في ديرتي
import { getSel, unitTitles } from './curriculum.js?v=21';
import { showResults } from './results.js?v=21';
// المكتبة تنحمّل بدون ما توقف الألعاب لو تعطّل الاتصال
let createClient = null;
try{ ({ createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')); }catch(e){ console.warn('[dm] supabase not loaded'); }

const URL = 'https://xhhxjmuipdtxytikyzab.supabase.co';
const KEY = 'sb_publishable_pYsNehU4c9dmaEg5zu05hQ_s2czwQeN';   // مفتاح عام مخصص للمتصفح، الحماية من صلاحيات قاعدة البيانات
export const sb = createClient ? createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;

const KID = 'dm_kid';
export const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const currentKid = () => { try{ return JSON.parse(localStorage.getItem(KID)) || null; }catch(e){ return null; } };
export const setKid = k => { try{ if (k) localStorage.setItem(KID, JSON.stringify(k)); else localStorage.removeItem(KID); }catch(e){} };
export async function session(){ if (!sb) return null; const { data } = await sb.auth.getSession(); return data.session; }

// ---------- واجهة صغيرة: شارة اللاعب + إشعار النقاط ----------
const CSS = `
.dm-chip{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);z-index:9998;display:flex;align-items:center;gap:6px;background:#fff;color:#4A2A12;border:3px solid #4A2A12;border-radius:999px;padding:4px 12px 4px 6px;font:800 14px 'Baloo Bhaijaan 2',Tajawal,system-ui,sans-serif;box-shadow:0 3px 0 #4A2A12;text-decoration:none;direction:rtl}
.dm-chip .f{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:18px}
.dm-chip i{display:block;width:54px;height:6px;border-radius:9px;background:#eee;overflow:hidden}.dm-chip i b{display:block;height:100%;background:#3DD68C}
.dm-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 78px);transform:translate(-50%,140%);z-index:9999;background:#4A2A12;color:#fff;border-radius:20px;padding:12px 18px;font:800 17px 'Baloo Bhaijaan 2',Tajawal,system-ui,sans-serif;box-shadow:0 10px 30px #0005;transition:transform .45s cubic-bezier(.2,1.4,.4,1);direction:rtl;text-align:center;max-width:92vw}
.dm-toast.on{transform:translate(-50%,0)}
.dm-toast .row{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.dm-toast .sub{font-size:14px;font-weight:700;opacity:.9;margin-top:4px}
.dm-toast a{color:#FFC93C}
`;
function css(){ if (document.getElementById('dm-css')) return; const s = document.createElement('style'); s.id = 'dm-css'; s.textContent = CSS; document.head.appendChild(s); }
function toast(html, ms = 5200){
  css(); let t = document.getElementById('dm-toast');
  if (!t){ t = document.createElement('div'); t.id = 'dm-toast'; t.className = 'dm-toast'; document.body.appendChild(t); }
  t.innerHTML = html; requestAnimationFrame(() => t.classList.add('on'));
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms);
}
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// رابط الحساب: ما فيه شارة عائمة. الصفحات تحط مكان ثابت في القائمة <a data-dm-acc> ونعبّيه هنا
export async function renderChip(){
  const slots = [...document.querySelectorAll('[data-dm-acc]')]; if (!slots.length) return;
  const kid = currentKid(), s = await session().catch(() => null);
  const set = h => slots.forEach(el => { el.innerHTML = h; });
  if (!s || !kid){ set(`<span aria-hidden="true">👤</span> <span class="t">${slots[0].dataset.guest || 'سجّل وخلّ نقاطك تنحفظ'}</span>`); return; }
  let sum = null; try{ const r = await sb.rpc('student_summary', {p_student: kid.id}); sum = r.data; }catch(e){}
  set(`<span aria-hidden="true">${esc(kid.avatar?.face || '🦊')}</span> <span class="t">${esc(kid.nickname)}${sum ? ' · مستوى ' + ar(sum.level) : ''}</span>`);
}

// ---------- تسجيل نتيجة لعبة ----------
const started = Date.now();
let reported = false;
export async function report(o){
  if (reported && Date.now() - reported < 1500) return null; reported = Date.now();
  const sel = getSel();
  const total = Math.max(1, Math.min(60, Math.round(o.total || 0)));
  const correct = Math.max(0, Math.min(total, Math.round(o.correct || 0)));
  const dur = Math.max(0, Math.min(7200, Math.round(o.durationS ?? (Date.now() - (o.startedAt || started)) / 1000)));
  let lesson = '';
  // الدرس ينحسب بس إذا مادة اللعبة نفس المادة المختارة (عشان ما ينسب درس رياضيات للعبة إنجليزي)
  const subj = o.subject || sel.subject;
  try{ if (sel.unit >= 0 && subj === sel.subject) lesson = unitTitles(sel.grade, sel.subject)[sel.unit] || ''; }catch(e){}
  lesson = (o.lesson ?? lesson).slice(0, 120);
  const view = { ...o, total, correct, durationS: dur, lesson };
  // تقدّم محلي على هذا الجهاز (للضيف، ولترشيح «التالي لك» بسرعة)
  try{
    if (lesson && subj === sel.subject){
      const LP = JSON.parse(localStorage.getItem('dm_lp') || '{}'), k = sel.grade + '|' + sel.subject + '|' + lesson, x = LP[k] || { a:0, c:0, s:0, last:0 };
      x.a += total; x.c += correct; x.s += 1; x.last = Date.now(); LP[k] = x; localStorage.setItem('dm_lp', JSON.stringify(LP));
    }
    if (o.game) localStorage.setItem('dm_lastgame', o.game);
    // كل إجابة صح = نقطة لمادتها في المحفظة المشتركة (ديرتي تبني بها)
    if (window.dmWallet && correct > 0) window.dmWallet.add(subj, Math.min(15, correct), o.game);
    const st = total >= 5 ? (correct / total >= .9 ? 3 : correct / total >= .7 ? 2 : 1) : 1; view.townStars = st;
    localStorage.setItem('dm_stars', String((+localStorage.getItem('dm_stars') || 0) + st));
  }catch(e){}
  const shown = new Promise(r => setTimeout(r, o.resultsDelay ?? 1400));
  const kid = currentKid(), s = await session().catch(() => null);
  if (!s || !kid || !sb){ await shown; if (!o.noResults) showResults(view, null, false); return null; }
  const args = {p_student: kid.id, p_client_session: crypto.randomUUID(), p_game: o.game, p_subject: o.subject || sel.subject || 'math',
                p_grade: kid.grade || sel.grade, p_lesson: lesson, p_total: total, p_correct: correct, p_duration: dur};
  // كل إجابة: بصمة السؤال + صح/غلط + الزمن (السيرفر يقبلها بس إذا تطابق المجموع)
  const H = t => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const items = Array.isArray(o.items) && o.items.length === total ? o.items.map(x => ({ h: H(x.q), ok: !!x.ok, ms: Math.max(0, Math.round(x.ms || 0)) })) : [];
  const { data, error } = await sb.rpc('submit_game_v2', { ...args, p_items: items });
  await shown;
  if (error){ console.warn('[dm] submit failed', error.message); toast('ما قدرنا نحفظ النتيجة الحين، جرّب مرة ثانية بعدين'); if (!o.noResults) showResults(view, null, true); return null; }
  if (!o.noResults) showResults(view, data && !data.duplicate ? data : null, true);
  renderChip();
  return data;
}
// للألعاب: window.dmReport({game, total, correct, subject?, durationS?, startedAt?})
window.dmReport = o => { try{ return report(o); }catch(e){ console.warn(e); } };
window.dmShowResults = (o, d) => showResults(o, d || null, !!currentKid());
window.dmStart = () => Date.now();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => renderChip()); else renderChip();
