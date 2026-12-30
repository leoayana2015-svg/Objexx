import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { FLOOR_Y, WATER_Y, LADDER, enterPool, rungY, stepSwimmer } from '../src/pool-physics.js';
import { benchAction, seatedPeer, yieldContestedSeat } from '../src/plaza-seats.js';
import { animateRemoteSwimmer, animateSwimmer, resetSwimPose } from '../src/swim-pose.js';

const pool = { x: -43, z: 427, w: 20, d: 30 };

// Approximate the wide rig with simple shapes. No model loader or browser required.
function rig() {
  const root = new Group(), pivot = new Group();
  root.add(pivot);
  const parts = {};
  function part(name, x, y, mesh) {
    const group = new Group();
    group.position.set(x, y, 0);
    group.userData.basePosition = group.position.clone();
    group.add(new Mesh(mesh));
    parts[name] = group;
    pivot.add(group);
  }
  part('body', 0, 0, new BoxGeometry(2.1, 2.6, 1.25).translate(0, 2, 0));
  for (const [side, name] of [[-1, 'left'], [1, 'right']]) {
    part(name + 'Arm', side, 1.4, new BoxGeometry(.15, 1, .15).translate(0, -.5, 0));
    part(name + 'Leg', side * .3, .7, new BoxGeometry(.15, .7, .4).translate(0, -.35, .1));
  }
  return { root, pivot, parts, characterId: 'liy' };
}

test('diving and turning against walls keeps the animated swimmer inside the basin', () => {
  const box = new Box3();
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    const swimmer = rig();
    const { root, pivot } = swimmer;
    swimmer.swim = { pool };
    root.position.set(pool.x + side * 7.38, FLOOR_Y + .44, pool.z + end * 11.38);
    const origin = root.position.clone();
    for (let i = 0; i < 150; i++) {
      root.rotation.y = Math.PI * i / 60;
      animateSwimmer(swimmer, 1 / 60, i / 60, 6, i < 120);
      assert.deepEqual(root.position, origin, 'preserve the physics and ladder contact point');
      box.setFromObject(root, true);
      assert.ok(box.min.y >= FLOOR_Y - 1e-6);
      assert.ok(box.min.x >= pool.x - 8.000001 && box.max.x <= pool.x + 8.000001);
      assert.ok(box.min.z >= pool.z - 12.000001 && box.max.z <= pool.z + 12.000001);
    }
    resetSwimPose(swimmer);
    assert.equal(pivot.position.length(), 0);
  }
});

test('a remote swimmer needs only the pool, and hidden equipment does not move the pose', () => {
  const local = rig(), remote = rig();
  local.swim = { pool };
  const gear = new Group();
  gear.visible = false;
  gear.add(new Mesh(new BoxGeometry(8, 8, 8)));
  local.parts.rightArm.add(gear);
  for (const { root } of [local, remote]) root.position.set(pool.x, -3.76, pool.z + 11.38);
  for (let i = 0; i < 60; i++) {
    animateSwimmer(local, 1 / 60, i / 60, 6, true);
    animateSwimmer(remote, 1 / 60, i / 60, 6, true, pool);
    assert.deepEqual(local.pivot.position, remote.pivot.position);
  }
});

test('turning from a dive onto the ladder clears the wall and ends with planted feet', () => {
  const swimmer = rig(), box = new Box3();
  const { root, parts } = swimmer;
  const state = swimmer.swim = enterPool(pool, -4);
  const { x, z } = state.ladder;
  root.position.set(x, 0, z - 1);
  root.rotation.y = Math.PI;
  const velocity = { x: 0, z: 0 };
  for (let i = 0; i < 120; i++) {
    stepSwimmer(state, root.position, velocity, { dive: true }, WATER_Y, 1 / 60);
    animateSwimmer(swimmer, 1 / 60, i / 60, 0, true);
  }
  for (let i = 0; i < 20; i++) {
    stepSwimmer(state, root.position, velocity, { climb: true }, WATER_Y, 1 / 60);
    root.rotation.y = state.climb.mount === 1 ? 0 : root.rotation.y * .7;
    animateSwimmer(swimmer, 1 / 60, 2 + i / 60, 0, false);
    root.updateMatrixWorld(true);
    const frame = root.getObjectByName('Ladder pose');
    box.setFromObject(parts.body, true).expandByObject(frame, true);
    assert.ok(box.max.z <= z + 1e-6);
    assert.ok(box.min.y >= FLOOR_Y - 1e-6);
    if (state.climb.mount === 1) assert.equal(frame.position.length(), 0);
  }
  assert.equal(state.climb.mount, 1);
});

