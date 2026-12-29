import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art } from './yoyle-surfaces.js';

// Well Rested, 15:07–15:12. The crooked bulb sign is upside down, while
// the lettering on the old cream sign underneath remains right side up.
function marquee(lit) {
  return art(1272, 480, (c) => {
    c.scale(3, 3);
    c.translate(-78, -100);
    c.fillStyle = '#e2d2ca';
    c.fillRect(108, 117, 384, 140);
    c.save();
    c.beginPath();
    c.rect(108, 117, 384, 140);
    c.clip();
    for (let n = 0; n < 12; n++) {
      c.fillStyle = n % 2 ? '#b69d8a3a' : '#fff9eb48';
      const y = 122 + n * 12;
      c.beginPath();
      c.moveTo(107, y);
      c.bezierCurveTo(208, y - 9, 320, y + 10, 510, y - 2);
      c.bezierCurveTo(320, y + 17, 308, y - 3, 107, y + 5);
      c.fill();
    }
    c.restore();
    c.strokeStyle = '#513136';
    c.lineWidth = 2;
    c.strokeRect(108, 117, 384, 140);
    c.font = 'bold 45px sans-serif';
    c.fillStyle = '#56484a';
    c.fillText('HERE', 362, 173, 115);
    c.fillText('HOTEL', 222, 237, 142);
    c.translate(219, 149);
    c.rotate(-0.09);
    const plank = new Path2D(
      'M-122 -40 Q-119 -52 -54 -48 Q-34 -61 6 -56 L9 -49 Q42 -49 89 -45 Q102 -44 101 -30 L117 -15 L106 -10 L124 -6 L132 9 Q134 17 102 19 L96 25 Q114 41 56 38 L20 34 L-17 38 Q-29 49 -78 44 L-84 37 Q-126 31 -130 20 L-94 15 L-91 9 Q-99 5 -127 -3 Q-139 -16 -125 -20 Z',
    );
    c.lineWidth = 2;
    c.strokeStyle = '#2e1d20';
    c.save();
    c.translate(1, 7);
    c.fillStyle = '#342326';
    c.fill(plank);
    c.stroke(plank);
    c.restore();
    c.fillStyle = '#574640';
    c.fill(plank);
    c.stroke(plank);
    c.save();
    c.clip(plank);
    for (const y of [-37, -22, -4, 12, 21, 37]) {
      c.beginPath();
      c.moveTo(-135, y);
      c.bezierCurveTo(-56, y + 14, 34, y - 11, 131, y + 1);
      c.strokeStyle = '#96766451';
      c.stroke();
    }
    c.restore();

    c.rotate(Math.PI);
    c.translate(-78, -28);
    const letters = new Path2D(
      'M26 0H0V49H26 M0 24H23 M40 0L59 49L78 0 M94 0H116 M105 0V49 M94 49H116 M132 0V49H160',
    );
    c.lineJoin = 'miter';
    for (const [color, width] of [
      ['#390e1a', 15],
      ['#c71933', 11],
    ]) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(letters);
    }
    const bulbs = [
      [0, 0],
      [0, 12],
      [0, 24],
      [0, 36],
      [0, 49],
      [13, 0],
      [26, 0],
      [12, 24],
      [23, 24],
      [13, 49],
      [26, 49],
      [40, 0],
      [45, 13],
      [50, 26],
      [55, 39],
      [59, 49],
      [64, 37],
      [69, 24],
      [74, 12],
      [78, 0],
      [105, 0],
      [105, 12],
      [105, 24],
      [105, 36],
      [105, 49],
      [132, 0],
      [132, 12],
      [132, 24],
      [132, 36],
      [132, 49],
      [146, 49],
      [160, 49],
    ];
    for (const [i, [x, y]] of bulbs.entries()) {
      const on = (i % 2 === 0) === lit;
      c.fillStyle = on ? '#fffdfa' : '#af9562';
      c.shadowBlur = on ? 15 : 0;
      c.shadowColor = '#fff9e0';
      c.beginPath();
      c.arc(x, y, 3.4, 0, 2 * Math.PI);
      c.fill();
    }
  });
}

