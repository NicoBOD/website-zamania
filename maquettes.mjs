/**
 * Maquettes M1 / M2 / M3 de #cas-usage — WORK-19 (spec v3, §5.3). Outil local, hors dépôt.
 * Sert origin/main sur 127.0.0.1 (port libre), injecte dans les vraies pages / et /ar/ :
 * les <picture> des illustrations (pr-assets/illustrations/WORK-19, servies via /maquette/img/),
 * les <ol class="use-case-flow"> du §5.2, puis src/commun.css + src/Mx.css + src/Mx.js.
 * Vérifie et capture #cas-usage à 390 et 1440 px, clair et sombre.
 * Usage : node maquettes.mjs <racine du site (origin/main)> <dossier de sortie>
 */
import { createRequire } from 'node:module';
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(import.meta.url);
const { chromium } = req(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'playwright'));
const [SITE, OUT] = process.argv.slice(2).map((p) => path.resolve(p));
fs.mkdirSync(OUT, { recursive: true });
const src = (f) => fs.readFileSync(path.join(HERE, 'src', f), 'utf8');

const SLUGS = ['prospection', 'social', 'commandes', 'veille', 'support', 'qualification'];
const STEPS = {
  fr: [
    ['Repérer des prospects', 'Dédupliquer et enrichir les fiches (site, LinkedIn)', 'Ajouter et scorer dans le CRM', 'Envoyer un e-mail personnalisé', 'Ouvertures et réponses suivies'],
    ['Une idée de post', 'Visuel généré, charte appliquée (logo, couleurs)', 'Programmation et publication', "Analyse des clics et de l'engagement", 'Les meilleurs posts recyclés'],
    ['Nouvelle commande', 'Stock vérifié', "Étiquette d'expédition créée, suivi colis envoyé", 'Avis client demandé', 'Note (NPS) enregistrée dans le CRM'],
    ['100 sites surveillés', 'Nouveaux articles extraits et résumés', 'PDF propre généré', 'Déposé dans Drive', 'Digest reçu par e-mail'],
    ['E-mail client reçu', 'Intention détectée (SAV, devis, info)', 'Réponse préparée', "Vous validez si c'est sensible, puis envoi", 'Ticket créé, satisfaction demandée'],
    ['Formulaire reçu', 'Fiche entreprise enrichie', 'Attribuée au bon commercial', 'Créneau et visio proposés', 'Compte rendu poussé dans le CRM'],
  ],
  ar: [
    ['إيجاد عملاء محتملين', 'إزالة التكرار وإثراء الملفات (الموقع، LinkedIn)', 'الإضافة إلى CRM وتقييمهم', 'إرسال بريد مخصص', 'متابعة الفتح والردود'],
    ['فكرة منشور', 'توليد الصورة وتطبيق الهوية البصرية (الشعار، الألوان)', 'الجدولة والنشر', 'تحليل النقرات والتفاعل', 'إعادة استخدام أفضل المنشورات'],
    ['طلب جديد', 'التحقق من المخزون', 'إنشاء ملصق الشحن وإرسال رقم التتبع', 'طلب تقييم العميل', 'تسجيل التقييم (NPS) في CRM'],
    ['مراقبة 100 موقع', 'استخراج المقالات الجديدة وتلخيصها', 'إنشاء ملف PDF منسق', 'الحفظ في Drive', 'استلام الملخص بالبريد'],
    ['استلام بريد العميل', 'تحديد النية (دعم، عرض سعر، معلومة)', 'إعداد رد', 'تصادقون عليه إن كان حساسًا ثم يُرسل', 'إنشاء تذكرة وطلب تقييم الرضا'],
    ['استلام نموذج', 'إثراء ملف الشركة', 'التعيين للمندوب المناسب', 'اقتراح موعد ورابط مكالمة فيديو', 'إرسال الملخص إلى CRM'],
  ],
};
const LABELS = {
  fr: { region: "Cas d'usage", prev: 'Cas précédent', next: 'Cas suivant', tabs: "Cas d'usage", of: '/' },
  ar: { region: 'أمثلة واقعية', prev: 'الحالة السابقة', next: 'الحالة التالية', tabs: 'أمثلة واقعية', of: 'من' },
};
const SIZES = {
  M1: '(max-width: 640px) calc(100vw - 5rem), 400px',
  M2: '(max-width: 640px) 80vw, 400px',
  M3: '(max-width: 968px) calc(100vw - 5rem), 420px',
};
// Phosphor Icons Regular « caret-right » (MIT), à copier depuis @phosphor-icons/core au Build.
const CARET = '<svg viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path d="M181.66,133.66l-80,80a8,8,0,0,1-11.32-11.32L164.69,128,90.34,53.66a8,8,0,0,1,11.32-11.32l80,80A8,8,0,0,1,181.66,133.66Z"/></svg>';
const LAYOUTS = ['M1', 'M2', 'M3'];
const PAGES = { fr: '/', ar: '/ar/' };

