#!/usr/bin/env python3
"""Couverture de blog de secours, dessinée en local dans la charte (DESIGN.md).

Utilisée par publish.py --cover-fallback quand images/blog/img-<slug>.jpg
manque (par exemple après l'échec de l'API d'image). L'image fait
1 600 x 900 px et ne contient aucun texte : fond bleu nuit à plat, arcs
concentriques or fins tirés du slug, pictogramme Phosphor du thème en or
clair, centré (entier dans un recadrage 4:3 ou 1,91:1).

Le rendu est déterministe : même slug et même thème, mêmes pixels.

Usage :
    python3 .automation/cover.py <slug> [--theme T] [--text "titre"] [--out chemin.jpg] [--force]
"""

from __future__ import annotations

import argparse
import hashlib
import math
import random
import re
import sys
from pathlib import Path

from zamania_topic_guard import THEME_PATTERNS, detect_theme_families

NIGHT_BLUE = (0x1a, 0x23, 0x32)
GOLD = (0xc9, 0xa0, 0x5f)
GOLD_LIGHT = (0xe8, 0xd4, 0xb0)
SIZE = (1600, 900)
ASSETS = Path(__file__).resolve().parent / 'cover-assets'
THEMES = (*THEME_PATTERNS, 'default')

ICON_SIZE = 300          # côté du carré du pictogramme (grille Phosphor comprise)
ICON_MARGIN = 60         # aucune ligne du motif à moins de 60 px du pictogramme
LINE_WIDTH = 2
PATTERN_ALPHA = 77       # 30 % d'opacité (plafond de la spec : 35 %)
SUPERSAMPLE = 2          # dessin en 2x puis réduction : traits lissés, sans flou
SLUG_RE = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')


class CoverError(SystemExit):
    def __init__(self, message: str):
        super().__init__(f'ERREUR : {message}')


def pick_theme(slug: str, text: str = '') -> str:
    """Première famille de THEME_PATTERNS détectée dans le slug et le texte, sinon 'default'."""
    found = detect_theme_families(slug.replace('-', ' ') + ' ' + text)
    return next((family for family in THEME_PATTERNS if family in found), 'default')


def _icon_path(theme: str) -> Path:
    path = ASSETS / f'{theme}.png'
    if theme in THEMES and path.is_file():
        return path
    default = ASSETS / 'default.png'
    if not default.is_file():
        raise FileNotFoundError(f'pictogramme de secours introuvable : {default}')
    return default


def _arcs(image_module, draw_module, rng: random.Random):
    """Arcs concentriques or autour d'un centre tiré du slug, hors de la zone du pictogramme."""
    s = SUPERSAMPLE
    width, height = SIZE
    layer = image_module.new('RGBA', (width * s, height * s), (0, 0, 0, 0))
    draw = draw_module.Draw(layer)
    corner_x, corner_y = rng.choice([(0, 0), (width, 0), (0, height), (width, height)])
    cx = corner_x + rng.uniform(-220, 220)
    cy = corner_y + rng.uniform(-180, 180)
    step = rng.uniform(26, 40)
    offset = rng.uniform(0, step)
    # Zone interdite : carré du pictogramme élargi de la marge, au centre de l'image.
    half = ICON_SIZE / 2 + ICON_MARGIN
    x0, x1 = width / 2 - half, width / 2 + half
    y0, y1 = height / 2 - half, height / 2 + half
    near = math.hypot(max(x0 - cx, 0, cx - x1), max(y0 - cy, 0, cy - y1))
    far = max(math.hypot(x - cx, y - cy) for x in (x0, x1) for y in (y0, y1))
    reach = max(math.hypot(x - cx, y - cy) for x in (0, width) for y in (0, height))
    color = (*GOLD, PATTERN_ALPHA)
    radius = offset + step
    while radius < reach:
        # Garde de 2 traits : épaisseur du trait et lissage de la réduction.
        if radius + 2 * LINE_WIDTH < near or radius - 2 * LINE_WIDTH > far:
            box = [(cx - radius) * s, (cy - radius) * s, (cx + radius) * s, (cy + radius) * s]
            draw.ellipse(box, outline=color, width=LINE_WIDTH * s)
        radius += step
    return layer.resize(SIZE, image_module.BOX)  # moyenne exacte : aucun dépassement d'opacité


def generate_cover(slug: str, theme: str, out_path: Path) -> Path:
    """Dessine la couverture JPEG 1 600 x 900 de `slug` et renvoie son chemin."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        raise CoverError('Pillow est requis pour générer la couverture de secours : '
                         'pip install Pillow')
    out_path = Path(out_path)
    icon_file = _icon_path(theme)
    rng = random.Random(int(hashlib.sha256(slug.encode('utf-8')).hexdigest(), 16))

    cover = Image.new('RGBA', SIZE, (*NIGHT_BLUE, 255))
    cover.alpha_composite(_arcs(Image, ImageDraw, rng))

    with Image.open(icon_file) as icon:
        alpha = icon.convert('RGBA').getchannel('A').resize((ICON_SIZE, ICON_SIZE), Image.LANCZOS)
    glyph = Image.new('RGBA', (ICON_SIZE, ICON_SIZE), (*GOLD_LIGHT, 255))
    glyph.putalpha(alpha)
    cover.alpha_composite(glyph, ((SIZE[0] - ICON_SIZE) // 2, (SIZE[1] - ICON_SIZE) // 2))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    cover.convert('RGB').save(out_path, 'JPEG', quality=85, optimize=True, progressive=True)
    return out_path


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter,
        add_help=False)
    parser.add_argument('-h', '--help', action='help', help='affiche cette aide et quitte')
    parser.add_argument('slug', help="slug de l'article (kebab-case ascii)")
    parser.add_argument('--theme', default=None,
                        help=f"thème imposé ({', '.join(THEMES)}) ; défaut : déduit du slug et de --text")
    parser.add_argument('--text', default='', help='texte complémentaire pour déduire le thème (titre)')
    parser.add_argument('--out', type=Path, default=None,
                        help='fichier JPEG de sortie (défaut : images/blog/img-<slug>.jpg du site)')
    parser.add_argument('--force', action='store_true', help='réécrit le fichier de sortie s\'il existe')
    args = parser.parse_args()
    if not SLUG_RE.match(args.slug):
        raise CoverError(f'slug invalide "{args.slug}" (attendu : kebab-case ascii)')

    out = args.out or Path(__file__).resolve().parent.parent / 'images' / 'blog' / f'img-{args.slug}.jpg'
    if out.exists() and not args.force:
        raise CoverError(f'{out} existe déjà : utiliser --force pour le réécrire')
    theme = args.theme or pick_theme(args.slug, args.text)
    used = _icon_path(theme).stem
    path = generate_cover(args.slug, theme, out)
    print(f'thème : {used}' + ('' if used == theme else f' (repli, « {theme} » inconnu)'))
    print(f'fichier : {path}')
    print(f'poids : {path.stat().st_size / 1000:.1f} Ko')
    return 0


if __name__ == '__main__':
    sys.exit(main())
