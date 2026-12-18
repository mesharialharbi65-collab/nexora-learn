import os
# Two devices, one child account: link, back up, restore on a fresh device, and a conflict.
# The Supabase client is replaced by a stub whose RPCs hit a Python emulator of village_load / village_save (same rules as the SQL).
import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/play/slice/?test=1'
KID='00000000-0000-0000-0000-0000000000aa'
CLOUD={'state':None,'rev':0,'device':None,'calls':[]}
STUB = """export function createClient(){return{auth:{getSession:async()=>({data:{session:localStorage.getItem('sb-xhhxjmuipdtxytikyzab-auth-token')?{access_token:'x'}:null}})},
 rpc:async(fn,args)=>{const r=await fetch('/__rpc/'+fn,{method:'POST',body:JSON.stringify(args)});const j=await r.json();return j.error?{data:null,error:j.error}:{data:j,error:null};}}}"""
async def rpc(route):
    req=route.request; fn=req.url.rsplit('/',1)[1]; a=json.loads(req.post_data or '{}'); CLOUD['calls'].append(fn)
    if a.get('p_student')!=KID: return await route.fulfill(json={'error':{'message':'not allowed'}})
    if fn=='village_load':
        return await route.fulfill(json={'state':CLOUD['state'],'rev':CLOUD['rev'],'device':CLOUD['device']})
    st=a['p_state']
    if not isinstance(st,dict) or str(st.get('v'))!='1': return await route.fulfill(json={'error':{'message':'bad state'}})
    if CLOUD['state'] is None: CLOUD.update(state=st,rev=1,device=a.get('p_device')); return await route.fulfill(json={'ok':True,'rev':1})
    if CLOUD['rev']!=a.get('p_base_rev'): return await route.fulfill(json={'conflict':True,'state':CLOUD['state'],'rev':CLOUD['rev'],'device':CLOUD['device']})
    CLOUD.update(state=st,rev=CLOUD['rev']+1,device=a.get('p_device')); return await route.fulfill(json={'ok':True,'rev':CLOUD['rev']})
async def device(b, ua, signed=True, seed=None):
    ctx = await b.new_context(viewport={'width':1280,'height':800}, user_agent=ua)
    pg = await ctx.new_page(); pg.set_default_timeout(6000); errs=[]
    async def router(r):
        u=r.request.url
        if 'supabase-js' in u: return await r.fulfill(body=STUB, content_type='text/javascript')
        if '/__rpc/' in u: return await rpc(r)
        if '127.0.0.1' in u: return await r.continue_()
        return await r.abort()
    await pg.route('**/*', router)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    init = ""
    if signed: init += f"localStorage.setItem('dm_kid', JSON.stringify({{id:'{KID}',nickname:'ريم',grade:'p3'}})); localStorage.setItem('sb-xhhxjmuipdtxytikyzab-auth-token','{{\"access_token\":\"x\"}}');"
    if seed: init += f"if(!localStorage.getItem('dm_slice_v1')) localStorage.setItem('dm_slice_v1', JSON.stringify({json.dumps(seed)}));"
    await pg.add_init_script(init)
    await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_function('()=>window.__slice', timeout=20000); await pg.wait_for_timeout(800)
    return pg, errs
def base(**k):
    s={'v':1,'grade':'p3','coins':60,'stars':5,'xp':40,'inv':{'wheat':3,'egg':1,'iron':0,'wood':0},'cap':30,'tier':1,'perch':0,'plots':[],'coop':{'fedAt':None,'egg':False},'orders':[],'seq':1,'deco':[],'gold':0,'quest':{'day':'','plant':0,'deliver':0,'answers':0,'done':False},'streak':{'last':'','n':0,'freeze':1},'settings':{'rush':False,'exam':False,'voice':None},'qe':None,'sandbox':False}
    s.update(k); return s
