import * as THREE from 'three';
import { applyPBR } from '../utils/pbr.js';
import { patchWorldUV } from '../utils/worldUV.js';
import { noiseTexture } from '../utils/procTex.js';
import { createFacadeTextures } from '../utils/facade.js';
import { CELL, ROAD, WALK, NX, NZ, CITY_Y, WALK_H } from './cityConfig.js';
import { genBlock, PALETTE } from './cityLayout.js';

const RADIUS = 4;          // quarteirões carregados ao redor (~380 m)
const FLOOR_H = 3.4;
const H = ROAD / 2;

/** Cidade em InstancedMesh: ruas, faixas, calçadas, prédios e postes.
 *  Só os quarteirões perto do jogador existem; ao mudar de quarteirão tudo é remontado. */
export class City {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.ci = NaN; this.cj = NaN;
    this._m4 = new THREE.Matrix4();
    this._col = new THREE.Color();

    const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
    const box = new THREE.BoxGeometry(1, 1, 1);                 // centrada
    const boxBase = new THREE.BoxGeometry(1, 1, 1); boxBase.translate(0, 0.5, 0);   // base em y=0
    const pole = new THREE.CylinderGeometry(0.07, 0.11, 7, 6); pole.translate(0, 3.5, 0);

    // Asfalto
    const asphalt = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
    asphalt.map = noiseTexture(52, 53, 56, 24);
    applyPBR(asphalt, 'asphalt');
    patchWorldUV(asphalt, 'ground', 8);

