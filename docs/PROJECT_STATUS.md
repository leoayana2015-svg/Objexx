# Project Status

Last updated: 2026-12-30

## Product snapshot

Objexx is a local-browser 3D object-character game and social-site prototype. The current beta includes a neighborhood, Objexx City and Yoyle City, playable characters, local multiplayer, chat, profiles, social pages, messages, a test shop, equipable gear, and a drivable city van with a visible seated character, animated wheels, speed-sensitive Ackermann steering, and acceleration/braking suspension response.

An isolated invite-only preview target now supports trusted remote game/multiplayer testing behind an access gate and HTTPS reverse proxy. It disables the prototype account API and social pages, uses temporary server-assigned guest identities, and includes only approved assets. Router and No-IP activation still require an exact hostname, credentials, and an external HTTPS check.

Dragging down or pulling the right stick down raises the third-person camera, including while driving. In first person, down looks down and up looks up. First person applies to interiors and the Yoyle Needy observation deck. The orbit goes almost overhead, with extra height at the top and a maximum scroll distance of 32 units. First person reaches about 86 degrees up or down.

Objexx City now has 36 blocks and 14 through roads. The four original buildings retain their interiors. The tower and station clocks use the browser’s local time. The fair wheel turns unless reduced motion is on. Follow the yellow signs south to Central Station. Three doors at world z 63 and x −111, −90 and −69 lead to a destination picker using the Games artwork. Yoyle City loads on demand. Travel animates locally for five seconds, then the existing multiplayer connection changes places. Both destinations use their normal session return point or spawn. Return via Games. The former tram lot is now a pedestrian square. Each city has its own shared Supervan. Parking resets after everyone leaves the server. Returning home saves a separate position, room and view direction for each map during this page session. Changing characters keeps those positions. Changing accounts or reloading clears them.

Playing Now uses the count-only `/objexx-players` endpoint in both relays. Browsing Home or Games never joins the server. Active game connections count once each, across all rooms. Private preview requires its session before serving counts and still disables comments. General and each map retain 40 comments and replies separately on the local site. The local API and browser fallback let authors delete comments and replies. Deleted parents lose their name and text. Their place in the thread disappears with the last reply. Anyone can read discussions. New comments, topics and replies require a verified account. Previously owned guest posts can still be removed with the original browser cookie. Author names open profiles when available.

Videos lists locally installed recordings and uploads by place. Guests can upload and delete their own recordings on the local server. Each recording has its own comments, replies and vote totals. Guests can read along. The server verifies the signed-in account for comments, votes and removing your own messages. The invite-only preview disables Videos and omits the recordings. New site activity displays the year 2016 while the server keeps real timestamps.

The local Forum keeps the 40 newest threads with up to 40 responses each. The thread title or reply count opens the discussion. Replies reference the post they answer. Deleting your own reply leaves any later responses in place. The Forum and map comments have separate drafts and manual refresh controls. Changing accounts or reloading clears drafts. Private preview still disables these pages.

In the Forum, General and map discussions, players can follow reply references to the original message and return through multiple levels. The path stays in the current view. Opening a different thread or refreshing clears the path. Deleted parents have a plain label.

Yoyle City loads on first play. The pinned sketch yields 63,998 buildings on 3,548 developed blocks. Press V or controller View/Back for street directions to a landmark or a custom waypoint. Both maps follow the camera unless north is locked. The draggable minimap starts at the bottom left, reroutes and shows miles left along the route. Shift-click places a pin under a marker. River pins keep the final leg from the bank to the water. Use the map's Teleport button, T or controller RT to travel on foot to the selected destination. Vans and passengers stay behind. The map also fits an active route again when resized.

The Science Museum has working double doors, solid velvet ropes, walkable stairs and upper windows overlooking the live city. Walk straight into the French Bakery. F or controller X starts a glass elevator ride at either landing of Yoyle Needy. Flags wave and their poles block movement. The Evil Here Hotel lobby connects to four furnished rooms. Walking into the stadium ball kicks it. The Yoyle River and visitor landmarks are game adaptations. Street blocks include 14,532 traffic lights, 22,792 streetlights and 36,714 telephone poles. Fixtures render by district. Intact signals stay red. A hard vehicle impact can topple a signal or streetlamp, cutting its power with sparks and a local sound. Damage persists locally across district changes. Four sagging wires follow each connected row of telephone poles.

