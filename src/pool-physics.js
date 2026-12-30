import { containOilSwimmer } from './fountain-basin.js';
import { driftSwimmer, RIVER_FLOOR_Y } from './river-physics.js';

// Pool coordinates are world units. The paved coping occupies the outer 10% on each side.
export const WATER_Y = -0.28;
export const FLOOR_Y = -4.2;
export const floorY = pool => pool?.river ? RIVER_FLOOR_Y : FLOOR_Y;
export const FLOAT_RADIUS = .134;
const ROPE_GAP = .7 + FLOAT_RADIUS; // Allow for the swimmer's shoulders.
const UNDER_ROPE = WATER_Y - 2.72; // Clear the floats in the horizontal diving pose.

// Lane lines run the long way, dividing the water into four equal lanes.
// Both the physical barriers and the rendered floats use these world positions.
export function laneRopes(pool) {
  const axis = pool.d > pool.w ? 'x' : 'z';
  const spacing = Math.min(pool.w, pool.d) * .8 / 4;
  const center = pool[axis];
  return { axis, lines: [center - spacing, center, center + spacing] };
}

// Rung zero is the highest step. Basin geometry and climbing share these dimensions.
// Leave room for Liy’s wide body and the side-to-side shift on the last step.
export const LADDER = { inset: .55, halfWidth: 1.07, top: .57, pitch: .49, count: 9, thickness: .09, travel: 2.2 };
export const rungY = index => LADDER.top - index * LADDER.pitch;
const WALL_GAP = 0.62;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function poolAt(plan, { x, z }) {
  const key = Math.round(x / plan.block) + 300 * Math.round(z / plan.block);
  return plan.tiles
    .get(key)
    ?.pools.find(
      (pool) =>
        x > pool.x - pool.w * 0.4 &&
        x < pool.x + pool.w * 0.4 &&
        z > pool.z - pool.d * 0.4 &&
        z < pool.z + pool.d * 0.4,
    );
}

export function poolEdge(pool, position) {
  const dx = position.x - pool.x,
    dz = position.z - pool.z;
  if (pool.oil) {
    const r = Math.hypot(dx, dz);
    return { x: r ? dx/r : 1, z: r ? dz/r : 0, distance: pool.radius - r };
  }
  const side = pool.w * 0.4 - Math.abs(dx),
    end = pool.d * 0.4 - Math.abs(dz);
  return side < end
    ? { x: Math.sign(dx) || 1, z: 0, distance: side }
    : { x: 0, z: Math.sign(dz) || 1, distance: end };
}

export function enterPool(pool, fallSpeed) {
  return {
    pool,
    time: 0,
    y: pool.oil ? pool.surface : 0,
    vy: clamp(fallSpeed, -9, -2.4),
    diving: false,
    pushing: 0,
    ladder: pool.river || pool.oil ? null : ladderPoint(pool),
    ropes: pool.river || pool.oil ? null : laneRopes(pool),
    atRope: false,
    grabbing: 0,
    climb: null,
    stroke: 0,
    wet: false,
  };
}

export function withinLadderReach({ ladder }, position) {
  if (!ladder) return false;
  const dx = position.x - ladder.x, dz = position.z - ladder.z;
  return Math.abs(dx * ladder.inwardX + dz * ladder.inwardZ) < 1.82 &&
    Math.abs(dx * ladder.inwardZ - dz * ladder.inwardX) < LADDER.halfWidth + .42;
}

const smooth = t => t * t * (3 - 2 * t);

// First line up with the rails, then transfer weight one rung at a time.
// Keep the torso on the water side until the leading foot can clear the top.
function climbLadder(c, position, dt) {
  const { x, z, inwardX, inwardZ } = c.ladder;
  c.time += dt;
  c.mount = smooth(Math.min(1, c.time / .26));
  const stepTime = .238;
  const steps = Math.max(0, (c.time - .26) / stepTime);
  c.rung = Math.max(0, c.start - steps);
  c.exit = smooth(clamp((steps - c.start) * stepTime / .62, 0, 1));
  c.inset = LADDER.inset + .52 - LADDER.travel * c.exit;
  position.x = c.x + (x + inwardX * c.inset - c.x) * c.mount;
  position.z = c.z + (z + inwardZ * c.inset - c.z) * c.mount;
  const height = rungY(c.rung) + .095 - .028 * Math.sin(c.rung * Math.PI * 2);
  position.y = c.exit === 1 ? 0 : c.y * (1 - c.mount) + c.mount *
    (height * (1 - c.exit) + .35 * Math.sin(Math.PI * c.exit));
  return c.exit === 1;
}

