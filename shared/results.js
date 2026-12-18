// درس ومرح — شاشة النتائج الموحّدة لكل الألعاب
// showResults({game, total, correct, durationS, mistakes:[{q,a,your,e}], lesson}, serverData|null, loggedIn)
import { mascot } from './mascot.js?v=21';
import { GAMES } from './game-list.js?v=26';

const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const CSS = `
.dmr{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(20,12,60,.62);backdrop-filter:blur(4px);direction:rtl;font-family:'Tajawal',system-ui,sans-serif;animation:dmrF .3s both}
@keyframes dmrF{from{opacity:0}}
.dmr-card{position:relative;width:min(100%,520px);max-height:calc(100vh - 32px);overflow:auto;background:#fff;color:#2A1708;border-radius:30px;box-shadow:0 30px 80px -20px rgba(0,0,0,.6);padding:22px 20px 18px;text-align:center;animation:dmrP .5s cubic-bezier(.2,.9,.3,1.25) both}
@keyframes dmrP{from{opacity:0;transform:translateY(30px) scale(.92)}}
.dmr-x{position:absolute;top:12px;left:12px;width:40px;height:40px;border-radius:12px;border:1px solid #E7E2F7;background:#fff;font-size:18px;cursor:pointer;color:#4B4672}
.dmr h2{font:400 32px 'Lalezar','Baloo Bhaijaan 2',Tajawal,sans-serif;margin:4px 0 0}
.dmr .lead{margin:2px 0 10px;color:#4B4672;font-weight:700}
.dmr-stars{display:flex;justify-content:center;gap:6px;margin:4px 0 10px}
.dmr-stars svg{width:46px;height:46px;animation:dmrS .5s cubic-bezier(.2,.9,.3,1.6) both}
.dmr-stars svg:nth-child(2){animation-delay:.15s;width:56px;height:56px;margin-top:-8px}.dmr-stars svg:nth-child(3){animation-delay:.3s}
@keyframes dmrS{from{opacity:0;transform:scale(.3) rotate(-40deg)}}
.dmr-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0 12px}
.dmr-grid div{background:#FBFAFF;border:1px solid #E7E2F7;border-radius:16px;padding:8px 4px;font-size:12.5px;font-weight:700;color:#77729A}
.dmr-grid b{display:block;font:800 22px 'Baloo Bhaijaan 2',Tajawal,sans-serif;color:#2A1708}
.dmr-pts{background:linear-gradient(120deg,#FFF6DA,#DDF2EE);border-radius:18px;padding:10px 12px;font-weight:800;margin-bottom:10px;display:flex;flex-wrap:wrap;gap:6px 14px;justify-content:center}
.dmr-pts small{display:block;width:100%;font-weight:700;color:#4B4672}
.dmr-pts a{color:#0B6766}
.dmr-les{border-radius:14px;padding:8px 12px;font-weight:800;font-size:14.5px;margin-bottom:10px}
.dmr-les.ok{background:#E7F8EE;color:#0E5A29}.dmr-les.rev{background:#FFF4E0;color:#7A4306}
.dmr-mis{text-align:right;margin:0 0 10px;padding:0;list-style:none;display:none;gap:8px}
.dmr-mis.open{display:grid}
.dmr-mis li{border:1px solid #E7E2F7;border-radius:14px;padding:8px 12px;font-size:14px;font-weight:600}
.dmr-mis b{display:block;font-size:15px}
.dmr-mis .r{color:#0E6B30;font-weight:800}.dmr-mis .w{color:#B42328;text-decoration:line-through}
.dmr-mis .e{color:#4B4672;display:block;margin-top:2px}
.dmr-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.dmr-btn{display:flex;align-items:center;justify-content:center;gap:6px;min-height:50px;border:0;border-radius:16px;font:800 16px 'Baloo Bhaijaan 2',Tajawal,sans-serif;text-decoration:none;cursor:pointer;color:#2A1708;background:#FFC93C;box-shadow:0 4px 0 #D99A12}
.dmr-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #D99A12}
.dmr-btn.v{background:#0E7C7B;color:#fff;box-shadow:0 4px 0 #07504F}
.dmr-btn.g{background:#fff;box-shadow:0 0 0 2px #E7E2F7 inset,0 4px 0 #D6CFF0}
.dmr-btn.wide{grid-column:1/-1}
.dmr canvas{position:fixed;inset:0;pointer-events:none;z-index:10001}
@media (max-width:420px){.dmr-grid{grid-template-columns:repeat(2,1fr)}.dmr h2{font-size:28px}}
@media (prefers-reduced-motion:reduce){.dmr,.dmr-card,.dmr-stars svg{animation:none}}
`;
const star = on => `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9z" fill="${on ? '#FFC93C' : '#ECE8F8'}" stroke="${on ? '#D99A12' : '#D6CFF0'}" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
const fmtT = s => s >= 60 ? `${ar(Math.floor(s / 60))}:${ar(String(s % 60).padStart(2, '0'))}` : `${ar(s)} ث`;

function confetti(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'), x = c.getContext('2d'); document.querySelector('.dmr')?.appendChild(c);
  const W = c.width = innerWidth, H = c.height = innerHeight, cols = ['#FFC93C','#0E7C7B','#2EC4F1','#3DD68C','#FF6B9A','#EA6A2A'];
  const P = Array.from({ length: 120 }, () => ({ x: W / 2 + (Math.random() - .5) * 120, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, c: cols[Math.random() * 6 | 0], a: Math.random() * 6 }));
  let t = 0; (function f(){ x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .35; p.x += p.vx; p.y += p.vy; p.a += .2; x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore(); }); if (++t < 150) requestAnimationFrame(f); else c.remove(); })();
}

export function showResults(o, data, loggedIn){
  if (!document.getElementById('dmr-css')){ const s = document.createElement('style'); s.id = 'dmr-css'; s.textContent = CSS; document.head.appendChild(s); }
  document.querySelector('.dmr')?.remove();
  const total = Math.max(1, o.total || 0), correct = Math.max(0, Math.min(total, o.correct || 0)), wrong = total - correct;
  const acc = Math.round(correct / total * 100), stars = acc >= 90 ? 3 : acc >= 70 ? 2 : acc >= 40 ? 1 : 0;
  const mood = acc >= 80 ? 'cheer' : acc >= 50 ? 'hi' : 'think';
  const title = acc >= 90 ? 'بطل! 🏆' : acc >= 70 ? 'شغل حلو! 👏' : acc >= 40 ? 'زين! كمل وبتصير أقوى 💪' : 'بداية حلوة، نعيدها؟ 🌱';
  const lead = `جاوبت صح على ${ar(correct)} من ${ar(total)}`;
  const g = GAMES.find(x => x.id === o.game || (o.game === 'falcon-en' && x.id === 'falcon'));
  const others = GAMES.filter(x => x.id !== (g && g.id) && x.id !== 'teams');
  const near = others.filter(x => g && (x.cat || []).some(c => (g.cat || []).includes(c)));
  const sug = (near.length ? near : others)[Math.random() * (near.length || others.length) | 0];
  let pts = '';
  if (data && data.counted) pts = `<span>⭐ +${ar(data.xp_gained)} نقطة</span><span>🪙 +${ar(data.coins_gained)}</span>${data.level_up ? `<span>🎉 المستوى ${ar(data.level)}!</span>` : ''}${(data.badges || []).map(b => `<span>${b.icon} ${esc(b.name)}</span>`).join('')}${(data.missions || []).map(m => `<small>✅ خلّصت مهمة: ${esc(m.title)}</small>`).join('')}`;
  else if (data && data.counted === false) pts = `<small>⏱️ هالمرة ما انحسبت نقاط (لعب سريع جداً أو وصلت حد اليوم)</small>`;
  else if (!loggedIn) pts = `<small>⭐ <a href="/play/account/">سجّل حساب ولي الأمر</a> عشان تنحفظ نقاطك وشاراتك ومستواك</small>`;
  const ls = data && data.lesson_state;
  const les = !o.lesson ? '' : ls && ls.state === 'mastered' ? `<div class="dmr-les ok">🏆 أتقنت درس «${esc(o.lesson)}» — ${ar(ls.accuracy)}٪ من ${ar(ls.answers)} جواب</div>`
    : ls && ls.state === 'review' ? `<div class="dmr-les rev">↻ درس «${esc(o.lesson)}» يحتاج مراجعة — دقّتك فيه ${ar(ls.accuracy)}٪</div>`
    : ls ? `<div class="dmr-les rev" style="background:#DDF2EE;color:#07504F">📈 تتقدّم في «${esc(o.lesson)}»: ${ar(ls.accuracy)}٪ صح${ls.need.answers ? ` · باقي ${ar(ls.need.answers)} جواب` : ''}${ls.need.sessions ? ` · ${ar(ls.need.sessions)} جولة ثانية` : ''} للإتقان</div>`
    : '';
  const mis = (o.mistakes || []).slice(0, 12);
  const wrap = document.createElement('div'); wrap.className = 'dmr'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-label', 'النتيجة');
  wrap.innerHTML = `<div class="dmr-card">
    <button class="dmr-x" aria-label="إغلاق">✕</button>
    <div>${mascot(mood, { size: 120 })}</div>
    <h2>${title}</h2><p class="lead">${lead}</p>
    <div class="dmr-stars" aria-label="${ar(stars)} نجوم">${[1, 2, 3].map(i => star(i <= stars)).join('')}</div>
    <div class="dmr-grid"><div><b style="color:#16A34A">${ar(correct)}</b>صح</div><div><b style="color:#E5484D">${ar(wrong)}</b>خطأ</div><div><b>${ar(acc)}٪</b>الدقة</div><div><b>${fmtT(Math.round(o.durationS || 0))}</b>الوقت</div></div>
    ${pts ? `<div class="dmr-pts">${pts}</div>` : ''}
    ${les}${o.townStars ? `<a class="dmr-les" href="/play/town/" style="display:block;text-decoration:none;color:inherit">⭐ +${ar(o.townStars)} ${o.townStars === 1 ? 'نجمة' : 'نجوم'} لمدينتك — شوف وش تقدر تبني ←</a>` : ''}
    ${mis.length ? `<ul class="dmr-mis">${mis.map(m => `<li><b>${esc(m.q)}</b>${m.your ? `<span class="w">${esc(m.your)}</span> ← ` : ''}<span class="r">${esc(m.a)}</span>${m.e ? `<span class="e">💡 ${esc(m.e)}</span>` : ''}</li>`).join('')}</ul>` : ''}
    <div class="dmr-btns">
      <button class="dmr-btn" data-a="again">↻ العب مرة ثانية</button>
      ${sug ? `<a class="dmr-btn v" href="/play/${sug.href}">جرّب «${sug.t}»</a>` : ''}
      ${mis.length ? `<button class="dmr-btn g" data-a="mis">📝 راجع الأخطاء (${ar(mis.length)})</button>` : ''}
      <a class="dmr-btn g ${mis.length ? '' : 'wide'}" href="/play/games/">🏠 العودة للعالم</a>
    </div></div>`;
  document.body.appendChild(wrap);
  const close = () => wrap.remove();
  wrap.querySelector('.dmr-x').onclick = close;
  wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
  wrap.querySelector('[data-a="again"]').onclick = () => location.reload();
  const mb = wrap.querySelector('[data-a="mis"]'); if (mb) mb.onclick = () => { const l = wrap.querySelector('.dmr-mis'); l.classList.toggle('open'); mb.textContent = l.classList.contains('open') ? 'إخفاء الأخطاء' : `📝 راجع الأخطاء (${ar(mis.length)})`; };
  addEventListener('keydown', function k(e){ if (e.key === 'Escape'){ close(); removeEventListener('keydown', k); } });
  if (acc >= 80) setTimeout(confetti, 300);
}
