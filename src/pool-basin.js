import * as THREE from 'three';
import { submergeLaneRopes } from './van-waterline.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art } from './yoyle-surfaces.js';
import { FLOOR_Y, WATER_Y, FLOAT_RADIUS, LADDER, ladderPoint, laneRopes, rungY } from './pool-physics.js';

const depth = -FLOOR_Y;
const turn = Math.PI / 2;

// Build each template along local X. Rotating the whole basin keeps the
// underwater markings, wall targets and surface lane ropes aligned.
function tileGrid(c, random, w, h) {
  c.fillStyle = '#b8ebf1';
  c.fillRect(0, 0, w, h);
  const colors = ['#51b9da', '#56c4dc', '#63c8df', '#4cb7d8', '#4eafcf'];
  for (let j = 0; j < h; j += 16) {
    for (let i = 0; i < w; i += 16) {
      c.fillStyle = colors[Math.floor(random() * colors.length)];
      c.fillRect(i, j, 15, 15);
    }
  }
}

function floorMap(random) {
  return art(1536, 1024, (c) => {
    tileGrid(c, random, 1536, 1024);
    c.fillStyle = '#073a72';
    for (let y = 128; y < 1024; y += 256) {
      c.fillRect(112, y - 8, 1312, 16);
      for (const x of [112, 1408]) c.fillRect(x, y - 48, 16, 96);
    }
    for (const vertical of [true, false]) {
      const g = c.createLinearGradient(0, 0, vertical ? 0 : 1536, vertical ? 1024 : 0);
      g.addColorStop(0, '#0d3e74c0');
      g.addColorStop(0.05, '#0d3e7400');
      g.addColorStop(0.95, '#0d3e7400');
      g.addColorStop(1, '#0d3e74c0');
      c.fillStyle = g;
      c.fillRect(0, 0, 1536, 1024);
    }
  });
}

function wallMap(random, targets) {
  return art(1024, 192, (c) => {
    tileGrid(c, random, 1024, 192);
    const tint = c.createLinearGradient(0, 0, 0, 192);
    tint.addColorStop(0, '#eaffffaa');
    tint.addColorStop(0.3, '#3b9cd733');
    tint.addColorStop(1, '#133372cd');
    c.fillStyle = tint;
    c.fillRect(0, 0, 1024, 192);
    c.fillStyle = '#fff3db';
    c.fillRect(0, 0, 1024, 12);
    c.fillStyle = '#12467c';
    c.fillRect(0, 14, 1024, 8);
    for (let x = 0; x < 1024; x += 32) c.fillRect(x, 22, 16, 12);
    if (targets) {
      c.fillStyle = '#072b55';
      for (let x = 128; x < 1024; x += 256) {
        c.fillRect(x - 8, 36, 16, 156);
        c.fillRect(x - 48, 68, 96, 14);
      }
    }
  });
}

function caustics() {
  const light = art(512, 512, (c) => {
    c.fillStyle = '#d1e4f6';
    c.fillRect(0, 0, 512, 512);
    c.beginPath();
    for (let i = -1; i < 10; i++) {
      for (let j = -1; j < 10; j++) {
        const x = (i + 0.27 * Math.cos((j * Math.PI) / 2)) * 64;
        const y = (j + 0.23 * Math.sin((i * Math.PI) / 2)) * 64;
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 31, y + 19, x + 64, (j + 0.23 * Math.cos((i * Math.PI) / 2)) * 64);
        c.moveTo(x, y);
        c.quadraticCurveTo(x - 19, y + 31, (i - 0.27 * Math.sin((j * Math.PI) / 2)) * 64, y + 64);
      }
    }
    for (const [width, tint] of [
      [10, '#dffaff80'],
      [3, '#f5ffffcf'],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke();
    }
  });
  light.wrapS = light.wrapT = THREE.RepeatWrapping;
  light.repeat.set(1.75, 1.25);
  return light;
}

function ladderGeometry() {
  const pieces = [];
  const { inset, halfWidth, thickness, count } = LADDER;
  for (const z of [-halfWidth, halfWidth]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-inset, -3.7, z),
      new THREE.Vector3(-inset, 0.6, z),
      new THREE.Vector3(-inset, 1.1, z),
      new THREE.Vector3(0, 1.49, z),
      new THREE.Vector3(inset, 1.1, z),
      new THREE.Vector3(inset, -0.02, z),
    ]);
    pieces.push(new THREE.TubeGeometry(curve, 26, 0.084, 7));
    pieces.push(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12).translate(inset, 0.04, z));
    pieces.push(new THREE.BoxGeometry(inset, 0.13, 0.13).translate(-inset / 2, -3.62, z));
  }
  for (let i = 0; i < count; i++) {
    pieces.push(new THREE.BoxGeometry(0.26, thickness, halfWidth * 2).translate(-inset, rungY(i), 0));
  }
  return mergeGeometries(pieces);
}

