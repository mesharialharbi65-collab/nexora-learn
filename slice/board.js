// درس ومرح — the three new mini-games, each a distinct mechanic behind the same GameShell hooks:
//   Mine Breaker  (iron)  : drag a block of rocks on the wall          → arrays (forward / inverse)
//   Balance Scale (coins) : stack weights until the beam is level      → missing number (inverse)
//   Blueprint Saw (wood)  : saw off the first wrong plank (or «كلها صح») → error_spot, math + English
// Shared rules: one gentle Saqqour hint after the first miss, a worked demonstration after the second, no fail screen.
const AR = '٠١٢٣٤٥٦٧٨٩', ar = v => String(v).replace(/\d/g, d => AR[d]);
const $ = id => document.getElementById(id);
const TEST = new URLSearchParams(location.search).get('test') === '1';   // automated checks only: never expose answers otherwise
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- the board dialog (screen-space; a bottom sheet on phones) ----------
function openBoard({ title, icon, q, say }) {
  const B = $('board');
  B.innerHTML = `<header><span class="bi" aria-hidden="true">${icon || ''}</span><h2 id="bTitle">${esc(title)}</h2>
    <button class="bhelp" aria-label="وريني كيف ألعب">؟</button>
    <button class="bsay" aria-label="اسمع"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16 8a5 5 0 0 1 0 8M18.5 5.5a8.5 8.5 0 0 1 0 13"/></svg></button>
    <button class="bx" aria-label="إغلاق"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <p class="btext" dir="auto"></p><span class="bsr" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)"></span><div class="barea"></div><div class="bact"></div>
    <div class="bhint" hidden><img src="/world/a/saqqor_point-s.webp" alt=""><p></p></div>`;
  B.querySelector('.btext').textContent = q.prompt;
  B.hidden = false; document.body.classList.add('boarding');
  B.querySelector('.bsay').onclick = () => say(q.say);
  return { B, help: B.querySelector('.bhelp'), area: B.querySelector('.barea'), act: B.querySelector('.bact'), close: () => { B.hidden = true; B.innerHTML = ''; document.body.classList.remove('boarding'); },
    hint: t => { const h = B.querySelector('.bhint'); h.hidden = false; h.querySelector('p').textContent = t; }, onClose: f => { B.querySelector('.bx').onclick = f; } };
}
// ---------- first-time gesture hint: a hand that shows the move (never the answer) for ~2 s ----------
const HAND = '<svg class="hand" viewBox="0 0 48 56" aria-hidden="true"><path d="M14 4c3 0 5 2 5 5v17l2-1V15c0-3 2-5 5-5s5 2 5 5v12l2-1v-6c0-3 2-5 5-5s5 2 5 5v14c0 12-8 21-19 21-7 0-12-3-16-9L1 38c-2-3-1-6 2-7 2-1 5 0 6 2l2 3V9c0-3 1-5 3-5z" fill="#fff" stroke="#2A1708" stroke-width="3" stroke-linejoin="round"/></svg>';
function gesture(ui, kind, a, b, caption, RM) {
  if (!a) return;
  const old = ui.area.querySelector('.ghint'); if (old) old.remove();
  const g = document.createElement('div'); g.className = 'ghint ' + kind + (RM ? ' still' : '');
  g.style.setProperty('--x0', a.x + 'px'); g.style.setProperty('--y0', a.y + 'px');
  g.style.setProperty('--x1', (b || a).x + 'px'); g.style.setProperty('--y1', (b || a).y + 'px');
  g.innerHTML = HAND;
  ui.area.appendChild(g);
  // the words go in the title bar, never on top of the board's own text
  const h2 = ui.B.querySelector('h2'), title = h2.dataset.t || h2.textContent; h2.dataset.t = title; h2.textContent = caption; h2.classList.add('cap');
  const live = ui.B.querySelector('.bsr'); if (live) live.textContent = caption;
  const kill = () => { g.classList.add('out'); setTimeout(() => g.remove(), 250); h2.textContent = title; h2.classList.remove('cap'); };
  const t = setTimeout(kill, 2200);
  ui.area.addEventListener('pointerdown', () => { clearTimeout(t); kill(); }, { once: true });
}
// centre of an element in .barea coordinates
const at = (ui, el, fx = 0.5, fy = 0.5) => { if (!el) return null; const A = ui.area.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - A.left + r.width * fx, y: r.top - A.top + r.height * fy }; };
function setupHint(ui, ctx, key, show) {
  const run = () => requestAnimationFrame(() => requestAnimationFrame(show));
  if (ctx.firstTime && ctx.firstTime('hint.' + key)) run();
  ui.help.onclick = run;
}

