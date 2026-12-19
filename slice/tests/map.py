import os
import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/play/slice/?test=1&classic=1'
async def run(w,h,tag):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        ctx = await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=w<900, is_mobile=w<900)
        pg = await ctx.new_page(); errs=[]; pg.set_default_timeout(5000)
        STUB = "export function createClient(){return{auth:{getSession:async()=>({data:{session:{access_token:'x'}}})},rpc:async(fn,a)=>fn==='lesson_states'?{data:null,error:{message:'x'}}:fn==='village_load'?{data:{state:null,rev:0},error:null}:{data:{ok:true,rev:1},error:null}}}"
        async def router(r):
            if 'supabase-js' in r.request.url: return await r.fulfill(body=STUB, content_type='text/javascript')
            return await (r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        await pg.route('**/*', router)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        out={}
        # guest with progress
        await pg.add_init_script("""(()=>{ if(sessionStorage.getItem('seeded'))return; sessionStorage.setItem('seeded',1);
          localStorage.setItem('nx_sel', JSON.stringify({grade:'p3',subject:'math',unit:-1,sem:0}));
          localStorage.setItem('dm_slice_v1', JSON.stringify({v:1,grade:'p3',coins:60,stars:5,xp:10,inv:{wheat:3,egg:1,iron:0,wood:0},cap:30,tier:1,perch:0,plots:[],coop:{fedAt:null,egg:false},orders:[],seq:1,deco:[],gold:0,quest:{day:'',plant:0,deliver:0,answers:0,done:false},streak:{last:'',n:0,freeze:1},settings:{rush:false,exam:false,voice:null},qe:null,sandbox:false}));
        })()""")
        await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_timeout(1500)
        out['guest_menu'] = await pg.evaluate("""()=>{document.getElementById('hbMenu').click();const a=document.querySelector('#menu .acct');const t=a?a.innerText.replace(/\s+/g,' '):'';const dot=!document.querySelector('#hbMenu .dot').hidden;document.getElementById('hbMenu').click();return t+(dot?' [dot]':'')}"""); out['guest_banner_hidden'] = await pg.evaluate("()=>document.getElementById('banner').hidden")
        await pg.screenshot(path=f'/home/claude/tests/m_{tag}_guest.png')
        # seed lesson progress: first math lesson mastered, second in progress
        titles = await pg.evaluate("""async()=>{const P=await import('/play/shared/path.js?v=21');return P.lessons({grade:'p3',subject:'math',unit:-1,sem:0}).map(u=>u.t)}""")
        out['math_lessons']=len(titles)
        await pg.evaluate("""(t)=>{const lp={}; lp['p3|math|'+t[0]]={a:24,c:22,s:3,last:Date.now()}; lp['p3|math|'+t[1]]={a:6,c:4,s:1,last:Date.now()}; localStorage.setItem('dm_lp',JSON.stringify(lp));}""", titles)
        # signed-in kid → merge banner
        await pg.evaluate("()=>{localStorage.setItem('dm_kid',JSON.stringify({id:'00000000-0000-0000-0000-000000000001',nickname:'ريم',grade:'p3'}));localStorage.setItem('sb-xhhxjmuipdtxytikyzab-auth-token',JSON.stringify({access_token:'x'}));}")
        await pg.reload(wait_until='domcontentloaded'); await pg.wait_for_timeout(1500)
        out['kid_menu'] = await pg.evaluate("""()=>{document.getElementById('hbMenu').click();const a=document.querySelector('#menu .acct');const t=a?a.innerText.replace(/\s+/g,' '):'';const dot=!document.querySelector('#hbMenu .dot').hidden;document.getElementById('hbMenu').click();return t+(dot?' [dot]':'')}""")
        await pg.screenshot(path=f'/home/claude/tests/m_{tag}_merge.png')
        await pg.click('#hbMenu'); await pg.wait_for_timeout(200); await pg.screenshot(path=f'/home/claude/tests/m_{tag}_menu.png'); await pg.click('#mLink'); await pg.wait_for_timeout(300)
        out['after_merge'] = await pg.evaluate("()=>[document.querySelector('#banner .bt')&&document.querySelector('#banner .bt').textContent, window.__slice.S.owner]")
        await pg.wait_for_timeout(4600)
        out['banner_gone'] = await pg.evaluate("()=>document.getElementById('banner').hidden")
        # map
        await pg.click('#hbMenu'); await pg.click('#mMap'); await pg.wait_for_timeout(2500)
        out['islands'] = await pg.evaluate("()=>[...document.querySelectorAll('#mapView .isle')].map(i=>i.querySelector('h3').textContent+': '+[...i.querySelectorAll('button.lt')].map(b=>b.classList.contains('ready')?'R':b.classList.contains('lit')?'L':'o').join('')+(i.querySelector('.lt.next')?' next='+i.querySelector('.lt.next .ln').textContent:''))")
        await pg.screenshot(path=f'/home/claude/tests/m_{tag}_map.png')
        await pg.locator('#mapView button.lt.ready').first.click(); await pg.wait_for_timeout(300)
        out['pop'] = await pg.locator('#mapView .lpop').inner_text()
        await pg.screenshot(path=f'/home/claude/tests/m_{tag}_pop.png')
        # overlap check: map under HUD? small targets inside map?
        out['map_small'] = await pg.evaluate("()=>[...document.querySelectorAll('#mapView button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&(r.width<44||r.height<44)}).length")
        out['hscroll'] = await pg.evaluate("()=>document.documentElement.scrollWidth>innerWidth+1")
        # village lantern → station
        await pg.locator('#mapView .lpop #lX').click()
        await pg.locator('#mapView .isle', has_text='ديرتي').locator('button.lt').nth(2).click(); await pg.click('#lGo'); await pg.wait_for_timeout(1200)
        out['village_go'] = await pg.evaluate("()=>[document.getElementById('mapView').hidden, !document.getElementById('board').hidden && document.querySelector('#bTitle').textContent]")
        out['errors']=errs
        await b.close(); return out
async def main():
    for w,h,t in [(375,812,'phone'),(1440,900,'desk')]:
        print(t, json.dumps(await run(w,h,t), ensure_ascii=False, indent=0), flush=True)
asyncio.run(main())
