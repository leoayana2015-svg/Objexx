import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, mkdtemp, open, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { signedInAs } from './comment-ownership.mjs';
import { RecordingError, readDiscussionBody, videoDiscussion, videoStats } from './video-discussions.mjs';

const endpoint = '/api/objexx/videos';
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const scopes = new Set(['general', 'neighborhood', 'city', 'yoyle']);

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

// A guest is a browser, never just the submitted name "You". Keep this cookie
// separate so posting as a guest doesn't replace a signed-in comment session.
function guestKey(req, res, create = false) {
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)objexxVideos=([^;]+)/)?.[1];
  if (uuid.test(cookie)) return cookie;
  if (!create) return;
  const key = randomUUID();
  res.setHeader('Set-Cookie', 'objexxVideos=' + key + '; HttpOnly; SameSite=Strict; Path=' + endpoint + '; Max-Age=2592000');
  return key;
}

function visiblePost(post, db, req, res) {
  const { id, title, author, createdAt, bytes, scope } = post;
  const canDelete = post.guestKey
    ? post.guestKey === guestKey(req, res)
    : signedInAs(res, db.accounts[author.toLowerCase()]);
  return { id, title, author, createdAt, bytes, scope, canDelete, url: endpoint + '/' + id };
}

function isContainer(header, type) {
  if (header.length < 20) return false;
  if (type === 'video/webm') {
    // EBML header, WebM DocType and Segment element.
    return header.readUInt32BE() === 0x1a45dfa3 &&
      header.includes(Buffer.from('4282847765626d', 'hex')) && header.includes(Buffer.from('18538067', 'hex'));
  }
  // The ISO file type box must include an MP4-compatible major or minor brand.
  const size = header.readUInt32BE();
  if (size < 16 || size > header.length || header.toString('latin1', 4, 8) !== 'ftyp') return false;
  for (let i = 8; i < size; i += 4) {
    if (i !== 12 && /^(?:iso.|mp4.|avc1|M4V |dash|MSNV)$/i.test(header.toString('latin1', i, i + 4))) return true;
  }
  return false;
}

async function saveClip(req, folder, type, maxBytes) {
  const file = await open(join(folder, 'clip'), 'wx+', 0o600);
  try {
    let bytes = 0;
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      bytes += chunk.length;
      if (bytes > maxBytes) throw new RecordingError(413, 'Choose a recording of 100 MB or less.');
      await file.writeFile(chunk);
    }
    const header = Buffer.alloc(Math.min(bytes, 4096));
    await file.read(header, 0, header.length, 0);
    if (!isContainer(header, type)) throw new RecordingError(415, 'That recording is not a valid WebM or MP4.');
    return bytes;
  } finally {
    await file.close();
  }
}

async function upload(req, res, params, db, options) {
  const { directory, verifiedAuthor, maxBytes } = options;
  const title = (params.get('title') || '').trim().replace(/\s+/g, ' ');
  const scope = params.get('scope') || 'general';
  const author = verifiedAuthor(db, res, params.get('author'));
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (!author) throw new RecordingError(403, 'Log in again before posting a video.');
  if (!title || title.length > 80) throw new RecordingError(400, 'Use a title of 1 to 80 characters.');
  if (!scopes.has(scope)) throw new RecordingError(400, 'Choose a valid map.');
  if (!['video/mp4', 'video/webm'].includes(type)) throw new RecordingError(415, 'Choose a WebM or MP4 recording.');
  if (Number(req.headers['content-length']) > maxBytes) throw new RecordingError(413, 'Choose a recording of 100 MB or less.');

  // Each post owns one directory. Rename the finished upload into view so
  // other readers never see partial clips or a half-written index.
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const staging = await mkdtemp(join(directory, '.upload-'));
  try {
    const bytes = await saveClip(req, staging, type, maxBytes);
    const post = { id: randomUUID(), title, scope, author, type, bytes, createdAt: Date.now() };
    if (author === 'You') {
      post.author = 'Guest';
      post.guestKey = guestKey(req, res, true);
    }
    await writeFile(join(staging, 'post.json'), JSON.stringify(post), { mode: 0o600 });
    await rename(staging, join(directory, post.id));
    json(res, 201, { video: { ...visiblePost(post, db, req, res), canDelete: true } });
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    throw error;
  }
}

async function readPost(folder) {
  try {
    return JSON.parse(await readFile(join(folder, 'post.json'), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null; // Deleted during a refresh.
  }
}

async function sendClip(req, res, folder, { type, bytes }) {
  const range = req.headers.range;
  let start = 0, end = bytes - 1;
  res.setHeader('Accept-Ranges', 'bytes');
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match) {
      start = match[1] ? Number(match[1]) : Math.max(0, bytes - Number(match[2]));
      if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
    }
    if (!match || start > end) {
      res.setHeader('Content-Range', 'bytes */' + bytes);
      throw new RecordingError(416, 'Invalid byte range.');
    }
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + bytes);
  }
  res.statusCode = range ? 206 : 200;
  const file = await open(join(folder, 'clip'), 'r');
  res.setHeader('Content-Type', type);
  res.setHeader('Content-Length', end - start + 1);
  if (req.method === 'HEAD') {
    await file.close();
    return res.end();
  }
  await pipeline(file.createReadStream({ start, end }), res);
}

