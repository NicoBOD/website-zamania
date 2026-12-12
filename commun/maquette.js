/* Barre d'outils des maquettes : variante, langue, thème (ne fait pas partie de la proposition). */
(() => {
    const nav = document.querySelector('.mq-barre');
    if (!nav) return;
    const q = new URLSearchParams(location.search);
    const mq = document.documentElement.dataset.maquette;
    const lang = nav.dataset.lang;
    const theme = q.get('theme') === 'light' ? 'light' : 'dark';
    const url = (m, l, t) => `/_maq/${m}/${l}.html?theme=${t}`;
    const lien = (txt, href, actif) => `<a href="${href}"${actif ? ' aria-current="true"' : ''}>${txt}</a>`;
    nav.innerHTML = [
        ['M1', 'M2', 'M3'].map(m => lien(m, url(m, lang, theme), m === mq)).join(''),
        ['fr', 'ar'].map(l => lien(l.toUpperCase(), url(mq, l, theme), l === lang)).join(''),
        lien('Sombre', url(mq, lang, 'dark'), theme === 'dark') + lien('Clair', url(mq, lang, 'light'), theme === 'light'),
        '<a href="/_maq/index.html">Sommaire</a>',
    ].map(g => `<span>${g}</span>`).join('');
    if (q.get('capture') === '1') nav.hidden = true;
})();
