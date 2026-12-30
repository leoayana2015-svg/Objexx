import * as THREE from 'three';
import { createShortCircuit } from './short-circuit.js';
import { vanContact } from './supervan.js';
import { createStreetSignals } from './yoyle-signals.js';

const navy = 0x253850, steel = 0x435873, brass = 0xf6af3e;
const red = 0xff3827, amber = 0xffbd24, green = 0x42f98a;
const quarter = Math.PI / 2, pavement = .08;
const benchDepth = .58, benchCenter = .85;

// A broadside strike below the seat can roll a bench over its feet.
// While rocking, the corner in contact with the pavement carries its
// weight. Each new edge touching down absorbs some angular momentum.
function rock(body, dt) {
  if (!body.spin && !(body.tilt % quarter)) return;
  const angle = body.tilt, c = Math.cos(angle), s = Math.sin(angle);
  const arm = benchDepth * Math.sign(s) * c - benchCenter * Math.sign(c) * s;
  body.spin += (-23 * arm / 1.45 - .65 * body.spin) * dt;
  body.tilt += body.spin * dt;
  if (Math.floor(body.tilt / quarter) !== Math.floor(angle / quarter) && angle % quarter) {
    body.tilt = Math.round(body.tilt / quarter) * quarter;
    body.spin = Math.abs(body.spin) > 1.2 ? body.spin * .52 : 0;
  }
}

function moveBench(body, dt, obstacles, bounds) {
  const { box } = body;
  const drag = Math.exp(-2.8 * dt);
  box.x += body.vx * (1 - drag) / 2.8;
  box.z += body.vz * (1 - drag) / 2.8;
  body.vx *= drag;
  body.vz *= drag;
  box.rotation += body.yawRate * dt;
  body.yawRate *= drag;
  rock(body, dt);
  const c = Math.abs(Math.cos(body.tilt)), s = Math.abs(Math.sin(body.tilt));
  box.halfZ = benchDepth * c + benchCenter * s;
  box.height = 2 * (benchCenter * c + benchDepth * s) + pavement;
  for (const other of obstacles) {
    if (other === box || other.mode !== 'outside' || other.placeId !== 'city') continue;
    if (Math.abs(box.x - other.x) > other.halfX + other.halfZ + 3 ||
        Math.abs(box.z - other.z) > other.halfX + other.halfZ + 3) continue;
    const hit = vanContact(box, box.rotation, other, box.halfX, box.halfZ);
    if (!hit) continue;
    box.x += hit.x * hit.depth;
    box.z += hit.z * hit.depth;
    const bounce = 1.28 * Math.min(0, body.vx * hit.x + body.vz * hit.z);
    body.vx -= hit.x * bounce;
    body.vz -= hit.z * bounce;
    body.yawRate *= .72;
  }
  if (bounds) {
    const cos = Math.abs(Math.cos(box.rotation)), sin = Math.abs(Math.sin(box.rotation));
    const dx = box.halfX * cos + box.halfZ * sin, dz = box.halfX * sin + box.halfZ * cos;
    const x = THREE.MathUtils.clamp(box.x, bounds.minX + dx, bounds.maxX - dx);
    const z = THREE.MathUtils.clamp(box.z, bounds.minZ + dz, bounds.maxZ - dz);
    if (x !== box.x) body.vx *= -.28;
    if (z !== box.z) body.vz *= -.28;
    box.x = x;
    box.z = z;
  }
}

