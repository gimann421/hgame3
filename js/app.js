// Sweet Stack Bakery: game logic.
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
  b.name = String(b.name || 'Baker').slice(0, 14);
  return { baker: b, made: !!s.made, stars: s.stars && typeof s.stars === 'object' ? s.stars : {}, orders: Array.isArray(s.orders) ? s.orders.filter(o => o && o.recipe && RECIPES.some(r => r.id === o.recipe) && o.spec && o.cust) : [], music: s.music !== false };
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }
const totalStars = () => RECIPES.reduce((n, r) => n + (+save.stars[r.id] || 0), 0);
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
  if (r.layers && Math.random() < r.layerChance) spec.layer = pick(r.layers);
  const pool = r.tops.slice(), maxK = totalStars() < 4 ? 2 : 3, k = Math.min(pool.length, 1 + Math.floor(Math.random() * maxK));
  for (let i = 0; i < k; i++) { const id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; spec.tops[id] = DUST.has(id) ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 4); }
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
    const n = DUST.has(id) ? Math.min(10, Math.round((DUST_RANGES[spec.tops[id]][0] + DUST_RANGES[spec.tops[id]][1]) / 2)) : spec.tops[id];
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 40; k++) {
        const x = 70 + R() * 160, y = 70 + R() * 160;
        if (!inBounds(r.shape, x, y)) continue;
        if (k < 39 && out.some(o => Math.hypot(o.x - x, o.y - y) < 24)) continue;
        out.push({ id, x, y, r: R() * 360, s: 0.9 + R() * 0.25, v: Math.floor(R() * 5) }); break;
      }
    }
  });
  return out;
}
const perfectState = (r, spec, seed) => ({ base: spec.base, layer: spec.layer ? { id: spec.layer, cov: 1 } : null, tops: scatter(r, spec, seed || 5), heat: spec.cook ? 0.6 : 0 });

function ticketRows(r, spec) {
  const b = r.bases.find(x => x.id === spec.base);
  let h = `<div class="row"><i class="sw" style="background:${b.color}"></i>${esc(b.name)}</div>`;
  if (spec.layer) h += `<div class="row"><i class="sw" style="background:${LAYERS[spec.layer].color}"></i>${esc(LAYERS[spec.layer].name)} ${esc((r.layerName || '').toLowerCase())}</div>`;
  Object.keys(spec.tops).forEach(id => { const n = spec.tops[id]; h += `<div class="row">${topIcon(id)}<span>${esc(TOPPING_NAMES[id])}</span><span class="cnt">${DUST.has(id) ? DUST_WORD[n] : '×' + n}</span></div>`; });
  if (spec.cook) h += `<div class="row">🔥 ${r.cook.label === 'Oven' ? 'Bake' : r.cook.label === 'Pot' ? 'Cook' : 'Toast'} until golden</div>`;
  return h;
}

