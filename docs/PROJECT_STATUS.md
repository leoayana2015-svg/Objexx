# Project Status

Last updated: 2026-12-29

## Product snapshot

Objexx is a local-browser 3D object-character game and social-site prototype. The current beta includes a neighborhood and city, playable characters, local multiplayer, chat, profiles, social pages, messages, a test shop, equipable gear, and a drivable city van with a visible seated character, animated wheels, speed-sensitive Ackermann steering, and acceleration/braking suspension response.

An isolated invite-only preview target now supports trusted remote game/multiplayer testing behind an access gate and HTTPS reverse proxy. It disables the prototype account API and social pages, uses temporary server-assigned guest identities, and includes only approved assets. Router and No-IP activation still require an exact hostname, credentials, and an external HTTPS check.

Dragging down or pulling the right stick down raises the camera outdoors and in the van. Indoors it tilts the view up. Moving up reverses those actions.

The home header shows the package version and Git commit count at server startup or build time. Restart Vite after a commit to refresh the number. Downloads without Git history show a UTC timestamp instead.

## Main code map

| Area | Location | Notes |
| --- | --- | --- |
| Page markup | `index.html` | Home and beta-page structure. |
| Client/game logic | `src/main.js` | UI state, Three.js world, character loading, gameplay, client storage, and API calls. |
| Styling | `src/styles.css` | Early-web visual system and responsive layout. |
| Development API/server | `vite.config.js` | Vite middleware, local-only data access, and WebSocket behavior. |
| Package scripts | `package.json` | Run `npm run dev` or `npm run build`. |
| Private preview | `server/private-preview.mjs` | Access-gated static server and authenticated, limited multiplayer. |
| Private-preview build | `scripts/build-private-preview.mjs` | Fresh build that copies only allowlisted approved assets. |

## Current priorities

1. Configure and externally validate the exact No-IP hostname, HTTPS proxy, and narrowly scoped router rules before remote preview use.
2. Replace the plaintext local-account prototype before any public deployment or real-user testing.
3. Choose and scope the next product slice; the Thursday Vault event is the currently documented candidate.
4. Keep features small, testable, and recorded in the work log.

## Known limitations

- The local API is a development-only Vite middleware, not a production backend.
- The local account prototype is not secure and must never hold real passwords.
- The private-preview gate is for a small trusted group; it is not public-user authentication.
- The current character, image, shop, audio, and vehicle asset bundle is anonymously approved for inclusion in Objexx. New assets remain unapproved until registered.
- Multiplayer works against the local development server or the isolated authenticated private-preview server; it is not a public service.
- The Three.js bundle is relatively large.
- New or replacement media must remain excluded until its permission is recorded in the asset register.
- The Supervan OBJ/MTL export is public with its creator's explicit permission for inclusion and redistribution through Objexx. No broader standalone or commercial asset license is recorded.
- Vehicle position and occupancy are not synchronized to multiplayer peers.

## Next handoff

Read `docs/WORKLOG.md`, then choose one narrowly scoped task. The next vehicle task is to optimize the 155k-triangle model; multiplayer driving should remain a separate change.
