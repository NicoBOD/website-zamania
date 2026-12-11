// Maquettes M1 / M2 de WORK-17 : injecte dans les vraies pages de origin/main le balisage
// <picture> du §6.2 et le CSS de la mise en page, puis capture la grille des services.
// Usage : node maquettes.mjs <url-base> <dossier-sortie>
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const req = createRequire(import.meta.url);
const pw = req(process.env.PLAYWRIGHT_MODULE || execSync('npm root -g', { encoding: 'utf8' }).trim() + '/playwright');
const [base, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });

const COMMON = `
.service-icon { display: block; margin-bottom: 1.5rem; font-size: inherit; transition: none; }
.service-card:hover .service-icon { transform: none; }
.service-img { display: block; width: 100%; max-width: none; max-height: none; height: auto;
  aspect-ratio: 3 / 2; object-fit: cover; }`;
const LAYOUTS = {
  M1: { css: COMMON + `\n.service-img { border-radius: 12px; }`,
        sizes: '(max-width: 768px) calc(100vw - 6rem), 420px' },
  M2: { css: COMMON + `\n.service-icon, html[dir="rtl"] .service-icon { margin: -2.5rem -2.5rem 1.5rem; }\n.service-img { border-radius: 0; }`,
        sizes: '(max-width: 768px) calc(100vw - 2.5rem), 500px' },
};
const browser = await pw.chromium.launch();
const report = [];
for (const [lang, path] of [['fr', '/'], ['ar', '/ar/']]) for (const [m, L] of Object.entries(LAYOUTS)) for (const w of [390, 1440]) for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 2600 : 1500 }, colorScheme: theme, reducedMotion: 'reduce' });
  await ctx.addInitScript(t => { localStorage.setItem('theme', t); localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); }, theme);
  const p = await ctx.newPage();
  const errs = [];
  p.on('console', x => { if (x.type() === 'error') errs.push(x.text()); });
  p.on('pageerror', e => errs.push(String(e)));
  p.on('response', r => { if (r.status() >= 400) errs.push(`HTTP ${r.status()} ${r.url()}`); });
  await p.goto(base + path, { waitUntil: 'networkidle' });
  await p.evaluate(({ sizes, css, prefix }) => {
    document.querySelectorAll('#services .service-icon').forEach((span, i) => {
      const n = i + 1, set = e => [480, 800, 1200].map(x => `${prefix}images/maquette/p${n}-${x}.${e} ${x}w`).join(', ');
      span.innerHTML = `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${prefix}images/maquette/p${n}-800.webp" class="service-img" alt="" width="1200" height="800" loading="lazy" decoding="async"></picture>`;
    });
    const s = document.createElement('style'); s.textContent = css + '\nheader{visibility:hidden!important}'; document.head.append(s);
  }, { sizes: L.sizes, css: L.css, prefix: path === '/' ? '' : '../' });
  const grid = p.locator('#services .services-grid');
  await grid.scrollIntoViewIfNeeded();
  await p.waitForFunction(() => [...document.querySelectorAll('#services .service-img')].every(i => i.complete && i.naturalWidth > 0), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const de = document.documentElement;
    const imgs = [...document.querySelectorAll('#services .service-img')];
    const card = document.querySelector('#services .service-card').getBoundingClientRect();
    const im = imgs[0].getBoundingClientRect();
    return { overflow: de.scrollWidth > de.clientWidth, broken: imgs.filter(i => !(i.naturalWidth > 0)).length,
      src: imgs.map(i => i.currentSrc.split('/').pop()), imgW: Math.round(im.width), imgH: Math.round(im.height),
      cardW: Math.round(card.width), edge: Math.round(im.left - card.left), transform: getComputedStyle(document.querySelector('.service-icon')).transform };
  });
  const name = `${m}-${lang}-${w}-${theme}`;
  await grid.screenshot({ path: `${out}/${name}.png` });
  const ok = !errs.length && !r.overflow && !r.broken && r.src.every(s => s.endsWith('.avif')) && (w !== 390 || r.src.every(s => !s.includes('-1200')));
  report.push(`${ok ? 'OK' : 'KO'} ${name} erreurs=${errs.length} débordement=${r.overflow} cassées=${r.broken} image=${r.imgW}×${r.imgH} carte=${r.cardW} retrait=${r.edge}px transform=${r.transform} currentSrc=${[...new Set(r.src.map(s => s.replace(/^p\d-/, '')))].join(',')}`);
  if (errs.length) report.push('   ' + errs.join('\n   '));
  await ctx.close();
}
// Planches côte à côte M1 | M2
for (const lang of ['fr', 'ar']) for (const w of [390, 1440]) for (const theme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: w === 390 ? 900 : 2200, height: 800 } });
  const p = await ctx.newPage();
  const img = m => `data:image/png;base64,${fs.readFileSync(`${out}/${m}-${lang}-${w}-${theme}.png`).toString('base64')}`;
  await p.setContent(`<body style="margin:0;padding:24px;background:#888;font:600 22px system-ui;color:#fff;display:flex;gap:24px;align-items:flex-start">
    ${['M1', 'M2'].map(m => `<div><div style="margin-bottom:8px">${m} · ${lang.toUpperCase()} · ${w} px · ${theme === 'light' ? 'clair' : 'sombre'}</div><img src="${img(m)}" style="display:block;width:${w === 390 ? 390 : 1040}px"></div>`).join('')}</body>`);
  await p.screenshot({ path: `${out}/planche-${lang}-${w}-${theme}.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(`${out}/verif.txt`, report.join('\n') + '\n');
console.log(report.join('\n'));
process.exit(report.some(l => l.startsWith('KO')) ? 1 : 0);
