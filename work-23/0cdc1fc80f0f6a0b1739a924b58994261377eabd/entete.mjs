// CA-15 détaillé : relevé toutes les 250 ms pendant 45 s (1440 FR) de l'en-tête visible.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, URL, DUREE] = process.argv;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => { localStorage.setItem('cookieConsent','acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({choice:'denied', at:Date.now()})); });
await p.goto(URL, { waitUntil: 'networkidle' });
await p.evaluate(() => { const f = document.querySelector('.agent-demo').getBoundingClientRect(); window.scrollTo(0, f.top + scrollY - 90); });
const t0 = Date.now(); const ko = []; let n = 0;
while (Date.now() - t0 < +DUREE) {
  const e = await p.evaluate(() => {
    const f = document.querySelector('.agent-demo');
    const op = (el) => { let o = 1; for (let x = el; x && x !== f; x = x.parentElement) o *= parseFloat(getComputedStyle(x).opacity); return +o.toFixed(2); };
    const pn = [...f.querySelectorAll('.aw-panel')].map((q) => ({ q, o: op(q) })).sort((a, c) => c.o - a.o)[0].q;
    const badge = Math.max(...[...pn.querySelectorAll('.aw-badge')].map(op));
    return { cle: `${f.dataset.scenario}.${pn.dataset.step}`, from: op(pn.querySelector('.aw-from')), objet: op(pn.querySelector('.aw-subject')), badge };
  });
  n++;
  if (e.from < 0.5 || e.objet < 0.5 || e.badge < 0.5) ko.push(e);
  await new Promise((r) => setTimeout(r, 250));
}
console.log(JSON.stringify({ echantillons: n, sousLaMoitie: ko }));
await b.close();
