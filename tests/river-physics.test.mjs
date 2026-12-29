import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readYoylePlan } from '../src/yoyle-plan.js';
import { riverAt } from '../src/river-physics.js';
import { enterPool, stepSwimmer, poolEdge, WATER_Y } from '../src/pool-physics.js';
import { floatVan, stepFloat } from '../src/van-float.js';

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
