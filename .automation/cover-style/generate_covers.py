#!/usr/bin/env python3
"""Génère les couvertures du blog dans le style validé (Nano Banana 3, WORK-25).

Une couverture par slug de subjects.json : style-prompt.md + sujet + reference.webp
envoyés à gemini-nano-banana-3, image réduite en 1 600×900 (jamais agrandie),
JPEG qualité 85, puis WebP 480/800/1200 via generate_image_variants() de publish.py.

  python3 .automation/cover-style/generate_covers.py --dry-run
  python3 .automation/cover-style/generate_covers.py --only cout-saisie-manuelle

La clé est lue dans GOOGLE_AI_STUDIO_API_KEY et envoyée en en-tête, jamais affichée.
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import re
import sys
import urllib.error
import urllib.request
from io import BytesIO
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
BLOG_IMAGES = ROOT / 'images' / 'blog'
MODEL = 'gemini-nano-banana-3'
URL = f'https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent'
SIZE = (1600, 900)


def style_prompt() -> str:
    text = (HERE / 'style-prompt.md').read_text(encoding='utf-8')
    return re.search(r'```text\n(.*?)```', text, re.DOTALL).group(1).strip()


def call_api(prompt: str, key: str, image_size: str | None) -> bytes:
    config = {'aspectRatio': '16:9', **({'imageSize': image_size} if image_size else {})}
    ref = base64.b64encode((HERE / 'reference.webp').read_bytes()).decode()
    body = {'contents': [{'parts': [{'text': prompt},
                                    {'inline_data': {'mime_type': 'image/webp', 'data': ref}}]}],
            'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': config}}
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={
        'Content-Type': 'application/json', 'x-goog-api-key': key})
    with urllib.request.urlopen(req, timeout=240) as resp:
        data = json.load(resp)
    for part in data.get('candidates', [{}])[0].get('content', {}).get('parts', []):
        inline = part.get('inlineData') or part.get('inline_data')
        if inline and inline.get('data'):
            return base64.b64decode(inline['data'])
    raise RuntimeError('réponse sans image')


def generate(slug: str, prompt: str, key: str) -> None:
    from PIL import Image, ImageOps
    sys.path.insert(0, str(ROOT / '.automation'))
    from publish import generate_image_variants
    try:
        raw = call_api(prompt, key, '2K')
    except urllib.error.HTTPError as exc:
        if exc.code != 400:
            raise
        raw = call_api(prompt, key, None)  # taille 2K refusée : taille par défaut
    with Image.open(BytesIO(raw)) as img:
        if img.width < SIZE[0]:
            raise RuntimeError(f'image trop petite ({img.width} px de large, 1600 requis)')
        cover = ImageOps.fit(img.convert('RGB'), SIZE, Image.LANCZOS)
    target = BLOG_IMAGES / f'img-{slug}.jpg'
    cover.save(target, 'JPEG', quality=85, optimize=True, progressive=True)
    generate_image_variants(target)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('--only', action='append', default=[], metavar='SLUG')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    subjects = json.loads((HERE / 'subjects.json').read_text(encoding='utf-8'))
    unknown = sorted(set(args.only) - set(subjects))
    if unknown:
        print(f'slug inconnu : {", ".join(unknown)}', file=sys.stderr)
        return 2
    slugs = args.only or list(subjects)
    key = os.environ.get('GOOGLE_AI_STUDIO_API_KEY', '')
    if not key and not args.dry_run:
        print('variable GOOGLE_AI_STUDIO_API_KEY absente', file=sys.stderr)
        return 2
    style, failures = style_prompt(), []
    for slug in slugs:
        prompt = f'{style}\n{subjects[slug]}'
        if args.dry_run:
            print(f'== {slug}\n{prompt}\n-> {BLOG_IMAGES / f"img-{slug}.jpg"} (+ -480/-800/-1200.webp)\n')
            continue
        try:
            generate(slug, prompt, key)
            print(f'ok : {slug}')
        except urllib.error.HTTPError as exc:
            failures.append(slug)
            print(f'échec : {slug} (HTTP {exc.code})', file=sys.stderr)
        except (urllib.error.URLError, TimeoutError, RuntimeError, OSError) as exc:
            failures.append(slug)
            print(f'échec : {slug} ({type(exc).__name__} : {str(exc)[:120]})', file=sys.stderr)
    if failures:
        print(f'{len(failures)} échec(s) : relancer avec --only {" --only ".join(failures)}', file=sys.stderr)
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
