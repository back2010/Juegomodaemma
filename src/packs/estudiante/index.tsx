/** Paquete ilustrado "estudiante" (Student Girl Character de igrastudios, D19). */
import { createPack, type PackManifest } from '../createPack';
import manifest from './manifest.json';

export const FAMILY = 'estudiante';

export default createPack(manifest as unknown as PackManifest, {
  family: FAMILY,
  prefix: 'st',
  dolls: [['st-vale', 'Vale'], ['st-cami', 'Cami'], ['st-reni', 'Reni'], ['st-sara', 'Sara'], ['st-lucy', 'Lucy'], ['st-dani', 'Dani']],
  // 10 tonos de piel en el paquete: se reparten de claro a oscuro.
  bodies: [0, 2, 4, 6, 8, 9],
  hairName: 'peinado',
  colorful: ['8', '2', '5', '3', '9', '6'],
});
