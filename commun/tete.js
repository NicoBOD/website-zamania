/* Script de tête des maquettes (chargé sans defer, avant le premier rendu) :
   thème, mouvement réduit simulé, et View Transitions coupées quand il est actif. */
(function () {
    var html = document.documentElement;
    if (localStorage.getItem('theme') === 'light') html.removeAttribute('data-theme');
    else html.setAttribute('data-theme', 'dark');
    // Mode capture (aperçus Playwright) : barre masquée, Services sous la ligne de flottaison
    if (localStorage.getItem('maq-capture') === '1') html.classList.add('maq-capture');

    if (localStorage.getItem('maq-mr') === '1') {
        html.classList.add('mr');
        // Les scripts (animations.js, apparition.js) voient « mouvement réduit »
        var mm = window.matchMedia.bind(window);
        window.matchMedia = function (q) {
            if (/prefers-reduced-motion:\s*reduce/.test(q)) {
                var rien = function () {};
                return { matches: true, media: q, onchange: null, addListener: rien, removeListener: rien, addEventListener: rien, removeEventListener: rien, dispatchEvent: function () { return false; } };
            }
            return mm(q);
        };
        // Pas de View Transition entre les pages
        var stop = function (e) { if (e.viewTransition) e.viewTransition.skipTransition(); };
        window.addEventListener('pageswap', stop);
        window.addEventListener('pagereveal', stop);
    }
})();
