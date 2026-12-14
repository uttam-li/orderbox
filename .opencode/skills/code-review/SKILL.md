---
name: code-review
description: Read-only review checklist for Electron security, IPC, Main backend, React, and SQLite.
---

# Code Review

Review changed code for correctness, security, reliability, maintainability, performance, and accessibility.

## Process boundary
- Main owns backend operations and database access.
- Preload exposes only narrow named capabilities.
- Renderer remains unprivileged and UI-focused.
- No direct Renderer imports of Node, Electron, SQLite, or Main modules.
- No separate backend server unless required.

## Security
- Secure BrowserWindow configuration and CSP.
- No unrestricted IPC bridge.
- Main-side payload validation and sender checks.
- Safe navigation, URL, file path, and protocol handling.
- No secrets or sensitive diagnostics in Renderer responses/logs.

## Data
- Parameterized SQL.
- Correct transaction boundaries.
- Safe migrations with upgrade coverage.
- Appropriate constraints and indexes.
- No accidental data loss.

## Quality
- Clear types and error handling.
- Thin IPC handlers.
- Business logic in services; SQL in repositories.
- Resource and listener cleanup.
- No event-loop blocking work without justification.
- Tests cover changed behavior and important failure cases.

## Findings format
Prioritize Critical, High, Medium, Low. Include file/line, impact, and remediation. Separate confirmed defects from suggestions. Do not invent findings. State review scope and remaining uncertainty.
