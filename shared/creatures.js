// درس ومرح — شخصيات مغامرة الصقر بنفس أسلوب صقّور: خط بني غامق موحّد، تدرّج لوني خفيف، بطن فاتح، عيون معبّرة.
// foe(kind, state)  kind: lizard · scorpion · monkey · crab · golem   state: idle · hurt · ko
// HERO (ولد بثوب وشماغ وقفّاز الصقر) · FLYING_FALCON (صقّور طاير، وجهه لليسار)
const L = '#3A2418', W = 4, W2 = 3;

const PAL = {
  lizard:   { b:'#D9A85A', d:'#A8763A', l:'#F6DFAE' },
  scorpion: { b:'#4F7CCF', d:'#2F56A0', l:'#B9D0F7' },
  monkey:   { b:'#A39590', d:'#6F625D', l:'#D9CEC8', f:'#F2A7A0' },
  crab:     { b:'#E8604C', d:'#B8402F', l:'#FFC1B5' },
  golem:    { b:'#D9A54F', d:'#A87A2E', l:'#F3D08A' }
};

const grad = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.b}"/><stop offset="1" stop-color="${c.d}"/></linearGradient>`;

// العيون والفم حسب الحالة (عادي: شقي · ضربة: مدوّخ · هزيمة: دوخة كاملة)
function face(x1, y1, x2, y2, r, st, mx, my, mw, glow){
  let eyes;
  if (st === 'hurt') eyes = [[x1, y1], [x2, y2]].map(([x, y]) =>
    `<path d="M${x - r * .7} ${y - r * .2} L${x + r * .7} ${y + r * .3} M${x - r * .6} ${y + r * .6} L${x + r * .6} ${y - r * .5}" stroke="${L}" stroke-width="5" stroke-linecap="round"/>`).join('');
  else if (st === 'ko') eyes = [[x1, y1], [x2, y2]].map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${L}" stroke-width="${W2}"/><path d="M${x} ${y} m-${r * .5} 0 a${r * .5} ${r * .5} 0 1 1 ${r * .5} ${r * .5} a${r * .3} ${r * .3} 0 1 1 -${r * .3} -${r * .3}" stroke="${L}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('');
  else eyes = [[x1, y1, 1], [x2, y2, -1]].map(([x, y, s]) =>
    `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="${glow || '#fff'}" stroke="${L}" stroke-width="${W2}"/>
     <circle cx="${x + s * r * .22}" cy="${y + r * .18}" r="${r * .55}" fill="#2A1708"/><circle cx="${x + s * r * .22 + r * .22}" cy="${y - r * .08}" r="${r * .2}" fill="#fff"/>
     <path d="M${x - s * r * 1.1} ${y - r * 1.35} L${x + s * r * .8} ${y - r * .85}" stroke="${L}" stroke-width="5" stroke-linecap="round"/>`).join('');
  const h = mw / 2;
  const mouth = st === 'hurt'
    ? `<path d="M${mx - h} ${my} q${h / 2} -6 ${h} 0 t${h} 0" stroke="${L}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : st === 'ko'
    ? `<ellipse cx="${mx}" cy="${my + 2}" rx="${h * .45}" ry="${h * .35}" fill="#7A2E2E" stroke="${L}" stroke-width="3"/>`
    : `<path d="M${mx - h} ${my - 3} Q${mx} ${my + h * .55} ${mx + h} ${my - 3} Q${mx} ${my + h * .2} ${mx - h} ${my - 3}Z" fill="#7A2E2E" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>
       <path d="M${mx - h * .55} ${my + 1} l4 6 4 -6 M${mx + h * .55 - 8} ${my + 1} l4 6 4 -6" fill="#fff" stroke="${L}" stroke-width="1.5" stroke-linejoin="round"/>`;
  const stars = st === 'ko' ? `<g fill="#FFC93C" stroke="${L}" stroke-width="2"><path d="M${mx - 40} ${Math.min(y1, y2) - 40}l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="M${mx + 34} ${Math.min(y1, y2) - 46}l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/></g>` : '';
  return eyes + mouth + stars;
}

const BODIES = {
  lizard(u, c, st){
    return `
    <path d="M150 172 C176 170 192 150 188 124 C186 112 178 106 170 108" stroke="${L}" stroke-width="24" fill="none" stroke-linecap="round"/>
    <path d="M150 172 C176 170 192 150 188 124 C186 112 178 106 170 108" stroke="${c.b}" stroke-width="16" fill="none" stroke-linecap="round"/>
    <g fill="${c.d}" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"><path d="M176 164l10 4-4-10z"/><path d="M188 146l10 0-6-9z"/><path d="M190 126l9-5-9-4z"/></g>
    <g fill="url(#${u})" stroke="${L}" stroke-width="${W}" stroke-linejoin="round">
      <path d="M58 170 C44 176 34 186 30 196 L52 196 C54 190 60 184 68 182Z"/><path d="M142 170 C156 176 166 186 170 196 L148 196 C146 190 140 184 132 182Z"/></g>
    <ellipse cx="100" cy="164" rx="62" ry="34" fill="url(#${u})" stroke="${L}" stroke-width="${W}"/>
    <ellipse cx="100" cy="176" rx="36" ry="18" fill="${c.l}"/>
    <g fill="${c.d}" opacity=".7"><rect x="62" y="146" width="12" height="7" rx="3.5"/><rect x="126" y="146" width="12" height="7" rx="3.5"/><rect x="94" y="138" width="12" height="7" rx="3.5"/></g>
    <path d="M38 96 C38 58 68 42 100 42 C132 42 162 58 162 96 C162 122 136 138 100 138 C64 138 38 122 38 96Z" fill="url(#${u})" stroke="${L}" stroke-width="${W}"/>
    <path d="M64 120 C80 130 120 130 136 120 C126 132 114 136 100 136 C86 136 74 132 64 120Z" fill="${c.l}"/>
    <g fill="${c.l}" opacity=".6"><circle cx="84" cy="56" r="4"/><circle cx="100" cy="52" r="4"/><circle cx="116" cy="56" r="4"/></g>
    ${face(72, 84, 128, 84, 14, st, 100, 112, 44)}`;
  },
  scorpion(u, c, st){
    const seg = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${u})" stroke="${L}" stroke-width="${W}"/>`;
    return `
    ${seg(132, 90, 16)}${seg(150, 66, 15)}${seg(150, 40, 14)}${seg(130, 24, 13)}
    <path d="M118 22 C104 18 94 26 92 38 C100 34 108 34 114 36Z" fill="${c.d}" stroke="${L}" stroke-width="${W2}" stroke-linejoin="round"/>
    <g stroke="${L}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M58 160 L34 176 L28 194 M62 174 L44 188 L42 198 M142 160 L166 176 L172 194 M138 174 L156 188 L158 198"/></g>
    <g stroke="${c.d}" stroke-width="4.5" stroke-linecap="round" fill="none"><path d="M58 160 L34 176 L28 194 M62 174 L44 188 L42 198 M142 160 L166 176 L172 194 M138 174 L156 188 L158 198"/></g>
    <path d="M56 130 C40 122 30 108 28 92" stroke="${L}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M56 130 C40 122 30 108 28 92" stroke="${c.b}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M144 130 C160 122 170 108 172 92" stroke="${L}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M144 130 C160 122 170 108 172 92" stroke="${c.b}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <g fill="url(#${u})" stroke="${L}" stroke-width="${W2}" stroke-linejoin="round">
      <path d="M28 96 C14 92 8 78 14 64 C18 72 24 76 30 76 C30 66 36 58 44 56 C46 70 42 86 28 96Z"/>
      <path d="M172 96 C186 92 192 78 186 64 C182 72 176 76 170 76 C170 66 164 58 156 56 C154 70 158 86 172 96Z"/></g>
    <path d="M50 146 C50 106 72 88 100 88 C128 88 150 106 150 146 C150 178 128 196 100 196 C72 196 50 178 50 146Z" fill="url(#${u})" stroke="${L}" stroke-width="${W}"/>
    <path d="M70 150 C70 166 84 182 100 182 C116 182 130 166 130 150 C120 158 80 158 70 150Z" fill="${c.l}"/>
    <path d="M64 170 C84 178 116 178 136 170" stroke="${L}" stroke-width="2.6" fill="none" opacity=".45" stroke-linecap="round"/>
    ${face(80, 122, 120, 122, 13, st, 100, 148, 36)}`;
  },
  monkey(u, c, st){
    return `
    <path d="M150 182 C186 182 192 150 178 132 C170 124 160 128 162 136" stroke="${L}" stroke-width="15" fill="none" stroke-linecap="round"/>
    <path d="M150 182 C186 182 192 150 178 132 C170 124 160 128 162 136" stroke="${c.b}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M58 150 C50 120 70 100 100 100 C130 100 150 120 142 150 C140 182 124 198 100 198 C76 198 60 182 58 150Z" fill="url(#${u})" stroke="${L}" stroke-width="${W}"/>
    <ellipse cx="100" cy="166" rx="26" ry="24" fill="${c.l}"/>
    <g fill="url(#${u})" stroke="${L}" stroke-width="${W}" stroke-linejoin="round"><path d="M62 146 C50 160 46 178 52 196 L70 196 C68 182 70 168 76 158Z"/><path d="M138 146 C150 160 154 178 148 196 L130 196 C132 182 130 168 124 158Z"/></g>
    <path d="M30 86 C22 66 34 44 52 42 C56 26 76 16 100 18 C124 16 144 26 148 42 C166 44 178 66 170 86 C176 104 164 124 146 126 C136 138 118 142 100 142 C82 142 64 138 54 126 C36 124 24 104 30 86Z" fill="${c.l}" stroke="${L}" stroke-width="${W}" stroke-linejoin="round"/>
    <g fill="${c.f}" stroke="${L}" stroke-width="${W2}"><circle cx="42" cy="78" r="10"/><circle cx="158" cy="78" r="10"/></g>
    <path d="M64 70 C64 50 80 40 100 40 C120 40 136 50 136 70 C136 84 130 92 128 100 C126 120 114 132 100 132 C86 132 74 120 72 100 C70 92 64 84 64 70Z" fill="${c.f}" stroke="${L}" stroke-width="${W}"/>
    <g fill="${L}" opacity=".7"><ellipse cx="94" cy="104" rx="2.6" ry="3.4"/><ellipse cx="106" cy="104" rx="2.6" ry="3.4"/></g>
    ${face(84, 72, 116, 72, 11, st, 100, 118, 26)}`;
  },
  crab(u, c, st){
    return `
    <g stroke="${L}" stroke-width="9" stroke-linecap="round" fill="none"><path d="M44 152 L22 168 L18 188 M52 164 L34 182 L34 198 M156 152 L178 168 L182 188 M148 164 L166 182 L166 198"/></g>
    <g stroke="${c.d}" stroke-width="4.5" stroke-linecap="round" fill="none"><path d="M44 152 L22 168 L18 188 M52 164 L34 182 L34 198 M156 152 L178 168 L182 188 M148 164 L166 182 L166 198"/></g>
    <path d="M44 128 C34 116 30 102 32 88" stroke="${L}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M44 128 C34 116 30 102 32 88" stroke="${c.b}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M156 128 C166 116 170 102 168 88" stroke="${L}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M156 128 C166 116 170 102 168 88" stroke="${c.b}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <g fill="url(#${u})" stroke="${L}" stroke-width="${W}" stroke-linejoin="round">
      <path d="M32 94 C10 88 4 64 16 46 C20 58 28 64 36 64 C34 50 40 38 52 34 C58 54 54 80 32 94Z"/>
      <path d="M168 94 C190 88 196 64 184 46 C180 58 172 64 164 64 C166 50 160 38 148 34 C142 54 146 80 168 94Z"/></g>
    <g stroke="${L}" stroke-width="10" stroke-linecap="round"><path d="M84 104 L80 74 M116 104 L120 74"/></g>
    <g stroke="${c.b}" stroke-width="5" stroke-linecap="round"><path d="M84 104 L80 74 M116 104 L120 74"/></g>
    <path d="M28 140 C28 106 60 94 100 94 C140 94 172 106 172 140 C172 168 142 186 100 186 C58 186 28 168 28 140Z" fill="url(#${u})" stroke="${L}" stroke-width="${W}"/>
    <path d="M56 112 C70 104 90 102 104 104" stroke="${c.l}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".7"/>
    <g fill="${c.l}" opacity=".55"><circle cx="58" cy="150" r="5"/><circle cx="142" cy="150" r="5"/><circle cx="130" cy="166" r="3.5"/></g>
    ${face(80, 64, 120, 64, 13, st, 100, 144, 40)}`;
  },
  golem(u, c, st){
    return `
    <g fill="url(#${u})" stroke="${L}" stroke-width="${W}" stroke-linejoin="round">
      <path d="M34 108 C18 112 12 130 16 150 C18 168 18 182 22 196 L56 196 C58 178 56 160 58 142 C60 126 54 112 34 108Z"/>
      <path d="M166 108 C182 112 188 130 184 150 C182 168 182 182 178 196 L144 196 C142 178 144 160 142 142 C140 126 146 112 166 108Z"/></g>
    <path d="M50 120 C44 74 66 44 100 44 C134 44 156 74 150 120 C156 160 140 196 100 196 C60 196 44 160 50 120Z" fill="url(#${u})" stroke="${L}" stroke-width="${W}"/>
    <path d="M66 26 L76 50 L86 34 L96 52 L104 30 L114 52 L124 36 L132 52 L140 34 L134 64 L68 64Z" fill="${c.d}" stroke="${L}" stroke-width="${W2}" stroke-linejoin="round"/>
    <path d="M72 140 C84 150 116 150 128 140 C124 170 114 184 100 184 C86 184 76 170 72 140Z" fill="${c.l}" opacity=".8"/>
    <g stroke="${L}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".5"><path d="M62 104 l10 8 -4 10"/><path d="M140 96 l-8 10 6 8"/><path d="M90 170 l8 6"/></g>
    <g fill="${c.l}" opacity=".7"><circle cx="64" cy="160" r="4"/><circle cx="138" cy="150" r="3"/><circle cx="30" cy="140" r="3"/></g>
    ${face(80, 94, 120, 94, 13, st, 100, 126, 40, '#FFE680')}`;
  }
};

