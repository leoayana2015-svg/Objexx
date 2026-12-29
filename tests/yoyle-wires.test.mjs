import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { BLOCK, readYoylePlan } from '../src/yoyle-plan.js';
import { postSides } from '../src/yoyle-posts.js';
import { createTelephoneWires } from '../src/yoyle-wires.js';

const close = (x, y) => assert.ok(Math.abs(x - y) < .0001, x + ' ≠ ' + y);

test('each cable touches matching insulators, sags and stays parallel to the road', () => {
  for (const [roof, [u, v]] of postSides.entries()) {
    const group = new THREE.Group(), pegs = [];
    const wires = createTelephoneWires(group, (x, y, z, w) => {
      if (w === .19) pegs.push([x, y, z]);
    }, BLOCK);
    const height = u ? 9.6 : 8.4;
    // Different shaft setbacks and reverse insertion order across a junction.
    for (const [along, setback] of [[80, 42.11], [20, 44.56]]) {
      wires.mount({ x: u ? u*setback : along, z: v ? v*setback : along, height, roof }, true);
    }
    wires.finish();
    assert.equal(group.children.length, 1);
    const { attributes, drawRange } = group.children[0].geometry;
    const vertices = attributes.position;
    const stride = drawRange.count / 4;
    assert.ok(stride >= 4);
    assert.equal(pegs.length, 8);
    for (let cable = 0; cable < 4; cable++) {
      const start = cable * stride, end = start + stride - 1;
      for (const [j, peg] of [[start, pegs[cable + 4]], [end, pegs[cable]]]) {
        close(vertices.getX(j), peg[0]);
        close(vertices.getY(j), peg[1]);
        close(vertices.getZ(j), peg[2]);
      }
      close(vertices.getY(start + stride / 2), height + .08 - 1);
      for (let j = start; j <= end; j++) {
        const outward = vertices.getX(j) * u + vertices.getZ(j) * v;
        close(outward, 44.94 + cable * .56);
        assert.ok(vertices.getY(j) > height - .93);
      }
    }
  }
});

test('opposite sides and missing blocks never connect, and leaving clears the old batch', () => {
  const group = new THREE.Group();
  const wires = createTelephoneWires(group, () => {}, BLOCK);
  const add = (x, z, roof) => wires.mount({ x, z, roof, height: 8.4 }, false);
  const lines = group.children[0];
  add(10, 42.11, 1);
  add(20, BLOCK - 42.11, 0);
  add(2 * BLOCK - 35, 44.56, 1);
  wires.finish();
  assert.equal(lines.geometry.drawRange.count, 0);
  assert.equal(lines.visible, false);

  for (const x of [24, 4, 14]) add(x, 44.56, 1);
  wires.finish();
  const { position } = lines.geometry.attributes;
  assert.equal(lines.visible, true);
  const supports = new Set();
  for (let i = 0; i < lines.geometry.drawRange.count; i++) {
    if (position.getY(i) > 8.47) supports.add(position.getX(i));
  }
  assert.deepEqual([...supports], [4, 14, 24]);
  wires.finish();
  assert.equal(lines.geometry.drawRange.count, 0);
  assert.equal(lines.visible, false);
});

test('all telephone arms project toward their curb without entering a building or flagpole', () => {
  const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
  const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  let beam;
  const wires = createTelephoneWires(new THREE.Group(), (x, y, z, w, h, d) => {
    if (d > 2 && h === .17) beam = { x, y, z, w, d };
  }, BLOCK);
  let count = 0;
  for (const tile of plan.tiles.values()) {
    for (const pole of tile.posts) {
      if (pole.type !== 8) continue;
      const [u, v] = postSides[pole.roof];
      assert.equal(pole.height, u ? 9.6 : 8.4);
      beam = null;
      wires.mount(pole, false, tile.flags);
      const { x, z, w, d } = beam;
      close((x - pole.x)*u + (z - pole.z)*v, d/2);
      const rx = (u ? d : w)/2, rz = (v ? d : w)/2;
      for (const b of tile.buildings) {
        assert.ok(Math.abs(x - b.x) >= b.w/2 + rx || Math.abs(z - b.z) >= b.d/2 + rz);
      }
      for (const f of tile.flags) {
        assert.ok(Math.abs(x - f.x) >= .0675 + rx || Math.abs(z - f.z) >= .0675 + rz);
      }
      count++;
    }
    wires.finish();
  }
  assert.equal(count, 36714);
});
