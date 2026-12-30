import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { sendPlayerCounts } from './player-count.mjs';
import { createSupervanRelay } from './supervan-relay.mjs';
import { clampNumber, sanitizePlayerPosition } from './player-position.mjs';

const cookieName = '__Host-objexx-preview';
const localCookieName = 'objexx-preview-local';
const loginPath = '/_objexx/login';
const logoutPath = '/_objexx/logout';
const sessionPath = '/_objexx/session';
const multiplayerPath = '/objexx-multiplayer';
const defaultLimits = Object.freeze({
  loginAttempts: 5,
  loginWindowMs: 15 * 60 * 1000,
  sessionTtlMs: 8 * 60 * 60 * 1000,
  maxSessions: 64,
  maxPlayers: 10,
  maxSocketsPerSession: 2,
  maxUpgradesPerIp: 5,
  upgradeWindowMs: 60 * 1000,
  maxStateMessages: 20,
  stateWindowMs: 1000,
  maxChatMessages: 5,
  chatWindowMs: 10 * 1000,
  maxInteractions: 10,
  interactionWindowMs: 10 * 1000,
  maxLoginBodyBytes: 1024,
  maxWebSocketPayloadBytes: 4096,
  maxBufferedBytes: 64 * 1024,
});

export function createPrivatePreviewServer(options) {
  const {
    accessKey,
    allowedOrigins,
    allowedHosts,
    distDir,
    secureCookies = true,
    trustLoopbackProxy = false,
    logger = console,
    now = () => Date.now(),
    limits: limitOverrides = {},
  } = options ?? {};
  const limits = { ...defaultLimits, ...limitOverrides };
  const sessionCookieName = secureCookies ? cookieName : localCookieName;
  const origins = allowedOrigins instanceof Set ? allowedOrigins : new Set(allowedOrigins ?? []);
  const hosts = allowedHosts instanceof Set ? allowedHosts : new Set(allowedHosts ?? []);
  const absoluteDistDir = resolve(String(distDir || 'private-dist'));

  if (typeof accessKey !== 'string' || accessKey.length < 20) {
    throw new Error('OBJEXX_PREVIEW_ACCESS_KEY must contain at least 20 characters.');
  }
  if (origins.size === 0) {
    throw new Error('At least one exact preview origin is required.');
  }
  if (hosts.size === 0) {
    throw new Error('At least one exact preview host is required.');
  }
  if (!existsSync(absoluteDistDir) || !statSync(absoluteDistDir).isDirectory()) {
    throw new Error(`Private preview build not found at ${absoluteDistDir}.`);
  }

  const sessions = new Map();
  const failedLogins = new Map();
  const upgradeAttempts = new Map();
  const players = new Map();
  const rides = createSupervanRelay(players, (socket, message) => sendSocket(socket, message, limits));
  let guestSequence = 0;

  const wss = new WebSocketServer({
    noServer: true,
    maxPayload: limits.maxWebSocketPayloadBytes,
    perMessageDeflate: false,
  });
  const server = createServer(
    {
      maxHeaderSize: 16 * 1024,
      requestTimeout: 15_000,
      headersTimeout: 10_000,
      keepAliveTimeout: 5_000,
    },
    async (request, response) => {
      setSecurityHeaders(response, secureCookies, origins);

      try {
        await handleRequest(request, response);
      } catch (error) {
        logger.error('[private-preview]', error);
        sendText(response, 500, 'Private preview request failed.');
      }
    },
  );

  server.on('upgrade', (request, socket, head) => {
    setUpgradeTimeout(socket);

    try {
      const requestUrl = new URL(request.url || '/', 'http://objexx.invalid');
      const clientIp = getClientIp(request, trustLoopbackProxy);
      const session = getSession(request);

      if (requestUrl.pathname !== multiplayerPath) {
        rejectUpgrade(socket, 404, 'Not Found');
        return;
      }
      if (!hostAllowed(request, hosts)) {
        rejectUpgrade(socket, 421, 'Misdirected Request');
        return;
      }
      if (!originAllowed(request, origins)) {
        rejectUpgrade(socket, 403, 'Forbidden');
        return;
      }
      if (!session) {
        rejectUpgrade(socket, 401, 'Unauthorized');
        return;
      }
      if (!consumeWindow(upgradeAttempts, clientIp, limits.maxUpgradesPerIp, limits.upgradeWindowMs, now())) {
        rejectUpgrade(socket, 429, 'Too Many Requests');
        return;
      }
      if (players.size >= limits.maxPlayers) {
        rejectUpgrade(socket, 503, 'Preview Full');
        return;
      }
      if (session.sockets.size >= limits.maxSocketsPerSession) {
        rejectUpgrade(socket, 429, 'Too Many Connections');
        return;
      }

      wss.handleUpgrade(request, socket, head, (webSocket) => {
        wss.emit('connection', webSocket, request, session);
      });
    } catch (error) {
      logger.warn('[private-preview] WebSocket upgrade rejected.', error);
      rejectUpgrade(socket, 400, 'Bad Request');
    }
  });

  wss.on('connection', (socket, request, session) => {
    const id = `player-${randomBytes(9).toString('base64url')}`;
    const name = `Guest ${++guestSequence}`;
    const state = getDefaultPlayerState(id, name);
    const entry = {
      socket,
      session,
      state,
      alive: true,
      rates: new Map(),
    };

    rides.expire(now());
    players.set(id, entry);
    session.sockets.add(socket);
    socket.__objexxPlayerId = id;

    sendSocket(socket, {
      type: 'hello',
      supervans: rides.snapshots(),
      id,
      players: [...players.values()]
        .filter((player) => player !== entry)
        .map((player) => player.state),
    }, limits);
    broadcast(players, { type: 'player-joined', player: state }, socket, limits);

    socket.on('pong', () => {
      entry.alive = true;
    });
    socket.on('message', (raw) => {
      handleSocketMessage(entry, raw, players, rides, limits, now());
    });
    socket.on('close', () => {
      removePlayer(entry, players, rides, limits);
    });
    socket.on('error', () => {
      socket.close();
    });
  });

  const maintenanceTimer = setInterval(() => {
    const currentTime = now();
    pruneWindowMap(failedLogins, limits.loginWindowMs, currentTime);
    pruneWindowMap(upgradeAttempts, limits.upgradeWindowMs, currentTime);

    for (const [digest, session] of sessions) {
      if (session.expiresAt <= currentTime) {
        revokeSession(digest, session, sessions);
      }
    }

    for (const entry of players.values()) {
      if (!entry.alive) {
        entry.socket.terminate();
        continue;
      }
      entry.alive = false;
      entry.socket.ping();
    }
  }, 30_000);
  maintenanceTimer.unref();

  async function handleRequest(request, response) {
    const requestUrl = new URL(request.url || '/', 'http://objexx.invalid');

    if (!hostAllowed(request, hosts)) {
      sendText(response, 421, 'Misdirected request.');
      return;
    }

    if (requestUrl.pathname === loginPath) {
      response.setHeader('Cache-Control', 'no-store');
      if (request.method === 'GET' || request.method === 'HEAD') {
        sendHtml(response, 200, renderLoginPage(), request.method === 'HEAD');
        return;
      }
      if (request.method !== 'POST') {
        response.setHeader('Allow', 'GET, HEAD, POST');
        sendText(response, 405, 'Method not allowed.');
        return;
      }
      await handleLogin(request, response);
      return;
    }

    const session = getSession(request);
    if (!session) {
      response.setHeader('Cache-Control', 'no-store');
      if (request.method === 'GET' || request.method === 'HEAD') {
        response.statusCode = 303;
        response.setHeader('Location', loginPath);
        response.end();
      } else {
        sendText(response, 401, 'Preview access required.');
      }
      return;
    }

    if (requestUrl.pathname === logoutPath) {
      response.setHeader('Cache-Control', 'no-store');
      if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        sendText(response, 405, 'Method not allowed.');
        return;
      }
      if (!originAllowed(request, origins)) {
        sendText(response, 403, 'Invalid request origin.');
        return;
      }
      revokeSession(session.digest, session, sessions);
      response.setHeader('Set-Cookie', clearSessionCookie(sessionCookieName, secureCookies));
      response.statusCode = 303;
      response.setHeader('Location', loginPath);
      response.end();
      return;
    }

    if (requestUrl.pathname === '/objexx-players') {
      sendPlayerCounts(request, response, players);
      return;
    }

    if (requestUrl.pathname === sessionPath) {
      response.setHeader('Cache-Control', 'no-store');
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.setHeader('Allow', 'GET, HEAD');
        sendText(response, 405, 'Method not allowed.');
        return;
      }
      sendJson(response, 200, { authenticated: true, expiresAt: session.expiresAt }, request.method === 'HEAD');
      return;
    }

    if (requestUrl.pathname.startsWith('/api/objexx')) {
      response.setHeader('Cache-Control', 'no-store');
      sendJson(response, 410, { error: 'Account and social APIs are disabled in private preview.' });
      return;
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      sendText(response, 405, 'Method not allowed.');
      return;
    }

    serveStatic(requestUrl.pathname, request, response, absoluteDistDir);
  }

  async function handleLogin(request, response) {
    if (!originAllowed(request, origins)) {
      sendHtml(response, 403, renderLoginPage('That request did not come from the preview site.'));
      return;
    }

    const clientIp = getClientIp(request, trustLoopbackProxy);
    const bucket = getActiveWindow(failedLogins, clientIp, limits.loginWindowMs, now());
    if (bucket.length >= limits.loginAttempts) {
      response.setHeader('Retry-After', String(Math.ceil(limits.loginWindowMs / 1000)));
      sendHtml(response, 429, renderLoginPage('Too many attempts. Try again later.'));
      return;
    }

    const contentType = String(request.headers['content-type'] || '').split(';', 1)[0].trim();
    if (contentType !== 'application/x-www-form-urlencoded') {
      sendHtml(response, 415, renderLoginPage('The access form was not submitted correctly.'));
      return;
    }

    let body;
    try {
      body = await readLimitedBody(request, limits.maxLoginBodyBytes);
    } catch (error) {
      if (error.code === 'BODY_TOO_LARGE') {
        sendHtml(response, 413, renderLoginPage('The access request was too large.'));
        return;
      }
      throw error;
    }

    const submittedKey = new URLSearchParams(body).get('accessKey') || '';
    if (!constantTimeMatches(accessKey, submittedKey)) {
      recordWindowEvent(failedLogins, clientIp, now());
      sendHtml(response, 401, renderLoginPage('That access key was not accepted.'));
      return;
    }

    if (sessions.size >= limits.maxSessions) {
      sendHtml(response, 503, renderLoginPage('The preview is full right now.'));
      return;
    }

    failedLogins.delete(clientIp);
    const token = randomBytes(32).toString('base64url');
    const digest = hashToken(token);
    sessions.set(digest, {
      digest,
      expiresAt: now() + limits.sessionTtlMs,
      sockets: new Set(),
    });
    response.setHeader('Set-Cookie', createSessionCookie(sessionCookieName, token, limits.sessionTtlMs, secureCookies));
    response.statusCode = 303;
    response.setHeader('Location', '/');
    response.end();
  }

  function getSession(request) {
    const token = parseCookies(request.headers.cookie || '')[sessionCookieName];
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

    const digest = hashToken(token);
    const session = sessions.get(digest);
    if (!session) return null;
    if (session.expiresAt <= now()) {
      revokeSession(digest, session, sessions);
      return null;
    }
    return session;
  }

  async function close() {
    clearInterval(maintenanceTimer);
    for (const session of sessions.values()) {
      for (const socket of session.sockets) socket.close(1001, 'Preview shutting down');
    }
    sessions.clear();
    await new Promise((resolveClose, rejectClose) => {
      wss.close(() => {
        server.close((error) => (error ? rejectClose(error) : resolveClose()));
      });
    });
  }

  function clearRateLimits() {
    failedLogins.clear();
    upgradeAttempts.clear();
  }

  return { server, wss, close, clearRateLimits, sessions, players };
}

