import { createTownClock } from './objexx-clock.js';
import { releaseInstances, swayInstances } from './loose-trees.js';
import * as THREE from 'three';

// The four original lots share the central intersection. All other locations
// in this module are measured from that intersection, including the scenery.
const centerZ = -120;
const spanX = 60, spanZ = 54;
const edgeX = 3 * spanX, edgeZ = 3 * spanZ;
export const CITY_BOUNDS = {
  minX: -edgeX - 12, maxX: edgeX + 12,
  minZ: centerZ - edgeZ - 12, maxZ: 74,
};

const navy = 0x263b59;
const ivory = 0xfff3d8;
const brass = 0xf7ba3f;
const red = 0xd94938;
const tau = Math.PI * 2;

export function createObjexxDistricts(city, originals, lawn, trees, props) {
  const group = new THREE.Group();
  group.name = 'Objexx City • Streets and districts';
  group.position.z = centerZ;
  city.add(group);
  const colliders = [];
  let updateClock, updateWheel;
  function obstacle(x, z, w, d, height = 0) {
    colliders.push({ x, z: z + centerZ, halfX: w / 2, halfZ: d / 2, rotation: 0, height });
  }
  let seed = 4231;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = colors => colors[Math.floor(random() * colors.length)];

  // Reuse a handful of shapes for the entire city, including all the windows.
  const cube = new THREE.BoxGeometry();
  const leaf = new THREE.IcosahedronGeometry(.5);
  const bark = new THREE.CylinderGeometry(.34, .5, 1, 8);
  const cone = new THREE.ConeGeometry(.5, 1, 8);
  const roof = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 16);
  const rim = new THREE.TorusGeometry(10, .24, 6, 48);
  const pane = new THREE.PlaneGeometry();
  const windowTypes = new Map(), glazingMaterials = new Map();
  function glazing(style, bright) {
    const key = style + (bright ? 3 : 0);
    if (!windowTypes.has(key)) {
      const glass = new THREE.PlaneGeometry();
      glazingMaterials.set(glass, windowMaterial(style, bright));
      windowTypes.set(key, glass);
    }
    return windowTypes.get(key);
  }
  const pediment = new THREE.Shape();
  pediment.moveTo(-.5, 0);
  pediment.lineTo(0, 1);
  pediment.lineTo(.5, 0);
  pediment.closePath();
  const gable = new THREE.ExtrudeGeometry(pediment, { depth: 1, bevelEnabled: false });
  const pavement = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
  const transform = new THREE.Object3D();
  const batches = new Map();
  const meshes = new Map();
  let treeSlots;
  function piece(shape, x, y, z, w, h, d, color, roll = 0, yaw = 0, pitch = 0) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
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
        () => releaseInstances(city, x, z + centerZ, slots, key => meshes.get(key), centerZ),
        () => swayInstances(x, z, slots, key => meshes.get(key)));
      disc(x + .47, .04, z - .4, 4.94 * size, .087, 3.8 * size, 0x507749);
    }
    piece(bark, x, 1.53 * size, z, .81 * size, 3.08 * size, .81 * size, 0x754a32);
    if (!outside) {
      piece(bark, x, .35*size, z, 1.12*size, .69*size, 1.12*size, 0x573924);
      for (const s of [-1,1]) {
        piece(bark, x+s*.47*size, 2.58*size, z, .32*size, 1.8*size, .32*size, 0x785138, -s*.79);
      }
    }
    if (pine) {
      for (let n = 0; n < 3; n++) {
        const w = (5 - n) * size;
        piece(cone, x, size * (3.1 + 1.44 * n), z, w, 3.96 * size, w, [0x205744, 0x25774a, 0x40934e][n]);
      }
    } else {
      const color = pick([0x4d9948, 0x62a534, 0x378355, 0x85a637]);
      piece(leaf, x, size * 4.04, z, 5.38 * size, 5.74 * size, 5.12 * size, color, random());
      for (const s of [-1,1]) {
        piece(leaf, x+s*1.35*size, 3.86*size, z+s*.47*size, 2.94*size, 3.15*size, 3.13*size, 0x45883b, s*.52);
        piece(leaf, x-s*.79*size, 4.98*size, z+s*1.18*size, 3.61*size, 3.52*size, 2.94*size, color, s*.31);
      }
      piece(leaf, x + size * .55, size * 5.65, z, 3.95 * size, 3.15 * size, 3.82 * size, 0x98c745);
    }
    treeSlots = null;
  }

  // Through streets, corner curb cuts and continuous perimeter drives.
  const asphalt = 0x3f444a, walk = 0xb8b8b8;
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) props.intersection(i * spanX, j * spanZ + centerZ);
  }
  for (let i = -3; i <= 3; i++) {
    flat(i * spanX, 0, 16, edgeZ * 2 + 13, asphalt, .03);
    flat(0, i * spanZ, edgeX * 2 + 16, 13, asphalt, .035);
    for (let j = -3; j < 3; j++) {
      const x = (j + .5) * spanX, z = (j + .5) * spanZ;
      for (const n of [-1, 0, 1]) {
        if (!(x === -90 && n === 0 && i >= 2)) flat(x + n * 11, i * spanZ, 6.3, .36, 0xffd84a);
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
    // Leave the southern platform, track and tunnel mouths clear, including
    // sight lines out past the playable boundaries.
    const stationOffset = s > 0 ? 25 : 0;
    box(s * 193.7, .85, 0, 1.76, 1.7, 353, 0x42773e);
    box(0, .85, s * 175.7 + stationOffset, 388, 1.7, 1.76, 0x42773e);
    for (let i = 0; i < 64; i++) {
      const t = i * 6.46 - 204;
      tree(t, s * (182 + random() * 15) + stationOffset, 1.35 + random(), true, true);
      const outsideX = s * (202 + random() * 15), size = 1.3 + random();
      if (t < 176 || t > 202) tree(outsideX, t, size, true, true);
      if (i % 6) continue;
      piece(cone, t, 0, s * 233 + stationOffset, 112, 63 + random() * 71, 95, 0x538d59);
      piece(cone, s * (t > 123 ? 271 : 251), 0, t, 97, 61 + random() * 74, 114, 0x4e8b52);
    }
  }

  // Keep the walk through the southern cottages lined up with the
  // station's central doors, crossing both roads at marked crossings.
  flat(-90, 135, 2.48, 41, 0xf6e4bb, .071);
  for (const s of [-1, 1]) flat(-90+s*1.14, 135, .085, 41, 0xc69c67, .074);
  for (const z of [108, 162]) {
    for (let n = -4; n <= 4; n++) flat(-90, z + n*1.29, 3.26, .66, 0xf4efe0);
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

  function trainSign(x, worldZ, southWest) {
    const z = worldZ - centerZ;
    obstacle(x, z, .37, .37, 4.8);
    disc(x, .32, z, .71, .63, .71, navy);
    disc(x, 2.16, z, .31, 4.32, .31, navy);
    box(x, 4.05, z, 5.88, 1.67, .29, navy);
    for (const s of [-1, 1]) {
      const text = s === 1 ? (southWest ? '↙ TRAINS' : '↓ TRAINS') : (southWest ? 'TRAINS ↗' : 'TRAINS ↑');
      signs.add(text, x, 4.05, z + s*.16, 5.7, 1.49, s, '#ffcc45', '#152c49');
    }
    piece(leaf, x, 5.08, z, .61, .66, .61, brass);
  }
  trainSign(-38.9, -96.7, true);
  trainSign(-85, -55, false);
  trainSign(-86, -2.8, false);
  props.bench(-104, 56.3);
  props.bench(-76, 56.3);

  function canopy(x, z, width, color, side = 1) {
    for (let i = -4; i <= 4; i++) {
      const u = x + i * width / 9, tint = i % 2 ? ivory : color;
      box(u, 3.39, z, width / 9, .14, 1.74, tint, 0, 0, side*.35);
      box(u, 2.99, z + side*.79, width / 9, .31, .095, tint);
    }
  }

  function windowBay(x, y, z, width, height, side, alongX, bright) {
    const trim = 0xe6dcc9;
    function layer(dy, depth, w, h, tint) {
      if (alongX) box(x, y + dy, z + side * depth, w, h, .085, tint);
      else box(x + side * depth, y + dy, z, .085, h, w, tint);
    }
    layer(0, .034, width + .26, height + .23, navy);
    const yaw = alongX ? (side > 0 ? 0 : Math.PI) : side * Math.PI / 2;
    piece(glazing(1, bright), x+.09*Math.sin(yaw), y, z+.09*Math.cos(yaw), width, height, 1, 0xffffff, 0, yaw);
    layer(height / 2 + .08, .118, width + .29, .13, trim);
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
    // The original shop doors and sign boards use the same trim as the
    // surrounding buildings. Keep the extra geometry in the city batches.
    const trim = building.userData.isShop ? 0xffe6b6 : 0xe4e9ee;
    const front = (dx, y, depth, w, h, d, color) => box(x+dx, y, doorZ+s*depth, w, h, d, color);
    for (const k of [-1, 1]) {
      front(k*(halfX-.32), height/2, .04, .46, height, .28, trim);
      front(k*(halfX-.32), .5, .07, .65, .9, .37, navy);
      front(k*(halfX-.32), height-.61, .1, .7, .3, .4, trim);
      front(k*3.57, 4.8, .16, .18, 1.41, .32, navy);
      front(k*4.54, 4.8, .13, .36, .36, .21, brass);
      front(0, 4.8+k*.616, .16, 7.31, .16, .32, navy);
      front(k*.348, 1.78, .204, .61, 1.08, .053, 0x5f91ae);
      front(k*.35, 1.99, .244, .63, .055, .04, ivory);
      front(k*.35, .69, .2, .61, .69, .036, 0x724631);
      box(x, height+.74, z+k*halfZ, 2*halfX+.65, .52, .34, trim);
      box(x+k*halfX, height+.74, z, .34, .52, 2*halfZ, trim);
    }
    front(0, height-.35, .08, halfX*2+.44, .17, .52, trim);
    for (let i=-5;i<=5;i++) front(i*(halfX-1.1)/5, height-.58, .125, .27, .28, .28, trim);
    if (!building.userData.isShop) {
      front(0, 3.35, .65, 3.7, .19, 1.52, navy);
      front(0, 3.23, .65, 3.48, .08, 1.41, brass);
      box(x-2, height+1.31, z, 3.42, 1.53, 3.4, navy);
      box(x-2, height+2.18, z, 3.68, .21, 3.7, trim);
      disc(x-2, height+3.61, z, .13, 3.1, .13, navy);
      disc(x-2, height+5.17, z, .24, .22, .24, red);
    }
    for (let y = 7.17; y < height - 1; y += 2.72) {
      for (const offset of [-1, 0, 1]) windowBay(x + offset * 3.3, y, doorZ, 2.23, 1.5, s, true, false);
    }
    signs.add(board.userData.signText, x, board.position.y, doorZ + s * .28, 6.96, 1.07, s, '#fff0bc', '#1845a2');
    if (building.userData.isShop) canopy(x, doorZ + s * .72, 4.62, x < 0 ? red : 0x328552, s);
    flat(x, s * 34.2, 6, 21, walk);
    flat(x, s * 28.1, 37, 4.2, walk);
    flat(Math.sign(x) * 15, s * 23.5, 5, 26.4, walk);
    for (const u of [-1, 1]) {
      box(x + u * 3, .47, doorZ + s * .47, 2.57, .77, .92, 0x9f6241);
      for (let k = -1; k <= 1; k++)
        piece(leaf, x + u * 3 + k * .75, .99, doorZ + s * .47, 1.21, .83, .9, 0x468344);
    }
    for (const offset of [-1, 1]) flowerBed(x + offset * 7.8, s * 31.68);
    props.bench(Math.sign(x) * 42.6, s * 23.82 + centerZ);
    tree(Math.sign(x) * 41.7, s * 13, 1.13);
    tree(Math.sign(x) * 21.7, s * 39.5, 1.31);
  }

  function blockBuilding(x, z, side, height, name, cottage) {
    const width = 13 + random() * 2.8;
    const wall = pick([0xd78c69, 0xe6bd73, 0x709ec2, 0x6db0a3, 0xaf98c7, 0xe4b393, 0xb26151]);
    const trim = pick([0x3c5771, 0x514e5e, 0x573c41, 0x43565d]);
    obstacle(x, z, width, 11.6, height + 1);
    const front = z + side * 5.8;
    const style = cottage ? 0 : height < 17 ? 1 : 2;
    flat(x + .4, z + .65, width + 1.4, 13.57, 0x50734b, .017);
    box(x, height / 2, z, width, height, 11.6, wall);
    box(x, .44, z, width + .28, .84, 11.94, trim);
    box(x, height + .14, z, width + .93, .42, 12.39, trim);
    box(x, height - .27, z, width + .4, .16, 11.93, ivory);
    for (const k of [-1,1]) for (const s of [-1,1]) {
      box(x + k*(width/2 - .13), height/2, z + s*5.68, .46, height, .46, style === 2 ? trim : ivory);
    }
    if (cottage) {
      const tiles = pick([red, 0x385e9d, 0x49815a]);
      piece(roof, x, height + 2, z, width + .86, 3.77, 12.34, tiles);
      const yaw = side > 0 ? 0 : Math.PI;
      box(x, height + .58, front - side*.54, 3.8, 1.14, 1.51, wall);
      piece(gable, x, height + 1.06, front - side*2.4, 4.58, 1.76, 2.84, ivory, 0, yaw);
      piece(gable, x, height + 1.15, front + side*.45, 3.65, 1.31, .07, tiles, 0, yaw);
      piece(glazing(0, false), x, height + .62, front + side*.24, 1.72, .87, 1, 0xffffff, 0, yaw);
      box(x + 3, height + 2, z, 1.27, 3.44, 1.23, 0x975e49);
      box(x + 3, height + 3.67, z, 1.55, .26, 1.52, trim);
      for (const s of [-1,1]) disc(x + 3 + s*.36, height + 4, z, .45, .6, .45, 0xc7704d);
      const porch = front + side*.4;
      piece(gable, x, 3.53, porch - side*.58, 4.73, 1.04, 1.25, tiles, 0, yaw);
      box(x, 3.49, porch, 4.76, .19, 1.21, ivory);
      for (const k of [-1,1]) box(x + k*1.82, 1.75, porch, .21, 3.5, .21, ivory);
    } else {
      box(x, height + .42, z, width - .67, .29, 10.5, 0xa8b1b6);
      for (const k of [-1,1]) {
        box(x, height + .7, z + k*5.38, width+.09, .7, .32, trim);
        box(x + k*(width/2-.12), height + .7, z, .33, .7, 10.59, trim);
      }
      if (style === 2) {
        // A service stair and a banded rooftop water tank break the skyline.
        box(x-2.7, height+2.02, z-2.6, 4.3, 3.1, 3.25, wall);
        box(x-2.7, height+3.64, z-2.6, 4.81, .27, 3.74, ivory);
        const tower = x + 2.56;
        for (const i of [-1,1]) for (const k of [-1,1]) {
          box(tower+i*1.2, height+1.59, z+1+k*1.2, .27, 2.2, .27, trim);
        }
        disc(tower, height+4.29, z+1, 4.3, 3.75, 4.3, 0xb07950);
        for (const h of [2.57, 4.22, 5.93]) disc(tower, height+h, z+1, 4.41, .24, 4.41, trim);
        piece(cone, tower, height+6.93, z+1, 4.73, 1.63, 4.73, navy);
      }
      for (let y = 4.04; y < height-1; y += 3.34) {
        if (!name || y > 6) box(x, y, z, width+.2, .17, 11.79, style === 2 ? trim : ivory);
      }
      box(x - 2.5, height + 1.3, z + 2, 3.38, 1.82, 3.2, 0x6c798a);
      for (const offset of [-.4, 0, .4]) box(x - 2.5, height + 1.43 + offset, z + 3.61, 2.5, .14, .1, navy);
    }
    for (const s of [-1, 1]) {
      for (let y = 2.32; y < height - .94; y += 3.34) {
        for (const offset of [-1, 0, 1]) {
          if ((offset || y > 4) && !(name && s === side && Math.abs(y - 5.65) < .1)) {
            const u = x + offset * width * .316;
            const bright = random() > .75;
            piece(glazing(style, bright), u, y, z + s*5.84, 3.04, 1.97, 1, 0xffffff, 0, s > 0 ? 0 : Math.PI);
            box(u, y - .99, z + s*5.88, 3.24, .14, .24, ivory);
            if (s === side && offset && style === 1 && y > 7) {
              box(u, y-1.12, z+s*6.24, 3.45, .18, 1.01, trim);
              box(u, y-.34, z+s*6.68, 3.41, .11, .12, trim);
              for (let j=-3; j<=3; j++) box(u+j*.54, y-.75, z+s*6.68, .072, .81, .072, trim);
            }
          }
          piece(glazing(style, random() > .8), x + s*(width/2+.04), y, z + offset*3.45,
            2.1, 1.87, 1, 0xffffff, 0, s * Math.PI / 2);
        }
      }
    }
    box(x, 1.6, front, 2.47, 3.2, .22, trim);
    box(x, .7, front+side*.12, 1.73, .74, .11, wall);
    box(x+side*.79, 1.19, front+side*.19, .12, .47, .15, brass);
    box(x, 2.02, front+side*.21, .079, 1.68, .058, ivory);
    flat(x, front+side*1.84, 3.61, 3.67, 0xbcb5ab, .052);
    box(x, 2.08, front + side * .13, 1.84, 1.51, .1, 0x93c5d2);
    if (name) {
      canopy(x, front + side * .72, width - .91, pick([red, 0x28818f, 0x567eb4, 0xe89737]), side);
      box(x, 4.55, front+side*.1, 9.1, 1.82, .24, trim);
      signs.add(name, x, 4.55, front + side * .235, 8.7, 1.54, side);
    }
  }

  function park(x, z, clock) {
    flat(x, z, 8.57, 35, 0xe8d4a2, .073);
    flat(x, z, 38, 7.52, 0xe8d4a2, .074);
    disc(x, .105, z, 20, .07, 20, 0xdec89b);
    for (const s of [-1, 1]) {
      props.bench(x + s * 11.9, z - 3.4 + centerZ);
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
        face(3.84, 5.82, 5.5, navy);
        for (const u of [-3.41, 3.41]) {
          face(3.86, .37, 11.3, ivory, 0, u, -8.91);
          face(3.88, .34, 5.36, brass, 0, u, 0);
          for (const v of [-8.58, -4.27]) face(3.89, .66, .66, ivory, Math.PI/4, u, v);
        }
        for (const y of [4, 8.9]) {
          windowBay(x + Math.sin(a) * 3.82, y, z + Math.cos(a) * 3.82, 2.81, 2.98, s < 2 ? 1 : -1, s % 2 === 0, false);
        }
      }
      updateClock = createTownClock(group, x, 15.29, z);
      for (const h of [1.1, 11.61, 12.68, 17.99, 18.93]) {
        box(x, h, z, 8.07, .21, 8.07, 0x854136);
      }
      for (const i of [-1, 1]) for (const k of [-1, 1]) {
        const u = x + i*3.68, v = z + k*3.68;
        box(u, 6.38, v, .55, 11.56, .55, 0xf5cd93);
        box(u, 18.87, v, 1.04, .84, 1.04, ivory);
        piece(cone, u, 20, v, 1.22, 1.69, 1.22, 0x26584e);
        piece(leaf, u, 20.85, v, .44, .44, .44, brass);
      }
      piece(roof, x, 22, z, 8.59, 7.41, 8.59, 0x30635c);
      piece(roof, x, 23.37, z, 5.65, 4.87, 5.65, 0x4b8977);
      disc(x, 26.56, z, .21, 3.67, .21, navy);
      piece(leaf, x, 28.55, z, .47, .47, .47, brass);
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
    obstacle(x, z, 20.6, 6.54);
    // The axle turns the spokes while each gondola hangs level from its
    // pivot. Give both sets their own buffers so the buildings stay static.
    const spokes = new THREE.BoxGeometry(), cars = new THREE.BoxGeometry();
    spokes.name = 'Ferris wheel spokes';
    cars.name = 'Ferris wheel gondolas';
    const pivots = [];
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        box(x + k*2.85, 6.43, z + s*2.52, .62, 14.56, .64, navy, k*.43);
        box(x, 1 + k*.54, z + s*3.14, 20.6, .19, .17, red);
      }
      for (let i = -5; i <= 5; i++) {
        box(x+i*2, .84, z+s*3.14, .19, 1.69, .19, ivory);
        piece(leaf, x+i*2, 1.79, z+s*3.14, .39, .39, .39, brass);
      }
      piece(rim, x, 13, z + s*1.82, 1, 1, 1, red);
      piece(rim, x, 13, z + s*1.82, .89, .89, .74, brass);
      for (let i = 0; i < 6; i++) {
        piece(spokes, x, 13, z+s*1.82, 19.95, .19, .19, ivory, i * tau / 12);
      }
    }
    for (let i = 0; i < 12; i++) {
      const angle = i * tau / 12;
      const color = [brass, 0x3693bf, red, 0x4b9959][i % 4];
      const start = batches.get(cars)?.length ?? 0;
      const car = (u, y, v, w, h, d, tint) => piece(cars, x+u, 13+y, z+v, w, h, d, tint);
      car(0, 0, 0, .14, .14, 4.19, navy);
      car(0, -.22, 0, 2.51, .15, 3.14, color);
      car(0, -1.63, 0, 2.31, .78, 2.98, color);
      car(0, -1.33, 0, 2.36, .14, 3.06, ivory);
      for (const s of [-1,1]) for (const k of [-1,1]) {
        car(s*.99, -.71, k*1.33, .13, 1.09, .13, navy);
      }
      pivots.push({ start, end: batches.get(cars).length, angle });
    }
    piece(spokes, x, 13, z, 3.75, 3.75, 5.83, brass, Math.PI/4);
    piece(spokes, x, 13, z, 2.59, 2.59, 5.91, red);
    piece(spokes, x, 13, z, 1.61, 1.61, 6.03, ivory, Math.PI/4);
    for (let n = 0; n < 24; n++) {
      const a = n * tau / 24;
      for (const s of [-1, 1]) {
        piece(spokes, x+10*Math.cos(a), 13+10*Math.sin(a), z+s*2.09, .31, .31, .19, brass, a);
      }
    }
    const spokeParts = batches.get(spokes), pieces = batches.get(cars);
    const matrix = new THREE.Matrix4(), orbit = new THREE.Matrix4();
    const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    updateWheel = now => {
      const a = reduced?.matches ? 0 : now.getTime() % 48000 * tau / 48000;
      const c = Math.cos(a), s = Math.sin(a);
      const frame = meshes.get(spokes), cabins = meshes.get(cars);
      orbit.makeRotationZ(a).setPosition(x - x*c + 13*s, 13 - 13*c - x*s, 0);
      spokeParts.forEach((part, i) => frame.setMatrixAt(i, matrix.multiplyMatrices(orbit, part.matrix)));
      for (const pivot of pivots) {
        orbit.makeTranslation(10*Math.cos(a+pivot.angle), 10*Math.sin(a+pivot.angle), 0);
        for (let i = pivot.start; i < pivot.end; i++) {
          cabins.setMatrixAt(i, matrix.multiplyMatrices(orbit, pieces[i].matrix));
        }
      }
      frame.instanceMatrix.needsUpdate = cabins.instanceMatrix.needsUpdate = true;
    };
    for (const s of [-1, 1]) {
      const u = x + s * 8.29;
      obstacle(u, z + 10, 6, 3);
      box(u, .78, z + 10, 6, 1.52, 3, 0x4188a0);
      box(u, 1.58, z + 10, 6.19, .16, 3.18, ivory);
      for (const k of [-1, 1]) box(u + k * 2.55, 2.41, z + 10, .19, 2.22, .19, navy);
      if (s > 0) {
        for (const i of [-1, 0, 1]) {
          const at = u + i*1.25;
          box(at, 1.98, z+10.4, .78, .68, .76, red);
          for (const k of [-1, 0, 1]) {
            box(at+k*.24, 1.98, z+10.79, .11, .69, .02, ivory);
            piece(leaf, at+k*.2, 2.36-.08*Math.abs(k), z+10.4, .58, .45, .7, 0xffdc82);
          }
        }
      } else {
        box(u-.48, 1.92, z+10.45, 1.63, .53, .83, navy);
        box(u-.48, 2.22, z+10.31, 1.37, .34, .48, 0x365576);
        box(u-.48, 2.23, z+10.56, 1.12, .18, .05, 0x8dddac);
        for (const k of [-1, 0, 1]) box(u+1+k*.14, 1.72+k*.06, z+10.42, .82, .07, .48, k ? brass : ivory);
      }
      canopy(u, z + 10, 6.68, red);
      signs.add(s < 0 ? 'TICKETS' : 'POPCORN', u, .9, z + 11.55, 5, .98, 1);
    }
  }

  // A pedestrian shortcut on the former tram lot leads south to the railway.
  function stationSquare(x, z) {
    const previousSeed = seed;
    flat(x, z, 37.5, 34.5, 0xd4c4a4, .071);
    flat(x, z, 7.2, 41, 0xf6e4bb, .075);
    flat(x, z, 44, 7.2, 0xf6e4bb, .076);
    for (const s of [-1,1]) {
      for (const k of [-1,1]) {
        const u = x + 11*s, v = z + 10.2*k;
        flat(u, v, 10.4, 9.66, 0x63874a, .081);
        tree(u, v, 1.04);
        props.bench(u, v - k*4.7 + centerZ, k > 0 ? Math.PI : 0);
        flowerBed(u, v + k*3.67);
      }
    }
    // Keep the widths, colors and placement of all later blocks unchanged.
    seed = previousSeed;
  }

  const names = ['BAKERY', 'BOOKS', 'DINER', 'VINYL', 'FLOWERS', 'ARCADE', 'CAFE'];
  let sign = 0;
  for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) {
    const x = (i + .5) * spanX, z = (j + .5) * spanZ;
    for (const s of [-1, 1]) {
      flat(x + s * 20.375, z, 3.25, 41, walk, .05);
      flat(x, z + s * 18.875, 37.5, 3.25, walk, .05);
      props.lamp(x + s * 20.18, z + s * 16.4 + centerZ, s, pick([0x2984ba, 0xec8941, 0x439272]));
      if (Math.abs(x) > 30 || Math.abs(z) > 27) tree(x + s * 16.92, z - s * 15.12, .83);
    }
    if (Math.abs(x) === 30 && Math.abs(z) === 27) continue;
    if (x === 90 && z === 27) fair(x, z);
    else if (x === -90 && z === 81) stationSquare(x, z);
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
    const material = glazingMaterials.get(shape) ?? (shape === pane
      ? new THREE.MeshBasicMaterial()
      : new THREE.MeshLambertMaterial({ flatShading: true }));
    const mesh = new THREE.InstancedMesh(shape, material, parts.length);
    mesh.name = shape.name;
    meshes.set(shape, mesh);
    const tint = new THREE.Color();
    parts.forEach(({matrix, color}, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint.set(color));
    });
    group.add(mesh);
  }
  batches.clear();
  updateWheel(new Date());
  return {
    colliders,
    update(now = new Date()) {
      updateClock(now);
      updateWheel(now);
    },
  };
}

