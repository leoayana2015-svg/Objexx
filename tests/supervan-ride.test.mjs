import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Group } from 'three';
import { boardingSpot, createRideTracker, drivingState, passengerExit, SHARED_CABIN, sharedRollPose, vanPose } from '../src/supervan-ride.js';
import { cornerBody, sideSupport, SIDE_REST } from '../src/van-corner.js';
import { vanRearAxle, vanWheelBase } from '../src/supervan.js';
import { cabinEntrance, cabinSize } from '../src/van-doors.js';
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

test('nine passengers have distinct aisle positions and ignore passengers elsewhere', () => {
  const hatch = cabinEntrance({ pink: false, cabinIndex: 0 }, { x: 0, z: 0 }).target;
  const peers = [
    { placeId: 'city', insideHouseId: SHARED_CABIN, targetPosition: hatch },
    { placeId: 'yoyle', insideHouseId: 'van-1', targetPosition: hatch },
  ];
  for (let i = 0; i < 9; i++) {
    const targetPosition = boardingSpot(hatch, peers, 'yoyle');
    assert.equal(targetPosition.x, 0);
    assert.equal(targetPosition.z, hatch.z - i * 1.65);
    assert.ok(targetPosition.z > -cabinSize(false).d + 1.36 + .55, 'clear of the dashboard');
    peers.push({ placeId: 'yoyle', insideHouseId: SHARED_CABIN, targetPosition });
  }
  assert.ok(Number.isFinite(boardingSpot(hatch, peers, 'yoyle').z));
});

test('the rigid roll and sprung cabin lean interpolate independently and fade back to level', () => {
  const van = { root: new Group(), visualRoot: new Group(), occupied: true, heading: 1, speed: 32,
    rollover: cornerBody(-.4), steeringVisual: -.23 };
  van.root.rotation.z = -.41;
  van.visualRoot.rotation.z = -.08;
  const moving = drivingState(van);
  assert.equal(moving.roll, -.4);
  assert.equal(moving.lean, -.08);
  assert.equal(vanPose(van).roll, -.41 - .08);
  assert.equal(vanPose({ rotation: 1, tilt: { roll: -.41 }, lean: -.08 }).roll, vanPose(van).roll);
  assert.equal(drivingState({ ...van, pink: true }), undefined);
  const rides = createRideTracker();
  rides.receive(pose, 'passenger', 0);
  rides.receive({ ...pose, ...moving }, 'passenger', 100);
  const bank = rides.step('city', 150);
  assert.equal(bank.roll, -.2);
  assert.equal(bank.lean, -.04);
  rides.receive(pose, 'passenger', 200);
  assert.equal(rides.step('city', 250).roll, -.2);
  assert.equal(rides.step('city', 250).lean, -.04);
  assert.equal(sharedRollPose(rides.step('city', 300)).rollover, null);
});

test('a passenger gets the long wheelbase support pose and only a parked wreck can be pushed', () => {
  for (const side of [-1, 1]) {
    const angle = side * SIDE_REST;
    const van = { root: new Group(), occupied: true, heading: .2, speed: 0, steeringVisual: side * .5,
      rollover: cornerBody(angle, true) };
    const moving = drivingState(van);
    const received = sharedRollPose({ ...moving, driverId: 'd' });
    const base = vanWheelBase(false);
    const steer = Math.atan(base / (base / Math.tan(van.steeringVisual) + 1.55 * side));
    const expected = sideSupport(van.rollover, steer, base, vanRearAxle(false));
    assert.equal(received.height, expected.height);
    assert.equal(received.roll, expected.angle);
    assert.equal(received.pitch, expected.pitch);
    assert.equal(received.rollover.settled, false);
    van.occupied = false;
    assert.equal(drivingState(van), undefined);
    const parked = drivingState(van, true);
    assert.equal(parked.roll, angle);
    assert.deepEqual(sharedRollPose({ driverId: null, roll: parked.roll }).rollover, van.rollover);
    assert.equal(drivingState(van, true, true), undefined);
    van.rollover = null;
    const upright = drivingState(van, true, true);
    assert.equal(upright.upright, true);
    assert.equal(upright.parked, true);
    assert.equal(upright.roll, undefined);
    assert.equal(sharedRollPose(upright).height, .08);
    assert.equal(sharedRollPose({ ...parked, sinking: true }).height, -2.6);
  }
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
  const tipped = { ...pose, driverId: null, speed: 0, roll: -SIDE_REST, heading: .88 };
  fleet.followSupervan(tipped);
  const mesh = fleet.meshFor(bay), cabin = vanPose(bay);
  assert.ok(bay.rollover?.settled && bay.rollover.overturned);
  assert.ok(Math.hypot(bay.x - tipped.x, bay.z - tipped.z) > 1);
  assert.ok(Math.hypot(cabin.x - tipped.x, cabin.z - tipped.z) < 1e-8);
  assert.equal(cabin.roll, mesh.rotation.z);
  assert.equal(mesh.position.y, sharedRollPose(tipped).height);
  fleet.followSupervan({ ...pose, driverId: null, speed: 0 });
  assert.equal(bay.rollover, null);
  assert.equal(vanPose(bay).roll, undefined);
  assert.equal(mesh.rotation.z, 0);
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
