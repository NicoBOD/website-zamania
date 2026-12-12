// Vérifications Playwright des critères de WORK-23 v2 (M1 « Onglets ») sur le site servi.
// Usage : node v2.mjs <url du site> <dossier de sortie> [--rapide]
// Aucune modification de la page : tout est relevé pendant la lecture réelle.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, BASE, OUT] = process.argv;
fs.mkdirSync(path.join(OUT, 'sequences'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'rendus'), { recursive: true });
const PAGES = { fr: '', en: 'en/', ar: 'ar/' };
const L = {
  fr: ['Support client', 'Prospection', 'Commandes', "Boîte de travail de l'agent", 'Exemple', 'Claire Martin', 'Facture de mars', 'Recherche dans vos factures…', 'Facture F-0312 retrouvée', 'F-0312.pdf', 'Bonjour Madame Martin, voici la facture de mars en pièce jointe. Bonne journée.', 'Valider et envoyer', 'Envoyé · 9 h 05', "Rien n'est parti sans vous", 'Julien Morel · Société Morel', 'Formulaire du site', 'Qualification : demande sérieuse · priorité haute', 'Agenda consulté · 2 créneaux libres cette semaine', 'À : Julien Morel · Re : Demande de renseignements', 'mardi à 14 h', 'Modifié par vous', 'Envoyé · 10 h 17', 'Dupuis SARL', 'Commande n° 2047', 'Ramettes de papier A4', 'Quantité inhabituelle : 400 au lieu de 40 en moyenne.', "J'ai mis la commande en attente. Que souhaitez-vous faire ?", 'Corriger à 40', 'Confirmer 400', 'Refuser', "Commande corrigée à 40 · rien n'a été validé sans vous", 'Agent', 'Réponse préparée'],
  en: ['Customer support', 'Prospecting', 'Orders', 'Agent workspace', 'Example', 'Emma Clarke', 'March invoice', 'Searching your invoices…', 'Invoice F-0312 found', 'Hello Ms Clarke, please find the March invoice attached. Have a good day.', 'Approve and send', 'Sent · 9:05 am', 'Nothing went out without you', 'James Moore · Moore Ltd', 'Website form', 'Qualified: genuine request · high priority', 'Calendar checked · 2 free slots this week', 'To: James Moore · Re: Information request', 'Tuesday at 2 pm', 'Edited by you', 'Dupont Ltd', 'Order no. 2047', 'A4 paper reams', 'Unusual quantity: 400 instead of 40 on average.', 'I have put the order on hold. What would you like to do?', 'Change to 40', 'Confirm 400', 'Decline', 'Agent', 'Drafted reply'],
  ar: ['دعم العملاء', 'استقطاب العملاء', 'الطلبيات', 'مساحة عمل الوكيل', 'مثال', 'ليلى حداد', 'فاتورة شهر مارس', 'جارٍ البحث في فواتيركم…', 'تم العثور على الفاتورة F-0312', 'مرحبًا السيدة حداد، تجدون فاتورة شهر مارس في المرفق. يومًا سعيدًا.', 'الموافقة والإرسال', 'لم يُرسَل شيء دون موافقتكم', 'يوسف منصور · شركة منصور', 'نموذج الموقع', 'التصنيف: طلب جاد · أولوية عالية', 'الثلاثاء الساعة 2 ظهرًا', 'عدّلتموه بأنفسكم', 'شركة النور', 'الطلبية رقم 2047', 'رزم ورق A4', 'كمية غير معتادة: 400 بدلًا من 40 في المتوسط.', 'أوقفتُ الطلبية مؤقتًا. ماذا تريدون أن تفعلوا؟', 'تصحيح إلى 40', 'تأكيد 400', 'رفض', 'الوكيل', 'الرد المُعَدّ'],
};
const FR_INTERDIT = ['Exemple', 'Valider', 'Envoyé', 'Commande', 'Bonjour', 'Facture', 'Réponse'];
const BOUTON = { fr: ['Mettre la démonstration en pause', 'Relancer la démonstration'], en: ['Pause the demo', 'Play the demo'], ar: ['إيقاف العرض مؤقتًا', 'تشغيل العرض'] };
const R = {};
const b = await chromium.launch();
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.replace(/[\s  ]+/g, ' ').trim();