// A narrow connecting cord, widening into a separate rounded float at
// each colour change. The template spans one unit in X before instancing.
function laneGeometry() {
  const profile = [];
  const colors = [];
  const count = 40;
  const curve = [
    [0, 0.025],
    [0.08, 0.025],
    [0.14, FLOAT_RADIUS],
    [0.94, FLOAT_RADIUS],
    [1, 0.025],
  ];
  for (let i = 0; i < count; i++) {
    const color = i % 2 ? 0xfffaf0 : i < 8 || i >= count - 8 ? 0xf33131 : 0x1d51bf;
    for (const [t, radius] of curve) {
      if (i && !t) continue;
      profile.push(new THREE.Vector2(radius, (i + t) / count - 0.5));
      colors.push(new THREE.Color(radius < 0.1 ? 0x697381 : color));
    }
  }
  const cord = new THREE.LatheGeometry(profile, 6).rotateZ(-turn);
  const points = cord.attributes.position;
  const tint = new Float32Array(points.count * 3);
  for (let i = 0; i < points.count; i++) {
    colors[i % colors.length].toArray(tint, i * 3);
    points.setY(i, points.getY(i) + 0.026 * Math.sin(points.getX(i) * 29));
  }
  cord.setAttribute('color', new THREE.BufferAttribute(tint, 3));
  return cord;
}

export function createPoolBasins(group, pools, random, waterline) {
  if (!pools.length) return () => {};
  function batch(name, geometry, material, count = pools.length) {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name;
    group.add(mesh);
    return mesh;
  }

  const light = caustics();
  const floor = batch(
    'Pool floors',
    new THREE.PlaneGeometry(1, 1).rotateX(-turn).translate(0, -depth, 0),
    new THREE.MeshBasicMaterial({
      map: floorMap(random),
      lightMap: light,
      lightMapIntensity: Math.PI * 1.29,
    }),
  );
  floor.onBeforeRender = () => {
    const t = performance.now() * 0.001;
    light.offset.set(0.04 * Math.cos(t * 0.78), 0.035 * Math.sin(t));
  };
  function walls(name, targets) {
    const panels = [-1, 1].map((side) =>
      new THREE.PlaneGeometry(1, depth)
        .translate(0, -depth / 2, -0.5)
        .rotateY(targets ? side * turn : side === 1 ? 0 : Math.PI),
    );
    return batch(
      name,
      mergeGeometries(panels),
      new THREE.MeshBasicMaterial({ map: wallMap(random, targets) }),
    );
  }
  const ends = walls('Pool ends', true);
  const sides = walls('Pool sides', false);
  const transform = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const layout = pools.map(({ x, z, w, d }, i) => {
    const ropes = laneRopes(pools[i]);
    const upright = ropes.axis === 'x';
    const length = Math.max(w, d) * 0.8;
    const width = Math.min(w, d) * 0.8;
    const angle = upright ? -turn : 0;
    transform
      .makeRotationY(angle)
      .scale(scale.set(length, 1, width))
      .setPosition(x, 0, z);
    for (const mesh of [floor, sides, ends]) mesh.setMatrixAt(i, transform);
    return { x, z, ladder: ladderPoint(pools[i]), length, lines: ropes.lines, angle, upright };
  });

  // Refresh the two more detailed batches only when changing city blocks.
  const ladders = batch('Pool ladders', ladderGeometry(), new THREE.MeshLambertMaterial({ color: 0xc1d2e0 }));
  const ropes = batch(
    'Pool floats',
    laneGeometry(),
    new THREE.MeshLambertMaterial({ vertexColors: true }),
    pools.length * 3,
  );
  submergeLaneRopes(ropes.material, waterline);
  ladders.frustumCulled = ropes.frustumCulled = false;
  ladders.count = ropes.count = 0;
  ropes.onBeforeRender = () => {
    ropes.position.y = 0.034 * Math.sin(performance.now() * 0.0021);
  };
  return function updatePoolDetails(position) {
    ladders.count = ropes.count = 0;
    for (const { x, z, ladder, length, lines, angle, upright } of layout) {
      if ((position.x - x) ** 2 + (position.z - z) ** 2 > 310 ** 2) continue;
      transform.makeRotationY(angle).setPosition(ladder.x, 0, ladder.z);
      ladders.setMatrixAt(ladders.count++, transform);
      transform.makeRotationY(angle).scale(scale.set(length, 1, 1));
      for (const line of lines) {
        transform.setPosition(upright ? line : x, WATER_Y, upright ? z : line);
        ropes.setMatrixAt(ropes.count++, transform);
      }
    }
    ladders.instanceMatrix.needsUpdate = ropes.instanceMatrix.needsUpdate = true;
  };
}
