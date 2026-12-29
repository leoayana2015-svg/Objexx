import { vanContact, vanDoorZ } from './supervan.js';

// The door faces across the vehicle's local +X axis. Stop in the clear
// strip beside the driver's seat, not at the centre of the collision box.
export function parkingPin(bay) {
  const c = Math.cos(bay.rotation), s = Math.sin(bay.rotation);
  const door = vanDoorZ(bay.pink);
  return {
    name: bay.pink ? 'FreeSmart Van' : 'Supervan',
    x: bay.x + 3.45 * c + door * s,
    z: bay.z - 3.45 * s + door * c,
    cabinIndex: bay.cabinIndex, bay,
  };
}

// A van on another ring can look close but require a long detour to a
// bridge. Compare actual walking routes. A street path is at least as long
// as its two coordinate differences, so most bays need no route search.
export function nearestPinkVan(bays, player, route) {
  const { x, z } = player;
  const candidates = bays.filter(b => b.pink && !b.submerged).map(parkingPin);
  const lowerBound = p => Math.abs(x - p.x) + Math.abs(z - p.z);
  candidates.sort((a, b) => lowerBound(a) - lowerBound(b));
  let best, distance = Infinity;
  for (const pin of candidates) {
    if (lowerBound(pin) >= distance) break;
    const path = route(x, z, pin.x, pin.z);
    if (!path.length) continue;
    let length = 0;
    for (let i = 1; i < path.length; i++) {
      length += Math.hypot(path[i][0] - path[i-1][0], path[i][1] - path[i-1][1]);
    }
    if (length < distance) {
      distance = length;
      best = pin;
    }
  }
  return best;
}

// A bay's transform can change after an impact or a multiplayer update.
// Driving away swaps a different vehicle into the same bay.
export function refreshParkingPin(pin) {
  if (!pin?.bay) return false;
  if (pin.bay.cabinIndex !== pin.cabinIndex || pin.bay.submerged) return null;
  const { x, z } = parkingPin(pin.bay);
  if (pin.x === x && pin.z === z) return false;
  pin.x = x;
  pin.z = z;
  return true;
}

// In a plaza the driver door can be a few steps away. The street router
// would send someone out to the road and immediately back to the same lot.
// Use the straight walk only inside the park and clear of solid furniture.
export function plazaWalk(plan, bays, player, pin, lastVan) {
  if (player.driving || !pin.bay) return;
  const plaza = plan.plazas.find(site =>
    Math.abs(player.x - site.x) < plan.block/2 && Math.abs(player.z - site.z) < plan.block/2);
  if (!plaza) return;
  const park = plan.parks.find(p => p.x === plaza.x && p.z === plaza.z);
  const inside = p => Math.abs(p.x - park.x) < park.w/2 && Math.abs(p.z - park.z) < park.d/2;
  if (!park || !inside(player) || !inside(pin)) return;
  const dx = pin.x - player.x, dz = pin.z - player.z;
  const midpoint = { x: player.x + dx/2, z: player.z + dz/2 };
  const angle = Math.atan2(dx, dz);
  const half = Math.hypot(dx, dz)/2 + .55;
  const crosses = b => vanContact(midpoint, angle, b, .55, half);
  if (plaza.objects.some(crosses) || bays.some(crosses) ||
      crosses({ x: lastVan.x, z: lastVan.z, halfX: 5.2, halfZ: 5.2 })) return;
  return [[player.x, player.z], [pin.x, pin.z]];
}
