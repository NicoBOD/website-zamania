// Texte agrandi (100, 130, 160, 200 %) dans Chromium, WebKit et Firefox : aucun élément de la démo ne sort de la figure,
// et la largeur de page est la même avec et sans la démo. Texte agrandi : scrollWidth de la page et éléments de la démo qui dépassent la figure, avec CSS candidate optionnelle.
import { createRequire } from 'module'; import { execSync } from 'child_process'; import fs from 'fs';
const require = createRequire(import.meta.url);
const pw = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, BASE, W, CSSF] = process.argv; const extra = CSSF ? fs.readFileSync(CSSF, 'utf8') : '';
const out = []; let ok = true;
for (const nom of ['chromium', 'webkit', 'firefox']) { const b = await pw[nom].launch();
for (const ech of [100, 130, 160, 200]) for (const lang of ['', 'en/', 'ar/']) {
  const p = await b.newPage({ viewport: { width: +W, height: 900 } });
  await p.addInitScript(() => { localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); });
  await p.goto(BASE + lang, { waitUntil: 'networkidle' }); await p.addStyleTag({ content: `html{font-size:${ech}% !important}` + extra });
  const avant = await p.evaluate(() => document.documentElement.scrollWidth);
  let pire = null;
  for (const t of ['#aw-t1', '#aw-t2', '#aw-t3']) { await p.locator(t).click(); await p.waitForTimeout(400);
  const r = await p.evaluate(() => { const f = document.querySelector('.agent-demo'), fr = f.getBoundingClientRect(); const dep = [];
    for (const e of f.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > fr.right + 1 || r.left < fr.left - 1) && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]') && !e.matches('.aw-cursor, .aw-cursor *')) dep.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${(e.textContent || '').trim().slice(0, 30)}`); }
    return { sw: document.documentElement.scrollWidth, figure: Math.round(fr.width), dep: dep.slice(0, 6), n: dep.length, h: Math.round(fr.height) }; });
  r.sw = Math.max(r.sw, avant); if (!pire || r.n > pire.n || r.sw > pire.sw) pire = r; }
  const r = pire; r.swSansDemo = await p.evaluate(() => { const f = document.querySelector('.agent-demo'); f.style.display = 'none'; const v = document.documentElement.scrollWidth; f.style.display = ''; return v; });
  const l = `${nom} ${ech}% ${lang || 'fr/'} sw=${r.sw} swSansDemo=${r.swSansDemo} fig=${r.figure} h=${r.h} dépassements=${r.n} ${r.dep.join(' | ')}`; out.push(l); ok &&= r.n === 0 && r.sw === r.swSansDemo; await p.close();
} await b.close(); }
console.log(out.join('\n')); console.log('ok', ok);
