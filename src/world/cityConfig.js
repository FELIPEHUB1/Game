// Constantes da cidade (sem imports: pode ser usado em qualquer módulo)
export const CELL = 96;            // distância entre eixos de ruas (m)
export const ROAD = 14;            // largura da rua
export const WALK = 3;             // largura da calçada
export const LOT = CELL - ROAD - 2 * WALK;   // lote útil dentro do quarteirão (76 m)
export const NX = 14;              // quarteirões de cada lado em X (cidade longa: ~2,7 km)
export const NZ = 4;               // quarteirões de cada lado em Z (~0,77 km)
export const CITY_Y = -0.2;        // altura do chão dos lotes
export const WALK_H = 0.14;        // topo da calçada
export const HX = NX * CELL + ROAD / 2;
export const HZ = NZ * CELL + ROAD / 2;
const FADE = 140;                  // transição cidade -> morros (m)

/** 1 dentro da cidade, cai suavemente para 0 fora dela. */
export function urbanMask(x, z) {
  const dx = Math.max(Math.abs(x) - HX, 0), dz = Math.max(Math.abs(z) - HZ, 0);
  const t = Math.min(1, Math.hypot(dx, dz) / FADE);
  return 1 - t * t * (3 - 2 * t);
}

export function inCity(x, z) { return Math.abs(x) <= HX && Math.abs(z) <= HZ; }

/** Altura do chão dentro da cidade: rua, calçada ou lote. */
export function cityGround(x, z) {
  const lx = ((x % CELL) + CELL) % CELL, lz = ((z % CELL) + CELL) % CELL;
  const m = Math.min(lx, CELL - lx, lz, CELL - lz);   // distância até a rua mais próxima
  if (m < ROAD / 2) return 0;
  if (m < ROAD / 2 + WALK) return WALK_H;
  return CITY_Y;
}
