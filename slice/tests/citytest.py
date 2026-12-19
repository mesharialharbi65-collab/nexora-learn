"""ديرتي — المدينة: نقاط ناقصة → بوابة صقّور → (تحدي سريع | الجزيرة) → رجوع → بناء، والإنتاج والطلبات والليل.
python3 citytest.py   (local server on 8765: /play/slice → the working copy, /play/shared and /world → the site copies)"""
import os, asyncio, json, sys
from playwright.async_api import async_playwright
BASE = 'http://127.0.0.1:8765'
URL = BASE + '/play/slice/?test=1'
OUT = os.environ.get('OUT', '/tmp/citytest')
os.makedirs(OUT, exist_ok=True)
fails = []
def check(name, ok, info=''):
    print(('PASS ' if ok else 'FAIL ') + name, info if not ok else '')
    if not ok: fails.append(name)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'] + (['--disable-webgl', '--disable-3d-apis'] if os.environ.get('NOGL') == '1' else []))
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900}); pg = await ctx.new_page(); errs = []
        await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until='domcontentloaded'); await pg.evaluate("()=>localStorage.clear()")
        await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_timeout(1500)
        E = lambda js: pg.evaluate(js)
        check('city layer is on', await E("()=>!!window.__slice.city()"))
        w0 = await E("()=>window.dmWallet.get()")
        check('starter wallet 3+3', w0['math'] == 3 and w0['english'] == 3, w0)
        async def answer():
            a = await E("()=>window.__slice.prompt().q.answer"); await pg.locator('#pOpts button').nth(a).click(); await pg.wait_for_timeout(900)
        # --- 1. low points → gate → quick challenge here → build
        await E("()=>{const S=window.__slice.S;S.coins=200;S.inv.wood=20;S.inv.stone=20;S.inv.iron=20;const w=window.dmWallet.get();w.math=0;w.english=0;localStorage.setItem('dm_wallet',JSON.stringify(w));}")
        await E("()=>window.__slice.city().open('s1')"); await pg.wait_for_timeout(300)
        await pg.locator('#city [data-b="bakery"]').click(); await pg.wait_for_timeout(400)
        gate = await E("()=>{const g=document.querySelector('#city.gate');return g&&{txt:g.innerText,href:[...g.querySelectorAll('a.isl')].map(a=>a.getAttribute('href'))}}")
        check('gate opens on missing points', bool(gate), gate)
        check('gate links to the math island with return info', bool(gate) and any('returnTo=dirati' in h and 'targetBuilding=s1%3Abakery' in h and '#region-math' in h for h in gate['href']), gate and gate['href'])
        await pg.screenshot(path=OUT + '/gate.png')
        check('no questions inside ديرتي (no quick challenge)', await E("()=>!document.querySelector('#cQuick')"))
        await E("()=>{window.dmWallet.add('math',1,'quiz');window.__slice.city().closeSheet();window.__slice.city().open('s1')}"); await pg.wait_for_timeout(300)
        await pg.locator('#city [data-b="bakery"]').click(); await pg.wait_for_timeout(400)
        check('bakery built on s1', await E("()=>window.__slice.city().lot('s1').b==='bakery'"))
        check('points were spent', (await E("()=>window.dmWallet.get().math")) == 0)
        # --- 2. low points → island → play there → return pill → build
        await E("()=>window.__slice.city().open('s2')"); await pg.wait_for_timeout(300)
        await pg.locator('#city [data-b="water_tower"]').click(); await pg.wait_for_timeout(400)
        href = await E("()=>document.querySelector('#city a.isl.math').getAttribute('href')")
        await pg.locator('#city a.isl.math').click(); await pg.wait_for_load_state('domcontentloaded'); await pg.wait_for_timeout(1200)
        if not await E("()=>!!window.dmWallet"): await pg.add_script_tag(url=BASE + '/play/shared/wallet.js?v=2'); await pg.wait_for_timeout(300)
        ret = await E("()=>window.dmWallet.getReturn()")
        check('return trip saved on the island', bool(ret) and ret['target'] == 's2:water_tower', ret)
        check('island page is the math region', '#region-math' in pg.url, pg.url)
        # an island game reports 4 right answers (dm.js report → wallet)
        await E("()=>window.dmWallet.add('math',4,'quiz')"); await pg.wait_for_timeout(300)
        pill = await E("()=>{const a=document.querySelector('.dm-wal a.go');return a&&{t:a.textContent,h:a.getAttribute('href'),r:a.classList.contains('ready')}}")
        check('return pill says ready and points home', bool(pill) and pill['r'] and 'target=s2%3Awater_tower' in pill['h'], pill)
        await pg.screenshot(path=OUT + '/island_pill.png')
        await pg.goto(BASE + pill['h'].replace('/play/slice/?', '/play/slice/?test=1&'), wait_until='domcontentloaded'); await pg.wait_for_timeout(1800)
        hi = await E("()=>!!document.querySelector('#city .bc.hi[data-k=\"water_tower\"]')")
        check('back in ديرتي: the waiting building is highlighted', hi)
        await pg.screenshot(path=OUT + '/return.png')
        await pg.locator('#city [data-b="water_tower"]').click(); await pg.wait_for_timeout(400)
        check('water tower built after the island', await E("()=>window.__slice.city().lot('s2').b==='water_tower'"))
        check('return trip cleared', await E("()=>!window.dmWallet.getReturn()"))
        # --- 3. production: start, fast-forward, tap the bubble to collect
        await E("()=>{const S=window.__slice.S;S.inv.flour=3;S.inv.water=3}")
        await E("()=>window.__slice.city().open('s1')"); await pg.wait_for_timeout(300)
        await pg.locator('#city [data-r="0"]').click(); await pg.wait_for_timeout(300)
        await E("()=>{window.__slice.city().lot('s1').job.end=Date.now()-1}"); await E("()=>window.__slice.city().closeSheet()")
        bread0 = await E("()=>window.__slice.S.inv.bread||0")
        xy = await E("()=>{const c=window.__slice.city(),l=c.lots.find(l=>l.id==='s1'),p=c.P(l);return [p.x,p.y-20]}")
        await E(f"()=>window.__slice.tap({xy[0]},{xy[1]})"); await pg.wait_for_timeout(500)
        check('bread collected from the bakery', (await E("()=>window.__slice.S.inv.bread||0")) == bread0 + 1)
        # --- 4. a city order: deliver with a question
        await E("()=>{const S=window.__slice.S,o=window.__slice.city().orders()[0];for(const[k,n]of Object.entries(o.need))S.inv[k]=(S.inv[k]||0)+n}")
        c0 = await E("()=>window.__slice.S.coins")
        await pg.locator('#btnOrders').click(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + '/orders.png')
        await pg.locator('#city [data-d="0"]').click(); await pg.wait_for_timeout(800)
        check('order handed over without a question', await E("()=>!window.__slice.prompt()"))
        check('order delivered for coins', (await E("()=>window.__slice.S.coins")) > c0)
        # --- 4b. the village loop has no questions either: plant, deliver, stations
        await E("()=>window.__slice.city().closeSheet()")
        await E("()=>window.__slice.plant(0)"); await pg.wait_for_timeout(500)
        check('planting goes straight in (no prompt)', await E("()=>!window.__slice.prompt() && window.__slice.plots()[0].state==='growing'"))
        iron0 = await E("()=>window.__slice.S.inv.iron")
        await E("()=>{const S=window.__slice.S;S.st=S.st||{};S.st.mine=Date.now()-90000;window.__slice.station('mine')}"); await pg.wait_for_timeout(800)
        check('the mine fills up by itself and a tap collects', (await E("()=>window.__slice.S.inv.iron")) > iron0)
        check('no board game opened', await E("()=>document.getElementById('board').hidden"))
        # --- 5. village tier needs both points in the city
        await E("()=>{const S=window.__slice.S;S.inv.wheat=30;S.inv.egg=30;S.coins=500;const w=window.dmWallet.get();w.math=0;w.english=0;localStorage.setItem('dm_wallet',JSON.stringify(w));}")
        await E("()=>window.__slice.upgrade()"); await pg.wait_for_timeout(400)
        check('village upgrade asks for points', await E("()=>!!document.querySelector('#city.gate')"))
        await E("()=>window.__slice.city().closeSheet()")
        # --- 6. night
        for _ in range(3):
            await pg.locator('#btnTod').click(); await pg.wait_for_timeout(150)
        check('night mode on', await E("()=>window.__slice.city().tod()==='night'"))
        await pg.wait_for_timeout(600); await pg.screenshot(path=OUT + '/night.png')
        check('no page errors', not errs, errs[:3])
        await b.close()
    print('FAILS', len(fails), fails)
    sys.exit(1 if fails else 0)
asyncio.run(main())
