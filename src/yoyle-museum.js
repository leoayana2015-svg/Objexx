import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createYoyleGallery } from './yoyle-gallery.js';
import { cutOpening, galleryWindow, stairHeight, stairs } from './yoyle-museum-layout.js';

const tau = 2 * Math.PI;
const brass = 0xb4842a;
const ink = 0x292130;

export function createYoyleMuseum(group, x = -78, z = 78) {
  function obstacle(u, v, halfX, halfZ) {
    return { x: x + u, z: z + v, halfX, halfZ, rotation: 0 };
  }

  const exterior = new THREE.Group();
  const interior = new THREE.Group();
  exterior.name = 'Science Museum';
  interior.name = 'Science Museum • Gallery';
  exterior.position.set(x, 0, z);
  interior.position.copy(exterior.position);
  group.add(exterior);

  let seed = 773;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  buildFacade(exterior, random);
  const door = buildDoor(exterior);
  const interiorColliders = buildGallery(interior, random, obstacle);
  const gallery = createYoyleGallery(x, z);
  interior.add(gallery.interior);
  function resolve(player, radius, collide) {
    const point = player.root.position;
    player.groundedY = stairHeight(point, interior.position, player.groundedY, radius);
    const upstairs = player.groundedY === stairs.rise;
    const open = !upstairs && door.passable && Math.abs(point.x - x) < 2 - radius;
    point.x = THREE.MathUtils.clamp(point.x, x - 14 + radius, x + 14 - radius);
    point.z = THREE.MathUtils.clamp(point.z, z - 14 + radius, z + (open ? 15.4 : 14) - radius);
    for (const obstacle of upstairs ? gallery.interiorColliders : interiorColliders) {
      if (obstacle.rope && player.jumpY > .78) continue;
      collide(obstacle, radius);
    }
    return open && point.z > z + 14.48;
  }

  return {
    colliders: [obstacle(0, 0, 15.6, 15), obstacle(0, 14.88, 2.7, 0.62)],
    entry: { x, z: z + 17.5 },
    interior,
    resolve, door,
    exit: { x, z: z + 12.5 },
  };
}
// Batch the many small architectural and botanical pieces once per room.
function architecture(group) {
  const solid = [];
  const bright = [];
  function shape(geo, u, h, v, color, luminous = false) {
    const mesh = geo.index ? geo.toNonIndexed() : geo;
    const rgb = new Float32Array(mesh.attributes.position.count * 3);
    const tint = new THREE.Color(color);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    mesh.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    mesh.deleteAttribute('uv');
    mesh.translate(u, h, v);
    (luminous ? bright : solid).push(mesh);
  }
  function box(u, h, v, w, height, depth, color, angle = 0, luminous = false) {
    shape(new THREE.BoxGeometry(w, height, depth).rotateZ(angle), u, h, v, color, luminous);
  }
  function column(u, h, v, radius, height, color, sides = 16, top = radius) {
    shape(new THREE.CylinderGeometry(top, radius, height, sides), u, h, v, color);
  }
  function hoop(u, h, v, radius, width, color, pitch, tilt = 0, luminous = false) {
    const geo = new THREE.TorusGeometry(radius, width, 6, 48).rotateX(pitch).rotateZ(tilt);
    shape(geo, u, h, v, color, luminous);
  }
  function finish() {
    for (const pieces of [solid, bright]) {
      if (!pieces.length) continue;
      const material = pieces === bright
        ? new THREE.MeshBasicMaterial({ vertexColors: true })
        : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
      const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
      group.add(mesh);
    }
  }
  return { shape, box, column, hoop, finish };
}

function artwork(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function panel(group, map, u, h, v, w, height, yaw = 0, pitch = 0, transparent = false) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, height),
    new THREE.MeshBasicMaterial({ map, transparent, depthWrite: !transparent }),
  );
  plane.rotation.set(pitch, yaw, 0, 'YXZ');
  plane.position.set(u, h, v);
  group.add(plane);
  return plane;
}

