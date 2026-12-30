import * as THREE from 'three';
import { clockAngles } from './objexx-clock.js';

// South of the last through street. The concourse is level with the
// sidewalk, with a short set of steps built into each coach.
const stationX = -90, trackZ = 68.5, tunnelX = 198;
const coaches = [0, -21, 21];
const destinations = { yoyle: 'YOYLE CITY', neighborhood: 'OBJEXX TEST PLACE' };
const navy = 0x1d354b, ink = 0x172734, cream = 0xfff2d3, gold = 0xffb940;
const red = 0xe84a38, teal = 0x197876, glass = 0x47738a, steel = 0x95acba;
const halfTurn = Math.PI, quarter = Math.PI / 2;
const smooth = THREE.MathUtils.smoothstep;

// Keep ties, trim, columns and coach furniture in a few draw calls. Doors
// slide together, so a single group can move each set of three leaves.
function parts(parent) {
  const batches = new Map(), transform = new THREE.Object3D();
  function add(shape, x, y, z, w, h, d, color, roll = 0, yaw = 0) {
    if (!batches.has(shape)) batches.set(shape, []);
    transform.position.set(x, y, z);
    transform.rotation.set(0, yaw, roll, 'YXZ');
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    batches.get(shape).push([transform.matrix.clone(), color]);
  }
  const cube = new THREE.BoxGeometry();
  const drum = new THREE.CylinderGeometry(.5, .5, 1, 16).rotateX(quarter);
  const arch = new THREE.Shape();
  arch.absellipse(0, 0, .5, 1, 0, halfTurn, false, 0);
  arch.closePath();
  const roof = new THREE.ExtrudeGeometry(arch, { depth: 1, bevelEnabled: false, curveSegments: 8 })
    .translate(0, 0, -.5).rotateY(quarter);
  const box = (...args) => add(cube, ...args);
  const disc = (x, y, z, diameter, depth, color, yaw) =>
    add(drum, x, y, z, diameter, diameter, depth, color, 0, yaw);
  const vault = (x, y, z, length, height, width, color) =>
    add(roof, x, y, z, length, height, width, color);
  function finish() {
    const material = new THREE.MeshLambertMaterial({ flatShading: true });
    const tint = new THREE.Color();
    for (const [geometry, records] of batches) {
      const mesh = new THREE.InstancedMesh(geometry, material, records.length);
      records.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, tint.set(color));
      });
      parent.add(mesh);
    }
  }
  return { box, disc, vault, finish };
}

// One shared sign sheet. Only the destination panel is redrawn on a trip.
function lettering(canvas) {
  canvas.width = 2048;
  canvas.height = 1024;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const ctx = canvas.getContext('2d'), groups = new Map(), slots = new Map();
  function label(group, x, y, z, width, height, text, paper = '#1d354b', color = '#fff2d3') {
    const key = text + paper + color;
    if (!slots.has(key)) slots.set(key, slots.size);
    const id = slots.get(key), u = id%4 * 512, v = Math.floor(id/4)*128;
    function draw(value) {
      ctx.fillStyle = paper;
      ctx.fillRect(u, v, 512, 128);
      ctx.font = '900 84px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.save();
      ctx.translate(u+256, v+94);
      ctx.scale(Math.min(474/ctx.measureText(value).width, 4*height/width), 1);
      ctx.fillText(value, 0, 0);
      ctx.restore();
      texture.needsUpdate = true;
    }
    draw(text);
    if (!groups.has(group)) groups.set(group, { positions: [], uvs: [], indices: [] });
    const { positions, uvs, indices } = groups.get(group);
    const i = positions.length / 3;
    for (const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {
      positions.push(x + (.5-a)*width, y + (b-.5)*height, z);
      uvs.push((u+3+506*a)/2048, 1-(v+3+122*(1-b))/1024);
    }
    indices.push(i, i+1, i+2, i, i+2, i+3);
    return draw;
  }
  function finish() {
    const material = new THREE.MeshBasicMaterial({ map: texture });
    for (const [group, { positions, uvs, indices }] of groups) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setIndex(indices);
      group.add(new THREE.Mesh(geometry, material));
    }
  }
  return { label, finish };
}

