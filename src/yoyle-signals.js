import * as THREE from 'three';
import { vanContact } from './supervan.js';

// The sheared foot skids along the pavement as the post tips over.
const pivot = .13;
const unpowered = new THREE.Color(0x382f3b);
const rotation = new THREE.Matrix4();
const pose = new THREE.Matrix4();

// Find the first point on the housing, visors or lamp arm to reach the
// pavement. The long arm of a streetlight can land either up or down.
function groundAngle(slots, axis) {
  let limit = Math.PI / 2;
  for (const { local } of slots) {
    const m = local.elements;
    for (const x of [-.5, .5]) for (const y of [-.5, .5]) for (const z of [-.5, .5]) {
      const height = m[13] + x*m[1] + y*m[5] + z*m[9];
      if (height <= 0) continue;
      const dx = m[12] + x*m[0] + y*m[4] + z*m[8];
      const dz = m[14] + x*m[2] + y*m[6] + z*m[10];
      const along = axis.x * dz - axis.z * dx;
      if (along <= pivot) continue;
      // height*cos(angle) - along*sin(angle) + pivot = 0
      const contact = Math.acos(-pivot / Math.hypot(height, along)) - Math.atan2(along, height);
      limit = Math.min(limit, contact);
    }
  }
  return limit;
}

// The bumper pushes the loose foot forward and out toward the nearer
// corner. While still in contact, slide the foot clear of the moving van.
// Signals step just before driving, so test against the next bumper pose.
function slide(body, dt) {
  const drag = Math.exp(-3.4 * dt);
  body.x += body.vx * (1 - drag) / 3.4;
  body.z += body.vz * (1 - drag) / 3.4;
  body.vx *= drag;
  body.vz *= drag;
  const { van } = body;
  if (!van?.occupied) return;
  const travel = van.heading - (van.slip || 0);
  const x = van.root.position.x + van.speed * dt * Math.sin(travel);
  const z = van.root.position.z + van.speed * dt * Math.cos(travel);
  const hit = vanContact({ x, z }, van.heading, body, van.collisionHalfWidth, van.collisionHalfLength);
  if (hit) {
    body.x -= hit.x * hit.depth;
    body.z -= hit.z * hit.depth;
  }
}

function advance(body, dt) {
  slide(body, dt);
  const count = Math.ceil(dt * 120);
  const h = dt / count;
  for (let i = 0; i < count; i++) {
    // Angular acceleration of a top-heavy post under gravity, with drag
    // at the foot. Lose most of the impact energy at each ground strike.
    body.omega += (23 / 4.4 * Math.sin(body.angle) - .32 * body.omega) * h;
    body.angle += body.omega * h;
    if (body.angle < body.limit) continue;
    body.angle = body.limit;
    body.omega *= -.24;
    if (Math.abs(body.omega) < .15) {
      body.omega = 0;
      body.van = null;
      return true;
    }
  }
  return false;
}

// Keep every piece in its original draw batch. Only damaged lights need a
// pose, and only those still falling need per-frame work. A district rebuild
// changes instance indices but keeps the original post objects.
export function createStreetSignals(nearby, meshFor) {
  const visible = new Map();
  const broken = new WeakMap();
  const moving = new Set();

  function cutPower(post, slots) {
    for (const slot of slots) {
      const batch = meshFor(slot.key);
      if (batch.material.isMeshBasicMaterial) {
        batch.setColorAt(slot.index, unpowered);
        batch.instanceColor.needsUpdate = true;
      }
      const local = slot.local = new THREE.Matrix4();
      batch.getMatrixAt(slot.index, local);
      local.elements[12] -= post.x;
      local.elements[13] -= pivot;
      local.elements[14] -= post.z;
    }
  }

  function draw(body, slots) {
    rotation.makeRotationAxis(body.axis, body.angle).setPosition(body.x, pivot, body.z);
    for (const { key, index, local } of slots) {
      const batch = meshFor(key);
      batch.setMatrixAt(index, pose.multiplyMatrices(rotation, local));
      batch.instanceMatrix.needsUpdate = true;
    }
  }

  function bind(post, slots, solids) {
    visible.set(post, { slots, solids });
    const body = broken.get(post);
    if (body) {
      cutPower(post, slots);
      draw(body, slots);
    }
  }

  function hit(post, van, normal) {
    const entry = visible.get(post);
    if (!entry || broken.has(post)) return false;
    const heading = van.heading - (van.slip || 0);
    const impact = -van.speed * (normal.x * Math.sin(heading) + normal.z * Math.cos(heading));
    if (impact < 9) return false;
    const index = nearby.indexOf(post);
    if (index < 0) return false;
    // Remove both the live collision and the source used on later visits.
    nearby.splice(index, 1);
    const { slots, solids } = entry;
    const source = solids.indexOf(post);
    if (source >= 0) solids.splice(source, 1);

    cutPower(post, slots);
    const axis = new THREE.Vector3(-normal.z, 0, normal.x);
    const center = van.root?.position ?? post;
    const side = (post.x - center.x) * axis.x + (post.z - center.z) * axis.z;
    const sideways = Math.sign(side || 1) * (10 + .18 * impact);
    const body = {
      axis, angle: 0, omega: .11 * impact, limit: groundAngle(slots, axis),
      van, halfX: .5, halfZ: .5, x: post.x, z: post.z,
      vx: axis.x * sideways - normal.x * impact,
      vz: axis.z * sideways - normal.z * impact,
    };
    slide(body, 0);
    draw(body, slots);
    broken.set(post, body);
    moving.add(post);
    van.speed -= Math.sign(van.speed) * .09 * impact;
    return true;
  }

  function step(dt) {
    for (const post of moving) {
      const body = broken.get(post);
      if (advance(body, dt)) moving.delete(post);
      const entry = visible.get(post);
      if (entry) draw(body, entry.slots);
    }
  }

  return { bind, hit, step, clearSlots: () => visible.clear(), broken: post => broken.has(post) };
}
