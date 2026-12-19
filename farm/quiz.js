// الديرة — مجلس التعلّم: جولة ٥ أسئلة من منهج الطفل داخل الديرة نفسها.
// النتيجة تنرسل مثل أي لعبة (submit_game_v2) وتطلع نجوم، والنجوم تتحول لخشب وحجر وعملات في لوحة التعلّم.
import { questions, getSel, setSel, gradeName, gradeSubjects, STAGES, SUBJECTS } from '/play/shared/curriculum.js?v=21';
import * as V from '/play/shared/voice.js?v=26';
import * as A from '/play/shared/nx-audio.js?v=26';

const N = 5, GAME = 'farm';
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const starsFor = (c, t) => t >= 5 ? (c / t >= .9 ? 3 : c / t >= .7 ? 2 : 1) : 1;
const H = t => { let h = 2166136261; for (const ch of String(t)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
// سؤال «دوّر على الرقم» نصه رقم بس: نعرض الجملة المسموعة بدله
const shown = q => /^[\d٠-٩\s.,−-]+$/.test(String(q.q)) && q.say && q.say[0] && q.say[0].t ? q.say[0].t : q.q;
const PRAISE = ['أحسنت!', 'كفو!', 'صح عليك!', 'ممتاز!', 'بطل!'];

const CSS = `
#qz{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;padding:12px;background:rgba(20,40,40,.55);backdrop-filter:blur(3px);direction:rtl;font-family:Tajawal,system-ui,sans-serif;animation:qzIn .25s ease-out}
@keyframes qzIn{from{opacity:0}to{opacity:1}}
#qz .qzc{display:block;position:relative;width:min(560px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:#FFF8EA;border:4px solid #2A1708;border-radius:26px;box-shadow:0 8px 0 #2A1708,0 20px 50px #0006;padding:18px 18px 20px;color:#2A1708;animation:qzPop .35s cubic-bezier(.2,1.5,.4,1)}
@keyframes qzPop{from{transform:scale(.85) translateY(20px)}to{transform:none}}
#qz .x{position:absolute;top:10px;left:10px;width:40px;height:40px;border-radius:50%;border:3px solid #2A1708;background:#fff;display:grid;place-items:center;cursor:pointer;padding:0}
#qz .x svg{width:20px;height:20px}
#qz h2{font:400 28px Lalezar,Tajawal,sans-serif;margin:0 0 4px;color:#0E7C7B;text-align:center}
#qz .sub{text-align:center;font-weight:700;margin:0 0 14px;opacity:.85}
#qz .saq{display:block;width:92px;height:92px;object-fit:contain;margin:-6px auto 4px;filter:drop-shadow(0 4px 0 #0002)}
#qz .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:8px 0}
#qz .pill{border:3px solid #2A1708;background:#fff;border-radius:999px;padding:8px 18px;font:800 17px Tajawal,sans-serif;color:#2A1708;cursor:pointer;box-shadow:0 3px 0 #2A1708;min-height:48px}
#qz .pill.on{background:#FFC93C}
#qz select{min-width:170px;border:3px solid #2A1708;border-radius:14px;padding:8px 12px;font:800 16px Tajawal,sans-serif;background:#fff;color:#2A1708;min-height:48px}
#qz .go{display:block;width:100%;margin-top:14px;border:3px solid #2A1708;border-radius:18px;background:#2FBF71;color:#fff;font:400 24px Lalezar,Tajawal,sans-serif;padding:12px;cursor:pointer;box-shadow:0 5px 0 #1d7a47;text-shadow:0 2px 0 #0003}
#qz .go:active,#qz .pill:active,#qz .opt:active{transform:translateY(3px);box-shadow:none}
#qz .go.alt{background:#fff;color:#2A1708;box-shadow:0 5px 0 #2A1708;text-shadow:none;font-size:20px}
#qz .dots{display:flex;gap:6px;justify-content:center;margin:2px 0 12px}
#qz .dots i{width:30px;height:10px;border-radius:9px;background:#E8DCC2;border:2px solid #2A1708}
#qz .dots i.ok{background:#2FBF71}#qz .dots i.no{background:#FF6B5B}#qz .dots i.now{background:#FFC93C}
#qz .q{font:800 24px/1.5 Tajawal,sans-serif;text-align:center;margin:6px 4px 14px;min-height:72px;display:grid;place-items:center;unicode-bidi:plaintext}
#qz .q.en{direction:ltr}
#qz .opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#qz .opt{border:3px solid #2A1708;background:#fff;border-radius:18px;padding:14px 8px;font:800 22px Tajawal,sans-serif;color:#2A1708;cursor:pointer;box-shadow:0 4px 0 #2A1708;min-height:64px;unicode-bidi:plaintext;transition:background .15s}
#qz .opt.hl{background:#FFF0C2}
#qz .opt.ok{background:#2FBF71;color:#fff;animation:qzOk .4s}
#qz .opt.no{background:#FF6B5B;color:#fff;animation:qzNo .4s}
#qz .opt:disabled{cursor:default}
@keyframes qzOk{50%{transform:scale(1.07)}}
@keyframes qzNo{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
#qz .fb{min-height:30px;text-align:center;font-weight:800;margin-top:12px;font-size:18px}
#qz .fb.ok{color:#1d7a47}#qz .fb.no{color:#C23B2C}
#qz .ear{display:flex;align-items:center;gap:6px;margin:0 auto 6px;border:3px solid #2A1708;border-radius:999px;background:#FFC93C;padding:6px 14px;font:800 15px Tajawal,sans-serif;color:#2A1708;cursor:pointer;box-shadow:0 3px 0 #2A1708}
#qz .ear.on{animation:qzOk 1s infinite}
#qz .big{font:400 54px Lalezar,sans-serif;text-align:center;color:#E0A100;margin:4px 0;text-shadow:0 3px 0 #2A170833}
#qz .stars{text-align:center;font-size:44px;letter-spacing:6px;margin:4px 0}
#qz .stars b{display:inline-block;animation:qzStar .5s cubic-bezier(.2,1.6,.4,1) both}
#qz .stars b.off{filter:grayscale(1);opacity:.35}
@keyframes qzStar{from{transform:scale(0) rotate(-40deg)}to{transform:none}}
#qz .note{font-size:14px;text-align:center;opacity:.8;margin-top:10px}
body.qzOpen #nxReplay{display:none!important}
@media (max-width:420px){#qz .q{font-size:21px}#qz .opt{font-size:19px;min-height:58px}}
`;

let root = null, D = null, sel = null, list = [], idx = 0, items = [], t0 = 0, qStart = 0, busy = false, inited = false;

function css(){ if (document.getElementById('qzCss')) return; const s = document.createElement('style'); s.id = 'qzCss'; s.textContent = CSS; document.head.appendChild(s); }
const X = '<button class="x" id="qzX" aria-label="إغلاق"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>';
function card(html){ root.innerHTML = `<div class="qzc">${X}${html}</div>`; root.querySelector('#qzX').onclick = close; }

export function open(d){
  D = d; css();
  if (!inited){ inited = true; V.init('/play/audio'); }
  A.unlock && A.unlock();
  if (!root){ root = document.createElement('div'); root.id = 'qz'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); }
  document.body.appendChild(root); document.body.classList.add('qzOpen');
  root.onclick = e => { if (e.target === root) close(); };
  intro();
}
function close(){
  V.stop(); V.forgetQ && V.forgetQ();
  if (root) root.remove();
  document.body.classList.remove('qzOpen');
}

function intro(){
  sel = getSel(); sel.unit = -1;
  const subs = gradeSubjects(sel.grade);
  const grades = STAGES.flatMap(s => s.grades);
  card(`<img class="saq" src="/world/a/saqqor_wave-s.webp" alt="" onerror="this.src='/world/a/saqqor_idle-s.webp'">
    <h2>مجلس التعلّم</h2>
    <p class="sub">جاوب ${ar(N)} أسئلة من منهجك وخذ نجوم تبني فيها ديرتك</p>
    <div class="row">${subs.map(s => `<button class="pill ${s === sel.subject ? 'on' : ''}" data-s="${s}">${SUBJECTS[s].name}</button>`).join('')}</div>
    <div class="row"><label for="qzG" style="align-self:center;font-weight:800">صفّك:</label>
      <select id="qzG">${grades.map(g => `<option value="${g}" ${g === sel.grade ? 'selected' : ''}>${gradeName(g)}</option>`).join('')}</select></div>
    <button class="go" id="qzGo">يلا نبدأ</button>
    <p class="note">كل جولة تعطيك نجمة إلى ٣ نجوم — كل ما جاوبت صح أكثر، نجومك أكثر.</p>`);
  root.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sel.subject = b.dataset.s; setSel(sel); intro(); });
  root.querySelector('#qzG').onchange = e => { sel.grade = e.target.value; if (!gradeSubjects(sel.grade).includes(sel.subject)) sel.subject = 'math'; setSel(sel); intro(); };
  root.querySelector('#qzGo').onclick = start;
}

