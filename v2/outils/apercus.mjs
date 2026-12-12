// Captures, planches et contrôles des maquettes v2 de WORK-23.
// Usage : node outils/apercus.mjs <url de base servie> [--planches]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:18121/';
const SEUL = process.argv[3] === '--planches';
const OUT = path.resolve('apercus');
const MQ = ['M1', 'M2', 'M3'];
const LANGS = ['fr', 'ar'];
const NOM_THEME = { light: 'clair', dark: 'sombre' };
const NOTES = JSON.parse(fs.readFileSync(path.resolve('outils/notes.json'), 'utf8'));
const LIBELLES = {
  fr: ['Support client', 'Prospection', 'Commandes', 'Exemple', 'Claire Martin', 'Facture de mars', 'Valider et envoyer', 'Julien Morel', 'mardi à 14 h', 'Modifié par vous', 'Dupuis SARL', 'Corriger à 40', "Rien n'est parti sans vous"],
  ar: ['دعم العملاء', 'استقطاب العملاء', 'الطلبيات', 'مثال', 'ليلى حداد', 'فاتورة شهر مارس', 'الموافقة والإرسال', 'يوسف منصور', 'الثلاثاء الساعة 2 ظهرًا', 'عدّلتموه بأنفسكم', 'شركة النور', 'تصحيح إلى 40', 'لم يُرسَل شيء دون موافقتكم'],
};
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const controles = SEUL ? JSON.parse(fs.readFileSync(path.join(OUT, 'controles.json'), 'utf8')) : {};
const normal = (s) => s.replace(/[\s  ]+/g, ' ').trim();
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function ouvrir(url, o = {}) {
  const w = o.w || 1440;
  const ctx = await browser.newContext({
    viewport: { width: w, height: o.h || (w === 390 ? 844 : 900) },
    deviceScaleFactor: o.dpr || 1,
    reducedMotion: o.reduce ? 'reduce' : 'no-preference',
    javaScriptEnabled: o.js !== false,
  });
  await ctx.addInitScript(() => {
    localStorage.setItem('cookieConsent', 'acknowledged');
    localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() }));
  });
  const page = await ctx.newPage();
  const erreurs = [];
  const http = [];
  page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
  page.on('pageerror', (e) => erreurs.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400) http.push(`${r.status()} ${r.url()}`); });
  await page.goto(BASE + url, { waitUntil: 'networkidle' });
  if (o.js !== false) await page.evaluate(() => document.querySelectorAll('.will-animate').forEach((e) => e.classList.add('show')));
  return { ctx, page, erreurs, http };
}

async function centrer(page) {
  await page.evaluate(() => {
    const f = document.querySelector('.agent-demo').getBoundingClientRect();
    window.scrollTo(0, f.top + scrollY - Math.max(80, (innerHeight - f.height) / 2));
  });
}

// Mesures dans la page : tailles, contrastes, débordements, curseur
const MESURES = (attendus) => {
  const fig = document.querySelector('#approche figure.agent-demo');
  const vu = (el) => { for (let n = el; n && n !== document; n = n.parentElement) { const s = getComputedStyle(n); if (s.opacity === '0' || s.visibility === 'hidden' || s.display === 'none') return false; } return el.getClientRects().length > 0; };
  const px = (sel) => [...fig.querySelectorAll(sel)].filter(vu).map((e) => parseFloat(getComputedStyle(e).fontSize));
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const fond = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.5)) return c; } return [255, 255, 255]; };
  const contrastes = [];
  fig.querySelectorAll('*').forEach((el) => {
    const texte = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!texte || !vu(el)) return;
    const a = lum(rgb(getComputedStyle(el).color)); const b = lum(fond(el));
    contrastes.push({ r: +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2), t: el.textContent.trim().slice(0, 30) });
  });
  contrastes.sort((x, y) => x.r - y.r);
  const txt = fig.textContent.replace(/[\s  ]+/g, ' ');
  const hand = document.querySelector('#approche .handshake-anim, #approche .handshake-container img');
  return {
    figures: document.querySelectorAll('#approche figure.agent-demo').length,
    panneaux: fig.querySelectorAll('[data-scenario]').length,
    libellesManquants: attendus.filter((a) => !txt.includes(a)),
    debordement: document.documentElement.scrollWidth > window.innerWidth,
    imagesCassees: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
    texteMinPx: Math.min(...px('.ad-body, .ad-type, .ad-line, .ad-order td, .ad-alert span, .ad-ok-line')),
    metaMinPx: Math.min(...px('.ad-subject, .ad-time, .ad-badge, .ad-label, .ad-to, .ad-fsize, .ad-pdf, .ad-tab-name, .ad-btn, .ad-mark, .ad-pied, .ad-tag, .ad-where')),
    contrasteMin: contrastes[0] || null,
    sousLe45: contrastes.filter((c) => c.r < 4.5),
    deborde: [...fig.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').length,
    poigneeDeMain: hand ? hand.getBoundingClientRect().width > 0 : null,
  };
};

