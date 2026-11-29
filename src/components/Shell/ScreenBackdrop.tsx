/**
 * Fondo ilustrado de las pantallas del juego (D18), elegido por la niña con el botón de la barra superior.
 * No se usa en la foto (tiene su propio selector de fondos).
 */
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '@/store/gameStore';
import { PACK_BACKGROUNDS } from '@/packs/fondos';
import { voice, definePhrases, sfx } from '@/audio';
import { BigButton } from './BigButton';
import { IconBackdrop, IconCheck, IconNone } from './icons';

definePhrases({
  'backdrop.pick': ['Elige tu fondo favorito', '¿Dónde quieres jugar hoy?'],
});

export function ScreenBackdrop() {
  const screen = useGame((s) => s.screen.name);
  const id = useGame((s) => s.screenBg);
  const bg = PACK_BACKGROUNDS.find((b) => b.id === id);
  if (!bg || screen === 'photo') return null;
  return (
    <div className="screen-bg" aria-hidden="true" data-testid={`screen-bg-${bg.id}`}
      style={{ backgroundImage: `url("${bg.url}")` }}>
      <div className="screen-bg-veil" />
    </div>
  );
}

/** Botón + selector de fondos (cuadrícula de miniaturas grandes). */
export function BackdropButton() {
  const [open, setOpen] = useState(false);
  const current = useGame((s) => s.screenBg);
  const setScreenBg = useGame((s) => s.setScreenBg);
  if (!PACK_BACKGROUNDS.length) return null;
  const pick = (id: string | null) => { sfx.play('sparkle'); setScreenBg(id); setOpen(false); };
  return (
    <>
      <BigButton icon={<IconBackdrop />} label="Cambiar fondo" testId="backdrop-open" tone="purple"
        onPress={() => { setOpen(true); void voice.say('backdrop.pick'); }} />
      {open && createPortal(
        <div className="backdrop-picker pop-in" data-testid="backdrop-picker" role="dialog" aria-label="Fondos">
          <div className="backdrop-grid">
            {PACK_BACKGROUNDS.map((b) => (
              <button key={b.id} type="button" className={`backdrop-tile ${current === b.id ? 'selected' : ''}`}
                aria-label="fondo" data-testid={`backdrop-${b.id}`} onClick={() => pick(b.id)}>
                <img src={b.thumbUrl} alt="" draggable={false} />
              </button>
            ))}
            <button type="button" className={`backdrop-tile none ${current === null ? 'selected' : ''}`}
              aria-label="sin fondo" data-testid="backdrop-none" onClick={() => pick(null)}><IconNone /></button>
          </div>
          <BigButton size="lg" tone="green" icon={<IconCheck />} label="Listo" testId="backdrop-close" onPress={() => setOpen(false)} />
        </div>,
        document.body,
      )}
    </>
  );
}
