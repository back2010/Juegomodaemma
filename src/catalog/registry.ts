/**
 * Registro central del catálogo. NO editar desde los paquetes: cada paquete solo rellena
 * su propio assets/<paquete>/index.ts (export default de un arreglo).
 */
import type { CatalogItem, DollBase, HairStyle, MakeupKind, MakeupStyle, StickerDef, WearSlot } from '@/types';
import dolls from '@/assets/dolls';
import hair from '@/assets/hair';
import makeup from '@/assets/makeup';
import stickers from '@/assets/stickers';
import clothes from '@/assets/clothes';
import accessories from '@/assets/accessories';
import princesa from '@/packs/princesa';
import estudiante from '@/packs/estudiante';

/**
 * Familias de arte que se muestran a la niña (D16). El arte SVG original sigue en el catálogo
 * (pruebas y respaldo) pero ya no aparece en el juego.
 */
export const ACTIVE_FAMILIES = ['princesa', 'estudiante'];
export const familyOf = (x: { family?: string }) => x.family ?? 'svg';

function byId<T extends { id: string }>(list: T[]) {
  const m = new Map<string, T>();
  for (const x of list) m.set(x.id, x);
  return m;
}

// El arte SVG va primero (pruebas y respaldo); el juego usa `playableDolls` y filtra por familia.
const PACKS = [princesa, estudiante];
const items: CatalogItem[] = [...clothes, ...accessories, ...PACKS.flatMap((p) => p.items)];
const allDolls: DollBase[] = [...dolls, ...PACKS.flatMap((p) => p.dolls)];
const allHair: HairStyle[] = [...hair, ...PACKS.flatMap((p) => p.hair)];
const allMakeup: MakeupStyle[] = [...makeup, ...PACKS.flatMap((p) => p.makeup)];
const maps = {
  dolls: byId(allDolls), hair: byId(allHair), makeup: byId(allMakeup), stickers: byId(stickers), items: byId(items),
};
const famOfDoll = (dollId?: string) => (dollId ? familyOf(maps.dolls.get(dollId) ?? {}) : undefined);
const sameFamily = (x: { family?: string }, dollId?: string) => { const f = famOfDoll(dollId); return !f || familyOf(x) === f; };

export const catalog = {
  /** Todas las muñecas (incluye las de familias ocultas). */
  dolls: allDolls,
  /** Muñecas que se muestran en el juego. */
  playableDolls: allDolls.filter((d) => ACTIVE_FAMILIES.includes(familyOf(d))),
  hairStyles: allHair,
  makeupStyles: allMakeup,
  stickers: stickers as StickerDef[],
  items,
  doll: (id: string) => maps.dolls.get(id),
  hair: (id: string) => maps.hair.get(id),
  makeup: (id: string) => maps.makeup.get(id),
  sticker: (id: string) => maps.stickers.get(id),
  item: (id: string) => maps.items.get(id),
  itemsForSlot: (slot: WearSlot, dollId?: string) =>
    items.filter((i) => i.slot === slot && sameFamily(i, dollId) && (!i.compat?.dolls || !dollId || i.compat.dolls.includes(dollId))),
  makeupOfKind: (k: MakeupKind, dollId?: string) => allMakeup.filter((m) => m.kind === k && sameFamily(m, dollId)),
  hairFor: (dollId?: string) => allHair.filter((h) => sameFamily(h, dollId)),
  /** Ítems (de cualquier slot) compatibles con la muñeca. */
  itemsFor: (dollId?: string) => items.filter((i) => sameFamily(i, dollId) && (!i.compat?.dolls || !dollId || i.compat.dolls.includes(dollId))),
};
export type Catalog = typeof catalog;
