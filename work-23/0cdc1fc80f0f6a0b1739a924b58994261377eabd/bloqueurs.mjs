// Démo vs bloqueurs de publicité : hauteurs sans / avec les 15 418 sélecteurs de masquage génériques
// (##…) d'EasyList + Liste FR, dans Chromium, Firefox et WebKit, et relevé des sélecteurs qui visent la démo.
// Usage : node bloqueurs.mjs <url de base> <generiques.json> [largeur=411]
import { createRequire } from 'module'; import { execSync } from 'child_process'; import fs from 'fs';
const require = createRequire(import.meta.url);
const pw = require(execSync('npm root -g').toString().trim() + '/playwright');
const [,, BASE, LISTE, W = '411'] = process.argv; const sels = JSON.parse(fs.readFileSync(LISTE, 'utf8'));
const css = sels.map(s => `${s}{display:none!important}`).join('\n');
const mesure = () => { const q = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : -1; };
  return { fenetre: q('.agent-demo [class$="window"]'), panneaux: q('.agent-demo [class$="panels"]'), onglets: q('.agent-demo [role="tablist"]'), exemple: q('.agent-demo [class$="titlebar"] > :nth-child(2)'), figure: q('.agent-demo') }; };
const res = { largeur: +W, selecteurs: sels.length, moteurs: {} }; let ok = true;
for (const nom of ['chromium', 'firefox', 'webkit']) {
  const b = await pw[nom].launch(); res.moteurs[nom] = {};
  for (const lang of ['', 'en/', 'ar/']) {
    const p = await b.newPage({ viewport: { width: +W, height: 900 } });
    await p.goto(BASE + lang, { waitUntil: 'networkidle' }); await p.locator('.agent-demo').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
    const sans = await p.evaluate(mesure);
    // Sélecteurs qui visent la figure, ses descendants ou ses ancêtres
    const vises = await p.evaluate((sels) => { const f = document.querySelector('.agent-demo'); const els = [f, ...f.querySelectorAll('*')]; for (let a = f.parentElement; a; a = a.parentElement) els.push(a);
      const out = []; for (const s of sels) { try { const m = els.filter(e => e.matches(s)); if (m.length) out.push(`${s} → ${m.map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].join('.') : '')).slice(0, 3).join(', ')}`); } catch (e) {} } return out; }, sels);
    await p.addStyleTag({ content: css }); await p.waitForTimeout(300);
    const avec = await p.evaluate(mesure);
    const identique = JSON.stringify(sans) === JSON.stringify(avec);
    res.moteurs[nom][lang || 'fr/'] = { sans, avec, identique, selecteursVisantLaDemo: vises };
    ok &&= identique && vises.length === 0; await p.close();
  }
  await b.close();
}
res.ok = ok; console.log(JSON.stringify(res, null, 1)); process.exit(ok ? 0 : 1);