// ---------- scoring ----------
function scoreDish(r, spec, st) {
  const lines = [], parts = [];
  const add = (w, s, kind, text) => { parts.push([w, s]); lines.push({ kind, text }); };
  const kindOf = s => s >= 0.85 ? 'good' : s >= 0.4 ? 'meh' : 'bad';
  const want = r.bases.find(b => b.id === spec.base), got = r.bases.find(b => b.id === st.base);
  if (!got) add(0.2, 0, 'bad', `You forgot the ${want.name.toLowerCase()}!`);
  else if (got.id === want.id) add(0.2, 1, 'good', `${want.name}, just right!`);
  else add(0.2, 0.2, 'meh', `It wanted ${want.name.toLowerCase()}, you used ${got.name.toLowerCase()}.`);
  const lw = spec.layer && LAYERS[spec.layer], lname = (r.layerName || 'layer').toLowerCase();
  const gl = st.layer && st.layer.cov > 0.1 ? st.layer : null;
  if (spec.layer) {
    if (!gl) add(0.2, 0, 'bad', `You forgot the ${lw.name.toLowerCase()} ${lname}!`);
    else if (gl.id !== spec.layer) add(0.2, 0.25, 'meh', `It wanted ${lw.name.toLowerCase()} ${lname}, not ${LAYERS[gl.id].name.toLowerCase()}.`);
    else if (gl.cov < 0.7) add(0.2, 0.65, 'meh', `Right ${lname}, but spread a bit more.`);
    else add(0.2, 1, 'good', `Lovely ${lw.name.toLowerCase()} ${lname}!`);
  } else if (gl) add(0.2, 0.5, 'meh', `It didn't need any ${lname}.`);
  const counts = {}; (st.tops || []).forEach(t => { counts[t.id] = (counts[t.id] || 0) + 1; });
  const ids = Object.keys(spec.tops), extras = Object.keys(counts).filter(id => !spec.tops[id]);
  let topSum = 0;
  ids.forEach(id => {
    const n = counts[id] || 0, t = spec.tops[id], nm = TOPPING_NAMES[id].toLowerCase(); let s, txt;
    if (DUST.has(id)) {
      const [lo, hi] = DUST_RANGES[t], d = n < lo ? lo - n : n > hi ? n - hi : 0;
      s = n === 0 ? 0 : d === 0 ? 1 : Math.max(0.2, 1 - 0.15 * d);
      txt = n === 0 ? `You forgot the ${nm}!` : d === 0 ? `The ${nm} is perfect!` : n < lo ? `It needed more ${nm}.` : `That's a lot of ${nm}!`;
    } else {
      s = n === 0 ? 0 : Math.max(0.2, 1 - 0.3 * Math.abs(n - t));
      txt = n === 0 ? `You forgot the ${nm}!` : n === t ? `${t} ${nm}: exactly right!` : `${nm[0].toUpperCase() + nm.slice(1)}: wanted ${t}, you put ${n}.`;
    }
    topSum += s; lines.push({ kind: kindOf(s), text: txt });
  });
  let tops = ids.length ? topSum / ids.length : 1;
  if (extras.length) { tops *= Math.max(0.5, 1 - 0.12 * extras.length); lines.push({ kind: 'meh', text: `Extra ${extras.map(e => TOPPING_NAMES[e].toLowerCase()).join(', ')} wasn't ordered.` }); }
  parts.push([0.4, tops]);
  const h = st.heat || 0, verb = r.cook ? (r.cook.label === 'Oven' ? 'baked' : r.cook.label === 'Pot' ? 'cooked' : 'toasted') : 'cooked';
  if (spec.cook) {
    let s, txt;
    if (h < 0.05) { s = 0; txt = `You forgot to get it ${verb}!`; }
    else if (h < 0.3) { s = 0.3; txt = `It's still raw. Cook it longer!`; }
    else if (h < 0.45) { s = 0.65; txt = `A little pale, but nice.`; }
    else if (h <= 0.78) { s = 1; txt = `Golden and perfect!`; }
    else if (h <= 0.9) { s = 0.6; txt = `A bit too crispy!`; }
    else { s = 0.2; txt = `Oh no, it's burnt!`; }
    add(0.2, s, kindOf(s), txt);
  } else if (h > 0.3) add(0.2, 0.5, 'meh', `It wasn't supposed to be ${verb}.`);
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
const CR_TABS = [
  { id: 'skin', n: 'Skin' }, { id: 'hair', n: 'Hair' }, { id: 'hairColor', n: 'Hair Color' }, { id: 'hat', n: 'Hat' }, { id: 'hatColor', n: 'Hat Color' },
  { id: 'apron', n: 'Apron' }, { id: 'shirt', n: 'Shirt' }, { id: 'eyes', n: 'Eyes' }, { id: 'extra', n: 'Extras' }
];
function showCreator(opts) {
  const first = !!(opts && opts.first); let tab = 'skin';
  app.innerHTML = `<div class="screen creator">
    <div class="bar">${first ? '<span style="width:56px"></span>' : '<button class="btn round" id="back" aria-label="Back">⬅️</button>'}<div class="title">${first ? 'Create your baker!' : 'Your baker'}</div><button class="btn round" id="dice" aria-label="Surprise me">🎲</button></div>
    <div class="stage"><div class="prev" id="prev"></div>
      <div class="namebox">✏️ <input id="nm" maxlength="14" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Baker name"></div></div>
    <div class="panel"><div class="scroll"><nav class="tabs" id="tabs"></nav></div><div class="scroll items" id="items"></div>
      <div class="bottomrow"><button class="btn go" id="done">Let's bake! 🧁</button></div></div></div>`;
  const draw = () => { $('#prev').innerHTML = drawBaker(save.baker); };
  const tabs = () => { $('#tabs').innerHTML = CR_TABS.map(t => `<button class="tab ${t.id === tab ? 'on' : ''}" data-t="${t.id}">${t.n}</button>`).join(''); };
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
  $('#nm').addEventListener('input', e => { save.baker.name = e.target.value.slice(0, 14); persist(); });
  $('#nm').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#tabs').addEventListener('click', e => { const t = e.target.closest('.tab'); if (!t) return; tab = t.dataset.t; Sound.swish(); tabs(); items(); });
  $('#items').addEventListener('click', e => {
    const it = e.target.closest('.it'); if (!it) return; const k = it.dataset.k;
    save.baker[tab] = ['hair', 'hat', 'extra'].includes(tab) ? k : +k; persist(); Sound.pop(); sparkle(e.clientX, e.clientY, 3); draw(); items();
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
      ${nextR ? `<div class="next">${nextR.unlock - ts} more ⭐ to unlock ${nextR.name}! ${nextR.icon}</div>` : '<div class="next">You unlocked everything! 🎉</div>'}
      <div class="bakerbox">${drawBaker(save.baker)}</div></div>
    <div class="scroll orders" id="orders">${save.orders.map((o, i) => orderCard(o, i)).join('')}</div>
    <div class="hubbar"><button class="btn pink" id="free">🎨 Free Bake</button><button class="btn" id="gal">🖼️ Gallery</button><button class="btn" id="edit">✏️ My Baker</button><button class="btn round" id="snd" aria-label="Music">${save.music ? '🎵' : '🔇'}</button></div></div>`;
  $('#orders').addEventListener('click', e => { const c = e.target.closest('[data-o]'); if (c) { Sound.pop(); go('cook', { order: save.orders[+c.dataset.o] }); } });
  $('#free').onclick = () => { Sound.pop(); freePicker(); };
  $('#gal').onclick = () => { Sound.pop(); go('gallery'); };
  $('#edit').onclick = () => { Sound.pop(); go('creator'); };
  $('#snd').onclick = e => { save.music = !save.music; persist(); Sound.music(save.music); e.currentTarget.textContent = save.music ? '🎵' : '🔇'; };
}
function orderCard(o, i) {
  const r = recipeById(o.recipe);
  return `<div class="card" data-o="${i}"><div class="head"><div class="face">${drawCustomer(o.cust, 'wait')}</div><div>${esc(o.cust.name)}<div style="font-size:14px;opacity:.7">wants ${r.icon} ${esc(r.name)}</div></div></div>
    <div class="body"><div class="mini">${drawDish(r, perfectState(r, o.spec, 5))}</div><div class="rows">${ticketRows(r, o.spec)}</div></div>
    <button class="btn go make">Make it!</button></div>`;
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
const emptyState = () => ({ base: null, layer: null, tops: [], heat: 0 });
function showCook(opts) {
  const free = !!opts.free, r = free ? opts.free : recipeById(opts.order.recipe);
  cook = { free, r, order: opts.order || null, spec: free ? null : opts.order.spec, st: emptyState(), tab: 'base', sel: null, hist: [], cooking: false, clearArm: 0, press: null };
  const who = free ? 'Free bake' : esc(opts.order.cust.name);
  app.innerHTML = `<div class="screen cook">
    <div class="bar"><button class="btn round" id="back" aria-label="Back">⬅️</button><div class="title">${r.icon} ${esc(r.name)}${free ? ' (free bake)' : ' for ' + who}</div>
      <button class="btn round" id="undo" aria-label="Undo">↩️</button><button class="btn round" id="clear" aria-label="Start over">🗑️</button>${free ? '<button class="btn round" id="photo" aria-label="Take a photo">📸</button>' : ''}<button class="btn go" id="serve">${free ? 'Done ✓' : 'Serve ✓'}</button></div>
    <div class="work">${free ? '' : `<aside class="ticket"><div class="t">${esc(poss(opts.order.cust.name))} order</div><div class="mini">${drawDish(r, perfectState(r, cook.spec, 5))}</div><div class="rows">${ticketRows(r, cook.spec)}</div></aside>`}
      <div class="dishwrap"><div id="dish"></div></div></div>
    <div class="panel"><div class="scroll"><nav class="tabs" id="tabs"></nav></div><div class="scroll items" id="items"></div></div></div>`;
  cookTabs(); cookItems(); cookDraw();
  $('#back').onclick = () => { if (cook.st.base || cook.st.tops.length || cook.st.layer) { if (!cook.backArm) { cook.backArm = 1; toast('Tap ⬅️ again to leave this dish'); setTimeout(() => { if (cook) cook.backArm = 0; }, 2500); return; } } go('hub'); };
  $('#undo').onclick = undo;
  $('#clear').onclick = () => { if (!cook.clearArm) { cook.clearArm = 1; toast('Tap 🗑️ again to start over'); setTimeout(() => { if (cook) cook.clearArm = 0; }, 2500); return; } cook.clearArm = 0; stopCooking(); push(); cook.st = emptyState(); Sound.swish(); cookDraw(); cookItems(); };
  $('#serve').onclick = serve;
  if (free) $('#photo').onclick = async () => { Sound.pop(); const f = document.createElement('div'); f.id = 'flash'; f.className = 'go'; document.body.appendChild(f); setTimeout(() => f.remove(), 400); await savePhoto(cook.r, cook.st, cook.r.name, 0); toast('Saved to your gallery! 🖼️'); };
  const d = $('#dish');
  d.addEventListener('pointerdown', dishDown); d.addEventListener('pointermove', dishMove);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => d.addEventListener(ev, () => { cook.press = null; }));
}
function cookTabs() {
  const r = cook.r, t = [{ id: 'base', n: '🥣 Base' }];
  if (r.layers) t.push({ id: 'layer', n: '🎨 ' + r.layerName });
  t.push({ id: 'tops', n: '🍴 Toppings' });
  if (r.cook) t.push({ id: 'cook', n: '🔥 ' + r.cook.label });
  $('#tabs').innerHTML = t.map(x => `<button class="tab ${cook.tab === x.id ? 'on' : ''}" data-t="${x.id}">${x.n}</button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('.tab'); if (!b) return; if (cook.tab === 'cook' && b.dataset.t !== 'cook') stopCooking(); cook.tab = b.dataset.t; cook.sel = null; Sound.swish(); cookTabs(); cookItems(); };
}
function cookItems() {
  const r = cook.r, el = $('#items'), st = cook.st;
  if (cook.tab === 'base') {
    el.innerHTML = r.bases.map(b => `<button class="it ${st.base === b.id ? 'on' : ''}" data-b="${b.id}"><i class="sw" style="background:${b.color}"></i>${esc(b.name)}</button>`).join('');
    el.onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; push(); st.base = b.dataset.b; Sound.pop(); sparkle(e.clientX, e.clientY, 3); cookDraw(); cookItems(); };
  } else if (cook.tab === 'layer') {
    el.innerHTML = r.layers.map(id => `<button class="it ${cook.sel === id ? 'on' : ''}" data-l="${id}"><i class="sw" style="background:${LAYERS[id].color}"></i>${esc(LAYERS[id].name)}</button>`).join('') + `<div class="hint">Pick one, then tap or drag on the dish to spread it!</div>`;
    el.onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; cook.sel = b.dataset.l; Sound.pop(); cookItems(); };
  } else if (cook.tab === 'tops') {
    const counts = {}; st.tops.forEach(t => { counts[t.id] = (counts[t.id] || 0) + 1; });
    el.innerHTML = r.tops.map(id => `<button class="it ${cook.sel === id ? 'on' : ''}" data-i="${id}">${counts[id] ? `<span class="badge">${counts[id]}</span>` : ''}${topIcon(id)}${esc(TOPPING_NAMES[id])}</button>`).join('') + `<div class="hint">Pick one, then tap the dish. Drag to sprinkle!</div>`;
    el.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; cook.sel = b.dataset.i; Sound.pop(); cookItems(); };
  } else if (cook.tab === 'cook') {
    el.innerHTML = `<div class="heat"><button class="btn ${cook.cooking ? 'pink' : 'go'} cookbtn" id="cookbtn">${cook.cooking ? '✋ Take it out!' : '🔥 ' + (st.heat > 0.02 ? 'Keep going' : 'Start')}</button></div>
      <div class="heat"><div class="meter"><div class="zone"></div><div class="fill" id="hfill"></div></div><div id="hnote" style="text-align:center"></div></div>`;
    el.onclick = e => { if (e.target.closest('#cookbtn')) { cook.cooking ? stopCooking(true) : startCooking(); } };
    heatUI();
  }
}
function heatUI() {
  const f = $('#hfill'); if (!f) return; const h = cook.st.heat;
  f.style.width = Math.min(100, h * 100) + '%'; f.style.background = h < 0.45 ? '#ffcf6b' : h <= 0.78 ? '#5cc97f' : '#e0533d';
  $('#hnote').textContent = h < 0.05 ? 'Press start. Take it out in the green!' : h < 0.3 ? 'Still raw…' : h < 0.45 ? 'Getting there…' : h <= 0.78 ? 'Golden! 😋' : h <= 0.9 ? 'Getting crispy…' : 'Burnt! 😬';
}
function cookDraw() { const d = $('#dish'); if (!d) return; d.innerHTML = drawDish(cook.r, cook.st); d.classList.toggle('steam', cook.cooking); }
function push() { cook.hist.push(JSON.stringify(cook.st)); if (cook.hist.length > 40) cook.hist.shift(); }
function undo() { if (!cook.hist.length) { Sound.nope(); return; } stopCooking(); cook.st = JSON.parse(cook.hist.pop()); Sound.swish(); cookDraw(); cookItems(); }
function dishPoint(e) {
  const svg = $('#dish svg'); if (!svg) return null; const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : null;
}
function dishDown(e) {
  e.preventDefault(); const p = dishPoint(e); if (!p) return;
  if (cook.tab !== 'layer' && cook.tab !== 'tops') { if (cook.tab === 'base') toast('Pick a base below 👇'); return; }
  if (!cook.sel) { toast(cook.tab === 'layer' ? 'Pick a color below first 👇' : 'Pick a topping below first 👇'); return; }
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
    if (!inBounds(r.shape, p.x, p.y)) { if (tap) { Sound.nope(); const d = $('#dish'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); toast('Keep it on the food!'); } return; }
    const same = st.tops.filter(t => t.id === cook.sel).length;
    if (same >= 30 || st.tops.length >= 90) { if (tap) { Sound.nope(); toast("That's plenty!"); } return; }
    st.tops.push({ id: cook.sel, x: p.x, y: p.y, r: Math.random() * 360, s: 0.95 + Math.random() * 0.2, v: Math.floor(Math.random() * 5) });
    Sound.pop(); if (tap) sparkle(e.clientX, e.clientY, 2);
  }
  cookDraw(); if (cook.tab === 'tops' && tap) cookItems();
}
function startCooking() {
  Sound.unlock(); if (cook.st.heat >= 1) { toast("It's already burnt! Press ↩️ to undo."); return; }
  push(); cook.cooking = true; cook.last = performance.now(); Sound.startSizzle(); cookItems(); cookDraw();
  const loop = t => {
    if (!cook || !cook.cooking) return; const dt = Math.min(0.1, (t - cook.last) / 1000); cook.last = t;
    cook.st.heat = Math.min(1, cook.st.heat + dt * 0.1);
    $('#dish svg') && ($('#dish').innerHTML = drawDish(cook.r, cook.st), $('#dish').classList.add('steam')); heatUI();
    if (cook.st.heat >= 1) { stopCooking(true); toast('Oh no, it burnt! 🔥'); Sound.nope(); return; }
    cookRaf = requestAnimationFrame(loop);
  };
  cookRaf = requestAnimationFrame(loop);
}
function stopCooking(redraw) { cancelAnimationFrame(cookRaf); Sound.stopSizzle(); if (cook && cook.cooking) { cook.cooking = false; if (redraw && $('#items')) { cookItems(); cookDraw(); } } }

