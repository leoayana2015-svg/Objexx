import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readYoylePlan } from '../src/yoyle-plan.js';
import {
  FLOOR_Y,
  WATER_Y,
  createWaveField,
  enterPool,
  ladderPoint,
  poolAt,
  poolEdge,
  stepSwimmer,
} from '../src/pool-physics.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const pools = plan.parks.filter((park) => park.pool);
const idle = { dive: false, rise: false, climb: false };

test('all 641 basins admit swimmers only inside the four tiled edges', () => {
  assert.equal(pools.length, 641);
  for (const pool of pools) {
    assert.equal(poolAt(plan, pool), pool);
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const rim = { x: pool.x + x * pool.w * 0.4, z: pool.z + z * pool.d * 0.4 };
      const inside = { x: rim.x - x * 0.01, z: rim.z - z * 0.01 };
      const deck = { x: rim.x + x * 0.01, z: rim.z + z * 0.01 };
      assert.equal(poolAt(plan, inside), pool);
      assert.equal(poolAt(plan, rim), undefined, 'standing on a rim should stay dry');
      assert.equal(poolAt(plan, deck), undefined);
      const edge = poolEdge(pool, inside);
      assert.deepEqual([edge.x, edge.z], [x, z]);
      assert.ok(Math.abs(edge.distance - 0.01) < 1e-8);
    }
  }
  for (const park of plan.parks) if (!park.pool) assert.equal(poolAt(plan, park), undefined);
});

function swimmer(pool, position = pool, fallSpeed = 0) {
  const state = enterPool(pool, fallSpeed);
  const pos = { x: position.x, y: 0, z: position.z };
  const velocity = { x: 0, z: 0 };
  function step(input = idle, dt = 1 / 60, surface = WATER_Y) {
    return stepSwimmer(state, pos, velocity, input, surface, dt);
  }
  return { state, pos, velocity, step };
}

test('every ladder faces into its basin and a single climb press returns to its own deck', () => {
  for (const pool of pools) {
    const { x, z, inwardX, inwardZ } = ladderPoint(pool);
    assert.deepEqual([inwardX, inwardZ], pool.d > pool.w ? [0, -1] : [-1, 0]);
    assert.ok(Math.abs((x - pool.x) / pool.w - (inwardX ? 0.4 : 0.29)) < 1e-8);
    assert.ok(Math.abs((z - pool.z) / pool.d - (inwardZ ? 0.4 : 0.29)) < 1e-8);
    const entry = { x: x + inwardX, z: z + inwardZ };
    assert.equal(poolAt(plan, entry), pool);
    assert.ok(Math.abs(poolEdge(pool, entry).distance - 1) < 1e-8);
    const { pos, state, step, velocity } = swimmer(pool, entry);
    for (let i = 0; i < 60; i++) assert.equal(step(), false);
    assert.equal(state.wet, true);
    assert.equal(step({ ...idle, climb: true }), false);
    assert.ok(state.climb);
    let exited = false;
    for (let i = 0; i < 60 && !exited; i++) exited = step();
    assert.ok(exited);
    assert.ok(Math.abs(pos.y) < 1e-8);
    assert.equal(poolAt(plan, pos), undefined);
    assert.ok(Math.abs(pos.x - pool.x) < pool.w / 2 && Math.abs(pos.z - pool.z) < pool.d / 2);
    assert.deepEqual(velocity, { x: 0, z: 0 });
  }
});

test('entry waits for water contact, dives stop above the floor and rising follows the surface', () => {
  for (const fps of [30, 60, 144]) {
    const { state, pos, step } = swimmer(pools[0], pools[0], -18);
    const dt = 1 / fps;
    const surface = WATER_Y - 0.16;
    step(idle, dt, surface);
    assert.equal(state.wet, false);
    assert.ok(pos.y < 0 && pos.y > surface);
    function hold(input) {
      for (let i = 0; i < fps * 2; i++) {
        assert.equal(step(input, dt, surface), false);
        assert.ok(pos.y > FLOOR_Y && pos.y <= 0);
      }
    }
    hold(idle);
    assert.equal(state.wet, true);
    assert.ok(Math.abs(pos.y - (surface - 1.27)) < 0.15);
    hold({ ...idle, dive: true });
    assert.equal(state.diving, true);
    assert.ok(pos.y < FLOOR_Y + 0.6);
    hold({ dive: true, rise: true, climb: true });
    assert.equal(state.diving, false);
    assert.ok(Math.abs(pos.y - (surface - 0.82)) < 0.15);
    assert.equal(state.climb, null, 'cannot climb in the middle of the water');
    hold({ ...idle, dive: true });
    hold(idle);
    assert.ok(Math.abs(pos.y - (surface - 1.27)) < 0.15, 'releasing dive should resurface');
  }
});

