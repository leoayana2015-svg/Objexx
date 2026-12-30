import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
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
async function startForum(t, seed = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'objexx-forum-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  for (const name of ['package.json', 'vite.config.js']) {
    await copyFile(new URL('../' + name, import.meta.url), join(dir, name));
  }
  for (const name of ['src', 'server', 'node_modules']) {
    await symlink(fileURLToPath(new URL('../' + name, import.meta.url)), join(dir, name), 'junction');
  }
  await mkdir(join(dir, '.objexx-data'));
  await writeFile(join(dir, '.objexx-data', 'objexx-db.json'), JSON.stringify(seed));
  const { default: config } = await import(pathToFileURL(join(dir, 'vite.config.js')));
  const plugin = config({ mode: 'development' }).plugins.find(p => p.name === 'objexx-public-data');
  const handlers = [];
  plugin.configureServer({ middlewares: { use: handler => handlers.push(handler) } });
  const server = createServer((req, res) => {
    let index = 0;
    const next = () => handlers[index++](req, res, next);
    next();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/objexx/';
  return function browser(cookie = '') {
    return async (action = 'state', body, status = 200) => {
      const response = await fetch(url + action, {
        method: body ? 'POST' : 'GET',
        headers: { cookie, 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      assert.equal(response.status, status, action);
      if (response.headers.has('set-cookie')) cookie = response.headers.get('set-cookie').split(';')[0];
      const payload = await response.json();
      assert.doesNotMatch(JSON.stringify(payload), /commentKey|guestForumReplyOwners|deletedForumReplyIds|guestCommentOwners|"password":/);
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

test('guests can read discussions but cannot start or reply, even with a typed username', async t => {
  const browser = await startForum(t, { forumThreads: [original] });
  const guest = browser();
  const alex = browser();
  const ash = browser();
  const session = await alex('register', { username: 'Alex', password: 'test' });
  assert.equal(session.sessionUsername, 'Alex');
  assert.equal((await guest()).sessionUsername, null);
  await ash('register', { username: 'Ash', password: 'test' });
  const state = await alex('comments', first);
  const id = state.comments[0].id;
  for (const author of [undefined, 'Guest', 'You', 'Alex']) {
    await guest('comments', { author, text: 'Test' }, 403);
    await guest('comments', { author, text: 'Test', parentId: id }, 403);
    await guest('forum', { ...original, author }, 403);
    await guest('forum/reply', { threadId: original.id, author, text: 'Test' }, 403);
  }
  await ash('comments', first, 403);
  await ash('comments', { author: 'Ash', text: 'Test', parentId: id });
  const publicCopy = await guest();
  assert.equal(publicCopy.comments.length, 2);
  assert.deepEqual(publicCopy.forumThreads, [{ ...original, replies: [] }]);
  assert.equal((await alex()).sessionUsername, 'Alex');
});

test('legacy guest ownership cannot cross browsers, Forum threads or Comments with matching IDs', async t => {
  const threadId = original.id;
  const reply = { id: 'old', createdAt: 2, author: 'You', text: 'From one' };
  const second = { ...reply, id: 'other', text: 'From two' };
  const local = { ...original, id: 'other', replies: [reply] };
  const browser = await startForum(t, {
    comments: [reply],
    forumThreads: [{ ...original, replies: [reply, second] }, local],
    guestCommentOwners: { old: 'guest-two' },
    guestForumReplyOwners: {
      [forumReplyKey(threadId, reply.id)]: 'guest-one',
      [forumReplyKey(threadId, second.id)]: 'guest-two',
    },
  });
  const one = browser('objexxComment=guest-one');
  const two = browser('objexxComment=guest-two');
  const state = await one();
  assert.deepEqual(state.ownForumReplyIds, [forumReplyKey(threadId, reply.id)]);
  assert.deepEqual(state.ownCommentIds, []);
  await one('comments/delete', { id: reply.id }, 403);
  await one('forum/delete-reply', { threadId: local.id, id: reply.id }, 403);
  const target = { threadId, id: reply.id };
  await two('forum/delete-reply', target, 403);
  await one('forum/delete-reply', target);
  await two('comments/delete', { id: reply.id });
  const merged = await one('migrate', { forumThreads: state.forumThreads, comments: state.comments });
  assert.deepEqual(merged.comments, []);
  assert.deepEqual(merged.forumThreads.find(t => t.id === threadId).replies.map(r => r.text), ['From two']);
  assert.deepEqual(merged.forumThreads.find(t => t.id === local.id).replies, state.forumThreads.find(t => t.id === local.id).replies);
  assert.deepEqual(merged.ownForumReplyIds, []);
});

test('simultaneous signed-in replies from different browsers are saved together', async t => {
  const browser = await startForum(t, { forumThreads: [original] });
  const one = browser();
  const two = browser();
  const threadId = original.id;
  await one('register', { username: 'Alex', password: 'test' });
  await two('register', { username: 'Ash', password: 'test' });
  await Promise.all([
    one('forum/reply', { threadId, author: 'Alex', text: 'One' }),
    two('forum/reply', { threadId, author: 'Ash', text: 'Two' }),
  ]);
  const { forumThreads } = await one();
  assert.deepEqual(forumThreads[0].replies.map(r => r.text).sort(), ['One', 'Two']);
});

test('only a verified owner can restore offline posts or replies, never on behalf of other authors', async t => {
  const browser = await startForum(t, { forumThreads: [original] });
  const guest = browser();
  const alex = browser();
  const account = { username: 'Alex', password: 'test' };
  await alex('register', account);
  const fake = { ...first, id: 'guest', author: 'Guest' };
  const replies = [first, { ...first, id: 'b', parentId: 'a', createdAt: 3 }, fake];
  const posts = {
    comments: replies,
    forumThreads: [
      { ...original, title: 'Changed', replies },
      { ...original, id: 'local', author: 'Alex', replies },
      { ...original, id: 'anonymous', author: 'You', replies },
    ],
  };
  const imported = await guest('migrate', { ...posts, sessionUsername: 'Alex' });
  assert.equal(imported.sessionUsername, null);
  assert.deepEqual(imported.forumThreads, [{ ...original, replies: [] }]);
  assert.deepEqual(imported.comments, []);
  const data = { ...posts, sessionUsername: 'Alex', accounts: { alex: account } };
  await guest('migrate', data);
  const state = await guest('migrate', data);
  assert.equal(state.sessionUsername, 'Alex');
  assert.equal(state.forumThreads.length, 2);
  assert.equal(state.forumThreads.find(t => t.id === original.id).title, original.title);
  for (const thread of state.forumThreads) assert.deepEqual(thread.replies.map(r => r.id), ['b', 'a']);
  assert.equal(state.ownForumReplyIds.length, 4);
  assert.deepEqual(state.ownCommentIds, ['b', 'a']);
});

test('system and archived names cannot be registered, revived by migration or used for posting', async t => {
  const account = { username: 'OldPlayer', archived: true, createdAt: 2 };
  const browser = await startForum(t, { accounts: { oldplayer: account } });
  const guest = browser();
  const archived = { username: account.username, password: 'test' };
  const system = { username: 'oBjEXx', password: 'test' };
  await guest('register', system, 400);
  await guest('register', archived, 409);
  const state = await guest('migrate', {
    accounts: { oldplayer: archived, objexx: system },
    profiles: { oldplayer: { tagline: 'Changed' } },
    sessionUsername: account.username,
    comments: [{ ...first, author: account.username }],
    forumThreads: [original],
  });
  assert.deepEqual(state.people.map(p => p.username), [account.username]);
  assert.notEqual(state.people[0].profile.tagline, 'Changed');
  assert.equal(state.sessionUsername, null);
  assert.deepEqual(state.comments, []);
  assert.deepEqual(state.forumThreads, []);
  await guest('login', archived, 401);
  await guest('login', system, 401);
  await guest('comments', { ...first, author: account.username }, 403);
});

test('migration never evicts existing posts from full boards', async t => {
  const comments = Array.from({ length: 40 }, (_, i) => ({ id: 'old' + i, author: 'You', text: 'Old', createdAt: i + 1 }));
  const browser = await startForum(t, { comments, forumThreads: [{ ...original, replies: comments }] });
  const alex = browser();
  const before = await alex('register', { username: 'Alex', password: 'test' });
  const copy = { ...first, createdAt: 200 };
  const after = await alex('migrate', { comments: [copy], forumThreads: [{ ...original, replies: [copy] }] });
  assert.deepEqual(after.comments, before.comments);
  assert.deepEqual(after.forumThreads, before.forumThreads);
});
