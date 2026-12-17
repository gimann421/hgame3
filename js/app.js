// Harper's Happy Bakes: game logic.
const $ = s => document.querySelector(s);
const app = $('#app'), overlay = $('#overlay');
const KEY = 'ssb-save-1';

// ---------- saving ----------
let save = loadSave();
function loadSave() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!s || typeof s !== 'object') s = {};
  const b = Object.assign({}, DEFAULT_BAKER, s.baker && typeof s.baker === 'object' ? s.baker : {});
  b.name = Array.from(String(b.name || 'Baker')).slice(0, 14).join('') || 'Baker';
  return { baker: b, made: !!s.made, stars: s.stars && typeof s.stars === 'object' ? s.stars : {}, earned: Math.max(0, Math.floor(+s.earned || 0), s.stars && typeof s.stars === 'object' ? Object.values(s.stars).reduce((n, v) => n + (Math.min(3, Math.max(0, Math.floor(+v || 0)))), 0) : 0), orders: Array.isArray(s.orders) ? s.orders.filter(o => o && o.recipe && RECIPES.some(r => r.id === o.recipe) && o.spec && o.cust && recipeById(o.recipe).bases.some(b => b.id === o.spec.base) && Object.keys(o.spec.tops || {}).every(id => recipeById(o.recipe).tops.includes(id))) : [], music: s.music !== false, voice: s.voice !== false };
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
const bestStars = () => RECIPES.reduce((n, r) => n + (+save.stars[r.id] || 0), 0);
// Every star she earns counts (replays too), so later recipes can always be reached.
const totalStars = () => Math.max(save.earned || 0, bestStars());
const unlocked = r => totalStars() >= r.unlock;

// ---------- photos (stored on the device, in the game, not in Photos) ----------
const Photos = (() => {
  let db = null, mem = [], nextId = 1;
  const open = () => new Promise(res => {
    if (db) return res(db);
    try {
      const rq = indexedDB.open('ssb-photos', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('p', { keyPath: 'id', autoIncrement: true });
      rq.onsuccess = () => { db = rq.result; res(db); };
      rq.onerror = () => res(null);
    } catch (e) { res(null); }
  });
  const run = (mode, fn) => open().then(d => !d ? null : new Promise(res => { try { const tx = d.transaction('p', mode), r = fn(tx.objectStore('p')); tx.oncomplete = () => res(r && r.result !== undefined ? r.result : true); tx.onerror = () => res(null); } catch (e) { res(null); } }));
  return {
    async add(p) { const r = await run('readwrite', st => st.add(p)); if (r === null) { p.id = nextId++; mem.unshift(p); } },
    async all() { const r = await run('readonly', st => st.getAll()); return (r && r !== true ? r : mem).slice().sort((a, b) => b.t - a.t); },
    async del(id) { const r = await run('readwrite', st => st.delete(id)); mem = mem.filter(p => p.id !== id); return r; }
  };
})();

function makePhoto(recipe, st, title, stars) {
  return new Promise(res => {
    const svg = drawDish(recipe, st).replace('<svg ', '<svg width="600" height="600" ');
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = 720; c.height = 840;
      const x = c.getContext('2d');
      x.fillStyle = '#fff4e2'; x.fillRect(0, 0, 720, 840);
      x.fillStyle = '#ffffff'; x.shadowColor = 'rgba(120,70,30,.25)'; x.shadowBlur = 24; x.beginPath();
      (x.roundRect ? x.roundRect(30, 30, 660, 780, 36) : x.rect(30, 30, 660, 780)); x.fill(); x.shadowBlur = 0;
      x.drawImage(img, 60, 60, 600, 600);
      x.fillStyle = '#5a3a2a'; x.textAlign = 'center'; x.font = '900 46px system-ui, sans-serif'; x.fillText(String(title).slice(0, 26), 360, 725);
      if (stars) { x.font = '56px system-ui, sans-serif'; x.fillStyle = '#ffc233'; x.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), 360, 790); }
      URL.revokeObjectURL(url);
      try { res(c.toDataURL('image/jpeg', 0.85)); } catch (e) { res(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); res(null); };
    img.src = url;
  });
}
async function savePhoto(recipe, st, title, stars) {
  const data = await makePhoto(recipe, st, title, stars);
  if (data) await Photos.add({ data, title, stars: stars || 0, t: Date.now() });
  return !!data;
}

// ---------- voice (she can't read yet, so the game talks) ----------
function speak(text) {
  if (!save.voice || !text || !('speechSynthesis' in window)) return;
  try {
    const ss = window.speechSynthesis; ss.cancel();
    const u = new SpeechSynthesisUtterance(text); u.rate = 0.88; u.pitch = 1.15; u.lang = 'en-US';
    const v = (ss.getVoices() || []).find(x => /en[-_]US/i.test(x.lang) && /samantha|ava|allison|female|zira|google us/i.test(x.name)) || (ss.getVoices() || []).find(x => /^en/i.test(x.lang));
    if (v) u.voice = v;
    ss.speak(u);
  } catch (e) {}
}
const PLURAL = { strawberry: 'strawberries', cherry: 'cherries', tomato: 'tomatoes', 'star candy': 'star candies', 'cheese slice': 'cheese slices', 'dough leaf': 'dough leaves', 'whipped cream': 'dollops of whipped cream', ham: 'ham slices', turkey: 'turkey slices', salami: 'salami slices', chicken: 'chicken pieces', bacon: 'bacon strips', butter: 'butter pats', banana: 'banana slices', mozzarella: 'mozzarella slices', 'choc chips': 'choc chips' };
const plural = (nm, n) => n === 1 ? nm : (PLURAL[nm] || (/[^aeiou]y$/.test(nm) ? nm.slice(0, -1) + 'ies' : nm + 's'));
function orderSpeech(o, r) {
  const sp = o.spec, b = r.bases.find(x => x.id === sp.base);
  const parts = [];
  if (sp.layer) parts.push(`${LAYERS[sp.layer].name} ${r.layerName.toLowerCase()}`);
  Object.keys(sp.tops).forEach(id => { const n = sp.tops[id], nm = TOPPING_NAMES[id].toLowerCase(); parts.push(DUST.has(id) ? `${DUST_WORD[n] === 'lots' ? 'lots of' : DUST_WORD[n]} ${nm}` : `${n} ${plural(nm, n)}`); });
  let t = `${o.cust.name} wants a ${b.name} ${sp.cut && sp.cut !== 'round' ? CUT_NAMES[sp.cut].toLowerCase() + ' ' : ''}${r.name}`;
  if (sp.lid) parts.push(LID_SAY[sp.lid]);
  if (parts.length) t += ' with ' + parts.slice(0, -1).join(', ') + (parts.length > 1 ? ' and ' : '') + parts[parts.length - 1];
  t += '.';
  if (sp.cook) t += ` ${r.cook.verb || (r.cook.label === 'Oven' ? 'Bake' : r.cook.label === 'Pot' ? 'Cook' : 'Toast')} it until golden!`;
  return t;
}

