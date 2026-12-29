import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { art, imageMap } from './yoyle-surfaces.js';
import { ROAD_WIDTH } from './yoyle-plan.js';

// One indexed batch per surface. UVs are in canvas coordinates, with +Z pointing down.
function surface(group, name, map, y, offset = 0) {
  const positions = [];
  const uvs = [];
  const indices = [];
  function rect(x, z, w, d, u, v, du, dv, vertical = false) {
    const i = positions.length / 3;
    const l = x - w / 2, r = x + w / 2;
    const t = z - d / 2, b = z + d / 2;
    positions.push(l, y, t, l, y, b, r, y, b, r, y, t);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    const top = 1 - v, bottom = top - dv;
    if (vertical) uvs.push(u, top, u + du, top, u + du, bottom, u, bottom);
    else uvs.push(u, top, u, bottom, u + du, bottom, u + du, top);
  }
  function finish() {
    if (!positions.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
      map,
      // Draw the land, parks and water behind the streets even at long distances.
      depthWrite: offset === 0,
    }));
    mesh.name = name;
    mesh.renderOrder = -offset;
    group.add(mesh);
    return mesh;
  }
  return { rect, finish };
}

function grass(random, green) {
  return art(512, 512, ctx => {
    ctx.fillStyle = green ? '#598358' : '#82335e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2700; i++) {
      const x = random() * 512, y = random() * 512;
      ctx.fillStyle = random() < .55 ? '#290b3026' : '#ffebcc1b';
      ctx.fillRect(x, y, 1 + random() * 6, 1 + random() * 2);
      if (i % 4 === 0) {
        ctx.fillRect(x + 1, y - 3, 1.8, 4);
        ctx.fillRect(x + 4, y - 1, 2.1, 2);
      }
    }
  });
}

// Short broken wave crests. Draw each mark through the tile boundary so
// the current can travel across even the longest straight river reach.
function waves(ctx, random) {
  for (let i = 0; i < 420; i++) {
    const x = random() * 512;
    const z = random() * 512;
    const span = 8 + random() * 42;
    const bright = i % 9 === 0;
    const h = bright ? 2 : 4 + random() * 9;
    ctx.fillStyle = bright ? '#ccf6ffbc' : i % 3 ? '#61c9ff44' : '#17296049';
    for (const u of x + span > 512 ? [x, x - 512] : [x]) {
      for (const v of z + h + 6 > 512 ? [z, z - 512] : [z]) {
        ctx.beginPath();
        ctx.moveTo(u, v + h * .5);
        ctx.lineTo(u + span * .63, v);
        ctx.lineTo(u + span, v + h * .4);
        ctx.lineTo(u + span * .48, v + h);
        ctx.fill();
        if (bright) ctx.fillRect(u + span * .2, v + 5, span * .3, 1.5);
      }
    }
  }
}

function poolDeck(random) {
  return art(1024, 1024, ctx => {
    // The inset water occupies the same 80% of each dimension as drawPool.
    ctx.fillStyle = '#342d43';
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.fillStyle = '#8b9099';
    ctx.fillRect(9, 9, 1006, 1006);
    for (let i = 10; i < 1010; i += 50) {
      for (let j = 10; j < 1010; j += 50) {
        if (Math.min(i, j) > 60 && Math.max(i, j) < 910) continue;
        ctx.fillStyle = random() < .64 ? '#d2c6b7' : '#c2b7ac';
        ctx.fillRect(i + 1, j + 1, 48, 48);
      }
    }
    ctx.fillStyle = '#454663';
    ctx.fillRect(82, 82, 860, 860);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#f5eee6';
      for (let j = 0; j < 34; j++) ctx.fillRect(84 + j * 25.2, 85, 23, 15);
      ctx.translate(1024, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.beginPath();
    ctx.rect(102, 102, 820, 820);
    ctx.clip();
    const water = ctx.createLinearGradient(0, 102, 0, 922);
    for (const [t, color] of [[0, '#174873'], [.08, '#1a96c9'], [.52, '#35bedb'],
      [.94, '#20a0cb'], [1, '#206594']]) water.addColorStop(t, color);
    ctx.fillStyle = water;
    ctx.fillRect(102, 102, 820, 820);
    for (let i = 0; i < 4; i++) {
      const y = 204 + i * 205;
      ctx.fillStyle = '#115684a9';
      ctx.fillRect(161, y - 6, 702, 12);
      for (const x of [161, 853]) ctx.fillRect(x, y - 41, 10, 82);
    }
    ctx.save();
    ctx.scale(2, 2);
    waves(ctx, random);
    ctx.restore();
    for (let i = 1; i < 4; i++) {
      const y = 102 + i * 205;
      ctx.fillStyle = '#08234474';
      ctx.fillRect(102, y, 820, 11);
      for (let j = 0; j < 50; j++) {
        ctx.fillStyle = j % 2 ? '#faf9e7' : (j < 10 || j >= 40 ? '#e83136' : '#2c45a9');
        ctx.fillRect(102 + j * 16.4, y - 5, 15.4, 9);
      }
    }
  });
}

function poolLadder() {
  const pieces = [];
  for (const z of [-.66, .66]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.55, -.02, z), new THREE.Vector3(-.55, 1.1, z),
      new THREE.Vector3(0, 1.49, z), new THREE.Vector3(.55, 1.1, z),
      new THREE.Vector3(.55, -.02, z),
    ]);
    pieces.push(new THREE.TubeGeometry(curve, 10, .084, 6));
  }
  for (const y of [.15, .58]) pieces.push(new THREE.BoxGeometry(.21, .1, 1.32).translate(-.55, y, 0));
  return mergeGeometries(pieces);
}

