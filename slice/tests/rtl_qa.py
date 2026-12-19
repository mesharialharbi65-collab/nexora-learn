import os
# RTL Arabic wrapping QA at 375x812 portrait: seed-sack prompt, crate prompt, the 3 boards, order drawer, lantern pop-up.
import asyncio, json, sys
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8765/play/slice/?test=1&classic=1'   # question prompts live in the classic view; the city has none
CHECK = r"""
(sel) => {
  const root = document.querySelector(sel); if (!root) return {missing: sel};
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const issues = [];
  const leaves = [...root.querySelectorAll('*')].filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  for (const el of leaves) {
    const cs = getComputedStyle(el), name = (el.id || el.className || el.tagName).toString().slice(0, 24);
    const clamp = cs.webkitLineClamp !== 'none' && cs.webkitLineClamp !== '', ell = cs.textOverflow === 'ellipsis';
    // 1) overflow without a deliberate ellipsis / line clamp
    if (!clamp && !ell && (el.scrollWidth > el.clientWidth + 1)) issues.push(['overflow', name, el.textContent.trim().slice(0, 40)]);
    if (parseFloat(cs.fontSize) < 12) issues.push(['tiny-font', name, cs.fontSize]);
    for (const tn of [...el.childNodes].filter(n => n.nodeType === 3)) {
      const text = tn.textContent;
      // 2) a single word split across two lines (mid-word break)
      const re = /\S+/g; let m;
      while ((m = re.exec(text))) {
        const rg = document.createRange(); rg.setStart(tn, m.index); rg.setEnd(tn, m.index + m[0].length);
        const tops = new Set([...rg.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top / 4)));
        if (tops.size > 1) issues.push(['word-split', name, m[0]]);
        // 3) English word must read left→right inside the Arabic line
        const lw = (m[0].match(/[A-Za-z]{2,}/) || [null])[0]; if (lw) { const off = m.index + m[0].indexOf(lw); const a = document.createRange(), b = document.createRange(); a.setStart(tn, off); a.setEnd(tn, off + 1); b.setStart(tn, off + lw.length - 1); b.setEnd(tn, off + lw.length); const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); if (Math.abs(ra.top - rb.top) < 4 && ra.left > rb.left) issues.push(['latin-reversed', name, m[0]]); }
      }
      // 3b) a middle dot next to Arabic digits reads as the digit zero «٠»
      if (/[٠-٩٪]\s?·|·\s?[٠-٩]/.test(text)) issues.push(['dot-looks-like-zero', name, text.trim().slice(0, 40)]);
      // 4) number order: two Arabic-digit runs on one line, separated only by neutrals, must run right→left in an RTL context
      if (cs.direction === 'rtl' || getComputedStyle(el).direction === 'rtl') {
        const nums = [...text.matchAll(/[٠-٩]+/g)];
        for (let i = 0; i + 1 < nums.length; i++) {
          const between = text.slice(nums[i].index + nums[i][0].length, nums[i + 1].index);
          if (/[A-Za-z]/.test(between)) continue;
          const ra = document.createRange(), rb = document.createRange();
          ra.setStart(tn, nums[i].index); ra.setEnd(tn, nums[i].index + nums[i][0].length);
          rb.setStart(tn, nums[i + 1].index); rb.setEnd(tn, nums[i + 1].index + nums[i + 1][0].length);
          const A = ra.getBoundingClientRect(), B = rb.getBoundingClientRect();
          if (Math.abs(A.top - B.top) < 4 && A.left < B.left && !/^\s*[/×]\s*$/.test(between)) issues.push(['number-order', name, text.slice(nums[i].index, nums[i + 1].index + nums[i + 1][0].length)]);
        }
      }
    }
  }
  // 5) horizontal page scroll + touch targets inside this layer
  if (document.documentElement.scrollWidth > innerWidth + 1) issues.push(['page-hscroll', '', '']);
  [...root.querySelectorAll('button, a, select')].filter(vis).forEach(e => { const r = e.getBoundingClientRect(); if (r.width < 44 || r.height < 44) issues.push(['small-target', (e.id || e.className).toString().slice(0, 24), Math.round(r.width) + 'x' + Math.round(r.height)]); });
  const pt = root.querySelector('#pText, .btext'); const lines = pt ? Math.round(pt.getBoundingClientRect().height / parseFloat(getComputedStyle(pt).lineHeight)) : null;
  return {issues, lines, text: pt ? pt.textContent : ''};
}
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']+(['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] if os.environ.get('GL')=='1' else []) + (['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL')=='1' else []))
        ctx = await b.new_context(viewport={'width':375,'height':812}, device_scale_factor=2, has_touch=True, is_mobile=True)
        pg = await ctx.new_page(); errs=[]; pg.set_default_timeout(5000)
        await pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until='domcontentloaded'); await pg.wait_for_timeout(1200)
        rows = []; shots = 0
        async def record(kind, sel, shot=False):
            nonlocal shots
            r = await pg.evaluate(CHECK, sel); rows.append({'kind': kind, **r})
            if shot and shots < 9: shots += 1; await pg.screenshot(path=f'/home/claude/tests/qa_{shots}_{kind}.png')
        for grade in ['k1', 'p1', 'p3', 'p5', 'm2']:
            await pg.evaluate(f"()=>{{const S=window.__slice.S;S.grade='{grade}';S.inv.wheat=99;S.inv.egg=99;S.cap=999;S.settings.rush=true;}}")
            for k in range(4):   # seed-sack prompts (math, all modes the grade allows)
                await pg.evaluate("()=>{const S=window.__slice.S;S.plots.forEach(p=>{p.state='empty'})}")
                await pg.evaluate("()=>window.__slice.plant(0)")
                await pg.wait_for_timeout(250); await record('seed-sack:'+grade, '#prompt', shot=(k == 0 and grade in ('p1','p5')))
                a = await pg.evaluate('()=>window.__slice.prompt().q.answer'); await pg.locator('#pOpts button').nth((a+1)%2).click(); await pg.wait_for_timeout(200); await record('seed-sack-hint:'+grade, '#prompt')
                await pg.click('#pClose'); await pg.wait_for_timeout(150)
            for k in range(4):   # crate label prompts (English, incl. error_spot / exam_mirror and rush)
                await pg.evaluate("()=>{window.__slice.S.orders=window.__slice.S.orders.map((o,i)=>o||{id:'t'+i,need:{wheat:1},coins:5,rush:i===0});}")
                await pg.evaluate("()=>window.__slice.S.orders.length")
                await pg.evaluate("()=>{const b=document.querySelector('#ordList [data-d]:not([disabled])'); b&&b.click(); return 1}")
                await pg.wait_for_timeout(250); await record('crate:'+grade, '#prompt', shot=(k == 1 and grade in ('p3','m2')))
                await pg.click('#pClose'); await pg.wait_for_timeout(150)
            for key in ['mine', 'scale', 'saw']:   # the three boards
                await pg.evaluate(f"()=>{{window.__slice.station('{key}');return 1}}"); await pg.wait_for_timeout(350)
                await record(key+':'+grade, '#board', shot=(grade == 'p5'))
                await pg.locator('#board .bx').click(); await pg.wait_for_timeout(150)
        # order drawer (open), with a rush order and long needs
        await pg.evaluate("()=>{const S=window.__slice.S;S.inv.wheat=1;S.inv.egg=0;S.orders=[{id:'a',need:{wheat:4,egg:2},coins:26,rush:true},{id:'b',need:{wheat:3},coins:15,rush:false},{id:'c',need:{wheat:2,egg:1},coins:18,rush:false}];}")
        await pg.click('#ordTab'); await pg.wait_for_timeout(500)
        await pg.evaluate("()=>{window.__slice.S.coins++;return 1}"); await pg.wait_for_timeout(100)
        await pg.evaluate("()=>document.querySelector('#callout').click()"); await pg.wait_for_timeout(200)
        await pg.click('#ordTab'); await pg.wait_for_timeout(100); await pg.click('#ordTab'); await pg.wait_for_timeout(500)
        await record('order-drawer', '#orders', shot=True)
        await pg.click('#ordTab'); await pg.wait_for_timeout(300)
        # lantern pop-up
        await pg.evaluate("""async()=>{const P=await import('/play/shared/path.js?v=21');const t=P.lessons({grade:'m2',subject:'math',unit:-1,sem:0}).map(u=>u.t);const lp={};lp['m2|math|'+t[0]]={a:24,c:22,s:3,last:Date.now()};localStorage.setItem('dm_lp',JSON.stringify(lp));return 1}""")
        await pg.evaluate("()=>{window.__slice.openIslandMap();return 1}"); await pg.wait_for_timeout(1500)
        await pg.locator('#mapView button.lt.ready').first.click(); await pg.wait_for_timeout(300)
        await record('lantern-pop', '#mapView', shot=True)
        await b.close()
        agg = {}
        for r in rows:
            for t, n, v in r.get('issues', []): agg.setdefault((r['kind'].split(':')[0], t), []).append(f'{n}: {v}')
        print('screens checked:', len(rows), '| page errors:', errs)
        print('max prompt lines:', max([r['lines'] or 0 for r in rows]))
        if not agg: print('NO ISSUES')
        for (k, t), v in sorted(agg.items()): print(f'{k:16} {t:15} x{len(v):3}  e.g. {sorted(set(v))[:3]}')
asyncio.run(main())
