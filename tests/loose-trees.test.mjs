import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createTreeBonk, createTreeField, releaseInstances, resolveTreeWalker } from '../src/loose-trees.js';
import { vanContact } from '../src/supervan.js';

const bounds = { minX: -200, maxX: 200, minZ: -200, maxZ: 200 };

function setup(dimensions = [.24, 5.65, 2.8]) {
  const boxes = [];
  const trees = createTreeField(boxes, 'city');
  const scene = new THREE.Group(), model = new THREE.Group();
  scene.add(model);
  const van = { occupied: true, speed: 28, heading: 0, root: new THREE.Group(),
    collisionHalfWidth: 2.3, collisionHalfLength: 4.55 };
  const player = { velocity: new THREE.Vector3(), root: new THREE.Group() };
  trees.plant(0, 0, ...dimensions, () => model);
  const hit = () => boxes[0].tree(van, vanContact(van.root.position, van.heading, boxes[0]));
  const step = (frames = 1, fps = 60) => {
    for (let i = 0; i < frames; i++) trees.step(1 / fps, van, player, boxes, bounds);
  };
  return { boxes, trees, van, player, hit, step, model };
}

test('a low-speed bump keeps the trunk solid and a fast sideswipe uproots it', () => {
  const { boxes, trees, van, hit, step, model } = setup();
  van.root.position.set(2.48, 0, -4.35);
  van.speed = 6;
  assert.equal(hit(), false);
  assert.equal(boxes.length, 1);
  assert.equal(trees.count, 0);
  van.speed = 27;
  assert.ok(hit());
  assert.ok(van.speed > 20 && van.speed < 27);
  assert.ok(trees.gone(0, 0));
  assert.equal(boxes.length, 0);
  van.speed = 0;
  step(25);
  assert.ok(model.position.x < -1 && model.position.z > 3 && model.position.y > 1);
  assert.ok(model.quaternion.angleTo(new THREE.Quaternion()) > .45);
});

test('trees tumble and bounce, settle on both ends and can be kicked or driven further', () => {
  for (const fps of [15, 60, 144]) {
    const { van, player, hit, step, model } = setup();
    van.root.position.set(0, 0, -4.5);
    assert.ok(hit());
    van.speed = 0;
    const crown = new THREE.Vector3();
    let touch = false, bounce = false;
    for (let i = 0; i < 5 * fps; i++) {
      step(1, fps);
      crown.set(0, 5.65, 0).applyQuaternion(model.quaternion).add(model.position);
      assert.ok(crown.y >= 2.79 && model.position.y >= 0);
      if (crown.y < 2.85) touch = true;
      if (touch && crown.y > 3) bounce = true;
    }
    assert.ok(bounce);
    const rest = model.position.clone();
    assert.ok(rest.y < .3 && crown.y < 2.85);
    step(fps, fps);
    assert.equal(model.position.distanceTo(rest), 0);
    van.occupied = false;
    player.root.position.copy(rest).setX(-.85);
    player.velocity.set(7, 0, 0);
    step(fps * 4, fps);
    assert.ok(model.position.x > rest.x + 3);
    const kicked = model.position.clone();
    van.root.position.copy(kicked).setY(0).sub(new THREE.Vector3(0, 0, 4.4));
    van.occupied = true;
    van.speed = 3;
    step(fps, fps);
    assert.ok(model.position.z > kicked.z + 1);
  }
});

test('releasing an instance preserves its city offset and color, leaving adjacent slots alone', () => {
  const city = new THREE.Group();
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 3);
  const original = new THREE.Matrix4().makeTranslation(4, 2.8, 5);
  for (let i = 0; i < 3; i++) {
    mesh.setMatrixAt(i, original);
    mesh.setColorAt(i, new THREE.Color(0x77bb99));
  }
  const tree = releaseInstances(city, 4, -115, [{index: 1}, {index: 2, shadow: true}], () => mesh, -120);
  tree.updateMatrixWorld();
  assert.equal(tree.children.length, 1);
  assert.equal(tree.children[0].material.color.getHex(), 0x77bb99);
  assert.ok(tree.children[0].getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3(4, 2.8, -115)) < .001);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 3; i++) {
    mesh.getMatrixAt(i, matrix);
    assert.equal(matrix.determinant(), i ? 0 : 1);
  }
});

test('bonks honor incoming speed and only repeat after the contact breaks', () => {
  let time = 0;
  const heard = [];
  const hit = createTreeBonk(speed => heard.push(speed), () => time);
  const a = {}, b = {};
  hit(a, -4);
  for (let i = 0; i < 30; i++) {
    time += 33;
    hit(a, 4);
    hit(b, 4);
  }
  assert.deepEqual(heard, [4]);
  time += 300;
  hit(b, .1);
  hit(a, 27);
  assert.deepEqual(heard, [4, 27]);
});

test('a trunk blocks the whole switch plate from every direction but leaves stay passable', () => {
  const { player } = setup();
  for (const radius of [.135, .198, .39, .5]) {
    const trunk = { x: 0, z: 0, halfX: radius, halfZ: radius };
    for (const id of ['pen', 'marker', 'liy']) for (let i = 0; i < 24; i++) {
      const yaw = Math.PI * i / 12;
      const { root, velocity } = player;
      player.characterId = id;
      root.rotation.y = yaw;
      const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      root.position.copy(forward).multiplyScalar(-2);
      velocity.copy(forward).multiplyScalar(10.8);
      resolveTreeWalker(trunk, player);
      assert.ok(Math.abs(velocity.length() - 10.8) < 1e-6);
      const hits = [];
      for (let n = 0; n < 18; n++) {
        root.position.addScaledVector(velocity, 1 / 30);
        resolveTreeWalker(trunk, player, (_, speed) => hits.push(speed));
        const overlap = id === 'liy'
          ? vanContact(root.position, yaw, trunk, .94, .75)
          : vanContact(root.position, 0, trunk, .48, .48);
        assert.equal(overlap, undefined);
      }
      assert.ok(hits.length && hits[0] > 1);
    }
  }
});

test('mature pines, broad crowns and thick trunks stay solid at top speed', () => {
  for (const dims of [[.306,6.54,4.16], [.295,8.2,3.96], [.46,3.45,1.7]]) {
    const { van, boxes, trees, hit } = setup(dims);
    van.root.position.z = -4.5;
    van.speed = 42;
    assert.equal(hit(), false);
    assert.equal(boxes.length, 1);
    assert.equal(trees.count, 0);
    assert.equal(trees.gone(0,0), false);
  }
});

test('the same hit and kick carry a sapling farther than a heavier loose tree', () => {
  function travel(dims) {
    const { van, player, hit, model, step } = setup(dims);
    van.root.position.z = -4.5;
    van.speed = 25;
    assert.ok(hit());
    const retained = van.speed;
    van.speed = 0;
    step(300);
    const thrown = model.position.z;
    van.occupied = false;
    player.root.position.copy(model.position).setY(0);
    player.root.position.x -= .6;
    player.velocity.x = 5;
    step(240);
    return { retained, thrown, kicked: model.position.x };
  }
  const light = travel([.14, 3, 1.8]), heavy = travel([.3, 5.5, 3.6]);
  assert.ok(light.retained > heavy.retained);
  assert.ok(light.thrown > heavy.thrown);
  assert.ok(heavy.kicked > 0 && light.kicked > heavy.kicked * 1.5);
});