// ---------- small helpers ----------
let toastT = null;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 1800); }
function sparkle(x, y, n = 5) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div'); s.className = 'spark'; s.textContent = ['✨', '⭐', '💖'][i % 3];
    s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.setProperty('--dx', (Math.random() * 90 - 45) + 'px'); s.style.setProperty('--dy', (Math.random() * -70 - 10) + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 800);
  }
}
const pick = a => a[Math.floor(Math.random() * a.length)];
const showOverlay = html => { overlay.innerHTML = html; overlay.hidden = false; };
const hideOverlay = () => { overlay.hidden = true; overlay.innerHTML = ''; };
const poss = n => n + (/s$/i.test(n) ? "'" : "'s");
const bakeryName = () => esc(save.baker.name) + "'s Bakery";
function sizeIcon(r, t) { return t; }

// ---------- orders ----------
function makeSpec(r) {
  const spec = { base: pick(r.bases).id, layer: null, tops: {}, cook: false };
  if (r.cuts) spec.cut = pick(r.cuts);
  if (r.lids) spec.lid = pick(r.lids);
  if (r.layers && Math.random() < r.layerChance) spec.layer = pick(r.layers);
  const put = id => { spec.tops[id] = DUST.has(id) ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 4); };
  if (r.oneOf) { const c = pick(r.oneOf); spec.tops[c] = Math.random() < 0.3 ? 2 : 3; }
  const pool = r.tops.filter(t => !(r.oneOf || []).includes(t)), maxK = totalStars() < 4 ? 2 : 3, k = Math.min(pool.length, 1 + Math.floor(Math.random() * maxK));
  for (let i = 0; i < k; i++) put(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  spec.cook = r.cook ? (r.cook.mode === 'req' ? true : Math.random() < 0.5) : false;
  return spec;
}
function newOrder() {
  const avail = RECIPES.filter(unlocked), newest = avail[avail.length - 1];
  const r = Math.random() < 0.35 ? newest : pick(avail);
  const have = save.orders.map(o => o.cust.name);
  return { id: Date.now() + Math.random(), recipe: r.id, spec: makeSpec(r),
    cust: { kind: pick(CUSTOMER_KINDS), color: pick(CUSTOMER_COLORS), name: pick(CUSTOMER_NAMES.filter(n => !have.includes(n))) } };
}
function ensureOrders() { while (save.orders.length < 3) save.orders.push(newOrder()); persist(); }

function scatter(r, spec, seed) {
  const R = rng(seed), out = [];
  Object.keys(spec.tops).forEach(id => {
    const n = DUST.has(id) ? Math.min(id === 'whip' ? 14 : /^chee|^cheddar/.test(id) ? 20 : 60, Math.round((rangeFor(id, spec.tops[id])[0] + rangeFor(id, spec.tops[id])[1]) / 2)) : spec.tops[id];
    if (id === 'whip') { const rad = r.shape === 'round' ? 58 : 50; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i / n * 6.283; out.push({ id, x: 150 + Math.cos(a) * rad, y: 150 + Math.sin(a) * rad, r: (a * 57.3 + 90) % 360, s: 1.05, v: 0 }); } return; }
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 40; k++) {
        const x = 70 + R() * 160, y = 70 + R() * 160;
        if (!inBounds(r.shape, x, y, spec.cut)) continue;
        if (k < 39 && out.some(o => Math.hypot(o.x - x, o.y - y) < (DUST.has(id) && !isCluster(id) ? 9 : 24))) continue;
        out.push({ id, x, y, r: R() * 360, s: 0.9 + R() * 0.25, v: Math.floor(R() * 5) }); break;
      }
    }
  });
  return out;
}
const perfectState = (r, spec, seed) => ({ base: spec.base, cut: spec.cut || null, lid: spec.lid || null, layer: spec.layer ? { id: spec.layer, cov: 1 } : null, tops: scatter(r, spec, seed || 5), heat: spec.cook ? 0.6 : 0 });

const baseImg = (r, c) => `<span class="pimg">${baseIcon(r, c)}</span>`;
const layerImg = (r, id) => `<span class="pimg">${layerIcon(r.layerName, LAYERS[id].color)}</span>`;
const swatch = (c, drop) => `<i class="sw ${drop ? 'drop' : ''}" style="background:radial-gradient(circle at 35% 30%, ${lt(c, 0.45)}, ${c})"></i>`;
const dotsFor = n => '<span class="lvl">' + '●'.repeat(n) + '</span>';
const AMT_MAX = 30;
function amtState(id, t, c) { if (t == null) return c ? 'no' : ''; if (!c) return ''; const [lo, hi] = DUST.has(id) ? rangeFor(id, t) : [t, t]; return c < lo ? 'low' : c > hi ? 'over' : 'ok'; }
function amtHTML(id, t, c) {
  if (t == null) return `<div class="abar x">${c ? '🚫' : ''}</div>`;
  const s = amtState(id, t, c);
  if (DUST.has(id)) { const [lo, hi] = rangeFor(id, t), AM = amtMaxFor(id); return `<div class="abar dust"><i class="z" style="left:${(lo - 1) / AM * 100}%;width:${(hi - lo + 1) / AM * 100}%"></i><i class="f ${s}" style="width:${Math.min(c, AM) / AM * 100}%"></i></div>`; }
  const S = Math.max(6, t + 3); let cells = '';
  for (let i = 1; i <= S; i++) cells += `<i class="cell ${i <= c ? 'on' : ''} ${i === t ? 'tgt' : ''} ${i <= c ? (i > t ? 'over' : i === t ? 'ok' : 'low') : ''}"></i>`;
  return `<div class="abar cells">${cells}${c > S ? '<b>+</b>' : ''}</div>`;
}
function updateAmt() {
  const el = $('#amt'); if (!el || !cook) return;
  if (cook.free || cook.tab !== 'tops' || !cook.sel) { el.classList.remove('on'); cook.lastAmt = ''; return; }
  const c = cook.st.tops.filter(t => t.id === cook.sel).length, t = cook.spec.tops[cook.sel], s = amtState(cook.sel, t, c);
  el.innerHTML = `<span class="ai">${topIcon(cook.sel)}</span>${amtHTML(cook.sel, t, c)}<span class="am">${{ ok: '✅', over: '⬆️' }[s] || ''}</span>`;
  el.classList.add('on');
  const key = cook.sel + s; if (s === 'ok' && cook.lastAmt !== key) Sound.ding(0); cook.lastAmt = key;
}
function ticketRows(r, spec) {
  const b = r.bases.find(x => x.id === spec.base);
  let h = `<div class="row" title="${esc(b.name)}">${baseImg(r, b.color)}</div>`;
  if (spec.cut) h += `<div class="row" title="${esc(CUT_NAMES[spec.cut])}"><span class="pimg">${cutIcon(spec.cut, b.color)}</span></div>`;
  if (spec.layer) h += `<div class="row" title="${esc(LAYERS[spec.layer].name)}">${layerImg(r, spec.layer)}</div>`;
  if (spec.lid) h += `<div class="row" title="${esc(LID_NAMES[spec.lid])}"><span class="pimg">${lidIcon(spec.lid, b.color)}</span></div>`;
  Object.keys(spec.tops).forEach(id => { const n = spec.tops[id]; h += `<div class="row" title="${esc(TOPPING_NAMES[id])}">${topIcon(id)}${DUST.has(id) ? '' : `<span class="num">${n}</span>`}</div>`; });
  if (spec.cook) h += `<div class="row">🔥<span class="rl">➜</span>😋</div>`;
  return h;
}