export function createObjexxProps(group, colliders, play = () => {}) {
  const sparks = createShortCircuit(group);
  const signals = createStreetSignals(colliders, key => key.mesh);
  const benches = new Map(), moving = new Set(), plazas = [], heads = [];
  const batches = [];
  const metal = new THREE.MeshLambertMaterial({ flatShading: true });
  const lit = new THREE.MeshBasicMaterial({ toneMapped: false });
  function batch(name, geometry, material = metal) {
    const b = { name, geometry, material, parts: [] };
    batches.push(b);
    return b;
  }
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 12);
  const solid = batch('Street fixtures', cube);
  const round = batch('Lamp posts and frames', drum);
  const bulb = batch('Streetlight bulbs', cube, lit);
  const lens = batch('Traffic lenses', drum, lit);

  // Both stationary and loose parts use the same four instanced draws.
  // Only a moving object's slots need new matrices.
  const part = new THREE.Object3D(), origin = new THREE.Matrix4(), matrix = new THREE.Matrix4();
  function fixture(type, x, z, yaw, halfX, halfZ, height) {
    const box = { mode: 'outside', placeId: 'city', type, x, z, halfX, halfZ, rotation: yaw, height };
    colliders.push(box);
    const slots = [];
    origin.makeRotationY(yaw).setPosition(x, 0, z);
    function piece(key, tint, u, y, v, w, h, d, pitch = 0, roll = 0) {
      part.position.set(u, y, v);
      part.rotation.set(pitch, 0, roll);
      part.scale.set(w, h, d);
      part.updateMatrix();
      const index = key.parts.length;
      key.parts.push({ matrix: new THREE.Matrix4().multiplyMatrices(origin, part.matrix), tint });
      const slot = { key, index };
      if (type === 'bench') slot.local = part.matrix.clone();
      slots.push(slot);
      return index;
    }
    return { box, slots, piece };
  }

  function pole(type, x, z, yaw, height) {
    const { box, slots, piece } = fixture(type, x, z, yaw, .2, .2, height);
    // Shear off above a low bolted plate. Keeping that plate out of the
    // falling assembly lets the shaft settle flat against the pavement.
    piece(round, navy, 0, .1, 0, .46, .14, .46);
    slots.pop();
    piece(round, steel, 0, .45, 0, .25, .65, .25);
    piece(round, brass, 0, .8, 0, .26, .07, .26);
    piece(round, navy, 0, height/2, 0, .19, height, .19);
    signals.bind(box, slots, colliders);
    return { box, piece };
  }

  function lamp(x, z, side, banner) {
    const { piece } = pole('streetlight', x, z, side > 0 ? 0 : Math.PI, 6.02);
    piece(solid, navy, .83, 5.95, 0, 1.83, .17, .21);
    piece(solid, steel, .48, 5.58, 0, 1.15, .11, .13, 0, .6);
    piece(solid, navy, 1.67, 5.91, 0, 1.23, .23, .64);
    piece(bulb, 0xffedaa, 1.67, 5.75, 0, 1.1, .13, .51);
    for (const y of [3.19, 5.48]) piece(solid, steel, -.75, y, 0, 1.55, .08, .1);
    piece(solid, banner, -.79, 4.33, 0, 1.34, 2.24, .076);
    piece(solid, 0xfff4d8, -.79, 4.4, 0, .72, .72, .095, 0, Math.PI / 4);
    piece(solid, brass, -.79, 3.49, 0, 1.36, .08, .09);
  }

  function signal(x, z, yaw, across) {
    const { box, piece } = pole('traffic-light', x, z, yaw, 5.6);
    piece(solid, brass, 0, 4.54, .2, .98, 2.3, .4);
    piece(solid, 0x1a2130, 0, 4.54, .41, .85, 2.14, .16);
    const lenses = [];
    for (const y of [5.21, 4.54, 3.87]) {
      piece(round, navy, 0, y, .53, .62, .15, .62, quarter);
      lenses.push(piece(lens, 0x382f3b, 0, y, .615, .5, .06, .5, quarter));
      piece(solid, navy, 0, y + .288, .67, .66, .068, .41, -.11);
    }
    heads.push({ box, across, lenses });
  }

  function intersection(x, z) {
    // Roads extend 8 and 6.5 units from the center. Each near-side head
    // faces its approaching lane, with room for the zebra crossing.
    for (const s of [-1, 1]) {
      signal(x + 9.24*s, z + 7.55*s, s > 0 ? 0 : Math.PI, false);
      signal(x - 9.24*s, z + 7.55*s, -quarter*s, true);
    }
  }

  const colors = [red, amber, green].map(hex => new THREE.Color(hex));
  const dim = [0x58242b, 0x54412a, 0x19473c].map(hex => new THREE.Color(hex));
  let clock = 0, lastPhase;
  function cycle(dt) {
    clock = (clock + dt) % 24;
    const t = clock % 12;
    const phase = (clock < 12 ? 0 : 3) + (t < 9 ? 2 : t < 11 ? 1 : 0);
    if (phase === lastPhase || !lens.mesh) return;
    lastPhase = phase;
    for (const { box, across, lenses } of heads) {
      if (signals.broken(box)) continue;
      const live = across === (clock >= 12) ? phase % 3 : 0;
      for (let i = 0; i < 3; i++) lens.mesh.setColorAt(lenses[i], live === i ? colors[i] : dim[i]);
    }
    lens.mesh.instanceColor.needsUpdate = true;
  }

  function bench(x, z, yaw = 0) {
    const { box, slots, piece } = fixture('bench', x, z, yaw, 1.81, benchDepth, pavement + 2*benchCenter);
    const cedar = [0xc87738, 0xe49b54, 0xd48645, 0xb96534];
    for (let i = 0; i < 4; i++) {
      piece(solid, cedar[i], 0, .83, i*.257 - .30, 3.62, .14, .216);
      piece(solid, cedar[3-i], 0, 1.08 + i*.2, -.43 - i*.026, 3.62, .185, .12, -.13);
    }
    for (const s of [-1, 1]) {
      const u = s * 1.44;
      for (const t of [-1, 1]) {
        piece(solid, navy, u, .446, t*.44, .15, .73, .14, -t*.14);
        piece(solid, steel, u, .132, t*.46, .25, .104, .24);
      }
      piece(solid, navy, u, .695, 0, .19, .14, 1.13);
      piece(solid, navy, u, 1.17, -.38, .145, 1.08, .115, -.13);
      piece(solid, navy, u, 1.05, .39, .12, .4, .12);
      piece(solid, steel, u, 1.24, .03, .2, .1, .94);
      piece(round, brass, u, 1.68, -.426, .082, .06, .082, quarter);
    }
    piece(solid, steel, 0, .4, 0, 2.9, .115, .14);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const seats = [-.76, .76].map(u => ({ x: x + u*c + .09*s, z: z - u*s + .09*c, yaw, cushion: .9 }));
    const site = { x, z, seats };
    plazas.push(site);
    benches.set(box, { box, site, slots, vx: 0, vz: 0, spin: 0, tilt: 0, yawRate: 0 });
  }

  function hit(box, van, normal) {
    const body = benches.get(box);
    if (!body) {
      if (!signals.hit(box, van, normal)) return false;
      sparks.strike(box);
      play('zap', .82);
      return true;
    }
    const travel = van.heading - (van.slip || 0);
    const dx = van.speed * Math.sin(travel) - body.vx;
    const dz = van.speed * Math.cos(travel) - body.vz;
    const impact = -(dx * normal.x + dz * normal.z);
    if (impact < 2.5) return moving.has(body);
    const site = plazas.indexOf(body.site);
    if (site >= 0) plazas.splice(site, 1);
    const p = van.root?.position ?? box;
    const offCenter = (p.x - box.x) * normal.z - (p.z - box.z) * normal.x;
    body.yawRate += THREE.MathUtils.clamp(offCenter, -1.4, 1.4) * impact * .28;
    body.spin += .18 * impact * (normal.x * Math.sin(box.rotation) + normal.z * Math.cos(box.rotation));
    body.vx -= normal.x * impact * 1.08;
    body.vz -= normal.z * impact * 1.08;
    van.speed -= Math.sign(van.speed) * Math.min(Math.abs(van.speed), .06 * impact);
    if (!moving.has(body)) play('bonk', Math.min(.9, .28 + impact * .022));
    moving.add(body);
    return true;
  }

  function step(dt, bounds) {
    cycle(dt);
    signals.step(dt);
    sparks.step(dt);
    for (const body of moving) {
      const count = Math.max(1, Math.ceil(dt * 120));
      for (let i = 0; i < count; i++) moveBench(body, dt/count, colliders, bounds);
      const { box, slots, tilt } = body;
      part.position.set(box.x, (box.height + pavement) / 2, box.z);
      part.rotation.set(tilt, box.rotation, 0, 'YXZ');
      part.scale.setScalar(1);
      part.updateMatrix();
      origin.makeTranslation(0, -benchCenter - pavement, 0).premultiply(part.matrix);
      for (const { key, index, local } of slots) {
        key.mesh.setMatrixAt(index, matrix.multiplyMatrices(origin, local));
        key.mesh.instanceMatrix.needsUpdate = true;
      }
      if (!body.spin && Math.hypot(body.vx, body.vz, body.yawRate) < .025) moving.delete(body);
    }
  }

  function finish() {
    const color = new THREE.Color();
    for (const key of batches) {
      if (!key.parts.length) continue;
      const mesh = key.mesh = new THREE.InstancedMesh(key.geometry, key.material, key.parts.length);
      mesh.name = key.name;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      key.parts.forEach(({ matrix, tint }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, color.set(tint));
      });
      key.parts.length = 0;
      group.add(mesh);
    }
    cycle(0);
  }

  return { lamp, intersection, bench, finish, hit, step, plazas };
}