// The sign and the specimen labels use the same hand-drawn Yoylese letterforms.
// Drawing their strokes here also keeps them legible without a special font.
function symbols(c, letters, x, y, w, h, color = '#4c321f') {
  const glyphs = [
    'M50 0V54Q50 80 26 80Q4 80 4 60Q4 38 22 38Q33 38 33 53',
    'M6 24L27 57L48 24M27 57V83',
    'M0 51H54',
    'M5 0H28V98H5',
    'M2 10H55L28 81Z',
    'M28 0V62Q28 80 10 80Q-4 80-2 63Q-2 42 19 42H52V82',
    'M51 82V24Q51 4 26 4Q3 4 3 22Q3 43 17 43Q31 43 31 25',
    'M5 82V0L51 40L6 54',
    'M5 0Q35 5 42 35Q31 70 5 82M15 48H54',
    'M8 27H50V82H8V0M4 55H52',
    'M3 13L48 77L51 15L3 73Z', // A
    'M8 6H41L10 33L44 40Q8 61 17 78Q29 88 48 76',
    'M30 2V83L4 44H53',
    'M4 6H43L10 82H51',
    'M3 46Q22 76 39 72Q53 70 51 38M29 38V43',
    'M1 45H29Q24 65 45 64Q60 63 51 40Q41 23 29 45',
    'M29 0V46L4 82M29 46L48 82',
    'M50 2H16V84H49',
    'M7 7V82L52 14V82',
    'M2 30V8H52V30M16 53V83M39 53V83',
    'M8 84V5L47 43H2',
    'M4 52H53V6M53 52V80',
    'M1 49H52Q34 54 42 72Q55 86 53 61Q48 22 23 0',
  ];
  c.save();
  c.translate(x, y);
  c.scale(w / (letters.length * 69), h / 89);
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.lineWidth = 6;
  for (const n of letters) {
    if (n !== ' ') c.stroke(new Path2D(glyphs[parseInt(n, 36)]));
    c.translate(69, 0);
  }
  c.restore();
}

function plaque(random, directions = false) {
  return artwork(1024, 288, c => {
    const metal = c.createLinearGradient(0, 0, 958, 303);
    for (const [position, color] of [[0, '#ab7932'], [.16, '#f7d76f'], [.3, '#ce9e3c'],
      [.6, '#f7d379'], [.8, '#d7ae48'], [1, '#b28336']]) metal.addColorStop(position, color);
    c.fillStyle = metal;
    c.fillRect(0, 0, 1024, 288);
    c.lineWidth = 6;
    c.strokeStyle = '#78532a';
    c.strokeRect(3, 3, 1018, 282);
    for (let i = 0; i < 490; i++) {
      c.fillStyle = i % 2 ? '#fffacc29' : '#58431c24';
      c.fillRect(random() * 1024, random() * 288, 2 + random() * 8, 1 + random() * 4);
    }
    c.fillStyle = '#4c321f';
    if (directions) {
      c.fill(new Path2D('M44 128L146 35L248 128H180V255H112V128Z'));
      symbols(c, 'DCAJ2 M0A', 266, 27, 746, 91);
      c.font = '140px Georgia,serif';
      c.fillText('23 - 680,293', 260, 248, 730);
    } else {
      symbols(c, 'KAC5B6 BF 2LM0', 46, 27, 956, 100);
      c.font = '106px Georgia,serif';
      c.textAlign = 'center';
      c.fillText('SCIENCE MUSEUM', 512, 249, 960);
      c.fillStyle = '#fffcd728';
      c.fill(new Path2D('M313 6H449L617 281H479ZM461 6H483L654 281H630Z'));
    }
    for (const x of [20, 1004]) for (const y of [20, 268]) {
      c.fillStyle = '#725126';
      c.beginPath();
      c.arc(x, y, 7, 0, tau);
      c.fill();
    }
  });
}

function crack(c, random, x, y, length, angle = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.lineWidth = 2.1;
  c.beginPath();
  c.moveTo(0, 0);
  let u = 0;
  for (let i = 1; i <= 12; i++) {
    u += (random() - .5) * 25;
    const v = i * length / 12;
    c.lineTo(u, v);
    if (random() < .25) {
      c.lineTo(u + 15, v + 4);
      c.lineTo(u + 22, v + 16);
      c.moveTo(u, v);
    }
  }
  c.strokeStyle = '#3024359e';
  c.stroke();
  c.restore();
}

function wornPatch(c, random, x, y, r, lath) {
  c.save();
  c.beginPath();
  for (let j = 0; j < 44; j++) {
    const a = j * tau / 44;
    const d = r * (.9 + .22 * Math.sin(a * 3) + .14 * Math.sin(a * 5) + .25 * random());
    c.lineTo(x + .69 * d * Math.cos(a), y + d * Math.sin(a));
  }
  c.closePath();
  c.fillStyle = lath ? '#3c2b32' : '#36263f43';
  c.fill();
  if (lath) {
    c.strokeStyle = '#422e42';
    c.lineWidth = 5;
    c.stroke();
    c.clip();
    for (let v = y - r * 2; v < y + 2 * r; v += 19) {
      c.fillStyle = random() > .5 ? '#80614c' : '#735040';
      c.fillRect(x - 2 * r, v, 4 * r, 17);
      c.fillStyle = '#56332d8e';
      c.fillRect(x - 2 * r, v + 9, 4 * r, 1.5);
      c.fillRect(x - 2 * r, v + 3, r * (2 + random()), 1.5);
      c.fillStyle = '#bc8f62';
      c.fillRect(x - 2 * r, v, 4 * r, 1.4);
    }
  }
  c.restore();
}

