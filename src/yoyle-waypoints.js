import { riverAt } from './river-physics.js';

// The map rotates to face the camera. Undo the same rotation for input.
export function rotate(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [c * x - s * z, s * x + c * z];
}

export function mapPosition(view, x, y) {
  const [dx, dz] = rotate(x - view.w / 2, y - view.h / 2, -view.yaw);
  return [view.x + dx / view.scale, view.z + dz / view.scale];
}

// Only the visible icons are buttons. At whole-city scale a name and
// its empty padding can span dozens of blocks, even across the river.
export function hitMarker(pins, x, y) {
  return pins.find(pin => pin.bay && pin.i == null
    ? Math.abs(pin.x - x) <= 12 && y >= pin.y - 8 && y <= pin.y + 9
    : Math.hypot(pin.x - x, pin.y - y) <= pin.radius);
}

// The river is navigable, but roads stop at the bank or bridge deck.
// Find the nearest dry approach. At the bend a ray may cross both arms.
export function riverApproach(plan, { x, z }) {
  const reach = riverAt(plan, { x, z });
  if (!reach) return;
  let best, distance = Infinity;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let u = x, v = z;
    for (let area = reach; area; area = riverAt(plan, { x: u, z: v })) {
      if (dx) u = area.x + dx * (area.w * .4 + .75);
      if (dz) v = area.z + dz * (area.d * .4 + .75);
    }
    const d = Math.abs(u - x) + Math.abs(v - z);
    if (d < distance) {
      best = { x: u, z: v };
      distance = d;
    }
  }
  return best;
}

export function waypointRoute(plan, player, target) {
  const start = riverAt(plan, player);
  if (start && target.shore && start === riverAt(plan, target)) {
    return [[player.x, player.z], [target.x, target.z]];
  }
  const from = start ? riverApproach(plan, player) : player;
  const to = target.shore ?? target;
  const path = plan.route(from.x, from.z, to.x, to.z);
  if (!path?.length) return [];
  if (start) path.unshift([player.x, player.z]);
  if (target.shore) path.push([target.x, target.z]);
  return path;
}

// Sum the plotted legs, including the walks to the curb and any swimming.
// The game stretches the original 50 m blocks to fit the vehicles.
export function routeLength(route) {
  let length = 0;
  for (let i = 1; i < route.length; i++) {
    length += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]);
  }
  return length;
}

export function remainingMiles(route, block, arrived) {
  if (arrived) return '0 mi';
  if (route.length < 2) return '';
  const miles = routeLength(route) / block * 50 / 1609.344;
  return miles < .01 ? '<0.01 mi' : miles.toFixed(2) + ' mi';
}