function transform({ layout, steps, slugs, labels, sizes, caret }) {
  const grid = document.querySelector('#cas-usage .use-cases-grid');
  const cards = [...grid.querySelectorAll('.use-case')];
  const set = (s, ext) => ['480', '800', '1200'].map((w) => `/maquette/img/${s}-${w}.${ext} ${w}w`).join(', ');
  cards.forEach((c, i) => {
    const pic = document.createElement('picture');
    pic.className = 'use-case-media';
    pic.innerHTML = `<source type="image/avif" srcset="${set(slugs[i], 'avif')}" sizes="${sizes}">`
      + `<img src="/maquette/img/${slugs[i]}-800.webp" srcset="${set(slugs[i], 'webp')}" sizes="${sizes}" width="1200" height="800" loading="lazy" decoding="async" alt="">`;
    c.querySelector('h3').after(pic);
    const ol = document.createElement('ol');
    ol.className = 'use-case-flow';
    ol.innerHTML = steps[i].map((s, j) => (j === 4 ? `<li class="use-case-flow__result">${s}</li>` : `<li>${s}</li>`)).join('');
    c.querySelector(':scope > p').replaceWith(ol);
  });
  if (layout === 'M1') grid.setAttribute('data-uc-reveal', '');
  if (layout === 'M2') {
    const wrap = document.createElement('div');
    wrap.className = 'uc-carousel';
    wrap.setAttribute('data-uc-carousel', '');
    grid.before(wrap);
    wrap.append(grid);
    grid.tabIndex = 0;
    grid.setAttribute('role', 'region');
    grid.setAttribute('aria-label', labels.region);
    wrap.insertAdjacentHTML('beforeend', `<div class="uc-controls" hidden><p class="uc-status" data-uc-status data-uc-of="${labels.of}" aria-live="polite"></p><div class="uc-buttons">`
      + `<button type="button" class="uc-btn uc-btn--prev" data-uc-prev aria-label="${labels.prev}">${caret}</button>`
      + `<button type="button" class="uc-btn uc-btn--next" data-uc-next aria-label="${labels.next}">${caret}</button></div></div>`);
  }
  if (layout === 'M3') {
    const wrap = document.createElement('div');
    wrap.className = 'uc-showcase';
    wrap.setAttribute('data-uc-tabs', '');
    grid.before(wrap);
    const list = document.createElement('div');
    list.className = 'uc-tablist';
    list.hidden = true;
    list.setAttribute('role', 'tablist');
    list.setAttribute('aria-label', labels.tabs);
    list.setAttribute('aria-orientation', 'vertical');
    cards.forEach((c, i) => {
      c.id = `uc-panel-${i + 1}`;
      const svg = c.querySelector('.use-case-icon svg').cloneNode(true);
      svg.setAttribute('aria-hidden', 'true');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'uc-tab';
      b.id = `uc-tab-${i + 1}`;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', c.id);
      b.append(svg, Object.assign(document.createElement('span'), { textContent: c.querySelector('h3').textContent }));
      list.append(b);
    });
    wrap.append(list, grid);
  }
}

