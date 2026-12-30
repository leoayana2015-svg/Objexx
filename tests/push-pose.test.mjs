import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { animatePushPose, resetPushPose } from '../src/push-pose.js';

// Pivots and palm extents measured on the walking rigs. Marker packs the
// forearms and hands into the same group as the legs and shoes.
const profiles = {
  pen:    { arm: [.24, 1.072, -.016], palm: [.455, -.002, -.002], radius: .088, hip: [.1, .54, -.01], gap: .51 },
  marker: { arm: [.34, 1.2, 0], palm: [.376, -.27, -.01], radius: .102, hip: [.16, .48, 0], gap: .68 },
  liy:    { arm: [.96, 1.22, -.21], palm: [.023, -.747, .002], radius: .153, hip: [.48, .8, -.27], gap: .82 },
};

function rig(characterId) {
  const { arm, palm, hip, radius } = profiles[characterId];
  const root = new Group(), pivot = new Group(), parts = {};
  root.add(pivot);
  function piece(group, size, at) {
    const geo = new BoxGeometry(...size).translate(...at);
    geo.computeBoundingBox();
    group.add(new Mesh(geo));
  }
  for (const side of [-1, 1]) {
    function part(name, [x, y, z]) {
      const group = new Group();
      group.position.set(side * x, y, z);
      group.userData.basePosition = group.position.clone();
      parts[(side < 0 ? 'left' : 'right') + name] = group;
      pivot.add(group);
      return group;
    }
    const a = part('Arm', arm), leg = part('Leg', hip);
    piece(leg, [.16, .15, .4], [0, .075 - hip[1], .12]);
    piece(leg, [.065, .6, .065], [0, -.26, 0]);
    const hand = characterId === 'marker' ? leg : a;
    piece(hand, [.06, .62, .06], [0, -.3, 0]);
    piece(hand, [radius * 2, radius * 2, radius * 2], [side * palm[0], palm[1], palm[2]]);
  }
  return { root, pivot, parts, characterId };
}

for (const [id, { gap, radius }] of Object.entries(profiles)) {
  test(id + ' plants both shoes, pushes with both palms and releases without stretching', () => {
    const actor = rig(id);
    const lengths = new Map();
    for (let i = 0; i <= 100; i++) {
      const brace = Math.min(1, i / 25, (100 - i) / 25);
      const effort = Math.max(0, 1 - Math.abs(i - 75) / (i > 75 ? 25 : 50));
      animatePushPose(actor, { brace, effort, handY: 1.24, reach: gap + effort ** 2, headReach: gap + .27 });
      const frame = actor.root.getObjectByName('Van push');
      let low = Infinity;
      for (const [n, side] of [[0, -1], [8, 1]]) {
        const [palm, upper, lower, , shoe, thigh, shin] = frame.children.slice(n, n + 8);
        for (const bone of [upper, lower, thigh, shin]) {
          if (!i) lengths.set(bone, bone.scale.y);
          assert.ok(Math.abs(bone.scale.y - lengths.get(bone)) < 1e-6);
        }
        const y = new Box3().setFromObject(shoe, true).min.y;
        if (brace === 1) assert.ok(Math.abs(y) < 1e-6);
        low = Math.min(low, y);
        if (i === 25) {
          assert.ok(Math.abs(palm.position.z + radius - gap) < 1e-6);
          assert.ok(Math.abs(palm.position.y - 1.24) < 1e-6);
          assert.ok(palm.position.x * side > .25);
        }
        if (i === 75) assert.ok(palm.position.z < gap + .5);
      }
      assert.ok(Math.abs(low) < 1e-6, 'at least one foot must stay on the road');
    }
    resetPushPose(actor);
    assert.equal(actor.root.children.length, 1);
    assert.ok(Object.values(actor.parts).every(p => p.visible));
  });
}

test('interrupting a push preserves the real rig and hidden equipment', () => {
  const actor = rig('marker');
  const gear = new Group();
  gear.visible = false;
  actor.parts.leftArm.add(gear);
  const original = [...actor.parts.leftLeg.children];
  for (let i = 0; i < 2; i++) {
    animatePushPose(actor, { brace: 1, effort: .4, reach: .76, handY: 1.06, headReach: .7 });
    assert.ok(actor.pivot.rotation.x > 0 && actor.pivot.position.y < 0);
    assert.equal(actor.parts.leftLeg.visible, false);
    resetPushPose(actor);
    assert.deepEqual(actor.parts.leftLeg.children, original);
    assert.equal(gear.parent, actor.parts.leftArm);
    assert.equal(gear.visible, false);
    assert.equal(actor.pivot.position.length(), 0);
    assert.equal(actor.pivot.rotation.x, 0);
    assert.equal(actor.root.getObjectByName('Van push'), undefined);
    assert.deepEqual(actor.root.position, new Vector3());
  }
});

test('palms measure different depths on a turned panel only once at contact', () => {
  const actor = rig('pen');
  const van = new Group();
  actor.root.position.set(123, 0, -59);
  actor.root.rotation.y = .6;
  van.position.copy(actor.root.position);
  van.rotation.copy(actor.root.rotation);
  let scans = 0;
  for (const side of [-1, 1]) {
    const panel = new Mesh(new BoxGeometry(.5, .6, .1));
    panel.position.set(side * .285, 1.06, .56 + side * .03);
    const cast = panel.raycast.bind(panel);
    panel.raycast = (...args) => { scans++; cast(...args); };
    van.add(panel);
  }
  const pose = { brace: 1, effort: 0, handY: 1.06, reach: .51, headReach: .48, pitch: 0 };
  animatePushPose(actor, pose, van);
  const count = scans;
  assert.ok(count > 0);
  for (const [name, z] of [['Left palm', .48], ['Right palm', .54]]) {
    const hand = actor.root.getObjectByName(name);
    assert.ok(Math.abs(hand.position.z + profiles.pen.radius - z) < 1e-6);
  }
  animatePushPose(actor, { ...pose, effort: .25 }, van);
  assert.equal(scans, count);
  resetPushPose(actor);
});
