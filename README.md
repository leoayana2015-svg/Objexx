# Objexx

Objexx is an experimental browser-based 3D BFDI ROBLOX ARG game and old-web social prototype. It uses Vite, vanilla JavaScript, and Three.js. The visual direction is an original early-2000s web-game feel; it is not affiliated with Roblox or any other platform.

## Status

This is an early local-beta codebase. It has a playable 3D world, character selection, local multiplayer through the Vite development server, profile/social prototype pages, and a test shop/gear flow, AND FREESMART SUPERVAN!!!!!!.

All application source code and project configuration are public in this repository, along with development documentation and individually approved assets. Local account data, verification output, secrets, generated builds, and unapproved media remain excluded. See [the asset register](docs/ASSET_REGISTER.md) before adding media to the repository.

## Run locally

Install a current Node.js LTS release, npm and JDK 17 with desktop support. The first dev start or build needs internet access to fetch carykh’s pinned source archive and Processing 2.2.1. The importer checks both downloads and caches them under `.verify/processing/`. Java runs only on the development machine.

```bash
npm install
npm run dev
```

Open the URL Vite prints, normally `http://127.0.0.1:5173/`.

Choose **Games** for either city. To switch characters, choose **Menu → Go Home**, pick another character and rejoin the same map. Each map remembers your spot while the page stays open. If you left a vehicle, you return on foot near where you left it. Objexx City has 36 blocks around the original shops. At a van’s driver door, press **F** on the keyboard or **X** on a controller to get in. Press again to get out. In Yoyle City you can also drive the pink FreeSmart Vans parked beside streets. Friends in the same city share one Supervan. The pink vans are local to your game.

**Catch a train** in Objexx City. Follow the yellow Trains signs southwest from the Gear Shop to Central Station. On foot, use **F** / **X** at an open train door. Click a destination or use the arrow keys and **Enter** / D-pad and **A**. **Esc** / **B** cancels before departure. The train goes to Yoyle City or Objexx Test Place. Rejoin Objexx City from Games to return to the platform.

**Meet up** using the Playing Now totals on Home and Games. Each game connection counts once, including players inside buildings. On the local site, choose **Comments** next to any map. Guests can read discussions. Sign in to post, start a Forum thread or reply. Select an author’s name to open their page. The original conversation stays in General. Use **Delete** beside your own comment or reply and confirm. Other replies stay visible. In Objexx City, use **F** / **X** beside a bench to sit down or get up. Both the station clock and the tower read your device’s local time.

**Videos** lets you watch recordings by place. On the local development server, choose a WebM or MP4 file up to 100 MB, check the title and place, then choose **Preview** or **Post Video**. Use **Delete** to remove your uploads. If you posted as a guest, use the same browser while it still has its upload cookie. Local recordings stay on this computer.

Open a recording to read its comments. Sign in to leave a comment, **Reply** to any post or reply, or **Delete** your own messages. Deleting a message keeps the replies. Choose **Like** or **Dislike** to rate the video. Choose the same button again to remove your vote. Use **Refresh** above the comments to see new posts and totals while the video keeps playing.

The site currently displays new activity in 2016. Earlier posts keep their original years. Sorting uses the actual time of posting.

**Forum** lets you open any thread by its title or reply count. Choose **Reply** under the topic or an individual message. Use **Post Reply** or **Ctrl/Command + Enter** to send. Cancel or press **Esc** to put a reply aside. Forum and map drafts stay separate until you reload the page or switch accounts. Choose **Refresh** to check for new responses.

In the Forum, General or map comments, select **In reply to** to see the message someone answered. Use **Back to reply** to retrace your steps. Your draft stays open.

**Ride with friends** in either city. Walk up to the rear doors of a stopped Supervan and press **F** / **X**. Once you board, the driver sees the passenger count. The Supervan seats ten including the driver. Use **F** / **X** by the front passenger seat or a bench. Each double bench fills from the window towards the aisle. Move, jump or press the same button to stand. The view through the windows follows the trip.

Wait for a stop, then use **F** / **X** at **EXIT** to step out beside the van. If the doors are blocked, the driver can pull forward. If the driver disconnects, the van parks. In either van, walk up the aisle to the steering wheel and use **F** / **X** to drive if the seat is vacant.

**Leg-powered Recovery Center** — Step toward the Supervan’s right wall near the back doors. Press **F** / **X** to run a recovery for your character. Press again to cancel. You can repeat it while riding.

In either city, hold **W** / **RT** to accelerate, release to coast and use **S** / **LT** to brake. Keep holding the brake after stopping to reverse. Honk with **H** or press the **left stick**.

- In the Supervan, hold **W + Shift** or **RT + RB** on a straight road for up to three seconds of turbo. The view widens and wind streaks sweep past the edges of the screen as you accelerate. The system’s reduced motion setting disables both effects. Watch the charge meter under the radio. After an empty tank, release the boost button and let it refill to at least 25% before boosting again.
- The short pink van can tip forward under hard braking or onto its side in a sharp turn at high speed. Ease off the brake or straighten the wheels early to bring it back down. You can steer throughout a tumble. The Supervan leans in a boosted drift. A sustained handbrake turn at nearly full boost can put it on its side.
- If a van comes to rest on its roof or side, press **F** / **X** to get out. Walk over until you see the push prompt, then press **F** / **X** again. Pushing an upside-down pink van from either door rolls it away from you. A push from the back tips it end over end.
- Hold **Space** / **A** in a fast, sharp turn to drift. Release to regain traction. At low speed the same control stops the van.
- Change songs with **[** and **]**, **D-pad left/right** or the radio arrows. Stepping out resumes the city song. Getting back in resumes the selected radio song. Each track keeps its position while the page stays open.
- Opening a menu, map or chat releases the controls while the world keeps moving. A moving van coasts. Stop before looking away.
- Big trees stay rooted. A fast hit can knock a smaller tree loose. Kick it or drive into it again. Heavier trees take more force to move. A hard hit can also knock down a Yoyle traffic signal or streetlight. Watch for sparks as it goes dark.

