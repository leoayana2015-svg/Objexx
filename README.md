# Objexx

Objexx is an experimental browser-based 3D BFDI ROBLOX ARG game and old-web social prototype. It uses Vite, vanilla JavaScript, and Three.js. The visual direction is an original early-2000s web-game feel; it is not affiliated with Roblox or any other platform.

## Status

This is an early local-beta codebase. It has a playable 3D world, character selection, local multiplayer through the Vite development server, profile/social prototype pages, and a test shop/gear flow, AND FREESMART SUPERVAN!!!!!!.

All application source code and project configuration are public in this repository, along with development documentation and individually approved assets. Local account data, verification output, secrets, generated builds, and unapproved media remain excluded. See [the asset register](docs/ASSET_REGISTER.md) before adding media to the repository.

## Run locally

Prerequisites: a current Node.js LTS release and npm.

```bash
npm install
npm run dev
```

Open the URL Vite prints, normally `http://127.0.0.1:5173/`.

Build the project with:

```bash
npm run build
```

The project can build without excluded media, but some parts of the visual/gameplay experience still need appropriately licensed replacements in `public/assets/`.

## Important safety note

The development server includes prototype account endpoints intended only for local testing. Its local data store is deliberately ignored because it may contain plaintext test passwords and user-generated content. Do not deploy this server or use real passwords until authentication and storage have been redesigned. See [Security](docs/SECURITY.md).

## Working on the project

- Start with [Project status](docs/PROJECT_STATUS.md).
- Follow the team workflow in [Development workflow](docs/DEVELOPMENT_WORKFLOW.md).
- Read [AGENTS.md](AGENTS.md) before using an AI coding agent.
- Record each meaningful change in [Work log](docs/WORKLOG.md) and update the relevant status/decision document.

No open-source license has been selected yet. Public visibility does not grant reuse permission; choose a license only after deciding how you want others to use the code and assets.
