import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cutOpening, galleryWindow, stairs } from './yoyle-museum-layout.js';
import { art } from './yoyle-surfaces.js';

const pi = Math.PI;
const ink = 0x252332;
const mint = 0xcceae7;

function plaster(random) {
  return art(1536, 768, c => {
    c.fillStyle = '#6a5875';
    c.fillRect(0, 0, 1536, 768);
    for (let i = 0; i < 26; i++) {
      const x = i === 0 ? 947 : i === 1 ? 177 : random() * 1536;
      const y = i === 0 ? 271 : i === 1 ? 424 : random() * 768;
      const r = i === 0 ? 190 : i === 1 ? 100 : 8 + random() * 76;
      c.save();
      c.beginPath();
      for (let j = 0; j < 46; j++) {
        const a = j * 2 * pi / 46;
        const d = r * (.88 + .19 * Math.cos(7 * a) + random() * .23);
        c.lineTo(x + d * .63 * Math.cos(a), y + d * Math.sin(a));
      }
      c.closePath();
      c.fillStyle = '#3b2b4677';
      c.fill();
      if (i < 2) {
        c.clip();
        for (let j = 0; j < 30; j++) {
          c.fillStyle = j % 2 ? '#5c4a3e' : '#6a5849';
          c.fillRect(x - r, y - r * 1.4 + 18 * j, r * 2, 17);
        }
      }
      c.restore();
      if (i % 2) continue;
      c.strokeStyle = '#46354e';
      c.lineWidth = 1.4;
      c.beginPath();
      for (let j = 0; j < 10; j++) c.lineTo(x + 14 * j + random() * 35, y + j * 20);
      c.stroke();
    }
    for (const x of [185, 311, 981, 1404]) {
      let u = x;
      for (let i = 0; i < 23; i++) {
        const v = x === 981 ? 270 : 0;
        c.strokeStyle = '#20372e';
        c.beginPath();
        c.moveTo(u, v + i * 11);
        u += 11 * Math.cos(i * .42 + x);
        c.lineTo(u, v + i * 11 + 11);
        c.stroke();
        c.fillStyle = i % 3 ? '#34503e' : '#415c43';
        c.beginPath();
        c.ellipse(u, v + i * 11 + 12, 4, 10, i % 2 ? .7 : -.8, 0, 2 * pi);
        c.fill();
      }
    }
    const shade = c.createLinearGradient(0, 0, 0, 768);
    shade.addColorStop(0, '#23173152');
    shade.addColorStop(.21, '#23173100');
    shade.addColorStop(.87, '#23173100');
    shade.addColorStop(1, '#23173145');
    c.fillStyle = shade;
    c.fillRect(0, 0, 1536, 768);
  });
}

function parquet(random) {
  return art(1024, 1024, c => {
    c.fillStyle = '#735d4b';
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      c.save();
      c.translate(64 + i * 128, 64 + j * 128);
      for (let k = 0; k < 4; k++) {
        c.fillStyle = k % 2 ? (random() < .5 ? '#695747' : '#665546') : (random() < .5 ? '#796450' : '#796451');
        c.fill(new Path2D('M-64 -64H64L0 1Z'));
        c.rotate(pi / 2);
      }
      c.restore();
    }
    const spill = c.createLinearGradient(0, 680, 0, 1024);
    spill.addColorStop(0, '#ffce6c00');
    spill.addColorStop(1, '#ffe8aa5c');
    c.fillStyle = spill;
    for (let i = 0; i < 4; i++) {
      c.fill(new Path2D('M108 1024L0 660H183L290 1024Z'));
      c.translate(209, 0);
    }
  });
}

// The lettering and fractured glass stay legible up close in first person.
function information(chart) {
  return art(768, chart ? 768 : 1024, c => {
    const h = c.canvas.height;
    c.fillStyle = '#ccecea';
    c.fillRect(0, 0, 768, h);
    c.fillStyle = '#a8cfcc';
    for (let x = -650; x < 800; x += 310) {
      c.save();
      c.translate(x, 0);
      c.rotate(-.54);
      c.fillRect(0, 0, 111, 1500);
      c.restore();
    }
    c.fillStyle = '#12171a';
    c.fillRect(62, 62, 644, h - 124);
    c.strokeStyle = '#ebffff';
    c.lineWidth = 6;
    c.strokeRect(60, 60, 648, h - 120);
    c.fillStyle = '#ffa65d';
    if (chart) {
      [428, 296, 176, 415, 247, 373, 288].forEach((height, i) => {
        c.fillRect(128 + 76 * i, 588 - height, 40, height);
        c.fillStyle = '#efc032';
        c.fillRect(128 + 76 * i, 588 - height, 40, 18);
        c.fillStyle = '#ff9851';
      });
      c.fillRect(111, 608, 542, 31);
      c.lineWidth = 3;
      c.stroke(new Path2D('M0 32L155 236L266 247L344 346L594 241L768 422M344 346L292 134L405 0M344 346L86 505M344 346L361 492L514 439'));
    } else {
      c.textAlign = 'center';
      c.font = 'bold 46px sans-serif';
      c.fillText('THE ENHANCEMENT L-YOY-SER', 384, 151, 578);
      c.textAlign = 'left';
      c.font = '35px sans-serif';
      const lines = [
        'One of Yoyleland’s greatest inventions.',
        'A single setting brings out the very',
        'best in whatever you put inside.',
        '',
        'A blemished apple becomes perfect.',
        'An ordinary drawing becomes a work',
        'of art. Results are permanent.',
        '',
        'Allow the coils to cool between uses.',
        'If the needle disappears from the',
        'gauge, leave the room immediately.',
        '',
        'The museum regrets that the last',
        'demonstration could not be repeated.',
      ];
      lines.forEach((line, i) => c.fillText(line, 100, 221 + 51 * i, 567));
    }
  });
}

