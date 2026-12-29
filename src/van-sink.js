import { FLOOR_Y } from './pool-physics.js';

export const VAN_EXIT_TIME = 1.15;

export function vanDriverExit(state, pose) {
  return { x: pose.x + state.dz * 3.65, z: pose.z - state.dx * 3.65 };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const smooth = (v) => v * v * (3 - 2 * v);

export function startVanSink(pool, position, heading, speed) {
  const dx = Math.sin(heading),
    dz = Math.cos(heading);
  const distance = Math.sign(speed || 1) * (4.6 + Math.abs(speed) * 0.15);
  // Even at a diagonal keep the 9.1 by 4.6 body clear of all four walls.
  const clearance = 5.45;
  const inward = (v, size) => clamp(v, clearance - size * 0.4, size * 0.4 - clearance);
  return {
    pool,
    dx,
    dz,
    time: 0,
    nextBubble: 1,
    x: position.x,
    z: position.z,
    endX: pool.x + inward(position.x + distance * dx - pool.x, pool.w),
    endZ: pool.z + inward(position.z + distance * dz - pool.z, pool.d),
    impact: Math.min(1, Math.abs(speed) / 32),
  };
}

// Motion is measured from the first water contact. Drag quickly bleeds off
// forward travel, then the cabin floods and the wheels settle on the tiles.
export function vanSinkPose(state, time) {
  const drift = 1 - Math.exp(-(2.3 + state.impact) * time);
  const flooded = smooth(clamp((time - 0.65) / 3.55, 0, 1));
  const rock = Math.sin(time * 4.6) * Math.exp(-1.46 * time) * (1 - flooded);
  return {
    x: state.x + (state.endX - state.x) * drift,
    z: state.z + (state.endZ - state.z) * drift,
    y: 0.08 - (1 - Math.exp(-3 * time)) + 0.17 * rock + (FLOOR_Y + 0.96) * flooded,
    pitch: (0.12 + 0.11 * state.impact) * (1 - Math.exp(-5 * time)) * (1 - flooded) + 0.17 * rock,
    roll: 0.1 * rock,
  };
}
