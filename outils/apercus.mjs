// Captures, planches et contrôles des maquettes WORK-23.
// Usage : node outils/apercus.mjs <url de base servie, ex. http://127.0.0.1:18123/>
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:18123/';
const OUT = path.resolve('apercus');
const MQ = ['M1', 'M2', 'M3'];
const LANGS = ['fr', 'ar'];
const WIDTHS = [390, 1440];
const THEMES = ['light', 'dark'];
const NOM_THEME = { light: 'clair', dark: 'sombre' };
const LIBELLES = {
  fr: ['Une demande, de bout en bout', 'Exemple', 'Demande reçue · 9 h 02', 'Classée · demande de document', 'À valider', "Validée d'un clic · 9 h 05", 'Envoyée', "Rien n'est parti sans vous", 'Valider et envoyer', 'Modifier'],
  ar: ['طلب واحد، من البداية إلى النهاية', 'مثال', 'طلب جديد · 9:02', 'تم التصنيف · طلب مستند', 'بانتظار موافقتك', 'تمت الموافقة بنقرة واحدة · 9:05', 'تم الإرسال', 'لم يُرسَل شيء دون موافقتك', 'الموافقة والإرسال', 'تعديل'],
};
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const SEUL = process.argv[3] === '--planches';  // ne refait que la séquence et les planches
const controles = SEUL ? JSON.parse(fs.readFileSync(path.join(OUT, 'controles.json'), 'utf8')) : { pages: [], sequence: {}, pause: {}, reduit: {}, sansJs: {}, cohabitation: {} };

async function ouvrir(url, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.w || 1440, height: opts.h || 900 }, reducedMotion: opts.reduce ? 'reduce' : 'no-preference', javaScriptEnabled: opts.js !== false, deviceScaleFactor: opts.dpr || 1 });
  const page = await ctx.newPage();
  const erreurs = [];
  const http = [];
  page.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()); });
  page.on('pageerror', e => erreurs.push(String(e)));
  page.on('response', r => { if (r.status() >= 400) http.push(`${r.status()} ${r.url()}`); });
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  return { ctx, page, erreurs, http };
}

const normal = s => s.replace(/\s+/g, ' ').trim();

if (!SEUL) {
// 1. Rendu final (état 5) : 3 maquettes × FR/AR × 390/1440 × clair/sombre
for (const mq of MQ) for (const lang of LANGS) for (const w of WIDTHS) for (const theme of THEMES) {
  const { ctx, page, erreurs, http } = await ouvrir(`${mq}/${lang}.html?theme=${theme}&capture=1`, { w, h: w === 390 ? 844 : 900, dpr: w === 390 ? 2 : 1 });
  await page.evaluate(() => document.querySelectorAll('.will-animate').forEach(e => e.classList.add('show')));
  await page.evaluate(() => window.agentDemo && window.agentDemo.aller(5));
  await page.locator('#approche').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  const m = await page.evaluate((attendus) => {
    const fig = document.querySelector('#approche figure.agent-demo');
    const txt = fig ? fig.innerText.replace(/\s+/g, ' ') : '';
    const px = sel => [...fig.querySelectorAll(sel)].map(e => parseFloat(getComputedStyle(e).fontSize));
    const hand = document.querySelector('#approche .handshake-anim');
    return {
      figures: document.querySelectorAll('#approche figure.agent-demo').length,
      li: document.querySelectorAll('#approche figure.agent-demo ol > li').length,
      libellesManquants: attendus.filter(a => !txt.includes(a.replace(/\s+/g, ' '))),
      debordement: document.documentElement.scrollWidth > window.innerWidth,
      imagesCassees: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src),
      texteMinPx: Math.min(...px('.agent-demo__text')),
      metaMinPx: Math.min(...px('.agent-demo__meta')),
      bouton: (() => { const b = fig.querySelector('.agent-demo__toggle').getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; })(),
      poigneeDeMain: hand ? { visible: hand.getBoundingClientRect().width > 0, animation: getComputedStyle(hand).animationName } : null,
      deborde: [...fig.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').length,
    };
  }, LIBELLES[lang].map(s => s.replace(/ h /g, ' h ')));
  // les libellés FR utilisent des espaces insécables : comparaison normalisée
  if (lang === 'fr') {
    const txt = normal(await page.locator('#approche figure.agent-demo').innerText()).replace(/ /g, ' ');
    m.libellesManquants = LIBELLES.fr.filter(a => !txt.includes(a));
  }
  const dir = path.join(OUT, mq);
  fs.mkdirSync(dir, { recursive: true });
  const f = `${lang}-${w}-${NOM_THEME[theme]}.png`;
  await page.locator('#approche').screenshot({ path: path.join(dir, f) });
  controles.pages.push({ maquette: mq, lang, largeur: w, theme: NOM_THEME[theme], erreursConsole: erreurs, http4xx: http, ...m });
  await ctx.close();
}

}
// 2. Séquence (états 1 → 5), FR 1440 sombre et AR 390 clair, figure seule
for (const mq of MQ) {
  for (const [lang, w, theme] of [['fr', 1440, 'dark'], ['ar', 390, 'light']]) {
    const { ctx, page } = await ouvrir(`${mq}/${lang}.html?theme=${theme}&capture=1`, { w, h: w === 390 ? 844 : 900, dpr: w === 390 ? 2 : 1 });
    await page.evaluate(() => document.querySelectorAll('.will-animate').forEach(e => e.classList.add('show')));
    await page.locator('.agent-demo').scrollIntoViewIfNeeded();
    await page.addStyleTag({ content: 'header{visibility:hidden}' });
    const cible = page.locator('.agent-demo');
    for (const n of [1, 2, 3, 4, 5]) {
      await page.evaluate(k => window.agentDemo.aller(k), n);
      await page.waitForTimeout(n === 4 ? 160 : 900);  // état 4 : pris pendant l'appui sur « Valider et envoyer »
      await cible.screenshot({ path: path.join(OUT, mq, `etape-${n}-${lang}-${w}.png`) });
    }
    await ctx.close();
  }
}

