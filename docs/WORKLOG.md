# Work Log

Use newest-first entries. Keep each entry short enough to scan, but specific enough that a new agent can continue safely.

## 2026-12-30 — Video comments and voting in Build 39

- Added per-video comments, threaded replies, author deletion and Like/Dislike controls. The player preserves playback and drafts. The gallery shows totals and the player has a Refresh button for new activity.
- Added local video discussion storage and tests for sessions, concurrent edits, deletion, vote privacy and clip isolation. Both build targets and all 274 tests passed with the existing bundle size warning.
- Chrome checks with disposable accounts, an upload and an installed clip covered guest access, vote changes, nested replies, draft retention, uninterrupted playback and opening a newly registered author's profile. Checked the map and Forum views and verified Home and News at 320, 390 and 1152 pixels. Local scripts and screenshots are under `.verify/build39`.
- For a larger library, measure the cost of reading discussion totals on gallery refresh before adding a cache.

## 2026-12-30 — Optional Yoyle City teleport in Build 38

- Added an explicit Teleport action to the street map. Landmarks, custom pins and vehicle markers share the selected route target. The player can swim at water pins and leave a vehicle behind. Resizing the map keeps a selected route in view.
- Added landing checks in `src/yoyle-teleport.js` and tests for occupied, rotated, wet, bounded and blocked spots. Both build targets and all 270 tests passed with the existing bundle size warning.
- Chrome covered all fixed stops, a saved pin, both van types, leaving a moving vehicle, swimming, simulated controller input and narrow screens. Verified Home and News at 320, 390 and 1152 pixels. Browser scripts and screenshots are in the ignored `.verify/build38` folder.
- The driver test used a simulated relay. Check with a second player in the rear cabin during the next multiplayer playtest.

## 2026-12-29 — Local Videos and discussion accounts in Build 37

- Added video previews, uploads, streaming, place filters and owner deletion. Local recordings and account data stay out of Git and the invite-only build.
- Required verified accounts for new comments, topics and replies. Linked authors to their profiles and restored the active account from the server session. Site dates now display 2016 for recent activity and preserve earlier years.
- Passed both build targets and 266 tests. Chrome checks covered account switching, reloads, nested replies, guest reading, upload ownership, playback, and Home and News at 320, 390 and 1152 pixels. The existing bundle size warning remains.
- The development server has a 100 MB per-file limit. Check available disk space before testing a large recording collection.

## 2026-12-29 — Swim clear of the Yoyle River bridges in Build 36

- Fixed a bank lock at all eight spans. The old padded water check also covered the last unit beside each wall, trapping swimmers at the 0.62 wall clearance. The new test uses the actual bridge decks. Hold Space or A to clear a deck and surface. A parked van above no longer blocks a diver.
- The river has its own bed at Y = −8. Adjusted diving, pose limits, camera tracking, bank walls and the sinking Supervan. Pool and fountain depths and the nine-second recovery are unchanged.
- The two-bank regression failed on the old code. Both builds and 256 tests passed with the existing bundle-size warning. In isolated Chrome tests, crossed all eight spans below a parked van and climbed both banks with simulated controller inputs. Verified Home and News at 320, 390 and 1152 pixels. Browser checks are in the local .verify/build36 directory.
- Recheck steering under a deck with a physical controller during the next playtest.

## 2026-12-29 — Follow a reply to its parent in Build 35

- Made “In reply to” focus and highlight the parent message. Back to reply retraces each step. This works with identical excerpts and keeps the editor open. Deleted posts remain plain labels.
- Scoped each lookup to the visible discussion. No changes to stored comments, Forum records, ownership or the account API.
- Both builds and 253 tests passed with the existing bundle warning. Isolated Chrome checks included 150 jumps across 18 combinations of discussion, screen width and storage mode. Checked keyboard focus, deletion, drafts, private preview, and the dated News entry on Home and in the archive. A busy fixture port required a rerun on an unused loopback port.
- For future layout changes, repeat the checks in `docs/TESTING.md`.

## 2026-12-29 — Make Forum topics into conversations in Build 34

