/* ==========================================
   CONSENTEMENT AUX COOKIES + PIXEL META
   ==========================================
   Mode « pixel » (attribut data-pixel) : pages FR qui reçoivent les visiteurs
   Meta (/, /liens/, /remise-en-ordre/, /artisans/, /automatisation/, /contact.html).
   Mode « information » (sans data-pixel) : EN, AR et pages légales FR. Jamais de
   pixel ; « zamania-consent » n'est ni lu ni écrit ; la clé « cookieConsent »
   (celle de l'ancien bandeau) retient que le message a été vu.
   Textes en FR, EN et AR selon <html lang> (repli sur le français).

   Règles (recommandations CNIL) :
     - le pixel Meta n'est JAMAIS chargé avant un clic sur « Accepter » ;
     - « Refuser » est un bouton identique à « Accepter », sur le même écran ;
     - le choix est mémorisé 6 mois au plus, puis la question est reposée ;
     - le bouton « Gérer les cookies » du pied de page rouvre le bandeau ;
     - aucune bibliothèque externe : ce fichier fait tout.

   Ce qui est envoyé à Meta, et seulement après accord :
     - PageView : la page a été vue ;
     - Lead     : le formulaire a été envoyé AVEC SUCCÈS (événement
                  « zamania:lead-sent » émis par js/contact-form.js),
                  avec content_name = nom de la page (attribut data-page
                  de la balise <script>) ;
     - Schedule : un créneau a été réservé dans l'agenda Cal.com ouvert
                  depuis la page (événement « zamania:rdv-booked » émis
                  par js/booking.js).

   Le choix est conservé dans le stockage local du navigateur
   (clé « zamania-consent »), jamais dans un cookie.
   ========================================== */

