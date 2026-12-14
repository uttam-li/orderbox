---
name: electron-development
description: Secure Electron architecture, Main-process backend patterns, lifecycle, IPC, and native desktop capabilities.
---

# Electron Development

## Process responsibilities
- Main is the backend runtime: lifecycle, IPC handlers, service orchestration, database access, and privileged OS operations.
- Preload is a minimal capability bridge implemented with `contextBridge`.
- Renderer is unprivileged UI and communicates only through the exposed bridge.
- Do not create a separate HTTP backend unless explicitly required.

## Security baseline
- Keep `contextIsolation: true` and `nodeIntegration: false`.
- Keep sandboxing enabled where compatible.
- Apply a restrictive Content Security Policy.
- Expose named, least-privilege methods; never expose raw `ipcRenderer`, generic channel methods, or Node.js objects.
- Validate all IPC inputs in Main and verify sender/frame for sensitive operations.
- Restrict navigation, external URLs, file access, custom protocols, and window creation.
- Do not trust Renderer validation.

## IPC practices
- Prefer `ipcMain.handle` and `ipcRenderer.invoke` for request-response calls.
- Centralize channel names and contract types.
- Keep handlers thin and delegate to services.
- Return plain serializable DTOs and safe errors.
- Define unsubscribe behavior for event subscriptions.
- Avoid duplicate handler registration.

## Lifecycle and performance
- Initialize services and database deliberately before accepting relevant requests.
- Clean up windows, listeners, workers, and database connections.
- Do not perform expensive synchronous work on the Main event loop.
- Use workers/utility processes for justified CPU-intensive tasks.
- Test packaged behavior, not only development mode.

## Implementation checklist
1. Inspect the Electron version and current project configuration.
2. Preserve secure defaults.
3. Identify which process owns each responsibility.
4. Define a narrow IPC contract.
5. Validate at the Main boundary.
6. Add tests and run typecheck/lint/build.