const freePort = () => new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const port = await freePort();
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
const stop = () => { try { server.kill(); } catch { /* déjà arrêté */ } };
process.on('exit', stop);
process.on('uncaughtException', (e) => { console.error(e); stop(); process.exit(2); });
process.on('unhandledRejection', (e) => { console.error(e); stop(); process.exit(2); });
for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${port}/`); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }

const browser = await chromium.launch();
const log = []; let fails = 0;
const check = (ok, msg) => { log.push(`${ok ? 'OK   ' : 'ÉCHEC'} ${msg}`); if (!ok) fails++; };
const HIDE = 'body > header { visibility: hidden !important; }';

async function open({ layout, lang, width, theme, motion = 'no-preference', withJs = true }) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, colorScheme: theme, reducedMotion: motion });
  await ctx.addInitScript((t) => {
    localStorage.setItem('theme', t);
    localStorage.setItem('cookieConsent', 'acknowledged');
    localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() }));
  }, theme);
  await ctx.route('**/maquette/img/*', (route) => {
    const f = path.join(HERE, 'img', path.basename(new URL(route.request().url()).pathname));
    if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
    route.fulfill({ status: 200, contentType: f.endsWith('.avif') ? 'image/avif' : 'image/webp', body: fs.readFileSync(f) });
  });
  const page = await ctx.newPage();
  const errs = []; const bad = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
  await page.goto(`http://127.0.0.1:${port}${PAGES[lang]}`, { waitUntil: 'networkidle' });
  await page.evaluate(transform, { layout, steps: STEPS[lang], slugs: SLUGS, labels: LABELS[lang], sizes: SIZES[layout], caret: CARET });
  await page.addStyleTag({ content: src('commun.css') + src(`${layout}.css`) });
  if (withJs) await page.addScriptTag({ content: src(`${layout}.js`) });
  return { ctx, page, errs, bad };
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const s = document.querySelector('#cas-usage');
    const top = s.getBoundingClientRect().top + scrollY - 200;
    for (let y = top; y < top + s.offsetHeight + 400; y += 300) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
  });
  // Attend la fin des transitions de la section (apparition M1 comprise)
  await page.waitForFunction(() => document.querySelector('#cas-usage').getAnimations({ subtree: true }).length === 0, null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(200);
}

const measure = () => {
  const sec = document.querySelector('#cas-usage');
  const rtl = document.documentElement.dir === 'rtl';
  const imgs = [...sec.querySelectorAll('img')];
  const lis = [...sec.querySelectorAll('.use-case-flow li')].filter((li) => li.getClientRects().length);
  const sideOk = lis.every((li) => {
    const r = li.getBoundingClientRect(); const b = getComputedStyle(li, '::before');
    const cx = r.left + parseFloat(b.left) + parseFloat(b.width) / 2;
    return rtl ? cx > r.left + r.width / 2 : cx < r.left + r.width / 2;
  });
  const ill = imgs.filter((i) => i.closest('.use-case-media'));
  return {
    overflow: document.documentElement.scrollWidth > innerWidth,
    sw: document.documentElement.scrollWidth,
    broken: imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src),
    robots: sec.querySelectorAll('img.use-case-img').length,
    icons: sec.querySelectorAll('.use-case-icon svg').length,
    pictures: sec.querySelectorAll('picture.use-case-media').length,
    avif: ill.filter((i) => i.currentSrc).every((i) => i.currentSrc.endsWith('.avif')),
    loaded: ill.filter((i) => i.currentSrc).map((i) => i.currentSrc.match(/-(\d+)\.avif$/)?.[1]),
    sideOk,
    minFont: Math.min(...lis.map((li) => parseFloat(getComputedStyle(li).fontSize))),
    hiddenSteps: lis.filter((li) => getComputedStyle(li).opacity !== '1').length,
    arrows: /[→←]/.test(sec.textContent),
  };
};


