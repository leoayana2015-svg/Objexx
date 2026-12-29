import test from 'node:test';
import assert from 'node:assert/strict';
import { createYoyleRouter } from '../src/yoyle-routes.js';

function router(roads, buildings = [], water = []) {
  return createYoyleRouter({
    block: 52,
    bounds: { minX: -104, maxX: 104, minZ: -104, maxZ: 104 },
    roads: roads.map(([x1, z1, x2, z2]) => ({ x1, z1, x2, z2 })),
    buildings, water, parks: [],
  });
}

test('mid-block starts take the shorter direction and reuse the selected destination', () => {
  const route = router([[-52, 0, 0, 0], [0, 0, 52, 0], [52, 0, 52, 52]]);
  assert.deepEqual(route(-29, 2, 49, 31), [[-29, 2], [-29, 0], [52, 0], [52, 31], [49, 31]]);
  assert.deepEqual(route(52, 28, 49, 31), [[52, 28], [52, 31], [49, 31]]);
  assert.deepEqual(route(24, 0, 3, 0), [[24, 0], [3, 0]]);
});

test('a river crossing uses the bridge, including a destination on the bridge', () => {
  const route = router(
    [[0, 0, 0, 52], [52, 0, 52, 52], [0, 52, 52, 52]],
    [],
    [{ x: 26, z: 0, w: 38, d: 150 }],
  );
  assert.deepEqual(route(1, 4, 51, 4), [[1, 4], [0, 4], [0, 52], [52, 52], [52, 4], [51, 4]]);
  assert.deepEqual(route(0, 4, 26, 55), [[0, 4], [0, 52], [26, 52], [26, 55]]);
  assert.deepEqual(route(0, 4, 26, 0), []);
});

test('the walk from a courtyard goes around the building in front of it', () => {
  const route = router([[0, 0, 52, 0]], [{ x: 26, z: 15, w: 22, d: 12 }]);
  const path = route(26, 25, 52, 0);
  const corner = path[1][0];
  assert.ok(corner < 15 || corner > 37);
  assert.deepEqual(path, [[26, 25], [corner, 25], [corner, 0], [52, 0]]);
  assert.deepEqual(route(52, 0, 26, 25), path.reverse());
});

test('a street through a building is excluded, even when that disconnects the route', () => {
  const roads = [[0, 0, 52, 0], [0, 0, 0, 52], [52, 0, 52, 52]];
  const buildings = [{ x: 26, z: 0, w: 16, d: 12 }];
  assert.deepEqual(router(roads, buildings)(0, 0, 52, 0), []);
  const detour = router([...roads, [0, 52, 52, 52]], buildings);
  assert.deepEqual(detour(0, 0, 52, 0), [[0, 0], [0, 52], [52, 52], [52, 0]]);
});

test('equal-length choices keep the van on the same street', () => {
  const route = router([
    [0, 0, 0, 52], [0, 52, 52, 52], [0, 0, 52, 0],
    [52, 0, 52, 52], [-52, 0, 0, 0],
  ]);
  assert.deepEqual(route(-30, 0, 52, 52), [[-30, 0], [52, 0], [52, 52]]);
});
