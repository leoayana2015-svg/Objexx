import assert from 'node:assert/strict';
import test from 'node:test';
import { stepSteering, stepVanSpeed, vanRearAxle, vanWheelBase } from '../src/supervan.js';
import { sideSupport, stepCornerRoll } from '../src/van-corner.js';

function turn({ speed = 41, pink = true, input = 1, hold = Infinity, handbrake = false, fps = 60 } = {}) {
  const dt = 1 / fps;
  const van = { speed, pink, handbrake, wheelBase: vanWheelBase(pink), steeringVisual: 0, slip: 0 };
  let roll, peak = 0, tipped, rebound = false;
  for (let i = 0; i < 5 * fps; i++) {
    const steer = i * dt < hold ? input : 0;
    van.speed = roll?.overturned ? Math.max(0, van.speed - 14 * dt)
      : stepVanSpeed(van.speed, 1, steer, dt, handbrake);
    van.steeringVisual = stepSteering(van.steeringVisual, steer,
      roll?.overturned ? 0 : van.speed, van.wheelBase, dt);
    roll = stepCornerRoll(roll, van, dt);
    if (!roll) continue;
    if (roll.overturned && !tipped) tipped = i * dt;
    if (roll.overturned && roll.angularSpeed < 0) rebound = true;
    peak = Math.max(peak, Math.abs(roll.angle));
    if (roll.settled) break;
  }
  return { roll, peak, tipped, speed: van.speed, rebound };
}

test('ordinary steering, the Supervan and intentional drifts stay on their tires', () => {
  for (const options of [{ pink: false }, { speed: 26 }, { input: .45 }, { handbrake: true }]) {
    assert.equal(turn(options).roll, null);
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
