import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Group } from 'three';
import { vanContact, vanDoorZ, vanHalfLength } from '../src/supervan.js';
import { createVanImpacts } from '../src/van-impact.js';
import { BOUNDS, readYoylePlan } from '../src/yoyle-plan.js';
import { createFleet } from '../src/yoyle-vans.js';

function parked(z = 0, pink = true) {
  return { x: 0, z, rotation: 0, halfX: 2.3, halfZ: vanHalfLength(pink), pink };
}

function bump(solver, bay, speed, offset = 0, pink = false) {
  const van = { root: new Group(), heading: 0, pink, speed, occupied: true,
    collisionHalfWidth: 2.3, collisionHalfLength: vanHalfLength(pink) };
  const p = van.root.position;
  p.set(bay.x + offset, .08, bay.z - Math.sign(speed) * (bay.halfZ + van.collisionHalfLength - .02));
  const hit = vanContact(p, van.heading, bay, van.collisionHalfWidth, van.collisionHalfLength);
  p.x += hit.x * hit.depth;
  p.z += hit.z * hit.depth;
  assert.ok(solver.impact(van, bay, hit));
  return van;
}

function simulate({ bays = [parked()], obstacles = [], speed = 16, offset = 0, pink = false, fps = 60 } = {}) {
  const solver = createVanImpacts(bays, () => {});
  const van = bump(solver, bays[0], speed, offset, pink);
  const city = { nearby: [...obstacles, ...bays], flattenBush(bush) { bush.flat = true; } };
  for (let i = 0; i < 6 * fps; i++) van.heading += solver.step(1 / fps, van, city);
  const stopped = structuredClone(bays);
  solver.step(.1, van, city);
  assert.deepEqual(bays, stopped);
  return { bay: bays[0], van };
}

test('bumper hits transfer momentum, lose speed and settle at different frame rates', () => {
  const { bay, van } = simulate();
  assert.ok(van.speed > 0 && van.speed < 16);
  assert.equal(bay.rotation, 0);
  assert.equal(bay.x, 0);
  assert.ok(bay.z > 6);
  assert.ok(simulate({ speed: 4 }).bay.z < bay.z / 4);
  assert.ok(simulate({ speed: -4 }).bay.z < 0);
  assert.ok(simulate({ bays: [parked(0, false)] }).bay.z < bay.z);
  assert.ok(simulate({ pink: true }).bay.z < bay.z);
  for (const fps of [15, 30, 144]) assert.ok(Math.abs(simulate({ fps }).bay.z - bay.z) < .1);
});

test('opposite corner hits spin in opposite directions and steer the driven van slightly', () => {
  const left = simulate({ offset: -2 }), right = simulate({ offset: 2 });
  assert.ok(left.bay.rotation > .25 && right.bay.rotation < -.25);
  assert.ok(left.bay.x > 1 && right.bay.x < -1);
  assert.ok(Math.abs(left.bay.rotation + right.bay.rotation) < 1e-6);
  assert.ok(Math.abs(left.van.heading) > .01 && Math.abs(left.van.heading) < .25);
  assert.ok(left.van.speed > simulate().van.speed);
});

test('a moving van can nudge another parked van without crossing through it', () => {
  const bays = [parked(), parked(8, false), parked(17)];
  simulate({ bays, speed: 32 });
  assert.ok(bays[0].z > 0 && bays[1].z > 8 && bays[2].z > 17);
  for (const [i, bay] of bays.slice(0, -1).entries()) {
    assert.equal(vanContact(bay, bay.rotation, bays[i + 1], bay.halfX, bay.halfZ), undefined);
  }
});

