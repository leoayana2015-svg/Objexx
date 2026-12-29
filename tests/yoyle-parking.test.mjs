import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readYoylePlan, SPAWN } from '../src/yoyle-plan.js';
import { parkingBays } from '../src/yoyle-vans.js';
import { vanContact, vanDoorZ } from '../src/supervan.js';
import { nearestPinkVan, parkingPin, plazaWalk, refreshParkingPin } from '../src/yoyle-parking.js';

const data = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
const bays = parkingBays(plan);

test('all parking pins route to the driver door without walking through the van', () => {
  assert.equal(bays.length, 154);
  for (const bay of bays) {
    const { x, z } = parkingPin(bay);
    const path = plan.route(SPAWN.x, SPAWN.z, x, z);
    assert.deepEqual(path.at(-1), [x, z]);
    const [u, v] = path.at(-2);
    const center = { x: (x+u)/2, z: (z+v)/2 };
    assert.ok(!vanContact(center, Math.atan2(x-u, z-v), bay, .55, Math.hypot(x-u,z-v)/2 + .55));
    const s = Math.sin(bay.rotation), c = Math.cos(bay.rotation);
    const dx = x - bay.x, dz = z - bay.z;
    assert.ok(Math.abs(dx*s + dz*c - vanDoorZ(true)) < 1e-6);
    assert.ok(Math.abs(dx*c - dz*s - 3.45) < 1e-6);
  }
});

test('nearest pink van prefers the shorter street route and skips unreachable or submerged vehicles', () => {
  const make = x => ({ x, z: 0, rotation: 0, pink: true });
  const local = make(12);
  const fleet = [make(5), make(4), { ...make(6), pink: false }, { ...make(7), submerged: true }, local, make(900)];
  const checked = [];
  const pin = nearestPinkVan(fleet, { x: 0, z: 0 }, (x, z, u, v) => {
    checked.push(u);
    if (u < 8) return [];
    const detour = u < 9 ? 100 : v;
    return [[x,z], [x,detour], [u,detour], [u,v]];
  });
  assert.equal(pin.bay, local);
  assert.deepEqual(checked, [7.45,8.45,15.45]);
  assert.equal(nearestPinkVan(fleet, SPAWN, () => []), undefined);
});

test('plaza arrivals can walk straight to the adjacent van when the path is clear', () => {
  for (const plaza of plan.plazas) {
    const start = plaza.stop;
    const pin = nearestPinkVan(bays, start, plan.route);
    assert.ok(Math.hypot(pin.x - start.x, pin.z - start.z) < 12);
    // The adjacent bay can be past the edge of the paved square. Avoid
    // suddenly detouring to the road for the last few walking steps.
    for (let step = 0; step <= 10; step++) {
      const x = start.x + (pin.x - start.x) * step / 10;
      const z = start.z + (pin.z - start.z) * step / 10;
      assert.deepEqual(plazaWalk(plan, bays, { x, z }, pin, SPAWN), [[x, z], [pin.x, pin.z]]);
    }
    assert.equal(plazaWalk(plan,bays,{ ...start,driving:true },pin,SPAWN),undefined);
    const obstacle = { x: (start.x+pin.x)/2, z: (start.z+pin.z)/2 };
    assert.equal(plazaWalk(plan,bays,start,pin,obstacle),undefined);
    assert.equal(plazaWalk(plan,bays,plaza.objects[0],pin,SPAWN),undefined);
  }
});

test('a selected vehicle follows movement and rotation, and clears after a swap or sinking', () => {
  const van = { x: 4, z: 12, rotation: .6, pink: false, cabinIndex: 0 };
  const pin = parkingPin(van);
  assert.equal(refreshParkingPin(pin), false);
  van.rotation = -1.25;
  van.z += 30;
  assert.equal(refreshParkingPin(pin), true);
  assert.deepEqual(pin, parkingPin(van));
  van.submerged = true;
  assert.equal(refreshParkingPin(pin), null);
  van.submerged = false;
  van.cabinIndex = 23;
  assert.equal(refreshParkingPin(pin), null);
});
