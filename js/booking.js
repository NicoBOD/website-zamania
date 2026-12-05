/* ==========================================
   PRISE DE RENDEZ-VOUS EN LIGNE (Cal.com)
   ==========================================
   Diagnostic flash gratuit de 30 minutes, réservé sur Cal.com.

   - Tout lien portant l'attribut data-booking ouvre l'agenda dans une
     fenêtre par-dessus la page (le visiteur reste sur zamania.fr).
   - Le script de Cal.com n'est chargé qu'au premier clic : rien n'est
     envoyé à Cal.com tant que le visiteur ne demande pas l'agenda.
   - Si Cal.com ne répond pas, le lien s'ouvre normalement (page cal.com).
   - Réservation confirmée : événement « zamania:rdv-booked », que
     js/consent.js compte comme « Schedule » pour le pixel Meta
     (uniquement si le visiteur a accepté la mesure des publicités).

   js/contact-form.js utilise window.zamaniaBooking.url() pour construire
   le bouton « Choisir mon créneau » affiché après l'envoi du formulaire.
   ========================================== */

(function () {
    'use strict';

    const CAL_LINK = 'zamania/diagnostic-flash';     /* <compte>/<type de rendez-vous> */
    const BOOKING_URL = 'https://cal.com/' + CAL_LINK;
    const EMBED_SRC = 'https://app.cal.com/embed/embed.js';
    const NS = 'diagnostic';
    const PREFILL_KEYS = ['name', 'email', 'entreprise'];

    let state = 'idle';             /* idle | loading | ready | failed */
    let waiting = [];

    /* Lien de réservation, avec nom / e-mail / entreprise déjà remplis. */
    function url(prefill) {
        const params = new URLSearchParams();
        PREFILL_KEYS.forEach(function (key) {
            const value = prefill && prefill[key] ? String(prefill[key]).trim() : '';
            if (value) params.set(key, value);
        });
        const query = params.toString();
        return BOOKING_URL + (query ? '?' + query : '');
    }

    function finish(ok) {
        state = ok ? 'ready' : 'failed';
        const callbacks = waiting;
        waiting = [];
        callbacks.forEach(function (cb) { cb(ok); });
    }

    function loadCal(cb) {
        if (state === 'ready' || state === 'failed') { cb(state === 'ready'); return; }
        waiting.push(cb);
        if (state === 'loading') return;
        state = 'loading';

        /* File d'attente officielle de Cal.com, réécrite lisiblement :
           les ordres sont mémorisés puis exécutés dès que embed.js arrive. */
        const Cal = window.Cal = window.Cal || function () {
            const args = arguments;
            if (args[0] === 'init' && typeof args[1] === 'string') {
                const ns = args[1];
                if (!Cal.ns[ns]) {
                    const api = function () { api.q.push(arguments); };
                    api.q = [];
                    Cal.ns[ns] = api;
                }
                Cal.ns[ns].q.push(args);
                Cal.q.push(['initNamespace', ns]);
                return;
            }
            Cal.q.push(args);
        };
        Cal.ns = Cal.ns || {};
        Cal.q = Cal.q || [];
        Cal.loaded = true;

        Cal('init', NS, { origin: 'https://app.cal.com' });
        Cal.ns[NS]('ui', { layout: 'month_view' });
        Cal.ns[NS]('on', {
            action: 'bookingSuccessfulV2',
            callback: function () {
                document.dispatchEvent(new CustomEvent('zamania:rdv-booked'));
            }
        });

        const tag = document.createElement('script');
        tag.src = EMBED_SRC;
        tag.async = true;
        const timer = setTimeout(function () { finish(false); }, 8000);
        tag.onload = function () { clearTimeout(timer); finish(true); };
        tag.onerror = function () { clearTimeout(timer); finish(false); };
        document.head.appendChild(tag);
    }

    function open(link) {
        const prefill = {};
        try {
            new URL(link.href).searchParams.forEach(function (value, key) {
                if (PREFILL_KEYS.indexOf(key) !== -1) prefill[key] = value;
            });
        } catch (err) { /* lien relatif ou invalide : pas de pré-remplissage */ }

        link.setAttribute('aria-busy', 'true');
        loadCal(function (ok) {
            link.removeAttribute('aria-busy');
            if (!ok) {
                window.location.href = link.href;     /* repli : la page Cal.com */
                return;
            }
            const config = { layout: 'month_view' };
            PREFILL_KEYS.forEach(function (key) {
                if (prefill[key]) config[key] = prefill[key];
            });
            window.Cal.ns[NS]('modal', { calLink: CAL_LINK, config: config });
        });
    }

    document.addEventListener('click', function (event) {
        const link = event.target.closest('a[data-booking]');
        if (!link || state === 'failed') return;      /* échec déjà connu : lien normal */
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.button === 1) return;
        event.preventDefault();
        open(link);
    });

    window.zamaniaBooking = { url: url, BOOKING_URL: BOOKING_URL };
})();
