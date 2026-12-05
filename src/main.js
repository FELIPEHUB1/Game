import * as THREE from 'three';
import { DayNight } from './systems/DayNight.js';
import { Player } from './systems/Player.js';
import { MobileControls } from './systems/MobileControls.js';
import { ChunkManager } from './world/ChunkManager.js';
import { City } from './world/City.js';

// ---- Qualidade (ajuste aqui se esquentar/cair FPS) ----
const MAX_DPR = 1.5;

const renderer = new THREE.WebGLRenderer({
  antialias: false, stencil: false, powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_DPR));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.15, 1500);

const dayNight = new DayNight(scene, renderer);
const world = new ChunkManager(scene);
const city = new City(scene);
const controls = new MobileControls();
const player = new Player(camera);
player.collider = city;

dayNight.update(0, camera);
dayNight._bakeEnv();
world.flush(player.pos.x, player.pos.z);
city.update(player.pos.x, player.pos.z, dayNight.night);

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

const debug = document.getElementById('hud-debug');
const clock = new THREE.Clock();
let frames = 0, acc = 0;

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt, controls);
  world.update(player.pos.x, player.pos.z);
  dayNight.update(dt, camera);
  city.update(player.pos.x, player.pos.z, dayNight.night);
  renderer.render(scene, camera);

  frames++; acc += dt;
  if (acc >= 0.5) {
    debug.textContent =
      `${Math.round(frames / acc)} FPS  ${dayNight.clock}\n` +
      `draw ${renderer.info.render.calls}  tris ${(renderer.info.render.triangles / 1000) | 0}k\n` +
      `x ${player.pos.x | 0}  z ${player.pos.z | 0}`;
    frames = 0; acc = 0;
  }
});
