import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Matrix4, MeshBasicMaterial } from 'three';
import { CITY_BOUNDS, createObjexxDistricts } from '../src/objexx-districts.js';

test('street fixtures, the station shortcut and the moving fair fit the city grid', t => {
  const previous = globalThis.document;
  t.after(() => {
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  // Only the atlas drawing is stubbed. Use real Three.js transforms and
  // instance buffers to catch missing meshes and movement of static parts.
  const ctx = {
    translate() {}, rotate() {}, save() {}, restore() {}, beginPath() {}, arc() {}, fill() {},
    fillRect() {}, strokeRect() {}, fillText() {}, lineTo() {}, moveTo() {},
    createLinearGradient() { return { addColorStop() {} }; },
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const city = new Group(), lamps = [], benches = [], junctions = [], trunks = [];
  const props = {
    lamp: (x, z) => lamps.push([x, z]),
    bench: (x, z) => benches.push([x, z]),
    intersection: (x, z) => junctions.push([x, z]),
  };
  const trees = { plant: (x, z) => trunks.push([x, z]) };
  const district = createObjexxDistricts(city, [], new MeshBasicMaterial(), trees, props);
  assert.equal(lamps.length, 72);
  assert.equal(junctions.length, 25);
  for (const x of [-104, -76]) assert.ok(benches.some(([bx, bz]) => x === bx && bz === 56.3));
  assert.ok(CITY_BOUNDS.maxZ >= 72);
  for (const box of district.colliders) {
    if (box.z + box.halfZ < -56) continue;
    assert.ok(Math.abs(box.x + 90) - box.halfX > .55, 'clear walk from station square to the train');
  }
  for (const [x, z] of trunks) if (z >= -56) assert.ok(Math.abs(x + 90) > 1.5);
  for (const [x, z] of [[-38.9,-96.7], [-85,-55], [-86,-2.8]]) {
    assert.ok(district.colliders.some(box => box.x === x && Math.abs(box.z-z) < .001));
  }

  const cars = city.getObjectByName('Ferris wheel gondolas');
  const matrix = new Matrix4();
  for (const [ms, x, y] of [[0,100,13], [12000,90,23], [24000,80,13], [36000,90,3]]) {
    district.update(new Date(ms));
    cars.getMatrixAt(0, matrix);
    assert.ok(Math.abs(matrix.elements[12] - x) < .001);
    assert.ok(Math.abs(matrix.elements[13] - y) < .001);
    for (let i = 0; i < cars.count; i++) {
      cars.getMatrixAt(i, matrix);
      assert.equal(matrix.elements[1], 0, 'gondola stays level');
      assert.equal(matrix.elements[4], 0);
    }
  }
});
