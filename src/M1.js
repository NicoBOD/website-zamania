/* M1 — apparition des étapes quand la carte entre à l'écran (une seule fois). */
(() => {
    const root = document.querySelector('[data-uc-reveal]');
    if (!root || !('IntersectionObserver' in window)) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
            if (!e.isIntersecting) return;
            e.target.querySelector('.use-case-flow')?.classList.add('is-visible');
            io.unobserve(e.target);
        });
    }, { threshold: 0.25 });
    root.classList.add('uc-reveal');
    root.querySelectorAll('.use-case').forEach((c) => io.observe(c));
})();
