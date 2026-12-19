// درس ومرح — ديرتي: طبقة المدينة (الأرض الواسعة فقط، ?classic=1 ما يتغيّر).
// أراضي ومباني بثلاث مستويات · إنتاج سريع بدون مؤقتات مملة · نقاط رياضيات/إنجليزي من المحفظة المشتركة ·
// بوابة صقّور لما تنقص النقاط (روح الجزيرة أو تحدي سريع هنا) · طلبات أهل الديرة · ناس تمشي وحيوانات · نهار/غروب/ليل.
import { ITEMS, VALUE, BUILDINGS, TIER_NAMES, tierSpeed, tierBonus, cityLevel, LEVEL_XP, price, materials, expandMaterials, ROSTER } from './data/diratiCatalog.js?v=2';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = id => document.getElementById(id);
const GEN = { math: 'math.mul.arrays', english: 'en.plural.s_es' };
const SUBJ_NAME = { math: 'رياضيات', english: 'إنجليزي' };
const SUBJ_IC = { math: '🔢', english: '🔤' };
const ISLAND_NAME = { math: 'مملكة الأرقام', english: 'جزيرة الكلمات' };
const TOD = ['auto', 'day', 'sunset', 'night'], TOD_NAME = { auto: 'حسب الوقت', day: 'نهار', sunset: 'غروب', night: 'ليل' }, TOD_IC = { auto: '🕰️', day: '☀️', sunset: '🌇', night: '🌙' };

// ---------- رسم البكسل: أهل الديرة والحيوانات (art/pix/*.png من tools/artkit/pix.py) ----------
const PIX = { people: null, animals: null, meta: null };
(() => { const load = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  fetch('art/pix/pix.json?v=1').then(r => r.json()).then(m => Promise.all([load('art/pix/people.png?v=1'), load('art/pix/animals.png?v=1')]).then(([a, b]) => { PIX.meta = m; PIX.people = a; PIX.animals = b; })).catch(() => {}); })();
const PS = 1.9;                       // world units per pixel
const pixShadow = (c, rx) => { c.fillStyle = 'rgba(40,26,12,.28)'; c.beginPath(); c.ellipse(0, 0, rx, rx * 0.32, 0, 0, 7); c.fill(); };
function drawPerson(c, id, col, s = PS) {
  if (!PIX.people) return; const p = PIX.meta.people.find(x => x.id === id); if (!p) return;
  c.save(); pixShadow(c, 9 * s); c.imageSmoothingEnabled = false; c.drawImage(PIX.people, col * 32, p.row * 48, 32, 48, -16 * s, -46 * s, 32 * s, 48 * s); c.restore();
}
function drawAnimal(c, kind, f, s = PS) {
  if (!PIX.animals) return; const a = PIX.meta.animals[kind]; if (!a) return;
  c.save(); pixShadow(c, a.w * 0.34 * s); c.imageSmoothingEnabled = false; c.drawImage(PIX.animals, f * a.w, a.y, a.w, a.h, -a.w / 2 * s, -(a.h - 2) * s, a.w * s, a.h * s); c.restore();
}
const pixReady = () => PIX.people ? 1 : 0;

