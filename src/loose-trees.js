import * as THREE from 'three';
import { vanContact } from './supervan.js';

const up = new THREE.Vector3(0, 1, 0);
const axis = new THREE.Vector3();
const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
const shadowGeometry = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
const shadowMaterial = new THREE.MeshBasicMaterial({
  color: 0x25172c, transparent: true, opacity: .23, depthWrite: false,
});

// Contact checks repeat every frame, sometimes several times per frame.
// A sustained push should only sound once, even against several trunks.
export function createTreeBonk(play, now = () => performance.now()) {
  const contacts = new WeakMap();
  let next = -Infinity;
  return (tree, speed) => {
    const time = now();
    const last = contacts.get(tree) ?? -Infinity;
    contacts.set(tree, time);
    const impact = Math.abs(speed);
    if (impact < .65 || time - last < 200 || time < next) return;
    next = time + 140;
    play(impact);
  };
}

// The switch plate is wider than the standard .55 walking radius. Rotate
// its footprint with the character, leaving the space under the leaves open.
export function resolveTreeWalker(tree, player, bonk) {
  const { position, rotation } = player.root;
  const hit = player.characterId === 'liy'
    ? vanContact(position, rotation.y, tree, 1.01, .86)
    : vanContact(position, 0, tree, .55, .55);
  if (!hit) return;
  position.x += hit.x * hit.depth;
  position.z += hit.z * hit.depth;
  const approach = -player.velocity.x * hit.x - player.velocity.z * hit.z;
  if (approach > 0) {
    bonk?.(tree, approach);
    player.velocity.multiplyScalar(.2);
  }
}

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

// Snapshot only a struck tree, in its own district's coordinates. Keep
// its footprint on the pavement and put every slot back after the sway.
export function swayInstances(x, z, slots, meshFor) {
  const parts = [];
  for (const { key, index, shadow } of slots) {
    if (shadow) continue;
    const batch = meshFor(key), local = new THREE.Matrix4();
    batch.getMatrixAt(index, local);
    local.elements[12] -= x;
    local.elements[14] -= z;
    parts.push({ batch, index, local });
  }
  const pose = new THREE.Matrix4(), matrix = new THREE.Matrix4();
  return (direction, angle) => {
    pose.makeRotationAxis(direction, angle).setPosition(x, 0, z);
    for (const { batch, index, local } of parts) {
      batch.setMatrixAt(index, matrix.multiplyMatrices(pose, local));
      batch.instanceMatrix.needsUpdate = true;
    }
  };
}

// Relative mass, normalized to a medium street tree. Model the stem
// as a cylinder and the crown as a much less dense volume. Mature trees
// stay rooted even in a full-speed impact, including tall narrow pines.
export function treeProperties(trunk, height, radius) {
  const wood = (trunk / .24) ** 2 * height / 5.65;
  const canopy = (radius / 2.8) ** 3;
  const mass = Math.max(.32, .44 * wood + .56 * canopy);
  const rooted = height + radius >= 10 || radius >= 4 || trunk >= .44;
  return { mass, rooted };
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
  const { mass } = box;
  const transfer = 2 / (1 + mass);
  const power = Math.abs(van.speed) * transfer / Math.hypot(dx, dz);
  const root = end(box.x, box.halfX, box.z, box.halfX, dx, dz, power * .94, 5 * transfer + power * .16);
  const crown = end(box.x, crownHeight, box.z, radius, dx, dz, power * .29, 3 * transfer + power * .10);
  return looseBody(root, crown, mass, model);
}

