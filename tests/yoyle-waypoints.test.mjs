import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readYoylePlan, SPAWN } from '../src/yoyle-plan.js';
import { riverAt } from '../src/river-physics.js';
import { hitMarker, mapPosition, remainingMiles, riverApproach, rotate, routeLength, waypointRoute } from '../src/yoyle-waypoints.js';

const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
const pair = ({ x, z }) => [x, z];

test('a river click beside the displaced Tower lift label keeps the clicked destination', () => {
  const view = { x: -676, z: -1404, yaw: .7 * Math.PI, w: 822, h: 624, scale: .03536180035387141 };
  const tower = { i: 0, name: 'Tower lift', x: 357.45, y: 272.64, label: [372.45, 262.64, 63], radius: 11.4 };
  const pixel = [434.98194, 280.85318];
  assert.equal(hitMarker([tower], ...pixel), undefined);
  assert.equal(hitMarker([tower], tower.x, tower.y), tower);
  const [x, z] = mapPosition(view, ...pixel);
  const target = { x, z, shore: riverApproach(plan, { x, z }) };
  assert.ok(target.shore);
  const path = waypointRoute(plan, SPAWN, target);
  assert.deepEqual(path.at(-2), pair(target.shore));
  assert.deepEqual(path.at(-1), [x, z]);
  assert.ok(Math.hypot(x + 1787.21, z + 1434.94) < .2);
});

test('panned and rotated map coordinates round-trip at both overview and street zoom', () => {
  for (const yaw of [0, .2, 1.57, 2.8, 4.42, -1]) for (const scale of [.015, .3, 3.1, 6]) {
    const view = { x: -528.1, z: 101.35, w: 701, h: 492, yaw, scale };
    for (const [u, v] of [[0, 0], [50, 339], [350.5, 246], [659, 425]]) {
      const [x, z] = mapPosition(view, u, v);
      const [dx, dz] = rotate(x - view.x, z - view.z, yaw);
      assert.ok(Math.hypot(view.w/2 + dx*scale - u, view.h/2 + dz*scale - v) < 1e-8);
    }
  }
});

test('overview dots and parking icons only capture clicks inside their visible bounds', () => {
  const dot = { x: 50, y: 100, radius: 4, i: 8 };
  const van = { x: 110, y: 111, bay: {} };
  assert.equal(hitMarker([dot, van], 54, 100), dot);
  assert.equal(hitMarker([dot, van], 57, 100), undefined);
  assert.equal(hitMarker([dot, van], 120, 115), van);
  assert.equal(hitMarker([dot, van], 110, 122), undefined);
});

test('pins in every river reach stay put on land, after a reroute, and while swimming', () => {
  for (const { x, z, w, d } of plan.banks) {
    for (const [dx, dz] of [[0, 0], [.46, -.48], [-.42, .41]]) {
      const target = { x: x + w * dx, z: z + d * dz };
      target.shore = riverApproach(plan, target);
      assert.ok(target.shore && !riverAt(plan, target.shore));
      for (const start of [SPAWN, target.shore]) {
        const path = waypointRoute(plan, start, target);
        assert.deepEqual(path[0], pair(start));
        assert.deepEqual(path.at(-2), pair(target.shore));
        assert.deepEqual(path.at(-1), pair(target));
      }
      const swimmer = { x: target.x + .25, z: target.z + .25 };
      assert.deepEqual(waypointRoute(plan, swimmer, target), [pair(swimmer), pair(target)]);
      const out = waypointRoute(plan, swimmer, SPAWN);
      assert.deepEqual(out[0], pair(swimmer));
      assert.deepEqual(out.at(-1), pair(SPAWN));
    }
  }
});

test('all eight bridge decks and the landmark list still use exact road destinations', () => {
  for (const crossing of plan.crossings) for (const side of [-7, 0, 7]) {
    const x = crossing.x + (crossing.vertical ? side : 0);
    const z = crossing.z + (crossing.vertical ? 0 : side);
    assert.equal(riverApproach(plan, { x, z }), undefined);
    assert.deepEqual(waypointRoute(plan, SPAWN, { x, z }).at(-1), [x, z]);
  }
  for (const target of plan.stops) {
    assert.deepEqual(waypointRoute(plan, SPAWN, target).at(-1), pair(target));
  }
});

test('the minimap counts every plotted turn in miles, using 50 meters per block', () => {
  const b = plan.block;
  const route = [[0, 0], [7 * b, 0], [7 * b, 4 * b]];
  assert.equal(routeLength(route), 11 * b);
  assert.equal(remainingMiles(route, b), '0.34 mi');
  assert.equal(remainingMiles(route.slice(1), b), '0.12 mi');
  assert.equal(remainingMiles([[0, 0], [3*b, 4*b]], b), '0.16 mi');
  assert.equal(remainingMiles([[0, 0], [b * 1609.344 / 50, 0]], b), '1.00 mi');
});

test('short approaches, arrivals and missing routes have distinct readouts', () => {
  assert.equal(remainingMiles([[0, 0], [10, 0]], plan.block), '<0.01 mi');
  assert.equal(remainingMiles([[0, 0], [5, 0]], plan.block, true), '0 mi');
  assert.equal(remainingMiles([], plan.block, true), '0 mi');
  assert.equal(remainingMiles([], plan.block), '');
  assert.equal(remainingMiles([[0, 0]], plan.block), '');
});

test('river mileage includes the final swim and drops after entering the water', () => {
  const { x, z } = plan.banks[0];
  const target = { x, z, shore: riverApproach(plan, { x, z }) };
  const swim = Math.hypot(target.shore.x - x, target.shore.z - z);
  const path = waypointRoute(plan, SPAWN, target);
  assert.ok(Math.abs(routeLength(path) - routeLength(path.slice(0, -1)) - swim) < 1e-8);
  const middle = { x: (target.shore.x + x) / 2, z: (target.shore.z + z) / 2 };
  const final = waypointRoute(plan, middle, target);
  assert.ok(Math.abs(routeLength(final) - swim / 2) < 1e-8);
  assert.notEqual(remainingMiles(final, plan.block), remainingMiles(path, plan.block));
});
