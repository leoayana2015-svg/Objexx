import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { art } from './yoyle-surfaces.js';

const turn = Math.PI / 2;
const wood = 0x80502e;

// Local +Z points back towards the door. The high window is on the left
// when looking out into the hallway, as in the 003 and 004 chase shots.
function windowFrame({ box, shape }, boarded) {
  const x = 3,
    y = 4.04;
  box(x, y, -0.07, 2.2, 2.2, 0.1, 0x494250);
  box(x, y, -0.13, 2.12, 2.12, 0.08, 0xaaa4b0);
  box(x, y, -0.18, 1.84, 1.84, 0.06, 0x161321);
  for (const dx of [-0.45, 0.45]) {
    shape(new THREE.BoxGeometry(0.23, 1.77, 0.02).rotateZ(0.31), x + dx, y, -0.215, 0x282432);
  }
  box(x, y, -0.24, 0.11, 1.9, 0.06, 0x918b9d);
  box(x, y, -0.24, 1.9, 0.11, 0.06, 0x918b9d);
  if (!boarded) return;

  // Two uneven battens across two rails. Put each nail where they cross.
  function board(length, angle) {
    const end = length / 2;
    const profile = new THREE.Shape();
    profile.moveTo(-end, -0.23);
    for (const [x, y] of [
      [end, -0.23],
      [end, -0.12],
      [end - 0.12, -0.11],
      [end, -0.06],
      [end + 0.03, 0.23],
      [-end, 0.23],
      [-end, 0.14],
      [-end + 0.08, 0.08],
      [-end, 0.1],
    ])
      profile.lineTo(x, y);
    profile.closePath();
    return new THREE.ExtrudeGeometry(profile, { depth: 0.1, bevelEnabled: false })
      .translate(0, 0, -0.05)
      .rotateZ(angle);
  }
  const slope = -0.15,
    slant = 0.32;
  for (const side of [-1, 1]) {
    const rail = board(3.14, slope);
    shape(rail, x, y + side * 0.66, -0.33, 0xc78751);
    const batten = board(2.87, turn + slant);
    shape(batten, x + side * 0.65, y, -0.45, 0xda995c);
    for (const row of [-1, 1]) {
      const dy = (row * 0.66 + side * 0.65 * Math.tan(slope)) / (1 + Math.tan(slant) * Math.tan(slope));
      const dx = side * 0.65 - Math.tan(slant) * dy;
      shape(new THREE.SphereGeometry(0.057, 8, 5), x + dx, y + dy, -0.5, 0xc6bec2);
    }
  }
}

// Damp marks retain the underlying wallpaper pattern.
function stain({ panel }, x, y, z, width, height, tint, yaw = 0, pitch = 0) {
  const map = art(256, 256, (c) => {
    c.fillStyle = tint;
    c.beginPath();
    for (let i = 0; i < 128; i++) {
      const a = (i * Math.PI) / 64;
      const r = 79 + 12 * Math.sin(9 * a) + 17 * Math.cos(5 * a) + 9 * Math.sin(3 * a);
      c.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a));
    }
    c.fill();
    for (const [u, v, radius] of [
      [43, 32, 7],
      [61, 44, 5],
      [198, 224, 11],
      [231, 88, 4],
    ]) {
      c.beginPath();
      c.arc(u, v, radius, 0, Math.PI * 2);
      c.fill();
    }
  });
  const { material } = panel(map, x, y, z, width, height, yaw, pitch);
  material.alphaTest = 0;
  material.transparent = true;
  material.depthWrite = false;
  material.opacity = 0.38;
}

function table({ shape, obstacle }, x, z, radius, tint) {
  shape(new THREE.CylinderGeometry(radius, radius, 0.18, 28), x, 1.14, z, tint);
  shape(new THREE.CylinderGeometry(0.075, 0.09, 1.05, 10), x, 0.53, z, tint);
  shape(new THREE.CylinderGeometry(0.18, radius * 0.36, 0.13, 18), x, 0.07, z, tint);
  obstacle(x, z, radius * 2, radius * 2);
}

