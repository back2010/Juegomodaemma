import type { ReactNode } from 'react';
import { BACKGROUND_LIST } from './backgrounds';
import { FRAME_LIST } from './frames';
import { PACK_BACKGROUNDS, sceneComponent } from '@/packs/fondos';

/** Fondos ilustrados comprados primero (D18); después los dibujados en SVG. */
const PACK_LIST = PACK_BACKGROUNDS.map((b) => ({ id: b.id, Component: sceneComponent(b), Thumb: sceneComponent(b, true), swatch: '#ffd6ee' }));
type BgEntry = { id: string; Component: () => ReactNode; Thumb?: () => ReactNode; swatch: string };
export const BACKGROUNDS: BgEntry[] = [...PACK_LIST, ...BACKGROUND_LIST];
export const FRAMES = FRAME_LIST;
export const SCENE_W = 1600;
export const SCENE_H = 1200;

export function Background({ id, thumb }: { id: string; thumb?: boolean }): ReactNode {
  const b = BACKGROUNDS.find((x) => x.id === id) ?? BACKGROUNDS[0];
  const C = thumb && b.Thumb ? b.Thumb : b.Component;
  return <C />;
}
export function Frame({ id }: { id: string | null }): ReactNode {
  const f = id ? FRAMES.find((x) => x.id === id) : undefined;
  return f ? <f.Component /> : null;
}
