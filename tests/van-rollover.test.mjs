import assert from 'node:assert/strict';
import test from 'node:test';
import { FORWARD_LIMIT, vanRearAxle, vanWheelBase } from '../src/supervan.js';
import { stepVanRollover } from '../src/van-rollover.js';

function brakeRun(speed, { brake = 1, hold = Infinity, fps = 60 } = {}) {
  const van = { speed, pink: true };
  const frames = [];
  let state, distance = 0;
  for (let frame = 0; frame < fps * 10; frame++) {
    const throttle = frame / fps < hold ? -brake : 0;
    state = stepVanRollover(state, van, throttle, 0, 1 / fps);
    van.speed = state.speed;
    distance += state.distance;
    frames.push(state);
    if (state.settled) return { state, frames, distance, seconds: frames.length / fps };
  }
  assert.fail('The van kept moving for more than ten seconds.');
}

test('ordinary brakes, Supervans, reverse and handbrake drifts stay on the driving model', () => {
  const van = { speed: FORWARD_LIMIT, pink: true };
  for (const patch of [{ pink: false }, { speed: 32 }, { speed: -4 }, { handbrake: true },
    { slip: .5 }, { sinking: {} }]) {
    assert.equal(stepVanRollover(null, { ...van, ...patch }, -1, 0, 1 / 60), null);
  }
  assert.equal(stepVanRollover(null, van, -.65, 0, 1 / 60), null);
  assert.equal(stepVanRollover(null, van, -1, 1, 1 / 60), null);
  assert.equal(stepVanRollover(null, van, 0, 0, 1 / 60), null);
});

test('releasing the pedal early brings the rear wheels down without killing forward motion', () => {
  const { frames, state } = brakeRun(FORWARD_LIMIT, { hold: .2 });
  const peak = Math.max(...frames.map(frame => frame.angle));
  assert.ok(peak > .07 && peak < .3);
  assert.ok(frames.some(frame => frame.angularSpeed < 0));
  assert.equal(state.height, .08);
  assert.equal(state.angle, 0);
  assert.equal(state.overturned, false);
  assert.ok(state.speed > 28 && state.speed < FORWARD_LIMIT);
  assert.equal(stepVanRollover(state, { pink: true, speed: state.speed }, 0, 0, 1 / 60), null);
});

test('less starting momentum or less brake pressure leaves the van at rest on its roof', () => {
  for (const { state } of [brakeRun(36), brakeRun(FORWARD_LIMIT, { brake: .82 })]) {
    assert.equal(state.angle, Math.PI);
    assert.equal(state.overturned, true);
    assert.ok(Math.abs(state.height - 3.781) < .001);
    assert.equal(state.speed, 0);
    assert.equal(state.angularSpeed, 0);
    const parked = stepVanRollover(state, { pink: true, speed: 0 }, 1, 1, .1);
    assert.deepEqual(parked, { ...state, distance: 0 });
  }
});

test('a sustained full-speed stop tumbles forward, clears the ground and loses energy', () => {
  const { state, frames } = brakeRun(FORWARD_LIMIT);
  const rear = vanRearAxle(true);
  const front = rear + vanWheelBase(true);
  let previous = Infinity;
  for (const frame of frames) {
    const { height, angle, speed, verticalSpeed, angularSpeed, centerHeight } = frame;
    const energy = (speed ** 2 + verticalSpeed ** 2 + 3.8 * angularSpeed ** 2) / 2 + 23 * centerHeight;
    assert.ok(energy <= previous + .01);
    previous = energy;
    const c = Math.cos(angle), s = Math.sin(angle);
    const points = [[front, .579, .579], [rear, .579, .579], [3.10, .87], [-3.10, .87],
      [2.83, 2.10], [-2.4, 3.701], [.45, 3.701]];
    for (const [z, y, radius = 0] of points) {
      assert.ok(height + y * c - z * s - radius >= .08 - 1e-6);
      assert.ok(z * c + y * s + radius <= frame.front + 1e-6);
      assert.ok(z * c + y * s - radius >= frame.rear - 1e-6);
    }
  }
  assert.ok(frames.some(frame => frame.airborne && frame.verticalSpeed > 0));
  assert.ok(frames.some(frame => frame.airborne && frame.verticalSpeed < 0));
  assert.equal(state.angle, 2 * Math.PI);
  assert.equal(state.speed, 0);
  assert.equal(state.height, .08);
  assert.equal(state.overturned, false);
});

test('the same brake input settles in the same place across frame rates', () => {
  for (const speed of [36, FORWARD_LIMIT]) {
    const reference = brakeRun(speed);
    for (const fps of [15, 30, 120, 144, 240]) {
      const actual = brakeRun(speed, { fps });
      assert.equal(actual.state.angle, reference.state.angle);
      assert.ok(Math.abs(actual.distance - reference.distance) < .4);
      assert.ok(Math.abs(actual.seconds - reference.seconds) < .2);
    }
  }
});
