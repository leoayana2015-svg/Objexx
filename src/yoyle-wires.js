import * as THREE from 'three';
import { postSides } from './yoyle-posts.js';

// Offsets from the street centre. The shafts occupy several different
// setbacks in the sketch. Vary the arm length to keep the four runs straight.
const offsets = [7.06, 6.50, 5.94, 5.38];
const tip = 5.15;
const maxSteps = 10;

export function createTelephoneWires(group, box, block) {
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({
    color: 0x271f30, transparent: true, opacity: .65, depthWrite: false,
  }));
  lines.name = 'Telephone wires';
  lines.frustumCulled = false;
  group.add(lines);
  const rows = new Map();
  let count = 0;

  function mount({ x, z, roof, height }, near, flags = []) {
    const [u, v] = postSides[roof];
    const angle = Math.atan2(u, v);
    const row = Math.round((u ? x : z) / block);
    const street = (row + (u || v) / 2) * block;
    const setback = Math.abs((u ? x : z) - street);
    const reach = setback - tip;
    const span = reach * .65;

    // Two of the sketch sites have a flagpole between the shaft and
    // the curb. Bolt the arm slightly off-centre to clear the flagpole.
    for (const flag of flags) {
      const dx = flag.x - x, dz = flag.z - z;
      const across = dx * v - dz * u, out = dx * u + dz * v;
      if (out <= 0 || out > reach || Math.abs(across) > .2) continue;
      const shift = across < 0 ? .34 : -.34;
      for (const y of [height - .24, height - 1.3]) {
        box(x + v*shift/2, y, z - u*shift/2, .5, .16, .17, 0x503b39, angle);
      }
      x += v * shift;
      z -= u * shift;
      break;
    }

    // A one-sided crossarm faces out toward the street. The diagonal
    // brace climbs from the shaft to the underside of the beam.
    box(x + u*reach/2, height - .24, z + v*reach/2, .18, .17, reach, 0x774635, angle);
    box(x + u*span/2, height - .8, z + v*span/2, .105, .12, Math.hypot(span, 1),
      0x573c36, angle, 0, -Math.atan2(1, span));
    for (const offset of offsets) {
      const px = u ? street - u*offset : x;
      const pz = v ? street - v*offset : z;
      box(px, height - .02, pz, .15, .29, .15, 0xaccdc6);
      if (near) box(px, height + .08, pz, .19, .06, .19, 0x41404d);
    }

    const key = row * 4 + roof;
    if (!rows.has(key)) rows.set(key, { u, v, street, y: height + .08, poles: [] });
    rows.get(key).poles.push(u ? z : x);
    count++;
  }

  // Refresh one reusable line buffer on a district change. This uses only
  // the shafts just drawn, so no cables end in mid-air at the draw limit.
  function finish() {
    const capacity = count * offsets.length * maxSteps * 2;
    let positions = lines.geometry.getAttribute('position');
    if (!positions || positions.count < capacity) {
      lines.geometry.dispose();
      lines.geometry = new THREE.BufferGeometry();
      const size = THREE.MathUtils.ceilPowerOfTwo(Math.max(1, capacity));
      positions = new THREE.BufferAttribute(new Float32Array(size * 3), 3).setUsage(THREE.DynamicDrawUsage);
      lines.geometry.setAttribute('position', positions);
    }
    let n = 0;
    for (const { u, v, street, y, poles } of rows.values()) {
      poles.sort((a, b) => a - b);
      for (let i = 1; i < poles.length; i++) {
        const a = poles[i - 1], b = poles[i];
        // Span an intersection, but don't jump across an empty block.
        if (Math.round(b / block) - Math.round(a / block) > 1) continue;
        const length = b - a;
        const sag = Math.min(1, length * .017);
        const steps = Math.min(maxSteps, 2 + 2 * Math.ceil(length / 20));
        for (const offset of offsets) {
          const cross = street - (u || v) * offset;
          for (let j = 0; j <= steps; j++) {
            const t = j / steps;
            const along = a + length * t;
            const h = y - 4 * sag * t * (1 - t);
            const x = u ? cross : along, z = v ? cross : along;
            // Adjacent line segments share this endpoint.
            if (j > 0) positions.setXYZ(n++, x, h, z);
            if (j < steps) positions.setXYZ(n++, x, h, z);
          }
        }
      }
    }
    lines.geometry.setDrawRange(0, n);
    lines.visible = n > 0;
    positions.clearUpdateRanges();
    positions.addUpdateRange(0, n * 3);
    positions.needsUpdate = true;
    rows.clear();
    count = 0;
  }
  return { mount, finish };
}
