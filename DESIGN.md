---
name: ZamanIA
description: Agents IA sur mesure pour TPE et PME. Or sur bleu nuit, serif éditoriale, le travail réel plutôt que les symboles de l'IA.
colors:
  night-blue: "#1a2332"
  ink: "#0f1419"
  gold: "#c9a05f"
  gold-light: "#e8d4b0"
  gold-soft: "#d4b589"
  gold-ink: "#87611f"
  slate: "#5a6c7d"
  mist: "#a8b3c1"
  paper: "#fafbfc"
  white: "#ffffff"
  band-light: "#f1f4f7"
  card-dark: "#1a1f2e"
  band-dark: "#151b26"
  line-light: "#e1e8ed"
  line-dark: "#2d3748"
  text-dark-mode: "#e4e6eb"
  risk-high: "#b3412f"
  risk-mid: "#8a6420"
typography:
  display:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(2.6rem, 6vw, 4.4rem)"
    fontWeight: 300
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(2.1rem, 4.4vw, 3.2rem)"
    fontWeight: 300
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Cormorant Garamond, Georgia, serif"
    fontSize: "clamp(1.45rem, 2.4vw, 1.8rem)"
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: "Work Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(1.05rem, 1.8vw, 1.15rem)"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Work Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.85rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.04em"
  body-arabic:
    fontFamily: "Tajawal, Work Sans, sans-serif"
    fontSize: "clamp(1.05rem, 1.8vw, 1.15rem)"
    fontWeight: 400
    lineHeight: 1.8
rounded:
  sm: "4px"
  md: "12px"
  lg: "14px"
  pill: "999px"
spacing:
  xs: "0.5rem"
  sm: "1rem"
  md: "1.5rem"
  lg: "clamp(1.5rem, 4vw, 2.5rem)"
  xl: "clamp(2rem, 5vw, 4rem)"
  2xl: "clamp(3rem, 7vw, 6rem)"
  section: "clamp(4rem, 9vw, 7rem)"
  gutter: "clamp(1.25rem, 5vw, 3rem)"
  wrap: "1120px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.night-blue}"
    rounded: "{rounded.sm}"
    padding: "0.95rem 1.75rem"
    height: "52px"
    typography: "{typography.body}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.night-blue}"
    rounded: "{rounded.sm}"
    padding: "0.95rem 1.75rem"
    height: "52px"
  card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.night-blue}"
    rounded: "{rounded.lg}"
    padding: "clamp(1.25rem, 3vw, 1.75rem)"
  card-dark:
    backgroundColor: "{colors.card-dark}"
    textColor: "{colors.text-dark-mode}"
    rounded: "{rounded.lg}"
    padding: "clamp(1.25rem, 3vw, 1.75rem)"
  tag:
    backgroundColor: "{colors.band-light}"
    textColor: "{colors.gold-ink}"
    rounded: "{rounded.pill}"
    padding: "0.2rem 0.6rem"
    typography: "{typography.label}"
---

# DESIGN.md — ZamanIA

> Charte visuelle de zamania.fr, extraite du code (référence : la page `/automatisation/`, `css/landing.css`) et corrigée à la main. Les jetons ci-dessus sont normatifs ; ils existent aussi en variables CSS dans `css/tokens.css`. Le contexte produit est dans [`PRODUCT.md`](PRODUCT.md).

## Overview

**Étoile du Nord : « L'atelier de l'horloger ».** Une maison sérieuse, précise et calme, qui rend du temps. Le sablier de la mascotte donne le thème : le temps, la précision, l'or sur la nuit. On montre des pièces de travail réelles (une demande, une réponse préparée, une validation) comme on poserait des pièces d'horlogerie sur un établi, pas des symboles de « l'IA ».

