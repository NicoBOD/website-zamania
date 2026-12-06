/* ==========================================
   PAGE /liens/ — ATTRIBUTION EXACTE DU CANAL
   ==========================================
   Par défaut, les liens de /liens/ portent utm_source=social
   pour ne jamais attribuer à tort un clic Facebook ou direct
   à Instagram. Si l'URL entrante (?utm_source= ou ?src=) ou
   le référent du navigateur prouve l'origine (Instagram ou
   Facebook), ce script affine utm_source sur les liens sortants.
   ========================================== */

(function () {
    'use strict';

    let detected = '';
    try {
        const params = new URLSearchParams(window.location.search);
        const explicit = (params.get('utm_source') || params.get('src') || '').toLowerCase();
        if (explicit === 'instagram' || explicit === 'ig') detected = 'instagram';
        else if (explicit === 'facebook' || explicit === 'fb') detected = 'facebook';
    } catch (err) { /* ignore */ }

    if (!detected && document.referrer) {
        try {
            const host = new URL(document.referrer).hostname.toLowerCase();
            if (host.includes('instagram.com')) detected = 'instagram';
            else if (host.includes('facebook.com') || host.includes('fb.com')) detected = 'facebook';
        } catch (err) { /* ignore */ }
    }

    if (!detected) return;

    document.querySelectorAll('a[href*="utm_source=social"]').forEach(function (link) {
        link.href = link.href.replace('utm_source=social', 'utm_source=' + encodeURIComponent(detected));
    });
})();
