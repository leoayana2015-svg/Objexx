import { Box3, CylinderGeometry, Group, Mesh, MeshLambertMaterial, Quaternion, SphereGeometry, Vector3 } from 'three';
import { riverAt } from './river-physics.js';
import { inFountain } from './fountain-basin.js';
import { floorY, LADDER, ladderPoint, poolAt, rungY } from './pool-physics.js';

const swimmers = new WeakMap();
const direction = new Vector3();
const inverse = new Quaternion();
const rotation = new Quaternion();
const mix = (a, b, t) => a + (b - a) * t;

// Use the same neutral pose when loading, walking and releasing the ladder.
export function restArmSpread(id) {
  return id === 'pen' ? -1.35 : id === 'liy' ? .245 : 0;
}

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
  // Only the rig's own meshes count. Gear and wave helpers can be hidden
  // while still attached to the hands.
  state.meshes = [parts.body, parts.leftArm, parts.rightArm, parts.leftLeg, parts.rightLeg]
    .flatMap(part => part.children.filter(child => child.isMesh));
  for (const mesh of state.meshes) if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  state.contact = new Vector3();
  swimmers.set(player, state);
  return state;
}

// Keep the imported hands and shoes intact while bending elbows and knees
// independently. Original walking and swimming limbs stay on their rig.
const bone = new CylinderGeometry(.037, .037, 1, 8);
const joint = new SphereGeometry(.038, 8, 6);
const ink = new MeshLambertMaterial({ color: 0x101018 });
const up = new Vector3(0, 1, 0);
const axis = new Vector3();
const anchor = new Vector3();
const target = new Vector3();

function bindClimber({ root, pivot, characterId }, state) {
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
    const rest = center.clone().add(tip.position);
    const from = rest.clone().applyQuaternion(group.quaternion).add(group.position)
      .applyQuaternion(pivot.quaternion).add(pivot.position);
    // Attach the shin at the ankle, leaving the toes over the rung.
    const toe = hand ? 0 : Math.max(0, center.z);
    from.z -= toe;
    const end = tip.clone();
    end.position.copy(center).negate();
    end.position.z += toe;
    const socket = new Group();
    socket.add(end);
    const a = new Mesh(bone, ink), b = new Mesh(bone, ink), bend = new Mesh(joint, ink);
    frame.add(socket, a, b, bend);
    group.visible = false;
    return {
      a, b, bend, socket, from, hand, toe, rest,
      x: group.position.x + center.x,
      sole: center.y - tip.geometry.boundingBox.min.y,
      clearance: tip.geometry.boundingBox.max.z - center.z + .12,
    };
  }
  for (const limb of state.limbs) {
    limb.hand = chain(limb.arm, true);
    limb.hand.rest.applyAxisAngle(axis.set(0, 0, 1), limb.side * restArmSpread(characterId));
    limb.foot = chain(limb.leg, false);
  }
}

