import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class DayNight {
  constructor(scene, renderer) {
    this.scene = scene;
    this.hour = 6.6;          // começa logo após o amanhecer
    this.dayLength = 900;     // segundos reais por dia completo
    this.sunDir = new THREE.Vector3();
    this.night = 0;           // 0 = dia, 1 = noite (usado nas luzes da cidade)

    // Céu visível + cópia para gerar o Environment Map (reflexos)
    this.sky = new Sky(); this.sky.scale.setScalar(1000); scene.add(this.sky);
    this.envScene = new THREE.Scene();
    this.envSky = new Sky(); this.envSky.scale.setScalar(1000); this.envScene.add(this.envSky);
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envRT = null; this.envTimer = 999;

    // Sol com sombras
    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    const s = this.sun.shadow, R = 70;
    s.mapSize.set(2048, 2048);
    Object.assign(s.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 400 });
    s.bias = -0.0003; s.normalBias = 0.06;
    scene.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight(0xbfd8ff, 0x4a4a3a, 0.6);
    scene.add(this.hemi);

    scene.fog = new THREE.FogExp2(0xffffff, 0.004);

    this.cDay = new THREE.Color(0xa9c6e3);
    this.cSunset = new THREE.Color(0xf2905a);
    this.cNight = new THREE.Color(0x05070d);
    this.cWhite = new THREE.Color(1, 0.97, 0.92);
    this.cOrange = new THREE.Color(1, 0.55, 0.25);
    this.tmp = new THREE.Color();
    this.renderer = renderer;
  }

  get clock() {
    const h = Math.floor(this.hour), m = Math.floor((this.hour - h) * 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  update(dt, camera) {
    this.hour = (this.hour + (dt * 24) / this.dayLength) % 24;
    const a = ((this.hour - 6) / 24) * Math.PI * 2;   // 6h nasce, 12h meio-dia, 18h pôr
    this.sunDir.set(Math.cos(a) * 0.9, Math.sin(a), 0.35).normalize();
    const elev = this.sunDir.y;
    const day = smooth(-0.08, 0.2, elev);
    this.night = 1 - day;
    const horizon = (1 - smooth(0, 0.4, elev)) * smooth(-0.25, 0, elev); // dourado/laranja

    // Sky shader
    for (const sky of [this.sky, this.envSky]) {
      const u = sky.material.uniforms;
      u.sunPosition.value.copy(this.sunDir);
      u.turbidity.value = 2 + horizon * 7;
      u.rayleigh.value = 1 + horizon * 2;
      u.mieCoefficient.value = 0.005;
      u.mieDirectionalG.value = 0.8;
    }
    this.sky.position.copy(camera.position);

    // Sol: segue o jogador, ancorado em grade para reduzir tremor da sombra
    const fx = Math.round(camera.position.x / 4) * 4, fz = Math.round(camera.position.z / 4) * 4;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx, 0, fz).addScaledVector(this.sunDir, 150);
    this.sun.intensity = 3.5 * smooth(-0.02, 0.25, elev);
    this.sun.color.lerpColors(this.cWhite, this.cOrange, horizon);

    this.hemi.intensity = 0.07 + 0.55 * day;

    // Neblina acompanha a cor do horizonte
    this.tmp.copy(this.cNight).lerp(this.cDay, day).lerp(this.cSunset, horizon * 0.8);
    this.scene.fog.color.copy(this.tmp);
    this.scene.fog.density = 0.0042 + (1 - day) * 0.002;
    this.hemi.color.copy(this.tmp).lerp(new THREE.Color(0xffffff), 0.3);

    this.renderer.toneMappingExposure = 0.55 + (1 - day) * 0.4;
    this.scene.environmentIntensity = 0.08 + 0.7 * day;

    // Reflexos: regenera o Environment Map de tempos em tempos
    this.envTimer += dt;
    if (this.envTimer > 12) { this.envTimer = 0; this._bakeEnv(); }
  }

  _bakeEnv() {
    const rt = this.pmrem.fromScene(this.envScene);
    this.envRT?.dispose();
    this.envRT = rt;
    this.scene.environment = rt.texture;
  }
}
