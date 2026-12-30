import assert from 'node:assert/strict';
import test from 'node:test';
import { stepSteering, stepVanSpeed, stepVanTurn, vanRearAxle, vanWheelBase } from '../src/supervan.js';
import { cornerBody, cornerRollLimit, SIDE_REST, sideSupport, stepCornerRoll } from '../src/van-corner.js';
import { createTurbo, stepTurbo, TURBO_LIMIT } from '../src/van-turbo.js';

function turn({ speed = 41, pink = true, input = 1, hold = Infinity, handbrake = false,
  fps = 60, boost = 0, throttle = 1 } = {}) {
  const dt = 1 / fps, turbo = createTurbo();
  const van = { speed: boost ? 0 : speed, pink, wheelBase: vanWheelBase(pink), steeringVisual: 0, slip: 0 };
  for (let i = 0; i < Math.round(boost * fps); i++) van.speed = stepTurbo(turbo, van, 1, 0, true, dt);
  const entry = van.speed;
  let roll, peak = 0, tipped, rebound = false, maxLean = 0, lifted;
  for (let i = 0; i < 5 * fps; i++) {
    const steer = i * dt < hold ? input : 0;
    van.handbrake = handbrake && i * dt < hold;
    van.rollover = roll;
    if (roll?.overturned) {
      van.speed = Math.max(0, van.speed - 14 * dt);
      van.slip *= Math.exp(-4 * dt);
    } else {
      van.speed = pink ? stepVanSpeed(van.speed, throttle, steer, dt, van.handbrake)
        : stepTurbo(turbo, van, throttle, steer, false, dt);
    }
    van.steeringVisual = stepSteering(van.steeringVisual, steer,
      roll?.overturned ? 0 : van.speed, van.wheelBase, dt);
    if (!roll?.overturned) stepVanTurn(van, dt);
    maxLean = Math.max(maxLean, cornerRollLimit(van));
    roll = stepCornerRoll(roll, van, dt);
    if (!roll) continue;
    lifted ??= i * dt;
    if (roll.overturned && !tipped) tipped = i * dt;
    if (roll.overturned && roll.angularSpeed < 0) rebound = true;
    peak = Math.max(peak, Math.abs(roll.angle));
    if (roll.settled) break;
  }
  return { roll, peak, tipped, speed: van.speed, rebound, maxLean, entry, lifted };
}

test('ordinary steering and unboosted drifts stay on their tires', () => {
  for (const options of [{ pink: false }, { speed: 26 }, { input: .45 }, { handbrake: true }]) {
    assert.equal(turn(options).roll, null);
  }
});

const fullDrift = { pink: false, boost: 3, handbrake: true };

test('extra Supervan lean follows boost and drift together without changing normal turns', () => {
  assert.equal(turn({ handbrake: true }).maxLean, .115);
  assert.equal(turn({ pink: false, handbrake: true }).maxLean, .045);
  assert.equal(turn({ ...fullDrift, handbrake: false }).maxLean, .045);
  const lean = turn({ ...fullDrift, input: .9 }).maxLean;
  assert.ok(lean > .1 && lean <= .12);
  for (const patch of [{ boost: 2.75 }, { input: .98 }, { hold: .35 }, { handbrake: false }, { throttle: 0 }]) {
    assert.equal(turn({ ...fullDrift, ...patch }).roll, null, JSON.stringify(patch));
  }
});

test('breaking a turbo drift before the balance point drops the lifted side back to the road', () => {
  const { roll, peak, speed } = turn({ ...fullDrift, hold: .7 });
  assert.ok(peak > .15 && peak < .35);
  assert.ok(roll.settled && !roll.overturned && roll.frontImpact > 1);
  assert.ok(speed > 30);
});

test('full boost into a sustained locked slide can tip either side of the Supervan', () => {
  for (const fps of [60, 120, 144, 240]) for (const input of [-1, 1]) {
    const { roll, entry, lifted, tipped, speed, rebound } = turn({ ...fullDrift, input, fps, hold: 1.2 });
    assert.equal(entry, TURBO_LIMIT);
    assert.ok(lifted > .38 && lifted < .5);
    assert.ok(tipped > .95 && tipped < 1.15);
    assert.ok(roll.overturned && roll.settled && rebound);
    assert.equal(speed, 0);
    assert.equal(roll.angle, -input * SIDE_REST);
    assert.deepEqual(cornerBody(roll.angle, true), roll);
    const pose = sideSupport(roll, 0, vanWheelBase(false), vanRearAxle(false));
    assert.ok(Math.abs(pose.height - 1.849) < .001);
    const turned = sideSupport(roll, .5, vanWheelBase(false), vanRearAxle(false));
    assert.ok(turned.pitch < 0 && turned.height > pose.height);
  }
});

test('straightening the wheels early drops the inside tires back onto their springs', () => {
  const { roll, peak, speed } = turn({ hold: .3 });
  assert.ok(peak > .1 && peak < .25);
  assert.ok(roll.settled && !roll.overturned);
  assert.ok(Math.abs(roll.angle) < .001 && roll.frontImpact > 1);
  assert.ok(speed > 20);
});

test('sustained sharp steering tips outward, rocks on the mirror and slides to a stop', () => {
  for (const input of [-1, 1]) for (const fps of [60, 120, 144, 240]) {
    const { roll, tipped, rebound, speed } = turn({ fps, input });
    assert.ok(roll.overturned && roll.settled && rebound);
    assert.ok(tipped > .7 && tipped < .9);
    assert.equal(speed, 0);
    assert.ok(-input * roll.angle > 1.34 && -input * roll.angle < 1.4);
    assert.equal(Math.sign(roll.sideCenter), input);
    assert.equal(Math.sign(roll.offset), input);
    const straight = sideSupport(roll, 0, vanWheelBase(true), vanRearAxle(true));
    const mirrorHeight = straight.height + 2.253 * Math.cos(straight.angle) - 2.261 * Math.abs(Math.sin(straight.angle));
    assert.ok(Math.abs(mirrorHeight - .08) < .001);
    for (const lock of [-.95, .51]) {
      const turned = sideSupport(roll, lock * roll.side, vanWheelBase(true), vanRearAxle(true));
      assert.ok(turned.pitch < 0 && turned.height > straight.height);
    }
  }
});