function looseBody(root, crown, mass, model) {
  const shadow = new THREE.Mesh(shadowGeometry, shadowMaterial);
  model.parent.add(shadow);
  const body = { model, shadow, root, crown, mass, length: crown.p.y - root.p.y, cooldown: .22, idle: 0 };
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
    if (box.tree || box.bush?.flat || p.y - radius > (box.height ?? 15)) continue;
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

function push(body, van, player, bonk) {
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
    if (i < 4) bonk?.(body, speed);
    const impulse = driving ? Math.min(40, speed * 1.05 + 5) : Math.min(17, speed * 1.2 + 5);
    const moverMass = driving ? 4 : .6;
    const transfer = (moverMass + 1) / (moverMass + body.mass);
    const force = impulse * transfer;
    if (driving) van.speed *= moverMass / (moverMass + .46 * body.mass);
    for (const part of [root, crown]) {
      const amount = force * (.55 + (part === root ? 1 - t : t) * .74);
      // Impart only the extra speed needed. Don't pull a moving tree
      // back to the bumper if it's already moving away faster.
      const extra = Math.max(0, amount - part.v.x * dx - part.v.z * dz);
      part.v.x += dx * extra;
      part.v.z += dz * extra;
      if (extra > 0) part.v.y = Math.max(part.v.y, 3.5 * transfer + .18 * extra);
    }
    body.idle = 0;
    body.cooldown = .27;
    return;
  }
}

// Project a trunk or canopy onto the falling tree. Standing stems are
// vertical cylinders, so only a second loose tree needs a height test.
function contact(body, point, radius, standing = false) {
  const { root, crown } = body;
  const reach = body.length + crown.radius + radius;
  if (Math.abs(point.x - root.p.x) > reach || Math.abs(point.z - root.p.z) > reach) return;
  const dx = point.x - root.p.x, dz = point.z - root.p.z, dy = standing ? 0 : point.y - root.p.y;
  const x = crown.p.x - root.p.x, z = crown.p.z - root.p.z, y = standing ? 0 : crown.p.y - root.p.y;
  // Check the large canopy first, then the closest point along the trunk.
  let t = 1, r = radius + crown.radius;
  if ((dx-x)**2 + (dy-y)**2 + (dz-z)**2 >= r*r || (standing && crown.p.y - crown.radius > point.height)) {
    t = THREE.MathUtils.clamp((x*dx + y*dy + z*dz) / (x*x + y*y + z*z || 1), 0, 1);
    r = radius + root.radius;
  }
  const height = root.p.y + t * (crown.p.y - root.p.y);
  if (standing && height - r > point.height) return;
  const nx = dx - t*x, ny = dy - t*y, nz = dz - t*z;
  const distance = Math.hypot(nx, ny, nz);
  if (distance >= r || distance < 1e-6) return;
  const normal = new THREE.Vector3(nx, ny, nz).divideScalar(distance);
  const speed = (1-t) * root.v.dot(normal) + t * crown.v.dot(normal);
  return { normal, t, speed, height, depth: r - distance };
}

// Same 40/60 root and crown mass split as constrain(). A blow near the
// crown spins the trunk, while a center hit transfers more of its speed.
const inverseMass = (mass, t) => ((1-t)**2 / .4 + t*t / .6) / mass;
function impulse(body, t, normal, amount) {
  body.root.v.addScaledVector(normal, amount * (1-t) / (.4 * body.mass));
  body.crown.v.addScaledVector(normal, amount * t / (.6 * body.mass));
  body.idle = 0;
}

function knockLoose(a, b, bonk) {
  for (let end = 0; end <= 1; end++) {
    const point = end ? b.crown : b.root;
    const hit = contact(a, point.p, point.radius);
    if (!hit) continue;
    const { speed, normal, t } = hit;
    const closing = speed - point.v.dot(normal);
    if (closing <= .35) continue;
    const force = 1.2 * closing / (inverseMass(a.mass, t) + inverseMass(b.mass, end));
    impulse(a, t, normal, -force);
    impulse(b, end, normal, force);
    bonk?.(b, closing);
    return;
  }
}

