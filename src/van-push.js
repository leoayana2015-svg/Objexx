import { vanContact, vanHalfLength, vanRearAxle, vanWheelBase } from './supervan.js';

// Work in the vertical plane of the fall. The positive horizontal coordinate
// points away from the person pushing. The origin is between the tires.
const road = .08, track = 1.805, tire = .579;
const rear = vanRearAxle(true), base = vanWheelBase(true);
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);

// [horizontal, height, optional tire radius]. Use the contact points of
// van-rollover plus the short van's rear hatch and curved upper panels.
const endProfile = [
  [3.03, .33], [3.10, .87], [3.02, 1.48], [2.98, 2.72], [2.86, 3.62], [2.40, 3.701],
  [-.45, 3.701], [-.66, 3.62], [-2.83, 2.10], [-2.99, 1.88], [-3.10, .87],
  [-2.88, .54], [-rear-base, tire, tire], [-rear, tire, tire],
];
const sideProfile = [
  [-track, 0], [-1.82, .9], [-1.81, 1.6], [-1.68, 2.72], [-1.5, 3.36],
  [-1.45, 3.57], [-1.28, 3.68], [0, 3.701], [1.28, 3.68], [track, 0],
];

// A door push can start with the van balanced on its windshield. The
// support height then depends on both roll and pitch. These are the roof,
// hood, mirror and tire contacts [half-width, height, lengthwise position]
// on the short van. Symmetry lets us use the same hull for both doors.
const rollContacts = [
  [0, 3.701, .45], [1.26, 3.66, .45], [1.45, 3.46, .45],
  [0, 3.62, -2.86], [1.26, 3.58, -2.79], [1.44, 3.38, -2.88],
  [0, 3.62, .66], [1.03, 2.10, 2.81], [1.67, 2.05, 2.74],
  [2.21, 2.51, 1.38], [2.27, 2.48, 1.33], [2.26, 2.25, 1.32],
  [track, 0, rear], [track, 0, rear + base],
];

function rollHeight(tilt, pitch) {
  const x = Math.sin(tilt) * Math.cos(pitch), y = Math.cos(tilt) * Math.cos(pitch), z = Math.sin(pitch);
  let height = road;
  for (const [width, top, length] of rollContacts) {
    height = Math.max(height, road + width*x - top*y + length*z);
  }
  return height;
}

function section(side, angle, sign) {
  const s = Math.sin(angle), c = Math.cos(angle);
  const points = side ? sideProfile : endProfile;
  let height = road, edge = Infinity;
  for (const [u, h, radius = 0] of points) {
    const x = side ? u : u * sign;
    height = Math.max(height, road + radius - x*s - h*c);
    edge = Math.min(edge, x*c - h*s - radius);
  }
  // Find the nearest face intersecting a horizontal line at palm or head
  // height. A push on the roof moves to the glass as the van rolls away.
  function face(y) {
    let hit = Infinity, lastX, lastY;
    for (const [u, h] of points) {
      const x = side ? u : u * sign;
      const px = x*c - h*s, py = height + x*s + h*c;
      if ((lastY <= y && py > y) || (lastY > y && py <= y)) {
        hit = Math.min(hit, lastX + (px-lastX)*(y-lastY)/(py-lastY));
      }
      lastX = px;
      lastY = py;
    }
    return Number.isFinite(hit) ? hit : edge;
  }
  return { height, edge, face };
}

function offset({ root, heading }, across, along) {
  const c = Math.cos(heading), s = Math.sin(heading);
  return { x: root.position.x + across*c + along*s, z: root.position.z - across*s + along*c };
}

// The transformed mesh origin can lie almost a full vehicle width away
// from the center of the space blocked by the roof and raised wheels.
export function overturnedBox(van) {
  const r = van.rollover;
  const side = !!r.side;
  const center = offset(van, side ? r.sideCenter : 0, side ? 0 : (r.front + r.rear) / 2);
  return { ...center, rotation: van.heading,
    halfX: side ? r.halfWidth : 2.3,
    halfZ: side ? vanHalfLength(van.pink) : (r.front - r.rear) / 2 };
}

function fall(van) {
  const r = van.rollover;
  const side = !!r.side;
  const angle = Math.atan2(Math.sin(r.angle), Math.cos(r.angle));
  const sign = side ? r.side : Math.sign(angle);
  const yaw = van.heading + (side ? sign * Math.PI / 2 : sign > 0 ? Math.PI : 0);
  return { side, angle: Math.abs(angle), sign, yaw };
}

export function vanPushSpots(van, characterId) {
  if (!van.rollover?.overturned || !van.rollover.settled || (!van.pink && !van.rollover.side)) return [];
  const { side, angle, sign, yaw } = fall(van);
  const { x, z } = van.root.position;
  const initial = section(side, angle, sign);
  const handY = side ? 1.24 : 1.06;
  // Let the center of mass move onto the tires while keeping the landing
  // near the original parking space, even on a narrow road.
  const travel = 1.7 * (1 - Math.sin(angle));
  const spots = [];
  function add(point, facing, palm, head, fallback, door = 0) {
    const gap = characterId === 'liy' ? Math.max(.82, .82 + palm - head)
      : characterId === 'marker' ? .68 : .51;
    const distance = door ? 2*track : travel, direction = door ? facing : yaw;
    spots.push({ x: point.x - gap*Math.sin(facing), z: point.z - gap*Math.cos(facing),
      landX: x + distance*Math.sin(direction), landZ: z + distance*Math.cos(direction),
      yaw: facing, door, gap, handY: fallback ? 1.06 : handY, fallback, headGap: gap + head - palm });
  }
  const palm = initial.face(handY), head = initial.face(3);
  // A van balanced on the corner of its roof has a projecting lip above
  // the hands. Approach from the unobstructed door instead.
  if (head > palm - .26 && initial.edge > palm - .28) {
    for (const along of side ? [-.95, -.28, -1.66] : [0, -.64, .64]) {
      add(offset(van, side ? sign*palm : along, side ? along : -sign*palm), yaw, palm, head, false);
    }
  }
  for (const d of [-1, 1]) {
    if (side) {
      // Use the ends if the roof is against a wall. Liy's wide grip
      // would put one hand beyond the sloping windshield.
      if (d > 0 && characterId === 'liy') continue;
      const surface = vanHalfLength(van.pink) - .095;
      const facing = van.heading + (d > 0 ? Math.PI : 0);
      add(offset(van, -1.72*sign, d*surface), facing, -surface, -surface - .03, true);
    } else {
      // Push across the van from either door. Cover the middle as well
      // as the rear panel, with room for the mirror on an angled roof.
      const grips = characterId === 'liy' ? [.65] : [1.9, .2 + Math.sin(angle)];
      for (const along of grips) {
        add(offset(van, d*1.68, sign*along), van.heading - d*Math.PI/2, -1.68, -1.76, true, d);
      }
    }
  }
  return spots;
}