function foeOld(kind, st = 'idle'){
  const c = PAL[kind] || PAL.lizard, u = 'g' + Math.random().toString(36).slice(2, 7);
  const tilt = st === 'ko' ? ' transform="rotate(-8 100 196)"' : '';
  return `<svg viewBox="0 0 200 210" role="img" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs>${grad(u, c)}</defs>
    <ellipse cx="100" cy="200" rx="74" ry="8" fill="#2A1708" opacity=".16"/>
    <g${tilt}>${BODIES[kind] ? BODIES[kind](u, c, st) : BODIES.lizard(u, c, st)}</g></svg>`;
}

// البطل: ولد سعودي بثوب أبيض وشماغ أحمر وعقال، ولابس قفّاز الصقّار على يده اليسرى (جهة الخصم)
const HERO_OLD = `<svg viewBox="0 0 200 230" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <ellipse cx="100" cy="222" rx="62" ry="8" fill="#2A1708" opacity=".16"/>
  <path d="M58 222 C58 186 62 152 70 130 C82 120 118 120 130 130 C138 152 142 186 142 222Z" fill="#FFFFFF" stroke="${L}" stroke-width="${W}" stroke-linejoin="round"/>
  <path d="M100 132 L100 176" stroke="#D9D4E4" stroke-width="3" stroke-linecap="round"/><circle cx="100" cy="142" r="2.4" fill="#D9D4E4"/><circle cx="100" cy="154" r="2.4" fill="#D9D4E4"/>
  <path d="M126 140 C140 152 144 170 138 188" stroke="${L}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M126 140 C140 152 144 170 138 188" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>
  <circle cx="137" cy="192" r="7.5" fill="#E7B48A" stroke="${L}" stroke-width="${W2}"/>
  <path d="M74 140 C60 146 50 150 40 148" stroke="${L}" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M74 140 C60 146 50 150 40 148" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M46 136 C36 134 24 138 20 146 C22 156 34 160 46 158 C54 156 56 140 46 136Z" fill="#8B5A2B" stroke="${L}" stroke-width="${W2}" stroke-linejoin="round"/>
  <path d="M26 144 C32 142 40 142 46 144" stroke="#C08A52" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M62 100 C58 66 74 40 100 40 C126 40 142 66 138 100 C146 122 150 144 152 160 C140 150 130 136 126 118 L74 118 C70 136 60 150 48 160 C50 144 54 122 62 100Z" fill="#fff" stroke="${L}" stroke-width="${W}" stroke-linejoin="round"/>
  <g fill="#D63A35" opacity=".9"><path d="M68 88 L132 88 L134 96 L66 96Z"/><path d="M60 116 L72 112 L70 124 Z"/><path d="M140 116 L128 112 L130 124Z"/><circle cx="78" cy="58" r="3"/><circle cx="92" cy="50" r="3"/><circle cx="108" cy="50" r="3"/><circle cx="122" cy="58" r="3"/><circle cx="70" cy="76" r="3"/><circle cx="130" cy="76" r="3"/><circle cx="100" cy="64" r="3"/></g>
  <path d="M72 90 C72 70 84 60 100 60 C116 60 128 70 128 90 C128 110 116 122 100 122 C84 122 72 110 72 90Z" fill="#E7B48A" stroke="${L}" stroke-width="${W}"/>
  <path d="M74 84 C80 72 90 66 100 66 C110 66 120 72 126 84 C116 78 108 76 100 76 C92 76 84 78 74 84Z" fill="#3A2418"/>
  <g fill="${L}"><ellipse cx="88" cy="94" rx="4" ry="5"/><ellipse cx="112" cy="94" rx="4" ry="5"/></g><g fill="#fff"><circle cx="89.5" cy="92" r="1.4"/><circle cx="113.5" cy="92" r="1.4"/></g>
  <path d="M82 84 Q88 81 94 84 M106 84 Q112 81 118 84" stroke="${L}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  <path d="M90 106 Q100 114 110 106" stroke="#7A3E1D" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  <g fill="#FF8FA3" opacity=".5"><ellipse cx="80" cy="104" rx="6" ry="3.6"/><ellipse cx="120" cy="104" rx="6" ry="3.6"/></g>
  <path d="M60 52 C74 40 126 40 140 52 C140 58 138 62 134 62 C120 52 80 52 66 62 C62 62 60 58 60 52Z" fill="#2A1708" stroke="${L}" stroke-width="2"/>
  <path d="M66 60 C80 50 120 50 134 60" stroke="#4A3E60" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>`;

