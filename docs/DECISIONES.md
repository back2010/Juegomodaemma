# Registro de decisiones técnicas

- D1. Arte como componentes React-SVG parametrizados por paleta; PNG solo como salida.
- D2. viewBox común `0 0 600 1000`; cuerpo compartido entre muñecas (`art/kit/body.tsx`), con ropa interior base.
- D3. Sin react-router: `gameStore.screen`.
- D4. localStorage (`persist`) para ajustes, looks y progreso; IndexedDB (`idb`) para creaciones e imágenes.
- D5. Voz: Web Speech API detrás de `SpeechEngine`; efectos sintetizados con WebAudio.
- D6. Scheduler como reducer puro con reloj inyectado; solo cuenta tiempo activo.
- D7. La pantalla sigue montada (`inert`) bajo overlays; además snapshot persistido.
- D8. Etapa 0 implementada por el orquestador.
- D9. `Placement` en ítems/maquillaje: 'abs' | {anchor} | {pair} (pair espeja el lado derecho).
- D10. Equipar un slot quita solo los ítems que lo ocultarían (p.ej. blusa quita vestido; moño quita sombrero
  'compress'). Todo lo demás se conserva.
- D11. Miniaturas: ítems 'abs' recortan la muñeca (`SLOT_THUMB`); ítems anclados se dibujan solos en coordenadas locales.
- D12. Pantalla ▶ inicial en cada carga: desbloquea audio en iPad.
- D13. Versiones: React 19, Vite 8, TypeScript 5.9, Zustand 5, Vitest 5, Playwright 1.63 (preinstalado).
- D14. Un lock NO pausa el conteo: solo retrasa la invitación (evita congelar el contador si un lock no se libera).
- D15. Los overlays del scheduler empiezan bajo la TopBar; durante invitación/actividad la TopBar solo muestra el
  candado de adultos (para poder cancelar una actividad obligatoria).
- D16. Arte ilustrado por paquetes (primero "princesa", Princess Icy de igrastudios). `scripts/build-pack.py`
  recorta todas las capas a un área común, las escala (WebP) y genera colores extra (rojo, rosa, amarillo,
  verde, naranja, turquesa) y 3 tonos de piel más. `src/packs/<id>` las convierte en muñecas, prendas,
  peinados y maquillaje del catálogo; cada elemento tiene `family` y la muñeca solo usa su familia. El arte
  SVG original queda en el catálogo (pruebas/respaldo) pero el juego solo muestra `playableDolls`.
- D17. Los recursos de paquetes comprados no deben publicarse sueltos: el repositorio debe ser privado.
- D18. Fondos comprados (`src/packs/fondos`): elegibles para las pantallas (botón en la barra) y primeros en la foto.
- D19. `src/packs/createPack.tsx` es la fábrica común de paquetes ilustrados; cada paquete es una familia.
  Segundo paquete: "estudiante" (Student Girl, 10 tonos de piel, sin ropa interior: se usa el traje de baño
  como base fija). Slots nuevos: `legwear` (leggings, calcetas, medias) y `scarf` (bufanda).
