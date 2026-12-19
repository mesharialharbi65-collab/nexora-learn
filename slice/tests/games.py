import os
import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/play/slice/?test=1&classic=1'
async def run(w,h,grade,tag):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        ctx = await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=w<900, is_mobile=w<900)
        pg = await ctx.new_page(); errs=[]; pg.set_default_timeout(4000)
        await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(f"localStorage.setItem('nx_sel', JSON.stringify({{grade:'{grade}',subject:'math',unit:-1,sem:0}}))")
        await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_timeout(1200)
        inv = lambda: pg.evaluate("()=>{const S=window.__slice.S;return {iron:S.inv.iron,wood:S.inv.wood,coins:S.coins,stars:S.stars}}")
        out={'start':await inv()}; P=lambda *a: print(tag,*a,flush=True)
        # --- Mine: wrong block first (1x1) -> hint, then the right block by dragging
        await pg.evaluate("()=>{window.__slice.station('mine');return 1}"); await pg.wait_for_timeout(500)
        m = await pg.evaluate("()=>window.__boardQ"); out['mine_q']=[m['q']['prompt'], m['r'], m['c'], m['inv']]
        await pg.screenshot(path=f'/home/claude/tests/g_{tag}_mine.png')
        cells = pg.locator('#board .rock')
        await cells.nth(0).click(); await cells.nth(0).click()  # anchor + same cell = 1x1 block
        await pg.locator('#board .bact .btn').click(); await pg.wait_for_timeout(300)
        out['mine_hint'] = await pg.evaluate("()=>!document.querySelector('#board .bhint').hidden && document.querySelector('#board .bhint p').textContent")
        C = await pg.evaluate("()=>getComputedStyle(document.querySelector('#board .wall')).getPropertyValue('--cols')")
        C=int(C); r,c=m['r'],m['c']
        a = cells.nth(0); bb = cells.nth((r-1)*C + (c-1))
        ba = await a.bounding_box(); bz = await bb.bounding_box()
        await pg.mouse.move(ba['x']+5, ba['y']+5); await pg.mouse.down(); await pg.mouse.move(bz['x']+bz['width']/2, bz['y']+bz['height']/2, steps=6); await pg.mouse.up()
        out['mine_sel'] = await pg.locator('#board .sel').text_content()
        await pg.locator('#board .bact .btn').click(); await pg.wait_for_timeout(1600)
        out['after_mine']=await inv()
        P('step', '# --- Scale', json.dumps(out,ensure_ascii=False)[-300:])
        # --- Scale: press check unbalanced -> hint, then add the right weights
        await pg.evaluate("()=>{window.__slice.station('scale');return 1}"); await pg.wait_for_timeout(500)
        s = await pg.evaluate("()=>window.__boardQ"); out['scale_q']=[s['q']['prompt'], s['a'], s['x'], s['b'], s['mul']]
        await pg.locator('#board .bact .btn.ok').click(); await pg.wait_for_timeout(300)
        out['scale_hint'] = await pg.evaluate("()=>document.querySelector('#board .bhint p').textContent")
        if s['mul']:
            for _ in range(s['x']): await pg.locator('#board .tray .btn').first.click()
        else:
            need=s['x']
            for v in [10,5,2,1]:
                while need>=v and await pg.locator(f'#board .tray .chip:not(.rm)', has_text=str(v).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'))).count():
                    await pg.locator('#board .tray .chip:not(.rm)', has_text=str(v).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'))).first.click(); need-=v
        out['scale_lv'] = await pg.locator('#board .lv').text_content()
        await pg.screenshot(path=f'/home/claude/tests/g_{tag}_scale.png')
        await pg.locator('#board .bact .btn.ok').click(); await pg.wait_for_timeout(2200)
        out['after_scale']=await inv()
        P('step', '# --- Saw', json.dumps(out,ensure_ascii=False)[-300:])
        # --- Saw: solve correctly first try
        for k in range(2):
            await pg.evaluate("()=>{window.__slice.station('saw');return 1}"); await pg.wait_for_timeout(500)
            z = await pg.evaluate("()=>window.__boardQ"); out[f'saw{k}']=[z['q']['gen'], z['bad'], await pg.locator('#board .planks').inner_text()]
            await pg.screenshot(path=f'/home/claude/tests/g_{tag}_saw{k}.png')
            if z['bad']<0: await pg.locator('#board .bact .btn').click()
            else: await pg.locator('#board .plank').nth(z['bad']).click()
            await pg.wait_for_timeout(1500)
        out['after_saw']=await inv()
        out['skills']=await pg.evaluate("()=>Object.keys(window.__slice.QE.g).map(k=>k+':'+window.__slice.QE.skill(k).total.a)")
        await pg.screenshot(path=f'/home/claude/tests/g_{tag}_world.png')
        out['errors']=errs; P('done')
        await b.close(); return out
async def main():
    for w,h,g,t in [(1440,900,'p3','desk'),(375,812,'p1','phone')]:
        print(t, json.dumps(await run(w,h,g,t), ensure_ascii=False, indent=0))
asyncio.run(main())
