// Speeds are in world units per second. The imported van is about nine units long.
export const FORWARD_LIMIT = 42;
export const REVERSE_LIMIT = 4.5;
const rollingResistance = 2.8;
const cornerSpeed = 18;

// Strong pull from a standstill, then progressively less force as engine
// power becomes the limiting factor. At full speed, drag balances the engine.
const enginePull = (speed) => 28 / (1 + speed / 15);
const airDrag = (enginePull(FORWARD_LIMIT) - rollingResistance) / FORWARD_LIMIT ** 2;
const resistance = (speed) => rollingResistance + airDrag * speed ** 2;
const cornerDrag = enginePull(cornerSpeed) - resistance(cornerSpeed);

export function stepVanSpeed(speed, throttle, steering, dt) {
  const direction = Math.sign(speed || throttle);
  const pace = Math.abs(speed);
  const pedal = throttle * direction;
  let force = 0;

  if (pedal < 0) {
    // The opposite pedal brakes first. Holding it after stopping changes gear.
    force = 23 * pedal;
  } else if (direction < 0) {
    force = pedal * (rollingResistance + 9 - 2 * pace);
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
  // Above city turning speeds, cap yaw at 2 rad/s while the van slows.
  return Math.min(lock, Math.atan2(2 * wheelBase, Math.abs(speed)));
}
