import assert from 'node:assert/strict';
import test from 'node:test';
import { FORWARD_LIMIT, REVERSE_LIMIT, stepVanSpeed, vanSteeringLimit } from '../src/supervan.js';

function drive(seconds, { start = 0, throttle = 1, steering = 0, fps = 60 } = {}) {
  let speed = start;
  for (let frame = 0; frame < seconds * fps; frame++) {
    speed = stepVanSpeed(speed, throttle, steering, 1 / fps);
  }
  return speed;
}

test('the Supervan keeps accelerating over several city blocks with diminishing pull', () => {
  let last = 0;
  let gain = Infinity;
  for (let second = 1; second <= 10; second++) {
    const speed = drive(second);
    assert.ok(speed > last && speed - last < gain);
    if (second === 1) assert.ok(speed > 14 && speed < 18);
    if (second === 4) assert.ok(speed > 30 && speed < 35);
    if (second === 10) assert.ok(speed > 40 && speed < FORWARD_LIMIT);
    gain = speed - last;
    last = speed;
  }
  assert.ok(Math.abs(drive(60) - FORWARD_LIMIT) < 0.001);
});

test('letting go coasts to rest, braking stops before reverse, and reverse stays limited', () => {
  const start = 40;
  const coast = drive(1, { start, throttle: 0 });
  const brake = drive(1, { start, throttle: -1 });
  assert.ok(0 < brake && brake < 15 && 30 < coast && coast < start);
  assert.equal(drive(20, { start, throttle: 0 }), 0);
  assert.equal(drive(3, { start: -4, throttle: 0 }), 0);
  for (const sign of [1, -1]) {
    let speed = sign * (sign > 0 ? start : 4);
    let stopped = false;
    for (let frame = 0; frame < 240; frame++) {
      const next = stepVanSpeed(speed, -sign, 0, 1 / 60);
      assert.ok(speed * next >= 0);
      if (!next) stopped = true;
      speed = next;
    }
    assert.ok(stopped && speed * sign < 0);
    if (sign > 0) assert.ok(speed >= -REVERSE_LIMIT && speed < -9.7);
  }
});

test('trigger pressure changes engine force and acceleration is consistent across frame rates', () => {
  const partial = drive(5, { throttle: 0.5 });
  assert.ok(drive(5, { throttle: 0.25 }) < partial && partial < drive(5));
  for (const fps of [30, 60, 120, 144]) {
    assert.ok(Math.abs(drive(5, { fps }) - drive(5)) < 0.1);
    assert.ok(Math.abs(drive(5, { fps, throttle: 0.5 }) - partial) < 0.1);
  }
});

test('small corrections retain speed while tight turns slow the van and keep parking agile', () => {
  const wheelBase = 5.695318;
  const lock = (speed) => vanSteeringLimit(speed, wheelBase);
  assert.ok(lock(0) > lock(18) && lock(18) > lock(FORWARD_LIMIT));
  assert.equal(lock(-4), lock(4));
  assert.ok((FORWARD_LIMIT * Math.tan(lock(FORWARD_LIMIT))) / wheelBase < 2.25);
  const start = FORWARD_LIMIT;
  assert.ok(drive(2, { start, steering: 0.1 }) > 40);
  const left = drive(4, { start, steering: -1 });
  assert.ok(left > 17 && left < 20);
  assert.equal(left, drive(4, { start, steering: 1 }));
});

test('reverse pulls away briskly and eases into its lower speed limit', () => {
  for (const fps of [30, 60, 120]) {
    const reverse = (t, throttle = -1) => drive(t, { throttle, fps });
    assert.ok(reverse(.5) < -5 && reverse(1) < -8);
    assert.ok(reverse(3) < -9.8 && reverse(6) >= -REVERSE_LIMIT);
    assert.ok(reverse(3, -.4) > -7 && reverse(3, -.4) < -3);
    assert.equal(drive(4, { start: reverse(6), throttle: 0, fps }), 0);
  }
});
