# Maquettes M1 / M2 / M3 : WORK-23 (#40), démo animée dans la section Approche

Ce sont des pages HTML statiques. **Aucun fichier du site n'est modifié.**

Chaque page reprend, tels quels, l'en-tête du site, la section `#approche` et la section Avantages de `origin/main` (77e13f5), en FR et en AR (RTL). Le bloc `<figure class="agent-demo">` y est **ajouté** : rien n'est retiré, et la poignée de main (`<picture>`, `alt`, animation `handshakeAction`) reste à sa place sous le sous-titre.

Ouvrir `index.html` (sommaire). Une barre en bas de page sert à changer de maquette, de langue et de thème, et à activer le mouvement réduit.

## Ce qui est commun aux trois maquettes

- **Structure HTML identique**, conforme au §5.2 de la spec : en-tête (titre serif + « Exemple »), `<ol>` de 5 états, ligne d'action décorative (`aria-hidden`), pied « Rien n'est parti sans vous », vrai `<button>` pause/lecture de 44 × 44 px (`aria-pressed`, libellé traduit, icônes `ph-pause` / `ph-play`).
- **Libellés du tableau §5.3, mot pour mot**, en FR et en AR.
- **État par défaut = état final complet.** Sans JS, sans IntersectionObserver ou en mouvement réduit, les 5 états sont visibles et le bouton est masqué.
- **Séquence** (`commun/demo.js`, proposé comme `js/demo.js`) : 2,5 s par état et 4 s sur l'état final, soit une boucle de 14 s. La spec demande environ 1,5 s sur l'état final, mais avec 4 × 2,5 s + 1,5 s la boucle ferait 11,5 s, donc moins que les 12 à 20 s exigés : j'ai allongé l'état final pour respecter la durée de boucle. La démo joue quand elle est visible (seuil 0,3), se met en pause hors écran et quand l'onglet est caché. Une pause manuelle n'est pas relancée par le retour à l'écran. Un seul minuteur tourne à la fois.
- **Animation de transform et d'opacity seulement**, propriétés listées, courbe `--ease-out`, sans rebond ni lueur. Les entrées sont verticales, donc identiques en RTL. Au passage 3 → 4, « Valider et envoyer » est pressé (`scale(0.97)`).
- **Un seul accent or** dans la démo : le bouton « Valider et envoyer ». La méta « À valider » est en or encre en clair et en or clair en sombre (§5.8).
- **Arabe** : propriétés logiques, et `font-family: Tajawal` posé sur la démo. Les pages AR actuelles ne déclarent Tajawal nulle part : l'arabe s'affiche dans la police de repli du système. C'est un constat sur le site existant, hors périmètre de ce ticket.

## Les trois propositions

| | M1 · La pièce posée | M2 · Deux colonnes, le fil | M3 · L'établi |
|---|---|---|---|
| **Placement** | Entre `.approach-text` et `.approach-steps`, carte centrée de 38 rem | À partir de 969 px : `.approach-text` d'un côté, la démo de l'autre, les 4 étapes dessous sur toute la largeur. Les paragraphes sont alignés en début de ligne au lieu d'être centrés (mots inchangés). | Entre `.approach-text` et `.approach-steps`, bandeau sur toute la largeur du conteneur |
| **Rendu** | Fil de messages façon carte « À valider » de `/automatisation/` : message du client côté début, réponse préparée côté fin, états 4 et 5 en lignes cochées | Fil chronologique : un repère par état, repère creux pour « À valider » | 5 colonnes numérotées 01 à 05, lues comme une frise ; barre d'avancement neutre sous le titre. En mobile : liste numérotée. |
| **Animation** | Chaque état monte de 24 px (500 ms) | Le filet se trace vers l'état suivant (`scaleY`, 400 ms), puis l'état apparaît (+12 px, 500 ms) | La barre avance d'un cinquième par état (`scaleX`, 600 ms, depuis la droite en AR) ; la colonne monte de 24 px |
| **CSS** (proposé `css/demo.css`) | `M1/demo.css` · 6 485 o | `M2/demo.css` · 8 513 o | `M3/demo.css` · 8 309 o |
| **Poids total** (figure FR + CSS + JS) | 11 293 o | 13 321 o | 13 117 o |

Tout reste sous la limite de 15 360 octets, commentaires compris.

## Cohabitation avec la poignée de main (§5.9)

Mesures à 1440 × 900 (`apercus/cohabitation.png`, `controles.json`) :
- **M1 et M3** : les 2 paragraphes séparent la poignée de la démo (398 px d'écart). Quand la démo démarre, la poignée est encore visible, mais la démo n'affiche que l'état 1, immobile. Une fois la démo centrée, la poignée a quitté l'écran (0 %).
- **M2** : la démo n'est qu'à 96 px sous la poignée. La poignée reste visible à 14 % quand la démo est centrée : les deux animations partagent l'écran plus longtemps.
- **390 px** : 540 px d'écart dans les trois maquettes, et la poignée sort de l'écran quand la démo est centrée.

Si M1 ou M3 est retenue et que la poignée doit avoir quitté l'écran au démarrage, un seuil de 0,5 au lieu de 0,3 suffirait. C'est une option pour le Build, que cette maquette n'applique pas.

## Aperçus (`apercus/`)

- `planche-Mx-1440.png` et `planche-Mx-390.png` : section `#approche` à l'état final, en FR et en AR, en clair et en sombre, annotée. Les captures séparées sont dans `apercus/Mx/<langue>-<largeur>-<thème>.png`.
- `sequence-Mx.png` : les 5 états (FR 1440 sombre, AR 390 clair). L'état 4 est pris pendant l'appui sur « Valider et envoyer ».
- `cohabitation.png` : écran 1440 × 900 au démarrage de la démo et avec la démo centrée, pour chaque maquette.
- `Mx/reduit-fr.png`, `Mx/reduit-ar.png` (mouvement réduit) et `Mx/focus-bouton.png` (anneau de focus).
- `controles.json` : 24 chargements (3 maquettes × FR/AR × 390/1440 × clair/sombre), plus la boucle, la pause, le mouvement réduit, le mode sans JS et la cohabitation.
- `impeccable-detect.txt` : sortie de `impeccable detect` sur les fichiers des maquettes.

## Outils (`outils/`)

- `build.py <racine du site> <sortie>` génère les pages depuis le site.
- `apercus.mjs <url servie>` produit les captures, les planches et `controles.json`. Avec `--planches`, il ne refait que la séquence et les planches.
- `hors-ecran.mjs <url servie>` vérifie la pause hors écran en faisant défiler sous la section.
