import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BLOCK, SPAWN, readYoylePlan } from '../src/yoyle-plan.js';
import { parkingBays } from '../src/yoyle-vans.js';
import { vanContact } from '../src/supervan.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const bays = parkingBays(plan);
const key = p => Math.round(p.x / BLOCK) + 300 * Math.round(p.z / BLOCK);

test('all four districts have vans and all five plazas are beside a bay', () => {
  const blocks = new Set([...plan.tiles].filter(([,tile]) => tile.buildings.length).map(([k]) => k));
  const counts = [];
  while (blocks.size) {
    const district = new Set([blocks.values().next().value]);
    for (const k of district) {
      blocks.delete(k);
      for (const d of [-1, 1, -300, 300]) if (blocks.has(k + d)) district.add(k + d);
    }
    counts.push(bays.filter(b => district.has(key(b))).length);
  }
  assert.deepEqual(counts.sort((a,b) => a-b), [9, 19, 49, 77]);
  assert.equal(plan.plazas.length, 5);
  assert.equal(plan.stops.at(-1).name, 'Supervan');
  for (const plaza of plan.plazas) {
    assert.ok(plan.stops.includes(plaza.stop));
    const bay = bays.find(b => key(b) === key(plaza));
    assert.ok(bay && Math.hypot(bay.x - plaza.x, bay.z - plaza.z) < 20);
    const route = plan.route(SPAWN.x, SPAWN.z, plaza.stop.x, plaza.stop.z);
    const [x,z] = route.at(-2);
    const [u,v] = route.at(-1);
    assert.deepEqual([u,v],[plaza.stop.x,plaza.stop.z]);
    const walk = { x: (x+u)/2, z: (z+v)/2, halfX: Math.abs(x-u)/2+.6, halfZ: Math.abs(z-v)/2+.6 };
    for (const item of [...plaza.objects, bay]) {
      assert.ok(!vanContact(item, item.rotation, walk, item.halfX, item.halfZ));
    }
  }
});

test('plaza furniture, van bays and all 60 stand-up positions have clearance', () => {
  for (const plaza of plan.plazas) {
    const tile = plan.tiles.get(key(plaza));
    const bay = bays.find(b => key(b) === key(plaza));
    const objects = [bay, ...plaza.objects];
    for (const item of objects) {
      for (const other of objects) {
        if (item !== other) assert.ok(!vanContact(item, item.rotation, other, item.halfX, item.halfZ));
      }
      for (const b of [...tile.buildings, ...tile.pools]) {
        assert.ok(!vanContact(item, item.rotation, { x:b.x,z:b.z,halfX:b.w/2,halfZ:b.d/2 }, item.halfX, item.halfZ));
      }
    }
    assert.equal(plaza.seats.length, 12);
    for (const {x,z,yaw} of plaza.seats) {
      const step = { x: x + Math.sin(yaw)*1.6, z: z + Math.cos(yaw)*1.6 };
      assert.ok(objects.every(o => !vanContact(step, 0, o, .55, .55)));
    }
  }
});
