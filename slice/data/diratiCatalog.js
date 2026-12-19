// درس ومرح — ديرتي: كتالوج المدينة. الخامات والمنتجات والمباني (٣ مستويات) والوصفات وأهل الديرة وتسعير النقاط.
// نقاط الرياضيات ونقاط الإنجليزي من المحفظة المشتركة (/play/shared/wallet.js): تنجمع في الجزر وفي ديرتي، وتنصرف هنا.

// ---------- الخامات والمنتجات ----------
export const ITEMS = {
  // خامات
  wheat: { n: 'قمح', ic: '🌾', raw: 1 }, egg: { n: 'بيض', ic: '🥚', raw: 1 }, iron: { n: 'حديد', ic: '⛓️', raw: 1 }, wood: { n: 'خشب', ic: '🪵', raw: 1 },
  stone: { n: 'حجر', ic: '🪨', raw: 1 }, dates: { n: 'تمر', ic: '🌴', raw: 1 }, water: { n: 'ماء', ic: '💧', raw: 1 }, cotton: { n: 'قطن', ic: '☁️', raw: 1 },
  milk: { n: 'حليب', ic: '🥛', raw: 1 }, wool: { n: 'صوف', ic: '🧶', raw: 1 },
  // منتجات
  flour: { n: 'طحين', ic: '🥣' }, bread: { n: 'خبز', ic: '🍞' }, kleeja: { n: 'كليجا', ic: '🍪' }, lumber: { n: 'ألواح', ic: '📏' }, chair: { n: 'كرسي', ic: '🪑' },
  cloth: { n: 'قماش', ic: '🧵' }, garment: { n: 'ثوب', ic: '👘' }, cheese: { n: 'جبن', ic: '🧀' }, juice: { n: 'عصير', ic: '🧃' }, coffee: { n: 'قهوة', ic: '☕' },
  notebook: { n: 'دفتر', ic: '📓' }, book: { n: 'كتاب', ic: '📚' }
};
// سعر البيع في الدكان (عملات اللعبة فقط)
export const VALUE = { wheat: 3, egg: 5, iron: 4, wood: 4, stone: 3, dates: 4, water: 2, cotton: 4, milk: 5, wool: 5, flour: 10, bread: 16, kleeja: 22, lumber: 12, chair: 30,
  cloth: 14, garment: 34, cheese: 16, juice: 14, coffee: 18, notebook: 20, book: 46 };