function track(group, { box, disc }, obstacle) {
  const portal = new THREE.Shape();
  portal.moveTo(-10, 0);
  portal.lineTo(-4.72, 0);
  portal.lineTo(-4.72, 6);
  portal.absarc(0, 6, 4.72, halfTurn, 0, true);
  portal.lineTo(4.72, 0);
  portal.lineTo(10, 0);
  portal.lineTo(10, 13.72);
  portal.lineTo(-10, 13.72);
  portal.closePath();
  const arch = new THREE.ExtrudeGeometry(portal, { depth: 18, bevelEnabled: false, curveSegments: 8 });
  const stone = new THREE.MeshLambertMaterial({ color: 0x6b6b75 });
  const hill = new THREE.IcosahedronGeometry(1, 1);
  const grass = new THREE.MeshLambertMaterial({ color: 0x50864d, flatShading: true });
  const z = trackZ;
  box(0, .04, z, 428, .08, 8.3, 0x716d69);
  for (let i = -130; i <= 130; i++) {
    box(i*1.63, .12, z, .41, .14, 4.7, i%2 ? 0x694f40 : 0x785440);
  }
  for (const s of [-1, 1]) {
    box(0, .23, z+s*1.65, 426, .17, .17, steel);
    box(0, .14, z+s*1.65, 426, .09, .32, ink);
    // The railway continues into both hills, with flared masonry wings,
    // a curved lining and a dark opening set back from the portal.
    const x = s*tunnelX;
    for (const side of [-1, 1]) {
      box(x+s*7, 3, z+side*5.25, 16, 6, 1.5, 0x474f58);
      box(x, 3, z+side*7.25, 3, 6, 5, 0x696d74);
      box(x, 5.93, z+side*7.32, 3.46, .52, 5.83, 0xa5a3a2);
      for (let n = 0; n < 5; n++) {
        box(x-s*1.69, .61+n*1.17, z+side*5.35, .72, 1.13, 1.55, 0xa5a3a2);
      }
    }
    const mouth = new THREE.Mesh(arch, stone);
    mouth.rotation.y = s*quarter;
    mouth.position.set(x-s*1.52, 0, z);
    group.add(mouth);
    const ridge = new THREE.Mesh(hill, grass);
    ridge.position.set(x+s*50, -3, z);
    ridge.scale.set(44, 48, 64);
    group.add(ridge);
    box(x+s*6, 6, z, 1, 12, 10, 0x0b141c);
    box(x+s*3, 13.8, z, 10.2, .76, 20.98, 0x9c9ba1);
    box(x+s*3, 12.95, z, 10, .32, 20.5, navy);
    for (const d of [-1, 1]) {
      box(x+s*2, 4.61, z+4.42*d, 3.4, .2, .12, 0xffdc82);
      box(x-s*1.64, 7.72, z+8*d, .23, 1.88, .23, navy);
      box(x-s*2, 8.45, z+8*d, .87, .18, 1.46, navy);
      box(x-s*2, 8.18, z+8*d, .74, .31, 1.37, 0xffdd8a);
    }
    for (let i = 0; i < 15; i++) {
      const a = (i+.5)*halfTurn/15;
      box(x-s*1.68, 6+5.39*Math.sin(a), z+5.39*Math.cos(a), 1.12,
        i===7 ? 2.1 : 1.65, .92, i===7 ? cream : i%2 ? 0x99999a : 0xaca9a6, quarter-a, quarter);
    }
    // A visible fence separates the playable sidewalk from the tracks.
    const a = s < 0 ? -193 : stationX+36, b = s < 0 ? stationX-36 : 193;
    const n = Math.ceil((b-a)/4);
    for (let i = 0; i <= n; i++) box(a+i*(b-a)/n, 1.08, 64, .18, 2.16, .18, navy);
    for (const y of [.52, 1.21, 1.97]) box((a+b)/2, y, 64, b-a, .12, .11, navy);
    obstacle((a+b)/2, 64, b-a, .2, 2.16);
    const guard = stationX + s*34;
    for (const y of [.52, 1.21, 1.97]) box(guard, y, 64, 4.04, .12, .11, navy);
    box(guard-s*2, 1.08, 64, .18, 2.16, .18, navy);
    obstacle(guard, 64, 4.04, .2, 2.16);
  }
  const light = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .11, 16).rotateZ(quarter),
    new THREE.MeshBasicMaterial());
  light.name = 'West signal';
  group.add(light);
  for (const x of [-157, -23, 130]) {
    box(x, 3.05, z+4.56, .27, 6.1, .27, steel);
    box(x, 5.28, z+4.56, .71, 2.96, 1.18, ink);
    for (const s of [-1, 1]) for (const i of [-1, 0, 1]) {
      disc(x+s*.39, 5.28+i*.89, z+4.56, .67, .17, i===-1 && (x!==-157 || s<0) ? 0x46e68a : 0x392f32, quarter);
    }
  }
  return red => {
    light.position.set(-156.51, 5.28+(red ? .89 : -.89), z+4.56);
    light.material.color.set(red ? 0xff3026 : 0x46e68a);
  };
}

