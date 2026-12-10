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
