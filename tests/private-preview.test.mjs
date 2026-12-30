import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import WebSocket from 'ws';
import { createPrivatePreviewServer } from '../server/private-preview.mjs';
import { boardingSpot, SHARED_CABIN } from '../src/supervan-ride.js';
import { cabinEntrance } from '../src/van-doors.js';
import viteConfig from '../vite.config.js';

const accessKey = 'correct-horse-battery-preview';
let tempDir;
let preview;
let baseUrl;
let origin;
let host;

before(async () => {
  tempDir = await mkdtemp(join(tmpdir(), 'objexx-private-preview-'));
  await mkdir(join(tempDir, 'assets'), { recursive: true });
  await writeFile(join(tempDir, 'index.html'), '<!doctype html><title>Private app fixture</title><main id="app">PRIVATE_APP_SENTINEL</main>');
  await writeFile(join(tempDir, 'assets', 'fixture.js'), 'window.privateFixture = true;');

  const allowedOrigins = new Set(['http://placeholder.invalid']);
  const allowedHosts = new Set(['placeholder.invalid']);
  preview = createPrivatePreviewServer({
    accessKey,
    allowedOrigins,
    allowedHosts,
    distDir: tempDir,
    secureCookies: true,
    limits: {
      loginAttempts: 2,
      loginWindowMs: 60_000,
      maxUpgradesPerIp: 20,
      sessionTtlMs: 60_000,
      maxWebSocketPayloadBytes: 128,
    },
    logger: { error() {}, warn() {} },
  });
  await new Promise((resolveListen) => preview.server.listen(0, '127.0.0.1', resolveListen));
  const address = preview.server.address();
  host = `127.0.0.1:${address.port}`;
  origin = `http://${host}`;
  baseUrl = origin;
  allowedOrigins.add(origin);
  allowedHosts.add(host);
});

after(async () => {
  await preview.close();
  await rm(tempDir, { recursive: true, force: true });
});

test('server refuses weak or incomplete configuration', () => {
  assert.throws(() => createPrivatePreviewServer({}), /20 characters/);
  assert.throws(
    () => createPrivatePreviewServer({ accessKey, distDir: tempDir }),
    /origin is required/,
  );
});

