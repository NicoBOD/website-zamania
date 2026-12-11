# Maquettes M1 / M2 — WORK-17 (§3 de la spec)

Maquettes de mise en page de la section « Solutions d'automatisation des processus par IA ». Aucun fichier du site n'est modifié.
Méthode : `maquettes.mjs` charge les vraies pages `/` et `/ar/` de `origin/main` (bd9c68e) sur un serveur local éphémère. Il remplace chaque `span.service-icon` par le `<picture>` AVIF/WebP du §6.2 et injecte le CSS ci-dessous, puis capture `.services-grid`.

**Images provisoires**, sans valeur de choix : carte 1 = A1, carte 2 = A2, carte 3 = B1, carte 4 = B2 (branche `pr-assets/illustrations/WORK-17`). Ce mélange montre des images à fond clair et à fond sombre dans les deux modes.

## CSS commun (remplace `.service-icon`, `.service-img` et supprime la rotation au survol)

```css
.service-icon { display: block; margin-bottom: 1.5rem; }
.service-img  { display: block; width: 100%; height: auto; aspect-ratio: 3 / 2; object-fit: cover; }
/* supprimé : .service-card:hover .service-icon { transform: scale(1.15) rotate(5deg); } */
```

## M1 : image arrondie dans la marge intérieure

```css
.service-img { border-radius: 12px; }
```
`sizes="(max-width: 768px) calc(100vw - 6rem), 420px"`. Image de 269 × 179 px à 390 et de 398 × 265 px à 1440.

## M2 : image bord à bord, coupée par la carte (`overflow: hidden` existe déjà)

```css
.service-icon { margin: -2.5rem -2.5rem 1.5rem; }
.service-img  { border-radius: 0; }
```
`sizes="(max-width: 768px) calc(100vw - 2.5rem), 500px"`. Image de 349 × 233 px à 390 et de 478 × 319 px à 1440.

**À traiter au Build si M2 est retenue :** la règle `html[dir="rtl"] .service-icon { margin-left: 0; }` de `css/rtl.css` annule la marge négative de gauche en arabe. L'image reste alors à 309 px avec un retrait de 41 px. Il faut supprimer cette règle, qui est sans effet aujourd'hui, ou la surcharger. Le §5 de la spec la laisse « inchangée » : ce point demande donc l'accord du Lead.

## Vérification (verif.txt)

16 combinaisons (M1/M2 × FR/AR × 390/1440 × clair/sombre) : 0 erreur console, 0 réponse ≥ 400, 0 image cassée, 0 débordement horizontal, `currentSrc` en `.avif`, jamais la variante 1200 à 390 px, `transform` de `.service-icon` = `none`.

## Fichiers

- `planche-<langue>-<largeur>-<thème>.png` : M1 et M2 côte à côte.
- `M1-…png`, `M2-…png` : captures individuelles de la grille.
