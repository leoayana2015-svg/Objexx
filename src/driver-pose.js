import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Heights and attachment points in each avatar's standing rig. The seat
// adjusts to the driver's size so the torso rests on the cushion.
const profiles = {
  pen: { scale: .709, base: .52, seat: 1.51, z: 1.63, shoulder: [.19, 1.16, .095], hips: .1, reach: .56 },
  marker: { scale: .648, base: .58, seat: 1.61, z: 1.59, shoulder: [.35, 1.16, .18], hips: .24, reach: .54 },
  liy: { scale: .65, base: .74, seat: 1.48, z: 1.56, shoulder: [.87, 1.45, .16], hips: .36, reach: .73 },
};
// The walk-in cabin uses full-size avatars. Account for the tilt and the
// switch plate so each body rests just above the .96-high seat cushion.
const cabinProfiles = {
  pen: { scale: 1, seat: .972, z: .26, reach: 1.08, back: .38 },
  marker: { scale: 1, seat: .99, z: .26, reach: 1.04, back: .54 },
  liy: { scale: .93, seat: 1.004, z: .39, reach: 1.08, back: .68 },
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

export function createDriverRig({ model, cabin, driverSeat }) {
  // The original wheel has a long shaft. Its rim is at the near end of
  // that shaft, so the centre of the entire mesh would set the grips too far forward.
  const mesh = model.getObjectByName('Steer_Wheel_Steering_Whel');
  const wheel = new THREE.Group();
  wheel.name = 'Supervan Steering Column';
  mesh.geometry.computeBoundingBox();
  const bounds = mesh.geometry.boundingBox;
  bounds.getCenter(wheel.position).add(model.position);
  wheel.position.z = model.position.z + bounds.min.z + .0424;
  cabin.add(wheel);
  wheel.attach(mesh);
  // The original steering column and pedals are sized for a human.
  // Bring the rim toward the seat, preserving its attachment to the dash.
  const radius = .318;
  const ratio = radius / .407;
  mesh.scale.set(ratio, ratio, 1);
  mesh.position.x *= ratio;
  mesh.position.y *= ratio;
  wheel.position.z = 2.065;
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(.056, .056, .43, 12), mesh.material,
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = .25;
  wheel.add(shaft);
  for (const part of model.children) {
    if (part.name.startsWith('Gas_Pedal')) {
      part.position.y += .18;
      part.position.z -= .155;
    }
  }
  driverSeat.position.x = wheel.position.x;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(.049, .049, .065, 10),
    new THREE.MeshLambertMaterial({ color: 0xffae35 }),
  );
  stripe.position.y = radius;
  stripe.rotation.z = Math.PI / 2;
  wheel.add(stripe);


  const cushion = new THREE.Mesh(
    new RoundedBoxGeometry(1.09, 1, .92, 2, .095),
    model.getObjectByName('Plane.017_Front_Seats').material,
  );
  const back = new THREE.Mesh(new RoundedBoxGeometry(1.04, 1.13, 1, 3, .13), cushion.material);
  back.rotation.x = -.055;
  return createSeatedRig(cabin, wheel, radius, { exterior: { driverSeat, cushion, back } });
}

// The walkable interior has a larger wheel and its own seat dimensions.
// Both views use the same hands, shoes and elbow solver. All joint positions
// are expressed in the wheel parent's frame, with the driver facing +Z.
export function createSeatedRig(cabin, wheel, radius, { exterior, backrest } = {}) {
  const emptyBack = backrest?.position.z;
  const limbs = new THREE.Group();
  limbs.visible = false;
  cabin.add(limbs);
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
    hand.position.set(side * radius, .018, 0);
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
  let seated, reach;
  function steer(angle) {
    wheel.rotation.z = THREE.MathUtils.clamp(-1.38 * angle, -.81, .81);
    if (seated) poseArms();
  }

  function poseArms() {
    for (const { hand, wrist, arm, forearm, shoulder, elbow, side } of sides) {
      wrist.copy(hand.position).applyQuaternion(wheel.quaternion).add(wheel.position);
      // Solve two equal-length links. Project the outward/downward bend
      // perpendicular to the shoulder-grip line so neither link stretches.
      span.subVectors(wrist, shoulder);
      const distance = span.length();
      span.normalize();
      const bend = Math.sqrt(Math.max(0, reach * reach - distance * distance)) / 2;
      elbow.position.set(side * .65, -1, -.18);
      elbow.position.addScaledVector(span, -span.dot(elbow.position)).setLength(bend);
      elbow.position.add(shoulder).addScaledVector(span, distance / 2);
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
    if (backrest) backrest.position.z = emptyBack;
    seated = null;
  }

  function seat({ characterId, pivot, parts }) {
    if (!parts || seated === parts) return;
    leave();
    seated = parts;
    limbs.visible = true;
    const profile = profiles[characterId];
    const { base, shoulder, hips } = profile;
    const fit = exterior ? profile : cabinProfiles[characterId];
    const { scale, seat: y, z } = fit;
    reach = fit.reach;
    // The light switch plate is slightly asymmetric and the roof tapers
    // over the door. Keep the top outside corner clear of the side window.
    const x = wheel.position.x - (exterior && characterId === 'liy' ? .056 : 0);
    pivot.scale.setScalar(scale);
    pivot.rotation.set(-.055, 0, 0);
    pivot.position.set(x, y - scale * base, z);
    if (exterior) {
      const { driverSeat, cushion, back } = exterior;
      pivot.position.sub(driverSeat.position);
      cushion.scale.y = y - 1.04;
      cushion.position.set(wheel.position.x, y - cushion.scale.y / 2, 1.422);
      // A sliding back pad supports narrow drivers without lengthening their arms.
      const front = characterId === 'pen' ? 1.43 : characterId === 'marker' ? 1.27 : 1.02;
      back.scale.z = front - .8;
      back.position.set(wheel.position.x, 2, front - back.scale.z / 2);
    } else if (backrest) {
      // Allow for the tilted torso and the wider switch plate. The back
      // moves behind the driver while the hands and pedals stay fixed.
      backrest.position.z = -fit.back;
    }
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
      limb.shoulder.multiplyScalar(scale).applyQuaternion(pivot.quaternion).add(pivot.position);
      if (exterior) limb.shoulder.add(exterior.driverSeat.position);
      const hip = new THREE.Vector3(x + side * hips * scale, y + .05, z + .015);
      if (exterior) {
        knee.position.set(wheel.position.x + side * .162, y + .035, 1.938);
        shoe.position.set(wheel.position.x + side * .139, 1.204, 2.047);
      } else {
        knee.position.set(side * .26, y + .035, .97);
        shoe.position.set(side * .26, .36, 1.25);
      }
      connect(thigh, hip, knee.position);
      connect(calf, knee.position, shoe.position);
    }
    poseArms();
  }
  return { seat, steer, leave, sides };
}
