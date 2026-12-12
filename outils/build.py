#!/usr/bin/env python3
"""Génère les maquettes WORK-23 (démo animée dans #approche) à partir des vraies pages.

Usage : python3 build.py <racine du site (origin/main)> <dossier de sortie>

L'en-tête du site, la section #approche et la section #avantages sont extraits
tels quels de index.html et ar/index.html. Le bloc <figure class="agent-demo">
est AJOUTÉ dans #approche, à l'endroit propre à chaque maquette ; rien n'est
retiré. Les CSS, polices et images nécessaires sont copiés dans <sortie>/site/.
La copie de images/icons.svg reçoit ph-pause et ph-play (Phosphor Regular, MIT),
comme le prévoit la spec pour le Build : le dépôt n'est pas modifié.
"""
import html
import re
import shutil
import sys
from pathlib import Path

BASE = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]).resolve()

# Libellés du tableau §5.3 de la spec, mot pour mot.
L = {
    'fr': {
        'titre': "Une demande, de bout en bout",
        'tag': "Exemple",
        'm1': "Demande reçue · 9 h 02",
        't1': "« Bonjour, pourriez-vous me renvoyer la facture de mars ? Je ne la retrouve plus. »",
        'm2': "Classée · demande de document",
        't2': "L'agent retrouve la facture F-0312 et prépare la réponse avec la pièce jointe.",
        'm3': "À valider",
        't3': "« Bonjour, voici la facture de mars en pièce jointe. Bonne journée. »",
        'go': "Valider et envoyer",
        'edit': "Modifier",
        'm4': "Validée d'un clic · 9 h 05",
        'm5': "Envoyée",
        'pied': "Rien n'est parti sans vous",
        'pause': "Mettre la démonstration en pause",
        'play': "Relancer la démonstration",
    },
    'ar': {
        'titre': "طلب واحد، من البداية إلى النهاية",
        'tag': "مثال",
        'm1': "طلب جديد · 9:02",
        't1': "«مرحبًا، هل يمكنكم إرسال فاتورة شهر مارس مرة أخرى؟ لم أعد أجدها.»",
        'm2': "تم التصنيف · طلب مستند",
        't2': "يجد الوكيل الفاتورة F-0312 ويُعدّ الرد مع المرفق.",
        'm3': "بانتظار موافقتك",
        't3': "«مرحبًا، تجدون فاتورة شهر مارس في المرفق. يومًا سعيدًا.»",
        'go': "الموافقة والإرسال",
        'edit': "تعديل",
        'm4': "تمت الموافقة بنقرة واحدة · 9:05",
        'm5': "تم الإرسال",
        'pied': "لم يُرسَل شيء دون موافقتك",
        'pause': "إيقاف العرض مؤقتًا",
        'play': "تشغيل العرض",
    },
}

# Espaces insécables françaises (le site les écrit avec &nbsp;).
def fr_typo(s):
    s = s.replace('« ', '« ').replace(' »', ' »').replace(' ?', ' ?')
    s = s.replace('9 h 0', '9 h 0')
    return s


MAQUETTES = {
    'M1': {
        'nom': "La pièce posée",
        'place': 'entre',
        'resume': "Carte « À valider » centrée entre le texte et les 4 étapes. Les états s'empilent comme un fil de messages.",
    },
    'M2': {
        'nom': "Deux colonnes, le fil",
        'place': 'colonnes',
        'resume': "Le texte à gauche (à droite en arabe), la démo à côté. Un filet chronologique se dessine d'un état à l'autre.",
    },
    'M3': {
        'nom': "L'établi",
        'place': 'bandeau',
        'resume': "Bandeau pleine largeur entre le texte et les étapes : 5 colonnes qui se lisent comme une frise, une barre d'avancement en haut.",
    },
}

ICONES = {
    'ph-pause': 'M200,32H160a16,16,0,0,0-16,16V208a16,16,0,0,0,16,16h40a16,16,0,0,0,16-16V48A16,16,0,0,0,200,32Zm0,176H160V48h40ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Zm0,176H56V48H96Z',
    'ph-play': 'M232.4,114.49,88.32,26.35a16,16,0,0,0-16.2-.3A15.86,15.86,0,0,0,64,39.87V216.13A15.94,15.94,0,0,0,80,232a16.07,16.07,0,0,0,8.36-2.35L232.4,141.51a15.81,15.81,0,0,0,0-27ZM80,215.94V40l143.83,88Z',
}

images = set()


def read(p):
    return (BASE / p).read_text(encoding='utf-8')


def bloc(src, debut_re, balise):
    m = re.search(debut_re, src)
    if not m:
        raise SystemExit(f'introuvable : {debut_re}')
    i, prof = m.start(), 0
    for t in re.finditer(rf'<{balise}\b|</{balise}>', src[i:]):
        prof += -1 if t.group().startswith('</') else 1
        if prof == 0:
            return src[i:i + t.end()]
    raise SystemExit(f'non fermé : {debut_re}')


def chemins(fragment):
    def rep(m):
        chemin = m.group(2)
        images.add(chemin.split('#')[0])
        return m.group(1) + '../site/images/' + chemin
    return re.sub(r'((?:src|srcset|href)="|, )(?:\.\./|/)?images/([^" ,]+)', rep, fragment)


