import { vanContact, FORWARD_LIMIT, REVERSE_LIMIT } from './supervan.js';
import { BOUNDS } from './yoyle-plan.js';

// A roof and a longer wheelbase give the Supervan more mass and yaw inertia.
// Units are relative to a short van. The bodies are uniform rectangles.
const mass = body => body.pink ? 1 : 1.35;
const inertia = body => mass(body) * (body.halfX ** 2 + body.halfZ ** 2) / 3;
const clamp = (x, low, high) => Math.max(low, Math.min(x, high));

// Return the span of the contacting edge along the tangent (-nz, nx).
// On an oblique hit only a corner touches. Treat almost parallel faces
// as flush so a tiny steering correction doesn't throw a van into a spin.
function contactEdge(body, n, side) {
  const c = Math.cos(body.rotation), s = Math.sin(body.rotation);
  const x = n.x * c - n.z * s, z = n.x * s + n.z * c;
  let center = 0, radius = 0;
  if (Math.abs(x) < .05) radius += Math.abs(body.halfX * z);
  else center -= side * Math.sign(x) * body.halfX * z;
  if (Math.abs(z) < .05) radius += Math.abs(body.halfZ * x);
  else center += side * Math.sign(z) * body.halfZ * x;
  return { min: center - radius, max: center + radius };
}

// n points from b to a. Apply one normal impulse at the midpoint of the
// contact, including each bumper's velocity from rotation about its center.
function transfer(a, u, b, v, n) {
  const edgeA = contactEdge(a, n, -1), edgeB = contactEdge(b, n, 1);
  const offset = (b.z - a.z) * n.x - (b.x - a.x) * n.z;
  const armA = (Math.max(edgeA.min, offset + edgeB.min) + Math.min(edgeA.max, offset + edgeB.max)) / 2;
  const armB = armA - offset;
  const closing = (v.x - u.x) * n.x + (v.z - u.z) * n.z + v.spin * armB - u.spin * armA;
  if (closing <= 0) return;
  const impulse = 1.12 * closing / (1 / mass(a) + 1 / mass(b)
    + armA ** 2 / inertia(a) + armB ** 2 / inertia(b));
  u.x += n.x * impulse / mass(a);
  u.z += n.z * impulse / mass(a);
  u.spin += armA * impulse / inertia(a);
  v.x -= n.x * impulse / mass(b);
  v.z -= n.z * impulse / mass(b);
  v.spin -= armB * impulse / inertia(b);
}

function damp(value, resistance) {
  return Math.sign(value) * Math.max(0, Math.abs(value) - resistance);
}

function slow(bay, v, dt) {
  // Sliding across the tires loses speed faster than rolling along them.
  const s = Math.sin(bay.rotation), c = Math.cos(bay.rotation);
  const along = damp(v.x * s + v.z * c, 5.8 * dt);
  const across = damp(v.x * c - v.z * s, 11 * dt);
  v.x = along * s + across * c;
  v.z = along * c - across * s;
  v.spin = damp(clamp(v.spin, -3, 3) * Math.exp(-1.6 * dt), .65 * dt);
}

function outside(bay) {
  const s = Math.abs(Math.sin(bay.rotation)), c = Math.abs(Math.cos(bay.rotation));
  const w = bay.halfX * c + bay.halfZ * s, d = bay.halfZ * c + bay.halfX * s;
  return bay.x - w < BOUNDS.minX || bay.x + w > BOUNDS.maxX ||
    bay.z - d < BOUNDS.minZ || bay.z + d > BOUNDS.maxZ;
}

function bodyOf(van) {
  return { x: van.root.position.x, z: van.root.position.z, rotation: van.heading, pink: van.pink,
    halfX: van.collisionHalfWidth, halfZ: van.collisionHalfLength };
}

export function createVanImpacts(bays, sync) {
  const parked = new Set(bays), moving = new Map();
  let recoil = 0;
  function motion(bay) {
    if (!moving.has(bay)) moving.set(bay, { x: 0, z: 0, spin: 0 });
    return moving.get(bay);
  }

  // Keep an overturned shared Supervan at its relay position until someone
  // pushes it upright. This applies to chain reactions as well as direct hits.
  const movable = bay => parked.has(bay) && (bay.pink || !bay.rollover);

  function impact(van, bay, hit) {
    if (!movable(bay)) return false;
    const travel = van.heading - (van.slip || 0);
    const s = Math.sin(travel), c = Math.cos(travel);
    const u = { x: van.speed * s, z: van.speed * c, spin: recoil };
    transfer(bodyOf(van), u, bay, motion(bay), hit);
    // The driven van still has steering and tire grip. Keep its longitudinal
    // momentum and let an off-center blow briefly pull the wheel off course.
    van.speed = clamp(u.x * s + u.z * c, -REVERSE_LIMIT, FORWARD_LIMIT);
    recoil = clamp(recoil + .28 * (u.spin - recoil), -.95, .95);
    return true;
  }

  function move(bay, v, dt, driver, { nearby, flattenBush }) {
    const { x, z, rotation } = bay;
    bay.x += v.x * dt;
    bay.z += v.z * dt;
    bay.rotation += clamp(v.spin, -3, 3) * dt;
    const touches = box => vanContact(bay, bay.rotation, box, bay.halfX, bay.halfZ);
    let hit = driver && touches(driver);
    if (!hit) {
      for (const other of nearby) {
        if (other === bay) continue;
        hit = touches(other);
        if (!hit) continue;
        if (other.bush) {
          flattenBush(other.bush, bay, bay.rotation, bay.halfX, bay.halfZ);
          hit = undefined;
          continue;
        }
        if (movable(other)) {
          transfer(bay, v, other, motion(other), hit);
          // The impulse already accounted for both vehicles.
          Object.assign(bay, { x, z, rotation });
          return;
        }
        break;
      }
    }
    if (!hit && !outside(bay)) {
      sync(bay);
      return;
    }
    // A parked van cannot enter a pool or leave the city. Return to the
    // last clear pose instead of pushing it out through another obstacle.
    Object.assign(bay, { x, z, rotation });
    if (!hit) {
      moving.delete(bay);
      return;
    }
    const inward = Math.min(0, v.x * hit.x + v.z * hit.z);
    v.x -= inward * hit.x;
    v.z -= inward * hit.z;
    v.spin *= -.12;
  }

  function step(dt, van, city) {
    if (!van.occupied || van.sinking) recoil = 0;
    const turn = recoil * dt;
    recoil *= Math.exp(-5 * dt);
    if (!moving.size) return turn;
    const driver = van.sinking ? null : bodyOf(van);
    const steps = Math.max(1, Math.ceil(dt * 60));
    for (let i = 0; i < steps; i++) {
      for (const [bay, v] of moving) {
        move(bay, v, dt / steps, driver, city);
        slow(bay, v, dt / steps);
        if (!v.x && !v.z && !v.spin) moving.delete(bay);
      }
    }
    return turn;
  }
  return { impact, step, stop: bay => moving.delete(bay) };
}
