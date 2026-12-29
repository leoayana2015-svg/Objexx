import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sanitizePlayerPosition } from '../server/player-position.mjs';
import { BLOCK, BOUNDS, ROAD_WIDTH, SPAWN, readYoylePlan } from '../src/yoyle-plan.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
const plan = readYoylePlan(data);
const pools = plan.parks.filter(park => park.pool);

test('the pinned sketch produces the complete YC02 layout', () => {
  assert.equal(bytes.toString('ascii', 0, 4), 'YC02');
  assert.deepEqual([...bytes.subarray(4, 8)], [153, 152, 161, 155]);
  assert.equal((bytes.length - 8) / 30, 278806);
  assert.equal(plan.tiles.size, 3548);
  assert.equal(plan.buildingCount, 63998);
  assert.equal(plan.buildings.length, plan.buildingCount + 2); // Museum and stadium.
  assert.equal(plan.parks.length, 1249);
  assert.equal(pools.length, 641);
  assert.equal(plan.bridges.length, 55);
  assert.equal(plan.roads.length, 8577);
  assert.throws(() => readYoylePlan(new ArrayBuffer(8)), /YC02/);
  assert.throws(() => readYoylePlan(data.slice(0, -1)), /YC02/);
});

test('multiplayer permits the entire map and tower but clips out-of-range updates', () => {
  const current = { placeId: 'yoyle', x: 0, y: 0, z: 0 };
  const { minX, maxX, minZ, maxZ } = BOUNDS;
  for (const [x, z] of [[minX, maxZ], [maxX, minZ]]) {
    const state = { placeId: 'yoyle', x, y: 162, z };
    assert.deepEqual(sanitizePlayerPosition(state, current), state);
    assert.deepEqual(sanitizePlayerPosition({ x: x * 2, y: 240, z: z * 2 }, current), { ...state, y: 175 });
  }
});

// A street only needs checking against lots that share its grid cells.
const obstacles = new Map();
function cells(left, top, right, bottom, visit) {
  for (let i = Math.floor(left / BLOCK); i <= Math.floor(right / BLOCK); i++) {
    for (let j = Math.floor(top / BLOCK); j <= Math.floor(bottom / BLOCK); j++) visit(i + ',' + j);
  }
}
for (const item of [...plan.buildings, ...pools, ...plan.banks]) {
  const { x, z, w, d } = item;
  cells(x - w / 2, z - d / 2, x + w / 2, z + d / 2, key => {
    if (!obstacles.has(key)) obstacles.set(key, []);
    obstacles.get(key).push(item);
  });
}

function assertClear([x, z], [u, v], margin) {
  const left = Math.min(x, u) - margin, right = Math.max(x, u) + margin;
  const top = Math.min(z, v) - margin, bottom = Math.max(z, v) + margin;
  assert.ok(left >= BOUNDS.minX && right <= BOUNDS.maxX && top >= BOUNDS.minZ && bottom <= BOUNDS.maxZ);
  cells(left, top, right, bottom, key => {
    for (const box of obstacles.get(key) ?? []) {
      if (left < box.x + box.w / 2 && right > box.x - box.w / 2 &&
          top < box.z + box.d / 2 && bottom > box.z - box.d / 2) {
        assert.fail(`Segment ${x},${z} to ${u},${v} intersects obstacle at ${box.x},${box.z}`);
      }
    }
  });
}

test('all street lanes fit inside the map and clear buildings, pools and unbridged water', () => {
  for (const { x1, z1, x2, z2 } of plan.roads) {
    assert.ok(x1 === x2 || z1 === z2);
    assert.equal(Math.abs(x1 - x2) + Math.abs(z1 - z2), BLOCK);
    assertClear([x1, z1], [x2, z2], 6.3); // Half the asphalt width, excluding sidewalks.
  }
});

test('only the eight bridges open gaps in the river collision surface', () => {
  assert.equal(plan.water.length, 2);
  assert.equal(plan.crossings.length, 8);
  const area = boxes => boxes.reduce((total, b) => total + b.w * b.d, 0);
  const decks = plan.crossings.reduce((total, c) => total + c.width * ROAD_WIDTH, 0);
  assert.ok(Math.abs(area(plan.banks) + decks - area(plan.water)) < 0.001);
  for (const { x, z, width, vertical } of plan.crossings) {
    assert.ok(plan.water.some(w => Math.abs(w.x - x) < w.w / 2 && Math.abs(w.z - z) < w.d / 2));
    const dx = vertical ? 0 : width / 2 + 4;
    const dz = vertical ? width / 2 + 4 : 0;
    const from = [x - dx, z - dz], to = [x + dx, z + dz];
    assert.deepEqual(plan.route(...from, ...to), [from, to]);
    assertClear(from, to, ROAD_WIDTH / 2 - .01);
  }
});

