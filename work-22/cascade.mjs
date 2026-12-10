import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'));
const PORT = 18900; const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: path.resolve(process.argv[2]), stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
await ctx.addInitScript(() => { localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); });
const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
for (const sel of ['.services-grid', '.benefits-grid, .benefit-item']) {
  await p.evaluate(s => { const e = document.querySelector(s); window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 100, behavior: 'instant' }); }, sel);
  await p.waitForTimeout(120);
  console.log(sel, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.will-animate.show')].filter(e => e.style.getPropertyValue('--reveal-index') !== '').map(e => `${e.className.split(' ')[0]} idx=${e.style.getPropertyValue('--reveal-index')} delay=${getComputedStyle(e).transitionDelay} op=${(+getComputedStyle(e).opacity).toFixed(2)}`))));
  await p.waitForTimeout(1200);
  console.log(' après 1.2 s, index restants :', await p.evaluate(() => [...document.querySelectorAll('.will-animate')].filter(e => e.style.getPropertyValue('--reveal-index') !== '').length));
}
await b.close(); srv.kill();
