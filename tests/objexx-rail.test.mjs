import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Group, PerspectiveCamera } from 'three';
import { CITY_BOUNDS } from '../src/objexx-districts.js';
import { createObjexxRail } from '../src/objexx-rail.js';

function setup() {
  const city = new Group(), camera = new PerspectiveCamera(58, 16/9, .1, 240);
  const panels = [];
  const canvas = {
    getContext: () => ({
      fillRect() {}, save() {}, translate() {}, scale() {}, restore() {},
      measureText: s => ({ width: 52*s.length }),
      fillText: s => panels.push(s),
    }),
  };
  const rail = createObjexxRail(city, canvas);
  const west = rail.train.getObjectByName('West door leaves');
  const east = rail.train.getObjectByName('East door leaves');
  const steps = rail.train.getObjectByName('Retractable boarding steps');
  const signal = city.getObjectByName('West signal');
  return { rail, camera, panels, west, east, steps, signal };
}

test('all three coach doors are reachable from the sidewalk but the track stays fenced', () => {
  const { rail } = setup();
  const blocked = (x, z) => rail.colliders.some(box =>
    Math.abs(box.x - x) <= box.halfX + .55 && Math.abs(box.z - z) <= box.halfZ + .55);
  assert.equal(rail.doors.length, 3);
  for (const door of rail.doors) {
    assert.ok(door.z < CITY_BOUNDS.maxZ);
    for (let z=49; z<=door.z; z+=.25) assert.ok(!blocked(door.x, z));
    assert.ok(rail.canBoard(door));
    assert.ok(!rail.canBoard({ ...door, z: 69 }));
    assert.ok(!rail.canBoard({ ...door, z: 54 }));
  }
  for (let x=CITY_BOUNDS.minX; x<=CITY_BOUNDS.maxX; x+=.5) {
    assert.ok(!blocked(x, 46), 'the outer street remains usable');
    assert.ok(blocked(x, 64.3), 'no gap between the platform and fence at '+x);
  }
});

test('destination selection closes the doors and retracts the steps before the train leaves', () => {
  const { rail, camera, panels, west, east, steps } = setup();
  const door = rail.doors[0];
  assert.ok(!rail.depart('city', door));
  assert.ok(!rail.depart('yoyle', { x: door.x+6, z: door.z }));
  assert.ok(!rail.update(.5, camera));
  for (const [place, name] of [['yoyle', 'YOYLE CITY'], ['neighborhood', 'OBJEXX TEST PLACE']]) {
    assert.ok(rail.depart(place, door));
    assert.ok(rail.active && !rail.canBoard(door));
    assert.equal(panels.at(-1), name);
    assert.ok(!rail.depart('yoyle', door));
    const open = east.position.x;
    assert.ok(!rail.update(.5, camera));
    assert.ok(east.position.x > 0 && east.position.x < open);
    assert.equal(west.position.x, -east.position.x);
    assert.ok(!rail.update(.5, camera));
    assert.equal(east.position.x, 0);
    assert.equal(rail.train.position.x, door.x);
    assert.ok(!rail.update(.25, camera));
    assert.ok(steps.position.z > 1.5 && rail.train.position.x < door.x);
    rail.reset();
    assert.ok(!rail.active && rail.canBoard(door));
    assert.equal(panels.at(-1), 'ALL DESTINATIONS');
    assert.equal(steps.position.z, 0);
    assert.equal(east.position.x, open);
    assert.equal(rail.train.position.x, door.x);
  }
});

test('the camera follows a continuous westbound departure all the way into the tunnel', () => {
  for (const fps of [30, 60, 144]) {
    const { rail, camera, signal } = setup();
    const clear = signal.material.color.getHex();
    assert.ok(rail.depart('yoyle', rail.doors[1]));
    let last = rail.train.position.x, done = false, frames = 0;
    while (!done && frames < 6*fps) {
      done = rail.update(1/fps, camera);
      assert.ok(camera.position.toArray().every(Number.isFinite));
      assert.ok(camera.quaternion.toArray().every(Number.isFinite));
      assert.ok(rail.train.position.x <= last && last - rail.train.position.x <= 50/fps + 1e-6);
      last = rail.train.position.x;
      frames++;
    }
    assert.ok(done && Math.abs(frames-5*fps) <= 1);
    assert.ok(new Box3().setFromObject(rail.train).max.x < -204);
    assert.notEqual(signal.material.color.getHex(), clear);
    rail.reset();
    assert.equal(signal.material.color.getHex(), clear);
  }
});
