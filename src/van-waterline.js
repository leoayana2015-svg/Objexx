import * as THREE from 'three';

// Both wave shaders and the lane ropes sample the same body transform.
// Only the moving rig has clear windows. Parked copies use opaque glass.
export function createVanWaterline() {
  const floating = { value: false };
  const worldToCabin = { value: new THREE.Matrix4() };
  function update(van) {
    floating.value = !!(van.pink && van.floating);
    if (!floating.value) return;
    van.visualRoot.updateWorldMatrix(true, false);
    worldToCabin.value.copy(van.visualRoot.matrixWorld).invert();
  }
  const point = new THREE.Vector3();
  function blocksSpray(drop) {
    if (!floating.value) return false;
    const { x, y, z } = point.copy(drop).applyMatrix4(worldToCabin.value);
    return Math.abs(x) < 1.88 && z > -3.06 && z < 2.93 && y > .24 && y < 3.74;
  }
  return { uniforms: { floating, worldToCabin }, update, blocksSpray };
}

export const waterlineUniforms = `
  uniform bool floating;
  uniform mat4 worldToCabin;
`;

// Test each displaced surface point in the short model's own coordinates.
// The mask ends inside the hull so the water still meets the outside panels.
export const dryCabin = `
  if (floating) {
    vec3 q = (worldToCabin * vec4(surface, 1.)).xyz;
    if (q.y > .45 && q.y < 3.48 && abs(q.x) < 1.75 && q.z > -2.92 && q.z < 1.85) discard;
  }
`;

// Press the floats below the axles with a smooth transition on either side.
// The instance matrices scale along the cord only, so Y is in world units.
export function submergeLaneRopes(material, waterline) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, waterline.uniforms);
    shader.vertexShader = waterlineUniforms + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      if (floating) {
        vec3 q = (worldToCabin * modelMatrix * instanceMatrix * vec4(position.x, 0., 0., 1.)).xyz;
        vec2 gap = abs(q.xz) - vec2(2.1, 3.32);
        float weight = 1. - smoothstep(0., 1.65, max(gap.x, gap.y));
        transformed.y -= max(0., q.y + .39) * weight;
      }
    `);
  };
}
