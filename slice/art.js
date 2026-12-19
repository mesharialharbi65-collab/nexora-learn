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
  island: null, well: null, palm: null, bush: null, rock: null, pot: null, villager_0: null, villager_1: null, villager_2: null, saqqor_idle_blink: null, chicken_blink: null, chicken_peck: null, scale_beam: null, windmill_sails: null, saw_blade: null
};
// world-unit size of each slot at scale 1 (anchor: bottom-centre). Export art at 2× these pixels.
export const SIZES = { plot: [100, 74], market: [250, 125], mine: [180, 120], scale: [90, 72], sawbench: [140, 90], barn: [230, 190], coop: [96, 86], windmill: [80, 175], crate: [40, 34],
  well: [84, 98], palm: [150, 160], bush: [60, 40], rock: [36, 20], pot: [40, 56], villager_0: [44, 80], villager_1: [44, 80], villager_2: [44, 80],
  scale_beam: [150, 50], windmill_sails: [130, 130], saw_blade: [90, 26], chicken: [30, 32] };
const IMG = {};   // key → HTMLImageElement, or an atlas frame { img, sx, sy, sw, sh, width, height }
// Render flags: the PixiJS view bakes objects into textures without their shadows (it draws grounded shadow sprites itself).
export const FLAGS = { shadows: true };
// ---- art drop-in: art/manifest.json (optional). Single files and/or TexturePacker-style atlases (JSON "hash" or "array").
//   { "sprites": { "plot": "art/plot.webp", "market": { "src": "art/market.webp", "size": [170,130] } },
//     "atlases": [ "art/village.json" ] }                  ← frame names in the atlas = slot keys (e.g. "barn", "saqqor_idle")
export const ISO = new URLSearchParams(location.search).get('classic') !== '1';   // Hay Day-style wide land (default); ?classic=1 = the island
export const MANIFEST = ISO ? 'art/iso/manifest.json' : 'art/manifest.json';
export const ANCHOR = {};   // slot → [ax, ay] fractions of the sprite (default bottom-centre; centre for spriteC parts)
// where moving parts attach, in world units at scale 1 (iso sets these from its renders)
export const PIV = { mill: [0, -118], scale: [0, -66], saw: [10, -54], beam: 14 };
async function loadManifest() {
  try {
    const r = await fetch(MANIFEST, { cache: 'no-cache' }); if (!r.ok) return [];
    const m = await r.json(), jobs = [];
    for (const [k, v] of Object.entries(m.sprites || {})) { if (!v) continue; ASSETS[k] = typeof v === 'string' ? v : v.src; if (typeof v === 'object') { if (v.size) SIZES[k] = v.size; if (Array.isArray(v.anchor)) ANCHOR[k] = v.anchor; } }   // (strings have a built-in .anchor method)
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
export function drawGround(x, [gx, gy, gw, gh]) { const im = IMG.island; if (im) drawIm(x, im, gx, gy, gw, gh); }
export function drawTiles(x, tiles) { for (const [k, tx, ty, tw, th] of tiles) { const im = IMG[k]; if (im) drawIm(x, im, tx, ty, tw, th); } }
export const img = k => IMG[k];
function drawIm(x, im, dx, dy, dw, dh) { if (im.img) x.drawImage(im.img, im.sx, im.sy, im.sw, im.sh, dx, dy, dw, dh); else x.drawImage(im, dx, dy, dw, dh); }
// draws a final sprite if one was supplied for this slot; returns false so the procedural drawing runs otherwise
export function sprite(x, key, px, py, s = 1, top = false) {
  const im = IMG[key]; if (!im) return false;
  const [w, h] = SIZES[key] || [im.width / 2, im.height / 2], an = ANCHOR[key];
  if (an && !top) { drawIm(x, im, px - w * s * an[0], py - h * s * an[1], w * s, h * s); return true; }
  drawIm(x, im, px - w * s / 2, top ? py : py - h * s, w * s, h * s); return true;
}
// centre-anchored variant for parts that rotate or slide (scale beam, windmill sails, saw blade)
function spriteC(x, key, px, py, s = 1) { const im = IMG[key]; if (!im) return false; const [w, h] = SIZES[key] || [im.width / 2, im.height / 2], an = ANCHOR[key] || [0.5, 0.5]; drawIm(x, im, px - w * s * an[0], py - h * s * an[1], w * s, h * s); return true; }

export const C = { ink: '#2A1708', outline: 'rgba(84,50,22,.5)', sea: '#2BB3CF', sea2: '#1B93B6', shallow: '#7FE0E6', foam: '#F4FFFC', terra: '#D46A3C', terra2: '#B4532C', sandstone: '#E8CFA2', sandstone2: '#CFAE7C', rockg: '#B9B3A8', rockg2: '#8F887E', grass: '#9FD064', grass2: '#7DB548', grass3: '#5E9A3A', dirt: '#B9814E', dirt2: '#9C6A3D', sand: '#F2D59C', sand2: '#E3BC7C', cliff: '#D9A066', cliff2: '#B97B45', cliff3: '#9A6236',
  mud: '#DDB487', mud2: '#C0905F', mud3: '#9E6F45', plaster: '#FFF2DA', clay: '#C8693F', clay2: '#A04F2C', leaf: '#3E9B47', leaf2: '#2D7A38', date: '#E0A23A',
  wheat: '#F2C14E', wheat2: '#D9A12B', sprout: '#5DBB4A', wood: '#B7773F', wood2: '#8E5A2C', roof: '#D9573B', roof2: '#B94430', wall: '#FBE9C8', stone: '#C9C1B4',
  water: '#5CC3E8', gold: '#FFC93C', teal: '#0E7C7B', cream: '#FFF8EA' };

const line = (x, w = 3) => { x.lineWidth = Math.max(1, w * 0.55); x.strokeStyle = C.outline; x.lineJoin = 'round'; x.lineCap = 'round'; };
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
export function shadow(x, cx, cy, rx, ry, a = 0.2) {
  if (!FLAGS.shadows) return;
  x.save(); x.fillStyle = `rgba(70,40,10,${a * 0.55})`; x.beginPath(); x.ellipse(cx, cy, rx * 1.18, ry * 1.25, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = `rgba(42,23,8,${a * 0.9})`; x.beginPath(); x.ellipse(cx, cy, rx * 0.72, ry * 0.6, 0, 0, Math.PI * 2); x.fill(); x.restore();
}

// ---------- sky, parallax clouds, far hills, time-of-day ----------
// calm turquoise sea with soft swells; a light golden-hour tint in the evening
const WAVES = (() => { let k = 11; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; return Array.from({ length: 70 }, () => [r(), r(), 8 + r() * 22, r()]); })();
export function sky(x, W, H, phase) {
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#46C7DA'); g.addColorStop(0.55, C.sea); g.addColorStop(1, C.sea2);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // slow darker swells + bright wave flecks
  x.save(); x.fillStyle = 'rgba(10,90,120,.10)';
  for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((i * 0.37 % 1) * W, (i * 0.23 % 1) * H, W * 0.22, H * 0.05, 0, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineCap = 'round'; x.lineWidth = 2;
  for (const [u, v, l, a] of WAVES) { x.globalAlpha = 0.25 + a * 0.5; const px = u * W, py = v * H; x.beginPath(); x.moveTo(px - l / 2, py); x.quadraticCurveTo(px, py - 3, px + l / 2, py); x.stroke(); }
  x.restore();
  const gold = phase > 0.55 && phase < 0.9 ? Math.sin((phase - 0.55) / 0.35 * Math.PI) : 0;
  if (gold > 0) { x.fillStyle = `rgba(255,170,80,${0.12 * gold})`; x.fillRect(0, 0, W, H); }
}
const PUFFS = [[0, 0, 26], [28, -8, 22], [-28, -4, 20], [52, 6, 16], [-50, 8, 14]];
export function cloud(x, cx, cy, s, a = 0.9) {
  x.save(); x.globalAlpha = a;
  x.fillStyle = '#F6DCC4'; for (const [dx, dy, r] of PUFFS) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s + 5 * s, r * s, 0, 7); x.fill(); }   // warm underside
  x.fillStyle = '#fff'; for (const [dx, dy, r] of PUFFS) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 7); x.fill(); }
  x.restore();
}
// a small distant sandbar with a palm, sitting on the sea
export function farIsland(x, cx, cy, s) {
  x.save(); x.globalAlpha = 0.85;
  x.fillStyle = 'rgba(127,224,230,.7)'; x.beginPath(); x.ellipse(cx, cy + 4 * s, 58 * s, 14 * s, 0, 0, 7); x.fill();
  x.fillStyle = C.sand; x.beginPath(); x.ellipse(cx, cy, 42 * s, 10 * s, 0, 0, 7); x.fill();
  x.fillStyle = '#8CCB5E'; x.beginPath(); x.ellipse(cx - 4 * s, cy - 3 * s, 26 * s, 6 * s, 0, 0, 7); x.fill();
  x.strokeStyle = '#8F5E32'; x.lineWidth = 3 * s; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + 6 * s, cy - 4 * s); x.quadraticCurveTo(cx + 2 * s, cy - 24 * s, cx + 8 * s, cy - 40 * s); x.stroke();
  x.fillStyle = C.leaf; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; x.beginPath(); x.ellipse(cx + 8 * s + Math.cos(a) * 12 * s, cy - 40 * s + Math.sin(a) * 4 * s, 12 * s, 3.5 * s, a, 0, 7); x.fill(); }
  x.restore();
}
// ---------- the floating island plateau ----------
// seeded detail for the plateau (same every frame)
const ISLD = (() => { let k = 7; const r = () => (k = (k * 16807) % 2147483647) / 2147483647; const out = { patches: [], dapples: [], strata: [], stones: [] };
  for (let i = 0; i < 30; i++) out.patches.push([r() * 2 - 1, r() * 2 - 1, 30 + r() * 70, 10 + r() * 20, r() < 0.5]);
  for (let i = 0; i < 46; i++) out.dapples.push([r() * 2 - 1, r() * 2 - 1, 3 + r() * 5]);
  for (let i = 0; i < 3; i++) out.strata.push(0.25 + i * 0.25 + r() * 0.05);
  for (let i = 0; i < 14; i++) out.stones.push([r() * Math.PI, 8 + r() * 14, r()]);
  return out; })();
