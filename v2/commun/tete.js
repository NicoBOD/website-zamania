/* Maquette : thème et mouvement réduit lus dans l'URL (?theme=light|dark&mouvement=reduit). */
(() => {
    const q = new URLSearchParams(location.search);
    const h = document.documentElement;
    h.dataset.theme = q.get('theme') === 'light' ? 'light' : 'dark';
    if (q.get('mouvement') === 'reduit') h.dataset.mqReduit = '1';
})();
