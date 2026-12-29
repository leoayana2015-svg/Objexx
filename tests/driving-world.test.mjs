import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { vanDoorZ, vanHalfLength, vanWheelBase, vanRearAxle, FORWARD_LIMIT, REVERSE_LIMIT, stepSteering, vanContact, vanSteeringLimit } from '../src/supervan.js';
import { nearbyParking, startVanSink, vanSinkPose } from '../src/van-sink.js';
import { BLOCK, BOUNDS, ROAD_WIDTH, readYoylePlan } from '../src/yoyle-plan.js';
import { atRearHatch, cabinEntrance, cabinSize } from '../src/van-doors.js';
import { parkingBays } from '../src/yoyle-vans.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const bays = parkingBays(plan);
const pools = plan.parks.filter(p => p.pool);
const wheelBase = 5.695318;

test('steering builds over several frames, responds to stick pressure and returns to center', () => {
  for (const fps of [30, 60, 144]) {
    for (const speed of [-REVERSE_LIMIT, 0, 18, FORWARD_LIMIT]) {
      const step = (angle, input) => stepSteering(angle, input, speed, wheelBase, 1 / fps);
      const lock = vanSteeringLimit(speed, wheelBase);
      let angle = step(0, -1);
      assert.ok(angle > 0 && angle < lock);
      assert.equal(angle, -step(0, 1));
      let halfStick = step(0, -.5);
      for (let i = 1; i < fps; i++) {
        const next = step(angle, -1);
        halfStick = step(halfStick, -.5);
        assert.ok(next >= angle && next <= lock);
        angle = next;
      }
      assert.ok(angle > lock * .99);
      assert.ok(halfStick > 0 && halfStick < angle / 2);
      assert.ok(speed ** 2 * Math.tan(angle) / wheelBase <= 43.01);
      for (let i = 0; i < fps / 2; i++) {
        const next = step(angle, 0);
        assert.ok(next >= 0 && next < angle);
        angle = next;
      }
      assert.ok(angle < .002);
    }
  }
});

test('empty corners of a turning van do not stop it, but a grazing impact pushes it clear', () => {
  const center = { x: 0, z: 0 };
  const heading = Math.PI / 4;
  // Both boxes overlap the broad axis-aligned extents. Only one touches the van.
  const corner = { x: 4, z: -4, halfX: .5, halfZ: .5 };
  assert.equal(vanContact(center, heading, corner), undefined);
  const edge = (2.3 - .02) / Math.SQRT2 + .5;
  const grazing = { ...corner, x: edge, z: -edge };
  const hit = vanContact(center, heading, grazing);
  assert.ok(Math.abs(hit.depth - .02) < 1e-7);
  assert.ok(hit.x < 0 && hit.z > 0);
  assert.equal(vanContact({ x: hit.x * hit.depth, z: hit.z * hit.depth }, heading, grazing), undefined);

  // The parked vehicle can also be rotated, even when ours points straight ahead.
  const parked = { ...center, halfX: 2.3, halfZ: 4.55, rotation: heading };
  const tangent = 2.3 * Math.SQRT2 + 2.3 + 4.55;
  assert.equal(vanContact({ x: tangent / 2, z: -tangent / 2 }, 0, parked), undefined);
  assert.ok(vanContact({ x: tangent / 2 - .03, z: -tangent / 2 }, 0, parked));
});

test('parking clearance checks include the extra space around the body', () => {
  const position = { x: 0, z: 0 };
  const prop = { x: 0, z: 6.4, halfX: 1, halfZ: 1 };
  assert.equal(vanContact(position, 0, prop), undefined);
  assert.ok(vanContact(position, 0, prop, 3.6, 5.5));
});

