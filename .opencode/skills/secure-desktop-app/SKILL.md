---
name: secure-desktop-app
description: Security checklist for Electron applications using a Main-process backend and a restricted Renderer.
---

# Secure Desktop Application

## Electron configuration
- `contextIsolation: true`.
- `nodeIntegration: false`.
- Keep sandbox enabled where compatible.
- Restrictive Content Security Policy.
- Load trusted local content in production.
- Restrict navigation and new-window creation.
- Keep Electron and dependencies updated.

## Preload and IPC
- Expose only explicit, least-privilege methods.
- Never expose `ipcRenderer`, generic `send/invoke(channel)` methods, Node.js objects, or unrestricted filesystem access.
- Validate every payload in Main.
- Verify sender/frame/origin for sensitive operations.
- Use allowlisted channels and serializable DTOs.
- Avoid leaking internal errors, stack traces, SQL, secrets, and filesystem paths.
- Clean up event listeners and subscriptions.

## Data and native capabilities
- Keep SQLite and privileged APIs in Main.
- Validate and normalize paths; prevent traversal and unintended file access.
- Validate external URLs and protocols.
- Use safe file dialogs and scoped operations.
- Do not store secrets in Renderer bundles or source control.
- Apply least privilege to operating-system integrations.

## Threat-aware review
Consider untrusted or compromised Renderer content, malformed IPC payloads, malicious files, navigation attacks, dependency compromise, local data tampering, and accidental privilege exposure. Explain realistic mitigations without weakening platform security.