// Compare with the previous side so a long frame cannot skip over a rope.
// Stop only motion into the rope. A diagonal stroke can still slide along it.
function resolveRopes(state, position, velocity, dt) {
  const { axis, lines } = state.ropes;
  const previous = state.across ?? position[axis];
  let stayUnder = false;
  state.atRope = false;
  for (const line of lines) {
    const offset = position[axis] - line;
    if (state.y <= UNDER_ROPE) {
      if (Math.abs(offset) >= ROPE_GAP - 1e-8 || state.diving) continue;
      // If dive is released under a line, finish passing beneath it before
      // rising. A stationary swimmer drifts gently to the nearer lane.
      stayUnder = true;
      if (Math.abs(velocity[axis]) < .5) {
        const side = Math.sign(offset) || Math.sign(velocity[axis]) || 1;
        position[axis] += side * Math.min(ROPE_GAP - Math.abs(offset), 2.4 * dt);
      }
    } else {
      const side = Math.sign(previous - line) || -Math.sign(velocity[axis]) || 1;
      if (offset * side > ROPE_GAP + 1e-8) continue;
      position[axis] = line + side * ROPE_GAP;
      if (velocity[axis] * side < 0) velocity[axis] = 0;
      state.atRope = true;
    }
  }
  state.across = position[axis];
  return stayUnder;
}

// Keep the swimmer inside the basin until they pull themselves out. A short,
// deliberate push into the wall works without needing to line up with a ladder.
export function stepSwimmer(state, position, velocity, input, surface, dt) {
  state.time += dt;
  let stayUnder = false;
  if (!state.climb) {
    state.diving = input.dive && !input.rise;
    if (state.pool.river) driftSwimmer(state, position, dt, input.rise, velocity);
    const { pool } = state;
    if (state.entry) {
      const { x, z, scale } = state.entry;
      const t = Math.min(1, state.time / .56);
      const progress = 1 + (scale - 1) * smooth(t);
      position.x = pool.x + (x-pool.x)*progress;
      position.z = pool.z + (z-pool.z)*progress;
      position.y = pool.surface*t + 4.8*t*(1-t);
      velocity.x = velocity.z = 0;
      if (t < 1) return false;
      state.entry = null;
    }
    if (pool.oil) containOilSwimmer(pool, position, WALL_GAP);
    else {
      position.x = clamp(position.x, pool.x - pool.w * 0.4 + WALL_GAP, pool.x + pool.w * 0.4 - WALL_GAP);
      position.z = clamp(position.z, pool.z - pool.d * 0.4 + WALL_GAP, pool.z + pool.d * 0.4 - WALL_GAP);
    }
    if (state.ropes && (state.wet || state.y <= surface)) stayUnder = resolveRopes(state, position, velocity, dt);
    const edge = poolEdge(pool, position);
    const outward = velocity.x * edge.x + velocity.z * edge.z;
    const pushing = edge.distance < WALL_GAP + 0.08 && outward > 0.5 && !state.diving;
    state.pushing = pushing ? state.pushing + dt : 0;

    const { ladder } = state;
    const near = state.wet && withinLadderReach(state, position);
    const approach = near ? -velocity.x * ladder.inwardX - velocity.z * ladder.inwardZ : 0;
    state.grabbing = near && edge.distance < 1.23 && approach > .5 ? state.grabbing + dt : 0;
    if (near && (input.climb || state.grabbing >= .1)) {
      state.diving = false;
      state.climb = {
        ladder, time: 0, x: position.x, y: state.y, z: position.z,
        start: clamp(Math.round((LADDER.top - state.y) / LADDER.pitch), 3, LADDER.count - 1),
      };
    } else if (
      state.y > -2.1 &&
      state.wet &&
      !state.diving &&
      (state.pushing > 0.22 || (edge.distance < 1.65 && input.climb))
    ) {
      const reach = edge.distance + (pool.oil ? pool.rim + 1.04 : .91);
      state.climb = {
        t: 0,
        x: position.x,
        z: position.z,
        y: state.y,
        dx: edge.x * reach,
        dz: edge.z * reach,
      };
    }
  }

  if (state.climb) {
    const c = state.climb;
    velocity.x = velocity.z = state.vy = 0;
    if (c.ladder) return climbLadder(c, position, dt);
    const oil = state.pool.oil;
    c.t = Math.min(1, c.t + dt / (oil ? .68 : .46));
    // Pull up before crossing the raised lip, even on a climb straight
    // out of a dive. Start dropping only after clearing the outer edge.
    const t = oil ? smooth(clamp((c.t-.31)/.42, 0, 1)) : smooth(c.t);
    position.x = c.x + c.dx * t;
    position.z = c.z + c.dz * t;
    position.y = oil
      ? c.y * (1 - smooth(Math.min(1, c.t/.31))) + Math.sin(Math.PI*c.t) * 1.66
      : c.y * (1 - t) + Math.sin(Math.PI * t) * .9;
    return c.t === 1;
  }

  // A falling character must touch the moving surface before buoyancy takes
  // over. A damped spring models the displaced volume and vertical drag.
  const bottom = floorY(state.pool);
  if (!state.wet && state.y > surface) {
    state.vy -= 18.5 * dt;
  } else {
    state.wet = true;
    const bob = 0.065 * Math.sin(state.time * 3.3);
    const draft = state.pool.oil ? (input.rise ? 1.02 : 1.14) : (input.rise ? .82 : 1.27);
    // When the player releases Dive under a span, glide just below it
    // until clear. The shallower track also clears objects on the bed.
    const glide = state.underBridge && (!input.dive || input.rise);
    const target = glide ? -3.5 : state.diving ? bottom + .44 : surface - draft + bob;
    const spring = state.diving ? 14 : 21;
    const drag = state.pool.oil ? 7.35 : state.diving ? 6.2 : 5.45;
    state.vy += ((target - state.y) * spring - state.vy * drag) * dt;
  }
  const ceiling = state.pool.oil ? state.pool.surface + .25 : 0;
  state.y = clamp(state.y + state.vy * dt, bottom + 0.29, ceiling);
  if (state.y <= bottom + 0.29 || state.y >= ceiling) state.vy = 0;
  if (stayUnder && state.y > UNDER_ROPE) {
    state.y = UNDER_ROPE;
    state.vy = 0;
  }
  position.y = state.y;
  return false;
}

