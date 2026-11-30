/**
 * Iconos de categoría para las subpestañas del salón: cada uno muestra QUÉ se elige
 * (labios, ojos, pestañas, cejas, rubor, corona, velo, aretes…), sin texto.
 */
import type { ReactNode } from 'react';
import type { MakeupKind, WearSlot } from '@/types';

const st = { stroke: '#3b2147', strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const S = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 100 100" aria-hidden="true">{children}</svg>;

const Eye = ({ iris = '#3a8bff', lashes = 0, wing = false }: { iris?: string; lashes?: number; wing?: boolean }) => (
  <>
    <path d="M12 52Q50 18 88 52Q50 82 12 52Z" fill="#fff" {...st} />
    <circle cx="50" cy="52" r="15" fill={iris} {...st} strokeWidth={3} />
    <circle cx="50" cy="52" r="7" fill="#1d1420" />
    <circle cx="45" cy="47" r="4" fill="#fff" />
    {Array.from({ length: lashes }, (_, i) => {
      const x = 22 + i * (56 / Math.max(1, lashes - 1));
      return <path key={i} d={`M${x} ${40 - Math.sin((i / Math.max(1, lashes - 1)) * Math.PI) * 10}l${(x - 50) * 0.25} -16`} {...st} strokeWidth={4} />;
    })}
    {wing && <path d="M86 50L98 38" {...st} strokeWidth={6} />}
  </>
);

export const MAKEUP_ICONS: Record<MakeupKind, () => ReactNode> = {
  lips: () => (
    <S><path d="M12 50Q30 30 50 42Q70 30 88 50Q50 60 12 50Z" fill="#e8263b" {...st} />
      <path d="M12 50Q50 60 88 50Q70 80 50 80Q30 80 12 50Z" fill="#ff4d6a" {...st} />
      <ellipse cx="40" cy="64" rx="8" ry="3" fill="#fff" opacity={0.7} /></S>
  ),
  // En las princesas ilustradas 'eyeshadow' es el COLOR de ojos: ojo grande con iris arcoíris.
  eyeshadow: () => (
    <S><defs><linearGradient id="ic-iris" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#22d3c5" /><stop offset="0.5" stopColor="#9b4dff" /><stop offset="1" stopColor="#7a5a3d" /></linearGradient></defs>
      <Eye iris="url(#ic-iris)" /></S>
  ),
  lashes: () => <S><Eye iris="#2fbf4a" lashes={6} /></S>,
  liner: () => <S><Eye iris="#8a5a33" wing /></S>,
  brows: () => (
    <S><path d="M10 62Q40 22 90 44Q86 52 78 52Q44 40 18 66Z" fill="#6b3f22" {...st} />
      <path d="M30 80Q50 72 70 80" fill="none" {...st} opacity={0.35} /></S>
  ),
  blush: () => (
    <S><circle cx="50" cy="50" r="38" fill="#f6c9a4" {...st} />
      <circle cx="30" cy="58" r="10" fill="#ff6f9c" opacity={0.8} /><circle cx="70" cy="58" r="10" fill="#ff6f9c" opacity={0.8} />
      <path d="M38 44v2M62 44v2" {...st} strokeWidth={6} /><path d="M40 70q10 7 20 0" fill="none" {...st} /></S>
  ),
  gloss: () => (
    <S><path d="M12 54Q50 64 88 54Q70 84 50 84Q30 84 12 54Z" fill="#ff8ac6" {...st} />
      <path d="M70 14l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#ffd23f" {...st} strokeWidth={3} /></S>
  ),
  freckles: () => (
    <S><circle cx="50" cy="50" r="38" fill="#f6c9a4" {...st} />
      {[[30, 52], [38, 60], [26, 62], [70, 52], [62, 60], [74, 62]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3.5} fill="#9a6240" />)}</S>
  ),
  sparkle: () => (
    <S>{[[50, 50, 30], [22, 24, 12], [80, 76, 14]].map(([x, y, r], i) => (
      <path key={i} d={`M${x} ${y - r}Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y}Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r}Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y}Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r}Z`} fill={['#ffd23f', '#ff8ac6', '#22d3c5'][i]} {...st} strokeWidth={3} />
    ))}</S>
  ),
};

const gem = (cx: number, cy: number, r: number, c: string) => <circle cx={cx} cy={cy} r={r} fill={c} {...st} strokeWidth={3} />;

