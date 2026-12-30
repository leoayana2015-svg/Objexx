import assert from 'node:assert/strict';
import test from 'node:test';
import { InstancedMesh, Matrix4 } from 'three';
import { createBushField } from '../src/yoyle-bushes.js';
import { vanContact, vanHalfLength } from '../src/supervan.js';

function garden() {
  const nearby = [], batch = new InstancedMesh(undefined, undefined, 128);
  const matrix = new Matrix4();
  const bushes = createBushField(nearby, (x, y, z, w, h, d) => {
    batch.setMatrixAt(batch.count++, matrix.makeScale(w, h, d).setPosition(x, y, z));
  }, () => batch);
  function load(...plants) {
    nearby.length = batch.count = 0;
    bushes.reset();
    for (const plant of plants) bushes.plant(plant, true, () => .5);
  }
  function pass(plant, offset, heading = 0, pink = false) {
    const c = Math.cos(heading), s = Math.sin(heading);
    const length = vanHalfLength(pink);
    for (let d = -6; d < 6; d += .25) {
      const p = { x: plant.x + c*offset + s*d, z: plant.z - s*offset + c*d };
      for (const box of nearby) {
        if (vanContact(p, heading, box, 2.3, length)) bushes.flattenBush(box.bush, p, heading, 2.3, length);
      }
    }
  }
  const matrices = () => Array.from({ length: batch.count }, (_, i) => {
    batch.getMatrixAt(i, matrix);
    return matrix.toArray();
  });
  return { nearby, load, pass, matrices, bushes };
}

test('mirrors miss the bush and repeated light grazing only bends its edge', () => {
  const { nearby, load, pass, matrices } = garden();
  const plant = { x: 11, z: -35 };
  load(plant);
  const untouched = matrices();
  pass(plant, 3.1);
  assert.deepEqual(matrices(), untouched);
  pass(plant, 2.83);
  const bent = matrices();
  assert.ok(bent.some((m, i) => m[5] < untouched[i][5]));
  assert.ok(nearby.every(box => !box.bush.flat));
  pass(plant, 2.83);
  assert.deepEqual(matrices(), bent);
});

test('a tire track only clears the side it crosses and survives district reloads', () => {
  for (const pink of [true, false]) for (const yaw of [0, Math.PI / 2, -.57]) {
    const { nearby, load, pass, matrices } = garden();
    const plant = { x: 13, z: -67 };
    load(plant);
    const before = matrices();
    pass(plant, 1.85, yaw, pink);
    const after = matrices();
    let standing = 0, flat = 0;
    for (const box of nearby) {
      const x = (box.x - plant.x) * Math.cos(yaw) - (box.z - plant.z) * Math.sin(yaw);
      const i = box.bush.first;
      if (x < -.3) {
        assert.deepEqual(after[i], before[i]);
        assert.ok(!box.bush.flat);
        standing++;
      }
      if (x > .4) {
        assert.ok(box.bush.flat && after[i][5] < .5);
        flat++;
      }
    }
    assert.ok(standing && flat);
    const other = { x: 28, z: -5 };
    load(other);
    assert.ok(nearby.every(box => !box.bush.flat));
    const intact = matrices();
    load(other, plant);
    assert.deepEqual(matrices(), [...intact, ...after]);
    pass(plant, 0, yaw, pink);
    assert.ok(nearby.filter(b => b.bush.prop === plant).every(b => b.bush.flat));
    assert.deepEqual(matrices().slice(0, intact.length), intact);
  }
});

test('distant foliage retains the damaged silhouette without local colliders or berry detail', () => {
  const { nearby, load, pass, matrices, bushes } = garden();
  const plant = { x: 0, z: 0 };
  load(plant);
  pass(plant, 1.85);
  const close = matrices();
  const leaves = nearby.map(({ bush }) => close[bush.first]);
  load();
  bushes.plant(plant, false, null);
  assert.deepEqual(nearby, []);
  assert.deepEqual(matrices(), leaves);
  load(plant);
  assert.deepEqual(matrices(), close);
});
