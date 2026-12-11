// Contrôle des maquettes : node controle.mjs <dossier maquettes> <sortie>
// Pour chaque maquette × page × langue × largeur × thème : erreurs console, images cassées,
// débordement horizontal, apparition complète après défilement ; plus mouvement réduit et sans JS.
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import net from 'node:net';

const ROOT = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
fs.mkdirSync(OUT, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'));
const port = await new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => { try { srv.kill(); } catch {} });
await new Promise(r => setTimeout(r, 800));
const BASE = `http://127.0.0.1:${port}`;

const browser = await chromium.launch();
const res = [];
const sel = '.animate, .animate-left, .animate-right, .animate-scale';
for (const m of ['M1', 'M2', 'M3']) for (const lang of ['fr', 'ar']) for (const w of [390, 1440]) for (const theme of ['dark', 'light']) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, reducedMotion: 'no-preference' });
  await ctx.addInitScript(t => { localStorage.setItem('theme', t); localStorage.setItem('maq-mr', '0'); }, theme);
  for (const p of ['accueil', 'blog', 'article-1', 'article-2', 'article-3']) {
    const page = await ctx.newPage(), errs = [], bad = [];
    page.on('console', x => x.type() === 'error' && errs.push(x.text()));
    page.on('pageerror', e => errs.push(String(e)));
    page.on('response', r => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    await page.goto(`${BASE}/${m}/${p}-${lang}.html`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 250) { scrollTo(0, y); await new Promise(r => setTimeout(r, 90)); } });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(s => ({
      caches: [...document.querySelectorAll(s)].filter(e => getComputedStyle(e).opacity !== '1').length,
      total: document.querySelectorAll(s).length,
      animRestant: document.querySelectorAll('.m-anim').length,
      images: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src),
      debord: document.documentElement.scrollWidth > innerWidth,
      dir: document.documentElement.dir || 'ltr',
      theme: document.documentElement.getAttribute('data-theme') || 'light',
    }), sel);
    res.push({ m, lang, w, theme: r.theme, p, ...r, errs, bad });
    if (p === 'accueil' && theme === 'dark') await page.screenshot({ path: path.join(OUT, `${m}-${lang}-${w}-final.png`), fullPage: true });
    await page.close();
  }
  await ctx.close();
}
// Mouvement réduit (interrupteur) et sans JS
const extra = [];
for (const m of ['M1', 'M2', 'M3']) for (const lang of ['fr', 'ar']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => localStorage.setItem('maq-mr', '1'));
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${m}/accueil-${lang}.html`, { waitUntil: 'networkidle' });
  const mr = await page.evaluate(s => ({ attente: document.querySelectorAll('.will-animate, .m-attente').length, caches: [...document.querySelectorAll(s)].filter(e => getComputedStyle(e).opacity !== '1').length, dur: getComputedStyle(document.documentElement).getPropertyValue('--duration-base').trim() }), sel);
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const p2 = await ctx2.newPage();
  await p2.goto(`${BASE}/${m}/accueil-${lang}.html`, { waitUntil: 'load' });
  const nojs = await p2.evaluate(s => [...document.querySelectorAll(s)].filter(e => getComputedStyle(e).opacity !== '1').length, sel);
  await ctx2.close();
  extra.push({ m, lang, reduit: mr, sansJsCaches: nojs });
}
await browser.close();
srv.kill();
fs.writeFileSync(path.join(OUT, 'controles.json'), JSON.stringify({ pages: res, extra }, null, 2));
const pb = res.filter(r => r.caches || r.animRestant || r.images.length || r.debord || r.errs.length || r.bad.length);
console.log(`${res.length} chargements, ${pb.length} en anomalie`);
pb.slice(0, 15).forEach(r => console.log(JSON.stringify(r)));
console.log(JSON.stringify(extra));
