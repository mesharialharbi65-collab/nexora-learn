// درس ومرح — the ONE definition of «جاهز للاختبار» (see MASTERY.md).
// Source of truth: the database function public.mastery_rule(), which private.lesson_state() also reads.
// This file mirrors it for offline/guest play and refreshes the numbers from the server when online,
// so lesson lanterns, village skills, لوحة ولي الأمر and the server can never disagree.
export const RULE = { min_answers: 20, min_accuracy: 0.85, min_sessions: 2, review_after_days: 30, struggle_answers: 10, struggle_accuracy: 0.6, version: 1 };
const URL = 'https://xhhxjmuipdtxytikyzab.supabase.co/rest/v1/rpc/mastery_rule';
const KEY = 'sb_publishable_pYsNehU4c9dmaEg5zu05hQ_s2czwQeN';   // public browser key; mastery_rule() is read-only and open to anon
export async function syncRule() {
  try {
    const r = await fetch(URL, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: '{}' });
    if (r.ok) { const m = await r.json(); if (m && m.min_answers) Object.assign(RULE, m); }
  } catch (e) { /* offline: the mirrored numbers above are used */ }
  return RULE;
}
// same branches, same order as private.lesson_state()
// a = answers, c = right on first try, n = separate sittings, last = time of last answer (ms)
export function state({ a = 0, c = 0, n = 0, last = 0 }) {
  if (!a) return 'not_started';
  if (last && Date.now() - last > RULE.review_after_days * 864e5) return 'review';
  if (a >= RULE.min_answers && c / a >= RULE.min_accuracy && n >= RULE.min_sessions) return 'mastered';
  if (a >= RULE.struggle_answers && c / a < RULE.struggle_accuracy) return 'review';
  return 'practising';
}
export const need = ({ a = 0, n = 0 }) => ({ answers: Math.max(0, RULE.min_answers - a), sessions: Math.max(0, RULE.min_sessions - n) });
export const LABEL = { not_started: 'ما بدأ', practising: 'قاعد يتعلّم', review: 'يحتاج مراجعة', mastered: 'جاهز للاختبار' };
export const lantern = s => s === 'mastered' ? 'ready' : s === 'not_started' ? 'off' : 'lit';
export const ruleText = () => {
  const ar = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  return `«جاهز للاختبار» = ${ar(RULE.min_answers)} جواب أو أكثر، بدقة ${ar(Math.round(RULE.min_accuracy * 100))}٪ أو أكثر من أول محاولة، على ${ar(RULE.min_sessions)} جلسات منفصلة على الأقل. نفس القاعدة في كل درس وكل لعبة وفي هالتقرير. إذا غاب عنه ${ar(RULE.review_after_days)} يوم يرجع «يحتاج مراجعة».`;
};
