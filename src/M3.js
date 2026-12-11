/* M3 — onglets accessibles (flèches haut/bas, Début/Fin) au-dessus de 969 px ; liste empilée en dessous. */
(() => {
    document.querySelectorAll('[data-uc-tabs]').forEach((root) => {
        const list = root.querySelector('.uc-tablist');
        const tabs = [...list.querySelectorAll('.uc-tab')];
        const panels = [...root.querySelectorAll('.use-case')];
        const mq = matchMedia('(min-width: 969px)');
        let current = 0;
        const select = (i, focus) => {
            current = (i + tabs.length) % tabs.length;
            tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === current)); t.tabIndex = j === current ? 0 : -1; });
            panels.forEach((p, j) => { p.hidden = mq.matches && j !== current; });
            if (focus) tabs[current].focus();
        };
        const apply = () => {
            root.classList.toggle('is-tabs', mq.matches);
            list.hidden = !mq.matches;
            panels.forEach((p, j) => {
                if (mq.matches) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', tabs[j].id); p.tabIndex = 0; }
                else { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); p.removeAttribute('tabindex'); }
            });
            select(current, false);
        };
        tabs.forEach((t, j) => t.addEventListener('click', () => select(j, false)));
        list.addEventListener('keydown', (e) => {
            const k = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: tabs.length - 1 }[e.key];
            if (k === undefined) return;
            e.preventDefault();
            select(k, true);
        });
        mq.addEventListener('change', apply);
        apply();
    });
})();