function connect(mesh, a, b) {
  direction.subVectors(b, a);
  mesh.position.lerpVectors(a, b, .5);
  mesh.scale.y = direction.length();
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

function reach(link, part, pivot, mount, side) {
  const { a, b, socket, from } = link;
  anchor.copy(part.position).applyQuaternion(pivot.quaternion).add(pivot.position);
  socket.position.lerpVectors(from, target, mount);
  const middle = link.bend.position;
  if (link.hand) {
    // Keep both halves of the arm the same length. Project the elbow
    // outwards so the forearm folds beside the body as the grip comes in.
    const length = link.rest.length();
    axis.subVectors(socket.position, anchor).clampLength(0, length);
    socket.position.copy(anchor).add(axis);
    const bend = Math.sqrt(Math.max(0, length ** 2 - axis.lengthSq())) / 2;
    direction.set(side, -.35, -.25).projectOnPlane(axis).normalize();
    middle.lerpVectors(anchor, socket.position, .5).addScaledVector(direction, bend);
  } else {
    middle.lerpVectors(anchor, socket.position, .5);
    // Fold the knee as the foot comes up instead of shrinking the shin.
    const length = part.position.y - link.sole;
    const slack = Math.sqrt(Math.max(0, length * length - anchor.distanceToSquared(socket.position))) / 2;
    direction.set(side * .12, socket.position.z - anchor.z, anchor.y - socket.position.y).normalize();
    middle.addScaledVector(direction, slack);
  }
  connect(a, anchor, middle);
  connect(b, middle, socket.position);
}

function animateClimber(player, state, c) {
  const { root, pivot } = player;
  if (!state.frame) bindClimber(player, state);
  const wide = player.characterId === 'liy';
  const { mount, rung, inset, exit } = c;
  const k = Math.ceil(rung);
  const progress = k - rung;
  const swing = progress * progress * (3 - 2 * progress);
  const lift = Math.sin(Math.PI * swing);
  const weight = Math.sin(Math.PI * rung);
  rotation.setFromAxisAngle(direction.set(1, 0, 0), .06 * (1 - exit) + .12 * Math.sin(Math.PI * exit));
  pivot.quaternion.slerpQuaternions(state.entryRotation, rotation, mount);
  pivot.position.copy(state.entryOffset).multiplyScalar(1 - mount);
  pivot.position.x += .048 * weight * mount;
  // The simulated root tracks the upper rung. Carry weight between both
  // shoes until the hips move onto the deck, keeping the lower leg in reach.
  const crouch = (.4 - .1 * lift) * (1 - exit);
  pivot.position.y -= mount * crouch;
  // Lean the shoulders in to reach the rungs without stretching the arms.
  pivot.position.z += (wide ? .06 : .14) * mount * (1 - exit);
  const y = root.position.y;
  for (const { side, arm, leg, hand, foot } of state.limbs) {
    // The supporting shoe and the opposite hand stay on fixed rungs.
    const planted = side === (k % 2 ? -1 : 1);
    const next = Math.min(k + 1, LADDER.count - 1);
    const step = planted ? k : mix(next, k - 1, swing);
    // Liy can grasp the uprights. Narrower characters pull on the
    // horizontal rungs and release each hand as it clears the top step.
    const grip = (planted ? k - 1 - 2 * swing : k - 2) - (wide ? .5 : 0);
    const release = wide ? (exit - .24) / .56 : -grip;
    const letGo = Math.min(1, Math.max(0, release));
    target.set(
      side * (wide ? LADDER.halfWidth + .08 : .37),
      Math.min(wide ? 1.38 : LADDER.top, rungY(grip)) - y,
      inset - LADDER.inset - (planted ? .12 * lift : 0) +
        (wide ? .22 * Math.max(0, Math.min(1, -grip - 1)) : 0),
    );
    direction.copy(hand.rest).add(arm.position).applyQuaternion(pivot.quaternion).add(pivot.position);
    if (!wide) {
      // Balance with bent arms while stepping onto the deck.
      direction.y += .19 * (1 - exit);
      direction.z += .26 * (1 - exit);
    }
    target.lerp(direction, letGo * letGo * (3 - 2 * letGo));
    if (wide) {
      // Lift the forearms out over the curved handles before lowering them.
      const arc = Math.sin(Math.PI * Math.max(0, (exit - .25) / .75));
      target.x += side * .35 * arc;
      target.y += .4 * arc;
      target.z += .24 * arc;
    }
    reach(hand, arm, pivot, mount, side);

    // Draw the toes back on the upswing. Lift the lower shoe to the top
    // step before carrying it forward over the deck.
    const lead = side < 0 ? Math.min(1, exit / .19) : 0;
    const forward = side < 0
      ? Math.min(1, Math.max(0, (exit - .19) / .72))
      : Math.max(0, (exit - .33) / .67);
    const rungZ = inset - LADDER.inset - foot.toe - .04;
    // The root moves beyond the curved handrails. Plant each foot
    // under its own hip at the end of that path, without sliding on deck.
    const deckZ = leg.position.z + LADDER.travel * (1 - exit);
    const stance = Math.max(-.4, Math.min(.4, foot.x));
    target.set(
      mix(stance, foot.x, forward),
      (rungY(step) + lead * LADDER.pitch + LADDER.thickness / 2) * (1 - forward) +
        foot.sole - y + .37 * Math.sin(Math.PI * forward),
      mix(rungZ, deckZ, forward) - foot.clearance * (planted ? 0 : lift) - .2 * Math.sin(Math.PI * lead),
    );
    reach(foot, leg, pivot, mount, side);
  }
  // Turning to face the ladder can sweep the head through the wall before
  // the torso is upright. Move the linked limbs with it until the first grip.
  state.frame.position.set(0, 0, 0);
  if (mount < 1) {
    pivot.updateWorldMatrix(true, true);
    bounds.setFromObject(state.frame).expandByObject(state.parts.body);
    basinOffset(c.pool ?? player.swim.pool, direction.set(0, 0, 0));
    direction.applyQuaternion(inverse.copy(root.quaternion).invert());
    pivot.position.add(direction);
    state.frame.position.copy(direction);
  }
}

const bounds = new Box3(), piece = new Box3();

function basinOffset(pool, offset) {
  const { x, z, w, d } = pool;
  if (pool.oil) {
    // Project the pose onto the radial axis. A diver's feet can trail
    // much farther behind them than the steering point.
    const dx = (bounds.max.x + bounds.min.x)/2-x, dz = (bounds.max.z + bounds.min.z)/2-z;
    const r = Math.hypot(dx,dz) || 1;
    const half = (Math.abs(dx)*(bounds.max.x-bounds.min.x) + Math.abs(dz)*(bounds.max.z-bounds.min.z)) / (2*r);
    const shift = Math.max(pool.core+half-r, Math.min(pool.radius-half-r,0));
    offset.set(dx*shift/r, Math.max(0,floorY(pool)-bounds.min.y), dz*shift/r);
    return;
  }
  offset.set(
    Math.max(x - w * .4 - bounds.min.x, Math.min(x + w * .4 - bounds.max.x, offset.x)),
    Math.max(0, floorY(pool) - bounds.min.y),
    Math.max(z - d * .4 - bounds.min.z, Math.min(z + d * .4 - bounds.max.z, offset.z)),
  );
}

// A horizontal dive reaches much farther than the walking collider. Keep the
// animated body, hands and feet inside the basin without moving the point used
// for steering, ladder grabs and wall exits. Ladder mounts use the last pose.
function fitSwimmer({ root, pivot, swim }, { meshes, contact }, dt, pool) {
  if (!pool || swim?.entry) return;
  if (swim?.climb) {
    // Release the wall smoothly as the swimmer pulls up onto the deck.
    direction.copy(contact).multiplyScalar(Math.max(0, 1 - 2 * swim.climb.t));
  } else {
    pivot.updateWorldMatrix(true, true);
    bounds.makeEmpty();
    for (const mesh of meshes) {
      bounds.union(piece.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld));
    }
    // Let strokes push away from the wall immediately, then glide back.
    basinOffset(pool, contact.multiplyScalar(Math.exp(-10 * dt)));
    direction.copy(contact);
  }
  pivot.position.add(direction.applyQuaternion(inverse.copy(root.quaternion).invert()));
}

