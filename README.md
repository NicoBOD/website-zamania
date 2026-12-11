# WORK-21 · Maquettes M1 à M3 du CTA final (issue #38)

Trois mises en forme du bloc phrase + bouton, avec le réseau de particules en pleine largeur derrière.

**Méthode.** Les maquettes ont été faites sur la vraie page de `main` (`b302078`), surchargée à la volée par Playwright : CSS de `css/`, et un seul `<h2>` reconstruit avec les mots repris du DOM. **Aucun fichier du site n'est modifié.**

Les captures sont figées comme avec `capture.mjs` : hasard rejoué, une seule image de l'animation. Elles couvrent FR et AR, 390 et 1440 px, clair et sombre.

## Ce qui est commun aux trois maquettes (`css/commun.css`)

- **Hero en pleine largeur.** On ajoute `.hero { max-width: none; width: 100%; margin: 0 }`. Le canvas suit sans modifier `js/canvas-network.js`. Voir `pleine-largeur-hero-*-1920-*.png` et `planches/hero-1920.png`.
- **Phrase en un seul `<h2>`** de 4 lignes : `.cta-intro`, `.cta-question`, `.cta-transition`, `.cta-answer`.
  - Le texte est mot pour mot, « C'est : », « It is: » et « بل هو: » compris.
  - Aucune lettre n'est barrée.
- **Arabe :** Tajawal partout, sans italique. Interlignage 1.8 pour les petites lignes, 1.6 pour les grandes.
- **Fond du CTA en mode clair (à valider, hors §2 de la spec v2).** Il reprend le dégradé du mode sombre (`#2d3748` → `#1a2332`, sans or), dans les deux modes.
  - Le dégradé or → bleu nuit actuel ne permet aucune couleur de texte à 4,5:1 sur toute la phrase.
  - Mesuré sur `main`, il donne 2,7:1 sur « C'EST : » et 2,8:1 sur l'intro (critère 7 impossible).
  - Il est aussi contraire à la règle « Pas de lueur / pas de dégradé or à 135° » de `DESIGN.md`.

## Les variantes

| | Intro | Question | « C'est : » | Réponse |
|---|---|---|---|---|
| **M1 · Deux niveaux** | Work Sans 0,95rem, brume | Cormorant 300 grand, blanc | Work Sans 0,95rem, brume | Cormorant 300 grand, blanc (même taille que la question) |
| **M2 · Question estompée** | Work Sans 1rem, brume | Cormorant italique moyen, brume | petites capitales or `#c9a05f` | Cormorant 300 grand (*headline*), blanc |
| **M3 · Filet** | Work Sans 0,95rem, brume | Cormorant italique moyen, gris clair | Work Sans, brume, posé entre deux filets | Cormorant 300 grand (*headline*), or clair `#e8d4b0` |

Dans les trois maquettes, le bouton et son libellé ne changent pas, et il suit immédiatement le `<h2>`.

## Contrôles (`controles/*.json`)

16 cas par maquette : FR, EN, AR × 390 et 1440 px × clair et sombre, plus FR et AR à 1920 px. Pour M1, M2 et M3, **16/16** :

- **Texte :** `innerText` égal aux phrases du critère 4 (FR, EN, AR) ; 1 `<h2>`, suivi de `.cta-buttons` ; aucun `line-through` ni `<s>`.
- **Pleine largeur :** hero, CTA et leurs canvas commencent au bord gauche (`left = 0`) et font la largeur de la fenêtre (`width = clientWidth`) à 390, 1440 et 1920 px. Sur `main`, ce n'est pas le cas à 1440 et 1920 px.
- **Particules :** elles sont dessinées dans les deux canvas.
- **Rendu :** 0 erreur console, 0 réponse HTTP ≥ 400, 0 image cassée, 0 débordement horizontal, aucun texte coupé.
- **Contraste**, mesuré **pixel par pixel sur le fond réel** (dégradé + particules) sous chaque ligne de texte.

| | sur le fond seul | avec particules (98 % des pixels) | `main` en clair |
|---|---|---|---|
| M1 | ≥ 5,8:1 | ≥ 5,1:1 | — |
| M2 | ≥ 5,5:1 | ≥ 5,1:1 | — |
| M3 | ≥ 5,8:1 | ≥ 5,1:1 | — |
| actuel | — | — | 2,7:1 (« C'EST : »), 2,8:1 (intro) |

Le minimum strict tombe à ~1:1 sur les quelques pixels où un point blanc de particule passe exactement derrière une lettre claire. C'est sans effet sur la lecture.

## Point d'attention pour le Build

Au-delà de 1400 px, passer le hero en pleine largeur élargit aussi sa zone de contenu. À 1920 px, le contenu se décale de 96 px vers la gauche, et les deux boutons passent sur une seule ligne (`planches/hero-1920.png`). Pour figer la mise en page interne, il faudrait garder la largeur actuelle de `.hero-content`.

## Reproduire

`outils/run-maquettes.sh actuel m1 m2 m3` (variables `W` et `PW`), puis `outils/planches-maquettes.mjs`.
