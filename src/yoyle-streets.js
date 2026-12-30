import * as THREE from 'three';
import { createPoolBasins } from './pool-basin.js';
import { createRiverSurface } from './river-surface.js';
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
      // Draw the land and parks behind the streets even at long distances.
      depthWrite: offset === 0,
      // These layers precede the 3D world. The long triangles used for the
      // grass can otherwise cover nearby pavement at low camera angles.
      depthFunc: THREE.AlwaysDepth,
    }));
    mesh.name = name;
    mesh.renderOrder = -offset - 1;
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
  });
}

function poolDecks(group, pools, random) {
  const deck = surface(group, 'Pool decks', poolDeck(random), 0);
  // The four strips stop at the inner edge of the coping. The centre is
  // physically open, including when viewed from below the water line.
  for (const { x, z, w, d } of pools) {
    deck.rect(x, z - d * .45, w, d * .1, 0, 0, 1, .1);
    deck.rect(x, z + d * .45, w, d * .1, 0, .9, 1, .1);
    deck.rect(x - w * .45, z, w * .1, d * .8, 0, .1, .1, .8);
    deck.rect(x + w * .45, z, w * .1, d * .8, .9, .1, .1, .8);
  }
  deck.finish();
}

// Sweep along Z, cutting an opening for each pool and river reach.
// Only the few active holes in a strip need sorting. World-space UVs
// keep the purple grass continuous across these joins.
function land(bounds, pools, water, fountain) {
  const left = bounds.minX - 1300, right = bounds.maxX + 1300;
  const events = [];
  function cut({ x, z, w, d }, fraction) {
    const hole = { left: x - w * fraction, right: x + w * fraction };
    events.push({ z: z - d * fraction, hole, start: true });
    events.push({ z: z + d * fraction, hole, start: false });
  }
  // Cut the circular oil well out of the depth-writing ground in narrow
  // strips. The edges tuck under the flared stone foot around the basin.
  const radius = fountain.radius;
  const step = radius / 32;
  for (let i = -32; i < 32; i++) {
    const z = (i + .5)*step;
    const extent = Math.sqrt(radius**2 - Math.max(0, Math.abs(z)-step/2)**2);
    cut({ x: fountain.x, z: fountain.z + z, w: 2*extent, d: step }, .5);
  }
  for (const pool of pools) cut(pool, .4);
  for (const reach of water) cut(reach, .5);
  events.sort((a, b) => a.z - b.z);
  events.push({ z: bounds.maxZ + 1300 });
  const active = new Set();
  const patches = [];
  let top = bounds.minZ - 1300;
  for (const { z, hole, start } of events) {
    if (z > top) {
      let edge = left;
      function fill(end) {
        if (end > edge) patches.push({ x: (edge + end) / 2, z: (top + z) / 2, w: end - edge, d: z - top });
      }
      for (const { left, right } of [...active].sort((a, b) => a.left - b.left)) {
        fill(left);
        edge = Math.max(edge, right);
      }
      fill(right);
      top = z;
    }
    if (start) active.add(hole);
    else active.delete(hole);
  }
  return patches;
}

// Use world-space UVs so adjacent grass patches meet seamlessly.
function terrain(group, name, rectangles, map, y, offset, size = 32) {
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const batch = surface(group, name, map, y, offset);
  for (const { x, z, w, d } of rectangles) {
    batch.rect(x, z, w, d, (x - w / 2) / size, (z - d / 2) / size, w / size, d / size);
  }
  return batch.finish();
}

function ground(group, plan, waterline) {
  let seed = 8917;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pools = plan.parks.filter(p => p.pool);
  const grassland = terrain(group, 'Purple grass', land(plan.bounds, pools, plan.water, plan.fountain), grass(random, false), -.04, 3);
  // The earth must hide submerged geometry beyond the deck at grazing
  // angles. Bias it back slightly to keep shadows and tires above it.
  Object.assign(grassland.material, {
    depthWrite: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2,
  });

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
  if (pools.length) poolDecks(group, pools, random);
  const waveMap = art(512, 512, ctx => {
    ctx.fillStyle = '#1354a1';
    ctx.fillRect(0, 0, 512, 512);
    waves(ctx, random);
  });
  const updatePoolDetails = createPoolBasins(group, pools, random, waterline);
  if (plan.water.length) updatePoolDetails.river = createRiverSurface(group, plan, waveMap, random, waterline);
  return updatePoolDetails;
}

export function createYoyleStreets(group, plan, images, waterline) {
  const updatePoolDetails = ground(group, plan, waterline);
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
  for (const batch of [streets, junctions, horizontal, vertical]) {
    const deck = batch.finish();
    if (deck) updatePoolDetails.river?.showDiver(deck);
  }
  return updatePoolDetails;
}
