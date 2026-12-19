// درس ومرح — ديرتي (vertical slice)
// 1 crop (wheat) · 1 animal (chicken) · 3 villager orders · math + English generators · local save · parent view.
// Layers: [HUD] [world canvas, camera-transformed] [callout/tools] [order board] [prompt] — each owns its own screen area.
import { QuestionEngine, ar, MODE_NAMES } from './qe.js?v=3';
import { GameShell, REGISTRY } from './shell.js?v=1';
import * as A from './art.js?v=9';
import ISOL from './iso-layout.js?v=3';
import IA from './iso-art.js?v=3';
import '/play/shared/wallet.js?v=2';   // window.dmWallet: نقاط رياضيات/إنجليزي مشتركة مع عالم الجزر
import { initCity } from './city.js?v=3';
import * as AUD from './audio.js?v=2';
import { openParent } from './parent.js?v=3';
import { BOARD_GAMES } from './board.js?v=5';
import { openMap } from './map.js?v=2';
import { createSync } from './sync.js?v=4';
import { initMenu } from './menu.js?v=3';
import { syncRule } from './mastery.js?v=1';

// ---------- config ----------
const W = 1200, H = 820;
const ISO = A.ISO;
const ISOP = (gx, gy, h = 0) => ({ x: ISOL.origin[0] + 7.0711 * (gx + gy), y: ISOL.origin[1] + 3.5355 * (gx - gy) - 8.6603 * h });   // ground metres → world units
const VIEW = ISO ? { x: ISOL.view[0], y: ISOL.view[1], w: ISOL.view[2], h: ISOL.view[3] } : { x: 110, y: 215, w: 980, h: 545 };          // the part of the world that must always fit on screen
const ISL = { cx: 600, cy: 470, rx: 545, ry: 255 };
const GROW_MS = 25000, EGG_MS = 15000;                     // slice timings (production: minutes)
const YOUNG = ['k1', 'p1', 'p2'];                          // voice-over narration on by default
const GRADES = [['k1', 'روضة'], ['p1', 'أول ابتدائي'], ['p2', 'ثاني ابتدائي'], ['p3', 'ثالث ابتدائي'], ['p4', 'رابع ابتدائي'], ['p5', 'خامس ابتدائي'], ['p6', 'سادس ابتدائي'], ['m1', 'أول متوسط'], ['m2', 'ثاني متوسط'], ['m3', 'ثالث متوسط']];
const TIERS = [
  { n: 'أرض ترابية', plots: 4 },
  { n: 'حديقة بسياج', plots: 6, cost: { coins: 30, wheat: 6, wood: 4 } },
  { n: 'طاحونة حجر', plots: 6, cost: { coins: 70, wheat: 12, egg: 4, iron: 6, wood: 6 }, grow: 0.75 },
  { n: 'سوق عامر', plots: 8, cost: { coins: 120, wheat: 20, egg: 8, iron: 10, wood: 10 }, bonus: 3 }
];
const PERCH = ISO ? IA.perch : [{ k: 'barn', x: 774, y: 248 }, { k: 'fence', x: 756, y: 634 }, { k: 'mill', x: 446, y: 336 }, { k: 'stall', x: 1047, y: 396 }, { k: 'well', x: 582, y: 244 }, { k: 'coop', x: 970, y: 274 }];
const perchOK = i => i < S.tier || i >= 4;     // roofs of the storehouse, well and coop are always there
// layout follows the art reference: mine left, windmill back-left, well back, farmhouse back-right, market right, scale front-right, fields centre-left
const at = (k, s = 1) => ({ ...ISOP(...ISOL[k]), s });
const MINE = ISO ? at('mine') : { x: 150, y: 405, s: 0.8 }, SCALEP = ISO ? at('scale') : { x: 820, y: 640, s: 0.9 }, SAW = ISO ? at('saw') : { x: 165, y: 578, s: 0.8 };
const STATION = { mine: MINE, scale: SCALEP, saw: SAW };
const BARN = ISO ? at('barn') : { x: 800, y: 365, s: 0.85 }, COOP = ISO ? at('coop') : { x: 960, y: 352, s: 1.0 }, WELL = ISO ? at('well') : { x: 590, y: 305, s: 0.9 }, STALL = ISO ? at('stall') : { x: 1010, y: 500, s: 0.9 }, MILL = ISO ? at('mill') : { x: 400, y: 330, s: 0.85 };
if (ISO) { A.PIV.mill = IA.pivot.windmill; A.PIV.scale = IA.pivot.scale; A.PIV.saw = [8, -47]; A.PIV.beam = 0; A.FLAGS.shadows = false; }
const POND = null;   // the sea surrounds the island now
const VILL = [{ x: 925, y: 590, n: 'أم سعد', c: '#2E7D6B' }, { x: 1002, y: 606, n: 'أبو فهد', c: '#B5468B' }, { x: 1075, y: 572, n: 'نورة', c: '#3B6FB6' }];
// على الأرض الواسعة ما فيه أحد واقف: أصحاب طلبات السوق يتمشّون مع الباقين، ومكانهم يلحقهم
const VILL_ID = ['manahel', 'mashari', 'noura'];
if (ISO) VILL.forEach((v, i) => Object.assign(v, ISOP(...ISOL.vill[i])));
const PRICE = { wheat: 4, egg: 6 };                        // Saqqour's market trade fallback (in-game coins only)
const NAMES = { wheat: 'قمح', egg: 'بيض', coins: 'عملات', iron: 'حديد', wood: 'خشب' };
const DECO = [{ k: 'flower', n: 'ورد', cost: 3 }, { k: 'palm', n: 'نخلة', cost: 10 }, { k: 'rock', n: 'صخرة', cost: 2 }];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TEST = new URLSearchParams(location.search).get('test') === '1';   // automated checks only: exposes window.__slice
const SWAY = RM ? 0 : 1;
const buzz = p => { try { if (S.settings.haptics !== false && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
const $ = id => document.getElementById(id);
const phone = () => matchMedia('(max-width:767px), (max-height:520px) and (max-width:1023px)').matches;
const dayKey = (d = Date.now()) => new Date(d + 3 * 36e5).toISOString().slice(0, 10);

// ---------- save (localStorage) + backend-ready sync hook ----------
const KEY = 'dm_slice_v1';
// cloud backup for a signed-in child: sync.js (banner + loop) → cloud.js (RPC village_load / village_save)
let SYNC = null, MENU = null, CITY = null;
export const Sync = { push() { if (SYNC) SYNC.schedule(); } };
function fresh() {
  let sel = {}; try { sel = JSON.parse(localStorage.getItem('nx_sel')) || {}; } catch (e) {}
  const S = { v: 1, grade: /^(k1|p[1-6]|m[1-3])$/.test(sel.grade) ? sel.grade : 'p3', coins: 20, stars: 0, xp: 0, inv: { wheat: 2, egg: 0, iron: 0, wood: 0 }, cap: 30, tier: 1, perch: 0,
    plots: [], coop: { fedAt: null, egg: false }, orders: [], seq: 1, deco: [], gold: 0,
    quest: { day: dayKey(), plant: 0, deliver: 0, answers: 0, done: false }, streak: { last: '', n: 0, freeze: 1 },
    settings: { rush: false, exam: false, voice: null, sound: true, haptics: true }, qe: null, sandbox: false };
  return S;
}
let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
if (!S || S.v !== 1) S = fresh();
S.inv.iron = S.inv.iron || 0; S.inv.wood = S.inv.wood || 0;
let saveT = 0;
let replacing = false;   // a cloud copy is being applied: nothing from this page may overwrite it
function save(localOnly) {
  if (replacing) return;
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    S.qe = QE.state();
    if (!localOnly && S.sync && S.sync.on) S.sync.dirty = true;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    if (!localOnly) Sync.push();
  }, 300);
}
// the cloud copy won: store it and restart cleanly on it
function replaceS(next) { replacing = true; clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) {} location.reload(); }

// ---------- audio (existing site engine; the slice still works silently offline) ----------
let V = null, AU = null;
import('/play/shared/voice.js?v=26').then(m => { V = m; V.init('/play/audio'); }).catch(() => {});
import('/play/shared/nx-audio.js?v=26').then(m => { AU = m; AUD.initAudio(m); if (S.settings.sound === false) m.setMuted(true); }).catch(() => {});
addEventListener('pointerdown', () => { try { AU && AU.unlock(); } catch (e) {} }, { once: true });
const sfx = n => AUD.sfx(n);   // named sound slots: audio.js (final files plug in there)
// only the teacher's recorded voice: a line without a recording stays silent (no computer voice)
const say = segs => { if (!V || !segs) return; V.whenReady().then(() => { const k = segs.filter(x => V.recorded(x)); if (k.some(x => !x.p)) V.play(k); }).catch(() => {}); };

// ---------- engine ----------
let QE;
async function loadGens() {
  const files = ['gen/math-arrays.json', 'gen/en-plural.json', 'gen/math-mine.json', 'gen/math-balance-add.json', 'gen/math-balance-mul.json', 'gen/math-saw.json', 'gen/en-saw.json'];
  const gens = await Promise.all(files.map(f => fetch(f).then(r => r.json())));
  QE = new QuestionEngine(gens, S.qe, Math.random().toString(36).slice(2, 10));
}

// ---------- world model ----------
const PLOT_GAP = 26;   // room for the water channels between beds
// iso beds: diamonds on the ground grid; x/y/w/h is the diamond's bounding box (anchor = its bottom tip), cx/cy its centre
const EX = { x: 7.0711, y: 3.5355 }, EY = { x: 7.0711, y: -3.5355 };          // one ground metre along +x / +y, in world units
function isoPlotRects(n) {
  const F = ISOL.field, cols = n <= 4 ? 2 : n <= 6 ? 3 : 4, out = [], hs = F.size / 2, w = 4 * hs * EX.x, h = 4 * hs * EX.y;
  for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
    const gx = F.x + c * F.step, gy = F.y - r * F.step, C = ISOP(gx, gy);
    out.push({ x: C.x - w / 2, y: C.y - h / 2, w, h, cx: C.x, cy: C.y, gx, gy });
  }
  return out.slice(0, n);
}
function plotRects(n) {
  if (ISO) return isoPlotRects(n);
  const cols = n <= 4 ? 2 : n <= 6 ? 3 : 4, rows = 2, w = 100, h = 74, g = PLOT_GAP, tw = cols * w + (cols - 1) * g;
  const x0 = 455 - tw / 2, y0 = 430, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push({ x: x0 + c * (w + g), y: y0 + r * (h + g), w, h });
  return out.slice(0, n);
}
function syncPlots() {
  const R = plotRects(TIERS[S.tier - 1].plots);
  while (S.plots.length < R.length) S.plots.push({ state: 'empty' });
  S.plots = S.plots.slice(0, R.length);
  S.plots.forEach((p, i) => Object.assign(p, R[i]));
}
const fieldBox = () => { const R = S.plots; const x0 = Math.min(...R.map(p => p.x)) - 26, x1 = Math.max(...R.map(p => p.x + p.w)) + 26, y0 = Math.min(...R.map(p => p.y)) - 20, y1 = Math.max(...R.map(p => p.y + p.h)) + 24; return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; };
const growDur = () => GROW_MS * (S.tier >= 3 ? TIERS[2].grow : 1);
function tickState(now) {
  for (const p of S.plots) {
    if (p.state === 'growing') { p.g = (now - p.at) / p.dur; if (p.g >= 1) { p.state = 'ripe'; p.g = 1; } }
  }
  if (S.coop.fedAt && !S.coop.egg && now - S.coop.fedAt >= EGG_MS) { S.coop.egg = true; save(); }
}
// seeded scenery
const rng = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
const SCN = { palms: [[92, 470, 0.8], [690, 255, 0.72], [905, 262, 0.72], [1108, 430, 0.82], [1062, 318, 0.68], [318, 298, 0.7]], bushes: [], rocks: [], tufts: [] };
if (ISO) { SCN.palms = ISOL.palms.map(([gx, gy]) => { const p = ISOP(gx, gy); return [p.x, p.y, 1]; }); }
for (let i = 0; i < (ISO ? 0 : 70); i++) { const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 0.92, x = ISL.cx + Math.cos(a) * ISL.rx * r, y = ISL.cy + Math.sin(a) * ISL.ry * r; if ((x > 180 && x < 730 && y > 395 && y < 650) || Math.abs(x - 760) < 26 || (y > 505 && y < 540 && x > 740 && x < 960)) continue; SCN.tufts.push([x, y]); }
if (!ISO) for (const [x, y] of [[255, 300], [515, 292], [1110, 560], [575, 700], [885, 678]]) SCN.bushes.push([x, y, 0.8 + rng() * 0.3]);
SCN.pots = ISO ? [] : [[628, 318, 0.6, 1], [540, 712, 0.7, 1], [676, 706, 0.65, 0], [880, 380, 0.6, 1]];
SCN.fences = ISO ? [] : [[598, 670, 672, 664], [724, 658, 786, 650], [390, 708, 470, 712]];   // the low fence at the island's front (Saqqour likes to sit on it)
if (!ISO) for (const [x, y] of [[110, 610], [1118, 520], [720, 712], [330, 700], [960, 648]]) SCN.rocks.push([x, y, 0.8 + rng() * 0.4]);
const chick = { x: COOP.x - 30, y: COOP.y + (ISO ? 48 : 34), vx: 18, flip: false, peckAt: 2, peck: 0, blinkAt: 1.5, jump: 0 };
const camel = { g: 0.15, dir: 1, wait: 0, bob: 0, jump: 0 };                                    // iso: walks the entrance path
const hens = ISO ? [{ gx: 32, gy: 22, tx: 32, ty: 22, flip: false, peck: 0, t: 1 }, { gx: 39, gy: 17, tx: 39, ty: 17, flip: true, peck: 0, t: 2.5 }] : [];
const birds = { t0: 0, y: 0, dir: 1 };
const saqLife = { blinkAt: 2.5, blink: 0, tilt: 0, tiltTo: 0, tiltAt: 4, hopAt: 14, moveAt: 40, fly: null };

