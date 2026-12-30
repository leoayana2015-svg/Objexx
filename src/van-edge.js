import { poolEdge, WATER_Y } from './pool-physics.js';
import { vanRearAxle, vanWheelBase } from './supervan.js';

const road = .08;
const track = 3.104; // Distance between tire centers on both versions of the model.
export const pinkWheelReach = Math.hypot(vanRearAxle(true), track / 2);
const smooth = t => t >= 1 ? 1 : t * t * (3 - 2 * t);

// A tire starts to drop as its contact patch clears the coping. The first
// part follows the tire around the lip, then the unsupported end tips down
// until the underside rests on the edge. Measure in world space so a grazing
// turn, a reverse approach and a stop halfway over the edge all work alike.
export function vanEdgePose(position, heading, pink, waterAt) {
  const c = Math.cos(heading), s = Math.sin(heading);
  const base = vanWheelBase(pink), rear = vanRearAxle(pink), front = rear + base;
  function drop(x, z) {
    const at = { x: position.x + c*x + s*z, z: position.z - s*x + c*z };
    const water = waterAt(at);
    if (!water) return 0;
    const depth = Math.max(0, poolEdge(water, at).distance);
    return .36 * smooth(depth / .72) + .61 * smooth(depth / 2.7);
  }
  let fl = drop(track/2, front), fr = drop(-track/2, front);
  let rl = drop(track/2, rear), rr = drop(-track/2, rear);
  if (!(fl || fr || rl || rr)) return null;

  // Three tires on dry ground resist a single unsupported corner. Limit
  // unequal diagonal travel to the suspension's .10 units at each wheel.
  const diagonal = fl + rr - fr - rl;
  if (diagonal > .4) {
    const scale = (fr + rl + .4) / (fl + rr);
    fl *= scale;
    rr *= scale;
  } else if (diagonal < -.4) {
    const scale = (fl + rr + .4) / (fr + rl);
    fr *= scale;
    rl *= scale;
  }
  // Fit a plane through the axle and side midpoints. The mesh origin is
  // ahead of the midpoint. Positive local X is left and +Z is forward.
  const slope = (fl + fr - rl - rr) / (2 * base);
  const pitch = Math.asin(slope);
  const roll = Math.asin((fr + rr - fl - rl) / (2 * track * Math.cos(pitch)));
  const height = road - (rl + rr)/2 + rear * slope;
  const twist = (fl + rr - fr - rl) / 4;
  const submerged = drop => Math.max(0, drop + WATER_Y - road);
  const drag = .6 * (submerged(fl) + submerged(fr) + submerged(rl) + submerged(rr));
  return { height, pitch, roll, twist, drag };
}

export function supportVanAtEdge(root, heading, pink, waterAt) {
  const pose = vanEdgePose(root.position, heading, pink, waterAt);
  root.position.y = pose?.height ?? road;
  root.rotation.set(pose?.pitch ?? 0, heading, pose?.roll ?? 0, 'YXZ');
  root.userData.edge = pose;
  return pose;
}

// Moving between maps or recovering after a sink can reset the rig
// without another road step. A level or waterborne van has no edge load.
export function edgeSupport({ root, rollover, floating, sinking }) {
  return root && !rollover && !floating && !sinking &&
    (root.rotation.x || root.rotation.z) && root.userData.edge;
}

// The diagonal remainder belongs to the individual springs, not a twist
// in the body. Keep all three supported tires on the deck at a corner.
export function fitEdgeSuspension(van) {
  const edge = edgeSupport(van);
  const up = edge ? Math.cos(edge.pitch) * Math.cos(edge.roll) : 1;
  const twist = edge ? edge.twist : 0;
  for (const wheel of van.wheelRigs) {
    const p = wheel.steeringPivot.position;
    wheel.restY ??= p.y;
    p.y = (wheel.restY + (wheel.front === (wheel.centerX > 0) ? -twist : twist)) / up;
  }
}