export function initCity(api) {
  const { S, L, ISOP, A, IA, BX, ar, RM } = api;
  const W = () => window.dmWallet;
  // ---------- state ----------
  const LOTS = L.lots.concat([{ id: 'square', g: L.square, big: true, special: 'square' }]);
  const LOT = Object.fromEntries(LOTS.map(l => [l.id, l]));
  const C = S.city || (S.city = { lots: {}, open: LOTS.filter(l => !l.locked).map(l => l.id), orders: [], seq: 1, tod: 'auto', starDay: '' });
  for (const l of LOTS) if (!C.lots[l.id]) C.lots[l.id] = { b: null, t: 0, job: null, stock: 0, last: Date.now() };
  C.orders = C.orders.map(o => o && ROSTER.some(r => r.id === o.who) && !(api.reserved || []).includes(o.who) ? o : null);   // orders from the old roster go
  for (const k of ['dates', 'stone', 'water', 'cotton', 'milk', 'wool']) S.inv[k] = S.inv[k] || 0;
  const level = () => cityLevel(S.xp || 0);
  const lotType = l => l.special || (l.big ? 'big' : 'std');
  const built = () => LOTS.filter(l => C.lots[l.id].b).map(l => ({ l, st: C.lots[l.id], b: BUILDINGS[C.lots[l.id].b] }));
  const has = k => built().some(x => x.st.b === k);
  const tierOf = k => Math.max(0, ...built().filter(x => x.st.b === k).map(x => x.st.t));
  const slots = () => 3 + (tierOf('bus_stop') >= 3 ? 2 : tierOf('bus_stop') >= 1 ? 1 : 0);
  const P = l => ISOP(l.g[0], l.g[1]);
  const SC = k => { const b = BUILDINGS[k]; return !b || b.cat === 'farm' || k === 'square' || k === 'mill' ? 1 : 1.4; };   // shops read bigger than their footprint
  const fmtItems = o => Object.entries(o).map(([k, n]) => `${ITEMS[k] ? ITEMS[k].ic : ''}${ar(n)}`).join(' ');
  const haveAll = o => Object.entries(o).every(([k, n]) => (S.inv[k] || 0) >= n);
  const take = o => { for (const [k, n] of Object.entries(o)) S.inv[k] -= n; };
  const give = o => { for (const [k, n] of Object.entries(o)) S.inv[k] = (S.inv[k] || 0) + n; };

  // ---------- money: points from the shared wallet, coins and materials from the village ----------
  function costFor(kind, key, tier, lot) {
    const lvl = level(), streak = (S.streak && S.streak.n) || 0;
    if (kind === 'expand') { const p = price({ level: lvl, kind: 'expand', subj: 'blend', count: C.open.length - 6 > 0 ? C.open.length - 6 : 0, streak }); return { pts: p.pts, coins: p.coins, mats: expandMaterials(lot.big) }; }
    const b = BUILDINGS[key], count = built().filter(x => x.b.cat === b.cat && !(kind === 'upgrade' && x.l.id === lot.id)).length;
    const p = price({ level: lvl, tier, count, subj: b.subj, kind, streak });
    return { pts: p.pts, coins: p.coins, mats: materials(key, tier) };
  }
  function costHtml(c) {
    const W0 = W().get(), chip = (ok, html) => `<span class="cc ${ok ? 'ok' : 'no'}">${html}</span>`;
    const pts = ['math', 'english'].filter(k => c.pts[k]).map(k => chip(W0[k] >= c.pts[k], `${SUBJ_IC[k]} ${ar(c.pts[k])} ${SUBJ_NAME[k]}`));
    const mats = Object.entries(c.mats || {}).map(([k, n]) => chip((S.inv[k] || 0) >= n, `${ITEMS[k].ic} ${ar(S.inv[k] || 0)}/${ar(n)} ${ITEMS[k].n}`));
    return pts.concat([chip(S.coins >= c.coins, `🪙 ${ar(c.coins)}`)], mats).join('');
  }
  // pay or explain: points short → Saqqour's gate; coins or materials short → where to get them
  function pay(c, target, why) {
    const shortPts = W().short(c.pts);
    if (shortPts.math || shortPts.english) { gate(c.pts, target, why); return false; }
    if (S.coins < c.coins) { api.toast(`تحتاج ${ar(c.coins - S.coins)} عملة زيادة — سلّم طلبات أو جرّب ميزان صقّور`); return false; }
    const miss = Object.entries(c.mats || {}).filter(([k, n]) => (S.inv[k] || 0) < n);
    if (miss.length) { api.toast('ناقصك: ' + miss.map(([k, n]) => `${ITEMS[k].n} ${ar(n - (S.inv[k] || 0))}`).join('، ') + where(miss[0][0])); return false; }
    if (!W().spend(c.pts, why)) { gate(c.pts, target, why); return false; }
    S.coins -= c.coins; take(c.mats || {}); return true;
  }
  const where = k => ({ wood: ' (المنشرة)', iron: ' (المنجم)', stone: ' (المنجم)', lumber: ' (المنجرة)', wheat: ' (الحقل)' }[k] || '');

  // ---------- the sheet: one card for every city panel ----------
  let sheet = null;
  function openSheet(html, bind, cls = '') {
    closeSheet(); api.beforeSheet && api.beforeSheet();
    sheet = document.createElement('section'); sheet.id = 'city'; sheet.className = 'csheet ' + cls; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true');
    sheet.innerHTML = `<button class="cx" aria-label="إغلاق"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>` + html;
    $('app').appendChild(sheet); sheet.querySelector('.cx').onclick = closeSheet;
    bind && bind(sheet); const f = sheet.querySelector('.btn:not(:disabled), button:not(.cx)'); f && f.focus({ preventScroll: true });
    document.body.classList.add('city-open');
  }
  function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } document.body.classList.remove('city-open'); api.refresh(); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) closeSheet(); });
  const on = (el, sel, fn) => el.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b.dataset, b));

  // ---------- lots ----------
  function lotSheet(id, hiKey) {
    const l = LOT[id], st = C.lots[id];
    if (st.b) return buildingSheet(id);
    if (!C.open.includes(id)) {
      const c = costFor('expand', null, 1, l);
      return openSheet(`<h2>🪧 أرض للبيع</h2><p class="sub">${l.big ? 'أرض كبيرة للمزارع' : 'أرض لمحل أو ورشة'} — تكبّر ديرتك</p>
        <div class="cost">${costHtml(c)}</div><p class="note">التوسعة تحتاج نقاط رياضيات وإنجليزي مع بعض</p>
        <button class="btn ok big" id="cBuy">اشترِ الأرض</button>`, s => s.querySelector('#cBuy').onclick = () => {
          if (!pay(c, id + ':expand', 'توسعة')) return;
          C.open.push(id); api.sfx('upgrade'); celebrate(l); api.toast('صارت الأرض لك! اختر وش تبني عليها'); api.save(); lotSheet(id);
        });
    }
    const type = lotType(l), lvl = level();
    const list = Object.entries(BUILDINGS).filter(([k, b]) => b.lot === type);
    const card = ([k, b]) => {
      const c = costFor('build', k, 1, l), lock = b.lvl > lvl;
      return `<div class="bc ${k === hiKey ? 'hi' : ''} ${lock ? 'lock' : ''}" data-k="${k}"><div class="bh"><b>${esc(b.n)}</b><span class="tag ${b.subj}">${b.subj === 'blend' ? '🔢+🔤' : SUBJ_IC[b.subj] + ' ' + SUBJ_NAME[b.subj]}</span></div>
        <small>${esc(b.desc)}</small>${lock ? `<p class="note">تنفتح في مستوى المدينة ${ar(b.lvl)}</p>` : `<div class="cost">${costHtml(c)}</div><button class="btn ok" data-b="${k}">ابنِ</button>`}</div>`;
    };
    openSheet(`<h2>🏗️ وش تبني هنا؟</h2><p class="sub">مستوى المدينة ${ar(lvl)} · ${SUBJ_IC.math} ${ar(W().get().math)} · ${SUBJ_IC.english} ${ar(W().get().english)}</p><div class="grid">${list.map(card).join('')}</div>`,
      s => { on(s, '[data-b]', d => build(id, d.b)); const h = s.querySelector('.bc.hi'); h && h.scrollIntoView({ block: 'nearest' }); });
  }
  function build(id, key) {
    const l = LOT[id], st = C.lots[id], c = costFor('build', key, 1, l);
    if (!pay(c, id + ':' + key, BUILDINGS[key].n)) return;
    Object.assign(st, { b: key, t: 1, job: null, stock: 0, last: Date.now() });
    W().clearReturn(); api.sfx('upgrade'); celebrate(l); S.xp += 5;
    api.toast(`بنيت ${BUILDINGS[key].n}! اضغط عليه عشان تشغّله`); closeSheet(); api.save(); refreshOrders();
  }
  function upgradeB(id) {
    const l = LOT[id], st = C.lots[id]; if (st.t >= 3) return;
    const c = costFor('upgrade', st.b, st.t + 1, l);
    if (!pay(c, id + ':' + st.b, 'تطوير ' + BUILDINGS[st.b].n)) return;
    st.t++; W().clearReturn(); api.sfx('upgrade'); celebrate(l); S.xp += 5;
    api.toast(`${BUILDINGS[st.b].n} صار ${TIER_NAMES[st.t]}!`); api.save(); buildingSheet(id);
  }
  function celebrate(l) {
    const p = P(l); api.squash('lot:' + l.id); sq['lot:' + l.id] = performance.now();
    api.cheer('cheer'); api.buzz([20, 40, 20]); api.saqCircle(p.x, p.y - 60, 3200);
    for (let k = 0; k < 6; k++) setTimeout(() => api.puff(p.x + (Math.random() - 0.5) * 120, p.y + (Math.random() - 0.5) * 40), k * 90);
    api.burst('spark', p.x, p.y - 80, 10, { v: 160, up: 110, life: 1100 });
  }

  // ---------- production ----------
  function passiveTick(st, now) {
    const b = BUILDINGS[st.b]; if (!b || !b.passive) return;
    const every = b.passive.s * 1000 * tierSpeed(st.t), cap = b.passive.cap * st.t;
    if (st.stock >= cap) { st.last = now; return; }
    const n = Math.floor((now - st.last) / every); if (n > 0) { st.stock = Math.min(cap, st.stock + n); st.last += n * every; }
  }
  function ready(st) { return st.job && Date.now() >= st.job.end; }
  function start(id, ri) {
    const st = C.lots[id], b = BUILDINGS[st.b], r = b.recipes[ri];
    if (st.job) return api.toast('الورشة شغّالة — انتظر تخلص');
    if (!haveAll(r.in)) { const k = Object.keys(r.in).find(k => (S.inv[k] || 0) < r.in[k]); return api.toast(`ناقصك ${ITEMS[k].n}${where(k)}`); }
    take(r.in); const out = { ...r.out }; if (tierBonus(st.t)) { const k0 = Object.keys(out)[0]; out[k0] += 1; }
    st.job = { ri, end: Date.now() + r.s * 1000 * tierSpeed(st.t), dur: r.s * 1000 * tierSpeed(st.t), out };
    api.sfx('tap.pop'); api.squash('lot:' + id); sq['lot:' + id] = performance.now(); api.save(); buildingSheet(id);
  }
  function collect(id, quiet) {
    const st = C.lots[id], b = BUILDINGS[st.b], p = P(LOT[id]); let got = null;
    if (b.passive && st.stock > 0) { const k = st.stock; got = {}; for (const [it, n] of Object.entries(b.passive.out)) got[it] = n * k; st.stock = 0; st.last = Date.now(); }
    else if (ready(st)) { got = st.job.out; st.job = null; }
    if (!got) return false;
    give(got); S.xp += 2; sq['lot:' + id] = performance.now(); api.squash('lot:' + id); api.buzz(8); api.sfx('harvest');
    Object.entries(got).forEach(([k, n], i) => setTimeout(() => api.pop(p.x + i * 36 - 18, p.y - 110, '+' + ar(n) + ' ' + ITEMS[k].ic, null), i * 160));
    api.burst('leaf', p.x, p.y - 60, 5, { v: 90, up: 70, c: '#F2C14E', life: 800 });
    api.save(); refreshOrders(); if (!quiet && sheet && sheet.dataset.lot === id) buildingSheet(id); return true;
  }
  function instant(id) {
    const st = C.lots[id], b = BUILDINGS[st.b]; if (!st.job || ready(st)) return;
    const s = b.subj === 'english' ? 'english' : 'math', c = { [s]: 1 };
    if (!W().spend(c, 'فوري')) return gate(c, id + ':' + st.b, 'إنهاء فوري');
    st.job.end = Date.now(); collect(id);
  }
  function sell(k, n) {
    if ((S.inv[k] || 0) < n) return; S.inv[k] -= n; const coins = VALUE[k] * n * (1 + 0.1 * (tierOf('grocery') - 1));
    S.coins += Math.round(coins); api.bump('stCoins'); api.sfx('reward.coin'); api.save(); api.refresh();
  }
  function buildingSheet(id) {
    const l = LOT[id], st = C.lots[id], b = BUILDINGS[st.b]; passiveTick(st, Date.now());
    let body = '';
    if (b.passive) { const cap = b.passive.cap * st.t;
      body += `<div class="prod"><b>المخزون: ${fmtItems(Object.fromEntries(Object.entries(b.passive.out).map(([k, n]) => [k, n * st.stock])))}</b> <small>(يتجمّع لحاله، حدّه ${ar(cap)} دفعات)</small>
        <button class="btn ok" id="cCol" ${st.stock ? '' : 'disabled'}>اجمع</button></div>`; }
    if (b.recipes) {
      if (st.job) { const left = Math.max(0, st.job.end - Date.now());
        body += `<div class="prod job"><b>${ready(st) ? 'جاهز!' : 'يشتغل…'} ${fmtItems(st.job.out)}</b>${ready(st) ? '<button class="btn ok" id="cCol">اجمع</button>' : `<small>باقي ${ar(Math.ceil(left / 1000))} ثانية</small><button class="btn" id="cNow">⚡ فوري (${SUBJ_IC[b.subj === 'english' ? 'english' : 'math']} ١)</button>`}</div>`; }
      body += `<div class="recipes">${b.recipes.map((r, i) => `<div class="rc"><span>${fmtItems(r.in)} ← ${fmtItems(r.out)}${tierBonus(st.t) ? ' +١' : ''}</span><small>${ar(Math.round(r.s * tierSpeed(st.t)))} ث</small>
        <button class="btn ok" data-r="${i}" ${st.job || !haveAll(r.in) ? 'disabled' : ''}>اصنع</button></div>`).join('')}</div>`;
    }
    if (b.shop) {
      const goods = Object.keys(ITEMS).filter(k => (S.inv[k] || 0) > 0 && !['wheat', 'egg'].includes(k) || (S.inv[k] || 0) > 6);
      body += goods.length ? `<div class="recipes">${goods.map(k => `<div class="rc"><span>${ITEMS[k].ic} ${ITEMS[k].n} ×${ar(S.inv[k])}</span><small>🪙 ${ar(VALUE[k])}</small><button class="btn" data-s="${k}">بيع ١</button></div>`).join('')}</div>` : '<p class="note">ما عندك شي زايد تبيعه الحين</p>';
    }
    if (b.perk) body += `<p class="note">${b.perk === 'slot' ? `طلبات أهل الديرة: ${ar(slots())} بدل ٣` : b.perk === 'xp' ? `+${ar(st.t * 10)}٪ خبرة من كل طلب` : 'نجمة هدية كل يوم تفتح ديرتك'}</p>`;
    let up = '';
    if (st.t < 3) { const c = costFor('upgrade', st.b, st.t + 1, l);
      up = `<div class="up"><b>طوّره إلى «${TIER_NAMES[st.t + 1]}»</b> <small>أسرع ${st.t + 1 >= 3 ? '+ منتج زيادة' : ''}</small><div class="cost">${costHtml(c)}</div><button class="btn ok" id="cUp">طوّر</button></div>`; }
    openSheet(`<h2>${esc(b.n)} <small>(${TIER_NAMES[st.t]})</small></h2><p class="sub">${esc(b.desc)}</p>${body}${up}`, s => {
      s.dataset.lot = id;
      const col = s.querySelector('#cCol'); if (col) col.onclick = () => collect(id);
      const now = s.querySelector('#cNow'); if (now) now.onclick = () => instant(id);
      const u = s.querySelector('#cUp'); if (u) u.onclick = () => upgradeB(id);
      on(s, '[data-r]', d => start(id, +d.r)); on(s, '[data-s]', d => { sell(d.s, 1); buildingSheet(id); });
    });
  }

  // ---------- Saqqour's gate: not enough points ----------
  let pendingTarget = null;
  function gate(need, target, why) {
    pendingTarget = target;
    const w = W().get(), short = W().short(need), subs = ['math', 'english'].filter(k => short[k]);
    const line = subs.map(k => `<span class="cc no">${SUBJ_IC[k]} ناقصك ${ar(short[k])} ${SUBJ_NAME[k]}</span>`).join('');
    openSheet(`<div class="saq"><img src="/world/a/saqqor_point-s.webp" alt=""><div><h2>تحتاج نقاط أكثر!</h2><p class="sub">${esc(why || '')}: عندك ${SUBJ_IC.math} ${ar(w.math)} و${SUBJ_IC.english} ${ar(w.english)}</p></div></div>
      <div class="cost">${line}</div>
      <p class="note">النقاط تنجمع من أسئلة الجزر بس — روح العب وارجع</p>
      <div class="gates">${subs.map(k => `<a class="btn ok big isl ${k}" href="${W().islandUrl(k, target, need)}" data-go="${k}">روح ${ISLAND_NAME[k]} ${SUBJ_IC[k]}</a>`).join('')}</div>
      <p class="note">كل إجابة صح في الجزيرة = نقطة. لما تجمع اللي تحتاجه، اضغط «ارجع لديرتي» وبتلقى المبنى ينتظرك</p>`, s => {
        on(s, '[data-go]', () => { W().setReturn(target, need); api.save(); });
      }, 'gate');
    api.cheer('point');
  }
  function reopen(target) {
    const [id, k] = String(target || '').split(':'); if (!LOT[id]) return;
    const p = P(LOT[id]); api.focus(p.x, p.y - 40); hiLot = { id, until: performance.now() + 9000 };
    if (k === 'expand' || !C.lots[id].b) lotSheet(id, k); else buildingSheet(id);
  }

  // ---------- points from answers in ديرتي ----------
  function award(gen) {
    const s = String(gen || '').startsWith('en.') ? 'english' : 'math';
    W().add(s, 1, 'dirati'); const sp = api.saqPos();
    api.pop(sp.x, sp.y - 70, '+١ ' + SUBJ_NAME[s], null);
  }

  // ---------- أهل الديرة: orders ----------
  function available() {
    const set = new Set(['wheat', 'egg', 'iron', 'wood', 'stone']);
    for (const x of built()) { if (x.b.passive) Object.keys(x.b.passive.out).forEach(k => set.add(k)); if (x.b.recipes) x.b.recipes.forEach(r => Object.keys(r.out).forEach(k => set.add(k))); }
    return [...set];
  }
  function newOrder(exclude = []) {
    const busy = new Set(C.orders.filter(Boolean).map(o => o.who).concat(exclude, [...(api.reserved || [])]));
    const free = ROSTER.filter(r => !busy.has(r.id)), who = free[(C.seq * 7) % free.length] || ROSTER[C.seq % ROSTER.length];
    const av = available(), pool = who.likes.filter(k => av.includes(k)).concat(av.filter(k => !who.likes.includes(k)).slice(0, 2));
    const n = 1 + (C.seq % 3 === 0 ? 2 : C.seq % 2), need = {};
    for (let i = 0; i < n && pool.length; i++) { const k = pool.splice((C.seq + i * 3) % pool.length, 1)[0]; need[k] = ITEMS[k].raw ? 2 + ((C.seq + i) % 3) : 1 + ((C.seq + i) % 2); }
    const val = Object.entries(need).reduce((s, [k, q]) => s + VALUE[k] * q, 0);
    C.seq++;
    return { who: who.id, need, coins: Math.round(val * 1.3) + 4, xp: 4 + 2 * Object.keys(need).length, bonus: C.seq % 3 === 0 ? who.subj : null, swap: 1 };
  }
  function refreshOrders() {
    while (C.orders.length < slots()) C.orders.push(newOrder());
    C.orders = C.orders.slice(0, slots());
    C.orders = C.orders.map(o => o || newOrder());
  }
  function ordersSheet(focusWho) {
    refreshOrders();
    const card = (o, i) => { const r = ROSTER.find(x => x.id === o.who), ok = haveAll(o.need);
      return `<div class="oc ${o.who === focusWho ? 'hi' : ''}"><div class="who"><span class="av" style="background:${r.c}"></span><b>${esc(r.n)}</b><small>${esc(r.role)}</small></div>
        <div class="need">${Object.entries(o.need).map(([k, n]) => `<span class="cc ${(S.inv[k] || 0) >= n ? 'ok' : 'no'}">${ITEMS[k].ic} ${ar(Math.min(S.inv[k] || 0, n))}/${ar(n)} ${ITEMS[k].n}</span>`).join('')}</div>
        <div class="rew">🪙 ${ar(o.coins)} · ⭐ ${ar(o.xp)} خبرة${o.bonus ? ` · ${SUBJ_IC[o.bonus]} +١ هدية` : ''}</div>
        <div class="row"><button class="btn ok" data-d="${i}" ${ok ? '' : 'disabled'}>سلّم</button>${o.swap ? `<button class="btn" data-w="${i}">بدّل الطلب</button>` : ''}</div></div>`; };
    openSheet(`<h2>📋 طلبات أهل الديرة</h2><p class="sub">جهّز اللي يبونه من مبانيك وسلّمه</p><div class="grid">${C.orders.map(card).join('')}</div>`,
      s => { on(s, '[data-d]', d => deliver(+d.d)); on(s, '[data-w]', d => { const o = C.orders[+d.w]; C.orders[+d.w] = { ...newOrder([o.who]), swap: 0 }; api.save(); ordersSheet(); }); const h = s.querySelector('.oc.hi'); h && h.scrollIntoView({ block: 'nearest' }); });
  }
  async function deliver(i) {
    const o = C.orders[i]; if (!o || !haveAll(o.need)) return;
    const r = ROSTER.find(x => x.id === o.who); closeSheet();
    const wk = walkers.find(w => w.r.id === o.who), at = wk ? wk.p : api.saqPos();
    take(o.need); const xp = Math.round(o.xp * (1 + 0.1 * tierOf('clinic')));
    S.xp += xp; S.coins += o.coins; api.bump('stCoins');
    if (o.bonus) W().add(o.bonus, 1, 'order');
    api.pop(at.x, at.y - 100, '+' + ar(o.coins), 'coin'); if (o.bonus) setTimeout(() => api.pop(at.x, at.y - 130, '+١ ' + SUBJ_NAME[o.bonus], null), 300);
    if (wk) { wk.wave = 1.6; wk.say = 'Thank you!'; }
    api.sfx('reward.coin'); api.cheer('cheer');
    C.orders[i] = null; setTimeout(() => { refreshOrders(); api.save(); api.refresh(); }, RM ? 200 : 1500);
    api.save(); api.refresh();
  }

  // ---------- life: walkers on the sidewalks, animals, Saqqour ----------
  const routes = L.walks.concat(L.paths).filter(p => p.length >= 2).map(p => { const segs = []; let len = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); segs.push({ a: p[i - 1], b: p[i], d, s0: len }); len += d; } return { segs, len }; }).filter(r => r.len > 6);
  const along = (rt, u) => { const s = rt.segs.find(s => u <= s.s0 + s.d) || rt.segs[rt.segs.length - 1], k = Math.max(0, Math.min(1, (u - s.s0) / s.d)); return [s.a[0] + (s.b[0] - s.a[0]) * k, s.a[1] + (s.b[1] - s.a[1]) * k]; };
  const walkers = ROSTER.map((r, i) => { const rt = routes[(i * 5 + 1) % routes.length]; return { r, rt, u: (i * 7.3) % rt.len, dir: i % 2 ? -1 : 1, v: 0.75 + (i % 5) * 0.1, wait: 0, wave: 0, say: null, flip: false, front: true, p: ISOP(...along(rt, (i * 7.3) % rt.len)) }; });
  const reserved = new Set(api.reserved || []);          // the three who carry the old village orders
  const critters = [
    { k: 'cat', area: [L.square[0] - 9, L.square[1] - 9, L.square[0] + 9, L.square[1] + 9] },
    { k: 'rabbit', area: [-20, 18, -2, 34] }, { k: 'rabbit', area: [44, -30, 60, -16] },
    { k: 'goat', lot: 'pasture' }, { k: 'sheep', lot: 'pasture' }, { k: 'sheep', lot: 'pasture' }
  ].map((c, i) => ({ ...c, gx: 0, gy: 0, tx: 0, ty: 0, t: i * 0.7, hop: 0, flip: false, init: false }));
  function critterArea(c) {
    if (!c.lot) return c.area;
    const x = built().find(b => b.st.b === c.lot); if (!x) return null; const g = x.l.g; return [g[0] - 3, g[1] - 1, g[0] + 5, g[1] + 5];
  }
  let smokeT = 0;
  function tick(dt, t) {
    const now = Date.now();
    for (const l of LOTS) passiveTick(C.lots[l.id], now);
    if (RM) return;
    for (const w of walkers) {
      if (w.wave > 0) { w.wave -= dt; continue; }
      if (w.wait > 0) { w.wait -= dt; continue; }
      w.u += w.dir * w.v * dt;
      if (w.u > w.rt.len || w.u < 0) { w.u = Math.max(0, Math.min(w.rt.len, w.u)); w.dir *= -1; w.wait = 1 + Math.random() * 3;
        if (Math.random() < 0.4) { w.rt = routes[Math.floor(Math.random() * routes.length)]; w.u = w.dir > 0 ? 0 : w.rt.len; } }
      if (Math.random() < dt * 0.02) { w.wave = 1.4; w.say = w.r.hi; }
    }
    for (const c of critters) {
      const ar0 = critterArea(c); if (!ar0) { c.init = false; continue; }
      if (!c.init) { c.gx = (ar0[0] + ar0[2]) / 2; c.gy = (ar0[1] + ar0[3]) / 2; c.tx = c.gx; c.ty = c.gy; c.init = true; }
      c.t -= dt; if (c.hop > 0) { c.hop += dt * 2.5; if (c.hop >= 1) c.hop = 0; }
      if (c.t <= 0) { c.tx = ar0[0] + Math.random() * (ar0[2] - ar0[0]); c.ty = ar0[1] + Math.random() * (ar0[3] - ar0[1]); c.t = 2 + Math.random() * 4; if (c.k === 'rabbit') c.hop = 0.001; }
      const dx = c.tx - c.gx, dy = c.ty - c.gy, d = Math.hypot(dx, dy), sp = c.k === 'rabbit' ? 2.2 : c.k === 'cat' ? 1.3 : 0.6;
      if (d > 0.05) { const v = Math.min(d, dt * sp); c.gx += dx / d * v; c.gy += dy / d * v; c.flip = (dx + dy) < 0; }
    }
    smokeT -= dt;
    if (smokeT <= 0) { smokeT = 0.5;
      for (const x of built()) { const p = P(x.l);
        if (x.b.smoke && (x.st.job || x.b.passive)) api.burst('dust', p.x + 22, p.y - 150 - x.st.t * 10, 1, { v: 14, up: 40, g: -30, life: 2200, c: '#E9E4DA' });
        if (x.st.b === 'square' && x.st.t >= 2) api.burst('spark', p.x, p.y - 30, 1, { v: 30, up: 50, life: 700, c: '#BDEBF5' }); } }
    // a daily star from the town square
    if (has('square') && C.starDay !== api.dayKey()) { C.starDay = api.dayKey(); S.stars += tierOf('square'); api.bump('stStars'); api.save(); }
  }

  // ---------- drawing (both renderers) ----------
  const sq = {};
  const wob = (k, now) => { const t0 = sq[k]; if (!t0) return 0; const u = (now - t0) / 520; if (u >= 1) { delete sq[k]; return 0; } return Math.sin(u * Math.PI * 3) * (1 - u) * 0.12; };
  let hiLot = null;
  function plusMark(c, s) { c.save(); c.globalAlpha = 0.95; c.fillStyle = '#FFF8EA'; c.strokeStyle = '#2A1708'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 18 * s, 0, 7); c.fill(); c.stroke();
    c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8 * s, 0); c.lineTo(8 * s, 0); c.moveTo(0, -8 * s); c.lineTo(0, 8 * s); c.stroke(); c.restore(); }
  function bubble(c, ic, prog) { c.save(); c.fillStyle = '#fff'; c.strokeStyle = '#2A1708'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 20, 0, 7); c.fill(); c.stroke();
    if (prog != null) { c.strokeStyle = '#1E9E5A'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); c.stroke(); }
    c.font = '22px system-ui, "Apple Color Emoji", "Noto Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ic, 0, 1); c.restore(); }
  function sayBox(c, txt) { c.save(); c.font = '800 15px Tajawal, sans-serif'; const w = c.measureText(txt).width + 18; c.fillStyle = '#fff'; c.strokeStyle = '#2A1708'; c.lineWidth = 2.5;
    c.beginPath(); c.roundRect ? c.roundRect(-w / 2, -14, w, 26, 12) : c.rect(-w / 2, -14, w, 26); c.fill(); c.stroke(); c.fillStyle = '#2A1708'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'ltr'; c.fillText(txt, 0, 0); c.restore(); }
  function ringMark(c, r, k) { c.save(); c.strokeStyle = `rgba(255,214,90,${0.5 + 0.5 * k})`; c.lineWidth = 6; c.beginPath(); c.ellipse(0, 0, r, r * 0.5, 0, 0, 7); c.stroke(); c.restore(); }
  function items(now, t) {
    const D = [], cx = () => api.ctx();
    const spr = (slot, key, x, y, s, z, extra = {}) => ({ z, d2: () => { const c = cx(); c.save(); c.translate(x, y); c.scale((extra.sx || 1), (extra.sy || 1)); A.sprite(c, key, 0, 0, s); c.restore(); },
      px: V => V.obj(slot, 'objs', key + ':' + s, BX(key, [-60, -140, 60, 20], s), c => A.sprite(c, key, 0, 0, s), { x, y, z, ...extra }) });
    const cnv = (slot, tex, box, draw, x, y, z, extra = {}) => ({ z, d2: () => { const c = cx(); c.save(); c.translate(x, y); if (extra.alpha != null) c.globalAlpha = extra.alpha; draw(c); c.restore(); },
      px: V => V.obj(slot, 'objs', tex, box, draw, { x, y, z, ...extra }) });
    for (const l of LOTS) {
      const st = C.lots[l.id], p = P(l), w = wob('lot:' + l.id, now), hi = hiLot && hiLot.id === l.id && now < hiLot.until;
      if (hi) { const k = 0.5 + 0.5 * Math.sin(t * 5); D.push({ z: p.y - 200, d2: () => { const c = cx(); c.save(); c.translate(p.x, p.y); ringMark(c, l.big ? 92 : 70, k); c.restore(); }, px: V => V.obj('hl:' + l.id, 'rings', 'hl:' + (l.big ? 1 : 0), [-100, -54, 100, 54], c => ringMark(c, l.big ? 92 : 70, 1), { x: p.x, y: p.y, alpha: 0.4 + 0.6 * k }) }); }
      if (!C.open.includes(l.id)) { D.push(spr('sale:' + l.id, 'sale', p.x, p.y + 6, 1, p.y + 6)); continue; }
      if (!st.b) { { const bob = RM ? 0 : Math.sin(t * 2 + l.g[0]) * 4; D.push(cnv('plus:' + l.id, 'plus', [-24, -24, 24, 24], c => plusMark(c, 1), p.x, p.y - 26 - bob, p.y)); } continue; }
      const key = `b_${st.b}_${st.t}`;
      const s0 = SC(st.b); D.push(spr('b:' + l.id, key, p.x, p.y, s0, p.y, { sx: 1 + w, sy: 1 - w }));
      const b = BUILDINGS[st.b], top = (IA.size[key] ? IA.size[key][1] * IA.anchor[key][1] : 120) * s0;
      let ic = null, prog = null;
      if (st.job) { ic = ITEMS[Object.keys(st.job.out)[0]].ic; prog = ready(st) ? null : 1 - (st.job.end - Date.now()) / st.job.dur; }
      else if (b.passive && st.stock > 0) ic = ITEMS[Object.keys(b.passive.out)[0]].ic;
      if (ic) { const bob = RM ? 0 : Math.sin(t * 3 + l.g[1]) * 4, pq = prog == null ? 'r' : Math.round(prog * 12);
        D.push(cnv('bub:' + l.id, `bub:${ic}:${pq}`, [-30, -30, 30, 30], c => bubble(c, ic, prog == null ? null : Math.round(prog * 12) / 12), p.x, p.y - top - 26 - bob, p.y + 1)); }
    }
    const pr = pixReady(), cityOrder = id => C.orders.find(o => o && o.who === id);
    for (const [i, w] of walkers.entries()) {
      const [gx, gy] = along(w.rt, w.u), q = ISOP(gx, gy), [hx2, hy2] = along(w.rt, Math.max(0, Math.min(w.rt.len, w.u + w.dir * 0.3))), q2 = ISOP(hx2, hy2);
      if (Math.abs(q2.y - q.y) > 0.2) w.front = q2.y > q.y; if (Math.abs(q2.x - q.x) > 0.2) w.flip = q2.x < q.x;
      w.p = { x: q.x, y: q.y };
      const still = RM || w.wait > 0 || w.wave > 0, col = w.wave > 0 ? 8 : (w.front ? 0 : 4) + (still ? 1 : Math.floor(w.u * 5) % 4);
      const id = w.r.id, key = `pp:${pr}:${id}:${col}`;
      D.push({ z: q.y, d2: () => { const c = cx(); c.save(); c.translate(q.x, q.y); if (w.flip) c.scale(-1, 1); drawPerson(c, id, col); c.restore(); },
        px: V => V.obj('wk' + i, 'objs', key, [-16 * PS - 2, -48 * PS, 16 * PS + 2, 6], c => drawPerson(c, id, col), { x: q.x, y: q.y, sx: w.flip ? -1 : 1, z: q.y }) });
      const top = q.y - 50 * PS + (PIX.meta && PIX.meta.people[i] && PIX.meta.people[i].kid ? 12 * PS : 0);
      const o = !reserved.has(id) && cityOrder(id);
      if (o && !(w.wave > 0)) { const ic = ITEMS[Object.keys(o.need)[0]].ic, ok = haveAll(o.need), bob = RM ? 0 : Math.sin(t * 3 + i) * 3;
        D.push(cnv('ob' + i, `ob:${ic}:${ok}`, [-30, -30, 30, 30], c => { c.save(); c.scale(.8, .8); bubble(c, ic, ok ? 1 : null); c.restore(); }, q.x, top - 6 + bob, q.y + 0.5)); }
      const oo = reserved.has(id) && api.oldOrder && api.oldOrder(id);
      if (oo && !(w.wave > 0)) { const bw = 18 + oo.items.length * 30, bob = RM ? 0 : Math.sin(t * 2 + i) * 2;
        D.push(cnv('nb' + i, `nb:${oo.items.join(',')}:${oo.ok}`, [-bw / 2 - 4, -38, bw / 2 + 4, 8], c => A.needBubble(c, 0, 0, oo.items, oo.ok), q.x, top + 4 - bob, q.y + 0.5)); }
      if (w.wave > 0 && w.say) { const txt = w.say; D.push(cnv('say' + i, 'say:' + txt, [-70, -16, 70, 16], c => sayBox(c, txt), q.x, top - 8, q.y + 0.6)); }
    }
    for (const [i, c] of critters.entries()) { if (!c.init) continue; const q = ISOP(c.gx, c.gy), j = c.hop > 0 ? Math.sin(c.hop * Math.PI) * 10 : 0;
      const moving = Math.hypot(c.tx - c.gx, c.ty - c.gy) > 0.05, f = RM || !moving ? 1 : Math.floor(t * 8 + i) % 4;
      D.push(pixAnimal('cr' + i, c.k, f, q.x, q.y - j, c.flip, q.y)); }
    return D;
  }
  function pixAnimal(slot, kind, f, x, y, flip, z = y, s = PS) {
    const key = `pa:${pixReady()}:${kind}:${f}:${s}`, a = PIX.meta && PIX.meta.animals[kind], w = a ? a.w : 30, h = a ? a.h : 30;
    return { z, d2: () => { const c = api.ctx(); c.save(); c.translate(x, y); if (flip) c.scale(-1, 1); drawAnimal(c, kind, f, s); c.restore(); },
      px: V => V.obj(slot, 'objs', key, [-w / 2 * s - 2, -h * s, w / 2 * s + 2, 6], c => drawAnimal(c, kind, f, s), { x, y, sx: flip ? -1 : 1, z }) };
  }
  // tint + lamp glows (screen-space tint, world-space glows)
  function tod() { const m = C.tod === 'auto' ? (h => h >= 6 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'sunset' : 'night')(new Date().getHours()) : C.tod; return m; }
  const TINT = { day: null, sunset: [0xFFD6AE, '#FFD6AE'], night: [0x7E8CC4, '#7E8CC4'] };   // multiplied over the scene: keeps the canvas opaque
  const tintOf = m => C.tod === 'auto' && m === 'night' ? [0xA8B2DC, '#A8B2DC'] : TINT[m];   // automatic evenings stay gentle; the button gives the full night
  function lamps() { const out = []; for (const x of built()) if (x.st.t >= 2 || x.st.b === 'square') { const p = P(x.l); out.push([p.x + 26, p.y - 40]); if (x.st.b === 'square') out.push([p.x - 60, p.y - 30], [p.x + 60, p.y - 30]); } return out; }
  function glowDraw(c) { const g = c.createRadialGradient(0, 0, 2, 0, 0, 46); g.addColorStop(0, 'rgba(255,220,120,.85)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill(); }
  function overlayPixi(V, w, h, t) {
    const m = tod(), T = tintOf(m); if (!T) return;
    const sp = V.rect('todTint', 'fg', 0, 0, w, h, T[0], 1); if (sp && sp.blendMode !== 'multiply') sp.blendMode = 'multiply';
    if (m === 'night') lamps().forEach(([x, y], i) => V.inst('lamp' + i, 'fx', 'lampglow', [-48, -48, 48, 48], glowDraw, { x, y, alpha: 0.75 + 0.25 * Math.sin(t * 3 + i) }));
  }
  function overlay2d(c, w, h, t, worldTx) {
    const m = tod(), T = tintOf(m); if (!T) return;
    if (m === 'night') { worldTx(); lamps().forEach(([x, y]) => { c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter'; glowDraw(c); c.restore(); }); }
    c.save(); c.setTransform(api.dpr(), 0, 0, api.dpr(), 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = T[1]; c.fillRect(0, 0, w, h); c.restore();
  }
  function cycleTod() { C.tod = TOD[(TOD.indexOf(C.tod) + 1) % TOD.length]; api.save(); api.toast(`${TOD_IC[C.tod]} ${TOD_NAME[C.tod]}`); return C.tod; }

  // ---------- taps ----------
  const toGround = wpt => { const a = (wpt.x - L.origin[0]) / 7.0711, b = (wpt.y - L.origin[1]) / 3.5355; return [(a + b) / 2, (a - b) / 2]; };
  function tap(wpt) {
    // something ready to collect wins over a passer-by
    { const [gx, gy] = toGround(wpt);
      for (const l of LOTS) { const st = C.lots[l.id]; if (!st.b || !(ready(st) || (BUILDINGS[st.b].passive && st.stock > 0))) continue;
        const h = l.big ? 6.6 : 5.2, p = P(l), key = `b_${st.b}_${st.t}`; let hit = Math.abs(gx - l.g[0]) < h && Math.abs(gy - l.g[1]) < h;
        if (!hit && IA.size[key]) { const [x0, y0, x1] = BX(key, null, SC(st.b), 0); hit = wpt.x > p.x + x0 * 0.8 && wpt.x < p.x + x1 * 0.8 && wpt.y > p.y + y0 && wpt.y < p.y; }
        if (hit) { sq['lot:' + l.id] = performance.now(); api.sfx('tap.pop'); collect(l.id, true); return true; } } }
    for (const w of walkers) { const q = w.p; if (Math.abs(wpt.x - q.x) < 18 && wpt.y < q.y + 8 && wpt.y > q.y - 84) {
      w.wave = 1.6; w.say = w.r.hi; api.sfx('tap.pop'); api.buzz(8);
      if (reserved.has(w.r.id)) { if (api.onWalker && api.onWalker(w.r.id)) return true; api.toast(`${w.r.n}: هلا!`); return true; }
      if (C.orders.some(o => o && o.who === w.r.id)) ordersSheet(w.r.id); else api.toast(`${w.r.n}: ${w.r.hi}`);
      return true; } }
    for (const [i, c] of critters.entries()) { if (!c.init) continue; const q = ISOP(c.gx, c.gy); if (Math.abs(wpt.x - q.x) < 22 && wpt.y < q.y + 8 && wpt.y > q.y - 40) { c.hop = 0.001; api.sfx(c.k === 'goat' || c.k === 'sheep' ? 'chicken.cluck' : 'tap.pop'); api.buzz(8); api.burst('leaf', q.x, q.y - 20, 3, { v: 50, up: 40, life: 700 }); return true; } }
    // the bubble above a building collects straight away
    const [gx, gy] = toGround(wpt);
    const order = LOTS.slice().sort((a, b) => P(b).y - P(a).y);   // front-most first
    for (const l of order) {
      const st = C.lots[l.id], p = P(l), h = l.big ? 6.6 : 5.2, key = st.b ? `b_${st.b}_${st.t}` : null;
      let hit = Math.abs(gx - l.g[0]) < h && Math.abs(gy - l.g[1]) < h;
      if (!hit && key && IA.size[key]) { const [x0, y0, x1] = BX(key, null, SC(st.b), 0); hit = wpt.x > p.x + x0 * 0.8 && wpt.x < p.x + x1 * 0.8 && wpt.y > p.y + y0 && wpt.y < p.y; }
      if (!hit) continue;
      sq['lot:' + l.id] = performance.now(); api.sfx('tap.pop'); api.buzz(6);
      if (st.b && (ready(st) || (BUILDINGS[st.b].passive && st.stock > 0))) { collect(l.id, true); return true; }
      lotSheet(l.id); return true;
    }
    return false;
  }

  // ---------- coming back from an island ----------
  function arrive() {
    const q = new URLSearchParams(location.search), tgt = q.get('target');
    if (!tgt) return;
    history.replaceState && history.replaceState(null, '', location.pathname + location.search.replace(/([?&])target=[^&]*&?/, '$1').replace(/[?&]$/, '') + location.hash);
    W().clearReturn();
    if (tgt.startsWith('tier:')) { api.toast('رجعت! اضغط «طوّر» وكمّل'); return; }
    setTimeout(() => { reopen(tgt); api.toast('هلا بعودتك! المبنى اللي تبيه منوّر'); api.cheer('wave'); }, 500);
  }

  refreshOrders();
  return {
    items, tick, tap, award, gate, overlayPixi, overlay2d, cycleTod, tod: () => C.tod, arrive, closeSheet,
    openOrders: () => ordersSheet(), open: id => lotSheet(id), level, lots: LOTS, lot: id => C.lots[id], P, orders: () => C.orders, has, slots,
    walkers: () => walkers, critters: () => critters, pixAnimal, walkerPos: id => { const w = walkers.find(x => x.r.id === id); return w ? w.p : null; }, pixReady, levelXP: LEVEL_XP, isOpen: () => !!sheet,
    store: () => { const g = Object.keys(ITEMS).filter(k => !['wheat', 'egg', 'iron', 'wood'].includes(k) && S.inv[k] > 0); return g.length ? '، ' + g.map(k => `${ar(S.inv[k])} ${ITEMS[k].n}`).join('، ') : ''; }
  };
}
