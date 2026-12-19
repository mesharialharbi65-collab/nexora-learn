// درس ومرح — ديرتي PixiJS view (WebGL). The game keeps one scene description; this view turns it into sprites.
// Art comes from art.js: either final sprites (manifest / atlas) or the procedural drawings, baked once into a texture
// at the current zoom × device pixel ratio. Motion is done on the GPU with sprite transforms: squash-and-stretch,
// sway (skew), spin, bob, hops, flight arcs — plus grounded contact shadows that stay on the ground while things jump.
// If WebGL / Pixi is unavailable the game falls back to the Canvas 2D renderer (same scene, same input).
const PIXI_URL = './vendor/pixi.min.mjs?v=8.23.0';

export async function createPixiView(cv, { A, w, h, dpr, onLost }) {
  const PIXI = await import(PIXI_URL);
  const app = new PIXI.Application();
  await app.init({ canvas: cv, width: w, height: h, resolution: dpr, autoDensity: false, antialias: true, backgroundAlpha: 0,
    preference: 'webgl', autoStart: false, sharedTicker: false, powerPreference: 'low-power', hello: false });
  app.ticker.stop();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); onLost && onLost(); }, { once: true });

  const L = {};
  for (const k of ['bg', 'world', 'fg']) { L[k] = new PIXI.Container(); app.stage.addChild(L[k]); }
  for (const k of ['ground', 'rings', 'shadows', 'objs', 'fx']) { L[k] = new PIXI.Container(); L.world.addChild(L[k]); }
  L.objs.sortableChildren = true;

  let R = 1, Rs = dpr, frameNo = 0;
  const slots = new Map(), shared = new Map();
  const texFromCanvas = c => new PIXI.Texture({ source: new PIXI.CanvasSource({ resource: c }) });

  // draw into a canvas: box = [l, t, r, b] in the layer's units relative to the anchor; scale = pixels per unit
  function paint(canvas, box, scale, draw) {
    const [l, t, r, b] = box, W = Math.max(1, Math.ceil((r - l) * scale)), H = Math.max(1, Math.ceil((b - t) * scale));
    const resized = canvas.width !== W || canvas.height !== H;
    if (resized) { canvas.width = W; canvas.height = H; }
    const c = canvas.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(scale, 0, 0, scale, -l * scale, -t * scale);
    const was = A.FLAGS.shadows; A.FLAGS.shadows = false; try { draw(c); } finally { A.FLAGS.shadows = was; }
    return resized;
  }
  const scaleOf = layer => (layer === 'bg' || layer === 'fg') ? Rs : R;
  function sharedTex(key, box, draw, layer) {
    const sc = scaleOf(layer); let e = shared.get(key);
    if (e && e.sc === sc) return e;
    if (e) e.tex.destroy(true);
    const canvas = document.createElement('canvas'); paint(canvas, box, sc, draw);
    e = { tex: texFromCanvas(canvas), box, sc }; shared.set(key, e); return e;
  }
  function place(sp, box, sc, p) {
    const [l, t, r, b] = box;
    sp.anchor.set(-l / (r - l), -t / (b - t));
    sp.position.set(p.x || 0, p.y || 0);
    sp.scale.set((p.sx ?? 1) / sc, (p.sy ?? 1) / sc);
    sp.rotation = p.rot || 0; sp.skew.set(p.skx || 0, 0);
    sp.alpha = p.alpha ?? 1; sp.zIndex = p.z ?? sp.y; sp.tint = p.tint ?? 0xFFFFFF;
    sp.visible = true; sp._seen = frameNo;
  }
  const V = {
    PIXI, app, get R() { return R; },
    // the frame begins: camera → world transform, bake scale follows zoom (re-bake only when it changes by ≥ 25 %)
    begin(cam, dprNow) {
      frameNo++;
      const want = Math.max(0.75, Math.min(3, Math.round(cam.s * dprNow * 4) / 4));
      if (Math.abs(want - R) / R >= 0.24) { R = want; for (const e of shared.values()) e.tex.destroy(true); shared.clear(); for (const s of slots.values()) s.key = null; }
      L.world.position.set(cam.ox, cam.oy); L.world.scale.set(cam.s);
    },
    // a sprite owned by `slot`; its texture is re-drawn only when texKey (or zoom) changes
    obj(slot, layer, texKey, box, draw, p = {}) {
      const sc = scaleOf(layer); let s = slots.get(slot);
      if (!s) { s = { canvas: document.createElement('canvas'), sp: new PIXI.Sprite(), key: null, layer, tex: null }; L[layer].addChild(s.sp); slots.set(slot, s); }
      if (s.key !== texKey || s.sc !== sc) {
        const resized = paint(s.canvas, box, sc, draw);
        if (!s.tex || resized) { const old = s.tex; s.tex = texFromCanvas(s.canvas); s.sp.texture = s.tex; if (old) old.destroy(true); }
        else s.tex.source.update();
        s.key = texKey; s.sc = sc; s.box = box;
      }
      place(s.sp, s.box, sc, p); return s.sp;
    },
    // many sprites sharing one texture (tufts, particles, flying coins, clouds…)
    inst(slot, layer, key, box, draw, p = {}) {
      const e = sharedTex(key, box, draw, layer); let s = slots.get(slot);
      if (!s) { s = { sp: new PIXI.Sprite(), layer, shared: true }; L[layer].addChild(s.sp); slots.set(slot, s); }
      if (s.sp.texture !== e.tex) s.sp.texture = e.tex;
      place(s.sp, e.box, e.sc, p); return s.sp;
    },
    // a soft contact shadow that stays on the ground
    shadow(slot, x, y, rx, ry, a = 0.22) {
      return this.inst('sh:' + slot, 'shadows', 'shadow', [-32, -16, 32, 16], c => {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 32); g.addColorStop(0, 'rgba(42,23,8,.95)'); g.addColorStop(0.55, 'rgba(42,23,8,.55)'); g.addColorStop(1, 'rgba(42,23,8,0)');
        c.save(); c.scale(1, 0.5); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 32, 0, 7); c.fill(); c.restore();
      }, { x, y, sx: rx / 26, sy: ry / 13, alpha: a * 1.6 });
    },
    // a big picture (the painted land) straight from its image: no re-bake when the zoom changes
    image(slot, layer, img, x, y, w, h) {
      let s = slots.get(slot);
      if (!s || s.img !== img) { if (s) { s.sp.destroy(); } s = { sp: new PIXI.Sprite(PIXI.Texture.from(img)), layer, shared: true, img }; L[layer].addChild(s.sp); slots.set(slot, s); }
      const sp = s.sp; sp.position.set(x, y); sp.width = w; sp.height = h; sp.visible = true; sp._seen = frameNo; return sp;
    },
    rect(slot, layer, x, y, w, h, color, alpha) {   // a flat colour quad (golden-hour tint)
      let s = slots.get(slot);
      if (!s) { s = { sp: new PIXI.Sprite(PIXI.Texture.WHITE), layer, shared: true }; L[layer].addChild(s.sp); slots.set(slot, s); }
      const sp = s.sp; sp.position.set(x, y); sp.width = w; sp.height = h; sp.tint = color; sp.alpha = alpha; sp.visible = true; sp._seen = frameNo; return sp;
    },
    // end of frame: hide what wasn't drawn; free what hasn't been drawn for a while
    end() {
      for (const [k, s] of slots) {
        if (s.sp._seen === frameNo) continue;
        s.sp.visible = false;
        if (frameNo - (s.sp._seen || 0) > 240) { s.sp.destroy(); if (s.tex) s.tex.destroy(true); slots.delete(k); }
      }
      app.renderer.render(app.stage);
    },
    resize(w2, h2, d) { Rs = d; app.renderer.resize(w2, h2, d); },
    destroy() { try { app.destroy(false); } catch (e) {} }
  };
  return V;
}
