/* ==========================================
   DÉMO « UNE DEMANDE, DE BOUT EN BOUT » (#approche, WORK-23)
   ==========================================
   - Par défaut (sans JS, sans IntersectionObserver, mouvement réduit) :
     état final complet, bouton pause masqué. Rien n'est annoncé en boucle.
   - Sinon : .is-playing sur la figure, data-step avance 1 → 5 puis revient à 1.
     2,5 s par état, 4 s sur l'état final : boucle de 14 s.
   - Lecture quand la démo est à l'écran (seuil 0,3), pause hors écran et
     onglet caché. Une pause manuelle n'est pas relancée par le retour à l'écran.
   - Un seul minuteur actif à la fois.
   ========================================== */
(() => {
    const fig = document.querySelector('.agent-demo');
    if (!fig) return;
    const btn = fig.querySelector('.agent-demo__toggle');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window) || !btn) return;

    const DUREES = [0, 2500, 2500, 2500, 2500, 4000];  // ms par état (index = data-step)
    let step = 1;
    let timer = null;
    let visible = false;
    let manuel = false;

    const afficher = () => { fig.dataset.step = String(step); };
    const arreter = () => { clearTimeout(timer); timer = null; };
    const planifier = () => { arreter(); timer = setTimeout(avancer, DUREES[step]); };
    function avancer() {
        timer = null;
        step = step >= 5 ? 1 : step + 1;
        afficher();
        planifier();
    }
    const mettreAJour = () => {
        if (visible && !manuel && !document.hidden) {
            if (!timer) planifier();
        } else {
            arreter();
        }
    };

    fig.classList.add('is-playing');
    afficher();
    btn.hidden = false;

    btn.addEventListener('click', () => {
        manuel = !manuel;
        btn.setAttribute('aria-pressed', String(manuel));
        btn.setAttribute('aria-label', manuel ? btn.dataset.labelPlay : btn.dataset.labelPause);
        mettreAJour();
    });

    // Seuils 0 et 0,3 : un rappel à chaque franchissement ; joue au-delà de 30 % visible.
    new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1];
        visible = e.isIntersecting && e.intersectionRatio > 0.25;
        mettreAJour();
    }, { threshold: [0, 0.3] }).observe(fig);

    document.addEventListener('visibilitychange', mettreAJour);
})();
