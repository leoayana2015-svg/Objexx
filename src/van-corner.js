// Front view of the short van. Roll around the outside tire until either
// the inside wheels or the mirror meets the road. Dimensions come from
// the wheel, roof and mirror bounds of the existing mesh.
const halfTrack = 1.805;
const center = 1.7;
const inertia = 2.1 + center ** 2 + halfTrack ** 2;
const gravity = 23;
const balance = Math.atan2(halfTrack, center);
const sideRest = Math.atan2(2.253, 2.261 - halfTrack);

export function stepCornerRoll(previous, van, dt) {
  if (!van.pink || van.floating || van.sinking) return null;
  if (previous?.settled) return previous;
  const { speed, wheelBase, steeringVisual, handbrake, slip } = van;
  // The ordinary handling model limits yaw at high speed. Use the actual
  // rack angle and reduce load transfer for sliding tires and slow turns.
  const demand = speed * speed * Math.tan(steeringVisual) / wheelBase;
  const grip = handbrake || Math.abs(slip) > .08 ? 0 : Math.min(1, (Math.max(0, speed) / 35) ** 2);
  const lateral = Math.max(-43, Math.min(43, demand)) * grip;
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
    if (tilt >= sideRest) {
      tilt = sideRest;
      body.angularSpeed *= -.19;
      if (Math.abs(body.angularSpeed) < .09) {
        body.angularSpeed = 0;
        break;
      }
    }
  }
  body.angle = side * tilt;
  body.offset = -side * halfTrack * (1 - Math.cos(tilt));
  body.sideCenter = -center * Math.sin(body.angle);
  // Enclose the tire, mirror and rounded roof about the moving center.
  const c = Math.cos(tilt), s = Math.sin(tilt);
  body.halfWidth = Math.max(halfTrack*c + center*s, 2.3*c + .78*s, 1.3*c + 2.01*s);
  body.overturned = tilt >= balance;
  body.frontGrounded = !body.overturned;
  body.settled = tilt === 0 || (tilt === sideRest && !body.angularSpeed && !speed);
  return body;
}

// At high bank angles the rounded edge of a turned front tire can stick
// out past the sidewall. Lift the nose about the rear tire, then allow
// the body to roll a little farther until the mirror supports it again.
export function sideSupport(body, steer, wheelBase, rearZ) {
  const turn = steer * body.side;
  const sin = Math.sin(turn), cos = Math.cos(turn);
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
      (front - bumper) / (wheelBase + rearZ + 2.99)));
    depth = Math.max(rear - rearZ * slope, bumper + 2.99 * slope);
    const mirrorLift = depth - rear + 1.324 * slope;
    bank = Math.abs(body.angle) + mirrorLift / Math.hypot(2.253, 2.261 - halfTrack);
  }
  const pitch = -Math.atan(slope);
  return { pitch, height: .08 + depth * Math.cos(pitch), angle: bank * body.side };
}