// A full roll spans one track width. Shorten it in tight quarters so
// the normal street collision solver needn't jump the van on touchdown.
function doorTravel(van, door, obstacles) {
  let travel = 2*track;
  for (const box of obstacles) {
    if (box.pool || box.river || box.bush) continue;
    const overlaps = distance => vanContact(offset(van, -door*distance, 0), van.heading,
      box, 2.3, vanHalfLength(van.pink));
    if (!overlaps(travel)) continue;
    let clear = 0, blocked = travel;
    for (let i = 0; i < 10; i++) {
      const mid = (clear + blocked) / 2;
      if (overlaps(mid)) blocked = mid;
      else clear = mid;
    }
    travel = clear;
  }
  return travel;
}

export function beginVanPush(van, spot, obstacles = []) {
  const info = fall(van);
  const { position, rotation } = van.root;
  if (spot.door) {
    // YXZ pitch a has the same orientation as yaw + π, pitch π - a,
    // roll ±π. This keeps the nose facing the same way as it was on the
    // street while the chassis rolls away from the person at either door.
    const pitch = info.sign * (Math.PI - info.angle);
    return { side: true, sign: spot.door, angle: Math.PI, yaw: spot.yaw, spot, time: 0,
      x: position.x, y: position.y, z: position.z, heading: van.heading + Math.PI,
      pitch, startHeight: rollHeight(Math.PI, pitch), travel: doorTravel(van, spot.door, obstacles) };
  }
  const start = section(info.side, info.angle, info.sign);
  const end = section(info.side, 0, info.sign);
  return { ...info, time: 0, spot, x: position.x, y: position.y, z: position.z, heading: van.heading,
    pitch: rotation.x, roll: rotation.z, start, end };
}

export function stepVanPush(push, dt) {
  push.time += dt;
  const { side, sign, angle, start, end, spot, yaw } = push;
  const time = push.time / .8;
  const brace = smooth(time / .22) * (1 - smooth((time - .67) / .31));
  const effort = smooth((time - .22) / .44) * (1 - smooth((time - .66) / .23));
  // The initial shove gets the center over the balance point. Gravity
  // speeds the fall as the tires approach the road. Sample elapsed time
  // directly so the pose and touchdown impulse agree at every frame rate.
  const t = Math.max(0, time - .22);
  const duration = Math.sqrt(angle / 1.75);
  const u = Math.min(1, t / duration);
  const tilt = angle * (1 - u*u*(.5 + .5*u));
  const progress = 1 - tilt / angle;
  const settle = 1 - smooth(time / .22);
  let pitch, roll, height, shift, sectionNow;
  if (spot.door) {
    // The far roof edge carries the weight first, followed by the mirror
    // and outer tires. Bring the nose level before those tires touch.
    const c = Math.cos(tilt);
    pitch = push.pitch * smooth(-c);
    roll = sign * tilt;
    height = rollHeight(tilt, pitch) + (push.y - push.startHeight)*settle;
    // The axle sweeps over the roof edge. Slide back toward the old
    // footprint on a cramped street, keeping the roof clear of the actor.
    const swing = 2.7 * Math.sin(tilt);
    shift = swing + push.travel * (1 + c) / 2 * (1 - swing / (2*track));
  } else {
    sectionNow = section(side, tilt, sign);
    const travel = (spot.landX-push.x)*Math.sin(yaw) + (spot.landZ-push.z)*Math.cos(yaw);
    shift = start.edge - sectionNow.edge + (travel + end.edge - start.edge)*smooth(progress);
    height = sectionNow.height + (push.y - start.height)*settle;
    pitch = side ? push.pitch * settle : sign * tilt;
    roll = side ? sign*tilt + (push.roll - sign*angle)*settle : 0;
  }
  const finish = !tilt && !push.landed;
  if (finish) push.landed = true;
  const closing = finish ? 2.5 * angle / duration * (side ? track : base) : 0;
  const handY = spot.handY + (side && !spot.fallback ? .13 * effort : 0);
  return {
    x: push.x + shift*Math.sin(yaw), z: push.z + shift*Math.cos(yaw),
    y: height, heading: push.heading, pitch, roll, brace, effort, handY,
    reach: spot.gap + (spot.fallback ? 0 : shift + sectionNow.face(handY) - start.face(spot.handY)),
    headReach: spot.headGap + (spot.fallback ? 0 : shift + sectionNow.face(3) - start.face(3)),
    frontImpact: side || sign < 0 ? closing : 0,
    rearImpact: side || sign > 0 ? closing : 0,
    done: !tilt,
  };
}