export function animateSwimmer(rigPlayer, dt, clock, speed, diving, pool = rigPlayer.swim?.pool) {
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
  fitSwimmer(rigPlayer, state, dt, pool);
  rigPlayer.waveTime = Math.max(0, (rigPlayer.waveTime || 0) - dt);
  if (state.parts.waveHelper) state.parts.waveHelper.visible = false;
}

// The relay already sends full-precision position, yaw and speed. A ladder
// locks all three to the rails while the swimmer advances one rung at a time.
// Require that exact lock underwater before following the climb onto dry land.
export function animateRemoteSwimmer(remote, dt, clock, plan) {
  const { root, targetPosition: goal, targetRotationY: yaw, speed } = remote;
  const wet = goal.y < -.16;
  const previous = swimmers.get(remote)?.remoteClimb;
  if (!wet && !previous) return false;
  const pool = previous?.pool ?? (plan && poolAt(plan, goal));
  if (pool && remote.parts && !speed) {
    const ladder = previous?.ladder ?? ladderPoint(pool);
    const { x, z, inwardX: ix, inwardZ: iz } = ladder;
    const along = p => (p.x - x) * ix + (p.z - z) * iz;
    const sideways = (goal.x - x) * iz - (goal.z - z) * ix;
    // Mirror climbLadder in pool-physics.js. The body is .52 behind
    // the rungs, then moves past both handles onto the deck.
    const onRails = LADDER.inset + .52;
    const overDeck = onRails - along(goal);
    const aligned = Math.abs(sideways) < .001 && Math.abs(Math.atan2(-ix, -iz) - yaw) < .001;
    const onPath = previous
      ? overDeck >= -.001 && overDeck <= LADDER.travel + .001 && goal.y < .95
      : Math.abs(overDeck) < .001 && goal.y >= rungY(LADDER.count - 1);
    const onDeck = overDeck > LADDER.travel - .01 && along(root.position) < onRails - LADDER.travel + .08;
    if (aligned && onPath && !onDeck) {
      const state = swimmers.get(remote) ?? beginSwim(remote, clock);
      const c = state.remoteClimb ??= { pool, ladder, mount: 0 };
      c.mount = Math.min(1, c.mount + dt / .16);
      // Use the same smoothed position as the observer's model so a late
      // network packet can't advance a hand before the body gets there.
      c.exit = overDeck > .001 ? Math.min(1, Math.max(0, (onRails - along(root.position)) / LADDER.travel)) : 0;
      c.inset = onRails - LADDER.travel * c.exit;
      c.rung = Math.min(LADDER.count - 1, Math.max(0, (LADDER.top + .095 - root.position.y) / LADDER.pitch));
      if (c.exit > .001) c.rung = 0;
      if (c.mount === 1) {
        root.rotation.y = yaw;
        root.position.x = x + ix * c.inset;
        root.position.z = z + iz * c.inset;
      }
      animateClimber(remote, state, c);
      return true;
    }
  }
  if (previous) resetSwimPose(remote);
  if (wet) {
    const basin = inFountain(plan?.fountain, goal) ? plan.fountain :
      plan && (poolAt(plan, root.position) ?? riverAt(plan, root.position, goal.y < -2.45));
    animateSwimmer(remote, dt, clock, speed, goal.y < -2.45, basin);
  }
  return wet;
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
  for (const { arm, leg, side } of state.limbs) {
    if (state.frame) arm.visible = leg.visible = true;
    arm.position.copy(arm.userData.basePosition);
    arm.rotation.set(0, 0, side * restArmSpread(rigPlayer.characterId));
    leg.rotation.set(0, 0, 0);
  }
  rigPlayer.pivot.rotation.set(0, 0, 0);
  rigPlayer.pivot.position.set(0, 0, 0);
  swimmers.delete(rigPlayer);
}