// Six painted sash and curtain variants share a handful of draw calls
// across the districts. The depth comes from real sills and balconies.
function windowMaterial(style, bright) {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  const frame = ['#fff2ca', '#fff5d9', '#33506b'][style];
  c.fillStyle = '#29394c';
  c.fillRect(0, 0, 192, 128);
  c.fillStyle = frame;
  c.fillRect(3, 3, 186, 122);
  c.fillStyle = '#172e47';
  c.fillRect(10, 9, 172, 110);
  const glass = c.createLinearGradient(0, 8, 0, 120);
  glass.addColorStop(0, bright ? '#ffeaba' : '#79acc7');
  glass.addColorStop(1, bright ? '#e8974d' : '#224465');
  c.fillStyle = glass;
  c.fillRect(14, 14, 164, 100);
  if (!style) {
    for (const side of [-1,1]) {
      c.fillStyle = bright ? '#ab503a' : '#83ac92';
      c.beginPath();
      c.moveTo(96+side*82, 14);
      c.lineTo(96+side*44, 14);
      c.lineTo(96+side*70, 82);
      c.lineTo(96+side*58, 114);
      c.lineTo(96+side*82, 114);
      c.fill();
    }
  } else {
    c.fillStyle = '#ffffff21';
    for (const start of [19, 41]) {
      c.beginPath();
      c.moveTo(start,114);
      c.lineTo(start+74,14);
      c.lineTo(start+86,14);
      c.lineTo(start+12,114);
      c.fill();
    }
  }
  c.fillStyle = frame;
  for (const u of style === 2 ? [66,126] : [96]) c.fillRect(u-3, 9, 6, 110);
  c.fillRect(8, style ? 38 : 56, 176, 6);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map });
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