function handleSocketMessage(entry, raw, players, rides, limits, currentTime) {
  let message;
  try {
    message = JSON.parse(String(raw));
  } catch {
    return;
  }

  if (message?.type === 'state') {
    if (!consumeEntryRate(entry, 'state', limits.maxStateMessages, limits.stateWindowMs, currentTime)) return;
    entry.state = sanitizePlayerState(message.player, entry.state);
    rides.update(entry.state, message.supervan, currentTime);
    broadcast(players, { type: 'player-state', player: entry.state }, entry.socket, limits);
    return;
  }

  if (message?.type === 'chat') {
    if (!consumeEntryRate(entry, 'chat', limits.maxChatMessages, limits.chatWindowMs, currentTime)) return;
    const text = String(message.text ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!text) return;
    broadcast(players, {
      type: 'chat',
      id: entry.state.id,
      name: entry.state.name,
      text,
    }, entry.socket, limits);
    return;
  }

  if (message?.type === 'interaction') {
    if (!consumeEntryRate(entry, 'interaction', limits.maxInteractions, limits.interactionWindowMs, currentTime)) return;
    const targetId = String(message.targetId || '');
    if (!players.has(targetId)) return;
    broadcast(players, {
      type: 'interaction',
      fromId: entry.state.id,
      fromName: entry.state.name,
      targetId,
      action: 'wave',
    }, entry.socket, limits);
  }
}

