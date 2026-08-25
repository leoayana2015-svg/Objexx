import { fileURLToPath } from 'node:url';
import { createPrivatePreviewServer } from './private-preview.mjs';

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
// Keep the application unreachable from the LAN/WAN. Caddy is the only public listener.
const host = '127.0.0.1';
const port = parsePort(process.env.OBJEXX_PREVIEW_PORT || '8080');
const publicOrigin = requireSetting('OBJEXX_PREVIEW_ORIGIN');
const originUrl = new URL(publicOrigin);

if (originUrl.protocol !== 'https:') {
  throw new Error('OBJEXX_PREVIEW_ORIGIN must use HTTPS.');
}
if (originUrl.pathname !== '/' || originUrl.search || originUrl.hash) {
  throw new Error('OBJEXX_PREVIEW_ORIGIN must contain only scheme and hostname.');
}

const preview = createPrivatePreviewServer({
  accessKey: requireSetting('OBJEXX_PREVIEW_ACCESS_KEY'),
  allowedOrigins: [originUrl.origin],
  allowedHosts: [originUrl.host.toLowerCase()],
  distDir: `${projectRoot}/private-dist`,
  secureCookies: true,
  trustLoopbackProxy: true,
});

preview.server.listen(port, host, () => {
  console.log(`Objexx private preview listening on http://${host}:${port}`);
  console.log(`Expected public origin: ${originUrl.origin}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await preview.close();
    process.exit(0);
  });
}

function requireSetting(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

function parsePort(value) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error('OBJEXX_PREVIEW_PORT must be a valid TCP port.');
  }
  return parsed;
}