test('parked vans flatten bushes but stop before buildings, bank edges, pools and world limits', () => {
  const barrier = { x: 0, z: 12, halfX: 20, halfZ: .1 };
  for (const obstacle of [barrier, { ...barrier, height: 0 }, { ...barrier, pool: {} }]) {
    const { bay } = simulate({ obstacles: [obstacle], speed: 42, fps: 15 });
    assert.ok(bay.z > 8 && bay.z + bay.halfZ <= 11.9);
  }
  const bush = { ...barrier, bush: { flat: false } };
  assert.ok(simulate({ obstacles: [bush], speed: 27 }).bay.z > 15);
  assert.equal(bush.bush.flat, true);
  assert.ok(simulate({ obstacles: [bush], speed: 27 }).bay.z > 15);
  const { bay } = simulate({ bays: [parked(BOUNDS.maxZ - 8)], speed: 42 });
  assert.ok(bay.z > BOUNDS.maxZ - 6 && bay.z + bay.halfZ <= BOUNDS.maxZ);
});

test('the parked mesh, collider and door follow a hit and swap without inheriting motion', () => {
  const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
  const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const group = new Group(), fleet = createFleet(group, plan);
  const paint = { parked: new Group(), parkedSupervan: new Group(), setPink() {} };
  const nearby = [], bay = fleet.bays.find(b => b.rotation === 0);
  assert.equal(fleet.bays.length, 154);
  assert.equal(bay.halfZ, vanHalfLength(true));
  fleet.update(bay.x, bay.z, paint, nearby);
  const mesh = group.children.find(m => m.position.x === bay.x && m.position.z === bay.z);
  const originalZ = bay.z;
  const van = bump(fleet, bay, 17, 2);
  van.paint = paint;
  van.occupied = false;
  fleet.step(.2, van, { nearby });
  assert.ok(nearby.includes(bay) && bay.z > originalZ && bay.rotation !== 0);
  assert.equal(mesh.position.x, bay.x);
  assert.equal(mesh.position.z, bay.z);
  assert.equal(mesh.rotation.y, bay.rotation);
  const door = () => {
    const c = Math.cos(bay.rotation), s = Math.sin(bay.rotation);
    return { x: bay.x + 2.72 * c + vanDoorZ(bay.pink) * s,
      z: bay.z - 2.72 * s + vanDoorZ(bay.pink) * c };
  };
  assert.equal(fleet.atDoor(door(), .05), bay);
  const rear = () => ({ x: bay.x - (bay.halfZ + 1) * Math.sin(bay.rotation),
    z: bay.z - (bay.halfZ + 1) * Math.cos(bay.rotation) });
  assert.equal(fleet.atRear(rear()), bay);
  assert.equal(fleet.atRear(door()), undefined);
  const cabinIndex = bay.cabinIndex;
  assert.equal(fleet.board(bay), mesh);
  const boardedAt = bay.z;
  fleet.step(.2, van, { nearby });
  assert.equal(bay.z, boardedAt);
  const oldZ = van.root.position.z;
  fleet.swap(bay, van);
  nearby.length = 0;
  fleet.update(bay.x, bay.z, paint, nearby);
  fleet.step(.2, van, { nearby });
  assert.equal(mesh.parent, null);
  assert.equal(bay.z, oldZ);
  assert.equal(bay.cabinIndex, 0);
  assert.equal(van.cabinIndex, cabinIndex);
  assert.equal(fleet.atRear(rear()), bay);
  assert.equal(bay.halfZ, vanHalfLength(false));
  assert.equal(fleet.atDoor(door(), .05), bay);
  assert.equal(van.pink, true);
  assert.equal(van.root.position.z, mesh.position.z);
  assert.equal(van.heading, mesh.rotation.y);
});

test('a local collision cannot displace the overturned shared Supervan', () => {
  const wreck = { ...parked(8, false), rollover: { side: 1, settled: true, overturned: true } };
  const solver = createVanImpacts([wreck], () => {});
  assert.equal(solver.impact({}, wreck, {}), false);
  const copy = structuredClone(wreck);
  const { bay } = simulate({ bays: [parked(), wreck], speed: 30, pink: true });
  assert.ok(bay.z > 0 && bay.z + bay.halfZ <= wreck.z - wreck.halfZ);
  assert.deepEqual(wreck, copy);
});
