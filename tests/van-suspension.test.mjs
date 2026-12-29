import assert from 'node:assert/strict';
import test from 'node:test';
import { vanRearAxle, vanWheelBase } from '../src/supervan.js';
import { stepVanRollover } from '../src/van-rollover.js';
import { createLandingSprings, stepLandingSprings } from '../src/van-suspension.js';

test('the body follows independent axle compression about the real wheel centers', () => {
  const rear = vanRearAxle(true), front = rear + vanWheelBase(true);
  for (const [frontImpact, rearImpact] of [[7, 0], [0, 7], [5, 5]]) {
    const s = createLandingSprings();
    stepLandingSprings(s, { frontImpact, rearImpact }, .06);
    assert.ok(s.heave < 0);
    assert.equal(Math.sign(s.pitch), Math.sign(frontImpact - rearImpact));
    assert.ok(Math.abs(s.heave - front * Math.sin(s.pitch) + s.front.travel) < 1e-8);
    assert.ok(Math.abs(s.heave - rear * Math.sin(s.pitch) + s.rear.travel) < 1e-8);
  }
});

test('springs rebound and settle after the tires land, independently of rendering rate', () => {
  for (const fps of [30, 60, 120, 240]) {
    const s = createLandingSprings();
    stepLandingSprings(s, { rearImpact: .8 }, 1 / fps);
    assert.equal(s.rear.travel, 0);
    for (let i = 0; i < fps * 2; i++) {
      stepLandingSprings(s, i === 0 ? { frontImpact: 9 } : null, 1 / fps);
      assert.ok(s.front.travel <= .15 && s.front.travel > -.04);
      if (i+1 === fps/10) assert.ok(Math.abs(s.front.travel - .12409) < .0001);
      if (i+1 === fps * .3) assert.ok(s.front.travel < -.02);
    }
    assert.equal(s.front.travel, 0);
    assert.equal(s.front.speed, 0);
  }
});

test('a failed flip lands rear-first, a full tumble loads the front, the roof never loads a tire', () => {
  for (const speed of [30, 36, 42]) {
    const van = { speed, pink: true };
    const springs = createLandingSprings();
    let roll, front = 0, rear = 0;
    for (let n = 0; n < 600; n++) {
      roll = stepVanRollover(roll, van, -1, 0, 1/60);
      van.speed = roll.speed;
      stepLandingSprings(springs, roll, 1/60);
      front = Math.max(front, springs.front.travel);
      rear = Math.max(rear, springs.rear.travel);
      if (roll.settled) break;
    }
    assert.ok(roll.settled);
    if (speed === 30) assert.ok(rear > .1 && rear > front);
    if (speed === 36) assert.equal(front + rear, 0);
    if (speed === 42) assert.ok(front > .12 && front > rear);
  }
});
