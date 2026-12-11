# Maquettes M1 / M2 / M3 : WORK-19 (spec v3, §5.3)

Ces maquettes portent sur la mise en page de la section « Cas d'usage » (`#cas-usage`). **Aucun fichier du site n'est modifié.**

## Méthode

`maquettes.mjs` sert `origin/main` (`b302078`) sur `127.0.0.1`, sur un port libre et éphémère, puis charge les vraies pages `/` et `/ar/`. Dans chaque carte, il injecte :
- le `<picture>` AVIF/WebP de l'illustration (§5.1) ;
- l'`<ol class="use-case-flow">` du §5.2, avec les textes de la spec tels quels ;
- `src/commun.css`, `src/Mx.css` et `src/Mx.js`.

Il capture ensuite `#cas-usage` à 390 et 1440 px, en clair et en sombre (l'en-tête fixe est masqué pour le recadrage). Le serveur est arrêté à la fin.

Le pictogramme et le petit robot doré (`images/use-case-N.webp`) de chaque carte restent tels quels, centrés en haut, dans les trois maquettes.

**Illustrations :** ce sont les **vraies** illustrations livrées sur `pr-assets/illustrations/WORK-19` (commits `6769a5c` A et `61d1655` B), pas les images provisoires de WORK-17. Les deux illustrateurs avaient déjà livré au moment des captures.
- Les maquettes utilisent la version **fond papier** des 6 cas, pour que le jeu soit homogène.
- Les variantes sur fond bleu nuit n'existent que pour Prospection et Veille (`prospection-nuit`, `veille-nuit`). Le fond reste à choisir (spec §7).

## Ce qui est commun aux trois maquettes (`src/commun.css`)

- **Flux d'étapes** : le style de la PR #65.
  - Points et trait or fin, uniquement en propriétés logiques : en arabe, ils passent à droite sans règle dans `rtl.css`.
  - Le résultat est en or clair, en graisse 500. Le texte fait 16 px.
- **Illustration** : en 3:2, arrondie à 12 px, entre le titre et le flux.
- **Nettoyage de `.use-case`** (§2) :
  - plus de verre dépoli, de `transition: all`, de saut ni d'ombre au survol ;
  - plus de rotation du pictogramme au survol ;
  - `h4` est corrigé en `h3` dans le bloc « mouvement réduit ».

## M1 : grille enrichie (`M1.css`, `M1.js`)

- La grille existante donne 3 × 2 à 1440 px et 1 colonne à 390 px. Aucune règle de grille n'est ajoutée.
- **Apparition** : quand une carte entre à l'écran, ses 5 étapes arrivent l'une après l'autre (opacity + 12 px, 500 ms, `cubic-bezier(0.16, 1, 0.3, 1)`, 60 ms de décalage, une seule fois). Voir `animation-M1-fr-390.png` (images à 0, 150, 300, 450 et 800 ms).
- La classe `.uc-reveal` n'est posée que par le JS. Sans JS, ou en mouvement réduit, tout est visible tout de suite.
- **Hauteur de la section** : 4 237 px à 390 px (FR) et 1 786 px à 1440 px. Tout est lisible sans aucune interaction, mais la section est longue sur mobile.

## M2 : carrousel natif (`M2.css`, `M2.js`)

- **La bande** : défilement horizontal `scroll-snap`, au doigt, à la molette ou au clavier (la bande peut recevoir le focus).
  - Nombre de cartes visibles : 1 et l'amorce de la suivante à 390 px, 2 de 641 à 968 px, 3 à 1440 px.
  - Pas de défilement automatique.
- **Les commandes** : boutons « Cas précédent » et « Cas suivant » de 48 × 48 px, avec `aria-label` traduits et un chevron Phosphor `caret-right` retourné selon le sens.
  - Indicateur `aria-live` : « 1 / 6 », ou « 1–3 / 6 » quand 3 cartes sont visibles. En arabe : « 1 من 6 ».
  - En fin de bande, le bouton passe en `aria-disabled` (il garde le focus).
- **En RTL** (`dir="rtl"` natif) : la bande part de la droite, et « Suivant » fait défiler vers la gauche avec son chevron tourné vers la gauche.
- **Sans JS** : la bande reste défilable et les boutons sont masqués (attribut `hidden`).
- **Redimensionnement** (rotation, barre d'adresse) : le cas affiché est conservé. J'ai corrigé ce défaut pendant la vérification : la bande perdait sa position.
- **Hauteur de la section** : 1 093 px à 390 px et 1 206 px à 1440 px. C'est la plus compacte sur mobile, mais 3 cas sur 6 sont cachés au départ.

## M3 : vitrine à onglets (`M3.css`, `M3.js`)

- **À partir de 969 px** :
  - les 6 cas sont listés d'un côté (pictogramme et titre), à gauche en FR et à droite en AR ;
  - l'autre côté montre un panneau avec le pictogramme et le robot centrés, le titre, puis l'illustration et le flux côte à côte ;
  - ce sont de vrais onglets ARIA : flèches haut et bas, touches Début et Fin, focus visible.
- **Sous 969 px, ou sans JS** : liste empilée des 6 cartes, comme M1, sans animation. Le contenu des 6 cas est toujours dans le HTML.
- **Hauteur de la section** : 945 px à 1440 px (la plus compacte sur ordinateur) et 4 237 px à 390 px (identique à M1).

## Points à trancher au Build (selon le choix)

- **M2 : chevron.** Le sprite `images/icons.svg` n'a pas de chevron. Deux options :
  - insérer le SVG Phosphor `caret-right` dans `#cas-usage` des 3 pages, ce qui reste dans les fichiers du §5.4 ;
  - l'ajouter au sprite, ce qui sort du §5.4 et demande l'accord du Lead.
- **Transitions de couleur.** Les boutons de M2 et les onglets de M3 changent de bordure, de fond ou de couleur au survol (`background-color`, `border-color`, `color`, 200 ms), comme les cartes actuelles. DESIGN.md réserve le mouvement à `transform` et `opacity` : à confirmer, ou à passer sans transition.
- **Budget estimé hors images** : environ 120 lignes HTML et 90 lignes CSS pour M1, avec 15 lignes de JS ; M2 ajoute 60 lignes de CSS et 50 de JS ; M3 ajoute 70 lignes de CSS et 45 de JS. Tout reste sous 400 lignes.

## Vérification (`verif.txt`)

**250 contrôles, 0 échec.**

- **Toutes les combinaisons** : 3 maquettes × FR/AR × 390/1440 px × clair/sombre, soit 24 captures. Pour chacune :
  - 0 erreur console, 0 réponse ≥ 400, 0 image cassée, 0 débordement horizontal ;
  - 6 robots, 6 pictogrammes, 6 illustrations, aucune flèche ;
  - l'AVIF est chargé, et jamais la variante 1200 à 390 px ;
  - les points du flux sont à droite du texte en AR ;
  - le texte fait au moins 16 px.
- **Mouvement réduit** : aucune animation dans la section, toutes les étapes sont visibles.
- **Sans JS** : les 6 cartes sont présentes et les étapes visibles. Pour M2, la bande reste défilable et les boutons sont masqués. Pour M3, la liste est empilée.
- **M2** :
  - au clavier, Tab mène à « Suivant » avec un focus visible, puis 2 × Entrée affiche « 3 / 6 » ;
  - le défilement va vers la gauche en AR ;
  - en fin de bande, « Suivant » est désactivé ;
  - l'indicateur arabe se lit de droite à gauche.
- **M3** : en AR, la liste est à droite. Les flèches et les touches Début et Fin font changer d'onglet, et un seul panneau est affiché à la fois.

`impeccable detect` v4.13.2 sur `src/*.css` et `src/*.js` : **aucun constat** (`impeccable-maquettes.txt`).

## Fichiers

- `synthese-1440.png`, `synthese-390.png` : planches de synthèse jointes au ticket.
- `planche-<langue>-<largeur>-<thème>.png` : M1, M2 et M3 côte à côte.
- `M1-…png`, `M2-…png`, `M3-…png` : captures de la section.
- `M2-*-apres-2-clics.png` : la bande après 2 clics sur « Suivant ».
- `M3-*-1440-dark-onglet-5.png` : l'onglet « Support » ouvert.
- `animation-M1-fr-390.png` et `anim-*.png` : les étapes de l'apparition M1.
- `maquettes.mjs`, `src/` : de quoi régénérer les captures. Commande : `node maquettes.mjs <copie de origin/main> <sortie>` ; les images vont dans `img/`, depuis `pr-assets/illustrations/WORK-19`.
