// درس ومرح — ديرتي: the one corner menu (☰). Everything that isn't play lives here, so the village fills the screen:
// grade · lantern map · parent dashboard · parent account + cloud save · sound / voice / vibration · about / privacy / contact · kid-test indicator.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
const I = {
  map: '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14"/></svg>',
  parent: '<svg viewBox="0 0 24 24"><circle cx="8" cy="7" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M2.5 20c.5-4 3-6 5.5-6s5 2 5.5 6M13.5 20c.4-3 2-4.5 3.5-4.5s3.2 1.5 3.6 4.5"/></svg>',
  cloud: '<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9a4.5 4.5 0 0 0 1 9z"/></svg>',
  grade: '<svg viewBox="0 0 24 24"><path d="M2 9l10-5 10 5-10 5z M6 11v5c3 2 9 2 12 0v-5"/></svg>',
  sound: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 8a5 5 0 0 1 0 8"/></svg>',
  voice: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  buzz: '<svg viewBox="0 0 24 24"><rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4 8v8M20 8v8"/></svg>'
};
export function initMenu(o) {
  const btn = $('hbMenu'), M = $('menu'), scrim = $('menuScrim');
  const kidtest = () => { try { return (+localStorage.getItem('dm_kidtest') || 0) > Date.now(); } catch (e) { return false; } };
  function account() {
    const c = o.sync.info();
    if (c.kind === 'linked') return `<div class="acct ok">${I.cloud}<div><b>محفوظة أونلاين</b><small>في حساب ${esc(c.name || 'طفلك')}${c.dirty ? '، فيه تغييرات بتنحفظ بعد شوي' : ''}</small></div></div>`;
    if (c.kind === 'offer') return `<div class="acct">${I.cloud}<div><b>احفظ ديرتك أونلاين</b><small>في حساب ${esc(c.name || 'طفلك')}، وكمّلها من أي جهاز</small></div><button class="btn ok" id="mLink">احفظها</button></div>`;
    return `<div class="acct">${I.cloud}<div><b>محفوظة على هذا الجهاز</b><small>سجّل دخول ولي الأمر عشان تنحفظ أونلاين</small></div><a class="btn ok" href="/play/account/?next=${encodeURIComponent('/play/slice/')}">تسجيل الدخول</a></div>`;
  }
  const sw = (id, ic, label, on) => `<button class="mi sw" role="switch" id="${id}" aria-checked="${on ? 'true' : 'false'}">${ic}<span>${label}</span><i aria-hidden="true"></i></button>`;
  function render() {
    const c = o.sync.info();
    btn.querySelector('.dot').hidden = c.kind !== 'offer';
    if (M.hidden) return;
    M.innerHTML = `<div class="mh"><b>ديرتي</b><button class="mx" id="mClose" aria-label="إغلاق القائمة"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <label class="mi grade">${I.grade}<span>الصف</span><select id="grade" aria-label="الصف الدراسي">${o.GRADES.map(([k, n]) => `<option value="${k}" ${k === o.S.grade ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="mi" id="mMap">${I.map}<span>الخريطة</span><small>فوانيس الدروس</small></button>
      <button class="mi" id="mParent">${I.parent}<span>لوحة ولي الأمر</span></button>
      ${account()}
      <div class="mg" role="group" aria-label="الصوت">
        ${sw('mSound', I.sound, 'الأصوات', o.S.settings.sound !== false)}
        ${sw('mVoice', I.voice, 'قراءة الأسئلة بالصوت', !!o.voiceOn())}
        ${'vibrate' in navigator ? sw('mHaptic', I.buzz, 'الاهتزاز', o.S.settings.haptics !== false) : ''}
      </div>
      ${kidtest() ? '<div class="kt" role="status"><i></i>وضع الاختبار مفعّل: نسجّل طريقة اللعب بدون أسماء. <a href="?kidtest=0">إيقاف</a></div>' : ''}
      <nav class="links" aria-label="روابط"><a href="/about/">عن درس ومرح</a><a href="/privacy/">الخصوصية</a><a href="/contact/">تواصل معنا</a><a href="/?legacy=1">النسخة السابقة</a></nav>`;
    $('mClose').onclick = () => close(true);
    $('grade').onchange = e => o.setGrade(e.target.value);
    $('mMap').onclick = () => { close(); o.openMap(); };
    $('mParent').onclick = () => { close(); o.openParent(); };
    const L = $('mLink'); if (L) L.onclick = () => { close(); o.sync.link(); };
    const flip = (id, fn) => { const b = $(id); if (!b) return; b.onclick = () => { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); fn(on); }; };
    flip('mSound', o.setSound); flip('mVoice', o.setVoice); flip('mHaptic', o.setHaptics);
  }
  function open() {
    o.beforeOpen && o.beforeOpen();
    M.hidden = false; scrim.hidden = false; document.body.classList.add('menu-open'); btn.setAttribute('aria-expanded', 'true');
    render(); const f = M.querySelector('select,button'); f && f.focus({ preventScroll: true });
  }
  function close(refocus) {
    if (M.hidden) return;
    M.hidden = true; scrim.hidden = true; M.innerHTML = ''; document.body.classList.remove('menu-open'); btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus({ preventScroll: true });
  }
  btn.onclick = () => M.hidden ? open() : close(true);
  scrim.onclick = () => close();
  addEventListener('keydown', e => { if (e.key === 'Escape' && !M.hidden) close(true); });
  render();
  return { open, close, render, isOpen: () => !M.hidden };
}
