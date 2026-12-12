// Contrôle CA-05 : la démo se fige hors écran (défilement sous la section) et reprend à son retour.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const BASE = process.argv[2];
const b = await chromium.launch();
const out = {};
for (const mq of ['M1', 'M2', 'M3']) for (const w of [1440, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } });
  await p.goto(`${BASE}${mq}/fr.html?capture=1`, { waitUntil: 'networkidle' });
  await p.locator('.agent-demo').scrollIntoViewIfNeeded();
  await p.waitForTimeout(3000);
  const step = () => p.evaluate(() => document.querySelector('.agent-demo').dataset.step);
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(400);
  const vis = await p.evaluate(() => { const r = document.querySelector('.agent-demo').getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
  const a = await step(); await p.waitForTimeout(6000); const c = await step();
  await p.locator('.agent-demo').scrollIntoViewIfNeeded(); await p.waitForTimeout(3200);
  const d = await step();
  out[`${mq}-${w}`] = { demoVisibleEnBas: vis, avant: a, apres6s: c, retour: d, fige: a === c, reprend: d !== c };
  await p.close();
}
await b.close();
console.log(JSON.stringify(out));
