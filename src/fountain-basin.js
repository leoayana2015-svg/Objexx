// The oil is above pavement level. Unlike a lane pool, only the annulus
// between the stepped pedestal and the inside of the lip is swimmable.
export function oilBasin(x, z) {
  const radius = 7.2;
  return { x, z, radius, core: 2.16, rim: .44, surface: .78, lip: 1.04, oil: true,
    w: radius / .4, d: radius / .4 };
}

export function inFountain(basin, position) {
  return basin && Math.hypot(position.x-basin.x, position.z-basin.z) < basin.radius;
}

export function atRim(basin, position) {
  const r = Math.hypot(position.x-basin.x, position.z-basin.z);
  return r >= basin.radius && r <= basin.radius + 2.05;
}

export function stepOverRim(state, position) {
  const b = state.pool;
  const r = Math.hypot(position.x-b.x, position.z-b.z);
  state.entry = { x: position.x, z: position.z, scale: (b.radius - 1.35) / r };
}

export function containOilSwimmer(basin, position, gap) {
  const x = position.x-basin.x, z = position.z-basin.z;
  const r = Math.hypot(x, z);
  const next = Math.max(basin.core+gap, Math.min(basin.radius-gap, r));
  if (r === next) return;
  position.x = basin.x + (r ? x/r : 1)*next;
  position.z = basin.z + (r ? z/r : 0)*next;
}

// Tangent sections keep the van from hitting the corners of a square
// enclosing the fountain. The player's much smaller body uses the exact arc.
export function fountainWalls(basin) {
  const radius = basin.radius + basin.rim/2;
  const count = 24;
  return Array.from({ length: count }, (_, i) => {
    const rotation = i * Math.PI * 2/count;
    return { x: basin.x + Math.sin(rotation)*radius, z: basin.z + Math.cos(rotation)*radius,
      rotation, halfX: Math.tan(Math.PI/count)*radius, halfZ: basin.rim/2,
      height: basin.lip, fountainWall: true };
  });
}

export function blockRim(basin, position, jumpY, radius) {
  const x = position.x-basin.x, z = position.z-basin.z;
  const r = Math.hypot(x,z);
  const outside = basin.radius + basin.rim + radius;
  if (jumpY >= basin.lip - .1 || r < basin.radius || r >= outside) return;
  position.x = basin.x + x * outside/r;
  position.z = basin.z + z * outside/r;
}
