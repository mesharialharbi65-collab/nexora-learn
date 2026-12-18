// درس ومرح — guest → parent account merge banner (the visible end of the Sync hook).
// Who is signed in is read the same way the rest of the site does it: localStorage dm_kid + the Supabase auth token.
// «ادمج» binds this device's village to the kid (S.owner) and calls Sync.push — the server upload is phase 2,
// so the banner says «ربطنا» (linked on this device) and never claims a cloud backup that doesn't exist yet.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function signedInKid() {
  try {
    const kid = JSON.parse(localStorage.getItem('dm_kid') || 'null');
    const tok = Object.keys(localStorage).find(k => /^sb-.*-auth-token$/.test(k));
    return kid && tok && localStorage.getItem(tok) ? kid : null;
  } catch (e) { return null; }
}
const hasProgress = S => S.stars >= 3 || S.tier >= 2 || S.coins > 40 || (S.quest && S.quest.answers >= 3);

export function renderBanner({ S, save, Sync, onChange }) {
  const B = document.getElementById('banner'), kid = signedInKid(), now = Date.now();
  const hide = () => { B.hidden = true; B.innerHTML = ''; onChange && onChange(); };
  let html = '';
  if (kid && S.owner !== kid.id && hasProgress(S) && !(S.snooze > now)) {
    html = `<span class="bt">لقينا ديرة محفوظة على هذا الجهاز. نربطها بحساب <b>${esc(kid.nickname || 'طفلك')}</b>؟</span>
      <button class="btn ok" id="bnGo">اربطها</button><button class="btn" id="bnLater">مو الحين</button>`;
  } else if (!kid && hasProgress(S) && !(S.snooze > now)) {
    html = `<span class="bt">ديرتك محفوظة على هذا الجهاز بس. خلّ ولي أمرك يسوي حساب عشان ما تضيع.</span>
      <a class="btn ok" id="bnAcc" href="/play/account/?next=${encodeURIComponent('/play/slice/')}">حساب ولي الأمر</a><button class="btn" id="bnLater">لاحقًا</button>`;
  }
  if (!html) return hide();
  B.innerHTML = html; B.hidden = false; onChange && onChange();
  const later = B.querySelector('#bnLater'); if (later) later.onclick = () => { S.snooze = now + 3 * 864e5; save(); hide(); };
  const go = B.querySelector('#bnGo');
  if (go) go.onclick = () => {
    S.owner = kid.id; S.ownerName = kid.nickname || ''; S.mergedAt = now; save(); Sync.push(S);
    B.innerHTML = `<span class="bt">✓ ربطنا ديرة هذا الجهاز بحساب <b>${esc(S.ownerName || 'طفلك')}</b>.</span>`;
    setTimeout(hide, 3500);
  };
}
