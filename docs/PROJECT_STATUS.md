# Project Status

Last updated: 2026-08-15

## Product snapshot

Objexx is a local-browser 3D object-character game and social-site prototype. The current beta includes a neighborhood and city, playable characters, local multiplayer, chat, profiles, social pages, messages, a test shop, equipable gear, and a drivable city van with a visible seated character, animated wheels, speed-sensitive Ackermann steering, and acceleration/braking suspension response.

## Main code map

| Area | Location | Notes |
| --- | --- | --- |
| Page markup | `index.html` | Home and beta-page structure. |
| Client/game logic | `src/main.js` | UI state, Three.js world, character loading, gameplay, client storage, and API calls. |
| Styling | `src/styles.css` | Early-web visual system and responsive layout. |
| Development API/server | `vite.config.js` | Vite middleware, local-only data access, and WebSocket behavior. |
| Package scripts | `package.json` | Run `npm run dev` or `npm run build`. |

## Current priorities

1. Establish rights or replacements for every image, model, texture, and audio asset before putting them in the public repository.
2. Replace the plaintext local-account prototype before any public deployment or real-user testing.
3. Choose and scope the next product slice; the Thursday Vault event is the currently documented candidate.
4. Keep features small, testable, and recorded in the work log.

## Known limitations

- The local API is a development-only Vite middleware, not a production backend.
- The local account prototype is not secure and must never hold real passwords.
- Multiplayer works only against the same local development server.
- The Three.js bundle is relatively large.
- The public source snapshot excludes unverified media assets, so the complete experience needs approved assets added locally.
- The Supervan OBJ/MTL export is public with its creator's explicit permission for inclusion and redistribution through Objexx. No broader standalone or commercial asset license is recorded.
- Vehicle position and occupancy are not synchronized to multiplayer peers.

## Next handoff

Read `docs/WORKLOG.md`, then choose one narrowly scoped task. The next vehicle task is to optimize the 155k-triangle model; multiplayer driving should remain a separate change.
