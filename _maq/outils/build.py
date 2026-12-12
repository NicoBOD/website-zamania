#!/usr/bin/env python3
"""Construit les maquettes WORK-20 à partir des accueils FR et AR d'origin/main.

Usage : python3 outils/build.py <racine du site (origin/main)> <dossier des maquettes>
Seuls les en-têtes de section changent dans le balisage ; tout le reste (textes,
mascotte, poignée de main, phrase « La bonne question en 2026… », chiffres) est
recopié tel quel. Les effets sont retirés par commun/effets.css + <M>/variante.css.
"""
import re, sys, pathlib

site, out = map(pathlib.Path, sys.argv[1:3])

# Sections numérotées en M1 (les « chapitres » de l'offre) ; Pour qui, Blog et FAQ restent en titre seul.
INDEX = {
    'fr': {'services': ('01', 'Nos services IA'), 'approche': ('02', 'Notre approche'),
           'avantages': ('03', 'Avantages clients'), 'cas-usage': ('04', "Cas d'usage concrets")},
    'ar': {'services': ('01', 'خدمات الذكاء الاصطناعي'), 'approche': ('02', 'منهجيتنا'),
           'avantages': ('03', 'مزايا العملاء'), 'cas-usage': ('04', 'أمثلة واقعية')},
}
SECTIONS = ['pour-qui', 'services', 'approche', 'avantages', 'cas-usage', 'blog-preview', 'faq']
LABEL = re.compile(r'\s*<div class="section-label">[^<]*</div>')


def transform_header(html, sid, fn):
    m = re.search(r'<section id="%s"' % re.escape(sid), html)
    if not m:
        return html
    h = re.compile(r'<div class="section-header([^"]*)">').search(html, m.end())
    # fin de l'en-tête : premier </div> de même niveau (les en-têtes ne contiennent qu'un div imbriqué : la poignée de main)
    depth, i = 1, h.end()
    while depth:
        o, c = html.find('<div', i), html.find('</div>', i)
        if o != -1 and o < c:
            depth, i = depth + 1, o + 4
        else:
            depth, i = depth - 1, c + 6
    block = html[h.start():i]
    return html[:h.start()] + fn(block) + html[i:]


def page(lang, M):
    src = (site / ('index.html' if lang == 'fr' else 'ar/index.html')).read_text(encoding='utf-8')
    for sid in SECTIONS:
        def fn(block, sid=sid):
            block = block.replace('class="section-header', f'data-entete="{sid}" class="section-header', 1)
            if M == 'M1' and sid in INDEX[lang]:
                num, txt = INDEX[lang][sid]
                return LABEL.sub(f'\n            <p class="section-index"><span class="section-index-num">{num}</span><span class="section-index-txt">{txt}</span></p>', block, count=1)
            return LABEL.sub('', block, count=1)
        src = transform_header(src, sid, fn)
    base = '/' if lang == 'fr' else '/ar/'
    src = src.replace('data-theme="dark">', f'data-theme="dark" data-maquette="{M}">', 1)
    src = re.sub(r'<head>', f'<head>\n    <base href="{base}">\n    <meta name="robots" content="noindex, nofollow">\n    <script src="/_maq/commun/tete.js"></script>', src, count=1)
    src = src.replace('</head>', '    <!-- Proposé pour le Build : commun/effets.css + ' + M + '/variante.css → css/styles.css, dark-mode.css, rtl.css -->\n'
                      '    <link rel="stylesheet" href="/_maq/commun/effets.css">\n'
                      f'    <link rel="stylesheet" href="/_maq/{M}/variante.css">\n'
                      '    <link rel="stylesheet" href="/_maq/commun/maquette.css">\n</head>', 1)
    src = src.replace('</body>', f'<nav class="mq-barre" data-lang="{lang}" aria-label="Maquettes"></nav>\n<script src="/_maq/commun/maquette.js"></script>\n</body>', 1)
    (out / M / f'{lang}.html').write_text(src, encoding='utf-8')


for M in ('M1', 'M2', 'M3'):
    for lang in ('fr', 'ar'):
        page(lang, M)
print('ok')