async def main():
    out=[]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        S = lambda pg: pg.evaluate("()=>{const S=window.__slice.S;return {xp:S.xp,stars:S.stars,tier:S.tier,coins:S.coins,owner:S.owner,sync:S.sync}}")
        banner = lambda pg: pg.evaluate("()=>document.getElementById('banner').hidden?'(hidden)':document.querySelector('#banner .bt').textContent")
        # 0) guest copy
        g, ge = await device(b, 'Mozilla/5.0 (Windows NT 10.0)', signed=False, seed=base())
        out.append(('guest menu', await g.evaluate("""()=>{document.getElementById('hbMenu').click();const a=document.querySelector('#menu .acct');const t=a?a.innerText.replace(/\s+/g,' '):'';const dot=!document.querySelector('#hbMenu .dot').hidden;document.getElementById('hbMenu').click();return t+(dot?' [dot]':'')}"""), 'banner', await banner(g)))
        # 1) laptop: signed in, has progress → offered to save online → saves rev 1
        lap, le = await device(b, 'Mozilla/5.0 (Windows NT 10.0)', seed=base(xp=40, stars=5))
        out.append(('laptop menu', await lap.evaluate("""()=>{document.getElementById('hbMenu').click();const a=document.querySelector('#menu .acct');const t=a?a.innerText.replace(/\s+/g,' '):'';const dot=!document.querySelector('#hbMenu .dot').hidden;document.getElementById('hbMenu').click();return t+(dot?' [dot]':'')}"""), 'banner', await banner(lap)))
        await lap.click('#hbMenu'); await lap.click('#mLink'); await lap.wait_for_timeout(600)
        out.append(('laptop after save', await banner(lap), CLOUD['rev'], CLOUD['device']))
        # laptop plays: auto-backup a few seconds after a change
        await lap.evaluate("()=>{const S=window.__slice.S;S.xp+=10;S.stars+=1;return 1}"); await lap.evaluate("()=>{window.__slice.station; return 1}")
        await lap.evaluate("()=>{document.getElementById('callout').click();return 1}")
        await lap.evaluate("()=>{window.__slice.S.coins+=1; return 1}")
        await lap.evaluate("()=>{const e=new Event('x'); return 1}")
        await lap.evaluate("()=>{window.dispatchEvent(new Event('resize')); return 1}")
        await lap.evaluate("()=>{ const b=document.getElementById('btnDeco'); b.click(); b.click(); return 1}")   # any UI save path
        await lap.evaluate("()=>{ window.__slice.S.xp+=0; return 1}")
        # trigger the game's own save() through a harmless action: toggle exam mode via parent settings path is gated; use grade change
        await lap.click('#hbMenu'); await lap.select_option('#grade', 'p4'); await lap.keyboard.press('Escape'); await lap.wait_for_timeout(5200)
        out.append(('laptop autosave', CLOUD['rev'], CLOUD['state'] and CLOUD['state']['xp'], CLOUD['state'] and CLOUD['state']['grade']))
        # 2) iPad: fresh device, same account → farm comes down automatically
        ipad, ie = await device(b, 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')
        await ipad.wait_for_timeout(1500); await ipad.wait_for_function('()=>window.__slice && window.__slice.S.owner', timeout=20000)
        out.append(('ipad restored', await S(ipad)))
        # iPad plays and backs up (rev +1)
        await ipad.evaluate("()=>{window.__slice.S.xp+=100;window.__slice.S.stars+=4;return 1}"); await ipad.click('#hbMenu'); await ipad.select_option('#grade', 'p5'); await ipad.keyboard.press('Escape'); await ipad.wait_for_timeout(5200)
        out.append(('ipad autosave', CLOUD['rev'], CLOUD['state']['xp'], CLOUD['device']))
        # 3) laptop (still on the old revision) plays a little → conflict → iPad copy has more progress → laptop takes it
        await lap.evaluate("()=>{window.__slice.S.xp+=5;return 1}"); await lap.click('#hbMenu'); await lap.select_option('#grade', 'p3'); await lap.keyboard.press('Escape'); await lap.wait_for_timeout(6500)
        out.append(('laptop after conflict', await S(lap), 'cloud rev', CLOUD['rev']))
        # 4) parent view shows the online status
        await lap.click('#hbMenu'); await lap.click('#mParent'); q = await lap.locator('#parent .gate b').text_content()
        AR='٠١٢٣٤٥٦٧٨٩'; n=[int(''.join(str(AR.index(c)) for c in x)) for x in q.split(' × ')]
        await lap.fill('#gateIn', str(n[0]*n[1])); await lap.click('#gateGo'); await lap.wait_for_timeout(300)
        out.append(('parent cloud line', await lap.locator('#parent .ready.y, #parent p.ready').first.text_content()))
        out.append(('errors', le + ie + ge, 'rpc calls', CLOUD['calls']))
        await b.close()
    for o in out: print(json.dumps(o, ensure_ascii=False, default=str))
asyncio.run(main())
