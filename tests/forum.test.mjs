import assert from 'node:assert/strict';
import { copyFile, mkdtemp, rm, symlink } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { forumReplyKey, normalizeForumThreads } from '../src/forum.js';

const original = { id: 'doors', title: 'Doors', body: 'Try F.', author: 'Objexx', createdAt: 1 };
const first = { id: 'a', text: 'Hello!', author: 'Alex', createdAt: 2 };

test('legacy threads survive imports and only take new replies from duplicate copies', () => {
  assert.deepEqual(normalizeForumThreads([original]), [{ ...original, replies: [] }]);
  const [thread] = normalizeForumThreads([
    { ...original, replies: [first] },
    { ...original, title: 'Changed', replies: [
      { ...first, text: 'Changed' },
      { id: 'b', text: '  Hello  again ', parentId: 'a', createdAt: 3 },
      { id: 'c', text: 'Missing parent', parentId: 'elsewhere' },
      { id: 'd', text: 'City comment', scope: 'city' },
      { id: 'e', text: 'Cycle', parentId: 'e' },
      null,
    ] },
    null,
    { id: 'bad', title: [], body: {} },
  ]);
  assert.equal(thread.title, original.title);
  assert.deepEqual(thread.replies.map(r => [r.text, r.scope, r.parentId]), [
    ['Hello again', 'general', 'a'], ['Hello!', 'general', null],
  ]);
  assert.deepEqual(normalizeForumThreads([thread]), [thread]);
});

test('each of the newest 40 threads keeps up to 40 replies independently', () => {
  const replies = Array.from({ length: 45 }, (_, n) => ({ ...first, id: String(n), createdAt: n + 1 }));
  const records = Array.from({ length: 45 }, (_, n) => ({ ...original, id: String(n), createdAt: n + 1, replies }));
  const threads = normalizeForumThreads(records);
  assert.equal(threads.length, 40);
  assert.equal(threads[0].id, '44');
  assert.equal(threads.at(-1).id, '5');
  assert.ok(threads.every(t => t.replies.length === 40 && t.replies.at(-1).id === '5'));
  assert.notEqual(forumReplyKey('a:b', 'c'), forumReplyKey('a', 'b:c'));
});

