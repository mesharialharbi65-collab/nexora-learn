// درس ومرح — الدخول والتسجيل وتغيير كلمة المرور
export function wireAuth({ sb, $, show, boot, toast }){
if (!sb) return;
// ================= الدخول =================
let mode = 'in';
document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
  mode = b.dataset.tab; document.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
  $('nameRow').classList.toggle('hide', mode !== 'up');
  $('aTitle').textContent = mode === 'up' ? 'حساب ولي أمر جديد' : 'دخول ولي الأمر';
  $('aGo').textContent = mode === 'up' ? 'سوّ الحساب' : 'دخول';
  $('aPass').autocomplete = mode === 'up' ? 'new-password' : 'current-password';
  $('aErr').textContent = $('aOk').textContent = '';
});
const msg = e => { const m = (e && e.message) || '';
  if (/Invalid login/i.test(m)) return 'الإيميل أو كلمة المرور غلط';
  if (/Email not confirmed/i.test(m)) return 'لازم تأكد إيميلك أول من الرسالة اللي وصلتك';
  if (/already registered|already exists/i.test(m)) return 'هالإيميل مسجّل قبل، جرّب «دخول»';
  if (/Password should be|at least/i.test(m)) return 'كلمة المرور لازم ٨ أحرف على الأقل';
  if (/rate limit|too many/i.test(m)) return 'محاولات كثيرة، انتظر شوي وجرّب';
  if (/valid email|invalid.*email/i.test(m)) return 'اكتب إيميل صحيح';
  return 'صار خطأ: ' + m; };
$('aGo').onclick = async () => {
  $('aErr').textContent = $('aOk').textContent = ''; const email = $('aEmail').value.trim(), password = $('aPass').value;
  if (!email || !password){ $('aErr').textContent = 'اكتب الإيميل وكلمة المرور'; return; }
  $('aGo').disabled = true;
  try {
    if (mode === 'up'){
      if (password.length < 8){ $('aErr').textContent = 'كلمة المرور لازم ٨ أحرف على الأقل'; return; }
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: $('aName').value.trim() }, emailRedirectTo: location.origin + '/play/account/' } });
      if (error) throw error;
      if (!data.session){ $('aOk').textContent = '✅ انسوى الحساب! افتح رسالة التأكيد اللي وصلتك وبعدها ادخل.'; return; }
    } else { const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error; }
    $('aPass').value = ''; boot();
  } catch(e){ $('aErr').textContent = msg(e); } finally { $('aGo').disabled = false; }
};
$('aPass').addEventListener('keydown', e => { if (e.key === 'Enter') $('aGo').click(); });
$('forgot').onclick = async () => {
  const email = $('aEmail').value.trim(); if (!email){ $('aErr').textContent = 'اكتب إيميلك فوق أول'; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/play/account/' });
  if (error) $('aErr').textContent = msg(error); else $('aOk').textContent = '✅ إذا الإيميل مسجّل بتوصلك رسالة فيها رابط تغيير كلمة المرور.';
};
sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') show('recover'); });
$('rGo').onclick = async () => { const p = $('rPass').value; if (p.length < 8){ $('rErr').textContent = '٨ أحرف على الأقل'; return; } const { error } = await sb.auth.updateUser({ password: p }); if (error){ $('rErr').textContent = msg(error); return; } $('rPass').value = ''; boot(); };

$('chgPass').onclick = () => { $('pwErr').textContent = ''; $('pwNew').value = ''; $('pwModal').classList.add('open'); $('pwNew').focus(); };
$('pwCancel').onclick = () => $('pwModal').classList.remove('open');
$('pwSave').onclick = async () => { const p = $('pwNew').value; if (p.length < 8){ $('pwErr').textContent = '٨ أحرف على الأقل'; return; } const { error } = await sb.auth.updateUser({ password: p }); if (error){ $('pwErr').textContent = msg(error); return; } $('pwNew').value = ''; $('pwModal').classList.remove('open'); toast('✅ تغيّرت كلمة المرور'); };
}