for (const theme of ['dark', 'light']) for (const width of [390, 1440]) for (const lang of ['fr', 'ar']) for (const layout of LAYOUTS) {
  const tag = `${layout}-${lang}-${width}-${theme}`;
  const { ctx, page, errs, bad } = await open({ layout, lang, width, theme });
  await scrollThrough(page);
  const m = await page.evaluate(measure);
  check(errs.length === 0, `${tag} 0 erreur console ${errs.join(' | ')}`);
  check(bad.length === 0, `${tag} 0 réponse >= 400 ${bad.join(' ')}`);
  check(m.broken.length === 0, `${tag} 0 image cassée ${m.broken.join(' ')}`);
  check(!m.overflow, `${tag} 0 débordement horizontal (scrollWidth ${m.sw})`);
  check(m.robots === 6 && m.icons >= 6 && m.pictures === 6 && !m.arrows, `${tag} 6 robots, 6 pictogrammes, 6 illustrations, 0 flèche`);
  check(m.avif && (width > 400 || !m.loaded.includes('1200')), `${tag} AVIF chargé (${[...new Set(m.loaded)].join('/')}), jamais 1200 à 390 px`);
  check(m.sideOk, `${tag} points du flux ${lang === 'ar' ? 'à droite' : 'à gauche'} du texte`);
  check(m.minFont >= 16 && m.hiddenSteps === 0, `${tag} étapes >= 16 px, toutes visibles après apparition`);
  if (layout === 'M2') {
    const s0 = await page.textContent('[data-uc-status]');
    const order = await page.evaluate(() => {
      const t = document.querySelector('[data-uc-status]').firstChild;
      const x = (i) => { const g = document.createRange(); g.setStart(t, i); g.setEnd(t, i + 1); return g.getBoundingClientRect().left; };
      return x(0) > x(t.length - 1) ? 'rtl' : 'ltr';
    });
    check(s0 === (width > 968 ? '1–3' : '1') + (lang === 'ar' ? ' من 6' : ' / 6') && order === (lang === 'ar' ? 'rtl' : 'ltr'),
      `${tag} indicateur initial « ${s0} », lu ${lang === 'ar' ? 'de droite à gauche' : 'de gauche à droite'}`);
  }
  if (layout === 'M3') {
    const r = await page.evaluate(() => {
      const list = document.querySelector('.uc-tablist'); const grid = document.querySelector('#cas-usage .use-cases-grid');
      const vis = [...grid.children].filter((c) => !c.hidden && c.getClientRects().length).length;
      return { listShown: !!list.getClientRects().length, vis, listRight: list.getBoundingClientRect().left > grid.getBoundingClientRect().left };
    });
    if (width > 968) check(r.listShown && r.vis === 1 && r.listRight === (lang === 'ar'), `${tag} onglets visibles, 1 panneau, liste ${lang === 'ar' ? 'à droite' : 'à gauche'}`);
    else check(!r.listShown && r.vis === 6, `${tag} liste empilée : 6 cartes visibles, onglets masqués`);
  }
  await page.locator('#cas-usage').screenshot({ path: path.join(OUT, `${tag}.png`), animations: 'disabled', style: HIDE });

  // Interactions (sombre uniquement : le comportement ne dépend pas du thème)
  if (theme === 'dark' && layout === 'M2') {
    await page.locator('[data-uc-prev]').focus();
    await page.keyboard.press('Tab');
    const foc = await page.evaluate(() => { const a = document.activeElement; return { next: a.matches('[data-uc-next]'), outline: getComputedStyle(a).outlineStyle }; });
    await page.keyboard.press('Enter'); await page.waitForTimeout(800);
    await page.keyboard.press('Enter'); await page.waitForTimeout(800);
    const r = await page.evaluate(() => ({ s: document.querySelector('[data-uc-status]').textContent, x: document.querySelector('#cas-usage .use-cases-grid').scrollLeft, prev: document.querySelector('[data-uc-prev]').getAttribute('aria-disabled') }));
    const want = (width > 968 ? '3–5' : '3') + (lang === 'ar' ? ' من 6' : ' / 6');
    check(foc.next && foc.outline === 'solid' && r.s === want && r.prev === 'false' && (lang === 'ar' ? r.x < 0 : r.x > 0),
      `${tag} clavier : Tab → « Suivant », focus visible, 2 × Entrée → « ${r.s} », défilement vers la ${lang === 'ar' ? 'gauche' : 'droite'} (scrollLeft ${Math.round(r.x)})`);
    const before = await page.evaluate(() => [document.querySelector('#cas-usage .use-cases-grid').scrollLeft, document.querySelector('[data-uc-status]').textContent]);
    await page.locator('#cas-usage').screenshot({ path: path.join(OUT, `${tag}-apres-2-clics.png`), animations: 'disabled', style: HIDE });
    const after = await page.evaluate(() => [document.querySelector('#cas-usage .use-cases-grid').scrollLeft, document.querySelector('[data-uc-status]').textContent]);
    check(before[1] === after[1] && Math.abs(before[0] - after[0]) < 2, `${tag} redimensionnement (capture) : position conservée (${before[1]} → ${after[1]})`);
    for (let k = 0; k < 6 && (await page.getAttribute('[data-uc-next]', 'aria-disabled')) !== 'true'; k++) { await page.locator('[data-uc-next]').click(); await page.waitForTimeout(700); }
    const end = await page.evaluate(() => ({ s: document.querySelector('[data-uc-status]').textContent, next: document.querySelector('[data-uc-next]').getAttribute('aria-disabled') }));
    check(/6 (\/|من) 6$/.test(end.s) && end.next === 'true', `${tag} fin de bande « ${end.s} », « Suivant » désactivé`);
  }
  if (theme === 'dark' && layout === 'M3' && width > 968) {
    await page.locator('#uc-tab-4').click();
    const f4 = await page.evaluate(() => document.activeElement.id);
    await page.keyboard.press('ArrowDown');
    const k = await page.evaluate(() => ({ id: document.activeElement.id, sel: document.activeElement.getAttribute('aria-selected'), outline: getComputedStyle(document.activeElement).outlineStyle }));
    const v = await page.evaluate(() => [...document.querySelectorAll('#cas-usage .use-case')].map((c) => !c.hidden));
    check(f4 === 'uc-tab-4' && k.id === 'uc-tab-5' && k.sel === 'true' && k.outline === 'solid' && v.join() === 'false,false,false,false,true,false',
      `${tag} clic onglet 4 puis flèche bas → onglet 5 sélectionné, focus visible, seul le panneau « Support » est affiché`);
    await page.keyboard.press('End');
    const e = await page.evaluate(() => document.activeElement.id);
    await page.keyboard.press('Home');
    const h = await page.evaluate(() => document.activeElement.id);
    check(e === 'uc-tab-6' && h === 'uc-tab-1', `${tag} Fin → onglet 6, Début → onglet 1`);
    await page.locator('#uc-tab-5').click();
    await page.locator('#cas-usage').screenshot({ path: path.join(OUT, `${tag}-onglet-5.png`), animations: 'disabled', style: HIDE });
  }
  if (theme === 'dark' && layout === 'M1' && width === 390) {
    // Images d'étape de l'animation sur la 1re carte : on met les transitions en pause et on avance le temps.
    await page.close();
    const o = await open({ layout, lang, width, theme });
    const card = o.page.locator('#cas-usage .use-case').first();
    // L'observateur pose .is-visible à l'entrée dans l'écran (vérifié ici) ; pour les images d'étape,
    // on rejoue la transition de la 1re carte depuis 0 et on la met en pause.
    await o.page.evaluate(() => { const c = document.querySelector('#cas-usage .use-case'); scrollTo({ top: c.getBoundingClientRect().top + scrollY - 120, behavior: 'instant' }); });
    const io = await o.page.waitForFunction(() => document.querySelector('#cas-usage .use-case .use-case-flow.is-visible'), null, { timeout: 3000 }).then(() => true, () => false);
    const n = await o.page.evaluate((io) => {
      const ol = document.querySelector('#cas-usage .use-case .use-case-flow');
      const lis = [...ol.querySelectorAll('li')];
      ol.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      lis.forEach((li) => { li.style.transition = 'none'; });
      ol.classList.remove('is-visible');
      lis.forEach((li) => getComputedStyle(li).opacity);
      lis.forEach((li) => { li.style.transition = ''; });
      lis.forEach((li) => getComputedStyle(li).opacity);
      ol.classList.add('is-visible');
      ol.querySelectorAll('li').forEach((li) => getComputedStyle(li).opacity);
      const anims = ol.getAnimations({ subtree: true });
      anims.forEach((a) => a.pause());
      return io ? anims.length : -1;
    }, io);
    for (const t of [0, 150, 300, 450, 800]) {
      await o.page.evaluate((ms) => document.querySelector('#cas-usage .use-case .use-case-flow').getAnimations({ subtree: true }).forEach((a) => { a.currentTime = ms; }), t);
      await card.screenshot({ path: path.join(OUT, `anim-${lang}-${t}ms.png`), style: HIDE });
    }
    check(n === 10, `${tag} animation : .is-visible posé à l'entrée de la carte, 5 étapes × (opacity, transform) en transition (${n}), 5 images d'étape`);
    await o.ctx.close();
  }
  await ctx.close();
}

