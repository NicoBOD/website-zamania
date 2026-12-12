// Planches PR : maquette M1 à côté du résultat, séquences par scénario.
import { createRequire } from 'module'; import { execSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, MAQ, RES, SEQ, OUT] = process.argv.map(p => p && path.resolve(p));
fs.mkdirSync(OUT, { recursive: true });
const img = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const css = `body{margin:0;padding:24px;background:#f4f1ea;font:16px system-ui,sans-serif;color:#222}h1{font-size:20px;margin:0 0 16px}
.g{display:grid;gap:20px;align-items:start}figure{margin:0}figcaption{font-weight:600;margin:0 0 8px}img{display:block;width:100%;border:1px solid #ccc}`;
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
async function planche(nom, titre, cols, items) {
  await page.setContent(`<style>${css}.g{grid-template-columns:repeat(${cols},1fr)}</style><h1>${titre}</h1><div class="g">${items.map(([c, f]) => `<figure><figcaption>${c}</figcaption><img src="${img(f)}"></figure>`).join('')}</div>`);
  await page.waitForTimeout(200); await page.screenshot({ path: path.join(OUT, nom), fullPage: true }); console.log(nom);
}
for (const v of ['fr-1440-sombre', 'fr-1440-clair', 'ar-390-clair', 'ar-390-sombre', 'fr-390-sombre', 'ar-1440-sombre'])
  await planche(`maquette-vs-resultat-${v}.png`, `M1 — maquette validée (gauche) / résultat sur la branche (droite) — ${v}`, 2,
    [['Maquette M1 v2', path.join(MAQ, v + '.png')], ['Résultat', path.join(RES, v + '.png')]]);
const etapes = { S1: ['1','2','3','4','5','6'], S2: ['1','2','3','4a','4b','5','6'], S3: ['1','2','3','4','5','6'] };
const noms = { S1: 'Support client', S2: 'Prospection', S3: 'Commandes' };
for (const [s, es] of Object.entries(etapes)) {
  await planche(`sequence-${s}-fr-1440.png`, `${noms[s]} — lecture réelle, FR 1440`, 2, es.map(e => [`Étape ${e}`, path.join(SEQ, `${s}-${e}-fr-1440.png`)]));
  await planche(`sequence-${s}-ar-390.png`, `${noms[s]} — lecture réelle, AR 390`, es.length > 6 ? 4 : 3, es.map(e => [`Étape ${e}`, path.join(SEQ, `${s}-${e}-ar-390.png`)]));
}
await browser.close();
