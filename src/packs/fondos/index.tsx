/**
 * Fondos ilustrados comprados (D18). Se usan en las pantallas del juego (elegibles) y en la foto.
 * El manifest lo genera scripts/build-backgrounds.py.
 */
import manifest from './manifest.json';

const BASE = `${import.meta.env.BASE_URL ?? '/'}packs/${manifest.id}/`;

export interface PackBackground { id: string; url: string; thumbUrl: string; w: number; h: number }
interface Entry { id: string; file: string; thumb: string; w: number; h: number }
export const PACK_BACKGROUNDS: PackBackground[] = (manifest.backgrounds as Entry[]).map((b) => ({
  id: b.id, url: BASE + b.file, thumbUrl: BASE + b.thumb, w: b.w, h: b.h,
}));

/** Componente de escena (1600×1200) que recorta la imagen para llenar el cuadro, como en la foto. */
export function sceneComponent(b: PackBackground, thumb = false) {
  return function PackScene() {
    return <image href={thumb ? b.thumbUrl : b.url} x={0} y={0} width={1600} height={1200} preserveAspectRatio="xMidYMid slice" />;
  };
}