// ---------- canvas + camera ----------
let cv = $('cv'), cx = null;   // cx: the 2D context (fallback renderer only)
const stage = $('stage');
const cam = { s: 1, ox: 0, oy: 0, px: 0, py: 0, tpx: 0, tpy: 0, z: 1 };
let dpr = 1, cssW = 0, cssH = 0;
function resize() {
  const r = stage.getBoundingClientRect(); cssW = r.width; cssH = r.height; dpr = Math.min(2, devicePixelRatio || 1);
  if (PX) PX.resize(cssW, cssH, dpr); else { cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); }
}
function availRect() {
  // the world's scale never changes when a drawer or sheet opens: phones only reserve the drawer tab
  return { w: cssW, h: Math.max(120, cssH - (phone() ? $('ordTab').getBoundingClientRect().height + 4 : 0)) };
}
function visibleH() {
  // what is actually visible right now (an open prompt sheet or drawer covers the bottom on phones)
  let b = 0; if (phone()) { b = $('orders').getBoundingClientRect().height; if (!$('prompt').hidden) b = Math.max(b, $('prompt').getBoundingClientRect().height); }
  return Math.max(80, cssH - b);
}
function updateCam(dt) {
  const a = availRect();
  cam.s = Math.min(a.w / VIEW.w, a.h / VIEW.h);
  if (phone()) cam.s = Math.max(cam.s, ISO ? 0.5 : 0.6);
  if (ISO) {   // wide land: pinch / wheel zoom on top of the fit, pan anywhere on the painted land
    const k0 = RM ? 1 : Math.min(1, dt * 6), Wd = ISOL.world[0], Hd = ISOL.world[1];
    cam.s *= cam.z; cam.s = Math.max(cam.s, a.w / Wd, a.h / Hd);
    cam.px += (cam.tpx - cam.px) * k0; cam.py += (cam.tpy - cam.py) * k0;
    let ox = a.w / 2 - (VIEW.x + VIEW.w / 2) * cam.s + cam.px, oy = a.h / 2 - (VIEW.y + VIEW.h / 2) * cam.s + cam.py;
    const cx2 = Math.min(0, Math.max(a.w - Wd * cam.s, ox)), cy2 = Math.min(0, Math.max(a.h - Hd * cam.s, oy));
    cam.px += cx2 - ox; cam.tpx += cx2 - ox; cam.py += cy2 - oy; cam.tpy += cy2 - oy;
    cam.ox = cx2; cam.oy = cy2; return;
  }          // phones: plots stay ≥44px; one-finger drag pans, Next Glow focuses
  const k = RM ? 1 : Math.min(1, dt * 6);
  // clamp the pan to the island
  const maxX = Math.max(0, (ISL.rx * 2 + 80) * cam.s / 2 - a.w / 2), maxY = Math.max(0, (VIEW.h + 120) * cam.s / 2 - a.h / 2);
  cam.tpx = Math.max(-maxX, Math.min(maxX, cam.tpx)); cam.tpy = Math.max(-maxY - cssH * 0.4, Math.min(maxY, cam.tpy));
  cam.px += (cam.tpx - cam.px) * k; cam.py += (cam.tpy - cam.py) * k;
  cam.ox = a.w / 2 - (VIEW.x + VIEW.w / 2) * cam.s + cam.px;
  cam.oy = a.h / 2 - (VIEW.y + VIEW.h / 2) * cam.s + cam.py;
}
const toScreen = (x, y) => ({ x: cam.ox + x * cam.s, y: cam.oy + y * cam.s });
const toWorld = (x, y) => ({ x: (x - cam.ox) / cam.s, y: (y - cam.oy) / cam.s });
function focus(wx, wy) { const vh = visibleH(); cam.tpx = cam.px + (cssW / 2 - (cam.ox + wx * cam.s)); cam.tpy = cam.py + (vh * 0.55 - (cam.oy + wy * cam.s)); }
function elWorld(el) { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return toWorld(r.left + r.width / 2 - s.left, r.top + r.height / 2 - s.top); }

// ---------- juice: flights (arcs), puffs, popups, squash ----------
const fx = { flights: [], puffs: [], pops: [], parts: [], squash: { barn: 0 }, sq: {}, kick: {}, saqHop: 0, saqPose: 'idle', poseT: 0 };
// squash-and-stretch: a damped spring per object, applied around its ground anchor
const squash = k => { if (!RM) fx.sq[k] = performance.now(); };
function wob(k, px, py, now, draw) {
  const t0 = fx.sq[k]; if (!t0) return draw();
  const u = (now - t0) / 520; if (u >= 1) { delete fx.sq[k]; return draw(); }
  const w = Math.sin(u * Math.PI * 3) * (1 - u) * 0.14;
  cx.save(); cx.translate(px, py); cx.scale(1 + w, 1 - w); cx.translate(-px, -py); draw(); cx.restore();
}
// a short-lived 0..1 envelope for station effects (mine quake, saw slide, scale sparkle, palm shake, pond splash)
const kick = k => { fx.kick[k] = performance.now(); };
const kickK = (k, now, dur = 700) => { const t0 = fx.kick[k]; if (!t0) return 0; const u = (now - t0) / dur; if (u >= 1) { delete fx.kick[k]; return 0; } return 1 - u; };
function burst(kind, x, y, n, o = {}) {
  if (RM) return;
  for (let i = 0; i < n; i++) { const a = (o.a0 ?? -Math.PI) + Math.random() * (o.spread ?? Math.PI), v = (o.v ?? 120) * (0.5 + Math.random() * 0.7);
    fx.parts.push({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 60), g: o.g ?? 260, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, t0: performance.now(), life: (o.life ?? 900) * (0.7 + Math.random() * 0.5), c: o.c }); }
}
function fly(kind, from, to, n = 1, onLand) {
  for (let i = 0; i < n; i++) fx.flights.push({ kind, from, to, t0: performance.now() + i * 110, dur: RM ? 200 : 650 + Math.random() * 150, onLand: i === n - 1 ? onLand : null, h: 90 + Math.random() * 60 });
  if (!RM) sfx('whoosh');
}
const puff = (x, y) => fx.puffs.push({ x, y, t0: performance.now() });
const pop = (x, y, txt, kind) => fx.pops.push({ x, y, txt, kind, t0: performance.now() });
function cheer(pose = 'cheer') { fx.saqPose = pose; fx.poseT = performance.now(); if (!RM) fx.saqHop = 0.001; }

