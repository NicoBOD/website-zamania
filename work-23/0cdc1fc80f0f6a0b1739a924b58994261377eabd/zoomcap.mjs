// Captures de la démo avec le texte agrandi à 200 % (taille de police racine), 411 px, 3 moteurs, FR et AR.
import { createRequire } from 'module'; import { execSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const pw = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, BASE, OUT] = process.argv; fs.mkdirSync(OUT, { recursive: true });
for (const nom of ['chromium', 'firefox', 'webkit']) { const b = await pw[nom].launch();
  for (const lang of ['', 'ar/']) { const p = await b.newPage({ viewport: { width: 411, height: 900 }, reducedMotion: 'reduce' });
    await p.addInitScript(() => { localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); localStorage.setItem('theme', 'light'); });
    await p.goto(BASE + lang, { waitUntil: 'networkidle' }); await p.addStyleTag({ content: 'html{font-size:200% !important} header{visibility:hidden}' });
    await p.evaluate(() => document.querySelectorAll('.will-animate').forEach(e => e.classList.add('show')));
    for (const t of ['#aw-t1', '#aw-t3']) { await p.locator(t).click(); await p.waitForTimeout(400);
      const f = p.locator('.agent-demo'); await f.scrollIntoViewIfNeeded();
      const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      await f.screenshot({ path: path.join(OUT, `zoom200-${nom}-${lang ? 'ar' : 'fr'}-${t.slice(-1)}.png`) }); console.log(nom, lang || 'fr/', t, 'scrollWidth', sw); }
    await p.close(); }
  await b.close(); }
