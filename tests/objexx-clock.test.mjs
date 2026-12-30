import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Matrix4, Vector3 } from 'three';
import { clockAngles, createTownClock } from '../src/objexx-clock.js';

const tau = Math.PI * 2;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' should be ' + b);

test('the town clock reads local time with fractional seconds, minutes and hours', () => {
  for (const hour of [0, 12]) {
    assert.deepEqual(clockAngles(new Date(2026, 4, 28, hour)), [0, 0, 0]);
  }
  const [hour, minute, second] = clockAngles(new Date(2026, 11, 31, 21, 37, 12, 500));
  near(second, tau * 12.5 / 60);
  near(minute, tau * (37 + 12.5 / 60) / 60);
  near(hour, tau * (9 + 37 / 60 + 12.5 / 3600) / 12);
});

test('all four faces point clockwise as seen from their own street, including after a long pause', () => {
  const group = new Group(), center = new Vector3(-30, 15.29, -81);
  const update = createTownClock(group, center.x, center.y, center.z, null);
  const transform = new Matrix4();
  for (const date of [new Date(2026, 3, 1, 3, 0), new Date(2026, 3, 2, 18, 45, 15)]) {
    update(date);
    const angles = clockAngles(date);
    for (const [index, name] of ['hour', 'minute', 'second'].entries()) {
      const hands = group.getObjectByName('Town clock • ' + name);
      assert.equal(hands.count, 4);
      for (let face = 0; face < 4; face++) {
        hands.getMatrixAt(face, transform);
        const normal = new Vector3().setFromMatrixPosition(transform).sub(center).normalize();
        const right = new Vector3(0, 1, 0).cross(normal);
        const tip = new Vector3(0, 1, 0).transformDirection(transform);
        near(normal.x, Math.sin(face * tau/4));
        near(normal.z, Math.cos(face * tau/4));
        near(tip.dot(right), Math.sin(angles[index]));
        near(tip.y, Math.cos(angles[index]));
        near(tip.dot(normal), 0);
      }
    }
  }
});
