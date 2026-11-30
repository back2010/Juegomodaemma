#!/usr/bin/env python3
"""
Convierte un paquete de sprites por capas (formato igrastudios: todas las capas en un lienzo
común, carpetas por categoría, archivos `<nombre>-<grupo>_<variante>[_back|_front].png`)
en recursos optimizados para el juego.

Uso:
  python3 scripts/build-pack.py <carpeta Sprites> <id del paquete> [--scale 0.6] [--no-recolor] [--no-skin] [--jobs N]

La carpeta puede traer subcarpetas por categoría o todos los archivos juntos (se agrupan por prefijo).

Genera:
  public/packs/<id>/<categoria>/<archivo>.webp   (recortados al área común y escalados)
  src/packs/<id>/manifest.json                    (grupos, variantes, color, cajas)

Además crea variantes de color (rojo, rosa, amarillo, verde, naranja, turquesa) para la ropa y
accesorios, y tonos de piel adicionales para el cuerpo.
"""
import colorsys
import json
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Categorías a las que se les generan colores extra (hue, multiplicador sat, mult. brillo, sat mínima).
RECOLOR = {
    'rojo': (355, 1.1, 0.95, 0.6), 'rosa': (330, 1.0, 1.05, 0.45), 'amarillo': (48, 1.2, 1.25, 0.7),
    'verde': (130, 1.0, 0.95, 0.5), 'naranja': (25, 1.15, 1.1, 0.65), 'turquesa': (178, 1.0, 1.0, 0.5),
}
RECOLOR_CATS = {'Dresses', 'Capes', 'Veils', 'Hats', 'Shoes', 'Gloves', 'Girdles', 'Necklaces', 'Earrings',
                'Bracelets', 'Underwear'}
HAIR_RECOLOR = {'rosa': (330, 1.3, 1.0, 0.5), 'turquesa': (178, 1.2, 1.0, 0.45), 'pelirrojo': (14, 1.4, 0.85, 0.6),
                'morado': (275, 1.2, 0.95, 0.45)}
EXTRA_SKIN = ['#c98a5c', '#9a5f39', '#6b3e24']

# Prefijo de archivo -> categoría (para paquetes que vienen sin subcarpetas).
PREFIX_CAT = {
    'body': 'Bodies', 'underwear': 'Underwear', 'dress': 'Dresses', 'muslimdress': 'Dresses', 'swimsuit': 'Swimsuits',
    'top': 'Tops', 'skirt': 'Skirts', 'shorts': 'Shorts', 'leggings': 'Leggings', 'socks': 'Socks', 'stockings': 'Stockings',
    'jacket': 'Jackets', 'coat': 'Coats', 'cape': 'Capes', 'scarf': 'Scarves', 'belt': 'Belts', 'girdle': 'Girdles',
    'gloves': 'Gloves', 'shoes': 'Shoes', 'hat': 'Hats', 'hijab': 'Hijabs', 'veil': 'Veils', 'glasses': 'Glasses',
    'earrings': 'Earrings', 'necklace': 'Necklaces', 'bracelet_left': 'Bracelets', 'bracelet_right': 'Bracelets',
    'bracelet': 'Bracelets', 'backpack': 'Backpacks', 'shoulder_left': 'ShoulderBags', 'shoulder_right': 'ShoulderBags',
    'in_hand_left': 'InHandLeft', 'in_hand_right': 'InHandRight', 'hair': 'Hair', 'eyes': 'Eyes', 'irises': 'Irises',
    'eyebrows': 'Eyebrows', 'lips': 'Lips', 'cheeks': 'Cheeks',
}

NAME_RE = re.compile(r'^(?P<name>[a-z_]+)-(?P<group>\d+)_(?P<var>\d+)(?:_(?P<part>back|front))?\.png$')


# ---------- color ----------
def rgb2hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a[..., :3].max(-1)
    mn = a[..., :3].min(-1)
    d = mx - mn
    h = np.zeros_like(mx)
    m = d > 1e-6
    rr = (mx == r) & m
    gg = (mx == g) & m & ~rr
    bb = m & ~rr & ~gg
    h[rr] = ((g - b)[rr] / d[rr]) % 6
    h[gg] = ((b - r)[gg] / d[gg]) + 2
    h[bb] = ((r - g)[bb] / d[bb]) + 4
    return h / 6, np.where(mx > 0, d / np.maximum(mx, 1e-6), 0), mx


