#!/usr/bin/env python3
"""
Convierte una carpeta de fondos ilustrados (PNG/JPG) en recursos del juego.

Uso:
  python3 scripts/build-backgrounds.py <carpeta con imágenes> <id del paquete>

Genera:
  public/packs/<id>/<nombre>.webp        (lado mayor 1800 px; se ve nítido a pantalla completa en iPad)
  public/packs/<id>/thumbs/<nombre>.webp (miniatura 360 px para los selectores)
  src/packs/<id>/manifest.json           ([{id, file, thumb, w, h}] en orden alfabético)
"""
import json
import os
import re
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def slug(name):
    base = os.path.splitext(name)[0]
    base = re.sub(r'^\d+[_\-\s]*', '', base)  # quita el número inicial "01_"
    base = re.sub(r'(?<!^)(?=[A-Z])', '-', base)  # PalaceEntrance -> Palace-Entrance
    return re.sub(r'[^a-z0-9]+', '-', base.lower()).strip('-') or 'fondo'


def main():
    src, pack_id = sys.argv[1], sys.argv[2]
    out_img = os.path.join(ROOT, 'public', 'packs', pack_id)
    out_man = os.path.join(ROOT, 'src', 'packs', pack_id)
    os.makedirs(os.path.join(out_img, 'thumbs'), exist_ok=True)
    os.makedirs(out_man, exist_ok=True)
    items, seen = [], set()
    for f in sorted(os.listdir(src)):
        if not f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
            continue
        sid = slug(f)
        while sid in seen:
            sid += '-2'
        seen.add(sid)
        im = Image.open(os.path.join(src, f)).convert('RGB')
        w, h = im.size
        k = min(1.0, 1800 / max(w, h))
        big = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
        big.save(os.path.join(out_img, f'{sid}.webp'), 'WEBP', quality=82, method=4)
        t = 360 / max(w, h)
        im.resize((round(w * t), round(h * t)), Image.LANCZOS).save(os.path.join(out_img, 'thumbs', f'{sid}.webp'), 'WEBP', quality=80)
        items.append({'id': f'bgp-{sid}', 'file': f'{sid}.webp', 'thumb': f'thumbs/{sid}.webp', 'w': big.width, 'h': big.height})
        print('ok', f, '->', sid, big.size)
    with open(os.path.join(out_man, 'manifest.json'), 'w') as fh:
        json.dump({'id': pack_id, 'backgrounds': items}, fh, ensure_ascii=False, indent=1)
    print(f'{len(items)} fondos')


if __name__ == '__main__':
    main()
