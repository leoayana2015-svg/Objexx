import { overturnedBox, vanPushSpots } from './van-push.js';

// Leave a short walk between escaping a stopped van and getting a grip.
// Check the route as well as the exit so a fence cannot split them.
export function overturnedExit(van, characterId, clear) {
  const spots = vanPushSpots(van, characterId);
  for (const distance of [1.9, 1.4]) {
    for (const spot of spots) {
      const x = Math.sin(spot.yaw), z = Math.cos(spot.yaw);
      const back = d => ({ x: spot.x - d*x, z: spot.z - d*z, yaw: spot.yaw });
      const exit = back(distance);
      if (clear(exit) && clear(back(distance / 2)) && clear(spot)) return exit;
    }
  }
  // A wreck trapped against scenery can still be exited on another face.
  const box = overturnedBox(van);
  for (const turn of [0, 1, -1, 2]) {
    const yaw = box.rotation + turn * Math.PI / 2;
    const depth = Math.abs(turn) === 1 ? box.halfX : box.halfZ;
    for (const gap of [2.6, 1.6, .85]) {
      const x = box.x - Math.sin(yaw) * (depth + gap);
      const z = box.z - Math.cos(yaw) * (depth + gap);
      if (clear({ x, z })) return { x, z, yaw };
    }
  }
  return null;
}

// Returning after driving another van should still allow a manual push.
// Limit the search to overturned vehicles currently present on this street.
export function nearbyPush(player, van, city, clear) {
  const p = player.root.position;
  let nearest = 8, choice = null;
  function consider(body, bay) {
    if (!body.rollover?.settled || !body.rollover.overturned) return;
    const center = body.root.position;
    if (Math.hypot(center.x - p.x, center.z - p.z) > 14) return;
    for (const spot of vanPushSpots(body, player.characterId)) {
      const distance = Math.hypot(p.x - spot.x, p.z - spot.z);
      if (distance >= nearest || !clear(spot, bay)) continue;
      nearest = distance;
      choice = { bay, spot, ready: distance <= 1.05 };
    }
  }
  consider(van, null);
  if (!city) return choice;
  for (const bay of city.nearby) {
    if (!bay.rollover) continue;
    const root = city.fleet.meshFor(bay);
    if (root) consider({ ...bay, root, heading: bay.rotation }, bay);
  }
  return choice;
}
