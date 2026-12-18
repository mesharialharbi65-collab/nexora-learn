// درس ومرح — cloud backup of ديرتي for a signed-in child (Supabase RPCs village_load / village_save).
// Rules: only the child's own parent account can read or write it (checked in the database);
// every save names the revision it was based on, so two devices never silently overwrite each other.
// Conflict policy (kids rarely play two devices at once): the copy with more progress (xp, then stars) wins,
// the other device is told «تحدّثت ديرتك من جهاز ثاني».
const URL = 'https://xhhxjmuipdtxytikyzab.supabase.co';
const KEY = 'sb_publishable_pYsNehU4c9dmaEg5zu05hQ_s2czwQeN';   // public browser key; access is enforced by the database
let sbP = null;
async function sb() {
  if (!sbP) sbP = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm').then(({ createClient }) => createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true } }));
  return sbP;
}
export async function session() { try { const c = await sb(); const { data } = await c.auth.getSession(); return data.session; } catch (e) { return null; } }
const device = () => { const u = navigator.userAgent; return /iPad/.test(u) ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'جهاز'; };
const progress = s => (s && (s.xp || 0)) * 1000 + (s && (s.stars || 0));
// what goes to the cloud: the whole village minus device-only bits
export const pack = S => { const o = JSON.parse(JSON.stringify(S)); delete o.sync; delete o.snooze; return o; };

export async function load(kidId) {
  const c = await sb(); const { data, error } = await c.rpc('village_load', { p_student: kidId });
  if (error) throw error; return data;   // {state|null, rev, updated_at, device}
}
export async function save(kidId, state, baseRev) {
  const c = await sb(); const { data, error } = await c.rpc('village_save', { p_student: kidId, p_state: state, p_base_rev: baseRev, p_device: device() });
  if (error) throw error; return data;   // {ok, rev} | {conflict, state, rev}
}
// decide between this device and the cloud copy
export const pickWinner = (local, cloud) => progress(cloud) > progress(local) ? 'cloud' : 'local';
export { progress };
