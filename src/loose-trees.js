import * as THREE from 'three';
import { vanContact } from './supervan.js';

const up = new THREE.Vector3(0, 1, 0);
const axis = new THREE.Vector3();
const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
const shadowGeometry = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
const shadowMaterial = new THREE.MeshBasicMaterial({
  color: 0x25172c, transparent: true, opacity: .23, depthWrite: false,
});

// Refer to instance indices, since a district batch can grow before impact.
// Only the struck tree gets its own transform. Its old shadow is removed too.
export function releaseInstances(parent, x, z, slots, meshFor, offsetZ = 0) {
  const model = new THREE.Group();
  model.name = 'Uprooted tree';
  model.position.set(x, 0, z);
  for (const { key, index, shadow } of slots) {
    const batch = meshFor(key);
    if (!shadow) {
      const part = new THREE.Mesh(batch.geometry, new THREE.MeshLambertMaterial({ flatShading: true }));
      batch.getColorAt(index, part.material.color);
      batch.getMatrixAt(index, part.matrix);
      part.matrix.decompose(part.position, part.quaternion, part.scale);
      part.position.x -= x;
      part.position.z += offsetZ - z;
      model.add(part);
    }
    batch.setMatrixAt(index, hidden);
    batch.instanceMatrix.needsUpdate = true;
  }
  parent.add(model);
  return model;
}

function end(x, y, z, radius, dx, dz, speed, lift) {
  return { p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(dx * speed, lift, dz * speed), radius };
}

// A light root and a bulky crown joined by a rigid trunk. Different impulses
// at the two ends give the tree its tumble, including on glancing impacts.
function launch(box, van, hit, crownHeight, radius, model) {
  const heading = van.heading - (van.slip || 0);
  const dir = Math.sign(van.speed);
  const dx = Math.sin(heading) * dir * .82 - .55 * hit.x;
  const dz = Math.cos(heading) * dir * .82 - .55 * hit.z;
  const power = Math.abs(van.speed) / Math.hypot(dx, dz);
  const root = end(box.x, box.halfX, box.z, box.halfX, dx, dz, power * .94, 5 + power * .16);
  const crown = end(box.x, crownHeight, box.z, radius, dx, dz, power * .29, 3 + power * .10);
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  model.parent.add(shadow);
  const body = { model, shadow, root, crown, length: crownHeight - box.halfX, cooldown: .22, idle: 0 };
  render(body);
  return body;
}

function render({ root, crown, model, shadow }) {
  axis.subVectors(crown.p, root.p).normalize();
  model.quaternion.setFromUnitVectors(up, axis);
  model.position.copy(root.p).addScaledVector(axis, -root.radius);
  const span = Math.hypot(crown.p.x - root.p.x, crown.p.z - root.p.z);
  const width = crown.radius / (1.2 + .12 * Math.max(0, crown.p.y - crown.radius));
  shadow.position.copy(root.p).lerp(crown.p, .63).setY(.132);
  shadow.rotation.y = Math.atan2(axis.x, axis.z);
  shadow.scale.set(width, 1, width + .42 * span);
}

function ground({ p, v, radius }, dt) {
  if (p.y > radius + .01) return;
  p.y = radius;
  if (v.y < 0) v.y = v.y < -2.3 ? -v.y * .44 : 0;
  const drag = Math.exp(-3.2 * dt);
  v.x *= drag;
  v.z *= drag;
}

function advance(node, dt, obstacles, bounds) {
  const { p, v, radius } = node;
  v.y -= 25 * dt;
  p.addScaledVector(v, dt);
  for (const box of obstacles) {
    if (box.bush?.flat || p.y - radius > (box.height ?? 15)) continue;
    if (Math.abs(p.x - box.x) > box.halfX + box.halfZ + radius ||
        Math.abs(p.z - box.z) > box.halfX + box.halfZ + radius) continue;
    const hit = vanContact(p, 0, box, radius, radius);
    if (!hit) continue;
    p.x += hit.x * hit.depth;
    p.z += hit.z * hit.depth;
    const bounce = 1.45 * Math.min(0, v.x * hit.x + v.z * hit.z);
    v.x -= hit.x * bounce;
    v.z -= hit.z * bounce;
  }
  for (const key of ['x', 'z']) {
    const low = key === 'x' ? bounds.minX : bounds.minZ;
    const high = key === 'x' ? bounds.maxX : bounds.maxZ;
    if (p[key] < low + radius || p[key] > high - radius) {
      p[key] = THREE.MathUtils.clamp(p[key], low + radius, high - radius);
      v[key] *= -.55;
    }
  }
}