// ---------- render ----------
let last = performance.now(), glow = null;
let PX = null;                     // the PixiJS view when WebGL is on; null → Canvas 2D (same scene, same input)
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  tickState(Date.now()); updateCam(dt);
  simulate(now, dt, t);
  try { if (PX) drawPixi(now, t); else draw2d(now, t); }
  catch (e) { if (PX) { console.warn('pixi frame failed → 2D', e); fallback2d(); } else throw e; }
  if (!document.hidden) requestAnimationFrame(frame);
}
// ---------- simulation (renderer-independent): timers, flights, particles, the chicken, Saqqour ----------
function simulate(now, dt, t) {
  fx.squash.barn = Math.max(0, fx.squash.barn - dt * 3);
  const landed = [];
  fx.flights = fx.flights.filter(f => {
    const k = (now - f.t0) / f.dur; f.on = k >= 0; if (k < 0) return true;
    const to = typeof f.to === 'function' ? f.to() : f.to;
    if (k >= 1) { puff(to.x, to.y); if (f.to === BARN_IN) { fx.squash.barn = 1; squash('barn'); } f.onLand && landed.push(f.onLand); return false; }
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    f.x = f.from.x + (to.x - f.from.x) * e; f.y = f.from.y + (to.y - f.from.y) * e - Math.sin(Math.PI * k) * f.h;
    f.gx = f.from.x + (to.x - f.from.x) * e; f.gy = f.from.y + (to.y - f.from.y) * e; f.lift = Math.sin(Math.PI * k) * f.h;
    f.sq = 1 + Math.sin(Math.PI * k) * 0.25; f.k = k;
    return true;
  });
  landed.forEach(fn => fn());          // after the filter, so a landing may launch new flights (crate → coins)
  fx.puffs = fx.puffs.filter(p => (p.k = (now - p.t0) / 450) < 1);
  fx.parts = fx.parts.filter(p => { const k = (now - p.t0) / p.life; if (k >= 1) return false; p.k = k; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.rot += p.vr * dt; return true; });
  fx.pops = fx.pops.filter(p => (p.k = (now - p.t0) / 1200) < 1);
  chickTick(t, dt);
  if (ISO && !RM) {
    if (camel.wait > 0) camel.wait -= dt; else { camel.g += camel.dir * dt * 0.022; if (camel.g > 1 || camel.g < 0) { camel.g = Math.max(0, Math.min(1, camel.g)); camel.dir *= -1; camel.wait = 3 + Math.random() * 4; } }
    camel.bob = camel.wait > 0 ? 0 : Math.abs(Math.sin(t * 5)) * 2; if (camel.jump > 0) { camel.jump += dt * 2.4; if (camel.jump >= 1) camel.jump = 0; }
    for (const h of hens) { h.t -= dt; if (h.peck > 0) { h.peck += dt * 2; if (h.peck >= 1) h.peck = 0; }
      if (h.t <= 0) { h.tx = 30.5 + Math.random() * 10; h.ty = 15 + Math.random() * 9.5; h.t = 2 + Math.random() * 4; if (Math.random() < 0.5) h.peck = 0.001; }
      const dx = h.tx - h.gx, dy = h.ty - h.gy, d = Math.hypot(dx, dy); if (d > 0.05) { const v = Math.min(d, dt * 1.6); h.gx += dx / d * v; h.gy += dy / d * v; h.flip = (dx + dy) < 0; } }
  }
  saqTick(t, dt, now);
  if (CITY) CITY.tick(dt, t);
  if (fx.saqHop > 0) { fx.saqHop += dt * 1.8; if (fx.saqHop >= 1) fx.saqHop = 0; }
  if (now - fx.poseT > 2200 && !saqLife.fly) fx.saqPose = 'idle';
}
const dayPhase = () => ((Date.now() / 1000) % 360) / 360;
const goldOf = ph => ph > 0.55 && ph < 0.9 ? Math.sin((ph - 0.55) / 0.35 * Math.PI) : 0;
const wobW = (k, now) => { const t0 = fx.sq[k]; if (!t0) return 0; const u = (now - t0) / 520; if (u >= 1) { delete fx.sq[k]; return 0; } return Math.sin(u * Math.PI * 3) * (1 - u) * 0.14; };
const happyChick = () => S.coop.egg || (S.coop.fedAt && Date.now() - S.coop.fedAt < 3000);
const BX = (key, def, s = 1, pad = 4) => { if (!ISO || !IA.size[key]) return def; const [w, h] = IA.size[key], [ax, ay] = IA.anchor[key]; return [-w * ax * s - pad, -h * ay * s - pad, w * (1 - ax) * s + pad, h * (1 - ay) * s + pad]; };
const PALM_BOX = s => BX('palm', [-74 * s, -152 * s, 74 * s, 8], s);
// iso: a diamond bed with its crops in rows × columns (the multiplication array), drawn back to front
function isoPlot(c, p, t, sway, gh) {
  A.sprite(c, 'plot', p.cx, p.cy, 1);
  const off = (gx, gy) => ({ x: p.cx + gx * EX.x + gy * EY.x, y: p.cy + gx * EX.y + gy * EY.y - 3 });
  const B = 3.4, pts = [];
  if (p.state !== 'empty') {
    const r = p.rows || 2, cc = p.cols || 3, grow = p.state === 'ripe' ? 1 : Math.min(1, p.g || 0), st = p.state === 'ripe' ? 2 : grow < 0.45 ? 0 : 1;
    const sc = Math.min(1, 2.7 / Math.max(r, cc, 2)) * (p.state === 'ripe' ? 1 : 0.65 + 0.35 * grow);
    for (let i = 0; i < r; i++) for (let j = 0; j < cc; j++) pts.push({ ...off(-B + (j + 0.5) * 2 * B / cc, B - (i + 0.5) * 2 * B / r), k: 'wheat_' + st, sc, i, j });
  }
  pts.sort((a, b) => a.y - b.y).forEach(q => { c.save(); if (sway) { c.translate(q.x, q.y); c.transform(1, 0, Math.sin(t * 2 + q.i + q.j) * 0.05, 1, 0, 0); c.translate(-q.x, -q.y); } A.sprite(c, q.k, q.x, q.y, q.sc); c.restore(); });
  if (gh) {
    c.save(); c.globalAlpha = 0.92;
    const seed = (x, y) => { c.fillStyle = '#8B5A2B'; c.beginPath(); c.ellipse(x, y, 3.6, 2.4, -0.4, 0, 7); c.fill(); c.fillStyle = 'rgba(255,235,200,.7)'; c.beginPath(); c.ellipse(x - 1, y - 0.8, 1.2, 0.8, 0, 0, 7); c.fill(); };
    if (gh.pile) {
      for (let k = 0; k < gh.pile; k++) { const a = k * 2.4, rad = 0.3 + Math.sqrt(k) * 0.55, q = off(Math.cos(a) * rad, Math.sin(a) * rad); seed(q.x, q.y); }
      c.setLineDash([6, 6]); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2;
      for (let i = 1; i < gh.rows; i++) { const yb = B - i * 2 * B / gh.rows, a = off(-B - 0.4, yb), b = off(B + 0.4, yb); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
      c.setLineDash([]);
    } else for (let i = 0; i < gh.rows; i++) for (let j = 0; j < gh.cols; j++) { const q = off(-B + (j + 0.5) * 2 * B / gh.cols, B - (i + 0.5) * 2 * B / gh.rows); seed(q.x, q.y); }
    c.restore();
  }
}
// ---------- the scene: one list of drawables, each knows how to draw itself in 2D and as Pixi sprites ----------
function sceneItems(now, t) {
  const D = [], fb = fieldBox();
  const sprite = (slot, texKey, box, draw, p, sh) => V => { if (sh) V.shadow(slot, sh[0], sh[1], sh[2], sh[3], sh[4]); V.obj(slot, 'objs', texKey, box, draw, p); };
  // الحقول: plots (crops sway at 6 fps in the texture), the falaj in front, fences from level 2
  S.plots.forEach((p, i) => {
    const gh = ghost && ghost.i === i ? ghost : null, ax = p.x + p.w / 2, ay = p.y + p.h, w = wobW('plot' + i, now);
    const sway = p.state === 'empty' || RM ? 0 : Math.floor(t * 6) % 24;
    const key = `${p.state}:${p.rows}x${p.cols}:${p.state === 'growing' ? Math.floor((p.g || 0) * 12) : 0}:${gh ? (gh.pile || 0) + '/' + gh.rows + 'x' + gh.cols : ''}:${sway}`;
    if (ISO) { const bz = p.cy + p.h / 2, bx = [-p.w / 2 - 12, -p.h / 2 - 70, p.w / 2 + 12, p.h / 2 + 14];
      D.push({ z: bz, d2: () => wob('plot' + i, p.cx, bz, now, () => isoPlot(cx, p, t, SWAY, gh)),
        px: V => V.obj('plot' + i, 'objs', key, bx, c => isoPlot(c, { ...p, cx: 0, cy: 0 }, sway / 6, SWAY, gh), { x: p.cx, y: p.cy, sx: 1 + w, sy: 1 - w, z: bz }) });
      return; }
    D.push({ z: ay, d2: () => wob('plot' + i, ax, ay, now, () => A.plot(cx, p, t, SWAY, gh)),
      px: V => { V.shadow('plot' + i, ax, ay + 3, p.w * 0.54, 8, 0.16); V.obj('plot' + i, 'objs', key, [-p.w / 2 - 10, -p.h - 46, p.w / 2 + 10, 10], c => A.plot(c, { ...p, x: -p.w / 2, y: -p.h }, sway / 6, SWAY, gh), { x: ax, y: ay, sx: 1 + w, sy: 1 - w, z: ay }); } });
  });
  // water channels: from the well down to the field, along its back, and between the beds (the reference's irrigation cross)
  { const segs = canalSegs(), q = RM ? 0 : Math.floor(t * 10), y0 = fb.y0;
    D.push({ z: y0 + 6, d2: () => segs.forEach(p => A.canal(cx, p, t, RM)),
      px: V => V.obj('canal', 'objs', `canal:${fb.x0}:${fb.x1}:${q}`, ISO ? [Math.min(fb.x0, WELL.x) - 30, Math.min(fb.y0, WELL.y) - 30, fb.x1 + 30, fb.y1 + 10] : [fb.x0 - 30, WELL.y - 10, Math.max(fb.x1, WELL.x) + 30, fb.y1 + 10], c => segs.forEach(p => A.canal(c, p, q / 10, RM)), { x: 0, y: 0, z: y0 + 6 }) }); }
  SCN.fences.forEach(([a, b, c2, d], i) => D.push({ z: Math.max(b, d), d2: () => A.fence(cx, a, b, c2, d), px: V => V.obj('ffence' + i, 'objs', 'ffence' + i, [Math.min(a, c2) - 8, Math.min(b, d) - 30, Math.max(a, c2) + 8, Math.max(b, d) + 4], c => A.fence(c, a, b, c2, d), { x: 0, y: 0, z: Math.max(b, d) }) }));
  if (S.tier >= 2 && !ISO) {
    D.push({ z: fb.y0, d2: () => A.fence(cx, fb.x0, fb.y0, fb.x1, fb.y0), px: V => V.obj('fenceB', 'objs', `fb:${fb.x0}`, [fb.x0 - fb.cx - 4, -26, fb.x1 - fb.cx + 4, 4], c => A.fence(c, fb.x0 - fb.cx, 0, fb.x1 - fb.cx, 0), { x: fb.cx, y: fb.y0, z: fb.y0 }) });
    const fy = fb.y1 + 6;
    D.push({ z: fy, d2: () => { A.fence(cx, fb.x0, fy, fb.cx - 40, fy); A.fence(cx, fb.cx + 40, fy, fb.x1, fy); },
      px: V => V.obj('fenceF', 'objs', `ff:${fb.x0}`, [fb.x0 - fb.cx - 4, -26, fb.x1 - fb.cx + 4, 4], c => { A.fence(c, fb.x0 - fb.cx, 0, -40, 0); A.fence(c, 40, 0, fb.x1 - fb.cx, 0); }, { x: fb.cx, y: fy, z: fy }) });
  }
  if (POND) { const P = POND, q = RM ? 0 : Math.floor(t * 12), sp = kickK('pond', now, 900);
    D.push({ z: P.y - P.ry, d2: () => A.pond(cx, P.x, P.y, P.rx, P.ry, t, RM, sp),
      px: V => V.obj('pond', 'objs', `pond:${q}:${Math.round(sp * 10)}`, [-P.rx - 14, -P.ry - 40, P.rx + 14, P.ry + 12], c => A.pond(c, 0, 0, P.rx, P.ry, q / 12, RM, sp), { x: P.x, y: P.y, z: P.y - P.ry }) }); }
  SCN.pots.forEach(([x, y, s2, sp], i) => D.push({ z: y, d2: () => A.pot(cx, x, y, s2, sp), px: sprite('pot' + i, 'pot', [-22 * s2, -54 * s2, 22 * s2, 4], c => A.pot(c, 0, 0, s2, sp), { x, y }, [x, y + 1, 14 * s2, 4 * s2, 0.2]) }));
  if (ISO && S.tier >= 2) {   // a white picket fence round the field: front, left and right, with a gate in front
    const F = ISOL.field, cols = Math.max(...S.plots.map(p => Math.round((p.gx - F.x) / F.step))) + 1, hs = F.size / 2;
    const xL = F.x - hs - 0.9, xR = F.x + (cols - 1) * F.step + hs + 0.9, yF = F.y - F.step - hs - 1.1, yB = F.y + hs - 1;
    const run = (k, a, b, fixed, along) => { const n = Math.max(1, Math.round((b - a) / 4)); for (let i = 0; i < n; i++) { const u = a + (b - a) * (i + 0.5) / n;
      if (along === 'x' && Math.abs(u - (F.x + (cols - 1) * F.step / 2)) < 2.2) continue;
      const P = along === 'x' ? ISOP(u, fixed) : ISOP(fixed, u), sc = (b - a) / n / 4, id = 'fz' + k + i;
      D.push({ z: P.y, d2: () => A.sprite(cx, along === 'x' ? 'picket_x' : 'picket_y', P.x, P.y, sc), px: V => V.obj(id, 'objs', 'pk' + along + sc.toFixed(2), BX(along === 'x' ? 'picket_x' : 'picket_y', [-30, -40, 30, 10], sc), c => A.sprite(c, along === 'x' ? 'picket_x' : 'picket_y', 0, 0, sc), { x: P.x, y: P.y, z: P.y }) }); } };
    run('f', xL, xR, yF, 'x'); run('l', yF, yB, xL, 'y'); run('r', yF, yB, xR, 'y');
  }
  if (ISO && CITY) {   // pixel animals
    const p = camelPos(), jl = camel.jump > 0 ? Math.sin(camel.jump * Math.PI) * 18 : 0, cf = RM || camel.wait > 0 ? 1 : Math.floor(t * 6) % 4;
    D.push(CITY.pixAnimal('camel', 'camel', cf, p.x, p.y - jl, camel.dir < 0, p.y));
    hens.forEach((h, i) => { const p2 = ISOP(h.gx, h.gy), pk = h.peck > 0.2 && h.peck < 0.8, f = RM ? 1 : Math.floor(t * 7 + i) % 4;
      D.push(CITY.pixAnimal('hen' + i, pk ? 'hen_peck' : 'hen', f, p2.x, p2.y, h.flip, p2.y)); });
  }
  // the storehouse (المخزن) and the coop
  { const w = wobW('barn', now), sq = fx.squash.barn, lq = S.tier >= 3 && !RM ? Math.floor(t * 6) % 12 : 0;
    D.push({ z: BARN.y, d2: () => wob('barn', BARN.x, BARN.y, now, () => A.barn(cx, BARN.x, BARN.y, BARN.s, sq, S.tier, t)),
      px: sprite('barn', `barn:${S.tier}:${lq}`, BX('barn', [-110, -160, 112, 14]), c => A.barn(c, 0, 0, BARN.s, 0, S.tier, lq / 6), { x: BARN.x, y: BARN.y, sx: (1 + w) * (1 + sq * 0.05), sy: (1 - w) * (1 - sq * 0.06) }, [BARN.x, BARN.y + 4, 104 * BARN.s, 22 * BARN.s, 0.24]) }); }
  { const w = wobW('coop', now); D.push({ z: COOP.y, d2: () => wob('coop', COOP.x, COOP.y, now, () => A.coop(cx, COOP.x, COOP.y, COOP.s)),
      px: sprite('coop', 'coop', BX('coop', [-52, -92, 52, 8]), c => A.coop(c, 0, 0, COOP.s), { x: COOP.x, y: COOP.y, sx: 1 + w, sy: 1 - w }, [COOP.x, COOP.y + 4, 52 * COOP.s, 12 * COOP.s, 0.22]) }); }
  if (ISO && CITY) { const happy = happyChick(), hop = (happy && !RM ? Math.abs(Math.sin(t * 8)) * 6 : 0) + (chick.jump > 0 ? Math.sin(chick.jump * Math.PI) * 16 : 0), f = RM ? 1 : Math.floor(t * 7) % 4;
    D.push(CITY.pixAnimal('chick', chick.peck > 0.3 ? 'hen_peck' : 'hen', f, chick.x, chick.y - hop, chick.flip, chick.y, 2.2)); }
  else { const st = { peck: chick.peck, blink: chick.blink > 0, jump: chick.jump }, happy = happyChick();
    const hop = (happy ? Math.abs(Math.sin(t * 8)) * 6 : 0) + (chick.jump > 0 ? Math.sin(chick.jump * Math.PI) * 16 : 0), jq = chick.jump > 0.85 ? (1 - chick.jump) * 1.2 : 0;
    D.push({ z: chick.y, d2: () => A.chicken(cx, chick.x, chick.y, 1.15, t, happy, chick.flip, st),
      px: V => { V.shadow('chick', chick.x, chick.y + 2, 11 * 1.15 * (1 - hop / 40), 4 * 1.15, 0.22);
        V.obj('chick', 'objs', `ch:${Math.round(st.peck * 8)}:${st.blink ? 1 : 0}`, BX('chicken', [-26, -44, 26, 8], 1.15), c => A.chicken(c, 0, 0, 1.15, 0, false, false, { peck: st.peck, blink: st.blink }), { x: chick.x, y: chick.y - hop, sx: (chick.flip ? -1 : 1) * (1 + jq * 0.25), sy: 1 - jq * 0.25, z: chick.y }); } }); }
  if (S.coop.egg) D.push({ z: COOP.y + 1, d2: () => A.icon(cx, 'egg', COOP.x + 34, COOP.y - 6, 1.2), px: V => V.inst('egg', 'objs', 'icon:egg:1.2', [-14, -16, 14, 16], c => A.icon(c, 'egg', 0, 0, 1.2), { x: COOP.x + 34, y: COOP.y - 6, z: COOP.y + 1 }) });
  { const w = wobW('well', now), q = RM ? 0 : Math.floor(t * 10) % 20;
    D.push({ z: WELL.y, d2: () => wob('well', WELL.x, WELL.y, now, () => A.well(cx, WELL.x, WELL.y, WELL.s, t, RM)),
      px: sprite('well', `well:${q}`, BX('well', [-40, -90, 40, 12]), c => A.well(c, 0, 0, WELL.s, q / 10, RM), { x: WELL.x, y: WELL.y, sx: 1 + w, sy: 1 - w }, [WELL.x, WELL.y + 4, 36 * WELL.s, 9 * WELL.s, 0.22]) }); }
  // the three stations: static body + moving parts as their own sprites
  { const w = wobW('mine', now), k = RM ? 0 : kickK('mine', now, 600), jx = k > 0 ? Math.sin(k * 60) * 3 * k : 0;
    D.push({ z: MINE.y, d2: () => wob('mine', MINE.x, MINE.y, now, () => A.mine(cx, MINE.x, MINE.y, MINE.s, t, k)),
      px: V => { V.shadow('mine', MINE.x, MINE.y + 4, 86 * MINE.s, 16 * MINE.s, 0.24);
        V.obj('mine', 'objs', 'mine', BX('mine', [-72, -92, 72, 26]), c => A.mine(c, 0, 0, MINE.s, 0, 0, 'base'), { x: MINE.x + jx, y: MINE.y, sx: 1 + w, sy: 1 - w });
        A.MINE_GLINTS.forEach(([a, b, ph], gi) => { const g = Math.max(0, Math.sin(t * 2 + ph)); V.inst('glint' + gi, 'objs', 'glint', [-10, -10, 10, 10], c => A.sparkle(c, 0, 0, 8, 1, '#E8F1FA'), { x: MINE.x + jx + a * MINE.s, y: MINE.y + b * MINE.s, sx: (3 + g * 5 * MINE.s) / 8, sy: (3 + g * 5 * MINE.s) / 8, alpha: 0.35 + 0.65 * g, z: MINE.y + 0.5 }); }); } }); }
  { const w = wobW('scale', now), sk = kickK('scale', now, 1100), tilt = RM ? 0 : Math.sin(t * 1.5) * 0.06 + Math.sin(sk * 22) * sk * 0.22, s2 = SCALEP.s;
    D.push({ z: SCALEP.y, d2: () => wob('scale', SCALEP.x, SCALEP.y, now, () => A.scale(cx, SCALEP.x, SCALEP.y, s2, tilt, sk)),
      px: V => { V.shadow('scale', SCALEP.x, SCALEP.y + 4, 62 * s2, 12 * s2, 0.22);
        V.obj('scale', 'objs', 'scale', BX('scale', [-40, -68, 40, 10]), c => A.scale(c, 0, 0, s2, 0, 0, 'base'), { x: SCALEP.x, y: SCALEP.y, sx: 1 + w, sy: 1 - w });
        V.obj('beam', 'objs', `beam:${sk > 0 ? Math.round(sk * 8) : 0}`, BX('scale_beam', [-76, -40, 76, 40]), c => A.scale(c, 0, 0, s2, 0, sk > 0 ? Math.round(sk * 8) / 8 : 0, 'beam'), { x: SCALEP.x + A.PIV.scale[0] * s2, y: SCALEP.y + A.PIV.scale[1] * s2 * (1 - w), rot: tilt, sx: 1 + w, sy: 1 - w, z: SCALEP.y + 0.5 }); } }); }
  { const w = wobW('saw', now), k = RM ? 0 : kickK('saw', now, 900), slide = k > 0 ? Math.sin(k * 26) * 16 * k : 0, s2 = SAW.s, wd = Math.min(4, S.inv.wood || 0);
    D.push({ z: SAW.y, d2: () => wob('saw', SAW.x, SAW.y, now, () => A.sawbench(cx, SAW.x, SAW.y, s2, t, S.inv.wood, k)),
      px: V => { V.shadow('saw', SAW.x, SAW.y + 4, 66 * s2, 12 * s2, 0.22);
        V.obj('saw', 'objs', `saw:${wd}`, BX('sawbench', [-84, -64, 66, 8]), c => A.sawbench(c, 0, 0, s2, 0, wd, 0, 'bench'), { x: SAW.x, y: SAW.y, sx: 1 + w, sy: 1 - w });
        V.obj('blade', 'objs', 'blade', BX('saw_blade', [-48, -24, 48, 24]), c => A.sawbench(c, 0, 0, s2, 0, 0, 0, 'saw'), { x: SAW.x + (A.PIV.saw[0] + slide) * s2, y: SAW.y + A.PIV.saw[1] * s2 * (1 - w), rot: RM ? 0 : Math.sin(t * 2) * 0.03, z: SAW.y + 0.5 }); } }); }
  // سوق الديرة
  { const w = wobW('stall', now);
    D.push({ z: STALL.y, d2: () => wob('stall', STALL.x, STALL.y, now, () => A.stall(cx, STALL.x, STALL.y, STALL.s, S.tier)),
      px: sprite('stall', `stall:${S.tier}`, BX('market', [-122, -104, 122, 14]), c => A.stall(c, 0, 0, STALL.s, S.tier), { x: STALL.x, y: STALL.y, sx: 1 + w, sy: 1 - w }, [STALL.x, STALL.y + 4, 110 * STALL.s, 18 * STALL.s, 0.22]) }); }
  if (S.tier >= 3 && !ISO) { const w = wobW('mill', now);
    D.push({ z: MILL.y, d2: () => wob('mill', MILL.x, MILL.y, now, () => A.windmill(cx, MILL.x, MILL.y, MILL.s, t, RM)),
      px: V => { V.shadow('mill', MILL.x, MILL.y + 4, 42 * MILL.s, 10 * MILL.s, 0.22);
        V.obj('mill', 'objs', 'mill', BX('windmill', [-34, -150, 34, 8]), c => A.windmill(c, 0, 0, MILL.s, 0, true, 'body'), { x: MILL.x, y: MILL.y, sx: 1 + w, sy: 1 - w });
        V.obj('sails', 'objs', 'sails', BX('windmill_sails', [-70, -70, 70, 70], MILL.s), c => A.windmill(c, 0, 0, MILL.s, 0, true, 'sails'), { x: MILL.x + A.PIV.mill[0] * MILL.s, y: MILL.y + A.PIV.mill[1] * MILL.s * (1 - w), rot: RM ? 0.3 : t * 0.9, z: MILL.y + 0.5 }); } }); }
  if (S.tier >= 4 && ISO) { const q = RM ? 0 : Math.floor(t * 6) % 12, pv = IA.pivot.market, x1 = STALL.x + pv[0], y1 = STALL.y + pv[1] + 4, x0 = x1 - 11.2 * EX.x, y0 = y1 - 11.2 * EX.y;
    D.push({ z: STALL.y + 1, d2: () => A.bunting(cx, x0, y0, x1, y1, t), px: V => V.obj('bunting', 'objs', 'bunt:' + q, [x0 - x1 - 8, Math.min(y0, y1) - y1 - 12, 8, Math.max(y0, y1) - y1 + 40], c => A.bunting(c, x0 - x1, y0 - y1, 0, 0, q / 6), { x: x1, y: y1, z: STALL.y + 1 }) }); }
  if (S.tier >= 4 && !ISO) { const q = RM ? 0 : Math.floor(t * 6) % 12;
    D.push({ z: STALL.y - 120, d2: () => A.bunting(cx, STALL.x - 100, STALL.y - 104, STALL.x + 100, STALL.y - 104, t),
      px: V => V.obj('bunting', 'objs', 'bunt:' + q, [-106, -112, 106, -60], c => A.bunting(c, -100, -104, 100, -104, q / 6), { x: STALL.x, y: STALL.y, z: STALL.y - 120 }) }); }
  // palms sway by skewing the whole tree from its base (no re-draw); a tap shakes the crown
  SCN.palms.forEach(([x, y, s2], i) => { const k = RM ? 0 : kickK('palm' + i, now, 900);
    D.push({ z: y, d2: () => A.palm(cx, x, y, s2, t, SWAY, k),
      px: sprite('palm' + i, 'palm:' + s2, PALM_BOX(s2), c => A.palm(c, 0, 0, s2, 0, 0, 0), { x, y, skx: -(Math.sin(t * 1.3 + x * 0.01) * 4 * SWAY + Math.sin(k * 18) * k * 10) / (110 * s2) }, [x + 14 * s2, y + 2, 40 * s2, 10 * s2, 0.18]) }); });
  SCN.bushes.forEach(([x, y, s2], i) => D.push({ z: y, d2: () => A.bush(cx, x, y, s2), px: sprite('bush' + i, 'bush:' + s2, [-28 * s2, -32 * s2, 28 * s2, 4], c => A.bush(c, 0, 0, s2), { x, y }, [x, y + 2, 22 * s2, 7 * s2, 0.15]) }));
  SCN.rocks.forEach(([x, y, s2], i) => D.push({ z: y, d2: () => A.rock(cx, x, y, s2), px: sprite('rock' + i, 'rock:' + s2, [-17 * s2, -18 * s2, 17 * s2, 4], c => A.rock(c, 0, 0, s2), { x, y }, [x, y + 2, 14 * s2, 5 * s2, 0.15]) }));
  S.deco.forEach((o, i) => D.push({ z: o.y, d2: () => o.k === 'palm' ? A.palm(cx, o.x, o.y, 0.6, t, SWAY) : o.k === 'rock' ? A.rock(cx, o.x, o.y, 0.9) : flowerOn(cx, o.x, o.y, t),
    px: o.k === 'palm' ? sprite('deco' + i, 'palm:0.6', PALM_BOX(0.6), c => A.palm(c, 0, 0, 0.6, 0, 0, 0), { x: o.x, y: o.y, skx: -Math.sin(t * 1.3 + o.x * 0.01) * 4 * SWAY / 66 }, [o.x + 8, o.y + 2, 24, 6, 0.18])
      : o.k === 'rock' ? sprite('deco' + i, 'rock:0.9', [-16, -17, 16, 4], c => A.rock(c, 0, 0, 0.9), { x: o.x, y: o.y }, [o.x, o.y + 2, 13, 4.5, 0.15])
      : sprite('deco' + i, 'flower:' + (Math.floor(o.x) % 3), [-12, -28, 12, 4], c => flowerOn(c, 0, 0, 0, Math.floor(o.x) % 3), { x: o.x, y: o.y, skx: -Math.sin(t * 2 + o.x) * 2 * SWAY / 16 }, [o.x, o.y + 2, 10, 3, 0.15]) }));
  // villagers bob while they wait; their need bubbles float above
  const VH = ISO ? Math.round(IA.size.villager_0[1] * IA.anchor.villager_0[1] * 1.1) + 4 : 74;
  if (!(ISO && CITY)) S.orders.forEach((o, i) => { const v = VILL[i]; if (!o) return; const w = wobW('vill' + i, now), items = Object.keys(o.need), ok = canFill(o), bw = 18 + items.length * 30, bob = Math.sin(t * 2 + i) * 2;
    D.push({ z: v.y, d2: () => { wob('vill' + i, v.x, v.y, now, () => A.villager(cx, v.x, v.y, 1.1, i, t, true)); A.needBubble(cx, v.x, v.y - VH, items, ok); },
      px: V => { V.shadow('vill' + i, v.x, v.y + 2, 16 * 1.1, 5 * 1.1, 0.2);
        V.obj('vill' + i, 'objs', 'vill' + i, BX('villager_' + i, [-22, -76, 22, 6], 1.1), c => A.villager(c, 0, 0, 1.1, i, -i / 2, true), { x: v.x, y: v.y, sx: 1 + w, sy: (1 - w) * (1 + bob / 60) });
        V.obj('need' + i, 'objs', `need:${items.join(',')}:${ok}`, [-bw / 2 - 4, -38, bw / 2 + 4, 8], c => A.needBubble(c, 0, 0, items, ok), { x: v.x, y: v.y - VH - bob, z: v.y + 0.5 }); } }); });
  // Saqqour: one sprite, alive through transforms — breathing, blinking, head tilt, hop / wing-hop, roof-to-roof flights
  { const sp = saqPos(now), pose = saqLife.fly ? 'jump' : fx.saqPose, hop = saqLife.fly ? 0 : fx.saqHop, blink = saqLife.blink > 0 && pose === 'idle';
    const H = A.hopShape(hop), br = RM ? 0 : Math.sin(t * 2.4) * 0.025, F = saqLife.fly, gy = F ? F.a.y + (F.b.y - F.a.y) * Math.min(1, (now - F.t0) / F.dur) : sp.y;
    D.push({ z: sp.y + 400, d2: () => A.saqqor(cx, sp.x, sp.y, 0.85, pose, t, hop, RM, { blink: saqLife.blink > 0, tilt: saqLife.tilt }),
      px: V => { V.shadow('saq', sp.x, gy + 2, 22 * 0.85 * (1 - H.lift / 90) * (F ? 0.7 : 1), 6 * 0.85, F ? 0.12 : 0.24);
        V.obj('saq', 'objs', `saq:${pose}:${blink ? 1 : 0}`, [-44, -80, 44, 6], c => A.saqqor(c, 0, 0, 0.85, pose, 0, 0, true, { blink }), { x: sp.x, y: sp.y - H.lift, rot: RM ? 0 : saqLife.tilt, sx: 1 + H.sq - br, sy: 1 - H.sq + br, z: sp.y + 400 }); } }); }
  if (CITY) for (const o of CITY.items(now, t)) D.push(o);
  return D;
}
// ---------- Canvas 2D renderer (fallback; also used with ?renderer=2d) ----------
function draw2d(now, t) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const phase = dayPhase();
  const drift = RM ? 0 : t * 6;
  if (ISO) { cx.fillStyle = '#4E8B36'; cx.fillRect(0, 0, cssW, cssH); } else {
  A.sky(cx, cssW, cssH, phase);
  A.farIsland(cx, ((cssW * 0.15 + drift * 0.3) % (cssW + 200)) - 100, cssH * 0.22, 0.8);
  A.farIsland(cx, ((cssW * 0.8 + drift * 0.2) % (cssW + 200)) - 100, cssH * 0.3, 0.6);
  for (let i = 0; i < 5; i++) A.cloud(cx, ((i * 260 + drift * (0.6 + i * 0.15)) % (cssW + 300)) - 150, 40 + i * 37 % 120, 0.7 + (i % 3) * 0.2, 0.85); }
  cx.setTransform(dpr * cam.s, 0, 0, dpr * cam.s, dpr * cam.ox, dpr * cam.oy);
  groundOn(cx);
  if (!A.hasImg('island')) for (const [x, y] of SCN.tufts) A.grassTuft(cx, x, y, t, SWAY);
  if (!RM) { cx.save(); cx.globalAlpha = 0.07; cx.fillStyle = '#123'; for (let i = 0; i < 2; i++) { const x = ISO ? ((t * 14 + i * 1300) % 2800) - 200 : ((t * 14 + i * 600) % 1500) - 150; cx.beginPath(); cx.ellipse(x, ISO ? 620 + i * 380 : 380 + i * 180, ISO ? 220 : 150, ISO ? 60 : 40, 0, 0, 7); cx.fill(); } cx.restore(); }
  for (const r of ringList()) A.ring(cx, r.x, r.y, r.r, r.state, t);
  if (glow) A.glowTarget(cx, glow.x, glow.y, glow.r, t);
  sceneItems(now, t).sort((a, b) => a.z - b.z).forEach(o => o.d2());
  for (const f of fx.flights) if (f.on && f.x != null) { cx.save(); cx.translate(f.x, f.y); cx.scale(1 / f.sq, f.sq); A.icon(cx, f.kind, 0, 0, 1.4); cx.restore(); }
  if (ISO) skyLife(t, (k, x, y, s, a) => { cx.save(); cx.globalAlpha = a; if (k === 'cloud') A.cloud(cx, x, y, s, 0.9); else drawBird(cx, x, y, s); cx.restore(); });
  for (const p of fx.puffs) A.puff(cx, p.x, p.y, p.k);
  for (const p of fx.parts) A.particle(cx, p, p.k);
  for (const p of fx.pops) A.popup(cx, p.x, p.y, p.txt, p.k, p.kind);
  if (CITY) CITY.overlay2d(cx, cssW, cssH, t, () => cx.setTransform(dpr * cam.s, 0, 0, dpr * cam.s, dpr * cam.ox, dpr * cam.oy));
  const gold = CITY ? 0 : goldOf(phase);
  if (gold > 0) { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = `rgba(255,150,60,${0.1 * gold})`; cx.fillRect(0, 0, cssW, cssH); }
}
const PATHS = fb => [
  [[640, 722], [762, 600], [762, 452], [BARN.x - 8, BARN.y + 10]],                       // front gate → farmhouse door
  [[762, 522], [870, 525], [950, 540]],                                                  // → market
  [[762, 452], [Math.max(fb.x1, 600) + 14, 384], [fb.x0, 384], [MINE.x + 40, MINE.y + 10]], // behind the field → mine
  [[BARN.x + 60, BARN.y + 6], [COOP.x - 10, COOP.y + 10]]                                // → hen house
];
// painted island ground (art slot "island"): covers this world rectangle; when present it replaces the procedural
// island, cliff, shore and cobblestone paths (fields, canals, buildings and everything else still draw on top)
const GROUND_RECT = [30, 190, 1140, 640];
function groundOn(c) {
  if (ISO) { A.drawTiles(c, IA.ground); return; }   // the painted land already has its paths, fences and trees
  if (A.hasImg('island')) A.drawGround(c, GROUND_RECT); else A.island(c, ISL.cx, ISL.cy, ISL.rx, ISL.ry);
  const fb = fieldBox();   // the paths follow the field as it grows, so they stay procedural over the painted ground
  for (const p of PATHS(fb)) A.cobble(c, p, 30);
}
function ringList() {
  const fb = fieldBox();
  return [{ k: 'field', x: fb.cx, y: fb.y1 + 2, r: (fb.x1 - fb.x0) / 2 + 10, state: QE.skill('math.mul.arrays').ring },
    { k: 'stall', x: STALL.x, y: STALL.y + 6, r: 92, state: QE.skill('en.plural.s_es').ring },
    ...[['mine', MINE, 80], ['scale', SCALEP, 58], ['saw', SAW, 66]].map(([k, p, r]) => ({ k, x: p.x, y: p.y + 6, r, state: QE.skill(stationGen(k)).ring }))];
}
// ---------- PixiJS renderer ----------
const PART_BOX = [-12, -12, 12, 12];
function canalSegs() {
  if (ISO) {
    const F = ISOL.field, P = S.plots, cols = Math.max(...P.map(p => Math.round((p.gx - F.x) / F.step))) + 1, hs = F.size / 2, g = (F.step - F.size) / 2;
    const xL = F.x - hs - g, xR = F.x + (cols - 1) * F.step + hs + g, yB = F.y + hs + g, yF = F.y - F.step - hs, P2 = (a, b) => { const q = ISOP(a, b); return [q.x, q.y]; };
    const segs = [[P2(...ISOL.well), P2(ISOL.well[0], yB), P2(xL, yB)], [P2(xL, yB), P2(xR, yB)]];
    for (let k = 1; k < cols; k++) { const gx = F.x + (k - 0.5) * F.step; segs.push([P2(gx, yB), P2(gx, yF)]); }
    segs.push([P2(xL, F.y - F.step / 2), P2(xR, F.y - F.step / 2)]);
    return segs;
  }
  const P = S.plots, fb = fieldBox(), top = Math.min(...P.map(p => p.y)) - 12, bot = Math.max(...P.map(p => p.y + p.h)) + 2;
  const xs = [...new Set(P.map(p => p.x))].sort((a, b) => a - b), rowsY = [...new Set(P.map(p => p.y))].sort((a, b) => a - b);
  const segs = [[[WELL.x, WELL.y + 8], [WELL.x, top], [xs[0] - 6, top]]];
  if (WELL.x < xs[xs.length - 1] + 106) segs.push([[WELL.x, top], [xs[xs.length - 1] + 106, top]]);
  for (let k = 1; k < xs.length; k++) { const gx = xs[k] - PLOT_GAP / 2; segs.push([[gx, top], [gx, bot]]); }
  for (let k = 1; k < rowsY.length; k++) { const gy = rowsY[k] - PLOT_GAP / 2; segs.push([[xs[0] - 6, gy], [xs[xs.length - 1] + 106, gy]]); }
  return segs;
}
// ---------- renderer choice: PixiJS (WebGL) first; Canvas 2D when asked (?renderer=2d), when WebGL is missing, or on any failure ----------
async function pickRenderer() {
  const want = new URLSearchParams(location.search).get('renderer');
  let off = false; try { off = sessionStorage.getItem('dm_px_off') === '1'; } catch (e) {}
  if (want !== '2d' && !off) {
    try {
      const { createPixiView } = await import('./pixi-view.js?v=2');
      resize();
      PX = await Promise.race([createPixiView(cv, { A, w: cssW, h: cssH, dpr, onLost: () => { try { sessionStorage.setItem('dm_px_off', '1'); } catch (e) {} fallback2d(); } }),
        new Promise((_, no) => setTimeout(() => no(new Error('pixi timeout')), 9000))]);
      // no GPU (Pixi chose its own canvas backend): our tested Canvas 2D renderer is the better fallback
      if (PX && !/^web(gl|gpu)/i.test(PX.app.renderer.name || '')) { console.info('[ديرتي] no WebGL → Canvas 2D'); fallback2d(); return; }
    } catch (e) { console.warn('[ديرتي] PixiJS unavailable → Canvas 2D', e); PX = null; }
  }
  if (!PX) { cx = cv.getContext('2d'); if (!cx) fallback2d(); }
  document.documentElement.dataset.renderer = PX ? 'pixi' : '2d';
  resize();
}
function fallback2d() {
  if (PX) { try { PX.destroy(); } catch (e) {} PX = null; }
  const n = document.createElement('canvas'); n.id = 'cv'; n.setAttribute('aria-label', cv.getAttribute('aria-label') || '');
  cv.replaceWith(n); cv = n; bindInput(cv); cx = cv.getContext('2d');
  document.documentElement.dataset.renderer = '2d'; resize();
}
function drawPixi(now, t) {
  const V = PX; V.begin(cam, dpr);
  const phase = dayPhase(), drift = RM ? 0 : t * 6;
  if (ISO && !V._iso) {   // shadows are baked into the iso renders: keep the drawn ones only for Saqqour and things in flight
    const sh = V.shadow.bind(V); V.shadow = (slot, ...a) => (slot === 'saq' || /^[fpqo]\d/.test(slot)) ? sh(slot, ...a) : null; V._iso = true; }
  if (ISO) {
    V.rect('sky', 'bg', 0, 0, cssW, cssH, 0x4E8B36, 1);
    for (const [k, tx, ty, tw, th] of IA.ground) { const im = A.img(k); if (im) V.image('g:' + k, 'ground', im.img || im, tx, ty, tw, th); }
    if (!RM) for (let i = 0; i < 2; i++) V.inst('cshadow' + i, 'ground', 'cshadow', [-150, -40, 150, 40], c => { c.fillStyle = '#123'; c.beginPath(); c.ellipse(0, 0, 150, 40, 0, 0, 7); c.fill(); }, { x: ((t * 14 + i * 1300) % 2800) - 200, y: 620 + i * 380, sx: 1.5, sy: 1.5, alpha: 0.07 });
  } else {
  // sky (re-drawn every 2 s; time of day moves slowly) + far islands + clouds, in screen space
  V.obj('sky', 'bg', `sky:${Math.floor(Date.now() / 2000)}:${cssW}x${cssH}`, [0, 0, cssW, cssH], c => A.sky(c, cssW, cssH, phase), { x: 0, y: 0 });
  [[0.15, 0.22, 0.8, 0.3], [0.8, 0.3, 0.6, 0.2]].forEach(([fx0, fy, s2, sp], i) => V.inst('far' + i, 'bg', 'far:' + s2, [-80 * s2, -24 * s2, 80 * s2, 74 * s2], c => A.farIsland(c, 0, 0, s2), { x: ((cssW * fx0 + drift * sp) % (cssW + 200)) - 100, y: cssH * fy }));
  for (let i = 0; i < 5; i++) { const s2 = 0.7 + (i % 3) * 0.2; V.inst('cloud' + i, 'bg', 'cloud:' + s2, [-72 * s2, -36 * s2, 72 * s2, 36 * s2], c => A.cloud(c, 0, 0, s2, 0.85), { x: ((i * 260 + drift * (0.6 + i * 0.15)) % (cssW + 300)) - 150, y: 40 + i * 37 % 120 }); }
  // the island ground (baked once per field size), swaying grass tufts, drifting cloud shadows
  const fb = fieldBox();
  V.obj('ground', 'ground', `ground:${fb.x0}:${fb.x1}:${A.hasImg('island') ? 'art' : 'p'}`, [20, 180, 1180, 880], c => groundOn(c), { x: 0, y: 0, z: 0 });
  if (!A.hasImg('island')) SCN.tufts.forEach(([x, y], i) => V.inst('tuft' + i, 'ground', 'tuft', [-10, -14, 10, 2], c => A.grassTuft(c, 0, 0, 0, 0), { x, y, skx: -Math.sin(t * 2 + x * 0.05) * 2 * SWAY / 12 }));
  if (!RM) for (let i = 0; i < 2; i++) V.inst('cshadow' + i, 'ground', 'cshadow', [-150, -40, 150, 40], c => { c.fillStyle = '#123'; c.beginPath(); c.ellipse(0, 0, 150, 40, 0, 0, 7); c.fill(); }, { x: ((t * 14 + i * 600) % 1500) - 150, y: 380 + i * 180, alpha: 0.07 });
  }
  // kid-facing rings + the Next Glow target
  for (const r of ringList()) { const pulse = r.state === 'glow' ? 0.55 + 0.45 * Math.sin(t * 3) : 1;
    V.obj('ring:' + r.k, 'rings', `ring:${r.state}:${Math.round(r.r)}`, [-r.r - 28, -r.r * 0.38 - 40, r.r + 28, r.r * 0.38 + 28], c => A.ring(c, 0, 0, r.r, r.state, Math.PI / 6), { x: r.x, y: r.y, alpha: r.state === 'glow' ? 0.6 + 0.4 * pulse : 1 }); }
  if (glow) { const p = 0.5 + 0.5 * Math.sin(t * 4), rr = glow.r;
    V.obj('glow', 'rings', `glow:${rr}`, [-rr - 34, -rr * 0.4 - 34, rr + 34, rr * 0.4 + 34], c => A.glowTarget(c, 0, 0, rr - 3, Math.PI / 8), { x: glow.x, y: glow.y, sx: (rr + p * 6) / (rr + 3), sy: (rr + p * 6) / (rr + 3), alpha: 0.5 + 0.5 * p }); }
  // everything that stands on the ground, depth-sorted by its feet
  for (const o of sceneItems(now, t)) o.px(V);
  // flights (squash on the arc + a small shadow on the ground under them), puffs, particles, popups
  fx.flights.forEach((f, i) => { if (!f.on || f.x == null) return; const id = f.id || (f.id = 'f' + (++flightSeq));
    V.shadow(id, f.gx, f.gy + 6, 10 * (1 - f.lift / 300), 4, 0.12);
    V.inst(id, 'fx', 'icon:' + f.kind, [-20, -20, 20, 20], c => A.icon(c, f.kind, 0, 0, 1.4), { x: f.x, y: f.y, sx: 1 / f.sq, sy: f.sq }); });
  if (ISO) { let n = 0; skyLife(t, (k, x, y, s, a) => { n++; if (k === 'cloud') V.inst('scl' + n, 'fx', 'cloud:1.6', [-120, -60, 120, 60], c => A.cloud(c, 0, 0, 1.6, 0.9), { x, y, sx: s / 1.6, sy: s / 1.6, alpha: a });
    else V.inst('bird' + n, 'fx', 'bird:' + (s > 0 ? 1 : 0), [-12, -8, 12, 8], c => drawBird(c, 0, 0, s > 0 ? 1 : -1), { x, y, alpha: a }); }); }
  fx.puffs.forEach(p => { const id = p.id || (p.id = 'p' + (++flightSeq)); V.inst(id, 'fx', 'puff', [-26, -18, 26, 12], c => A.puff(c, 0, 0, 0.35), { x: p.x, y: p.y, sx: 0.6 + p.k * 1.1, sy: 0.6 + p.k * 0.9, alpha: 1 - p.k }); });
  fx.parts.forEach(p => { const id = p.id || (p.id = 'q' + (++flightSeq)); V.inst(id, 'fx', `pt:${p.kind}:${p.c || ''}`, PART_BOX, c => A.particle(c, { kind: p.kind, c: p.c, x: 0, y: 0, rot: 0 }, 0.3), { x: p.x, y: p.y, rot: p.rot, alpha: 1 - Math.max(0, p.k - 0.6) / 0.4 }); });
  fx.pops.forEach(p => { const id = p.id || (p.id = 'o' + (++flightSeq)); V.obj(id, 'fx', `pop:${p.txt}:${p.kind}`, [-90, -24, 90, 20], c => A.popup(c, 0, 0, p.txt, 0, p.kind), { x: p.x, y: p.y - 30 * p.k, alpha: 1 - Math.max(0, p.k - 0.6) / 0.4 }); });
  const gold = goldOf(phase); if (gold > 0 && !CITY) V.rect('tint', 'fg', 0, 0, cssW, cssH, 0xFF963C, 0.1 * gold);
  if (CITY) CITY.overlayPixi(V, cssW, cssH, t);
  V.end();
}
let flightSeq = 0;
// iso sky life: three slow clouds high over the land and, now and then, a small flock of birds
function skyLife(t, put) {
  if (RM) return;
  for (let i = 0; i < 3; i++) put('cloud', ((t * (9 + i * 3) + i * 900) % 2900) - 250, 380 + i * 330, 1.8 + (i % 2) * 0.5, 0.22);
  const cyc = t % 38; if (cyc < 16) { const u = cyc / 16; for (let k = 0; k < 5; k++) put('bird', -150 + u * 2700 + Math.abs(k - 2) * -26, 520 + Math.floor(t / 38) % 3 * 160 + (k - 2) * 14 + Math.sin(t * 3 + k) * 4, Math.sin(t * 14 + k) > 0 ? 1 : -1, 0.85); }
}
function drawBird(c, x, y, f) { c.save(); c.translate(x, y); c.strokeStyle = '#2A1708'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-9, f > 0 ? -4 : 3); c.quadraticCurveTo(-4, f > 0 ? -7 : 1, 0, 0); c.quadraticCurveTo(4, f > 0 ? -7 : 1, 9, f > 0 ? -4 : 3); c.stroke(); c.restore(); }
const BARN_IN = { x: BARN.x, y: BARN.y - 40 };
function chickTick(t, dt) {
  if (chick.jump > 0) { chick.jump += dt * 2.6; if (chick.jump >= 1) chick.jump = 0; }
  chick.blink = Math.max(0, (chick.blink || 0) - dt);
  if (t > chick.blinkAt) { chick.blink = 0.14; chick.blinkAt = t + 2 + Math.random() * 3; }
  if (RM) return;
  if (chick.peck > 0) { chick.peck += dt * 2.2; if (chick.peck >= 1) { chick.peck = 0; if (Math.random() < 0.5) chick.peck = 0.001; } return; }
  if (t > chick.peckAt) { chick.peck = 0.001; chick.peckAt = t + 2.5 + Math.random() * 4; return; }
  chick.x += chick.vx * dt; if (chick.x > COOP.x + 50 || chick.x < COOP.x - 55) { chick.vx *= -1; chick.flip = chick.vx < 0; }
}
const camelPos = () => { const p = ISOP(-10, -76 + camel.g * 50); return p; };
function camelTap() { if (!RM) camel.jump = 0.001; sfx('tap.pop'); buzz(8); const p = camelPos(); burst('dust', p.x, p.y, 5, { v: 50, up: 30, life: 700 }); }
function saqTick(t, dt, now) {
  const L = saqLife;
  L.blink = Math.max(0, L.blink - dt);
  if (t > L.blinkAt) { L.blink = 0.13; L.blinkAt = t + 2.5 + Math.random() * 3.5; }
  if (RM) { L.tilt = 0; return; }
  if (t > L.tiltAt) { L.tiltTo = L.tiltTo ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.07 + Math.random() * 0.06); L.tiltAt = t + (L.tiltTo ? 1.2 : 3 + Math.random() * 4); }
  L.tilt += (L.tiltTo - L.tilt) * Math.min(1, dt * 8);
  if (t > L.hopAt && !L.fly && fx.saqHop === 0) { fx.saqHop = 0.001; fx.saqPose = 'jump'; fx.poseT = now - 1600; L.hopAt = t + 10 + Math.random() * 8; }
  // fly to another roof now and then (only while nothing else is going on)
  if (t > L.moveAt && !L.fly && $('prompt').hidden && !boardOpen) {
    const opts = PERCH.map((p, i) => i).filter(i => perchOK(i) && i !== S.perch);
    if (opts.length) flyPerch(opts[Math.floor(Math.random() * opts.length)]);
    L.moveAt = t + 35 + Math.random() * 25;
  }
}
function flyPerch(i) {
  const a = PERCH[S.perch] || PERCH[0], b = PERCH[i];
  S.perch = i; save();
  if (RM) return;
  saqLife.fly = { a, b, t0: performance.now(), dur: 1100 };
}
function saqPos(now) {
  const O = saqLife.orbit; if (O && now < O.end) { const a = (now - O.t0) / 650; return { x: O.x + Math.cos(a) * 90, y: O.y - 40 + Math.sin(a) * 34 }; }
  const F = saqLife.fly, pr = PERCH[S.perch] || PERCH[0];
  if (!F) return pr;
  const k = (now - F.t0) / F.dur;
  if (k >= 1) { saqLife.fly = null; fx.saqHop = 0.6; puff(F.b.x, F.b.y); return F.b; }
  const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  return { x: F.a.x + (F.b.x - F.a.x) * e, y: F.a.y + (F.b.y - F.a.y) * e - Math.sin(Math.PI * k) * 120 };
}
function flowerOn(c, x, y, t, col) { c.save(); c.translate(x, y); A.shadow(c, 0, 2, 10, 3, 0.15); c.strokeStyle = '#3f8f3a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(t * 2 + x) * 2 * SWAY, -16); c.stroke(); c.fillStyle = ['#FF6B9A', '#FFC93C', '#B57BFF'][col ?? (Math.floor(x) % 3)]; for (let i = 0; i < 5; i++) { const a = i * 1.256; c.beginPath(); c.arc(Math.cos(a) * 5, -18 + Math.sin(a) * 5, 4, 0, 7); c.fill(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -18, 3, 0, 7); c.fill(); c.restore(); }

// ---------- input: tap, swipe-to-harvest, drag-to-pan ----------
let ptr = null, ghost = null, decoMode = null;
const touches = new Map(); let pinch = null;
function zoomAt(z, sx, sy) {   // keep the world point under (sx, sy) where it is while the zoom changes
  const wpt = toWorld(sx, sy), a = availRect(), base = cam.s / cam.z;
  cam.z = Math.max(0.55, Math.min(1.8, z));
  const s2 = base * cam.z; cam.tpx = cam.px = sx - wpt.x * s2 - (a.w / 2 - (VIEW.x + VIEW.w / 2) * s2); cam.tpy = cam.py = sy - wpt.y * s2 - (a.h / 2 - (VIEW.y + VIEW.h / 2) * s2);
}
function bindInput(cv) {
if (ISO) {
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(cam.z * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  cv.addEventListener('pointerdown', e => { touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { const [a, b] = [...touches.values()], r = stage.getBoundingClientRect(); pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top }; ptr = null; } });
  cv.addEventListener('pointermove', e => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size === 2) { const [a, b] = [...touches.values()]; zoomAt(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, pinch.mx, pinch.my); } });
  const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) { if (pinch) ptr = null; pinch = null; } };
  cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
}
cv.addEventListener('pointerdown', e => {
  if (pinch) return;
  try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  const r = stage.getBoundingClientRect(), w = toWorld(e.clientX - r.left, e.clientY - r.top);
  const p = plotAt(w); ptr = { x: e.clientX, y: e.clientY, moved: false, harvest: !!(p && p.state === 'ripe'), sx: cam.tpx, sy: cam.tpy, got: 0 };
  if (ptr.harvest) ptr.got += harvest(p);
});
cv.addEventListener('pointermove', e => {
  if (!ptr || pinch) return;
  const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
  if (Math.hypot(dx, dy) > 8) ptr.moved = true;
  const r = stage.getBoundingClientRect(), w = toWorld(e.clientX - r.left, e.clientY - r.top);
  if (ptr.harvest) { const p = plotAt(w); if (p && p.state === 'ripe') ptr.got += harvest(p); }
  else if (ptr.moved) { cam.tpx = ptr.sx + dx; cam.tpy = ptr.sy + dy; cam.px = cam.tpx; cam.py = cam.tpy; }
});
cv.addEventListener('pointerup', e => {
  if (!ptr) return; const p0 = ptr; ptr = null;
  if (p0.harvest) { if (p0.got) after('harvest'); return; }
  if (p0.moved) return;
  const r = stage.getBoundingClientRect(); tap(toWorld(e.clientX - r.left, e.clientY - r.top));
});
cv.addEventListener('pointercancel', () => { ptr = null; });
}
bindInput(cv);
const plotAt = w => S.plots.find(p => ISO ? Math.abs(w.x - p.cx) / (p.w / 2 + 8) + Math.abs(w.y - p.cy + 8) / (p.h / 2 + 14) <= 1 : (w.x >= p.x - 6 && w.x <= p.x + p.w + 6 && w.y >= p.y - 30 && w.y <= p.y + p.h + 6));
const near = (w, o, rx, ry) => Math.abs(w.x - o.x) < rx && w.y < o.y + 20 && w.y > o.y - ry;
// iso: tap anywhere on the rendered building (its sprite rectangle, trimmed of shadow), classic: the old reach
const HIT = (w, o, key, rx, ry, s = 1) => { if (!ISO || !IA.size[key]) return near(w, o, rx, ry); const [x0, y0, x1, y1] = BX(key, null, s, 0); return w.x > o.x + x0 * 0.85 && w.x < o.x + x1 * 0.75 && w.y > o.y + y0 && w.y < o.y + Math.max(14, y1 * 0.5); };
function tap(w) {
  if (!$('prompt').hidden) return;
  if (decoMode) return placeDeco(w);
  const pr = saqPos(performance.now());
  if (near(w, pr, 40, 90)) return greet();
  if (Math.abs(w.x - chick.x) < 22 && w.y < chick.y + 10 && w.y > chick.y - 40) { chickTap(); if (S.coop.egg || (!S.coop.fedAt && S.inv.wheat > 0)) coopTap(); return; }
  if (ISO) { const cp = camelPos(); if (Math.abs(w.x - cp.x) < 40 && w.y < cp.y + 10 && w.y > cp.y - 95) return camelTap();
    for (const h of hens) { const hp = ISOP(h.gx, h.gy); if (Math.abs(w.x - hp.x) < 20 && w.y < hp.y + 8 && w.y > hp.y - 38) { h.peck = 0.001; sfx('chicken.cluck'); buzz(8); burst('feather', hp.x, hp.y - 14, 3, { v: 60, up: 40, life: 900 }); return; } }
    if (CITY && CITY.tap(w)) return; }
  const p = plotAt(w);
  if (p) {
    if (p.state === 'empty') return plant(p);
    if (p.state === 'growing') return toast(`القمح قاعد يكبر… باقي ${ar(Math.ceil((p.dur - (Date.now() - p.at)) / 1000))} ثانية`);
    return;
  }
  if (HIT(w, COOP, 'coop', 80, 100)) { squash('coop'); return coopTap(); }
  if (HIT(w, MINE, 'mine', 80, 110)) { squash('mine'); return station('mine'); }
  if (HIT(w, SCALEP, 'scale', 62, 100)) { squash('scale'); return station('scale'); }
  if (HIT(w, SAW, 'sawbench', 72, 84)) { squash('saw'); return station('saw'); }
  if (!CITY) for (let i = 0; i < VILL.length; i++) if (S.orders[i] && HIT(w, VILL[i], 'villager_' + i, 34, 110, 1.1)) { squash('vill' + i); return showOrder(i); }
  if (HIT(w, BARN, 'barn', 95, 150)) { fx.squash.barn = 1; squash('barn'); sfx('tap.pop'); return toast(`المخزن: ${ar(S.inv.wheat)} قمح، ${ar(S.inv.egg)} بيض (${ar(invCount())} من ${ar(S.cap)})، ${ar(S.inv.iron)} حديد، ${ar(S.inv.wood)} خشب` + (CITY ? CITY.store() : '')); }
  if (HIT(w, WELL, 'well', 40, 70)) { squash('well'); puff(WELL.x, WELL.y - 16); sfx('pond.splash'); return; }
  if (POND && ((w.x - POND.x) / (POND.rx + 8)) ** 2 + ((w.y - POND.y) / (POND.ry + 8)) ** 2 < 1) { kick('pond'); burst('dust', w.x, w.y, 0); sfx('pond.splash'); buzz(8); return; }
  for (let i = 0; i < SCN.palms.length; i++) { const [x, y, s2] = SCN.palms[i]; if (ISO ? HIT(w, { x, y }, 'palm', 0, 0, s2) : Math.hypot(w.x - x, (w.y - (y - 100 * s2)) * 1.3) < 60 * s2 || (Math.abs(w.x - x) < 14 && w.y < y && w.y > y - 100 * s2)) return palmTap(i); }
  if (S.tier >= 3 && HIT(w, MILL, 'windmill', 40, 150)) { squash('mill'); sfx('tap.pop'); return; }
  if (HIT(w, STALL, 'market', 80, 120)) { squash('stall'); sfx('tap.pop'); for (let i = 0; i < VILL.length; i++) if (S.orders[i]) return showOrder(i); }
}
function greet() {
  cheer('wave'); squash('saq'); sfx('saq.hello'); buzz(10);
  const n = nextGlow(), hi = ['هلا والله!', 'يا هلا!', 'أهلين يا بطل!'][Math.floor(Math.random() * 3)];
  toast(hi + ' ' + n.text); if (n.at) focus(n.at.x, n.at.y); say([{ t: n.text }]);
}
function chickTap() { if (!RM) chick.jump = 0.001; chick.flip = !chick.flip; chick.vx = -chick.vx; sfx('chicken.cluck'); buzz(8); burst('feather', chick.x, chick.y - 14, 3, { v: 60, up: 40, life: 900 }); }
function palmTap(i) {
  const [x, y, s2] = SCN.palms[i]; kick('palm' + i); sfx('palm.rustle'); buzz(8);
  burst('leaf', x, y - 108 * s2, 7, { v: 110, up: 30, g: 120, life: 1400, spread: Math.PI * 2, a0: 0, c: Math.random() < 0.5 ? '#3E9B47' : '#7CC25B' });
}

