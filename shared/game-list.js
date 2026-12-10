// Nexora Learn — the games, their cards and icons (used by the home page and the games hub)
const S = 'stroke="#1E1B4B" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"';
const I = {
  teams: `<svg viewBox="0 0 100 100"><path d="M22 88V18" ${S}/><path d="M22 20h40l-8 12 8 12H22" fill="#FF6B5B" ${S}/><path d="M60 88V40" ${S}/><path d="M60 42h28l-6 10 6 10H60" fill="#2EC4F1" ${S}/><path d="M12 88h84" ${S}/></svg>`,
  trophy: `<svg viewBox="0 0 100 100"><path d="M30 14h40v24a20 20 0 0 1-40 0Z" fill="#FFC93C" ${S}/><path d="M30 22H16q0 20 16 22M70 22h14q0 20-16 22" fill="none" ${S}/><path d="M50 58v14M34 86h32l-4-14H38Z" fill="#FFC93C" ${S}/></svg>`,
  pearl: `<svg viewBox="0 0 100 100"><path d="M50 86 12 46q-2-26 38-32 40 6 38 32Z" fill="#FFD9CF" ${S}/><path d="M50 86 30 22M50 86V14M50 86 70 22M50 86 18 34M50 86 82 34" fill="none" stroke="#1E1B4B" stroke-width="3.5" stroke-linecap="round"/><circle cx="50" cy="80" r="9" fill="#fff" ${S}/></svg>`,
  sword: `<svg viewBox="0 0 100 100"><path d="M74 12l14 2 2 14-44 44-16-16Z" fill="#E3F6FD" ${S}/><path d="M22 52l26 26M30 70 16 84M20 74l6 6" ${S}/><path d="M24 50l26 26" stroke="#FFC93C" stroke-width="9" stroke-linecap="round"/><path d="M24 50l26 26" fill="none" ${S}/></svg>`,
  run: `<svg viewBox="0 0 100 100"><path d="M20 90 40 10M80 90 60 10" ${S}/><path d="M28 70h44M33 48h34M37 28h26" stroke="#1E1B4B" stroke-width="4" stroke-dasharray="6 6"/><circle cx="50" cy="78" r="9" fill="#FFC93C" ${S}/></svg>`,
  balloon: `<svg viewBox="0 0 100 100"><ellipse cx="38" cy="38" rx="18" ry="22" fill="#FF6B5B" ${S}/><ellipse cx="64" cy="46" rx="16" ry="20" fill="#2EC4F1" ${S}/><path d="M38 60q4 14-4 30M64 66q-4 12 2 24" fill="none" ${S}/></svg>`,
  camel: `<svg viewBox="0 0 100 100"><path d="M14 62q4-26 20-26q8-18 18-2q10-16 18 4h10q8-14 14-2l-4 8h-8l-4 18Z" fill="#E0A458" ${S}/><path d="M26 62v24M40 64v22M64 64v22M76 62v24" ${S}/><circle cx="86" cy="46" r="2.5" fill="#1E1B4B"/></svg>`,
  abc: `<svg viewBox="0 0 100 100"><rect x="10" y="16" width="80" height="68" rx="12" fill="#FFC93C" ${S}/><text x="50" y="62" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="34" fill="#1E1B4B">ABC</text></svg>`,
  gear: `<svg viewBox="0 0 100 100"><path d="M43 8h14l2 11a32 32 0 0 1 8 4l9-6 10 10-6 9a32 32 0 0 1 4 8l11 2v14l-11 2a32 32 0 0 1-4 8l6 9-10 10-9-6a32 32 0 0 1-8 4l-2 11H43l-2-11a32 32 0 0 1-8-4l-9 6-10-10 6-9a32 32 0 0 1-4-8L5 57V43l11-2a32 32 0 0 1 4-8l-6-9 10-10 9 6a32 32 0 0 1 8-4Z" fill="#A5B4FC" ${S}/><circle cx="50" cy="50" r="13" fill="#fff" ${S}/></svg>`,
  spell: `<svg viewBox="0 0 100 100"><rect x="8" y="30" width="26" height="30" rx="7" fill="#FFC93C" ${S}/><rect x="37" y="30" width="26" height="30" rx="7" fill="#2EC4F1" ${S}/><rect x="66" y="30" width="26" height="30" rx="7" fill="#3DD68C" ${S}/><text x="21" y="53" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="20" fill="#1E1B4B">C</text><text x="50" y="53" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="20" fill="#1E1B4B">A</text><text x="79" y="53" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="20" fill="#1E1B4B">T</text><path d="M30 76q20 12 40 0" fill="none" ${S}/><path d="M64 70l6 6-8 3" fill="none" ${S}/></svg>`,
  flask: `<svg viewBox="0 0 100 100"><path d="M38 10h24M42 10v26L18 80q-4 10 8 10h48q12 0 8-10L58 36V10" fill="#fff" ${S}/><path d="M28 64h44l10 18q2 6-6 6H24q-8 0-6-6Z" fill="#3DD68C"/><path d="M42 10v26L18 80q-4 10 8 10h48q12 0 8-10L58 36V10" fill="none" ${S}/><circle cx="44" cy="74" r="4" fill="#fff"/><circle cx="58" cy="68" r="3" fill="#fff"/></svg>`
};
export const GAMES = [
  {href:'teams/', t:'تحدي الفرق', d:'قسّموا أنفسكم فرق على جهاز واحد: كل فريق يجاوب بدوره، واللي يغلط ينسرق سؤاله!', tags:['جماعي','كل المواد'], bg:'#FFE3DF', icon:I.teams, group:'compete', hot:true},
  {href:'quiz/', t:'تحدي نكسورا', d:'١٠ أسئلة على الوقت ضد ٣ منافسين. الأسرع ياخذ نقاط أكثر.', tags:['فردي','كل المواد'], bg:'#E7E4FF', icon:I.trophy, group:'compete'},
  {href:'pearls/', t:'غواص اللؤلؤ', d:'جاوب صح وافتح محارة: لؤلؤ، لؤلؤة نادرة، أو مفاجأة!', tags:['فردي','كل المواد'], bg:'#DDF3FB', icon:I.pearl, group:'compete'},
  {href:'falcon/', t:'مغامرة الصقر', d:'حرّر مناطق الجزيرة: كل جواب صح هجمة على الوحش.', tags:['مغامرة','كل المواد'], bg:'#F1E6FF', icon:I.sword, group:'compete'},
  {href:'runner/', t:'ركض الأرقام', d:'اركض في المسار اللي فيه الجواب الصح واجمع العملات.', tags:['رياضيات','ثلاثي الأبعاد'], bg:'#DDF0FF', icon:I.run, group:'math'},
  {href:'balloons/', t:'فقّع البالونات', d:'فقّع البالونة اللي فيها الجواب قبل لا يخلص الوقت.', tags:['رياضيات','سرعة'], bg:'#FFE6EE', icon:I.balloon, group:'math'},
  {href:'camel/', t:'جمّول الجوعان', d:'أكّل جمّول التمرة الصح. بدون وقت، على راحتك.', tags:['رياضيات','هادية'], bg:'#FFEBD2', icon:I.camel, group:'math'},
  {href:'english/', t:'مشوار الإنجليزي', d:'وحدات صفك: صور، استماع، توصيل، قواعد وترتيب جمل.', tags:['إنجليزي','نطق أمريكي'], bg:'#FFF2C9', icon:I.abc, group:'english'},
  {href:'puzzle/', t:'مكينة الجمل', d:'ركّب قطع الكلمات الملونة في مكانها وخلّ المكينة تشتغل.', tags:['إنجليزي','قواعد'], bg:'#E6E9FF', icon:I.gear, group:'english'},
  {href:'spell/', t:'تهجئة الكلمات', d:'اسمع الكلمة بصوت أمريكي ورتّب الحروف المبعثرة عشان تكتبها صح.', tags:['إنجليزي','تهجئة'], bg:'#EDE4FF', icon:I.spell, group:'english', hot:true},
  {href:'falcon-en/', t:'مغامرة الصقر — إنجليزي', d:'كل معركة وحدة من منهج صفك: اسمع، اختار، هاجم!', tags:['إنجليزي','مغامرة'], bg:'#FFE9CC', icon:I.sword, group:'english'},
  {href:'lab/', t:'مختبر نكسورا', d:'سخّن وبرّد الماء، جرّب وش يطفو، واختبر نفسك في علوم صفك.', tags:['علوم','تجارب'], bg:'#DDF7E9', icon:I.flask, group:'science'}
];
export const GROUPS = {compete:'ألعاب التحدي — كل المواد', math:'ألعاب الأرقام — رياضيات صفك', english:'الإنجليزي — منهج صفك', science:'العلوم'};
export const cardHTML = (g, base = '') => `<a class="card game" href="${base}${g.href}"><div class="art" style="background:${g.bg}">${g.icon}</div><div class="body"><h3>${g.t}</h3><p>${g.d}</p><div class="tags">${g.tags.map(x => `<span class="chip">${x}</span>`).join('')}</div></div></a>`;
