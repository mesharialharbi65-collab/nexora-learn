// درس ومرح — guest → parent account: the banner + the cloud sync loop for ديرتي.
// Banner copy follows what actually happens:
//   guest with progress     → «ديرتك محفوظة على هذا الجهاز بس…» (+ parent account link)
//   signed-in, not saved yet → «احفظ ديرتك أونلاين في حساب ريم؟» (both copies exist → choose which to keep)
//   saved                   → «✓ ديرتك محفوظة أونلاين في حساب ريم…» then hides; a quiet cloud badge stays in the parent view
import * as Cloud from './cloud.js?v=1';
const AR = '٠١٢٣٤٥٦٧٨٩', ar = v => String(v).replace(/\d/g, d => AR[d]);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function signedInKid() {
  try {
    const kid = JSON.parse(localStorage.getItem('dm_kid') || 'null');
    const tok = Object.keys(localStorage).find(k => /^sb-.*-auth-token$/.test(k));
    return kid && tok && localStorage.getItem(tok) ? kid : null;
  } catch (e) { return null; }
}
const hasProgress = S => S.stars >= 3 || S.tier >= 2 || S.coins > 40 || (S.quest && S.quest.answers >= 3);
const summary = s => `مستوى ${ar(s.tier || 1)}، ${ar(s.stars || 0)} نجمة`;

export function createSync({ getS, replaceS, save, toast, onChange }) {
  const B = document.getElementById('banner');
  let timer = 0, busy = false;
  const S = () => getS();
  const show = html => { B.innerHTML = html; B.hidden = false; onChange && onChange(); };
  const hide = () => { if (B.hidden) return; B.hidden = true; B.innerHTML = ''; onChange && onChange(); };
  const linked = kid => kid && S().owner === kid.id && S().sync && S().sync.on;

  // ---- push this device's village to the cloud (debounced) ----
  async function push() {
    const kid = signedInKid(); if (!linked(kid) || busy) return;
    busy = true;
    try {
      const st = S(), r = await Cloud.save(kid.id, Cloud.pack(st), st.sync.rev);
      if (r.ok) { st.sync.rev = r.rev; st.sync.at = Date.now(); st.sync.dirty = false; st.sync.err = 0; save(true); }
      else if (r.conflict) await resolve(kid, r);
    } catch (e) { const st = S(); st.sync.err = (st.sync.err || 0) + 1; st.sync.dirty = true; save(true); }
    finally { busy = false; }
  }
  async function resolve(kid, cloud) {
    const st = S();
    if (Cloud.pickWinner(st, cloud.state) === 'cloud') {
      replaceS({ ...cloud.state, owner: kid.id, ownerName: kid.nickname, sync: { on: true, rev: cloud.rev, at: Date.now(), dirty: false } });
      toast(`تحدّثت ديرتك من ${cloud.device || 'جهاز ثاني'}`);
    } else {
      const r = await Cloud.save(kid.id, Cloud.pack(st), cloud.rev);
      if (r.ok) { st.sync.rev = r.rev; st.sync.at = Date.now(); st.sync.dirty = false; save(true); }
    }
  }
  const schedule = () => { clearTimeout(timer); timer = setTimeout(push, 4000); };

  // ---- on start / when the tab comes back: pull newer cloud progress ----
  async function pull() {
    const kid = signedInKid(); if (!linked(kid)) return;
    try {
      const c = await Cloud.load(kid.id);
      if (c.state && c.rev > (S().sync.rev || 0)) await resolve(kid, c);
      else if (S().sync.dirty) push();
    } catch (e) { /* offline: keep playing locally, retry later */ }
  }

  // ---- the banner ----
  async function render() {
    const kid = signedInKid(), st = S(), now = Date.now();
    if (st.snooze > now) return hide();
    if (kid && linked(kid)) return hide();
    if (kid && !hasProgress(st)) {
      // a fresh device: if the account already has a village, bring it here (nothing to lose on this device)
      try { const c = await Cloud.load(kid.id); if (c.state) { replaceS({ ...c.state, owner: kid.id, ownerName: kid.nickname || '', sync: { on: true, rev: c.rev, at: Date.now(), dirty: false }, toastOnce: `جبنا ديرتك من حساب ${kid.nickname || 'طفلك'}` }); return; } } catch (e) {}
      return hide();
    }
    if (kid && hasProgress(st)) {
      show(`<span class="bt">احفظ ديرتك أونلاين في حساب <b>${esc(kid.nickname || 'طفلك')}</b>، وكمّلها من أي جهاز؟</span>
        <button class="btn ok" id="bnGo">احفظها أونلاين</button><button class="btn" id="bnLater">مو الحين</button>`);
      B.querySelector('#bnGo').onclick = () => link(kid);
    } else if (!kid && hasProgress(st)) {
      show(`<span class="bt">ديرتك محفوظة على هذا الجهاز بس. خلّ ولي أمرك يسوي حساب عشان تنحفظ أونلاين وتكمّلها من أي جهاز.</span>
        <a class="btn ok" href="/play/account/?next=${encodeURIComponent('/play/slice/')}">حساب ولي الأمر</a><button class="btn" id="bnLater">لاحقًا</button>`);
    } else return hide();
    const later = B.querySelector('#bnLater'); if (later) later.onclick = () => { st.snooze = now + 3 * 864e5; save(); hide(); };
  }
  async function link(kid) {
    show(`<span class="bt">نحفظ ديرتك أونلاين…</span>`);
    try {
      const c = await Cloud.load(kid.id), st = S();
      const finish = (rev) => { const s2 = S(); s2.owner = kid.id; s2.ownerName = kid.nickname || ''; s2.sync = { on: true, rev, at: Date.now(), dirty: false }; save(true);
        show(`<span class="bt">✓ ديرتك محفوظة أونلاين في حساب <b>${esc(kid.nickname || 'طفلك')}</b> — تقدر تكمّلها من أي جهاز.</span>`); setTimeout(hide, 4000); };
      if (!c.state) { const r = await Cloud.save(kid.id, Cloud.pack({ ...st, owner: kid.id }), 0); return finish(r.rev); }
      // the account already has a village (another device): let the family choose which one to keep
      show(`<span class="bt">حساب <b>${esc(kid.nickname || 'طفلك')}</b> فيه ديرة ثانية (${summary(c.state)}). هذا الجهاز: ${summary(st)}. أي وحدة نكمّل؟</span>
        <button class="btn ok" id="bnCloud">ديرة الحساب</button><button class="btn" id="bnHere">ديرة هذا الجهاز</button>`);
      B.querySelector('#bnCloud').onclick = () => { replaceS({ ...c.state, owner: kid.id, ownerName: kid.nickname || '', sync: { on: true, rev: c.rev, at: Date.now(), dirty: false } }); };
      B.querySelector('#bnHere').onclick = async () => { const r = await Cloud.save(kid.id, Cloud.pack({ ...S(), owner: kid.id }), c.rev); if (r.ok) finish(r.rev); else render(); };
    } catch (e) {
      show(`<span class="bt">ما قدرنا نحفظ أونلاين الحين — ديرتك باقية على هذا الجهاز. جرّب بعد شوي.</span><button class="btn" id="bnLater">تمام</button>`);
      B.querySelector('#bnLater').onclick = hide;
    }
  }
  return { schedule, push, pull, render, status: () => { const st = S(), kid = signedInKid(); return linked(kid) ? { on: true, at: st.sync.at, dirty: st.sync.dirty, name: st.ownerName } : { on: false }; } };
}
