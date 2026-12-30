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

| Script                    | What it does                                                  |
| ------------------------- | ------------------------------------------------------------- |
| `npm run dev`             | Run the app in development                                    |
| `npm run build`           | Typecheck and bundle Main, Preload and Renderer               |
| `npm run preview`         | Run the bundled app                                           |
| `npm run typecheck`       | Typecheck the Node and web targets separately                 |
| `npm run lint`            | ESLint                                                        |
| `npm run format`          | Prettier (use `format:check` in CI)                           |
| `npm test`                | Vitest once (`test:watch` for watch mode)                     |
| `npm run storybook`       | Storybook dev server on http://localhost:6006 (MCP at `/mcp`) |
| `npm run build-storybook` | Static Storybook build in `storybook-static/`                 |
| `npm run package`         | Build and produce the Windows NSIS installer in `release/`    |

## Structure

```
src/
├── shared/            Contract shared by all three targets (IPC channels, entity types)
├── main/              Desktop backend (Electron Main)
│   ├── db/            Database paths, connection, migrations, backup, startup lifecycle
│   ├── modules/       One deep module per business feature (repository + business logic)
│   └── ipc/           IPC handler registration, one file per feature
├── preload/           contextBridge API - the only bridge to the renderer
└── renderer/          React UI
    └── src/
        ├── features/  One folder per feature (page + hooks)
        ├── components/ui/  shadcn/ui primitives
        ├── components/layout/  App chrome (header, sidebar, shell, brand)
        ├── hooks/     Reusable renderer hooks
        └── lib/       Small shared helpers (query client, cn)
```

No business feature is wired yet. The database layer (below) is complete, and the first real
feature copies the same folder shape end to end: migration -> Main repository -> IPC handler ->
preload method -> React page/hooks.

## Design decisions

- **SQLite lives only in Main**, behind one connection created by
  `src/main/db/lifecycle.ts#initializeDatabase`. The renderer and preload never see it; only typed
  IPC DTOs cross the boundary.
- **Database location.** `<userData>/data/app.db`, with backups under `data/backups/`. Packaged
  builds use Electron's default `userData`; development builds use a sibling `<name>-dev` folder
  so experiments can never touch a real packaged database. Set `APP_USER_DATA_DIR` to override
  both (support and clean-install smoke tests).
- **PRAGMAs, set and verified on every open** (`src/main/db/database.ts` — SQLite silently ignores
  unknown PRAGMAs, so each one is read back and asserted): `journal_mode=WAL`,
  `synchronous=FULL` (durable committed data), `foreign_keys=ON`, `busy_timeout=5000`,
  `trusted_schema=OFF`, `wal_autocheckpoint=1000`. Deliberately left at this build's defaults:
  `page_size`, `auto_vacuum`, `mmap_size`, `cache_size`, `temp_store`, `secure_delete` — change
  them only with a measured reason, never by habit.
- **Zero-touch first run.** On startup Main creates the directories, takes the single-instance
  lock (a second launch focuses the first window), probes the file, backsupgrades it if needed,
  migrates it, and only then opens the window. On quitting it checkpoints the WAL into the main
  file and closes the connection.
- **Plain SQL migrations.** Numbered files (`001-…`, `002-…`) inlined at build time, applied in
  contiguous order inside IMMEDIATE transactions that also stamp `PRAGMA user_version`. Never edit
  a shipped migration — add the next number. A database newer than the app is refused untouched.
  `001-create-business-schema.sql` is the baseline imported from the root `db-schema.sql` dump
  (that file is reference-only and excluded from the package).
- **Backup & recovery.** Before migrating a healthy older database, Main takes a verified
  snapshot via the Online Backup API (`data/backups/pre-migration/`, newest 5 kept) and aborts the
  migration if the backup fails. If startup finds the database corrupt, the file and its
  WAL sidecars are quarantined intact under `data/backups/corrupt-<timestamp>/`, the newest
  verified backup is restored if one exists, otherwise a fresh database is started. Nothing is
  ever silently deleted.
- **`better-sqlite3`, prebuilt via N-API.** Version 13 is N-API based and ships prebuilt binaries
  inside the npm package, so one binary serves both plain Node (Vitest) and Electron - no
  `electron-builder install-app-deps` and no C++ toolchain.
- **Typed IPC.** Channel names and payload types live in `src/shared/ipc.ts`; preload exposes only
  `window.api`, never `ipcRenderer`. IPC payloads are validated in Main before use. No feature
  channels exist yet — the first business feature adds them.
- **Secure window defaults.** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`,
  an origin-scoped CSP in production (a looser one in development so Vite HMR works).
- **Hash routing.** Packaged apps load from `file://`, where history-API routing breaks on reload.
- **Schema conventions inherited from the baseline dump:** timestamps are SQLite
  `datetime('now')` UTC text; business dates are `YYYY-MM-DD` text validated in Main; paise amounts
  are integer text (`*_paise`) — never do float money math on them (`credits.amount` REAL is legacy
  from the source app); `updated_at` is bumped by the owning repository on every update; all SQL
  is parameterized; multi-statement writes run in one `db.transaction(...).immediate()`, and list
  queries are bounded (`LIMIT`/`OFFSET` plus a total count).
- **npm install scripts.** npm 12 blocks install scripts by default; `package.json`'s
  `allowScripts` field approves the ones Electron needs to download its binary. better-sqlite3's
  install script is deliberately left blocked: it would run `node-gyp`, while its shipped prebuild
  is all we need.

## Storybook

Stories are colocated with the components they document (`*.stories.tsx` under
`src/renderer/src/`), and the config lives in `.storybook/`.

```bash
npm run storybook        # dev server at http://localhost:6006
npm run build-storybook  # static build in storybook-static/
```

The Storybook MCP server (`@storybook/addon-mcp`) is available at
`http://localhost:6006/mcp` while the dev server runs, and is registered for
OpenCode in `opencode.json`.

## Git hooks

Husky installs on `npm install` through the `prepare` script. Every commit runs
`lint-staged` (ESLint + Prettier on staged files), `npm run typecheck` and `npm test`.

Bypass only when necessary: `git commit --no-verify` (or `HUSKY=0`).

## Renaming the app

Update `name` in `package.json`, `productName`/`appId` in `electron-builder.yml`, the window title in
`src/main/window.ts` and the `<title>` in `src/renderer/index.html`.

Freeze the app name before the first public release: Electron derives the `userData` directory
from it, so renaming afterwards makes existing installs open a brand-new empty database folder and
their data would appear lost. The NSIS setting `deleteAppDataOnUninstall: false` keeps the
database across uninstall/reinstall.
