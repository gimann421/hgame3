// All art is drawn in code as SVG.
const mixHex = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- the baker (bust) ----------
function drawBaker(b, mood) {
  const skin = SKINS[b.skin] || SKINS[1], hc = HAIR_COLORS[b.hairColor] || HAIR_COLORS[2];
  const shirt = PALETTE[b.shirt] || PALETTE[6], apron = PALETTE[b.apron] || PALETTE[1], hat = PALETTE[b.hatColor] || '#fff';
  const eye = EYES[b.eyes] || EYES[0];
  const hs = HAIR_STYLES.some(h => h.id === b.hair) ? b.hair : 'short';
  let back = '', front = '';
  const cap = `<path d="M54 100 Q50 44 100 44 Q150 44 146 100 Q142 72 100 70 Q58 72 54 100 Z" fill="${hc}"/>`;
  if (hs === 'long') { back = `<path d="M52 100 Q48 38 100 36 Q152 38 148 100 L154 196 Q100 212 46 196 Z" fill="${hc}"/>`; front = cap; }
  else if (hs === 'bob') { back = `<path d="M52 100 Q48 38 100 36 Q152 38 148 100 L150 150 Q100 162 50 150 Z" fill="${hc}"/>`; front = cap; }
  else if (hs === 'pony') { back = `<path d="M134 66 Q196 70 178 156 Q160 124 142 106 Z" fill="${hc}"/>`; front = cap; }
  else if (hs === 'bun') { back = `<circle cx="100" cy="36" r="20" fill="${hc}"/>`; front = cap; }
  else if (hs === 'braids') {
    for (let i = 0; i < 5; i++) { back += `<circle cx="50" cy="${112 + i * 17}" r="${10 - i * 0.8}" fill="${hc}"/><circle cx="150" cy="${112 + i * 17}" r="${10 - i * 0.8}" fill="${hc}"/>`; }
    front = cap;
  } else if (hs === 'curly') {
    for (let a = 150; a <= 390; a += 20) { const r = a * Math.PI / 180; back += `<circle cx="${100 + Math.cos(r) * 46}" cy="${98 + Math.sin(r) * 46}" r="15" fill="${hc}"/>`; }
    front = `<path d="M56 96 Q56 66 100 64 Q144 66 144 96 Q130 80 100 80 Q70 80 56 96 Z" fill="${hc}"/>`;
  } else if (hs === 'spiky') { front = cap + `<path d="M54 92 L58 46 L76 70 L84 34 L100 66 L116 34 L124 70 L142 46 L146 92 Z" fill="${hc}"/>`; }
  else front = cap;
  const neck = mixHex(skin, '#000000', 0.1);
  let hatSvg = '';
  const edge = 'stroke="rgba(0,0,0,.12)" stroke-width="2"';
  if (b.hat === 'chef') hatSvg = `<g fill="${hat}" ${edge}><circle cx="70" cy="34" r="20"/><circle cx="130" cy="34" r="20"/><circle cx="100" cy="26" r="25"/><rect x="62" y="40" width="76" height="26" rx="6"/></g>`;
  else if (b.hat === 'beret') hatSvg = `<g fill="${hat}" ${edge}><ellipse cx="106" cy="56" rx="50" ry="19" transform="rotate(-8 106 56)"/><circle cx="124" cy="38" r="6"/></g>`;
  else if (b.hat === 'bandana') hatSvg = `<g fill="${hat}" ${edge}><path d="M54 80 Q100 56 146 80 L146 92 Q100 70 54 92 Z"/><path d="M146 84 L170 70 L166 96 Z"/></g>`;
  else if (b.hat === 'cap') hatSvg = `<g fill="${hat}" ${edge}><path d="M54 78 Q56 34 100 34 Q144 34 146 78 Z"/><path d="M96 72 Q142 68 172 82 Q140 90 96 82 Z"/></g>`;
  let face = `<ellipse cx="84" cy="104" rx="5" ry="6.5" fill="${eye}"/><ellipse cx="116" cy="104" rx="5" ry="6.5" fill="${eye}"/><circle cx="86" cy="101" r="1.8" fill="#fff"/><circle cx="118" cy="101" r="1.8" fill="#fff"/>`;
  face += `<circle cx="74" cy="119" r="7" fill="#ff7a8a" opacity="${b.extra === 'blush' ? 0.55 : 0.25}"/><circle cx="126" cy="119" r="7" fill="#ff7a8a" opacity="${b.extra === 'blush' ? 0.55 : 0.25}"/>`;
  const sad = mood === 'sad', ok = mood === 'ok';
  face += sad ? `<path d="M90 130 Q100 122 110 130" fill="none" stroke="#7a3b2e" stroke-width="3.5" stroke-linecap="round"/>`
    : ok ? `<path d="M90 126 L110 126" stroke="#7a3b2e" stroke-width="3.5" stroke-linecap="round"/>`
    : `<path d="M87 122 Q100 137 113 122" fill="none" stroke="#7a3b2e" stroke-width="3.5" stroke-linecap="round"/>`;
  if (b.extra === 'freckles') face += [[82, 117], [88, 120], [76, 121], [118, 117], [112, 120], [124, 121]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="1.6" fill="#9a5b3a"/>`).join('');
  if (b.extra === 'mustache') face += `<path d="M100 119 Q88 112 78 122 Q90 124 100 120 Q110 124 122 122 Q112 112 100 119 Z" fill="${hc}"/>`;
  if (b.extra === 'glasses') face += `<g fill="rgba(160,220,255,.2)" stroke="#37474f" stroke-width="3"><circle cx="84" cy="104" r="14"/><circle cx="116" cy="104" r="14"/></g><path d="M98 104 L102 104" stroke="#37474f" stroke-width="3"/>`;
  return `<svg viewBox="0 0 200 250" xmlns="http://www.w3.org/2000/svg">
    <path d="M26 252 Q28 172 100 166 Q172 172 174 252 Z" fill="${shirt}"/>
    <rect x="90" y="138" width="20" height="32" fill="${neck}"/>
    ${back}
    <circle cx="57" cy="106" r="9" fill="${skin}"/><circle cx="143" cy="106" r="9" fill="${skin}"/>
    <circle cx="100" cy="100" r="45" fill="${skin}"/>
    <path d="M70 252 L76 190 Q100 200 124 190 L130 252 Z" fill="${apron}" stroke="rgba(0,0,0,.12)" stroke-width="2"/>
    <path d="M80 192 L86 168 M120 192 L114 168" stroke="${apron}" stroke-width="8" stroke-linecap="round"/>
    <rect x="88" y="220" width="24" height="18" rx="4" fill="rgba(0,0,0,.1)"/>
    ${face}${front}${hatSvg}</svg>`;
}

// ---------- customers ----------
function drawCustomer(c, mood) {
  const col = c.color, light = mixHex(col, '#ffffff', 0.55), dark = mixHex(col, '#000000', 0.25);
  let ears = '';
  if (c.kind === 'bear') ears = `<circle cx="28" cy="34" r="16" fill="${col}"/><circle cx="92" cy="34" r="16" fill="${col}"/><circle cx="28" cy="34" r="8" fill="${light}"/><circle cx="92" cy="34" r="8" fill="${light}"/>`;
  else if (c.kind === 'cat') ears = `<path d="M18 56 L24 12 L50 36 Z" fill="${col}"/><path d="M102 56 L96 12 L70 36 Z" fill="${col}"/><path d="M26 44 L28 24 L40 36 Z" fill="${light}"/><path d="M94 44 L92 24 L80 36 Z" fill="${light}"/>`;
  else ears = `<ellipse cx="42" cy="22" rx="11" ry="26" fill="${col}"/><ellipse cx="78" cy="22" rx="11" ry="26" fill="${col}"/><ellipse cx="42" cy="24" rx="5" ry="18" fill="${light}"/><ellipse cx="78" cy="24" rx="5" ry="18" fill="${light}"/>`;
  const mouth = mood === 'sad' ? `<path d="M52 88 Q60 80 68 88" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`
    : mood === 'ok' ? `<path d="M52 85 L68 85" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`
    : mood === 'love' ? `<path d="M48 80 Q60 98 72 80 Z" fill="#c2455a"/>`
    : `<path d="M50 82 Q60 94 70 82" fill="none" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`;
  const eyes = mood === 'love' ? `<path d="M36 66 q4 -8 8 0 q-4 8 -8 0 M76 66 q4 -8 8 0 q-4 8 -8 0" fill="#e0526b"/>`
    : `<circle cx="42" cy="64" r="5" fill="#2b2b33"/><circle cx="78" cy="64" r="5" fill="#2b2b33"/><circle cx="44" cy="62" r="1.8" fill="#fff"/><circle cx="80" cy="62" r="1.8" fill="#fff"/>`;
  return `<svg viewBox="0 0 120 112" xmlns="http://www.w3.org/2000/svg">${ears}<ellipse cx="60" cy="68" rx="46" ry="40" fill="${col}"/><ellipse cx="60" cy="82" rx="22" ry="16" fill="${light}"/>${eyes}<ellipse cx="60" cy="74" rx="6" ry="4" fill="${dark}"/>${mouth}<circle cx="28" cy="78" r="6" fill="#ff7a8a" opacity=".3"/><circle cx="92" cy="78" r="6" fill="#ff7a8a" opacity=".3"/></svg>`;
}

// ---------- toppings (each drawn around 0,0, about 28 wide) ----------
const TOP_SVG = {
  pepperoni: () => `<circle r="13" fill="#c8382f" stroke="#9e2420" stroke-width="2"/><circle cx="-4" cy="-3" r="2" fill="#9e2420"/><circle cx="5" cy="2" r="2" fill="#9e2420"/><circle cx="-1" cy="7" r="1.7" fill="#9e2420"/>`,
  mushroom: () => `<rect x="-4" y="1" width="8" height="11" rx="3" fill="#e6d3b5"/><path d="M-14 3 Q-14 -13 0 -13 Q14 -13 14 3 Z" fill="#f4e8d4" stroke="#cdb48f" stroke-width="1.5"/><circle cx="-5" cy="-5" r="2" fill="#d9c3a0"/><circle cx="5" cy="-3" r="1.6" fill="#d9c3a0"/>`,
  olive: () => `<circle r="9" fill="#2f2f3a"/><circle r="3.6" fill="#f3e7b0"/>`,
  basil: () => `<path d="M0 -14 Q13 -4 0 14 Q-13 -4 0 -14Z" fill="#3f9d4a"/><path d="M0 -10 L0 11" stroke="#2c7a37" stroke-width="1.6"/>`,
  pepper: () => `<path d="M-13 5 Q0 -13 13 5" fill="none" stroke="#5cb84a" stroke-width="6" stroke-linecap="round"/>`,
  cheese: () => `<g fill="#ffd34d"><rect x="-9" y="-6" width="9" height="3.4" rx="1.7" transform="rotate(25)"/><rect x="0" y="-1" width="9" height="3.4" rx="1.7" transform="rotate(-30)"/><rect x="-6" y="4" width="9" height="3.4" rx="1.7" transform="rotate(8)"/></g>`,
  tomato: () => `<circle r="12" fill="#e84b3a"/><circle r="8" fill="#f5806f"/><g fill="#ffd9a0"><ellipse cx="-3" cy="-2" rx="1.6" ry="2.4"/><ellipse cx="3" cy="-2" rx="1.6" ry="2.4"/><ellipse cx="0" cy="4" rx="1.6" ry="2.4"/></g>`,
  ham: () => `<rect x="-13" y="-11" width="26" height="22" rx="7" fill="#f4a3a3" stroke="#e07f86" stroke-width="2"/><path d="M-7 -3 Q0 2 7 -3" fill="none" stroke="#e07f86" stroke-width="2"/>`,
  cheeseslice: () => `<rect x="-13" y="-13" width="26" height="26" rx="2" fill="#ffd04a" stroke="#e5a91f" stroke-width="1.5" transform="rotate(8)"/><circle cx="-4" cy="-3" r="2.6" fill="#f0b82e"/><circle cx="5" cy="5" r="2" fill="#f0b82e"/>`,
  lettuce: () => `<path d="M-14 4 Q-16 -6 -8 -8 Q-4 -14 2 -9 Q10 -13 13 -5 Q18 2 10 8 Q2 13 -6 9 Q-12 10 -14 4Z" fill="#8bcf5a" stroke="#5fa23a" stroke-width="1.5"/>`,
  cucumber: () => `<circle r="12" fill="#6fae4c"/><circle r="9" fill="#cfe9a8"/><g fill="#a6d07a"><circle cx="-3" cy="-2" r="1.6"/><circle cx="3" cy="2" r="1.6"/><circle cx="1" cy="-5" r="1.4"/></g>`,
  salmon: () => `<rect x="-14" y="-9" width="28" height="18" rx="8" fill="#ff8a65"/><path d="M-9 -5 L5 5 M-3 -8 L11 2 M-12 0 L-2 8" stroke="#ffd2c0" stroke-width="2" stroke-linecap="round"/>`,
  avocado: () => `<ellipse rx="14" ry="10" fill="#6f9a2e"/><ellipse rx="11" ry="7.5" fill="#c4e08a"/>`,
  shrimp: () => `<path d="M-12 6 Q-14 -10 2 -10 Q14 -8 10 6" fill="none" stroke="#ff9a8a" stroke-width="8" stroke-linecap="round"/><path d="M-9 -2 L-4 -8 M0 -6 L3 -1" stroke="#ffd2c9" stroke-width="2"/>`,
  egg: () => `<rect x="-13" y="-9" width="26" height="18" rx="4" fill="#ffd54f"/><path d="M-13 -3 H13 M-13 3 H13" stroke="#f0b52c" stroke-width="1.6"/>`,
  meatball: () => `<circle r="12" fill="#8b4a2b"/><circle cx="-4" cy="-4" r="2" fill="#a8643f"/><circle cx="4" cy="3" r="2" fill="#6e371c"/><circle cx="-2" cy="5" r="1.6" fill="#a8643f"/>`,
  parmesan: () => `<g fill="#fffdf2"><circle cx="-6" cy="-3" r="2.6"/><circle cx="5" cy="-5" r="2.2"/><circle cx="1" cy="5" r="2.6"/></g>`,
  strawberry: () => `<path d="M-12 -6 Q0 -12 12 -6 Q8 8 0 13 Q-8 8 -12 -6Z" fill="#e8344e"/><path d="M-6 -9 L0 -14 L6 -9 L0 -6Z" fill="#4caf50"/><g fill="#ffe0a0"><circle cx="-4" cy="-1" r="1.1"/><circle cx="4" cy="0" r="1.1"/><circle cx="0" cy="5" r="1.1"/></g>`,
  blueberry: () => `<circle r="9" fill="#4a5bd6"/><path d="M-3 -3 L0 -6 L3 -3 L0 0Z" fill="#2c3aa3"/><circle cx="-3" cy="-3" r="1.6" fill="#8d99f0"/>`,
  cherry: () => `<path d="M2 -4 Q8 -16 14 -14" fill="none" stroke="#5a8f3a" stroke-width="2.4" stroke-linecap="round"/><circle cy="3" r="9" fill="#d81b3c"/><circle cx="-3" cy="0" r="2.4" fill="#ff7b92"/>`,
  chip: () => `<g fill="#5a3320"><path d="M-8 -3 L-3 -9 L1 -2Z"/><path d="M2 2 L8 -2 L7 6Z"/><path d="M-6 6 L-1 3 L-1 9Z"/></g>`,
  sprinkles: (v) => { const cols = ['#ff5d8f', '#ffd23f', '#3ec1d3', '#7bd36c', '#a77bff']; return [[-8, -4, 30], [5, -6, -40], [-3, 6, 80], [9, 5, 10]].map((p, i) => `<rect x="-4" y="-1.4" width="8" height="2.8" rx="1.4" fill="${cols[(i + (v || 0)) % 5]}" transform="translate(${p[0]} ${p[1]}) rotate(${p[2]})"/>`).join(''); },
  star: () => `<path d="M0 -12 L3.6 -4 L12 -3.6 L5.4 2 L7.6 11 L0 6 L-7.6 11 L-5.4 2 L-12 -3.6 L-3.6 -4Z" fill="#ffd23f" stroke="#e8a317" stroke-width="1.5"/>`,
  mint: () => `<path d="M0 -12 Q11 -4 0 12 Q-11 -4 0 -12Z" fill="#7fd6a0" stroke="#4fae78" stroke-width="1.5"/><path d="M0 -8 L0 9" stroke="#4fae78" stroke-width="1.4"/>`
};
function topSvg(id, x, y, rot, s, v) { const f = TOP_SVG[id]; return f ? `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot || 0}) scale(${s || 1})">${f(v)}</g>` : ''; }
function topIcon(id) { return `<svg viewBox="-17 -17 34 34" xmlns="http://www.w3.org/2000/svg">${TOP_SVG[id] ? TOP_SVG[id](0) : ''}</svg>`; }

