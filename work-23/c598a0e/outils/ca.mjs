// Vérifications Playwright des critères CA-02 à CA-10 de WORK-23 + recadrages #approche avant/après.
// Usage : node ca.mjs <url après> <url avant> <dossier maquette M1 (apercus/M1)> <sortie>
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, APRES, AVANT, MAQ, OUT] = process.argv;
fs.mkdirSync(OUT, { recursive: true });
const PAGES = { fr: '', en: 'en/', ar: 'ar/' };
const L = {
  fr: ['Une demande, de bout en bout', 'Exemple', 'Demande reçue · 9 h 02', '« Bonjour, pourriez-vous me renvoyer la facture de mars ? Je ne la retrouve plus. »', 'Classée · demande de document', "L'agent retrouve la facture F-0312 et prépare la réponse avec la pièce jointe.", 'À valider', '« Bonjour, voici la facture de mars en pièce jointe. Bonne journée. »', 'Valider et envoyer', 'Modifier', "Validée d'un clic · 9 h 05", 'Envoyée', "Rien n'est parti sans vous"],
  en: ['One request, start to finish', 'Example', 'Request received · 9:02 am', '“Hello, could you resend the March invoice? I can\'t find it.”', 'Sorted · document request', 'The agent finds invoice F-0312 and drafts a reply with the attachment.', 'To approve', '“Hello, please find the March invoice attached. Have a good day.”', 'Approve and send', 'Edit', 'Approved in one click · 9:05 am', 'Sent', 'Nothing went out without you'],
  ar: ['طلب واحد، من البداية إلى النهاية', 'مثال', 'طلب جديد · 9:02', '«مرحبًا، هل يمكنكم إرسال فاتورة شهر مارس مرة أخرى؟ لم أعد أجدها.»', 'تم التصنيف · طلب مستند', 'يجد الوكيل الفاتورة F-0312 ويُعدّ الرد مع المرفق.', 'بانتظار موافقتك', '«مرحبًا، تجدون فاتورة شهر مارس في المرفق. يومًا سعيدًا.»', 'الموافقة والإرسال', 'تعديل', 'تمت الموافقة بنقرة واحدة · 9:05', 'تم الإرسال', 'لم يُرسَل شيء دون موافقتك'],
};
const BOUTON = { fr: ['Mettre la démonstration en pause', 'Relancer la démonstration'], en: ['Pause the demo', 'Play the demo'], ar: ['إيقاف العرض مؤقتًا', 'تشغيل العرض'] };
const R = {};
const b = await chromium.launch();

async function ouvrir(base, lang, o = {}) {
  const ctx = await b.newContext({ viewport: { width: o.w || 1440, height: (o.w || 1440) < 768 ? 844 : 900 }, colorScheme: o.theme || 'dark', reducedMotion: o.reduce ? 'reduce' : 'no-preference', javaScriptEnabled: o.js !== false, deviceScaleFactor: o.dpr || 1 });
  // consentement déjà enregistré + thème choisi (comme capture.mjs)
  await ctx.addInitScript(([t]) => { try { localStorage.setItem('theme', t); localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); } catch (e) {} }, [o.theme || 'dark']);
  const page = await ctx.newPage();
  const err = [];
  page.on('console', m => { if (m.type() === 'error') err.push(m.text()); });
  page.on('pageerror', e => err.push(String(e)));
  await page.goto(base + PAGES[lang], { waitUntil: 'networkidle' });
  await page.evaluate(t => document.documentElement.setAttribute('data-theme', t), o.theme || 'dark');
  return { ctx, page, err };
}
const step = p => p.evaluate(() => document.querySelector('.agent-demo').dataset.step);
const norm = s => s.replace(/[\s  ]+/g, ' ').trim();

// CA-02 / CA-13 : structure et libellés
R.ca02 = {};
for (const lang of Object.keys(PAGES)) {
  const { ctx, page, err } = await ouvrir(APRES, lang, { reduce: true });
  const r = await page.evaluate(() => ({
    figures: document.querySelectorAll('#approche figure.agent-demo').length,
    li: document.querySelectorAll('#approche figure.agent-demo ol > li').length,
    texte: document.querySelector('#approche figure.agent-demo').textContent,
    bouton: [document.querySelector('.agent-demo__toggle').dataset.labelPause, document.querySelector('.agent-demo__toggle').dataset.labelPlay, document.querySelector('.agent-demo__toggle').getAttribute('aria-label')],
    images: [...document.querySelectorAll('#approche figure.agent-demo img')].length,
  }));
  const t = norm(r.texte);
  R.ca02[lang] = { figures: r.figures, li: r.li, libellesManquants: L[lang].filter(x => !t.includes(norm(x))), boutonOK: r.bouton[0] === BOUTON[lang][0] && r.bouton[1] === BOUTON[lang][1] && r.bouton[2] === BOUTON[lang][0], imagesDansLaDemo: r.images, erreurs: err };
  await ctx.close();
}

