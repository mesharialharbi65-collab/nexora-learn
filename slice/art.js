// درس ومرح — art layer. Every visual goes through ART.<name>(ctx, ...).
// ASSET SLOT: put final sprites in ASSETS (url → loaded Image). When an image is present it is drawn
// instead of the procedural placeholder, at the same anchor (bottom-centre) and size.
export const ASSETS = {
  saqqor_idle: '/world/a/saqqor_idle-s.webp',     // existing mascot art (used now)
  saqqor_cheer: '/world/a/saqqor_cheer-s.webp',
  saqqor_point: '/world/a/saqqor_point-s.webp',
  saqqor_jump: '/world/a/saqqor_jump-s.webp',
  saqqor_wave: '/world/a/saqqor_wave-s.webp',
  // ===== ASSET SLOTS — the 5 stations. Put a URL (transparent .webp, exported at 2× SIZES) and it replaces the drawing. =====
  plot: null,       // الحقول: one empty soil plot (plants are still drawn on top, in the child's array)
  market: null,     // سوق الديرة: the crate stall where orders are delivered
  mine: null,       // منجم صقّور
  scale: null,      // ميزان صقّور: base + post only — the beam & pans are drawn on top so they can tilt
  sawbench: null,   // منشرة صقّور
  // other slots
  barn: null, coop: null, chicken: null, windmill: null, crate: null,
  // moving parts + extra frames (optional): each replaces just that piece
  saqqor_idle_blink: null, chicken_blink: null, chicken_peck: null, scale_beam: null, windmill_sails: null, saw_blade: null
};
// world-unit size of each slot at scale 1 (anchor: bottom-centre). Export art at 2× these pixels.
export const SIZES = { plot: [108, 76], market: [170, 130], mine: [180, 120], scale: [130, 76], sawbench: [140, 90], barn: [190, 150], coop: [130, 100], windmill: [140, 200], crate: [40, 34],
  scale_beam: [150, 50], windmill_sails: [130, 130], saw_blade: [90, 26], chicken: [30, 32] };
const IMG = {};   // key → HTMLImageElement, or an atlas frame { img, sx, sy, sw, sh, width, height }
// Render flags: the PixiJS view bakes objects into textures without their shadows (it draws grounded shadow sprites itself).
export const FLAGS = { shadows: true };
// ---- art drop-in: art/manifest.json (optional). Single files and/or TexturePacker-style atlases (JSON "hash" or "array").
//   { "sprites": { "plot": "art/plot.webp", "market": { "src": "art/market.webp", "size": [170,130] } },
//     "atlases": [ "art/village.json" ] }                  ← frame names in the atlas = slot keys (e.g. "barn", "saqqor_idle")
export const MANIFEST = 'art/manifest.json';
async function loadManifest() {
  try {
    const r = await fetch(MANIFEST, { cache: 'no-cache' }); if (!r.ok) return [];
    const m = await r.json(), jobs = [];
    for (const [k, v] of Object.entries(m.sprites || {})) { if (!v) continue; ASSETS[k] = typeof v === 'string' ? v : v.src; if (v.size) SIZES[k] = v.size; }
    for (const url of m.atlases || []) jobs.push((async () => {
      const a = await (await fetch(url)).json(), base = url.replace(/[^/]*$/, '');
      const img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = base + a.meta.image; });
      const frames = Array.isArray(a.frames) ? a.frames.map(f => [f.filename, f]) : Object.entries(a.frames);
      for (const [name, f] of frames) { const k = name.replace(/\.(png|webp)$/i, ''), fr = f.frame; IMG[k] = { img, sx: fr.x, sy: fr.y, sw: fr.w, sh: fr.h, width: fr.w, height: fr.h }; }
    })().catch(() => {}));
    return jobs;
  } catch (e) { return []; }
}
export async function loadAssets() {
  const atlasJobs = await loadManifest();
  await Promise.all([...atlasJobs, ...Object.entries(ASSETS).filter(([k, u]) => u && !IMG[k]).map(([k, u]) => new Promise(r => {
    const im = new Image(); im.onload = () => { IMG[k] = im; r(); }; im.onerror = r; im.src = u;
  }))]);
}
export const hasImg = k => !!IMG[k];
export const img = k => IMG[k];
function drawIm(x, im, dx, dy, dw, dh) { if (im.img) x.drawImage(im.img, im.sx, im.sy, im.sw, im.sh, dx, dy, dw, dh); else x.drawImage(im, dx, dy, dw, dh); }
// draws a final sprite if one was supplied for this slot; returns false so the procedural drawing runs otherwise
export function sprite(x, key, px, py, s = 1, top = false) {
  const im = IMG[key]; if (!im) return false;
  const [w, h] = SIZES[key] || [im.width / 2, im.height / 2];
  drawIm(x, im, px - w * s / 2, top ? py : py - h * s, w * s, h * s); return true;
}
// centre-anchored variant for parts that rotate or slide (scale beam, windmill sails, saw blade)
function spriteC(x, key, px, py, s = 1) { const im = IMG[key]; if (!im) return false; const [w, h] = SIZES[key] || [im.width / 2, im.height / 2]; drawIm(x, im, px - w * s / 2, py - h * s / 2, w * s, h * s); return true; }

export const C = { ink: '#2A1708', grass: '#9FD064', grass2: '#7DB548', grass3: '#5E9A3A', dirt: '#B9814E', dirt2: '#9C6A3D', sand: '#F2D59C', sand2: '#E3BC7C', cliff: '#D9A066', cliff2: '#B97B45', cliff3: '#9A6236',
  mud: '#DDB487', mud2: '#C0905F', mud3: '#9E6F45', plaster: '#FFF2DA', clay: '#C8693F', clay2: '#A04F2C', leaf: '#3E9B47', leaf2: '#2D7A38', date: '#B5541F',
  wheat: '#F2C14E', wheat2: '#D9A12B', sprout: '#5DBB4A', wood: '#B7773F', wood2: '#8E5A2C', roof: '#D9573B', roof2: '#B94430', wall: '#FBE9C8', stone: '#C9C1B4',
  water: '#5CC3E8', gold: '#FFC93C', teal: '#0E7C7B', cream: '#FFF8EA' };

