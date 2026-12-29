import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group } from 'three';
import { boardingSpot, createRideTracker, drivingState, passengerExit, SHARED_CABIN, vanPose } from '../src/supervan-ride.js';
import { createFleet } from '../src/yoyle-vans.js';

const pose = { placeId: 'city', x: 8, z: 2, heading: 0, driverId: 'guest', speed: 25, steering: 0, sinking: false };

test('street motion takes the short turn across pi, blends steering and stops on the last sample', () => {
  const rides = createRideTracker();
  rides.receive({ ...pose, heading: Math.PI - .1, steering: -.4 }, 'me', 0);
  const next = { ...pose, x: 12, z: -2, heading: -Math.PI + .1, steering: .4 };
  rides.receive(next, 'me', 100);
  const midway = rides.step('city', 150);
  assert.equal(midway.heading, Math.PI);
  assert.equal(midway.x, 10);
  assert.equal(midway.z, 0);
  assert.equal(midway.steering, 0);
  assert.deepEqual(rides.step('city', 10000), next);
  // A resumed session or splash should not interpolate across buildings.
  rides.receive({ ...pose, x: 200 }, 'me', 10100);
  assert.equal(rides.step('city', 10100).x, 200);
  rides.receive({ ...pose, x: 203, sinking: true }, 'me', 10200);
  assert.equal(rides.step('city', 10200).x, 203);
});

test('city ownership is independent, local echoes release tracking and parking applies once', () => {
  const rides = createRideTracker();
  rides.receive(pose, 'me', 5);
  rides.receive({ ...pose, placeId: 'yoyle', x: 91 }, 'me', 10);
  rides.receive({ ...pose, driverId: 'me' }, 'me', 15);
  assert.equal(rides.step('city', 15), undefined);
  assert.equal(rides.step('yoyle', 15).x, 91);
  const parked = { ...pose, x: 19, driverId: null, speed: 0 };
  rides.receive(parked, 'me', 20);
  assert.equal(rides.step('city', 20), parked);
  assert.equal(rides.step('city', 21), undefined);
  rides.clear();
  assert.equal(rides.latest('yoyle'), undefined);
});

test('send the shared vehicle only while driving, sinking or making a final parking update', () => {
  const van = { root: { position: { x: 1, y: .08, z: 2 } }, heading: 3, speed: 4, steeringVisual: .3 };
  assert.equal(drivingState(van), undefined);
  assert.equal(drivingState(van, true).parked, true);
  assert.equal(drivingState({ ...van, sinking: {} }).sinking, true);
  van.occupied = true;
  assert.deepEqual(drivingState(van), { x: 1, z: 2, heading: 3, speed: 4, steering: .3, sinking: false, parked: false });
  van.pink = true;
  assert.equal(drivingState(van, true), undefined);
});

test('boarding keeps the aisle clear for eight guests and ignores passengers elsewhere', () => {
  const hatch = { x: 0, z: 6.95 };
  const peers = [
    { placeId: 'city', insideHouseId: SHARED_CABIN, targetPosition: hatch },
    { placeId: 'yoyle', insideHouseId: 'van-1', targetPosition: hatch },
  ];
  for (let i = 0; i < 8; i++) {
    const targetPosition = boardingSpot(hatch, peers, 'yoyle');
    assert.equal(targetPosition.x, 0);
    assert.equal(targetPosition.z, hatch.z - i * 1.65);
    peers.push({ placeId: 'yoyle', insideHouseId: SHARED_CABIN, targetPosition });
  }
  assert.ok(Number.isFinite(boardingSpot(hatch, peers, 'yoyle').z));
});

test('the hatch follows a turn, tries side exits and stays shut if no space is safe', () => {
  const hatch = { target: { x: 8.2, z: -4 } };
  assert.equal(passengerExit(hatch, pose, () => true), hatch.target);
  const bay = { x: 10, z: 21, rotation: Math.PI/2 };
  assert.deepEqual(passengerExit(hatch, bay, () => true), { x: 4.25, z: 21 });
  const side = passengerExit(hatch, bay, point => point.x > 6 && point.z > 22);
  assert.equal(side.x, 7);
  assert.equal(side.z, 24.4);
  assert.equal(passengerExit(hatch, bay, () => false), null);
});

test('swapping into a pink van preserves shared cabin identity and refreshes the visible fleet', () => {
  const group = new Group();
  const plan = { parks: [{ pool: false, w: 20, d: 20, x: 36, z: 0 }], tiles: new Map([[0, { props: [] }]]) };
  const fleet = createFleet(group, plan);
  const paint = { parked: new Group(), parkedSupervan: new Group(), setPink() {} };
  const van = { root: new Group(), heading: 0, paint };
  const bay = fleet.bays[0];
  fleet.update(0, 0, paint, []);
  fleet.swap(bay, van);
  assert.equal(van.pink, true);
  assert.equal(fleet.supervan, bay);
  assert.equal(bay.cabinIndex, 0);
  fleet.update(0, 0, paint, []);
  fleet.refresh(0, paint);
  fleet.followSupervan({ ...pose, x: 450 });
  assert.ok(fleet.refresh(0, paint));
  fleet.update(0, 0, paint, []);
  assert.equal(fleet.meshFor(bay), undefined);
  fleet.followSupervan(pose);
  assert.ok(fleet.refresh(0, paint));
  fleet.update(0, 0, paint, []);
  assert.deepEqual(fleet.meshFor(bay).position.toArray(), [8, .08, 2]);
  fleet.swap(bay, van);
  assert.equal(fleet.supervan, null);
  assert.equal(van.cabinIndex, 0);
  assert.deepEqual(vanPose(van), { x: 8, z: 2, heading: 0 });
});

test('only the shared Supervan sends high-speed samples including its coast back to 42', () => {
  const van = { occupied: true, root: { position: { x: 1, z: 2 } }, heading: 0, speed: 60 };
  assert.equal(drivingState(van).turbo, true);
  assert.equal(drivingState({ ...van, speed: 47 }).turbo, true);
  assert.equal(drivingState({ ...van, speed: 42 }).turbo, undefined);
  assert.equal(drivingState({ ...van, sinking: {} }).turbo, undefined);
  assert.equal(drivingState(van, true).turbo, undefined);
  assert.equal(drivingState({ ...van, pink: true }), undefined);
});
