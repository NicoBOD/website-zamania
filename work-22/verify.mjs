// Vérification WORK-22 (hors dépôt) : node verify.mjs <racine du site> <dossier de sortie>
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';

const ROOT = path.resolve(process.argv[2]);
const OUT = path.resolve(process.argv[3]);
fs.mkdirSync(OUT, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'));

const PORT = 18000 + Math.floor(Math.random() * 1000);
const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
const stop = () => { try { srv.kill(); } catch {} };
process.on('exit', stop);
await new Promise(r => setTimeout(r, 800));
const BASE = `http://127.0.0.1:${PORT}`;

const PAGES = ['/', '/ar/', '/blog/', '/ar/blog/', '/blog/agents-ia-levier-productivite.html', '/ar/blog/agents-ia-levier-productivite.html'];
const out = { pages: [], checks: {} };
const browser = await chromium.launch();

async function ctxFor(opts, theme) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript((t) => {
    localStorage.setItem('theme', t);
    localStorage.setItem('cookieConsent', 'acknowledged');
    localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() }));
  }, theme);
  return ctx;
}
const scrollAll = page => page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 250) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
  scrollTo(0, document.body.scrollHeight); await new Promise(r => setTimeout(r, 300));
});

// 1. Parcours complet, animations réelles (no-preference)
for (const theme of ['dark', 'light']) for (const w of [390, 1440]) {
  const ctx = await ctxFor({ viewport: { width: w, height: w < 768 ? 844 : 900 }, colorScheme: theme, reducedMotion: 'no-preference' }, theme);
  for (const p of PAGES) {
    const page = await ctx.newPage(), errs = [], bad = [];
    page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    page.on('pageerror', e => errs.push(String(e)));
    page.on('response', r => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    await page.goto(BASE + p, { waitUntil: 'networkidle' });
    const early = await page.evaluate(() => ({
      willAnimate: document.querySelectorAll('.will-animate').length,
      animate: document.querySelectorAll('.animate, .animate-left, .animate-right, .animate-scale').length,
    }));
    await scrollAll(page);
    await page.waitForTimeout(1200);
    const r = await page.evaluate(() => {
      const els = [...document.querySelectorAll('.animate, .animate-left, .animate-right, .animate-scale')];
      const notShown = els.filter(e => !e.classList.contains('show') || getComputedStyle(e).opacity !== '1').map(e => e.className);
      const imgs = [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.currentSrc || i.src);
      const a = document.querySelector('.will-animate.animate');
      const cs = a && getComputedStyle(a);
      const reveal = cs && { duration: cs.transitionDuration, property: cs.transitionProperty, timing: cs.transitionTimingFunction };
      const leftIdx = els.filter(e => e.style.getPropertyValue('--reveal-index') !== '').length;
      const theme = document.documentElement.getAttribute('data-theme') || 'light';
      return { notShown, brokenImgs: imgs, overflowX: document.documentElement.scrollWidth > innerWidth, reveal, leftIdx, theme, dir: document.documentElement.dir || 'ltr' };
    });
    out.pages.push({ page: p, w, theme, ...early, ...r, consoleErrors: errs, http400: bad });
    await page.close();
  }
  await ctx.close();
}

// 2. Délai décalé et durée calculée sur l'accueil (1440, sombre), premier écran
{
  const ctx = await ctxFor({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' }, 'dark');
  const page = await ctx.newPage();
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.querySelector('.services-grid')?.scrollIntoView());
  await page.waitForTimeout(100);
  out.checks.cascade = await page.evaluate(() => [...document.querySelectorAll('.services-grid .will-animate')].map(e => ({ idx: e.style.getPropertyValue('--reveal-index'), delay: getComputedStyle(e).transitionDelay, dur: getComputedStyle(e).transitionDuration })));
  await page.waitForTimeout(1200);
  out.checks.cascadeAfter = await page.evaluate(() => [...document.querySelectorAll('.services-grid .will-animate')].map(e => ({ idx: e.style.getPropertyValue('--reveal-index'), delay: getComputedStyle(e).transitionDelay, opacity: getComputedStyle(e).opacity })));
  out.checks.hoverTransitions = await page.evaluate(() => Object.fromEntries(['.btn', '.cta-nav', '.faq-question', '.carousel-arrow', 'nav', '.logo-img'].map(s => { const e = document.querySelector(s); if (!e) return [s, null]; const c = getComputedStyle(e); return [s, `${c.transitionProperty} | ${c.transitionDuration} | ${c.transitionTimingFunction}`]; })));
  await ctx.close();
}

// 3. prefers-reduced-motion: reduce
out.checks.reduce = [];
for (const p of ['/', '/ar/']) {
  const ctx = await ctxFor({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, 'dark');
  const page = await ctx.newPage();
  await page.goto(BASE + p, { waitUntil: 'networkidle' });
  out.checks.reduce.push({ page: p, ...(await page.evaluate(() => {
    const els = [...document.querySelectorAll('.animate, .animate-left, .animate-right, .animate-scale')];
    return { willAnimate: document.querySelectorAll('.will-animate').length, total: els.length, notVisible: els.filter(e => getComputedStyle(e).opacity !== '1' || getComputedStyle(e).transform !== 'none').length, durFast: getComputedStyle(document.documentElement).getPropertyValue('--duration-fast').trim() };
  })) });
  await ctx.close();
}

// 4. JavaScript désactivé
out.checks.noJs = [];
for (const p of ['/', '/ar/']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(BASE + p, { waitUntil: 'load' });
  out.checks.noJs.push({ page: p, ...(await page.evaluate(() => {
    const els = [...document.querySelectorAll('.animate, .animate-left, .animate-right, .animate-scale')];
    return { total: els.length, notOpaque: els.filter(e => getComputedStyle(e).opacity !== '1').length };
  })) });
  await ctx.close();
}

// 5. View Transition carte du blog → article (FR et AR, 1440 sombre)
out.checks.viewTransition = [];
for (const idx of ['/blog/', '/ar/blog/']) {
  const ctx = await ctxFor({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' }, 'dark');
  await ctx.addInitScript(() => {
    addEventListener('pagereveal', e => { window.__vt = { active: !!e.viewTransition }; if (e.viewTransition) e.viewTransition.finished.then(() => { window.__vt.finished = true; }, err => { window.__vt.err = String(err); }); });
  });
  const page = await ctx.newPage(), errs = [];
  page.on('console', m => (m.type() === 'error' || m.type() === 'warning') && errs.push(`${m.type()}: ${m.text()}`));
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(BASE + idx, { waitUntil: 'networkidle' });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.1 });
  const link = page.locator('.blog-card a[href]').nth(1);
  const href = await link.getAttribute('href');
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const tag = idx.includes('ar') ? 'ar' : 'fr';
  await page.screenshot({ path: path.join(OUT, `vt-${tag}-0-avant-clic.png`) });
  await link.click();
  const shots = [];
  for (let k = 1; k <= 4; k++) { await page.waitForTimeout(k === 1 ? 150 : 700); const f = `vt-${tag}-${k}.png`; await page.screenshot({ path: path.join(OUT, f) }).catch(() => {}); shots.push(f); }
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(500);
  const res = await page.evaluate(() => ({ url: location.pathname, vt: window.__vt || null, postImageName: document.querySelector('.post-image') && getComputedStyle(document.querySelector('.post-image')).viewTransitionName }));
  // Retour arrière : aucune image de carte ne garde le nom
  await page.goBack({ waitUntil: 'networkidle' });
  const named = await page.evaluate(() => [...document.querySelectorAll('.blog-card img')].filter(i => i.style.viewTransitionName).length);
  out.checks.viewTransition.push({ index: idx, href, ...res, namedAfterBack: named, errorsOrWarnings: errs, shots });
  await ctx.close();
}

await browser.close();
stop();
fs.writeFileSync(path.join(OUT, 'verify.json'), JSON.stringify(out, null, 2));
const pb = out.pages.filter(p => p.notShown.length || p.brokenImgs.length || p.overflowX || p.consoleErrors.length || p.http400.length || p.leftIdx);
console.log(`Pages x largeurs x thèmes : ${out.pages.length}, en anomalie : ${pb.length}`);
for (const p of pb) console.log(JSON.stringify(p));
console.log('Révélation (accueil) :', JSON.stringify(out.pages.find(p => p.page === '/' && p.w === 1440 && p.theme === 'dark')));
console.log(JSON.stringify(out.checks, null, 2));