- Added expandable Forum topics with response counts, replies to posts or other replies, and removal of your own replies. Existing threads work without re-posting. Server writes now run in sequence so simultaneous replies survive.
- Added discussion refresh and separate reply drafts to map comments and Forum topics. Corrected shared guest labels, stale responses, scroll position on mobile and drafts surviving an account switch. Kept the clear-local control on the offline board only.
- Both builds and 253 tests passed with the existing bundle size warning. Disposable Chrome fixtures covered older topics, post and reply drafts, signed-in and guest ownership, deletion, migration, reload, private preview and 320–1120 px layouts. Checked Home and the News archive at 320, 390 and 1152 px. No real accounts or posts were used for testing.
- Live changes appear on refresh or returning to the tab. The account prototype remains local only.

## 2026-12-29 — Delete your own comments in Build 33

- Added Delete with confirmation to General and map discussions, including replies. Verified ownership on the local server and kept other players’ replies visible. Shared guest names cannot identify the authors of old anonymous posts.
- Both builds and 247 tests passed with the existing bundle size warning. Isolated Chrome checks covered different accounts and guests, cancellation, deletion, reload, stale imports, browser-only storage and private preview. Checked Home and News at 1152, 390 and 320 pixels.
- Keep the public preview’s social features disabled until the prototype account system is replaced.

## 2026-12-29 — Open Central Station and the Yoyle Fountain in Build 32

- Moved Objexx City’s station south of the road grid. Added a railway, two selectable destinations, moving doors and a departure camera. Session return points, music and the multiplayer connection survive the transfer. Yellow signs lead from the Gear Shop to the platform.
- Detailed the original buildings, fairground and city trees. Both clocks use local time. Added working signals, breakable lights, movable benches and momentum transfer between trees. Damage is simulated separately by each client.
- Used the supplied BFDIA 13 footage at 4:39–4:56 to model the tiered, fluted fountain, vines and moving lavender and cream oil. Tested getting in, diving and climbing over the rim. No video or new third-party media was added.
- Added live player counts, separate local map discussions and threaded replies. Kept legacy comments in General. The chosen Home note addresses players. The hidden encounter credit stays in source and the asset register. Added four release posts.
- Both builds and 240 tests passed. Chrome checked both train routes with two guest clients and a Home observer, keyboard and simulated gamepad, cancellation, impact and seat behavior, clock alignment, each swimmer, and News at 1152, 390 and 320 pixels. Disposable data verified comments, reply persistence and private preview restrictions. Vite still warns about the size of the main bundle.

## 2026-12-29 — Show release builds beside News dates

- The News index and article use the same date and release build. Use the first build that introduced the headline feature for retrospective posts. The four June posts predate the first Git snapshot, so they say “Before Build 1.”
- Confirmed the first drivable Supervan in Build 2 and corrected its date to August 14. Yoyle City arrived in Build 17 and the pink van in Build 22. Recorded the release-number step for future posts.
- Both builds and 216 tests passed. Chrome verified all 18 dates and articles on desktop and at 390 and 320 pixels wide. The existing Vite size warning remains.

## 2026-12-29 — Keep News current with every game update

- Recorded the owner’s standing request in `AGENTS.md` and the pre-push checklist. Check every player-facing change against `src/news.js` and include the matching posts in the same GitHub push.
- Verified that Home and News share the same source and the previous gameplay commit included its News update. This change only updates contributor instructions.

## 2026-12-29 — Catch up News, add ten-seat Supervan rides and push vans upright

- Added 13 dated News posts, including Yoyle City and the pink FreeSmart Van, and kept the four June posts. Home takes four headlines from the same list. Added the News step to the development workflow.
- Enabled the owner-approved short pushes for Pen, Liy and Marker. Exit and walking stay manual. Side pushes on an inverted van now roll it away from the player. A rear push keeps the approved end-over-end motion. A single tire sound plays at touchdown with local effects enabled.
- Replaced the Supervan’s spaced-out rear chairs with four double benches. Moved the recovery panel towards the rear, kept the aisle open, and animated the window stars and wall strips. The private preview allows ten players including the driver.
- A sustained handbrake turn from nearly full boost can roll the Supervan. Releasing early lets it settle. Both relays now share lean, roll, parked side rests and the final recovery. The pushing player sees the hand animation. Nearby bushes retain damage branch by branch during the session.
- Passed both builds and 214 tests. Vite still warns about bundle size. Chrome checks covered both cities, keyboard and simulated pad recovery, sound timing and muting, nine passenger spots, moving windows, reduced motion, and the 17 News articles at 390 and 1152 pixels. Ten local sockets rode together on each relay. No public preview was started.
- Learned that the inverted van’s original pitch reverses its nose direction. A door push must keep that heading when switching to side rotation. Next, check a full ten-person ride on separate devices when the owner schedules a playtest.

