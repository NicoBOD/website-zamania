// Aperçus et contrôles des maquettes WORK-20.
// Usage : node outils/apercus.mjs http://127.0.0.1:<port>/  (serveur lancé à la racine d'origin/main, ce dossier en _maq/)
import { createRequire } from 'module';
import { execSync } from 'child_process';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const BASE = process.argv[2];
const OUT = new URL('../apercus/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
// Extrait resserré : en-têtes de section, 1 étape Approche, icônes Avantages, CTA final.
const EXTRAIT = `
  header, footer, .hero, .mq-barre, #pour-qui .audience-grid, #pour-qui .audience-note, .services-grid,
  .approach-content > :not(.approach-steps), .approach-steps .step:not(:first-child), .agent-demo,
  #cas-usage > :not(.section-header), #blog-preview .articles-carousel, #blog-preview .container > :not(.section-header),
  .faq-container, #cookie-banner, .cookie-banner { display: none !important; }
  section { padding-block: 2.5rem !important; }
  .approach-steps { grid-template-columns: minmax(0, 420px) !important; }
  .benefits-grid .benefit-item:nth-child(n+4) { display: none !important; }
  @media (max-width: 600px) { .benefits-grid .benefit-item:nth-child(n+2) { display: none !important; } }
  .animate, .animate-scale, .section-header > * { opacity: 1 !important; transform: none !important; }
`;
const res = [];
const b = await chromium.launch();
for (const M of ['M1', 'M2', 'M3']) for (const lang of ['fr', 'ar']) for (const w of [390, 1440]) for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, colorScheme: theme, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); });
  const p = await ctx.newPage();
  const errs = [], bad = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await p.goto(`${BASE}_maq/${M}/${lang}.html?theme=${theme}&capture=1`, { waitUntil: 'networkidle' });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } scrollTo(0, 0); });
  await p.waitForTimeout(300);
  const m = await p.evaluate(() => {
    const imgs = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.getBoundingClientRect().width > 0).map(i => i.src);
    const heads = [...document.querySelectorAll('.section-header')].map(h => ({ id: h.dataset.entete, align: getComputedStyle(h.querySelector('h2')).textAlign }));
    const kickers = [...document.querySelectorAll('.section-label, .hero-tagline')].length;
    const caps = [...document.querySelectorAll('.section-header *')].filter(e => getComputedStyle(e).textTransform === 'uppercase').length;
    const punch = document.querySelector('.cta-punchline');
    const btn = document.querySelector('.cta-primary'); const cs = getComputedStyle(btn);
    return { overflow: document.documentElement.scrollWidth - innerWidth, imgs, heads, kickers, caps,
      punchline: punch.innerText.replace(/\s+/g, ' ').trim(), punchAlign: getComputedStyle(punch).textAlign,
      btn: { bg: cs.backgroundImage + ' ' + cs.backgroundColor, shadow: cs.boxShadow, anim: cs.animationName, color: cs.color },
      step: getComputedStyle(document.querySelector('.step')).borderInlineStartWidth,
      icon: getComputedStyle(document.querySelector('.benefit-icon')).backgroundImage };
  });
  await p.addStyleTag({ content: EXTRAIT });
  await p.waitForTimeout(150);
  await p.screenshot({ path: `${OUT}${M}-${lang}-${w}-${theme === 'light' ? 'clair' : 'sombre'}.png`, fullPage: true });
  res.push({ M, lang, w, theme, errs, bad, ...m });
  console.log(M, lang, w, theme, 'err', errs.length, '4xx', bad.length, 'ovf', m.overflow, 'img', m.imgs.length, 'kick', m.kickers, 'caps', m.caps, m.heads.map(h => h.align).join(','));
  await ctx.close();
}
fs.writeFileSync(OUT + 'controles.json', JSON.stringify(res, null, 1));
// Planches : 4 rendus (FR clair, FR sombre, AR clair, AR sombre) par variante et par largeur.
for (const M of ['M1', 'M2', 'M3']) for (const w of [1440, 390]) {
  const files = [['fr', 'clair'], ['fr', 'sombre'], ['ar', 'clair'], ['ar', 'sombre']];
  const scale = w === 1440 ? 0.5 : 1, cols = w === 1440 ? 2 : 4, cw = Math.round(w * scale);
  const html = `<html><body style="margin:0;padding:16px;background:#5a6c7d;font:600 18px system-ui;color:#fff;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:16px;align-items:start">` +
    files.map(([l, t]) => `<figure style="margin:0"><figcaption style="padding:0 0 6px">${M} · ${l.toUpperCase()} · ${w} px · ${t}</figcaption><img style="width:${cw}px;display:block" src="file://${OUT}${M}-${l}-${w}-${t}.png"></figure>`).join('') + '</body></html>';
  fs.writeFileSync(OUT + '_planche.html', html);
  const p = await b.newPage({ viewport: { width: cols * cw + 16 * (cols + 1), height: 800 } });
  await p.goto('file://' + OUT + '_planche.html'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${OUT}planche-${M}-${w}.png`, fullPage: true });
  await p.close();
}
fs.unlinkSync(OUT + '_planche.html');
await b.close();
