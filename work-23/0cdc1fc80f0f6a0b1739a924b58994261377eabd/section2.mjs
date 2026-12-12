// Avant/après de #approche découpés dans les captures pleine page de capture.mjs (main vs branche).
import { createRequire } from 'module'; import { execSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, AV, AP, OUT] = process.argv.map(p => p && path.resolve(p)); fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
async function zone(base, slug, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); });
  const p = await ctx.newPage(); await p.goto(base + (slug === 'accueil' ? '' : slug + '/'), { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => { const s = document.querySelector('#approche, section.approach'); const b = s.getBoundingClientRect(); return { y: b.top + scrollY, h: b.height }; });
  await ctx.close(); return r;
}
const page = await b.newPage({ viewport: { width: 1600, height: 900 } });
async function crop(file, z) {
  return page.evaluate(async ([src, z]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = Math.round(z.h); c.getContext('2d').drawImage(i, 0, -Math.round(z.y)); return c.toDataURL('image/png'); }, ['data:image/png;base64,' + fs.readFileSync(file).toString('base64'), z]);
}
for (const [slug, w, th] of [['accueil', 1440, 'dark'], ['accueil', 1440, 'light'], ['ar', 1440, 'light'], ['accueil', 390, 'dark'], ['ar', 390, 'light'], ['ar', 390, 'dark'], ['en', 390, 'light']]) {
  const n = `${slug}-${w}-${th}.png`;
  const av = await crop(path.join(AV, n), await zone('http://127.0.0.1:18087/', slug, w));
  const ap = await crop(path.join(AP, n), await zone('http://127.0.0.1:18086/', slug, w));
  const col = w === 390 ? 'repeat(2, 420px)' : '1fr 1fr', lib = slug === 'accueil' ? 'FR' : slug.toUpperCase(), t = th === 'dark' ? 'sombre' : 'clair';
  await page.setContent(`<style>body{margin:0;padding:24px;background:#f4f1ea;font:16px system-ui;color:#222}h1{font-size:20px;margin:0 0 16px}.g{display:grid;grid-template-columns:${col};gap:20px;align-items:start}figcaption{font-weight:600;margin:0 0 8px}figure{margin:0}img{width:100%;display:block;border:1px solid #ccc}</style><h1>Section « Notre approche » — avant (main) / après (branche) — ${lib} ${w} ${t}</h1><div class="g"><figure><figcaption>Avant</figcaption><img src="${av}"></figure><figure><figcaption>Après</figcaption><img src="${ap}"></figure></div>`);
  await page.waitForTimeout(200); const o = `avant-apres-approche-${lib.toLowerCase()}-${w}-${t}.png`; await page.screenshot({ path: path.join(OUT, o), fullPage: true }); console.log(o);
}
await b.close();
