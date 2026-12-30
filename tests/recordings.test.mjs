import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { signedInAs } from '../server/comment-ownership.mjs';
import { createRecordingMiddleware } from '../server/recordings.mjs';

// Small container headers, not recordings from the player's library.
const webm = Buffer.from('1a45dfa3874282847765626d185380670100000000000000', 'hex');
const mp4 = Buffer.from('000000146674797069736f6d000002006d703432000000086d646174', 'hex');
const basePath = '/api/objexx/videos';
const account = { username: 'Apple', commentKey: 'account-test-login' };
const signedIn = 'objexxComment=' + account.commentKey;

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'objexx-videos-'));
  const options = {
    directory,
    maxBytes: 64, // exercise streamed size enforcement with small chunks
    readDb: async () => ({ accounts: { apple: account } }),
    verifiedAuthor(db, res, name) {
      if (!name || name === 'You') return 'You';
      const member = db.accounts[name.toLowerCase()];
      return signedInAs(res, member) ? member.username : null;
    },
  };
  let handler = createRecordingMiddleware(options);
  const server = createServer((req, res) => handler(req, res, () => res.end('other route')));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const get = (path = basePath, cookie = '', method = 'GET', headers = {}) =>
    fetch(origin + path, { method, headers: { cookie, origin, ...headers } });
  const post = (params = {}, cookie = '', body = webm, type = 'video/webm', from = origin) =>
    fetch(origin + basePath + '?' + new URLSearchParams({ title: 'My clip', ...params }), {
      method: 'POST', body, duplex: 'half', headers: { 'Content-Type': type, cookie, origin: from },
    });
  const list = async cookie => (await (await get(basePath, cookie)).json()).videos;
  return { directory, get, post, list, restart() { handler = createRecordingMiddleware(options); } };
}

test('guest ownership survives restart, belongs to one browser, and never appears in listings', async t => {
  const { get, post, list, restart } = await fixture(t);
  assert.deepEqual(await list(), []);
  const result = await post({ title: '  A    jump!  ', scope: 'yoyle' });
  assert.equal(result.status, 201);
  assert.match(result.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  const cookie = result.headers.get('set-cookie').split(';')[0];
  const { video } = await result.json();
  assert.deepEqual(video, {
    id: video.id, scope: 'yoyle', title: 'A jump!', bytes: webm.length, author: 'Guest',
    createdAt: video.createdAt, url: basePath + '/' + video.id, canDelete: true,
  });
  restart();
  assert.deepEqual(await list(cookie), [video]);
  assert.deepEqual(await list(), [{ ...video, canDelete: false }]);
  assert.equal((await get(video.url, signedIn, 'DELETE')).status, 403);
  assert.equal((await get(video.url, cookie, 'DELETE', { origin: 'https://example.org' })).status, 403);
  assert.deepEqual(await (await get(video.url, cookie, 'DELETE')).json(), { ok: true });
  assert.equal((await get(video.url)).status, 404);
  assert.deepEqual(await list(), []);
});

test('account posts require verified identity and only the signed-in owner may delete', async t => {
  const { get, post, list } = await fixture(t);
  assert.equal((await post({ author: 'Apple' })).status, 403);
  const response = await post({ author: 'apple', scope: 'city' }, signedIn);
  assert.equal(response.headers.get('set-cookie'), null);
  const { video } = await response.json();
  assert.equal(video.author, 'Apple');
  assert.equal((await list(signedIn))[0].canDelete, true);
  assert.equal((await get(video.url, '', 'DELETE')).status, 403);
  assert.equal((await get(video.url, signedIn, 'DELETE')).status, 200);
});

test('video URLs serve exact bytes, HEAD, open-ended and suffix ranges', async t => {
  const { get, post } = await fixture(t);
  const { video } = await (await post({}, '', mp4, 'video/mp4')).json();
  const head = await get(video.url, '', 'HEAD');
  assert.equal(head.headers.get('content-type'), 'video/mp4');
  assert.equal(head.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(head.headers.get('accept-ranges'), 'bytes');
  assert.equal(Number(head.headers.get('content-length')), mp4.length);
  assert.equal(await head.text(), '');
  assert.deepEqual(Buffer.from(await (await get(video.url)).arrayBuffer()), mp4);
  for (const [range, start, end] of [['0-4', 0, 4], ['11-', 11, 27], ['-3', 25, 27], ['24-80', 24, 27]]) {
    const res = await get(video.url, '', 'GET', { range: 'bytes=' + range });
    assert.equal(res.status, 206);
    assert.equal(res.headers.get('content-range'), 'bytes ' + start + '-' + end + '/28');
    assert.deepEqual(Buffer.from(await res.arrayBuffer()), mp4.subarray(start, end + 1));
  }
  for (const range of ['28-', '-0', '5-2', 'x']) {
    const res = await get(video.url, '', 'GET', { range: 'bytes=' + range });
    assert.equal(res.status, 416);
    assert.equal(res.headers.get('content-range'), 'bytes */28');
  }
});

test('invalid input, different origins and excessive uploads leave no files', async t => {
  const { directory, get, post } = await fixture(t);
  assert.equal(await (await get('/api/objexx/state')).text(), 'other route');
  assert.equal((await get(basePath + '/a/b')).status, 404);
  assert.equal((await get(basePath, '', 'GET', { origin: 'https://example.org' })).status, 403);
  assert.equal((await post({}, '', webm, 'video/webm', 'null')).status, 403);
  for (const params of [{ title: '' }, { title: 'a'.repeat(81) }, { scope: 'invalid' }]) {
    assert.equal((await post(params)).status, 400);
  }
  for (const [body, type] of [[webm, 'video/mp4'], [mp4, 'video/webm'], [webm, 'text/html'], [Buffer.alloc(0), 'video/webm']]) {
    assert.equal((await post({}, '', body, type)).status, 415);
  }
  async function* chunks() { yield webm; yield Buffer.alloc(42); }
  assert.equal((await post({}, '', Buffer.alloc(65))).status, 413);
  assert.equal((await post({}, '', chunks())).status, 413);
  assert.deepEqual(await readdir(directory), []);
});

test('simultaneous posts with the same title stay distinct and sort newest first', async t => {
  const { post, list } = await fixture(t);
  const responses = await Promise.all(Array.from({ length: 4 }, () => post({ author: 'Apple' }, signedIn)));
  assert.ok(responses.every(res => res.status === 201));
  const clips = await list();
  assert.equal(new Set(clips.map(c => c.url)).size, 4);
  assert.ok(clips.every((v, i) => i === 0 || clips[i - 1].createdAt >= v.createdAt));
});
