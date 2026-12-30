import { CylinderGeometry, Group, MathUtils, Mesh, MeshLambertMaterial, Raycaster, SphereGeometry, Vector3 } from 'three';
import { restArmSpread } from './swim-pose.js';

// The pusher faces local +Z. The hands meet the near face of the van.
// The shoulder rolls forward on the body as the actor reaches out.
const profiles = {
  pen:    { hip: .54, socket: [.18, .111], grip: .285, depth: .266 },
  marker: { hip: .61, socket: [.35, .17], grip: .46, depth: .412 },
  liy:    { hip: .80, socket: [.90, .15], grip: .98, depth: .75 },
};
const poses = new WeakMap();
const bone = new CylinderGeometry(.036, .036, 1, 8);
const joint = new SphereGeometry(.037, 8, 6);
const ink = new MeshLambertMaterial({ color: 0x090911 });
const up = new Vector3(0, 1, 0), forward = new Vector3(0, 0, 1);
const direction = new Vector3(), anchor = new Vector3(), target = new Vector3();

function bind(actor) {
  const { root, characterId: id, parts } = actor;
  const profile = profiles[id];
  const frame = new Group();
  frame.name = 'Van push';
  root.add(frame);
  const hidden = [parts.leftArm, parts.rightArm, parts.leftLeg, parts.rightLeg, parts.waveHelper]
    .filter(group => group?.visible);
  for (const group of hidden) group.visible = false;

  function chain(group, start, hand, side) {
    // Clone only the original palm or shoe. Marker carries both in the leg
    // group. Equipment and animation helpers are groups, never tip meshes.
    const size = mesh => mesh.geometry.boundingBox.getSize(direction);
    const score = mesh => hand ? -size(mesh).length() : size(mesh).z;
    const piece = group.children.filter(m => m.isMesh).reduce((a, b) => score(a) > score(b) ? a : b);
    const center = piece.geometry.boundingBox.getCenter(new Vector3());
    const end = piece.clone();
    end.position.copy(center).negate();
    if (!hand) end.position.z = 0; // toes ahead of the ankle
    const socket = new Group();
    socket.name = (side < 0 ? 'Left' : 'Right') + (hand ? ' palm' : ' ankle');
    socket.add(end);
    const upper = new Mesh(bone, ink), lower = new Mesh(bone, ink), bend = new Mesh(joint, ink);
    frame.add(socket, upper, lower, bend);
    if (hand) center.applyAxisAngle(forward, side * restArmSpread(id));
    else center.z = 0;
    const rest = center.add(group.userData.basePosition);
    return { start, rest, socket, upper, lower, bend, length: start.distanceTo(rest), radius: size(piece).z / 2 };
  }

  const sides = [-1, 1].map(side => {
    const arm = side < 0 ? parts.leftArm : parts.rightArm;
    const leg = side < 0 ? parts.leftLeg : parts.rightLeg;
    const shoulder = arm.userData.basePosition.clone();
    const hip = leg.userData.basePosition.clone();
    if (id === 'marker') {
      shoulder.set(side * .37, .9, 0);
      hip.set(side * .24, profile.hip, 0);
    }
    return { side, hand: chain(id === 'marker' ? leg : arm, shoulder, true, side),
      foot: chain(leg, hip, false, side) };
  });
  const state = { parts, frame, hidden, profile, sides };
  poses.set(actor, state);
  return state;
}

function connect(bone, a, b) {
  direction.subVectors(b, a);
  bone.position.lerpVectors(a, b, .5);
  bone.scale.y = direction.length();
  bone.quaternion.setFromUnitVectors(up, direction.normalize());
}

