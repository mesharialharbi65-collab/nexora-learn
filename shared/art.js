// درس ومرح — cover art for every game (hand-built SVG scenes, crisp at any size, no downloads)
let UID = 0;
const sky = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const rad = (id, a, b, cx = .5, cy = .5) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r=".6"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
const star = (x, y, r, c = '#FFE066', o = 1) => { let p = ''; for (let i = 0; i < 10; i++){ const a = Math.PI / 5 * i - Math.PI / 2, rr = i % 2 ? r * .45 : r; p += `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)} `; } return `<polygon points="${p}" fill="${c}" opacity="${o}"/>`; };
const spark = (x, y, s, c = '#fff') => `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${c}"/>`;
const cloud = (x, y, s, o = .95) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}" fill="#fff"><ellipse cx="0" cy="0" rx="34" ry="16"/><circle cx="-14" cy="-10" r="16"/><circle cx="10" cy="-14" r="20"/></g>`;
const balloon = (x, y, s, c, t = '') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 58 C -6 80, 8 96, 0 120" stroke="#ffffffaa" stroke-width="2" fill="none"/><ellipse cx="0" cy="22" rx="30" ry="36" fill="${c}"/><ellipse cx="-10" cy="6" rx="9" ry="13" fill="#fff" opacity=".45"/><path d="M-5 57 L5 57 L0 51Z" fill="${c}"/>${t ? `<text x="0" y="32" text-anchor="middle" font-family="Baloo Bhaijaan 2,Tajawal,sans-serif" font-weight="800" font-size="26" fill="#fff">${t}</text>` : ''}</g>`;
const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0 C 4 -30, 2 -60, 8 -92" stroke="#7a4a1d" stroke-width="9" fill="none" stroke-linecap="round"/><g fill="#2f9e55"><path d="M8 -92 C -20 -104,-44 -96,-56 -78 C -36 -88,-16 -88, 8 -92Z"/><path d="M8 -92 C 30 -108,56 -100,66 -82 C 46 -92, 26 -90, 8 -92Z"/><path d="M8 -92 C -6 -120, 10 -134, 28 -130 C 14 -122, 10 -108, 8 -92Z"/><path d="M8 -92 C -30 -90,-44 -66,-44 -50 C -30 -70,-12 -84, 8 -92Z"/><path d="M8 -92 C 40 -90, 54 -66, 52 -52 C 40 -70, 24 -84, 8 -92Z"/></g></g>`;
const coin = (x, y, r) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#F7B500"/><circle cx="${x}" cy="${y}" r="${r * .72}" fill="#FFD84D"/><text x="${x}" y="${y + r * .38}" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="${r * 1.05}" fill="#C47F00">ن</text></g>`;
const svg = (body, defs) => `<svg viewBox="0 0 400 260" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;

const SCENES = {
  teams(u){
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      <g opacity=".22" fill="#fff"><path d="M40 0 L110 0 L200 220Z"/><path d="M290 0 L360 0 L200 220Z"/></g>
      ${star(52, 50, 10)}${star(350, 44, 8, '#fff', .8)}${spark(300, 90, 7)}${spark(90, 110, 6)}
      <rect x="0" y="222" width="400" height="38" fill="#241a63"/>
      <g font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" text-anchor="middle">
        <rect x="150" y="150" width="100" height="80" rx="10" fill="#FFC93C"/><rect x="150" y="150" width="100" height="14" rx="7" fill="#FFE08A"/><text x="200" y="210" font-size="44" fill="#7a5200">١</text>
        <rect x="52" y="176" width="96" height="54" rx="10" fill="#2EC4F1"/><rect x="52" y="176" width="96" height="12" rx="6" fill="#8fe4fb"/><text x="100" y="220" font-size="32" fill="#075a73">٢</text>
        <rect x="252" y="190" width="96" height="40" rx="10" fill="#FF6B5B"/><rect x="252" y="190" width="96" height="12" rx="6" fill="#ffb0a6"/><text x="300" y="224" font-size="28" fill="#7a1b12">٣</text>
      </g>
      <g transform="translate(200 98)"><path d="M-30 -34 h60 v18 c0 30 -18 44 -30 46 c-12 -2 -30 -16 -30 -46z" fill="#FFD23F"/><path d="M-30 -26 c-22 0 -22 28 2 30 M30 -26 c22 0 22 28 -2 30" stroke="#FFD23F" stroke-width="7" fill="none"/><rect x="-7" y="28" width="14" height="14" fill="#E8A800"/><rect x="-22" y="40" width="44" height="12" rx="4" fill="#C98F00"/><path d="M-18 -26 c0 22 8 34 14 38" stroke="#fff" stroke-width="5" opacity=".55" fill="none" stroke-linecap="round"/></g>
      <g><path d="M78 176 v-44" stroke="#fff" stroke-width="4"/><path d="M80 132 h34 l-8 10 l8 10 h-34z" fill="#3DD68C"/></g>
      <g><path d="M322 190 v-44" stroke="#fff" stroke-width="4"/><path d="M324 146 h34 l-8 10 l8 10 h-34z" fill="#E58A3C"/></g>
      ${[30, 120, 260, 370].map((x, i) => `<rect x="${x}" y="${40 + i * 18}" width="8" height="14" rx="2" fill="${['#3DD68C', '#FFC93C', '#2EC4F1', '#FF6B5B'][i]}" transform="rotate(${i * 30 - 30} ${x} ${40 + i * 18})"/>`).join('')}
    `, sky('bg' + u, '#0E7C7B', '#3A2210'));
  },
  quiz(u){
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      <g opacity=".25"><path d="M60 0 L120 0 L210 260 L130 260Z" fill="#fff"/><path d="M280 0 L340 0 L270 260 L190 260Z" fill="#ffe8a3"/></g>
      <ellipse cx="200" cy="236" rx="190" ry="30" fill="#1b0f4d"/><ellipse cx="200" cy="230" rx="150" ry="20" fill="#3a2a9b"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<circle cx="${60 + i * 35}" cy="230" r="4" fill="${i % 2 ? '#FFC93C' : '#2EC4F1'}"/>`).join('')}
      <g transform="translate(200 112)"><circle r="62" fill="#fff"/><circle r="62" fill="url(#gl${u})"/><text y="34" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="96" fill="#0E7C7B">؟</text><path d="M-20 56 l-14 22 l30 -14z" fill="#fff"/></g>
      <g transform="translate(74 182)"><rect x="-26" y="0" width="52" height="40" rx="8" fill="#FF6B5B"/><ellipse cx="0" cy="0" rx="26" ry="10" fill="#ff8f83"/><ellipse cx="0" cy="-6" rx="18" ry="9" fill="#FFC93C"/></g>
      <g transform="translate(326 182)"><rect x="-26" y="0" width="52" height="40" rx="8" fill="#2EC4F1"/><ellipse cx="0" cy="0" rx="26" ry="10" fill="#7fdcf7"/><ellipse cx="0" cy="-6" rx="18" ry="9" fill="#3DD68C"/></g>
      ${star(330, 54, 14)}${star(70, 62, 10, '#fff')}${spark(110, 30, 8, '#FFE066')}${spark(290, 120, 7)}${star(286, 30, 6, '#FFE066', .8)}
    `, sky('bg' + u, '#14A3A1', '#3B1F99') + rad('gl' + u, '#ffffff00', '#E9DDFF', .35, .3));
  },
  pearls(u){
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      <g opacity=".18" fill="#fff"><path d="M80 0 L130 0 L180 260 L110 260Z"/><path d="M220 0 L250 0 L300 260 L250 260Z"/></g>
      <path d="M0 224 C 80 206, 160 236, 240 218 C 310 204, 360 226, 400 214 L400 260 L0 260Z" fill="#E9C98A"/>
      <path d="M30 226 C 24 196, 40 180, 30 150 C 46 176, 44 196, 44 226Z" fill="#20b07a"/><path d="M48 226 C 56 200, 46 186, 60 164 C 62 190, 62 206, 58 226Z" fill="#169a69"/>
      <path d="M352 220 C 344 190, 362 176, 350 146 C 368 172, 366 192, 366 220Z" fill="#20b07a"/>
      <g transform="translate(200 198)"><path d="M-74 0 C -70 30, 70 30, 74 0Z" fill="#B48BD6"/><path d="M-74 0 C -60 -70, 60 -70, 74 0 C 40 -16, -40 -16, -74 0Z" fill="#CFAEEB"/>${[-50, -25, 0, 25, 50].map(x => `<path d="M${x * .9} -4 L${x * .5} -46" stroke="#a77fcf" stroke-width="3"/>`).join('')}<path d="M-70 2 C -40 12, 40 12, 70 2 C 40 22, -40 22, -70 2Z" fill="#f6a5c0"/><circle cx="0" cy="-2" r="20" fill="url(#pl${u})"/><circle cx="-7" cy="-9" r="6" fill="#fff" opacity=".9"/></g>
      <g fill="none" stroke="#fff" stroke-width="2.5" opacity=".75"><circle cx="120" cy="80" r="9"/><circle cx="134" cy="52" r="6"/><circle cx="118" cy="30" r="4"/><circle cx="296" cy="96" r="7"/><circle cx="306" cy="66" r="4"/></g>
      <g transform="translate(318 140)"><path d="M0 0 C 14 -16, 44 -16, 52 0 C 44 16, 14 16, 0 0Z" fill="#FF8A3D"/><path d="M52 0 L68 -12 L68 12Z" fill="#FF8A3D"/><circle cx="14" cy="-3" r="4" fill="#4A2A12"/><path d="M24 -8 v16" stroke="#fff" stroke-width="4"/></g>
      <g transform="translate(78 118) scale(.8)"><path d="M0 0 C 12 -12, 36 -12, 42 0 C 36 12, 12 12, 0 0Z" fill="#FFD23F"/><path d="M42 0 L56 -10 L56 10Z" fill="#FFD23F"/><circle cx="12" cy="-2" r="3.5" fill="#4A2A12"/></g>
      ${spark(200, 140, 10, '#fff')}${spark(240, 160, 6, '#FFE7F3')}
    `, sky('bg' + u, '#19C6E6', '#0B4F9C') + rad('pl' + u, '#ffffff', '#E8E0F0', .4, .35));
  },
  falcon(u, root){
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      <circle cx="300" cy="150" r="64" fill="#FFE08A" opacity=".9"/><circle cx="300" cy="150" r="90" fill="#FFE08A" opacity=".25"/>
      <path d="M0 190 C 70 160, 140 170, 210 190 C 270 206, 330 170, 400 182 L400 260 L0 260Z" fill="#E59A4C"/>
      <path d="M0 214 C 90 196, 170 224, 260 210 C 320 200, 370 214, 400 208 L400 260 L0 260Z" fill="#C97434"/>
      <g fill="#8E3F1C"><rect x="300" y="146" width="56" height="48"/><rect x="292" y="132" width="16" height="62"/><rect x="348" y="132" width="16" height="62"/>${[0, 1, 2].map(i => `<rect x="${296 + i * 24}" y="124" width="10" height="10"/>`).join('')}<path d="M320 194 v-22 a8 8 0 0 1 16 0 v22z" fill="#5a2510"/></g>
      ${palm(40, 210, .62)}${palm(76, 222, .48)}
      <image href="${root}shared/falcon.svg" x="104" y="20" width="170" height="186"/>
      ${spark(90, 50, 8, '#fff')}${spark(250, 34, 6, '#fff')}
      <g fill="#fff" opacity=".85"><path d="M30 70 q8 -6 16 0 q8 -6 16 0" stroke="#fff" stroke-width="3" fill="none"/></g>
    `, sky('bg' + u, '#FF9E6B', '#FFD58A'));
  },
  runner(u){
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      ${cloud(70, 50, 1)}${cloud(320, 36, .8)}
      <path d="M0 150 C 60 128, 120 140, 180 132 C 250 122, 320 140, 400 128 L400 260 L0 260Z" fill="#7BD88F"/>
      <path d="M160 132 L240 132 L380 260 L20 260Z" fill="#4B4E6D"/>
      <path d="M186 132 L160 260 M214 132 L240 260" stroke="#fff" stroke-width="4" stroke-dasharray="14 12"/>
      <path d="M160 132 L20 260 M240 132 L380 260" stroke="#FFC93C" stroke-width="5"/>
      ${[[200, 112, '#FF6B5B'], [146, 120, '#FFC93C'], [254, 120, '#2EC4F1']].map(([x, y, c]) => `<g><rect x="${x - 24}" y="${y - 38}" width="6" height="52" fill="${c}"/><rect x="${x + 18}" y="${y - 38}" width="6" height="52" fill="${c}"/><rect x="${x - 26}" y="${y - 46}" width="52" height="16" rx="4" fill="${c}"/><rect x="${x - 18}" y="${y - 74}" width="36" height="24" rx="5" fill="#fff"/></g>`).join('')}
      <g font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="18" text-anchor="middle" fill="#1d2340"><text x="146" y="62">١٢</text><text x="200" y="54">٢٠</text><text x="254" y="62">١٥</text></g>
      ${coin(120, 200, 12)}${coin(200, 176, 10)}${coin(276, 206, 12)}${coin(200, 226, 14)}
      <g transform="translate(200 236)"><ellipse cx="0" cy="20" rx="26" ry="6" fill="#0003"/><rect x="-14" y="-40" width="28" height="36" rx="12" fill="#0E7C7B"/><circle cx="0" cy="-52" r="14" fill="#F2C29B"/><path d="M-14 -56 a14 14 0 0 1 28 0z" fill="#4A2A12"/><rect x="-14" y="-6" width="10" height="24" rx="5" fill="#4A2A12"/><rect x="4" y="-6" width="10" height="24" rx="5" fill="#4A2A12" transform="rotate(-18 9 -6)"/></g>
    `, sky('bg' + u, '#5CC8FF', '#CDEFFF'));
  },
  balloons(u){
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      ${cloud(60, 200, 1.2)}${cloud(330, 214, 1)}${cloud(220, 60, .7, .8)}
      ${balloon(80, 60, 1, '#FF6B5B', '٨')}${balloon(160, 30, 1.15, '#FFC93C', '٢٤')}${balloon(250, 52, 1.05, '#3DD68C', '٦')}${balloon(326, 20, .95, '#E58A3C', '١٢')}${balloon(210, 140, .8, '#2EC4F1', '٩')}
      ${spark(120, 40, 7)}${spark(300, 140, 8)}${star(50, 30, 8, '#fff', .8)}
      <g transform="translate(118 150)">${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${Math.cos(i) * 18}" cy="${Math.sin(i) * 18}" r="3" fill="${['#FFC93C', '#FF6B5B', '#fff'][i % 3]}"/>`).join('')}</g>
    `, sky('bg' + u, '#7FD3FF', '#FFE3F1'));
  },
  camel(u){
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      <circle cx="80" cy="60" r="30" fill="#FFF3B0"/>
      <path d="M0 184 C 100 160, 200 196, 300 176 C 350 166, 380 172, 400 168 L400 260 L0 260Z" fill="#F2B866"/>
      <path d="M0 222 C 120 206, 240 232, 400 214 L400 260 L0 260Z" fill="#E09A45"/>
      ${palm(350, 196, .7)}${palm(30, 214, .5)}
      <g transform="translate(196 196)">
        <ellipse cx="0" cy="40" rx="86" ry="10" fill="#0002"/>
        <g fill="#C98B4E"><rect x="-54" y="-6" width="14" height="46" rx="6"/><rect x="-26" y="-6" width="14" height="46" rx="6"/><rect x="20" y="-6" width="14" height="46" rx="6"/><rect x="46" y="-6" width="14" height="46" rx="6"/></g>
        <path d="M-66 -8 C -66 -50, -36 -76, -14 -52 C 0 -80, 40 -76, 46 -40 C 64 -40, 70 -20, 66 -4 C 30 8, -40 8, -66 -8Z" fill="#DDA15E"/>
        <path d="M-40 -66 c 8 -10 22 -6 24 6" fill="#FF6B5B"/><rect x="-58" y="-40" width="96" height="14" rx="7" fill="#FF6B5B"/><rect x="-58" y="-40" width="96" height="5" fill="#FFC93C"/>
        <path d="M60 -16 C 76 -30, 80 -66, 92 -84" stroke="#DDA15E" stroke-width="20" stroke-linecap="round" fill="none"/>
        <ellipse cx="104" cy="-90" rx="24" ry="16" fill="#DDA15E"/><ellipse cx="120" cy="-84" rx="10" ry="8" fill="#E9B97A"/><circle cx="100" cy="-96" r="4.5" fill="#4A2A12"/><circle cx="101.5" cy="-97.5" r="1.4" fill="#fff"/><path d="M90 -104 l-6 -10 l10 4z" fill="#C98B4E"/><path d="M114 -80 q6 4 12 0" stroke="#7a4a1d" stroke-width="2" fill="none"/>
      </g>
      <g transform="translate(110 236)">${[0, 1, 2].map(i => `<g transform="translate(${i * 28 - 28} 0) rotate(${i * 20 - 20})"><ellipse rx="10" ry="14" fill="#7a3410"/><ellipse cx="-3" cy="-5" rx="3" ry="5" fill="#b8642a"/></g>`).join('')}</g>
      <g transform="translate(320 56)"><path d="M-40 0 a40 30 0 1 1 80 0 a40 30 0 1 1 -80 0z" fill="#fff"/><path d="M-10 26 l-10 16 l22 -12z" fill="#fff"/><text y="10" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="30" fill="#C97434">٣ + ٤</text></g>
    `, sky('bg' + u, '#FFB86B', '#FFE7B3'));
  },
  english(u){
    const nodes = [[60, 200], [130, 150], [210, 176], [280, 120], [340, 64]];
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      ${cloud(80, 50, .9)}${cloud(250, 40, .7, .8)}
      <path d="M0 230 C 120 210, 260 240, 400 220 L400 260 L0 260Z" fill="#5ED37E"/>
      <path d="M60 200 C 90 170, 100 150, 130 150 S 190 186, 210 176 S 250 120, 280 120 S 330 80, 340 64" stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round" stroke-dasharray="1 24"/>
      ${nodes.map(([x, y], i) => `<g><ellipse cx="${x}" cy="${y + 10}" rx="24" ry="7" fill="#0002"/><circle cx="${x}" cy="${y}" r="22" fill="${i < 3 ? '#FFC93C' : i === 3 ? '#0E7C7B' : '#C9CCE0'}"/><circle cx="${x}" cy="${y - 4}" r="22" fill="${i < 3 ? '#FFD95E' : i === 3 ? '#14A3A1' : '#E1E3F0'}"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="20" fill="${i === 3 ? '#fff' : '#7a5200'}">${'١٢٣٤٥'[i]}</text>${i < 3 ? `<path d="M${x - 12} ${y - 30} l5 -12 l7 8 l7 -8 l5 12z" fill="#FFB800"/>` : ''}</g>`).join('')}
      <g transform="translate(340 64)"><path d="M0 -26 v-30" stroke="#4A2A12" stroke-width="3"/><path d="M2 -56 h28 l-7 8 l7 8 h-28z" fill="#FF6B5B"/></g>
      ${star(40, 40, 9, '#fff')}${spark(180, 90, 7)}
    `, sky('bg' + u, '#8EE3FF', '#E6FFF0'));
  },
  puzzle(u){
    const gear = (x, y, r, c) => { let d = ''; for (let i = 0; i < 16; i++){ const a = Math.PI / 8 * i, rr = i % 2 ? r : r * .82; d += `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)} `; } return `<polygon points="${d}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .32}" fill="#2a3557"/>`; };
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      ${gear(74, 70, 46, '#FFD76A')}${gear(140, 40, 30, '#FF9F5A')}${gear(336, 84, 40, '#7DD3FC')}
      <rect x="40" y="128" width="320" height="86" rx="18" fill="#2a3557"/><rect x="40" y="128" width="320" height="14" rx="7" fill="#3b4a78"/>
      ${[['#3b82f6', 'I'], ['#14A3A1', 'can'], ['#ef4444', 'read'], ['#10b981', 'books']].map(([c, t], i) => `<g transform="translate(${62 + i * 74} 150)"><rect width="66" height="46" rx="10" fill="${c}"/><rect width="66" height="10" rx="5" fill="#fff" opacity=".25"/><text x="33" y="32" text-anchor="middle" font-family="Baloo Bhaijaan 2,Tajawal,sans-serif" font-weight="800" font-size="20" fill="#fff">${t}</text></g>`).join('')}
      ${[['#f97316', 'الماء'], ['#ec4899', '٧ × ٨'], ['#eab308', 'يتبخر']].map(([c, t], i) => `<g transform="translate(${92 + i * 86} 226) rotate(${i * 6 - 6})"><rect x="-38" y="-18" width="76" height="40" rx="10" fill="${c}"/><text y="10" text-anchor="middle" font-family="Baloo Bhaijaan 2,Tajawal,sans-serif" font-weight="800" font-size="18" fill="#fff">${t}</text></g>`).join('')}
      ${spark(250, 40, 9, '#fff')}${spark(206, 90, 6, '#FFD76A')}
    `, sky('bg' + u, '#1FA5C9', '#4A2A12'));
  },
  spell(u){
    const tiles = [['أ', '#FF6B5B', -8], ['ب', '#FFC93C', 6], ['C', '#2EC4F1', -4], ['ت', '#3DD68C', 8], ['A', '#E58A3C', -6]];
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      ${tiles.map(([t, c, r], i) => `<g transform="translate(${60 + i * 70} ${74 + (i % 2) * 26}) rotate(${r})"><rect x="-30" y="-30" width="60" height="64" rx="14" fill="#0002" transform="translate(0 6)"/><rect x="-30" y="-30" width="60" height="64" rx="14" fill="${c}"/><rect x="-30" y="-30" width="60" height="16" rx="8" fill="#fff" opacity=".3"/><text y="18" text-anchor="middle" font-family="Baloo Bhaijaan 2,Tajawal,sans-serif" font-weight="800" font-size="40" fill="#fff">${t}</text></g>`).join('')}
      ${[0, 1, 2, 3, 4].map(i => `<rect x="${78 + i * 52}" y="176" width="44" height="52" rx="10" fill="#ffffff" opacity="${i < 2 ? 1 : .45}" stroke="#fff" stroke-width="3" stroke-dasharray="${i < 2 ? '' : '6 5'}"/>`).join('')}
      <g font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="30" text-anchor="middle" fill="#0E7C7B"><text x="100" y="213">ق</text><text x="152" y="213">ل</text></g>
      ${spark(350, 190, 9)}${spark(40, 200, 7)}${star(360, 40, 9, '#FFE066')}
    `, sky('bg' + u, '#C084FC', '#0B6766'));
  },
  lab(u){
    const flask = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 -60 h24 v34 l34 58 a10 10 0 0 1 -9 15 h-74 a10 10 0 0 1 -9 -15 l34 -58z" fill="#ffffffcc"/><path d="M-26 6 h52 l14 24 a10 10 0 0 1 -9 15 h-62 a10 10 0 0 1 -9 -15z" fill="${c}"/><rect x="-16" y="-66" width="32" height="10" rx="4" fill="#fff"/><circle cx="-6" cy="22" r="5" fill="#fff" opacity=".6"/><circle cx="10" cy="30" r="3" fill="#fff" opacity=".6"/></g>`;
    return svg(`
      <rect width="400" height="260" fill="url(#bg${u})"/>
      <rect x="0" y="206" width="400" height="54" fill="#155e63"/><rect x="0" y="200" width="400" height="10" fill="#1f8a8f"/>
      ${flask(110, 150, 1.1, '#3DD68C')}${flask(210, 140, 1.3, '#FF6B5B')}${flask(306, 156, 1, '#2EC4F1')}
      <g fill="#fff" opacity=".8"><circle cx="210" cy="50" r="8"/><circle cx="224" cy="30" r="5"/><circle cx="198" cy="22" r="4"/><circle cx="110" cy="72" r="5"/><circle cx="306" cy="84" r="5"/></g>
      <g transform="translate(340 46)" fill="none" stroke="#FFE066" stroke-width="3"><ellipse rx="26" ry="10"/><ellipse rx="26" ry="10" transform="rotate(60)"/><ellipse rx="26" ry="10" transform="rotate(-60)"/><circle r="5" fill="#FFE066"/></g>
      ${spark(50, 60, 8)}${spark(150, 40, 6, '#FFE066')}
    `, sky('bg' + u, '#2DD4BF', '#0E7490'));
  }
};
SCENES['falcon-en'] = SCENES.falcon;