Ambiance : éditoriale, sobre, chaleureuse. Beaucoup de vide, alignement à gauche, une serif fine pour les titres, une sans-serif lisible pour le texte. Un seul accent (l'or) par écran.

Anti-références : sites d'agences IA génériques (dégradés violets, cerveaux lumineux, hologrammes cyan, emoji). Le réseau de particules de ZamanIA et la mascotte font partie de la marque (voir `PRODUCT.md`).

## Colors

### Primary
- **Or sablier** (`#c9a05f`, `gold`) : boutons principaux, chiffres et étapes mis en valeur, liens sur fond sombre. Jamais en texte courant sur fond clair (contraste insuffisant) : utiliser l'or encre.
- **Or encre** (`#87611f`, `gold-ink`) : texte or sur fond clair (contraste ≥ 4,5:1), liens et étiquettes en mode clair.
- **Or clair** (`#e8d4b0`, `gold-light`) : titres et texte principal en mode sombre, filets décoratifs.

### Neutral
- **Bleu nuit** (`#1a2332`, `night-blue`) : texte principal en mode clair, texte sur bouton or (contraste ≥ 7:1), sections sombres.
- **Encre** (`#0f1419`, `ink`) : fond du mode sombre (mode par défaut).
- **Gris ardoise** (`#5a6c7d`, `slate`) : texte secondaire en mode clair. **Brume** (`#a8b3c1`, `mist`) : texte secondaire en mode sombre.
- **Papier** (`#fafbfc`), **blanc**, **bande claire** (`#f1f4f7`) : fonds du mode clair. **Carte sombre** (`#1a1f2e`), **bande sombre** (`#151b26`) : fonds du mode sombre.
- **Filets** : `#e1e8ed` (clair), `#2d3748` (sombre).

### Named Rules
- **Un seul accent.** L'or est la seule couleur d'accent ; un écran n'a qu'un élément or dominant.
- **Les deux modes sont des citoyens égaux.** Tout composant est vérifié en clair et en sombre ; aucune section ne doit rendre un visuel invisible dans l'un des deux.
- **Pas de lueur.** Pas d'ombre colorée or sur fond sombre, pas de dégradé or à 135°, pas de néon.

## Typography

**Cormorant Garamond** (titres, graisse fine), **Work Sans** (texte et interface), **Tajawal** (arabe). Polices auto-hébergées (`css/fonts.css`), aucun appel externe.

### Hierarchy
- **Display** (300, `clamp(2.6rem, 6vw, 4.4rem)`, 1.05) : H1 de page, 15-16 caractères par ligne maximum (`max-width: 16ch`).
- **Headline** (300, `clamp(2.1rem, 4.4vw, 3.2rem)`, 1.1) : titres de section, `text-wrap: balance`.
- **Title** (400, `clamp(1.45rem, 2.4vw, 1.8rem)`, 1.2) : titres de cartes et d'étapes.
- **Body** (400, `clamp(1.05rem, 1.8vw, 1.15rem)`, 1.7) : texte courant, 60-75 caractères par ligne ; jamais sous 16 px sur mobile.
- **Label** (500, 0.85rem, espacement 0.04em) : étiquettes, numéros d'étape, métadonnées.

### Named Rules
- **Les contrôles héritent de la police.** `button`, `input`, `select`, `textarea`, `summary` : `font: inherit`.
- **Le surtitre est rare.** Un surtitre en capitales au-dessus d'un titre : deux sections maximum par page.
- **Arabe :** Tajawal, interlignage 1.8, jamais d'animation ligne par ligne.

## Layout

- Conteneur `1120px` (`--wrap`), gouttière fluide `clamp(1.25rem, 5vw, 3rem)`, sections espacées de `clamp(4rem, 9vw, 7rem)`.
- **Alignement à gauche par défaut.** Le centrage est réservé au CTA final et aux en-têtes de section empilés sous 969 px (décision de Nicolas, 12/12/2026).
- **En-têtes de section (accueil) :** sans surtitre ; à partir de 969 px, titre (38 %) et chapeau (62 %, `clamp(1.15rem, 1.6vw, 1.4rem)`, interlignage 1.5) côte à côte au-dessus d'un filet ; dans Approche, titre et chapeau d'un côté, poignée de main de l'autre. Sous 969 px : empilés, centrés, filet court centré.
- Étapes en deux colonnes (titre 38 % / contenu 62 %) séparées par un filet, numérotées « Étape 1 ».
- Points de rupture : 968, 640, 480, 420 px. Mobile d'abord : à 390×844, le H1 et le bouton principal sont visibles sans défiler.
- Cibles tactiles ≥ 44×44 px.

## Elevation & Depth

Plat par défaut : profondeur par bandes de fond alternées et filets. Une seule ombre, réservée à la carte d'exemple de produit (la « pièce posée sur l'établi »).

### Shadow Vocabulary
- **Pièce posée** (`box-shadow: 0 24px 60px rgba(15, 20, 25, 0.12)` ; mode sombre `0 24px 60px rgba(0, 0, 0, 0.45)`) : carte d'exemple de produit uniquement.
- **Bouton au survol** (`box-shadow: 0 6px 16px rgba(15, 20, 25, 0.18)`).

### Named Rules
- **Pas de verre dépoli** (`backdrop-filter`) sauf l'en-tête fixe.

## Shapes

