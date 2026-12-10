/* ==========================================
   ANIMATIONS AU SCROLL
   ==========================================
   
   Ce script gère les animations d'apparition
   des éléments lorsqu'ils entrent dans le
   viewport (zone visible de l'écran).
   
   Utilise l'API Intersection Observer pour
   détecter quand un élément devient visible.
   
   Fonctionnalités :
   - Animation progressive au scroll
   - Respect des préférences d'accessibilité
   - Performance optimisée
   ========================================== */


// ==========================================
// 1. INITIALISATION DES ÉLÉMENTS À ANIMER
// ==========================================

/**
 * Sélection de tous les éléments qui doivent être animés
 * 
 * Les 4 classes (.animate, .animate-left, .animate-right, .animate-scale)
 * donnent la même apparition : 16 px vers le haut (jetons de css/styles.css).
 */
const animateElements = document.querySelectorAll(
    '.animate, .animate-left, .animate-right, .animate-scale'
);


// ==========================================
// 2. ACTIVATION PROGRESSIVE DES ANIMATIONS
// ==========================================

/**
 * Mouvement réduit ou navigateur sans Intersection Observer : rien n'est masqué.
 * Script chargé en « defer » : le DOM est prêt, aucun délai n'est nécessaire.
 */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    /**
     * Ajout de la classe 'will-animate' à tous les éléments
     * 
     * Cette classe active les transitions CSS :
     * - opacity: 0 → 1
     * - transform: translateY(16px) → none
     * 
     * Sans JavaScript, les éléments restent visibles (opacity: 1)
     * pour garantir l'accessibilité et le référencement (SEO).
     */
    animateElements.forEach(el => {
        el.classList.add('will-animate');
    });

    /**
     * Création de l'Intersection Observer
     * 
     * Cette API moderne permet de détecter quand un élément
     * entre ou sort du viewport de manière performante.
     */
    
    // ==========================================
    // 3. CONFIGURATION DE L'OBSERVER
    // ==========================================
    
    /**
     * Options de configuration de l'Intersection Observer
     */
    const observerOptions = {
        /**
         * threshold: 0.1
         * L'élément doit être visible à 10% pour déclencher l'animation
         * 
         * - 0 = dès que 1 pixel est visible
         * - 0.5 = quand 50% de l'élément est visible
         * - 1 = uniquement quand 100% est visible
         */
        threshold: 0.1,
        
        /**
         * rootMargin: '0px 0px -10% 0px'
         * Marge virtuelle ajoutée autour du viewport
         * 
         * Format : top right bottom left (comme CSS padding)
         * '-10%' en bas signifie que l'élément doit être à 10 % de l'écran
         * au-dessus du bas de l'écran pour être considéré comme visible
         * 
         * Cela déclenche l'animation un peu avant que l'élément
         * n'entre complètement dans l'écran, pour une meilleure UX.
         */
        rootMargin: '0px 0px -10% 0px'
    };

    /**
     * Création de l'Intersection Observer avec une fonction callback
     * 
     * Le callback est appelé chaque fois qu'un élément observé
     * entre ou sort de la zone visible.
     */
    const observer = new IntersectionObserver((entries) => {
        let i = 0;  // rang dans le lot : décalage de 60 ms, plafonné à 5 (300 ms)
        /**
         * entries est un tableau contenant tous les éléments
         * dont la visibilité a changé
         * 
         * Pour chaque élément (entry), on vérifie s'il est visible
         */
        entries.forEach((entry) => {
            /**
             * entry.isIntersecting est true quand l'élément
             * entre dans la zone visible (selon threshold et rootMargin)
             */
            if (entry.isIntersecting) {
                // Apparition unique, puis le décalage est retiré pour ne pas retarder les survols
                entry.target.style.setProperty('--reveal-index', Math.min(i++, 5));
                entry.target.classList.add('show');
                observer.unobserve(entry.target);
                entry.target.addEventListener('transitionend', () => entry.target.style.removeProperty('--reveal-index'), { once: true });
            }
        });
    }, observerOptions);

    /**
     * Observer tous les éléments à animer
     * 
     * Pour chaque élément sélectionné précédemment,
     * on demande à l'observer de le surveiller
     */
    animateElements.forEach(el => observer.observe(el));
    
}


/**
 * NOTES TECHNIQUES :
 * 
 * 1. Intersection Observer API :
 *    - API moderne pour détecter la visibilité des éléments
 *    - Très performante (pas besoin de calculer la position au scroll)
 *    - Supporte IE avec un polyfill
 *    - Alternative à l'ancien pattern : window.addEventListener('scroll')
 * 
 * 2. Performance :
 *    - L'observer fonctionne de manière asynchrone
 *    - N'impacte pas le thread principal
 *    - Beaucoup plus efficace que les calculs manuels
 * 
 * 3. Progressive Enhancement :
 *    - Sans JavaScript, les éléments restent visibles (opacity: 1)
 *    - Le site reste fonctionnel même si JS est désactivé
 *    - SEO : les robots voient tout le contenu
 * 
 * 4. Accessibilité :
 *    - Respect de prefers-reduced-motion
 *    - Transitions douces (500 ms, jeton --duration-reveal)
 *    - Pas de mouvements brusques
 * 
 * 5. Classes CSS correspondantes :
 *    .will-animate : active les transitions
 *    .animate, .animate-left, .animate-right, .animate-scale : même apparition
 *    .show : état final visible
 */
