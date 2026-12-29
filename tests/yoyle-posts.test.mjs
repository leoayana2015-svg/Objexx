import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { vanContact } from '../src/supervan.js';
import { streetPosts } from '../src/yoyle-city.js';
import { BLOCK, LIFT_ENTRY, PARKING, ROAD_WIDTH, SPAWN, readYoylePlan } from '../src/yoyle-plan.js';
import { parkingPin } from '../src/yoyle-parking.js';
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

test('all posts leave both lanes, crossings, doors, flag gaps and van bays clear', () => {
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

test('every extra signal, lamp and telephone pole sits beside a real road on its own block', () => {
  const groups = [6, 7, 8].map(t => posts.filter(p => p.type === t));
  assert.deepEqual(groups.map(group => group.length), [14532, 22792, 36714]);
  // Check that each type uses the uncapped sketch, including sites beyond
  // the first ten props, before filling the shortfall along the sidewalk.
  const source = [new Set(), new Set(), new Set()];
  const unit = BLOCK / 65535;
  const site = (x, z) => Math.round(x * 1000) + '/' + Math.round(z * 1000);
  for (let at = 8; at < bytes.length; at += 30) {
    const kind = bytes[at + 2] - 6;
    if (!source[kind]) continue;
    const x = (bytes[at] - bytes[4] - .575) * BLOCK + (bytes.readUInt16BE(at + 4) + bytes.readUInt16BE(at + 8)/2) * unit;
    const z = (bytes[at + 1] - bytes[5] - .575) * BLOCK + (bytes.readUInt16BE(at + 6) + bytes.readUInt16BE(at + 10)/2) * unit;
    source[kind].add(site(x, z));
  }
  const roads = new Set(plan.roads.map(r => (r.x1 + r.x2) / 2 + '/' + (r.z1 + r.z2) / 2));
  for (const [i, group] of groups.entries()) {
    const originals = group.filter(p => !p.added);
    assert.ok(originals.length > .8 * source[i].size);
    for (const p of originals) assert.ok(source[i].has(site(p.x, p.z)));
  }
  for (const [key, tile] of plan.tiles) {
    assert.equal(tile.props.length, 10);
    for (const p of tile.posts) {
      assert.equal(keyOf(p), key);
      const inside = b => Math.abs(p.x - b.x) < b.w/2 + p.halfX && Math.abs(p.z - b.z) < b.d/2 + p.halfZ;
      assert.ok(!plan.water.some(inside) && !tile.buildings.some(inside) && !tile.pools.some(inside));
      if (!p.added) continue;
      const x = Math.round(p.x / BLOCK)*BLOCK, z = Math.round(p.z / BLOCK)*BLOCK;
      const vertical = Math.abs(p.x - x) > Math.abs(p.z - z);
      const mx = vertical ? x + Math.sign(p.x - x)*BLOCK/2 : x;
      const mz = vertical ? z : z + Math.sign(p.z - z)*BLOCK/2;
      assert.ok(roads.has(mx + '/' + mz));
      const setback = vertical ? Math.abs(p.x - mx) : Math.abs(p.z - mz);
      assert.ok(setback + p.halfX < ROAD_WIDTH / 2);
      for (const q of tile.posts) if (p !== q) {
        assert.ok(Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)) > 5.99);
      }
    }
  }
});

test('the last walk from the curb to every parked van clears the poles, even for Liy', () => {
  const bays = parkingBays(plan);
  assert.equal(bays.length, 154);
  for (const bay of bays) {
    const pin = parkingPin(bay);
    const [x, z] = plan.route(SPAWN.x, SPAWN.z, pin.x, pin.z).at(-2);
    const middle = { x: (pin.x + x) / 2, z: (pin.z + z) / 2 };
    const angle = Math.atan2(pin.x - x, pin.z - z);
    const reach = Math.hypot(pin.x - x, pin.z - z) / 2 + .55;
    for (const post of plan.tiles.get(keyOf(pin)).posts) {
      assert.ok(!vanContact(middle, angle, post, 1.1, reach));
    }
  }
});
