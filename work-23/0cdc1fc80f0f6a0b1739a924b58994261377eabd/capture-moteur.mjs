#!/usr/bin/env node
/**
 * Captures et relevé visuel de zamania.fr pour les PR (outil local, jamais en CI).
 *
 * Sert le dépôt sur un port libre (127.0.0.1), capture chaque page à 390 et 1440 px,
 * en mode sombre et clair, consentement déjà enregistré, puis écrit mesures.json.
 * Avec --compare <dossier>, produit en plus une planche avant/après par capture.
 *
 * Usage :
 *   node .automation/screenshots/capture.mjs --pages / /ar/ --out /tmp/apres
 *   node .automation/screenshots/capture.mjs --pages / /ar/ --out /tmp/apres --compare /tmp/avant
 * Options : --widths 390,1440  --themes dark,light  --first-visit (capture aussi le
 * premier écran avec le bandeau de consentement)  --live (garde les animations, figées
 * par défaut)  --check-stable (capture deux fois et signale les captures qui diffèrent).
 *
 * Playwright n'est pas une dépendance du site : le script le charge depuis
 * l'installation globale, ou depuis le chemin donné par PLAYWRIGHT_MODULE.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Copie de .automation/screenshots/capture.mjs pour WORK-23 : racine (RACINE) et moteur (MOTEUR = chromium | firefox | webkit) paramétrables.
const ROOT = path.resolve(process.env.RACINE || path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'));

function args() {
  const a = process.argv.slice(2), o = { pages: [], widths: [390, 1440], themes: ['dark', 'light'], out: null, compare: null, firstVisit: false, freeze: true, checkStable: false };
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === '--pages') { while (a[i + 1] && !a[i + 1].startsWith('--')) o.pages.push(a[++i]); }
    else if (k === '--out') o.out = path.resolve(a[++i]);
    else if (k === '--compare') o.compare = path.resolve(a[++i]);
    else if (k === '--widths') o.widths = a[++i].split(',').map(Number);
    else if (k === '--themes') o.themes = a[++i].split(',');
    else if (k === '--first-visit') o.firstVisit = true;
    else if (k === '--live') o.freeze = false;
    else if (k === '--check-stable') o.checkStable = true;
    else throw new Error(`Option inconnue : ${k}`);
  }
  if (!o.out) throw new Error('--out est obligatoire');
  if (!o.pages.length) o.pages = ['/', '/ar/'];
  return o;
}

async function loadPlaywright() {
  const tries = [process.env.PLAYWRIGHT_MODULE, 'playwright'].filter(Boolean);
  try {
    const { execSync } = await import('node:child_process');
    tries.push(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'));
  } catch { /* npm absent : on garde les autres pistes */ }
  for (const t of tries) {
    try { return createRequire(path.join(ROOT, 'x.js'))(t); } catch { /* piste suivante */ }
  }
  throw new Error('Playwright introuvable : npm i -g playwright, ou PLAYWRIGHT_MODULE=/chemin/vers/node_modules/playwright');
}

function freePort() {
  return new Promise((res, rej) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); });
    s.on('error', rej);
  });
}

async function startServer(port) {
  const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    const ok = await new Promise(r => { const c = net.connect(port, '127.0.0.1', () => { c.end(); r(true); }); c.on('error', () => r(false)); });
    if (ok) return srv;
    await new Promise(r => setTimeout(r, 100));
  }
  srv.kill();
  throw new Error('Le serveur local ne répond pas');
}

const slug = p => (p.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'accueil');

// Relevé exécuté dans la page
function measure() {
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && parseFloat(s.opacity) > 0.05; };
  const inX = e => { const r = e.getBoundingClientRect(); return r.right > 0 && r.left < innerWidth; };
  const taps = [...document.querySelectorAll('a,button,[role=button],input,select,summary')].filter(e => vis(e) && inX(e) && !e.closest('[aria-hidden=true]'));
  const size = e => e.getBoundingClientRect();
  const label = e => (e.getAttribute('aria-label') || e.textContent.trim() || e.className || e.tagName).toString().slice(0, 40);
  const texts = [...document.querySelectorAll('p,li,a,span,button,summary,td,th,label,h1,h2,h3,h4,h5,h6,small,figcaption')]
    .filter(e => vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 2));
  const h1 = document.querySelector('h1');
  return {
    hauteur: document.documentElement.scrollHeight,
    ecrans: +(document.documentElement.scrollHeight / innerHeight).toFixed(1),
    debordementX: document.documentElement.scrollWidth > innerWidth,
    h1Haut: h1 ? Math.round(h1.getBoundingClientRect().top + scrollY) : null,
    cibles: taps.length,
    ciblesMoins44: taps.filter(e => size(e).width < 44 || size(e).height < 44).length,
    ciblesMoins24: taps.filter(e => size(e).width < 24 || size(e).height < 24).map(label),
    texteMoins14: texts.filter(e => parseFloat(getComputedStyle(e).fontSize) < 14).length,
    liensNonStyles: [...document.querySelectorAll('a')].filter(a => vis(a) && ['rgb(0, 0, 238)', 'rgb(85, 26, 139)'].includes(getComputedStyle(a).color)).map(label),
    imagesCassees: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').map(i => i.src),
  };
}

