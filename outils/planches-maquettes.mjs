import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire(import.meta.url); const { chromium } = require(process.env.PW);
const [, , src, out] = process.argv; fs.mkdirSync(out, { recursive: true });
const NOMS = { actuel: 'Actuel (main)', m1: 'M1 · Deux niveaux', m2: 'M2 · Question estompée', m3: 'M3 · Filet' };
const T = { light: 'clair', dark: 'sombre' };
const img = (v, f) => 'data:image/png;base64,' + fs.readFileSync(path.join(src, v, f)).toString('base64');
const fig = (v, f, w, cap) => `<figure style="margin:0"><figcaption style="padding:0 0 6px;color:#fff">${cap}</figcaption><img src="${img(v, f)}" style="display:block;width:${w}px"></figure>`;
const b = await chromium.launch(); const page = await b.newPage();
async function board(name, cols, cells) {
  await page.setViewportSize({ width: 400, height: 300 });
  await page.setContent(`<body style="margin:0;background:#6b7280;font:600 15px system-ui"><div style="display:grid;grid-template-columns:repeat(${cols},max-content);gap:14px;padding:14px;width:max-content">${cells.join('')}</div></body>`);
  await page.waitForLoadState('load');
  const s = await page.evaluate(() => ({ w: document.body.firstElementChild.scrollWidth, h: document.body.firstElementChild.scrollHeight }));
  await page.setViewportSize({ width: s.w, height: Math.min(s.h, 10000) });
  await page.screenshot({ path: path.join(out, name), fullPage: true });
}
for (const v of ['actuel', 'm1', 'm2', 'm3']) {
  await board(`${v}-1440.png`, 2, ['fr', 'ar'].flatMap(lg => ['light', 'dark'].map(t => fig(v, `cta-${lg}-1440-${t}.png`, 720, `${NOMS[v]} · ${lg.toUpperCase()} 1440 px ${T[t]}`))));
  await board(`${v}-390.png`, 4, ['fr', 'ar'].flatMap(lg => ['light', 'dark'].map(t => fig(v, `cta-${lg}-390-${t}.png`, 390, `${NOMS[v]} · ${lg.toUpperCase()} 390 ${T[t]}`))));
}
await board('synthese-1440-fr-clair.png', 2, ['actuel', 'm1', 'm2', 'm3'].map(v => fig(v, 'cta-fr-1440-light.png', 720, NOMS[v])));
await board('synthese-390.png', 4, [...['actuel', 'm1', 'm2', 'm3'].map(v => fig(v, 'cta-fr-390-light.png', 390, `${NOMS[v]} · FR clair`)), ...['actuel', 'm1', 'm2', 'm3'].map(v => fig(v, 'cta-ar-390-dark.png', 390, `${NOMS[v]} · AR sombre`))]);
await board('hero-1920.png', 2, ['light', 'dark'].flatMap(t => [fig('actuel', `hero-fr-1920-${t}.png`, 960, `Hero 1920 px ${T[t]} · actuel (marges de 260 px)`), fig('m1', `hero-fr-1920-${t}.png`, 960, `Hero 1920 px ${T[t]} · pleine largeur (commun M1–M3)`)]));
await b.close();