async function ouvrir(lang, o = {}) {
  const w = o.w || 1440;
  const ctx = await b.newContext({ viewport: { width: w, height: o.h || (w < 768 ? 844 : 900) }, reducedMotion: o.reduce ? 'reduce' : 'no-preference', javaScriptEnabled: o.js !== false, deviceScaleFactor: o.dpr || 1 });
  await ctx.addInitScript(([t]) => { localStorage.setItem('theme', t); localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); }, [o.theme || 'dark']);
  const page = await ctx.newPage();
  const err = [];
  const http = [];
  page.on('console', (m) => { if (m.type() === 'error') err.push(m.text()); });
  page.on('pageerror', (e) => err.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400) http.push(`${r.status()} ${r.url()}`); });
  await page.goto(BASE + PAGES[lang], { waitUntil: 'networkidle' });
  return { ctx, page, err, http };
}
async function centrer(page) {
  await page.evaluate(() => { const f = document.querySelector('.agent-demo').getBoundingClientRect(); window.scrollTo(0, f.top + scrollY - Math.max(90, (innerHeight - f.height) / 2)); });
}
const ETAT = () => {
  const f = document.querySelector('.agent-demo');
  const p = f.querySelector('.ad-panel:not([hidden])');
  return { cle: `${f.dataset.scenario}.${p ? p.dataset.step : '?'}`, h: +f.getBoundingClientRect().height.toFixed(1) };
};
async function attendreEtat(page, cle, max = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < max) { if ((await page.evaluate(ETAT)).cle === cle) return true; await attendre(40); }
  return false;
}

// Mesures dans la page (tailles, contrastes, débordements)
const MESURES = () => {
  const fig = document.querySelector('#approche figure.agent-demo');
  const vu = (el) => { for (let n = el; n && n !== document; n = n.parentElement) { const s = getComputedStyle(n); if (s.opacity === '0' || s.visibility === 'hidden' || s.display === 'none') return false; } return el.getClientRects().length > 0; };
  const px = (sel) => [...fig.querySelectorAll(sel)].filter(vu).map((e) => parseFloat(getComputedStyle(e).fontSize));
  const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, bb]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bb); };
  const fond = (el) => { for (let n = el; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > 0.5)) return c; } return [255, 255, 255]; };
  const contrastes = [];
  fig.querySelectorAll('*').forEach((el) => {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !vu(el)) return;
    const a = lum(rgb(getComputedStyle(el).color)); const c = lum(fond(el));
    contrastes.push({ r: +((Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05)).toFixed(2), t: el.textContent.trim().slice(0, 30) });
  });
  contrastes.sort((x, y) => x.r - y.r);
  return {
    debordement: document.documentElement.scrollWidth > window.innerWidth,
    imagesCassees: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
    texteMinPx: Math.min(...px('.ad-body, .ad-type, .ad-line, .ad-order td, .ad-alert span, .ad-ok-line')),
    metaMinPx: Math.min(...px('.ad-subject, .ad-time, .ad-badge, .ad-label, .ad-to, .ad-fsize, .ad-pdf, .ad-tab, .ad-btn, .ad-mark, .ad-pied, .ad-tag')),
    contrasteMin: contrastes[0] || null,
    sousLe45: contrastes.filter((c) => c.r < 4.5),
    deborde: [...fig.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && !['visible', 'clip'].includes(getComputedStyle(e).overflowX) && getComputedStyle(e).overflowX !== 'hidden').length,
    police: getComputedStyle(fig).fontFamily,
    texteAligne: getComputedStyle(fig.querySelector('.ad-body') || fig).textAlign,
  };
};

// CA-02 / CA-13 : structure et libellés (DOM complet), sans texte français sur EN/AR, aucune image
R.ca02 = {};
for (const lang of Object.keys(PAGES)) {
  const { ctx, page, err } = await ouvrir(lang);
  const r = await page.evaluate(() => {
    const f = document.querySelectorAll('#approche figure.agent-demo');
    const t = document.querySelector('.ad-toggle');
    return { figures: f.length, panneaux: document.querySelectorAll('#approche .agent-demo [data-scenario]').length, texte: f[0].textContent, bouton: [t.dataset.labelPause, t.dataset.labelPlay, t.getAttribute('aria-label')], images: f[0].querySelectorAll('img, picture').length, onglets: [...document.querySelectorAll('.ad-tab')].map((x) => x.textContent) };
  });
  const t = norm(r.texte);
  R.ca02[lang] = { figures: r.figures, panneaux: r.panneaux, onglets: r.onglets, libellesManquants: L[lang].filter((x) => !t.includes(norm(x))), francaisResiduel: lang === 'fr' ? [] : FR_INTERDIT.filter((x) => t.includes(x)), boutonOK: r.bouton[0] === BOUTON[lang][0] && r.bouton[1] === BOUTON[lang][1] && r.bouton[2] === BOUTON[lang][0], imagesDansLaDemo: r.images, erreurs: err };
  await ctx.close();
}