// صقّور طاير (يواجه اليسار، الجناحين مفرودة)
const FLY_OLD = `<svg viewBox="0 0 140 110" class="falconSvg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <path d="M118 62 L138 54 L134 72 L122 72Z" fill="#5E361F" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M74 54 C84 30 104 12 130 6 C126 14 124 20 126 26 C118 26 112 30 110 36 C116 36 120 38 122 44 C110 46 98 54 90 64Z" fill="#5E361F" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M40 66 C46 52 62 46 82 48 C100 50 116 56 124 66 C114 78 96 84 76 84 C58 84 44 78 40 66Z" fill="#9C633A" stroke="${L}" stroke-width="3.5"/>
  <path d="M56 74 C68 82 92 82 108 74 C98 82 86 84 76 84 C66 84 60 80 56 74Z" fill="#F6E3C4"/>
  <path d="M70 60 C78 40 96 24 120 18 C116 26 116 32 118 38 C110 38 104 42 102 48 C108 48 112 50 114 56 C100 58 88 66 80 76Z" fill="#8A5532" stroke="${L}" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M86 54 C94 44 104 36 114 32" stroke="${L}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".5"/>
  <path d="M14 60 C14 46 24 38 36 38 C48 38 56 46 56 58 C56 70 46 76 36 76 C24 76 14 72 14 60Z" fill="#9C633A" stroke="${L}" stroke-width="3.5"/>
  <path d="M22 56 C26 48 34 46 42 48 C48 52 50 60 48 66 C42 72 30 72 24 68 C20 64 20 60 22 56Z" fill="#FFF4E3"/>
  <path d="M40 58 C38 64 38 70 42 74 C44 70 45 64 44 58Z" fill="#4A2A18"/>
  <path d="M14 50 C24 38 48 36 58 46 L56 52 C46 44 26 46 16 56Z" fill="#0E7C7B" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M58 48 C66 44 72 46 76 50 C70 52 64 52 58 50Z" fill="#14A3A1" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>
  <circle cx="32" cy="58" r="7" fill="#FFC93C" stroke="${L}" stroke-width="2.6"/><circle cx="31" cy="58.5" r="4.6" fill="#24140C"/><circle cx="29.5" cy="56.5" r="1.7" fill="#fff"/>
  <path d="M22 62 C18 60 12 60 8 64 C4 68 4 74 6 78 C8 74 12 72 16 72 L22 70Z" fill="#56647F" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M22 62 C18 60 13 60 10 62 L12 66 C15 65 19 65 22 66Z" fill="#FFC23D"/>
  <g fill="#FFC23D" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"><path d="M66 82 l-6 10 6-2 2 6 4-12z"/><path d="M80 84 l-4 10 6-2 3 6 2-12z"/></g>
</svg>`;


