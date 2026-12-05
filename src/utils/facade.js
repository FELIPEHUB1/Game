import * as THREE from 'three';

const S = 512, N = 4, C = S / N;   // textura 512px = 4x4 janelas

function lcg(seed) { let s = seed; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

function heightToNormal(src, strength = 3) {
  const w = src.width, h = src.height;
  const s = src.getContext('2d').getImageData(0, 0, w, h).data;
  const H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const ctx = out.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 2, y) - H(x - 2, y)) * strength;
    const dy = (H(x, y + 2) - H(x, y - 2)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255;
    d[i + 1] = (dy / l * 0.5 + 0.5) * 255;     // formato OpenGL (Y para cima)
    d[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

/** Gera fachada de prédio: albedo, normal, roughness e emissive (janelas acesas à noite). */
export function createFacadeTextures() {
  const rnd = lcg(1337);
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const col = mk(), rou = mk(), emi = mk(), hei = mk();
  const c = col.getContext('2d'), r = rou.getContext('2d'), e = emi.getContext('2d'), h = hei.getContext('2d');

  c.fillStyle = '#d6d1c8'; c.fillRect(0, 0, S, S);
  for (let k = 0; k < 3000; k++) {
    const v = 185 + (rnd() * 55 | 0);
    c.fillStyle = `rgba(${v},${v - 3},${v - 8},0.25)`;
    c.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  r.fillStyle = '#d9d9d9'; r.fillRect(0, 0, S, S);       // parede: rugosa (0.85)
  e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  h.fillStyle = '#d0d0d0'; h.fillRect(0, 0, S, S);

  for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
    const x = gx * C, y = gy * C;
    const wx = x + 22, wy = y + 18, ww = C - 44, wh = C - 44;

    c.fillStyle = '#b8b3a9'; c.fillRect(x, y + C - 14, C, 14);          // laje entre andares
    h.fillStyle = '#e4e4e4'; h.fillRect(x, y + C - 14, C, 14);

    c.fillStyle = '#ece9e2'; c.fillRect(wx - 3, wy - 3, ww + 6, wh + 6); // moldura
    h.fillStyle = '#f0f0f0'; h.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

    const g = c.createLinearGradient(wx, wy, wx + ww, wy + wh);          // vidro
    g.addColorStop(0, '#34485c'); g.addColorStop(0.5, '#18222d'); g.addColorStop(1, '#2d3f50');
    c.fillStyle = g; c.fillRect(wx, wy, ww, wh);
    c.fillStyle = '#dad7d0'; c.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);   // divisão central

    r.fillStyle = '#262626'; r.fillRect(wx, wy, ww, wh);                 // vidro: liso (0.15)
    h.fillStyle = '#505050'; h.fillRect(wx, wy, ww, wh);                 // vidro: embutido

    if (rnd() < 0.38) {                                                  // janela acesa
      e.globalAlpha = 0.55 + rnd() * 0.45;
      e.fillStyle = `rgb(255,${190 + (rnd() * 50 | 0)},${110 + (rnd() * 60 | 0)})`;
      e.fillRect(wx, wy, ww, wh);
      e.globalAlpha = 1;
    }
  }

  const tex = (cv, srgb) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return {
    map: tex(col, true),
    normal: tex(heightToNormal(hei), false),
    roughness: tex(rou, false),
    emissive: tex(emi, true),
  };
}