// CA-10 / CA-09 / CA-12 (contrastes) : 3 langues × 390/1440 × clair/sombre, mesures sur S1.6, S2.5 et S3.4
R.rendus = [];
const CONFIGS = [];
for (const lang of Object.keys(PAGES)) for (const w of [390, 1440]) for (const theme of ['light', 'dark']) CONFIGS.push([lang, w, theme]);
for (let k = 0; k < CONFIGS.length; k += 6) {
  await Promise.all(CONFIGS.slice(k, k + 6).map(async ([lang, w, theme]) => {
    const { ctx, page, err, http } = await ouvrir(lang, { w, theme, dpr: w === 390 ? 2 : 1 });
    await centrer(page);
    const res = { lang, largeur: w, theme };
    for (const [cle, attente] of [['1.6', 900], ['2.5', 1100], ['3.4', 1000]]) {
      res[cle] = (await attendreEtat(page, cle)) ? (await attendre(attente), await page.evaluate(MESURES)) : 'non atteint';
      if (cle === '2.5') {
        await page.locator('#approche').screenshot({ path: path.join(OUT, 'rendus', `${lang}-${w}-${theme === 'light' ? 'clair' : 'sombre'}.png`), animations: 'allow' });
      }
    }
    const m = [res['1.6'], res['2.5'], res['3.4']].filter((x) => typeof x === 'object');
    R.rendus.push({ lang, largeur: w, theme, erreurs: err, http4xx: http, etatsMesures: m.length, debordement: m.some((x) => x.debordement || x.deborde), imagesCassees: m.flatMap((x) => x.imagesCassees).length, texteMinPx: Math.min(...m.map((x) => x.texteMinPx)), metaMinPx: Math.min(...m.map((x) => x.metaMinPx)), contrasteMin: Math.min(...m.map((x) => x.contrasteMin.r)), sousLe45: m.flatMap((x) => x.sousLe45), police: m[0] && m[0].police, alignement: m[0] && m[0].texteAligne });
    await ctx.close();
  }));
}

// CA-04 / CA-15 / CA-16 : boucle réelle 70 s (1440 FR) et 45 s (390 AR), relevé toutes les 250 ms
R.boucle = {};
await Promise.all([['fr', 1440, 70000], ['ar', 390, 45000], ['en', 1440, 45000]].map(async ([lang, w, duree]) => {
  const { ctx, page, err } = await ouvrir(lang, { w });
  await centrer(page);
  const t0 = Date.now(); const rel = []; let prec = ''; let debut = 0;
  const hauteurs = []; const enTete = []; const cur = []; const avantClic = [];
  while (Date.now() - t0 < duree) {
    const e = await page.evaluate(() => {
      const f = document.querySelector('.agent-demo');
      const p = f.querySelector('.ad-panel:not([hidden])');
      // opacité effective (fondu du panneau compris) du panneau le plus visible ; seuil 0,5
      const op = (el) => { let o = 1; for (let x = el; x && x !== f; x = x.parentElement) o *= parseFloat(getComputedStyle(x).opacity); return o; };
      const q = [...f.querySelectorAll('.ad-panel')].sort((x, y) => op(y) - op(x))[0];
      const badge = Math.max(...[...q.querySelectorAll('.ad-badge')].map(op));
      return { cle: `${f.dataset.scenario}.${p.dataset.step}`, h: +f.getBoundingClientRect().height.toFixed(1), expediteur: op(q.querySelector('.ad-from')) >= 0.5, objet: op(q.querySelector('.ad-subject')) >= 0.5, badge: badge >= 0.5, confirmation: getComputedStyle(p.querySelector('.ad-confirm')).opacity };
    });
    if (e.cle !== prec) { rel.push([Date.now() - t0, e.cle]); prec = e.cle; debut = Date.now(); }
    hauteurs.push(e.h);
    enTete.push(e.expediteur && e.objet && e.badge);
    if (!e.cle.endsWith('.6') && e.confirmation !== '0') avantClic.push(e.cle);
    if (e.cle.endsWith('.5') && Date.now() - debut > 800) {
      cur.push(await page.evaluate(() => {
        const f = document.querySelector('.agent-demo'); const c = f.querySelector('.ad-cursor'); const p = f.querySelector('.ad-panel:not([hidden])');
        const bt = p.querySelector('[data-click="5"]').getBoundingClientRect(); const r = c.getBoundingClientRect();
        return getComputedStyle(c).opacity === '1' && r.left >= bt.left - 2 && r.left <= bt.right + 2 && r.top >= bt.top - 2 && r.top <= bt.bottom + 2;
      }));
    }
    await attendre(250);
  }
  const debuts = rel.filter(([, k]) => k.endsWith('.1'));
  const durees = [];
  for (let i = 0; i + 1 < debuts.length; i++) durees.push([`S${debuts[i][1][0]}`, +((debuts[i + 1][0] - debuts[i][0]) / 1000).toFixed(1)]);
  R.boucle[`${lang}-${w}`] = { ordre: debuts.map(([, k]) => k[0]).join(' → '), durees, ecartHauteurPx: +(Math.max(...hauteurs) - Math.min(...hauteurs)).toFixed(1), enTeteToujoursVisible: enTete.every(Boolean), echantillons: hauteurs.length, curseurSurBouton: cur.length > 0 && cur.every(Boolean), confirmationAvantClic: [...new Set(avantClic)], erreurs: err };
  await ctx.close();
}));