function yellowRoom(room) {
  const { shape, obstacle } = room;
  for (const [x, y, w, h] of [
    [-4.3, 4.65, 3.6, 2.4],
    [-0.62, 3.52, 2.4, 3],
    [3.7, 4.87, 3.2, 1.6],
    [-1.7, 0.42, 1.78, 0.92],
    [4.56, 0.54, 2.7, 1.2],
  ]) {
    stain(room, x, y, -9.96, w, h, '#6b5234');
  }
  stain(room, -2.9, 0.021, -4.6, 3.8, 1.65, '#438035', 0, -turn);
  // Through the torn wall, a chipped vase sits on a crooked three-legged stool.
  const x = 1.52,
    z = -7.35;
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    const leg = new THREE.CylinderGeometry(0.075, 0.09, 0.82, 9).rotateZ(0.24).rotateY(a);
    shape(leg, x + 0.4 * Math.cos(a), 0.4, z - 0.4 * Math.sin(a), wood);
  }
  shape(new THREE.CylinderGeometry(0.72, 0.71, 0.15, 24), x, 0.86, z, 0x71402d);
  obstacle(x, z, 1.45, 1.45);
  const jar = new THREE.LatheGeometry(
    [
      [0, 0],
      [0.28, 0],
      [0.35, 0.14],
      [0.18, 0.56],
      [0.24, 0.63],
      [0.14, 0.63],
      [0.1, 0.54],
      [0.29, 0.14],
      [0.22, 0.07],
      [0, 0.07],
    ].map((p) => new THREE.Vector2(...p)),
    18,
    0.95,
    4.89,
  );
  shape(jar, x, 0.94, z, 0x398588);
  for (let i = 0; i < 6; i++) {
    shape(
      new THREE.TetrahedronGeometry(0.115).scale(1.2, 0.48, 0.9).rotateY(i),
      x + 0.35 * i - 0.39,
      0.06,
      z + 1.1 + 0.4 * Math.sin(i * 4),
      0x3a8c8b,
    );
  }
  shape(new THREE.CylinderGeometry(0.48, 0.46, 0.14, 20), x + 1.67, 0.12, z + 0.68, wood);
}

function blueRoom(room) {
  const { box, shape, panel, obstacle } = room;
  const porcelain = 0xffeeee;
  const x = -4.38,
    z = -3.1;
  table(room, x, z, 1.12, porcelain);
  for (const [u, v] of [
    [x, -1.14],
    [x, -5.16],
    [4.46, -1.21],
  ]) {
    shape(new THREE.CylinderGeometry(0.66, 0.66, 0.56, 24), u, 0.28, v, porcelain);
    shape(new THREE.CylinderGeometry(0.65, 0.66, 0.04, 24), u, 0.58, v, 0xfff8ef);
    obstacle(u, v, 1.32, 1.32);
  }
  // Red blossom with a root-like base on the white pedestal.
  const profile = [
    [0, 0],
    [0.15, 0.09],
    [0.25, 0.42],
    [0.21, 0.61],
    [0.17, 0.73],
    [0.24, 0.77],
    [0, 0.77],
  ];
  shape(
    new THREE.LatheGeometry(
      profile.map((p) => new THREE.Vector2(...p)),
      18,
    ),
    x,
    1.23,
    z,
    0xb04c67,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const petal = new THREE.SphereGeometry(1, 10, 7)
      .scale(0.1, 0.23, 0.09)
      .rotateZ(-0.97)
      .translate(0.17, 0, 0)
      .rotateY(a);
    shape(petal, x, 2.28, z, 0xb71339);
    const root = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.2, 0),
      new THREE.Vector3(0.21, 0.17, 0),
      new THREE.Vector3(0.36, 0.036, 0),
      new THREE.Vector3(0.5, 0.047, 0),
    ]);
    shape(new THREE.TubeGeometry(root, 10, 0.046, 6).rotateY(a), x, 1.23, z, 0xa33b58);
  }
  shape(new THREE.CylinderGeometry(0.025, 0.025, 0.27, 7), x, 2.1, z, 0x762439);
  shape(new THREE.OctahedronGeometry(0.18).scale(0.7, 1.58, 0.7), x, 2.36, z, 0xc02549);

  const exit = art(256, 112, (c) => {
    c.fillStyle = '#b8b0be';
    c.fillRect(0, 0, 256, 112);
    c.font = 'bold 84px serif';
    c.textAlign = 'center';
    c.fillStyle = '#302533';
    c.fillText('EXIT', 128, 85, 222);
  });
  box(-2.33, 2.34, -0.06, 1.11, 0.53, 0.08, 0x422d39);
  panel(exit, -2.33, 2.34, -0.106, 1.06, 0.48, Math.PI);
  // A dark framed leaf on the side wall opposite the white stools.
  box(-5.89, 2.92, -6.25, 0.2, 3.26, 2.68, 0x651a35);
  const painting = art(384, 512, (c) => {
    c.fillStyle = '#100a25';
    c.fillRect(0, 0, 384, 512);
    c.fillStyle = '#aa0a29';
    c.fill(new Path2D('M192 28 Q-93 256 192 484 Q469 256 192 28'));
    c.fillStyle = '#dd2438';
    c.fill(new Path2D('M192 28 Q-93 256 192 484 Z'));
    c.fillStyle = '#62142c';
    c.fillRect(188, 62, 6, 393);
  });
  panel(painting, -5.786, 2.92, -6.25, 2.38, 2.96, turn);
}

