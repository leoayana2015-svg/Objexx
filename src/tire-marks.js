import * as THREE from 'three';

// A fixed ring of paired rubber strips. Each mark joins the previous and
// current positions of one rear tire. Both tracks use a single draw call.
export function createTireMarks() {
  const count = 256;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 12), 3);
  const colors = new THREE.BufferAttribute(new Float32Array(count * 16), 4);
  const indices = [];
  for (let i = 0; i < count * 4; i += 4) indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', colors.setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(indices);
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    transparent: true, vertexColors: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  mesh.name = 'Rear tire marks';
  mesh.frustumCulled = false;
  const remaining = new Float32Array(count);
  let previous, cursor = 0;

  function edge(index, axle, side) {
    for (const delta of [-.17, .17]) {
      const offset = side + delta;
      positions.setXYZ(index++, axle.x + offset * axle.c, .079, axle.z - offset * axle.s);
    }
  }

  return function update(dt, van) {
    const sliding = van.occupied && !van.sinking && !van.rollover?.overturned &&
      van.speed > 7 && Math.abs(van.slip) > .09;
    if (!mesh.parent && !sliding) return;
    if (mesh.parent !== van.root.parent) {
      if (mesh.parent) mesh.removeFromParent();
      previous = null;
      remaining.fill(0);
      if (sliding) van.root.parent.add(mesh);
    }
    if (!mesh.parent || (!mesh.visible && !sliding)) return;
    if (sliding) {
      const c = Math.cos(van.heading), s = Math.sin(van.heading);
      const x = van.root.position.x + van.rearAxleOffset * s;
      const z = van.root.position.z + van.rearAxleOffset * c;
      const axle = { x, z, c, s };
      const distance = previous && Math.hypot(x - previous.x, z - previous.z);
      if (distance > .15 && distance < 2) {
        for (const wheel of van.wheelRigs) {
          if (wheel.front) continue;
          edge(cursor * 4, previous, wheel.centerX);
          edge(cursor * 4 + 2, axle, wheel.centerX);
          remaining[cursor] = 2.6;
          cursor = (cursor + 1) % count;
        }
        positions.needsUpdate = true;
      }
      if (!previous || distance > .15) previous = axle;
    } else previous = null;
    mesh.visible = false;
    for (let i = 0; i < count; i++) {
      remaining[i] = Math.max(0, remaining[i] - dt);
      const opacity = Math.min(.74, remaining[i] * .72);
      if (opacity) mesh.visible = true;
      for (let j = 0; j < 4; j++) colors.setW(i * 4 + j, opacity);
    }
    colors.needsUpdate = true;
  };
}