// ---------- scoring ----------
function scoreDish(r, spec, st) {
  const lines = [], parts = [];
  const add = (w, s, kind, text, pic) => { parts.push([w, s]); lines.push({ kind, text, pic }); };
  const kindOf = s => s >= 0.85 ? 'good' : s >= 0.4 ? 'meh' : 'bad';
  const want = r.bases.find(b => b.id === spec.base), bp = baseImg(r, want.color), got = r.bases.find(b => b.id === st.base);
  if (!got) add(0.2, 0, 'bad', `You forgot the ${want.name.toLowerCase()}!`, bp);
  else if (got.id === want.id) add(0.2, 1, 'good', `${want.name}, just right!`, bp);
  else add(0.2, 0.2, 'meh', `It wanted ${want.name.toLowerCase()}, you used ${got.name.toLowerCase()}.`, bp);
  if (spec.cut) {
    const cp = `<span class="pimg">${cutIcon(spec.cut, want.color)}</span>`, gc = st.cut || 'round';
    if (gc === spec.cut) add(0.15, 1, 'good', `${CUT_NAMES[spec.cut]} shape, perfect!`, cp);
    else add(0.15, 0.2, spec.cut === 'round' ? 'meh' : 'bad', `It wanted a ${CUT_NAMES[spec.cut].toLowerCase()} cookie.`, cp);
  }
  if (spec.lid) {
    const lpic = `<span class="pimg">${lidIcon(spec.lid, want.color)}</span>`, gl2 = st.lid || 'open';
    if (gl2 === spec.lid) add(0.15, 1, 'good', spec.lid === 'open' ? 'Open top, just right!' : `${LID_NAMES[spec.lid]} top, perfect!`, lpic);
    else add(0.15, 0.2, 'bad', spec.lid === 'open' ? 'It wanted an open top.' : `It wanted a ${LID_NAMES[spec.lid].toLowerCase()} top.`, lpic);
  }
  const lw = spec.layer && LAYERS[spec.layer], lp = spec.layer ? layerImg(r, spec.layer) : '', lname = (r.layerName || 'layer').toLowerCase();
  const gl = st.layer && st.layer.cov > 0.1 ? st.layer : null;
  if (spec.layer) {
    if (!gl) add(0.2, 0, 'bad', `You forgot the ${lw.name.toLowerCase()} ${lname}!`, lp);
    else if (gl.id !== spec.layer) add(0.2, 0.25, 'meh', `It wanted ${lw.name.toLowerCase()} ${lname}, not ${LAYERS[gl.id].name.toLowerCase()}.`, lp);
    else if (gl.cov < 0.7) add(0.2, 0.65, 'meh', `Right ${lname}, but spread a bit more.`, lp);
    else add(0.2, 1, 'good', `Lovely ${lw.name.toLowerCase()} ${lname}!`, lp);
  } else if (gl) add(0.2, 0.5, 'meh', `It didn't need any ${lname}.`, layerImg(r, gl.id));
  const counts = {}; (st.tops || []).forEach(t => { counts[t.id] = (counts[t.id] || 0) + 1; });
  const ids = Object.keys(spec.tops), extras = Object.keys(counts).filter(id => !spec.tops[id]);
  let topSum = 0;
  ids.forEach(id => {
    const n = counts[id] || 0, t = spec.tops[id], nm = TOPPING_NAMES[id].toLowerCase(); let s, txt;
    if (DUST.has(id)) {
      const [lo, hi] = rangeFor(id, t), d = n < lo ? lo - n : n > hi ? n - hi : 0;
      s = n === 0 ? 0 : d === 0 ? 1 : Math.max(0.2, 1 - (isCluster(id) ? 0.15 : 0.03) * d);
      txt = n === 0 ? `You forgot the ${nm}!` : d === 0 ? `The ${nm} is perfect!` : n < lo ? `It needed more ${nm}.` : `That's a lot of ${nm}!`;
    } else {
      s = n === 0 ? 0 : Math.max(0.2, 1 - 0.3 * Math.abs(n - t));
      txt = n === 0 ? `You forgot the ${nm}!` : n === t ? `${t} ${nm}: exactly right!` : `${nm[0].toUpperCase() + nm.slice(1)}: wanted ${t}, you put ${n}.`;
    }
    topSum += s; lines.push({ kind: kindOf(s), text: txt, pic: topIcon(id), bar: amtHTML(id, t, n) });
  });
  let tops = ids.length ? topSum / ids.length : 1;
  if (extras.length) { tops *= Math.max(0.5, 1 - 0.12 * extras.length); lines.push({ kind: 'meh', text: `Extra ${extras.map(e => TOPPING_NAMES[e].toLowerCase()).join(', ')} wasn't ordered.`, pic: topIcon(extras[0]), bar: amtHTML(extras[0], null, counts[extras[0]]) }); }
  parts.push([0.4, tops]);
  const h = st.heat || 0, verb = r.cook ? (r.cook.done || (r.cook.label === 'Oven' ? 'baked' : r.cook.label === 'Pot' ? 'cooked' : 'toasted')) : 'cooked';
  if (spec.cook) {
    let s, txt;
    if (h < 0.05) { s = 0; txt = `You forgot to get it ${verb}!`; }
    else if (h < 0.3) { s = 0.3; txt = `It's still raw. Cook it longer!`; }
    else if (h < 0.45) { s = 0.65; txt = `A little pale, but nice.`; }
    else if (h <= 0.78) { s = 1; txt = `Golden and perfect!`; }
    else if (h <= 0.9) { s = 0.6; txt = `A bit too crispy!`; }
    else { s = 0.2; txt = `Oh no, it's burnt!`; }
    add(0.2, s, kindOf(s), txt, '🔥');
  } else if (h > 0.3) add(0.2, 0.5, 'meh', `It wasn't supposed to be ${verb}.`, '🔥');
  const wsum = parts.reduce((a, p) => a + p[0], 0), pct = parts.reduce((a, p) => a + p[0] * p[1], 0) / wsum;
  return { pct, stars: pct >= 0.85 ? 3 : pct >= 0.6 ? 2 : 1, lines };
}