// ---------- the prompt: one card that every inline mini-game uses ----------
let promptAPI = null;
function openPrompt(q, opt, api) {
  const P = $('prompt');
  $('pTitle').textContent = opt.title; $('pIcon').innerHTML = opt.icon || '';
  $('pText').textContent = q.prompt; $('pText').dir = 'auto';
  $('pHint').hidden = true;
  let tries = 0, done = false;
  const O = $('pOpts'); O.innerHTML = '';
  q.options.forEach((o, i) => {
    const b = document.createElement('button'); b.textContent = o; b.dir = 'auto';
    b.onclick = () => {
      if (done || b.classList.contains('soft')) return;
      tries++;
      if (i === q.answer) {
        done = true; b.classList.add('ok'); sfx((opt.snd || 'plant') + '.ok');
        api.answer(q, true, tries); QE.record(q, true, tries); countAnswer(tries === 1); b.classList.add('pop');
        setTimeout(() => { closePrompt(); api.complete({ ok: tries === 1, tries, q }); }, RM ? 150 : 550);
      } else {
        b.classList.add('soft'); sfx('wrong.soft');   // gentle: no buzzer, no "wrong" screen
        api.answer(q, false, tries);
        if (tries === 1) { api.hint(q); hint(q.hint); cheer('point'); }
        else { hint(`شوف معي: الجواب «${q.right}». اضغطه وكمّل — وبيرجع لك سؤال مثله بعدين.`); [...O.children][q.answer].classList.add('show'); }
      }
    };
    O.appendChild(b);
  });
  document.body.classList.add('prompting'); $('callout').classList.add('hide');
  P.hidden = false; promptAPI = { q, cancel: () => { closePrompt(); api.complete({ ok: false, cancelled: true, tries }); } };
  placePrompt(opt.anchor);
  if (YOUNG.includes(S.grade) && S.settings.voice !== false) say(q.say);
  P.querySelector('#pOpts button').focus({ preventScroll: true });
}
function hint(text) { const h = $('pHint'); h.hidden = false; h.querySelector('p').textContent = text; if (phone()) placePrompt(); }
function placePrompt(anchor) {
  const P = $('prompt'); anchor = anchor || P._a; P._a = anchor;
  if (phone()) { P.style.left = P.style.top = ''; P.style.position = ''; if (anchor) setTimeout(() => focus(anchor.x + (anchor.w || 0) / 2, anchor.y + (anchor.h || 0) / 2), 40); return; }
  // beside its object (seed sack next to the field, crate label next to the villager), inside the stage,
  // trying left / right / above / below and keeping the object — and its diegetic seed array — uncovered
  const st = stage.getBoundingClientRect(), m = 12, pw = P.offsetWidth, ph = P.offsetHeight;
  const o = anchor ? (() => { const a = toScreen(anchor.x, anchor.y), b = toScreen(anchor.x + (anchor.w || 0), anchor.y + (anchor.h || 0)); return { l: a.x, t: a.y, r: b.x, b: b.y }; })() : { l: st.width / 2, t: st.height / 2, r: st.width / 2, b: st.height / 2 };
  const cy = Math.max(m, Math.min(st.height - ph - m, (o.t + o.b) / 2 - ph / 2)), cxm = Math.max(m, Math.min(st.width - pw - m, (o.l + o.r) / 2 - pw / 2));
  const cand = [{ x: o.l - pw - 24, y: cy }, { x: o.r + 24, y: cy }, { x: cxm, y: o.t - ph - 24 }, { x: cxm, y: o.b + 24 }]
    .map(c => ({ x: Math.max(m, Math.min(st.width - pw - m, c.x)), y: Math.max(m, Math.min(st.height - ph - m, c.y)) }))
    .map(c => ({ ...c, cover: Math.max(0, Math.min(c.x + pw, o.r) - Math.max(c.x, o.l)) * Math.max(0, Math.min(c.y + ph, o.b) - Math.max(c.y, o.t)) }));
  const best = cand.sort((p, q) => p.cover - q.cover)[0];
  P.style.position = 'fixed'; P.style.left = st.left + best.x + 'px'; P.style.top = st.top + best.y + 'px';
}
function closePrompt() { document.body.classList.remove('prompting'); $('prompt').hidden = true; ghost = null; promptAPI = null; if (V) V.stop(); refreshAll(); }
$('pClose').onclick = () => promptAPI && promptAPI.cancel();
$('pSay').onclick = () => { if (promptAPI) { $('pSay').classList.add('on'); say(promptAPI.q.say); setTimeout(() => $('pSay').classList.remove('on'), 1600); } };
addEventListener('keydown', e => { if (e.key === 'Escape' && promptAPI) promptAPI.cancel(); });

