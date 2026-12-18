import asyncio
from playwright.async_api import async_playwright
U='http://127.0.0.1:8765/play/slice/?test=1'
SEED="""(()=>{ if(sessionStorage.getItem('seeded'))return; sessionStorage.setItem('seeded',1); localStorage.setItem('dm_slice_v1', JSON.stringify({v:1,grade:'p3',coins:64,stars:7,xp:40,inv:{wheat:4,egg:1,iron:2,wood:3},cap:30,tier:2,perch:0,plots:[],coop:{fedAt:null,egg:true},orders:[],seq:1,deco:[{k:'flower',x:300,y:600},{k:'flower',x:330,y:612}],gold:0,quest:{day:'',plant:2,deliver:1,answers:5,done:false},streak:{last:'',n:3,freeze:1},settings:{rush:false,exam:false,voice:null,sound:true,haptics:true},qe:null,sandbox:false})); })()"""
async def shot(b, name, w, h, mob):
    ctx = await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2 if mob else 1, has_touch=mob, is_mobile=mob)
    await ctx.add_init_script(SEED)
    pg = await ctx.new_page(); errs=[]
    await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(U, wait_until='domcontentloaded'); await pg.wait_for_function('()=>window.__slice', timeout=20000); await pg.wait_for_timeout(1500)
    # ripe wheat in every bed, then centre the field on phones
    await pg.evaluate("()=>{const S=window.__slice.S; S.plots.forEach((p,i)=>{p.state=i%3==2?'growing':'ripe';p.rows=2;p.cols=3;p.at=Date.now()-12000;p.dur=25000;p.g=0.5;}); const p=S.plots[1]; return 1}")
    await pg.wait_for_timeout(900)
    r = await pg.evaluate("()=>document.documentElement.dataset.renderer")
    await pg.screenshot(path=f'/home/claude/tests/v2/proof_{name}_1.png')
    # harvest one bed by swiping (flight arcs to the storehouse)
    await pg.evaluate("""()=>{const p=window.__slice.plots().find(p=>p.state==='ripe');const st=document.getElementById('stage').getBoundingClientRect();const s=window.__slice.toScreen(p.x+p.w/2,p.y+p.h/2);const cv=document.getElementById('cv');const o={clientX:s.x+st.left,clientY:s.y+st.top,pointerId:1,bubbles:true};cv.dispatchEvent(new PointerEvent('pointerdown',o));cv.dispatchEvent(new PointerEvent('pointerup',o));return 1}""")
    await pg.wait_for_timeout(330)
    await pg.screenshot(path=f'/home/claude/tests/v2/proof_{name}_2.png')
    print(name, w, h, r, errs); await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        await shot(b, 'phone', 375, 812, True); await shot(b, 'desk', 1440, 900, False); await b.close()
asyncio.run(main())
