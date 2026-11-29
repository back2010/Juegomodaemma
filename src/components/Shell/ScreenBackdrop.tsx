/** Fondo ilustrado por pantalla (no en la foto, que tiene su propio fondo elegible). */
import type { Screen } from '@/types';
import { useGame } from '@/store/gameStore';
import { Background, SCENE_W, SCENE_H } from '@/assets/scenes';

const SCREEN_BG: Partial<Record<Screen['name'], { id: string; veil: number }>> = {
  home: { id: 'bg-castle', veil: 0.15 },
  salon: { id: 'bg-bedroom', veil: 0.2 },
  gallery: { id: 'bg-stars', veil: 0.1 },
  learning: { id: 'bg-garden', veil: 0.35 },
};

export function ScreenBackdrop() {
  const screen = useGame((s) => s.screen.name);
  const bg = SCREEN_BG[screen];
  if (!bg) return null;
  return (
    <div className="screen-bg" aria-hidden="true" data-testid={`screen-bg-${bg.id}`}>
      <svg viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} preserveAspectRatio="xMidYMid slice"><Background id={bg.id} /></svg>
      <div className="screen-bg-veil" style={{ opacity: bg.veil }} />
    </div>
  );
}
