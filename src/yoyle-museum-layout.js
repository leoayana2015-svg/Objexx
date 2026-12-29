import * as THREE from 'three';

export const museumId = 'yoyle-science-museum';
export const stairs = { left: 1.78, right: 8.12, foot: -5.05, head: -11.55, rise: 6.44, steps: 18 };
export const galleryWindow = { halfWidth: 7.8, landingX: 6.9, landingHalf: 5.6, sill: .94, top: 6.81 };

// Walk the slope of the stair nosings. Entry is possible only at either end.
// Keeping the same floor until a landing prevents snapping through the ceiling.
export function stairHeight(position, origin, previous, radius) {
  const { left, right, foot, head, rise } = stairs;
  const x = position.x - origin.x, z = position.z - origin.z;
  const betweenRails = x > left + radius && x < right - radius;
  if (previous === 0 && !(betweenRails && z < foot)) return 0;
  if (previous === rise && !(betweenRails && z > head && z < head + .5)) return rise;
  position.x = origin.x + THREE.MathUtils.clamp(x, left + radius, right - radius);
  return THREE.MathUtils.clamp((foot - z) / (foot - head), 0, 1) * rise;
}

// Trim a rectangular opening from a textured plane while keeping the original
// UVs on all four sides. The same edges define the upper floor and its ceiling.
export function cutOpening(mesh, left, right, bottom, top) {
  const { width, height } = mesh.geometry.parameters;
  const x = width / 2, y = height / 2;
  const points = [], uv = [], indices = [];
  function rect(l, r, b, t) {
    if (l >= r || b >= t) return;
    const first = points.length / 3;
    for (const [u, v] of [[l, b], [r, b], [r, t], [l, t]]) {
      points.push(u, v, 0);
      uv.push(.5 + u / width, .5 + v / height);
    }
    indices.push(first, first+1, first+2, first, first+2, first+3);
  }
  rect(-x, left, -y, y);
  rect(right, x, -y, y);
  rect(left, right, -y, bottom);
  rect(left, right, top, y);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  mesh.geometry.dispose();
  mesh.geometry = geometry;
  return mesh;
}
