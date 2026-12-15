# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers building Electron desktop applications. The primary user is a developer starting a new desktop app who needs a maintainable foundation instead of assembling Main/Preload/Renderer wiring by hand. No end-user audience exists yet.

## Product Purpose

A desktop application scaffold for Electron: a Main-process backend, a React renderer, SQLite persistence and a typed IPC boundary, arranged so real features can be added and deleted cleanly. Success means a working, secure, typechecked foundation that a real feature can be built on quickly. The bundled notes feature is a disposable example, not the product.

## Positioning

Open - no product claim has been defined yet.

## Operating Context

- Development on Windows with npm, Node 22+, and Electron.
- Agents and skills live in `.agents/` and `.opencode/`; issues are tracked as local markdown in `.scratch/`.
- No production users, deployment, or support process exists yet.

## Capabilities and Constraints

- Architecture: Electron Main is the desktop backend and the only SQLite owner; Preload exposes a narrow typed API; the Renderer is unprivileged React.
- Persistence: better-sqlite3 (N-API prebuild) with plain SQL and `PRAGMA user_version` migrations.
- Constraint: no C++ toolchain on the development machine, so native source builds are unavailable; the N-API prebuilt binary is required.
- Constraint: npm 12 blocks install scripts; only Electron's binary download is approved.
- Terminology: Main (desktop backend), Preload (bridge), Renderer (React UI), feature module (one folder per feature in Main and Renderer).
- Undecided: the real product domain, its first feature, branding, and any release or signing process.

## Evidence on Hand

- Working scaffold and notes demo in `src/`.
- Agreed spec: `.scratch/initial-scaffold/spec.md`.
- README describing structure, scripts and conventions.
- No real content, customer data, testimonials, or brand assets exist; do not fabricate any.

## Product Principles

1. Main is the only backend; the renderer stays unprivileged.
2. Every boundary is typed end to end, never stringly connected.
3. A feature is one deletable folder, not a layer smeared across the tree.
4. Prefer what Electron already provides over adding a native toolchain.
5. Demo features are disposable templates for the real thing.