// A height field solves the damped wave equation only for the disturbed pool.
// The fixed timestep and grid spacing keep the simulation independent of FPS.
export function createWaveField(pool) {
  const width = pool.w * 0.8,
    depth = pool.d * 0.8;
  const cols = Math.ceil(width / 0.32),
    rows = Math.ceil(depth / 0.32);
  const dx = width / cols,
    dz = depth / rows,
    stride = cols + 1;
  const height = new Float32Array(stride * (rows + 1));
  const velocity = new Float32Array(height.length);
  const step = 1 / 60,
    c = 6.4;
  const kx = (c / dx) ** 2,
    kz = (c / dz) ** 2;
  let remaining = 0;
  const col = (x) => clamp((x - pool.x + width / 2) / dx, 0, cols);
  const row = (z) => clamp((z - pool.z + depth / 2) / dz, 0, rows);
  function sample(x, z) {
    const u = col(x),
      v = row(z);
    const i = Math.min(cols - 1, Math.floor(u)),
      j = Math.min(rows - 1, Math.floor(v));
    const a = j * stride + i,
      t = u - i,
      s = v - j;
    return (
      (height[a] * (1 - t) + height[a + 1] * t) * (1 - s) +
      (height[a + stride] * (1 - t) + height[a + stride + 1] * t) * s
    );
  }

  // Depress the center and lift an annulus, displacing water rather than adding it.
  function disturb(x, z, radius, strength) {
    const u = col(x),
      v = row(z);
    const left = Math.max(0, Math.floor(u - radius / dx));
    const right = Math.min(cols, Math.ceil(u + radius / dx));
    const top = Math.max(0, Math.floor(v - radius / dz));
    const bottom = Math.min(rows, Math.ceil(v + radius / dz));
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        const r2 = (((i - u) * dx) ** 2 + ((j - v) * dz) ** 2) / (radius * radius);
        if (r2 < 1) velocity[j * stride + i] += strength * (4 * r2 - 1) * (1 - r2) ** 2;
      }
    }
  }

  function advance(dt) {
    remaining += Math.min(0.1, dt);
    while (remaining + 1e-10 >= step) {
      remaining = Math.max(0, remaining - step);
      for (let j = 0, n = 0; j <= rows; j++) {
        for (let i = 0; i <= cols; i++, n++) {
          const h = height[n];
          // Zero outward gradient at the tile wall gives reflected ripples.
          const x = (i ? height[n - 1] - h : 0) + (i < cols ? height[n + 1] - h : 0);
          const z = (j ? height[n - stride] - h : 0) + (j < rows ? height[n + stride] - h : 0);
          velocity[n] = (velocity[n] + (kx * x + kz * z) * step) * 0.982;
        }
      }
      for (let n = 0; n < height.length; n++) height[n] = clamp(height[n] + velocity[n] * step, -0.38, 0.2);
    }
  }
  return { height, cols, rows, sample, disturb, advance };
}

export function ladderPoint(pool) {
  const vertical = pool.d > pool.w;
  return {
    x: pool.x + pool.w * (vertical ? 0.29 : 0.4),
    z: pool.z + pool.d * (vertical ? 0.4 : 0.29),
    inwardX: vertical ? 0 : -1,
    inwardZ: vertical ? -1 : 0,
  };
}