function ivy(c, random, x, y, length, sway, branch = true) {
  const phase = random() * tau;
  let u = x;
  for (let i = 0; i < length; i += 15) {
    const next = u + 7 * Math.cos(phase + i / 41) + sway + random() * 11 - 5;
    c.strokeStyle = '#22382e';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(u, y + i);
    c.lineTo(next, y + i + 16);
    c.stroke();
    u = next;
    if (branch && i === 105) ivy(c, random, u, y + i, length * .51, sway > 0 ? -6 : 6, false);
    if (random() < .16) continue;
    c.save();
    c.translate(u, y + i + 12);
    c.rotate((i % 30 ? 1 : -1) * (.45 + random() * .96));
    c.scale(.72 + random() * .5, .64 + random() * .57);
    c.fillStyle = ['#205323','#2e682d','#346927','#1e471e'][Math.floor(random() * 4)];
    c.strokeStyle = '#1b3d1b';
    c.lineWidth = 1.5;
    const leaf = new Path2D('M0 0Q-18 11 -1 27Q17 12 0 0');
    c.fill(leaf);
    c.stroke(leaf);
    c.restore();
  }
}

function plaster(random, facade = false) {
  return artwork(1536, 704, c => {
    const paint = c.createLinearGradient(0, 0, 0, 704);
    paint.addColorStop(0, '#513c5c');
    paint.addColorStop(.4, facade ? '#735a80' : '#715879');
    paint.addColorStop(.81, '#6e5677');
    paint.addColorStop(1, '#584561');
    c.fillStyle = paint;
    c.fillRect(0, 0, 1536, 704);
    for (let i = 0; i < 28; i++) {
      wornPatch(c, random, random() * 1536, random() * 704, 10 + random() ** 3 * 59, false);
    }
    wornPatch(c, random, 383, 634, 119, false);
    wornPatch(c, random, 1189, 109, 86, false);
    for (let i = 0; i < 600; i++) {
      c.fillStyle = i % 3 ? '#3e244712' : '#efe0ef0c';
      c.fillRect(random() * 1536, random() * 704, 1 + random() * 10, 1 + random() ** 5 * 58);
    }
    const holes = facade ? [[1480, 127, 54], [880, 557, 71]] : [[662, 150, 146], [33, 613, 107], [1497, 354, 90]];
    for (const [u, v, r] of holes) {
      crack(c, random, u, v, r * 2.1, -.5);
      wornPatch(c, random, u, v, r, true);
    }
    for (let n = 0; n < 13; n++) {
      crack(c, random, 1536 * random(), 704 * random(), 63 + 101 * random(), random() * tau);
    }
    ivy(c, random, 213, -10, 398, 1);
    ivy(c, random, 369, -10, 209, -1);
    ivy(c, random, 1284, -10, 500, -3);
    ivy(c, random, 1352, -10, 246, 1);
    if (!facade) {
      ivy(c, random, 714, 269, 124, 1);
      ivy(c, random, 945, -5, 404, 0);
    }
    c.fillStyle = '#251937';
    c.fillRect(0, 700, 1536, 4);
  });
}

function doorFrame(group, v, facing) {
  const frame = new THREE.Group();
  frame.position.z = v;
  frame.rotation.y = facing;
  group.add(frame);
  const m = architecture(frame);
  function arch(radius, h, rise, depth, tint) {
    const path = new THREE.Shape();
    path.moveTo(-radius, 0);
    path.lineTo(-radius, h);
    path.quadraticCurveTo(0, h + 2 * rise, radius, h);
    path.lineTo(radius, 0);
    path.lineTo(2.04, 0);
    path.lineTo(2.04, 5.19);
    path.lineTo(-2.04, 5.19);
    path.lineTo(-2.04, 0);
    path.closePath();
    m.shape(new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: false }), 0, 0, 0, tint);
  }
  arch(2.66, 5.48, 1.05, .16, 0x453748);
  arch(2.58, 5.41, 1.02, .26, 0xe4dfdf);
  arch(2.36, 5.34, .87, .32, 0x9e96a5);
  arch(2.24, 5.27, .76, .36, 0xf5efee);
  m.finish();
}

