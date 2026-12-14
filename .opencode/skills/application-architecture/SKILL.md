---
name: application-architecture
description: Modular architecture for desktop applications where Electron Main is the backend and React is the Renderer.
---

# Application Architecture

## Default architecture
- Renderer: React UI and presentation.
- Preload: minimal, typed, secure capability bridge.
- Main: application backend, business logic orchestration, validation, IPC handlers, repositories, database access, and native integrations.
- SQLite: Main-process persistence only.

Do not introduce a standalone HTTP backend unless the requirements explicitly call for one.

## Layering
Use clear boundaries appropriate to project size:
- UI components and hooks.
- Frontend data-access wrappers over `window.api`.
- Shared IPC contracts and safe DTOs.
- Main IPC adapters.
- Application services/use cases.
- Domain rules and validation.
- Repositories and infrastructure.
- Database schema and migrations.

## Dependency direction
- Renderer must not depend on privileged Main modules.
- Preload must not become a business-logic layer.
- IPC handlers depend on application services, not directly on UI.
- Services depend on repository interfaces or focused persistence abstractions where useful.
- Repositories own SQL and driver-specific mapping.
- Avoid circular dependencies and unnecessary abstraction.

## Design principles
- Prefer cohesive modules and explicit interfaces.
- Keep public contracts small and stable.
- Use dependency injection when it improves testability.
- Avoid global mutable state.
- Design error handling and resource lifecycle explicitly.
- Make the smallest architecture change that solves the requirement.