// CA-04 : boucle (1440, FR), data-step toutes les 500 ms pendant 30 s
{
  const { ctx, page } = await ouvrir(APRES, 'fr');
  await page.locator('.agent-demo').scrollIntoViewIfNeeded();
  const t0 = Date.now(); const rel = []; let prec = null;
  while (Date.now() - t0 < 30000) {
    const s = await page.evaluate(() => { const f = document.querySelector('.agent-demo'); return (f.classList.contains('is-playing') ? '' : 'statique:') + f.dataset.step; });
    if (s !== prec) { rel.push([+((Date.now() - t0) / 1000).toFixed(1), s]); prec = s; }
    await page.waitForTimeout(500);
  }
  const un = rel.filter(r => r[1] === '1').map(r => r[0]);
  R.ca04 = { releves: rel.map(r => `${r[0]} s → ${r[1]}`), boucleS: un.length > 1 ? +(un[1] - un[0]).toFixed(1) : null, ordre: rel.map(r => r[1]).join(' ') };

  // CA-05 : hors écran (retour en haut), puis onglet caché (visibilitychange simulé)
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(400);
  const a = await step(page); await page.waitForTimeout(6000); const c = await step(page);
  await page.locator('.agent-demo').scrollIntoViewIfNeeded(); await page.waitForTimeout(3000);
  const d = await step(page);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  const e1 = await step(page); await page.waitForTimeout(6000); const e2 = await step(page);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(4200); const e3 = await step(page);
  R.ca05 = { horsEcran: { avant: a, apres6s: c, auRetour: d, fige: a === c, reprend: c !== d }, ongletCache: { avant: e1, apres6s: e2, auRetour: e3, fige: e1 === e2, reprend: e2 !== e3 } };
  await ctx.close();
}

