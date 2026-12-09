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

Le script démarre `python3 -m http.server` sur un port libre lié à `127.0.0.1` et l'arrête toujours à la fin, y compris en cas d'erreur.

## Ce que contient `mesures.json`

Par page, largeur et thème : hauteur et nombre d'écrans, débordement horizontal, position du H1, cibles tactiles (total, < 44 px, liste des < 24 px), textes < 14 px, liens restés à la couleur par défaut du navigateur, images cassées, erreurs console, réponses HTTP ≥ 400.

## Dans la PR

Joindre les planches `comparaison-*.png` utiles (au minimum accueil FR et AR à 390 px, clair et sombre) et résumer les écarts de `mesures.json` entre avant et après.