## 2026-12-29 — Fix Pen’s arms and pool edges

- Pen’s left arm and hand were inside out. Reversed those two pieces during rig assembly and moved both shoulder pivots out to the shell. The source model is unchanged.
- Ladder arms now bend within their measured reach. Pen and Marker release the upper rungs one hand at a time. Liy lifts her arms around the rails. The last step clears both handles and restores the standing pose for local and remote swimmers.
- Both vans check support at each tire on pool and river edges. Uneven support tilts the chassis, submerged tires slow it down and the water simulation inherits the starting angle. This approximates suspension under load. Extreme speed and unusual corners are useful follow-up checks.
- Passed both builds and 184 tests. Isolated Chrome with software WebGL covered all three ladder climbs, 180 walking frames for Pen, diagonal and side overhangs, backing away, and driving both vans into a pool in both gears. The existing bundle size warning remains.

## 2026-12-29 — Show turbo speed and keep the Supervan cabin dry

- Added up to 22 degrees of extra field of view and animated edge streaks to the Supervan. Both ease out after a burst and respect reduced motion. The orbit distance, 60-unit speed limit and driving physics are unchanged.
- Reproduced water and a lane rope crossing the front seats before driver ejection. The pool and river now use the length of the active model, the windshield slope and the local or remote sink state. The ropes dip under the body without dropping below the tiles.
- Replaced the old recovery wording with “Press X to flip the van upright” on controller and the F equivalent on keyboard. Updated both local PNGs and captured a transparent wind overlay.
- Both builds and 177 tests passed. Chrome with software WebGL covered keyboard and simulated controller, both cities, reduced motion, menus, boost depletion, left and right rollovers, pool entry, forward and reverse river entry and a simulated passenger exit. The next useful check is a physical controller run on a lower-powered machine.

## 2026-12-29 — Improve vehicle control, directions and character changes

- The pink van can tip sideways, recover from an incomplete flip and land on sprung axles. The camera stays level and steering remains live. Pool and river shaders keep the cabin clear. The Supervan has a rechargeable boost with a meter on the larger radio. See the driving controls in the README.
- Fixed map labels capturing custom pins and the controller selecting Tower lift after reopening a route. Added remaining miles, river approaches, session return points and shorter ladder strides. Widened the rails to clear Liy’s torso and aligned Pen’s shoes with his legs.
- Traffic lights and streetlamps fall, go dark and spark after a hard impact. Added the optional local zap and 34,779 four-wire spans. Nine isolated poles have no neighbor across a continuous street. Fixture damage and boost charge stay local.
- Verified normal and private builds and 173 automated tests. Chrome checks covered both vans, simulated controller input, guest multiplayer, turns and landings, river pins, phone wires, broken lights, swimming, ladders and changing all three characters. Checked rail clearance in all 641 pools. The existing bundle size warning remains. Check a boosted ride with two physical devices next.
- Exported 439 individual UI images locally, including guest screens, controls, blank parts and transparent overlays. Generated files and private audio remain outside Git.

## 2026-12-29 — Improve cabin controls, street detail and water physics

- Added an inside driving prompt, lower seats, clearer cabin views, lined rear doors, matching van lettering, per-song resume and a repeatable leg-powered recovery panel. Pen rests his arms at his sides. All three avatars use a two-handed sword grip.
- Added short-van pitch and buoyancy, faster reverse for both vehicles, swimming through the river bend and under bridges, solid lane floats, weighted tree impacts and a local trunk sound. Restored and supplemented street posts to reach the requested totals.
- Verified the normal and private builds and 137 automated tests. Chrome checks used isolated guests, local relay traffic, a simulated controller and software WebGL. Covered both cities, competing drivers, all seats and characters, swimming under eight spans, pool lanes, floating, sinking, driver loss and hard-brake outcomes.
- The retained street placements share their collision records with the renderer. Recovery near the river preserves the existing relay distance check. Pink vans and the recovery animation stay local. The next useful check is a ride across several districts on physical devices.
- Recorded the owner’s standing request to push verified project changes to GitHub. Local data and unapproved media stay excluded.

