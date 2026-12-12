# WORK-23 · Maquettes v2 · « L'humain garde la main »

Maquettes statiques des 3 variantes de la démo de `#approche` (spec v2, section « Consignes pour l'étape Maquettes »). Elles ne modifient aucun fichier du site. Chaque variante contient les 3 cas complets.

| Variante | Navigation | Disposition |
| --- | --- | --- |
| M1 | Onglets nommés | Fenêtre pleine largeur (≤ 1120 px). À partir de 969 px : message reçu et journal de l'agent \| brouillon et actions |
| M2 | Carrousel (précédent/suivant 44 px, « 1 / 3 », points) | Fil de conversation, fenêtre de 920 px |
| M3 | Liste de boîte de réception (`role="tablist"`) | Liste et message ouvert à partir de 969 px ; onglets en dessous |

## Ouvrir

`python3 -m http.server` dans ce dossier, puis `index.html`. Paramètres d'URL : `?theme=light|dark`, `&mouvement=reduit`, `&capture=1` (masque la barre de maquette).

## Fichiers proposés pour le Build

- `commun/demo.css` + `<M>/variante.css` → `css/demo.css`
- `commun/demo.js` → `js/demo.js` (retirer le bloc `window.agentDemo`, réservé aux captures)
- Le balisage de la `<figure class="agent-demo">` est produit par `outils/build.py` (libellés FR/AR). L'EN est à reprendre du tableau de la spec.
- Symboles Phosphor Regular ajoutés à `site/images/icons.svg` (tracés copiés à l'identique) : cursor, paperclip, warning, check, caret-left, caret-right, pause, play, circle-notch, envelope-simple, tray.

## Régénérer

```
python3 outils/build.py <racine du site sur origin/main> .
python3 -m http.server 18121 --bind 127.0.0.1   # dans ce dossier
node outils/apercus.mjs http://127.0.0.1:18121/
```

`apercus/` contient les planches par variante (1440 et 390 px, FR/AR, clair/sombre), les planches de séquence par cas (`sequence-S1..S3.png`), les rendus « mouvement réduit » et « sans JS », `controles.json` et `impeccable-detect.txt`.
