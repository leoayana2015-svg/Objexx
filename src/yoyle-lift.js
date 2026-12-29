import * as THREE from 'three';
import { LIFT_ENTRY } from './yoyle-plan.js';
import { art } from './yoyle-surfaces.js';

// A single exterior car runs just beyond the balcony railing. Both stations
// open toward the shaft, leaving the opposite, glazed wall facing the city.
const threshold = 26.32;
const landing = -LIFT_ENTRY.z;
const travelStart = 2.25;
const travelEnd = 9.25;
export const RIDE_TIME = 12.2;

function ease(t, start, end) {
  const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

export function liftPose(t, descending, height) {
  // A one-second acceleration and brake with constant speed in between.
  const duration = travelEnd - travelStart;
  const s = Math.min(duration, Math.max(0, t - travelStart));
  const distance = s < 1 ? s * s / 2 : s > duration - 1 ? duration - 1 - (duration - s) ** 2 / 2 : s - .5;
  const progress = distance / (duration - 1);
  const boarding = ease(t, .05, .7) - ease(t, 1.62, 2.2);
  const leaving = ease(t, 9.42, 10.08) - ease(t, 11.38, 12.1);
  const stepIn = ease(t, .56, 1.6);
  const stepOut = ease(t, 10.04, 11.36);
  const turn = ease(t, 8.15, 9.55);
  return {
    y: height * (descending ? 1 - progress : progress),
    plaza: descending ? leaving : boarding,
    deck: descending ? boarding : leaving,
    align: ease(t, 0, .65),
    z: -landing - (threshold + 1.4 - landing) * (stepIn - stepOut),
    yaw: Math.PI * (turn + .5 * ease(t, 11.05, 12.12)),
    pitch: -.16 * (ease(t, 1.4, 3.1) - turn),
  };
}

export function createYoyleLift(tower, height, sign) {
  const ink = 0x282638, steel = 0x655f72, brass = 0xe4ae56, ivory = 0xf8ece1;
  const materials = new Map();
  function box(parent, x, y, z, w, h, d, color) {
    if (!materials.has(color)) materials.set(color, typeof color === 'number' ?
      new THREE.MeshLambertMaterial({ color }) : color);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials.get(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  const light = new THREE.MeshBasicMaterial({ color: 0xffefba });
  const glass = new THREE.MeshBasicMaterial({ color: 0x8fe1ed, transparent: true, opacity: .045, depthWrite: false });
  function panel(parent, x, y, z, w, h, map) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
    face.position.set(x, y, z);
    face.rotation.y = Math.PI;
    parent.add(face);
  }
  function station(y, label) {
    const frame = new THREE.Group();
    frame.position.set(0, y, threshold);
    tower.add(frame);
    const doors = [];
    box(frame, 0, 4.74, 0, 7, 1.16, .74, ink);
    box(frame, 0, 5.38, 0, 7.35, .16, 1.16, ivory);
    box(frame, 0, .065, -.36, 6.9, .14, 1.18, brass);
    panel(frame, 0, 4.75, -.38, 5.04, .98, sign(label));
    for (const side of [-1, 1]) {
      box(frame, side * 2.66, 2.1, 0, 1.71, 4.2, .67, ivory);
      box(frame, side * 1.84, 2.1, -.37, .105, 4.2, .12, brass);
      const door = new THREE.Group();
      frame.add(door);
      box(door, 0, 2.07, 0, 1.78, 4.14, .11, steel);
      box(door, -side * .85, 2.07, 0, .065, 4.14, .16, ink);
      box(door, 0, 2.63, 0, 1.32, .67, .15, ink);
      box(door, 0, 2.63, 0, 1.21, .55, .16, 0x383d58);
      box(door, 0, .58, 0, 1.72, .11, .16, brass);
      doors.push(door);
    }
    box(frame, -2.21, 1.92, -.38, .4, .74, .16, ink);
    box(frame, -2.21, 2, -.48, .2, .2, .06, light);
    return amount => doors.forEach((door, i) => {
      door.position.x = (i ? 1 : -1) * (.895 + 1.8 * amount);
    });
  }

  const plazaDoors = station(0, 'OBSERVATION LIFT');
  const deckDoors = station(height, 'RETURN TO PLAZA');
  const car = new THREE.Group();
  car.name = 'Yoyle Needy • glass observation lift';
  tower.add(car);
  const sill = threshold + 2.75;
  box(car, 0, .01, sill, 6.7, .22, 5.48, ink);
  box(car, 0, .13, sill, 6.33, .04, 5.34, steel);
  box(car, 0, 4.4, sill, 6.7, .3, 5.48, ink);
  box(car, 0, 4.22, sill, 4.75, .09, 3.22, light);
  for (const side of [-1, 1]) {
    const x = side * 3.2;
    box(tower, side * 3.41, height / 2 + 2, threshold + .72, .24, height + 5, .38, steel);
    for (let y = 6; y < height; y += 14) {
      box(tower, side * 3.41, y, threshold + .72, .37, .42, .56, brass);
    }
    box(car, x, 2.2, sill, .04, 4.1, 5.2, glass);
    box(car, x, .46, sill, .25, .72, 5.4, steel);
    box(car, side * 3, 1, sill, .1, .1, 5.35, brass);
    box(car, side * 2.78, .155, sill, .055, .01, 5.32, brass);
    for (const z of [threshold + .46, threshold + 5.25]) {
      box(car, x, 2.19, z, .32, 4.25, .31, ink);
      box(car, x * .943, 2.22, z, .08, 3.74, .105, light);
    }
  }
  const front = threshold + 5.3;
  box(car, 0, 2.22, front, 6.3, 4.1, .035, glass);
  box(car, 0, .35, front, 6.25, .48, .2, steel);
  box(car, 0, 1, front - .17, 6.08, .105, .11, brass);
  box(car, 0, 4.04, front, 6.47, .45, .31, steel);
  box(car, 0, 3.28, front - .22, 2.32, .59, .19, brass);

  for (const x of [-.8, .8]) box(car, x, 3.8, front - .22, .065, .8, .065, ink);
  const display = art(640, 150, () => {});
  panel(car, 0, 3.28, front - .32, 2.24, .51, display);
  const ctx = display.image.getContext('2d');
  let previous;
  function indicator(y, down) {
    const meters = Math.round(y);
    const text = meters === 0 ? 'G   PLAZA' : meters === height ? 'OBSERVATION' :
      (down ? '▼   ' : '▲   ') + String(meters).padStart(3, '0') + ' m';
    if (text === previous) return;
    previous = text;
    ctx.fillStyle = '#1e1b2e';
    ctx.fillRect(0, 0, 640, 150);
    ctx.fillStyle = '#ffe695';
    ctx.font = 'bold 79px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, 320, 99, 598);
    display.needsUpdate = true;
  }

  let trip;
  function reset() {
    trip = null;
    car.position.y = 0;
    plazaDoors(0);
    deckDoors(0);
    indicator(0, false);
  }
  reset();
  function start(player) {
    if (trip) return;
    trip = { time: 0, descending: player.groundedY > 0, from: player.root.position.clone() };
    player.velocity.set(0, 0, 0);
    player.jumpY = player.verticalVelocity = 0;
    player.jumpQueued = false;
    player.grounded = true;
  }
  function update(dt, player, world) {
    if (!trip) return;
    trip.time += dt;
    const pose = liftPose(trip.time, trip.descending, height);
    car.position.y = player.groundedY = pose.y;
    plazaDoors(pose.plaza);
    deckDoors(pose.deck);
    indicator(pose.y, trip.descending);
    player.root.position.set(
      (1 - pose.align) * trip.from.x,
      pose.y,
      pose.z + (trip.from.z + landing) * (1 - pose.align),
    );
    world.yaw = pose.yaw;
    world.pitch = pose.pitch;
    world.cameraSnap = true;
    if (trip.time >= RIDE_TIME) {
      world.yaw = 1.5 * Math.PI;
      world.pitch = trip.descending ? .12 : -.2;
      trip = null;
    }
  }
  return {
    get active() { return !!trip; },
    entry: { ...LIFT_ENTRY, y: 0 },
    balcony: { ...LIFT_ENTRY, y: height },
    collider: { x: 0, z: -sill, halfX: 3.55, halfZ: 3.11, height: 5.5, rotation: 0 },
    start, update, reset,
  };
}
