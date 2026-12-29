// Speeds are in world units per second. The imported van is about nine units long.
export const FORWARD_LIMIT = 42;
export const REVERSE_LIMIT = 10;
// Move both ends inward equally, keeping the van centered on its collision box.
// The short van has the same hood, wheel size and rear overhang as the Supervan.
export const axleInset = pink => pink ? 1.435 : 0;
export const vanHalfLength = pink => 4.55 - axleInset(pink);
export const vanDoorZ = pink => 1.5 - axleInset(pink);
export const vanWheelBase = pink => 5.695318 - 2 * axleInset(pink);
export const vanRearAxle = pink => -3.020791 + axleInset(pink);

const rollingResistance = 2.8;
const cornerSpeed = 18;

// Strong pull from a standstill, then progressively less force as engine
// power becomes the limiting factor. At full speed, drag balances the engine.
const enginePull = (speed) => 28 / (1 + speed / 15);
const airDrag = (enginePull(FORWARD_LIMIT) - rollingResistance) / FORWARD_LIMIT ** 2;
const resistance = (speed) => rollingResistance + airDrag * speed ** 2;
const cornerDrag = enginePull(cornerSpeed) - resistance(cornerSpeed);

export function stepVanSpeed(speed, throttle, steering, dt, handbrake = false) {
  const direction = Math.sign(speed || throttle);
  const pace = Math.abs(speed);
  if (handbrake) {
    // Locked rears stop either gear. Throttle can carry a fast slide for
    // longer, but cannot start or reverse the van against the handbrake.
    const pull = Math.max(0, throttle) * Math.max(0, Math.min(1, (speed - 7) / 9));
    const braking = throttle < 0 && speed > 0 ? 28 : 23 - 6 * pull;
    return pace > braking * dt ? direction * (pace - braking * dt) : 0;
  }
  const pedal = throttle * direction;
  let force = 0;

  if (pedal < 0) {
    // The opposite pedal brakes first. Holding it after stopping changes gear.
    force = 23 * pedal;
  } else if (direction < 0) {
    // A lower gear pulls promptly from rest while leaving room for
    // precise parking with a light trigger.
    force = pedal * (resistance(REVERSE_LIMIT) + 17 * (1 - pace / REVERSE_LIMIT));
  } else {
    force = pedal * enginePull(pace);
  }

  // Tight turns scrub speed. A small steering correction on a straight
  // costs very little, and full lock settles near the old intersection speed.
  const scrub = steering ** 2 * Math.min(19, cornerDrag * (pace / cornerSpeed) ** 2);
  const acceleration = Math.max(-30, force - resistance(pace) - scrub);
  const limit = direction < 0 ? REVERSE_LIMIT : FORWARD_LIMIT;
  const next = Math.min(limit, pace + acceleration * dt);
  return next > 0 ? direction * next : 0;
}

export function vanSteeringLimit(speed, wheelBase) {
  const t = Math.min(1, Math.abs(speed) / cornerSpeed);
  const lock = 0.68 - 0.14 * t * t * (3 - 2 * t);
  // Above city turning speeds, limit lateral acceleration on fast roads.
  return Math.min(lock, Math.atan2(43 * wheelBase, speed * speed));
}

// Front wheels take time to turn. Small stick deflections are gentler than
// full lock. Releasing the stick lets the rack return to center.
export function stepSteering(angle, input, speed, wheelBase, dt) {
  const lock = vanSteeringLimit(speed, wheelBase);
  const target = -input * (0.64 + 0.36 * Math.abs(input)) * lock;
  const returning = angle * target <= 0 || Math.abs(target) < Math.abs(angle);
  const rate = 5;
  const change = (target - angle) * (1 - Math.exp(-(returning ? 12.25 : 12) * dt));
  return angle + Math.max(-rate * dt, Math.min(rate * dt, change));
}

// Slip is the angle between the van body and the path of the rear tires.
// Let the tail swing out as the brake locks, then let the tires catch up
// to the current heading on release without snapping the nose back.
export function stepVanTurn(van, dt) {
  const { handbrake, speed, wheelBase, steeringVisual, slip } = van;
  const rate = speed / wheelBase * Math.tan(steeringVisual);
  if (!slip && !handbrake) return rate * dt;
  const steer = steeringVisual / vanSteeringLimit(speed, wheelBase);
  const corner = Math.max(0, Math.min(1, (Math.abs(steer) - .35) / .65));
  const pace = Math.max(0, Math.min(1, (speed - 10) / 9));
  const target = handbrake ? .66 * Math.sign(steer) * corner * pace : 0;
  const response = target * slip < 0 ? 11 : handbrake ? 6.5 : 8;
  van.slip = target + (slip - target) * Math.exp(-response * dt);
  if (speed < 5 || Math.abs(van.slip) < .0005) van.slip = 0;
  const swing = van.slip - slip;
  const oversteer = swing * van.slip > 0 ? .85 * swing : 0;
  return rate * dt * (1 + .48 * Math.abs(van.slip)) + oversteer;
}

// Test both rectangles' axes. A van cutting across a junction has empty
// space near the corners of its axis-aligned bounding box.
export function vanContact(position, heading, box, width = 2.3, length = 4.55) {
  const dx = position.x - box.x, dz = position.z - box.z;
  const bx = box.halfX, bz = box.halfZ;
  const rotation = box.rotation || 0;
  const radius = Math.sqrt(width * width + length * length);
  if (rotation === 0 && (Math.abs(dx) > bx + radius || Math.abs(dz) > bz + radius)) return;
  const c = Math.cos(heading), s = Math.sin(heading);
  const u = Math.cos(rotation), v = Math.sin(rotation);
  const a = Math.abs(c*u+s*v), b = Math.abs(s*u-c*v);
  const x = dx*u-dz*v, z = dx*v+dz*u;
  const right = dx*c-dz*s, front = dx*s+dz*c;
  const px = bx + width*a + length*b - Math.abs(x);
  const pz = bz + width*b + length*a - Math.abs(z);
  const pr = width + bx*a + bz*b - Math.abs(right);
  const pf = length + bx*b + bz*a - Math.abs(front);
  const depth = Math.min(px,pz,pr,pf);
  if (depth <= 1e-7) return;
  if (depth === px) return { x: x < 0 ? -u : u, z: x < 0 ? v : -v, depth };
  if (depth === pz) return { x: z < 0 ? -v : v, z: z < 0 ? -u : u, depth };
  if (depth === pr) return { x: right < 0 ? -c : c, z: right < 0 ? s : -s, depth };
  return { x: front < 0 ? -s : s, z: front < 0 ? -c : c, depth };
}
