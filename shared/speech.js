// Nexora Learn — turns a written Arabic question into the sentence the voice should say:
// math symbols become words (س → سين، ² → تربيع، ١/٤ → ربع، = ؟ → يساوي كم؟), chemistry formulas and units are spelled out.
// Text with nothing to change comes back exactly as it was, so its recording stays the same.
const FRAC = {'١/٢':'نصف', '١/٣':'ثلث', '١/٤':'ربع', '١/٥':'خمس', '١/٦':'سدس', '٢/٣':'ثلثين', '٣/٤':'ثلاثة أرباع'};
const CHEM = [['H₂O', 'إتش تو أو'], ['CO₂', 'سي أو تو'], ['NaCl', 'كلوريد الصوديوم'], ['Na⁺', 'أيون الصوديوم'], ['pH', 'بي إتش'], ['DNA', 'دي إن إيه'],
  ['م/ث²', 'متر لكل ثانية تربيع'], ['كم/ث', 'كيلومتر لكل ثانية'], ['م/ث', 'متر لكل ثانية'], ['كجم·م/ث', 'كيلوجرام متر لكل ثانية']];
const MATHY = /[=×÷√²³°٪<>]|[٠-٩]\/[٠-٩]|(^|[\s(٠-٩])[سص]($|[\s)²+−=،؟:])|د\(/;

export function speakAr(t){
  if (!t) return t;
  let s = String(t);
  const had = s;
  for (const [a, b] of CHEM) s = s.split(a).join(b);
  if (MATHY.test(s)){
    const pairs = /\)\s*\(/.test(s);
    s = s.replace(/^حل:\s*/, 'حل المعادلة: ').replace(/≈/g, ' تقريبًا ')
      .replace(/\(\s*[−-]\s*([٠-٩]+)\s*\)/g, 'سالب $1')
      .replace(/([٠-٩]+)\s+([٠-٩]+\/[٠-٩]+)/g, (m, a, fr) => `${a} و${FRAC[fr] || fr}`)
      .replace(/د\(([^)]+)\)/g, (_, x) => `دال ${x}`)
      .replace(/([٠-٩]+)\/([٠-٩]+)/g, (m, a, b) => FRAC[m] || `${a} على ${b}`)
      .replace(/√س/g, 'الجذر التربيعي لسين').replace(/√\s*([٠-٩]+)/g, 'الجذر التربيعي لـ $1')
      .replace(/([٠-٩])\s*([سص])/g, '$1 $2')
      .replace(/(^|[^ء-ي])س(?=$|[^ء-ي])/g, '$1سين').replace(/(^|[^ء-ي])ص(?=$|[^ء-ي])/g, '$1صاد')
      .replace(/²/g, ' تربيع').replace(/³/g, ' تكعيب')
      .replace(/\)\s*\(/g, '، ضرب قوس ').replace(/\(/g, pairs ? 'قوس ' : '، ').replace(/\)/g, pairs ? '' : '')
      .replace(/=\s*؟/g, ' يساوي كم؟').replace(/=/g, ' يساوي ')
      .replace(/\+/g, ' زائد ').replace(/[−-](?=\s|[٠-٩])/g, ' ناقص ').replace(/×/g, ' ضرب ').replace(/÷/g, ' تقسيم ')
      .replace(/°/g, ' درجة').replace(/٪/g, ' بالمية').replace(/>/g, ' أكبر من ').replace(/</g, ' أصغر من ');
  }
  s = s.replace(/لـ\s+الجذر/g, 'للجذر').replace(/\s+يساوي\s*:\s*$/, ' يساوي وش؟').replace(/\s+(ضرب|تقسيم)\s*:\s*$/, ' $1 وش؟');
  if (s === had) return t;
  return s.replace(/\s+/g, ' ').replace(/\s+([،؟:.])/g, '$1').trim();
}

// ---------- what the human voice is sent: numbers as words, units spelled out, single words held still ----------
const ONES = ['صفر','واحد','اثنين','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
const TENS = ['','','عشرين','ثلاثين','أربعين','خمسين','ستين','سبعين','ثمانين','تسعين'];
const HUND = ['','مية','ميتين','ثلاثمية','أربعمية','خمسمية','ستمية','سبعمية','ثمانمية','تسعمية'];
function under1000(n){
  const h = Math.floor(n / 100), r = n % 100, out = [];
  if (h) out.push(HUND[h]);
  if (r){ if (r < 20) out.push(ONES[r]); else { const o = r % 10, t = Math.floor(r / 10); out.push(o ? `${ONES[o]} و${TENS[t]}` : TENS[t]); } }
  return out.join(' و');
}
export function numWords(n){
  n = Math.floor(n);
  if (n === 0) return 'صفر';
  if (n >= 1e6) return String(n);
  const k = Math.floor(n / 1000), r = n % 1000, out = [];
  if (k) out.push(k === 1 ? 'ألف' : k === 2 ? 'ألفين' : k <= 10 ? `${under1000(k)} آلاف` : `${under1000(k)} ألف`);
  if (r) out.push(under1000(r));
  return out.join(' و');
}
const toLatin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const numText = s => {   // "١٢" → اثنا عشر ، "٢٫٥" → اثنين فاصلة خمسة
  const [a, b] = toLatin(s).split(/[٫.]/);
  const head = numWords(+a.replace(/[,،]/g, ''));
  return b ? `${head} فاصلة ${b.length <= 2 && b[0] !== '0' ? numWords(+b) : [...b].map(d => ONES[+d]).join(' ')}` : head;
};
const UNITS = [['كجم','كيلوجرام'],['كغ','كيلوجرام'],['جم','جرام'],['ملم','مليمتر'],['مم','مليمتر'],['سم','سنتيمتر'],['كم','كيلومتر'],['مل','مليلتر'],['م','متر'],['ل','لتر'],['ث','ثانية'],['د','دقيقة'],['س','ساعة'],['ن','نيوتن'],['ج','جول'],['واط','واط']];
const UNIT_RE = new RegExp(`([٠-٩]+(?:[٫.][٠-٩]+)?)\\s*(${UNITS.map(u => u[0]).join('|')})(?=$|[\\s،؟:.)²³])`, 'g');
const UNIT_MAP = Object.fromEntries(UNITS);
const NOTE = /[ً-ْ]/;
export function arVoice(t){
  let s = String(t);
  s = s.replace(UNIT_RE, (m, n, u) => `${n} ${UNIT_MAP[u]}`)
    .replace(/([٠-٩]+)\s*[-–]\s*([٠-٩]+)/g, 'من $1 إلى $2')
    .replace(/([٠-٩]+)\s*%/g, '$1 بالمية')
    .replace(/[٠-٩]+(?:[٫.][٠-٩]+)?/g, numText)
    .replace(/[«»"]/g, '').replace(/[()]/g, '، ').replace(/\s*\/\s*/g, ' أو ').replace(/؛/g, '،');
  s = s.replace(/\s+/g, ' ').replace(/\s+([،؟:.])/g, '$1').replace(/،\s*([:؟.])/g, '$1').replace(/^،\s*/, '').trim();
  // a lone word: put a sukun on its last letter so the voice does not add an ending (سوق → سوقْ, not سوقًا)
  const words = s.split(' ');
  if (words.length === 1 && !/[؟:.!،]$/.test(s)){
    const last = words[words.length - 1];
    if (/[ء-ي]$/.test(last) && !/[اويى]$/.test(last) && !NOTE.test(last.slice(-1))){
      s = s.replace(new RegExp(last + '([؟:.!،]*)$'), last + 'ْ$1');
    }
  }
  return s;
}
