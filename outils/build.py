#!/usr/bin/env python3
"""Génère les maquettes animées WORK-22 (M1, M2, M3) à partir des vraies pages du site.

Usage : python3 build.py <racine du site de base> <dossier de sortie>

La base est origin/main + le commit de la PR #63 (socle motion). Les sections
Services, Approche et Avantages, l'en-tête, trois cartes du blog et le début des
articles correspondants sont extraits tels quels ; seuls les liens sont réécrits
pour rester dans la maquette. Les CSS/JS/images/polices nécessaires sont copiés
dans <sortie>/site/.
"""
import re
import shutil
import sys
from pathlib import Path

BASE = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()
SRC = Path(__file__).resolve().parent

MAQUETTES = {
    'M1': {
        'nom': 'Sobre (référence PR #63)',
        'apparition': "Chaque bloc entier (en-tête, carte) monte de 16 px et apparaît en 500 ms, courbe "
                      "<code>cubic-bezier(0.16, 1, 0.3, 1)</code>. Cascade de 60 ms entre les blocs qui entrent "
                      "ensemble (300 ms au plus), une seule fois.",
        'survol': "Propriétés listées, 150-200 ms. Comme aujourd'hui, la règle d'apparition prime sur le "
                  "survol des cartes animées : elles ne se soulèvent pas, seuls la bordure or et la couleur "
                  "du titre changent.",
        'page': "Fondu de 200 ms entre les pages ; l'image de la carte du blog devient l'image de "
                "l'article en 400 ms.",
    },
    'M2': {
        'nom': 'Chorégraphie',
        'apparition': "L'en-tête de section d'abord : étiquette, titre puis sous-titre (0, 60, 120 ms, chacun "
                      "en entier). Puis les cartes une à une (60 ms d'écart, 300 ms au plus). 24 px, 600 ms. "
                      "L'illustration de chaque service fait une mise au point dans son cadre (1,06 → 1).",
        'survol': "Cartes Services, Étapes, Avantages et blog soulevées de 4 px avec une ombre courte, "
                  "illustration +3 % dans son cadre, icône Avantages +2 px (plus de rotation ni de halo), "
                  "bouton Contact +2 px sans halo, soulignement des liens qui se trace. 200 ms.",
        'page': "L'en-tête du site reste en place. La page quittée s'efface (150 ms), la nouvelle monte "
                "de 12 px (300 ms). L'image de la carte devient l'image de l'article en 450 ms.",
    },
    'M3': {
        'nom': 'Profondeur',
        'apparition': "Comme M2 (en-tête puis cartes, 60 ms, 300 ms au plus), mais 32 px, et dans chaque carte "
                      "l'image, le titre puis le texte arrivent à 60 ms d'intervalle (+12 px chacun). Mise au "
                      "point plus marquée (1,08 → 1). Chaque animation dure 600 ms au plus.",
        'survol': "Cartes soulevées de 6 px avec une ombre courte, illustration +5 %, icône Avantages "
                  "+3 % ; boutons et liens comme M2. 200 ms.",
        'page': "En-tête persistant. La page quittée remonte de 16 px en s'effaçant (200 ms). L'image de "
                "la carte devient l'image de l'article (500 ms), puis la date et le titre de l'article "
                "montent (400 ms, 150 ms après).",
    },
}
LANGS = ('fr', 'ar')
images = set()


def read(p):
    return (BASE / p).read_text(encoding='utf-8')


def bloc(html, debut_re, balise):
    """Extrait l'élément qui commence au motif debut_re, jusqu'à sa balise fermante équilibrée."""
    m = re.search(debut_re, html)
    if not m:
        raise SystemExit(f'introuvable : {debut_re}')
    i, prof = m.start(), 0
    for t in re.finditer(rf'<{balise}\b|</{balise}>', html[i:]):
        prof += -1 if t.group().startswith('</') else 1
        if prof == 0:
            return html[i:i + t.end()]
    raise SystemExit(f'non fermé : {debut_re}')