test('parked vans fit on grass, clear travel lanes, and leave both entrances accessible', () => {
  assert.ok(bays.length > 100);
  const grass = plan.parks.filter(p => p.pool === false);
  for (const van of bays) {
    const c = Math.cos(van.rotation), s = Math.sin(van.rotation);
    const hx = Math.abs(c) * van.halfX + Math.abs(s) * van.halfZ;
    const hz = Math.abs(s) * van.halfX + Math.abs(c) * van.halfZ;
    assert.ok(grass.some(p => Math.abs(van.x - p.x) + hx <= p.w / 2 && Math.abs(van.z - p.z) + hz <= p.d / 2));
    for (const { x1, x2, z1, z2 } of plan.roads) {
      const dx = Math.abs(van.x - (x1 + x2) / 2) - Math.abs(x1 - x2) / 2 - hx;
      const dz = Math.abs(van.z - (z1 + z2) / 2) - Math.abs(z1 - z2) / 2 - hz;
      assert.ok(Math.max(dx, dz) >= ROAD_WIDTH / 2, 'The entire road, including intersections, must stay clear');
    }
    const tile = plan.tiles.get(Math.round(van.x / BLOCK) + 300 * Math.round(van.z / BLOCK));
    const doorX = van.x + 3.45 * c + (vanDoorZ(van.pink) - .05) * s;
    const doorZ = van.z - 3.45 * s + (vanDoorZ(van.pink) - .05) * c;
    for (const { x, z, w, d } of [...tile.buildings, ...tile.pools]) {
      assert.ok(Math.abs(doorX - x) >= w / 2 + .55 || Math.abs(doorZ - z) >= d / 2 + .55);
    }
    for (const { x, z } of tile.props) {
      assert.equal(vanContact(van, van.rotation, { x, z, halfX: 1, halfZ: 1 }, 3.6, 5.5), undefined);
    }
    const rearX = van.x - (van.halfZ + .86) * s;
    const rearZ = van.z - (van.halfZ + .86) * c;
    for (const obstacle of [...tile.buildings, ...tile.pools, ...tile.flags, ...tile.props, ...(tile.plaza?.objects ?? [])]) {
      const halfX = obstacle.w / 2 || obstacle.halfX || .3;
      const halfZ = obstacle.d / 2 || obstacle.halfZ || .3;
      assert.ok(Math.abs(rearX - obstacle.x) >= halfX + .55 || Math.abs(rearZ - obstacle.z) >= halfZ + .55,
        'Allow boarding from behind every van');
    }
    assert.ok(!bays.some(other => van !== other && vanContact(van, van.rotation, other)));
  }
});

test('backing into a pool lowers the rear first and settles wheels down', () => {
  const pool = pools[0];
  const entry = { x: pool.x, z: pool.z - pool.d * .4 + .01 };
  const nose = startVanSink(pool, entry, 0, REVERSE_LIMIT);
  const tail = startVanSink(pool, entry, Math.PI, -REVERSE_LIMIT);
  for (const time of [.25, .8, 1.2, 2.4]) {
    const forward = vanSinkPose(nose, time), reverse = vanSinkPose(tail, time);
    assert.ok(reverse.pitch < 0 && forward.pitch === -reverse.pitch);
    assert.ok(reverse.z > entry.z && Math.abs(reverse.z - forward.z) < 1e-6);
  }
  assert.ok(Math.abs(vanSinkPose(tail, 5).pitch) < .001);
});

test('recovery skips a blocked lane and respects a fully obstructed street', () => {
  const oneRoad = { roads: [{ x1: 0, x2: 0, z1: 0, z2: BLOCK }] };
  const origin = { x: -20, z: -1 };
  const free = nearbyParking(oneRoad, origin, () => true);
  const other = nearbyParking(oneRoad, origin, p => p.x > 0);
  assert.ok(free.x < 0 && other.x > 0);
  assert.ok(free.z >= 12 && other.z >= 12);
  assert.equal(nearbyParking(oneRoad, origin, () => false), undefined);
});

test('when the driver has reached the road, recover a few steps along that same road', () => {
  const driver = { x: -52, z: -200 };
  const spot = nearbyParking(plan, driver, () => true);
  const distance = Math.hypot(spot.x - driver.x, spot.z - driver.z);
  assert.ok(distance >= 6 && distance < 10);
  assert.ok(Math.abs(spot.x - driver.x) < ROAD_WIDTH / 2);
});