## 2026-12-29 — Share Supervan trips and improve Yoyle City travel

- **Changed** both servers to share one Supervan per city. The driver sees the rider count. Passengers can walk, sit in five chairs, see the driver steer and watch the streets through the windows. A stop, disconnect, missed updates or pool crash now has a defined exit or recovery path.
- **Improved** the street map with a nearest-van shortcut, moving targets and routes to parked van doors. Corrected the lift destination. Added solid shafts for visible traffic lights, lamps and telephone poles. Kept divers inside the pool and animated friends climbing ladders. Simultaneous seat requests now resolve the same way for both players.
- **Reduced** the Supervan from 159,644 to 17,420 visible triangles at driving distance. Close views keep the original lettering and tread geometry. Movement alone no longer rebuilds the online list or uploads a new name texture.
- **Verified** both builds and all 107 tests. Chrome checks included both cities, a three-guest pickup and driver swap, competing drivers, simultaneous seating, lost connections, all five plazas and all three character rigs. The packaged Yoyle City trip used keyboard controls from spawn through drop-off. Checked 154 parking bays, 641 pools and 4,368 simulated turns. Rechecked the museum, elevator, flags, trees, radio, drifting and the local-only media exclusions. Eight simulated guests stayed connected for 28 minutes, including nine driver timeouts and 88,208 position and ownership checks.
- **Learned** that the back room needs its own walking coordinates. Applying the van’s position directly to a rider would break interior movement. The window camera and exit checks use the shared position instead.
- **Next** compare a ride on two physical devices. Local tests used Chrome with software rendering, simulated controllers and loopback networking. Pink vans and scenery damage still simulate locally.

## 2026-12-29 — Add walkable vans and meeting places across Yoyle City

- **Changed** the pink van to match the shorter side view. Added rear entrances in both cities, two walkable cabin sizes, adjustable seats, closer grips and pedals, a radio and handbrake drifts. Fixed Liy’s shoe angles and walking arms.
- **Added** momentum and rotation for parked vans, uprootable trees in both cities, waving flags with solid poles, a glass lift ride, pool ladder climbs and five mapped plazas with 60 seats. Menus release input while the city continues. Leaving the museum hiding spot lets you replay the approved takes, including the original Liy take.
- **Verified** both builds and 76 tests. Checked all 154 van bays, routes to all five plazas, seat clearance, the bakery flags and 641 pool ladders. Chrome checks covered both van sizes and interiors, all drivers, impacts, repeat tree kicks, drifting, radio controls, movement under menus, lift rides, ladder climbs, sitting and repeated museum playback. Controller input and seated peers were simulated. The private build omits the local audio and clips.
- **Learned** that using a local vehicle ID across rig swaps keeps cabin occupants distinct. Capturing the street at entry gives an inexpensive view but freezes outside movement in the glass. The plaza floor must draw above the park surface in distant districts.
- **Next** test two people arriving at the same bench on separate devices. Simultaneous seat claims can overlap. Vehicle and tree physics are still local.

## 2026-12-29 — Add the FreeSmart fleet, street navigation and museum flashback

- **Changed** both cities’ steering, corner collisions and seated poses. The wheel and hands move together. Yoyle City adds 154 drivable pink FreeSmart Vans, flattenable berry bushes, rear-first sinking, nearby recovery, consistent pool lighting and road rendering at low camera angles.
- **Added** a draggable camera-oriented minimap, custom pins, quieter music and six optional driving and swimming effects. Rebuilt the bakery and museum with a walkable staircase, live views outside, working doors and jumpable ropes.
- **Enabled** the locally approved Pen and Marker third takes and Liy’s original take behind the vases. The three clips and six effects are local files. See the asset register for sources and exclusions.
- **Verified** both builds and 54 passing tests, including all parking bays and recovery near all 641 pools. Checked the local files against the built copies and confirmed the private preview omits them. Chrome checks covered vehicle swaps, turns, bushes, crashes, swimming, route changes, five map sizes, both interiors, sound, all clips and skips. Controller checks used simulated input.
- **Learned** that Marker’s hands share the original leg groups. The driving rig and revised clip separate them. The earlier collision check treated empty corners of a rotated van as solid.
- **Next** try steering, pin placement and flashback skipping with a physical controller.

