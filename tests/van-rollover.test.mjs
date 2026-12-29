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
  for (const patch of [{ pink: false }, { speed: 24 }, { speed: -4 }, { handbrake: true },
    { slip: .5 }, { sinking: {} }]) {
    assert.equal(stepVanRollover(null, { ...van, ...patch }, -1, 0, 1 / 60), null);
  }
  assert.equal(stepVanRollover(null, van, -.65, 0, 1 / 60), null);
  assert.equal(stepVanRollover(null, { ...van, speed: 32 }, -.85, 0, 1 / 60), null);
  assert.equal(stepVanRollover(null, van, -1, 1, 1 / 60), null);
  assert.equal(stepVanRollover(null, van, 0, 0, 1 / 60), null);
});

test('a hard stop below rollover speed pitches onto the nose, then drops the rear wheels', () => {
  for (const [speed, min, max] of [[28, 39, 46], [30, 47, 53], [32, 60, 68]]) {
    const { frames, state } = brakeRun(speed);
    const peak = Math.max(...frames.map(frame => frame.angle)) * 180 / Math.PI;
    assert.ok(peak > min && peak < max);
    assert.ok(frames.some(frame => frame.angularSpeed < -1 && !frame.rearGrounded));
    assert.ok(Math.max(...frames.map(frame => frame.rearImpact)) > 6);
    assert.ok(state.frontGrounded && state.rearGrounded && !state.overturned);
    assert.equal(state.height, .08);
    assert.equal(state.angle, 0);
    assert.equal(state.speed, 0);
  }
});

test('each axle reports only new contacts at the incoming speed before either impulse', () => {
  const van = { speed: FORWARD_LIMIT, pink: true };
  const first = stepVanRollover(null, van, -1, 0, 1/60);
  assert.equal(first.frontImpact, 0);
  assert.equal(first.rearImpact, 0);
  // A level drop places both tires on the road during the first substep.
  // A later substep should neither lose that impact nor add another one.
  const drop = { ...first, angle: 0, centerHeight: 1.785, angularSpeed: 0,
    verticalSpeed: -3.8, frontGrounded: false, rearGrounded: false };
  const landing = stepVanRollover(drop, van, -1, 0, 1/60);
  assert.equal(landing.frontImpact, 3.8 + 23/300);
  assert.equal(landing.rearImpact, landing.frontImpact);
  const next = stepVanRollover(landing, { ...van, speed: landing.speed }, -1, 0, 1/300);
  assert.equal(next.frontImpact, 0);
  assert.equal(next.rearImpact, 0);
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

test('intermediate momentum or less brake pressure leaves the van at rest on its roof', () => {
  for (const { state, frames } of [brakeRun(36), brakeRun(FORWARD_LIMIT, { brake: .82 })]) {
    assert.ok(frames.every(frame => !frame.frontImpact && !frame.rearImpact));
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
  assert.ok(frames.some(frame => frame.frontImpact > 8));
  assert.ok(frames.some(frame => frame.rearImpact > 3));
  assert.equal(state.angle, 2 * Math.PI);
  assert.equal(state.speed, 0);
  assert.equal(state.height, .08);
  assert.equal(state.overturned, false);
});

test('partial, roof and full rolls reach the same angles and landing speeds across frame rates', () => {
  const peak = (run, key) => Math.max(...run.frames.map(frame => frame[key]));
  for (const speed of [28, 30, 32, 36, FORWARD_LIMIT]) {
    const reference = brakeRun(speed);
    for (const fps of [15, 30, 120, 144, 240]) {
      const actual = brakeRun(speed, { fps });
      assert.equal(actual.state.angle, reference.state.angle);
      assert.ok(Math.abs(peak(actual, 'angle') - peak(reference, 'angle')) < .05);
      for (const field of ['frontImpact', 'rearImpact']) {
        assert.ok(Math.abs(peak(actual, field) - peak(reference, field)) < .2);
      }
      assert.ok(Math.abs(actual.distance - reference.distance) < .4);
      assert.ok(Math.abs(actual.seconds - reference.seconds) < .2);
    }
  }
});
