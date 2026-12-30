import assert from 'node:assert/strict';
import test from 'node:test';
import { newsDateline, newsPosts } from '../src/news.js';

test('every news item has a release build except the four posts from before Build 1', () => {
  const early = new Set(['liy', 'controller', 'marker', 'chat']);
  for (const post of newsPosts) {
    if (early.has(post.id)) {
      assert.equal(post.build, null);
    } else {
      assert.ok(Number.isInteger(post.build) && post.build > 0, post.id);
    }
  }
});

test('the site calendar preserves each original release month, day and build', () => {
  const line = id => newsDateline(newsPosts.find(post => post.id === id));
  assert.equal(line('yoyle-city'), 'Dec 29, 2016 · Build 17');
  assert.equal(line('freesmart-van'), 'Dec 29, 2016 · Build 22');
  assert.equal(line('liy'), 'Jun 10, 2016 · Before Build 1');
});
