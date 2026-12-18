import asyncio
from playwright.async_api import async_playwright
PAGES=['account','path','games','quiz','balloons','tower','workshop','camel','runner','memory','treasure','spell','puzzle','english','detective','falcon','falcon-en','teams','race','code','town','lab','pearls','farm']
CHK="""()=>{const n=document.querySelector('.dm-bn');if(!n)return {nav:false};const r=n.getBoundingClientRect();
 const hits=[...document.querySelectorAll('body *')].filter(e=>!n.contains(e)&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden'&&(e.matches('a,button,input,select,[role=button]'))).filter(e=>{const b=e.getBoundingClientRect();return b.width>2&&b.height>2&&!(b.right<r.left||b.left>r.right||b.bottom<r.top||b.top>r.bottom)}).map(e=>(e.innerText||e.getAttribute('aria-label')||e.tagName).trim().slice(0,30));
 return {nav:true,overlap:hits,hscroll:document.documentElement.scrollWidth>innerWidth+1, links:[...n.querySelectorAll('a')].map(a=>a.innerText.trim())}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for name,w,h,mob in [('phone',375,812,True),('desk',1440,900,False)]:
            ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob,device_scale_factor=1)
            pg=await ctx.new_page()
            await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            for g in PAGES:
                errs=[]; pg.remove_listener('pageerror', None) if False else None
                await pg.goto(f'http://127.0.0.1:8766/play/{g}/', wait_until='domcontentloaded'); await pg.wait_for_timeout(1900)
                r=await pg.evaluate(CHK); print(name,g,r)
                if name=='phone' and g in ('account','quiz','runner','path','teams','games'): await pg.screenshot(path=f'/home/claude/tests/v2/nav_{g}.png')
            await ctx.close()
        await b.close()
asyncio.run(main())
