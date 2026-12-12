/* Barre d'outils des maquettes : variante, langue, thème (ne fait pas partie de la proposition). */
(() => {
    // Racine de _maq/ déduite de l'adresse de ce script (marche en local comme sur raw.githack.com).
    const racine = new URL('../', document.currentScript.src).href;
    // La page a un <base> vers le site : les ancres internes doivent rester sur la maquette.
    document.querySelectorAll('a[href^="#"]').forEach(a => { a.href = location.pathname + location.search + a.getAttribute('href'); });
    const nav = document.querySelector('.mq-barre');
    if (!nav) return;
    const q = new URLSearchParams(location.search);
    const mq = document.documentElement.dataset.maquette;
    const lang = nav.dataset.lang;
    const theme = q.get('theme') === 'light' ? 'light' : 'dark';
    const url = (m, l, t) => `${racine}${m}/${l}.html?theme=${t}`;
    const lien = (txt, href, actif) => `<a href="${href}"${actif ? ' aria-current="true"' : ''}>${txt}</a>`;
    nav.innerHTML = [
        ['M1', 'M2', 'M3', 'M3v2', 'M3v3'].map(m => lien(m.replace('v', ' v'), url(m, lang, theme), m === mq)).join(''),
        ['fr', 'ar'].map(l => lien(l.toUpperCase(), url(mq, l, theme), l === lang)).join(''),
        lien('Sombre', url(mq, lang, 'dark'), theme === 'dark') + lien('Clair', url(mq, lang, 'light'), theme === 'light'),
        `<a href="${racine}index.html">Sommaire</a>`,
    ].map(g => `<span>${g}</span>`).join('');
    if (q.get('capture') === '1') nav.hidden = true;
})();
