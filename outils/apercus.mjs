// Aperçus des maquettes : node apercus.mjs <dossier maquettes> <dossier images> <M1|M2|M3> [video]
// 1. Apparition de la section Services, ralentie ×10 (CDP Animation.setPlaybackRate) :
//    images à 0, 150, 300, 450, 700, 1100 ms + état de survol de la 1re carte.
//    390 et 1440 px, FR et AR, clair et sombre → planche apparition-<M>-<largeur>.png
// 2. Transition carte du blog → article : pour chaque instant, nouvelle navigation dont les
//    animations de View Transition sont figées à cet instant (pause + currentTime).
// 3. (option « video ») vidéo en temps réel 1440 FR sombre : accueil, défilement, blog, clic.
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import net from 'node:net';

const [ROOT, OUT, M, OPT] = [path.resolve(process.argv[2]), path.resolve(process.argv[3]), process.argv[4], process.argv[5]];
const FR = path.join(OUT, 'images', M);
fs.mkdirSync(FR, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'));
const port = await new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
process.on('exit', () => { try { srv.kill(); } catch {} });
await new Promise(r => setTimeout(r, 800));
const BASE = `http://127.0.0.1:${port}`;
const RALENTI = 10;
const wait = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch();

async function contexte(w, theme, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, reducedMotion: 'no-preference', ...extra });
  await ctx.addInitScript(([t, r]) => {
    localStorage.setItem('theme', t); localStorage.setItem('maq-mr', '0');
    window.__maqRalenti = r;
    localStorage.setItem('maq-capture', '1');
  }, [theme, RALENTI]);
  return ctx;
}

const TEMPS = [0, 150, 300, 450, 700, 1100];
const configs = [];
for (const w of [1440, 390]) for (const lang of ['fr', 'ar']) for (const theme of ['light', 'dark']) configs.push({ w, lang, theme });