// Both sides of the threshold share the same hinged leaves. The inner handle
// opens them for a look outside. Crossing the sill switches back to orbit view.
function buildDoor(group) {
  const jamb = architecture(group);
  jamb.box(0, .035, 14.4, 4.1, .07, 1.6, 0xc1b7b8);
  jamb.box(0, 5.24, 14.4, 4.1, .12, 1.6, 0x9f959e);
  const hinges = [-1, 1].map(side => {
    jamb.box(side * 2.12, 2.6, 14.4, .16, 5.2, 1.6, 0x9f959e);
    const leaf = new THREE.Group();
    leaf.position.set(side * 2.03, 0, 14.43);
    group.add(leaf);
    const m = architecture(leaf);
    m.box(-side * 1.015, 2.6, 0, 2.03, 5.2, .125, ink);
    m.box(-side * 1.015, 2.6, 0, 1.96, 5.12, .136, 0x818084, 0, true);
    for (const face of [-1, 1]) {
      m.box(-side * 1.77, 2.05, face * .095, .19, .54, .055, 0x4c434b);
      m.shape(new THREE.SphereGeometry(.109, 12, 8), -side * 1.77, 2.1, face * .18, brass);
    }
    m.finish();
    return leaf;
  });
  jamb.finish();
  let openness = 0, hold = 0;
  return {
    get passable() { return hold > 0 && openness > .94; },
    get opened() { return hold > 0; },
    open(entering = false) {
      hold = entering ? .62 : Infinity;
      if (entering) openness = 1;
    },
    update(dt, distance) {
      if (distance > 4) hold = 0;
      hold = Math.max(0, hold - dt);
      if (!hold && !openness) return;
      openness = THREE.MathUtils.clamp(openness + (hold ? 1 : -1) * dt * 2, 0, 1);
      const angle = 1.54 * THREE.MathUtils.smoothstep(openness, 0, 1);
      hinges[0].rotation.y = -angle;
      hinges[1].rotation.y = angle;
    },
  };
}

function buildFacade(group, random) {
  const m = architecture(group);
  const width = 31;
  const front = 14.85;
  const height = stairs.rise + 9.06;
  const outside = plaster(random, true);
  const side = plaster(random);
  const { halfWidth, landingX, landingHalf, sill, top } = galleryWindow;
  const offset = stairs.rise - height / 2;
  panel(group, side, -width / 2, height / 2, 0, front * 2, height, -Math.PI / 2);
  cutOpening(panel(group, side, width / 2, height / 2, 0, front * 2, height, Math.PI / 2),
    -halfWidth, halfWidth, offset + sill, offset + top);
  cutOpening(panel(group, side, 0, height / 2, -front, width, height, Math.PI),
    -landingX - landingHalf, -landingX + landingHalf, offset + sill, offset + top);

  // The panes catch the sky on the street side only. From inside, sightlines
  // pass through matching holes in the plaster and the external walls.
  const midY = stairs.rise + (sill + top) / 2;
  function glass(x, z, yaw, half) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, top - sill),
      new THREE.MeshBasicMaterial({ color: 0x7797a4 }));
    pane.position.set(x, midY, z);
    pane.rotation.y = yaw;
    group.add(pane);
  }
  glass(width / 2, 0, Math.PI / 2, halfWidth);
  glass(landingX, -front, Math.PI, landingHalf);
  for (const v of [-halfWidth, -halfWidth / 2, 0, halfWidth / 2, halfWidth])
    m.box(15.52, midY, v, .14, top - sill, .14, ink);
  for (const u of [-landingHalf, -landingHalf / 3, landingHalf / 3, landingHalf])
    m.box(landingX + u, midY, -front, .14, top - sill, .14, ink);
  for (const h of [sill, top]) {
    m.box(15.52, stairs.rise + h, 0, .24, .17, halfWidth * 2 + .32, ink);
    m.box(landingX, stairs.rise + h, -front, landingHalf * 2 + .32, .17, .24, ink);
  }
  cutOpening(panel(group, outside, 0, height / 2, front, width, height), -2.04, 2.04, -height / 2, 5.19 - height / 2);
  m.box(0, height - .05, 0, width + .14, .21, 2 * front + .1, 0x463550);
  m.box(0, height + .074, 0, width - .32, .06, 2 * front - .37, 0x5d4a67);
  doorFrame(group, front, 0);
  const angle = -.052;
  m.box(0, 8.81, 15.04, 12.74, 3.62, .33, 0x704525, angle);
  panel(group, plaque(random), 0, 8.81, 15.22, 12.6, 3.52).rotation.z = angle;
  const path = artwork(1536, 320, c => {
    c.fillStyle = '#bcb8bc';
    c.fillRect(0, 0, 1536, 320);
    for (let i = 0; i <= 8; i++) {
      const x = i * 192;
      c.fillStyle = '#52495a';
      c.fillRect(x, 0, 4, 320);
      c.fillStyle = '#ddd7d4';
      c.fillRect(x + 5, 0, 3, 320);
      crack(c, random, x, 10, 110 + 209 * random(), random() - .5);
      if (i % 3 === 0) ivy(c, random, x, 48, 108, 2, false);
    }
    c.fillStyle = '#504854';
    c.fillRect(0, 289, 1536, 4);
    wornPatch(c, random, 1105, 125, 89, false);
  });
  panel(group, path, 0, .048, front + 2.92, width, 5.88, 0, -Math.PI / 2);
  m.finish();
}