test('diving blocks climbing and the wall keeps a swimmer inside', () => {
  const pool = pools[0];
  const { step, state, pos, velocity } = swimmer(pool);
  for (let i = 0; i < 120; i++) step({ ...idle, dive: true });
  for (let i = 0; i < 60; i++) {
    pos.z = pool.z - pool.d / 2;
    velocity.z = -4;
    step({ ...idle, dive: true, climb: true });
    assert.equal(poolAt(plan, pos), pool);
    assert.equal(state.climb, null);
  }
  step({ ...idle, climb: true });
  assert.equal(state.climb, null, 'too deep to grab the edge');
});

test('sustained swimming into a wall climbs out at normal and high frame rates', () => {
  const pool = pools[0];
  for (const fps of [30, 60, 144]) {
    const { step, pos, velocity, state } = swimmer(pool, { x: pool.x - pool.w * 0.4 + 1, z: pool.z });
    const dt = 1 / fps;
    for (let i = 0; i < fps; i++) step(idle, dt);
    let exited = false;
    for (let i = 0; i < 2 * fps && !exited; i++) {
      // Same acceleration and normal swim speed as the movement controller.
      velocity.x += (-4.8 * 0.91 - velocity.x) * (1 - Math.exp(-5.3 * dt));
      pos.x += velocity.x * dt;
      exited = step(idle, dt);
      if (i < fps * 0.15) assert.equal(state.climb, null);
    }
    assert.ok(exited, 'swimmer stuck against a wall at ' + fps + ' FPS');
    assert.ok(pos.x < pool.x - pool.w * 0.4);
  }
});

test('a splash depresses the centre, travels outwards and damps away', () => {
  const pool = pools[0];
  const { x, z } = pool;
  const field = createWaveField(pool);
  field.disturb(x, z, 2.45, 9);
  field.advance(1 / 60);
  assert.ok(field.sample(x, z) < 0);
  assert.ok(field.sample(x + 1.7, z) > 0);
  assert.equal(field.sample(x + 4, z), 0);
  let peak = 0;
  for (let i = 1; i < 60; i++) {
    field.advance(1 / 60);
    peak = Math.max(peak, Math.abs(field.sample(x + 4, z)));
  }
  assert.ok(peak > 0.02);
  for (let i = 0; i < 300; i++) field.advance(1 / 60);
  assert.ok(field.height.every((h) => Math.abs(h) < 0.01));
});

test('a stroke at a corner stays on the water grid and sampling beyond it is safe', () => {
  const pool = pools[0];
  const x = pool.x + pool.w * 0.4,
    z = pool.z + pool.d * 0.4;
  const field = createWaveField(pool);
  field.disturb(x, z, 1.55, 5);
  field.advance(1 / 60);
  assert.ok(field.sample(x, z) < 0);
  assert.ok(Math.abs(field.sample(x + 1, z + 1) - field.sample(x, z)) < 1e-8);
  assert.equal(field.sample(pool.x, pool.z), 0);
  assert.equal(field.height.length, (field.cols + 1) * (field.rows + 1));
});

test('the same one-second wave simulation gives identical heights at different frame rates', () => {
  const pool = pools[0];
  function simulate(fps) {
    const field = createWaveField(pool);
    field.disturb(pool.x + 0.5, pool.z - 1, 2.45, 9);
    for (let i = 0; i < fps; i++) field.advance(1 / fps);
    return field.height;
  }
  const baseline = simulate(60);
  for (const fps of [30, 120, 144]) {
    const actual = simulate(fps);
    assert.ok(
      actual.every((h, i) => h === baseline[i]),
      'wave field diverged at ' + fps + ' FPS',
    );
  }
});
