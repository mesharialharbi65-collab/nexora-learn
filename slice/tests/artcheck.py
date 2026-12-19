"""Art is actually drawn (both versions, both renderers): anchors read only from object entries, and the mine's
pixels on screen are rock, not grass. python3 artcheck.py"""
import asyncio, json
from playwright.async_api import async_playwright
U = 'http://127.0.0.1:8765/play/slice/?test=1'
async def run(b, q):
    pg = await b.new_page(viewport={'width': 1280, 'height': 860}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    await pg.goto(U + q); await pg.wait_for_function('()=>window.__slice', timeout=20000); await pg.wait_for_timeout(3500)
    r = await pg.evaluate("""async()=>{const u=performance.getEntriesByType('resource').map(e=>e.name).find(n=>/\/art\.js\?v=/.test(n)); const A=u?await import(u).catch(()=>null):null;
      const m=window.__slice.STATION.mine, s=window.__slice.toScreen(m.x, m.y-25), cv=document.getElementById('cv');
      const c=document.createElement('canvas'); c.width=cv.width; c.height=cv.height; const x=c.getContext('2d'); x.drawImage(cv,0,0);
      const k=cv.width/cv.getBoundingClientRect().width, d=x.getImageData(Math.round(s.x*k)-10, Math.round(s.y*k)-10, 20, 20).data;
      let R=0,G=0,B=0; for(let i=0;i<d.length;i+=4){R+=d[i];G+=d[i+1];B+=d[i+2];} const n=d.length/4;
      return {anchors: A?Object.keys(A.ANCHOR).length:-1, rgb:[R/n|0,G/n|0,B/n|0]}}""")
    rgb = r['rgb']; r['mine_drawn'] = not (rgb[1] > rgb[0] + 25 and rgb[1] > rgb[2] + 25)
    r['errors'] = errs; await pg.close(); return r
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-swiftshader'])
        out = {}
        for q in ['', '&renderer=2d', '&classic=1', '&classic=1&renderer=2d']:
            out[q or 'iso'] = await run(b, q)
        print(json.dumps(out, indent=1)); ok = all(v['mine_drawn'] and not v['errors'] for v in out.values()) and out['&classic=1']['anchors'] == 0
        print('ART OK' if ok else 'ART PROBLEM'); await b.close()
asyncio.run(main())
