/**
 * Fábrica de paquetes ilustrados por capas (formato igrastudios, D16). Convierte un manifest generado
 * por scripts/build-pack.py en muñecas, prendas, accesorios, peinados y maquillaje del catálogo.
 * Todas las capas comparten el mismo lienzo: cada imagen se dibuja sobre la caja común (coordenadas
 * nativas 2048). Cada paquete es una "familia": sus muñecas solo usan sus propias piezas.
 */
import type {
  AnchorName, CatalogItem, ColorName, ColorVariant, DollBase, HairKind, HairPartProps, HairStyle, ItemTheme,
  LayerId, MakeupKind, MakeupStyle, PartProps, Pt, WearSlot,
} from '@/types';
import { makePalette } from '@/art/kit/palette';

export interface PackManifest { id: string; box: number[]; categories: Record<string, unknown> }
interface Variant { id: string; hex: string; tags: string[]; files: Record<string, string> }
interface Group { group: string; variants: Variant[]; bbox: [number, number, number, number] }
type Box = [number, number, number, number];

export interface PackOptions {
  family: string;
  /** Prefijo de ids (únicos entre paquetes). */
  prefix: string;
  /** Muñecas: [id, nombre hablado]. Cada una usa un tono de piel del paquete. */
  dolls: [string, string][];
  /** Nombres hablados por categoría (p. ej. Dresses: 'vestido de princesa'). */
  names?: Record<string, string>;
  /** Tipo de prenda por categoría (para los retos: 'corona', 'mochila'...). */
  kinds?: Record<string, string>;
  hairName?: string;
  /** Anclajes y recortes; si faltan se calculan de las capas de cara. */
  anchors?: Record<AnchorName, Pt>;
  crops?: { face: Box; hair: Box };
  stickerScale?: number;
  /** Qué tono de piel (índice de variante del cuerpo) usa cada muñeca. */
  bodies?: number[];
  /** Colores iniciales llamativos para la prenda principal de cada muñeca. */
  colorful?: string[];
}

export interface PackContent { dolls: DollBase[]; items: CatalogItem[]; hair: HairStyle[]; makeup: MakeupStyle[] }

