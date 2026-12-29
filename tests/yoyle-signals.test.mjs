import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createStreetSignals } from '../src/yoyle-signals.js';
import { createShortCircuit } from '../src/short-circuit.js';
import { vanContact } from '../src/supervan.js';

const cube = new THREE.BoxGeometry();
const matrix = (batch, index) => {
  const result = new THREE.Matrix4();
  batch.getMatrixAt(index, result);
  return result;
};
const color = (batch, index) => {
  const result = new THREE.Color();
  batch.getColorAt(index, result);
  return result.getHex();
};
const bottom = m => m.elements[13] - (Math.abs(m.elements[1]) + Math.abs(m.elements[5]) + Math.abs(m.elements[9])) / 2;

function site(type = 6) {
  const post = { type, x: 123, z: -84, halfX: .085, halfZ: .085 };
  const phone = { type: 8, x: 128, z: -84 };
  const other = { ...post, z: -93 };
  const solids = [post, phone, other];
  const nearby = [...solids];
  const batches = {
    metal: new THREE.InstancedMesh(cube, new THREE.MeshLambertMaterial(), 4),
    lens: new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial(), 2),
  };
  const signals = createStreetSignals(nearby, key => batches[key]);
  function draw(p, index) {
    const slots = [];
    function part(key, i, y, z, w, h, d, tint) {
      const m = new THREE.Matrix4().makeScale(w, h, d).setPosition(p.x, y, p.z + z);
      batches[key].setMatrixAt(i, m);
      batches[key].setColorAt(i, new THREE.Color(tint));
      slots.push({ key, index: i });
    }
    part('metal', index*2, 2.45, 0, .17, 4.9, .17, 0x3c3946);
    if (p.type === 6) {
      part('metal', index*2+1, 4.85, 0, .85, 2, .63, 0x45364b);
      part('lens', index, 5.41, .42, .4, .4, .18, 0xf94838);
    } else {
      part('metal', index*2+1, 5.2, 1.32, .66, .16, .92, 0x473f50);
      part('lens', index, 5.05, 1.32, .55, .16, .72, 0xffe4a7);
    }
    signals.bind(p, slots, solids);
  }
  draw(post, 0);
  draw(other, 1);
  const hit = vanContact({ x: post.x, z: post.z - 4.5 }, 0, post);
  return { signals, post, phone, other, solids, nearby, draw, hit, ...batches };
}

test('light taps, tangential brushes, departing vehicles and phone poles stay intact', () => {
  const { signals, post, phone, nearby, solids, hit, lens } = site();
  for (const van of [{ speed: 8, heading: 0 }, { speed: 36, heading: 1.5 }, { speed: -30, heading: 0 }]) {
    assert.equal(signals.hit(post, van, hit), false);
  }
  assert.equal(signals.hit(phone, { speed: 40, heading: 0 }, hit), false);
  assert.equal(color(lens, 0), 0xf94838);
  assert.equal(signals.broken(post), false);
  assert.deepEqual(nearby, solids);
  assert.equal(nearby.length, 3);
});

test('the struck signal or streetlight goes dark immediately, bounces and rests on the pavement', () => {
  for (const type of [6, 7]) for (const fps of [15, 60, 144]) {
    const { signals, post, phone, other, nearby, solids, hit, metal, lens } = site(type);
    const van = { speed: 25, heading: 0 };
    const lit = color(lens, 0), adjacent = matrix(lens, 1);
    assert.ok(signals.hit(post, van, hit));
    assert.equal(signals.hit(post, van, hit), false);
    assert.ok(van.speed > 20 && van.speed < 25);
    assert.deepEqual(nearby, [phone, other]);
    assert.deepEqual(solids, nearby);
    assert.equal(color(lens, 0), 0x382f3b);
    let rebound = false, last = Infinity;
    for (let frame = 0; frame < fps * 3; frame++) {
      signals.step(1 / fps);
      const head = matrix(metal, 1);
      if (head.elements[13] > last + .001) rebound = true;
      last = head.elements[13];
      assert.ok(bottom(head) >= -1e-5 && bottom(matrix(lens, 0)) >= -1e-5);
    }
    assert.ok(rebound);
    assert.ok(matrix(metal, 1).elements[14] > post.z + 4);
    assert.ok(Math.abs(Math.min(bottom(matrix(metal, 1)), bottom(matrix(lens, 0)))) < 1e-5);
    assert.equal(color(lens, 1), lit);
    assert.deepEqual(matrix(lens, 1), adjacent);
    const version = metal.instanceMatrix.version;
    signals.step(.1);
    assert.equal(metal.instanceMatrix.version, version);
  }
});

test('a reversed impact falls away from the van and survives district slot reuse during and after the fall', () => {
  const { signals, post, other, lens, draw, solids } = site();
  const hit = vanContact({ x: post.x, z: post.z + 4.5 }, 0, post);
  assert.ok(signals.hit(post, { speed: -13, heading: 0 }, hit));
  signals.step(.2);
  const falling = matrix(lens, 0);
  assert.ok(falling.elements[14] < post.z);
  signals.clearSlots();
  draw(other, 0);
  draw(post, 1);
  assert.deepEqual(matrix(lens, 1), falling);
  signals.clearSlots();
  draw(other, 1);
  const upright = matrix(lens, 1);
  signals.step(3);
  assert.deepEqual(matrix(lens, 1), upright);
  assert.equal(color(lens, 1), 0xf94838);
  draw(post, 0);
  assert.ok(matrix(lens, 0).elements[14] < post.z - 5);
  assert.equal(color(lens, 0), 0x382f3b);
  assert.ok(!solids.includes(post));
});

test('the sheared foot slides off either side of the bumper without passing through the hood', () => {
  for (const fps of [15, 60, 144]) for (const speed of [10, 25, 42]) for (const offset of [-.5, .5]) {
    const { signals, post, metal, hit } = site();
    const center = { x: post.x + offset, z: post.z - 4.5 };
    const van = { speed, heading: 0, occupied: true, root: { position: center } };
    assert.ok(signals.hit(post, van, hit));
    for (let frame = 0; frame < fps; frame++) {
      signals.step(1 / fps);
      center.z += van.speed / fps;
      const m = matrix(metal, 0).elements;
      for (const t of [-.5, -.25, 0, .25, .5]) {
        const segment = { x: m[12] + t*m[4], z: m[14] + t*m[6], halfX: .085, halfZ: .085 };
        assert.ok(!vanContact(center, 0, segment));
      }
    }
    const foot = matrix(metal, 0).elements;
    assert.ok((foot[12] - post.x) * Math.sign(offset) < -2.3);
  }
});

test('nearby strikes share one bounded spark batch that hides when the last spark fades', () => {
  const group = new THREE.Group();
  const effect = createShortCircuit(group);
  const batch = group.children[0];
  assert.equal(batch.visible, false);
  for (let i = 0; i < 5; i++) effect.strike({ x: i, z: 0, height: 5.5 });
  assert.equal(batch.visible, true);
  assert.equal(group.children.length, 1);
  assert.equal(batch.count, batch.instanceMatrix.count);
  effect.step(.6);
  assert.equal(batch.visible, false);
  assert.equal(batch.count, 0);
  effect.strike({ x: 23, z: -3, height: 5.5 });
  assert.ok(batch.count > 0);
  assert.equal(matrix(batch, 0).elements[12], 23);
});
