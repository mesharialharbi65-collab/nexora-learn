// word classes for the sentence machine (colour = class, like DragonBox's coloured pieces)
const Q = 'what where when who how why which';
const PR = 'i you he she it we they this that these those my your his her our their him them me us its';
const AUX = "am is are was were be do does did don't doesn't didn't can can't would should shouldn't must mustn't will isn't aren't i'm it's he's she's they're we're you're what's that's let's";
const VB = 'have has had go goes went going live lives lived meet touch play plays playing played read reading write writing eat eating ate drink drinks drinking call calling watch watching swim like likes liked want wants need give visit visited decorate celebrate wear cook cooks design designs work works repairs repair drive drives get gets got turn look invite stayed stay made make makes had help come sounds born fell know knows travel ride dive sail climb hike buy wake designs talk speak see send study run swimming sleep giving put wake brush wears wearing visit travel traveled camp learn perform protect recycle save throw plant scored invented cheering study graduate enjoy enjoyed arrived stayed went saw ate bought found gave cost pay try clap touch count open sit stand ride draw sing climb predict decided rains come celebrate tried seen been eaten finished arrived run ran drink use works fly see started running fell doing cooking playing reading watching writing';
const DET = 'a an the some any';
const PREP = 'in on at to from under behind of for with next between near across far up down';
const sets = {q:Q, pr:PR, aux:AUX, vb:VB, det:DET, prep:PREP};
const M = {}; for (const [k,v] of Object.entries(sets)) v.split(' ').forEach(w => M[w] = k);
export const CLASSES = {
  q:   {c:'#ec4899', ar:'سؤال'},
  pr:  {c:'#3b82f6', ar:'ضمير'},
  aux: {c:'#8b5cf6', ar:'فعل مساعد'},
  vb:  {c:'#ef4444', ar:'فعل'},
  det: {c:'#eab308', ar:'أداة'},
  prep:{c:'#f97316', ar:'حرف جر'},
  n:   {c:'#10b981', ar:'اسم / صفة'}
};
const key = w => w.toLowerCase().replace(/’/g,"'").replace(/[,!?]/g,'').replace(/\.$/,'');
export const wclass = w => /^\d|a\.m|p\.m/i.test(w) ? 'n' : (M[key(w)] || 'n');
// classes for a whole sentence (context: a/an/the + word = noun, final "do" = main verb)
export function classify(tokens){
  return tokens.map((t,i) => {
    let c = wclass(t);
    const prev = i ? key(tokens[i-1]) : '';
    if (/^(a|an|the|my|your|his|her|our|their)$/.test(prev) && c === 'vb') c = 'n';
    if (key(t) === 'do' && i === tokens.length - 1) c = 'vb';
    if (key(t) === 'do' && /^(to|didn't|don't|doesn't|can|can't)$/.test(prev)) c = 'vb';
    return c;
  });
}
