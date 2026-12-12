// Vérifie la démo en ligne : node outils/verifier-demo.mjs <racine de _maq/ avec / final>
import { createRequire } from 'module';
import { execSync } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const ROOT = process.argv[2];
const pages = ['index.html'];
for (const M of ['M1', 'M2', 'M3', 'M3v2', 'M3v3']) for (const l of ['fr', 'ar']) for (const t of ['light', 'dark']) pages.push(`${M}/${l}.html?theme=${t}`);
const FILTRE = process.argv[3] ? new RegExp(process.argv[3]) : null;
if (FILTRE) pages.splice(0, pages.length, ...pages.filter(x => FILTRE.test(x)));
const b = await chromium.launch();
let ko = 0; const lignes = [];
for (const w of [390, 1440]) for (const pg of pages) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 } });
  const p = await ctx.newPage();
  const errs = [], bad = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  p.on('response', r => { if (r.status() >= 400 && r.url().includes('/_maq/') || r.status() >= 400 && r.url().includes('website-zamania')) bad.push(r.status() + ' ' + r.url()); });
  await p.goto(ROOT + pg, { waitUntil: 'load', timeout: 90000 });
  // raw.githack.com : écran « External Content Notice » au premier accès (un clic, cookie d'un an sur le dépôt)
  if (/External Content Notice/.test(await p.title())) { await Promise.all([p.waitForNavigation({ waitUntil: 'load', timeout: 90000 }), p.click('form button')]); await p.waitForTimeout(800); }
  errs.length = 0; bad.length = 0;  // seules comptent les requêtes de la maquette
  let r = { page: pg, w };
  if (pg !== 'index.html') {
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); });
    await p.waitForTimeout(2000);
    Object.assign(r, await p.evaluate(async () => {
      await document.fonts.ready;
      const loaded = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, ''));
      return {
        theme: document.documentElement.getAttribute('data-theme') || 'light', dir: document.documentElement.dir || 'ltr',
        maq: document.documentElement.dataset.maquette, css: document.styleSheets.length,
        polices: [...new Set(loaded)].join('+'),
        casse: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().width > 0).length,
        ovf: document.documentElement.scrollWidth - innerWidth,
        barre: document.querySelectorAll('.mq-barre a').length,
        effets: getComputedStyle(document.querySelector('.cta-primary')).animationName,
      };
    }));
    // Bascules : thème inverse, autre langue, autre variante
    const urlTheme = await p.evaluate(() => [...document.querySelectorAll('.mq-barre a')].find(a => !a.hasAttribute('aria-current') && /^(Clair|Sombre)$/.test(a.textContent)).href);
    await p.goto(urlTheme, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(800);
    const t2 = await p.evaluate(() => document.documentElement.getAttribute('data-theme') || 'light');
    await p.goto(await p.getAttribute('.mq-barre a:not([aria-current]):text-matches("^(FR|AR)$")', 'href'), { waitUntil: 'load', timeout: 90000 });
    const d2 = await p.evaluate(() => document.documentElement.dir || 'ltr');
    await p.goto(await p.getAttribute('.mq-barre a:not([aria-current]):text-matches("^M[123]$|^M3 v2$")', 'href'), { waitUntil: 'load', timeout: 90000 });
    const m2 = await p.evaluate(() => document.documentElement.dataset.maquette);
    r.bascule = (t2 !== r.theme && d2 !== r.dir && m2 !== r.maq) ? 'ok' : `KO ${t2}/${d2}/${m2}`;
    const okPolice = /Cormorant Garamond/.test(r.polices) && (r.dir === 'rtl' ? /Tajawal/.test(r.polices) : /Work Sans/.test(r.polices));
    if (r.casse || r.ovf > 0 || !okPolice || r.bascule !== 'ok' || r.effets !== 'none') ko++;
  }
  r.err = errs.length; r['4xx'] = bad.length; if (errs.length || bad.length) { ko++; r.details = [...errs, ...bad].slice(0, 3); }
  lignes.push(r); console.log(JSON.stringify(r));
  await ctx.close();
}
await b.close();
console.log(ko ? `ÉCHECS : ${ko}` : `OK : ${lignes.length} chargements, 0 échec`);
process.exit(ko ? 1 : 0);
