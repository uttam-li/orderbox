# Electron Desktop App

A scaffold for a desktop application built with Electron, React, Vite, TypeScript and SQLite.
The Electron **Main** process is the desktop backend; the React **Renderer** is an
unprivileged UI that talks to it only through a typed **Preload** bridge.

## Requirements

- Node.js 22+ (Node 24 inside Electron)
- npm

## Getting started

```bash
npm install
npm run dev
```

`npm run dev` starts the renderer with hot reload and restarts Main on change.

## Scripts

| Script              | What it does                                               |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | Run the app in development                                 |
| `npm run build`     | Typecheck and bundle Main, Preload and Renderer            |
| `npm run preview`   | Run the bundled app                                        |
| `npm run typecheck` | Typecheck the Node and web targets separately              |
| `npm run lint`      | ESLint                                                     |
| `npm run format`    | Prettier (use `format:check` in CI)                        |
| `npm test`          | Vitest once (`test:watch` for watch mode)                  |
| `npm run package`   | Build and produce the Windows NSIS installer in `release/` |

## Structure

```
src/
├── shared/            Contract shared by all three targets (IPC channels, entity types)
├── main/              Desktop backend (Electron Main)
│   ├── db/            Database connection, migration runner, SQL migrations
│   ├── modules/       One deep module per feature (repository + business logic)
│   └── ipc/           IPC handler registration, one file per feature
├── preload/           contextBridge API - the only bridge to the renderer
└── renderer/          React UI
    └── src/
        ├── features/  One folder per feature (page + hooks)
        ├── components/ui/  shadcn/ui primitives
        └── lib/       Small shared helpers (query client, cn)
```

The `notes` feature is a disposable template: table + migration -> repository -> IPC handler ->
preload method -> React page. Copy its folder shape for a real feature.

## Design decisions

- **SQLite lives only in Main.** It is opened at `app.getPath('userData')/app.db` with WAL mode and
  foreign keys enabled. The renderer never sees it.
- **`node:sqlite` instead of a native driver.** Electron bundles Node, which ships SQLite, so there
  is no native module to compile or rebuild for an ABI. The API is marked experimental by Node but
  is isolated behind `NotesRepository`. Swapping drivers later touches one file.
- **Typed IPC.** Channel names and payload types live in `src/shared/ipc.ts`; preload exposes only
  `window.api`, never `ipcRenderer`. IPC payloads are validated in Main before use.
- **Secure window defaults.** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
  an origin-scoped CSP in production (a looser one in development so Vite HMR works).
- **Hash routing.** Packaged apps load from `file://`, where history-API routing breaks on reload.
- **Plain SQL migrations.** Numbered files applied in order, tracked by `PRAGMA user_version`, each
  in a transaction.
- **npm install scripts.** npm 12 blocks install scripts by default; `package.json`'s
  `allowScripts` field approves the ones Electron needs to download its binary.

## Renaming the app

Update `name` in `package.json`, `productName`/`appId` in `electron-builder.yml`, the window title in
`src/main/window.ts` and the `<title>` in `src/renderer/index.html`.