const ETAT_SEQ = () => {
  const f = document.querySelector('.agent-demo');
  const p = f.querySelector('.ad-panel:not([hidden])');
  return { sc: f.dataset.scenario, st: p && p.dataset.step, h: +f.getBoundingClientRect().height.toFixed(1) };
};

if (!SEUL) {
  // 1. Rendus : 3 maquettes × FR/AR × 390/1440 × clair/sombre, cas 2 à l'étape 5
  controles.pages = [];
  for (const mq of MQ) for (const lang of LANGS) for (const w of [390, 1440]) for (const theme of ['light', 'dark']) {
    const { ctx, page, erreurs, http } = await ouvrir(`${mq}/${lang}.html?theme=${theme}&capture=1`, { w, dpr: w === 390 ? 2 : 1 });
    await page.locator('#approche').scrollIntoViewIfNeeded();
    await centrer(page);
    await page.evaluate(() => window.agentDemo.aller(2, 5));
    await page.waitForTimeout(1600);
    const m = await page.evaluate(MESURES, LIBELLES[lang].map(normal));
    // contrastes aussi sur les états S1 final et S3 en attente (risk-mid)
    for (const [a, b] of [[1, 6], [3, 4]]) {
      await page.evaluate(([x, y]) => window.agentDemo.aller(x, y), [a, b]);
      await page.waitForTimeout(1200);
      const m2 = await page.evaluate(MESURES, []);
      m.sousLe45.push(...m2.sousLe45);
      if (m2.contrasteMin && m2.contrasteMin.r < m.contrasteMin.r) m.contrasteMin = m2.contrasteMin;
    }
    await page.evaluate(() => window.agentDemo.aller(2, 5));
    await page.waitForTimeout(1600);
    const dir = path.join(OUT, mq);
    fs.mkdirSync(dir, { recursive: true });
    await page.addStyleTag({ content: 'header{visibility:hidden}' });
    await page.locator('#approche').screenshot({ path: path.join(dir, `${lang}-${w}-${NOM_THEME[theme]}.png`) });
    controles.pages.push({ maquette: mq, lang, largeur: w, theme: NOM_THEME[theme], erreursConsole: erreurs, http4xx: http, ...m });
    await ctx.close();
  }
}

// 2. Séquences : chaque cas, chaque étape (S2 : sélection puis remplacement), figure seule
const ETAPES = {
  1: [[1, 900], [2, 900], [3, 900], [4, 1500], [5, 1000], [6, 900]],
  2: [[1, 900], [2, 900], [3, 1800], [4, 1150, 'a'], [4, 2100, 'b'], [5, 1000], [6, 900]],
  3: [[1, 900], [2, 900], [3, 900], [4, 900], [5, 1000], [6, 900]],
};
const SEQ = [['M1', 'fr', 1440, 'light'], ['M2', 'ar', 390, 'dark']];
for (const [mq, lang, w, theme] of SEQ) {
  const { ctx, page } = await ouvrir(`${mq}/${lang}.html?theme=${theme}&capture=1`, { w, dpr: w === 390 ? 2 : 1, h: w === 390 ? 1100 : 900 });
  await page.addStyleTag({ content: 'header{visibility:hidden}' });
  await centrer(page);
  const dir = path.join(OUT, 'sequences');
  fs.mkdirSync(dir, { recursive: true });
  for (const sc of [1, 2, 3]) {
    for (const [n, ms, suffixe] of ETAPES[sc]) {
      await page.evaluate(([a, b]) => window.agentDemo.aller(a, b), [sc, n]);
      await page.waitForTimeout(ms);
      await page.locator('.agent-demo').screenshot({ path: path.join(dir, `S${sc}-${n}${suffixe || ''}-${mq}-${lang}-${w}.png`) });
    }
  }
  await ctx.close();
}

