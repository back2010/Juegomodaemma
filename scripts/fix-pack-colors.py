#!/usr/bin/env python3
"""
Recalcula el color representativo de cada variante de un paquete ya convertido (usa los WebP de
public/packs/<id>) y garantiza que dentro de cada grupo no haya dos variantes con el mismo hex
(el juego identifica la variante por su hex). Uso: python3 scripts/fix-pack-colors.py <id>
"""
import json
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module

bp = import_module('build-pack')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def color_of(paths):
    px = []
    for p in paths:
        a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float64)
        m = a[..., 3] > 60
        if m.any():
            px.append(a[..., :3][m])
    if not px:
        return None
    rgb = np.concatenate(px)
    _, s, _ = bp.rgb2hsv((rgb / 255)[None])
    s = s[0]
    top = rgb[s >= np.quantile(s, 0.6)] if len(s) > 20 else rgb
    return '#%02x%02x%02x' % tuple(int(x) for x in top.mean(0))


def main():
    pid = sys.argv[1]
    mpath = os.path.join(ROOT, 'src', 'packs', pid, 'manifest.json')
    m = json.load(open(mpath))
    changed = 0
    for cat, groups in m['categories'].items():
        for g in groups:
            seen = set()
            for v in g['variants']:
                if not v['id'].startswith('s'):  # los tonos de piel ya tienen su hex exacto
                    h = color_of([os.path.join(ROOT, 'public', 'packs', pid, f) for f in v['files'].values()])
                    if h and h != v['hex']:
                        v['hex'] = h
                        changed += 1
                        if not v['id'].startswith('c-'):
                            v['tags'] = bp.color_tags(h)
                # hex único dentro del grupo
                r, gg, b = (int(v['hex'][i:i + 2], 16) for i in (1, 3, 5))
                while v['hex'] in seen:
                    b = (b + 1) % 256
                    v['hex'] = '#%02x%02x%02x' % (r, gg, b)
                seen.add(v['hex'])
    # Cajas de miniatura más ajustadas: solo píxeles visibles (alpha > 60), sin brillos tenues.
    bx, by, bw, bh = m['box']
    for groups in m['categories'].values():
        for g in groups:
            x0 = y0 = 10 ** 9
            x1 = y1 = -1
            sc = None
            for v in g['variants'][:3]:
                for f in v['files'].values():
                    im = Image.open(os.path.join(ROOT, 'public', 'packs', pid, f)).convert('RGBA')
                    sc = im.width / bw
                    a = np.asarray(im)[..., 3] > 60
                    ys, xs = np.nonzero(a)
                    if len(xs):
                        x0, y0 = min(x0, xs.min()), min(y0, ys.min())
                        x1, y1 = max(x1, xs.max()), max(y1, ys.max())
            if x1 >= 0 and sc:
                g['bbox'] = [round(bx + x0 / sc), round(by + y0 / sc), round((x1 - x0 + 1) / sc), round((y1 - y0 + 1) / sc)]
    json.dump(m, open(mpath, 'w'), ensure_ascii=False, indent=1)
    print('variantes actualizadas:', changed)


if __name__ == '__main__':
    main()