function station(group, { box, disc, vault }, label, obstacle, cameraBounds) {
  const x = stationX;
  // Pale paving, a safety strip and a boarding arrow per door.
  box(x, .009, 57.2, 72, .115, 16.5, 0xcac6b7);
  for (let i = -17; i <= 17; i++) box(x+2*i, .07, 57.2, .034, .009, 16.5, 0x9c988f);
  for (let i = -3; i <= 3; i++) box(x, .07, 57+2*i, 72, .009, .034, 0x9c988f);
  box(x, .082, 64.19, 72, .02, .69, gold);
  box(x, .094, 63.68, 72, .015, .09, navy);
  for (const door of coaches) {
    for (const s of [-1, 1]) {
      box(x+door+s*.52, .098, 62.63, 1.35, .02, .29, navy, 0, s*.55);
      box(x+door+s*2.26, .099, 62.25, .16, .02, 2.67, navy);
    }
    box(x+door, .098, 61.85, .36, .02, 1.97, navy);
  }
  // Clock, sign bridge and matching shelters. Keep the center aisle clear.
  cameraBounds.push(
    { x, z: 50.79, halfX: 11.3, halfZ: .54, minY: 7.21, height: 10.01 },
    { x, z: 50.55, halfX: 2.06, halfZ: .78, minY: 9.59, height: 13.71 },
  );
  box(x, 8.62, 50.79, 22.4, 2.59, .85, navy);
  box(x, 7.31, 50.79, 22.59, .19, 1.08, gold);
  box(x, 9.91, 50.79, 22.59, .19, 1.08, gold);
  label(group, x, 8.62, 50.32, 20.65, 2.24, 'CENTRAL STATION');
  const dial = 11.65;
  disc(x, dial, 50.76, 4.11, .92, navy);
  disc(x, dial, 50.27, 3.76, .21, gold);
  disc(x, dial, 50.13, 3.44, .11, cream);
  for (let i=0; i<12; i++) {
    const a = i*halfTurn/6;
    box(x+1.42*Math.sin(a), dial+1.42*Math.cos(a), 50.05, .105, .33, .07, navy, -a);
  }
  const hands = [1.01, 1.36, 1.52].map((length, i) => {
    const arm = new THREE.BoxGeometry(.17-i*.06, length, .05).translate(0, length/2, 0);
    const hand = new THREE.Mesh(arm, new THREE.MeshBasicMaterial({ color: i === 2 ? red : navy }));
    hand.position.set(x, dial, 50.03-i*.06);
    group.add(hand);
    return hand;
  });
  disc(x, dial, 49.85, .34, .12, red);
  for (const s of [-1, 1]) {
    const center = x+19*s;
    cameraBounds.push({ x: center, z: 55.42, halfX: 10.05, halfZ: 4.7, minY: 6.54, height: 8.93 });
    box(center, .067, 55.42, 20, .005, 9.25, 0xb5b3a7);
    box(center, 7, 55.42, 20, .55, 9.25, navy);
    box(center, 6.77, 55.42, 20.1, .19, 9.35, gold);
    vault(center, 7.25, 55.42, 20, 1.58, 9.24, teal);
    for (let i=-4; i<=4; i++) vault(center+2.3*i, 7.25, 55.42, .17, 1.67, 9.39, navy);
    for (const offset of [-8.6, 8.6]) {
      const u = center+offset+(Math.sign(offset) === s ? 1.27*s : 0);
      cameraBounds.push({ x: u, z: 54.02, halfX: .48, halfZ: .48, minY: 0, height: 7 });
      box(u, 3.48, 54.02, .61, 6.94, .61, teal);
      box(u, .56, 54.02, 1.03, 1.12, 1.03, navy);
      box(u, 6.32, 54.02, 1.21, .7, 1.21, teal);
      for (const a of [-1, 1]) box(u, 5.7, 54.02+a, .37, 2.87, .33, teal, -.75*a, quarter);
      obstacle(u, 54.02, 1.03, 1.03, 7);
    }
    const kiosk = x+25.05*s;
    box(kiosk, 2.3, 54.1, 5.68, 4.6, 3.18, teal);
    box(kiosk, 2.69, 52.47, 4.95, 1.85, .16, navy);
    box(kiosk, 2.69, 52.36, 4.56, 1.51, .12, glass);
    for (const d of [-1, 1]) box(kiosk+d*1.12, 2.64, 52.26, .13, 1.63, .11, cream);
    box(kiosk, 1.69, 52.29, 5.2, .23, .78, gold);
    for (const d of [-1, 1]) {
      box(kiosk+d*2.89, 2.39, 54.1, .16, 2.89, 2.18, navy);
      box(kiosk+d*2.99, 2.39, 54.1, .08, 2.67, 1.97, cream);
      for (let i=0; i<4; i++) box(kiosk+d*3.05, 3.18-i*.47, 54.1, .08, .19, 1.39, i%2 ? red : teal);
    }
    label(group, kiosk, 4.24, 52.43, 5.23, .97, 'TICKETS', '#1d354b', '#ffcc5b');
    obstacle(kiosk, 53.96, 5.72, 3.89, 4.65);
    const u = x+s*14.78;
    cameraBounds.push({ x: u, z: 53.12, halfX: 4.08, halfZ: .14, minY: 4.73, height: 6.7 });
    for (const d of [-1, 1]) box(u+d*3.11, 6.08, 53.12, .12, 1.33, .12, navy);
    box(u, 5.51, 53.12, 8.15, 1.55, .24, navy);
    label(group, u, 5.51, 52.98, 8, 1.32, s>0 ? 'YOYLE CITY' : 'OBJEXX TEST PLACE');
    for (const d of [-1, 1]) box(center+d*4.95, 6.62, 57.88, 5.93, .15, .59, 0xfff4bd);
  }
  obstacle(x, trackZ, 64, 7.72, 7.31);
  return now => {
    const angles = clockAngles(now);
    hands.forEach((hand, i) => { hand.rotation.z = angles[i]; });
  };
}

