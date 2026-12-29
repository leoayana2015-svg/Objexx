import { CylinderGeometry, Group, MathUtils, Mesh, MeshLambertMaterial, SphereGeometry, Vector3 } from 'three';

// Positions in the standing rig. Liy needs room in front of the switch plate.
// The handle is .32 units long and runs along the model's local +X axis.
const profiles = {
  pen:    { shoulder: [.19, 1.08, .09], height: 1.04, depth: .46, reach: .60, sweep: .16, twist: .34 },
  marker: { shoulder: [.36, .93, .16], height: .87, depth: .65, reach: .83, sweep: .21, twist: .30 },
  liy:    { shoulder: [.90, 1.29, .18], height: 1.29, depth: .94, reach: 1.36, sweep: .23, twist: .17 },
};
const stick = new CylinderGeometry(.035, .035, 1, 8);
const joint = new SphereGeometry(.036, 8, 6);
const ink = new MeshLambertMaterial({ color: 0x090911 });
const up = new Vector3(0, 1, 0);
const span = new Vector3();

function connect(bone, from, to) {
  span.subVectors(to, from);
  bone.position.lerpVectors(from, to, .5);
  bone.scale.y = span.length();
  bone.quaternion.setFromUnitVectors(up, span.normalize());
}

// Each hand is a child of the handle. Solve backwards to the shoulders,
// bending the elbows out to keep forearms clear of the body.
function reachGrip({ upper, elbow, lower, shoulder, hand, wrist, side }, blade, length) {
  wrist.copy(hand.position).applyQuaternion(blade.quaternion).add(blade.position);
  span.subVectors(wrist, shoulder);
  const distance = span.length();
  const bend = .5 * Math.sqrt(Math.max(0, length ** 2 - distance ** 2));
  span.normalize();
  const middle = elbow.position.set(side * .86, -.8, .7);
  middle.addScaledVector(span, -span.dot(middle)).setLength(bend);
  middle.add(shoulder).addScaledVector(span, distance / 2);
  connect(upper, shoulder, middle);
  connect(lower, middle, wrist);
}

export function createSwordGrip(actor, blade) {
  const { parts, pivot, characterId } = actor;
  const profile = profiles[characterId];
  const frame = new Group();
  frame.name = 'Two-handed guard';
  pivot.add(frame, blade);
  const sides = [-1, 1].map(side => {
    const arm = side < 0 ? parts.leftArm : parts.rightArm;
    const leg = side < 0 ? parts.leftLeg : parts.rightLeg;
    arm.visible = false;
    let pieces = arm.children.filter(child => child.isMesh);
    let walkingLeg;
    // Marker has a hand and arm in each leg group. Draw only the two walking
    // pieces while equipped. Leave the imports intact for seats and swimming.
    if (characterId === 'marker') {
      walkingLeg = new Group();
      frame.add(walkingLeg);
      leg.visible = false;
      pieces = leg.children.filter(mesh => {
        if (!mesh.isMesh) return false;
        if (Math.abs(mesh.geometry.boundingBox.getCenter(span).x) > .2) return true;
        walkingLeg.add(mesh.clone());
        return false;
      });
    }
    const size = mesh => mesh.geometry.boundingBox.getSize(span).length();
    const original = pieces.reduce((a, b) => size(a) < size(b) ? a : b);
    const hand = new Group();
    hand.name = side < 0 ? 'Sword lower grip' : 'Sword upper grip';
    hand.position.x = side * .082;
    const fist = original.clone();
    original.geometry.boundingBox.getCenter(fist.position).negate();
    hand.scale.setScalar(.15 / original.geometry.boundingBox.getSize(span).x);
    hand.add(fist);
    blade.add(hand);
    const upper = new Mesh(stick, ink), elbow = new Mesh(joint, ink), lower = new Mesh(stick, ink);
    frame.add(upper, elbow, lower);
    return { side, arm, leg, walkingLeg, hand, upper, elbow, lower,
      wrist: new Vector3(), shoulder: new Vector3() };
  });

  function pose(t) {
    // Wind up to the right, drive forward through the cut, then let the
    // wrists finish across the body before returning to guard.
    const wind = MathUtils.smoothstep(t, 0, .26);
    const cut = MathUtils.smoothstep(t, .25, .63);
    const finish = MathUtils.smoothstep(t, .55, .74);
    const returnToGuard = MathUtils.smoothstep(t, .72, 1);
    const motion = wind * (1 - returnToGuard);
    const lunge = Math.sin(cut * Math.PI);
    const sweep = 1 - 1.92 * cut - .18 * finish;
    parts.body.rotation.y = profile.twist * sweep * motion;
    blade.position.set(
      .07 * (1 - motion) + profile.sweep * sweep * motion,
      profile.height + (.22 - .31 * cut - .05 * finish) * motion,
      profile.depth + .095 * lunge - .035 * motion,
    );
    const yaw = 1.22 + (.18 - 2.63 * cut - .21 * finish) * motion;
    const lift = .54 + (.27 - .89 * cut - .19 * finish) * motion;
    blade.rotation.set(1.05 + .19 * motion, yaw - Math.PI / 2, lift, 'YZX');
    for (const limb of sides) {
      const { side, shoulder, walkingLeg, leg } = limb;
      if (walkingLeg) {
        walkingLeg.position.copy(leg.position);
        walkingLeg.quaternion.copy(leg.quaternion);
      }
      shoulder.fromArray(profile.shoulder);
      shoulder.x *= side;
      shoulder.applyQuaternion(parts.body.quaternion);
      reachGrip(limb, blade, profile.reach);
    }
    if (parts.waveHelper) parts.waveHelper.visible = false;
    return cut;
  }

  function release(driving) {
    frame.removeFromParent();
    parts.body.rotation.y = 0;
    for (const { arm, leg, walkingLeg, hand } of sides) {
      hand.removeFromParent();
      if (!driving) {
        arm.visible = true;
        if (walkingLeg) leg.visible = true;
      }
    }
  }

  return { pose, release, sides };
}