async function serve() {
  const st = cook.st; stopCooking();
  if (!st.base && !st.tops.length && !st.layer) { Sound.nope(); toast('Make something first! 🥣'); return; }
  if (cook.free) { await savePhoto(cook.r, st, cook.r.name, 0); Sound.fanfare(3); toast('Yummy! Saved to your gallery 🖼️'); push(); cook.st = emptyState(); cook.hist = []; cook.tab = 'base'; cookTabs(); cookItems(); cookDraw(); return; }
  const o = cook.order, r = cook.r, res = scoreDish(r, o.spec, st), prev = totalStars();
  if (res.stars > (+save.stars[r.id] || 0)) save.stars[r.id] = res.stars;
  const newly = RECIPES.filter(x => x.unlock > prev && x.unlock <= totalStars());
  persist();
  const mood = res.stars === 3 ? 'love' : res.stars === 2 ? 'happy' : 'ok';
  const msgs = { 3: ['Perfect! Yum yum! 😍', "It's just what I wanted!"], 2: ['Delicious! Thank you!', 'Mmm, so tasty!'], 1: ['Thanks! I like it!', 'Aw, thank you!'] };
  savePhoto(r, st, `${r.name} for ${o.cust.name}`, res.stars);
  Sound.fanfare(res.stars);
  showOverlay(`<div class="modal"><div class="big-face">${drawCustomer(o.cust, mood)}</div><h2>${pick(msgs[res.stars])}</h2>
    <div class="stars" id="stars"><span>⭐</span><span>⭐</span><span>⭐</span></div>
    ${newly.length ? `<div style="font-weight:900;font-size:20px;color:#d6476b">🎉 New recipe unlocked: ${newly.map(n => n.icon + ' ' + esc(n.name)).join(', ')}!</div>` : ''}
    <div class="fb">${res.lines.map(l => `<div class="${l.kind}">${esc(l.text)}</div>`).join('')}</div>
    <div class="mbtns"><button class="btn" id="again">Try again</button><button class="btn go" id="next">Next order ➡️</button></div></div>`);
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
  if (!list.length) { g.outerHTML = `<div class="empty">Nothing here yet!<br>Serve an order or make a Free Bake and it shows up here. 🧁</div>`; return; }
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