// CA-16 / CA-09 : séquences capturées pendant la lecture réelle (une planche par scénario)
const ETAPES = {
  1: [[1, 600], [2, 900], [3, 900], [4, 1500], [5, 1000], [6, 900]],
  2: [[1, 600], [2, 900], [3, 1800], [4, 1150, 'a'], [4, 2100, 'b'], [5, 1000], [6, 900]],
  3: [[1, 600], [2, 900], [3, 900], [4, 900], [5, 1000], [6, 900]],
};
R.sequences = {};
await Promise.all([['fr', 1440, 'light'], ['ar', 390, 'dark']].map(async ([lang, w, theme]) => {
  const { ctx, page } = await ouvrir(lang, { w, theme, dpr: w === 390 ? 2 : 1, h: w === 390 ? 1100 : 900 });
  await page.addStyleTag({ content: 'header{visibility:hidden}' });
  await centrer(page);
  const faits = [];
  for (const sc of [1, 2, 3]) {
    for (const [n, ms, suf] of ETAPES[sc]) {
      if (!suf || suf === 'a') { if (!(await attendreEtat(page, `${sc}.${n}`))) { faits.push(`${sc}.${n}:manqué`); continue; } }
      const t = Date.now();
      await attendre(suf === 'b' ? ms - 1150 - 250 : ms);
      await page.locator('.agent-demo').screenshot({ path: path.join(OUT, 'sequences', `S${sc}-${n}${suf || ''}-${lang}-${w}.png`), animations: 'allow' });
      faits.push(`${sc}.${n}${suf || ''}`);
      void t;
    }
  }
  R.sequences[`${lang}-${w}`] = faits;
  await ctx.close();
}));

// CA-14 : navigation au clavier puis à la souris ; choix manuel = boucle du cas choisi
R.ca14 = {};
await Promise.all(Object.keys(PAGES).map(async (lang) => {
  const { ctx, page } = await ouvrir(lang, { theme: 'light' });
  await centrer(page);
  await page.waitForTimeout(400);
  await page.focus('#ad-t1');
  const avant = lang === 'ar' ? 'ArrowLeft' : 'ArrowRight';
  const lire = () => page.evaluate(() => ({ focus: document.activeElement.id, selection: [...document.querySelectorAll('.ad-tab')].map((t) => t.getAttribute('aria-selected')).join(','), panneau: document.querySelector('.ad-panel:not([hidden])').id }));
  await page.keyboard.press(avant); const k1 = await lire();
  await page.keyboard.press(avant); const k2 = await lire();
  await page.keyboard.press('Home'); const k3 = await lire();
  await page.keyboard.press('End'); const k4 = await lire();
  await page.keyboard.press(lang === 'ar' ? 'ArrowRight' : 'ArrowLeft'); const k5 = await lire();
  await page.click('#ad-t3'); const s1 = await lire();
  const vus = new Set(); const t0 = Date.now();
  while (Date.now() - t0 < 16000) { vus.add((await page.evaluate(ETAT)).cle.split('.')[0]); await attendre(300); }
  R.ca14[lang] = { flecheAvant: k1, deuxFois: k2, debut: k3, fin: k4, flecheArriere: k5, clicCommandes: s1, casVusApresClic: [...vus].join(','),
    ok: k1.selection === 'false,true,false' && k1.panneau === 'ad-p2' && k2.panneau === 'ad-p3' && k3.focus === 'ad-t1' && k4.focus === 'ad-t3' && k5.focus === 'ad-t2' && s1.panneau === 'ad-p3' && vus.size === 1 && vus.has('3') };
  await ctx.close();
}));

