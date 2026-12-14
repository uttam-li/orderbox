Status: ready-for-agent

# Spec: Initial Electron Desktop App Scaffold

## Problem Statement

There is no application yet - just an empty project directory. As a developer, I need a trustworthy foundation for a desktop app: an Electron Main process acting as the desktop backend, a React + Vite renderer, SQLite persistence, TypeScript everywhere, and a folder structure a senior engineer would not be embarrassed by. Without it, every later feature would start from ad-hoc wiring, untyped IPC, and an unproven build.

## Solution

Scaffold a working, minimal Electron desktop application: one secure window, a typed IPC boundary between Main and the React renderer, SQLite in Main with a real migration path, one small end-to-end demo feature (`notes`) that exercises every layer, a Vitest setup with at least one real test, lint/format/typecheck gates, packaging for Windows, and a README explaining the whole thing. The demo feature is deliberately disposable so the real product can replace it without untangling the skeleton.

## User Stories

1. As a developer, I want a single `npm run dev` command that starts Main, Preload, and the React renderer with hot reload, so that I can iterate without juggling processes.
2. As a developer, I want TypeScript everywhere with strict settings, so that mistakes fail at compile time rather than at runtime.
3. As a developer, I want shared IPC types that Main, Preload, and Renderer all import, so that a channel rename cannot silently break one side.
4. As a developer, I want the renderer to have no Node.js access at all, so that a UI bug can never become a filesystem or process bug.
5. As a developer, I want `contextIsolation`, `sandbox`, and `nodeIntegration: false` set correctly from day one, so that security is a default rather than a retrofit.
6. As a developer, I want a Content Security Policy in the renderer, so that injected scripts are constrained even before any hardening work.
7. As a developer, I want SQLite opened only in the Main process, so that the database has exactly one owner and no lock contention from the UI.
8. As a developer, I want the database stored in the OS user-data directory, so that installed and development runs do not corrupt each other or the project folder.
9. As a developer, I want a migration runner keyed to `PRAGMA user_version`, so that schema changes are ordered, transactional, and repeatable.
10. As a developer, I want each feature to own a folder (repository, UI hooks, page), so that deleting a feature is deleting a directory.
11. As a developer, I want repositories to hide SQL behind a small typed interface, so that features never touch raw statements.
12. As a developer, I want one demo feature that goes table → migration → repository → IPC handler → preload method → React page, so that the wiring is proven end-to-end rather than assumed.
13. As an end user, I want to open the app and land on the notes page, so that the demo is immediately visible.
14. As an end user, I want to see the list of existing notes, so that persisted data is obviously real.
15. As an end user, I want to type a title and body and create a note, so that writes flow through the full stack.
16. As an end user, I want a newly created note to appear in the list without a manual refresh, so that the UI stays in sync.
17. As an end user, I want my notes to still be there after restarting the app, so that SQLite persistence is actually demonstrated.
18. As a developer, I want React Router wired with a hash-based history, so that routing survives the `file://` protocol in packaged builds.
19. As a developer, I want TanStack Query for fetching and mutating, so that cache invalidation is a solved pattern from the start.
20. As a developer, I want Tailwind and shadcn/ui primitives available, so that UI work starts from a consistent design system.
21. As a developer, I want a single `npm test` that runs Vitest against a real in-memory SQLite database, so that repository behavior is tested for real, not mocked.
22. As a developer, I want lint, format, and typecheck commands, so that style and correctness are enforceable in any editor or CI.
23. As a developer, I want a packaging command that produces a Windows installer, so that "it runs on my machine" is not the deliverable.
24. As a developer, I want SQLite to come from the Node runtime Electron already bundles, so that `dev`, `test`, and `package` never need a C++ toolchain or ABI rebuilds.
25. As a developer, I want the project under git with a sensible `.gitignore`, so that build output, databases, and dependencies never get committed.
26. As a developer, I want a README describing structure, scripts, and conventions, so that the next person (or agent) can orient in minutes.
27. As a developer, I want the app name and identifiers centralized, so that renaming the product is a small, mechanical change.
28. As a developer, I want no speculative files or libraries, so that every file present has a reason to exist.

## Implementation Decisions

