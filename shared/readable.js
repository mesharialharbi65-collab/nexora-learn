// درس ومرح — خط مقروء للأطفال: أي كلام أصغر من الحد يكبر للحد (صفحات الألعاب، عالم الجزر، داخل إطار الألعاب).
// يشتغل مرة على الصفحة وبعدين على أي شي جديد ينضاف (أسئلة، نتائج، نوافذ). ما يصغّر شي، ولا يلمس الرسم (svg/canvas).
(function () {
  if (window.__dmReadable) return; window.__dmReadable = 1;
  var MIN = 15, SKIP = /^(SCRIPT|STYLE|NOSCRIPT|SVG|CANVAS|TEXT|TSPAN|OPTION|TITLE|IFRAME|IMG|VIDEO|AUDIO|SELECT)$/i;
  function fix(root) {
    var list = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var el = n.parentElement; if (!el || el.__dmR || SKIP.test(el.tagName) || !n.textContent.trim()) continue;
      if (el.closest && el.closest('svg,[data-dm-keep-size]')) continue;
      el.__dmR = 1; list.push(el);
    }
    // read every size first, then write: a bigger parent never makes its child grow twice
    var sizes = list.map(function (el) { return parseFloat(getComputedStyle(el).fontSize) || 16; });
    list.forEach(function (el, i) { if (sizes[i] < MIN - 0.25) el.style.setProperty('font-size', MIN + 'px'); });
  }
  var pend = null;
  function later(nodes) {
    if (pend) { pend.push.apply(pend, nodes); return; }
    pend = nodes.slice();
    requestAnimationFrame(function () { var a = pend; pend = null; a.forEach(function (x) { if (x.isConnected) fix(x.nodeType === 1 ? x : x.parentNode || document.body); }); });
  }
  function start() {
    fix(document.body);
    new MutationObserver(function (ms) {
      var a = [];
      ms.forEach(function (m) { if (m.type === 'childList') m.addedNodes.forEach(function (x) { if (x.nodeType === 1 || x.nodeType === 3) a.push(x); });
        else if (m.type === 'characterData' && m.target.parentElement) { m.target.parentElement.__dmR = 0; a.push(m.target.parentElement); } });
      if (a.length) later(a);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
