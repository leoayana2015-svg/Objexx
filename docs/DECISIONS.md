# Decisions

## 2026-12-30 — Video comments and votes

Keep each video's discussion in the local server's ignored video storage. An upload owns its discussion file and deleting it removes both. For installed recordings, validate the exact filename against the local manifest and files, then derive a storage key from that ID. Keep the filename stable when updating a title or poster. Renaming the file gives it a new discussion.

Reuse the map comment rules for each recording, with a 180-character limit and up to 40 entries including retained parents. The server serializes edits, checks the session account and stores one choice per voter. Only totals and the current viewer's own choice reach the browser. Refreshing comments updates the player panel and gallery totals in place.

## 2026-12-30 — Teleport to the selected map destination

Normal navigation stays available until the player explicitly chooses Teleport. Use the exact pin shared with navigation, including water. The controller can also teleport directly to a highlighted stop. Load collision data for the destination before moving anyone. Look up to 16 world units around a blocked point, then keep the route and player in place if the area is full.

Travel moves the player alone. A driver releases the seat and parks the van at the departure point before sending the arrival position. This preserves passengers' shared location. The last map entry points at the active van's center, so it needs a clear spot beside a door. Other van markers already track door positions.

## 2026-12-29 — Local recordings and verified discussion authors

The local Vite server streams recordings from an ignored directory under `.objexx-data`. Each upload has its own directory and becomes visible only after the file and metadata are complete. A separate browser cookie lets a guest remove their own video without changing the account session. Optional installed videos use a local manifest in `public/local-scenes`. The normal development build can include that folder, so keep it local.

The server verifies the author of each new discussion post and each restored browser post. A saved name alone cannot grant posting access. Archived accounts have a public profile and cannot sign in. Guests can still read discussions and remove their previously owned messages.

The site calendar applies a 2016 ceiling when displaying dates. Changing `siteYear` in `src/site-dates.js` changes the ceiling in one place. Keep real dates in the News source and real timestamps in the database. Ordering, game clocks, rewards and cookie expiration use real time.

## 2026-12-29 — Replies in the Forum

Each topic stores its own reply list. The shared comment rules preserve a reply’s exact parent and discard deleted text without losing later responses. The Forum uses a thread and reply ID pair to avoid giving a guest control of a different message with the same imported ID. A missing reply list means an existing topic has no responses yet.

The local middleware queues writes so simultaneous replies read the result of the preceding save. The client discards a refresh result if a newer snapshot has already arrived. This keeps a delayed page load from overwriting a successful post on screen.

## 2026-12-29 — Keep replies when a comment is removed

The local server checks a comment cookie issued during login, registration or verified account migration. A shared guest label cannot establish ownership, so new anonymous posts get a browser-specific key. The 30-day cookie changes when switching from guest to an account. Public responses include only the IDs the current viewer can delete. This limited check leaves the rest of the prototype account system unchanged.

A parent with surviving replies keeps its ID and position in the conversation. The server discards its author and text and remembers removed IDs so stale local imports cannot bring back deleted messages.

## 2026-12-29 — Supervan capacity and recovery

Ten seats include the driver. Four split double benches and a front passenger seat leave a continuous aisle. The window seat and its neighbor share the same boarding spot. The exact cushion coordinates still distinguish passengers over the relay. The recovery panel moved one bay towards the rear to clear the last row. Five batched light groups animate the stars and strips. Reduced motion leaves the lights steady.

Pushing a van takes two deliberate inputs with a walk in between. Only the short shove is animated. The contact model starts from the actual resting angle. A door push on the roof uses the opposite roof edge as its pivot, preserving the direction of the nose. A wall or pole can shorten the roll. The first tire contact supplies a suspension impulse and the optional local thump. Water uses the splash instead.

The shared Supervan needs a sustained high-speed drift to tip. A player can let go before the balance point and land back on the tires. The relay transmits signed bank angles, settles abandoned rolls, and accepts a nearby on-foot recovery only for a parked wreck. The shared wreck stays put until then. Pink vans continue to simulate locally.

A Yoyleberry bush keeps a pressure value per branch after contact. The rounded body bends leaves and the tire paths press them further down. Walking collision follows the upright parts. Returning to the district restores local damage for this session.

