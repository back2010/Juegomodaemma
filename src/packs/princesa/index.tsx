/**
 * Paquete ilustrado "princesa" (D16). Convierte el manifest generado por scripts/build-pack.py en
 * muñecas, prendas, accesorios, peinados y maquillaje del catálogo. Todas las capas comparten el
 * mismo lienzo, así que cada imagen se dibuja sobre la caja común (coordenadas nativas 2048).
 */
import type {
  AnchorName, CatalogItem, ColorName, ColorVariant, DollBase, HairPartProps, HairStyle, ItemTheme,
  LayerId, MakeupKind, MakeupStyle, PartProps, Pt, WearSlot,
} from '@/types';
import { makePalette } from '@/art/kit/palette';
import manifest from './manifest.json';

export const FAMILY = 'princesa';
const BASE = `${import.meta.env.BASE_URL ?? '/'}packs/${manifest.id}/`;
const [BX, BY, BW, BH] = manifest.box as [number, number, number, number];

interface Variant { id: string; hex: string; tags: string[]; files: Record<string, string> }
interface Group { group: string; variants: Variant[]; bbox: [number, number, number, number] }
const cats = manifest.categories as unknown as Record<string, Group[]>;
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

/** URL pública de una capa (útil para precargar y para la exportación a PNG). */
export const layerUrl = (file: string) => BASE + file;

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
interface CatSpec { cat: string; slot: WearSlot; kind: string; name: string; theme: ItemTheme; filter?: (g: string) => boolean; suppresses?: WearSlot[] }
const ITEM_SPECS: CatSpec[] = [
  { cat: 'Dresses', slot: 'dress', kind: 'vestido', name: 'vestido de princesa', theme: 'fantasia', suppresses: ['top', 'bottom'] },
  { cat: 'Capes', slot: 'outer', kind: 'capa', name: 'capa', theme: 'fantasia' },
  { cat: 'Girdles', slot: 'belt', kind: 'cinturón', name: 'cinturón', theme: 'fiesta' },
  { cat: 'Gloves', slot: 'gloves', kind: 'guantes', name: 'guantes', theme: 'fiesta' },
  { cat: 'Shoes', slot: 'shoes', kind: 'zapatos', name: 'zapatos de cristal', theme: 'fiesta' },
  { cat: 'Hats', slot: 'hat', kind: 'corona', name: 'corona', theme: 'fantasia' },
  { cat: 'Veils', slot: 'veil', kind: 'velo', name: 'velo', theme: 'fantasia' },
  { cat: 'Earrings', slot: 'earrings', kind: 'aretes', name: 'aretes', theme: 'fiesta' },
  { cat: 'Necklaces', slot: 'necklace', kind: 'collar', name: 'collar', theme: 'fiesta' },
  { cat: 'Bracelets', slot: 'bracelet', kind: 'pulsera', name: 'pulsera', theme: 'fiesta', filter: (g) => g.startsWith('bracelet_left') },
  { cat: 'Bracelets', slot: 'ring', kind: 'pulsera', name: 'pulsera', theme: 'fiesta', filter: (g) => g.startsWith('bracelet_right') },
  { cat: 'InHandLeft', slot: 'handL', kind: 'objeto mágico', name: 'objeto mágico', theme: 'fantasia' },
  { cat: 'InHandRight', slot: 'handR', kind: 'objeto mágico', name: 'objeto mágico', theme: 'fantasia' },
];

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
      id: `pk-${g.group}`, slot: spec.slot, kind: spec.kind, spokenName: spec.name, theme: spec.theme,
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
    id: `pk-${g.group}`, kinds: (['largo', 'ondulado', 'recogido', 'fiesta', 'chongo'] as const).slice(i % 5, i % 5 + 1),
    spokenName: 'peinado de princesa', volume: 2, Back, Front, hatOffsetY: 0, family: FAMILY,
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
    id: `pk-${g.group}`, kind: spec.kind, spokenName: spec.name, placement: 'abs', family: FAMILY,
    Part: ({ palette }: PartProps) => <Layer file={pick(g, palette.main).files[split ? 'front' : 'main']} />,
    ...(spec.under && split ? { Under: ({ palette }: PartProps) => <Layer file={pick(g, palette.main).files.back} /> } : {}),
    variants: g.variants.map((v) => ({ hex: v.hex, tag: tagsOf(v)[0] })),
  } satisfies MakeupStyle;
}));