function rollingStock(train, label) {
  const steps = new THREE.Group();
  steps.name = 'Retractable boarding steps';
  train.add(steps);
  const treads = parts(steps);
  const body = parts(train);
  const { box, disc, vault } = body;
  box(0, .09, 0, 62.47, .013, 6.11, 0x4d4744);
  const sliders = [-1, 1].map(side => {
    const group = new THREE.Group();
    group.name = side < 0 ? 'West door leaves' : 'East door leaves';
    train.add(group);
    return { side, group, pieces: parts(group) };
  });
  let destination;
  for (const [i,x] of coaches.entries()) {
    box(x, .83, 0, 19.9, .81, 3.7, ink);
    box(x, 1.32, 0, 20.3, .29, 5.95, navy);
    box(x, 1.51, 0, 20.12, .15, 5.88, 0xa29b84);
    box(x, 5.98, 0, 20.39, .64, 5.96, red);
    vault(x, 6.3, 0, 20.39, .8, 5.94, 0x71818f);
    box(x, 7.12, 0, 8.4, .32, 2.89, steel);
    for (let j=-5; j<=5; j++) box(x+j*.62, 7.31, 0, .28, .12, 2.59, navy);
    // The rear panes and seats are visible through the open front doors.
    box(x, 3.64, 2.88, 20.24, 4.17, .2, cream);
    box(x, 4.19, 2.76, 16.11, 2.15, .15, navy);
    for (let j=-2; j<=2; j++) {
      box(x+j*3.19, 4.2, 2.64, 2.97, 1.87, .16, glass);
      box(x+j*3.19, 2.71, 2.12, 2.9, 1.25, .26, teal);
      box(x+j*3.19, 2.12, 1.8, 2.91, .3, 1.06, 0x34958e);
    }
    // Two bogies and a row of windows either side of each doorway.
    for (const s of [-1, 1]) {
      box(x+s*9.94, 3.63, 0, .26, 4.2, 5.62, navy);
      box(x+s*6.36, .97, 0, 4.98, .41, 4.95, navy);
      for (const d of [-1, 1]) {
        const wheel = x+s*6.36+d*1.32;
        disc(wheel, 1.06, 0, 1.52, 4.48, ink);
        disc(wheel, 1.06, -2.27, .94, .12, steel);
        disc(wheel, 1.06, -2.38, .43, .17, navy);
      }
      const u=x+s*5.88;
      box(u, 3.62, -2.84, 8.43, 4.26, .27, cream);
      box(u, 2.05, -3, 8.46, 1.16, .14, red);
      box(u, 2.8, -3, 8.46, .13, .17, gold);
      for (const d of [-1, 1]) {
        const w=u+d*1.98;
        box(w, 4.26, -3.02, 3.66, 2.28, .15, navy);
        box(w, 4.26, -3.12, 3.32, 2.01, .09, glass);
        box(w, 4.89, -3.175, 3.25, .09, .04, steel);
        box(w-.62, 4.25, -3.18, .26, 1.85, .03, 0x6891a8, -.38);
      }
      box(x+s*1.66, 3.64, -2.95, .17, 4.23, .36, navy);
      box(x+s*1.42, 3.57, -1.49, .11, 4, .11, gold);
      box(x+s*1.11, 5.42, -.02, .38, .61, .13, gold);
      disc(u, 2.08, -3.13, .86, .1, cream);
      disc(u, 2.08, -3.2, .57, .08, navy);
      box(u, 2.08, -3.27, 1.33, .15, .1, gold);
      box(u, 2.08, -3.32, .99, .08, .05, cream);
    }
    for (const { side, pieces } of sliders) {
      const u = x + side*.815;
      pieces.box(u, 3.61, -3.24, 1.62, 4.16, .1, red);
      pieces.box(u, 4.22, -3.32, 1.23, 2.2, .08, navy);
      pieces.box(u, 4.22, -3.39, 1.05, 2.02, .08, glass);
      pieces.box(u-side*.73, 3.61, -3.34, .1, 4.16, .09, ink);
      pieces.box(u, 1.83, -3.34, 1.54, .18, .08, gold);
    }
    box(x, 5.59, 0, 2.3, .1, .51, 0xffefb8);
    box(x, 5.39, -.16, 4.8, .08, .08, steel);
    box(x, 5.98, -3.12, 8.78, .8, .39, navy);
    destination = label(train, x, 5.98, -3.34, 8.58, .74, 'ALL DESTINATIONS', '#152434', '#ffce69');
    for (let j=0; j<3; j++) {
      treads.box(x, .39+j*.42, -3.67+j*.33, 3.17, .39, .53, navy);
      treads.box(x, .58+j*.42, -3.73+j*.33, 3.21, .07, .48, gold);
    }
    label(train, x+8.76, 2.06, -3.11, 1.19, .63, '0'+[2,1,3][i]);
  }
  for (const s of [-1, 1]) {
    box(s*10.5, 3.66, 0, .95, 4.36, 4.54, ink);
    for (let i=-2; i<=2; i++) box(s*10.5+i*.165, 3.66, 0, .071, 4.76, 4.79, 0x536574);
    // Rounded cab ends, twin lights and the sloped windshield.
    const lead = s*31.12;
    box(lead, 2.31, 0, .61, 1.73, 5.98, red);
    box(lead+s*.27, 1.46, 0, .8, .56, 6.25, navy);
    box(lead+s*.39, 2.96, 0, .22, .21, 5.97, gold);
    box(lead, 4.45, 0, .7, 2.73, 5.93, cream, .19*s);
    for (const d of [-1, 1]) {
      box(lead+s*.38, 4.43, d*1.37, .14, 2.32, 2.63, navy, .19*s);
      box(lead+s*.47, 4.43, d*1.37, .11, 2.08, 2.36, glass, .19*s);
      disc(lead+s*.41, 2.28, d*2.12, .9, .28, ink, quarter);
      disc(lead+s*.57, 2.28, d*2.12, .61, .17, s<0 ? 0xffeb98 : 0xff7357, quarter);
    }
    box(lead+s*.49, 2.2, 0, .24, .67, 1.87, navy);
    box(lead+s*.63, 2.19, 0, .07, .13, 1.62, cream);
  }
  for (const { pieces } of sliders) pieces.finish();
  body.finish();
  treads.finish();
  return {
    doors(time) {
      const open = 1 - smooth(time, .14, .87);
      steps.position.z = 1.55*smooth(time, .72, 1.13);
      for (const { side, group } of sliders) group.position.x = side*1.69*open;
    },
    destination,
  };
}