if (!SEUL) {
  // 3. Boucle réelle (CA-04, CA-15) : 45 s, relevé toutes les 250 ms, 1440 FR et 390 AR, en parallèle
  controles.boucle = {};
  await Promise.all(MQ.flatMap((mq) => [['fr', 1440], ['ar', 390]].map(async ([lang, w]) => {
    const { ctx, page, erreurs } = await ouvrir(`${mq}/${lang}.html?theme=dark&capture=1`, { w });
    await centrer(page);
    const t0 = Date.now();
    const rel = [];
    let prec = '';
    const hauteurs = [];
    const curseur = [];
    let prec5 = '';
    let debut5 = 0;
    while (Date.now() - t0 < 45000) {
      const e = await page.evaluate(ETAT_SEQ);
      hauteurs.push(e.h);
      const cle = `${e.sc}.${e.st}`;
      if (cle !== prec) { rel.push([Date.now() - t0, cle]); prec = cle; }
      if (cle !== prec5) { prec5 = cle; debut5 = Date.now(); }
      if (e.st === '5' && Date.now() - debut5 > 800) {
        curseur.push(await page.evaluate(() => {
          const f = document.querySelector('.agent-demo');
          const c = f.querySelector('.ad-cursor');
          const p = f.querySelector('.ad-panel:not([hidden])');
          const b = p.querySelector('[data-click="5"]').getBoundingClientRect();
          const r = c.getBoundingClientRect();
          return { visible: getComputedStyle(c).opacity === '1', dansBouton: r.left >= b.left - 2 && r.left <= b.right + 2 && r.top >= b.top - 2 && r.top <= b.bottom + 2, confirmationAvantClic: getComputedStyle(p.querySelector('.ad-confirm')).opacity !== '0' };
        }));
      }
      await attendre(250);
    }
    const debuts = {};
    rel.forEach(([t, k]) => { const [sc, st] = k.split('.'); if (st === '1') (debuts[sc] = debuts[sc] || []).push(t); });
    const ordre = rel.filter(([, k]) => k.endsWith('.1')).map(([, k]) => k[0]).join(' → ');
    const durees = {};
    const pts = rel.filter(([, k]) => k.endsWith('.1'));
    for (let i = 0; i + 1 < pts.length; i++) durees[`S${pts[i][1][0]}`] = +((pts[i + 1][0] - pts[i][0]) / 1000).toFixed(1);
    controles.boucle[`${mq}-${lang}-${w}`] = {
      ordre, dureesS: durees, ecartHauteurPx: +(Math.max(...hauteurs) - Math.min(...hauteurs)).toFixed(1),
      curseurSurBouton: curseur.filter((c) => c.visible).every((c) => c.dansBouton) && curseur.some((c) => c.visible),
      confirmationAvantClic: curseur.some((c) => c.confirmationAvantClic),
      erreurs,
    };
    await ctx.close();
  })));

  // 4. Navigation : choix manuel (arrêt de l'enchaînement), clavier, carrousel
  controles.navigation = {};
  await Promise.all(MQ.flatMap((mq) => LANGS.map(async (lang) => {
    const { ctx, page } = await ouvrir(`${mq}/${lang}.html?theme=light&capture=1`);
    await centrer(page);
    await page.waitForTimeout(500);
    const r = {};
    if (mq === 'M2') {
      const b = await page.evaluate(() => {
        const p = document.querySelector('.ad-prev').getBoundingClientRect();
        const n = document.querySelector('.ad-next').getBoundingClientRect();
        return { prec: [Math.round(p.width), Math.round(p.height)], suiv: [Math.round(n.width), Math.round(n.height)], precADroite: p.left > n.left, iconePrec: document.querySelector('.ad-prev use').getAttribute('href').split('#')[1], role: document.querySelector('.ad-panels').getAttribute('aria-roledescription'), diapo: document.querySelector('.ad-panel').getAttribute('aria-roledescription'), labelDiapo: document.querySelector('.ad-panel').getAttribute('aria-label') };
      });
      r.carrousel = b;
      await page.click('.ad-next');
      await page.click('.ad-next');
    } else {
      await page.focus('#ad-t1');
      const avant = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
      await page.keyboard.press(avant);
      const k1 = await page.evaluate(() => document.activeElement.id + ':' + document.activeElement.getAttribute('aria-selected'));
      await page.keyboard.press('End');
      const k2 = await page.evaluate(() => document.activeElement.id);
      await page.keyboard.press('Home');
      const k3 = await page.evaluate(() => document.activeElement.id);
      await page.keyboard.press(mq === 'M3' ? 'ArrowDown' : avant);
      await page.keyboard.press(mq === 'M3' ? 'ArrowDown' : avant);
      const k4 = await page.evaluate(() => document.activeElement.id);
      r.clavier = { flecheAvant: k1, fin: k2, debut: k3, deuxFoisAvant: k4, ok: k1 === 'ad-t2:true' && k2 === 'ad-t3' && k3 === 'ad-t1' && k4 === 'ad-t3' };
    }
    // Le cas 3 est choisi : il doit tourner en boucle, sans passer au cas 1
    const vus = new Set();
    const t0 = Date.now();
    while (Date.now() - t0 < 16500) { const e = await page.evaluate(ETAT_SEQ); vus.add(`${e.sc}`); await attendre(300); }
    r.choixManuel = { scenariosVus: [...vus].join(','), resteSurLeChoix: vus.size === 1 && vus.has('3') };
    controles.navigation[`${mq}-${lang}`] = r;
    await ctx.close();
  })));

  // 5. Pause (clavier, hors écran, onglet caché)
  controles.pause = {};
  await Promise.all(MQ.map(async (mq) => {
    const { ctx, page } = await ouvrir(`${mq}/fr.html?theme=light&capture=1`);
    await centrer(page);
    await page.waitForTimeout(2500);
    const etat = () => page.evaluate(() => {
      const b = document.querySelector('.ad-toggle');
      const f = document.querySelector('.agent-demo');
      const r = b.getBoundingClientRect();
      const s = getComputedStyle(b);
      return { cle: `${f.dataset.scenario}.${f.querySelector('.ad-panel:not([hidden])').dataset.step}`, pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label'), taille: [Math.round(r.width), Math.round(r.height)], focus: document.activeElement === b ? `${s.outlineStyle} ${s.outlineWidth}` : 'non' };
    });
    // Tab jusqu'au bouton
    await page.evaluate(() => { const t = document.querySelector('.ad-tabs [aria-selected="true"], .ad-prev'); t.focus(); });
    let essais = 0;
    while (!(await page.evaluate(() => document.activeElement.classList.contains('ad-toggle'))) && essais++ < 8) await page.keyboard.press(mq === 'M1' ? 'Tab' : 'Shift+Tab');
    await page.keyboard.press('Enter');
    const a = await etat();
    await page.locator('.ad-titlebar').screenshot({ path: path.join(OUT, mq, 'focus-pause.png') });
    await page.waitForTimeout(6000);
    const b = await etat();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800);
    await centrer(page); await page.waitForTimeout(3000);
    const c = await etat();
    await page.focus('.ad-toggle'); await page.keyboard.press('Enter');
    await page.waitForTimeout(3500);
    const d = await etat();
    // Hors écran sans pause manuelle
    await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
    const h1 = (await etat()).cle; await page.waitForTimeout(6000); const h2 = (await etat()).cle;
    await centrer(page); await page.waitForTimeout(3500); const h3 = (await etat()).cle;
    // Onglet caché
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    const v1 = (await etat()).cle; await page.waitForTimeout(5000); const v2 = (await etat()).cle;
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await page.waitForTimeout(3500); const v3 = (await etat()).cle;
    controles.pause[mq] = {
      apresAppui: a, apres6s: b, apresAllerRetourEcran: c, apresSecondAppui: d,
      figeePendantPause: a.cle === b.cle && b.cle === c.cle && a.pressed === 'true' && c.pressed === 'true', reprise: d.cle !== c.cle && d.pressed === 'false',
      horsEcran: { avant: h1, apres6s: h2, retour: h3, fige: h1 === h2 && h3 !== h2 },
      ongletCache: { avant: v1, apres5s: v2, retour: v3, fige: v1 === v2 && v3 !== v2 },
    };
    await ctx.close();
  }));

  // 6. Mouvement réduit (FR, AR) et sans JavaScript (FR)
  controles.reduit = {};
  controles.sansJs = {};
  for (const mq of MQ) {
    for (const lang of LANGS) {
      const { ctx, page } = await ouvrir(`${mq}/${lang}.html?theme=light&capture=1`, { reduce: true });
      await centrer(page);
      const lire = () => page.evaluate(() => {
        const f = document.querySelector('.agent-demo');
        const p = f.querySelector('.ad-panel:not([hidden])');
        return { cle: `${f.dataset.scenario}.${p.dataset.step}`, confirmation: getComputedStyle(p.querySelector('.ad-confirm')).opacity, curseur: getComputedStyle(f.querySelector('.ad-cursor')).display, pause: !!f.querySelector('.ad-toggle').offsetParent };
      });
      const r1 = await lire();
      await page.waitForTimeout(6000);
      const r2 = await lire();
      const parCas = [];
      for (const i of [2, 3]) {
        if (mq === 'M2') await page.click('.ad-next'); else await page.click(`#ad-t${i}`);
        await page.waitForTimeout(200);
        parCas.push(await lire());
      }
      controles.reduit[`${mq}-${lang}`] = { depart: r1, apres6s: r2, rienNeBouge: r1.cle === r2.cle, parCas, ok: [r1, ...parCas].every((x) => x.cle.endsWith('.6') && x.confirmation === '1' && x.curseur === 'none' && !x.pause) };
      await page.addStyleTag({ content: 'header{visibility:hidden}' });
      await page.locator('.agent-demo').screenshot({ path: path.join(OUT, mq, `reduit-${lang}.png`) });
      await ctx.close();
    }
    const { ctx, page } = await ouvrir(`${mq}/fr.html`, { js: false });
    controles.sansJs[mq] = await page.evaluate(() => {
      const f = document.querySelector('.agent-demo');
      const vis = (s) => [...f.querySelectorAll(s)].filter((e) => e.offsetParent).length;
      return { panneauxVisibles: vis('.ad-panel'), titresVisibles: vis('.ad-case'), confirmations: vis('.ad-confirm'), navigationVisible: !!f.querySelector('.ad-nav').offsetParent, pauseVisible: !!f.querySelector('.ad-toggle').offsetParent, ancienTexteVisible: vis('.ad-old') };
    });
    await page.locator('.agent-demo').screenshot({ path: path.join(OUT, mq, 'sans-js.png') });
    await ctx.close();
  }

  // 7. Écriture : mot à mot en FR, bloc en AR
  controles.ecriture = {};
  for (const lang of LANGS) {
    const { ctx, page } = await ouvrir(`M1/${lang}.html?theme=light&capture=1`);
    controles.ecriture[lang] = await page.evaluate(() => ({ mots: document.querySelectorAll('.ad-type .ad-w').length }));
    await ctx.close();
  }

  // 8. Poids (CA : < 40 Ko de HTML de démo par langue, plus demo.css et demo.js)
  controles.poids = {};
  for (const mq of MQ) for (const lang of LANGS) {
    const html = fs.readFileSync(path.resolve(mq, `${lang}.html`), 'utf8');
    const fig = html.slice(html.indexOf('<!-- Démonstration'), html.indexOf('</figure>') + 9);
    controles.poids[`${mq}-${lang}`] = { figureOctets: Buffer.byteLength(fig), cssOctets: fs.statSync('commun/demo.css').size + fs.statSync(`${mq}/variante.css`).size, jsOctets: fs.statSync('commun/demo.js').size };
  }
  fs.writeFileSync(path.join(OUT, 'controles.json'), JSON.stringify(controles, null, 2));
}

