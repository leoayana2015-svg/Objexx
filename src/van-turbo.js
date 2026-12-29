import { FORWARD_LIMIT, stepVanSpeed, vanSteeringLimit, vanWheelBase } from './supervan.js';

export const TURBO_LIMIT = 60;
const burnSeconds = 3;
const rechargeSeconds = 8;
const delaySeconds = 1;
const restartCharge = .25;

export function createTurbo() {
  return { charge: 1, active: false, cooldown: 0, depleted: false, waitRelease: false };
}

// Keep one reservoir across seat changes. Rest it while the Supervan is
// parked or floating, including time spent on foot or driving a pink van.
export function restTurbo(turbo, dt, held = false) {
  turbo.active = false;
  if (!held) turbo.waitRelease = false;
  const recharge = Math.max(0, dt - turbo.cooldown);
  turbo.cooldown = Math.max(0, turbo.cooldown - dt);
  turbo.charge = Math.min(1, turbo.charge + recharge / rechargeSeconds);
  // Avoid an extra frame at the threshold after many small simulation steps.
  if (turbo.charge > 1 - 1e-9) turbo.charge = 1;
  if (turbo.charge >= restartCharge - 1e-9) turbo.depleted = false;
}

function straight(van, steering) {
  // Wait for the rack and the rear tires to straighten after a hard turn.
  const lock = vanSteeringLimit(van.speed, vanWheelBase(false));
  return Math.abs(steering) <= .32 && Math.abs(van.steeringVisual || 0) <= .4 * lock &&
    !van.handbrake && Math.abs(van.slip || 0) <= .05;
}

export function stepTurbo(turbo, van, throttle, steering, held, dt) {
  const eligible = !van.pink && van.occupied !== false && !van.floating && !van.sinking && !van.rollover;
  const firing = eligible && held && !turbo.depleted && !turbo.waitRelease &&
    throttle >= .75 && van.speed >= 0 && straight(van, steering);
  const burn = firing ? Math.min(dt, turbo.charge * burnSeconds) : 0;
  if (burn > 0) {
    turbo.active = true;
    turbo.cooldown = delaySeconds;
    turbo.charge -= burn / burnSeconds;
    if (turbo.charge < 1e-9) {
      // A held button shouldn't spend every trickle of new charge.
      turbo.charge = 0;
      turbo.depleted = turbo.waitRelease = true;
      restTurbo(turbo, dt - burn, true);
    }
  } else {
    restTurbo(turbo, dt, held);
  }

  // The ordinary model caps speed at 42. Apply its throttle, braking and
  // corner forces there, then carry the extra momentum with its own drag.
  // This lets the van coast back down even after a sharp turn cancels boost.
  const excess = van.pink ? 0 : Math.max(0, van.speed - FORWARD_LIMIT);
  const normal = stepVanSpeed(van.speed - excess, throttle, steering, dt, van.handbrake);
  const drag = .45 * excess * dt + 3 * (dt - burn);
  const extra = Math.max(0, excess - drag) + 18 * throttle * burn;
  return Math.min(TURBO_LIMIT, normal + extra);
}
