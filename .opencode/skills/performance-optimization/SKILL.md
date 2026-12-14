---
name: performance-optimization
description: Evidence-based performance practices for Electron Main, React Renderer, IPC, and SQLite.
---

# Performance Optimization

## Measure first
- Reproduce and profile the actual bottleneck before optimizing.
- Establish a baseline and verify improvements after changes.
- Avoid speculative memoization and premature abstractions.

## Main process
- Keep the Main event loop responsive.
- Prefer asynchronous I/O.
- Move CPU-intensive work to workers or utility processes when measurements justify it.
- Avoid large synchronous filesystem or database operations.
- Bound queues, retries, and background work.
- Release resources and listeners.

## IPC
- Send only the data needed by the Renderer.
- Avoid chatty IPC patterns; batch related reads/writes when appropriate.
- Paginate or stream large datasets through a deliberately designed, bounded interface.
- Do not expose raw database access as a performance shortcut.

## SQLite
- Inspect query plans and actual query patterns.
- Add indexes based on measured workload.
- Select only required columns and bound result sets.
- Use transactions appropriately.
- Avoid repeated connection initialization and unnecessary full-table scans.

## React Renderer
- Profile renders and expensive interactions.
- Keep state local where possible.
- Avoid unnecessary effects and repeated derived calculations.
- Virtualize genuinely large lists when appropriate.
- Keep UI responsive and provide progress/cancellation for long operations.

Never trade away security, data integrity, or correctness for an unmeasured performance gain.
