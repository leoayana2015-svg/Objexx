import { Euler, Group, Quaternion } from 'three';
import { createFleet } from '../src/yoyle-vans.js';
import { nearbyPush, overturnedExit } from '../src/van-assist.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { vanRearAxle, vanWheelBase } from '../src/supervan.js';
import { sideSupport, stepCornerRoll } from '../src/van-corner.js';
import { stepVanRollover } from '../src/van-rollover.js';
import { beginVanPush, overturnedBox, stepVanPush, vanPushSpots } from '../src/van-push.js';
import { createLandingSprings, stepLandingSprings } from '../src/van-suspension.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' differs from ' + b);
const rear = vanRearAxle(true), base = vanWheelBase(true);

// Use actual settled rollovers, including the rare sloping roof rest.
function wreck(side, angled = false) {
  const van = { pink: true, speed: side ? 42 : angled ? 37.3 : 36, wheelBase: base,
    heading: 1.09, steeringVisual: side * .1, slip: 0 };
  let r;
  for (let i = 0; i < 600 && !r?.settled; i++) {
    if (side) {
      if (r?.overturned) van.speed = Math.max(0, van.speed - 14 / 60);
      r = stepCornerRoll(r, van, 1/60);
    } else {
      r = stepVanRollover(r, van, angled && i >= 24 ? 0 : -1, 0, 1/60);
      van.speed = r.speed;
    }
  }
  assert.ok(r.settled && r.overturned);
  van.rollover = r;
  const pose = side ? sideSupport(r, side * .48, base, rear) : r;
  van.root = {
    position: { x: -38, y: pose.height, z: 19 },
    rotation: { x: side ? pose.pitch : pose.angle, y: van.heading, z: side ? pose.angle : 0 },
  };
  return van;
}

const wrecks = [wreck(-1), wreck(1), wreck(0), wreck(0, true)];

test('only an overturned, stationary van offers a push', () => {
  const van = wrecks[0];
  const long = { ...van, pink: false };
  assert.equal(overturnedBox(long).halfZ, 4.55);
  const spot = vanPushSpots(long, 'pen')[0];
  assert.ok(nearbyPush({ characterId: 'pen', root: { position: spot } }, long, null, () => true).ready);
  assert.deepEqual(vanPushSpots({ ...wrecks[2], pink: false }, 'pen'), []);
  for (const extra of [{ rollover: null }, { rollover: { settled: true } },
    { rollover: { overturned: true } }]) {
    assert.deepEqual(vanPushSpots({ ...van, ...extra }, 'pen'), []);
  }
});

test('push positions are reachable from outside the fallen body with room to land', () => {
  for (const van of wrecks) for (const id of ['pen', 'marker', 'liy']) {
    const spots = vanPushSpots(van, id), box = overturnedBox(van);
    const c = Math.cos(van.heading), s = Math.sin(van.heading);
    assert.ok(spots.length >= 2);
    for (const spot of spots) {
      const dx = spot.x - box.x, dz = spot.z - box.z;
      const gap = Math.max(Math.abs(dx*c - dz*s) - box.halfX, Math.abs(dx*s + dz*c) - box.halfZ);
      assert.ok(gap > -.3 && gap < 1.6);
      assert.ok(dx * Math.sin(spot.yaw) + dz * Math.cos(spot.yaw) < 0);
      if (spot.door) {
        const { x, z } = van.root.position;
        close(spot.landX-x, 3.61*Math.sin(spot.yaw));
        close(spot.landZ-z, 3.61*Math.cos(spot.yaw));
      } else assert.ok(Math.hypot(spot.landX-box.x, spot.landZ-box.z) < 2);
      if (id === 'liy') assert.ok(spot.headGap > .81);
    }
  }
});