// an inline mini-game = GameShell + the prompt
function play({ id, gen, rush, title, icon, anchor, onQ, snd }) {
  const shell = new GameShell({
    id,
    onStart(ctx, api) {
      const q = QE.next({ gen, grade: S.grade, exam: S.settings.exam, rush });
      if (q.source === 'sandbox' && !S.sandbox) { S.sandbox = true; toast('خلّصت أسئلة هالمرحلة! زيّن ديرتك، وولي أمرك يقدر يفتح حزم جديدة'); }
      onQ && onQ(q);
      sfx(snd + '.open'); openPrompt(q, { title, icon, anchor, snd }, api);
    }
  });
  return shell.start({ grade: S.grade }).then(r => { if (CITY && r && !r.cancelled) CITY.award(gen); return r; });
}

// ---------- actions ----------
const SV = { seed: '<svg viewBox="0 0 24 24"><path d="M6 20c0-8 4-14 12-16-1 8-6 14-12 16z" fill="#9BD27A"/><path d="M6 20c3-5 6-8 10-11"/></svg>', crate: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="14" rx="2" fill="#E0A458"/><path d="M3 12h18M8 15h8"/></svg>' };
async function plant(p) {
  const i = S.plots.indexOf(p);
  // ديرتي = مكان البناء والصرف: الأسئلة كلها في الجزر. هنا الزرع مباشر
  if (CITY) p._next = { rows: 2 + Math.floor(Math.random() * 3), cols: 3 + Math.floor(Math.random() * 3) };
  const r = CITY ? { ok: false, free: true } : await play({ id: 'patchwork', gen: 'math.mul.arrays', snd: 'plant', title: 'كيس البذور', icon: SV.seed, anchor: (() => { const fb = fieldBox(); return { x: fb.x0, y: fb.y0 - 30, w: fb.x1 - fb.x0, h: fb.y1 - fb.y0 + 30 }; })(),
    onQ: q => { const rr = Math.max(1, Math.min(4, q.render.rows)), cc = Math.max(1, Math.min(6, q.render.cols)); ghost = q.mode === 'inverse' ? { i, rows: rr, pile: Math.min(30, q.render.rows * q.render.cols) } : { i, rows: rr, cols: cc }; p._next = { rows: rr, cols: cc }; } });
  if (r.cancelled) return;
  p.state = 'growing'; p.at = Date.now(); p.dur = S.gold > 0 ? 1000 : growDur(); p.g = 0; Object.assign(p, p._next); delete p._next;
  if (S.gold > 0) { S.gold--; pop(p.x + p.w / 2, p.y, 'بذرة ذهبية!', 'star'); }
  squash('plot' + i); burst('dust', p.x + p.w / 2, p.y + p.h - 6, 5, { v: 60, up: 30, life: 600 });
  fly('seed', BARN_IN, { x: p.x + p.w / 2, y: p.y + p.h / 2 }, 3, () => { puff(p.x + p.w / 2, p.y + p.h); squash('plot' + i); });
  reward(r, p.x + p.w / 2, p.y); S.quest.plant++; after('plant');
}
function harvest(p) {
  const y = 3;
  if (invCount() + y > S.cap) { fx.squash.barn = 1; toast('المخزن ممتلئ — سلّم طلبات أو طوّر ديرتك'); return 0; }
  p.state = 'empty'; p.g = 0; S.inv.wheat += y; S.xp += 2;
  puff(p.x + p.w / 2, p.y + p.h); squash('plot' + S.plots.indexOf(p)); buzz(6);
  burst('leaf', p.x + p.w / 2, p.y + p.h / 2, 4, { v: 90, up: 70, c: '#F2C14E', life: 800 });
  fly('wheat', { x: p.x + p.w / 2, y: p.y + p.h / 2 }, BARN_IN, y, () => pop(BARN.x, BARN.y - 150, '+' + ar(y), 'wheat'));
  sfx('harvest'); save(); return y;
}
function coopTap() {
  if (S.coop.egg) {
    if (invCount() + 1 > S.cap) return toast('المخزن ممتلئ — سلّم طلبات أو طوّر ديرتك');
    S.coop.egg = false; S.coop.fedAt = null; S.inv.egg++; S.xp += 3;
    fly('egg', { x: COOP.x + 34, y: COOP.y - 6 }, BARN_IN, 1, () => pop(BARN.x, BARN.y - 150, '+' + ar(1), 'egg'));
    return after('collect');
  }
  if (S.coop.fedAt) return toast(`الدجاجة شبعانة، البيضة بعد ${ar(Math.ceil((EGG_MS - (Date.now() - S.coop.fedAt)) / 1000))} ثانية`);
  if (S.inv.wheat < 1) { toast('الدجاجة تبي قمح — احصد أو ازرع أول'); return launchFor('wheat'); }
  S.inv.wheat--; S.coop.fedAt = Date.now();
  fly('wheat', BARN_IN, { x: COOP.x, y: COOP.y - 20 }, 1, () => sfx('chomp'));
  after('feed');
}
const invCount = () => S.inv.wheat + S.inv.egg;
const canFill = o => o && Object.entries(o.need).every(([k, n]) => (S.inv[k] || 0) >= n);
async function deliver(i) {
  const o = S.orders[i]; if (!o || !canFill(o)) return;
  const v = VILL[i];
  const r = CITY ? { ok: false, free: true } : await play({ id: 'pack', gen: 'en.plural.s_es', rush: o.rush, snd: 'crate', title: o.rush ? 'طلب مستعجل: ملصق الصندوق' : 'ملصق الصندوق', icon: SV.crate, anchor: { x: v.x - 40, y: v.y - 110, w: 80, h: 120 } });
  if (r.cancelled) return;
  for (const [k, n] of Object.entries(o.need)) S.inv[k] -= n;
  const coins = o.coins + (S.tier >= 4 ? TIERS[3].bonus : 0);
  squash('barn');
  fly('crate', BARN_IN, { x: v.x, y: v.y - 40 }, 1, () => { squash('vill' + i); squash('stall'); burst('spark', v.x, v.y - 60, 4, { v: 90, up: 60, life: 800 });
    fly('coin', { x: v.x, y: v.y - 60 }, () => elWorld($('stCoins').offsetParent ? $('stCoins') : $('stStars')), Math.min(6, Math.ceil(coins / 4)), () => { S.coins += coins; bump('stCoins'); refreshAll(); });
    pop(v.x, v.y - 100, '+' + ar(coins), 'coin');
  });
  if (o.rush) { S.gold++; toast('شكرًا! أخذت بذرة ذهبية تكبر بسرعة'); }
  reward(r, v.x, v.y - 80); S.quest.deliver++;
  S.orders[i] = null; setTimeout(() => { S.orders[i] = newOrder(); refreshAll(); save(); }, RM ? 300 : 2500);
  after('deliver');
}
function buyMissing(i) {
  const o = S.orders[i]; if (!o) return;
  const miss = Object.entries(o.need).map(([k, n]) => [k, Math.max(0, n - (S.inv[k] || 0))]).filter(([, n]) => n);
  const cost = miss.reduce((s, [k, n]) => s + n * PRICE[k], 0);
  if (S.coins < cost) return toast('عملاتك ما تكفي — جرّب تزرع أو تسلّم طلب ثاني');
  S.coins -= cost; for (const [k, n] of miss) S.inv[k] += n;
  const pr = PERCH[S.perch]; fly(miss[0][0], { x: pr.x, y: pr.y - 40 }, BARN_IN, 2); cheer('point');
  toast(`صقّور جاب لك الناقص بـ ${ar(cost)} عملة`); refreshAll(); save();
}
function reward(r, x, y) {
  if (r.free) { S.xp += 3; return; }
  S.xp += r.ok ? 6 : 3;
  if (r.ok) { S.stars++; bump('stStars'); pop(x, y - 20, '+' + ar(1), 'star'); cheer('cheer'); }
}
let combo = 0;
function countAnswer(first) { S.quest.answers++; combo = first ? combo + 1 : 0; if (first) { AUD.chime(combo); buzz(combo >= 3 ? [10, 30, 10] : 10); } }
function newOrder() {
  const n = S.seq++;
  const pool = S.tier >= 1 ? ['wheat', 'egg'] : ['wheat'];
  const need = { wheat: 2 + (n % 3) };
  if (n % 2 === 0) need.egg = 1 + (n % 4 === 0 ? 1 : 0);
  const coins = need.wheat * 4 + (need.egg || 0) * 7 + 3;
  const rush = S.settings.rush && !S.orders.some(o => o && o.rush) && n % 3 === 0;
  return { id: 'o' + n, need, coins: rush ? coins * 2 : coins, rush };
}
const TIER_PTS = [null, { math: 1, english: 1 }, { math: 3, english: 3 }, { math: 5, english: 5 }];   // in the city: tier 2 / 3 / 4
async function upgrade() {
  const T = TIERS[S.tier];
  if (!T) return toast('ديرتك وصلت أعلى مستوى في هذي النسخة');
  const miss = Object.entries(T.cost).filter(([k, n]) => (k === 'coins' ? S.coins : S.inv[k] || 0) < n);
  if (miss.length) { showUpgrade(T, miss); return; }
  const pts = TIER_PTS[S.tier];
  if (CITY && pts) { if (!window.dmWallet.has(pts)) return CITY.gate(pts, 'tier:' + (S.tier + 1), 'تطوير ديرتك إلى «' + T.n + '»'); window.dmWallet.spend(pts, 'تطوير الديرة'); }
  for (const [k, n] of Object.entries(T.cost)) { if (k === 'coins') S.coins -= n; else S.inv[k] -= n; }
  S.tier++; syncPlots(); S.perch = S.tier - 1; S.cap += 10;
  sfx('upgrade'); cheer('cheer'); buzz([20, 40, 20]); const fb = fieldBox();
  for (const k of ['barn', 'coop', 'well', 'stall', 'mine', 'scale', 'saw', 'mill']) squash(k);
  for (let k = 0; k < 4; k++) burst('spark', fb.x0 + Math.random() * (fb.x1 - fb.x0), fb.y0 + Math.random() * (fb.y1 - fb.y0), 4, { v: 140, up: 90, life: 1000 });
  burst('spark', BARN.x, BARN.y - 110, 8, { v: 160, up: 100, life: 1100 });
  for (let k = 0; k < 6; k++) setTimeout(() => puff(fb.x0 + Math.random() * (fb.x1 - fb.x0), fb.y0 + Math.random() * (fb.y1 - fb.y0)), k * 90);
  toast(`ديرتك صارت «${TIERS[S.tier - 1].n}»!`); after('upgrade');
}
function showUpgrade(T, miss) {
  // missing ingredients: each chip launches the mini-game that makes it, then a flight arc returns to «طوّر»
  const P = $('prompt'); $('pTitle').textContent = 'طوّر إلى «' + T.n + '»'; $('pIcon').innerHTML = '';
  $('pText').textContent = 'تحتاج:'; $('pHint').hidden = true;
  const O = $('pOpts'); O.innerHTML = '';
  for (const [k, n] of Object.entries(T.cost)) {
    const have = k === 'coins' ? S.coins : S.inv[k] || 0, b = document.createElement('button');
    b.textContent = `${NAMES[k]}: ${ar(Math.min(have, n))} / ${ar(n)}`; if (have >= n) b.classList.add('ok');
    else b.onclick = () => { closePrompt(); launchFor(k, true); };
    O.appendChild(b);
  }
  const pts = CITY && TIER_PTS[S.tier];
  if (pts) for (const k of ['math', 'english']) { const have = window.dmWallet.get()[k], b = document.createElement('button'); b.textContent = `${k === 'math' ? 'نقاط رياضيات' : 'نقاط إنجليزي'}: ${ar(Math.min(have, pts[k]))} / ${ar(pts[k])}`; if (have >= pts[k]) b.classList.add('ok'); else b.onclick = () => { closePrompt(); CITY.gate(pts, 'tier:' + (S.tier + 1), 'تطوير ديرتك'); }; O.appendChild(b); }
  document.body.classList.add('prompting'); $('callout').classList.add('hide');
  P.hidden = false; promptAPI = { cancel: closePrompt, q: { say: [] } }; { const fb = fieldBox(); placePrompt({ x: fb.x0, y: fb.y0, w: fb.x1 - fb.x0, h: fb.y1 - fb.y0 }); }
}
let returnTo = null;
function launchFor(kind, toUpgrade) {
  returnTo = toUpgrade ? 'upgrade' : null;
  if (kind === 'wheat') {
    const ripe = S.plots.find(p => p.state === 'ripe'); if (ripe) { focus(ripe.x, ripe.y); return toast('اسحب على القمح الذهبي عشان تحصده'); }
    const empty = S.plots.find(p => p.state === 'empty'); if (empty) return plant(empty);
    return toast('كل الأحواض مزروعة — انتظر شوي وتنضج');
  }
  if (kind === 'egg') return coopTap();
  if (kind === 'iron') return station('mine');
  if (kind === 'wood') return station('saw');
  if (kind === 'coins') { const i = S.orders.findIndex(canFill); if (i >= 0) return deliver(i); return station('scale'); }
}
function after(what) {
  if (returnTo === 'upgrade' && ['plant', 'harvest', 'feed', 'collect', 'deliver', 'mine', 'scale', 'saw'].includes(what)) { { const fb = fieldBox(); fly('star', { x: fb.cx, y: fb.cy }, () => elWorld($('btnUp')), 1); }; returnTo = null; }
  questCheck(); refreshAll(); save();
}

// ---------- the three board mini-games: same GameShell contract, supply flies back to ديرتي ----------
const stationGen = k => k === 'mine' ? 'math.mine.array' : k === 'scale' ? (['k1', 'p1', 'p2'].includes(S.grade) ? 'math.balance.add' : 'math.balance.mul') : 'math.saw.steps';
const SUPPLY_ICON = { iron: ICON_iron(), coin: ICON_coin(), wood: ICON_wood() };
function ICON_iron() { return '<svg viewBox="0 0 24 24"><path d="M3 17l3-9h12l3 9z" fill="#9AA7B4"/></svg>'; }
function ICON_coin() { return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#FFC93C"/></svg>'; }
function ICON_wood() { return '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="4" fill="#B7773F"/><ellipse cx="19" cy="12" rx="2.5" ry="4" fill="#E0B07A"/></svg>'; }
let boardOpen = false;
const ST_EVERY = { mine: 20000, saw: 20000, scale: 30000 }, ST_CAP = 4;
const stLoads = key => { S.st = S.st || {}; const t0 = S.st[key] || (S.st[key] = Date.now() - ST_EVERY[key]); return Math.min(ST_CAP, Math.floor((Date.now() - t0) / ST_EVERY[key])); };
function stationCollect(key) {
  const n = stLoads(key), pos = STATION[key], from = { x: pos.x, y: pos.y - 50 };
  if (!n) { const left = Math.ceil((ST_EVERY[key] - (Date.now() - S.st[key])) / 1000); squash(key); sfx('tap.pop');
    return toast(`${key === 'mine' ? 'المنجم' : key === 'saw' ? 'المنشرة' : 'الميزان'} يشتغل… ارجع بعد ${ar(left)} ثانية`); }
  S.st[key] = Date.now(); buzz(12); kick(key); squash(key);
  if (key === 'mine') { const k = 2 * n; S.inv.iron += k; S.inv.stone = (S.inv.stone || 0) + k; burst('chip', pos.x, pos.y - 40, 8, { v: 150, up: 80, c: '#C9B59A' }); fly('iron', from, BARN_IN, 3, () => { sfx('reward.iron'); pop(BARN.x, BARN.y - 150, '+' + ar(k), 'iron'); }); }
  if (key === 'saw') { const k = 2 * n; S.inv.wood += k; burst('dust', pos.x, pos.y - 44, 8, { v: 90, up: 40, g: 80, life: 900 }); fly('wood', from, BARN_IN, 3, () => { sfx('reward.wood'); pop(BARN.x, BARN.y - 150, '+' + ar(k), 'wood'); }); }
  if (key === 'scale') { const k = 3 * n; burst('spark', pos.x, pos.y - 66, 6, { v: 120, up: 70 }); fly('coin', from, () => elWorld($('stCoins').offsetParent ? $('stCoins') : $('stStars')), 3, () => { sfx('reward.coin'); S.coins += k; bump('stCoins'); refreshAll(); save(); }); pop(pos.x, pos.y - 90, '+' + ar(k), 'coin'); }
  S.xp += 2; after(key);
}
async function station(key) {
  if (CITY) return stationCollect(key);
  if (boardOpen || !$('prompt').hidden) return;
  boardOpen = true; closeDrawer();
  const pos = STATION[key];
  const ctx = { grade: S.grade, QE, RM, young: YOUNG.includes(S.grade) && S.settings.voice !== false,
    next: gen => { const q = QE.next({ gen, grade: S.grade, exam: S.settings.exam }); if (q.source === 'sandbox' && !S.sandbox) S.sandbox = true; return q; },
    say, sfx, cheer, icon: k => SUPPLY_ICON[k] || '', flip: () => (S.sawFlip = (S.sawFlip || 0) + 1), answered: first => countAnswer(first), buzz,
    firstTime: k => { S.seen = S.seen || {}; if (S.seen[k]) return false; S.seen[k] = 1; save(); return true; } };
  let r;
  try { r = await new GameShell(BOARD_GAMES[key]).start(ctx); } finally { boardOpen = false; }
  if (!r || r.cancelled) return;
  const from = { x: pos.x, y: pos.y - 50 };
  if (key === 'mine') { kick('mine'); squash('mine'); burst('chip', pos.x, pos.y - 40, 8, { v: 150, up: 80, c: '#C9B59A' }); burst('spark', pos.x + 20, pos.y - 50, 3, { v: 60, up: 50, c: '#E8F1FA' }); }
  if (key === 'scale') { kick('scale'); squash('scale'); burst('spark', pos.x, pos.y - 66, 6, { v: 120, up: 70 }); }
  if (key === 'saw') { kick('saw'); squash('saw'); burst('dust', pos.x, pos.y - 44, 8, { v: 90, up: 40, g: 80, life: 900 }); }
  buzz(12);
  if (CITY) CITY.award('math.' + key);
  if (key === 'mine') { const n = 3 + (r.ok ? 1 : 0); S.inv.iron += n; if (ISO) S.inv.stone = (S.inv.stone || 0) + 2; fly('iron', from, BARN_IN, 3, () => { sfx('reward.iron'); pop(BARN.x, BARN.y - 150, '+' + ar(n), 'iron'); }); }
  if (key === 'saw') { const n = 3 + (r.ok ? 1 : 0); S.inv.wood += n; fly('wood', from, BARN_IN, 3, () => { sfx('reward.wood'); pop(BARN.x, BARN.y - 150, '+' + ar(n), 'wood'); }); }
  if (key === 'scale') { const n = 6 + (r.ok ? 2 : 0); fly('coin', from, () => elWorld($('stCoins').offsetParent ? $('stCoins') : $('stStars')), 4, () => { sfx('reward.coin'); S.coins += n; bump('stCoins'); refreshAll(); save(); }); pop(pos.x, pos.y - 90, '+' + ar(n), 'coin'); }
  reward(r, pos.x, pos.y - 60); after(key);
}

// ---------- island map with lesson lanterns ----------
const VSKILLS = [['plant', 'الزراعة', 'الضرب بالمصفوفات', 'math.mul.arrays'], ['deliver', 'الصناديق', 'الجمع بـ s / es', 'en.plural.s_es'], ['mine', 'المنجم', 'بناء المصفوفات', 'math.mine.array'], ['scale', 'الميزان', 'العدد المجهول', null], ['saw', 'المنشرة', 'اكتشف الغلط', 'math.saw.steps']];
function openIslandMap() {
  closeDrawer();
  const skills = VSKILLS.map(([key, name, full, gen]) => { const sk = QE.skill(gen || stationGen('scale')); return { key, name, full: name + ' — ' + full, ...sk, s: sk.examReady ? 'ready' : sk.total.a ? 'lit' : 'off' }; });
  openMap({ grade: S.grade, gradeName: GRADES.find(g => g[0] === S.grade)[1], skills, goVillage });
}
function goVillage(key) {
  if (key === 'plant') { const p = S.plots.find(p => p.state === 'empty'); if (p) return plant(p); const fb = fieldBox(); focus(fb.cx, fb.cy); return toast('الأحواض مزروعة — احصد أول'); }
  if (key === 'deliver') { const i = S.orders.findIndex(canFill); if (i >= 0) return deliver(i); if (phone()) openDrawer(); return toast('جهّز طلب لأهل الديرة وبتطلع لك أسئلة الصناديق'); }
  const p = STATION[key]; focus(p.x, p.y); setTimeout(() => station(key), RM ? 0 : 450);
}

// ---------- decoration (free placement = ownership) ----------
$('btnDeco').onclick = () => { decoMode = decoMode ? null : 'flower'; $('btnDeco').setAttribute('aria-pressed', !!decoMode); $('decoTray').hidden = !decoMode; drawTray(); };
function drawTray() { $('decoTray').innerHTML = DECO.map(d => `<button data-k="${d.k}" class="${decoMode === d.k ? 'on' : ''}">${d.n}<br><small>${ar(d.cost)} عملة</small></button>`).join(''); $('decoTray').querySelectorAll('button').forEach(b => b.onclick = () => { decoMode = b.dataset.k; drawTray(); }); }
function placeDeco(w) {
  const hit = S.deco.findIndex(o => Math.hypot(o.x - w.x, o.y - w.y) < 22);
  if (hit >= 0) { const o = S.deco.splice(hit, 1)[0]; S.coins += DECO.find(d => d.k === o.k).cost; puff(o.x, o.y); refreshAll(); return save(); }
  const d = DECO.find(x => x.k === decoMode);
  const inIsland = ((w.x - ISL.cx) / ISL.rx) ** 2 + ((w.y - ISL.cy) / ISL.ry) ** 2 < 0.85;
  if (!inIsland || plotAt(w)) return toast('حطها على العشب');
  if (S.coins < d.cost) return toast('عملاتك ما تكفي');
  S.coins -= d.cost; S.deco.push({ k: d.k, x: w.x, y: w.y }); puff(w.x, w.y); sfx('sfxPop'); refreshAll(); save();
}
$('btnUp').onclick = upgrade;

// ---------- daily quest + streak (bonus only — play is never locked) ----------
function questCheck() {
  const Q = S.quest;
  if (Q.day !== dayKey()) Object.assign(Q, { day: dayKey(), plant: 0, deliver: 0, answers: 0, done: false, base: null });
  // في المدينة: «جاوب ١٠» = اجمع ١٠ نقاط اليوم من أسئلة الجزر
  if (CITY && window.dmWallet) { const e = window.dmWallet.get().earned || {}, tot = (e.math || 0) + (e.english || 0); if (Q.base == null) Q.base = tot; Q.answers = Math.max(Q.answers, tot - Q.base); }
  if (!Q.done && Q.plant >= 3 && Q.deliver >= 2 && Q.answers >= 10) {
    Q.done = true; S.stars += 3; bump('stStars');
    const yest = dayKey(Date.now() - 864e5), two = dayKey(Date.now() - 2 * 864e5);
    if (S.streak.last === yest) S.streak.n++;
    else if (S.streak.last === two && S.streak.freeze > 0) { S.streak.freeze--; S.streak.n++; toast('صقّور حفظ لك سلسلتك (حماية يوم)'); }
    else if (S.streak.last !== dayKey()) S.streak.n = 1;
    S.streak.last = dayKey(); if (S.streak.n % 7 === 0) S.streak.freeze = 1;
    sfx('sfxFanfare'); cheer('cheer'); toast(`خلّصت مهمة اليوم! +٣ نجوم — سلسلتك ${ar(S.streak.n)} يوم`); bump('stStreak');
    for (let k = 1; k <= Math.min(5, S.streak.n + 2); k++) setTimeout(() => AUD.chime(k), k * 120); buzz([15, 40, 15, 40, 30]);
  }
}

// ---------- Saqqour's single "Next Glow" ----------
function nextGlow() {
  const ripe = S.plots.find(p => p.state === 'ripe');
  if (ripe) return { text: 'القمح نضج! اسحب عليه بإصبعك عشان تحصده', at: { x: ripe.x + ripe.w / 2, y: ripe.y + ripe.h / 2, r: 60 } };
  if (S.coop.egg) return { text: 'فيه بيضة جاهزة — اضغط على القن', at: { x: COOP.x, y: COOP.y, r: 70 } };
  const oi = S.orders.findIndex(canFill);
  if (oi >= 0) return { text: `طلب ${VILL[oi].n} جاهز — اضغط عليها وسلّمه`, at: { x: VILL[oi].x, y: VILL[oi].y, r: 36 }, order: oi };
  const empty = S.plots.find(p => p.state === 'empty');
  if (empty) return { text: 'فيه حوض فاضي — اضغطه وازرع', at: { x: empty.x + empty.w / 2, y: empty.y + empty.h / 2, r: 60 } };
  if (!S.coop.fedAt && S.inv.wheat > 0) return { text: 'الدجاجة جوعانة — اضغط على القن وأكّلها قمح', at: { x: COOP.x, y: COOP.y, r: 70 } };
  const T = TIERS[S.tier]; if (T && Object.entries(T.cost).every(([k, n]) => (k === 'coins' ? S.coins : S.inv[k] || 0) >= n)) return { text: 'تقدر تطوّر ديرتك! اضغط «طوّر»', up: true };
  if (T) { const need = Object.entries(T.cost).find(([k, n]) => ['iron', 'wood', 'coins'].includes(k) && (k === 'coins' ? S.coins : S.inv[k]) < n);
    if (need) { const k = need[0] === 'iron' ? 'mine' : need[0] === 'wood' ? 'saw' : 'scale', p = STATION[k];
      return { text: k === 'mine' ? 'التطوير يبي حديد — روح منجم صقّور' : k === 'saw' ? 'التطوير يبي خشب — روح منشرة صقّور' : 'تبي عملات؟ جرّب ميزان صقّور', at: { x: p.x, y: p.y, r: 60 } }; } }
  const g = S.plots.filter(p => p.state === 'growing').sort((a, b) => (a.at + a.dur) - (b.at + b.dur))[0];
  if (g) return { text: 'القمح يكبر… زيّن ديرتك وأنت تنتظر', at: { x: g.x + g.w / 2, y: g.y + g.h / 2, r: 60 } };
  if (CITY) { const k = ['mine', 'saw', 'scale'].find(k => stLoads(k) >= 2); if (k) { const p = STATION[k]; return { text: k === 'mine' ? 'المنجم طلّع حديد وحجر — اضغطه واجمع' : k === 'saw' ? 'المنشرة جهّزت خشب — اضغطها واجمع' : 'الميزان جمع لك عملات — اضغطه', at: { x: p.x, y: p.y, r: 60 } }; }
    return { text: 'تبي تبني أكثر؟ روح الجزر، جاوب أسئلة واجمع نقاط وارجع', at: null }; }
  return { text: 'كمّل طلبات أهل الديرة', at: null };
}

// ---------- DOM: HUD, order board, quest ----------
const ICON = { iron: '<svg viewBox="0 0 24 24"><path d="M3 17l3-9h12l3 9z" fill="#9AA7B4"/></svg>', wood: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="8" rx="4" fill="#B7773F"/><ellipse cx="19" cy="12" rx="2.5" ry="4" fill="#E0B07A"/></svg>', wheat: '<svg viewBox="0 0 24 24"><path d="M12 22V8" stroke="#B98B2A"/><ellipse cx="12" cy="6" rx="3" ry="5" fill="#F2C14E"/><ellipse cx="8" cy="10" rx="2.5" ry="4" fill="#F2C14E" transform="rotate(-30 8 10)"/><ellipse cx="16" cy="10" rx="2.5" ry="4" fill="#F2C14E" transform="rotate(30 16 10)"/></svg>', egg: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="13" rx="6.5" ry="8.5" fill="#FFF6E5"/></svg>', coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#FFC93C"/></svg>' };
function refreshAll() {
  $('stCoins').querySelector('b').textContent = ar(S.coins);
  $('stStars').querySelector('b').textContent = ar(S.stars);
  $('stStreak').querySelector('b').textContent = ar(S.streak.n);
  if (CITY) { const wl = window.dmWallet.get(); $('stMath').querySelector('b').textContent = ar(wl.math); $('stEng').querySelector('b').textContent = ar(wl.english); $('tierName').dataset.lvl = CITY.level(); }
  $('tierName').textContent = CITY ? `${TIERS[S.tier - 1].n} · مستوى المدينة ${ar(CITY.level())}` : `${TIERS[S.tier - 1].n}، المخزن ${ar(invCount())}/${ar(S.cap)}`;
  const n = nextGlow(); glow = n.at; $('calloutText').textContent = n.text;
  $('callout').classList.toggle('hide', !$('prompt').hidden);
  $('btnUp').classList.toggle('ready', !!n.up);
  const goal = n.order >= 0 ? n.order : S.orders.findIndex(o => o);
  $('ordGoal').textContent = S.orders[goal] ? `الهدف: طلب ${VILL[goal].n}` : '';
  $('ordList').innerHTML = S.orders.map((o, i) => {
    if (!o) return `<div class="ord"><div class="who"><span class="av" style="background:${VILL[i].c}"></span>${VILL[i].n}<span class="tag">في الطريق…</span></div></div>`;
    const ok = canFill(o);
    const needs = Object.entries(o.need).map(([k, c]) => { const h = S.inv[k] || 0; return `<button class="need ${h < c ? 'short' : ''}" data-k="${k}" aria-label="${NAMES[k]} ${ar(Math.min(h, c))} من ${ar(c)}">${ICON[k]}${ar(Math.min(h, c))}/${ar(c)}</button>`; }).join('');
    const miss = Object.entries(o.need).reduce((s, [k, c]) => s + Math.max(0, c - (S.inv[k] || 0)) * PRICE[k], 0);
    return `<div class="ord ${i === goal ? 'goal' : ''} ${o.rush ? 'rush' : ''}" data-i="${i}">
      <div class="who"><span class="av" style="background:${VILL[i].c}"></span>${VILL[i].n}${o.rush ? '<span class="tag">مستعجل ×٢</span>' : ''}</div>
      <div class="needs">${needs}</div>
      <div class="row"><button class="btn ok" data-d="${i}" ${ok ? '' : 'disabled'}>سلّم</button>
      ${ok ? '' : `<button class="btn" data-b="${i}">صقّور يجيبه (${ar(miss)} ${ICON.coin.replace('<svg', '<svg style="width:18px;height:18px;vertical-align:-4px"')})</button>`}
      <span class="reward">${ICON.coin.replace('<svg', '<svg style="width:20px;height:20px"')}${ar(o.coins)}</span></div></div>`;
  }).join('');
  $('ordList').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { closeDrawer(); deliver(+b.dataset.d); });
  $('ordList').querySelectorAll('[data-b]').forEach(b => b.onclick = () => buyMissing(+b.dataset.b));
  $('ordList').querySelectorAll('.need.short').forEach(b => b.onclick = () => { closeDrawer(); launchFor(b.dataset.k); });
  const Q = S.quest;
  $('quest').innerHTML = `<div class="store" aria-label="المخزن">${['wheat', 'egg', 'iron', 'wood'].map(k => `<span title="${NAMES[k]}">${ICON[k]}${ar(S.inv[k] || 0)}</span>`).join('')}</div>مهمة اليوم ${Q.done ? '✓' : '(مكافأة نجوم)'}<div class="q"><span class="${Q.plant >= 3 ? 'done' : ''}">ازرع ${ar(Math.min(Q.plant, 3))}/٣</span><span class="${Q.deliver >= 2 ? 'done' : ''}">سلّم ${ar(Math.min(Q.deliver, 2))}/٢</span><span class="${Q.answers >= 10 ? 'done' : ''}">${CITY ? 'نقاط من الجزر' : 'جاوب'} ${ar(Math.min(Q.answers, 10))}/١٠</span></div>`;
}
function showOrder(i) { if (phone()) openDrawer(); const el = $('ordList').querySelector(`[data-i="${i}"]`); el && el.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' }); if (canFill(S.orders[i]) && !phone()) deliver(i); }
const openDrawer = () => { document.body.classList.add('drawer'); $('orders').classList.add('open'); $('ordTab').setAttribute('aria-expanded', 'true'); };
const closeDrawer = () => { document.body.classList.remove('drawer'); $('orders').classList.remove('open'); $('ordTab').setAttribute('aria-expanded', 'false'); };
$('ordTab').onclick = () => { if (!phone()) return; $('orders').classList.contains('open') ? closeDrawer() : openDrawer(); };
function bump(id) { const e = $(id); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
// رجوع: للصفحة اللي قبل إذا جا من داخل الموقع، وإلا للخريطة
$('hbBack').onclick = e => { let same = false; try { same = !!document.referrer && new URL(document.referrer).origin === location.origin && !/\/play\/slice\//.test(new URL(document.referrer).pathname); } catch (x) {} if (same && history.length > 1) { e.preventDefault(); history.back(); } };
$('callout').onclick = () => { const n = nextGlow(); if (n.at) focus(n.at.x, n.at.y); cheer('point'); say([{ t: n.text }]); if (n.up) $('btnUp').focus(); };
const openParentView = () => openParent({ S, QE, MODE_NAMES, save, refresh: refreshAll, grades: GRADES, REGISTRY, cloud: () => SYNC && SYNC.status(), reset: () => { localStorage.removeItem(KEY); location.reload(); } });
function setGrade(g) { S.grade = g; try { const s = JSON.parse(localStorage.getItem('nx_sel')) || {}; s.grade = S.grade; localStorage.setItem('nx_sel', JSON.stringify(s)); } catch (x) {} toast('غيّرت الصف — الأسئلة الجاية من منهج ' + GRADES.find(g => g[0] === S.grade)[1]); save(); }

// ---------- boot ----------
(async function boot() {
  await Promise.all([loadGens(), A.loadAssets(), pickRenderer()]);
  syncPlots();
  if (ISO) {
    [['مناهل', '#8E2F45'], ['مشاري', '#C8302E'], ['نوره', '#3D7DD8']].forEach(([n, c], i) => { const v = VILL[i]; v.n = n; v.c = c;
      Object.defineProperty(v, 'x', { get: () => (CITY && CITY.walkerPos(VILL_ID[i]) || STALL).x }); Object.defineProperty(v, 'y', { get: () => (CITY && CITY.walkerPos(VILL_ID[i]) || STALL).y }); });
    CITY = initCity({ S, L: ISOL, ISOP, A, IA, BX, ar, RM, toast, reserved: VILL_ID,
      onWalker: id => { const i = VILL_ID.indexOf(id); if (i < 0 || !S.orders[i]) return false; showOrder(i); return true; },
      oldOrder: id => { const i = VILL_ID.indexOf(id), o = i >= 0 && S.orders[i]; return o ? { items: Object.keys(o.need), ok: canFill(o) } : null; }, save: () => save(), refresh: () => refreshAll(), sfx, buzz, cheer, squash, puff, burst, pop, bump, focus, say, dayKey,
      play: o => play(o), saqPos: () => saqPos(performance.now()), saqCircle: (x, y, ms) => { const n = performance.now(); saqLife.orbit = { x, y, t0: n, end: n + ms }; },
      ctx: () => cx, dpr: () => dpr, beforeSheet: () => { closeDrawer(); if (promptAPI) promptAPI.cancel(); MENU && MENU.close(); } });
    document.body.classList.add('city');
    $('btnOrders').onclick = () => CITY.openOrders();
    const todBtn = $('btnTod'), setTodIc = m => { todBtn.querySelector('i').textContent = { auto: '🕰️', day: '☀️', sunset: '🌇', night: '🌙' }[m]; };
    setTodIc(CITY.tod()); todBtn.onclick = () => setTodIc(CITY.cycleTod());
    addEventListener('dm-wallet', () => { questCheck(); refreshAll(); }); addEventListener('storage', e => { if (e.key === 'dm_wallet') { questCheck(); refreshAll(); } });
  }
  for (let i = 0; i < 3; i++) if (S.orders[i] === undefined || S.orders[i] === null) S.orders[i] = newOrder();
  questCheck();
  SYNC = createSync({ getS: () => S, replaceS, save, toast, onChange: () => { requestAnimationFrame(resize); MENU && MENU.render(); } });
  SYNC.render(); SYNC.pull(); syncRule();
  MENU = initMenu({ S, GRADES, save, setGrade, openMap: () => CITY ? (location.href = '/world/#map') : openIslandMap(), openParent: openParentView, sync: SYNC, toast,
    setSound: on => { S.settings.sound = on; try { AU && AU.setMuted(!on); } catch (e) {} if (on) sfx('tap.pop'); save(); },
    setVoice: on => { S.settings.voice = on; if (!on && V) V.stop(); save(); },
    setHaptics: on => { S.settings.haptics = on; if (on) buzz(15); save(); },
    voiceOn: () => S.settings.voice !== false && (S.settings.voice || YOUNG.includes(S.grade)),
    beforeOpen: () => { closeDrawer(); if (promptAPI) promptAPI.cancel(); } });
  if (S.toastOnce) { setTimeout(() => toast(S.toastOnce), 600); delete S.toastOnce; save(true); }
  addEventListener('storage', e => { if (e.key === 'dm_kid' || /auth-token/.test(e.key || '')) SYNC.render(); });
  document.addEventListener('visibilitychange', () => { if (replacing) return; if (document.hidden) { clearTimeout(saveT); S.qe = QE.state(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (x) {} SYNC.push(); } else { SYNC.pull(); SYNC.render(); } });
  resize(); refreshAll(); save(true);
  if (location.hash === '#map' && !CITY) openIslandMap();
  if (CITY) CITY.arrive();
  addEventListener('resize', () => { resize(); if (!$('prompt').hidden && promptAPI) placePrompt(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); requestAnimationFrame(frame); } });
  requestAnimationFrame(frame);
  if (phone()) { updateCam(1); const n = nextGlow(); const fb = fieldBox(), tx = n.at ? n.at.x : fb.cx, ty = n.at ? n.at.y : fb.cy; if (ISO) focus((fb.cx + tx) / 2, (fb.cy + ty) / 2); else focus(tx, ty); }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
  if (TEST) window.__slice = { S, QE, cam, toScreen, plots: () => S.plots, nextGlow, prompt: () => promptAPI, station, STATION, openIslandMap, plant: i => { plant(S.plots[i]); return 1; }, menu: () => MENU, renderer: () => PX ? 'pixi' : '2d', pixi: () => PX, world: { chick, POND, PALMS: SCN.palms, saq: () => saqPos(performance.now()), COOP }, fx, city: () => CITY, wallet: () => window.dmWallet, upgrade, tap: (x, y) => tap({ x, y }) };   // for automated layout checks
})();
