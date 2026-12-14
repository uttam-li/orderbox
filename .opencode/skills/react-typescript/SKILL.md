---
name: react-typescript
description: Strict, accessible React and TypeScript practices for an unprivileged Electron Renderer.
---

# React and TypeScript

## Renderer rules
- Treat Renderer as a UI-only, unprivileged process.
- Access backend capabilities only through the explicit `window.api` Preload interface.
- Never import Electron, Node.js, SQLite, filesystem, or Main-process modules into Renderer code.
- Do not access `ipcRenderer` directly or expose arbitrary IPC channels to components.
- Keep business logic and persistence in Main-process services and repositories.

## TypeScript
- Enable and respect strict compiler settings.
- Avoid `any`; use `unknown` at untrusted boundaries and narrow it.
- Keep `window.api` declarations synchronized with Preload contracts.
- Share safe DTO and contract types without importing privileged implementation modules.
- Prefer discriminated unions for result and state models.

## React
- Use focused components and hooks.
- Avoid effects for values that can be derived during render.
- Keep side effects and subscriptions explicit; always clean up listeners.
- Avoid duplicated state and unstable keys.
- Model loading, success, empty, and error states.
- Use semantic HTML, keyboard support, visible focus, labels, and accessible feedback.
- Follow existing routing, state, styling, and component conventions; do not add dependencies without need.

## Data access
- Wrap `window.api` calls in focused frontend data-access functions/hooks where useful.
- Handle rejected promises and safe error results.
- Never assume a request succeeded before it resolves.
- Keep IPC request/response contracts typed and serializable.
