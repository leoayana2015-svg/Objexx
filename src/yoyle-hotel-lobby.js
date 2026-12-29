import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art } from './yoyle-surfaces.js';

const turn = Math.PI / 2;
const ink = 0x2a202c;

function wallpaper() {
  const map = art(256, 256, (c) => {
    c.fillStyle = '#b5989c';
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#ab8d91';
    c.lineWidth = 4;
    c.fillStyle = '#af9195';
    for (let x = 0; x <= 256; x += 64) {
      c.beginPath();
      c.moveTo(x, 0);
      for (let y = 0; y <= 128; y += 128) {
        c.bezierCurveTo(x - 35, y + 51, x + 35, y + 77, x, y + 128);
        c.fill(new Path2D(`M${x + 32} ${y + 27}q25 38 0 74q-25 -37 0 -74`));
      }
      c.stroke();
    }
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

function grain(ceiling) {
  return art(1024, 1024, (c) => {
    c.fillStyle = ceiling ? '#30292f' : '#4d3d3a';
    c.fillRect(0, 0, 1024, 1024);
    c.strokeStyle = ceiling ? '#433940' : '#604d49';
    c.lineWidth = 1.8;
    for (let row = 0; row < 64; row++) {
      c.beginPath();
      for (let x = 0; x <= 1024; x += 8) {
        const offset = 5 * Math.sin(x * 0.023 + row * 0.23) + 2 * Math.cos(x * 0.07 - row * 0.3);
        c.lineTo(x, row * 16 + offset);
      }
      c.stroke();
      if (row % 3) continue;
      c.beginPath();
      c.ellipse((row * 307) % 1024, row * 16 + 8, 17, 3, 0, 0, Math.PI * 2);
      c.stroke();
    }
  });
}

// Repeating nested leaves, with a serrated fringe around the carpets.
function leafMap(mirror = false) {
  return art(512, 512, (c) => {
    c.translate(256, 256);
    const leaf = new Path2D('M-245 0Q0 -364 245 0Q0 364 -245 0Z');
    const layer = (size, color) => {
      c.save();
      c.scale(size, size);
      c.fillStyle = color;
      c.fill(leaf);
      c.restore();
    };
    if (mirror) {
      layer(1, '#330f1b');
      layer(0.973, '#a31528');
      layer(0.858, '#230f1e');
      layer(0.838, '#cfcbcb');
      c.scale(0.838, 0.838);
      c.clip(leaf);
      c.fillStyle = '#f4f0ef6b';
      c.rotate(0.7);
      c.fillRect(-240, -98, 480, 31);
      c.fillRect(-240, -57, 480, 10);
      return;
    }
    for (let i = -239; i <= 239; i += 9) {
      const y = 182 * (1 - (i / 245) ** 2);
      c.fillStyle = '#958265';
      c.fillRect(i, -y - 8, 5, 2 * y + 16);
    }
    layer(1, '#857151');
    layer(0.95, '#3f101a');
    layer(0.92, '#7a1124');
    layer(0.84, '#550e22');
    layer(0.81, '#771025');
    layer(0.5, '#520c1d');
    layer(0.39, '#801429');
    layer(0.16, '#581022');
    c.fillStyle = '#590d20';
    for (let i = -5; i <= 5; i++) {
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(i * 28, side * (118 - 3.9 * i * i), 10, 0, 2 * Math.PI);
        c.fill();
      }
    }
  });
}

function tillKeys() {
  return art(384, 256, (c) => {
    c.fillStyle = '#433e42';
    c.fillRect(0, 0, 384, 256);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        c.fillStyle = '#292628';
        c.beginPath();
        c.arc(40 + 76 * col, 44 + 82 * row, 30, 0, 2 * Math.PI);
        c.fill();
        c.fillStyle = '#696465';
        c.beginPath();
        c.arc(40 + 76 * col, 42 + 82 * row, 24, 0, 2 * Math.PI);
        c.fill();
      }
    }
  });
}

