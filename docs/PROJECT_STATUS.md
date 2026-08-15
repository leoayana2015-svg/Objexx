# Project Status

Last updated: 2026-08-14

## Product snapshot

Objexx is a local-browser 3D object-character game and social-site prototype. The current beta includes a neighborhood and city, playable characters, local multiplayer, chat, profiles, social pages, messages, a test shop, equipable gear, and a local-only drivable city van with a visible seated character, animated wheels, and acceleration/braking suspension response.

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
- The supplied Supervan model is ignored and local-only because its source and redistribution rights are unverified. The committed vehicle code expects `public/assets/vehicles/freesmart-supervan/supervan-test.obj` and `.mtl`.
- Vehicle position and occupancy are not synchronized to multiplayer peers.

## Next handoff

Read `docs/WORKLOG.md`, then choose one narrowly scoped task. The next vehicle task is to replace or approve and optimize the private model before any publication; multiplayer driving should remain a separate change.
