// درس ومرح — Clarity for supervised kid tests ONLY.
// The site rule (shared/clarity.js) keeps Clarity off on every game page. This file makes one exception:
// a family test device that opened /play/slice/?kidtest=1 records for 7 days (or until ?kidtest=0).
// Ordinary players are never recorded. All page text is masked; a visible badge says recording is on.
(function () {
  var KEY = 'dm_kidtest', q = new URLSearchParams(location.search).get('kidtest'), now = Date.now(), until = 0;
  try {
    if (q === '1') localStorage.setItem(KEY, String(now + 7 * 864e5));
    if (q === '0') localStorage.removeItem(KEY);
    until = +localStorage.getItem(KEY) || 0;
  } catch (e) {}
  if (until <= now) return;
  // load Clarity (same project as the rest of the site), tagged so test sessions are easy to filter
  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', 'zrgupjtfhn');
  window.clarity('set', 'mode', 'kidtest');
  window.clarity('set', 'page', 'dirati-slice');
  function mark() {
    var app = document.getElementById('app'); if (app) app.setAttribute('data-clarity-mask', 'true');   // mask every text on screen
    if (document.getElementById('ktBadge')) return;
    var b = document.createElement('div'); b.id = 'ktBadge'; b.setAttribute('role', 'status');
    b.textContent = 'وضع الاختبار: نسجّل طريقة اللعب (بدون أسماء)';
    b.style.cssText = 'position:fixed;inset-inline-start:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);z-index:20;padding:4px 10px;border-radius:999px;background:#2A1708;color:#fff;font:800 12px Tajawal,sans-serif;opacity:.85;pointer-events:none';
    document.body.appendChild(b);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
})();