interface CatSpec { cat: string; slot: WearSlot; kind: string; name: string; theme: ItemTheme; filter?: (g: string) => boolean; suppresses?: WearSlot[] }
/** Todas las categorías conocidas del formato; las que el paquete no trae se ignoran. */
const ITEM_SPECS: CatSpec[] = [
  { cat: 'Dresses', slot: 'dress', kind: 'vestido', name: 'vestido', theme: 'fiesta', suppresses: ['top', 'bottom'] },
  { cat: 'Tops', slot: 'top', kind: 'blusa', name: 'blusa', theme: 'casual' },
  { cat: 'Shirts', slot: 'top', kind: 'blusa', name: 'blusa', theme: 'casual' },
  { cat: 'Bottoms', slot: 'bottom', kind: 'falda', name: 'falda', theme: 'casual' },
  { cat: 'Skirts', slot: 'bottom', kind: 'falda', name: 'falda', theme: 'casual' },
  { cat: 'Pants', slot: 'bottom', kind: 'pantalón', name: 'pantalón', theme: 'casual' },
  { cat: 'Swimsuits', slot: 'dress', kind: 'traje de baño', name: 'traje de baño', theme: 'playa', suppresses: ['top', 'bottom'] },
  { cat: 'Shorts', slot: 'bottom', kind: 'shorts', name: 'shorts', theme: 'casual' },
  { cat: 'Leggings', slot: 'legwear', kind: 'leggings', name: 'leggings', theme: 'deporte' },
  { cat: 'Socks', slot: 'legwear', kind: 'calcetas', name: 'calcetas', theme: 'casual' },
  { cat: 'Stockings', slot: 'legwear', kind: 'medias', name: 'medias', theme: 'fiesta' },
  { cat: 'Coats', slot: 'outer', kind: 'abrigo', name: 'abrigo', theme: 'casual' },
  { cat: 'Scarves', slot: 'scarf', kind: 'bufanda', name: 'bufanda', theme: 'casual' },
  { cat: 'Hijabs', slot: 'veil', kind: 'hiyab', name: 'hiyab', theme: 'casual' },
  { cat: 'Backpacks', slot: 'bag', kind: 'mochila', name: 'mochila', theme: 'casual' },
  { cat: 'ShoulderBags', slot: 'bag', kind: 'bolsa', name: 'bolsa', theme: 'casual' },
  { cat: 'Capes', slot: 'outer', kind: 'capa', name: 'capa', theme: 'fantasia' },
  { cat: 'Jackets', slot: 'outer', kind: 'chamarra', name: 'chamarra', theme: 'casual' },
  { cat: 'Outerwear', slot: 'outer', kind: 'chamarra', name: 'chamarra', theme: 'casual' },
  { cat: 'Girdles', slot: 'belt', kind: 'cinturón', name: 'cinturón', theme: 'fiesta' },
  { cat: 'Belts', slot: 'belt', kind: 'cinturón', name: 'cinturón', theme: 'casual' },
  { cat: 'Gloves', slot: 'gloves', kind: 'guantes', name: 'guantes', theme: 'fiesta' },
  { cat: 'Shoes', slot: 'shoes', kind: 'zapatos', name: 'zapatos', theme: 'fiesta' },
  { cat: 'Hats', slot: 'hat', kind: 'sombrero', name: 'sombrero', theme: 'casual' },
  { cat: 'Veils', slot: 'veil', kind: 'velo', name: 'velo', theme: 'fantasia' },
  { cat: 'Glasses', slot: 'glasses', kind: 'lentes', name: 'lentes', theme: 'casual' },
  { cat: 'Earrings', slot: 'earrings', kind: 'aretes', name: 'aretes', theme: 'fiesta' },
  { cat: 'Necklaces', slot: 'necklace', kind: 'collar', name: 'collar', theme: 'fiesta' },
  { cat: 'Bracelets', slot: 'bracelet', kind: 'pulsera', name: 'pulsera', theme: 'fiesta', filter: (g) => !g.startsWith('bracelet_right') },
  { cat: 'Bracelets', slot: 'ring', kind: 'pulsera', name: 'pulsera', theme: 'fiesta', filter: (g) => g.startsWith('bracelet_right') },
  { cat: 'HairAccessories', slot: 'hairAcc', kind: 'moño', name: 'moño', theme: 'fiesta' },
  { cat: 'Bags', slot: 'bag', kind: 'bolsa', name: 'bolsa', theme: 'casual' },
  { cat: 'InHandLeft', slot: 'handL', kind: 'objeto mágico', name: 'objeto mágico', theme: 'fantasia' },
  { cat: 'InHandRight', slot: 'handR', kind: 'objeto mágico', name: 'objeto mágico', theme: 'fantasia' },
];
export const KNOWN_ITEM_CATEGORIES = [...new Set(ITEM_SPECS.map((s) => s.cat))];

const HAIR_KINDS: HairKind[] = ['largo', 'ondulado', 'recogido', 'fiesta', 'chongo', 'lacio', 'coletas', 'trenzas', 'corto', 'rizado'];
const None = () => null;

