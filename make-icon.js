// Redraws the home-screen icons. Usage: node make-icon.js   (needs playwright)
const { chromium } = require('playwright');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#ff8fab"/><circle cx="256" cy="270" r="170" fill="#fff4e2"/>
<circle cx="256" cy="270" r="136" fill="#f0cf8e" stroke="#c9a26a" stroke-width="12"/><circle cx="256" cy="270" r="104" fill="#d93b2b"/>
<g fill="#ffd34d"><rect x="190" y="230" width="44" height="14" rx="7" transform="rotate(20 212 237)"/><rect x="270" y="300" width="44" height="14" rx="7" transform="rotate(-25 292 307)"/><rect x="250" y="210" width="44" height="14" rx="7" transform="rotate(-10 272 217)"/></g>
<circle cx="218" cy="300" r="22" fill="#c8382f" stroke="#9e2420" stroke-width="5"/><circle cx="300" cy="250" r="22" fill="#c8382f" stroke="#9e2420" stroke-width="5"/>
<path d="M256 120 Q290 150 256 190 Q222 150 256 120Z" fill="#3f9d4a"/>
<g fill="#fff"><circle cx="196" cy="86" r="34"/><circle cx="256" cy="72" r="40"/><circle cx="316" cy="86" r="34"/><rect x="176" y="88" width="160" height="40" rx="10"/></g></svg>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  for (const [n, s] of [['icon-1024.png', 1024], ['icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<style>*{margin:0}svg{width:${s}px;height:${s}px;display:block}</style>${svg}`);
    await p.screenshot({ path: n });
  }
  await b.close();
})();