The Yoyle street map includes five plazas with seating for chat. Berry Square is central. Chime Plaza and Orbit Court are on the middle ring. Kite Plaza and Lantern Garden are on the outer ring. A nearby pink van serves each stop at the start of play. The van button or L3 on the map finds a vehicle. Close zoom shows parked vans and supports routing to a driver’s door.

Yoyle City adds 154 shorter pink FreeSmart Vans beside streets. In either city, approach the driver’s door to drive or the rear doors to explore the cabin. Both van types have a moving steering wheel and fitted driving poses for Pen, Marker and Liy. A van can bend or crush individual branches on a Yoyleberry bush. The standing part still blocks walkers. All 641 pools support swimming, diving and climbing the ladders. Surface swimmers slide along lane ropes and can dive under them. The Yoyle River has a deeper bed at Y = −8. Under all eight bridges, releasing Dive lets the current carry the swimmer clear. Holding Space or A helps them reach an opening and surface. Only a bridge deck blocks rising along the banks. Yoyle Fountain has an independent circular oil surface, a solid central column, and a raised lip. Jump over it or use F / X at the edge. The basin reuses pool buoyancy and the wave field. Vans stop outside. Both vans lean as individual wheels lose support at pool and river edges. Submerged tires add drag. The pink van floats and can be steered ashore. Both vans keep water, spray and lane floats out of the visible cabin, including as the Supervan sinks. Ladder poses use each character’s measured reach. Pen and Marker use the rungs while Liy holds the uprights. The Supervan sinks, releases its occupants and recovers near the driver when possible. Both cabins let a player take a vacant wheel. The Supervan’s leg-powered recovery animation is local and repeatable. See [Decisions](DECISIONS.md) for details.

Both cities support handbrake drifts, tire marks and mass-dependent tree impacts. Light trunks can start a chain reaction. The largest trees sway but stay rooted. In Objexx City 72 streetlights and 100 signals at 25 intersections can break and spark. A van can knock a bench out of place and disable its seats. Street damage and tree motion stay local to each client. The short van can tip forward or sideways and recover from a partial tip. Steering stays active and the camera follows the chassis through landings. At the limit of a turbo drift, the Supervan can also tip sideways. Press F or controller X to get out of a settled van, walk up to it and press again to push. On an upside-down van, pushing at a door rolls it sideways. The rear push tips it lengthwise. The Supervan alone has a rechargeable three-second turbo on straight roads. Hold W + Shift or RT + RB and check the meter on the enlarged radio. A wider field of view and wind streaks follow the boost unless the player prefers reduced motion. Pen walks with his arms clear of his body. All three characters now grip the equipped sword with both hands. In Yoyle City impacts can push and turn parked vans. Menus, maps and chat release the controls while movement, effects and multiplayer updates continue. The handbrake is Space or controller A. Switch songs with the bracket keys, D-pad left/right or the radio arrows.

World music and the radio remember each song’s playback position on the current page. Vite detects the optional Yoyle track in `public/local-audio/mj.mp3` and driving and swimming effects in `public/local-audio/fx/` at startup. A clean checkout or a private preview uses the neighborhood track in Yoyle City and omits the local effects. See the [asset register](ASSET_REGISTER.md) before sharing any build.

Home and News read the same list in `src/news.js`. Add player-facing release notes there, newest first, with a fixed numeric `build` and release date. Only the four June posts use `null` because they predate the Git history. The first four headlines also appear on Home.

The home header shows the package version and Git commit count at server startup or build time. Restart Vite after a commit to refresh the number. Downloads without Git history show a UTC timestamp instead.

## Main code map