export function createObjexxRail(city, canvas = document.createElement('canvas')) {
  const platform = new THREE.Group(), train = new THREE.Group();
  platform.name = 'Objexx Central Station';
  train.name = 'Objexx • Westbound';
  platform.add(train);
  city.add(platform);
  const signs = lettering(canvas), fixtures = parts(platform);
  const colliders = [];
  function obstacle(x, z, w, d, height) {
    colliders.push({ x, z, halfX: w/2, halfZ: d/2, rotation: 0, height });
  }
  const signal = track(platform, fixtures, obstacle);
  // The lens can pass under the platform roofs. Register elevated spans
  // separately so they never become walls for pedestrians or vehicles.
  const cameraBounds = [];
  const updateClock = station(platform, fixtures, signs.label, obstacle, cameraBounds);
  function platformView({ x, z }) {
    return smooth(z, 40, 56) * (1 - smooth(Math.abs(x - stationX), 30, 44));
  }
  updateClock(new Date());
  const stock = rollingStock(train, signs.label);
  fixtures.finish();
  signs.finish();

  const doors = coaches.map(dx => ({ x: stationX+dx, z: 63 }));
  let selected = null, elapsed = 0;
  function reset() {
    selected = null;
    elapsed = 0;
    train.position.set(stationX, 0, trackZ);
    stock.doors(0);
    signal(false);
    stock.destination('ALL DESTINATIONS');
  }
  reset();

  function canBoard(position) {
    return !selected && doors.some(d => Math.abs(d.x-position.x) <= 2.6 &&
      position.z >= 60.4 && position.z <= 65.35);
  }
  function depart(id, position) {
    if (!Object.hasOwn(destinations, id) || !canBoard(position)) return false;
    selected = doors.find(d => Math.abs(d.x-position.x) <= 2.6);
    stock.destination(destinations[id]);
    return true;
  }
  function update(dt, camera) {
    if (!selected) return false;
    elapsed = Math.min(5, elapsed + dt);
    stock.doors(elapsed);
    // Constant acceleration out of the station, then a steady speed
    // through the cutting. The last coach clears the portal before cut.
    const t = Math.max(0, elapsed-1);
    const distance = t < 2 ? 12.5*t*t : 50*(t-1);
    train.position.x = stationX-distance;
    signal(train.position.x+32 < -157);
    const wide = smooth(camera.aspect, .55, 1.3);
    if (elapsed < 1.65) {
      const pull = smooth(elapsed, 0, 1.65);
      // A narrow screen needs to look straight at the destination sign.
      const offset = 1+2*wide + 3*pull*wide;
      camera.position.set(selected.x-offset, 3.16+.94*pull, 55.9+wide*(2.2-1.9*pull));
      camera.lookAt(selected.x-distance, 3.46, trackZ-3);
    } else {
      const pan = smooth(elapsed, 1.65, 4.92);
      camera.position.set(-122-13*pan, 7.65+3.2*pan, 48.5+5*pan);
      camera.lookAt(-131-5*wide-(63-13*wide)*pan, 3.27, trackZ);
    }
    return elapsed >= 5;
  }
  return { train, colliders, cameraBounds, platformView, doors, canBoard, depart, update, updateClock, reset,
    get active() { return !!selected; } };
}
