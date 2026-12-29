import * as THREE from 'three';
import { art } from './yoyle-surfaces.js';
import { furnishHotelRoom } from './yoyle-hotel-furniture.js';

const turn = Math.PI / 2;
const face = -11.6;
const back = face - 0.24;
const height = 5.6;

// Each suite opens onto the same physical corridor. Its floor extends ten
// units away from the corridor, with the entry centred on the short wall.
const rooms = [
  { number: 1, x: 10, paper: 0xe1c47c, door: 0xe4ce84 },
  { number: 2, x: 22, paper: 0xbbdbff, door: 0xb5d6ff },
  { number: 3, x: 34, paper: 0x24be96, door: 0x1a986f },
  { number: 4, x: 46, paper: 0x9854bd, door: 0x9350bc },
];

function slidingDoor(interior, x, box) {
  const parts = [];
  const light = new THREE.MeshBasicMaterial({ color: 0xee222d });
  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    for (const [w, h, d, color] of [
      [1.4, 3.9, 0.09, 0x1c1837],
      [1.18, 3.63, 0.11, 0xb7dcff],
    ]) {
      leaf.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })));
    }
    leaf.position.set(x + side * 0.7, 1.95, face - 0.12);
    interior.add(leaf);
    parts.push({ leaf, side });
    box(x + side * 1.46, 1.97, face - 0.12, 0.14, 3.94, 0.32, 0xeee8f7);
    box(x, 4.34, face - 0.12 + side * 0.17, 1.07, 0.48, 0.07, 0xc8aa61);
    box(x, 4.34, face - 0.12 + side * 0.21, 0.37, 0.37, 0.04, 0x383246);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), light);
    bulb.position.set(x, 4.34, face - 0.12 + side * 0.24);
    interior.add(bulb);
  }
  box(x, 3.96, face - 0.12, 3.06, 0.14, 0.32, 0xe2dfee);
  return (t) => {
    for (const { leaf, side } of parts) leaf.position.x = x + side * (0.7 + 1.38 * t);
    light.color.setHex(t > 0.65 ? 0x5dff38 : 0xff263a);
  };
}

function hingedDoor(interior, x, color, shape) {
  const surround = new THREE.Shape();
  surround.moveTo(-1.65, 0);
  for (const [u, v] of [
    [-1.65, 1.26],
    [-1.76, 1.52],
    [-1.65, 1.82],
    [-1.65, 3.48],
    [-1.8, 3.96],
    [-0.94, 4.02],
    [0, 4.32],
    [1.17, 4.02],
    [1.8, 3.98],
    [1.63, 3.59],
    [1.77, 3.15],
    [1.63, 2.9],
    [1.63, 2.16],
    [1.77, 1.92],
    [1.63, 1.62],
    [1.63, 0],
    [1.4, 0],
    [1.4, 3.9],
    [-1.4, 3.9],
    [-1.4, 0],
  ])
    surround.lineTo(u, v);
  surround.closePath();
  shape(
    new THREE.ExtrudeGeometry(surround, { depth: 0.38, bevelEnabled: false }),
    x,
    0,
    back - 0.07,
    0xaaa3b3,
  );
  const hinge = new THREE.Group();
  hinge.position.set(x + 1.4, 0, face - 0.12);
  interior.add(hinge);
  const panel = new THREE.BoxGeometry(2.78, 3.89, 0.13);
  for (const side of [-1, 1]) {
    const tint = side === 1 ? color : 0xb6afbe;
    const door = new THREE.Mesh(panel, new THREE.MeshLambertMaterial({ color: tint }));
    door.position.set(-1.4, 1.945, side * 0.065);
    hinge.add(door);
    const frame = new THREE.MeshLambertMaterial({ color: new THREE.Color(tint).multiplyScalar(1.17) });
    for (const u of [-2.0, -0.8]) {
      for (const v of [0.72, 1.92, 3.1]) {
        const relief = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.035), frame);
        relief.position.set(u, v, side * 0.14);
        hinge.add(relief);
      }
    }
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 12, 8),
      new THREE.MeshLambertMaterial({ color: 0x82585b }),
    );
    knob.position.set(-2.53, 1.86, side * 0.21);
    hinge.add(knob);
  }
  return (t) => {
    hinge.rotation.y = -turn * t;
  };
}