- **Stack**: Electron (latest stable) + electron-vite; React 19; Vite; TypeScript strict with `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`; npm as the package manager (the only one installed on this machine).
- **Process layout**: three explicit targets - Main (desktop backend), Preload (the only bridge), Renderer (React). Shared code lives in a `shared` area imported by all three.
- **Structure**: feature-first. Main has `db`, `modules/<feature>`, and `ipc` areas; the renderer has `features/<feature>`, `components/ui`, and `lib`. One feature = one folder on both sides.
- **Window**: a single BrowserWindow, 1200×800, standard OS frame, shown on `ready-to-show`; DevTools opened only in development. `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, preload wired explicitly. A CSP meta tag is set in the renderer HTML.
- **IPC contract**: channel names and payload types are declared once in shared code. Two channels for the demo: `notes:list` (no input → `Note[]`) and `notes:create` (input `{ title, body? }` → `Note`). Preload exposes a narrow `window.api.notes` object implementing that contract; `ipcRenderer` itself is never exposed. Handlers are thin: validate input, call the repository, return.
- **Note entity**: `{ id: number; title: string; body: string; createdAt: string }`. The `notes` table has `id INTEGER PRIMARY KEY AUTOINCREMENT`, `title TEXT NOT NULL`, `body TEXT NOT NULL DEFAULT ''`, `created_at TEXT NOT NULL` defaulted to the SQLite timestamp. No update/delete in this scaffold.
- **Persistence**: SQLite via Node's built-in `node:sqlite` (`DatabaseSync`), opened once in Main at `app.getPath('userData')/app.db`, WAL mode, foreign keys enabled. It is experimental in Node but isolated behind the repository, and it avoids native module compilation entirely. Migrations are numbered `.sql` files applied in filename order inside a transaction, each bumping `PRAGMA user_version`. One initial migration creates `notes`.
- **Repository**: `NotesRepository` with `list()` and `create(input)`; it is the only code that knows SQL. Constructed with the database connection so tests can inject an in-memory one.
- **Renderer**: hash router (`/` redirects to `/notes`), TanStack Query provider, notes page using shadcn `Button`, `Input`, and `Card`. Query hooks own fetching/mutating and invalidate the list on create.
- **Styling**: Tailwind v4 via the Vite plugin; shadcn/ui configured through `components.json` with path aliases into the renderer; theme variables live in the global stylesheet.
- **Tooling**: ESLint flat config with typescript-eslint, Prettier, Vitest (node environment, Main-side tests only for now).
- **No native modules**: SQLite ships inside Node/Electron, so there is nothing to compile or rebuild per runtime. If a native dependency is ever added, its ABI handling becomes a new decision.
- **Packaging**: electron-builder with `appId`, `productName`, Windows NSIS target, output to a release folder, native module unpacked from the asar archive. No icon yet (default Electron icon).
- **Version control**: `git init`, a `.gitignore` covering dependencies, build output, release output, and databases, and one initial commit.
- **Identity**: package name `electron-desktop-app`, product name "Electron Desktop App", window title matching; all easy to rename later.

## Testing Decisions

- **What makes a good test**: it drives the public behavior of a module and asserts on observable outcomes, never on SQL strings, private helpers, or call counts of internal functions. A test that would still pass after rewriting the implementation is the goal.
- **The seam**: exactly one test seam for now - the `NotesRepository` interface, exercised against a real in-memory SQLite database with the actual migrations applied. This covers the migration runner and all SQL behavior without mocking SQLite.
- **Modules tested**: `NotesRepository` (`list` on an empty and non-empty database, `create` persists and returns the stored note with its generated id and timestamp, ordering of `list`).
- **Not tested yet**: the IPC handlers (kept thin enough to be uninteresting), the preload bridge, and the React UI. Renderer tests would need jsdom and Testing Library, which are deliberately out of scope until there is real UI logic.
- **Prior art**: none - this is greenfield; these tests establish the pattern for later features.

## Out of Scope

- Any real product domain, feature, or branding beyond the disposable `notes` demo.
- Authentication, multi-window support, menus, tray, auto-update, deep links, and code signing.
- macOS and Linux packaging targets (config can gain them later).
- An application icon or installer branding assets.
- CI pipelines, end-to-end tests (Playwright), and renderer component tests.
- `GLOSSARY.md` and ADRs - no domain terms or irreversible decisions have crystallized yet.
- Update/delete note operations, pagination, or any notes UX beyond list + create.

## Further Notes

- The hash router is not a stylistic preference: packaged apps load from `file://`, where history-API routing breaks on reload.
- `node:sqlite` is experimental in Node and prints a warning at startup; it is confined to the repository, so swapping to a native driver later touches one module.
- The notes feature should read as a template: a future feature is a copy of its folder shape with the domain swapped.
- `.scratch/` holds the issue tracker (this spec and future tickets); it is intentionally tracked by git.
