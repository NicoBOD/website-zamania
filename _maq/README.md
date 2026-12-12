# WORK-20 · Maquettes des en-têtes de section et des effets retirés (#37)

Maquettes statiques (spec, §5). Aucun fichier du site n'est modifié : les pages `M?/fr.html` et `M?/ar.html` sont les accueils FR et AR d'`origin/main` @ `82b8d4d`. Seuls les en-têtes de section y sont changés (balisage produit par `outils/build.py`), et `commun/effets.css` + `M?/variante.css` sont chargés en plus.

| Variante | En-têtes | Étape Approche | Icône Avantages |
| --- | --- | --- | --- |
| M1 · Numérotation éditoriale | « 01 Nos services IA » … « 04 Cas d'usage concrets » : étiquette non capitale + filet, sur les 4 chapitres de l'offre. Pour qui, Blog et FAQ : titre seul | Bordure complète 1 px | Au trait, sans disque |
| M2 · Titres seuls avec filet | Aucun surtitre ; filet pleine largeur au-dessus de Services, Approche, Avantages et Cas d'usage. Pour qui, Blog et FAQ : titre seul | Fond teinté, sans bordure | Aplat très léger, carré à angles doux |
| M3 · Deux colonnes | ≥ 969 px : titre au début, paragraphe en face, filet dessous. Approche : texte + poignée de main en face. Mobile : empilé avec filet | Bordure complète, numéro au-dessus d'un filet | Au trait, sans disque |

Commun aux 3 (`commun/effets.css`) : en-têtes alignés au début de ligne (droite en arabe), CTA final or à plat (sans pulsation, reflet ni grossissement ; montée de 2 px + ombre neutre au survol), bouton Contact à plat, cercle de la mascotte en aplat, plus de voile dégradé sur les cartes, plus de lueur or au survol de la FAQ et du carrousel. Seul le hero garde son surtitre.

## Ouvrir

Servir un checkout d'`origin/main` avec ce dossier en `_maq/` :

```
git worktree add ../zm origin/main && ln -s "$PWD" ../zm/_maq
cd ../zm && python3 -m http.server 18120 --bind 127.0.0.1
```

Puis `http://127.0.0.1:18120/_maq/index.html`. Paramètres : `?theme=light|dark`, `&capture=1` (masque la barre de maquette).

## Régénérer

```
python3 outils/build.py <racine origin/main> .
node outils/apercus.mjs http://127.0.0.1:18120/
```

`apercus/` : 24 rendus en extrait resserré (en-têtes, 1 étape Approche, icônes Avantages, CTA final ; espacements entre sections réduits pour la planche), 6 planches, `controles.json` et `impeccable-detect.txt`.