def chemins_images(fragment, prefixe):
    """images/x ou ../images/x ou /images/x → ../site/images/x (et mémorise le fichier)."""
    def rep(m):
        chemin = m.group(2)
        images.add(chemin.split('#')[0].split('?')[0])
        return m.group(1) + '../site/images/' + chemin
    return re.sub(r'(["\s,])(?:(?:\.\./)+|/)?images/([^"\s,]+)', rep, fragment)


def header(src_html, lang, cible):
    """En-tête réel avec ses liens redirigés dans la maquette. cible(page_type) → fichier."""
    h = bloc(src_html, r'<header\b', 'header')

    def lien(m):
        a = m.group(0)
        href = re.search(r'href="([^"]*)"', a).group(1)
        if 'lang-option' in a:
            hl = re.search(r'hreflang="(\w+)"', a).group(1)
            nouveau = cible(lang=hl) if hl in LANGS else None
        elif href.startswith('#') and href in ('#services', '#approche', '#avantages'):
            nouveau = href if cible.type == 'accueil' else cible(type='accueil') + href
        elif 'blog' in href:
            nouveau = cible(type='blog')
        elif href.endswith(('index.html', 'zamania.fr', './', '../')) or href in ('../', '/'):
            nouveau = cible(type='accueil')
        else:
            nouveau = '#'
        if nouveau is None:
            return 'SUPPRIMER'
        return a.replace(f'href="{href}"', f'href="{nouveau}"', 1)

    h = re.sub(r'<a\b[^>]*>', lien, h)
    h = re.sub(r'\s*<li>SUPPRIMER.*?</li>', '', h, flags=re.S)
    return chemins_images(h, '')


class Cible:
    def __init__(self, m, type_, lang, n=None):
        self.m, self.type, self.lang, self.n = m, type_, lang, n

    def __call__(self, type=None, lang=None, m=None):
        return nom_fichier(type or self.type, lang or self.lang, self.n)


def nom_fichier(type_, lang, n=None):
    if type_ == 'article':
        return f'article-{n or 1}-{lang}.html'
    return f'{type_}-{lang}.html'


def barre(m, type_, lang, n):
    def b(lbl, href, courant):
        cur = ' aria-current="page"' if courant else ''
        return f'<a class="maq-b" href="{href}"{cur}>{lbl}</a>'
    autres = ''.join(b(k, f'../{k}/{nom_fichier(type_, lang, n)}', k == m) for k in MAQUETTES)
    pages = (b('Accueil', nom_fichier('accueil', lang), type_ == 'accueil')
             + b('Blog', nom_fichier('blog', lang), type_ in ('blog', 'article')))
    langues = ''.join(b(l.upper(), nom_fichier(type_, l, n), l == lang) for l in LANGS)
    return f'''
    <nav class="maq-barre" aria-label="Outils de la maquette" lang="fr" dir="ltr">
        <span class="maq-groupe">{autres}</span>
        <span class="maq-groupe">{pages}</span>
        <span class="maq-groupe">{langues}</span>
        <span class="maq-groupe">
            <button type="button" class="maq-b" data-maq="theme">Clair</button>
            <button type="button" class="maq-b" data-maq="mr" aria-pressed="false">Mouvement réduit</button>
            <button type="button" class="maq-b" data-maq="rejouer">Rejouer</button>
        </span>
        <a class="maq-b" href="../index.html">Sommaire</a>
    </nav>'''


