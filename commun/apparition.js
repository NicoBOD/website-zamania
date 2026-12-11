/* Moteur d'apparition des maquettes M2 et M3 (M1 utilise js/animations.js de la PR #63).
   Même contrat que la PR #63 : rien n'est masqué sans IntersectionObserver ou en
   mouvement réduit, une seule apparition par élément, cascade plafonnée à 300 ms.
   Différence : l'en-tête de section passe d'abord, puis les cartes, et la classe
   d'animation est retirée à la fin pour laisser le survol reprendre ses propres durées. */
(function () {
    var html = document.documentElement;
    var conf = {
        m2: { entete: 120, pas: 60, max: 300, duree: 600, interne: 120 },
        m3: { entete: 120, pas: 60, max: 300, duree: 600, interne: 240 }
    }[html.getAttribute('data-motion')];
    var elements = document.querySelectorAll('.animate, .animate-left, .animate-right, .animate-scale');

    if (!conf || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

    // Ralenti réservé aux captures d'aperçu (Playwright ralentit aussi les transitions)
    var ralenti = window.__maqRalenti || 1;

    elements.forEach(function (el) { el.classList.add('m-attente'); });

    var observer = new IntersectionObserver(function (entries) {
        var t = 0;
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var el = entry.target;
            var entete = el.classList.contains('section-header');
            var delai = Math.min(t, conf.max);
            el.style.setProperty('--m-delai', delai + 'ms');
            el.classList.add('m-vu', 'm-anim');
            observer.unobserve(el);
            t += entete ? conf.entete : conf.pas;
            // Fin de la plus longue transition (bloc + éléments internes) : on rend la main au survol
            setTimeout(function () {
                el.classList.remove('m-anim');
                el.style.removeProperty('--m-delai');
            }, (delai + conf.duree + conf.interne + 50) * ralenti);
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' });

    elements.forEach(function (el) { observer.observe(el); });
})();
