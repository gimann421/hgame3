// All art is drawn in code as SVG, with soft gradients, outlines and highlights.
const mixHex = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const dk = (c, t = 0.4) => mixHex(c, '#3a1f14', t);
const lt = (c, t = 0.4) => mixHex(c, '#ffffff', t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// gradient helper: every gradient gets a page-wide unique id
let GID = 0;
function defs() {
  const arr = [];
  return {
    lin(c1, c2, x1 = 0, y1 = 0, x2 = 0, y2 = 1) { const id = 'g' + (++GID); arr.push(`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`); return `url(#${id})`; },
    rad(c1, c2, cx = 0.4, cy = 0.35, r = 0.75) { const id = 'g' + (++GID); arr.push(`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`); return `url(#${id})`; },
    out() { return `<defs>${arr.join('')}</defs>`; }
  };
}

// ---------- the baker (bust) ----------
function drawBaker(b, mood) {
  const D = defs();
  const skin = SKINS[b.skin] || SKINS[1], hc = HAIR_COLORS[b.hairColor] || HAIR_COLORS[2];
  const shirt = PALETTE[b.shirt] || PALETTE[6], apron = PALETTE[b.apron] || PALETTE[1], hat = PALETTE[b.hatColor] || '#ffffff';
  const eye = EYES[b.eyes] || EYES[0];
  const hs = HAIR_STYLES.some(h => h.id === b.hair) ? b.hair : 'short';
  const skinG = D.rad(lt(skin, 0.28), skin, 0.4, 0.3, 0.8), skinD = dk(skin, 0.28);
  const hairG = D.lin(lt(hc, 0.12), dk(hc, 0.25)), hairO = dk(hc, 0.5);
  const hl = `stroke="${lt(hc, 0.5)}" stroke-width="5" stroke-linecap="round" fill="none" opacity=".65"`;
  const ho = `stroke="${hairO}" stroke-width="2.4" stroke-linejoin="round"`;
  let back = '', front = '';
  const cap = `<path d="M53 102 Q48 42 100 40 Q152 42 147 102 Q142 72 100 68 Q58 72 53 102 Z" fill="${hairG}" ${ho}/><path d="M66 78 Q78 54 108 50" ${hl}/>`;
  if (hs === 'long') { back = `<path d="M50 102 Q44 34 100 32 Q156 34 150 102 L158 198 Q100 216 42 198 Z" fill="${hairG}" ${ho}/><path d="M58 130 L54 190 M142 130 L146 190" stroke="${hairO}" stroke-width="2" opacity=".3"/>`; front = cap; }
  else if (hs === 'bob') { back = `<path d="M50 102 Q44 34 100 32 Q156 34 150 102 L152 154 Q100 168 48 154 Z" fill="${hairG}" ${ho}/>`; front = cap; }
  else if (hs === 'pony') { back = `<path d="M132 62 Q200 64 180 160 Q164 128 142 108 Z" fill="${hairG}" ${ho}/><path d="M158 84 Q176 100 172 138" ${hl}/><ellipse cx="140" cy="76" rx="7" ry="9" fill="${PALETTE[1]}" stroke="${dk(PALETTE[1], .3)}" stroke-width="2"/>`; front = cap; }
  else if (hs === 'bun') { back = `<circle cx="100" cy="34" r="22" fill="${hairG}" ${ho}/><path d="M88 26 Q96 18 108 22" ${hl}/>`; front = cap; }
  else if (hs === 'braids') {
    for (let i = 0; i < 5; i++) { back += `<circle cx="48" cy="${114 + i * 17}" r="${10.5 - i * 0.8}" fill="${hairG}" ${ho}/><circle cx="152" cy="${114 + i * 17}" r="${10.5 - i * 0.8}" fill="${hairG}" ${ho}/>`; }
    back += `<circle cx="48" cy="200" r="5" fill="${PALETTE[1]}"/><circle cx="152" cy="200" r="5" fill="${PALETTE[1]}"/>`; front = cap;
  } else if (hs === 'curly') {
    for (let a = 150; a <= 390; a += 20) { const r = a * Math.PI / 180; back += `<circle cx="${(100 + Math.cos(r) * 47).toFixed(1)}" cy="${(98 + Math.sin(r) * 47).toFixed(1)}" r="16" fill="${hairG}" ${ho}/>`; }
    front = `<path d="M55 98 Q55 64 100 62 Q145 64 145 98 Q130 80 100 80 Q70 80 55 98 Z" fill="${hairG}"/><path d="M70 74 Q84 62 106 62" ${hl}/>`;
  } else if (hs === 'spiky') { front = cap + `<path d="M53 94 L56 44 L75 68 L84 30 L100 64 L116 30 L125 68 L144 44 L147 94 Z" fill="${hairG}" ${ho}/>`; }
  else front = cap;
  const neck = D.lin(dk(skin, 0.3), skin, 0, 0, 0, 1);
  const edge = `stroke="${dk('#c9b79c', 0.3)}" stroke-width="2.2" stroke-linejoin="round"`;
  let hatSvg = '';
  const hg = D.lin(lt(hat, 0.15), dk(hat, hat === '#ffffff' ? 0.1 : 0.2)), ho2 = `stroke="${dk(hat, 0.38)}" stroke-width="2.4" stroke-linejoin="round"`;
  if (b.hat === 'chef') hatSvg = `<g fill="${hg}" ${ho2}><circle cx="68" cy="36" r="21"/><circle cx="132" cy="36" r="21"/><circle cx="100" cy="26" r="27"/><rect x="60" y="40" width="80" height="28" rx="7"/></g><path d="M78 44 V64 M100 44 V64 M122 44 V64" stroke="${dk(hat, 0.2)}" stroke-width="2" opacity=".35"/><path d="M82 18 Q96 8 112 14" ${hl.replace(lt(hc, 0.5), '#fff')}/>`;
  else if (b.hat === 'beret') hatSvg = `<g fill="${hg}" ${ho2}><ellipse cx="106" cy="56" rx="52" ry="20" transform="rotate(-8 106 56)"/><circle cx="124" cy="37" r="6.5"/></g><path d="M70 52 Q90 40 118 42" ${hl.replace(lt(hc, 0.5), '#fff')}/>`;
  else if (b.hat === 'bandana') hatSvg = `<g fill="${hg}" ${ho2}><path d="M52 80 Q100 54 148 80 L148 94 Q100 70 52 94 Z"/><path d="M148 84 L172 68 L168 98 Z"/></g><g fill="#fff" opacity=".6"><circle cx="76" cy="78" r="2.6"/><circle cx="100" cy="72" r="2.6"/><circle cx="124" cy="78" r="2.6"/></g>`;
  else if (b.hat === 'cap') hatSvg = `<g fill="${hg}" ${ho2}><path d="M52 80 Q54 32 100 32 Q146 32 148 80 Z"/><path d="M94 74 Q142 68 176 84 Q142 94 94 86 Z"/></g><circle cx="100" cy="34" r="4" fill="${dk(hat, 0.25)}"/>`;
  // face
  const irisG = D.rad(lt(eye, 0.3), eye, 0.5, 0.3, 0.8), lash = dk(hc, 0.4);
  const eyeAt = x => `<ellipse cx="${x}" cy="105" rx="8.5" ry="10" fill="#fff" stroke="${dk(eye, 0.2)}" stroke-width="1"/><ellipse cx="${x}" cy="106.5" rx="6.6" ry="8" fill="${irisG}"/><ellipse cx="${x}" cy="106.5" rx="3.6" ry="4.4" fill="#1a1110"/><circle cx="${x - 2.4}" cy="102.6" r="2.7" fill="#fff"/><circle cx="${x + 2.4}" cy="110" r="1.2" fill="#fff"/><path d="M${x - 9} 99.5 Q${x} 93 ${x + 9} 99.5" fill="none" stroke="${lash}" stroke-width="2.4" stroke-linecap="round"/>`;
  const brow = dk(hc, 0.3), sad = mood === 'sad', ok = mood === 'ok';
  let face = eyeAt(83) + eyeAt(117);
  face += `<path d="M71 90 Q83 84 94 89 M106 89 Q117 84 129 90" fill="none" stroke="${brow}" stroke-width="3" stroke-linecap="round"/>`;
  const blush = D.rad('#ff6f86', 'rgba(255,111,134,0)', 0.5, 0.5, 0.5), bo = b.extra === 'blush' ? 1 : 0.55;
  face += `<circle cx="72" cy="122" r="11" fill="${blush}" opacity="${bo}"/><circle cx="128" cy="122" r="11" fill="${blush}" opacity="${bo}"/>`;
  face += `<path d="M98 117 Q100 121 103 117" fill="none" stroke="${skinD}" stroke-width="2.4" stroke-linecap="round"/>`;
  face += sad ? `<path d="M89 134 Q100 125 111 134" fill="none" stroke="#8a2f3f" stroke-width="4" stroke-linecap="round"/>`
    : ok ? `<path d="M90 130 L110 130" stroke="#8a2f3f" stroke-width="4" stroke-linecap="round"/>`
    : `<path d="M85 125 Q100 144 115 125 Q100 130 85 125 Z" fill="#a8374b" stroke="#8a2f3f" stroke-width="2.2" stroke-linejoin="round"/><path d="M92 134 Q100 140 108 134 Q100 130 92 134Z" fill="#ff8a95"/><path d="M89 126 Q100 130 111 126 L110 128.5 Q100 132 90 128.5Z" fill="#fff"/>`;
  if (b.extra === 'freckles') face += [[80, 118], [87, 121], [74, 122], [120, 118], [113, 121], [126, 122]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="1.7" fill="#9a5b3a" opacity=".7"/>`).join('');
  if (b.extra === 'mustache') face += `<path d="M100 120 Q86 111 74 123 Q88 127 100 121 Q112 127 126 123 Q114 111 100 120 Z" fill="${hairG}" ${ho}/>`;
  if (b.extra === 'glasses') face += `<g fill="rgba(170,225,255,.22)" stroke="#37474f" stroke-width="3.2"><circle cx="83" cy="105" r="16"/><circle cx="117" cy="105" r="16"/></g><path d="M99 104 L101 104" stroke="#37474f" stroke-width="3.2"/><path d="M73 98 Q78 94 84 94" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".8"/>`;
  const shirtG = D.lin(lt(shirt, 0.2), dk(shirt, 0.22)), apronG = D.lin(lt(apron, 0.3), apron === '#ffffff' ? '#e6dcc9' : dk(apron, 0.12));
  return `<svg viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg">${D.out()}
    <path d="M20 252 Q22 170 100 164 Q178 170 180 252 Z" fill="${shirtG}" stroke="${dk(shirt, 0.45)}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M36 200 Q34 226 40 250 M164 200 Q166 226 160 250" stroke="${dk(shirt, 0.3)}" stroke-width="2.2" fill="none" opacity=".5" stroke-linecap="round"/>
    <rect x="88" y="136" width="24" height="34" rx="6" fill="${neck}"/>
    ${back}
    <ellipse cx="55" cy="108" rx="9" ry="11" fill="${skin}" stroke="${skinD}" stroke-width="2"/><ellipse cx="145" cy="108" rx="9" ry="11" fill="${skin}" stroke="${skinD}" stroke-width="2"/>
    <circle cx="55" cy="109" r="4" fill="${skinD}" opacity=".35"/><circle cx="145" cy="109" r="4" fill="${skinD}" opacity=".35"/>
    <ellipse cx="100" cy="102" rx="47" ry="45" fill="${skinG}" stroke="${skinD}" stroke-width="2.4"/>
    <path d="M70 140 Q100 152 130 140" stroke="${skinD}" stroke-width="3" fill="none" opacity=".25" stroke-linecap="round"/>
    <path d="M66 250 L73 190 Q100 204 127 190 L134 250 Z" fill="${apronG}" ${edge}/>
    <path d="M78 194 L85 166 M122 194 L115 166" stroke="${apron === '#ffffff' ? '#e9dfcc' : apron}" stroke-width="9" stroke-linecap="round"/><path d="M78 194 L85 166 M122 194 L115 166" stroke="${dk(apron, 0.3)}" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".5" transform="translate(3 0)"/>
    <rect x="86" y="216" width="28" height="22" rx="5" fill="${dk(apron, 0.1)}" opacity=".35"/><rect x="86" y="216" width="28" height="22" rx="5" fill="none" stroke="${dk(apron, 0.35)}" stroke-width="1.6" stroke-dasharray="4 3"/>
    ${face}${front}${hatSvg}</svg>`;
}

// ---------- customers ----------
function drawCustomer(c, mood) {
  const D = defs(), col = c.color, light = lt(col, 0.6), dkc = dk(col, 0.35);
  const furG = D.rad(lt(col, 0.35), col, 0.4, 0.3, 0.85), muzG = D.rad('#ffffff', light, 0.5, 0.3, 0.8), eo = `stroke="${dk(col, 0.5)}" stroke-width="2.4" stroke-linejoin="round"`;
  let ears = '';
  if (c.kind === 'bear') ears = `<circle cx="28" cy="32" r="17" fill="${furG}" ${eo}/><circle cx="92" cy="32" r="17" fill="${furG}" ${eo}/><circle cx="28" cy="33" r="9" fill="#ffc2cf"/><circle cx="92" cy="33" r="9" fill="#ffc2cf"/>`;
  else if (c.kind === 'cat') ears = `<path d="M16 58 Q14 20 26 8 Q42 18 52 36 Z" fill="${furG}" ${eo}/><path d="M104 58 Q106 20 94 8 Q78 18 68 36 Z" fill="${furG}" ${eo}/><path d="M24 46 Q24 26 28 20 Q38 28 42 38 Z" fill="#ffc2cf"/><path d="M96 46 Q96 26 92 20 Q82 28 78 38 Z" fill="#ffc2cf"/>`;
  else ears = `<ellipse cx="42" cy="20" rx="12" ry="28" fill="${furG}" ${eo} transform="rotate(-8 42 20)"/><ellipse cx="78" cy="20" rx="12" ry="28" fill="${furG}" ${eo} transform="rotate(8 78 20)"/><ellipse cx="42" cy="22" rx="6" ry="20" fill="#ffc2cf" transform="rotate(-8 42 20)"/><ellipse cx="78" cy="22" rx="6" ry="20" fill="#ffc2cf" transform="rotate(8 78 20)"/>`;
  const e = (x) => mood === 'love' ? `<path d="M${x - 8} 62 q4 -10 8 -3 q4 -7 8 3 q-8 12 -16 0Z" fill="#e0526b" stroke="#a82a45" stroke-width="1.5" stroke-linejoin="round"/>`
    : `<ellipse cx="${x}" cy="64" rx="8.5" ry="10" fill="#2b2b36"/><ellipse cx="${x - 2.6}" cy="60" rx="3.6" ry="4.2" fill="#fff"/><circle cx="${x + 3}" cy="68" r="1.8" fill="#fff" opacity=".9"/>`;
  const mouth = mood === 'sad' ? `<path d="M52 91 Q60 83 68 91" fill="none" stroke="${dkc}" stroke-width="3" stroke-linecap="round"/>`
    : mood === 'ok' ? `<path d="M52 88 L68 88" stroke="${dkc}" stroke-width="3" stroke-linecap="round"/>`
    : mood === 'love' ? `<path d="M48 82 Q60 102 72 82 Z" fill="#b83a52" stroke="#8a2540" stroke-width="2" stroke-linejoin="round"/><path d="M54 90 Q60 96 66 90 Q60 87 54 90Z" fill="#ff8a95"/>`
    : `<path d="M50 84 Q60 97 70 84" fill="none" stroke="${dkc}" stroke-width="3.2" stroke-linecap="round"/>`;
  const acc = ((c.name || 'x').charCodeAt(0) + (c.name || '').length) % 4;
  let a = '';
  if (acc === 0) a = `<g stroke="#a82a60" stroke-width="2" stroke-linejoin="round"><path d="M60 100 L44 92 L44 112 Z M60 100 L76 92 L76 112 Z" fill="#ff7aa8"/><circle cx="60" cy="100" r="5" fill="#ff4f8a"/></g>`;
  else if (acc === 1) a = `<g fill="rgba(180,225,255,.25)" stroke="#4a5560" stroke-width="3"><circle cx="42" cy="64" r="14"/><circle cx="78" cy="64" r="14"/></g><path d="M56 64 H64" stroke="#4a5560" stroke-width="3"/>`;
  else if (acc === 2) a = `<path d="M96 22 q6 -12 14 -4 q10 -4 8 8 q8 6 -2 12 q-6 8 -12 -2 q-12 0 -8 -14Z" fill="#ffd34d" stroke="#d99a1a" stroke-width="2" transform="translate(-6 8) scale(.8)"/><circle cx="96" cy="32" r="4" fill="#ff7a8a"/>`;
  return `<svg viewBox="0 0 120 112" xmlns="http://www.w3.org/2000/svg">${D.out()}${ears}<ellipse cx="60" cy="68" rx="47" ry="41" fill="${furG}" ${eo}/>
    <path d="M26 50 Q40 38 60 38" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".35"/>
    <ellipse cx="60" cy="84" rx="24" ry="17" fill="${muzG}"/>${e(42)}${e(78)}
    <ellipse cx="60" cy="75" rx="7" ry="5" fill="${dk(col, 0.55)}"/><ellipse cx="58" cy="73.5" rx="2.4" ry="1.4" fill="#fff" opacity=".7"/>${mouth}
    <circle cx="24" cy="80" r="8" fill="#ff7a8a" opacity=".35"/><circle cx="96" cy="80" r="8" fill="#ff7a8a" opacity=".35"/>${a}</svg>`;
}

// ---------- toppings (each drawn around 0,0, about 28 wide) ----------
const shreds = (a, b, c) => `<g><rect x="-10" y="-7" width="10" height="3.8" rx="1.9" fill="${a}" transform="rotate(25)"/><rect x="0" y="-1" width="10" height="3.8" rx="1.9" fill="${b}" transform="rotate(-30)"/><rect x="-7" y="4" width="10" height="3.8" rx="1.9" fill="${c}" transform="rotate(8)"/></g>`;
const SHRED_COL = { cheese: [['#fffbe9', '#e0c987'], ['#f7efcf', '#dcc27a'], ['#fff6d8', '#e3cb8a']], cheddar: [['#f8bf4a', '#b9730f'], ['#f2a626', '#b3680c'], ['#fbd067', '#c4820f']], cheeseblend: [['#fffbe9', '#e0c987'], ['#f5b834', '#b9730f'], ['#fdeaa0', '#d1a94a']] };
function cheeseShreds(id, seed, n, spread) {
  const R = rng(seed), cols = SHRED_COL[id] || SHRED_COL.cheese; let o = '', f = '';
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, d = Math.sqrt(R()) * spread, x = Math.cos(a) * d, y = Math.sin(a) * d, ang = R() * 6.283, L = 12 + R() * 7, bend = (R() - 0.5) * 12;
    const x2 = x + Math.cos(ang) * L, y2 = y + Math.sin(ang) * L, cx = (x + x2) / 2 - Math.sin(ang) * bend, cy = (y + y2) / 2 + Math.cos(ang) * bend, c = cols[i % cols.length];
    const dd = `M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    o += `<path d="${dd}" fill="none" stroke="${c[1]}" stroke-width="4.6" stroke-linecap="round"/>`; f += `<path d="${dd}" fill="none" stroke="${c[0]}" stroke-width="2.8" stroke-linecap="round"/>`;
  }
  return `<g stroke="none">${o}${f}</g>`;
}
function cheeseMelt(seed, n, spread) { // same strand layout as cheeseShreds, as path data
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, d = Math.sqrt(R()) * spread, x = Math.cos(a) * d, y = Math.sin(a) * d, ang = R() * 6.283, L = 12 + R() * 7, bend = (R() - 0.5) * 12;
    const x2 = x + Math.cos(ang) * L, y2 = y + Math.sin(ang) * L, cx = (x + x2) / 2 - Math.sin(ang) * bend, cy = (y + y2) / 2 + Math.cos(ang) * bend;
    out.push(`M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }
  return out;
}
const TOP_SVG = {
  pepperoni: () => `<circle r="13" fill="#d4453a"/><circle r="9" fill="none" stroke="#b02a22" stroke-width="1.2" opacity=".6"/><circle cx="-4" cy="-3" r="2.2" fill="#a62a22"/><circle cx="5" cy="2" r="2.2" fill="#a62a22"/><circle cx="-1" cy="7" r="1.8" fill="#a62a22"/><circle cx="6" cy="-7" r="1.4" fill="#e86a5e"/>`,
  mushroom: () => `<rect x="-4.5" y="1" width="9" height="12" rx="3.5" fill="#efdfc4"/><path d="M-15 3 Q-15 -14 0 -14 Q15 -14 15 3 Q0 7 -15 3 Z" fill="#f6ead6"/><path d="M-11 -2 Q0 -12 11 -2" fill="none" stroke="#d6bf98" stroke-width="2"/><circle cx="-5" cy="-5" r="2" fill="#dcc7a2"/><circle cx="6" cy="-3" r="1.6" fill="#dcc7a2"/>`,
  olive: () => `<circle r="10" fill="#33333f"/><circle r="4.2" fill="#f1e2a4" stroke="#2a2a33"/><circle cx="-5" cy="-5" r="1.6" fill="#6b6b7c"/>`,
  basil: () => `<path d="M0 -15 Q14 -4 0 15 Q-14 -4 0 -15Z" fill="#43a64e"/><path d="M0 -11 L0 12 M0 -3 L-5 -7 M0 3 L5 -1" stroke="#2c7d38" stroke-width="1.5" fill="none"/>`,
  pepper: () => `<path d="M-13 5 Q0 -13 13 5" fill="none" stroke="#3f8f33" stroke-width="8.5" stroke-linecap="round"/><path d="M-13 5 Q0 -13 13 5" fill="none" stroke="#69c455" stroke-width="5.5" stroke-linecap="round"/>`,
  cheese: () => cheeseShreds('cheese', 3, 6, 9),
  cheddar: () => cheeseShreds('cheddar', 4, 6, 9),
  cheeseblend: () => cheeseShreds('cheeseblend', 5, 6, 9),
  mozzslice: () => `<circle r="14" fill="#fffdf4"/><circle r="10" fill="none" stroke="#efe6c8" stroke-width="2"/><circle cx="-4" cy="3" r="2" fill="#f1ead2"/><circle cx="5" cy="-4" r="1.6" fill="#f1ead2"/>`,
  tomato: () => `<circle r="12.5" fill="#e0402f"/><circle r="8.5" fill="#f58472"/><g fill="#ffe3a8"><ellipse cx="-3.5" cy="-2" rx="1.7" ry="2.5"/><ellipse cx="3.5" cy="-2" rx="1.7" ry="2.5"/><ellipse cx="0" cy="4" rx="1.7" ry="2.5"/></g>`,
  ham: () => `<rect x="-14" y="-12" width="28" height="24" rx="8" fill="#f6a6a8"/><path d="M-8 -4 Q0 2 8 -4 M-8 4 Q0 9 8 4" fill="none" stroke="#e0838a" stroke-width="2"/>`,
  turkey: () => `<path d="M-14 -3 Q-14 -13 -2 -12 Q13 -13 14 -2 Q15 11 2 12 Q-13 13 -14 -3Z" fill="#f3d3b1"/><path d="M-7 -3 Q0 2 8 -3" fill="none" stroke="#dcae86" stroke-width="2"/>`,
  salami: () => `<circle r="13" fill="#b3342f"/><circle r="9.5" fill="none" stroke="#8b211f" stroke-width="1.2"/><g fill="#f4d9c8"><circle cx="-5" cy="-4" r="2"/><circle cx="5" cy="-2" r="1.8"/><circle cx="-1" cy="6" r="2"/><circle cx="6" cy="7" r="1.4"/></g>`,
  chicken: () => `<path d="M-14 2 Q-15 -11 -2 -12 Q13 -14 14 -1 Q15 11 1 12 Q-12 13 -14 2Z" fill="#d9a05b"/><g fill="#b9772f"><circle cx="-5" cy="-3" r="1.6"/><circle cx="4" cy="-5" r="1.4"/><circle cx="2" cy="4" r="1.8"/><circle cx="-6" cy="6" r="1.3"/><circle cx="8" cy="3" r="1.3"/></g>`,
  bacon: () => `<path d="M-15 -6 Q-8 -12 0 -6 T15 -6 V1 Q8 7 0 1 T-15 1 Z" fill="#c4473b"/><path d="M-15 1 Q-8 -5 0 1 T15 1 V8 Q8 14 0 8 T-15 8 Z" fill="#d9695a"/><path d="M-12 -3 Q-6 -7 0 -3 M0 4 Q6 0 12 4" fill="none" stroke="#f3c5b4" stroke-width="2"/>`,
  butter: () => `<rect x="-10" y="-10" width="20" height="20" rx="4" fill="#fff0a0"/><path d="M-6 -4 H6 M-6 2 H3" stroke="#f3d968" stroke-width="2" fill="none"/>`,
  banana: () => `<circle r="12.5" fill="#f9e7a0"/><circle r="7.5" fill="#fff6cf"/><circle cx="-2" cy="1" r="1" fill="#c9a24a"/><circle cx="3" cy="-2" r="1" fill="#c9a24a"/>`,
  doughleaf: () => `<path d="M-14 6 Q-12 -12 4 -14 Q14 -4 6 10 Q-6 16 -14 6Z" fill="#f8d890"/><path d="M-12 8 L8 -10 M-4 2 L-4 -5 M2 -3 L-5 -3 M-6 6 L2 6 M1 -2 L8 -3" stroke="#b9843f" stroke-width="1.5" fill="none"/>`,
  doughheart: () => `<path d="M0 12 C-18 2 -14 -12 -6 -12 C-2 -12 0 -9 0 -7 C0 -9 2 -12 6 -12 C14 -12 18 2 0 12Z" fill="#f8d890"/><path d="M-8 -6 Q-5 -9 -2 -7" stroke="#f6d9a2" stroke-width="2" fill="none"/>`,
  doughstar: () => `<path d="M0 -14 L4 -4.5 L14 -4 L6.5 2.5 L9 12.5 L0 7 L-9 12.5 L-6.5 2.5 L-14 -4 L-4 -4.5Z" fill="#f8d890"/>`,
  whip: () => { let d = ''; for (let q = 0; q <= 80; q++) { const t = q / 80 * 6.283, r = 13 + 1.5 * Math.cos(t * 9); d += (q ? 'L' : 'M') + (Math.cos(t) * r).toFixed(1) + ' ' + (Math.sin(t) * r).toFixed(1); } let rg = ''; for (let i = 0; i < 9; i++) { const t = i / 9 * 6.283; rg += `<path d="M${(Math.cos(t) * 12.5).toFixed(1)} ${(Math.sin(t) * 12.5).toFixed(1)} Q${(Math.cos(t + 0.5) * 8.5).toFixed(1)} ${(Math.sin(t + 0.5) * 8.5).toFixed(1)} ${(Math.cos(t + 0.9) * 4.5).toFixed(1)} ${(Math.sin(t + 0.9) * 4.5).toFixed(1)}" fill="none" stroke="#e3d8c2" stroke-width="1.5" stroke-linecap="round"/>`; } return `<path d="${d}" fill="#fffdf8"/>${rg}<circle r="3.2" fill="#f4ecdb" stroke="#e3d8c2" stroke-width="1"/>`; },
  cheeseslice: () => `<rect x="-14" y="-14" width="28" height="28" rx="3" fill="#ffd54f" transform="rotate(8)"/><circle cx="-4" cy="-3" r="2.8" fill="#eeb024"/><circle cx="6" cy="6" r="2.2" fill="#eeb024"/><circle cx="7" cy="-7" r="1.6" fill="#eeb024"/>`,
  lettuce: () => `<path d="M-15 4 Q-18 -6 -9 -9 Q-5 -16 2 -10 Q11 -15 14 -5 Q20 3 11 9 Q3 14 -6 10 Q-13 12 -15 4Z" fill="#8fd35c"/><path d="M-9 3 Q0 -6 10 2" fill="none" stroke="#63a73a" stroke-width="1.8"/>`,
  cucumber: () => `<circle r="13" fill="#6fae4c"/><circle r="9.5" fill="#d2ebab"/><g fill="#a6d07a"><circle cx="-3" cy="-2" r="1.7"/><circle cx="3" cy="2" r="1.7"/><circle cx="1" cy="-5.5" r="1.5"/><circle cx="-3" cy="5" r="1.5"/></g>`,
  salmon: () => `<rect x="-15" y="-10" width="30" height="20" rx="9" fill="#ff8a65"/><path d="M-10 -5 L5 6 M-3 -9 L12 2 M-13 1 L-2 9" stroke="#ffd7c8" stroke-width="2.4" stroke-linecap="round"/>`,
  avocado: () => `<ellipse rx="15" ry="11" fill="#6f9a2e"/><ellipse rx="12" ry="8.5" fill="#c9e48f"/><ellipse rx="5" ry="3.5" fill="#d9ef9f"/>`,
  shrimp: () => `<path d="M-12 7 Q-15 -11 2 -11 Q15 -9 11 7" fill="none" stroke="#e8705e" stroke-width="10" stroke-linecap="round"/><path d="M-12 7 Q-15 -11 2 -11 Q15 -9 11 7" fill="none" stroke="#ff9a8a" stroke-width="7" stroke-linecap="round"/><path d="M-10 -1 L-4 -9 M0 -8 L4 -1" stroke="#ffd7cf" stroke-width="2"/>`,
  egg: () => `<rect x="-14" y="-10" width="28" height="20" rx="5" fill="#ffd54f"/><path d="M-14 -3 H14 M-14 4 H14" stroke="#eeb12a" stroke-width="1.8"/>`,
  meatball: () => `<circle r="12.5" fill="#8b4a2b"/><circle cx="-4" cy="-4" r="2.2" fill="#ab683f"/><circle cx="4" cy="3" r="2.2" fill="#6a341b"/><circle cx="-2" cy="6" r="1.7" fill="#ab683f"/>`,
  parmesan: () => `<g fill="#fffdf2"><circle cx="-6" cy="-3" r="2.8"/><circle cx="5" cy="-5" r="2.4"/><circle cx="1" cy="5" r="2.8"/></g>`,
  strawberry: () => `<path d="M-13 -6 Q0 -13 13 -6 Q9 9 0 14 Q-9 9 -13 -6Z" fill="#ea3a52"/><path d="M-7 -9 L-3 -14 L0 -10 L3 -14 L7 -9 L0 -5Z" fill="#4caf50"/><g fill="#ffe7a8"><circle cx="-5" cy="-1" r="1.2"/><circle cx="4" cy="0" r="1.2"/><circle cx="0" cy="5" r="1.2"/><circle cx="-3" cy="7" r="1"/></g>`,
  blueberry: () => `<circle r="9.5" fill="#4a5bd6"/><path d="M-3.5 -3 L0 -6.5 L3.5 -3 L0 0Z" fill="#2a37a1"/><circle cx="-3" cy="-3" r="1.7" fill="#9aa5f5"/>`,
  cherry: () => `<path d="M2 -4 Q8 -17 15 -15" fill="none" stroke="#5a8f3a" stroke-width="2.6" stroke-linecap="round"/><circle cy="3" r="9.5" fill="#d81b3c"/><circle cx="-3" cy="0" r="2.6" fill="#ff8aa0"/>`,
  chip: () => `<g fill="#5a3320"><path d="M-9 -3 L-3 -10 L1.5 -2Z"/><path d="M2 2 L9 -2 L8 7Z"/><path d="M-7 6 L-1 3 L-1 10Z"/></g>`,
  sprinkles: (v) => { const cols = ['#ff5d8f', '#ffd23f', '#3ec1d3', '#7bd36c', '#a77bff']; return [[-8, -4, 30], [5, -6, -40], [-3, 6, 80], [9, 5, 10]].map((p, i) => `<rect x="-4.5" y="-1.6" width="9" height="3.2" rx="1.6" fill="${cols[(i + (v || 0)) % 5]}" transform="translate(${p[0]} ${p[1]}) rotate(${p[2]})"/>`).join(''); },
  star: () => `<path d="M0 -13 L3.8 -4.4 L13 -4 L5.8 2 L8.2 12 L0 6.6 L-8.2 12 L-5.8 2 L-13 -4 L-3.8 -4.4Z" fill="#ffd23f" stroke="#e39a10" stroke-width="1.6"/>`,
  mint: () => `<path d="M0 -13 Q12 -4 0 13 Q-12 -4 0 -13Z" fill="#82dba4"/><path d="M0 -9 L0 10 M0 -2 L-4 -5 M0 3 L4 0" stroke="#4fae78" stroke-width="1.5" fill="none"/>`
};
const ROUNDISH = new Set(['pepperoni', 'olive', 'tomato', 'cucumber', 'meatball', 'blueberry', 'cherry', 'strawberry', 'egg', 'ham', 'avocado', 'salmon', 'mushroom', 'cheeseslice', 'mozzslice', 'salami', 'banana', 'turkey', 'chicken']);
const TOPSCALE = {};
const MELT_COL = { cheese: '#fbe9b0', cheddar: '#f1a928', cheeseblend: '#f5cf72' };
function topSvg(id, x, y, rot, s, v, heat) {
  const f = TOP_SVG[id]; if (!f) return '';
  const dust = DUST.has(id), sc = (s || 1) * (TOPSCALE[id] || 1);
  const m = 0;
  return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${sc.toFixed(3)})">` +
    `<ellipse cx="1.5" cy="3.2" rx="${dust ? 10 : 12}" ry="${dust ? 5 : 9.5}" fill="rgba(60,25,5,.2)"/>` +
    `<g transform="rotate(${(rot || 0).toFixed(0)})" stroke="rgba(70,30,10,.45)" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round" ${m > 0.3 ? 'opacity=".45"' : ''}>${f(v)}</g>` +
    (ROUNDISH.has(id) ? `<ellipse cx="-4" cy="-5" rx="4.6" ry="2.4" fill="#fff" opacity=".42" transform="rotate(-35 -4 -5)"/>` : '') + `</g>`;
}
function topIcon(id) { return `<svg viewBox="-17 -17 34 34" xmlns="http://www.w3.org/2000/svg"><g stroke="rgba(70,30,10,.45)" stroke-width="1.4" stroke-linejoin="round">${TOP_SVG[id] ? TOP_SVG[id](0) : ''}</g></svg>`; }

// ---------- the dish (300 x 300) ----------
// Pie top crusts (centered 150,150)
function lidSvg(kind, c, r, D) {
  const g = D.rad(lt(c, 0.3), c, 0.38, 0.3, 0.85), o = dk(c, 0.42), hi = lt(c, 0.5), lo = dk(c, 0.3), R2 = rng(33);
  let s = '', sp = '';
  for (let i = 0; i < 26; i++) { const a = R2() * 6.28, d = Math.sqrt(R2()) * r * 0.92; sp += `<circle cx="${(150 + Math.cos(a) * d).toFixed(1)}" cy="${(150 + Math.sin(a) * d).toFixed(1)}" r="${(0.8 + R2() * 1.4).toFixed(1)}" fill="${lo}" opacity=".35"/>`; }
  if (kind === 'lattice') {
    const id = 'lt' + (GID++);
    let st = '';
    for (let k = -3; k <= 3; k++) {
      const o2 = k * 40;
      st += `<g transform="rotate(45 150 150)"><rect x="${150 + o2 - 9}" y="40" width="18" height="220" fill="${g}" stroke="${o}" stroke-width="2.4"/><rect x="${150 + o2 - 2}" y="40" width="4" height="220" fill="${hi}" opacity=".5"/></g>`;
    }
    for (let k = -3; k <= 3; k++) {
      const o2 = k * 40;
      st += `<g transform="rotate(45 150 150)"><rect x="40" y="${150 + o2 - 9}" width="220" height="18" fill="${g}" stroke="${o}" stroke-width="2.4"/><rect x="40" y="${150 + o2 - 2}" width="220" height="4" fill="${hi}" opacity=".5"/></g>`;
    }
    for (let k = -3; k <= 3; k++) for (let m = -3; m <= 3; m++) { const x = 150 + k * 40 * 0.7071 + m * 40 * 0.7071, y = 150 + k * 40 * 0.7071 - m * 40 * 0.7071; st += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9" fill="${lo}" opacity=".18"/>`; }
    return `<clipPath id="${id}"><circle cx="150" cy="150" r="${r - 2}"/></clipPath><g clip-path="url(#${id})">${st}</g><circle cx="150" cy="150" r="${r - 2}" fill="none" stroke="${o}" stroke-width="4"/>${sp}`;
  }
  const mid = 'mk' + (GID++); let holes = '', rim = '';
  const starP = (x, y, k, rot) => { let d = ''; for (let q = 0; q < 10; q++) { const a = rot + q * Math.PI / 5, rr = q % 2 ? k * 0.45 : k; d += (q ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; };
  const heartP = (x, y, k) => `M${x} ${y + k} C${x - k * 1.9} ${y - k * 0.2} ${x - k * 0.9} ${y - k * 1.3} ${x} ${y - k * 0.45} C${x + k * 0.9} ${y - k * 1.3} ${x + k * 1.9} ${y - k * 0.2} ${x} ${y + k}Z`;
  const grid = (fn) => { let n = 0; [[0, 1], [27, 6], [54, 12]].forEach(([rad, cnt], ri) => { for (let q = 0; q < cnt; q++) { const ang = -Math.PI / 2 + (q / cnt) * 6.283 + (ri === 2 ? 0.26 : 0); fn(150 + Math.cos(ang) * rad, 150 + Math.sin(ang) * rad, n++); } }); };
  if (kind === 'stars') grid((x, y, n) => { const d = starP(x, y, 15, -Math.PI / 2 + (n % 3) * 0.3); holes += `<path d="${d}" fill="#000" stroke="#000" stroke-width="2" stroke-linejoin="round"/>`; rim += `<path d="${d}" fill="none" stroke="${o}" stroke-width="2" stroke-linejoin="round"/>`; });
  else if (kind === 'hearts') grid((x, y) => { const d = heartP(x, y, 10); holes += `<path d="${d}" fill="#000" stroke="#000" stroke-width="2" stroke-linejoin="round"/>`; rim += `<path d="${d}" fill="none" stroke="${o}" stroke-width="2" stroke-linejoin="round"/>`; });
  else if (kind === 'polka') grid((x, y) => { holes += `<circle cx="${x}" cy="${y}" r="8.5" fill="#000"/>`; rim += `<circle cx="${x}" cy="${y}" r="8.5" fill="none" stroke="${o}" stroke-width="2"/>`; });
  else if (kind === 'burst') {
    for (let q = 0; q < 5; q++) {
      const a = -Math.PI / 2 + q / 5 * 6.283, rr = 7.5, tip = 9, cd = 31, dd = cd - tip, ph = Math.asin(rr / dd), L = Math.sqrt(dd * dd - rr * rr);
      const T = [150 + Math.cos(a) * tip, 150 + Math.sin(a) * tip], p1 = [T[0] + Math.cos(a - ph) * L, T[1] + Math.sin(a - ph) * L], p2 = [T[0] + Math.cos(a + ph) * L, T[1] + Math.sin(a + ph) * L];
      const d = `M${T[0].toFixed(1)} ${T[1].toFixed(1)} L${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A${rr} ${rr} 0 1 1 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} Z`;
      holes += `<path d="${d}" fill="#000" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/>`; rim += `<path d="${d}" fill="${dk('#c8283a', 0.4)}" stroke="${o}" stroke-width="2.4" stroke-linejoin="round"/>`; }
  } else { // slits, like the pie emoji
    for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283, a2 = a + 0.5, x1 = 150 + Math.cos(a) * 14, y1 = 150 + Math.sin(a) * 14, x2 = 150 + Math.cos(a2) * 62, y2 = 150 + Math.sin(a2) * 62, cx = 150 + Math.cos(a + 0.05) * 42, cy = 150 + Math.sin(a + 0.05) * 42; const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`; holes += `<path d="${d}" fill="none" stroke="#000" stroke-width="9" stroke-linecap="round"/>`; rim += `<path d="${d}" fill="none" stroke="${o}" stroke-width="12" stroke-linecap="round" opacity=".0"/>`; }
  }
  s += `<mask id="${mid}"><rect x="0" y="0" width="300" height="300" fill="#fff"/>${holes}</mask><g mask="url(#${mid})"><circle cx="150" cy="150" r="${r}" fill="${g}"/>${sp}</g><circle cx="150" cy="150" r="${r}" fill="none" stroke="${o}" stroke-width="4"/>${rim}`;
  if (kind === 'slits') s += holes.replace(/stroke="#000" stroke-width="9"/g, `stroke="${dk('#c8283a', 0.2)}" stroke-width="6.5"`).replace(/stroke-linecap="round"/g, 'stroke-linecap="round" opacity=".85"');
  return s + `<path d="M${150 - r * 0.72} ${150 - r * 0.3} A${r * 0.78} ${r * 0.78} 0 0 1 ${150 - r * 0.3} ${150 - r * 0.72}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".4"/>`;
}
function lidIcon(kind, c) {
  const D = defs();
  const inner = kind === 'open' ? `<circle cx="150" cy="150" r="84" fill="#c8283a" stroke="#8c1626" stroke-width="4"/><circle cx="150" cy="150" r="84" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 10" opacity=".5"/>` : `<circle cx="150" cy="150" r="84" fill="#c8283a"/>` + lidSvg(kind, c, 84, D);
  return `<svg viewBox="40 40 220 220" xmlns="http://www.w3.org/2000/svg">${D.out()}<circle cx="150" cy="150" r="100" fill="${D.rad(lt(c, 0.35), c, 0.4, 0.3, 0.85)}" stroke="${dk(c, 0.4)}" stroke-width="8"/>${inner}</svg>`;
}
// Cookie-cutter outlines (centered on 150,150)
function cutPath(id) {
  const P = [];
  if (id === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 44 : 100; P.push([150 + Math.cos(a) * r, 152 + Math.sin(a) * r]); } return 'M' + P.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z'; }
  if (id === 'heart') return 'M150 238 C52 168 48 74 106 70 C132 69 147 86 150 100 C153 86 168 69 194 70 C252 74 248 168 150 238 Z';
  if (id === 'flower') { for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = 74 + 20 * Math.cos(a * 6); P.push([150 + Math.cos(a) * r, 150 + Math.sin(a) * r]); } return 'M' + P.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L') + 'Z'; }
  return 'M58 150 a92 92 0 1 0 184 0 a92 92 0 1 0 -184 0 Z';
}
const _cutCache = {};
function inCut(id, x, y) {
  try { const c = _cutCache[id] || (_cutCache[id] = new Path2D(cutPath(id))); const ctx = (inCut.ctx = inCut.ctx || document.createElement('canvas').getContext('2d')); return ctx.isPointInPath(c, x, y); } catch (e) { return Math.hypot(x - 150, y - 150) <= 70; }
}
function cutIcon(id, c) {
  const D = defs(), g = D.rad(lt(c, 0.32), c, 0.4, 0.3, 0.85);
  return `<svg viewBox="40 40 220 220" xmlns="http://www.w3.org/2000/svg">${D.out()}<path d="${cutPath(id)}" fill="${g}" stroke="${dk(c, 0.4)}" stroke-width="12" stroke-linejoin="round"/></svg>`;
}
function inBounds(shape, x, y, cut) {
  if (cut) return inCut(cut, x, y);
  const dx = x - 150, dy = y - 150;
  if (shape === 'square') return Math.abs(dx) <= 84 && Math.abs(dy) <= 84;
  if (shape === 'roll') return Math.abs(dx) <= 92 && Math.abs(dy) <= 58;
  if (shape === 'ring') return Math.hypot(dx, dy) <= 98 && Math.hypot(dx, dy) >= 34;
  return Math.hypot(dx, dy) <= 96;
}
function bakeColor(c, heat) {
  let o = c;
  if (heat < 0.3) o = mixHex(o, '#ffffff', 0.22 * (1 - heat / 0.3));
  o = mixHex(o, '#d98a35', clamp((heat - 0.3) / 0.45, 0, 1) * 0.5);
  o = mixHex(o, '#24160d', clamp((heat - 0.75) / 0.25, 0, 1) * 0.85);
  return o;
}
function wobble(r, n, seed, amp) { let d = ''; const pts = 36; for (let i = 0; i < pts; i++) { const a = i / pts * Math.PI * 2, rr = r + (Math.sin(a * n + seed) * amp); d += (i ? 'L' : 'M') + (150 + Math.cos(a) * rr).toFixed(1) + ' ' + (150 + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; }
const gloss = (cx, cy, rx, ry, o = 0.4) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(-30 ${cx} ${cy})"/>`;
function crumbs(R, seed, col, n, maxR) { const r = rng(seed); let s = ''; for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * maxR; s += `<circle cx="${(150 + Math.cos(a) * d).toFixed(1)}" cy="${(150 + Math.sin(a) * d).toFixed(1)}" r="${(1 + r() * 1.8).toFixed(1)}" fill="${r() > 0.5 ? lt(col, 0.4) : dk(col, 0.3)}" opacity=".4"/>`; } return s; }

function drawDish(recipe, st) {
  const D = defs(), base = recipe.bases.find(b => b.id === st.base), heat = st.heat || 0;
  let s = `<ellipse cx="152" cy="160" rx="140" ry="136" fill="rgba(90,45,10,.16)"/><circle cx="150" cy="150" r="144" fill="${D.rad('#ffffff', '#eadcc4', 0.4, 0.3, 0.85)}" stroke="#d6c4a4" stroke-width="3"/>` +
    `<circle cx="150" cy="150" r="124" fill="${D.rad('#fffaf0', '#f3e8d6', 0.5, 0.4, 0.8)}" stroke="#eadcc4" stroke-width="3"/><path d="M42 118 A114 114 0 0 1 118 42" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>`;
  const col = base ? bakeColor(base.color, heat) : null, edge = col ? dk(col, 0.38) : '#ccc';
  const bg = col ? D.rad(lt(col, 0.3), col, 0.38, 0.32, 0.85) : null;
  const L = st.layer && LAYERS[st.layer.id] ? { c: LAYERS[st.layer.id].color, cov: clamp(st.layer.cov, 0, 1) } : null;
  const lg = L ? D.rad(lt(L.c, 0.4), L.c, 0.38, 0.3, 0.85) : null, lo = L ? dk(L.c, 0.3) : '';
  const sh = recipe.shape;
  if (sh === 'round' && recipe.deco === 'cookie') {
    const cut = st.cut || 'round', pth = cutPath(cut);
    if (!base) s += `<path d="${cutPath('round')}" fill="none" stroke="#e0cfb2" stroke-width="3" stroke-dasharray="8 8"/>`;
    else {
      if (st.cut && st.cut !== 'round') s += `<circle cx="150" cy="150" r="108" fill="${col}" opacity=".28" stroke="${edge}" stroke-width="2.5" stroke-dasharray="7 7"/>`;
      s += `<path d="${pth}" fill="${bg}" stroke="${edge}" stroke-width="5" stroke-linejoin="round"/><path d="${pth}" fill="none" stroke="${lt(col, 0.35)}" stroke-width="3" stroke-linejoin="round" stroke-dasharray="2 9" stroke-linecap="round" transform="translate(150 150) scale(.9) translate(-150 -150)" opacity=".8"/>`;
      s += `<path d="M96 104 Q108 84 134 80" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/>`;
    }
    if (L && L.cov > 0) {
      const r = Math.max(4, 66 * L.cov);
      if (cut !== 'round') s += `<path d="${pth}" fill="${lg}" stroke="${lo}" stroke-width="${(2.6 / (0.78 * L.cov)).toFixed(1)}" stroke-linejoin="round" transform="translate(150 150) scale(${(0.78 * Math.max(0.05, L.cov)).toFixed(3)}) translate(-150 -150)"/>` + gloss(150 - r * 0.3, 150 - r * 0.45, r * 0.22, r * 0.1, 0.45);
      else s += `<path d="${wobble(r, 9, 3, 4)}" fill="${lg}" stroke="${lo}" stroke-width="2.6" stroke-linejoin="round"/>` + gloss(150 - r * 0.38, 150 - r * 0.4, r * 0.3, r * 0.13, 0.45);
    }
  } else if (sh === 'round') {
    if (!base) s += `<circle cx="150" cy="150" r="96" fill="none" stroke="#e0cfb2" stroke-width="3" stroke-dasharray="8 8"/>`;
    else {
      const R = recipe.deco === 'liner' ? 92 : recipe.deco === 'sundae' ? 86 : 96;
      if (recipe.id === 'pie') s += `<circle cx="150" cy="150" r="118" fill="${D.rad('#f4f6f8', '#aab4be', 0.35, 0.3, 0.9)}" stroke="#7d8892" stroke-width="4"/><circle cx="150" cy="150" r="108" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/>`;
      if (recipe.deco === 'sundae') {
        s += `<circle cx="150" cy="150" r="112" fill="${D.rad('#f4fbff', '#bfe0f2', 0.4, 0.3, 0.9)}" stroke="#8fc3de" stroke-width="4" opacity=".92"/><circle cx="150" cy="150" r="98" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;
        [[-40, 28, 52], [42, 30, 50], [0, -42, 54]].forEach(q => { s += `<circle cx="${150 + q[0]}" cy="${150 + q[1]}" r="${q[2]}" fill="${bg}" stroke="${edge}" stroke-width="3.5"/>`; });
      }
      if (recipe.deco === 'liner') {
        s += `<path d="${wobble(110, 18, 2, 5)}" fill="${D.rad('#ffc2d6', '#f27aa2', 0.4, 0.3, 0.9)}" stroke="#d65a86" stroke-width="3"/>`;
        for (let a = 0; a < 360; a += 15) { const r = a * Math.PI / 180; s += `<path d="M${150 + Math.cos(r) * 94} ${150 + Math.sin(r) * 94} L${150 + Math.cos(r) * 108} ${150 + Math.sin(r) * 108}" stroke="#d65a86" stroke-width="2" opacity=".35"/>`; }
      }
      if (recipe.deco === 'liner2') s += `<circle cx="150" cy="150" r="106" fill="${D.rad(lt(col, 0.3), col, 0.4, 0.3, 0.9)}" stroke="${edge}" stroke-width="3"/>`;
      if (recipe.id === 'pie') s += `<path d="${wobble(R, 22, 0, 3.4)}" fill="${bg}" stroke="${edge}" stroke-width="12" stroke-linejoin="round"/>`;
      else if (recipe.deco !== 'sundae') s += `<circle cx="150" cy="150" r="${R}" fill="${bg}" stroke="${edge}" stroke-width="${recipe.deco === 'crust' ? 12 : 4}"/>`;
      if (recipe.deco === 'crust') s += `<circle cx="150" cy="150" r="${R - 7}" fill="none" stroke="${lt(col, 0.45)}" stroke-width="2.5" opacity=".6"/>`;
      s += crumbs(R, 11, col, 34, R - 10) + `<path d="M${150 - R * 0.75} ${150 - R * 0.32} A${R * 0.82} ${R * 0.82} 0 0 1 ${150 - R * 0.28} ${150 - R * 0.76}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/>`;
    }
    if (L && L.cov > 0) {
      const r = Math.max(4, (recipe.deco === 'crust' ? 80 : 88) * L.cov);
      s += `<path d="${wobble(r, recipe.deco === 'crust' ? 6 : 9, 3, recipe.deco === 'crust' ? 3 : 4)}" fill="${lg}" stroke="${lo}" stroke-width="2.6" stroke-linejoin="round"/>`;
      if (recipe.deco === 'liner' || recipe.deco === 'liner2') s += `<path d="M${150 - r * 0.62} 150 a${r * 0.62} ${r * 0.62} 0 1 1 ${r * 1.24} 0 a${r * 0.4} ${r * 0.4} 0 1 1 -${r * 0.8} 0 a${r * 0.2} ${r * 0.2} 0 1 1 ${r * 0.4} 0" fill="none" stroke="${lt(L.c, 0.55)}" stroke-width="4" stroke-linecap="round" opacity=".7"/>`;
      if (recipe.deco === 'crust' && recipe.id === 'pizza') { const R2 = rng(4); for (let i = 0; i < 12; i++) { const a = R2() * 6.28, d = R2() * r * 0.8; s += `<circle cx="${(150 + Math.cos(a) * d).toFixed(1)}" cy="${(150 + Math.sin(a) * d).toFixed(1)}" r="${(2 + R2() * 3).toFixed(1)}" fill="${lt(L.c, 0.3)}" opacity=".5"/>`; } }
      s += gloss(150 - r * 0.38, 150 - r * 0.4, r * 0.3, r * 0.13, 0.45);
    }
    if (recipe.id === 'pie' && base && st.lid && st.lid !== 'open') s += lidSvg(st.lid, col, 84, D);
  } else if (sh === 'ring') {
    if (base) {
      s += `<path d="M150 50 a100 100 0 1 0 .01 0 Z M150 118 a32 32 0 1 1 -.01 0 Z" fill="${bg}" stroke="${edge}" stroke-width="4" fill-rule="evenodd"/>` + crumbs(100, 12, col, 30, 96);
      if (L && L.cov > 0) { const r = 94 * L.cov; s += `<path d="M150 ${150 - r} a${r} ${r} 0 1 0 .01 0 Z M150 112 a38 38 0 1 1 -.01 0 Z" fill="${lg}" stroke="${lo}" stroke-width="2.6" fill-rule="evenodd"/>` + gloss(150 - r * 0.55, 150 - r * 0.55, r * 0.26, r * 0.1, 0.5) + gloss(150 + r * 0.5, 150 + r * 0.45, r * 0.18, r * 0.07, 0.3); }
    } else s += `<circle cx="150" cy="150" r="96" fill="none" stroke="#e0cfb2" stroke-width="3" stroke-dasharray="8 8"/><circle cx="150" cy="150" r="32" fill="none" stroke="#e0cfb2" stroke-width="3" stroke-dasharray="6 6"/>`;
  } else if (sh === 'square') {
    if (base) {
      if (recipe.deco === 'sub') {
        s += `<rect x="62" y="80" width="176" height="176" rx="28" fill="${dk(col, 0.35)}" stroke="${dk(col, 0.6)}" stroke-width="4"/>` +
          `<path d="M58 232 q10 -16 22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t18 0 V250 H58Z" fill="#6fbf4f" stroke="#3f8f33" stroke-width="2.5" stroke-linejoin="round"/>` +
          `<path d="M62 242 q10 -12 22 0 t22 0 t22 0 t22 0 t22 0 t22 0 t22 0 V254 H62Z" fill="#f2a0a6" stroke="#d0707a" stroke-width="2.5" stroke-linejoin="round"/>` +
          `<rect x="62" y="228" width="176" height="10" rx="5" fill="#ffd54f" stroke="#d9a21a" stroke-width="2"/>`;
      }
      s += `<rect x="62" y="62" width="176" height="176" rx="28" fill="${dk(col, 0.22)}" stroke="${dk(col, 0.5)}" stroke-width="4"/><rect x="72" y="72" width="156" height="156" rx="20" fill="${bg}"/>`;
      if (recipe.deco === 'waffle') { let g = ''; for (let i = 1; i < 5; i++) { const v = 72 + i * 31.2; g += `<path d="M${v} 74 V226 M74 ${v} H226" stroke="${dk(col, 0.42)}" stroke-width="5" stroke-linecap="round"/>`; } s += g; }
      const R2 = rng(9); for (let i = 0; i < 26; i++) s += `<ellipse cx="${(84 + R2() * 132).toFixed(0)}" cy="${(84 + R2() * 132).toFixed(0)}" rx="${(1.5 + R2() * 2).toFixed(1)}" ry="${(1 + R2() * 1.5).toFixed(1)}" fill="${dk(col, 0.25)}" opacity=".3"/>`;
      s += `<path d="M82 100 Q82 82 100 82" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".4"/>`;
      if (L && L.cov > 0) { const h = 74 * L.cov; s += `<rect x="${150 - h}" y="${150 - h}" width="${h * 2}" height="${h * 2}" rx="${Math.min(16, h)}" fill="${lg}" stroke="${lo}" stroke-width="2.4" opacity="${recipe.deco === 'waffle' ? 0.82 : 1}"/>` + gloss(150 - h * 0.5, 150 - h * 0.55, h * 0.3, h * 0.1, 0.45);  if (recipe.deco === 'waffle') { let g = ''; for (let k = 1; k < 5; k++) { const v = 72 + k * 31.2; g += `<path d="M${v} 74 V226 M74 ${v} H226" stroke="${dk(lo, 0.2)}" stroke-width="4" stroke-linecap="round" opacity=".3"/>`; } s += g; } }
    } else s += `<rect x="62" y="62" width="176" height="176" rx="28" fill="none" stroke="#e0cfb2" stroke-width="3" stroke-dasharray="8 8"/>`;
  } else if (sh === 'bowl') {
    s += `<circle cx="150" cy="150" r="114" fill="${D.lin('#f4f9fd', '#c4d6e6', 0, 0, 1, 1)}" stroke="#a9bfd1" stroke-width="5"/><circle cx="150" cy="150" r="98" fill="${D.rad('#ffffff', '#dfeaf3', 0.55, 0.6, 0.8)}" stroke="#c4d6e6" stroke-width="3"/>`;
    if (base) {
      const R = rng(7); let d = '';
      for (let i = 0; i < 9; i++) { const y = 68 + i * 20, a = 7 + R() * 5, ph = R() * 6, p = `M${80 + (i % 3) * 3} ${y} q12 ${-a} 24 0 t24 0 t24 0 t24 0 t20 0`; d += `<path d="${p}" fill="none" stroke="${dk(col, 0.28)}" stroke-width="13" stroke-linecap="round" transform="translate(${-ph} 0)"/><path d="${p}" fill="none" stroke="${i % 2 ? col : lt(col, 0.15)}" stroke-width="10" stroke-linecap="round" transform="translate(${-ph} 0)"/><path d="${p}" fill="none" stroke="${lt(col, 0.55)}" stroke-width="2.6" stroke-linecap="round" opacity=".7" transform="translate(${-ph} -2.5)"/>`; }
      s += `<clipPath id="bowlclip${GID}"><circle cx="150" cy="150" r="92"/></clipPath><g clip-path="url(#bowlclip${GID})">${d}</g>`;
      if (L && L.cov > 0) { const r = 70 * L.cov + 4; s += `<path d="${wobble(r, 5, 5, 5)}" fill="${lg}" stroke="${lo}" stroke-width="2.4" opacity=".96"/>` + gloss(150 - r * 0.35, 150 - r * 0.4, r * 0.28, r * 0.11, 0.45); }
    } else s += `<circle cx="150" cy="150" r="90" fill="none" stroke="#b9ccdc" stroke-width="3" stroke-dasharray="8 8"/>`;
  } else if (sh === 'roll') {
    s += `<rect x="38" y="80" width="224" height="140" rx="16" fill="${D.lin('#d9b88a', '#b8935f')}" stroke="#9b784a" stroke-width="3"/><path d="M50 90 H250 M50 100 H250 M50 110 H250 M50 120 H250 M50 130 H250 M50 140 H250 M50 150 H250 M50 160 H250 M50 170 H250 M50 180 H250 M50 190 H250 M50 200 H250" stroke="#a57f50" stroke-width="1.4" opacity=".4"/>`;
    s += `<rect x="52" y="86" width="196" height="128" rx="12" fill="${D.lin('#34493c', '#1d2b23')}" stroke="#121b16" stroke-width="2"/>`;
    if (base) { s += `<rect x="58" y="92" width="184" height="116" rx="10" fill="${bg}" stroke="${edge}" stroke-width="2"/>`; const R2 = rng(5); for (let i = 0; i < 50; i++) s += `<ellipse cx="${(66 + R2() * 168).toFixed(0)}" cy="${(98 + R2() * 104).toFixed(0)}" rx="3.4" ry="1.8" fill="#fff" opacity=".55" transform="rotate(${(R2() * 180).toFixed(0)} ${(66 + R2() * 168).toFixed(0)} 150)"/>`; s += `<path d="M64 104 H150" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4"/>`; }
    else s += `<rect x="58" y="92" width="184" height="116" rx="10" fill="none" stroke="#6b7f72" stroke-width="3" stroke-dasharray="8 8"/>`;
  }
  const allTops = st.tops || [], isCh = t => !!MELT_COL[t.id] && recipe.id === 'pizza', cheeses = allTops.filter(isCh);
  if (cheeses.length) {
    const m = heat > 0.3 ? Math.min(1, (heat - 0.3) / 0.35) : 0, cid = 'chc' + (GID++), seedOf = t => Math.round(t.x * 7 + t.y * 13 + (t.v || 0));
    s += `<clipPath id="${cid}"><circle cx="150" cy="150" r="90"/></clipPath>`;
    if (m < 1) { let g = ''; cheeses.forEach(t => { g += `<g transform="translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${(t.r || 0).toFixed(0)})">${cheeseShreds(t.id, seedOf(t), 14, 22)}</g>`; }); s += `<g clip-path="url(#${cid})" opacity="${(1 - m).toFixed(2)}">${g}</g>`; }
    if (m > 0) {
      const col2 = MELT_COL[cheeses[0].id], W = 4 + 4.5 * m; let o = '', f = '', b = '';
      cheeses.forEach(t => { const tr = `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${(t.r || 0).toFixed(0)})`, ps = cheeseMelt(seedOf(t), 14, 22).map(d => `<path d="${d}" fill="none" stroke-linecap="round"/>`).join('');
        o += `<g transform="${tr}" stroke="${dk(col2, 0.3)}" stroke-width="${(W + 2.6).toFixed(1)}">${ps}<circle r="${(4 + 4 * m).toFixed(1)}" fill="${dk(col2, 0.3)}"/></g>`;
        f += `<g transform="${tr}" stroke="${col2}" stroke-width="${W.toFixed(1)}">${ps}<circle r="${(4 + 4 * m).toFixed(1)}" fill="${col2}" stroke="none"/></g>`;
        if (heat > 0.42) b += `<ellipse cx="${(t.x + 3).toFixed(1)}" cy="${(t.y + 2).toFixed(1)}" rx="5" ry="3.4" fill="#d9902f" opacity=".45"/><ellipse cx="${(t.x - 4).toFixed(1)}" cy="${(t.y - 5).toFixed(1)}" rx="2.2" ry="1.4" fill="#fff" opacity=".4"/>`; });
      s += `<g clip-path="url(#${cid})" opacity="${Math.min(1, m * 1.2).toFixed(2)}">${o}${f}${b}</g>`;
    }
  }
  allTops.filter(t => !isCh(t)).forEach(t => { s += topSvg(t.id, t.x, t.y, t.r, t.s, t.v, heat); });
  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">${D.out()}${s}</svg>`;
}

// ---------- the bakery scene (behind the counter) ----------
function drawScene() {
  const D = defs(); let awning = '', lights = '', tiles = '';
  for (let i = 0; i < 10; i++) awning += `<path d="M${i * 100} 0 h100 v36 a50 32 0 0 1 -100 0 Z" fill="${i % 2 ? D.lin('#fffaf0', '#f0e3cc') : D.lin('#ff8fa6', '#e8566f')}" stroke="rgba(120,40,40,.25)" stroke-width="2"/>`;
  for (let i = 0; i < 12; i++) lights += `<circle cx="${40 + i * 84}" cy="${74 + Math.sin(i * 1.6) * 8}" r="7" fill="${['#ffd34d', '#ff8fa6', '#8fd3ff', '#9fe3c3'][i % 4]}"/><circle cx="${38 + i * 84}" cy="${71 + Math.sin(i * 1.6) * 8}" r="2.4" fill="#fff" opacity=".8"/>`;
  for (let i = 0; i < 20; i++) tiles += `<rect x="${i * 50}" y="344" width="50" height="14" fill="${i % 2 ? '#e9b57c' : '#f4c998'}"/>`;
  const jar = (x, y, c) => `<rect x="${x}" y="${y}" width="34" height="42" rx="9" fill="${D.lin(lt(c, 0.35), c)}" stroke="${dk(c, 0.4)}" stroke-width="2.4"/><rect x="${x + 3}" y="${y - 7}" width="28" height="9" rx="4" fill="#c98a57" stroke="#8f5e33" stroke-width="2"/><path d="M${x + 8} ${y + 8} v22" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;
  return `<svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${D.out()}
    <rect width="1000" height="420" fill="${D.lin('#fff3dc', '#ffdcae')}"/>
    <g fill="#ffd2a0" opacity=".5">${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 90 + 45}" y="0" width="45" height="344"/>`).join('')}</g>
    <g fill="#fff" opacity=".35">${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 1000}" cy="${110 + (i * 53) % 220}" r="3"/>`).join('')}</g>
    <g><rect x="410" y="96" width="180" height="170" rx="16" fill="${D.lin('#a9e0ff', '#e4f6ff')}" stroke="#c98a57" stroke-width="12"/><path d="M500 96 v170 M410 181 h180" stroke="#c98a57" stroke-width="7"/><circle cx="550" cy="132" r="15" fill="#fff3a0"/><path d="M430 250 q14 -26 28 0 q14 -20 28 0" fill="#bfe8a8" opacity=".9"/><path d="M404 90 Q440 150 430 266 L404 266Z M596 90 Q560 150 570 266 L596 266Z" fill="#ff9fb4" opacity=".85" stroke="#e8566f" stroke-width="2"/></g>
    <g><rect x="640" y="160" width="320" height="14" rx="7" fill="#c98a57" stroke="#8f5e33" stroke-width="2"/>${jar(666, 118, '#ff9ec4')}${jar(716, 112, '#9fe3c3')}${jar(766, 120, '#ffe27a')}${jar(816, 114, '#b7a4ff')}
      <ellipse cx="896" cy="148" rx="34" ry="14" fill="#e9b872" stroke="#b9843f" stroke-width="2.4"/><path d="M870 146 q26 -26 52 0" fill="${D.lin('#f6cf8f', '#e0a24f')}" stroke="#b9843f" stroke-width="2.4"/>
      <rect x="640" y="270" width="320" height="14" rx="7" fill="#c98a57" stroke="#8f5e33" stroke-width="2"/><circle cx="690" cy="248" r="22" fill="${D.rad('#f9dba0', '#e0a24f')}" stroke="#b9843f" stroke-width="2.4"/><circle cx="748" cy="252" r="18" fill="${D.rad('#f9dba0', '#e0a24f')}" stroke="#b9843f" stroke-width="2.4"/><path d="M800 284 l30 -52 l30 52Z" fill="${D.lin('#ffe27a', '#f2b82e')}" stroke="#c48a14" stroke-width="2.4"/></g>
    <rect x="250" y="130" width="130" height="100" rx="10" fill="#4a3a33" stroke="#c98a57" stroke-width="9"/><text x="315" y="172" text-anchor="middle" font-family="ui-rounded,system-ui,sans-serif" font-weight="900" font-size="26" fill="#fff">MENU</text><path d="M274 190 h82 M274 210 h56" stroke="#ffd9e4" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    ${awning}<path d="M0 38 Q500 64 1000 38" fill="none" stroke="#8f5e33" stroke-width="3" opacity=".6"/>${lights}
    <rect y="330" width="1000" height="90" fill="${D.lin('#e2aa6c', '#c98a4f')}"/><rect y="330" width="1000" height="16" fill="#f6d19c"/><rect y="344" width="1000" height="3" fill="rgba(0,0,0,.12)"/>
  </svg>`;
}

// ---------- little pictures of the base and the frosting/sauce (for orders and trays) ----------
function baseIcon(r, c) {
  const D = defs(), g = D.rad(lt(c, 0.32), c, 0.4, 0.3, 0.85), o = dk(c, 0.4), st = `stroke="${o}" stroke-width="2.4" stroke-linejoin="round"`;
  let s = '';
  const crumb = (x, y) => `<circle cx="${x}" cy="${y}" r="1.4" fill="${dk(c, 0.3)}" opacity=".4"/>`;
  switch (r.id) {
    case 'cookie': s = `<ellipse cx="30" cy="34" rx="22" ry="17" fill="${g}" ${st}/>${crumb(20, 30)}${crumb(34, 40)}${crumb(40, 28)}${crumb(26, 38)}<path d="M16 28 Q22 20 32 20" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>`; break;
    case 'cupcake': s = `<path d="M12 32 L17 54 L43 54 L48 32 Z" fill="${D.lin('#ffc2d6', '#f27aa2')}" stroke="#d65a86" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 34 L24 53 M30 34 V53 M38 34 L36 53" stroke="#d65a86" stroke-width="1.6" opacity=".5"/><path d="M9 33 Q6 12 30 10 Q54 12 51 33 Z" fill="${g}" ${st}/><path d="M17 24 Q20 16 28 14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>`; break;
    case 'pizza': s = `<circle cx="30" cy="30" r="24" fill="${g}" stroke="${o}" stroke-width="5"/><circle cx="30" cy="30" r="18" fill="none" stroke="${lt(c, 0.5)}" stroke-width="2" opacity=".7"/>${crumb(24, 26)}${crumb(36, 34)}${crumb(30, 38)}`; break;
    case 'donut': s = `<path d="M30 6 a24 24 0 1 0 .01 0 Z M30 22 a8 8 0 1 1 -.01 0 Z" fill="${g}" ${st} fill-rule="evenodd"/><path d="M14 22 Q20 12 30 11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/>`; break;
    case 'waffle': s = `<rect x="8" y="8" width="44" height="44" rx="9" fill="${g}" ${st}/><path d="M22 10 V50 M38 10 V50 M10 22 H50 M10 38 H50" stroke="${dk(c, 0.42)}" stroke-width="3" stroke-linecap="round"/>`; break;
    case 'sandwich': s = `<path d="M12 52 L12 26 Q4 22 7 14 Q14 6 30 8 Q46 6 53 14 Q56 22 48 26 L48 52 Z" fill="${g}" stroke="${o}" stroke-width="3" stroke-linejoin="round"/><path d="M18 46 V28 Q12 24 14 18 Q20 13 30 14 Q40 13 46 18 Q48 24 42 28 V46 Z" fill="${lt(c, 0.28)}"/>${crumb(26, 30)}${crumb(36, 38)}`; break;
    case 'sundae': s = `<path d="M8 30 Q8 54 30 54 Q52 54 52 30 Z" fill="${D.lin('#f4fbff', '#9fcfe6')}" stroke="#7fb2cc" stroke-width="2.4" stroke-linejoin="round"/><circle cx="20" cy="26" r="11" fill="${g}" ${st}/><circle cx="40" cy="26" r="11" fill="${g}" ${st}/><circle cx="30" cy="16" r="12" fill="${g}" ${st}/><circle cx="30" cy="5" r="3" fill="#d9283a"/>`; break;
    case 'cake': s = `<path d="M8 28 L8 46 Q30 58 52 46 L52 28 Z" fill="${dk(c, 0.1)}" ${st}/><ellipse cx="30" cy="28" rx="22" ry="11" fill="${g}" ${st}/><path d="M12 36 Q30 46 48 36" fill="none" stroke="${lt(c, 0.4)}" stroke-width="2" opacity=".6"/>`; break;
    case 'pasta': s = [[18, 0], [26, 1], [34, 2], [42, 3]].map(p => `<path d="M10 ${p[0] + 6} q10 -14 20 0 t20 0" fill="none" stroke="${o}" stroke-width="8" stroke-linecap="round"/><path d="M10 ${p[0] + 6} q10 -14 20 0 t20 0" fill="none" stroke="${p[1] % 2 ? c : lt(c, 0.15)}" stroke-width="5.4" stroke-linecap="round"/>`).join('') + `<path d="M14 18 q8 -10 16 -2" fill="none" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>`; break;
    case 'sushi': s = `<ellipse cx="30" cy="38" rx="23" ry="14" fill="${g}" ${st}/><ellipse cx="30" cy="32" rx="19" ry="10" fill="${lt(c, 0.2)}"/><rect x="26" y="20" width="9" height="30" rx="3" fill="#2a3a30" opacity=".9" transform="rotate(8 30 36)"/>${[[18, 34], [24, 28], [38, 30], [42, 38], [32, 40]].map(p => `<ellipse cx="${p[0]}" cy="${p[1]}" rx="3" ry="1.6" fill="#fff" opacity=".7"/>`).join('')}`; break;
    case 'pie': s = `<circle cx="30" cy="30" r="22" fill="${g}" ${st}/>${Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return `<circle cx="${(30 + Math.cos(a) * 22).toFixed(1)}" cy="${(30 + Math.sin(a) * 22).toFixed(1)}" r="4.2" fill="${g}" stroke="${o}" stroke-width="1.6"/>`; }).join('')}<circle cx="30" cy="30" r="17" fill="${lt(c, 0.2)}" opacity=".9"/>`; break;
    default: s = `<circle cx="30" cy="30" r="22" fill="${g}" ${st}/>`;
  }
  return `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">${D.out()}${s}</svg>`;
}
function layerIcon(kind, c) {
  const D = defs(), g = D.rad(lt(c, 0.4), c, 0.35, 0.3, 0.85), o = dk(c, 0.3), st = `stroke="${o}" stroke-width="2.2" stroke-linejoin="round"`;
  let s = '';
  if (kind === 'Frosting') s = `<ellipse cx="30" cy="48" rx="19" ry="8" fill="${g}" ${st}/><ellipse cx="30" cy="36" rx="15" ry="7.5" fill="${g}" ${st}/><ellipse cx="30" cy="25" rx="10.5" ry="6.5" fill="${g}" ${st}/><path d="M24 22 Q30 2 36 22 Z" fill="${g}" ${st}/><path d="M16 46 Q24 50 34 50 M20 34 Q26 38 34 37" fill="none" stroke="#fff" stroke-width="2" opacity=".5" stroke-linecap="round"/>`;
  else if (kind === 'Glaze') s = `<path d="M6 32 Q8 10 30 10 Q52 10 54 32 L54 34 Q50 28 47 38 Q45 46 41 37 Q38 30 34 42 Q31 50 27 38 Q24 30 20 40 Q16 46 13 36 Q10 30 6 34 Z" fill="${g}" ${st}/><path d="M16 22 Q20 14 30 13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>`;
  else if (kind === 'Sauce' || kind === 'Syrup') s = `<path d="M52 6 L30 34" stroke="#8d9aa5" stroke-width="5" stroke-linecap="round"/><circle cx="22" cy="40" r="15" fill="${D.lin('#e8eef3', '#aab7c2')}" stroke="#7d8b97" stroke-width="2.4"/><circle cx="22" cy="40" r="11" fill="${g}" ${st}/><path d="M14 36 Q16 31 22 30" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`;
  else if (kind === 'Spread') s = `<path d="M10 52 L46 14" stroke="#a9b4be" stroke-width="9" stroke-linecap="round"/><path d="M44 16 L54 6" stroke="#8d5a33" stroke-width="9" stroke-linecap="round"/><ellipse cx="18" cy="42" rx="12" ry="7" fill="${g}" ${st}/>`;
  else s = `<path d="M52 6 L32 30" stroke="#b08a60" stroke-width="5" stroke-linecap="round"/><ellipse cx="22" cy="40" rx="15" ry="12" fill="${D.lin('#f1f4f7', '#b8c4ce')}" stroke="#7d8b97" stroke-width="2.4" transform="rotate(-35 22 40)"/><ellipse cx="22" cy="40" rx="11" ry="8.5" fill="${g}" ${st} transform="rotate(-35 22 40)"/>`;
  return `<svg viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg">${D.out()}${s}</svg>`;
}