def intro(m):
    c = MAQUETTES[m]
    return f'''
        <section class="maq-intro" lang="fr" dir="ltr" aria-label="Présentation de la maquette">
            <h1>Maquette {m} · {c["nom"]} · WORK-22 (mouvement)</h1>
            <dl>
                <dt>Apparition</dt><dd>{c["apparition"]}</dd>
                <dt>Survol</dt><dd>{c["survol"]}</dd>
                <dt>Entre les pages</dt><dd>{c["page"]}</dd>
            </dl>
            <p>Faites défiler pour voir les apparitions, survolez les cartes, puis ouvrez le blog et cliquez
            sur une carte. « Rejouer » recharge la page à la même position ; « Mouvement réduit » coupe tout.
            Textes, images, couleurs et mise en page sont ceux du site : seul le mouvement change.</p>
        </section>'''


def page(m, type_, lang, corps, src_html, n=None):
    ar = lang == 'ar'
    css = ['fonts', 'styles', 'dark-mode'] + (['blog'] if type_ != 'accueil' else []) + (['rtl'] if ar else [])
    liens_css = '\n'.join(f'    <link rel="stylesheet" href="../site/css/{c}.css">' for c in css)
    if m != 'M1':
        liens_css += '\n    <link rel="stylesheet" href="../commun/apparition.css">'
        liens_css += '\n    <link rel="stylesheet" href="motion.css">'
    tete = src_html[:src_html.index('</head>')]
    styles_en_ligne = ''.join('\n    ' + st for st in re.findall(r'<style>.*?</style>', tete, flags=re.S))
    liens_css += styles_en_ligne
    liens_css += '\n    <link rel="stylesheet" href="../commun/maquette.css">'
    scripts = ['../site/js/navigation.js']
    if type_ == 'accueil':
        scripts += ['../site/js/scrolled-effect.js',
                    '../site/js/animations.js' if m == 'M1' else '../commun/apparition.js']
    scripts.append('../commun/maquette.js')
    js = '\n'.join(f'    <script src="{s}" defer></script>' for s in scripts)
    titre = {'accueil': 'Accueil', 'blog': 'Blog', 'article': f'Article {n}'}[type_]
    dir_ = ' dir="rtl"' if ar else ''
    return f'''<!DOCTYPE html>
<html lang="{lang}"{dir_} data-theme="dark" data-motion="{m.lower()}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>WORK-22 · {m} {MAQUETTES[m]["nom"]} · {titre} {lang.upper()}</title>
    <script src="../commun/tete.js"></script>
{liens_css}
</head>
<body>
    {header(src_html, lang, Cible(m, type_, lang, n))}

    <div class="nav-backdrop"></div>
{corps}
{barre(m, type_, lang, n)}
{js}
</body>
</html>
'''


def accueil(lang):
    src = read('index.html' if lang == 'fr' else 'ar/index.html')
    sections = [bloc(src, rf'<section id="{s}"', 'section') for s in ('services', 'approche', 'avantages')]
    return src, sections


def blog(lang):
    d = '' if lang == 'fr' else 'ar/'
    src = read(f'{d}blog/index.html')
    entete = bloc(src, r'<section class="blog-header"', 'section')
    cartes, articles = [], []
    pos = 0
    for n in (1, 2, 3):
        m = re.search(r'<article class="blog-card"', src[pos:])
        carte = bloc(src[pos:], r'<article class="blog-card"', 'article')
        pos += m.start() + len(carte)
        slug = re.search(r'<a href="([^"]+\.html)"', carte).group(1)
        carte = carte.replace(f'href="{slug}"', f'href="{nom_fichier("article", lang, n)}"')
        cartes.append(chemins_images(carte, ''))
        art = read(f'{d}blog/{slug}')
        tete = bloc(art, r'<section class="post-header"', 'section')
        image = bloc(art, r'<picture>\s*<source[^>]*>\s*<img[^>]*class="post-image"', 'picture')
        contenu = art[art.index('<div class="post-content">'):]
        fin_sommaire = contenu.index('</div>', contenu.index('post-sommaire')) + len('</div>')
        suite = contenu[fin_sommaire:]
        coupe = [mm.end() for mm in re.finditer(r'</p>', suite)][2]
        corps_art = '<div class="post-content">' + suite[:coupe] + '\n            </div>'
        articles.append((art, chemins_images(tete, ''), chemins_images(image, ''), chemins_images(corps_art, '')))
    return src, entete, cartes, articles