def hsv2rgb(h, s, v):
    i = np.floor(h * 6) % 6
    f = h * 6 - np.floor(h * 6)
    p, q, t = v * (1 - s), v * (1 - f * s), v * (1 - (1 - f) * s)
    out = np.zeros(h.shape + (3,))
    for k, (R, G, B) in enumerate([(v, t, p), (q, v, p), (p, v, t), (p, q, v), (t, p, v), (v, p, q)]):
        m = i == k
        out[m, 0], out[m, 1], out[m, 2] = R[m], G[m], B[m]
    return out


def recolor(im, hue, sat_mul, val_mul, min_sat):
    a = np.asarray(im.convert('RGBA')).astype(np.float64) / 255
    h, s, v = rgb2hsv(a)
    sel = s > 0.08  # solo zonas con color (respeta blancos, brillos y contornos neutros)
    h2 = np.where(sel, hue / 360, h)
    s2 = np.where(sel, np.clip(np.maximum(s * sat_mul, min_sat), 0, 1), s)
    v2 = np.where(sel, np.clip(v * val_mul, 0, 1), v)
    rgb = hsv2rgb(h2, s2, v2)
    return Image.fromarray((np.dstack([rgb, a[..., 3]]) * 255).round().astype(np.uint8), 'RGBA')


