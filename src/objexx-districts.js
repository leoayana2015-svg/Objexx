import { releaseInstances } from './loose-trees.js';
import * as THREE from 'three';

// The four original lots share the central intersection. All other locations
// in this module are measured from that intersection, including the scenery.
const centerZ = -120;
const spanX = 60, spanZ = 54;
const edgeX = 3 * spanX, edgeZ = 3 * spanZ;
export const CITY_BOUNDS = {
  minX: -edgeX - 12, maxX: edgeX + 12,
  minZ: centerZ - edgeZ - 12, maxZ: centerZ + edgeZ + 12,
};

const navy = 0x263b59;
const ivory = 0xfff3d8;
const brass = 0xf7ba3f;
const red = 0xd94938;
const tau = Math.PI * 2;

export function createObjexxDistricts(city, originals, lawn, trees) {
  const group = new THREE.Group();
  group.name = 'Objexx City • Streets and districts';
  group.position.z = centerZ;
  city.add(group);
  const colliders = [];
  function obstacle(x, z, w, d, height = 0) {
    colliders.push({ x, z: z + centerZ, halfX: w / 2, halfZ: d / 2, rotation: 0, height });
  }
  let seed = 4231;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = colors => colors[Math.floor(random() * colors.length)];

  // Reuse a handful of shapes for the entire city, including all the windows.
  const cube = new THREE.BoxGeometry();
  const leaf = new THREE.IcosahedronGeometry(.5);
  const cone = new THREE.ConeGeometry(.5, 1, 8);
  const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 16);
  const wheel = new THREE.CylinderGeometry(.73, .73, .44, 14).rotateX(Math.PI / 2);
  const rim = new THREE.TorusGeometry(10, .24, 6, 48);
  const pane = new THREE.PlaneGeometry();
  const pavement = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
  const transform = new THREE.Object3D();
  const batches = new Map();
  const meshes = new Map();
  let treeSlots;
  function piece(shape, x, y, z, w, h, d, color, roll = 0, yaw = 0) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(0, yaw, roll, 'YXZ');
    transform.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    if (treeSlots) treeSlots.push({ key: shape, index: batches.get(shape).length, shadow: shape === drum });
    batches.get(shape).push({ matrix: transform.matrix.clone(), color });
  }
  const box = (...args) => piece(cube, ...args);
  const flat = (x, z, w, d, color, y = .063) => piece(pavement, x, y, z, w, 1, d, color);
  const disc = (x, y, z, w, h, d, color) => piece(drum, x, y, z, w, h, d, color);
  const signs = streetSigns(group);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 564), lawn);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  function tree(x, z, size = 1, pine = false, outside = false) {
    if (!outside) {
      const slots = treeSlots = [];
      trees.plant(x, z + centerZ, .345 * size, (pine ? 3.1 : 4.04) * size, (pine ? 2.5 : 2.66) * size,
        () => releaseInstances(city, x, z + centerZ, slots, key => meshes.get(key), centerZ));
      disc(x + .47, .04, z - .4, 4.94 * size, .087, 3.8 * size, 0x507749);
    }
    box(x, 1.51 * size, z, .69 * size, 3 * size, .69 * size, 0x714928);
    if (pine) {
      for (let n = 0; n < 3; n++) {
        const w = (5 - n) * size;
        piece(cone, x, size * (3.1 + 1.44 * n), z, w, 3.96 * size, w, [0x205744, 0x25774a, 0x40934e][n]);
      }
    } else {
      const color = pick([0x499c43, 0x5fad46, 0x408a42, 0x7cb048]);
      piece(leaf, x, size * 4.04, z, 5.38 * size, 5.74 * size, 5.12 * size, color, random());
      piece(leaf, x + size * .95, size * 5.37, z, 3.9 * size, 3.56 * size, 3.64 * size, 0x8bc847);
    }
    treeSlots = null;
  }

  function lamp(x, z, side) {
    obstacle(x, z, .38, .38);
    box(x, 2.98, z, .19, 5.94, .19, navy);
    box(x, .44, z, .47, .84, .47, navy);
    box(x + side * .83, 5.95, z, 1.83, .17, .21, navy);
    box(x + side * 1.67, 5.91, z, 1.23, .22, .64, navy);
    box(x + side * 1.67, 5.74, z, .98, .16, .51, 0xffefaa);
    box(x - side * .76, 4.33, z, 1.4, 2.24, .076, pick([0x2984ba, 0xec8941, 0x439272]));
    box(x - side * .76, 4.37, z, .75, .75, .087, ivory, Math.PI / 4);
  }

  // Through streets, corner curb cuts and continuous perimeter drives.
  const asphalt = 0x3f444a, walk = 0xb8b8b8;
  for (let i = -3; i <= 3; i++) {
    flat(i * spanX, 0, 16, edgeZ * 2 + 13, asphalt, .03);
    flat(0, i * spanZ, edgeX * 2 + 16, 13, asphalt, .035);
    for (let j = -3; j < 3; j++) {
      const x = (j + .5) * spanX, z = (j + .5) * spanZ;
      for (const n of [-1, 0, 1]) {
        flat(x + n * 11, i * spanZ, 6.3, .36, 0xffd84a);
        flat(i * spanX, z + n * 9, .36, 5.4, 0xffd84a);
      }
      for (const s of [-1, 1]) for (let n = -4; n <= 4; n++) {
        flat(x + s * 19, i * spanZ + n * 1.29, 2.32, .66, 0xf4efe0);
        flat(i * spanX + n * 1.55, z + s * 17.8, .82, 2.32, 0xf4efe0);
      }
    }
  }
  for (const s of [-1, 1]) {
    flat(s * 190.5, 0, 5, 350, walk);
    flat(0, s * 171.75, 376, 6.5, walk);
    box(s * 193.7, .85, 0, 1.76, 1.7, 353, 0x42773e);
    box(0, .85, s * 175.7, 388, 1.7, 1.76, 0x42773e);
    for (let i = 0; i < 64; i++) {
      const t = i * 6.46 - 204;
      tree(t, s * (182 + random() * 15), 1.35 + random(), true, true);
      tree(s * (202 + random() * 15), t, 1.3 + random(), true, true);
      if (i % 6) continue;
      piece(cone, t, 0, s * 233, 112, 63 + random() * 71, 95, 0x538d59);
      piece(cone, s * 251, 0, t, 97, 61 + random() * 74, 114, 0x4e8b52);
    }
  }

  for (const side of [-1, 1]) {
    const x = -side * 11.96, z = side * 9.13;
    box(x, 1.27, z, .21, 2.54, .22, navy);
    obstacle(x, z, .21, .22);
    for (const [i, label] of (side > 0 ? ['← CLOCK', 'FAIR →'] : ['← FAIR', 'STATION →']).entries()) {
      box(x, 4.14 - i * 1.08, z, 5.93, 1.09, .16, navy);
      signs.add(label, x, 4.14 - i * 1.08, z + side * .091, 5.76, .96, side, '#217353', '#fffbe8');
    }
  }

  function canopy(x, z, width, color) {
    for (let i = -4; i <= 4; i++) {
      const u = x + i * width / 9, tint = i % 2 ? ivory : color;
      box(u, 3.17, z, width / 9, .16, 1.56, tint);
      box(u, 3.02, z, width / 9, .33, 1.53, tint);
    }
  }

  function windowBay(x, y, z, width, height, side, alongX, bright) {
    const trim = 0xe6dcc9;
    function layer(dy, depth, w, h, tint) {
      if (alongX) box(x, y + dy, z + side * depth, w, h, .085, tint);
      else box(x + side * depth, y + dy, z, .085, h, w, tint);
    }
    layer(0, .034, width + .26, height + .23, navy);
    layer(0, .082, width, height, bright ? 0xffdf85 : 0x80b6cf);
    layer(0, .134, .11, height, navy);
    layer(height * .23, .139, width, .097, navy);
    layer(-height / 2 - .09, .159, width + .45, .16, trim);
  }

  function flowerBed(x, z) {
    box(x, .21, z, 4.78, .36, 1.61, 0x8c5840);
    for (let i = -3; i <= 3; i++) {
      piece(leaf, x + i * .62, .63, z, 1.21, .9, 1.41, 0x42773d);
      piece(leaf, x + i * .62, 1.04, z + .29 * (i % 2), .5, .47, .53, i % 2 ? 0xff754c : 0xffda55);
    }
  }

  // Preserve every original footprint and door. Replace the placeholder
  // sign bars with legible lettering and connect the entrances to the walks.
  for (const building of originals) {
    const { x, z: worldZ } = building.position;
    const z = worldZ - centerZ, s = Math.sign(z);
    const { halfX, halfZ } = building.userData.collision;
    const doorZ = z + s * halfZ;
    const { height } = building.userData.collision;
    box(x, height - .13, z, halfX * 2 + .26, .22, halfZ * 2 + .26, ivory);
    box(x, .29, z, halfX * 2 + .21, .51, halfZ * 2 + .22, 0x584f57);
    for (let y = 1.94; y < height - 1; y += 2.72) {
      for (const u of [-1, 0, 1]) {
        windowBay(x + u * 3.45, y, z - s * halfZ, 2.43, 1.52, -s, true, u === 0 && y < 5);
      }
      for (const side of [-1, 1]) for (const offset of [-1, 1]) {
        windowBay(x + side * halfX, y, z + offset * 1.86, 2.25, 1.52, side, false, offset === side && y > 4);
      }
    }
    for (const side of [-1, 1]) {
      windowBay(x + side * 3.17, 1.96, doorZ, 2.1, 1.35, s, true, true);
      box(x + side * 1.02, 1.31, doorZ + s * .16, .2, 2.62, .19, ivory);
    }
    box(x, 2.57, doorZ + s * .16, 2.22, .21, .19, ivory);
    box(x + .57, 1.24, doorZ + s * .23, .16, .43, .17, brass);
    const board = building.children.find(c => c.userData.signText);
    for (let y = 7.17; y < height - 1; y += 2.72) {
      for (const offset of [-1, 0, 1]) windowBay(x + offset * 3.3, y, doorZ, 2.23, 1.5, s, true, false);
    }
    signs.add(board.userData.signText, x, board.position.y, doorZ + s * .28, 6.96, 1.07, s, '#fff0bc', '#1845a2');
    if (building.userData.isShop) canopy(x, doorZ + s * .72, 4.62, x < 0 ? red : 0x328552);
    flat(x, s * 34.2, 6, 21, walk);
    flat(x, s * 28.1, 37, 4.2, walk);
    flat(Math.sign(x) * 15, s * 23.5, 5, 26.4, walk);
    for (const u of [-1, 1]) {
      box(x + u * 3, .47, doorZ + s * .47, 2.57, .77, .92, 0x9f6241);
      for (let k = -1; k <= 1; k++)
        piece(leaf, x + u * 3 + k * .75, .99, doorZ + s * .47, 1.21, .83, .9, 0x468344);
    }
    for (const offset of [-1, 1]) flowerBed(x + offset * 7.8, s * 31.68);
    bench(Math.sign(x) * 42.6, s * 23.82);
    tree(Math.sign(x) * 41.7, s * 13, 1.13);
    tree(Math.sign(x) * 21.7, s * 39.5, 1.31);
  }

  function bench(x, z) {
    obstacle(x, z, 3.4, 1.09);
    for (const s of [-1, 1]) box(x + s * 1.37, .48, z, .12, .76, 1.01, navy);
    for (let i = 0; i < 3; i++) {
      box(x, .81, z + i * .36 - .36, 3.62, .13, .31, 0xb97744);
      box(x, 1.05 + i * .29, z - .48, 3.62, .22, .13, 0xb97744);
    }
  }

  function blockBuilding(x, z, side, height, name, cottage) {
    const width = 13 + random() * 2.8;
    const wall = pick([0xd78c69, 0xe6bd73, 0x709ec2, 0x6db0a3, 0xaf98c7, 0xe4b393, 0xb26151]);
    const trim = pick([0x3c5771, 0x514e5e, 0x573c41, 0x43565d]);
    obstacle(x, z, width, 11.6, height + 1);
    box(x, height / 2, z, width, height, 11.6, wall);
    box(x, .44, z, width + .28, .84, 11.94, trim);
    box(x, height + .14, z, width + .93, .42, 12.39, trim);
    if (cottage) {
      piece(roof, x, height + 2, z, width + .86, 3.77, 12.34, pick([red, 0x385e9d, 0x49815a]));
      box(x + 3, height + 2, z, 1.27, 3.44, 1.23, 0x975e49);
    } else {
      box(x, height + .42, z, width - .67, .29, 10.5, 0xa8b1b6);
      box(x - 2.5, height + 1.3, z, 3.38, 1.82, 3.2, 0x6c798a);
      for (const offset of [-.4, 0, .4]) box(x - 2.5, height + 1.43 + offset, z + 1.61, 2.5, .14, .1, navy);
    }
    for (const s of [-1, 1]) {
      for (let y = 2.32; y < height - .94; y += 3.34) {
        for (const offset of [-1, 0, 1]) {
          if ((offset || y > 4) && !(name && s === side && Math.abs(y - 5.65) < .1)) {
            const u = x + offset * width * .316;
            piece(pane, u, y, z + s * 5.84, 3.04, 1.97, 1, pick([0x406386, 0x365071, 0x79a1ba, 0xfbd68f]), 0, s > 0 ? 0 : Math.PI);
            box(u, y - .99, z + s * 5.88, 3.24, .14, .24, ivory);
          }
          piece(pane, x + s * (width / 2 + .03), y, z + offset * 3.45,
            2.1, 1.87, 1, pick([0x597fa0, 0x355572, 0xb1dae6]), 0, s * Math.PI / 2);
        }
      }
    }
    const front = z + side * 5.8;
    box(x, 1.6, front, 2.47, 3.2, .22, trim);
    box(x, 2.08, front + side * .13, 1.84, 1.51, .1, 0x93c5d2);
    if (name) {
      canopy(x, front + side * .72, width - .91, pick([red, 0x28818f, 0x567eb4, 0xe89737]));
      signs.add(name, x, 4.55, front + side * .235, 8.7, 1.54, side);
    }
  }

  function park(x, z, clock) {
    flat(x, z, 8.57, 35, 0xe8d4a2, .073);
    flat(x, z, 38, 7.52, 0xe8d4a2, .074);
    disc(x, .105, z, 20, .07, 20, 0xdec89b);
    for (const s of [-1, 1]) {
      bench(x + s * 11.9, z - 3.4);
      tree(x + s * 8.7, z - 11, 1.07);
      tree(x + s * 11.8, z + 9.41, 1.18);
    }
    if (clock) {
      obstacle(x, z, 8.4, 8.4, 24);
      box(x, 9, z, 7.63, 18, 7.63, 0xc5684a);
      for (const y of [.57, 12.2, 18.31]) box(x, y, z, 8.39, .84, 8.39, ivory);
      for (let s = 0; s < 4; s++) {
        const a = s * Math.PI / 2;
        const face = (d, w, h, tint, roll = 0, u = 0, v = 0) => piece(pane,
          x + Math.sin(a) * d + Math.cos(a) * u, 15.29 + v,
          z + Math.cos(a) * d - Math.sin(a) * u, w, h, 1, tint, roll, a);
        face(3.84, 4.69, 4.69, navy);
        face(3.85, 4.36, 4.36, ivory);
        for (let n = 0; n < 12; n++) {
          const t = n * tau / 12;
          face(3.88, .13, .37, navy, -t, 1.82 * Math.sin(t), 1.82 * Math.cos(t));
        }
        face(3.91, .16, 1.67, navy, 1.03, -.67, .39);
        face(3.96, .18, 1.27, navy, -.95, .47, .34);
        face(4, .36, .36, brass, .78);
        for (const u of [-3.41, 3.41]) face(3.86, .37, 11.3, ivory, 0, u, -8.91);
        for (const y of [4, 8.9]) {
          windowBay(x + Math.sin(a) * 3.82, y, z + Math.cos(a) * 3.82, 2.81, 2.98, s < 2 ? 1 : -1, s % 2 === 0, false);
        }
      }
      piece(roof, x, 22, z, 8.59, 7.41, 8.59, 0x30635c);
      piece(leaf, x, 25.94, z, 1.53, 1.53, 1.53, brass);
      return;
    }
    obstacle(x, z, 9.15, 9.15);
    for (const [y, r] of [[.46, 10.5], [2.22, 5.26], [3.85, 2.83]]) {
      disc(x, y, z, r, .59, r, ivory);
      disc(x, y + .31, z, r - .49, .13, r - .49, 0x52bde2);
      disc(x, y + .96, z, r * .15, 1.42, r * .15, 0x8dd6ec);
    }
    piece(leaf, x, 5.62, z, 1.68, 1.88, 1.68, brass);
  }

  function fair(x, z) {
    flat(x, z, 9, 34.7, 0xe7cf9c, .078);
    flat(x, z, 37.56, 7.32, 0xe7cf9c, .079);
    disc(x, .09, z, 24, .076, 16, 0xc79c70);
    obstacle(x, z, 20, 6.54);
    for (const s of [-1, 1]) {
      box(x + s * 2.85, 6.43, z, .62, 14.56, 2, navy, s * .43);
      piece(rim, x, 13, z + s * 1.7, 1, 1, 1, red);
      for (let i = 0; i < 6; i++) box(x, 13, z + s * 1.69, 19.95, .19, .19, ivory, i * tau / 12);
    }
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      const u = x + Math.cos(a) * 10, h = 13 + Math.sin(a) * 10;
      box(u, h, z, .2, .18, 4.33, navy);
      box(u, h - 1.08, z, 2.46, 1.09, 3.63, [brass, 0x3693bf, red, 0x4b9959][i % 4]);
      for (const s of [-1, 1]) box(u, h - .44, z + s * 1.62, .14, .85, .14, navy);
    }
    box(x, 13, z, 3.75, 3.75, 4.42, brass, Math.PI / 4);
    for (const s of [-1, 1]) {
      const u = x + s * 8.29;
      obstacle(u, z + 10, 6, 3);
      box(u, .78, z + 10, 6, 1.52, 3, 0x4188a0);
      for (const k of [-1, 1]) box(u + k * 2.55, 2.41, z + 10, .19, 2.22, .19, navy);
      canopy(u, z + 10, 6.68, red);
      signs.add(s < 0 ? 'TICKETS' : 'POPCORN', u, .9, z + 11.55, 5, .98, 1);
    }
  }

  function station(x, z) {
    flat(x, z, 37.6, 29, 0xc4b8a4, .09);
    for (const s of [-1, 1]) {
      box(x, .26, z + 7 + s * 1.45, 37, .25, .21, navy);
      box(x + s * 8, 3.28, z - 5, .36, 6.56, .36, navy);
      obstacle(x + s * 8, z - 5, .36, .36);
      bench(x + s * 6, z - 6);
    }
    for (let n = -11; n <= 11; n++) box(x + n * 1.58, .14, z + 7, .51, .15, 4.11, 0x77513b);
    box(x, 6.25, z - 5, 24.6, .52, 8, 0x237879);
    signs.add('CENTRAL STATION', x, 6.22, z - .97, 13.14, 2.1, 1);
    obstacle(x, z + 7, 18, 4.6, 4.6);
    box(x, 2.54, z + 7, 18, 3.55, 4.6, 0xe2802d);
    box(x, 3.14, z + 7, 18.12, 1.61, 4.68, ivory);
    box(x, 4.51, z + 7, 18.52, .36, 4.9, 0x455b68);
    for (const s of [-1, 1]) {
      box(x + s * 9.09, 3.14, z + 7, .14, 1.32, 3.99, navy);
      for (let n = -3; n <= 3; n++) {
        box(x + n * 2.44, 3.14, z + 7 + s * 2.36, 2.04, 1.25, .09, 0x365775);
      }
      for (const u of [-7, -5, 5, 7]) {
        piece(wheel, x + u, .94, z + 7 + s * 2.13, 1, 1, 1, navy);
        piece(wheel, x + u, .94, z + 7 + s * 2.37, .45, .45, .36, 0x8a9ba8);
      }
      box(x + s * 9.12, 1.07, z + 7, .41, .37, 4.79, navy);
      for (const k of [-1, 1]) box(x + s * 9.1, 1.81, z + 7 + k * 1.37, .35, .43, .48, ivory);
    }
  }

  const names = ['BAKERY', 'BOOKS', 'DINER', 'VINYL', 'FLOWERS', 'ARCADE', 'CAFE'];
  let sign = 0;
  for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) {
    const x = (i + .5) * spanX, z = (j + .5) * spanZ;
    for (const s of [-1, 1]) {
      flat(x + s * 20.375, z, 3.25, 41, walk, .05);
      flat(x, z + s * 18.875, 37.5, 3.25, walk, .05);
      lamp(x + s * 20.18, z + s * 16.4, s);
      if (Math.abs(x) > 30 || Math.abs(z) > 27) tree(x + s * 16.92, z - s * 15.12, .83);
    }
    if (Math.abs(x) === 30 && Math.abs(z) === 27) continue;
    if (x === 90 && z === 27) fair(x, z);
    else if (x === -90 && z === 81) station(x, z);
    else if ((x === -30 && z === -81) || (x === -90 && z === 27) || (x === 30 && z === 81)) {
      park(x, z, z === -81);
    } else {
      const cottage = Math.abs(x) === 150 || Math.abs(z) === 135;
      for (const s of [-1, 1]) {
        const name = !cottage && s === 1 ? names[sign++] : '';
        blockBuilding(x - 9.13, z + s * 8.9, s, cottage ? 6 : 8 + random() * 13, name, cottage);
        if (cottage && s === -1) tree(x + 9, z - 8, 1.32, true);
        else blockBuilding(x + 9.13, z + s * 8.9, s, cottage ? 7 : 12 + random() * 16, '', cottage);
      }
    }
  }

  signs.finish();
  for (const [shape, parts] of batches) {
    const material = shape === pane
      ? new THREE.MeshBasicMaterial()
      : new THREE.MeshLambertMaterial({ flatShading: true });
    const mesh = new THREE.InstancedMesh(shape, material, parts.length);
    meshes.set(shape, mesh);
    const tint = new THREE.Color();
    parts.forEach(({matrix, color}, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint.set(color));
    });
    group.add(mesh);
  }
  return colliders;
}