export function addHotelWing({
  interior,
  box,
  shape,
  panel,
  wallpaper,
  wood,
  ceiling,
  rug,
  mirror,
  plaque,
  sconce,
}) {
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ x, z, halfX: w / 2, halfZ: d / 2, rotation: 0 });
  const paper = wallpaper();
  const neutral = wallpaper(true);
  const movers = [];
  function wall(x, z, width, yaw, tint, base = 0) {
    const h = height - base;
    const mesh = panel(tint ? neutral : paper, x, base + h / 2, z, width, h, yaw, 0, tint || 0xffffff);
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / 1.8, (uv.getY(i) * h) / 1.8);
    if (base) return;
    box(x, 1.77, z, width, 0.26, 0.11, 0x795962, yaw);
    box(x, 1.81, z, width, 0.2, 0.13, 0xe6d5ca, yaw);
    box(x, 0.055, z, width, 0.11, 0.1, 0x392639, yaw);
  }
  // Looking out of reception, follow the wall to the right from 001 to
  // 004. The red leaf mirror is at the dead end beyond the last room.
  for (const [texture, y, rot] of [
    [wood, 0, -turn],
    [ceiling, height, turn],
  ]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    const mesh = panel(texture, 23.5, y, -9.13, 57, 5.42, 0, rot);
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5.7, uv.getY(i) * 0.4);
  }
  wall(-5, -9.01, 5.18, turn);
  wall(52, -9.01, 5.18, -turn);
  wall(28.5, -6.42, 47, Math.PI);
  wall(-0.5, face, 9, 0);
  sconce(-1, face, 0);
  for (let x = 7; x < 52; x += 4.5) sconce(x, -6.42, Math.PI);
  panel(mirror, 51.88, 2.87, -9, 3.98, 4.27, -turn).rotation.z = turn;

  // Block the space beside reception, the unused left end and the solid
  // walls separating rooms. The four doorways themselves stay traversable.
  solid(28.5, 0, 47, 12.84);
  solid(-0.5, face - 5.12, 9, 10.24);
  for (let x = 16; x < 52; x += 12) solid(x, back - 5, 0.12, 10);

  for (const { number, x, paper: tint, door } of rooms) {
    const roomBox = (u, y, v, ...args) => box(x + u, y, back + v, ...args);
    const roomShape = (g, u, y, v, ...args) => shape(g, x + u, y, back + v, ...args);
    const roomPanel = (map, u, y, v, ...args) => panel(map, x + u, y, back + v, ...args);
    const floor = roomPanel(wood, 0, 0, -5, 12, 10, 0, -turn, number === 2 ? 0xfff9f5 : 0xffffff);
    if (number === 2) floor.material.map = null;
    roomPanel(ceiling, 0, height, -5, 12, 10, 0, turn);
    wall(x, back - 10, 12, 0, tint);
    for (const side of [-1, 1]) {
      const sideTint = new THREE.Color(tint).multiplyScalar(0.76);
      wall(x + side * 5.94, back - 5, 10, -side * turn, sideTint);
      for (const v of [-2.7, -6.4]) {
        if (number === 2 && side === -1 && v === -6.4) continue;
        sconce(x + side * 5.94, back + v, -side * turn);
      }
      sconce(x + side * 3.45, back - 10, 0);
      if (number !== 1) sconce(x + side * 4.38, face, 0);
      if (number === 2 || side === -1) sconce(x + side * 4.1, back, Math.PI);
    }
    if (number === 1) {
      // After the chase the yellow room has a jagged hole instead of a door.
      for (const side of [-1, 1]) {
        wall(x + side * 5.25, face, 1.5, 0);
        wall(x + side * 5.25, back, 1.5, Math.PI, tint);
        solid(x + side * 5.25, face - 0.12, 1.5, 0.24);
      }
      const gap = new THREE.Shape();
      gap.moveTo(-4.5, 0);
      for (const [u, y] of [
        [-3.74, 0.68],
        [-4.04, 1.04],
        [-3.55, 1.69],
        [-4.22, 3.38],
        [-3.2, 4.52],
        [-2.69, 4.35],
        [0.34, 5.04],
        [0.79, 4.54],
        [1.4, 4.9],
        [4.5, 3.64],
        [4.2, 1.97],
        [4.5, 1.22],
        [4.03, 0.53],
        [4.5, 0],
        [4.51, 0],
        [4.51, 5.6],
        [-4.51, 5.6],
      ])
        gap.lineTo(u, y);
      gap.closePath();
      shape(new THREE.ExtrudeGeometry(gap, { depth: 0.24, bevelEnabled: false }), x, 0, back, 0xaa8e97);
      box(x, 0.09, face - 0.12, 9, 0.18, 0.32, 0x3c2e37);
      for (const side of [-1, 1]) solid(x + side * 4.18, face - 0.12, 1.08, 0.24);
      plaque(x - 5.15, 2.24, face + 0.06, ['001']);
    } else {
      for (const side of [-1, 1]) {
        wall(x + side * 3.7, face, 4.6, 0);
        wall(x + side * 3.7, back, 4.6, Math.PI, tint);
        solid(x + side * 3.7, face - 0.12, 4.6, 0.24);
      }
      wall(x, face, 2.8, 0, null, 3.9);
      wall(x, back, 2.8, Math.PI, tint, 3.9);
      plaque(x + 2.34, 2.3, face + 0.06, ['00' + number]);
      if (number >= 3) {
        box(x + 3, 4.04, face + 0.06, 1.87, 1.93, 0.12, 0x9c97a6);
        box(x + 3, 4.04, face + 0.13, 1.59, 1.65, 0.07, 0x18131e);
        box(x + 3, 4.04, face + 0.19, 1.62, 0.1, 0.07, 0xa09aa8);
        box(x + 3, 4.04, face + 0.19, 0.1, 1.68, 0.07, 0xa09aa8);
      }
      movers.push({
        x,
        openness: 0,
        pose: number === 2 ? slidingDoor(interior, x, box) : hingedDoor(interior, x, door, shape),
      });
    }
    const mats =
      number >= 3
        ? [
            [2.4, -3.24],
            [-1.1, -6.6],
          ]
        : number === 1
          ? [[2.6, -3.35]]
          : [[0, -3.5]];
    for (const [u, v] of mats)
      roomPanel(rug, u, 0.014, v, number >= 3 ? 3.65 : 5.02, number >= 3 ? 3 : 3.52, 0, -turn);
    furnishHotelRoom(number, {
      box: roomBox,
      shape: roomShape,
      panel: roomPanel,
      obstacle: (u, v, w, d) => solid(x + u, back + v, w, d),
    });
  }
  function update(dt, position) {
    for (const door of movers) {
      const near = Math.abs(position.x - door.x) < 2.35 && Math.abs(position.z - face) < 3.45;
      const t = (door.openness = THREE.MathUtils.clamp(door.openness + (near ? 3.8 : -2.35) * dt, 0, 1));
      door.pose(t * t * (3 - 2 * t));
    }
  }
  return { colliders, update, bounds: { minX: -5, maxX: 52, minZ: back - 10, maxZ: 5.9 } };
}