export function createPack(manifest: PackManifest, opts: PackOptions): PackContent {
const FAMILY = opts.family;
const PFX = opts.prefix;
const BASE = `${import.meta.env.BASE_URL ?? '/'}packs/${manifest.id}/`;
const [BX, BY, BW, BH] = manifest.box as Box;
const cats = manifest.categories as Record<string, Group[]>;
/** Distancia entre colores (0-441). */
function dist(a: string, b: string) {
  const n = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [n(a), n(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
/** Quita los colores generados que casi no cambian la pieza (p. ej. joyas plateadas). */
function dedupe(g: Group): Group {
  const out: Variant[] = [];
  for (const v of g.variants) {
    if (v.id.startsWith('c-') && out.some((o) => dist(o.hex, v.hex) < 40)) continue;
    out.push(v);
  }
  return { ...g, variants: out };
}
const groupsOf = (cat: string): Group[] => (cats[cat] ?? []).map(dedupe);

const layerUrl = (file: string) => BASE + file;

/** Una capa a lienzo completo sobre la caja común. */
function Layer({ file }: { file?: string }) {
  if (!file) return null;
  return <image href={layerUrl(file)} x={BX} y={BY} width={BW} height={BH} preserveAspectRatio="none" />;
}

/** Busca la variante por el hex de la paleta que recibe la parte (main === hex de la variante). */
function pick(g: Group, hex?: string): Variant {
  return g.variants.find((v) => v.hex.toLowerCase() === (hex ?? '').toLowerCase()) ?? g.variants[0];
}
const tagsOf = (v: Variant) => v.tags as [ColorName, ...ColorName[]];
const pad = (b: [number, number, number, number], p = Math.max(8, Math.max(b[2], b[3]) * 0.12)): [number, number, number, number] => {
  const w = b[2] + p * 2, h = b[3] + p * 2, s = Math.max(w, h);
  return [b[0] - p - (s - w) / 2, b[1] - p - (s - h) / 2, s, s];
};

// ─────────────────────────── Prendas y accesorios ───────────────────────────
/** Capa en la que se dibuja cada parte del archivo (main/back/front). */
function layersFor(slot: WearSlot, parts: string[]): Partial<Record<LayerId, string>> {
  if (parts.includes('back') || parts.includes('front')) {
    return { itemBack: 'back', [slot as LayerId]: 'front' };
  }
  return { [slot as LayerId]: 'main' };
}

const items: CatalogItem[] = ITEM_SPECS.flatMap((spec) =>
  groupsOf(spec.cat).filter((g) => !spec.filter || spec.filter(g.group)).map((g) => {
    const variants: ColorVariant[] = g.variants.map((v) => ({ id: v.id, colorTags: tagsOf(v), palette: makePalette(v.hex) }));
    const parts: CatalogItem['parts'] = {};
    for (const [layer, part] of Object.entries(layersFor(spec.slot, Object.keys(g.variants[0].files)))) {
      parts[layer as LayerId] = ({ palette }: PartProps) => <Layer file={pick(g, palette.main).files[part as string]} />;
    }
    return {
      id: `${PFX}-${g.group}`, slot: spec.slot, kind: opts.kinds?.[spec.cat] ?? spec.kind, spokenName: opts.names?.[spec.cat] ?? spec.name, theme: spec.theme,
      variants, parts, family: FAMILY, thumb: pad(g.bbox), ...(spec.suppresses ? { suppresses: spec.suppresses } : {}),
    } satisfies CatalogItem;
  }),
);

// ─────────────────────────── Peinados ───────────────────────────
const hair: HairStyle[] = groupsOf('Hair').map((g, i) => {
  const hasBack = 'back' in g.variants[0].files;
  const Back = ({ fill }: HairPartProps) => (hasBack ? <Layer file={pick(g, fill).files.back} /> : null);
  const Front = ({ fill }: HairPartProps) => <Layer file={pick(g, fill).files[hasBack ? 'front' : 'main']} />;
  return {
    id: `${PFX}-${g.group}`, kinds: [HAIR_KINDS[i % HAIR_KINDS.length]],
    spokenName: opts.hairName ?? 'peinado', volume: 2, Back, Front, hatOffsetY: 0, family: FAMILY,
    colors: g.variants.map((v) => ({ hex: v.hex, tag: tagsOf(v)[0] })),
  } satisfies HairStyle;
});

// ─────────────────────────── Maquillaje ───────────────────────────
const MAKEUP_SPECS: { cat: string; kind: MakeupKind; name: string; under?: boolean }[] = [
  { cat: 'Eyes', kind: 'lashes', name: 'ojos', under: true },
  { cat: 'Irises', kind: 'eyeshadow', name: 'color de ojos' },
  { cat: 'Eyebrows', kind: 'brows', name: 'cejas' },
  { cat: 'Lips', kind: 'lips', name: 'labial' },
  { cat: 'Cheeks', kind: 'blush', name: 'rubor' },
];
const makeup: MakeupStyle[] = MAKEUP_SPECS.flatMap((spec) => groupsOf(spec.cat).map((g) => {
  const split = 'front' in g.variants[0].files;
  return {
    id: `${PFX}-${g.group}`, kind: spec.kind, spokenName: spec.name, placement: 'abs', family: FAMILY,
    Part: ({ palette }: PartProps) => <Layer file={pick(g, palette.main).files[split ? 'front' : 'main']} />,
    ...(spec.under && split ? { Under: ({ palette }: PartProps) => <Layer file={pick(g, palette.main).files.back} /> } : {}),
    variants: g.variants.map((v) => ({ hex: v.hex, tag: tagsOf(v)[0] })),
  } satisfies MakeupStyle;
}));

// ─────────────────────────── Muñecas ───────────────────────────
const P = (x: number, y: number): Pt => ({ x, y });
const first = (cat: string) => groupsOf(cat)[0];
const ANCHORS: Record<AnchorName, Pt> = opts.anchors ?? autoAnchors();
/** Anclajes calculados de las capas de cara y cuerpo (para stickers y retos). */
function autoAnchors(): Record<AnchorName, Pt> {
  const bb = (cat: string): Box | undefined => first(cat)?.bbox;
  const eyes = bb('Eyes') ?? [BX + BW * 0.45, BY + BH * 0.12, BW * 0.08, BH * 0.03];
  const lips = bb('Lips') ?? [eyes[0] + eyes[2] * 0.3, eyes[1] + eyes[3] * 2.5, eyes[2] * 0.4, eyes[3]];
  const body = bb('Bodies') ?? [BX, BY, BW, BH];
  const brows = bb('Eyebrows') ?? [eyes[0], eyes[1] - eyes[3], eyes[2], eyes[3] * 0.5];
  const cx = eyes[0] + eyes[2] / 2, ey = eyes[1] + eyes[3] / 2, my = lips[1] + lips[3] / 2;
  const fh = (my - ey) * 2.2; // alto aproximado de la cara
  return {
    headTop: P(cx, body[1]), headCenter: P(cx, ey), eyeL: P(eyes[0] + eyes[2] * 0.2, ey), eyeR: P(eyes[0] + eyes[2] * 0.8, ey),
    browL: P(brows[0] + brows[2] * 0.2, brows[1] + brows[3] / 2), browR: P(brows[0] + brows[2] * 0.8, brows[1] + brows[3] / 2),
    cheekL: P(eyes[0], (ey + my) / 2), cheekR: P(eyes[0] + eyes[2], (ey + my) / 2), nose: P(cx, (ey + my) / 2),
    mouth: P(lips[0] + lips[2] / 2, my), earL: P(eyes[0] - eyes[2] * 0.4, ey), earR: P(eyes[0] + eyes[2] * 1.4, ey),
    neck: P(cx, my + fh * 0.45), waist: P(body[0] + body[2] / 2, body[1] + body[3] * 0.33),
    wristL: P(body[0] + body[2] * 0.1, body[1] + body[3] * 0.45), wristR: P(body[0] + body[2] * 0.9, body[1] + body[3] * 0.45),
    handL: P(body[0] + body[2] * 0.1, body[1] + body[3] * 0.48), handR: P(body[0] + body[2] * 0.9, body[1] + body[3] * 0.48),
    ankleL: P(body[0] + body[2] * 0.4, body[1] + body[3] * 0.95), ankleR: P(body[0] + body[2] * 0.6, body[1] + body[3] * 0.95),
  };
}
const CROPS = opts.crops ?? (() => {
  const a = ANCHORS, fw = (a.eyeR.x - a.eyeL.x) * 2.4;
  return { face: [a.headCenter.x - fw / 2, a.browL.y - fw * 0.2, fw, fw] as Box,
    hair: [a.headCenter.x - fw * 1.6, a.headTop.y - fw * 0.2, fw * 3.2, fw * 3.6] as Box };
})();
const v0 = (cat: string, i = 0) => first(cat)?.variants[i];

const DOLL_NAMES = opts.dolls;
const bodyGroup = first('Bodies');
const underGroup = first('Underwear') ?? first('Swimsuits');

/** Look inicial distinto para cada princesa. */
function lookFor(i: number): DollBase['defaultLook'] {
  const hairG = groupsOf('Hair')[i % Math.max(1, groupsOf('Hair').length)];
  const eyesG = groupsOf('Eyes')[i % Math.max(1, groupsOf('Eyes').length)];
  const browsG = groupsOf('Eyebrows')[i % Math.max(1, groupsOf('Eyebrows').length)];
  const lipsG = groupsOf('Lips')[i % Math.max(1, groupsOf('Lips').length)];
  const nth = (cat: string) => groupsOf(cat)[i % Math.max(1, groupsOf(cat).length)];
  const dressG = nth('Dresses');
  const topG = nth('Tops') ?? nth('Shirts');
  const bottomG = nth('Bottoms') ?? nth('Skirts') ?? nth('Pants');
  const shoesG = groupsOf('Shoes')[i % Math.max(1, groupsOf('Shoes').length)];
  const mk = (g: Group | undefined, vi = 0) => {
    const v = g?.variants[Math.min(vi, (g?.variants.length ?? 1) - 1)];
    return g && v ? { styleId: `${PFX}-${g.group}`, color: v.hex, colorTag: tagsOf(v)[0], intensity: 1 as const } : undefined;
  };
  const colorful = (opts.colorful ?? ['c-rosa', 'c-turquesa', 'c-amarillo', 'c-rojo', 'c-verde', 'c-naranja'])[i % 6];
  const dressV = dressG?.variants.find((v) => v.id === colorful) ?? dressG?.variants[0];
  const makeupL: DollBase['defaultLook']['makeup'] = {};
  const set = (k: MakeupKind, x: ReturnType<typeof mk>) => { if (x) makeupL[k] = x; };
  set('lashes', mk(eyesG, i)); set('eyeshadow', mk(first('Irises'), i * 2)); set('brows', mk(browsG, 1));
  set('lips', mk(lipsG, i)); set('blush', mk(first('Cheeks'), i));
  return {
    hair: { styleId: `${PFX}-${hairG?.group}`, color: { mode: 'solid', a: hairG?.variants[i % hairG.variants.length]?.hex ?? '#000000' } },
    makeup: makeupL,
    outfit: {
      // Con vestidos: vestido. Sin vestidos: blusa + falda/pantalón.
      ...(dressG && dressV ? { dress: { itemId: `${PFX}-${dressG.group}`, variantId: dressV.id } } : {}),
      ...(!dressG && topG ? { top: { itemId: `${PFX}-${topG.group}`, variantId: (topG.variants.find((v) => v.id === colorful) ?? topG.variants[i % topG.variants.length]).id } } : {}),
      ...(!dressG && bottomG ? { bottom: { itemId: `${PFX}-${bottomG.group}`, variantId: bottomG.variants[i % bottomG.variants.length].id } } : {}),
      ...(shoesG ? { shoes: { itemId: `${PFX}-${shoesG.group}`, variantId: shoesG.variants[i % shoesG.variants.length].id } } : {}),
    },
    stickers: [],
  };
}

const dolls: DollBase[] = bodyGroup ? DOLL_NAMES.map(([id, name], i) => {
  const body = bodyGroup.variants[(opts.bodies?.[i] ?? i) % bodyGroup.variants.length];
  const under = underGroup?.variants[i % underGroup.variants.length];
  const skin = makePalette(body.hex);
  const Body = () => (<g data-part="body"><Layer file={body.files.main} /><Layer file={under?.files.main} /></g>);
  return {
    id, spokenName: name, family: FAMILY,
    skin: { ...skin, blush: '#ff8fa3', lip: '#e05a7a' },
    eyes: { iris: makePalette(v0('Irises', i)?.hex ?? '#3a6ea5'), shape: 'almond' },
    faceShape: 'oval', anchors: ANCHORS,
    Body, Head: None, Face: None, Hands: None,
    defaultLook: lookFor(i),
    viewBox: [BX, BY, BW, BH],
    crops: CROPS,
    stickerScale: opts.stickerScale ?? 0.9,
  } satisfies DollBase;
}) : [];

return { dolls, items, hair, makeup };
}