// ---------- screens ----------
let screen = '', cook = null, cookRaf = 0;
function go(name, arg) {
  stopCooking(); hideOverlay(); screen = name;
  if (name === 'creator') showCreator(arg);
  else if (name === 'hub') showHub();
  else if (name === 'cook') showCook(arg);
  else if (name === 'gallery') showGallery();
}

// ----- baker creator -----
const SKIN_NAMES = ['light skin', 'peach skin', 'tan skin', 'brown skin', 'dark brown skin', 'deep brown skin'];
const HAIR_COL_NAMES = ['black', 'dark brown', 'brown', 'auburn', 'orange', 'red', 'blonde', 'silver', 'pink', 'blue', 'purple', 'green'];
const PAL_NAMES = ['white', 'pink', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'lilac', 'brown', 'gray', 'red'];
const EYE_NAMES = ['brown eyes', 'blue eyes', 'green eyes', 'hazel eyes'];
function speakPick(tab, k) {
  const L = { skin: SKIN_NAMES, hairColor: HAIR_COL_NAMES, hatColor: PAL_NAMES, apron: PAL_NAMES, shirt: PAL_NAMES, eyes: EYE_NAMES };
  if (L[tab]) return speak(L[tab][+k] + (tab === 'apron' ? ' apron' : tab === 'shirt' ? ' shirt' : tab === 'hatColor' ? ' hat' : ''));
  const list = tab === 'hair' ? HAIR_STYLES : tab === 'hat' ? HATS : EXTRAS; const f = list.find(x => x.id === k); if (f) speak(f.name);
}
const CR_TABS = [
  { id: 'skin', n: 'Skin', i: '🧒' }, { id: 'hair', n: 'Hair', i: '💇' }, { id: 'hairColor', n: 'Hair Color', i: '🎨' }, { id: 'hat', n: 'Hat', i: '👨‍🍳' }, { id: 'hatColor', n: 'Hat Color', i: '🖌️' },
  { id: 'apron', n: 'Apron', i: '🥼' }, { id: 'shirt', n: 'Shirt', i: '👕' }, { id: 'eyes', n: 'Eyes', i: '👀' }, { id: 'extra', n: 'Extras', i: '✨' }
];
function showCreator(opts) {
  const first = !!(opts && opts.first); let tab = 'skin';
  app.innerHTML = `<div class="screen creator">
    <div class="bar">${first ? '<span style="width:56px"></span>' : '<button class="btn round" id="back" aria-label="Back">⬅️</button>'}<div class="title">${first ? "Harper's Happy Bakes 🧁" : 'Your baker'}</div><button class="btn round" id="dice" aria-label="Surprise me">🎲</button></div>
    <div class="stage"><div class="prev" id="prev"></div>
      <div class="namebox">✏️ <input id="nm" maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Baker name"></div></div>
    <div class="panel"><div class="scroll"><nav class="tabs" id="tabs"></nav></div><div class="scroll items" id="items"></div>
      <div class="bottomrow"><button class="btn go" id="done">Let's bake! 🧁</button></div></div></div>`;
  const draw = () => { $('#prev').innerHTML = drawBaker(save.baker); };
  const tabs = () => { $('#tabs').innerHTML = CR_TABS.map(t => `<button class="tab ${t.id === tab ? 'on' : ''}" data-t="${t.id}"><span class="ti">${t.i}</span><span class="tt">${t.n}</span></button>`).join(''); };
  const items = () => {
    const b = save.baker; let list = [];
    const sw = (arr, key, nameFn) => arr.map((c, i) => ({ k: i, on: b[key] === i, h: `<i class="sw" style="background:${c}"></i>${nameFn ? nameFn(i) : ''}` }));
    if (tab === 'skin') list = sw(SKINS, 'skin');
    else if (tab === 'hairColor') list = sw(HAIR_COLORS, 'hairColor');
    else if (tab === 'hatColor') list = sw(PALETTE, 'hatColor');
    else if (tab === 'apron') list = sw(PALETTE, 'apron');
    else if (tab === 'shirt') list = sw(PALETTE, 'shirt');
    else if (tab === 'eyes') list = sw(EYES, 'eyes');
    else if (tab === 'hair') list = HAIR_STYLES.map(h => ({ k: h.id, on: b.hair === h.id, h: `<b style="font-size:26px">💇</b>${h.name}` }));
    else if (tab === 'hat') list = HATS.map(h => ({ k: h.id, on: b.hat === h.id, h: `<b style="font-size:26px">👨‍🍳</b>${h.name}` }));
    else if (tab === 'extra') list = EXTRAS.map(h => ({ k: h.id, on: b.extra === h.id, h: `<b style="font-size:26px">✨</b>${h.name}` }));
    $('#items').innerHTML = list.map(i => `<button class="it ${i.on ? 'on' : ''}" data-k="${i.k}">${i.h}</button>`).join('');
  };
  $('#nm').value = save.baker.name;
  $('#nm').addEventListener('input', e => { save.baker.name = Array.from(e.target.value).slice(0, 14).join(''); persist(); });
  $('#nm').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#tabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (!t) return; tab = t.dataset.t; Sound.swish(); speak((CR_TABS.find(x => x.id === tab) || {}).n); tabs(); items(); });
  $('#items').addEventListener('click', e => {
    const it = e.target.closest('.it'); if (!it) return; const k = it.dataset.k;
    save.baker[tab] = ['hair', 'hat', 'extra'].includes(tab) ? k : +k; persist(); speakPick(tab, k); Sound.pop(); sparkle(e.clientX, e.clientY, 3); draw(); items();
  });
  $('#dice').onclick = () => {
    const b = save.baker; b.skin = Math.floor(Math.random() * SKINS.length); b.hair = pick(HAIR_STYLES).id; b.hairColor = Math.floor(Math.random() * HAIR_COLORS.length);
    b.hat = pick(HATS).id; b.hatColor = Math.floor(Math.random() * PALETTE.length); b.apron = Math.floor(Math.random() * PALETTE.length);
    b.shirt = Math.floor(Math.random() * PALETTE.length); b.eyes = Math.floor(Math.random() * EYES.length); b.extra = pick(EXTRAS).id;
    persist(); Sound.pop(); draw(); items();
  };
  $('#done').onclick = () => { if (!save.baker.name.trim()) save.baker.name = 'Baker'; save.made = true; persist(); Sound.ding(2); go('hub'); };
  const back = $('#back'); if (back) back.onclick = () => go('hub');
  draw(); tabs(); items();
}

