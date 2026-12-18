// صقّور — شخصية درس ومرح (الشكل الجديد: رسم ثلاثي الأبعاد من عالم الجزر).
// نفس واجهة الملف القديم: falcon({pose, face, size, flip, static}) و mascot(mood, opt) و logoMark(size)
// يرجّع SVG فيه صورة صقّور، بنفس المقاسات القديمة (240×260) عشان ما يتغيّر ترتيب أي صفحة.

const A = '/world/a/';
const POSE_IMG = { idle:'idle', wave:'wave', think:'think', celebrate:'cheer', sad:'sad', point:'point', jump:'jump', sleep:'sleep' };
const FACE_IMG = { excited:'cheer', disappointed:'sad', thinking:'think', sleepy:'sleep' };
const MOOD = { hi:'wave', cheer:'celebrate', sad:'sad', think:'think', idle:'idle' };
const ANIM = { idle:'bob', wave:'wave', think:'tilt', celebrate:'hop', sad:'sway', point:'bob', jump:'hop', sleep:'breathe' };

let cssDone = false;
function css(){
  if (cssDone || typeof document === 'undefined') return; cssDone = true;
  const s = document.createElement('style'); s.id = 'saq-css';
  s.textContent = `
.saq-a{transform-box:fill-box;transform-origin:50% 100%}
.saq-bob{animation:saq-bob 2.8s ease-in-out infinite}
.saq-wave{animation:saq-wave 1.6s ease-in-out infinite}
.saq-tilt{animation:saq-tilt 3.2s ease-in-out infinite}
.saq-hop{animation:saq-hop 1.1s cubic-bezier(.34,1.56,.64,1) infinite}
.saq-sway{animation:saq-sway 3s ease-in-out infinite}
.saq-breathe{animation:saq-breathe 3.6s ease-in-out infinite}
@keyframes saq-bob{50%{transform:translateY(-4%) scale(1.01,.99)}}
@keyframes saq-wave{25%{transform:rotate(-3deg)}75%{transform:rotate(3deg) translateY(-2%)}}
@keyframes saq-tilt{50%{transform:rotate(-4deg)}}
@keyframes saq-hop{0%,100%{transform:translateY(0) scale(1)}20%{transform:translateY(0) scale(1.06,.92)}55%{transform:translateY(-10%) scale(.97,1.04)}}
@keyframes saq-sway{50%{transform:rotate(3deg) translateY(1%)}}
@keyframes saq-breathe{50%{transform:scale(1.025,.985)}}
@media (prefers-reduced-motion:reduce){.saq-a{animation:none!important}}`;
  (document.head || document.documentElement).appendChild(s);
}

export function falcon(o = {}){
  css();
  const pose = POSE_IMG[o.pose] ? o.pose : 'idle';
  const img = (o.face && FACE_IMG[o.face]) || POSE_IMG[pose];
  const s = o.size || 160, h = Math.round(s * 260 / 240);
  const file = A + 'saqqor_' + img + (s > 220 ? '' : '-s') + '.webp';
  const cls = o.static ? '' : ` saq-a saq-${ANIM[pose]}`;
  const flip = o.flip ? ' transform="translate(240 0) scale(-1 1)"' : '';
  return `<svg viewBox="0 0 240 260" width="${s}" height="${h}" role="img" aria-label="صقّور" xmlns="http://www.w3.org/2000/svg" style="overflow:visible">
  <ellipse cx="120" cy="252" rx="${pose === 'jump' ? 46 : 62}" ry="7" fill="#2A1708" opacity="${pose === 'jump' ? .10 : .16}"/>
  <g${flip}><g class="${cls.trim()}"><image href="${file}" x="0" y="0" width="240" height="260" preserveAspectRatio="xMidYMax meet"/></g></g></svg>`;
}

export const POSES = ['idle', 'wave', 'think', 'celebrate', 'sad', 'point', 'jump', 'sleep'];
export const FACES = ['happy', 'excited', 'curious', 'thinking', 'surprised', 'disappointed'];

// توافق مع الكود القديم
export function mascot(mood = 'idle', opt = {}){
  if (opt.size && opt.size <= 48) return logoMark(opt.size);
  return falcon({ ...opt, pose: MOOD[mood] || (POSES.includes(mood) ? mood : 'idle') });
}
// شارة صغيرة (للأيقونات): رأس صقّور فقط
export function logoMark(s = 40){
  css();
  return `<svg viewBox="46 16 148 132" width="${s}" height="${Math.round(s * 132 / 148)}" role="img" aria-label="صقّور" xmlns="http://www.w3.org/2000/svg"><image href="${A}saqqor_idle-s.webp" x="0" y="0" width="240" height="260" preserveAspectRatio="xMidYMax meet"/></svg>`;
}
