import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { withLock } from '@/scheduler/locks';
import type { DollLook, Scene } from '@/types';
import { PhotoScene } from './PhotoScene';

export interface ComposeSize { width: number; height: number }

/** Markup SVG de la foto (testeable sin canvas). */
export function sceneMarkup(look: DollLook, scene: Scene, size?: ComposeSize): string {
  return renderToStaticMarkup(createElement(PhotoScene, { look, scene, size }));
}

async function rasterize(svg: string, { width, height }: ComposeSize): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    img.width = width; img.height = height;
    img.src = url;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas no disponible');
    ctx.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob falló'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Compone la foto como PNG. Corre dentro del lock 'photo' del scheduler. */
/**
 * Un SVG cargado como imagen no puede pedir archivos externos: las capas ilustradas (<image href>)
 * se incrustan como data-URL antes de rasterizar (D16).
 */
const dataUrlCache = new Map<string, Promise<string>>();
function toDataUrl(href: string): Promise<string> {
  let p = dataUrlCache.get(href);
  if (!p) {
    p = fetch(href).then((r) => r.blob()).then((b) => new Promise<string>((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(String(fr.result));
      fr.onerror = () => rej(fr.error);
      fr.readAsDataURL(b);
    }));
    dataUrlCache.set(href, p);
    p.catch(() => dataUrlCache.delete(href));
  }
  return p;
}
export async function inlineImages(svg: string): Promise<string> {
  const hrefs = [...new Set([...svg.matchAll(/<image[^>]*?href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !h.startsWith('data:')))];
  if (!hrefs.length) return svg;
  const urls = await Promise.all(hrefs.map(toDataUrl));
  let out = svg;
  hrefs.forEach((h, i) => { out = out.split(`href="${h}"`).join(`href="${urls[i]}"`); });
  return out;
}

export function composeScene(look: DollLook, scene: Scene, size: ComposeSize): Promise<Blob> {
  return withLock('photo', async () => rasterize(await inlineImages(sceneMarkup(look, scene, size)), size));
}
