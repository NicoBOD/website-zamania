/* M2 — boutons Précédent / Suivant et indicateur « 1 / 6 ». Pas de défilement automatique. */
(() => {
    document.querySelectorAll('[data-uc-carousel]').forEach((root) => {
        const track = root.querySelector('.use-cases-grid');
        const items = [...track.children];
        const prev = root.querySelector('[data-uc-prev]');
        const next = root.querySelector('[data-uc-next]');
        const status = root.querySelector('[data-uc-status]');
        const of = status.dataset.ucOf || '/';
        const n = items.length;
        let current = 0;
        if (n < 2) return;
        const rtl = getComputedStyle(track).direction === 'rtl';
        const reduce = matchMedia('(prefers-reduced-motion: reduce)');
        const step = () => Math.abs(items[1].offsetLeft - items[0].offsetLeft) || track.clientWidth;
        const perView = () => Math.max(1, Math.round((track.clientWidth + 1) / step()));
        const first = () => Math.min(n, Math.round(Math.abs(track.scrollLeft) / step()) + 1);
        const update = () => {
            const a = first();
            const b = Math.min(n, a + perView() - 1);
            status.textContent = `${a === b ? a : `${a}–${b}`} ${of} ${n}`;
            current = a - 1;
            prev.setAttribute('aria-disabled', String(a === 1));
            next.setAttribute('aria-disabled', String(b === n));
        };
        const go = (dir, btn) => {
            if (btn.getAttribute('aria-disabled') === 'true') return;
            track.scrollBy({ left: dir * step() * (rtl ? -1 : 1), behavior: reduce.matches ? 'auto' : 'smooth' });
        };
        prev.addEventListener('click', () => go(-1, prev));
        next.addEventListener('click', () => go(1, next));
        let raf = 0;
        const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
        track.addEventListener('scroll', onScroll, { passive: true });
        // Redimensionnement (rotation, barre d'adresse) : on garde le cas affiché.
        addEventListener('resize', () => {
            const i = current;
            track.scrollTo({ left: i * step() * (rtl ? -1 : 1), behavior: 'auto' });
            onScroll();
        });
        root.querySelector('.uc-controls').hidden = false;
        update();
    });
})();
