import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { SUPERVAN_EYE_HEIGHT } from '../src/van-doors.js';
import { createLiveGlass } from '../src/van-windows.js';

function view() {
  const glass = createLiveGlass();
  const passenger = new PerspectiveCamera(76, 1.6, .1, 120);
  passenger.position.y = SUPERVAN_EYE_HEIGHT;
  const renderer = {
    shadowMap: { enabled: true },
    target: null, passes: 0,
    getDrawingBufferSize: size => size.set(1600, 1000),
    getRenderTarget() { return this.target; },
    setRenderTarget(target) { this.target = target; },
    render(scene, camera) {
      this.passes++;
      assert.equal(this.shadowMap.enabled, false);
      assert.equal(this.target.texture, glass.material.uniforms.street.value);
      this.camera = camera;
    },
  };
  return { glass, passenger, renderer };
}

const direction = camera => camera.getWorldDirection(new Vector3());
const close = (actual, expected) => assert.ok(actual.distanceTo(new Vector3(...expected)) < 1e-6);

test('every pane shares one view that follows the Supervan and preserves the passenger look direction', () => {
  const { glass, passenger, renderer } = view();
  glass.render(renderer, null, passenger, { x: 10, z: 30, heading: 0 });
  assert.equal(renderer.passes, 1);
  close(direction(renderer.camera), [0, 0, 1]);
  close(renderer.camera.position, [10, 2.25, 30]);

  glass.render(renderer, null, passenger, { x: 22, z: 37, heading: Math.PI/2 });
  assert.equal(renderer.passes, 2);
  close(direction(renderer.camera), [1, 0, 0]);
  close(renderer.camera.position, [22, 2.25, 37]);

  passenger.rotation.y = Math.PI/2;
  glass.render(renderer, null, passenger, { x: 22, z: 37, heading: Math.PI/2 });
  close(direction(renderer.camera), [0, 0, -1]);
  close(direction(passenger), [-1, 0, 0]);
  assert.equal(renderer.camera.aspect, passenger.aspect);
  assert.equal(renderer.camera.fov, passenger.fov);
});

test('walking shifts the outside view within the vehicle and a failed pass restores renderer settings', () => {
  const { glass, passenger, renderer } = view();
  passenger.position.set(3.9, SUPERVAN_EYE_HEIGHT, 8.8);
  const van = { x: 2, z: -4, heading: 0 };
  glass.render(renderer, null, passenger, van);
  const { x, z } = renderer.camera.position;
  assert.ok(x < van.x && x > van.x - 2.3);
  assert.ok(z < van.z && z > van.z - 4.55);
  close(passenger.position, [3.9, SUPERVAN_EYE_HEIGHT, 8.8]);
  assert.equal(renderer.target, null);
  assert.equal(renderer.shadowMap.enabled, true);
  const previous = {};
  renderer.target = previous;
  renderer.shadowMap.enabled = false;
  renderer.render = () => { throw new Error('interrupted'); };
  assert.throws(() => glass.render(renderer, null, passenger, van), /interrupted/);
  assert.equal(renderer.target, previous);
  assert.equal(renderer.shadowMap.enabled, false);
});

test('the street tilts with the rolling chassis while the passenger camera stays local', () => {
  const { glass, passenger, renderer } = view();
  const original = passenger.quaternion.clone();
  for (const roll of [-1.37, .1, 1.37]) {
    passenger.position.x = 4;
    glass.render(renderer, null, passenger, { x: 3, z: 5, heading: 0, roll });
    const up = new Vector3(0,1,0).applyQuaternion(renderer.camera.quaternion);
    close(up, [-Math.sin(roll), Math.cos(roll), 0]);
    assert.ok(renderer.camera.position.y > .3);
    assert.ok(passenger.quaternion.equals(original));
  }
});
