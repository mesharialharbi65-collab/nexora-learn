import os
import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/play/slice/?test=1&classic=1'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        out={}
        for w,h,tag,rm in [(375,812,'phone',False),(1440,900,'desk',False),(375,812,'phone-rm',True)]:
            ctx = await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=w<900, is_mobile=w<900, reduced_motion='reduce' if rm else 'no-preference')
            pg = await ctx.new_page(); pg.set_default_timeout(5000); errs=[]
            await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.add_init_script("localStorage.setItem('nx_sel', JSON.stringify({grade:'p1',subject:'math',unit:-1,sem:0}))")
            await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_timeout(1200)
            r={}
            for key in ['mine','scale','saw']:
                await pg.evaluate(f"()=>{{window.__slice.station('{key}');return 1}}"); await pg.wait_for_timeout(900)
                info = await pg.evaluate("()=>{const g=document.querySelector('#board .ghint');if(!g)return null;const r=g.getBoundingClientRect(),A=document.querySelector('#board .barea').getBoundingClientRect();return {cls:g.className, cap:document.querySelector('#board h2').textContent, inside: r.left>=A.left-60 && r.right<=A.right+60, pe:getComputedStyle(g).pointerEvents}}")
                if key=='mine' or tag=='desk': await pg.screenshot(path=f'/home/claude/tests/h_{tag}_{key}.png')
                await pg.wait_for_timeout(1700)
                gone = await pg.evaluate("()=>!document.querySelector('#board .ghint')")
                await pg.locator('#board .bhelp').click(); await pg.wait_for_timeout(300)
                replay = await pg.evaluate("()=>!!document.querySelector('#board .ghint')")
                # a touch on the board removes it at once and still works as input
                await pg.locator('#board .barea').click(position={'x':5,'y':5}); await pg.wait_for_timeout(400)
                touched = await pg.evaluate("()=>!document.querySelector('#board .ghint')")
                await pg.locator('#board .bx').click(); await pg.wait_for_timeout(200)
                await pg.evaluate(f"()=>{{window.__slice.station('{key}');return 1}}"); await pg.wait_for_timeout(700)
                second = await pg.evaluate("()=>!!document.querySelector('#board .ghint')")
                await pg.locator('#board .bx').click(); await pg.wait_for_timeout(200)
                r[key]={'first':info,'gone_after_2s':gone,'replay_btn':replay,'gone_on_touch':touched,'shown_again_2nd_time':second}
            r['errors']=errs; out[tag]=r; await ctx.close()
        await b.close()
        print(json.dumps(out, ensure_ascii=False, indent=1))
asyncio.run(main())
