/** Paquete ilustrado "princesa" (D16): catálogo coherente y render sin errores. */
import { renderToStaticMarkup } from 'react-dom/server';
import { catalog, familyOf } from '@/catalog/registry';
import { DollRenderer } from '@/art/DollRenderer';
import { defaultLookFor } from '@/store/dollStore';
import { COLOR_NAMES } from '@/types';
import { inlineImages } from '@/utils/ImageComposer';

const fam = <T extends { family?: string }>(xs: T[]) => xs.filter((x) => familyOf(x) === 'princesa');

describe('paquete princesa', () => {
  it('6 princesas y 6 estudiantes jugables, cada grupo con tonos de piel distintos', () => {
    for (const f of ['princesa', 'estudiante']) {
      const ds = catalog.playableDolls.filter((d) => familyOf(d) === f);
      expect(ds, f).toHaveLength(6);
      expect(new Set(ds.map((d) => d.skin.main)).size, f).toBe(6);
    }
  });

  it('prendas con colores educativos variados (≥3 variantes y etiquetas válidas)', () => {
    const items = fam(catalog.items);
    expect(items.length).toBeGreaterThan(30);
    const tags = new Set<string>();
    for (const it of items) {
      expect(it.variants.length).toBeGreaterThanOrEqual(3);
      for (const v of it.variants) for (const t of v.colorTags) { expect(COLOR_NAMES).toContain(t); tags.add(t); }
    }
    for (const c of ['rojo', 'azul', 'amarillo', 'verde', 'naranja', 'morado', 'rosa']) expect(tags.has(c), c).toBe(true);
  });

  it('cada muñeca ilustrada se dibuja con todas sus capas en orden', () => {
    for (const d of catalog.playableDolls) {
      const html = renderToStaticMarkup(<DollRenderer look={defaultLookFor(d.id)} idPrefix="t" />);
      const layers = [...html.matchAll(/data-layer="(\w+)"/g)].map((m) => m[1]);
      expect(layers[0] === 'hairBack' || layers[0] === 'body').toBe(true);
      expect(layers).toContain('makeup');
      expect(html).toContain(`packs/${familyOf(d)}/`);
    }
  });

  it('el estudio solo ofrece ropa, peinados y maquillaje de la misma familia', () => {
    const id = catalog.playableDolls[0].id;
    expect(catalog.itemsForSlot('dress', id).every((i) => familyOf(i) === 'princesa')).toBe(true);
    expect(catalog.hairFor(id).every((h) => familyOf(h) === 'princesa')).toBe(true);
    expect(catalog.makeupOfKind('lips', id).length).toBeGreaterThan(3);
  });

  it('la exportación incrusta las capas como data-URL', async () => {
    const fetchMock = vi.fn(async () => ({ blob: async () => new Blob(['x'], { type: 'image/webp' }) }) as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);
    const out = await inlineImages('<svg><image href="/packs/princesa/a.webp"/><image href="/packs/princesa/a.webp"/></svg>');
    expect(out).not.toContain('href="/packs');
    expect(out).toContain('href="data:image/webp');
    vi.unstubAllGlobals();
  });
});