def reskin(im, base_hex, target_hex):
    a = np.asarray(im.convert('RGBA')).astype(np.float64) / 255
    w = np.array([.299, .587, .114])
    t = np.array([int(target_hex[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    b = np.array([int(base_hex[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    ratio = np.clip((a[..., :3] @ w) / (b @ w), 0, 1.3)[..., None]
    rgb = np.clip(t * ratio, 0, 1)
    return Image.fromarray((np.dstack([rgb, a[..., 3]]) * 255).round().astype(np.uint8), 'RGBA')


def dominant(im):
    a = np.asarray(im.convert('RGBA').resize((256, 256))).astype(np.float64)
    m = a[..., 3] > 200
    if not m.any():
        return '#cccccc', 0.0
    rgb = a[..., :3][m]
    h, s, v = rgb2hsv((rgb / 255)[None])
    # color representativo: promedio de los píxeles más saturados (evita lavar el color con brillos)
    sat = s[0]
    top = rgb[sat >= np.quantile(sat, 0.5)] if len(sat) > 20 else rgb
    c = top.mean(0)
    return '#%02x%02x%02x' % tuple(int(x) for x in c), float(sat.mean())


def color_tags(hexc):
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, l, s = colorsys.rgb_to_hls(r, g, b)
    deg = h * 360
    if l > 0.82 and s < 0.5:
        return ['blanco']
    if l < 0.16:
        return ['negro']
    if s < 0.18:
        return ['blanco'] if l > 0.6 else ['negro']
    if 12 <= deg < 45 and l < 0.42:
        return ['cafe']
    if deg >= 345 or deg < 12:
        return ['rojo'] if l < 0.62 else ['rosa']
    if deg < 40:
        return ['naranja']
    if deg < 68:
        return ['amarillo']
    if deg < 165:
        return ['verde']
    if deg < 190:
        return ['azul', 'verde']
    if deg < 252:
        return ['azul']
    if deg < 292:
        return ['morado']
    return ['rosa']


# ---------- proceso ----------
def main():
    src, pack_id = sys.argv[1], sys.argv[2]
    scale = float(sys.argv[sys.argv.index('--scale') + 1]) if '--scale' in sys.argv else 0.6
    out_img = os.path.join(ROOT, 'public', 'packs', pack_id)
    out_man = os.path.join(ROOT, 'src', 'packs', pack_id)
    os.makedirs(out_man, exist_ok=True)

    # 1) Inventario y área común
    files = []
    entries = sorted(os.listdir(src))
    if any(os.path.isdir(os.path.join(src, e)) for e in entries):
        for cat in entries:
            d = os.path.join(src, cat)
            if not os.path.isdir(d):
                continue
            for f in sorted(os.listdir(d)):
                m = NAME_RE.match(f)
                if m:
                    files.append((cat, f, m.groupdict()))
    else:  # todo junto: la categoría sale del prefijo
        for f in entries:
            m = NAME_RE.match(f)
            if m:
                files.append((PREFIX_CAT.get(m['name'], m['name'].capitalize() + 's'), f, m.groupdict()))
    def path_of(cat, f):
        p = os.path.join(src, cat, f)
        return p if os.path.exists(p) else os.path.join(src, f)
    box = [10 ** 9, 10 ** 9, 0, 0]
    bboxes = {}
    for cat, f, _ in files:
        bb = Image.open(path_of(cat, f)).getbbox()
        bboxes[(cat, f)] = bb
        if bb:
            box = [min(box[0], bb[0]), min(box[1], bb[1]), max(box[2], bb[2]), max(box[3], bb[3])]
    pad = 12
    box = [max(0, box[0] - pad), max(0, box[1] - pad), box[2] + pad, box[3] + pad]
    bw, bh = box[2] - box[0], box[3] - box[1]
    ow, oh = round(bw * scale), round(bh * scale)

    def save(im, rel):
        p = os.path.join(out_img, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        im.crop(tuple(box)).resize((ow, oh), Image.LANCZOS).save(p, 'WEBP', quality=86, method=4)
        return rel

    # 2) Agrupar: categoría → grupo → variante → partes
    groups = {}
    for cat, f, g in files:
        key = (cat, f"{g['name']}-{g['group']}")
        part = g['part'] or 'main'
        groups.setdefault(key, {}).setdefault(g['var'], {})[part] = f

    manifest = {'id': pack_id, 'box': [box[0], box[1], bw, bh], 'canvas': 2048, 'categories': {}}
    for (cat, gname), variants in sorted(groups.items()):
        entry = {'group': gname, 'variants': [], 'bbox': None}
        gb = [10 ** 9, 10 ** 9, 0, 0]
        best = None
        for vid in sorted(variants, key=int):
            parts = variants[vid]
            imgs = {p: Image.open(path_of(cat, fn)).convert('RGBA') for p, fn in parts.items()}
            for p, fn in parts.items():
                bb = bboxes[(cat, fn)]
                if bb:
                    gb = [min(gb[0], bb[0]), min(gb[1], bb[1]), max(gb[2], bb[2]), max(gb[3], bb[3])]
            main_img = imgs.get('main') or imgs.get('front') or imgs.get('back')
            hexc, sat = dominant(main_img)
            rel = {p: save(im, f"{cat.lower()}/{gname}_{vid}{'' if p == 'main' else '_' + p}.webp") for p, im in imgs.items()}
            entry['variants'].append({'id': vid, 'hex': hexc, 'tags': color_tags(hexc), 'files': rel})
            if best is None or sat > best[0]:
                best = (sat, vid, imgs)
        # colores extra
        table = None if '--no-recolor' in sys.argv else RECOLOR if cat in RECOLOR_CATS else HAIR_RECOLOR if cat == 'Hair' else None
        if table and best:
            for cname, params in table.items():
                imgs = {p: recolor(im, *params) for p, im in best[2].items()}
                main_img = imgs.get('main') or imgs.get('front') or imgs.get('back')
                hexc, _ = dominant(main_img)
                vid = f'c-{cname}'
                rel = {p: save(im, f"{cat.lower()}/{gname}_{vid}{'' if p == 'main' else '_' + p}.webp") for p, im in imgs.items()}
                tags = ['rojo'] if cname == 'pelirrojo' else (['azul', 'verde'] if cname == 'turquesa' else [cname])
                entry['variants'].append({'id': vid, 'hex': hexc, 'tags': tags, 'files': rel})
        # tonos de piel extra
        if cat == 'Bodies' and variants and '--no-skin' not in sys.argv:
            base_v = sorted(variants, key=int)[0]
            base_img = Image.open(path_of(cat, variants[base_v]['main'])).convert('RGBA')
            base_hex, _ = dominant(base_img)
            for i, sk in enumerate(EXTRA_SKIN):
                vid = f's{i + 1}'
                rel = {'main': save(reskin(base_img, base_hex, sk), f"{cat.lower()}/{gname}_{vid}.webp")}
                entry['variants'].append({'id': vid, 'hex': sk, 'tags': ['cafe'], 'files': rel})
        entry['bbox'] = [gb[0], gb[1], gb[2] - gb[0], gb[3] - gb[1]]
        manifest['categories'].setdefault(cat, []).append(entry)

    with open(os.path.join(out_man, 'manifest.json'), 'w') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
    n = sum(len(e['variants']) for v in manifest['categories'].values() for e in v)
    print(f'ok: {len(manifest["categories"])} categorías, {n} variantes, caja {manifest["box"]}, salida {ow}x{oh}')


if __name__ == '__main__':
    main()
