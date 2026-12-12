// Captures de la M3 v3 : section Approche et en-tête Blog (démo masquée), 390/1440, FR/AR, clair/sombre.
// Usage : node outils/apercus-m3v2.mjs <racine de _maq/ avec / final> <dossier de sortie>
import { createRequire } from 'module';
import { execSync } from 'child_process';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const [ROOT, OUT] = process.argv.slice(2);
const b = await chromium.launch();
const mes = [];
for (const w of [1440, 390]) for (const lang of ['fr', 'ar']) for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: w, height: w < 768 ? 844 : 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { localStorage.setItem('cookieConsent', 'acknowledged'); localStorage.setItem('zamania-consent', JSON.stringify({ choice: 'denied', at: Date.now() })); });
  const p = await ctx.newPage();
  await p.goto(`${ROOT}M3v3/${lang}.html?theme=${theme}&capture=1`, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '.agent-demo, header{display:none!important} .animate,.animate-scale,.section-header>*{opacity:1!important;transform:none!important}' });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } scrollTo(0, 0); });
  await p.evaluate(async () => { document.querySelectorAll('img[loading="lazy"]').forEach(i => i.loading = 'eager'); await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))); });
  await p.waitForTimeout(400);
  const m = await p.evaluate(() => {
    const img = document.querySelector('#approche .handshake-container img');
    const hs = img.getBoundingClientRect(), ah = document.querySelector('#approche .section-header').getBoundingClientRect();
    const tx = document.querySelector('#approche .section-header .subtitle').getBoundingClientRect();
    const entetes = [...document.querySelectorAll('.section-header[data-entete]')].map(h => {
      const t = h.querySelector('h2'), p = h.querySelector('.subtitle, .section-subtitle');
      const r = e => e.getBoundingClientRect(), cs = e => getComputedStyle(e);
      return { id: h.dataset.entete, h2px: parseFloat(cs(t).fontSize), h2h: Math.round(r(t).height), h2lignes: Math.round(r(t).height / parseFloat(cs(t).lineHeight)),
        ppx: parseFloat(cs(p).fontSize), plh: cs(p).lineHeight, ph: Math.round(r(p).height), plignes: Math.round(r(p).height / parseFloat(cs(p).lineHeight)), pw: Math.round(r(p).width), pcol: cs(p).color, align: cs(t).textAlign };
    });
    return { mainChargee: img.complete && img.naturalWidth > 0,
      mainCote: hs.top < tx.bottom && (document.dir === 'rtl' ? hs.right <= tx.left + 1 : hs.left >= tx.right - 1),
      mainEcartCentre: Math.round((hs.left + hs.width / 2) - (ah.left + ah.width / 2)), mainW: Math.round(hs.width),
      ovf: document.documentElement.scrollWidth - innerWidth, entetes };
  });
  const t = theme === 'light' ? 'clair' : 'sombre';
  const pad = async (sel, f) => { const r = await p.locator(sel).boundingBox(); await p.screenshot({ path: f, fullPage: true, clip: { x: 0, y: Math.max(0, r.y - 24), width: w, height: r.height + 48 } }); };
  await pad('#blog-preview .section-header', `${OUT}/blog-${lang}-${w}-${t}.png`);
  await pad('#approche', `${OUT}/approche-${lang}-${w}-${t}.png`);
  mes.push({ w, lang, theme, ...m }); console.log(w, lang, theme, 'main', m.mainChargee, 'cote', m.mainCote, 'ecart', m.mainEcartCentre, 'larg', m.mainW, 'ovf', m.ovf);
  await ctx.close();
}
fs.writeFileSync(`${OUT}/mesures.json`, JSON.stringify(mes, null, 1));
for (const w of [1440, 390]) {
  const scale = w === 1440 ? 0.5 : 0.75, cw = Math.round(w * scale), cols = 4;
  const fig = (l, t) => `<figure style="margin:0"><figcaption style="padding:0 0 6px">M3 v3 · ${l.toUpperCase()} · ${w} px · ${t}</figcaption><img style="width:${cw}px;display:block;margin-bottom:10px" src="file://${OUT}/approche-${l}-${w}-${t}.png"><img style="width:${cw}px;display:block" src="file://${OUT}/blog-${l}-${w}-${t}.png"></figure>`;
  const html = `<html><body style="margin:0;padding:16px;background:#5a6c7d;font:600 16px system-ui;color:#fff;display:grid;grid-template-columns:repeat(${w === 1440 ? 2 : 4},${cw}px);gap:16px;align-items:start">` + [['fr','clair'],['fr','sombre'],['ar','clair'],['ar','sombre']].map(([l, t]) => fig(l, t)).join('') + '</body></html>';
  fs.writeFileSync(`${OUT}/_p.html`, html);
  const c2 = w === 1440 ? 2 : 4;
  const p = await b.newPage({ viewport: { width: c2 * cw + 16 * (c2 + 1), height: 800 } });
  await p.goto(`file://${OUT}/_p.html`); await p.waitForTimeout(300);
  await p.screenshot({ path: `${OUT}/planche-M3v3-${w}.png`, fullPage: true }); await p.close();
}
fs.unlinkSync(`${OUT}/_p.html`);
await b.close();