// ---------- station juice (DOM): particles, pickaxe, saw blade. Reduced motion → no movement, sounds only ----------
const PICK = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M30 18 8 60" stroke="#8E5A2C" stroke-width="7" stroke-linecap="round"/><path d="M6 16C18 4 40 2 58 12 44 10 30 12 20 22z" fill="#9AA7B4" stroke="#2A1708" stroke-width="3" stroke-linejoin="round"/></svg>';
const BLADE = '<svg viewBox="0 0 90 30" aria-hidden="true"><path d="M2 8h66v14H6z" fill="#D6E0EA" stroke="#2A1708" stroke-width="3" stroke-linejoin="round"/><path d="M6 22l4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5" fill="none" stroke="#2A1708" stroke-width="2"/><rect x="66" y="3" width="22" height="24" rx="6" fill="#C8693F" stroke="#2A1708" stroke-width="3"/></svg>';
function sprinkle(host, x, y, n, cls, RM, spread = 1) {
  if (RM) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.className = 'bp ' + cls; p.setAttribute('aria-hidden', 'true');
    const a = Math.PI + Math.random() * Math.PI * spread, v = 30 + Math.random() * 50;
    p.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * v}px;--dy:${Math.sin(a) * v * 0.9 - 10}px;--r:${(Math.random() - 0.5) * 400}deg;animation-delay:${Math.random() * 60}ms`;
    host.appendChild(p); setTimeout(() => p.remove(), 900);
  }
}

// common try/hint/demonstrate flow
function flow(api, q, ctx, ui, showDemo) {
  let tries = 0, done = false;
  ui.onClose(() => { if (done) return; done = true; ui.close(); api.complete({ ok: false, cancelled: true, tries, q }); });
  if (ctx.young) ctx.say(q.say);
  return ok => {
    if (done) return false;
    tries++;
    if (ok) {
      done = true; ctx.sfx(ui.key + '.ok'); api.answer(q, true, tries); ctx.QE.record(q, true, tries); ctx.answered && ctx.answered(tries === 1);
      setTimeout(() => { ui.close(); api.complete({ ok: tries === 1, tries, q }); }, ctx.RM ? 250 : (ui.hold || 900));
      return true;
    }
    ctx.sfx('wrong.soft'); api.answer(q, false, tries);
    if (tries === 1) { api.hint(q); ui.hint(q.hint); ctx.sfx('hint'); ctx.cheer('point'); }
    else { ui.hint('شوف معي كيف — ' + showDemo() + ' — وبيرجع لك سؤال مثله بعدين.'); }
    return false;
  };
}
const btn = (label, cls = '') => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; return b; };

// =====================================================================================
// Mine Breaker — drag (or tap two corners) to select a block of rocks; «اكسر» checks it
// =====================================================================================
export const MineBreaker = {
  id: 'mine', supply: 'iron',
  onStart(ctx, api) {
    const q = ctx.next('math.mine.array'), r = q.params.r, c = q.params.c, inv = q.mode === 'inverse', p = r * c;
    if (TEST) window.__boardQ = { q, r, c, inv };
    const R = Math.min(10, Math.max(r + 2, 4)), C = Math.min(10, Math.max(c + 2, 6));
    const ui = openBoard({ title: 'منجم صقّور', icon: ctx.icon('iron'), q, say: ctx.say }); ui.key = 'mine';
    ui.area.innerHTML = `<div class="wall" style="--cols:${C}" role="grid" aria-label="جدار المنجم ${ar(R)} صفوف × ${ar(C)}"></div><p class="sel" aria-live="polite">اسحب من صخرة لصخرة</p>`;
    const wall = ui.area.querySelector('.wall'), selL = ui.area.querySelector('.sel');
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const d = document.createElement('div'); d.className = 'rock'; d.dataset.i = i; d.dataset.j = j; d.setAttribute('role', 'gridcell'); wall.appendChild(d); }
    let a = null, b = null, dragging = false;
    const cell = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.classList.contains('rock') ? [+el.dataset.i, +el.dataset.j] : null; };
    const dims = () => a && b ? [Math.abs(a[0] - b[0]) + 1, Math.abs(a[1] - b[1]) + 1] : [0, 0];
    const paint = () => {
      const [h, w] = dims();
      wall.querySelectorAll('.rock').forEach(d => { const i = +d.dataset.i, j = +d.dataset.j; d.classList.toggle('on', !!(a && b && i >= Math.min(a[0], b[0]) && i <= Math.max(a[0], b[0]) && j >= Math.min(a[1], b[1]) && j <= Math.max(a[1], b[1]))); d.classList.toggle('anchor', !!(a && !b && i === a[0] && j === a[1])); });
      selL.textContent = h ? `الصفوف: ${ar(h)}، في كل صف: ${ar(w)}، المجموع: ${ar(h * w)}` : a ? 'الحين اضغط الصخرة الثانية (أو اسحب)' : 'اسحب من صخرة لصخرة';
      go.disabled = !h;
    };
    wall.addEventListener('pointerdown', e => { const k = cell(e); if (!k) return; ctx.sfx('mine.select'); try { wall.setPointerCapture(e.pointerId); } catch (x) {} if (a && !b) { b = k; } else { a = k; b = null; } dragging = true; paint(); });
    wall.addEventListener('pointermove', e => { if (!dragging || !a) return; const k = cell(e); if (k && (k[0] !== a[0] || k[1] !== a[1])) { b = k; paint(); } });
    wall.addEventListener('pointerup', () => { dragging = false; if (a && b) paint(); });
    const go = btn('اكسر!', 'ok'); go.disabled = true; ui.act.appendChild(go);
    // hand drags across a small 2×3 corner — shows the gesture, not the block the question asks for
    setupHint(ui, ctx, 'mine', () => gesture(ui, 'drag', at(ui, wall.children[0]), at(ui, wall.children[Math.min(C, 3) - 1 + C]), 'اسحب على الصخور', ctx.RM));
    const check = flow(api, q, ctx, ui, () => { a = [0, 0]; b = [r - 1, c - 1]; paint(); wall.querySelectorAll('.on').forEach(d => d.classList.add('demo')); return inv ? `${ar(p)} ÷ ${ar(r)} = ${ar(c)}، يعني ${ar(r)} صفوف في كل صف ${ar(c)}` : `${ar(r)} صفوف، في كل صف ${ar(c)}`; });
    go.onclick = () => {
      const [h, w] = dims();
      const ok = inv ? (h === r && h * w === p) : ((h === r && w === c) || (h === c && w === r));
      if (ok) {
        ui.hold = 1250; const sel = [...wall.querySelectorAll('.on')];
        const A = ui.area.getBoundingClientRect(), r0 = sel[0].getBoundingClientRect(), r1 = sel[sel.length - 1].getBoundingClientRect();
        const cx0 = (Math.min(r0.left, r1.left) + Math.max(r0.right, r1.right)) / 2 - A.left, cy0 = (Math.min(r0.top, r1.top) + Math.max(r0.bottom, r1.bottom)) / 2 - A.top;
        const strike = () => {
          ctx.sfx('mine.break'); ctx.buzz && ctx.buzz(18); wall.classList.add('quake'); setTimeout(() => wall.classList.remove('quake'), 360);
          sel.forEach((d, k) => setTimeout(() => d.classList.add('broke'), ctx.RM ? 0 : k * 22));
          sprinkle(ui.area, cx0, cy0, 12, 'chip', ctx.RM, 2); sprinkle(ui.area, cx0, cy0 - 6, 4, 'glint', ctx.RM, 2);
        };
        if (ctx.RM) strike();
        else { const pk = document.createElement('div'); pk.className = 'pick'; pk.innerHTML = PICK; pk.style.left = cx0 + 'px'; pk.style.top = cy0 + 'px'; ui.area.appendChild(pk);
          ctx.sfx('mine.windup'); setTimeout(strike, 330); setTimeout(() => pk.remove(), 900); }
      }
      else wall.classList.add('shake'), setTimeout(() => wall.classList.remove('shake'), 400);
      check(ok);
    };
  }
};

// =====================================================================================
// Balance Scale — add weights (or crates of one size) until the beam is level; «تأكّد» checks
// =====================================================================================
export const BalanceScale = {
  id: 'scale', supply: 'coins',
  onStart(ctx, api) {
    const mul = !['k1', 'p1', 'p2'].includes(ctx.grade);
    const q = ctx.next(mul ? 'math.balance.mul' : 'math.balance.add'), { a, x } = q.params, b = mul ? a * x : a + x;
    if (TEST) window.__boardQ = { q, a, x, b, mul };
    const ui = openBoard({ title: 'ميزان صقّور', icon: ctx.icon('coin'), q, say: ctx.say }); ui.key = 'scale';
    ui.area.innerHTML = `<svg class="scale" viewBox="0 0 320 190" role="img" aria-label="الميزان">
      <rect x="140" y="170" width="40" height="10" rx="4" class="sb"/><path d="M160 170V52" class="sp"/>
      <g class="beam"><path d="M60 52H260" class="bm"/>
        <g class="pan R"><path d="M260 52 244 92M260 52 276 92" class="st"/><ellipse cx="260" cy="94" rx="34" ry="9" class="pn"/><g class="load"></g></g>
        <g class="pan L"><path d="M60 52 44 92M60 52 76 92" class="st"/><ellipse cx="60" cy="94" rx="34" ry="9" class="pn"/><g class="load"></g></g>
        <circle cx="160" cy="52" r="7" class="pv"/></g>
      <g class="spark" aria-hidden="true">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<g transform="rotate(${a} 160 52)"><path d="M160 26l3.5 7-3.5 7-3.5-7z"/></g>`).join('')}</g></svg>
      <div class="pans"><span class="pl">اليسرى: <b class="lv"></b></span><span class="pr">اليمنى: <b>${ar(b)}</b></span></div>
      <div class="tray"></div>`;
    const svg = ui.area.querySelector('.scale'), beam = svg.querySelector('.beam'), lv = ui.area.querySelector('.lv'), tray = ui.area.querySelector('.tray');
    const placed = [];   // weights the child added
    const left = () => mul ? placed.length * a : a + placed.reduce((s, v) => s + v, 0);
    const draw = () => {
      const L = left(), d = Math.max(-1, Math.min(1, (L - b) / Math.max(4, b * 0.4)));
      beam.style.transform = `rotate(${-d * 14}deg)`;   // the heavier side goes down
      beam.style.transformOrigin = '160px 52px';
      if (L === b && !svg.classList.contains('level') && placed.length) { ctx.sfx('scale.level'); ctx.buzz && ctx.buzz(12); svg.classList.remove('shine'); void svg.getBBox(); svg.classList.add('shine'); }
      svg.classList.toggle('level', L === b);
      svg.classList.remove('bob'); void svg.getBBox(); if (placed.length) svg.classList.add('bob');
      const blocks = (mul ? placed.map(() => a) : [a, ...placed]);
      svg.querySelector('.L .load').innerHTML = blocks.map((v, i) => `<g transform="translate(${30 + (i % 3) * 21} ${72 - Math.floor(i / 3) * 18})"><rect width="20" height="17" rx="4" class="${mul || i ? 'w' : 'w base'}"/><text x="10" y="13">${ar(v)}</text></g>`).join('');
      svg.querySelector('.R .load').innerHTML = `<g transform="translate(236 64)"><rect width="48" height="26" rx="6" class="w goal"/><text x="24" y="19" class="big">${ar(b)}</text></g>`;
      lv.textContent = mul ? `${ar(placed.length)} × ${ar(a)} = ${ar(L)}` : `${ar(a)}${placed.length ? ' + ' + placed.map(ar).join(' + ') : ''} = ${ar(L)}`;
      tray.querySelectorAll('[data-rm]').forEach(e => e.remove());
      if (!mul) placed.forEach((v, i) => { const t = document.createElement('button'); t.className = 'btn chip rm'; t.dataset.rm = i; t.textContent = '− ' + ar(v); t.setAttribute('aria-label', 'شيل وزن ' + ar(v)); t.onclick = () => { placed.splice(i, 1); draw(); ctx.sfx('scale.clack'); }; tray.appendChild(t); });
    };
    if (mul) {
      const add = btn('+ صندوق (' + ar(a) + ')'), sub = btn('− صندوق');
      add.onclick = () => { if (placed.length < 15) placed.push(a); draw(); ctx.sfx('scale.clack'); };
      sub.onclick = () => { placed.pop(); draw(); ctx.sfx('scale.clack'); };
      tray.append(add, sub);
    } else for (const v of (b > 20 ? [1, 2, 5, 10] : [1, 2, 5])) { const t = btn('+ ' + ar(v), 'chip'); t.onclick = () => { if (placed.length < 12) placed.push(v); draw(); ctx.sfx('scale.clack'); }; tray.appendChild(t); }
    const go = btn('تأكّد', 'ok'); ui.act.appendChild(go);
    const check = flow(api, q, ctx, ui, () => { placed.length = 0; if (mul) for (let i = 0; i < x; i++) placed.push(a); else placed.push(x); draw(); return mul ? `${ar(x)} صناديق × ${ar(a)} = ${ar(b)}` : `${ar(a)} + ${ar(x)} = ${ar(b)}`; });
    go.onclick = () => { const ok = left() === b; if (ok) { ui.hold = 1050; svg.classList.remove('shine'); void svg.getBBox(); svg.classList.add('shine'); } check(ok); };
    draw();
    // hand taps a weight, then travels to the left pan
    setupHint(ui, ctx, 'scale', () => { const r = svg.getBoundingClientRect(), A = ui.area.getBoundingClientRect(); gesture(ui, 'tap', at(ui, tray.querySelector('button')), { x: r.left - A.left + r.width * 60 / 320, y: r.top - A.top + r.height * 96 / 190 }, 'حط وزن على الكفة', ctx.RM); });
  }
};