// ----- the bakery -----
function showHub() {
  ensureOrders();
  const nextR = RECIPES.find(r => !unlocked(r)), ts = totalStars();
  app.innerHTML = `<div class="screen hub">
    <div class="scene">${drawScene()}<div class="sign">${bakeryName()}</div><div class="starcount">⭐ ${ts}</div>
      ${nextR ? `<div class="next"><span class="nx">${nextR.icon}🔒</span><span class="nbar"><i style="width:${Math.round(100 * (ts - (RECIPES.filter(x => x.unlock <= ts).pop().unlock)) / (nextR.unlock - RECIPES.filter(x => x.unlock <= ts).pop().unlock))}%"></i></span><span class="nstars">⭐ ${nextR.unlock - ts}</span></div>` : '<div class="next">🎉🏆🎉</div>'}
      <div class="bakerbox">${drawBaker(save.baker)}</div><div class="ver">v${APP_VERSION}</div></div>
    <div class="scroll orders" id="orders">${save.orders.map((o, i) => orderCard(o, i)).join('')}</div>
    <div class="hubbar"><button class="btn pink" id="free"><span class="bi">🎨</span> Free Bake</button><button class="btn" id="gal"><span class="bi">🖼️</span> Gallery</button><button class="btn" id="edit"><span class="bi">🧑‍🍳</span> My Baker</button><button class="btn round" id="snd" aria-label="Music">${save.music ? '🎵' : '🔇'}</button><button class="btn round" id="vox" aria-label="Voice">${save.voice ? '🔊' : '🔈'}</button></div></div>`;
  $('#orders').addEventListener('click', e => { const c = e.target.closest('[data-o]'); if (c) { Sound.pop(); go('cook', { order: save.orders[+c.dataset.o] }); } });
  $('#free').onclick = () => { Sound.pop(); freePicker(); };
  $('#gal').onclick = () => { Sound.pop(); go('gallery'); };
  $('#edit').onclick = () => { Sound.pop(); go('creator'); };
  $('#vox').onclick = e => { save.voice = !save.voice; persist(); e.currentTarget.textContent = save.voice ? '🔊' : '🔈'; if (save.voice) speak('Hello!'); else if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  $('#snd').onclick = e => { save.music = !save.music; persist(); Sound.music(save.music); e.currentTarget.textContent = save.music ? '🎵' : '🔇'; };
}
function orderCard(o, i) {
  const r = recipeById(o.recipe);
  return `<div class="card" data-o="${i}"><div class="head"><div class="face">${drawCustomer(o.cust, 'wait')}</div><div class="cn">${esc(o.cust.name)}<div class="big">${r.icon}</div></div></div>
    <div class="body"><div class="mini">${drawDish(r, perfectState(r, o.spec, 5))}</div><div class="rows">${ticketRows(r, o.spec)}</div></div>
    <button class="btn go make"><span class="bi">👩‍🍳</span> Make it!</button>${i === 0 && totalStars() === 0 ? '<span class="hand">👆</span>' : ''}</div>`;
}
function freePicker() {
  showOverlay(`<div class="modal"><h2>Free Bake 🎨</h2><div>Make anything you like!</div><div class="pick">${RECIPES.map(r => {
    const ok = unlocked(r), best = +save.stars[r.id] || 0;
    return `<button class="btn ${ok ? '' : 'lock'}" data-r="${r.id}"><b>${ok ? r.icon : '🔒'}</b>${esc(r.name)}<small>${ok ? (best ? '★'.repeat(best) : '&nbsp;') : r.unlock + ' ⭐'}</small></button>`;
  }).join('')}</div><button class="btn" id="mclose">Close</button></div>`);
  $('#mclose').onclick = hideOverlay;
  overlay.querySelector('.pick').onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; const r = recipeById(b.dataset.r); if (!unlocked(r)) { Sound.nope(); toast(`Earn ${r.unlock} ⭐ to unlock ${r.name}!`); return; } Sound.pop(); go('cook', { free: r }); };
}