// CA-05 / CA-06 : pause (clavier), hors écran, onglet caché
{
  const { ctx, page } = await ouvrir('fr', { theme: 'light' });
  await centrer(page);
  await page.waitForTimeout(2500);
  const etat = () => page.evaluate(() => {
    const bt = document.querySelector('.ad-toggle'); const r = bt.getBoundingClientRect(); const s = getComputedStyle(bt); const f = document.querySelector('.agent-demo');
    return { cle: `${f.dataset.scenario}.${f.querySelector('.ad-panel:not([hidden])').dataset.step}`, pressed: bt.getAttribute('aria-pressed'), label: bt.getAttribute('aria-label'), taille: [Math.round(r.width), Math.round(r.height)], focus: document.activeElement === bt ? `${s.outlineStyle} ${s.outlineWidth}` : 'non' };
  });
  await page.focus('#ad-t1');
  let n = 0;
  while (!(await page.evaluate(() => document.activeElement.classList.contains('ad-toggle'))) && n++ < 6) await page.keyboard.press('Tab');
  const tabs = n;
  await page.keyboard.press('Enter');
  const a = await etat();
  await page.locator('.ad-titlebar').screenshot({ path: path.join(OUT, 'focus-pause.png') });
  await page.waitForTimeout(6000); const bb = await etat();
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(800); await centrer(page); await page.waitForTimeout(3000);
  const c = await etat();
  await page.focus('.ad-toggle'); await page.keyboard.press('Enter'); await page.waitForTimeout(3500);
  const d = await etat();
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
  const h1 = (await etat()).cle; await page.waitForTimeout(6000); const h2 = (await etat()).cle;
  await centrer(page); await page.waitForTimeout(3500); const h3 = (await etat()).cle;
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const v1 = (await etat()).cle; await page.waitForTimeout(5000); const v2 = (await etat()).cle;
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(3500); const v3 = (await etat()).cle;
  R.ca06 = { tabulations: tabs, apresEntree: a, apres6s: bb, apresAllerRetourEcran: c, apresSecondeEntree: d, ok: a.pressed === 'true' && a.label === BOUTON.fr[1] && a.cle === bb.cle && bb.cle === c.cle && c.pressed === 'true' && d.pressed === 'false' && d.label === BOUTON.fr[0] && d.cle !== c.cle && a.focus === 'solid 2px' && a.taille[0] >= 44 && a.taille[1] >= 44 };
  R.ca05 = { horsEcran: [h1, h2, h3], ongletCache: [v1, v2, v3], ok: h1 === h2 && h3 !== h2 && v1 === v2 && v3 !== v2 };
  await ctx.close();
}