function stoneFloor(random) {
  return artwork(1024, 1024, c => {
    const palette = ['#715644', '#735c4a', '#846855', '#8c7058', '#654d3c', '#765747'];
    for (let x = 0; x < 1024; x += 128) for (let y = 0; y < 1024; y += 128) {
      c.save();
      c.translate(x + 64, y + 64);
      for (let k = 0; k < 4; k++) {
        c.fillStyle = palette[Math.floor(random() * palette.length)];
        c.fill(new Path2D('M-65 -65H65L0 2Z'));
        c.rotate(tau / 4);
      }
      c.restore();
    }
    for (let n = 0; n < 34; n++) {
      wornPatch(c, random, random() * 1024, random() * 1024, 8 + random() * 24, false);
    }
    const spill = c.createLinearGradient(0, 634, 0, 1024);
    spill.addColorStop(0, '#ffe8bf00');
    spill.addColorStop(1, '#fff3c29f');
    c.fillStyle = spill;
    c.fill(new Path2D('M427 1024L32 601H216L600 1024Z'));
    const shade = c.createRadialGradient(512, 536, 50, 512, 536, 600);
    shade.addColorStop(0, '#32252503');
    shade.addColorStop(1, '#28132882');
    c.fillStyle = shade;
    c.fillRect(0, 0, 1024, 1024);
  });
}

function plant(m, x, z, scale = 1, flower = false) {
  for (let i = -2; i <= 2; i++) {
    const leaf = new THREE.OctahedronGeometry(1).scale(.13, .37 - .06 * Math.abs(i), .16);
    leaf.rotateZ(i * -.62).scale(scale, scale, scale);
    m.shape(leaf, x + i * scale * .143, (.45 - .11 * Math.abs(i)) * scale, z, i % 2 ? 0x397b20 : 0x29552c);
  }
  if (!flower) return;
  m.column(x, scale * .55, z, .033, 1.1 * scale, 0x518726, 5);
  m.shape(new THREE.IcosahedronGeometry(.145 * scale), x, scale * 1.13, z, 0xecc514);
}