// ---------- the dish (300 x 300) ----------
function inBounds(shape, x, y) {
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
function wobble(r, n, seed, amp) { const R = rng(seed); let d = ''; const pts = 24; for (let i = 0; i < pts; i++) { const a = i / pts * Math.PI * 2, rr = r + (Math.sin(a * n + seed) * amp); d += (i ? 'L' : 'M') + (150 + Math.cos(a) * rr).toFixed(1) + ' ' + (150 + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; }

function drawDish(recipe, st) {
  const base = recipe.bases.find(b => b.id === st.base);
  const heat = st.heat || 0;
  let s = `<circle cx="150" cy="150" r="144" fill="#fffdf8" stroke="#e4d6c0" stroke-width="5"/><circle cx="150" cy="150" r="126" fill="none" stroke="#f1e6d3" stroke-width="3"/>`;
  const col = base ? bakeColor(base.color, heat) : null;
  const edge = col ? mixHex(col, '#000000', 0.18) : '#ccc';
  const L = st.layer && LAYERS[st.layer.id] ? { c: LAYERS[st.layer.id].color, cov: clamp(st.layer.cov, 0, 1) } : null;
  const sh = recipe.shape;
  if (sh === 'round') {
    if (!base) s += `<circle cx="150" cy="150" r="96" fill="none" stroke="#e4d6c0" stroke-width="3" stroke-dasharray="8 8"/>`;
    else {
      if (recipe.deco === 'liner') s += `<path d="${wobble(108, 16, 2, 5)}" fill="#ff9ec4" stroke="#e8749f" stroke-width="3"/>`;
      if (recipe.deco === 'liner2') s += `<circle cx="150" cy="150" r="104" fill="${mixHex(col, '#ffffff', 0.1)}" stroke="${edge}" stroke-width="3"/>`;
      s += `<circle cx="150" cy="150" r="${recipe.deco === 'liner' ? 92 : 96}" fill="${col}" stroke="${edge}" stroke-width="${recipe.deco === 'crust' ? 12 : 4}"/>`;
    }
    if (L && L.cov > 0) { const r = (recipe.deco === 'crust' ? 80 : 88) * L.cov; s += `<path d="${wobble(Math.max(4, r), 7, 3, 2.5)}" fill="${L.c}" opacity=".96"/>`;
      if (recipe.deco === 'liner' || recipe.deco === 'liner2') s += `<path d="M150 150 m-${r * 0.7} 0 a${r * 0.7} ${r * 0.7} 0 1 1 ${r * 1.4} 0 a${r * 0.45} ${r * 0.45} 0 1 1 -${r * 0.9} 0" fill="none" stroke="${mixHex(L.c, '#000000', 0.12)}" stroke-width="3" opacity=".5"/>`; }
  } else if (sh === 'ring') {
    if (base) {
      s += `<path d="M150 50 a100 100 0 1 0 .01 0 Z M150 118 a32 32 0 1 1 -.01 0 Z" fill="${col}" stroke="${edge}" stroke-width="4" fill-rule="evenodd"/>`;
      if (L && L.cov > 0) { const r = 94 * L.cov; s += `<path d="M150 ${150 - r} a${r} ${r} 0 1 0 .01 0 Z M150 114 a36 36 0 1 1 -.01 0 Z" fill="${L.c}" fill-rule="evenodd" opacity=".96"/>`; }
    } else s += `<circle cx="150" cy="150" r="96" fill="none" stroke="#e4d6c0" stroke-width="3" stroke-dasharray="8 8"/><circle cx="150" cy="150" r="32" fill="none" stroke="#e4d6c0" stroke-width="3" stroke-dasharray="6 6"/>`;
  } else if (sh === 'square') {
    if (base) {
      s += `<rect x="62" y="62" width="176" height="176" rx="26" fill="${col}" stroke="${edge}" stroke-width="10"/><rect x="74" y="74" width="152" height="152" rx="18" fill="${mixHex(col, '#ffffff', 0.25)}"/>`;
      if (L && L.cov > 0) { const h = 74 * L.cov; s += `<rect x="${150 - h}" y="${150 - h}" width="${h * 2}" height="${h * 2}" rx="${Math.min(16, h)}" fill="${L.c}" opacity=".95"/>`; }
    } else s += `<rect x="62" y="62" width="176" height="176" rx="26" fill="none" stroke="#e4d6c0" stroke-width="3" stroke-dasharray="8 8"/>`;
  } else if (sh === 'bowl') {
    s += `<circle cx="150" cy="150" r="112" fill="#e8f0f6" stroke="#b9cbd9" stroke-width="5"/><circle cx="150" cy="150" r="98" fill="#f6fafd"/>`;
    if (base) {
      const R = rng(7); let d = '';
      for (let i = 0; i < 9; i++) { const y = 70 + i * 20, a = 7 + R() * 5, ph = R() * 6; d += `<path d="M${80 + (i % 3) * 3} ${y} q12 ${-a} 24 0 t24 0 t24 0 t24 0 t20 0" fill="none" stroke="${i % 2 ? col : mixHex(col, '#000000', 0.08)}" stroke-width="11" stroke-linecap="round" transform="translate(${-ph} 0)"/>`; }
      s += `<g clip-path="url(#bowlclip)"><clipPath id="bowlclip"><circle cx="150" cy="150" r="92"/></clipPath>${d}</g>`;
      if (L && L.cov > 0) s += `<path d="${wobble(70 * L.cov + 4, 5, 5, 4)}" fill="${L.c}" opacity=".9"/>`;
    } else s += `<circle cx="150" cy="150" r="90" fill="none" stroke="#c7d5e0" stroke-width="3" stroke-dasharray="8 8"/>`;
  } else if (sh === 'roll') {
    s += `<rect x="40" y="82" width="220" height="136" rx="14" fill="#c9a77a" stroke="#a9875a" stroke-width="3"/><rect x="52" y="92" width="196" height="116" rx="10" fill="#8d6e4c" opacity=".35"/>`;
    s += `<rect x="52" y="86" width="196" height="128" rx="12" fill="#26352c"/>`;
    if (base) s += `<rect x="58" y="92" width="184" height="116" rx="10" fill="${col}" stroke="${edge}" stroke-width="2"/>`;
    else s += `<rect x="58" y="92" width="184" height="116" rx="10" fill="none" stroke="#6b7f72" stroke-width="3" stroke-dasharray="8 8"/>`;
  }
  (st.tops || []).forEach(t => { s += topSvg(t.id, t.x, t.y, t.r, t.s, t.v); });
  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
}

// ---------- the bakery scene (behind the counter) ----------
function drawScene() {
  let awning = ''; for (let i = 0; i < 10; i++) awning += `<path d="M${i * 100} 0 h100 v34 a50 30 0 0 1 -100 0 Z" fill="${i % 2 ? '#fff4e0' : '#ff7a8a'}"/>`;
  return `<svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
    <rect width="1000" height="420" fill="#ffe9c9"/>
    <g fill="#ffdcae">${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 90}" y="0" width="45" height="420"/>`).join('')}</g>
    <rect x="420" y="90" width="160" height="150" rx="14" fill="#8fd3ff" stroke="#c98a57" stroke-width="10"/><path d="M500 90 v150 M420 165 h160" stroke="#c98a57" stroke-width="6"/>
    <circle cx="545" cy="125" r="14" fill="#fff3a0"/>
    <rect x="640" y="150" width="300" height="12" rx="6" fill="#c98a57"/><rect x="660" y="112" width="34" height="38" rx="8" fill="#ff9ec4"/><rect x="710" y="104" width="34" height="46" rx="8" fill="#9fe3c3"/><rect x="760" y="116" width="34" height="34" rx="8" fill="#ffe27a"/>
    <rect x="820" y="100" width="90" height="50" rx="10" fill="#fff"/><path d="M830 130 h70" stroke="#ff7a8a" stroke-width="6" stroke-linecap="round"/>
    <rect x="640" y="250" width="300" height="12" rx="6" fill="#c98a57"/><circle cx="680" cy="232" r="18" fill="#e9b872"/><circle cx="730" cy="236" r="14" fill="#f0cf8e"/><path d="M780 262 l24 -40 l24 40Z" fill="#ffd34d"/>
    ${awning}
    <rect y="330" width="1000" height="90" fill="#d9a066"/><rect y="330" width="1000" height="14" fill="#f2c48a"/>
  </svg>`;
}
