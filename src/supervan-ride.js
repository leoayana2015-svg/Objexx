import { FORWARD_LIMIT } from './supervan.js';

// Only the Supervan (cabin 0) is shared. Pink vans still simulate locally.
export const SHARED_CABIN = 'van-0';

export function drivingState(van, parked = false) {
  if (van.pink || !(van.occupied || van.sinking || parked)) return;
  const { x, z } = van.root.position;
  const state = { x, z, heading: van.heading, speed: van.speed, steering: van.steeringVisual, sinking: !!van.sinking, parked };
  // Include the coast back to ordinary speed after the driver lets go.
  if (!parked && !van.sinking && van.speed > FORWARD_LIMIT) state.turbo = true;
  return state;
}

export function vanPose(van) {
  const { x, z } = van.root?.position ?? van;
  return { x, z, heading: van.heading ?? van.rotation };
}

// The relay sends a transform around ten times a second. Blend between
// real samples over one update interval. Don't extrapolate through walls
// if the driver drops off the network or stops sending frames.
export function createRideTracker() {
  const tracks = new Map();
  function receive(van, localId, now = performance.now()) {
    if (!van || !['yoyle', 'city'].includes(van.placeId)) return;
    if (van.driverId && van.driverId === localId) {
      tracks.delete(van.placeId);
      return;
    }
    const last = tracks.get(van.placeId);
    const from = last && interpolate(last, now);
    const continuous = last && van.driverId && last.to.driverId === van.driverId &&
      last.to.sinking === van.sinking && Math.hypot(from.x - van.x, from.z - van.z) < 16;
    const duration = continuous ? Math.max(60, Math.min(180, now - last.time)) : 0;
    tracks.set(van.placeId, { from, to: van, time: now, duration });
  }

  function interpolate({ from, to, time, duration }, now) {
    if (!duration || now >= time + duration) return to;
    const t = Math.max(0, (now - time) / duration);
    const turn = to.heading - from.heading;
    return {
      ...to,
      x: from.x + (to.x - from.x) * t,
      z: from.z + (to.z - from.z) * t,
      heading: from.heading + Math.atan2(Math.sin(turn), Math.cos(turn)) * t,
      steering: (from.steering ?? 0) * (1 - t) + (to.steering ?? 0) * t,
    };
  }

  function step(place, now = performance.now()) {
    const track = tracks.get(place);
    if (!track) return;
    // Apply a parking update once, then let local collisions move it again.
    if (!track.to.driverId) tracks.delete(place);
    return interpolate(track, now);
  }
  return {
    receive, step,
    latest: place => tracks.get(place)?.to,
    clear: () => tracks.clear(),
  };
}

// The hatch is wider than the aisle. Try the original boarding spot if
// still at the same stop, then look along the bumper and both sides.
export function passengerExit(hatch, van, clear) {
  const { x, z, heading } = vanPose(van);
  const s = Math.sin(heading), c = Math.cos(heading);
  const dx = hatch.target.x - x, dz = hatch.target.z - z;
  const rear = -(dx * s + dz * c);
  if (rear > 5.1 && rear < 7.2 && Math.abs(dx*c - dz*s) < 2.1 && clear(hatch.target)) {
    return hatch.target;
  }
  for (const [across, along] of [[0, -5.75], [1.65, -5.75], [-1.65, -5.75],
    [-3.4, -3], [3.4, -3], [-3.4, 1.45], [3.4, 1.45], [0, 5.75]]) {
    const point = { x: x + across*c + along*s, z: z - across*s + along*c };
    if (clear(point)) return point;
  }
  return null;
}

// Arrive at the rear of the clear centre aisle. Friends already standing
// there should see the new arrival just ahead of them, not inside them.
export function boardingSpot(hatch, peers, place) {
  const aboard = [...peers.values()].filter(p => p.placeId === place && p.insideHouseId === SHARED_CABIN);
  let best = hatch, clearance = 0;
  for (let step = 0; step < 8; step++) {
    const z = hatch.z - step * 1.65;
    const gap = Math.min(...aboard.map(({ targetPosition: p }) => Math.hypot(p.x - hatch.x, p.z - z)));
    if (gap >= 1.6) return { x: hatch.x, z };
    if (gap > clearance) {
      best = { x: hatch.x, z };
      clearance = gap;
    }
  }
  return best;
}