## 2026-12-29 — Loop the supplied music in Yoyle City

- **Changed** the local Yoyle world track to the supplied `mj.mp3` using the existing music switch, volume and loop. Vite falls back to the neighborhood track when the file is missing or the preview is built.
- **Learned** that placing a local track in the approved public asset folder failed the preview checks. Kept the existing approval list intact, removed ID3 tags from the working copy and placed it in the ignored local audio folder.
- **Verified** unchanged audio packets, both builds, absence from the private preview, and all 42 tests. Chrome played the 73-second track, looped across the end, muted and resumed. Going home and switching maps restored their usual music.
- **Next** confirm creator and redistribution permission before including the track in any shared build.

## 2026-12-29 — Connect the hotel rooms, add route guidance and let the Supervan sink

- **Changed** Yoyle City with hotel rooms 001–004, a live route minimap, controller map controls, solid Yoyleberry bushes and pool crashes. Both cities use a seated pose that keeps Liy inside the van.
- **Verified** both builds and all 41 tests. Tested 10,256 entry cases across 641 pools. In Chrome, walked through all four rooms and back out, drove into pools in both directions, swam against the submerged van, checked vehicle recovery and drove and walked into a bush. Checked Liy through the windshield and from the side and above, as well as her size after exiting.
- **Checked** rerouting, arrival, cancellation, opening the map while driving, unplugging a simulated controller and five display sizes. The existing bundle size warning remains.
- **Learned** the side pillar narrows at the roof. Testing Liy against the sloped cabin exposed clipping that a total height check misses.
- **Next** try the map and van together with a physical controller.

## 2026-12-29 — Give the Supervan progressive acceleration

- **Changed** both cities to use engine pull, rolling resistance, air drag and separate coasting and braking. Forward speed builds toward 42 world units per second. Reverse remains limited to 4.5. Short physics steps keep the van moving consistently on slower frames.
- **Verified** both builds, all 38 tests, and isolated Chrome drives on both maps. At 60 FPS the straightaway speeds were 15.4, 33.0 and 40.9 after 1, 4 and 10 seconds. Tested partial trigger input, braking, reversing and the Objexx City boundary.
- **Learned** the first steering pass ran wide at 15 FPS. Quicker steering response and a high-speed turning limit kept both Yoyle spawn turns within four units of the road centre at 15, 30, 60 and 144 FPS.
- **Next** try physical controller feedback. The wheel and trigger inputs were simulated.

## 2026-12-29 — Add swimmable pools, a higher camera and Evil Here Hotel

- **Changed** all 641 Yoyle pools to open tiled basins. Added ladder entry, dives, buoyancy, swimming poses, wall exits, waves, spray and bubbles. Expanded vertical camera travel and scroll range while preserving the separate first-person controls.
- **Rebuilt** the hotel on its existing block with a low pink roofline, leaf windows, vines, flashing inverted sign and an enterable lobby and corridor. The source was the owner's copy of *BFDIA 6*. Room 003 remains closed.
- **Fixed** a transient missing `pool-basin.js` import on the running Vite server. Verified module requests and tested the remaining changes in a separate local copy before applying them together.
- **Verified** both builds and all 34 tests. The existing bundle size warning remains. In isolated Chrome, checked two pool orientations, all three avatars, keyboard and simulated controller input, the high orbit, first-person limits, hotel entry and exit, bridges, van handling and place changes.
- **Learned** that zeroing outward velocity against a pool wall interrupted the climb timer at high frame rates. Position clamping now preserves the push. The new tests cover 30, 60 and 144 FPS.
- **Next** check two clients swimming together. Swimmer poses follow replicated depth, while water disturbances stay local.

## 2026-12-29 — Expand Objexx City and add Yoyle City