// ---------- المباني ----------
// cat: farm (أرض كبيرة) · workshop (ورشة: رياضيات) · utility (خدمات عامة: رياضيات) · service (خدمات: إنجليزي) · decor (الساحة)
// subj: المادة الرئيسية لسعرها · lot: نوع الأرض · lvl: مستوى المدينة اللي يفتحها
export const BUILDINGS = {
  palm_grove: { n: 'مزرعة نخل', cat: 'farm', subj: 'math', lot: 'big', lvl: 1, desc: 'تطلع تمر لحالها — اجمعه كل شوي', passive: { out: { dates: 2 }, s: 20, cap: 8 } },
  pasture: { n: 'حظيرة الماعز والغنم', cat: 'farm', subj: 'math', lot: 'big', lvl: 2, desc: 'حليب وصوف من الماعز والغنم', passive: { out: { milk: 1, wool: 1 }, s: 24, cap: 6 } },
  cotton: { n: 'حقل قطن', cat: 'farm', subj: 'math', lot: 'big', lvl: 3, desc: 'قطن أبيض للنول', passive: { out: { cotton: 2 }, s: 20, cap: 8 } },
  mill: { n: 'الطاحونة', cat: 'workshop', subj: 'math', lot: 'mill', lvl: 1, desc: 'تطحن القمح وتصير طحين', recipes: [{ in: { wheat: 3 }, out: { flour: 2 }, s: 5 }] },
  bakery: { n: 'المخبز', cat: 'workshop', subj: 'math', lot: 'std', lvl: 1, desc: 'خبز حار وكليجا', smoke: 1, recipes: [{ in: { flour: 1, water: 1 }, out: { bread: 1 }, s: 6 }, { in: { flour: 1, dates: 2 }, out: { kleeja: 1 }, s: 8 }] },
  water_tower: { n: 'خزان الماء', cat: 'utility', subj: 'math', lot: 'std', lvl: 1, desc: 'ماء للمخبز والمقهى', passive: { out: { water: 2 }, s: 16, cap: 10 } },
  sawmill: { n: 'المنجرة', cat: 'workshop', subj: 'math', lot: 'std', lvl: 2, desc: 'ألواح وكراسي من الخشب', recipes: [{ in: { wood: 2 }, out: { lumber: 1 }, s: 5 }, { in: { lumber: 2 }, out: { chair: 1 }, s: 8 }] },
  loom: { n: 'النول', cat: 'workshop', subj: 'math', lot: 'std', lvl: 3, desc: 'قماش من القطن أو الصوف', recipes: [{ in: { cotton: 2 }, out: { cloth: 1 }, s: 6 }, { in: { wool: 2 }, out: { cloth: 1 }, s: 6 }] },
  dairy: { n: 'معمل الألبان', cat: 'workshop', subj: 'math', lot: 'std', lvl: 3, desc: 'جبن من الحليب', recipes: [{ in: { milk: 2 }, out: { cheese: 1 }, s: 6 }] },
  roastery: { n: 'محمصة القهوة', cat: 'workshop', subj: 'math', lot: 'std', lvl: 4, desc: 'قهوة عربية بالدلة', smoke: 1, recipes: [{ in: { dates: 2, water: 1 }, out: { coffee: 1 }, s: 7 }] },
  cafe: { n: 'المقهى', cat: 'service', subj: 'english', lot: 'std', lvl: 1, desc: 'Juice & coffee — عصير للزوار', recipes: [{ in: { dates: 1, milk: 1 }, out: { juice: 1 }, s: 5 }, { in: { dates: 2, water: 1 }, out: { juice: 1 }, s: 6 }] },
  library: { n: 'المكتبة', cat: 'service', subj: 'english', lot: 'std', lvl: 2, desc: 'Notebooks & books — دفاتر وكتب', recipes: [{ in: { lumber: 1, cloth: 1 }, out: { notebook: 2 }, s: 7 }, { in: { notebook: 2 }, out: { book: 1 }, s: 8 }] },
  grocery: { n: 'الدكان', cat: 'service', subj: 'english', lot: 'std', lvl: 2, desc: 'Shop — بيع اللي زايد عندك بعملات', shop: 1 },
  tailor: { n: 'الخيّاط', cat: 'service', subj: 'english', lot: 'std', lvl: 3, desc: 'Tailor — ثياب من القماش', recipes: [{ in: { cloth: 2 }, out: { garment: 1 }, s: 8 }] },
  bus_stop: { n: 'موقف الباص', cat: 'service', subj: 'english', lot: 'std', lvl: 3, desc: 'Bus stop — زوار أكثر: طلب زيادة', perk: 'slot' },
  clinic: { n: 'المستوصف', cat: 'service', subj: 'english', lot: 'std', lvl: 4, desc: 'Clinic — خبرة أكثر من كل طلب', perk: 'xp' },
  square: { n: 'ساحة الديرة', cat: 'decor', subj: 'blend', lot: 'square', lvl: 1, desc: 'نافورة وفوانيس — نجمة كل يوم', perk: 'star' }
};
export const TIER_NAMES = ['', 'صغير', 'متوسط', 'كبير'];
// كل مستوى: أسرع بربع، ومن المستوى ٣ يطلع منتج زيادة
export const tierSpeed = t => [1, 1, 0.75, 0.55][t] || 1;
export const tierBonus = t => t >= 3 ? 1 : 0;

// ---------- مستوى المدينة (من الخبرة xp) ----------
export const LEVEL_XP = [0, 30, 80, 150, 250, 380, 540, 740, 980, 1260];
export const cityLevel = xp => { let l = 1; for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) l = i + 1; return l; };

