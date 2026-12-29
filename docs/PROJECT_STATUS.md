# Project Status

Last updated: 2026-12-29

## Product snapshot

Objexx is a local-browser 3D object-character game and social-site prototype. The current beta includes a neighborhood, Objexx City and Yoyle City, playable characters, local multiplayer, chat, profiles, social pages, messages, a test shop, equipable gear, and a drivable city van with a visible seated character, animated wheels, speed-sensitive Ackermann steering, and acceleration/braking suspension response.

An isolated invite-only preview target now supports trusted remote game/multiplayer testing behind an access gate and HTTPS reverse proxy. It disables the prototype account API and social pages, uses temporary server-assigned guest identities, and includes only approved assets. Router and No-IP activation still require an exact hostname, credentials, and an external HTTPS check.

Dragging down or pulling the right stick down raises the third-person camera, including while driving. In first person, down looks down and up looks up. First person applies to interiors and the Yoyle Needy observation deck. The orbit goes almost overhead, with extra height at the top and a maximum scroll distance of 32 units. First person reaches about 86 degrees up or down.

Objexx City now has 36 blocks and 14 through roads. The four original buildings retain their interiors. The new fair, tram, clock tower and storefronts are scenery. Each city remembers its own van position until reload.

Yoyle City loads on first play. The pinned sketch yields 63,998 buildings on 3,548 developed blocks. The street map opens with V or controller View/Back and routes along the connected street network. A corner minimap follows the player or van, displays the next turn and reroutes as needed. F operates both floors of the Science Museum and the tower lift. The Evil Here Hotel lobby connects to four furnished rooms through a walkable hallway. All 641 pools support swimming, diving and climbing out. The Supervan can sink, releasing its driver into the water before returning to its parking spot. Yoyleberry bushes stop players and vehicles. Walking into the stadium ball kicks it. The river and visitor landmarks are game adaptations. See [Decisions](DECISIONS.md) for details.

The optional soundtrack for Yoyle City lives in `public/local-audio/mj.mp3`. Vite checks for it at startup. A clean checkout or a private preview uses the existing neighborhood track. See the [asset register](ASSET_REGISTER.md) before sharing any build.

The home header shows the package version and Git commit count at server startup or build time. Restart Vite after a commit to refresh the number. Downloads without Git history show a UTC timestamp instead.

## Main code map

| Area | Location | Notes |
| --- | --- | --- |
| Page markup | `index.html` | Home and beta-page structure. |
| Client/game logic | `src/main.js` | UI state, Three.js world, character loading, gameplay, client storage, and API calls. |
| Objexx City | `src/objexx-districts.js` | Surrounding blocks, decorations and street layout. |
| Yoyle City | `scripts/import-yoyle.mjs`, `src/yoyle-*.js`, `src/yoyle-guide.css` | JDK 17 import, rendering, interiors, visitor map and routing. |
| Supervan | `src/supervan.js`, `src/main.js` | Engine pull, drag, braking, steering limits, collision substeps and a separate seated pose for Liy. |
| Swimming | `src/pool-basin.js`, `src/pool-water.js`, `src/pool-physics.js`, `src/swim-pose.js`, `src/van-sink.js` | Tiled basins, local waves, buoyancy, character animation and van recovery. |
| Multiplayer coordinates | `server/player-position.mjs` | Shared position validation for each place. |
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
- The owner requested named model credits in the local Games page. Check the earlier anonymous attribution request for the Supervan before publication. See the asset register for source and permission records.
- Multiplayer works against the local development server or the isolated authenticated private-preview server; it is not a public service.
- The Three.js bundle is relatively large.
- New or replacement media must remain excluded until its permission is recorded in the asset register.
- The Supervan OBJ/MTL export is public with its creator's explicit permission for inclusion and redistribution through Objexx. No broader standalone or commercial asset license is recorded.
- Vehicle position and occupancy are not synchronized to multiplayer peers. Peers see swimming poses from replicated positions. Splashes and waves are local.

## Next handoff

Read `docs/WORKLOG.md`, then choose one narrowly scoped task. The next vehicle task is to optimize the 155k-triangle model; multiplayer driving should remain a separate change.