// 1. Apparition
const lignes = {};
for (const { w, lang, theme } of configs) {
  const ctx = await contexte(w, theme);
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${M}/accueil-${lang}.html`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await wait(600);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / RALENTI });
  await page.evaluate(() => { const s = document.getElementById('services'); scrollTo({ top: s.getBoundingClientRect().top + scrollY - (innerWidth < 768 ? 70 : 90), behavior: 'instant' }); });
  const t0 = Date.now(), fichiers = [];
  const zone = w < 768 ? { x: 0, y: 60, width: 390, height: 720 } : { x: 180, y: 70, width: 1080, height: 720 };
  for (const t of TEMPS) {
    const reste = t0 + t * RALENTI - Date.now();
    if (reste > 0) await wait(reste);
    const f = `${w}-${lang}-${theme}-${t}.png`;
    await page.screenshot({ path: path.join(FR, f), clip: zone });
    fichiers.push(f);
  }
  await wait(400 * RALENTI);
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 });
  const carte = page.locator('#services .service-card').first();
  await carte.hover();
  await wait(500);
  const f = `${w}-${lang}-${theme}-survol.png`;
  await page.screenshot({ path: path.join(FR, f), clip: zone });
  fichiers.push(f);
  (lignes[w] ||= []).push({ titre: `${lang.toUpperCase()} · ${theme === 'dark' ? 'sombre' : 'clair'}`, fichiers });
  await ctx.close();
}

// 2. Transition carte du blog → article
const vt = [];
const VT_TEMPS = [100, 200, 300, 450, 700];
for (const { w, lang, theme } of [{ w: 1440, lang: 'fr', theme: 'dark' }, { w: 1440, lang: 'ar', theme: 'light' }, { w: 390, lang: 'fr', theme: 'light' }, { w: 390, lang: 'ar', theme: 'dark' }]) {
  const ctx = await contexte(w, theme);
  await ctx.addInitScript(() => {
    addEventListener('pagereveal', e => {
      const t = sessionStorage.getItem('vt-t');
      if (!e.viewTransition || t === null) return;
      sessionStorage.removeItem('vt-t');
      e.viewTransition.ready.then(() => {
        document.getAnimations().forEach(a => { a.pause(); a.currentTime = +t; });
        window.__vtFige = true;
      });
    });
  });
  const page = await ctx.newPage();
  const fichiers = [];
  for (const t of ['avant', ...VT_TEMPS, 'fin']) {
    await page.goto(`${BASE}/${M}/blog-${lang}.html`, { waitUntil: 'networkidle' });
    const lien = page.locator('.blog-card a[href]').nth(1);
    await lien.scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy({ top: innerWidth < 768 ? -160 : -60, behavior: 'instant' }));
    await wait(400);
    const f = `vt-${w}-${lang}-${theme}-${t}.png`;
    if (t === 'avant') { await page.screenshot({ path: path.join(FR, f) }); fichiers.push(f); continue; }
    if (t !== 'fin') await page.evaluate(v => sessionStorage.setItem('vt-t', String(v)), t);
    await lien.click();
    if (t === 'fin') { await page.waitForLoadState('networkidle'); await wait(1200); }
    else await page.waitForFunction(() => window.__vtFige === true, null, { timeout: 10000 });
    await page.screenshot({ path: path.join(FR, f) });
    fichiers.push(f);
  }
  vt.push({ w, titre: `${w} · ${lang.toUpperCase()} · ${theme === 'dark' ? 'sombre' : 'clair'}`, fichiers });
  await ctx.close();
}

// Planches (composées dans le navigateur)
async function planche(nom, titre, colonnes, rangees, largeurImg) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body{margin:0;padding:16px;background:#f4f5f7;font:13px/1.3 system-ui,sans-serif;color:#1a2332}
    h1{font-size:16px;margin:0 0 10px}
    table{border-collapse:collapse}td,th{padding:4px;vertical-align:top}th{font-weight:600;text-align:center}
    td.l{font-weight:600;white-space:nowrap;vertical-align:middle;padding-right:8px}
    img{display:block;width:${largeurImg}px;border:1px solid #c9ced6}</style></head><body>
    <h1>${titre}</h1><table><tr><th></th>${colonnes.map(c => `<th>${c}</th>`).join('')}</tr>
    ${rangees.map(r => `<tr><td class="l">${r.titre}</td>${r.fichiers.map(f => `<td><img src="file://${path.join(FR, f)}"></td>`).join('')}</tr>`).join('')}
    </table></body></html>`;
  const fic = path.join(OUT, `${nom}.html`);
  fs.writeFileSync(fic, html);
  const p = await browser.newPage({ viewport: { width: 400, height: 300 } });
  await p.goto('file://' + fic, { waitUntil: 'load' });
  await p.screenshot({ path: path.join(OUT, `${nom}.png`), fullPage: true });
  await p.close();
  fs.unlinkSync(fic);
}
const cols = [...TEMPS.map(t => `${t} ms`), 'survol 1re carte'];
await planche(`apparition-${M}-1440`, `${M} · apparition de la section Services (ralenti ×10), 1440 px`, cols, lignes[1440], 330);
await planche(`apparition-${M}-390`, `${M} · apparition de la section Services (ralenti ×10), 390 px`, cols, lignes[390], 175);
await planche(`transition-${M}`, `${M} · carte du blog → article (animations figées à chaque instant), 1440 px`, ['avant le clic', ...VT_TEMPS.map(t => `${t} ms`), 'fin'],
  vt.filter(v => v.w === 1440), 260);
await planche(`transition-${M}-390`, `${M} · carte du blog → article (animations figées à chaque instant), 390 px`, ['avant le clic', ...VT_TEMPS.map(t => `${t} ms`), 'fin'],
  vt.filter(v => v.w === 390), 150);

// 3. Vidéo temps réel (1440, FR, sombre)
if (OPT === 'video') {
  const vdir = path.join(OUT, 'video-tmp');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference', recordVideo: { dir: vdir, size: { width: 1280, height: 800 } } });
  await ctx.addInitScript(() => { localStorage.setItem('theme', 'dark'); localStorage.setItem('maq-mr', '0'); });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${M}/accueil-fr.html`, { waitUntil: 'networkidle' });
  await wait(1200);
  for (let y = 0; y < 3; y++) { await page.mouse.wheel(0, 600); await wait(1300); }
  await page.locator('#services .service-card').nth(1).hover().catch(() => {});
  await wait(900);
  for (let y = 0; y < 5; y++) { await page.mouse.wheel(0, 650); await wait(1300); }
  await page.goto(`${BASE}/${M}/blog-fr.html`, { waitUntil: 'networkidle' });
  await wait(1000);
  await page.locator('.blog-card a[href]').nth(1).click();
  await page.waitForLoadState('networkidle');
  await wait(1800);
  const v = await page.video().path();
  await ctx.close();
  fs.renameSync(v, path.join(OUT, `video-${M}-1440-fr-sombre.webm`));
  fs.rmSync(vdir, { recursive: true, force: true });
}

await browser.close();
srv.kill();
console.log(`${M} : aperçus écrits dans ${OUT}`);