test('the shove starts at rest, keeps a contact on the road and loads the landing springs once', () => {
  for (const van of wrecks) {
    const spot = vanPushSpots(van, 'pen')[0];
    let reference;
    for (const fps of [30, 60, 144]) {
      const push = beginVanPush(van, spot);
      const initial = stepVanPush(push, 0);
      for (const key of ['x', 'y', 'z']) close(initial[key], van.root.position[key]);
      const rotation = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z, 'YXZ'));
      const { x, y, z } = van.root.rotation;
      close(rotation(x, y, z).angleTo(rotation(initial.pitch, initial.heading, initial.roll)), 0);
      let strongest = 0, frame = initial;
      for (let i = 0; i < 2*fps && !frame.done; i++) {
        frame = stepVanPush(push, 1/fps);
        strongest = Math.max(strongest, frame.effort);
        close(frame.heading, initial.heading);
        assert.ok(frame.reach > 0 && frame.headReach > 0);
        if (frame.done) break;
        assert.equal(frame.frontImpact + frame.rearImpact, 0);
        if (push.time < .18) continue; // the steered front tire is recentering
        if (spot.door) {
          // The mirror takes the weight briefly before the tires touch.
          assert.ok(frame.y >= .08 + 1.805*Math.abs(Math.sin(frame.roll)) - 1e-6);
        } else if (van.rollover.side) {
          close(frame.y - 1.805*Math.abs(Math.sin(frame.roll)), .08);
        } else {
          const c = Math.cos(frame.pitch), s = Math.sin(frame.pitch);
          const support = [[rear, .579, .579], [rear+base, .579, .579], [2.88, .54],
            [3.10, .87], [2.99, 1.88], [2.83, 2.1], [.66, 3.62], [.45, 3.701]];
          close(Math.min(...support.map(([z,y,r = 0]) => frame.y + c*y - s*z - r)), .08);
        }
      }
      assert.ok(frame.done && strongest > .97);
      assert.equal(frame.brace, 0);
      close(frame.x, spot.landX);
      close(frame.z, spot.landZ);
      close(frame.pitch, 0);
      close(frame.roll, 0);
      close(frame.y, .08);
      const impact = frame.frontImpact + frame.rearImpact;
      reference ??= { time: push.time, impact };
      assert.ok(Math.abs(push.time - reference.time) <= .034);
      close(impact, reference.impact);
      const springs = createLandingSprings();
      stepLandingSprings(springs, frame, 1/fps);
      assert.ok(springs.heave < 0);
      const next = stepVanPush(push, 1/fps);
      assert.equal(next.frontImpact + next.rearImpact, 0);
    }
  }
});

test('walking up to the middle of either door selects a sideways push', () => {
  for (const van of wrecks.filter(v => !v.rollover.side)) {
    for (const characterId of ['pen', 'marker', 'liy']) for (const door of [-1, 1]) {
      const { x, z } = van.root.position;
      const position = { x: x + door*2.85*Math.cos(van.heading), z: z - door*2.85*Math.sin(van.heading) };
      const prompt = nearbyPush({ characterId, root: { position } }, van, { nearby: [] }, () => true);
      assert.ok(prompt.ready);
      assert.equal(prompt.spot.door, door);
    }
  }
});

test('either roof-side push rolls away from the actor and preserves the direction of the nose', () => {
  for (const van of wrecks.filter(v => !v.rollover.side)) {
    const spots = vanPushSpots(van, 'pen').filter(s => s.door);
    assert.equal(new Set(spots.map(s => s.door)).size, 2);
    const { x, z } = van.root.position;
    for (const spot of spots) {
      const push = beginVanPush(van, spot);
      assert.ok(push.side);
      const dx = Math.sin(spot.yaw), dz = Math.cos(spot.yaw);
      let center = 0, tilt = Math.PI, frame;
      for (let i = 0; i < 240 && !frame?.done; i++) {
        frame = stepVanPush(push, 1/120);
        close(Math.cos(frame.heading - van.heading), -1);
        close((frame.x-x)*dz - (frame.z-z)*dx, 0);
        const bank = frame.roll * spot.door;
        assert.ok(bank >= 0 && bank <= tilt);
        assert.ok(Math.abs(frame.pitch) < .62);
        // Track the center of mass, not the axle swinging over the roof.
        const next = (frame.x-x)*dx + (frame.z-z)*dz - 1.7*Math.sin(bank);
        assert.ok(next >= center - 1e-6);
        center = next;
        tilt = bank;
      }
      assert.ok(frame.done && frame.frontImpact > 0);
      close(frame.frontImpact, frame.rearImpact);
      close(center, 3.61);
      close(frame.y, .08);
      close(frame.pitch, 0);
      close(frame.roll, 0);
    }
  }
});

