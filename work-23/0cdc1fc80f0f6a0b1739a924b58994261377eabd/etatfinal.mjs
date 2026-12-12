// B-order-alert-state : à l'état final de S3, ni alerte ni quantité 400 visibles (lecture réelle, mouvement réduit, sans JS).
import { createRequire } from 'module'; import { execSync } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const BASE = process.argv[2]; const b = await chromium.launch(); const res = {}; let ok = true;
const lire = (page) => page.evaluate(() => {
  const p = document.querySelector('#aw-p3'), op = (e) => { let o = 1; for (; e && e.nodeType === 1; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') return 0; o *= +s.opacity; } return +o.toFixed(2); };
  return { etape: p.dataset.step || 'statique', alerte: op(p.querySelector('.aw-alert')), q400: op(p.querySelector('.aw-qty .aw-old')), q40: op(p.querySelector('.aw-qty .aw-new')), confirmation: op(p.querySelector('.aw-confirm')), iconeRisque: op(p.querySelector('.aw-log .aw-done.is-risk')), iconeOK: op(p.querySelector('.aw-log .aw-done[data-from="6"]')), alerteAvant: null };
});
for (const lang of ['', 'en/', 'ar/']) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
  await page.goto(BASE + lang, { waitUntil: 'networkidle' }); await page.locator('#aw-t3').scrollIntoViewIfNeeded(); await page.locator('#aw-t3').click();
  let vuAlerte = false;
  for (let i = 0; i < 80; i++) { const e = await lire(page); if (e.etape === '4' && e.alerte >= 0.99) vuAlerte = true; if (e.etape === '6') break; await page.waitForTimeout(250); }
  await page.waitForTimeout(1200); const fin = await lire(page); fin.alerteAvant = vuAlerte;
  res[`live-${lang || 'fr/'}`] = fin; ok &&= fin.etape === '6' && vuAlerte && fin.alerte === 0 && fin.q400 === 0 && fin.q40 === 1 && fin.confirmation === 1 && fin.iconeRisque === 0 && fin.iconeOK === 1; await ctx.close();
}
for (const [nom, opt] of [['reduit-fr', { reducedMotion: 'reduce' }], ['reduit-ar', { reducedMotion: 'reduce', ar: 1 }], ['sansjs-fr', { javaScriptEnabled: false }]]) {
  const { ar, ...o } = opt; const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }); const page = await ctx.newPage();
  await page.goto(BASE + (ar ? 'ar/' : ''), { waitUntil: 'networkidle' }); if (o.reducedMotion) await page.locator('#aw-t3').click(); await page.waitForTimeout(500);
  const fin = await lire(page); res[nom] = fin; ok &&= fin.alerte === 0 && fin.q400 === 0 && fin.q40 === 1 && fin.confirmation === 1 && fin.iconeRisque === 0 && fin.iconeOK === 1; await ctx.close();
}
await b.close(); console.log(JSON.stringify({ ok, ...res }, null, 1)); process.exit(ok ? 0 : 1);
