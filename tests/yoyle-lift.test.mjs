import assert from 'node:assert/strict';
import test from 'node:test';
import { liftPose, RIDE_TIME } from '../src/yoyle-lift.js';

test('the Yoyle Needy car moves continuously between the landings with the doors closed', () => {
  for (const fps of [15, 60, 144]) {
    for (const down of [false, true]) {
      const start = down ? 162 : 0;
      let previous = liftPose(0, down, 162);
      assert.equal(previous.y, start);
      let openAtPlaza = false, openAtDeck = false;
      const speeds = [];
      for (let i = 1; i <= Math.ceil(RIDE_TIME * fps); i++) {
        const pose = liftPose(i / fps, down, 162);
        const speed = (pose.y - previous.y) * fps * (down ? -1 : 1);
        assert.ok(speed >= 0 && speed < 28);
        if (speed > 0) speeds.push(speed);
        if (pose.plaza > 0) assert.equal(pose.y, 0);
        if (pose.deck > 0) assert.equal(pose.y, 162);
        if (pose.plaza === 1) openAtPlaza = true;
        if (pose.deck === 1) openAtDeck = true;
        assert.ok(Math.abs(pose.z - previous.z) * fps < 7);
        previous = pose;
      }
      assert.ok(openAtPlaza && openAtDeck);
      assert.equal(previous.plaza + previous.deck, 0);
      assert.equal(previous.y, 162 - start);
      assert.ok(speeds[0] < 2 && speeds.at(-1) < 2 && Math.max(...speeds) > 25);
    }
  }
});

test('both directions cross the door threshold only after the panels open', () => {
  for (const down of [false, true]) {
    for (let i = 0; i <= RIDE_TIME * 60; i++) {
      const pose = liftPose(i / 60, down, 162);
      if (Math.abs(pose.z + 26.32) < .55) assert.equal(pose.plaza + pose.deck, 1);
    }
  }
});