// Mouvement réduit et absence de JS (FR et AR, 390 et 1440, sombre)
for (const lang of ['fr', 'ar']) for (const width of [390, 1440]) for (const layout of LAYOUTS) {
  const tag = `${layout}-${lang}-${width}`;
  let o = await open({ layout, lang, width, theme: 'dark', motion: 'reduce' });
  const rm = await o.page.evaluate(() => ({ reveal: !!document.querySelector('.uc-reveal'), hidden: [...document.querySelectorAll('#cas-usage .use-case-flow li')].filter((l) => getComputedStyle(l).opacity !== '1').length, running: document.querySelector('#cas-usage').getAnimations({ subtree: true }).length }));
  check(!rm.reveal && rm.hidden === 0 && rm.running === 0, `${tag} mouvement réduit : aucune animation, toutes les étapes visibles`);
  await o.ctx.close();
  o = await open({ layout, lang, width, theme: 'dark', withJs: false });
  const nj = await o.page.evaluate(() => {
    const grid = document.querySelector('#cas-usage .use-cases-grid');
    const cards = [...grid.querySelectorAll('.use-case')];
    return {
      visible: cards.filter((c) => c.getClientRects().length && !c.hidden).length,
      hidden: [...grid.querySelectorAll('.use-case-flow li')].filter((l) => getComputedStyle(l).opacity !== '1').length,
      controls: !!document.querySelector('.uc-controls')?.getClientRects().length,
      tabs: !!document.querySelector('.uc-tablist')?.getClientRects().length,
      scrollable: grid.scrollWidth > grid.clientWidth,
    };
  });
  const ok = nj.visible === 6 && nj.hidden === 0 && !nj.controls && !nj.tabs && (layout !== 'M2' || nj.scrollable);
  check(ok, `${tag} sans JS : 6 cartes présentes, étapes visibles${layout === 'M2' ? ', bande défilable, boutons masqués' : ''}${layout === 'M3' ? ', onglets masqués (liste empilée)' : ''}`);
  await o.ctx.close();
}

