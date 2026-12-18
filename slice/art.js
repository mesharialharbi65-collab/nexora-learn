// درس ومرح — art layer. Every visual goes through ART.<name>(ctx, ...).
// ASSET SLOT: put final sprites in ASSETS (url → loaded Image). When an image is present it is drawn
// instead of the procedural placeholder, at the same anchor (bottom-centre) and size.
export const ASSETS = {
  saqqor_idle: '/world/a/saqqor_idle-s.webp',     // existing mascot art (used now)
  saqqor_cheer: '/world/a/saqqor_cheer-s.webp',
  saqqor_point: '/world/a/saqqor_point-s.webp',
  saqqor_jump: '/world/a/saqqor_jump-s.webp',
  // ===== ASSET SLOTS — the 5 stations. Put a URL (transparent .webp, exported at 2× SIZES) and it replaces the drawing. =====
  plot: null,       // الحقول: one empty soil plot (plants are still drawn on top, in the child's array)
  market: null,     // سوق الديرة: the crate stall where orders are delivered
  mine: null,       // منجم صقّور
  scale: null,      // ميزان صقّور: base + post only — the beam & pans are drawn on top so they can tilt
  sawbench: null,   // منشرة صقّور
  // other slots
  barn: null, coop: null, chicken: null, windmill: null, crate: null
};
// world-unit size of each slot at scale 1 (anchor: bottom-centre). Export art at 2× these pixels.
export const SIZES = { plot: [108, 76], market: [170, 130], mine: [180, 120], scale: [130, 76], sawbench: [140, 90], barn: [190, 150], coop: [130, 100], windmill: [140, 200], crate: [40, 34] };
const IMG = {};
export function loadAssets() {
  return Promise.all(Object.entries(ASSETS).filter(([, u]) => u).map(([k, u]) => new Promise(r => {
    const im = new Image(); im.onload = () => { IMG[k] = im; r(); }; im.onerror = r; im.src = u;
  })));
}
export const hasImg = k => !!IMG[k];
// draws a final sprite if one was supplied for this slot; returns false so the procedural drawing runs otherwise
export function sprite(x, key, px, py, s = 1, top = false) {
  const im = IMG[key]; if (!im) return false;
  const [w, h] = SIZES[key] || [im.width / 2, im.height / 2];
  x.drawImage(im, px - w * s / 2, top ? py : py - h * s, w * s, h * s); return true;
}

export const C = { ink: '#2A1708', grass: '#8CCB5E', grass2: '#76B84B', dirt: '#B9814E', dirt2: '#9C6A3D', sand: '#F3D9A4', cliff: '#C98B52', cliff2: '#A86E3D',
  wheat: '#F2C14E', wheat2: '#D9A12B', sprout: '#5DBB4A', wood: '#B7773F', wood2: '#8E5A2C', roof: '#D9573B', roof2: '#B94430', wall: '#FBE9C8', stone: '#C9C1B4',
  water: '#5CC3E8', gold: '#FFC93C', teal: '#0E7C7B', cream: '#FFF8EA' };

const line = (x, w = 3) => { x.lineWidth = w; x.strokeStyle = C.ink; x.lineJoin = 'round'; x.lineCap = 'round'; };
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export function shadow(x, cx, cy, rx, ry, a = 0.2) { x.save(); x.fillStyle = `rgba(42,23,8,${a})`; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); x.restore(); }

