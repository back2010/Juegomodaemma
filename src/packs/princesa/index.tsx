/** Paquete ilustrado "princesa" (Princess Icy de igrastudios, D16). */
import { createPack, type PackManifest } from '../createPack';
import manifest from './manifest.json';

export const FAMILY = 'princesa';
const P = (x: number, y: number) => ({ x, y });

export default createPack(manifest as unknown as PackManifest, {
  family: FAMILY,
  prefix: 'pk',
  dolls: [['pk-luna', 'Luna'], ['pk-mia', 'Mía'], ['pk-sofi', 'Sofi'], ['pk-ana', 'Ana'], ['pk-zoe', 'Zoe'], ['pk-nala', 'Nala']],
  names: { Dresses: 'vestido de princesa', Shoes: 'zapatos de cristal', Hats: 'corona' },
  kinds: { Hats: 'corona' },
  hairName: 'peinado de princesa',
  // Anclajes medidos a mano para esta pose (D16).
  anchors: {
    headTop: P(1062, 318), headCenter: P(1062, 425), eyeL: P(1050, 436), eyeR: P(1116, 440),
    browL: P(1048, 404), browR: P(1116, 408), cheekL: P(1015, 470), cheekR: P(1125, 474),
    nose: P(1080, 470), mouth: P(1062, 496), earL: P(985, 430), earR: P(1140, 440),
    neck: P(1040, 545), waist: P(1050, 790), wristL: P(840, 990), wristR: P(1300, 600),
    handL: P(845, 1030), handR: P(1360, 590), ankleL: P(1010, 1640), ankleR: P(1230, 1620),
  },
  crops: { face: [990, 370, 150, 150], hair: [820, 230, 500, 560] },
});
