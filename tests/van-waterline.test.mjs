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
    assert.equal(water.uniforms.floating.value, false);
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
  assert.equal(shader.uniforms.floating.value, true);
  assert.equal(shader.uniforms.worldToCabin.value.elements[12], -14);
  water.update({ pink: true, floating: false });
  assert.equal(shader.uniforms.floating.value, false);
});
