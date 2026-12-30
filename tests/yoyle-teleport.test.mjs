import test from 'node:test';
import assert from 'node:assert/strict';
import { oilBasin } from '../src/fountain-basin.js';
import { teleportLanding } from '../src/yoyle-teleport.js';

const plan = { bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 } };
const origin = { x: 0, z: 0 };
const box = { ...origin, halfX: 3, halfZ: 1, rotation: Math.PI / 4 };

test('a custom pin keeps its exact coordinates even over swimmable water or a flat bush', () => {
  const pin = { x: .18, z: .23, shore: { x: 7, z: 3 } };
  for (const kind of [{ river: true }, { pool: true }, { bush: { flat: true } }]) {
    assert.deepEqual(teleportLanding(pin, plan, [{ ...box, ...kind }]), { x: .18, z: .23 });
  }
});

test('land beside rotated obstacles, including the active van outside the district list', () => {
  for (const p of [teleportLanding(origin, plan, [box]), teleportLanding(origin, plan, [], box)]) {
    assert.ok(Math.abs((p.x + p.z) / Math.SQRT2) >= box.halfZ + .6);
    assert.ok(Math.hypot(p.x, p.z) <= 2);
  }
  const p = teleportLanding(origin, plan, [{ ...box, tree: true }], null, true);
  assert.ok(Math.abs((p.x + p.z) / Math.SQRT2) >= box.halfZ + 1.34);
});

test('avoid the oil fountain pedestal and rim, and keep open oil pins', () => {
  const fountain = oilBasin(0, 0);
  const near = { ...plan, fountain };
  const core = teleportLanding(origin, near, []);
  assert.ok(Math.hypot(core.x, core.z) >= fountain.core + .7);
  const rim = teleportLanding({ x: fountain.radius + .2, z: 0 }, near, []);
  const distance = Math.hypot(rim.x, rim.z);
  assert.ok(distance <= fountain.radius - .7 || distance >= fountain.radius + fountain.rim + .6);
  assert.deepEqual(teleportLanding({ x: 4, z: 1 }, near, []), { x: 4, z: 1 });
});

test('stay inside the map and decline blocked or invalid landings', () => {
  const edge = teleportLanding({ x: -100, z: 100 }, plan, []);
  assert.ok(edge.x >= -99.4 && edge.z <= 99.4);
  assert.equal(teleportLanding(origin, plan, [{ ...box, halfX: 22, halfZ: 22 }]), undefined);
  assert.equal(teleportLanding({ x: NaN, z: 0 }, plan, []), undefined);
});