test('a pole on the far curb shortens the roll before landing, while water stays accessible', () => {
  const van = wrecks[2], { x, z } = van.root.position;
  for (const spot of vanPushSpots(van, 'pen').filter(s => s.door)) {
    const dx = Math.sin(spot.yaw), dz = Math.cos(spot.yaw);
    const pole = { x: x + 4.5*dx, z: z + 4.5*dz, halfX: .2, halfZ: .2, rotation: van.heading };
    function travel(box) {
      const motion = beginVanPush(van, spot, [box]);
      const last = stepVanPush(motion, 2);
      return (last.x-x)*dx + (last.z-z)*dz;
    }
    const distance = travel(pole);
    assert.ok(distance > 1.99 && distance <= 2.00001);
    close(travel({ ...pole, river: true }), 3.61);
    close(travel({ ...pole, pool: true }), 3.61);
  }
});

test('getting out leaves a walk to the push, with no activation at a distance', () => {
  const city = { nearby: [] };
  for (const van of wrecks) for (const characterId of ['pen', 'liy', 'marker']) {
    const free = () => true;
    const start = overturnedExit(van, characterId, free);
    const actor = { characterId, root: { position: start } };
    const prompt = nearbyPush(actor, van, city, free);
    assert.equal(prompt.ready, false);
    assert.equal(nearbyPush(actor, van, city, () => false), null);
    actor.root.position = prompt.spot;
    assert.ok(nearbyPush(actor, van, city, free).ready);
    actor.root.position = { x: start.x + 30, z: start.z };
    assert.equal(nearbyPush(actor, van, city, free), null);
    const other = overturnedExit(van, characterId, p => Math.hypot(p.x - start.x, p.z - start.z) > 1);
    assert.ok(other && Math.hypot(other.x - start.x, other.z - start.z) > 1);
    assert.equal(overturnedExit(van, characterId, () => false), null);
  }
});

test('a flipped van keeps its pose and push interaction when another van takes the driving rig', () => {
  const plan = { parks: [{ pool: false, w: 20, d: 20, x: 36, z: 0 }], tiles: new Map([[0, { props: [] }]]) };
  const paint = { parked: new Group(), parkedSupervan: new Group(), setPink() {} };
  for (const wreck of wrecks) {
    const fleet = createFleet(new Group(), plan), bay = fleet.bays[0];
    const van = { ...wreck, root: new Group(), paint };
    const { position, rotation } = wreck.root;
    van.root.position.copy(position);
    van.root.rotation.set(rotation.x, rotation.y, rotation.z, 'YXZ');
    const expected = van.root.clone();
    const spot = vanPushSpots(van, 'pen')[0];
    fleet.update(0, 0, paint, []);
    fleet.swap(bay, van);
    assert.equal(van.rollover, null);
    const nearby = [];
    fleet.update(0, 0, paint, nearby);
    assert.equal(fleet.atDoor(bay, 9), undefined);
    const actor = { characterId: 'pen', root: { position: spot } };
    const choice = nearbyPush(actor, van, { fleet, nearby }, () => true);
    assert.ok(choice.ready && choice.bay === bay);
    fleet.swap(bay, van);
    assert.ok(van.rollover.overturned);
    close(van.root.position.distanceTo(expected.position), 0);
    close(van.root.quaternion.angleTo(expected.quaternion), 0);
    assert.equal(bay.rollover, null);
  }
});