function getDefaultPlayerState(id, name) {
  return {
    id,
    name,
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
  return {
    ...current,
    characterId: ['pen', 'marker', 'liy'].includes(candidate?.characterId) ? candidate.characterId : current.characterId,
    ...sanitizePlayerPosition(candidate, current),
    rotationY: clampNumber(candidate?.rotationY, -Math.PI * 4, Math.PI * 4),
    speed: clampNumber(candidate?.speed, 0, 20),
    insideHouseId: candidate?.insideHouseId ? String(candidate.insideHouseId).slice(0, 24) : null,
    updatedAt: Date.now(),
  };
}

function removePlayer(entry, players, rides, limits) {
  const id = entry.socket.__objexxPlayerId;
  if (!id || !players.has(id)) return;
  players.delete(id);
  rides.leave(id);
  entry.session.sockets.delete(entry.socket);
  broadcast(players, { type: 'player-left', id }, entry.socket, limits);
}

function revokeSession(digest, session, sessions) {
  sessions.delete(digest);
  for (const socket of session.sockets) socket.close(4001, 'Preview session ended');
  session.sockets.clear();
}

function broadcast(players, message, exceptSocket, limits) {
  for (const { socket } of players.values()) {
    if (socket === exceptSocket || socket.readyState !== socket.OPEN) continue;
    sendSocket(socket, message, limits);
  }
}

function sendSocket(socket, message, limits) {
  if (socket.readyState !== socket.OPEN) return;
  if (socket.bufferedAmount > limits.maxBufferedBytes) {
    socket.terminate();
    return;
  }
  socket.send(JSON.stringify(message));
}

function consumeEntryRate(entry, key, limit, windowMs, currentTime) {
  const bucket = entry.rates.get(key) || [];
  const active = bucket.filter((timestamp) => currentTime - timestamp < windowMs);
  if (active.length >= limit) {
    entry.socket.close(1008, 'Message rate exceeded');
    return false;
  }
  active.push(currentTime);
  entry.rates.set(key, active);
  return true;
}

function consumeWindow(store, key, limit, windowMs, currentTime) {
  const active = getActiveWindow(store, key, windowMs, currentTime);
  if (active.length >= limit) return false;
  active.push(currentTime);
  store.set(key, active);
  return true;
}

function getActiveWindow(store, key, windowMs, currentTime) {
  const active = (store.get(key) || []).filter((timestamp) => currentTime - timestamp < windowMs);
  if (active.length) store.set(key, active);
  else store.delete(key);
  return active;
}

function recordWindowEvent(store, key, currentTime) {
  const bucket = store.get(key) || [];
  bucket.push(currentTime);
  store.set(key, bucket);
}

function pruneWindowMap(store, windowMs, currentTime) {
  for (const key of store.keys()) getActiveWindow(store, key, windowMs, currentTime);
}

function constantTimeMatches(expected, received) {
  const expectedDigest = createHash('sha256').update(expected).digest();
  const receivedDigest = createHash('sha256').update(received).digest();
  return timingSafeEqual(expectedDigest, receivedDigest);
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('base64url');
}

function parseCookies(header) {
  const cookies = {};
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 1) continue;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(value);
    } catch {
      // Ignore malformed cookie values.
    }
  }
  return cookies;
}

