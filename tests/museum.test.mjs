import assert from 'node:assert/strict';
import test from 'node:test';
import { createMuseumMemory } from '../src/museum-memory.js';
import { stairHeight, stairs } from '../src/yoyle-museum-layout.js';

const museum = { x: -104, z: 104 };

test('the gallery stairs work in both directions and the vase aisle stays on the ground', () => {
  const pos = { x: museum.x + (stairs.left + stairs.right) / 2 };
  let height = 0;
  const count = stairs.steps * 2;
  for (let i = 0; i <= 2 * count; i++) {
    const fraction = 1 - Math.abs(1 - i / count);
    pos.z = museum.z + stairs.foot + (stairs.head - stairs.foot) * fraction;
    height = stairHeight(pos, museum, height, .55);
    assert.ok(Math.abs(height - stairs.rise * fraction) < 1e-6);
  }
  pos.x = museum.x + 10.71;
  pos.z = museum.z - 6.42;
  assert.equal(stairHeight(pos, museum, 0, .55), 0);
  assert.equal(stairHeight(pos, museum, stairs.rise, .55), stairs.rise);
});

test('a museum without the local films stays playable', () => {
  const absent = createMuseumMemory('', () => assert.fail('unexpected playback'), () => {});
  absent.update(1, museum, { root: { position: { x: museum.x + 10, y: 0, z: museum.z - 7 } } }, true);
  assert.equal(absent.playing, false);
});

test('hiding behind the vases plays one matching take each time you hide, even on the same visit', async (t) => {
  const pos = { x: museum.x + 10.71, y: 0, z: museum.z - 6.42 };
  const player = { root: { position: pos } };
  const videos = [];
  const prior = globalThis.document;
  t.after(() => {
    if (prior === undefined) delete globalThis.document;
    else globalThis.document = prior;
  });
  globalThis.document = {
    createElement: tag => {
      assert.equal(tag, 'video');
      return { setAttribute() {}, async play() {}, pause() {}, remove() { this.removed = true; } };
    },
    body: { append: video => videos.push(video) },
  };
  let starts = 0, ends = 0;
  const memory = createMuseumMemory('/local-scenes/', () => starts++, () => ends++);
  for (const [i, id] of ['pen', 'marker', 'liy'].entries()) {
    player.characterId = id;
    const sound = id !== 'marker';
    const update = dt => memory.update(dt, museum, player, sound);
    pos.y = stairs.rise;
    update(1);
    pos.y = 0;
    update(.3);
    pos.z = museum.z - 3;
    update(.3);
    pos.z = museum.z - 6.42;
    update(.3);
    assert.equal(memory.playing, false);
    update(.2);
    assert.equal(starts, i + 1);
    const video = videos[i];
    assert.equal(video.src, '/local-scenes/' + id + '.mp4');
    assert.equal(video.muted, !sound);
    assert.equal(memory.playing, true);
    if (i === 0) memory.finish();
    if (i === 1) video.onclick();
    if (i === 2) video.onended();
    video.onerror();
    assert.equal(video.removed, true);
    assert.equal(ends, starts);
    update(1);
    assert.equal(memory.playing, false);
    pos.y = 2.2;
    update(1);
    pos.y = 0;
    update(1);
    assert.equal(memory.playing, false, 'jumping in place does not restart the scene');
    pos.z = museum.z - 4;
    update(.1);
    pos.z = museum.z - 6.42;
  }
});