// Exécuté dans la page avant ses propres scripts (mode figé, par défaut) : rend les
// captures reproductibles, à pixels identiques tant que la page ne change pas.
function freezePage() {
  // Hasard rejoué à l'identique (graine fixe) : le fond à particules part toujours du même état.
  let seed = 0x2f6b1d3;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Une boucle requestAnimationFrame (un rappel qui se redemande lui-même) s'arrête après
  // sa première image ; les demandes isolées (défilement, ouverture d'un bandeau) passent.
  const raf = window.requestAnimationFrame.bind(window);
  let current = null;
  window.requestAnimationFrame = cb => {
    if (cb === current) return 0;
    return raf(t => { const prev = current; current = cb; try { cb(t); } finally { current = prev; } });
  };
  // Animations et transitions CSS ramenées directement à leur état final.
  const css = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;'
    + 'animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important;'
    + 'caret-color:transparent!important;scroll-behavior:auto!important}';
  const add = () => { const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
}

async function shoot(browser, base, o) {
  const res = [];
  for (const theme of o.themes) for (const w of o.widths) for (const first of (o.firstVisit ? [true, false] : [false])) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, colorScheme: theme, reducedMotion: o.freeze ? 'reduce' : 'no-preference' });
    if (o.freeze) await ctx.addInitScript(freezePage);
    await ctx.addInitScript(([t, fv]) => {
      localStorage.setItem('theme', t);
      if (!fv) { localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); }
    }, [theme, first]);
    for (const p of o.pages) {
      const page = await ctx.newPage(), erreurs = [], reponses = [];
      page.on('console', m => m.type() === 'error' && erreurs.push(m.text()));
      page.on('pageerror', e => erreurs.push(String(e)));
      page.on('response', r => r.status() >= 400 && reponses.push(`${r.status()} ${r.url()}`));
      await page.goto(base + p, { waitUntil: 'networkidle' });
      const nom = `${slug(p)}-${w}-${theme}${first ? '-premiere-visite' : ''}.png`;
      if (first) {
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(o.out, nom) });
      } else {
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 300) { scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); } });
        await page.evaluate(() => document.querySelectorAll('.will-animate').forEach(e => e.classList.add('show')));
        await page.waitForTimeout(1200);
        await page.evaluate(() => scrollTo(0, 0));
        if (o.freeze) {
          // Carrousels et zones défilantes horizontales ramenés à leur début (sinon le recalage
          // du défilement aimanté peut changer la carte et le point actifs d'une exécution à l'autre).
          // L'événement scroll relancé force aussi la mise à jour des indicateurs (points du carrousel).
          await page.evaluate(() => document.querySelectorAll('*').forEach(e => {
            if (e.scrollWidth > e.clientWidth + 1) { e.scrollLeft = 0; e.dispatchEvent(new Event('scroll')); }
          }));
          await page.waitForTimeout(300);
        }
        res.push({ capture: nom, page: p, largeur: w, theme, ...(await page.evaluate(measure)), erreursConsole: erreurs, reponses400: reponses });
        await page.screenshot({ path: path.join(o.out, nom), fullPage: true });
      }
      await page.close();
    }
    await ctx.close();
  }
  return res;
}

// Planche avant/après rendue par le navigateur lui-même (aucune dépendance d'image)
async function compare(browser, o) {
  const files = fs.readdirSync(o.out).filter(f => f.endsWith('.png') && !f.startsWith('comparaison-') && fs.existsSync(path.join(o.compare, f)));
  const page = await browser.newPage();
  for (const f of files) {
    const src = d => 'data:image/png;base64,' + fs.readFileSync(path.join(d, f)).toString('base64');
    await page.setContent(`<body style="margin:0;display:flex;gap:16px;background:#888;font:14px sans-serif">
      <figure style="margin:0"><figcaption style="padding:6px;color:#fff">Avant</figcaption><img src="${src(o.compare)}" style="display:block;max-width:900px"></figure>
      <figure style="margin:0"><figcaption style="padding:6px;color:#fff">Après</figcaption><img src="${src(o.out)}" style="display:block;max-width:900px"></figure></body>`);
    await page.waitForLoadState('load');
    await page.screenshot({ path: path.join(o.out, `comparaison-${f}`), fullPage: true });
  }
  await page.close();
  return files.length;
}

async function main() {
  const o = args();
  fs.mkdirSync(o.out, { recursive: true });
  const chromium = (await loadPlaywright())[process.env.MOTEUR || 'chromium'];
  const port = await freePort();
  const srv = await startServer(port);
  const stop = () => { try { srv.kill(); } catch { /* déjà arrêté */ } };
  process.on('SIGINT', () => { stop(); process.exit(130); });
  let browser;
  try {
    browser = await chromium.launch();
    const mesures = await shoot(browser, `http://127.0.0.1:${port}`, o);
    fs.writeFileSync(path.join(o.out, 'mesures.json'), JSON.stringify(mesures, null, 1));
    if (o.checkStable) {
      const bis = fs.mkdtempSync(path.join(o.out, '.stabilite-'));
      await shoot(browser, `http://127.0.0.1:${port}`, { ...o, out: bis });
      const diff = fs.readdirSync(bis).filter(f => f.endsWith('.png') && !fs.readFileSync(path.join(bis, f)).equals(fs.readFileSync(path.join(o.out, f))));
      fs.rmSync(bis, { recursive: true, force: true });
      if (diff.length) { console.error(`Captures instables (diffèrent d'une exécution à l'autre) : ${diff.join(', ')}`); process.exitCode = 2; }
      else console.log('Stabilité : les deux exécutions donnent des captures identiques.');
    }
    const n = o.compare ? await compare(browser, o) : 0;
    console.log(`${mesures.length} captures dans ${o.out}${n ? `, ${n} planches avant/après` : ''}`);
  } finally {
    if (browser) await browser.close();
    stop();
  }
}

main().catch(e => { console.error(e.message); process.exit(1); });