## 2026-12-29 — Driving, waypoints and character changes

The short pink van uses separate forward and sideways contact models. The first axis to lift controls that tip. Speed, steering angle, grip and gravity determine whether it comes back down or rests on its side. Tire impact speed drives separate damped springs at the axles. The camera tracks the projection of the center of mass through ordinary driving and a tumble so the handoff stays smooth.

Only the shared Supervan has turbo. The local driver spends a three-second charge. It recharges over eight seconds after a one-second pause. The relay accepts up to 60 units per second on forward turbo packets, including coast-down above the normal 42 limit. Parking, reverse and sinking retain their original limits. Charge is local to each driver. This is a cooperative prototype.

Custom pins use the coordinates under the pointer at press time. At city zoom a label can cover many blocks, so only the visible marker is clickable. Shift-click bypasses markers. The route can end in the river, using a dry approach and a final swim. Distance sums the displayed route and counts 50 meters per block to match the supplied Yoyle scale even though the streets were widened for play.

Going home saves a position and camera direction in memory per map. A character swap preserves the spot. Seats and steering inputs are released. A cabin exit uses the van’s current location and an elevator ride resolves to the nearer landing. Nothing is written to the account database.

Fallen street fixtures persist on this client as districts unload and reload. The live collider leaves the district list when the post breaks. Other players retain their own scenery. The telephone network joins neighboring poles on the same curb and skips missing blocks. This leaves nine isolated poles across the imported layout.

## 2026-12-29 — Distinguish the two vans on land and water

The short van uses a side-view contact solver during hard, straight braking. Pitch, momentum, gravity and contact friction decide how it lands. Steering and tire slip still use the ordinary driving model for turns and handbrake drifts. The larger Supervan retains its original braking behavior.

Pink vans float locally with drag, current, steering and a spring response at the waterline. The Supervan still uses the shared sinking and recovery flow. A driver far from a road can recover on an open riverbank within the existing 125-unit relay limit. The dry road deck and the submerged passage share the same crossing coordinates. Only a diver uses the continuous channel below a bridge.

The pinned city export contains 7,816 signal, 12,570 lamp and 20,480 telephone pole records. The old per-block sampling cap omitted many of them. Street posts now have their own placement pass. The current layout retains 36,363 clear source positions and adds 37,675 deterministic sidewalk positions for the requested totals. Both models and colliders use that list.

The Supervan recovery panel operates on the local character and automatically enters its name. The room stays active while it runs. There is no death or health system, and one player cannot relocate another through the panel.

## 2026-12-29 — Share one Supervan in each city

Both servers use the same relay. The first driver to claim a city controls the vehicle. The relay sends position, heading, speed, steering and sinking state. A release or disconnect parks the van. If the driver stops sending for ten seconds, the relay parks it on the next update or join. Once everyone leaves, new arrivals start at the original bays.

The walkable room stays in cabin coordinates. A single reduced-resolution camera renders the street through all windows using the van’s heading and the passenger’s position and gaze. Passenger movement inside the room still uses ordinary player updates. Interpolation stops at the last known position. The hatch checks the latest speed and tries the rear, sides and front for a clear exit. A sinking van releases riders in the pool.

At driving distances a rounded tire profile replaces the grooves and a projection of the original lettering replaces the raised letters. The full detail returns up close. The steering pivots, wheel hubs and collision footprint stay the same.

## 2026-12-29 — Separate the driver’s door and walkable rear cabin

The pink van shortens the middle of the body and brings each axle inward by 1.435 units. The height, tires and overhangs stay the same. Steering, seats, entry points, collisions, shadows and sinking use the short dimensions. Elbows bend between shoulder and grip, and a fitted cushion supports each driver.

The rear hatch enters a separate first-person room so the cabin can be bigger than the vehicle. One room per size is built on demand. A cabin ID follows its vehicle when the driving rig switches places with a parked one. The smaller pink van still returns the player to the boarding spot and captures a panorama on entry. Only the shared Supervan updates the view continuously.

## 2026-12-29 — Let the city keep moving through menus