async function regularFile(path) {
  try {
    return (await lstat(path)).isFile();
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

// Installed videos have no upload folder. Match a single file in the
// local manifest and keep its discussion under the private data directory.
async function installedIds(installedDir) {
  if (!installedDir) return [];
  const manifest = join(installedDir, 'videos.json');
  if (!await regularFile(manifest)) return [];
  let entries;
  try {
    entries = JSON.parse(await readFile(manifest, 'utf8'));
  } catch (error) {
    // Even a malformed local manifest must leave uploaded videos usable.
    if (error instanceof SyntaxError || error.code === 'ENOENT') return [];
    throw error;
  }
  if (!Array.isArray(entries)) return [];
  const names = new Set(entries.map(entry => entry?.file));
  const files = await readdir(installedDir, { withFileTypes: true });
  return files.filter(file => file.isFile() && names.has(file.name) && /\.(webm|mp4)$/i.test(file.name))
    .map(file => 'local-' + file.name);
}

function discussionPath(directory, id) {
  if (uuid.test(id)) return join(directory, id, 'discussion.json');
  // Never use an installed filename or its URL as a writable path.
  const key = createHash('sha256').update(id).digest('hex');
  return join(directory, 'installed-' + key + '.json');
}

export function createRecordingMiddleware({
  directory, installedDir, readDb, verifiedAuthor, sessionUsername, maxBytes = 100 * 1024 * 1024,
}) {
  // Serialize small discussion edits with deletions. Playback, request
  // bodies and the much larger clip uploads do not hold this queue.
  let lastWrite = Promise.resolve();
  function serialize(edit) {
    const task = lastWrite.then(edit);
    lastWrite = task.catch(() => {});
    return task;
  }

  async function discussion(res, encoded, body) {
    let id;
    try {
      id = decodeURIComponent(encoded);
    } catch {
      throw new RecordingError(400, 'Invalid recording ID.');
    }
    if (uuid.test(id)) {
      const dir = join(directory, id);
      if (!await readPost(dir) || !await regularFile(join(dir, 'clip'))) {
        throw new RecordingError(404, 'Video not found.');
      }
    } else {
      if (!(await installedIds(installedDir)).includes(id)) throw new RecordingError(404, 'Video not found.');
      if (body) await mkdir(directory, { recursive: true, mode: 0o700 });
    }
    const user = sessionUsername(await readDb(), res);
    const data = await videoDiscussion(discussionPath(directory, id), user, body);
    json(res, 200, data);
  }

  return async (req, res, next) => {
    if (!/^\/api\/objexx\/videos(?:[/?]|$)/.test(req.url)) return next();
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'private, no-store');
    try {
      const { host, origin } = req.headers;
      const reading = req.method === 'GET' || req.method === 'HEAD';
      const localHost = ['127.0.0.1', 'localhost', '[::1]'].some(name => host === name + ':' + req.socket.localPort);
      if (!localHost || ((!reading || origin) && origin !== 'http://' + host) ||
          ['cross-site', 'same-site'].includes(req.headers['sec-fetch-site'])) {
        throw new RecordingError(403, 'Open Videos in the local game.');
      }
      const url = new URL(req.url, 'http://' + host);
      if (url.pathname === endpoint) {
        const db = await readDb();
        if (req.method === 'POST') {
          return await upload(req, res, url.searchParams, db, { directory, verifiedAuthor, maxBytes });
        }
        if (req.method !== 'GET') throw new RecordingError(405, 'Method not allowed.');
        const ids = await readdir(directory).catch(error => {
          if (error.code !== 'ENOENT') throw error;
          return [];
        });
        const videos = [];
        for (const id of ids) {
          if (!uuid.test(id)) continue;
          const post = await readPost(join(directory, id));
          if (post) videos.push(visiblePost(post, db, req, res));
        }
        videos.sort((a, b) => b.createdAt - a.createdAt);
        const stats = {};
        for (const id of [...videos.map(post => post.id), ...await installedIds(installedDir)]) {
          stats[id] = await videoStats(discussionPath(directory, id));
        }
        return json(res, 200, { videos, stats });
      }

      const thread = url.pathname.match(/^\/api\/objexx\/videos\/([^/]+)\/discussion$/);
      if (thread) {
        if (req.method === 'GET') return await discussion(res, thread[1]);
        if (req.method !== 'POST') throw new RecordingError(405, 'Method not allowed.');
        const body = await readDiscussionBody(req);
        return await serialize(() => discussion(res, thread[1], body));
      }

      const id = url.pathname.slice(endpoint.length + 1);
      if (!uuid.test(id)) throw new RecordingError(404, 'Video not found.');
      const folder = join(directory, id);
      const post = await readPost(folder);
      if (!post) throw new RecordingError(404, 'Video not found.');
      if (reading) return await sendClip(req, res, folder, post);
      if (req.method !== 'DELETE') throw new RecordingError(405, 'Method not allowed.');
      if (!visiblePost(post, await readDb(), req, res).canDelete) {
        throw new RecordingError(403, 'You can only delete your own videos.');
      }
      await serialize(() => rm(folder, { recursive: true }));
      return json(res, 200, { ok: true });
    } catch (error) {
      if (res.destroyed || res.headersSent) return;
      if (!req.complete) res.setHeader('Connection', 'close');
      if (error instanceof RecordingError) return json(res, error.status, { error: error.message });
      if (error.code === 'ENOENT') return json(res, 404, { error: 'Video not found.' });
      json(res, 500, { error: 'Unable to access local videos.' });
    }
  };
}
