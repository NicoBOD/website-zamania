# Pictogrammes des couvertures de secours (`cover.py`)

Un PNG par famille de thème de `zamania_topic_guard.THEME_PATTERNS`, plus `default`. Chaque fichier fait 512×512 px, avec un tracé blanc sur fond transparent. `cover.py` n'en garde que le canal alpha, le recolore en or clair (`#e8d4b0`) et le réduit à 300 px au centre de la couverture.

| Fichier (`theme`) | Icône Phosphor (graisse *Light*) |
|---|---|
| `manual-work-cost.png` | `clock-countdown` |
| `ai-agents-productivity.png` | `list-checks` |
| `automation-priorities.png` | `flow-arrow` |
| `lead-qualification.png` | `funnel-simple` |
| `customer-support.png` | `chats-circle` |
| `document-processing.png` | `file-text` |
| `reporting-analytics.png` | `chart-line-up` |
| `crm-data-sync.png` | `arrows-clockwise` |
| `default.png` | `hourglass-medium` (le sablier de la marque) |

**Source** : `@phosphor-icons/core` **v2.1.1** (`assets/light/<icône>-light.svg`), récupéré avec `npm pack` hors du dépôt.

**Rastérisation** : chaque SVG (`viewBox="0 0 256 256"`, `fill="currentColor"`) est affiché à 512×512 px en `color: #fff` dans Chromium headless (Playwright 1.65), puis capturé avec `omitBackground: true`. La grille Phosphor est conservée telle quelle, marges comprises. Le script de rastérisation n'est pas versionné. Pour ajouter une icône, refaire la même opération.

**Licence** : Phosphor Icons, MIT, © 2023 Phosphor Icons. Le texte intégral est dans [`LICENSE-phosphor.txt`](LICENSE-phosphor.txt).
