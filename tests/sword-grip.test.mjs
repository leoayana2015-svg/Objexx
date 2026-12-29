import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { createSwordGrip } from '../src/sword-grip.js';

function rig(characterId) {
  const pivot = new Group();
  const parts = {};
  for (const name of ['body', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']) {
    parts[name] = new Group();
    pivot.add(parts[name]);
  }
  function piece(part, size, x) {
    const geometry = new BoxGeometry(...size).translate(x, 0, 0);
    geometry.computeBoundingBox();
    part.add(new Mesh(geometry));
  }
  for (const side of ['left', 'right']) {
    const leg = parts[side + 'Leg'];
    const arm = characterId === 'marker' ? leg : parts[side + 'Arm'];
    piece(leg, [.12, .45, .12], .05);
    piece(leg, [.20, .13, .32], .05);
    piece(arm, [.18, .16, .18], .36);
    piece(arm, [.06, .52, .06], .26);
  }
  return { pivot, parts, characterId };
}

for (const id of ['pen', 'marker', 'liy']) {
  test(id + ' keeps two hands on the handle through wind-up, cut and recovery', () => {
    const actor = rig(id);
    const blade = new Group();
    const grip = createSwordGrip(actor, blade);
    const tip = new Vector3();
    const samples = [];
    const lengths = [];
    for (let frame = 0; frame <= 100; frame++) {
      grip.pose(frame / 100);
      const [left, right] = grip.sides;
      assert.ok(Math.abs(left.wrist.distanceTo(right.wrist) - .164) < 1e-6);
      for (const { hand, wrist, upper, lower } of grip.sides) {
        assert.equal(hand.parent, blade);
        assert.ok(hand.getWorldPosition(new Vector3()).distanceTo(wrist) < 1e-6);
        const end = new Vector3(0, .5, 0);
        assert.ok(lower.localToWorld(end).distanceTo(wrist) < 1e-6);
        lengths.push(upper.scale.y, lower.scale.y);
      }
      tip.set(1.53, 0, 0).applyQuaternion(blade.quaternion).add(blade.position);
      samples.push(tip.clone());
    }
    assert.ok(Math.max(...lengths) - Math.min(...lengths) < 1e-6);
    assert.ok(samples[25].x > .8 && samples[67].x < -1);
    assert.ok(samples[44].z > samples[25].z + .5);
    assert.ok(samples[0].distanceTo(samples[100]) < 1e-6);
    grip.pose(.3);
    grip.release(false);
    assert.equal(actor.parts.body.rotation.y, 0);
    for (const part of Object.values(actor.parts)) assert.ok(part.visible);
    assert.equal(blade.children.length, 0);
    assert.equal(actor.pivot.getObjectByName('Two-handed guard'), undefined);
  });
}

test('Marker keeps the original leg meshes and transitions into a driver pose without extra limbs', () => {
  const actor = rig('marker');
  const blade = new Group();
  const leg = actor.parts.leftLeg;
  const original = [...leg.children];
  const grip = createSwordGrip(actor, blade);
  leg.rotation.x = .3;
  grip.pose(.5);
  assert.equal(leg.visible, false);
  assert.equal(grip.sides[0].walkingLeg.children.length, 2);
  assert.ok(grip.sides[0].walkingLeg.quaternion.equals(leg.quaternion));
  grip.release(true);
  assert.equal(leg.visible, false);
  assert.equal(actor.parts.leftArm.visible, false);
  assert.deepEqual(leg.children, original);
});
