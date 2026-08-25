# Architecture

Objexx is a Vite application with a single-page browser client and a small development-only server layer.

```text
index.html + src/styles.css
          |
          v
      src/main.js
      /          \
Three.js world   Browser UI/storage
      |                 |
      +------> /api/objexx (development only)
                         |
                         v
              local ignored prototype data
```

## Client

`src/main.js` contains the UI controller and the 3D game. It creates the Three.js scene, models characters/world interactions, handles input, runs local multiplayer behavior, and renders the site pages. The city vehicle is also client-owned: it loads an ignored local OBJ/MTL model, manages enter/exit prompts, copies a driver-seat world transform to the normal player root, and applies local driving/collision movement. It also falls back to browser storage when the development API is unavailable.

## Development server

`vite.config.js` configures Vite and adds a small local API plus WebSocket behavior for development. It is useful for iterating on the prototype but is not a production backend. Restart the Vite server after changing this file.

The separate `private-preview` mode builds without Vite middleware or the `public/` directory. `scripts/build-private-preview.mjs` copies only its explicit approved-asset allowlist into `private-dist/`. `server/private-preview.mjs` serves that directory from loopback, gates HTTP and WebSockets with expiring in-memory sessions, and keeps multiplayer state in memory. A TLS reverse proxy is required for remote use.

## Data boundary

Local prototype account data lives outside version control. Never inspect or expose it casually, and never use it as a model for production authentication. A future production design needs hashed passwords or an identity provider, access controls, and a real database.

## Media boundary

Media is served from `public/assets/` during local development. The public repository excludes that bundle until each file has a documented right to redistribute. Code may reference a documented private local path, as the city van does, but it must handle the asset being unavailable and must not move the media across the Git boundary. Keep code and asset provenance separate so the codebase can remain safe to share.
