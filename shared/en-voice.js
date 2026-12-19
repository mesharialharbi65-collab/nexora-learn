// American English voice for the English course games.
// 1) a recorded clip in audio/en/<id>.mp3 if the manifest lists it (studio-quality, same voice everywhere)
// 2) otherwise the clearest American voice the device has (Edge "Aria/Jenny Natural", Chrome "Google US English", iPhone "Samantha")
// Every call says exactly the text it is given — an option says itself, never the answer.
import * as A from './nx-audio.js?v=26';
import { clipId } from './sg1.js?v=21';
import { clipUrl } from './voice.js?v=26';

let manifest = new Set(), base = '../audio/en';
const buffers = new Map();
let live = null, token = 0;

export async function initEnglish(dir){
  if (dir) base = dir;
  try{ const r = await fetch(`${base}/manifest.json`, {cache:'no-cache'}); if (r.ok) manifest = new Set(await r.json()); }catch(e){}
}
export const hasRecording = t => manifest.has(clipId(t));

let voice = null;
function score(v){
  const n = v.name, l = v.lang.replace('_','-');
  let s = 0;
  if (/^en-US$/i.test(l)) s += 100; else if (/^en-/i.test(l)) s -= 50;
  if (/natural|neural|online/i.test(n)) s += 40;
  if (/aria|jenny|ava|emma|michelle/i.test(n)) s += 25;
  if (/google us english/i.test(n)) s += 30;
  if (/samantha|allison|ava|nicky/i.test(n)) s += 20;
  if (/compact|novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|jester|organ|superstar|wobble/i.test(n)) s -= 200;
  return s;
}
function pick(){
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  voice = vs.sort((a,b) => score(b) - score(a))[0] || null;
}
if ('speechSynthesis' in window){ pick(); speechSynthesis.addEventListener?.('voiceschanged', pick); }

async function buffer(id){
  if (buffers.has(id)) return buffers.get(id);
  const p = fetch(`${base}/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => A.audio().decodeAudioData(b));
  buffers.set(id, p); return p;
}
const vbuffer = url => { if (!buffers.has(url)) buffers.set(url, fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => A.audio().decodeAudioData(b))); return buffers.get(url); };
export function preload(texts){ texts.forEach(t => { const id = clipId(t); if (manifest.has(id)) buffer(id).catch(()=>{}); }); }

export function stop(){
  token++;
  if (live){ try{ live.stop(); }catch(e){} live = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

// say(text, {slow, onEnd})
export async function say(text, o = {}){
  if (!text) return;
  A.unlock(); A.stopVoice(); stop(); const my = token;
  const end = () => { if (my === token){ A.duck(false); o.onEnd && o.onEnd(); } };
  if (A.isMuted()){ setTimeout(end, 300); return; }
  A.duck(true);
  const id = clipId(text);
  const vurl = manifest.has(id) ? null : await clipUrl(text).catch(() => null);
  if (my !== token) return;
  if (manifest.has(id) || vurl){
    try{
      const b = vurl ? await vbuffer(vurl) : await buffer(id); if (my !== token) return;
      const ctx = A.audio(), s = ctx.createBufferSource(); s.buffer = b;
      if (o.slow) s.playbackRate.value = 0.78;
      s.connect(A.voiceOut()); s.start(); live = s; s.onended = end; return;
    }catch(e){}
  }
  // only the recorded American teacher: no computer voice (a line without a recording stays silent)
  if (!window.dmAllowDeviceVoice){ setTimeout(end, 250); return; }
  if (!('speechSynthesis' in window)){ end(); return; }
  if (!voice) pick();
  const u = new SpeechSynthesisUtterance(text.replace(/’/g, "'"));
  u.lang = 'en-US'; if (voice) u.voice = voice;
  u.rate = o.slow ? 0.6 : 0.88; u.pitch = 1;
  u.onend = end; u.onerror = end;
  speechSynthesis.speak(u);
  setTimeout(() => { if (my === token && !speechSynthesis.speaking) end(); }, 6000);
}
export const voiceName = () => voice ? voice.name : '';