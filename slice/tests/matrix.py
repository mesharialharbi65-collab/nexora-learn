import os
import asyncio, json, sys
from playwright.async_api import async_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8765/play/slice/?test=1&classic=1'
PROFILES = [('phone', 375, 812, True), ('phone-land', 812, 375, True), ('tablet', 820, 1180, True), ('desktop', 1440, 900, False)]
CHECK = r"""
() => {
  const vis = el => el && !el.hidden && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).opacity !== '0' && el.getBoundingClientRect().width > 0;
  const R = el => { const r = el.getBoundingClientRect(); return {l:r.left,t:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}; };
  const ov = (a,b) => Math.max(0, Math.min(a.r,b.r)-Math.max(a.l,b.l)) * Math.max(0, Math.min(a.b,b.b)-Math.max(a.t,b.t));
  const layers = {hud:'#hud', callout:'#callout', tools:'#tools', orders:'#orders', prompt:'#prompt', menu:'#menu'};
  const box = {}; for (const [k,s] of Object.entries(layers)) { const e = document.querySelector(s); if (vis(e)) box[k] = R(e); }
  const pairs = []; const keys = Object.keys(box);
  for (let i=0;i<keys.length;i++) for (let j=i+1;j<keys.length;j++) { const a=keys[i], b=keys[j]; if ((a==='orders'&&b==='prompt') || a==='menu' || b==='menu') continue; const o = ov(box[a],box[b]); if (o > 4) pairs.push(a+'×'+b+':'+Math.round(o)); }
  // touch targets
  const small = [...document.querySelectorAll('button, a, select, .need')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); const inView = r.bottom > 0 && r.top < innerHeight; return inView && (r.width < 44 || r.height < 44); }).map(e => (e.id||e.className||e.tagName)+':'+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height));
  // horizontal overflow
  const hov = document.documentElement.scrollWidth > innerWidth + 1 || document.body.scrollWidth > innerWidth + 1;
  // clipped text (single-line truncation is fine; overflow without ellipsis is not)
  const clipped = [...document.querySelectorAll('#hud *, #callout p, #ordList *, #prompt h2, #prompt p, #pOpts button')].filter(vis).filter(e => e.children.length===0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).textOverflow !== 'ellipsis' && getComputedStyle(e).webkitLineClamp === 'none').map(e => (e.id||e.className||e.tagName)+':'+e.textContent.slice(0,20));
  // the world's plots in screen px (min size as a touch target), and whether they sit under a screen-space layer
  const st = document.getElementById('stage').getBoundingClientRect();
  const plots = window.__slice ? window.__slice.plots().map(p => { const a = window.__slice.toScreen(p.x,p.y), b = window.__slice.toScreen(p.x+p.w,p.y+p.h); return {l:a.x+st.left,t:a.y+st.top,r:b.x+st.left,b:b.y+st.top,w:b.x-a.x,h:b.y-a.y}; }) : [];
  const plotMin = plots.length ? Math.round(Math.min(...plots.map(p => Math.min(p.w,p.h)))) : 0;
  const plotHidden = plots.filter(p => ['hud','orders','callout','tools'].some(k => box[k] && ov(p, box[k]) > p.w*p.h*0.3)).length;
    // the menu: fully inside the viewport (incl. safe area), below the HUD, nothing visible pokes through it
  const M = document.getElementById('menu'); let menu = null;
  if (vis(M)) { const m = R(M), h = R(document.getElementById('hud'));
    const through = ['#callout','#tools','#decoTray','#prompt','#board'].map(q=>document.querySelector(q)).filter(vis).filter(e=>ov(R(e),m)>4).map(e=>e.id);
    const inner = [...M.querySelectorAll('*')].filter(vis).filter(e=>{const r=R(e);return r.l < m.l-1 || r.r > m.r+1}).map(e=>e.className||e.tagName).slice(0,4);
    menu = {inView: m.l>=0 && m.t>=0 && m.r<=innerWidth && m.b<=innerHeight, belowHud: m.t >= h.b - 1, through, inner, scrolls: M.scrollHeight > M.clientHeight, w: Math.round(m.w), h: Math.round(m.h)}; }
  return {menu, pairs, small: small.slice(0,12), hov, clipped: clipped.slice(0,8), plotMin, plotHidden, plotsOnScreen: plots.filter(p=>p.r>st.left && p.l<st.right && p.b>st.top && p.t<st.bottom).length + '/' + plots.length};
}
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        out = {}
        for name, w, h, touch in PROFILES:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=touch, is_mobile=touch and w < 900, locale='ar')
            pg = await ctx.new_page(); errs = []
            await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: m.type == 'error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text and errs.append(m.text))
            await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_timeout(1500)
            r1 = await pg.evaluate(CHECK)
            await pg.screenshot(path=f'/home/claude/tests/{name}_1_world.png')
            await pg.click('#hbMenu'); await pg.wait_for_timeout(400)
            r0 = await pg.evaluate(CHECK)
            await pg.screenshot(path=f'/home/claude/tests/{name}_0_menu.png')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
            r0['closed_again'] = await pg.evaluate("()=>document.getElementById('menu').hidden && document.getElementById('menuScrim').hidden")
            # open a planting prompt (tap first empty plot through the game's own tap path)
            await pg.evaluate("""() => { const p = window.__slice.plots().find(p=>p.state==='empty'); const st=document.getElementById('stage').getBoundingClientRect(); const s = window.__slice.toScreen(p.x+p.w/2, p.y+p.h/2); const cv=document.getElementById('cv'); const o={clientX:s.x+st.left, clientY:s.y+st.top, pointerId:1, bubbles:true}; cv.dispatchEvent(new PointerEvent('pointerdown',o)); cv.dispatchEvent(new PointerEvent('pointerup',o)); }""")
            await pg.wait_for_timeout(900)
            r2 = await pg.evaluate(CHECK)
            await pg.screenshot(path=f'/home/claude/tests/{name}_2_prompt.png')
            # answer wrong once to show the hint, then check again
            await pg.evaluate("""() => { const q = [...document.querySelectorAll('#pOpts button')]; const a = window.__slice.QE; }""")
            wrong = await pg.evaluate("""() => { const bs=[...document.querySelectorAll('#pOpts button')]; const t=document.getElementById('pText').textContent; return bs.length }""")
            await pg.locator('#pOpts button').nth(0).click()
            await pg.wait_for_timeout(500)
            r3 = await pg.evaluate(CHECK)
            await pg.screenshot(path=f'/home/claude/tests/{name}_3_hint.png')
            # phone: open the orders drawer
            if w < 900 or h < 520:
                await pg.evaluate("()=>{ const c=document.getElementById('pClose'); if(!document.getElementById('prompt').hidden) c.click(); }")
                await pg.locator('#ordTab').click(); await pg.wait_for_timeout(500)
                r4 = await pg.evaluate(CHECK); await pg.screenshot(path=f'/home/claude/tests/{name}_4_orders.png')
            else: r4 = None
            out[name] = {'errors': errs[:5], 'world': r1, 'menu_open': r0, 'prompt': r2, 'hint': r3, 'drawer': r4}
            await ctx.close()
        await b.close()
        print(json.dumps(out, ensure_ascii=False, indent=1))
asyncio.run(main())