export function island(x, cx, cy, rx, ry) {
  x.save();
  const depth = 70;
  // shallows and a soft foam band where the island meets the sea
  x.fillStyle = 'rgba(127,224,230,.55)'; x.beginPath(); x.ellipse(cx, cy + depth + 8, rx + 46, ry + 40, 0, 0, 7); x.fill();
  x.fillStyle = 'rgba(160,236,238,.6)'; x.beginPath(); x.ellipse(cx, cy + depth + 4, rx + 22, ry + 20, 0, 0, 7); x.fill();
  x.strokeStyle = 'rgba(244,255,252,.55)'; x.lineWidth = 10; x.beginPath(); x.ellipse(cx, cy + depth + 3, rx + 9, ry + 9, 0, 0.02, Math.PI - 0.02); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx, cy + depth + 1, rx + 4, ry + 4, 0, 0.02, Math.PI - 0.02); x.stroke();
  // earthy cliff (front face) with soft strata, shaded at the base
  const cg = x.createLinearGradient(0, cy, 0, cy + ry + depth); cg.addColorStop(0, '#C9925A'); cg.addColorStop(0.6, '#A8723F'); cg.addColorStop(1, '#7E5230');
  x.fillStyle = cg; x.beginPath(); x.ellipse(cx, cy + depth, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); x.closePath(); x.fill();
  x.save(); x.beginPath(); x.ellipse(cx, cy + depth, rx, ry, 0, 0, Math.PI); x.lineTo(cx - rx, cy); x.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); x.clip();
  x.strokeStyle = 'rgba(255,225,180,.28)'; x.lineWidth = 3;
  for (const f of ISLD.strata) { x.beginPath(); x.ellipse(cx, cy + depth * f, rx, ry, 0, 0.1, Math.PI - 0.1); x.stroke(); }
  for (const [a, w, k] of ISLD.stones) { const px = cx + Math.cos(a) * rx * 0.97, py = cy + Math.sin(a) * ry + depth * (0.35 + k * 0.45); x.fillStyle = k < 0.5 ? '#B98A5C' : '#94683F'; x.beginPath(); x.ellipse(px, py, w, w * 0.55, 0, 0, 7); x.fill(); }
  x.restore();
  // grass top: sunlit from the top-left, layered patches and dapples, a darker grass lip over the cliff
  x.fillStyle = '#5E9A3A'; x.beginPath(); x.ellipse(cx, cy + 8, rx, ry, 0, 0, 7); x.fill();
  const g = x.createRadialGradient(cx - rx * 0.35, cy - ry * 0.55, 30, cx, cy, rx);
  g.addColorStop(0, '#B6E07A'); g.addColorStop(0.55, '#8FCB5A'); g.addColorStop(1, '#6FB345');
  x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
  x.save(); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.clip();
  for (const [u, v, w, h, dark] of ISLD.patches) { x.fillStyle = dark ? 'rgba(60,120,40,.18)' : 'rgba(225,250,170,.25)'; x.beginPath(); x.ellipse(cx + u * rx * 0.9, cy + v * ry * 0.85, w, h, 0, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(255,255,215,.3)'; for (const [u, v, r] of ISLD.dapples) { x.beginPath(); x.ellipse(cx + u * rx * 0.9, cy + v * ry * 0.85, r * 1.6, r * 0.7, 0, 0, 7); x.fill(); }
  x.restore();
  x.strokeStyle = 'rgba(70,120,40,.35)'; x.lineWidth = 4; x.beginPath(); x.ellipse(cx, cy + 2, rx - 2, ry - 2, 0, 0.1, Math.PI - 0.1); x.stroke();
  x.restore();
}
// cobblestone path along a polyline (pts = [[x,y],…]); stones are seeded so they don't flicker
export function cobble(x, pts, w = 30) {
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = '#D9C29A'; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
  let k = 3; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = pts[i - 1], [c, d] = pts[i], L = Math.hypot(c - a, d - b), n = Math.ceil(L / 11);
    for (let j = 0; j < n; j++) for (let lane = -1; lane <= 1; lane++) {
      const u = (j + 0.5 + (lane ? 0.5 : 0)) / n, px = a + (c - a) * u + (d - b) / L * lane * w * 0.3, py = b + (d - b) * u - (c - a) / L * lane * w * 0.3;
      const sz = 4.5 + r() * 2.5; x.fillStyle = r() < 0.5 ? '#EBDDBF' : '#C9B38A';
      x.beginPath(); x.ellipse(px + (r() - 0.5) * 3, py + (r() - 0.5) * 2, sz, sz * 0.62, 0, 0, 7); x.fill();
    }
  }
  x.restore();
}
// water channel along a polyline: wood/stone edged, flowing highlights
export function canal(x, pts, t, still, w = 14) {
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  const path = () => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); };
  path(); x.strokeStyle = '#9C7B55'; x.lineWidth = w + 7; x.stroke();
  path(); x.strokeStyle = '#3FB8D8'; x.lineWidth = w; x.stroke();
  path(); x.strokeStyle = 'rgba(160,236,245,.8)'; x.lineWidth = w * 0.35; x.stroke();
  if (!still) { x.setLineDash([7, 18]); x.lineDashOffset = -t * 26; path(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2; x.stroke(); x.setLineDash([]); }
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
  if (IMG.palm) { const k2 = Math.sin(t * 1.3 + px * 0.01) * 4 * sway + Math.sin(kick * 18) * kick * 10; x.save(); x.translate(px, py); x.transform(1, 0, -k2 / (110 * s), 1, 0, 0); sprite(x, 'palm', 0, 0, s); x.restore(); return; }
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
  if (sprite(x, 'bush', px, py, s)) return;
  x.save(); line(x, 3);
  x.fillStyle = '#3F9A3E'; x.beginPath(); x.arc(px - 10 * s, py - 10 * s, 13 * s, 0, 7); x.arc(px + 8 * s, py - 12 * s, 15 * s, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#68BE55'; x.beginPath(); x.arc(px - 6 * s, py - 16 * s, 8 * s, 0, 7); x.arc(px + 6 * s, py - 19 * s, 8 * s, 0, 7); x.fill();
  const fl = ['#FF8FB1', '#FFF2F6', '#FFD45C'];
  for (const [a, b, i] of [[-12, -14, 0], [0, -24, 1], [10, -12, 2], [14, -20, 0], [-4, -8, 1]]) { x.fillStyle = fl[i]; x.beginPath(); x.arc(px + a * s, py + b * s, 2.6 * s, 0, 7); x.fill(); }
  x.restore();
}
export function rock(x, px, py, s) {
  shadow(x, px, py + 2, 15 * s, 5 * s, 0.15);
  if (sprite(x, 'rock', px, py, s)) return;
  x.save(); line(x, 2.5);
  const g = x.createLinearGradient(px - 14 * s, py - 16 * s, px + 14 * s, py); g.addColorStop(0, '#D8D2C6'); g.addColorStop(1, C.rockg2);
  x.fillStyle = g; x.beginPath(); x.moveTo(px - 15 * s, py); x.quadraticCurveTo(px - 16 * s, py - 12 * s, px - 4 * s, py - 15 * s); x.quadraticCurveTo(px + 12 * s, py - 16 * s, px + 15 * s, py - 3 * s); x.lineTo(px + 14 * s, py); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(px - 5 * s, py - 10 * s, 5 * s, 2.2 * s, -0.3, 0, 7); x.fill(); x.restore();
}
// ---------- field plot ----------
export function plot(x, p, t, sway, ghost) {
  const { x: px, y: py, w, h } = p;
  shadow(x, px + w / 2, py + h + 3, w * 0.54, 8, 0.16);
  x.save();
  if (!IMG.plot) {
    line(x, 3); x.fillStyle = '#A26A36'; rr(x, px - 5, py - 4, w + 10, h + 10, 8); x.fill(); x.stroke();
    x.fillStyle = '#C48B52'; rr(x, px - 5, py - 4, w + 10, 5, 3); x.fill();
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
function seed(x, a, b) { x.fillStyle = '#FFE9A8'; x.strokeStyle = C.outline; x.lineWidth = 1.6; x.beginPath(); x.ellipse(a, b, 4, 3, 0.4, 0, 7); x.fill(); x.stroke(); }
function stalk(x, cx, cy, g, ripe, t, sway, s) {
  const hgt = (8 + 26 * g) * s, sw = Math.sin(t * 2.2) * 3 * sway * g;
  x.save(); x.strokeStyle = ripe ? '#B98B2A' : C.sprout; x.lineWidth = 2.5; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + sw / 2, cy - hgt / 2, cx + sw, cy - hgt); x.stroke();
  if (g > 0.3) { x.fillStyle = ripe ? '#C9A24E' : C.sprout; x.beginPath(); x.ellipse(cx + sw * 0.4 - 4 * s, cy - hgt * 0.45, 5 * s, 1.8 * s, -0.6, 0, 7); x.fill(); }
  if (g > 0.5) { x.fillStyle = ripe ? C.wheat : '#9BD27A'; x.strokeStyle = C.outline; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx + sw, cy - hgt - 4 * s, 4 * s, 8 * s, sw * 0.04, 0, 7); x.fill(); x.stroke();
    if (ripe) { x.strokeStyle = '#B98B2A'; x.lineWidth = 1; for (const d of [-1, 0, 1]) { x.beginPath(); x.moveTo(cx + sw + d * 2 * s, cy - hgt - 10 * s); x.lineTo(cx + sw + d * 5 * s, cy - hgt - 17 * s); x.stroke(); } }
    x.strokeStyle = 'rgba(42,23,8,.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx + sw, cy - hgt - 10 * s); x.lineTo(cx + sw, cy - hgt + 2 * s); x.stroke(); }
  else { x.fillStyle = C.sprout; x.beginPath(); x.ellipse(cx + sw - 3, cy - hgt, 4, 2, -0.6, 0, 7); x.ellipse(cx + sw + 3, cy - hgt, 4, 2, 0.6, 0, 7); x.fill(); }
  x.restore();
}
// ---------- buildings ----------
// المخزن: a Najdi mud-brick storehouse. tier 2+: white plaster trims, tier 3+: a lantern by the door, tier 4: painted door + flag.
// the farmhouse / storehouse: sandstone walls, terracotta tile roof with a chimney, a covered porch, flower pots.
// tier 2+: flower boxes · tier 3+: porch lantern · tier 4: a little flag
export function barn(x, px, py, s, squash = 0, tier = 1, t = 0) {
  shadow(x, px, py + 4, 104 * s, 22 * s, 0.24);
  if (sprite(x, 'barn', px, py, s)) return;
  x.save(); x.translate(px, py); x.scale(1 + squash * 0.05, 1 - squash * 0.06); line(x, 3);
  // walls
  const wg = x.createLinearGradient(-90 * s, 0, 90 * s, 0); wg.addColorStop(0, '#F1DDB4'); wg.addColorStop(1, C.sandstone2);
  x.fillStyle = wg; rr(x, -86 * s, -88 * s, 150 * s, 88 * s, 4); x.fill(); x.stroke();
  x.fillStyle = 'rgba(150,110,70,.18)'; for (const [a, b, w2] of [[-70, -70, 18], [-30, -40, 14], [20, -76, 16], [40, -28, 12], [-60, -22, 14]]) { rr(x, a * s, b * s, w2 * s, 7 * s, 2); x.fill(); }
  // side wing (lower) on the right
  x.fillStyle = C.sandstone2; rr(x, 50 * s, -62 * s, 50 * s, 62 * s, 3); x.fill(); x.stroke();
  // main roof: terracotta tiles
  const roof = (a, b, c, d, peak) => { const rg = x.createLinearGradient(0, peak, 0, b); rg.addColorStop(0, '#E07A48'); rg.addColorStop(1, C.terra2);
    x.fillStyle = rg; x.beginPath(); x.moveTo(a, b); x.lineTo((a + c) / 2 - 10 * s, peak); x.lineTo((a + c) / 2 + 10 * s, peak); x.lineTo(c, d); x.closePath(); x.fill(); x.stroke();
    x.save(); x.clip(); x.strokeStyle = 'rgba(120,40,15,.28)'; x.lineWidth = 2; for (let yy = peak + 9 * s; yy < b; yy += 9 * s) { x.beginPath(); x.moveTo(a - 20 * s, yy); x.lineTo(c + 20 * s, yy); x.stroke(); } x.restore(); };
  // chimney behind the roof
  x.fillStyle = C.sandstone2; rr(x, 22 * s, -150 * s, 16 * s, 34 * s, 2); x.fill(); x.stroke(); x.fillStyle = C.terra2; rr(x, 20 * s, -154 * s, 20 * s, 6 * s, 2); x.fill();
  roof(-98 * s, -84 * s, 76 * s, -84 * s, -140 * s);
  roof(44 * s, -58 * s, 108 * s, -58 * s, -92 * s);
  // windows with shutters + door + porch
  const win = (a, b) => { x.fillStyle = '#7FC4D8'; rr(x, a, b, 18 * s, 20 * s, 3); x.fill(); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a + 9 * s, b + 2); x.lineTo(a + 9 * s, b + 20 * s - 2); x.stroke(); line(x, 3);
    x.fillStyle = '#4E9B8F'; rr(x, a - 7 * s, b, 6 * s, 20 * s, 2); x.fill(); rr(x, a + 19 * s, b, 6 * s, 20 * s, 2); x.fill(); };
  win(-64 * s, -70 * s); win(30 * s, -70 * s); win(66 * s, -46 * s);
  x.fillStyle = tier >= 4 ? '#0E7C7B' : '#9A5E2E'; x.beginPath(); x.moveTo(-26 * s, 0); x.lineTo(-26 * s, -44 * s); x.quadraticCurveTo(-8 * s, -60 * s, 10 * s, -44 * s); x.lineTo(10 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = C.gold; x.beginPath(); x.arc(4 * s, -22 * s, 2.5 * s, 0, 7); x.fill();
  // porch roof on wooden posts
  x.fillStyle = '#C48B52'; for (const d of [-44, 26]) { rr(x, (d - 2) * s, -54 * s, 5 * s, 54 * s, 1); x.fill(); x.stroke(); }
  x.fillStyle = C.terra; x.beginPath(); x.moveTo(-54 * s, -50 * s); x.lineTo(36 * s, -50 * s); x.lineTo(30 * s, -64 * s); x.lineTo(-48 * s, -64 * s); x.closePath(); x.fill(); x.stroke();
  // steps
  x.fillStyle = '#D7C2A0'; rr(x, -34 * s, -4 * s, 52 * s, 8 * s, 2); x.fill(); x.stroke();
  // vine with flowers on the front wall
  x.strokeStyle = '#3E9B47'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-86 * s, -10 * s); x.quadraticCurveTo(-70 * s, -60 * s, -40 * s, -80 * s); x.stroke();
  for (const [a, b] of [[-82, -28], [-74, -50], [-60, -68], [-46, -78]]) { x.fillStyle = '#FF8FB1'; x.beginPath(); x.arc(a * s, b * s, 3 * s, 0, 7); x.fill(); }
  if (tier >= 2) for (const a of [-64, 30]) { x.fillStyle = '#9A5E2E'; rr(x, (a - 2) * s, -50 * s, 22 * s, 6 * s, 2); x.fill(); x.fillStyle = '#FF6B9A'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc((a + 2 + i * 5) * s, -52 * s, 2.6 * s, 0, 7); x.fill(); } }
  if (tier >= 3) lantern(x, 34 * s, -50 * s, s, t);
  if (tier >= 4) { line(x, 2.5); x.beginPath(); x.moveTo(-6 * s, -140 * s); x.lineTo(-6 * s, -166 * s); x.stroke(); x.fillStyle = '#1E9E5A'; x.beginPath(); x.moveTo(-6 * s, -166 * s); x.quadraticCurveTo(6 * s, -162 * s + Math.sin(t * 4) * 2, 16 * s, -162 * s); x.lineTo(-6 * s, -154 * s); x.closePath(); x.fill(); x.stroke(); }
  x.restore();
  pot(x, px - 60 * s, py + 2, 0.55 * s, true); pot(x, px + 34 * s, py + 2, 0.5 * s, true);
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
// hen house: a small wooden coop on stilts with a ramp
export function coop(x, px, py, s) {
  shadow(x, px, py + 4, 52 * s, 12 * s, 0.22);
  if (sprite(x, 'coop', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3);
  x.fillStyle = '#8E5A2C'; for (const d of [-30, 26]) { rr(x, (d - 2) * s, -18 * s, 5 * s, 18 * s, 1); x.fill(); }
  const wg = x.createLinearGradient(-36 * s, 0, 36 * s, 0); wg.addColorStop(0, '#D9A36A'); wg.addColorStop(1, '#B27A45');
  x.fillStyle = wg; rr(x, -36 * s, -56 * s, 72 * s, 40 * s, 4); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(90,50,20,.25)'; x.lineWidth = 1.5; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(-36 * s + i * 14.4 * s, -55 * s); x.lineTo(-36 * s + i * 14.4 * s, -17 * s); x.stroke(); }
  line(x, 3); x.fillStyle = C.terra; x.beginPath(); x.moveTo(-44 * s, -52 * s); x.lineTo(0, -80 * s); x.lineTo(44 * s, -52 * s); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#4A2A14'; x.beginPath(); x.moveTo(-9 * s, -17 * s); x.lineTo(-9 * s, -32 * s); x.arc(0, -32 * s, 9 * s, Math.PI, 0); x.lineTo(9 * s, -17 * s); x.closePath(); x.fill();
  x.fillStyle = '#C48B52'; x.beginPath(); x.moveTo(-8 * s, -17 * s); x.lineTo(8 * s, -17 * s); x.lineTo(14 * s, 4 * s); x.lineTo(-2 * s, 4 * s); x.closePath(); x.fill(); x.stroke();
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
  if (st.blink) { x.strokeStyle = C.outline; x.lineWidth = 1.3; x.beginPath(); x.moveTo(1 * s, -1 * s); x.lineTo(3.6 * s, -1 * s); x.stroke(); }
  else { x.fillStyle = C.ink; x.beginPath(); x.arc(2 * s, -1 * s, 1.3 * s, 0, 7); x.fill(); }
  x.restore();
  x.restore();
}
export function well(x, px, py, s, t, still) {
  shadow(x, px, py + 4, 36 * s, 9 * s, 0.22);
  if (sprite(x, 'well', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3);
  // stone ring
  x.fillStyle = '#BDB6AA'; x.beginPath(); x.ellipse(0, -10 * s, 30 * s, 12 * s, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#A9A195'; x.fillRect(-30 * s, -14 * s, 60 * s, 14 * s); x.beginPath(); x.ellipse(0, 0, 30 * s, 11 * s, 0, 0, Math.PI); x.fill();
  x.strokeStyle = 'rgba(80,70,60,.35)'; x.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 12 * s, -12 * s); x.lineTo(i * 12 * s, 6 * s); x.stroke(); }
  x.fillStyle = '#2E9FC9'; x.beginPath(); x.ellipse(0, -11 * s, 22 * s, 8 * s, 0, 0, 7); x.fill();
  if (!still) { const r = (t % 2) / 2; x.strokeStyle = `rgba(255,255,255,${0.8 * (1 - r)})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, -11 * s, 22 * s * r, 8 * s * r, 0, 0, 7); x.stroke(); }
  // wooden posts, crossbar with rope and bucket, shingle roof
  x.fillStyle = '#A26A36'; for (const d of [-26, 22]) { rr(x, d * s, -66 * s, 5 * s, 56 * s, 1); x.fill(); }
  x.strokeStyle = '#7A4A22'; x.lineWidth = 3; x.beginPath(); x.moveTo(-26 * s, -48 * s); x.lineTo(27 * s, -48 * s); x.stroke();
  x.strokeStyle = '#C9A77C'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -48 * s); x.lineTo(0, -30 * s); x.stroke();
  line(x, 2); x.fillStyle = '#8E5A2C'; rr(x, -6 * s, -32 * s, 12 * s, 10 * s, 2); x.fill(); x.stroke();
  line(x, 3); x.fillStyle = C.terra; x.beginPath(); x.moveTo(-38 * s, -60 * s); x.lineTo(0, -86 * s); x.lineTo(38 * s, -60 * s); x.closePath(); x.fill(); x.stroke();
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
  x.restore(); x.strokeStyle = C.outline; x.lineWidth = 2.5; x.strokeRect(a, b, w, h);
}
// سوق الديرة: a palm-wood stall with a Sadu (السدو) awning, a Sadu carpet in front, baskets of dates and wheat, clay jars.
// سوق الديرة: two little stalls with colourful striped awnings and crates of produce
function stallOne(x, ox, s, c1, c2, goods) {
  x.save(); x.translate(ox, 0); line(x, 3);
  x.fillStyle = '#A26A36'; for (const d of [-40, 36]) { rr(x, d * s, -88 * s, 5 * s, 88 * s, 1); x.fill(); }
  // counter with crates
  x.fillStyle = '#C48B52'; rr(x, -44 * s, -30 * s, 88 * s, 30 * s, 3); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(90,50,20,.3)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-42 * s, -15 * s); x.lineTo(42 * s, -15 * s); x.stroke(); line(x, 3);
  goods.forEach(([col, dots], i) => { const cx0 = (-28 + i * 28) * s;
    x.fillStyle = '#9A6A3A'; rr(x, cx0 - 12 * s, -40 * s, 24 * s, 11 * s, 2); x.fill(); x.stroke();
    x.fillStyle = col; for (let k = 0; k < dots; k++) { x.beginPath(); x.arc(cx0 + (k % 3 - 1) * 6 * s, -41 * s - Math.floor(k / 3) * 4 * s, 3.4 * s, 0, 7); x.fill(); } });
  // striped awning with a scalloped edge
  const top = -100 * s, W = 96 * s;
  for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? c2 : c1; x.beginPath(); x.moveTo(-W / 2 + i * W / 6, top); x.lineTo(-W / 2 + (i + 1) * W / 6, top); x.lineTo(-W / 2 + (i + 1) * W / 6 + 4 * s, top + 22 * s); x.lineTo(-W / 2 + i * W / 6 + 4 * s, top + 22 * s); x.closePath(); x.fill(); }
  x.beginPath(); x.moveTo(-W / 2, top); x.lineTo(W / 2, top); x.lineTo(W / 2 + 4 * s, top + 22 * s); x.lineTo(-W / 2 + 4 * s, top + 22 * s); x.closePath(); x.stroke();
  for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? c2 : c1; x.beginPath(); x.arc(-W / 2 + 4 * s + (i + 0.5) * W / 6, top + 22 * s, W / 12, 0, Math.PI); x.fill(); x.stroke(); }
  x.restore();
}
export function stall(x, px, py, s, tier) {
  shadow(x, px, py + 4, 110 * s, 18 * s, 0.22);
  if (sprite(x, 'market', px, py, s)) return;
  x.save(); x.translate(px, py);
  stallOne(x, -52 * s, s, '#F08A5D', '#FFF4E6', [['#F2C14E', 6], ['#E5484D', 5], ['#7CC25B', 6]]);
  stallOne(x, 52 * s, s, tier >= 4 ? '#7E57C2' : '#2BAFA8', '#FFF4E6', [['#B5541F', 6], ['#FF9F43', 5], ['#F2C14E', 6]]);
  x.restore();
  basket(x, px - 112 * s, py + 2 * s, s * 1.1, C.wheat, false);
  basket(x, px + 110 * s, py + 2 * s, s * 1.1, '#7A2E12', true);
  if (tier >= 2) lantern(x, px, py - 82 * s, s * 0.9, 0);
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
  if (sprite(x, 'pot', px, py, s)) return;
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
// stone windmill: round tower, conical terracotta cap, wooden lattice sails (sails spin as their own part)
export function windmill(x, px, py, s, t, still, part) {
  if (part === 'sails') { x.save(); x.translate(px, py); line(x, 3); millSails(x, s); x.restore(); return; }
  shadow(x, px, py + 4, 46 * s, 11 * s, 0.22);
  if (sprite(x, 'windmill', px, py, s)) return;
  x.save(); x.translate(px, py); line(x, 3);
  const wg = x.createLinearGradient(-34 * s, 0, 34 * s, 0); wg.addColorStop(0, '#EDE1C9'); wg.addColorStop(0.6, '#D6C4A2'); wg.addColorStop(1, '#B9A57F');
  x.fillStyle = wg; x.beginPath(); x.moveTo(-34 * s, 0); x.lineTo(-26 * s, -112 * s); x.lineTo(26 * s, -112 * s); x.lineTo(34 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = 'rgba(140,120,90,.3)'; for (const [a, b] of [[-20, -20], [6, -40], [-14, -64], [12, -86], [-6, -100], [16, -12]]) { rr(x, a * s, b * s, 14 * s, 7 * s, 2); x.fill(); }
  x.fillStyle = '#7A4A22'; x.beginPath(); x.moveTo(-10 * s, 0); x.lineTo(-10 * s, -22 * s); x.arc(0, -22 * s, 10 * s, Math.PI, 0); x.lineTo(10 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = '#7FC4D8'; rr(x, -6 * s, -76 * s, 12 * s, 14 * s, 6 * s); x.fill(); x.stroke();
  const rg = x.createLinearGradient(0, -150 * s, 0, -108 * s); rg.addColorStop(0, '#E07A48'); rg.addColorStop(1, C.terra2);
  x.fillStyle = rg; x.beginPath(); x.moveTo(-32 * s, -106 * s); x.quadraticCurveTo(0, -170 * s, 32 * s, -106 * s); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = 'rgba(0,0,0,.08)'; x.beginPath(); x.ellipse(0, -107 * s, 30 * s, 5 * s, 0, 0, 7); x.fill();
  if (part !== 'body') { x.translate(PIV.mill[0] * s, PIV.mill[1] * s); x.rotate(still ? 0.3 : t * 0.9); millSails(x, s); }
  x.restore();
}
function millSails(x, s) {
  if (spriteC(x, 'windmill_sails', 0, 0, s)) return;
  for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2);
    x.strokeStyle = '#8E5A2C'; x.lineWidth = 4 * s; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -72 * s); x.stroke();
    x.fillStyle = 'rgba(250,240,220,.95)'; x.beginPath(); x.moveTo(2 * s, -14 * s); x.lineTo(18 * s, -14 * s); x.lineTo(18 * s, -70 * s); x.lineTo(2 * s, -70 * s); x.closePath(); x.fill();
    x.strokeStyle = '#A26A36'; x.lineWidth = 1.6; x.strokeRect(2 * s, -70 * s, 16 * s, 56 * s);
    for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(2 * s, -14 * s - k * 11.2 * s); x.lineTo(18 * s, -14 * s - k * 11.2 * s); x.stroke(); } }
  line(x, 3); x.fillStyle = '#7A4A22'; x.beginPath(); x.arc(0, 0, 7 * s, 0, 7); x.fill(); x.stroke();
}
function sawBlade(x, s) {
  if (spriteC(x, 'saw_blade', 0, 0, s)) return;
  line(x, 3);
  x.fillStyle = '#D6E0EA'; x.beginPath(); x.moveTo(-34 * s, 0); x.lineTo(30 * s, -6 * s); x.lineTo(30 * s, 8 * s); x.lineTo(-34 * s, 8 * s); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = C.outline; x.lineWidth = 1.2; for (let i = 0; i < 10; i++) { const u = -32 + i * 6.2; x.beginPath(); x.moveTo(u * s, 8 * s); x.lineTo((u + 3) * s, 11 * s); x.lineTo((u + 6) * s, 8 * s); x.stroke(); }
  line(x, 3); x.fillStyle = C.clay; rr(x, 28 * s, -10 * s, 18 * s, 20 * s, 5); x.fill(); x.stroke();
}
// wooden rail fence: posts with caps and two rails
export function fence(x, a, b, c, d) {
  x.save(); x.lineCap = 'round';
  const n = Math.max(2, Math.round(Math.hypot(c - a, d - b) / 28));
  x.strokeStyle = '#8E5A2C'; x.lineWidth = 4.5;
  x.beginPath(); x.moveTo(a, b - 15); x.lineTo(c, d - 15); x.moveTo(a, b - 7); x.lineTo(c, d - 7); x.stroke();
  x.strokeStyle = 'rgba(255,220,170,.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(a, b - 16.5); x.lineTo(c, d - 16.5); x.stroke();
  for (let i = 0; i <= n; i++) { const px = a + (c - a) * i / n, py = b + (d - b) * i / n;
    x.fillStyle = '#A26A36'; x.fillRect(px - 3, py - 22, 6, 23); x.fillStyle = '#C48B52'; x.fillRect(px - 3, py - 22, 2.5, 23);
    x.fillStyle = '#7A4A22'; x.beginPath(); x.moveTo(px - 3.5, py - 22); x.lineTo(px, py - 26); x.lineTo(px + 3.5, py - 22); x.closePath(); x.fill(); }
  x.restore();
}
export function bunting(x, a, b, c, d, t) {
  x.save(); x.strokeStyle = C.outline; x.lineWidth = 2; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2, Math.max(b, d) + 20, c, d); x.stroke();
  const cols = ['#E5484D', C.gold, '#2EC4F1', '#3DD68C'];
  for (let i = 1; i < 10; i++) { const u = i / 10, px = (1 - u) * (1 - u) * a + 2 * (1 - u) * u * (a + c) / 2 + u * u * c, py = (1 - u) * (1 - u) * b + 2 * (1 - u) * u * (Math.max(b, d) + 20) + u * u * d;
    x.fillStyle = cols[i % 4]; x.beginPath(); x.moveTo(px - 6, py); x.lineTo(px + 6, py); x.lineTo(px + Math.sin(t * 3 + i) * 2, py + 14); x.closePath(); x.fill(); x.stroke(); }
  x.restore();
}
export function villager(x, px, py, s, k, t, waiting) {
  const cols = [['#2E7D6B', '#F4C9A3'], ['#B5468B', '#E9B48A'], ['#3B6FB6', '#D9A47A']][k % 3];
  shadow(x, px, py + 2, 16 * s, 5 * s, 0.2);
  if (sprite(x, 'villager_' + (k % 3), px, py, s)) return;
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
// منجم صقّور: a grey rock mound with a timber-framed entrance, rail tracks and a cart, ore glints
export function mine(x, px, py, s, t, kick = 0, part) {
  shadow(x, px, py + 4, 86 * s, 16 * s, 0.24);
  const jx = kick > 0 ? Math.sin(kick * 60) * 3 * kick : 0;
  if (sprite(x, 'mine', px + jx, py, s)) return;
  x.save(); x.translate(px + jx, py); line(x, 3);
  const rg = x.createLinearGradient(-80 * s, -100 * s, 80 * s, 0); rg.addColorStop(0, '#DAD4C8'); rg.addColorStop(1, '#8F887E');
  x.fillStyle = rg;
  x.beginPath(); x.moveTo(-84 * s, 0); x.quadraticCurveTo(-86 * s, -60 * s, -46 * s, -84 * s); x.quadraticCurveTo(-10 * s, -108 * s, 28 * s, -92 * s); x.quadraticCurveTo(76 * s, -78 * s, 82 * s, -30 * s); x.lineTo(84 * s, 0); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.28)'; for (const [a, b, w2] of [[-50, -70, 22], [-4, -90, 18], [40, -70, 16]]) { x.beginPath(); x.ellipse(a * s, b * s, w2 * s, 7 * s, -0.3, 0, 7); x.fill(); }
  x.strokeStyle = 'rgba(90,85,78,.45)'; x.lineWidth = 2; for (const [a, b, c, d] of [[-60, -40, -40, -55], [30, -60, 52, -48], [-20, -80, 0, -70]]) { x.beginPath(); x.moveTo(a * s, b * s); x.lineTo(c * s, d * s); x.stroke(); }
  // timber frame + dark entrance
  line(x, 3); x.fillStyle = '#3A2A1C'; x.beginPath(); x.moveTo(-24 * s, 0); x.lineTo(-24 * s, -40 * s); x.quadraticCurveTo(0, -56 * s, 24 * s, -40 * s); x.lineTo(24 * s, 0); x.closePath(); x.fill();
  x.fillStyle = '#A26A36'; rr(x, -30 * s, -48 * s, 7 * s, 48 * s, 1); x.fill(); rr(x, 23 * s, -48 * s, 7 * s, 48 * s, 1); x.fill(); rr(x, -34 * s, -52 * s, 68 * s, 8 * s, 2); x.fill(); x.stroke();
  // rails running out of the mine
  x.strokeStyle = '#7A6E62'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(-10 * s, 0); x.lineTo(-24 * s, 26 * s); x.moveTo(10 * s, 0); x.lineTo(6 * s, 26 * s); x.stroke();
  x.strokeStyle = '#8E5A2C'; x.lineWidth = 3; for (let k = 0; k < 4; k++) { const u = k / 3; x.beginPath(); x.moveTo(-12 * s - 12 * s * u, 4 * s + 20 * s * u); x.lineTo(12 * s - 6 * s * u, 4 * s + 20 * s * u); x.stroke(); }
  if (part !== 'base') for (const [a, b, ph] of MINE_GLINTS) { const g = Math.max(0, Math.sin(t * 2 + ph)); sparkle(x, a * s, b * s, 3 + g * 5 * s, 0.35 + 0.65 * g, '#E8F1FA'); }
  // ore cart
  line(x, 2.5); x.fillStyle = '#7B8794'; rr(x, 40 * s, -18 * s, 34 * s, 16 * s, 3); x.fill(); x.stroke();
  x.fillStyle = '#B9C4CE'; x.beginPath(); x.ellipse(57 * s, -19 * s, 15 * s, 5 * s, 0, 0, 7); x.fill();
  x.fillStyle = '#F2C14E'; for (const d of [-6, 2, 9]) { x.beginPath(); x.arc((57 + d) * s, -21 * s, 2.6 * s, 0, 7); x.fill(); }
  x.fillStyle = '#4A4A4A'; for (const d of [46, 68]) { x.beginPath(); x.arc(d * s, -1 * s, 4 * s, 0, 7); x.fill(); }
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
  else if (p.kind === 'chip') { x.fillStyle = p.c || '#C9B59A'; x.strokeStyle = C.outline; x.lineWidth = 1; x.beginPath(); x.moveTo(-3, -2); x.lineTo(3, -3); x.lineTo(2, 3); x.lineTo(-3, 2); x.closePath(); x.fill(); x.stroke(); }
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
    if (!art) {
      x.fillStyle = '#A26A36'; for (const d of [-34, 30]) { rr(x, d * s, -22 * s, 5 * s, 22 * s, 1); x.fill(); }
      x.fillStyle = '#C48B52'; rr(x, -40 * s, -28 * s, 80 * s, 9 * s, 3); x.fill(); x.stroke();
      x.fillStyle = '#9AA0A8'; rr(x, -12 * s, -34 * s, 24 * s, 7 * s, 3); x.fill(); x.stroke();
      const pg = x.createLinearGradient(-4 * s, 0, 4 * s, 0); pg.addColorStop(0, '#E8C25A'); pg.addColorStop(1, '#B98A2B');
      x.fillStyle = pg; rr(x, -3.5 * s, -66 * s, 7 * s, 34 * s, 2); x.fill(); x.stroke(); }
    if (part === 'base') { x.restore(); return; }
    x.translate(PIV.scale[0] * s, PIV.scale[1] * s);
  }
  x.rotate(tilt || 0);
  if (spriteC(x, 'scale_beam', 0, PIV.beam * s, s)) { x.restore(); return; }
  x.strokeStyle = glowK > 0 ? '#E0A800' : C.ink; x.lineWidth = 4; x.beginPath(); x.moveTo(-56 * s, 0); x.lineTo(56 * s, 0); x.stroke();
  for (const sx of [-1, 1]) {
    x.strokeStyle = C.outline; x.lineWidth = 2; x.beginPath(); x.moveTo(sx * 52 * s, 0); x.lineTo(sx * 40 * s, 26 * s); x.moveTo(sx * 52 * s, 0); x.lineTo(sx * 64 * s, 26 * s); x.stroke();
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
  if (part !== 'bench') { x.save(); x.translate(PIV.saw[0] * s + slide * s, PIV.saw[1] * s); x.rotate(-0.25 + Math.sin(t * 2) * 0.03); sawBlade(x, s); x.restore(); }
  for (let i = 0; i < Math.min(4, wood || 0); i++) { x.save(); x.translate(-70 * s + i * 4, -6 * s - i * 9 * s); icon(x, 'wood', 0, 0, 1.1 * s); x.restore(); }
  x.restore();
}
