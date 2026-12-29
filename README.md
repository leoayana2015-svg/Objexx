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

Choose **Games** for either city. Objexx City has 36 blocks around the original shops. Use **F** / **X** to enter or exit the Supervan, open doors and use the tower lift or museum stairs.

Outdoors in Yoyle City, open the street map with **V** or controller **View/Back**. Select a destination and close the map for a corner minimap with your next turn. It updates the route if you miss a turn.

- On a controller, browse with the **D-pad** and press **A** to start directions. **B** closes the map and **X** clears the route. Pan with the left stick, zoom with **LB/RB** and recenter with **Y**. **Menu/Start** still pauses the game.
- With a mouse, drag to pan, scroll to zoom and click a stop to select it. Press **V** or **Esc** to close the map. Click the minimap to reopen it or its **×** to cancel directions.

Yoyle City loops the optional local track `public/local-audio/mj.mp3` at the usual world volume. The **Music** switch controls playback. The track stays on this computer. Other copies without the file use the neighborhood music.

In either city, hold **W** / **RT** to accelerate in the Supervan, release to coast and use **S** / **LT** to brake. Keep holding the brake after stopping to reverse. Slow down before sharp turns.

Select **Evil Here Hotel** on the Yoyle City map and follow the route to its double doors. Enter with **F** / **X**, then turn right past reception for rooms **001–004**. Walk through the broken wall into 001. The remaining doors open as you approach.

Walk or jump into a pool, or use **F** / **X** at a ladder. Swim with **WASD** or the left stick. Hold **Shift** / **RT** for speed and **C** / **LT** to dive. Release dive to float, or hold **Space** / **A** to rise. Swim into a wall at the surface or use **F** / **X** near the edge to climb out.

The Yoyleberry bushes block both players and vehicles. Drive the Supervan into a Yoyle pool and it sinks. You automatically start swimming beside it. The van returns to its parking spot nine seconds after impact.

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

All currently registered media is included. Any new media must stay excluded until its source and redistribution permission are recorded in `docs/ASSET_REGISTER.md`.

## Important safety note

The development server includes prototype account endpoints intended only for local testing. Its local data store is deliberately ignored because it may contain plaintext test passwords and user-generated content. Never expose Vite or use real passwords. The separate private-preview server disables those endpoints and social pages; it is still a trusted-testers preview, not production authentication. See [Security](docs/SECURITY.md).

## Working on the project

- Start with [Project status](docs/PROJECT_STATUS.md).
- Follow the team workflow in [Development workflow](docs/DEVELOPMENT_WORKFLOW.md).
- Read [AGENTS.md](AGENTS.md) before using an AI coding agent.
- Record each meaningful change in [Work log](docs/WORKLOG.md) and update the relevant status/decision document.

No open-source license has been selected yet. Public visibility does not grant reuse permission; choose a license only after deciding how you want others to use the code and assets.
