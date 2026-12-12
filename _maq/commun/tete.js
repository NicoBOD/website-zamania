/* Maquette : thème lu dans l'URL (?theme=light|dark), appliqué avant js/theme.js. */
(() => {
    const q = new URLSearchParams(location.search);
    const t = q.get('theme') === 'light' ? 'light' : 'dark';
    try { localStorage.setItem('theme', t); } catch (e) {}
    if (t === 'light') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', 'dark');
})();
