import assert from 'node:assert/strict';
import test from 'node:test';
import { Color, Group, Matrix4 } from 'three';
import { createObjexxProps } from '../src/objexx-props.js';
import { vanContact } from '../src/supervan.js';

function setup() {
  const group = new Group(), boxes = [], sounds = [];
  const props = createObjexxProps(group, boxes, id => sounds.push(id));
  props.lamp(9.82, -109.4, -1, 0x2984ba);
  props.intersection(0, -120);
  props.bench(42, -94);
  props.bench(-42, -94, Math.PI);
  props.finish();
  return { boxes, sounds, props, mesh: name => group.getObjectByName(name) };
}

function strike(props, box, speed, offset = 0) {
  const position = { x: box.x + offset, z: box.z - 4.55 };
  const van = { heading: 0, root: { position }, speed };
  return props.hit(box, van, vanContact(position, 0, box));
}

function read(mesh, index) {
  const transform = new Matrix4(), color = new Color();
  mesh.getMatrixAt(index, transform);
  mesh.getColorAt(index, color);
  return { transform, color: color.getHex() };
}

test('approaches have opposing lights, amber and all-red clearance, with every post off the lanes', () => {
  const { props, mesh, boxes } = setup();
  const lights = mesh('Traffic lenses');
  assert.equal(lights.count, 12);
  for (const box of boxes.slice(0, 5)) {
    assert.ok(Math.abs(box.x) - box.halfX > 8 && Math.abs(box.z + 120) - box.halfZ > 6.5);
    assert.equal(box.placeId, 'city');
  }
  function active() {
    return Array.from({ length: 4 }, (_, n) => [0xff3827, 0xffbd24, 0x42f98a]
      .findIndex((color, i) => read(lights, n*3 + i).color === color));
  }
  assert.deepEqual(active(), [2, 0, 2, 0]);
  props.step(9);
  assert.deepEqual(active(), [1, 0, 1, 0]);
  props.step(2);
  assert.deepEqual(active(), [0, 0, 0, 0]);
  props.step(1);
  assert.deepEqual(active(), [0, 2, 0, 2]);
});

test('lamps and traffic lights spark, go dark, fall and leave no upright collider or relit lens', () => {
  for (const index of [0, 1]) {
    const { props, mesh, boxes, sounds } = setup();
    const box = boxes[index], lights = mesh(index ? 'Traffic lenses' : 'Streetlight bulbs');
    const sparks = mesh('Streetlight sparks');
    const before = read(lights, 0);
    assert.equal(strike(props, box, 7), false);
    assert.ok(boxes.includes(box));
    assert.deepEqual(read(lights, 0), before);
    assert.ok(strike(props, box, 24));
    assert.ok(!boxes.includes(box) && sparks.visible);
    assert.equal(strike(props, box, 24), false);
    assert.deepEqual(sounds, ['zap']);
    for (let n = 0; n < 180; n++) props.step(1/60);
    assert.ok(!sparks.visible);
    const fallen = read(lights, 0);
    assert.ok(fallen.transform.elements[13] < 1);
    props.step(12);
    assert.deepEqual(read(lights, 0), fallen);
    for (let i = 0; i < (index ? 3 : 1); i++) assert.equal(read(lights, i).color, 0x382f3b);
    if (index) assert.equal(read(lights, 5).color, 0x42f98a);
  }
});

test('bench seats face the slats, retire on impact and the collision footprint travels with the bench', () => {
  for (const fps of [30, 60, 144]) {
    const { props, boxes, sounds, mesh } = setup();
    const [site, other] = props.plazas;
    const box = boxes.find(b => b.type === 'bench');
    assert.equal(site.seats.length, 2);
    assert.ok(site.seats.every(s => s.z > site.z && s.cushion === .9));
    assert.ok(other.seats.every(s => s.z < other.z && s.yaw === Math.PI));
    assert.equal(strike(props, box, 1), false);
    assert.equal(props.plazas.length, 2);
    assert.ok(strike(props, box, 22, .7));
    assert.deepEqual(props.plazas, [other]);
    assert.deepEqual(sounds, ['bonk']);
    for (let i = 0; i < fps * 4; i++) props.step(1/fps);
    assert.ok(box.z > site.z + 6 && Math.abs(box.rotation) > 1);
    assert.ok(box.height < 1.3 && box.halfZ > .8);
    assert.ok(!vanContact(site, 0, box));
    assert.ok(vanContact(box, 0, box) && boxes.includes(box));
    const meshVersion = mesh('Street fixtures').instanceMatrix.version;
    props.step(.2);
    assert.equal(mesh('Street fixtures').instanceMatrix.version, meshVersion);
    assert.ok(strike(props, box, 17));
    assert.deepEqual(sounds, ['bonk', 'bonk']);
  }
});

test('a loose bench rebounds from a building and remains inside the city', () => {
  const { props, boxes } = setup();
  const bench = boxes.find(b => b.type === 'bench');
  const wall = { mode: 'outside', placeId: 'city', x: bench.x, z: bench.z + 4, halfX: 8, halfZ: .3 };
  boxes.push(wall);
  const bounds = { minX: 30, maxX: 50, minZ: bench.z - 3, maxZ: bench.z + 8 };
  assert.ok(strike(props, bench, 40));
  let peak = bench.z;
  for (let i = 0; i < 240; i++) {
    props.step(1/60, bounds);
    assert.ok(!vanContact(bench, bench.rotation, wall, bench.halfX, bench.halfZ));
    assert.ok(bench.z - bench.halfZ >= bounds.minZ - 1e-6);
    peak = Math.max(peak, bench.z);
  }
  assert.ok(bench.z < peak - 1);
});
