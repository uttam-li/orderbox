---
name: debugging-workflow
description: Evidence-led debugging across Renderer, Preload, IPC, Main-process services, and SQLite.
---

# Debugging Workflow

## Trace the full path
Follow requests through:
Renderer UI -> `window.api` -> Preload -> IPC channel -> Main handler -> validator -> service -> repository -> SQLite.

Trace the response in reverse.

## Investigation
1. Reproduce with exact steps and expected/actual behavior.
2. Capture the first useful error and relevant logs.
3. Check contract names and payload shape at each boundary.
4. Check handler registration timing and duplicate registrations.
5. Check serialization and error mapping.
6. Inspect schema version, migrations, constraints, transaction boundaries, and persisted state.
7. Check lifecycle, event listeners, and shutdown behavior.
8. Form a testable hypothesis and verify it before changing code.

## Fix safely
- Make the smallest targeted change.
- Add a regression test.
- Do not swallow errors or return fake success.
- Do not disable Electron security controls as a workaround.
- Do not introduce a separate backend server to solve a Main-process issue.
- Avoid unrelated refactoring.

## Report
State reproduction, evidence, root cause or remaining hypotheses, files changed, fix, tests, commands, and unresolved risks.
