/** Faz as texturas usarem coordenadas do MUNDO (em metros), em InstancedMesh.
 *  mode 'ground': tile no plano XZ.  mode 'facade': fachada (janelas alinhadas por andar). */
export function patchWorldUV(material, mode, tileX, tileY = tileX, baseY = 0) {
  const f = (n) => Number(n).toFixed(4);
  const expr = mode === 'facade'
    ? `( normal.y > 0.5 ) ? vec2( 0.0156, 0.883 )
       : ( abs( normal.x ) > 0.5
           ? vec2( wpU.z / ${f(tileX)}, ( wpU.y - ${f(baseY)} ) / ${f(tileY)} )
           : vec2( wpU.x / ${f(tileX)}, ( wpU.y - ${f(baseY)} ) / ${f(tileY)} ) )`
    : `vec2( wpU.x, wpU.z ) / ${f(tileX)}`;

  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      {
        vec4 wpU = modelMatrix * instanceMatrix * vec4( position, 1.0 );
        vec2 wuv = ${expr};
        #ifdef USE_MAP
          vMapUv = wuv;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = wuv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = wuv;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv = wuv;
        #endif
      }`
    );
  };
  material.customProgramCacheKey = () => `wuv:${mode}:${tileX}:${tileY}:${baseY}`;
  return material;
}