// ─────────────────────────── Muñecas ───────────────────────────
const P = (x: number, y: number): Pt => ({ x, y });
const ANCHORS: Record<AnchorName, Pt> = {
  headTop: P(1062, 318), headCenter: P(1062, 425), eyeL: P(1050, 436), eyeR: P(1116, 440),
  browL: P(1048, 404), browR: P(1116, 408), cheekL: P(1015, 470), cheekR: P(1125, 474),
  nose: P(1080, 470), mouth: P(1062, 496), earL: P(985, 430), earR: P(1140, 440),
  neck: P(1040, 545), waist: P(1050, 790), wristL: P(840, 990), wristR: P(1300, 600),
  handL: P(845, 1030), handR: P(1360, 590), ankleL: P(1010, 1640), ankleR: P(1230, 1620),
};
const first = (cat: string) => groupsOf(cat)[0];
const v0 = (cat: string, i = 0) => first(cat)?.variants[i];

const DOLL_NAMES = [['pk-luna', 'Luna'], ['pk-mia', 'Mía'], ['pk-sofi', 'Sofi'], ['pk-ana', 'Ana'], ['pk-zoe', 'Zoe'], ['pk-nala', 'Nala']];
const bodyGroup = first('Bodies');
const underGroup = first('Underwear');
const None = () => null;

/** Look inicial distinto para cada princesa. */
function lookFor(i: number): DollBase['defaultLook'] {
  const hairG = groupsOf('Hair')[i % Math.max(1, groupsOf('Hair').length)];
  const eyesG = groupsOf('Eyes')[i % Math.max(1, groupsOf('Eyes').length)];
  const browsG = groupsOf('Eyebrows')[i % Math.max(1, groupsOf('Eyebrows').length)];
  const lipsG = groupsOf('Lips')[i % Math.max(1, groupsOf('Lips').length)];
  const dressG = groupsOf('Dresses')[i % Math.max(1, groupsOf('Dresses').length)];
  const shoesG = groupsOf('Shoes')[i % Math.max(1, groupsOf('Shoes').length)];
  const mk = (g: Group | undefined, vi = 0) => {
    const v = g?.variants[Math.min(vi, (g?.variants.length ?? 1) - 1)];
    return g && v ? { styleId: `pk-${g.group}`, color: v.hex, colorTag: tagsOf(v)[0], intensity: 1 as const } : undefined;
  };
  const colorful = ['c-rosa', 'c-turquesa', 'c-amarillo', 'c-rojo', 'c-verde', 'c-naranja'][i];
  const dressV = dressG?.variants.find((v) => v.id === colorful) ?? dressG?.variants[0];
  const makeupL: DollBase['defaultLook']['makeup'] = {};
  const set = (k: MakeupKind, x: ReturnType<typeof mk>) => { if (x) makeupL[k] = x; };
  set('lashes', mk(eyesG, i)); set('eyeshadow', mk(first('Irises'), i * 2)); set('brows', mk(browsG, 1));
  set('lips', mk(lipsG, i)); set('blush', mk(first('Cheeks'), i));
  return {
    hair: { styleId: `pk-${hairG?.group}`, color: { mode: 'solid', a: hairG?.variants[i % hairG.variants.length]?.hex ?? '#000000' } },
    makeup: makeupL,
    outfit: {
      ...(dressG && dressV ? { dress: { itemId: `pk-${dressG.group}`, variantId: dressV.id } } : {}),
      ...(shoesG ? { shoes: { itemId: `pk-${shoesG.group}`, variantId: shoesG.variants[i % shoesG.variants.length].id } } : {}),
    },
    stickers: [],
  };
}

const dolls: DollBase[] = bodyGroup ? DOLL_NAMES.map(([id, name], i) => {
  const body = bodyGroup.variants[i % bodyGroup.variants.length];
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
    crops: { face: [990, 370, 150, 150], hair: [820, 230, 500, 560] },
    stickerScale: 0.9,
  } satisfies DollBase;
}) : [];

export default { dolls, items, hair, makeup };