function mattress(room, x, blue) {
  const { shape, obstacle } = room;
  const z = -7.1;
  shape(new RoundedBoxGeometry(3.4, 0.82, 5.24, 2, 0.16), x, 0.41, z, 0xe1d1c5);
  shape(new RoundedBoxGeometry(3.43, 0.13, 5.27, 1, 0.065), x, 0.78, z, 0xf1e4db);
  if (blue) {
    shape(new RoundedBoxGeometry(1.94, 0.28, 0.92, 2, 0.14), x, 0.95, z + 1.89, 0xfff5ef);
    shape(new RoundedBoxGeometry(3.49, 0.93, 3.88, 2, 0.13), x, 0.47, z - 0.71, 0x5879b1);
    shape(new RoundedBoxGeometry(3.51, 0.99, 0.21, 1, 0.065), x, 0.51, z + 1.17, 0x7691c5);
  } else {
    stain(room, x, 0.856, z + 0.43, 3.56, 3.54, '#a59591', 0, -turn);
    stain(room, x + 0.44, 0.858, z - 1.57, 1.37, 1.1, '#806f64', 0, -turn);
  }
  obstacle(x, z, 3.48, 5.27);
}

function greenRoom(room) {
  const { shape, box, panel, obstacle } = room;
  windowFrame(room, true);
  mattress(room, 4.06, true);
  table(room, -4.5, -1.61, 1.02, wood);
  shape(new THREE.SphereGeometry(0.2, 12, 8), -4.71, 1.43, -1.7, 0xff8b12);
  shape(new THREE.SphereGeometry(0.074, 7, 5).scale(1.9, 0.42, 1), -4.78, 1.63, -1.7, 0x49763b);

  // Compact refrigerator and magnets just below the barricaded window.
  const x = 3.42;
  shape(new RoundedBoxGeometry(1.94, 2.13, 1.12, 2, 0.07), x, 1.07, -0.71, 0x66616f);
  shape(new RoundedBoxGeometry(1.9, 2.06, 0.14, 2, 0.055), x, 1.07, -1.31, 0xc9c6c9);
  obstacle(x, -0.77, 1.95, 1.24);
  box(x - 0.53, 1.1, -1.406, 0.43, 0.14, 0.06, 0x4e465b);
  shape(new THREE.BoxGeometry(0.47, 0.26, 0.06).rotateZ(-0.12), x + 0.52, 1.81, -1.41, 0x519a96);
  shape(new THREE.OctahedronGeometry(0.21).scale(0.84, 1.23, 0.3), x - 0.49, 1.65, -1.41, 0xe10b24);
  shape(new THREE.SphereGeometry(0.18, 12, 6).scale(1, 0.94, 0.27), x + 0.28, 1.49, -1.41, 0xff9216);

  // Spare planks and the water-soluble glue used to cover the window.
  for (let i = 0; i < 3; i++) {
    box(-4.42 + i * 0.34, 0.087 + i * 0.14, -7.47, 0.54, 0.14, 3.18, 0xc48b58, -0.72 + i * 0.27);
  }
  obstacle(-4.05, -7.47, 2.81, 3.03);
  shape(new RoundedBoxGeometry(0.75, 1.1, 0.37, 2, 0.15), -3.17, 0.55, -5.38, 0xfff9dc);
  shape(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 12), -3.17, 1.14, -5.38, 0xff7723);
  shape(new THREE.CylinderGeometry(0.05, 0.126, 0.29, 12), -3.17, 1.31, -5.38, 0xff8e17);
  const label = art(256, 312, (c) => {
    c.fillStyle = '#1f75bd';
    c.fillRect(0, 0, 256, 119);
    c.fillRect(112, 121, 144, 160);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.font = 'bold 88px sans-serif';
    c.fillText('GLUE', 128, 93, 238);
    c.font = 'bold 26px sans-serif';
    c.fillText('WATER', 184, 223);
    c.fillText('SOLUBLE', 184, 253);
    for (const u of [144, 183, 222]) {
      c.beginPath();
      c.moveTo(u, 139);
      c.bezierCurveTo(u - 41, 199, u + 42, 199, u, 139);
      c.fill();
    }
  });
  panel(label, -3.17, 0.52, -5.572, 0.69, 0.79, Math.PI);
  panel(label, -3.17, 0.52, -5.188, 0.69, 0.79);
  obstacle(-3.17, -5.38, 0.73, 0.38);
}

