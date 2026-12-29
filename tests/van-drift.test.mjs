import assert from 'node:assert/strict';
import test from 'node:test';
import { Group } from 'three';
import { stepSteering, stepVanSpeed, stepVanTurn, vanWheelBase } from '../src/supervan.js';
import { createTireMarks } from '../src/tire-marks.js';

function drive({ speed = 32, pink = false, fps = 60 } = {}) {
  const van = { heading: 0, speed, wheelBase: vanWheelBase(pink), steeringVisual: 0, slip: 0 };
  function step(seconds, steer, handbrake, throttle = 1) {
    van.handbrake = handbrake;
    const steps = Math.round(seconds * fps) * Math.ceil(60 / fps);
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      van.speed = stepVanSpeed(van.speed, throttle, steer, dt, handbrake);
      van.steeringVisual = stepSteering(van.steeringVisual, steer, van.speed, van.wheelBase, dt);
      van.heading += stepVanTurn(van, dt);
    }
    return { ...van };
  }
  return step;
}

test('the handbrake can stop either gear and hold a van still against the throttle', () => {
  for (const speed of [-4, 0, 8]) {
    const step = drive({ speed });
    const stop = step(.5, -1, true);
    assert.equal(stop.speed, 0);
    assert.equal(stop.slip, 0);
    assert.equal(step(.5, 1, true, -1).speed, 0);
    assert.ok(step(.5, 0, false).speed > 0);
  }
});

test('only deliberate fast handbrake turns break rear traction', () => {
  for (const pink of [false, true]) {
    const normal = drive({ pink })(.5, 1, false);
    const slide = drive({ pink })(.5, 1, true);
    const opposite = drive({ pink })(.5, -1, true);
    assert.equal(normal.slip, 0);
    assert.equal(drive({ pink })(.5, .3, true).slip, 0);
    assert.equal(drive({ pink })(.5, 0, true).slip, 0);
    assert.ok(slide.speed < normal.speed);
    assert.ok(slide.slip < -.45 && slide.slip > -.67);
    assert.ok(slide.heading < normal.heading - .35);
    assert.equal(slide.slip, -opposite.slip);
    assert.equal(slide.heading, -opposite.heading);
  }
});

test('counter-steering works and release recovers grip gradually at different frame rates', () => {
  const baseline = drive()(.5, -1, true);
  for (const fps of [15, 30, 60, 144]) {
    const step = drive({ fps });
    const slide = step(.5, -1, true);
    assert.ok(Math.abs(slide.slip - baseline.slip) < .03);
    assert.ok(Math.abs(slide.heading - baseline.heading) < .05);
    const released = step(.125, 0, false);
    assert.ok(released.slip > .1 && released.slip < .3);
    assert.ok(released.heading >= slide.heading);
    assert.equal(step(1, 0, false).slip, 0);
    const counter = drive({ fps });
    counter(.5, -1, true);
    assert.ok(counter(.35, 1, true).slip < -.1);
  }
});

test('both tire marks share one buffer, fade on exit and never jump to another city', () => {
  const update = createTireMarks(), city = new Group(), root = new Group();
  city.add(root);
  const van = { root, heading: 0, slip: 0, rearAxleOffset: -3, speed: 22, occupied: true,
    wheelRigs: [{ centerX: -1.6 }, { centerX: 1.6 }, { front: true, centerX: 1.6 }] };
  const move = () => { root.position.z += .4; update(1 / 60, van); };
  move();
  assert.equal(city.children.length, 1);
  van.slip = .45;
  move();
  move();
  const marks = city.getObjectByName('Rear tire marks');
  const colors = marks.geometry.attributes.color;
  assert.ok(marks.visible && colors.getW(7) > 0 && colors.getW(8) === 0);
  for (let i = 0; i < 300; i++) move();
  assert.equal(marks.geometry.attributes.color, colors);
  van.occupied = false;
  for (let i = 0; i < 180; i++) move();
  assert.equal(marks.visible, false);
  new Group().add(root);
  move();
  assert.equal(marks.parent, null);
});
