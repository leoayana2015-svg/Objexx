import { CylinderGeometry, Group, Mesh, MeshLambertMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { LADDER, rungY } from './pool-physics.js';

const swimmers = new WeakMap();
const direction = new Vector3();
const inverse = new Quaternion();
const rotation = new Quaternion();
const mix = (a, b, t) => a + (b - a) * t;

// Marker’s imported hands and arms are low enough that the walking rig groups
// them with its legs. For swimming or sitting, pivot the two outer pieces at the
// actual shoulder. Leave shared geometry, equipment and wave helpers intact.
export function bindMarkerArm(arm, leg, moved) {
  if (arm.children.some((child) => child.isMesh)) return;
  const pieces = leg.children.filter((child) => {
    const bounds = child.geometry?.boundingBox;
    return bounds && Math.abs(bounds.getCenter(direction).x) > 0.2;
  });
  if (!pieces.length) return;
  arm.position.y = leg.position.y + Math.max(...pieces.map((mesh) => mesh.geometry.boundingBox.max.y));
  for (const mesh of pieces) {
    moved.push({ mesh, leg, position: mesh.position.clone() });
    mesh.position.add(leg.position).sub(arm.position);
    arm.add(mesh);
  }
}

function beginSwim(player, clock) {
  const { parts, characterId } = player;
  const moved = [];
  const limbs = [-1, 1].map((side) => {
    const arm = side < 0 ? parts.leftArm : parts.rightArm;
    const leg = side < 0 ? parts.leftLeg : parts.rightLeg;
    arm.position.copy(arm.userData.basePosition);
    if (characterId === 'marker') bindMarkerArm(arm, leg, moved);
    // Pen starts in a T-pose. The other two start with their arms down.
    const rest =
      characterId === 'pen'
        ? new Vector3(side, 0, 0)
        : new Vector3(side * (characterId === 'marker' ? 0.29 : 0.12), -1, 0).normalize();
    return { arm, leg, side, rest };
  });
  const shoulders = parts.leftArm.position.clone().lerp(parts.rightArm.position, 0.5);
  const state = { parts, limbs, moved, shoulders, phase: clock * 3, flow: 0, dive: 0, blend: 0 };
  swimmers.set(player, state);
  return state;
}

// Keep the imported hands and shoes intact while bending elbows and knees
// independently. Original walking and swimming limbs stay on their rig.
const bone = new CylinderGeometry(.037, .037, 1, 8);
const joint = new SphereGeometry(.038, 8, 6);
const ink = new MeshLambertMaterial({ color: 0x101018 });
const up = new Vector3(0, 1, 0);
const anchor = new Vector3();
const target = new Vector3();

function bindClimber(root, pivot, state) {
  const frame = new Group();
  frame.name = 'Ladder pose';
  root.add(frame);
  state.frame = frame;
  state.entryRotation = pivot.quaternion.clone();
  state.entryOffset = pivot.position.clone();
  function chain(group, hand) {
    const score = mesh => {
      const size = mesh.geometry.boundingBox.getSize(direction);
      return hand ? -size.length() : size.z;
    };
    const tip = group.children.filter(m => m.isMesh).reduce((a, b) => score(a) > score(b) ? a : b);
    const center = tip.geometry.boundingBox.getCenter(new Vector3());
    const from = center.clone().add(tip.position).applyQuaternion(group.quaternion).add(group.position)
      .applyQuaternion(pivot.quaternion).add(pivot.position);
    const end = tip.clone();
    end.position.copy(center).negate();
    const socket = new Group();
    socket.add(end);
    const a = new Mesh(bone, ink), b = new Mesh(bone, ink), bend = new Mesh(joint, ink);
    frame.add(socket, a, b, bend);
    group.visible = false;
    return { a, b, bend, socket, from, sole: center.y - tip.geometry.boundingBox.min.y };
  }
  for (const limb of state.limbs) {
    limb.hand = chain(limb.arm, true);
    limb.foot = chain(limb.leg, false);
  }
}

function connect(mesh, a, b) {
  direction.subVectors(b, a);
  mesh.position.lerpVectors(a, b, .5);
  mesh.scale.y = direction.length();
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

function reach(link, part, pivot, mount, spread, bend) {
  const { a, b, socket, from } = link;
  anchor.copy(part.position).applyQuaternion(pivot.quaternion).add(pivot.position);
  socket.position.lerpVectors(from, target, mount);
  const middle = link.bend.position.lerpVectors(anchor, socket.position, .5);
  middle.x += spread;
  middle.z += bend;
  connect(a, anchor, middle);
  connect(b, middle, socket.position);
}

function animateClimber(player, state, c) {
  const { root, pivot } = player;
  if (!state.frame) bindClimber(root, pivot, state);
  const { mount, rung, inset, exit } = c;
  const k = Math.ceil(rung);
  const progress = k - rung;
  const swing = progress * progress * (3 - 2 * progress);
  const lift = Math.sin(Math.PI * swing);
  const weight = Math.sin(Math.PI * rung);
  rotation.setFromAxisAngle(direction.set(1, 0, 0), .06 + .12 * Math.sin(Math.PI * exit));
  pivot.quaternion.slerpQuaternions(state.entryRotation, rotation, mount);
  pivot.position.copy(state.entryOffset).multiplyScalar(1 - mount);
  pivot.position.x += .048 * weight * mount;
  const y = root.position.y;
  for (const { side, arm, leg, hand, foot } of state.limbs) {
    // The supporting shoe and the opposite hand stay on fixed rungs.
    // Alternate on each step, finishing with a grip on the two curved rails.
    const planted = side === (k % 2 ? -1 : 1);
    const next = Math.min(k + 1, LADDER.count - 1);
    const step = planted ? k : mix(next, k - 1, swing);
    const grip = Math.max(-2, planted ? k - 2 - 2 * swing : k - 3);
    const rail = Math.min(1, Math.max(0, -grip));
    const letGo = Math.min(1, Math.max(0, (exit - .25) * 1.65));
    target.set(
      side * mix(.415, LADDER.halfWidth, rail),
      Math.min(1.38, rungY(grip)) - y,
      inset - LADDER.inset - (planted ? .16 * lift : 0) + .22 * Math.max(0, -grip - 1),
    );
    target.lerp(direction.copy(arm.position).addScaledVector(up, -.48), letGo);
    reach(hand, arm, pivot, mount, side * .13, -.09);

    const stride = Math.min(1, Math.max(0, (exit - (side > 0 ? .33 : 0)) / .67));
    // Draw the toes back on the upswing. Lift the lower shoe to the top
    // step before carrying it forward over the deck.
    const lead = side < 0 ? Math.min(1, stride * 3.5) : 0;
    const forward = side < 0 ? Math.max(0, (stride - .28) / .72) : stride;
    target.set(
      side * .27,
      (rungY(step) + lead * LADDER.pitch + LADDER.thickness / 2) * (1 - forward) +
        foot.sole - y + .37 * Math.sin(Math.PI * forward),
      inset - LADDER.inset - (planted ? 0 : .37 * lift) - .25 * Math.sin(Math.PI * lead) +
        forward * (LADDER.inset + 1.03),
    );
    reach(foot, leg, pivot, mount, side * .045, .08);
  }
}

export function animateSwimmer(rigPlayer, dt, clock, speed, diving) {
  if (!rigPlayer.parts) return;
  if (swimmers.get(rigPlayer)?.parts !== rigPlayer.parts) resetSwimPose(rigPlayer);
  const state = swimmers.get(rigPlayer) ?? beginSwim(rigPlayer, clock);
  const climb = rigPlayer.swim?.climb;
  if (climb?.ladder) return animateClimber(rigPlayer, state, climb);
  const { pivot, characterId } = rigPlayer;
  const ease = 1 - Math.exp(-8 * dt);
  const follow = 1 - Math.exp(-29 * dt);
  state.flow = mix(state.flow, Math.min(1, Math.max(0, speed / 6)), ease);
  state.dive = mix(state.dive, diving ? 1 : 0, ease);
  state.blend = mix(state.blend, 1, ease);
  const { flow, dive, blend, shoulders } = state;
  state.phase += dt * (3.1 + flow * 3.24 + dive * 0.8);
  const phase = state.phase;
  const pull = Math.sin(phase),
    reach = Math.cos(phase);
  const breath = Math.sin(2 * phase - 0.7);

  // Keep the shoulders at the waterline while the torso rolls into each
  // stroke. Only the visual pivot moves, never the simulated player or yaw.
  const pitch = mix(0.055 + 0.55 * flow, 1.92, dive) + 0.036 * breath;
  pivot.rotation.set(
    pitch * blend,
    (0.05 + flow * 0.16) * pull * blend,
    (0.046 + 0.12 * flow) * reach * blend,
  );
  // Marker’s mouth sits below the shoulders. Compensate for pitching forward.
  const lift =
    characterId === 'marker' ? 1.49 + 0.03 * flow : characterId === 'liy' ? 1.44 + 0.02 * flow : 1.29;
  const waterline = lift + 0.069 * breath + 0.039 * Math.sin(clock * 2.3);
  pivot.position.copy(shoulders).applyQuaternion(pivot.quaternion).negate().add(shoulders);
  pivot.position.y += blend * (waterline - shoulders.y - 0.36 * dive);
  inverse.copy(pivot.quaternion).invert();

  // Scull just below the surface when stationary. At speed alternate a
  // forward reach, deeper pull and high recovery, with two kicks per cycle.
  for (const { side, arm, leg, rest } of state.limbs) {
    const stroke = side * pull;
    const sweep = side * reach;
    const out = mix(0.93, 0.4 + 0.24 * Math.abs(pull), flow);
    const up = mix(-0.24 + 0.18 * breath, -0.16 - 0.96 * stroke, flow);
    const forward = mix(0.21 + 0.56 * sweep, sweep, flow);
    direction.set(side * out, mix(up, -0.57 - 0.43 * stroke, dive), mix(forward, 0.56 + 0.8 * sweep, dive));
    direction.normalize().applyQuaternion(inverse);
    rotation.setFromUnitVectors(rest, direction);
    arm.quaternion.slerp(rotation, follow);

    const kick = side * Math.sin(phase * 2 + 0.57);
    const trail = mix(0.05 + 0.57 * flow, 0.03, dive);
    const flutter = kick * (0.24 + 0.29 * flow + 0.1 * dive);
    leg.rotation.x = mix(leg.rotation.x, trail + flutter, follow);
    leg.rotation.z = mix(leg.rotation.z, side * (0.2 - 0.09 * flow + 0.095 * reach), follow);
  }
  rigPlayer.waveTime = Math.max(0, (rigPlayer.waveTime || 0) - dt);
  if (state.parts.waveHelper) state.parts.waveHelper.visible = false;
}

// Safe to call on any dry frame, including teleporting, changing avatars and
// boarding a vehicle. Never reset a walk or seated animation we don't own.
export function resetSwimPose(rigPlayer) {
  const state = swimmers.get(rigPlayer);
  if (!state) return;
  state.frame?.removeFromParent();
  for (const { mesh, leg, position } of state.moved) {
    leg.add(mesh);
    mesh.position.copy(position);
  }
  for (const { arm, leg } of state.limbs) {
    if (state.frame) arm.visible = leg.visible = true;
    arm.position.copy(arm.userData.basePosition);
    arm.rotation.set(0, 0, 0);
    leg.rotation.set(0, 0, 0);
  }
  rigPlayer.pivot.rotation.set(0, 0, 0);
  rigPlayer.pivot.position.set(0, 0, 0);
  swimmers.delete(rigPlayer);
}