// Work in facade coordinates and extrude the roof profile back into the lot.
// The leaf windows, rails, trim and vines stand proud of the four walls.
export function createHotel(group, building) {
  const { x, z, w, d } = building;
  const scale = d / 1098;
  const depth = w / scale;
  const hotel = new THREE.Group();
  hotel.name = 'Evil Here Hotel';
  hotel.position.set(x + w / 2, 0, z);
  hotel.rotation.y = Math.PI / 2;
  hotel.scale.setScalar(scale);
  group.add(hotel);
  const pieces = [];
  const color = new THREE.Color();
  const add = (geometry, tint) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    color.setHex(tint);
    for (let i = 0; i < n; i++) color.toArray(colors, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pieces.push(g);
  };
  const box = (cx, cy, cz, width, height, length, tint) =>
    add(new THREE.BoxGeometry(width, height, length).translate(cx, cy, cz), tint);
  const profile = new THREE.Shape();
  profile.moveTo(-549, 0);
  profile.lineTo(-549, 440);
  profile.lineTo(-26, 440);
  profile.lineTo(221, 194);
  profile.lineTo(549, 194);
  profile.lineTo(549, 0);
  const shell = new THREE.ExtrudeGeometry(profile, { depth, bevelEnabled: false }).translate(0, 0, -depth);
  // Darker sides and roof keep the shape legible in the flat city light.
  for (const [i, tint] of [0xc66874, 0x96455e].entries()) {
    const { start, count } = shell.groups[i];
    const part = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(shell.attributes)) {
      part.setAttribute(
        name,
        new THREE.BufferAttribute(
          attr.array.slice(start * attr.itemSize, (start + count) * attr.itemSize),
          attr.itemSize,
        ),
      );
    }
    add(part, tint);
  }
  const rim = 0x672c46;
  for (const [cx, cy, width] of [
    [-283, 441, 568],
    [384, 205, 367],
  ]) {
    box(cx, cy, -depth / 2, width, 36, depth + 18, rim);
    box(cx, cy, -depth / 2, width + 2, 29, depth + 20, 0xc4677a);
    for (let u = cx - width / 2 + 30; u < cx + width / 2; u += 44)
      add(new THREE.SphereGeometry(1, 10, 6).scale(15, 6, 2).translate(u, cy, 10), 0xad536b);
  }
  const slope = Math.SQRT2 * 245;
  add(new THREE.BoxGeometry(slope, 5, depth + 3).rotateZ(-Math.PI / 4).translate(98, 318, -depth / 2), rim);
  box(-282, 468, -6, 561, 4, 4, 0x241a26);
  for (let u = -555; u < 0; u += 37) box(u, 466, -6, 4, 21, 4, 0x1e1623);
  box(-466, 464, -38, 11, 20, 9, 0x181621);
  box(-466, 481, -38, 32, 23, 26, 0x26212e);

  function leaf(cx, cy, cz, width, height, angle, tint) {
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.5);
    shape.bezierCurveTo(0.65, -0.16, 0.65, 0.16, 0, 0.5);
    shape.bezierCurveTo(-0.65, 0.16, -0.65, -0.16, 0, -0.5);
    add(
      new THREE.ExtrudeGeometry(shape, { bevelEnabled: false, depth: 3, curveSegments: 10 })
        .scale(width, height, 1)
        .rotateZ(angle)
        .translate(cx, cy, cz),
      tint,
    );
  }
  for (const [cx, cy, a] of [
    [-563, 442, 0.82],
    [4, 443, -0.82],
    [561, 207, -0.82],
  ]) {
    leaf(cx, cy, 10, 47, 75, a, rim);
    leaf(cx, cy, 14, 39, 65, a, 0xc66874);
    leaf(cx, cy, 18, 10, 39, a, 0xa8526d);
  }
  function windowFrame(cx, cy, pointed = false) {
    for (const [layer, tint] of [0x492f3a, 0x807276, 0x302830, 0x171421].entries()) {
      const n = [0, 7, 15, 20][layer];
      if (pointed) leaf(cx, cy, 1 + layer * 3, 80 - n, 128 - n * 1.55, 0, tint);
      else box(cx, cy, 2 + layer * 3, 111 - n, 89 - n, 4, tint);
    }
    box(cx, cy, 14, 6, pointed ? 97 : 72, 4, 0x746669);
    box(cx, cy, 14, pointed ? 61 : 93, 6, 4, 0x746669);
    if (!pointed) add(new THREE.BoxGeometry(12, 67, 1).rotateZ(-0.35).translate(cx - 24, cy, 13.3), 0x272431);
  }
  for (const cx of [-481, -348, -214, -80, 72]) windowFrame(cx, 211);
  for (const cx of [72, 216, 462]) windowFrame(cx, 87);
  for (const cx of [-481, -80, 344]) windowFrame(cx, 84, true);
  windowFrame(-80, 338, true);
  for (const side of [-1, 1]) {
    const cx = -278 + side * 46;
    box(cx, 75, 2, 94, 150, 6, 0x412831);
    box(cx, 75, 6, 86, 142, 6, 0x77696b);
    box(cx, 75, 10, 77, 131, 4, 0x15131d);
    add(new THREE.BoxGeometry(20, 125, 1).rotateZ(-0.38).translate(cx, 75, 13), 0x24212b);
    box(-278 + side * 19, 71, 18, 11, 30, 9, 0xc3bfc6);
    // Windows continue around the short walls and rear.
    for (const h of side === 1 ? [86] : [86, 216, 347]) {
      for (let at = -70; at > -depth + 56; at -= 127) {
        box(side * 551, h, at, 7, 87, 107, 0x674d56);
        box(side * 555, h, at, 4, 72, 94, 0x191622);
        box(side * 559, h, at, 4, 6, 94, 0x75696d);
        box(side * 559, h, at, 4, 72, 6, 0x75696d);
      }
    }
  }
  for (const cy of [86, 215, 346]) {
    for (let cx = -476; cx < (cy === 86 ? 530 : cy === 215 ? 105 : -52); cx += 136) {
      box(cx, cy, -depth - 4, 109, 85, 9, 0x6e5259);
      box(cx, cy, -depth - 9, 95, 72, 4, 0x201c26);
      box(cx, cy, -depth - 12, 95, 6, 4, 0x79686e);
      box(cx, cy, -depth - 12, 6, 72, 4, 0x79686e);
    }
  }
  function vine(points) {
    const curve = new THREE.CatmullRomCurve3(points.map(([u, v]) => new THREE.Vector3(u, v, 19)));
    add(new THREE.TubeGeometry(curve, 56, 2.3, 5), 0x55412f);
    const count = Math.ceil(curve.getLength() / 25);
    for (let i = 1; i <= count; i++) {
      const p = curve.getPointAt(i / count);
      const side = i % 2 ? 1 : -1;
      leaf(p.x + 6 * side, p.y - 8, 19, 12, 25, 0.72 * side, i % 3 ? 0x787040 : 0x8f834c);
    }
  }
  vine([
    [-345, 288],
    [-358, 258],
    [-344, 223],
    [-355, 190],
    [-398, 177],
    [-376, 112],
  ]);
  vine([
    [-397, 179],
    [-436, 178],
    [-458, 138],
    [-429, 67],
  ]);
  vine([
    [-144, 424],
    [-137, 379],
    [-118, 327],
    [-134, 260],
    [-119, 206],
    [-139, 148],
    [-116, 90],
  ]);
  vine([
    [-18, 422],
    [-26, 372],
    [-11, 340],
    [-21, 309],
    [-6, 266],
    [-10, 217],
  ]);
  vine([
    [550, 182],
    [490, 176],
    [421, 142],
    [409, 91],
    [358, 88],
    [389, 49],
    [351, 25],
    [279, 28],
  ]);
  const detail = new THREE.Mesh(mergeGeometries(pieces), new THREE.MeshBasicMaterial({ vertexColors: true }));
  hotel.add(detail);
  const signs = [marquee(true), marquee(false)];
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(424, 160),
    new THREE.MeshBasicMaterial({ map: signs[0], alphaTest: 0.4 }),
  );
  board.position.set(-355, 354, 25);
  board.onBeforeRender = () => {
    board.material.map = signs[Math.floor(performance.now() / 540) % 2];
  };
  hotel.add(board);
  return { signMap: signs[0], entry: building.entry };
}
