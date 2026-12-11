/* Barre d'outils des maquettes WORK-22 (ne fait pas partie du site) :
   maquette, page, langue, thème, mouvement réduit, rejouer. */
(function () {
    var html = document.documentElement;
    var barre = document.querySelector('.maq-barre');
    if (!barre) return;

    // Thème : même clé que js/theme.js du site
    function basculerTheme() {
        var clair = html.hasAttribute('data-theme');
        if (clair) { html.removeAttribute('data-theme'); localStorage.setItem('theme', 'light'); }
        else { html.setAttribute('data-theme', 'dark'); localStorage.setItem('theme', 'dark'); }
        majTheme();
    }
    function majTheme() {
        var b = barre.querySelector('[data-maq="theme"]');
        b.textContent = html.hasAttribute('data-theme') ? 'Sombre' : 'Clair';
    }
    barre.querySelector('[data-maq="theme"]').addEventListener('click', basculerTheme);
    var bouton = document.getElementById('themeToggle');
    if (bouton) bouton.addEventListener('click', basculerTheme);
    majTheme();

    // Mouvement réduit simulé : rechargement pour repartir de zéro
    var mr = barre.querySelector('[data-maq="mr"]');
    mr.setAttribute('aria-pressed', html.classList.contains('mr') ? 'true' : 'false');
    mr.addEventListener('click', function () {
        localStorage.setItem('maq-mr', html.classList.contains('mr') ? '0' : '1');
        location.reload();
    });

    // Rejouer : la page est rechargée à la même position, les blocs visibles réapparaissent
    barre.querySelector('[data-maq="rejouer"]').addEventListener('click', function () {
        location.reload();
    });
})();
