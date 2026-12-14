---
name: sqlite-database
description: Safe SQLite schema design, migrations, transactions, repositories, and Main-process-only persistence.
---

# SQLite Database

## Process ownership
- Database connections, drivers, statements, SQL, and migrations belong exclusively to Electron Main.
- Never expose a database handle or raw query API through Preload/IPC.
- Renderer receives only validated, serializable application data.

## Schema and queries
- Use parameterized SQL for all values.
- Define primary keys, foreign keys, constraints, nullability, and indexes intentionally.
- Enable foreign-key enforcement where supported and verify configuration.
- Use transactions for atomic multi-step operations.
- Keep persistence queries in repositories and business rules in services.
- Bound result sizes and paginate large collections.
- Inspect query plans for demonstrated performance problems.
- Store dates/times consistently and document the convention.

## Migrations
- Use ordered, versioned migrations.
- Support both fresh install and upgrades from prior versions.
- Never silently delete or rewrite user data.
- Test migrations and rollback/recovery strategy where feasible.
- Back up before destructive changes and require explicit approval for data-loss operations.
- Keep demo data separate from schema migrations.

## Operations
- Initialize and close connections through Main lifecycle management.
- Understand the selected driver's async, concurrency, and transaction semantics.
- Avoid blocking the Main event loop with large synchronous operations.
- Handle busy/locked conditions deliberately and with bounded retries if appropriate.
- Avoid logging sensitive values or full records.
