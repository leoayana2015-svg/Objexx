import { vanHalfLength } from './supervan.js';

// The models face local +Z. The driver's door is on the side, not this strip.
export function atRearHatch(p, van) {
  const center = van.root?.position ?? van;
  const dx = p.x - center.x, dz = p.z - center.z;
  if (Math.abs(dx) > 8 || Math.abs(dz) > 8) return false;
  const angle = van.heading ?? van.rotation;
  const s = Math.sin(angle), c = Math.cos(angle);
  const gap = -(dx * s + dz * c) - vanHalfLength(van.pink);
  return gap >= 0 && gap < 2.6 && Math.abs(dx * c - dz * s) < 2.12;
}

export const cabinSize = pink => pink ? { w: 3.35, d: 5, h: 4.3 } : { w: 5.6, d: 9.6, h: 5.05 };

export function cabinEntrance(van, position) {
  const { d } = cabinSize(van.pink);
  const houseId = 'van-' + (van.cabinIndex ?? 0);
  return {
    action: 'enter', houseId, van, yaw: 0,
    enterLabel: van.pink ? 'Enter FreeSmart Van' : 'Enter Supervan',
    target: { x: 0, z: d - 2.65 },
    // Return to the known clear spot the player used, even when the van
    // was parked right up against a wall or on the edge of a pool.
    hatch: { action: 'exit', houseId, exitLabel: 'Step Outside', x: 0, z: d,
      yaw: van.heading ?? van.rotation, target: { x: position.x, z: position.z } },
  };
}

export const SUPERVAN_EYE_HEIGHT = 2.6;

// The left edge of the aisle and the space by the pedals both reach the
// driver's seat. Leave the right side free for the front passenger.
export function atWheel(p, seat) {
  return p.x <= .08 && Math.abs(p.z - seat.z) < 1.94 &&
    Math.hypot(p.x - seat.x, p.z - seat.z) < 2.78;
}

// Two front chairs, then four double benches. Each window place shares
// the aisle end of its bench for boarding. Fill the window seat first.
export function cabinSeating(pink) {
  const front = -cabinSize(pink).d + 3.45;
  const x = pink ? 1.72 : 2;
  const driver = { x: -x, z: front };
  const chairs = [driver, { x, z: front }];
  const seats = [];
  if (!pink) {
    seats.push(passenger(x, front));
    for (const z of [front + 3.8, front + 7.6]) {
      for (const side of [-1, 1]) {
        chairs.push({ x: side*3, z, bench: true });
        seats.push({ ...passenger(side*4, z), accessX: side*x }, passenger(side*x, z));
      }
    }
  }
  return { driver, chairs, seats };
}

function passenger(x, z) {
  return { x, z: z-.28, yaw: Math.PI, cushion: .96, aisle: Math.sign(x)*.36 };
}