// 9. Planches (images composées dans une page HTML)
async function planche(fichier, titre, notes, groupes) {
  const largeur = Math.max(...groupes.map((g) => g.colonnes * g.largeur + (g.colonnes - 1) * 16));
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;padding:28px;background:#f1f4f7;font:15px/1.45 'Work Sans',system-ui,sans-serif;color:#1a2332}
    h1{font:400 30px/1.15 Georgia,serif;margin:0 0 6px} h2{font:600 15px/1.3 system-ui,sans-serif;margin:22px 0 8px}
    ul{margin:0 0 10px;padding-left:18px;max-width:${largeur}px}
    .g{display:grid;gap:16px;align-items:start}
    figure{margin:0}figcaption{font-weight:600;margin:0 0 6px;font-size:13px}
    img{width:100%;display:block;border:1px solid #c9d2db}</style>
    <h1>${titre}</h1><ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul>
    ${groupes.map((g) => `<h2>${g.titre}</h2><div class="g" style="grid-template-columns:repeat(${g.colonnes},${g.largeur}px)">${g.cases.map((c) => `<figure><figcaption>${c.l}</figcaption><img src="file://${c.f}"></figure>`).join('')}</div>`).join('')}`;
  const tmp = path.join(OUT, '_planche.html');
  fs.writeFileSync(tmp, html);
  const ctx = await browser.newContext({ viewport: { width: largeur + 56, height: 600 } });
  const p = await ctx.newPage();
  await p.goto('file://' + tmp);
  await p.waitForTimeout(400);
  await p.screenshot({ path: fichier, fullPage: true });
  await ctx.close();
  fs.unlinkSync(tmp);
}

for (const mq of MQ) {
  const d = path.join(OUT, mq);
  const cases = (w) => [['fr', 'light'], ['fr', 'dark'], ['ar', 'light'], ['ar', 'dark']].map(([l, t]) => ({ l: `${l.toUpperCase()} · ${NOM_THEME[t]}`, f: path.join(d, `${l}-${w}-${NOM_THEME[t]}.png`) }));
  await planche(path.join(OUT, `planche-${mq}-1440.png`), `${mq} · ${NOTES[mq].nom} · 1440 px`, NOTES[mq].notes, [{ titre: '#approche complète · cas « Prospection », étape 5 (correction faite, curseur sur « Envoyer »)', colonnes: 2, largeur: 860, cases: cases(1440) }]);
  await planche(path.join(OUT, `planche-${mq}-390.png`), `${mq} · ${NOTES[mq].nom} · 390 px`, NOTES[mq].notes390, [{ titre: '#approche complète · cas « Prospection », étape 5', colonnes: 4, largeur: 390, cases: cases(390) }]);
}
const sq = path.join(OUT, 'sequences');
for (const sc of [1, 2, 3]) {
  const n = NOTES.scenarios[sc];
  const lib = (e) => n.etapes[e];
  await planche(path.join(OUT, `sequence-S${sc}.png`), `S${sc} · ${n.nom} · séquence complète`, n.notes, [
    { titre: 'M1 · FR · 1440 px · clair', colonnes: 3, largeur: 560, cases: ETAPES[sc].map(([e, , s]) => ({ l: lib(`${e}${s || ''}`), f: path.join(sq, `S${sc}-${e}${s || ''}-M1-fr-1440.png`) })) },
    { titre: 'M2 · AR · 390 px · sombre (RTL : curseur calculé sur le bouton visé)', colonnes: ETAPES[sc].length, largeur: 240, cases: ETAPES[sc].map(([e, , s]) => ({ l: lib(`${e}${s || ''}`), f: path.join(sq, `S${sc}-${e}${s || ''}-M2-ar-390.png`) })) },
  ]);
}
await browser.close();

const P = controles.pages || [];
console.log(JSON.stringify({
  pages: P.length,
  erreurs: P.filter((p) => p.erreursConsole.length || p.http4xx.length).map((p) => [p.maquette, p.lang, p.largeur, p.erreursConsole, p.http4xx]),
  debordements: P.filter((p) => p.debordement || p.deborde).map((p) => [p.maquette, p.lang, p.largeur]),
  imagesCassees: P.filter((p) => p.imagesCassees.length).length,
  libellesManquants: P.filter((p) => p.libellesManquants.length).map((p) => [p.maquette, p.lang, p.libellesManquants]),
  structure: P.every((p) => p.figures === 1 && p.panneaux === 3),
  tailles: [Math.min(...P.map((p) => p.texteMinPx)), Math.min(...P.map((p) => p.metaMinPx))],
  contrastes: P.filter((p) => p.sousLe45.length).map((p) => [p.maquette, p.lang, p.largeur, p.theme, p.sousLe45.slice(0, 3)]),
  contrasteMin: Math.min(...P.map((p) => p.contrasteMin ? p.contrasteMin.r : 99)),
  boucle: controles.boucle, navigation: controles.navigation, pause: controles.pause, reduit: controles.reduit, sansJs: controles.sansJs, ecriture: controles.ecriture, poids: controles.poids,
}, null, 1));
