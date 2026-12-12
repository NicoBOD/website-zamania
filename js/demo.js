/* ==========================================
   DÉMO « L'HUMAIN GARDE LA MAIN » (#approche, WORK-23)
   ==========================================
   - Sans JS : rien ne s'exécute, les 3 cas restent empilés dans leur état final.
   - Chaque [data-from][data-to] reçoit .is-on quand l'étape courante est dans
     l'intervalle ; [data-ready] reçoit .is-ready, [data-click] .is-clicked.
   - Lecture automatique 1 → 2 → 3 → 1. Un choix manuel d'onglet arrête
     l'enchaînement : le cas choisi tourne en boucle (fondu de 300 ms).
   - Lecture à l'écran (seuils 0 et 0,3), pause hors écran et onglet caché.
     La pause manuelle n'est pas relancée par le retour à l'écran.
   - Un seul minuteur actif ; la pause conserve le temps restant.
   - Mouvement réduit : onglets seuls, chaque cas dans son état final,
     ni curseur, ni lecture automatique, ni bouton pause.
   ========================================== */
(() => {
    const fig = document.querySelector('.agent-demo');
    if (!fig) return;
    const root = document.documentElement;
    const panels = [...fig.querySelectorAll('.ad-panel')];
    const tabs = [...fig.querySelectorAll('.ad-tab')];
    const nav = fig.querySelector('.ad-tabs');
    const btn = fig.querySelector('.ad-toggle');
    const cursor = fig.querySelector('.ad-cursor');
    if (!panels.length || panels.length !== tabs.length || !btn || !cursor) return;
    const rtl = root.dir === 'rtl';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const io = 'IntersectionObserver' in window;
    const durees = panels.map((p) => p.dataset.durations.split(',').map(Number));

    let cur = 0;
    let step = 1;
    let auto = true;
    let pauseManuelle = false;
    let visible = !io;
    let timer = null;
    let suite = null;           // fonction à appeler à l'échéance
    let reste = 0;              // ms restantes avant l'échéance
    let depart = 0;

    fig.classList.add('is-live');
    if (reduce) fig.classList.add('is-reduced');
    nav.hidden = false;
    if (!reduce) btn.hidden = false;

    /* Brouillon mot à mot en FR/EN ; en arabe, fondu de bloc (pas de découpage) */
    if (root.lang !== 'ar') {
        fig.querySelectorAll('.ad-type').forEach((el) => {
            let i = 0;
            [...el.childNodes].forEach((n) => {
                if (n.nodeType === 3) {
                    const frag = document.createDocumentFragment();
                    n.textContent.split(/([ \n\t]+)/).forEach((mot) => {
                        if (!mot) return;
                        if (/^[ \n\t]+$/.test(mot)) { frag.append(mot); return; }
                        const s = document.createElement('span');
                        s.className = 'ad-w';
                        s.style.setProperty('--i', i++);
                        s.textContent = mot;
                        frag.append(s);
                    });
                    n.replaceWith(frag);
                } else if (n.classList && n.classList.contains('ad-nobr')) {
                    n.classList.add('ad-w');
                    n.style.setProperty('--i', i++);
                }
            });
        });
    }

    panels.forEach((p, i) => {
        p.tabIndex = 0;
        p.setAttribute('role', 'tabpanel');
        p.setAttribute('aria-labelledby', tabs[i].id);
    });

    function appliquer(p, n) {
        p.dataset.step = String(n);
        p.querySelectorAll('[data-from], [data-to]').forEach((el) => {
            el.classList.toggle('is-on', n >= Number(el.dataset.from || 1) && n <= Number(el.dataset.to || 99));
        });
        p.querySelectorAll('[data-ready]').forEach((el) => el.classList.toggle('is-ready', n >= Number(el.dataset.ready)));
        p.querySelectorAll('[data-click]').forEach((el) => el.classList.toggle('is-clicked', !reduce && n === Number(el.dataset.click)));
    }

    function instantane(el, fn) {
        el.classList.add('is-instant');
        fn();
        void el.offsetWidth;
        el.classList.remove('is-instant');
    }

    /* Curseur : cible calculée depuis le bouton visé (juste en RTL et à 390 px) */
    function cacherCurseur() { cursor.classList.remove('is-on', 'is-press'); }

    function placerCurseur(immediat) {
        if (reduce) return;
        const cible = panels[cur].querySelector(`[data-click="${step}"]`);
        if (!cible) { cacherCurseur(); return; }
        const f = fig.getBoundingClientRect();
        const r = cible.getBoundingClientRect();
        const x = r.left - f.left + r.width * 0.55;
        const y = r.top - f.top + r.height * 0.5;
        if (immediat) {
            instantane(cursor, () => { cursor.style.transform = `translate(${x}px, ${y}px)`; });
            return;
        }
        if (!cursor.classList.contains('is-on')) {
            instantane(cursor, () => { cursor.style.transform = `translate(${x + (rtl ? -48 : 48)}px, ${y + 56}px)`; });
        }
        cursor.classList.add('is-on');
        cursor.style.transform = `translate(${x}px, ${y}px)`;
        cursor.classList.remove('is-press');
        void cursor.offsetWidth;
        cursor.classList.add('is-press');
    }

    /* Minuteur unique */
    const enLecture = () => !reduce && visible && !pauseManuelle && !document.hidden;

    function reprendre() {
        if (!suite || timer || !enLecture()) return;
        depart = performance.now();
        timer = setTimeout(() => { timer = null; const fn = suite; suite = null; fn(); }, reste);
    }

    function figer() {
        if (!timer) return;
        clearTimeout(timer);
        timer = null;
        reste = Math.max(0, reste - (performance.now() - depart));
    }

    function planifier(ms, fn) {
        clearTimeout(timer);
        timer = null;
        suite = fn;
        reste = ms;
        reprendre();
    }

    function mettreAJour() {
        if (enLecture()) reprendre(); else figer();
        fig.classList.toggle('is-paused', !enLecture());
    }

    function relancerProgression() {
        const total = reduce || !auto ? 0 : durees[cur].reduce((a, b) => a + b, 0);
        fig.style.setProperty('--ad-total', `${total}ms`);
        fig.classList.remove('is-run');
        void fig.offsetWidth;
        if (total) fig.classList.add('is-run');
    }

    function etapeSuivante() {
        const p = panels[cur];
        if (step < durees[cur].length) {
            step += 1;
            appliquer(p, step);
            placerCurseur();
            planifier(durees[cur][step - 1], etapeSuivante);
        } else if (auto) {
            choisir((cur + 1) % panels.length, false);
        } else {
            cacherCurseur();
            p.classList.add('is-fading');
            planifier(300, () => {
                step = 1;
                instantane(p, () => appliquer(p, 1));
                p.classList.remove('is-fading');
                planifier(durees[cur][0], etapeSuivante);
            });
        }
    }

    function choisir(i, manuel) {
        if (manuel) {
            auto = false;
            if (pauseManuelle) basculerPause();
        }
        cur = i;
        step = reduce ? durees[i].length : 1;
        cacherCurseur();
        instantane(panels[i], () => appliquer(panels[i], step));
        panels.forEach((p, j) => { p.hidden = j !== i; p.classList.remove('is-fading'); });
        tabs.forEach((t, j) => {
            t.setAttribute('aria-selected', String(j === i));
            t.tabIndex = j === i ? 0 : -1;
        });
        fig.dataset.scenario = String(i + 1);
        relancerProgression();
        if (!reduce) planifier(durees[i][0], etapeSuivante);
    }

    function basculerPause() {
        pauseManuelle = !pauseManuelle;
        btn.setAttribute('aria-pressed', String(pauseManuelle));
        btn.setAttribute('aria-label', pauseManuelle ? btn.dataset.labelPlay : btn.dataset.labelPause);
        mettreAJour();
    }

    tabs.forEach((t, i) => t.addEventListener('click', () => { if (i !== cur || auto) choisir(i, true); }));
    nav.addEventListener('keydown', (ev) => {
        const n = tabs.length;
        let j = null;
        if (ev.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) j = (cur + 1) % n;
        else if (ev.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) j = (cur + n - 1) % n;
        else if (ev.key === 'Home') j = 0;
        else if (ev.key === 'End') j = n - 1;
        if (j === null) return;
        ev.preventDefault();
        choisir(j, true);
        tabs[j].focus();
    });
    btn.addEventListener('click', basculerPause);
    window.addEventListener('resize', () => { if (cursor.classList.contains('is-on')) placerCurseur(true); });

    if (io) {
        new IntersectionObserver((entries) => {
            const e = entries[entries.length - 1];
            visible = e.isIntersecting && e.intersectionRatio > 0.25;
            mettreAJour();
        }, { threshold: [0, 0.3] }).observe(fig);
    }
    document.addEventListener('visibilitychange', mettreAJour);

    choisir(0, false);
    mettreAJour();
})();
