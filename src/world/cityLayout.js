import { CELL, ROAD, WALK, LOT } from './cityConfig.js';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function cellRng(i, j) {
  return mulberry32((Math.imul(i + 1000, 73856093) ^ Math.imul(j + 1000, 19349663)) >>> 0);
}

export const PALETTE = [0xe0d9cc, 0xc4cbd2, 0xcdbba5, 0xaab6bb, 0xe6dccb, 0xa3adb3, 0xc7a58b, 0xece7dc];

/** 1 no centro (prédios altos), caindo para os subúrbios. */
export function downtown(x, z) { return Math.exp(-((x * x) / (700 * 700) + (z * z) / (260 * 260))); }

/** Prédios de um quarteirão (determinístico: sempre igual para o mesmo i,j). */
export function genBlock(i, j) {
  const rnd = cellRng(i, j);
  const x0 = i * CELL + ROAD / 2 + WALK, z0 = j * CELL + ROAD / 2 + WALK;
  const f = downtown(x0 + LOT / 2, z0 + LOT / 2);
  const out = [];
  if (rnd() < 0.1) return out;                         // praça / terreno com grama
  const pick = () => { const r = rnd(); return f > 0.4 ? (r < 0.5 ? 1 : r < 0.85 ? 2 : 3) : (r < 0.2 ? 1 : r < 0.6 ? 2 : 3); };
  const nx = pick(), nz = pick(), cw = LOT / nx, cd = LOT / nz;
  for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) {
    if (rnd() < 0.07) continue;                        // lote vazio
    const w = Math.min(46, Math.max(9, cw - 3 - rnd() * 4));
    const d = Math.min(46, Math.max(9, cd - 3 - rnd() * 4));
    let floors = 2 + Math.floor(Math.pow(rnd(), 1.6) * (7 + 34 * f));
    if (rnd() < 0.01 + 0.04 * f) floors += 10;         // arranha-céu ocasional
    out.push({
      x: x0 + (a + 0.5) * cw, z: z0 + (b + 0.5) * cd, w, d, floors,
      color: Math.floor(rnd() * PALETTE.length), shade: 0.85 + rnd() * 0.3,
    });
  }
  return out;
}
