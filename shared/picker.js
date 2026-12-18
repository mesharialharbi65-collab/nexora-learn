// درس ومرح — اختيار المنهج داخل كل لعبة: المرحلة ← الصف ← المادة ← الدرس
import { STAGES, SUBJECTS, SEMS, getSel, setSel, unitList, gradeName, gradeShort, enCourseName, gradeSubjects } from './curriculum.js?v=21';

const CSS = `
.nxp{display:flex;flex-direction:column;gap:10px;text-align:right;font-family:inherit;color:inherit}
.nxp-h{font-weight:800;font-size:15px;opacity:.75;margin-bottom:-4px}
.nxp-row{display:flex;flex-wrap:wrap;gap:6px}
.nxp button{min-height:44px;font:inherit;font-weight:800;font-size:15px;border:2.5px solid #4A2A12;border-radius:14px;background:#fff;color:#4A2A12;padding:6px 12px;cursor:pointer;box-shadow:0 3px 0 #4A2A12;line-height:1.2}
.nxp button.on{background:#FFC93C}
.nxp button:active{transform:translateY(2px);box-shadow:0 1px 0 #4A2A12}
.nxp .nxp-stage button{flex:1}
.nxp .nxp-grade button{min-width:42px;padding:6px 0;flex:1}
.nxp .nxp-subj button{flex:1 1 40%}
.nxp .nxp-sem button{flex:1;font-size:14px;padding:6px 4px}
.nxp select{font:inherit;font-weight:700;font-size:15px;width:100%;border:2.5px solid #4A2A12;border-radius:14px;padding:8px 10px;background:#fff;color:#4A2A12}
.nxp-now{font-size:13px;font-weight:700;opacity:.7}
.nxs{display:flex;align-items:center;gap:10px;text-align:right;border:2.5px solid #4A2A12;border-radius:18px;background:#fff;color:#4A2A12;padding:10px 12px;box-shadow:0 3px 0 #4A2A12}
.nxs .i{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:20px;background:#FFF3C4}
.nxs b{display:block;font-size:16px;line-height:1.3}
.nxs small{display:block;font-size:13px;font-weight:700;opacity:.7}
.nxs button{margin-inline-start:auto;flex:none;min-height:44px;min-width:56px;font:inherit;font-weight:800;font-size:14px;border:2px solid #4A2A12;border-radius:12px;background:#FFC93C;color:#4A2A12;padding:5px 12px;cursor:pointer}
.nxp-body[hidden]{display:none}
`;

