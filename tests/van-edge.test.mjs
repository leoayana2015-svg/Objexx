import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { poolAt, poolEdge } from '../src/pool-physics.js';
import { riverAt } from '../src/river-physics.js';
import { vanRearAxle, vanWheelBase } from '../src/supervan.js';
import { fitEdgeSuspension, supportVanAtEdge, vanEdgePose } from '../src/van-edge.js';
import { floatVan, stepFloat } from '../src/van-float.js';
import { startVanSink, vanSinkPose } from '../src/van-sink.js';
import { createVanWaterline } from '../src/van-waterline.js';
import { readYoylePlan } from '../src/yoyle-plan.js';

const pool = { x: 0, z: 20, w: 60, d: 50 };
const waterAt = p => poolEdge(pool, p).distance > 0 ? pool : null;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} differs from ${b}`);

function rig(pink) {
  const root = new Group(), wheelRigs = [];
  for (const front of [true, false]) for (const centerX of [1.552, -1.552]) {
    const steeringPivot = new Group();
    steeringPivot.position.set(centerX, .579, vanRearAxle(pink) + (front ? vanWheelBase(pink) : 0));
    root.add(steeringPivot);
    wheelRigs.push({ front, centerX, steeringPivot });
  }
  return { root, pink, wheelRigs, visualRoot: root };
}

test('both wheelbases pitch or bank toward the open water before their centers reach the rim', () => {
  for (const pink of [false, true]) {
    const { root } = rig(pink);
    for (const [heading, pitch, roll] of [[0, 1, 0], [Math.PI, -1, 0], [Math.PI/2, 0, 1], [-Math.PI/2, 0, -1]]) {
      let previous = .08;
      for (let i = 0; i < 80; i++) {
        root.position.z = -4 + i * .05;
        supportVanAtEdge(root, heading, pink, waterAt);
        assert.ok(root.position.y <= previous + 1e-8 && previous - root.position.y < .04);
        previous = root.position.y;
      }
      assert.ok(root.rotation.x * pitch + root.rotation.z * roll > .14);
      close(root.rotation.x * roll - root.rotation.z * pitch, 0);
      close(root.rotation.y, heading);
      assert.equal(waterAt(root.position), null);
    }
  }
});

test('tire drag starts only after the tire drops to the waterline', () => {
  for (const pink of [false, true]) {
    const front = vanRearAxle(pink) + vanWheelBase(pink);
    const at = depth => vanEdgePose({ x: 0, z: depth - front }, 0, pink, waterAt);
    assert.ok(at(.2).pitch > 0);
    assert.equal(at(.2).drag, 0);
    assert.ok(at(.8).drag > 0 && at(1.1).drag > at(.8).drag);
  }
});

test('one overhanging corner compresses opposite springs while three tires stay planted', () => {
  const water = createVanWaterline();
  for (const pink of [false, true]) for (const heading of [Math.PI/4, -Math.PI/4]) {
    const van = rig(pink);
    van.root.position.z = -1.25;
    const pose = supportVanAtEdge(van.root, heading, pink, waterAt);
    assert.ok(pose.pitch > .03 && pose.roll * Math.sign(heading) > .05);
    fitEdgeSuspension(van);
    water.update(van);
    assert.equal(water.uniforms.cabinInWater.value, true);
    let supported = 0;
    for (const { steeringPivot } of van.wheelRigs) {
      const p = steeringPivot.getWorldPosition(new Vector3());
      if (waterAt(p)) assert.ok(p.y - .579 < -.25);
      else {
        close(p.y - .579, .08);
        supported++;
      }
    }
    assert.equal(supported, 3);
    van.root.position.z = -5;
    assert.equal(supportVanAtEdge(van.root, heading, pink, waterAt), null);
    fitEdgeSuspension(van);
    water.update(van);
    assert.equal(water.uniforms.cabinInWater.value, false);
    for (const wheel of van.wheelRigs) close(wheel.steeringPivot.position.y, .579);
    assert.deepEqual([van.root.position.y, van.root.rotation.x, van.root.rotation.z], [.08, 0, 0]);
  }
});

test('the sink and float simulations start from the tilted chassis in either gear', () => {
  for (const speed of [6, -6]) for (const angle of [0, .8, 1.4]) {
    const p = { x: 0, z: .01 };
    const heading = angle + (speed < 0 ? Math.PI : 0);
    const edge = vanEdgePose(p, heading, false, waterAt);
    const sink = vanSinkPose(startVanSink(pool, p, heading, speed, false, edge), 0);
    assert.deepEqual([sink.y, sink.pitch, sink.roll], [edge.height, edge.pitch, edge.roll]);
    const short = vanEdgePose(p, heading, true, waterAt);
    const f = floatVan(pool, heading, speed, short);
    assert.deepEqual([f.height, f.pitch, f.roll], [short.height, short.pitch, short.roll]);
  }
});

test('the pink van stays inclined as its leading wheels reach the tiles and drives out smoothly', () => {
  for (const throttle of [1, -1]) for (const fps of [30, 120]) {
    const p = { x: 0, z: 10 };
    const f = floatVan(pool, throttle > 0 ? Math.PI : 0, throttle * 5);
    let landed = false;
    for (let i = 0; !landed && i < 4 * fps; i++) {
      const prior = f.pitch;
      landed = stepFloat(f, p, throttle, 0, 1/fps);
      if (p.z < 1) assert.ok(f.pitch * throttle < -.13 && Math.abs(f.pitch - prior) < .12);
    }
    assert.ok(landed);
    const pose = vanEdgePose(p, f.heading, true, waterAt);
    close(pose.pitch, f.pitch);
    close(pose.height, f.height);
  }
});

test('bridge decks stay level and an exposed river bank tips the van toward the water', () => {
  const bytes = readFileSync(new URL('../public/assets/yoyle/city.bin', import.meta.url));
  const plan = readYoylePlan(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  const sample = p => poolAt(plan, p) || riverAt(plan, p);
  for (const bridge of plan.crossings) {
    assert.equal(vanEdgePose(bridge, bridge.vertical ? 0 : Math.PI/2, false, sample), null);
  }
  const bank = plan.banks[0];
  const p = { x: bank.x - bank.w/2 - .5, z: bank.z };
  assert.equal(sample(p), undefined);
  assert.ok(vanEdgePose(p, Math.PI/2, false, sample).pitch > .1);
});