// Planches : M1 | M2 | M3 côte à côte
async function board(name, items, colWidth, maxH) {
  const page = await browser.newPage({ viewport: { width: items.length * (colWidth + 24) + 24, height: 600 } });
  const html = `<body style="margin:0;padding:24px;background:#0f1419;color:#e8d4b0;font:600 18px system-ui;display:flex;gap:24px;align-items:flex-start">${items.map(([t, f]) => `<figure style="margin:0;width:${colWidth}px"><figcaption style="margin:0 0 10px">${t}</figcaption><div style="${maxH ? `max-height:${maxH}px;overflow:hidden;` : ''}border:1px solid #2d3748"><img style="display:block;width:100%" src="${f}"></div>${maxH ? '<p style="margin:6px 0 0;font-weight:400;font-size:14px;color:#a8b3c1">(coupé ; capture entière sur la branche)</p>' : ''}</figure>`).join('')}</body>`;
  fs.writeFileSync(path.join(OUT, '_planche.html'), html);
  await page.goto('file://' + path.join(OUT, '_planche.html'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, name), fullPage: true });
  await page.close();
}
const T = { M1: 'M1 · Grille enrichie', M2: 'M2 · Carrousel', M3: 'M3 · Vitrine à onglets' };
for (const theme of ['dark', 'light']) for (const width of [390, 1440]) for (const lang of ['fr', 'ar']) {
  await board(`planche-${lang}-${width}-${theme}.png`, LAYOUTS.map((l) => [`${T[l]} — ${lang.toUpperCase()} ${width} px ${theme === 'dark' ? 'sombre' : 'clair'}`, `${l}-${lang}-${width}-${theme}.png`]), width === 390 ? 390 : 720);
}
await board('synthese-1440.png', [
  ['M1 · Grille — FR 1440 sombre', 'M1-fr-1440-dark.png'], ['M2 · Carrousel — FR 1440 sombre', 'M2-fr-1440-dark.png'], ['M3 · Onglets — FR 1440 sombre', 'M3-fr-1440-dark.png'],
], 640);
await board('synthese-390.png', [
  ['M1 · Grille — AR 390 clair', 'M1-ar-390-light.png'], ['M2 · Carrousel — AR 390 clair', 'M2-ar-390-light.png'], ['M2 · après 2 × « Suivant » — FR 390', 'M2-fr-390-dark-apres-2-clics.png'], ['M3 · liste empilée — FR 390 sombre', 'M3-fr-390-dark.png'],
], 390, 1500);
await board('animation-M1-fr-390.png', [0, 150, 300, 450, 800].map((t) => [`M1 · ${t} ms`, `anim-fr-${t}ms.png`]), 330);
fs.rmSync(path.join(OUT, '_planche.html'));

await browser.close();
log.push(`${fails} échec(s) sur ${log.length} contrôles`);
fs.writeFileSync(path.join(OUT, 'verif.txt'), log.join('\n') + '\n');
console.log(log.join('\n'));
stop();
process.exit(fails ? 1 : 0);