- **Changed** Objexx City to a 36-block grid with 14 through roads and the original four interiors. Added a separate Yoyle City, real game screenshots for both cards, Liy’s revised vector icon and model credits. The main logo is unchanged.
- **Imported** the seeded layout from carykh’s Processing sketch with JDK 17. A shared plan drives the visitor map, collisions and the Three.js renderer. Window counts and colors come from individual building records. The map pack has 246 original images, including 240 sign halves. The build prerequisites and MIT notice are in the README.
- **Adjusted** van steering, chase camera, individual parking locations and place-specific multiplayer limits. Only third person uses inverted vertical input. The museum has two rooms based on the supplied references.
- **Verified** `npm run map:import`, `npm run build` and `npm test` with 25 passing tests. The Vite bundle size warning remains. In isolated Chrome, checked both city cards, the original shop, the new station, fair and clock tower, a full-speed drive out of downtown, both turns from the Yoyle spawn lane, all eight bridge openings, the street map, both museum floors, tower lift, stadium ball, place switching, mouse and simulated right-stick input. No public preview was started.
- **Learned** that the sketch constructs its window grid per face. Repeating a fixed storefront across arbitrary lots lost the authored proportions. Discrete sign and door indices need flat shader interpolation to prevent flicker.
- **Next** check the earlier request for anonymous Supervan attribution against the new owner-supplied credit before any external sharing. New Objexx City storefronts and rides are decorative.

## 2026-12-29 — Keep the developer note visible to guests

- **Changed** the private preview to insert its guest notice above the Dev Note so friends get the same story clue. The access gate and account restrictions are unchanged.
- **Verified** both notices, hidden account controls, 3D character loading and a multiplayer connection in an isolated Chromium session. Both builds and all 11 tests passed with the existing bundle size warning.

## 2026-12-29 — Give the developer note a quieter clue

- **Changed** the home announcement to a routine bug report about counting the green-roof house twice. Only the text changed. The actual player count and encounter are untouched.
- **Verified** the note fits in Chromium at five widths from 320 to 1150 pixels. The production build passed with the existing bundle size warning.

## 2026-12-29 — Make the developer's warning more ominous

- **Changed** the home note to warn players away from the green-roof house. The developer cannot find its occupant in the editor. The encounter itself is unchanged.
- **Verified** the full warning fits in Chromium at widths from 320 to 1150 pixels. The production build passed with the existing bundle size warning.

## 2026-12-29 — Show the beta version and build beside the logo

- **Changed** the header in `index.html` and `src/styles.css` to show the version from `package.json` and a build number from Vite. The number counts commits reachable from the current revision. Copies without Git history use the UTC build time.
- **Verified** the header in Chromium at 320, 390, 760, 780 and 1150 pixels wide, including navigation back home through the logo. Checked the timestamp fallback in a copy without Git history. Both builds and all 11 tests passed with the existing bundle size warning.

## 2026-12-29 — Point players to the green roof

- **Changed** the home announcement in `index.html` to a developer asking testers to check an empty house. The existing encounter gives players a reason to question the note.
- **Verified** the note fits at 390 and 1050 pixels wide in Chromium. Entering the house with the green roof revealed the character and triggered the speech bubble. The build and all 11 tests passed.

## 2026-12-29 — Reverse vertical camera controls

- **Changed** mouse drag and right-stick input in `src/main.js` so pulling down raises the outdoor camera and looks up indoors. Pushing up reverses the motion.
- **Verified** both directions in Chromium on foot, inside a house, and in the van. Mouse drags preserved yaw and zoom. A simulated controller reached both pitch limits in each mode. The build and all 11 tests passed with the existing bundle size warning.
- **Next** check the feel of the right stick on a physical controller.

## 2026-08-25 — Preserve page music during interaction

- **Changed:** Wrapped the page-music click and keydown listeners so DOM event objects are no longer passed as the playback reset flag.
- **Why:** Every click or keystroke was treated as a truthy `reset` request, sending the active page track back to the beginning.
- **Validation:** `npm run build` passed. A browser interaction check confirmed clicks and typing no longer assign a new playback position or trigger a Vite error overlay.
- **Next:** Keep explicit resets limited to intentional track or page-context changes.

## 2026-08-25 — Add an invite-only remote preview boundary