test('anonymous requests cannot read app, asset, API, or repository paths', async () => {
  for (const pathname of [
    '/',
    '/assets/fixture.js',
    '/api/objexx/state',
    '/objexx-players',
    '/.objexx-data/objexx-db.json',
    '/.env',
    '/@fs/etc/passwd',
  ]) {
    const response = await fetch(`${baseUrl}${pathname}`, { redirect: 'manual' });
    assert.equal(response.status, 303, pathname);
    assert.equal(response.headers.get('location'), '/_objexx/login');
    assert.doesNotMatch(await response.text(), /PRIVATE_APP_SENTINEL|password/i);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.match(response.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
    const csp = response.headers.get('content-security-policy') || '';
    assert.ok(csp.includes(`ws://${host}`));
    assert.doesNotMatch(csp, /connect-src[^;]*\s(?:ws:|wss:)(?:\s|;|$)/);
  }
});

test('login rejects wrong origin, wrong content type, oversized body, and bad key', async () => {
  const wrongOrigin = await fetch(`${baseUrl}/_objexx/login`, {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `accessKey=${encodeURIComponent(accessKey)}`,
  });
  assert.equal(wrongOrigin.status, 403);

  const wrongType = await fetch(`${baseUrl}/_objexx/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: '{}',
  });
  assert.equal(wrongType.status, 415);

  const oversized = await fetch(`${baseUrl}/_objexx/login`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `accessKey=${'x'.repeat(1100)}`,
  });
  assert.equal(oversized.status, 413);

  const badKey = await postLogin('not-the-right-preview-key');
  assert.equal(badKey.status, 401);
  assert.equal(badKey.headers.get('set-cookie'), null);
  assert.doesNotMatch(await badKey.text(), new RegExp(accessKey));
});

test('failed login attempts are rate limited by client address', async () => {
  const secondFailure = await postLogin('still-not-the-right-key');
  assert.equal(secondFailure.status, 401);
  const locked = await postLogin(accessKey);
  assert.equal(locked.status, 429);
  assert.equal(locked.headers.get('retry-after'), '60');
  preview.clearRateLimits();
});

test('valid login creates an opaque protected session cookie', async () => {
  const response = await postLogin(accessKey);
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/');
  const setCookie = response.headers.get('set-cookie') || '';
  assert.match(setCookie, /^__Host-objexx-preview=[A-Za-z0-9_-]{43};/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /SameSite=Strict/);
  assert.match(setCookie, /Path=\//);
  assert.match(setCookie, /Max-Age=60/);
  assert.match(setCookie, /Secure/);
  assert.doesNotMatch(setCookie, new RegExp(accessKey));

  const cookie = setCookie.split(';', 1)[0];
  const app = await fetch(`${baseUrl}/`, { headers: { Cookie: cookie } });
  assert.equal(app.status, 200);
  assert.equal(app.headers.get('cache-control'), 'private, no-store');
  assert.match(await app.text(), /PRIVATE_APP_SENTINEL/);

  const script = await fetch(`${baseUrl}/assets/fixture.js`, { method: 'HEAD', headers: { Cookie: cookie } });
  assert.equal(script.status, 200);
  assert.equal(script.headers.get('cache-control'), 'private, no-store');
  assert.equal(script.headers.get('content-type'), 'text/javascript; charset=utf-8');
  assert.equal(await script.text(), '');

  const session = await fetch(`${baseUrl}/_objexx/session`, { headers: { Cookie: cookie } });
  const sessionPayload = await session.json();
  assert.equal(sessionPayload.authenticated, true);
  assert.equal(typeof sessionPayload.expiresAt, 'number');
});

test('tampered cookie, traversal, and legacy API fail closed', async () => {
  const cookie = await loginCookie();
  const [name, token] = cookie.split('=');
  const tampered = `${name}=${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;
  const rejected = await fetch(`${baseUrl}/`, { headers: { Cookie: tampered }, redirect: 'manual' });
  assert.equal(rejected.status, 303);

  for (const pathname of [
    '/.objexx-data/objexx-db.json',
    '/.git/config',
    '/vite.config.js',
    '/package.json',
    '/@fs/etc/passwd',
    '/%2e%2e/%2e%2e/etc/passwd',
    '/bad%00path',
  ]) {
    const response = await fetch(`${baseUrl}${pathname}`, { headers: { Cookie: cookie } });
    assert.equal(response.status, 404, pathname);
    assert.doesNotMatch(await response.text(), /PRIVATE_APP_SENTINEL/);
  }

  const api = await fetch(`${baseUrl}/api/objexx/messages?username=Guest`, { headers: { Cookie: cookie } });
  assert.equal(api.status, 410);
  assert.match((await api.json()).error, /disabled/);
});

test('WebSocket requires both session cookie and exact origin', async () => {
  const cookie = await loginCookie();

  const noCookieStatus = await rejectedWebSocketStatus({ origin });
  assert.equal(noCookieStatus, 401);
  const wrongOriginStatus = await rejectedWebSocketStatus({ cookie, origin: 'https://evil.example' });
  assert.equal(wrongOriginStatus, 403);

  const socket = await openWebSocket(cookie);
  const hello = await nextJsonMessage(socket);
  assert.equal(hello.type, 'hello');
  assert.match(hello.id, /^player-/);
  assert.deepEqual(hello.players, []);

  socket.send(JSON.stringify({ type: 'state', player: { name: 'Admin', x: 1, y: 0, z: 2 } }));
  assert.equal(preview.players.get(hello.id).state.name.startsWith('Guest '), true);
  socket.close();
  await onceClosed(socket);
});

test('private preview relays place changes and tower visits', { timeout: 5000 }, async () => {
  await checkPlaceUpdates(async () => openWebSocket(await loginCookie()));
});

test('Vite relays place changes and tower visits', { timeout: 5000 }, async () => {
  await withDevRelay(checkPlaceUpdates);
});

async function withDevRelay(check) {
  // Attach only the multiplayer handler, without running the development account API.
  const httpServer = createServer();
  const plugins = viteConfig({ mode: 'development' }).plugins;
  plugins.find((plugin) => plugin.name === 'objexx-multiplayer').configureServer({
    httpServer,
    middlewares: { use: handler => httpServer.on('request', handler) },
  });
  await new Promise((listening) => httpServer.listen(0, '127.0.0.1', listening));
  const url = `http://127.0.0.1:${httpServer.address().port}`;
  try {
    await check(() => openWebSocket(null, url), url);
  } finally {
    httpServer.close();
  }
}

test('Home counts active players by place on both relays without joining the game', async () => {
  const cookie = await loginCookie();
  await checkCounts(async () => openWebSocket(await loginCookie()), baseUrl, { Cookie: cookie });
  await withDevRelay(checkCounts);
});

async function checkCounts(connect, url, headers) {
  const endpoint = url + '/objexx-players';
  const counts = async () => {
    const res = await fetch(endpoint, { headers });
    assert.equal(res.headers.get('cache-control'), 'no-store');
    return res.json();
  };
  const empty = { neighborhood: 0, city: 0, yoyle: 0 };
  assert.deepEqual(await counts(), empty);
  assert.equal((await fetch(endpoint, { method: 'POST', headers })).status, 405);
  const observer = await connect();
  const player = await connect();
  try {
    await nextJsonMessage(observer); // hello
    await nextJsonMessage(observer); // join
    assert.deepEqual(await counts(), { ...empty, neighborhood: 2 });
    for (const placeId of ['city', 'yoyle', 'city']) {
      player.send(JSON.stringify({ type: 'state', player: { placeId, insideHouseId: 'shop' } }));
      assert.equal((await nextJsonMessage(observer)).type, 'player-state');
      assert.deepEqual(await counts(), { ...empty, neighborhood: 1, [placeId]: 1 });
    }
  } finally {
    await Promise.all([observer, player].map(socket => {
      const closed = onceClosed(socket);
      socket.close();
      return closed;
    }));
  }
  assert.deepEqual(await counts(), empty);
}

async function checkPlaceUpdates(connect) {
  const observer = await connect();
  let player;
  try {
    player = await connect();
    const hello = await nextJsonMessage(player);
    assert.equal(hello.players[0].placeId, 'neighborhood');
    assert.equal((await nextJsonMessage(observer)).type, 'hello');
    assert.equal((await nextJsonMessage(observer)).type, 'player-joined');

    async function checkPosition(input, expected = input) {
      player.send(JSON.stringify({ type: 'state', player: input }));
      const update = await nextJsonMessage(observer);
      assert.equal(update.type, 'player-state');
      const { id, placeId, x, y, z } = update.player;
      assert.equal(id, hello.id);
      assert.deepEqual({ placeId, x, y, z }, expected);
    }

    await checkPosition({ placeId: 'yoyle', x: -3412.5, y: 2, z: 2160 });
    await checkPosition({ placeId: 'yoyle', x: 0, y: 162, z: 0 });
    await checkPosition(
      { placeId: 'yoyle', x: 8000, y: 251, z: -8000 },
      { placeId: 'yoyle', x: 5512, y: 175, z: -7176 },
    );
    await checkPosition(
      { placeId: 'yoyle', x: -8000, y: -30, z: 8000 },
      { placeId: 'yoyle', x: -6864, y: -10, z: 4368 },
    );
    await checkPosition({ placeId: 'city', x: -58, y: 0, z: -148 });
    await checkPosition({ placeId: 'city', x: 180, y: 0, z: 42 });
    await checkPosition({ placeId: 'city', x: -90, y: 0, z: 63 });
    await checkPosition(
      { placeId: 'unknown', x: -260, y: 81, z: -320 },
      { placeId: 'city', x: -192, y: 30, z: -294 },
    );
    await checkPosition(
      { placeId: 'city', x: 260, y: 0, z: 120 },
      { placeId: 'city', x: 192, y: 0, z: 74 },
    );
    await checkPosition({ placeId: 'neighborhood', x: 32, y: 0, z: 56 });
  } finally {
    await Promise.all([observer, player].filter(Boolean).map((socket) => {
      if (socket.readyState === WebSocket.CLOSED) return;
      const closed = onceClosed(socket);
      socket.close();
      return closed;
    }));
  }
}

test('private preview shares the Supervan with passengers and resolves competing drivers', { timeout: 5000 }, async () => {
  await checkSupervan(async () => openWebSocket(await loginCookie()));
});

test('Vite shares the Supervan with passengers and resolves competing drivers', { timeout: 5000 }, async () => {
  await withDevRelay(checkSupervan);
});

async function checkSupervan(connect) {
  const sockets = [];
  async function join() {
    const socket = await connect();
    sockets.push(socket);
    const hello = await nextJsonMessage(socket);
    assert.equal(hello.type, 'hello');
    return { socket, ...hello };
  }
  function update(who, player, supervan) {
    who.socket.send(JSON.stringify({ type: 'state', player, supervan }));
  }
  async function next(who, type = 'supervan') {
    let data;
    do { data = await nextJsonMessage(who.socket); } while (data.type !== type);
    return data.van ?? data.player;
  }
  try {
    const guest = await join(), driver = await join();
    assert.deepEqual(guest.supervans, []);
    const first = { x: 3, z: 4, heading: 0, speed: 0, sinking: false };
    update(guest, { placeId: 'yoyle', x: 0, z: 3, insideHouseId: 'van-0' });
    assert.equal((await next(driver, 'player-state')).insideHouseId, 'van-0');
    update(driver, { placeId: 'yoyle', x: 4, z: 5 }, first);
    const claim = await next(driver);
    assert.deepEqual(claim, { ...first, placeId: 'yoyle', driverId: driver.id });
    assert.deepEqual(await next(guest), claim);

    // The passenger's coordinates stay in the aisle while the van moves.
    update(guest, { x: 1, z: 2, insideHouseId: 'van-0' });
    update(driver, { x: 6, z: 7 }, { ...first, x: 5, z: 6, speed: 60, turbo: true });
    assert.deepEqual(await next(guest), { ...claim, x: 5, z: 6, speed: 60 });
    update(driver, { x: 8, z: 9 }, { ...first, x: 7, z: 8, speed: 22 });
    const moving = await next(guest);
    assert.deepEqual(moving, { ...claim, x: 7, z: 8, speed: 22 });
    const later = await join();
    assert.deepEqual(later.supervans, [moving]);
    update(later, { placeId: 'yoyle', x: 3, z: 4 }, first);
    assert.deepEqual(await next(later), moving);

    update(driver, { x: 9, z: 10 }, { ...first, x: 9, z: 11, parked: true });
    const stopped = { ...claim, x: 9, z: 11, driverId: null };
    for (const who of [driver, guest, later]) assert.deepEqual(await next(who), stopped);
    update(later, { x: 9, z: 11 }, { ...first, x: 9, z: 11 });
    assert.equal((await next(guest)).driverId, later.id);
    const closed = onceClosed(later.socket);
    later.socket.close();
    await closed;
    assert.deepEqual(await next(guest), stopped);
    const newcomer = await join();
    assert.deepEqual(newcomer.supervans, [stopped]);
  } finally {
    await Promise.all(sockets.map(async socket => {
      if (socket.readyState === WebSocket.CLOSED) return;
      const closed = onceClosed(socket);
      socket.close();
      await closed;
    }));
  }
}

test('a driver and nine passengers ride together on the local Vite relay', { timeout: 5000 }, async () => {
  await withDevRelay(connect => checkFullRide(connect));
});

test('the private preview carries ten players and rejects an eleventh connection', { timeout: 5000 }, async () => {
  // Isolate this group from the other tests sharing the loopback IP.
  preview.clearRateLimits();
  try {
    await checkFullRide(async () => openWebSocket(await loginCookie()), async () => {
      assert.equal(preview.players.size, 10);
      assert.equal(await rejectedWebSocketStatus({ cookie: await loginCookie(), origin }), 503);
      assert.equal(preview.players.size, 10);
    });
  } finally {
    preview.clearRateLimits();
  }
});

async function checkFullRide(connect, checkLimit) {
  const sockets = [];
  async function join() {
    const socket = await connect();
    sockets.push(socket);
    const hello = await nextJsonMessage(socket);
    assert.equal(hello.type, 'hello');
    return { socket, ...hello };
  }
  async function next(socket, type) {
    let update;
    do { update = await nextJsonMessage(socket); } while (update.type !== type);
    return update;
  }
  try {
    const driver = await join();
    const van = { x: 3, z: 4, heading: 0, speed: 0, sinking: false };
    const hatch = cabinEntrance(van, { x: 3, z: -2 }).target;
    const drive = state => driver.socket.send(JSON.stringify({
      type: 'state', player: { placeId: 'city', x: state.x, z: state.z }, supervan: state,
    }));
    drive(van);
    const { van: parked } = await next(driver.socket, 'supervan');
    assert.equal(parked.driverId, driver.id);
    const positions = new Set();
    for (let i = 0; i < 9; i++) {
      const rider = await join();
      assert.deepEqual(rider.supervans, [parked]);
      const peers = rider.players.map(p => ({ ...p, targetPosition: p }));
      const point = boardingSpot(hatch, peers, 'city');
      rider.socket.send(JSON.stringify({
        type: 'state', player: { placeId: 'city', insideHouseId: SHARED_CABIN, ...point },
      }));
      // Wait for this boarding to reach the relay before the next guest joins.
      const { player } = await next(driver.socket, 'player-state');
      assert.equal(player.id, rider.id);
      assert.equal(player.insideHouseId, SHARED_CABIN);
      positions.add(player.z);
    }
    assert.equal(positions.size, 9);
    await checkLimit?.();
    const moving = { ...van, z: 9, speed: 16 };
    drive(moving);
    for (const rider of sockets.slice(1)) {
      const { van: ride } = await next(rider, 'supervan');
      assert.deepEqual(ride, { ...moving, placeId: 'city', driverId: driver.id });
    }
  } finally {
    await Promise.all(sockets.map(async socket => {
      if (socket.readyState === WebSocket.CLOSED) return;
      const closed = onceClosed(socket);
      socket.close();
      await closed;
    }));
  }
}

test('both servers park a silent driver before sending a new player the initial snapshot', { timeout: 5000 }, async t => {
  let clock = Date.now();
  t.mock.method(Date, 'now', () => clock);
  async function check(connect) {
    const driver = await connect();
    let guest;
    try {
      const { id } = await nextJsonMessage(driver);
      const first = { x: 3, z: 4, heading: 0, speed: 9, sinking: false };
      driver.send(JSON.stringify({ type: 'state', player: { placeId: 'city', x: 4, z: 4 }, supervan: first }));
      assert.equal((await nextJsonMessage(driver)).van.driverId, id);
      clock += 10000;
      guest = await connect();
      const parked = { ...first, placeId: 'city', driverId: null, speed: 0 };
      assert.deepEqual(await nextJsonMessage(driver), { type: 'supervan', van: parked, expired: true });
      const hello = await nextJsonMessage(guest);
      assert.equal(hello.type, 'hello');
      assert.deepEqual(hello.supervans, [parked]);
    } finally {
      await Promise.all([driver, guest].filter(Boolean).map(async socket => {
        if (socket.readyState === WebSocket.CLOSED) return;
        const closed = onceClosed(socket);
        socket.close();
        await closed;
      }));
    }
  }
  await withDevRelay(check);
  await check(async () => openWebSocket(await loginCookie()));
});

test('oversized WebSocket messages close only the abusive connection', async () => {
  const firstCookie = await loginCookie();
  const secondCookie = await loginCookie();
  const first = await openWebSocket(firstCookie);
  await nextJsonMessage(first);
  const second = await openWebSocket(secondCookie);
  await nextJsonMessage(second);

  first.send(JSON.stringify({ type: 'chat', text: 'x'.repeat(200) }));
  const [closeCode] = await onceClosed(first);
  assert.equal(closeCode, 1009);
  assert.equal(second.readyState, WebSocket.OPEN);
  second.close();
  await onceClosed(second);
});

test('logout revokes the session and closes its active WebSocket', async () => {
  const cookie = await loginCookie();
  const socket = await openWebSocket(cookie);
  await nextJsonMessage(socket);

  const logout = await fetch(`${baseUrl}/_objexx/logout`, {
    method: 'POST',
    redirect: 'manual',
    headers: { Cookie: cookie, Origin: origin },
  });
  assert.equal(logout.status, 303);
  assert.match(logout.headers.get('set-cookie') || '', /Max-Age=0/);
  const [closeCode] = await onceClosed(socket);
  assert.equal(closeCode, 4001);

  const denied = await fetch(`${baseUrl}/`, { headers: { Cookie: cookie }, redirect: 'manual' });
  assert.equal(denied.status, 303);
});

test('Yoyle music is optional locally and always omitted from the private preview', () => {
  const url = '/local-audio/mj.mp3';
  const present = existsSync(resolve(import.meta.dirname, '../public' + url));
  const track = (mode) => JSON.parse(viteConfig({ mode }).define['import.meta.env.OBJEXX_YOYLE_MUSIC']);
  assert.equal(track('development'), present ? url : '');
  assert.equal(track('production'), present ? url : '');
  assert.equal(track('private-preview'), '');
});

test('local cutscenes and effects require their files and stay out of the private preview', () => {
  const groups = [
    ['OBJEXX_EFFECTS', '/local-audio/fx/', ['motor.mp3', 'brakes.mp3', 'horn.mp3', 'splash.mp3', 'swim.mp3', 'dive.mp3']],
    ['OBJEXX_VASE_FILMS', '/local-scenes/', ['pen.mp4', 'marker.mp4', 'liy.mp4']],
  ];
  for (const [key, folder, names] of groups) {
    const present = names.every(name => existsSync(resolve(import.meta.dirname, '../public' + folder + name)));
    const source = (mode) => JSON.parse(viteConfig({ mode }).define['import.meta.env.' + key]);
    assert.equal(source('development'), present ? folder : '');
    assert.equal(source('production'), present ? folder : '');
    assert.equal(source('private-preview'), '');
  }
});

test('optional impact and electrical sounds are detected separately and disabled for the preview', () => {
  for (const [key, file] of [['TREE', 'bonk.mp3'], ['ZAP', 'zap.mp3'], ['LANDING', 'landing.mp3']]) {
    const present = existsSync(resolve(import.meta.dirname, '../public/local-audio/fx', file));
    const enabled = mode => JSON.parse(viteConfig({ mode }).define[`import.meta.env.OBJEXX_${key}_SOUND`]);
    assert.equal(enabled('development'), present);
    assert.equal(enabled('production'), present);
    assert.equal(enabled('private-preview'), false);
  }
});

test('private build contains only generated bundles and approved public assets', async () => {
  const projectRoot = resolve(import.meta.dirname, '..');
  const sourceAssets = (await listFiles(join(projectRoot, 'public', 'assets')))
    .filter((file) => file !== '.gitkeep');
  const outputFiles = await listFiles(join(projectRoot, 'private-dist'));
  const allowlist = JSON.parse(await readFile(join(projectRoot, 'scripts/approved-preview-assets.json'), 'utf8'));
  const generated = outputFiles.filter((file) => file === 'index.html' || /^assets\/index-[A-Za-z0-9_-]+\.(js|css)$/.test(file));
  const copied = outputFiles.filter((file) => !generated.includes(file));

  assert.deepEqual(allowlist.sort(), sourceAssets.map((file) => `assets/${file}`).sort());
  assert.deepEqual(copied.sort(), allowlist.sort());
  for (const representativeAsset of [
    'assets/audio/the-oil-rig.mp3',
    'assets/pen/Pen (PS2 Style).obj',
    'assets/marker/model.dae',
    'assets/liy/model.obj',
    'assets/shop/sword/Sword.obj',
    'assets/objexx-logo.png',
    'assets/vehicles/freesmart-supervan/supervan-test.obj',
  ]) {
    assert.equal(outputFiles.includes(representativeAsset), true, representativeAsset);
  }
});

test('approved media contains no embedded identity metadata or local paths', async () => {
  const projectRoot = resolve(import.meta.dirname, '..');
  const assetsRoot = join(projectRoot, 'public', 'assets');

  for (const relativePath of await listFiles(assetsRoot)) {
    const filePath = join(assetsRoot, relativePath);
    const extension = relativePath.slice(relativePath.lastIndexOf('.')).toLowerCase();
    const data = await readFile(filePath);

    if (extension === '.mp3') {
      assert.notEqual(data.subarray(0, 3).toString('ascii'), 'ID3', relativePath);
      assert.notEqual(data.subarray(-128, -125).toString('ascii'), 'TAG', relativePath);
    }

    if (extension === '.png') {
      let offset = 8;
      while (offset + 12 <= data.length) {
        const length = data.readUInt32BE(offset);
        const type = data.subarray(offset + 4, offset + 8).toString('ascii');
        assert.equal(['tEXt', 'zTXt', 'iTXt', 'eXIf'].includes(type), false, `${relativePath}: ${type}`);
        offset += 12 + length;
        if (type === 'IEND') break;
      }
    }

    if (['.obj', '.mtl', '.dae', '.svg'].includes(extension)) {
      assert.doesNotMatch(data.toString('utf8'), /<author>|\/home\/|[A-Za-z]:\\Users\\/i, relativePath);
    }
  }
});

async function postLogin(key) {
  return fetch(`${baseUrl}/_objexx/login`, {
    method: 'POST',
    redirect: 'manual',
    headers: { Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `accessKey=${encodeURIComponent(key)}`,
  });
}

async function loginCookie() {
  const response = await postLogin(accessKey);
  assert.equal(response.status, 303);
  return (response.headers.get('set-cookie') || '').split(';', 1)[0];
}

function openWebSocket(cookie, url = baseUrl) {
  return new Promise((resolveSocket, rejectSocket) => {
    const socket = new WebSocket(`${url.replace('http:', 'ws:')}/objexx-multiplayer`, {
      headers: cookie ? { Cookie: cookie } : undefined,
      origin: url,
    });
    socket.__testMessages = [];
    socket.__testMessageWaiters = [];
    socket.on('message', (data) => {
      const waiter = socket.__testMessageWaiters.shift();
      if (waiter) waiter(data);
      else socket.__testMessages.push(data);
    });
    socket.once('open', () => resolveSocket(socket));
    socket.once('error', rejectSocket);
  });
}

function rejectedWebSocketStatus({ cookie, origin: requestOrigin }) {
  return new Promise((resolveStatus, rejectStatus) => {
    const headers = cookie ? { Cookie: cookie } : undefined;
    const socket = new WebSocket(`${baseUrl.replace('http:', 'ws:')}/objexx-multiplayer`, {
      headers,
      origin: requestOrigin,
    });
    socket.once('unexpected-response', (_request, response) => {
      resolveStatus(response.statusCode);
      response.resume();
    });
    socket.once('open', () => rejectStatus(new Error('WebSocket unexpectedly opened.')));
    socket.once('error', () => {});
  });
}

function nextJsonMessage(socket) {
  return new Promise((resolveMessage, rejectMessage) => {
    const handleData = (data) => {
      socket.off('error', rejectMessage);
      try {
        resolveMessage(JSON.parse(String(data)));
      } catch (error) {
        rejectMessage(error);
      }
    };
    socket.once('error', rejectMessage);
    const queued = socket.__testMessages.shift();
    if (queued) handleData(queued);
    else socket.__testMessageWaiters.push(handleData);
  });
}

function onceClosed(socket) {
  return new Promise((resolveClose) => socket.once('close', (...args) => resolveClose(args)));
}

async function listFiles(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...await listFiles(join(directory, entry.name), relative));
    else files.push(relative);
  }
  return files.sort();
}
