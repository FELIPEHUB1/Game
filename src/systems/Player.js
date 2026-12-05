import * as THREE from 'three';
import { getHeight } from '../world/terrain.js';

const SENS = 0.0042;       // rad por pixel
const EYE = 1.7;           // altura dos olhos (m)
const WALK = 3.2, RUN = 6.5;

export class Player {
  constructor(camera) {
    this.camera = camera;
    camera.rotation.order = 'YXZ';
    this.pos = new THREE.Vector3(0, getHeight(0, 0) + EYE, 0);
    this.yaw = 0; this.pitch = 0;
    this.vx = 0; this.vz = 0;
    this.running = false;
  }

  update(dt, controls) {
    const look = controls.consumeLook();
    this.yaw -= look.x * SENS;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - look.y * SENS));

    const { x: mx, y: my } = controls.move;
    const mag = Math.min(1, Math.hypot(mx, my));
    this.running = mag > 0.85;
    const speed = (this.running ? RUN : WALK) * mag;

    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const tx = (-sin * my + cos * mx) * (mag ? speed / mag : 0);
    const tz = (-cos * my - sin * mx) * (mag ? speed / mag : 0);
    const k = Math.min(1, dt * 10);                 // aceleração suave
    this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
    this.pos.x += this.vx * dt; this.pos.z += this.vz * dt;

    const ground = getHeight(this.pos.x, this.pos.z) + EYE;
    this.pos.y += (ground - this.pos.y) * Math.min(1, dt * 14);

    this.camera.position.copy(this.pos);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }
}
