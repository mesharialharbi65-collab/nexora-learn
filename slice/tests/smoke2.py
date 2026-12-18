import asyncio, sys
from playwright.async_api import async_playwright
SIZES=[('phone',375,812,True),('desk',1440,900,False)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for name,w,h,mob in SIZES:
            ctx = await b.new_context(viewport={'width':w,'height':h}, has_touch=mob, is_mobile=mob, device_scale_factor=2 if mob else 1)
            pg = await ctx.new_page(); errs=[]
            await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.type+':'+m.text) if m.type in ('error','warning') and 'Failed to load resource' not in m.text else None)
            await pg.goto('http://127.0.0.1:8765/play/slice/?test=1', wait_until='domcontentloaded'); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'/home/claude/tests/v2/{name}_px_world.png')
            await pg.click('#hbMenu'); await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'/home/claude/tests/v2/{name}_px_menu.png')
            print(name, 'renderer:', await pg.evaluate("()=>document.documentElement.dataset.renderer"), 'errors:', errs[:5])
            await ctx.close()
        await b.close()
asyncio.run(main())