// ----- cooking -----
const emptyState = () => ({ base: null, cut: null, lid: null, layer: null, tops: [], heat: 0 });
function showCook(opts) {
  const free = !!opts.free, r = free ? opts.free : recipeById(opts.order.recipe);
  cook = { free, r, order: opts.order || null, spec: free ? null : opts.order.spec, st: emptyState(), tab: 'base', sel: null, hist: [], cooking: false, clearArm: 0, press: null };
  const who = free ? 'Free bake' : esc(opts.order.cust.name);
  app.innerHTML = `<div class="screen cook">
    <div class="bar"><button class="btn round" id="back" aria-label="Back">⬅️</button><div class="title"><span class="bi">${r.icon}</span> ${free ? '🎨' : esc(who)}</div>
      <button class="btn round" id="undo" aria-label="Undo">↩️</button><button class="btn round" id="clear" aria-label="Start over">🗑️</button>${free ? '<button class="btn round" id="photo" aria-label="Take a photo">📸</button>' : ''}<button class="btn round" id="vox" aria-label="Voice">${save.voice ? '🔊' : '🔈'}</button><button class="btn go" id="serve"><span class="bi">✅</span> ${free ? 'Done' : 'Serve'}</button></div>
    <div class="work">${free ? '' : `<aside class="ticket" id="ticket" role="button" aria-label="Hear the order"><div class="t"><span class="face">${drawCustomer(opts.order.cust, 'wait')}</span><span class="spk">🔊</span></div><div class="mini">${drawDish(r, perfectState(r, cook.spec, 5))}</div><div class="rows">${ticketRows(r, cook.spec)}</div></aside>`}
      <div class="dishwrap"><div class="amt" id="amt"></div><div id="dish"></div></div></div>
    <div class="panel"><div class="scroll"><nav class="tabs" id="tabs"></nav></div><div class="scroll items" id="items"></div></div></div>`;
  cookTabs(); cookItems(); cookDraw();
  $('#vox').onclick = e => { save.voice = !save.voice; persist(); e.currentTarget.textContent = save.voice ? '🔊' : '🔈'; if (save.voice) speak(free ? 'Free bake' : orderSpeech(cook.order, r)); else if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  if (!free) { $('#ticket').onclick = () => speak(orderSpeech(cook.order, r)); speak(orderSpeech(cook.order, r)); } else speak('Make anything you like!');
  $('#back').onclick = () => { if (cook.st.base || cook.st.tops.length || cook.st.layer) { if (!cook.backArm) { cook.backArm = 1; armBtn('#back', 'Tap again to leave'); setTimeout(() => { if (cook) cook.backArm = 0; }, 2500); return; } } go('hub'); };
  $('#undo').onclick = undo;
  $('#clear').onclick = () => { if (!cook.clearArm) { cook.clearArm = 1; armBtn('#clear', 'Tap again to start over'); setTimeout(() => { if (cook) cook.clearArm = 0; }, 2500); return; } cook.clearArm = 0; stopCooking(); push(); cook.st = emptyState(); Sound.swish(); cookDraw(); cookItems(); };
  $('#serve').onclick = serve;
  if (free) $('#photo').onclick = async () => { Sound.pop(); const f = document.createElement('div'); f.id = 'flash'; f.className = 'go'; document.body.appendChild(f); setTimeout(() => f.remove(), 400); await savePhoto(cook.r, cook.st, cook.r.name, 0); toast('Saved to your gallery! 🖼️'); };
  const d = $('#dish');
  d.addEventListener('pointerdown', dishDown); d.addEventListener('pointermove', dishMove);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => d.addEventListener(ev, () => { cook.press = null; }));
}
function armBtn(sel, msg) { const b = $(sel); if (b) { b.classList.add('armed'); setTimeout(() => b.classList.remove('armed'), 2500); } toast(msg); speak(msg); }
function nudge(msg) { const it = $('#items'); if (it) { it.classList.remove('pulse'); void it.offsetWidth; it.classList.add('pulse'); } speak(msg); }
function cookTabs() {
  const r = cook.r, t = [{ id: 'base', i: '🥣', n: 'Base' }];
  if (r.cuts) t.push({ id: 'cut', i: '✂️', n: 'Cutter' });
  if (r.layers) t.push({ id: 'layer', i: { Frosting: '🧁', Glaze: '🍩', Sauce: '🍅', Syrup: '🍯', Spread: '🧈', Filling: '🥧' }[r.layerName] || '🎨', n: r.layerName });
  if (r.lids) t.push({ id: 'lid', i: '🫓', n: 'Top Crust' });
  t.push({ id: 'tops', i: '🍓', n: 'Toppings' });
  if (r.cook) t.push({ id: 'cook', i: r.cook.icon || (r.cook.label === 'Pot' ? '🍲' : r.cook.label === 'Toaster' ? '🍞' : '🔥'), n: r.cook.label });
  cook.tabList = t;
  $('#tabs').innerHTML = t.map(x => `<button class="tab ${cook.tab === x.id ? 'on' : ''}" data-t="${x.id}"><span class="ti">${x.i}</span><span class="tt">${x.n}</span></button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('.tab'); if (!b) return; if (cook.tab === 'cook' && b.dataset.t !== 'cook') stopCooking(); cook.tab = b.dataset.t; cook.sel = null; Sound.swish(); speak(cook.tabList.find(x => x.id === cook.tab).n); cookTabs(); cookItems(); cookDraw(); };
}
function cookItems() {
  const r = cook.r, el = $('#items'), st = cook.st;
  if (cook.tab === 'base') {
    el.innerHTML = r.bases.map(b => `<button class="it ${st.base === b.id ? 'on' : ''}" data-b="${b.id}">${baseImg(r, b.color)}<span class="nm">${esc(b.name)}</span>${!st.base && b === r.bases[0] ? '<span class="hand">👆</span>' : ''}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; push(); st.base = b.dataset.b; speak(r.bases.find(x => x.id === st.base).name); Sound.pop(); sparkle(e.clientX, e.clientY, 3); cookDraw(); cookItems(); };
  } else if (cook.tab === 'cut') {
    const bc = (r.bases.find(b => b.id === st.base) || r.bases[0]).color;
    el.innerHTML = r.cuts.map(id => `<button class="it ${(st.cut || 'round') === id ? 'on' : ''}" data-c="${id}"><span class="pimg">${cutIcon(id, bc)}</span><span class="nm">${esc(CUT_NAMES[id])}</span>${!st.cut && id === 'star' ? '<span class="hand">👆</span>' : ''}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; push(); st.cut = b.dataset.c; speak(CUT_NAMES[st.cut]); Sound.pop(); sparkle(e.clientX, e.clientY, 4); cookDraw(); cookItems(); };
  } else if (cook.tab === 'lid') {
    const bc = (r.bases.find(b => b.id === st.base) || r.bases[0]).color;
    el.innerHTML = r.lids.map(id => `<button class="it ${(st.lid || 'open') === id ? 'on' : ''}" data-d="${id}"><span class="pimg">${lidIcon(id, bc)}</span><span class="nm">${esc(LID_NAMES[id])}</span>${!st.lid && id === 'lattice' ? '<span class="hand">👆</span>' : ''}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; push(); st.lid = b.dataset.d; speak(LID_NAMES[st.lid] + ' top'); Sound.pop(); sparkle(e.clientX, e.clientY, 4); cookDraw(); cookItems(); };
  } else if (cook.tab === 'layer') {
    el.innerHTML = r.layers.map(id => `<button class="it ${cook.sel === id ? 'on' : ''}" data-l="${id}">${layerImg(r, id)}<span class="nm">${esc(LAYERS[id].name)}</span>${!cook.sel && id === r.layers[0] ? '<span class="hand">👆</span>' : ''}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; cook.sel = b.dataset.l; speak(LAYERS[cook.sel].name + ' ' + r.layerName.toLowerCase()); Sound.pop(); cookItems(); cookDraw(); };
  } else if (cook.tab === 'tops') {
    const counts = {}; st.tops.forEach(t => { counts[t.id] = (counts[t.id] || 0) + 1; });
    el.innerHTML = r.tops.map(id => `<button class="it ${cook.sel === id ? 'on' : ''}" data-i="${id}">${counts[id] ? `<span class="badge">${counts[id]}</span>` : ''}${topIcon(id)}<span class="nm">${esc(TOPPING_NAMES[id])}</span>${!cook.sel && id === r.tops[0] ? '<span class="hand">👆</span>' : ''}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; cook.sel = b.dataset.i; speak(TOPPING_NAMES[cook.sel]); Sound.pop(); cookItems(); cookDraw(); };
  } else if (cook.tab === 'cook') {
    el.innerHTML = `<div class="heat"><button class="btn ${cook.cooking ? 'pink' : 'go'} cookbtn" id="cookbtn">${cook.cooking ? '<span class="bi">✋</span>' : '<span class="bi">▶️</span>🔥'}</button>${!cook.cooking && st.heat < 0.05 ? '<span class="hand">👆</span>' : ''}</div>
      <div class="heat"><div class="meter"><div class="zone"></div><div class="fill" id="hfill"></div></div><div id="hnote" class="hface"></div></div>`;
    el.onclick = e => { if (e.target.closest('#cookbtn')) { cook.cooking ? stopCooking(true) : startCooking(); } };
    heatUI();
  }
}
function heatUI() {
  const f = $('#hfill'); if (!f) return; const h = cook.st.heat;
  f.style.width = Math.min(100, h * 100) + '%'; f.style.background = h < 0.45 ? '#ffcf6b' : h <= 0.78 ? '#5cc97f' : '#e0533d';
  $('#hnote').textContent = h < 0.05 ? '🥣' : h < 0.3 ? '😐' : h < 0.45 ? '🙂' : h <= 0.78 ? '😋' : h <= 0.9 ? '😬' : '🔥';
  const cb = $('#cookbtn'); if (cb) cb.classList.toggle('pulse', cook.cooking && h >= 0.45 && h <= 0.78);
  if (cook.cooking && h >= 0.45 && h <= 0.78 && !cook.zoneSaid) { cook.zoneSaid = 1; speak('Now! Take it out!'); }
}
function cookDraw() {
  const d = $('#dish'); if (!d) return; d.innerHTML = drawDish(cook.r, cook.st); d.classList.toggle('steam', !!cook.cooking || Date.now() < (cook.steamUntil || 0));
  const st = cook.st, need = (cook.tab === 'layer' && cook.sel && !(st.layer && st.layer.cov > 0)) || (cook.tab === 'tops' && cook.sel && !st.tops.length);
  if (need) d.insertAdjacentHTML('beforeend', '<span class="hand dishhand">👆</span>');
  updateAmt();
}
function push() { cook.hist.push(JSON.stringify(cook.st)); if (cook.hist.length > 40) cook.hist.shift(); }
function undo() { if (!cook.hist.length) { Sound.nope(); return; } stopCooking(); cook.st = JSON.parse(cook.hist.pop()); Sound.swish(); cookDraw(); cookItems(); }
function dishPoint(e) {
  const svg = $('#dish svg'); if (!svg) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : null;
}
function dishDown(e) {
  e.preventDefault(); const p = dishPoint(e); if (!p) return;
  if (cook.tab !== 'layer' && cook.tab !== 'tops') { if (cook.tab === 'base') nudge('Pick a base'); return; }
  if (!cook.sel) { nudge(cook.tab === 'layer' ? 'Pick one first' : 'Pick a topping first'); return; }
  push(); cook.press = { x: p.x, y: p.y, cx: e.clientX, cy: e.clientY, tap: true }; applyAt(p, e, true);
}
function dishMove(e) {
  if (!cook.press) return; const p = dishPoint(e); if (!p) return;
  const d = Math.hypot(p.x - cook.press.x, p.y - cook.press.y);
  if (cook.tab === 'layer' && d > 12) { cook.press.x = p.x; cook.press.y = p.y; applyAt(p, e, false); }
  else if (cook.tab === 'tops' && DUST.has(cook.sel) && d > 26) { cook.press.x = p.x; cook.press.y = p.y; applyAt(p, e, false); }
}
function applyAt(p, e, tap) {
  const st = cook.st, r = cook.r;
  if (cook.tab === 'layer') {
    const cur = st.layer && st.layer.id === cook.sel ? st.layer.cov : (st.layer ? st.layer.cov : 0);
    st.layer = { id: cook.sel, cov: clamp(cur + (tap ? 0.3 : 0.07), 0, 1) }; Sound.swish();
  } else {
    if (!inBounds(r.shape, p.x, p.y, cook.st.cut)) { if (tap) { Sound.nope(); const d = $('#dish'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); speak('Keep it on the food!'); } return; }
    const same = st.tops.filter(t => t.id === cook.sel).length;
    if (same >= (isCluster(cook.sel) ? 30 : 130) || st.tops.length >= 300) { if (tap) { Sound.nope(); speak("That's plenty!"); } return; }
    const spread = DUST.has(cook.sel) && !/^chee|^cheddar|^whip/.test(cook.sel);
    const k = spread ? 4 : 1;
    for (let q = 0; q < k && st.tops.length < 300; q++) {
      let x = p.x, y = p.y;
      if (q) { for (let z = 0; z < 8; z++) { const a = Math.random() * 6.283, d = 14 + Math.random() * 22, nx = p.x + Math.cos(a) * d, ny = p.y + Math.sin(a) * d; if (inBounds(r.shape, nx, ny, st.cut)) { x = nx; y = ny; break; } } }
      st.tops.push({ id: cook.sel, x, y, r: Math.random() * 360, s: 0.95 + Math.random() * 0.2, v: Math.floor(Math.random() * 5) });
    }
    Sound.pop(); if (tap) sparkle(e.clientX, e.clientY, 2);
  }
  cookDraw(); if (cook.tab === 'tops' && tap) cookItems();
}
function startCooking() {
  cook.zoneSaid = 0;
  Sound.unlock(); if (cook.st.heat >= 1) { speak('Oh no, it is burnt. Press undo.'); return; }
  push(); cook.cooking = true; cook.last = performance.now(); Sound.startSizzle(); cookItems(); cookDraw();
  const loop = t => {
    if (!cook || !cook.cooking) return; const dt = Math.min(0.1, (t - cook.last) / 1000); cook.last = t;
    cook.st.heat = Math.min(1, cook.st.heat + dt * 0.1);
    $('#dish svg') && ($('#dish').innerHTML = drawDish(cook.r, cook.st), $('#dish').classList.add('steam')); heatUI();
    if (cook.st.heat >= 1) { stopCooking(true); speak('Oh no, it burnt!'); Sound.nope(); return; }
    cookRaf = requestAnimationFrame(loop);
  };
  cookRaf = requestAnimationFrame(loop);
}
function stopCooking(redraw) { cancelAnimationFrame(cookRaf); Sound.stopSizzle(); if (cook && cook.cooking) { cook.cooking = false; if (cook.st.heat >= 0.3) { cook.steamUntil = Date.now() + 3500; setTimeout(() => { if (cook && $('#dish') && screen === 'cook') cookDraw(); }, 3600); } if (redraw && $('#items')) { cookItems(); cookDraw(); } } }