function buildGallery(room, random, obstacle) {
  const m = architecture(room);
  const colliders = [];
  const wall = plaster(random);
  const floor = stoneFloor(random);
  panel(room, floor, 0, .012, 0, 28.2, 28.2, 0, -Math.PI / 2);
  const shadow = artwork(128, 128, c => {
    const gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, '#150d20c5');
    gradient.addColorStop(.65, '#1f101a7f');
    gradient.addColorStop(1, '#11091f00');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 128, 128);
  });
  function shade(u, v, w, d) {
    panel(room, shadow, u, .018, v, w, d, 0, -Math.PI / 2, true);
  }
  const wallHeight = stairs.rise;
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const plane = panel(room, wall, -14 * Math.sin(a), wallHeight / 2, -14 * Math.cos(a), 28.2, wallHeight, a);
    if (i === 2) cutOpening(plane, -2.04, 2.04, -wallHeight / 2, 5.19 - wallHeight / 2);
  }
  doorFrame(room, 13.99, Math.PI);

  // Walls on either side of the recessed main stair.
  const { left, right, head, foot, rise, steps } = stairs;
  const stairsCenter = (left + right) / 2;
  const run = (foot - head) / steps;
  const rear = -8.18;
  for (const [l, r] of [[-14, left], [right, 14]]) {
    const x = (l + r) / 2;
    const w = r - l;
    m.box(x, wallHeight / 2 - .01, rear - 3, w, wallHeight - .02, 5.97, 0x523958);
    panel(room, plaster(random), x, wallHeight / 2, rear, w, wallHeight);
    colliders.push(obstacle(x, rear - 3, w / 2, 3));
  }
  for (const x of [left, right]) {
    // Continue the lower stair sides to the foot, leaving the vases clear.
    m.box(x, .86, (rear + foot) / 2, .13, 1.72, foot - rear, 0x523958);
    colliders.push(obstacle(x, (rear + foot) / 2, .065, (foot - rear) / 2));
  }
  for (let i = 0; i < steps; i++) {
    const h = (i + 1) * rise / steps;
    const z = foot - (i + .5) * run;
    const gray = i % 3 ? 0x8b8586 : 0x807b7c;
    m.box(stairsCenter, h / 2, z, right - left, h, run, gray);
    m.box(stairsCenter, h - .035, z, right - left, .07, run + .04, 0xaaa4a0, 0, true);
    m.box(stairsCenter, h - .087, z + run / 2, right - left, .079, .034, 0x564f54);
    if (i % 3 === 0) {
      m.shape(new THREE.IcosahedronGeometry(.2).scale(1.24, .55, .1), 2.47 + 4.67 * random(), h - .23, z + run / 2 + .015, 0x70686c);
    }
  }
  m.box(stairsCenter, rise / 2, head - .9, right - left, rise - .01, 1.8, 0x523958);
  panel(room, plaque(random, true), 10.05, 4.72, -8.07, 3.23, .94);
  plant(m, 2.72, foot + .28, .77);
  plant(m, 7.52, foot + .28, 1.03, true);
  plant(m, 1.43, -5.02, .74, true);

  buildCabinet(room, m, random);
  colliders.push(obstacle(-6.7, -7.01, 7.6, 1.15));
  shade(-6.3, -6.16, 18, 4.9);
  const urns = [8.07, 9.39, 12.03, 13.35];
  buildVases(room, m, urns, -4.84);
  for (const u of urns) {
    colliders.push(obstacle(u, -4.84, .52, .52));
    shade(u, -4.84, 1.97, 1.54);
  }

  const u = .76;
  const v = 2.56;
  shade(u + .32, v + .15, 8.95, 8.44);
  m.column(u, .46, v, 2.84, .92, 0x363035, 44);
  m.column(u, .92, v, 2.86, .075, 0x484044, 44);
  m.column(u, 1.35, v, 1.97, .8, 0x3c393b, 44);
  m.column(u, 1.78, v, 1.99, .084, 0x574f52, 44);
  m.column(u, 1.86, v, .84, .12, 0x242025, 28);
  plant(m, u - 2.3, v + 1.99, .68);
  colliders.push(obstacle(u, v, 2.47, 2.47));
  buildExhibit(room, m, u, v);

  // Velvet queue ropes. The broken post now lies across the west aisle.
  const posts = [
    [-12.2, 1.76], [-9.92, 4.58], [-7.33, 5.07], [-2.71, 4.63],
    [u - 2.46, v + 3.27], [u + 2.48, v + 3.27], [u + 3.62, v],
    [u + 2.38, v - 3.02], [u - 2.45, v - 3.02], [-2.71, 4.63],
  ];
  const tops = [];
  for (const [index, [x, z]] of posts.entries()) {
    if (index === posts.length - 1) {
      tops.push(tops[3]);
      break;
    }
    if (index === 2) {
      const a = -.54;
      m.shape(new THREE.CylinderGeometry(.064, .076, 1.65, 8).rotateZ(Math.PI / 2).rotateY(a), x, .22, z, brass);
      m.shape(new THREE.CylinderGeometry(.29, .19, .14, 16).rotateZ(Math.PI / 2).rotateY(a), x + .72, .29, z + .43, brass);
      m.shape(new THREE.IcosahedronGeometry(.16, 1), x - .72, .17, z - .43, brass);
      tops.push(new THREE.Vector3(x - .72, .17, z - .43));
      shade(x, z, 2.34, 1.4);
    } else {
      m.column(x, .108, z, .312, .216, brass, 14, .127);
      m.column(x, .86, z, .075, 1.49, brass, 10, .055);
      m.column(x, 1.49, z, .106, .08, 0x81592c);
      m.shape(new THREE.IcosahedronGeometry(.145, 1), x, 1.64, z, 0xeca933);
      tops.push(new THREE.Vector3(x, 1.5, z));
      shade(x, z, 1.18, .8);
    }
  }
  for (let i = 1; i < tops.length; i++) {
    const a = tops[i - 1];
    const b = tops[i];
    const center = a.clone().lerp(b, .5);
    center.y = Math.max(.14, center.y - a.distanceTo(b) * .16);
    const curve = new THREE.QuadraticBezierCurve3(a, center, b);
    m.shape(new THREE.TubeGeometry(curve, 18, .063, 6), 0, 0, 0, 0x9e0f16);
    const dx = b.x - a.x, dz = b.z - a.z;
    colliders.push({
      ...obstacle(center.x, center.z, Math.hypot(dx, dz) / 2, .07),
      rotation: Math.atan2(-dz, dx), rope: true,
    });
  }
  m.finish();
  return colliders;
}

function buildExhibit(group, m, x, z) {
  const gem = new THREE.IcosahedronGeometry(1.28, 1).rotateX(.13).rotateY(.17);
  const pos = gem.attributes.position;
  const colors = [];
  const center = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    center.set(0, 0, 0);
    for (let n = 0; n < 3; n++) center.add(new THREE.Vector3().fromBufferAttribute(pos, i + n));
    center.normalize();
    let tint = 0x03aee4;
    if (center.y > .56) tint = 0xe32925;
    else if (center.y < -.64) tint = 0xc6c51f;
    else if (center.x < -.53) tint = 0x39c333;
    else if (center.x > .54) tint = 0xf469a6;
    else if (center.z < 0) tint = 0x9068f7;
    const color = new THREE.Color(tint).multiplyScalar(.93 + .13 * Math.sin(i * 14));
    for (let n = 0; n < 3; n++) colors.push(color.r, color.g, color.b);
  }
  gem.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const crystal = new THREE.Mesh(gem, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  crystal.position.set(x, 3.17, z);
  const edge = new THREE.Mesh(gem, new THREE.MeshBasicMaterial({ color: 0x29222c, side: THREE.BackSide }));
  edge.scale.setScalar(1.018);
  crystal.add(edge);
  group.add(crystal);
  m.column(x, 4.77, z, .19, 1.17, 0xdde2e5, 14, .014);
}