export const SLOT_ICONS: Record<WearSlot, () => ReactNode> = {
  dress: () => <S><path d="M38 8h24l-2 16 8 10-6 6 24 52H14l24-52-6-6 8-10z" fill="#ff5fb0" {...st} /><path d="M34 40h32" {...st} stroke="#ffd23f" strokeWidth={6} /></S>,
  top: () => <S><path d="M34 16l-22 12 8 18 10-4v44h40V42l10 4 8-18-22-12q-16 12-32 0z" fill="#3a8bff" {...st} /></S>,
  bottom: () => <S><path d="M28 20h44l18 64q-40 10-80 0z" fill="#9b4dff" {...st} /><path d="M40 24l-6 60M60 24l6 60" {...st} opacity={0.4} /></S>,
  // Capa de princesa / chamarra.
  outer: () => <S><path d="M30 14q20 10 40 0l18 76H12z" fill="#8e44e8" {...st} /><path d="M30 14q20 22 40 0" fill="#c9a1ff" {...st} /><circle cx="50" cy="30" r="5" fill="#ffd23f" {...st} strokeWidth={2} /></S>,
  belt: () => <S><rect x="8" y="40" width="84" height="20" rx="6" fill="#ff5fb0" {...st} />{gem(50, 50, 10, '#ffd23f')}</S>,
  gloves: () => <S><path d="M30 92V50l-8-20q-2-8 6-8l8 14V14q0-6 6-6t6 6v20V10q0-6 6-6t6 6v26V16q0-6 6-6t6 6v34l-6 42z" fill="#c9e7ff" {...st} /></S>,
  shoes: () => <S><path d="M10 66c0-12 6-22 14-22l10 12q12 6 20 12c2 8-2 14-10 14H18q-8 0-8-16z" fill="#ff5fb0" {...st} /><path d="M54 60c0-10 6-18 12-18l8 10q10 6 16 10c2 6-2 12-8 12H60q-6 0-6-14z" fill="#9b4dff" {...st} /></S>,
  hat: () => <S><path d="M12 72L18 30L36 52L50 22L64 52L82 30L88 72Z" fill="#ffd23f" {...st} /><rect x="12" y="72" width="76" height="12" rx="4" fill="#ff5fb0" {...st} />{gem(50, 60, 6, '#22d3c5')}</S>,
  veil: () => <S><path d="M50 10q34 4 38 80H12q4-76 38-80z" fill="#e8f4ff" opacity={0.95} {...st} /><path d="M30 40q20 10 40 0M24 64q26 10 52 0" fill="none" {...st} opacity={0.35} /><path d="M40 12l10 6 10-6" fill="#ffd23f" {...st} strokeWidth={3} /></S>,
  earrings: () => <S><path d="M30 14v16M70 14v16" {...st} />{gem(30, 46, 14, '#22d3c5')}{gem(70, 46, 14, '#22d3c5')}<path d="M30 62v10M70 62v10" {...st} />{gem(30, 80, 7, '#ff5fb0')}{gem(70, 80, 7, '#ff5fb0')}</S>,
  necklace: () => <S><path d="M14 20q36 70 72 0" fill="none" {...st} stroke="#f2c230" strokeWidth={6} /><path d="M50 62l14 14-14 16-14-16z" fill="#ff5fb0" {...st} /></S>,
  bracelet: () => <S><ellipse cx="50" cy="52" rx="38" ry="26" fill="none" {...st} stroke="#f2c230" strokeWidth={10} />{gem(50, 26, 9, '#9b4dff')}{gem(22, 40, 6, '#22d3c5')}{gem(78, 40, 6, '#22d3c5')}</S>,
  // En las princesas este slot es la pulsera de la otra mano.
  ring: () => <S><ellipse cx="50" cy="52" rx="38" ry="26" fill="none" {...st} stroke="#c0c6d8" strokeWidth={10} />{gem(50, 26, 9, '#ff5fb0')}{gem(22, 40, 6, '#3a8bff')}{gem(78, 40, 6, '#3a8bff')}</S>,
  glasses: () => <S><circle cx="28" cy="52" r="18" fill="#c9e7ff" {...st} /><circle cx="72" cy="52" r="18" fill="#c9e7ff" {...st} /><path d="M46 50q4-4 8 0" fill="none" {...st} /></S>,
  hairAcc: () => <S><path d="M50 50L12 28q-8 22 0 44zM50 50l38-22q8 22 0 44z" fill="#ff5fb0" {...st} />{gem(50, 50, 10, '#ffd23f')}</S>,
  bag: () => <S><path d="M34 34q0-20 16-20t16 20" fill="none" {...st} strokeWidth={6} /><rect x="16" y="34" width="68" height="54" rx="12" fill="#ff8ac6" {...st} />{gem(50, 58, 7, '#ffd23f')}</S>,
  handL: () => <S><path d="M20 88L66 34" {...st} stroke="#9b4dff" strokeWidth={8} /><path d="M72 8l6 14 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#ffd23f" {...st} strokeWidth={3} /></S>,
  legwear: () => <S><path d="M30 8h16v60q0 8 4 14l-4 10H22q-4-8 0-12 6-6 8-12zM54 8h16v58q0 8 6 14l-2 12H56q-6-8-4-14 2-6 2-12z" fill="#ff9ad5" {...st} /><path d="M30 24h16M54 24h16M30 40h16M54 40h16" {...st} stroke="#fff" strokeWidth={5} /></S>,
  scarf: () => <S><path d="M14 30q36 26 72 0l-4 18q-32 20-64 0z" fill="#ff6f9c" {...st} /><path d="M58 44l10 46h-16l-6-40z" fill="#ff6f9c" {...st} /><path d="M54 70h12M56 80h12" {...st} stroke="#fff" /></S>,
  handR: () => <S><path d="M50 8L72 40L60 92H40L28 40Z" fill="#8fd3ff" {...st} /><path d="M50 8L50 92M28 40h44" {...st} opacity={0.4} /></S>,
};
