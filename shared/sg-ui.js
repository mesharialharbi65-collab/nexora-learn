// Shared look for the SuperGoal games: pictures (Twemoji art, CC-BY 4.0), the falcon mascot, confetti and bursts.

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

// Falcon mascot "صقّور" — drawn in code, with idle / happy / sad / talk states via CSS classes
export const MASCOT = `
<svg class="mascot" viewBox="0 0 160 170" aria-hidden="true">
  <defs>
    <radialGradient id="mBody" cx="45%" cy="35%" r="70%"><stop offset="0" stop-color="#c8935c"/><stop offset="1" stop-color="#7a4a24"/></radialGradient>
    <radialGradient id="mBelly" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#fff8ea"/><stop offset="1" stop-color="#ecd3ab"/></radialGradient>
  </defs>
  <ellipse class="m-shadow" cx="80" cy="162" rx="44" ry="7" fill="rgba(0,0,0,.18)"/>
  <g class="m-all">
    <g class="m-wingL"><path d="M34 92 Q4 96 10 130 Q30 120 46 118Z" fill="#6d4020"/><path d="M14 124 l10-4 M18 112 l12-2" stroke="#4a2a12" stroke-width="3" stroke-linecap="round"/></g>
    <g class="m-wingR"><path d="M126 92 Q156 96 150 130 Q130 120 114 118Z" fill="#6d4020"/><path d="M146 124 l-10-4 M142 112 l-12-2" stroke="#4a2a12" stroke-width="3" stroke-linecap="round"/></g>
    <path d="M30 100 Q30 40 80 38 Q130 40 130 100 Q130 152 80 154 Q30 152 30 100Z" fill="url(#mBody)"/>
    <path d="M50 112 Q50 80 80 78 Q110 80 110 112 Q110 146 80 148 Q50 146 50 112Z" fill="url(#mBelly)"/>
    <g fill="#c79a6a" opacity=".55"><path d="M66 104 q6 6 12 0"/><path d="M82 112 q6 6 12 0"/><path d="M66 122 q6 6 12 0"/><path d="M82 130 q6 6 12 0"/></g>
    <!-- shemagh band -->
    <path d="M36 62 Q80 30 124 62 L122 52 Q80 18 38 52Z" fill="#e53935"/>
    <g fill="#fff" opacity=".9"><circle cx="54" cy="48" r="2.2"/><circle cx="66" cy="41" r="2.2"/><circle cx="80" cy="38" r="2.2"/><circle cx="94" cy="41" r="2.2"/><circle cx="106" cy="48" r="2.2"/></g>
    <path d="M40 58 Q80 34 120 58" stroke="#1d1d1d" stroke-width="6" fill="none" stroke-linecap="round"/>
    <g class="m-eyes">
      <ellipse cx="62" cy="76" rx="15" ry="17" fill="#fff"/><ellipse cx="98" cy="76" rx="15" ry="17" fill="#fff"/>
      <g class="m-pupils"><circle cx="64" cy="79" r="8" fill="#2a1a0c"/><circle cx="96" cy="79" r="8" fill="#2a1a0c"/>
      <circle cx="67" cy="75" r="3" fill="#fff"/><circle cx="99" cy="75" r="3" fill="#fff"/></g>
      <g class="m-lids" fill="#9a6232"><rect x="45" y="56" width="34" height="0"/><rect x="81" y="56" width="34" height="0"/></g>
    </g>
    <path class="m-brow" d="M48 58 q12 -6 24 0 M88 58 q12 -6 24 0" stroke="#3a220e" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g class="m-beak"><path d="M70 92 Q80 86 90 92 Q86 106 80 110 Q74 106 70 92Z" fill="#ffb300" stroke="#c77c00" stroke-width="2"/>
      <path class="m-mouth" d="M74 98 Q80 103 86 98" stroke="#8a4b00" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
    <ellipse cx="46" cy="96" rx="7" ry="4" fill="#ff8a80" opacity=".55"/><ellipse cx="114" cy="96" rx="7" ry="4" fill="#ff8a80" opacity=".55"/>
    <g fill="#ffb300" stroke="#c77c00" stroke-width="2"><path d="M64 150 l-6 12 h14z"/><path d="M96 150 l-6 12 h14z"/></g>
  </g>
</svg>`;
export const MASCOT_CSS = `
.mascot{overflow:visible}
.mascot .m-all{transform-origin:80px 150px;animation:m-bob 2.4s ease-in-out infinite}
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