function constrain({ root, crown, length }, dt) {
  axis.subVectors(crown.p, root.p);
  const distance = axis.length();
  if (!distance) return;
  axis.divideScalar(distance);
  const stretch = distance - length;
  const separating = axis.dot(crown.v) - axis.dot(root.v);
  root.p.addScaledVector(axis, .6 * stretch);
  crown.p.addScaledVector(axis, -.4 * stretch);
  root.v.addScaledVector(axis, .6 * separating);
  crown.v.addScaledVector(axis, -.4 * separating);
  ground(root, dt);
  ground(crown, dt);
}

function push(body, van, player) {
  if (body.cooldown > 0) return;
  const driving = van.occupied;
  const origin = driving ? van.root.position : player.root.position;
  const speed = driving ? Math.abs(van.speed) : player.velocity.length();
  if (speed < .35 || (van.sinking && driving)) return;
  const forward = driving ? (van.heading - (van.slip || 0)) : Math.atan2(player.velocity.x, player.velocity.z);
  const dx = Math.sin(forward) * (driving ? Math.sign(van.speed) : 1);
  const dz = Math.cos(forward) * (driving ? Math.sign(van.speed) : 1);
  const { root, crown } = body;
  // Sample the trunk as well as the canopy so a kick can catch either end.
  for (let i = 0; i <= 4; i++) {
    const t = i / 4;
    const p = axis.copy(root.p).lerp(crown.p, t);
    const r = i === 4 ? crown.radius : root.radius + .14;
    if (p.y - r > origin.y + (driving ? 3.7 : 2.15) || p.y + r < origin.y) continue;
    if (driving) {
      const hit = vanContact(origin, van.heading, { x: p.x, z: p.z, halfX: r, halfZ: r },
        van.collisionHalfWidth, van.collisionHalfLength);
      if (!hit) continue;
    } else if (Math.hypot(p.x - origin.x, p.z - origin.z) > r + .75) continue;
    if ((p.x - origin.x) * dx + (p.z - origin.z) * dz < -.25) continue;
    const force = driving ? Math.min(40, speed * 1.05 + 5) : Math.min(17, speed * 1.2 + 5);
    for (const part of [root, crown]) {
      const amount = force * (.55 + (part === root ? 1 - t : t) * .74);
      part.v.set(dx * amount, 3.5 + .18 * amount, dz * amount);
    }
    body.idle = 0;
    body.cooldown = .27;
    return;
  }
}

// One field per city. A district refresh rebuilds the static batches, but the
// coordinates of uprooted trees stay vacant and their moving models survive.
export function createTreeField(colliders, placeId) {
  const loose = new Map();
  const key = (x, z) => x + ',' + z;
  function plant(x, z, trunk, height, radius, release) {
    const box = { x, z, halfX: trunk, halfZ: trunk, height, rotation: 0, mode: 'outside', placeId,
      tree(van, hit) {
        if (Math.abs(van.speed) < 13) return false;
        const index = colliders.indexOf(box);
        if (index < 0) return false;
        loose.set(key(x, z), launch(box, van, hit, height, radius, release()));
        colliders.splice(index, 1);
        van.speed *= .88;
        return true;
      } };
    colliders.push(box);
  }
  function step(dt, van, player, obstacles, bounds) {
    const focus = van.occupied ? van.root.position : player.root.position;
    for (const body of loose.values()) {
      const distance = body.root.p.distanceToSquared(focus);
      body.model.visible = body.shadow.visible = distance < 380 ** 2;
      if (distance > 140 ** 2) continue;
      body.cooldown -= dt;
      if (distance < 28 ** 2) push(body, van, player);
      if (body.idle >= .28) continue;
      const n = Math.max(1, Math.ceil(90 * dt));
      for (let i = 0; i < n; i++) {
        advance(body.root, dt / n, obstacles, bounds);
        advance(body.crown, dt / n, obstacles, bounds);
        constrain(body, dt / n);
      }
      const quiet = body.root.v.lengthSq() + body.crown.v.lengthSq() < .04;
      body.idle = quiet ? body.idle + dt : 0;
      render(body);
    }
  }
  return { plant, step, get count() { return loose.size; }, gone: (x, z) => loose.has(key(x, z)) };
}
