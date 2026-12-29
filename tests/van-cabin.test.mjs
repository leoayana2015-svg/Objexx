import assert from 'node:assert/strict';
import test from 'node:test';
import { atWheel, cabinSize } from '../src/van-doors.js';
import { atRecoveryPanel } from '../src/van-recovery.js';

test('both cabins allow the driver to step up the aisle to the wheel, leaving the passenger side free', () => {
  for (const pink of [true, false]) {
    const seat = { x: pink ? -1.72 : -2.43, z: -cabinSize(pink).d + 3.45 };
    assert.ok(atWheel({x:0,z:seat.z},seat));
    assert.ok(atWheel({x:seat.x+1.4,z:seat.z},seat));
    assert.ok(!atWheel({x:1,z:seat.z},seat));
    assert.ok(!atWheel({x:0,z:cabinSize(pink).d-1},seat));
  }
});

test('the recovery panel leaves the center aisle, rear hatch and seating prompts clear', () => {
  assert.ok(atRecoveryPanel({x:1,z:2}));
  for (const z of [-6.43,-1.27,4.45,8]) assert.ok(!atRecoveryPanel({x:1,z}));
  assert.ok(!atRecoveryPanel({x:0,z:2}));
});
