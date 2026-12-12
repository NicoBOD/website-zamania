/* ==========================================
   ANIMATIONS AU SCROLL
   ==========================================

   Apparition des éléments .animate, .animate-left, .animate-right et
   .animate-scale quand ils entrent dans l'écran (Intersection Observer).
   Règles CSS : css/styles.css §16, jetons de mouvement du :root.

   - En-tête de section d'abord, puis les cartes une à une
     (décalage de 60 ms, 300 ms au plus).
   - Une seule apparition par élément (unobserve).
   - La classe .is-revealing est retirée à la fin de la dernière transition :
     les survols reprennent leurs propres durées.
   - Sans JavaScript, sans Intersection Observer ou en mouvement réduit :
     rien n'est masqué.
   ========================================== */

const animateElements = document.querySelectorAll(
    '.animate, .animate-left, .animate-right, .animate-scale'
);

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    // Script chargé en « defer » : le DOM est prêt, aucun délai n'est nécessaire.
    animateElements.forEach(el => el.classList.add('will-animate'));

    // Fin de l'apparition : la dernière transition d'opacité de l'élément
    // (pour un en-tête de section, celle de son dernier enfant).
    const endReveal = (e) => {
        const el = e.currentTarget;
        const last = el.classList.contains('section-header') ? el.lastElementChild : el;
        if (e.target !== last || e.propertyName !== 'opacity') return;
        el.removeEventListener('transitionend', endReveal);
        el.classList.remove('is-revealing');
        el.style.removeProperty('--reveal-delay');
    };

    const observer = new IntersectionObserver((entries) => {
        let delay = 0;  // décalage dans le lot (ms)
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const isHeader = el.classList.contains('section-header');
            el.style.setProperty('--reveal-delay', Math.min(delay, 300) + 'ms');
            el.addEventListener('transitionend', endReveal);
            el.classList.add('show', 'is-revealing');
            observer.unobserve(el);
            delay += isHeader ? 120 : 60;  // l'en-tête déroule ses 3 lignes avant les cartes
        });
    }, {
        threshold: 0.1,
        // 10 % au-dessus du bas de l'écran ; les derniers éléments apparaissent même sur 390 px
        rootMargin: '0px 0px -10% 0px'
    });

    animateElements.forEach(el => observer.observe(el));
}