| Area | Location | Notes |
| --- | --- | --- |
| Page markup | `index.html` | Home and beta-page structure. |
| Client/game logic | `src/main.js` | UI state, Three.js world, character loading, gameplay, client storage, and API calls. |
| Objexx City | `src/objexx-districts.js`, `src/objexx-clock.js`, `src/objexx-props.js` | Streets, architecture, clocks, fairground, signals and benches. |
| Central Station | `src/objexx-rail.js`, `src/train-menu.js`, `src/main.js` | Railway, camera, destination cards, map loading and transfers. |
| Local recordings and dates | `server/recordings.mjs`, `server/video-discussions.mjs`, `src/videos.js`, `src/recording-player.js`, `src/video-discussion.js`, `src/site-dates.js` | Uploads, playback, video comments and votes, ownership and site calendar. |
| Player totals and comments | `server/player-count.mjs`, `src/comments.js`, `src/main.js`, `vite.config.js` | Live totals, map discussions, replies and legacy comments. |
| Yoyle Fountain | `src/fountain-basin.js`, `src/yoyle-fountain.js`, `src/pool-physics.js` | Circular movement, oil and splash simulation. |
| Yoyle City | `scripts/import-yoyle.mjs`, `src/yoyle-*.js`, `src/yoyle-guide.css` | JDK 17 import, rendering, interiors, visitor map and routing. |
| Vehicles | `src/supervan.js`, `src/main.js`, `src/driver-pose.js`, `src/freesmart-paint.js`, `src/yoyle-vans.js` | Driving, steering, seated poses, paint and parking. |
| Shared Supervan | `server/supervan-relay.mjs`, `src/supervan-ride.js`, `src/van-windows.js` | Driver selection, passenger motion, parking and live windows. |
| Street fixtures | `src/yoyle-posts.js`, `src/yoyle-wires.js`, `src/yoyle-signals.js`, `src/short-circuit.js` | Post placement, sagging wires, falling lights and sparks. |
| Actor interaction | `src/sword-grip.js`, `src/van-recovery.js` | Two-handed swings and the cabin recovery sequence. |
| Vehicle physics | `src/van-rollover.js`, `src/van-corner.js`, `src/van-suspension.js`, `src/van-turbo.js`, `src/van-float.js`, `src/van-edge.js`, `src/van-waterline.js` | Pitch and side contacts, axle response, boost, buoyancy and the dry cabin. |
| Yoyle River | `src/river-physics.js`, `src/river-surface.js` | Connected channels, flow, underwater visibility and wakes. |
| Van recovery | `src/van-push.js`, `src/van-assist.js`, `src/push-pose.js` | Nearby push prompts, hand positions, ground contact and landing impulses. |
| Street foliage | `src/yoyle-bushes.js`, `src/yoyle-city.js` | Local damage, collision and branch rendering. |
| Vehicle interactions | `src/van-doors.js`, `src/van-interior.js`, `src/van-lights.js`, `src/van-impact.js`, `src/loose-trees.js`, `src/tire-marks.js`, `src/vehicle-radio.js`, `src/turbo-view.js` | Rear entrances, cabin views, impacts, drifting, music and boost effects. |
| Plazas | `src/yoyle-plan.js`, `src/yoyle-plazas.js`, `src/plaza-seats.js` | Landmarks, benches and sitting poses. |
| Sound effects | `src/game-audio.js` | Web Audio playback, engine speed, braking, horn, collisions and swimming. |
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
- The driver simulates the Supervan. The Supervan has a driver, a front passenger and four two-person benches. Window stars and wall strips pulse unless reduced motion is on. The private preview allows ten players. The relay shares driving, tilt, parking and the final upright pose. The short push animation and impact sound play for the person pushing. Pink vans, pushes between parked vehicles, tree, bush and light damage, turbo charge and water effects are local. Friends infer swimming and ladder poses from position updates. Joining above the waterline can miss an ongoing climb.
- The museum flashback uses the three locally approved takes in `public/local-scenes/`. Leave the hiding spot and return to play it again. Liy stays hidden behind the vase in the approved first take. Git and the private preview omit the clips.

## Next handoff

Read `docs/WORKLOG.md`, then choose one narrowly scoped task. Try a ride across a bridge on two physical devices with different connection speeds. Check steering, window motion and boarding at the next stop.