// CA-07 : mouvement réduit (FR, AR) ; CA-08 : sans JavaScript (FR)
R.ca07 = {};
for (const lang of ['fr', 'ar']) {
  const { ctx, page } = await ouvrir(lang, { theme: 'light', reduce: true });
  await centrer(page);
  const lire = () => page.evaluate(() => { const f = document.querySelector('.agent-demo'); const p = f.querySelector('.ad-panel:not([hidden])'); return { cle: `${f.dataset.scenario}.${p.dataset.step}`, confirmation: getComputedStyle(p.querySelector('.ad-confirm')).opacity, curseur: getComputedStyle(f.querySelector('.ad-cursor')).display, pause: !!f.querySelector('.ad-toggle').offsetParent, onglets: !!f.querySelector('.ad-tabs').offsetParent }; });
  const r1 = await lire(); await page.waitForTimeout(6000); const r2 = await lire();
  const parCas = [];
  for (const i of [2, 3]) { await page.click(`#ad-t${i}`); await page.waitForTimeout(200); parCas.push(await lire()); await page.addStyleTag({ content: 'header{visibility:hidden}' }); await page.locator('.agent-demo').screenshot({ path: path.join(OUT, `reduit-${lang}-S${i}.png`) }); }
  R.ca07[lang] = { depart: r1, apres6s: r2, parCas, ok: r1.cle === r2.cle && [r1, ...parCas].every((x) => x.cle.endsWith('.6') && x.confirmation === '1' && x.curseur === 'none' && !x.pause && x.onglets) };
  await ctx.close();
}
{
  const { ctx, page } = await ouvrir('fr', { theme: 'light', js: false });
  R.ca08 = await page.evaluate(() => { const f = document.querySelector('.agent-demo'); const vis = (s) => [...f.querySelectorAll(s)].filter((e) => e.offsetParent).length; return { panneaux: vis('.ad-panel'), titres: vis('.ad-case'), confirmations: vis('.ad-confirm'), ongletsVisibles: !!f.querySelector('.ad-tabs').offsetParent, pauseVisible: !!f.querySelector('.ad-toggle').offsetParent, ancienTexteVisible: vis('.ad-old'), squelettesVisibles: vis('.ad-skel, .ad-ghost') }; });
  R.ca08.ok = R.ca08.panneaux === 3 && R.ca08.titres === 3 && R.ca08.confirmations === 3 && !R.ca08.ongletsVisibles && !R.ca08.pauseVisible && !R.ca08.ancienTexteVisible && !R.ca08.squelettesVisibles;
  await page.locator('.agent-demo').screenshot({ path: path.join(OUT, 'sans-js-fr.png') });
  await ctx.close();
}

// CA-17 : brouillon de S1 pendant son apparition (FR, EN mot à mot ; AR bloc)
R.ca17 = {};
await Promise.all(Object.keys(PAGES).map(async (lang) => {
  const { ctx, page } = await ouvrir(lang);
  await centrer(page);
  await attendreEtat(page, '1.4');
  const rel = [];
  for (let i = 0; i < 12; i++) {
    rel.push(await page.evaluate(() => { const t = document.querySelector('#ad-p1 .ad-type'); const w = [...t.querySelectorAll('.ad-w')]; return { mots: w.length, visibles: w.filter((x) => parseFloat(getComputedStyle(x).opacity) > 0.5).length, bloc: +parseFloat(getComputedStyle(t).opacity).toFixed(2), texte: t.textContent.replace(/\s+/g, ' ').trim() }; }));
    await attendre(100);
  }
  const vis = rel.map((x) => x.visibles);
  R.ca17[lang] = { mots: rel[0].mots, progression: vis.join(','), opaciteBloc: rel.map((x) => x.bloc).join(','), texteComplet: rel[0].texte,
    ok: (lang === 'ar' ? rel[0].mots === 0 : rel[0].mots > 10 && new Set(vis).size > 3) && rel[0].texte.length > 40 };
  await ctx.close();
}));

fs.writeFileSync(path.join(OUT, 'mesures.json'), JSON.stringify(R, null, 2));
await b.close();
const P = R.rendus;
console.log(JSON.stringify({
  ca02: Object.fromEntries(Object.entries(R.ca02).map(([k, v]) => [k, [v.figures, v.panneaux, v.libellesManquants, v.francaisResiduel, v.boutonOK, v.imagesDansLaDemo, v.erreurs.length]])),
  rendus: { n: P.length, erreurs: P.filter((p) => p.erreurs.length || p.http4xx.length).map((p) => [p.lang, p.largeur, p.theme, p.erreurs, p.http4xx]), debordements: P.filter((p) => p.debordement).length, imagesCassees: P.reduce((a, p) => a + p.imagesCassees, 0), etats: P.map((p) => p.etatsMesures).join(''), texteMin: Math.min(...P.map((p) => p.texteMinPx)), metaMin: Math.min(...P.map((p) => p.metaMinPx)), contrasteMin: Math.min(...P.map((p) => p.contrasteMin)), sousLe45: P.flatMap((p) => p.sousLe45).slice(0, 5), policeAR: P.filter((p) => p.lang === 'ar').map((p) => p.police)[0], alignAR: P.filter((p) => p.lang === 'ar').map((p) => p.alignement)[0] },
  boucle: R.boucle, sequences: R.sequences, ca14: Object.fromEntries(Object.entries(R.ca14).map(([k, v]) => [k, v.ok])), ca05: R.ca05.ok, ca06: R.ca06.ok, ca07: Object.fromEntries(Object.entries(R.ca07).map(([k, v]) => [k, v.ok])), ca08: R.ca08, ca17: R.ca17,
}, null, 1));