Menus, the street map and chat take input while the simulation and position relay continue. A van coasts without throttle. Controller actions used in menus wait for release before resuming play. At speed the handbrake adds rear slip. At low speed it brakes normally. The radio selects from existing tracks on the world music player, returning to the city track on foot.

Parked vans exchange momentum and angular motion at the impact point. They stop at pool edges. Only the driven vehicle runs the sinking sequence. A fast collision releases a tree from its rendering batch. Linked trunk and canopy masses respond to gravity, ground contact, kicks and further impacts. These changes stay local to the session, like flattened bushes.

## 2026-12-29 — Give each plaza a name and shared seats

Five parks beside van bays became map stops. Each has a different landmark and six benches with two sitting positions apiece. A seated character is inside a solid bench at an exact seat position. Peers use that position to display the sitting pose without a new network message. An occupied seat is skipped. If two players sit simultaneously, both clients compare player IDs and one player steps back into a clear spot. The same rule applies to cabin chairs.

## 2026-12-29 — Keep navigation, hotel rooms and vehicles in the existing Yoyle world

Both maps use the camera heading by default, with an optional north lock. The route still uses the van’s heading for driving directions so orbiting the camera leaves the next turn unchanged. Map clicks and controller pins use the inverse view rotation. Pins inside a building or the river move to a clear edge. The full map takes controller input before gameplay so choosing a stop cannot also jump or exit the van.

The Science Museum uses a single interior ID for both floors. A ramp follows the modeled treads so players can walk continuously between floors. The city stays visible through the open doors and gallery windows. The French Bakery opens directly onto the street.

The optional museum flashback plays after a short pause behind the vases downstairs. Leaving that spot resets it. Waiting or jumping in place does not restart playback. Playback suspends game input and music. Escape, a click or controller B returns to play. Vite requires all three local clips at startup so every playable character has a matching take. The private preview excludes these clips.

The four hotel rooms share a corridor, interior ID and collision space. The chase sequence in the supplied *Well Rested* video guided the colors, furniture, damaged wall and door styles. Hotel door animations run only while visiting the hotel. This change adds the environment without a scripted chase.

## 2026-12-29 — Share one driving rig across the fleet

Yoyle City places pink vans in parks beside roads, clear of junctions and travel lanes. Only nearby parked vans need simplified meshes. Switching vehicles moves the full rig to the selected van and leaves a parked copy behind. Each character’s seated pose puts the hands on the turning wheel and feet by the pedals. Exiting restores the normal pose and scale.

Steering eases toward the requested angle and limits tight turns at speed. Collision checks use the van’s rotated footprint and the obstacle axes to avoid false contact at corners. Glancing hits slide along the surface. Yoyleberry bushes block walking until a van flattens them for the session.

The end entering a pool first tips down. The driver starts swimming after 1.15 seconds and can bump into the submerged van. After nine seconds or on leaving the map, recovery looks for a clear road near the player and falls back to the original parking spot.

## 2026-12-29 — Simulate the active swimming pool locally

The 641 pool lots share instanced basin geometry. Their inner 80% is open in the terrain. Parking checks and street routing avoid the water. The van can cross the rim, with its centre triggering the splash and sink. On foot, the tile lookup switches to buoyancy, drag and wall constraints when the player reaches the water. River banks are separate.

One disturbed basin at a time gets a detailed mesh. Its damped height field advances at 60 steps per second and reflects waves off the walls. Swimmers sample the displaced height. The water shader computes distance to the rim per pixel so changing mesh detail keeps the same lighting. The mesh retires five seconds after the last contact. Remote players use their existing position and room data for animation. This avoids simulating hundreds of empty pools or sending grids over multiplayer.

## 2026-12-29 — Give Evil Here Hotel a dedicated model

The original hotel stop was a renamed high-rise. The replacement uses the same block with a wider frontage and lower roof. The shared plan positions the doorway, map footprint, street stop and collision bounds. The game builds the exterior and lobby in Three.js using the supplied *Well Rested* footage around 15:07–16:27 as a visual reference. No episode media is bundled.

## 2026-12-29 — Import Yoyle City at build time and render it in Three.js

