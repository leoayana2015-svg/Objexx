import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { signedInAs } from '../server/comment-ownership.mjs';
import { createRecordingMiddleware } from '../server/recordings.mjs';

const clip = 'local-Test clip.webm';
const webm = Buffer.from('1a45dfa3874282847765626d185380670100000000000000', 'hex');
const comment = (text, parentId = null) => ({ action: 'comment', text, parentId });
const vote = value => ({ action: 'vote', vote: value });
const remove = id => ({ action: 'delete', id });

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'objexx-video-discussion-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const installedDir = join(root, 'installed');
  await mkdir(installedDir);
  await writeFile(join(installedDir, 'videos.json'), JSON.stringify([{ file: 'Test clip.webm' }, { file: 'missing.mp4' }]));
  await writeFile(join(installedDir, 'Test clip.webm'), webm);
  await writeFile(join(installedDir, 'unlisted.webm'), webm);
  const accounts = {
    alex: { username: 'Alex', commentKey: 'account-alex' },
    ash: { username: 'Ash', commentKey: 'account-ash' },
    old: { username: 'Old', commentKey: 'account-old', archived: true },
  };
  const sessionUsername = (db, res) => Object.values(db.accounts)
    .find(a => !a.archived && signedInAs(res, a))?.username ?? null;
  const options = {
    directory: join(root, 'uploads'), installedDir, readDb: async () => ({ accounts }), sessionUsername,
    verifiedAuthor(db, res, name) {
      if (!name || name === 'You') return 'You';
      return name === sessionUsername(db, res) ? name : null;
    },
  };
  let handle = createRecordingMiddleware(options);
  const server = createServer((req, res) => handle(req, res, () => res.end('other route')));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const url = origin + '/api/objexx/videos';
  const headers = user => ({ origin, cookie: user ? 'objexxComment=' + accounts[user.toLowerCase()].commentKey : '' });
  const upload = await fetch(url + '?title=Test&author=Alex', {
    method: 'POST', headers: { ...headers('Alex'), 'content-type': 'video/webm' }, body: webm,
  });
  assert.equal(upload.status, 201);
  const { video } = await upload.json();
  const request = async (id, user, data, status = 200) => {
    const response = await fetch(url + '/' + encodeURIComponent(id) + '/discussion', {
      method: data ? 'POST' : 'GET', headers: { ...headers(user), 'content-type': 'application/json' },
      body: data && JSON.stringify({ author: user, ...data }),
    });
    const result = await response.json();
    assert.equal(response.status, status, JSON.stringify(result));
    return result;
  };
  return {
    request, uploadId: video.id, restart() { handle = createRecordingMiddleware(options); },
    raw: (body, type = 'application/json') => fetch(url + '/' + encodeURIComponent(clip) + '/discussion', {
      method: 'POST', headers: { ...headers('Alex'), 'content-type': type }, body,
    }),
    list: async () => (await fetch(url)).json(),
    deleteUpload: () => fetch(origin + video.url, { method: 'DELETE', headers: headers('Alex') }),
  };
}

test('video votes are private, replaceable, persistent and independent per clip', async t => {
  const { request, uploadId, list, restart } = await fixture(t);
  await request(clip, 'Alex', vote('like'));
  await request(clip, 'Alex', vote('like'));
  await request(clip, 'Ash', vote('dislike'));
  await request(uploadId, 'Alex', vote('dislike'));
  restart();
  assert.equal((await request(clip, 'Alex')).vote, 'like');
  assert.equal((await request(clip, 'Ash')).vote, 'dislike');
  const guest = await request(clip);
  assert.deepEqual(guest, { comments: [], ownCommentIds: [], likes: 1, dislikes: 1, vote: null, sessionUsername: null });
  const { stats } = await list();
  assert.deepEqual(stats[clip], { likes: 1, dislikes: 1, commentCount: 0 });
  assert.deepEqual(stats[uploadId], { likes: 0, dislikes: 1, commentCount: 0 });
  assert.equal((await request(clip, 'Alex', vote('dislike'))).dislikes, 2);
  const cleared = await request(clip, 'Ash', vote(null));
  assert.equal(cleared.vote, null);
  assert.equal(cleared.likes, 0);
  assert.equal(cleared.dislikes, 1);
});

test('video replies preserve their parent chain and only authors may delete', async t => {
  const { request, uploadId, list } = await fixture(t);
  const [root] = (await request(clip, 'Alex', comment('A'.repeat(190)))).comments;
  assert.equal(root.text.length, 180);
  await request(uploadId, 'Ash', comment('Wrong clip', root.id), 400);
  const [reply] = (await request(clip, 'Ash', comment('Second', root.id))).comments;
  const result = await request(clip, 'Alex', comment('Third', reply.id));
  assert.equal(result.comments[0].parentId, reply.id);
  assert.deepEqual(result.ownCommentIds.sort(), [root.id, result.comments[0].id].sort());
  await request(clip, 'Alex', remove(reply.id), 403);
  const state = await request(clip, 'Ash', remove(reply.id));
  const deleted = state.comments.find(c => c.id === reply.id);
  assert.ok(deleted.deleted);
  assert.equal(deleted.author + deleted.text, '');
  assert.equal(deleted.parentId, root.id);
  assert.equal((await list()).stats[clip].commentCount, 2);
  await request(clip, 'Alex', comment('Deleted parent', reply.id), 400);
  assert.deepEqual((await request(uploadId)).comments, []);
});

test('concurrent edits survive a restart and deleting an upload retires its discussion', async t => {
  const { request, uploadId, restart, list, deleteUpload } = await fixture(t);
  await Promise.all([
    ...Array.from({ length: 6 }, (_, i) => request(uploadId, 'Alex', comment('Note ' + i))),
    request(uploadId, 'Ash', vote('like')),
  ]);
  restart();
  const state = await request(uploadId, 'Ash');
  assert.equal(new Set(state.comments.map(c => c.text)).size, 6);
  assert.equal(state.vote, 'like');
  assert.equal((await deleteUpload()).status, 200);
  await request(uploadId, 'Alex', undefined, 404);
  await request(uploadId, 'Alex', comment('Late post'), 404);
  assert.equal((await list()).stats[uploadId], undefined);
});

test('video edits reject guest, archived, impersonated, malformed and unavailable targets', async t => {
  const { request, raw } = await fixture(t);
  assert.equal((await raw('{')).status, 400);
  assert.equal((await raw('{}', 'text/plain')).status, 415);
  assert.equal((await raw(JSON.stringify(comment('A'.repeat(4097))))).status, 413);
  for (const action of [vote('like'), comment('Hello')]) {
    await request(clip, null, { ...action, author: 'You' }, 403);
    await request(clip, 'Old', action, 403);
    await request(clip, 'Alex', { ...action, author: 'Ash' }, 403);
  }
  for (const data of [vote('other'), comment('  '), comment('bad', 42), { action: 'other' }]) {
    await request(clip, 'Alex', data, 400);
  }
  for (const id of ['local-missing.mp4', 'local-unlisted.webm']) {
    await request(id, 'Alex', comment('Hello'), 404);
  }
  assert.deepEqual((await request(clip)).comments, []);
});
