// Nexora Learn — اختيار المنهج داخل كل لعبة: المرحلة ← الصف ← المادة ← الدرس
import { STAGES, SUBJECTS, getSel, setSel, unitTitles, gradeName, gradeShort, enCourseName } from './curriculum.js?v=6';

const CSS = `
.nxp{display:flex;flex-direction:column;gap:10px;text-align:right;font-family:inherit;color:inherit}
.nxp-h{font-weight:800;font-size:15px;opacity:.75;margin-bottom:-4px}
.nxp-row{display:flex;flex-wrap:wrap;gap:6px}
.nxp button{font:inherit;font-weight:800;font-size:15px;border:2.5px solid #1E1B4B;border-radius:14px;background:#fff;color:#1E1B4B;padding:6px 12px;cursor:pointer;box-shadow:0 3px 0 #1E1B4B;line-height:1.2}
.nxp button.on{background:#FFC93C}
.nxp button:active{transform:translateY(2px);box-shadow:0 1px 0 #1E1B4B}
.nxp .nxp-stage button{flex:1}
.nxp .nxp-grade button{min-width:42px;padding:6px 0;flex:1}
.nxp .nxp-subj button{flex:1 1 40%}
.nxp select{font:inherit;font-weight:700;font-size:15px;width:100%;border:2.5px solid #1E1B4B;border-radius:14px;padding:8px 10px;background:#fff;color:#1E1B4B}
.nxp-now{font-size:13px;font-weight:700;opacity:.7}
`;

// opts: {subjects:['math',...], units:true|false, onChange(sel)}
export function mountPicker(el, opts = {}){
  if (!document.getElementById('nxp-css')){ const s = document.createElement('style'); s.id = 'nxp-css'; s.textContent = CSS; document.head.appendChild(s); }
  const allowed = opts.subjects || Object.keys(SUBJECTS);
  const sel = getSel();
  if (!allowed.includes(sel.subject)){ sel.subject = allowed[0]; sel.unit = -1; }
  const showUnits = opts.units !== false;
  const render = () => {
    const stage = STAGES.find(s => s.id === sel.grade[0]);
    const units = showUnits ? unitTitles(sel.grade, sel.subject) : [];
    el.innerHTML = `<div class="nxp">
      <div class="nxp-h">المرحلة</div>
      <div class="nxp-row nxp-stage">${STAGES.map(s => `<button type="button" data-st="${s.id}" class="${s.id === stage.id ? 'on' : ''}">${s.name}</button>`).join('')}</div>
      <div class="nxp-h">الصف</div>
      <div class="nxp-row nxp-grade">${stage.grades.map(g => `<button type="button" data-g="${g}" class="${g === sel.grade ? 'on' : ''}" aria-label="${gradeName(g)}">${gradeShort(g)}</button>`).join('')}</div>
      ${allowed.length > 1 ? `<div class="nxp-h">المادة</div><div class="nxp-row nxp-subj">${allowed.map(k => `<button type="button" data-s="${k}" class="${k === sel.subject ? 'on' : ''}">${SUBJECTS[k].name}</button>`).join('')}</div>` : ''}
      ${showUnits ? `<div class="nxp-h">الدرس</div><select aria-label="الدرس"><option value="-1">كل دروس الصف</option>${units.map((t, i) => `<option value="${i}" ${i === sel.unit ? 'selected' : ''}>${t}</option>`).join('')}</select>` : ''}
      <div class="nxp-now">${sel.subject === 'english' && !showUnits ? 'منهج الإنجليزي: ' + enCourseName(sel.grade) : gradeName(sel.grade) + ' · ' + SUBJECTS[sel.subject].name}</div>
    </div>`;
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const st = STAGES.find(s => s.id === b.dataset.st); if (sel.grade[0] !== st.id){ sel.grade = st.grades[0]; sel.unit = -1; } change(); });
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { sel.grade = b.dataset.g; sel.unit = -1; change(); });
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sel.subject = b.dataset.s; sel.unit = -1; change(); });
    const sl = el.querySelector('select'); if (sl) sl.onchange = () => { sel.unit = +sl.value; change(false); };
  };
  const change = (re = true) => { setSel(sel); if (re) render(); opts.onChange && opts.onChange({...sel}); };
  render();
  setSel(sel);
  return { get: () => ({...sel}) };
}

// a button "المنهج: …" that opens a sheet to change the grade; reloads the page when it changes
export function mountCourseButton(el, label){
  if (!document.getElementById('nxp-css2')){ const s = document.createElement('style'); s.id = 'nxp-css2'; s.textContent = `
.nxc-btn{font:inherit;font-weight:800;font-size:15px;border:2.5px solid #1E1B4B;border-radius:999px;background:#FFC93C;color:#1E1B4B;padding:6px 14px;box-shadow:0 3px 0 #1E1B4B;cursor:pointer}
.nxc-sheet{position:fixed;inset:0;z-index:99;background:rgba(30,27,75,.55);display:flex;align-items:flex-end;justify-content:center}
.nxc-card{background:#FFF8EC;color:#1E1B4B;width:min(100%,480px);border-radius:26px 26px 0 0;border:3px solid #1E1B4B;border-bottom:0;padding:18px 18px calc(env(safe-area-inset-bottom) + 18px);font-family:inherit;direction:rtl}
.nxc-card h3{margin:0 0 10px;font-size:20px}
.nxc-ok{margin-top:14px;width:100%;font:inherit;font-weight:800;font-size:20px;border:3px solid #1E1B4B;border-radius:16px;background:#3DD68C;color:#1E1B4B;padding:10px;box-shadow:0 4px 0 #1E1B4B;cursor:pointer}`; document.head.appendChild(s); }
  el.innerHTML = `<button type="button" class="nxc-btn">المنهج: ${label} ▾</button>`;
  el.querySelector('button').onclick = () => {
    const before = getSel().grade;
    const sh = document.createElement('div'); sh.className = 'nxc-sheet';
    sh.innerHTML = `<div class="nxc-card"><h3>اختار صفك</h3><div class="nxc-p"></div><button type="button" class="nxc-ok">تم</button></div>`;
    document.body.appendChild(sh);
    mountPicker(sh.querySelector('.nxc-p'), {subjects:['english'], units:false});
    const close = () => { const g = getSel().grade; sh.remove(); if (g !== before) location.reload(); };
    sh.querySelector('.nxc-ok').onclick = close;
    sh.onclick = e => { if (e.target === sh) close(); };
  };
}