export function createYoyleGallery(x, z) {
  const interior = new THREE.Group();
  interior.name = 'Science Museum • Enhancement L-Yoy-Ser';
  interior.position.y = stairs.rise;
  const interiorColliders = [];
  const block = (u, v, halfX, halfZ) => interiorColliders.push({ x: x + u, z: z + v, halfX, halfZ, rotation: 0 });
  let seed = 987;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pieces = [];
  // Bake a gentle cel-shaded key light into the static pieces before batching.
  function solid(geometry, u, y, v, color) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const n = g.attributes.normal;
    const colors = [];
    const rgb = new THREE.Color(color);
    for (let i = 0; i < n.count; i++) {
      const light = .82 + .24 * n.getY(i) + .11 * n.getZ(i) + .09 * n.getX(i);
      colors.push(rgb.r * light, rgb.g * light, rgb.b * light);
    }
    g.deleteAttribute('uv');
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    pieces.push(g.translate(u, y, v));
  }
  const box = (u, y, v, w, h, d, color, roll = 0, pitch = 0) =>
    solid(new THREE.BoxGeometry(w, h, d).rotateZ(roll).rotateX(pitch), u, y, v, color);
  function panel(map, u, y, v, w, h, yaw = 0, pitch = 0, roll = 0) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
    p.position.set(u, y, v);
    p.rotation.set(pitch, yaw, roll, 'YXZ');
    interior.add(p);
    return p;
  }

  const { left, right, foot, head } = stairs;
  const floor = cutOpening(panel(parquet(random), 0, 0, 0, 28.2, 28.2, 0, -pi / 2),
    left, right, -foot, -head);
  const ceiling = new THREE.Mesh(floor.geometry, new THREE.MeshBasicMaterial({ color: 0x422e4a, side: THREE.BackSide }));
  ceiling.rotation.copy(floor.rotation);
  ceiling.position.y = -.15;
  interior.add(ceiling);
  for (const x of [left, right]) box(x, -.08, (foot + head) / 2, .13, .16, foot - head, 0x523958);
  box((left + right) / 2, -.08, foot, right - left, .16, .12, 0x523958);
  const { halfWidth, landingX, landingHalf, sill, top } = galleryWindow;
  const wall = plaster(random);
  cutOpening(panel(wall, 0, 4.4, -14, 28.2, 8.8),
    landingX - landingHalf, landingX + landingHalf, sill - 4.4, top - 4.4);
  panel(wall, 0, 4.4, 14, 28.2, 8.8, pi);
  panel(wall, -8.5, 4.4, 0, 28.2, 8.8, pi / 2);
  cutOpening(panel(wall, 14, 4.4, 0, 28.2, 8.8, -pi / 2),
    -halfWidth, halfWidth, sill - 4.4, top - 4.4);
  box(0, 8.84, 0, 28.3, .1, 28.3, 0x57435f);
  block(-11.25, 0, 2.75, 14);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.8, len = side > 0 ? [4.4, 5.6, 4.8, 3.1, 5.86, 4.9][i] : 3.05 + random() * 2.94;
      const points = Array.from({length: 12}, (_, j) => new THREE.Vector3(
        (side < 0 ? -8.32 : 13.82) + .08 * Math.cos(j + a), 8.8 - len * j / 11,
        (side > 0 ? -12 + i * .65 : [-5.1, -3.2, .42, -3.1, .81, 1.07][i]) + .17 * Math.sin(a + .8 * j)
      ));
      solid(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 38, .05, 6), 0, 0, 0, 0x609692);
    }
  }
  // The exhibit bench sits west of the landing, clear of the stair opening.
  box(-3.6, .67, -13.3, 7.3, .28, 1.18, 0x926457);
  for (const leg of [-6.6, -.6]) box(leg, .28, -13.3, .22, .56, 1, 0x57434e);
  block(-3.6, -13.3, 3.65, .59);
  box(-3.6, 4.3, -13.81, 4.13, 4.1, .2, mint, .117);
  panel(information(true), -3.6, 4.3, -13.69, 4.1, 4.08, 0, 0, .117);
  box(-8.37, 3.21, -1.38, .21, 4.81, 5.19, mint);
  panel(information(false), -8.24, 3.21, -1.38, 5.15, 4.77, pi / 2);
  box(-7.86, .54, -1.21, 1.21, .18, 7.23, 0x966359);
  for (let i = 0; i < 4; i++) {
    const v = -3.83 + i * 1.74;
    box(-7.88, .24, v, 1.16, .48, .2, 0x70493e);
    box(-7.72, .81, v, .39, .11, 1.27, mint, -.72);
    box(-7.67, .86, v, .33, .1, 1.18, ink, -.72);
    for (let j = 0; j < 5; j++) box(-7.61, .92, v - .39 + j * .19, .03, .16, .025, mint, .76, j % 2 ? .7 : -.7);
  }
  block(-7.86, -1.21, .62, 3.62);

  // North-facing stairwell and east-facing gallery lookouts.
  const midY = (sill + top) / 2;
  for (const side of [-1, 1]) {
    box(14.73, midY, side * halfWidth, 1.65, top - sill, .15, 0x473447);
    box(landingX + side * landingHalf, midY, -14.4, .15, top - sill, 1.03, 0x473447);
  }
  for (const y of [sill, top]) {
    box(14.58, y, 0, 1.92, .17, 2 * halfWidth + .28, 0x483545);
    box(14.55, y + .095, 0, 1.95, .046, 2 * halfWidth + .35, 0x9e8580);
    box(landingX, y, -14.35, 2 * landingHalf + .28, .17, 1.3, 0x483545);
    box(landingX, y + .095, -14.35, 2 * landingHalf + .35, .046, 1.35, 0x9e8580);
  }

  // Guard the opening on three sides, leaving the north landing clear.
  function railing(x1, z1, x2, z2) {
    const width = Math.abs(x2 - x1), depth = Math.abs(z2 - z1);
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    for (const h of [.21, 1.17]) box(x, h, z, width + .12, .14, depth + .12, 0x8f5e37);
    box(x, 1.26, z, width + .17, .08, depth + .17, 0xd19d55);
    for (let n = 0; n <= 8; n++) {
      box(x1 + n * width / 8, .6, z1 + n * depth / 8, .095, 1.2, .095, 0x584047);
    }
    block(x, z, width / 2 + .055, depth / 2 + .055);
  }
  for (const u of [left, right]) railing(u, head, u, foot);
  railing(left, foot, right, foot);
  const sign = art(512, 112, c => {
    c.fillStyle = '#e0af5b';
    c.fillRect(0, 0, 512, 112);
    c.fillStyle = '#412d2a';
    c.font = 'bold 58px sans-serif';
    c.fillText('↓  MAIN HALL', 46, 77, 420);
  });
  panel(sign, (left + right) / 2, .74, foot + .1, 4.33, .78);

  buildMachine(interior, solid, box, panel);
  block(4.32, -.14, 2.13, 2.16);
  block(4.32, 2.64, .41, .67);
  interior.add(new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshBasicMaterial({ vertexColors: true })));
  return { interior, interiorColliders };
}

