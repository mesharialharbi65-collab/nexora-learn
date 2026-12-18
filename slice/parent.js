// درس ومرح — لوحة ولي الأمر (slice view). The child sees only the village, lanterns and streaks;
// percentages, modes, Exam-Ready and struggle areas live here, behind a grown-up gate.
import * as MR from './mastery.js?v=1';
const AR = '٠١٢٣٤٥٦٧٨٩', ar = v => String(v).replace(/\d/g, d => AR[d]);
const pct = x => ar(Math.round(x * 100)) + '٪';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));


export function openParent(ctx) {
  const P = document.getElementById('parent');
  const close = () => { P.hidden = true; P.innerHTML = ''; ctx.refresh(); };
  // grown-up gate: a sum a young child can't do yet (not security — just keeps settings away from small hands)
  const a = 6 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 7);
  P.innerHTML = `<div class="pp"><button class="x" aria-label="إغلاق">✕</button><h2>لوحة ولي الأمر</h2>
    <div class="gate"><p>للكبار بس: اكتب ناتج <b>${ar(a)} × ${ar(b)}</b></p><input id="gateIn" inputmode="numeric" autocomplete="off" aria-label="الناتج"><button class="btn ok" id="gateGo" style="flex:none">دخول</button><p id="gateMsg" role="status"></p></div></div>`;
  P.hidden = false;
  P.querySelector('.x').onclick = close;
  P.onclick = e => { if (e.target === P) close(); };
  const go = () => {
    const v = (P.querySelector('#gateIn').value || '').replace(/[٠-٩]/g, d => AR.indexOf(d));
    if (+v === a * b) dash(); else P.querySelector('#gateMsg').textContent = 'الناتج غير صحيح، جرّب مرة ثانية';
  };
  P.querySelector('#gateGo').onclick = go;
  P.querySelector('#gateIn').onkeydown = e => { if (e.key === 'Enter') go(); };
  P.querySelector('#gateIn').focus();

  function dash() {
    const { S, QE, MODE_NAMES } = ctx;
    const st = QE.state();
    const SKILLS = Object.values(QE.g).map(g => ({ id: g.id, n: (g.subject === 'math' ? 'رياضيات' : 'إنجليزي') + ' — ' + g.skill }));
    const rows = SKILLS.map(sk => {
      const s = QE.skill(sk.id);
      const modes = Object.keys(MODE_NAMES).map(m => { const x = s.modes[m]; return `<td>${x ? `${pct(x.c / x.a)} <small>(${ar(x.a)})</small>${s.passed.includes(m) ? ' ✓' : ''}` : '—'}</td>`; }).join('');
      return `<tr><th>${sk.n}</th><td>${ar(s.total.a)}</td><td>${s.total.a ? pct(s.acc) : '—'}</td><td>${ar(s.total.n)}</td><td><span class="ready ${s.examReady ? 'y' : 'n'}">${MR.LABEL[s.state]}</span></td>${modes}<td>${ar(s.due)}</td></tr>`;
    }).join('');
    const missed = (st.missed || []).slice(0, 6).map(m => `<li>${esc(m.prompt)} <small>— ${MODE_NAMES[m.mode]}</small></li>`).join('') || '<li>ما فيه أخطاء متكررة حتى الحين 👏</li>';
    const grade = ctx.grades.find(g => g[0] === S.grade)[1];
    P.querySelector('.pp').innerHTML = `<button class="x" aria-label="إغلاق">✕</button><h2>لوحة ولي الأمر</h2>
      <p>الصف: <b>${grade}</b>، نجوم: <b>${ar(S.stars)}</b>، سلسلة الأيام: <b>${ar(S.streak.n)}</b>، مستوى الديرة: <b>${ar(S.tier)}</b> من ٤</p>
      <h3>المهارات</h3>
      <div style="overflow-x:auto"><table><thead><tr><th>المهارة</th><th>أجوبة</th><th>الدقة</th><th>جلسات</th><th>الحالة</th>${Object.values(MODE_NAMES).map(n => `<th><small>${n}</small></th>`).join('')}<th>مراجعات قادمة</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p style="font-size:14px;color:#6B4A2E">${MR.ruleText()} أعمدة أنواع الأسئلة (مباشر، عكسي…) للمعلومية بس — توريك وين يتعثّر.</p>
      ${(() => { const c = ctx.cloud && ctx.cloud(); return c && c.on ? `<p class="ready y">✓ محفوظة أونلاين في حساب ${esc(c.name || '')}${c.at ? '، آخر حفظ ' + new Date(c.at).toLocaleString('ar-SA', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' }) : ''}${c.dirty ? ' (فيه تغييرات بتنحفظ قريب)' : ''}</p>` : '<p class="ready n">محفوظة على هذا الجهاز بس — سجّل دخول بحساب ولي الأمر من <a href="/play/account/">هنا</a> عشان تنحفظ أونلاين.</p>'; })()}
      <h3>آخر الأسئلة اللي تعثّر فيها</h3><ul>${missed}</ul>
      ${S.sandbox ? '<p class="ready n">طفلك خلّص أسئلة هالمرحلة — الحزم الإضافية بتنضاف قريبًا.</p>' : ''}
      <h3>الإعدادات</h3>
      <label class="toggle">الطلبات المستعجلة (أسئلة من الصف اللي بعده مقابل مكافأة — ما تأثر على تقدّمه في صفه)<input type="checkbox" id="tRush" ${S.settings.rush ? 'checked' : ''}></label>
      <label class="toggle">وضع «اختبار المدرسة» (أسئلة بصيغة الاختبار أكثر)<input type="checkbox" id="tExam" ${S.settings.exam ? 'checked' : ''}></label>
      <label class="toggle">قراءة الأسئلة بالصوت تلقائيًا<input type="checkbox" id="tVoice" ${S.settings.voice !== false && (S.settings.voice || ['k1', 'p1', 'p2'].includes(S.grade)) ? 'checked' : ''}></label>
      <div class="row" style="margin-top:12px;gap:8px;display:flex;flex-wrap:wrap"><button class="btn" id="pExport">تنزيل التقدم (JSON)</button><button class="btn" id="pReset">ابدأ من جديد</button></div>
      <footer><a href="/about/">عن درس ومرح</a><a href="/privacy/">الخصوصية</a><a href="/contact/">تواصل معنا</a><a href="/play/account/">حساب ولي الأمر</a></footer>`;
    P.querySelector('.x').onclick = close;
    P.querySelector('#tRush').onchange = e => { S.settings.rush = e.target.checked; ctx.save(); };
    P.querySelector('#tExam').onchange = e => { S.settings.exam = e.target.checked; ctx.save(); };
    P.querySelector('#tVoice').onchange = e => { S.settings.voice = e.target.checked; ctx.save(); };
    P.querySelector('#pExport').onclick = () => { const blob = new Blob([JSON.stringify({ ...S, qe: QE.state() }, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(blob); const l = document.createElement('a'); l.href = u; l.download = 'darsmarah-progress.json'; l.click(); URL.revokeObjectURL(u); };
    P.querySelector('#pReset').onclick = () => { if (confirm('متأكد؟ بيرجع كل شي من البداية على هذا الجهاز.')) ctx.reset(); };
  }
}