test('all 641 pools have a nearby recovery lane outside intersections and clear of the scenery', () => {
  assert.equal(pools.length, 641);
  const landmarks = [...plan.banks, ...plan.buildings.slice(plan.buildingCount)];
  for (const pool of pools) {
    const van = nearbyParking(plan, pool, () => true);
    const distance = Math.hypot(van.x - pool.x, van.z - pool.z);
    assert.ok(distance >= 6 && distance < BLOCK / 2);
    assert.ok(van.x >= BOUNDS.minX + 5 && van.x <= BOUNDS.maxX - 5);
    assert.ok(van.z >= BOUNDS.minZ + 5 && van.z <= BOUNDS.maxZ - 5);
    assert.ok(plan.roads.some(({ x1, x2, z1, z2 }) => {
      const vertical = x1 === x2;
      const lateral = vertical ? Math.abs(van.x - x1) : Math.abs(van.z - z1);
      const along = vertical ? van.z - z1 : van.x - x1;
      return Math.abs(lateral - 3.1) < .001 && along >= 12 && along <= BLOCK - 12 &&
        vertical === (Math.abs(Math.cos(van.heading)) > .99);
    }));
    assert.ok(!bays.some(bay => vanContact(van, van.heading, bay, 2.65, 4.95)));
    const obstacles = [...landmarks];
    const key = Math.round(van.x / BLOCK) + 300 * Math.round(van.z / BLOCK);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const tile = plan.tiles.get(key + i + j * 300);
      if (tile) obstacles.push(...tile.buildings, ...tile.pools);
    }
    for (const { x, z, w, d } of obstacles) {
      const box = { x, z, halfX: w / 2, halfZ: d / 2 };
      assert.equal(vanContact(van, van.heading, box, 2.65, 4.95), undefined);
    }
  }
});

test('shortening the pink van preserves the overhangs, wheels and door clearance', () => {
  assert.ok(vanHalfLength(true) / vanHalfLength(false) < .7);
  assert.ok(vanWheelBase(true) > 2.8);
  const rear = pink => vanHalfLength(pink) + vanRearAxle(pink);
  const front = pink => vanHalfLength(pink) - vanRearAxle(pink) - vanWheelBase(pink);
  for (const clearance of [rear, front]) {
    assert.ok(Math.abs(clearance(true) - clearance(false)) < .00001);
  }
  for (const bay of bays) assert.equal(bay.halfZ, vanHalfLength(true));
});

test('both van sizes have a rear entrance distinct from driving and a return to the entry point', () => {
  assert.ok(cabinSize(true).d < cabinSize(false).d);
  assert.equal(new Set(bays.map(b => b.cabinIndex)).size, bays.length);
  for (const pink of [true, false]) {
    for (const heading of [0, .7, -Math.PI / 2, Math.PI, 4.6]) {
      const root = { position: { x: 5, z: -18 } };
      const c = Math.cos(heading), s = Math.sin(heading);
      const local = (x, z) => ({ x: 5 + x * c + z * s, z: -18 - x * s + z * c });
      const rear = local(.7, -vanHalfLength(pink) - .6);
      for (const van of [{ pink, heading, root }, { pink, rotation: heading, ...root.position }]) {
        assert.ok(atRearHatch(rear, van));
        assert.ok(!atRearHatch(local(2.72, vanDoorZ(pink)), van));
        assert.ok(!atRearHatch(local(0, vanHalfLength(pink) + .6), van));
        assert.ok(!atRearHatch(local(0, -vanHalfLength(pink) - 3), van));
        const door = cabinEntrance(van, rear);
        assert.deepEqual(door.hatch.target, rear);
        assert.equal(door.hatch.yaw, heading);
        assert.ok(door.target.z < cabinSize(pink).d - 2);
      }
    }
  }
});
