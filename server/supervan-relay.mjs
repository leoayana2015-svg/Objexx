import { FORWARD_LIMIT, REVERSE_LIMIT } from '../src/supervan.js';
import { cornerBody, SIDE_REST } from '../src/van-corner.js';
import { TURBO_LIMIT } from '../src/van-turbo.js';
import { clampNumber, sanitizePlayerPosition } from './player-position.mjs';

const driverTimeoutMs = 10_000;

// When a browser disconnects mid-turn the van must rest on its tires or
// its side. A half-finished roll can't be driven or pushed by anyone.
function settle(van) {
  delete van.steering;
  delete van.lean;
  if (van.roll && cornerBody(van.roll).overturned) van.roll = Math.sign(van.roll) * SIDE_REST;
  else delete van.roll;
}

// A push is a one-off correction to an unattended, overturned van. It
// neither claims a driver slot nor gives the helper control of its route.
function canRight(player, previous, next) {
  if (previous?.driverId !== null || !previous.roll || next.parked !== true ||
      next.sinking || next.speed !== 0 || next.roll || next.lean) return false;
  const turn = next.heading - previous.heading;
  return Math.abs(player.y) <= .65 && Math.hypot(player.x - previous.x, player.z - previous.z) <= 7 &&
    Math.hypot(next.x - previous.x, next.z - previous.z) <= 1.2 &&
    Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) <= .02;
}

// The driver simulates the van. The relay chooses one driver per city and
// retains the last parking place while there are still players in the game.
export function createSupervanRelay(players, send) {
  const rides = new Map();

  // A browser can keep its socket alive while suspending animation frames.
  // Ignore stale driving samples until that player reports being on foot.
  const expired = new Map();

  function publish(van, skipId, expiredId) {
    for (const { state, socket } of players.values()) {
      if (state.id === skipId) continue;
      const packet = { type: 'supervan', van };
      if (state.id === expiredId) packet.expired = true;
      send(socket, packet);
    }
  }

  function park(ride, expiredId) {
    // A dropped connection cannot complete the client's pool recovery.
    ride.van = { ...ride.dry, driverId: null, speed: 0, sinking: false };
    settle(ride.van);
    publish(ride.van, null, expiredId);
  }

  function expire(now = Date.now()) {
    for (const ride of rides.values()) {
      const { driverId, placeId } = ride.van;
      if (!driverId || now - ride.time < driverTimeoutMs) continue;
      expired.set(driverId, placeId);
      park(ride, driverId);
    }
  }

  function release(id, keepPlace) {
    for (const [placeId, ride] of rides) {
      if (ride.van.driverId === id && placeId !== keepPlace) park(ride);
    }
  }

  function update(player, candidate, now = Date.now()) {
    expire(now);
    const { placeId, id } = player;
    const driving = !player.insideHouseId && (placeId === 'city' || placeId === 'yoyle') && candidate;
    if (driving && expired.get(id) === placeId) return;
    expired.delete(id);
    release(id, driving ? placeId : null);
    if (!driving) return;

    const ride = rides.get(placeId);
    const previous = ride?.van;
    if (previous?.driverId && previous.driverId !== id) {
      // Simultaneous claims are resolved in receipt order. Only the losing
      // client needs a correction, even if it sent multiple inputs already.
      send(players.get(id).socket, { type: 'supervan', van: previous });
      return;
    }
    const parked = candidate.parked === true;
    const { x, z, speed, heading, sinking } = candidate;
    if (![x, z, speed, heading].every(Number.isFinite) || typeof sinking !== 'boolean') return;
    if (candidate.upright === true) {
      if (!canRight(player, previous, candidate)) return;
    } else {
      if (parked && previous?.driverId !== id) return;
      if (previous?.driverId === null && previous.roll) return;
    }
    const bounded = sanitizePlayerPosition({ x, z }, player);
    if (bounded.x !== x || bounded.z !== z) return;

    const turbo = candidate.turbo === true && speed > FORWARD_LIMIT && !parked && !sinking;
    const limit = turbo ? TURBO_LIMIT : FORWARD_LIMIT;
    const claiming = !previous?.driverId;
    const recovering = previous?.sinking && parked;
    const distance = Math.hypot(player.x - x, player.z - z);
    if (recovering) {
      // On recovery the former driver can be swimming some distance away.
      // The game falls back to the original bay if no road is clear.
      if (distance > 125 && !(x === -55.1 && z === -184)) return;
    } else if (previous?.sinking) {
      // After ejection the swimmer moves independently. Keep the submerged
      // van near the original splash until recovery or disconnection.
      if (!sinking || Math.hypot(ride.splash.x - x, ride.splash.z - z) > 20) return;
    } else {
      if (distance > 7 || Math.abs(player.y) > 6) return;
      // Parked vans can be pushed locally between drivers. While the same
      // driver is in control, also bound travel between consecutive samples.
      // The first ordinary sample after turbo may still include fast travel.
      const pace = Math.max(limit, previous?.speed ?? 0);
      if (!claiming && Math.hypot(previous.x - x, previous.z - z) >
          16 + pace * Math.max(0, now - ride.time) / 1000) return;
    }
    if (sinking && (placeId !== 'yoyle' || parked)) return;
    const van = {
      placeId, x, z, heading: Math.atan2(Math.sin(heading), Math.cos(heading)),
      speed: parked || sinking ? 0 : clampNumber(speed, -REVERSE_LIMIT, limit),
      sinking, driverId: parked ? null : id,
    };
    if (!parked && !sinking && Number.isFinite(candidate.steering)) {
      van.steering = clampNumber(candidate.steering, -.8, .8);
    }
    if (!sinking && !recovering && candidate.roll && Number.isFinite(candidate.roll)) {
      van.roll = clampNumber(candidate.roll, -SIDE_REST, SIDE_REST);
    }
    if (!parked && !sinking && candidate.lean && Number.isFinite(candidate.lean)) {
      van.lean = clampNumber(candidate.lean, -.12, .12);
    }
    if (parked) settle(van);
    rides.set(placeId, {
      van, time: now,
      dry: sinking ? ride?.dry ?? { placeId, x: -55.1, z: -184, heading: 0 } : van,
      splash: sinking ? ride?.splash ?? van : null,
    });
    publish(van, claiming || parked ? null : id);
  }

  function leave(id) {
    expired.delete(id);
    if (players.size) release(id);
    else rides.clear();
  }

  return { update, leave, expire, snapshots: () => Array.from(rides.values(), ride => ride.van) };
}
