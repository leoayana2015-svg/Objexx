import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art } from './yoyle-surfaces.js';

const pi = Math.PI;
const cream = 0xffefd6,
  plaster = 0xc6d6f0,
  trim = 0x494865,
  ink = 0x29253a;

// A short, hand-scored loaf. The UV seam runs down its back.
function breadSkin() {
  return art(256, 512, (c) => {
    c.fillStyle = '#b97843';
    c.fillRect(0, 0, 256, 512);
    for (const u of [0, 128, 256])
      for (let v = 36; v <= 482; v += 44) {
        c.beginPath();
        c.ellipse(u, v, 39, 10, -0.16, 0, 2 * pi);
        c.fillStyle = '#e4ae72';
        c.fill();
        c.lineWidth = 3;
        c.strokeStyle = '#774023';
        c.stroke();
      }
  });
}

function bakerySign() {
  return art(1536, 240, (c) => {
    c.fillStyle = '#343451';
    c.fillRect(0, 0, 1536, 240);
    c.strokeStyle = '#e8bd80';
    c.lineWidth = 4;
    c.strokeRect(12, 12, 1512, 216);
    c.lineWidth = 2;
    c.strokeRect(22, 22, 1492, 196);
    c.textAlign = 'center';
    c.font = 'bold 142px Georgia,serif';
    c.fillStyle = '#ffebbc';
    c.fillText('FRENCH BAKERY', 768, 169, 1190);
    for (const x of [98, 1438]) {
      c.save();
      c.translate(x, 120);
      c.rotate(-0.75);
      c.beginPath();
      c.ellipse(0, 0, 25, 78, 0, 0, 2 * pi);
      c.fillStyle = '#e0a963';
      c.fill();
      c.fillStyle = '#704335';
      for (let j = -2; j <= 2; j++) {
        c.beginPath();
        c.ellipse(0, 23 * j, 18, 4, -0.33, 0, 2 * pi);
        c.fill();
      }
      c.restore();
    }
  });
}