async function serve() {
  const st = cook.st; stopCooking();
  if (!st.base && !st.tops.length && !st.layer) { Sound.nope(); speak('Make something first!'); return; }
  if (cook.free) { await savePhoto(cook.r, st, cook.r.name, 0); Sound.fanfare(3); toast('Yummy! Saved to your gallery 🖼️'); push(); cook.st = emptyState(); cook.hist = []; cook.tab = 'base'; cookTabs(); cookItems(); cookDraw(); return; }
  const o = cook.order, r = cook.r, res = scoreDish(r, o.spec, st), prev = totalStars();
  save.earned = totalStars() + res.stars;
  if (res.stars > (+save.stars[r.id] || 0)) save.stars[r.id] = res.stars;
  const newly = RECIPES.filter(x => x.unlock > prev && x.unlock <= totalStars());
  persist();
  const mood = res.stars === 3 ? 'love' : res.stars === 2 ? 'happy' : 'ok';
  const msgs = { 3: ['Perfect! Yum yum! 😍', "It's just what I wanted!"], 2: ['Delicious! Thank you!', 'Mmm, so tasty!'], 1: ['Thanks! I like it!', 'Aw, thank you!'] };
  savePhoto(r, st, `${r.name} for ${o.cust.name}`, res.stars);
  Sound.fanfare(res.stars);
  showOverlay(`<div class="modal"><div class="big-face">${drawCustomer(o.cust, mood)}</div>
    <div class="stars" id="stars"><span>⭐</span><span>⭐</span><span>⭐</span></div>
    ${newly.length ? `<div style="font-weight:900;font-size:20px;color:#d6476b">🎉 New recipe unlocked: ${newly.map(n => n.icon + ' ' + esc(n.name)).join(', ')}!</div>` : ''}
    <div class="fb">${res.lines.map(l => `<div class="fr"><span class="pic">${l.pic || ''}</span>${l.bar ? `<span class="rb">${l.bar}</span>` : ''}<span class="mark">${{ good: '✅', meh: '🟡', bad: '❌' }[l.kind]}</span><small>${esc(l.text)}</small></div>`).join('')}</div>
    <div class="mbtns"><button class="btn" id="again" aria-label="Try again"><span class="bi">🔄</span></button><button class="btn go" id="next" aria-label="Next order"><span class="bi">➡️</span></button></div></div>`);
  speak(`${['', 'One star!', 'Two stars!', 'Three stars! Perfect!'][res.stars]} ${o.cust.name} says ${{ 3: 'yum!', 2: 'thank you!', 1: 'thanks!' }[res.stars]}`);
  const spans = overlay.querySelectorAll('#stars span');
  for (let i = 0; i < res.stars; i++) setTimeout(() => { if (!spans[i] || overlay.hidden) return; spans[i].classList.add('on'); Sound.ding(i); }, 350 + i * 450);
  $('#again').onclick = () => { hideOverlay(); go('cook', { order: o }); };
  $('#next').onclick = () => { save.orders = save.orders.filter(x => x.id !== o.id); persist(); go('hub'); };
}