function swimmingPools(group, pools, random) {
  const decks = surface(group, 'Swimming pools', poolDeck(random), -.02, 1);
  // Split the rails into local batches so distant pools don't cost vertices.
  const sections = new Map();
  for (const { x, z, w, d } of pools) {
    const upright = d > w;
    decks.rect(x, z, w, d, 0, 0, 1, 1, upright);
    const key = Math.floor(x / 1560) + ',' + Math.floor(z / 1560);
    if (!sections.has(key)) sections.set(key, []);
    const matrix = new THREE.Matrix4().makeRotationY(upright ? -Math.PI / 2 : 0);
    matrix.setPosition(x + w * (upright ? .29 : .4), 0, z + d * (upright ? .4 : .29));
    sections.get(key).push(matrix);
  }
  decks.finish();
  const ladder = poolLadder();
  const metal = new THREE.MeshLambertMaterial({ color: 0xc1d2e0 });
  for (const matrices of sections.values()) {
    const mesh = new THREE.InstancedMesh(ladder, metal, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.name = 'Pool ladders';
    group.add(mesh);
  }
}

// Use world-space UVs so adjacent rectangles of the river meet seamlessly.
function terrain(group, name, rectangles, map, y, offset, size = 32) {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const batch = surface(group, name, map, y, offset);
  for (const { x, z, w, d } of rectangles) {
    batch.rect(x, z, w, d, (x - w / 2) / size, (z - d / 2) / size, w / size, d / size);
  }
  return batch.finish();
}

function ground(group, plan) {
  let seed = 8917;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { minX, maxX, minZ, maxZ } = plan.bounds;
  terrain(group, 'Purple grass', [{
    x: (maxX + minX) / 2, z: (maxZ + minZ) / 2,
    w: maxX - minX + 2600, d: maxZ - minZ + 2600,
  }], grass(random, false), -.04, 3);

  // Only the sketch's own garden lots have dark borders.
  const gardens = plan.parks.filter(p => p.pool === false);
  if (gardens.length) {
    const edge = surface(group, 'Garden rims', null, -.034, 2);
    for (const { x, z, w, d } of gardens) edge.rect(x, z, w, d, 0, 0, 1, 1);
    edge.finish().material.color.setHex(0x1e1e1e);
  }
  const parks = plan.parks.filter(p => !p.pool).map(p => p.pool === undefined ? p :
    { x: p.x, z: p.z, w: p.w * .8, d: p.d * .8 });
  if (parks.length) terrain(group, 'Parks', parks, grass(random, true), -.029, 1);
  const pools = plan.parks.filter(p => p.pool);
  if (pools.length) swimmingPools(group, pools, random);
  if (plan.water.length) {
    const map = art(512, 512, ctx => {
      ctx.fillStyle = '#17387d';
      ctx.fillRect(0, 0, 512, 512);
      waves(ctx, random);
    });
    const river = terrain(group, 'Yoyle River', plan.water, map, -.02, 1, 63);
    // Move only the UVs, without rebuilding geometry or uploading new images.
    river.onBeforeRender = () => {
      const t = performance.now() * .001;
      map.offset.x = (t * .006) % 1;
      map.offset.y = .006 * Math.sin(t * .9);
    };
  }
}

export function createYoyleStreets(group, plan, images) {
  ground(group, plan);
  const width = ROAD_WIDTH;
  const length = plan.block - width;
  const streets = surface(group, 'Yoyle streets', imageMap(images['roadNew.png']), 0);
  const junctions = surface(group, 'Yoyle junctions', imageMap(images['roadNew2.png']), 0);
  const horizontal = surface(group, 'East-west spans', imageMap(images['roadNew3.png']), 0);
  const vertical = surface(group, 'North-south spans', imageMap(images['roadNew4.png']), 0);
  // The supplied 540 px cross section has 412 px of asphalt. Trim only the
  // outer edge of each pavement to match two 6.3-unit lanes and 1.5-unit curbs.
  const span = 412 / 540 * width / (2 * 6.3);
  const trim = (1 - span) / 2;

  // Trim each segment by half a junction at either end. Shared endpoints
  // are drawn once with either the intersection or a straight bridge tile.
  const nodes = new Map();
  function mark(x, z, axis) {
    const key = x + ',' + z;
    if (!nodes.has(key)) nodes.set(key, { x, z, axis });
    else if (nodes.get(key).axis !== axis) nodes.get(key).axis = junctions;
  }
  for (const { x1, z1, x2, z2 } of plan.roads) {
    const upright = x1 === x2;
    const axis = upright ? vertical : horizontal;
    mark(x1, z1, axis);
    mark(x2, z2, axis);
    streets.rect((x1 + x2) / 2, (z1 + z2) / 2,
      upright ? width : length, upright ? length : width, 0, trim, 1, span, upright);
  }
  for (const { x, z, axis } of nodes.values()) {
    axis.rect(x, z, width, width, trim, trim, span, span);
  }
  streets.finish();
  junctions.finish();
  horizontal.finish();
  vertical.finish();
}
