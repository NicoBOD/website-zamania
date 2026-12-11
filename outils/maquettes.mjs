// Banc de maquettes WORK-21 : la vraie page de main, surchargée à la volée (aucun fichier du site modifié).
// Usage : node maquettes.mjs <baseURL> <dossierSortie> <variante: actuel|m1|m2|m3> <dossierCSS>
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW);
const [, , base, out, variant, cssDir] = process.argv;
fs.mkdirSync(out, { recursive: true });

const css = variant === 'actuel' ? '' :
  fs.readFileSync(path.join(cssDir, 'commun.css'), 'utf8') + '\n' + fs.readFileSync(path.join(cssDir, `${variant}.css`), 'utf8');

const ATTENDU = {
  fr: "La bonne question en 2026 n'est plus : Est-ce possible d'automatiser ça avec une IA ? C'est : Combien ça vous coûte chaque jour de continuer à croire que ça ne l'est pas ?",
  en: "The right question in 2026 is no longer: Is it possible to automate this with AI? It is: How much does it cost you every day to keep believing it's not?",
  ar: "السؤال الصحيح في 2026 لم يعد: هل من الممكن أتمتة هذا بالذكاء الاصطناعي؟ بل هو: كم يكلفك كل يوم الاستمرار في الاعتقاد بأنه غير ممكن؟",
};
const norm = s => s.replace(/\s+/g, ' ').trim().toLowerCase();

// Même gel que .automation/screenshots/capture.mjs : hasard rejoué, une seule image de la boucle rAF.
function freezePage() {
  let seed = 0x2f6b1d3;
  Math.random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const raf = window.requestAnimationFrame.bind(window); let current = null;
  window.requestAnimationFrame = cb => { if (cb === current) return 0; return raf(t => { const prev = current; current = cb; try { cb(t); } finally { current = prev; } }); };
  // Les captures pleine page redimensionnent la fenêtre : le canvas se réinitialiserait (vidé) sans être
  // redessiné, la boucle étant figée. On garde donc le premier dessin (taille calculée au chargement).
  const add = window.addEventListener;
  window.addEventListener = function (t, cb, ...a) { if (t === 'resize' && cb && cb.name === 'resizeCanvas') return; return add.call(this, t, cb, ...a); };
  const st = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:0s!important;transition-delay:0s!important}';
  document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = st; document.head.appendChild(s); });
}

// Surcharge posée au DOMContentLoaded, AVANT l'initialisation du canvas (écouteur enregistré plus tôt) :
// le canvas se dimensionne donc sur la section déjà remise en forme.
function maquette(css) {
  if (!css) return;
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style'); s.id = 'maquette'; s.textContent = css; document.head.appendChild(s);
    const old = document.querySelector('#contact .cta-punchline');
    const t = c => old.querySelector('.' + c).textContent.trim();
    const h2 = document.createElement('h2'); h2.className = 'cta-punchline';
    for (const c of ['cta-intro', 'cta-question', 'cta-transition', 'cta-answer']) {
      const sp = document.createElement('span'); sp.className = c; sp.textContent = t(c); h2.appendChild(sp); h2.appendChild(document.createTextNode(' '));
    }
    old.replaceWith(h2);
  });
}

const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const browser = await chromium.launch();
const decoder = await browser.newPage();
async function pixels(buf) {
  return decoder.evaluate(async b64 => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    return Array.from(x.getImageData(0, 0, c.width, c.height).data);
  }, buf.toString('base64'));
}

const rapport = [];
const cas = [];
for (const theme of ['light', 'dark']) for (const w of [390, 1440]) for (const lg of ['fr', 'ar', 'en']) cas.push({ theme, w, lg, shot: lg !== 'en' });
for (const lg of ['fr', 'ar']) for (const theme of ['light', 'dark']) cas.push({ theme, w: 1920, lg, shot: false, hero: true });