test('ladder shoes stay under the hips, reach each rung and finish in walking stance', () => {
  // Hip and shoe dimensions measured on the three walking rigs.
  for (const [id, hipX, hipY, hipZ, toe, height, depth] of [
    ['pen', .1, .54, -.01, .123, .151, .344],
    ['marker', .16, .48, 0, .151, .109, .41],
    ['liy', .3, .8, -.25, .21, .252, .5],
  ]) {
    const swimmer = rig();
    swimmer.characterId = id;
    const { root, parts } = swimmer;
    for (const [leg, side] of [[parts.leftLeg, -1], [parts.rightLeg, 1]]) {
      leg.position.set(side * hipX, hipY, hipZ);
      const shoe = new BoxGeometry(.16, height, depth).translate(0, height / 2 - hipY, toe);
      leg.clear().add(new Mesh(shoe));
    }
    const state = swimmer.swim = enterPool(pool, 0);
    const { x, z } = state.ladder;
    root.position.set(x, 0, z - 1);
    const velocity = { x: 0, z: 0 };
    const box = new Box3();
    let contacts = 0, landed = false;
    for (let i = 0; i < 360 && !landed; i++) {
      const input = { dive: i < 120, climb: i === 120 };
      landed = stepSwimmer(state, root.position, velocity, input, WATER_Y, 1 / 60);
      animateSwimmer(swimmer, 1 / 60, i / 60, 0, input.dive);
      if (state.climb?.mount !== 1) continue;
      const { rung, exit } = state.climb;
      const frame = root.getObjectByName('Ladder pose');
      root.updateMatrixWorld(true);
      for (const [index, side] of [[4, -1], [12, 1]]) {
        const [shoe, thigh, shin] = frame.children.slice(index, index + 3);
        assert.ok(thigh.scale.y + shin.scale.y < hipY + LADDER.pitch / 2, id + ' overextends');
        assert.ok(Math.abs(shoe.position.x - side * hipX) < .02, id + ' splays its feet');
        box.setFromObject(shoe, true);
        const k = Math.ceil(rung);
        if (!exit && side === (k % 2 ? -1 : 1)) {
          assert.ok(Math.abs(box.min.y - rungY(k) - LADDER.thickness / 2) < 1e-6);
          assert.ok(box.min.z < z - LADDER.inset && box.max.z > z - LADDER.inset);
          contacts++;
        }
        if (landed) {
          assert.ok(Math.abs(box.min.y) < 1e-6);
          assert.ok(Math.abs(shoe.position.z - hipZ) < 1e-6);
        }
      }
    }
    assert.ok(landed && contacts > 90);
  }
});