// Two equal-length bones. Clamp the wrist when the panel starts rolling
// away, then fold the elbow out or the knee forward as the body crouches.
function solve({ socket, upper, lower, bend, length }, side, hand) {
  direction.subVectors(target, anchor).clampLength(0, length);
  socket.position.copy(anchor).add(direction);
  const offset = Math.sqrt(Math.max(0, length * length - direction.lengthSq())) / 2;
  const middle = bend.position;
  if (hand) middle.set(side, -.75, -.16);
  else middle.set(side * .15, 0, 1);
  middle.projectOnPlane(direction).setLength(offset).add(anchor).addScaledVector(direction, .5);
  connect(upper, anchor, middle);
  connect(lower, middle, socket.position);
}

// Calibrate each palm once, when the actor has lined up with the van.
// The roof, glass, trim and doors are offset from the simple physics hull.
function panelOffset(root, van, x, y, reach) {
  const origin = new Vector3(x, y, 0).applyQuaternion(root.quaternion).add(root.position);
  const ray = new Raycaster(origin, forward.clone().applyQuaternion(root.quaternion), 0, reach + .18);
  const meshes = [];
  van.updateWorldMatrix(true, true);
  van.traverseVisible(m => { if (m.isMesh) meshes.push(m); });
  const hit = ray.intersectObjects(meshes, false)[0];
  return hit ? MathUtils.clamp(hit.distance - reach, -.18, .15) : 0;
}

export function animatePushPose(actor, { brace, effort, reach, headReach, handY, pitch = 0 }, van) {
  if (!actor.parts) return;
  if (poses.get(actor)?.parts !== actor.parts) resetPushPose(actor);
  const { profile, sides } = poses.get(actor) ?? bind(actor);
  const { pivot } = actor;
  // Sink into a staggered stance, then drive up and forward through the
  // hips. Leave room for Pen's cap and the raised switch on Liy's face.
  const drive = effort * brace;
  const high = handY > 1.2;
  const shift = high ? .05 * brace + .03 * drive : -.02 * brace + .085 * drive;
  const crouch = .136 * brace - .045 * drive;
  const clearance = headReach - profile.depth - shift - .035;
  // The hatch projects toward the actor as the van rolls off its roof.
  const hatch = MathUtils.smoothstep(Math.abs(pitch), 2, 2.8) * drive;
  const lean = Math.min(.057 * brace + .065 * drive, Math.atan2(clearance, 3.2 - profile.hip)) - .036 * hatch;
  pivot.rotation.set(lean, 0, 0);
  pivot.position.set(0, profile.hip * (1 - Math.cos(lean)) - crouch, shift - profile.hip * Math.sin(lean));

  for (const { side, foot, hand } of sides) {
    // Set the back foot first, keep both soles planted during the shove.
    const step = side > 0 ? MathUtils.smoothstep(brace, 0, .5) : MathUtils.smoothstep(brace, .5, 1);
    anchor.copy(foot.start).applyQuaternion(pivot.quaternion).add(pivot.position);
    target.copy(foot.rest);
    target.x += side * .065 * step;
    target.z += (side > 0 ? -.125 : .075) * step;
    target.y += .07 * Math.sin(Math.PI * step);
    solve(foot, side, false);

    anchor.copy(hand.start);
    anchor.x = MathUtils.lerp(anchor.x, side * profile.socket[0], brace);
    anchor.z = MathUtils.lerp(anchor.z, profile.socket[1], brace);
    if (high) anchor.y += .03 * brace;
    anchor.applyQuaternion(pivot.quaternion).add(pivot.position);
    const x = side * profile.grip;
    if (van && brace >= .85) hand.offset ??= panelOffset(actor.root, van, x, handY, reach);
    const surface = reach + (hand.offset ?? 0) * MathUtils.smoothstep(brace, .85, 1) - .038 * hatch;
    target.set(x, handY, Math.min(surface - hand.radius, anchor.z + hand.length));
    target.lerp(hand.rest, 1 - brace);
    solve(hand, side, true);
  }
}

export function resetPushPose(actor) {
  const state = poses.get(actor);
  if (!state) return;
  state.frame.removeFromParent();
  for (const group of state.hidden) group.visible = true;
  actor.pivot.rotation.set(0, 0, 0);
  actor.pivot.position.set(0, 0, 0);
  poses.delete(actor);
}
