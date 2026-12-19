// درس ومرح — المحفظة المشتركة بين عالم الجزر (/world/) وديرتي (/play/slice/).
// نقاط رياضيات ونقاط إنجليزي: كل إجابة صح في أي لعبة جزيرة تضيف نقطة لمادتها (عبر report في dm.js)،
// وديرتي تصرفها للبناء والتطوير. كله في localStorage على هذا الجهاز:
//   dm_wallet  {v, math, english, earned:{math, english}, spent:{math, english}, log:[...]}
//   dm_return  {target:'lot:building', needed:{math, english}, t}   ← الطفل طالع من ديرتي يجمع نقاط ناقصة
// سكربت عادي (مو module) عشان يشتغل في /world/ و go.html وصفحات الألعاب، ويقدر dm.js يستورده.
(function () {
  if (window.dmWallet) return;
  var KEY = 'dm_wallet', RET = 'dm_return', START = { math: 3, english: 3 }, MAX_RET_MS = 6 * 3600e3;
  var AR = '٠١٢٣٤٥٦٧٨٩', ar = function (v) { return String(v).replace(/\d/g, function (d) { return AR[d]; }); };
  var NAME = { math: 'رياضيات', english: 'إنجليزي' };
  function read(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function get() {
    var w = read(KEY, null);
    if (!w || w.v !== 1) { w = { v: 1, math: START.math, english: START.english, earned: { math: 0, english: 0 }, spent: { math: 0, english: 0 }, log: [] }; write(KEY, w); }
    w.math = Math.max(0, +w.math || 0); w.english = Math.max(0, +w.english || 0);
    return w;
  }
  function emit(w, d) { try { window.dispatchEvent(new CustomEvent('dm-wallet', { detail: { wallet: w, delta: d } })); } catch (e) {} }
  function subjectOf(s) { s = String(s || ''); return s === 'english' ? 'english' : (s === 'math' || s === 'logic') ? 'math' : null; }
  function add(subject, n, src) {
    var k = subjectOf(subject); n = Math.max(0, Math.min(30, Math.round(+n || 0)));
    if (!k || !n) return get();
    var w = get(); w[k] += n; w.earned[k] = (w.earned[k] || 0) + n;
    w.log = [{ k: k, n: n, s: String(src || '').slice(0, 20), t: Date.now() }].concat(w.log || []).slice(0, 30);
    write(KEY, w); var d = {}; d[k] = n; emit(w, d); render(); return w;
  }
  function has(cost) { var w = get(); return (w.math >= (cost.math || 0)) && (w.english >= (cost.english || 0)); }
  function short(cost) { var w = get(); return { math: Math.max(0, (cost.math || 0) - w.math), english: Math.max(0, (cost.english || 0) - w.english) }; }
  function spend(cost, why) {
    if (!has(cost)) return false;
    var w = get(); ['math', 'english'].forEach(function (k) { var n = cost[k] || 0; w[k] -= n; w.spent[k] = (w.spent[k] || 0) + n; });
    w.log = [{ k: 'spend', n: (cost.math || 0) + (cost.english || 0), s: String(why || '').slice(0, 20), t: Date.now() }].concat(w.log || []).slice(0, 30);
    write(KEY, w); emit(w, { math: -(cost.math || 0), english: -(cost.english || 0) }); return true;
  }
  function setReturn(target, needed) { write(RET, { target: String(target || ''), needed: { math: +needed.math || 0, english: +needed.english || 0 }, t: Date.now() }); render(); }
  function getReturn() { var r = read(RET, null); if (!r || !r.t || Date.now() - r.t > MAX_RET_MS) return null; return r; }
  function clearReturn() { try { localStorage.removeItem(RET); } catch (e) {} render(); }
  // روابط الذهاب للجزر: الجزيرة تعرف من الرابط إن الطفل جاي من ديرتي
  function islandUrl(subject, target, needed) {
    var q = 'returnTo=dirati&targetBuilding=' + encodeURIComponent(target || '') + '&needed=math:' + (needed.math || 0) + ',english:' + (needed.english || 0);
    return '/world/?' + q + '#region-' + (subject === 'english' ? 'english' : 'math');
  }
  function backUrl(r) { return '/play/slice/' + (r && r.target ? '?target=' + encodeURIComponent(r.target) : ''); }

  // ---------- واجهة صغيرة: حبة «ارجع لديرتي» + رصيد النقاط ----------
  var el = null, onWorld = /^\/world\//.test(location.pathname), inSlice = /^\/play\/slice\//.test(location.pathname), framed = false;
  try { framed = window.top !== window; } catch (e) { framed = true; }
  function css() {
    if (document.getElementById('dm-wal-css')) return;
    var s = document.createElement('style'); s.id = 'dm-wal-css';
    s.textContent = '.dm-wal{position:fixed;z-index:2147483601;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:flex;align-items:center;gap:8px;direction:rtl;font:800 15px Tajawal,system-ui,sans-serif;color:#2A1708;max-width:calc(100vw - 24px)}' +
      '.dm-wal .chip{display:inline-flex;align-items:center;gap:4px;padding:6px 10px;border-radius:999px;border:2px solid #2A1708;background:#FFF8EA;box-shadow:0 3px 0 #2A1708;white-space:nowrap}' +
      '.dm-wal .chip.m{background:#E3F1FF}.dm-wal .chip.e{background:#FFE9F1}' +
      '.dm-wal a.go{display:inline-flex;align-items:center;gap:6px;min-height:46px;padding:0 16px;border-radius:999px;border:2px solid #2A1708;background:#FFC93C;color:#2A1708;box-shadow:0 3px 0 #2A1708;text-decoration:none;white-space:nowrap}' +
      '.dm-wal a.go.ready{background:#7CD67A;animation:dmwal 1.2s ease-in-out infinite}' +
      '.dm-wal a.go:focus-visible{outline:3px solid #2A1708;outline-offset:2px}' +
      '.dm-wal .plus{position:absolute;bottom:56px;left:50%;transform:translateX(-50%);background:#2A1708;color:#FFF8EA;border-radius:12px;padding:4px 10px;font-size:14px;opacity:0;transition:opacity .3s,bottom .6s}.dm-wal .plus.on{opacity:1;bottom:66px}' +
      'html.dm-wal-on body{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 76px)}' +
      '@keyframes dmwal{50%{transform:scale(1.06)}}@media (prefers-reduced-motion:reduce){.dm-wal a.go.ready{animation:none}}';
    document.head.appendChild(s);
  }
  function render() {
    if (inSlice || framed || !document.body) return;
    var r = getReturn(), w = get();
    if (!r) { if (el) { el.remove(); el = null; } document.documentElement.classList.remove('dm-wal-on'); return; }   // shows only on the trip back to ديرتي
    css();
    document.documentElement.classList.add('dm-wal-on');
    if (!el) { el = document.createElement('div'); el.className = 'dm-wal'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    var chips = '<span class="chip m" title="نقاط الرياضيات">🔢 ' + ar(w.math) + '</span><span class="chip e" title="نقاط الإنجليزي">🔤 ' + ar(w.english) + '</span>';
    var go = '';
    if (r) {
      var need = short(r.needed), ready = !need.math && !need.english;
      var txt = ready ? 'جاهز! ارجع لديرتي وابنِ' : 'باقي ' + [need.math ? ar(need.math) + ' ' + NAME.math : '', need.english ? ar(need.english) + ' ' + NAME.english : ''].filter(Boolean).join(' و');
      go = '<a class="go' + (ready ? ' ready' : '') + '" href="' + backUrl(r) + '">🏡 ' + txt + '</a>';
    }
    el.innerHTML = chips + go + '<span class="plus" aria-hidden="true"></span>';
  }
  function flash(d) {
    if (!el) return; var p = el.querySelector('.plus'); if (!p) return;
    var t = Object.keys(d || {}).filter(function (k) { return d[k] > 0; }).map(function (k) { return '+' + ar(d[k]) + ' ' + NAME[k]; }).join('  ');
    if (!t) return; p.textContent = t; p.classList.add('on'); setTimeout(function () { p.classList.remove('on'); }, 1800);
  }
  // رابط الجزيرة نفسه يسجّل رحلة الرجوع (لو الطفل فتح الرابط من جهاز ثاني أو بعد مسح التخزين)
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('returnTo') === 'dirati') {
      var nd = { math: 0, english: 0 }; (q.get('needed') || '').split(',').forEach(function (p) { var a = p.split(':'); if (a[0] in nd) nd[a[0]] = Math.max(0, Math.min(99, +a[1] || 0)); });
      setReturn(q.get('targetBuilding') || '', nd);
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.hash);
    }
  } catch (e) {}
  addEventListener('storage', function (e) {
    if (e.key === KEY) { var o = null, n = null; try { o = JSON.parse(e.oldValue); n = JSON.parse(e.newValue); } catch (x) {}
      render(); if (o && n) flash({ math: n.math - o.math, english: n.english - o.english }); emit(get(), null); }
    else if (e.key === RET) render();
  });
  addEventListener('dm-wallet', function (e) { if (e.detail && e.detail.delta) flash(e.detail.delta); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
  addEventListener('pageshow', render);

  window.dmWallet = { get: get, add: add, has: has, short: short, spend: spend, setReturn: setReturn, getReturn: getReturn, clearReturn: clearReturn, islandUrl: islandUrl, subjectOf: subjectOf, START: START, NAME: NAME };
})();