// Keep the shop faces sharp up close without a separate draw call per label.
function streetSigns(group) {
  const atlas = document.createElement('canvas');
  atlas.width = 2048;
  atlas.height = 1024;
  const c = atlas.getContext('2d');
  const positions = [], uvs = [], indices = [];
  function add(text, x, y, z, width, height, side, paper = '#fff2ce', ink = '#243952') {
    const n = positions.length / 12;
    const u = n % 4 * 512, v = Math.floor(n / 4) * 128;
    c.fillStyle = paper;
    c.fillRect(u, v, 512, 128);
    c.strokeStyle = ink;
    c.lineWidth = 5;
    c.strokeRect(u + 6, v + 6, 500, 116);
    c.fillStyle = ink;
    c.font = '900 85px sans-serif';
    c.textAlign = 'center';
    c.fillText(text, u + 256, v + 96, 451);
    for (const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {
      positions.push(x + side * (a - .5) * width, y + (b - .5) * height, z);
      uvs.push((u + 2 + a * 508) / 2048, 1 - (v + 2 + (1 - b) * 124) / 1024);
    }
    const k = n * 4;
    indices.push(k, k+1, k+2, k, k+2, k+3);
  }
  function finish() {
    const texture = new THREE.CanvasTexture(atlas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    group.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: texture })));
  }
  return { add, finish };
}
