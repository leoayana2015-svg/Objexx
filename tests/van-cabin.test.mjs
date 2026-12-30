import assert from 'node:assert/strict';
import test from 'node:test';
import { atWheel, cabinSeating, cabinSize } from '../src/van-doors.js';
import { lampLevel } from '../src/van-lights.js';
import { benchAction, standUp } from '../src/plaza-seats.js';
import { Group, Vector3 } from 'three';
import { atRecoveryPanel } from '../src/van-recovery.js';

test('both cabins allow the driver to step up the aisle to the wheel, leaving the passenger side free', () => {
  for (const pink of [true, false]) {
    const { driver: seat } = cabinSeating(pink);
    assert.ok(atWheel({x:0,z:seat.z},seat));
    assert.ok(atWheel({x:seat.x+1.4,z:seat.z},seat));
    assert.ok(!atWheel({x:1,z:seat.z},seat));
    assert.ok(!atWheel({x:0,z:cabinSize(pink).d-1},seat));
  }
});

test('nine passengers can sit and stand from the aisle, with a separate driver', () => {
  const { driver, seats, chairs } = cabinSeating(false);
  assert.equal(seats.length, 9);
  assert.equal(chairs.filter(c => c.bench).length, 4);
  assert.equal(cabinSeating(true).seats.length, 0);
  const peers = new Map(), rows = [{ x: 0, z: 0, seats }];
  const here = new Vector3(.34, 0, 0);
  for (const seat of seats) {
    here.x = seat.aisle;
    here.z = seat.z;
    assert.ok(!atWheel(here, driver) && !atRecoveryPanel(here));
    const part = () => {
      const piece = new Group();
      piece.userData.basePosition = new Vector3();
      return piece;
    };
    const actor = { grounded: true, loaded: true, root: new Group(), pivot: new Group(),
      parts: { leftArm: part(), rightArm: part(), leftLeg: part(), rightLeg: part() },
      characterId: 'pen', velocity: new Vector3() };
    actor.root.position.copy(here);
    assert.equal(benchAction(actor, rows, peers, true), 'sit down');
    assert.deepEqual(actor.root.position.toArray(), [seat.x, 0, seat.z]);
    peers.set(seat, { root: { visible: true }, targetPosition: actor.root.position.clone() });
    standUp(actor, true);
    assert.ok(actor.root.position.equals(here));
    assert.ok(Math.abs(here.x) + .55 < 1);
  }
  const occupied = { root: { position: here }, grounded: true, loaded: true };
  assert.equal(benchAction(occupied, rows, peers, false), '');
});

test('the recovery panel leaves the center aisle, rear hatch and seating prompts clear', () => {
  assert.ok(atRecoveryPanel({x:1,z:6.6}));
  for (const seat of cabinSeating(false).seats) assert.ok(!atRecoveryPanel(seat));
  assert.ok(!atRecoveryPanel({x:1,z:7.5}));
  assert.ok(!atRecoveryPanel({x:0,z:6.6}));
});

test('stars alternate, strip lights move in sequence, and reduced motion holds them still', () => {
  for (const star of [true, false]) {
    const banks = star ? 2 : 3;
    for (let bank = 0; bank < banks; bank++) {
      const levels = Array.from({length:120}, (_,i) => lampLevel(star, bank, i/60, false));
      assert.ok(Math.min(...levels) < .1 && Math.max(...levels) >= .99);
      assert.equal(lampLevel(star, bank, 0, true), lampLevel(star, bank, 1, true));
    }
    assert.ok(lampLevel(star, 0, 0, false) < lampLevel(star, 1, 0, false));
  }
});
