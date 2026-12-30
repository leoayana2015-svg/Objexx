import { CylinderGeometry, Mesh, MeshLambertMaterial } from 'three';
import { bindMarkerArm, resetSwimPose } from './swim-pose.js';

const poses = new WeakMap();
const thigh = new CylinderGeometry(.038, .038, .76, 8).rotateX(Math.PI / 2);
const ink = new MeshLambertMaterial({ color: 0x0c0c12 });

// Two seats per bench. A sitter's position lies inside the solid bench, so
// peers can recognize this exact point from the existing position relay.
function findSeat(plazas, position, distance, peers) {
  if (!plazas) return;
  let best;
  for (const site of plazas) {
    if (Math.abs(position.x - site.x) > 18 || Math.abs(position.z - site.z) > 18) continue;
    for (const seat of site.seats) {
      // A double bench can be boarded from the aisle. Remote poses still
      // match the exact cushion coordinates, even when both spots are taken.
      const dx = Math.abs(position.x - seat.x);
      const reach = peers && seat.accessX != null ? Math.min(dx, Math.abs(position.x - seat.accessX)) : dx;
      const gap = Math.hypot(reach, position.z - seat.z);
      if (gap >= distance) continue;
      if (peers && [...peers.values()].some(p => p.root.visible &&
          Math.hypot(p.targetPosition.x - seat.x, p.targetPosition.z - seat.z) < .2)) continue;
      distance = gap;
      best = seat;
    }
  }
  return best;
}

function pose(actor, seat) {
  if (!actor.parts) return;
  const { parts, characterId: id, pivot } = actor;
  const moved = [], knees = [];
  const base = id === 'pen' ? .52 : id === 'marker' ? .58 : .74;
  const height = seat.cushion ?? .9;
  pivot.position.set(0, height - base, id === 'liy' ? .13 : 0);
  pivot.rotation.set(0, 0, 0);
  if (parts.waveHelper) parts.waveHelper.visible = false;
  for (const side of [-1, 1]) {
    const { leftLeg, rightLeg, leftArm, rightArm } = parts;
    const arm = side < 0 ? leftArm : rightArm;
    const leg = side < 0 ? leftLeg : rightLeg;
    arm.position.copy(arm.userData.basePosition);
    if (id === 'marker') bindMarkerArm(arm, leg, moved);
    if (id === 'pen') arm.rotation.set(-.73, -side * .12, -side * 1.29);
    else arm.rotation.set(id === 'marker' ? -1.36 : -1.17, -side * .38, 0, 'YXZ');
    // Keep the original shins and shoes upright and bend at the knee.
    const knee = new Mesh(thigh, ink);
    knee.position.copy(leg.userData.basePosition);
    knee.position.y = height + .06 - pivot.position.y;
    knee.position.z += .38;
    pivot.add(knee);
    knees.push(knee);
    leg.position.copy(leg.userData.basePosition);
    leg.position.y = knee.position.y;
    leg.position.z += .76;
    leg.rotation.set(-.1, 0, 0);
  }
  poses.set(actor, { seat, moved, knees });
}

export function isSeated(actor) {
  return poses.has(actor);
}

export function standUp(actor, stepAway = false) {
  const state = poses.get(actor);
  if (!state) return;
  for (const { mesh, leg, position } of state.moved) {
    leg.add(mesh);
    mesh.position.copy(position);
  }
  for (const knee of state.knees) knee.removeFromParent();
  const { leftLeg, rightLeg, leftArm, rightArm } = actor.parts;
  for (const part of [leftLeg, rightLeg, leftArm, rightArm]) {
    part.position.copy(part.userData.basePosition);
    part.rotation.set(0, 0, 0, 'XYZ');
  }
  actor.pivot.position.set(0, 0, 0);
  if (stepAway) {
    const { x, z, yaw } = state.seat;
    if (state.seat.aisle != null) actor.root.position.set(state.seat.aisle, 0, z);
    else actor.root.position.set(x + 1.6 * Math.sin(yaw), 0, z + 1.6 * Math.cos(yaw));
  }
  poses.delete(actor);
}

export function benchAction(actor, plazas, peers, use = false) {
  if (poses.has(actor)) {
    if (use) standUp(actor, true);
    return 'stand up';
  }
  if (!actor.grounded || !actor.loaded || actor.swim) return '';
  const seat = findSeat(plazas, actor.root.position, 2.35, peers);
  if (!seat) return '';
  if (use) {
    actor.root.position.set(seat.x, 0, seat.z);
    actor.root.rotation.y = seat.yaw;
    actor.velocity.set(0, 0, 0);
    actor.jumpQueued = false;
    pose(actor, seat);
  }
  return 'sit down';
}

export function remainSeated(actor, moving) {
  if (!poses.has(actor)) return false;
  if (!moving && !actor.jumpQueued) return true;
  standUp(actor, true);
  return false;
}

// A seat normally becomes unavailable as soon as a friend sits. For two
// simultaneous claims both clients must agree on the same tie-break.
export function yieldContestedSeat(actor, localId, peer) {
  const seat = poses.get(actor)?.seat;
  if (!seat || !localId || peer.id >= localId) return false;
  const { x, y, z } = peer.targetPosition;
  if (Math.abs(y) >= .01 || Math.hypot(x - seat.x, z - seat.z) >= .04) return false;
  standUp(actor, true);
  return true;
}

export function seatedPeer(remote, plazas, cabinRows) {
  const sites = cabinRows ?? ((remote.placeId === 'yoyle' || remote.placeId === 'city') && !remote.insideHouseId ? plazas : null);
  const seat = Math.abs(remote.targetPosition.y) < .01 && findSeat(sites, remote.targetPosition, .04);
  if (poses.has(remote) && poses.get(remote).seat !== seat) standUp(remote);
  if (!seat || !remote.parts) return false;
  if (!poses.has(remote)) {
    resetSwimPose(remote);
    pose(remote, seat);
  }
  return true;
}
