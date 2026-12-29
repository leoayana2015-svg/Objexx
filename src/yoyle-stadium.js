import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The 200 × 150 m bowl, 100 × 50 m pitch and 5 m seating rows share one scale.
const scale = 0.42;
const halfWidth = 100 * scale;
const halfDepth = 75 * scale;
const row = 5 * scale;
const pitchX = 50 * scale;
const pitchZ = 25 * scale;
const opening = 6.4;
const height = 8 * row;

const fieldY = 0.145;

export function createYoyleStadium(group, site) {
  const stadium = new THREE.Group();
  stadium.name = 'Yoyleball Stadium';
  stadium.position.set(site.x, 0, site.z);
  group.add(stadium);

  const colliders = [];
  const positions = [];
  const colors = [];
  function barrier(x, z, halfX, halfZ) {
    colliders.push({ x: site.x + x, z: site.z + z, halfX, halfZ, rotation: 0 });
  }
  function quad(a, b, c, d, tint) {
    positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    const color = new THREE.Color(tint);
    for (let i = 0; i < 6; i++) colors.push(color.r, color.g, color.b);
  }
  function tile(x, y, z, w, d, tint) {
    const l = x - w / 2;
    const r = x + w / 2;
    const back = z - d / 2;
    const front = z + d / 2;
    quad([l, y, back], [l, y, front], [r, y, front], [r, y, back], tint);
  }

  // The four rounded corners share fixed centers. Only the radius grows with each tier.
  const cornerX = pitchX - 1.25;
  const cornerZ = pitchZ - 1.25;
  const outer = halfWidth - cornerX;
  const inner = outer - 8 * row;
  function wall(radius1, y1, radius2, y2, tint, bridge = false) {
    for (const sx of [-1, 1]) {
      const edge = (r, y, angle) => [
        sx * (cornerX + Math.cos(angle) * r), y, cornerZ + Math.sin(angle) * r,
      ];
      quad([sx * (cornerX + radius1), y1, -cornerZ], edge(radius1, y1, 0),
        edge(radius2, y2, 0), [sx * (cornerX + radius2), y2, -cornerZ], tint);
      for (const sz of [-1, 1]) {
        const end = (r, y, x) => [sx * x, y, sz * (cornerZ + r)];
        const start = bridge ? 0 : opening;
        quad(end(radius1, y1, start), end(radius1, y1, cornerX), end(radius2, y2, cornerX), end(radius2, y2, start), tint);
        for (let i = 0; i < 12; i++) {
          const point = (r, y, step) => {
            const xyz = edge(r, y, step * Math.PI / 24);
            xyz[2] *= sz;
            return xyz;
          };
          quad(point(radius1, y1, i), point(radius1, y1, i + 1),
            point(radius2, y2, i + 1), point(radius2, y2, i), tint);
        }
      }
    }
  }

  for (let i = 0; i < 8; i++) {
    const r = inner + i * row;
    const h = (i + 1) * row;
    const bridge = i >= 6;
    wall(r, h - row, r, h - 0.27, i % 2 ? 0xb76939 : 0xb66431, bridge);
    wall(r, h - 0.27, r, h, 0xe89d58, bridge);
    wall(r, h, r + row, h, i % 2 ? 0xd59657 : 0xd79956, bridge);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const side = (z, y) => [sx * opening, y, sz * (cornerZ + z)];
        const lintel = bridge ? 6 * row : 0;
        quad(side(r, lintel), side(r + row, lintel), side(r + row, h), side(r, h), 0x9a552a);
      }
    }
  }
  wall(outer - 1.42, 0.86, outer - 0.08, height - 1.42, 0xaa602f);
  wall(outer - 1.5, 0, outer - 1.42, 0.86, 0x7f482f);
  wall(outer, height - 0.72, outer, height, 0xe5a664, true);
  wall(outer - 0.08, height - 1.42, outer, height - 0.72, 0x844119, true);

  // Covered north and south approaches. The inner six rows stop at each gate.
  for (const s of [-1, 1]) {
    const z = s * halfDepth;
    const underside = 6 * row;
    tile(0, underside, z - s * row, opening * 2, row * 2, 0x7d4027);
    quad([-opening, underside, z], [opening, underside, z],
      [opening, height - 1.42, z], [-opening, height - 1.42, z], 0x8e4229);
    tile(0, 0.119, 23 * s, opening * 2, 20.9, 0xb88365);
    for (const x of [-5.7, 5.7]) tile(x, 0.128, 23 * s, 0.19, 20.9, 0xffd484);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 2.46), new THREE.MeshBasicMaterial({ map: stadiumSign() }));
    sign.position.set(0, 14.08, s * (halfDepth + 0.055));
    sign.rotation.y = s > 0 ? 0 : Math.PI;
    stadium.add(sign);
    for (const sx of [-1, 1]) {
      // A few narrow bands follow the curve without a large invisible bounding box.
      barrier(sx * (cornerX + opening) / 2, s * (halfDepth - 4 * row), (cornerX - opening) / 2, 4 * row);
      for (let i = 0; i < 11; i++) {
        const start = i * outer / 11;
        const end = (i + 1) * outer / 11;
        const outerZ = Math.sqrt(outer * outer - start * start);
        const innerZ = Math.sqrt(Math.max(0, inner * inner - end * end));
        barrier(sx * (cornerX + (start + end) / 2), s * (cornerZ + (innerZ + outerZ) / 2),
          (end - start) / 2, (outerZ - innerZ) / 2);
      }
    }
    barrier(s * (halfWidth - 4 * row), 0, 4 * row, cornerZ);
  }

  // Weathered green field with painted boundaries, yard stripes and center hash marks.
  tile(0, 0.115, 0, 50.6, 29.58, 0x905b38);
  for (let stripe = 0; stripe < 10; stripe++) {
    const width = pitchX / 5;
    tile(-pitchX + (stripe + 0.5) * width, fieldY, 0, width, pitchZ * 2, stripe % 2 ? 0x247332 : 0x20702b);
  }
  const chalk = 0xfff7df;
  for (let i = -5; i <= 5; i++) {
    tile(i * pitchX / 5, 0.169, 0, i === 0 ? 0.25 : 0.15, 2 * pitchZ, chalk);
  }
  for (const s of [-1, 1]) {
    tile(0, 0.169, s * pitchZ, pitchX * 2 + 0.16, 0.17, chalk);
    for (let i = -50; i < 50; i++) {
      if (i % 10 !== 0) tile(i * scale, 0.17, s * 3.3, 0.059, 0.37, chalk);
    }
  }
  const bowl = new THREE.BufferGeometry();
  bowl.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bowl.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  bowl.computeVertexNormals();
  const surface = new THREE.Mesh(bowl, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  surface.receiveShadow = true;
  stadium.add(surface);
  return { colliders, update: createBall(stadium) };
}