// Keep all furniture and wall collisions in the same coordinate system as the
// street. The west storefront is open, so no loading zone or teleport is needed.
export function createBakery(group, bakery) {
  const store = new THREE.Group();
  store.name = 'French Bakery';
  store.position.set(bakery.x, 0, bakery.z);
  group.add(store);
  const w = bakery.w / 2,
    d = bakery.d / 2,
    roof = bakery.height;
  let seed = 1338;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const colliders = [],
    pieces = [],
    loaves = [],
    threads = [];
  function block(x, z, width, depth, height) {
    colliders.push({ x: bakery.x + x, z: bakery.z + z, halfX: width / 2, halfZ: depth / 2, height, rotation: 0 });
  }
  // Bake soft cel shading into a single static furniture batch.
  function solid(g, x, y, z, tint) {
    if (g.index) g = g.toNonIndexed();
    const rgb = new THREE.Color(tint),
      n = g.attributes.normal;
    const colors = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) {
      const light = 0.88 + 0.2 * n.getY(i) + 0.09 * n.getZ(i) + 0.045 * n.getX(i);
      colors[i * 3] = rgb.r * light;
      colors[i * 3 + 1] = rgb.g * light;
      colors[i * 3 + 2] = rgb.b * light;
    }
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pieces.push(g.translate(x, y, z));
  }
  function box(x, y, z, width, height, depth, color, pitch = 0, yaw = 0, roll = 0) {
    solid(new THREE.BoxGeometry(width, height, depth).rotateX(pitch).rotateY(yaw).rotateZ(roll), x, y, z, color);
  }
  function disk(x, y, z, radius, height, color, top = radius) {
    solid(new THREE.CylinderGeometry(top, radius, height, 24), x, y, z, color);
  }
  const glass = new THREE.MeshBasicMaterial({
    color: 0xc6e9ff,
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  function pane(x, y, z, width, height) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glass);
    mesh.rotation.y = -pi / 2;
    mesh.position.set(x, y, z);
    store.add(mesh);
  }
  function vine(x, z, drop) {
    const points = [];
    for (let n = 0; n <= 15; n++) {
      const u = x + Math.sin(n * 0.78) * 0.1,
        v = z + Math.sin(n * 0.52) * 0.12;
      const y = 4.75 - (n * drop) / 15;
      points.push(new THREE.Vector3(u, y, v));
      if (n % 2) continue;
      const side = n % 4 ? 1 : -1;
      solid(
        new THREE.OctahedronGeometry(0.168).scale(0.6, 1.45, 0.54).rotateZ(side * 0.9),
        u + side * 0.12,
        y,
        v,
        n % 3 ? 0x3e7535 : 0x25482d,
      );
    }
    solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 25, 0.032, 5), 0, 0, 0, 0x35592c);
  }
  function cobweb(x, y, z, span, height, yaw) {
    const node = (n, r) => {
      const a = (n * pi) / 4 + 0.24,
        dx = Math.cos(a) * span * r;
      return [x + dx * Math.cos(yaw), y + Math.sin(a) * height * r, z + dx * Math.sin(yaw)];
    };
    for (let n = 0; n < 8; n++) {
      threads.push(x, y, z, ...node(n, 1.25));
      for (const r of [0.27, 0.48, 0.71, 1]) {
        const mid = node(n + 0.5, r * 0.78);
        threads.push(...node(n, r), ...mid, ...mid, ...node(n + 1, r));
      }
    }
  }
  // The tiles, ceiling and blue plaster form the real volume behind the glass.
  const floor = art(1024, 2048, (c) => {
    c.fillStyle = '#c5968b';
    c.fillRect(0, 0, 1024, 2048);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 16; j++) {
        const x = i * 128,
          y = j * 128;
        c.fillStyle = random() < 0.72 ? '#f3decf' : '#eed1bd';
        c.fillRect(x + 1, y + 1, 125, 125);
        c.fillStyle = '#fff1df';
        c.fillRect(x + 1, y + 1, 125, 4);
        if (random() > 0.17) continue;
        c.fillStyle = '#c29d9188';
        c.beginPath();
        c.moveTo(x, y + 128);
        c.lineTo(x + random() * 54, y + 128);
        c.lineTo(x + 13, y + 106);
        c.lineTo(x, y + 69);
        c.fill();
      }
    for (const [x, z, rx, rz] of [
      [-3.07, -2.19, 1.6, 4.15],
      [-2.02, -2.71, 0.9, 0.62],
      [1.52, -2.8, 1.74, 3.11],
      [2.62, -6.53, 1.8, 3.3],
      [2.59, 6.9, 1.96, 3.53],
      [-2.66, 7.66, 1.93, 2.82],
      [-3.07, 3.49, 1.56, 2.12],
    ]) {
      c.save();
      c.translate(512 * (1 + x / w), 1024 * (1 + z / d));
      c.scale((rx * 512) / w, (rz * 1024) / d);
      const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      shade.addColorStop(0, '#63324b73');
      shade.addColorStop(0.62, '#63324b32');
      shade.addColorStop(1, '#63324b00');
      c.fillStyle = shade;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
  });
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(2 * w, 2 * d), new THREE.MeshBasicMaterial({ map: floor }));
  tiles.position.y = 0.045;
  tiles.rotation.x = -pi / 2;
  store.add(tiles);
  box(0, 4.85, 0, 2 * w, 0.2, 2 * d, 0xa69ece);
  box(0, roof - 0.11, 0, 2 * w + 0.12, 0.22, 2 * d + 0.13, trim);
  box(0, roof + 0.02, 0, 2 * w - 0.39, 0.06, 2 * d - 0.4, 0x939ac1);
  for (const s of [-1, 1]) {
    const z = s * (d - 0.12);
    box(0, roof / 2, z, 2 * w, roof, 0.24, plaster);
    block(0, z, 2 * w, 0.24, roof);
    box(0, 0.19, z - s * 0.18, 2 * w, 0.29, 0.14, cream);
  }
  box(w - 0.12, roof / 2, 0, 0.24, roof, 2 * d, plaster);
  block(w - 0.12, 0, 0.24, 2 * d, roof);
  box(w - 0.28, 0.19, 0, 0.12, 0.28, 2 * d, cream);

  // Plaster has flaked away from the wooden lath in the corners.
  function wornWall(x, z, width, yaw, hole) {
    const map = art(1024, 512, (c) => {
      const tint = c.createLinearGradient(0, 0, 0, 512);
      tint.addColorStop(0, '#a4b4d5');
      tint.addColorStop(0.27, '#d2e6fb');
      tint.addColorStop(1, '#bfd0ea');
      c.fillStyle = tint;
      c.fillRect(0, 0, 1024, 512);
      c.fillStyle = '#61638728';
      for (let i = 0; i < width * 2; i++) {
        const a = 1024 * random();
        c.beginPath();
        c.moveTo(a, 0);
        c.lineTo(a + 24, 18 + random() ** 2 * 190);
        c.lineTo(a + 57, 0);
        c.fill();
      }
      c.translate(1024 * hole, 360);
      c.scale(8 / width, 1);
      c.strokeStyle = '#574858';
      c.lineWidth = 6;
      const tear = new Path2D(
        'M-53 -127L14 -69L5 -39L29 -30L23 -5L65 44L44 43L35 83L18 66L-18 71L-27 56L-40 76L-52 18L-48 -29L-29 -81Z',
      );
      c.stroke(new Path2D('M-53 -127L-64 -148L-81 -151M29 -30L54 -12L51 20L69 24M44 43L76 58L70 69'));
      c.stroke(tear);
      c.clip(tear);
      c.fillStyle = '#503b3f';
      c.fillRect(-80, -140, 160, 240);
      for (let n = 0; n < 9; n++) {
        c.fillStyle = n % 2 ? '#8b684e' : '#785641';
        c.fillRect(-80, -132 + n * 26, 160, 24);
      }
    });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(width, 4.71), new THREE.MeshBasicMaterial({ map }));
    wall.position.set(x, 2.39, z);
    wall.rotation.y = yaw;
    store.add(wall);
  }
  wornWall(0, -d + 0.245, 2 * w - 0.48, 0, 0.655);
  wornWall(0, d - 0.245, 2 * w - 0.48, pi, 0.23);
  wornWall(w - 0.245, 0, 2 * d - 0.48, -pi / 2, 0.37);

  // West storefront, weathered striped awning and lettering.
  const west = -w + 0.12,
    sill = 0.75;
  box(west, (4.16 + roof) / 2, 0, 0.24, roof - 4.16, 2 * d, 0x9094bc);
  for (const [a, b] of [
    [-d, -8.55],
    [-5.45, -4.8],
    [1.05, 2],
    [8.75, d],
  ]) {
    box(west, 2.08, (a + b) / 2, 0.24, 4.16, b - a, plaster);
    block(west, (a + b) / 2, 0.24, b - a, roof);
  }
  for (const [a, b] of [
    [-4.8, 1.05],
    [2, 8.75],
  ]) {
    const z = (a + b) / 2;
    pane(west, 2.44, z, b - a, 3.37);
    box(west, sill / 2, z, 0.24, sill, b - a, 0x94a1c7);
    block(west, z, 0.24, b - a, 4.16);
    for (const end of [a, b]) box(west, 2.47, end, 0.32, 3.52, 0.11, trim);
    for (const y of [sill, 4.14]) box(west, y, z, 0.36, 0.105, b - a, trim);
  }
  box(west - 0.2, 6.67, 0, 0.25, 2.37, 14.9, 0x363753);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 2.23), new THREE.MeshBasicMaterial({ map: bakerySign() }));
  sign.rotation.y = -pi / 2;
  sign.position.set(west - 0.34, 6.67, 0);
  store.add(sign);
  for (let i = 0; i < 29; i++) {
    const z = ((i + 0.5) / 29 - 0.5) * 2 * d;
    const shade = i % 2 ? 0xbb6067 : cream;
    box(west - 0.8, 4.91, z, 1.87, 0.093, (2 * d) / 29, shade, 0, 0, 0.34);
    box(west - 1.67, 4.47, z, 0.075, 0.34, (2 * d) / 29, shade);
  }
  // Half-open door swung inward against the shelving, and an unlit wall lamp.
  for (const end of [-8.55, -5.45]) box(west, 2.08, end, 0.3, 4.16, 0.105, trim);
  box(west, 4.15, -7, 0.31, 0.12, 3.31, trim);
  const doorX = west + 1.46;
  for (const x of [west + 0.13, west + 2.82]) box(x, 2.03, -8.45, 0.13, 4.04, 0.15, trim);
  for (const h of [0.11, 4.01]) box(doorX, h, -8.45, 2.79, 0.13, 0.15, trim);
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(2.63, 3.89), glass);
  leaf.position.set(doorX, 2.05, -8.45);
  store.add(leaf);
  block(doorX, -8.45, 2.79, 0.15, 4.05);
  disk(west + 0.46, 3.77, -8.95, 0.32, 0.37, trim, 0.126);
  disk(west + 0.46, 3.55, -8.95, 0.34, 0.079, ink);
  box(west + 0.26, 4.06, -8.95, 0.46, 0.076, 0.076, ink);

  function baguette(x, y, z, length, pitch, yaw, roll) {
    const transform = new THREE.Object3D();
    transform.position.set(x, y, z);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    transform.scale.set(0.14, length / 2, 0.14);
    transform.updateMatrix();
    loaves.push(transform.matrix);
  }
  const slice = new THREE.Shape();
  slice.moveTo(-0.46, 0);
  slice.lineTo(0.46, 0);
  slice.lineTo(0.46, 0.61);
  slice.bezierCurveTo(0.81, 1.14, -0.81, 1.14, -0.46, 0.61);
  slice.closePath();
  const loaf = new THREE.ExtrudeGeometry(slice, { depth: 1, curveSegments: 7, bevelEnabled: false })
    .translate(0, 0, -0.5)
    .rotateY(pi / 2);
  const crumb = new THREE.ShapeGeometry(slice, 7).rotateY(pi / 2);
  function bread(x, y, z, angle, scale = 1) {
    const mold = random() < 0.34;
    const color = mold ? 0x787044 : random() > 0.5 ? 0x915626 : 0xb07742;
    const crust = mold ? 0xa4ab70 : 0xf4cd8c;
    const width = 0.72 * scale,
      size = 0.5 * scale;
    solid(loaf.clone().scale(width, size, size).rotateY(angle), x, y, z, color);
    for (const a of [angle, angle + pi]) {
      const offset = width / 2 + 0.005;
      solid(
        crumb
          .clone()
          .scale(1, size * 0.86, size * 0.86)
          .rotateY(a),
        x + Math.cos(a) * offset,
        y + size * 0.061,
        z - Math.sin(a) * offset,
        crust,
      );
    }
  }
  // Two crowded shelves of stale bread, a missing patch of plaster, and
  // baguettes still hanging where the ceiling meets the back wall.
  const back = -d + 0.32;
  box(-1.61, 2.11, back, 4.02, 2.12, 0.14, 0xccb799);
  for (const x of [-3.57, 0.35]) box(x, 2.11, back + 0.26, 0.092, 2.19, 0.74, cream);
  for (let n = 0; n < 3; n++) {
    const h = 1.06 + n * 1.05;
    box(-1.61, h, back + 0.26, 4.03, 0.1, 0.75, cream);
    if (n < 2)
      for (let i = 0; i < 5; i++)
        bread(-3.07 + i * 0.72, h + 0.05, back + 0.33, random() * 2 - 0.9, 0.81 + random() * 0.32);
  }
  block(-1.61, back + 0.26, 4.03, 0.75, 3.21);

  for (let i = 0; i < 4; i++) {
    const x = 0.87 + i * 0.81;
    baguette(x, 3.38, back + 0.41, 2.41, 0, 0, 0);
    box(x, 4.69, back + 0.41, 0.018, 0.35, 0.018, ink);
  }
  for (const [x, z, drop] of [
    [0.49, -9.1, 2.1],
    [2.84, -8.9, 2.88],
    [west + 0.35, -4.41, 2.38],
    [west + 0.32, 1.34, 2.87],
    [west + 0.34, 7.64, 1.54],
    [3.4, 3.64, 2.95],
    [3.47, 5.1, 2.02],
  ])
    vine(x, z, drop);
  cobweb(-2.14, 2.53, -9.12, 1.07, 0.61, 0.06);
  cobweb(-3.05, 4.21, -8.6, 0.73, 0.46, -0.61);
  function counter(x, z, width, depth) {
    box(x, 0.45, z, width - 0.16, 0.84, depth - 0.17, 0xcf9584);
    box(x, 0.91, z, width, 0.14, depth, cream);
    block(x, z, width, depth, 0.98);
  }
  counter(west + 0.8, -2.19, 1.4, 4.84);
  baguette(-3.11, 1.13, -3.48, 1.82, pi / 2, 0, 0);
  // Purple three-tier cake with piped rims, mint jewels and lime-green toppings.
  const cakeX = west + 0.84,
    cakeZ = -1.61;
  for (let i = 0; i < 3; i++) {
    const h = 0.99 + i * 0.47,
      r = 0.64 - i * 0.12;
    disk(cakeX, h + 0.24, cakeZ, r, 0.46, 0x862d73);
    for (const y of [h + 0.041, h + 0.44]) disk(cakeX, y, cakeZ, r + 0.061, 0.092, 0xd478c4);
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6 + i * 0.24;
      solid(new THREE.OctahedronGeometry(0.084), cakeX + r * Math.cos(a), h + 0.25, cakeZ + r * Math.sin(a), 0x2de7bc);
    }
  }
  for (let i = 0; i < 6; i++)
    solid(
      new THREE.IcosahedronGeometry(0.073),
      cakeX + 0.23 * Math.cos((i * pi) / 3),
      2.46,
      cakeZ + 0.23 * Math.sin((i * pi) / 3),
      0x96e84b,
    );
  // Cookie under a glass bell with a curled wrought-iron foot.
  const table = -2.02,
    stop = -2.71;
  disk(table, 0.65, stop, 0.042, 1.15, ink);
  disk(table, 1.18, stop, 0.61, 0.115, ink);
  for (const s of [-1, 1]) {
    const foot = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(table, 0.52, stop),
      new THREE.Vector3(table + s * 0.25, -0.33, stop),
      new THREE.Vector3(table + s * 0.37, 0.23, stop),
    );
    solid(new THREE.TubeGeometry(foot, 12, 0.034, 5), 0, 0, 0, ink);
  }
  box(table, 1.5, stop, 0.52, 0.49, 0.46, 0xdcb984, 0.05, -0.2, -0.07);
  for (let i = 0; i < 18; i++)
    solid(
      new THREE.IcosahedronGeometry(0.034),
      table + random() * 0.46 - 0.23,
      1.3 + random() * 0.46,
      stop + 0.24,
      0x61423a,
    );
  const cloche = new THREE.Mesh(new THREE.SphereGeometry(0.592, 24, 12, 0, 2 * pi, 0, pi / 2), glass);
  cloche.position.set(table, 1.22, stop);
  store.add(cloche);
  solid(new THREE.TorusGeometry(0.6, 0.014, 5, 32, pi), table, 1.22, stop, 0x65759d);
  solid(new THREE.TorusGeometry(0.599, 0.035, 6, 20, 0.7).rotateZ(2.04).rotateY(0.33), table, 1.22, stop, 0xf7faff);
  solid(new THREE.TorusGeometry(0.58, 0.019, 6, 30).rotateX(pi / 2), table, 1.237, stop, 0x73718f);
  solid(new THREE.TorusGeometry(0.594, 0.021, 6, 24, 1.39).rotateZ(1.7).rotateY(-0.72), table, 1.22, stop, 0xe8fbff);
  block(table, stop, 1.1, 1.1, 1.81);
  counter(1.52, -2.8, 1.62, 3.9);
  for (let i = 0; i < 4; i++) for (const x of [1.15, 1.84]) bread(x, 0.99, -4.2 + 0.92 * i, random() * 2);
  cobweb(1.49, 0.71, -0.79, 0.64, 0.42, 0.04);

  // Hand-scored loaves share one instanced mesh, including the slumped piles.
  function pile(x, z, count, span) {
    for (let i = 0; i < count; i++) {
      const a = random() * 2 * pi,
        layer = i / count,
        spread = 1 - layer * 0.7;
      baguette(
        x + Math.sin(a) * 0.36 * spread,
        0.24 + 1.62 * layer,
        z + Math.cos(a) * span * spread,
        1.45 + random() * 0.92,
        pi / 2 + (random() - 0.5) * 0.55,
        random() * pi,
        random() * 0.21,
      );
    }
    block(x, z, 1.78, 2 * span + 1.1, 1.75);
    cobweb(x - 0.86, 1.11, z + 0.62, 0.94, 0.76, 1.1);
  }
  pile(2.62, -6.53, 44, 1.84);
  pile(2.59, 6.9, 52, 2.16);
  pile(-2.66, 7.66, 38, 1.4);
  counter(-3.07, 3.49, 1.39, 2.46);
  for (let i = 0; i < 3; i++) bread(-3.07, 0.98, 2.69 + i * 0.81, random());
  const crust = new THREE.LatheGeometry(
    [
      [0, -1],
      [0.56, -0.88],
      [0.89, -0.62],
      [1, 0],
      [0.89, 0.62],
      [0.56, 0.88],
      [0, 1],
    ].map(([u, v]) => new THREE.Vector2(u, v)),
    12,
  );
  const baked = new THREE.InstancedMesh(crust, new THREE.MeshBasicMaterial({ map: breadSkin() }), loaves.length);
  const edge = new THREE.InstancedMesh(
    crust,
    new THREE.MeshBasicMaterial({ color: 0x633727, side: THREE.BackSide }),
    loaves.length,
  );
  loaves.forEach((matrix, i) => {
    baked.setMatrixAt(i, matrix);
    edge.setMatrixAt(i, matrix.clone().scale(new THREE.Vector3(1.055, 1.008, 1.055)));
  });
  const web = new THREE.BufferGeometry();
  web.setAttribute('position', new THREE.Float32BufferAttribute(threads, 3));
  store.add(
    baked,
    edge,
    new THREE.LineSegments(web, new THREE.LineBasicMaterial({ color: 0xfffbf9, transparent: true, opacity: 0.63 })),
  );
  store.add(new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { colliders };
}