export function createHotelLobby(signMap) {
  const interior = new THREE.Group();
  interior.name = 'Evil Here Hotel • Lobby';
  const solids = [];
  function shape(g, x, y, z, color) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.deleteAttribute('uv');
    const tint = new THREE.Color(color);
    const rgb = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    solids.push(geo.translate(x, y, z));
  }
  function box(x, y, z, w, h, d, color, yaw = 0) {
    shape(new THREE.BoxGeometry(w, h, d).rotateY(yaw), x, y, z, color);
  }
  function panel(map, x, y, z, w, h, yaw = 0, pitch = 0, color = 0xffffff) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map, color, alphaTest: 0.4 }),
    );
    mesh.rotation.set(pitch, yaw, 0, 'YXZ');
    mesh.position.set(x, y, z);
    interior.add(mesh);
    return mesh;
  }

  const height = 5.5;
  panel(grain(false), 0, 0, -1.9, 10, 16.2, 0, -turn);
  panel(grain(true), 0, height, -1.9, 10, 16.2, 0, turn);
  const paper = wallpaper();
  function wall(x, z, width, yaw = 0, shade = 0xffffff, base = 0) {
    const h = height - base;
    const p = panel(paper, x, base + h / 2, z, width, h, yaw, 0, shade);
    const uv = p.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / 1.8, (uv.getY(i) * h) / 1.8);
    if (base) return;
    box(x, 1.78, z, width, 0.29, 0.135, 0x76585b, yaw);
    box(x, 1.82, z, width, 0.22, 0.15, 0xe4cec4, yaw);
    box(x, 0.056, z, width, 0.112, 0.122, 0x372833, yaw);
  }
  for (const side of [-1, 1]) {
    wall(side * 5, -1.9, 16.2, -side * turn, 0xd1ced4);
    wall(side * 3.24, -6.2, 3.52);
    wall(side * 3.24, -6.42, 3.52, Math.PI, 0xe4d9df);
  }
  wall(0, -6.2, 2.96, 0, 0xffffff, 4.1);
  wall(0, -6.42, 2.96, Math.PI, 0xe4d9df, 4.1);
  wall(0, -10, 10, 0, 0xd9cbd6);
  wall(0, 6.2, 10, Math.PI);
  const rug = leafMap();
  for (const z of [-3.47, -0.44]) panel(rug, 0.56, 0.012, z, 4.42, 3.82, 0, -turn);

  // Open blue sliding doors to the corridor. The dark double doors face the street.
  for (const side of [-1, 1]) {
    box(side * 1.38, 2.05, -6.31, 0.4, 4.1, 0.29, 0x1e1828);
    box(side * 1.39, 2.05, -6.31, 0.22, 3.98, 0.305, 0x8ac2ec);
    box(side * 1.53, 2.05, -6.31, 0.12, 4.1, 0.35, 0xb8cced);
    box(side * 0.75, 1.9, 6.06, 1.5, 3.8, 0.22, 0x504852);
    box(side * 0.75, 1.9, 5.936, 1.36, 3.66, 0.04, 0x151219);
    box(side * 0.19, 1.78, 5.87, 0.1, 0.64, 0.15, 0xd9d5dc);
  }
  box(0, 4.1, -6.31, 3.18, 0.15, 0.36, 0xb8cced);
  panel(signMap, -3.24, 4.13, -6.14, 3.35, 3.35 / 2.65);
  function plaque(x, y, z, lines) {
    const map = art(320, 168, (c) => {
      c.fillStyle = '#a098a3';
      c.fillRect(0, 0, 320, 168);
      c.fillStyle = '#312b35';
      c.textAlign = 'center';
      c.font = lines.length === 1 ? 'bold 148px serif' : 'bold 78px serif';
      lines.forEach((line, i) => c.fillText(line, 160, lines.length === 1 ? 134 : 73 + 77 * i));
    });
    box(x, y, z, 1.07, 0.58, 0.074, ink);
    panel(map, x, y, z + 0.04, 1.01, 0.52);
  }
  plaque(-2.28, 2.54, -6.15, ['WELL,', 'COME!']);
  // Room 003 is closed. Its silver frame follows the chipped silhouette
  // seen in the corridor near 16:06 of Well Rested.
  const surround = new THREE.Shape();
  surround.moveTo(-1.18, 0);
  for (const [x, y] of [
    [-1.18, 3.35],
    [-1.33, 3.55],
    [-1.28, 3.63],
    [-0.9, 3.63],
    [0, 3.91],
    [0.87, 3.63],
    [1.29, 3.63],
    [1.34, 3.55],
    [1.18, 3.38],
    [1.18, 2.95],
    [1.3, 2.73],
    [1.18, 2.5],
    [1.18, 1.94],
    [1.3, 1.64],
    [1.18, 1.4],
    [1.18, 0.86],
    [1.3, 0.51],
    [1.18, 0.3],
    [1.18, 0],
  ])
    surround.lineTo(x, y);
  surround.closePath();
  shape(new THREE.ExtrudeGeometry(surround, { depth: 0.26, bevelEnabled: false }), -2.48, 0, -10, 0xaba6b8);
  box(-2.48, 1.72, -9.73, 2.07, 3.44, 0.09, 0x259977);
  for (const side of [-1, 1]) {
    for (const y of [0.64, 1.74, 2.75]) {
      box(-2.48 + side * 0.46, y, -9.667, 0.71, 0.87, 0.07, 0x2daf88);
      box(-2.48 + side * 0.46, y, -9.62, 0.59, 0.75, 0.05, 0x299c7b);
    }
  }
  shape(new THREE.SphereGeometry(0.087, 10, 6), -3.37, 1.54, -9.57, 0x401126);
  plaque(-0.68, 2.3, -9.94, ['003']);
  panel(leafMap(true), 2.31, 2.48, -9.89, 3.28, 3.65).rotation.z = turn;

  // The two slanted keypads on the reception desk face guests on the carpet.
  const shadow = art(256, 512, (c) => {
    c.fillStyle = '#20101777';
    c.filter = 'blur(14px)';
    c.fillRect(43, 47, 170, 418);
  });
  const floorShadow = panel(shadow, -2.62, 0.008, -1.94, 2.4, 7.35, 0, -turn);
  floorShadow.material.alphaTest = 0;
  floorShadow.material.transparent = true;
  floorShadow.material.depthWrite = false;
  box(-2.62, 1.16, -1.94, 1.55, 0.18, 6.12, 0xceb7ac);
  box(-2.62, 1.06, -1.94, 1.55, 0.04, 6.12, 0x936e6c);
  const keys = tillKeys();
  for (const z of [0.42, -4.15]) {
    for (const x of [-3.14, -2.09]) box(x, 0.53, z, 0.124, 1.06, 0.124, 0x51484b);
    box(-2.5, 1.4, z, 0.68, 0.3, 0.8, 0x50494a);
    box(-2.5, 1.553, z, 0.54, 0.016, 0.67, 0x777268);
    box(-2.5, 1.574, z, 0.4, 0.022, 0.48, 0x956d65);
    box(-2.5, 1.589, z, 0.27, 0.012, 0.35, 0x908f69);
    shape(new THREE.BoxGeometry(0.39, 0.08, 0.8).rotateZ(-0.92), -2.05, 1.4, z, ink);
    panel(keys, -2, 1.437, z, 0.77, 0.37, turn, -0.65);
  }

  addLamps(shape, panel);
  const fittings = new THREE.Mesh(
    mergeGeometries(solids),
    new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
  );
  interior.add(fittings);
  return {
    interior,
    interiorColliders: [
      { x: -2.62, z: -1.94, halfX: 0.775, halfZ: 3.06, rotation: 0 },
      ...[-1, 1].map((side) => ({ x: side * 3.09, z: -6.31, halfX: 1.91, halfZ: 0.17, rotation: 0 })),
    ],
    bounds: { minX: -5, maxX: 5, minZ: -9.6, maxZ: 5.9 },
    exit: { x: 0, z: 5 },
  };
}

