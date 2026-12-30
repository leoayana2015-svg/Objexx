import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { createVanWaterline, submergeLaneRopes } from '../src/van-waterline.js';

test('the dry area follows the floating pink cabin, including the parent pose and wave roll', () => {
  const water = createVanWaterline();
  const root = new THREE.Group();
  const visualRoot = new THREE.Group();
  root.add(visualRoot);
  root.position.set(250, -.7, -116);
  root.rotation.y = 1.6;
  visualRoot.rotation.set(.1, 0, -.12);
  const van = { visualRoot, pink: true, floating: true };
  const drop = (x, y, z) => visualRoot.localToWorld(new THREE.Vector3(x, y, z));
  water.update(van);
  const inside = drop(1, 1, -2);
  assert.equal(water.blocksSpray(inside), true);
  for (const outside of [drop(2, 1, 0), drop(0, 1, 3.2), drop(0, 4, 0), drop(0, 0, 0)]) {
    assert.equal(water.blocksSpray(outside), false);
  }
  root.position.x += 20;
  water.update(van);
  assert.equal(water.blocksSpray(inside), false);
  assert.equal(water.blocksSpray(drop(1, 1, -2)), true);
  for (const state of [{ pink: true, floating: false }, { pink: false, floating: true }]) {
    water.update(state);
    assert.equal(water.blocksSpray(drop(1, 1, -2)), false);
    assert.equal(water.uniforms.cabinInWater.value, false);
  }
});

test('the lane lines and wave shaders keep the same live transform across boarding and exit', () => {
  const water = createVanWaterline();
  const material = new THREE.MeshLambertMaterial();
  submergeLaneRopes(material, water);
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.lambert.vertexShader };
  material.onBeforeCompile(shader);
  assert.equal(shader.uniforms.worldToCabin, water.uniforms.worldToCabin);
  assert.match(shader.vertexShader, /transformed\.y -=/);
  const visualRoot = new THREE.Group();
  visualRoot.position.set(14, -.6, 5);
  water.update({ visualRoot, pink: true, floating: true });
  assert.equal(shader.uniforms.cabinInWater.value, true);
  assert.equal(shader.uniforms.worldToCabin.value.elements[12], -14);
  water.update({ pink: true, floating: false });
  assert.equal(shader.uniforms.cabinInWater.value, false);
});

test('the long Supervan excludes spray at both ends throughout a tilted sink and restores the water on recovery', () => {
  const water = createVanWaterline();
  const visualRoot = new THREE.Group();
  visualRoot.position.set(-87, -1, -92);
  visualRoot.rotation.set(-.21, 1.36, .06, 'YXZ');
  const van = { visualRoot, pink: false, sinking: {}, occupied: true };
  const drop = z => visualRoot.localToWorld(new THREE.Vector3(.7, 1.5, z));
  for (const occupied of [true, false]) {
    water.update({ ...van, occupied });
    assert.equal(water.uniforms.cabinInWater.value, true);
    assert.equal(water.uniforms.vanInset.value, 0);
    assert.equal(water.blocksSpray(drop(-4.23)), true);
    assert.equal(water.blocksSpray(drop(3.1)), true);
    assert.equal(water.blocksSpray(drop(4.7)), false);
  }
  water.update({ ...van, sinking: null });
  assert.equal(water.blocksSpray(drop(-4.23)), false);
});

test('remote sinking updates protect the shared cabin without stretching a local pink van', () => {
  const water = createVanWaterline();
  const visualRoot = new THREE.Group();
  visualRoot.position.set(0, -2.6, 0);
  const van = { visualRoot, pink: false, sinking: null };
  const rear = new THREE.Vector3(0, -1.2, -4);
  water.update(van, true);
  assert.equal(water.blocksSpray(rear), true);
  water.update({ ...van, pink: true }, true);
  assert.equal(water.uniforms.cabinInWater.value, false);
  water.update({ ...van, pink: true, floating: {} }, true);
  assert.equal(water.blocksSpray(rear), false);
  assert.equal(water.blocksSpray(new THREE.Vector3(0, -1.2, -2.9)), true);
});