function buildMachine(group, solid, box, panel) {
  const x = 4.32, z = -.14, y = 3.44;
  const shadow = art(128, 128, c => {
    const fill = c.createRadialGradient(64, 64, 30, 64, 64, 64);
    fill.addColorStop(0, '#281827a4');
    fill.addColorStop(1, '#28182700');
    c.fillStyle = fill;
    c.fillRect(0, 0, 128, 128);
  });
  const shade = panel(shadow, x, .008, z, 7.6, 6.8, 0, -pi / 2);
  shade.material.transparent = true;
  shade.material.depthWrite = false;
  const disk = (h, r, top, d, color, sides = 8) =>
    solid(new THREE.CylinderGeometry(top, r, d, sides).rotateY(pi / 8), x, h, z, color);
  disk(.17, 2.57, 2.57, .34, 0xe2deea);
  disk(.407, 2.57, 2.4, .14, 0xfcf9ff);
  disk(.51, .92, .89, .07, ink, 24);
  disk(.92, .9, .61, .8, 0x424652, 14);
  solid(new THREE.SphereGeometry(.74, 14, 12), x, 1.55, z, 0xdedee9);

  // Twenty-four corners produce square faces, bevels and triangular facets.
  const vertices = [];
  for (const a of [-.85, .85]) for (const b of [-.85, .85]) for (const d of [-1.76, 1.76]) {
    vertices.push(new THREE.Vector3(a, b, d), new THREE.Vector3(b, d, a), new THREE.Vector3(d, a, b));
  }
  const shell = new ConvexGeometry(vertices);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(shell), new THREE.LineBasicMaterial({ color: 0xf4ffff }));
  edge.position.set(x, y, z);
  group.add(edge);
  solid(shell, x, y, z, 0xd8f5f1);
  // Maximize contrast around the stacked inset rings and the glass coils.
  for (const [width, height, depth, color] of [
    [1.92, 1.63, 1.69, 0x2e4147], [1.86, 1.58, 1.79, 0xb3d6d3],
    [1.77, 1.49, 1.83, 0xe9fffc], [1.39, 1.12, 1.87, 0x587778], [1.3, 1.04, 1.91, 0xd2edeb],
  ]) box(x, 3.26, depth, width, height, .13, color);
  const barrel = .54;
  function nozzle(g, depth, color) {
    solid(g.rotateX(barrel), x, 3.19 - Math.sin(barrel) * depth, 2.02 + Math.cos(barrel) * depth, color);
  }
  nozzle(new THREE.CylinderGeometry(.388, .4, .19, 24).rotateX(pi / 2), 0, 0x426668);
  nozzle(new THREE.CylinderGeometry(.086, .11, 1.68, 12).rotateX(pi / 2), .83, 0x16232c);
  for (let i = 0; i < 5; i++) nozzle(new THREE.TorusGeometry(.36 - i * .034, .022, 7, 26), .12 + .31 * i, 0x4c7274);
  nozzle(new THREE.SphereGeometry(.36, 24, 16), 1.63, 0x182532);
  nozzle(new THREE.SphereGeometry(.16, 14, 10).translate(.055, .16, .216), 1.63, 0x283b48);

  const plaque = art(512, 208, c => {
    c.fillStyle = '#462522';
    c.fillRect(0, 0, 512, 208);
    c.fillStyle = '#171922';
    c.fillRect(21, 21, 470, 166);
    c.fillStyle = '#efc04b';
    c.textAlign = 'center';
    c.font = 'bold 56px sans-serif';
    c.fillText('ENHANCEMENT', 256, 90, 424);
    c.fillText('L-YOY-SER ™', 256, 158, 402);
  });
  panel(plaque, x - 1.318, 3.25, z + 1.318, 1.13, .49, -pi / 4);

  // Empty specimen cradle. The controls on the reverse are a static exhibit.
  solid(new THREE.SphereGeometry(1, 20, 10, 0, 2*pi, pi/2, pi/2).scale(1.27, .58, 1.1),
    x - 1.04, 4.95, z - .98, 0x303141);
  box(x - 1.14, 5.45, z - 1.64, 1.57, 1.44, .23, 0xb96138, .05, -.1);
  box(x - 1.14, 5.45, z - 1.54, 1.49, 1.36, .23, 0xff934d, .05, -.1);
  const back = z - 1.86;
  box(x, 3.31, back, 2.34, 1.95, .19, 0x82b8b3);
  box(x, 3.31, back - .1, 2.21, 1.82, .08, 0x444755);
  const gauge = art(512, 144, c => {
    c.fillStyle = '#181b22';
    c.fillRect(0, 0, 512, 144);
    c.fillStyle = '#ffad22';
    c.beginPath();
    c.arc(239, 143, 117, pi, 2 * pi);
    c.fill();
    c.strokeStyle = '#869193';
    c.lineWidth = 3;
    c.stroke(new Path2D('M0 42L105 85L133 69L187 107L212 56L290 112L377 55L511 28M290 112L339 132M105 85L47 129'));
  });
  panel(gauge, x, 3.85, back - .15, 1.45, .41, pi);
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) box(x + i * .245, 3.14 + j * .242, back - .16, .22, .211, .13, 0x83fa97);
    box(x + i * .33, 2.59, back - .19, .293, .144, .12, 0x89befc);
    solid(new THREE.CylinderGeometry(.075, .075, .12, 14).rotateX(pi/2), x - .91, 3.57 + .206*i, back - .175, 0xff6668);
  }
  solid(new THREE.CylinderGeometry(.148, .148, .14, 18).rotateX(pi/2), x - .598, 3.49, back - .19, 0xffd763);
  for (const side of [-1, 1]) {
    const u = x + side * .758;
    box(u, 2.99, back - .15, .165, .52, .04, ink);
    box(u, 2.98, back - .28, .057, .077, .34, 0xebf4ff);
    box(u, 2.98, back - .46, .334, .15, .139, 0xe64c4a);
  }
}
