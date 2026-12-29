import { vanRearAxle, vanWheelBase } from './supervan.js';

export function createLandingSprings() {
  return {
    front: { travel: 0, speed: 0 }, rear: { travel: 0, speed: 0 },
    heave: 0, pitch: 0,
  };
}

// Positive travel compresses the body toward the tire. A touchdown gives the
// sprung mass part of the incoming speed. Integrate the damped oscillator
// exactly between impulses so the bounce lasts the same time at any FPS.
function stepAxle(axle, impact, dt) {
  if (impact > 1) axle.speed = Math.min(4, axle.speed + (impact - 1) * .56);
  const { travel, speed } = axle;
  if (!travel && !speed) return;
  const decay = 7, frequency = 16;
  const envelope = Math.exp(-decay * dt);
  const c = envelope * Math.cos(frequency * dt);
  const s = envelope * Math.sin(frequency * dt) / frequency;
  axle.travel = c * travel + s * (speed + decay * travel);
  axle.speed = c * speed - s * (decay * speed + (frequency ** 2 + decay ** 2) * travel);
  if (axle.travel > .15) {
    axle.travel = .15;
    axle.speed = Math.min(0, axle.speed);
  }
  if (Math.abs(axle.travel) < .0001 && Math.abs(axle.speed) < .001) axle.travel = axle.speed = 0;
}

export function stepLandingSprings(springs, roll, dt) {
  stepAxle(springs.front, roll?.frontImpact, dt);
  stepAxle(springs.rear, roll?.rearImpact, dt);
  // The origin lies slightly ahead of the midpoint of the short wheelbase.
  const slope = (springs.front.travel - springs.rear.travel) / vanWheelBase(true);
  springs.pitch = Math.asin(slope);
  springs.heave = vanRearAxle(true) * slope - springs.rear.travel;
}