if (!SEUL) {
// 3. Boucle réelle : data-step relevé toutes les 250 ms pendant 30 s (1440, FR)
for (const mq of MQ) {
  const { ctx, page } = await ouvrir(`${mq}/fr.html?theme=dark&capture=1`);
  await page.locator('.agent-demo').scrollIntoViewIfNeeded();
  const t0 = Date.now();
  const rel = [];
  let prec = null;
  while (Date.now() - t0 < 30000) {
    const s = await page.evaluate(() => { const f = document.querySelector('.agent-demo'); return f.classList.contains('is-playing') ? f.dataset.step : 'statique'; });
    if (s !== prec) { rel.push([Date.now() - t0, s]); prec = s; }
    await page.waitForTimeout(250);
  }
  const retours = rel.filter(r => r[1] === '1').map(r => r[0]);
  controles.sequence[mq] = { changements: rel.map(r => `${(r[0] / 1000).toFixed(1)} s → ${r[1]}`), boucleS: retours.length > 1 ? +((retours[1] - retours[0]) / 1000).toFixed(1) : null };

  // pause : clavier (Tab jusqu'au bouton, Entrée), hors écran, retour
  const btn = page.locator('.agent-demo__toggle');
  await btn.focus();
  await page.keyboard.press('Enter');
  const etat = async () => page.evaluate(() => { const b = document.querySelector('.agent-demo__toggle'); return { step: document.querySelector('.agent-demo').dataset.step, pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label'), focus: getComputedStyle(b).outlineStyle + ' ' + getComputedStyle(b).outlineWidth + ' ' + getComputedStyle(b).outlineColor }; });
  const a = await etat();
  await page.waitForTimeout(6000);
  const b = await etat();
  await page.mouse.wheel(0, -20000); await page.waitForTimeout(800);
  await page.locator('.agent-demo').scrollIntoViewIfNeeded(); await page.waitForTimeout(3500);
  const c = await etat();
  await btn.focus(); await page.keyboard.press('Enter');
  await page.waitForTimeout(3000);
  const d = await etat();
  await btn.focus();
  await page.locator('.agent-demo__foot').screenshot({ path: path.join(OUT, mq, 'focus-bouton.png') });
  controles.pause[mq] = { apresAppui: a, apres6s: b, apresAllerRetourEcran: c, apresSecondAppui: d, figeePendantPause: a.step === b.step && b.step === c.step, reprise: d.step !== c.step };

  // hors écran sans pause manuelle
  await page.mouse.wheel(0, -20000); await page.waitForTimeout(500);
  const h1 = await page.evaluate(() => document.querySelector('.agent-demo').dataset.step);
  await page.waitForTimeout(6000);
  const h2 = await page.evaluate(() => document.querySelector('.agent-demo').dataset.step);
  controles.pause[mq].horsEcranFige = h1 === h2;
  await ctx.close();
}

// 4. Mouvement réduit (FR, AR) et sans JavaScript (FR)
for (const mq of MQ) {
  controles.reduit[mq] = {};
  for (const lang of LANGS) {
    const { ctx, page } = await ouvrir(`${mq}/${lang}.html?theme=light&capture=1`, { reduce: true });
    await page.locator('.agent-demo').scrollIntoViewIfNeeded();
    const r1 = await page.evaluate(() => { const f = document.querySelector('.agent-demo'); return { playing: f.classList.contains('is-playing'), step: f.dataset.step, boutonVisible: !!f.querySelector('.agent-demo__toggle').offsetParent, li: [...f.querySelectorAll('li')].map(l => [getComputedStyle(l).opacity, getComputedStyle(l).transform]) }; });
    await page.waitForTimeout(6000);
    const r2 = await page.evaluate(() => document.querySelector('.agent-demo').dataset.step);
    controles.reduit[mq][lang] = { ...r1, stepApres6s: r2 };
    await page.locator('.agent-demo').screenshot({ path: path.join(OUT, mq, `reduit-${lang}.png`) });
    await ctx.close();
  }
  const { ctx, page } = await ouvrir(`${mq}/fr.html`, { js: false });
  controles.sansJs[mq] = await page.evaluate(() => { const f = document.querySelector('.agent-demo'); return { liVisibles: [...f.querySelectorAll('li')].filter(l => l.offsetParent && getComputedStyle(l).opacity === '1').length, pied: !!f.querySelector('.agent-demo__ok').offsetParent, boutonVisible: !!f.querySelector('.agent-demo__toggle').offsetParent }; });
  await ctx.close();
}

// 5. Cohabitation avec la poignée de main : écran au moment où la démo démarre (seuil 0,3), puis démo centrée
for (const mq of MQ) {
  controles.cohabitation[mq] = {};
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    for (const lang of ['fr']) {
      const { ctx, page } = await ouvrir(`${mq}/${lang}.html?theme=dark&capture=1`, { w, h, dpr: 1 });
      await page.evaluate(() => document.querySelectorAll('.will-animate').forEach(e => e.classList.add('show')));
      const res = {};
      for (const moment of ['demarrage', 'centree']) {
        await page.evaluate((mo) => {
          const f = document.querySelector('.agent-demo').getBoundingClientRect();
          const top = f.top + scrollY;
          const vis = Math.min(f.height, innerHeight) * 0.3;
          const y = mo === 'demarrage' ? top - innerHeight + vis + 2 : top + f.height / 2 - innerHeight / 2;
          window.scrollTo(0, Math.max(0, y));
        }, moment);
        await page.waitForTimeout(700);
        res[moment] = await page.evaluate(() => {
          const r = document.querySelector('#approche .handshake-anim').getBoundingClientRect();
          const f = document.querySelector('.agent-demo').getBoundingClientRect();
          const visH = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
          return { poigneeVisiblePct: Math.round(100 * visH / r.height), ecartPoigneeDemoPx: Math.round(f.top - r.bottom), demoLecture: document.querySelector('.agent-demo').dataset.step };
        });
        await page.screenshot({ path: path.join(OUT, mq, `cohabitation-${moment}-${w}.png`) });
      }
      controles.cohabitation[mq][w] = res;
      await ctx.close();
    }
  }
}

}
fs.writeFileSync(path.join(OUT, 'controles.json'), JSON.stringify(controles, null, 2));

// 6. Planches (images composées dans une page HTML)
async function planche(fichier, titre, notes, cases, colonnes, largeurCase) {
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;padding:28px;background:#f1f4f7;font:15px/1.45 'Work Sans',system-ui,sans-serif;color:#1a2332}
    h1{font:400 30px/1.15 'Cormorant Garamond',Georgia,serif;margin:0 0 6px}
    ul{margin:0 0 18px;padding-left:18px;max-width:${colonnes * largeurCase}px}
    .g{display:grid;grid-template-columns:repeat(${colonnes},${largeurCase}px);gap:18px;align-items:start}
    figure{margin:0}figcaption{font-weight:600;margin:0 0 6px;font-size:14px}
    img{width:100%;display:block;border:1px solid #c9d2db}</style>
    <h1>${titre}</h1><ul>${notes.map(n => `<li>${n}</li>`).join('')}</ul>
    <div class="g">${cases.map(c => `<figure><figcaption>${c.l}</figcaption><img src="file://${c.f}"></figure>`).join('')}</div>`;
  const tmp = path.join(OUT, '_planche.html');
  fs.writeFileSync(tmp, html);
  const ctx = await browser.newContext({ viewport: { width: colonnes * largeurCase + (colonnes - 1) * 18 + 56, height: 600 } });
  const p = await ctx.newPage();
  await p.goto('file://' + tmp);
  await p.waitForTimeout(400);
  await p.screenshot({ path: fichier, fullPage: true });
  await ctx.close();
  fs.unlinkSync(tmp);
}

const NOTES = JSON.parse(fs.readFileSync(path.resolve('outils/notes.json'), 'utf8'));
for (const mq of MQ) {
  const d = path.join(OUT, mq);
  await planche(path.join(OUT, `planche-${mq}-1440.png`), `${mq} · ${NOTES[mq].nom} · 1440 px`, NOTES[mq].notes,
    [['fr', 'light'], ['fr', 'dark'], ['ar', 'light'], ['ar', 'dark']].map(([l, t]) => ({ l: `${l.toUpperCase()} · ${NOM_THEME[t]}`, f: path.join(d, `${l}-1440-${NOM_THEME[t]}.png`) })), 2, 900);
  await planche(path.join(OUT, `planche-${mq}-390.png`), `${mq} · ${NOTES[mq].nom} · 390 px`, NOTES[mq].notes390,
    [['fr', 'light'], ['fr', 'dark'], ['ar', 'light'], ['ar', 'dark']].map(([l, t]) => ({ l: `${l.toUpperCase()} · ${NOM_THEME[t]}`, f: path.join(d, `${l}-390-${NOM_THEME[t]}.png`) })), 4, 390);
  await planche(path.join(OUT, `sequence-${mq}.png`), `${mq} · séquence des 5 états`, NOTES[mq].animation,
    [1, 2, 3, 4, 5].map(n => ({ l: `État ${n} · FR 1440 sombre`, f: path.join(d, `etape-${n}-fr-1440.png`) })).concat(
      [1, 2, 3, 4, 5].map(n => ({ l: `État ${n} · AR 390 clair`, f: path.join(d, `etape-${n}-ar-390.png`) }))), 5, mq === 'M3' ? 560 : 440);
}
await planche(path.join(OUT, 'cohabitation.png'), 'Cohabitation avec la poignée de main (1440 × 900, FR sombre)', NOTES.cohabitation,
  MQ.flatMap(mq => ['demarrage', 'centree'].map(mo => {
    const c = controles.cohabitation[mq][1440][mo];
    return { l: `${mq} · ${mo === 'demarrage' ? 'la démo démarre' : 'démo centrée'} · poignée visible ${c.poigneeVisiblePct} %`, f: path.join(OUT, mq, `cohabitation-${mo}-1440.png`) };
  })), 2, 720);

await browser.close();
console.log(JSON.stringify({
  pages: controles.pages.length,
  erreurs: controles.pages.filter(p => p.erreursConsole.length || p.http4xx.length).length,
  debordements: controles.pages.filter(p => p.debordement || p.deborde).length,
  imagesCassees: controles.pages.filter(p => p.imagesCassees.length).length,
  libellesManquants: controles.pages.filter(p => p.libellesManquants.length).map(p => [p.maquette, p.lang, p.libellesManquants]),
  structure: controles.pages.every(p => p.figures === 1 && p.li === 5),
  tailles: [Math.min(...controles.pages.map(p => p.texteMinPx)), Math.min(...controles.pages.map(p => p.metaMinPx))],
  sequence: Object.fromEntries(Object.entries(controles.sequence).map(([k, v]) => [k, v.boucleS])),
  pause: controles.pause, reduit: controles.reduit, sansJs: controles.sansJs, cohabitation: controles.cohabitation,
}, null, 1));
