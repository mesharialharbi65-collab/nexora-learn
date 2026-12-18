import asyncio, sys
from playwright.async_api import async_playwright
async def main(args):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+args)
        pg = await b.new_page(); errs=[]
        await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text[:120]) if 'PixiJS unavailable' in m.text else None)
        await pg.goto('http://127.0.0.1:8765/play/slice/?test=1', wait_until='domcontentloaded'); await pg.wait_for_function('()=>window.__slice', timeout=20000); await pg.wait_for_timeout(800)
        print(args, await pg.evaluate("()=>{const P=window.__slice.pixi();return [document.documentElement.dataset.renderer, P? P.app.renderer.name : '-', !!navigator.gpu, !!document.createElement('canvas').getContext('webgl2')]}"), errs)
        await b.close()
for a in [[], ['--disable-webgl','--disable-3d-apis'], ['--disable-webgl','--disable-3d-apis','--disable-features=WebGPU','--disable-unsafe-webgpu']]:
    asyncio.run(main(a))
