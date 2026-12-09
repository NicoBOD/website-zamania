# Captures avant/après pour les PR

Outil **local** (jamais lancé en CI) qui produit les captures et le relevé chiffré demandés par `AGENTS.md` pour toute PR qui touche une page, un CSS ou un JS.

## Prérequis

- Node 18 ou plus récent, Python 3 (pour le serveur local).
- Playwright et Chromium installés **hors du dépôt** : `npm i -g playwright && npx playwright install chromium`, ou variable `PLAYWRIGHT_MODULE` pointant vers un dossier `node_modules/playwright` existant.

## Usage

```bash
# 1. Sur main (ou la base de la PR) : captures « avant »
node .automation/screenshots/capture.mjs --pages / /ar/ /blog/index.html --out /tmp/captures/avant

# 2. Sur la branche : captures « après » + planches côte à côte
node .automation/screenshots/capture.mjs --pages / /ar/ /blog/index.html --out /tmp/captures/apres --compare /tmp/captures/avant
```

Options :

| Option | Effet | Défaut |
| --- | --- | --- |
| `--pages` | Chemins à capturer (inclure au moins une page `/ar/` si l'arabe est concerné) | `/ /ar/` |
| `--out` | Dossier de sortie (obligatoire, hors du dépôt) | — |
| `--compare` | Dossier « avant » : crée `comparaison-*.png` | — |
| `--widths` | Largeurs de fenêtre | `390,1440` |
| `--themes` | Thèmes | `dark,light` |
| `--first-visit` | Capture aussi le premier écran avec le bandeau de consentement | non |
| `--live` | Garde les animations (par défaut, elles sont figées : captures reproductibles) | non |
| `--check-stable` | Capture deux fois et signale (code 2) les captures qui diffèrent d'une exécution à l'autre | non |

Le script démarre `python3 -m http.server` sur un port libre lié à `127.0.0.1` et l'arrête toujours à la fin, y compris en cas d'erreur.

## Captures figées (par défaut)

Pour que l'avant et l'après ne diffèrent que par les vrais changements, le script fige la page avant chaque capture :

- préférence « mouvement réduit » activée (le carrousel ne défile plus seul, les révélations sont immédiates) ;
- hasard rejoué à l'identique (le fond à particules part toujours du même dessin) ;
- toute boucle `requestAnimationFrame` s'arrête après sa première image ;
- animations et transitions CSS ramenées à leur état final ;
- carrousels et zones défilantes horizontales remis à leur début.

Résultat vérifié : sur `main`, quatre exécutions donnent des captures identiques octet pour octet (accueil FR, EN, AR et blog, 390 et 1440 px, clair et sombre). En cas de doute, `--check-stable` le revérifie. Pour regarder une animation elle-même, utiliser `--live`.

## Ce que contient `mesures.json`

Par page, largeur et thème : hauteur et nombre d'écrans, débordement horizontal, position du H1, cibles tactiles (total, < 44 px, liste des < 24 px), textes < 14 px, liens restés à la couleur par défaut du navigateur, images cassées, erreurs console, réponses HTTP ≥ 400.

## Dans la PR

Joindre les planches `comparaison-*.png` utiles (au minimum accueil FR et AR à 390 px, clair et sombre) et résumer les écarts de `mesures.json` entre avant et après.