test('climbing preserves arm length and drops directly into the walking pose', () => {
  for (const id of ['pen', 'liy']) {
    const swimmer = rig(), wide = id === 'liy';
    swimmer.characterId = id;
    const { root, pivot, parts } = swimmer;
    // Shoulder pivots and palm centers from the loaded models. Pen's
    // unposed arms point along X, while Liy's point down along Y.
    const hands = [];
    for (const side of [-1, 1]) {
      const left = side < 0;
      const arm = left ? parts.leftArm : parts.rightArm;
      if (wide) arm.position.set(left ? -.94 : .96, left ? 1.2 : 1.22, -.21);
      else arm.position.set(side * .24, 1.072, -.016);
      arm.userData.basePosition.copy(arm.position);
      const palm = wide ? new Vector3(left ? -.042 : .023, left ? -.755 : -.747, .002)
        : new Vector3(side * .455, -.002, -.002);
      const hand = new Mesh(new BoxGeometry(.16, .16, .16).translate(...palm.toArray()));
      arm.add(hand);
      hands.push({ side, arm, palm, index: left ? 0 : 8 });
    }

    const state = swimmer.swim = enterPool(pool, 0);
    const { x, z } = state.ladder;
    root.position.set(x, 0, z - 1);
    const velocity = { x: 0, z: 0 };
    let landed = false, grips = 0;
    for (let i = 0; i < 300 && !landed; i++) {
      landed = stepSwimmer(state, root.position, velocity, { climb: i === 90 }, WATER_Y, 1 / 60);
      animateSwimmer(swimmer, 1 / 60, i / 60, 0, false);
      const c = state.climb;
      if (!c) continue;
      const frame = root.getObjectByName('Ladder pose');
      for (const hand of hands) {
        const { index, side, palm } = hand;
        const [wrist, upper, lower, elbow] = frame.children.slice(index, index + 4);
        assert.ok(Math.abs(upper.scale.y + lower.scale.y - palm.length()) < 1e-6, id + ' stretches');
        if (c.mount < 1) continue;
        const outside = point => side * (point.x - pivot.position.x);
        assert.ok(outside(elbow.position) > (wide ? .98 : .26), id + ' elbow overlaps body');
        assert.ok(outside(wrist.position) > (wide ? 1.09 : .31), id + ' palm overlaps body');
        if (c.rung > 1 && Math.abs(wrist.position.z - c.inset + LADDER.inset) < .08) {
          const gap = wide ? Math.abs(wrist.position.x) - LADDER.halfWidth
            : (LADDER.top - root.position.y - wrist.position.y) / LADDER.pitch;
          if (Math.abs(gap - Math.round(gap)) < .1) grips++;
        }
        if (landed) hand.last = wrist.position.clone();
      }
    }
    assert.ok(landed && grips > 20, id + ' needs a grip on the climb');
    resetSwimPose(swimmer);
    for (const { arm, palm, last } of hands) {
      const standing = palm.applyQuaternion(arm.quaternion).add(arm.position);
      assert.ok(standing.distanceTo(last) < 1e-6, id + ' snaps on the first dry frame');
      assert.ok(standing.y < arm.position.y - .4);
    }
  }
});

function observer(pool) {
  const remote = rig();
  const plan = { block: 1000, tiles: new Map([[0, { pools: [pool] }]]) };
  remote.targetPosition = new Vector3();
  remote.speed = 0;
  const step = (dt, clock) => {
    remote.root.position.lerp(remote.targetPosition, 1 - Math.exp(-10 * dt));
    if (!animateRemoteSwimmer(remote, dt, clock, plan)) resetSwimPose(remote);
    remote.root.updateMatrixWorld(true);
    return remote.root.getObjectByName('Ladder pose');
  };
  return { remote, step };
}

test('remote ladder uses ordinary 10 Hz player updates through the last step onto the deck', () => {
  for (const pool of [{ x: 0, z: 0, w: 20, d: 40 }, { x: 0, z: 0, w: 40, d: 20 }]) {
    for (const fps of [30, 60, 144]) {
      const { remote, step } = observer(pool);
      const state = enterPool(pool, 0), velocity = { x: 0, z: 0 };
      const { x, z, inwardX: ix, inwardZ: iz } = state.ladder;
      const position = new Vector3(x + ix, 0, z + iz);
      for (let i = 0; i < fps * 2; i++) stepSwimmer(state, position, velocity, { dive: true }, WATER_Y, 1 / fps);
      remote.targetRotationY = Math.atan2(-ix, -iz);
      remote.root.position.copy(position);
      let landed = false, climbed = false, reachedDeck = false;
      const rungs = new Set(), box = new Box3();
      for (let i = 0; i < fps * 4; i++) {
        if (!landed) landed = stepSwimmer(state, position, velocity, { climb: true }, WATER_Y, 1 / fps);
        if (i % Math.round(fps / 10) === 0) remote.targetPosition.copy(position);
        const frame = step(1 / fps, i / fps);
        if (!frame) continue;
        if (remote.root.position.y < 0) climbed = true;
        const depth = (remote.root.position.x - x) * ix + (remote.root.position.z - z) * iz;
        if (depth < -.4) reachedDeck = true;
        for (const index of [4, 12]) {
          const height = box.setFromObject(frame.children[index], true).min.y;
          const rung = (LADDER.top + LADDER.thickness / 2 - height) / LADDER.pitch;
          if (Math.abs(rung - Math.round(rung)) < 1e-5) rungs.add(Math.round(rung));
        }
      }
      assert.ok(climbed && reachedDeck && landed);
      assert.ok(rungs.size >= LADDER.count - 1);
      assert.equal(remote.root.getObjectByName('Ladder pose'), undefined);
      assert.ok(remote.parts.leftArm.visible && remote.parts.rightLeg.visible);
    }
  }
});

