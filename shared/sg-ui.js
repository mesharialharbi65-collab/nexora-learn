// Shared look for the English course games: pictures (Twemoji art, CC-BY 4.0), the falcon mascot, confetti and bursts.
import { falcon } from './mascot.js?v=21';

export function twFile(e){
  let cps = [...e].map(c => c.codePointAt(0));
  if (!cps.includes(0x200d)) cps = cps.filter(c => c !== 0xfe0f);
  return cps.map(c => c.toString(16)).join('-') + '.svg';
}
// picture html for a word picture: emoji | '#text' | '@#hex' | null
export function pic(p, cls = 'pic', root = '..'){
  if (!p) return '';
  if (p[0] === '#') return `<span class="${cls} numcard"><b>${p.slice(1)}</b></span>`;
  if (p[0] === '@') return `<span class="${cls} swatch" style="--c:${p.slice(1)}"></span>`;
  return `<img class="${cls}" src="${root}/img/tw/${twFile(p)}" alt="" draggable="false" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:this.className,textContent:'${p}'}))">`;
}
export const icon = (e, cls = 'ico', root = '..') => pic(e, cls, root);

// صقّور — نفس الشخصية الجديدة من mascot.js (بدون حركة داخلية؛ الحركة من MASCOT_CSS حسب الحالة)
export const MASCOT = falcon({ static: true }).replace(/ width="\d+" height="\d+"/, '').replace('<svg ', '<svg class="mascot" ').replace(/class="(f\w+)-all"/, 'class="$1-all m-all"');
export const MASCOT_CSS = `
.mascot{overflow:visible}
.mascot .m-all{transform-origin:120px 244px;animation:m-bob 2.4s ease-in-out infinite}
.mascot .m-lids rect{animation:m-blink 4s infinite}
.mascot .m-wingL{transform-origin:40px 100px}.mascot .m-wingR{transform-origin:120px 100px}
.happy .mascot .m-all{animation:m-jump .55s ease 2}
.happy .mascot .m-wingL{animation:m-flapL .18s ease 6}.happy .mascot .m-wingR{animation:m-flapR .18s ease 6}
.sad .mascot .m-all{animation:m-shake .5s ease 1}
.sad .mascot .m-brow{transform:translateY(4px) rotate(0deg)}
.talk .mascot .m-mouth{animation:m-talk .22s infinite alternate}
@keyframes m-bob{50%{transform:translateY(-5px) scaleY(1.02)}}
@keyframes m-blink{0%,92%,100%{height:0}95%{height:36px}}
@keyframes m-jump{40%{transform:translateY(-34px) scale(1.06,.96)}70%{transform:translateY(0) scale(1.05,.92)}}
@keyframes m-flapL{50%{transform:rotate(28deg)}}@keyframes m-flapR{50%{transform:rotate(-28deg)}}
@keyframes m-shake{20%{transform:translateX(-8px) rotate(-4deg)}50%{transform:translateX(8px) rotate(4deg)}80%{transform:translateX(-4px)}}
@keyframes m-talk{to{d:path("M74 97 Q80 108 86 97")}}
@media (prefers-reduced-motion:reduce){.mascot *{animation:none!important}}`;

export function mood(el, m){ if (!el) return; el.classList.remove('happy','sad'); void el.offsetWidth; if (m) el.classList.add(m); clearTimeout(el._mt); el._mt = setTimeout(() => el.classList.remove(m), 1400); }

// full-screen confetti
export function confetti(n = 140){
  const c = document.createElement('canvas'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99';
  document.body.appendChild(c); const x = c.getContext('2d'); const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; x.scale(dpr, dpr);
  const cols = ['#ffc83d','#16a37a','#e5484d','#3d8bfd','#a259ff','#ff7ab6','#00c2d1'];
  const P = Array.from({length:n}, () => ({x: innerWidth/2 + (Math.random()-.5)*120, y: innerHeight*0.35, vx:(Math.random()-.5)*14, vy: -Math.random()*14-4, r: Math.random()*Math.PI, vr:(Math.random()-.5)*.4, w: 6+Math.random()*7, h: 8+Math.random()*10, c: cols[Math.floor(Math.random()*cols.length)]}));
  let f = 0;
  (function tick(){
    x.clearRect(0,0,innerWidth,innerHeight);
    P.forEach(p => { p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.r*2))); x.restore(); });
    if (++f < 170) requestAnimationFrame(tick); else c.remove();
  })();
}
// small star burst at an element
export function burst(el, chars = ['⭐','✨','💫']){
  if (!el) return; const r = el.getBoundingClientRect();
  for (let i = 0; i < 10; i++){
    const s = document.createElement('span'); s.textContent = chars[i % chars.length];
    const a = Math.PI*2*i/10, d = 60 + Math.random()*40;
    s.style.cssText = `position:fixed;left:${r.left+r.width/2}px;top:${r.top+r.height/2}px;font-size:${18+Math.random()*10}px;pointer-events:none;z-index:98;transition:transform .7s cubic-bezier(.2,.8,.3,1),opacity .7s;transform:translate(-50%,-50%)`;
    document.body.appendChild(s);
    requestAnimationFrame(() => { s.style.transform = `translate(${Math.cos(a)*d-10}px,${Math.sin(a)*d-10}px) scale(.6)`; s.style.opacity = 0; });
    setTimeout(() => s.remove(), 750);
  }
}
export const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
export const shuffle = a => { a = a.slice(); for (let i = a.length-1; i > 0; i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
export const norm = s => s.toLowerCase().replace(/[’']/g,"'").replace(/[.,!?]/g,'').replace(/\s+/g,' ').trim();