- **Changed:** Added a separate private-preview build and loopback server with a shared access-key form, expiring opaque HttpOnly sessions, exact Host/Origin checks, authenticated and rate-limited multiplayer, server-assigned guest identities, heartbeat/backpressure controls, security headers, and logout revocation. The preview disables the legacy account/social API and UI while retaining the anonymously approved character, image, audio, shop, and vehicle assets through an explicit allowlist. Stripped embedded ID3/PNG identity metadata before tracking the media. Added Caddy/systemd examples, UniFi + No-IP instructions, and eleven integration tests.
- **Why:** Port-forwarding Vite would expose plaintext-password data, unauthenticated messages/actions/WebSockets, and development-only tooling. The separate target creates a narrow trusted-testers boundary without claiming the prototype account system is production-safe.
- **Validation:** `npm test` passed all 11 private-preview security/build/privacy tests with all 34 approved assets present, and `npm run build` passed; both retain the existing large-bundle warning. Playwright verified the anonymous gate, original logo/thumbnails, Pen/Marker/Liy model loading, sword preview, private-mode UI, authenticated multiplayer, 3D game entry, clean asset responses, no page/console errors, and logout revocation. After metadata sanitization, every displayed image had a valid natural width and all seven MP3s reached `loadedmetadata` with valid durations. Media requests aborted by deliberate page/track changes only. External HTTPS/router checks remain before forwarding is enabled.
- **Learned:** A shared gate is sufficient for a small trusted preview only when the legacy API is absent, WebSockets share the gate, sessions can be revoked, the origin is exact, and the build starts from an explicit asset allowlist.
- **Next:** Configure the exact No-IP hostname, Caddy, service, and UniFi TCP 80/443 rules, then validate the login/game/logout flow from cellular.

## 2026-08-15 — Make Supervan steering follow its wheel geometry

- **Changed:** Replaced the van's arcade yaw formula with a rear-axle bicycle model based on its measured 5.695-unit wheelbase. Steering now tightens at parking speeds, softens smoothly at high speed, cannot rotate the van while stopped, reverses correctly, gives the inside and outside front wheels distinct Ackermann angles, and adds subtle outward body roll.
- **Why:** The old formula rotated the body directly from input and speed direction, so the visible tires and vehicle path disagreed and the van could turn far too sharply just above a stop.
- **Validation:** `npm run build` passed on 2026-08-15 with the existing large-bundle warning. In the browser, held right steering at rest changed the wheel angles without moving or rotating the van. A clean forward-left arc at speed `11.19` measured a `17.98`-unit radius with the inner wheel at `0.334` radians versus `0.284` outside; reverse-right produced the expected positive yaw rate with negative wheel angles. A simulated analog controller verified partial left-stick steering and right-trigger acceleration use the same model. Driver-seat distance remained `0`, and there were no page, overlay, or application console errors.
- **Learned:** Advancing the rear axle and deriving yaw from `speed / wheelbase * tan(steering angle)` keeps forward, reverse, tire animation, and body motion consistent without special direction multipliers.
- **Next:** Test the steering rate and maximum parking angle on a physical controller, then tune only if hands-on feedback calls for it.

## 2026-08-14 — Use anonymous Supervan credit

- **Changed:** Replaced the Supervan creator's account attribution with **Anonymous** at the creator's request and clarified that all Objexx application source code and project configuration are public.
- **Why:** Respect the creator's preferred credit while making the repository's public-code scope unambiguous.
- **Validation:** Confirmed the GitHub repository is public and compared local code-like files against Git tracking. Every source/configuration file is tracked; only generated `.verify/` debug records were excluded by that audit. Secrets, local account data, generated builds, and unapproved media remain intentionally private.
- **Learned:** Public source code does not require publishing credentials, user data, build output, or unrelated unapproved assets.
- **Next:** Choose a code and asset license if broader third-party reuse should be allowed.

## 2026-08-14 — Publish the creator-approved Supervan export

- **Changed:** Approved and added the Supervan OBJ/MTL export to the public repository after its creator explicitly granted permission to make it public. Updated the asset register, public-project wording, and ignore rules while leaving every unrelated media asset private.
- **Why:** The driving code was public, but fresh clones could not display the van because its unapproved local model files were excluded.
- **Validation:** Confirmed the OBJ and MTL checksums match the audited export, the 11 MB OBJ is below GitHub's per-file limit, the MTL does not reference either missing source texture, and `npm run build` includes the model successfully.
- **Learned:** This permission covers public inclusion and redistribution through Objexx; it does not establish a separate open-source or commercial-use license for the asset.
- **Next:** Optimize the approximately 155k-triangle model without changing its appearance or wheel hierarchy.