function assertRoute(from, to) {
  const points = plan.route(...from, ...to);
  assert.deepEqual(points[0], from);
  assert.deepEqual(points.at(-1), to);
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [tx, tz] = points[i];
    assert.ok((x === tx) !== (z === tz), 'Each leg moves on one axis');
    assertClear(points[i - 1], points[i], 0.5);
    // A route can start or finish on foot. Between those walks the printed
    // line must follow continuous street segments, even across open grass.
    if (i === 1 || i === points.length - 1) continue;
    const vertical = x === tx;
    const start = vertical ? Math.min(z, tz) : Math.min(x, tx);
    const end = vertical ? Math.max(z, tz) : Math.max(x, tx);
    let covered = 0;
    for (const { x1, z1, x2, z2 } of plan.roads) {
      if (vertical ? x1 !== x || x2 !== x : z1 !== z || z2 !== z) continue;
      const low = vertical ? Math.min(z1, z2) : Math.min(x1, x2);
      covered += Math.max(0, Math.min(end, low + BLOCK) - Math.max(start, low));
    }
    assert.equal(covered, end - start);
  }
}

test('directions go from spawn to each named stop and back', () => {
  assert.equal(plan.stops.length, 8 + plan.plazas.length);
  const start = [SPAWN.x, SPAWN.z];
  for (const { x, z } of plan.stops) {
    assertRoute(start, [x, z]);
    assertRoute([x, z], start);
  }
});

test('the inner streets connect to the outermost roads in all four directions', () => {
  for (const [key, extreme] of [['x1', Math.min], ['x2', Math.max], ['z1', Math.min], ['z2', Math.max]]) {
    const edge = extreme(...plan.roads.map(r => r[key]));
    const street = plan.roads.find(r => r[key] === edge);
    const end = key.endsWith('1') ? [street.x1, street.z1] : [street.x2, street.z2];
    assertRoute([SPAWN.x, SPAWN.z], end);
  }
});

test('building faces keep their own window grid, tint and matching word fragments', () => {
  const textures = JSON.parse(readFileSync(new URL('../public/assets/yoyle/textures.json', import.meta.url)));
  assert.equal(Object.keys(textures).length, 246);
  const expected = { 'window.png': 135, 'flag.png': 400, 'roadNew.png': 3600 };
  for (const n of [2, 3, 4]) expected['roadNew' + n + '.png'] = 540;
  for (const half of ['begin', 'end']) {
    for (let n = 1; n <= 40; n++) {
      for (const [i, width] of [120, 200, 300].entries()) {
        expected[half + (i + 1) + 'v' + String(n).padStart(4, '0') + '.png'] = width;
      }
    }
  }
  for (const [name, width] of Object.entries(expected)) {
    assert.ok(textures[name].startsWith('data:image/png;base64,'));
    const png = Buffer.from(textures[name].split(',')[1], 'base64');
    assert.equal(png.readUInt32BE(16), width, name);
  }
  const faces = plan.buildings.slice(0, plan.buildingCount);
  assert.ok(faces.some(b => b.wx !== b.wy && b.floors > 12));
  for (const b of faces) {
    assert.ok(b.wx >= 1 && b.wx <= 10 && b.wy >= 1 && b.wy <= 10);
    assert.ok(b.floors >= 1 && b.nameId < 14400);
    assert.ok(b.margin >= .05 && b.margin < .181 && b.brightness >= 10 && b.brightness < 100);
    assert.ok(Number.isInteger(b.signColor) && Number.isInteger(b.roofColor));
  }
});

test('Evil Here Hotel replaces one lot and the street stop leads to the double doors', () => {
  const { hotel } = plan;
  assert.equal(plan.buildings.filter(b => b.kind === 3).length, 1);
  assert.ok(plan.buildings.includes(hotel));
  assert.equal(hotel.floors, 2);
  assert.ok(hotel.d > 2 * hotel.height);
  const stop = plan.stops.find(s => s.name === 'Evil Here Hotel');
  assert.equal(stop.z, hotel.entry.z);
  assert.ok(hotel.entry.x > hotel.x + hotel.w / 2);
  assert.ok(Math.abs(hotel.entry.z - hotel.z) < hotel.d / 2);
  assertClear([stop.x, stop.z], [hotel.entry.x, hotel.entry.z], .55);
  for (const b of plan.buildings) {
    if (b === hotel) continue;
    assert.ok(Math.abs(hotel.x - b.x) >= (hotel.w + b.w) / 2 ||
      Math.abs(hotel.z - b.z) >= (hotel.d + b.d) / 2);
  }
});
