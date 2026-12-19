"""درس ومرح — فحص شامل للموقع على الجوالات والآيباد: كلام فوق كلام، كلام مغطّى، كلام طالع برا الشاشة أو مقصوص، وخطوط صغيرة.
Every page, a few play states (start → questions → answers), six devices. Local server on 8765 (www/: play/*, world/, about/…).
python3 sitewide_qa.py [page-filter]   → /tmp/siteqa/report.json + screenshots of every screen with an issue"""
import asyncio, json, os, re, sys
from playwright.async_api import async_playwright
BASE = 'http://127.0.0.1:8765'
OUT = '/tmp/siteqa'; os.makedirs(OUT, exist_ok=True)
FONTS = open('/home/claude/fonts/fonts.css').read()
DEVICES = [('iPhoneSE', 375, 667, 2), ('Galaxy', 360, 740, 3), ('iPhone14', 390, 844, 3), ('iPadMini', 768, 1024, 2), ('iPadLand', 1024, 768, 2), ('iPadPro', 1024, 1366, 2)]
GAMES = ['quiz', 'balloons', 'tower', 'workshop', 'camel', 'runner', 'memory', 'treasure', 'spell', 'puzzle', 'english', 'detective', 'falcon', 'falcon-en',
         'teams', 'race', 'code', 'town', 'path', 'games', 'account', 'lab', 'farm', 'pearls']
PAGES = [('slice', '/play/slice/?test=1')] + [('world-' + h, '/world/#' + h) for h in ['map', 'region-math', 'region-english', 'me', 'saqqor']] + \
        [('go-quiz', '/world/go.html?g=quiz&gr=p3&s=math&r=math')] + [(g, f'/play/{g}/') for g in GAMES] + [(p, f'/{p}/') for p in ['about', 'privacy', 'contact', 'terms']]
flt = sys.argv[1] if len(sys.argv) > 1 else None
if flt: PAGES = [p for p in PAGES if re.search(flt, p[0])]

DETECT = r"""() => {
  const vw = innerWidth, vh = innerHeight, out = [];
  const vis = el => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
  const desc = el => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''));
  const scrollX = el => { for (let e = el.parentElement; e; e = e.parentElement) { const s = getComputedStyle(e); if (/(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 2) return true; } return false; };
  // a big floating layer (dialog, sheet, results card, menu): what is behind it is meant to be covered
  const layerOf = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e);
      if (s.position === 'fixed' || e.getAttribute('role') === 'dialog' || e.getAttribute('aria-modal') === 'true') { const r = e.getBoundingClientRect(); if (r.width * r.height > vw * vh * 0.22 || r.width >= vw * 0.9 || r.height >= vh * 0.9) return e; } } return null; };
  const W = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const T = []; let n, small = 0, smallEx = null;
  while ((n = W.nextNode())) {
    const txt = n.textContent.replace(/\s+/g, ' ').trim(); if (!txt || txt.length < 1) continue;
    const el = n.parentElement; if (!el || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE)$/.test(el.tagName)) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) continue;
    if (b.bottom < 0 || b.top > vh || b.right < 0 || b.left > vw) { if (!(b.right > vw + 2 || b.left < -2) || b.bottom < 0 || b.top > vh) continue; }
    if (!vis(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 13 && /[\u0600-\u06FFA-Za-z0-9\u0660-\u0669]/.test(txt)) { small++; if (!smallEx) smallEx = desc(el) + ' ' + fs + 'px «' + txt.slice(0, 30) + '»'; }
    T.push({ el, b, txt });
    // off the screen sideways (not inside something that scrolls sideways)
    if ((b.right > vw + 2 || b.left < -2) && !scrollX(el)) out.push({ type: 'offscreen', a: desc(el), t: txt.slice(0, 40), r: [Math.round(b.left), Math.round(b.right)] });
    // covered by something else
    const cx = Math.min(vw - 1, Math.max(0, (b.left + b.right) / 2)), cy = Math.min(vh - 1, Math.max(0, (b.top + b.bottom) / 2));
    if (b.top >= 0 && b.bottom <= vh) { const h = document.elementFromPoint(cx, cy);
      if (h && h !== el && !el.contains(h) && !h.contains(el) && layerOf(h) === layerOf(el)) { const hr = h.getBoundingClientRect(), big = hr.width * hr.height > vw * vh * 0.6;
        const hs = getComputedStyle(h), seeThrough = hs.backgroundColor === 'rgba(0, 0, 0, 0)' && hs.backgroundImage === 'none' && h.tagName !== 'IMG' && h.tagName !== 'CANVAS';
        if (!big && !seeThrough) out.push({ type: 'covered', a: desc(el), t: txt.slice(0, 40), by: desc(h) }); } }
  }
  // text on text
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const A = T[i], B = T[j]; if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el)) continue;
    if (A.L === undefined) A.L = layerOf(A.el); if (B.L === undefined) B.L = layerOf(B.el); if (A.L !== B.L) continue;
    const ix = Math.min(A.b.right, B.b.right) - Math.max(A.b.left, B.b.left), iy = Math.min(A.b.bottom, B.b.bottom) - Math.max(A.b.top, B.b.top);
    if (ix > 3 && iy > Math.max(3, 0.34 * Math.min(A.b.height, B.b.height)) && ix * iy > 24) out.push({ type: 'text-on-text', a: desc(A.el) + ' «' + A.txt.slice(0, 24) + '»', b: desc(B.el) + ' «' + B.txt.slice(0, 24) + '»' });
  }
  // clipped text boxes
  for (const el of document.querySelectorAll('body *')) {
    if (!el.firstChild || !vis(el)) continue; const s = getComputedStyle(el);
    if (!/(hidden|clip)/.test(s.overflow + s.overflowX + s.overflowY) || s.textOverflow === 'ellipsis' || /^(svg|canvas|img|video|iframe)$/i.test(el.tagName)) continue;
    const hasText = [...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()); if (!hasText) continue;
    if (el.scrollWidth > el.clientWidth + 3 || el.scrollHeight > el.clientHeight + 3) out.push({ type: 'clipped', a: desc(el), t: el.textContent.trim().slice(0, 40), sz: [el.scrollWidth, el.clientWidth, el.scrollHeight, el.clientHeight] });
  }
  if (document.documentElement.scrollWidth > vw + 2) out.push({ type: 'page-wider-than-screen', w: document.documentElement.scrollWidth });
  return { issues: out, small, smallEx, texts: T.length };
}"""
START = re.compile(r'(ابدأ|ابدا|يلا|العب|ابدأ اللعب|نبدأ|جاهز|Start|Play|Let.s go|Go!|ابدأ التحدي|ابدأ الرحلة)')