function buildVases(room, m, positions, z) {
  const profile = [[0, .02], [.62, .02], [.82, .21], [.91, .88], [.81, 1.38], [.46, 1.88],
    [.37, 2.11], [.38, 2.66], [.57, 3.01], [.78, 3.28], [.78, 3.38], [.69, 3.38], [.61, 3.18]];
  const clay = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28);
  clay.scale(.625, .72, .625);
  const texture = artwork(512, 384, c => {
    c.fillStyle = '#25457b';
    c.fillRect(0, 0, 512, 384);
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 4; j++) {
        c.save();
        c.translate(i * 32 + 16, 220 + j * 37);
        c.fillStyle = '#297645';
        c.fill(new Path2D('M-16 -3Q8 -2 3 -11Q1 -14 -3 -10Q0 -23 10 -16Q17 -11 11 -3H16V3Q-7 1 -4 11Q0 16 3 10Q0 23 -10 16Q-17 11 -11 3H-16Z'));
        c.restore();
      }
    }
    c.fillStyle = '#c59442';
    c.fillRect(0, 99, 512, 19);
    for (let i = 0; i < 16; i++) {
      c.fillRect(9 + 32 * i, 125, 14, 25);
      c.save();
      c.translate(16 + 32 * i, 108);
      c.rotate(Math.PI / 4);
      c.fillStyle = '#b6543d';
      c.fillRect(-4.5, -4.5, 9, 9);
      c.restore();
    }
  });
  const vases = positions.map(x => {
    m.column(x, 2.29, z, .39, .018, 0x19192d, 28);
    m.hoop(x, 2.43, z, .478, .026, 0x171c3a, Math.PI / 2);
    return clay.clone().translate(x, 0, z);
  });
  room.add(new THREE.Mesh(mergeGeometries(vases), new THREE.MeshLambertMaterial({ map: texture, side: THREE.DoubleSide })));
}