// CA-06 : clavier
{
  const { ctx, page } = await ouvrir(APRES, 'fr');
  await page.locator('.agent-demo').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  let n = 0;
  for (; n < 300; n++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('agent-demo__toggle'))) break; }
  const etat = () => page.evaluate(() => { const bt = document.activeElement; const f = document.querySelector('.agent-demo'); const r = bt.getBoundingClientRect(); const s = getComputedStyle(bt); return { step: f.dataset.step, pressed: bt.getAttribute('aria-pressed'), label: bt.getAttribute('aria-label'), taille: [Math.round(r.width), Math.round(r.height)], focus: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}`, estLeBouton: bt.classList.contains('agent-demo__toggle') }; });
  await page.keyboard.press('Enter');
  const p1 = await etat(); await page.waitForTimeout(6000); const p2 = await etat();
  await page.locator('.agent-demo__foot').screenshot({ path: path.join(OUT, 'ca06-focus.png') });
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(600);
  await page.locator('.agent-demo').scrollIntoViewIfNeeded(); await page.waitForTimeout(3000);
  const p3 = await page.evaluate(() => document.querySelector('.agent-demo').dataset.step);
  await page.locator('.agent-demo__toggle').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(3200); const p4 = await etat();
  R.ca06 = { tabulations: n + 1, apresEntree: p1, apres6s: p2, apresAllerRetourEcran: p3, apresSecondEntree: p4, figee: p1.step === p2.step && p2.step === p3, pauseManuelleConservee: p3 === p2.step, reprise: p4.step !== p3 };
  await ctx.close();
}

// CA-07 : mouvement réduit (FR, AR)
R.ca07 = {};
for (const lang of ['fr', 'ar']) {
  const { ctx, page } = await ouvrir(APRES, lang, { reduce: true, theme: 'light' });
  await page.locator('.agent-demo').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const f = document.querySelector('.agent-demo'); const bt = f.querySelector('.agent-demo__toggle'); return { isPlaying: f.classList.contains('is-playing'), step: f.dataset.step, boutonHidden: bt.hidden, boutonVisible: !!bt.offsetParent, li: [...f.querySelectorAll('li')].map(l => getComputedStyle(l).opacity + '/' + getComputedStyle(l).transform) }; });
  await page.waitForTimeout(6000);
  r.stepApres6s = await step(page);
  await page.locator('.agent-demo').screenshot({ path: path.join(OUT, `ca07-reduit-${lang}.png`) });
  R.ca07[lang] = r;
  await ctx.close();
}

// CA-08 : sans JavaScript (FR)
{
  const { ctx, page } = await ouvrir(APRES, 'fr', { js: false, theme: 'light' });
  await page.locator('.agent-demo').scrollIntoViewIfNeeded();
  R.ca08 = await page.evaluate(() => { const f = document.querySelector('.agent-demo'); return { liVisibles: [...f.querySelectorAll('li')].filter(l => l.offsetParent && getComputedStyle(l).opacity === '1').length, pied: !!f.querySelector('.agent-demo__ok').offsetParent, boutonVisible: !!f.querySelector('.agent-demo__toggle').offsetParent }; });
  await page.locator('.agent-demo').screenshot({ path: path.join(OUT, 'ca08-sans-js.png') });
  await ctx.close();
}

// CA-09 / CA-10 + recadrages : FR, EN, AR × 390/1440 × clair/sombre (état final, mouvement réduit comme capture.mjs)
R.ca09 = {}; R.ca10 = [];
for (const lang of ['fr', 'en', 'ar']) for (const w of [390, 1440]) for (const theme of ['light', 'dark']) {
  for (const [nom, base] of [['apres', APRES], ['avant', AVANT]]) {
    if (nom === 'avant' && lang === 'en') continue;
    const { ctx, page, err } = await ouvrir(base, lang, { w, theme, reduce: true, dpr: w === 390 ? 2 : 1 });
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
    await page.locator('#approche').scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
    await page.addStyleTag({ content: 'header{visibility:hidden!important}' });
    if (lang !== 'en') await page.locator('#approche').screenshot({ path: path.join(OUT, `${nom}-${lang}-${w}-${theme === 'light' ? 'clair' : 'sombre'}.png`) });
    if (nom === 'apres') {
      const m = await page.evaluate(() => {
        const f = document.querySelector('.agent-demo');
        const sz = sel => [...f.querySelectorAll(sel)].map(e => parseFloat(getComputedStyle(e).fontSize));
        const small = [...f.querySelectorAll('*')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14).map(e => e.className + ' ' + getComputedStyle(e).fontSize);
        const coupe = [...f.querySelectorAll('*')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible').length;
        const hand = document.querySelector('#approche .handshake-anim');
        return { debordement: document.documentElement.scrollWidth > innerWidth, imagesCassees: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy').length, texteCourantMin: Math.min(...sz('.agent-demo__text')), metaMin: Math.min(...sz('.agent-demo__meta')), textesSous14: small, coupe, poignee: hand ? getComputedStyle(hand).animationName : 'absente' };
      });
      R.ca10.push({ lang, w, theme, erreursConsole: err.length, ...m });
      if (lang === 'ar') {
        R.ca09[`${w}-${theme}`] = await page.evaluate(() => {
          const f = document.querySelector('.agent-demo');
          const r = s => f.querySelector(s).getBoundingClientRect();
          const cs = getComputedStyle(f);
          const bt = f.querySelector('.agent-demo__toggle'); bt.hidden = false;  // position logique attendue du bouton (masqué en mouvement réduit)
          const res = { textAlign: getComputedStyle(f.querySelector('.agent-demo__text')).textAlign, direction: cs.direction, police: cs.fontFamily, etiquetteAGaucheDuTitre: r('.agent-demo__tag').right <= r('.agent-demo__title').left, boutonAGaucheDuPied: r('.agent-demo__toggle').right <= r('.agent-demo__ok').left, reponseDecaleeAGauche: r('.is-draft').left < r('.is-in').left };
          bt.hidden = true;
          return res;
        });
      }
    }
    await ctx.close();
  }
}
fs.writeFileSync(path.join(OUT, 'ca.json'), JSON.stringify(R, null, 2));

// Planches : avant | maquette M1 choisie | après
async function planche(fichier, titre, lignes, largeur) {
  const html = `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#f1f4f7;font:15px/1.4 system-ui,sans-serif;color:#1a2332}h1{font:400 28px Georgia,serif;margin:0 0 16px}.g{display:grid;grid-template-columns:repeat(3,${largeur}px);gap:16px;align-items:start}figure{margin:0}figcaption{font-weight:600;margin:0 0 6px}img{width:100%;display:block;border:1px solid #c9d2db}</style><h1>${titre}</h1><div class="g">${lignes.map(([l, f]) => `<figure><figcaption>${l}</figcaption><img src="file://${f}"></figure>`).join('')}</div>`;
  const tmp = path.join(OUT, '_p.html'); fs.writeFileSync(tmp, html);
  const ctx = await b.newContext({ viewport: { width: largeur * 3 + 32 + 48, height: 600 } });
  const p = await ctx.newPage(); await p.goto('file://' + tmp); await p.waitForTimeout(300);
  await p.screenshot({ path: fichier, fullPage: true }); await ctx.close(); fs.unlinkSync(tmp);
}
for (const w of [1440, 390]) for (const lang of ['fr', 'ar']) {
  const lignes = [];
  for (const t of ['clair', 'sombre']) {
    lignes.push([`Avant (main) · ${lang.toUpperCase()} ${w} ${t}`, path.join(OUT, `avant-${lang}-${w}-${t}.png`)]);
    lignes.push([`Maquette M1 choisie · ${lang.toUpperCase()} ${w} ${t}`, path.join(MAQ, `${lang}-${w}-${t}.png`)]);
    lignes.push([`Après (cette PR) · ${lang.toUpperCase()} ${w} ${t}`, path.join(OUT, `apres-${lang}-${w}-${t}.png`)]);
  }
  await planche(path.join(OUT, `planche-${lang}-${w}.png`), `WORK-23 · #approche · ${lang.toUpperCase()} ${w} px : avant / maquette M1 / après`, lignes, w === 1440 ? 720 : 390);
}
await b.close();
console.log(JSON.stringify(R, null, 1));