function violetRoom(room) {
  const { shape, obstacle } = room;
  windowFrame(room, false);
  mattress(room, -4, false);
  stain(room, -2.01, 4.43, -0.021, 1.57, 1.67, '#623376', Math.PI);
  stain(room, 4.24, 0.89, -0.021, 2.4, 1.49, '#5d3165', Math.PI);
  // A broken round table resting on its edge.
  shape(new THREE.CylinderGeometry(1.19, 1.19, 0.18, 32).rotateZ(1.38), 5.37, 1.21, -6, wood);
  shape(new THREE.CylinderGeometry(0.32, 0.31, 0.12, 14).rotateZ(1.38), 3.31, 0.34, -6.1, wood);
  shape(new THREE.CylinderGeometry(0.095, 0.1, 1.06, 8).rotateZ(-1.74), 3.88, 0.22, -6.1, wood);
  shape(new THREE.CylinderGeometry(0.097, 0.105, 0.89, 8).rotateZ(1.39), 4.38, 0.19, -6.76, wood);
  obstacle(4.43, -6, 2.5, 2.1);
}

export function furnishHotelRoom(number, room) {
  // Reuse the furniture footprints for one softly shaded floor layer.
  const footprints = [];
  function obstacle(x, z, w, d) {
    footprints.push({ x, z, w, d });
    room.obstacle(x, z, w, d);
  }
  const furnish = [yellowRoom, blueRoom, greenRoom, violetRoom][number - 1];
  furnish({ ...room, obstacle });
  const shadows = art(600, 500, (c) => {
    c.filter = 'blur(7px)';
    c.fillStyle = '#1f1023';
    for (const { x, z, w, d } of footprints) {
      c.beginPath();
      c.roundRect((6.06 + x - w / 2) * 50, (10.04 + z - d / 2) * 50, w * 50, d * 50, 15);
      c.fill();
    }
  });
  const { material } = room.panel(shadows, 0, 0.03, -5, 11.98, 9.98, 0, -turn);
  material.alphaTest = 0;
  material.transparent = true;
  material.depthWrite = false;
  material.opacity = 0.25;
}
