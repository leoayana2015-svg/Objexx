import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { FLOOR_Y, WATER_Y, enterPool, poolAt, poolEdge, stepSwimmer } from '../src/pool-physics.js';
import { FORWARD_LIMIT, REVERSE_LIMIT } from '../src/supervan.js';
import { VAN_EXIT_TIME, nearbyParking, startVanSink, vanDriverExit, vanPassengerExit, vanSinkPose } from '../src/van-sink.js';
import { readYoylePlan } from '../src/yoyle-plan.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const pools = plan.parks.filter((park) => park.pool);

test('a distant bridge does not strand the recovered van beyond the relay limit', () => {
  const bank = plan.banks[5];
  const driver = { x: bank.x + bank.w/2 - 7.6, z: bank.z + 3.65 };
  const spot = nearbyParking(plan, driver, () => true);
  assert.ok(spot.x > bank.x + bank.w/2 + 5);
  assert.equal(spot.z, driver.z);
  assert.equal(spot.heading, 0);
  assert.ok(Math.hypot(spot.x - driver.x, spot.z - driver.z) <= 125);
  const other = nearbyParking(plan, driver, p => Math.abs(p.z - spot.z) >= 10);
  assert.ok(other && other.x === spot.x && other.z !== spot.z);
  assert.equal(nearbyParking(plan, driver, () => false), undefined);
});

test('both branches have dry recovery spots when nearby streets are blocked', () => {
  const banksOnly = { roads: [], water: plan.water };
  for (const bank of plan.banks) {
    for (const side of [-1, 0, 1]) {
      const vertical = bank.x === plan.water[0].x;
      const driver = { x: bank.x + (vertical ? side * 96 : 0), z: bank.z + (vertical ? 0 : side * 96) };
      const spot = nearbyParking(banksOnly, driver, () => true);
      assert.ok(spot && Math.hypot(spot.x - driver.x, spot.z - driver.z) <= 125);
      for (const { x, z, w, d } of plan.water) {
        assert.ok(Math.abs(spot.x - x) >= w/2 + 6 || Math.abs(spot.z - z) >= d/2 + 6);
      }
    }
  }
});

test('a clear street within range still takes priority over the bank', () => {
  const driver = { x: -1670, z: -1330 };
  const street = nearbyParking({ roads: plan.roads }, driver, () => true);
  assert.ok(street);
  assert.deepEqual(nearbyParking(plan, driver, () => true), street);
  assert.equal(nearbyParking({ roads: plan.roads }, { x: -1670, z: -1214 }, () => true), undefined);
});

// Enter just inside each of the four sides and four corners.
function* approaches(pool) {
  for (const x of [-1, 0, 1]) {
    for (const z of [-1, 0, 1]) {
      if (!x && !z) continue;
      const position = {
        x: pool.x + x * (pool.w * 0.4 - 0.01),
        z: pool.z + z * (pool.d * 0.4 - 0.01),
      };
      yield startVanSink(pool, position, Math.atan2(-x, -z), FORWARD_LIMIT);
      yield startVanSink(pool, position, Math.atan2(x, z), -REVERSE_LIMIT);
    }
  }
}

test('forward and reverse crashes leave room to swim in all 641 pools', () => {
  assert.equal(pools.length, 641);
  for (const pool of pools) {
    for (const state of approaches(pool)) {
      const pose = vanSinkPose(state, VAN_EXIT_TIME);
      const driver = vanDriverExit(state, pose);
      const sideways = (driver.x - pose.x) * state.dz - (driver.z - pose.z) * state.dx;
      assert.ok(sideways > 2.3 + 0.55, 'driver clears the side of the van');
      assert.equal(poolAt(plan, driver), pool);
      assert.ok(poolEdge(pool, driver).distance > 0.62);
      const swim = enterPool(pool, -4);
      const velocity = { x: 0, z: 0 };
      for (let i = 0; i < 12; i++) {
        assert.equal(stepSwimmer(swim, driver, velocity, {}, WATER_Y, 1 / 60), false);
      }
      assert.ok(swim.wet && driver.y < WATER_Y);
    }
  }
});

test('the entire 9.1 by 4.6 van settles inside the basin even at a corner', () => {
  for (const pool of pools) {
    for (const state of approaches(pool)) {
      const pose = vanSinkPose(state, 5);
      assert.ok(pose.y >= FLOOR_Y && pose.y < FLOOR_Y + 0.1);
      assert.ok(Math.abs(pose.pitch) < 0.001 && Math.abs(pose.roll) < 0.001);
      const halfX = 4.55 * Math.abs(state.dx) + 2.3 * Math.abs(state.dz);
      const halfZ = 4.55 * Math.abs(state.dz) + 2.3 * Math.abs(state.dx);
      assert.ok(Math.abs(pose.x - pool.x) + halfX < pool.w * 0.4);
      assert.ok(Math.abs(pose.z - pool.z) + halfZ < pool.d * 0.4);
    }
  }
});

test('speed carries the van farther as drag slows it and the nose dips', () => {
  const pool = pools.find((p) => p.d > 30);
  const entry = { x: pool.x, z: pool.z - pool.d * 0.4 + 0.01 };
  const fast = startVanSink(pool, entry, 0, FORWARD_LIMIT);
  const slow = startVanSink(pool, entry, 0, 1);
  const start = vanSinkPose(fast, 0);
  assert.deepEqual([start.x, start.y, start.z], [entry.x, 0.08, entry.z]);
  const impact = vanSinkPose(fast, 0.3);
  const later = vanSinkPose(fast, 0.6);
  assert.ok(impact.pitch > 0 && impact.y < WATER_Y);
  assert.ok(impact.z > vanSinkPose(slow, 0.3).z);
  assert.ok(later.z > impact.z && later.z - impact.z < impact.z - start.z);
  assert.ok(Math.abs(vanSinkPose(fast, 8).z - vanSinkPose(fast, 5).z) < 0.001);
});


test('passengers clear the sinking Supervan and land inside all 641 pools, even at diagonals', () => {
  for (const pool of pools) {
    for (const approach of approaches(pool)) {
      for (const offset of [0, .63, -.63]) {
        const heading = Math.atan2(approach.dx, approach.dz) + offset;
        const c = Math.cos(heading), s = Math.sin(heading);
        const exit = vanPassengerExit(pool, { ...approach, heading });
        const dx = exit.x - approach.x, dz = exit.z - approach.z;
        assert.equal(poolAt(plan, exit), pool);
        assert.ok(poolEdge(pool, exit).distance > .62);
        assert.ok(Math.abs(dx*c - dz*s) > 2.85 || Math.abs(dx*s + dz*c) > 5.1);
      }
    }
    const exit = vanPassengerExit(pool, { ...pool, heading: 0 });
    assert.equal(exit.x, pool.x - 3.65);
    assert.equal(exit.z, pool.z);
  }
});