function stadiumSign() {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 150;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#69321d';
  ctx.fillRect(0, 0, 768, 150);
  ctx.strokeStyle = '#ffce72';
  ctx.lineWidth = 5;
  ctx.strokeRect(7, 7, 754, 136);
  ctx.fillStyle = '#fff0b1';
  ctx.font = 'bold 90px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOYLEBALL', 384, 108);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// This prop is client-local, just like the Supervan. Ground friction eventually brings it to rest.
function createBall(stadium) {
  const ball = new THREE.Group();
  ball.name = 'Yoyleball';
  stadium.add(ball);
  const radius = 1.04;
  const floor = fieldY + radius;
  ball.position.y = floor;
  const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1),
    new THREE.MeshLambertMaterial({ color: 0xa141aa, flatShading: true }));
  ball.add(sphere);
  const spikes = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 24; i++) {
    const y = 1 - (i + 0.5) / 12;
    const r = Math.sqrt(1 - y * y);
    const direction = new THREE.Vector3(Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r);
    const spike = new THREE.ConeGeometry(0.197, 0.49, 6).translate(0, 0.946, 0);
    spike.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, direction));
    spikes.push(spike);
  }
  ball.add(new THREE.Mesh(mergeGeometries(spikes), new THREE.MeshLambertMaterial({ color: 0xead6ee })));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.14, 16),
    new THREE.MeshBasicMaterial({ color: 0x111122, transparent: true, opacity: 0.41, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  stadium.add(shadow);
  const v = new THREE.Vector3();
  const axis = new THREE.Vector3();
  let cooldown = 0;
  return function update(dt, playerPosition) {
    const p = ball.position;
    cooldown -= dt;
    const dx = p.x + stadium.position.x - playerPosition.x;
    const dz = p.z + stadium.position.z - playerPosition.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 1.92 && Math.abs(playerPosition.y + 1.15 - p.y) < 1.8 && cooldown <= 0) {
      const angle = Math.atan2(dx, dz);
      v.set(19 * Math.sin(angle), 7, 19 * Math.cos(angle));
      cooldown = 0.36;
    }
    v.y -= 21 * dt;
    p.addScaledVector(v, dt);
    if (p.y <= floor) {
      p.y = floor;
      v.y = v.y < -1.6 ? -v.y * 0.45 : 0;
      const drag = Math.exp(-1.35 * dt);
      v.x *= drag;
      v.z *= drag;
      if (Math.hypot(v.x, v.z) < 0.025) v.x = v.z = 0;
    }
    for (const key of ['x', 'z']) {
      const bound = (key === 'x' ? pitchX : pitchZ) + 0.9;
      if (Math.abs(p[key]) > bound) {
        p[key] = Math.sign(p[key]) * bound;
        v[key] *= -0.7;
      }
    }
    axis.set(v.z, 0, -v.x);
    const speed = axis.length();
    if (speed) ball.rotateOnWorldAxis(axis.normalize(), speed * dt / radius);
    shadow.position.set(p.x, fieldY + 0.041, p.z);
    shadow.scale.setScalar(1 / (1 + (p.y - floor) * 0.33));
  };
}
