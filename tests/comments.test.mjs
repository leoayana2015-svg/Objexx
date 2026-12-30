import test from 'node:test';
import assert from 'node:assert/strict';
import { addComment, commentThreads, deleteComment, recentComments } from '../src/comments.js';

const legacy = { id: 'original', text: 'first', author: 'Player', createdAt: 1 };
const scope = 'city';
const chain = [
  { id: 'reply2', scope, text: 'third', author: 'C', parentId: 'reply', createdAt: 3 },
  { id: 'reply', scope, text: 'second', author: 'B', parentId: 'topic', createdAt: 2 },
  { id: 'topic', scope, text: 'first', author: 'A', createdAt: 1 },
];

test('old comments remain in General and missing/cross-map parents are rejected', () => {
  const records = recentComments([legacy]);
  assert.equal(commentThreads(records, 'general')[0].root.text, 'first');
  assert.equal(commentThreads(records, 'city').length, 0);
  assert.ok(addComment(records, { text: 'Hello', scope: 'bogus' }).error);
  assert.ok(addComment(records, { text: 'Hello', scope, parentId: 'original' }).error);
  assert.ok(addComment(records, { text: 'Hello', parentId: 'missing' }).error);
  assert.ok(addComment(records, { text: '  ', parentId: 'original' }).error);
  const result = addComment(records, { text: 'hello', parentId: 'original' });
  assert.equal(result.comments.length, 2);
  assert.equal(result.id, result.comments.find(c => c.text === 'hello').id);
});

test('replies survive newest-first migration, preserve exact targets and stay in reading order', () => {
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

test('only the selected comment in the right scope can be deleted with permission', () => {
  const records = [legacy, ...chain];
  const target = { id: legacy.id };
  assert.ok(deleteComment(records, target).error);
  assert.ok(deleteComment(records, target, c => c.author === 'SomeoneElse').error);
  assert.ok(deleteComment(records, { ...target, scope }, assert.fail).error);
  assert.ok(deleteComment(records, { ...target, scope: 'unknown' }, assert.fail).error);
  assert.ok(deleteComment(records, { id: 'missing' }, assert.fail).error);
  const result = deleteComment(records, target, c => c.id === legacy.id && c.scope === 'general');
  assert.deepEqual(result.comments, recentComments(chain));
  assert.equal(legacy.deleted, undefined);
});

test('deleted parents lose text and author while their surviving replies keep exact targets', () => {
  const target = { id: 'reply', scope };
  const { comments } = deleteComment(chain, target, c => c.author === 'B');
  const stored = recentComments(JSON.parse(JSON.stringify(comments)));
  assert.deepEqual(stored, comments);
  const [thread] = commentThreads(stored, scope);
  assert.deepEqual(thread.replies[0].comment, {
    ...target, parentId: 'topic', text: '', author: '', createdAt: 2, deleted: true,
  });
  assert.equal(thread.replies[0].parent.id, 'topic');
  assert.equal(thread.replies[1].parent, thread.replies[0].comment);
  assert.deepEqual(thread.replies[1].comment, chain[0]);
  assert.ok(deleteComment(stored, target, assert.fail).error);
  assert.ok(addComment(stored, { scope, parentId: 'reply', text: 'late' }).error);
  assert.equal(addComment(stored, { scope, parentId: 'reply2', text: 'more' }).comments.length, 4);
});

test('deleting the final reply prunes only the placeholders that no surviving branch needs', () => {
  const sibling = { id: 'other', scope, text: 'sibling', parentId: 'topic', createdAt: 4 };
  let records = [legacy, sibling, ...chain];
  for (const id of ['topic', 'reply', 'reply2']) {
    records = deleteComment(records, { id, scope }, () => true).comments;
  }
  const [thread] = commentThreads(records, scope);
  assert.equal(thread.root.deleted, true);
  assert.deepEqual(thread.replies.map(r => r.comment.id), ['other']);
  assert.deepEqual(deleteComment(records, { id: 'other', scope }, () => true).comments, recentComments([legacy]));
});

test('malformed imports cannot restore deleted text or keep detached placeholders', () => {
  const records = [
    null, {}, { text: { toString: 'invalid' } }, { deleted: true }, { ...legacy, deleted: true },
    { deleted: true, id: { toString: 'invalid' } },
    { id: 'cross', scope, text: 'wrong board', parentId: legacy.id },
    { id: 'loop', scope, deleted: true, parentId: 'loop' },
    { ...chain[2], deleted: true }, ...chain,
  ];
  const stored = recentComments(records);
  assert.deepEqual(stored.map(c => c.id), ['reply2', 'reply', 'topic']);
  const [thread] = commentThreads(records, scope);
  assert.equal(thread.root.text, '');
  assert.equal(thread.root.author, '');
  assert.equal(thread.root.deleted, true);
});

test('a board at its limit drops a deleted parent with its last reply and fills the freed slot', () => {
  const newer = Array.from({ length: 39 }, (_, i) => ({ id: 'new' + i, scope, text: 'new', createdAt: i + 5 }));
  const parent = { ...chain[2], deleted: true, createdAt: 4 };
  const older = { id: 'older', scope, text: 'old', createdAt: 1 };
  const stored = recentComments([...newer, parent, chain[1], older]);
  assert.deepEqual(stored.map(c => c.id), [...newer.reverse(), older].map(c => c.id));
});