The default `bb.png` mask and the seeded generation sections of [carykh’s sketch](https://github.com/carykh/yoyleCityWords/blob/b1e9a8f714c23cb143880a430543bf627146731e/yoyleCityWords.pde) run under Processing core 2.2.1. The importer converts the necessary Processing types and casts to Java, skips blank placeholders and excludes the legacy OpenGL drawing loop. It checks the source archive, runtime and output record checksums. JDK 17 and a network connection are needed for the first import. Keep the runtime, source cache, layout and texture pack out of Git.

The YC02 file has an eight-byte header and 278,806 fixed-size records of 30 bytes each. It contains 63,998 ordinary buildings. The counts in the supplied wiki notes describe another result. The game reads the actual records, uses a uniform 104-unit block, gives each driving lane 6.3 units for a 4.6-unit-wide van and instantiates only nearby districts. Each face uses its own columns, floors, brightness, spacing, wall and roof colors. The shader uses the original word images and preserves their proportions. The bakery and hotel have dedicated signs. The sketch draws its windows procedurally. Our port also uses the sketch’s window PNG for subtle frames.

The released sketch disables river noise and the stadium drawing call. The game adds a river through an open part of the plan, aligned to eight of the sketch’s 55 connecting spans. Three additional road runs link the street networks. The landmarks, walkable terrain, foliage sampling, camera, interactions and routing are specific to Objexx. The street map and collisions share the same layout. The relay uses separate bounds for each place so both cities can grow independently of the neighborhood.

## 2026-08-25 — Isolate remote testing behind a private-preview target

**Decision:** Do not harden or expose the Vite development server. Build a separate approved-assets-only target and serve it from loopback behind an HTTPS access gate. Disable the prototype account API and social pages, use temporary guest multiplayer identities, and require exact-origin authenticated WebSockets.

**Why:** The local account system stores plaintext test passwords and has no real authorization, and the development server exposes tooling and data paths that do not belong in a remote preview. A separate fail-closed target preserves remote trusted-friend testing without treating the prototype as public authentication or reading local account data.

**Consequence:** Private preview users get the approved game, character, shop, image, and audio assets plus multiplayer, but not shared accounts, profiles, messages, comments, or forums. A public social launch still needs a production identity/data redesign; any future asset still needs approval before inclusion.

## 2026-08-15 — Derive vehicle turning from wheel geometry

**Decision:** Turn the Supervan with a rear-axle bicycle model using its measured wheelbase, then derive separate front-wheel Ackermann angles from each wheel's actual lateral position. Limit steering progressively as speed rises and keep the physics root upright while the visual body rolls outward.

**Why:** Directly adding yaw from raw input allowed unrealistic near-stationary rotation and made the visible wheel direction disagree with the path. A geometry-based model produces one consistent rule for forward motion, reverse, keyboard input, and analog controller input.

**Consequence:** The van cannot pivot while stopped, has a tight low-speed parking angle and a calmer high-speed radius, and visibly loads its suspension during a turn. Its measured wheelbase and rear-axle offset are now handling constants that must be retuned if the vehicle model is replaced or rescaled.

## 2026-08-05 — Start with a safe public source snapshot

**Decision:** Publish source code and project documentation, but exclude local data, generated artifacts, private handoff material, and unverified media.

**Why:** The local data may contain plaintext test passwords and user-generated content. The existing media bundle has no recorded redistribution rights. Publishing either would create avoidable privacy and legal risk.

**Consequence:** The public code can build, but a full local visual experience requires approved replacement assets. Asset approval is now a prerequisite for a complete public demo.

## 2026-08-14 — Keep the supplied Supervan model local-only

**Decision:** Implement the city vehicle behavior in source code, but keep the exported OBJ/MTL model inside the ignored local asset area until its creator, source, license, and redistribution rights are verified.

**Why:** The user-supplied archive is sufficient for local prototyping but contains no attribution or license evidence. It also names a recognizable third-party property and refers to missing external texture files.

**Consequence:** This machine can show and drive the supplied van. A fresh public checkout still builds, but the van cannot load until an approved local asset is supplied at the documented path. Driving is local-player behavior only; multiplayer vehicle synchronization is a separate future slice.
