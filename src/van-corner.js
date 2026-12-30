import { FORWARD_LIMIT, vanWheelBase } from './supervan.js';

// The vans share a front profile. Roll around the outside tire until either
// the inside wheels or the mirror meets the road. Dimensions come from
// the wheel, roof and mirror bounds of the existing mesh.
const halfTrack = 1.805;
const center = 1.7;
const inertia = 2.1 + center ** 2 + halfTrack ** 2;
const gravity = 23;
const balance = Math.atan2(halfTrack, center);
export const SIDE_REST = Math.atan2(2.253, 2.261 - halfTrack);

// The Supervan's suspension has a little extra travel during a boosted
// slide. Let it unwind with the drift or as the excess speed bleeds away.
export function cornerRollLimit(van) {
  if (van.pink) return .115;
  const boost = Math.min(1, Math.max(0, (van.speed - FORWARD_LIMIT) / 9));
  const drift = Math.min(1, Math.abs(van.slip ?? 0) / .38);
  return .045 + .075 * boost * drift;
}

function cornerLoad(van, rolling) {
  const { speed, wheelBase, steeringVisual, handbrake, slip = 0 } = van;
  const demand = speed * speed * Math.tan(steeringVisual) / wheelBase;
  const lateral = Math.max(-43, Math.min(43, demand));
  if (van.pink) {
    const grip = handbrake || Math.abs(slip) > .08 ? 0 : Math.min(1, (Math.max(0, speed) / 35) ** 2);
    return lateral * grip;
  }

  // Only an extreme drift can trip the Supervan over its outside tires.
  // At full boost and full lock the rear tires reach ~24 units/s sideways
  // after almost half a second. Ordinary slides never load them that hard.
  // Once lifted, unwind the load continuously as the driver straightens.
  if (!handbrake || speed <= 0 || lateral * slip <= 0) return 0;
  const load = speed * Math.abs(Math.sin(slip)) / 23.75;
  if (!rolling && (speed <= FORWARD_LIMIT || load < 1)) return 0;
  return lateral * Math.min(1, load * load);
}

export function stepCornerRoll(previous, van, dt) {
  if (van.floating || van.sinking) return null;
  if (previous?.settled) return previous;
  const lateral = cornerLoad(van, !!previous);
  if (!previous && Math.abs(lateral) * center <= gravity * halfTrack) return null;
  const body = previous ?? { side: Math.sign(lateral), angle: 0, angularSpeed: 0 };
  const { side } = body;
  let tilt = side * body.angle;
  body.frontImpact = body.rearImpact = 0;
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    // Once the mass passes the contact patch the van slides on its side.
    // Until then straightening or countersteering can bring it back down.
    const arm = halfTrack * Math.cos(tilt) - center * Math.sin(tilt);
    const height = center * Math.cos(tilt) + halfTrack * Math.sin(tilt);
    const turn = arm > 0 ? lateral * side : 0;
    body.angularSpeed += ((turn * height - gravity * arm) / inertia - .55 * body.angularSpeed) * h;
    tilt += body.angularSpeed * h;
    if (tilt <= 0) {
      body.frontImpact = body.rearImpact = -body.angularSpeed * halfTrack;
      body.angularSpeed = tilt = 0;
      break;
    }
    if (tilt >= SIDE_REST) {
      tilt = SIDE_REST;
      body.angularSpeed *= -.19;
      if (Math.abs(body.angularSpeed) < .09) {
        body.angularSpeed = 0;
        break;
      }
    }
  }
  body.settled = tilt === 0 || (tilt === SIDE_REST && !body.angularSpeed && !van.speed);
  return updateProfile(body, tilt);
}

// A passenger receives the driver's signed angle instead of simulating
// the same tire forces again. Keep both collision profiles identical.
export function cornerBody(angle, settled = false) {
  return updateProfile({ side: Math.sign(angle), angularSpeed: 0, frontImpact: 0, rearImpact: 0, settled },
    Math.abs(angle));
}

function updateProfile(body, tilt) {
  const { side } = body;
  body.angle = side * tilt;
  body.offset = -side * halfTrack * (1 - Math.cos(tilt));
  body.sideCenter = -center * Math.sin(body.angle);
  // Enclose the tire, mirror and rounded roof about the moving center.
  const c = Math.cos(tilt), s = Math.sin(tilt);
  body.halfWidth = Math.max(halfTrack*c + center*s, 2.3*c + .78*s, 1.3*c + 2.01*s);
  body.overturned = tilt >= balance;
  body.frontGrounded = !body.overturned;
  return body;
}

// At high bank angles the rounded edge of a turned front tire can stick
// out past the sidewall. Lift the nose about the rear tire, then allow
// the body to roll a little farther until the mirror supports it again.
export function sideSupport(body, steer, wheelBase, rearZ) {
  const turn = steer * body.side;
  const sin = Math.sin(turn), cos = Math.cos(turn);
  // The long van moves the two axles, bumpers and mirrors out together.
  const extension = (wheelBase - vanWheelBase(true)) / 2;
  const bumperZ = 2.99 + extension, mirrorZ = 1.324 + extension;
  let bank = Math.abs(body.angle), slope = 0, depth;
  // Model the tread as a cylinder with a .07 rounded shoulder. Steering
  // changes both the front contact and which rear point touches the road.
  for (let i = 0; i < 4; i++) {
    const s = Math.sin(bank), c = Math.cos(bank);
    const radial = Math.hypot(c, s * sin + slope * cos);
    const tread = Math.abs(s * cos - slope * sin);
    const front = 1.55*s + .18*tread + .51*radial + .07*Math.hypot(1, slope) - .58*c;
    const rear = halfTrack * s;
    const bumper = 1.86*s - .65*c;
    slope = Math.max(0, Math.min((front - rear) / wheelBase,
      (front - bumper) / (wheelBase + rearZ + bumperZ)));
    depth = Math.max(rear - rearZ * slope, bumper + bumperZ * slope);
    const mirrorLift = depth - rear + mirrorZ * slope;
    bank = Math.abs(body.angle) + mirrorLift / Math.hypot(2.253, 2.261 - halfTrack);
  }
  const pitch = -Math.atan(slope);
  return { pitch, height: .08 + depth * Math.cos(pitch), angle: bank * body.side };
}
