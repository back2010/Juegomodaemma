import { newId, useGallery } from '@/store/galleryStore';
import type { Creation, DollLook, Scene } from '@/types';
import { withLock } from '@/scheduler/locks';
import { composeScene } from './ImageComposer';

export const FULL_SIZE = { width: 1600, height: 1200 };
export const THUMB_SIZE = { width: 320, height: 240 };

/**
 * Guarda la foto en la galería. Cada foto es NUEVA (nunca sobrescribe otra): si viene de "volver a
 * editar", `fromId` queda como `parentId` y la foto original se conserva.
 */
export function saveCreation(look: DollLook, scene: Scene, fromId?: string): Promise<Creation> {
  return withLock('save', async () => {
    const [png, thumb] = await Promise.all([composeScene(look, scene, FULL_SIZE), composeScene(look, scene, THUMB_SIZE)]);
    const gallery = useGallery.getState();
    return gallery.save({
      id: newId(),
      look: structuredClone(look),
      scene: { ...scene },
      ...(fromId ? { parentId: fromId } : {}),
    }, png, thumb);
  });
}