// opts: {subjects:['math',...], units:true|false, onChange(sel)}
export function mountPicker(el, opts = {}){
  if (!document.getElementById('nxp-css')){ const s = document.createElement('style'); s.id = 'nxp-css'; s.textContent = CSS; document.head.appendChild(s); }
  const wanted = opts.subjects || Object.keys(SUBJECTS);
  const sel = getSel();
  const origSubject = sel.subject;                       // لعبة لمادة وحدة (مثل الإنجليزي) ما تغيّر اختيار الطالب العام
  const forced = !!opts.subjects && !opts.subjects.includes(origSubject);
  const save = () => setSel(forced ? { ...sel, subject: origSubject, unit: -1 } : sel);
  const allowedFor = g => wanted.filter(k => gradeSubjects(g).includes(k));
  if (!allowedFor(sel.grade).length) sel.grade = 'p1';
  if (!allowedFor(sel.grade).includes(sel.subject)){ sel.subject = allowedFor(sel.grade)[0]; sel.unit = -1; }
  const showUnits = opts.units !== false;
  // ملخّص مختصر (الطالب اختار صفه قبل) + زر «تغيير» يفتح الاختيار الكامل
  const collapsed = opts.collapsed !== false && (() => { try { return !!localStorage.getItem('nx_sel'); } catch(e){ return false; } })();
  const host = el; host.innerHTML = '<div class="nxs-w"></div><div class="nxp-body"></div>';
  const sumEl = host.querySelector('.nxs-w'); el = host.querySelector('.nxp-body');
  let open = !collapsed;
  const summary = () => {
    if (!collapsed){ sumEl.innerHTML = ''; return; }
    let ut = 'كل الدروس'; try { if (sel.unit >= 0) ut = (unitList(sel.grade, sel.subject)[sel.unit] || {}).t || ut; } catch(e){}
    sumEl.innerHTML = `<div class="nxs"><span class="i">${sel.subject === 'english' ? '🔤' : '🔢'}</span><span><b>${gradeName(sel.grade)} · ${SUBJECTS[sel.subject].name}</b><small>${ut}</small></span><button type="button">${open ? 'تم ✓' : 'تغيير'}</button></div>`;
    sumEl.querySelector('button').onclick = () => { open = !open; el.hidden = !open; summary(); };
    el.hidden = !open;
  };
  const render = () => { summary(); renderBody(); };
  const renderBody = () => {
    const stage = STAGES.find(s => s.id === sel.grade[0]);
    const allowed = allowedFor(sel.grade);
    const units = showUnits ? unitList(sel.grade, sel.subject).map((u, i) => ({...u, i})) : [];
    const shown = sel.sem ? units.filter(u => u.sem === sel.sem) : units;
    const group = (sem, list) => list.length ? `<optgroup label="${SEMS[sem]}">${list.map(u => `<option value="${u.i}" ${u.i === sel.unit ? 'selected' : ''}>${u.t}</option>`).join('')}</optgroup>` : '';
    el.innerHTML = `<div class="nxp">
      <div class="nxp-h">المرحلة</div>
      <div class="nxp-row nxp-stage">${STAGES.map(s => `<button type="button" data-st="${s.id}" class="${s.id === stage.id ? 'on' : ''}">${s.name}</button>`).join('')}</div>
      ${stage.grades.length > 1 ? `<div class="nxp-h">الصف</div>
      <div class="nxp-row nxp-grade">${stage.grades.map(g => `<button type="button" data-g="${g}" class="${g === sel.grade ? 'on' : ''}" aria-label="${gradeName(g)}">${gradeShort(g)}</button>`).join('')}</div>` : ''}
      ${allowed.length > 1 ? `<div class="nxp-h">المادة</div><div class="nxp-row nxp-subj">${allowed.map(k => `<button type="button" data-s="${k}" class="${k === sel.subject ? 'on' : ''}">${SUBJECTS[k].name}</button>`).join('')}</div>` : ''}
      ${(showUnits || opts.sems) && sel.grade !== 'k1' ? `<div class="nxp-h">الفصل الدراسي</div><div class="nxp-row nxp-sem">${[1, 2, 0].map(m => `<button type="button" data-sem="${m}" class="${m === sel.sem ? 'on' : ''}">${m ? SEMS[m].replace('الفصل الدراسي ', '') : 'الكل'}</button>`).join('')}</div>` : ''}
      ${showUnits ? `<div class="nxp-h">${sel.subject === 'english' ? 'الوحدة' : 'الفصل / الوحدة'}</div><select aria-label="الوحدة"><option value="-1">${sel.sem ? 'كل وحدات ' + SEMS[sel.sem] : 'كل وحدات الصف'}</option>${sel.sem ? group(sel.sem, shown) : group(1, units.filter(u => u.sem === 1)) + group(2, units.filter(u => u.sem === 2))}</select>` : ''}
      <div class="nxp-now">${sel.subject === 'english' ? 'منهج الإنجليزي: ' + enCourseName(sel.grade) : gradeName(sel.grade) + ' · ' + SUBJECTS[sel.subject].name}</div>
    </div>`;
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const st = STAGES.find(s => s.id === b.dataset.st); if (sel.grade[0] !== st.id){ sel.grade = st.grades[0]; sel.unit = -1; fixSubj(); } change(); });
    el.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { sel.grade = b.dataset.g; sel.unit = -1; fixSubj(); change(); });
    el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { sel.subject = b.dataset.s; sel.unit = -1; change(); });
    el.querySelectorAll('[data-sem]').forEach(b => b.onclick = () => { sel.sem = +b.dataset.sem; sel.unit = -1; change(); });
    const sl = el.querySelector('select'); if (sl) sl.onchange = () => { sel.unit = +sl.value; change(false); };
  };
  const fixSubj = () => { const a = allowedFor(sel.grade); if (!a.includes(sel.subject)) sel.subject = a[0]; if (sel.grade === 'k1') sel.sem = 0; };
  const change = (re = true) => { save(); if (re) render(); else summary(); opts.onChange && opts.onChange({...sel}); };
  render();
  save();
  return { get: () => ({...sel}) };
}

// a button "المنهج: …" that opens a sheet to change the grade; reloads the page when it changes
export function mountCourseButton(el, label){
  if (!document.getElementById('nxp-css2')){ const s = document.createElement('style'); s.id = 'nxp-css2'; s.textContent = `
.nxc-btn{min-height:44px;font:inherit;font-weight:800;font-size:15px;border:2.5px solid #4A2A12;border-radius:999px;background:#FFC93C;color:#4A2A12;padding:6px 14px;box-shadow:0 3px 0 #4A2A12;cursor:pointer}
.nxc-sheet{position:fixed;inset:0;z-index:99;background:rgba(74,42,18,.55);display:flex;align-items:flex-end;justify-content:center}
.nxc-card{background:#FFF8EC;color:#4A2A12;width:min(100%,480px);border-radius:26px 26px 0 0;border:3px solid #4A2A12;border-bottom:0;padding:18px 18px calc(env(safe-area-inset-bottom) + 18px);font-family:inherit;direction:rtl}
.nxc-card h3{margin:0 0 10px;font-size:20px}
.nxc-ok{margin-top:14px;width:100%;font:inherit;font-weight:800;font-size:20px;border:3px solid #4A2A12;border-radius:16px;background:#3DD68C;color:#4A2A12;padding:10px;box-shadow:0 4px 0 #4A2A12;cursor:pointer}`; document.head.appendChild(s); }
  el.innerHTML = `<button type="button" class="nxc-btn">${label} ▾</button>`;
  el.querySelector('button').onclick = () => {
    const key = () => { const s = getSel(); return [s.grade, s.subject, s.sem].join('|'); };
    const before = key();
    const sh = document.createElement('div'); sh.className = 'nxc-sheet';
    sh.innerHTML = `<div class="nxc-card"><h3>اختار صفك ومادتك</h3><div class="nxc-p"></div><button type="button" class="nxc-ok">تم</button></div>`;
    document.body.appendChild(sh);
    mountPicker(sh.querySelector('.nxc-p'), {units:false, sems:true, collapsed:false});
    const close = () => { sh.remove(); if (key() !== before) location.reload(); };
    sh.querySelector('.nxc-ok').onclick = close;
    sh.onclick = e => { if (e.target === sh) close(); };
  };
}