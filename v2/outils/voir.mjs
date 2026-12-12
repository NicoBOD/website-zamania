// Aperçu rapide : node voir.mjs <port> <M> <lang> <largeur> <theme> <sortie-préfixe> <instants ms séparés par des virgules>
import { createRequire } from 'module';
import { execSync } from 'child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const [port, M, lang, w, theme, out, ts] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: +w, height: 900 } });
const errs = [];
p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
p.on('pageerror', e => errs.push(String(e)));
await p.addInitScript(() => { localStorage.setItem('cookieConsent','acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({choice:'denied', at:Date.now()})); });
await p.goto(`http://127.0.0.1:${port}/${M}/${lang}.html?theme=${theme}&capture=1`);
await p.evaluate(() => { const f = document.querySelector('.agent-demo'); window.scrollTo(0, f.getBoundingClientRect().top + scrollY - 90); });
const t0 = Date.now();
for (const t of ts.split(',').map(Number)) {
  const d = t - (Date.now() - t0); if (d > 0) await p.waitForTimeout(d);
  const info = await p.evaluate(() => { const f = document.querySelector('.agent-demo'); const pn = f.querySelector('.ad-panel:not([hidden])'); return { sc: f.dataset.scenario, st: pn && pn.dataset.step, h: Math.round(f.getBoundingClientRect().height), ow: document.documentElement.scrollWidth - innerWidth }; });
  console.log(t, JSON.stringify(info));
  await p.locator('.agent-demo').screenshot({ path: `${out}-${t}.png` });
}
console.log('erreurs', errs);
await b.close();
