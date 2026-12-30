import assert from 'node:assert/strict';
import test from 'node:test';
import { boostStrength } from '../src/turbo-view.js';
import { TURBO_LIMIT } from '../src/van-turbo.js';

const van = { speed: TURBO_LIMIT, occupied: true, turbo: { active: true } };

test('the lens opens quickly and returns smoothly after release or depletion at any frame rate', () => {
  const coasting = { ...van, turbo: { active: false } };
  for (const fps of [15, 30, 60, 120, 144]) {
    const dt = 1 / fps;
    let level = 0;
    for (let i = 0; i < fps; i++) {
      const next = boostStrength(level, van, dt, true);
      assert.ok(next > level && next <= 1);
      level = next;
    }
    assert.ok(Math.abs(level - (1 - Math.exp(-12))) < 1e-8);
    for (let i = 0; i < fps; i++) {
      const next = boostStrength(level, coasting, dt, true);
      assert.ok(next >= 0 && next <= level);
      if (!i) assert.ok(next > .6);
      level = next;
    }
    assert.equal(level, 0);
  }
});

test('speed scales the effect and other vehicles, exits, sinking and hidden views clear it', () => {
  const strength = speed => boostStrength(0, { ...van, speed }, .1, true);
  assert.equal(strength(0), 0);
  assert.ok(strength(5) < strength(30) && strength(30) < strength(60));
  for (const patch of [{ pink: true }, { occupied: false }, { sinking: {} }]) {
    assert.equal(boostStrength(1, { ...van, ...patch }, .01, true), 0);
  }
  assert.equal(boostStrength(1, van, .01, false), 0);
});
