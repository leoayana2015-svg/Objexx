import { FORWARD_LIMIT, vanRearAxle, vanWheelBase } from './supervan.js';

// Side view of the short van. +Z is forward, +Y is up and positive pitch
// drops the nose. The mesh origin is between the tires, at ground level.
const road = .08;
const gravity = 23;
const center = 1.7;
const inertia = 3.8; // Pitch inertia per unit mass in squared world units.
const rearAxle = vanRearAxle(true);
const frontAxle = rearAxle + vanWheelBase(true);
const tireRadius = .579;

// [z, y, tire radius, sliding friction]. The side profile follows the
// bumpers, hood and roof on the compact mesh. A flat patch at the roof's
// highest point lets the van rest without rocking on tiny panel details.
const outline = [
  [frontAxle, tireRadius, tireRadius], [rearAxle, tireRadius, tireRadius],
  [2.88, .54, 0, .75], [3.10, .87, 0, .75], [2.99, 1.88, 0, .75],
  [2.83, 2.10, 0, .66], [.66, 3.62, 0, .31], [.45, 3.701, 0, .31],
  [-2.4, 3.701, 0, .31], [-2.86, 3.62, 0, .31], [-3.10, .87, 0, .75],
  [-3.03, .33, 0, .75],
];

function contactPoints(body, grip) {
  const sin = Math.sin(body.angle), cos = Math.cos(body.angle);
  body.centerOffset = center * sin;
  body.front = -Infinity;
  body.rear = Infinity;
  let lowest = Infinity;
  const points = [];
  for (const [z, y, radius, friction] of outline) {
    const arm = z * cos + (y - center) * sin;
    const drop = (y - center) * cos - z * sin - radius;
    lowest = Math.min(lowest, drop);
    body.front = Math.max(body.front, arm + body.centerOffset + radius);
    body.rear = Math.min(body.rear, arm + body.centerOffset - radius);
    const closing = arm * body.angularSpeed - body.verticalSpeed;
    points.push({ arm, drop, closing, normal: 0, tangent: 0, grip: friction ?? grip,
      bounce: closing > 1.5 ? .15 * closing : 0 });
  }
  body.centerHeight = Math.max(body.centerHeight, road - lowest);
  body.height = body.centerHeight - center * cos;
  const touching = point => body.centerHeight + point.drop <= road + .001;
  // The two tires lead the outline. Record their closing speeds before
  // resolving either contact, only when the tire first reaches the road.
  const [front, rear] = points;
  if (touching(front) && !body.frontGrounded) body.frontImpact = Math.max(body.frontImpact, front.closing);
  if (touching(rear) && !body.rearGrounded) body.rearImpact = Math.max(body.rearImpact, rear.closing);
  body.frontGrounded = touching(front);
  body.rearGrounded = touching(rear);
  return points.filter(touching);
}

// Normal load and braking grip are coupled. A brake impulse at the tire
// turns the body forward, which loads the front axle and unloads the rear.
// Accumulate impulses so extra constraint passes cannot add extra grip.
function resolve(body, point) {
  const { arm, drop, normal, tangent } = point;
  const closing = point.bounce - body.verticalSpeed + body.angularSpeed * arm;
  point.normal = Math.max(0, normal + closing / (1 + arm * arm / inertia));
  body.verticalSpeed += point.normal - normal;
  body.angularSpeed -= arm * (point.normal - normal) / inertia;
  const slip = body.speed + body.angularSpeed * drop;
  const limit = point.grip * point.normal;
  point.tangent = Math.max(-limit, Math.min(limit, tangent - slip / (1 + drop * drop / inertia)));
  body.speed += point.tangent - tangent;
  body.angularSpeed += drop * (point.tangent - tangent) / inertia;
}

function settle(body, points, brake) {
  if (!points.length || Math.abs(body.angularSpeed) > .08 || Math.abs(body.verticalSpeed) > .08) return false;
  const level = Math.abs(Math.sin(body.angle)) < .002;
  if (!level) {
    // After an impact, the tailgate can balance on two corners. It needs
    // recovery too. Never freeze a single contact at the apex of the roll.
    if (Math.abs(body.speed) > .08 || !points.some(p => p.arm < 0) || !points.some(p => p.arm > 0)) return false;
    body.overturned = true;
  } else {
    // A released pedal lets the van keep rolling once both tires land.
    if ((body.overturned || brake >= .8) && Math.abs(body.speed) > .15) return false;
    body.angle = Math.round(body.angle / Math.PI) * Math.PI || 0;
    body.centerHeight = 0;
    contactPoints(body, 0);
    if (!body.overturned) body.height = road;
  }
  body.angularSpeed = body.verticalSpeed = 0;
  if (body.overturned || Math.abs(body.speed) <= .15) body.speed = 0;
  return true;
}

// Return null for ordinary driving. Use the previous result for subsequent
// steps, feeding back van.speed after any wall/vehicle impacts. Times are in
// seconds. Angles are radians. Distance and height refer to the mesh origin,
// while speed and verticalSpeed describe the moving center of mass. Each
// impact is the strongest touchdown in this call, in world units/second.
export function stepVanRollover(previous, van, throttle, steering, dt) {
  const brake = Math.max(0, Math.min(1, -throttle));
  if (!van.pink || van.sinking) return null;
  if (previous?.settled) return previous.overturned
    ? { ...previous, distance: 0, frontImpact: 0, rearImpact: 0 } : null;
  if (!previous && (van.speed < .6 * FORWARD_LIMIT || brake < .8 ||
      van.handbrake || Math.abs(steering) > .3 || Math.abs(van.slip || 0) > .08)) return null;

  // Brake assist increases the available tire force for a high-speed stop.
  // Under lighter braking the rear axle stays loaded: use ordinary driving
  // until the braking moment about the front tire exceeds gravity's moment.
  const assist = previous?.assist ?? Math.max(0, Math.min(1, (van.speed - 32) / 4));
  const grip = .1 + (.68 + .22 * assist) * brake;
  if (!previous && grip * center <= frontAxle) return null;
  const body = previous ? { ...previous } : {
    angle: 0, angularSpeed: 0, verticalSpeed: 0, centerHeight: road + center, centerOffset: 0,
    assist, frontGrounded: true, rearGrounded: true, settled: false,
  };
  body.frontImpact = body.rearImpact = 0;
  body.speed = van.speed;
  // Convert the center's travel back to mesh displacement. As the nose
  // pitches down, the origin swings backward relative to the center.
  body.distance = body.centerOffset;
  const steps = Math.max(1, Math.ceil(dt * 300));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    body.verticalSpeed -= gravity * h;
    body.speed /= 1 + .0026 * Math.abs(body.speed) * h;
    body.angularSpeed *= Math.exp(-.5 * h);
    body.distance += body.speed * h;
    body.centerHeight += body.verticalSpeed * h;
    body.angle += body.angularSpeed * h;
    const points = contactPoints(body, grip);
    body.airborne = !points.length;
    for (let pass = 0; pass < 8; pass++) {
      for (const point of points) resolve(body, point);
    }
    body.overturned = Math.cos(body.angle) < 0;
    if (settle(body, points, brake)) {
      body.distance += body.speed * (steps - i - 1) * h;
      body.settled = true;
      break;
    }
  }
  body.distance -= body.centerOffset;
  return body;
}
