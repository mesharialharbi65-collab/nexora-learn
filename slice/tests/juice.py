import os
import asyncio, json
from playwright.async_api import async_playwright
U='http://127.0.0.1:8765/play/slice/?test=1&classic=1'
TAP = """(w)=>{const st=document.getElementById('stage').getBoundingClientRect();const s=window.__slice.toScreen(w.x,w.y);const cv=document.getElementById('cv');const o={clientX:s.x+st.left,clientY:s.y+st.top,pointerId:1,bubbles:true};cv.dispatchEvent(new PointerEvent('pointerdown',o));cv.dispatchEvent(new PointerEvent('pointerup',o));return 1}"""
async def run(b, rm):
    ctx = await b.new_context(viewport={'width':1440,'height':900}, reduced_motion='reduce' if rm else 'no-preference')
    pg = await ctx.new_page(); errs=[]; out={}
    await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(U, wait_until='domcontentloaded'); await pg.wait_for_timeout(1800)
    W = await pg.evaluate("()=>{const w=window.__slice.world;return {chick:{x:w.chick.x,y:w.chick.y-12},pond:w.POND?{x:w.POND.x,y:w.POND.y}:null,palm:{x:w.PALMS[1][0],y:w.PALMS[1][1]-100*w.PALMS[1][2]},saq:{x:w.saq().x,y:w.saq().y-30}}}")
    for k in ['chick','palm','pond','saq']:
        if not W[k]: out[k]='(no pond: the sea surrounds the island)'; continue
        await pg.evaluate(TAP, W[k]); await pg.wait_for_timeout(120)
        out[k] = await pg.evaluate("()=>({parts:window.__slice.fx.parts.length, kicks:Object.keys(window.__slice.fx.kick), toast:document.getElementById('toast').classList.contains('on')?document.getElementById('toast').textContent.slice(0,40):''})")
        if k=='palm' and not rm: await pg.screenshot(path='/home/claude/tests/v2/juice_palm.png', clip={'x':900,'y':300,'width':300,'height':300})
        await pg.wait_for_timeout(700)
    # stations: correct answers through the board's own controls
    await pg.evaluate("()=>{window.__slice.station('mine');return 1}"); await pg.wait_for_timeout(400)
    q = await pg.evaluate("()=>window.__boardQ")
    r,c = q['r'], q['c']
    await pg.evaluate("([r,c])=>{const w=document.querySelector('.wall');const C=getComputedStyle(w).getPropertyValue('--cols')|0;const cell=(i,j)=>w.children[i*C+j];const ev=(el,t)=>{const b=el.getBoundingClientRect();el.dispatchEvent(new PointerEvent(t,{clientX:b.left+b.width/2,clientY:b.top+b.height/2,pointerId:2,bubbles:true}))};ev(cell(0,0),'pointerdown');ev(cell(0,0),'pointerup');ev(cell(r-1,c-1),'pointerdown');ev(cell(r-1,c-1),'pointerup');return 1}", [r,c])
    await pg.locator('#board .bact .btn.ok').click(); await pg.wait_for_timeout(120 if rm else 420)
    out['mine'] = await pg.evaluate("()=>({pick:!!document.querySelector('.pick'),quake:!!document.querySelector('.wall.quake'),chips:document.querySelectorAll('.bp.chip').length,glints:document.querySelectorAll('.bp.glint').length,broke:document.querySelectorAll('.rock.broke').length,boardOpen:!document.getElementById('board').hidden})")
    if not rm: await pg.screenshot(path='/home/claude/tests/v2/juice_mine.png')
    await pg.wait_for_timeout(1500)
    out['mine_after'] = await pg.evaluate("()=>({board:!document.getElementById('board').hidden, kicks:Object.keys(window.__slice.fx.kick), parts:window.__slice.fx.parts.length})")
    await pg.wait_for_timeout(1500)
    await pg.evaluate("()=>{window.__slice.station('scale');return 1}"); await pg.wait_for_timeout(400)
    q = await pg.evaluate("()=>window.__boardQ")
    if q['mul']:
        for _ in range(q['x']): await pg.locator('#board .tray .btn').first.click()
    else:
        need=q['x']
        for v in [10,5,2,1]:
            while need>=v and await pg.locator(f"#board .tray .chip:not(.rm)", has_text=str(v).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩'))).count():
                loc=pg.locator("#board .tray .chip:not(.rm)").filter(has_text='+ '+str(v).translate(str.maketrans('0123456789','٠١٢٣٤٥٦٧٨٩')))
                if not await loc.count(): break
                await loc.first.click(); need-=v
    out['scale_level'] = await pg.evaluate("()=>{const s=document.querySelector('.scale');if(!s)return null;return {level:s.classList.contains('level'),shine:s.classList.contains('shine'),bob:s.classList.contains('bob')}}")
    await pg.locator('#board .bact .btn.ok').click(); await pg.wait_for_timeout(250)
    if not rm: await pg.screenshot(path='/home/claude/tests/v2/juice_scale.png')
    await pg.wait_for_timeout(3000)
    await pg.evaluate("()=>{window.__slice.station('saw');return 1}"); await pg.wait_for_timeout(400)
    q = await pg.evaluate("()=>window.__boardQ")
    if q['bad']>=0:
        await pg.locator('#board .plank').nth(q['bad']).click(); await pg.wait_for_timeout(60 if rm else 250)
        out['saw'] = await pg.evaluate("()=>({blade:!!document.querySelector('.blade'),dust:document.querySelectorAll('.bp.dust').length})")
        if not rm: await pg.screenshot(path='/home/claude/tests/v2/juice_saw.png')
        await pg.wait_for_timeout(500)
        out['saw_cut'] = await pg.evaluate("()=>{const p=document.querySelector('.plank.cut');return p?p.textContent:null}")
    else:
        await pg.locator('#board .bact .btn').first.click(); out['saw']='all-correct case'
    await pg.wait_for_timeout(2500)
    out['combo_answers'] = await pg.evaluate("()=>window.__slice.S.quest.answers")
    out['errors']=errs
    await ctx.close(); return out
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        print(json.dumps({'motion': await run(b, False), 'reduced': await run(b, True)}, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
