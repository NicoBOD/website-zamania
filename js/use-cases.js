/* Cas d'usage (accueil FR/EN/AR) : vitrine à onglets à partir de 969 px ; en dessous, ou sans ce
   script, les 6 cas restent en liste empilée. Clavier : flèches haut/bas, Début, Fin. */
(() => {
    document.querySelectorAll('[data-use-cases-tabs]').forEach((root) => {
        const list = root.querySelector('.use-cases-tabs');
        const tabs = [...list.querySelectorAll('[role="tab"]')];
        const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
        if (!tabs.length || panels.includes(null)) return;
        const mq = window.matchMedia('(min-width: 969px)');
        let current = 0;
        const select = (i, focus) => {
            current = (i + tabs.length) % tabs.length;
            tabs.forEach((t, j) => {
                t.setAttribute('aria-selected', String(j === current));
                t.tabIndex = j === current ? 0 : -1;
            });
            panels.forEach((p, j) => { p.hidden = mq.matches && j !== current; });
            if (focus) tabs[current].focus();
        };
        // Rôles d'onglets seulement quand la vitrine est affichée ; sinon, simple liste.
        const apply = () => {
            root.classList.toggle('is-tabs', mq.matches);
            list.hidden = !mq.matches;
            panels.forEach((p, j) => {
                if (mq.matches) {
                    p.setAttribute('role', 'tabpanel');
                    p.setAttribute('aria-labelledby', tabs[j].id);
                    p.tabIndex = 0;
                } else {
                    p.removeAttribute('role');
                    p.removeAttribute('aria-labelledby');
                    p.removeAttribute('tabindex');
                }
            });
            select(current, false);
        };
        tabs.forEach((t, j) => t.addEventListener('click', () => select(j, false)));
        list.addEventListener('keydown', (e) => {
            const next = { ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: tabs.length - 1 }[e.key];
            if (next === undefined) return;
            e.preventDefault();
            select(next, true);
        });
        mq.addEventListener('change', apply);
        apply();
    });
})();
