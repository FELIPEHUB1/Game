import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const BASE = import.meta.env.BASE_URL;

/** Carrega color/normal/roughness de public/textures/<name>/ e aplica no material.
 *  Se faltar arquivo, só avisa no console e o jogo segue com a cor base. */
export function applyPBR(material, name, { anisotropy = 4 } = {}) {
  const load = (file, srgb, slot, onOk) =>
    loader.load(
      `${BASE}textures/${name}/${file}`,
      (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = anisotropy;
        if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
        material[slot] = tex;
        onOk?.();
        material.needsUpdate = true;
      },
      undefined,
      () => console.warn(`[PBR] não encontrado: textures/${name}/${file}`)
    );
  load('color.jpg', true, 'map', () => material.color.set(0xffffff));
  load('normal.jpg', false, 'normalMap');
  load('roughness.jpg', false, 'roughnessMap');
  return material;
}