def demo(lang):
    t = {k: html.escape(v, quote=False) for k, v in L[lang].items()}
    if lang == 'fr':
        t = {k: fr_typo(v) for k, v in t.items()}
    ico = '../site/images/icons.svg'
    return f'''
        <!-- Démonstration : une demande traitée de bout en bout (exemple fictif) -->
        <figure class="agent-demo" aria-labelledby="agent-demo-titre" data-step="5">
            <div class="agent-demo__head">
                <h3 id="agent-demo-titre" class="agent-demo__title">{t['titre']}</h3>
                <span class="agent-demo__tag">{t['tag']}</span>
            </div>
            <ol class="agent-demo__steps">
                <li class="agent-demo__step is-in"><span class="agent-demo__meta">{t['m1']}</span><span class="agent-demo__text">{t['t1']}</span></li>
                <li class="agent-demo__step is-work"><span class="agent-demo__meta">{t['m2']}</span><span class="agent-demo__text">{t['t2']}</span></li>
                <li class="agent-demo__step is-draft"><span class="agent-demo__meta">{t['m3']}</span><span class="agent-demo__text">{t['t3']}</span><span class="agent-demo__actions" aria-hidden="true"><span class="is-go">{t['go']}</span><span>{t['edit']}</span></span></li>
                <li class="agent-demo__step is-done"><span class="agent-demo__meta">{t['m4']}</span></li>
                <li class="agent-demo__step is-done"><span class="agent-demo__meta">{t['m5']}</span></li>
            </ol>
            <div class="agent-demo__foot">
                <span class="agent-demo__ok">{t['pied']}</span>
                <button type="button" class="agent-demo__toggle" aria-pressed="false" aria-label="{t['pause']}" data-label-pause="{t['pause']}" data-label-play="{t['play']}" hidden>
                    <svg class="icon icon-pause" aria-hidden="true" focusable="false"><use href="{ico}#ph-pause"></use></svg>
                    <svg class="icon icon-play" aria-hidden="true" focusable="false"><use href="{ico}#ph-play"></use></svg>
                </button>
            </div>
        </figure>
'''


def inserer(section, lang, place):
    """Ajoute la figure ; aucune ligne existante n'est modifiée ni retirée."""
    fig = demo(lang)
    texte = bloc(section, r'<div class="approach-text', 'div')
    if place in ('entre', 'bandeau'):
        # entre .approach-text et .approach-steps
        return section.replace(texte, texte + '\n' + fig, 1)
    if place == 'colonnes':
        # même emplacement dans le HTML ; demo.css place la figure à côté du texte
        return section.replace(texte, texte + '\n' + fig, 1)
    raise SystemExit(place)


def page(lang, mq, conf):
    src = read('index.html' if lang == 'fr' else 'ar/index.html')
    tete = re.search(r'<html[^>]*>', src).group()
    style = re.search(r'<style>.*?</style>', src, re.S).group()  # poignée de main, tel quel
    header = bloc(src, r'<header\b', 'header')
    approche = bloc(src, r'<section id="approche"', 'section')
    avantages = bloc(src, r'<section id="avantages"', 'section')
    # liens de navigation neutralisés (la maquette n'a que ces sections)
    header = re.sub(r'href="(?!#)[^"]*"', 'href="#"', header.replace('/images/icons.svg', 'images/icons.svg'))
    approche = inserer(approche, lang, conf['place'])
    corps = chemins(header + '\n\n    <main>\n    ' + approche + '\n\n    ' + avantages + '\n    </main>')
    rtl = '\n    <link rel="stylesheet" href="../site/css/rtl.css">' if lang == 'ar' else ''
    autre = 'ar' if lang == 'fr' else 'fr'
    titre = f'WORK-23 · {mq} {conf["nom"]} · {lang.upper()}'
    tete = tete.replace('data-theme="dark"', f'data-theme="dark" data-maquette="{mq}"')
    return f'''<!DOCTYPE html>
{tete}
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex, nofollow">
    <title>{html.escape(titre)}</title>
    <script src="../commun/tete.js"></script>
    <link rel="stylesheet" href="../site/css/fonts.css">
    <link rel="stylesheet" href="../site/css/styles.css">
    <link rel="stylesheet" href="../site/css/dark-mode.css">{rtl}
    {style}
    <!-- Proposé pour le Build : css/demo.css (= ce fichier) -->
    <link rel="stylesheet" href="demo.css">
    <link rel="stylesheet" href="../commun/maquette.css">
</head>
<body>
{corps}

    <nav class="mq-barre" aria-label="Maquettes" data-lang="{lang}" data-autre="{autre}"></nav>
    <script src="../site/js/animations.js" defer></script>
    <!-- Proposé pour le Build : js/demo.js (= ce fichier) -->
    <script src="../commun/demo.js" defer></script>
    <script src="../commun/maquette.js" defer></script>
</body>
</html>
'''


def main():
    for mq, conf in MAQUETTES.items():
        for lang in ('fr', 'ar'):
            (OUT / mq / f'{lang}.html').write_text(page(lang, mq, conf), encoding='utf-8')
    site = OUT / 'site'
    for d in ('css', 'images', 'fonts', 'js'):
        (site / d).mkdir(parents=True, exist_ok=True)
    for f in ('fonts.css', 'styles.css', 'dark-mode.css', 'rtl.css'):
        shutil.copy(BASE / 'css' / f, site / 'css' / f)
    shutil.copy(BASE / 'js' / 'animations.js', site / 'js' / 'animations.js')
    for f in (BASE / 'fonts').glob('*.woff2'):
        shutil.copy(f, site / 'fonts' / f.name)
    for img in sorted(images):
        if img == 'icons.svg':
            continue
        shutil.copy(BASE / 'images' / img, site / 'images' / img)
    sprite = (BASE / 'images' / 'icons.svg').read_text(encoding='utf-8')
    ajout = ''.join(f'  <symbol id="{k}" viewBox="0 0 256 256"><path d="{v}"/></symbol>\n' for k, v in ICONES.items())
    avant, fin, apres = sprite.rpartition('</svg>')
    sprite = avant + ajout + fin + apres
    (site / 'images' / 'icons.svg').write_text(sprite, encoding='utf-8')
    print('images copiées :', len(images))


main()