// ---------- التسعير: نقاط تتصاعد مع مستوى المدينة ومستوى المبنى وعدد المباني من نفس النوع ----------
export const Q_BASE = [1, 1, 2, 3, 4, 5, 6, 8, 10, 12];
export const TIER_MULT = [1, 1.6, 2.4];
// kind: 'build' | 'upgrade' | 'expand'; subj: 'math' | 'english' | 'blend'
export function price({ level, tier = 1, count = 0, subj, kind = 'build', streak = 0 }) {
  const L = Math.max(1, Math.min(10, level));
  let Q = Q_BASE[L - 1] * TIER_MULT[Math.max(0, Math.min(2, tier - 1))] * (1 + 0.2 * count);
  if (streak >= 3) Q *= 0.9;                                  // مكافأة السلسلة: خصم ١٠٪
  Q = Math.max(1, Math.round(Q));
  let main = Q, minor = 0;
  if (kind === 'expand' || subj === 'blend') { main = Math.ceil(Q / 2); minor = Q - main; if (!minor) minor = 1; }
  else if (L >= 8) { minor = Math.round(Q * 0.35); main = Q - minor; }
  else if (L >= 4) { minor = Math.round(Q * 0.25); main = Q - minor; }
  const mainS = subj === 'english' ? 'english' : 'math', minorS = mainS === 'math' ? 'english' : 'math';
  const pts = { math: 0, english: 0 }; pts[mainS] += main; pts[minorS] += minor;
  return { pts, Q, coins: 10 * Q };
}
// خامات البناء لكل مستوى (فوق النقاط والعملات)
export function materials(key, tier) {
  const b = BUILDINGS[key];
  if (b.cat === 'farm') return [{ wood: 2 }, { wood: 3, stone: 2 }, { lumber: 2, stone: 3 }][tier - 1];
  if (b.cat === 'decor') return [{ stone: 2 }, { stone: 4, iron: 2 }, { stone: 6, lumber: 2 }][tier - 1];
  return [{ wood: 2 }, { wood: 2, iron: 2, stone: 2 }, { lumber: 2, iron: 3, stone: 3 }][tier - 1];
}
export const expandMaterials = big => big ? { wood: 3, stone: 3 } : { wood: 2, stone: 2 };

// ---------- أهل الديرة ----------
// sprite: صورة الماشي · subj: مادة سؤال التسليم · likes: وش يطلبون عادة
export const ROSTER = [
  { id: 'umsaad', n: 'أم سعد', role: 'مزارعة', sprite: 'villager_0', c: '#2E7D6B', subj: 'math', likes: ['wheat', 'egg', 'flour', 'water', 'dates'], hi: 'Hello!' },
  { id: 'abufahad', n: 'أبو فهد', role: 'تاجر', sprite: 'villager_1', c: '#B5468B', subj: 'math', likes: ['iron', 'lumber', 'chair', 'coffee', 'garment'], hi: 'Hi there!' },
  { id: 'noura', n: 'نورة', role: 'طالبة', sprite: 'villager_2', c: '#3B6FB6', subj: 'english', likes: ['notebook', 'book', 'juice', 'kleeja', 'bread'], hi: 'Good morning!' },
  { id: 'baker', n: 'الخباز سالم', role: 'خبّاز', sprite: 'npc_baker', c: '#C9A57A', subj: 'math', likes: ['flour', 'water', 'dates', 'milk', 'egg'], hi: 'Fresh bread!' },
  { id: 'engineer', n: 'المهندسة ريم', role: 'مهندسة', sprite: 'npc_engineer', c: '#2F6FB0', subj: 'math', likes: ['stone', 'iron', 'lumber', 'wood', 'chair'], hi: 'Let’s build!' },
  { id: 'teacher', n: 'الأستاذة هيا', role: 'معلّمة إنجليزي', sprite: 'npc_teacher', c: '#5A4A8A', subj: 'english', likes: ['book', 'notebook', 'coffee', 'cheese', 'juice'], hi: 'Well done!' },
  { id: 'doctor', n: 'الدكتور فيصل', role: 'طبيب', sprite: 'npc_doctor', c: '#2E8C7A', subj: 'english', likes: ['milk', 'juice', 'cheese', 'garment', 'water'], hi: 'Stay healthy!' }
];