## 2026-08-14 — Animate van wheels and suspension

- **Changed:** The front wheels now turn with steering input, all four wheels spin from the van's actual resolved travel distance, and the body subtly rises and pitches back under acceleration before dipping forward under braking. The wheels stay on their unpitched road-contact frame while the cabin and visible driver move together.
- **Why:** The van moved like one rigid model, so steering, speed changes, and braking lacked the expected visual feedback.
- **Validation:** `npm run build` passed on 2026-08-14 with the existing large-bundle warning. A browser drive verified four wheel rigs containing all 12 wheel meshes, right steering produced a negative front-wheel angle, wheel spin changed with vehicle displacement, acceleration produced nose-up pitch/body rise, braking produced nose-down pitch/body dip, and the character remained exactly on the driver-seat anchor. No page errors or application console errors appeared; autoplay notices remain expected.
- **Learned:** The imported model's front faces local +Z, its wheel axles run along local X, and its wheel radius is about 0.579 units. Keeping collision/yaw on an upright root prevents suspension visuals from changing the van footprint.
- **Next:** Check the suspension strength and steering angle on a physical controller, then tune only if the motion feels too strong or too subtle.

## 2026-08-14 — Put van throttle and brake on controller triggers

- **Changed:** Right trigger now accelerates the van, left trigger brakes and reverses, and the left stick's horizontal axis only steers. Corrected the van-specific steering sign so right input turns right instead of being inverted, added a small trigger deadzone, and added vehicle-specific control hints to the game menu.
- **Why:** The left stick's vertical axis made throttle feel inverted and did not match normal driving controls.
- **Validation:** `npm run build` passed on 2026-08-14 with the existing large-bundle warning. A simulated standard Gamepad API controller verified RT `0.8` produced acceleration `0.787`, LT `0.7` produced braking `0.681`, and right/left stick input preserved positive/negative steering values. Browser check found no Vite overlay or application console error. Physical controller feel still needs a hardware check.
- **Learned:** Standard gamepads expose left/right triggers as analog buttons 6/7; applying their values directly avoids the vertical-stick sign inversion while preserving walking controls.
- **Next:** Test acceleration, braking/reverse, and steering feel on a physical controller and tune the deadzone or response only if hardware feedback calls for it.

## 2026-08-14 — Add a local drivable city van

- **Changed:** Added the supplied FreeSmart Supervan to Objexx City as an ignored local OBJ/MTL asset. Players can approach the driver door, press F (or controller X) to enter, remain visibly posed on a driver-seat anchor, drive with the normal movement axes, collide using the van's oriented footprint, and exit at the first clear point around the van. Also corrected the city spawn camera so it no longer starts inside the Gear Shop wall.
- **Why:** Give city players a vehicle they can enter and drive while preserving the selected Pen, Marker, or Liy model inside the cabin.
- **Validation:** `npm run build` passed on 2026-08-14 with the existing large-bundle warning. Browser checks loaded the parked van without a Vite overlay or page error; verified enter/seat alignment (`driverSeatDistance: 0`) for Pen, Marker, and Liy; moved and steered the van; and verified exit stops the van and places the player beside it. Browser console output contained autoplay notices and existing missing character-texture warnings only. A physical controller was not available for a hardware check.
- **Learned:** The archive has no license/attribution record and refers to missing external textures, so its exported 155k-triangle model must remain private and ignored. Vehicle multiplayer state is not part of this slice.
- **Next:** Replace or approve and optimize the van model before publication; then consider multiplayer vehicle synchronization as a separate task.

## 2026-08-05 — Public project foundation

- **Changed:** Added Git ignore rules, a public README, agent instructions, project status, architecture, workflow, testing, security, decision, and asset-register documentation.
- **Why:** Establish a safe, beginner-friendly development record before publishing the project.
- **Validation:** `npm run build` passed on 2026-08-05. Vite reported the existing large JavaScript-bundle warning only.
- **Learned:** Public source control must exclude local credentials/data and should not redistribute media without clear rights.
- **Next:** Run the baseline build, create the first public-safe commit, and confirm asset rights before adding media to GitHub.