// One field per city. A district refresh rebuilds the static batches, but the
// coordinates of uprooted trees stay vacant and their moving models survive.
export function createTreeField(colliders, placeId) {
  const loose = new Map(), planted = new WeakMap(), swaying = new Map();
  const key = (x, z) => x + ',' + z;

  function plant(x, z, trunk, height, radius, release, sway) {
    const { mass, rooted } = treeProperties(trunk, height, radius);
    const box = { x, z, mass, rooted, halfX: trunk, halfZ: trunk, height, rotation: 0, mode: 'outside', placeId,
      tree(van, hit) {
        if (rooted || Math.abs(van.speed) < Math.max(10, 13 * Math.sqrt(mass))) return false;
        const model = detach();
        if (!model) return false;
        loose.set(key(x, z), launch(box, van, hit, height, radius, model));
        van.speed /= 1 + .136 * mass;
        return true;
      } };
    function detach() {
      const index = colliders.indexOf(box);
      if (index < 0) return;
      swaying.get(box)?.draw(up, 0);
      swaying.delete(box);
      colliders.splice(index, 1);
      planted.delete(box);
      return release();
    }
    planted.set(box, { radius, sway, detach });
    colliders.push(box);
  }

  function strike(body, box, bonk) {
    const target = planted.get(box);
    if (!target) return;
    const hit = contact(body, box, box.halfX, true);
    if (!hit) return;
    const { normal, depth, speed, t, height } = hit;
    body.root.p.addScaledVector(normal, -depth);
    body.crown.p.addScaledVector(normal, -depth);
    if (speed <= 0) return;
    bonk?.(box, speed);
    const u = THREE.MathUtils.clamp(height / box.height, 0, 1);
    const source = inverseMass(body.mass, t);
    const force = 1.25 * speed / (source + inverseMass(box.mass, u));
    // Overcome the roots with the momentum delivered to this particular
    // tree. Never treat the much lighter flying wood as another full van.
    if (!box.rooted && force > 3.2 * box.mass) {
      const model = target.detach();
      if (!model) return;
      const root = end(box.x, box.halfX, box.z, box.halfX, 0, 0, 0, 0);
      const crown = end(box.x, box.height, box.z, target.radius, 0, 0, 0, 0);
      const falling = looseBody(root, crown, box.mass, model);
      loose.set(key(box.x, box.z), falling);
      impulse(body, t, normal, -force);
      impulse(falling, u, normal, force);
      return falling;
    }
    impulse(body, t, normal, -1.35 * speed / source);
    if (target.sway && speed > 1 && !swaying.has(box)) {
      swaying.set(box, { draw: target.sway(), time: 0, amount: Math.min(.1, speed / (70 * box.mass)),
        axis: new THREE.Vector3(normal.z, 0, -normal.x) });
    }
  }

  function step(dt, van, player, obstacles, bounds, bonk) {
    for (const [box, sway] of swaying) {
      // Yoyle may already have reused these slots after a district change.
      if (!colliders.includes(box)) { swaying.delete(box); continue; }
      const t = sway.time += dt;
      sway.draw(sway.axis, t < 1 ? sway.amount * Math.sin(13*t) * Math.exp(-4*t) : 0);
      if (t >= 1) swaying.delete(box);
    }
    const focus = van.occupied ? van.root.position : player.root.position;
    const local = [];
    for (const body of loose.values()) {
      const distance = body.root.p.distanceToSquared(focus);
      body.model.visible = body.shadow.visible = distance < 380 ** 2;
      if (distance > 140 ** 2) continue;
      body.cooldown -= dt;
      if (distance < 28 ** 2) push(body, van, player, bonk);
      local.push(body);
    }
    if (!local.some(body => body.idle < .28)) return;
    const standing = obstacles.filter(box => box.tree);
    const n = Math.max(1, Math.ceil(90 * dt));
    for (let i = 0; i < n; i++) {
      // Newly uprooted neighbors join on the next substep, including
      // slower display frames which span several physics steps.
      const count = local.length;
      for (let j = 0; j < count; j++) {
        const body = local[j];
        if (body.idle >= .28) continue;
        advance(body.root, dt / n, obstacles, bounds);
        advance(body.crown, dt / n, obstacles, bounds);
        for (const box of standing) {
          const falling = strike(body, box, bonk);
          if (falling) local.push(falling);
        }
        constrain(body, dt / n);
      }
      for (let a = 0; a < local.length; a++) for (let b = a + 1; b < local.length; b++) {
        if (local[a].idle >= .28 && local[b].idle >= .28) continue;
        knockLoose(local[a], local[b], bonk);
        knockLoose(local[b], local[a], bonk);
      }
    }
    for (const body of local) {
      if (body.idle >= .28) continue;
      const quiet = body.root.v.lengthSq() + body.crown.v.lengthSq() < .04;
      body.idle = quiet ? body.idle + dt : 0;
      render(body);
    }
  }
  return { plant, step, get count() { return loose.size; }, gone: (x, z) => loose.has(key(x, z)) };
}
