# AGENTS.md — Contrat de développement de `website-zamania`

> **Source unique de vérité** pour tous les agents IA (`Architecte`, `Codeur`, `Relecteur`) et les humains intervenant sur `NicoBOD/website-zamania` (site public `https://zamania.fr`).
>
> **Règles d'or :**
> 1. **Toujours en français** : commits, PR, commentaires de revue et documentation (les pages `/en/` et `/ar/` gardent bien sûr leur langue cible).
> 2. **Mode 100 % non-interactif** : toute commande ci-dessous tourne sans prompt humain ni mode `watch`.
> 3. **Zéro secret en clair** : jamais de clé/token dans le code ou les logs.

---

## 1. Vue d'ensemble & Stack technique

* **Description :** Site vitrine statique et blog de l'agence Zamania (automatisation IA), multilingue FR / EN / AR (RTL).
* **Branche principale :** `main` — **tout push/fusion sur `main` publie le site public `zamania.fr`**. Toujours travailler sur une branche dédiée et passer par une PR vérifiée.
* **Stack :** HTML5 / CSS3 / JavaScript statique (sans bundler Node), scripts de contrôle Python 3 (`python3 .automation/checks/check_site.py`).
* **CI :** `.github/workflows/ci.yml` (contrôles d'intégrité, liens, parité FR/EN/AR, placeholders, carrousel, SEO) et `weekly-audit.yml` (liens externes hebdomadaires).

---

## 2. Cartographie du dépôt

```text
.
├── index.html, artisans/, blog/, contact.html, cgu.html, cgv.html, mentions-legales.html
├── en/, ar/                  # Versions anglaise et arabe (RTL) — garder la parité !
├── css/, js/, images/, fonts/
├── .automation/checks/       # Script check_site.py [PROTÉGÉ]
├── .github/workflows/        # Pipelines CI [PROTÉGÉ]
├── CNAME, feed.xml, manifest.json
└── AGENTS.md                 # Ce fichier [PROTÉGÉ]
```

---

## 3. Commandes canoniques (Non-interactives & Locales d'abord)

> **Économie de minutes GitHub Actions :** exécuter **toutes les vérifications en local** avant le premier `git push`.

| Étape | Commande exacte | Notes |
|---|---|---|
| **Contrôle d'intégrité complet** | `python3 .automation/checks/check_site.py` | Obligatoire avant tout push (liens internes, parité FR/EN/AR, placeholders, carrousel, SEO) — code retour `0` |
| **Syntaxe Python (si script modifié)** | `python3 -m py_compile <script.py>` | Uniquement si un script `.py` est touché |

---

## 4. Vérification visuelle autonome (Playwright MCP)

* **Quand l'exécuter :** dès qu'une page HTML, un fichier CSS ou JS est modifié.
* **Serveur local éphémère (port libre, ex. `18086`) :**
  ```bash
  python3 -m http.server 18086 --bind 127.0.0.1 >/dev/null 2>&1 &
  SRV_PID=$!
  trap "kill $SRV_PID 2>/dev/null || true" EXIT
  ```
* **Parcours critiques à contrôler via `playwright-mcp` :**
  * Pages modifiées en desktop (`1440px`) et mobile (`390px`), plus vérification RTL si `/ar/` est touché.
  * `0` erreur console navigateur, `0` image cassée (`naturalWidth > 0`), `0` débordement horizontal.
* **Nettoyage impératif :** toujours arrêter le serveur HTTP éphémère (`kill $SRV_PID`) après contrôle.
* **Preuve visuelle dans la PR (toute PR qui touche une page, un CSS ou un JS) :**
  * Captures avant/après avec `node .automation/screenshots/capture.mjs --pages <pages> --out <dossier> --compare <dossier avant>` : 390 et 1440 px, FR **et** AR, mode clair **et** mode sombre. Joindre les planches utiles et résumer les écarts de `mesures.json`.
  * Sortie de `impeccable detect` sur les fichiers modifiés : aucun nouveau constat par rapport à `main`.

---

## 5. Conventions, Garde-fous & Rôles Multica

* **Fichiers protégés (modification interdite sans autorisation explicite dans la spec) :** `.github/workflows/*`, `.automation/checks/*`, `CNAME`, `AGENTS.md`.
* **Anti-contournement :** ne jamais désactiver ou affaiblir un contrôle dans `check_site.py` pour masquer une erreur.
* **Git & PR :**
  * Worktree isolé, branche `feat/<ticket-id>-<slug>` ou `fix/<ticket-id>-<slug>`, jamais de push direct sur `main`, jamais de `git push --force` (`--force-with-lease` uniquement après rebase).
  * Commits *Conventional Commits* en français ; PR `< 400` lignes de diff hors assets ; inclure `Closes <TICKET-ID>`.
* **Issues GitHub :** un agent qui crée une issue (`gh issue create`, API) suit le formulaire de son type dans `.github/ISSUE_TEMPLATE/` (`bug.yml`, `evolution.yml` ou `entretien.yml`) : mêmes étiquettes (`labels`), et chaque rubrique obligatoire sous un titre `### <label exact>`. Pour une liste, recopier une des options telle quelle. Une rubrique dont l'information manque reste vide : l'import Multica marque alors le ticket `a-completer`.
* **Rôles Multica :**
  * **`Architecte` (Spec) :** lit `AGENTS.md`, vérifie la parité FR/EN/AR si concernée, rédige la spec sans modifier de code.
  * **`Codeur` (Build) :** code en worktree isolé, valide `check_site.py` + `playwright-mcp` (max 5 essais sinon `Blocked`), ouvre la PR. Ne fusionne jamais.
  * **`Relecteur` (Code Review & Merge auto) :** aucun commit de code, vérifie CI verte + parité + Playwright, publie `[Review #N/3]` (`[Blocker]`/`[Nitpick]`). Si `≥ 1 [Blocker]` et `N < 3` → `Build` ; si `N >= 3` → `Blocked` ; si `0 [Blocker]` et CI verte → `gh pr merge --squash --delete-branch` (webhook GitHub → `Done`).
* **Tickets de design (label `design`) : workflow Multica `Zamania-Design`** (projet `website-zamania (design)`) :
  * `Architecte-Zamania` (Spec, avec `impeccable`, section « Ce qui disparaît ou est réécrit » obligatoire) → **Maquettes** (escouade `Atelier-Visuel` : `Illustrateur-A` et `Illustrateur-B` proposent 3 images chacun avec Nano Banana 3 ; `Codeur-Zamania` propose 2 ou 3 maquettes de mise en page ; aucun code du site) → **Choix de Nicolas** (étape humaine) → `Codeur-Zamania` (Build : implémente uniquement la proposition choisie) → `Relecteur-Zamania` (Code Review : conformité **et** qualité ; un travail conforme mais médiocre est un `[Blocker]`) → **Validation design** (étape humaine) → **Fusion** → `Done`.
  * **Un seul ticket visuel à la fois par fichier** : un ticket qui modifie les mêmes fichiers qu'un ticket visuel encore ouvert attend (relation « bloqué par »).
  * **Illustrations :** jamais dessinées à la main en SVG ; toujours produites par les Illustrateurs (skill `illustration-nano-banana`), livrées en WebP responsive.
  * Le `Relecteur-Zamania` **ne fusionne jamais** une PR `design` en Code Review : si `0 [Blocker]` et CI verte, il passe le ticket en Validation design.
  * **Porte `design-ok` :** seul Nicolas pose le label `design-ok` sur la PR, après avoir regardé les captures. En Fusion, l'agent vérifie la présence de `design-ok` et la CI verte avant `gh pr merge --squash --delete-branch` ; sinon, aucune fusion.
  * Les tickets techniques (sans label `design`) restent dans le workflow `Dev-Autonome` (fusion automatique inchangée).

---

## 6. Pièges connus (*Gotchas*)

* **Charte avant interface :** lire `PRODUCT.md` et `DESIGN.md` avant toute modification d'une page, d'un CSS ou d'un JS, et s'y tenir (un seul accent or, deux modes égaux, pas de lueur, pas d'emoji comme icône).
* **Choix de marque à ne jamais retirer ni réécrire sans décision écrite de Nicolas dans le ticket :** la mascotte (identité de marque), le réseau de particules (pleine largeur), l'image de la poignée de main IA/humain `images/ia-humain.png` (optimisation technique seule permise), la phrase « La bonne question en 2026 n'est plus : … C'est : Combien ça vous coûte chaque jour de continuer à croire que ça ne l'est pas ? » mot pour mot juste avant le CTA final de l'accueil, les chiffres de la section Avantages, et la cible de l'accueil (dirigeants de TPE/PME, ton généraliste). Détail dans `PRODUCT.md`.
* **Parité multilingue FR / EN / AR :** toute nouvelle page ou section majeure doit respecter les contrôles de parité de `.automation/checks/check_site.py` (et la direction `dir="rtl"` côté `/ar/`).
* **Placeholders de gabarits :** ne jamais laisser de `{{SLUG}}` ou balise de gabarit non substituée dans une page publiée.
* **Chemins relatifs vs absolus :** les liens internes racine (`/mentions-legales.html`, `/css/...`) sont testés avec `--root-dir` par `lychee` et `check_site.py`.
* **Worktrees hors du dépôt :** ne jamais créer de sous-dossier `.claude/worktrees/` à l'intérieur du dépôt, sinon `check_site.py` scanne ses fichiers HTML comme des pages racines (les worktrees Multica vivent hors du dépôt, donc aucun souci).
