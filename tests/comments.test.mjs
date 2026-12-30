import test from 'node:test';
import assert from 'node:assert/strict';
import { addComment, commentThreads, recentComments } from '../src/comments.js';

const legacy = { id: 'original', text: 'first', author: 'Player', createdAt: 1 };
const scope = 'city';

test('old comments remain in General and missing/cross-map parents are rejected', () => {
  const records = recentComments([legacy]);
  assert.equal(commentThreads(records, 'general')[0].root.text, 'first');
  assert.equal(commentThreads(records, 'city').length, 0);
  assert.ok(addComment(records, { text: 'Hello', scope: 'bogus' }).error);
  assert.ok(addComment(records, { text: 'Hello', scope, parentId: 'original' }).error);
  assert.ok(addComment(records, { text: 'Hello', parentId: 'missing' }).error);
  assert.ok(addComment(records, { text: '  ', parentId: 'original' }).error);
  assert.equal(addComment(records, { text: 'hello', parentId: 'original' }).comments.length, 2);
});

test('replies survive newest-first migration, preserve exact targets and stay in reading order', () => {
  const chain = [
    { id: 'reply2', scope, text: 'third', author: 'C', parentId: 'reply', createdAt: 3 },
    { id: 'reply', scope, text: 'second', author: 'B', parentId: 'topic', createdAt: 2 },
    { id: 'topic', scope, text: 'first', author: 'A', createdAt: 1 },
  ];
  const stored = recentComments([legacy, ...chain, ...chain]);
  const threads = commentThreads(recentComments(JSON.parse(JSON.stringify(stored))), scope);
  assert.equal(threads.length, 1);
  assert.equal(threads[0].root.id, 'topic');
  assert.deepEqual(threads[0].replies.map(r => [r.parent.author, r.comment.text]), [['A', 'second'], ['B', 'third']]);
});

test('invalid imported references, cycles and malformed scopes cannot leak into other discussions', () => {
  const stored = recentComments([
    legacy,
    { id: 'other', scope, text: 'wrong', parentId: 'original' },
    { id: 'one', parentId: 'two', text: 'a' }, { id: 'two', parentId: 'one', text: 'b' },
    { id: 'gone', parentId: 'missing', text: 'bad' },
    { id: 'map', scope: 'unknown', text: 'bad' },
  ]);
  assert.deepEqual(stored.map(c => c.id), ['original']);
});

test('each board keeps its own 40 entries and a late reply retains its original parent', () => {
  const existing = ['general','city','yoyle','neighborhood'].flatMap(scope =>
    Array.from({length:40}, (_,i) => ({ scope, id: scope+i, text: 'hi', createdAt: i+1 })));
  const { comments } = addComment(recentComments(existing), { scope, text: 'x'.repeat(200), parentId: 'city0' });
  assert.equal(comments.length, 160);
  const threads = commentThreads(comments, scope);
  assert.equal(threads[0].root.id, 'city0');
  assert.equal(threads[0].replies[0].comment.text.length, 180);
  assert.equal(commentThreads(comments, 'general').length, 40);
});
