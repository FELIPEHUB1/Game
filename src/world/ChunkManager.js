import * as THREE from 'three';
import { getHeight } from './terrain.js';
import { fbm } from '../utils/noise.js';
import { applyPBR } from '../utils/pbr.js';

export const CHUNK_SIZE = 64;   // metros
const SEG = 24;                 // quads por lado (1152 tris/chunk)
const RADIUS = 6;               // chunks ao redor (~384 m)
const TILE = 4;                 // metros por repetição de textura
const VERTS = (SEG + 1) * (SEG + 1);

export class ChunkManager {
  constructor(scene) {
    this.scene = scene;
    this.chunks = new Map();
    this.pool = [];
    this.queue = [];
    this.cx = NaN; this.cz = NaN;

    this.material = new THREE.MeshStandardMaterial({
      color: 0x5f8a3c, vertexColors: true, roughness: 1, metalness: 0,
    });
    applyPBR(this.material, 'grass');

    // índices compartilhados por todos os chunks
    const idx = new Uint16Array(SEG * SEG * 6);
    let k = 0;
    for (let j = 0; j < SEG; j++) for (let i = 0; i < SEG; i++) {
      const a = j * (SEG + 1) + i, b = a + 1, c = a + SEG + 1, d = c + 1;
      idx.set([a, c, b, b, c, d], k); k += 6;
    }
    this.index = new THREE.BufferAttribute(idx, 1);
  }

  _makeMesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VERTS * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(VERTS * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(VERTS * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(VERTS * 3), 3));
    g.setIndex(this.index);
    const m = new THREE.Mesh(g, this.material);
    m.receiveShadow = true;
    m.matrixAutoUpdate = false; // vértices já estão em coordenadas do mundo
    return m;
  }

  _fill(mesh, cx, cz) {
    const g = mesh.geometry;
    const P = g.attributes.position.array, N = g.attributes.normal.array;
    const U = g.attributes.uv.array, C = g.attributes.color.array;
    const x0 = cx * CHUNK_SIZE, z0 = cz * CHUNK_SIZE, step = CHUNK_SIZE / SEG;
    let i = 0;
    for (let j = 0; j <= SEG; j++) for (let k = 0; k <= SEG; k++, i++) {
      const x = x0 + k * step, z = z0 + j * step, y = getHeight(x, z);
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;

      // normal por diferenças finitas (sem costura entre chunks)
      const nx = getHeight(x - step, z) - getHeight(x + step, z);
      const nz = getHeight(x, z - step) - getHeight(x, z + step);
      const ny = 2 * step, l = Math.hypot(nx, ny, nz);
      N[i * 3] = nx / l; N[i * 3 + 1] = ny / l; N[i * 3 + 2] = nz / l;

      U[i * 2] = x / TILE; U[i * 2 + 1] = z / TILE;

      // variação de cor para quebrar o padrão repetitivo da textura
      const t = 0.72 + 0.4 * fbm(x * 0.045, z * 0.045, 2);
      const dry = fbm(x * 0.01 + 50, z * 0.01, 2);
      C[i * 3] = t * (0.9 + dry * 0.3); C[i * 3 + 1] = t; C[i * 3 + 2] = t * 0.88;
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.normal.needsUpdate = true;
    g.attributes.uv.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
    g.computeBoundingSphere();
  }

  _load(cx, cz) {
    const key = cx + ',' + cz;
    if (this.chunks.has(key)) return;
    const mesh = this.pool.pop() || this._makeMesh();
    this._fill(mesh, cx, cz);
    this.scene.add(mesh);
    this.chunks.set(key, mesh);
  }

  _plan() {
    const need = new Set(), q = [];
    for (let dz = -RADIUS; dz <= RADIUS; dz++) for (let dx = -RADIUS; dx <= RADIUS; dx++) {
      const d = dx * dx + dz * dz;
      if (d > RADIUS * RADIUS + 1) continue;
      const x = this.cx + dx, z = this.cz + dz, key = x + ',' + z;
      need.add(key);
      if (!this.chunks.has(key)) q.push({ x, z, d });
    }
    for (const [key, mesh] of this.chunks) {
      if (!need.has(key)) { this.scene.remove(mesh); this.pool.push(mesh); this.chunks.delete(key); }
    }
    q.sort((a, b) => a.d - b.d);
    this.queue = q;
  }

  /** Chame todo frame. Gera no máximo 1 chunk por frame (sem engasgos). */
  update(px, pz) {
    const cx = Math.floor(px / CHUNK_SIZE), cz = Math.floor(pz / CHUNK_SIZE);
    if (cx !== this.cx || cz !== this.cz) { this.cx = cx; this.cz = cz; this._plan(); }
    const n = this.queue.shift();
    if (n) this._load(n.x, n.z);
  }

  /** Carrega tudo de uma vez (usar só na inicialização). */
  flush(px, pz) {
    this.update(px, pz);
    while (this.queue.length) { const n = this.queue.shift(); this._load(n.x, n.z); }
  }
}
