import * as THREE from 'three';

/** Textura procedural de granulado (usada até/senão existir a textura PBR real). */
export function noiseTexture(r, g, b, variance = 20, size = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.fillRect(0, 0, size, size);

  // manchas grandes (repetem nas bordas para não criar emenda)
  for (let k = 0; k < 70; k++) {
    const x = Math.random() * size, y = Math.random() * size, rad = 10 + Math.random() * 40;
    const v = (Math.random() - 0.5) * variance * 1.6;
    ctx.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 255})`;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      ctx.beginPath(); ctx.arc(x + dx * size, y + dy * size, rad, 0, 6.2832); ctx.fill();
    }
  }
  // grão fino
  const img = ctx.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * variance;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
