import { fbm } from '../utils/noise.js';

/** Altura do terreno em (x,z). Determinística: chunks vizinhos casam sem costuras.
 *  Mais tarde as fases da cidade vão achatar o terreno aqui (máscara urbana). */
export function getHeight(x, z) {
  const hills = (fbm(x * 0.0035, z * 0.0035, 4) - 0.45) * 34;
  const detail = fbm(x * 0.04, z * 0.04, 2) * 1.2;
  return hills + detail;
}