function addLamps(shape, panel) {
  const beam = art(192, 192, (c) => {
    const glow = c.createLinearGradient(0, 192, 0, 0);
    glow.addColorStop(0, '#fff4f0');
    glow.addColorStop(0.85, '#ffd7cb00');
    c.fillStyle = glow;
    c.fill(new Path2D('M0 0H192L117 192H75Z'));
  });
  function sconce(x, z, yaw) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw);
    const halo = panel(beam, x + dx * 0.014, 3.36, z + dz * 0.014, 1.15, 1.21, yaw);
    halo.material.alphaTest = 0;
    halo.material.depthWrite = false;
    halo.material.transparent = true;
    const bowl = new THREE.CylinderGeometry(0.32, 0.12, 0.27, 10).scale(1, 1, 0.68).rotateY(yaw);
    shape(bowl, x + dx * 0.14, 2.67, z + dz * 0.14, ink);
    for (const side of [-1, 1]) {
      const curl = new THREE.ConeGeometry(0.094, 0.55, 6).rotateZ(-side * 0.78).rotateY(yaw);
      shape(curl, x + dx * 0.13 + side * dz * 0.26, 2.58, z + dz * 0.13 - side * dx * 0.26, 0x30232d);
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-4.05, -0.2, 3.65, -8]) sconce(side * 5, z, -turn * side);
    sconce(side * 3.3, 6.2, Math.PI);
  }
  sconce(3.14, -6.2, 0);
  sconce(0.41, -10, 0);

  // Turned central spindle, scrolled brass candle arms and suspended blue prisms.
  const gold = new THREE.Color(0xffb338).multiplyScalar(1.7);
  const x = 0.3,
    z = -1.75;
  const profile = [
    [0, 3.75],
    [0.17, 3.83],
    [0.22, 3.97],
    [0.08, 4],
    [0.04, 4.08],
    [0.106, 4.43],
    [0.18, 4.54],
    [0.25, 4.56],
    [0.24, 4.63],
    [0.14, 4.65],
    [0.17, 4.83],
    [0.08, 5.03],
    [0.29, 5.1],
    [0.047, 5.13],
    [0.047, 5.54],
  ];
  shape(
    new THREE.LatheGeometry(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
      12,
    ),
    x,
    0,
    z,
    gold,
  );
  function prism(u, y, v) {
    shape(new THREE.IcosahedronGeometry(0.073), u, y, v, 0x4557c0);
    shape(new THREE.OctahedronGeometry(0.1).scale(0.85, 1.7, 0.85), u, y - 0.207, v, 0x8cbdff);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4;
    const dx = Math.cos(a),
      dz = Math.sin(a);
    const guide = [
      [0.12, 3.94],
      [0.37, 3.76],
      [0.94, 4.14],
      [1.28, 4.03],
      [1.27, 3.86],
      [1.16, 3.88],
      [1.17, 3.96],
    ];
    const path = new THREE.CatmullRomCurve3(guide.map(([r, h]) => new THREE.Vector3(r * dx, h, r * dz)));
    shape(new THREE.TubeGeometry(path, 25, 0.052, 7), x, 0, z, gold);
    const u = x + 1.09 * dx,
      v = z + 1.09 * dz;
    shape(new THREE.CylinderGeometry(0.149, 0.07, 0.129, 10), u, 4.22, v, gold);
    shape(new THREE.CylinderGeometry(0.087, 0.08, 0.224, 10), u, 4.39, v, 0xe2ebff);
    shape(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 5), u, 4.52, v, ink);
    prism(x + 1.22 * dx, 3.76, z + 1.22 * dz);
    if (i % 2) continue;
    shape(new THREE.TorusGeometry(0.13, 0.044, 6, 15).rotateY(-a), x + dx * 0.27, 4.68, z + dz * 0.27, gold);
    prism(x + dx * 0.38, 4.51, z + dz * 0.38);
  }
}
