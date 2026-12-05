/* ==========================================
   FORMULAIRE DE CONTACT
   ==========================================
   Chaque demande part en parallèle vers deux destinations :
     1. Formspree (FORM_ENDPOINT) : archive des demandes + e-mail de Formspree ;
     2. n8n (AUTO_REPLY_ENDPOINT, workflow « ZamanIA – Demandes du site ») :
        réponse automatique au prospect avec le lien pour choisir son
        créneau, et alerte immédiate au propriétaire.
   La demande est considérée comme reçue dès que la PREMIÈRE des deux répond
   (l'autre continue en arrière-plan) : une panne, un serveur muet (délai de
   15 s) ou le plafond mensuel de Formspree ne perdent aucun prospect.

   Après l'envoi : bouton « Choisir mon créneau » (js/booking.js, Cal.com)
   et événement « zamania:lead-sent » (js/consent.js : pixel Meta « Lead »).

   Tant que FORM_ENDPOINT et AUTO_REPLY_ENDPOINT sont vides, le bouton
   compose un e-mail (repli mailto) : le site reste fonctionnel.
   ========================================== */

const FORM_ENDPOINT = 'https://formspree.io/f/xeewlejp';
const AUTO_REPLY_ENDPOINT = 'https://n8n.zamania.fr/webhook/zamania-demande';

(function () {
    'use strict';

    const form = document.querySelector('.contact-form');
    if (!form) return;

    const status = form.querySelector('.form-status');
    const submit = form.querySelector('button[type="submit"]');
    const lang = (document.documentElement.lang || 'fr').slice(0, 2);

    const BOOKING_LABELS = {
        fr: 'Choisir mon créneau',
        en: 'Pick my time slot',
        ar: 'اختيار موعدي'
    };

    function show(kind, message) {
        status.className = 'form-status ' + kind;
        status.textContent = message;
    }

    function mailtoFallback(fields) {
        const subject = form.dataset.mailSubject || 'Contact';
        const lines = [];
        lines.push((form.dataset.labelName || 'Nom') + ' : ' + fields.get('name'));
        if (fields.get('company')) {
            lines.push((form.dataset.labelCompany || 'Société') + ' : ' + fields.get('company'));
        }
        lines.push('');
        lines.push(fields.get('message'));
        window.location.href = 'mailto:contact@zamania.fr'
            + '?subject=' + encodeURIComponent(subject)
            + '&body=' + encodeURIComponent(lines.join('\n'));
    }

    /* Délai maximal d'un envoi : un serveur qui ne répond pas ne bloque pas le visiteur. */
    const SEND_TIMEOUT_MS = 15000;

    function timeoutSignal() {
        return (window.AbortSignal && AbortSignal.timeout) ? AbortSignal.timeout(SEND_TIMEOUT_MS) : undefined;
    }

    /* Formspree : réponse JSON, échec si le statut n'est pas 2xx. */
    function sendToFormspree(fields) {
        return fetch(FORM_ENDPOINT, {
            method: 'POST',
            body: fields,
            headers: { 'Accept': 'application/json' },
            signal: timeoutSignal()
        }).then(function (response) {
            if (!response.ok) throw new Error('Formspree HTTP ' + response.status);
        });
    }

    /* n8n : envoi « simple » (sans pré-vol CORS), même si la page se ferme. */
    function sendToAutoReply(fields) {
        const payload = new URLSearchParams();
        fields.forEach(function (value, key) {
            if (typeof value === 'string') payload.append(key, value);
        });
        payload.append('lang', lang);
        return fetch(AUTO_REPLY_ENDPOINT, {
            method: 'POST',
            body: payload,
            keepalive: true,
            signal: timeoutSignal()
        }).then(function (response) {
            if (!response.ok) throw new Error('n8n HTTP ' + response.status);
        });
    }

    /* Bouton « Choisir mon créneau », pré-rempli avec le nom et l'e-mail. */
    function showBooking(prefill) {
        if (!window.zamaniaBooking) return;
        let holder = form.querySelector('.form-booking');
        if (!holder) {
            holder = document.createElement('p');
            holder.className = 'form-booking';
            status.insertAdjacentElement('afterend', holder);
        }
        const link = document.createElement('a');
        link.className = form.dataset.bookingClass || 'btn btn-light';
        link.href = window.zamaniaBooking.url(prefill);
        link.target = '_blank';
        link.rel = 'noopener';
        link.setAttribute('data-booking', '');
        link.textContent = form.dataset.bookingLabel || BOOKING_LABELS[lang] || BOOKING_LABELS.fr;
        holder.replaceChildren(link);
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const fields = new FormData(form);
        if (fields.get('_gotcha')) return;          /* robot pris au piège */

        if (!FORM_ENDPOINT && !AUTO_REPLY_ENDPOINT) {
            mailtoFallback(fields);
            return;
        }

        const prefill = {
            name: fields.get('name'),
            email: fields.get('email'),
            entreprise: fields.get('company')
        };

        submit.disabled = true;
        show('', '…');
        try {
            const sends = [];
            if (FORM_ENDPOINT) sends.push(sendToFormspree(fields));
            if (AUTO_REPLY_ENDPOINT) sends.push(sendToAutoReply(fields));
            /* La première destination qui répond « OK » suffit pour l'interface :
               l'autre envoi continue en arrière-plan. Échec seulement si toutes
               échouent (ou dépassent le délai). */
            await Promise.any(sends);
            form.reset();
            show('success', form.dataset.success || 'OK');
            showBooking(prefill);
            /* Demande réellement reçue : js/consent.js peut compter un « Lead »
               (uniquement si le visiteur a accepté la mesure des publicités). */
            form.dispatchEvent(new CustomEvent('zamania:lead-sent', { bubbles: true }));
        } catch (err) {
            show('error', form.dataset.error || 'Erreur');
        } finally {
            submit.disabled = false;
        }
    });
})();
