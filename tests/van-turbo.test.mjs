import assert from 'node:assert/strict';
import test from 'node:test';
import { FORWARD_LIMIT, stepVanSpeed } from '../src/supervan.js';
import { TURBO_LIMIT, createTurbo, restTurbo, stepTurbo } from '../src/van-turbo.js';

function drive(turbo, van, seconds, { held = true, throttle = 1, steering = 0, fps = 60 } = {}) {
  for (let i = 0; i < Math.round(seconds * fps); i++) {
    van.speed = stepTurbo(turbo, van, throttle, steering, held, 1 / fps);
    assert.ok(van.speed <= TURBO_LIMIT);
    assert.ok(turbo.charge >= 0 && turbo.charge <= 1);
  }
  return van.speed;
}

test('a full charge adds continuous thrust for three seconds, then coasts back to cruising speed', () => {
  for (const fps of [15, 30, 60, 120, 144]) {
    const turbo = createTurbo(), van = { speed: 0 };
    drive(turbo, van, 1, { fps });
    assert.ok(turbo.active && Math.abs(turbo.charge - 2/3) < 1e-8);
    assert.ok(Math.abs(van.speed - 29) < 1);
    drive(turbo, van, 1, { fps });
    assert.ok(Math.abs(van.speed - 48) < 1);
    drive(turbo, van, 1, { fps });
    assert.ok(van.speed > 59);
    assert.equal(turbo.charge, 0);
    assert.ok(!turbo.active && turbo.depleted);
    drive(turbo, van, 1, { fps, held: false });
    assert.ok(Math.abs(van.speed - 51) < .3);
    assert.ok(turbo.charge < 1e-8);
    drive(turbo, van, 2, { fps, held: false });
    assert.equal(van.speed, FORWARD_LIMIT);
    assert.ok(!turbo.depleted && Math.abs(turbo.charge - .25) < 1e-8);
    drive(turbo, van, 6, { fps, held: false });
    assert.equal(turbo.charge, 1);
  }
});

test('empty boost must recharge and be released before it can fire again', () => {
  const turbo = createTurbo(), van = { speed: FORWARD_LIMIT };
  drive(turbo, van, 7);
  assert.ok(!turbo.active && Math.abs(turbo.charge - .375) < 1e-8);
  assert.equal(van.speed, FORWARD_LIMIT);
  drive(turbo, van, .1, { held: false });
  drive(turbo, van, .5);
  assert.ok(turbo.active && van.speed > FORWARD_LIMIT);
  drive(turbo, van, 1);
  restTurbo(turbo, 0); // Exit and immediately re-enter.
  assert.ok(turbo.depleted && !turbo.active);
  drive(turbo, van, 1);
  assert.ok(turbo.depleted && !turbo.active);
  restTurbo(turbo, 2);
  assert.ok(!turbo.depleted);
  drive(turbo, van, .1);
  assert.ok(turbo.active);
});

test('seat changes retain partial charge and parking restores only the elapsed time', () => {
  const turbo = createTurbo();
  drive(turbo, { speed: 24 }, 1.5);
  restTurbo(turbo, 0);
  assert.ok(!turbo.active && Math.abs(turbo.charge - .5) < 1e-8);
  restTurbo(turbo, 3);
  assert.ok(Math.abs(turbo.charge - .75) < 1e-8);
  drive(turbo, { speed: 0 }, .75);
  assert.ok(turbo.active && Math.abs(turbo.charge - .5) < 1e-8);
});

test('ordinary controls and pink vans retain the standard driving model', () => {
  for (const patch of [{ held: false }, { throttle: .5 }, { throttle: -1 }, { speed: -7 },
    { pink: true }, { handbrake: true }, { slip: -.2 }, { steering: -.5 }, { steeringVisual: .4 },
    { sinking: {} }, { floating: {} }, { rollover: {} }, { occupied: false }]) {
    const turbo = createTurbo();
    const { held = true, throttle = 1, steering = 0 } = patch;
    const van = { speed: 34, ...patch };
    const expected = stepVanSpeed(van.speed, throttle, steering, 1 / 60, van.handbrake);
    assert.equal(stepTurbo(turbo, van, throttle, steering, held, 1 / 60), expected);
    assert.deepEqual(turbo, createTurbo());
  }
  assert.ok(drive(createTurbo(), { pink: true, speed: 0 }, 30) <= FORWARD_LIMIT);
});

test('a gentle correction keeps boosting, cancellation never snaps the speed limit back', () => {
  for (const patch of [{ held: false }, { steering: 1 }, { handbrake: true }, { throttle: 0 }, { throttle: -1 }]) {
    const turbo = createTurbo(), van = { speed: FORWARD_LIMIT };
    drive(turbo, van, 2, { steering: .12 });
    assert.equal(van.speed, TURBO_LIMIT);
    assert.ok(turbo.active);
    Object.assign(van, patch);
    drive(turbo, van, 1/60, patch);
    assert.ok(!turbo.active && van.speed < TURBO_LIMIT && van.speed > TURBO_LIMIT - 1);
  }
});