function start(){
  A.unlock && A.unlock();
  setSel(sel);
  try{ list = questions(sel, N); }catch(e){ console.warn('[qz]', e); list = []; }
  if (!list.length){ card(`<h2>ما لقينا أسئلة</h2><p class="sub">جرّب مادة أو صف ثاني.</p><button class="go" id="qzB">رجوع</button>`); root.querySelector('#qzB').onclick = intro; return; }
  idx = 0; items = []; t0 = Date.now();
  ask();
}

function ask(){
  const q = list[idx]; busy = false;
  const en = !!q.en;
  card(`<div class="dots">${list.map((_, i) => `<i class="${i < idx ? (items[i].ok ? 'ok' : 'no') : i === idx ? 'now' : ''}"></i>`).join('')}</div>
    <button class="ear" id="qzEar" aria-label="اسمع السؤال مرة ثانية">🔊 اسمع مرة ثانية</button>
    <div class="q ${/^[A-Za-z]/.test(q.q) ? 'en' : ''}">${esc(shown(q))}</div>
    <div class="opts">${q.o.map((o, i) => `<button class="opt" data-i="${i}" ${en && /[A-Za-z]/.test(o) ? 'dir="ltr"' : ''}>${esc(o)}</button>`).join('')}</div>
    <div class="fb" id="qzFb" aria-live="polite"></div>`);
  const btns = [...root.querySelectorAll('.opt')];
  const hl = i => btns.forEach((b, k) => b.classList.toggle('hl', k === i));
  btns.forEach(b => b.onclick = () => answer(+b.dataset.i, btns));
  const ear = root.querySelector('#qzEar');
  ear.onclick = () => { ear.classList.add('on'); V.replay(); setTimeout(() => ear.classList.remove('on'), 1500); };
  qStart = Date.now();
  V.readQ(q, {onOption: hl, onEnd: () => hl(-1)});
}

