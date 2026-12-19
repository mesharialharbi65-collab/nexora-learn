import os
import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/play/slice/?test=1&classic=1'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        ctx = await b.new_context(viewport={'width':1440,'height':900}); pg = await ctx.new_page(); errs=[]
        await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_timeout(1200)
        tap = """([wx,wy])=>{const st=document.getElementById('stage').getBoundingClientRect();const s=window.__slice.toScreen(wx,wy);const cv=document.getElementById('cv');const o={clientX:s.x+st.left,clientY:s.y+st.top,pointerId:1,bubbles:true};cv.dispatchEvent(new PointerEvent('pointerdown',o));cv.dispatchEvent(new PointerEvent('pointerup',o));}"""
        async def answer(right=True):
            a = await pg.evaluate("()=>window.__slice.prompt().q.answer")
            n = await pg.locator('#pOpts button').count()
            await pg.locator('#pOpts button').nth(a if right else (a+1)%n).click(); await pg.wait_for_timeout(800)
        log=[]
        st = lambda: pg.evaluate("()=>{const S=window.__slice.S;return {coins:S.coins,stars:S.stars,inv:{...S.inv},plots:S.plots.map(p=>p.state).join(','),tier:S.tier,quest:{...S.quest},coop:{...S.coop}}}")
        # plant all 4 plots (one with a wrong answer first → hint)
        for i in range(4):
            p = await pg.evaluate(f"()=>{{const p=window.__slice.plots()[{i}];return [p.x+p.w/2,p.y+p.h/2]}}")
            await pg.evaluate(tap, p); await pg.wait_for_timeout(500)
            if i==0:
                await answer(False); hint = await pg.evaluate("()=>!document.getElementById('pHint').hidden && document.querySelector('#pHint p').textContent")
                log.append(('hint after wrong', hint))
            await answer(True)
        log.append(('after planting', await st()))
        # fast-forward growth, then swipe across all plots in one drag
        await pg.evaluate("()=>window.__slice.plots().forEach(p=>{p.at-=60000})"); await pg.wait_for_timeout(300)
        pts = await pg.evaluate("()=>{const st=document.getElementById('stage').getBoundingClientRect();return window.__slice.plots().map(p=>{const s=window.__slice.toScreen(p.x+p.w/2,p.y+p.h/2);return [s.x+st.left,s.y+st.top]})}")
        await pg.evaluate("""(pts)=>{const cv=document.getElementById('cv');const ev=(t,[x,y])=>cv.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,pointerId:2,bubbles:true}));ev('pointerdown',pts[0]);for(const q of pts.slice(1))ev('pointermove',q);ev('pointerup',pts[pts.length-1]);}""", pts)
        await pg.wait_for_timeout(1500); log.append(('after swipe harvest', await st()))
        # feed chicken, fast-forward, collect egg
        await pg.evaluate(tap, await pg.evaluate("()=>{const c=window.__slice.world.COOP;return [c.x,c.y-24]}")); await pg.wait_for_timeout(600)
        await pg.evaluate("()=>{window.__slice.S.coop.fedAt-=20000}"); await pg.wait_for_timeout(1200)
        await pg.evaluate(tap, await pg.evaluate("()=>{const c=window.__slice.world.COOP;return [c.x,c.y-24]}")); await pg.wait_for_timeout(1200)
        log.append(('after coop', await st()))
        # deliver every fulfillable order through the English crate prompt
        for _ in range(3):
            btn = pg.locator('#ordList [data-d]:not([disabled])')
            if await btn.count()==0: break
            await btn.first.click(); await pg.wait_for_timeout(500)
            q = await pg.evaluate("()=>{const q=window.__slice.prompt().q;return q.prompt+' | '+q.options.join(' / ')}")
            log.append(('english q', q)); await answer(True); await pg.wait_for_timeout(2800)
        log.append(('after deliveries', await st()))
        # give enough to upgrade, upgrade
        await pg.evaluate("()=>{const S=window.__slice.S;S.coins+=40;S.inv.wheat+=8;S.inv.wood+=4}"); await pg.click('#btnUp'); await pg.wait_for_timeout(800)
        log.append(('after upgrade', await st()))
        await pg.screenshot(path='/home/claude/tests/flow_tier2.png')
        # parent gate + dashboard
        await pg.click('#hbMenu'); await pg.click('#mParent'); await pg.wait_for_timeout(300)
        qtxt = await pg.locator('#parent .gate b').text_content()
        AR='٠١٢٣٤٥٦٧٨٩'; nums=[int(''.join(str(AR.index(c)) for c in x)) for x in qtxt.split(' × ')]
        await pg.fill('#gateIn', str(nums[0]*nums[1])); await pg.click('#gateGo'); await pg.wait_for_timeout(400)
        log.append(('parent table', (await pg.locator('#parent table').inner_text())[:400]))
        await pg.screenshot(path='/home/claude/tests/flow_parent.png')
        # reload: persistence
        await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_timeout(1200)
        log.append(('after reload', await st()))
        log.append(('errors', errs))
        for k,v in log: print(k, '→', json.dumps(v, ensure_ascii=False))
        await b.close()
asyncio.run(main())
