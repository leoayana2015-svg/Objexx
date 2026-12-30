# Invite-only Private Preview

The private-preview target is the only Objexx server designed to sit behind an internet-facing reverse proxy. It is for a small group of trusted testers, not for public registration or mutually untrusted accounts.

## What it protects

- Every HTML, JavaScript, CSS, asset, and WebSocket request requires an expiring opaque session.
- The access form is rate-limited and accepts a strong environment-only key using a constant-time comparison.
- The session cookie is `Secure`, `HttpOnly`, `SameSite=Strict`, path-scoped to `/`, and expires after eight hours.
- WebSockets require the same session plus an exact HTTPS Origin and Host. Player names are assigned by the server.
- Multiplayer allows ten simultaneous players. Payload, message rate, backpressure and connection limits still apply.
- The server binds to `127.0.0.1` and expects Caddy or another HTTPS reverse proxy on the same computer.
- `/api/objexx` is disabled. The preview never opens `.objexx-data` and never receives browser-stored account passwords or messages.
- `npm run build:private` starts from an empty output and copies only the files in `scripts/approved-preview-assets.json`.

The gate does not make the old account system secure, grant asset rights, protect a leaked shared key, or replace a production privacy/security review. Accounts and social pages are disabled in preview mode.

## Prepare the application

Run:

```bash
npm install
npm test
npm run build:private
```

Create `/etc/objexx/private-preview` outside the repository with permissions `0600`:

```text
OBJEXX_PREVIEW_ACCESS_KEY=replace-with-at-least-20-random-characters
OBJEXX_PREVIEW_ORIGIN=https://replace-with-your-no-ip-hostname
OBJEXX_PREVIEW_PORT=8080
```

Generate a new access key with `openssl rand -base64 32`. Share it only through a private channel and rotate it by changing the environment file and restarting the service. A restart invalidates all preview sessions.

The example systemd unit is `ops/objexx-private-preview.service.example`. Review its user and paths before copying it to `/etc/systemd/system/objexx-private-preview.service`. The application should only listen on `127.0.0.1:8080`; never forward or firewall-open port 8080.

## Add HTTPS

Install Caddy from its official package source, copy `ops/Caddyfile.example` to the active Caddy configuration, and replace the example hostname with the exact No-IP hostname. Caddy terminates HTTPS and proxies locally to `127.0.0.1:8080`.

The example requires public TCP ports 80 and 443 so Caddy can obtain/renew a certificate and redirect HTTP to HTTPS. Do not expose Vite port 5173, the private application port 8080, SSH, or the UniFi administration interface.

## Configure No-IP on this UniFi gateway

Reserve a stable LAN address for the preview computer in UniFi before forwarding. Use that reserved address in place of `PREVIEW_COMPUTER_LAN_IP` below.

1. Create a hostname and a hostname-specific DDNS key in No-IP. Do not use the main No-IP account password.
2. In UniFi Network, open **Settings → Internet**, select the primary WAN, and create a Dynamic DNS entry using provider **noip**, the hostname, and its DDNS-key credentials.
3. Confirm that the UniFi WAN address is public and matches the public address returned by an external IP lookup. If UniFi shows a private or `100.64.0.0/10` address, resolve double NAT or CGNAT first.
4. In UniFi Network 9.4, open **Settings → Policy Engine → Port Forwarding**. Forward WAN TCP 80 to `PREVIEW_COMPUTER_LAN_IP:80` and WAN TCP 443 to `PREVIEW_COMPUTER_LAN_IP:443`.
5. Keep UPnP disabled. Create only these explicit rules.

Current vendor guidance: [UniFi Dynamic DNS](https://help.ui.com/hc/en-us/articles/9203184738583-UniFi-Gateway-Dynamic-DNS), [UniFi port forwarding](https://help.ui.com/hc/en-us/articles/235723207-UniFi-Gateway-Port-Forwarding), and [No-IP hostname updates](https://www.noip.com/support/knowledgebase/how-do-i-update-my-default-host-mydomain-com-with-the-linux-dynamic-update-client).

## Validate before inviting anyone

From a phone with Wi-Fi disabled:

1. Open the HTTPS No-IP URL and confirm the certificate is valid.
2. Confirm the game and its assets are unavailable before entering the access key.
3. Enter the key, reload, and confirm the private-preview banner and **Exit Preview** control appear.
4. Join from a second invited browser and verify temporary guest multiplayer and chat.
5. Exit the preview and confirm the page and WebSocket no longer reconnect.
6. Confirm `http://hostname:5173` and `http://hostname:8080` are unreachable.

If any check fails, remove or disable the UniFi forwarding rules until it is fixed.