// The middleware stores its database next to vite.config.js. Run a copy
// from a temporary directory so no test can read or overwrite local accounts.
async function startForum(t) {
  const dir = await mkdtemp(join(tmpdir(), 'objexx-forum-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const name of ['package.json', 'vite.config.js']) {
    await copyFile(new URL('../' + name, import.meta.url), join(dir, name));
  }
  for (const name of ['src', 'server', 'node_modules']) {
    await symlink(fileURLToPath(new URL('../' + name, import.meta.url)), join(dir, name), 'junction');
  }
  const { default: config } = await import(pathToFileURL(join(dir, 'vite.config.js')));
  const plugin = config({ mode: 'development' }).plugins.find(p => p.name === 'objexx-public-data');
  const server = createServer();
  plugin.configureServer({ middlewares: { use: handler => server.on('request', handler) } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/objexx/';
  return function browser() {
    let cookie = '';
    return async (action = 'state', body, status = 200) => {
      const response = await fetch(url + action, {
        method: body ? 'POST' : 'GET',
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      assert.equal(response.status, status, action);
      if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
      const payload = await response.json();
      assert.doesNotMatch(JSON.stringify(payload), /commentKey|guestForumReplyOwners|deletedForumReplyIds/);
      return payload.state ?? payload;
    };
  };
}

test('Forum verifies authors, enforces parent and thread boundaries, and keeps descendants after deletion', async t => {
  const browser = await startForum(t);
  const alex = browser();
  const ash = browser();
  await alex('register', { username: 'Alex', password: 'test' });
  await ash('register', { username: 'Ash', password: 'test' });
  const post = { author: 'Alex', title: '  A  title ', body: 'Test' };
  await ash('forum', post, 403);
  const [thread] = (await alex('forum', post)).forumThreads;
  assert.equal(thread.title, 'A title');
  assert.deepEqual(thread.replies, []);
  const threadId = thread.id;
  const answer = { threadId, author: 'Alex', text: 'X'.repeat(190), parentId: null };
  await ash('forum/reply', answer, 403);
  await alex('forum/reply', { ...answer, threadId: 'missing' }, 404);
  await alex('forum/reply', { ...answer, text: ' ' }, 400);
  await alex('forum/reply', { ...answer, text: {} }, 400);
  await alex('forum/reply', { ...answer, parentId: 1 }, 400);
  const state = await alex('forum/reply', answer);
  const [root] = state.forumThreads[0].replies;
  assert.equal(root.text.length, 180);
  assert.deepEqual(state.ownForumReplyIds, [forumReplyKey(threadId, root.id)]);
  assert.deepEqual((await ash()).ownForumReplyIds, []);
  const otherId = (await ash('forum', { ...post, author: 'Ash' })).forumThreads[0].id;
  const child = { threadId, author: 'Ash', text: '  A  reply ', parentId: root.id };
  await ash('forum/reply', { ...child, threadId: otherId }, 400);
  await ash('forum/reply', child);
  const target = { threadId, id: root.id };
  await ash('forum/delete-reply', { ...target, author: 'Alex' }, 403);
  await alex('forum/delete-reply', target);
  await ash('forum/reply', child, 400);
  const [reply, deleted] = (await ash()).forumThreads.find(t => t.id === threadId).replies;
  assert.equal(deleted.deleted, true);
  assert.equal(deleted.author, '');
  assert.equal(deleted.text, '');
  assert.equal(reply.text, 'A reply');
  assert.equal(reply.parentId, root.id);
  await ash('forum/delete-reply', { threadId, id: reply.id });
  const restored = await alex('migrate', { forumThreads: state.forumThreads });
  assert.deepEqual(restored.forumThreads.find(t => t.id === threadId).replies, []);
});

test('guest ownership cannot cross browsers, Forum threads or Comments with matching imported IDs', async t => {
  const browser = await startForum(t);
  const one = browser();
  const two = browser();
  const threadId = original.id;
  await one('migrate', { forumThreads: [original] });
  const state = await one('forum/reply', { threadId, author: 'Guest', text: 'From one' });
  const [reply] = state.forumThreads[0].replies;
  assert.deepEqual(state.ownForumReplyIds, [forumReplyKey(threadId, reply.id)]);
  const local = { ...original, id: 'other', replies: [reply] };
  const imported = await one('migrate', { forumThreads: [local], comments: [reply] });
  assert.deepEqual(imported.ownForumReplyIds, state.ownForumReplyIds);
  assert.deepEqual(imported.ownCommentIds, []);
  await one('comments/delete', { id: reply.id }, 403);
  await one('forum/delete-reply', { threadId: local.id, id: reply.id }, 403);
  const target = { threadId, id: reply.id };
  await two('forum/reply', { threadId, author: 'You', text: 'From two' });
  await two('forum/delete-reply', target, 403);
  await one('forum/delete-reply', target);
  const merged = await one('migrate', { forumThreads: state.forumThreads });
  assert.deepEqual(merged.forumThreads.find(t => t.id === threadId).replies.map(r => r.text), ['From two']);
  assert.deepEqual(merged.forumThreads.find(t => t.id === local.id).replies, [reply]);
  assert.deepEqual(merged.ownForumReplyIds, []);
});

test('simultaneous replies from different browsers are saved together', async t => {
  const browser = await startForum(t);
  const one = browser();
  const two = browser();
  const threadId = original.id;
  await one('migrate', { forumThreads: [original] });
  await Promise.all([
    one('forum/reply', { threadId, text: 'One' }),
    two('forum/reply', { threadId, text: 'Two' }),
  ]);
  const { forumThreads } = await one();
  assert.deepEqual(forumThreads[0].replies.map(r => r.text).sort(), ['One', 'Two']);
});

test('offline replies join existing threads once and only verified imports can use registered names', async t => {
  const browser = await startForum(t);
  const guest = browser();
  const alex = browser();
  const account = { username: 'Alex', password: 'test' };
  await alex('register', account);
  const local = { ...original, author: 'Alex', replies: [first] };
  const imported = await guest('migrate', { forumThreads: [local] });
  assert.equal(imported.forumThreads[0].author, 'Guest');
  assert.equal(imported.forumThreads[0].replies[0].author, 'Guest');
  const offline = { ...local, replies: [first, { ...first, id: 'b', parentId: 'a' }] };
  const data = { forumThreads: [offline], sessionUsername: 'Alex', accounts: { alex: account } };
  await guest('migrate', data);
  const state = await guest('migrate', data);
  assert.equal(state.forumThreads.length, 1);
  assert.equal(state.forumThreads[0].replies.length, 2);
  assert.deepEqual(state.ownForumReplyIds, [forumReplyKey(original.id, 'b')]);
});
