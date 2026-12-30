import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { ownsComment, signedInAs, signInCommenter } from './server/comment-ownership.mjs';
import { addComment, deleteComment, recentComments } from './src/comments.js';
import { forumReplyKey, normalizeForumThreads } from './src/forum.js';
import { WebSocketServer } from 'ws';
import appPackage from './package.json' with { type: 'json' };
import { createRecordingMiddleware } from './server/recordings.mjs';
import { sendPlayerCounts } from './server/player-count.mjs';
import { createSupervanRelay } from './server/supervan-relay.mjs';
import { clampNumber, sanitizePlayerPosition } from './server/player-position.mjs';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const yoyleMusic = '/local-audio/mj.mp3';
const dbFile = join(rootDir, '.objexx-data', 'objexx-db.json');
const messagesLimit = 80;
const playableCharacterIds = new Set(['pen', 'marker', 'liy']);
const favoriteObjects = ['Pen', 'Marker', 'Liy'];

export default defineConfig(({ mode }) => ({
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.objexx-data/**'] },
    watch: { ignored: ['**/.objexx-data/**'] },
  },
  define: {
    'import.meta.env.OBJEXX_VERSION': JSON.stringify(appPackage.version),
    'import.meta.env.OBJEXX_BUILD': JSON.stringify(getBuildNumber()),
    'import.meta.env.OBJEXX_LOCAL_VIDEOS': JSON.stringify(
      mode !== 'private-preview' && existsSync(join(rootDir, 'public/local-scenes/videos.json')),
    ),
    'import.meta.env.OBJEXX_VASE_FILMS': JSON.stringify(
      mode !== 'private-preview' && [...playableCharacterIds].every(id =>
        existsSync(join(rootDir, 'public/local-scenes', id + '.mp4'))) ? '/local-scenes/' : '',
    ),
    'import.meta.env.OBJEXX_TREE_SOUND': JSON.stringify(
      mode !== 'private-preview' && existsSync(join(rootDir, 'public/local-audio/fx/bonk.mp3')),
    ),
    'import.meta.env.OBJEXX_LANDING_SOUND': JSON.stringify(
      mode !== 'private-preview' && existsSync(join(rootDir, 'public/local-audio/fx/landing.mp3')),
    ),
    'import.meta.env.OBJEXX_ZAP_SOUND': JSON.stringify(
      mode !== 'private-preview' && existsSync(join(rootDir, 'public/local-audio/fx/zap.mp3')),
    ),
    'import.meta.env.OBJEXX_EFFECTS': JSON.stringify(
      mode !== 'private-preview' && ['motor', 'brakes', 'horn', 'splash', 'swim', 'dive'].every(id =>
        existsSync(join(rootDir, 'public/local-audio/fx', id + '.mp3'))) ? '/local-audio/fx/' : '',
    ),
    // This optional local track is excluded from the approved preview bundle.
    'import.meta.env.OBJEXX_YOYLE_MUSIC': JSON.stringify(
      mode !== 'private-preview' && existsSync(join(rootDir, 'public', yoyleMusic)) ? yoyleMusic : '',
    ),
  },
  publicDir: mode === 'private-preview' ? false : 'public',
  plugins: [
    yoyleMapPlugin(),
    ...(mode === 'private-preview' ? [] : [objexxPublicDataPlugin(), objexxMultiplayerPlugin()]),
  ],
}));

function yoyleMapPlugin() {
  return {
    name: 'objexx-yoyle-map',
    buildStart() {
      const assets = join(rootDir, 'public/assets/yoyle');
      const city = statSync(join(assets, 'city.bin'), { throwIfNoEntry: false });
      if (city?.size === 8 + 278806 * 30 && existsSync(join(assets, 'textures.json'))) return;
      execFileSync(process.execPath, ['scripts/import-yoyle.mjs'], { cwd: rootDir, stdio: 'inherit' });
    },
  };
}

function getBuildNumber() {
  try {
    return execFileSync('git', ['--git-dir=.git', 'rev-list', '--count', 'HEAD'], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    // ZIP downloads have no Git history. Use the UTC build date and time.
    return new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '.');
  }
}

function objexxMultiplayerPlugin() {
  return {
    name: 'objexx-multiplayer',
    configureServer(server) {
      if (!server.httpServer || server.httpServer.__objexxMultiplayer) return;

      const wss = new WebSocketServer({ noServer: true });
      const players = new Map();
      const rides = createSupervanRelay(players, sendSocket);

      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/objexx-players') return next();
        sendPlayerCounts(req, res, players);
      });
      server.httpServer.__objexxMultiplayer = wss;
      server.httpServer.on('upgrade', (req, socket, head) => {
        const url = new URL(req.url || '/', 'http://objexx.local');
        if (url.pathname !== '/objexx-multiplayer') return;

        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit('connection', ws, req);
        });
      });

      wss.on('connection', (socket) => {
        const id = `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
        const playerState = getDefaultPlayerState(id);
        rides.expire();
        players.set(id, { socket, state: playerState });

        sendSocket(socket, {
          type: 'hello',
          supervans: rides.snapshots(),
          id,
          players: [...players.values()]
            .map((entry) => entry.state)
            .filter((state) => state.id !== id),
        });
        broadcastMultiplayer(players, { type: 'player-joined', player: playerState }, socket);

        socket.on('message', (raw) => {
          let message;

          try {
            message = JSON.parse(String(raw));
          } catch {
            return;
          }

          if (message?.type === 'state') {
            const entry = players.get(id);
            if (!entry) return;

            entry.state = sanitizePlayerState(message.player, entry.state);
            players.set(id, entry);
            rides.update(entry.state, message.supervan);
            broadcastMultiplayer(players, { type: 'player-state', player: entry.state }, socket);
            return;
          }

          if (message?.type === 'chat') {
            const entry = players.get(id);
            if (!entry) return;

            const text = String(message.text ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
            if (!text) return;

            broadcastMultiplayer(players, {
              type: 'chat',
              id,
              name: entry.state.name,
              text,
            }, socket);
            return;
          }

          if (message?.type === 'interaction') {
            const entry = players.get(id);
            if (!entry) return;

            broadcastMultiplayer(players, {
              type: 'interaction',
              fromId: id,
              fromName: entry.state.name,
              targetId: String(message.targetId || ''),
              action: 'wave',
            });
          }
        });

        socket.on('close', () => {
          players.delete(id);
          rides.leave(id);
          broadcastMultiplayer(players, { type: 'player-left', id });
        });
      });
    },
  };
}

function getDefaultPlayerState(id) {
  return {
    id,
    name: 'Guest',
    characterId: 'pen',
    x: 0,
    y: 0,
    z: 0,
    rotationY: 0,
    speed: 0,
    placeId: 'neighborhood',
    insideHouseId: null,
    updatedAt: Date.now(),
  };
}

function sanitizePlayerState(candidate, current) {
  const state = { ...current, ...candidate };
  return {
    id: current.id,
    name: sanitizeUsername(state.name) || 'Guest',
    characterId: playableCharacterIds.has(state.characterId) ? state.characterId : 'pen',
    ...sanitizePlayerPosition(candidate, current),
    rotationY: clampNumber(state.rotationY, -Math.PI * 4, Math.PI * 4),
    speed: clampNumber(state.speed, 0, 20),
    insideHouseId: state.insideHouseId ? String(state.insideHouseId).slice(0, 24) : null,
    updatedAt: Date.now(),
  };
}

function broadcastMultiplayer(players, message, exceptSocket = null) {
  for (const { socket } of players.values()) {
    if (socket === exceptSocket || socket.readyState !== 1) continue;
    sendSocket(socket, message);
  }
}

function sendSocket(socket, message) {
  if (socket.readyState !== 1) return;
  socket.send(JSON.stringify(message));
}

function objexxPublicDataPlugin() {
  return {
    name: 'objexx-public-data',
    configureServer(server) {
      server.middlewares.use(createRecordingMiddleware({
        directory: join(rootDir, '.objexx-data', 'videos'),
        installedDir: join(rootDir, 'public', 'local-scenes'),
        readDb, verifiedAuthor: videoAuthor, sessionUsername,
      }));
      let lastWrite = Promise.resolve();
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/objexx')) {
          next();
          return;
        }

        if (req.method === 'OPTIONS') {
          sendJson(res, 204, {});
          return;
        }

        let releaseWrite;
        try {
          const url = new URL(req.url, 'http://objexx.local');
          const action = url.pathname.replace(/^\/api\/objexx\/?/, '') || 'state';

          if (req.method === 'GET') {
            if (action === 'state') {
              sendJson(res, 200, publicState(await readDb(), res));
              return;
            }

            if (action === 'messages') {
              await handleMessagesList(url, res);
              return;
            }

            sendJson(res, 404, { error: 'Objexx API route not found.' });
            return;
          }

          if (req.method !== 'POST') {
            sendJson(res, 405, { error: 'Method not allowed.' });
            return;
          }

          const body = await readJsonBody(req);

          // All edits read and replace the same file. Let each POST finish
          // before the next reads it, even when players reply together.
          const previous = lastWrite;
          lastWrite = new Promise(resolve => { releaseWrite = resolve; });
          await previous;
          switch (action) {
            case 'migrate':
              await handleMigrate(body, res);
              return;
            case 'register':
              await handleRegister(body, res);
              return;
            case 'login':
              await handleLogin(body, res);
              return;
            case 'profile':
              await handleProfile(body, res);
              return;
            case 'follow':
              await handleFollow(body, res);
              return;
            case 'comments':
              await handleComment(body, res);
              return;
            case 'comments/delete':
              await handleDeleteComment(body, res);
              return;
            case 'forum':
              await handleForumThread(body, res);
              return;
            case 'forum/reply':
            case 'forum/delete-reply':
              await handleForumReply(body, res, action === 'forum/delete-reply');
              return;
            case 'messages':
              await handleMessage(body, res);
              return;
            default:
              sendJson(res, 404, { error: 'Objexx API route not found.' });
          }
        } catch (error) {
          console.error('[objexx-public-data]', error);
          sendJson(res, 500, { error: 'Objexx public data failed.' });
        } finally {
          releaseWrite?.();
        }
      });
    },
  };
}

async function handleMigrate(body, res) {
  const db = await readDb();
  const accounts = body?.accounts && typeof body.accounts === 'object' ? body.accounts : {};
  const profiles = body?.profiles && typeof body.profiles === 'object' ? body.profiles : {};
  const follows = body?.follows && typeof body.follows === 'object' ? body.follows : {};
  const comments = Array.isArray(body?.comments) ? body.comments : [];
  const forumThreads = Array.isArray(body?.forumThreads) ? body.forumThreads : [];
  const messages = Array.isArray(body?.messages) ? body.messages : [];

  for (const account of Object.values(accounts)) {
    const username = sanitizeUsername(account?.username);
    const password = String(account?.password ?? '');
    const key = getUserKey(username);

    if (db.accounts[key] || validateAccount(username, password)) continue;

    db.accounts[key] = {
      username,
      password,
      createdAt: Number(account.createdAt) || Date.now(),
    };
    db.profiles[key] = db.profiles[key] || getDefaultProfile(username);
  }

  for (const [profileKey, profile] of Object.entries(profiles)) {
    const key = getUserKey(profile?.username || profileKey);
    if (!db.accounts[key] || isArchived(db.accounts[key])) continue;

    const incoming = sanitizeProfile(profile, db.accounts[key].username);
    const current = db.profiles[key];

    if (
      !current ||
      (incoming.updatedAt || 0) >= (current.updatedAt || 0) ||
      (isDefaultProfile(current, db.accounts[key].username) &&
        isEditedProfile(incoming, db.accounts[key].username))
    ) {
      db.profiles[key] = incoming;
    }
  }

  for (const [follower, targets] of Object.entries(follows)) {
    const followerKey = getUserKey(follower);
    if (!db.accounts[followerKey] || isArchived(db.accounts[followerKey]) || !Array.isArray(targets)) continue;

    db.follows[followerKey] = [...new Set(targets.map(getUserKey))]
      .filter((targetKey) => db.accounts[targetKey] && targetKey !== followerKey)
      .slice(0, 100);
  }

  // Existing installations already migrate their local accounts on startup.
  // Restore comment access only when the saved login matches the server.
  const activeKey = getUserKey(body?.sessionUsername);
  const account = db.accounts[activeKey];
  if (account?.password && !isArchived(account) && account.password === accounts[activeKey]?.password) {
    signInCommenter(res, account);
  }
  mergeVerifiedDiscussions(db, res, comments, forumThreads);

  const knownMessageIds = new Set(db.messages.map((message) => message.id));
  for (const message of messages) {
    const cleaned = sanitizeMessage(message, db);
    if (!cleaned || knownMessageIds.has(cleaned.id)) continue;
    knownMessageIds.add(cleaned.id);
    db.messages.push(cleaned);
  }
  db.messages = db.messages
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, messagesLimit);

  await writeDb(db);
  sendJson(res, 200, publicState(db, res));
}

async function handleRegister(body, res) {
  const username = sanitizeUsername(body?.username);
  const password = String(body?.password ?? '');
  const error = validateAccount(username, password);

  if (error) {
    sendJson(res, 400, { error });
    return;
  }

  const db = await readDb();
  const key = getUserKey(username);

  if (db.accounts[key]) {
    sendJson(res, 409, { error: 'That username is already registered.' });
    return;
  }

  db.accounts[key] = {
    username,
    password,
    createdAt: Date.now(),
  };
  db.profiles[key] = db.profiles[key] || getDefaultProfile(username);
  signInCommenter(res, db.accounts[key]);
  await writeDb(db);
  sendJson(res, 200, { username, state: publicState(db, res) });
}

async function handleLogin(body, res) {
  const username = sanitizeUsername(body?.username);
  const password = String(body?.password ?? '');
  const db = await readDb();
  const account = db.accounts[getUserKey(username)];

  if (!username || !password) {
    sendJson(res, 400, { error: 'Type a username and password first.' });
    return;
  }

  if (!account || isArchived(account) || account.password !== password) {
    sendJson(res, 401, { error: 'Username or password is wrong.' });
    return;
  }

  const firstSignIn = !account.commentKey;
  signInCommenter(res, account);
  if (firstSignIn) await writeDb(db);
  sendJson(res, 200, { username: account.username, state: publicState(db, res) });
}

async function handleProfile(body, res) {
  const username = sanitizeUsername(body?.username);
  const db = await readDb();
  const key = getUserKey(username);

  if (!db.accounts[key] || isArchived(db.accounts[key])) {
    sendJson(res, 404, { error: 'Register or login before saving a public page.' });
    return;
  }

  db.profiles[key] = sanitizeProfile(body?.profile, db.accounts[key].username);
  await writeDb(db);
  sendJson(res, 200, { username: db.accounts[key].username, state: publicState(db, res) });
}

async function handleFollow(body, res) {
  const follower = getUserKey(body?.follower);
  const target = getUserKey(body?.target);
  const db = await readDb();

  if (!db.accounts[follower] || isArchived(db.accounts[follower])) {
    sendJson(res, 404, { error: 'Login before following people.' });
    return;
  }

  if (!db.accounts[target]) {
    sendJson(res, 404, { error: 'That account does not exist.' });
    return;
  }

  if (follower === target) {
    sendJson(res, 400, { error: 'You cannot follow yourself.' });
    return;
  }

  const following = body?.following !== false;
  const current = new Set(db.follows[follower] || []);

  if (following) {
    current.add(target);
  } else {
    current.delete(target);
  }

  db.follows[follower] = [...current].filter((targetKey) => db.accounts[targetKey]);
  await writeDb(db);
  sendJson(res, 200, publicState(db, res));
}

function isArchived(account) {
  return account?.archived === true || getUserKey(account?.username) === 'objexx';
}

function verifiedAuthor(db, res, author) {
  if (typeof author !== 'string') return null;
  const key = getUserKey(author);
  const account = db.accounts[key];
  return !isArchived(account) && signedInAs(res, account) ? account.username : null;
}

// The gallery supports browser-owned guest uploads. Text discussions require
// the author to be signed in, even when restoring an old offline copy.
function videoAuthor(db, res, author) {
  if (!author || ['guest', 'you'].includes(getUserKey(author))) return 'You';
  return verifiedAuthor(db, res, author);
}

function mergeVerifiedDiscussions(db, res, comments, threads) {
  const user = sessionUsername(db, res);
  if (!user) return;
  const ownPost = row => {
    if (!row || row.deleted || !['string', 'number'].includes(typeof row.id) || !String(row.id)) return null;
    if (verifiedAuthor(db, res, row.author) !== user) return null;
    return { ...row, id: String(row.id), author: user };
  };

  // Normal posting has a rolling limit, but restoring browser data should
  // never evict an existing server post just because the copy is newer.
  function retainsAll(before, after) {
    const ids = new Set(after.map(post => post.id));
    return before.every(post => ids.has(post.id));
  }

  const removed = new Set(db.deletedCommentIds);
  const incoming = comments.map(ownPost).filter(post => post && !removed.has(post.id));
  const merged = recentComments([...db.comments, ...incoming]);
  if (retainsAll(db.comments, merged)) db.comments = merged;

  // A player may restore a reply to another author's existing topic, but
  // cannot create the other author's topic, change its title or act for them.
  const known = new Map(db.forumThreads.map(thread => [thread.id, thread]));
  const copies = [];
  for (const thread of threads) {
    const original = known.get(String(thread?.id)) || ownPost(thread);
    if (!original) continue;
    const replies = Array.isArray(thread?.replies) ? thread.replies.map(ownPost).filter(Boolean) : [];
    copies.push({ ...original, replies });
  }
  const combined = normalizeForumThreads([...db.forumThreads, ...copies], new Set(db.deletedForumReplyIds));
  if (retainsAll(db.forumThreads, combined)) {
    for (const thread of combined) {
      const old = known.get(thread.id);
      if (old && !retainsAll(old.replies, thread.replies)) thread.replies = old.replies;
    }
    db.forumThreads = combined;
  }
}

async function handleComment(body, res) {
  const db = await readDb();
  const author = verifiedAuthor(db, res, body?.author);
  if (!author) {
    sendJson(res, 403, { error: 'Log in again before posting a comment.' });
    return;
  }
  const result = addComment(db.comments, { ...body, author });
  if (result.error) {
    sendJson(res, 400, { error: result.error });
    return;
  }
  db.comments = result.comments;
  await writeDb(db);
  sendJson(res, 200, publicState(db, res));
}

async function handleDeleteComment(body, res) {
  const db = await readDb();
  const result = deleteComment(db.comments, body ?? {}, comment => ownsComment(db, res, comment));
  if (result.error) {
    sendJson(res, 403, { error: result.error });
    return;
  }
  db.comments = result.comments;
  db.deletedCommentIds.push(body.id);
  await writeDb(db);
  sendJson(res, 200, publicState(db, res));
}

async function handleForumThread(body, res) {
  const db = await readDb();
  const author = verifiedAuthor(db, res, body?.author);
  if (!author) {
    sendJson(res, 403, { error: 'Log in again before starting a thread.' });
    return;
  }

  const [thread] = normalizeForumThreads([{
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: body?.title,
    body: body?.body,
    author,
    createdAt: Date.now(),
  }]);
  if (!thread) {
    sendJson(res, 400, { error: 'Type a title and post first.' });
    return;
  }
  db.forumThreads = normalizeForumThreads([thread, ...db.forumThreads]);
  await writeDb(db);
  sendJson(res, 200, publicState(db, res));
}

function ownsForumReply(db, res, thread, reply) {
  return ownsComment(
    { accounts: db.accounts, guestCommentOwners: db.guestForumReplyOwners },
    res,
    { ...reply, id: forumReplyKey(thread.id, reply.id) },
  );
}

async function handleForumReply(body, res, remove) {
  const db = await readDb();
  const thread = db.forumThreads.find(thread => thread.id === body?.threadId);
  if (!thread) {
    sendJson(res, 404, { error: 'That thread is no longer available.' });
    return;
  }

  if (remove) {
    const result = deleteComment(thread.replies, { id: body.id }, reply => ownsForumReply(db, res, thread, reply));
    if (result.error) {
      sendJson(res, 403, { error: result.error });
      return;
    }
    thread.replies = result.comments;
    db.deletedForumReplyIds.push(forumReplyKey(thread.id, body.id));
  } else {
    const author = verifiedAuthor(db, res, body.author);
    if (!author) {
      sendJson(res, 403, { error: 'Log in again before replying.' });
      return;
    }
    if (typeof body.text !== 'string' || !body.text.trim()) {
      sendJson(res, 400, { error: 'Type a reply first.' });
      return;
    }
    const result = addComment(thread.replies, { text: body.text, parentId: body.parentId, author });
    if (result.error) {
      sendJson(res, 400, { error: result.error });
      return;
    }
    thread.replies = result.comments;
  }
  await writeDb(db);
  sendJson(res, 200, publicState(db, res));
}

async function handleMessagesList(url, res) {
  const username = sanitizeUsername(url.searchParams.get('username'));
  const db = await readDb();
  const userKey = getUserKey(username);

  if (!db.accounts[userKey]) {
    sendJson(res, 404, { error: 'Login before reading messages.' });
    return;
  }

  sendJson(res, 200, { messages: messagesForUser(db, userKey) });
}

async function handleMessage(body, res) {
  const db = await readDb();
  const message = sanitizeMessage(body, db);

  if (!message) {
    sendJson(res, 400, { error: 'Pick a member and type a subject and message.' });
    return;
  }

  const fromKey = getUserKey(message.from);
  const toKey = getUserKey(message.to);

  if (!db.accounts[fromKey]) {
    sendJson(res, 404, { error: 'Login before sending messages.' });
    return;
  }

  if (!db.accounts[toKey]) {
    sendJson(res, 404, { error: 'That member does not exist.' });
    return;
  }

  if (fromKey === toKey) {
    sendJson(res, 400, { error: 'You cannot message yourself.' });
    return;
  }

  db.messages.unshift(message);
  db.messages = db.messages.slice(0, messagesLimit);
  await writeDb(db);
  sendJson(res, 200, { messages: messagesForUser(db, fromKey) });
}

async function readJsonBody(req) {
  const chunks = [];

  for await (const chunk of req) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};

  return JSON.parse(raw);
}

async function readDb() {
  try {
    const raw = await readFile(dbFile, 'utf8');
    return normalizeDb(JSON.parse(raw));
  } catch {
    return createDb();
  }
}

async function writeDb(db) {
  const normalized = normalizeDb(db);
  await mkdir(dirname(dbFile), { recursive: true });
  const tempFile = `${dbFile}.tmp`;
  await writeFile(tempFile, `${JSON.stringify(normalized, null, 2)}\n`);
  await rename(tempFile, dbFile);
}

function createDb() {
  return {
    accounts: {},
    profiles: {},
    follows: {},
    comments: [],
    deletedCommentIds: [],
    guestCommentOwners: {},
    forumThreads: [],
    deletedForumReplyIds: [],
    guestForumReplyOwners: {},
    messages: [],
  };
}

function normalizeDb(db) {
  const comments = recentComments(db?.comments);
  const guestCommentOwners = {};
  for (const c of comments) {
    const key = db?.guestCommentOwners?.[c.id];
    if (!c.deleted && typeof key === 'string') guestCommentOwners[c.id] = key;
  }
  const forumThreads = normalizeForumThreads(db?.forumThreads);
  const guestForumReplyOwners = {};
  for (const thread of forumThreads) {
    for (const reply of thread.replies) {
      const id = forumReplyKey(thread.id, reply.id);
      const key = db?.guestForumReplyOwners?.[id];
      if (!reply.deleted && typeof key === 'string') guestForumReplyOwners[id] = key;
    }
  }
  return {
    accounts: db?.accounts && typeof db.accounts === 'object' ? db.accounts : {},
    profiles: db?.profiles && typeof db.profiles === 'object' ? db.profiles : {},
    follows: db?.follows && typeof db.follows === 'object' ? db.follows : {},
    comments,
    guestCommentOwners,
    deletedCommentIds: Array.isArray(db?.deletedCommentIds) ? db.deletedCommentIds : [],
    forumThreads,
    guestForumReplyOwners,
    deletedForumReplyIds: Array.isArray(db?.deletedForumReplyIds) ? db.deletedForumReplyIds : [],
    messages: Array.isArray(db?.messages) ? db.messages.slice(0, messagesLimit) : [],
  };
}

function sessionUsername(db, res) {
  return Object.values(db.accounts).find(account => !isArchived(account) && signedInAs(res, account))?.username ?? null;
}

function publicState(db, res) {
  const followers = countFollowers(db.follows);
  const people = Object.entries(db.accounts)
    .map(([key, account]) => ({
      username: account.username,
      ...(isArchived(account) ? { archived: true } : {}),
      createdAt: account.createdAt || Date.now(),
      profile: db.profiles[key] || getDefaultProfile(account.username),
      followersCount: followers[key] || 0,
      followingCount: Array.isArray(db.follows[key]) ? db.follows[key].length : 0,
    }))
    .sort((a, b) => a.username.localeCompare(b.username));

  return {
    sessionUsername: sessionUsername(db, res),
    people,
    comments: db.comments,
    ownCommentIds: db.comments.filter(c => ownsComment(db, res, c)).map(c => c.id),
    forumThreads: db.forumThreads,
    ownForumReplyIds: db.forumThreads.flatMap(thread => thread.replies
      .filter(reply => ownsForumReply(db, res, thread, reply))
      .map(reply => forumReplyKey(thread.id, reply.id))),
    follows: db.follows,
    serverTime: Date.now(),
  };
}

function countFollowers(follows) {
  const counts = {};

  for (const targets of Object.values(follows)) {
    if (!Array.isArray(targets)) continue;

    for (const target of targets) {
      counts[target] = (counts[target] || 0) + 1;
    }
  }

  return counts;
}

function getDefaultProfile(username) {
  return {
    username,
    displayName: username,
    tagline: 'Objects have started acting strange.',
    about: 'This Objexx page has not been edited yet.',
    object: 'Pen',
    color: 'Classic Blue',
    updatedAt: Date.now(),
  };
}

function sanitizeProfile(profile, username) {
  return {
    username,
    displayName: String(profile?.displayName || username).trim().replace(/\s+/g, ' ').slice(0, 20) || username,
    tagline: String(profile?.tagline || 'Objects have started acting strange.')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 64),
    about: String(profile?.about || 'This Objexx page has not been edited yet.')
      .trim()
      .replace(/\s+/g, ' ')
      .slice(0, 240),
    object: favoriteObjects.includes(profile?.object)
      ? profile.object
      : 'Pen',
    color: ['Classic Blue', 'Brick Red', 'Grass Green', 'Quiet Gray'].includes(profile?.color)
      ? profile.color
      : 'Classic Blue',
    updatedAt: Number(profile?.updatedAt) || Date.now(),
  };
}

function isEditedProfile(profile, username) {
  return !isDefaultProfile(profile, username);
}

function isDefaultProfile(profile, username) {
  const defaults = getDefaultProfile(username);

  return (
    String(profile?.displayName || '') === defaults.displayName &&
    String(profile?.tagline || '') === defaults.tagline &&
    String(profile?.about || '') === defaults.about &&
    String(profile?.object || '') === defaults.object &&
    String(profile?.color || '') === defaults.color
  );
}

function sanitizeMessage(message, db) {
  const fromKey = getUserKey(message?.from);
  const toKey = getUserKey(message?.to);
  const subject = String(message?.subject ?? '').trim().replace(/\s+/g, ' ').slice(0, 48);
  const body = String(message?.body ?? '').trim().replace(/\s+/g, ' ').slice(0, 220);
  const from = db?.accounts?.[fromKey]?.username || sanitizeUsername(message?.from);
  const to = db?.accounts?.[toKey]?.username || sanitizeUsername(message?.to);

  if (!from || !to || !subject || !body) return null;

  return {
    id: String(message?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    from,
    to,
    subject,
    body,
    createdAt: Number(message?.createdAt) || Date.now(),
  };
}

function messagesForUser(db, userKey) {
  return db.messages
    .filter((message) => getUserKey(message.from) === userKey || getUserKey(message.to) === userKey)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, messagesLimit);
}

function validateAccount(username, password) {
  if (!username || !password) return 'Type a username and password first.';
  if (['objexx', 'guest', 'you'].includes(getUserKey(username))) return 'That username is reserved.';
  if (username.length < 3 || username.length > 16) return 'Username must be 3-16 characters.';
  if (!/^[a-z0-9_]+$/i.test(username)) return 'Use letters, numbers, or underscores.';
  if (password.length < 4) return 'Password must be at least 4 characters.';
  return '';
}

function sanitizeUsername(value) {
  return String(value ?? '').trim().replace(/\s+/g, '_').slice(0, 16);
}

function getUserKey(username) {
  return sanitizeUsername(username).toLowerCase();
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(status === 204 ? '' : JSON.stringify(payload));
}