// =====================================================================================
// Blueprint Saw — a worked solution on planks; saw the first wrong plank, or «كلها صح»
// =====================================================================================
const NUM = { two: 2, three: 3, four: 4, five: 5 };
export const BlueprintSaw = {
  id: 'saw', supply: 'wood',
  onStart(ctx, api) {
    const young = ['k1', 'p1', 'p2'].includes(ctx.grade);
    const en = !young && (ctx.flip() % 2 === 1);
    const q = ctx.next(en ? 'en.saw.plural' : 'math.saw.steps');
    const ui = openBoard({ title: 'منشرة صقّور', icon: ctx.icon('wood'), q, say: ctx.say }); ui.key = 'saw';
    const wrong = Math.random() < 0.7;
    let planks, bad = -1, fix = '';
    if (!en) {
      const { r, c } = q.params; let v = c; planks = [`الصف الأول: ${ar(c)}`];
      bad = wrong ? 1 + Math.floor(Math.random() * (r - 1)) : -1;
      for (let i = 1; i < r; i++) {
        const right = v + c; let shown = right;
        if (i === bad) { shown = right + pick([1, -1, c > 2 ? c - 1 : 2].filter(d => right + d > 0 && d !== 0)); fix = `${ar(v)} + ${ar(c)} = ${ar(right)}`; }
        planks.push(`${ar(v)} + ${ar(c)} = ${ar(shown)}`); v = shown;
      }
      planks.push(`إذن ${ar(r)} × ${ar(c)} = ${ar(v)}`);
    } else {
      const { w, rule, other, n, frame } = q.params, pl = w + rule;
      const shown = wrong ? pick([w + other, w]) : pl;
      const words = [['I', 'have', n, shown + '.'], ['There', 'are', n, shown, 'here.'], ['We', 'see', n, shown + '.']][frame];
      planks = words; bad = wrong ? words.findIndex(t => t.replace('.', '') === shown) : -1; fix = pl;
      void NUM;
    }
    if (TEST) window.__boardQ = { q, bad, en };
    ui.area.innerHTML = `<div class="planks ${en ? 'en' : ''}" ${en ? 'dir="ltr"' : ''}></div>`;
    const box = ui.area.querySelector('.planks');
    planks.forEach((t, i) => { const p = document.createElement('button'); p.className = 'plank'; p.textContent = t; p.dir = en ? 'ltr' : 'rtl'; p.dataset.i = i; box.appendChild(p); });
    const allOk = btn('كلها صح ✓'); ui.act.appendChild(allOk);
    const check = flow(api, q, ctx, ui, () => {
      if (bad < 0) { allOk.classList.add('show'); return 'ما فيه غلط، كل الخطوات صح'; }
      box.children[bad].classList.add('show'); return en ? `الكلمة الصح «${fix}»` : `الصح: ${fix}`;
    });
    const choose = i => {
      const ok = i === bad;
      if (i >= 0) {
        const p = box.children[i];
        if (!ok) { p.classList.add('nudge'); setTimeout(() => p.classList.remove('nudge'), 400); }
        else {
          ui.hold = 1300; ctx.sfx('saw.cut'); ctx.sfx('saw.slide');
          const A = ui.area.getBoundingClientRect(), r = p.getBoundingClientRect();
          const finish = () => { p.classList.add('cut'); p.textContent = fix; ctx.sfx('saw.chime'); ctx.buzz && ctx.buzz(14); sprinkle(ui.area, r.left - A.left + r.width / 2, r.top - A.top + r.height * 0.8, 6, 'dust', ctx.RM, 1); };
          if (ctx.RM) finish();
          else {
            const bl = document.createElement('div'); bl.className = 'blade'; bl.innerHTML = BLADE; bl.style.left = (r.left - A.left) + 'px'; bl.style.top = (r.top - A.top + r.height / 2) + 'px'; bl.style.setProperty('--w', Math.max(40, r.width - 70) + 'px'); ui.area.appendChild(bl);
            const dust = setInterval(() => { const b = bl.getBoundingClientRect(); sprinkle(ui.area, b.left - A.left + 10, r.bottom - A.top - 4, 3, 'dust', ctx.RM, 1); }, 90);
            setTimeout(() => { clearInterval(dust); bl.remove(); finish(); }, 560);
          }
        }
      }
      check(ok);
    };
    box.querySelectorAll('.plank').forEach(p => p.onclick = () => choose(+p.dataset.i));
    allOk.onclick = () => choose(-1);
    // hand saws back and forth over the first plank (any plank could be the wrong one)
    setupHint(ui, ctx, 'saw', () => { const p0 = box.children[0]; gesture(ui, 'saw', at(ui, p0, 0.3, 0.55), at(ui, p0, 0.7, 0.55), 'انشر الخطوة الغلط', ctx.RM); });
  }
};
export const BOARD_GAMES = { mine: MineBreaker, scale: BalanceScale, saw: BlueprintSaw };
