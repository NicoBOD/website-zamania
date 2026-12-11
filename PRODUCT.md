# PRODUCT.md — ZamanIA (zamania.fr)

> Contexte produit durable, lu par les agents avant toute modification d'interface. La charte visuelle est dans [`DESIGN.md`](DESIGN.md), le contrat de développement dans [`AGENTS.md`](AGENTS.md).

## En une phrase

ZamanIA installe des agents IA sur mesure qui préparent le travail répétitif des TPE, PME et artisans (mails, relances, saisies, devis, tri de documents) ; le client valide d'un clic, rien ne part sans son accord.

## Pour qui

| Public | Ce qu'il vit | Ce qu'il cherche sur le site |
| --- | --- | --- |
| Dirigeant de TPE/PME (5-50 personnes) | Son équipe perd des heures en mails, relances et ressaisies ; il ne veut pas recruter pour ça | Comprendre vite ce qu'un agent fait concrètement, combien ça coûte, et qu'il garde la main |
| PME dont l'informatique est en désordre | Mots de passe partagés, domaines éparpillés, outils qui ne se parlent pas | Une remise en ordre à prix fixe avant d'automatiser |
| Artisan du BTP | Les demandes de devis arrivent pendant le chantier | Un assistant qui répond, prépare le devis et relance |

**Accueil : cible dirigeants.** La page d'accueil (FR/EN/AR) s'adresse d'abord aux dirigeants de TPE/PME, sur un ton généraliste. Les cas propres à un métier (artisans du BTP, devis de chantier) vont sur les pages dédiées (`/artisans/`…), pas dans les sections de l'accueil (hors la carte « Pour qui ? » qui renvoie vers eux).

Le visiteur n'est pas technicien. Il décide seul ou à deux, souvent depuis son téléphone, après une publicité ou un article.

## Promesse et preuves

- **Promesse :** redonner du temps à l'entreprise avec un agent IA qui prépare, pendant que l'humain décide.
- **Preuves à montrer, pas à affirmer :** le travail réel d'un agent (une demande reçue, une réponse préparée, « À valider »), la méthode en étapes, les garanties (validation humaine, accès limités, données hébergées en Europe, prix annoncé avant de commencer).
- **Chiffres (décision de Nicolas, 2026-12-11) :** la section Avantages de l'accueil garde ses chiffres d'origine (productivité, ROI, heures gagnées), dans la section, la FAQ et le JSON-LD. Ne pas les retirer, ne pas les reformuler en « exemples de calcul », ne pas ajouter de précaution défensive (« pas de moyenne promise », « ce ne sont que des exemples »). Seul Nicolas peut les remplacer, par des résultats clients réels.

## Ton

- Français simple, concret, vouvoiement, phrases courtes. Pas de jargon (« LLM », « workflow ») sans explication.
- Calme et sûr de lui, jamais alarmiste ni « révolutionnaire ».
- Une seule question rhétorique assumée sur tout le site : « La bonne question en 2026… » (voir plus bas).

## Langues

Français (référence), anglais (`/en/`), arabe (`/ar/`, RTL). Toute section de l'accueil et du blog existe dans les trois langues. Les pages publicitaires (`/automatisation/`, `/artisans/`, `/remise-en-ordre/`) sont en français seulement.

## Choix de marque assumés (ne pas retirer)

1. **La mascotte** (robot argent et or au sablier) est l'identité de marque : logo, hero, image de partage.
2. **La poignée de main IA/humain** (`images/ia-humain.png`) reste dans la section Approche. Seule une optimisation technique est permise.
3. **La phrase « La bonne question en 2026 n'est plus : Est-ce possible d'automatiser ça avec une IA ? C'est : Combien ça vous coûte chaque jour de continuer à croire que ça ne l'est pas ? »** reste juste avant le CTA final de l'accueil, **mot pour mot** (« C'est » compris). On peut corriger sa mise en forme (sans lettres barrées), pas ses mots ni son sens.
4. **Les cas d'usage de l'accueil** montrent chacun leur illustration (nature morte studio 3D, sans mascotte) et leur flux d'étapes. Les petits robots et les pictogrammes des cartes ont été retirés à la demande de Nicolas (WORK-19, 11/12/2026).
5. **Le réseau de particules** (`js/canvas-network.js`) reste, en pleine largeur de page.

Toute modification d'un de ces éléments demande une décision écrite de Nicolas dans le ticket.

## Ce que le site ne doit pas faire

- Ressembler à un site généré par IA : symboles génériques de « l'IA » (cerveaux, hologrammes ; la mascotte de la marque n'est pas concernée), texte incrusté dans des images générées, grilles d'icônes dans des cercles, emoji comme icônes.
- Promettre sans preuve, presser le visiteur, cacher le prix ou le refus des cookies.

## Mode des surfaces (Impeccable)

| Surface | Mode |
| --- | --- |
| Accueil, `/automatisation/`, `/artisans/`, `/remise-en-ordre/` | Persuade |
| Articles et index du blog | Read |
| Contact, prise de rendez-vous | Operate |
| Mentions légales, CGU, CGV, confidentialité, charte IA | Read |
