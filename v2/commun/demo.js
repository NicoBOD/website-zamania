/* ==========================================
   DÉMO « L'HUMAIN GARDE LA MAIN » · séquenceur commun v2 (proposé : js/demo.js)
   ==========================================
   - Sans JS : rien ne s'exécute, les 3 cas restent empilés dans leur état final.
   - Chaque élément [data-from][data-to] reçoit .is-on quand l'étape courante
     est dans l'intervalle ; [data-ready] reçoit .is-ready, [data-click] .is-clicked.
   - Lecture automatique 1 → 2 → 3 → 1. Un choix manuel (onglet, flèche du
     carrousel) arrête l'enchaînement : le cas choisi tourne en boucle.
   - Lecture à l'écran (seuils 0 et 0,3), pause hors écran et onglet caché.
     La pause manuelle n'est pas relancée par le retour à l'écran.
   - Un seul minuteur actif à la fois ; la pause conserve le temps restant.
   - Mouvement réduit : navigation seule, chaque cas dans son état final,
     ni curseur, ni lecture automatique, ni bouton pause.
   ========================================== */
(() => {
    const fig = document.querySelector('.agent-demo');
    if (!fig) return;
    const root = document.documentElement;
    const panels = [...fig.querySelectorAll('.ad-panel')];
    const holder = fig.querySelector('.ad-panels');
    const nav = fig.querySelector('.ad-nav');
    const tabs = [...fig.querySelectorAll('.ad-tab')];
    const btn = fig.querySelector('.ad-toggle');
    const cursor = fig.querySelector('.ad-cursor');
    const rtl = root.dir === 'rtl';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.mqReduit === '1';
    const io = 'IntersectionObserver' in window;
    const durees = panels.map((p) => p.dataset.durations.split(',').map(Number));
    const dernier = (i) => durees[i].length;

    let cur = 0;
    let step = 1;
    let auto = true;
    let pauseManuelle = false;
    let visible = !io;
    let timer = null;
    let suite = null;           // fonction à appeler à l'échéance
    let reste = 0;              // ms restantes avant l'échéance
    let depart = 0;
    let fige = false;           // maquette : état figé pour les captures

    fig.classList.add('is-live');
    if (reduce) fig.classList.add('is-reduced');
    nav.hidden = false;
    if (!reduce && btn) btn.hidden = false;

    /* Brouillon mot à mot (pas en arabe : fondu de bloc) */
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

    /* Rôles ARIA posés par le JS (sans JS, simples sections titrées) */
    panels.forEach((p, i) => {
        p.tabIndex = 0;
        if (tabs.length) {
            p.setAttribute('role', 'tabpanel');
            p.setAttribute('aria-labelledby', tabs[i].id);
        } else {
            const d = holder.dataset;
            p.setAttribute('role', 'group');
            p.setAttribute('aria-roledescription', d.labelSlide);
            p.setAttribute('aria-label', `${i + 1} ${d.labelOf} ${panels.length} · ${p.querySelector('.ad-case').textContent}`);
        }
    });
    if (!tabs.length) {
        holder.setAttribute('role', 'region');
        holder.setAttribute('aria-roledescription', holder.dataset.labelRole);
        holder.setAttribute('aria-label', holder.dataset.label);
    }

    function appliquer(p, n) {
        p.dataset.step = String(n);
        p.querySelectorAll('[data-from], [data-to]').forEach((el) => {
            const f = Number(el.dataset.from || 1);
            const t = Number(el.dataset.to || 99);
            el.classList.toggle('is-on', n >= f && n <= t);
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

    /* ---------- Curseur ---------- */
    function cacherCurseur() { cursor.classList.remove('is-on', 'is-press'); }

    function placerCurseur(immediat) {
        if (reduce) return;
        const cible = panels[cur].querySelector(`[data-click="${step}"]`);
        if (!cible) { cacherCurseur(); return; }
        const f = fig.getBoundingClientRect();
        const r = cible.getBoundingClientRect();
        const x = r.left - f.left + r.width * 0.55;
        const y = r.top - f.top + r.height * 0.5;
        if (immediat) {         // redimensionnement : saut direct sur la cible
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

    /* ---------- Minuteur unique ---------- */
    const enLecture = () => !reduce && !fige && visible && !pauseManuelle && !document.hidden;

    function planifier(ms, fn) {
        clearTimeout(timer);
        timer = null;
        suite = fn;
        reste = ms;
        reprendre();
    }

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

    function mettreAJour() {
        if (enLecture()) reprendre(); else figer();
        fig.classList.toggle('is-paused', !enLecture());
    }

    /* ---------- Déroulé ---------- */
    function etapeSuivante() {
        if (step < dernier(cur)) {
            step += 1;
            appliquer(panels[cur], step);
            placerCurseur();
            planifier(durees[cur][step - 1], etapeSuivante);
        } else if (auto) {
            choisir((cur + 1) % panels.length, false);
        } else {
            // Boucle du cas choisi : fondu de 300 ms, retour à l'étape 1
            cacherCurseur();
            panels[cur].classList.add('is-fading');
            planifier(300, () => {
                step = 1;
                instantane(panels[cur], () => appliquer(panels[cur], 1));
                panels[cur].classList.remove('is-fading');
                relancerProgression();
                planifier(durees[cur][0], etapeSuivante);
            });
        }
    }

    function relancerProgression() {
        const total = reduce || !auto ? 0 : durees[cur].reduce((a, b) => a + b, 0);
        fig.style.setProperty('--ad-total', `${total}ms`);
        fig.classList.remove('is-run');
        void fig.offsetWidth;
        if (total) fig.classList.add('is-run');
    }

    function majNavigation() {
        tabs.forEach((t, i) => {
            t.setAttribute('aria-selected', String(i === cur));
            t.tabIndex = i === cur ? 0 : -1;
        });
        const compteur = fig.querySelector('.ad-count-cur');
        if (compteur) compteur.textContent = String(cur + 1);
        fig.querySelectorAll('.ad-dot').forEach((d, i) => d.classList.toggle('is-cur', i === cur));
        fig.dataset.scenario = String(cur + 1);
    }

    function choisir(i, manuel) {
        if (manuel) {
            auto = false;
            fig.classList.add('is-manual');
            if (pauseManuelle) basculerPause();
        }
        cur = i;
        step = reduce ? dernier(i) : 1;
        cacherCurseur();
        instantane(panels[i], () => appliquer(panels[i], step));
        panels.forEach((p, j) => { p.hidden = j !== i; p.classList.remove('is-fading'); });
        majNavigation();
        relancerProgression();
        if (reduce) return;
        planifier(durees[i][0], etapeSuivante);
    }

    function basculerPause() {
        pauseManuelle = !pauseManuelle;
        btn.setAttribute('aria-pressed', String(pauseManuelle));
        btn.setAttribute('aria-label', pauseManuelle ? btn.dataset.labelPlay : btn.dataset.labelPause);
        mettreAJour();
    }

    /* ---------- Navigation ---------- */
    tabs.forEach((t, i) => t.addEventListener('click', () => { if (i !== cur || auto) choisir(i, true); }));
    if (tabs.length) {
        nav.addEventListener('keydown', (ev) => {
            const n = tabs.length;
            const avant = rtl ? 'ArrowLeft' : 'ArrowRight';
            const arriere = rtl ? 'ArrowRight' : 'ArrowLeft';
            let j = null;
            if (ev.key === avant || ev.key === 'ArrowDown') j = (cur + 1) % n;
            else if (ev.key === arriere || ev.key === 'ArrowUp') j = (cur + n - 1) % n;
            else if (ev.key === 'Home') j = 0;
            else if (ev.key === 'End') j = n - 1;
            if (j === null) return;
            ev.preventDefault();
            choisir(j, true);
            tabs[j].focus();
        });
    }
    const prec = fig.querySelector('.ad-prev');
    const suiv = fig.querySelector('.ad-next');
    if (prec) prec.addEventListener('click', () => choisir((cur + panels.length - 1) % panels.length, true));
    if (suiv) suiv.addEventListener('click', () => choisir((cur + 1) % panels.length, true));
    if (btn) btn.addEventListener('click', basculerPause);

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

    // Maquette uniquement (retiré au Build) : agentDemo.aller(cas, étape) fige la démo sur un état.
    window.agentDemo = {
        aller(i, n) {
            fige = true;
            choisir(i - 1, false);
            figer();
            suite = null;
            step = n;
            if (n > 1) instantane(panels[cur], () => appliquer(panels[cur], n - 1));
            appliquer(panels[cur], n);
            placerCurseur();
            fig.classList.remove('is-run');
        },
    };
})();