test('swimming past the ladder never mounts it, and interrupted climbs restore the rig', () => {
  const { remote, step } = observer(pool);
  const { x, z } = enterPool(pool, 0).ladder;
  remote.targetPosition.set(x, -1.4, z - 1);
  remote.root.position.copy(remote.targetPosition);
  remote.targetRotationY = 0;
  assert.equal(step(1 / 60, 0), undefined);
  remote.targetPosition.z = z - LADDER.inset - .52;
  remote.targetRotationY = Math.PI;
  assert.equal(step(1 / 60, .1), undefined);
  remote.targetRotationY = 0;
  remote.speed = 1;
  assert.equal(step(1 / 60, .2), undefined);
  remote.speed = 0;
  assert.ok(step(1 / 60, .3));
  remote.targetPosition.x += 5;
  assert.equal(step(1 / 60, .4), undefined);
  assert.ok(remote.parts.leftArm.visible && remote.parts.rightLeg.visible);
});

test('a remote player can switch between climbing and sitting without duplicate limbs', () => {
  const { remote, step } = observer(pool);
  const { x, z } = enterPool(pool, 0).ladder;
  const seats = [{ x: 2, z: 0, seats: [{ x: 2, z: 0, yaw: 0 }] }];
  const originalParts = remote.pivot.children.length;
  remote.targetRotationY = 0;
  for (let round = 0; round < 2; round++) {
    remote.targetPosition.set(x, -1.4, z - LADDER.inset - .52);
    remote.root.position.copy(remote.targetPosition);
    assert.equal(seatedPeer(remote, null, seats), false);
    assert.ok(step(1 / 60, round));
    assert.equal(remote.pivot.children.length, originalParts);
    assert.equal(remote.parts.leftLeg.visible, false);
    remote.targetPosition.set(2, 0, 0);
    assert.equal(seatedPeer(remote, null, seats), true);
    assert.equal(remote.parts.leftLeg.visible, true);
    assert.equal(remote.root.getObjectByName('Ladder pose'), undefined);
    assert.equal(remote.pivot.children.length, originalParts + 2);
  }
});

test('simultaneous claims on a bench or a passenger seat leave one sitter and clear the aisle', () => {
  for (const aisle of [undefined, -.77]) {
    const seat = { x: -2, z: 1, yaw: 0, aisle };
    const actors = ['a', 'b'].map(id => {
      const actor = { ...rig(), id, grounded: true, loaded: true, velocity: new Vector3() };
      actor.root.position.set(-1, 0, 1);
      assert.equal(benchAction(actor, [{ x: 0, z: 0, seats: [seat] }], [], true), 'sit down');
      actor.targetPosition = actor.root.position.clone();
      return actor;
    });
    const [a, b] = actors;
    assert.equal(yieldContestedSeat(a, a.id, b), false);
    assert.equal(yieldContestedSeat(b, b.id, a), true);
    assert.deepEqual(a.root.position.toArray(), [seat.x, 0, seat.z]);
    assert.deepEqual(b.root.position.toArray(), aisle ? [aisle, 0, seat.z] : [seat.x, 0, seat.z + 1.6]);
    assert.equal(yieldContestedSeat(b, b.id, a), false);
  }
});
