import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Overlay, PhotoState, Scene, Screen } from '@/types';
import { PACK_BACKGROUNDS } from '@/packs/fondos';

interface GameStore {
  screen: Screen;
  overlay: Overlay;
  photo: PhotoState;
  /** Fondo ilustrado de las pantallas (D18); null = sin fondo. */
  screenBg: string | null;
  setScreenBg(id: string | null): void;
  go(screen: Screen['name']): void;
  setOverlay(o: Overlay): void;
  setScene(p: Partial<Scene>): void;
  setPhoto(p: PhotoState): void;
  restore(s: { screen: Screen; photo: PhotoState }): void;
}


/** Primer fondo ilustrado comprado (si hay); si no, el dibujado por defecto. */
export const DEFAULT_SCENE: Scene = { backgroundId: PACK_BACKGROUNDS[0]?.id ?? 'bg-default', frameId: null };
/** Fondo de las pantallas del juego (elegible por la niña). */
export const DEFAULT_SCREEN_BG: string | null = PACK_BACKGROUNDS[0]?.id ?? null;

export const useGame = create<GameStore>()(
  persist(
    (set) => ({
      screen: { name: 'home' },
      overlay: 'none',
      photo: { scene: DEFAULT_SCENE },
      screenBg: DEFAULT_SCREEN_BG,
      setScreenBg: (screenBg) => set({ screenBg }),
      go: (name) => set({ screen: { name } as Screen }),
      setOverlay: (overlay) => set({ overlay }),
      setScene: (p) => set((s) => ({ photo: { ...s.photo, scene: { ...s.photo.scene, ...p } } })),
      setPhoto: (photo) => set({ photo }),
      restore: (st) => set(structuredClone({ screen: st.screen, photo: st.photo })),
    }),
    { name: 'emma.game', version: 1, partialize: (s) => ({ screen: s.screen, photo: s.photo, screenBg: s.screenBg }) },
  ),
);