// ---------- sky, parallax clouds, far hills, time-of-day ----------
export function sky(x, W, H, phase) {
  // phase 0..1: morning → noon → golden hour → back
  const g = x.createLinearGradient(0, 0, 0, H);
  const k = (Math.sin(phase * Math.PI * 2 - Math.PI / 2) + 1) / 2;          // 0 morning/evening, 1 noon
  const gold = phase > 0.55 && phase < 0.9 ? Math.sin((phase - 0.55) / 0.35 * Math.PI) : 0;
  g.addColorStop(0, mix('#BFE6FF', '#7CC8F2', k)); g.addColorStop(0.7, mix('#FFE7C2', '#D8F0FF', k));
  g.addColorStop(1, mix('#FFE0B0', '#EAF6FF', k));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (gold > 0) { x.fillStyle = `rgba(255,170,80,${0.18 * gold})`; x.fillRect(0, 0, W, H); }
}
export function cloud(x, cx, cy, s, a = 0.9) {
  x.save(); x.globalAlpha = a; x.fillStyle = '#fff';
  for (const [dx, dy, r] of [[0, 0, 26], [28, -8, 22], [-28, -4, 20], [52, 6, 16], [-50, 8, 14]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); x.fill(); }
  x.restore();
}
export function farIsland(x, cx, cy, s) {
  x.save(); x.globalAlpha = 0.55;
  x.fillStyle = '#9ccf86'; x.beginPath(); x.ellipse(cx, cy, 70 * s, 18 * s, 0, 0, 7); x.fill();
  x.fillStyle = '#d7a46c'; x.beginPath(); x.moveTo(cx - 70 * s, cy); x.quadraticCurveTo(cx, cy + 70 * s, cx + 70 * s, cy); x.fill();
  x.restore();
}
// ---------- the floating island plateau ----------
export function island(x, cx, cy, rx, ry) {
  // cliff (front face) with strata
  x.save();
  x.fillStyle = C.cliff; x.beginPath(); x.ellipse(cx, cy + 34, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.fill();
  x.beginPath(); x.moveTo(cx - rx * 0.92, cy + 20);
  x.bezierCurveTo(cx - rx * 0.6, cy + ry + 120, cx + rx * 0.6, cy + ry + 120, cx + rx * 0.92, cy + 20); x.fill();
  x.fillStyle = C.cliff2;
  for (let i = 0; i < 9; i++) { const a = -0.8 + i * 0.2, px = cx + Math.sin(a) * rx * 0.85; x.beginPath(); x.moveTo(px, cy + ry * 0.6); x.lineTo(px + 14, cy + ry * 0.6 + 50 + (i % 3) * 18); x.lineTo(px + 28, cy + ry * 0.62); x.fill(); }
  line(x, 4); x.beginPath(); x.ellipse(cx, cy + 34, rx, ry, 0, 0, Math.PI); x.stroke();
  // top
  const g = x.createRadialGradient(cx, cy - ry * 0.4, 40, cx, cy, rx);
  g.addColorStop(0, '#a3dc72'); g.addColorStop(1, C.grass2);
  x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.ellipse(cx, cy - ry * 0.08, rx * 0.97, ry * 0.9, 0, Math.PI, 0); x.fill();
  line(x, 4); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke();
  x.restore();
}
export function grassTuft(x, px, py, t, sway) {
  x.save(); x.strokeStyle = '#4f9a37'; x.lineWidth = 2.5; x.lineCap = 'round';
  for (let i = -1; i <= 1; i++) { const s = Math.sin(t * 2 + px * 0.05 + i) * 2 * sway; x.beginPath(); x.moveTo(px + i * 4, py); x.quadraticCurveTo(px + i * 5 + s, py - 6, px + i * 6 + s * 1.6, py - 12); x.stroke(); }
  x.restore();
}
// ---------- props ----------
export function palm(x, px, py, s, t, sway) {
  shadow(x, px + 10 * s, py + 2, 34 * s, 9 * s, 0.16);
  const bend = Math.sin(t * 1.3 + px * 0.01) * 4 * sway;
  x.save(); line(x, 3); x.fillStyle = '#A8733F';
  x.beginPath(); x.moveTo(px - 6 * s, py); x.quadraticCurveTo(px - 2 * s + bend / 2, py - 60 * s, px + bend, py - 110 * s); x.lineTo(px + 8 * s + bend, py - 108 * s); x.quadraticCurveTo(px + 6 * s + bend / 2, py - 60 * s, px + 6 * s, py); x.closePath(); x.fill(); x.stroke();
  const tx = px + 2 * s + bend, ty = py - 112 * s;
  x.fillStyle = '#3FA54A';
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + Math.sin(t + i) * 0.06 * sway;
    x.beginPath(); x.moveTo(tx, ty);
    x.quadraticCurveTo(tx + Math.cos(a) * 40 * s, ty + Math.sin(a) * 18 * s - 18 * s, tx + Math.cos(a) * 62 * s, ty + Math.sin(a) * 26 * s + 8 * s);
    x.quadraticCurveTo(tx + Math.cos(a) * 34 * s, ty + Math.sin(a) * 12 * s, tx, ty); x.fill(); x.stroke();
  }
  x.restore();
}
export function bush(x, px, py, s) {
  shadow(x, px, py + 2, 22 * s, 7 * s, 0.15);
  x.save(); line(x, 3); x.fillStyle = '#4DAA45';
  x.beginPath(); x.arc(px - 10 * s, py - 10 * s, 13 * s, 0, 7); x.arc(px + 8 * s, py - 12 * s, 15 * s, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#6cc35f'; x.beginPath(); x.arc(px + 4 * s, py - 17 * s, 7 * s, 0, 7); x.fill(); x.restore();
}
export function rock(x, px, py, s) {
  shadow(x, px, py + 2, 14 * s, 5 * s, 0.15);
  x.save(); line(x, 2.5); x.fillStyle = C.stone; x.beginPath(); x.ellipse(px, py - 6 * s, 14 * s, 9 * s, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(px - 4 * s, py - 10 * s, 5 * s, 2.5 * s, -0.3, 0, 7); x.fill(); x.restore();
}
// ---------- field plot ----------
export function plot(x, p, t, sway, ghost) {
  const { x: px, y: py, w, h } = p;
  shadow(x, px + w / 2, py + h + 3, w * 0.52, 8, 0.14);
  x.save();
  if (!IMG.plot) {
    line(x, 3); x.fillStyle = C.dirt; rr(x, px, py, w, h, 12); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(42,23,8,.18)'; x.lineWidth = 2;
    for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(px + 8, py + i * h / 4); x.lineTo(px + w - 8, py + i * h / 4); x.stroke(); }
  } else x.drawImage(IMG.plot, px, py, w, h);
  // plants laid out as the array the child planted
  if (p.state !== 'empty') {
    const r = p.rows || 2, c = p.cols || 3, grow = p.state === 'ripe' ? 1 : Math.min(1, p.g || 0);
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      const cx = px + (j + 0.5) * w / c, cy = py + (i + 0.75) * h / r;
      stalk(x, cx, cy, grow, p.state === 'ripe', t + i + j, sway, Math.min(1, 6 / (r * c) + 0.35));
    }
  }
  if (ghost) {   // the diegetic prompt: seeds shown as the array in the question (or a pile for "inverse")
    x.globalAlpha = 0.9;
    if (ghost.pile) {
      for (let k = 0; k < ghost.pile; k++) { const a = k * 2.4, rad = 3 + Math.sqrt(k) * 5; seed(x, px + w / 2 + Math.cos(a) * rad, py + h / 2 + Math.sin(a) * rad * 0.6); }
      x.setLineDash([6, 6]); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2;
      for (let i = 1; i < ghost.rows; i++) { x.beginPath(); x.moveTo(px + 6, py + i * h / ghost.rows); x.lineTo(px + w - 6, py + i * h / ghost.rows); x.stroke(); }
      x.setLineDash([]);
    } else for (let i = 0; i < ghost.rows; i++) for (let j = 0; j < ghost.cols; j++) seed(x, px + (j + 0.5) * w / ghost.cols, py + (i + 0.5) * h / ghost.rows);
    x.globalAlpha = 1;
  }
  x.restore();
}
function seed(x, a, b) { x.fillStyle = '#FFE9A8'; x.strokeStyle = C.ink; x.lineWidth = 1.6; x.beginPath(); x.ellipse(a, b, 4, 3, 0.4, 0, 7); x.fill(); x.stroke(); }
function stalk(x, cx, cy, g, ripe, t, sway, s) {
  const hgt = (8 + 26 * g) * s, sw = Math.sin(t * 2.2) * 3 * sway * g;
  x.save(); x.strokeStyle = ripe ? '#B98B2A' : C.sprout; x.lineWidth = 2.5; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + sw / 2, cy - hgt / 2, cx + sw, cy - hgt); x.stroke();
  if (g > 0.5) { x.fillStyle = ripe ? C.wheat : '#9BD27A'; x.strokeStyle = C.ink; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx + sw, cy - hgt - 4 * s, 4 * s, 8 * s, sw * 0.04, 0, 7); x.fill(); x.stroke(); }
  else { x.fillStyle = C.sprout; x.beginPath(); x.ellipse(cx + sw - 3, cy - hgt, 4, 2, -0.6, 0, 7); x.ellipse(cx + sw + 3, cy - hgt, 4, 2, 0.6, 0, 7); x.fill(); }
  x.restore();
}
// ---------- buildings ----------
export function barn(x, px, py, s, squash = 0) {
  shadow(x, px, py + 4, 92 * s, 20 * s);
  x.save(); x.translate(px, py); x.scale(1 + squash * 0.04, 1 - squash * 0.05); line(x, 3.5);
  x.fillStyle = '#C8452F'; x.beginPath(); x.moveTo(-80 * s, 0); x.lineTo(-80 * s, -70 * s); x.lineTo(0, -125 * s); x.lineTo(80 * s, -70 * s); x.lineTo(80 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.wall; rr(x, -30 * s, -62 * s, 60 * s, 62 * s, 6); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-30 * s, -62 * s); x.lineTo(30 * s, 0); x.moveTo(30 * s, -62 * s); x.lineTo(-30 * s, 0); x.stroke();
  x.fillStyle = '#7A3B23'; x.beginPath(); x.moveTo(-92 * s, -66 * s); x.lineTo(0, -138 * s); x.lineTo(92 * s, -66 * s); x.lineTo(80 * s, -60 * s); x.lineTo(0, -124 * s); x.lineTo(-80 * s, -60 * s); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.wall; x.beginPath(); x.arc(0, -92 * s, 11 * s, 0, 7); x.fill(); x.stroke();
  x.restore();
}
export function coop(x, px, py, s) {
  shadow(x, px, py + 4, 62 * s, 14 * s);
  x.save(); x.translate(px, py); line(x, 3);
  x.fillStyle = C.wood; rr(x, -44 * s, -48 * s, 88 * s, 48 * s, 6); x.fill(); x.stroke();
  x.fillStyle = C.roof; x.beginPath(); x.moveTo(-54 * s, -44 * s); x.lineTo(0, -82 * s); x.lineTo(54 * s, -44 * s); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#5a3418'; rr(x, -12 * s, -30 * s, 24 * s, 30 * s, 10 * s); x.fill(); x.stroke();
  // fence ring
  x.strokeStyle = C.wood2; x.lineWidth = 3;
  for (let i = -5; i <= 5; i++) { x.beginPath(); x.moveTo(i * 13 * s, 30 * s); x.lineTo(i * 13 * s, 14 * s); x.stroke(); }
  x.beginPath(); x.moveTo(-66 * s, 22 * s); x.lineTo(66 * s, 22 * s); x.stroke();
  x.restore();
}
export function chicken(x, px, py, s, t, happy, flip) {
  shadow(x, px, py + 2, 11 * s, 4 * s, 0.2);
  const hop = happy ? Math.abs(Math.sin(t * 8)) * 6 : Math.abs(Math.sin(t * 3)) * 1.5;
  x.save(); x.translate(px, py - hop); if (flip) x.scale(-1, 1); line(x, 2.2);
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -10 * s, 12 * s, 9 * s, 0, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.arc(9 * s, -18 * s, 6 * s, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#E5484D'; x.beginPath(); x.arc(9 * s, -25 * s, 3 * s, 0, 7); x.fill();
  x.fillStyle = C.gold; x.beginPath(); x.moveTo(14 * s, -18 * s); x.lineTo(19 * s, -16 * s); x.lineTo(14 * s, -14 * s); x.fill();
  x.fillStyle = C.ink; x.beginPath(); x.arc(11 * s, -19 * s, 1.3 * s, 0, 7); x.fill();
  x.restore();
}
export function well(x, px, py, s, t, still) {
  shadow(x, px, py + 4, 34 * s, 9 * s);
  x.save(); x.translate(px, py); line(x, 3);
  x.fillStyle = C.stone; x.beginPath(); x.ellipse(0, -14 * s, 30 * s, 12 * s, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = C.water; x.beginPath(); x.ellipse(0, -16 * s, 22 * s, 8 * s, 0, 0, 7); x.fill();
  if (!still) { const r = (t % 2) / 2; x.strokeStyle = `rgba(255,255,255,${0.8 * (1 - r)})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, -16 * s, 22 * s * r, 8 * s * r, 0, 0, 7); x.stroke(); }
  x.strokeStyle = C.ink; x.lineWidth = 3; x.beginPath(); x.moveTo(-24 * s, -16 * s); x.lineTo(-24 * s, -58 * s); x.moveTo(24 * s, -16 * s); x.lineTo(24 * s, -58 * s); x.stroke();
  x.fillStyle = C.roof; x.beginPath(); x.moveTo(-34 * s, -54 * s); x.lineTo(0, -74 * s); x.lineTo(34 * s, -54 * s); x.closePath(); x.fill(); x.stroke();
  x.restore();
}
export function stall(x, px, py, s, tier) {
  shadow(x, px, py + 4, 80 * s, 16 * s);
  if (sprite(x, 'market', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3);
  x.fillStyle = C.wood; rr(x, -70 * s, -34 * s, 140 * s, 34 * s, 6); x.fill(); x.stroke();
  x.strokeStyle = C.ink; x.beginPath(); x.moveTo(-62 * s, -34 * s); x.lineTo(-62 * s, -96 * s); x.moveTo(62 * s, -34 * s); x.lineTo(62 * s, -96 * s); x.stroke();
  const n = 7;
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? C.cream : (tier >= 4 ? '#0E7C7B' : C.roof); x.beginPath(); x.moveTo(-74 * s + i * 148 * s / n, -96 * s); x.lineTo(-74 * s + (i + 1) * 148 * s / n, -96 * s); x.lineTo(-74 * s + (i + 0.5) * 148 * s / n, -78 * s); x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = tier >= 4 ? '#0E7C7B' : C.roof; rr(x, -76 * s, -112 * s, 152 * s, 18 * s, 6); x.fill(); x.stroke();
  // goods on the counter
  x.fillStyle = C.wheat; x.beginPath(); x.ellipse(-36 * s, -38 * s, 14 * s, 7 * s, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -40 * s, 6 * s, 8 * s, 0, 0, 7); x.ellipse(12 * s, -40 * s, 6 * s, 8 * s, 0, 0, 7); x.fill(); x.stroke();
  x.restore();
}
export function windmill(x, px, py, s, t, still) {
  shadow(x, px, py + 4, 40 * s, 10 * s);
  x.save(); x.translate(px, py); line(x, 3);
  x.fillStyle = C.stone; x.beginPath(); x.moveTo(-28 * s, 0); x.lineTo(-18 * s, -110 * s); x.lineTo(18 * s, -110 * s); x.lineTo(28 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.roof; x.beginPath(); x.moveTo(-24 * s, -108 * s); x.lineTo(0, -138 * s); x.lineTo(24 * s, -108 * s); x.closePath(); x.fill(); x.stroke();
  x.translate(0, -112 * s); x.rotate(still ? 0.3 : t * 0.9);
  for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = C.cream; x.beginPath(); x.moveTo(0, 0); x.lineTo(8 * s, -66 * s); x.lineTo(-10 * s, -66 * s); x.lineTo(-4 * s, 0); x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = C.wood2; x.beginPath(); x.arc(0, 0, 6 * s, 0, 7); x.fill(); x.stroke();
  x.restore();
}
export function fence(x, a, b, c, d) {
  x.save(); x.strokeStyle = C.wood2; x.lineWidth = 4; x.lineCap = 'round';
  const n = Math.max(2, Math.round(Math.hypot(c - a, d - b) / 26));
  for (let i = 0; i <= n; i++) { const px = a + (c - a) * i / n, py = b + (d - b) * i / n; x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 20); x.stroke(); }
  x.beginPath(); x.moveTo(a, b - 14); x.lineTo(c, d - 14); x.moveTo(a, b - 6); x.lineTo(c, d - 6); x.stroke(); x.restore();
}
export function bunting(x, a, b, c, d, t) {
  x.save(); x.strokeStyle = C.ink; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2, Math.max(b, d) + 20, c, d); x.stroke();
  const cols = ['#E5484D', C.gold, '#2EC4F1', '#3DD68C'];
  for (let i = 1; i < 10; i++) { const u = i / 10, px = (1 - u) * (1 - u) * a + 2 * (1 - u) * u * (a + c) / 2 + u * u * c, py = (1 - u) * (1 - u) * b + 2 * (1 - u) * u * (Math.max(b, d) + 20) + u * u * d;
    x.fillStyle = cols[i % 4]; x.beginPath(); x.moveTo(px - 6, py); x.lineTo(px + 6, py); x.lineTo(px + Math.sin(t * 3 + i) * 2, py + 14); x.closePath(); x.fill(); x.stroke(); }
  x.restore();
}
export function villager(x, px, py, s, k, t, waiting) {
  const cols = [['#2E7D6B', '#F4C9A3'], ['#B5468B', '#E9B48A'], ['#3B6FB6', '#D9A47A']][k % 3];
  shadow(x, px, py + 2, 16 * s, 5 * s, 0.2);
  const b = Math.sin(t * 2 + k) * (waiting ? 2 : 1);
  x.save(); x.translate(px, py); line(x, 2.5);
  x.fillStyle = cols[0]; x.beginPath(); x.moveTo(-14 * s, 0); x.quadraticCurveTo(-16 * s, -40 * s - b, 0, -44 * s - b); x.quadraticCurveTo(16 * s, -40 * s - b, 14 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = cols[1]; x.beginPath(); x.arc(0, -54 * s - b, 11 * s, 0, 7); x.fill(); x.stroke();
  x.fillStyle = k === 1 ? '#3b2a4f' : '#fff'; x.beginPath(); x.arc(0, -58 * s - b, 12 * s, Math.PI, 0); x.fill(); x.stroke();
  x.fillStyle = C.ink; x.beginPath(); x.arc(-4 * s, -54 * s - b, 1.4 * s, 0, 7); x.arc(4 * s, -54 * s - b, 1.4 * s, 0, 7); x.fill();
  x.restore();
}
// icon bubble over a villager (icons only, no text on the canvas)
export function needBubble(x, px, py, items, ready) {
  const w = 18 + items.length * 30;
  x.save(); line(x, 2.5); x.fillStyle = ready ? '#E6FFF0' : '#fff'; rr(x, px - w / 2, py - 34, w, 30, 12); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(px - 6, py - 4); x.lineTo(px, py + 4); x.lineTo(px + 6, py - 4); x.fill(); x.stroke();
  items.forEach((it, i) => icon(x, it, px - w / 2 + 24 + i * 30, py - 19, 0.8));
  x.restore();
}
export function icon(x, kind, px, py, s = 1) {
  x.save(); x.translate(px, py); x.scale(s, s); line(x, 2);
  if (kind === 'wheat') { x.fillStyle = C.wheat; for (const a of [-0.35, 0, 0.35]) { x.save(); x.rotate(a); x.beginPath(); x.ellipse(0, -6, 4, 9, 0, 0, 7); x.fill(); x.stroke(); x.restore(); } x.strokeStyle = C.wheat2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 10); x.stroke(); }
  else if (kind === 'egg') { x.fillStyle = '#FFF6E5'; x.beginPath(); x.ellipse(0, 0, 8, 10, 0, 0, 7); x.fill(); x.stroke(); }
  else if (kind === 'coin') { x.fillStyle = C.gold; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff6'; x.beginPath(); x.arc(-3, -3, 3, 0, 7); x.fill(); }
  else if (kind === 'seed') { seed(x, 0, 0); seed(x, 7, 3); seed(x, -6, 4); }
  else if (kind === 'crate') { x.fillStyle = C.wood; rr(x, -11, -9, 22, 18, 3); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-11, 0); x.lineTo(11, 0); x.stroke(); x.fillStyle = C.cream; rr(x, -6, -5, 12, 7, 2); x.fill(); }
  else if (kind === 'iron') { x.fillStyle = '#9AA7B4'; x.beginPath(); x.moveTo(-11, 6); x.lineTo(-7, -6); x.lineTo(7, -6); x.lineTo(11, 6); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#D6E0EA'; x.fillRect(-5, -4, 9, 3); }
  else if (kind === 'wood') { x.fillStyle = '#B7773F'; rr(x, -12, -6, 24, 12, 6); x.fill(); x.stroke(); x.fillStyle = '#E0B07A'; x.beginPath(); x.ellipse(10, 0, 4, 6, 0, 0, 7); x.fill(); x.stroke(); }
  else if (kind === 'star') { x.fillStyle = C.gold; x.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.5 : 10, a = i * Math.PI / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); }
  x.restore();
}
// ---------- kid-facing 3-state ring: practice (dashed) · glow (pulsing gold) · crowned ----------
export function ring(x, px, py, r, state, t) {
  x.save();
  if (state === 'practice') { x.setLineDash([7, 7]); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(px, py, r, r * 0.38, 0, 0, 7); x.stroke(); }
  else {
    const p = state === 'glow' ? 0.55 + 0.45 * Math.sin(t * 3) : 1;
    x.shadowColor = C.gold; x.shadowBlur = 16 * p; x.strokeStyle = state === 'crowned' ? '#FFB300' : `rgba(255,201,60,${0.6 + 0.4 * p})`; x.lineWidth = 4;
    x.beginPath(); x.ellipse(px, py, r, r * 0.38, 0, 0, 7); x.stroke();
    if (state === 'crowned') { x.shadowBlur = 0; x.translate(px, py - r * 0.38 - 12); line(x, 2); x.fillStyle = C.gold; x.beginPath(); x.moveTo(-12, 6); x.lineTo(-12, -6); x.lineTo(-6, 0); x.lineTo(0, -9); x.lineTo(6, 0); x.lineTo(12, -6); x.lineTo(12, 6); x.closePath(); x.fill(); x.stroke(); }
  }
  x.restore();
}
// the "Next Glow" marker on the target of the next action
export function glowTarget(x, px, py, r, t) {
  x.save(); const p = 0.5 + 0.5 * Math.sin(t * 4);
  x.strokeStyle = `rgba(255,255,255,${0.5 + 0.5 * p})`; x.lineWidth = 4; x.shadowColor = '#fff'; x.shadowBlur = 18;
  x.beginPath(); x.ellipse(px, py, r + p * 6, (r + p * 6) * 0.4, 0, 0, 7); x.stroke(); x.restore();
}
// ---------- Saqqour: sprite (existing art) with breathing, hop, blink overlay ----------
export function saqqor(x, px, py, s, pose, t, hop, still) {
  const breathe = still ? 0 : Math.sin(t * 2.4) * 0.025;
  const y = py - (hop > 0 ? Math.sin(hop * Math.PI) * 26 : 0);
  const squash = hop > 0.85 ? (1 - hop) * 1.6 : 0;
  shadow(x, px, py + 2, 22 * s * (1 - (hop > 0 ? Math.sin(hop * Math.PI) * 0.3 : 0)), 6 * s, 0.22);
  const im = IMG['saqqor_' + pose] || IMG.saqqor_idle;
  x.save(); x.translate(px, y); x.scale(1 + squash * 0.2 - breathe, 1 - squash * 0.2 + breathe);
  if (im) { const h = 86 * s, w = h * im.width / im.height; x.drawImage(im, -w / 2, -h, w, h); }
  else { line(x, 2.5); x.fillStyle = '#8B5A2B'; x.beginPath(); x.ellipse(0, -30 * s, 20 * s, 26 * s, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#F3DDB5'; x.beginPath(); x.ellipse(0, -24 * s, 12 * s, 16 * s, 0, 0, 7); x.fill(); x.fillStyle = '#7d4ea0'; x.fillRect(-16 * s, -50 * s, 32 * s, 6 * s); }
  x.restore();
}
// ---------- juice ----------
export function puff(x, px, py, k) { x.save(); x.fillStyle = `rgba(230,205,160,${0.7 * (1 - k)})`; for (let i = 0; i < 5; i++) { const a = i * 1.26; x.beginPath(); x.arc(px + Math.cos(a) * 18 * k, py + Math.sin(a) * 6 * k - 4, 7 * (1 - k * 0.6), 0, 7); x.fill(); } x.restore(); }
export function popup(x, px, py, txt, k, kind) {
  x.save(); x.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4; const y = py - 30 * k;
  x.font = '800 18px Tajawal, sans-serif'; const w = x.measureText(txt).width + (kind ? 36 : 20);
  line(x, 2.5); x.fillStyle = '#fff'; rr(x, px - w / 2, y - 16, w, 30, 15); x.fill(); x.stroke();
  if (kind) icon(x, kind, px + w / 2 - 16, y - 1, 0.75);
  x.fillStyle = C.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(txt, px - (kind ? 8 : 0), y);
  x.restore();
}
function mix(a, b, k) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; }

// ---------- the three new stations ----------
export function mine(x, px, py, s, t) {
  shadow(x, px, py + 4, 80 * s, 16 * s);
  if (sprite(x, 'mine', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3.5);
  x.fillStyle = '#A9A094'; x.beginPath(); x.moveTo(-80 * s, 0); x.quadraticCurveTo(-70 * s, -70 * s, -20 * s, -88 * s); x.quadraticCurveTo(30 * s, -104 * s, 70 * s, -60 * s); x.quadraticCurveTo(88 * s, -30 * s, 80 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#c3bbb0'; x.beginPath(); x.ellipse(-30 * s, -66 * s, 22 * s, 10 * s, -0.3, 0, 7); x.fill();
  x.fillStyle = '#3a2a1c'; x.beginPath(); x.moveTo(-26 * s, 0); x.lineTo(-26 * s, -34 * s); x.quadraticCurveTo(0, -56 * s, 26 * s, -34 * s); x.lineTo(26 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = '#8E5A2C'; x.lineWidth = 6; x.beginPath(); x.moveTo(-28 * s, 0); x.lineTo(-28 * s, -38 * s); x.lineTo(28 * s, -38 * s); x.lineTo(28 * s, 0); x.stroke();
  const g = 0.5 + 0.5 * Math.sin(t * 3);
  x.fillStyle = `rgba(214,224,234,${0.6 + 0.4 * g})`; for (const [a, b] of [[44, -40], [-56, -30], [10, -74]]) { x.beginPath(); x.arc(a * s, b * s, 4 * s, 0, 7); x.fill(); }
  x.strokeStyle = C.ink; x.lineWidth = 2.5; x.fillStyle = '#7b8794'; rr(x, 34 * s, -14 * s, 34 * s, 14 * s, 4); x.fill(); x.stroke();
  x.restore();
}
export function scale(x, px, py, s, tilt) {
  shadow(x, px, py + 4, 60 * s, 12 * s);
  const art = sprite(x, 'scale', px, py, s);
  x.save(); x.translate(px, py); line(x, 3);
  if (!art) { x.fillStyle = C.wood2; rr(x, -26 * s, -8 * s, 52 * s, 10 * s, 4); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(0, -8 * s); x.lineTo(0, -66 * s); x.stroke(); }
  x.translate(0, -66 * s); x.rotate(tilt || 0);
  x.strokeStyle = C.ink; x.lineWidth = 4; x.beginPath(); x.moveTo(-56 * s, 0); x.lineTo(56 * s, 0); x.stroke();
  for (const sx of [-1, 1]) {
    x.lineWidth = 2; x.beginPath(); x.moveTo(sx * 52 * s, 0); x.lineTo(sx * 40 * s, 26 * s); x.moveTo(sx * 52 * s, 0); x.lineTo(sx * 64 * s, 26 * s); x.stroke();
    x.fillStyle = C.gold; x.beginPath(); x.ellipse(sx * 52 * s, 28 * s, 18 * s, 6 * s, 0, 0, 7); x.fill(); x.lineWidth = 2.5; x.stroke();
  }
  x.fillStyle = C.gold; x.beginPath(); x.arc(0, 0, 6 * s, 0, 7); x.fill(); x.stroke();
  x.restore();
}
export function sawbench(x, px, py, s, t, wood) {
  shadow(x, px, py + 4, 64 * s, 12 * s);
  if (sprite(x, 'sawbench', px, py, s)) { for (let i = 0; i < Math.min(4, wood || 0); i++) icon(x, 'wood', px - 70 * s + i * 4, py - 6 * s - i * 9 * s, 1.1 * s); return; }
  x.save(); x.translate(px, py); line(x, 3);
  x.strokeStyle = C.wood2; x.lineWidth = 6; x.beginPath(); x.moveTo(-40 * s, 0); x.lineTo(-30 * s, -30 * s); x.moveTo(-20 * s, 0); x.lineTo(-30 * s, -30 * s); x.moveTo(40 * s, 0); x.lineTo(30 * s, -30 * s); x.moveTo(20 * s, 0); x.lineTo(30 * s, -30 * s); x.stroke();
  line(x, 3); x.fillStyle = '#E0B07A'; rr(x, -62 * s, -42 * s, 124 * s, 14 * s, 5); x.fill(); x.stroke();
  x.save(); x.translate(10 * s, -54 * s); x.rotate(-0.25 + Math.sin(t * 2) * 0.03);
  x.fillStyle = '#D6E0EA'; x.beginPath(); x.moveTo(-34 * s, 0); x.lineTo(30 * s, -6 * s); x.lineTo(30 * s, 8 * s); x.lineTo(-34 * s, 8 * s); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.roof; rr(x, 28 * s, -10 * s, 18 * s, 20 * s, 5); x.fill(); x.stroke(); x.restore();
  for (let i = 0; i < Math.min(4, wood || 0); i++) { x.save(); x.translate(-70 * s + i * 4, -6 * s - i * 9 * s); icon(x, 'wood', 0, 0, 1.1 * s); x.restore(); }
  x.restore();
}