function createSessionCookie(name, token, ttlMs, secure) {
  const attributes = [
    `${name}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${Math.floor(ttlMs / 1000)}`,
  ];
  if (secure) attributes.push('Secure');
  return attributes.join('; ');
}

function clearSessionCookie(name, secure) {
  const attributes = [
    `${name}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (secure) attributes.push('Secure');
  return attributes.join('; ');
}

function originAllowed(request, origins) {
  const origin = String(request.headers.origin || '');
  return origins.has(origin);
}

function hostAllowed(request, hosts) {
  const host = String(request.headers.host || '').toLowerCase();
  return hosts.has(host);
}

function getClientIp(request, trustLoopbackProxy) {
  const remoteAddress = request.socket.remoteAddress || 'unknown';
  if (!trustLoopbackProxy || !isLoopback(remoteAddress)) return remoteAddress;
  const forwarded = String(request.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || remoteAddress;
}

function isLoopback(address) {
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1';
}

function setUpgradeTimeout(socket) {
  socket.setTimeout(10_000, () => socket.destroy());
}

function rejectUpgrade(socket, status, message) {
  if (socket.destroyed) return;
  socket.end(
    `HTTP/1.1 ${status} ${message}\r\n` +
      'Connection: close\r\n' +
      'Content-Type: text/plain; charset=utf-8\r\n' +
      'Cache-Control: no-store\r\n' +
      'X-Content-Type-Options: nosniff\r\n' +
      `Content-Length: ${Buffer.byteLength(message)}\r\n\r\n${message}`,
  );
}

async function readLimitedBody(request, limit) {
  const declaredLength = Number(request.headers['content-length']);
  if (Number.isFinite(declaredLength) && declaredLength > limit) {
    const error = new Error('Request body too large.');
    error.code = 'BODY_TOO_LARGE';
    throw error;
  }

  const chunks = [];
  let length = 0;
  for await (const chunk of request) {
    length += chunk.length;
    if (length > limit) {
      const error = new Error('Request body too large.');
      error.code = 'BODY_TOO_LARGE';
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function serveStatic(pathname, request, response, distDir) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendText(response, 400, 'Invalid request path.');
    return;
  }

  if (
    decodedPath.includes('\0') ||
    decodedPath.includes('\\') ||
    decodedPath.split('/').some((part) => part === '..' || part.startsWith('.')) ||
    decodedPath.startsWith('/@')
  ) {
    sendText(response, 404, 'Not found.');
    return;
  }

  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const filePath = resolve(distDir, relativePath);
  if (filePath !== distDir && !filePath.startsWith(`${distDir}${sep}`)) {
    sendText(response, 404, 'Not found.');
    return;
  }

  let stats;
  try {
    stats = statSync(filePath);
  } catch {
    sendText(response, 404, 'Not found.');
    return;
  }
  if (!stats.isFile()) {
    sendText(response, 404, 'Not found.');
    return;
  }

  response.statusCode = 200;
  response.setHeader('Content-Type', getContentType(filePath));
  response.setHeader('Content-Length', stats.size);
  response.setHeader('Cache-Control', 'private, no-store');
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  const stream = createReadStream(filePath);
  stream.on('error', () => {
    if (!response.headersSent) sendText(response, 500, 'Could not read preview file.');
    else response.destroy();
  });
  stream.pipe(response);
}

function getContentType(filePath) {
  const extension = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();
  return {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.obj': 'text/plain; charset=utf-8',
    '.mtl': 'text/plain; charset=utf-8',
    '.mp3': 'audio/mpeg',
  }[extension] || 'application/octet-stream';
}

function setSecurityHeaders(response, includeHsts, origins) {
  const socketOrigins = [...origins].map((origin) => {
    const url = new URL(origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return url.origin;
  });
  const connectSources = ["'self'", ...socketOrigins].join(' ');
  response.setHeader('Content-Security-Policy', `default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data:; media-src 'self'; connect-src ${connectSources}`);
  response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  response.setHeader('Referrer-Policy', 'same-origin');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  if (includeHsts) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
}

function renderLoginPage(message = '') {
  const status = message ? `<p role="alert">${escapeHtml(message)}</p>` : '<p>Enter the private preview access key.</p>';
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Objexx Private Preview</title>
  </head>
  <body>
    <main>
      <h1>Objexx Private Preview</h1>
      ${status}
      <form method="post" action="${loginPath}">
        <label>Access key <input name="accessKey" type="password" minlength="20" required autocomplete="current-password"></label>
        <button type="submit">Enter preview</button>
      </form>
      <p>For invited testers only. Do not use a personal password.</p>
    </main>
  </body>
</html>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function sendHtml(response, status, html, headOnly = false) {
  const body = Buffer.from(html);
  response.statusCode = status;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Content-Length', body.length);
  response.end(headOnly ? undefined : body);
}

function sendJson(response, status, payload, headOnly = false) {
  const body = Buffer.from(JSON.stringify(payload));
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Content-Length', body.length);
  response.end(headOnly ? undefined : body);
}

function sendText(response, status, text) {
  if (response.writableEnded) return;
  const body = Buffer.from(text);
  response.statusCode = status;
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.setHeader('Content-Length', body.length);
  response.end(body);
}
