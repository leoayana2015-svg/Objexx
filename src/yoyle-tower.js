import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tau = Math.PI * 2;
const ivory = 0xf3efea;
const stone = 0xc4bfc6;
const metal = 0x686477;
const trim = 0x393348;
const glass = 0x25263b;
const brass = 0xe1a953;
const red = 0xff413e;
const spectrum = [0xff3a4f, 0xff8a2c, 0xffee34, 0x9df929, 0x26f076, 0x28f4dc, 0x36b8ff, 0x4456ff, 0xb942fc];

// Most of the tower is static. Bake the smaller pieces into two vertex-colored meshes.
export function createYoyleTower(group) {
  const tower = new THREE.Group();
  tower.name = 'Yoyle Needy';
  group.add(tower);
  const solids = [];
  const lamps = [];
  // The architecture follows the city's doubled block scale. Doors, buttons,
  // labels and handrails are built separately in player-sized world units.
  const scale = 2;
  const deckHeight = 81 * scale;
  const baseRadius = 6.5 * scale;
  const colliders = [{ x: 0, z: 0, rotation: 0, halfX: baseRadius, halfZ: baseRadius }];
  let seed = 428;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }

  function add(geometry, color, target = solids) {
    const tint = new THREE.Color(color);
    const rgb = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    target.push(geometry);
  }

  // The local +Z axis always points away from the center of the shaft.
  function box(x, y, z, w, h, d, color, angle = 0, target) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.translate(x, y, z).rotateY(angle);
    add(geometry, color, target);
  }

  function drum(y, top, bottom, height, color, target) {
    add(new THREE.CylinderGeometry(top, bottom, height, 48).translate(0, y, 0), color, target);
  }

  function hoop(y, radius, width, color, target) {
    add(new THREE.TorusGeometry(radius, width, 6, 64).rotateX(Math.PI / 2).translate(0, y, 0), color, target);
  }

  function brace(start, end, bottom, top, color) {
    const from = new THREE.Vector3(...start);
    const to = new THREE.Vector3(...end);
    const axis = to.clone().sub(from);
    const mid = from.lerp(to, 0.5);
    const geometry = new THREE.CylinderGeometry(top, bottom, axis.length(), 14);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
    geometry.translate(mid.x, mid.y, mid.z);
    add(geometry, color);
  }

  // A cracked circular apron with old brass inlays and small islands of grass.
  drum(0, 20.8, 20.8, 0.15, 0x867684);
  drum(0.04, 20.2, 20.2, 0.12, 0xb09ba1);
  drum(0.085, 16.55, 16.55, 0.06, 0xc2ada9);
  for (const radius of [7.25, 16.6, 19.7]) hoop(0.1, radius, 0.055, brass);
  for (let i = 0; i < 24; i++) {
    const a = tau * (i + 0.5) / 24;
    box(0, 0.114, 13, 0.046, 0.018, 14.32, 0x796977, a);
    box(0, 0.107, 18.47, i % 6 === 0 ? 0.45 : 0.18, 0.02, i % 6 === 0 ? 1.86 : 0.83, brass, a);
    if (i % 5 !== 1) continue;
    let x = 0;
    for (let j = 0; j < 5; j++) {
      const dx = random() - 0.5;
      const slab = new THREE.BoxGeometry(0.058, 0.012, Math.hypot(dx, 0.6) + 0.04);
      slab.rotateY(Math.atan2(dx, 0.6)).translate(x + dx / 2, 0.132, 13.5 + j * 0.6).rotateY(a);
      add(slab, 0x635567);
      x += dx;
    }
  }
  for (let patch = 0; patch < 28; patch++) {
    const a = random() * tau;
    const r = random() > 0.6 ? 7.18 : 20.1;
    for (let i = 0; i < 8; i++) {
      const h = 0.22 + random() * 0.66;
      const blade = new THREE.CylinderGeometry(0.018, 0.108, h, 3);
      blade.rotateZ(random() - 0.5).translate(random() * 1.7 - 0.85, 0.08 + h / 2, r + random() * 0.55).rotateY(a);
      add(blade, [0xa9a338, 0x817534, 0x535936][i % 3]);
    }
  }

  const apronEnd = solids.length;

  // Four tapered concrete buttresses and a narrower central lift shaft.
  drum(3.7, 5.82, 6.38, 7.4, 0x938896);
  drum(0.57, 6.43, 6.43, 1.14, 0x635565);
  drum(7.39, 6.48, 6.48, 0.56, ivory);
  drum(8, 4.1, 6.35, 0.84, stone);
  drum(41.2, 3.02, 4.12, 65.65, ivory);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = 9 * sx;
      const z = 9 * sz;
      colliders.push({ x: x * scale, z: z * scale, rotation: 0, halfX: 2.5 * scale, halfZ: 2.5 * scale });
      box(x, 0.59, z, 5, 1.18, 5, metal);
      box(x, 1.35, z, 4.68, 0.36, 4.68, 0xaa9d9b);
      brace([x, 1.5, z], [sx * 2.16, 74, sz * 2.16], 2.22, 1.16, 0xeae4df);
      brace([x, 1.48, z], [sx * 8.84, 3.22, sz * 8.84], 2.29, 2.18, 0xa6999b);
      for (let i = -2; i <= 2; i++) {
        box(x + i * 0.86, 0.79, z + sz * 2.51, 0.5, 0.19, 0.025, brass);
      }
      for (let i = 0; i < 9; i++) {
        const angle = random() * tau;
        const len = random() * 1.3;
        box(x + Math.sin(angle) * 2.33, 1.52 - len / 2, z + sz * 2.51, 0.06 + random() * 0.16, len, 0.03, 0x92775e);
      }
    }
  }

  // Navigation lamps in recessed strips. A few of the old tubes have burned out.
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI / 2;
    for (let i = 0; i < spectrum.length; i++) {
      const y = 68.8 - i * 6.95;
      const radius = 4.12 - (y - 8.4) * 1.1 / 65.65;
      box(0, y, radius, 1.05, 4.3, 0.17, 0x918e9d, a);
      box(0, y, radius + 0.1, 0.76, 3.7, 0.13, 0x514e5b, a);
      const dark = (side * 3 + i) % 17 === 11;
      box(0, y, radius + 0.18, 0.58, 3.45, 0.12, dark ? glass : spectrum[i], a, dark ? solids : lamps);
    }
  }

  // Observation drum, projecting balcony and rooftop aerial.
  drum(74.1, 6.1, 4.3, 2.2, stone);
  drum(76.25, 10.85, 6.1, 2.1, ivory);
  drum(77.48, 11.55, 11.2, 0.43, trim);
  drum(78.5, 11.75, 11.55, 1.68, ivory);
  drum(79.64, 12.7, 11.75, 0.6, stone);
  drum(80.47, 13.13, 12.7, 1.06, ivory);
  drum(80.945, 13.13, 13.13, 0.11, 0xbcb0ad);
  drum(83.75, 8.94, 8.94, 5.5, glass);
  drum(81.38, 9.02, 9.02, 0.76, stone);
  drum(86.66, 11.94, 11.66, 0.86, ivory);
  drum(87.28, 10.5, 11.96, 0.38, stone);
  drum(87.72, 6.45, 10.6, 0.54, ivory);
  drum(88.14, 3.7, 6.45, 0.35, stone);
  hoop(80.34, 12.99, 0.105, trim);
  hoop(77.88, 11.56, 0.09, red, lamps);
  hoop(86.56, 11.87, 0.12, red, lamps);
  for (let i = 0; i < 64; i++) {
    const a = i * tau / 64;
    box(0, 83.66, 8.95, 0.102, 5.33, 0.13, metal, a);
    if (i % 4 !== 2) {
      box(0, 78.59, 11.67, 1.18, 0.95, 0.21, red, a, lamps);
    }
    if (i > 3 && i < 61) {
      box(0, 84.94, 8.97, 0.76, 0.88, 0.04, i % 9 === 2 ? trim : red, a, lamps);
    }
    if (i % 4 === 0) {
      box(0, 83.51, 9.07, 0.39, 5.42, 0.36, ivory, a);
      box(0, 81.22, 9.12, 0.6, 0.44, 0.49, metal, a);
    }
    if (i % 2 === 0) {
      box(0, 81.006, 11.01, 0.046, 0.01, 4, 0x817681, a);
      box(0, 81.01, 12.51, 1.7, 0.014, 0.11, brass, a);
    }
  }
  drum(92.12, 1.28, 2.44, 7.92, ivory);
  drum(106.98, 0.24, 1.32, 22.12, stone);
  for (const [y, radius] of [[91, 2.13], [96, 1.46], [104, 1.05], [113, 0.64], [118, 0.41]]) {
    drum(y, radius, radius, 0.44, metal);
  }
  add(new THREE.SphereGeometry(0.84, 12, 8).translate(0, 118.82, 0), 0xff252f, lamps);

  // Preserve the original pavement height at the player's feet.
  solids.forEach((geometry, i) => geometry.scale(scale, i < apronEnd ? 1 : scale, scale));
  for (const geometry of lamps) geometry.scale(scale, scale, scale);
  const railRadius = 12.94 * scale;
  hoop(deckHeight + 1.18, railRadius, 0.087, trim);
  hoop(deckHeight + 0.52, railRadius, 0.05, metal);
  const posts = 64 * scale;
  for (let i = 0; i < posts; i++) {
    box(0, deckHeight + 0.58, railRadius, 0.086, 1.16, 0.085, metal, i * tau / posts);
  }

  // The upper lift opens toward downtown, on the north side of the ring.
  function lift(y, z, label, angle = 0) {
    const first = solids.length;
    const lit = lamps.length;
    box(0, y + 2.58, z - 0.58, 5.84, 5.16, 1.14, trim);
    for (const side of [-1, 1]) {
      box(side * 2.77, y + 2.65, z - 0.27, 0.48, 5.3, 0.89, ivory);
      box(side * 1.03, y + 1.98, z + 0.02, 2.02, 3.96, 0.082, metal);
      box(side * 1.04, y + 2.88, z + 0.07, 1.32, 0.53, 0.04, glass);
      box(side * 1.03, y + 0.56, z + 0.08, 2.01, 0.13, 0.03, brass);
      box(side * 2.13, y + 2.04, z + 0.055, 0.12, 4.06, 0.18, brass);
    }
    box(0, y + 5.23, z - 0.17, 6.39, 0.26, 1.57, ivory);
    box(2.38, y + 1.79, z + 0.08, 0.26, 0.65, 0.07, metal);
    box(2.38, y + 1.88, z + 0.13, 0.17, 0.17, 0.044, 0xffec62, 0, lamps);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.92, 0.96), new THREE.MeshBasicMaterial({ map: makeLiftSign(label) }));
    board.position.set(0, y + 4.58, z + 0.06);
    if (angle) {
      for (const geometry of [...solids.slice(first), ...lamps.slice(lit)]) geometry.rotateY(angle);
      board.position.applyAxisAngle(new THREE.Vector3(0,1,0), angle);
      board.rotation.y = angle;
    }
    tower.add(board);
  }
  lift(0, baseRadius, 'OBSERVATION LIFT');
  lift(deckHeight, 9.28 * scale, 'RETURN TO PLAZA', Math.PI);

  const shell = new THREE.Mesh(mergeGeometries(solids), new THREE.MeshLambertMaterial({ vertexColors: true }));
  shell.receiveShadow = true;
  tower.add(shell, new THREE.Mesh(mergeGeometries(lamps), new THREE.MeshBasicMaterial({ vertexColors: true })));
  for (const geometry of [...solids, ...lamps]) geometry.dispose();

  return {
    entry: { x: 0, y: 0, z: baseRadius + 2 },
    balcony: { x: 0, y: deckHeight, z: -20 },
    viewpoint: { x: 0, y: deckHeight, z: -25 },
    baseRadius,
    deckInnerRadius: 9.5 * scale,
    deckOuterRadius: 12.7 * scale,
    colliders,
  };
}

function makeLiftSign(label) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 150;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#222438';
  ctx.fillRect(0, 0, 768, 150);
  ctx.fillStyle = '#fff4cf';
  ctx.font = 'bold 63px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 157, 79, 593);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(14, 14, 122, 122);
  function polygon(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fill();
  }
  polygon('#ffd82c', 35, 14, 115, 14, 75, 69);
  polygon('#0266bd', 14, 19, 66, 89, 66, 136, 14, 136);
  polygon('#9636ec', 136, 19, 84, 89, 84, 136, 136, 136);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
