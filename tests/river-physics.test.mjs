import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readYoylePlan } from '../src/yoyle-plan.js';
import { RIVER_FLOOR_Y, riverAt } from '../src/river-physics.js';
import { FLOOR_Y, enterPool, stepSwimmer, poolEdge, WATER_Y } from '../src/pool-physics.js';
import { floatVan, stepFloat } from '../src/van-float.js';
import { startVanSink, vanSinkPose } from '../src/van-sink.js';

const plan = readYoylePlan(readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url)).buffer);

test('all eight bridge decks stay dry and a diver can pass underneath and surface beyond each one', () => {
  assert.equal(plan.crossings.length, 8);
  for (const bridge of plan.crossings) {
    assert.equal(riverAt(plan, bridge), undefined);
    const axis = bridge.vertical ? 'x' : 'z', direction = bridge.vertical ? 1 : -1;
    const p = { x: bridge.x, y: 0, z: bridge.z };
    p[axis] -= direction * 17;
    const swim = enterPool(riverAt(plan, p), -2);
    assert.ok(!swim.ladder && !swim.ropes);
    const v = { x: 0, z: 0 };
    let crossed = false;
    for (let i=0; i<370; i++) {
      const distance = direction*(p[axis]-bridge[axis]);
      v[axis] = i<60 ? 0 : direction*4.5;
      p[axis] += v[axis]/60;
      stepSwimmer(swim, p, v, { dive: distance < 0 }, WATER_Y, 1/60);
      if (Math.abs(distance) < 7.5) {
        assert.ok(swim.pool.deep && p.y < -2.9);
        crossed = true;
      }
    }
    assert.ok(crossed && direction*(p[axis]-bridge[axis]) > 15);
    assert.ok(!swim.diving && swim.wet && !swim.climb && p.y > -2);
  }
});

test('a floating van follows the bend without a hidden bank between river sections', () => {
  const [north, east] = plan.water;
  const p = { x: north.x, z: east.z+110 };
  const f = floatVan(riverAt(plan,p), 0, 0);
  for (let i=0; i<3900; i++) assert.equal(stepFloat(f, p, 0, 0, 1/30), false);
  assert.ok(p.x > north.x+110 && p.z < east.z+70);
  assert.ok(f.pool.river && !f.pool.vertical);
  assert.ok(f.height < -.9 && f.height > -1.6);
});

test('a pink van stays buoyant in a small pool in either gear and can drive back onto the rim', () => {
  const pool = plan.parks.filter(p=>p.pool).sort((a,b)=>a.w*a.d-b.w*b.d)[0];
  for (const [speed, fps] of [[42,30], [21,60], [-10,120]]) {
    const p = {x:pool.x, z:pool.z - Math.sign(speed)*(pool.d*.4-.1)};
    const f = floatVan(pool,0,speed);
    for (let i=0; i<12*fps; i++) {
      assert.equal(stepFloat(f,p,0,0,1/fps),false);
      assert.ok(poolEdge(pool,p).distance>0 && f.height > -2.5);
    }
    assert.ok(f.height < -1 && Math.abs(f.pitch) < .1);
    let ashore = false;
    for (let i=0; i<10*fps && !ashore; i++) ashore=stepFloat(f,p,1,0,1/fps);
    assert.ok(ashore && p.z >= pool.z + pool.d*.4);
  }
});

test('swimmers hugging both walls at every bridge can release dive, surface and climb out', () => {
  for (const bridge of plan.crossings) for (const side of [-1, 1]) for (const sense of [-1, 1]) {
    const along = bridge.vertical ? 'x' : 'z', across = bridge.vertical ? 'z' : 'x';
    const p = { x: bridge.x, y: 0, z: bridge.z };
    p[along] -= sense * 16;
    p[across] += side * (bridge.width / 2 - .62);
    const state = enterPool(riverAt(plan, p), -2);
    let passed = false, climbed = false;
    for (let frame=0;frame<840;frame++) {
      const v = { x:0, z:0 };
      const travel = sense * (p[along]-bridge[along]);
      if (frame >= 60 && travel < 13) v[along] = sense * 6;
      v[across] = side*1.2;
      p.x += v.x/60; p.z += v.z/60;
      if (stepSwimmer(state, p, v, {dive:travel < 0}, WATER_Y, 1/60)) {
        climbed = true;
        break;
      }
      if (Math.abs(travel) < 7.5) {
        assert.ok(state.diving && state.y < -2.9);
        passed = true;
      }
    }
    assert.ok(passed && climbed, JSON.stringify({bridge,side,sense,p}));
    assert.ok(Math.abs(p[across]-bridge[across]) > bridge.width/2);
  }
});

test('holding rise under a bridge clears the nearer edge even against the current', () => {
  for (const b of plan.crossings) for (const side of [-1, 1]) {
    const axis = b.vertical ? 'x' : 'z';
    const p = { x:b.x, y:-7.56, z:b.z };
    p[axis] += side*2;
    const swim = enterPool(riverAt(plan, p, true), 0);
    Object.assign(swim, { y:p.y, wet:true, vy:0 });
    for (let frame = 0; frame < 90; frame++) {
      stepSwimmer(swim, p, {x:0,z:0}, {dive:true, rise:true}, WATER_Y, 1/30);
      if (Math.abs(p[axis]-b[axis]) < 7.8) assert.ok(swim.underBridge && p.y < -2.96);
    }
    assert.ok(!swim.underBridge && !swim.diving && p.y > -1.7);
    assert.ok((p[axis]-b[axis])*side > 7.8);
  }
});

test('the river floor matches diving and sinking depths, with unchanged pool depth', () => {
  const p = { x:plan.water[0].x, y:0, z:plan.water[0].z+50 };
  const pool = riverAt(plan,p);
  const swim = enterPool(pool,-2);
  const sinking = startVanSink(pool,p,0,14);
  for (let i=0; i<200; i++) stepSwimmer(swim,p,{x:0,z:0},{dive:true},WATER_Y,1/60);
  const pose = vanSinkPose(sinking, 8);
  assert.equal(FLOOR_Y, -4.2);
  assert.ok(p.y > RIVER_FLOOR_Y && p.y < RIVER_FLOOR_Y + .6);
  assert.ok(pose.y >= RIVER_FLOOR_Y && pose.y < RIVER_FLOOR_Y + .1);
  assert.ok(pose.y + 3.7 < WATER_Y - 3);
});