    // Calçada
    const concrete = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 });
    concrete.map = noiseTexture(176, 174, 168, 20);
    applyPBR(concrete, 'concrete');
    patchWorldUV(concrete, 'ground', 3);

    // Faixas pintadas
    const paint = new THREE.MeshStandardMaterial({
      color: 0xe9e6dc, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
    });

    // Prédios (fachada procedural com janelas, relevo, reflexo e luz noturna)
    const f = createFacadeTextures();
    this.facadeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: f.map, normalMap: f.normal, roughnessMap: f.roughness, roughness: 1, metalness: 0.05,
      emissive: 0xffffff, emissiveMap: f.emissive, emissiveIntensity: 0,
    });
    this.facadeMat.normalScale.set(0.8, 0.8);
    patchWorldUV(this.facadeMat, 'facade', 12.8, 13.6, CITY_Y);

    const metal = new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.6, metalness: 0.8 });
    this.lampMat = new THREE.MeshStandardMaterial({
      color: 0x222222, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.4,
    });

    this.roads = this._inst(plane, asphalt, 400, false, true);
    this.walks = this._inst(box, concrete, 600, true, true);
    this.marks = this._inst(plane, paint, 6000, false, true);
    this.buildings = this._inst(boxBase, this.facadeMat, 1000, true, true, true);
    this.poles = this._inst(pole, metal, 1300, true, false);
    this.lamps = this._inst(box, this.lampMat, 1300, false, false);
  }

  _inst(geo, mat, cap, cast, receive, withColor = false) {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.userData.cap = cap; m.count = 0;
    m.frustumCulled = false;
    m.castShadow = cast; m.receiveShadow = receive;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (withColor) m.setColorAt(0, this._col.setRGB(1, 1, 1));
    this.scene.add(m);
    return m;
  }

  _put(m, x, y, z, sx, sy, sz) {
    if (m.count >= m.userData.cap) return -1;
    const k = m.count++;
    this._m4.makeScale(sx, sy, sz); this._m4.setPosition(x, y, z);
    m.setMatrixAt(k, this._m4);
    return k;
  }

  _rebuild(ci, cj) {
    for (const m of [this.roads, this.walks, this.marks, this.buildings, this.poles, this.lamps]) m.count = 0;
    this.colliders.length = 0;

    const iMin = Math.max(-NX, ci - RADIUS), iMax = Math.min(NX, ci + RADIUS + 1);
    const jMin = Math.max(-NZ, cj - RADIUS), jMax = Math.min(NZ, cj + RADIUS + 1);
    const mark = (x, z, sx, sz) => this._put(this.marks, x, 0.02, z, sx, 1, sz);
    const S = CELL - ROAD;                                  // lado do quarteirão (82 m)

    for (let i = iMin; i <= iMax; i++) for (let j = jMin; j <= jMax; j++) {
      const x = i * CELL, z = j * CELL;

      // ---- ruas ----
      this._put(this.roads, x, 0, z, ROAD, 1, ROAD);                                  // cruzamento
      if (i < NX) this._put(this.roads, x + CELL / 2, 0, z, S, 1, ROAD);              // rua leste-oeste
      if (j < NZ) this._put(this.roads, x, 0, z + CELL / 2, ROAD, 1, S);              // rua norte-sul

      // ---- faixa central tracejada ----
      if (i < NX) for (let k = 0; k < 8; k++) mark(x + H + 9.5 + k * 8, z, 3, 0.2);
      if (j < NZ) for (let k = 0; k < 8; k++) mark(x, z + H + 9.5 + k * 8, 0.2, 3);

      // ---- faixas de pedestre nos 4 braços do cruzamento ----
      for (let k = 0; k < 8; k++) {
        const o = (k - 3.5) * 1.5;
        if (i > -NX) mark(x - H - 3, z + o, 3, 0.8);
        if (i < NX) mark(x + H + 3, z + o, 3, 0.8);
        if (j > -NZ) mark(x + o, z - H - 3, 0.8, 3);
        if (j < NZ) mark(x + o, z + H + 3, 0.8, 3);
      }

      if (i >= NX || j >= NZ) continue;

      // ---- calçadas (anel de 4 faixas em volta do quarteirão) ----
      const cx = x + CELL / 2, cz = z + CELL / 2, sh = WALK_H - CITY_Y;
      this._put(this.walks, cx, CITY_Y + sh / 2, z + H + WALK / 2, S, sh, WALK);
      this._put(this.walks, cx, CITY_Y + sh / 2, z + CELL - H - WALK / 2, S, sh, WALK);
      this._put(this.walks, x + H + WALK / 2, CITY_Y + sh / 2, cz, WALK, sh, S - 2 * WALK);
      this._put(this.walks, x + CELL - H - WALK / 2, CITY_Y + sh / 2, cz, WALK, sh, S - 2 * WALK);

      // ---- prédios ----
      for (const b of genBlock(i, j)) {
        const hgt = b.floors * FLOOR_H;
        const k = this._put(this.buildings, b.x, CITY_Y - 0.05, b.z, b.w, hgt, b.d);
        if (k >= 0) {
          this._col.setHex(PALETTE[b.color]).multiplyScalar(b.shade);
          this.buildings.setColorAt(k, this._col);
          this.colliders.push({ x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2 });
        }
      }

      // ---- postes de luz ----
      for (let k = 0; k < 3; k++) {
        const t = 16 + k * 32;
        const sx = x + t, sz = z + t;
        let pz = z + H + 1;           this._pole(sx, pz, 0, -0.7, true);
        pz = z + CELL - H - 1;        this._pole(sx, pz, 0, 0.7, true);
        let px = x + H + 1;           this._pole(px, sz, -0.7, 0, false);
        px = x + CELL - H - 1;        this._pole(px, sz, 0.7, 0, false);
      }
    }

    for (const m of [this.roads, this.walks, this.marks, this.buildings, this.poles, this.lamps]) {
      m.instanceMatrix.needsUpdate = true;
    }
    this.buildings.instanceColor.needsUpdate = true;
  }

  _pole(px, pz, ox, oz, alongX) {
    this._put(this.poles, px, WALK_H, pz, 1, 1, 1);
    this._put(this.lamps, px + ox, WALK_H + 6.95, pz + oz, alongX ? 0.5 : 1.2, 0.15, alongX ? 1.2 : 0.5);
  }

  /** Chame todo frame. night: 0 (dia) a 1 (noite). */
  update(px, pz, night = 0) {
    const ci = Math.floor(px / CELL), cj = Math.floor(pz / CELL);
    if (ci !== this.ci || cj !== this.cj) { this.ci = ci; this.cj = cj; this._rebuild(ci, cj); }
    this.facadeMat.emissiveIntensity = night * 1.6;
    this.lampMat.emissiveIntensity = night * 4;
  }

  /** Empurra o jogador para fora dos prédios (círculo x retângulo). */
  resolve(pos, r) {
    for (const b of this.colliders) {
      const cx = Math.max(b.x0, Math.min(pos.x, b.x1));
      const cz = Math.max(b.z0, Math.min(pos.z, b.z1));
      const dx = pos.x - cx, dz = pos.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2), k = (r - d) / d;
        pos.x += dx * k; pos.z += dz * k;
      } else {
        const l = pos.x - b.x0, rr = b.x1 - pos.x, t = pos.z - b.z0, bb = b.z1 - pos.z;
        const m = Math.min(l, rr, t, bb);
        if (m === l) pos.x = b.x0 - r; else if (m === rr) pos.x = b.x1 + r;
        else if (m === t) pos.z = b.z0 - r; else pos.z = b.z1 + r;
      }
    }
  }
}
