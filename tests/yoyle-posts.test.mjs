import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { vanContact } from '../src/supervan.js';
import { streetPosts } from '../src/yoyle-city.js';
import { BLOCK, LIFT_ENTRY, PARKING, readYoylePlan } from '../src/yoyle-plan.js';
import { parkingBays } from '../src/yoyle-vans.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const posts = [...plan.tiles].flatMap(([key, tile]) => streetPosts(key, tile, plan.hotel));
const keyOf = ({ x, z }) => Math.round(x / BLOCK) + 300 * Math.round(z / BLOCK);

test('only visible street posts get a collision box, as narrow as the shaft', () => {
  const { hotel } = plan;
  const tile = {
    props: [
      { x: 0, z: 0, type: 6 }, { x: 5, z: 0, type: 7 }, { x: 10, z: 0, type: 8 },
      { x: 5.1, z: 0, type: 7 }, // duplicate
      { ...hotel.entry, type: 8 }, // hidden behind the hotel sign
      { x: 14, z: 0, type: 6 }, { x: 19, z: 0, type: 7 }, { x: 24, z: 0, type: 8 },
      { x: 30, z: 0, type: 4, height: 8, roof: 3 }, { x: 30.2, z: 0, type: 6 },
      { x: 35, z: 0, type: 4, roof: 11 }, { x: 36, z: 0, type: 8 },
      { x: 40, z: 0, type: 5 },
    ],
    flags: [{ x: 15, z: 0, halfX: .21, halfZ: .21 }],
    buildings: [{ x: 19, z: 0, w: 2, d: 2 }],
    pools: [{ x: 24, z: 0, w: 2, d: 2 }],
  };
  assert.deepEqual(streetPosts(0, tile, hotel), []);
  const visible = streetPosts(1, tile, hotel);
  assert.deepEqual(visible.map(p => [p.type, p.x, p.halfX, p.halfZ, p.height]), [
    [6, 0, .085, .085, 4.9], [7, 5, .06, .06, 4.9], [8, 10, .105, .105, 8.4],
  ]);
  for (const post of visible) {
    const x = post.x + 2.3 + post.halfX;
    assert.ok(vanContact({ x: x - .001, z: post.z }, 0, post));
    assert.ok(!vanContact({ x: x + .001, z: post.z }, 0, post));
  }
});

test('sketch posts leave both lanes, crossings, doors, flag gaps and van bays clear', () => {
  assert.ok(posts.length > 12000);
  const bays = parkingBays(plan);
  const { bakery, hotel } = plan;
  const entrances = [LIFT_ENTRY, hotel.entry, ...plan.stops];
  const curbDistance = x => BLOCK / 2 - Math.abs(x - BLOCK * Math.round(x / BLOCK));
  for (const p of posts) {
    assert.ok(Math.min(curbDistance(p.x), curbDistance(p.z)) >= 6.3 + p.halfX);
    assert.ok(entrances.every(t => Math.hypot(p.x - t.x, p.z - t.z) > 3));
    for (const shop of [bakery, hotel]) {
      assert.ok(Math.abs(p.x - shop.x) >= shop.w / 2 + 3 || Math.abs(p.z - shop.z) >= shop.d / 2 + 3);
    }
    assert.ok(!vanContact(PARKING, 0, p, 3.6, 5.5));
    assert.ok(!bays.some(b => vanContact(b, b.rotation, p, 3.6, 5.5)));
    const tile = plan.tiles.get(keyOf(p));
    assert.ok(tile.flags.every(f => !vanContact(f, 0, p, f.halfX + 1.1, f.halfZ + 1.1)));
    if (!tile.plaza) continue;
    for (const object of tile.plaza.objects) {
      assert.ok(!vanContact(object, object.rotation, p, object.halfX + .55, object.halfZ + .55));
    }
    // Include the step forward to stand up from each seat.
    for (const seat of tile.plaza.seats) assert.ok(!vanContact(seat, seat.yaw, p, .55, 2.2));
  }
});
