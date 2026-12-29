import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorldMusicPlayer } from '../src/vehicle-radio.js';

function audio(src) {
  return {
    src, paused: true, currentTime: 0,
    play() { this.paused = false; },
    pause() { this.paused = true; },
  };
}

test('getting in and out on the city song leaves playback uninterrupted', () => {
  const player = createWorldMusicPlayer('city', audio);
  const city = player.current;
  city.play();
  city.currentTime = 42.3;
  assert.equal(player.select('city'), city);
  assert.equal(player.select('city'), city);
  assert.equal(city.paused, false);
  assert.equal(city.currentTime, 42.3);
});

test('the city and the selected radio song each resume at their own position', () => {
  const player = createWorldMusicPlayer('city', audio);
  const city = player.current;
  city.play();
  city.currentTime = 50;
  const song = player.select('radio');
  assert.equal(city.paused, true);
  assert.equal(song.currentTime, 0);
  song.play();
  song.currentTime = 11;
  player.select('city').play();
  assert.equal(song.paused, true);
  assert.equal(player.current.currentTime, 50);
  player.current.currentTime = 56;
  player.select('radio').play();
  assert.equal(city.paused, true);
  assert.equal(player.current.currentTime, 11);
  assert.equal(player.select('city').currentTime, 56);
});

test('rapid tuning creates just one player per visited song and leaves the rest paused', () => {
  const loaded = [];
  const player = createWorldMusicPlayer('city', src => {
    const song = audio(src);
    loaded.push(song);
    return song;
  });
  assert.equal(loaded.length, 1);
  for (const track of ['city', 'radio', 'other', 'city', 'other', 'radio']) {
    player.select(track).play();
    assert.equal(player.current.src, track);
    assert.deepEqual(loaded.filter(song => !song.paused), [player.current]);
  }
  assert.equal(loaded.length, 3);
});
