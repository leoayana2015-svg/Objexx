import assert from 'node:assert/strict';
import test from 'node:test';
import { Group } from 'three';
import { atRim, blockRim, fountainWalls, inFountain, oilBasin, stepOverRim } from '../src/fountain-basin.js';
import { enterPool, FLOOR_Y, poolEdge, stepSwimmer } from '../src/pool-physics.js';
import { vanContact, vanHalfLength } from '../src/supervan.js';
import { createVanWaterline } from '../src/van-waterline.js';
import { createFountain } from '../src/yoyle-fountain.js';

// Offset both axes to catch accidental use of model coordinates in world space.
const basin = oilBasin(104, -42);
const outer = basin.radius + basin.rim;
const point = (radius, angle) => ({
  x: basin.x + radius * Math.sin(angle), y: 0, z: basin.z + radius * Math.cos(angle),
});
const distance = p => Math.hypot(p.x - basin.x, p.z - basin.z);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' should be ' + b);

test('walking stops at the curved lip within interaction range, jumping clears it', () => {
  for (const angle of [0, Math.PI/4, -Math.PI/2, 5*Math.PI/4]) {
    const foot = point(outer + .1, angle);
    blockRim(basin, foot, 0, .55);
    near(distance(foot), outer + .55);
    assert.ok(atRim(basin, foot) && !inFountain(basin, foot));
    assert.ok(!atRim(basin, point(outer + 3, angle)));
    const jump = point(outer - .1, angle);
    blockRim(basin, jump, basin.lip + .1, .55);
    near(distance(jump), outer - .1);
    const inside = point(basin.radius - .1, angle);
    assert.ok(inFountain(basin, inside) && !atRim(basin, inside));
    const edge = poolEdge(basin, inside);
    near(edge.distance, .1);
    near(edge.x, Math.sin(angle));
    near(edge.z, Math.cos(angle));
  }
});

test('swimmers cannot enter the central column, even after landing at its exact center', () => {
  for (const angle of [0, Math.PI/4, -Math.PI/2]) {
    const p = point(angle ? basin.core - .1 : 0, angle);
    const state = enterPool(basin, -8);
    stepSwimmer(state, p, { x: 0, z: 0 }, { dive: true }, basin.surface, 1/60);
    assert.ok(distance(p) > basin.core + .5 && distance(p) < basin.core + 1);
  }
});

test('stepping in, diving and climbing out clear the lip on straight and diagonal approaches', () => {
  for (const fps of [30, 60, 144]) for (const push of [false, true]) for (const angle of [0, -Math.PI/4]) {
    const p = point(outer + .55, angle), state = enterPool(basin, 0);
    const velocity = { x: 0, z: 0 };
    const dt = 1 / fps;
    let crossedIn = false, crossedOut = false;
    function step(input = {}, speed = 0) {
      velocity.x = speed * Math.sin(angle);
      velocity.z = speed * Math.cos(angle);
      p.x += velocity.x * dt;
      p.z += velocity.z * dt;
      const done = stepSwimmer(state, p, velocity, input, basin.surface, dt);
      const r = distance(p);
      if (r >= basin.radius && r <= outer) {
        assert.ok(p.y >= basin.lip, 'feet must clear the stone lip');
        if (state.entry) crossedIn = true;
        if (state.climb) crossedOut = true;
      }
      return done;
    }
    assert.equal(state.ladder, null);
    assert.equal(state.ropes, null);
    stepOverRim(state, p);
    for (let i = 0; i < fps; i++) assert.equal(step(), false);
    assert.ok(crossedIn && !state.entry && state.wet && inFountain(basin, p));
    // Holding outwards underwater must not start a climb until the swimmer surfaces.
    for (let i = 0; i < 2*fps; i++) {
      assert.equal(step({ dive: true }, 4), false);
      assert.ok(!state.climb && distance(p) < basin.radius && p.y > FLOOR_Y);
    }
    assert.ok(state.diving && p.y < -3.6);
    if (!push) for (let i = 0; i < fps; i++) step({ rise: true });
    let done = false;
    for (let i = 0; i < 2*fps && !done; i++) {
      done = step({ climb: !push && i === 0 }, push && !state.climb ? 4 : 0);
    }
    assert.ok(crossedOut && done && !inFountain(basin, p) && distance(p) > outer + .55);
    near(p.y, 0);
    near((p.x - basin.x) / distance(p), Math.sin(angle));
    near((p.z - basin.z) / distance(p), Math.cos(angle));
  }
});

test('both vans contact the rim at seams but can pass the corners of its bounding square', () => {
  const walls = fountainWalls(basin);
  assert.ok(walls.length > 0 && walls.every(w => w.fountainWall));
  for (const pink of [true, false]) for (let i = 0; i < 2*walls.length; i++) {
    const angle = i * Math.PI / walls.length;
    const length = vanHalfLength(pink);
    const hit = gap => walls.some(w => vanContact(point(outer + gap + length, angle), angle + Math.PI, w, 2.3, length));
    assert.ok(hit(-.05));
    assert.ok(!hit(.15));
  }
});

test('a splash depresses the oil mesh at the same height the swimmer samples', () => {
  const group = new Group();
  const fountain = createFountain(group, basin, createVanWaterline());
  const oil = group.getObjectByName('Yoyle Oil');
  const vertices = oil.geometry.attributes.position;
  const i = Math.floor(vertices.count / 2);
  const p = { x: vertices.getX(i) + basin.x, y: basin.surface, z: vertices.getZ(i) + basin.z };
  const height = () => fountain.heightAt(basin, p.x, p.z);
  const before = height();
  near(oil.position.y + vertices.getY(i), before);
  fountain.touch(enterPool(basin, 0), p, { x: 0, z: 0 }, true, 1/60);
  fountain.update(1/60, p);
  assert.ok(height() < before - .08);
  near(oil.position.y + vertices.getY(i), height());
  assert.ok(group.getObjectByName('Oil splashes').count > 0);
});
