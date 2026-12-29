import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Heights and attachment points in each avatar's standing rig. The seat
// adjusts to the driver's size so the torso rests on the cushion.
const profiles = {
  pen: { scale: .709, base: .52, seat: 1.52, z: 1.3, shoulder: [.2, 1.12, 0], hips: .1 },
  marker: { scale: .648, base: .58, seat: 1.735, z: 1.33, shoulder: [.37, 1.12, 0], hips: .24 },
  liy: { scale: .65, base: .74, seat: 1.47, z: 1.47, shoulder: [.9, 1.29, -.1], hips: .36 },
};
const up = new THREE.Vector3(0, 1, 0);
const span = new THREE.Vector3();

function connect(rod, a, b) {
  span.subVectors(b, a);
  rod.position.lerpVectors(a, b, .5);
  rod.scale.y = span.length();
  rod.quaternion.setFromUnitVectors(up, span.normalize());
}

// Reuse the imported hands and shoes. Marker has both grouped under its
// walking leg. A clone shares geometry and material without reparenting it.
function fitPiece(socket, group, hand, scale) {
  const score = (mesh) => {
    const size = mesh.geometry.boundingBox.getSize(span);
    return hand ? -size.length() : size.z;
  };
  const pieces = group.children.filter(child => child.isMesh);
  const source = pieces.reduce((best, mesh) => score(mesh) > score(best) ? mesh : best);
  const copy = source.clone();
  source.geometry.boundingBox.getCenter(copy.position).negate();
  socket.scale.setScalar(scale);
  socket.add(copy);
}

export function createDriverRig({ model, visualRoot, driverSeat }) {
  // The original wheel has a long shaft. Its rim is at the near end of
  // that shaft, so the centre of the entire mesh would set the grips too far forward.
  const mesh = model.getObjectByName('Steer_Wheel_Steering_Whel');
  const wheel = new THREE.Group();
  wheel.name = 'Supervan Steering Column';
  mesh.geometry.computeBoundingBox();
  const bounds = mesh.geometry.boundingBox;
  bounds.getCenter(wheel.position).add(model.position);
  wheel.position.z = model.position.z + bounds.min.z + .0424;
  visualRoot.add(wheel);
  wheel.attach(mesh);
  driverSeat.position.x = wheel.position.x;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(.049, .049, .065, 10),
    new THREE.MeshLambertMaterial({ color: 0xffae35 }),
  );
  stripe.position.y = .408;
  stripe.rotation.z = Math.PI / 2;
  wheel.add(stripe);

  const limbs = new THREE.Group();
  limbs.visible = false;
  visualRoot.add(limbs);
  const cushion = new THREE.Mesh(
    new RoundedBoxGeometry(1.1, 1, 1.01, 2, .095),
    model.getObjectByName('Plane.017_Front_Seats').material,
  );
  limbs.add(cushion);
  const stick = new THREE.CylinderGeometry(.03, .03, 1, 8);
  const ball = new THREE.SphereGeometry(.031, 8, 6);
  const ink = new THREE.MeshLambertMaterial({ color: 0x060606 });
  function piece(geometry) {
    const part = new THREE.Mesh(geometry, ink);
    limbs.add(part);
    return part;
  }
  const sides = [-1, 1].map((side) => {
    const hand = new THREE.Group();
    hand.name = side < 0 ? 'Driver Right Grip' : 'Driver Left Grip';
    hand.position.set(side * .407, .04, 0);
    wheel.add(hand);
    const shoe = new THREE.Group();
    shoe.rotation.x = -.26;
    limbs.add(shoe);
    return {
      side, hand, shoe, shoulder: new THREE.Vector3(), wrist: new THREE.Vector3(),
      arm: piece(stick), elbow: piece(ball), forearm: piece(stick),
      thigh: piece(stick), knee: piece(ball), calf: piece(stick),
    };
  });
  let seated;
  function steer(angle) {
    wheel.rotation.z = THREE.MathUtils.clamp(-1.75 * angle, -1.12, 1.12);
    if (seated) poseArms();
  }

  function poseArms() {
    for (const { hand, wrist, arm, forearm, shoulder, elbow, side } of sides) {
      wrist.copy(hand.position).applyQuaternion(wheel.quaternion).add(wheel.position);
      // Flex the elbow outward and down as the hand travels round the rim.
      elbow.position.lerpVectors(shoulder, wrist, .51);
      elbow.position.x = shoulder.x + side * .12;
      elbow.position.y -= .135;
      connect(arm, shoulder, elbow.position);
      connect(forearm, elbow.position, wrist);
    }
  }

  function leave() {
    if (!seated) return;
    for (const { hand, shoe } of sides) {
      hand.clear();
      shoe.clear();
    }
    seated.leftArm.visible = seated.rightArm.visible = true;
    seated.leftLeg.visible = seated.rightLeg.visible = true;
    limbs.visible = false;
    seated = null;
  }

  function seat({ characterId, pivot, parts }) {
    if (!parts || seated === parts) return;
    leave();
    seated = parts;
    limbs.visible = true;
    const { scale, base, seat: y, z, shoulder, hips } = profiles[characterId];
    // The light switch plate is slightly asymmetric and the roof tapers
    // over the door. Keep the top outside corner clear of the side window.
    const x = wheel.position.x - (characterId === 'liy' ? .056 : 0);
    pivot.scale.setScalar(scale);
    pivot.rotation.set(-.055, 0, 0);
    pivot.position.set(x, y - scale * base, z).sub(driverSeat.position);
    cushion.scale.y = y - 1.04;
    cushion.position.set(wheel.position.x, y - cushion.scale.y / 2, 1.34);
    if (parts.waveHelper) parts.waveHelper.visible = false;
    for (const limb of sides) {
      const { side, hand, shoe, knee, calf, thigh } = limb;
      const arm = side < 0 ? parts.leftArm : parts.rightArm;
      const leg = side < 0 ? parts.leftLeg : parts.rightLeg;
      arm.visible = leg.visible = false;
      fitPiece(hand, arm.children.some(child => child.isMesh) ? arm : leg, true, characterId === 'liy' ? .63 : 1);
      fitPiece(shoe, leg, false, scale);
      limb.shoulder.fromArray(shoulder);
      limb.shoulder.x *= side;
      limb.shoulder.multiplyScalar(scale).applyQuaternion(pivot.quaternion).add(pivot.position).add(driverSeat.position);
      const hip = new THREE.Vector3(x + side * hips * scale, y + .05, z);
      knee.position.set(wheel.position.x + side * .203, y + .025, 1.955);
      shoe.position.set(wheel.position.x + side * .245, 1.06, 2.22);
      connect(thigh, hip, knee.position);
      connect(calf, knee.position, shoe.position);
    }
    poseArms();
  }
  return { seat, steer, leave, sides };
}