// ----- gallery -----
async function showGallery() {
  app.innerHTML = `<div class="screen"><div class="bar"><button class="btn round" id="back" aria-label="Back">⬅️</button><div class="title">🖼️ My Bakes</div><span style="width:56px"></span></div><div class="gal" id="gal"></div></div>`;
  $('#back').onclick = () => go('hub');
  const list = await Photos.all(), g = $('#gal'); if (!g || screen !== 'gallery') return;
  if (!list.length) { g.outerHTML = `<div class="empty">🧁🖼️<br><span style="font-size:60px">👆</span></div>`; return; }
  g.innerHTML = list.map(p => `<button data-id="${p.id}"><img alt="${esc(p.title)}" src="${p.data}"></button>`).join('');
  g.onclick = e => {
    const b = e.target.closest('[data-id]'); if (!b) return; const p = list.find(x => x.id === +b.dataset.id); if (!p) return; Sound.pop();
    showOverlay(`<div class="modal"><img class="viewimg" src="${p.data}" alt="${esc(p.title)}"><div class="mbtns"><button class="btn warn" id="vdel">🗑️ Delete</button><button class="btn go" id="vclose">Close</button></div></div>`);
    let armed = false; $('#vclose').onclick = hideOverlay;
    $('#vdel').onclick = async e2 => { if (!armed) { armed = true; e2.currentTarget.textContent = 'Tap again to delete'; return; } await Photos.del(p.id); hideOverlay(); showGallery(); };
  };
}

// ---------- start ----------
document.addEventListener('pointerdown', () => { Sound.unlock(); if (save.music && !Sound.started) { Sound.started = true; Sound.music(true); } }, { once: false });
['gesturestart', 'dblclick'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));
go(save.made ? 'hub' : 'creator', { first: !save.made });