def main():
    if OUT.exists():
        for p in OUT.iterdir():
            if p.name not in ('.git',) and p.name in ('M1', 'M2', 'M3', 'site', 'commun', 'index.html'):
                shutil.rmtree(p) if p.is_dir() else p.unlink()
    for m in MAQUETTES:
        (OUT / m).mkdir(parents=True, exist_ok=True)
        if m != 'M1':
            shutil.copy(SRC / m / 'motion.css', OUT / m / 'motion.css')
        for lang in LANGS:
            src, sections = accueil(lang)
            corps = '    <main>' + intro(m) + '\n\n    ' + '\n\n    '.join(chemins_images(s, '') for s in sections) + '\n    </main>'
            (OUT / m / nom_fichier('accueil', lang)).write_text(page(m, 'accueil', lang, corps, src), encoding='utf-8')
            bsrc, entete, cartes, articles = blog(lang)
            corps = ('    <main>\n        ' + entete + '\n        <div class="blog-grid">\n            '
                     + '\n            '.join(cartes) + '\n        </div>\n    </main>')
            (OUT / m / nom_fichier('blog', lang)).write_text(page(m, 'blog', lang, corps, bsrc), encoding='utf-8')
            for n, (art, tete, image, contenu) in enumerate(articles, 1):
                corps = (f'    <main>\n        <article>\n            {tete}\n\n            {image}\n\n            {contenu}\n'
                         '        </article>\n    </main>')
                (OUT / m / nom_fichier('article', lang, n)).write_text(page(m, 'article', lang, corps, art, n), encoding='utf-8')

    # Ressources du site (base : main + PR #63)
    for d in ('css', 'js'):
        (OUT / 'site' / d).mkdir(parents=True, exist_ok=True)
    for c in ('fonts', 'styles', 'dark-mode', 'blog', 'rtl'):
        shutil.copy(BASE / 'css' / f'{c}.css', OUT / 'site' / 'css' / f'{c}.css')
    for j in ('navigation', 'animations', 'scrolled-effect'):
        shutil.copy(BASE / 'js' / f'{j}.js', OUT / 'site' / 'js' / f'{j}.js')
    shutil.copytree(BASE / 'fonts', OUT / 'site' / 'fonts', dirs_exist_ok=True,
                    ignore=lambda d, f: [x for x in f if not x.endswith('.woff2')])
    for img in sorted(images):
        cible = OUT / 'site' / 'images' / img
        cible.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(BASE / 'images' / img, cible)
    shutil.copytree(SRC / 'commun', OUT / 'commun', dirs_exist_ok=True)

    # Sommaire
    lignes = []
    for m, c in MAQUETTES.items():
        liens = ' · '.join(f'<a href="{m}/{nom_fichier(t, l)}">{t.capitalize()} {l.upper()}</a>'
                           for l in LANGS for t in ('accueil', 'blog'))
        lignes.append(f'<li><strong>{m} · {c["nom"]}</strong> : {liens}</li>')
    (OUT / 'index.html').write_text(f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow"><title>WORK-22 · Maquettes de mouvement</title>
<style>body{{font:16px/1.6 system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 20px;color:#1a2332}}li{{margin:.6rem 0}}</style>
</head><body><h1>WORK-22 · Maquettes de mouvement M1, M2, M3</h1>
<p>Chaque maquette reprend les vraies sections Services, Approche et Avantages de l'accueil, puis le blog
(3 cartes) et le début de l'article de chaque carte. Barre d'outils en bas : maquette, page, langue, thème,
mouvement réduit, rejouer.</p><ul>{"".join(lignes)}</ul></body></html>
''', encoding='utf-8')
    print(f'{len(images)} images copiées, pages générées dans {OUT}')


main()