Outdoors in Yoyle City, open the street map with **V** or controller **View/Back**. Both maps face the way the camera looks. Click the compass to lock north up. Select a destination for a route that updates if you miss a turn.

- To travel instantly, choose a stop or custom pin, then click **Teleport** or press **T** while the map is open. On a controller, highlight a stop and press **RT**. For a saved route or a custom **R3** pin, reopen the map with **View/Back** and press **RT**. You arrive on foot, leaving any van and its passengers where they were. Water pins start a swim. A successful teleport clears your route.
- Select the van button or press **L3** for the nearest pink van by walking route. After driving a pink van, this shortcut finds the Supervan. Zoom in and click a van or press **R3** over its icon to target the driver's door.
- On a controller, browse with the **D-pad** and press **A** for directions. Pan with the left stick and press **R3** to pin a custom waypoint at the center. Zoom with **LB/RB** and recenter with **Y**. **X** clears the route and **B** closes the map.
- With a mouse, drag to pan, scroll to zoom and click a stop or any open spot to set a waypoint. **Shift-click** to pin a spot underneath an icon. A river route continues from the bank to your pin in the water. Press **V** or **Esc** to close the map. The minimap starts at the bottom left and shows the remaining route in miles, counting each block as 50 meters. Drag it to move it, click it to reopen the map or click **×** to cancel directions.

Meet friends at **Berry Square** in the center, **Chime Plaza** or **Orbit Court** on the middle ring, or **Kite Plaza** or **Lantern Garden** on the outer ring. All five are on the map and have parking. Use **F** / **X** at a bench to sit or stand. Moving or jumping also gets you up.

Walk into the **French Bakery** under the striped awning. Use **F** / **X** to ride the glass elevator up or down Yoyle Needy or enter the **Science Museum**. Walk up the stairs to the gallery. Jump over the velvet ropes with **Space** / **A**. To leave, open the museum doors with **F** / **X** and walk out.

Select **Evil Here Hotel** on the Yoyle City map and follow the route to its double doors. Enter with **F** / **X**, then turn right past reception for rooms **001–004**. Walk through the broken wall into 001. The remaining doors open as you approach.

Walk or jump into the **Yoyle River** or a pool, or use **F** / **X** at a ladder. Swim with **WASD** or the left stick. Hold **Shift** / **RT** for speed and **C** / **LT** to dive. Release dive to float, or hold **Space** / **A** to rise. Swim into a wall at the surface or use **F** / **X** near the edge to climb out. Swim toward the ladder or press **F** / **X** within reach to climb the rungs, even from underwater.

Look up **Yoyle Fountain** on the map. Jump into the oil or press **F** / **X** at the rim. Swim around the stone column and dive with **C** / **LT**. Surface and press **F** / **X** near the edge, or keep swimming outward to climb out.

Dive below the pool lane ropes to change lanes. You can dive beneath all eight river bridges. Release Dive to drift out with the current. Hold **Space** / **A** to swim clear of the deck and surface. Steer toward either opening or let the game pick the closer one.

The pink FreeSmart Van floats in pools and the river. Both vans keep water and lane ropes outside their cabins. Steer toward a bank and accelerate to drive out. Use **F** / **X** to swim, then approach the floating van at the surface to reboard. The Supervan sinks and releases its occupants into the water. After nine seconds it returns to a clear street or bank when possible.

Yoyleberry bushes block you on foot. A graze bends the outside branches. Driving across a bush flattens just the parts caught under the van.

Use **Music** and **Effects** in the game menu to control audio separately. Yoyle City loops the optional local track `public/local-audio/mj.mp3` when present and otherwise uses the neighborhood music. The **Effects** switch appears with the local driving and swimming sounds installed.

Drag down or pull the right stick down to raise the orbit camera almost overhead. Scroll to change distance. Inside buildings and on the tower deck, move up to look up.

To regenerate the Yoyle layout and textures from [Cary Huang’s original Processing sketch](https://github.com/carykh/yoyleCityWords/tree/b1e9a8f714c23cb143880a430543bf627146731e), run `npm run map:import`. Vite generates missing files automatically. See the [map implementation notes](docs/DECISIONS.md) and [MIT license](licenses/yoyleCityWords-LICENSE.txt).

Build the project locally.

```bash
npm run build
```

For an invite-only remote test, do not expose Vite. Use the isolated private-preview target documented in [Invite-only Private Preview](docs/PRIVATE_PREVIEW.md):

```bash
npm test
npm run build:private
npm run start:private
```

The private preview includes only approved media. Keep ordinary builds containing local audio or video on this computer. Any new media must stay excluded until its source and redistribution permission are recorded in `docs/ASSET_REGISTER.md`.

## Important safety note

The development server includes prototype account endpoints intended only for local testing. Its local data store is deliberately ignored because it may contain plaintext test passwords and user-generated content. Never expose Vite or use real passwords. The separate private-preview server disables those endpoints and social pages; it is still a trusted-testers preview, not production authentication. See [Security](docs/SECURITY.md).

## Working on the project

- Start with [Project status](docs/PROJECT_STATUS.md).
- Follow the team workflow in [Development workflow](docs/DEVELOPMENT_WORKFLOW.md).
- Read [AGENTS.md](AGENTS.md) before using an AI coding agent.
- Record each meaningful change in [Work log](docs/WORKLOG.md) and update the relevant status/decision document.

No open-source license has been selected yet. Public visibility does not grant reuse permission; choose a license only after deciding how you want others to use the code and assets.