SCENES.detective = u => svg(`
  <rect width="400" height="260" fill="url(#bg${u})"/>
  <g transform="rotate(-4 200 130)"><rect x="70" y="60" width="200" height="150" rx="12" fill="#F6E7C8" stroke="#3B2A12" stroke-width="4"/><rect x="88" y="44" width="70" height="22" rx="6" fill="#C98A3A"/>
  ${['?','?','?','?'].map((c,i) => `<rect x="${96 + i*42}" y="92" width="34" height="44" rx="8" fill="#fff" stroke="#C98A3A" stroke-width="3" stroke-dasharray="5 4"/><text x="${113 + i*42}" y="124" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="24" fill="#0B6766">${i === 0 ? 'c' : c}</text>`).join('')}
  <rect x="96" y="152" width="150" height="10" rx="5" fill="#E2C99A"/><rect x="96" y="170" width="110" height="10" rx="5" fill="#E2C99A"/></g>
  <g transform="translate(290 150)"><circle r="46" fill="#ffffff55" stroke="#2A1708" stroke-width="10"/><circle r="46" fill="none" stroke="#FFC93C" stroke-width="4"/><path d="M32 32l40 40" stroke="#2A1708" stroke-width="16" stroke-linecap="round"/><path d="M-18 -20q10-12 26-10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>
  ${star(50, 40, 10)}${spark(360, 40, 8, '#FFE066')}${spark(40, 220, 6)}
`, sky('bg' + u, '#4B2E83', '#2E1A0C'));
SCENES.treasure = u => svg(`
  <rect width="400" height="260" fill="url(#bg${u})"/>
  <path d="M60 140c0-60 80-95 150-90s145 30 135 95-75 100-155 100S60 205 60 140z" fill="#F5D38E"/>
  <path d="M120 170q40-20 80 0t80-6" stroke="#C0392B" stroke-width="5" fill="none" stroke-dasharray="6 10" stroke-linecap="round"/>
  <text x="284" y="176" text-anchor="middle" font-family="Baloo Bhaijaan 2" font-weight="800" font-size="34" fill="#C0392B">✕</text>
  <g transform="translate(150 110)"><path d="M0 50q-4-30 4-50" stroke="#8A5F38" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M4 0q-30-8-44 10q22-4 44-10zM4 0q30-10 48 4q-26 0-48-4zM4 0q-14-22-36-22q18 8 36 22z" fill="#2FA36B"/></g>
  <g transform="translate(240 150) scale(1.4)"><rect x="4" y="18" width="52" height="28" rx="5" fill="#9B5E2A" stroke="#3B2A12" stroke-width="3"/><path d="M4 22q0-16 26-16t26 16z" fill="#FFC93C" stroke="#3B2A12" stroke-width="3"/><rect x="25" y="22" width="10" height="12" rx="2" fill="#FFC93C" stroke="#3B2A12" stroke-width="2"/></g>
  ${spark(330, 140, 9, '#FFE066')}${spark(220, 130, 6, '#fff')}${cloud(330, 40, .7)}
`, sky('bg' + u, '#5ED0F5', '#1E8FC2'));
SCENES.memory = u => svg(`
  <rect width="400" height="260" fill="url(#bg${u})"/>
  ${[[40,56,-8,'#14A3A1','؟'],[124,40,4,'#fff','٢٠'],[208,52,-3,'#14A3A1','؟'],[292,38,7,'#FF9156','٥ × ٤']].map(([x,y,r,c,t]) => `<g transform="rotate(${r} ${x+38} ${y+52})"><rect x="${x}" y="${y}" width="76" height="104" rx="14" fill="${c}" stroke="#2A1708" stroke-width="4"/><text x="${x+38}" y="${y+64}" text-anchor="middle" font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800" font-size="${t.length > 2 ? 20 : 34}" fill="${c === '#fff' ? '#EA6A2A' : '#fff'}">${t}</text></g>`).join('')}
  <path d="M168 96 q20 -26 40 0" stroke="#FFE066" stroke-width="5" fill="none" stroke-dasharray="6 6"/>
  <g transform="translate(200 196)"><rect x="-120" y="0" width="76" height="40" rx="10" fill="#3DD68C" stroke="#2A1708" stroke-width="4"/><text x="-82" y="29" text-anchor="middle" font-family="Baloo Bhaijaan 2" font-weight="800" font-size="24" fill="#fff">✓</text><rect x="44" y="0" width="76" height="40" rx="10" fill="#3DD68C" stroke="#2A1708" stroke-width="4"/><text x="82" y="29" text-anchor="middle" font-family="Baloo Bhaijaan 2" font-weight="800" font-size="24" fill="#fff">✓</text></g>
  ${star(350, 196, 12)}${spark(30, 200, 8, '#FFE066')}${spark(190, 30, 7)}
`, sky('bg' + u, '#E58A3C', '#0B6766'));
SCENES.tower = u => svg(`
  <rect width="400" height="260" fill="url(#bg${u})"/>
  <circle cx="330" cy="54" r="26" fill="#FFD54A"/>${cloud(80, 60, .9)}${cloud(250, 40, .6)}
  <path d="M0 210 h400 v50 h-400z" fill="#E0A458"/>
  <path d="M20 210 v-40 h30 v-20 h20 v60 M300 210 v-50 h26 v50 M340 210 v-30 h30 v30" fill="#7A9CC6" opacity=".5"/>
  ${['#FFC93C','#2EC4F1','#FF6B9A','#3DD68C','#E58A3C'].map((c,i) => `<g><rect x="150" y="${178 - i*30}" width="100" height="32" rx="5" fill="${c}" stroke="#2A1708" stroke-width="4"/><rect x="166" y="${186 - i*30}" width="12" height="14" rx="3" fill="#FFF3C4" stroke="#2A1708" stroke-width="2"/><rect x="194" y="${186 - i*30}" width="12" height="14" rx="3" fill="#FFF3C4" stroke="#2A1708" stroke-width="2"/><rect x="222" y="${186 - i*30}" width="12" height="14" rx="3" fill="#FFF3C4" stroke="#2A1708" stroke-width="2"/></g>`).join('')}
  <g transform="translate(150 10) rotate(-8)"><rect x="0" y="20" width="100" height="30" rx="5" fill="#FF8A3D" stroke="#2A1708" stroke-width="4"/><path d="M50 20 v-20" stroke="#2A1708" stroke-width="3"/></g>
  <path d="M290 0 v40 M200 4 h90" stroke="#FFC93C" stroke-width="6"/>
  ${spark(110, 120, 8, '#fff')}${spark(290, 110, 7, '#FFE066')}
`, sky('bg' + u, '#7FD3FF', '#C9ECFF'));
SCENES.code = u => svg(`
  <rect width="400" height="260" fill="url(#bg${u})"/>
  <g transform="translate(40 30)">${Array.from({length:20}, (_, i) => `<rect x="${(i%5)*44}" y="${Math.floor(i/5)*44}" width="40" height="40" rx="8" fill="${[3,8,13].includes(i) ? '#B08050' : '#FBE3B4'}"/>`).join('')}
    <path d="M22 154 V110 H110 V66 H198" stroke="#3DD68C" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="2 14"/>
    <text x="198" y="78" text-anchor="middle" font-size="30">🌴</text><circle cx="22" cy="154" r="15" fill="#C8834A" stroke="#2A1708" stroke-width="3"/></g>
  <g transform="translate(286 40)" font-family="Baloo Bhaijaan 2,sans-serif" font-weight="800">
    ${[['#0E7C7B','↑'],['#EA6A2A','×٢'],['#0E7C7B','→'],['#0E7C7B','↑']].map(([c,t],i) => `<rect x="0" y="${i*44}" width="84" height="36" rx="10" fill="${c}" stroke="#2A1708" stroke-width="3"/><text x="42" y="${i*44 + 27}" text-anchor="middle" font-size="24" fill="#fff">${t}</text>`).join('')}
  </g>
  ${spark(270, 230, 8, '#FFE066')}${star(360, 230, 10)}
`, sky('bg' + u, '#5EE0A0', '#0E8F58'));


// art(gameId, rootPath) → an SVG string
// غلاف كل لعبة بالشكل الجديد (رسومات عالم الجزر) — وإذا ما له غلاف نرجع للرسمة القديمة
const COV = {runner:'runner',quiz:'quiz',balloons:'balloons',camel:'camel',treasure:'treasure',tower:'tower',teams:'teams',race:'race',falcon:'falcon','falcon-en':'falcon',english:'english',path:'english',puzzle:'puzzle',spell:'spell',detective:'detective',memory:'memory',workshop:'workshop',code:'code',town:'town',lab:'lab'};
export const art = (id, root = '../') => COV[id] ? `<img class="dmt-cover" src="/world/a/cover_${COV[id]}.webp" alt="" loading="lazy" decoding="async">` : (SCENES[id] || SCENES.quiz)(++UID + '_' + id.replace(/\W/g, ''), root);