const line = (x, w = 3) => { x.lineWidth = w; x.strokeStyle = C.ink; x.lineJoin = 'round'; x.lineCap = 'round'; };
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export function shadow(x, cx, cy, rx, ry, a = 0.2) {
  if (!FLAGS.shadows) return;
  x.save(); x.fillStyle = `rgba(70,40,10,${a * 0.55})`; x.beginPath(); x.ellipse(cx, cy, rx * 1.18, ry * 1.25, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = `rgba(42,23,8,${a * 0.9})`; x.beginPath(); x.ellipse(cx, cy, rx * 0.72, ry * 0.6, 0, 0, Math.PI * 2); x.fill(); x.restore();
}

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
const PUFFS = [[0, 0, 26], [28, -8, 22], [-28, -4, 20], [52, 6, 16], [-50, 8, 14]];
export function cloud(x, cx, cy, s, a = 0.9) {
  x.save(); x.globalAlpha = a;
  x.fillStyle = '#F6DCC4'; for (const [dx, dy, r] of PUFFS) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s + 5 * s, r * s, 0, 7); x.fill(); }   // warm underside
  x.fillStyle = '#fff'; for (const [dx, dy, r] of PUFFS) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); x.fill(); }
  x.restore();
}
export function farIsland(x, cx, cy, s) {
  x.save(); x.globalAlpha = 0.55;
  x.fillStyle = '#B9D98A'; x.beginPath(); x.ellipse(cx, cy, 70 * s, 18 * s, 0, 0, 7); x.fill();
  x.fillStyle = '#E2B27C'; x.beginPath(); x.moveTo(cx - 70 * s, cy); x.quadraticCurveTo(cx, cy + 70 * s, cx + 70 * s, cy); x.fill();
  x.restore();
}
// ---------- the floating island plateau ----------
// seeded detail for the plateau (same every frame)
const ISLD = (() => { let k = 7; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; const out = { patches: [], dapples: [], strata: [] };
  for (let i = 0; i < 26; i++) out.patches.push([r() * 2 - 1, r() * 2 - 1, 30 + r() * 60, 10 + r() * 18, r() < 0.5]);
  for (let i = 0; i < 40; i++) out.dapples.push([r() * 2 - 1, r() * 2 - 1, 3 + r() * 5]);
  for (let i = 0; i < 4; i++) out.strata.push(0.18 + i * 0.2 + r() * 0.05);
  return out; })();