(function () {
    'use strict';

    const PIXEL_ID = '1132824226260763';           /* « ZamanIA – site » (identifiant public) */
    const STORAGE_KEY = 'zamania-consent';
    const MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000;  /* 6 mois */
    const PRIVACY_URL = '/politique-de-confidentialite.html#cookies';

    const script = document.currentScript;
    const pageName = (script && script.dataset.page) || location.pathname;
    const mode = script && script.hasAttribute('data-pixel') ? 'pixel' : 'info';
    const lang = (document.documentElement.lang || 'fr').slice(0, 2);

    /* Textes constants (aucun texte de visiteur) : innerHTML sans risque. */
    const MORE = { fr: 'En savoir plus', en: 'Learn more', ar: 'اعرف المزيد' };
    const TEXTS = {
        pixel: { fr: { title: 'Mesurer nos publicités&nbsp;?', text: 'Avec votre accord, le pixel de Meta nous dit si nos publicités amènent des demandes. Sans accord, rien n’est chargé.', buttons: [['denied', 'Refuser'], ['granted', 'Accepter']], note: 'Choix modifiable à tout moment&nbsp;: «&nbsp;Gérer les cookies&nbsp;» en bas de page.' } },
        info: {
            fr: { title: 'Pas de cookie de suivi', text: 'Vos préférences (thème clair/sombre) restent sur votre appareil et l’audience est mesurée de façon anonyme, sans cookie.', buttons: [['ack', 'J’ai compris']], note: 'Ce message reste disponible&nbsp;: «&nbsp;Gérer les cookies&nbsp;» en bas de page.' },
            en: { title: 'No tracking cookies', text: 'Your preferences (light/dark theme) stay on your device and traffic is measured anonymously, without cookies.', buttons: [['ack', 'Got it']], note: 'This notice stays available: “Manage cookies” at the bottom of the page.' },
            ar: { title: 'لا ملفات تعريف ارتباط للتتبع', text: 'تبقى تفضيلاتك (السمة الفاتحة/الداكنة) على جهازك، ويُقاس عدد الزيارات بشكل مجهول ودون ملفات تعريف ارتباط.', buttons: [['ack', 'حسناً']], note: 'تبقى هذه الرسالة متاحة في أي وقت: «إدارة ملفات تعريف الارتباط» أسفل الصفحة.' }
        }
    };
    const T = TEXTS[mode][lang] || TEXTS[mode].fr;
    const textLang = T === TEXTS[mode][lang] ? lang : 'fr';

    let banner = null;
    let opener = null;          /* bouton qui a rouvert le bandeau (retour du focus) */
    let pixelLoaded = false;

    /* ---------- Mémoire du choix ---------- */

    function readChoice() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (!saved || (saved.choice !== 'granted' && saved.choice !== 'denied')) return null;
            if (typeof saved.at !== 'number' || Date.now() - saved.at > MAX_AGE_MS) {
                localStorage.removeItem(STORAGE_KEY);
                return null;    /* plus de 6 mois : on redemande */
            }
            return saved.choice;
        } catch (err) {
            return null;        /* stockage indisponible : on redemande à chaque page */
        }
    }

    function saveChoice(choice) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice: choice, at: Date.now() }));
        } catch (err) { /* navigation privée stricte : le choix vaut pour cette page */ }
    }

    /* ---------- Pixel Meta ---------- */

    function loadPixel() {
        if (pixelLoaded) {
            window.fbq('consent', 'grant');
            return;
        }
        pixelLoaded = true;

        /* Code officiel du pixel Meta, réécrit lisiblement. */
        const fbq = window.fbq = function () {
            if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments);
            else fbq.queue.push(arguments);
        };
        if (!window._fbq) window._fbq = fbq;
        fbq.push = fbq;
        fbq.loaded = true;
        fbq.version = '2.0';
        fbq.queue = [];

        const tag = document.createElement('script');
        tag.async = true;
        tag.src = 'https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(tag);

        /* Pas de suivi automatique des clics ni du contenu des formulaires. */
        fbq('set', 'autoConfig', false, PIXEL_ID);
        fbq('init', PIXEL_ID);
        fbq('track', 'PageView');
    }

    function clearMetaCookies() {
        const parts = location.hostname.split('.');
        const domains = ['', location.hostname];
        if (parts.length > 1) domains.push('.' + parts.slice(-2).join('.'));
        ['_fbp', '_fbc'].forEach(function (name) {
            domains.forEach(function (domain) {
                document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '');
            });
        });
    }

    function revokePixel() {
        if (pixelLoaded && window.fbq) window.fbq('consent', 'revoke');
        clearMetaCookies();
    }

    /* Le formulaire signale une demande réellement envoyée. */
    document.addEventListener('zamania:lead-sent', function () {
        if (pixelLoaded && readChoice() === 'granted' && window.fbq) {
            window.fbq('track', 'Lead', { content_name: pageName });
        }
    });

    /* Créneau réservé dans l'agenda Cal.com ouvert depuis la page (js/booking.js). */
    document.addEventListener('zamania:rdv-booked', function () {
        if (pixelLoaded && readChoice() === 'granted' && window.fbq) {
            window.fbq('track', 'Schedule', { content_name: pageName });
        }
    });

    /* ---------- Bandeau ---------- */

    function buildBanner() {
        /* Un <div role="region"> et non un <section> : les styles généraux
           des <section> du site (marges, largeur) ne doivent pas s'appliquer. */
        const el = document.createElement('div');
        el.className = 'consent';
        el.id = 'consent';
        el.setAttribute('role', 'region');
        el.setAttribute('aria-labelledby', 'consent-title');
        el.setAttribute('aria-describedby', 'consent-text');
        el.hidden = true;
        el.innerHTML =
            '<div class="consent-body">' +
                '<p class="consent-title" id="consent-title" tabindex="-1">' + T.title + '</p>' +
                '<p class="consent-text" id="consent-text">' + T.text + ' ' +
                    /* La politique de confidentialité n'existe qu'en français. */
                    '<a href="' + PRIVACY_URL + '"' + (textLang === 'fr' ? '' : ' hreflang="fr"') + '>' + MORE[textLang] + '</a>' +
                '</p>' +
            '</div>' +
            '<div class="consent-actions">' +
                T.buttons.map(function (b) {
                    return '<button type="button" class="consent-btn" data-consent="' + b[0] + '">' + b[1] + '</button>';
                }).join('') +
            '</div>' +
            '<p class="consent-note">' + T.note + '<span class="consent-current"></span></p>';

        el.addEventListener('click', function (event) {
            const button = event.target.closest('[data-consent]');
            if (button) decide(button.dataset.consent);
        });

        /* Juste après le lien d'évitement : le bandeau arrive tôt au clavier. */
        const skip = document.querySelector('.lp-skip, .skip-link');
        if (skip) skip.after(el);
        else document.body.prepend(el);
        return el;
    }

    function showBanner(fromButton) {
        if (!banner) banner = buildBanner();
        const current = mode === 'pixel' ? readChoice() : null;
        banner.querySelector('.consent-current').textContent =
            current === 'granted' ? ' Choix actuel\u00a0: accepté.' :
            current === 'denied' ? ' Choix actuel\u00a0: refusé.' : '';
        banner.classList.toggle('is-reopened', Boolean(fromButton));   /* note visible seulement à la réouverture */
        banner.hidden = false;
        requestAnimationFrame(function () { banner.classList.add('is-open'); });
        if (fromButton) {
            opener = fromButton;
            banner.querySelector('#consent-title').focus();
        }
    }

    function hideBanner() {
        if (!banner) return;
        banner.classList.remove('is-open');
        banner.hidden = true;
        if (opener && document.contains(opener)) opener.focus();
        opener = null;
    }

    function decide(choice) {
        if (mode === 'info') {      /* information seule : jamais de pixel */
            try { localStorage.setItem('cookieConsent', 'acknowledged'); } catch (err) { /* navigation privée stricte */ }
            hideBanner();
            return;
        }
        saveChoice(choice);
        if (choice === 'granted') loadPixel();
        else revokePixel();
        hideBanner();
    }

    /* Liens « Gérer les cookies » (pied de page). */
    document.querySelectorAll('[data-consent-open]').forEach(function (button) {
        button.addEventListener('click', function () { showBanner(button); });
    });

    /* ---------- Démarrage ---------- */

    if (mode === 'info') {
        let seen = false;
        try { seen = Boolean(localStorage.getItem('cookieConsent')); } catch (err) { /* stockage indisponible : on affiche */ }
        if (!seen) showBanner(null);
    } else {
        const initial = readChoice();
        if (initial === 'granted') loadPixel();
        else if (initial === null) showBanner(null);
    }
})();
