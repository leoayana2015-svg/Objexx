// The caller loads the destination district before asking for a landing.
// Keep the exact pin whenever possible, even in swimmable water. Only move
// aside for solid obstacles, never to the first stop or a distant road.
export function teleportLanding(target, plan, colliders, van, wide = false) {
  const { bounds, fountain } = plan;
  const { x, z } = target;
  const reach = 16;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return;
  const obstacles = [];
  function include(box) {
    if (box.pool || box.river || box.fountainWall || box.bush?.flat) return;
    const margin = wide && box.tree ? 1.34 : .6;
    const w = box.halfX + margin, d = box.halfZ + margin;
    if (Math.hypot(box.x - x, box.z - z) > reach + Math.hypot(w, d)) return;
    const angle = box.rotation || 0;
    obstacles.push({ x: box.x, z: box.z, w, d, c: Math.cos(angle), s: Math.sin(angle) });
  }
  for (const box of colliders) include(box);
  if (van) include(van);

  function clear(u, v) {
    if (u < bounds.minX + .6 || u > bounds.maxX - .6 ||
        v < bounds.minZ + .6 || v > bounds.maxZ - .6) return false;
    if (fountain) {
      const radius = Math.hypot(u - fountain.x, v - fountain.z);
      if (radius < fountain.core + .7 ||
          (radius > fountain.radius - .7 && radius < fountain.radius + fountain.rim + .6)) return false;
    }
    for (const box of obstacles) {
      const dx = u - box.x, dz = v - box.z;
      if (Math.abs(dx * box.c - dz * box.s) < box.w &&
          Math.abs(dx * box.s + dz * box.c) < box.d) return false;
    }
    return true;
  }

  if (clear(x, z)) return { x, z };
  // Sample on successively larger circles. Keep spacing below one step
  // so a gap between two buildings can be found in any orientation.
  for (let radius = .5; radius <= reach; radius += .5) {
    const samples = 8 * Math.ceil(radius * 2);
    for (let i = 0; i < samples; i++) {
      const angle = i * Math.PI * 2 / samples;
      const u = x + Math.cos(angle) * radius, v = z + Math.sin(angle) * radius;
      if (clear(u, v)) return { x: u, z: v };
    }
  }
}
