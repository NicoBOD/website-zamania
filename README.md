# Maquettes de mouvement M1 / M2 / M3 : WORK-22

Les maquettes sont des pages HTML statiques animées. **Aucun fichier du site n'est modifié.**

Chaque maquette reprend les vraies sections Services, Approche et Avantages de l'accueil, puis le blog (3 cartes) et le début de l'article de chaque carte. Elles existent en FR et en AR (RTL), en clair et en sombre.

Une barre d'outils en bas de page permet de :
- changer de maquette, de page, de langue et de thème ;
- activer le **mouvement réduit** ;
- **rejouer** les apparitions (la page se recharge à la même position).

Ouvrir `index.html` (sommaire), puis faire défiler, survoler les cartes, et cliquer une carte du blog.

## Base

Le CSS et le JS du site (`site/`) viennent de `origin/main` e9db5e4, plus le commit de la PR #63 (socle motion). Deux ajustements ont été faits pour cette base, sans rien pousser :
- la transition de `.use-case` passe aux jetons ;
- `.benefit-item` et `.benefit-icon`, rétablis par #66, passent en propriétés listées.

Il ne reste aucun `transition: all`. Textes, images, couleurs et mise en page sont ceux du site : seul le mouvement change.

## Les trois propositions

Les trois respectent ces règles :
- transform et opacity uniquement ;
- courbe `cubic-bezier(0.16, 1, 0.3, 1)` ;
- aucune animation de plus de 600 ms ;
- cascade plafonnée à 300 ms ;
- une seule apparition par élément ;
- rien n'est masqué sans JS ou en mouvement réduit ;
- mouvement vertical uniquement, donc identique en RTL.

| | M1 · Sobre (PR #63) | M2 · Chorégraphie | M3 · Profondeur |
|---|---|---|---|
| **Apparition** | Bloc entier : 16 px, 500 ms. Cascade de 60 ms. | L'en-tête d'abord (étiquette, titre, sous-titre à 0 / 60 / 120 ms, chacun en entier), puis les cartes une à une : 24 px, 600 ms. L'illustration fait une mise au point (1,06 → 1). | Comme M2, mais 32 px. Dans chaque carte, l'image, le titre puis le texte arrivent à 60 ms d'intervalle (+12 px). Mise au point 1,08 → 1. |
| **Survol** | Inchangé : les cartes animées ne se soulèvent pas, car la règle d'apparition prime. Bordure or et titre seulement. | Cartes +4 px avec une ombre courte. Illustration +3 %. Icône Avantages +2 px, sans rotation ni halo. Bouton Contact +2 px, sans halo. Le soulignement des liens se trace. 200 ms. | Cartes +6 px, illustration +5 %. Le reste comme M2. |
| **Entre les pages** | Fondu de 200 ms ; image de la carte → image de l'article en 400 ms. | En-tête persistant. Sortie en fondu (150 ms), entrée qui monte de 12 px (300 ms). Image de la carte → article en 450 ms. | En-tête persistant. La page quittée remonte de 16 px (200 ms). Image de la carte → article en 500 ms, puis la date et le titre montent (400 ms, 150 ms après). |
| **Moteur** | `js/animations.js` de la PR #63 | `commun/apparition.js` + `commun/apparition.css` + `M2/motion.css` | idem + `M3/motion.css` |

**Pour le Build si M2 ou M3 est choisie :**
- mettre à jour les jetons (distance, durée) dans `css/tokens.css` et `DESIGN.md` § Motion ;
- reprendre la mécanique `m-attente` / `m-vu` / `m-anim`. La classe d'animation est retirée à la fin, ce qui laisse le survol reprendre ses propres durées et corrige la priorité notée dans la PR #63 ;
- ajouter `view-transition-name` à l'en-tête (et à `.post-header` pour M3).

Pour le retrait de fin d'animation, la maquette utilise un minuteur. Le site utilisera plutôt `transitionend` du dernier élément, pour respecter le critère « pas de `setTimeout` ».

## Aperçus (`apercus/`)

- `apparition-Mx-1440.png` et `apparition-Mx-390.png` : section Services ralentie ×10, images à 0, 150, 300, 450, 700 et 1 100 ms, plus le survol de la 1re carte. En FR et AR, en clair et en sombre.
- `transition-Mx.png` (1440) et `transition-Mx-390.png` : carte du blog → article. Les animations sont figées à 100, 200, 300, 450 et 700 ms.
- `video-Mx-1440-fr-sombre.webm` : parcours en temps réel (défilement de l'accueil, survol, blog, clic sur une carte).
- `controles.json` : 120 chargements (3 maquettes × accueil, blog et 3 articles × FR/AR × 390/1440 × clair/sombre). Résultat : 0 erreur console, 0 réponse 4xx, 0 image cassée, 0 débordement, tout est révélé après défilement. En mouvement réduit, rien n'est masqué et les jetons sont à 0. Sans JS, tout reste visible.

## Outils (`outils/`)

- `build.py` génère les pages depuis la base.
- `controle.mjs` fait les contrôles navigateur.
- `apercus.mjs` produit les planches et les vidéos.
