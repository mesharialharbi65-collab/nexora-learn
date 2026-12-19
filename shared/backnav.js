// درس ومرح — زرّين ثابتين فوق كل صفحة: «رجوع» و«الخريطة» (عالم الجزر).
// يشتغل بس لما الصفحة مفتوحة لحالها. داخل إطار الألعاب (world/go.html) الشريط موجود فوق، فما نكرره.
// ديرتي (/play/slice/) عندها الزرين في شريطها العلوي.
(function () {
  if (window.__dmBackNav) return; window.__dmBackNav = 1;
  try { if (window.top !== window) return; } catch (e) { return; }
  if (/^\/play\/slice\//.test(location.pathname)) return;
  var MAP = '/world/#map';
  function goBack(e) {
    e.preventDefault();
    var same = false; try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (x) {}
    if (same && history.length > 1) history.back(); else location.href = MAP;
  }
  var css = '.dm-bn{position:fixed;z-index:2147483600;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);display:flex;gap:6px;direction:rtl;font:800 14px Tajawal,system-ui,sans-serif;pointer-events:none}' +
    '.dm-bn a{pointer-events:auto;display:inline-flex;align-items:center;gap:4px;min-height:44px;min-width:44px;box-sizing:border-box;padding:0 12px;border-radius:999px;border:2px solid #2A1708;background:#FFF8EA;color:#2A1708;box-shadow:0 3px 0 #2A1708;text-decoration:none;line-height:1}' +
    '.dm-bn a:active{transform:translateY(2px);box-shadow:0 1px 0 #2A1708}' +
    '.dm-bn a:focus-visible{outline:3px solid #E9B44C;outline-offset:2px}' +
    'html.dm-bn-on body{padding-top:calc(env(safe-area-inset-top,0px) + 60px)!important}' +
    '.dm-bn.left{right:auto;left:calc(env(safe-area-inset-left,0px) + 8px)}' +
    '.dm-bn.low{top:auto;bottom:calc(env(safe-area-inset-bottom,0px) + 8px)}' +
    '@media print{.dm-bn{display:none}}';
  // if something on the page sits under the two buttons: an old "back to games" link is hidden (these two replace it);
  // anything else → the buttons move to the other top corner
  var OLD_BACK = /(^|\/)games\/?$|^\.\.\/?$|^\/play\/?$|^\/world\//;
  function under(n) {
    var r = n.getBoundingClientRect();
    return Array.prototype.filter.call(document.querySelectorAll('a,button,select,input,[role=button]'), function (e) {
      if (n.contains(e) || e.offsetParent === null) return false;
      var b = e.getBoundingClientRect();
      return b.width > 2 && b.height > 2 && !(b.right < r.left || b.left > r.right || b.bottom < r.top || b.top > r.bottom);
    });
  }
  function settle(n) {
    under(n).forEach(function (e) {
      var href = e.getAttribute('href') || '', txt = (e.innerText || '') + ' ' + (e.getAttribute('aria-label') || '');
      if (OLD_BACK.test(href) && /الألعاب|رجوع|الرئيسية|درس ومرح/.test(txt)) e.style.display = 'none';
    });
    n.classList.remove('left', 'low');
    if (under(n).length) n.classList.add('left');
    if (under(n).length) { n.classList.remove('left'); n.classList.add('low'); }
    if (under(n).length) n.classList.add('left');
  }
  function mount() {
    if (document.querySelector('.dm-bn')) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var n = document.createElement('nav'); n.className = 'dm-bn'; n.setAttribute('aria-label', 'التنقل');
    n.innerHTML = '<a href="' + MAP + '" class="dm-bn-back" aria-label="رجوع للصفحة اللي قبل">→ رجوع</a><a href="' + MAP + '" aria-label="الخريطة: عالم الجزر">🗺️ الخريطة</a>';
    n.firstChild.addEventListener('click', goBack);
    document.body.appendChild(n);
    document.documentElement.classList.add('dm-bn-on');
    setTimeout(function () { settle(n); }, 300); setTimeout(function () { settle(n); }, 1500);
    addEventListener('resize', function () { settle(n); });
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  // المحفظة + حبة «ارجع لديرتي» لما الطفل طالع من ديرتي يجمع نقاط
  if (!window.dmWallet) { var ws = document.createElement('script'); ws.src = '/play/shared/wallet.js?v=1'; ws.defer = true; (document.head || document.documentElement).appendChild(ws); }
})();