async def main():
    report = {}
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        for dev, w, h, dsf in DEVICES:
            ctx = await br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, is_mobile=w < 1100, has_touch=True, locale='ar-SA')
            async def route(r):
                u = r.request.url
                if 'fonts.googleapis.com' in u: return await r.fulfill(status=200, content_type='text/css', body=FONTS)
                if '127.0.0.1' in u: return await r.continue_()
                return await r.abort()
            await ctx.route('**/*', route)
            for name, path in PAGES:
                pg = await ctx.new_page(); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
                key = f'{name}@{dev}'; states = []
                try:
                    await pg.goto(BASE + path, wait_until='domcontentloaded', timeout=20000); await pg.wait_for_timeout(1800)
                    async def snap(label):
                        try: r = await pg.evaluate(DETECT)
                        except Exception as e: r = {'issues': [{'type': 'eval-failed', 'e': str(e)[:100]}], 'small': 0, 'texts': 0}
                        r['state'] = label
                        if r['issues']: await pg.screenshot(path=f'{OUT}/{key}-{label}.png')
                        states.append(r)
                    await snap('load')
                    if name == 'slice':
                        await pg.evaluate("()=>window.__slice.plant(0)"); await pg.wait_for_timeout(700); await snap('prompt')
                        await pg.evaluate("()=>{const a=window.__slice.prompt();a&&a.cancel()}"); await pg.wait_for_timeout(300)
                        await pg.evaluate("()=>window.__slice.city().open('s1')"); await pg.wait_for_timeout(500); await snap('city-build')
                        await pg.evaluate("()=>window.__slice.city().openOrders()"); await pg.wait_for_timeout(500); await snap('city-orders')
                        await pg.evaluate("()=>window.__slice.city().gate({math:9,english:9},'s1:bakery','المخبز')"); await pg.wait_for_timeout(500); await snap('gate')
                        await pg.evaluate("()=>window.__slice.city().closeSheet()"); await pg.wait_for_timeout(200)
                        await pg.evaluate("()=>window.__slice.menu().open()"); await pg.wait_for_timeout(400); await snap('menu')
                        await pg.evaluate("()=>{window.__slice.menu().close();window.__slice.openIslandMap()}"); await pg.wait_for_timeout(600); await snap('lanterns')
                    else:
                        for step in range(3):   # tap the start buttons through the intro screens
                            btns = pg.locator('button:visible, a.btn:visible, [role=button]:visible')
                            n = await btns.count(); hit = False
                            for i in range(min(n, 40)):
                                t = (await btns.nth(i).inner_text()).strip()
                                if START.search(t):
                                    try: await btns.nth(i).click(timeout=1500); hit = True
                                    except Exception: pass
                                    break
                            if not hit: break
                            await pg.wait_for_timeout(1200); await snap(f'start{step}')
                        for k in range(3):     # answer a few questions (any option)
                            opt = pg.locator('.opt:visible, .option:visible, .choice:visible, .ans:visible, [data-opt]:visible, .options button:visible, .opts button:visible, #opts button:visible, .answers button:visible')
                            if await opt.count() == 0: break
                            try: await opt.first.click(timeout=1500)
                            except Exception: break
                            await pg.wait_for_timeout(900); await snap(f'q{k}')
                except Exception as e:
                    states.append({'state': 'error', 'issues': [{'type': 'load-failed', 'e': str(e)[:120]}], 'small': 0, 'texts': 0})
                report[key] = {'states': states, 'errors': errs}
                tot = sum(len(s['issues']) for s in states); sm = max([s.get('small', 0) for s in states] or [0])
                print(f'{key:28s} states={len(states)} issues={tot} small={sm} errs={len(errs)}', flush=True)
                await pg.close()
            await ctx.close()
        await br.close()
    json.dump(report, open(f'{OUT}/report.json', 'w'), ensure_ascii=False, indent=1)
asyncio.run(main())