export function island(x, cx, cy, rx, ry) {
  x.save();
  // sandstone cliff (front face) with warm strata
  const cg = x.createLinearGradient(0, cy, 0, cy + ry + 130); cg.addColorStop(0, C.cliff); cg.addColorStop(1, C.cliff3);
  x.fillStyle = cg; x.beginPath(); x.ellipse(cx, cy + 34, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.fill();
  x.beginPath(); x.moveTo(cx - rx * 0.92, cy + 20);
  x.bezierCurveTo(cx - rx * 0.6, cy + ry + 120, cx + rx * 0.6, cy + ry + 120, cx + rx * 0.92, cy + 20); x.fill();
  x.save(); x.beginPath(); x.ellipse(cx, cy + 34, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.moveTo(cx - rx * 0.92, cy + 20); x.bezierCurveTo(cx - rx * 0.6, cy + ry + 120, cx + rx * 0.6, cy + ry + 120, cx + rx * 0.92, cy + 20); x.clip();
  x.strokeStyle = 'rgba(255,230,190,.35)'; x.lineWidth = 3;
  for (const f of ISLD.strata) { x.beginPath(); x.ellipse(cx, cy + 34 + f * 120, rx * (1 - f * 0.25), ry, 0, 0.15, Math.PI - 0.15); x.stroke(); }
  x.fillStyle = C.cliff2;
  for (let i = 0; i < 9; i++) { const a = -0.8 + i * 0.2, px = cx + Math.sin(a) * rx * 0.85; x.beginPath(); x.moveTo(px, cy + ry * 0.6); x.lineTo(px + 14, cy + ry * 0.6 + 50 + (i % 3) * 18); x.lineTo(px + 28, cy + ry * 0.62); x.fill(); }
  x.restore();
  line(x, 4); x.beginPath(); x.ellipse(cx, cy + 34, rx, ry, 0, 0, Math.PI); x.stroke();
  // sand rim, then the sunlit grass top (light from the top-left)
  x.fillStyle = C.sand; x.beginPath(); x.ellipse(cx, cy + 4, rx, ry, 0, 0, 7); x.fill();
  const g = x.createRadialGradient(cx - rx * 0.35, cy - ry * 0.55, 30, cx, cy, rx);
  g.addColorStop(0, '#C2E27E'); g.addColorStop(0.55, C.grass); g.addColorStop(1, C.grass2);
  x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy - 4, rx - 16, ry - 14, 0, 0, 7); x.fill();
  // layered grass: darker and lighter patches clipped to the lawn
  x.save(); x.beginPath(); x.ellipse(cx, cy - 4, rx - 16, ry - 14, 0, 0, 7); x.clip();
  for (const [u, v, w, h, dark] of ISLD.patches) { x.fillStyle = dark ? 'rgba(70,130,40,.22)' : 'rgba(225,245,160,.28)'; x.beginPath(); x.ellipse(cx + u * rx * 0.85, cy + v * ry * 0.8, w, h, 0, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,250,210,.35)'; for (const [u, v, r] of ISLD.dapples) { x.beginPath(); x.ellipse(cx + u * rx * 0.85, cy + v * ry * 0.8, r * 1.6, r * 0.7, 0, 0, 7); x.fill(); }
  x.restore();
  // a darker grass lip where the lawn meets the sand
  x.strokeStyle = 'rgba(80,130,40,.45)'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy - 4, rx - 16, ry - 14, 0, 0, 7); x.stroke();
  line(x, 4); x.beginPath(); x.ellipse(cx, cy + 4, rx, ry, 0, 0, 7); x.stroke();
  x.restore();
}
export function grassTuft(x, px, py, t, sway) {
  x.save(); x.lineWidth = 2.5; x.lineCap = 'round';
  for (let i = -1; i <= 1; i++) { const s = Math.sin(t * 2 + px * 0.05 + i) * 2 * sway; x.strokeStyle = i ? '#5E9A3A' : '#79B94A'; x.beginPath(); x.moveTo(px + i * 4, py); x.quadraticCurveTo(px + i * 5 + s, py - 6, px + i * 6 + s * 1.6, py - 12); x.stroke(); }
  x.restore();
}
// ---------- props ----------
// date palm: ringed trunk, date clusters, two-tone fronds with a midrib. kick (0..1) = a tap shook it.
export function palm(x, px, py, s, t, sway, kick = 0) {
  shadow(x, px + 14 * s, py + 2, 40 * s, 10 * s, 0.18);
  const bend = Math.sin(t * 1.3 + px * 0.01) * 4 * sway + Math.sin(kick * 18) * kick * 10;
  x.save(); line(x, 3);
  const tg = x.createLinearGradient(px - 8 * s, 0, px + 8 * s, 0); tg.addColorStop(0, '#C48B52'); tg.addColorStop(1, '#8F5E32');
  x.fillStyle = tg;
  x.beginPath(); x.moveTo(px - 7 * s, py); x.quadraticCurveTo(px - 2 * s + bend / 2, py - 60 * s, px + bend - 2 * s, py - 110 * s); x.lineTo(px + 8 * s + bend, py - 108 * s); x.quadraticCurveTo(px + 6 * s + bend / 2, py - 60 * s, px + 7 * s, py); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(42,23,8,.35)'; x.lineWidth = 1.6;
  for (let i = 1; i < 9; i++) { const k = i / 9, yy = py - 110 * s * k, xx = px + bend * k * k; x.beginPath(); x.moveTo(xx - 6 * s, yy + 2 * s); x.quadraticCurveTo(xx, yy + 4 * s, xx + 6 * s, yy + 1 * s); x.stroke(); }
  const tx = px + 2 * s + bend, ty = py - 112 * s;
  // dates hang under the crown
  x.fillStyle = C.date; line(x, 1.6);
  for (const [dx, dy] of [[-8, 8], [-3, 12], [3, 9], [8, 13], [-1, 16], [6, 6]]) { x.beginPath(); x.ellipse(tx + dx * s, ty + dy * s, 3.2 * s, 4 * s, 0, 0, 7); x.fill(); x.stroke(); }
  line(x, 2.5);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + Math.sin(t * 1.1 + i) * 0.07 * sway + Math.sin(kick * 20 + i) * kick * 0.25;
    const ex = tx + Math.cos(a) * 66 * s, ey = ty + Math.sin(a) * 26 * s + 10 * s, mx = tx + Math.cos(a) * 40 * s, my = ty + Math.sin(a) * 18 * s - 20 * s;
    x.fillStyle = i % 2 ? C.leaf : C.leaf2;
    x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(mx, my - 4 * s, ex, ey); x.quadraticCurveTo(tx + Math.cos(a) * 34 * s, ty + Math.sin(a) * 12 * s + 2 * s, tx, ty); x.fill(); x.stroke();
    x.save(); x.strokeStyle = 'rgba(230,255,200,.55)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(mx, my + 2 * s, ex, ey); x.stroke(); x.restore();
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
  shadow(x, px + w / 2, py + h + 3, w * 0.54, 8, 0.16);
  x.save();
  if (!IMG.plot) {
    line(x, 3); x.fillStyle = C.mud2; rr(x, px - 4, py - 3, w + 8, h + 8, 14); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(255,235,200,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px + 6, py - 1); x.lineTo(px + w - 6, py - 1); x.stroke();
    const sg = x.createLinearGradient(0, py, 0, py + h); sg.addColorStop(0, '#9A6236'); sg.addColorStop(1, '#7E4D29');
    x.fillStyle = sg; line(x, 2); rr(x, px + 3, py + 3, w - 6, h - 6, 10); x.fill(); x.stroke();
    for (let i = 1; i < 4; i++) { const yy = py + 3 + i * (h - 6) / 4;
      x.strokeStyle = 'rgba(42,23,8,.35)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px + 10, yy); x.lineTo(px + w - 10, yy); x.stroke();
      x.strokeStyle = 'rgba(255,220,170,.28)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px + 10, yy - 3); x.lineTo(px + w - 10, yy - 3); x.stroke(); }
    x.fillStyle = 'rgba(230,210,180,.7)'; for (const [a, b] of [[0.18, 0.3], [0.72, 0.62], [0.45, 0.86], [0.88, 0.2]]) { x.beginPath(); x.ellipse(px + a * w, py + b * h, 2.2, 1.6, 0, 0, 7); x.fill(); }
  } else drawIm(x, IMG.plot, px, py, w, h);
  if (p.state !== 'empty') {
    const r = p.rows || 2, c = p.cols || 3, grow = p.state === 'ripe' ? 1 : Math.min(1, p.g || 0);
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      const cx = px + (j + 0.5) * w / c, cy = py + (i + 0.75) * h / r;
      stalk(x, cx, cy, grow, p.state === 'ripe', t + i + j, sway, Math.min(1, 6 / (r * c) + 0.35));
    }
  }
  if (ghost) {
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
// فلج: a stone-lined irrigation channel along the front of the field, with a plank bridge where the path crosses
export function falaj(x, x0, x1, y, t, still, bridgeX) {
  x.save(); line(x, 2.5);
  x.fillStyle = C.mud; rr(x, x0, y - 9, x1 - x0, 18, 9); x.fill(); x.stroke();
  const g = x.createLinearGradient(0, y - 5, 0, y + 5); g.addColorStop(0, '#2E9FC9'); g.addColorStop(1, '#7FD3EE');
  x.fillStyle = g; rr(x, x0 + 5, y - 5, x1 - x0 - 10, 10, 5); x.fill();
  if (!still) { x.save(); x.beginPath(); rr(x, x0 + 5, y - 5, x1 - x0 - 10, 10, 5); x.clip(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.6; x.lineCap = 'round';
    const L = x1 - x0; for (let i = 0; i < Math.ceil(L / 34); i++) { const u = (i * 34 + t * 22) % L; x.beginPath(); x.moveTo(x0 + u, y - 1); x.lineTo(x0 + u + 9, y - 1); x.stroke(); } x.restore(); }
  x.fillStyle = 'rgba(255,240,215,.7)'; for (let u = x0 + 12; u < x1 - 6; u += 22) { x.beginPath(); x.ellipse(u, y - 8, 4, 1.6, 0, 0, 7); x.fill(); }
  if (bridgeX != null) { x.fillStyle = C.wood; line(x, 2.5); rr(x, bridgeX - 18, y - 11, 36, 22, 4); x.fill(); x.stroke(); x.strokeStyle = 'rgba(42,23,8,.4)'; x.lineWidth = 1.5; for (const d of [-6, 6]) { x.beginPath(); x.moveTo(bridgeX + d, y - 9); x.lineTo(bridgeX + d, y + 9); x.stroke(); } }
  x.restore();
}
function seed(x, a, b) { x.fillStyle = '#FFE9A8'; x.strokeStyle = C.ink; x.lineWidth = 1.6; x.beginPath(); x.ellipse(a, b, 4, 3, 0.4, 0, 7); x.fill(); x.stroke(); }
function stalk(x, cx, cy, g, ripe, t, sway, s) {
  const hgt = (8 + 26 * g) * s, sw = Math.sin(t * 2.2) * 3 * sway * g;
  x.save(); x.strokeStyle = ripe ? '#B98B2A' : C.sprout; x.lineWidth = 2.5; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + sw / 2, cy - hgt / 2, cx + sw, cy - hgt); x.stroke();
  if (g > 0.3) { x.fillStyle = ripe ? '#C9A24E' : C.sprout; x.beginPath(); x.ellipse(cx + sw * 0.4 - 4 * s, cy - hgt * 0.45, 5 * s, 1.8 * s, -0.6, 0, 7); x.fill(); }
  if (g > 0.5) { x.fillStyle = ripe ? C.wheat : '#9BD27A'; x.strokeStyle = C.ink; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx + sw, cy - hgt - 4 * s, 4 * s, 8 * s, sw * 0.04, 0, 7); x.fill(); x.stroke();
    if (ripe) { x.strokeStyle = '#B98B2A'; x.lineWidth = 1; for (const d of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + sw + d * 2 * s, cy - hgt - 10 * s); x.lineTo(cx + sw + d * 5 * s, cy - hgt - 17 * s); x.stroke(); } }
    x.strokeStyle = 'rgba(42,23,8,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx + sw, cy - hgt - 10 * s); x.lineTo(cx + sw, cy - hgt + 2 * s); x.stroke(); }
  else { x.fillStyle = C.sprout; x.beginPath(); x.ellipse(cx + sw - 3, cy - hgt, 4, 2, -0.6, 0, 7); x.ellipse(cx + sw + 3, cy - hgt, 4, 2, 0.6, 0, 7); x.fill(); }
  x.restore();
}
// ---------- buildings ----------
// المخزن: a Najdi mud-brick storehouse. tier 2+: white plaster trims, tier 3+: a lantern by the door, tier 4: painted door + flag.
export function barn(x, px, py, s, squash = 0, tier = 1, t = 0) {
  shadow(x, px, py + 4, 96 * s, 20 * s, 0.24);
  if (sprite(x, 'barn', px, py, s)) return;
  x.save(); x.translate(px, py); x.scale(1 + squash * 0.05, 1 - squash * 0.06); line(x, 3.5);
  const wg = x.createLinearGradient(-82 * s, 0, 82 * s, 0); wg.addColorStop(0, C.mud); wg.addColorStop(1, C.mud2);
  // body + central gate tower
  x.fillStyle = wg; x.beginPath(); x.rect(-82 * s, -92 * s, 164 * s, 92 * s); x.fill(); x.stroke();
  x.beginPath(); x.rect(-32 * s, -122 * s, 64 * s, 32 * s); x.fill(); x.stroke();
  // brick courses + straw specks
  x.strokeStyle = 'rgba(120,70,30,.22)'; x.lineWidth = 2;
  for (let r = 1; r < 6; r++) { x.beginPath(); x.moveTo(-80 * s, -r * 15 * s); x.lineTo(80 * s, -r * 15 * s); x.stroke(); }
  // crenellations (Najdi shurrafat) on roof edges and tower
  const tri = (a, b, w, h, fill) => { x.fillStyle = fill; line(x, 2.5); x.beginPath(); for (let u = a; u < b - 1; u += w) { x.moveTo(u, 0); x.lineTo(u + w / 2, -h); x.lineTo(u + w, 0); } x.fill(); x.stroke(); };
  const trim = tier >= 2 ? C.plaster : C.mud;
  x.save(); x.translate(0, -92 * s); tri(-82 * s, -32 * s, 12.5 * s, 10 * s, trim); tri(32 * s, 82 * s, 12.5 * s, 10 * s, trim); x.restore();
  x.save(); x.translate(0, -122 * s); tri(-32 * s, 32 * s, 12.8 * s, 10 * s, trim); x.restore();
  if (tier >= 2) { x.fillStyle = C.plaster; line(x, 2); x.beginPath(); x.rect(-82 * s, -84 * s, 164 * s, 6 * s); x.fill(); x.stroke(); }
  // triangle vents in a row (a Najdi signature)
  x.fillStyle = '#5A3418';
  for (const vx of [-62, -46, 46, 62]) { x.beginPath(); x.moveTo(vx * s - 5 * s, -60 * s); x.lineTo(vx * s, -69 * s); x.lineTo(vx * s + 5 * s, -60 * s); x.closePath(); x.fill(); }
  x.beginPath(); x.moveTo(-6 * s, -100 * s); x.lineTo(0, -112 * s); x.lineTo(6 * s, -100 * s); x.closePath(); x.fill();
  // arched wooden door with planks
  x.fillStyle = tier >= 4 ? '#0E7C7B' : '#8E5A2C'; line(x, 3);
  x.beginPath(); x.moveTo(-24 * s, 0); x.lineTo(-24 * s, -44 * s); x.quadraticCurveTo(0, -66 * s, 24 * s, -44 * s); x.lineTo(24 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(42,23,8,.35)'; x.lineWidth = 2; for (const dx of [-12, 0, 12]) { x.beginPath(); x.moveTo(dx * s, -2 * s); x.lineTo(dx * s, -50 * s); x.stroke(); }
  x.fillStyle = C.gold; x.beginPath(); x.arc(10 * s, -24 * s, 3 * s, 0, 7); x.fill();
  if (tier >= 3) lantern(x, 34 * s, -58 * s, s, t);
  if (tier >= 4) { line(x, 2.5); x.beginPath(); x.moveTo(26 * s, -122 * s); x.lineTo(26 * s, -150 * s); x.stroke(); x.fillStyle = '#1E9E5A'; x.beginPath(); x.moveTo(26 * s, -150 * s); x.quadraticCurveTo(38 * s, -146 * s + Math.sin(t * 4) * 2, 48 * s, -146 * s); x.lineTo(26 * s, -138 * s); x.closePath(); x.fill(); x.stroke(); }
  x.restore();
}
// a hanging brass lantern with a warm, flickering glow
export function lantern(x, px, py, s, t) {
  x.save(); x.translate(px, py);
  const f = 0.75 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.3);
  const gl = x.createRadialGradient(0, 8 * s, 2, 0, 8 * s, 30 * s); gl.addColorStop(0, `rgba(255,200,90,${0.55 * f})`); gl.addColorStop(1, 'rgba(255,200,90,0)');
  x.fillStyle = gl; x.beginPath(); x.arc(0, 8 * s, 30 * s, 0, 7); x.fill();
  line(x, 2); x.beginPath(); x.moveTo(0, -6 * s); x.lineTo(0, 0); x.stroke();
  x.fillStyle = '#C9902E'; x.beginPath(); x.moveTo(-7 * s, 2 * s); x.lineTo(7 * s, 2 * s); x.lineTo(0, -4 * s); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = `rgb(255,${200 + 30 * f | 0},120)`; rr(x, -6 * s, 2 * s, 12 * s, 14 * s, 3 * s); x.fill(); x.stroke();
  x.fillStyle = '#C9902E'; rr(x, -7 * s, 15 * s, 14 * s, 4 * s, 2 * s); x.fill(); x.stroke();
  x.restore();
}
// القن: mud-brick base, palm-frond thatch, a little ramp, palm-rib fence
export function coop(x, px, py, s) {
  shadow(x, px, py + 4, 64 * s, 14 * s, 0.22);
  if (sprite(x, 'coop', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3);
  x.fillStyle = C.mud; rr(x, -44 * s, -48 * s, 88 * s, 48 * s, 6); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(120,70,30,.22)'; x.lineWidth = 2; for (const r of [1, 2]) { x.beginPath(); x.moveTo(-42 * s, -r * 16 * s); x.lineTo(42 * s, -r * 16 * s); x.stroke(); }
  line(x, 3); x.fillStyle = '#C9A24E'; x.beginPath(); x.moveTo(-56 * s, -42 * s); x.quadraticCurveTo(0, -92 * s, 56 * s, -42 * s); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(110,70,20,.45)'; x.lineWidth = 2; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(i * 12 * s, -44 * s); x.lineTo(i * 4 * s, -70 * s); x.stroke(); }
  line(x, 3); x.fillStyle = '#5a3418'; x.beginPath(); x.moveTo(-12 * s, 0); x.lineTo(-12 * s, -20 * s); x.arc(0, -20 * s, 12 * s, Math.PI, 0); x.lineTo(12 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.wood; x.beginPath(); x.moveTo(-10 * s, 0); x.lineTo(10 * s, 0); x.lineTo(14 * s, 12 * s); x.lineTo(-14 * s, 12 * s); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = C.wood2; x.lineWidth = 3;
  for (let i = -5; i <= 5; i++) { if (Math.abs(i) < 2) continue; x.beginPath(); x.moveTo(i * 13 * s, 30 * s); x.lineTo(i * 13 * s, 14 * s); x.stroke(); }
  x.beginPath(); x.moveTo(-66 * s, 22 * s); x.lineTo(-22 * s, 22 * s); x.moveTo(22 * s, 22 * s); x.lineTo(66 * s, 22 * s); x.stroke();
  x.restore();
}
// st: { peck 0..1, blink, jump 0..1 }
export function chicken(x, px, py, s, t, happy, flip, st = {}) {
  const jump = st.jump > 0 ? Math.sin(st.jump * Math.PI) * 16 : 0;
  const hop = (happy ? Math.abs(Math.sin(t * 8)) * 6 : 0) + jump;
  shadow(x, px, py + 2, 11 * s * (1 - jump / 40), 4 * s, 0.22);
  const peck = st.peck > 0 ? Math.sin(st.peck * Math.PI) : 0;
  const sq = st.jump > 0.85 ? (1 - st.jump) * 1.2 : 0;
  x.save(); x.translate(px, py - hop); if (flip) x.scale(-1, 1); x.scale(1 + sq * 0.25, 1 - sq * 0.25); line(x, 2.2);
  if (sprite(x, st.blink && IMG.chicken_blink ? 'chicken_blink' : st.peck > 0.3 && IMG.chicken_peck ? 'chicken_peck' : 'chicken', 0, 0, s)) { x.restore(); return; }
  x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, -10 * s, 12 * s, 9 * s, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#F2E6D2'; x.beginPath(); x.ellipse(-2 * s, -9 * s, 6 * s, 4 * s, -0.3, 0, 7); x.fill();      // wing
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-10 * s, -14 * s); x.lineTo(-17 * s, -20 * s); x.lineTo(-13 * s, -10 * s); x.fill(); x.stroke();   // tail
  x.strokeStyle = '#E0A030'; x.lineWidth = 2; x.beginPath(); x.moveTo(-3 * s, -1 * s); x.lineTo(-3 * s, 2 * s); x.moveTo(3 * s, -1 * s); x.lineTo(3 * s, 2 * s); x.stroke();
  // head dips forward to peck
  x.save(); x.translate(9 * s, -18 * s); x.rotate(peck * 0.9); x.translate(peck * 4 * s, peck * 6 * s); line(x, 2.2);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 6 * s, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#E5484D'; x.beginPath(); x.arc(-1 * s, -7 * s, 3 * s, 0, 7); x.arc(2 * s, -6 * s, 2.4 * s, 0, 7); x.fill();
  x.fillStyle = C.gold; x.beginPath(); x.moveTo(5 * s, 0); x.lineTo(10 * s, 2 * s); x.lineTo(5 * s, 4 * s); x.fill();
  if (st.blink) { x.strokeStyle = C.ink; x.lineWidth = 1.3; x.beginPath(); x.moveTo(1 * s, -1 * s); x.lineTo(3.6 * s, -1 * s); x.stroke(); }
  else { x.fillStyle = C.ink; x.beginPath(); x.arc(2 * s, -1 * s, 1.3 * s, 0, 7); x.fill(); }
  x.restore();
  x.restore();
}
export function well(x, px, py, s, t, still) {
  shadow(x, px, py + 4, 36 * s, 9 * s, 0.22);
  x.save(); x.translate(px, py); line(x, 3);
  x.fillStyle = C.mud; x.beginPath(); x.ellipse(0, -14 * s, 30 * s, 12 * s, 0, 0, 7); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(120,70,30,.3)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; x.beginPath(); x.moveTo(Math.cos(a) * 30 * s, -14 * s + Math.sin(a) * 12 * s); x.lineTo(Math.cos(a) * 30 * s, -6 * s + Math.sin(a) * 12 * s); x.stroke(); }
  x.fillStyle = C.water; x.beginPath(); x.ellipse(0, -16 * s, 22 * s, 8 * s, 0, 0, 7); x.fill();
  if (!still) { const r = (t % 2) / 2; x.strokeStyle = `rgba(255,255,255,${0.8 * (1 - r)})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, -16 * s, 22 * s * r, 8 * s * r, 0, 0, 7); x.stroke(); }
  x.strokeStyle = C.ink; x.lineWidth = 3; x.beginPath(); x.moveTo(-24 * s, -16 * s); x.lineTo(-24 * s, -58 * s); x.moveTo(24 * s, -16 * s); x.lineTo(24 * s, -58 * s); x.stroke();
  x.fillStyle = '#C9A24E'; x.beginPath(); x.moveTo(-36 * s, -54 * s); x.quadraticCurveTo(0, -84 * s, 36 * s, -54 * s); x.closePath(); x.fill(); x.stroke();
  x.restore();
}
function sadu(x, a, b, w, h) {
  x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip();
  x.fillStyle = '#A8322A'; x.fillRect(a, b, w, h);
  x.fillStyle = '#2A1708'; x.fillRect(a, b, w, h * 0.18); x.fillRect(a, b + h * 0.82, w, h * 0.18);
  const step = h * 0.9;
  for (let u = a - step; u < a + w + step; u += step) {
    x.fillStyle = '#FFF2DA'; x.beginPath(); x.moveTo(u, b + h / 2); x.lineTo(u + step / 2, b + h * 0.2); x.lineTo(u + step, b + h / 2); x.lineTo(u + step / 2, b + h * 0.8); x.closePath(); x.fill();
    x.fillStyle = '#2A1708'; x.beginPath(); x.moveTo(u + step * 0.35, b + h / 2); x.lineTo(u + step / 2, b + h * 0.36); x.lineTo(u + step * 0.65, b + h / 2); x.lineTo(u + step / 2, b + h * 0.64); x.closePath(); x.fill();
    x.fillStyle = '#E8B04A'; x.fillRect(u + step * 0.95, b + h * 0.24, step * 0.1, h * 0.52);
  }
  x.restore(); x.strokeStyle = C.ink; x.lineWidth = 2.5; x.strokeRect(a, b, w, h);
}
// سوق الديرة: a palm-wood stall with a Sadu (السدو) awning, a Sadu carpet in front, baskets of dates and wheat, clay jars.
export function stall(x, px, py, s, tier) {
  shadow(x, px, py + 4, 84 * s, 16 * s, 0.22);
  if (sprite(x, 'market', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3);
  x.save(); x.transform(1, 0, -0.35, 1, 0, 0); sadu(x, -50 * s, 6 * s, 100 * s, 20 * s); x.restore();
  x.strokeStyle = C.wood2; x.lineWidth = 7 * s; for (const d of [-62, 62]) { x.beginPath(); x.moveTo(d * s, -30 * s); x.lineTo(d * s, -100 * s); x.stroke(); }
  line(x, 3); x.fillStyle = C.mud; rr(x, -70 * s, -34 * s, 140 * s, 34 * s, 6); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(120,70,30,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-68 * s, -17 * s); x.lineTo(68 * s, -17 * s); x.stroke();
  line(x, 3); x.fillStyle = C.wood; rr(x, -76 * s, -42 * s, 152 * s, 9 * s, 3); x.fill(); x.stroke();
  const top = -116 * s;
  x.fillStyle = tier >= 4 ? '#0E7C7B' : C.clay; rr(x, -80 * s, top, 160 * s, 10 * s, 4); x.fill(); x.stroke();
  sadu(x, -78 * s, top + 10 * s, 156 * s, 16 * s);
  x.fillStyle = C.cream; line(x, 2.5); x.beginPath(); x.moveTo(-78 * s, top + 26 * s);
  for (let i = 0; i < 8; i++) { const a = -78 * s + i * 19.5 * s; x.quadraticCurveTo(a + 9.75 * s, top + 40 * s, a + 19.5 * s, top + 26 * s); }
  x.closePath(); x.fill(); x.stroke();
  if (tier >= 2) { x.fillStyle = C.plaster; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-72 * s + i * 16 * s, top); x.lineTo(-64 * s + i * 16 * s, top - 9 * s); x.lineTo(-56 * s + i * 16 * s, top); x.fill(); x.stroke(); } }
  basket(x, -42 * s, -40 * s, s, '#7A2E12', true);
  basket(x, -6 * s, -40 * s, s, C.wheat, false);
  x.fillStyle = '#E9D9BE'; line(x, 2); x.beginPath(); x.ellipse(28 * s, -42 * s, 13 * s, 5 * s, 0, 0, Math.PI); x.fill(); x.stroke();
  x.fillStyle = '#fff'; for (const d of [-6, 0, 6]) { x.beginPath(); x.ellipse(28 * s + d * s, -46 * s - (d ? 0 : 3 * s), 4.5 * s, 6 * s, 0, 0, 7); x.fill(); x.stroke(); }
  x.restore();
  if (tier >= 2) lantern(x, px - 66 * s, py - 86 * s, s * 0.9, 0);
  pot(x, px + 56 * s, py - 41 * s, 0.5 * s, false);
  pot(x, px + 82 * s, py + 2 * s, 0.7 * s, true);
}
function basket(x, bx, by, s, fill, dates) {
  x.save(); x.translate(bx, by); line(x, 2.2);
  x.fillStyle = fill; x.beginPath(); x.ellipse(0, -6 * s, 13 * s, 6 * s, 0, 0, 7); x.fill(); x.stroke();
  if (dates) { x.fillStyle = '#A0461C'; for (const [a, b] of [[-6, -8], [0, -10], [6, -8], [-3, -5], [3, -5]]) { x.beginPath(); x.ellipse(a * s, b * s, 3 * s, 2 * s, 0.4, 0, 7); x.fill(); x.stroke(); } }
  x.fillStyle = '#C9A24E'; x.beginPath(); x.moveTo(-14 * s, -6 * s); x.lineTo(-11 * s, 4 * s); x.lineTo(11 * s, 4 * s); x.lineTo(14 * s, -6 * s); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(110,70,20,.5)'; x.lineWidth = 1.2; for (const d of [-7, 0, 7]) { x.beginPath(); x.moveTo(d * s, -5 * s); x.lineTo(d * s * 0.85, 3 * s); x.stroke(); }
  x.restore();
}
// a clay pot (جرّة) — optional sprig of green
export function pot(x, px, py, s, sprig) {
  shadow(x, px, py + 1, 14 * s, 4 * s, 0.2);
  x.save(); x.translate(px, py); line(x, 2.5);
  const g = x.createLinearGradient(-14 * s, 0, 14 * s, 0); g.addColorStop(0, '#DA8558'); g.addColorStop(1, C.clay2);
  x.fillStyle = g; x.beginPath(); x.moveTo(-6 * s, -30 * s); x.quadraticCurveTo(-18 * s, -22 * s, -14 * s, -10 * s); x.quadraticCurveTo(-10 * s, 0, 0, 0); x.quadraticCurveTo(10 * s, 0, 14 * s, -10 * s); x.quadraticCurveTo(18 * s, -22 * s, 6 * s, -30 * s); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.clay; rr(x, -8 * s, -34 * s, 16 * s, 5 * s, 2); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(255,240,210,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-12 * s, -16 * s); x.quadraticCurveTo(0, -12 * s, 12 * s, -16 * s); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(-7 * s, -20 * s, 2.5 * s, 6 * s, 0.3, 0, 7); x.fill();
  if (sprig) { x.strokeStyle = C.leaf2; x.lineWidth = 2.5; for (const a of [-0.5, 0, 0.5]) { x.beginPath(); x.moveTo(0, -33 * s); x.quadraticCurveTo(Math.sin(a) * 10 * s, -44 * s, Math.sin(a) * 16 * s, -50 * s); x.stroke(); } }
  x.restore();
}
// oasis pond: sand rim, deep-to-shallow water, drifting shimmer, ripple rings, reeds
export function pond(x, px, py, rx, ry, t, still, splash = 0) {
  x.save();
  x.fillStyle = C.sand2; x.beginPath(); x.ellipse(px, py + 3, rx + 10, ry + 6, 0, 0, 7); x.fill();
  const g = x.createRadialGradient(px, py, 4, px, py, rx); g.addColorStop(0, '#2E9FC9'); g.addColorStop(0.7, '#5CC3E8'); g.addColorStop(1, '#A8E4EF');
  x.fillStyle = g; line(x, 3); x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, 7); x.fill(); x.stroke();
  x.save(); x.beginPath(); x.ellipse(px, py, rx - 2, ry - 1, 0, 0, 7); x.clip();
  if (!still) {
    x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.lineCap = 'round';
    for (let i = 0; i < 5; i++) { const u = ((t * 0.12 + i * 0.23) % 1), sx = px - rx + u * rx * 2, sy = py - ry * 0.4 + (i % 3) * ry * 0.35; const a = Math.sin(u * Math.PI); x.globalAlpha = a * 0.8; x.beginPath(); x.moveTo(sx - 8, sy); x.lineTo(sx + 8, sy); x.stroke(); }
    x.globalAlpha = 1;
    for (let i = 0; i < 2; i++) { const r = ((t * 0.4 + i * 0.5) % 1); x.strokeStyle = `rgba(255,255,255,${0.55 * (1 - r)})`; x.beginPath(); x.ellipse(px + (i ? 18 : -14), py + (i ? 2 : -2), rx * 0.45 * r, ry * 0.45 * r, 0, 0, 7); x.stroke(); }
  }
  if (splash > 0) { x.strokeStyle = `rgba(255,255,255,${splash})`; x.lineWidth = 3; x.beginPath(); x.ellipse(px, py, rx * (1 - splash) * 0.9 + 6, ry * (1 - splash) * 0.9 + 3, 0, 0, 7); x.stroke(); }
  x.restore();
  // reeds on the far side
  x.strokeStyle = C.leaf2; x.lineWidth = 2.5; x.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const rx0 = px + rx * 0.55 + i * 5, sw = still ? 0 : Math.sin(t * 1.6 + i) * 2; x.beginPath(); x.moveTo(rx0, py - ry * 0.3); x.quadraticCurveTo(rx0 + sw, py - ry * 0.3 - 14, rx0 + sw * 1.5, py - ry * 0.3 - 22 - (i % 2) * 6); x.stroke(); }
  x.fillStyle = '#8E5A2C'; x.beginPath(); x.ellipse(px + rx * 0.55 + 7, py - ry * 0.3 - 22, 2.5, 6, 0, 0, 7); x.fill();
  x.restore();
}
export function windmill(x, px, py, s, t, still, part) {
  if (part === 'sails') { x.save(); x.translate(px, py); line(x, 3); millSails(x, s); x.restore(); return; }
  shadow(x, px, py + 4, 42 * s, 10 * s, 0.22);
  if (sprite(x, 'windmill', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3);
  const wg = x.createLinearGradient(-28 * s, 0, 28 * s, 0); wg.addColorStop(0, C.mud); wg.addColorStop(1, C.mud2);
  x.fillStyle = wg; x.beginPath(); x.moveTo(-28 * s, 0); x.lineTo(-18 * s, -110 * s); x.lineTo(18 * s, -110 * s); x.lineTo(28 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.plaster; x.beginPath(); x.rect(-21 * s, -96 * s, 42 * s, 5 * s); x.fill(); x.stroke();
  x.fillStyle = '#5A3418'; x.beginPath(); x.moveTo(-9 * s, 0); x.lineTo(-9 * s, -20 * s); x.arc(0, -20 * s, 9 * s, Math.PI, 0); x.lineTo(9 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.clay; x.beginPath(); x.moveTo(-24 * s, -108 * s); x.lineTo(0, -138 * s); x.lineTo(24 * s, -108 * s); x.closePath(); x.fill(); x.stroke();
  if (part !== 'body') { x.translate(0, -112 * s); x.rotate(still ? 0.3 : t * 0.9); millSails(x, s); }
  x.restore();
}
function millSails(x, s) {
  if (spriteC(x, 'windmill_sails', 0, 0, s)) return;
  for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = C.cream; x.beginPath(); x.moveTo(0, 0); x.lineTo(8 * s, -66 * s); x.lineTo(-10 * s, -66 * s); x.lineTo(-4 * s, 0); x.closePath(); x.fill(); x.stroke();
    x.save(); x.strokeStyle = 'rgba(42,23,8,.35)'; x.lineWidth = 1.5; for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(-8 * s, -k * 13 * s); x.lineTo(7 * s, -k * 13 * s); x.stroke(); } x.restore(); }
  x.fillStyle = C.wood2; x.beginPath(); x.arc(0, 0, 6 * s, 0, 7); x.fill(); x.stroke();
}
function sawBlade(x, s) {
  if (spriteC(x, 'saw_blade', 0, 0, s)) return;
  line(x, 3);
  x.fillStyle = '#D6E0EA'; x.beginPath(); x.moveTo(-34 * s, 0); x.lineTo(30 * s, -6 * s); x.lineTo(30 * s, 8 * s); x.lineTo(-34 * s, 8 * s); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = C.ink; x.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const u = -32 + i * 6.2; x.beginPath(); x.moveTo(u * s, 8 * s); x.lineTo((u + 3) * s, 11 * s); x.lineTo((u + 6) * s, 8 * s); x.stroke(); }
  line(x, 3); x.fillStyle = C.clay; rr(x, 28 * s, -10 * s, 18 * s, 20 * s, 5); x.fill(); x.stroke();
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
// Saqqour: the existing sprite, alive — breathing, blink (idle pose), head tilt, hop / wing-hop squash.
// eye centres in the 360×360 idle sprite (px), used to draw eyelids for a blink
const SAQ_EYES = [[115, 84], [182, 88]];
// hop 0..1: a little crouch (anticipation), the arc, then a landing squash. Returns lift (world units) and squash (+ = squashed).
export function hopShape(hop) {
  if (!(hop > 0)) return { lift: 0, sq: 0 };
  if (hop < 0.15) return { lift: 0, sq: Math.sin(hop / 0.15 * Math.PI) * 0.18 };
  const u = (hop - 0.15) / 0.85;
  return { lift: Math.sin(u * Math.PI) * 26, sq: u > 0.82 ? Math.sin((u - 0.82) / 0.18 * Math.PI) * 0.22 : -Math.sin(u * Math.PI) * 0.08 };
}
export function saqqor(x, px, py, s, pose, t, hop, still, life = {}) {
  const breathe = still ? 0 : Math.sin(t * 2.4) * 0.025;
  const H = hopShape(hop), y = py - H.lift, squash = H.sq;
  shadow(x, px, py + 2, 22 * s * (1 - H.lift / 90), 6 * s, 0.24);
  const blinkArt = life.blink && pose === 'idle' && IMG.saqqor_idle_blink;
  const im = blinkArt || IMG['saqqor_' + pose] || IMG.saqqor_idle;
  x.save(); x.translate(px, y); x.rotate(still ? 0 : (life.tilt || 0)); x.scale(1 + squash - breathe, 1 - squash + breathe);
  if (im) {
    const h = 86 * s, w = h * im.width / im.height; drawIm(x, im, -w / 2, -h, w, h);
    if (life.blink && !blinkArt && (pose === 'idle' || !IMG['saqqor_' + pose]) && im.width === 360) {
      x.fillStyle = '#A8733F'; x.strokeStyle = '#3A220F'; x.lineWidth = 1.4;
      for (const [ex, ey] of SAQ_EYES) { const cx = -w / 2 + ex / 360 * w, cy = -h + ey / 360 * h, r = 17 / 360 * w; x.beginPath(); x.ellipse(cx, cy, r * 1.05, r * 1.05, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - r, cy + r * 0.15); x.quadraticCurveTo(cx, cy + r * 0.55, cx + r, cy + r * 0.15); x.stroke(); }
    }
  }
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
export function mine(x, px, py, s, t, kick = 0, part) {
  shadow(x, px, py + 4, 84 * s, 16 * s, 0.24);
  const jx = kick > 0 ? Math.sin(kick * 60) * 3 * kick : 0;      // 2–3 px quake right after a break
  if (sprite(x, 'mine', px + jx, py, s)) return;
  x.save(); x.translate(px + jx, py); line(x, 3.5);
  const rg = x.createLinearGradient(-80 * s, -100 * s, 80 * s, 0); rg.addColorStop(0, '#D9B48A'); rg.addColorStop(1, '#A7805A');
  x.fillStyle = rg; x.beginPath(); x.moveTo(-80 * s, 0); x.quadraticCurveTo(-70 * s, -70 * s, -20 * s, -88 * s); x.quadraticCurveTo(30 * s, -104 * s, 70 * s, -60 * s); x.quadraticCurveTo(88 * s, -30 * s, 80 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(255,235,200,.4)'; x.lineWidth = 2.5; for (const yy of [-30, -52, -72]) { x.beginPath(); x.moveTo(-70 * s, yy * s); x.quadraticCurveTo(0, (yy - 8) * s, 70 * s, (yy + 6) * s); x.stroke(); }
  x.fillStyle = 'rgba(255,240,215,.45)'; x.beginPath(); x.ellipse(-30 * s, -66 * s, 22 * s, 10 * s, -0.3, 0, 7); x.fill();
  line(x, 3.5); x.fillStyle = '#3a2a1c'; x.beginPath(); x.moveTo(-26 * s, 0); x.lineTo(-26 * s, -34 * s); x.quadraticCurveTo(0, -56 * s, 26 * s, -34 * s); x.lineTo(26 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = '#8E5A2C'; x.lineWidth = 6; x.beginPath(); x.moveTo(-28 * s, 0); x.lineTo(-28 * s, -38 * s); x.lineTo(28 * s, -38 * s); x.lineTo(28 * s, 0); x.stroke();
  // ore glints: little four-point stars that twinkle in turn
  if (part !== 'base') for (const [a, b, ph] of MINE_GLINTS) { const g = Math.max(0, Math.sin(t * 2 + ph)); sparkle(x, a * s, b * s, 3 + g * 5 * s, 0.35 + 0.65 * g, '#E8F1FA'); }
  x.strokeStyle = C.ink; x.lineWidth = 2.5; x.fillStyle = '#7b8794'; rr(x, 34 * s, -14 * s, 34 * s, 14 * s, 4); x.fill(); x.stroke();
  x.fillStyle = '#9AA7B4'; x.beginPath(); x.ellipse(51 * s, -15 * s, 14 * s, 5 * s, 0, 0, 7); x.fill(); x.stroke();
  x.restore();
}
export const MINE_GLINTS = [[44, -40, 0], [-56, -30, 2], [10, -74, 4]];
// four-point sparkle
export function sparkle(x, px, py, r, a = 1, col = '#FFE680') {
  x.save(); x.globalAlpha *= a; x.fillStyle = col; x.strokeStyle = 'rgba(42,23,8,.5)'; x.lineWidth = 1;
  x.beginPath(); x.moveTo(px, py - r); x.quadraticCurveTo(px, py, px + r, py); x.quadraticCurveTo(px, py, px, py + r); x.quadraticCurveTo(px, py, px - r, py); x.quadraticCurveTo(px, py, px, py - r); x.fill(); x.stroke();
  x.restore();
}
// generic particles: leaf / chip / dust / spark / feather
export function particle(x, p, k) {
  x.save(); x.translate(p.x, p.y); x.rotate(p.rot || 0); x.globalAlpha = 1 - Math.max(0, k - 0.6) / 0.4;
  if (p.kind === 'leaf') { x.fillStyle = p.c || C.leaf; x.strokeStyle = 'rgba(42,23,8,.5)'; x.lineWidth = 1; x.beginPath(); x.ellipse(0, 0, 6, 2.6, 0, 0, 7); x.fill(); x.stroke(); }
  else if (p.kind === 'chip') { x.fillStyle = p.c || '#C9B59A'; x.strokeStyle = C.ink; x.lineWidth = 1; x.beginPath(); x.moveTo(-3, -2); x.lineTo(3, -3); x.lineTo(2, 3); x.lineTo(-3, 2); x.closePath(); x.fill(); x.stroke(); }
  else if (p.kind === 'dust') { x.fillStyle = `rgba(240,215,170,${0.85})`; x.beginPath(); x.arc(0, 0, 3 + k * 5, 0, 7); x.fill(); }
  else if (p.kind === 'feather') { x.fillStyle = '#fff'; x.strokeStyle = 'rgba(42,23,8,.4)'; x.lineWidth = 1; x.beginPath(); x.ellipse(0, 0, 5, 2, 0, 0, 7); x.fill(); x.stroke(); }
  else if (p.kind === 'spark') sparkle(x, 0, 0, 4 + (1 - k) * 4, 1, p.c || '#FFE680');
  x.restore();
}
export function scale(x, px, py, s, tilt, glowK = 0, part) {
  x.save(); x.translate(px, py); line(x, 3);
  if (part !== 'beam') {
    shadow(x, 0, 4, 62 * s, 12 * s, 0.22);
    const art = sprite(x, 'scale', 0, 0, s); line(x, 3);
    if (!art) { x.fillStyle = C.mud2; rr(x, -26 * s, -8 * s, 52 * s, 10 * s, 4); x.fill(); x.stroke();
      x.strokeStyle = C.ink; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -8 * s); x.lineTo(0, -66 * s); x.stroke(); }
    if (part === 'base') { x.restore(); return; }
    x.translate(0, -66 * s);
  }
  x.rotate(tilt || 0);
  if (spriteC(x, 'scale_beam', 0, 14 * s, s)) { x.restore(); return; }
  x.strokeStyle = glowK > 0 ? '#E0A800' : C.ink; x.lineWidth = 4; x.beginPath(); x.moveTo(-56 * s, 0); x.lineTo(56 * s, 0); x.stroke();
  for (const sx of [-1, 1]) {
    x.strokeStyle = C.ink; x.lineWidth = 2; x.beginPath(); x.moveTo(sx * 52 * s, 0); x.lineTo(sx * 40 * s, 26 * s); x.moveTo(sx * 52 * s, 0); x.lineTo(sx * 64 * s, 26 * s); x.stroke();
    x.fillStyle = C.gold; x.beginPath(); x.ellipse(sx * 52 * s, 28 * s, 18 * s, 6 * s, 0, 0, 7); x.fill(); x.lineWidth = 2.5; x.stroke();
  }
  x.fillStyle = C.gold; x.beginPath(); x.arc(0, 0, 6 * s, 0, 7); x.fill(); x.stroke();
  if (glowK > 0) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; sparkle(x, Math.cos(a) * (20 + 50 * (1 - glowK)) * s, Math.sin(a) * (10 + 22 * (1 - glowK)) * s, 6 * s, glowK); }
  x.restore();
}
export function sawbench(x, px, py, s, t, wood, kick = 0, part) {
  if (part === 'saw') { x.save(); x.translate(px, py); x.rotate(-0.25); sawBlade(x, s); x.restore(); return; }
  shadow(x, px, py + 4, 66 * s, 12 * s, 0.22);
  if (sprite(x, 'sawbench', px, py, s)) { for (let i = 0; i < Math.min(4, wood || 0); i++) icon(x, 'wood', px - 70 * s + i * 4, py - 6 * s - i * 9 * s, 1.1 * s); return; }
  x.save(); x.translate(px, py); line(x, 3);
  x.strokeStyle = C.wood2; x.lineWidth = 6; x.beginPath(); x.moveTo(-40 * s, 0); x.lineTo(-30 * s, -30 * s); x.moveTo(-20 * s, 0); x.lineTo(-30 * s, -30 * s); x.moveTo(40 * s, 0); x.lineTo(30 * s, -30 * s); x.moveTo(20 * s, 0); x.lineTo(30 * s, -30 * s); x.stroke();
  line(x, 3); x.fillStyle = '#E0B07A'; rr(x, -62 * s, -42 * s, 124 * s, 14 * s, 5); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(120,70,30,.35)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-56 * s, -35 * s); x.lineTo(56 * s, -35 * s); x.stroke();
  // the saw slides back and forth after a cut
  const slide = kick > 0 ? Math.sin(kick * 26) * 16 * kick : 0;
  if (part !== 'bench') { x.save(); x.translate(10 * s + slide * s, -54 * s); x.rotate(-0.25 + Math.sin(t * 2) * 0.03); sawBlade(x, s); x.restore(); }
  for (let i = 0; i < Math.min(4, wood || 0); i++) { x.save(); x.translate(-70 * s + i * 4, -6 * s - i * 9 * s); icon(x, 'wood', 0, 0, 1.1 * s); x.restore(); }
  x.restore();
}
