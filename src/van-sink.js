import { vanHalfLength } from './supervan.js';
import { floorY } from './pool-physics.js';

export const VAN_EXIT_TIME = 1.15;

export function vanDriverExit(state, pose) {
  return { x: pose.x + state.dz * 3.65, z: pose.z - state.dx * 3.65 };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const smooth = (v) => v * v * (3 - 2 * v);

// Passengers leave on the first sinking update, before the van has drifted
// far enough into the water to guarantee clearance on both sides.
export function vanPassengerExit(pool, { x, z, heading }) {
  const c = Math.cos(heading), s = Math.sin(heading);
  if (!pool) return { x: x - 3.65 * c, z: z + 3.65 * s };
  const w = pool.w * .4 - .8, d = pool.d * .4 - .8;
  const inWater = (dx, dz) => ({
    x: pool.x + clamp(x + dx - pool.x, -w, w),
    z: pool.z + clamp(z + dz - pool.z, -d, d),
  });
  // Prefer the passenger door, then the opposite rear corner. Clamping to
  // the pool rim can move the swimmer back inside the collision box.
  for (const [across, along] of [[-3.65, 0], [-3.65, -2.5], [3.65, -2.5], [3.65, 0]]) {
    const p = inWater(across*c + along*s, along*c - across*s);
    if (Math.abs((p.x - x)*c - (p.z - z)*s) > 2.3 + .55) return p;
  }
  // At a diagonal corner both side doors can face walls. Each half of
  // every pool exceeds 4.4 units. A diagonal step of that size
  // clears even the van's expanded corner (radius 5.85).
  return inWater(x > pool.x ? -4.4 : 4.4, z > pool.z ? -4.4 : 4.4);
}

export function startVanSink(pool, position, heading, speed, pink = false, edge = null) {
  const dx = Math.sin(heading),
    dz = Math.cos(heading);
  const distance = Math.sign(speed || 1) * (vanHalfLength(pink) + .05 + Math.abs(speed) * 0.15);
  // Allow room for the larger van on a diagonal and for the driver to swim clear.
  const clearance = 5.45;
  const inward = (v, size) => clamp(v, clearance - size * 0.4, size * 0.4 - clearance);
  return {
    pool, edge,
    dx,
    dz,
    time: 0,
    nextBubble: 1,
    leadingEnd: Math.sign(speed || 1),
    x: position.x,
    z: position.z,
    endX: pool.x + inward(position.x + distance * dx - pool.x, pool.w),
    endZ: pool.z + inward(position.z + distance * dz - pool.z, pool.d),
    impact: Math.min(1, Math.abs(speed) / 32),
  };
}

// Motion is measured from the first water contact. Drag quickly bleeds off
// forward travel, then the chassis sinks and the wheels settle on the tiles.
export function vanSinkPose(state, time) {
  const drift = 1 - Math.exp(-(2.3 + state.impact) * time);
  const flooded = smooth(clamp((time - 0.65) / (state.pool.river ? 5.2 : 3.55), 0, 1));
  const rock = Math.sin(time * 4.6) * Math.exp(-1.46 * time) * (1 - flooded);
  // Begin at the actual angle of the unsupported wheels, including a
  // sideways approach, then let the water take the weight from the deck.
  const entry = Math.exp(-5 * time);
  const y = state.edge?.height ?? .08;
  return {
    x: state.x + (state.endX - state.x) * drift,
    z: state.z + (state.endZ - state.z) * drift,
    y: y - (y + .92) * (1 - Math.exp(-3 * time)) + 0.17 * rock + (floorY(state.pool) + 0.96) * flooded,
    pitch: (state.edge?.pitch ?? 0) * entry + state.leadingEnd * ((0.19 + 0.11 * state.impact) * (1 - entry) * (1 - flooded) + 0.17 * rock),
    roll: (state.edge?.roll ?? 0) * entry + 0.1 * rock,
  };
}

// Return to the closest clear lane. Stay on a straight stretch away from
// crossings, allowing the driver to walk back to a door from either side.
export function nearbyParking(plan, origin, clear) {
  // The relay accepts a recovered van within 125 units of its driver.
  const limit = 125;
  let best, distance = limit ** 2;
  function consider(candidate) {
    const gap = (candidate.x-origin.x)**2 + (candidate.z-origin.z)**2;
    if (gap < 36 || gap > distance || (best && gap === distance) || !clear(candidate)) return;
    best = candidate;
    distance = gap;
  }
  for (const {x1, z1, x2, z2} of plan.roads) {
    const vertical = x1 === x2;
    const project = offset => vertical
      ? clamp(origin.z + offset, Math.min(z1,z2)+12, Math.max(z1,z2)-12)
      : clamp(origin.x + offset, Math.min(x1,x2)+12, Math.max(x1,x2)-12);
    const x = vertical ? x1 : project(0);
    const z = vertical ? project(0) : z1;
    if ((x-origin.x)**2 + (z-origin.z)**2 > (Math.sqrt(distance)+4)**2) continue;
    // The driver may already have walked onto the closest road.
    for (const offset of [0, -8, 8]) for (const side of [-1, 1]) {
      consider({
        x: vertical ? x + side*3.1 : project(offset),
        z: vertical ? project(offset) : z + side*3.1,
        heading: vertical ? (side < 0 ? 0 : Math.PI) : side * Math.PI / 2,
      });
    }
  }
  if (best || !plan.water) return best;

  // The long stretches between bridges can be several blocks from a road.
  // Park parallel to the bank with the driver's door facing inland. Check
  // both arms of the river so the inside of the bend stays clear too.
  const inset = 9;
  for (const { x, z, w, d } of plan.water) {
    for (const side of [-1, 1]) {
      for (const offset of [0, -12, 12, -24, 24, -36, 36]) {
        const alongX = clamp(origin.x + offset, x - w/2 + inset, x + w/2 - inset);
        const alongZ = clamp(origin.z + offset, z - d/2 + inset, z + d/2 - inset);
        for (const spot of [
          { x: x + side * (w/2 + inset), z: alongZ, heading: side > 0 ? 0 : Math.PI },
          { x: alongX, z: z + side * (d/2 + inset), heading: -side * Math.PI/2 },
        ]) {
          if (plan.water.some(a => Math.abs(spot.x - a.x) < a.w/2 + 6 &&
              Math.abs(spot.z - a.z) < a.d/2 + 6)) continue;
          consider(spot);
        }
      }
    }
  }
  return best;
}
