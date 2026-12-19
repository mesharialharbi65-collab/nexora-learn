// درس ومرح — ثيم «عالم الجزر» لكل الألعاب والصفحات.
// يتحمّل من dm.js، يلبّس الصفحة خلفية جزيرتها وألوان العالم، ويضيف صقّور الجديد يرافق الطفل ويتفاعل مع إجاباته.
// ما يغيّر أي سؤال أو نقاط أو حساب.
(function () {
  if (window.__dmTheme) return;
  window.__dmTheme = 1; window.__dmWorld = 1;          // يمنع طبقة /world/skin.js القديمة من التكرار
  const D = document, H = D.documentElement;
  const seg = (location.pathname.match(/^\/play\/([^/]+)\/?/) || [])[1] || 'home';
  const G = /^(index\.html)?$/.test(seg) ? 'home' : seg;
  let sel = {}; try { sel = JSON.parse(localStorage.getItem('nx_sel') || '{}') || {}; } catch (e) {}
  let fromWorld = null; try { fromWorld = sessionStorage.getItem('dm_world'); } catch (e) {}
  const HOME = ['town', 'path', 'teams', 'race', 'code'];
  const EN = ['english', 'detective', 'spell', 'puzzle', 'falcon-en'];
  const R = HOME.includes(G) ? 'home' : EN.includes(G) ? 'english' : G === 'lab' ? 'sci' : sel.subject === 'english' ? 'english' : sel.subject === 'math' ? 'math' : (fromWorld || 'math');
  const BG = { math: 'math', english: 'words', home: 'home', sci: 'portal' }[R];
  const PAGE = ['home', 'games', 'path', 'town', 'account'].includes(G);
  const A = '/world/a/', small = matchMedia('(max-width:760px)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const back = '/world/#region-' + (R === 'sci' ? 'math' : R);

  H.classList.add('dmt', 'dmt-' + G, 'dmt-r-' + R, PAGE ? 'dmt-page' : 'dmt-game');
  H.style.setProperty('--dmt-bg', `url(${A}${BG}${small ? '-s' : ''}.webp)`);
  const link = (href, id) => { if (D.getElementById(id)) return; const l = D.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.id = id; D.head.appendChild(l); };
  link('https://fonts.googleapis.com/css2?family=Lalezar&family=Tajawal:wght@500;700;800;900&display=swap', 'dmt-fonts');
  link('/play/shared/theme.css?v=8', 'dmt-css');
  D.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', '#2E1A0C'));

  // روابط «ألعاب ثانية» ترجع للجزيرة بدل صفحة الألعاب القديمة
  const fix = root => root.querySelectorAll && root.querySelectorAll('a[href]').forEach(a => {
    try { const u = new URL(a.href, location.href); if (u.origin === location.origin && /^\/play\/games\/?$/.test(u.pathname) && !u.search) a.href = back; } catch (e) {}
  });

  // ---------- ورق العالم: الخلفيات الفاتحة الكبيرة تصير شفافة شوي عشان تبان الجزيرة وراها ----------
  const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const lightBg = s => {
    const c = s.backgroundColor.match(/[\d.]+/g);
    if (c && (c[3] === undefined || +c[3] > 0.5) && lum(+c[0], +c[1], +c[2]) > 0.72) return true;
    if (/gradient/.test(s.backgroundImage) && !/url\(/.test(s.backgroundImage)) {
      const cs = [...s.backgroundImage.matchAll(/rgba?\(([^)]+)\)/g)].map(m => m[1].split(',').map(Number));
      if (cs.length && cs.every(v => (v[3] === undefined || v[3] > 0.5) && lum(v[0], v[1], v[2]) > 0.72)) return true;
    }
    return false;
  };
  const veil = () => {
    const A0 = innerWidth * innerHeight * 0.5;
    D.querySelectorAll('body > *, body > * > *, body > * > * > *').forEach(el => {
      if (el.dataset.dmtVeil || (el.matches && el.matches('#arena,#scene,.scene,.stage,[data-dmt-keep]')) || /^(CANVAS|VIDEO|IMG|SVG|BUTTON|A|INPUT|SELECT)$/i.test(el.tagName) || el.closest('.dmt-saq,.dmt-bub,#nxBar')) return;
      const r = el.getBoundingClientRect(); if (r.width * r.height < A0 || r.width < innerWidth * 0.9) return;
      if (!lightBg(getComputedStyle(el))) return;
      el.dataset.dmtVeil = 1;
      el.style.setProperty('background', 'linear-gradient(180deg,rgba(255,246,230,.62),rgba(255,238,210,.80))', 'important');
    });
  };
  // النصوص اللي واقفة مباشرة على صورة الجزيرة: نخليها فاتحة مع ظل عشان تنقرا
  const opaque = el => { for (let p = el; p && p !== D.body; p = p.parentElement) { const s = getComputedStyle(p); const c = s.backgroundColor.match(/[\d.]+/g); if ((c && (c[3] === undefined || +c[3] > 0.55)) || (s.backgroundImage !== 'none' && !/^linear-gradient\(rgba\(0, 0, 0, 0\)/.test(s.backgroundImage)) || s.backdropFilter !== 'none' && s.backdropFilter) return true; } return false; };
  const floatFix = () => {
    D.querySelectorAll('h1,h2,h3,p,small,.sub,.lead,.desc,.logo,.title,.ttl,label,span').forEach(el => {
      if (el.dataset.dmtF || el.closest('.dmt-saq,.dmt-bub,#nxBar,button,a')) return;
      if (!el.textContent.trim() || el.offsetParent === null) return;
      if (el.tagName === 'SPAN' && el.parentElement && /^(H1|H2|H3|P|SMALL|LABEL|SPAN)$/.test(el.parentElement.tagName)) return;
      el.dataset.dmtF = opaque(el) ? 'o' : 'f';
    });
  };
  let vt; const veilSoon = () => { clearTimeout(vt); vt = setTimeout(() => { veil(); floatFix(); }, 250); };
  const startVeil = () => { veil(); floatFix(); setTimeout(veilSoon, 700); setTimeout(veilSoon, 2000); new MutationObserver(veilSoon).observe(D.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'], childList: true }); addEventListener('resize', veilSoon); };
  if (!PAGE) { if (D.body) startVeil(); else addEventListener('DOMContentLoaded', startVeil); }

  if (PAGE) { const go = () => fix(D); if (D.body) go(); else addEventListener('DOMContentLoaded', go); return; }

  // ---------- صقّور المرافق ----------
  const saq = D.createElement('button'); saq.className = 'dmt-saq'; saq.type = 'button'; saq.setAttribute('aria-label', 'صقّور');
  saq.innerHTML = `<img src="${A}saqqor_idle-s.webp" alt="">`;
  const bub = D.createElement('div'); bub.className = 'dmt-bub'; bub.setAttribute('role', 'status');
  const img = saq.firstChild;
  let t1, t2, last = 0;
  const say = (txt, ms = 1700, html) => { bub.classList.toggle('menu', !!html); if (html) bub.innerHTML = html; else bub.textContent = txt; bub.classList.add('on'); clearTimeout(t1); if (ms) t1 = setTimeout(() => bub.classList.remove('on'), ms); };
  const pose = (p, cls, ms = 1900) => {
    img.src = `${A}saqqor_${p}-s.webp`; saq.classList.remove('j', 'd'); void saq.offsetWidth; if (cls) saq.classList.add(cls);
    clearTimeout(t2); t2 = setTimeout(() => { img.src = `${A}saqqor_idle-s.webp`; }, ms);
  };
  const CHEER = ['كفو!', 'بطل!', 'صح عليك!', 'ممتاز!', 'يا سلام!', 'عاش!'];
  const CALM = ['ولا يهمك، الجاية لك', 'قريب! ركّز شوي', 'جرّب مرة ثانية', 'عادي، نتعلّم'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let streak = 0;
  const react = ok => {
    const now = Date.now(); if (now - last < 700) return; last = now;
    if (ok) { streak++; pose(streak >= 3 ? 'jump' : 'cheer', 'j'); say(streak >= 3 ? `${pick(CHEER)} ${streak} ورا بعض 🔥` : pick(CHEER)); sparkle(); }
    else { streak = 0; pose('sad', 'd'); say(pick(CALM)); }
  };
  window.dmTheme = { react, say, pose };
  function sparkle() {
    if (reduce) return;
    const r = saq.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const s = D.createElement('i'); s.className = 'dmt-spark';
      s.style.left = (r.left + r.width / 2) + 'px'; s.style.top = (r.top + r.height * .3) + 'px';
      s.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); s.style.setProperty('--dy', (-60 - Math.random() * 90) + 'px');
      s.style.background = ['#FFC93C', '#FF8A3D', '#2EC4B6', '#fff'][i % 4];
      D.body.appendChild(s); setTimeout(() => s.remove(), 900);
    }
  }
  saq.addEventListener('click', () => {
    pose('think', '', 4000);
    say('', 0, 'تبي ترجع للجزيرة؟<br><a href="' + back + '" target="_top">ارجع للجزيرة 🏝️</a><button type="button" data-x>خبّي صقّور</button>');
  });
  bub.addEventListener('click', e => { if (e.target.closest('[data-x]')) { saq.classList.add('hide'); bub.classList.remove('on'); } });

  // الأصوات اللي تشغّلها الألعاب للصح والغلط
  const GOOD = /(yum|got|streak|levelup|endgood|correct|right|good|win|full)\b/i, BAD = /(wrong|nope|tryagain|timeup|endagain|fail|lose)\b/i;
  const hookSrc = s => { s = String(s || '').split('/').pop(); if (BAD.test(s)) react(false); else if (GOOD.test(s)) react(true); };
  try { const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { try { hookSrc(this.currentSrc || this.src); } catch (e) {} return play.apply(this, arguments); }; } catch (e) {}
  // الأزرار اللي تتلوّن صح أو غلط
  const OKC = /(^|[\s_-])(correct|right|ok|good|win|yes)([\s_-]|$)/i, NOC = /(^|[\s_-])(wrong|bad|no|err|lose|miss)([\s_-]|$)/i;
  const mo = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'attributes' && m.target.nodeType === 1 && m.target !== saq && !m.target.closest?.('.dmt-saq,.dmt-bub')) {
        const now = String(m.target.className && m.target.className.baseVal != null ? m.target.className.baseVal : m.target.className || ''), was = String(m.oldValue || '');
        if (now === was) continue;
        if (NOC.test(now) && !NOC.test(was)) react(false); else if (OKC.test(now) && !OKC.test(was)) react(true);
      } else if (m.type === 'childList') m.addedNodes.forEach(n => { if (n.nodeType === 1) fix(n); });
    }
  });
  // صقّور يقعد داخل الشريط السفلي (مكان المرافق) عشان ما يغطّي الأسئلة والأجوبة
  const dockCss = () => { if (D.getElementById('dmtDock')) return; const st = D.createElement('style'); st.id = 'dmtDock'; st.textContent =
    'html.dmt-docked #nxBuddy{display:none!important}html.dmt-docked #nxBar .sp{align-items:center;align-self:center;gap:6px;min-width:0;position:relative}' +
    'html.dmt-docked #nxBar .dmt-saq{position:relative!important;left:auto!important;bottom:auto!important;width:46px!important;flex:none;filter:none;animation:none!important}' +
    'html.dmt-docked #nxBar .dmt-bub{position:static!important;transform:none!important;max-width:min(38vw,230px);font-size:15px;line-height:1.25;padding:3px 9px;border-radius:12px;box-shadow:none;display:none;opacity:1}' +
    'html.dmt-docked #nxBar .dmt-bub.on{display:block}' +
    'html.dmt-docked #nxBar .dmt-bub.menu{position:absolute!important;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%)!important;max-width:min(90vw,300px);box-shadow:0 6px 16px rgba(0,0,0,.35)}' +
    '@media (max-width:420px){html.dmt-docked #nxBar #nxReplay{min-width:48px!important;font-size:0!important}html.dmt-docked #nxBar #nxReplay *{font-size:20px}html.dmt-docked #nxBar #nxExit span{display:none}}';
    D.head.appendChild(st); };
  const dock = () => { const sp = D.querySelector('#nxBar .sp'); if (!sp) return false; if (saq.parentNode !== sp) { dockCss(); sp.appendChild(saq); sp.appendChild(bub); H.classList.add('dmt-docked'); } return true; };
  const start = () => {
    D.body.appendChild(saq); D.body.appendChild(bub); fix(D);
    let tries = 0; const dt = setInterval(() => { if (dock() || ++tries > 20) clearInterval(dt); }, 250);
    mo.observe(D.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    setTimeout(() => { pose('wave', 'j', 2200); say('يلا! أنا معك 💪'); }, 900);
  };
  if (D.body) start(); else addEventListener('DOMContentLoaded', start);
})();