// ---------- الشكل الجديد (عالم الجزر): رسومات ثلاثية الأبعاد بدل الرسم المسطّح ----------
const FOES = ['lizard', 'scorpion', 'monkey', 'crab', 'golem'];
export function foe(kind = 'lizard', state = 'idle'){
  const k = FOES.includes(kind) ? kind : 'lizard';
  const f = state === 'hurt' ? 'filter:sepia(1) saturate(4) hue-rotate(-35deg) brightness(1.08)' : state === 'ko' ? 'filter:grayscale(.75) brightness(.95)' : '';
  const t = state === 'ko' ? ' transform="rotate(-70 100 175) translate(10 30)"' : state === 'hurt' ? ' transform="translate(-8 4) rotate(-5 100 180)"' : '';
  return `<svg viewBox="0 0 200 200" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><ellipse cx="100" cy="192" rx="62" ry="8" fill="#2A1708" opacity=".18"/><g${t}><image href="/world/a/foe_${k}.webp" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMax meet" style="${f}"/></g></svg>`;
}
export const HERO = `<svg viewBox="0 0 200 230" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><ellipse cx="100" cy="222" rx="62" ry="8" fill="#2A1708" opacity=".16"/><g transform="translate(200 0) scale(-1 1)"><image href="/world/a/saqqor_point-s.webp" x="-10" y="0" width="220" height="228" preserveAspectRatio="xMidYMax meet"/></g></svg>`;
export const FLYING_FALCON = `<svg viewBox="0 0 140 110" class="falconSvg" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" style="overflow:visible"><image href="/world/a/saqqor_jump-s.webp" x="10" y="-10" width="120" height="125" preserveAspectRatio="xMidYMid meet"/></svg>`;
