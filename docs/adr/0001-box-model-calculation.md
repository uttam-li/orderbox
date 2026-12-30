# ADR 0001: Shared Box Model calculation module

- Status: Accepted
- Date: 2026-12-26

## Context

Box Model weights, values and sheet counts are used twice: the renderer shows a
live preview while a specification is edited, and Main must compute the
authoritative figures when saving a Purchase Order snapshot. The formulas are
financially sensitive and must stay identical in both places, follow the legacy
calculator for valid inputs, and never route money through floating-point
arithmetic while rates travel as canonical integer paise text.

## Decision

- Keep the formulas in one pure shared module, `src/shared/box-model-calculation.ts`,
  imported through `@shared` by Main and the renderer. It takes typed numbers and
  paise strings and performs no I/O or persistence.
- Use `decimal.js` as a runtime dependency with library-default precision. Keep
  all intermediates as `Decimal` and truncate toward zero to two decimals only
  when producing result fields.
- Convert paise text through `src/shared/money.ts` into `Decimal` rupees instead
  of a JavaScript number.
- Preserve legacy valid-input behaviour, including manual-override precedence
  and fractional sheet counts. Reject malformed or non-finite input with
  `BoxModelCalculationError` naming the field instead of returning `NaN`.
- Treat renderer results as previews only. A renderer-local mapper returns `null`
  until form fields are valid; Main recomputes from validated data and stores
  `CALCULATION_VERSION` beside the copied calculation in Purchase Order
  `snapshot_json`.

## Consequences

- Renderer and Main cannot drift on formulas, and historical purchase orders
  remain explainable when formulas change and the version is bumped.
- Invalid persisted values fail loudly at the Main boundary rather than
  poisoning stored snapshots.
- Formula changes require updating `docs/calculations.md` and the golden tests
  in `src/shared/box-model-calculation.test.ts` together; a result-changing edit
  also bumps `CALCULATION_VERSION`.
