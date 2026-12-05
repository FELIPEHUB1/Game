import { fbm } from '../utils/noise.js';
import { urbanMask, inCity, cityGround, CITY_Y } from './cityConfig.js';

/** Altura do terreno (malha). Dentro da cidade é achatado em CITY_Y. */
export function getHeight(x, z) {
  const hills = (fbm(x * 0.0035, z * 0.0035, 4) - 0.45) * 34;
  const detail = fbm(x * 0.04, z * 0.04, 2) * 1.2;
  const base = hills + detail;
  const m = urbanMask(x, z);
  return m > 0 ? base * (1 - m) + CITY_Y * m : base;
}

/** Altura onde o jogador pisa (inclui ruas e calçadas). */
export function getGroundHeight(x, z) {
  return inCity(x, z) ? cityGround(x, z) : getHeight(x, z);
}