for (const { theme, w, lg, shot, hero } of cas) {
  const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, colorScheme: theme, reducedMotion: 'reduce' });
  await ctx.addInitScript(freezePage);
  await ctx.addInitScript(t => { localStorage.setItem('theme', t); localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); }, theme);
  await ctx.addInitScript(maquette, css);
  const page = await ctx.newPage();
  const erreurs = [], http = [];
  page.on('console', m => m.type() === 'error' && erreurs.push(m.text()));
  page.on('pageerror', e => erreurs.push(String(e)));
  page.on('response', r => r.status() >= 400 && http.push(`${r.status()} ${r.url()}`));
  await page.goto(base + (lg === 'fr' ? '/' : `/${lg}/`), { waitUntil: 'networkidle' });
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
  await page.evaluate(() => document.querySelectorAll('.will-animate').forEach(e => e.classList.add('show')));
  await page.waitForTimeout(600);

  const m = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const box = el => { const r = el.getBoundingClientRect(); return { left: Math.round(r.left), width: Math.round(r.width) }; };
    const sec = document.querySelector('#contact'), hero = document.querySelector('.hero');
    const p = sec.querySelector('.cta-punchline');
    const barre = [...p.querySelectorAll('*'), p].filter(e => getComputedStyle(e).textDecorationLine.includes('line-through') || ['S', 'DEL', 'STRIKE'].includes(e.tagName)).length;
    const segs = [...p.querySelectorAll('.cta-intro,.cta-question,.cta-transition,.cta-answer')].map(e => {
      const c = getComputedStyle(e); return { cls: e.className, color: c.color, font: c.fontFamily.split(',')[0].replace(/"/g, ''), size: c.fontSize, style: c.fontStyle, lh: c.lineHeight, sw: e.scrollWidth, cw: e.clientWidth };
    });
    return {
      dir: document.documentElement.dir || 'ltr', vw,
      pleineLargeur: { hero: box(hero), heroCanvas: box(hero.querySelector('canvas')), cta: box(sec), ctaCanvas: box(sec.querySelector('canvas')) },
      h2: sec.querySelectorAll('h2').length, texte: p.innerText, suivant: p.nextElementSibling?.className, barre, segs,
      bouton: sec.querySelector('.cta-primary')?.textContent.trim(),
      debordementX: document.documentElement.scrollWidth > window.innerWidth,
      particules: [...document.querySelectorAll('.particle-network-canvas')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }),
      imagesCassees: [...document.images].filter(i => i.complete && i.naturalWidth === 0 && getComputedStyle(i).display !== 'none').length,
    };
  });
  const pl = m.pleineLargeur;
  const okLargeur = ['hero', 'heroCanvas', 'cta', 'ctaCanvas'].every(k => pl[k].left === 0 && pl[k].width === m.vw);
  const r = { variant, theme, w, lg, ...m, okLargeur, texteOk: norm(m.texte) === norm(ATTENDU[lg]), erreurs, http };

  if (!hero) {
    // Contraste mesuré sur les pixels réels : texte rendu transparent, fond (dégradé + particules) capturé
    // sous chaque ligne de texte, puis rapport calculé pixel par pixel avec la couleur du texte.
    await page.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') e.style.visibility = 'hidden'; } });
    const rects = await page.evaluate(() => [...document.querySelectorAll('#contact .cta-punchline .cta-intro, #contact .cta-punchline .cta-question, #contact .cta-punchline .cta-transition, #contact .cta-punchline .cta-answer')]
      .map(e => { const rg = document.createRange(); rg.selectNodeContents(e); return { cls: e.className, color: getComputedStyle(e).color, rects: [...rg.getClientRects()].filter(x => x.width > 2).map(x => ({ x: x.left + scrollX, y: x.top + scrollY, width: x.width, height: x.height })) }; }));
    const sec = await page.evaluate(() => { const b = document.querySelector('#contact').getBoundingClientRect(); return { y: b.top + scrollY, h: b.height }; });
    if (shot) await page.screenshot({ path: path.join(out, `cta-${lg}-${w}-${theme}.png`), fullPage: true, clip: { x: 0, y: Math.max(0, sec.y - 40), width: w, height: sec.h + 80 } });
    await page.addStyleTag({ content: '#contact .cta-punchline, #contact .cta-punchline * { color: transparent !important; text-shadow: none !important; }' });
    r.contraste = {};
    for (const s of rects) {
      const col = s.color.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
      const vals = [];
      for (const rc of s.rects) {
        const buf = await page.screenshot({ fullPage: true, clip: { x: Math.max(0, rc.x), y: rc.y, width: Math.min(rc.width, w - Math.max(0, rc.x)), height: rc.height } });
        const px = await pixels(buf);
        for (let i = 0; i < px.length; i += 4) vals.push(ratio(col, [px[i], px[i + 1], px[i + 2]]));
      }
      vals.sort((a, b) => a - b);
      r.contraste[s.cls] = { min: +vals[0].toFixed(2), p2: +vals[Math.floor(vals.length * 0.02)].toFixed(2), mediane: +vals[Math.floor(vals.length / 2)].toFixed(2) };
    }
  } else {
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(200);
    await page.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') e.style.visibility = 'hidden'; } });
    await page.screenshot({ path: path.join(out, `hero-${lg}-${w}-${theme}.png`) });
  }
  rapport.push(r);
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(out, 'controles.json'), JSON.stringify(rapport, null, 1));
console.log(`${variant} : ${rapport.length} cas`);
