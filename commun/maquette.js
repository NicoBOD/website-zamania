/* Barre d'outils des maquettes : variante, langue, thème, mouvement réduit. */
(() => {
    const nav = document.querySelector('.mq-barre');
    if (!nav) return;
    const q = new URLSearchParams(location.search);
    const h = document.documentElement;
    const mq = h.dataset.maquette;
    const lang = nav.dataset.lang;
    const theme = h.dataset.theme;
    const reduit = h.dataset.mqReduit === '1';
    const url = (m, l, t, r) => `../${m}/${l}.html?theme=${t}${r ? '&mouvement=reduit' : ''}#approche`;
    const lien = (txt, href, actif) => `<a href="${href}"${actif ? ' aria-current="true"' : ''}>${txt}</a>`;
    nav.innerHTML = [
        ['M1', 'M2', 'M3'].map(m => lien(m, url(m, lang, theme, reduit), m === mq)).join(''),
        ['fr', 'ar'].map(l => lien(l.toUpperCase(), url(mq, l, theme, reduit), l === lang)).join(''),
        lien('Sombre', url(mq, lang, 'dark', reduit), theme === 'dark') + lien('Clair', url(mq, lang, 'light', reduit), theme === 'light'),
        lien(reduit ? 'Mouvement réduit : oui' : 'Mouvement réduit : non', url(mq, lang, theme, !reduit), reduit),
        '<a href="../index.html">Sommaire</a>',
    ].map(g => `<span>${g}</span>`).join('');
    nav.setAttribute('dir', 'ltr');
    if (q.get('capture') === '1') nav.hidden = true;
})();
