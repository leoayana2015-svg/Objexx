import * as THREE from 'three';
import { edgeSupport } from './van-edge.js';
import { FLOOR_Y } from './pool-physics.js';
import { axleInset } from './supervan.js';

// The detailed rig has transparent windows. Its pose includes suspension,
// pitch and roll, even after the driver has left a sinking Supervan.
export function createVanWaterline() {
  const cabinInWater = { value: false };
  const vanInset = { value: 0 };
  const worldToCabin = { value: new THREE.Matrix4() };
  function update(van, remoteSinking = false) {
    cabinInWater.value = !!(edgeSupport(van) || (van.pink ? van.floating : van.sinking || remoteSinking));
    if (!cabinInWater.value) return;
    vanInset.value = axleInset(van.pink);
    van.visualRoot.updateWorldMatrix(true, false);
    worldToCabin.value.copy(van.visualRoot.matrixWorld).invert();
  }
  const point = new THREE.Vector3();
  function blocksSpray(drop) {
    if (!cabinInWater.value) return false;
    const { x, y, z } = point.copy(drop).applyMatrix4(worldToCabin.value);
    return Math.abs(x) < 1.88 && z > -4.5 + vanInset.value && z < 4.37 - vanInset.value && y > .24 && y < 3.74;
  }
  return { uniforms: { cabinInWater, vanInset, worldToCabin }, update, blocksSpray };
}

export const waterlineUniforms = `
  uniform bool cabinInWater;
  uniform float vanInset;
  uniform mat4 worldToCabin;
`;

// Follow the sloping windshield and narrowing roof as the surface rises.
// Above the roof the water is continuous again, including over a sunken van.
export const dryCabin = `
  if (cabinInWater) {
    vec3 q = (worldToCabin * vec4(surface, 1.)).xyz;
    float upper = max(0., q.y - 2.12);
    float width = 1.78 - .24 * upper - .16 * smoothstep(3.38, 3.69, q.y);
    float front = 3.34 - .90 * max(0., q.y - 2.29);
    float rear = -4.43 + .12 * upper;
    if (q.y > .45 && q.y < 3.64 && abs(q.x) < width &&
        q.z > rear + vanInset && q.z < front - vanInset) discard;
  }
`;

// Press the floats below the axles, stopping just above the tiles. The
// instance matrices scale along the cord only, so Y is in world units.
export function submergeLaneRopes(material, waterline) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, waterline.uniforms);
    shader.vertexShader = waterlineUniforms + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      if (cabinInWater) {
        vec4 lane = modelMatrix * instanceMatrix * vec4(position.x, 0., 0., 1.);
        vec3 q = (worldToCabin * lane).xyz;
        vec2 gap = abs(q.xz) - vec2(2.1, 4.76 - vanInset);
        float weight = 1. - smoothstep(0., 1.65, max(gap.x, gap.y));
        transformed.y -= clamp(q.y + .39, 0., lane.y - (${FLOOR_Y} + .18)) * weight;
      }
    `);
  };
}