function buildCabinet(room, m, random) {
  const z = -7.07;
  const top = 1;
  m.box(-6.65, top - .12, z, 15.02, .24, 2.18, 0x89534c);
  m.box(-6.65, top - .26, z, 15.02, .055, 2.15, 0x492c32);
  const u = i => -6.65 + (i - 2.5) * 2.46;
  const labels = ['ABCD2D', 'KCA4LC6', '6EF GAC6', 'H3H1E0', '6B3I6', '61HK'];
  const signs = artwork(1536, 64, c => {
    labels.forEach((letters, i) => {
      c.fillStyle = '#373037';
      c.fillRect(i * 256 + 26, 0, 204, 64);
      c.fillStyle = '#bbb8b7';
      c.fillRect(i * 256 + 31, 5, 194, 54);
      symbols(c, letters, i * 256 + 41, 14, 176, 36, '#622f74');
    });
  });
  panel(room, signs, -6.65, top - .09, -5.835, 14.76, .55, 0, -.44, true);
  for (let i = 0; i < labels.length; i++) {
    m.box(u(i), top - .18, -5.966, 1.95, .04, .25, 0x514951);
    m.shape(new THREE.BoxGeometry(1.94, .55, .035).rotateX(-.44), u(i), top - .09, -5.875, 0x585255);
  }

  // Racing helmet, pale racing stripe, slanted visor.
  const helmet = new THREE.SphereGeometry(.74, 24, 14, 0, tau, 0, Math.PI * .66).scale(1.06, .92, 1);
  m.shape(helmet, u(0), top + .33, z, 0x0b16a8);
  m.shape(new THREE.SphereGeometry(.751, 6, 16, 1.13, .21, 0, Math.PI * .66)
    .scale(1.06, .92, 1).rotateZ(-.37), u(0), top + .33, z, 0xcdd3da);
  m.shape(new THREE.SphereGeometry(.775, 14, 6, .63, 1.72, .87, .57)
    .scale(1.06, .92, 1).rotateZ(-.37), u(0), top + .33, z, 0x080912);

  // A pitted, almost square specimen with uneven edges.
  const stone = new THREE.Shape();
  for (let i = 0; i < 36; i++) {
    const a = i * tau / 36;
    const r = (.51 + random() * .09) / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    const x = r * Math.sin(a), y = r * Math.cos(a);
    if (i === 0) stone.moveTo(x, y);
    else stone.lineTo(x, y);
  }
  stone.closePath();
  m.shape(new THREE.ExtrudeGeometry(stone, { depth: .46, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }),
    u(1), top + .625, z - .26, 0xa78051);
  for (let i = 0; i < 17; i++) {
    const chip = new THREE.IcosahedronGeometry(.035 + .047 * random()).scale(1, 1.55, .36).rotateZ(random() * Math.PI);
    m.shape(chip, u(1) + random() - .5, top + .125 + random(), z + .25, 0x492510);
  }

  function strand(points, radius, color) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    m.shape(new THREE.TubeGeometry(curve, 12, radius, 5), 0, 0, 0, color);
  }
  // Pink instrument with its wired control unit.
  const x = u(2);
  const axis = new THREE.CylinderGeometry(.375, .39, .67, 18).rotateZ(-Math.PI / 2);
  m.shape(axis, x + .55, top + .42, z, 0xd582d2);
  m.shape(new THREE.CylinderGeometry(.5, .34, .51, 6).rotateZ(-Math.PI / 2), x + .05, top + .44, z, 0xc770cb);
  m.hoop(x + .31, top + .43, z, .4, .02, 0x693464, Math.PI / 2, Math.PI / 2);
  m.box(x - .69, top + .61, z, .52, .42, .61, 0x4c4b51);
  m.box(x - .68, top + .58, z + .313, .39, .04, .03, 0xaaa7a3);
  m.box(x - .69, top + .24, z, .058, .4, .089, ink);
  m.box(x - .41, top + .063, z, .63, .09, .089, ink);
  [0xb2262e, 0x227533, 0x182c9e].forEach((color, i) => {
    m.box(x - .84 + i * .15, top + .71, z + .307, .07, .07, .026, color);
  });
  for (const side of [-1, 1]) {
    strand([[x - .61, top + .76, z + .22 * side], [x + .23, top + .84, z + .39 * side],
      [x + .47, top + .6, z + .31 * side]], .013, ink);
  }

  // Branching cell with a segmented purple axon.
  const cell = u(3) - .61;
  const cy = top + .44;
  m.shape(new THREE.IcosahedronGeometry(.225, 1), cell, cy, z, 0xc18e32);
  m.shape(new THREE.IcosahedronGeometry(.105, 1), cell, cy, z + .182, 0xae4316);
  for (let i = 1; i <= 8; i++) {
    const a = i * tau / 9;
    const dx = Math.cos(a), dy = Math.sin(a);
    const length = dy > 0 ? .66 : .38;
    const end = [cell + dx * .4, cy + dy * length, z - .12];
    strand([[cell, cy, z], [cell + dx * .26, cy + dy * length * .52, z], end], .037, 0xbb8c3a);
    m.box(end[0], end[1], end[2], .23, .038, .047, 0xbb8c3a, a - .74);
  }
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) / 2;
    m.shape(new THREE.IcosahedronGeometry(.086, 1).scale(1.83, .76, .77).rotateZ(t * .36),
      cell + .89 + .29 * (i - 2), cy - .06 + .11 * t * t, z, i % 2 ? 0x8335a6 : 0x632a89);
  }
  for (const a of [-.86, .07, .92]) m.box(cell + 1.74, cy + .07, z, .44, .044, .052, 0xbb8c3a, a);

  // The fifth label is still there. The writing continues from wall to shelf.
  const warning = line => artwork(256, 144, c => {
    c.strokeStyle = '#760912';
    c.lineWidth = 9;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.stroke(new Path2D(line));
    c.fillStyle = c.strokeStyle;
    for (let i = 0; i < 19; i++) {
      c.fillRect(17 + random() * 218, 35 + random() * 109, 1 + random() * 4, 1 + random() * 6);
    }
  });
  const stop = warning('M53 34Q29 11 18 37L26 60L52 59L51 97L19 95M51 106V119M70 30L112 27M89 29L84 93M136 27Q111 103 149 96Q174 90 136 27M149 106V130M183 98L193 27Q256 69 191 65');
  const her = warning('M17 118L55 22M19 60L85 54M60 114L103 29M144 38L122 27L101 117L150 105M109 67H138M158 106L182 20Q238 26 177 63L229 99');
  panel(room, stop, u(4), top + .54, -8.134, 1.8, 1.07, 0, 0, true);
  panel(room, her, u(4), top + .006, -7.29, 1.94, 1.48, 0, -Math.PI / 2, true);

  // Reinforced hazard cube with the same skull seal on all six sides.
  const seal = artwork(256, 256, c => {
    c.fillStyle = '#817d7e';
    c.fillRect(0, 0, 256, 256);
    c.translate(128, 128);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#b9b6b4';
      c.fill(new Path2D('M-124 -124H-20V-81L-78 -22H-124Z'));
      c.fillStyle = '#cdcaca';
      c.fillRect(-12, -124, 24, 43);
      c.rotate(Math.PI / 2);
    }
    c.fillStyle = '#141219';
    c.beginPath();
    c.arc(0, 0, 69, 0, tau);
    c.fill();
    c.fillStyle = '#f5f2eb';
    c.fill(new Path2D('M-12 5V-3C-65 -54 66 -54 12 -3V5ZM-29 10L0 21L29 10L31 17L9 25L31 35L28 41L0 29L-28 41L-31 35L-9 25L-31 17Z'));
    c.fillStyle = '#141219';
    for (const dx of [-10, 10]) {
      c.beginPath();
      c.arc(dx, -17, 7, 0, tau);
      c.fill();
    }
  });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), new THREE.MeshLambertMaterial({ map: seal }));
  cube.position.set(u(5), top + .525, z);
  cube.rotation.y = -.27;
  room.add(cube);
}