Rayons : 4 px (boutons, champs), 12-14 px (cartes), 999 px (étiquettes). Pas de barre latérale colorée sur une carte arrondie : bordure complète ou fond teinté. Icônes au trait 1,5 px sur grille 24 px (base Phosphor Icons, licence MIT), couleur `currentColor`, **jamais dans un cercle coloré**.

## Components

### Buttons
- **Shape :** angles presque droits (4 px), hauteur minimale 52 px.
- **Primary :** fond or, texte bleu nuit, `0.95rem 1.75rem`, police héritée.
- **Hover / Focus :** fond or doux et légère montée (`transform`, 200 ms, `cubic-bezier(0.16, 1, 0.3, 1)`) ; anneau de focus visible 2 px or.
- **Secondary :** contour 1 px, texte bleu nuit (or clair en mode sombre).

### Cards / Containers
- **Corner Style :** 14 px. **Background :** blanc / carte sombre. **Border :** 1 px filet. **Shadow :** aucune, sauf la carte d'exemple de produit. **Padding :** `clamp(1.25rem, 3vw, 1.75rem)`.

### Inputs / Fields
- Contour 1 px filet, fond carte, rayon 4 px, police héritée ; focus : bordure or + anneau.

### Navigation
- En-tête fixe, logo mascotte + « ZamanIA », sélecteur de langue en bouton unique déroulant, bascule clair/sombre en icône SVG, menu mobile ≥ 44 px.

### Icons
- Sprite unique `images/icons.svg` : symboles Phosphor Icons Regular (licence MIT, https://github.com/phosphor-icons/core), identifiants `ph-<nom>`, tracés copiés à l'identique, jamais redessinés.
- Syntaxe : `<svg class="icon" aria-hidden="true" focusable="false"><use href="/images/icons.svg#ph-…"></use></svg>` ; la classe `.icon` (24 px, `fill: currentColor`) suit la couleur du texte.
- Icône seule = libellé accessible (`aria-label`) sur le bouton ou le lien qui la porte ; l'icône reste `aria-hidden`.

### Signature : la carte « À valider »
Maquette de produit montrant le travail réel d'un agent : une liste de tâches préparées (« Relance de facture : prête »), une action principale « Valider et envoyer », un pied rassurant (« Rien n'est parti sans votre accord »). Libellés en HTML, traduits, jamais une capture d'écran. C'est le motif de démonstration de tout le site.

### Motion
- Transform et opacity uniquement, 150-600 ms, sortie douce (`cubic-bezier(0.16, 1, 0.3, 1)`), pas de rebond, propriétés listées (jamais `transition: all`).
- Apparition (« Chorégraphie », M2 de WORK-22) : l'en-tête de section d'abord (étiquette, titre, sous-titre à 60 ms d'intervalle, chacun en entier), puis les cartes une à une ; 24 px, 600 ms, décalage 60 ms plafonné à 300 ms, une seule fois ; mise au point des illustrations 1,06 → 1. Le contenu reste visible si le JS échoue.
- Survol : cartes +4 px avec l'ombre courte (`--shadow-hover`), illustration +3 %, icônes et numéros +2 px, soulignement des liens tracé (`scaleX`), 150-200 ms. Ni rotation, ni halo, ni grossissement.
- Entre les pages : en-tête persistant, page quittée effacée en 150 ms, nouvelle page qui monte de 12 px en 300 ms ; l'image de la carte du blog devient l'image de l'article en 450 ms (`--duration-morph`).
- Tout s'arrête sous `prefers-reduced-motion: reduce`.

## Do's and Don'ts

| À faire | À ne pas faire |
| --- | --- |
| Montrer une demande, une réponse préparée, une validation | Cerveaux, hologrammes, néons cyan |
| Illustrations Nano Banana 3 dans le style validé par Nicolas (agents Illustrateurs), WebP responsive avec `srcset`, libellés en HTML à côté de l'image | Illustrations dessinées à la main en SVG par une IA ; texte incrusté dans une image générée |
| Chiffres d'origine de la section Avantages, affirmés avec assurance | Phrases défensives qui font douter (« pas de moyenne promise », « ce ne sont que des exemples ») |
| Icônes SVG au trait, `currentColor` ; cartes « Cas d'usage » sans pictogramme ni robot : une illustration et un flux d'étapes | Emoji comme icônes |
| Varier les en-têtes de section | Surtitre en capitales + titre centré partout |
| Couvertures de blog dans la charte (à plat, or et bleu nuit, sans texte) | Styles d'illustration mélangés, verre translucide, cyan |
| Garder la mascotte, le réseau de particules (pleine largeur), la poignée de main et la phrase « La bonne question en 2026… C'est : … » mot pour mot | Les retirer, en changer un mot ou le sens, barrer des lettres |