function answer(i, btns){
  if (busy) return; busy = true;
  const q = list[idx], ok = i === q.a;
  V.stop();
  btns.forEach(b => { b.disabled = true; b.classList.remove('hl'); });
  btns[i].classList.add(ok ? 'ok' : 'no');
  if (!ok) btns[q.a].classList.add('ok');
  items.push({q: q.q, ok, ms: Date.now() - qStart});
  try{ dispatchEvent(new CustomEvent('dm-answer', {detail: {ok}})); }catch(e){}
  const fb = root.querySelector('#qzFb');
  if (ok){ fb.className = 'fb ok'; fb.textContent = PRAISE[Math.floor(Math.random() * PRAISE.length)]; A.sfxSuccess && A.sfxSuccess(); }
  else { fb.className = 'fb no'; fb.textContent = q.e ? q.e : `الجواب الصح: ${q.o[q.a]}`; A.sfxFail && A.sfxFail(); }
  setTimeout(() => { idx++; idx < list.length ? ask() : finish(); }, ok ? 1100 : 2600);
}

async function finish(){
  const total = items.length, correct = items.filter(x => x.ok).length, st = starsFor(correct, total);
  const dur = Math.round((Date.now() - t0) / 1000);
  card(`<img class="saq" src="/world/a/saqqor_${correct >= total * .7 ? 'cheer' : 'point'}-s.webp" alt="">
    <h2>${correct === total ? 'كاملة! ما شاء الله' : correct >= total * .7 ? 'شغل حلو!' : 'كل جولة تعلّمك أكثر'}</h2>
    <p class="sub">جاوبت صح <b>${ar(correct)}</b> من <b>${ar(total)}</b></p>
    <div class="stars">${[0, 1, 2].map(k => `<b class="${k < st ? '' : 'off'}" style="animation-delay:${.15 + k * .2}s">⭐</b>`).join('')}</div>
    <p class="sub" id="qzSave">نحفظ نجومك…</p>
    <button class="go" id="qzUse" disabled>حوّل النجوم لديرتك</button>
    <button class="go alt" id="qzAgain">جولة ثانية</button>`);
  if (A.sfxFanfare && st >= 2) A.sfxFanfare();
  root.querySelector('#qzAgain').onclick = start;
  const use = root.querySelector('#qzUse');
  use.onclick = () => { close(); const b = document.getElementById('btnLearn'); b && b.click(); };
  const saved = await save(total, correct, dur, st);
  const msg = root && root.querySelector('#qzSave');
  if (msg) msg.textContent = saved ? `انضاف لك ${st > 2 ? ar(st) + ' نجوم' : st === 2 ? 'نجمتين' : 'نجمة وحدة'} ⭐` : 'ما قدرنا نحفظ الحين — نجومك محفوظة على هذا الجهاز';
  use.disabled = false;
  try{ D.refresh && D.refresh(); }catch(e){}
}

// يرسل النتيجة مثل dm.js بالضبط، وبعدها يحدّث نجوم الديرة
async function save(total, correct, dur, st){
  const G = D.G;
  try{ localStorage.setItem('dm_stars', String((+localStorage.getItem('dm_stars') || 0) + st)); localStorage.setItem('dm_lastgame', GAME); }catch(e){}
  if (G.guest || !G.sb || !G.kid){ try{ await D.reload(); }catch(e){} return true; }
  const args = {p_student: G.kid.id, p_client_session: crypto.randomUUID(), p_game: GAME, p_subject: sel.subject,
    p_grade: G.kid.grade || sel.grade, p_lesson: '', p_total: total, p_correct: correct, p_duration: dur,
    p_items: items.map(x => ({h: H(x.q), ok: x.ok, ms: Math.max(0, Math.round(x.ms))}))};
  try{
    const { error } = await G.sb.rpc('submit_game_v2', args);
    if (error) throw error;
    await D.reload();
    return true;
  }catch(e){ console.warn('[qz] save failed', e); return false; }
}
